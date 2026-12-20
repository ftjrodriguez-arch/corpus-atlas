/* Motor de micro/digestion.html (B12.3). Se inserta en la página por tools/neuro/digestion_montar.js entre los textos y el cierre. */
const L=()=>T[LANG];
const INTS={1:['nor','acalasia','reflujo','ileo'],2:['nor','reflujo'],3:['nor','celiaquia']};
/* ───── escena ───── */
const cv=$('c'),R=new THREE.WebGLRenderer({canvas:cv,antialias:true,alpha:true,preserveDrawingBuffer:/[?&]qa\b/.test(location.search)});
R.setPixelRatio(Math.min(2,devicePixelRatio||1));R.outputEncoding=THREE.sRGBEncoding;R.toneMapping=THREE.ACESFilmicToneMapping;R.toneMappingExposure=1.0;R.autoClear=false;
const scene=new THREE.Scene(),cam=new THREE.PerspectiveCamera(30,1,0.5,6000),cam2=new THREE.PerspectiveCamera(30,1,0.5,6000);
const hemi=new THREE.HemisphereLight(0xdfe8ff,0x1a1426,0.7);scene.add(hemi);
const key=new THREE.DirectionalLight(0xfff2e6,0.9);scene.add(key);const rim=new THREE.DirectionalLight(0x93c5fd,0.5);scene.add(rim);
const head=new THREE.PointLight(0xfff0e0,0,160,1.3);scene.add(head);
const M={},PM={},TPL={},DEF={};let DATA=null,dirty=true,selK=null;
const ST={mov:true,auto:false,slow:false,w:0,t:0};let STEP=1,INT='nor';
const cl=(x,a=0,b=1)=>Math.min(b,Math.max(a,x));
const sm=(a,b,x)=>{const t=cl((x-a)/(b-a));return t*t*(3-2*t);};
const VCM=()=>new THREE.MeshStandardMaterial({color:0xffffff,vertexColors:true,roughness:.5,metalness:0,side:THREE.DoubleSide});
const PLM=c=>new THREE.MeshStandardMaterial({color:new THREE.Color(c).convertSRGBToLinear(),roughness:.55,metalness:0,side:THREE.DoubleSide});
/* ───── órbita (vistas 1 y 3) y mirada (vista 2) ───── */
const orb={th:.1,ph:1.45,r:300,tx:0,ty:0,tz:0},eye={yaw:0,pit:0};
const P=new Map();let pd=0,moved=0;
cv.addEventListener('pointerdown',e=>{cv.setPointerCapture(e.pointerId);P.set(e.pointerId,[e.clientX,e.clientY,e.button]);moved=0;});
cv.addEventListener('pointerup',e=>{if(P.has(e.pointerId)&&P.size===1&&moved<5)pick(e);P.delete(e.pointerId);pd=0;});cv.addEventListener('pointercancel',e=>{P.delete(e.pointerId);pd=0;});
cv.addEventListener('pointermove',e=>{const p=P.get(e.pointerId);if(!p)return;const dx=e.clientX-p[0],dy=e.clientY-p[1];moved+=Math.abs(dx)+Math.abs(dy);p[0]=e.clientX;p[1]=e.clientY;
  if(VIEW===2){eye.yaw=cl(eye.yaw-dx*.006,-2.6,2.6);eye.pit=cl(eye.pit-dy*.006,-1.2,1.2);dirty=true;lbDirty=true;return;}
  if(P.size>=2){const a=[...P.values()],d=Math.hypot(a[0][0]-a[1][0],a[0][1]-a[1][1]);if(pd)orb.r*=pd/d;pd=d;}
  else if(p[2]===2||e.shiftKey){const k=orb.r*.0016;const c=Math.cos(orb.th),s=Math.sin(orb.th);orb.tx-=dx*k*c;orb.tz+=dx*k*s;orb.ty+=dy*k;}
  else{orb.th-=dx*.008;orb.ph=Math.min(2.9,Math.max(.25,orb.ph-dy*.008));}
  orb.r=Math.min(4000,Math.max(8,orb.r));tw=null;dirty=true;lbDirty=true;});
