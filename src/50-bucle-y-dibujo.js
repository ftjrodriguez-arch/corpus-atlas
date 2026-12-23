/* ───────── Accidentes óseos ───────── */
const lmGroup=new THREE.Group();scene.add(lmGroup);
function clearLm(){lmGroup.clear();removeLabels('lm');}
function showLm(list,focus){clearLm();if(SYS.muscular.on)setXray(true);for(const l of list){const v=new V3(...l[2]);
  const s=new THREE.Mesh(new THREE.SphereGeometry(0.0045,14,10),new THREE.MeshBasicMaterial({color:0xffd34d,depthTest:false,transparent:true}));s.position.copy(v);s.renderOrder=32;lmGroup.add(s);
  const L=addLabel(lmT(l),()=>v,'','lm');L.on=true;L.pos=v;}
  if(focus&&list.length===1) focusOn(new V3(...list[0][2]),0.35);}

/* ───────── Bucle ───────── */
function resize(){const r=stage.getBoundingClientRect();renderer.setSize(r.width,r.height,false);camera.aspect=r.width/Math.max(1,r.height);camera.updateProjectionMatrix();if(typeof viewOffset==='function')viewOffset();}
new ResizeObserver(resize).observe(stage);
const mq=window.matchMedia('(prefers-color-scheme: dark)');mq.addEventListener&&mq.addEventListener('change',()=>setTimeout(()=>{planeColors();for(const k in MAT)delete MAT[k];meshes.forEach(m=>setState(m,m.userData.state));applySystems();},30));
let last=performance.now();
/* Resolución adaptable. En movimiento: si el equipo no llega a ~28 cuadros por segundo durante unos segundos se quita primero la oclusión
   ambiental y después se baja la resolución; si vuelve a ir sobrado, se recupera (antes se quedaba baja para siempre y el cuerpo se veía
   pixelado). Quieto: `nitTick` dibuja a la resolución completa de la pantalla (hasta ×3; en pantallas ×1, a ×2 y reducida, sin dientes de
   sierra), porque con dibujo bajo demanda ese fotograma cuesta una sola vez. `?dpr=N` la fija. */
var DPR_EMA=1/60,DPR_T=0,DPR_CUR=0;var NIT={q:false,mv:-1e9,ant:0,ref:0,r:[],n:0,upT:-1e9,no:0,fijo:0,fix:0,down:false};
try{NIT.fix=+(new URLSearchParams(location.search).get('dpr')||0);if(NIT.fix)renderer.setPixelRatio(NIT.fix);if(/[?&]qa\b/.test(location.search))window.__nit=NIT;}catch(e){}
addEventListener('pointerdown',()=>{NIT.down=true;},{capture:true,passive:true});for(const e of ['pointerup','pointercancel','blur'])addEventListener(e,()=>{NIT.down=false;},{capture:true,passive:true});
function nitMax(){const r=cvRect(performance.now()),d=window.devicePixelRatio||1,dm=navigator.deviceMemory||4,t=isPhone()?(dm<4?1.6e6:3.4e6):9e6;return Math.max(1,Math.min(Math.max(2,Math.min(3,d)),Math.sqrt(t/Math.max(1,r.width*r.height))));}
function nitMov(){return DPR_CUR||(DPR_CUR=Math.min(window.devicePixelRatio||1,lite?1.5:2));}
function nitPon(v){if(NIT.fix||Math.abs(renderer.getPixelRatio()-v)<0.02)return false;renderer.setPixelRatio(v);DRAW.force=true;return true;}
/* ¿se mueve algo de lo que se ve? */
function nitMueve(){try{return !!(AM.rec||spin||contraction||SHP||GXH||KPW||playing||gait.on&&gait.play||SQ.on&&SQ.play||(typeof CT!=='undefined'&&CT.on)||PHY.on||AM.on&&AM.play||fading.length||Object.keys(loadQueue.parts).length||camera.position.distanceToSquared(DRAW.p)>1e-10||orb.tgt.distanceToSquared(DRAW.g)>1e-10);}catch(_){return true;}}
function nitTick(now){if(NIT.fix)return;if(nitMueve()||NIT.down&&now-DRAW.inp<200){NIT.mv=now;if(NIT.q){NIT.q=false;nitPon(nitMov());}return;}
  if(!NIT.q&&now-NIT.mv>280){NIT.q=true;nitPon(Math.max(nitMov(),nitMax()));}}
