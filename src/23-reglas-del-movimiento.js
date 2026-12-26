/* ───────── Reglas cinemáticas y ajustes del modelo: límites articulares, ritmo escapulohumeral y rotaciones acopladas ─────────
   Toda postura (rango articular, pruebas clínicas y movimientos funcionales) pasa por aquí antes de deformar el modelo.
   Valores en la convención del lado derecho (grados). */
const LIM={shoulder:{x:[-180,60],z:[-180,45],y:[-90,110],w:[-45,125]},sc:{z:[-30,10],y:[-15,15]},acr:{z:[-45,5],x:[-30,30],y:[-30,30]},elbow:{x:[-150,13]},wrist:{x:[-80,70],z:[-25,35]},
 hip:{x:[-125,20],/* v173: extensión 20° (AAOS) */z:[-45,30],y:[-45,45]},knee:{x:[-10,140],y:[-40,30],z:[-10,10]},ankle:{x:[-25,50],z:[-15,35]},
 cervical:{x:[-50,50],z:[-45,45],y:[-60,60]},ao:{x:[-25,15]},aa:{y:[-45,45]},trunk:{x:[-30,85],z:[-35,35],y:[-45,45]},lumb:{x:[-25,55],z:[-20,20],y:[-6,6]},thor:{x:[-25,40],z:[-30,30],y:[-40,40]},
 tmj:{x:[0,35],y:[-12,12]},cmc:{x:[-70,10],z:[-20,20],y:[-10,50]},mcp1:{z:[-10,60]},ip1:{z:[-20,80]}};
for(const f of [2,3,4,5]){LIM['mcp'+f]={x:[-90,45],z:[-25,25]};LIM['pip'+f]={x:[-110,0]};LIM['dip'+f]={x:[-90,10]};}for(const f of [1,2,3,4,5])LIM['mtp'+f]={x:[-70,45]};
/* ───── Articulación escapulotorácica ─────
   El contorno real del tórax se guarda como un mapa de radios (por altura y ángulo alrededor del eje del tórax),
   construido con las costillas 1.ª a 10.ª y rellenando los espacios intercostales. La escápula debe deslizarse sobre
   ese contorno: en cada postura se busca la menor corrección de su báscula (x) y de su rotación interna-externa (y)
   que la deja apoyada con la misma separación que en reposo (serrato anterior y subescapular), sin atravesar nunca
   las costillas ni separarse de ellas (escápula alada). */
let STC=null;const STC_DY=0.01,STC_DT=2,STC_C=new Map();
function stcInit(){if(BONEV!==BONEV0)boneReset();if(STC&&STC.ok)return STC;
  const ribs=meshes.filter(m=>m.userData.c&&sexOk(m.userData.sys)&&/^(First|Second|Third|Fourth|Fifth|Sixth|Seventh|Eighth|Ninth|Tenth) rib$/.test(m.userData.c.en));
  const scs={R:null,L:null};for(const m of meshes){const c=m.userData.c;if(c&&c.en==='Scapula'&&sexOk(m.userData.sys)){if(c.side==='derecho')scs.R=m;else if(c.side==='izquierdo')scs.L=m;}}
  if(ribs.length<16||!scs.R)return null;
  let zc=0,n0=0,y0=1e9,y1=-1e9;const P=[];for(const m of ribs){const a=m.userData.rest||m.geometry.attributes.position.array;for(let i=0;i<a.length;i+=3){P.push(a[i],a[i+1],a[i+2]);zc+=a[i+2];n0++;if(a[i+1]<y0)y0=a[i+1];if(a[i+1]>y1)y1=a[i+1];}}zc/=n0;
  const NY=Math.ceil((y1-y0)/STC_DY)+1,NT=360/STC_DT,R=new Float32Array(NY*NT).fill(-1);
  for(let i=0;i<P.length;i+=3){const x=P[i],y=P[i+1],z=P[i+2]-zc,r=Math.hypot(x,z);const iy=Math.round((y-y0)/STC_DY),it=((Math.round(Math.atan2(x,z)*180/Math.PI/STC_DT)%NT)+NT)%NT,q=iy*NT+it;if(r>R[q])R[q]=r;}
  /* espacios intercostales: se rellenan por interpolación vertical entre costillas, y luego se suaviza en ángulo */
  for(let it=0;it<NT;it++){let last=-1;for(let iy=0;iy<NY;iy++){const q=iy*NT+it;if(R[q]<0)continue;if(last>=0&&iy-last>1){const a=R[last*NT+it],b=R[q];for(let k=last+1;k<iy;k++)R[k*NT+it]=a+(b-a)*(k-last)/(iy-last);}last=iy;}}
  const R2=new Float32Array(R);for(let iy=0;iy<NY;iy++)for(let it=0;it<NT;it++){let m=R[iy*NT+it];for(const d of [-1,1]){const v=R[iy*NT+((it+d+NT)%NT)];if(v>m)m=v;}R2[iy*NT+it]=m;}
  const map={y0,NY,NT,zc,R:R2};
  const side={};for(const s of ['R','L']){const m=scs[s];if(!m)continue;const a=m.userData.rest||m.geometry.attributes.position.array,n=a.length/3,st=Math.max(1,(n/500)|0),pts=[];
    for(let i=0;i<n;i+=st)pts.push(new V3(a[i*3],a[i*3+1],a[i*3+2]));
    let g0=1e9;const gs=pts.map(p=>{const g=stcG(map,p);if(g<g0)g0=g;return g;});
    /* solo cuentan los puntos de la cara costal: los que en reposo están a menos de 3 cm del tórax */
    const near=pts.filter((p,i)=>gs[i]<g0+0.03);side[s]={pts:near,g0};}
  STC={ok:true,map,side};return STC;}
