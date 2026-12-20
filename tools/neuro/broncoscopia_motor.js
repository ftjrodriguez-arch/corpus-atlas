/* Motor de micro/broncoscopia.html (B10.2). Se inserta en la página por tools/neuro/broncoscopia_montar.js entre los textos y el cierre. */
const L=()=>T[LANG];
const INTS={1:['nor'],2:['nor','cuerpo','tumor']};
/* ───── escena ───── */
const cv=$('c'),R=new THREE.WebGLRenderer({canvas:cv,antialias:true,alpha:true,preserveDrawingBuffer:/[?&]qa\b/.test(location.search)});
R.setPixelRatio(Math.min(2,devicePixelRatio||1));R.outputEncoding=THREE.sRGBEncoding;R.toneMapping=THREE.ACESFilmicToneMapping;R.toneMappingExposure=1.0;R.autoClear=false;
const scene=new THREE.Scene(),cam=new THREE.PerspectiveCamera(30,1,0.5,6000),cam2=new THREE.PerspectiveCamera(30,1,0.5,6000);
const hemi=new THREE.HemisphereLight(0xdfe8ff,0x1a1426,0.8);scene.add(hemi);
const key=new THREE.DirectionalLight(0xfff2e6,0.9);scene.add(key);const rim=new THREE.DirectionalLight(0x93c5fd,0.5);scene.add(rim);
const head=new THREE.PointLight(0xfff0e0,0,160,1.3);scene.add(head);
const M={},PM={};let DATA=null,dirty=true,selK=null;
const ST={mov:false,auto:false,slow:false,w:0,t:0};let STEP=1,INT='nor';
const cl=(x,a=0,b=1)=>Math.min(b,Math.max(a,x));
const VCM=()=>new THREE.MeshStandardMaterial({color:0xffffff,vertexColors:true,roughness:.5,metalness:0,side:THREE.DoubleSide});
/* ───── órbita (vista 1) y mirada (vista 2) ───── */
const orb={th:.1,ph:1.45,r:300,tx:0,ty:0,tz:0},eye={yaw:0,pit:0};
const P=new Map();let pd=0,moved=0;
cv.addEventListener('pointerdown',e=>{cv.setPointerCapture(e.pointerId);P.set(e.pointerId,[e.clientX,e.clientY,e.button]);moved=0;ST.mov=false;});
cv.addEventListener('pointerup',e=>{if(P.has(e.pointerId)&&P.size===1&&moved<5)pick(e);P.delete(e.pointerId);pd=0;});cv.addEventListener('pointercancel',e=>{P.delete(e.pointerId);pd=0;});
cv.addEventListener('pointermove',e=>{const p=P.get(e.pointerId);if(!p)return;const dx=e.clientX-p[0],dy=e.clientY-p[1];moved+=Math.abs(dx)+Math.abs(dy);p[0]=e.clientX;p[1]=e.clientY;
  if(VIEW===2){eye.yaw=cl(eye.yaw-dx*.006,-2.6,2.6);eye.pit=cl(eye.pit-dy*.006,-1.2,1.2);dirty=true;lbDirty=true;return;}
  if(P.size>=2){const a=[...P.values()],d=Math.hypot(a[0][0]-a[1][0],a[0][1]-a[1][1]);if(pd)orb.r*=pd/d;pd=d;}
  else if(p[2]===2||e.shiftKey){const k=orb.r*.0016;const c=Math.cos(orb.th),s=Math.sin(orb.th);orb.tx-=dx*k*c;orb.tz+=dx*k*s;orb.ty+=dy*k;}
  else{orb.th-=dx*.008;orb.ph=Math.min(2.9,Math.max(.25,orb.ph-dy*.008));}
  orb.r=Math.min(4000,Math.max(8,orb.r));tw=null;dirty=true;lbDirty=true;});
