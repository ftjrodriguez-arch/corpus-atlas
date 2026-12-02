/* ───────── Posturas en la GPU (kp) ─────────
   Mientras un movimiento avanza, la CPU no deforma los vértices en cada fotograma. De cada movimiento que depende de un
   parámetro (fase de la marcha o de la sentadilla, ángulo del rango articular…) se calculan unas pocas posturas clave con el
   deform de siempre, en su modo completo, y el sombreador interpola entre dos de ellas.
   · Cada pieza lleva una matriz «portadora»: el producto de los giros de las articulaciones de las que cuelga (las mismas
     operaciones de poseOps). Se calcula exacta en cada fotograma. Un hueso coincide con su portadora: no se interpola nunca.
   · De cada clave se guarda la posición de cada vértice en el sistema de su portadora (16 bits) y la normal (octaedro, 16 bits):
     8 bytes por vértice y clave. Si una pieza no cambia entre dos claves, comparten el búfer.
   · El sombreador (trozos comunes de three.js, cambiados al arrancar, sin tocar lib/) hace transformed = mix(kpA, kpB, kpT).
     Una pieza sin esos atributos recibe (0,0,0,1) y sigue como siempre: no hay variantes de programa nuevas.
   · Al parar, se calcula la postura exacta en la CPU, como antes. Quien lea posiciones en la CPU llama antes a kpSync().
   · ?cpu lo desactiva; con ?qa, window.__kp. Si algo falla, se desactiva solo (KP.ok=false) y todo sigue con el método anterior.
   Punto de enganche para un paso posterior (contracción, capas): el final del trozo begin_vertex, donde «transformed» ya es
   la posición interpolada en el sistema de la portadora. */
const KP={ok:true,on:true,T:{value:0},BI:{value:new THREE.Matrix4()},trk:null,show:null,busy:false,bad:false,hold:false,dirty:new Set(),E:null,idle:0,lastB:0,costB:0,
  tol:0.0006,minKeys:4,stats:{keys:0,builds:0,ms:0,drops:0,shown:0,clamp:0,fail:''},maxBytes:0};
try{const q=new URLSearchParams(location.search);if(q.has('cpu'))KP.on=false;if(q.has('qa'))window.__kp=KP;}catch(e){}
const KP_PARS='#define KP_ON\nattribute vec4 kpA;\nattribute vec4 kpB;\nuniform float kpT;\nuniform mat4 kpBI;\nvec3 kpOct(float w){float a=floor(w/256.0);vec2 e=vec2(a+128.0,w-a*256.0)/127.5-1.0;vec3 v=vec3(e,1.0-abs(e.x)-abs(e.y));float t=max(-v.z,0.0);v.x+=v.x>=0.0?-t:t;v.y+=v.y>=0.0?-t:t;return normalize(v);}\nvec3 kpNrm(){return normalize(mix(kpOct(kpA.w),kpOct(kpB.w),kpT));}\n';
(function(){try{const C=THREE.ShaderChunk,P=THREE.Material.prototype,base=P.onBeforeCompile;
  if(!C||!C.begin_vertex||!C.beginnormal_vertex||C.morphtarget_pars_vertex==null||!/vec3 transformed/.test(C.begin_vertex))throw new Error('trozos');
  C.morphtarget_pars_vertex=KP_PARS+C.morphtarget_pars_vertex;
  C.begin_vertex+='\n#ifdef KP_ON\nif(kpA.w!=1.0){transformed=mix(kpA.xyz,kpB.xyz,kpT);}\n#endif\n';
  C.beginnormal_vertex+='\n#ifdef KP_ON\nif(kpA.w!=1.0){objectNormal=kpNrm();}\n#endif\n';
  /* todos los materiales (también los internos de las sombras) reciben los dos uniformes compartidos */
  Object.defineProperty(P,'onBeforeCompile',{configurable:true,get(){const f=this.__obc||base,me=this,w=function(sh,r){try{if(sh&&sh.uniforms){sh.uniforms.kpT=KP.T;sh.uniforms.kpBI=KP.BI;}}catch(e){}return f.call(me,sh,r);};w.toString=()=>f.toString();return w;},set(f){this.__obc=f;}});
}catch(e){KP.ok=false;KP.stats.fail='instalar: '+e.message;}})();
const kpOids=new WeakMap();let kpOidN=0;function kpOid(o){if(!o||typeof o!=='object')return String(o);let k=kpOids.get(o);if(!k)kpOids.set(o,k=++kpOidN);return k;}
/* movimiento en curso: firma (si cambia, las claves no valen), parámetro y la función que da la postura de cualquier valor */
function kpCtx(){if(currentTab!=='mov'||contraction||clipArr.length||(typeof CT!=='undefined'&&CT.on)||(typeof PHY!=='undefined'&&PHY.on))return null;
  if(gait.on)return {id:'g|'+gait.pat,s:gait.p,lo:0,hi:100,cyc:true,at:s=>gxPose(false,((s%100)+100)%100)};
  if(SQ.on)return {id:'s|'+SQ.depth+JSON.stringify(sqProf()),s:SQ.p,lo:0,hi:100,cyc:true,at:s=>gxPose(true,((s%100)+100)%100)};
  if(!curM||!(curM.max>0))return null;
  return {id:'r|'+kpOid(curJ)+'|'+kpOid(curM)+'|'+romSide,s:angle,lo:0,hi:curM.max,cyc:false,at:s=>{const a0=angle;angle=s;try{return Object.entries(comps(s)).map(([k,cm])=>({k,jn:jname(k),q:qOf(jname(k),cm)}));}finally{angle=a0;}}};}
