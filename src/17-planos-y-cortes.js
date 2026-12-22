/* ───────── Planos, ejes, etiquetas ───────── */
const planeCols={sag:'--sag',fro:'--fro',tra:'--tra'};
const PLANES={
  sag:{n:'Sagital',axis:'Frontal (mediolateral)',min:-0.32,max:0.32,pos:0,show:false,cut:false,inv:false,desc:'Divide el cuerpo en derecha e izquierda.'},
  fro:{n:'Frontal (coronal)',axis:'Sagital (anteroposterior)',min:-0.18,max:0.18,pos:0,show:false,cut:false,inv:false,desc:'Divide el cuerpo en anterior y posterior.'},
  tra:{n:'Transversal (horizontal)',axis:'Longitudinal (vertical)',min:0.02,max:1.74,pos:1.0,show:false,cut:false,inv:false,desc:'Divide el cuerpo en superior e inferior.'}
};
const planeGroup=new THREE.Group();scene.add(planeGroup);
for(const k in PLANES){const p=PLANES[k];
  const geo=k==='sag'?new THREE.PlaneGeometry(0.62,1.9):k==='fro'?new THREE.PlaneGeometry(0.8,1.9):new THREE.PlaneGeometry(0.8,0.62);
  if(k==='sag') geo.rotateY(Math.PI/2); if(k==='tra') geo.rotateX(-Math.PI/2);
  const mat=new THREE.MeshBasicMaterial({transparent:true,opacity:.13,side:THREE.DoubleSide,depthWrite:false});
  const mesh=new THREE.Mesh(geo,mat);const edge=new THREE.LineSegments(new THREE.EdgesGeometry(geo),new THREE.LineBasicMaterial({transparent:true,opacity:.75}));
  const g=new THREE.Group();g.add(mesh,edge);planeGroup.add(g);p.g=g;p.mat=mat;p.emat=edge.material;
  p.clip=k==='sag'?new THREE.Plane(new V3(-1,0,0),0):k==='fro'?new THREE.Plane(new V3(0,0,-1),0):new THREE.Plane(new V3(0,-1,0),1);p.clip2=new THREE.Plane(new V3(1,0,0),0);}
const SECT=Object.assign({img:0,slab:0},store.get('sect',{}));
/* v172: corte localizado para los módulos de articulaciones. No toca PLANES ni lo guardado: mientras está activo,
   updatePlanes() usa solo su plano; al apagarlo vuelve a los del usuario. */
/* 0,2 mm de margen hacia el lado que se quita: las láminas que están justo en el plano medio (hoz del cerebro, ligamento
   supraespinoso) se quitan enteras en vez de quedar punteadas, y en el corte medio se ve la cara medial del hemisferio */
const PL_EPS=-.0002;
const LOC={on:false,k:'',inv:false,clip:new THREE.Plane(new V3(-1,0,0),0)};
function sectLocal(pl,centro,d,opts){const ax=pl==='sag'?'x':pl==='fro'?'z':pl==='tra'?'y':'';if(!ax||!centro)return;
  const pos=centro[ax]+(+d||0),inv=!!(opts&&opts.inv),s=inv?1:-1,c=LOC.clip,cc=PL_EPS-s*pos;if(!isFinite(pos))return;
  if(LOC.on&&LOC.k===pl&&LOC.inv===inv&&c.constant===cc)return;
  c.normal.set(0,0,0);c.normal[ax]=s;c.constant=cc;LOC.k=pl;LOC.inv=inv;
  if(!LOC.on){LOC.on=true;planesApply();}
  DRAW.force=true;}
function sectLocalOff(){if(!LOC.on)return;LOC.on=false;planesApply();DRAW.force=true;}
function sectLocalOn(){return LOC.on;}
/* Lado invertido: solo cuenta en los cortes que coloca el usuario, no en los de lecciones, casos, recorridos o animaciones. */
function planeInv(p){if(!p.inv)return false;try{return !(PHY.on||lesson||caseOn||ANIM.mode);}catch(e){return true;}}
/* v173: al abrir o cerrar una lección, un caso o una animación sin corte propio nadie recalculaba los planos y el corte
   seguía invertido; se comprueba en cada vuelta del bucle (solo si hay algún corte invertido). */
function planeInvSync(){for(const k in PLANES){const p=PLANES[k];if(!p.inv||!p.cut||LOC.on)continue;const n=p.clip.normal;if((n.x+n.y+n.z>0)!==planeInv(p)){planesApply();DRAW.force=true;return;}}}
const savedP=store.get('planes',null);if(savedP) for(const k in savedP) if(PLANES[k]) Object.assign(PLANES[k],{pos:savedP[k].pos,show:savedP[k].show,cut:savedP[k].cut,inv:!!savedP[k].inv});
const axisObjs=[];const axisGroup=new THREE.Group();scene.add(axisGroup);
function axis(dir,len,cv_,lbl){const mat=new THREE.MeshBasicMaterial({depthTest:false,transparent:true});const g=new THREE.Group();
  const c=new THREE.Mesh(new THREE.CylinderGeometry(0.003,0.003,len*2,8),mat);const h1=new THREE.Mesh(new THREE.ConeGeometry(0.013,0.045,14),mat);h1.position.y=len;const h2=h1.clone();h2.position.y=-len;h2.rotation.z=Math.PI;
  g.add(c,h1,h2);g.position.set(0,0.9,0);g.quaternion.setFromUnitVectors(new V3(0,1,0),dir);g.traverse(o=>o.renderOrder=10);axisGroup.add(g);
  axisObjs.push({mat,cv:cv_,label:lbl,tip:new V3(0,0.9,0).add(dir.clone().multiplyScalar(len+0.06))});}
axis(new V3(1,0,0),0.4,'--sag','Eje frontal');axis(new V3(0,0,1),0.34,'--fro','Eje sagital');axis(new V3(0,1,0),0.95,'--tra','Eje longitudinal');
function planeColors(){for(const k in PLANES){const c=new THREE.Color(cssVar(planeCols[k]));PLANES[k].mat.color.copy(c);PLANES[k].emat.color.copy(c);}axisObjs.forEach(a=>a.mat.color.set(cssVar(a.cv)));}
/* planesApply: coloca los cortes sin guardar nada (lo usan el corte localizado y el recorrido animado) */
function planesApply(){clipArr.length=0;
  for(const k in PLANES){const p=PLANES[k],s=planeInv(p)?1:-1;p.g.visible=p.show&&!p.cut;
    if(k==='sag'){p.g.position.set(p.pos,0.9,0);} if(k==='fro'){p.g.position.set(0,0.9,p.pos);} if(k==='tra'){p.g.position.set(0,p.pos,0);}
    p.clip.normal.set(k==='sag'?s:0,k==='tra'?s:0,k==='fro'?s:0);p.clip.constant=PL_EPS-s*p.pos;if(p.cut&&!LOC.on){clipArr.push(p.clip);SLAB_U.value.set(p.clip.normal.x,p.clip.normal.y,p.clip.normal.z,p.clip.constant);}}
  if(LOC.on)clipArr.push(LOC.clip);
  const slabWas=SLABON_U.value;SLABON_U.value=(clipArr.length===1&&SECT.slab&&!LOC.on)?1:0;if(SLABON_U.value||slabWas)applySystems();
  const img=clipArr.length&&!LOC.on?SECT.img:0;CUT_U.value=clipArr.length?1:0;IMG_U.value=img;stage.classList.toggle('medimg',!!img);
  syncAllMats();}
function updatePlanes(){planesApply();try{DRAW.force=true;}catch(e){}
  store.set('planes',Object.fromEntries(Object.entries(PLANES).map(([k,p])=>[k,{pos:p.pos,show:p.show,cut:p.cut,inv:p.inv}])));}
/* ───── Superficie del corte (v172). Antes la «tapa» era la cara interior lejana de cada pieza pintada de un color plano: los
   músculos que entran en el hueso se veían como agujeros, la textura resbalaba al girar y no había borde entre piezas.
   Ahora, antes de cada dibujo, se calcula en una imagen aparte qué pieza ocupa cada punto del plano: para cada pieza que
   lo cruza se cuentan con el esténcil sus caras traseras y delanteras que quedan más allá del plano (número de vueltas;
   distinto de cero = punto dentro de la pieza). Donde se solapan dos piezas gana la de más prioridad (hueso sobre
   ligamento, vaso y músculo) y, dentro de un sistema, la más pequeña. Después un rectángulo colocado en el plano pinta
   cada píxel según esa imagen: borde entre piezas, cortical y esponjosa, fascículos, pared y luz de los vasos.
   Las mallas abiertas (fascias, retináculos, muchos ligamentos) no encierran volumen: se ven como láminas cortadas. Los
   tubos con los extremos abiertos se cierran solo para este cálculo. Las piezas fuera de los planos no se tocan y sin
   corte no se hace nada. ?nocap lo desactiva (vuelve la tapa anterior); con ?qa, window.__cap. ───── */
const CAP={on:true,okP:new WeakSet(),W:12,H:1024,rt:null,tex:null,scn:null,A:[],B:[],Q:[],quads:[],info:new WeakMap(),box:new WeakMap(),prof:new WeakMap(),list:[],shown:false,pend:false,budget:30,stats:{pieces:0,ms:0}};
try{const q=new URLSearchParams(location.search);if(q.has('nocap')||!renderer.capabilities.isWebGL2)CAP.on=false;if(q.has('qa'))window.__cap=CAP;}catch(e){}
/* clase de tejido para el sombreado: 0 hueso, 1 músculo, 2 ligamento, 3 arteria, 4 vena, 5 nervio, 6 víscera, 7 blando, 8 piel, 9 cartílago, 10 cavidad con aire, 11 líquido cefalorraquídeo */
const CAP_KIND={oseo:0,muscular:1,articular:2,arterial:3,venoso:4,nervioso_periferico:5,digestivo:6,urinario:6,respiratorio:6,reproductor:6,endocrino:6,piel:8};
const CAP_PRI={piel:0,mama:1,fascia:2,muscular:3,respiratorio:4,digestivo:4,urinario:4,reproductor:4,endocrino:5,linfatico:5,bolsas:6,nervioso_central:7,venoso:8,arterial:9,nervioso_periferico:10,articular:11,oseo:12};
/* tubos y bolsas cuya luz es segura por el nombre de la pieza y que solo tienen la superficie externa (la vejiga ya trae su pared): [patrón, grosor de pared en m, 1 = aire, 2 = contenido] */
const CAP_LUMEN=[[/^(Trachea$|.*\bbronch(us|i)\b)/i,.0012,1],[/^(Oesophagus|Esophagus|Stomach|Duodenum|Jejunum|Ileum|C(a)?ecum|Ascending colon|Transverse colon|Descending colon|Sigmoid colon|Rectum|Anal canal|Vermiform appendix|Appendix|Gallbladder)$/i,.0028,2]];
/* Datos fijos de una geometría: si encierra volumen (flujo de la posición a través de la superficie: ∫rᵢnⱼ = V·δᵢⱼ solo si es
   cerrada), su volumen y tres vértices que sirven de referencia para que la textura acompañe a la pieza. */
