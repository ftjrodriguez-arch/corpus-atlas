/* Motor de «Disecar» (Corpus Atlas): una pantalla para explorar cualquier órgano pieza a pieza. El órgano va en datos; aquí no hay nada de anatomía.
   Página: disecar/index.html?o=<id>&lang=es|en&tema=oscuro|claro[&embed=1]     Órgano: disecar/<id>.js, que llama una vez a DIS.organo({
     id, titulo:[es,en],
     modelos:['ruta.glb',…]            GLB con Draco; D.m['nombre'] = malla de cada nodo (metros, Y arriba, +Z delante, izquierda del cuerpo = +X)
     fichas:'<id>.json'                {fichas:{idPieza:{la,que,funcion,rel,clinica,cita,rev}},dentro:{idPieza:[ficha con es/en…]}} (lo hace tools/disecar/fichas.js)
     glsl:{def:'vec3 trDef(vec3 p){…}',u:{…}}    deformación común (el latido); piezas con def:1
     prepara(D){…}                     una vez, con las mallas cargadas y antes de crear las piezas: arreglos de malla
     monta(D){…}                       una vez, con las piezas creadas
     grupos:[{id,t:[es,en],oculto:1}],
     piezas:[{id,g,t:[es,en],m:['malla',…],tej:'corazon',o:{color…},sep:[x,y,z],solido:1,fina:1,marco:1,def:1,ap:'id de abertura en la que se corta'}],
          sep = desplazamiento en metros con «Separar» al máximo · solido = malla cerrada (el corte se ve macizo) · fina = se toca con más holgura · marco = cuenta para encuadrar (2: solo en teléfono)
     conjuntos:[{id,g,t,p:[ids]}]      varias piezas que se eligen juntas desde la lista (una válvula entera)
     cam:[giro°,altura°]               vista inicial
     camAis:[giro,altura] en una pieza o un conjunto = desde dónde se mira al aislarla (si falta, no se gira)
     aberturas:[{id,t,n:[x,y,z],c:[inicio,fin],corta:[ids],quita:[ids],cam:[giro,altura],conj:1}]   «Abrir»: un plano (se conserva lo que cumple p·n+c>0) barre las piezas «corta»; «quita» se desvanecen; con «conj:1», en el teléfono cada conjunto de piezas (una válvula) lleva un solo rótulo
     funciona:[{id,t,dur,entra(D),pasos:[{t,x,c(cita),k:[a,b] tramo 0–1,cam?,marco?:[ids],ab?:'abertura',rot?:[{id,t,v}] rótulos}],cada(D,k,t),sale(D)}]
     variantes:[{id,gr:[es,en],t,x:[es,en],cam,ab:'abertura con la que empieza',fun:'id de funciona'}]   opcional: varias escenas en un órgano, con un selector. Cada pieza, conjunto, abertura o paso de «funciona» lleva va:'id'; la lista, el corte y el examen usan solo la escena puesta (?v=id para empezar por otra)
     En «funciona», tras(D,el,paso) opcional: añade algo al panel de texto. Un elemento con id «gra» (una gráfica) reserva su sitio en la pantalla.
     enlaces:[{t,msg:{…}}]             botones que avisan a la app (postMessage) para abrir otra escena
   }). La pantalla se dibuja solo cuando algo cambia. */