function dprTick(raw){if(document.hidden||raw>0.5||NIT.q||NIT.fix)return;if(KP.trk&&!KP.trk.done&&performance.now()-KP.trk.live<1000)return;/* mientras se calculan las claves los fotogramas van más lentos a propósito: no es motivo para bajar la calidad */DPR_EMA+=(raw-DPR_EMA)*0.05;DPR_T+=raw;
  const now=performance.now(),cur=nitMov(),pon=v=>{DPR_CUR=v;nitPon(v);};
  /* la resolución solo se queda baja si de verdad ayuda: en cada cambio se compara el fotograma típico (mediana, no la alteran los tirones sueltos) de antes y de después. Al caminar suele mandar el cálculo de los músculos, no el dibujo: ahí bajarla no gana nada y solo se ve pixelado */
  NIT.r[NIT.n++%60]=raw;const med=()=>{const a=NIT.r.slice().sort((x,y)=>x-y);return a[a.length>>1]||raw;};
  if(NIT.ant){if(now-NIT.upT<3000)return;const a=NIT.ant,m=med();NIT.ant=0;DPR_T=0;if(a<cur){/* se subió */if(m>NIT.ref*1.1){NIT.no=now+120000;pon(a);}}else if(m>NIT.ref*.92){/* se bajó y no sirvió */NIT.fijo=now+120000;pon(a);}return;}
  const prueba=v=>{NIT.ref=med();NIT.r=[];NIT.n=0;NIT.ant=cur;NIT.upT=now;DPR_T=0;pon(v);};
  if(DPR_T>=2.5&&now>NIT.no&&NIT.n>=40&&med()<1/20){const top=lite?Math.min(window.devicePixelRatio||1,1.5):Math.min(nitMax(),isPhone()?2.5:3);if(cur<top-0.05){prueba(Math.min(top,cur+0.5));return;}}
  if(DPR_T<5)return;DPR_T=0;if(DPR_EMA<1/50)return;
  if(DPR_EMA>1/28&&typeof AO!=='undefined'&&AO.on){AO.on=false;}
  else if(DPR_EMA>1/28&&cur>1.01&&now>NIT.fijo){NIT.no=now+30000;prueba(Math.max(1,cur-0.5));}
  else if(DPR_EMA>1/22&&!lite&&!store.get('liteUser',false)&&typeof setLite==='function'){const v=now<NIT.fijo?Math.min(cur,1.5):1;setLite(true);DPR_CUR=v;nitPon(v);NIT.no=now+120000;try{toast(TL('Activé el modo ligero porque el equipo iba lento. Puedes quitarlo en Ajustes.','Lite mode is on because this device was struggling. You can turn it off in Settings.','Ativei o modo leve porque o aparelho estava lento. Você pode desativá-lo em Ajustes.'));}catch(e){}}
  else if(DPR_EMA>1/26&&typeof SHD!=='undefined'&&SHD.on){SHD.on=false;renderer.shadowMap.enabled=false;key.castShadow=false;for(const k in MAT)MAT[k].needsUpdate=true;}}
/* el siguiente fotograma se programa antes de dibujar: si un fotograma falla (por ejemplo, un material a medio cargar),
   la vista no se congela en negro y el error se registra una sola vez */
/* Dibujo bajo demanda: con la escena quieta no se redibuja 60 veces por segundo (ahorra batería y calor en el teléfono).
   Se dibuja si se mueve la cámara, si hubo un toque o tecla hace poco, si hay cualquier animación o carga en curso,
   y como red de seguridad al menos dos veces por segundo. */
const DRAW={t:0,inp:-1e9,p:new THREE.Vector3(1e9,0,0),g:new THREE.Vector3(),force:true};
['pointerdown','pointermove','wheel','keydown','touchstart','resize'].forEach(ev=>addEventListener(ev,e=>{const t=e&&e.target;if(t&&t.closest&&t.closest('#panel,#mnav,#mmore'))return;DRAW.inp=performance.now();},{passive:true,capture:true}));
document.addEventListener('visibilitychange',()=>{DRAW.force=true;});
function needDraw(now){let go=DRAW.force||now-DRAW.inp<1500||now-DRAW.t>500;
  if(!go&&(camera.position.distanceToSquared(DRAW.p)>1e-12||orb.tgt.distanceToSquared(DRAW.g)>1e-12))go=true;
  if(!go){try{go=!!(spin||contraction||SHP||!GXH&&!KPW&&(playing||gait.on&&gait.play||SQ.on&&SQ.play)||(typeof CT!=='undefined'&&CT.on)||PHY.on||fading.length||Object.keys(loadQueue.parts).length||document.body.classList.contains('teach')||meshes.some(m=>m.userData.offT));}catch(_){go=true;}}
  if(go){DRAW.t=now;DRAW.p.copy(camera.position);DRAW.g.copy(orb.tgt);DRAW.force=false;}
  return go;}