function kpGlobalSig(){let h=7,n=0;for(const m of meshes)if(visibleDeep(m)){n++;h=(Math.imul(h,31)+m.id)|0;}return BODY+'|'+GEOV+'|'+BONEV+'|'+meshes.length+'|'+n+'|'+h;}
function kpSort(A){for(const a of A)if(a.k==='tmj')tmjSide(a);return A.sort((a,b)=>(DEPTH[b.k.split('_')[0]]||0)-(DEPTH[a.k.split('_')[0]]||0));}
/* las operaciones de la postura, con el tobillo repartido como en deform */
function kpOps(active){const E=[];for(const o of poseOps(active)){if(/^ankle_/.test(o.jn)){const sp=ankleSplit(o);for(const x of [sp.md,sp.sw,sp.tw])if(x.ang>1e-6||x===sp.tw)E.push(x);}else E.push(o);}return E;}
const _kq=new THREE.Quaternion(),_kv=new V3(),_km=new THREE.Matrix4();
/* matriz portadora de un conjunto de articulaciones (en el orden de deform: de distal a proximal) */
function kpCar(E,set,cache){const k=set.k;let M=cache.get(k);if(M)return M;M=new THREE.Matrix4();if(set.size)for(const o of E){if(!set.has(o.jn))continue;_kq.setFromAxisAngle(o.ax,o.ang);_kv.copy(o.p).applyQuaternion(_kq).negate().add(o.p);if(o.tr)_kv.add(o.tr);_km.makeRotationFromQuaternion(_kq).setPosition(_kv);M.premultiply(_km);}cache.set(k,M);return M;}
function kpSet(names){const s=new Set(names);s.k=[...s].sort().join(',');return s;}
/* portadoras posibles: las cadenas de articulaciones con peso 1 de las piezas que ya tienen pesos (los huesos, sobre todo) */
function kpCands(){const o=new Map(),add=n=>{const s=kpSet(n);if(!o.has(s.k))o.set(s.k,s);};add([]);
  for(const m of meshes){const W=m.userData.W;if(!W)continue;const n=[];for(const j in W){const w=W[j];if(w&&w.length&&w[0]>0.999&&w[w.length-1]>0.999&&w[w.length>>1]>0.999)n.push(j);}if(!n.length)continue;add(n);const f=n.filter(j=>!/^(subt|mdt)_/.test(j));if(f.length!==n.length)add(f);}
  return [...o.values()];}