cv.addEventListener('wheel',e=>{e.preventDefault();if(VIEW===2){ST.w=cl(ST.w+(e.deltaY>0?.01:-.01));ST.mov=false;ui(false);dirty=true;lbDirty=true;return;}orb.r=Math.min(4000,Math.max(8,orb.r*Math.exp(e.deltaY*.0012)));tw=null;dirty=true;lbDirty=true;},{passive:false});
cv.addEventListener('contextmenu',e=>e.preventDefault());
const RC=new THREE.Raycaster(),V=new THREE.Vector3(),V2=new THREE.Vector3(),V4=new THREE.Vector3();
const dum=new THREE.Object3D();
const hash=(i,k)=>{const x=Math.sin(i*127.1+k*311.7)*43758.5453;return x-Math.floor(x);};
/* ───── rutas (en el sistema del esquema: mm del atlas menos E0) ───── */
const RT={};
function rutas(){const e=DATA.extra,m=a=>a.map(p=>new THREE.Vector3(p[0],p[1],p[2]));
  RT[1]=m(e.boca);RT[2]=m(e.eso.P).reverse();RT[3]=m(e.est);RT[4]=m(e.duo);RT[5]=m(e.jej);RT[6]=m(e.col);RT.up=m(e.eso.P);RT.acid=m(e.est).slice(0,15).reverse().concat(m(e.eso.P).slice(1));      // del charco del estómago, por el cardias, esófago arriba
  
  RT.e2=m(e.eso.P).reverse();RT.e3=m(e.est);RT.e4=m(e.desc);}
function samp(rt,f,o){f=cl(f,0,1);const x=f*(rt.length-1),i=Math.min(rt.length-2,Math.floor(x)),t=x-i;return (o||new THREE.Vector3()).copy(rt[i]).lerp(rt[i+1],t);}
function tang(rt,f,o){const a=samp(rt,Math.max(0,f-.012),V4.clone()),b=samp(rt,Math.min(1,f+.012),V2.clone());return (o||new THREE.Vector3()).copy(b).sub(a).normalize();}
const LONG=rt=>{let s=0;for(let i=1;i<rt.length;i++)s+=rt[i].distanceTo(rt[i-1]);return s;};
/* ───── piezas: visibilidad, foco y materiales ───── */
const GRP={boca:1,esofago:2,estomago:3,duodeno:4,delgado:5,colon:6};
function pieceVisible(n){const p=PM[n];if(!p||!p.v||p.v.indexOf(0)>=0||!p.v.includes(VIEW))return false;const s=p.s&&p.s[VIEW];if(s&&!s.includes(STEP))return false;if(p.i&&!p.i.includes(INT))return false;
  if(VIEW===1&&n==='a_encia'&&STEP!==1)return false;return true;}
const FOP={boca:1,esofago:.5,estomago:.5,duodeno:.6,delgado:.55,colon:.5},CLIP=new THREE.Plane(new THREE.Vector3(-1,0,0),0);R.localClippingEnabled=true;
function focoOn(p){if(VIEW!==1)return true;if(p.rol==='ctx')return true;if(INT==='reflujo'&&STEP===3&&p.rol==='esofago')return true;const g=GRP[p.rol];return g===STEP||(STEP===4&&p.rol==='delgado'&&false);}
function aplica(){if(!DATA)return;
  for(const n in M){const m=M[n],p=PM[n];if(!p)continue;let on=pieceVisible(n);m.visible=on;if(!on)continue;
    const atlas=/^(a_|g_|c_)/.test(n);m.layers.set(VIEW===2?(atlas?2:1):0);
    let op=p.op<1?p.op:1;if(VIEW===1&&atlas){if(focoOn(p))op=Math.min(op,FOP[p.rol]||1);else op=Math.min(op,.14);}
    const cp=(VIEW===1&&STEP===1&&p.clip)?[CLIP]:null;if(m.material.clippingPlanes!==cp){m.material.clippingPlanes=cp;m.material.needsUpdate=true;}
    if(VIEW===2&&atlas)op=(GRP[p.rol]-1===STEP?.55:.16)*(n==='a_higado'||n==='a_pancreas'?0:1);
    const mt=m.material;const tr=op<1;if(mt.transparent!==tr||mt.opacity!==op){mt.transparent=tr;mt.opacity=op;mt.depthWrite=!tr;mt.needsUpdate=true;}
    m.renderOrder=tr?2:0;}
  pose();buildParts();dirty=true;}