const DIS=(()=>{'use strict';
const Q=new URLSearchParams(location.search),ES=Q.get('lang')!=='en',EMB=Q.has('embed'),CLARO=Q.get('tema')==='claro',tx=a=>Array.isArray(a)?a[ES?0:1]:a&&typeof a==='object'?a[ES?'es':'en']:a||'',L=(e,i)=>ES?e:i;
const $=s=>document.querySelector(s),V3=THREE.Vector3,cl=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),mix=(a,b,k)=>a+(b-a)*k,ss=(a,b,x)=>{x=cl((x-a)/(b-a));return x*x*(3-2*x);},esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const QUIETO=matchMedia('(prefers-reduced-motion: reduce)').matches,TEL=()=>innerWidth<=760;
document.documentElement.lang=ES?'es':'en';
const I=(p)=>`<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${p}</svg>`,IC={
 lista:I('<path d="M4 6h16M4 12h16M4 18h10"/>'),x:I('<path d="M6 6l12 12M18 6L6 18"/>'),abrir:I('<path d="M12 4v16M9 6L3 8v8l6 2zM15 6l6 2v8l-6 2z"/>'),corte:I('<circle cx="6" cy="6.5" r="2.5"/><circle cx="6" cy="17.5" r="2.5"/><path d="M8.2 8L20 17M8.2 16L20 7"/>'),
 nombres:I('<path d="M4 7h9l4 5-4 5H4z"/><path d="M17 12h4"/>'),func:I('<path d="M3 12h4l2.5-6 4 12 2.5-6h5"/>'),exa:I('<path d="M8.5 9a3.5 3.5 0 1 1 5 3.2c-1 .5-1.5 1.2-1.5 2.3"/><path d="M12 18.2v.1"/><circle cx="12" cy="12" r="9.2"/>'),vista:I('<path d="M12 3l8 4.5v9L12 21l-8-4.5v-9zM12 12l8-4.5M12 12v9M12 12L4 7.5"/>'),
 sitio:I('<path d="M4 5v5h5"/><path d="M4.6 10A8 8 0 1 1 4 13.5"/>'),ojo:I('<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="2.8"/>'),noojo:I('<path d="M4 4l16 16M9.5 5.9A9 9 0 0 1 12 5.5c6 0 9.500 6.500 9.500 6.500a17 17 0 0 1-3 3.700M6 7.600A17 17 0 0 0 2.500 12S6 18.500 12 18.500a9 9 0 0 0 4-1"/>'),
 pliega:I('<path d="M6 9l6 6 6-6"/>'),play:I('<path d="M7 4.500l12 7.500-12 7.500z" fill="currentColor"/>'),pausa:I('<path d="M8 5v14M16 5v14" stroke-width="3"/>')};
/* ── escena: la misma luz de estudio y los mismos tejidos que los tráileres (trailers/motor.js), dibujados directamente en el lienzo para que vaya fluido en un teléfono ── */
const cv=$('#c'),R=new THREE.WebGLRenderer({canvas:cv,antialias:true,alpha:true,powerPreference:'high-performance',preserveDrawingBuffer:Q.has('qa')});R.outputEncoding=THREE.sRGBEncoding;R.toneMapping=THREE.ACESFilmicToneMapping;R.toneMappingExposure=(CLARO?1.06:.98)*.6;R.localClippingEnabled=true;R.shadowMap.enabled=true;R.shadowMap.type=THREE.PCFSoftShadowMap;R.setClearColor(0,0);
const S=new THREE.Scene(),C=new THREE.PerspectiveCamera(26,1,.01,10);{const pm=new THREE.PMREMGenerator(R);S.environment=pm.fromScene(new THREE.RoomEnvironment(),.04).texture;pm.dispose();}
const LU={k:new THREE.DirectionalLight(0xfff0e2,2.75),r1:new THREE.DirectionalLight(0xa9c9ff,CLARO?.7:1.05),r2:new THREE.DirectionalLight(0xffb088,CLARO?.7:1.1),f:new THREE.DirectionalLight(0xdfe8ff,CLARO?.9:.6)};for(const k in LU)S.add(LU[k],LU[k].target);LU.k.castShadow=true;LU.k.shadow.mapSize.set(2048,2048);LU.k.shadow.radius=4;LU.k.shadow.bias=-.0004;
const TEJ={musculo:['#9c2f27',.42,.5,90,.5],corazon:['#a5382e',.4,.7,140,.55],hueso:['#e2d6bc',.55,.12,260,.05],cartilago:['#cfdbe4',.35,.5,120,.03],arteria:['#b3261f',.36,.6,160,.2],vena:['#34508f',.4,.55,160,.2],nervio:['#e4c25a',.42,.45,240,.25],
 valva:['#e9d5bd',.38,.6,300,.25],cuerda:['#f3e7cf',.34,.6,300,.15],cerebro:['#d6a79a',.36,.75,170,.3],sustancia_blanca:['#efe3d3',.42,.5,220,.25],rinon:['#8c3b30',.36,.75,170,.35],corteza:['#a24a3b',.45,.5,260,.45],medula:['#7a2a2c',.42,.55,300,.5],pelvis:['#e3c08c',.38,.6,160,.2],organo:['#a5584a',.38,.65,120,.35],pulmon:['#c98f8c',.45,.5,220,.45],grasa:['#e6bd63',.4,.6,130,.5],membrana:['#c98f7a',.4,.6,1,.3]};
const lin=c=>new THREE.Color(c).convertSRGBToLinear();
/* corte macizo: donde se ve el dorso de una malla cerrada, el rayo ha entrado por un plano de corte; se calcula ese punto del plano y se pinta ahí. La profundidad
   es la del dorso: así la pared del fondo de una cavidad, que queda delante de él, se sigue viendo */
const CAPA=`bool capa(vec3 p,out vec3 q,out vec3 n){float s=0.;n=vec3(0.,0.,1.);
#if NUM_CLIPPING_PLANES > 0
 for(int i=0;i<NUM_CLIPPING_PLANES;i++){vec4 pl=clippingPlanes[i];float d=dot(pl.xyz,p),e=d>1e-9?-pl.w/d:-1.;if(e>s&&e<1.){s=e;n=-pl.xyz;}}
#endif
 q=p*s;return s>0.;}`;
const SH=`uniform float uEsc,uRel,uCal,uOp,uGlK,uApa;uniform vec3 uCor,uGl,uOff;varying vec3 vPo;
float h31(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float n31(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fb(vec3 p){return n31(p)*.55+n31(p*2.1+3.7)*.28+n31(p*4.3+9.1)*.17;}`;
const D={m:{},p:{},S,C,R,V3,cl,mix,ss,ES,tx,lin,fx:{},u:{uT:{value:0}},CLARO};let O=null;
/* material de un tejido; o: color, corte, rug, humedo, esc, rel, calor, solido, def, vc, u, frag, luz, fdef */
D.mat=(tej,o={})=>{const t=TEJ[tej]||TEJ.organo,m=new THREE.MeshPhysicalMaterial({color:lin(o.color||t[0]),roughness:o.rug??t[1],clearcoat:(o.humedo??t[2])*.42,clearcoatRoughness:.4,side:THREE.DoubleSide,envMapIntensity:CLARO?.62:.46,vertexColors:!!o.vc,clipShadows:true,
  /* siempre con mezcla propia: opaca y transparente usan el mismo programa y no hay parones al desvanecer una pieza */blending:THREE.CustomBlending,blendSrc:THREE.SrcAlphaFactor,blendDst:THREE.OneMinusSrcAlphaFactor,blendSrcAlpha:THREE.OneFactor,blendDstAlpha:THREE.OneMinusSrcAlphaFactor});
 const u=m.userData.u={uEsc:{value:o.esc??t[3]},uRel:{value:o.rel??t[4]},uCal:{value:(o.calor??.35)*(CLARO?.5:1)},uOp:{value:1},uApa:{value:0},uCor:{value:lin(o.corte||o.color||t[0])},uGl:{value:lin(CLARO?'#ff9350':'#ffb27a')},uGlK:{value:0},uOff:{value:new V3()}};
 const def=o.def&&O.glsl;m.userData.o=o;
 m.onBeforeCompile=s=>{Object.assign(s.uniforms,u,{uT:D.u.uT},def?O.glsl.u:{},o.u||{});
  s.vertexShader='varying vec3 vPo;uniform float uT;\n'+(def?O.glsl.def+'\n':'')+s.vertexShader.replace('#include <begin_vertex>',`vec3 transformed=vec3(position);vPo=position;${def?'transformed=trDef(transformed);':''}`);
  s.fragmentShader='uniform float uT;\n'+SH+(o.fdef||'')+'\n'+s.fragmentShader.replace('#include <clipping_planes_pars_fragment>','#include <clipping_planes_pars_fragment>\n'+CAPA)
   .replace('#include <clipping_planes_fragment>',`#include <clipping_planes_fragment>
    bool esCapa=false;vec3 cq,cn;
    ${o.solido?`if(!gl_FrontFacing){esCapa=capa(-vViewPosition,cq,cn);if(!esCapa&&uOp<.996)discard;}`:''}`)
   .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
    {vec3 q=vPo*uEsc;float e=.35,a=fb(q);vec3 g=vec3(fb(q+vec3(e,0,0))-a,fb(q+vec3(0,e,0))-a,fb(q+vec3(0,0,e))-a)/e;float lej=smoothstep(.9,.05,length(fwidth(q)));normal=normalize(normal-(viewMatrix*vec4(g,0.)).xyz*uRel*lej);}`)
   .replace('#include <color_fragment>',`#include <color_fragment>
    {float a=fb(vPo*uEsc*.33),b=fb(vPo*uEsc*.09+5.);diffuseColor.rgb*=${tej==='hueso'||tej==='cartilago'?'mix(.93,1.05,a)':'mix(.74,1.2,a)'}*mix(.85,1.13,b);${o.frag||''}}`)
   .replace('#include <roughnessmap_fragment>','float roughnessFactor=clamp(roughness*mix(.92,1.25,fb(vPo*uEsc*.6+2.)),.12,1.);')
   .replace('#include <output_fragment>',`{vec3 nv=normalize(vViewPosition);float fr=pow(1.-clamp(abs(dot(nv,normal)),0.,1.),3.);outgoingLight+=diffuseColor.rgb*vec3(1.,.34,.22)*fr*uCal;${o.luz||''}
    if(esCapa){vec3 w=(vec4(cq,0.)*viewMatrix).xyz+cameraPosition-uOff;float a=fb(w*vec3(700.,520.,700.)),b=fb(w*150.+3.);outgoingLight=uCor*(.62+.5*max(dot(cn,normalize(vec3(-.5,.6,.8))),0.))*(.72+.5*a)*(.86+.28*b);}
    outgoingLight*=1.-.62*uApa;float br=esCapa?.35:.22+1.5*pow(1.-clamp(abs(dot(nv,normal)),0.,1.),1.6);float lu=dot(outgoingLight,vec3(.3,.5,.2));outgoingLight=mix(outgoingLight,uGl*vec3(1.,.66,.4)*(lu*1.15+.15),min(.88,uGlK*1.8));outgoingLight+=uGl*uGlK*br*.7;}
    if(uOp<.996){float fr=pow(1.-clamp(abs(dot(normalize(vViewPosition),normal)),0.,1.),1.7);diffuseColor.a*=esCapa?uOp:uOp*(.3+1.9*fr);outgoingLight=min(outgoingLight,vec3(.7));}
    #include <output_fragment>`);};
 m.customProgramCacheKey=()=>'d'+tej+(def?'d':'')+(o.solido?'s':'')+(o.vc?'v':'')+(o.frag||'')+(o.luz||'')+(o.fdef||'');
 return m;};
/* materiales auxiliares por pieza: sombra (con la deformación) y toque (número de pieza o profundidad en colores) */
const EMP='vec4 emp(float v){vec4 r=fract(v*vec4(1.,255.,65025.,16581375.));return r-r.yzww*vec4(1./255.,1./255.,1./255.,0.);}',uModo={value:0};
const matToque=(n,p)=>{const d=p.def&&O.glsl;return new THREE.ShaderMaterial({side:THREE.DoubleSide,clipping:true,uniforms:{...(d?O.glsl.u:{}),uN:{value:new THREE.Vector2((n&255)/255,(n>>8)/255)},uModo},vertexShader:`#include <clipping_planes_pars_vertex>\n${d?O.glsl.def:''}\nvarying vec3 vV;void main(){vec4 mvPosition=modelViewMatrix*vec4(${d?'trDef(position)':'position'},1.);vV=mvPosition.xyz;gl_Position=projectionMatrix*mvPosition;\n#include <clipping_planes_vertex>\n}`,
 fragmentShader:`uniform vec2 uN;uniform float uModo;uniform mat4 projectionMatrix;varying vec3 vV;\n#include <clipping_planes_pars_fragment>\n${CAPA}\n${EMP}\nvoid main(){\n#include <clipping_planes_fragment>\nfloat z=gl_FragCoord.z;${p.solido?'vec3 q,n;if(!gl_FrontFacing&&capa(vV,q,n)){vec4 c=projectionMatrix*vec4(q,1.);z=clamp(c.z/c.w*.5+.5,0.,1.);}':''}gl_FragColor=uModo>.5?emp(min(z,.9999999)):vec4(uN,0.,1.);}`});};
const matSombra=()=>{const m=new THREE.MeshDepthMaterial({depthPacking:THREE.RGBADepthPacking,side:THREE.DoubleSide});m.onBeforeCompile=s=>{Object.assign(s.uniforms,O.glsl.u);s.vertexShader=O.glsl.def+'\n'+s.vertexShader.replace('#include <begin_vertex>','vec3 transformed=trDef(vec3(position));');};return m;};
/* ── estado ── */
const E={sep:0,ab:null,abK:0,abQ:0,corte:null,nombres:false,sel:null,aisl:null,mover:null,modo:null,hov:null},ord=[],conj={};
const cam={o:new V3(),y:0,p:0,d:.6,x0:0,y0:0},ir={};/* destino de la cámara */
let sucio=true,mov=0,sombra=true,W=1,H=1,esc_=1,lento=0;const pide=()=>{sucio=true;};D.pide=pide;D.E=E;D.cam=cam;
/* escenas (variantes): lo que no es de la escena puesta no existe para nadie */let VA=null;const en=p=>!VA||!p.va||p.va===VA.id,abes=()=>O.aberturas.filter(en);
const quita=p=>E.ab&&E.ab.quita&&E.ab.quita.includes(p.id);
/* visibilidad y transparencia que le tocan a cada pieza; el motor las alcanza poco a poco */
function meta(p){if(!en(p))return 0;if(D.fuerza&&D.fuerza[p.id]!==undefined)return D.fuerza[p.id];if(E.modo==='fun')return p.oculta?0:quita(p)?0:p.fan?.22:1;if(p.oculta||E.aisl&&!E.aisl.has(p.id))return 0;if(quita(p))return 0;return p.fan?.22:1;}
function pinta(p,a){const vis=a>.01;if(p.gr.visible!==vis)p.gr.visible=vis;if(!vis)return;const tr=a<.996;for(const m of p.mats){m.userData.u.uOp.value=a;m.depthWrite=a>.5;}p.tr=tr;for(const x of p.ms){x.castShadow=a>.6;if(!tr)x.renderOrder=0;}}
const _v=new V3(),lejos=1e3;
function coloca(){const s=E.sep,A=E.ab,k=E.abK;for(const p of ord){p.gr.position.copy(p.sep).multiplyScalar(s).add(p.mov);const u=p.gr.position;for(const m of p.mats)m.userData.u.uOff.value.copy(u);
  /* plano de «Abrir»: viaja con la pieza; plano de «Cortar»: fijo en el espacio */
  if(A&&A.n&&A.corta.includes(p.id)){p.pl[0].normal.copy(A.N);p.pl[0].constant=mix(A.c[0],A.c[1],k)-A.N.dot(u);}else{p.pl[0].normal.set(0,1,0);p.pl[0].constant=lejos;}
  if(E.corte){p.pl[1].normal.copy(E.corte.N);p.pl[1].constant=E.corte.c;}else{p.pl[1].normal.set(0,1,0);p.pl[1].constant=lejos;}}sombra=true;pide();}
/* ── encuadre: el sujeto ocupa la zona libre de paneles ── */
function zona(){let a=0,b=TEL()?58:70,c=W,d=H;const r=s=>{const e=$(s);return e&&!e.hidden&&e.offsetParent!==null||e&&!e.hidden&&getComputedStyle(e).position==='fixed'&&getComputedStyle(e).display!=='none'?e.getBoundingClientRect():null;};
 for(const s of ['#bar','#fun','#exa','#cor','#vis']){const q=r(s);if(q&&q.width>200)d=Math.min(d,q.top);}
 const f=r('#fic'),l=r('#lis'),g=O&&O.variantes&&r('#gra');if(g){if(TEL())b=Math.max(b,g.bottom+4);else c=g.left;}if(TEL()){if(f)d=Math.min(d,f.top);if(l)d=Math.min(d,Math.max(l.top,H*.4));}else{if(f)c=Math.min(c,f.left);if(l)a=l.right;}
 if(d-b<H*.25)d=b+H*.25;return {a,b,c,d};}
const ejes=(y,p)=>{const cy=Math.cos(y),sy=Math.sin(y),cp=Math.cos(p),sp=Math.sin(p);return {x:new V3(cy,0,-sy),y:new V3(-sy*sp,cp,-cy*sp),z:new V3(sy*cp,sp,cy*cp)};};
/* centro y distancia para que un conjunto de cajas quepa en la zona libre, vistas desde un giro y una altura */
function encuadra(ps,y,p,hol=VA&&VA.hol||1.1){const e=ejes(y,p),z=zona(),tv=Math.tan(C.fov*Math.PI/360),fw=(z.c-z.a)/H*tv,fh=(z.d-z.b)/H*tv,mn=[1e9,1e9,1e9],mx=[-1e9,-1e9,-1e9],P=[];
 for(const q of ps)for(let i=0;i<8;i++){const b=q.caja;_v.set(i&1?b.max.x:b.min.x,i&2?b.max.y:b.min.y,i&4?b.max.z:b.min.z).addScaledVector(q.sep,E.sep).add(q.mov);const w=[_v.dot(e.x),_v.dot(e.y),_v.dot(e.z)];P.push(w);for(let c=0;c<3;c++){mn[c]=Math.min(mn[c],w[c]);mx[c]=Math.max(mx[c],w[c]);}}
 const c=mn.map((a,i)=>(a+mx[i])/2);let d=.02;for(const w of P)d=Math.max(d,Math.abs(w[0]-c[0])*hol/fw+w[2]-c[2],Math.abs(w[1]-c[1])*hol/fh+w[2]-c[2]);
 return {o:new V3().addScaledVector(e.x,c[0]).addScaledVector(e.y,c[1]).addScaledVector(e.z,c[2]),d};}
D.encuadra=encuadra;
const visibles=()=>{const v=ord.filter(p=>meta(p)>.1),m=v.filter(p=>p.marco===1||p.marco&&TEL());return m.length?m:v;};
function vuela(o,seg=.8){Object.assign(ir,{de:{o:cam.o.clone(),y:cam.y,p:cam.p,d:cam.d},a:{o:(o.o||cam.o).clone(),y:o.y??cam.y,p:o.p??cam.p,d:o.d??cam.d},t:0,T:QUIETO?.001:seg});let dy=ir.a.y-ir.de.y;dy=Math.atan2(Math.sin(dy),Math.cos(dy));ir.a.y=ir.de.y+dy;pide();}
const RAD=Math.PI/180;function vista(g,a,ps,hol){const y=g*RAD,p=a*RAD;vuela({y,p,...encuadra(ps||visibles(),y,p,hol)});}
D.vista=vista;D.vuela=vuela;
const LIM=89.4*RAD;
function camara(){const e=ejes(cam.y,cam.p);C.position.copy(cam.o).addScaledVector(e.z,cam.d);C.matrixWorld.makeBasis(e.x,e.y,e.z).setPosition(C.position);C.matrix.copy(C.matrixWorld);C.matrix.decompose(C.position,C.quaternion,C.scale);C.near=Math.max(.002,cam.d*.04);C.far=cam.d*4+1.2;C.aspect=W/H;
 const z=zona(),x=(z.a+z.c)/2-W/2,y=(z.b+z.d)/2-H/2;if(cam.x0===null){cam.x0=x;cam.y0=y;}else{const k=QUIETO?1:.18;cam.x0+=(x-cam.x0)*k;cam.y0+=(y-cam.y0)*k;if(Math.abs(x-cam.x0)+Math.abs(y-cam.y0)>.5)pide();}
 C.setViewOffset(W,H,-cam.x0,-cam.y0,W,H);C.updateMatrixWorld();
 const d=Math.max(cam.d,.12),pon=(l,a,b,c)=>{l.target.position.copy(cam.o);l.position.copy(cam.o).addScaledVector(e.x,a*d).addScaledVector(e.y,b*d).addScaledVector(e.z,c*d);l.target.updateMatrixWorld();};pon(LU.k,-.75,.95,.75);pon(LU.r1,1.05,.45,-.9);pon(LU.r2,-1.1,.05,-.8);pon(LU.f,.6,-.35,1);
 const r=Math.min(.5*d,.3),sc=LU.k.shadow.camera;sc.left=sc.bottom=-r;sc.right=sc.top=r;sc.near=.01;sc.far=d*3;sc.updateProjectionMatrix();LU.k.shadow.normalBias=r*.005;}
/* ── bucle: solo dibuja si algo ha cambiado ── */
let ant=0;const anim=[];/* {f(dt)→sigue} */
D.anima=f=>{anim.push(f);pide();};
function paso(dt){let vivo=false;const f=F.f;
 if(E.modo==='fun'&&f&&(F.on||F.k!==F.kv)){D.u.uT.value+=dt;if(F.on){F.k+=dt/f.dur;if(F.tope&&F.k>=F.tope){F.k=F.tope;F.on=false;}if(F.k>=1)F.k-=1;}F.kv=F.k;funPinta();f.cada(D,F.k,D.u.uT.value,f.pasos[Math.max(0,F.j)]);vivo=true;}
 if(ir.a){ir.t+=dt;const k=ss(0,1,ir.t/ir.T);cam.o.lerpVectors(ir.de.o,ir.a.o,k);cam.y=mix(ir.de.y,ir.a.y,k);cam.p=mix(ir.de.p,ir.a.p,k);cam.d=Math.exp(mix(Math.log(ir.de.d),Math.log(ir.a.d),k));if(ir.t>=ir.T)ir.a=null;vivo=true;}
 if(iner.x||iner.y){cam.y-=iner.x*dt;cam.p=cl(cam.p+iner.y*dt,-LIM,LIM);const f=Math.exp(-dt*5);iner.x*=f;iner.y*=f;if(Math.hypot(iner.x,iner.y)<.03)iner.x=iner.y=0;vivo=true;}
 for(let i=anim.length-1;i>=0;i--){if(!anim[i](dt))anim.splice(i,1);vivo=true;}
 if(E.ab&&E.abK!==E.abQ||E.abQ===0&&E.abK>0){const v=QUIETO?1:dt/1.1;E.abK=E.abQ>E.abK?Math.min(E.abQ,E.abK+v):Math.max(E.abQ,E.abK-v);if(E.abK===0&&E.abQ===0)E.ab=null;coloca();vivo=true;}
 for(const p of ord){const a=meta(p);if(p.op!==a){const v=QUIETO?1:dt/.35;p.op=a>p.op?Math.min(a,p.op+v):Math.max(a,p.op-v);pinta(p,p.op);sombra=true;vivo=true;}
  const b=E.sel&&E.sel.has(p.id)?1:E.hov===p.id?.45:0,ap=E.sel&&E.modo!=='fun'&&!E.sel.has(p.id)&&D.apaga?.8:0;if(Math.abs(p.br-b)>.004||Math.abs(p.ap-ap)>.004){const v=QUIETO?1:1-Math.exp(-dt*12);p.br+=(b-p.br)*v;p.ap+=(ap-p.ap)*v;if(Math.abs(p.br-b)<=.004)p.br=b;if(Math.abs(p.ap-ap)<=.004)p.ap=ap;for(const m of p.mats){m.userData.u.uGlK.value=p.br*(CLARO?.5:.42)+(p.luz||0);m.userData.u.uApa.value=p.ap;}vivo=true;}}
 return vivo;}
D.luz=(id,k,c)=>{const p=D.p[id];if(!p)return;p.luz=k;for(const m of p.mats){m.userData.u.uGlK.value=p.br*.42+k;if(c)m.userData.u.uGl.value.copy(lin(c));}pide();};
function cuadro(n){requestAnimationFrame(cuadro);const dt=Math.min(.05,(n-ant)/1000);const seguido=n-ant<60;ant=n;const vivo=paso(dt);if(vivo)pide();if(!sucio){if(mov&&n-mov>140){mov=0;if(esc_<1){esc_=1;mide();}if(E.nombres)ancla();etiq();}return;}
 sucio=false;if(vivo||arr){mov=n;/* si va lento, baja la resolución mientras se mueve; al parar, vuelve a la completa */if(seguido){lento=lento*.9+(n-(cuadro.a||n))*.1;if(lento>34&&esc_>.55&&n-(cuadro.b||0)>400){esc_*=.8;cuadro.b=n;lento=20;mide();}}}else mov=n;cuadro.a=n;
 S.updateMatrixWorld();camara();for(const p of ord)if(p.tr&&p.gr.visible){/* las transparentes, de atrás adelante */const o=100-p.caja.getCenter(_v).add(p.gr.position).distanceTo(C.position)*10;for(const x of p.ms)x.renderOrder=o;}LU.k.shadow.needsUpdate=true;R.shadowMap.autoUpdate=true;R.render(S,C);if(E.nombres&&(!etiq.t||n-etiq.t>220)){etiq.t=n;ancla();}etiq();D.nd=(D.nd||0)+1;}
function mide(){W=innerWidth;H=innerHeight;R.setPixelRatio(Math.min(devicePixelRatio||1,2)*esc_);R.setSize(W,H,false);pide();}
/* ── toque: se dibuja un cuadrito alrededor del dedo con el número de cada pieza y se elige la más cercana (las finas ganan por poco) ── */
let rt=null;function cuadrito(w,h){if(!rt||rt.width!==w||rt.height!==h){if(rt)rt.dispose();rt=new THREE.WebGLRenderTarget(w,h,{minFilter:THREE.NearestFilter,magFilter:THREE.NearestFilter});}return rt;}
function numeros(w,h,modo){const t=cuadrito(w,h),b=new Uint8Array(w*h*4),sw=[];for(const p of ord)if(p.gr.visible)for(const x of p.ms){sw.push(x,x.material);x.material=p.op<.5?mudo:x.userData.toque;}for(const x of D.extra||[]){sw.push(x,x.material);x.material=mudo;}uModo.value=modo;const e=S.environment,sm=R.shadowMap.autoUpdate;R.shadowMap.autoUpdate=false;R.setRenderTarget(t);R.setClearColor(0,0);R.clear();R.render(S,C);R.readRenderTargetPixels(t,0,0,w,h,b);R.setRenderTarget(null);R.shadowMap.autoUpdate=sm;for(let i=0;i<sw.length;i+=2)sw[i].material=sw[i+1];return b;}
const mudo=new THREE.MeshBasicMaterial({visible:false});
function toca(x,y,r){S.updateMatrixWorld();camara();const n=r*2+1;C.setViewOffset(W,H,x-r-cam.x0,y-r-cam.y0,n,n);const b=numeros(n,n,0);let mj=null,md=1e9;for(let j=0;j<n;j++)for(let i=0;i<n;i++){const k=(j*n+i)*4,id=b[k]+b[k+1]*256;if(!id||!b[k+3])continue;const p=ord[id-1],d=Math.hypot(i-r,j-r)-(p.fina?r*.55:0);if(d<md){md=d;mj=p;}}pide();return mj;}
/* ── nombres: el punto de cada pieza es el píxel suyo que se ve, el más cercano al centro de lo que se ve de ella ── */
let anc=[];const DE=new V3(1,1/255,1/65025);
function ancla(){const w=Math.round(W/3),h=Math.round(H/3);S.updateMatrixWorld();camara();const N=numeros(w,h,0),Z=numeros(w,h,1),A={},z=zona();/* conj:1 en una abertura: en teléfono las piezas de un conjunto llevan un solo nombre y ningún rótulo las tapa */const cj=[],nc={};if(TEL()&&E.ab&&E.ab.conj)for(const c of Object.values(conj)){const k=D.p[c.p[0]].n;nc[k]=c;for(const i of c.p)cj[D.p[i].n]=k;}const re=n=>cj[n]||n;tapa.cj=cj;for(let i=0;i<w*h;i++){const n=re(N[i*4]+N[i*4+1]*256);if(!n||!N[i*4+3])continue;const x=i%w,y=(i/w)|0;const a=A[n]||(A[n]={n:0,x:0,y:0,d:1e9});a.n++;a.x+=x;a.y+=y;}
 for(const k in A){A[k].x/=A[k].n;A[k].y/=A[k].n;}
 for(let i=0;i<w*h;i++){const n=re(N[i*4]+N[i*4+1]*256),a=A[n];if(!n||!a)continue;const x=i%w,y=(i/w)|0;/* mejor un punto rodeado de la misma pieza que uno del borde */let bo=0;for(const o of [-2,2,-2*w,2*w]){const j=i+o;if(j<0||j>=w*h||re(N[j*4]+N[j*4+1]*256)!==n)bo+=3;}const d=Math.hypot(x-a.x,y-a.y)+bo;if(d<a.d){a.d=d;a.i=i;}}
 const mx=TEL()?8:18,L=Object.entries(A).map(([n,a])=>({p:ord[n-1],a,c:nc[n]})).filter(o=>o.a.n>(o.p.fina?6:26)&&(!D.sinNombre||!D.sinNombre(o.p))).map(o=>{const i=o.a.i,x=(i%w+.5)*3,y=H-((i/w|0)+.5)*3;return {...o,x,y};}).filter(o=>o.x>z.a&&o.x<z.c&&o.y>z.b-10&&o.y<z.d).sort((a,b)=>b.a.n*(b.p.fina?6:1)-a.a.n*(a.p.fina?6:1)).slice(0,mx);
 tapa.N=N;tapa.w=w;tapa.h=h;anc=L.map(o=>{const j=o.a.i*4,pz=Z[j]/255+Z[j+1]/65025+Z[j+2]/16581375;const v=new V3(o.x/W*2-1,1-o.y/H*2,pz*2-1).unproject(C).sub(o.p.gr.position);return {p:o.p,v,c:o.c};});}
const etq=$('#et');etq.innerHTML='<svg aria-hidden="true"></svg>';const boton=new Map();
/* cuánto del órgano quedaría debajo de un rótulo (0–1), con la última imagen de números */
function tapa(x,y,w,hh){const q=tapa;if(!q.N)return 0;let n=0;for(let a=0;a<5;a++)for(let b=0;b<3;b++){const i=((x+w*(a+.5)/5)/3)|0,j=((H-(y+hh*((b+.5)/3-.5)))/3)|0;if(i>=0&&j>=0&&i<q.w&&j<q.h&&q.N[(j*q.w+i)*4+3])n+=q.cj&&q.cj[q.N[(j*q.w+i)*4]+q.N[(j*q.w+i)*4+1]*256]?60:1;}return n/15;}
function rotulo(i,id){let bt=boton.get(id);if(!bt){bt=document.createElement('button');bt.type='button';bt.onclick=()=>D.p[id]?elige([id]):conj[id]&&elige(conj[id].p);etq.append(bt);boton.set(id,bt);}bt.hidden=false;if(bt.textContent!==i.a.n)bt.textContent=i.a.n;return bt;}
function etiq(){const on=E.nombres&&!E.modo||D.rotulos;if(!on){if(etq.dataset.v){etq.dataset.v='';etq.firstChild.innerHTML='';for(const b of boton.values())b.hidden=true;}return;}etq.dataset.v=1;
 const z=zona(),lista=D.rotulos?D.rotulos().map(r=>({p:r,v:r.v,n:tx(r.t)})):anc.map(a=>({p:a.p,v:a.v,n:tx((a.c||a.p).t),c:a.c}));const it=[];for(const a of lista){_v.copy(a.v);if(a.p.gr)_v.add(a.p.gr.position);_v.project(C);if(_v.z>1)continue;it.push({a,x:(_v.x+1)/2*W,y:(1-_v.y)/2*H});}
 if(!it.length){etq.firstChild.innerHTML='';for(const b of boton.values())b.hidden=true;return;}
 const m=[...it].sort((a,b)=>a.x-b.x),half=Math.ceil(m.length/2),lado=[m.slice(0,half),m.slice(half)],alto=TEL()?42:36;let s='';const usa=new Set();
 const xs=it.map(i=>i.x),x0=Math.min(...xs),x1=Math.max(...xs);
 /* en el teléfono el órgano llena el ancho: cada rótulo busca el sitio más cercano en un lateral donde no tape ningún punto señalado ni otro rótulo; si no lo hay, no sale */
 if(TEL()){const pu=[];for(const i of it.sort((a,b)=>a.y-b.y)){const id=i.a.c?i.a.c.id:i.a.p.id||i.a.n,bt=rotulo(i,id),w=bt.offsetWidth,hh=Math.max(bt.offsetHeight,30);let m=1e9,g=null;for(const l of [0,1]){const X=l?z.c-w-6:z.a+6;for(let y=z.b+hh/2+4;y<z.d-hh/2-4;y+=5){if(it.some(q=>q.x>X-7&&q.x<X+w+7&&Math.abs(q.y-y)<hh/2+7)||pu.some(q=>X<q.X+q.w+5&&q.X<X+w+5&&Math.abs(q.y-y)<(hh+q.hh)/2+4))continue;const c=Math.hypot(cl(i.x,X,X+w)-i.x,y-i.y)+110*tapa(X,y,w,hh)+(pu.some(q=>{for(let t=.1;t<1;t+=.1){const u=i.x+(cl(i.x,X,X+w)-i.x)*t,v=i.y+(y-i.y)*t;if(u>q.X-2&&u<q.X+q.w+2&&Math.abs(v-q.y)<q.hh/2+2&&(Math.abs(v-y)>hh/2||u<X||u>X+w))return true;}return false;})?80:0)+(bt.l===l?-14:0)+(Math.abs((bt.Y||0)-y)<6?-8:0);if(c<m){m=c;g={X,y,w,hh,l};}}}
   if(!g||m>400){bt.hidden=true;continue;}usa.add(id);pu.push(g);bt.l=g.l;bt.Y=g.y;bt.style.transform=`translate(${g.X.toFixed(1)}px,${(g.y-bt.offsetHeight/2).toFixed(1)}px)`;const e=cl(i.x,g.X,g.X+w),f=i.y<g.y-hh/2?g.y-hh/2:i.y>g.y+hh/2?g.y+hh/2:i.y,ex=f===i.y?(i.x<g.X?g.X:g.X+w):e;s+=`<path d="M${i.x.toFixed(1)} ${i.y.toFixed(1)}L${ex.toFixed(1)} ${f.toFixed(1)}"/><circle cx="${i.x.toFixed(1)}" cy="${i.y.toFixed(1)}" r="2.8"/>`;}}
 else lado.forEach((q,l)=>{q.sort((a,b)=>a.y-b.y);const a=z.b+18,b=z.d-22,al=Math.min(alto,(b-a)/Math.max(1,q.length));let u=a-al;for(const i of q){i.Y=Math.max(i.y,u+al);u=i.Y;}let top=b;for(let k=q.length-1;k>=0;k--){if(q[k].Y>top)q[k].Y=top;top=q[k].Y-al;}
  for(const i of q){const id=i.a.p.id||i.a.n,bt=rotulo(i,id);usa.add(id);const w=bt.offsetWidth,hh=bt.offsetHeight;const X=l?Math.min(z.c-w-(TEL()?6:18),Math.max(x1+46,i.x+30)):Math.max(z.a+(TEL()?6:18),Math.min(x0-46-w,i.x-30-w));bt.style.transform=`translate(${X.toFixed(1)}px,${(i.Y-hh/2).toFixed(1)}px)`;const e=l?X:X+w;s+=`<path d="M${i.x.toFixed(1)} ${i.y.toFixed(1)}L${e.toFixed(1)} ${i.Y.toFixed(1)}"/><circle cx="${i.x.toFixed(1)}" cy="${i.y.toFixed(1)}" r="2.8"/>`;}});
 for(const [k,b] of boton)if(!usa.has(k))b.hidden=true;etq.firstChild.innerHTML=s;}
/* ── gestos: girar, desplazar, acercar, tocar, mover una pieza ── */
const pt=new Map(),iner={x:0,y:0};let arr=null,pinza=0,larga=0,ult=0;
const cerca=()=>TEL()||matchMedia('(pointer:coarse)').matches?15:6;
function pz(e){return toca(e.clientX,e.clientY,e.pointerType==='touch'?15:5);}
function agarra(p,e){arr={t:'pieza',p,x:e.clientX,y:e.clientY,mv:true};cv.className='mv';if(!E.sel||!E.sel.has(p.id))elige([p.id],1);if(navigator.vibrate&&e.pointerType==='touch')navigator.vibrate(12);}
cv.addEventListener('pointerdown',e=>{cv.setPointerCapture(e.pointerId);pt.set(e.pointerId,{x:e.clientX,y:e.clientY});iner.x=iner.y=0;ir.a=null;clearTimeout(larga);document.body.classList.remove('tecla');
 if(pt.size===2){const [a,b]=[...pt.values()];pinza=Math.hypot(a.x-b.x,a.y-b.y);arr={t:'dos',x:(a.x+b.x)/2,y:(a.y+b.y)/2,mv:true};return;}
 arr={t:e.button===2||e.button===1||e.shiftKey?'pan':'gira',x:e.clientX,y:e.clientY,x0:e.clientX,y0:e.clientY,t0:performance.now(),mv:false};
 if(E.modo)return;if(E.mover&&arr.t==='gira'){const p=pz(e);if(p){agarra(p,e);return;}}
 if(arr.t==='gira'){const ev={clientX:e.clientX,clientY:e.clientY,pointerType:e.pointerType};larga=setTimeout(()=>{if(arr&&!arr.mv&&pt.size===1){const p=pz(ev);if(p)agarra(p,ev);}},420);}});
const pan=(dx,dy)=>{const e=ejes(cam.y,cam.p),k=2*cam.d*Math.tan(C.fov*Math.PI/360)/H;cam.o.addScaledVector(e.x,-dx*k).addScaledVector(e.y,dy*k);};
const acerca=f=>{cam.d=cl(cam.d*f,.035,2.4);pide();};
cv.addEventListener('pointermove',e=>{const q=pt.get(e.pointerId);if(!q){if(e.pointerType==='mouse'&&!arr)sobre(e);return;}q.x=e.clientX;q.y=e.clientY;if(!arr)return;
 if(arr.t==='dos'&&pt.size>=2){const [a,b]=[...pt.values()],d=Math.hypot(a.x-b.x,a.y-b.y),x=(a.x+b.x)/2,y=(a.y+b.y)/2;if(pinza)acerca(pinza/d);pinza=d;pan(x-arr.x,y-arr.y);arr.x=x;arr.y=y;pide();return;}
 const dx=e.clientX-arr.x,dy=e.clientY-arr.y;if(!arr.mv){if(Math.hypot(e.clientX-arr.x0,e.clientY-arr.y0)<(e.pointerType==='touch'?9:4))return;arr.mv=true;clearTimeout(larga);if(arr.t==='gira')cv.className='arr';pista(0);}
 arr.x=e.clientX;arr.y=e.clientY;
 if(arr.t==='pieza'){const x=ejes(cam.y,cam.p),g=E.sel&&E.sel.has(arr.p.id)?[...E.sel].map(i=>D.p[i]):[arr.p];const c=arr.p.caja.getCenter(new V3()).add(arr.p.gr.position).sub(C.position).dot(x.z),k=2*Math.abs(c)*Math.tan(C.fov*Math.PI/360)/H;for(const p of g)p.mov.addScaledVector(x.x,dx*k).addScaledVector(x.y,-dy*k);coloca();return;}
 if(arr.t==='pan')pan(dx,dy);else{const k=Math.PI*1.15/Math.min(W,H);cam.y-=dx*k;cam.p=cl(cam.p+dy*k,-LIM,LIM);const t=performance.now(),d=Math.max(8,t-(arr.tt||t-16))/1000;arr.tt=t;arr.vx=dx*k/d;arr.vy=dy*k/d;}pide();});
const suelta=e=>{clearTimeout(larga);if(!pt.has(e.pointerId))return;pt.delete(e.pointerId);const a=arr;if(pt.size===1){const q=[...pt.values()][0];arr={t:'gira',x:q.x,y:q.y,x0:q.x,y0:q.y,mv:true};pinza=0;return;}if(pt.size)return;arr=null;cv.className='';mov=performance.now();
 if(e.type==='pointercancel'||!a)return;if(a.t==='gira'&&a.mv&&a.tt&&performance.now()-a.tt<60&&!QUIETO){iner.x=cl(a.vx||0,-6,6);iner.y=cl(a.vy||0,-6,6);pide();}
 if(!a.mv&&a.t==='gira'){const p=pz(e),n=performance.now();if(E.modo==='exa'){exToca(p);return;}if(E.modo)return;if(p&&n-ult<330&&E.sel&&E.sel.has(p.id)){centra([p]);ult=0;return;}ult=n;if(p)elige([p.id]);else elige(null);}};
cv.addEventListener('pointerup',suelta);cv.addEventListener('pointercancel',suelta);cv.addEventListener('contextmenu',e=>e.preventDefault());
cv.addEventListener('wheel',e=>{e.preventDefault();ir.a=null;if(e.ctrlKey||Math.abs(e.deltaY)>=Math.abs(e.deltaX))acerca(Math.exp(cl(e.deltaY,-160,160)*(e.ctrlKey?.008:.0013)));},{passive:false});
let hT=0;function sobre(e){const n=performance.now();if(n-hT<70||E.modo||ir.a)return;hT=n;const p=toca(e.clientX,e.clientY,4),id=p?p.id:null;cv.className=p?(E.mover?'mv':'pz'):'';if(E.hov!==id){E.hov=id;pide();}cv.title=p?tx(p.t):'';}
cv.addEventListener('pointerleave',()=>{if(E.hov){E.hov=null;pide();}});
function centra(ps){vuela({...encuadra(ps,cam.y,cam.p,2.1)});}
/* ── elegir una pieza y su ficha ── */
let FI={fichas:{},dentro:{}};
const di=s=>{$('#sr').textContent=s;};
function elige(ids,callado,cual){E.sel=ids&&ids.length?new Set(ids):null;if(E.sel)for(const i of ids){const p=D.p[i];if(p.oculta){p.oculta=false;}if(E.aisl&&!E.aisl.has(i))E.aisl=null;}
 if(E.sel&&E.ab&&E.ab.quita&&ids.some(i=>E.ab.quita.includes(i)))abre(null);
 pista(0);lista(1);ficha(callado,cual);pide();}
D.elige=elige;
const secs=[['que','Qué es','What it is'],['funcion','Qué hace','What it does'],['rel','Con qué se relaciona','Relations'],['clinica','En la clínica','Clinical note']];
const cuerpo=f=>secs.map(([k,a,b])=>f[k]&&tx(f[k])?`<h3>${L(a,b)}</h3><p>${esc(tx(f[k]))}</p>`:'').join('');
const cita=f=>f.cita?`<p class="ci">${L('Fuente','Source')}: ${esc(f.cita)}.${f.rev?` <b class="rv">${L('Por revisar','To be reviewed')}</b>`:''}</p>`:'';
function ficha(callado,cual){const el=$('#fic');document.body.classList.toggle('ficha',!!E.sel);if(!E.sel){el.hidden=true;pide();return;}const ids=[...E.sel],c=cual&&conj[cual]||ids.length>1&&Object.values(conj).find(c=>c.p.length===ids.length&&c.p.every(i=>E.sel.has(i))),p=c||D.p[ids[0]],f=FI.fichas[p.id]||FI.fichas[p.f]||{},q=ids.map(i=>D.p[i]);
 const dentro=FI.dentro[p.id]||[],padre=!c&&Object.values(conj).find(k=>k.p.includes(p.id)),b=(a,t,pr)=>`<button class="b" data-a="${a}"${pr===undefined?'':` aria-pressed="${!!pr}"`}>${t}</button>`;
 el.innerHTML=`<button class="b x" data-a="cierra" aria-label="${L('Cerrar la ficha','Close')}">${IC.x}</button><h2>${esc(tx(p.t))}</h2><p class="la">${esc(f.la||'')}${f.la&&ES&&p.t[1]?' · ':''}${ES?`<span lang="en">${esc(p.t[1])}</span>`:''}</p>
 <div class="ac">${b('oculta',L('Ocultar','Hide'))}${b('aisla',L('Aislar','Isolate'),E.aisl)}${b('fan',L('Transparente','See-through'),q[0].fan)}${b('mueve',L('Mover','Move'),E.mover)}${b('centra',L('Acercar','Zoom in'))}</div>${cuerpo(f)||`<p>${L('Ficha en preparación.','Card in preparation.')}</p>`}${cita(f)}
 ${padre?`<details><summary>${esc(L('Forma parte de: ','Part of: ')+tx(padre.t))}</summary><button class="b" data-c="${padre.id}">${L('Elegir la pieza entera','Select the whole structure')}</button></details>`:''}
 ${dentro.map(d=>`<details><summary>${esc(tx(d))}</summary>${cuerpo(d)}${cita(d)}</details>`).join('')}`;
 el.hidden=false;el.scrollTop=0;if(!callado)di(tx(p.t));pide();}
$('#et').insertAdjacentHTML('afterend',`<header id="cab"><h1></h1><button class="b" id="bLis" aria-expanded="false" aria-controls="lis">${IC.lista}<span>${L('Piezas','Parts')}</span></button><div class="e"></div><button class="b" id="bCie" hidden>${IC.x}<span>${L('Volver al atlas','Back to the atlas')}</span></button></header><p id="pista"></p>
<section class="pan" id="lis" hidden aria-label="${L('Lista de piezas','List of parts')}"></section><section class="pan" id="fic" hidden aria-label="${L('Ficha','Card')}"></section>
<section class="pan cua" id="cor" hidden aria-label="${L('Plano de corte','Cutting plane')}"></section><section class="pan cua" id="vis" hidden aria-label="${L('Vistas','Views')}"></section><section class="pan cua" id="fun" hidden></section><section class="pan cua" id="exa" hidden></section>
<div id="bar" role="toolbar" aria-label="${L('Herramientas','Tools')}"><button class="b p" id="bAbr" aria-pressed="false">${IC.abrir}<span></span></button><div class="sep"><label for="rSep">${L('Separar','Separate')}</label><input type="range" id="rSep" min="0" max="100" value="0"></div>
<div class="t"><button class="b" id="bCor" aria-pressed="false">${IC.corte}<span>${L('Cortar','Cut')}</span></button><button class="b" id="bNom" aria-pressed="false">${IC.nombres}<span>${L('Nombres','Names')}</span></button><button class="b" id="bFun">${IC.func}<span>${L('Funciona','How it works')}</span></button><button class="b" id="bExa">${IC.exa}<span>${L('Examen','Quiz')}</span></button></div><button class="b" id="pliega" aria-label="${L('Esconder o mostrar los controles','Hide or show controls')}">${IC.pliega}</button></div>
<div id="lat"><button class="b" id="bVis" aria-label="${L('Vistas','Views')}" title="${L('Vistas','Views')}">${IC.vista}</button><button class="b" id="bSit" aria-label="${L('Todo a su sitio','Put everything back')}" title="${L('Todo a su sitio','Put everything back')}">${IC.sitio}</button></div>`);
$('#fic').addEventListener('click',e=>{const c=e.target.closest('[data-c]');if(c){elige(conj[c.dataset.c].p);return;}const b=e.target.closest('[data-a]');if(!b||!E.sel)return;const a=b.dataset.a,ids=[...E.sel],q=ids.map(i=>D.p[i]);
 if(a==='cierra')elige(null);else if(a==='oculta'){for(const p of q)p.oculta=true;const n=tx(q[0].t);elige(null);pista(ES?`${n}: oculta. Vuelve desde «Piezas» o con «Todo a su sitio».`:`${n}: hidden. Bring it back from “Parts” or with “Put everything back”.`,5);}
 else if(a==='aisla'){E.aisl=E.aisl?null:new Set(ids);ficha(1);const k=E.aisl&&(Object.values(conj).find(c=>c.p.length===ids.length&&c.p.every(i=>ids.includes(i)))||q[0]).camAis;if(k)vista(k[0],k[1],q,1.2);else vuela(encuadra(E.aisl?q:visibles(),cam.y,cam.p,1.2));}else if(a==='fan'){const f=!q[0].fan;for(const p of q)p.fan=f;ficha(1);}
 else if(a==='mueve'){E.mover=!E.mover;ficha(1);if(E.mover)pista(L('Arrastra cualquier pieza para moverla','Drag any part to move it'),5);}else if(a==='centra')centra(q);
 lista(1);pide();const n=$(`#fic [data-a="${a}"]`);if(n)n.focus({preventScroll:true});});
/* ── lista de piezas ── */
const sinA=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();let busca='';
function lista(quieta){const el=$('#lis');if(el.hidden)return;const y=el.scrollTop,q=sinA(busca.trim());let h=quieta&&$('#lis input')?null:`<div class="cb"><button class="b x" data-x aria-label="${L('Cerrar la lista','Close list')}">${IC.x}</button><h2>${L('Piezas','Parts')}</h2><input type="search" placeholder="${L('Buscar una pieza','Find a part')}" aria-label="${L('Buscar una pieza','Find a part')}" autocomplete="off"></div><div class="ls"></div>`;if(h){el.innerHTML=h;$('#lis input').value=busca;$('#lis input').oninput=e=>{busca=e.target.value;lista(1);};}
 let s='';for(const g of O.grupos){const it=[...Object.values(conj).filter(c=>c.g===g.id&&en(c)).map(c=>({c,t:c.t,ids:c.p})),...ord.filter(p=>p.g===g.id&&en(p)).map(p=>({t:p.t,ids:[p.id]}))].filter(i=>!q||sinA(i.t[0]+' '+i.t[1]+' '+tx(g.t)).includes(q));if(!it.length)continue;const vis=ord.some(p=>p.g===g.id&&en(p)&&!p.oculta);
  s+=`<div class="g"><span>${esc(tx(g.t))}</span><button class="oj" data-g="${g.id}" aria-pressed="${vis}" aria-label="${L('Mostrar u ocultar: ','Show or hide: ')}${esc(tx(g.t))}">${vis?IC.ojo:IC.noojo}</button></div>`;
  for(const i of it){const o=i.ids.every(k=>D.p[k].oculta),se=E.sel&&E.sel.size===i.ids.length&&i.ids.every(k=>E.sel.has(k));s+=`<div class="f${se?' s':''}${o?' o':''}"><button data-i="${i.ids.join()}"${i.c?` data-c="${i.c.id}"`:''}${i.c?' style="font-weight:600"':''}>${esc(tx(i.t))}</button><button class="oj" data-o="${i.ids.join()}" aria-pressed="${!o}" aria-label="${L('Mostrar u ocultar: ','Show or hide: ')}${esc(tx(i.t))}">${o?IC.noojo:IC.ojo}</button></div>`;}}
 if(EMB&&!q&&(O.enlaces||[]).length)s+=`<div class="enls"><div class="g"><span>${L('Ver también','See also')}</span></div>${O.enlaces.map((e,i)=>`<button class="b" data-enl="${i}">${esc(tx(e.t))}</button>`).join('')}</div>`;
 $('#lis .ls').innerHTML=s||`<p style="color:var(--mu)">${L('Ninguna pieza se llama así.','No part has that name.')}</p>`;el.scrollTop=y;}
$('#lis').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.enl){parent.postMessage({disecar:'ir',...O.enlaces[b.dataset.enl].msg},'*');return;}if(b.dataset.x!==undefined){panel('lis',false);$('#bLis').focus();return;}if(b.dataset.i){const ids=b.dataset.i.split(',');if(TEL())panel('lis',false);elige(ids,0,b.dataset.c);const q=ids.map(i=>D.p[i]);if(!E.aisl&&tapada(q)){for(const p of ord)if(!E.sel.has(p.id)&&(p.solido||p.marco)&&tapaA(p,q))p.fan=true;D.auto=true;}centra(q);return;}
 const t=b.dataset.g?ord.filter(p=>p.g===b.dataset.g&&en(p)):b.dataset.o?b.dataset.o.split(',').map(i=>D.p[i]):null;if(t){const v=t.some(p=>!p.oculta);for(const p of t)p.oculta=v;if(b.dataset.g&&!v&&O.alMostrar)O.alMostrar(D,b.dataset.g);if(E.sel&&t.some(p=>p.oculta&&E.sel.has(p.id)))elige(null);lista(1);pide();const k=b.dataset.g?`[data-g="${b.dataset.g}"]`:`[data-o="${b.dataset.o}"]`;const n=$('#lis '+k);if(n)n.focus({preventScroll:true});}});
