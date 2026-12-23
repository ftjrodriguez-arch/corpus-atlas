/* ───────── Datos ───────── */
let FEM_INFO={},INFO_READY=false;let CAT={},INFO={mus:{},lig:{},bone:{},rest:{}},RIG=null,ROM_AJ=null,EX={lm:{},dep:{},reg:{}},SAMPLE=null;
const DEPTH_OFF=new Set(store.get('depthOff',[]));
const meshes=[];const byId={};
/* normales nulas: computeVertexNormals deja a cero los vértices que solo tocan triángulos degenerados (mamas de la mujer: ligamentos
   suspensorios 45, grasa 10, lóbulos 3, senos lactíferos 1). Se rellenan con la media de sus vecinos y, si no hay, hacia fuera del centro */
function nrmNull(g){const N=g.attributes.normal&&g.attributes.normal.array,P=g.attributes.position&&g.attributes.position.array;if(!N||!P)return;const n=N.length/3,bad=[];
  for(let i=0;i<n;i++){const l=Math.hypot(N[i*3],N[i*3+1],N[i*3+2]);if(!(l>0.5))bad.push(i);}if(!bad.length)return;const B=new Set(bad),I=g.index?g.index.array:null;
  for(let it=0;it<4&&B.size;it++){const acc=new Map();const tri=(a,b,c)=>{for(const [x,y,z] of [[a,b,c],[b,c,a],[c,a,b]])if(B.has(x))for(const v of [y,z])if(!B.has(v)){let s=acc.get(x);if(!s)acc.set(x,s=[0,0,0]);s[0]+=N[v*3];s[1]+=N[v*3+1];s[2]+=N[v*3+2];}};
    if(I)for(let k=0;k<I.length;k+=3)tri(I[k],I[k+1],I[k+2]);else for(let k=0;k+2<n;k+=3)tri(k,k+1,k+2);
    for(const [x,s] of acc){const l=Math.hypot(s[0],s[1],s[2]);if(l>1e-9){N[x*3]=s[0]/l;N[x*3+1]=s[1]/l;N[x*3+2]=s[2]/l;B.delete(x);}}if(!acc.size)break;}
  if(B.size){if(!g.boundingSphere)g.computeBoundingSphere();const c=g.boundingSphere.center;for(const x of B){let a=P[x*3]-c.x,b=P[x*3+1]-c.y,d=P[x*3+2]-c.z;const l=Math.hypot(a,b,d)||1;if(l<1e-9){a=0;b=1;d=0;}N[x*3]=a/l;N[x*3+1]=b/l;N[x*3+2]=d/l;}}
  g.attributes.normal.needsUpdate=true;}
const fam=n=>n.replace(/^(First|Second|Third|Fourth|Fifth|Sixth|Seventh|Eighth|Ninth|Tenth|Eleventh|Twelfth) /,'').replace(/ of (first|second|third|fourth|fifth|sixth|seventh|eighth|ninth|tenth|eleventh|twelfth) (rib|finger)/,' of $2').replace(/Vertebra [CTL]\d+/,'Vertebra');
const parentName=en=>en.replace(/^.*?\b(head|part|belly|parts|heads) of (the )?/i,'');
const mnorm=s=>norm(s).replace(/\bmuscles?\b/g,'').replace(/\s+/g,' ').trim();
let INFO_TR_L=null,TRM=null;
async function loadInfoTr(l){if(l==='es'||INFO_TR_L===l||!INFO_READY)return;try{/* v166: fichas en francés y alemán; si faltan, inglés */let r=await fetch('data/info_'+((l==='fr'||l==='de')?l:LBL(l))+'.json');if(!r.ok)r=await fetch('data/info_'+LBL(l)+'.json');const j=await r.json();const W=new WeakMap();
  for(const key in j){const i=key.indexOf('|'),cat=key.slice(0,i),k=key.slice(i+1);const src=cat==='fem'?FEM_INFO[k]:(INFO[cat]||{})[k];if(src)W.set(src,j[key]);}
  TRM=W;INFO_TR_L=l;if(selected){renderInfo();if(LANG!=='es')trNode($('#infoBox'));}}catch(e){}}
function infoFor(c){const r=infoForEs(c);if(r&&LANG!=='es'&&INFO_TR_L===LANG&&TRM&&TRM.has(r.d))return {kind:r.kind,d:TRM.get(r.d),es:r.d,tr:true};return r;}
function infoForEs(c){
  const en=c.en;
  if((isFemLayer(c.sys)||FEM_ONLY.has(c.id)||BODY==='f')&&FEM_INFO[en]) return {kind:'gen',d:FEM_INFO[en]};
  c={...c,sys:BS(c.sys)};
  if(c.sys==='muscular'||c.sys==='fascia'||c.sys==='bolsas'||c.sys==='insercion'){
    const d=INFO.mus[en]||INFO.mus[parentName(en)]||Object.entries(INFO.mus).find(([k])=>mnorm(k)===mnorm(en))?.[1];
    if(d) return {kind:'mus',d};
  }
  if(c.sys==='articular'&&INFO.lig[en]) return {kind:'lig',d:INFO.lig[en]};
  if(c.sys==='oseo'){const d=INFO.bone[en]||INFO.bone[fam(en)];if(d) return {kind:'bone',d};}
  if(INFO.rest&&INFO.rest[en]) return {kind:'gen',d:INFO.rest[en]};
  return null;
}
function entry(id){const r=CAT[id];return r?{id:r[0],en:r[1],es:nameL(r),la:r[3],sys:r[4],side:SIDE_L(r[5]),ins:r[6],esES:r[2]}:null;}
const SIDE_ES={derecho:'derecho',izquierdo:'izquierdo'};
function label(c){return c.es+(c.side?` (${c.side})`:'')+(c.ins?` · ${c.ins}`:'');}

