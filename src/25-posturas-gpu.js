/* ───────── Posturas en la GPU (kp) ─────────
   Mientras un movimiento avanza, la CPU no deforma los vértices en cada fotograma. De cada movimiento que depende de un
   parámetro (fase de la marcha o de la sentadilla, ángulo del rango articular…) se calculan unas pocas posturas con el
   deform de siempre, en su modo completo, y el sombreador interpola entre dos de ellas.
   · Cada pieza lleva una matriz «portadora»: el producto de los giros de las articulaciones de las que cuelga (las mismas
     operaciones de poseOps, con el peso constante de la pieza). Se calcula exacta en cada fotograma. Un hueso coincide con
     su portadora: no se interpola nunca.
   · De cada postura calculada, cada pieza guarda una clave solo si la necesita (si interpolando entre las que ya tiene se
     aparta más de su tolerancia): la posición de cada vértice en el sistema de su portadora (16 bits) y la normal (octaedro,
     16 bits), 8 bytes por vértice. Un hueso guarda una sola clave; un músculo del muslo, las que pida la marcha.
   · El sombreador (trozos comunes de three.js, cambiados al arrancar) hace transformed = mix(kpA, kpB, kpU.x). kpU es un
     uniforme por pieza: lib/three.min.js lleva una línea añadida que lo envía (tools/three_parche.js). Una pieza sin los
     atributos kpA/kpB recibe (0,0,0,1) y sigue como siempre: no hay variantes de programa nuevas.
   · Al parar, se calcula la postura exacta en la CPU, como antes. Quien lea posiciones en la CPU llama antes a kpSync().
   · ?cpu lo desactiva; con ?qa, window.__kp. Si algo falla, se desactiva solo (KP.ok=false) y todo sigue con el método anterior.
   Enganche para un paso posterior (contracción, capas): el final del trozo begin_vertex, donde «transformed» ya es la
   posición interpolada en el sistema de la portadora; kpU.yzw quedan libres para datos por pieza y fotograma. */
/* KPW: espera al empezar la marcha o la sentadilla (al final de este archivo) */
let KPW=null;
const KP={ok:true,on:true,BI:{value:new THREE.Matrix4()},trk:null,show:null,busy:false,bad:false,hold:false,keep:false,dirty:new Set(),E:null,cache:null,idle:0,skipT:0,lastB:0,costB:0,rev:0,last:null,fr:0,gsF:-1,gsV:'',chunk:30000,budShow:16,budShowMin:90,slow:false,oft:0,uLast:0,lentoK:4,/* en un equipo lento, tras una postura en la CPU que tarda d, la siguiente espera lentoK·d (con 7 no mejoraba) */budPre:90,budCpu:40,inT:-1e9,cj:null,cjChunk:30000,fT:0,fMs:0,fN:0,noAO:false,cpuMs:0,cpuAt:0,domT:0,only:null,tch:null,
  tol:0.0003,tolMax:0.0008,tolPeak:0.0018,tolSoft:0.0004,tolBone:0.00003,maxPoses:48,maxPosesSq:64,knExtra:16,tolN:12,maxBytes:0,urg:0.001,split:2,stats:{keys:0,builds:0,ms:0,drops:0,shown:0,clamp:0,fail:''}};
try{const q=new URLSearchParams(location.search);if(q.has('cpu'))KP.on=false;if(q.has('qa'))window.__kp=KP;}catch(e){}
/* Paleta de portadoras: las piezas rígidas de portadoras distintas (cada vértebra, cada costilla) se dibujan juntas si comparten material. Cada vértice
   del grupo lleva en kpA el número de su portadora, (n,0,0,1), y el sombreador coge su matriz de aquí (tres filas por portadora). Sin esto, el
   tronco, con casi 50 portadoras, hacía casi el doble de llamadas de dibujo. KP_PAL: cuántas caben con los uniformes del equipo (WebGL2 asegura 256) */
const KP_PAL=(()=>{try{return Math.max(0,Math.min(64,Math.floor((renderer.capabilities.maxVertexUniforms-112)/3)));}catch(e){return 0;}})(),KP_PALV={value:new Float32Array(Math.max(1,KP_PAL)*12)};
const KP_PARS='#define KP_ON\nuniform vec4 kpPal['+Math.max(1,KP_PAL)*3+'];\nattribute vec4 kpA;\nattribute vec4 kpB;\nuniform vec4 kpU;\nuniform mat4 kpBI;\nvec3 kpOct(float w){float a=floor(w/256.0);vec2 e=vec2(a+128.0,w-a*256.0)/127.5-1.0;vec3 v=vec3(e,1.0-abs(e.x)-abs(e.y));float t=max(-v.z,0.0);v.x+=v.x>=0.0?-t:t;v.y+=v.y>=0.0?-t:t;return normalize(v);}\nvec3 kpNrm(){return normalize(mix(kpOct(kpA.w),kpOct(kpB.w),kpU.x));}\n';
(function(){try{const C=THREE.ShaderChunk,P=THREE.Material.prototype,base=P.onBeforeCompile;
  if(!/"kpU"/.test(String(THREE.WebGLRenderer)))throw new Error('three.js sin el uniforme por pieza');
  if(!C||!C.begin_vertex||!C.beginnormal_vertex||C.morphtarget_pars_vertex==null||!/vec3 transformed/.test(C.begin_vertex))throw new Error('trozos');
  C.morphtarget_pars_vertex=KP_PARS+C.morphtarget_pars_vertex;
  C.begin_vertex+='\n#ifdef KP_ON\nif(kpA.w!=1.0){transformed=mix(kpA.xyz,kpB.xyz,kpU.x);}else if(kpA.x>0.5){int kq=int(kpA.x+0.5)*3-3;vec4 kv=vec4(transformed,1.0);transformed=vec3(dot(kpPal[kq],kv),dot(kpPal[kq+1],kv),dot(kpPal[kq+2],kv));}\n#endif\n';
  C.beginnormal_vertex+='\n#ifdef KP_ON\nif(kpA.w!=1.0){objectNormal=kpNrm();}else if(kpA.x>0.5){int kn=int(kpA.x+0.5)*3-3;objectNormal=vec3(dot(kpPal[kn].xyz,objectNormal),dot(kpPal[kn+1].xyz,objectNormal),dot(kpPal[kn+2].xyz,objectNormal));}\n#endif\n';
  /* todos los materiales reciben la inversa de la matriz del cuerpo (para las texturas de procedimiento) */
  Object.defineProperty(P,'onBeforeCompile',{configurable:true,get(){const f=this.__obc||base,me=this,w=function(sh,r){try{if(sh&&sh.uniforms){sh.uniforms.kpBI=KP.BI;sh.uniforms.kpPal=KP_PALV;}}catch(e){}return f.call(me,sh,r);};w.toString=()=>f.toString();return w;},set(f){this.__obc=f;}});
}catch(e){KP.ok=false;KP.stats.fail='instalar: '+e.message;}})();
/* todos los objetos tienen kpU (cero por defecto): así el uniforme nunca se queda con el valor de la pieza anterior */
try{THREE.Object3D.prototype.kpU=new THREE.Vector4(0,0,0,0);}catch(e){}
const KP_RIG=new THREE.Vector4(0,1,0,0);
const kpOids=new WeakMap();let kpOidN=0;function kpOid(o){if(!o||typeof o!=='object')return String(o);let k=kpOids.get(o);if(!k)kpOids.set(o,k=++kpOidN);return k;}
/* movimiento en curso: firma (si cambia, las claves no valen), parámetro y la función que da la postura de cualquier valor */
const kpSqAt=f=>{let a=SQ_PH[1][0],b=SQ_PH[1][1];for(let i=0;i<30;i++){const m=(a+b)/2;if(sqFrac(m)<f)a=m;else b=m;}const p=f<=0?0:f>=1?50:(a+b)/2;
    /* postura de esa profundidad sin tocar la animación: el solucionador parte siempre del mismo estado (sqCanon), igual que la animación */
    const k=['p','cur','root','lastPitch','lv'],v=k.map(x=>SQ[x]),q0=body.quaternion.clone(),p0=body.position.clone();let A;
    try{SQ.canon=true;SQ.lv=null;SQ.lastPitch=0;SQ.p=p;A=sqActive();A.root=SQ.root?{q:SQ.root.q.clone(),pos:SQ.root.pos.clone()}:null;}finally{SQ.canon=false;k.forEach((x,i)=>SQ[x]=v[i]);body.quaternion.copy(q0);body.position.copy(p0);body.updateMatrixWorld(true);}return A;};
function kpCtx(){if(currentTab!=='mov'||contraction||clipArr.length||(typeof PHY!=='undefined'&&PHY.on))return null;
  /* pruebas clínicas y ejercicios: el parámetro es la fracción k del recorrido */
  if(typeof CT!=='undefined'&&CT.on)return CT.test?{id:'c|'+kpOid(CT.test)+'|'+romSide,s:CT.k,lo:0,hi:1,cyc:false,play:true,at:k=>ctAct(k).act}:null;
  /* marcha: los ángulos de las articulaciones (GAIT_K) pasan de un nudo al siguiente cada 2 % con una curva en S (gInterp), quietos en cada
     nudo. Las claves se ponen en u, el parámetro en el que esa curva es una recta (kpGU): entre dos nudos, interpolar en u sigue a los
     ángulos. Con el patrón que estira el apoyo derecho (warp) los nudos de cada pierna no coinciden: ahí se usa la fase tal cual */
  if(gait.on){const pt=GAIT_P[gait.pat]||GAIT_P.normal;if(pt.warp)return {id:'g|'+gait.pat,s:gait.p,lo:0,hi:100,cyc:true,play:gait.play,at:s=>gxPose(false,((s%100)+100)%100)};
    return {id:'g|'+gait.pat+'|u',s:kpGU(gait.p),lo:0,hi:100,cyc:true,kn:2,play:gait.play,at:u=>gxPose(false,kpGUi(u))};}
  /* la sentadilla baja y sube por las mismas posturas: el parámetro es la profundidad (0–1), no el tiempo */
  if(SQ.on)return {id:'s|'+SQ.depth+JSON.stringify(sqProf()),s:sqFrac(SQ.p),lo:0,hi:1,cyc:false,play:SQ.play,at:kpSqAt};
  if(!curM||!(curM.max>0))return null;
  return {id:'r|'+kpOid(curJ)+'|'+kpOid(curM)+'|'+romSide,s:angle,lo:0,hi:curM.max,cyc:false,play:playing||(typeof AM!=='undefined'&&AM.on&&!!(AM.play||AM.tr))||(typeof EXP!=='undefined'&&EXP.on&&EXP.play),kn:kpRomKn(),at:s=>{const a0=angle;angle=s;try{const A=Object.entries(comps(s)).map(([k,cm])=>({k,jn:jname(k),q:qOf(jname(k),cm)}));A.rk=romRK(s);return A;}finally{angle=a0;}}};}
/* en el rango articular del hombro la forma de los músculos se mezcla entre posturas fijas cada GX_RD grados (gxKnotsR): ahí la velocidad
   cambia, así que son nudos, como los de la marcha (una clave en cada uno) */
function kpRomKn(){try{const c=comps(curM.max);return Object.keys(c).some(k=>/^(shoulder|sc|acr)(_|$)/.test(k))?GX_RD:0;}catch(e){return 0;}}
/* fase de la marcha → u y al revés: dentro de cada tramo de 2 %, u = nudo + 2·S(t), con S(t)=t²(3−2t), la curva de gInterp */
function kpGU(p){p=((p%100)+100)%100;const k=Math.min(49,Math.floor(p/2)),t=(p-2*k)/2;return 2*k+2*t*t*(3-2*t);}
function kpGUi(u){u=((u%100)+100)%100;const k=Math.min(49,Math.floor(u/2)),f=Math.max(0,Math.min(1,(u-2*k)/2));return 2*k+2*(0.5-Math.sin(Math.asin(1-2*f)/3));}
function kpGlobalSig(){if(KP.gsF===KP.fr)return KP.gsV;/* una vez por fotograma */let h=7,n=0;for(const m of meshes)if(visibleDeep(m)){n++;h=(Math.imul(h,31)+m.id)|0;}KP.gsF=KP.fr;return KP.gsV=BODY+'|'+GEOV+'|'+BONEV+'|'+meshes.length+'|'+n+'|'+h;}
function kpSort(A){for(const a of A)if(a.k==='tmj')tmjSide(a);return A.sort((a,b)=>(DEPTH[b.k.split('_')[0]]||0)-(DEPTH[a.k.split('_')[0]]||0));}
/* las operaciones de la postura, con el tobillo repartido como en deform */
function kpOps(active){const E=[];for(const o of poseOps(active)){if(/^ankle_/.test(o.jn)){const sp=ankleSplit(o);for(const x of [sp.md,sp.sw,sp.tw])if(x.ang>1e-6||x===sp.tw)E.push(x);}else E.push(o);}return E;}
const _kq=new THREE.Quaternion(),_kv=new V3(),_km=new THREE.Matrix4();
/* matriz portadora de un conjunto de articulaciones con su peso (en el orden de deform: de distal a proximal) */
function kpCar(E,set,cache){const k=set.k;let M=cache.get(k);if(M)return M;M=new THREE.Matrix4();if(set.size)for(const o of E){const w=set.get(o.jn);if(!w)continue;_kq.setFromAxisAngle(o.ax,o.ang*w);_kv.copy(o.p).applyQuaternion(_kq).negate().add(o.p);if(o.tr)_kv.addScaledVector(o.tr,w);_km.makeRotationFromQuaternion(_kq).setPosition(_kv);M.premultiply(_km);}cache.set(k,M);return M;}
function kpSet(pairs){pairs.sort((a,b)=>a[0]<b[0]?-1:1);const s=new Map(pairs);s.k=pairs.map(p=>p[0]+(p[1]===1?'':':'+p[1])).join(',');return s;}
/* portadoras posibles: las cadenas de articulaciones con peso constante de las piezas que ya tienen pesos (los huesos, sobre todo) */
function kpCands(){const o=new Map(),add=n=>{const s=kpSet(n);if(!o.has(s.k))o.set(s.k,s);};add([]);
  for(const m of meshes){const W=m.userData.W||{},n=m.userData.sp?spCarN(m.userData.sp.b):[];for(const j in W){if(SP_AX.test(j)||SP_RE.test(j))continue;const w=W[j];if(!w||!w.length)continue;const a=w[0];if(a>0.001&&Math.abs(w[w.length-1]-a)<1e-4&&Math.abs(w[w.length>>1]-a)<1e-4)n.push([j,a>0.9999?1:+a.toFixed(4)]);}if(!n.length)continue;add(n.slice());const f=n.filter(p=>!/^(subt|mdt)_/.test(p[0]));if(f.length!==n.length&&f.length)add(f);}
  return [...o.values()];}