/* ───── deformación por peristaltismo (RGB = desplazamiento al eje, alfa = parámetro a lo largo del tubo) ───── */
function decod(g,n){const c=g.attributes.color,N=c.count,pos=g.attributes.position,off=new Float32Array(N*3),C0=new Float32Array(N*3),tt=new Float32Array(N),p0=new Float32Array(pos.array);
  for(let i=0;i<N;i++){const ox=(c.getX(i)-.5)*32,oy=(c.getY(i)-.5)*32,oz=(c.getZ(i)-.5)*32;off[3*i]=ox;off[3*i+1]=oy;off[3*i+2]=oz;C0[3*i]=p0[3*i]-ox;C0[3*i+1]=p0[3*i+1]-oy;C0[3*i+2]=p0[3*i+2]-oz;tt[i]=c.itemSize>3?c.getW(i):0;}
  g.deleteAttribute('color');g.setAttribute('color',new THREE.BufferAttribute(new Float32Array(N*3).fill(1),3));return {off,C0,t:tt,p0,n:N,g,pos:null};}
function defo(n,fn,tint){const d=DEF[n];if(!d)return;const pa=d.g.attributes.position.array;
  for(let i=0;i<d.n;i++){const s=fn(d.t[i]);pa[3*i]=d.C0[3*i]+d.off[3*i]*s;pa[3*i+1]=d.C0[3*i+1]+d.off[3*i+1]*s;pa[3*i+2]=d.C0[3*i+2]+d.off[3*i+2]*s;}
  d.g.attributes.position.needsUpdate=true;d.g.computeVertexNormals();dirty=true;}
const GA=(x,s)=>Math.exp(-x*x/(s*s));
/* La onda baja por el esófago: delante del bolo la pared se relaja (se abre) y detrás se contrae. t = 0 en el cardias y 1 arriba. */
const esoWave=u=>t=>1+.34*GA(t-u,.045)-.58*GA(t-(u+.12),.05)*sm(.02,.1,t)+.0;
function esoFn(){if(VIEW!==1||STEP!==2)return t=>1;
  if(INT==='acalasia')return t=>.42+1.22*sm(.08,.5,t)*(1-.12*sm(.86,1,t))-.0;       // estrecho abajo, dilatado arriba (SNE p. 605)
  if(INT==='reflujo')return t=>1;
  return esoWave(1-ST.w);}
function jejFn(){if(VIEW!==1||STEP!==5)return t=>1;
  if(INT==='ileo')return t=>1.42;                                                        // asas dilatadas y distendidas, sin onda, con gas (GRA pág. PDF 352; esquema)
  const u=[0,1,2,3].map(k=>(ST.w+k*.27)%1);return t=>{let s=1;for(const x of u)s-=.42*GA(t-x,.022);return Math.max(.4,s);};}
/* ───── epiglotis y paladar blando en la deglución ───── */
const PIV={a_epiglotis:[0,481,3],a_paladar:[0,553,34]};
function girar(n,ang){const m=M[n];if(!m)return;const pv=PIV[n];m.position.set(0,0,0);m.rotation.set(0,0,0);m.updateMatrix();
  m.position.set(pv[0],pv[1],pv[2]);m.rotation.x=ang;m.position.add(V.set(-pv[0],-pv[1],-pv[2]).applyEuler(m.rotation));dirty=true;}
function pose(){
  if(VIEW===1&&STEP===1){const sw=sm(.30,.5,ST.w)*(1-sm(.78,.95,ST.w));girar('a_epiglotis',-1.15*sw);girar('a_paladar',.55*sw);}
  else{girar('a_epiglotis',0);girar('a_paladar',0);}
  const ef=esoFn();defo('g_esofago',ef);defo('a_yeyuno',jejFn());tintEso();}