function kpSamp(m,ns){const P=m.geometry.attributes.position.array,n=P.length/3,o=new Float32Array(ns*3);for(let k=0;k<ns;k++){const i=Math.floor(k*n/ns)*3;o[k*3]=P[i];o[k*3+1]=P[i+1];o[k*3+2]=P[i+2];}return o;}
function kpRestSamp(m,ns){const P=m.userData.rest||m.geometry.attributes.position.array,n=P.length/3,o=new Float32Array(ns*3);for(let k=0;k<ns;k++){const i=Math.floor(k*n/ns)*3;o[k*3]=P[i];o[k*3+1]=P[i+1];o[k*3+2]=P[i+2];}return o;}
/* elige la portadora que deja más quieta la pieza entre las posturas observadas */
function kpAssign(T,m){const ns=Math.min(12,m.geometry.attributes.position.count),obs=T.obs.map(o=>({E:o.E,c:o.c,p:o.pos.get(m)||kpRestSamp(m,ns)}));
  let best=null,bd=Infinity;const L=new Float64Array(ns*3);
  for(const c of T.cands){let d=0;for(let q=0;q<obs.length&&d<bd;q++){const I=_km.copy(kpCar(obs[q].E,c,obs[q].c)).invert().elements,p=obs[q].p;
      for(let k=0;k<ns*3;k+=3){const x=p[k],y=p[k+1],z=p[k+2],lx=I[0]*x+I[4]*y+I[8]*z+I[12],ly=I[1]*x+I[5]*y+I[9]*z+I[13],lz=I[2]*x+I[6]*y+I[10]*z+I[14];
        if(q===0){L[k]=lx;L[k+1]=ly;L[k+2]=lz;}else{const e=Math.abs(lx-L[k])+Math.abs(ly-L[k+1])+Math.abs(lz-L[k+2]);if(e>d)d=e;}}}
    if(d<bd-1e-7||(d<bd+1e-7&&best&&c.size<best.size)){bd=d;best=c;}}
  return best||T.cands[0];}
function kpEntry(T,m){let e=T.em.get(m);if(e)return e;const u=m.userData,s=restSph(m),c=s.center,h=s.radius+0.15,q=h/32767,n=m.geometry.attributes.position.count;
  e={m,set:kpAssign(T,m),cx:c.x,cy:c.y,cz:c.z,q,n,ns:Math.max(12,Math.min(n,Math.ceil(n/8))),rest:null,restS:null,auto:m.matrixAutoUpdate,cull:m.frustumCulled,geo:m.geometry};
  T.em.set(m,e);T.es.push(e);return e;}
/* cuantiza la postura que hay ahora en la CPU al sistema de la portadora. I: inversa de la portadora */
function kpQuant(e,P,N,I,out){const n=e.n,cx=e.cx,cy=e.cy,cz=e.cz,iq=1/e.q,i0=I[0],i1=I[1],i2=I[2],i4=I[4],i5=I[5],i6=I[6],i8=I[8],i9=I[9],i10=I[10],i12=I[12],i13=I[13],i14=I[14];let cl=0;
  for(let i=0,j=0,k=0;i<n;i++,j+=3,k+=4){const x=P[j],y=P[j+1],z=P[j+2];let a=Math.round((i0*x+i4*y+i8*z+i12-cx)*iq),b=Math.round((i1*x+i5*y+i9*z+i13-cy)*iq),c=Math.round((i2*x+i6*y+i10*z+i14-cz)*iq);
    if(a>32767||a<-32767||b>32767||b<-32767||c>32767||c<-32767){cl++;a=a>32767?32767:a<-32767?-32767:a;b=b>32767?32767:b<-32767?-32767:b;c=c>32767?32767:c<-32767?-32767:c;}
    out[k]=a;out[k+1]=b;out[k+2]=c;
    const nx=N[j],ny=N[j+1],nz=N[j+2];let ox=i0*nx+i4*ny+i8*nz,oy=i1*nx+i5*ny+i9*nz,oz=i2*nx+i6*ny+i10*nz;const l=Math.abs(ox)+Math.abs(oy)+Math.abs(oz)||1;ox/=l;oy/=l;
    if(oz<0){const t=ox;ox=(1-Math.abs(oy))*(t<0?-1:1);oy=(1-Math.abs(t))*(oy<0?-1:1);}
    let w=(Math.round((ox+1)*127.5)-128)*256+Math.round((oy+1)*127.5);if(w===1)w=2;out[k+3]=w;}
  return cl;}