/* una pieza elegida en la lista puede quedar detrás de otras: las que la tapan se vuelven transparentes */
let vistas_=null;function tapada(q){for(const p of ord){p._f=p.op;p.op=meta(p);/* como va a quedar, no como está a media transición */}S.updateMatrixWorld();const e=encuadra(q,cam.y,cam.p,2.1),g={o:cam.o.clone(),d:cam.d};cam.o.copy(e.o);cam.d=e.d;camara();const w=Math.round(W/4),h=Math.round(H/4);for(const p of q){pinta(p,1);p.op=p._f=1;}
 for(const p of ord)p.gr.visible=q.includes(p);const solo=numeros(w,h,0),fuera=new Set(),ve=new Map();let n=0,t0=0;for(let i=0;i<w*h;i++)if(solo[i*4]+solo[i*4+1]*256)n++;
 /* capa a capa: se apartan las que tapan y se mira qué hay detrás */for(let k=0;k<6;k++){for(const p of ord)p.gr.visible=q.includes(p)||p.op>.5&&!fuera.has(p.n);const b=numeros(w,h,0),c=new Map();let t=0;for(let i=0;i<w*h;i++){const a=solo[i*4]+solo[i*4+1]*256;if(!a)continue;const x=b[i*4]+b[i*4+1]*256;if(x!==a){t++;c.set(x,(c.get(x)||0)+1);}}if(!k)t0=t;if(t/n<.25)break;for(const [x,m] of c)if(m/n>.04&&!q.some(p=>p.n===x)){fuera.add(x);ve.set(x,m);}}
 for(const p of ord){p.op=p._f;p.gr.visible=p.op>.01;}cam.o.copy(g.o);cam.d=g.d;vistas_={ve,n};pide();return n>0&&t0/n>.45;}