function capInfo(g){const pa=g.attributes.position,I=g.index;let r=CAP.info.get(g);if(r&&r.I===I&&r.pa===pa)return r;
  r={I,pa,ok:false,V:0,geo:g,f:null};CAP.info.set(g,r);
  if(!I||pa.isInterleavedBufferAttribute||pa.itemSize!==3||pa.normalized||!(pa.array instanceof Float32Array)||pa.count<4)return r;
  const ix=I.array,p=pa.array,x0=p[0],y0=p[1],z0=p[2],M=new Float64Array(9);let ax=0,ay=0,az=0,A=0;
  for(let i=0;i<ix.length;i+=3){const a=ix[i]*3,b=ix[i+1]*3,c=ix[i+2]*3,ux=p[b]-p[a],uy=p[b+1]-p[a+1],uz=p[b+2]-p[a+2],vx=p[c]-p[a],vy=p[c+1]-p[a+1],vz=p[c+2]-p[a+2];
    const nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx,cx=p[a]-x0+(ux+vx)/3,cy=p[a+1]-y0+(uy+vy)/3,cz=p[a+2]-z0+(uz+vz)/3;ax+=nx;ay+=ny;az+=nz;A+=Math.sqrt(nx*nx+ny*ny+nz*nz);
    M[0]+=cx*nx;M[1]+=cx*ny;M[2]+=cx*nz;M[3]+=cy*nx;M[4]+=cy*ny;M[5]+=cy*nz;M[6]+=cz*nx;M[7]+=cz*ny;M[8]+=cz*nz;}
  if(!(A>0))return r;const V=(M[0]+M[4]+M[8])/3;let e=0;for(let i=0;i<9;i++)e=Math.max(e,Math.abs(M[i]-(i%4===0?V:0)));
  r.V=Math.abs(V)/2;/* medido en todas las mallas: cerradas, error ≤ 1e-13; con grietas (huesos de la mujer, algunos del cráneo), ≥ 5e-6. Las
     agrietadas también se cierran: si no, cada grieta proyecta astillas de la pieza sobre el corte */
  const fl=Math.sqrt(ax*ax+ay*ay+az*az)/A,fe=e/Math.abs(V);r.ok=fl<.004&&fe<.02;
  if(fl<(g.userData.capLim?.4:.2)&&!(fl<1e-8&&fe<1e-6)){const ng=capClose(g,A);if(ng){r.geo=ng;r.ok=true;}}
  if(!r.ok)return r;
  const n=pa.count,st=Math.max(1,n/1500|0);let mx=0,my=0,mz=0,k=0;for(let i=0;i<n;i+=st){mx+=p[i*3];my+=p[i*3+1];mz+=p[i*3+2];k++;}mx/=k;my/=k;mz/=k;
  /* v0 y v1: los dos puntos más alejados (aproximado, en dos pasadas); v2: el más separado de la recta que los une */
  const far=(x,y,z)=>{let b=0,d=-1;for(let i=0;i<n;i+=st){const q=(p[i*3]-x)**2+(p[i*3+1]-y)**2+(p[i*3+2]-z)**2;if(q>d){d=q;b=i;}}return b;};
  const v0=far(mx,my,mz),v1=far(p[v0*3],p[v0*3+1],p[v0*3+2]);const ex=p[v1*3]-p[v0*3],ey=p[v1*3+1]-p[v0*3+1],ez=p[v1*3+2]-p[v0*3+2],L=Math.hypot(ex,ey,ez);if(!(L>1e-6)){r.ok=false;return r;}
  let v2=0,bd=-1;for(let i=0;i<n;i+=st){const x=p[i*3]-p[v0*3],y=p[i*3+1]-p[v0*3+1],z=p[i*3+2]-p[v0*3+2],t=(x*ex+y*ey+z*ez)/(L*L),d=(x-t*ex)**2+(y-t*ey)**2+(z-t*ez)**2;if(d>bd){bd=d;v2=i;}}
  r.f=[v0*3,v1*3,v2*3];return r;}
/* Cierra los agujeros pequeños (extremos de vasos, nervios, bronquios, intestino) con un abanico de triángulos sobre cada
   borde. Comparte los vértices con la pieza, así que sigue valiendo cuando se deforma. Si los bordes son grandes frente a
   la superficie, la pieza es una lámina y no se cierra. */
function capClose(g,A){const p=g.attributes.position.array,n=g.attributes.position.count,ix=g.index.array,id=new Int32Array(n),H=new Map(),rep=[];
  for(let i=0;i<n;i++){const k=((Math.round(p[i*3]*5e4)+65536)*131072+(Math.round(p[i*3+1]*5e4)+16384))*131072+(Math.round(p[i*3+2]*5e4)+65536);let v=H.get(k);if(v===undefined){v=rep.length;rep.push(i);H.set(k,v);}id[i]=v;}
  const N=rep.length,E=new Map();for(let i=0;i<ix.length;i+=3)for(let j=0;j<3;j++){const a=id[ix[i+j]],b=id[ix[i+(j+1)%3]];if(a===b)continue;const s=a<b?1:-1,k=a<b?a*N+b:b*N+a,q=(E.get(k)||0)+s;if(q)E.set(k,q);else E.delete(k);}
  if(!E.size)return null;
  const par=new Map(),find=a=>{let r=a;while(par.get(r)!==r)r=par.get(r);while(par.get(a)!==r){const t=par.get(a);par.set(a,r);a=t;}return r;},edges=[];
  for(const [k,q] of E){const a=Math.floor(k/N),b=k-a*N;for(const v of [a,b])if(!par.has(v))par.set(v,v);par.set(find(a),find(b));for(let t=Math.abs(q);t>0;t--)edges.push(q>0?[b,a]:[a,b]);}
  const ex=[];let S=0;for(const [a,b] of edges){const r=find(a);if(a===r||b===r)continue;const i=rep[a]*3,j=rep[b]*3,k=rep[r]*3,ux=p[j]-p[i],uy=p[j+1]-p[i+1],uz=p[j+2]-p[i+2],vx=p[k]-p[i],vy=p[k+1]-p[i+1],vz=p[k+2]-p[i+2];
    S+=Math.hypot(uy*vz-uz*vy,uz*vx-ux*vz,ux*vy-uy*vx);ex.push(rep[a],rep[b],rep[r]);}
  if(!ex.length||S>(g.userData.capLim||.12)*A)return null;      /* capLim (B7.1, ciego x234): su boca al colon es ancha (~19 % de su superficie) y sin tapa el corte no mostraba pared ni luz */
  const ng=new THREE.BufferGeometry(),arr=new ix.constructor(ix.length+ex.length);arr.set(ix);arr.set(ex,ix.length);ng.setAttribute('position',g.attributes.position);ng.setIndex(new THREE.BufferAttribute(arr,1));
  g.addEventListener('dispose',()=>ng.dispose());return ng;}
function capBox(g){const a=g.attributes.position;let r=CAP.box.get(g);if(r&&r.v===a.version&&r.a===a)return r.b;if(!r){r={b:new THREE.Box3()};CAP.box.set(g,r);}r.v=a.version;r.a=a;r.b.setFromBufferAttribute(a);return r.b;}
/* Porción tendinosa de un músculo (v173): las caras marcadas como tendón en la superficie, cerradas con un abanico donde se
   unen al vientre. Se dibuja como una pieza más, por encima del vientre: así cada tendón sale nacarado aunque el plano corte
   a la vez el vientre del mismo músculo. Comparte los vértices con él. Las manchas superficiales (aponeurosis sobre el
   vientre) no encierran un cordón y no cuentan: su tapa sería tan grande como ellas. null = sin cordón tendinoso; entonces
   se usa el perfil de capProf. */
function capTen(g,I){const va=g.attributes.vattr,p=g.attributes.position.array,ix=I.geo.index.array,nv=g.attributes.position.count;if(!va||!va.array)return null;const w=va.array,k=va.itemSize;
  let c=0;for(let i=0;i<nv;i++)if(w[i*k+1]>112)c++;if(c<6||c>.97*nv)return null;
  const id=new Int32Array(nv),H=new Map();for(let i=0;i<nv;i++){const h=((Math.round(p[i*3]*5e4)+65536)*131072+(Math.round(p[i*3+1]*5e4)+16384))*131072+(Math.round(p[i*3+2]*5e4)+65536),v=H.get(h);if(v===undefined){H.set(h,i);id[i]=i;}else id[i]=v;}
  const par=new Map(),find=a=>{let r=a;while(par.get(r)!==r)r=par.get(r);while(par.get(a)!==r){const t=par.get(a);par.set(a,r);a=t;}return r;},T=[],E=new Map();
  const ar=(a,b,c)=>{a*=3;b*=3;c*=3;const ux=p[b]-p[a],uy=p[b+1]-p[a+1],uz=p[b+2]-p[a+2],vx=p[c]-p[a],vy=p[c+1]-p[a+1],vz=p[c+2]-p[a+2];return Math.hypot(uy*vz-uz*vy,uz*vx-ux*vz,ux*vy-uy*vx);};
  for(let i=0;i<ix.length;i+=3){if((w[ix[i]*k+1]>112)+(w[ix[i+1]*k+1]>112)+(w[ix[i+2]*k+1]>112)<2)continue;T.push(i);
    for(let j=0;j<3;j++){const a=id[ix[i+j]],b=id[ix[i+(j+1)%3]];if(!par.has(a))par.set(a,a);if(!par.has(b))par.set(b,b);if(a===b)continue;par.set(find(a),find(b));const s=a<b?1:-1,q=a<b?a*nv+b:b*nv+a,t=(E.get(q)||0)+s;if(t)E.set(q,t);else E.delete(q);}}
  if(!T.length)return null;const C=new Map();for(const i of T){const r=find(id[ix[i]]);let q=C.get(r);if(!q)C.set(r,q={A:0,S:0,f:[]});q.A+=ar(ix[i],ix[i+1],ix[i+2]);}
  /* contornos abiertos: cada uno es la unión con el vientre */
  const bp=new Map(),bf=a=>{let r=a;while(bp.get(r)!==r)r=bp.get(r);return r;},ed=[];for(const [q,t] of E){const a=Math.floor(q/nv),b=q-a*nv;for(const v of [a,b])if(!bp.has(v))bp.set(v,v);bp.set(bf(a),bf(b));for(let n=Math.abs(t);n>0;n--)ed.push(t>0?[b,a]:[a,b]);}
  for(const [a,b] of ed){const r=bf(a);if(a===r||b===r)continue;const q=C.get(find(a));q.S+=ar(a,b,r);q.f.push(a,b,r);}
  const ok=q=>q.A>4e-5&&q.S<.3*q.A,out=[];for(const i of T)if(ok(C.get(find(id[ix[i]]))))out.push(ix[i],ix[i+1],ix[i+2]);if(!out.length)return null;for(const q of C.values())if(ok(q))for(const v of q.f)out.push(v);
  const ng=new THREE.BufferGeometry();ng.setAttribute('position',g.attributes.position);ng.setIndex(new THREE.BufferAttribute(new ix.constructor(out),1));ng.userData.v=[...new Set(out)];g.addEventListener('dispose',()=>ng.dispose());return ng;}