/* ───── Sombras en caché (v155). La luz de las sombras sigue al punto que se mira, no al ángulo de la cámara: al girar,
   el mapa de sombras no cambia. Solo se recalcula cuando cambia algo que lo afecta (piezas que proyectan sombra, su
   geometría, material, posición o visibilidad, las luces, la cámara de la sombra o los planos de corte). Fuera del
   dibujo principal (fotos, miniaturas) todo sigue como antes. ?noshcache lo desactiva; con ?qa, window.__shc. ───── */
var SHC={on:true,rs:null,stats:{renders:0,skips:0}};
try{const q=new URLSearchParams(location.search);if(q.has('noshcache'))SHC.on=false;if(q.has('qa'))window.__shc=SHC;}catch(e){}
function shcQ(h,x){return (Math.imul(h,31)+Math.round(x*1e6))|0;}
function shcSig(){if(KP.show)return 'kp'+KP.rev;/* con las claves, la postura cambia en cada fotograma: la sombra se rehace siempre y no hace falta recorrer la escena */let a=7,b=11,n=0;
  scene.traverseVisible(o=>{
    if(o.isLight&&o.castShadow&&o.shadow){const e=o.matrixWorld.elements;for(let i=12;i<15;i++)a=shcQ(a,e[i]);const t=o.target;if(t){const f=t.matrixWorld.elements;for(let i=12;i<15;i++)a=shcQ(a,f[i]);}
      const c=o.shadow.camera;a=shcQ(a,c.left);a=shcQ(a,c.right);a=shcQ(a,c.top);a=shcQ(a,c.bottom);a=shcQ(a,c.near);a=shcQ(a,c.far);a=shcQ(a,o.shadow.mapSize.x);if(!o.shadow.map)a=(a+977)|0;return;}
    if(!(o.isMesh||o.isLine||o.isPoints)||!o.castShadow)return;n++;
    const g=o.geometry,mt=o.material;a=(Math.imul(a,31)+o.id)|0;a=(Math.imul(a,31)+(g?g.id:0))|0;
    if(g){b=(Math.imul(b,31)+(g.index?g.index.version:0))|0;for(const k in g.attributes)b=(Math.imul(b,31)+g.attributes[k].version)|0;b=(Math.imul(b,31)+g.drawRange.start)|0;b=(Math.imul(b,31)+(g.drawRange.count===Infinity?-1:g.drawRange.count))|0;}
    const ms=Array.isArray(mt)?mt:[mt];for(const m of ms)if(m){b=(Math.imul(b,31)+m.id)|0;b=(Math.imul(b,31)+m.side)|0;b=(Math.imul(b,31)+(m.shadowSide==null?-1:m.shadowSide))|0;b=(Math.imul(b,31)+(m.clipShadows?1:0))|0;b=(Math.imul(b,31)+(m.visible?1:0))|0;}
    const e=o.matrixWorld.elements;for(let i=0;i<16;i++)b=shcQ(b,e[i]);});
  for(const p of clipArr){a=shcQ(a,p.normal.x);a=shcQ(a,p.normal.y);a=shcQ(a,p.normal.z);a=shcQ(a,p.constant);}
  a=(Math.imul(a,31)+clipArr.length)|0;a=(Math.imul(a,31)+(renderer.localClippingEnabled?1:0))|0;a=(Math.imul(a,31)+KP.rev)|0;
  return a+':'+b+':'+n;}
function shcBegin(){if(!SHC.on)return;const sm=renderer.shadowMap;if(!sm.enabled)return;let s;try{s=shcSig();}catch(e){return;}
  if(isPhone()){/* teléfono: igual que antes (cada dos fotogramas), pero sin rehacerla si no cambió nada */if(sm.needsUpdate){if(s===SHC.rs&&key.shadow.map){sm.needsUpdate=false;SHC.stats.skips++;}else{SHC.rs=s;SHC.stats.renders++;}}return;}
  sm.autoUpdate=false;if(s!==SHC.rs||!key.shadow.map){sm.needsUpdate=true;SHC.rs=s;SHC.stats.renders++;}else SHC.stats.skips++;}