/* separación de un punto al contorno torácico (positiva fuera, negativa dentro); fuera del mapa no limita */
function stcG(M,p){const iy=Math.round((p.y-M.y0)/STC_DY);if(iy<0||iy>=M.NY)return 1;const z=p.z-M.zc,it=((Math.round(Math.atan2(p.x,z)*180/Math.PI/STC_DT)%M.NT)+M.NT)%M.NT,R=M.R[iy*M.NT+it];if(R<0)return 1;return Math.sqrt(p.x*p.x+z*z)-R;}
const _stq=new V3();
const _stm=new THREE.Matrix4(),_stn=new Q(),_stt=new V3();
function stcMin(T,S,qa,pa,qs,ps){let mn=1e9;/* los dos giros, en una matriz */const e=_stm.makeRotationFromQuaternion(_stn.copy(qs).multiply(qa)).elements,t=_stt.copy(pa).sub(ps).applyQuaternion(qs).add(ps);for(const p of T.side[S].pts){const x=p.x-pa.x,y=p.y-pa.y,z=p.z-pa.z;_stq.set(e[0]*x+e[4]*y+e[8]*z+t.x,e[1]*x+e[5]*y+e[9]*z+t.y,e[2]*x+e[6]*y+e[10]*z+t.z);const g=stcG(T.map,_stq);if(g<mn)mn=g;}return mn;}
/* separación de la cara costal de la escápula al tórax, como mínimo suave (log-suma-exp, κ = 2 mm) de las separaciones de sus puntos, con el
   contorno interpolado (gxThx): varía de forma continua con los giros, a diferencia del mínimo con la celda más cercana */
const STC_K=0.002;
function stcSoft(T,S,qa,pa,qs,ps){const e=_stm.makeRotationFromQuaternion(_stn.copy(qs).multiply(qa)).elements,t=_stt.copy(pa).sub(ps).applyQuaternion(qs).add(ps),P=T.side[S].pts,g=T.side[S].gb||(T.side[S].gb=new Float64Array(P.length));let mn=1e9;
  for(let i=0;i<P.length;i++){const p=P[i],x=p.x-pa.x,y=p.y-pa.y,z=p.z-pa.z;const v=gxThx(T.map,e[0]*x+e[4]*y+e[8]*z+t.x,e[1]*x+e[5]*y+e[9]*z+t.y,e[2]*x+e[6]*y+e[10]*z+t.z);g[i]=v;if(v<mn)mn=v;}
  let sm=0;for(let i=0;i<P.length;i++)sm+=Math.exp(-(g[i]-mn)/STC_K);STC_H=mn;/* el mínimo real (interpolado) de esta misma llamada */return mn-STC_K*Math.log(sm);}
let STC_H=0;
function stcApply(c,side){const T=stcInit();if(!T)return;
  for(const k of Object.keys(c)){const [node,sx]=k.split('_');if(node!=='acr')continue;const S=sx||side;if(!T.side[S])continue;
    const ja=JOINTS['acr_'+S],js=JOINTS['sc_'+S];if(!ja||!js)continue;const ks='sc'+(sx?'_'+sx:'');
    const ca=c[k],rq=v=>({x:Math.round(v.x*1e3)/1e3,y:Math.round(v.y*1e3)/1e3,z:Math.round(v.z*1e3)/1e3,w:Math.round((v.w||0)*1e3)/1e3}),c0=rq(ca),cs=rq(c[ks]||{x:0,y:0,z:0,w:0}),qs=qOf('sc_'+S,cs),tol=0.003;
    const ck=S+[c0.x,c0.y,c0.z,c0.w,cs.x,cs.y,cs.z,cs.w].join(',');const hit=STC_C.get(ck);if(hit){ca.x+=hit[0];ca.y+=hit[1];continue;}
    const sd=T.side[S];if(sd.g0s==null){const I=new Q();sd.g0s=stcSoft(T,S,I,ja.pivot,I,js.pivot);sd.g0h=STC_H;}const lo=sd.g0s-tol,hi=sd.g0s+0.012,loh=sd.g0h-tol;
    const ev=(dx,dy)=>stcSoft(T,S,qOf('acr_'+S,{x:c0.x+dx,y:c0.y+dy,z:c0.z,w:c0.w}),ja.pivot,qs,js.pivot);
    /* corrección mínima (báscula x y rotación y de la escápula) que la deja apoyada a la misma separación que en reposo: pasos de Gauss-Newton
       hacia la banda [g0−3 mm, g0+12 mm] desde (0,0), un número fijo de veces. Antes era una búsqueda en rejilla de 1° (con las entradas
       redondeadas a 0,5°) y la escápula giraba a saltos de 1°; así la corrección es una función continua de la postura */
    let dx=0,dy=0;const h=0.25;
    /* la banda se mide con el mínimo suave, que queda por debajo del real; además, el mínimo real no baja de 3 mm por debajo del de reposo
       (biomecanico-jefe: con solo el suave la escápula entraba hasta 5 mm en el tórax). Con max(), sigue siendo continuo */
    for(let it=0;it<8;it++){const m=ev(dx,dy),mh=STC_H;let r=(m<lo?lo:m>hi?hi:m)-m;if(mh<loh)r=Math.max(r,loh-mh+0.0005);if(r===0)break;const gx=(ev(dx+h,dy)-m)/h,gy=(ev(dx,dy+h)-m)/h,gg=gx*gx+gy*gy+1e-10;
      let ux=r*gx/gg,uy=r*gy/gg;const L=Math.hypot(ux,uy),f=L>8?8/L:1;dx=_cl(dx+ux*f,-35,35);dy=_cl(dy+uy*f,-35,35);}
    if(STC_C.size>4000)STC_C.clear();STC_C.set(ck,[dx,dy]);ca.x+=dx;ca.y+=dy;}}