function capTenBox(ng){const a=ng.attributes.position;let r=CAP.box.get(ng);if(r&&r.v===a.version&&r.a===a)return r.b;if(!r){r={b:new THREE.Box3()};CAP.box.set(ng,r);}r.v=a.version;r.a=a;r.b.makeEmpty();const p=a.array,v=new V3();for(const i of ng.userData.v)r.b.expandByPoint(v.set(p[i*3],p[i*3+1],p[i*3+2]));return r.b;}
/* Proporción de tendón a lo largo del músculo (16 tramos entre sus extremos), leída del atributo horneado «vattr». */
function capProf(g,f){const a=g.attributes.position,va=g.attributes.vattr;let r=CAP.prof.get(g);if(r&&r.v===a.version&&r.a===a)return r.t;if(!r){r={t:new Float32Array(16),c:new Float32Array(16)};CAP.prof.set(g,r);}r.v=a.version;r.a=a;
  const t=r.t,c=r.c,p=a.array;t.fill(0);c.fill(0);if(!va||!va.array)return t;const ex=p[f[1]]-p[f[0]],ey=p[f[1]+1]-p[f[0]+1],ez=p[f[1]+2]-p[f[0]+2],l=ex*ex+ey*ey+ez*ez||1,n=a.count,st=Math.max(1,n/600|0),w=va.array,k=va.itemSize;
  for(let i=0;i<n;i+=st){let u=((p[i*3]-p[f[0]])*ex+(p[i*3+1]-p[f[0]+1])*ey+(p[i*3+2]-p[f[0]+2])*ez)/l;u=Math.min(15,Math.max(0,Math.floor(u*16)));let q=Math.min(1,Math.max(0,(w[i*k+1]/255-.15)/.6));t[u]+=q*q*(3-2*q);c[u]++;}
  let lv=-1;for(let i=0;i<16;i++){if(c[i]){t[i]/=c[i];lv=t[i];}else if(lv>=0)t[i]=lv;else t[i]=-1;}for(let i=15;i>=0;i--){if(t[i]<0)t[i]=i<15?t[i+1]:0;}return t;}
/* Diáfisis de los huesos largos: cortical gruesa y canal con médula. APROXIMACIÓN DIDÁCTICA (el modelo solo trae la
   superficie externa del hueso; pendiente de revisión profesional). Único lugar con los valores:
   [patrón del nombre, fracción cortical a media diáfisis = grosor de una pared / radio externo, que equivale a las dos
   paredes / diámetro; tramo de los extremos sin canal y tramo donde el canal ya es completo, en fracción de la longitud].
   Fuera quedan las falanges distales (casi sin canal) y la clavícula: su canal está ocupado por trabéculas en toda su
   longitud, así que no tiene una cavidad medular libre bien definida. */
const CAP_SHAFT=[[/^Femur$/,.50,.10,.28],[/^Tibia$/,.50,.10,.28],[/^Fibula$/,.55,.10,.24],[/^Humerus$/,.40,.10,.28],[/^(Radius|Ulna)$/,.48,.10,.26],
  [/^(First|Second|Third|Fourth|Fifth) metacarpal bone$/,.50,.16,.34],[/^First metatarsal bone$/,.25,.16,.34],[/^(Second|Third|Fourth|Fifth) metatarsal bone$/,.48,.16,.34],[/^(Proximal|Middle) phalanx of /,.48,.20,.38]];
const SH_N=32,SH_A=16,SH_W=SH_N*5,SH_H=256;/* tramos a lo largo, ángulos y tamaño de la tabla: por tramo, [centro y, centro z, médula 0–1, diáfisis 0–1] y 16 radios del canal */
CAP.shD=null;CAP.shT=null;CAP.shFree=[];CAP.shNext=1;
/* Perfil de un hueso largo, calculado una sola vez por geometría en sus ejes propios (los de la textura, que lo acompañan
   al moverse): se corta la superficie en 32 tramos, se halla el centro de cada sección y la distancia real (m) del centro
   a la superficie en 16 direcciones. El canal es un volumen 3D dentro del hueso, no una banda de pantalla: por eso sale
   bien en cortes transversales, longitudinales y rasantes y no depende de la cámara. Devuelve la fila de la tabla o 0. */
function capShaft(g,I,name){const C=CAP_SHAFT.find(q=>q[0].test(name));if(!C||!I.f)return 0;
  const p=g.attributes.position.array,ix=g.index.array,f=I.f,n=g.attributes.position.count;
  let x=p[f[1]]-p[f[0]],y=p[f[1]+1]-p[f[0]+1],z=p[f[1]+2]-p[f[0]+2];const L=Math.hypot(x,y,z);x/=L;y/=L;z/=L;
  let X=p[f[2]]-p[f[0]],Y=p[f[2]+1]-p[f[0]+1],Z=p[f[2]+2]-p[f[0]+2];const t=X*x+Y*y+Z*z;X-=t*x;Y-=t*y;Z-=t*z;const l=Math.hypot(X,Y,Z);if(l<1e-6)return 0;X/=l;Y/=l;Z/=l;
  const U=y*Z-z*Y,V=z*X-x*Z,W=x*Y-y*X,q=new Float32Array(n*3);
  for(let i=0;i<n;i++){const a=p[i*3]-p[f[0]],b=p[i*3+1]-p[f[0]+1],c=p[i*3+2]-p[f[0]+2];q[i*3]=a*x+b*y+c*z;q[i*3+1]=a*X+b*Y+c*Z;q[i*3+2]=a*U+b*V+c*W;}
  const S=Array.from({length:SH_N},()=>[]),st=L/(SH_N-1);
  for(let i=0;i<ix.length;i+=3){const T=[ix[i]*3,ix[i+1]*3,ix[i+2]*3],lo=Math.min(q[T[0]],q[T[1]],q[T[2]]),hi=Math.max(q[T[0]],q[T[1]],q[T[2]]);
    for(let k=Math.max(1,Math.ceil(lo/st));k<=Math.min(SH_N-2,Math.floor(hi/st));k++){const xs=k*st+1e-7,e=[];
      for(let j=0;j<3;j++){const a=T[j],b=T[(j+1)%3],da=q[a]-xs,db=q[b]-xs;if((da<0)===(db<0))continue;const w=da/(da-db),yy=q[a+1]+w*(q[b+1]-q[a+1]),zz=q[a+2]+w*(q[b+2]-q[a+2]);if(da<0)e.unshift(yy,zz);else e.push(yy,zz);}
      if(e.length===4)S[k].push(e);}}/* segmentos con sentido: el contorno se recorre siempre igual */
  const cy=new Float32Array(SH_N),cz=new Float32Array(SH_N),R=[],rm=new Float32Array(SH_N);
  for(let k=0;k<SH_N;k++){R[k]=null;if(S[k].length<6)continue;let A=0,my=0,mz=0;const oy=S[k][0][0],oz=S[k][0][1];
    for(const e of S[k]){const a=e[0]-oy,b=e[1]-oz,c=e[2]-oy,d=e[3]-oz,w=a*d-b*c;A+=w;my+=(a+c)*w;mz+=(b+d)*w;}
    if(Math.abs(A)<1e-9)continue;cy[k]=oy+my/(3*A);cz[k]=oz+mz/(3*A);const r=new Float32Array(SH_A);let ok=true;
    for(let a=0;a<SH_A;a++){const dy=Math.cos(a*2*Math.PI/SH_A),dz=Math.sin(a*2*Math.PI/SH_A);let m=1e9;
      for(const e of S[k]){const ay=e[0]-cy[k],az=e[1]-cz[k],by=e[2]-cy[k],bz=e[3]-cz[k],ca=dy*az-dz*ay,cb=dy*bz-dz*by;if((ca<0)===(cb<0))continue;const w=ca/(ca-cb),h=dy*(ay+w*(by-ay))+dz*(az+w*(bz-az));if(h>1e-5&&h<m)m=h;}
      if(m>1)ok=false;r[a]=m;}
    if(!ok)continue;R[k]=r;rm[k]=r.reduce((a,b)=>a+b)/SH_A;}
  /* radio de referencia: mediana del tercio central */
  const mid=[];for(let k=Math.round(SH_N*.36);k<=Math.round(SH_N*.64);k++)if(R[k])mid.push(rm[k]);if(mid.length<5)return 0;mid.sort((a,b)=>a-b);
  const R0=mid[mid.length>>1],wall=C[1]*R0,thin=Math.min(.0011,.12*R0),ss=(a,b,v)=>{v=Math.min(1,Math.max(0,(v-a)/(b-a)));return v*v*(3-2*v);};
  if(!CAP.shT){CAP.shD=new Float32Array(SH_W*SH_H*4);CAP.shT=new THREE.DataTexture(CAP.shD,SH_W,SH_H,THREE.RGBAFormat,THREE.FloatType);if(CAP.V)CAP.V.tS.value=CAP.shT;}
  const row=CAP.shFree.length?CAP.shFree.pop():CAP.shNext<SH_H?CAP.shNext++:0;if(!row)return 0;
  const D=CAP.shD;for(let k=0;k<SH_N;k++){const o=(row*SH_W+k*5)*4;D.fill(0,o,o+20);}
  /* la diáfisis acaba donde la sección se ensancha respecto a la zona media; desde el centro hacia cada extremo, sin volver a empezar */
  const dia=new Float32Array(SH_N),c0=SH_N>>1;for(const d of [1,-1]){let w=1;for(let k=d>0?c0:c0-1;k>=0&&k<SH_N;k+=d){const u=k/(SH_N-1),en=Math.min(u,1-u);w=R[k]?Math.min(w,1-ss(1.18,1.75,rm[k]/R0)):0;dia[k]=w*ss(C[2],C[3],en);}}
  for(let k=0;k<SH_N;k++){const r=R[k],d=dia[k];if(!r||d<=0)continue;const o=(row*SH_W+k*5)*4,u=k/(SH_N-1);
    /* el canal es más redondeado que el contorno (las crestas, como la anterior de la tibia, son de cortical más gruesa) */
    let b=r;for(let i=0;i<3;i++){const c=new Float32Array(SH_A);for(let a=0;a<SH_A;a++)c[a]=.25*b[(a+SH_A-1)%SH_A]+.5*b[a]+.25*b[(a+1)%SH_A];b=c;}
    /* pared más gruesa en el centro y más fina hacia las metáfisis; nunca deja menos de la mitad del radio local en un hueso más fino */
    const w=Math.min(thin+(wall-thin)*Math.pow(d,1.7)*(1-2.4*(u-.5)*(u-.5)),C[1]*1.15*rm[k]);
    D[o]=cy[k];D[o+1]=cz[k];D[o+2]=ss(.35,.95,d);D[o+3]=d;for(let a=0;a<SH_A;a++)D[o+4+a]=Math.max(0,Math.min(b[a],r[a])-w);}
  /* los tramos sin datos copian el vecino con peso 0: al interpolar, el canal se apaga sin desplazarse */
  for(const d of [1,-1]){let last=-1;for(let k=c0;k>=0&&k<SH_N;k+=d){const o=(row*SH_W+k*5)*4;if(D[o+3]>0){last=o;continue;}if(last<0)continue;for(let j=0;j<20;j++)D[o+j]=D[last+j];D[o+2]=D[o+3]=0;}}
  CAP.shT.needsUpdate=true;g.addEventListener('dispose',()=>{if(I.sh===row){I.sh=0;CAP.shFree.push(row);}});return row;}