/* ───────── Carga ───────── */
const loader=new THREE.GLTFLoader();
if(THREE.DRACOLoader){const dl=new THREE.DRACOLoader();dl.setDecoderPath('draco/');dl.setDecoderConfig({type:'wasm'});loader.setDRACOLoader(dl);}
const loadQueue={active:0,parts:{}};
/* Las capas se publican como glTF binario codificado en base64 (texto), y se decodifican aquí. */
let INFO_REQ=false;function loadInfoMain(){if(INFO_REQ)return;INFO_REQ=true;fetch('data/info.json').then(r=>r.json()).then(info=>{INFO=info;INFO_READY=true;if(selected)renderInfo();if(LANG!=='es')loadInfoTr(LANG);}).catch(()=>{INFO_REQ=false;});}
const PRE_SEEN=[];
/* Soldadura de costuras: los cascarones musculares abiertos (oblicuos, transverso, retináculos…) dejaban rendijas de 3-9 mm
   por las que se veía su cara interior. data/seam.json lleva, por archivo y malla, el desplazamiento (1e-5 m) que lleva cada borde
   bajo la superficie muscular vecina. Se aplica al decodificar, antes de normales, fibras y pose. */
let SEAM=null;const SEAM_P=Promise.all([fetch('data/seam.json').then(r=>r.ok?r.json():null).then(j=>{SEAM=j;}).catch(()=>{}),fetch('data/tendones.json').then(r=>r.ok?r.json():null).then(j=>{TENF=j&&j.t;}).catch(()=>{}),
  fetch('data/cartilago.json').then(r=>r.ok?r.json():null).then(j=>{CART.j=j;}).catch(()=>{})]);
/* v173: proporción de tendón corregida por vértice (tools/tendones/generar.js compara la sección local con la del vientre).
   Cada entrada vale solo para la malla con ese número de vértices; si la malla cambia, no se aplica. «d» sube valores y
   «r» baja las marcas antiguas que no eran tendón. B3.8b: una entrada con «f» es solo de la malla de la mujer (m2/*__f), que puede
   tener el mismo número de vértices que la del hombre en otro orden (cadera rehecha con tools/mallas/b38b_cadera_mujer.py). */
let TENF=null;function tenFix(id,geo,fem){const L=TENF&&TENF[id],va=geo.attributes.vattr;if(!L||!va)return;const q=(fem&&L.find(x=>x.f&&x.n===va.count))||L.find(x=>!x.f&&x.n===va.count);if(!q)return;
  const a=va.array;for(const t of ['r','d']){if(!q[t])continue;const b=new Uint8Array(b64buf(q[t]));let v=0;for(let i=0;i<b.length;){let k=0,s=0,c;do{c=b[i++];k+=(c&127)*2**s;s+=7;}while(c&128);v+=k;const w=b[i++];if(v<va.count&&(t==='r'||a[v*3+1]<w))a[v*3+1]=w;}}}
/* v173: piezas retiradas. No se crean ni entran en CAT, así que no salen en ningún cuerpo ni resolución, en el buscador ni en
   las preguntas: restos de 0,3 mm de la zónula (n3386, n3387; la completa es h17/h18), banda dorsolateral del pie sin identificar (n1928, n1943)
   y áreas frontales del prócer (n290, n643: termina en la piel de la glabela, no en el hueso); áreas del recto del abdomen (n278, n639: una tira continua del pubis al xifoides que casi no toca el hueso) */
const OCULTAS=new Set(['n3386','n3387','n1928','n1943','n290','n643','n278','n639',/* recurrente derecho: su recorrido bajo la subclavia no es correcto todavía */'x238']);
/* piezas visibles sin identificar: no se preguntan */
const sinId=c=>/\(unidentified\)$/.test(c.en);
/* Músculos modelados aparte (no existen en Z-Anatomy): malla en enteros de 1e-5 m, coordenadas del atlas, por capa */
let NUEVOS=null;const NUEVOS_P=fetch('data/nuevos.json').then(r=>r.ok?r.json():null).then(j=>{NUEVOS=j;}).catch(()=>{});
function b64buf(t){const s=atob(t),u=new Uint8Array(s.length);for(let i=0;i<s.length;i++)u[i]=s.charCodeAt(i);return u.buffer;}
function nuevosGeo(q){let pos,idx;
  if(typeof q.p==='string'){const sc=(NUEVOS&&NUEVOS.q||1)*1e-5,d=new Int16Array(b64buf(q.p)),n=d.length/3;pos=new Float32Array(d.length);let x=q.o[0],y=q.o[1],z=q.o[2];
    for(let v=0;v<n;v++){if(v){x+=d[v*3];y+=d[v*3+1];z+=d[v*3+2];}pos[v*3]=x*sc;pos[v*3+1]=y*sc;pos[v*3+2]=z*sc;}
    const di=q.w===4?new Int32Array(b64buf(q.i)):new Int16Array(b64buf(q.i));idx=new Array(di.length);let c=0;for(let k=0;k<di.length;k++){c+=di[k];idx[k]=c;}
    q={p:{length:pos.length},i:idx};}
  else{const P=q.p;pos=new Float32Array(P.length);for(let i=0;i<P.length;i++)pos[i]=P[i]*1e-5;}
  const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.BufferAttribute(pos,3));
  geo.setIndex(new THREE.BufferAttribute(pos.length/3<65536?new Uint16Array(q.i):new Uint32Array(q.i),1));
  setVattr(geo,null);geo.computeVertexNormals();nrmNull(geo);geo.computeBoundingSphere();return geo;}