let TILT=-0.8,WRAP=0.15,SCY=0.8;
/* ───── Complejo del hombro según la ISB (Wu 2005) ─────
   Los valores del hombro que recibe physio son la posición del húmero respecto al TÓRAX (plano de elevación, elevación
   y rotación axial), que es lo que mide el goniómetro. A partir de la elevación real del húmero se colocan la clavícula
   y la escápula con datos medidos in vivo con agujas óseas (Ludewig et al. 2009; Borstad y Ludewig 2002), la escápula
   se apoya sobre el contorno de las costillas (stcApply) y por último se calcula la glenohumeral que falta para que el
   húmero quede exactamente donde se pidió: GH = (clavícula·escápula)⁻¹ · húmero-tórax. */
/* rotación superior escapulotorácica añadida a la de reposo (°) según la elevación húmero-torácica (°) */
const ST_UR=[[0,0],[20,3],[40,11],[60,17],[80,24],[100,30],[120,35],[150,42],[180,47]];
/* spline cúbica monótona (Fritsch–Carlson) que pasa por los puntos de la tabla: los mismos valores en sus puntos, sin codos entre tramos
   (la recta por tramos cambiaba de pendiente de golpe en cada punto y la escápula y la glenohumeral con ella) */
function stSlopes(T){if(T.d)return T.d;const n=T.length,h=[],m=[];for(let i=0;i+1<n;i++){h.push(T[i+1][0]-T[i][0]);m.push((T[i+1][1]-T[i][1])/h[i]);}
  const d=new Array(n);for(let i=1;i+1<n;i++){if(m[i-1]*m[i]<=0)d[i]=0;else{const w1=2*h[i]+h[i-1],w2=h[i]+2*h[i-1];d[i]=(w1+w2)/(w1/m[i-1]+w2/m[i]);}}
  const end=(h0,h1,m0,m1)=>{let v=((2*h0+h1)*m0-h0*m1)/(h0+h1);if(v*m0<=0)v=0;else if(m0*m1<=0&&Math.abs(v)>Math.abs(3*m0))v=3*m0;return v;};
  d[0]=end(h[0],h[1],m[0],m[1]);d[n-1]=end(h[n-2],h[n-3],m[n-2],m[n-3]);return T.d=d;}
function stInterp(T,e){if(e<=T[0][0])return T[0][1];const d=stSlopes(T);for(let i=1;i<T.length;i++){if(e<=T[i][0]){const [a,va]=T[i-1],[b,vb]=T[i],h=b-a,t=(e-a)/h,t2=t*t,t3=t2*t;
      return (2*t3-3*t2+1)*va+(t3-2*t2+t)*h*d[i-1]+(-2*t3+3*t2)*vb+(t3-t2)*h*d[i];}}return T[T.length-1][1];}