/* Cartílago articular (v173). APROXIMACIÓN DIDÁCTICA, pendiente de revisión profesional: el modelo solo trae la superficie
   del hueso (subcondral) y, en medio, el espacio que ocupan los dos cartílagos. La extensión de cada carilla sale de
   data/cartilago.json (tools/cartilago/generar.js: lo que se enfrenta al otro hueso en el recorrido de la articulación); no
   usa el valor horneado, que solo medía la cercanía entre huesos en reposo. La superficie usa las mismas carillas (cartFix).
   Solo hay datos en articulaciones de los miembros: que falte en otras no significa que no lo tengan (las cigapofisarias,
   por ejemplo, tienen cartílago hialino). Los límites de cada carilla están en el generador.
   Aquí, y solo aquí, el «grosor objetivo» de cada carilla en mm. Son valores DIDÁCTICOS, sin referencia bibliográfica y sin
   verificar: no son medidas y están pendientes de revisión profesional. En la rodilla, el de la rótula es el mayor y el de la
   tibia (2,1) queda entre los del fémur (cóndilos 2 y tróclea 2,2). El grosor dibujado nunca pasa de la mitad del espacio
   entre los huesos en reposo y se afina hacia el borde de la carilla, salvo en la glenoides, donde el cartílago suele ser
   más fino en el centro: ahí no se afina el borde ni se asignan grosores por zonas. */
const CAP_CART={femur_cabeza:1.3,acetabulo:1.3,femur_condilos:2,femur_troclea:2.2,tibia_meseta:2.1,rotula:2.8,tobillo:1.1,tarso:1,tarsometatarsiana:.8,metatarsofalangica:.8,interfalangica_pie:.4,interfalangica_pie_distal:.4,
  humero_cabeza:1.4,glenoides:1.9,humero_distal:1.2,ulna:.9,radio_cabeza:1,radiocubital:.8,radiocarpiana:.8,carpo:.7,carpometacarpiana:.5,metacarpofalangica:.6,interfalangica:.4};
const CART={j:null,P:{},C:.005};
function cartPts(k,en){const key=k+en;if(CART.P[key]!==undefined)return CART.P[key];const q=CART.j&&CART.j[k]&&CART.j[k][en];if(!q)return CART.P[key]=null;
  const b=new Uint8Array(b64buf(q.d)),n=q.n,P=new Float32Array(n*5),H=new Map(),C=CART.C,B=[9,9,9,-9,-9,-9];
  for(let i=0;i<n;i++){const o=i*9,v=j=>b[o+j]+256*b[o+j+1],x=q.o[0]+v(0)*5e-5,y=q.o[1]+v(2)*5e-5,z=q.o[2]+v(4)*5e-5,c=b[o+8];P[i*5]=x;P[i*5+1]=y;P[i*5+2]=z;P[i*5+3]=b[o+7]/255;
    P[i*5+4]=Math.min((CAP_CART[q.k[b[o+6]]]||0)*1e-3,c===255?1:c*2e-5);[x,y,z].forEach((w,j)=>{B[j]=Math.min(B[j],w-C/2);B[j+3]=Math.max(B[j+3],w+C/2);});
    const h=(Math.floor(x/C)+1024)*4194304+(Math.floor(y/C)+256)*2048+Math.floor(z/C)+1024;let l=H.get(h);if(!l)H.set(h,l=[]);l.push(i*5);}
  return CART.P[key]={P,H,B};}
/* Traslada las carillas a una malla del hueso, en reposo, al decodificarla (k: «b» = general, «f» = malla propia de la mujer).
   Deja la extensión (0–1) en vattr.b, para el color de la superficie, y extensión × grosor en userData.ckT, para el corte:
   así los dos muestran la misma carilla. Los datos son del lado derecho: el izquierdo se busca reflejado. */
function cartFix(id,geo,k){const r=CAT[id];if(!r||r[4]!=='oseo')return;const D=cartPts(k,r[1]);if(!D)return;
  const p=geo.attributes.position.array,va=geo.attributes.vattr,w0=va.array,n=va.count,sx=r[5]==='izquierdo'?-1:1,T=new Float32Array(n),P=D.P,B=D.B,C=CART.C,R=.0024;let any=false;
  for(let i=0;i<n;i++){const x=p[i*3]*sx,y=p[i*3+1],z=p[i*3+2];if(x<B[0]||y<B[1]||z<B[2]||x>B[3]||y>B[4]||z>B[5])continue;
    /* R < C/2: bastan las 8 celdas más cercanas */
    const X=Math.floor(x/C-.5)+1024,Y=Math.floor(y/C-.5)+256,Z=Math.floor(z/C-.5)+1024;let d0=R,s=0,t=0,w=0;
    for(let a=0;a<2;a++)for(let b=0;b<2;b++)for(let c=0;c<2;c++){const l=D.H.get((X+a)*4194304+(Y+b)*2048+Z+c);if(!l)continue;for(const j of l){const d=Math.hypot(P[j]-x,P[j+1]-y,P[j+2]-z);if(d>=R)continue;if(d<d0)d0=d;const q=1/(1e-9+d*d*d);w+=q;s+=q*P[j+3];t+=q*P[j+4];}}
    if(w){let f=Math.min(1,Math.max(0,(R-d0)/(R-.0012)));f=f*f*(3-2*f);const e=s/w*f;T[i]=e*t/w;if(T[i]<2e-5)T[i]=0;else{any=true;w0[i*3+2]=Math.round(255*e);}}}
  if(any)geo.userData.ckT=T;}
/* Volumen del cartílago de un hueso: los triángulos de sus carillas con el grosor de cada vértice. Comparte posición y normal
   con el hueso, así que lo acompaña al moverse; el sombreador desplaza los vértices. null = sin carillas. */
function capCart(g){const T=g.userData.ckT;if(!T||!g.attributes.normal||!g.index)return null;
  const ix=g.index.array,o=[];for(let i=0;i<ix.length;i+=3)if(T[ix[i]]||T[ix[i+1]]||T[ix[i+2]])o.push(ix[i],ix[i+1],ix[i+2]);
  const ng=new THREE.BufferGeometry();ng.setAttribute('position',g.attributes.position);ng.setAttribute('normal',g.attributes.normal);ng.setAttribute('ckT',new THREE.BufferAttribute(T,1));ng.setIndex(new THREE.BufferAttribute(new ix.constructor(o),1));
  g.addEventListener('dispose',()=>ng.dispose());return ng;}
const CAP_VS='varying vec3 vW;\nvoid main(){vec4 w=modelMatrix*vec4(position,1.0);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*vec4(w.xyz,1.0);}';
function capInit(){if(CAP.scn)return;const S=CAP.scn=new THREE.Scene();S.matrixWorldAutoUpdate=false;S.matrixAutoUpdate=false;
  const U=CAP.U={pl:{value:new THREE.Vector4()},o0:{value:new THREE.Vector4()},o1:{value:new THREE.Vector4()}};
  const fs='uniform vec4 pl;varying vec3 vW;\nvoid main(){if(dot(pl.xyz,vW)+pl.w<0.0)discard;gl_FragColor=vec4(1.0);}';
  const st=(side,op)=>new THREE.ShaderMaterial({uniforms:U,vertexShader:CAP_VS,fragmentShader:fs,side,depthTest:false,depthWrite:false,colorWrite:false,toneMapped:false,stencilWrite:true,stencilFunc:THREE.AlwaysStencilFunc,stencilFail:THREE.KeepStencilOp,stencilZFail:THREE.KeepStencilOp,stencilZPass:op});
  CAP.mA=st(THREE.BackSide,THREE.IncrementWrapStencilOp);CAP.mB=st(THREE.FrontSide,THREE.DecrementWrapStencilOp);
  /* cartílago: cara externa (desplazada) y cara del hueso, vista del revés; juntas encierran el volumen */
  CAP.mC=[[THREE.BackSide,1],[THREE.FrontSide,1],[THREE.FrontSide,0],[THREE.BackSide,0]].map(([side,k],i)=>{const m=st(side,i%2?THREE.DecrementWrapStencilOp:THREE.IncrementWrapStencilOp);m.uniforms=Object.assign({uT:{value:k}},U);
    m.vertexShader='attribute float ckT;uniform float uT;\n'+CAP_VS.replace('vec4(position,1.0)','vec4(position+normal*(ckT*uT),1.0)');return m;});CAP.C=[[],[],[],[]];
  /* el número de pieza y el del plano viajan en la fila libre de la matriz (no hace falta un uniforme por pieza) */
  CAP.mQ=new THREE.ShaderMaterial({uniforms:U,side:THREE.DoubleSide,depthTest:false,depthWrite:false,toneMapped:false,
    stencilWrite:true,stencilFunc:THREE.NotEqualStencilFunc,stencilRef:0,stencilFail:THREE.KeepStencilOp,stencilZFail:THREE.ZeroStencilOp,stencilZPass:THREE.ZeroStencilOp,
    vertexShader:'varying vec3 vW;varying vec2 vI;\nvoid main(){vec3 w=(modelMatrix*vec4(position,1.0)).xyz;vW=w;vI=vec2(modelMatrix[0][3],modelMatrix[1][3]);gl_Position=projectionMatrix*viewMatrix*vec4(w,1.0);}',
    fragmentShader:'uniform vec4 o0;uniform vec4 o1;varying vec3 vW;varying vec2 vI;\nvoid main(){float i=floor(vI.x+0.5),h=floor(i/256.0);bool f=dot(o0.xyz,vW)+o0.w<0.0||dot(o1.xyz,vW)+o1.w<0.0;gl_FragColor=f?vec4(0.0):vec4((i-h*256.0)/255.0,h/255.0,floor(vI.y+0.5)/255.0,1.0);}'});
  CAP.gQ=new THREE.BufferGeometry();CAP.gQ.setAttribute('position',new THREE.Float32BufferAttribute([0,0,0,1,0,0,1,1,0,0,1,0],3));CAP.gQ.setIndex([0,1,2,0,2,3]);
  CAP.data=new Float32Array(CAP.W*CAP.H*4);CAP.tex=new THREE.DataTexture(CAP.data,CAP.W,CAP.H,THREE.RGBAFormat,THREE.FloatType);CAP.tex.needsUpdate=true;
  CAP.rt=new THREE.WebGLRenderTarget(4,4,{minFilter:THREE.NearestFilter,magFilter:THREE.NearestFilter,depthBuffer:true,stencilBuffer:true});CAP.rt.texture.generateMipmaps=false;
  if(!CAP.shT){CAP.shD=new Float32Array(SH_W*SH_H*4);CAP.shT=new THREE.DataTexture(CAP.shD,SH_W,SH_H,THREE.RGBAFormat,THREE.FloatType);CAP.shT.needsUpdate=true;}
  CAP.V={tI:{value:CAP.rt.texture},tP:{value:CAP.tex},tS:{value:CAP.shT},res:{value:new THREE.Vector2(4,4)},px:{value:1},ckImg:IMG_U,ckLite:LITE_U};
  for(let i=0;i<3;i++){const m=new THREE.Mesh(CAP.gQ,new THREE.ShaderMaterial({uniforms:Object.assign({uN:{value:new THREE.Vector3()},uA:{value:new THREE.Vector3()},uB:{value:new THREE.Vector3()},uK:{value:i+1}},CAP.V),
      vertexShader:CAP_VS,fragmentShader:CAP_FS,side:THREE.DoubleSide,transparent:true,depthWrite:true,toneMapped:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-4,extensions:{derivatives:true}}));
    m.frustumCulled=false;m.matrixAutoUpdate=false;m.matrixWorldAutoUpdate=false;m.raycast=()=>{};m.renderOrder=-.5;m.visible=false;m.userData.cap=true;scene.add(m);CAP.quads.push(m);}}