/* v173: partes que faltan en una pieza del atlas (clave «sum» de nuevos.json, con el id de la pieza): se unen a su malla, en baja y en
   alta resolución, para que siga siendo una sola pieza al seleccionarla, buscarla o moverla. Hoy, los interóseos palmares 1.º y 2.º */
/* v178: forma corregida de una pieza del atlas (clave «cam» de nuevos.json): sustituye a su malla en baja y en alta resolución. Hoy, la zona del
   tendón calcáneo, que subía por la parte del hueso donde está la bolsa (tools/zonas/gen_calcaneo.py) */
function camGeo(id,g){const q=NUEVOS&&NUEVOS.cam&&NUEVOS.cam.find(x=>x.id===id);if(!q)return;const e=nuevosGeo(q);for(const k in g.attributes)g.deleteAttribute(k);for(const k in e.attributes)g.setAttribute(k,e.attributes[k]);g.setIndex(e.index);}
function sumGeo(id,g){camGeo(id,g);const q=NUEVOS&&NUEVOS.sum&&NUEVOS.sum.find(x=>x.id===id);if(!q)return;const e=nuevosGeo(q),a=g.attributes.position,b=e.attributes.position,n=a.count,N=n+b.count,P=new Float32Array(N*3),V=new Uint8Array(N*3),ia=g.index.array,ib=e.index.array,I=new Uint32Array(ia.length+ib.length);
  for(let i=0;i<n;i++){P[i*3]=a.getX(i);P[i*3+1]=a.getY(i);P[i*3+2]=a.getZ(i);}P.set(b.array,n*3);V.set(g.attributes.vattr.array);for(let i=n;i<N;i++)V[i*3]=110;I.set(ia);for(let k=0;k<ib.length;k++)I[ia.length+k]=ib[k]+n;
  for(const k in g.attributes)g.deleteAttribute(k);g.setAttribute('position',new THREE.BufferAttribute(P,3));g.setIndex(new THREE.BufferAttribute(N<65536?new Uint16Array(I):I,1));g.setAttribute('vattr',new THREE.BufferAttribute(V,3,true));g.setAttribute('vtint',new THREE.BufferAttribute(new Uint8Array(N*4),4,true));e.dispose();}
function seamFix(file,name,arr){const f=SEAM&&SEAM[file],p=f&&f[name];if(!p||arr.length!==p.n*3)return;const D=p.d,DI=p.di,I=p.i;let v=0;
  for(let k=0,K=(DI||I).length;k<K;k++){v=DI?v+DI[k]:I[k];const j=v*3,q=k*3;arr[j]+=D[q]*1e-5;arr[j+1]+=D[q+1]*1e-5;arr[j+2]+=D[q+2]*1e-5;}}
async function fetchB64(url,onProg){
  if(/^m2\/(?!importado)/.test(url)&&PRE_SEEN.length<4&&!PRE_SEEN.includes(url)){PRE_SEEN.push(url);try{localStorage.setItem("corpus.pre",JSON.stringify(PRE_SEEN));}catch(e){}}
  const pre=window.__PRE&&window.__PRE[url];if(pre)delete window.__PRE[url];
  let r=pre?await pre:null;if(!r||!r.ok||r.bodyUsed)r=await fetch(url);if(!r.ok) throw new Error(url);
  let txt;
  if(r.body&&r.body.getReader){const rd=r.body.getReader(),parts=[];let n=0;const dec=new TextDecoder();
    for(;;){const {done,value}=await rd.read();if(done)break;parts.push(dec.decode(value,{stream:true}));n+=value.length;onProg(n);}
    parts.push(dec.decode());txt=parts.join('');}
  else txt=await r.text();
  txt=txt.trim();
  /* v154: decodificación nativa (no bloquea la página); el bucle con atob queda de respaldo */
  try{if(typeof Uint8Array.fromBase64==='function')return Uint8Array.fromBase64(txt).buffer;}catch(e){}
  try{const rb=await fetch('data:application/octet-stream;base64,'+txt);if(rb.ok)return await rb.arrayBuffer();}catch(e){}
  const bin=atob(txt);const out=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++) out[i]=bin.charCodeAt(i);
  return out.buffer;
}
function showLoad(){const ks=Object.keys(loadQueue.parts);if(!ks.length){$('#loader').hidden=true;return;}
  let l=0,t=0;ks.forEach(k=>{l+=loadQueue.parts[k].l;t+=loadQueue.parts[k].t||(SYS[k]?SYS[k].mb*1e6:0);});
  $('#loader').hidden=false;$('#loadTxt').textContent=`${TL('Cargando','Loading','Carregando')} ${[...new Set(ks.map(k=>{const q=loadQueue.parts[k];return trW(q.name||SYS[k].n).toLowerCase()+(q.hr?TL(' (alta resolución)',' (high resolution)',' (alta resolução)'):'');}))].join(', ')}${t>0?` · ${(Math.min(l,t)/1e6).toFixed(1)} ${TL('de','of','de')} ${(t/1e6).toFixed(1)} MB`:''}`;
  $('#loadBar').style.width=Math.min(100,t?l/t*100:0)+'%';}