/* tinte: reflujo = mucosa inflamada en el tercio distal del esófago (SNE p. 605: puede inflamarse la membrana mucosa); en la endoscopia se tiñe la luz del esófago */
function tintEso(){const d=DEF.g_esofago;if(d){const c=d.g.attributes.color,red=INT==='reflujo'&&(VIEW===1&&(STEP===2||STEP===3)||VIEW===2),ar=c.array;let ch=false;
    for(let i=0;i<d.n;i++){const w=red?sm(.42,.03,d.t[i]):0,r=1,g=1-.74*w,b=1-.8*w;if(ar[3*i+1]!==g){ar[3*i]=r;ar[3*i+1]=g;ar[3*i+2]=b;ch=true;}}if(ch){c.needsUpdate=true;dirty=true;}}
  const l=M.l_esofago;if(l){const g=l.geometry,pos=g.attributes.position,c=g.attributes.color;if(!l.userData.c0){l.userData.c0=new Float32Array(c.array);let mn=1e9,mx=-1e9;for(let i=0;i<pos.count;i++){const y=pos.getY(i);mn=Math.min(mn,y);mx=Math.max(mx,y);}l.userData.y=[mn,mx];}
    const [mn,mx]=l.userData.y,red=INT==='reflujo'&&VIEW===2&&STEP===1,k=l.userData.k||0;const want=red?1:0;if(k!==want){l.userData.k=want;const ar=c.array,c0=l.userData.c0;
      for(let i=0;i<pos.count;i++){const t=(pos.getY(i)-mn)/(mx-mn);const w=want?Math.min(1,sm(.55,.05,t)*1.25)*(.7+.3*Math.sin(i*.37)):0;ar[3*i]=c0[3*i]*(1-w)+w*1.15;ar[3*i+1]=c0[3*i+1]*(1-w)+w*.06;ar[3*i+2]=c0[3*i+2]*(1-w)+w*.04;}c.needsUpdate=true;dirty=true;}}}
/* ───── partículas y trenes de bolo ───── */
const PSY=[];let PKEY='';
const TP=n=>TPL['tpl_'+n];
function mkInst(tp,n,tint){const mt=VCM();mt.roughness=.4;if(tint)mt.color.set(tint);if(tp==='acido'){mt.emissive.set(0x05521a);mt.emissiveIntensity=.7;mt.roughness=.3;}const im=new THREE.InstancedMesh(TP(tp).geometry,mt,n);im.frustumCulled=false;scene.add(im);return im;}
function clearParts(){for(const s of PSY){scene.remove(s.im);s.im.material.dispose();}PSY.length=0;}
function addSet(tp,n,fn,tint){if(!TP(tp)||n<=0)return;PSY.push({im:mkInst(tp,n,tint),n,fn});}
const TINT={1:'#e2b66a',2:'#e2b66a',3:'#cdb27f',4:'#e6c36a',5:'#efe2b5',6:'#9a7440'};
const TPQ={3:'quimo',4:'quimo',5:'quimo'};                                   // plantilla del contenido por paso: bolo (grumo) o quimo (papilla de fragmentos)
const ROUTE={1:1,2:2,3:3,4:4,5:5,6:6};
function buildParts(){if(!DATA)return;const key=[VIEW,STEP,INT].join();if(key===PKEY)return;PKEY=key;clearParts();
  if(VIEW===3){buildParts3();return;}
  if(VIEW!==1)return;const rt=RT[ROUTE[STEP]],len=LONG(rt);const o=new THREE.Vector3();
  const tren=(n,gap,sz,f0,fixed)=>addSet(TPQ[STEP]||'bolo',n,(i,tm,out)=>{const f=fixed!==undefined?fixed-i*gap/len:(ST.w-i*gap/len);if(f<0||f>1){out.s=0;out.p=o.set(0,-9999,0);return;}samp(rt,f,o);out.p=o.clone();out.s=sz*(1-.05*i)*(.85+.3*hash(i,3));out.r=i*1.7;},TINT[STEP]);
  if(STEP===1)tren(1,0,6.5);
  else if(STEP===2){if(INT==='acalasia')tren(8,8,5.2,.80);else if(INT==='reflujo')tren(1,0,.001);else tren(1,0,5.2);}
  else if(STEP===3){if(INT==='reflujo')tren(6,14,7,.98);else tren(9,24,7.5);}
  else if(STEP===4){tren(8,12,5.2);addSet('bilis',14,(i,tm,out)=>{const f=cl(.05+((tm*.07+hash(i,1))%1)*.35);samp(RT[4],f,o);out.p=o.clone().add(V.set(hash(i,5)*4-2,hash(i,6)*4-2,hash(i,7)*4-2));out.s=1.1+hash(i,2)*.6;},null);}
  else if(STEP===5){if(INT==='ileo'){addSet('gas',64,(i,tm,out)=>{samp(rt,hash(i,9),o);out.p=o.clone().add(V.set(Math.sin(tm*.7+i)*2.6,Math.cos(tm*.5+i*2)*2.6,Math.sin(tm*.4+i*3)*2));out.s=3.4+hash(i,4)*2.4;out.r=i;},'#b4bffc');tren(6,10,5,.3,.3);}else tren(11,22,5);}
  else if(STEP===6){tren(9,32,6.5);}
  if(INT==='reflujo'&&(STEP===2||STEP===3)){const ru=RT.acid;addSet('acido',30,(i,tm,out)=>{const ph=(tm*.1+hash(i,1))%1,f=ph*.5;samp(ru,f,o);out.p=o.clone().add(V.set(Math.sin(tm+i)*1.6,Math.cos(tm*.8+i*2)*.9,Math.cos(tm*1.3+i)*1.6));out.s=(2.3+hash(i,3)*1.3)*sm(0,.05,ph)*(1-sm(.93,1,ph));out.r=i;},null);}
  dirty=true;}