function shcEnd(){if(!SHC.on)return;const sm=renderer.shadowMap;if(sm.enabled&&!isPhone())sm.autoUpdate=true;}
/* ───── Dibujo agrupado (v154). Las piezas opacas que comparten material, atributos y transformación (identidad en todo
   el atlas) se dibujan juntas: los mismos vértices, en las mismas coordenadas y con el mismo material, así que la imagen
   es la misma con muchas menos llamadas de dibujo (de miles a decenas). Una pieza que cambia (postura, selección, alta
   resolución, visibilidad, material) vuelve a dibujarse sola hasta que su grupo se queda quieto y se rehace.
   Los grupos solo existen mientras se dibuja: el resto del código (selección, rayos, recorridos de la escena) no los ve.
   ?nobatch lo desactiva para comparar. ───── */
var BATCH={on:true,chunks:new Map(),grp:new THREE.Group(),hidden:[],frame:0,settle:300,budget:8,size:64,vtx:0,cap:8e6,stats:{chunks:0,members:0,builds:0}};
(function(){let ok=true;try{ok=renderer.capabilities.isWebGL2||!!renderer.extensions.get('OES_element_index_uint');}catch(e){ok=false;}
  try{if(new URLSearchParams(location.search).has('nobatch'))ok=false;}catch(e){}
  try{if(isPhone()){const dm=navigator.deviceMemory;if(dm&&dm<3)ok=false;BATCH.cap=dm&&dm>=6?3e6:1.2e6;}}catch(e){}/* teléfonos: tope de vértices agrupados (memoria de la GPU) */
  BATCH.on=ok;BATCH.grp.name='__batch';try{if(new URLSearchParams(location.search).has('qa'))window.__batch=BATCH;}catch(e){}BATCH.grp.matrixAutoUpdate=false;
  try{cv.addEventListener('webglcontextlost',()=>{batchReset();});}catch(e){}})();
const BATCH_AID=new WeakMap();let BATCH_AN=1;function batchAid(a){let v=BATCH_AID.get(a);if(!v){v=BATCH_AN++;BATCH_AID.set(a,v);}return v;}
const BATCH_GS=new WeakMap(),BATCH_GSN=new Map();
function batchGeoSig(g){/* firma de los atributos (nombres, tamaño, tipo); null si la geometría no se puede agrupar */
  let h=0;for(const n in g.attributes)h=(Math.imul(h,31)+batchAid(g.attributes[n]))|0;
  const c=BATCH_GS.get(g);if(c&&c.h===h)return c.s;
  let s=[];for(const n of Object.keys(g.attributes).sort()){const a=g.attributes[n];
    if(a.isInterleavedBufferAttribute||!a.array||a.array.length<a.count*a.itemSize){s=null;break;}
    s.push(n+':'+a.itemSize+(a.normalized?'n':'')+a.array.constructor.name);}
  if(s){s=s.join('|');let n=BATCH_GSN.get(s);if(!n){n=BATCH_GSN.size+1;BATCH_GSN.set(s,n);}s=n;}BATCH_GS.set(g,{h,s});return s;}
function batchIdent(e){return e[0]===1&&e[5]===1&&e[10]===1&&e[15]===1&&e[1]===0&&e[2]===0&&e[3]===0&&e[4]===0&&e[6]===0&&e[7]===0&&e[8]===0&&e[9]===0&&e[11]===0&&e[12]===0&&e[13]===0&&e[14]===0;}
function batchOK(m){if(!m.isMesh||!m.visible||m.userData.nobatch||m.isSkinnedMesh||m.isInstancedMesh||m.renderOrder||m.layers.mask!==1)return false;
  if(Object.prototype.hasOwnProperty.call(m,'onBeforeRender')||Object.prototype.hasOwnProperty.call(m,'onAfterRender'))return false;
  const mt=m.material;if(!mt||Array.isArray(mt)||mt.transparent||mt.visible===false)return false;
  const g=m.geometry;if(!g||!g.index||g.groups.length||g.drawRange.start!==0||g.drawRange.count!==Infinity||g.userData.hr)return false;
  if(g.morphAttributes&&Object.keys(g.morphAttributes).length)return false;
  if(!batchIdent(m.matrixWorld.elements)&&!(m.userData.kpS===2&&m.userData.kpC))return false;/* con las posturas en la GPU, las piezas rígidas de una misma portadora comparten matriz */
  let p=m.parent,top=m;while(p){if(!p.visible)return false;top=p;p=p.parent;}return top===scene;}