function loadSys(k){
  if(k==='arterial'||k==='venoso')setTimeout(()=>{const P=SYS[k].promise;if(P)P.then(()=>hraLoad());},0);
  setTimeout(()=>{if(HRA14.sys.includes(k)){const P=SYS[k].promise;if(P)P.then(()=>hra14Load());}},0);
  /* v173 (B4.5): «importado» no tiene archivo m2/importado.txt; solo recibe las mallas que el usuario importa (#glbIn), así que no se pide */
  if(k==='importado')return Promise.resolve(SYS[k].group||null);
  const s=SYS[k];if(s.promise) return s.promise;
  s.state='loading';loadQueue.parts[k]={l:0,t:0};showLoad();renderSysList();
  s.promise=new Promise((res)=>{
    const onLoad=async g=>{try{
      const grp=new THREE.Group();grp.name=k;
      g.scene.updateMatrixWorld(true);
      const MADE=[],OL=[];g.scene.traverse(o=>{if(o.isMesh)OL.push(o);});let T0=performance.now();
      for(const o of OL){if(OCULTAS.has(o.name))continue;/* v154: por tandas de ~12 ms; las piezas entran en «meshes» juntas y en el mismo orden */
        const pa=o.geometry.attributes.position,n=pa.count,pos=new Float32Array(n*3),e=o.matrixWorld.elements;
        for(let i=0;i<n;i++){const x=pa.getX(i),y=pa.getY(i),z=pa.getZ(i);
          pos[i*3]=e[0]*x+e[4]*y+e[8]*z+e[12];pos[i*3+1]=e[1]*x+e[5]*y+e[9]*z+e[13];pos[i*3+2]=e[2]*x+e[6]*y+e[10]*z+e[14];}
        seamFix('m2/'+k,o.name,pos);
        const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.BufferAttribute(pos,3));
        const ix=o.geometry.index.array;geo.setIndex(new THREE.BufferAttribute(n<65536?new Uint16Array(ix):new Uint32Array(ix),1));
        setVattr(geo,o.geometry.attributes.color);sumGeo(o.name,geo);tenFix(o.name,geo);cartFix(o.name,geo,'b');
        geo.computeVertexNormals();nrmNull(geo);vcNrm(o.name,geo);geo.computeBoundingSphere();
        const c=entry(o.name)||{id:o.name,en:o.name,es:o.name,la:'',sys:k,side:'',ins:''};
        const m=new THREE.Mesh(geo,matFor(k,c.ins,MEMB.test(c.en)?'memb':SEMI.test(c.en)?'semi':''));m.userData={c,sys:k,state:''};
        applyTint(m);if(HRGEO[c.id]) swapGeo(m,HRGEO[c.id]);
        if(BS(k)==='muscular'||fiberOK(m)) addFiberDir(m);else if(TUBE_SYS.includes(BS(k))) addAxisDir(m);
        grp.add(m);MADE.push([m,c.id]);
        o.geometry.dispose();
        if(performance.now()-T0>12){await new Promise(z=>setTimeout(z,0));T0=performance.now();}}
      for(const [m,id] of MADE){meshes.push(m);(byId[id]=m);/* la alta resolución pudo cargarse o descargarse mientras tanto */if(HRA.hide.has(id)&&!HRGEO[id])hraHideGeo(m,id);const hg=HRGEO[id];if(hg){if(m.geometry!==hg)swapGeo(m,hg);}else if(m.userData.lrGeo)unswapGeo(m);}
      if(NUEVOS&&NUEVOS[k])NUEVOS[k].forEach(q=>{if(byId[q.id]||OCULTAS.has(q.id))return;const geo=nuevosGeo(q);tenFix(q.id,geo);
        const c=entry(q.id)||{id:q.id,en:q.id,es:q.id,la:'',sys:k,side:'',ins:''};
        const m=new THREE.Mesh(geo,matFor(k,c.ins,''));m.userData={c,sys:k,state:'',nuevo:true};
        applyTint(m);if(BS(k)==='muscular'||fiberOK(m))addFiberDir(m);
        /* geometría femenina propia (campo «f»): se intercambia al pasar al cuerpo de mujer */
        if(q.f){const gf=nuevosGeo(q.f);tenFix(q.id,gf);m.userData.geoF=gf;if(BS(k)==='muscular'){const t=m.geometry;m.geometry=gf;addFiberDir(m);m.geometry=t;}}
        grp.add(m);meshes.push(m);byId[c.id]=m;});
      if(NUEVOS&&NUEVOS[k]&&BODY==='f'&&typeof applyFemGeo==='function')try{applyFemGeo();}catch(e){}
      s.group=grp;s.count=grp.children.length;body.add(grp);s.state='loaded';if(BS(k)==='oseo')BONEV++;/* v172: el reparto por fibra, el del antebrazo y el de la rodilla necesitan los huesos */
      delete loadQueue.parts[k];showLoad();
      if(BODY==='f'&&FEM_OVR.includes(k))loadFemOvr(k);
      applySystems();renderSysList();
      if(currentTab==='mov'){prepWeights();applyPose();applyAgonists();}
      res(grp);
    }catch(e){console.error('loadSys',k,e);fail(e);}};
    const fail=()=>{s.state='error';s.promise=null;delete loadQueue.parts[k];showLoad();renderSysList();res(null);};
    fetchB64('m2/'+k+'.txt',(l)=>{if(loadQueue.parts[k]){loadQueue.parts[k].l=l/1.333;loadQueue.parts[k].t=s.mb*1e6;showLoad();}})
      .then(buf=>Promise.all([SEAM_P,NUEVOS_P]).then(()=>buf)).then(buf=>loader.parse(buf,'',onLoad,fail)).catch(fail);
  });
  return s.promise;
}