const _cl=(v,a,b)=>v<a?a:v>b?b:v,_ss=t=>{t=_cl(t,0,1);return t*t*(3-2*t);};
function physio(c,side){
  for(const k of Object.keys(c)){const [node,sx]=k.split('_');const S=sx||side,fl=S==='L'?-1:1,v=c[k];
    if(node==='shoulder'){const ab=-(v.z*fl);
      /* v173: los dos acoplamientos son datos (data/rom_ajustes.json, «hombro»): rotación externa en la abducción para que el troquíter pase bajo el acromion,
         y rotación interna añadida en la flexión, que solo reduce la rotación externa medida del húmero respecto al tórax */
      const HA=ROM_AJ.hombro;
      if(ab>HA.abd_rot.desde)v.y-=(ab-HA.abd_rot.desde)*HA.abd_rot.grados_por_grado*fl;
      if(-v.x>HA.flex_rot.desde)v.y+=(-v.x-HA.flex_rot.desde)*HA.flex_rot.grados_por_grado*fl;/* al flexionar por encima de la horizontal el húmero rota hacia dentro (acoplamiento simétrico al de la abducción; la cantidad es orientativa y está pendiente de contrastar y de revisión profesional). Sin esa rotación, el giro calculado del húmero sobre su eje largo respecto a la escápula era tan grande que las mallas del redondo mayor y el dorsal ancho tenían que rodear el hueso */
      const hz=(v.w||0)*fl;if(hz>20){const kc='sc'+(sx?'_'+sx:'');c[kc]=c[kc]||{x:0,y:0,z:0,w:0};c[kc].y+=Math.min(15,(hz-20)*0.16)*fl;}}}
  for(const k of Object.keys(c)){const [node,sx]=k.split('_');const S=sx||side,fl=S==='L'?-1:1,v=c[k],L=LIM[node];if(!L)continue;
    for(const ax of ['x','y','z','w']){if(!L[ax]||!v[ax])continue;const f=ax==='x'?1:fl;let r=v[ax]*f;let [lo,hi]=L[ax];
      if(node==='knee'&&ax==='y'){const g=Math.max(0,Math.min(1,(v.x||0)/60));lo*=g;hi*=g;}
      r=Math.max(lo,Math.min(hi,r));v[ax]=r*f;}}
  /* clavícula y escápula a partir de la posición real del húmero */
  const HT=[];
  for(const k of Object.keys(c)){const [node,sx]=k.split('_');if(node!=='shoulder')continue;const S=sx||side,fl=S==='L'?-1:1,v=c[k],J=JOINTS['shoulder_'+S],JA=JOINTS['acr_'+S];if(!J||!JA)continue;
    const qHT=qOf('shoulder_'+S,{x:v.x||0,y:v.y||0,z:v.z||0,w:v.w||0});const d0=J.long.clone().negate(),d=d0.clone().applyQuaternion(qHT);
    const E=Math.acos(_cl(d.dot(d0),-1,1))*180/Math.PI,az=Math.atan2(d.z,-d.x*fl)*180/Math.PI;
    /* con el brazo por detrás del plano frontal (extensión) la escápula apenas rota hacia arriba */
    const hm=Math.hypot(d.x,d.z),wa=_ss((az+45)/35),wgt=wa+(1-wa)*(1-_ss((hm-0.2)/0.35)),e=E*wgt;/* cerca de la vertical el plano no está definido: se cuenta toda la elevación */if(e<0.5)continue;
    const kc='sc'+(sx?'_'+sx:''),ka='acr'+(sx?'_'+sx:'');c[kc]=c[kc]||{x:0,y:0,z:0,w:0};c[ka]=c[ka]||{x:0,y:0,z:0,w:0};
    if(JA.zax0){JA.zax=JA.zax0.clone();JA.xax=JA.xax0.clone();}/* ejes propios de la escápula: rotación superior en su plano y báscula sobre su espina */
    c[kc].z-=6*_cl(e/150,0,1)*fl;            /* elevación esternoclavicular: unos 6° (Ludewig 2009) */
    c[kc].y-=16*_ss((e-20)/140)*fl;          /* retracción esternoclavicular: unos 16° */
    c[ka].z-=stInterp(ST_UR,e)*fl;           /* rotación superior escapulotorácica */
    c[ka].x-=21*_ss((e-20)/150);             /* báscula posterior: unos 21° */
    HT.push([k,S,kc,ka,qHT]);}
  try{stcApply(c,side);}catch(e){}
  for(const [k,S,kc,ka,qHT] of HT){const qs=qOf('sc_'+S,c[kc]),qa=qOf('acr_'+S,c[ka]);c[k].q=qs.multiply(qa).invert().multiply(qHT);}
  return c;}
function comps(t){const c={};const add=(k,ax,deg)=>{c[k]=c[k]||{x:0,y:0,z:0,w:0};c[k][ax]=(c[k][ax]||0)+deg;};
  const flip=ax=>(ax==='x'?1:sideSign());const help=curM.helpFn?curM.helpFn(angle):(curM.help||{});
  /* E1: un nodo puede traer varios pares [eje, grados]; «yA» es la rotación automática de la rodilla (explicación de la rodilla): se suma al eje y
     después de los límites, porque el límite de la rotación voluntaria (LIM.knee.y × flexión/60) la anularía con la rodilla extendida */
  for(const k in help){const v=help[k];for(const [ax,d] of (Array.isArray(v[0])?v:[v]))add(k,ax,d*flip(ax==='yA'?'y':ax));}
  const k0=curM.mainNode||curJ.node,v0=(curM.sg*t+(curM.off||0))*flip(curM.ax),sp=romSplit();
  /* W9: con reparto (data/rom_ajustes.json → «reparto» del rango), el giro va a varias articulaciones (tronco: cadena lumbar y torácica) en lugar
     de a la principal; el total pedido queda en c.$tot (no enumerable) para el arco y el goniómetro (compK) */
  if(sp){for(const n in sp)add(n,curM.ax,v0*sp[n]);Object.defineProperty(c,'$tot',{value:{[k0]:{x:0,y:0,z:0,w:0,[curM.ax]:v0}}});}else add(k0,curM.ax,v0);
  const r=physio(c,romSide);for(const k in r){const v=r[k];if(v&&v.yA){v.y=(v.y||0)+v.yA;delete v.yA;}}return r;}