/* píxeles de una pieza que se ven ahora mismo (para las pruebas) */
D._cuenta=q=>{S.updateMatrixWorld();camara();const w=Math.round(W/2),h=Math.round(H/2),b=numeros(w,h,0);let n=0;for(let i=0;i<w*h;i++)if(b[i*4]+b[i*4+1]*256===q.n)n++;pide();return n;};
const tapaA=(p)=>(vistas_.ve.get(p.n)||0)/vistas_.n>.04;
/* ── paneles y botones ── */
function panel(id,on){const el=$('#'+id);if(on===undefined)on=el.hidden;el.hidden=!on;if(on)for(const o of ['cor','vis'])if(o!==id&&id!=='fic'&&id!=='lis'&&!$('#'+o).hidden)panel(o,false);
 if(id==='lis'){$('#bLis').setAttribute('aria-expanded',on);if(on){if($('#var')&&!$('#var').hidden)verVar(false);busca='';lista();if(TEL()&&E.sel)elige(null);if(!TEL())$('#lis input').focus();}}
 if(id==='cor'){$('#bCor').setAttribute('aria-pressed',on||!!E.corte);if(on)corte();}if(id==='vis')$('#bVis').setAttribute('aria-pressed',on);document.body.classList.toggle('lista',!$('#lis').hidden);document.body.classList.toggle('cuadro',!$('#cor').hidden||!$('#vis').hidden);if(on)pista(0);pide();return on;}