/* Atributos por vértice: R = oclusión ambiental y G = tendón/aponeurosis, horneados; B = cartílago articular, que desde la v173
   sale de data/cartilago.json (cartFix), igual que en los cortes. El valor horneado se descarta: solo medía la cercanía
   entre huesos en reposo y pintaba los alvéolos dentarios y la sindesmosis. Sin datos, B queda en 0. */
/* ───────── Pelvis y periné femeninos: versiones femeninas de las mallas del atlas (pelvis ensanchada a partir
   del Visible Human Female) y estructuras exclusivas de la mujer dentro de las capas compartidas ───────── */
let FEM_OVR=[],FEM_ONLY=new Set();const FOVR={};
function gltfMeshes(g,cb,file){g.scene.updateMatrixWorld(true);g.scene.traverse(o=>{if(!o.isMesh||OCULTAS.has(o.name))return;
  const pa=o.geometry.attributes.position,n=pa.count,pos=new Float32Array(n*3),e=o.matrixWorld.elements;
  for(let i=0;i<n;i++){const x=pa.getX(i),y=pa.getY(i),z=pa.getZ(i);pos[i*3]=e[0]*x+e[4]*y+e[8]*z+e[12];pos[i*3+1]=e[1]*x+e[5]*y+e[9]*z+e[13];pos[i*3+2]=e[2]*x+e[6]*y+e[10]*z+e[14];}
  if(file)seamFix(file,o.name,pos);
  const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.BufferAttribute(pos,3));
  const ix=o.geometry.index.array;geo.setIndex(new THREE.BufferAttribute(n<65536?new Uint16Array(ix):new Uint32Array(ix),1));
  setVattr(geo,o.geometry.attributes.color);tenFix(o.name,geo,/__f$/.test(file||''));cartFix(o.name,geo,'f');geo.computeVertexNormals();nrmNull(geo);vcNrm(o.name,geo);geo.computeBoundingSphere();cb(o.name,geo);o.geometry.dispose();});}
/* v173 (auditoría de imagen del taller): los huesos propios de la mujer (m2/oseo__f.txt: lumbares, costillas 9–12, pelvis, fémur, húmero, cúbito,
   radio…) salieron de una reducción de la malla que dejó agujeros pequeños (de 7 a 335 aristas de borde por hueso; los del hombre, 0–12). Por un agujero
   se veía el fondo negro (mancha negra del húmero). El original para regenerar el archivo no está y aquí no hay codificador Draco, así que se cierran al
   cargar: cada lazo de borde (vértices soldados por posición) se cubre con un abanico desde su primer vértice, con la orientación de las caras vecinas
   y sin vértices nuevos. Solo lazos de 3 a 40 aristas y de menos de 1 cm de radio; los lazos que se ramifican se dejan (no se inventa forma).
   Sonda y recuento: X:/tmp/corpus-v173/taller/sonda_fem_agujeros.js */
function femHoleFill(geo){const P=geo.attributes.position,I=geo.index&&geo.index.array;if(!I)return 0;const key=new Map(),rep=new Int32Array(P.count);
  for(let i=0;i<P.count;i++){const k=Math.round(P.getX(i)*1e5)+','+Math.round(P.getY(i)*1e5)+','+Math.round(P.getZ(i)*1e5);let r=key.get(k);if(r===undefined){r=i;key.set(k,i);}rep[i]=r;}
  const H=new Map();for(let t=0;t<I.length;t+=3)for(let j=0;j<3;j++){const a=rep[I[t+j]],b=rep[I[t+(j+1)%3]];if(a===b)continue;const r=b+','+a;if(H.has(r))H.delete(r);else H.set(a+','+b,[a,b]);}
  const nx=new Map(),bad=new Set();for(const [a,b] of H.values()){if(nx.has(b))bad.add(b);nx.set(b,a);}/* la tapa recorre cada borde al revés */
  const add=[],seen=new Set(),v=new V3(),c=new V3();
  for(const s of nx.keys()){if(seen.has(s)||bad.has(s))continue;const L=[s];let x=nx.get(s),ok=true;while(x!==s){if(x===undefined||bad.has(x)||seen.has(x)||L.length>40){ok=false;break;}L.push(x);x=nx.get(x);}
    for(const q of L)seen.add(q);if(!ok||L.length<3)continue;c.set(0,0,0);for(const q of L)c.add(v.fromBufferAttribute(P,q));c.divideScalar(L.length);let R=0;for(const q of L)R=Math.max(R,v.fromBufferAttribute(P,q).distanceTo(c));if(R>.01)continue;
    for(let i=1;i<L.length-1;i++)add.push(L[0],L[i],L[i+1]);}
  if(!add.length)return 0;const N=new (P.count<65536?Uint16Array:Uint32Array)(I.length+add.length);N.set(I);N.set(add,I.length);geo.setIndex(new THREE.BufferAttribute(N,1));geo.computeVertexNormals();nrmNull(geo);return add.length/3;}