function kpSamp(P,ns){const n=P.length/3,o=new Float32Array(ns*3);for(let k=0;k<ns;k++){const i=Math.floor(k*n/ns)*3;o[k*3]=P[i];o[k*3+1]=P[i+1];o[k*3+2]=P[i+2];}return o;}
/* elige la portadora que deja más quieta la pieza entre las posturas observadas (la primera es el reposo) */
function kpAssign(T,m){const ns=Math.min(12,m.geometry.attributes.position.count),R=m.userData.rest||m.geometry.attributes.position.array;let rs=null;
  const obs=T.obs.map(o=>({E:o.E,c:o.c,p:o.pos.get(m)||(rs||(rs=kpSamp(R,ns)))}));let best=null,bd=Infinity;const L=new Float64Array(ns*3),D=[];
  for(const c of T.cands){let d=0;for(let q=0;q<obs.length;q++){const I=_km.copy(kpCar(obs[q].E,c,obs[q].c)).invert().elements,p=obs[q].p;
      for(let k=0;k<ns*3;k+=3){const x=p[k],y=p[k+1],z=p[k+2],lx=I[0]*x+I[4]*y+I[8]*z+I[12],ly=I[1]*x+I[5]*y+I[9]*z+I[13],lz=I[2]*x+I[6]*y+I[10]*z+I[14];
        if(q===0){L[k]=lx;L[k+1]=ly;L[k+2]=lz;}else{const e=Math.abs(lx-L[k])+Math.abs(ly-L[k+1])+Math.abs(lz-L[k+2]);if(e>d)d=e;}}}
    D.push(d);if(d<bd-1e-7||(d<bd+1e-7&&best&&c.size<best.size)){bd=d;best=c;}}
  /* con una postura en la que alguna articulación apenas gira, varias cadenas empatan: se prefiere la que dicen los pesos de la pieza */
  const W=m.userData.W||{};{const own=m.userData.sp?spCarN(m.userData.sp.b).map(p=>p[0]):[];for(const j in W){if(SP_AX.test(j)||SP_RE.test(j))continue;const w=W[j];if(!w||!w.length)continue;let s=0;const st=Math.max(1,w.length>>5);let k=0;for(let i=0;i<w.length;i+=st){s+=w[i];k++;}if(s/k>0.5)own.push(j);}
    if(own.length){const key=own.sort().join(',');let alt=null,ad=Infinity;T.cands.forEach((c,i)=>{if([...c.keys()].sort().join(',')===key&&D[i]<ad){ad=D[i];alt=c;}});if(alt&&ad<=bd+0.004)best=alt;}}
  return best||T.cands[0];}
function kpEntry(T,m){let e=T.em.get(m);if(e)return e;const u=m.userData,s=restSph(m),c=s.center,h=s.radius+0.15,q=h/32767,n=m.geometry.attributes.position.count,hard=BS(u.sys)==='oseo'||u.sys==='insercion';
  e={m,set:kpAssign(T,m),cx:c.x,cy:c.y,cz:c.z,q,n,ns:Math.max(12,Math.min(n,Math.ceil(n/8))),tol:hard?KP.tolBone:KP.tolSoft,K:[],pend:0,ka:null,kb:null,auto:m.matrixAutoUpdate,cull:m.frustumCulled,geo:m.geometry};
  if(!Object.prototype.hasOwnProperty.call(m,'kpU'))m.kpU=new THREE.Vector4(0,0,0,0);T.em.set(m,e);T.es.push(e);return e;}
/* cuantiza una postura al sistema de la portadora. I: inversa de la portadora */
function kpQuant(e,P,N,I,out){const n=e.n,cx=e.cx,cy=e.cy,cz=e.cz,iq=1/e.q,i0=I[0],i1=I[1],i2=I[2],i4=I[4],i5=I[5],i6=I[6],i8=I[8],i9=I[9],i10=I[10],i12=I[12],i13=I[13],i14=I[14];let cl=0;
  for(let i=0,j=0,k=0;i<n;i++,j+=3,k+=4){const x=P[j],y=P[j+1],z=P[j+2];let a=Math.round((i0*x+i4*y+i8*z+i12-cx)*iq),b=Math.round((i1*x+i5*y+i9*z+i13-cy)*iq),c=Math.round((i2*x+i6*y+i10*z+i14-cz)*iq);
    if(a>32767||a<-32767||b>32767||b<-32767||c>32767||c<-32767){cl++;a=a>32767?32767:a<-32767?-32767:a;b=b>32767?32767:b<-32767?-32767:b;c=c>32767?32767:c<-32767?-32767:c;}
    out[k]=a;out[k+1]=b;out[k+2]=c;
    const nx=N[j],ny=N[j+1],nz=N[j+2];let ox=i0*nx+i4*ny+i8*nz,oy=i1*nx+i5*ny+i9*nz,oz=i2*nx+i6*ny+i10*nz;const l=Math.abs(ox)+Math.abs(oy)+Math.abs(oz)||1;ox/=l;oy/=l;
    if(oz<0){const t=ox;ox=(1-Math.abs(oy))*(t<0?-1:1);oy=(1-Math.abs(t))*(oy<0?-1:1);}
    let w=(Math.round((ox+1)*127.5)-128)*256+Math.round((oy+1)*127.5);if(w===1)w=2;out[k+3]=w;}
  return cl;}
/* normales de las muestras, codificadas como en kpQuant (octaedro, 8 bits por componente), y su decodificación (como el sombreador) */
function kpOct(nx,ny,nz,I){let ox=I[0]*nx+I[4]*ny+I[8]*nz,oy=I[1]*nx+I[5]*ny+I[9]*nz,oz=I[2]*nx+I[6]*ny+I[10]*nz;const l=Math.abs(ox)+Math.abs(oy)+Math.abs(oz)||1;ox/=l;oy/=l;
  if(oz<0){const t=ox;ox=(1-Math.abs(oy))*(t<0?-1:1);oy=(1-Math.abs(t))*(oy<0?-1:1);}let w=(Math.round((ox+1)*127.5)-128)*256+Math.round((oy+1)*127.5);if(w===1)w=2;return w;}
const _kpd=[0,0,0];function kpDec(w,o){const a=Math.floor(w/256);let x=(a+128)/127.5-1,y=(w-a*256)/127.5-1,z=1-Math.abs(x)-Math.abs(y);const t=Math.max(-z,0);x+=x>=0?-t:t;y+=y>=0?-t:t;const l=Math.hypot(x,y,z)||1;o[0]=x/l;o[1]=y/l;o[2]=z/l;return o;}
function kpSampN(e,N,I){const si=e.si,ns=si?si.length:e.ns,n=e.n,o=new Int16Array(ns);for(let k=0;k<ns;k++){const j=(si?si[k]:Math.floor(k*n/ns))*3;o[k]=kpOct(N[j],N[j+1],N[j+2],I);}return o;}
const _kna=[0,0,0],_knb=[0,0,0],_knc=[0,0,0];
/* error de la normal interpolada (grados) en las muestras: entre dos claves el sombreador mezcla las normales; un triángulo que gira deprisa
   (casi degenerado) puede quedar a más de 30° aunque la posición esté dentro (abducción del hombro con 48 posturas: 38–64°) */
function kpNErr(A,B,t,C){const a=kpNDec(A,true),b=kpNDec(B,true),c=kpNDec(C,false);let mn=1;/* el menor coseno: un solo acos al final (antes, uno por muestra) */
  for(let i=0,j=0;i<C.length;i++,j+=3){const x=a[j]+(b[j]-a[j])*t,y=a[j+1]+(b[j+1]-a[j+1])*t,z=a[j+2]+(b[j+2]-a[j+2])*t,l=Math.sqrt(x*x+y*y+z*z)||1,d=(x*c[j]+y*c[j+1]+z*c[j+2])/l;if(d<mn)mn=d;}
  return mn<1?Math.acos(Math.max(-1,mn))*180/Math.PI:0;}
/* normales de las muestras descodificadas (como kpDec). Las de las claves se guardan mientras se calculan las claves (se descodificaban en cada
   comparación) y se sueltan al terminar (kpDone): ocupan seis veces más que los códigos */
const KP_ND=new Map();let KP_NDt=null;function kpNDec(W,keep){let o=keep&&KP_ND.get(W);if(o)return o;o=new Float32Array(W.length*3);for(let i=0;i<W.length;i++){kpDec(W[i],_kna);o[i*3]=_kna[0];o[i*3+1]=_kna[1];o[i*3+2]=_kna[2];}if(keep){if(KP_NDt!==KP.trk){KP_ND.clear();KP_NDt=KP.trk;}KP_ND.set(W,o);}return o;}
function kpSampQ(e,P,I){const si=e.si,ns=si?si.length:e.ns,n=e.n,o=new Int16Array(ns*3),cx=e.cx,cy=e.cy,cz=e.cz,iq=1/e.q;for(let k=0;k<ns;k++){const j=(si?si[k]:Math.floor(k*n/ns))*3,x=P[j],y=P[j+1],z=P[j+2];
    o[k*3]=Math.max(-32767,Math.min(32767,Math.round((I[0]*x+I[4]*y+I[8]*z+I[12]-cx)*iq)));o[k*3+1]=Math.max(-32767,Math.min(32767,Math.round((I[1]*x+I[5]*y+I[9]*z+I[13]-cy)*iq)));o[k*3+2]=Math.max(-32767,Math.min(32767,Math.round((I[2]*x+I[6]*y+I[10]*z+I[14]-cz)*iq)));}return o;}
function kpAttr(T,arr){const a=new THREE.BufferAttribute(arr,4);if(!KP.keep)a.onUpload(function(){if(T.hold)this.up=true;/* hasta elegir las muestras con todas las primeras posturas (kpHotAll) */else this.array=null;});/* KP.keep (pruebas): conserva los datos para comparar con el cálculo directo */T.attrs.push(a);T.bytes+=arr.byteLength;return a;}
/* claves de la pieza que rodean a s y la fracción entre ellas (solo las activas, si se pide) */
function kpBr(T,e,s,act){const K=e.K,R=T.hi-T.lo;let a=null,b=null;for(let i=0;i<K.length;i++){const k=K[i];if(act&&!k.on)continue;if(k.s<=s)a=k;else{b=k;break;}}
  let sa=a?a.s:0,sb=b?b.s:0;
  if(T.cyc){if(!a){for(let i=K.length-1;i>=0;i--)if(!act||K[i].on){a=K[i];break;}if(a)sa=a.s-R;}if(!b){for(let i=0;i<K.length;i++)if(!act||K[i].on){b=K[i];break;}if(b)sb=b.s+R;}}
  else{if(!a){a=b;sa=sb;}if(!b){b=a;sb=sa;}}
  if(!a||!b)return null;const d=sb-sa;return {a,b,sa,sb,t:d>1e-12?(s-sa)/d:0};}
/* una postura calculada llega a una pieza: si interpolando entre sus claves ya queda dentro de su tolerancia, no guarda nada.
   Devuelve el error (m) que tenía antes de guardarla; H acumula el histograma de errores de las muestras */
/* muestras de cada pieza: una de cada ocho vértices y, además, los que más se deforman entre sus dos primeras posturas (e.si). Con solo las
   regulares, unos pocos vértices muy deformados (vasto medial junto a la rótula en el puente: 5 mm) no se veían y la pieza no guardaba clave */
function kpHot(e,P,I){const K0=e.K[0],F=K0.full,n=e.n,cx=e.cx,cy=e.cy,cz=e.cz,q=e.q,d=new Float32Array(n);
  for(let i=0,j=0,k=0;i<n;i++,j+=3,k+=4){const x=P[j],y=P[j+1],z=P[j+2],a=(I[0]*x+I[4]*y+I[8]*z+I[12]-cx)/q-F[k],b=(I[1]*x+I[5]*y+I[9]*z+I[13]-cy)/q-F[k+1],c=(I[2]*x+I[6]*y+I[10]*z+I[14]-cz)/q-F[k+2];d[i]=a*a+b*b+c*c;}
  const H=Math.min(n,Math.max(24,Math.ceil(n/16))),S=new Set();for(let k=0;k<e.ns;k++)S.add(Math.floor(k*n/e.ns));kpTop(d,H,S);
  e.si=Int32Array.from([...S].sort((a,b)=>a-b));const sm=new Int16Array(e.si.length*3),sn=new Int16Array(e.si.length);for(let k=0;k<e.si.length;k++){const o=e.si[k]*4;sm[k*3]=F[o];sm[k*3+1]=F[o+1];sm[k*3+2]=F[o+2];sn[k]=F[o+3];}K0.sm=sm;K0.smN=sn;K0.full=null;}