/* W9: reparto del movimiento actual entre articulaciones ({articulación: fracción}) o null; clave «eje:signo» */
function romSplit(){const R=curJ&&curM&&!curM.mainNode&&ROM_AJ&&ROM_AJ[curJ.id],r=R&&R.reparto&&R.reparto[curM.ax+':'+curM.sg];return r&&r.nodos||null;}
/* componente de la articulación k en el resultado de comps (si el movimiento se reparte, el total pedido) */
const compK=(c,k)=>c[k]||(c.$tot&&c.$tot[k]);
/* v173: en la lateralidad, la mandíbula gira cerca del cóndilo del lado al que va la barbilla y el contrario avanza (girando sobre el punto medio,
   ese cóndilo retrocedía unos 8 mm hacia el conducto auditivo). Aproximación: no reproduce el descenso del cóndilo que avanza */
function tmjSide(a){const y=a.q.y;if(Math.abs(y)<1e-5||!RIG.tmj_R)return;const W=new V3(...RIG[y<0?'tmj_R':'tmj_L']).sub(JOINTS.tmj.pivot),d=W.clone().sub(W.clone().applyQuaternion(a.q));a.tr=d.applyQuaternion(a.q.clone().invert());}
function applyPose(){clearTimeout(GXA);if(KP.skipT){clearTimeout(KP.skipT);KP.skipT=0;}/* si estaba pendiente colocarla, ya no hace falta */
  if(!RIG) return;if(typeof CT!=='undefined'&&CT.on&&currentTab==='mov')return;
  /* al empezar la marcha o la sentadilla: primero el aviso en pantalla (dos fotogramas) y después el cálculo */
  if(kpWaitWant()){if(!KPW)kpWaitStart();if(KP.fr-KPW.fr<2)return;}
  const q0=body.quaternion.clone(),p0=body.position.clone(),lp=SQ.lastPitch,lv=SQ.lv&&{...SQ.lv},sqOn=SQ.on&&currentTab==='mov';const active=(gait.on&&currentTab==='mov')?gaitActive():sqOn?sqActive():(currentTab==='mov'||contraction)?Object.entries(comps(angle)).map(([k,cm])=>({k,jn:jname(k),q:qOf(jname(k),cm)})):[];if(currentTab==='mov'&&!gait.on&&!sqOn&&!contraction)active.rk=romRK(angle);
  for(const a of active)if(a.k==='tmj')tmjSide(a);
  active.sort((a,b)=>(DEPTH[b.k.split('_')[0]]||0)-(DEPTH[a.k.split('_')[0]]||0));
  if(gxHold(active)){SQ.lastPitch=lp;SQ.lv=lv;body.quaternion.copy(q0);body.position.copy(p0);body.updateMatrixWorld(true);return;}
  if(!MUS_HQ&&active.length&&gxCambio()){SQ.lastPitch=lp;SQ.lv=lv;body.quaternion.copy(q0);body.position.copy(p0);body.updateMatrixWorld(true);shpSwap(MUS_LAST,false);clearTimeout(GXA);GXA=setTimeout(applyPose,0);return;}
  const gOn=gait.on&&currentTab==='mov';if(!gOn)sqApplyRoot(sqOn);/* B3.5: los planos de cadena cerrada del módulo explicativo colocan el cuerpo entero sobre el pie fijo */if(EXROOT&&!gOn&&!sqOn)EXROOT(active);{const kp=kpPose(active);if(kp===2&&KPW){SQ.lastPitch=lp;SQ.lv=lv;body.quaternion.copy(q0);body.position.copy(p0);body.updateMatrixWorld(true);return;/* la vuelve a pedir kpWaitTick */}if(kp===2){/* esta postura no se coloca ahora: se deja el cuerpo como estaba y se vuelve a pedir cuando toque (si era la última, por una pausa o al soltar el control, tiene que acabar colocada) */SQ.lastPitch=lp;SQ.lv=lv;body.quaternion.copy(q0);body.position.copy(p0);body.updateMatrixWorld(true);clearTimeout(KP.skipT);KP.skipT=setTimeout(()=>{KP.skipT=0;applyPose();},Math.max(16,KP.cpuAt+KP.cpuMs*KP.lentoK-performance.now()+4));return;}
    if(kp){if(KPW)kpWaitEnd();kpKeep(active,gOn);if(gOn)gaitFloor(kpLow());kpBI();updateArc(active);if(currentTab==='mov'){clearTimeout(GXT);GXT=setTimeout(gxWarm,500);}return;}}
  const fin=()=>{if(gOn)gaitFloor();updateArc(active);if(currentTab==='mov'){clearTimeout(GXT);GXT=setTimeout(gxWarm,500);}};
  /* sin claves todavía: la postura se coloca por trozos entre fotogramas (kpCpuStart), no en una sola tarea larga */
  if(!MUS_HQ&&active.length&&kpCpuWant()&&(kpCtx()||{}).play){kpCpuStart(active,fin,[q0,p0]);return;}if(KP.cj)kpCpuDrop();/* cualquier otra postura (parada, el reposo al salir, el cálculo completo, las pruebas) se coloca entera y en el acto: la que iba por trozos se abandona */
  const tD=performance.now();deform(active);KP.cpuAt=performance.now();KP.cpuMs=KP.cpuAt-tD;fin();
}
/* el rango articular que se está mostrando: su parámetro s y la postura en cualquier otro punto del mismo movimiento (para las posturas fijas
   del grafo del hombro, gxKnotsR). El id cambia con el movimiento, el lado y la articulación. Las articulaciones van en el mismo orden que en
   applyPose (de distal a proximal): el giro de cada una se aplica sobre el pivote de reposo, y en otro orden la postura fija era otra */