function kpSampQ(e,P,I){const ns=e.ns,n=e.n,o=new Int16Array(ns*3),cx=e.cx,cy=e.cy,cz=e.cz,iq=1/e.q;for(let k=0;k<ns;k++){const j=Math.floor(k*n/ns)*3,x=P[j],y=P[j+1],z=P[j+2];
    o[k*3]=Math.max(-32767,Math.min(32767,Math.round((I[0]*x+I[4]*y+I[8]*z+I[12]-cx)*iq)));o[k*3+1]=Math.max(-32767,Math.min(32767,Math.round((I[1]*x+I[5]*y+I[9]*z+I[13]-cy)*iq)));o[k*3+2]=Math.max(-32767,Math.min(32767,Math.round((I[2]*x+I[6]*y+I[10]*z+I[14]-cz)*iq)));}return o;}
function kpSame(a,b){if(!a||!b||a.length!==b.length)return false;for(let i=0;i<a.length;i++){const d=a[i]-b[i];if(d>1||d<-1)return false;}return true;}
function kpAttr(T,arr){const a=new THREE.BufferAttribute(arr,4);a.onUpload(function(){this.array=null;});T.attrs.push(a);T.bytes+=arr.byteLength;return a;}
const KP_I=new THREE.Matrix4();
function kpRest(T,e){if(e.rest)return e.rest;const u=e.m.userData,P=u.rest||e.geo.attributes.position.array,N=u.restN||e.geo.attributes.normal.array,out=new Int16Array(e.n*4);kpQuant(e,P,N,KP_I.elements,out);e.restS=kpSampQ(e,P,KP_I.elements);return e.rest=kpAttr(T,out);}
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
/* guarda una clave: la postura que deform acaba de dejar en la CPU */
function kpCapture(T,key,E){const cache=new Map();key.at=new Map();key.sm=new Map();
  {const nu=[];for(const m of deformed)if(!T.em.has(m))nu.push(m);if(nu.length){/* la postura de ahora también cuenta para elegir su portadora */const o={E,c:cache,pos:new Map()};for(const m of nu)o.pos.set(m,kpSamp(m,Math.min(12,m.geometry.attributes.position.count)));T.obs.push(o);for(const m of nu)kpEntry(T,m);}}
  const ki=T.keys.indexOf(key),nb=[T.keys[ki-1],T.keys[ki+1]];if(T.cyc){if(!nb[0])nb[0]=T.keys[T.keys.length-1];if(!nb[1])nb[1]=T.keys[0];}
  for(const e of T.es){const m=e.m;if(!deformed.has(m)){key.at.set(e,kpRest(T,e));key.sm.set(e,e.restS);continue;}
    const g=m.geometry.attributes,P=g.position.array,I=_km.copy(kpCar(E,e.set,cache)).invert().elements,sm=kpSampQ(e,P,I);let hit=null;
    for(const o of nb)if(o&&o!==key&&o.sm&&kpSame(o.sm.get(e),sm)){hit=o;break;}
    if(!hit&&e.restS&&kpSame(e.restS,sm)&&e.rest)hit={at:{get:()=>e.rest},sm:{get:()=>e.restS}};
    if(hit){key.at.set(e,hit.at.get(e));key.sm.set(e,hit.sm.get(e));continue;}
    const out=new Int16Array(e.n*4);KP.stats.clamp+=kpQuant(e,P,g.normal.array,I,out);key.at.set(e,kpAttr(T,out));key.sm.set(e,sm);}
  /* las piezas nuevas no estaban deformadas en las claves anteriores: allí valen su forma de reposo */
  for(const k of T.keys)if(k!==key&&k.at)for(const e of T.es)if(!k.at.has(e)){k.at.set(e,kpRest(T,e));k.sm.set(e,e.restS);}}