function loadFemOvr(k){if(FOVR[k])return FOVR[k];
  FOVR[k]=fetchB64('m2/'+k+'__f.txt',()=>{}).then(buf=>SEAM_P.then(()=>buf)).then(buf=>new Promise((res,rej)=>loader.parse(buf,'',res,rej))).then(g=>{
    const grp=SYS[k].group;
    gltfMeshes(g,(id,geo)=>{const m=byId[id];if(BS(k)==='oseo')femHoleFill(geo);
      if(m){m.userData.geoF=geo;if(BS(k)==='muscular'){const t=m.geometry;m.geometry=geo;delete geo.attributes.fdir;addFiberDir(m);m.geometry=t;}else if(TUBE_SYS.includes(BS(k))){const t=m.geometry;m.geometry=geo;addAxisDir(m);m.geometry=t;}}
      else{const c=entry(id)||{id,en:id,es:id,la:'',sys:k,side:'',ins:''};const nm=new THREE.Mesh(geo,matFor(k,'',''));nm.userData={c,sys:k,state:'',fonly:true};
        applyTint(nm);if(BS(k)==='muscular')addFiberDir(nm);grp.add(nm);meshes.push(nm);byId[id]=nm;}},'m2/'+k+'__f');
    applyFemGeo();applySystems();renderSysList();}).catch(()=>{FOVR[k]=null;});
  return FOVR[k];}
function applyFemGeo(){for(const m of meshes){const u=m.userData;if(!u.geoF)continue;const want=BODY==='f'?u.geoF:(u.geoM||m.geometry);
  if(m.geometry===want)continue;if(u.rest){m.geometry.attributes.position.array.set(u.rest);m.geometry.attributes.normal.array.set(u.restN);m.geometry.attributes.position.needsUpdate=true;m.geometry.attributes.normal.needsUpdate=true;}
  if(BODY==='f'&&!u.geoM){if(u.lrGeo){unswapGeo(m);}u.geoM=m.geometry;}
  m.geometry=want;applyTint(m);u.rest=null;u.restN=null;geoChanged(m);deformed.delete(m);}
  if(BODY!=='f'&&typeof hra14Apply==='function')try{hra14Apply();}catch(e){}
  if(typeof applyPose==='function')applyPose();}
function setVattr(geo,src){const n=geo.attributes.position.count;let a;
  if(src&&src.count===n){a=new Uint8Array(n*3);const s=src.array;if(s instanceof Uint8Array&&src.itemSize===3)a.set(s);else for(let i=0;i<n;i++){a[i*3]=Math.round(src.getX(i)*255);a[i*3+1]=Math.round(src.getY(i)*255);a[i*3+2]=Math.round(src.getZ(i)*255);}}
  else{a=new Uint8Array(n*3);for(let i=0;i<n;i++)a[i*3]=235;}
  for(let i=2;i<a.length;i+=3)a[i]=0;
  geo.setAttribute('vattr',new THREE.BufferAttribute(a,3,true));if(geo.attributes.color)geo.deleteAttribute('color');
  geo.setAttribute('vtint',new THREE.BufferAttribute(new Uint8Array(n*4),4,true));}
/* Color propio de cada órgano o tejido (sRGB, peso de mezcla con el color de la capa, 1 = solo en las capas femeninas, ámbito).
   v173: cada regla vale solo en su ámbito, porque los nombres se repiten entre sistemas (ventrículo cerebral y cardíaco, úvula
   del vermis y del paladar, arteria o ganglio «del pulmón»…). Ámbitos: v víscera (si no se indica), o ojo, n encéfalo y médula,
   c corazón, V vasos, l órganos linfáticos, h cartílagos y dientes, p piel. TDOM dice cuáles admite cada capa; las que no están
   (fascias, bolsas…) conservan su color. Al añadir una regla, indicar su ámbito. */