/* pieza rígida cuya portadora cabe en la paleta del sombreador (KP_PAL): puede ir en el mismo grupo que las de otras portadoras */
function batchPal(m){const u=m.userData;return u.kpS===2&&u.kpC>0&&u.kpC<=KP_PAL;}
function batchSig(L){let a=L.length|0,b=17;for(const m of L){const g=m.geometry;a=(Math.imul(a,31)+m.id)|0;a=(Math.imul(a,31)+g.id)|0;if(batchPal(m))a=(Math.imul(a,31)+m.userData.kpC)|0;
    b=(Math.imul(b,31)+g.index.version)|0;b=(Math.imul(b,31)+batchAid(g.index))|0;
    for(const n in g.attributes){const t=g.attributes[n];a=(Math.imul(a,31)+batchAid(t))|0;b=(Math.imul(b,31)+t.version)|0;}}
  return a+':'+b;}
function batchFree(){this.array=null;}
function batchBuild(c){const L=c.cur,g0=L[0].geometry,names=Object.keys(g0.attributes);let nv=0,ni=0;
  for(const m of L){nv+=m.geometry.attributes.position.count;ni+=m.geometry.index.count;}
  if(BATCH.vtx-(c.nv||0)+nv>BATCH.cap){batchDrop(c);c.failed=c.sig;return;}/* por encima del tope: este grupo se dibuja pieza a pieza */
  const geo=new THREE.BufferGeometry();
  for(const n of names){const a0=g0.attributes[n],k=a0.itemSize,arr=new a0.array.constructor(nv*k);let o=0;
    for(const m of L){const a=m.geometry.attributes[n],len=a.count*k;arr.set(len===a.array.length?a.array:a.array.subarray(0,len),o);o+=len;}
    const A=new THREE.BufferAttribute(arr,k,a0.normalized);A.onUpload(batchFree);geo.setAttribute(n,A);}
  c.pal=batchPal(L[0]);if(c.pal){const A=new Int16Array(nv*4);let o=0;for(const m of L){const v=m.userData.kpC;for(let i=m.geometry.attributes.position.count;i>0;i--,o+=4){A[o]=v;A[o+3]=1;}}const K=new THREE.BufferAttribute(A,4);K.onUpload(batchFree);geo.setAttribute('kpA',K);}
  const ix=new Uint32Array(ni);let p=0,base=0;
  for(const m of L){const g=m.geometry,src=g.index.array,cnt=g.index.count;for(let j=0;j<cnt;j++)ix[p++]=src[j]+base;base+=g.attributes.position.count;}
  const I=new THREE.BufferAttribute(ix,1);I.onUpload(batchFree);geo.setIndex(I);
  const box=new THREE.Box3(),sb=new THREE.Box3();
  for(const m of L){const g=m.geometry;if(!g.boundingSphere)g.computeBoundingSphere();const bs=g.boundingSphere;sb.min.copy(bs.center).subScalar(bs.radius);sb.max.copy(bs.center).addScalar(bs.radius);box.union(sb);}
  geo.boundingSphere=new THREE.Sphere();box.getBoundingSphere(geo.boundingSphere);geo.boundingBox=box.clone();
  if(c.proxy){c.proxy.geometry.dispose();c.proxy.geometry=geo;c.proxy.material=L[0].material;}
  else{c.proxy=new THREE.Mesh(geo,L[0].material);c.proxy.matrixAutoUpdate=false;c.proxy.raycast=()=>{};c.proxy.userData.batch=true;}
  c.proxy.castShadow=L[0].castShadow;c.proxy.receiveShadow=L[0].receiveShadow;c.proxy.frustumCulled=!c.pal;/* las portadoras se separan: la esfera del reposo no vale */c.builtSig=c.sig;BATCH.vtx+=nv-(c.nv||0);c.nv=nv;BATCH.stats.builds++;}