/* error (m) de interpolar entre a y b en la postura de la clave m: máximo sobre las muestras */
function kpErr(T,a,b,m,t){let mx=0;for(const e of T.es){const A=a.sm.get(e),B=b.sm.get(e),M=m.sm.get(e);if(!A||!B||!M||(A===B&&B===M))continue;const q=e.q;for(let i=0;i<M.length;i+=3){const dx=(A[i]+(B[i]-A[i])*t-M[i])*q,dy=(A[i+1]+(B[i+1]-A[i+1])*t-M[i+1])*q,dz=(A[i+2]+(B[i+2]-A[i+2])*t-M[i+2])*q,d=dx*dx+dy*dy+dz*dz;if(d>mx)mx=d;}}return Math.sqrt(mx);}
function kpNew(cx,gs){const T={id:cx.id,gs,cx,lo:cx.lo,hi:cx.hi,cyc:cx.cyc,keys:[],es:[],em:new Map(),attrs:[],bytes:0,obs:[],cands:null,q:[],done:false,step:0,ls:null,lt:0,iv:null,rev:0,born:performance.now(),err:0};
  const R=cx.hi-cx.lo;T.probe=cx.cyc?[cx.lo+R*0.37,cx.lo+R*0.71]:[cx.hi,cx.lo+R*0.5];T.first=cx.cyc?[0,0.5,0.25,0.75].map(f=>cx.lo+R*f):[cx.lo,cx.hi,cx.lo+R*0.5];return T;}
function kpInsert(T,s){const key={s,on:!KP.show,at:null,sm:null};let i=0;while(i<T.keys.length&&T.keys[i].s<s)i++;T.keys.splice(i,0,key);return key;}
/* un paso de cálculo: una postura de sondeo, una clave inicial o la mitad del intervalo con más error */
function kpBuild(T){const t0=performance.now();
  try{if(T.probe.length){const s=T.probe.shift();kpPoseCPU(T,s,(A,E)=>{const pos=new Map();for(const m of deformed)pos.set(m,kpSamp(m,Math.min(12,m.geometry.attributes.position.count)));T.obs.push({E,c:new Map(),pos});});}
    else{let s,iv=null;if(T.first.length)s=T.first.shift();else{T.q.sort((a,b)=>a.est===b.est?0:b.est-a.est);iv=T.q.shift();if(!iv||T.bytes>=KP.maxBytes){T.done=true;T.q.length=0;return;}s=(iv.a+iv.b)/2;}
      const key=kpInsert(T,s);
      kpPoseCPU(T,s,(A,E)=>{if(!T.cands)T.cands=kpCands();kpCapture(T,key,E);});
      KP.stats.keys++;T.rev++;
      if(iv){const ka=T.keys.find(k=>k.s===iv.a)||T.keys[T.keys.length-1],kb=T.keys.find(k=>k.s===iv.b||(T.cyc&&k.s===iv.b-(T.hi-T.lo)))||T.keys[0],err=kpErr(T,ka,kb,key,0.5);iv.err=err;T.err=Math.max(err,T.q.reduce((x,y)=>Math.max(x,y.est===Infinity?0:y.est),0));
        if(err/4>KP.tol&&(iv.b-iv.a)/2>(T.hi-T.lo)/96){T.q.push({a:iv.a,b:s,est:err/4},{a:s,b:iv.b,est:err/4});}}
      else if(!T.first.length){const K=T.keys;for(let i=0;i+1<K.length;i++)T.q.push({a:K[i].s,b:K[i+1].s,est:Infinity});if(T.cyc)T.q.push({a:K[K.length-1].s,b:K[0].s+(T.hi-T.lo),est:Infinity});}
      if(!T.first.length&&!T.q.length)T.done=true;}
  }catch(e){KP.ok=false;KP.stats.fail='clave: '+(e&&e.message);console.warn('kp',e);try{kpDrop();}catch(_){}}
  T.step++;KP.stats.builds++;KP.costB=performance.now()-t0;KP.stats.ms+=KP.costB;KP.lastB=performance.now();}