function romRK(s){if(!curM||!curJ)return undefined;const J=curJ,M=curM,side=romSide;return {id:kpOid(J)+'|'+kpOid(M)+'|'+side,s,at:t=>{const a0=angle,j0=curJ,m0=curM,r0=romSide;angle=t;curJ=J;curM=M;romSide=side;try{return kpSort(Object.entries(comps(t)).map(([k,cm])=>({k,jn:jname(k),q:qOf(jname(k),cm)})));}finally{angle=a0;curJ=j0;curM=m0;romSide=r0;}}};}
/* var: applyPose puede ejecutarse antes de llegar a esta línea */
var GXT=0,GXA=0,EXROOT=null;
/* cadena proximal real: el húmero cuelga de la escápula (acromioclavicular y esternoclavicular), no solo del tronco */
function arcChain(k){const P=PROX[k]||[];if(k==='shoulder')return ['acr','sc',...P];return P.flatMap(p=>p==='shoulder'?['shoulder','acr','sc']:[p]);}
function posedPivot(k,active){const J=JOINTS[jname(k)];if(!J)return null;const p=J.pivot.clone();for(const pk of arcChain(k)){const a=active.find(x=>x.k===pk);if(!a)continue;const pv=JOINTS[a.jn].pivot;p.sub(pv).applyQuaternion(a.q).add(pv);}return p;}
const GON_REF={shoulder:'hip',elbow:'shoulder',wrist:'elbow',hip:'shoulder',knee:'hip',ankle:'knee'};for(const f of [2,3,4,5]){GON_REF['mcp'+f]='wrist';GON_REF['pip'+f]='mcp'+f;GON_REF['dip'+f]='pip'+f;}
function updateArc(active){
  if((currentTab!=='mov'&&!contraction)||!RIG||gait.on||SQ.on||amNoArc()||(typeof PHY!=='undefined'&&PHY.on)){[arcLine,arcFan,arcRays,axisLine].forEach(o=>o.visible=false);if(axisLbl)axisLbl.on=false;gonHide();for(const x of LIGT){if(x.P){removePin(x.P);x.P=null;}if(x.tinted){applyTint(x.m);x.tinted=false;}}return;}
  const k=curM.mainNode||curJ.node,J=JOINTS[jname(k)];if(!J){[arcLine,arcFan,arcRays,axisLine].forEach(o=>o.visible=false);gonHide();return;}
  const proxK=arcChain(k).filter(p=>active.find(a=>a.k===p));
  // pivot: apply proximal rotations (distal→proximal); parent rotation: product proximal-first
  const piv=J.pivot.clone();
  for(const pk of proxK){const a=active.find(x=>x.k===pk);const pv=JOINTS[a.jn].pivot;piv.sub(pv).applyQuaternion(a.q).add(pv);}
  const pq=new Q();[...proxK].reverse().forEach(pk=>pq.multiply(active.find(x=>x.k===pk).q));
  const base=compK(comps(0),k),full=compK(comps(angle),k);
  /* el arco va del 0 real (sin el giro de la escápula) a la posición final del hueso, que sí lo incluye: así mide el movimiento total, como el goniómetro */
  const pq0=new Q();[...proxK].filter(p=>p!=='acr'&&p!=='sc').reverse().forEach(pk=>pq0.multiply(active.find(x=>x.k===pk).q));
  const N=40,pts=[],dir=new V3(...curM.dir),R=curJ.R;
  for(let i=0;i<=N;i++){const f=i/N;const cm={x:base.x+(full.x-base.x)*f,y:base.y+(full.y-base.y)*f,z:base.z+(full.z-base.z)*f,w:base.w+(full.w-base.w)*f};
    const q=(k==='shoulder'?pq0.clone():pq0.clone().slerp(pq,f)).multiply(qOf(jname(k),cm));/* en el hombro los valores ya son húmero-tórax (ISB) */pts.push(piv.clone().add(dir.clone().applyQuaternion(q).multiplyScalar(R)));}
  arcLine.geometry.setFromPoints(pts);
  const fan=[];for(let i=0;i<N;i++) fan.push(piv.x,piv.y,piv.z,pts[i].x,pts[i].y,pts[i].z,pts[i+1].x,pts[i+1].y,pts[i+1].z);
  arcFan.geometry.setAttribute('position',new THREE.Float32BufferAttribute(fan,3));arcFan.geometry.computeBoundingSphere();
  arcRays.geometry.setFromPoints([piv,piv.clone().add(pts[0].clone().sub(piv).multiplyScalar(1.25)),piv,piv.clone().add(pts[N].clone().sub(piv).multiplyScalar(1.25))]);
  const col=new THREE.Color(cssVarC(angle>curM.max?'--warn':'--ok'));
  [arcLine,arcFan,arcRays].forEach(o=>{o.material.color.copy(col);o.visible=true;});mvAxis(k,piv,pq,R);mvLigTick();
  {const u0=pts[0].clone().sub(piv).normalize(),u1=pts[N].clone().sub(piv).normalize();const hc=compK(comps(Math.max(curM.max*0.5,10)),k);const uh=hc?dir.clone().applyQuaternion(pq.clone().multiply(qOf(jname(k),hc))).normalize():null;let n=uh?new V3().crossVectors(u0,uh):null;n=n&&n.lengthSq()>1e-6?n.normalize():null;
    let uf=u0;const rk=GON_REF[k];if(rk&&curM.pl!=='tra'&&!(curM.pl==='fro'&&(k==='hip'||k==='ankle'))){const rp=posedPivot(rk,active);if(rp){const d=rp.sub(piv);if(d.lengthSq()>1e-8)uf=d.normalize();}}
    gonUpdate(piv,uf,u1,n,R,col);}
}
const enEs=en=>{const r=Object.values(CAT).find(x=>x[1]===en&&x[4]==='muscular');return r?nameL(r):(LEN()?en:(INFO.mus[en]?.es||en));};
/* v173: el número del codo es el ángulo medido en la malla (romDeg); en reposo mide unos 15° (14,6–15,5° según el cuerpo y el lado) */
function codoAviso(){return TL("En reposo el modelo tiene unos 15° de flexión; los grados mostrados son el ángulo medido desde la extensión completa.","At rest the model is in about 15° of flexion; the degrees shown are measured from full extension.","");}
function renderROM(){
  $('#jointChips').innerHTML='';ROM.forEach(j=>{const b=document.createElement('button');b.textContent=j.n;b.setAttribute('aria-pressed',j===curJ);b.onclick=()=>{amStop();if(CT.on)ctStop();if(gait.on)setGait(false);if(PHY.on)phyStop();curJ=j;curM=j.moves[0];angle=0;stopPlay();renderROM();};$('#jointChips').appendChild(b);});
  $('#moveChips').innerHTML='';curJ.moves.forEach(mv=>{const b=document.createElement('button');b.textContent=mv.n;b.setAttribute('aria-pressed',mv===curM);b.onclick=()=>{amStop();if(CT.on)ctStop();if(gait.on)setGait(false);curM=mv;angle=0;stopPlay();renderROM();};$('#moveChips').appendChild(b);});
  const sideTxt=curJ.sided?(romSide==='R'?'derecho':'izquierdo'):(curM.ax==='x'?'':romSide==='R'?'hacia la derecha':'hacia la izquierda');
  $('#angle').max=Math.round(curM.max);$('#angle').value=angle;
  const ag=curM.ag.filter(en=>Object.values(CAT).some(r=>r[1]===en));
  $('#moveInfo').innerHTML=`<dt>Plano</dt><dd><b style="color:var(${planeCols[curM.pl]})">${PL_N[curM.pl]}</b></dd><dt>Eje</dt><dd>${AX_N[curM.pl]}</dd><dt>Rango</dt><dd style="font-family:var(--f-mono)">${romRef(curM)?'0–'+romRef(curM):'0'}${curM.u||'°'}</dd>${curJ.id==='codo'?`<dd class="small muted" style="grid-column:1/-1">${esc(codoAviso())}</dd>`:''}${sideTxt?`<dt>Lado</dt><dd>${sideTxt}</dd>`:''}<dt>Agonistas</dt><dd>${ag.map(en=>`<button class="link" data-agon="${esc(en)}">${esc(enEs(en))}</button>`).join(', ')||'—'}</dd><dt>${TL('Se estiran','Stretched','Se alongam')}</dt><dd class="cAg" style="color:#8fb8ff">${(curM.ant||[]).filter(en=>Object.values(CAT).some(r=>r[1]===en)).map(en=>esc(enEs(en))).join(', ')||'—'}</dd><dt>${TL('Ligamentos que se tensan','Ligaments that tighten','Ligamentos que se tensionam')}</dt><dd class="cAn" style="color:#ff8a6b">${(curM.lig||[]).map(en=>{const r=Object.values(CAT).find(x=>x[1]===en);return esc(r?nameL(r):en);}).join(', ')||'—'}</dd>`;
  $('#moveInfo').querySelectorAll('[data-agon]').forEach(b=>b.onclick=()=>{const side=curJ.sided?(romSide==='R'?'derecho':'izquierdo'):'derecho';const r=Object.values(CAT).find(x=>x[1]===b.dataset.agon&&x[4]==='muscular'&&(!x[5]||x[5]===side));if(r)goTo(r[0]);});
  const pair={sag:'flexión y extensión',fro:'abducción, aducción e inclinaciones',tra:'rotaciones'}[curM.pl];
  $('#moveTip').innerHTML=`<h3>Cómo razonarlo</h3><p>${TL(`La ${curM.n.toLowerCase()} ocurre en el plano ${PL_N[curM.pl].toLowerCase()} alrededor del eje ${AX_N[curM.pl].split(' ')[0].toLowerCase()}, perpendicular a ese plano. Movimientos de este plano: ${pair}.`,`${trW(curM.n)} takes place in the ${{sag:'sagittal',fro:'frontal',tra:'transverse'}[curM.pl]} plane, around the ${{sag:'frontal',fro:'sagittal',tra:'longitudinal'}[curM.pl]} axis, which is perpendicular to that plane. Movements in this plane: ${{sag:'flexion and extension',fro:'abduction, adduction and lateral flexion',tra:'rotations'}[curM.pl]}.`,`${trW(curM.n)} ocorre no plano ${{sag:'sagital',fro:'frontal',tra:'transversal'}[curM.pl]}, em torno do eixo ${{sag:'frontal',fro:'sagital',tra:'longitudinal'}[curM.pl]}, perpendicular a esse plano. Movimentos neste plano: ${{sag:'flexão e extensão',fro:'abdução, adução e inclinações',tra:'rotações'}[curM.pl]}.`)}</p>`;
  const g=curM.gon;
  /* los movimientos propios de un módulo no traen goniometría */$('#moveGon').innerHTML=!g?'':`<h3>Goniometría</h3><dl class="kv" style="margin-top:4px"><dt>Posición</dt><dd>${curM.pos}</dd><dt>${g[1]?TL('Fulcro','Fulcrum','Fulcro'):'Método'}</dt><dd>${g[0]}</dd>${g[1]?`<dt>Brazo fijo</dt><dd>${g[1]}</dd><dt>Brazo móvil</dt><dd>${g[2]}</dd>`:''}<dt>Sensación final</dt><dd>${curM.ef}</dd></dl>`;
  mvLigSetup();updateReadout();applyPose();applyAgonists();applyAntagonists();renderLog();if(typeof renderCT==='function')renderCT();if(window.goniRefresh)goniRefresh();
}
function applyAgonists(){if(gait.on){gaitAgonists();return;}if(SQ.on){sqAgonists();return;}
  const ens=(currentTab==='mov'&&agOn)?[...curM.ag,...(curM.tr||[])]:[];/* tr: tendones que transmiten la fuerza de los agonistas */const sideName=romSide==='R'?'derecho':'izquierdo';
  for(const m of meshes){if(m.userData.sys!=='muscular')continue;const c=m.userData.c;
    const want=ens.includes(c.en)&&(!curJ.sided||!c.side||c.side===sideName)&&(!curM.lados||amLado(curM,c));if(!!m.userData.ag!==want){m.userData.ag=want;refreshState(m);}}
  applyAntagonists();
}
function updateReadout(){const over=angle>curM.max;const U=curM.u||'°';$('#deg').innerHTML=`${Math.round(romDeg(curM,angle))}${U}<small> / ${romRef(curM)}${U}</small>`;
  const st=$('#status');st.textContent=over?'Por encima de la referencia':angle===0?'Posición de partida':curM.sim?(angle>=curM.max?(curM.hiper?'Hiperextensión máxima del simulador':'Extensión completa'):''):'Dentro del rango de referencia';st.style.color=over?'var(--warn)':angle===0?'var(--muted)':'var(--ok)';
  const mx=curM.max*1.25;$('#scaleOk').style.width=(curM.max/mx*100)+'%';$('#scaleMk').style.left=`calc(${Math.min(100,angle/mx*100)}% - 1.5px)`;}