const TDOM={nervioso_central:'on',nervioso_periferico:'n',arterial:'cV',venoso:'V',linfatico:'l',oseo:'h',piel:'p',respiratorio:'vh',digestivo:'vhl',urinario:'v',endocrino:'vn',reproductor:'Vvp'};
/* espacios con líquido cefalorraquídeo (también los usa la superficie de los cortes) */
const LCR=/\b(lateral|third|fourth) ventricle\b|^Aqueduct of midbrain|^Cerebral aqueduct|^Central canal/i;
const TINT=[
 [/^Cochlea$/,'#e69a86',1,0,'n'],[/^Vestibule$/,'#8fc88f',1,0,'n'],[/semicircular canal/i,'#78a8dc',1,0,'n'],
 [/^Kidney$/,'#8b5a4a',1],[/^Renal pyramids/i,'#6e1f22',1],[/^Renal papillae/i,'#f0d9c0',1],[/^Renal columns/i,'#e3b98c',1],[/^Renal cortex/i,'#c9604a',1],[/^Minor renal calyces/i,'#e4c35c',1],
 [/^Macula lutea|^Fovea/i,'#c9a24a',1,0,'o'],[/^Optic disc/i,'#e7c9a8',1,0,'o'],[/^Ciliary (muscle|processes)/i,'#6b3a30',1,0,'o'],[/^Zonular/i,'#e6e2d6',1,0,'o'],[/^Trabecular meshwork|^Schlemm|^Scleral venous sinus/i,'#b9a89a',1,0,'o'],[/^Limbus/i,'#d9d4c8',1,0,'o'],[/^Bulbar conjunctiva/i,'#e9c9c2',1,0,'o'],[/^Tracheal cartilages|^Carina of trachea/i,'#c9d7dd',1],
 [/^(Sclera)$/,'#f3efe6',1,0,'o'],[/^Iris/,'#5a3a1f',1,0,'o'],[/^Lens/,'#e6dcae',.9,0,'o'],[/^Cornea/,'#e9eef0',.6,0,'o'],[/^Retina|eyeball/i,'#efe7dd',.8,0,'o'],
 [/tooth|incisor|canine|premolar|molar|dental/i,'#f2ecdc',1,0,'h'],[/costal cartilage|cartilage of|thyroid cartilage|cricoid|arytenoid|corniculate|epiglott|nasal cartilage|septal cartilage|alar cartilage/i,'#c9d7dd',.9,0,'h'],
 [/^Nipple|^Areola|areolar/i,'#9a5a48',1,0,'p'],[/mammary lob|lactiferous|mammary gland|lobule of mammary/i,'#e6b9a2',1],[/^Fat\b|adipose|fat of breast|subcutaneous fat/i,'#e8c77e',1],
 [/uterine tube|fallopian|fimbria|infundibulum|ampulla of uterine|isthmus of uterine/i,'#d39a8f',1],[/vagina|cervix|cervical canal|ostium of uterus/i,'#c9827f',1],[/round ligament|broad ligament|uterosacral|cardinal ligament|suspensory ligament of ovary|ligament of ovary|mesovarium|mesosalpinx|pouch|(falciform|coronary|triangular) ligament of liver/i,'#d8c3b0',.9],
 [/bronchopulmonary segment|lobe of (left|right)? ?lung|hilum of lung/i,'#c98a8a',1],[/^Pupil/i,'#111111',1,0,'o'],[/choroid|ciliary body/i,'#5a2a26',1,0,'o'],[/retina|ora serrata/i,'#c96f5e',.8,0,'o'],
 [/Labium minus|Vestibule of vagina|Vaginal orifice|Vaginal canal/i,'#c98380',1],[/Glans of clitoris|Prepuce of clitoris/i,'#c06a70',1],[/Body of clitoris|Crus of clitoris/i,'#a3485a',1],[/Bulb of vestibule/i,'#8e3446',1],[/Greater vestibular gland/i,'#e0c4a2',1],[/Female urethra|urethral orifice/i,'#d2a089',1],[/Perineal body/i,'#e8e0d0',1],
 [/taenia/i,'#d9b9a2',.9],[/gingiva|palate|uvula/i,'#d58d8c',.9],
 [/omentum|mesenter|mesocolon|meso-appendix|hepatoduodenal ligament|appendices epiploicae|fat body|adipose/i,'#e2c07c',.9],
 [/^(?!.*(duct|artery|vein)).*(liver|hepat(ic)? lobe|caudate lobe|quadrate lobe|porta hepatis)/i,'#7a2d22',1],[/gallbladder|cystic duct|bile duct/i,'#56703c',1],[/\bspleen$|^Splenic hilum/i,'#6c2a3a',1,0,'vl'],
 [/pancrea/i,'#d8ae86',1],[/stomach|pylor|cardia|fundus of stomach/i,'#cf8778',1],[/duoden|jejun|ileum|small intestine/i,'#d79583',1],
 [/colon|colic flexure|ileoc(a)?ecal valve|cecum|caecum|rectum|appendix|anal canal|large intestine|sigmoid/i,'#c47f6a',1],[/esophag|oesophag|pharyn/i,'#c57e74',1],
 [/parotid|submandibular (gland|duct)|sublingual gland/i,'#d6a98a',1],[/tongue|lingual/i,'#c2656b',.9],
 [/kidney|renal (cortex|medulla|pyramid|column|papilla)/i,'#8a3a2e',1],[/ureter|urinary bladder|trigone of bladder|urethra/i,'#d2a089',1],[/suprarenal|adrenal/i,'#c98e34',1],
 [/thyroid gland|parathyroid/i,'#8c3c33',1],[/thymus/i,'#d9b6a0',1,0,'vl'],[/pituitar|hypophys|pineal/i,'#c99a8a',1,0,'vn'],
 [/lung|lobe of (left|right) lung|pulmon/i,'#c98a8a',1],[/trache|bronch|laryn/i,'#d8cfc0',.9],
 [/leaflet|chordae|\bvalve$/i,'#e3cdb8',1,0,'c'],
 [/^(?!.*\b(artery|arteries|veins?|branch|branches)\b).*(atrium|ventricle|heart|myocard|auricle of|papillary muscle|interventricular septum)/i,'#8d2e29',1,0,'c'],
 [LCR,'#8fb4c9',1,0,'n'],[/^Choroid plexus/i,'#b8605a',1,0,'n'],[/^(Tentorium cerebelli|Falx cerebri|Spinal dura|Dura mater)$/i,'#d9cbb8',1,0,'n'],
 [/peduncle|\btract$|hippocampal commissure/i,'#e6dacb',1,0,'n'],[/^(Anterior|Posterior) horn of spinal cord/i,'#cfa49b',.8,0,'n'],
 [/cerebell|vermis|flocculus|^(Declive|Culmen)$|(semilunar|quadrangular|gracile|biventral|central) lobule/i,'#c79f96',1,0,'n'],[/gyr(us|i)\b|sulc(us|i)\b|lobule|cuneus|operculum|(temporal|occipital|frontal) pole|planum (temporale|polare)|^Temporal plane|^Lat_Fis|lobe of cerebrum|cerebral cortex|cerebrum|frontal lobe|parietal lobe|temporal lobe|occipital lobe|insula|cortex/i,'#d6b4ab',1,0,'n'],
 [/thalamus|nucleus|nuclei|caudate|putamen|globus|claustrum|amygdal|hippocamp/i,'#cfa49b',.8,0,'n'],[/spinal cord|medulla oblongata|pons|midbrain|brainstem|corpus callosum|white matter|tract/i,'#e6dacb',1,0,'n'],
 [/testis|epididym/i,'#d9b9a6',1],[/ovary/i,'#d8b49e',1],[/^(?!.*\b(artery|vein)$).*(uterus|uterine)/i,'#c78a85',1],[/prostat/i,'#c58f78',1],[/penis|corpus cavernosum|corpus spongiosum|glans/i,'#c88d80',1]
 ,[/\bvein|venous|vena|sinus\b/i,'#3f62ad',1,1,'V'],[/artery|arterial|aorta|trunk$/i,'#c53a2f',1,1,'V']];