/* al terminar las primeras posturas: las muestras de cada pieza con dos claves o más se eligen otra vez con todas ellas: los vértices que
   más se apartan de la primera clave y los que peor quedan interpolando cada clave entre sus vecinas (la curvatura). Con solo las dos
   primeras posturas, en la marcha quedaban fuera vértices del gemelo con 2,8 mm de error que las muestras no veían */
/* los H índices de d con valor más alto, sin ordenar todo (selección rápida): ordenar cada pieza era una tarea larga al arrancar */
function kpTop(d,H,S){const n=d.length;if(H>=n){for(let i=0;i<n;i++)S.add(i);return;}const c=Float32Array.from(d);let lo=0,hi=n-1;const k=H-1;
  while(lo<hi){const pv=c[(lo+hi)>>1];let i=lo,j=hi;while(i<=j){while(c[i]>pv)i++;while(c[j]<pv)j--;if(i<=j){const x=c[i];c[i]=c[j];c[j]=x;i++;j--;}}if(k<=j)hi=j;else if(k>=i)lo=i;else break;}
  const th=c[k];let m=0;for(let i=0;i<n&&m<H;i++)if(d[i]>th){S.add(i);m++;}for(let i=0;i<n&&m<H;i++)if(d[i]===th&&!S.has(i)){S.add(i);m++;}}
function kpHotAll(T){const R=T.hi-T.lo;
  for(const e of T.es){const K=e.K,nk=K.length;if(nk<2||K.some(k=>!k.a||!k.a.array))continue;const n=e.n,d1=new Float32Array(n),d2=new Float32Array(n),d3=new Float32Array(n),A0=K[0].a.array;
    for(let j=1;j<nk;j++){const A=K[j].a.array;for(let i=0,o=0;i<n;i++,o+=4){const x=A[o]-A0[o],y=A[o+1]-A0[o+1],z=A[o+2]-A0[o+2],d=x*x+y*y+z*z;if(d>d1[i])d1[i]=d;}}
    let cur=false;for(let j=0;j<nk;j++){let a=j-1,b=j+1,sa,sb;const s=K[j].s;if(a<0){if(!T.cyc||nk<3)continue;a=nk-1;sa=K[a].s-R;}else sa=K[a].s;if(b>=nk){if(!T.cyc||nk<3)continue;b=0;sb=K[0].s+R;}else sb=K[b].s;
      const t=(s-sa)/(sb-sa),P=K[a].a.array,Q=K[b].a.array,M=K[j].a.array;cur=true;
      for(let i=0,o=0;i<n;i++,o+=4){const x=P[o]+(Q[o]-P[o])*t-M[o],y=P[o+1]+(Q[o+1]-P[o+1])*t-M[o+1],z=P[o+2]+(Q[o+2]-P[o+2])*t-M[o+2],d=x*x+y*y+z*z;if(d>d2[i])d2[i]=d;
        /* normal: diferencia de los dos bytes del octaedro (aproximada, sin decodificar: decodificar cada vértice de cada clave tardaba 0,6 s a ×6) */
        const pw=P[o+3],qw=Q[o+3],mw=M[o+3],pa=pw>>8,qa=qw>>8,ma=mw>>8,ea=pa+(qa-pa)*t-ma,eb=(pw&255)+((qw&255)-(pw&255))*t-(mw&255),dn=ea*ea+eb*eb;if(dn>d3[i])d3[i]=dn;}}
    const H=Math.min(n,Math.max(24,Math.ceil(n/16))),S=new Set();for(let k=0;k<e.ns;k++)S.add(Math.floor(k*n/e.ns));
    for(const d of cur?[d1,d2]:[d1])kpTop(d,H,S);if(cur)kpTop(d3,Math.min(n,Math.max(8,Math.ceil(n/64))),S);
    e.si=Int32Array.from([...S].sort((a,b)=>a-b));const ns=e.si.length;
    for(const k of K){const A=k.a.array,sm=new Int16Array(ns*3),sn=new Int16Array(ns);for(let q=0;q<ns;q++){const o=e.si[q]*4;sm[q*3]=A[o];sm[q*3+1]=A[o+1];sm[q*3+2]=A[o+2];sn[q]=A[o+3];}k.sm=sm;k.smN=sn;k.full=null;}}
  T.hold=false;for(const a of T.attrs)if(a.up)a.array=null;}
function kpAdd(T,e,s,E,P,N,cache,H){if(e.rig&&e.K.length)return 0;const I=_km.copy(kpCar(E,e.set,cache)).invert().elements;if(e.K.length===1&&e.K[0].full&&e.K[0].s!==s)kpHot(e,P,I);const sm=kpSampQ(e,P,I);let err=Infinity,smN=null;
  if(e.K.length){for(const k of e.K)if(k.s===s)return 0;const br=kpBr(T,e,s,false),A=br.a.sm,B=br.b.sm,t=br.t,q=e.q;let mx=0;
    for(let i=0;i<sm.length;i+=3){const dx=A[i]+(B[i]-A[i])*t-sm[i],dy=A[i+1]+(B[i+1]-A[i+1])*t-sm[i+1],dz=A[i+2]+(B[i+2]-A[i+2])*t-sm[i+2],d=dx*dx+dy*dy+dz*dz;if(d>mx)mx=d;if(H){const h=Math.sqrt(d)*q*20000;H[h>100?100:h|0]++;}}
    err=Math.sqrt(mx)*q;
    /* la normal: más de KP.tolN grados cuenta como un error de posición proporcional (con el doble, el tramo se parte) */
    if(N&&br.a.smN&&br.b.smN){smN=kpSampN(e,N,I);const ne=kpNErr(br.a.smN,br.b.smN,t,smN);if(ne>KP.tolN)err=Math.max(err,KP.tolPeak*ne/KP.tolN);}
    if(KPW&&T.ini){const d=kpFull(e,P,I,br);if(d>0.001&&d>err)err=d;}
    if(err<=e.tol)return err;}
  const out=new Int16Array(e.n*4),cl=kpQuant(e,P,N,I,out);if(cl){KP.stats.clamp+=cl;(KP.stats.who=KP.stats.who||{})[e.m.userData.c.id]=e.set.k+' s='+s;}const key={s,a:kpAttr(T,out),sm,smN:N?smN||kpSampN(e,N,I):null,on:!KP.show||!e.K.length,full:!e.K.length&&!e.si?out:null/* hasta elegir las muestras (kpHot) */};let i=0;while(i<e.K.length&&e.K[i].s<s)i++;e.K.splice(i,0,key);if(!key.on)e.pend++;KP.stats.keys++;return err;}
/* error de la interpolación en todos los vértices. En la espera inicial las claves aún están enteras en la memoria (no se han subido): con solo
   las muestras no se veían las puntas de los tendones del pie (tibial posterior al despegar los dedos: 21 mm) */
function kpFull(e,P,I,br){const A=br.a.a.array,B=br.b.a.array,t=br.t,q=e.q;if(!A||!B||!A.length||!B.length)return 0;let mx=0;const X=e.cx,Y=e.cy,Z=e.cz;
  for(let i=0,j=0,n=e.n;i<n;i++,j+=4){const x=P[i*3],y=P[i*3+1],z=P[i*3+2],dx=(A[j]+(B[j]-A[j])*t)*q+X-(I[0]*x+I[4]*y+I[8]*z+I[12]),dy=(A[j+1]+(B[j+1]-A[j+1])*t)*q+Y-(I[1]*x+I[5]*y+I[9]*z+I[13]),dz=(A[j+2]+(B[j+2]-A[j+2])*t)*q+Z-(I[2]*x+I[6]*y+I[10]*z+I[14]),d=dx*dx+dy*dy+dz*dz;if(d>mx)mx=d;}
  return Math.sqrt(mx);}
/* calcula la postura de s con el deform completo, sin dejar rastro en lo que se ve */
function kpPoseCPU(T,s,fn){const A=kpSort(T.cx.at(s)),E=kpOps(A);
  const sv={sig:MUS_SIG,prev:MUS_PREV,hq:MUS_HQ,in:SHP_IN,shp:SHP,shq:SHP_HQ,gxlp:GXLP},nM=meshes.length,ver=new Int32Array(nM*2);for(let i=0;i<nM;i++){const g=meshes[i].geometry.attributes;ver[i*2]=g.position.version;ver[i*2+1]=g.normal?g.normal.version:0;}
  let snap=null;if(!KP.show&&!KP.bad){snap=[];for(const m of deformed){const g=m.geometry;snap.push([m,g.attributes.position.array.slice(),g.attributes.normal.array.slice(),g.boundingSphere?g.boundingSphere.clone():null]);}}
  KP.busy=true;SHP=null;SHP_IN=true;MUS_HQ=true;let r;
  try{deform(A);r=fn(A,E);}
  finally{MUS_HQ=sv.hq;SHP_IN=sv.in;SHP=sv.shp;SHP_HQ=sv.shq;GXLP=sv.gxlp;MUS_SIG=sv.sig;MUS_PREV=sv.prev;
    if(snap){const old=new Set();for(const [m,P,N,S] of snap){old.add(m);const g=m.geometry;g.attributes.position.array.set(P);g.attributes.normal.array.set(N);if(S)g.boundingSphere=S;}
      for(const m of deformed)if(!old.has(m)){const u=m.userData,g=m.geometry;if(u.rest){g.attributes.position.array.set(u.rest);g.attributes.normal.array.set(u.restN);g.computeBoundingSphere();}}
      deformed.clear();old.forEach(m=>deformed.add(m));}else KP.bad=true;
    for(let i=0;i<nM&&i<meshes.length;i++){const g=meshes[i].geometry.attributes;g.position.version=ver[i*2];if(g.normal)g.normal.version=ver[i*2+1];}
    KP.busy=false;}
  return r;}
function kpNew(cx,gs){const T={id:cx.id,gs,cx,lo:cx.lo,hi:cx.hi,cyc:cx.cyc,P:[],es:[],em:new Map(),attrs:[],bytes:0,obs:[{E:[],c:new Map(),pos:new Map()}],cands:null,q:[],saltos:[],us:new Map(),urgF:false,sid:new Map(),cpu:new Set(),done:false,ls:null,lt:0,born:performance.now(),err:0,errMax:0,hold:true,jumps:[],kinks:[],scan:{i:0,M:cx.cyc?400:200,v:[],d:[],dd:[],done:false}};
  const R=cx.hi-cx.lo;T.probe=cx.cyc?[cx.lo+R*0.37,cx.lo+R*0.71]:[cx.hi];/* la postura de sondeo deja calculados los pesos de todas las piezas: de ellos salen las portadoras posibles */T.first=cx.cyc?[0,0.5,0.25,0.75].map(f=>{const s=cx.lo+R*f;return cx.kn?Math.round(s/cx.kn)*cx.kn:s;}):[cx.hi,cx.lo,cx.lo+R*0.5,cx.lo+R*0.002];/* justo después del reposo: al empezar a moverse, deform cambia de golpe algunas piezas (entra el grafo elástico); así el salto queda en ese primer tramo mínimo, como en el cálculo directo */return T;}
/* ── Cálculo de una postura por trozos ──
   deform se llama varias veces con KP.only = unas pocas piezas: cada trozo dura unos milisegundos y entre trozos se dibuja.
   El resultado es el mismo que el de un deform entero (tools/pruebas/posturas.js lo compara): las piezas no dependen unas de
   otras, salvo el dorsal ancho y el redondo mayor, que miran las costillas (latHug); esos van juntos en el primer trozo.
   Las piezas rígidas ya conocidas no se vuelven a calcular. */
/* ── Saltos de la postura ──
   Antes de calcular nada, se recorre el parámetro en pasos finos pidiendo solo los giros (cx.at, sin deform: menos de 1 ms cada uno). Donde
   un giro da un salto (la cadera de la sentadilla salta casi 3° al empezar, cuando el solucionador de la rodilla empieza a buscar la raíz),
   se acota por bisección y se ponen dos claves, una a cada lado: así la interpolación no cruza el salto, que es del propio cálculo directo */