const CAP_FS=NOISE_GLSL+`
uniform sampler2D tI;uniform sampler2D tP;uniform sampler2D tS;uniform vec2 res;uniform float px;uniform float ckImg;uniform float ckLite;uniform vec3 uN;uniform vec3 uA;uniform vec3 uB;uniform float uK;
uniform mat4 projectionMatrix;
varying vec3 vW;
/* La superficie se adelanta hacia la cámara unos píxeles (en metros, 2 cm como máximo). Las paredes muy inclinadas de las
   piezas que cruzan el plano (un músculo que entra en el hueso) quedaban un poco por delante en las muestras del borde del
   píxel y dibujaban su contorno con puntitos sobre el hueso. Los objetos sin cortar que estén más cerca siguen delante. */
void frente(){float z=(viewMatrix*vec4(vW,1.0)).z;z=min(z+min(0.02,0.0005+12.0*length(fwidth(vW))),0.5*z);gl_FragDepth=clamp(0.5*(projectionMatrix[2][2]*z+projectionMatrix[3][2])/(-z)+0.5,0.0,1.0);}
vec4 row(float i,float k){return texture2D(tP,vec2((k+0.5)/12.0,(i+0.5)/1024.0));}
float idAt(vec2 uv){vec4 t=texture2DLodEXT(tI,uv,0.0);/* sin derivadas: se lee dentro de bucles y ramas */return abs(t.b*255.0-uK)<0.5?floor(t.r*255.0+0.5)+256.0*floor(t.g*255.0+0.5):0.0;}
float ridge(vec3 p){return 1.0-abs(2.0*ckN(p)-1.0);}
/* perfil de la diáfisis (ver capShaft): fila r, tramo s, texel k; rad = radio del canal en un ángulo (0–16) */
vec4 shT(float r,float s,float k){return texture2D(tS,vec2((s*5.0+k+0.5)/160.0,(r+0.5)/256.0));}
float shR(float r,float s,float a){vec4 v=shT(r,s,1.0+floor(a/4.0));float c=mod(a,4.0);return c<0.5?v.x:c<1.5?v.y:c<2.5?v.z:v.w;}
/* celdas (fascículos): x = distancia al borde entre celdas, y = valor propio de la celda */
vec2 cells(vec2 p){vec2 b=floor(p),f=p-b;float d1=9.0,d2=9.0,v=0.0;for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){vec2 c=vec2(float(i),float(j));vec3 k=vec3(b+c,3.0);vec2 o=c+vec2(ckH(k),ckH(k+17.0))-f;float d=dot(o,o);if(d<d1){d2=d1;d1=d;v=ckH(k+41.0);}else if(d<d2)d2=d;}return vec2(sqrt(d2)-sqrt(d1),v);}
void main(){frente();vec2 uv=gl_FragCoord.xy/res;float id=idAt(uv);
  /* par: la otra parte del mismo músculo (vientre o tendón); entre ellas no hay borde */
  vec4 c6=row(id,6.0);float par=id>0.5&&abs(c6.w)>0.5?abs(c6.w):-9.0;
  /* borde: vecinos a un píxel y medio de pantalla con otra pieza */
  vec2 e=px/res;float no=0.0,nz=0.0,nb=0.0,nd=0.0;
  for(int i=0;i<8;i++){float a=float(i)*0.785398;float q=idAt(uv+vec2(cos(a),sin(a))*e*1.25);if(abs(q-id)>0.5&&abs(q-par)>0.5){no+=1.0;nd=max(nd,q);}if(q<0.5)nz+=1.0;else nb=q;}
  if(id<0.5){if(no<2.5)discard;float ka=row(nb,0.0).a;if(ka>7.5&&ka<8.5)discard;gl_FragColor=vec4(ckImg>0.5?vec3(0.05):vec3(0.16,0.09,0.07),min(0.75,(no-2.0)*0.22)*row(nb,5.0).x);return;}
  vec4 c0=row(id,0.0),c1=row(id,1.0),c5=row(id,5.0);float kind=c0.a,thk=c1.a,alpha=c5.x,lum=c5.y;
  vec3 q=vec3(dot(row(id,2.0),vec4(vW,1.0)),dot(row(id,3.0),vec4(vW,1.0)),dot(row(id,4.0),vec4(vW,1.0)));
  float fw=length(fwidth(vW))*0.7;
  /* pantalla ↔ metros sobre el plano: así el grosor de las bandas es el mismo desde cualquier ángulo */
  vec4 cp=projectionMatrix*viewMatrix*vec4(vW,1.0),du=projectionMatrix*viewMatrix*vec4(uA,0.0),dv=projectionMatrix*viewMatrix*vec4(uB,0.0);
  vec2 ju=0.5*(du.xy*cp.w-cp.xy*du.w)/(cp.w*cp.w),jv=0.5*(dv.xy*cp.w-cp.xy*dv.w)/(cp.w*cp.w);
  float t=thk*(kind<0.5?mix(0.7,1.3,ckN(q*700.0)):1.0),ppm=max(length(ju*res),length(jv*res));
  float band=0.0,mid=0.0;
  if(thk>0.0&&t*ppm>0.7*px){float n=0.0,n2=0.0;for(int i=0;i<12;i++){if(ckLite>0.5&&(i==1||i==3||i==5||i==7||i==9||i==11))continue;float a=float(i)*0.523599+0.2;vec2 o=(ju*cos(a)+jv*sin(a));
      float i1=idAt(uv+o*t),i2=idAt(uv+o*t*0.5);if(abs(i1-id)>0.5&&abs(i1-par)>0.5)n+=1.0;if(abs(i2-id)>0.5&&abs(i2-par)>0.5)n2+=1.0;}
    band=clamp(n*0.6,0.0,1.0);mid=clamp(n2*0.6,0.0,1.0);band=max(band,mid);band*=smoothstep(0.7,1.8,t*ppm/px);}
  /* el borde entre el hueso y su cartílago es suave: la banda es fina y un trazo oscuro a cada lado la taparía */
  float edge=clamp(no/5.0,0.0,1.0)*(1.0-0.7*max(c6.z,nd>0.5?row(nd,6.0).z:0.0));vec3 col=c0.rgb;float g=ckImg>1.5?c5.a:c5.z;
  #define LOD(f) (1.0-smoothstep(0.25,0.9,fw*(f)))
  if(kind<0.5){/* hueso: cortical compacta y esponjosa con trabéculas */
    float a1=LOD(1100.0),a2=LOD(420.0);float r1=ridge(q*1100.0),r2=ridge(q*1500.0+7.3);float tr=mix(0.62,smoothstep(0.55,0.92,max(r1,0.9*r2)),a1);float big=mix(0.5,ckN(q*90.0),a2);
    /* diáfisis: dc = cortical compacta, mw = médula amarilla sin trabéculas (gradual hacia las metáfisis y junto a la pared) */
    float dc=0.0,mw=0.0,en=0.0;
    if(c6.y>0.5){float us=clamp(q.x/max(c6.x,1e-5),0.0,1.0)*31.0,s0=min(floor(us),30.0),s1=s0+1.0,sf=us-s0;vec4 m0=shT(c6.y,s0,0.0),m1=shT(c6.y,s1,0.0);float dw=mix(m0.w,m1.w,sf);
      if(dw>0.001){vec2 dv=q.yz-mix(m0.xy,m1.xy,sf);float rr=length(dv),an=mod(atan(dv.y,dv.x)*2.546479+16.0,16.0),a0=mod(floor(an),16.0),an1=mod(a0+1.0,16.0),af=fract(an);
        float rc=mix(mix(shR(c6.y,s0,a0),shR(c6.y,s0,an1),af),mix(shR(c6.y,s1,a0),shR(c6.y,s1,an1),af),sf);
        float di=rr-rc+(ckN(q*500.0)-0.5)*min(0.0007,0.10*rc),aa=max(fw,0.00012),on=smoothstep(0.02,0.30,dw);
        dc=smoothstep(-aa,aa,di)*on;mw=mix(m0.z,m1.z,sf)*smoothstep(0.02,0.28,-di/max(rc,1e-5));en=(1.0-smoothstep(0.0,max(0.00035,fw),abs(di)))*on*LOD(1200.0);}}
    vec3 mar=vec3(0.46,0.22,0.14)*mix(0.85,1.15,big),bo=vec3(0.80,0.67,0.45);vec3 sp=mix(mar,bo,mix(0.45,1.0,tr));
    float lo=mix(0.5,ckN(q*650.0),LOD(650.0));sp=mix(sp,vec3(0.60,0.31,0.055)*mix(0.84,1.14,lo)*mix(0.93,1.07,big),smoothstep(0.0,1.0,mw+mw*(1.0-mw)*(0.5-tr)*1.6));
    float cb=max(band,dc);vec3 co=vec3(0.86,0.79,0.62)*mix(0.95,1.04,ckN(q*260.0))*mix(1.0,mix(0.94,1.04,ckN(vec3(q.x*0.06,q.yz)*1500.0)),dc*LOD(1500.0));col=mix(sp,co,cb)*mix(1.0,0.86,en)*mix(vec3(1.0),c0.rgb/max(0.2,max(c0.r,max(c0.g,c0.b))),0.25);
    if(ckImg>1.5)g=mix(mix(mix(0.50,0.62,tr),0.80,mw),0.08,cb);else if(ckImg>0.5)g=mix(mix(mix(0.62,0.80,tr),0.24,mw),0.97,cb);}
  else if(kind<1.5){/* músculo: fascículos (se alargan en la dirección de las fibras) y tendón */
    float L=c6.x,u=clamp(q.x/max(L,1e-5),0.0,0.9999)*16.0-0.5,u0=clamp(floor(u),0.0,15.0),u1=min(15.0,u0+1.0);
    vec4 p0=row(id,7.0+floor(u0/4.0)),p1=row(id,7.0+floor(u1/4.0));float k0=mod(u0,4.0),k1=mod(u1,4.0);
    float t0=k0<0.5?p0.x:k0<1.5?p0.y:k0<2.5?p0.z:p0.w,t1=k1<0.5?p1.x:k1<1.5?p1.y:k1<2.5?p1.z:p1.w;
    float ten=smoothstep(0.5,0.85,mix(t0,t1,clamp(u-u0,0.0,1.0))+0.18*(ckN(q*vec3(120.0,500.0,500.0))-0.5));
    /* con cordón tendinoso propio: la unión se busca a lo largo de las fibras (hasta 8 mm a cada lado) y se dibuja con los
       fascículos de una parte entre los de la otra; sd va de -1 (tendón) a 1 (vientre) */
    if(par>0.0){float sd=c6.w>0.0?1.0:-1.0;vec3 fx=row(id,2.0).xyz;vec2 fp=vec2(dot(fx,uA),dot(fx,uB))*clamp(L*0.03,0.002,0.008);
      if(par<3999.0&&length(fp)*ppm>1.5*px){float f=0.0;for(int i=1;i<=8;i++){vec2 o=(ju*fp.x+jv*fp.y)*(float(i)*0.125);f+=(abs(idAt(uv+o)-par)<0.5?1.0:0.0)+(abs(idAt(uv-o)-par)<0.5?1.0:0.0);}sd*=1.0-min(1.0,f/8.0);}
      float st=mix(0.5,ckN(vec3(q.x*18.0,q.yz*650.0)),LOD(650.0))*0.6+ckN(vec3(q.x*12.0,q.yz*190.0))*0.4;ten=1.0-smoothstep(-0.3,0.3,sd+(st-0.5)*1.3);}
    vec3 s=vec3(q.x*0.06,q.yz);vec2 wb=vec2(ckN(vec3(q.x*25.0,q.yz*140.0)),ckN(vec3(q.x*25.0,q.yz*140.0)+9.0))-0.5;vec2 fz=q.yz+wb*0.004;
    vec2 c1a=cells(fz*vec2(400.0,470.0)),c2a=cells(fz*1500.0+5.0);float a1=LOD(420.0),a2=LOD(1500.0);
    float sep=(1.0-smoothstep(0.02,0.17,c1a.x))*a1,sep2=(1.0-smoothstep(0.02,0.22,c2a.x))*a2;float bl=mix(0.5,c1a.y,a1),fi=mix(0.5,ckN(s*2100.0),LOD(2100.0));
    vec3 red=col*mix(0.90,1.10,bl)*mix(0.92,1.08,mix(0.5,c2a.y,a2))*mix(0.90,1.10,fi);red=mix(red,red*vec3(1.25,1.5,1.5),sep2*0.35);red=mix(red,vec3(0.52,0.29,0.21),sep*mix(0.12,0.40,smoothstep(0.35,0.7,ckN(q*160.0))));
    vec3 te=vec3(0.66,0.59,0.47)*mix(0.86,1.08,mix(0.5,ckN(s*2300.0),LOD(2300.0)))*mix(1.0,0.86,smoothstep(0.85,0.98,ridge(s*900.0))*LOD(900.0));
    col=mix(red,te,ten);col=mix(col,vec3(0.66,0.50,0.40),max(mid,0.0)*0.5*(1.0-ten));
    g=mix(g*mix(0.94,1.05,bl),ckImg>1.5?0.10:0.60,ten);}
  else if(kind<2.5){float s=ckN(vec3(q.x*0.05,q.yz)*1500.0);col*=mix(0.90,1.07,mix(0.5,s,LOD(1500.0)));}
  else if(kind<4.5){/* vaso: pared y luz */
    float ve=smoothstep(0.7,1.8,thk*ppm/px);vec3 wall=mix(col,vec3(0.78,0.55,0.48),kind<3.5?0.45:0.3),bl=kind<3.5?vec3(0.20,0.012,0.014):vec3(0.035,0.02,0.075);col=mix(mix(col,bl,0.5),mix(bl,wall,band),ve);}
  else if(kind<5.5){float f=smoothstep(0.80,0.97,ridge(vec3(q.x*0.05,q.yz)*1300.0))*LOD(1300.0);col=mix(col,col*0.62,f);col=mix(col,vec3(0.74,0.66,0.50),mid*0.6);}
  else if(kind>10.5){col=vec3(0.045,0.070,0.095);g=ckImg>1.5?0.12:0.30;}
  else if(kind>9.5){col=vec3(0.035,0.022,0.020);g=0.03;}
  else if(kind>8.5){col*=mix(0.96,1.03,mix(0.5,ckN(q*500.0),LOD(500.0)));}
  else{float a1=LOD(900.0);col*=mix(0.93,1.06,mix(0.5,ckF(q*260.0),LOD(260.0)))*mix(0.95,1.05,mix(0.5,ckN(q*900.0),a1));}
  if(lum>0.5&&kind>5.5&&kind<7.5){float lu=1.0-band;lu*=smoothstep(0.7,1.8,thk*ppm/px);
    col=mix(col,lum<1.5?vec3(0.020,0.014,0.014):col*vec3(0.26,0.20,0.17),lu);if(lum<1.5)g=mix(0.45,0.03,lu);else g=mix(g,g*0.75,lu);}
  col+=c1.rgb;
  vec3 V=normalize(cameraPosition-vW);float li=0.90+0.14*abs(dot(V,uN));
  vec3 o;if(ckImg>0.5){o=vec3(g*mix(0.95,1.04,ckN(q*600.0)));o*=1.0-0.35*edge*(1.0-step(7.5,nz));}
  else{o=pow(max(col*li,vec3(0.0)),vec3(0.4545));o=mix(o,o*vec3(0.50,0.42,0.40),edge*0.8);}
  gl_FragColor=vec4(o,alpha);}`;