function buildParts3(){const o=new THREE.Vector3();
  if(STEP===3){const e=DATA.extra.vil,at=INT==='celiaquia',P=(at?e.Pa:e.P).map(p=>new THREE.Vector3(p[0],p[1],p[2])),n=P.length;
    const rt=[new THREE.Vector3(P[0].x,-26,P[0].z),...P];const len=at?5:7;
    addSet('quilo',at?3:8,(i,tm,out)=>{const f=1-((tm*.09+hash(i,2))%1)*.9;samp(rt,Math.min(f,at?.6:.86),o);out.p=o.clone();out.s=len*.42*(.8+.4*hash(i,3));out.r=i;},null);
    addSet('glu',at?3:8,(i,tm,out)=>{const f=1-((tm*.07+hash(i,5))%1)*.85;samp(rt,f*(at?.55:.8),o);out.p=o.clone().add(V.set(at?10:7,0,0));out.s=len*.28*(.8+.4*hash(i,6));out.r=i;},null);}
  else if(STEP===5){const cyc=(i,k,sp)=>(ST.t*sp+hash(i,k))%1;
    const mk=(tp,n,sz,sp,k,fn)=>addSet(tp,n,(i,tm,out)=>{const ph=cyc(i,k,sp),x=-20+hash(i,k+1)*40,z=-20+hash(i,k+2)*40;fn(ph,x,z,out,i);out.s=sz*(.85+.3*hash(i,k+3))*(1-sm(.9,1,ph));out.r=i;},null);
    mk('glu',16,.95,.06,10,(ph,x,z,out,i)=>{out.p=new THREE.Vector3(x+Math.sin(ph*9+i)*.5,52-58*ph,z+Math.cos(ph*7+i)*.5);});
    mk('aa',12,.9,.05,20,(ph,x,z,out,i)=>{out.p=new THREE.Vector3(x+Math.sin(ph*8+i)*.5,54-60*ph,z+Math.cos(ph*6+i)*.5);});
    mk('grasa',8,1.5,.045,30,(ph,x,z,out,i)=>{out.p=new THREE.Vector3(x,56-(ph<.62?60*ph:0)-(ph>=.62?0:0),z);if(ph>=.62)out.s=0;out.p.y=56-60*Math.min(ph,.62);});
    mk('quilo',6,2.1,.045,40,(ph,x,z,out,i)=>{const q=Math.max(0,(ph-.62)/.38);out.p=new THREE.Vector3(x+q*(x>0?20:-20)*0,-6-q*16,z);if(ph<.62){out.s=0;out.p.y=-999;}});}
  dirty=true;}