/* libera los búferes de una pista: se cuelgan de una geometría registrada en el dibujo y se desecha */
let KP_BIN=null;
function kpFree(attrs){if(!attrs.length)return;try{if(!KP_BIN){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(9),3));KP_BIN=new THREE.Mesh(g,new THREE.MeshBasicMaterial({colorWrite:false,depthWrite:false,depthTest:false}));KP_BIN.frustumCulled=false;KP_BIN.raycast=()=>{};KP_BIN.userData.kpBin=true;scene.add(KP_BIN);
    KP_BIN.onBeforeRender=function(){this.reg=this.geometry;};}
    KP_BIN.pend=(KP_BIN.pend||[]).concat(attrs);DRAW.force=true;}catch(e){}}
function kpFreeTick(){const B=KP_BIN;if(!B||!B.pend||!B.pend.length)return;if(B.reg!==B.geometry){DRAW.force=true;return;}/* ya se ha dibujado al menos una vez: la geometría está registrada y, al desecharla, three.js borra sus búferes */
  const g=B.geometry;for(let i=0;i<B.pend.length;i++)g.setAttribute('k'+i,B.pend[i]);B.pend=[];g.dispose();const n=new THREE.BufferGeometry();n.setAttribute('position',new THREE.BufferAttribute(new Float32Array(9),3));B.geometry=n;}
function kpDrop(){const T=KP.trk;if(!T)return;kpHide();KP.trk=null;KP.stats.drops++;kpFree(T.attrs);T.attrs=[];T.keys=[];T.es=[];T.em=new Map();}
function kpPrepOK(A){try{if(!gxCan()||GXH||SHP)return false;const cy=gxCyc();return gxTags(A).every(t=>gxReady(t,cy));}catch(e){return false;}}
function kpBudget(){if(KP.maxBytes)return KP.maxBytes;const ph=typeof isPhone==='function'&&isPhone(),dm=navigator.deviceMemory||4;return KP.maxBytes=(ph?(dm>=6?72:dm>=4?56:36):160)*1048576;}
/* claves activas que rodean a s y la fracción entre ellas */
function kpSpan(T,s){const K=T.keys,R=T.hi-T.lo;let a=null,b=null;for(const k of K){if(!k.on||!k.at)continue;if(k.s<=s)a=k;else if(!b)b=k;}
  if(T.cyc){let f=null,l=null;for(const k of K)if(k.on&&k.at){f=f||k;l=k;}if(!f||f===l)return null;if(!a){a=l;return {a,b,t:(s+R-a.s)/(b.s+R-a.s)};}if(!b){b=f;return {a,b,t:(s-a.s)/(b.s+R-a.s)};}}
  if(!a||!b){if(a&&!b&&Math.abs(a.s-s)<1e-9){b=a;return {a,b,t:0};}return null;}
  return {a,b,t:(s-a.s)/(b.s-a.s)};}