const _cV=new V3(),_cF=new THREE.Frustum(),_cM=new THREE.Matrix4(),_cB=new THREE.Box3(),_cC=new THREE.Color(),_cHid=new Set(),_cG=new Map();
/* Un sombreador que no compila no lanza ninguna excepción: solo deja avisos en cada fotograma y el corte sin superficie. Cada
   programa se comprueba una vez; si falla, se vuelve a la tapa anterior (los del rectángulo final se compilan en el dibujo
   principal, así que se comprueban en el fotograma siguiente, que se pide aquí). */
function capCheck(L){const gl=renderer.getContext();for(const m of L){const q=renderer.properties.get(m).currentProgram;if(!q||CAP.okP.has(q))continue;
  if(gl.getProgramParameter(q.program,gl.LINK_STATUS)===false&&!gl.isContextLost())throw new Error('sombreador del corte sin compilar');CAP.okP.add(q);DRAW.force=true;}}
function capOff(){CAP_U.value=0;if(CAP.shown){for(const q of CAP.quads)q.visible=false;CAP.shown=false;}CAP.list.length=0;}
function capMesh(P,i,mat){let m=P[i];if(!m){m=new THREE.Mesh(CAP.gQ,mat);m.matrixAutoUpdate=false;m.matrixWorldAutoUpdate=false;m.frustumCulled=false;P.push(m);}return m;}
function capUpdate(cam){if(!CAP.on||!clipArr.length||!meshes.length){if(CAP_U.value||CAP.shown)capOff();return;}
  if(renderer.getContext().isContextLost()){capOff();return;}
  capInit();capCheck(CAP.quads.map(q=>q.material));const T0=performance.now(),D=CAP.data,W=CAP.W;CAP.pend=false;CAP_U.value=1;let id=0,any=false;
  const prev=renderer.getRenderTarget(),ac=renderer.autoClear,so=renderer.sortObjects,ca=renderer.getClearAlpha();
  renderer.getDrawingBufferSize(CAP.V.res.value);const rw=CAP.V.res.value.x,rh=CAP.V.res.value.y;if(CAP.rt.width!==rw||CAP.rt.height!==rh)CAP.rt.setSize(rw,rh);CAP.V.px.value=Math.max(1,renderer.getPixelRatio());
  const mpp=rh*cam.projectionMatrix.elements[5]/2;/* píxeles de 1 m a 1 m de la cámara */
  _cV.setFromMatrixPosition(cam.matrixWorld);_cF.setFromProjectionMatrix(_cM.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse));
  _cHid.clear();for(const m of BATCH.hidden)_cHid.add(m);_cG.clear();CAP.list.length=0;
  try{renderer.autoClear=false;renderer.sortObjects=false;renderer.setClearAlpha(0);renderer.setRenderTarget(CAP.rt);renderer.clear();
  for(let pi=0;pi<3;pi++){const Z=CAP.quads[pi],pl=clipArr[pi];Z.visible=false;if(!pl)continue;
    let s=1;if(pl.distanceToPoint(_cV)>=0){if(!SLABON_U.value)continue;s=-1;}/* desde el lado conservado el plano no se ve (salvo en la lámina) */
    const nx=pl.normal.x,ny=pl.normal.y,nz=pl.normal.z,cc=pl.constant,ax=Math.abs(nx)>.5?0:Math.abs(ny)>.5?1:2,at=-cc/(ax===0?nx:ax===1?ny:nz);
    const U=CAP.U;U.pl.value.set(nx*s,ny*s,nz*s,cc*s);let k=0;for(const o of ['o0','o1']){while(k<clipArr.length&&k===pi)k++;const q=clipArr[k++];if(q)U[o].value.set(q.normal.x,q.normal.y,q.normal.z,q.constant);else U[o].value.set(0,0,0,1);}
    const L=[];
    for(const m of meshes){if(!m.visible&&!_cHid.has(m))continue;const g=m.geometry,u=m.userData;if(g.drawRange.count===0||u.sys==='insercion'||u.sys==='importado')continue;
      let vp=_cG.get(m.parent);if(vp===undefined){vp=visibleDeep(m.parent);_cG.set(m.parent,vp);}if(!vp)continue;
      const mt=m.material;if(mt.opacity<.2)continue;
      _cB.copy(capBox(g));if(!batchIdent(m.matrixWorld.elements))_cB.applyMatrix4(m.matrixWorld);
      const lo=ax===0?_cB.min.x:ax===1?_cB.min.y:_cB.min.z,hi=ax===0?_cB.max.x:ax===1?_cB.max.y:_cB.max.z;if(!(lo<at&&hi>at))continue;
      if(clipArr.some((q,j)=>j!==pi&&q.normal.x*(q.normal.x>0?_cB.max.x:_cB.min.x)+q.normal.y*(q.normal.y>0?_cB.max.y:_cB.min.y)+q.normal.z*(q.normal.z>0?_cB.max.z:_cB.min.z)+q.constant<0))continue;
      if(ax===0)_cB.min.x=_cB.max.x=at;else if(ax===1)_cB.min.y=_cB.max.y=at;else _cB.min.z=_cB.max.z=at;
      if(!_cF.intersectsBox(_cB))continue;
      /* las piezas que aún no se han analizado esperan al fotograma siguiente si se agota el tiempo */
      if(!CAP.info.has(g)&&performance.now()-T0>CAP.budget){CAP.pend=true;continue;}
      const I=capInfo(g);if(!I.ok)continue;const b=BS(u.sys);
      /* perfil de la diáfisis: solo huesos largos completos (el cuerpo Visible Human trae huesos parciales) */
      if(b==='oseo'&&I.sh===undefined){if(u.sys!=='oseo')I.sh=0;else if(performance.now()-T0>CAP.budget)CAP.pend=true;else I.sh=capShaft(g,I,u.c.en);}
      /* cartílago articular: por debajo de huesos, meniscos y ligamentos; solo si se llega a ver */
      if(u.sys==='oseo'&&I.ct===undefined)I.ct=capCart(g);
      if(I.ct&&.0012*mpp>_cB.distanceToPoint(_cV))L.push({m,I,b,ct:I.ct,op:mt.transparent?mt.opacity:1,x0:_cB.min.x-(ax===0?0:.004),y0:_cB.min.y-(ax===1?0:.004),z0:_cB.min.z-(ax===2?0:.004),x1:_cB.max.x+(ax===0?0:.004),y1:_cB.max.y+(ax===1?0:.004),z1:_cB.max.z+(ax===2?0:.004),p:(mt.transparent?0:100)+10.5});
      L.push({m,I,b,op:mt.transparent?mt.opacity:1,x0:_cB.min.x,y0:_cB.min.y,z0:_cB.min.z,x1:_cB.max.x,y1:_cB.max.y,z1:_cB.max.z,p:(mt.transparent?0:100)+(CAP_PRI[b]===undefined?5:CAP_PRI[b])});
      /* porción tendinosa: por encima de los vientres musculares y por debajo de lo demás */
      if(b==='muscular'&&(I.tn===undefined||I.tv!==g.attributes.vattr)){if(performance.now()-T0>CAP.budget)CAP.pend=true;else{I.tn=capTen(g,I);I.tv=g.attributes.vattr;}}
      if(I.tn){const o=L[L.length-1];_cB.copy(capTenBox(I.tn));if(!batchIdent(m.matrixWorld.elements))_cB.applyMatrix4(m.matrixWorld);
        if((ax===0?_cB.min.x<at&&_cB.max.x>at:ax===1?_cB.min.y<at&&_cB.max.y>at:_cB.min.z<at&&_cB.max.z>at))L.push(Object.assign({},o,{tn:I.tn,bl:o,p:o.p+.5,x0:ax===0?at:_cB.min.x,y0:ax===1?at:_cB.min.y,z0:ax===2?at:_cB.min.z,x1:ax===0?at:_cB.max.x,y1:ax===1?at:_cB.max.y,z1:ax===2?at:_cB.max.z}));}}
    if(!L.length)continue;L.sort((a,b)=>a.p-b.p||b.I.V-a.I.V);const over=id+L.length-(CAP.H-1);if(over>0)L.splice(0,over);
    const C=CAP.scn.children;C.length=0;let n=0;
    let nc=0;for(const o of L){id++;o.id=id;CAP.list[id]=o.m;const m=o.m,q=capMesh(CAP.Q,n,CAP.mQ);
      if(o.ct){for(let k=0;k<4;k++){const t=capMesh(CAP.C[k],nc,CAP.mC[k]);t.geometry=o.ct;t.matrixWorld.copy(m.matrixWorld);C.push(t);}nc++;}
      else{const a=capMesh(CAP.A,n,CAP.mA),b=capMesh(CAP.B,n,CAP.mB);a.geometry=b.geometry=o.tn||o.I.geo;a.matrixWorld.copy(m.matrixWorld);b.matrixWorld.copy(m.matrixWorld);C.push(a,b);}n++;
      const e=q.matrixWorld.elements;e.fill(0);e[15]=1;e[12]=o.x0;e[13]=o.y0;e[14]=o.z0;e[3]=id;e[7]=pi+1;
      if(ax===0){e[1]=o.y1-o.y0;e[6]=o.z1-o.z0;}else if(ax===1){e[0]=o.x1-o.x0;e[6]=o.z1-o.z0;}else{e[0]=o.x1-o.x0;e[5]=o.y1-o.y0;}
      C.push(q);capRow(D,id*W*4,o);
      if(o.tn&&o.bl.id){D[id*W*4+27]=-o.bl.id;D[o.bl.id*W*4+27]=id;}}
    renderer.clearStencil();renderer.render(CAP.scn,cam);any=true;
    const M=Z.material.uniforms;M.uN.value.set(nx,ny,nz);M.uA.value.set(ax===0?0:1,ax===0?1:0,0);M.uB.value.set(0,ax===2?1:0,ax===2?0:1);
    /* rectángulo que cubre todo lo cortado en este plano */
    let a0=1e9,a1=-1e9,b0=1e9,b1=-1e9;for(const o of L){const A0=ax===0?o.y0:o.x0,A1=ax===0?o.y1:o.x1,B0=ax===2?o.y0:o.z0,B1=ax===2?o.y1:o.z1;a0=Math.min(a0,A0);a1=Math.max(a1,A1);b0=Math.min(b0,B0);b1=Math.max(b1,B1);}
    const mg=.01*Math.max(.2,_cV.distanceTo(orb.tgt));a0-=mg;a1+=mg;b0-=mg;b1+=mg;
    const e=Z.matrixWorld.elements;e.fill(0);e[15]=1;if(ax===0){e[1]=a1-a0;e[6]=b1-b0;e[12]=at;e[13]=a0;e[14]=b0;}else if(ax===1){e[0]=a1-a0;e[6]=b1-b0;e[12]=a0;e[13]=at;e[14]=b0;}else{e[0]=a1-a0;e[5]=b1-b0;e[12]=a0;e[13]=b0;e[14]=at;}
    Z.visible=true;CAP.shown=true;}
  if(any){CAP.tex.needsUpdate=true;capCheck([CAP.mA,CAP.mB,CAP.mQ,...CAP.mC]);if(CAP.quads.some(q=>q.visible&&!CAP.okP.has(renderer.properties.get(q.material).currentProgram)))DRAW.force=true;}
  }finally{CAP.scn.children.length=0;renderer.setRenderTarget(prev);renderer.autoClear=ac;renderer.sortObjects=so;renderer.setClearAlpha(ca);}
  if(CAP.pend)DRAW.force=true;CAP.stats.pieces=id;CAP.stats.ms=performance.now()-T0;}
