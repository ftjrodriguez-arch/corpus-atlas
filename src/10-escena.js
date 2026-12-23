(function(){
'use strict';
if(!window.THREE||!THREE.GLTFLoader){document.getElementById('hintTxt').textContent='No se pudo cargar el motor 3D. Revisa tu conexión y recarga la página.';return;}
const V3=THREE.Vector3, Q=THREE.Quaternion, D=THREE.MathUtils.degToRad;
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const store={get(k,d){try{const v=localStorage.getItem('corpus3:'+k);return v==null?d:JSON.parse(v)}catch(e){return d}},set(k,v){try{localStorage.setItem('corpus3:'+k,JSON.stringify(v))}catch(e){}}};
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const norm=s=>String(s||'').normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase();
/* la misma variable, leída como mucho cada medio segundo: para lo que se dibuja en cada fotograma (leerla obliga al navegador a repasar los estilos) */
const CSSV=new Map();function cssVarC(v){const n=performance.now(),o=CSSV.get(v);if(o&&n-o[1]<500)return o[0];const r=cssVar(v);CSSV.set(v,[r,n]);return r;}
const cssVar=v=>getComputedStyle(document.documentElement).getPropertyValue(v).trim()||'#888';

/* ───────── Capas ───────── */
const SYS={
 oseo:{n:'Huesos, cartílagos y dientes',c:'#ece2cb',mb:1.7,on:true,op:1,g:'Aparato locomotor'},
 muscular:{n:'Músculos',c:'#a3392f',mb:3.1,on:true,op:1,g:'Aparato locomotor',dbl:true},
 insercion:{n:'Orígenes e inserciones',c:'#2f9e5b',mb:0.8,on:false,op:1,g:'Aparato locomotor',dbl:true},
 articular:{n:'Ligamentos, cápsulas y discos',c:'#d3dde6',mb:0.8,on:false,op:1,g:'Aparato locomotor',dbl:true},
 fascia:{n:'Fascias y retináculos',c:'#cdb594',mb:0.4,on:false,op:.7,g:'Aparato locomotor',dbl:true},
 bolsas:{n:'Bolsas sinoviales y vainas',c:'#8fb7c9',mb:0.1,on:false,op:1,g:'Aparato locomotor'},
 arterial:{n:'Arterias y corazón',c:'#c53a2f',mb:1.0,on:false,op:1,g:'Circulación'},
 venoso:{n:'Venas',c:'#3f62ad',mb:0.5,on:false,op:1,g:'Circulación'},
 linfatico:{n:'Ganglios y órganos linfáticos',c:'#6aa874',mb:0.3,on:false,op:1,g:'Circulación'},
 nervioso_central:{n:'Encéfalo y médula espinal',c:'#e6c4b0',mb:0.8,on:false,op:1,g:'Sistema nervioso'},
 nervioso_periferico:{n:'Nervios periféricos',c:'#e3c23f',mb:0.5,on:false,op:1,g:'Sistema nervioso'},
 respiratorio:{n:'Respiratorio',c:'#d99b9b',mb:0.1,on:false,op:1,g:'Vísceras'},
 digestivo:{n:'Digestivo',c:'#c98b67',mb:0.1,on:false,op:1,g:'Vísceras'},
 urinario:{n:'Urinario',c:'#a65d4c',mb:0.1,on:false,op:1,g:'Vísceras'},
 reproductor:{n:'Reproductor',c:'#c48aa0',mb:0.1,on:false,op:1,g:'Vísceras',sex:'m'},
 reproductor_f:{n:'Reproductor femenino',c:'#c78a85',mb:0.3,on:false,op:1,g:'Vísceras',dbl:true,sex:'f',base:'reproductor'},
 endocrino:{n:'Endocrino',c:'#9a6bc2',mb:0.1,on:false,op:1,g:'Vísceras'},
 mama:{n:'Mama y glándula mamaria',c:'#e9c79c',mb:0.7,on:true,op:1,g:'Superficie',dbl:true,sex:'f',base:'reproductor'},
 piel:{n:'Piel y regiones',c:'#d29f82',mb:0.3,on:false,op:.35,g:'Superficie',dbl:true,sex:'m'},
 piel_f:{n:'Piel y regiones',c:'#d29f82',mb:0.5,on:false,op:.35,g:'Superficie',dbl:true,sex:'f',base:'piel'},
 f_piel:{n:'Piel',c:'#d6a487',mb:0.2,on:true,op:.4,g:'Visible Human · superficie',dbl:true,sex:'vh',base:'piel'},
 f_mama:{n:'Mama y glándula mamaria',c:'#e9c79c',mb:0.5,on:true,op:1,g:'Visible Human · superficie',dbl:true,sex:'vh',base:'reproductor'},
 f_oseo:{n:'Pelvis, columna y rodilla',c:'#ece2cb',mb:0.6,on:true,op:1,g:'Visible Human · aparato locomotor',sex:'vh',base:'oseo'},
 f_articular:{n:'Ligamentos de la rodilla',c:'#d3dde6',mb:0.1,on:false,op:1,g:'Visible Human · aparato locomotor',sex:'vh',base:'articular'},
 f_muscular:{n:'Músculos del ojo y de la rodilla',c:'#a3392f',mb:0.1,on:false,op:1,g:'Visible Human · aparato locomotor',sex:'vh',base:'muscular'},
 f_reproductor:{n:'Aparato reproductor femenino',c:'#c78a85',mb:0.2,on:true,op:1,g:'Visible Human · órganos',dbl:true,sex:'vh',base:'reproductor'},
 f_visceras:{n:'Vísceras torácicas y abdominales',c:'#c98b67',mb:0.9,on:true,op:1,g:'Visible Human · órganos',dbl:true,sex:'vh',base:'digestivo'},
 f_vasos:{n:'Corazón y vasos sanguíneos',c:'#c53a2f',mb:0.4,on:true,op:1,g:'Visible Human · órganos',dbl:true,sex:'vh',base:'arterial'},
 f_nervioso:{n:'Encéfalo, médula y nervio óptico',c:'#d6b4ab',mb:0.9,on:false,op:1,g:'Visible Human · sistema nervioso',dbl:true,sex:'vh',base:'nervioso_central'},
 f_ojos:{n:'Ojos',c:'#eee7dc',mb:0.2,on:false,op:1,g:'Visible Human · sistema nervioso',dbl:true,sex:'vh',base:'nervioso_central'},
 importado:{n:'Modelos importados',c:'#9aa7b0',mb:0,on:true,op:1,g:'Importado',dbl:true}
};
const BS=k=>(SYS[k]&&SYS[k].base)||k;
let BODY=store.get('body','m');if(!['m','f','vh'].includes(BODY))BODY='m';
const sexOk=k=>{if(k==='importado')return true;const s=SYS[k];if(!s)return false;if(BODY==='vh')return s.sex==='vh';return !s.sex||s.sex===BODY;};
const sexOf=k=>(SYS[k]&&SYS[k].sex)||null;
/* equivalencias de capas entre sexos */
const SEXKEY=k=>BODY==='f'?({piel:'piel_f',reproductor:'reproductor_f'}[k]||k):BODY==='m'?({piel_f:'piel',reproductor_f:'reproductor',mama:null}[k]===undefined?k:{piel_f:'piel',reproductor_f:'reproductor',mama:null}[k]):k;
const MALE_ONLY=/testicular|of penis|penile|cremaster|spermatic|scrot|prostat|^Urethra$/i;
/* músculos nuevos modelados sobre la pelvis, la columna lumbar y el fémur masculinos (que la mujer tiene con otra forma): en el cuerpo de mujer se ocultan; del periné se usan los suyos (gBsp*, gIsc*, gSTP*) */
const /* x52–x63 (músculos menores de cuello, laringe, órbita, tórax y codo) quedan fuera de la deformación pélvica femenina:
   el cuerpo de mujer usa ahí el mismo esqueleto, así que se muestran tal cual */
MALE_NEW=new Set(['x29','x30','x31','x32','x33','x34','x37','x38','h28','h29','h30','h31','h32','h33','h34','h35','h42','h43','x233','x234','x235','x236','x237','x238','x239','x240','x241','x242','x243','x244','x245']);
const isFemLayer=k=>!!k&&(k.startsWith('f_')||sexOf(k)==='f');
const saved=store.get('sys',null);
if(saved) for(const k in saved) if(SYS[k]){SYS[k].on=!!saved[k].on;SYS[k].op=+saved[k].op||1;}
/* hasta v126 una transparencia temporal (recorridos, vista de articulación, pruebas neurales) podía quedar guardada: se restablece una vez */
if(saved&&!store.get('opfix127',false)){for(const k in SYS)SYS[k].op=1;}store.set('opfix127',true);
for(const k in SYS){SYS[k].state='idle';SYS[k].group=null;SYS[k].count=0;}

/* ───────── Escena ───────── */
const stage=$('#stage'), cv=$('#cv');
/* Protección de WebGL: en algunas tarjetas (visto en NVIDIA) un color de material llegaba a la GPU sin su componente r
   durante la carga; three.js lo enviaba como lista y el fotograma entero fallaba, dejando la vista en negro. Aquí cada
   vector o color incompleto se completa (r,g,b o x,y,z; lo que falte vale 1) y la primera vez se guarda qué uniforme y
   qué material lo causaron (localStorage 'corpus-glwarn') para poder corregir el origen. */
let GL_LO=null,GL_LM=null;
(function(){const G=(typeof WebGL2RenderingContext!=='undefined')?[WebGL2RenderingContext.prototype]:[];if(typeof WebGLRenderingContext!=='undefined')G.push(WebGLRenderingContext.prototype);
  let warned=false;const fix=(v,n)=>{const g=k=>{const x=v[k];return typeof x==='number'&&isFinite(x)?x:1;};const out=new Float32Array(n);const ks=v.r!==undefined||v.g!==undefined||v.isColor?['r','g','b']:['x','y','z','w'];for(let i=0;i<n;i++)out[i]=g(ks[i]);return out;};
  for(const P of G){if(P.__corpusShim)continue;P.__corpusShim=1;const gl=P.getUniformLocation;P.getUniformLocation=function(pg,name){const l=gl.call(this,pg,name);if(l)try{l.__n=name;}catch(e){}return l;};
    for(const [fn,n] of [['uniform3fv',3],['uniform4fv',4]]){const o=P[fn];P[fn]=function(l,v,...a){if(v!=null&&typeof v[Symbol.iterator]!=='function'&&typeof v==='object'){
        if(!warned){warned=true;const m=GL_LM,ob=GL_LO;const info={u:l&&l.__n,cls:v.constructor&&v.constructor.name,keys:Object.keys(v).join(','),obj:ob&&(ob.userData&&ob.userData.c?ob.userData.c.en+' / '+ob.userData.sys:ob.type+' '+ob.name),mat:m&&(m.type+' '+(m.name||'')),t:new Date().toISOString()};console.warn('corpus: uniforme incompleto',info);try{localStorage.setItem('corpus-glwarn',JSON.stringify(info));}catch(e){}}
        v=fix(v,n);}return o.call(this,l,v,...a);};}}
  if(typeof THREE!=='undefined'&&THREE.Object3D&&THREE.Object3D.prototype.onBeforeRender&&!THREE.Object3D.prototype.__corpusObr){const ob=THREE.Object3D.prototype.onBeforeRender;THREE.Object3D.prototype.onBeforeRender=function(r,s,c,g,m){GL_LO=this;GL_LM=m;return ob.call(this,r,s,c,g,m);};THREE.Object3D.prototype.__corpusObr=1;}})();
const renderer=new THREE.WebGLRenderer({canvas:cv,antialias:true,alpha:true});
/* sin leer el registro de cada sombreador al enlazarlo: esa lectura espera a que termine la compilación (2,7 s seguidos a ×6 al empezar la sentadilla).
   ?shaderlog lo vuelve a activar para buscar errores */
try{renderer.debug.checkShaderErrors=/[?&]shaderlog/.test(location.search);}catch(e){}
renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,2));
/* Nitidez de los esquemas en 2D: el lienzo se pinta con los píxeles reales de la pantalla (×2 o ×3 en teléfonos), pero su código sigue
   viendo el tamaño de siempre en width y height, así que dibujos y toques no cambian. Antes se pintaban a ×1 y se veían borrosos */