function kpActivate(T,s){for(const k of T.keys){if(k.on||!k.at)continue;if(!KP.show){k.on=true;continue;}const sp=kpSpan(T,s);if(!sp){k.on=true;continue;}const R=T.hi-T.lo;let lo=sp.a.s,hi=sp.b.s,x=k.s;if(T.cyc&&hi<=lo){if(s<lo){lo-=R;}else hi+=R;if(x<lo)x+=R;else if(x>hi)x-=R;}if(!(x>lo&&x<hi))k.on=true;}}
function kpCount(T){let n=0;for(const k of T.keys)if(k.on&&k.at)n++;return n;}
/* ¿se puede dibujar esta postura con las claves? Si se puede, la coloca y devuelve true (applyPose no llama a deform) */
function kpPose(active){if(!KP.ok||!KP.on||KP.hold||KP.busy)return false;let cx=null;try{cx=kpCtx();}catch(e){}
  if(!cx||!active.length){if(KP.trk&&!cx)KP.trk.lt=0;return false;}
  const gs=kpGlobalSig(),now=performance.now();let T=KP.trk;if(T&&(T.id!==cx.id||T.gs!==gs)){kpDrop();T=null;}if(!T){T=KP.trk=kpNew(cx,gs);kpBudget();}T.cx=cx;T.live=now;
  const mv=T.ls!=null&&cx.s!==T.ls&&now-T.lt<2000;if(cx.s!==T.ls){T.ls=cx.s;T.lt=now;}
  if(!mv||!kpPrepOK(active))return false;
  try{kpActivate(T,cx.s);if(kpCount(T)<(T.cyc?KP.minKeys:2))return false;const sp=kpSpan(T,cx.s);if(!sp)return false;kpDraw(T,sp,active);}catch(e){KP.ok=false;KP.stats.fail='dibujo: '+(e&&e.message);console.warn('kp',e);try{kpHide();}catch(_){}return false;}
  clearTimeout(KP.idle);KP.idle=setTimeout(kpIdle,220);return true;}
function kpIdle(){if(!KP.show)return;try{applyPose();}catch(e){}if(KP.show){/* no se pudo colocar (por ejemplo, otra actividad): se vuelve al dibujo normal con la postura que toque */kpSync();}}
function kpDraw(T,sp,active){const E=KP.E=kpOps(active),cache=new Map(),first=KP.show!==T;
  if(first){if(KP.show)kpHide();KP.show=T;T.iv=null;KP.stats.shown++;for(const e of T.es){const m=e.m;e.auto=m.matrixAutoUpdate;e.cull=m.frustumCulled;m.matrixAutoUpdate=false;m.frustumCulled=false;m.userData.kpS=true;}}
  const ivk=kpOid(sp.a)+'|'+kpOid(sp.b)+'|'+T.es.length;
  if(T.iv!==ivk){T.iv=ivk;for(const e of T.es){const g=e.geo,a=sp.a.at.get(e)||kpRest(T,e),b=sp.b.at.get(e)||kpRest(T,e);if(g.attributes.kpA!==a)g.setAttribute('kpA',a);if(g.attributes.kpB!==b)g.setAttribute('kpB',b);const m=e.m;if(!m.userData.kpS){e.auto=m.matrixAutoUpdate;e.cull=m.frustumCulled;m.matrixAutoUpdate=false;m.frustumCulled=false;m.userData.kpS=true;}}}
  KP.T.value=sp.t;
  for(const e of T.es){const C=kpCar(E,e.set,cache).elements,m=e.m,M=m.matrix.elements,q=e.q,p=m.position;
    M[0]=C[0]*q;M[1]=C[1]*q;M[2]=C[2]*q;M[3]=0;M[4]=C[4]*q;M[5]=C[5]*q;M[6]=C[6]*q;M[7]=0;M[8]=C[8]*q;M[9]=C[9]*q;M[10]=C[10]*q;M[11]=0;
    M[12]=C[0]*e.cx+C[4]*e.cy+C[8]*e.cz+C[12]+p.x;M[13]=C[1]*e.cx+C[5]*e.cy+C[9]*e.cz+C[13]+p.y;M[14]=C[2]*e.cx+C[6]*e.cy+C[10]*e.cz+C[14]+p.z;M[15]=1;m.matrixWorldNeedsUpdate=true;}
  KP.cache=cache;MUS_LAST=active;clearTimeout(MUS_T);DRAW.force=true;}