const hexRGB=h=>[parseInt(h.slice(1,3),16),parseInt(h.slice(3,5),16),parseInt(h.slice(5,7),16)];
const ART_TINT=[[/Nucleus pulposus/i,'#e6cf8e',1],[/fat pad/i,'#e8c77e',1],[/^Pubic symphysis$/i,'#d6e3ee',.8],[/Intervertebral disc|Interpubic disc|^(?!.*ligament).*menisc(us|i)\b|labrum|Articular disc|symphysis|cartilage/i,'#4f9fd0',1],[/capsul|Synovial|Frenula/i,'#a9bfd6',.9],[/membrane|Oblique cord/i,'#b9c8d6',.8],[/ligament|retinacul|cord|tendon/i,'#c3d0de',1]];
const LIGRX=/ligament|membrane|cord\b|capsul|frenula|retinacul/i;const fiberOK=m=>BS(m.userData.sys)==='articular'&&LIGRX.test(m.userData.c.en);
const FIBRO=/^(Common tendinous ring|(Superior|Inferior) tarsus|Trochlea of superior oblique muscle|Tendinous arch of levator ani|Tendinous intersection of rectus abdominis|Quadriceps tendon|Calcaneal tendon|Epicranial aponeurosis|Iliotibial tract|Inguinal ligament|Linea alba|Palmar aponeurosis|Plantar aponeurosis|Posterior layer of thoracolumbar fascia|Intermediate tendon of digastric muscle|Tendon of .+|Superficial transverse meta(carp|tars)al ligament|.*retinaculum( of .+)?|.+ \(unidentified\))$/i;/* v172: piezas fibrosas que el catálogo guarda en el sistema muscular */ /* v173: la tróclea del oblicuo superior es fibrocartílago: el mismo color que los discos y meniscos, en la superficie y en el corte */
const FIBROC=/^Trochlea of superior oblique muscle$/;
/* B3.5c: retináculos extensores del tobillo en azul grisáceo de tejido fibroso (con el tinte marfil de FIBRO se confundían con el hueso
   y se veían como placas blancas; el estilo atlas les dibuja las fibras encima) */
const FIBRO_RET=/^(Superior|Inferior) extensor retinaculum of ankle$/;
function tintFor(c){if(!c||c.sys==='importado'||c.sys==='insercion')return null;if(BS(c.sys)==='muscular'&&FIBROC.test(c.en))return [...hexRGB('#4f9fd0'),255];if(BS(c.sys)==='muscular'&&FIBRO_RET.test(c.en))return [...hexRGB('#7fa3c4'),255];if(BS(c.sys)==='muscular'&&FIBRO.test(c.en))return [207,196,178,255];
  if(BS(c.sys)==='articular'){for(const [re,col,w] of ART_TINT)if(re.test(c.en)){const [r,g,b]=hexRGB(col);return [r,g,b,Math.round(w*255)];}}
  if(BS(c.sys)==='muscular'&&!/tendon/i.test(c.en)){// cada músculo con un matiz levemente distinto, como en el cadáver fresco
    let h=0;for(const ch of c.en)h=(h*31+ch.charCodeAt(0))|0;const f=0.88+((h>>>3)%100)/100*0.2,b=hexRGB(SYS.muscular.c);return [b[0]*f,b[1]*f*(0.97+((h>>>9)%7)/100),b[2]*f,255];}
  const D=TDOM[BS(c.sys)]||'';for(const [re,col,w,fo,d] of TINT)if((!fo||isFemLayer(c.sys))&&[...(d||'v')].some(x=>D.includes(x))&&re.test(c.en)){const [r,g,b]=hexRGB(col);return [r,g,b,Math.round(w*255)];}
  return null;}
function applyTint(m){const g=m.geometry,t=g.attributes.vtint;if(!t)return;const v=tintFor(m.userData.c);if(!v)return;const a=t.array,n=a.length/4;
  for(let i=0;i<n;i++){a[i*4]=v[0];a[i*4+1]=v[1];a[i*4+2]=v[2];a[i*4+3]=v[3];}t.needsUpdate=true;}