function kpRV(A){const o=new Map();for(const a of A){const q=a.q;if(!q)continue;const sg=q.w<0?-1:1,w=Math.min(1,Math.abs(q.w)),an=2*Math.acos(w)*180/Math.PI,sn=Math.sqrt(Math.max(0,1-w*w))||1,f=sg*an/sn;o.set(a.jn,[q.x*f,q.y*f,q.z*f]);}return o;}
function kpRVd(A,B){let mx=0;for(const [k,a] of A){const b=B.get(k)||[0,0,0];mx=Math.max(mx,Math.abs(a[0]-b[0]),Math.abs(a[1]-b[1]),Math.abs(a[2]-b[2]));}for(const [k,b] of B)if(!A.has(k))mx=Math.max(mx,Math.abs(b[0]),Math.abs(b[1]),Math.abs(b[2]));return mx;}
function kpRVd2(A,B,C){let mx=0;for(const [k,b] of B){const a=A.get(k)||[0,0,0],c=C.get(k)||[0,0,0];mx=Math.max(mx,Math.abs(a[0]-2*b[0]+c[0]),Math.abs(a[1]-2*b[1]+c[1]),Math.abs(a[2]-2*b[2]+c[2]));}return mx;}
/* también los codos (la velocidad de un giro cambia de golpe: el ritmo escapulohumeral por tramos): una clave en el codo */
/* saltos y codos ya encontrados de cada movimiento (solo dependen de los giros) */
const KP_SC={};
function kpScanStep(T,budget){const c=KP_SC[T.id+BODY];if(c){T.first.push(...c.a);T.jumps=c.j.slice();T.kinks=c.k.slice();T.scan.done=true;return true;}
  const S=T.scan,cx=T.cx,R=T.hi-T.lo,t0=performance.now(),M=S.M,at=s=>kpRV(kpSort(cx.at(s)));
  while(S.i<=M){const s=cx.lo+R*S.i/M,v=S.v;v.push(at(Math.min(s,cx.hi-(cx.cyc?1e-9:0))));const L=v.length;if(L>1)S.d.push(kpRVd(v[L-2],v[L-1]));if(L>2)S.dd.push(kpRVd2(v[L-3],v[L-2],v[L-1]));if(L>3)v[L-4]=null;S.i++;if(performance.now()-t0>budget||kpYield())return false;}
  const d=S.d,dd=S.dd,J=[];for(let i=0;i<d.length;i++){const nb=Math.max(i>0?d[i-1]:0,i+1<d.length?d[i+1]:0,0.02);if(d[i]>0.3&&d[i]>2.5*nb)J.push(i);}
  for(const i of J.slice(0,8)){let a=cx.lo+R*i/M,b=cx.lo+R*(i+1)/M,va=at(a),vb=at(b);for(let k=0;k<20;k++){const m=(a+b)/2,vm=at(m);if(kpRVd(va,vm)>=kpRVd(vm,vb)){b=m;vb=vm;}else{a=m;va=vm;}}T.first.push(a,b);T.jumps.push(+a.toFixed(6));}
  const Kk=[],g=j=>j>=0&&j<dd.length?dd[j]:0;for(let j=0;j<dd.length;j++){const c=dd[j],ce=j+1;if(c<=0.05||c<g(j-1)||c<g(j+1)||c<=4*Math.max(g(j-2),g(j+2),0.005))continue;if(J.some(i=>ce===i||ce===i+1))continue;Kk.push([c,ce]);}
  for(const [,ce] of Kk.sort((x,y)=>y[0]-x[0]).slice(0,8)){const s=cx.lo+R*ce/M;if(!T.first.some(x=>Math.abs(x-s)<1e-9)){T.first.push(s);T.kinks.push(+s.toFixed(4));}}
  S.done=true;S.v=null;S.d=null;S.dd=null;KP_SC[T.id+BODY]={a:T.first.slice(T.first.length-T.jumps.length*2-T.kinks.length),j:T.jumps.slice(),k:T.kinks.slice()};return true;}
/* tope de posturas: 48; en la marcha, una en cada nudo y KP.knExtra más (antes, 96 y 48 más los nudos: con los saltos y el ruido del
   cálculo directo quitados en su origen ya no hacen falta). En el rango del hombro los nudos caben en las 48 */
function kpMaxP(T){return T.cx.kn&&T.cyc?(T.hi-T.lo)/T.cx.kn+KP.knExtra:T.id[0]==='s'?KP.maxPosesSq:KP.maxPoses;}/* sentadilla: 64 (con 48, según el orden en que se parten los tramos, el gemelo quedaba a 5,9 mm) */
/* ── Arranque: qué falta para poder enseñar el movimiento ──
   Con las primeras posturas (cuatro en la marcha) la pierna que oscila quedaba a varios centímetros de su sitio: tiras de músculo o tendones de
   los dedos en el aire durante dos ciclos. Antes de enseñarlo se parten los tramos en los que alguna pieza puede apartarse más de KP.urg, y
   cada postura se calcula solo para las piezas que la necesitan. Cada pieza lleva la lista de sus tramos (e.ui) con el error que se espera en
   ellos. Después, el afinado de siempre recorre todas las piezas y se salta las que ya tienen esa postura */
function kpNote(T,e,s,er){if(e.rig)return;const R=T.hi-T.lo,k=er===Infinity||!T.ini&&(er>0.0005||restSph(e.m).center.y<1.05)?Infinity:er/KP.split/* con las primeras posturas, solo se da por buena la pieza del tronco o del brazo que casi no se deforma: en la pierna, el pie apoya y despega entre ellas */,U=e.ui;
  if(!U){e.ui=T.cyc?[{a:s,b:s+R,k:Infinity}]:[];e.u0=e.u1=s;return;}
  if(!T.cyc){if(s<e.u0){U.push({a:s,b:e.u0,k:Infinity});e.u0=s;return;}if(s>e.u1){U.push({a:e.u1,b:s,k:Infinity});e.u1=s;return;}}
  for(const v of U)for(const x of T.cyc?[s,s+R]:[s])if(x>v.a+1e-9&&x<v.b-1e-9){U.push({a:x,b:v.b,k});v.b=x;v.k=k;return;}}
const kpNoted=(T,e,s)=>{const R=T.hi-T.lo,q=x=>Math.abs(x)<1e-9;return !!e.ui&&(T.cyc?e.ui.some(v=>q(v.a-s)||q(v.b-s)||q(v.a-s-R)||q(v.b-s-R)):q(e.u0-s)||q(e.u1-s)||e.ui.some(v=>q(v.a-s)||q(v.b-s)));};
/* la siguiente postura urgente y las piezas que la necesitan; nada si ya se puede enseñar */
function kpUrgNext(T){if(T.urgF)return null;
  /* en la sentadilla, el tronco y los brazos sí necesitan los codos: el pectoral cambia y vuelve entre dos posturas que parecen iguales (18 mm) */
  while(T.uk&&T.uk.length){const s=T.uk.shift(),L=new Set();for(const e of T.es)if(!e.rig&&restSph(e.m).center.y>=1.05)L.add(e.m);if(L.size)return {s,L};}
  const R=T.hi-T.lo,kn=T.cx.kn||0,mn=kn?kn*1.01:R/64,M=new Map();
  for(const e of T.es)if(!e.rig&&e.ui)for(const v of e.ui){if(!(v.k>KP.urg)||v.b-v.a<=mn)continue;const q=v.a.toFixed(6)+'|'+v.b.toFixed(6),o=M.get(q);if(o){if(v.k>o.k)o.k=v.k;o.L.push(e);}else M.set(q,{a:v.a,b:v.b,k:v.k,L:[e]});}
  let w=null;for(const o of M.values())if(!w||(o.k===w.k?o.b-o.a>w.b-w.a:o.k>w.k))w=o;
  if(!w||T.bytes>=KP.maxBytes){T.urgF=true;return null;}
  let s=(w.a+w.b)/2;if(kn){const k=Math.round(s/kn)*kn;if(k>w.a+1e-9&&k<w.b-1e-9)s=k;}if(T.cyc&&s>=T.hi-1e-9)s-=R;
  const L=new Set();for(const o of M.values())if([s,s+R].some((x,i)=>(!i||T.cyc)&&x>o.a+1e-9&&x<o.b-1e-9))for(const e of o.L)L.add(e.m);return {s,L};}
const kpListo=T=>T.done||!T.probe.length&&!T.first.length&&T.urgF;
function kpJobNew(T){let s,kind='k',iv=null,urg=null;if(T.scan&&!T.scan.done)kpScanStep(T,1e9);
  /* los codos de los giros se dejan para después de enseñar el movimiento: antes, solo lo que hace falta para verlo bien (los saltos, sí) */
  if(KPW&&!T.late&&!T.P.length){T.late=T.first.splice(4+T.jumps.length*2);T.uk=T.cyc?[]:T.late.slice();}
  if(T.probe.length){s=T.probe.shift();kind='p';}else if(T.first.length)s=T.first.shift();else if(KPW&&(urg=kpUrgNext(T))){s=urg.s;kind='u';}else if(KPW)return null;/* listo: lo siguiente es enseñarlo */else if(T.late&&T.late.length)s=T.late.shift();
  else{/* claves progresivas: primero se afina lo que se está viendo. Los tramos que contienen la postura de ahora (o están a menos de un 8 % del
    recorrido) pasan delante con su error multiplicado por 4; el resto sigue por error */const vis=iv0=>{if(T.ls==null||T.P.length>=kpMaxP(T)*0.6)return 1;/* cerca del tope, solo el error: si no, el tope deja sin partir tramos con más error (gemelo de la sentadilla, 5,9 mm) */const R=T.hi-T.lo;let d=0;const x=T.ls;if(x<iv0.a||x>iv0.b){d=Math.min(Math.abs(x-iv0.a),Math.abs(x-iv0.b));if(T.cyc)d=Math.min(d,R-d);}return d<=R*0.08?4:1;};
    for(const v of T.q)v.pr=v.est*vis(v);T.q.sort((a,b)=>a.pr===b.pr?0:b.pr-a.pr);iv=T.q.shift();const kn=T.cx.kn,cap=T.P.length>=kpMaxP(T),kIn=v=>{const k=Math.ceil((v.a+1e-9)/kn)*kn;return k<v.b-1e-9?k:null;};
    /* con nudos (marcha), al llegar al tope todavía se parten los tramos que contienen un nudo, en el nudo: si no, las claves de los saltos y
       los codos dejaban un nudo sin clave (gemelo medial a 3,16 mm entre los nudos 26 y 30) */
    let forz=null;if(iv&&cap&&kn){T.q.unshift(iv);const j=T.q.findIndex(v=>kIn(v)!==null);iv=j>=0?T.q.splice(j,1)[0]:null;if(iv)forz=kIn(iv);}
    if(!iv||T.bytes>=KP.maxBytes||cap&&forz===null){kpDone(T);return null;}s=(iv.a+iv.b)/2;
    /* con nudos (marcha), se parte en el nudo más cercano al centro si cae en la mitad central del tramo: en los nudos la velocidad de los ángulos cambia */
    if(forz!==null){const c=Math.round(s/kn)*kn;s=c>iv.a+1e-9&&c<iv.b-1e-9?c:forz;}else if(kn){const k=Math.round(s/kn)*kn,w=iv.b-iv.a;if(k>iv.a+w*0.25&&k<iv.b-w*0.25)s=k;}}
  if(kind==='k'&&!T.cands)T.cands=kpCands();const ya=kind==='k'&&T.us.get(s);let dq=false;
  const A=kpSort(T.cx.at(s)),E=kpOps(A),dep=E.some(o=>/^shoulder_/.test(o.jn)&&o.ang>0.45),L=[],D=[];
  for(const m of meshes){if(!visibleDeep(m))continue;const e=T.em.get(m),c=m.userData.c;if(e===null)continue;/* sigue en la CPU */
    if(dep&&c&&(LH_MUS.test(c.en)||(/oseo/.test(m.userData.sys||'')&&LH_BONE.test(c.en)))){D.push(m);if(urg&&urg.L.has(m))dq=true;continue;}
    if(e&&e.rig&&kind!=='p'||urg&&!urg.L.has(m)||ya&&e&&kpNoted(T,e,s))continue;L.push(m);}
  if(urg&&!dq)D.length=0;
  kpWarm(A);
  return T.job={s,kind,iv,A,E,cache:new Map(),H:ya?ya.H.slice():new Uint32Array(101),mx:ya?ya.mx:0,L,D:D.length?D:null,i:0,obs:null,pos:kind==='p'?new Map():null,ms:0};}
function kpChunk(T,J,ch){const only=new Set(ch),keep=!KP.show&&!KP.bad,snap=keep?ch.map(m=>{const g=m.geometry;return [g.attributes.position.array.slice(),g.attributes.normal.array.slice(),g.boundingSphere?g.boundingSphere.clone():null];}):null;
  const ver=ch.map(m=>{const g=m.geometry.attributes;return [g.position.version,g.normal?g.normal.version:0];}),sv={sig:MUS_SIG,prev:MUS_PREV,hq:MUS_HQ,in:SHP_IN,shp:SHP,shq:SHP_HQ,gxlp:GXLP};
  KP.busy=true;KP.only=only;const tch=KP.tch=new Set();SHP=null;SHP_IN=true;MUS_HQ=true;
  try{deform(J.A);
    if(J.kind==='p'){for(const m of tch)J.pos.set(m,kpSamp(m.geometry.attributes.position.array,Math.min(12,m.geometry.attributes.position.count)));}
    else{const nu=[];for(const m of tch)if(!T.em.has(m))nu.push(m);
      if(nu.length){/* piezas nuevas: la postura de ahora también cuenta para elegir su portadora; en las posturas anteriores estaban en reposo */
        if(!J.obs){J.obs={E:J.E,c:J.cache,pos:new Map()};T.obs.push(J.obs);}for(const m of nu)J.obs.pos.set(m,kpSamp(m.geometry.attributes.position.array,Math.min(12,m.geometry.attributes.position.count)));
        for(const m of nu){const e=kpEntry(T,m),u=m.userData;if(u.rest)for(const q of T.P)kpNote(T,e,q.s,kpAdd(T,e,q.s,q.E,u.rest,u.restN,q.c));}}
      for(const m of ch){const e=T.em.get(m);if(!e)continue;const u=m.userData,g=e.geo.attributes,on=tch.has(m),er=kpAdd(T,e,J.s,J.E,on?g.position.array:(u.rest||g.position.array),on?g.normal.array:(u.restN||g.normal.array),J.cache,J.H);if(er!==Infinity&&er>J.mx)J.mx=er;if(!T.done)kpNote(T,e,J.s,er);}}
  }finally{KP.only=null;KP.tch=null;KP.busy=false;MUS_HQ=sv.hq;SHP_IN=sv.in;SHP=sv.shp;SHP_HQ=sv.shq;GXLP=sv.gxlp;MUS_SIG=sv.sig;MUS_PREV=sv.prev;
    if(snap)ch.forEach((m,k)=>{const g=m.geometry,s=snap[k];g.attributes.position.array.set(s[0]);g.attributes.normal.array.set(s[1]);if(s[2])g.boundingSphere=s[2];});
    else{KP.bad=true;for(const m of tch){deformed.add(m);/* el próximo deform normal las recoloca o las devuelve al reposo */if(m.userData.kpS===2&&m.userData.rest){const A=m.geometry.attributes;A.position.array.set(m.userData.rest);A.normal.array.set(m.userData.restN);}}}
    ch.forEach((m,k)=>{const g=m.geometry.attributes;g.position.version=ver[k][0];if(g.normal)g.normal.version=ver[k][1];});}}