let poseRaf=0;function schedulePose(){if(poseRaf)return;poseRaf=requestAnimationFrame(()=>{poseRaf=0;applyPose();});}
$('#angle').addEventListener('input',e=>{stopPlay();angle=+e.target.value;updateReadout();schedulePose();});
$('#zero').onclick=()=>{stopPlay();angle=0;$('#angle').value=0;updateReadout();applyPose();};
function stopPlay(){playing=false;$('#play').textContent='Animar rango';}
/* al entrar en un módulo (recorrido, prueba, marcha o caso) se detiene lo anterior y el cuerpo vuelve a la posición anatómica */
function resetActivity(keep){if(keep!=='am')try{amStop();}catch(e){}try{if(keep!=='ct'&&typeof CT!=='undefined'&&CT.on)ctStop();}catch(e){}try{if(keep!=='phy'&&typeof PHY!=='undefined'&&PHY.on)phyStop();}catch(e){}try{if(keep!=='gait'&&gait.on)setGait(false);}catch(e){}try{if(keep!=='sq'&&SQ.on)setSq(false);}catch(e){}stopPlay();if(angle!==0){angle=0;try{const r=$('#angle');if(r)r.value=0;renderROM();}catch(e){}}applyPose();}
$('#play').onclick=()=>{if(CT.on)ctStop();if(gait.on)setGait(false);playing=!playing;playT=0;$('#play').textContent=playing?'Detener':'Animar rango';};
$('#focusJ').onclick=()=>{if(!RIG)return;const J=JOINTS[jname(curM.mainNode||curJ.node)];focusOn(J.pivot.clone(),Math.max(curJ.R<0.1?0.28:0.7,curJ.R*6));setView({sag:romSide==='R'?'latd':'lati',fro:'ant',tra:'ant'}[curM.pl]);};
function setSide(s){romSide=s;store.set('side',s);$('#side-R').setAttribute('aria-pressed',s==='R');$('#side-L').setAttribute('aria-pressed',s==='L');renderROM();}
$('#side-R').onclick=()=>setSide('R');$('#side-L').onclick=()=>setSide('L');
document.querySelectorAll('#mvView [data-v]').forEach(b=>{b.setAttribute('aria-pressed',b.dataset.v===mvView);b.onclick=()=>setMvView(b.dataset.v);});$('#agChk').checked=agOn;$('#agChk').onchange=e=>{agOn=e.target.checked;store.set('agon',agOn);applyAgonists();};