function stepParts(dt){ST.t+=dt;for(const s of PSY){const o={p:null,s:1,r:0};for(let i=0;i<s.n;i++){o.s=1;o.r=0;s.fn(i,ST.t,o);dum.position.copy(o.p);dum.scale.setScalar(Math.max(.0001,o.s));dum.rotation.set(o.r*.7,o.r,o.r*.3);dum.updateMatrix();s.im.setMatrixAt(i,dum.matrix);}s.im.instanceMatrix.needsUpdate=true;}}
/* ───── encuadre ───── */
const FIT={1:{1:[-70,10,440,585,-60,100],2:[-34,34,186,486,-44,34],3:[-60,125,92,236,-44,74],4:[-96,62,28,162,-30,60],5:[-100,118,-54,110,-34,56],6:[-140,140,-196,150,-80,50]}};
const FIT3={1:[-52,52,-4,56,-48,48],2:[-66,66,-16,26,-62,62],3:[-52,52,-12,124,-32,32],'3a':[-27,27,-10,36,-22,22],4:[-42,66,-20,76,-30,30],5:[-31,31,-7,41,-31,31]};
const ANG3={1:[.55,1.15],2:[1.15,1.2],3:[Math.PI,1.5],4:[.08,1.5],5:[.25,1.3]};
const ANG={1:{1:[1.5708,1.5708],2:[.05,1.5],3:[.05,1.5],4:[.05,1.5],5:[.05,1.5],6:[.05,1.5]}};
let tw=null;
const isPh=()=>cv.clientWidth<=520;
function FITB(){if(VIEW===1)return (STEP===3&&INT==='reflujo')?[-60,125,92,300,-44,74]:FIT[1][STEP];if(VIEW===3)return (STEP===3&&INT==='celiaquia')?FIT3['3a']:FIT3[STEP];return null;}
function fit(inst){const bx=FITB();if(!bx)return;const cx=(bx[0]+bx[1])/2,cy=(bx[2]+bx[3])/2,cz=(bx[4]+bx[5])/2,aspect=cam.aspect||1.4,lane=isPh()?1.05:1.62;
  const H=Math.max(bx[3]-bx[2],(bx[1]-bx[0])*lane/aspect)*(isPh()?1.20:1.12),r=H/(2*Math.tan(THREE.MathUtils.degToRad(15)))+(bx[5]-bx[4])*.3;
  const a=VIEW===3?ANG3[STEP]:((ANG[VIEW]||{})[STEP]||[.05,1.5]);const goal={tx:cx,ty:cy-(isPh()?(bx[3]-bx[2])*.04:0),tz:cz,r,th:a[0],ph:a[1]};
  if(inst){Object.assign(orb,goal);tw=null;}else tw={from:Object.assign({},orb),to:goal,t0:performance.now(),d:900};dirty=true;lbDirty=true;}
function stepTw(now){if(!tw)return;const k=cl((now-tw.t0)/tw.d),e=k*k*(3-2*k);for(const q of ['tx','ty','tz','r','th','ph'])orb[q]=tw.from[q]+(tw.to[q]-tw.from[q])*e;if(k>=1)tw=null;dirty=true;lbDirty=true;}
/* ───── cámara ───── */
function camUp(){if(VIEW===2){const rt=RT['e'+(STEP+1)];if(!rt){return;}const f=ST.w,p=samp(rt,f,new THREE.Vector3()),t=tang(rt,f,new THREE.Vector3());
    const up=Math.abs(t.y)>.8?new THREE.Vector3(0,0,1):new THREE.Vector3(0,1,0);const side=new THREE.Vector3().crossVectors(t,up).normalize(),upv=new THREE.Vector3().crossVectors(side,t).normalize();
    const d=t.clone().multiplyScalar(Math.cos(eye.yaw)*Math.cos(eye.pit)).addScaledVector(side,-Math.sin(eye.yaw)*Math.cos(eye.pit)).addScaledVector(upv,Math.sin(eye.pit)).normalize();
    cam.up.copy(upv);cam.position.copy(p);cam.lookAt(p.clone().add(d));cam.fov=78;cam.near=.25;cam.far=900;cam.updateProjectionMatrix();head.position.copy(p).addScaledVector(t,.5);return;}
  cam.fov=30;cam.near=.5;cam.far=6000;cam.up.set(0,1,0);cam.position.set(orb.tx+orb.r*Math.sin(orb.ph)*Math.sin(orb.th),orb.ty+orb.r*Math.cos(orb.ph),orb.tz+orb.r*Math.sin(orb.ph)*Math.cos(orb.th));cam.lookAt(orb.tx,orb.ty,orb.tz);cam.updateProjectionMatrix();}