function kpBI(){if(!KP.show)return;body.updateMatrixWorld(true);KP.BI.value.copy(body.matrixWorld).invert();}
/* vuelve al dibujo normal. La postura de la CPU ya no vale: quien llama debe ejecutar deform después (o usar kpSync) */
function kpHide(){const T=KP.show;if(!T)return;KP.show=null;clearTimeout(KP.idle);for(const e of T.es){const m=e.m,g=e.geo;if(g.attributes.kpA)g.deleteAttribute('kpA');if(g.attributes.kpB)g.deleteAttribute('kpB');m.matrixAutoUpdate=e.auto;m.frustumCulled=e.cull;m.userData.kpS=false;m.updateMatrix();m.matrixWorldNeedsUpdate=true;KP.dirty.add(m);}
  T.iv=null;KP.bad=true;for(const k of T.keys)if(k.at)k.on=true;}
/* al final de cada deform normal: lo que hay en la CPU vuelve a ser lo que se ve */
function kpFlush(){for(const m of KP.dirty){const g=m.geometry.attributes;if(g.position)g.position.needsUpdate=true;if(g.normal)g.normal.needsUpdate=true;}KP.dirty.clear();KP.bad=false;}
/* para quien necesita las posiciones exactas en la CPU (toque, medidas): coloca la postura actual con el cálculo de siempre */
function kpSync(){if(!KP.show&&!KP.bad)return;KP.hold=true;try{kpHide();if(typeof CT!=='undefined'&&CT.on&&currentTab==='mov')deform(MUS_LAST||[]);else applyPose();if(KP.bad)deform(MUS_LAST||[]);}catch(e){}finally{KP.hold=false;}}
/* posición en el mundo de un punto guardado en coordenadas de la pieza (etiquetas y chinchetas) */
function kpL2W(m,v){return m.userData.kpS&&m.parent?m.parent.localToWorld(v):m.localToWorld(v);}
/* punto más bajo de los huesos de los pies con la postura dibujada (para el suelo de la marcha) */
function kpLow(){const T=KP.show;if(!T||!KP.E)return null;const ms=gaitFootMs(),B=body.matrixWorld,W=new THREE.Matrix4();let mn=1e9,mz=0,side=0;body.updateMatrixWorld(true);
  for(const m of ms){const e=T.em.get(m),a=m.userData.rest||m.geometry.attributes.position.array;if(e)W.multiplyMatrices(B,kpCar(KP.E,e.set,KP.cache));else W.copy(B);const M=W.elements;
    for(let k=0;k<a.length;k+=18){const x=a[k],y=a[k+1],z=a[k+2],wy=M[1]*x+M[5]*y+M[9]*z+M[13];if(wy<mn){mn=wy;mz=M[2]*x+M[6]*y+M[10]*z+M[14];side=M[0]*x+M[4]*y+M[8]*z+M[12];}}}
  return {mn,mz,side};}
/* en cada fotograma: un paso de cálculo si toca */
function kpTick(now){kpFreeTick();const T=KP.trk;if(!T||!KP.ok||!KP.on)return;if(now-T.live>3000){if(!KP.show&&now-T.live>20000)kpDrop();return;}
  if(T.done||KP.busy)return;if(now-T.born<250||now-KP.lastB<Math.max(20,Math.min(400,KP.costB*0.6)))return;
  let A=null;try{A=kpSort(T.cx.at(T.ls==null?T.lo:T.ls));}catch(e){return;}if(!kpPrepOK(A)||kpGlobalSig()!==T.gs)return;
  kpBuild(T);}