/* fila de la tabla de una pieza: color y clase, brillo propio y grosor de banda, ejes propios, opacidad, luz, grises y perfil de tendón */
function capRow(D,o,it){const m=it.m,u=m.userData,mt=m.material,g=m.geometry,c=u.c.en,I=it.I,at=ATLAS_U.value>.5;let kind=CAP_KIND[it.b];if(kind===undefined)kind=7;const fc=it.b==='muscular'&&FIBROC.test(c);if(fc)kind=2;else if(it.ct)kind=9;else
  if(it.b==='oseo'){if(/^Sinus of/i.test(c))kind=10;else if(/cartilage/i.test(c))kind=9;else if(/tooth|incisor|canine|premolar|molar/i.test(c))kind=7;}
  else if(it.b==='nervioso_central'&&LCR.test(c))kind=11;
  else if(u.medp)kind=2;/* B11.7: piezas de la médula por niveles: color propio de cada tracto en el corte */
  else if(it.b==='arterial'&&/atrium|ventric|auricle|leaflet|valve|papillary|septum|chordae|heart|myocard|pericard/i.test(c))kind=7;
  const T=/^(ag|sq|lv)/.test(u.state||''),vt=g.attributes.vtint;_cC.copy(mt.color);
  if(vt&&vt.array&&!T&&!u.medp){const a=vt.array,n=vt.count,st=Math.max(1,n/12|0);let r=0,gg=0,b=0,w=0,k=0;for(let i=0;i<n;i+=st){r+=a[i*4];gg+=a[i*4+1];b+=a[i*4+2];w+=a[i*4+3];k++;}w/=k*255;
    if(kind===1&&at){const tv=(r+gg+b)/(k*765);_cC.setRGB(.30,.040,.026).multiplyScalar(.8+.38*tv+.12);}
    else if(w>0){const f=x=>Math.pow(x/(k*255),2.2);_cC.r+=(f(r)-_cC.r)*w;_cC.g+=(f(gg)-_cC.g)*w;_cC.b+=(f(b)-_cC.b)*w;}}
  if(u.medG)_cC.copy(MED_GC);/* B11.7: tramo lesionado de una vía de la médula: gris también en la tapa */
  if(at){if(kind===3){_cC.r*=.82;_cC.g*=.62;_cC.b*=.62;}else if(kind===4){_cC.r+=(.03-_cC.r)*.75;_cC.g+=(.13-_cC.g)*.75;_cC.b+=(.30-_cC.b)*.75;}else if(kind===5){_cC.r+=(.82-_cC.r)*.78;_cC.g+=(.58-_cC.g)*.78;_cC.b+=(.12-_cC.b)*.78;}}
  if(it.ct)_cC.setRGB(.56,.68,.77);
  let lum=0,thk=kind===0?Math.min(I.sh?.0011:.002,Math.max(.0005,.028*Math.cbrt(I.V))):kind===1?.0005:kind===3?.0007:kind===4?.0004:kind===5?.0003:0;
  if(kind===6){for(const q of CAP_LUMEN)if(q[0].test(c)){thk=q[1];lum=q[2];break;}}
  const em=u.medG?null:mt.emissive,ei=em&&!T?(mt.emissiveIntensity||0)*.5:0,gk=it.ct?[.52,.46]:fc?GRAYK.articular:GRAYK[it.b]||GRAYK.soft;
  D[o]=_cC.r;D[o+1]=_cC.g;D[o+2]=_cC.b;D[o+3]=kind;D[o+4]=em?em.r*ei:0;D[o+5]=em?em.g*ei:0;D[o+6]=em?em.b*ei:0;D[o+7]=thk;
  const p=g.attributes.position.array,f=I.f,E=m.matrixWorld.elements,w=j=>{const x=p[j],y=p[j+1],z=p[j+2];return [E[0]*x+E[4]*y+E[8]*z+E[12],E[1]*x+E[5]*y+E[9]*z+E[13],E[2]*x+E[6]*y+E[10]*z+E[14]];};
  const a=w(f[0]),b=w(f[1]),d=w(f[2]);let x=b[0]-a[0],y=b[1]-a[1],z=b[2]-a[2];const L=Math.hypot(x,y,z)||1e-6;x/=L;y/=L;z/=L;
  let X=d[0]-a[0],Y=d[1]-a[1],Z=d[2]-a[2];const t=X*x+Y*y+Z*z;X-=t*x;Y-=t*y;Z-=t*z;let l=Math.hypot(X,Y,Z);if(l<1e-7){X=-y;Y=x;Z=0;l=Math.hypot(X,Y)||1;}X/=l;Y/=l;Z/=l;
  const R=[x,y,z,X,Y,Z,y*Z-z*Y,z*X-x*Z,x*Y-y*X];for(let j=0;j<3;j++){const q=o+8+j*4;D[q]=R[j*3];D[q+1]=R[j*3+1];D[q+2]=R[j*3+2];D[q+3]=-(R[j*3]*a[0]+R[j*3+1]*a[1]+R[j*3+2]*a[2]);}
  D[o+20]=it.op;D[o+21]=lum;D[o+22]=gk[0];D[o+23]=gk[1];D[o+24]=L;D[o+25]=I.sh||0;D[o+26]=it.ct?1:0;D[o+27]=it.tn?-4000:I.tn?4000:0;/* c6.w: 0 sin tendón propio; > 0 vientre y < 0 tendón, con el número de la otra parte */
  if(kind===1)D.set(capProf(g,f),o+28);}
scene.onBeforeRender=(r,s,cam,rt)=>{if(s.overrideMaterial)return;if(rt||!cam.isPerspectiveCamera){if(CAP_U.value||CAP.shown)capOff();return;}
  try{capUpdate(cam);}catch(e){try{capOff();}catch(_){}if(r.getContext().isContextLost())return;/* al perder el contexto no se desactiva: vuelve al recuperarlo */
   CAP.on=false;DRAW.force=true;console.warn('corte',e);}};
renderer.domElement.addEventListener('webglcontextrestored',()=>{CAP.okP=new WeakSet();if(CAP.shT)CAP.shT.needsUpdate=true;if(CAP.tex)CAP.tex.needsUpdate=true;DRAW.force=true;});
/* Pieza que se ve en un punto de la superficie del corte (null si ahí no hay superficie cortada). ndc: −1…1 */
const _cPx=new Uint8Array(4);
function capHit(ndc){if(!CAP.on||!CAP.shown||!CAP.rt)return null;const w=CAP.rt.width,h=CAP.rt.height,x=Math.floor((ndc.x+1)/2*w),y=Math.floor((ndc.y+1)/2*h);if(x<0||y<0||x>=w||y>=h)return null;
  try{renderer.readRenderTargetPixels(CAP.rt,x,y,1,1,_cPx);}catch(e){return null;}if(!_cPx[2])return null;const m=CAP.list[_cPx[0]+256*_cPx[1]],pl=clipArr[_cPx[2]-1];if(!m||!pl||!m.parent)return null;
  ray.setFromCamera(ndc,camera);const pt=ray.ray.intersectPlane(pl,new V3());return pt?{object:m,point:pt}:null;}