let pT=0;function pista(t,seg){const p=$('#pista');clearTimeout(pT);if(t===0){p.style.opacity=0;return;}p.textContent=t;p.style.opacity=1;if(seg)pT=setTimeout(()=>p.style.opacity=0,seg*1000);}
D.pista=pista;
function abre(a){const b=$('#bAbr');if(a)pista(0);if(a){E.ab=a;if(E.abK>.999)E.abK=a.n?0:.999;E.abQ=1;vista(a.cam[0],a.cam[1],a.marco?a.marco.map(i=>D.p[i]):undefined,a.hol);}else{E.abQ=0;if(E.ab&&!E.ab.n)E.abK=Math.min(E.abK,.01);}
 b.setAttribute('aria-pressed',!!a);b.querySelector('span').textContent=a?L('Cerrar','Close up'):L('Abrir','Open');b.classList.toggle('p',!a);aber(a);pide();}
D.abre=id=>abre(id?O.aberturas.find(a=>a.id===id):null);
/* al abrir, si el órgano tiene varias aberturas clásicas, se elige cuál encima de la barra */
function aber(a){let e=$('#abe');if(!a||abes().length<2){if(e)e.remove();return;}if(!e){e=document.createElement('div');e.id='abe';$('#bar').append(e);e.onclick=x=>{const b=x.target.closest('button');if(b)abre(O.aberturas.find(q=>q.id===b.dataset.b));};}e.innerHTML=abes().map(q=>`<button class="b" data-b="${q.id}" aria-pressed="${q===a}">${esc(tx(q.t))}</button>`).join('');}
{const s=document.createElement('style');s.textContent=`#abe{position:absolute;left:0;right:0;bottom:calc(100% + 8px);display:flex;gap:6px;justify-content:center;overflow-x:auto;scrollbar-width:none;padding:0 2px}#abe .b{background:var(--pan);flex:none}#abe .b[aria-pressed=true]{background:var(--ac);color:var(--aci)}@media(max-width:760px){#abe{padding:0 10px;overflow:visible}#abe .b{flex:1 1 0;min-width:0;white-space:normal;line-height:1.15;font-size:14px;padding:4px 6px;text-align:center;text-wrap:balance}}`;document.head.append(s);}
$('#bAbr').onclick=()=>abre(E.ab&&E.abQ?null:abes()[0]);
$('#bLis').onclick=()=>panel('lis');$('#bNom').onclick=()=>{E.nombres=!E.nombres;$('#bNom').setAttribute('aria-pressed',E.nombres);if(E.nombres)ancla();pista(0);pide();};
$('#rSep').oninput=e=>{const k=e.target.value/100,v=visibles(),a=encuadra(v,cam.y,cam.p);E.sep=k;coloca();const b=encuadra(v,cam.y,cam.p);ir.a=null;cam.o.add(b.o).sub(a.o);cam.d=cl(cam.d*b.d/a.d,.035,2.4);e.target.setAttribute('aria-valuetext',Math.round(k*100)+' %');pista(0);};
D.separa=(k,seg=.9)=>{const a=E.sep;let t=0;D.anima(dt=>{t+=dt;E.sep=mix(a,k,ss(0,1,QUIETO?1:t/seg));$('#rSep').value=E.sep*100;coloca();return t<seg&&!QUIETO;});};
$('#bCor').onclick=()=>{if(!$('#cor').hidden){panel('cor',false);}else panel('cor',true);};
const EJ=[['z',L('De delante','Front'),[0,0,-1]],['x',L('De lado','Side'),[-1,0,0]],['y',L('De arriba','Top'),[0,-1,0]]];
function corte(){const el=$('#cor');if(!E.corte){E.corte={e:0,k:.5,s:1};medio();}const c=E.corte;el.innerHTML=`<div class="fi">${EJ.map((x,i)=>`<button class="b" data-e="${i}" aria-pressed="${c.e===i}">${x[1]}</button>`).join('')}<button class="b" data-i>${L('Otro lado','Flip')}</button></div><div class="fi"><label for="rCor">${L('Profundidad','Depth')}</label><input type="range" id="rCor" min="0" max="1000" value="${c.k*1000}"><button class="b" data-q>${L('Quitar','Remove')}</button></div>`;
 $('#rCor').oninput=e=>{c.k=e.target.value/1000;ponCorte();};el.onclick=e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.e){c.e=+b.dataset.e;medio();corte();mira();$(`#cor [data-e="${c.e}"]`).focus();}else if(b.dataset.i!==undefined){c.s*=-1;c.k=1-c.k;$('#rCor').value=c.k*1000;ponCorte();mira();}else{E.corte=null;panel('cor',false);coloca();$('#bCor').focus();}};ponCorte();}