function batchDrop(c){if(c.proxy){c.proxy.geometry.dispose();c.proxy=null;}BATCH.vtx-=c.nv||0;c.nv=0;c.builtSig=null;}
function batchReset(){BATCH.q='';for(const c of BATCH.chunks.values())batchDrop(c);BATCH.chunks.clear();}
function batchBegin(now){if(!BATCH.on||!meshes.length)return;const F=++BATCH.frame;
  try{scene.updateMatrixWorld();}catch(e){}
  /* con las claves ya calculadas y a la vista, los grupos no cambian de un fotograma a otro: se revisan uno de cada seis (o al momento si cambian las capas o las mallas) */
  const T=KP.show,q=T&&T===KP.trk&&T.done?T.id+T.gs:'';if(q&&q===BATCH.q&&BATCH.qn<5){BATCH.qn++;batchShow();return;}
  const cpu=T&&T.cpu.size?T.cpu:null;/* los huesos que la CPU recoloca en cada fotograma van sueltos: si no, su grupo nunca se quedaba quieto y se dibujaba pieza a pieza */
  const seen=new Map(),nk=new Map();
  for(let i=0;i<meshes.length;i++){const m=meshes[i];if(cpu&&cpu.has(m)||!batchOK(m))continue;const gs=batchGeoSig(m.geometry);if(gs==null)continue;
    let k=m.material.id+'|'+gs+'|'+(m.castShadow?1:0)+(m.receiveShadow?1:0)+'|';/* las rígidas de una portadora, en tandas del mismo tamaño aunque estén lejos en la lista: con cada vértebra y cada costilla por su cuenta, partirlas por la lista dejaba grupos de una sola pieza */
    if(m.userData.kpS===2){const c=m.userData.kpC;k+='k'+(c>0&&c<=KP_PAL?'P':c)+'|';const q=nk.get(k)||0;nk.set(k,q+1);k+=(q/BATCH.size)|0;}else k+=(i/BATCH.size)|0;
    let L=seen.get(k);if(!L){L=[];seen.set(k,L);}L.push(m);}
  for(const [k,L] of seen){if(L.length<2)continue;let c=BATCH.chunks.get(k);
    if(!c){c={sig:'',t:now,proxy:null,builtSig:null,cur:null,f:0};BATCH.chunks.set(k,c);}
    const s=batchSig(L);if(s!==c.sig){c.sig=s;c.t=now;}c.cur=L;c.f=F;}
  for(const [k,c] of BATCH.chunks)if(c.f!==F){batchDrop(c);BATCH.chunks.delete(k);}
  const t0=performance.now();
  for(const c of BATCH.chunks.values()){if(c.builtSig===c.sig||c.failed===c.sig||now-c.t<BATCH.settle||typeof KP!=='undefined'&&KP.cj/* postura por trozos: la CPU ya tiene piezas en la nueva y la tarjeta todavía no */)continue;if(performance.now()-t0>BATCH.budget)break;try{batchBuild(c);}catch(e){batchDrop(c);c.failed=c.sig;console.warn('batch',e);}}
  let fijo=true;for(const c of BATCH.chunks.values())if(c.builtSig!==c.sig&&c.failed!==c.sig){fijo=false;break;}BATCH.q=fijo?q:'';BATCH.qn=0;batchShow();}
function batchShow(){let nc=0,nm=0;
  for(const c of BATCH.chunks.values()){if(!c.proxy||c.builtSig!==c.sig)continue;nc++;
    for(const m of c.cur){m.visible=false;BATCH.hidden.push(m);nm++;}const m0=c.cur[0],rg=m0.userData.kpS===2;c.proxy.matrix.copy(c.pal?m0.parent.matrixWorld:m0.matrixWorld);c.proxy.matrixWorldNeedsUpdate=true;if(rg)c.proxy.kpU=KP_RIG;else if(Object.prototype.hasOwnProperty.call(c.proxy,'kpU'))delete c.proxy.kpU;BATCH.grp.add(c.proxy);}
  BATCH.stats.chunks=nc;BATCH.stats.members=nm;
  if(nc)scene.add(BATCH.grp);}
function batchEnd(){const H=BATCH.hidden;for(let i=0;i<H.length;i++)H[i].visible=true;H.length=0;
  if(BATCH.grp.parent)BATCH.grp.parent.remove(BATCH.grp);if(BATCH.grp.children.length)BATCH.grp.clear();}