function kpJobEnd(T,J){T.job=null;KP.stats.builds++;KP.stats.ms+=J.ms;KP.costB=J.ms;KP.lastB=performance.now();
  if(J.kind==='p'){T.obs.push({E:J.E,c:new Map(),pos:J.pos});return;}
  if(J.kind==='u'){T.us.set(J.s,{H:J.H,mx:J.mx});return;}
  T.P.push({s:J.s,E:J.E,c:J.cache});const H=J.H,iv=J.iv;let tot=0;for(let i=0;i<101;i++)tot+=H[i];let acc=0,p=0,p4=0;for(let i=100;i>=0;i--){acc+=H[i];if(!p4&&acc>tot*0.0001)p4=(i+1)/20000;if(acc>tot*0.001){p=(i+1)/20000;break;}}
  const r={max:J.mx,p999:tot?p:0,p9999:tot?(p4||p):0};
  if(iv){const m=Math.max(r.p999/KP.tol,r.p9999/KP.tolMax,r.max/KP.tolPeak),est=m/KP.split;/* KP.split: cuánto se espera que baje el error al partir. Con 4 (movimiento suave) se escapaban los codos de la deformación (gemelo de la mujer en la sentadilla, f≈0,53: 5,4 mm); en un codo baja a la mitad *//* el máximo (de las muestras de cada pieza) también cuenta: con solo los percentiles quedaban puntos a 4–6 mm en la marcha. Donde el propio cálculo directo salta, partir no lo baja y se para (salto) */T.err=Math.max(T.err,r.p999);T.errMax=Math.max(T.errMax,r.max);
    /* si al partir un tramo varias veces el error no baja, ahí salta el propio cálculo directo: seguir partiendo no lo arregla */const nc=iv.pe!=null&&m>0.6*iv.pe?(iv.nc||0)+1:0,salto=nc>=3;if(salto)T.saltos.push(J.s);
    /* con nudos, todo tramo que contenga uno se parte (los nudos son claves), aunque la estimación diga que no hace falta: en un nudo la
       velocidad de los ángulos cambia y la estimación, que supone un movimiento suave, no lo ve (gemelo a 2,8 mm entre los nudos 26 y 30) */
    const kn=T.cx.kn,nud=kn&&Math.floor((iv.b-1e-9)/kn)>Math.floor((iv.a+1e-9)/kn)&&(iv.b-iv.a)>kn*0.75;
    if((est>1||nud)&&!salto&&(iv.b-iv.a)/2>(T.hi-T.lo)/300){const e2=nud?Math.max(est,1):est;const kq=(a,b)=>{const k=kn&&Math.floor((b-1e-9)/kn)>Math.floor((a+1e-9)/kn);return est>1||k;};
      if(kq(iv.a,J.s))T.q.push({a:iv.a,b:J.s,est:e2,pe:m,nc});if(kq(J.s,iv.b))T.q.push({a:J.s,b:iv.b,est:e2,pe:m,nc});}}
  else if(!T.first.length){if(!T.ini)kpHotAll(T);T.ini=true;kpLivePick(T);/* los huesos y áreas de inserción que no han necesitado más que una clave son rígidos: no se recalculan */for(const e of T.es)if(e.K.length===1&&e.tol===KP.tolBone&&kpIsRest(e))e.rig=true;
    if(T.late&&T.late.length)return;
    const K=T.P.map(q=>q.s).sort((a,b)=>a-b);for(let i=0;i+1<K.length;i++)T.q.push({a:K[i],b:K[i+1],est:Infinity});if(T.cyc)T.q.push({a:K[K.length-1],b:K[0]+(T.hi-T.lo),est:Infinity});}
  if(!T.first.length&&!T.q.length)kpDone(T);}
/* terminado: las piezas que no han necesitado más que una clave se tratan como rígidas (sin búfer, y agrupables) */
function kpDone(T){T.done=true;KP_ND.clear();KP_NDt=null;T.q.length=0;for(const e of T.es)for(const k of e.K)k.full=null;for(const e of T.es)if(e.K.length===1&&kpIsRest(e))e.rig=true;}
/* ¿su única clave es la forma de reposo? Una pieza puede tener una sola clave y estar deformada (el antebrazo en pronación durante toda la sentadilla): esa no es rígida */
const KP_ID=new THREE.Matrix4();
function kpIsRest(e){const k=e.K[0];if(!k||!k.sm)return false;const u=e.m.userData,r=kpSampQ(e,u.rest||e.geo.attributes.position.array,KP_ID.elements),s=k.sm;for(let i=0;i<r.length;i++){const d=r[i]-s[i];if(d>2||d<-2)return false;}return true;}
/* avanza el cálculo durante «budget» ms como mucho (un trozo como mínimo) */
function kpJobStep(T,budget){const J=T.job,t0=performance.now();
  try{for(;;){let ch;if(J.D){ch=J.D;J.D=null;}else{ch=[];let nv=0;while(J.i<J.L.length&&nv<KP.chunk){const m=J.L[J.i++];ch.push(m);nv+=m.geometry.attributes.position.count;}}
      if(ch.length){const c0=performance.now();kpChunk(T,J,ch);const ms=performance.now()-c0;/* el tamaño del trozo se ajusta para que dure algo menos de la mitad del tiempo disponible (cada trozo tiene un coste fijo) */if(ms>0.5)KP.chunk=Math.max(3000,Math.min(200000,Math.round(KP.chunk*Math.max(0.5,Math.min(2,Math.max(6,budget*0.45)/ms)))));}
      if(J.i>=J.L.length&&!J.D){J.ms+=performance.now()-t0;kpJobEnd(T,J);return;}
      if(performance.now()-t0>=budget||kpYield())break;}
    J.ms+=performance.now()-t0;
  }catch(e){KP.ok=false;KP.stats.fail='clave: '+(e&&e.message);console.warn('kp',e);T.job=null;try{kpDrop();}catch(_){}}}
/* cálculo entero de una vez (pruebas) */
function kpBuild(T){if(!T.job&&!kpJobNew(T))return;kpJobStep(T,1e9);}
/* huesos y áreas de inserción pequeños que no se mueven como un sólido con ninguna portadora (la rótula se desliza por su tabla):
   en vez de interpolarlos, se calculan en la CPU en cada fotograma con deform, solo ellos. Así ningún hueso se interpola */
function kpLivePick(T){let nv=0;for(const m of T.cpu)nv+=m.geometry.attributes.position.count;const L=T.es.filter(e=>e.K.length>2&&e.n<=4000&&(BS(e.m.userData.sys)==='oseo'||e.m.userData.sys==='insercion')).sort((a,b)=>a.n-b.n);
  for(const e of L){if(nv+e.n>6000)break;nv+=e.n;T.cpu.add(e.m);T.em.set(e.m,null);T.es.splice(T.es.indexOf(e),1);const m=e.m;if(m.userData.kpS){const g=e.geo;if(g.attributes.kpA)g.deleteAttribute('kpA');if(g.attributes.kpB)g.deleteAttribute('kpB');m.matrixAutoUpdate=e.auto;if(m.userData.kpS===1)m.frustumCulled=e.cull;m.kpU.set(0,0,0,0);m.userData.kpS=0;m.userData.kpC=null;m.updateMatrix();m.matrixWorldNeedsUpdate=true;KP.dirty.add(m);}}}
function kpLive(T,A){if(!T.cpu.size)return;const sv={sig:MUS_SIG,prev:MUS_PREV,hq:MUS_HQ,in:SHP_IN,shp:SHP,shq:SHP_HQ,gxlp:GXLP};KP.busy=true;KP.only=T.cpu;SHP=null;SHP_IN=true;MUS_HQ=true;
  try{deform(A);}finally{KP.only=null;KP.busy=false;MUS_HQ=sv.hq;SHP_IN=sv.in;SHP=sv.shp;SHP_HQ=sv.shq;GXLP=sv.gxlp;MUS_SIG=sv.sig;MUS_PREV=sv.prev;}}
/* libera los búferes de una pista: se cuelgan de una geometría registrada en el dibujo y se desecha (three.js borra entonces sus búferes) */
let KP_BIN=null;
function kpFree(attrs){if(!attrs.length)return;try{if(!KP_BIN){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(9),3));KP_BIN=new THREE.Mesh(g,new THREE.MeshBasicMaterial({colorWrite:false,depthWrite:false,depthTest:false}));KP_BIN.frustumCulled=false;KP_BIN.raycast=()=>{};KP_BIN.userData.kpBin=true;scene.add(KP_BIN);
      KP_BIN.onBeforeRender=function(){this.reg=this.geometry;};}
    KP_BIN.pend=(KP_BIN.pend||[]).concat(attrs);DRAW.force=true;}catch(e){}}
function kpFreeTick(){const B=KP_BIN;if(!B||!B.pend||!B.pend.length)return;if(B.reg!==B.geometry){DRAW.force=true;return;}
  const g=B.geometry;for(let i=0;i<B.pend.length;i++)g.setAttribute('k'+i,B.pend[i]);B.pend=[];g.dispose();const n=new THREE.BufferGeometry();n.setAttribute('position',new THREE.BufferAttribute(new Float32Array(9),3));B.geometry=n;}
/* pérdida del contexto WebGL: las claves ya subidas no conservan sus datos en la CPU (kpAttr), así que no se pueden volver a subir; se
   descartan (también las que esperan a liberarse en KP_BIN) y se calculan otra vez. Al recuperarlo se descarta lo hecho mientras tanto */
function kpLost(){try{kpOldDrop();kpDrop();if(KP_BIN){KP_BIN.pend=[];KP_BIN.geometry=new THREE.BufferGeometry();KP_BIN.geometry.setAttribute('position',new THREE.BufferAttribute(new Float32Array(9),3));}}catch(e){console.warn('kp',e);}DRAW.force=true;}
try{renderer.domElement.addEventListener('webglcontextlost',kpLost);renderer.domElement.addEventListener('webglcontextrestored',kpLost);}catch(e){}
/* al salir de la marcha o de la sentadilla, sus posturas se guardan un minuto (solo en ordenador): si se vuelve a entrar, empieza en el acto */
function kpStash(){const T=KP.trk;if(!T)return;if(isPhone()||!/^[gs]\|/.test(T.id)||!kpListo(T)||T.gs!==kpGlobalSig())return kpDrop();if(KP.show===T)kpHide();const J=T.job;T.job=null;if(J&&J.kind==='k'){if(J.iv)T.q.unshift(J.iv);else(T.late=T.late||[]).unshift(J.s);}
  kpOldDrop();KP.trk=null;KP.old=T;KP.oldT=performance.now();}