/* la cámara se pone de cara al corte */
function mira(){const c=E.corte,f=c.s>0;vista(...(c.e===0?[f?14:166,8]:c.e===1?[f?62:-62,10]:[14,f?58:-58]));}
const tramo=ps=>{const c=E.corte;c.N=new V3(...EJ[c.e][2]).multiplyScalar(c.s);let a=1e9,b=-1e9;for(const p of ps)for(let i=0;i<8;i++){const q=p.caja;_v.set(i&1?q.max.x:q.min.x,i&2?q.max.y:q.min.y,i&4?q.max.z:q.min.z).add(p.gr.position);const d=-_v.dot(c.N);a=Math.min(a,d);b=Math.max(b,d);}return [b+.001,a-.001];};
/* el corte empieza por el medio de las piezas macizas, no de todo lo que hay a la vista */
function medio(){const v=visibles(),m=v.filter(p=>p.solido),[a,b]=tramo(v),[x,y]=tramo(m.length?m:v);E.corte.k=cl(((x+y)/2-a)/(b-a));}
function ponCorte(){const c=E.corte,[a,b]=tramo(visibles());c.c=mix(a,b,c.k);coloca();}
$('#bVis').onclick=()=>{if(panel('vis')){const v=[[L('Delante','Front'),0,0],[L('Detrás','Back'),180,0],[L('Izquierda','Left'),90,0],[L('Derecha','Right'),-90,0],[L('Arriba','Top'),0,89.4],[L('Abajo','Bottom'),0,-89.4]];$('#vis').innerHTML='<div class="fi">'+v.map((x,i)=>`<button class="b" data-v="${i}">${x[0]}</button>`).join('')+`<button class="b" data-x aria-label="${L('Cerrar','Close')}">${IC.x}</button></div>`;$('#vis').onclick=e=>{const b=e.target.closest('[data-v]');if(b){const x=v[b.dataset.v];vista(x[1],x[2]);}else if(e.target.closest('[data-x]')){panel('vis',false);$('#bVis').focus();}};}};
function sitio(rapido){E.aisl=null;E.mover=null;E.corte=null;for(const p of ord){p.oculta=!!p.oculta0;p.fan=false;}D.auto=false;panel('cor',false);panel('vis',false);$('#bCor').setAttribute('aria-pressed',false);const ini=VA&&VA.ab&&O.aberturas.find(a=>a.id===VA.ab);if(ini){if(E.ab!==ini||!E.abQ)abre(ini);}else if(E.ab)abre(null);elige(null);const m=ord.filter(p=>p.mov.lengthSq()>0).map(p=>[p,p.mov.clone()]),s=E.sep;let t=0;D.anima(dt=>{t+=dt;const k=1-ss(0,1,QUIETO||rapido?1:t/.8);for(const [p,v] of m)p.mov.copy(v).multiplyScalar(k);E.sep=s*k;$('#rSep').value=E.sep*100;coloca();return k>0;});const s1=E.sep;E.sep=0;for(const [p] of m)p.mov.set(0,0,0);const e=encuadra(visibles(),O.cam[0]*RAD,O.cam[1]*RAD);E.sep=s1;for(const [p,v] of m)p.mov.copy(v);vuela({y:O.cam[0]*RAD,p:O.cam[1]*RAD,...e});lista(1);}
D.sitio=sitio;$('#bSit').onclick=()=>sitio();
$('#pliega').onclick=()=>{const p=document.body.classList.toggle('plegado');$('#pliega').setAttribute('aria-expanded',!p);pide();};
/* guarda y devuelve lo que se estaba viendo al entrar y salir de «Cómo funciona» y del examen */
let G=null;const guarda=()=>{G={va:VA,sep:E.sep,ab:E.abQ?E.ab:null,corte:E.corte,aisl:E.aisl,nom:E.nombres,ps:ord.map(p=>[p.oculta,p.fan,p.mov.clone()]),cam:{o:cam.o.clone(),y:cam.y,p:cam.p,d:cam.d}};};
const devuelve=()=>{if(!G)return;if(G.va&&G.va!==VA)ponVar(G.va.id,1);E.corte=G.corte;E.aisl=G.aisl;E.nombres=G.nom;ord.forEach((p,i)=>{[p.oculta,p.fan]=G.ps[i];p.mov.copy(G.ps[i][2]);});abre(G.ab);D.separa(G.sep,.5);vuela(G.cam);G=null;};
const modo=m=>{E.modo=m;document.body.classList.toggle('modo',!!m);cv.className='';E.hov=null;};
/* ── «Cómo funciona»: pasos animados ── */
const F={i:0,k:0,j:0,on:true};
function funEntra(i){if(!E.modo){guarda();for(const p of ['lis','cor','vis'])panel(p,false);elige(null);E.corte=null;E.aisl=null;for(const p of ord){p.fan=false;p.oculta=!!p.oculta0;p.mov.set(0,0,0);}E.sep=0;$('#rSep').value=0;coloca();}else if(F.f&&F.f.sale)F.f.sale(D);
 F.i=i;F.f=O.funciona[i];if(F.f.va&&(!VA||VA.id!==F.f.va))ponVar(F.f.va,1);modo('fun');F.k=0;F.kv=-1;F.tope=0;F.j=-1;F.on=!QUIETO;F.f.entra(D);$('#fun').hidden=false;funPinta();pide();}