const labelsEl=$('#labels');const labels=[];
function addLabel(text,getPos,cls,group){const el=document.createElement('div');el.className='lbl '+(cls||'');el.textContent=text;el.hidden=true;labelsEl.appendChild(el);const L={el,getPos,group,show:false,co:group==='phy'||group==='lm'};labels.push(L);return L;}
[['Superior',[0,1.82,0]],['Inferior',[0,-0.04,0]],['Anterior',[0,1.1,0.32]],['Posterior',[0,1.1,-0.32]],['Derecha',[-0.5,1.1,0]],['Izquierda',[0.5,1.1,0]],['Medial',[-0.05,0.6,0.12]],['Lateral',[-0.24,0.6,0.0]]].forEach(([t,p])=>addLabel(t,()=>new V3(...p),'','dir'));
axisObjs.forEach(a=>addLabel(a.label,()=>a.tip,'','axis'));
for(const k in PLANES){const p=PLANES[k];addLabel('Plano '+p.n.split(' ')[0].toLowerCase(),()=>k==='sag'?new V3(p.pos,1.82,0.28):k==='fro'?new V3(0.42,1.82,p.pos):new V3(0.44,p.pos,0.28),'','plane:'+k);}
const tagLabel=addLabel('',()=>null,'tag','tag');
function removeLabels(group){for(let i=labels.length-1;i>=0;i--) if(labels[i].group===group){labels[i].el.remove();labels.splice(i,1);}}
let showAxes=store.get('axes',false),showDir=store.get('dir',false);
function sectView(){const k=Object.keys(PLANES).find(k=>PLANES[k].cut);if(!k)return;const p=PLANES[k];
  orb.T.tgt.set(k==='sag'?p.pos:0,k==='tra'?p.pos:0.95,k==='fro'?p.pos:0);setView({sag:'lati',fro:'ant',tra:'sup'}[k]);orb.T.r=k==='tra'?1.1:2.2;orb.T.tgt.set(k==='sag'?p.pos:0,k==='tra'?p.pos:0.95,k==='fro'?p.pos:0);}
function renderSect(){const el=$('#sectCard');if(!el)return;
  el.innerHTML=`<h3>Cortes tipo imagen médica</h3><p class="muted small">Activa «Cortar el modelo» en un plano. La superficie cortada se rellena con el color de cada tejido, como en una pieza de disección; también puede verse en escala de grises aproximada de TC o de RM ponderada en T1.</p>
   <div class="seg" role="group" aria-label="Aspecto del corte">${[['Color real',0],['TC',1],['RM T1',2]].map(([t,v])=>`<button class="btn${SECT.img===v?' pri':''}" data-img="${v}">${t}</button>`).join('')}</div>
   <label class="chk"><input type="checkbox" id="slabChk" ${SECT.slab?'checked':''}> Solo la lámina del corte (como un tomograma)</label>
   <div class="row"><button class="btn" id="sectView">Mirar el corte de frente</button><button class="btn" id="sectAx">Corte axial en la pelvis</button></div>
   <p class="muted small">Los grises son una aproximación didáctica según el tipo de tejido, no una imagen real: en TC el hueso es blanco y el aire negro; en RM T1 la grasa es brillante y el hueso cortical y la sangre en movimiento, oscuros.</p>
   <p class="muted small">${{fr:"L'épaisseur du cartilage articulaire et de l'os cortical est une approximation pédagogique : ce ne sont pas des mesures de ce corps. Le cartilage n'est dessiné que dans les articulations des membres où le modèle le permet. S’il n’apparaît pas, cela ne signifie pas qu’il est absent. Son épaisseur réelle varie sur chaque surface et d’une personne à l’autre. Certaines articulations, comme l’articulation temporo-mandibulaire, sont recouvertes de fibrocartilage.",de:'Die Dicke des Gelenkknorpels und der Knochenrinde ist eine didaktische Näherung, keine Messung dieses Körpers. Knorpel wird nur in den Gelenken der Gliedmaßen gezeichnet, bei denen das Modell es zulässt. Wird kein Knorpel gezeigt, kann er trotzdem vorhanden sein. Seine tatsächliche Dicke variiert innerhalb jeder Fläche und von Mensch zu Mensch. Manche Gelenke, etwa das Kiefergelenk, sind mit Faserknorpel bedeckt.'}[LANG]||TL('El grosor del cartílago articular y de la cortical del hueso es una aproximación didáctica, no una medida de este cuerpo. El cartílago solo se dibuja en las articulaciones de los miembros en las que el modelo lo permite. Que no aparezca no significa que no exista. El grosor real varía dentro de cada superficie y entre personas. Algunas articulaciones, como la temporomandibular, están cubiertas de fibrocartílago.','The thickness of articular cartilage and cortical bone is a teaching approximation, not a measurement of this body. Cartilage is drawn only in the limb joints where the model allows it. If cartilage is not shown, it may still be present. Its real thickness varies across each surface and between people. Some joints, such as the temporomandibular joint, are covered by fibrocartilage.','A espessura da cartilagem articular e do osso cortical é uma aproximação didática, não uma medida deste corpo. A cartilagem só é desenhada nas articulações dos membros em que o modelo permite. Se a cartilagem não aparece, isso não significa que ela não exista. A espessura real varia em cada superfície e entre as pessoas. Algumas articulações, como a temporomandibular, são revestidas por fibrocartilagem.')}</p>`;
  el.querySelectorAll('[data-img]').forEach(b=>b.onclick=()=>{SECT.img=+b.dataset.img;store.set('sect',SECT);renderSect();updatePlanes();});
  $('#slabChk').onchange=e=>{SECT.slab=e.target.checked?6:0;store.set('sect',SECT);updatePlanes();};
  $('#sectView').onclick=sectView;
  $('#sectAx').onclick=()=>{for(const k in PLANES){PLANES[k].cut=k==='tra';PLANES[k].show=k==='tra';}PLANES.tra.pos=BODY==='m'?0.86:0.86;renderPlanes();updatePlanes();sectView();};}
/* Recorrido animado del corte, de un extremo al otro y vuelta. Con «reducir movimiento» no se anima: cada pulsación avanza
   1 cm. Mientras se mueve no escribe en el almacenamiento; la posición se guarda al parar. */
const SWEEP={k:'',d:1,t:0,raf:0};
const sweepCalm=()=>{try{return matchMedia('(prefers-reduced-motion: reduce)').matches;}catch(e){return false;}};
function sweepTxt(k){return sweepCalm()?TL('Avanzar 1 cm','Move 1 cm','Avançar 1 cm'):SWEEP.k===k?TL('Parar el recorrido','Stop the sweep','Parar o percurso'):TL('Recorrer el corte','Sweep the section','Percorrer o corte');}
function sweepMove(k,dx){const p=PLANES[k];p.pos+=dx*SWEEP.d;if(p.pos>=p.max){p.pos=p.max;SWEEP.d=-1;}else if(p.pos<=p.min){p.pos=p.min;SWEEP.d=1;}
  const i=document.querySelector('#planeCards input[data-pl="'+k+'"]');if(i)i.value=p.pos;}
function sweepBtns(){/* sin rehacer las tarjetas: no corta el arrastre del deslizador */document.querySelectorAll('#planeCards [data-pgo]').forEach(b=>{b.textContent=sweepTxt(b.dataset.pgo);b.setAttribute('aria-pressed',SWEEP.k===b.dataset.pgo);});}
function sweepStop(){if(!SWEEP.k)return;cancelAnimationFrame(SWEEP.raf);SWEEP.k='';updatePlanes();sweepBtns();}
function sweepGo(k){if(SWEEP.k===k){sweepStop();return;}if(SWEEP.k)sweepStop();const p=PLANES[k];if(!p.cut)p.cut=p.show=true;
  if(sweepCalm()){sweepMove(k,.01);updatePlanes();renderPlanes();return;}
  SWEEP.k=k;SWEEP.t=0;updatePlanes();renderPlanes();
  const step=now=>{if(SWEEP.k!==k)return;if(!p.cut||currentTab!=='planos'||LOC.on){sweepStop();return;}
    const dt=SWEEP.t?Math.min(.05,(now-SWEEP.t)/1000):0;SWEEP.t=now;sweepMove(k,dt*(p.max-p.min)/14);planesApply();DRAW.force=true;SWEEP.raf=requestAnimationFrame(step);};
  SWEEP.raf=requestAnimationFrame(step);}
function renderPlanes(){const wrap=$('#planeCards');wrap.innerHTML='';renderSect();
  for(const k in PLANES){const p=PLANES[k];const c=document.createElement('div');c.className='card';c.style.marginBottom='10px';
    c.innerHTML=`<div class="plane-h"><b><span class="swatch" style="background:var(${planeCols[k]})"></span>${TL('Plano '+p.n.toLowerCase(),{sag:'Sagittal plane',fro:'Frontal (coronal) plane',tra:'Transverse (horizontal) plane'}[k],{sag:'Plano sagital',fro:'Plano frontal (coronal)',tra:'Plano transversal (horizontal)'}[k])}</b><button class="sw" role="switch" aria-checked="${p.show}" aria-label="Mostrar plano ${p.n}"></button></div>
      <p class="muted small">${TL(`${p.desc} Eje perpendicular: ${p.axis.toLowerCase()}.`,{sag:'Divides the body into right and left. Perpendicular axis: frontal (mediolateral).',fro:'Divides the body into anterior and posterior. Perpendicular axis: sagittal (anteroposterior).',tra:'Divides the body into superior and inferior. Perpendicular axis: longitudinal (vertical).'}[k],{sag:'Divide o corpo em direita e esquerda. Eixo perpendicular: frontal (mediolateral).',fro:'Divide o corpo em anterior e posterior. Eixo perpendicular: sagital (anteroposterior).',tra:'Divide o corpo em superior e inferior. Eixo perpendicular: longitudinal (vertical).'}[k])}</p>
      <input type="range" min="${p.min}" max="${p.max}" step="0.002" value="${p.pos}" aria-label="Posición del plano ${p.n}">
      <label class="chk"><input type="checkbox" ${p.cut?'checked':''}> Cortar el modelo en este plano</label>
      <div class="row"><button class="btn" data-pinv aria-pressed="${!!p.inv}">${TL('Conservar el otro lado','Keep the other side','Manter o outro lado')}</button><button class="btn" data-pgo="${k}" aria-pressed="${SWEEP.k===k}">${sweepTxt(k)}</button></div>`;
    c.querySelector('[data-pinv]').onclick=e=>{p.inv=!p.inv;e.currentTarget.setAttribute('aria-pressed',p.inv);updatePlanes();};
    c.querySelector('[data-pgo]').onclick=()=>sweepGo(k);
    c.querySelector('.sw').onclick=e=>{p.show=!p.show;e.currentTarget.setAttribute('aria-checked',p.show);updatePlanes();};
    c.querySelector('input[type=range]').dataset.pl=k;c.querySelector('input[type=range]').oninput=e=>{sweepStop();p.pos=+e.target.value;updatePlanes();};
    c.querySelector('input[type=checkbox]').onchange=e=>{p.cut=e.target.checked;if(p.cut&&!p.show){p.show=true;c.querySelector('.sw').setAttribute('aria-checked',true);}updatePlanes();};
    wrap.appendChild(c);}}
$('#axesChk').checked=showAxes;$('#dirChk').checked=showDir;
$('#axesChk').onchange=e=>{showAxes=e.target.checked;store.set('axes',showAxes);};
$('#dirChk').onchange=e=>{showDir=e.target.checked;store.set('dir',showDir);};