function kpUnstash(id,gs){const T=KP.old;if(!T)return false;if(T.id!==id||T.gs!==gs)return false;kpDrop();KP_ND.clear();KP_NDt=null;KP.old=null;KP.trk=T;return true;}
function kpOldDrop(){const T=KP.old;if(!T)return;KP.old=null;const a=KP.trk;KP.trk=T;kpDrop();KP.trk=a;}
function kpDrop(){const T=KP.trk;if(!T)return;KP_ND.clear();KP_NDt=null;T.job=null;if(KP.show===T)kpHide();KP.trk=null;KP.stats.drops++;kpFree(T.attrs);T.attrs=[];T.P=[];T.es=[];T.em=new Map();T.obs=[];}
function kpPrepOK(A){try{if(!gxCan()||GXH||SHP)return false;const cy=gxCyc();return gxTags(A).every(t=>gxReady(t,cy));}catch(e){return false;}}
function kpBudget(){if(KP.maxBytes)return KP.maxBytes;const ph=typeof isPhone==='function'&&isPhone(),dm=navigator.deviceMemory||4;return KP.maxBytes=(ph?(dm>=6?96:dm>=4?64:40):128)*1048576;}/* la marcha necesita unos 80 MB para quedar dentro de los límites de posturas.js */
function kpReady(T,s){if(KPW)return kpListo(T);const n=T.P.length;if(n<(T.cyc?4:2))return false;if(T.cyc)return true;let lo=Infinity,hi=-Infinity;for(const p of T.P){if(p.s<lo)lo=p.s;if(p.s>hi)hi=p.s;}return s>=lo-1e-9&&s<=hi+1e-9;}
/* ¿se puede dibujar esta postura con las claves? Si se puede, la coloca y devuelve true (applyPose no llama a deform) */
function kpPose(active){if(!KP.ok||!KP.on||KP.hold||KP.busy)return false;let cx=null;try{cx=kpCtx();}catch(e){}
  if(!cx||!active.length)return false;
  const gs=kpGlobalSig(),now=performance.now();let T=KP.trk;if(T&&(T.id!==cx.id||T.gs!==gs)){kpStash();T=null;}if(!T&&kpUnstash(cx.id,gs))T=KP.trk;if(!T){T=KP.trk=kpNew(cx,gs);kpBudget();}T.cx=cx;T.live=now;
  /* se dibuja con las claves mientras el parámetro cambia; también en las pausas de una animación en marcha (fondo de la sentadilla, final del rango) */
  const mv=(T.ls!=null&&cx.s!==T.ls&&now-T.lt<Math.max(600,KP.cpuMs*3))||(cx.play&&(KP.show===T||(gait.on||SQ.on)&&!CT.on&&kpListo(T)));if(cx.s!==T.ls){T.ls=cx.s;T.lt=now;}
  /* empezando la marcha o la sentadilla (KPW): el parámetro está quieto en el principio y no se colocan posturas de la CPU a la vista */
  if(KPW&&cx.play){if(!kpPrepOK(active)){gxLater(active);return 2;}if(!kpListo(T))return 2;}
  else if(!mv)return false;
  /* en un equipo lento (cada postura en la CPU tarda más de 60 ms), mientras se preparan los datos o faltan las primeras claves se coloca una postura de cada cinco partes del tiempo: el resto es para la preparación y las claves, que así terminan mucho antes */
  const lento=KP.cpuMs>60&&now-KP.cpuAt<KP.cpuMs*(cx.play?KP.lentoK:1.5)&&!GXH;/* si lo mueve la persona (deslizador), menos espera */
  if(!kpPrepOK(active))return lento&&!SHP?2:false;
  if(!kpReady(T,cx.s)){/* aún faltan las primeras claves. En un equipo lento, cada postura en la CPU tarda tanto que el cálculo de las claves no avanzaría: se colocan menos posturas (una de cada cinco partes del tiempo) y el resto se dedica a las claves */
    return !T.done&&lento?2:false;}
  try{kpDraw(T,cx.s,active);}catch(e){KP.ok=false;KP.stats.fail='dibujo: '+(e&&e.message);console.warn('kp',e);try{kpHide();}catch(_){}return false;}
  clearTimeout(KP.idle);KP.idle=setTimeout(kpIdle,220);return true;}
function kpIdle(){if(!KP.show)return;kpSync();/* los textos y colores se refrescaban a ritmo reducido: se dejan al día */try{if(gait.on){renderGait();gaitAgonists();}else if(SQ.on){renderSq();sqAgonists();}else if(currentTab==='mov'&&curM&&!(typeof CT!=='undefined'&&CT.on)){$('#angle').value=Math.round(angle);updateReadout();}}catch(e){}}
/* con las claves, los textos y los colores de actividad se refrescan unas 15 veces por segundo; la postura, en cada fotograma */
function kpDom(){if(!KP.show)return true;const n=performance.now();if(n-KP.domT<66)return false;KP.domT=n;return true;}
function kpDraw(T,s,active){const E=KP.E=kpOps(active),cache=KP.cache=new Map(),R=T.hi-T.lo;
  if(KP.show!==T){if(KP.show)kpHide();KP.show=T;KP.stats.shown++;KP.fT=0;KP.fN=0;KP.noAO=false;}
  /* calidad adaptable: si con las claves a la vista los fotogramas pasan de 30 ms (equipo lento), la oclusión ambiental no se dibuja mientras dura el movimiento; vuelve al parar */
  {const n=performance.now();if(KP.fT){const d=n-KP.fT;if(d<300){KP.fMs=KP.fN?KP.fMs+(d-KP.fMs)*0.1:d;if(++KP.fN>24&&KP.fMs>30&&T.done)KP.noAO=true;}}KP.fT=n;}
  for(const e of T.es){const m=e.m,br=kpBr(T,e,s,true);if(!br)continue;
    if(e.pend){/* las claves nuevas entran cuando el cursor está fuera de su intervalo: sin saltos */const one=br.a===br.b,w=br.sb-br.sa;for(const k of e.K){if(k.on)continue;let x=k.s-br.sa;if(T.cyc)x=((x%R)+R)%R;if(one||!(x>0&&x<w)){k.on=true;e.pend--;}}}
    if(e.rig){/* rígida: la malla de reposo con su portadora (sin claves); el dibujo agrupado puede unirla a las que comparten portadora y material */
      if(m.userData.kpS!==2)kpRigOn(T,e);const C=kpCar(E,e.set,cache).elements,M=m.matrix.elements,p=m.position;for(let i=0;i<12;i++)M[i]=C[i];M[12]=C[12]+p.x;M[13]=C[13]+p.y;M[14]=C[14]+p.z;M[15]=1;m.matrixWorldNeedsUpdate=true;const c=m.userData.kpC;if(c&&c<=KP_PAL){const V=KP_PALV.value,o=c*12-12;for(let r=0;r<3;r++){V[o+r*4]=C[r];V[o+r*4+1]=C[r+4];V[o+r*4+2]=C[r+8];V[o+r*4+3]=C[r+12];}}continue;}
    if(!m.userData.kpS){e.auto=m.matrixAutoUpdate;e.cull=m.frustumCulled;m.matrixAutoUpdate=false;m.frustumCulled=false;m.userData.kpS=1;e.ka=e.kb=null;}
    if(e.ka!==br.a.a){e.geo.setAttribute('kpA',br.a.a);e.ka=br.a.a;}if(e.kb!==br.b.a){e.geo.setAttribute('kpB',br.b.a);e.kb=br.b.a;}
    m.kpU.x=br.t;
    const C=kpCar(E,e.set,cache).elements,M=m.matrix.elements,q=e.q,p=m.position;
    M[0]=C[0]*q;M[1]=C[1]*q;M[2]=C[2]*q;M[3]=0;M[4]=C[4]*q;M[5]=C[5]*q;M[6]=C[6]*q;M[7]=0;M[8]=C[8]*q;M[9]=C[9]*q;M[10]=C[10]*q;M[11]=0;
    M[12]=C[0]*e.cx+C[4]*e.cy+C[8]*e.cz+C[12]+p.x;M[13]=C[1]*e.cx+C[5]*e.cy+C[9]*e.cz+C[13]+p.y;M[14]=C[2]*e.cx+C[6]*e.cy+C[10]*e.cz+C[14]+p.z;M[15]=1;m.matrixWorldNeedsUpdate=true;}
  kpLive(T,active);KP.rev++;MUS_LAST=active;clearTimeout(MUS_T);DRAW.force=true;}
function kpRigOn(T,e){const m=e.m,g=e.geo,u=m.userData,A=g.attributes;if(u.kpS===1){if(A.kpA)g.deleteAttribute('kpA');if(A.kpB)g.deleteAttribute('kpB');e.ka=e.kb=null;m.frustumCulled=e.cull;}else{e.auto=m.matrixAutoUpdate;e.cull=m.frustumCulled;m.matrixAutoUpdate=false;}
  if(u.rest){A.position.array.set(u.rest);A.normal.array.set(u.restN);A.position.needsUpdate=true;A.normal.needsUpdate=true;g.computeBoundingSphere();}
  const k=e.K[0];if(k&&k.a&&!KP.keep){const i=T.attrs.indexOf(k.a);if(i>=0)T.attrs.splice(i,1);T.bytes-=e.n*8;kpFree([k.a]);k.a=null;}
  m.kpU.set(0,1,0,0);u.kpS=2;u.kpC=m.position.lengthSq()>0?null:(T.sid.get(e.set.k)||(T.sid.set(e.set.k,T.sid.size+1),T.sid.size));}
function kpBI(){if(!KP.show)return;body.updateMatrixWorld(true);KP.BI.value.copy(body.matrixWorld).invert();}
/* vuelve al dibujo normal. La postura de la CPU ya no vale: quien llama debe ejecutar deform después (o usar kpSync) */
function kpHide(){const T=KP.show;if(!T)return;KP.show=null;clearTimeout(KP.idle);for(const e of T.es){const m=e.m,g=e.geo;if(e.pend){for(const k of e.K)k.on=true;e.pend=0;}if(!m.userData.kpS)continue;if(g.attributes.kpA)g.deleteAttribute('kpA');if(g.attributes.kpB)g.deleteAttribute('kpB');e.ka=e.kb=null;m.matrixAutoUpdate=e.auto;if(m.userData.kpS===1)m.frustumCulled=e.cull;m.kpU.set(0,0,0,0);m.userData.kpS=0;m.userData.kpC=null;m.updateMatrix();m.matrixWorldNeedsUpdate=true;KP.dirty.add(m);}
  for(const m of T.cpu)if(m.userData.rest)deformed.add(m);/* las que iban por la CPU (rótulas, cartílagos costales) también vuelven al reposo: se quedaban sueltas al cambiar de marcha */
  KP.bad=true;KP.rev++;}
/* al final de cada deform normal: lo que hay en la CPU vuelve a ser lo que se ve */
function kpFlush(){for(const m of KP.dirty){const g=m.geometry.attributes;if(g.position)g.position.needsUpdate=true;if(g.normal)g.normal.needsUpdate=true;}KP.dirty.clear();KP.bad=false;}
/* para quien necesita las posiciones exactas en la CPU (toque, medidas): coloca la postura actual con el cálculo de siempre */
function kpSync(){if(!KP.show&&!KP.bad)return;KP.hold=true;const L=KP.last,ct=typeof CT!=='undefined'&&CT.on&&currentTab==='mov';
  try{const era=!!KP.show;kpHide();
    if(era&&L&&!ct){/* la misma postura que se estaba dibujando: los mismos giros y la misma raíz, sin volver a resolverla (la sentadilla parte de su solución anterior y daría otra por milésimas) */
      body.quaternion.copy(L.q);body.position.copy(L.p);body.updateMatrixWorld(true);deform(L.A);if(L.g)gaitFloor();updateArc(L.A);}
    else if(ct)deform(CT.test&&CT.k!=null?ctAct(CT.k).act:(MUS_LAST||[]));else applyPose();
    if(KP.bad)deform(MUS_LAST||[]);}catch(e){}finally{KP.hold=false;}}
/* applyPose la llama cuando va a dibujar con las claves: guarda la postura y la raíz tal como las habría recibido deform */
function kpKeep(A,g){const L=KP.last||(KP.last={q:new THREE.Quaternion(),p:new V3()});L.A=A;L.g=g;L.q.copy(body.quaternion);L.p.copy(body.position);}
/* toque mientras se dibuja con las claves: solo las piezas cuya esfera cruza el rayo pasan a la postura exacta de la CPU (deform con
   KP.only) y a su matriz normal, para que el rayo las encuentre donde se ven. En el siguiente fotograma vuelven a las claves */
const _ks=new THREE.Sphere(),_kw=new THREE.Matrix4();
function kpPick(rc){const T=KP.show;if(!T){if(KP.bad)kpSync();return;}if(!KP.E||!MUS_LAST)return kpSync();
  try{body.updateMatrixWorld(true);const B=body.matrixWorld,c=[];
    for(const e of T.es){const m=e.m;if(m.userData.kpS!==1||!visibleDeep(m))continue;const s=restSph(m);_kw.multiplyMatrices(B,kpCar(KP.E,e.set,KP.cache));_ks.center.copy(s.center).applyMatrix4(_kw).add(m.position);_ks.radius=s.radius+0.06;if(rc.ray.intersectsSphere(_ks))c.push(e);}
    if(!c.length)return;const only=new Set(c.map(e=>e.m)),sv={sig:MUS_SIG,prev:MUS_PREV,hq:MUS_HQ,in:SHP_IN,shp:SHP,shq:SHP_HQ,gxlp:GXLP};KP.busy=true;KP.only=only;const tch=KP.tch=new Set();SHP=null;SHP_IN=true;MUS_HQ=true;
    try{deform(MUS_LAST);}finally{KP.only=null;KP.tch=null;KP.busy=false;MUS_HQ=sv.hq;SHP_IN=sv.in;SHP=sv.shp;SHP_HQ=sv.shq;GXLP=sv.gxlp;MUS_SIG=sv.sig;MUS_PREV=sv.prev;}
    for(const e of c){const m=e.m,g=e.geo,A=g.attributes,u=m.userData;if(!tch.has(m)&&u.rest){A.position.array.set(u.rest);A.normal.array.set(u.restN);g.computeBoundingSphere();}else deformed.add(m);
      if(A.kpA)g.deleteAttribute('kpA');if(A.kpB)g.deleteAttribute('kpB');e.ka=e.kb=null;m.matrixAutoUpdate=e.auto;m.frustumCulled=e.cull;u.kpS=0;m.updateMatrix();m.updateMatrixWorld(true);A.position.needsUpdate=true;A.normal.needsUpdate=true;}
    KP.bad=true;KP.rev++;DRAW.force=true;
  }catch(e){kpSync();}}