function funSale(){if(F.f&&F.f.sale)F.f.sale(D);D.fuerza=null;D.rotulos=null;F.f=null;$('#fun').hidden=true;modo(null);devuelve();$('#bFun').focus();}
function funPinta(){const f=F.f,P=f.pasos,j=Math.max(0,P.findIndex(p=>F.k>=p.k[0]&&F.k<p.k[1]));if(j!==F.j){F.j=j;const p=P[j];$('#fun').innerHTML=`<div class="fi">${O.funciona.length>3?'<div class="ta">':''}${O.funciona.map((q,i)=>`<button class="b" data-f="${i}" aria-pressed="${i===F.i}">${esc(tx(q.t))}</button>`).join('')}${O.funciona.length>3?'</div>':'<span style="flex:1"></span>'}<button class="b" data-p aria-label="${L('Pausa o seguir','Pause or play')}">${F.on?IC.pausa:IC.play}</button><button class="b" data-x aria-label="${L('Cerrar','Close')}">${IC.x}</button></div><h2>${j+1}. ${esc(tx(p.t))}</h2><p>${esc(tx(p.x))}</p><p class="ci">${L('Fuente','Source')}: ${esc(tx(p.c))}. ${esc(tx(f.nota)||'')}</p><div class="pa">${P.map((q,i)=>`<button data-j="${i}" aria-label="${L('Paso','Step')} ${i+1}: ${esc(tx(q.t))}"${i===j?' aria-current="step"':''}><i></i></button>`).join('')}</div>`;{const t=$('#fun .ta');if(t){const b=t.children[F.i];t.scrollLeft=b.offsetLeft-t.offsetLeft-(t.clientWidth-b.offsetWidth)/2;}}if(f.tras)f.tras(D,$('#fun'),j);if(p.ab!==undefined&&(E.abQ?E.ab.id:null)!==p.ab)D.abre(p.ab);if(p.cam)vista(p.cam[0],p.cam[1],p.marco?p.marco.map(i=>D.p[i]):undefined,p.hol);D.rotulos=p.rot?()=>p.rot:null;if(!F.on)di(tx(p.t)+'. '+tx(p.x));}
 $('#fun').querySelectorAll('.pa i').forEach((e,i)=>e.style.setProperty('--k',cl((F.k-P[i].k[0])/(P[i].k[1]-P[i].k[0]))));}
$('#fun').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.f){funEntra(+b.dataset.f);$(`#fun [data-f="${F.i}"]`).focus();}else if(b.dataset.j){F.k=F.f.pasos[b.dataset.j].k[0]+1e-5;F.on=true;F.tope=QUIETO?F.f.pasos[b.dataset.j].k[1]-1e-4:0;funPinta();const n=$(`#fun [data-j="${b.dataset.j}"]`);if(n)n.focus();}else if(b.dataset.x!==undefined)funSale();else{F.on=!F.on;F.tope=0;b.innerHTML=F.on?IC.pausa:IC.play;}pide();});
D.F=F;D.fun=funEntra;
$('#bFun').onclick=()=>funEntra(VA&&VA.fun?O.funciona.findIndex(f=>f.id===VA.fun):0);
/* ── examen: «¿Qué es esto?» y «Toca…» ── */
const X={n:0,ok:0,T:10};const baraja=a=>{for(let i=a.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]];}return a;};
const exPiezas=()=>ord.filter(p=>en(p)&&!p.oculta0&&!p.noExamen);
function exEntra(){guarda();for(const p of ['lis','cor','vis'])panel(p,false);elige(null);E.corte=null;E.aisl=null;for(const p of ord){p.fan=false;p.oculta=!!p.oculta0;p.mov.set(0,0,0);}if(VA&&VA.ab){if(!E.ab||!E.abQ)D.abre(VA.ab);}else if(E.ab)abre(null);E.nombres=false;modo('exa');X.tipo=null;X.T=Math.min(10,exPiezas().length);$('#exa').hidden=false;
 $('#exa').innerHTML=`<button class="b x" data-x aria-label="${L('Salir del examen','Leave the quiz')}">${IC.x}</button><h2>${X.T===10?L('Examen de diez preguntas','Ten-question quiz'):ES?`Examen de ${X.T} preguntas`:`${X.T}-question quiz`}</h2><div class="op"><button class="b" data-t="que">${L('¿Qué es esto? Di el nombre de la pieza iluminada','What is this? Name the lit part')}</button><button class="b" data-t="toca">${L('Toca la pieza que se pide','Tap the part you are asked for')}</button></div>`;D.separa(.75);D.anima((()=>{let t=0;return dt=>{t+=dt;if(t>.9)vista(O.cam[0],O.cam[1]);return t<=.9;};})());pide();}
const exSale=()=>{D.fuerza=null;$('#exa').hidden=true;modo(null);E.sel=null;devuelve();ficha();$('#bExa').focus();};
function exSig(){D.fuerza=null;E.sel=null;if(X.n>=X.T){$('#exa').innerHTML=`<button class="b x" data-x aria-label="${L('Salir del examen','Leave the quiz')}">${IC.x}</button><h2>${ES?`${X.ok} de ${X.T} a la primera`:`${X.ok} of ${X.T} right first time`}</h2>${X.mal.length?`<p>${L('Para repasar','To review')}: ${X.mal.map(p=>esc(tx(p.t))).join(', ')}.</p>`:''}<div class="op"><button class="b" data-t="${X.tipo}">${L('Repetir','Try again')}</button><button class="b" data-t="${X.tipo==='que'?'toca':'que'}">${X.tipo==='que'?L('Ahora, tocar la pieza','Now tap the part'):L('Ahora, decir el nombre','Now name the part')}</button></div>`;vista(O.cam[0],O.cam[1]);return;}
 const p=X.p=X.c[X.n++];X.fa=0;const cab=`<button class="b x" data-x aria-label="${L('Salir del examen','Leave the quiz')}">${IC.x}</button>`,pie=`<p>${X.n} / ${X.T}</p>`;
 if(X.tipo==='que'){const mismo=baraja(exPiezas().filter(q=>q!==p&&q.g===p.g)),otro=baraja(exPiezas().filter(q=>q.g!==p.g)),op=baraja([p,...[...mismo,...otro].slice(0,3)]);E.sel=new Set([p.id]);$('#exa').innerHTML=`${cab}<h2>${L('¿Qué es la pieza iluminada?','What is the lit part?')}</h2><div class="op">${op.map(q=>`<button class="b" data-r="${q.id}">${esc(tx(q.t))}</button>`).join('')}</div>${pie}`;
  const [y,a]=p.exCam||O.cam;vista(y,a,[p],mix(3.2,1.35,ss(.025,.075,p.caja.getSize(_v).length())));D.fuerza={};for(const q of ord)if(q!==p&&!q.oculta0&&!quita(q))D.fuerza[q.id]=1;/* las que la tapan, transparentes */const g=[cam.y,cam.p];cam.y=y*RAD;cam.p=a*RAD;if(tapada([p]))for(const q of ord)if(q!==p&&tapaA(q))D.fuerza[q.id]=.16;[cam.y,cam.p]=g;di($('#exa h2').textContent);}
 else{$('#exa').innerHTML=`${cab}<h2>${L('Toca','Tap')}: ${esc(tx(p.t))}</h2><p id="exR">${L('Puedes girar y acercar.','You can turn and zoom.')}</p>${pie}`;if(cam.d>2||X.n===1)vista(O.cam[0],O.cam[1]);di($('#exa h2').textContent);}pide();}
const exFin=(bien)=>{if(!X.fa&&bien)X.ok++;else if(!X.mal.includes(X.p))X.mal.push(X.p);const b=document.createElement('div');b.className='fi';b.style.marginTop='10px';b.innerHTML=`<button class="b p" data-s>${X.n>=X.T?L('Ver el resultado','See the result'):L('Siguiente','Next')}</button>`;$('#exa').append(b);b.firstChild.focus();X.p.hecha=1;X.esp=true;};
function exToca(p){if(X.tipo!=='toca'||!p||X.esp||!X.p)return;const r=$('#exR');if(p===X.p){E.sel=new Set([p.id]);r.textContent=L('Correcto.','Correct.');r.style.color='var(--ok)';di(r.textContent);exFin(true);}else{X.fa++;const n=tx(p.t);if(X.fa>=2){E.sel=new Set([X.p.id]);r.textContent=ES?`Eso es ${n}. La que se pedía es la iluminada.`:`That is ${n}. The one asked for is lit.`;exFin(false);const q=X.p;if(tapada([q])){D.fuerza={};for(const o of ord)if(o!==q&&tapaA(o))D.fuerza[o.id]=.16;}centra([q]);}else r.textContent=ES?`Eso es ${n}. Prueba otra vez.`:`That is ${n}. Try again.`;r.style.color='var(--mal)';di(r.textContent);}pide();}
$('#exa').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.x!==undefined)exSale();else if(b.dataset.t){X.tipo=b.dataset.t;X.n=X.ok=0;X.mal=[];X.c=baraja(exPiezas()).slice(0,X.T);X.esp=false;exSig();}else if(b.dataset.s!==undefined){X.esp=false;exSig();}
 else if(b.dataset.r&&!X.esp){const bien=b.dataset.r===X.p.id;b.classList.add(bien?'bien':'mala');if(!bien){X.fa++;$(`#exa [data-r="${X.p.id}"]`).classList.add('bien');}di(bien?L('Correcto','Correct'):(ES?'Es ':'It is ')+tx(X.p.t));exFin(bien);}});