function nitido(c){if(!c||c.nitK)return c;const P=HTMLCanvasElement.prototype,A=Object.getOwnPropertyDescriptor(P,'width'),B=Object.getOwnPropertyDescriptor(P,'height');let w=c.width,h=c.height;
  const k=c.nitK=Math.min(3,Math.max(1,window.devicePixelRatio||1)),f=()=>{A.set.call(c,Math.round(w*k));B.set.call(c,Math.round(h*k));c.getContext('2d').setTransform(k,0,0,k,0,0);};
  Object.defineProperty(c,'width',{configurable:true,get:()=>w,set:v=>{w=v|0;f();}});Object.defineProperty(c,'height',{configurable:true,get:()=>h,set:v=>{h=v|0;f();}});f();return c;}
renderer.outputEncoding=THREE.sRGBEncoding;
renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.05;
renderer.localClippingEnabled=true;renderer.setClearColor(0x000000,0);
const scene=new THREE.Scene();
const camera=new THREE.PerspectiveCamera(30,1,0.01,40);
if(THREE.RoomEnvironment){try{const pm=new THREE.PMREMGenerator(renderer);scene.environment=pm.fromScene(new THREE.RoomEnvironment(),0.04).texture;}catch(e){}}
scene.add(new THREE.HemisphereLight(0xf4f6ff,0x3d322c,scene.environment?0.35:0.8));
const key=new THREE.DirectionalLight(0xfff6ec,scene.environment?0.85:1.15);key.position.set(1.4,2.6,2.6);scene.add(key);
const rim=new THREE.DirectionalLight(0xc9dcff,0.6);rim.position.set(-2,1.8,-2.4);scene.add(rim);
const rim2=new THREE.DirectionalLight(0xffe8d8,0);rim2.position.set(2.4,1.2,-2.0);scene.add(rim2);
const fill=new THREE.DirectionalLight(0xffe3d0,0.35);fill.position.set(-2.2,0.6,1.6);scene.add(fill);
const camLight=new THREE.DirectionalLight(0xffffff,0.25);scene.add(camLight);
const body=new THREE.Group();scene.add(body);
{const c=document.createElement('canvas');c.width=c.height=256;const g=c.getContext('2d');const gr=g.createRadialGradient(128,128,8,128,128,128);gr.addColorStop(0,'rgba(0,0,0,.55)');gr.addColorStop(.55,'rgba(0,0,0,.22)');gr.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=gr;g.fillRect(0,0,256,256);
 const sh=new THREE.Mesh(new THREE.PlaneGeometry(0.75,0.6),new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(c),transparent:true,depthWrite:false}));sh.rotation.x=-Math.PI/2;sh.position.y=0.001;sh.renderOrder=-1;sh.name='sombraSuelo';scene.add(sh);}
