/* Motor de micro/osteona.html (B10.1). Se inserta en la página por tools/neuro/osteona_montar.js entre los textos y el cierre. */
const L=()=>T[LANG];
const INTS={1:['nor','osteoporosis','callo']};
/* ───── escena ───── */
const cv=$('c'),R=new THREE.WebGLRenderer({canvas:cv,antialias:true,alpha:true,preserveDrawingBuffer:/[?&]qa\b/.test(location.search)});
R.setPixelRatio(Math.min(2,devicePixelRatio||1));R.outputEncoding=THREE.sRGBEncoding;R.toneMapping=THREE.ACESFilmicToneMapping;R.toneMappingExposure=1.05;R.autoClear=false;
const scene=new THREE.Scene(),cam=new THREE.PerspectiveCamera(30,1,0.5,6000);
const hemi=new THREE.HemisphereLight(0xdfe8ff,0x2a2030,0.85);scene.add(hemi);
const key=new THREE.DirectionalLight(0xfff2e6,1.0);scene.add(key);const rim=new THREE.DirectionalLight(0x93c5fd,0.55);scene.add(rim);
const M={},PM={};let DATA=null,dirty=true,selK=null;
const ST={mov:false,auto:false,slow:false,w:0,t:0};let STEP=1,INT='nor';
const cl=(x,a=0,b=1)=>Math.min(b,Math.max(a,x));
const VCM=()=>new THREE.MeshStandardMaterial({color:0xffffff,vertexColors:true,roughness:.55,metalness:0,side:THREE.DoubleSide});
/* ───── órbita ───── */
const orb={th:.1,ph:1.45,r:300,tx:0,ty:0,tz:0};
const P=new Map();let pd=0,moved=0;
cv.addEventListener('pointerdown',e=>{cv.setPointerCapture(e.pointerId);P.set(e.pointerId,[e.clientX,e.clientY,e.button]);moved=0;ST.mov=false;});
cv.addEventListener('pointerup',e=>{if(P.has(e.pointerId)&&P.size===1&&moved<5)pick(e);P.delete(e.pointerId);pd=0;});cv.addEventListener('pointercancel',e=>{P.delete(e.pointerId);pd=0;});
cv.addEventListener('pointermove',e=>{const p=P.get(e.pointerId);if(!p)return;const dx=e.clientX-p[0],dy=e.clientY-p[1];moved+=Math.abs(dx)+Math.abs(dy);p[0]=e.clientX;p[1]=e.clientY;
  if(P.size>=2){const a=[...P.values()],d=Math.hypot(a[0][0]-a[1][0],a[0][1]-a[1][1]);if(pd)orb.r*=pd/d;pd=d;}
  else if(p[2]===2||e.shiftKey){const k=orb.r*.0016;const c=Math.cos(orb.th),s=Math.sin(orb.th);orb.tx-=dx*k*c;orb.tz+=dx*k*s;orb.ty+=dy*k;}
  else{orb.th-=dx*.008;orb.ph=Math.min(2.9,Math.max(.25,orb.ph-dy*.008));}
  orb.r=Math.min(4000,Math.max(8,orb.r));tw=null;dirty=true;lbDirty=true;});
cv.addEventListener('wheel',e=>{e.preventDefault();orb.r=Math.min(4000,Math.max(8,orb.r*Math.exp(e.deltaY*.0012)));tw=null;dirty=true;lbDirty=true;},{passive:false});
cv.addEventListener('contextmenu',e=>e.preventDefault());
const RC=new THREE.Raycaster(),V=new THREE.Vector3(),V2=new THREE.Vector3(),V4=new THREE.Vector3();
/* ───── piezas: visibilidad según paso y variante; el callo se muestra según la fase (ST.w) ───── */
const stage=()=>ST.w<.34?0:ST.w<.67?1:2;
function pieceVisible(n){const p=PM[n];if(!p||!p.v||!p.v.includes(1))return false;const s=p.s&&p.s[1];if(s&&!s.includes(STEP))return false;if(p.i&&!p.i.includes(INT))return false;if(p.w!==undefined&&p.w!==stage())return false;return true;}
function aplica(){if(!DATA)return;
  for(const n in M){const m=M[n],p=PM[n];if(!p)continue;const on=pieceVisible(n);m.visible=on;if(!on)continue;
    const op=p.op<1?p.op:1,mt=m.material,tr=op<1;if(mt.transparent!==tr||mt.opacity!==op){mt.transparent=tr;mt.opacity=op;mt.depthWrite=!tr;mt.needsUpdate=true;}
    m.renderOrder=tr?2:0;}
  dirty=true;}
/* ───── encuadre: caja (x0,x1,y0,y1,z0,z1) y ángulos por paso ───── */
const FIT={1:[-70,70,-240,240,-60,60],2:[-30,30,-42,54,-30,30],3:[-38,38,-14,30,-39,31],4:[-22,22,-23,21,-22,22],5:[-46,46,-30,30,-14,10],6:[-34,34,-26,30,-24,24]};
const ANG={1:[.5,1.45],2:[.45,1.35],3:[.5,.95],4:[.6,1.3],5:[0,1.5708],6:[.5,1.2]};
let tw=null;
const isPh=()=>cv.clientWidth<=520;
function fit(inst){const bx=FIT[STEP];if(!bx)return;const cx=(bx[0]+bx[1])/2,cy=(bx[2]+bx[3])/2,cz=(bx[4]+bx[5])/2,aspect=cam.aspect||1.4,lane=isPh()?1.05:1.62;
  const H=Math.max(bx[3]-bx[2],(bx[1]-bx[0])*lane/aspect)*(isPh()?1.2:1.12),r=H/(2*Math.tan(THREE.MathUtils.degToRad(15)))+(bx[5]-bx[4])*.3;
  const a=ANG[STEP];const goal={tx:cx,ty:cy-(isPh()?(bx[3]-bx[2])*.04:0),tz:cz,r,th:a[0],ph:a[1]};
  if(inst){Object.assign(orb,goal);tw=null;}else tw={from:Object.assign({},orb),to:goal,t0:performance.now(),d:900};dirty=true;lbDirty=true;}
function stepTw(now){if(!tw)return;const k=cl((now-tw.t0)/tw.d),e=k*k*(3-2*k);for(const q of ['tx','ty','tz','r','th','ph'])orb[q]=tw.from[q]+(tw.to[q]-tw.from[q])*e;if(k>=1)tw=null;dirty=true;lbDirty=true;}
function camUp(){cam.fov=30;cam.near=.5;cam.far=6000;cam.up.set(0,1,0);cam.position.set(orb.tx+orb.r*Math.sin(orb.ph)*Math.sin(orb.th),orb.ty+orb.r*Math.cos(orb.ph),orb.tz+orb.r*Math.sin(orb.ph)*Math.cos(orb.th));cam.lookAt(orb.tx,orb.ty,orb.tz);cam.updateProjectionMatrix();}