$('#bExa').onclick=exEntra;D.X=X;
/* ── selector de escena (variantes) ── */
function ponVar(id,quieta){const v=O.variantes.find(v=>v.id===id);if(!v)return;for(const p of ord)if(en(p)&&p.va&&p.va!==id){p.op=0;pinta(p,0);}const otra=VA!==v;VA=v;D.va=v.id;O.cam=v.cam;E.aisl=null;E.corte=null;E.hov=null;if(!E.modo){E.sep=0;$('#rSep').value=0;for(const p of ord){p.mov.set(0,0,0);p.oculta=p.oculta0;p.fan=false;}}
 const a=v.ab&&O.aberturas.find(a=>a.id===v.ab);E.ab=a||null;E.abQ=E.abK=a?1:0;const b=$('#bAbr');b.hidden=!abes().length;b.setAttribute('aria-pressed',!!a);b.querySelector('span').textContent=a?L('Cerrar','Close up'):L('Abrir','Open');b.classList.toggle('p',!a);aber(a);coloca();
 $('#bVar').innerHTML=`<span>${esc(tx(v.t))}</span>${IC.pliega}`;$('#bVar').setAttribute('aria-label',L('Cambiar de escena. Ahora: ','Change scene. Now: ')+tx(v.t));if(otra){anc=[];if(!quieta){elige(null);panel('cor',false);$('#bCor').setAttribute('aria-pressed',false);busca='';lista();}}if(O.alVariar)O.alVariar(D,v.id);if(!quieta){if(E.nombres)etiq.t=0;vista(v.cam[0],v.cam[1]);di(tx(v.t)+'. '+tx(v.x));}pide();}
D.variante=ponVar;
function verVar(on){const e=$('#var');e.hidden=!on;$('#bVar').setAttribute('aria-expanded',on);document.body.classList.toggle('lista',on||!$('#lis').hidden);if(on){for(const p of ['lis','cor','vis'])if(!$('#'+p).hidden)panel(p,false);document.body.classList.add('lista');if(E.sel)elige(null);let g='';e.innerHTML=`<button class="b x" data-x aria-label="${L('Cerrar','Close')}">${IC.x}</button>`+O.variantes.map(v=>{const t=tx(v.gr),c=t!==g?`<h3>${esc(t)}</h3>`:'';g=t;return c+`<button class="o" data-v="${v.id}" aria-pressed="${v===VA}"><b>${esc(tx(v.t))}</b><span>${esc(tx(v.x))}</span></button>`;}).join('');e.scrollTop=0;const a=e.querySelector('[aria-pressed=true]');if(a){a.scrollIntoView({block:'nearest'});a.focus({preventScroll:true});}}else $('#bVar').focus({preventScroll:true});pide();}
function hazVar(){const s=document.createElement('style');s.textContent=`#bVar{max-width:340px}#bVar span{overflow:hidden;text-overflow:ellipsis}#var{left:20px;top:84px;width:380px;max-height:calc(100vh - 200px);padding:14px;z-index:3}#var h3{margin:14px 0 4px 8px;font-size:15px;color:var(--rot)}#var .o{display:block;width:100%;text-align:left;border:0;background:none;border-radius:var(--r);padding:8px;min-height:44px;line-height:1.3}#var .o:hover{background:var(--so)}#var .o[aria-pressed=true]{background:var(--acs);box-shadow:inset 0 0 0 1px var(--ac)}#var .o b,#var .o span{display:block}#var .o span{color:var(--mu);font-size:14.5px}body.modo #bVar{display:none!important}
#fun .ta{display:flex;gap:6px;overflow-x:auto;scrollbar-width:none;flex:1;min-width:0;position:relative}#fun .ta .b{flex:none}@media(max-width:760px){#cab .b#bVar{flex:0 1 auto;min-width:0;max-width:none;padding:0 12px}#cab .b#bVar span{display:block}body:not(.modo) #cab.cv h1{display:none}#cab.cv .e{flex:1 0 0}#var{left:0;right:0;top:auto;bottom:0;width:auto;max-height:78vh;padding:12px 12px calc(14px + env(safe-area-inset-bottom))}#fun .fi:has(.ta){flex-wrap:nowrap}}`;document.head.append(s);
 $('#cab').classList.add('cv');$('#cab h1').insertAdjacentHTML('afterend','<button class="b" id="bVar" aria-expanded="false" aria-controls="var"></button>');$('#lis').insertAdjacentHTML('beforebegin',`<section class="pan" id="var" hidden aria-label="${L('Escenas','Scenes')}"></section>`);$('#bVar').onclick=()=>verVar($('#var').hidden);$('#var').onclick=e=>{const b=e.target.closest('button');if(!b)return;const v=b.dataset.v;verVar(false);if(v)ponVar(v);};}
/* ── teclado y mensajes con la app ── */
const cierra=()=>{if(EMB)parent.postMessage({disecar:'cerrar'},'*');};
$('#bCie').onclick=cierra;
addEventListener('keydown',e=>{if(e.key==='Tab')document.body.classList.add('tecla');if(e.key==='Escape'){if(E.modo==='fun')funSale();else if(E.modo==='exa')exSale();else if(!$('#cor').hidden)panel('cor',false);else if(!$('#vis').hidden)panel('vis',false);else if($('#var')&&!$('#var').hidden)verVar(false);else if(!$('#lis').hidden){panel('lis',false);$('#bLis').focus();}else if(E.sel)elige(null);else cierra();return;}
 if(e.target!==cv&&e.target!==document.body||e.ctrlKey||e.altKey||e.metaKey)return;const g=12*RAD,k={ArrowLeft:[-g,0],ArrowRight:[g,0],ArrowUp:[0,g],ArrowDown:[0,-g]}[e.key];if(k){ir.a=null;cam.y+=k[0];cam.p=cl(cam.p+k[1],-LIM,LIM);e.preventDefault();pide();}else if(e.key==='+'||e.key==='=')acerca(.88);else if(e.key==='-')acerca(1.14);});
addEventListener('resize',()=>{mide();etiq.t=0;});
cv.addEventListener('webglcontextlost',e=>{e.preventDefault();$('#l').textContent=L('La pantalla 3D se ha detenido. Cierra y vuelve a abrir.','The 3D view has stopped. Close it and open it again.');$('#l').classList.remove('f');});
/* ── arranque ── */
D.organo=async o=>{O=D.O=o;const l=$('#l');l.textContent=L('Preparando las piezas…','Preparing the parts…');document.title=tx(o.titulo)+' · Corpus Atlas';$('#cab h1').textContent=tx(o.titulo);cv.setAttribute('aria-label',ES?`${tx(o.titulo)} en 3D. Flechas para girar, más y menos para acercar. Las piezas se eligen también desde la lista.`:`${tx(o.titulo)} in 3D. Arrow keys to turn, plus and minus to zoom. Parts can also be chosen from the list.`);cv.setAttribute('role','img');if(EMB)$('#bCie').hidden=false;
 $('#bAbr span').textContent=L('Abrir','Open');if(!o.aberturas||!o.aberturas.length){o.aberturas=[];$('#bAbr').hidden=true;}if(!o.funciona||!o.funciona.length)$('#bFun').hidden=true;for(const a of o.aberturas)if(a.n)a.N=new V3(...a.n).normalize();
 try{const ld=new THREE.GLTFLoader(),dr=new THREE.DRACOLoader();dr.setDecoderPath('../draco/');dr.setDecoderConfig({type:'wasm'});ld.setDRACOLoader(dr);
 const [fi,...gs]=await Promise.all([o.fichas?fetch(o.fichas).then(r=>r.ok?r.json():FI).catch(()=>FI):FI,...o.modelos.map(f=>ld.loadAsync(f))]);FI=fi;
 for(const g of gs){g.scene.updateMatrixWorld(true);const ms=[];g.scene.traverse(x=>{if(x.isMesh)ms.push(x);});for(const x of ms){const nm=x.name&&!/^mesh/i.test(x.name)?x.name:x.parent.name;if(o.usa&&!o.usa(nm,D.m[nm]))continue;x.geometry.applyMatrix4(x.matrixWorld);if(!x.geometry.attributes.normal)x.geometry.computeVertexNormals();D.m[nm]=x.geometry;}}dr.dispose();
 if(o.prepara)o.prepara(D);
 for(const p of o.piezas){const gr=new THREE.Group(),ms=[],mats=[];p.pl=[new THREE.Plane(new V3(0,1,0),lejos),new THREE.Plane(new V3(0,1,0),lejos)];p.n=ord.length+1;p.caja=new THREE.Box3();const mt=D.mat(p.tej,{solido:p.solido,def:p.def,...p.o});mt.clippingPlanes=p.pl;mats.push(mt);const tq=matToque(p.n,p);tq.clippingPlanes=p.pl;const sb=p.def&&o.glsl?matSombra():null;
  for(const n of p.m){const g=D.m[n];if(!g){console.warn('disecar: falta la malla',n);continue;}g.computeBoundingBox();p.caja.union(g.boundingBox);let mm=mt;if(p.mo&&p.mo[n]){mm=D.mat(p.mo[n].tej||p.tej,{solido:p.solido,def:p.def,...p.o,...p.mo[n]});mm.clippingPlanes=p.pl;mats.push(mm);}const x=new THREE.Mesh(g,mm);x.name=n;x.frustumCulled=false;x.castShadow=x.receiveShadow=true;x.userData.toque=tq;if(sb)x.customDepthMaterial=sb;ms.push(x);gr.add(x);}
  if(!ms.length)continue;Object.assign(p,{gr,ms,mats,sep:new V3(...(p.sep||[0,0,0])),mov:new V3(),op:+!(p.oculta||o.grupos.find(g=>g.id===p.g).oculto),br:0,ap:0,fan:false,oculta0:!!(p.oculta||o.grupos.find(g=>g.id===p.g).oculto)});p.oculta=p.oculta0;gr.visible=!!p.op;S.add(gr);ord.push(p);D.p[p.id]=p;}
 for(const c of o.conjuntos||[]){c.p=c.p.filter(i=>D.p[i]);conj[c.id]=c;}
 if(o.variantes){hazVar();const q=Q.get('v');ponVar(o.variantes.some(v=>v.id===q)?q:o.variantes[0].id,1);}if(o.monta)o.monta(D);}catch(err){console.error(err);l.textContent=L('No se han podido cargar las piezas. Comprueba la conexión y vuelve a abrir.','The parts could not be loaded. Check your connection and open it again.');$('#bCie').hidden=!EMB;return;}
 for(const e of EMB?o.enlaces||[]:[]){/* botones hacia otras escenas de la app: solo dentro de ella; en el teléfono van al final de la lista de piezas */const b=document.createElement('button');b.className='b enl';b.innerHTML=`<span>${esc(tx(e.t))}</span>`;b.onclick=()=>parent.postMessage({disecar:'ir',...e.msg},'*');$('#cab .e').after(b);}
 mide();cam.x0=null;cam.y=O.cam[0]*RAD-.5;cam.p=O.cam[1]*RAD;Object.assign(cam,encuadra(visibles(),O.cam[0]*RAD,O.cam[1]*RAD));cam.d*=1.25;coloca();
 /* todo se compila ahora, con el aviso de carga puesto */for(const p of ord)p.gr.visible=true;camara();R.render(S,C);numeros(8,8,0);for(const p of ord)p.gr.visible=p.op>.01;
 let t=0;D.anima(dt=>{t+=dt;return t<.1;});
 l.classList.add('f');vista(O.cam[0],O.cam[1]);pista(TEL()?L('Toca una pieza o gira con el dedo','Tap a part or turn with your finger'):L('Toca una pieza. Arrastra para girar.','Click a part. Drag to turn.'));requestAnimationFrame(n=>{ant=n;cuadro(n);});D.listo=true;if(EMB)parent.postMessage({disecar:'listo'},'*');};
return D;})();