function toursSum(){const ts=document.querySelector('#tab-lec details.toursec > summary');if(!ts)return;const n=Object.keys(TOURS).length;ts.textContent=TL('Recorridos guiados','Guided tours','Percursos guiados')+' · '+n;}
function fixCounts(){try{toursSum();const n=Object.keys(TOURS).length,b=document.querySelector('#welcome [data-w="physio"] span');if(b)b.textContent=b.textContent.replace(/^\d+/,n);}catch(e){}}
setTimeout(fixCounts,0);setTimeout(fixCounts,1500);window.addEventListener('load',()=>setTimeout(fixCounts,0));/* v159: el número de recorridos se cuenta cuando ya están todos definidos (la app arranca después de «load») */
let FRAME_ERR=0;function frame(now){requestAnimationFrame(frame);try{frame0(now);}catch(e){if(FRAME_ERR++<3)console.error('frame',e);}}
/* rectángulo del lienzo, leído como mucho cada 250 ms (y al cambiar el tamaño de la ventana): leerlo en cada fotograma obligaba al navegador a
   recalcular la página entera a mitad del fotograma (unos 3 s de la sentadilla a ×4, con getBoundingClientRect e isPhone) */
let CVR=null,CVRt=-1e9;addEventListener('resize',()=>{CVR=null;});
function cvRect(now){if(!CVR||now-CVRt>250||now<CVRt){CVR=cv.getBoundingClientRect();CVRt=now;}return CVR;}
function frame0(now){const R0=cvRect(now);if(!R0.width||!R0.height){CVR=null;last=now;return;}/* lienzo oculto o sin tamaño: no se dibuja (evita búferes de tamaño cero) */const raw=(now-last)/1000;const dt=Math.min(0.05,raw);last=now;dprTick(raw);if(typeof shadowsTick==='function')try{shadowsTick(dt);}catch(_){}const k=1-Math.pow(0.0008,dt);
  planeInvSync();
  orb.th+=(orb.T.th-orb.th)*k;orb.ph+=(orb.T.ph-orb.ph)*k;orb.r+=(orb.T.r-orb.r)*k;orb.tgt.lerp(orb.T.tgt,k);
  /* v173 (AUDITORIA17): al llegar casi al objetivo, la cámara se pone exactamente en él (el salto es de milésimas de píxel). Antes se quedaba a 1e-7 de él, en un sitio distinto en cada sesión según los fotogramas, y los rótulos del taller, que dependen de diferencias de milésimas de píxel, cambiaban de una sesión a otra */
  if(Math.abs(orb.T.th-orb.th)<2e-5)orb.th=orb.T.th;if(Math.abs(orb.T.ph-orb.ph)<2e-5)orb.ph=orb.T.ph;if(Math.abs(orb.T.r-orb.r)<1e-5)orb.r=orb.T.r;if(orb.tgt.distanceToSquared(orb.T.tgt)<1e-10)orb.tgt.copy(orb.T.tgt);
  camera.position.set(orb.tgt.x+orb.r*Math.sin(orb.ph)*Math.sin(orb.th),orb.tgt.y+orb.r*Math.cos(orb.ph),orb.tgt.z+orb.r*Math.sin(orb.ph)*Math.cos(orb.th));camera.lookAt(orb.tgt);
  camLight.position.copy(camera.position);
  if(spin) orb.T.th+=dt*0.5;
  for(const m of meshes){const t=m.userData.offT;if(t){m.position.lerp(t,1-Math.pow(0.002,dt));if(m.position.distanceTo(t)<1e-4){m.position.copy(t);if(t.lengthSq()===0)m.userData.offT=null;}}}
  kpTick(now);tickContraction(dt);autoHRTick(dt);fadeTick(dt);gaitTick(dt);sqTick(dt);shpTick(now);if(typeof ctTick==='function')ctTick(dt);amTick(dt);
  if(playing&&!GXH&&currentTab==='mov'){playT+=dt;angle=curM.max*(0.5-0.5*Math.cos(playT*1.4));if(!KP.show||now-(frame0.rd||0)>100||now<frame0.rd){frame0.rd=now;$('#angle').value=Math.round(angle);updateReadout();}/* el número, diez veces por segundo: cada cambio obliga a recalcular la página (al parar lo deja al día kpIdle) */applyPose();}
  axisGroup.visible=showAxes;
  nitTick(now);const DRW=needDraw(now)||!!AM.rec;if(DRW){try{try{shcBegin();}catch(e){SHC.on=false;}try{batchBegin(now);}catch(e){batchEnd();BATCH.on=false;batchReset();console.warn('batch',e);}renderer.render(scene,camera);if(typeof aoRender==='function'&&!(KP.show&&KP.noAO))try{aoRender();}catch(e){AO.on=false;console.warn('AO',e);}}finally{batchEnd();try{shcEnd();}catch(e){}}if(AM.rec)try{amRecFrame();}catch(e){amRecStop(false);console.warn('vídeo',e);}}
  if(DRW||now-(frame0.lt||0)>120){frame0.lt=now;/* v155: en reposo las etiquetas se recolocan cada 120 ms (antes, en cada fotograma) */
  const r=cvRect(now);
  for(const L of labels){let p=null,show=false;
    if(L.group==='vec'){const gp=L.getPos();show=!!gp;p=gp?gp.clone():null;}
    else if(L.group==='lm'||L.group==='mvlig'||L.group==='mvaxis'){show=L.on&&(L.group==='lm'||currentTab==='mov')&&(L.group==='mvaxis'||LBL_ON)&&!L.off;p=show?L.pos:null;}
    else if(L.group==='phy'){show=PHY.on&&L.on&&((LBL_ON&&(!MQ||MQ.done))||L.force)&&!L.off;p=show?(L.track?L.getPos():L.pos):null;if(!p)show=false;}
    else if(L.group==='med'){const gp=MED.on?L.getPos():null;show=!!gp;p=gp;}
    else if(L.group==='wil'){const gp=WIL.on?L.getPos():null;show=!!gp;p=gp;}
    else if(L.group==='enc'){show=ENC.on;p=show?(L.P||ENC.c):null;}
    else if(L.group==='vis'){show=VIS.on;p=show?(L.P||VIS.cp):null;}
    else if(L.group==='cal'){show=CAL.on;p=show?(L.P||CAL.cp):null;}
    else if(L.group==='par'){const gp=PCR.on?L.getPos():null;show=!!gp;p=gp;}
    else if(L.group==='via'){const gp=(typeof VIA!=='undefined'&&VIA.on)?L.getPos():null;show=!!gp;p=gp;}
    else if(L.group==='dir') show=showDir; else if(L.group==='axis') show=showAxes; else if(L.group.startsWith('plane:')) show=PLANES[L.group.slice(6)].show;
    else if(L.group==='tag'&&selected&&visibleDeep(selected.m)){show=true;p=kpL2W(selected.m,selected.local.clone());}
    if(show){p=p||L.getPos();const v=p.clone().project(camera);if(v.z>1)show=false;else{const X=(v.x+1)/2*r.width,Y=(1-v.y)/2*r.height;if(L.co){L.ax=X;L.ay=Y;if(X<-20||X>r.width+20||Y<-20||Y>r.height+20)show=false;}else{if(L.wx!==undefined&&typeof wilLblOk==='function'&&!(L.group==='par'?parLblOk(L,X,Y,r):L.group==='enc'?encLblOk(L,X,Y,r):L.group==='vis'?visLblOk(L,X,Y,r):L.group==='cal'?calLblOk(L,X,Y,r):wilLblOk(L,X,Y,r)))show=false;L.el.style.left=X+'px';L.el.style.top=Y+'px';if(L.group==='tag'){/* la etiqueta de la estructura seleccionada nunca se sale de la pantalla: si no cabe a la derecha, se coloca a la izquierda del punto */const room=r.width-X-28;L.el.style.maxWidth=Math.max(130,Math.min(520,room))+'px';}}}}
    if(L.show!==show){L.el.hidden=!show;L.show=show;}}
  cullLabels();
  layoutPins(r);
  /* v173: en las vistas de lado el eje cae sobre la columna y su rótulo tapaba un punto de vértebra o su línea guía: si hay un punto cerca, el rótulo pasa a la izquierda de todos los puntos */
  if(axisLbl&&axisLbl.show&&PINS.length){const X=parseFloat(axisLbl.el.style.left),Y=parseFloat(axisLbl.el.style.top),hw=axisLbl.el.offsetWidth/2+8,hh=axisLbl.el.offsetHeight/2+8;let hit=false,mn=1e9;
    for(const P of PINS){if(!P.ok||isNaN(P.ax))continue;mn=Math.min(mn,P.ax);if(Math.abs(P.ay-Y)<hh+4&&P.ax<X+hw+4)hit=true;}
    if(hit)axisLbl.el.style.left=Math.max(hw,mn-hw-14)+'px';pinAxisFit(r);}
  }animTick&&animTick(dt);phyTick(dt);
  }