const clipArr=[];
const lin=hex=>new THREE.Color(hex).convertSRGBToLinear();

/* color de lo elegido y lo resaltado en el 3D: en el tema claro el acento es rojo oscuro y no se distingue del músculo, así que se usa el naranja de Sala en los dos temas */
const acento3D=()=>document.documentElement.classList.contains('da')?'#ff8d5c':cssVar('--accent');
/* materiales compartidos por capa */
const MAT={};
function baseMat(kk,variant,noTint){
  const s=SYS[kk];let col=s.c;const k=BS(kk);
  const INS=k==='insercion';if(INS) col=variant==='o'?cssVar('--orig'):cssVar('--ins');
  const RICH=!lite&&(k==='muscular'||k==='piel'||(SYS[k]&&SYS[k].base==='piel'));/* motor r147: brillo aterciopelado (sheen) de las fibras musculares y de la piel */
  const M=(WET.includes(k)||RICH)?THREE.MeshPhysicalMaterial:THREE.MeshStandardMaterial;
  const m=new M({color:lin(col),roughness:k==='oseo'?.62:k==='muscular'?.42:INS?.6/* v178: el brillo tapaba el color de la zona */:.34,metalness:0,envMapIntensity:(k==='oseo'?.55:.5)*(STUDIO_U.value?0.22:1),
    transparent:true,opacity:1,clippingPlanes:clipArr,side:s.dbl?THREE.DoubleSide:THREE.FrontSide});
  if(WET.includes(k)){m.clearcoat=k.startsWith('nervioso')?0.25:0.65;m.clearcoatRoughness=0.28;}
  if(RICH&&k==='muscular'){m.sheen=0.42;m.sheenRoughness=0.45;m.sheenColor=lin('#ffb4a6');m.clearcoat=0.12;m.clearcoatRoughness=0.55;}
  else if(RICH){m.sheen=0.35;m.sheenRoughness=0.6;m.sheenColor=lin('#ffd8c6');}
  const kind=k==='oseo'?'bone':k==='muscular'?'muscle':(k==='piel'||(SYS[k]&&SYS[k].base==='piel'))?'skin':k==='arterial'?'artery':k==='venoso'?'vein':k==='nervioso_periferico'?'nerve':BS(k)==='articular'?'lig':['digestivo','urinario','respiratorio','reproductor','endocrino'].includes(k)?'visc':'soft';
  if(kind==='skin'){m.roughness=0.58;}
  if(k!=='importado'){m.extensions={derivatives:true};const gk=GRAYK[k]||GRAYK[kind]||GRAYK.soft;m.onBeforeCompile=sh=>corpusShader(sh,kind,noTint,gk);m.customProgramCacheKey=()=>'ck4_'+kind+(noTint==='a'?'_a':noTint==='p'?'_p':noTint?'_n':'')+gk.join('_')+(clipArr.length?'_c':'');}
  if(INS){/* v173: las áreas están pegadas al hueso y de lejos se veían a manchas */m.polygonOffset=true;m.polygonOffsetFactor=-2;m.polygonOffsetUnits=-8;}m.userData.baseSide=m.side;return m;
}
function matFor(k,ins,state){
  const key=k+'|'+(ins||'')+'|'+(state||'');
  if(MAT[key]) return MAT[key];
  const m=baseMat(k,ins==='origen'?'o':'e',/^p[ct][0-9a-f]{6}$/.test(state||'')?'p':state==='an'?'a':state==='ag'||state==='sq'||state==='pzh'||/^lv/.test(state||'')||/^ex(ag|agp|t|p|o|n|b|m[1-4])$/.test(state||'')||/^pc[0-9a-f]{6}$/.test(state||''));
  if(state==='sel'){m.emissive=lin(acento3D());m.emissiveIntensity=.5;}
  if(state==='ag'){m.color=lin('#f0a040');m.emissive=lin('#ff6a00');m.emissiveIntensity=.45;}
  if(state==='sq'){m.color=lin('#e23fbf');m.emissive=lin('#ff1fb4');m.emissiveIntensity=.45;}/* sentadilla: músculos activos en magenta */
  if(state==='pzh'){m.color=lin('#19c3d6');m.emissive=lin('#00a8c8');m.emissiveIntensity=.45;}/* v173: pieza elegida en el taller de piezas: color propio (el brillo húmedo de los ligamentos la lavaba hasta el blanco) */
  if(state==='hint'){m.emissive=lin(acento3D());m.emissiveIntensity=.6;}
  /* v168: escala continua (activación muscular o limitación de movilidad), de amarillo pálido a rojo */
  if(/^lv[1-5]$/.test(state||'')){const i=+state[2]-1,C=['#ffe680','#ffc533','#ff8f1f','#f2559a','#d42ac0'],E=['#ffd000','#ffa000','#ff6a00','#ff2a80','#ff1fb4'];m.color=lin(C[i]);m.emissive=lin(E[i]);m.emissiveIntensity=.3+.05*i;}
  /* módulos explicativos (data/explica.json): agonista naranja, su tendón naranja claro, poleas nacaradas, hueso clave dorado, nervio amarillo y fantasma al 15 % (sin rojo) */
  if(state==='exag'){m.color=lin('#f0a040');m.emissive=lin('#ff6a00');m.emissiveIntensity=.45;}if(state==='ext'){m.color=lin('#ffc98a');m.emissive=lin('#ff9a3c');m.emissiveIntensity=.25;}
  if(state==='exp'){m.color=lin('#eef6ff');m.emissive=lin('#9fd2ff');m.emissiveIntensity=.35;}if(state==='exo'){m.color=lin('#e8b93c');m.emissive=lin('#c98a00');m.emissiveIntensity=.35;}if(state==='exn'){m.color=lin('#ffe066');m.emissive=lin('#ffcc00');m.emissiveIntensity=.35;}/* exagp: agonista con la profundidad desplazada hacia atrás: las puntas que asoman menos de ~1 mm por el hueso quedan detrás de él (plano 3; la malla del superficial atraviesa la base de la falange media al flexionar la IFP) */if(state==='exagp'){m.color=lin('#f0a040');m.emissive=lin('#ff6a00');m.emissiveIntensity=.45;m.polygonOffset=true;m.polygonOffsetFactor=4;m.polygonOffsetUnits=1500;}if(state==='exb'){m.color=lin('#5b8cff');m.emissive=lin('#1f5bff');m.emissiveIntensity=.45;}if(state==='exf'){m.userData.exf=true;}/* E1b: fantasma gris neutro (el fantasma con la textura del músculo se veía granate sobre el fondo y junto a las arterias) */if(state==='exg'){m.color=lin('#2a2d32');if(m.map)m.map=null;m.emissive=lin('#a4aab2');m.emissiveIntensity=.7;m.userData.exf=true;}
  /* B3.5b: degradado de naranja (exag) a violeta (exb) en 4 pasos, para un cambio de fase sin salto (plano 9 del tobillo) */
  if(/^exm[1-4]$/.test(state||'')){const f=+state[3]/5,k=.6*4*f*(1-f),gr=c=>{const L=.2126*c.r+.7152*c.g+.0722*c.b;return c.lerp(new THREE.Color(L,L,L),k);};/* a mitad de camino, menos saturado: la mezcla directa pasaba por un rosa parecido al magenta de los ejercicios */
    m.color=gr(lin('#f0a040').lerp(lin('#5b8cff'),f));m.emissive=gr(lin('#ff6a00').lerp(lin('#1f5bff'),f));m.emissiveIntensity=.45;}
  if(state==='an'){m.color=lin('#4f8df5');m.emissive=lin('#1457ff');m.emissiveIntensity=.12;}
  /* B11.7: color propio de una pieza de la médula por niveles: «mc» + hex */
  if(/^mc[0-9a-f]{6}$/.test(state||'')){const c='#'+state.slice(2);m.color=lin(c);m.emissive=lin(c);m.emissiveIntensity=.2;}
  /* B11.8: color plano de una pieza de los pares craneales: «pc» + hex (sin la textura del tejido) */
  if(/^p[ct][0-9a-f]{6}$/.test(state||'')){const c='#'+state.slice(2);m.color=lin(c);m.emissive=lin(c);m.emissiveIntensity=state.slice(2)==='7d838d'?.12:.45;/* gris de «lo que falla»: casi sin brillo propio para no lavarse a blanco */if(m.isMeshPhysicalMaterial){m.sheen=0;}if(state[1]==='t')m.userData.semi2=true;}/* «pc»: color plano; «pt»: color plano semitransparente (territorio que taparía el nervio) */
  if(state==='memb'){m.userData.memb=true;}
  if(state==='semi'){m.userData.semi=true;}
  if(state==='ghost'){m.emissive=lin(acento3D());m.emissiveIntensity=.25;m.userData.ghost=true;}
  MAT[key]=m;syncMat(m,key);return m;
}
const XRAY_SYS=['muscular','fascia','piel'];/* en la mujer la piel también se aclara en rayos X */let xray=false;
function syncMat(m,key){const [k,,st]=key.split('|');const s=SYS[k];let op=m.userData.ghost?.32:s.op;if(m.userData.memb)op=Math.min(op,.2);if(m.userData.exf)op=Math.min(op,m.userData.exo||.15);if(m.userData.semi)op=Math.min(op,.42);if(m.userData.semi2)op=Math.min(op,.3);if(xray&&XRAY_SYS.includes(BS(k))&&!st)op=Math.min(op,.14);m.opacity=op;m.transparent=op<.99||!!m.userData.area;m.depthWrite=op>=.99;if(studio&&BS(k)==='piel'&&!clipArr.length){m.transparent=true;m.depthWrite=false;}
  const want=clipArr.length?THREE.DoubleSide:m.userData.baseSide;if(m.side!==want){m.side=want;m.needsUpdate=true;}}