/* centro de una pieza en coordenadas del cuerpo (chinchetas de las pruebas): con las claves, el del reposo llevado por su portadora */
function kpCenter(m,out){const T=KP.show,e=T&&T.em.get(m);if(e&&m.userData.kpS&&KP.E)return out.copy(restSph(m).center).applyMatrix4(kpCar(KP.E,e.set,KP.cache));m.geometry.computeBoundingBox();return m.geometry.boundingBox.getCenter(out);}
/* posición en el mundo de un punto guardado en coordenadas de la pieza (etiquetas y chinchetas) */
function kpL2W(m,v){return m.userData.kpS&&m.parent?m.parent.localToWorld(v):m.localToWorld(v);}
/* y al revés: un punto del mundo en las coordenadas en que se guardan (las del cuerpo, que son las de la pieza cuando no se dibuja con claves) */
function kpW2L(m,v){return m.userData.kpS&&m.parent?m.parent.worldToLocal(v):m.worldToLocal(v);}
/* punto más bajo de los huesos de los pies con la postura dibujada (para el suelo de la marcha) */
function kpLow(){const T=KP.show;if(!T||!KP.E)return null;const ms=gaitFootMs(),W=new THREE.Matrix4();let mn=1e9,mz=0,side=0;body.updateMatrixWorld(true);const B=body.matrixWorld;
  for(const m of ms){if(T.cpu.has(m)){const a=m.geometry.attributes.position.array,M=B.elements;for(let k=0;k<a.length;k+=18){const x=a[k],y=a[k+1],z=a[k+2],wy=M[1]*x+M[5]*y+M[9]*z+M[13];if(wy<mn){mn=wy;mz=M[2]*x+M[6]*y+M[10]*z+M[14];side=M[0]*x+M[4]*y+M[8]*z+M[12];}}continue;}
    const e=T.em.get(m),a=m.userData.rest||m.geometry.attributes.position.array;if(e)W.multiplyMatrices(B,kpCar(KP.E,e.set,KP.cache));else W.copy(B);const M=W.elements;
    for(let k=0;k<a.length;k+=18){const x=a[k],y=a[k+1],z=a[k+2],wy=M[1]*x+M[5]*y+M[9]*z+M[13];if(wy<mn){mn=wy;mz=M[2]*x+M[6]*y+M[10]*z+M[14];side=M[0]*x+M[4]*y+M[8]*z+M[12];}}}
  return {mn,mz,side};}
/* en cada fotograma: un trozo de cálculo si toca. Mientras se dibuja con las claves, poco tiempo por fotograma; antes, más */
/* ── Ceder el hilo ──
   Un toque o una tecla pendientes cortan el trozo de cálculo en curso (isInputPending) y, durante 100 ms después de un toque, cada fotograma
   calcula como mucho 8 ms: el toque se atiende en el siguiente fotograma */
/* posturas fijas de los grafos por partes, antes de la postura o la clave que las necesita */
function kpWarm(A){try{KP.wg=gxWarmGen(A);}catch(e){KP.wg=null;}}
function kpWarmStep(budget){const t0=performance.now();try{for(;;){const r=KP.wg.next();if(r.done){KP.wg=null;return false;}if(performance.now()-t0>=budget||kpYield())return true;}}catch(e){console.warn('kpWarm',e);KP.wg=null;return false;}}
function kpYield(){try{const S=navigator.scheduling;return !!(S&&S.isInputPending&&S.isInputPending());}catch(e){return false;}}
function kpBud(now,b){return !KP.slow&&now-KP.inT<100?Math.min(b,8):b;}/* en un equipo rápido, como en 008083d: solo el fotograma siguiente a un toque calcula como mucho 8 ms (con 400 ms y toques cada 350 ms las claves no avanzaban). En uno lento no se limita: no mejoraba la respuesta (p95 576 ms con el límite, 544 sin él, a ×4) y frenaba las claves; el trozo en curso se corta igualmente con kpYield */
try{for(const t of ['pointerdown','touchstart','keydown'])addEventListener(t,()=>{KP.inT=performance.now();},{capture:true,passive:true});}catch(e){}
/* ── Primera postura por trozos ──
   Antes de tener claves, la postura se coloca en la CPU. Entera tardaba hasta 1,4 s en un móvil lento (una sola tarea larga); ahora se reparte
   por piezas entre fotogramas (KP.only, como al calcular una clave), primero los huesos y lo que mira las costillas, en trozos de ≤ budCpu ms.
   Nunca se enseña a medias (los músculos se veían unos 5 s separados de los huesos ya colocados): cada trozo se calcula en la CPU, pero su
   versión no cambia y la tarjeta gráfica sigue dibujando la postura anterior; al terminar se suben todas las piezas a la vez. Si se abandona,
   también se suben (kpCpuDrop), para que la tarjeta no se quede con otra forma que la CPU. Si llega otra postura, se termina la que va y luego se coloca la última. Solo con la animación en marcha: una postura pedida con el movimiento parado se coloca entera y en el acto (pruebas, deslizador soltado) */
function kpCpuWant(){return KP.ok&&KP.on&&!MUS_HQ&&!KP.busy&&!KP.show&&currentTab==='mov'&&(!KP.trk||!KP.trk.done&&!kpReady(KP.trk,KP.trk.ls==null?KP.trk.lo:KP.trk.ls));}
function kpCpuStart(A,fin,rz){/* el cuerpo entero (pelvis, inclinación) cambia con las piezas, al terminar: antes se inclinaba en bloque con la postura anterior */
  if(rz){const q=body.quaternion.clone(),p=body.position.clone(),f0=fin;body.quaternion.copy(rz[0]);body.position.copy(rz[1]);body.updateMatrixWorld(true);fin=()=>{body.quaternion.copy(q);body.position.copy(p);body.updateMatrixWorld(true);f0&&f0();};}
  if(KP.cj){KP.cj.next=[A,fin];return;}kpWarm(A);
  const L=[],D=[],B=[],dep=A.some(a=>/^shoulder_/.test(a.jn));for(const m of meshes){if(!visibleDeep(m))continue;const c=m.userData.c;if(dep&&c&&(LH_MUS.test(c.en)||(/oseo/.test(m.userData.sys||'')&&LH_BONE.test(c.en)))){D.push(m);continue;}(BS(m.userData.sys)==='oseo'?B:L).push(m);}
  KP.cj={A,fin,L:[...B,...L],D:D.length?D:null,i:0,tch:new Set(),next:null,ms:0};}
function kpCpuStep(budget){const J=KP.cj,t0=performance.now();if(SHP&&!KP.show)return;/* la transición entre dos formas (shpPut) escribe en las mismas mallas: primero termina ella */if(KP.show||!kpCpuWant()){/* ya se dibuja con las claves (al parar, kpSync coloca la postura en la CPU) o ya no toca: se abandona */kpCpuDrop();return;}
  try{for(;;){let ch;if(J.D){ch=J.D;J.D=null;}else{ch=[];let nv=0;while(J.i<J.L.length&&nv<KP.cjChunk){const m=J.L[J.i++];ch.push(m);nv+=m.geometry.attributes.position.count;}}
      if(ch.length){const c0=performance.now(),pv=MUS_PREV,V=ch.map(m=>{const g=m.geometry.attributes;return [g.position.version,g.normal?g.normal.version:0];});KP.only=new Set(ch);KP.tch=J.tch;MUS_PREV='\u0000';/* que no la tome por una postura repetida (cálculo completo) */
        try{deform(J.A);}finally{KP.only=null;KP.tch=null;/* la tarjeta gráfica sigue con la postura anterior hasta el final */ch.forEach((m,k)=>{const g=m.geometry.attributes;g.position.version=V[k][0];if(g.normal)g.normal.version=V[k][1];});}const sg=MUS_SIG;MUS_PREV=pv;J.sig=sg;
        for(const m of ch)if(J.tch.has(m))deformed.add(m);/* ya está deformada: si la postura se abandona, la siguiente la devuelve al reposo (salir de la sentadilla con la forma provisional) */
        const ms=performance.now()-c0;J.ms+=ms;if(ms>0.5)KP.cjChunk=Math.max(2000,Math.min(400000,Math.round(KP.cjChunk*Math.max(0.5,Math.min(2,budget*0.6/ms)))));}
      if(J.i>=J.L.length&&!J.D){/* terminada: lo que estaba deformado y no se ha tocado vuelve al reposo, como al final de deform */
        for(const m of deformed)if(!J.tch.has(m)){const u=m.userData,g=m.geometry;if(!u.rest)continue;g.attributes.position.array.set(u.rest);g.attributes.normal.array.set(u.restN);g.attributes.position.needsUpdate=true;g.attributes.normal.needsUpdate=true;g.computeBoundingSphere();}
        deformed.clear();J.tch.forEach(m=>deformed.add(m));MUS_PREV=J.sig;kpCpuDrop();KP.cpuAt=performance.now();KP.cpuMs=J.ms;/* lo que cuesta una postura en la CPU: con más de 60 ms, kpPose deja pasar posturas para que avancen las claves (si no, la sentadilla a ×6 no terminaba en 240 s) */DRAW.force=true;try{J.fin&&J.fin();}catch(e){}
        if(J.next&&!(kpCtx()||{}).play)kpCpuStart(J.next[0],J.next[1]);/* con la animación en marcha no se encadena: la siguiente la pide la animación y espera como las demás en un equipo lento (lentoK); encadenadas, la CPU no paraba de colocar posturas y las claves empezaban tarde */return;}
      if(performance.now()-t0>=budget||kpYield())break;}
    DRAW.force=true;
  }catch(e){console.warn('kpCpu',e);kpCpuDrop();KP.only=null;KP.tch=null;KP.bad=true;}}
/* deja de calcular la postura por trozos y sube a la tarjeta gráfica lo que ya está calculado en la CPU (también al terminar) */
function kpCpuDrop(){const J=KP.cj;KP.cj=null;if(!J)return;for(const m of J.tch){const g=m.geometry.attributes;g.position.needsUpdate=true;if(g.normal)g.normal.needsUpdate=true;}DRAW.force=true;}
/* duración del fotograma (media móvil) y lo que se lleva kpTick: con las claves a la vista, el presupuesto es lo que deja el resto del
   fotograma hasta 15 imágenes por segundo, nunca menos de budShowMin (90 ms, como sin las claves a la vista; con 45 ms la sentadilla a ×4 tardaba 85 s frente a 59 s en a215c1e) ni más de budPre (con 16 ms fijos la sentadilla a ×6 no terminaba) */
function kpShowBud(min){if(!KP.slow)return min;/* equipo rápido: como en 008083d (con hasta 30 imágenes por segundo, la sentadilla a ×1 tardaba lo mismo y el toque empeoraba) */const o=Math.max(0,(KP.ft||16)-(KP.used||0));return Math.max(min,KP.budShowMin,Math.min(KP.budPre,1000/15-o));}
/* equipo lento: poca memoria (navigator.deviceMemory ≤ 4) o el resto del fotograma (sin kpTick; no se mide mientras hay preparación con prisa, que va en tandas entre fotogramas) tarda más de 33 ms de media (vuelve a rápido por
   debajo de 28). En uno rápido, el presupuesto con las claves a la vista es el de 008083d (budShow): el mínimo de 90 ms empeoraba el toque a ×1
   (marcha 936 ms de p95 frente a 352) */
const KP_DM=(()=>{try{const d=navigator.deviceMemory;return d>0&&d<=4;}catch(e){return false;}})();
function kpTick(now){const t0=performance.now(),dt=now-(KP.lf||now);KP.lf=now;if(dt>0&&dt<1000){KP.ft=KP.ft?KP.ft*0.8+dt*0.2:dt;if(!GXW||!GXW.want.length&&!GXH){const r=Math.max(0,dt-(KP.uLast||0));KP.oft=KP.oft?KP.oft*0.8+r*0.2:r;}KP.slow=KP_DM||(KP.slow?KP.oft>28:KP.oft>33);}try{kpTick0(now);}finally{KP.uLast=performance.now()-t0;KP.used=(KP.used||0)*0.8+KP.uLast*0.2;}}
/* en la espera nada se mueve: en un equipo lento cada fotograma calcula más (con 90 ms, un tercio del tiempo se iba en dibujar lo mismo); un toque lo corta (kpYield) */
function kpBudW(){return KP.slow?240:150;}
function kpTick0(now){KP.fr++;kpFreeTick();if(KP.old&&(now-KP.oldT>60000||KP.old.gs!==kpGlobalSig()))kpOldDrop();if(KPW)kpWaitTick(now);if(KP.wg&&!KP.busy){if(kpWarmStep(kpBud(now,KP.show?Math.max(KP.budCpu,kpShowBud(KP.budShow)):KPW?kpBudW():KP.budCpu)))return;}/* con las claves a la vista, las posturas fijas que necesita la siguiente clave tienen el mismo tiempo que las claves */if(KP.cj&&(KP.fr%4===0||!KP.trk||KP.trk.done)){kpCpuStep(kpBud(now,KP.budCpu));return;}/* uno de cada cuatro fotogramas para la postura por trozos y el resto para la preparación y las claves (con uno de cada dos, la sentadilla a ×6 tardaba 53 s en empezar las claves) */const T=KP.trk;if(!T||!KP.ok||!KP.on)return;if(now-T.live>3000){if(!T.job){if(!KP.show&&!KP.keep&&now-T.live>(typeof isPhone==='function'&&isPhone()?8000:20000))kpDrop();/* el movimiento se ha dejado: se liberan sus claves */return;}}
  if(T.done||KP.busy)return;
  /* si una clave termina pronto, la siguiente empieza en el mismo fotograma con lo que queda (antes se perdía el resto: unos 3 s de la sentadilla a ×4) */
  const B=kpBud(now,KP.show?kpShowBud(T.P.length<12?KP.budShow*2.5:KP.budShow):KPW?kpBudW():KP.budPre),t0=performance.now();
  for(let it=0;it<(KPW?24:4);it++){
  if(!T.job){if(now-T.born<250&&!KPW)return;let A=null;try{A=kpSort(T.cx.at(T.ls==null?T.lo:T.ls));}catch(e){return;}if(!kpPrepOK(A)||kpGlobalSig()!==T.gs)return;
    if(T.scan&&!T.scan.done){try{kpScanStep(T,kpBud(now,KP.show?kpShowBud(KP.budShow):KPW?kpBudW():KP.budPre*0.5));}catch(e){T.scan.done=true;}return;}/* primero, los saltos de los giros (por trozos) */
    try{if(!kpJobNew(T))return;}catch(e){KP.ok=false;KP.stats.fail='clave: '+(e&&e.message);return;}if(KP.wg&&(!KPW||kpWarmStep(Math.max(4,B-(performance.now()-t0)))))return;/* primero sus posturas fijas (en la espera, en el mismo fotograma: nadie ve nada moverse) */}
  else if(kpGlobalSig()!==T.gs){T.job=null;return;}
  /* con las claves a la vista: más tiempo por fotograma mientras hay pocas posturas (la forma aún es aproximada), menos después */
  const r=B-(performance.now()-t0);if(r<2)return;kpJobStep(T,r);if(T.job||T.done||!KP.ok||performance.now()-t0>B*0.6||kpYield())return;}}