cv.addEventListener('wheel',e=>{e.preventDefault();if(VIEW===2){ST.w=cl(ST.w+(e.deltaY>0?.008:-.008));ST.mov=false;ui(false);dirty=true;lbDirty=true;return;}orb.r=Math.min(4000,Math.max(8,orb.r*Math.exp(e.deltaY*.0012)));tw=null;dirty=true;lbDirty=true;},{passive:false});
cv.addEventListener('contextmenu',e=>e.preventDefault());
const RC=new THREE.Raycaster(),V=new THREE.Vector3(),V2=new THREE.Vector3(),V4=new THREE.Vector3();
const PKEY_='';let PKEY='';const PSY=[];
/* ───── rutas del endoscopio (mm del atlas menos E0) ───── */
const RT={};
function rutas(){const m=a=>a.map(p=>new THREE.Vector3(p[0],p[1],p[2])),e=DATA.extra.rutas;for(const k of ['e1','e2','e3','e4'])RT[k]=m(e[k]);}
function samp(rt,f,o){f=cl(f,0,1);const x=f*(rt.length-1),i=Math.min(rt.length-2,Math.floor(x)),t=x-i;return (o||new THREE.Vector3()).copy(rt[i]).lerp(rt[i+1],t);}
function tang(rt,f,o){const a=samp(rt,Math.max(0,f-.03),V4.clone()),b=samp(rt,Math.min(1,f+.03),V2.clone());return (o||new THREE.Vector3()).copy(b).sub(a).normalize();}
/* ───── piezas: visibilidad, mapa (capa 2) y foco ───── */
function pieceVisible(n){const p=PM[n];if(!p||!p.v||!p.v.includes(VIEW))return false;const s=p.s&&p.s[VIEW];if(s&&!s.includes(STEP))return false;if(p.i&&!p.i.includes(INT))return false;return true;}
const FOC={1:['traquea','cart','ctx'],2:['traquea','cart','bp'],3:['bp','lob','seg'],4:['bp','lob','seg']};
function aplica(){if(!DATA)return;
  for(const n in M){const m=M[n],p=PM[n];if(!p)continue;const on=pieceVisible(n);m.visible=on;if(!on)continue;
    const atlas=/^(a_)/.test(n);m.layers.set(VIEW===2?(atlas?2:1):0);
    let op=p.op<1?p.op:1;
    if(VIEW===1&&atlas){const g=p.rol,f=(FOC[STEP]||[]);if(g==='pul')op=STEP>=3?(((STEP===3&&/(sd|md|id)$/.test(n))||(STEP===4&&/(si|ii)$/.test(n)))?.22:.07):.08;else if(!f.includes(g)&&g!=='ctx')op=Math.min(op,.3);}
    if(VIEW===2&&atlas)op=p.rol==='pul'?0:(p.rol==='cart'?.9:.55);
    const mt=m.material,tr=op<1;if(mt.transparent!==tr||mt.opacity!==op){mt.transparent=tr;mt.opacity=op;mt.depthWrite=!tr;mt.needsUpdate=true;}
    m.renderOrder=tr?2:0;}
  dirty=true;}
function pose(){}
function buildParts(){}
/* ───── encuadre ───── */
const FIT={1:{1:[-32,32,-50,104,-42,40],2:[-52,62,-76,6,-50,26],3:[-134,12,-150,40,-80,60],4:[-4,134,-150,40,-80,60]}};
const ANG={1:{1:[.2,1.5],2:[.1,1.45],3:[.25,1.4],4:[-.25,1.4]}};
let tw=null;
const isPh=()=>cv.clientWidth<=520;
function FITB(){return VIEW===1?FIT[1][STEP]:null;}
function fit(inst){const bx=FITB();if(!bx)return;const cx=(bx[0]+bx[1])/2,cy=(bx[2]+bx[3])/2,cz=(bx[4]+bx[5])/2,aspect=cam.aspect||1.4,lane=isPh()?1.05:1.62;
  const H=Math.max(bx[3]-bx[2],(bx[1]-bx[0])*lane/aspect)*(isPh()?1.20:1.12),r=H/(2*Math.tan(THREE.MathUtils.degToRad(15)))+(bx[5]-bx[4])*.3;
  const a=ANG[1][STEP];const goal={tx:cx,ty:cy-(isPh()?(bx[3]-bx[2])*.04:0),tz:cz,r,th:a[0],ph:a[1]};
  if(inst){Object.assign(orb,goal);tw=null;}else tw={from:Object.assign({},orb),to:goal,t0:performance.now(),d:900};dirty=true;lbDirty=true;}
function stepTw(now){if(!tw)return;const k=cl((now-tw.t0)/tw.d),e=k*k*(3-2*k);for(const q of ['tx','ty','tz','r','th','ph'])orb[q]=tw.from[q]+(tw.to[q]-tw.from[q])*e;if(k>=1)tw=null;dirty=true;lbDirty=true;}
/* ───── cámara ───── */
function camUp(){if(VIEW===2){const rt=RT['e'+STEP];if(!rt)return;const f=ST.w,p=samp(rt,f,new THREE.Vector3()),t=tang(rt,f,new THREE.Vector3());
    const up=Math.abs(t.y)>.8?new THREE.Vector3(0,0,1):new THREE.Vector3(0,1,0);const side=new THREE.Vector3().crossVectors(t,up).normalize(),upv=new THREE.Vector3().crossVectors(side,t).normalize();
    const d=t.clone().multiplyScalar(Math.cos(eye.yaw)*Math.cos(eye.pit)).addScaledVector(side,-Math.sin(eye.yaw)*Math.cos(eye.pit)).addScaledVector(upv,Math.sin(eye.pit)).normalize();
    cam.up.copy(upv);cam.position.copy(p);cam.lookAt(p.clone().add(d));cam.fov=78;cam.near=.25;cam.far=700;cam.updateProjectionMatrix();head.position.copy(p).addScaledVector(t,.5);return;}
  cam.fov=30;cam.near=.5;cam.far=6000;cam.up.set(0,1,0);cam.position.set(orb.tx+orb.r*Math.sin(orb.ph)*Math.sin(orb.th),orb.ty+orb.r*Math.cos(orb.ph),orb.tz+orb.r*Math.sin(orb.ph)*Math.cos(orb.th));cam.lookAt(orb.tx,orb.ty,orb.tz);cam.updateProjectionMatrix();}