function syncAllMats(){for(const key in MAT) syncMat(MAT[key],key);}
const autoLite=(navigator.deviceMemory&&navigator.deviceMemory<=3)||((navigator.hardwareConcurrency||8)<=4&&matchMedia('(pointer:coarse)').matches);
let lite=store.get('lite',null);if(lite===null)lite=!!autoLite;
function setLite(on){lite=on;if(typeof SHD!=='undefined'&&SHD.base)setTimeout(()=>{try{shadowsSetup();aoSetup();}catch(_){}},0);if(typeof DPR_CUR!=='undefined')DPR_CUR=0;store.set('lite',on);LITE_U.value=on?1:0;renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,on?1.5:2));if(typeof NIT!=='undefined'&&NIT)NIT.q=false;if(on){autoHR=false;store.set('autoHR',false);const a=$('#autoHR');if(a)a.checked=false;}const c=$('#liteChk');if(c)c.checked=on;if(typeof resize==='function')resize();}
let studio=false;const hemi=scene.children.find(o=>o.isHemisphereLight);const LBASE=null;
function setStudio(on){studio=on;key.position.set(on?-1.2:1.4,on?2.8:2.6,on?2.4:2.6);STUDIO_U.value=on?1:0;ATLAS_U.value=on?1:0;stage.classList.toggle('studio',on);$('#studioBtn').setAttribute('aria-pressed',on);store.set('studio',on);
  if(hemi)hemi.intensity=on?0.06:(scene.environment?0.35:0.8);key.intensity=on?1.75:(scene.environment?0.85:1.15);rim.intensity=on?0.8:0.6;fill.intensity=on?0.14:0.35;camLight.intensity=on?0.17:0.25;
  rim.color.set(on?0xdbe6ff:0xc9dcff);rim2.intensity=on?0.5:0;renderer.toneMappingExposure=on?1.0:1.05;
  for(const k in MAT){MAT[k].envMapIntensity=(on?0.22:1)*(k.startsWith('oseo')?.55:.5);}syncAllMats();if(typeof applySystems==='function'&&meshes.length)applySystems();}
function setXray(on){xray=on;$('#xrayBtn').setAttribute('aria-pressed',on);syncAllMats();}