/* ───── Espera al empezar la marcha o la sentadilla ─────
   Hasta que la tarjeta gráfica puede mover todas las piezas de forma continua, el cuerpo se queda de pie, en reposo y sin los colores de la
   actividad, con un aviso y su barra. Antes se enseñaban posturas sueltas de la CPU con la fase y los colores avanzando: la postura por
   trozos, la transición entre dos formas y el apoyo del cuerpo escribían a la vez y quedaban músculos sueltos. La fase no corre durante la
   espera: movimiento, colores y números empiezan juntos. Si las claves no son posibles (?cpu, plano de corte…), no hay espera y va por la CPU */
function kpWaitCx(){if(!KP.ok||!KP.on||KP.hold||KP.busy||MUS_HQ||!RIG||currentTab!=='mov'||typeof CT!=='undefined'&&CT.on||!(gait.on&&gait.play||SQ.on&&SQ.play))return null;try{return kpCtx();}catch(e){return null;}}
function kpWaitWant(){const c=kpWaitCx();if(c&&KP.old&&!(KP.trk&&KP.trk.id===c.id)){if(KP.old.id===c.id&&KP.old.gs===kpGlobalSig()){if(KP.show)kpHide();if(KP.cj)kpCpuDrop();kpUnstash(c.id,KP.old.gs);}}const T=KP.trk;return !!c&&!(T&&T.id===c.id&&T.gs===kpGlobalSig()&&kpListo(T));}
const kpAviso=(()=>{const d=document.createElement('div');d.id='kpAviso';d.setAttribute('role','status');d.hidden=true;d.innerHTML='<span></span><i><b></b></i>';($('#stage')||document.body).appendChild(d);return d;})();
function kpWaitStart(){const era=!!KP.show,c=kpWaitCx();if(era)kpHide();if(KP.trk&&KP.trk.id!==(c&&c.id)){kpStash();KP.wg=null;}/* las claves de otro movimiento no quitan tiempo a este */if(KP.cj)kpCpuDrop();SHP=null;
  body.quaternion.identity();body.position.set(0,0,0);body.updateMatrixWorld(true);const h=MUS_HQ;SHP_IN=true;try{deform([]);}finally{SHP_IN=false;MUS_HQ=h;}
  KPW={t:performance.now(),fr:KP.fr,a:0,p:0,b:0};for(const m of meshes){const u=m.userData;if(u.ag||u.an||u.sq||u.lv||u.hint||u.wk){u.ag=u.an=u.sq=u.hint=u.wk=false;u.lv=0;refreshState(m);}}
  if(!era){gait.p=0;SQ.p=0;}/* si ya se movía (otra capa, otro patrón), sigue por donde iba */
  kpAviso.firstChild.textContent=TL('Preparando el movimiento…','Preparing the movement…');kpAviso.querySelector('b').style.width='0';kpAviso.hidden=false;document.body.classList.add('kp-prep');updateArc([]);DRAW.force=true;kpPrec();gait.on?renderGait():renderSq();}
function kpWaitEnd(){KPW=null;kpAviso.hidden=true;document.body.classList.remove('kp-prep');KP.domT=0;DRAW.force=true;if(gait.on)renderGait();else if(SQ.on)renderSq();}
/* El programa gráfico de los músculos con el color de la actividad se compilaba al empezar a moverse (0,7 s sin dibujar). Se pide al entrar en la
   espera y el controlador lo compila en paralelo (KHR_parallel_shader_compile); three.js no sabe esperar sin bloquear, así que esa primera
   copia se pide sin leer el resultado y se descarta: la de verdad sale ya hecha de la caché del controlador */
let KP_PM=null;/* también el de la malla auxiliar que libera memoria (KP_BIN) y el de la cinta del suelo: 0,2 s más. Se conservan para que el programa no se borre */
function kpPrecC(){const o=meshes.find(m=>m.userData.sys==='muscular'&&visibleDeep(m));if(!o)return null;if(!KP_PM)KP_PM=[new THREE.MeshBasicMaterial({colorWrite:false,depthWrite:false,depthTest:false}),new THREE.LineBasicMaterial({transparent:true,opacity:.35,depthWrite:false})];const M=[matFor('muscular','','lv3'),...KP_PM],g=new THREE.BufferGeometry(),q=new THREE.Mesh(o.geometry,M[0]),S=new THREE.Scene();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(9),3));S.environment=scene.environment;S.fog=scene.fog;S.children=[q,new THREE.Mesh(g,M[1]),new THREE.LineSegments(g,M[2])];scene.traverseVisible(l=>{if(l.isLight)S.children.push(l);});renderer.compile(S,camera);return M;}
function kpPrec(){if(KP.prec)return;const gl=renderer.getContext(),x=gl.getExtension('KHR_parallel_shader_compile');if(!x)return;const P=new Set();let M=null;
  gl.getProgramParameter=p=>{P.add(p);return 0;};gl.deleteProgram=()=>{};try{M=kpPrecC();if(M&&P.size)for(const m of M)m.dispose();}catch(e){console.warn('kpPrec',e);}finally{delete gl.getProgramParameter;delete gl.deleteProgram;}
  if(M)KP.prec={P:[...P],x,ok:!P.size};}
function kpPrecTick(){const c=KP.prec;if(!c||c.ok)return;const gl=renderer.getContext();if(gl.isContextLost()||!c.P.every(p=>gl.getProgramParameter(p,c.x.COMPLETION_STATUS_KHR)))return;c.ok=true;for(const p of c.P){gl.getProgramParameter(p,gl.LINK_STATUS);}try{kpPrecC();}catch(e){}for(const p of c.P)gl.deleteProgram(p);c.P=[];}
/* en cada fotograma de la espera: vuelve a pedir la postura, o la da por terminada si se ha parado o se ha salido */
function kpWaitTick(now){const col=()=>{if(gait.on){renderGait();gaitAgonists();}else if(SQ.on){renderSq();sqAgonists();}};
  if(!kpWaitCx()){if(KP.hold||KP.busy||MUS_HQ)return;kpWaitEnd();if(currentTab==='mov'&&(gait.on||SQ.on)){applyPose();col();}return;}
  kpPrecTick();if(!GXH&&now-KPW.a>40){KPW.a=now;applyPose();if(!KPW){col();return;}}
  if(now-KPW.b>120){KPW.b=now;let p=0;const T=KP.trk;if(GXH){let n=0;for(const [m,j] of GXH.L)if(m.userData.W&&j in m.userData.W)n++;p=.25*n/Math.max(1,GXH.L.length);}
    else if(T){const J=T.job,f=J?J.i/Math.max(1,J.L.length):0;p=T.first.length||T.probe.length?.25+.25*Math.min(1,(T.obs.length-1+T.P.length+f)/6):.5+.48*(1-Math.exp(-T.us.size/12));}KPW.p=Math.max(KPW.p,p);kpAviso.querySelector('b').style.width=Math.round(KPW.p*100)+'%';}}
/* ── Preparación en los ratos libres ──
   En un ordenador, con las capas ya cargadas y sin nadie tocando, se deja hecho lo que necesita la marcha antes de calcular posturas (campos de los
   huesos, pesos y posturas fijas de sus grafos): son las mismas cachés que se llenarían al pulsar «Ver marcha», en trozos de pocos ms. Si se
   pulsa antes, lo hecho vale y el resto se calcula entonces. En el teléfono (o con poca memoria) solo se hace con el apartado Movimiento abierto:
   fuera de él gastaría batería sin motivo */
function* kpPreScan(id,cx){const T={id,cx,lo:cx.lo,hi:cx.hi,first:[],jumps:[],kinks:[],scan:{i:0,M:cx.cyc?400:200,v:[],d:[],dd:[],done:false}};while(!kpScanStep(T,4))yield;}
function* kpPreK(A){for(const t of gxTags(A)){const r=t.slice(0,-1),S=t.slice(-1),nm=GX_REG[r].j.map(j=>j+'_'+S),ch=poseOps(A).filter(o=>nm.includes(o.jn)),KN=ch.length&&gxKnots(r,S,ch);if(KN)yield* gxKnotsGen(t,null,KN);}}
function* kpPreGen(){ppOpen();yield* ppWaitGen();const L=[0,50,26,76,37,71].map(u=>kpSort(gxPose(false,kpGUi(u))));
  yield* gxHoldGen({B:gxBones(L[4]),L:gxMiss(L[4])});for(const t of gxTags(L[4]))if(GXD[t]!==gxSig(t))yield* gxPrepGen(t);
  if(typeof gxIdleGen==='function')yield* gxIdleGen('');for(const A of L){yield* gxWarmGen(A);yield* kpPreK(A);}
  yield* kpPreScan('g|normal|u',{lo:0,hi:100,cyc:true,at:u=>gxPose(false,kpGUi(u))});}
/* y después, lo mismo para la sentadilla con la profundidad guardada */
function* kpPreSq(){const k=['depth','bottom','base','st'];let v=null;/* el estado de la sentadilla se pone solo durante cada cálculo y se deja como estaba */
  const con=f=>{const o=k.map(x=>SQ[x]);try{if(v)k.forEach((x,i)=>SQ[x]=v[i]);else{SQ.depth=store.get('sqDepth','par');if(!SQ_DEPTH[SQ.depth])SQ.depth='par';SQ.bottom=SQ.base=SQ.st=null;}const r=f();v=k.map(x=>SQ[x]);return r;}finally{k.forEach((x,i)=>SQ[x]=o[i]);}};
  const id=con(()=>'s|'+SQ.depth+JSON.stringify(sqProf())),W=function*(L){for(const f of L){const A=con(()=>kpSort(kpSqAt(f)));yield;yield* gxWarmGen(A);yield* kpPreK(A);}};
  yield* W([1,0,.5,.002,.25,.75]);yield* kpPreScan(id,{lo:0,hi:1,cyc:false,at:f=>con(()=>kpSqAt(f))});
  /* los codos y los primeros puntos medios que pide la espera */const c=KP_SC[id+BODY];yield* W([...(c?c.k:[]),.13,.126,.376,.625,.875,.188,.813,.938,.063,.313,.438]);}
(function kpPre(){let g=null,sq=false,s='',cal=performance.now();const ric=window.requestIdleCallback;if(!ric||/[?&](cpu|nopre)/.test(location.search))return;
  const sig=()=>GEOV+':'+BONEV+':'+meshes.length+BODY,paso=()=>ric(d=>{try{const n=performance.now(),q=sig();if(q!==s){s=q;g=null;sq=false;cal=n;}
    const poco=isPhone()||navigator.deviceMemory<=4,libre=(!poco||currentTab==='mov'||document.body.dataset.da==='mov')&&RIG&&SKIN&&KP.ok&&KP.on&&SYS.muscular.state==='loaded'&&SYS.oseo.state==='loaded'&&!Object.keys(loadQueue.parts).length&&!document.hidden&&!GXW&&!GXH&&!KPW&&!KP.trk&&!KP.busy&&BONEV===BONEV0&&n-cal>(poco?200:800)&&n-KP.inT>400;
    if(!libre){if(KP.show||KP.trk&&KP.trk.done)return;return setTimeout(paso,250);}
    if(!g)g=kpPreGen();const m=poco?40/* la lista está quieta: tandas algo más largas, que un toque interrumpe */:Math.max(4,Math.min(24,d.timeRemaining()-1));for(;;){const r=g.next();if(r.done){KP.pre=true;kpPrec();if(!sq){sq=true;g=kpPreSq();paso();return;}const e=()=>{kpPrecTick();if(KP.prec&&!KP.prec.ok)setTimeout(e,100);};e();return;}if(r.value===PP_W)return setTimeout(paso,60);if(performance.now()-n>=m||poco&&kpYield())break;}poco?setTimeout(paso,8):paso();
    }catch(e){console.warn('kpPre',e);}},{timeout:1500});setTimeout(paso,600);})();
