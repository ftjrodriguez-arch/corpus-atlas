/* ───────── Rig y deformación de mallas reales ───────── */
let SEGS={},JOINTS={};
const DEPTH={trunk:0,shoulder:1,elbow:2,fore:3,wrist:4,hip:1,knee:2,ankle:3,cervical:1};
const PROX={shoulder:['trunk'],elbow:['shoulder','trunk'],fore:['elbow','shoulder','trunk'],wrist:['fore','elbow','shoulder','trunk'],hip:[],knee:['hip'],ankle:['knee','hip'],cervical:['trunk'],trunk:[]};
function buildRig(){
  const P=k=>new V3(...RIG[k]);
  const off=(k,sx,dy,z)=>{const v=P(k);return new V3(v.x*sx,v.y+dy,z);};
  SEGS={spineLow:[P('pelvis'),P('l3')],spineUp:[P('l3'),P('c7')],head:[P('c7'),P('headtop')]};
  for(const S of ['R','L']){
    Object.assign(SEGS,{['clav_'+S]:[P('c7'),P('shoulder_'+S)],['arm_'+S]:[P('shoulder_'+S),P('elbow_'+S)],['fore_'+S]:[P('elbow_'+S),P('wrist_'+S)],['hand_'+S]:[P('wrist_'+S),P('hand_'+S)],
      ['pelv_'+S]:[P('pelvis'),P('hip_'+S)],
      ['flank_'+S]:[off('shoulder_'+S,.8,-.07,-.02),off('hip_'+S,1.65,.16,-.01)],['chest_'+S]:[off('shoulder_'+S,.5,-.05,.09),off('hip_'+S,.9,.17,.08)],['back_'+S]:[off('shoulder_'+S,.5,-.04,-.11),off('hip_'+S,.9,.17,-.11)],
      ['iliac_'+S]:[off('hip_'+S,1.55,.11,-.02),off('hip_'+S,.45,.09,-.1)],['thigh_'+S]:[P('hip_'+S),P('knee_'+S)],['leg_'+S]:[P('knee_'+S),P('ankle_'+S)],['foot_'+S]:[P('ankle_'+S),P('toe_'+S)],['heel_'+S]:[P('ankle_'+S),P('heel_'+S)]});
    const up=(a,b)=>P(a).sub(P(b)).normalize();
    JOINTS['shoulder_'+S]={pivot:P('shoulder_'+S),child:['arm_','fore_','hand_'].map(x=>x+S),long:up('shoulder_'+S,'elbow_'+S),blend:.03};
    /* codo: centro de la tróclea, ajustado a la malla para que el cúbito gire sin entrar en el húmero (con el pivote anterior entraba hasta 6 mm) */
    JOINTS['elbow_'+S]={pivot:P('elbow_'+S).add(new V3(0,-0.0024,0.0038)),child:['fore_'+S,'hand_'+S],blend:.025};
    /* pronación y supinación: el eje va de la cabeza del radio a la del cúbito; con el eje por el centro del antebrazo, el radio atravesaba el cúbito (hasta 5 mm) */
    JOINTS['fore_'+S]={pivot:new V3(S==='R'?-0.2384:0.2384,1.0883,-0.0306),child:['fore_'+S,'hand_'+S],long:new V3(S==='R'?0.039:-0.039,0.980,-0.197).normalize(),blend:.025,twist:P('wrist_'+S).distanceTo(P('elbow_'+S))};
    /* muñeca: centro hacia la cabeza del hueso grande (el escafoides y el trapecio entraban 6 mm en el radio al flexionar) */
    JOINTS['wrist_'+S]={pivot:P('wrist_'+S).add(new V3(S==='R'?-0.003:0.003,-0.008,0.005)),child:['hand_'+S],blend:.014};
    JOINTS['hip_'+S]={pivot:P('hip_'+S),child:['thigh_','leg_','foot_','heel_'].map(x=>x+S),long:up('hip_'+S,'knee_'+S),blend:.04};
    /* eje de flexión de la rodilla: centro de los círculos de los cóndilos femorales posteriores (ajustado a la malla: 23,5 mm por encima de la interlínea); girando alrededor de la línea articular, la meseta tibial atravesaba los cóndilos en flexión profunda */JOINTS['knee_'+S]={pivot:P('knee_'+S).add(new V3(0,0.0235,-0.0007)),child:['leg_'+S,'foot_'+S,'heel_'+S],blend:.03};
    /* centro talocrural (el eje es el transversal x, simplificado; no el oblicuo de Inman): pasa por el punto medio entre las puntas de los maléolos (medido en la malla: 10,5 mm por debajo y 2,7 mm por detrás del pivote anterior); con el pivote más alto, el astrágalo chocaba con la mortaja en flexión plantar */JOINTS['ankle_'+S]={pivot:P('ankle_'+S).add(new V3(0,-0.0105,-0.0027)),child:['foot_'+S,'heel_'+S],blend:.02};
  }
  JOINTS.cervical={pivot:P('c7').lerp(P('c3'),.35),child:['head'],blend:.035};
  JOINTS.trunk={pivot:P('l3'),child:['spineUp','head','clav_R','arm_R','fore_R','hand_R','clav_L','arm_L','fore_L','hand_L'],blend:.05,vert:[0,0.14]};
}

/* ───────── Esqueleto de animación anatómico del miembro superior (fase 1) ─────────
   Cada hueso pertenece a una pieza móvil (tórax, clavícula, escápula, húmero, cúbito, radio, mano). Cada parte blanda
   (músculo, ligamento, fascia, vaso, nervio) sabe con qué piezas está en contacto (data/skin.json, calculado una vez) y
   cada uno de sus puntos se mueve según su cercanía a esas piezas: el vientre del dorsal ancho queda sobre las costillas
   y su tendón sigue al húmero; el infraespinoso va con la escápula; nada del antebrazo se queda en el flanco. */
let SKIN=null;
const SK_CH={clav:['sc'],scap:['sc','acr'],hum:['sc','acr','shoulder'],uln:['sc','acr','shoulder','elbow'],rad:['sc','acr','shoulder','elbow','fore'],hand:['sc','acr','shoulder','elbow','fore','wrist'],fem:['hip'],pat:['hip','knee'],leg:['hip','knee'],foot:['hip','knee','ankle']};
function skPartOf(m){const c=m.userData.c||{},en=c.en||'',S=/izq/.test(c.side||'')?'L':/der/.test(c.side||'')?'R':'';
  if(/^Clavicle$/.test(en))return 'clav_'+S;if(/^Scapula$/.test(en))return 'scap_'+S;if(/^Humerus$/.test(en))return 'hum_'+S;if(/^Ulna$/.test(en))return 'uln_'+S;if(/^Radius$/.test(en))return 'rad_'+S;
  if(/^(Scaphoid|Lunate|Triquetrum|Pisiform|Trapezium|Trapezoid|Capitate|Hamate) bone$|metacarpal bone$|phalanx of .* finger of hand$/.test(en))return 'hand_'+S;
  if(/^Femur$/.test(en))return 'fem_'+S;if(/^Patella$/.test(en))return 'pat_'+S;if(/^(Tibia|Fibula)$/.test(en))return 'leg_'+S;if(/^(Talus|Calcaneus|Navicular bone|Cuboid bone|\w+ cuneiform bone|Sesamoid bones of foot)$|metatarsal bone$|phalanx of .* finger of foot$/.test(en))return 'foot_'+S;return 'ax';}
/* dedos de la mano y del pie: cada falange (y el primer metacarpiano) es rígida; gira entera con las articulaciones que tiene por
   encima y con ninguna otra. Antes el peso salía de la distancia a los segmentos y las falanges se doblaban, y al mover el pulgar
   se deformaban el radio y el escafoides */
const DIG_J=/^(?:(mcp|pip|dip|mtp)([1-5])|(cmc|ip1))_([RL])$/,DIG_N={first:1,second:2,third:3,fourth:4,fifth:5};
function digF(en,side,jn){const J=DIG_J.exec(jn);if(!J)return undefined;if(side!==(J[4]==='R'?'derecho':'izquierdo'))return 0;
  if(en==='Sesamoid bones of foot')return jn.startsWith('mtp1_')?1:0;/* los sesamoideos van unidos a la falange por la placa plantar */
  if(en==='First metacarpal bone')return J[3]==='cmc'?1:0;const r=/^(Proximal|Middle|Distal) phalanx of (\w+) finger of (hand|foot)$/.exec(en);if(!r)return 0;
  const f=DIG_N[r[2]],lv={Proximal:1,Middle:2,Distal:3}[r[1]],hand=r[3]==='hand';
  if(J[3]==='cmc')return hand&&f===1?1:0;if(J[3]==='ip1')return hand&&f===1&&lv===3?1:0;if(f!==+J[2]||hand===(J[1]==='mtp'))return 0;return lv>={mcp:1,mtp:1,pip:2,dip:3}[J[1]]?1:0;}
function skF(part,node,S){if(part==='ax'||!part.endsWith('_'+S))return 0;const t=part.split('_')[0],ch=SK_CH[t];if(!ch||!ch.includes(node))return 0;return t==='pat'&&node==='knee'?0.65:1;}
function skinW(m,node,S,jn){const u=m.userData;const pos=(u.rest||m.geometry.attributes.position.array),n=pos.length/3;
  if(BS(u.sys)==='oseo'){const pr=skPartOf(m);if(pr==='ax'||/_$/.test(pr))return null;const fv=skF(pr,node,S);return fv?new Float32Array(n).fill(fv):null;}
  /* la mano nunca sigue a la cadera ni el muslo al hombro, aunque estén juntos en reposo */
  homeOf(m);
  const lowJ=/^(hip|knee|ankle)$/.test(node);if((lowJ&&u.home==='U')||(!lowJ&&u.home==='L'))return null;
  /* pared abdominal y ligamento inguinal: se fijan a la pelvis (espina ilíaca, pubis), nunca siguen al muslo */
  if(lowJ&&ABDWALL.test(u.c.en))return null;
  /* trapecio, romboides y elevador: lámina que va de la columna a la escápula; no siguen el giro de la escápula sobre el acromion (la escápula se desliza por debajo) */
  if(node==='acr'&&/^((Ascending|Descending|Transverse) part of trapezius|Rhomboid (major|minor)|Levator scapulae|Serratus posterior|Serratus anterior|Latissimus dorsi)/.test(u.c.en))return null;
  /* cabeza corta del bíceps y coracobraquial: su tendón sale de la apófisis coracoides y se desliza con el brazo; se mueven como una pieza con el húmero para no estirarse en lámina por la axila */
  /* manguito rotador y redondo mayor: nacen en la escápula y se mueven enteros con ella (solo su tendón sigue además al húmero) */
  if((node==='acr'||node==='sc')&&/^(Subscapularis|Supraspinatus|Infraspinatus|Teres (major|minor)) muscle/.test(u.c.en)){if(u.c.side!==(S==='R'?'derecho':'izquierdo'))return null;return new Float32Array(n).fill(1);}
  /* nervios y vasos que discurren sobre la escápula (subescapulares, toracodorsal, supraescapulares, escapulares dorsales y circunflejos): se mueven con ella como una pieza, nunca con el húmero */
  if(SCAPNV.test(u.c.en)){if(u.c.side!==(S==='R'?'derecho':'izquierdo'))return null;if(node==='acr'||node==='sc')return new Float32Array(n).fill(1);if(node==='shoulder')return null;}
  if(/^(shoulder|acr|sc)$/.test(node)&&CORA.test(u.c.en)){/* nacen en la coracoides o el tubérculo infraglenoideo: también siguen entera a la escápula */if(u.c.side!==(S==='R'?'derecho':'izquierdo'))return null;const F2=SKIN.f.find(F=>F.side===S&&F.jj[node]);if(F2)return new Float32Array(n).fill(1);}
  const F=SKIN.f.find(F=>F.side===S&&F.jj[node]);if(!F)return undefined;const CTR=node==='sc'||node==='acr';const HIPC=node==='hip';/* por encima de la cresta ilíaca el tejido no sigue a la cadera */const G=F.jj[node],[x0,y0,z0]=F.o,[nx,ny,nz]=F.n,h=SKIN.h,W=new Float32Array(n);let any=false,lo=1,hi=0;
  for(let v=0;v<n;v++){let fx=(pos[v*3]-x0)/h,fy=(pos[v*3+1]-y0)/h,fz=(pos[v*3+2]-z0)/h;if(fx<0||fy<0||fz<0||fx>nx-1.001||fy>ny-1.001||fz>nz-1.001){W[v]=0;lo=0;continue;}
    const i=fx|0,j=fy|0,k=fz|0,a=fx-i,b=fy-j,c=fz-k,q=i+nx*(j+ny*k),sy=nx,sz=nx*ny;
    const w=((G[q]*(1-a)+G[q+1]*a)*(1-b)+(G[q+sy]*(1-a)+G[q+sy+1]*a)*b)*(1-c)+((G[q+sz]*(1-a)+G[q+sz+1]*a)*(1-b)+(G[q+sz+sy]*(1-a)+G[q+sz+sy+1]*a)*b)*c;
    let ww=w/255;if(HIPC){let f=(1.0-pos[v*3+1])/0.1;f=f<0?0:f>1?1:f*f*(3-2*f);ww*=f;}if(CTR){ww=(ww-0.22)/0.6;ww=ww<0?0:ww>1?1:ww*ww*(3-2*ww);}W[v]=ww;if(W[v]>0.002)any=true;if(W[v]<lo)lo=W[v];if(W[v]>hi)hi=W[v];}
  if(any&&(hi-lo>0.02||((node==='sc'||node==='acr')&&lo<0.999))&&/^(sc|acr|shoulder|hip)$/.test(node)){u.lin=u.lin||{};u.lin[jn]=true;}return any?W:null;}
/* se pide al terminar los músculos o, si antes, al empezar un movimiento (skinFetch): sin él la preparación no puede empezar (gxCan) */
let SKIN_P=null;function skinFetch(){if(SKIN_P)return SKIN_P;
return SKIN_P=fetch('data/skinvox.json').then(r=>r.ok?r.json():null).then(j=>{if(!j||!j.f){SKIN_P='fallo';return;}for(const F of j.f){F.jj={};for(const k in F.j){const b=atob(F.j[k]),a=new Uint8Array(b.length);for(let t=0;t<b.length;t++)a[t]=b.charCodeAt(t);F.jj[k]=a;}delete F.j;}SKIN=j;for(const m of meshes){const u=m.userData;if(u.W)u.W={};if(u.lin)u.lin={};}}).catch(()=>{SKIN_P='fallo';});}
(function skinLater(t0){const ok=typeof SYS!=='undefined'&&SYS.muscular&&SYS.muscular.state==='loaded';if(!ok&&performance.now()-t0<8000)return setTimeout(()=>skinLater(t0),400);skinFetch();})(performance.now());
/* Músculos que unen la escápula al tórax o al cuello: se mueven con la escápula (articulación esternoclavicular), nunca con el húmero */
const SCAPNV=/^((Superior|Inferior|Middle) subscapular nerve|Thoracodorsal (nerve|artery|vein)|Suprascapular (nerve|artery|vein)|Dorsal scapular (nerve|artery|vein)|Circumflex scapular (artery|vein)|Deep branch of transverse cervical artery|Subscapular (artery|vein))$/;
const SCAPTHOR=/^(Serratus anterior|Serratus posterior|Rhomboid (major|minor)|(Ascending|Descending|Transverse) part of trapezius|Levator scapulae|Pectoralis minor|Subclavius|Omohyoid)/;
/* Músculos del tórax o la escápula que insertan en el húmero: solo su extremo humeral acompaña al brazo, el vientre queda sobre el tórax o la escápula */
const HUM_TAIL=[[/^Latissimus dorsi/,0.55],[/^(Teres major|Teres minor|Infraspinatus|Supraspinatus|Subscapularis)/,0.6],[/pectoralis major/i,0.5]];
const ABDWALL=/^(External abdominal oblique|Internal abdominal oblique|Transversus abdominis|Rectus abdominis|Pyramidalis|Inguinal ligament|Linea alba|Cremaster|Investing abdominal fascia|Intersectio tendinea|Lamina (anterior|posterior) vaginae|Transversalis fascia)/i,CORA=/^(Short head of biceps brachii|Coracobrachialis|Long head of triceps brachii)/;
const TRNK_W=/intercostal|^(Iliocostalis|Longissimus|Spinalis|Semispinalis|Splenius|Multifidus|Rotatores|Serratus posterior|Levatores|Scalenus|Investing abdominal fascia)/;
const VERT_FIX=/^(Hip bone|Sacrum|Coccyx|Gluteus (maximus|medius|minimus)|Iliacus|Piriformis|(Superior|Inferior) gemellus|Obturator|Quadratus femoris|Tensor fasciae latae|Levator ani|Coccygeus)/i;
/* empiezan y acaban en la pelvis (o en la pelvis y el sacro): no siguen al fémur */
const PELV_FIX=/^(Coccygeus muscle|Iliococcygeus muscle|Pubo-analis muscle|Pubococcygeus muscle|Puborectalis muscle|Tendinous arch of levator ani|External (anal|urethral) sphincter|Bulbospongiosus muscle|Ischiocavernosus muscle|(Superficial|Deep) transverse perineal muscle|Perineal body|Triradiate cartilage|Pubic symphysis|Interpubic disc|(Superior|Inferior) pubic ligament|Sacro(tuberous|spinous) ligament|Sacrococcygeal symphysis|Intercornual ligament|(Anterior|Posterior|Interosseous) sacro-iliac ligament|Iliolumbar ligament|Obturator membrane|Transverse acetabular ligament|Acetabular labrum)$/,
/* empiezan y acaban en la escápula */SCAP_FIX=/^(Coraco-acromial ligament|(Superior|Inferior) transverse scapular ligament)$/;
const _ab=new V3(),_ap=new V3();
function segDist(px,py,pz,a,b){const abx=b.x-a.x,aby=b.y-a.y,abz=b.z-a.z;const apx=px-a.x,apy=py-a.y,apz=pz-a.z;
  let t=(apx*abx+apy*aby+apz*abz)/(abx*abx+aby*aby+abz*abz);t=t<0?0:t>1?1:t;const dx=apx-abx*t,dy=apy-aby*t,dz=apz-abz*t;return Math.sqrt(dx*dx+dy*dy+dz*dz);}
/* ───── Músculos que cruzan el hombro: deformación por fibra ─────
   Cada músculo sigue entero al hueso de su origen (tórax, clavícula o escápula) y cada fibra gira alrededor de la cabeza humeral
   en la fracción que le corresponde según su posición entre el origen (0) y la inserción en el húmero (1). Cada punto queda en la recta
   entre su posición con el origen y su posición con la inserción, como una fibra tensa: no se rasga ni sale del cuerpo. */
const SHRIG=[[/^(Sternocostal head|Abdominal part) of pectoralis major/,'thor'],[/^Clavicular head of pectoralis major/,'clav'],[/^Latissimus dorsi/,'thor','pin']];
function shRig(m,jn){const mm=jn.match(/^(shoulder|acr|sc)_([RL])$/);if(!mm||!SKIN)return undefined;const u=m.userData,en=u.c?u.c.en:'';const R=SHRIG.find(x=>x[0].test(en));if(!R)return undefined;
  const S=mm[2];if(u.c.side!==(S==='R'?'derecho':'izquierdo'))return null;
  if(!u.shS||u.shS.S!==S){const pos=(u.rest||m.geometry.attributes.position.array),n=pos.length/3,seg=SEGS['arm_'+S];if(!seg)return undefined;
    const A=seg[0],B=seg[1],ax=B.x-A.x,ay=B.y-A.y,az=B.z-A.z,L2=ax*ax+ay*ay+az*az;
    /* punto de inserción: el vértice del músculo más cercano a la diáfisis del húmero */
    let bi=0,bd=1e9;for(let i=0;i<n;i++){const px=pos[i*3]-A.x,py=pos[i*3+1]-A.y,pz=pos[i*3+2]-A.z;let t=(px*ax+py*ay+pz*az)/L2;t=t<0?0:t>1?1:t;const dx=px-ax*t,dy=py-ay*t,dz=pz-az*t,d=dx*dx+dy*dy+dz*dz+(t<0.06?0.0004:0);if(d<bd){bd=d;bi=i;}}
    const Ix=pos[bi*3],Iy=pos[bi*3+1],Iz=pos[bi*3+2];
    /* longitud de fibra por dirección (músculos en abanico): máximo de distancia en cada sector angular desde la inserción */
    const NB=18,MB=9,Lm=new Float32Array(NB*MB),bin=new Int16Array(n),D=new Float32Array(n);
    for(let i=0;i<n;i++){const dx=pos[i*3]-Ix,dy=pos[i*3+1]-Iy,dz=pos[i*3+2]-Iz,d=Math.hypot(dx,dy,dz);D[i]=d;if(d<1e-6){bin[i]=0;continue;}
      const th=Math.atan2(dz,dx),ph=Math.acos(Math.max(-1,Math.min(1,dy/d)));const a=Math.min(NB-1,Math.floor((th+Math.PI)/(2*Math.PI)*NB)),b=Math.min(MB-1,Math.floor(ph/Math.PI*MB));bin[i]=a*MB+b;if(d>Lm[bin[i]])Lm[bin[i]]=d;}
    const Ls=new Float32Array(NB*MB);for(let a=0;a<NB;a++)for(let b=0;b<MB;b++){let mx=0;for(let da=-2;da<=2;da++)for(let db=-2;db<=2;db++){const bb=b+db;if(bb<0||bb>=MB)continue;const aa=(a+da+NB)%NB;mx=Math.max(mx,Lm[aa*MB+bb]);}Ls[a*MB+b]=mx;}
    const s=new Float32Array(n);
    if(/deltoid/i.test(en)){/* deltoides: sus fibras bajan por el brazo; la fracción se mide a lo largo del húmero, del borde del acromion a la tuberosidad deltoidea */
      const Lh=Math.sqrt(L2),pr=i=>((pos[i*3]-A.x)*ax+(pos[i*3+1]-A.y)*ay+(pos[i*3+2]-A.z)*az)/Lh;let p0=1e9;for(let i=0;i<n;i++)p0=Math.min(p0,pr(i));const pI=pr(bi);
      for(let i=0;i<n;i++){let t=(pr(i)-p0)/Math.max(0.02,pI-p0);t=(t-0.05)/0.9;t=t<0?0:t>1?1:t;s[i]=t*t*(3-2*t);}}
    else for(let i=0;i<n;i++){const L=Ls[bin[i]]||1;let t=1-D[i]/L;t=(t-0.08)/0.8;t=t<0?0:t>1?1:t;s[i]=t*t*(3-2*t);}
    u.shS={S,s,bi,pin:R[2]==='pin'};}
  if(u.shS.pin)return undefined;/* dorsal ancho: deformación habitual, solo se fija su tendón (ver weightsFor) */
  const s=u.shS.s,k=R[1],node=mm[1];u.arcm=true;u.lin=u.lin||{};u.lin[jn]=true;
  if(node==='shoulder'||(node==='acr'&&k!=='scap')||(node==='sc'&&k==='thor'))return s;
  return new Float32Array(s.length).fill(1);}
/* áreas de inserción: cada trozo (parte conexa) va rígido con el hueso sobre el que está en reposo; se asigna una vez por malla. Antes
   tomaban el peso punto a punto y se separaban del hueso (hasta 70 cm de arista en el dorsal ancho con el brazo arriba) */
function insBones(m){const u=m.userData;if(u.insG===m.geometry)return u.insB;const T=frxTopo(m),R=u.rest||m.geometry.attributes.position.array,n=R.length/3,ix=new Map(T.ids.map((i,k)=>[i,k])),co=new Int32Array(T.ids.length).fill(-1),C=[];
  for(let q=0;q<co.length;q++){if(co[q]>=0)continue;const st=[q],L=[];co[q]=C.length;while(st.length){const a=st.pop();L.push(T.ids[a]);for(const j of T.NB[a]){const r=ix.get(j);if(co[r]<0){co[r]=C.length;st.push(r);}}}C.push(L);}
  const sd=u.c.side,B=meshes.filter(b=>b.userData.c&&BS(b.userData.sys)==='oseo'&&sexOk(b.userData.sys)&&(!sd||!b.userData.c.side||b.userData.c.side===sd));if(!B.length)return null;
  const H=BONEH['ins'+sd]||(BONEH['ins'+sd]=(()=>{const cs=0.01,H=new Map();B.forEach((b,k)=>{const a=b.userData.rest||b.geometry.attributes.position.array;for(let i=0;i<a.length;i+=3){const q=Math.floor(a[i]/cs)*73856093^Math.floor(a[i+1]/cs)*19349663^Math.floor(a[i+2]/cs)*83492791;let l=H.get(q);if(!l)H.set(q,l=[]);l.push(a[i],a[i+1],a[i+2],k);}});return {H,cs,B};})());
  const bone=C.map(L=>{const V=new Map();for(let t=0;t<L.length;t+=Math.max(1,L.length/40|0)){const i=L[t]*3,x=R[i],y=R[i+1],z=R[i+2],X=Math.floor(x/H.cs),Y=Math.floor(y/H.cs),Z=Math.floor(z/H.cs);let bd=1,bk=-1;
      for(let a=-1;a<2;a++)for(let b=-1;b<2;b++)for(let c=-1;c<2;c++){const l=H.H.get((X+a)*73856093^(Y+b)*19349663^(Z+c)*83492791);if(l)for(let k=0;k<l.length;k+=4){const d=(l[k]-x)**2+(l[k+1]-y)**2+(l[k+2]-z)**2;if(d<bd){bd=d;bk=l[k+3];}}}
      if(bk>=0)V.set(bk,(V.get(bk)||0)+1/(1e-3+Math.sqrt(bd)));}let k=-1,v=0;for(const [a,b] of V)if(b>v){v=b;k=a;}return k<0?null:H.B[k];});
  u.insG=m.geometry;return u.insB={bone,of:Int32Array.from({length:n},(_,i)=>co[ix.get(T.rep[i])]),uno:bone.length&&bone.every(b=>b===bone[0])?bone[0]:null};}
/* ───── Piezas repartidas por los dedos (varias en una malla) ─────
   Cada parte conexa pertenece a un dedo. Las poleas A2 y A4 (y la oblicua del pulgar) son rígidas con su falange; las placas palmares y
   las poleas A1, A3 y A5 siguen a su articulación como una correa: en flexión giran con la falange hasta quedar por la cara palmar de la
   cabeza y después se deslizan rectas hacia proximal (slideX). En el pie, lo interfalángico sigue entero a su dedo.
   B3.7 (2026-12-20): las tres poleas del pulgar son anillos alrededor del FPL (tools/mallas/b37_poleas_pulgar.py); la A2 queda entera
   sobre la cabeza de la falange proximal, así que va rígida con ella como la oblicua (antes iba con la distal y a 80° de IF entraba
   2,5 mm en la cabeza de la proximal) */
const DIGP=[[/^(Palmar metacarpophalangeal ligaments|Annular pulleys? A1 of (fingers|thumb))$/,1,1],[/^Annular pulleys A2 of fingers$/,1,0],[/^Annular pulleys A3 of fingers$/,2,1],[/^Annular pulleys A4 of fingers$/,2,0],[/^Annular pulleys A5 of fingers$/,3,1],[/^(Oblique pulley|Annular pulley A2) of thumb$/,1,0],
 [/^(Articular capsules of (proximal|distal) interphalangeal joints of foot|Articular capsule of interphalangeal joint of great toe|(Collateral|Plantar) interphalangeal ligaments( of foot)?)$/,1,0]];
function digP(m){const u=m.userData;if(u.dpG===m.geometry)return u.dp;u.dpG=m.geometry;u.dp=null;const T=u.c&&!/oseo|insercion/.test(u.sys)&&DIGP.find(t=>t[0].test(u.c.en));if(!T)return null;const I=insBones(m);if(!I){u.dpG=null;return null;}
  const f=I.bone.map(b=>{const r=b&&/(first|second|third|fourth|fifth) (?:metacarpal|metatarsal|finger)/i.exec(b.userData.c.en);return r?DIG_N[r[1].toLowerCase()]:0;});return u.dp={f,of:I.of,lv:T[1],sl:T[2],foot:/foot|great toe|Plantar inter/.test(u.c.en)};}
const DIG_RK={mcp:1,pip:2,dip:3,mtp:1};
/* B2b (2026-12-18): tendones flexores largos de los dedos (superficial, profundo y flexor largo del pulgar). Lo que en reposo está pegado
   (≤ 4 mm) a una falange distal a la articulación sigue entero a esa falange, como el tendón dentro de su vaina y sus poleas. Con el reparto
   por cercanía, la punta del superficial entraba en la falange media al flexionar la IFP (hasta 3,5 mm) */
const DIGT=/^(Flexor digitorum profundus|Humero-ulnar head of flexor digitorum superficialis|Flexor pollicis longus)$/,DIGT_R=0.004,DIGT_IT=+(new URLSearchParams(location.search).get('digtit')||12);
function digTenNear(m){const u=m.userData;if(u.dtG===m.geometry)return u.dt;u.dtG=m.geometry;u.dt=null;const sd=u.c.side,B=[];
  for(const b of meshes){const c=b.userData.c;if(!c||BS(b.userData.sys)!=='oseo'||c.side!==sd||!sexOk(b.userData.sys))continue;const r=/^(Proximal|Middle|Distal) phalanx of (\w+) finger of hand$/.exec(c.en);if(r)B.push([b,DIG_N[r[2]],{Proximal:1,Middle:2,Distal:3}[r[1]]]);}
  if(!B.length){u.dtG=null;return null;}const cs=DIGT_R,G=new Map();B.forEach(([b],k)=>{const a=b.userData.rest||b.geometry.attributes.position.array;for(let i=0;i<a.length;i+=3){const q=Math.floor(a[i]/cs)+','+Math.floor(a[i+1]/cs)+','+Math.floor(a[i+2]/cs);let l=G.get(q);if(!l)G.set(q,l=[]);l.push(a[i],a[i+1],a[i+2],k);}});
  const R=u.rest||m.geometry.attributes.position.array,n=R.length/3,f=new Uint8Array(n),lv=new Uint8Array(n),r2=cs*cs;
  for(let i=0;i<n;i++){const x=R[i*3],y=R[i*3+1],z=R[i*3+2],X=Math.floor(x/cs),Y=Math.floor(y/cs),Z=Math.floor(z/cs);let bd=r2,bk=-1;
    for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++)for(let c=-1;c<=1;c++){const l=G.get((X+a)+','+(Y+b)+','+(Z+c));if(l)for(let j=0;j<l.length;j+=4){const d=(l[j]-x)**2+(l[j+1]-y)**2+(l[j+2]-z)**2;if(d<bd){bd=d;bk=l[j+3];}}}
    if(bk>=0){f[i]=B[bk][1];lv[i]=B[bk][2];}}return u.dt={f,lv};}
function digTen(m,jn,W){const u=m.userData;if(!u.c||!DIGT.test(u.c.en))return W;const J=DIG_J.exec(jn);if(!J||J[1]==='mtp'||J[3]==='cmc'||u.c.side!==(J[4]==='R'?'derecho':'izquierdo'))return W;
  const D=digRank(jn),T=digTenNear(m);if(!T)return W;const L=D[0]===1?(J[3]==='ip1'?3:1):D[1];/* pulgar: la IF solo lleva la falange distal */let out=W;
  for(let i=0;i<T.f.length;i++)if(T.f[i]===D[0]&&T.lv[i]>=L&&(!out||out[i]<1)){if(!out)out=new Float32Array(T.f.length);else if(out===W)out=Float32Array.from(W);out[i]=1;}
  if(out!==W&&m.geometry.index){/* el salto de peso en el borde rasgaba la malla (aristas ×11): la diferencia se suaviza sobre la malla soldada */const T=frxTopo(m),K=new Map(T.ids.map((v,k)=>[v,k])),nk=T.ids.length;let d=new Float32Array(nk),e=new Float32Array(nk);
    for(let k=0;k<nk;k++){const v=T.ids[k];d[k]=out[v]-(W?W[v]:0);}for(let it=0;it<DIGT_IT;it++){for(let k=0;k<nk;k++){const L=T.NB[k];let sm=0;for(const v of L)sm+=d[K.get(v)];e[k]=L.length?.5*d[k]+.5*sm/L.length:d[k];}const t=d;d=e;e=t;}
    for(let i=0;i<out.length;i++){const w=(W?W[i]:0)+d[K.get(T.rep[i])];out[i]=w<0?0:w>1?1:w;}}
  if(out!==W){u.W=u.W||{};u.W[jn]=out;}return out;}
/* B3.5b (2026-12-20): retináculos extensores del tobillo como poleas, con la misma idea que las de los dedos (digP/digTen).
   El superior sigue a la tibia (sin peso en el tobillo). El inferior, en Y, va con el pie en su base (calcáneo) y en el brazo del borde
   medial del pie; el brazo que sube al maléolo medial pasa poco a poco a la tibia. Lo que de los tendones extensores queda debajo de un
   retináculo toma el peso del punto de la banda que tiene encima; entre las dos bandas el peso baja en rampa (la misma para el vientre y
   el tendón suelto), sin saltos (extensión armónica sobre la malla soldada), y el tendón se desliza por debajo del superior (retSlide). Antes el inferior
   iba a medias y, a 50° de flexión plantar, se despegaba del hueso con los tendones hasta 25 mm (arco). Gray, Anatomía para
   estudiantes PDF 673 (sujetan los tendones y evitan que se arqueen); Latarjet PDF 845-846. Pendiente de revisión profesional.
   RETP: las dos bandas; RET_T: tendones que pasan por debajo; RET_MAL: peso del inferior según la fracción dt/(dt+dpie) (0 bajo 0,1 y 1
   desde 0,9; más estrecho, la banda se estiraba ×3,6 junto al maléolo); RET_PIE: huesos del pie de esa fracción; RET_LAT y RET_PROF: huella
   bajo la banda (de lado y en profundidad, m); RET_IT y RET_SM: pasadas de la extensión armónica y del alisado libre final.
   B3.5c (2026-12-20): el peso propio del inferior ya no es esa fracción, que cambiaba a lo ancho de la banda (borde de arriba junto a la
   tibia, de abajo junto al astrágalo): a 50° de flexión plantar la banda se estiraba de través ×2,7 y se separaba del hueso (p95 24 mm).
   Ahora es armónico sobre la propia malla entre sus inserciones: 0 en lo que entra en la tibia (maléolo medial) y 1 en lo que queda a
   menos de RET_ANC de calcáneo, navicular, cuña medial o cuboides (RET_HIT pasadas, partiendo de la fracción), con interpolación lineal
   (cuerda): el peso cambia a lo largo de la banda y no de través. Los tendones siguen tomando la fracción (retMalW), también para el
   deslizamiento: con el peso armónico se separaban del hueso 1-2 mm más (medido). Pendiente de revisión profesional */
const RETP=/^(Superior|Inferior) extensor retinaculum of ankle$/,RET_T=/^(Tibialis anterior muscle|Extensor hallucis longus|Extensor digitorum longus|Tendon of extensor digitorum longus|Fibularis tertius muscle)$/,
  RET_MAL=[0.1,0.8],RET_PIE=['Calcaneus','Navicular bone','Medial cuneiform bone','Cuboid bone'],RET_LAT=0.0015,RET_PROF=0.02,RET_IT=40,RET_SM=8,RET_ANC=0.006,RET_HIT=1500,RET_BH=0.01;/* RET_BH: tramo (m, a lo largo de la pierna) en el que la rampa de los tendones pasa de 1 al peso de la banda (retGroup) */
/* fracción tibia/pie del retináculo inferior (como footW: la distancia a la tibia frente a la de los huesos del pie, sin el astrágalo, que
   queda debajo de todo). Con la geometría de la banda como clave */
function retMalW(m,S){const u=m.userData;if(u.rw0G===m.geometry&&u.rw0)return u.rw0;const F=bsdf('Tibia',S),FP=RET_PIE.map(b=>bsdf(b,S)).filter(Boolean);if(!F||!FP.length)return null;
  const R=u.rest||m.geometry.attributes.position.array,n=R.length/3,out=new Float32Array(n);
  for(let i=0;i<n;i++){const x=R[i*3],y=R[i*3+1],z=R[i*3+2],d=bsdfAt(F,x,y,z),dt=d===null?0.035:Math.max(0,d);let df=0.035;for(const f of FP){const e=bsdfAt(f,x,y,z);if(e!==null&&e<df)df=Math.max(0,e);}
    let t=(dt/(dt+df+1e-6)-RET_MAL[0])/RET_MAL[1];out[i]=t<0?0:t>1?1:t*t*(3-2*t);}u.rw0G=m.geometry;return u.rw0=out;}
/* puntos casi juntos (< 0,6 mm) con el mismo peso: una arista de 0,2 mm entre dos pesos distintos se estiraba ×6 */
function retNear(R,out){const n=out.length,cs=0.0006,H=new Map(),key=(a,b,c)=>a+','+b+','+c,S=new Float32Array(n),C=new Float32Array(n);
  for(let i=0;i<n;i++){const k=key(Math.floor(R[i*3]/cs),Math.floor(R[i*3+1]/cs),Math.floor(R[i*3+2]/cs));let l=H.get(k);if(!l)H.set(k,l=[]);l.push(i);}
  for(let i=0;i<n;i++){const X=Math.floor(R[i*3]/cs),Y=Math.floor(R[i*3+1]/cs),Z=Math.floor(R[i*3+2]/cs);for(let a=-1;a<2;a++)for(let b=-1;b<2;b++)for(let c=-1;c<2;c++){const l=H.get(key(X+a,Y+b,Z+c));if(l)for(const j of l)if((R[j*3]-R[i*3])**2+(R[j*3+1]-R[i*3+1])**2+(R[j*3+2]-R[i*3+2])**2<cs*cs){S[i]+=out[j];C[i]++;}}}
  for(let i=0;i<n;i++)if(C[i]>1)out[i]=S[i]/C[i];}
function retTen(m,jn,W){const u=m.userData,c=u.c;if(!c||BS(u.sys)!=='muscular')return W;const J=/^(ankle|subt|mdt)_([RL])$/.exec(jn);if(!J||c.side!==(J[2]==='R'?'derecho':'izquierdo'))return W;
  const r=RETP.exec(c.en);
  if(r){if(r[1]==='Superior'){u.W[jn]=null;return null;}if(J[1]!=='ankle')return W;/* subastragalina y mediotarsiana: footW con este peso del tobillo */
    const r0=retMalW(m,J[2]);if(!r0)return W;const R=u.rest||m.geometry.attributes.position.array;
    if(!m.geometry.index){u.W[jn]=r0;return r0;}
    /* armónico entre las inserciones (ver arriba), partiendo de la fracción */
    const F=bsdf('Tibia',J[2]),FP=RET_PIE.map(b=>bsdf(b,J[2])).filter(Boolean),T=frxTopo(m),nk=T.ids.length,K=new Map(T.ids.map((v,k)=>[v,k])),fx=new Int8Array(nk).fill(-1);let a=new Float32Array(nk),b=new Float32Array(nk);
    for(let k=0;k<nk;k++){const v=T.ids[k],x=R[v*3],y=R[v*3+1],z=R[v*3+2];a[k]=r0[v];const dt=bsdfAt(F,x,y,z);if(dt!==null&&dt<0){fx[k]=0;a[k]=0;continue;}for(const f of FP){const e=bsdfAt(f,x,y,z);if(e!==null&&e<RET_ANC){fx[k]=1;a[k]=1;break;}}}
    for(let it=0;it<RET_HIT;it++){for(let k=0;k<nk;k++){if(fx[k]>=0){b[k]=a[k];continue;}const L=T.NB[k];let sm=0;for(const v of L)sm+=a[K.get(v)];b[k]=L.length?sm/L.length:a[k];}const t=a;a=b;b=t;}
    const out=new Float32Array(r0.length);for(let i=0;i<out.length;i++)out[i]=a[K.get(T.rep[i])];retNear(R,out);
    u.W[jn]=out;return out;}/* la cuerda (lin) se pone en deform (u.rinf): con la marca aquí, prep la perdía */
  if(!RET_T.test(c.en)||!m.geometry.index)return W;
  const RT=retFoot(m);if(!RT||!RT.fix.length)return W;
  /* peso de partida en el tobillo: una rampa a lo largo de la pierna, la misma para el vientre y para el tendón suelto del mismo músculo
     (con el peso propio de cada malla, el tendón del extensor largo de los dedos giraba con el pie y su vientre no: se separaban). 1 hasta
     lo más alto de lo que queda bajo el retináculo inferior y 0 desde lo más bajo de lo que queda bajo el superior */
  if(J[1]==='ankle'){const GR=retGroup(m,J[2]);if(GR){const R=u.rest||m.geometry.attributes.position.array,n=R.length/3,B=new Float32Array(n),a=GR.a,p=GR.p;
    for(let i=0;i<n;i++){const t=(R[i*3]-p.x)*a[0]+(R[i*3+1]-p.y)*a[1]+(R[i*3+2]-p.z)*a[2];let f=(GR.s-t)/(GR.s-GR.i);B[i]=f<0?0:f<=1?f*GR.wt:t<=GR.i-RET_BH?1:1-(1-GR.wt)*(t-GR.i+RET_BH)/RET_BH;}W=B;}}/* rampa lineal: con la curva en S la pendiente del centro estiraba más el tendón */
  const Wr=RT.ret.map(b=>J[1]==='ankle'&&/^Inf/.test(b.userData.c.en)?retMalW(b,J[2]):weightsFor(b,jn)),/* B3.5c: del inferior, la fracción (retMalW) */T=frxTopo(m),K=new Map(T.ids.map((v,k)=>[v,k])),nk=T.ids.length,fx=new Uint8Array(nk);let d=new Float32Array(nk),e=new Float32Array(nk);
  /* bajo cada banda, el peso de la banda (el superior va con la tibia: 0) */
  for(const [v,b,q] of RT.fix){const k=K.get(v),w=Wr[b]?Wr[b][q]:0;d[k]=w-(W?W[v]:0);fx[k]=1;}
  for(let it=0;it<RET_IT+RET_SM;it++){const libre=it>=RET_IT;/* al final, unas pasadas sin fijar nada: el borde de la huella no deja escalón */
    for(let k=0;k<nk;k++){if(fx[k]&&!libre){e[k]=d[k];continue;}const L=T.NB[k];let sm=0;for(const v of L)sm+=d[K.get(v)];e[k]=L.length?.5*d[k]+.5*sm/L.length:d[k];}const t=d;d=e;e=t;}
  const n=T.rep.length,out=new Float32Array(n);let any=false;for(let i=0;i<n;i++){const w=(W?W[i]:0)+d[K.get(T.rep[i])];out[i]=w<0?0:w>1?1:w;if(out[i]>0.002)any=true;}
  /* puntos casi juntos (< 0,6 mm) con el mismo peso: una arista de 0,2 mm entre dos pesos distintos se estiraba ×6 */
  retNear(u.rest||m.geometry.attributes.position.array,out);
  /* entre las dos bandas el tendón va tenso: interpolación lineal (cuerda) y no en arco alrededor del eje, que lo separaba del hueso */
  if(J[1]==='ankle'){u.lin=u.lin||{};u.lin[jn]=true;}
  u.W[jn]=any?out:null;return u.W[jn];}
/* D22 (2026-12-26): túnel del tarso. Todo lo que dobla tras el maléolo medial lleva un mismo peso del tobillo según su sitio (rig.json → tarso), y va
   tenso (cuerda). Con el peso propio de cada malla, el giro empezaba 2–3 cm por encima de la interlínea: a 50° los tendones se metían hasta
   6 mm en el maléolo. subt y mdt salen de este peso (footW) */
function tarTen(m,jn,W){const T=RIG&&RIG.tarso,J=T&&/^ankle_([RL])$/.exec(jn),u=m.userData,c=u.c;if(!J||!c||!new RegExp(T.n).test(c.en)||c.side!==(J[1]==='R'?'derecho':'izquierdo'))return W;
  const R=u.rest||m.geometry.attributes.position.array,p=JOINTS[jn].pivot,n=R.length/3,out=new Float32Array(n);
  for(let i=0;i<n;i++){const y=R[i*3+1]-p.y,z=R[i*3+2]-p.z,a=T.alto[0]-T.alto[1]*z-y,b=y-T.bajo[0]-T.bajo[1]*z,k=x=>x<0?0:x>1?1:x;out[i]=1-(1-k(a/Math.max(a+b,T.min)))*(1-k((z-T.delante[0])/(T.delante[1]-T.delante[0]))*k((T.techo[1]-y)/(T.techo[1]-T.techo[0])));}
  u.lin=u.lin||{};u.lin[jn]=true;return u.W[jn]=out;}
/* deslizamiento del tendón bajo el retináculo superior: el tendón no se estira lo que se separan la tibia y el pie, se desliza. Cada
   punto se mueve a lo largo de la pierna lo mismo que el centro del retináculo inferior (el ancla, con su propio peso), multiplicado
   por (1 − su peso del tobillo) y por la fracción de altura (1 hasta el ancla, 0 en lo más alto del músculo: el origen, fijo). Con el
   punto más alto que sujeta el retináculo como ancla, el deslizamiento era mayor y estiraba más el tendón entre las bandas (medido).
   En la flexión plantar el tendón baja por debajo de la banda superior y el vientre se alarga; en la dorsiflexión sube y se acorta. Se suma
   tras los giros del pie, en el marco de la pierna */
function retSlide(m,opsM,WsM){const u=m.userData,c=u.c;if(!c||BS(u.sys)!=='muscular'||!RET_T.test(c.en))return null;const S=c.side==='derecho'?'R':'L',k=opsM.findIndex(o=>o.jn==='ankle_'+S);if(k<0||!WsM[k])return null;
  let D=u.rsl;if(!D||D.g!==m.geometry||D.GR&&D.GR.anc&&D.ag!==D.GR.anc.m.geometry){const GR=retGroup(m,S);if(!GR)return null;{const rt=meshes.find(b=>b.userData.c&&b.userData.c.side===c.side&&/^Inferior extensor retinaculum of ankle$/.test(b.userData.c.en));if(!rt)return null;const Q=rt.userData.rest||rt.geometry.attributes.position.array,nq=Q.length/3,P=[0,0,0];for(let i=0;i<Q.length;i+=3){P[0]+=Q[i]/nq;P[1]+=Q[i+1]/nq;P[2]+=Q[i+2]/nq;}let bv=0,bd=1e9;for(let i=0;i<nq;i++){const d=(Q[i*3]-P[0])**2+(Q[i*3+1]-P[1])**2+(Q[i*3+2]-P[2])**2;if(d<bd){bd=d;bv=i;}}GR.anc={m:rt,v:bv,P:[Q[bv*3],Q[bv*3+1],Q[bv*3+2]]};GR.top+=GR.i-((P[0]-GR.p.x)*GR.a[0]+(P[1]-GR.p.y)*GR.a[1]+(P[2]-GR.p.z)*GR.a[2]);}const a=GR.a,A=GR.anc,R=u.rest||m.geometry.attributes.position.array,n=R.length/3,h=new Float32Array(n);
    for(let i=0;i<n;i++){const t=(R[i*3]-A.P[0])*a[0]+(R[i*3+1]-A.P[1])*a[1]+(R[i*3+2]-A.P[2])*a[2],f=t<=0?1:1-t/(GR.top||1);h[i]=f<0?0:f>1?1:f;}D=u.rsl={g:m.geometry,GR,h,ag:GR.anc.m.geometry};}
  const A=D.GR.anc,au=A.m.userData;let [x,y,z]=A.P;
  for(let j=0;j<=k;j++){const o=opsM[j];if(!/^(ankle|subt|mdt)_/.test(o.jn)||o.jn.slice(-1)!==S)continue;const fr=/^ankle_/.test(o.jn),Wa=fr?retMalW(A.m,S):weightsFor(A.m,o.jn),w=Wa?Wa[A.v]:0;if(w<0.001)continue;const lin=!fr&&!!(au.lin&&au.lin[o.jn])&&w<0.999,/* B3.5c: en el tobillo, la fracción y en arco (lo de antes); el peso armónico es solo de la banda */th=lin?o.ang:o.ang*w,cc=Math.cos(th),s=Math.sin(th),kx=o.ax.x,ky=o.ax.y,kz=o.ax.z,vx=x-o.p.x,vy=y-o.p.y,vz=z-o.p.z,d=kx*vx+ky*vy+kz*vz;
    const rx=vx*cc+(ky*vz-kz*vy)*s+kx*d*(1-cc)+o.p.x,ry=vy*cc+(kz*vx-kx*vz)*s+ky*d*(1-cc)+o.p.y,rz=vz*cc+(kx*vy-ky*vx)*s+kz*d*(1-cc)+o.p.z;if(lin){x+=(rx-x)*w;y+=(ry-y)*w;z+=(rz-z)*w;}else{x=rx;y=ry;z=rz;}if(o.tr){x+=o.tr.x*w;y+=o.tr.y*w;z+=o.tr.z*w;}}
  const a=D.GR.a,f=(x-A.P[0])*a[0]+(y-A.P[1])*a[1]+(z-A.P[2])*a[2];if(Math.abs(f)<1e-7)return null;const W=WsM[k],n=D.h.length,g=new Float32Array(n);for(let i=0;i<n;i++)g[i]=(1-W[i])*D.h[i];
  return {k,v:[f*a[0],f*a[1],f*a[2]],g};}
/* alturas (a lo largo de la pierna, desde el tobillo) entre las que va la rampa: las de todas las mallas del mismo músculo */
function retGroup(m,S){const u=m.userData,c=u.c,sg=SEGS['leg_'+S],J=JOINTS['ankle_'+S];if(!sg||!J)return null;let ax=sg[0].x-sg[1].x,ay=sg[0].y-sg[1].y,az=sg[0].z-sg[1].z;const l=Math.hypot(ax,ay,az)||1;ax/=l;ay/=l;az/=l;if(ay<0){ax=-ax;ay=-ay;az=-az;}
  const mus=c.en.replace(/^Tendon of /,'').toLowerCase(),p=J.pivot;let ti=-1e9,ts=1e9,tm=-1e9,anc=null;const TW=[];
  for(const b of meshes){const e=b.userData.c;if(!e||e.side!==c.side||e.en.replace(/^Tendon of /,'').toLowerCase()!==mus||BS(b.userData.sys)!=='muscular'||!b.geometry.index)continue;const P=b.userData.rest||b.geometry.attributes.position.array;
    for(let i=0;i<P.length;i+=3){const t=(P[i]-p.x)*ax+(P[i+1]-p.y)*ay+(P[i+2]-p.z)*az;if(t>tm)tm=t;}const RT=retFoot(b);if(!RT)continue;
    for(const [v,k] of RT.fix){const t=(P[v*3]-p.x)*ax+(P[v*3+1]-p.y)*ay+(P[v*3+2]-p.z)*az;if(/^Sup/.test(RT.ret[k].userData.c.en)){if(t<ts)ts=t;}else{const w=retMalW(RT.ret[k],S);if(w)TW.push(t,w[RT.fix.find(f=>f[0]===v&&f[1]===k)[2]]);if(t>ti){ti=t;anc={m:b,v,P:[P[v*3],P[v*3+1],P[v*3+2]]};}}}}
  if(!anc)return null;if(ts>1e8)ts=ti+0.02;else if(ts<ti+0.003)ts=ti+0.003;
  /* B3.5c: peso de la banda en lo más alto que sujeta el inferior (los 3 mm de arriba, con la fracción retMalW): la rampa baja desde él
     hasta 0 bajo el superior, y por debajo sube a 1 en RET_BH. Antes empezaba en 1 justo encima de la banda, que pesa ~0,5: un escalón que la
     extensión armónica no alisaba (alta resolución, dorsiflexión: aristas ×2,3 en el vientre del extensor largo de los dedos) */
  let sw=0,nw=0;for(let k=0;k<TW.length;k+=2)if(TW[k]>ti-0.003){sw+=TW[k+1];nw++;}
  return {a:[ax,ay,az],p,i:ti,s:ts,anc,top:tm-ti,wt:nw?sw/nw:1};}
/* puntos del tendón que quedan debajo de una banda: el vértice de la banda más cercano está encima (a menos de RET_PROF a lo largo de su
   normal y a menos de RET_LAT de lado). Devuelve [vértice soldado, banda, vértice de la banda] */
function retFoot(m){const u=m.userData,sd=u.c.side,ret=meshes.filter(b=>b.userData.c&&b.userData.c.side===sd&&RETP.test(b.userData.c.en)&&b.geometry.attributes.position);
  /* B3.5c: la clave lleva también la geometría de cada banda (alta resolución por tandas, swapGeo suelto) */
  if(u.rtG===m.geometry&&u.rt&&u.rt.gs&&u.rt.gs.length===ret.length&&ret.every((b,i)=>u.rt.ret[i]===b&&u.rt.gs[i]===b.geometry))return u.rt;const S=sd==='derecho'?'R':'L',sg=SEGS['leg_'+S],J=JOINTS['ankle_'+S];
  if(!ret.length||!sg||!J)return null;u.rtG=m.geometry;const T=frxTopo(m),R=u.rest||m.geometry.attributes.position.array,fix=[];
  let ax=sg[0].x-sg[1].x,ay=sg[0].y-sg[1].y,az=sg[0].z-sg[1].z;const l=Math.hypot(ax,ay,az)||1;ax/=l;ay/=l;az/=l;const p=J.pivot;
  /* de cada banda, solo las caras interior y exterior (normal radial respecto al eje de la pierna), con la normal hacia fuera */
  const RS=ret.map(b=>{const P=b.userData.rest||b.geometry.attributes.position.array,N=b.userData.restN||b.geometry.attributes.normal.array,Q=[],O=[],I=[];
    for(let q=0;q<P.length;q+=3){const t=(P[q]-p.x)*ax+(P[q+1]-p.y)*ay+(P[q+2]-p.z)*az;let rx=P[q]-p.x-t*ax,ry=P[q+1]-p.y-t*ay,rz=P[q+2]-p.z-t*az;const rl=Math.hypot(rx,ry,rz)||1;rx/=rl;ry/=rl;rz/=rl;
      const c=N[q]*rx+N[q+1]*ry+N[q+2]*rz;if(Math.abs(c)<0.6)continue;const sgn=c<0?-1:1;Q.push(P[q],P[q+1],P[q+2]);O.push(N[q]*sgn,N[q+1]*sgn,N[q+2]*sgn);I.push(q/3);}
    return [Q,O,I];});
  /* B3.5c: rejilla de RET_PROF (antes, fuerza bruta tendón × banda): lo que queda más lejos se descarta igual. Mismo resultado: en caso de
     empate gana la banda y el vértice de menor índice, como en el recorrido completo */
  const cs=RET_PROF,G=new Map(),ck=(a,b,c)=>a+','+b+','+c;RS.forEach(([P],b)=>{for(let q=0;q<P.length;q+=3){const k=ck(Math.floor(P[q]/cs),Math.floor(P[q+1]/cs),Math.floor(P[q+2]/cs));let l=G.get(k);if(!l)G.set(k,l=[]);l.push(b,q);}});
  for(const v of T.ids){const x=R[v*3],y=R[v*3+1],z=R[v*3+2];let bd=1e9,bb=-1,bq=-1;const X=Math.floor(x/cs),Y=Math.floor(y/cs),Z=Math.floor(z/cs);
    for(let i=-1;i<2;i++)for(let j=-1;j<2;j++)for(let k=-1;k<2;k++){const l=G.get(ck(X+i,Y+j,Z+k));if(!l)continue;for(let t=0;t<l.length;t+=2){const b=l[t],q=l[t+1],P=RS[b][0],dd=(P[q]-x)**2+(P[q+1]-y)**2+(P[q+2]-z)**2;if(dd<bd||dd===bd&&(b<bb||b===bb&&q/3<bq)){bd=dd;bb=b;bq=q/3;}}}
    if(bb<0||bd>RET_PROF*RET_PROF)continue;const P=RS[bb][0],N=RS[bb][1],o=bq*3,vx=x-P[o],vy=y-P[o+1],vz=z-P[o+2],a=vx*N[o]+vy*N[o+1]+vz*N[o+2],lat=Math.hypot(vx-a*N[o],vy-a*N[o+1],vz-a*N[o+2]);
    /* debajo: del lado del hueso (normal hacia fuera) y en la vertical de la banda */
    if(a<0.0005&&a>-RET_PROF&&lat<RET_LAT)fix.push([v,bb,RS[bb][2][bq]]);}
  return u.rt={ret,fix,gs:ret.map(b=>b.geometry)};}
function digRank(jn){const r=DIG_J.exec(jn);return r?(r[3]?(r[3]==='cmc'?[1,0]:[1,2]):[+r[2],DIG_RK[r[1]]]):null;}
/* correa en torno a la articulación: a, eje; d, dirección distal; solo en flexión (palmar, +z). Deja el punto en KXO o devuelve falso.
   B4 (2026-12-18): la pieza (la parte de un dedo) se mueve entera, rígida: gira con la falange distal hasta que su centro C queda por la
   cara palmar de la cabeza (ángulo atan2(Uc,Vc)) y desde ahí se desliza recta hacia proximal lo que recorrería su centro (radio de C × resto
   del ángulo). Antes cada punto se deslizaba con su propio radio y el anillo se abría en lámina (A3: aristas p95 ×1,76 en el puño) */
function slideFr(o){const J=JOINTS[o.jn],sg=SEGS[J.child[0]];if(!sg)return null;let dx=sg[1].x-sg[0].x,dy=sg[1].y-sg[0].y,dz=sg[1].z-sg[0].z;const a=o.ax,q=dx*a.x+dy*a.y+dz*a.z;dx-=q*a.x;dy-=q*a.y;dz-=q*a.z;const l=Math.hypot(dx,dy,dz)||1;dx/=l;dy/=l;dz/=l;
  const vx=a.y*dz-a.z*dy,vy=a.z*dx-a.x*dz,vz=a.x*dy-a.y*dx;return vz<0.5?null:{dx,dy,dz,vx,vy,vz};}
function slideC(o,R,W){const F=slideFr(o);if(!F||!W)return null;let su=0,sv=0,n=0;for(let i=0;i<W.length;i++)if(W[i]>0.5){const px=R[i*3]-o.p.x,py=R[i*3+1]-o.p.y,pz=R[i*3+2]-o.p.z;su+=px*F.dx+py*F.dy+pz*F.dz;sv+=px*F.vx+py*F.vy+pz*F.vz;n++;}
  if(!n)return null;const U=su/n,V=sv/n;if(V<=0)return null;const ph=Math.atan2(U,V),rot=Math.min(o.ang,Math.max(ph,0));return {F,c:Math.cos(rot),s:Math.sin(rot),sl:Math.hypot(U,V)*(o.ang-rot)};}
function slideX(o,x,y,z,C){if(!C)return false;const F=C.F,a=o.ax,px=x-o.p.x,py=y-o.p.y,pz=z-o.p.z,U=px*F.dx+py*F.dy+pz*F.dz,V=px*F.vx+py*F.vy+pz*F.vz,A=px*a.x+py*a.y+pz*a.z;
  const u=U*C.c-V*C.s-C.sl,v=U*C.s+V*C.c;/* giro rígido (lo distal va hacia palmar) y deslizamiento hacia proximal */
  KXO[0]=o.p.x+A*a.x+u*F.dx+v*F.vx;KXO[1]=o.p.y+A*a.y+u*F.dy+v*F.vy;KXO[2]=o.p.z+A*a.z+u*F.dz+v*F.vz;return true;}
/* ───── Contacto con el hueso proximal ─────
   Las articulaciones se aplican de distal a proximal: tras girar una, el punto está en el marco de reposo del hueso proximal y basta
   con mirar su campo de distancias. PXB: [articulación, piezas, huesos]; solo corrige lo que ha entrado más que en reposo (hasta 5 mm) */
const PXB=[['wrist',/^(Extensor|Flexor (carpi|digitorum|pollicis longus)|(Humeral|Ulnar|Radial|Humero-ulnar) head of (flexor|extensor)|Palmaris longus|Abductor pollicis longus)/,['Radius','Ulna']],['knee',/^Anterolateral ligament of knee$/,['Femur']]];
function pxPrep(m,ops){const u=m.userData,c=u.c;if(!c||!/muscular|articular/.test(u.sys))return null;if(ops._npx===undefined)ops._npx=!ops.some(o=>/^(wrist|knee)_[RL]$/.test(o.jn));if(ops._npx)return null;/* W9: sin muñeca ni rodilla no hay nada que preparar */let out=null;for(let k=0;k<ops.length;k++){const r=/^(wrist|knee)_([RL])$/.exec(ops[k].jn);if(!r||c.side!==(r[2]==='R'?'derecho':'izquierdo'))continue;const P=PXB.find(p=>p[0]===r[1]&&p[1].test(c.en));if(!P)continue;
    const F=P[2].map(b=>bsdf(b,r[2]));if(F.some(f=>!f))continue;if(!u.px||u.pxG!==m.geometry){const R=u.rest||m.geometry.attributes.position.array,n=R.length/3;u.pxG=m.geometry;u.px=F.map(f=>{const a=new Float32Array(n);for(let i=0;i<n;i++){const d=bsdfAt(f,R[i*3],R[i*3+1],R[i*3+2]);a[i]=d===null?0.001:Math.min(d,0.001);}return a;});}
    out={k,F,B:u.px};}return out;}
/* B3.7 (2026-12-20): el flexor superficial (y las lengüetas del quiasma) en la IFP. Las lengüetas pasan por la cara palmar de la cabeza de la
   falange proximal y se insertan en la media; con el reparto mezclado entre las dos, al flexionar la IFP la cara interna del pliegue se
   encogía y entraba hasta ~1,3 mm en las dos falanges (medido en B4). Tras girar la IFP el punto está en el marco de reposo de la proximal:
   se saca de ella por su campo de distancias y, deshaciendo el giro, de la media (y otra vez de la proximal). Solo lo que queda a menos de
   0,1 mm o ha entrado más que en reposo, y solo los puntos que en reposo están a menos de 6 mm de esas falanges */
const PIPQ=/^Humero-ulnar head of flexor digitorum superficialis$/,PIPQ_N=['','first','second','third','fourth','fifth'],PIPQ_B=0.0001,PIPQ_R=0.006;
function pipPrep(m,ops){const u=m.userData,c=u.c;if(!c||!PIPQ.test(c.en)||BS(u.sys)!=='muscular')return null;const S=c.side==='derecho'?'R':c.side==='izquierdo'?'L':'';if(!S)return null;
  let out=null;for(let k=0;k<ops.length;k++){const r=/^pip([2-5])_([RL])$/.exec(ops[k].jn);if(!r||r[2]!==S||!ops[k].ang)continue;const f=+r[1],F1=bsdf('Proximal phalanx of '+PIPQ_N[f]+' finger of hand',S),F2=bsdf('Middle phalanx of '+PIPQ_N[f]+' finger of hand',S);if(!F1||!F2)continue;
    if(u.pqG!==m.geometry){u.pqG=m.geometry;u.pq={};}let q=u.pq[f];
    if(!q){const R=u.rest||m.geometry.attributes.position.array,n=R.length/3,ix=new Int32Array(n).fill(-1),B1=[],B2=[];for(let i=0;i<n;i++){const a=bsdfAt(F1,R[i*3],R[i*3+1],R[i*3+2]),b=bsdfAt(F2,R[i*3],R[i*3+1],R[i*3+2]);if((a===null||a>PIPQ_R)&&(b===null||b>PIPQ_R))continue;ix[i]=B1.length;B1.push(a===null?PIPQ_B:Math.min(a,PIPQ_B));B2.push(b===null?PIPQ_B:Math.min(b,PIPQ_B));}
      q=u.pq[f]={ix,B1:Float32Array.from(B1),B2:Float32Array.from(B2)};}
    (out||(out={}))[k]={F1,F2,ix:q.ix,B1:q.B1,B2:q.B2};}return out;}
function pqPush(Q,i,o,c,s){const j=Q.ix[i];sdfPush(Q.F1,Q.B1[j],0.003);kxRot(o,c,-s);sdfPush(Q.F2,Q.B2[j],0.003);kxRot(o,c,s);sdfPush(Q.F1,Q.B1[j],0.003);}
/* gira KXO un ángulo (coseno c, seno s) alrededor del eje de la operación o */
function kxRot(o,c,s){const kx=o.ax.x,ky=o.ax.y,kz=o.ax.z,vx=KXO[0]-o.p.x,vy=KXO[1]-o.p.y,vz=KXO[2]-o.p.z,d=kx*vx+ky*vy+kz*vz;
  KXO[0]=vx*c+(ky*vz-kz*vy)*s+kx*d*(1-c)+o.p.x;KXO[1]=vy*c+(kz*vx-kx*vz)*s+ky*d*(1-c)+o.p.y;KXO[2]=vz*c+(kx*vy-ky*vx)*s+kz*d*(1-c)+o.p.z;}
/* E1c: bíceps femoral (cabezas larga y corta) en la rodilla: solo sigue a la pierna lo que está cerca de su inserción en la cabeza del peroné
   (1 a menos de 2 cm, 0 a más de 6,5 cm, y con una transición de 3,5 cm en altura alrededor de la interlínea; más estrecha daba picos). Con el reparto general, a más de ~110° el tendón distal giraba a medias, pasaba por delante del
   cóndilo lateral y volvía en U a la cabeza del peroné; así va recto, por detrás del eje (Gray PDF 624; validación anatómica N1). */
const BF_RE=/^(Long|Short) head of biceps femoris$/;
function bfKneeW(m,jn){const u=m.userData,c=u.c,r=/^knee_([RL])$/.exec(jn);if(!c||!r||BS(u.sys)!=='muscular'||!BF_RE.test(c.en)||c.side!==(r[1]==='R'?'derecho':'izquierdo'))return undefined;
  const fb=meshes.find(b=>b.userData.c&&b.userData.c.en==='Fibula'&&b.userData.c.side===c.side&&BS(b.userData.sys)==='oseo'&&sexOk(b.userData.sys));if(!fb)return undefined;/* sin el peroné cargado no se guarda nada: se recalcula cuando esté */
  const F=fb.userData.rest||fb.geometry.attributes.position.array;let ym=-1e9;for(let i=1;i<F.length;i+=3)if(F[i]>ym)ym=F[i];let hx=0,hy=0,hz=0,hn=0;for(let i=0;i<F.length;i+=3)if(F[i+1]>ym-0.012){hx+=F[i];hy+=F[i+1];hz+=F[i+2];hn++;}hx/=hn;hy/=hn;hz/=hn;
  const R=u.rest||m.geometry.attributes.position.array,n=R.length/3,W=new Float32Array(n);let any=false;
  const py=JOINTS[jn].pivot.y;/* además, por altura: por encima de la interlínea sigue al muslo (transición de 12 mm por encima a 23 mm por debajo del pivote) */
  for(let i=0;i<n;i++){const d=Math.hypot(R[i*3]-hx,R[i*3+1]-hy,R[i*3+2]-hz);let t=(d-0.02)/0.045;t=t<=0?1:t>=1?0:1-t*t*(3-2*t);let h=(py+0.012-R[i*3+1])/0.035;h=h<=0?0:h>=1?1:h*h*(3-2*h);t*=h;W[i]=t;if(t>0.002)any=true;}
  if(any&&m.geometry.index){frxSmooth(m,W,0.012);wClean(m,jn,W);}/* suavizado sobre la malla soldada: sin él quedaban vértices sueltos con picos de 8–14 mm */
  u.W=u.W||{};return u.W[jn]=any?W:null;}
function weightsFor(m,jn){{const W=m.userData.W;if(W&&jn in W)return W[jn];}{const b=bfKneeW(m,jn);if(b!==undefined)return b;}/* E3 (supervisión): bfKneeW va antes de ppPesos a propósito: probado detrás, prep guardaba para el bíceps los pesos generales de la rodilla (prep_*.bin +30 kB) y picos.js empeoraba (rodilla m R 5→6 de 15 posturas); así prep guarda lo que da bfKneeW y prep/comprobar da 0 distintas */ /* W9: ya calculado (todas las ramas de abajo devuelven lo guardado) */if(VC_SUB.test(jn)){const u=m.userData;u.W=u.W||{};if(jn in u.W)return u.W[jn];return u.W[jn]=vcSubW(m,jn);}/* segmento de la cadena de la columna */if(PP.ok&&!(m.userData.W&&jn in m.userData.W))ppPesos(m,jn);/* preparación guardada */{const D=digRank(jn),P=D&&digP(m);if(P&&!(m.userData.W&&jn in m.userData.W)){const foot=jn.startsWith('mtp'),W=new Float32Array(P.of.length);let any=false;if(foot===P.foot&&m.userData.c.side===(jn.endsWith('_R')?'derecho':'izquierdo'))for(let i=0;i<W.length;i++)if(P.f[P.of[i]]===D[0]&&D[1]<=P.lv){W[i]=1;any=true;}
    m.userData.W=m.userData.W||{};return m.userData.W[jn]=any?W:null;}}
  if(m.userData.sys==='insercion'&&!(m.userData.W&&jn in m.userData.W)){const I=insBones(m);if(I){const v=I.bone.map(b=>{const w=b&&weightsFor(b,jn);return w?w[0]:0;}),W=v.some(x=>x>0)?Float32Array.from(I.of,k=>v[k]):null;m.userData.W=m.userData.W||{};m.userData.W[jn]=W;return W;}}const u=m.userData;if(u.W&&jn in u.W)return u.W[jn];const W=tarTen(m,jn,retTen(m,jn,digTen(m,jn,wClean(m,jn,weightsFor0(m,jn)))));
  /* tendón del dorsal ancho: origen fijo en el tronco y tendón clavado al húmero (surco intertubercular); el vientre solo se alarga entre ambos */
  if(u.shS&&u.shS.pin&&/^(shoulder|acr|sc)_/.test(jn)&&u.shS.S===jn.split('_')[1]){const s=u.shS.s,n=s.length,V=W||new Float32Array(n);for(let i=0;i<n;i++){let t=(s[i]-0.8)/0.15;t=t<0?0:t>1?1:t*t*(3-2*t);if(t>V[i])V[i]=t;}u.W[jn]=V;u.lin=u.lin||{};u.lin[jn]=true;return V;}
  return W;}
/* v173: la columna lumbar y la torácica son una cadena cinemática (AUDITORIA6). Cada segmento gira sobre su propio centro, en el disco
   (a media altura y en su tercio posterior: a un 20 % de su profundidad desde el borde posterior, junto a la parte posterior del núcleo,
   donde la literatura sitúa el centro instantáneo de la flexión), y el giro se acumula de abajo arriba: cada vértebra lleva la
   transformación de la de abajo y le añade el de su segmento. poseOps parte el giro de 'lumb' o 'thor' en un giro por segmento
   ('lumb1' = L5-S1 … 'lumb6' = T12-L1; 'thor1' = T11-T12 … 'thor11' = T1-T2) y los pesos de cada uno salen del peso acumulado de
   la articulación (vcSubW): las vértebras llevan entero el giro de los segmentos de debajo y nada de los de encima; el resto de
   tejidos, la fracción de su altura.
   Reparto (proporción de cada segmento en el total, que no cambia: 50° lumbar, 35° torácica, Neumann tabla 9.11 y 9.12).
   Lumbar (W9): L5-S1 18, L4-L5 24, L3-L4 18, L2-L3 12, L1-L2 11, T12-L1 12: proporciones de la flexoextensión por nivel de David y Albrook
   (Kapandji III, p. 128: L1-L2 11°, L2-L3 12°, L3-L4 18°, L4-L5 24°, L5-S1 18°), con el máximo en L4-L5; T12-L1 = 12 sin cita (continuidad con
   T11-T12). Usar en la flexión sola las proporciones de la flexoextensión es una simplificación declarada (ESPEC_W9 §3); pendiente de revisión
   profesional. Antes: L5-S1 20, L4-L5 17, L3-L4 15, L2-L3 14, L1-L2 12, T12-L1 12 (máximo en L5-S1).
   Torácica: crece de arriba abajo (Neumann p. 300); proporciones de los valores representativos de flexoextensión por segmento de
   White y Panjabi: T1-T2…T5-T6 4, T6-T7 5, T7-T8…T9-T10 6, T10-T11 9, T11-T12 12.
   OJO (auditoría 7): esas proporciones son de flexión + extensión, no de flexión sola; usarlas como reparto de la flexión es una
   simplificación. La tabla de White y Panjabi no está en el disco y queda PENDIENTE de comprobar en el libro (si se consigue, guardarlo en
   X:/referencias-corpus/libros/). La fuente comprobada es Neumann p. 290 del libro (tabla 9.11): 30-40° de flexión torácica, creciente
   de craneal a caudal; la app usa 35° y un reparto creciente, coherente con ese texto.
   W9 paso 2c: los centros que se usan son data/rom_ajustes.json → columna.centros: lumbar al 40 % de la profundidad del disco desde atrás
   (Kapandji III p. 32: el eje pasa por el centro del núcleo) y torácica al 55 % (sin cita); VC_C (al 20 %) queda como respaldo y como base.
   VC_C: centro de giro de cada segmento (y, z en mm; x = 0) medido en el disco de cada cuerpo; en L5-S1, disco en cuña de 29 mm,
   5 mm por encima de su centro. VP_U: altura del centro de cada vértebra como fracción de S1→C7 (cuerpo masculino medido). */
const VC_SEG={lumb:[['L5','S1',18],['L4','L5',24],['L3','L4',18],['L2','L3',12],['L1','L2',11],['T12','L1',12]],
  thor:[['T11','T12',12],['T10','T11',9],['T9','T10',6],['T8','T9',6],['T7','T8',6],['T6','T7',5],['T5','T6',4],['T4','T5',4],['T3','T4',4],['T2','T3',4],['T1','T2',4]],
  cervical:[['C7','T1',1],['C6','C7',1],['C5','C6',1],['C4','C5',1],['C3','C4',1],['C2','C3',1]]};/* cervical: su reparto y sus centros están en data/rom_ajustes.json → columna */
const VC_C={m:{'L5-S1':[967.1,-27.3],'L4-L5':[997.8,-16.7],'L3-L4':[1031.2,-11.5],'L2-L3':[1066.5,-12.1],'L1-L2':[1099.4,-16.2],'T12-L1':[1132.1,-24.8],'T11-T12':[1164.2,-33.8],'T10-T11':[1195.0,-41.4],'T9-T10':[1224.3,-48.3],'T8-T9':[1253.8,-54.4],'T7-T8':[1280.3,-59.2],'T6-T7':[1308.8,-61.5],'T5-T6':[1334.8,-59.2],'T4-T5':[1361.2,-56.4],'T3-T4':[1384.1,-48.9],'T2-T3':[1405.2,-39.5],'T1-T2':[1425.6,-31.8]},
  f:{'L5-S1':[965.5,-28.6],'L4-L5':[991.4,-21.5],'L3-L4':[1023.6,-17.2],'L2-L3':[1062.1,-15.4],'L1-L2':[1098.7,-16.6],'T12-L1':[1131.8,-24.7],'T11-T12':[1164.1,-33.7],'T10-T11':[1195.3,-41.4],'T9-T10':[1224.2,-48.4],'T8-T9':[1253.6,-54.5],'T7-T8':[1280.1,-59.2],'T6-T7':[1308.6,-61.4],'T5-T6':[1335.0,-59.2],'T4-T5':[1360.8,-56.3],'T3-T4':[1383.9,-48.9],'T2-T3':[1405.3,-39.5],'T1-T2':[1425.2,-31.7]}};
const VP_U={L5:.033,L4:.0993,L3:.1566,L2:.2217,L1:.2828,T12:.3552,T11:.4167,T10:.475,T9:.5395,T8:.5987,T7:.659,T6:.7167,T5:.7852,T4:.8434,T3:.8924,T2:.9355,T1:.9731};
/* cadena de una articulación de la columna: segmentos de abajo arriba con su centro, su fracción del giro y el peso acumulado
   debajo (F0) y encima (F1); Fv: peso acumulado de cada vértebra (la de abajo del todo, 0; la de arriba y las de encima, 1) */
const VC_CACHE={};
function vcChain(jn){const S=VC_SEG[jn];if(!S||!JOINTS[jn])return null;const k=jn+'|'+(BODY==='f'?'f':'m');if(VC_CACHE[k])return VC_CACHE[k];
  const C=((ROM_AJ&&ROM_AJ.columna&&ROM_AJ.columna.centros)||VC_C)[BODY==='f'?'f':'m']/* W9 paso 2c: centros como dato (data/rom_ajustes.json → columna) */,X=ROM_AJ&&ROM_AJ.columna&&ROM_AJ.columna.segmentos&&ROM_AJ.columna.segmentos[jn],sh_=S.map((x,i)=>X&&X.x?X.x[i]:x[2]),tot=sh_.reduce((a,x)=>a+x,0),Fv={[S[0][1]]:0};let F=0;if(S.some(([u,d])=>!C[u+'-'+d]))return null;
  const segs=S.map(([u,d],i)=>{const sh=sh_[i],c=C[u+'-'+d],F0=F;F+=sh/tot;Fv[u]=F;return {jn:jn+(i+1),p:new V3(0,c[0]/1000,c[1]/1000),f:sh/tot,F0,F1:F};});
  return VC_CACHE[k]={segs,Fv,top:S[S.length-1][0]};}
/* pesos de un segmento de la cadena a partir del peso acumulado de la articulación */
const VC_SUB=/^(lumb|thor)(\d+)$/;
function vcSubW(m,jn){const r=VC_SUB.exec(jn),C=r&&vcChain(r[1]),sg=C&&C.segs[+r[2]-1];if(!sg)return null;const B=weightsFor(m,r[1]);if(!B)return null;
  const W=new Float32Array(B.length),a=sg.F0,d=sg.F1-sg.F0;let any=false;for(let i=0;i<B.length;i++){let w=(B[i]-a)/d;w=w<0?0:w>1?1:w;if(w<1e-6)w=0;else if(w>1-1e-6)w=1;W[i]=w;if(w>0.001)any=true;}return any?W:null;}
/* W9 (ESPEC_W9 §4.3): los discos y los ligamentos de la columna siguen a la pieza a la que están pegados, no a la altura. Cada punto toma las
   dos vértebras entre las que está (el disco, las de su nombre; un ligamento, la más cercana y la vecina más cercana de las dos) y la fracción
   r = d(inferior) / (d(inferior) + d(superior)), con d la distancia a los vértices de cada vértebra en reposo. Sobre el cuerpo de una vértebra
   (r < VC_AN.a o r > 1 − VC_AN.a) va rígido con ella; en el disco pasa de una a otra con una curva suave. Peso = peso acumulado de la vértebra
   inferior + (el de la superior − el de la inferior) · curva(r): el disco se acuña y el ligamento no se separa de su anclaje. */
const VC_ORD=['S1','L5','L4','L3','L2','L1','T12','T11','T10','T9','T8','T7','T6','T5','T4','T3','T2','T1','C7','C6','C5','C4','C3','C2','C1'];
const VC_AN={re:/^(Anterior longitudinal ligament|Posterior longitudinal ligament|Ligamenta flava|Interspinous ligaments|Supraspinous ligament|Intervertebral disc [CTL]\d+-[CTLS]\d+)$/,a:0.1,aDisco:0,lejos:0.04,suave:{it:8,l:0.5,anillos:1}};
function vcKey(en){const r=/^Vertebra ([CTL]\d+)$/.exec(en);return r?r[1]:en==='Sacrum'?'S1':/^Atlas/.test(en)?'C1':/^Axis/.test(en)?'C2':null;}
function vcAnchor(m){const u=m.userData,V=[];for(const b of meshes){const c=b.userData.c;if(!c||BS(b.userData.sys)!=='oseo'||!sexOk(b.userData.sys))continue;const k=vcKey(c.en),o=k&&VC_ORD.indexOf(k);if(k&&o>=0)V[o]=b;}
  const sig=V.map(b=>b?b.geometry.uuid:'').join();if(u.vcA&&u.vcA.g===m.geometry&&u.vcA.sig===sig)return u.vcA.A;
  const BB=V.map(b=>{if(!b)return null;const a=b.userData.rest||b.geometry.attributes.position.array,x=[1e9,1e9,1e9,-1e9,-1e9,-1e9];for(let i=0;i<a.length;i+=3)for(let k=0;k<3;k++){const v=a[i+k];if(v<x[k])x[k]=v;if(v>x[k+3])x[k+3]=v;}return {a,x};});
  const dist=(o,x,y,z)=>{const B=BB[o];if(!B)return Infinity;const a=B.a;let d=Infinity;for(let i=0;i<a.length;i+=3){const e=(a[i]-x)**2+(a[i+1]-y)**2+(a[i+2]-z)**2;if(e<d)d=e;}return Math.sqrt(d);};
  const bbd=(o,x,y,z)=>{const B=BB[o];if(!B)return Infinity;const b=B.x,dx=Math.max(b[0]-x,0,x-b[3]),dy=Math.max(b[1]-y,0,y-b[4]),dz=Math.max(b[2]-z,0,z-b[5]);return Math.hypot(dx,dy,dz);};
  const R=u.rest||m.geometry.attributes.position.array,n=R.length/3,lo=new Uint8Array(n),up=new Uint8Array(n),T=new Float32Array(n),dm=/^Intervertebral disc ([CTL]\d+)-([CTLS]\d+)$/.exec(u.c.en);
  let A=null;const fix=dm&&[VC_ORD.indexOf(dm[2]),VC_ORD.indexOf(dm[1])];
  if(!fix||(fix[0]>=0&&fix[1]>=0&&BB[fix[0]]&&BB[fix[1]])){A={lo,up,t:T};
    for(let i=0;i<n;i++){const x=R[i*3],y=R[i*3+1],z=R[i*3+2];let l,h;
      if(fix){l=fix[0];h=fix[1];}else{let o=-1,d=Infinity;for(let k=0;k<BB.length;k++)if(BB[k]&&bbd(k,x,y,z)<Math.min(d,VC_AN.lejos)){const e=dist(k,x,y,z);if(e<d){d=e;o=k;}}
        if(o<0){A=null;break;}const dl=o>0?dist(o-1,x,y,z):Infinity,dh=o+1<BB.length?dist(o+1,x,y,z):Infinity;if(dl<dh){l=o-1;h=o;}else{l=o;h=o+1;}if(!BB[l]){l=h;}if(!BB[h]){h=l;}}
      const dl=dist(l,x,y,z),dh=dist(h,x,y,z),r=l===h?0:dl/(dl+dh+1e-9),ea=fix?VC_AN.aDisco:VC_AN.a;let s=(r-ea)/(1-2*ea);s=s<0?0:s>1?1:s*s*(3-2*s);lo[i]=l;up[i]=h;T[i]=s;}}
  u.vcA={g:m.geometry,sig,A};return A;}
/* W9: el ligamento longitudinal anterior y el posterior van pegados a cuerpos y discos: cada punto toma el triángulo más cercano de las vértebras
   y los discos en reposo (sus baricéntricas) y, en cada articulación, el peso de esa pieza en ese punto (vértebra: el de su nivel; disco: el suyo
   por vcAnchor). Así sigue exactamente a su anclaje. Las piezas del arco posterior (amarillos, interespinosos, supraespinoso) no tocan discos y
   usan vcAnchor directamente */
VC_AN.tri=/^(Anterior|Posterior) longitudinal ligament$/;
function vcTriClosest(p,a,b,c,o){/* punto más cercano del triángulo abc a p (Ericson, Real-Time Collision Detection 5.1.5): baricéntricas en o, devuelve la distancia² */
  const abx=b[0]-a[0],aby=b[1]-a[1],abz=b[2]-a[2],acx=c[0]-a[0],acy=c[1]-a[1],acz=c[2]-a[2],apx=p[0]-a[0],apy=p[1]-a[1],apz=p[2]-a[2];
  const d1=abx*apx+aby*apy+abz*apz,d2=acx*apx+acy*apy+acz*apz,bpx=p[0]-b[0],bpy=p[1]-b[1],bpz=p[2]-b[2],d3=abx*bpx+aby*bpy+abz*bpz,d4=acx*bpx+acy*bpy+acz*bpz,
    cpx=p[0]-c[0],cpy=p[1]-c[1],cpz=p[2]-c[2],d5=abx*cpx+aby*cpy+abz*cpz,d6=acx*cpx+acy*cpy+acz*cpz,vc=d1*d4-d3*d2,vb=d5*d2-d1*d6,va=d3*d6-d5*d4;
  let u,v,w;
  if(d1<=0&&d2<=0){u=1;v=0;w=0;}
  else if(d3>=0&&d4<=d3){u=0;v=1;w=0;}
  else if(vc<=0&&d1>=0&&d3<=0){const s=d1/(d1-d3);u=1-s;v=s;w=0;}
  else if(d6>=0&&d5<=d6){u=0;v=0;w=1;}
  else if(vb<=0&&d2>=0&&d6<=0){const s=d2/(d2-d6);u=1-s;v=0;w=s;}
  else if(va<=0&&d4-d3>=0&&d5-d6>=0){const s=(d4-d3)/((d4-d3)+(d5-d6));u=0;v=1-s;w=s;}
  else{const dn=1/(va+vb+vc);v=vb*dn;w=vc*dn;u=1-v-w;}
  o[0]=u;o[1]=v;o[2]=w;const x=u*a[0]+v*b[0]+w*c[0]-p[0],y=u*a[1]+v*b[1]+w*c[1]-p[1],z=u*a[2]+v*b[2]+w*c[2]-p[2];return x*x+y*y+z*z;}
function vcTri(m){const u=m.userData,L=[];for(const b of meshes){const c=b.userData.c;if(!c||!sexOk(b.userData.sys)||!b.geometry.index)continue;const s=BS(b.userData.sys);
    if(s==='oseo'){const k=vcKey(c.en),o=k?VC_ORD.indexOf(k):-1;if(o>=0)L.push([b,o]);}else if(s==='articular'&&/^Intervertebral disc /.test(c.en))L.push([b,-1]);}
  const sig=L.map(x=>x[0].geometry.uuid).join();if(u.vcT&&u.vcT.g===m.geometry&&u.vcT.sig===sig)return u.vcT.T;
  /* rejilla de los vértices de todas las piezas de anclaje (celdas de 4 mm) y triángulos de cada vértice */
  const cs=0.004,H=new Map(),key=(x,y,z)=>Math.floor(x/cs)*73856093^Math.floor(y/cs)*19349663^Math.floor(z/cs)*83492791,VT=L.map(([b])=>{const a=b.userData.rest||b.geometry.attributes.position.array,I=b.geometry.index.array,n=a.length/3,c=new Int32Array(n+1);
      for(let t=0;t<I.length;t++)c[I[t]+1]++;for(let i=0;i<n;i++)c[i+1]+=c[i];const f=new Int32Array(I.length),p=c.slice(0,n);for(let t=0;t<I.length;t++)f[p[I[t]]++]=(t/3)|0;return {a,I,c,f};});
  VT.forEach((V,k)=>{const a=V.a,x=V.x=[1e9,1e9,1e9,-1e9,-1e9,-1e9];for(let i=0;i<a.length;i+=3){for(let e=0;e<3;e++){if(a[i+e]<x[e])x[e]=a[i+e];if(a[i+e]>x[e+3])x[e+3]=a[i+e];}if(L[k][1]<0)continue;const q=key(a[i],a[i+1],a[i+2]);let l=H.get(q);if(!l)H.set(q,l=[]);l.push(k,i/3);}});
  const R=u.rest||m.geometry.attributes.position.array,n=R.length/3,pc=new Int16Array(n).fill(-1),vi=new Int32Array(n*3),bc=new Float32Array(n*3),tie=[],p=[0,0,0],o=[0,0,0],A=[0,0,0],B=[0,0,0],C=[0,0,0];
  for(let i=0;i<n;i++){p[0]=R[i*3];p[1]=R[i*3+1];p[2]=R[i*3+2];const X=Math.floor(p[0]/cs),Y=Math.floor(p[1]/cs),Z=Math.floor(p[2]/cs);
    /* los vértices más cercanos: anillos de celdas hasta tener alguno y haber cubierto su distancia */
    let near=[];for(let r=0;r<6;r++){near=[];for(let a=-r;a<=r;a++)for(let b=-r;b<=r;b++)for(let c=-r;c<=r;c++){const l=H.get((X+a)*73856093^(Y+b)*19349663^(Z+c)*83492791);if(!l)continue;for(let j=0;j<l.length;j+=2){const V=VT[l[j]],v=l[j+1]*3,d=(V.a[v]-p[0])**2+(V.a[v+1]-p[1])**2+(V.a[v+2]-p[2])**2;near.push([d,l[j],l[j+1]]);}}
      if(near.length){near.sort((x,y)=>x[0]-y[0]);if(Math.sqrt(near[0][0])<=r*cs)break;}}
    let best=Infinity;const cand=[];for(const [,k,v] of near.slice(0,12)){const V=VT[k];for(let q=V.c[v];q<V.c[v+1];q++){const t=V.f[q]*3,i0=V.I[t],i1=V.I[t+1],i2=V.I[t+2];for(let e=0;e<3;e++){A[e]=V.a[i0*3+e];B[e]=V.a[i1*3+e];C[e]=V.a[i2*3+e];}
        const d=vcTriClosest(p,A,B,C,o);cand.push([d,k,i0,i1,i2,o[0],o[1],o[2]]);if(d<best){best=d;pc[i]=k;vi[i*3]=i0;vi[i*3+1]=i1;vi[i*3+2]=i2;bc[i*3]=o[0];bc[i*3+1]=o[1];bc[i*3+2]=o[2];}}}
    /* los discos tienen triángulos grandes (de placa a placa): sus vértices pueden quedar lejos aunque la superficie esté al lado; se miran todos sus triángulos */
    const bd=Math.sqrt(best);for(let k=0;k<VT.length;k++){if(L[k][1]>=0)continue;const V=VT[k],x=V.x;if(Math.hypot(Math.max(x[0]-p[0],0,p[0]-x[3]),Math.max(x[1]-p[1],0,p[1]-x[4]),Math.max(x[2]-p[2],0,p[2]-x[5]))>=bd)continue;
      for(let t=0;t<V.I.length;t+=3){const i0=V.I[t],i1=V.I[t+1],i2=V.I[t+2];for(let e=0;e<3;e++){A[e]=V.a[i0*3+e];B[e]=V.a[i1*3+e];C[e]=V.a[i2*3+e];}
        const d=vcTriClosest(p,A,B,C,o);cand.push([d,k,i0,i1,i2,o[0],o[1],o[2]]);if(d<best){best=d;pc[i]=k;vi[i*3]=i0;vi[i*3+1]=i1;vi[i*3+2]=i2;bc[i*3]=o[0];bc[i*3+1]=o[1];bc[i*3+2]=o[2];}}}
    /* empates: el punto más cercano está en una arista o un vértice compartido por varios triángulos (de la misma pieza) */
    {const sb=Math.sqrt(best),E=cand.filter(c=>c[1]===pc[i]&&Math.sqrt(c[0])-sb<1e-7),U=new Map();for(const c of E){const key=[c[2],c[3],c[4]].sort((a,b)=>a-b).join();if(!U.has(key))U.set(key,c.slice(1));}if(U.size>1)tie[i]=[...U.values()];}}
  const T=pc.every(k=>k>=0)?{L,pc,vi,bc,tie}:null;u.vcT={g:m.geometry,sig,T};return T;}
/* W9: con la cadena de la columna, cada punto de los ligamentos longitudinales se recoloca sobre su triángulo de anclaje (vcTri) ya movido: el
   triángulo se mueve con los pesos de su pieza (disco o vértebra), calculado aquí mismo (no depende del orden en que se deforman las piezas), y
   el punto conserva su desplazamiento de reposo en el marco del triángulo (dos tangentes y la normal). Así no se separa ni se desliza sobre el
   disco cuando este se acuña. Solo con giros de la cadena (lumb/thor): la marcha, la sentadilla y el resto no cambian */
/* W9 (rendimiento): esfera envolvente de la caja en una sola pasada (computeBoundingSphere recorre los puntos dos veces). Es algo mayor que la
   exacta: el recorte por la cámara y los rayos siguen siendo correctos */
function bsFast(g){const P=g.attributes.position.array;let a=Infinity,b=Infinity,c=Infinity,d=-Infinity,e=-Infinity,f=-Infinity;for(let i=0;i<P.length;i+=3){const x=P[i],y=P[i+1],z=P[i+2];if(x<a)a=x;if(x>d)d=x;if(y<b)b=y;if(y>e)e=y;if(z<c)c=z;if(z>f)f=z;}
  const s=g.boundingSphere||(g.boundingSphere=new THREE.Sphere());s.center.set((a+d)/2,(b+e)/2,(c+f)/2);s.radius=Math.hypot(d-a,e-b,f-c)/2;}
/* un punto llevado por los giros ops con un peso por giro (Wv) */
function vcXf(ops,Wv,p){let x=p[0],y=p[1],z=p[2];for(let j=0;j<ops.length;j++){const w=Wv[j];if(!w)continue;const o=ops[j],th=o.ang*w,c=Math.cos(th),s=Math.sin(th),kx=o.ax.x,ky=o.ax.y,kz=o.ax.z,vx=x-o.p.x,vy=y-o.p.y,vz=z-o.p.z,d=(kx*vx+ky*vy+kz*vz)*(1-c);
    x=vx*c+(ky*vz-kz*vy)*s+kx*d+o.p.x;y=vy*c+(kz*vx-kx*vz)*s+ky*d+o.p.y;z=vz*c+(kx*vy-ky*vx)*s+kz*d+o.p.z;if(o.tr){x+=o.tr.x*w;y+=o.tr.y*w;z+=o.tr.z*w;}}return [x,y,z];}
function vcGlue(m,ops){const u=m.userData,T=vcTri(m);if(!T)return;const R=u.rest,n=R.length/3,P=m.geometry.attributes.position.array,S0=P.slice();/* S0: la posición con los pesos (antes de pegar) */
  /* anclajes de cada punto: su triángulo o, si está sobre una arista o un vértice compartidos, todos los que empatan (se promedian) */
  if(!T.anc){T.anc=[];for(let i=0;i<n;i++){const L0=T.tie[i]||[[T.pc[i],T.vi[i*3],T.vi[i*3+1],T.vi[i*3+2],T.bc[i*3],T.bc[i*3+1],T.bc[i*3+2]]];
      T.anc.push(L0.map(([k,i0,i1,i2,b0,b1,b2])=>{const Lm=T.L[k][0],A=Lm.userData.rest||Lm.geometry.attributes.position.array,f=vcFrame(A,i0,i1,i2),x=[0,1,2].map(e=>b0*f.p[0][e]+b1*f.p[1][e]+b2*f.p[2][e]),d=[R[i*3]-x[0],R[i*3+1]-x[1],R[i*3+2]-x[2]];
        return [k,i0,i1,i2,b0,b1,b2,f.F.map(F=>d[0]*F[0]+d[1]*F[1]+d[2]*F[2])];}));}}
  const CS1=new Float64Array(ops.length*2);ops.forEach((o,j)=>{CS1[j*2]=Math.cos(o.ang);CS1[j*2+1]=Math.sin(o.ang);});/* giros enteros: seno y coseno una vez */
  const WP=T.L.map(([b])=>ops.map(o=>weightsFor(b,o.jn))),sk=(k,b,vi)=>{const A=b.userData.rest||b.geometry.attributes.position.array;let x=A[vi*3],y=A[vi*3+1],z=A[vi*3+2];const Ws=WP[k];
    for(let j=0;j<ops.length;j++){const W=Ws[j];if(!W)continue;const w=W[vi];if(w<0.001)continue;const o=ops[j],th=o.ang*w,c=w===1?CS1[j*2]:Math.cos(th),s=w===1?CS1[j*2+1]:Math.sin(th),kx=o.ax.x,ky=o.ax.y,kz=o.ax.z,vx=x-o.p.x,vy=y-o.p.y,vz=z-o.p.z,d=(kx*vx+ky*vy+kz*vz)*(1-c);
      x=vx*c+(ky*vz-kz*vy)*s+kx*d+o.p.x;y=vy*c+(kz*vx-kx*vz)*s+ky*d+o.p.y;z=vz*c+(kx*vy-ky*vx)*s+kz*d+o.p.z;if(o.tr){x+=o.tr.x*w;y+=o.tr.y*w;z+=o.tr.z*w;}}return [x,y,z];};
  /* una vértebra lleva el mismo peso en todos sus puntos: su movimiento es rígido y se calcula una vez (vcXf sobre el origen y tres ejes) */
  const AF=new Map(),aff=k=>{let M=AF.get(k);if(M)return M;const Wv=WP[k].map(W=>W?W[0]:0),o=vcXf(ops,Wv,[0,0,0]),ex=vcXf(ops,Wv,[1,0,0]),ey=vcXf(ops,Wv,[0,1,0]),ez=vcXf(ops,Wv,[0,0,1]);M=[ex[0]-o[0],ey[0]-o[0],ez[0]-o[0],ex[1]-o[1],ey[1]-o[1],ez[1]-o[1],ex[2]-o[2],ey[2]-o[2],ez[2]-o[2],o[0],o[1],o[2]];AF.set(k,M);return M;};
  const memo=new Map();const pt=(k,vi)=>{const key=k*1e7+vi;let p=memo.get(key);if(!p){const b=T.L[k][0];if(T.L[k][1]>=0){const A=b.userData.rest||b.geometry.attributes.position.array,M=aff(k),x=A[vi*3],y=A[vi*3+1],z=A[vi*3+2];p=[M[0]*x+M[1]*y+M[2]*z+M[9],M[3]*x+M[4]*y+M[5]*z+M[10],M[6]*x+M[7]*y+M[8]*z+M[11]];}else p=sk(k,b,vi);memo.set(key,p);}return p;};
  for(let i=0;i<n;i++){const L0=T.anc[i];let X=0,Y=0,Z=0;for(const [k,i0,i1,i2,b0,b1,b2,o] of L0){const a=pt(k,i0),b=pt(k,i1),c=pt(k,i2),f=vcFrame(null,0,0,0,a,b,c);
      X+=b0*a[0]+b1*b[0]+b2*c[0]+o[0]*f.F[0][0]+o[1]*f.F[1][0]+o[2]*f.F[2][0];Y+=b0*a[1]+b1*b[1]+b2*c[1]+o[0]*f.F[0][1]+o[1]*f.F[1][1]+o[2]*f.F[2][1];Z+=b0*a[2]+b1*b[2]+b2*c[2]+o[0]*f.F[0][2]+o[1]*f.F[1][2]+o[2]*f.F[2][2];}
    const h=L0.length;P[i*3]=X/h;P[i*3+1]=Y/h;P[i*3+2]=Z/h;}
  /* AUDITORIA_W9: sobre el disco, el ligamento no copia cada pliegue de la pared que se aplasta. Lo que el pegado añade a la posición con
     los pesos (unos milímetros) se alisa entre vecinos; los puntos pegados a una vértebra quedan fijos. Así el paso de un anclaje al siguiente
     es suave a lo alto del disco. (Se alisa la corrección, no el desplazamiento total, que lleva el giro de toda la columna) */
  const SV=VC_AN.suave;if(SV&&SV.it>0){if(!T.adj){const I=m.geometry.index.array,nb=Array.from({length:n},()=>new Set());for(let q=0;q<I.length;q+=3)for(let e=0;e<3;e++){const a=I[q+e],b=I[q+(e+1)%3];nb[a].add(b);nb[b].add(a);}
      T.adj=nb.map(s=>Int32Array.from(s));T.libre=Uint8Array.from({length:n},(_,i)=>T.anc[i].some(([k])=>T.L[k][1]<0)?1:0);
      /* y SV.anillos anillos de vecinos sobre la vértebra junto al disco: el doblez no se queda en el borde */for(let r=0;r<(SV.anillos||0);r++){const L=T.libre.slice();for(let i=0;i<n;i++)if(!L[i]&&T.adj[i].some(j=>L[j]))T.libre[i]=1;}}
    const D=new Float64Array(n*3),D2=new Float64Array(n*3);for(let i=0;i<n*3;i++)D[i]=P[i]-S0[i];
    const NIT=Math.round(SV.it*Math.max(1,n/1650));/* la alta resolución tiene el doble de puntos: más pasadas para alisar la misma distancia */for(let it=0;it<NIT;it++){D2.set(D);for(let i=0;i<n;i++){if(!T.libre[i])continue;const A=T.adj[i];if(!A.length)continue;let x=0,y=0,z=0;for(const j of A){x+=D2[j*3];y+=D2[j*3+1];z+=D2[j*3+2];}const k=A.length;
        D[i*3]=D2[i*3]*(1-SV.l)+x/k*SV.l;D[i*3+1]=D2[i*3+1]*(1-SV.l)+y/k*SV.l;D[i*3+2]=D2[i*3+2]*(1-SV.l)+z/k*SV.l;}}
    for(let i=0;i<n*3;i++)P[i]=S0[i]+D[i];}
  m.geometry.computeVertexNormals();vcNrm(u.c.id,m.geometry);}
/* AUDITORIA_W9: normales del ligamento longitudinal anterior alisadas entre vecinos (solo el sombreado; la forma no cambia). La malla
   subdividida de W9 conserva las facetas de la de W2 y, con la normal de cada trocito, se veían costuras rectangulares */
const VC_NRM={ids:/^n100[89]$/,it:3};/* ligamento longitudinal anterior y posterior */
function vcNrm(id,g){if(!VC_NRM.ids.test(id)||!g.index)return;const N=g.attributes.normal.array,I=g.index.array,n=N.length/3,u=g.userData;
  if(!u.vcNb||u.vcNbI!==I){const nb=Array.from({length:n},()=>new Set());for(let q=0;q<I.length;q+=3)for(let e=0;e<3;e++){const a=I[q+e],b=I[q+(e+1)%3];nb[a].add(b);nb[b].add(a);}u.vcNb=nb.map(s=>Int32Array.from(s));u.vcNbI=I;}
  const A=u.vcNb,M=new Float32Array(n*3),NIT=Math.round(VC_NRM.it*Math.max(1,n/1650));for(let it=0;it<NIT;it++){M.set(N);for(let i=0;i<n;i++){let x=M[i*3],y=M[i*3+1],z=M[i*3+2];for(const j of A[i]){x+=M[j*3];y+=M[j*3+1];z+=M[j*3+2];}const l=Math.hypot(x,y,z)||1;N[i*3]=x/l;N[i*3+1]=y/l;N[i*3+2]=z/l;}}
  g.attributes.normal.needsUpdate=true;}
/* marco de un triángulo: tangente por la primera arista, normal y la tangente que falta (F[0], F[1], F[2]) */
function vcFrame(A,i0,i1,i2,a,b,c){a=a||[A[i0*3],A[i0*3+1],A[i0*3+2]];b=b||[A[i1*3],A[i1*3+1],A[i1*3+2]];c=c||[A[i2*3],A[i2*3+1],A[i2*3+2]];
  const e1=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],e2=[c[0]-a[0],c[1]-a[1],c[2]-a[2]],nn=[e1[1]*e2[2]-e1[2]*e2[1],e1[2]*e2[0]-e1[0]*e2[2],e1[0]*e2[1]-e1[1]*e2[0]],l1=Math.hypot(...e1)||1,ln=Math.hypot(...nn)||1;
  const t1=e1.map(v=>v/l1),N=nn.map(v=>v/ln),t2=[N[1]*t1[2]-N[2]*t1[1],N[2]*t1[0]-N[0]*t1[2],N[0]*t1[1]-N[1]*t1[0]];return {p:[a,b,c],x:[0,0,0],F:[t1,t2,N]};}
function vertProf(jn){const C=vcChain(jn);if(!C)return null;if(!RIG||!RIG.s1||!RIG.c7)return null;const y0=RIG.s1[1],H=RIG.c7[1]-y0;if(!(H>0.1))return null;
  const pts=[];for(const k in C.Fv)pts.push([k==='S1'?0:VP_U[k],C.Fv[k]]);pts.sort((a,b)=>a[0]-b[0]);
  const top=VP_U[C.top];
  return y=>{const u=(y-y0)/H;if(u>=top)return 1;if(u<=pts[0][0])return 0;for(let i=1;i<pts.length;i++)if(u<=pts[i][0]){const a=pts[i-1],b=pts[i];return a[1]+(b[1]-a[1])*(u-a[0])/(b[0]-a[0]);}return 1;};}
/* segmento del esqueleto más cercano a la pieza (u.homeSeg) y su región (u.home) */
function homeOf(m){const u=m.userData;if(u.home===undefined){const c0=restSph(m).center;let bk=null,bd=1e9;for(const k in SEGS){const d=segDist(c0.x,c0.y,c0.z,SEGS[k][0],SEGS[k][1]);if(d<bd){bd=d;bk=k;}}u.home=segLimb(bk);u.homeSeg=bk;}return u.homeSeg||'';}
function weightsFor0(m,jn){
  const u=m.userData;u.W=u.W||{};if(jn in u.W) return u.W[jn];if(/^(subt|mdt)_/.test(jn))return u.W[jn]=footW(m,jn);
  const J=JOINTS[jn];
  {const cw=ccW(m,jn);if(cw!==undefined){u.W[jn]=cw;return cw;}}
  if(/^(sc|acr|shoulder)_/.test(jn)){/* la pared del tronco y la musculatura de la columna no siguen a la cintura escapular (las costillas tampoco se mueven); el rodete va entero con la glenoides */
    const en=u.c?u.c.en:'';if(TRNK_W.test(en)||ABDWALL.test(en)||(en==='Glenoid labrum'&&jn[1]==='h')){u.W[jn]=null;return null;}
    if(en==='Glenoid labrum'||/^((Medial|Lateral) head of triceps brachii|Brachialis muscle|Brachial fascia|(Medial|Lateral) intermuscular septum of arm)$/.test(en)){/* y los que nacen solo en el húmero lo siguen enteros */u.W[jn]=u.c.side===(jn.endsWith('_R')?'derecho':'izquierdo')?new Float32Array((u.rest||m.geometry.attributes.position.array).length/3).fill(1):null;return u.W[jn];}}
  if(/^(hip|knee)_/.test(jn)&&u.sys==='muscular'&&(jn[0]==='h'?/^(Vastus (lateralis|medialis|intermedius) muscle|Short head of biceps femoris)$/:/^(Soleus muscle|Tibialis (anterior|posterior) muscle|Fibularis .* muscle|Extensor (digitorum|hallucis) longus|Tendon of extensor digitorum longus|Flexor (digitorum|hallucis) longus)$/).test(u.c.en)){/* nacen solo en el fémur, o solo en la tibia y el peroné: los siguen enteros. Con el peso por cercanía quedaban dentro de la diáfisis */
    u.W[jn]=u.c.side===(jn.endsWith('_R')?'derecho':'izquierdo')?new Float32Array((u.rest||m.geometry.attributes.position.array).length/3).fill(1):null;return u.W[jn];}
  if(u.c&&/^(hip|knee|ankle)_/.test(jn)&&PELV_FIX.test(u.c.en)){u.W[jn]=null;return null;}
  if(u.c&&/^(sc|acr|shoulder)_/.test(jn)&&SCAP_FIX.test(u.c.en)){u.W[jn]=jn[1]==='h'||u.c.side!==(jn.endsWith('_R')?'derecho':'izquierdo')?null:new Float32Array((u.rest||m.geometry.attributes.position.array).length/3).fill(1);return u.W[jn];}
  {const r=shRig(m,jn);if(r!==undefined){u.W[jn]=r;return r;}}
  /* los huesos son piezas rígidas: cada uno sigue entero a su articulación o no se mueve (aunque falten los datos de contacto) */
  if(!SKIN&&BS(u.sys)==='oseo'){const MJ=jn.match(/^(sc|acr|shoulder|elbow|fore|wrist|hip|knee|ankle)_([RL])$/);if(MJ){const pr=skPartOf(m),fv=(pr==='ax'||/_$/.test(pr))?0:skF(pr,MJ[1],MJ[2]);u.W[jn]=fv?new Float32Array((u.rest||m.geometry.attributes.position.array).length/3).fill(fv):null;return u.W[jn];}}
  if(BS(u.sys)==='oseo'){const fv=digF(u.c.en,u.c.side,jn);if(fv!==undefined){u.W[jn]=fv?new Float32Array((u.rest||m.geometry.attributes.position.array).length/3).fill(fv):null;return u.W[jn];}}
  {const fw=fibW(m,jn);if(fw!==undefined){u.W[jn]=fw;return fw;}const fo=foreW(m,jn);if(fo!==undefined){u.W[jn]=fo;return fo;}}
  if(SKIN){const MJ=jn.match(/^(sc|acr|shoulder|elbow|fore|wrist|hip|knee|ankle)_([RL])$/);if(MJ){const r=skinW(m,MJ[1],MJ[2],jn);if(r!==undefined){u.W[jn]=r;return r;}}}if(J.force){const fv=J.force(u.c?u.c.en:'');if(fv===0){u.W[jn]=null;return null;}if(fv===1){const nn=(u.rest||m.geometry.attributes.position.array).length/3;u.W[jn]=new Float32Array(nn).fill(1);return u.W[jn];}}
  homeOf(m);
  if(J.limb===undefined){J.limb='T';for(const k of J.child){const l=segLimb(k);if(l!=='T'){J.limb=l;break;}}}
  if(u.home!=='T'&&J.limb!=='T'&&u.home!==J.limb){u.W[jn]=null;return null;}
  if(/^shoulder_/.test(jn)&&SCAPTHOR.test(u.c?u.c.en:'')){u.W[jn]=null;return null;}
  {const mS=jn.match(/^(shoulder|acr|sc)_([RL])$/);if(mS&&u.homeSeg){const S=mS[2],hs=u.homeSeg;
    if(new RegExp('^(fore|hand)_'+S+'$|^(mc|fp|fm|fd)\\d_'+S+'$|^(tm|tp|td)_'+S+'$').test(hs)){const n=(u.rest||m.geometry.attributes.position.array).length/3;u.W[jn]=new Float32Array(n).fill(1);return u.W[jn];}
    if(hs==='arm_'+S&&mS[1]==='shoulder'&&!HUM_TAIL.some(x=>x[0].test(u.c?u.c.en:''))&&!/deltoid/i.test(u.c?u.c.en:'')){/* músculos del brazo: todo lo que está por debajo del hombro gira con el húmero; solo las cabezas largas que suben a la escápula se estiran */
      const pos=(u.rest||m.geometry.attributes.position.array),n=pos.length/3,W=new Float32Array(n),A=J.pivot,B=SEGS['arm_'+S][1],ax=B.x-A.x,ay=B.y-A.y,az=B.z-A.z,L2=ax*ax+ay*ay+az*az,Lh=Math.sqrt(L2);
      for(let i=0;i<n;i++){const t=((pos[i*3]-A.x)*ax+(pos[i*3+1]-A.y)*ay+(pos[i*3+2]-A.z)*az)/L2*Lh;let w=(t+0.01)/0.07;W[i]=w<0?0:w>1?1:w*w*(3-2*w);}u.W[jn]=W;return W;}}}
  if(/^(sc|acr)_/.test(jn)&&/^Serratus posterior/.test(u.c?u.c.en:'')){u.W[jn]=null;return null;}
  if(J.vert){/* Tronco: la columna se curva de forma progresiva por encima del pivote y todo el tórax (costillas, escápulas, músculos de la espalda y del hombro) gira junto; la pelvis queda fija */
    const nm=u.c?u.c.en:'';if(VERT_FIX.test(nm)){u.W[jn]=null;return null;}const pos=(u.rest||m.geometry.attributes.position.array),n=pos.length/3,W=new Float32Array(n),lo=J.pivot.y+J.vert[0],hi=J.pivot.y+J.vert[1];
    const PF=vertProf(jn);if(PF){/* v173: el giro de la columna se reparte entre todos los segmentos (Neumann, fig. 9.54); cada vértebra es rígida y lleva el giro acumulado de su nivel; el resto de tejidos sigue la misma curva */
      const vm=/^Vertebra [TL]\d+$/.test(nm);let any=false;
      if(VC_AN.tri.test(nm)){const T=vcTri(m),C=T&&vcChain(jn);if(C){const b=VC_ORD.indexOf(VC_SEG[jn][0][1]),WP=T.L.map(([d,o])=>o>=0?(VC_ORD[o] in C.Fv?C.Fv[VC_ORD[o]]:o<b?0:1):weightsFor(d,jn));
          for(let i=0;i<n;i++){const P=WP[T.pc[i]];let w;if(typeof P==='number')w=P;else if(!P)w=0;else w=P[T.vi[i*3]]*T.bc[i*3]+P[T.vi[i*3+1]]*T.bc[i*3+1]+P[T.vi[i*3+2]]*T.bc[i*3+2];W[i]=w;if(w>0.001)any=true;}u.W[jn]=any?W:null;return u.W[jn];}}
      if(VC_AN.re.test(nm)){const A=vcAnchor(m),C=A&&vcChain(jn);if(C){const b=VC_ORD.indexOf(VC_SEG[jn][0][1]),fv=VC_ORD.map((k,o)=>k in C.Fv?C.Fv[k]:o<b?0:1);
          for(let i=0;i<n;i++){const a=fv[A.lo[i]],w=a+(fv[A.up[i]]-a)*A.t[i];W[i]=w;if(w>0.001)any=true;}u.W[jn]=any?W:null;return u.W[jn];}}/* W9: discos y ligamentos de la columna, por su anclaje (vcAnchor) */
      if(vm){const C=vcChain(jn),v=nm.slice(9);let w;if(C&&v in C.Fv)w=C.Fv[v];else{let cy=0;for(let i=0;i<n;i++)cy+=pos[i*3+1];cy/=n;w=PF(cy);}/* el peso acumulado de su nivel, exacto */if(w>0.001){W.fill(w);u.W[jn]=W;return W;}u.W[jn]=null;return null;}
      const segW=u.home==='U'||/^(head|neck|jaw|maxilla)$/.test(u.homeSeg||''),child=J.child.map(k=>SEGS[k]),other=Object.keys(SEGS).filter(k=>!J.child.includes(k)&&segLimb(k)!=='T').map(k=>SEGS[k]);
      for(let i=0;i<n;i++){const x=pos[i*3],y=pos[i*3+1],z=pos[i*3+2];let w=PF(y);
        if(segW&&w<1){let a=Infinity,b=Infinity;for(const sg of child){const d=segDist(x,y,z,sg[0],sg[1]);if(d<a)a=d;}for(const sg of other){const d=segDist(x,y,z,sg[0],sg[1]);if(d<b)b=d;}let ws=(b-a)/(2*J.blend)+.5;ws=ws<0?0:ws>1?1:ws*ws*(3-2*ws);if(ws>w)w=ws;}
        W[i]=w;if(w>0.001)any=true;}
      u.W[jn]=any?W:null;return u.W[jn];}
    const segW=u.home==='U'||/^(head|neck|jaw|maxilla)$/.test(u.homeSeg||''),child=J.child.map(k=>SEGS[k]),other=Object.keys(SEGS).filter(k=>!J.child.includes(k)&&segLimb(k)!=='T').map(k=>SEGS[k]);let any=false;
    for(let i=0;i<n;i++){const x=pos[i*3],y=pos[i*3+1],z=pos[i*3+2];let w=(y-lo)/(hi-lo);w=w<0?0:w>1?1:w*w*(3-2*w);
      if(segW&&w<1){let a=Infinity,b=Infinity;for(const sg of child){const d=segDist(x,y,z,sg[0],sg[1]);if(d<a)a=d;}for(const sg of other){const d=segDist(x,y,z,sg[0],sg[1]);if(d<b)b=d;}let ws=(b-a)/(2*J.blend)+.5;ws=ws<0?0:ws>1?1:ws*ws*(3-2*ws);if(ws>w)w=ws;}
      W[i]=w;if(w>0.001)any=true;}
    u.W[jn]=any?W:null;return u.W[jn];}
  const child=J.child.map(k=>SEGS[k]),other=Object.keys(SEGS).filter(k=>!J.child.includes(k)).map(k=>SEGS[k]);
  const sph=restSph(m),c=sph.center;
  let dc=Infinity,dp=Infinity;for(const s of child) dc=Math.min(dc,segDist(c.x,c.y,c.z,s[0],s[1]));for(const s of other) dp=Math.min(dp,segDist(c.x,c.y,c.z,s[0],s[1]));
  if(dc-dp>sph.radius*2+J.blend+.02){u.W[jn]=/^a[ao]$/.test(jn)?spHead(m,jn,null):null;return u.W[jn];}
  const pos=(u.rest||m.geometry.attributes.position.array),n=pos.length/3,W=new Float32Array(n);let any=false;
  for(let i=0;i<n;i++){const x=pos[i*3],y=pos[i*3+1],z=pos[i*3+2];let a=Infinity,b=Infinity;
    for(const s of child){const d=segDist(x,y,z,s[0],s[1]);if(d<a)a=d;}
    for(const s of other){const d=segDist(x,y,z,s[0],s[1]);if(d<b)b=d;}
    let w=(b-a)/(2*J.blend)+.5;w=w<0?0:w>1?1:w*w*(3-2*w);
    if(J.twist&&w>0){const t=((x-J.pivot.x)*-J.long.x+(y-J.pivot.y)*-J.long.y+(z-J.pivot.z)*-J.long.z)/J.twist;w*=t<0?0:t>1?1:t;}
    if(J.gate&&w>0){const t=(x-J.pivot.x)*-J.long.x+(y-J.pivot.y)*-J.long.y+(z-J.pivot.z)*-J.long.z;let q=(t+0.008)/0.016;q=q<0?0:q>1?1:q*q*(3-2*q);w*=q;}
    W[i]=w;if(w>0.001)any=true;}
  if(any&&BS(u.sys)==='muscular'&&/^(shoulder|hip|sc|acr)_/.test(jn)){const nm=u.c?u.c.en:'';const ht=/^shoulder_/.test(jn)?HUM_TAIL.find(x=>x[0].test(nm)):null;smoothAlong(pos,W,n,ht?ht[1]:0,ht?SEGS['arm_'+jn.split('_')[1]]:null);if(ht||/deltoid/i.test(nm)){u.lin=u.lin||{};u.lin[jn]=true;}}
  u.W[jn]=/^a[ao]$/.test(jn)?spHead(m,jn,any?W:null):any?W:null;return u.W[jn];
}
/* ───── Partes blandas entre dos huesos concretos: reparto por fibra ─────
   Cada punto toma la fracción t = dA/(dA+dB) según su distancia en reposo al hueso fijo (A) y al móvil (B): junto a cada hueso se
   mueve exactamente con él y entre ambos se reparte. Con «lin» el punto queda en la recta entre sus dos posiciones (ligamentos);
   sin él se reparte el giro (cápsulas y músculos que envuelven). Un número fija la pieza entera a un lado (meniscos con la tibia,
   ligamento anular con el cúbito). Con 2, la fracción se mide a lo largo del cordón (cruzados y colaterales: dentro de la escotadura la
   distancia a los huesos salta de un lado a otro); con dos alturas, el giro se reparte entre ellas. */
const FIBR=[
 [/^((Medial|Lateral) meniscus|(Anterior|Posterior) meniscotibial ligament.*|Transverse ligament of knee|Articular capsule of superior tibiofibular joint)$/,'knee',1],
 [/^((Anterior|Posterior) cruciate ligament|Fibular collateral ligament|(Superficial|Deep) part of tibial collateral ligament|Anterolateral ligament of knee)$/,'knee',/^Femur$/,/^(Tibia|Fibula)$/,2],
 [/^Iliotibial tract$/,'knee',[0.04,-0.05]],
 [/^(Calcaneal tendon|Soleus muscle|(Medial|Lateral) head of gastrocnemius|Plantaris muscle)$/,'ankle',[0.195,-0.0105],'ach'],/* tríceps sural: el desplazamiento de la inserción se reparte por el tendón y el vientre (ver ACH en deform) */
 [/^((Oblique|Arcuate) popliteal ligament|Articular capsule of knee joint)$/,'knee',/^Femur$/,/^(Tibia|Fibula)$/,0],
 [/^Articular capsule of elbow joint$/,'elbow',/^Humerus$/,/^(Ulna|Radius)$/,0],
 [/^((Ulnar|Radial) collateral ligament)$/,'elbow',/^Humerus$/,/^(Ulna|Radius)$/,1],
 [/^(Annular ligament of radius|Quadrate ligament|Oblique cord)$/,'elbow',1],
 [/^(Articular capsule of elbow joint|(Ulnar|Radial) collateral ligament|Annular ligament of radius|Anconeus muscle|(Long|Lateral|Medial) head of triceps brachii|Brachialis muscle)$/,'fore',0],
 [/^(Interosseous membrane of forearm|Oblique cord|Quadrate ligament|(Palmar|Dorsal) radio-ulnar ligament|Articular disc of distal radio-ulnar joint)$/,'fore',/^Ulna$/,/^Radius$/,1],
 [/^Flexor retinaculum of (wrist|hand)$/,'wrist',1],/* une los dos bordes del carpo: va con la mano */
 [/^(Supinator|Pronator quadratus|(Superficial|Deep) head of pronator teres)$/,'fore',/^(Ulna|Humerus)$/,/^Radius$/,0],
 [/^(Transverse|Oblique) head of adductor pollicis$/,'cmc',/^((Second|Third) metacarpal|Capitate|Trapezoid) bone$/,/^(First metacarpal bone|(Proximal|Distal) phalanx of first finger of hand)$/,1],
 [/^(Opponens pollicis muscle|(Superficial|Deep) head of flexor pollicis brevis|Abductor pollicis brevis)$/,'cmc',/^(Trapezium|Scaphoid|Trapezoid|Capitate|Hamate) bone$/,/^(First metacarpal bone|(Proximal|Distal) phalanx of first finger of hand)$/,0],/* eminencia tenar: del carpo al primer metacarpiano */
 /* masticadores, buccinador y faringe: del cráneo (fijo) a la mandíbula. El suelo de la boca sigue entero a la mandíbula: el hioides de la app no baja al abrir y, repartidos, esos músculos se aplastaban. Antes seguían casi enteros a la mandíbula y se soltaban de su origen */
 [/^(Superficial|Deep) part of masseter$/,'tmj',/^(Zygomatic|Temporal) bone$/,/^Mandible$/,2],
 [/^Temporalis muscle$/,'tmj',/^(Temporal|Parietal|Frontal|Sphenoid) bone$/,/^Mandible$/,1],
 [/^(Medial pterygoid muscle|(Superior|Inferior) head of lateral pterygoid muscle)$/,'tmj',/^(Sphenoid|Palatine) bone$/,/^Mandible$/,2],
 [/^Styloglossus muscle$/,'tmj',/^Temporal bone$/,/^Mandible$/,2],
 [/^Buc+inator$/,'tmj',/^(Maxilla|Sphenoid bone|Palatine bone)$/,/^Mandible$/,1],
 [/^Superior pharyngeal constrictor$/,'tmj',/^(Sphenoid bone|Occipital bone|Atlas.*|Axis.*|Palatine bone)$/,/^Mandible$/,1]];
function fibW(m,jn){const u=m.userData,J=jn==='tmj'?[jn,jn,u.c&&u.c.side==='izquierdo'?'L':'R']:/^(knee|elbow|fore|cmc|ankle|wrist)_([RL])$/.exec(jn);if(!J||!u.c||BS(u.sys)==='oseo')return undefined;const F=FIBR.find(x=>x[1]===J[1]&&x[0].test(u.c.en));if(!F)return undefined;
  const sd=J[2]==='R'?'derecho':'izquierdo';if(u.c.side!==sd)return null;const R=u.rest||m.geometry.attributes.position.array,n=R.length/3;
  if(typeof F[2]==='number')return F[2]?new Float32Array(n).fill(F[2]):null;
  if(Array.isArray(F[2])){const W=new Float32Array(n),[a,b]=F[2],py=JOINTS[jn].pivot.y;for(let i=0;i<n;i++){const t=Math.max(0,Math.min(1,(R[i*3+1]-py-a)/(b-a)));W[i]=F[3]==='ach'?t:t*t*(3-2*t);}u.ach=u.ach||F[3]==='ach';return W;}
  const set=re=>{const k='f'+re.source+J[2];if(BONEH[k])return BONEH[k];const L=meshes.filter(b=>b.userData.c&&BS(b.userData.sys)==='oseo'&&sexOk(b.userData.sys)&&re.test(b.userData.c.en)&&(b.userData.c.side===sd||J[1]==='tmj'&&!b.userData.c.side));return L.length?BONEH[k]=boneHash(L):null;};
  const A=set(F[2]),B=set(F[3]);if(!A||!B)return undefined;const W=new Float32Array(n);
  if(F[4]===2){const T=axisT(R,n);let a0=0,b0=0,a1=0,b1=0;for(let i=0;i<n;i++){if(T[i]>0.15&&T[i]<0.85)continue;const p=[R[i*3],R[i*3+1],R[i*3+2]],d=A(p)-B(p);if(T[i]<0.5){a0+=d;b0++;}else{a1+=d;b1++;}}const inv=a0/(b0||1)>a1/(b1||1);
    for(let i=0;i<n;i++){const t=((inv?1-T[i]:T[i])-0.12)/0.76;W[i]=t<0?0:t>1?1:t;}u.lin=u.lin||{};u.lin[jn]=true;return W;}
  for(let i=0;i<n;i++){const p=[R[i*3],R[i*3+1],R[i*3+2]],mg=F[4]?0.0012:0,a=Math.max(0,A(p)-mg),b=Math.max(0,B(p)-mg);let t=a+b<1e-6?0.5:a/(a+b);t=(t-0.1)/0.8;t=t<0?0:t>1?1:t;W[i]=F[4]?t:t*t*(3-2*t);}
  if(u.c.en==='Supinator')frxSmooth(m,W,0.008);
  if(F[4]){u.lin=u.lin||{};u.lin[jn]=true;}return W;}
/* B7.1: ligamentos y membranas craneocervicales (x224–x232). Cada pieza une dos huesos (el occipital, el atlas o el axis) y va con ellos:
   cada punto toma el peso de su articulación como mezcla del peso del hueso A y del hueso B según su posición a lo largo de la pieza (la
   proyección sobre «v», de A hacia B; las dos últimas cifras son la fracción pinzada a cada hueso: en los alares, 4 %; en el fascículo inferior,
   10 % al atlas y 30 % al cuerpo del axis). Con «lin» el punto queda en la recta entre las dos posiciones: al
   girar la cabeza sobre el axis, los alares se tensan (una punta va con el diente, la otra con el cóndilo) y la pieza se estira de forma
   uniforme, sin atravesar el hueso. El transverso va entero con el atlas (rodea el diente, que no gira respecto a él en el eje). v: dirección
   A→B en coordenadas del atlas; en los alares la x se pone del lado de la pieza. */
const CC_LIG=[
 [/^Transverse ligament of atlas$/,/^Atlas \(C1\)$/,null,[0,1,0],0,0],
 [/^Superior longitudinal fascicle of cruciate ligament of atlas$/,/^Atlas \(C1\)$/,/^Occipital bone$/,[0,1,0],0.1,0.12],
 [/^Inferior longitudinal fascicle of cruciate ligament of atlas$/,/^Atlas \(C1\)$/,/^Axis \(C2\)$/,[0,-1,0],0.1,0.3],
 [/^Alar ligament$/,/^Axis \(C2\)$/,/^Occipital bone$/,[1,1,0],0.04,0.04],
 [/^Apical ligament of dens$/,/^Axis \(C2\)$/,/^Occipital bone$/,[0,1,0.25],0.12,0.12],
 [/^Tectorial membrane$/,/^Axis \(C2\)$/,/^Occipital bone$/,[0,1,0],0.15,0.15],
 [/^Anterior atlanto-occipital membrane$/,/^Atlas \(C1\)$/,/^Occipital bone$/,[0,1,0],0.2,0.2],
 [/^Posterior atlanto-occipital membrane$/,/^Atlas \(C1\)$/,/^Occipital bone$/,[0,1,0],0.12,0.12]];
function ccW(m,jn){const u=m.userData,c=u.c;if(!c||BS(u.sys)!=='articular')return undefined;const F=CC_LIG.find(x=>x[0].test(c.en));if(!F)return undefined;
  const bw=re=>{if(!re)return 0;const b=meshes.find(x=>x.userData.c&&BS(x.userData.sys)==='oseo'&&x.userData.c.en.length&&re.test(x.userData.c.en));const w=b&&weightsFor(b,jn);if(!w)return 0;let s=0;for(let i=0;i<w.length;i++)s+=w[i];return s/w.length;};
  const wA=bw(F[1]),wB=F[2]?bw(F[2]):wA,R=u.rest||m.geometry.attributes.position.array,n=R.length/3;
  if(wA<0.001&&wB<0.001)return null;
  if(Math.abs(wA-wB)<0.002){return new Float32Array(n).fill(wA);}
  let vx=F[3][0],vy=F[3][1],vz=F[3][2];if(c.en==='Alar ligament')vx=c.side==='izquierdo'?1:-1;const L=Math.hypot(vx,vy,vz);vx/=L;vy/=L;vz/=L;
  const S=new Float32Array(n);let lo=1e9,hi=-1e9;for(let i=0;i<n;i++){const d=R[i*3]*vx+R[i*3+1]*vy+R[i*3+2]*vz;S[i]=d;if(d<lo)lo=d;if(d>hi)hi=d;}
  const W=new Float32Array(n);for(let i=0;i<n;i++){let t=(S[i]-lo)/(hi-lo+1e-9);t=(t-F[4])/(1-F[4]-F[5]);t=t<0?0:t>1?1:t;W[i]=wA+(wB-wA)*t;}
  u.lin=u.lin||{};u.lin[jn]=true;return W;}
/* B7.1 v2: fibras rectas entre las dos inserciones. Los pesos de ccW solo deciden si la pieza se mueve (deform no la deforma: la coloca
   entera ccPost). Cada punto se coloca sobre su fibra: la recta
   paralela a «v» que pasa por él, cortada en los límites de las dos zonas pinzadas (a' del lado del hueso A, b' del lado del hueso B).
   En la postura, a' va con el hueso A y b' con el B, y el punto queda en la recta entre los dos a su fracción t: la pieza se alarga o se
   acorta por igual a lo largo de la fibra. Después, ccPush la saca del hueso. Con la mezcla de pesos y sin contacto, al girar 40° sobre el
   axis las aristas de los alares llegaban a ×1,59 y las del fascículo inferior a ×1,77, y la membrana posterior entraba 1,5 mm en el hueso
   en la extensión (medido; FINAL\B7\v2). Un pliegue en media onda de seno hacia fuera se probó y se descartó: estiraba más las aristas.
   Los marcos de los huesos salen de la cadena de articulaciones que los mueven enteros. */
function ccBoneM(re){return meshes.find(x=>x.userData.c&&BS(x.userData.sys)==='oseo'&&re.test(x.userData.c.en));}
function ccBw(b,jn){const u=b.userData;if(!u.ccA||u.ccA.g!==b.geometry)u.ccA={g:b.geometry,w:{}};const C=u.ccA.w;if(jn in C)return C[jn];const w=weightsFor(b,jn);let s=0;if(w){for(let i=0;i<w.length;i++)s+=w[i];s/=w.length;}return C[jn]=s;}
function ccMat(ops,b){const set=new Set();for(const o of ops)if(ccBw(b,o.jn)>0.5)set.add(o.jn);const c=chainXf(ops,set,0,0,0),x=chainXf(ops,set,1,0,0).sub(c),y=chainXf(ops,set,0,1,0).sub(c),z=chainXf(ops,set,0,0,1).sub(c);
  return [x.x,y.x,z.x,c.x,x.y,y.y,z.y,c.y,x.z,y.z,z.z,c.z];}
function ccPrep(m,F){const u=m.userData;if(u.ccP&&u.ccP.g===m.geometry)return u.ccP;const R=u.rest,n=R.length/3,c=u.c;let vx=F[3][0],vy=F[3][1],vz=F[3][2];if(c.en==='Alar ligament')vx=c.side==='izquierdo'?1:-1;const L=Math.hypot(vx,vy,vz);vx/=L;vy/=L;vz/=L;
  const S=new Float32Array(n);let lo=1e9,hi=-1e9;for(let i=0;i<n;i++){const d=R[i*3]*vx+R[i*3+1]*vy+R[i*3+2]*vz;S[i]=d;if(d<lo)lo=d;if(d>hi)hi=d;}
  const sA=lo+F[4]*(hi-lo),sB=hi-F[5]*(hi-lo),L0=sB-sA,T=new Float32Array(n),E=new Float64Array(n*6);/* t y los dos extremos de la fibra de cada punto, en reposo */
  for(let i=0;i<n;i++){const s=S[i],ea=s>sA?s-sA:0,eb=s<sB?sB-s:0,x=R[i*3],y=R[i*3+1],z=R[i*3+2];T[i]=s<=sA?0:s>=sB?1:(s-sA)/L0;E[i*6]=x-vx*ea;E[i*6+1]=y-vy*ea;E[i*6+2]=z-vz*ea;E[i*6+3]=x+vx*eb;E[i*6+4]=y+vy*eb;E[i*6+5]=z+vz*eb;}
  return u.ccP={g:m.geometry,T,E};}
function ccPost(touched,ops){let BM=null;
  for(const m of touched){const u=m.userData;if(!u.ccL||!u.rest)continue;const F=u.ccF||(u.ccF=CC_LIG.find(x=>x[0].test(u.c.en)));
    if(!BM)BM=new Map();const bone=re=>{if(!BM.has(re)){const b=ccBoneM(re);BM.set(re,b?{b,M:ccMat(ops,b)}:null);}return BM.get(re);};const BB=CC_BONES.map(bone);
    const A=bone(F[1]),B=F[2]?bone(F[2]):A;if(!A||!B)continue;/* el transverso va entero con el atlas: A y B son el mismo hueso */
    if(BM.rig===undefined)BM.rig=BB.every(x=>x&&x.M.every((v,k)=>Math.abs(v-BB[0].M[k])<1e-9));/* los tres huesos se mueven juntos (columna cervical, tronco): la pieza va entera, sin contacto que mirar */
    if(BM.rig){const M=BB[0].M,R=u.rest,RN=u.restN,pa=m.geometry.attributes.position,na=m.geometry.attributes.normal,X=pa.array,N=na.array;for(let i=0;i<R.length;i+=3){const x=R[i],y=R[i+1],z=R[i+2],a=RN[i],b=RN[i+1],c=RN[i+2];X[i]=M[0]*x+M[1]*y+M[2]*z+M[3];X[i+1]=M[4]*x+M[5]*y+M[6]*z+M[7];X[i+2]=M[8]*x+M[9]*y+M[10]*z+M[11];N[i]=M[0]*a+M[1]*b+M[2]*c;N[i+1]=M[4]*a+M[5]*b+M[6]*c;N[i+2]=M[8]*a+M[9]*b+M[10]*c;}
      pa.needsUpdate=true;na.needsUpdate=true;m.geometry.computeBoundingSphere();continue;}
    const P=ccPrep(m,F),MA=A.M,MB=B.M,RN=u.restN,pa=m.geometry.attributes.position,na=m.geometry.attributes.normal,X=pa.array,N=na.array,n=RN.length/3,TT=P.T,E=P.E;
    for(let i=0;i<n;i++){const t=TT[i],o=i*6,ax=E[o],ay=E[o+1],az=E[o+2],bx=E[o+3],by=E[o+4],bz=E[o+5];
      const qax=MA[0]*ax+MA[1]*ay+MA[2]*az+MA[3],qay=MA[4]*ax+MA[5]*ay+MA[6]*az+MA[7],qaz=MA[8]*ax+MA[9]*ay+MA[10]*az+MA[11],qbx=MB[0]*bx+MB[1]*by+MB[2]*bz+MB[3],qby=MB[4]*bx+MB[5]*by+MB[6]*bz+MB[7],qbz=MB[8]*bx+MB[9]*by+MB[10]*bz+MB[11];
      const px=qax+(qbx-qax)*t,py=qay+(qby-qay)*t,pz=qaz+(qbz-qaz)*t;
      X[i*3]=px;X[i*3+1]=py;X[i*3+2]=pz;
      const nx=RN[i*3],ny=RN[i*3+1],nz=RN[i*3+2],w=1-t;let mx=(MA[0]*w+MB[0]*t)*nx+(MA[1]*w+MB[1]*t)*ny+(MA[2]*w+MB[2]*t)*nz,my=(MA[4]*w+MB[4]*t)*nx+(MA[5]*w+MB[5]*t)*ny+(MA[6]*w+MB[6]*t)*nz,mz=(MA[8]*w+MB[8]*t)*nx+(MA[9]*w+MB[9]*t)*ny+(MA[10]*w+MB[10]*t)*nz;const l=Math.hypot(mx,my,mz)||1;N[i*3]=mx/l;N[i*3+1]=my/l;N[i*3+2]=mz/l;}
    if(BB.every(Boolean))ccPush(m,BB);
    pa.needsUpdate=true;na.needsUpdate=true;m.geometry.computeBoundingSphere();}}
/* B7.1 v2: contacto con el occipital, el atlas y el axis. Los huesos se mueven enteros, así que cada punto se lleva al marco de reposo de
   cada hueso (inversa de su marco en la postura) y se busca el triángulo más cercano por anillos de celdas (celdas de 2 mm con los
   triángulos que caen cerca de los ligamentos, hechas una vez), solo si está dentro. Solo se mira el punto si se ha movido respecto a ese hueso más que su
   distancia de reposo: las inserciones, que van con su hueso, no se miran. Dentro (paridad de tres rayos: las mallas tienen triángulos del revés)
   sale al punto más cercano de la superficie más una holgura de 0,15 mm. Se empuja, se reparte lo movido entre los vecinos (malla soldada;
   lo empujado no vuelve hacia dentro) y se repite solo sobre lo movido; la última pasada no reparte. Medido con medir2.js (FINAL\B7). */
const CC_BONES=[/^Occipital bone$/,/^Atlas \(C1\)$/,/^Axis \(C2\)$/],CC_H=0.002,CC_HK=0.001,CC_GAP=0.00015,CCO=new Float64Array(3),CCN={d:0,in:false};
let CCBOX=null;
function ccBox(){if(CCBOX&&CCBOX.b===BODY)return CCBOX;let x0=1e9,y0=1e9,z0=1e9,x1=-1e9,y1=-1e9,z1=-1e9;
  for(const m of meshes){const u=m.userData;if(!u.c||BS(u.sys)!=='articular'||!CC_LIG.some(F=>F[0].test(u.c.en)))continue;const R=u.rest||m.geometry.attributes.position.array;for(let i=0;i<R.length;i+=3){x0=Math.min(x0,R[i]);x1=Math.max(x1,R[i]);y0=Math.min(y0,R[i+1]);y1=Math.max(y1,R[i+1]);z0=Math.min(z0,R[i+2]);z1=Math.max(z1,R[i+2]);}}
  const e=0.012;return CCBOX={b:BODY,x0:x0-e,y0:y0-e,z0:z0-e,NX:Math.ceil((x1-x0+2*e)/CC_H)+1,NY:Math.ceil((y1-y0+2*e)/CC_H)+1,NZ:Math.ceil((z1-z0+2*e)/CC_H)+1};}
function ccHash(b){const u=b.userData,B=ccBox();if(u.ccH&&u.ccH.g===b.geometry&&u.ccH.B===B)return u.ccH;const A=u.rest||b.geometry.attributes.position.array.slice(),I=b.geometry.index.array,C=new Array(B.NX*B.NY*B.NZ);
  const cl=(k,o,N)=>Math.min(N-1,Math.max(0,Math.floor((k-o)/CC_H)));
  for(let t=0;t<I.length;t+=3){const a=I[t]*3,p=I[t+1]*3,q=I[t+2]*3;
    const mx=Math.min(A[a],A[p],A[q]),Mx=Math.max(A[a],A[p],A[q]),my=Math.min(A[a+1],A[p+1],A[q+1]),My=Math.max(A[a+1],A[p+1],A[q+1]),mz=Math.min(A[a+2],A[p+2],A[q+2]),Mz=Math.max(A[a+2],A[p+2],A[q+2]);
    if(Mx<B.x0||My<B.y0||Mz<B.z0||mx>B.x0+B.NX*CC_H||my>B.y0+B.NY*CC_H||mz>B.z0+B.NZ*CC_H)continue;
    for(let k=cl(mz,B.z0,B.NZ);k<=cl(Mz,B.z0,B.NZ);k++)for(let j=cl(my,B.y0,B.NY);j<=cl(My,B.y0,B.NY);j++)for(let i=cl(mx,B.x0,B.NX);i<=cl(Mx,B.x0,B.NX);i++){const c=(k*B.NY+j)*B.NX+i;(C[c]||(C[c]=[])).push(t);}}
  /* columnas para el signo: por cada eje, los triángulos (de todo el hueso) que cruzan cada columna de la caja */
  const O=[B.x0,B.y0,B.z0],N=[B.NX*2,B.NY*2,B.NZ*2],clk=(k,o,N)=>Math.min(N-1,Math.max(0,Math.floor((k-o)/CC_HK))),K=[0,1,2].map(ax=>{const p=(ax+1)%3,r=(ax+2)%3,L=new Array(N[p]*N[r]);for(let t=0;t<I.length;t+=3){const a=I[t]*3,b=I[t+1]*3,c=I[t+2]*3;
      const j0=clk(Math.min(A[a+p],A[b+p],A[c+p]),O[p],N[p]),j1=clk(Math.max(A[a+p],A[b+p],A[c+p]),O[p],N[p]),k0=clk(Math.min(A[a+r],A[b+r],A[c+r]),O[r],N[r]),k1=clk(Math.max(A[a+r],A[b+r],A[c+r]),O[r],N[r]);
      if(Math.max(A[a+p],A[b+p],A[c+p])<O[p]||Math.min(A[a+p],A[b+p],A[c+p])>O[p]+N[p]*CC_HK||Math.max(A[a+r],A[b+r],A[c+r])<O[r]||Math.min(A[a+r],A[b+r],A[c+r])>O[r]+N[r]*CC_HK)continue;
      for(let j=j0;j<=j1;j++)for(let k=k0;k<=k1;k++){const q=j*N[r]+k;(L[q]||(L[q]=[])).push(t);}}return L;});
  /* celdas lejos de la superficie (ni ellas ni sus 26 vecinas tienen triángulos): todo su interior está del mismo lado; su signo se guarda la primera vez */
  const far=new Uint8Array(B.NX*B.NY*B.NZ);for(let k=1;k<B.NZ-1;k++)for(let j=1;j<B.NY-1;j++)for(let i=1;i<B.NX-1;i++){let e=true;for(let c=-1;c<=1&&e;c++)for(let bb=-1;bb<=1&&e;bb++)for(let a=-1;a<=1;a++)if(C[((k+c)*B.NY+j+bb)*B.NX+i+a]){e=false;break;}if(e)far[(k*B.NY+j)*B.NX+i]=1;}
  const bb=[1e9,1e9,1e9,-1e9,-1e9,-1e9];for(let i=0;i<A.length;i+=3)for(let k=0;k<3;k++){if(A[i+k]<bb[k])bb[k]=A[i+k];if(A[i+k]>bb[k+3])bb[k+3]=A[i+k];}
  return u.ccH={g:b.geometry,B,A,I,C,K,O,N,far,bb,sg:new Int8Array(B.NX*B.NY*B.NZ).fill(-1)};}
/* dentro o fuera por paridad de cruces de tres rayos (+x, +y, +z), por mayoría: no depende del sentido de los triángulos */
function ccInside(H,x,y,z){const B=H.B,ci=Math.floor((x-B.x0)/CC_H),cj=Math.floor((y-B.y0)/CC_H),ck=Math.floor((z-B.z0)/CC_H);
  if(ci>0&&cj>0&&ck>0&&ci<B.NX-1&&cj<B.NY-1&&ck<B.NZ-1){const c=(ck*B.NY+cj)*B.NX+ci;if(H.far[c]){if(H.sg[c]<0)H.sg[c]=ccPar(H,B.x0+(ci+0.5)*CC_H,B.y0+(cj+0.5)*CC_H,B.z0+(ck+0.5)*CC_H)?1:0;return H.sg[c]===1;}}
  return ccPar(H,x,y,z);}
function ccPar(H,x,y,z){const A=H.A,I=H.I,P=[x+1.31e-6,y+2.17e-6,z+3.07e-6];let n=0;
  for(let ax=0;ax<3;ax++){const p=(ax+1)%3,r=(ax+2)%3,j=Math.floor((P[p]-H.O[p])/CC_HK),k=Math.floor((P[r]-H.O[r])/CC_HK);if(j<0||k<0||j>=H.N[p]||k>=H.N[r])continue;const L=H.K[ax][j*H.N[r]+k];if(!L)continue;let c=0;
    for(let q=0;q<L.length;q++){const t=L[q],a=I[t]*3,b=I[t+1]*3,d=I[t+2]*3,p0=A[a+p],r0=A[a+r],p1=A[b+p],r1=A[b+r],p2=A[d+p],r2=A[d+r],Dn=(r1-r2)*(p0-p2)+(p2-p1)*(r0-r2);if(Math.abs(Dn)<1e-14)continue;
      const u=((r1-r2)*(P[p]-p2)+(p2-p1)*(P[r]-r2))/Dn,v=((r2-r0)*(P[p]-p2)+(p0-p2)*(P[r]-r2))/Dn,w=1-u-v;if(u<0||v<0||w<0)continue;if(u*A[a+ax]+v*A[b+ax]+w*A[d+ax]>P[ax])c++;}
    if(c&1)n++;if(n>=2||n+2-ax<2)break;}
  return n>=2;}
/* punto más cercano del triángulo que empieza en I[t] (Ericson) en CCO; devuelve la distancia² */
function ccTri(A,I,t,x,y,z){const a=I[t]*3,b=I[t+1]*3,c=I[t+2]*3,ax=A[a],ay=A[a+1],az=A[a+2],abx=A[b]-ax,aby=A[b+1]-ay,abz=A[b+2]-az,acx=A[c]-ax,acy=A[c+1]-ay,acz=A[c+2]-az,px=x-ax,py=y-ay,pz=z-az,d1=abx*px+aby*py+abz*pz,d2=acx*px+acy*py+acz*pz;let v=0,w=0;
  if(!(d1<=0&&d2<=0)){const bx=px-abx,by=py-aby,bz=pz-abz,d3=abx*bx+aby*by+abz*bz,d4=acx*bx+acy*by+acz*bz;if(d3>=0&&d4<=d3)v=1;else{const vc=d1*d4-d3*d2;if(vc<=0&&d1>=0&&d3<=0)v=d1/(d1-d3||1e-30);else{const cx=px-acx,cy=py-acy,cz=pz-acz,d5=abx*cx+aby*cy+abz*cz,d6=acx*cx+acy*cy+acz*cz;if(d6>=0&&d5<=d6)w=1;else{const vb=d5*d2-d1*d6;if(vb<=0&&d2>=0&&d6<=0)w=d2/(d2-d6||1e-30);else{const va=d3*d6-d5*d4;if(va<=0&&d4-d3>=0&&d5-d6>=0){w=(d4-d3)/(d4-d3+d5-d6||1e-30);v=1-w;}else{const q=1/(va+vb+vc||1e-30);v=vb*q;w=vc*q;}}}}}}
  CCO[0]=ax+v*abx+w*acx;CCO[1]=ay+v*aby+w*acy;CCO[2]=az+v*abz+w*acz;const ex=x-CCO[0],ey=y-CCO[1],ez=z-CCO[2];return ex*ex+ey*ey+ez*ez;}
/* distancia al hueso en su marco de reposo (rm anillos de 2 mm; sin triángulos a menos de 2·rm mm, null); CCO: punto de la superficie */
function ccNear(H,x,y,z,rm=2){const B=H.B,i0=Math.floor((x-B.x0)/CC_H),j0=Math.floor((y-B.y0)/CC_H),k0=Math.floor((z-B.z0)/CC_H),A=H.A,I=H.I;let best=1e9,sx=0,sy=0,sz=0;
  /* anillos de celdas alrededor del punto: se para cuando lo hallado está más cerca que el anillo siguiente (hasta 4–6 mm) */
  for(let r=0;r<=rm;r++){for(let k=k0-r;k<=k0+r;k++){if(k<0||k>=B.NZ)continue;const ek=k===k0-r||k===k0+r;for(let j=j0-r;j<=j0+r;j++){if(j<0||j>=B.NY)continue;const ej=ek||j===j0-r||j===j0+r;for(let i=i0-r;i<=i0+r;i+=(ej||r===0)?1:2*r){if(i<0||i>=B.NX)continue;const L=H.C[(k*B.NY+j)*B.NX+i];if(!L)continue;
    for(let q=0;q<L.length;q++){const d=ccTri(A,I,L[q],x,y,z);if(d<best){best=d;sx=CCO[0];sy=CCO[1];sz=CCO[2];}}}}}
    if(best<=r*r*CC_H*CC_H)break;}
  if(best>=1e9)return null;CCN.d=Math.sqrt(best);CCO[0]=sx;CCO[1]=sy;CCO[2]=sz;return CCN;}
function ccRestD(m,H){const u=m.userData;if(u.ccD&&u.ccD.g===m.geometry&&u.ccD.H.every((h,k)=>h===H[k]))return u.ccD.D;const R=u.rest,n=R.length/3,nb=H.length,D=new Float32Array(n*nb);
  for(let i=0;i<n;i++)for(let b=0;b<nb;b++){const r=ccNear(H[b],R[i*3],R[i*3+1],R[i*3+2],4);D[i*nb+b]=r?(ccInside(H[b],R[i*3],R[i*3+1],R[i*3+2])?0:r.d):0.008;/* en reposo se busca hasta 8 mm: cuanto más lejos, menos posturas lo miran */}u.ccD={g:m.geometry,H,D};return D;}
function ccPushAll(Q,R,ids,BB,H,D,A){const nb=BB.length;let mv=false;for(let k=0;k<ids.length;k++){const i=ids[k],o=i*3;if(A&&A[o]===0&&A[o+1]===0&&A[o+2]===0)continue;/* en las pasadas siguientes solo lo que se ha movido */for(let b=0;b<nb;b++){const M=BB[b].M,px=Q[o]-M[3],py=Q[o+1]-M[7],pz=Q[o+2]-M[11],x=M[0]*px+M[4]*py+M[8]*pz,y=M[1]*px+M[5]*py+M[9]*pz,z=M[2]*px+M[6]*py+M[10]*pz;
    const dx=x-R[o],dy=y-R[o+1],dz=z-R[o+2],dr=D[i*nb+b];const bb=H[b].bb;if(dx*dx+dy*dy+dz*dz<=dr*dr||x<bb[0]||y<bb[1]||z<bb[2]||x>bb[3]||y>bb[4]||z>bb[5]/* fuera de la caja del hueso */||!ccInside(H[b],x,y,z))continue;const r=ccNear(H[b],x,y,z);if(!r)continue;
    const l=r.d||1e-9,f=(l+CC_GAP)/l,ex=(CCO[0]-x)*f,ey=(CCO[1]-y)*f,ez=(CCO[2]-z)*f;Q[o]+=M[0]*ex+M[1]*ey+M[2]*ez;Q[o+1]+=M[4]*ex+M[5]*ey+M[6]*ez;Q[o+2]+=M[8]*ex+M[9]*ey+M[10]*ez;mv=true;}}return mv;}
/* preparación del contacto en reposo, por partes y en segundo plano (desde gxWarm): celdas de cada hueso y distancias de reposo de cada pieza.
   Sin ella, la primera postura de la columna cervical alta tardaba unos 45 ms más (medido sin frenar la CPU) */
let CCW='';
function ccWarm(){if(CCW===BODY||CCW==='…')return;const B=CC_BONES.map(ccBoneM);if(!B.every(Boolean))return;const P=meshes.filter(m=>{const u=m.userData;return u.c&&BS(u.sys)==='articular'&&m.geometry.index&&CC_LIG.some(F=>F[0].test(u.c.en));});if(!P.length)return;
  const T=[...B.map(b=>()=>ccHash(b)),...P.map(m=>()=>{const u=m.userData;if(!u.rest){u.rest=m.geometry.attributes.position.array.slice();u.restN=m.geometry.attributes.normal.array.slice();}frxTopo(m);ccRestD(m,B.map(ccHash));})],bd=BODY;CCW='…';
  const step=()=>{if(bd!==BODY){CCW='';return;}const f=T.shift();if(!f){CCW=bd;return;}try{f();}catch(e){}setTimeout(step,0);};setTimeout(step,0);}
function ccPush(m,BB){const u=m.userData;if(!m.geometry.index||!u.rest)return;const H=BB.map(x=>ccHash(x.b)),D=ccRestD(m,H),tp=frxTopo(m),ids=tp.ids,P=m.geometry.attributes.position.array,R=u.rest,n=R.length/3;if(!u.ccQ||u.ccQ.length!==n*3)u.ccQ=[new Float64Array(n*3),new Float64Array(n*3),new Float64Array(n*3)];/* memoria de trabajo de la pieza: sin reservar en cada postura */
  const [Q,A,T]=u.ccQ;Q.set(P);if(!ccPushAll(Q,R,ids,BB,H,D))return;A.fill(0);
  for(let r=0;r<2;r++){if(r)ccPushAll(Q,R,ids,BB,H,D,A);for(let k=0;k<ids.length;k++){const o=ids[k]*3;A[o]=Q[o]-P[o];A[o+1]=Q[o+1]-P[o+1];A[o+2]=Q[o+2]-P[o+2];}
    for(let it=0;it<2;it++){for(let k=0;k<ids.length;k++){const o=ids[k]*3,l=tp.NB[k];let x=0,y=0,z=0;for(let j=0;j<l.length;j++){const b=l[j]*3;x+=A[b];y+=A[b+1];z+=A[b+2];}const f=0.6/(l.length||1);T[o]=0.4*A[o]+f*x;T[o+1]=0.4*A[o+1]+f*y;T[o+2]=0.4*A[o+2]+f*z;}
      for(let k=0;k<ids.length;k++){const o=ids[k]*3,a2=A[o]*A[o]+A[o+1]*A[o+1]+A[o+2]*A[o+2],t2=T[o]*T[o]+T[o+1]*T[o+1]+T[o+2]*T[o+2];if(t2>=a2){A[o]=T[o];A[o+1]=T[o+1];A[o+2]=T[o+2];}}}
    for(let k=0;k<ids.length;k++){const o=ids[k]*3;Q[o]=P[o]+A[o];Q[o+1]=P[o+1]+A[o+1];Q[o+2]=P[o+2]+A[o+2];}}
  ccPushAll(Q,R,ids,BB,H,D,A);
  for(let i=0;i<n;i++){const o=tp.rep[i]*3;P[i*3]=Q[o];P[i*3+1]=Q[o+1];P[i*3+2]=Q[o+2];}}
/* pronación y supinación: el giro se reparte a lo largo del antebrazo. El tejido pegado al radio sigue al radio, el pegado al cúbito
   se queda con él y el superficial gira de forma progresiva, de 0 en el codo a 1 en la muñeca (con el peso por cercanía, todo lo que
   pasaba junto a la cabeza del radio giraba 170° de golpe). El bíceps conserva su reparto: se inserta en la tuberosidad del radio */
function foreW(m,jn){const J=/^fore_([RL])$/.exec(jn),u=m.userData;if(!J||!SKIN||!u.c||/^(oseo|articular)$/.test(BS(u.sys))||/biceps brachii/.test(u.c.en))return undefined;
  const S=J[1],E=weightsFor(m,'elbow_'+S),FR=bsdf('Radius',S),FU=bsdf('Ulna',S);if(!FR||!FU)return undefined;if(!E)return null;
  const K=JOINTS[jn],R=u.rest||m.geometry.attributes.position.array,n=R.length/3,W=new Float32Array(n),ss=v=>v<0?0:v>1?1:v*v*(3-2*v),iw=(d,k)=>{d=Math.max(0.001,d===null?0.035:d);return k/(d*d);};let any=false;
  /* los que nacen en el radio lo siguen desde su origen */const G=/^(Flexor pollicis longus|Radial head of flexor digitorum superficialis|Abductor pollicis longus|Extensor pollicis brevis)$/.test(u.c.en)?[0.06,0.16]:[0.25,0.55];
  for(let i=0;i<n;i++){const e=E[i];if(e<0.002)continue;const x=R[i*3],y=R[i*3+1],z=R[i*3+2],t=((x-K.pivot.x)*-K.long.x+(y-K.pivot.y)*-K.long.y+(z-K.pivot.z)*-K.long.z)/0.2255;let w;
    if(t<=0.02)w=0;else if(t>=1)w=1;else{const a=iw(bsdfAt(FR,x,y,z),ss((t-G[0])/G[1])),b=iw(bsdfAt(FU,x,y,z),1-ss((t-0.85)/0.15)),c=1/(0.004*0.004),/* la masa flexora queda lejos del eje, por el lado cubital: empieza a girar más abajo; si no, se balancea y cuelga bajo el antebrazo */t0=0.02+0.5*ss(((x-K.pivot.x+K.long.x*t*0.2255)*(S==='R'?1:-1)-0.008)/0.04);w=(a+c*ss((t-t0)/(0.92-t0)))/(a+b+c);}
    W[i]=w*e;if(W[i]>0.002)any=true;}
  if(any&&u.c.en==='Abductor pollicis longus')frxSmooth(m,W,0.01);
  return any?W:null;}
/* ───── Aparato extensor de la rodilla ─────
   PAT_K: [flexión, giro φ de la rótula alrededor del centro condíleo, acercamiento radial (mm), inclinación β]. Ajustado a las mallas
   (los dos lados dan lo mismo): la rótula conserva su separación de la tróclea (~2,8 mm) y el tendón rotuliano, su longitud (100–103 %).
   Con la rótula girando solo el 65 % de la flexión, se despegaba más de 12 mm y el tendón se alargaba al 190 % a 90°.
   Las mallas del cuádriceps llegan hasta la tuberosidad: lo que cubre la rótula va pegado a ella, el tendón rotuliano va recto del
   vértice a la tibia y, por encima, el músculo se desliza hacia abajo por el muslo y se enrolla en la tróclea como una correa. */
const PAT_K=[[0,0,0,0],[15,15.1,-1.3,-3.9],[30,31,-3.8,-8.7],[45,47.2,-6,-13.7],[60,64.2,-9,-19.7],[75,81.1,-11.1,-25.1],[90,97,-12.1,-29.8],[105,112,-12,-32.8],[120,126.5,-11.1,-35.8],[135,141,-10,-37.7],[150,156,-8.4,-40.8]];
function patRow(v,col){/* interpola la tabla por la columna «col» (0: flexión, 1: φ) */if(v<=0)return col?[v,v,0,0]:[v,v,0,0];const K=PAT_K;for(let i=1;i<K.length;i++)if(v<=K[i][col]||i===K.length-1){const a=K[i-1],b=K[i],f=(v-a[col])/(b[col]-a[col]);return [a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f,a[2]+(b[2]-a[2])*f,a[3]+(b[3]-a[3])*f];}}
const KX_RE=/^(Rectus femoris|Vastus (lateralis|medialis|intermedius)) muscle$/,KX_P=/^(Patella|Infrapatellar fat pad|Meniscopatellar ligament|Medial patellofemoral ligament|(Lateral|Medial) patellar retinaculum|Articular capsule of knee joint)$/,
  /* van de la rótula al epicóndilo del fémur (el haz transversal de los retináculos incluido): ninguno llega a la tibia */KX_FP=/^(Medial patellofemoral ligament|(Lateral|Medial) patellar retinaculum)$/;
const KX_C=[-0.0127,0.042],KX_Y=[0.008,-0.032,-0.06];/* centro de la rótula, y alturas de su base, su vértice y la tuberosidad respecto al pivote */
/* perfil sagital del muslo por encima de la rótula (mm): altura, cara anterior del fémur, superficie del tendón del cuádriceps */
const KX_PR=[[8,33,46],[24,32,50],[36,32,54],[48,29,57],[60,27,61],[84,26,67],[120,26,74],[156,27,79],[240,27,79]];
const KXP=[0,0];function kxPr(y){const v=y*1000,K=KX_PR;let a=K[0],b=a,f=0;if(v>a[0]){a=b=K[K.length-1];for(let i=1;i<K.length;i++)if(v<=K[i][0]){a=K[i-1];b=K[i];f=(v-a[0])/(b[0]-a[0]);break;}}KXP[0]=(a[1]+(b[1]-a[1])*f)/1000;KXP[1]=(a[2]+(b[2]-a[2])*f)/1000;}
/* anchura lateral del cuádriceps (mm desde el centro de la rótula) según la altura: al deslizarse hacia abajo el vasto lateral se
   estrecha con el muslo; si conservaba la anchura de donde venía, atravesaba el tracto iliotibial (hasta 17 mm) */
const KX_LX=[[8,30],[24,36],[36,40],[48,43],[60,47],[84,55],[120,64],[156,68],[240,70]];
function kxLx(y){const v=y*1000,K=KX_LX;if(v<=K[0][0])return K[0][1]/1000;for(let i=1;i<K.length;i++)if(v<=K[i][0])return (K[i-1][1]+(K[i][1]-K[i-1][1])*(v-K[i-1][0])/(K[i][0]-K[i-1][0]))/1000;return K[K.length-1][1]/1000;}
/* cara interna del tracto iliotibial en reposo: distancia lateral mínima en una rejilla (altura, anteroposterior) de 2 mm, desde el pivote */
const ITB_G={};
function itbGrid(S){const sd=S==='R'?'derecho':'izquierdo',m=meshes.find(x=>x.userData.c&&x.userData.c.en==='Iliotibial tract'&&x.userData.c.side===sd&&sexOk(x.userData.sys));if(!m||!m.geometry.index)return null;
  const g=ITB_G[S];if(g&&g.g===m.geometry)return g;const R=m.userData.rest||m.geometry.attributes.position.array,I=m.geometry.index.array,p=JOINTS['knee_'+S].pivot,f=S==='R'?-1:1,h=0.002,NY=155,NZ=70,y0=-0.01,z0=-0.06,L=new Float32Array(NY*NZ).fill(9);
  const v=k=>[(R[k*3+1]-p.y-y0)/h,(R[k*3+2]-p.z-z0)/h,(R[k*3]-p.x)*f];
  for(let t=0;t<I.length;t+=3){const a=v(I[t]),b=v(I[t+1]),c=v(I[t+2]),D=(b[1]-c[1])*(a[0]-c[0])+(c[0]-b[0])*(a[1]-c[1]);if(Math.abs(D)<1e-9)continue;
    for(let i=Math.max(0,Math.ceil(Math.min(a[0],b[0],c[0])));i<=Math.min(NY-1,Math.max(a[0],b[0],c[0]));i++)for(let j=Math.max(0,Math.ceil(Math.min(a[1],b[1],c[1])));j<=Math.min(NZ-1,Math.max(a[1],b[1],c[1]));j++){
      const u=((b[1]-c[1])*(i-c[0])+(c[0]-b[0])*(j-c[1]))/D,w=((c[1]-a[1])*(i-c[0])+(a[0]-c[0])*(j-c[1]))/D,q=1-u-w;if(u<0||w<0||q<0)continue;const x=u*a[2]+w*b[2]+q*c[2],k=i*NZ+j;if(x<L[k])L[k]=x;}}
  return ITB_G[S]={g:m.geometry,h,NY,NZ,y0,z0,L};}
function itbAt(G,y,z){const a=(y-G.y0)/G.h,b=(z-G.z0)/G.h,i=Math.floor(a),j=Math.floor(b);if(i<0||j<0||i>=G.NY-1||j>=G.NZ-1)return 9;const k=i*G.NZ+j,L=G.L,u=a-i,v=b-j;if(L[k]>1||L[k+1]>1||L[k+G.NZ]>1||L[k+G.NZ+1]>1)return Math.min(L[k],L[k+1],L[k+G.NZ],L[k+G.NZ+1]);
  return (L[k]*(1-v)+L[k+1]*v)*(1-u)+(L[k+G.NZ]*(1-v)+L[k+G.NZ+1]*v)*u;}
/* movimiento de la rótula en el plano sagital para un giro φ, un acercamiento d y una inclinación b */
function patT(phi,d,b){const A=D(phi+b),f=D(phi),g=D(b),cf=Math.cos(f),sf=Math.sin(f),[cy,cz]=KX_C,ky=cy-(cy*Math.cos(g)-cz*Math.sin(g)),kz=cz-(cy*Math.sin(g)+cz*Math.cos(g)),l=Math.hypot(cy,cz),e=d/1000/l;
  const ey=ky+cy*e,ez=kz+cz*e;return {A,c:Math.cos(A),s:Math.sin(A),ty:ey*cf-ez*sf,tz:ey*sf+ez*cf};}
/* al girar la tibia sobre su eje, la tuberosidad se desplaza y el tendón arrastra la rótula en parte (fracción KX_RX, ajustada para que no choquen) */
const KX_RX=0.4;
function kxDx(o){const v=_kx.set(0,-0.056,0.037).applyAxisAngle(o.ax,o.ang);return v.x*KX_RX;}
function kxInit(m,o){const u=m.userData,c=u.c,S=c&&/^knee_(R|L)$/.exec(o.jn);if(!S||c.side!==(S[1]==='R'?'derecho':'izquierdo'))return null;const ins=u.sys==='insercion',pat=ins||KX_P.test(c.en);if(!pat&&!KX_RE.test(c.en))return null;
  let th=2*Math.atan2(o.ax.x*Math.sin(o.ang/2),Math.cos(o.ang/2));if(th>Math.PI)th-=2*Math.PI;th*=180/Math.PI;
  const K={p:o.p,row:patRow(th,0),th,fl:S[1]==='R'?1:-1,mode:ins||c.en==='Patella'?1:c.en==='Articular capsule of knee joint'?3:KX_FP.test(c.en)?4:pat?2:0,o};K.md=/^Lateral/.test(c.en)?-K.fl:K.fl;K.T=patT(K.row[1],K.row[2],K.row[3]);K.dx=kxDx(o);
  if(K.mode===4&&K.dx){const F=K.F4=bsdf('Femur',S[1]);if(F){if(!u.kx4||u.kx4G!==m.geometry){const R=u.rest,n=R.length/3;u.kx4G=m.geometry;u.kx4=new Float32Array(n);for(let i=0;i<n;i++){const d=bsdfAt(F,R[i*3],R[i*3+1],R[i*3+2]);u.kx4[i]=d===null?0.002:Math.min(d,0.002);}}K.b4=u.kx4;}}
  const r=K.row;K.Dl=Math.max(0,D(r[1])*(Math.hypot(KX_Y[0],0.046)+r[2]/1000*0.7));K.L=/^Rectus/.test(c.en)?0.36:0.2;K.G=K.mode||th<=0?null:itbGrid(S[1]);
  if((K.mode===2||K.mode===4)&&(!u.kxT||u.kxG!==m.geometry)){const sd=c.side,f=re=>{const L=meshes.filter(b=>b.userData.c&&BS(b.userData.sys)==='oseo'&&sexOk(b.userData.sys)&&re.test(b.userData.c.en)&&b.userData.c.side===sd);return L.length?boneHash(L):null;},a=f(/^Patella$/),b=f(K.mode===4?/^Femur$/:/^Tibia$/),R=u.rest;if(!a||!b)return null;
    u.kxG=m.geometry;u.kxT=new Float32Array(R.length/3);for(let i=0;i<u.kxT.length;i++){const p=[R[i*3],R[i*3+1],R[i*3+2]],x=a(p),y=b(p);u.kxT[i]=x/(x+y+1e-7);}
    if(K.mode===4){/* va pegado al fémur en todo su recorrido: la fracción se mide a lo largo del ligamento, de la rótula (0) al fémur (1) */const T=axisT(R,u.kxT.length);let s=0;for(let i=0;i<T.length;i++)s+=(T[i]-0.5)*(u.kxT[i]-0.5);u.kxT=T.map(v=>s<0?1-v:v);const c=[0,0,0,0,0,0];u.kxT.forEach((v,i)=>{const k=v>0.92?0:v<0.08?3:-1;if(k>=0){c[k]+=R[i*3+1]-o.p.y;c[k+1]+=R[i*3+2]-o.p.z;c[k+2]++;}});u.kxM=[c[0]/c[2],c[1]/c[2],c[3]/c[5],c[4]/c[5]];}}
  K.t=u.kxT;if(K.mode===4){const [a,b,c,d]=u.kxM;kxPt(K.T,K,c,d);const y=KXO[1]-K.p.y-a,z=KXO[2]-K.p.z-b;K.M=[a,b,Math.atan2(z,y)-Math.atan2(d-b,c-a),Math.hypot(y,z)/Math.hypot(c-a,d-b)];K.wr=pflWrap(K,u,bsdf('Femur',S[1]));K.v=u.kxV;}
  if(!K.mode){const F=bsdf('Femur',S[1]);K.F=F;if(F&&(!u.kxB||u.kxBG!==m.geometry)){const R=u.rest,n=R.length/3;u.kxBG=m.geometry;u.kxB=new Float32Array(n);for(let i=0;i<n;i++){const d=bsdfAt(F,R[i*3],R[i*3+1],R[i*3+2]);u.kxB[i]=d===null?0.002:Math.min(d,0.002);}}K.B=u.kxB;}
  return K;}
const KXO=new Float64Array(4);
function kxPt(T,K,y,z){KXO[1]=K.p.y+y*T.c-z*T.s+T.ty;KXO[2]=K.p.z+y*T.s+z*T.c+T.tz;KXO[3]=T.A;}
/* punto (x,y,z) del marco del fémur → KXO=[x,y,z,giro de la normal]. Devuelve falso si la pieza debe seguir el reparto habitual */
function kxTib(K,t,x,y0,z0){/* mezcla recta entre la rótula y la tibia */const o=K.o,px=KXO[0],py=KXO[1],pz=KXO[2],v=_kx.set(x,y0,z0).sub(o.p).applyAxisAngle(o.ax,o.ang).add(o.p);if(o.tr)v.add(o.tr);KXO[0]=px+(v.x-px)*t;KXO[1]=py+(v.y-py)*t;KXO[2]=pz+(v.z-pz)*t;KXO[3]+=(D(K.th)-KXO[3])*t;}
const kxSS=v=>v<0?0:v>1?1:v*v*(3-2*v);
/* ligamento femoropatelar medial: gira entero sobre su inserción femoral (casi en el eje condíleo) siguiendo a la rótula y, junto a
   ella, se mueve con el hueso. Como el cóndilo es más ancho que en reposo, una rejilla de control (a lo largo t, a lo ancho v) mide
   cuánto hay que separarlo del fémur para rodearlo, hacia medial cerca del fémur y hacia fuera cerca de la rótula */
function pflMap(K,t,x,y,z,h){const [a,b,A,q]=K.M,c=Math.cos(A)*q,s=Math.sin(A)*q,u=y-a,v=z-b,e=1-kxSS(t/0.3);kxPt(K.T,K,y,z);let Y=KXO[1]-K.p.y,Z=KXO[2]-K.p.z;Y+=(a+u*c-v*s-Y)*(1-e);Z+=(b+u*s+v*c-Z)*(1-e);KXO[3]+=(A-KXO[3])*(1-e);
  const w=kxSS(t/0.8),r=Math.hypot(Y,Z)||1,nx=K.md*(0.25+0.75*w),ny=(1-w)*Y/r,nz=(1-w)*Z/r,l=h/Math.hypot(nx,ny,nz);KXO[0]=x+nx*l;KXO[1]=K.p.y+Y+ny*l;KXO[2]=K.p.z+Z+nz*l;}
function pflWrap(K,u,F){if(!F||K.th<=0)return null;const R=u.rest,n=R.length/3,NT=13,NV=3,v=u.kxV||(u.kxV=new Float32Array(n));
  if(u.kxVG!==u.kxT){u.kxVG=u.kxT;const [a,b,c,d]=u.kxM,l=Math.hypot(c-a,d-b);let m=0;for(let i=0;i<n;i++){v[i]=((R[i*3+1]-K.p.y-a)*(d-b)-(R[i*3+2]-K.p.z-b)*(c-a))/l;m=Math.max(m,Math.abs(v[i]));}for(let i=0;i<n;i++)v[i]=(v[i]/m+1)/2;
    u.kxC=[];for(let k=0;k<NT;k++)for(let j=0;j<NV;j++){let s=0,x=0,y=0,z=0;for(let i=0;i<n;i++){const g=Math.exp(-(((u.kxT[i]-k/(NT-1))*14)**2)-((v[i]-j/(NV-1))*2.5)**2);s+=g;x+=g*R[i*3];y+=g*R[i*3+1];z+=g*R[i*3+2];}u.kxC.push([x/s,y/s-K.p.y,z/s-K.p.z]);}}
  const H=new Float64Array(NT*NV);for(let k=1;k<NT-1;k++)for(let j=0;j<NV;j++){const C=u.kxC[k*NV+j];let h=0;for(;h<0.022;h+=0.0004){pflMap(K,k/(NT-1),C[0],C[1],C[2],h);const d=bsdfAt(F,KXO[0],KXO[1],KXO[2]);if(d===null||d>=0.0012)break;}H[k*NV+j]=h;}
  let S=H.slice();for(let it=0;it<10;it++){const Q=S.slice();for(let k=1;k<NT-1;k++)for(let j=0;j<NV;j++){const q=k*NV+j,l=S[q-(j?1:0)],r=S[q+(j<NV-1?1:0)];S[q]=Math.max(H[q],0.4*Q[q]+0.2*(Q[q-NV]+Q[q+NV])+0.1*(l+r));}}
  return (t,w)=>{const a=Math.min(NT-1.001,Math.max(0,t*(NT-1))),b=Math.min(NV-1.001,Math.max(0,w*(NV-1))),k=a|0,j=b|0,f=a-k,g=b-j,q=k*NV+j;return (S[q]*(1-g)+S[q+1]*g)*(1-f)+(S[q+NV]*(1-g)+S[q+NV+1]*g)*f;};}
function kxMap(K,i,x,y0,z0){const r=kxMap0(K,i,x,y0,z0);if(r&&K.dx){const y=y0-K.p.y,e=K.mode===1?1:K.mode===2||K.mode===4?1-K.t[i]:y>KX_Y[0]?1-kxSS((y-KX_Y[0])/0.1):y<KX_Y[1]?Math.max(0,1-(KX_Y[1]-y)/(KX_Y[1]-KX_Y[2])):1;KXO[0]+=K.dx*e;if(K.mode===4&&K.b4)sdfPush(K.F4,K.b4[i],0.008);/* al acompañar a la rótula no entra en el fémur */}return r;}
function kxMap0(K,i,x,y0,z0){const y=y0-K.p.y,z=z0-K.p.z;KXO[0]=x;if(K.mode===1){kxPt(K.T,K,y,z);return 1;}
  if(K.mode===2){kxPt(K.T,K,y,z);kxTib(K,K.t[i],x,y0,z0);return 1;}
  if(K.mode===4){pflMap(K,K.t[i],x,y,z,K.wr?K.wr(K.t[i],K.v[i]):0);return 1;}
  const s=Math.max(0,y-KX_Y[0]),ss=kxSS;if(s>=K.L){KXO[1]=y0;KXO[2]=z0;KXO[3]=0;return 2;}kxPr(y);const zb=KXP[0],zr=KXP[1];
  let a=ss((z-zb+0.03)/0.025)*(1-ss((Math.abs(x-K.p.x+0.01*K.fl)-0.04-0.4*s)/0.03));
  if(K.mode===3){const e=ss((z-0.012)/0.018)*ss((y-KX_Y[2])/(KX_Y[1]-KX_Y[2]));if(e<=0)return 0;kxPt(K.T,K,y,z);return e;}
  if(a<=0||!K.row[1]){if(K.row[1]>=0||y>0){KXO[1]=y0;KXO[2]=z0;KXO[3]=0;if(y<KX_Y[1])kxTib(K,Math.min(1,(KX_Y[1]-y)/(KX_Y[1]-KX_Y[2])),x,y0,z0);return 1;}}
  if(K.row[1]<0){/* hiperextensión: la rótula apenas cambia */kxPt(K.T,K,y,z);const f=1-ss(s/0.06);KXO[1]=y0+(KXO[1]-y0)*f;KXO[2]=z0+(KXO[2]-z0)*f;KXO[3]*=f;if(y<KX_Y[1])kxTib(K,Math.min(1,(KX_Y[1]-y)/(KX_Y[1]-KX_Y[2])),x,y0,z0);return 1;}
  if(s<=0){if(a>0.999)kxPt(K.T,K,y,z);else{const w=patRow(K.row[1]*a,1);kxPt(patT(w[1],w[2],K.row[3]*a),K,y,z);}if(y<KX_Y[1])kxTib(K,Math.min(1,(KX_Y[1]-y)/(KX_Y[1]-KX_Y[2])),x,y0,z0);return 1;}
  const Dl=K.Dl*a,cc=s*(1+Dl/K.L),y2=cc<Dl?KX_Y[0]:KX_Y[0]+cc-Dl;kxPr(y2);const zb2=KXP[0],zr2=KXP[1];/* la capa conserva su posición relativa entre el fémur y la superficie */
  const z2=z>zb?zb2+(z-zb)*(zr2-zb2)/(zr-zb):zb2+(z-zb);
  /* en el lado externo: se estrecha con el muslo y queda siempre por dentro del tracto iliotibial (con la holgura que tenía, hasta 1 mm) */
  const lc=0.01,l=(x-K.p.x)*-K.fl-lc;if(l>0.015){const w1=kxLx(y),w2=kxLx(y2);let l2=w2<w1?0.015+(l-0.015)*(w2-0.015)/(w1-0.015):l;
    if(K.G){const lim=itbAt(K.G,y2,z2);if(lim<1){const c=Math.max(0,Math.min(0.001,itbAt(K.G,y,z)-l-lc)),e=lim-c-lc;if(l2>e&&e>0.005)l2=e;}}KXO[0]=K.p.x-K.fl*(l2+lc);}
  if(cc>=Dl){KXO[1]=K.p.y+y2;KXO[2]=K.p.z+z2;KXO[3]=0;return 1;}
  const q=1-cc/Dl,w=patRow(K.row[1]*a*q,1);kxPt(patT(w[1],w[2],K.row[3]*a*q),K,y2,z2);return 1;}
const _kx=new V3();
/* saca del hueso (campo F, en su marco de reposo) el punto de KXO que haya entrado más de lo que estaba en reposo (b); como mucho «cap» metros */
function sdfPush(F,b,cap){for(let k=0;k<2;k++){const x=KXO[0],y=KXO[1],z=KXO[2],d=bsdfAt(F,x,y,z);if(d===null||d>=b)return;const e=F.h*0.5,g=(a,c)=>(a??d)-(c??d),gx=g(bsdfAt(F,x+e,y,z),bsdfAt(F,x-e,y,z)),gy=g(bsdfAt(F,x,y+e,z),bsdfAt(F,x,y-e,z)),gz=g(bsdfAt(F,x,y,z+e),bsdfAt(F,x,y,z-e)),l=Math.hypot(gx,gy,gz);if(l<1e-9)return;const q=Math.min(b-d,cap)/l;KXO[0]+=gx*q;KXO[1]+=gy*q;KXO[2]+=gz*q;}}
function kxPush(K,i){if(K.F)sdfPush(K.F,K.B[i],1);}
/* al pronar y supinar el radio barre el antebrazo: tras ese giro el punto está en el marco de reposo del cúbito y, deshaciendo el
   giro, en el del radio; si ha entrado en alguno de los dos huesos se saca por su superficie */
function forePrep(m,opsM){const u=m.userData,S=u.c&&(u.c.side==='derecho'?'R':u.c.side==='izquierdo'?'L':'');if(!S||BS(u.sys)!=='muscular')return null;const k=opsM.findIndex(o=>o.jn==='fore_'+S);if(k<0)return null;const E=weightsFor(m,'elbow_'+S);if(!E)return null;
  const FR=bsdf('Radius',S),FU=bsdf('Ulna',S);if(!FR||!FU)return null;
  if(!u.fpB||u.fpG!==m.geometry){const R=u.rest,n=R.length/3,f=F=>{const a=new Float32Array(n);for(let i=0;i<n;i++){const d=bsdfAt(F,R[i*3],R[i*3+1],R[i*3+2]);a[i]=d===null?0.0015:Math.min(d,0.0015);}return a;};u.fpG=m.geometry;u.fpB=[f(FR),f(FU)];}
  const o=opsM[k],c=Math.cos(o.ang),s=Math.sin(o.ang),{x:a,y:b,z:d}=o.ax,q=1-c;/* matriz del giro: su traspuesta lo deshace */
  return {k:k+1,o,FR,FU,E,B:u.fpB,M:[a*a*q+c,a*b*q-d*s,a*d*q+b*s,b*a*q+d*s,b*b*q+c,b*d*q-a*s,d*a*q-b*s,d*b*q+a*s,d*d*q+c]};}
function forePush(K,i,x,y,z){KXO[0]=x;KXO[1]=y;KXO[2]=z;if(K.E[i]<0.002)return;sdfPush(K.FU,K.B[1][i],0.008);
  const M=K.M,p=K.o.p,dx=KXO[0]-p.x,dy=KXO[1]-p.y,dz=KXO[2]-p.z,rx=M[0]*dx+M[3]*dy+M[6]*dz+p.x,ry=M[1]*dx+M[4]*dy+M[7]*dz+p.y,rz=M[2]*dx+M[5]*dy+M[8]*dz+p.z,d=bsdfAt(K.FR,rx,ry,rz);if(d===null||d>=K.B[0][i])return;
  KXO[0]=rx;KXO[1]=ry;KXO[2]=rz;sdfPush(K.FR,K.B[0][i],0.008);const ex=KXO[0]-p.x,ey=KXO[1]-p.y,ez=KXO[2]-p.z;KXO[0]=M[0]*ex+M[1]*ey+M[2]*ez+p.x;KXO[1]=M[3]*ex+M[4]*ey+M[5]*ez+p.y;KXO[2]=M[6]*ex+M[7]*ey+M[8]*ez+p.z;}
/* ───── Músculos cortos entre los dos huesos del antebrazo ─────
   Pronador redondo: girado por fracciones alrededor de un eje lejano atravesaba el cúbito y el empuje punto a punto lo rasgaba. Aquí su
   línea central va recta del origen a la inserción y solo gira la sección (no se aplasta). Supinador y abductor largo del pulgar: el peso
   se suaviza sobre la propia malla. En todos, la tensión se reparte entre vecinos a la vez que se sacan del hueso. */
const FRX=/^((Superficial|Deep) head of pronator teres|Supinator|Abductor pollicis longus)$/,FRX_C=/pronator teres$/;
/* malla soldada (los vértices repetidos en las costuras se mueven juntos): representante, vecinos y longitudes de reposo */
function frxTopo(m){const u=m.userData;if(u.frx&&u.frx.g===m.geometry)return u.frx;const R=u.rest||m.geometry.attributes.position.array,n=R.length/3,I=m.geometry.index.array,rep=new Int32Array(n),ids=[],ix=new Int32Array(n);
  let hn=16;while(hn<n*2)hn*=2;const H=new Int32Array(hn).fill(-1),Q=new Int32Array(n*3);for(let i=0;i<n*3;i++)Q[i]=Math.round(R[i]*2e5);
  for(let i=0;i<n;i++){const x=Q[i*3],y=Q[i*3+1],z=Q[i*3+2];let k=(Math.imul(x,73856093)^Math.imul(y,19349663)^Math.imul(z,83492791))&(hn-1),q;while((q=H[k])>=0&&(Q[q*3]!==x||Q[q*3+1]!==y||Q[q*3+2]!==z))k=(k+1)&(hn-1);if(q<0){H[k]=q=i;ix[i]=ids.length;ids.push(i);}rep[i]=q;}
  const nb=ids.map(()=>[]),add=(a,b)=>{const l=nb[ix[a]];if(!l.includes(b))l.push(b);};for(let t=0;t<I.length;t+=3){const a=rep[I[t]],b=rep[I[t+1]],c=rep[I[t+2]];if(a!==b){add(a,b);add(b,a);}if(b!==c){add(b,c);add(c,b);}if(c!==a){add(c,a);add(a,c);}}
  let se=0,ne=0;const NB=nb.map(l=>l.slice()),fx=FRX.test(u.c.en),L0=fx?[]:null;/* memoria: una matriz tipada por punto ocupaba 76 MB; las longitudes solo las usa foreRelax */
  ids.forEach((i,k)=>{const l=NB[k],v=fx?new Float32Array(l.length):null;for(let q=0;q<l.length;q++){const j=l[q],d=Math.hypot(R[i*3]-R[j*3],R[i*3+1]-R[j*3+1],R[i*3+2]-R[j*3+2]);se+=d;ne++;if(v)v[q]=Math.max(d,1e-5);}if(v)L0.push(v);});
  const T={g:m.geometry,rep,ids,NB,L0,e:se/Math.max(1,ne)};
  if(FRX_C.test(u.c.en)){const S=u.c.side==='derecho'?'R':'L',t=axisT(R,n),F=bsdf('Radius',S);let a0=0,n0=0,a1=0,n1=0;for(let i=0;i<n;i++){const d=F&&bsdfAt(F,R[i*3],R[i*3+1],R[i*3+2]);const v=d===null||!F?0.04:d;if(t[i]<0.12){a0+=v;n0++;}else if(t[i]>0.88){a1+=v;n1++;}}
    if(a0/(n0||1)<a1/(n1||1))for(let i=0;i<n;i++)t[i]=1-t[i];/* 0 = origen, 1 = inserción en el radio */
    const N=16,C=new Float64Array((N+1)*4);for(let i=0;i<n;i++){const k=Math.round(t[i]*N)*4;C[k]+=R[i*3];C[k+1]+=R[i*3+1];C[k+2]+=R[i*3+2];C[k+3]++;}
    for(let k=0;k<=N;k++)if(C[k*4+3])for(let q=0;q<3;q++)C[k*4+q]/=C[k*4+3];else for(let q=0;q<3;q++)C[k*4+q]=C[Math.max(0,k-1)*4+q];
    for(let it=0;it<3;it++){const D=C.slice();for(let k=1;k<N;k++)for(let q=0;q<3;q++)C[k*4+q]=(D[(k-1)*4+q]+2*D[k*4+q]+D[(k+1)*4+q])/4;}
    T.t=t;T.C=C;T.N=N;}
  return u.frx=T;}
/* quita los pesos aislados: los datos de contacto tienen celdas de 8 mm y, entre dos huesos, un punto puede tomar un peso muy distinto del
   de sus vecinos (al mover la articulación, salía un pico). Solo corrige lo que, al girar,
   separaría el punto de la media de sus vecinos más de unos milímetros */
function wClean(m,jn,W){const u=m.userData;if(!W||!u.c||!/^(muscular|articular)$/.test(BS(u.sys))||!/^(sc|acr|shoulder|elbow|fore|wrist|hip|knee|ankle)_/.test(jn)||!m.geometry.index)return W;
  let a=1,b=0;for(let i=0;i<W.length;i++){if(W[i]<a)a=W[i];if(W[i]>b)b=W[i];}if(b-a<0.1)return W;
  const T=frxTopo(m),n=T.ids.length,pv=JOINTS[jn].pivot,R=u.rest||m.geometry.attributes.position.array,th=Float32Array.from(T.ids,i=>Math.min(0.08,0.003/Math.max(0.03,Math.hypot(R[i*3]-pv.x,R[i*3+1]-pv.y,R[i*3+2]-pv.z))));let A=Float32Array.from(W),B=A.slice(),ch=false;
  for(let it=0;it<10;it++){let k=0;for(let q=0;q<n;q++){const i=T.ids[q],l=T.NB[q];if(l.length<3)continue;let s=0;for(let j=0;j<l.length;j++)s+=A[l[j]];const d=A[i]-s/l.length,e=Math.abs(d)-th[q];B[i]=e>0?(k++,A[i]-Math.sign(d)*e):A[i];}const t=A;A=B;B=t;if(!k)break;ch=true;}
  if(!ch)return W;for(let i=0;i<W.length;i++)W[i]=A[T.rep[i]];return W;}
/* suaviza un peso por vértice sobre la malla hasta una longitud «len» */
function frxSmooth(m,W,len){const T=frxTopo(m),it=Math.min(400,Math.ceil(2*(len/T.e)**2));let A=Float32Array.from(W),B=A.slice();
  for(let k=0;k<it;k++){for(let q=0;q<T.ids.length;q++){const i=T.ids[q],l=T.NB[q];if(!l.length)continue;let s=0;for(let j=0;j<l.length;j++)s+=A[l[j]];B[i]=0.4*A[i]+0.6*s/l.length;}const t=A;A=B;B=t;}
  for(let i=0;i<W.length;i++)W[i]=A[T.rep[i]];return W;}
/* posiciones tras el giro del antebrazo (marco de reposo del cúbito), ya relajadas y fuera de los huesos */
const _fx=new V3();
function foreRelax(m,FP,opsM,WsM){const u=m.userData,T=frxTopo(m),R=u.rest,n=R.length/3,Q=u.frxQ&&u.frxQ.length===n*3?u.frxQ:(u.frxQ=new Float32Array(n*3)),o=FP.o,ids=T.ids,ss=v=>v<0?0:v>1?1:v*v*(3-2*v);
  /* línea central = cuerda origen–inserción + curvatura; al girar los extremos se acercan y la curvatura (lo que rodeaba al radio) se pierde */
  let DI=null,CH=null,be=1;if(T.t){const N4=T.N*4;CH=[T.C[N4]-T.C[0],T.C[N4+1]-T.C[1],T.C[N4+2]-T.C[2]];CH.push(CH[0]**2+CH[1]**2+CH[2]**2);be=Math.max(0,1-0.9*Math.min(1,o.ang/1.6));
    _fx.set(T.C[T.N*4],T.C[T.N*4+1],T.C[T.N*4+2]).sub(o.p).applyAxisAngle(o.ax,o.ang).add(o.p);DI=[_fx.x-T.C[T.N*4],_fx.y-T.C[T.N*4+1],_fx.z-T.C[T.N*4+2]];}
  for(let q=0;q<ids.length;q++){const i=ids[q];_fx.set(R[i*3],R[i*3+1],R[i*3+2]);
    for(let k=0;k<FP.k-1;k++){const w=WsM[k]?WsM[k][i]:0;if(w>0.001){const p=opsM[k];_fx.sub(p.p).applyAxisAngle(p.ax,p.ang*w).add(p.p);}}
    if(DI){const t=T.t[i],f=t*T.N,k=Math.min(T.N-1,f|0),v=f-k,c=T.C,cx=c[k*4]*(1-v)+c[k*4+4]*v,cy=c[k*4+1]*(1-v)+c[k*4+5]*v,cz=c[k*4+2]*(1-v)+c[k*4+6]*v,g=ss((t-0.75)/0.2);
      const ox=_fx.x-cx,oy=_fx.y-cy,oz=_fx.z-cz;_fx.set(cx,cy,cz).sub(o.p).applyAxisAngle(o.ax,o.ang).add(o.p);const hx=cx-c[0],hy=cy-c[1],hz=cz-c[2],s=(hx*CH[0]+hy*CH[1]+hz*CH[2])/CH[3],bt=1-(1-be)*ss((t-0)/0.9)/* junto al origen rodea el epicóndilo como en reposo */,px=c[0]+s*(CH[0]+DI[0])+bt*(hx-s*CH[0]),py=c[1]+s*(CH[1]+DI[1])+bt*(hy-s*CH[1]),pz=c[2]+s*(CH[2]+DI[2])+bt*(hz-s*CH[2]),qx=px+(_fx.x-px)*g,qy=py+(_fx.y-py)*g,qz=pz+(_fx.z-pz)*g;
      _fx.set(ox,oy,oz).applyAxisAngle(o.ax,o.ang*ss((t-0.45)/0.5));_fx.x+=qx;_fx.y+=qy;_fx.z+=qz;}
    else{const w=WsM[FP.k-1]?WsM[FP.k-1][i]:0;if(w>0.001)_fx.sub(o.p).applyAxisAngle(o.ax,o.ang*w).add(o.p);}
    Q[i*3]=_fx.x;Q[i*3+1]=_fx.y;Q[i*3+2]=_fx.z;}
  const X={k:10,hi:1.6,lo:0.5},push=()=>{for(let q=0;q<ids.length;q++){const i=ids[q]*3;forePush(FP,ids[q],Q[i],Q[i+1],Q[i+2]);Q[i]=KXO[0];Q[i+1]=KXO[1];Q[i+2]=KXO[2];}};
  const Q0=Q.slice();push();for(let it=0;it<X.k;it++){let any=false;
    for(let q=0;q<ids.length;q++){const a=ids[q]*3,l=T.NB[q],L=T.L0[q];for(let j=0;j<l.length;j++){if(l[j]<=ids[q])continue;const b=l[j]*3,dx=Q[b]-Q[a],dy=Q[b+1]-Q[a+1],dz=Q[b+2]-Q[a+2],d=Math.sqrt(dx*dx+dy*dy+dz*dz)||1e-9,hi=L[j]*X.hi,lo=L[j]*X.lo,g=d>hi?hi:d<lo?lo:0;if(!g)continue;any=true;const c=(d-g)/d*0.5;Q[a]+=dx*c;Q[a+1]+=dy*c;Q[a+2]+=dz*c;Q[b]-=dx*c;Q[b+1]-=dy*c;Q[b+2]-=dz*c;}}
    if(!any)break;if(it%3===2||it===X.k-1)push();}
  /* lo que han movido el empuje y la relajación se reparte entre vecinos: así ningún punto salta solo al cambiar el giro */
  let A=new Float32Array(Q.length),B=new Float32Array(Q.length);for(let i=0;i<A.length;i++)A[i]=Q[i]-Q0[i];
  for(let it=0;it<10;it++){for(let q=0;q<ids.length;q++){const i=ids[q]*3,l=T.NB[q],n1=l.length;if(!n1)continue;let x=0,y=0,z=0;for(let j=0;j<n1;j++){const b=l[j]*3;x+=A[b];y+=A[b+1];z+=A[b+2];}B[i]=0.3*A[i]+0.7*x/n1;B[i+1]=0.3*A[i+1]+0.7*y/n1;B[i+2]=0.3*A[i+2]+0.7*z/n1;}const t=A;A=B;B=t;}
  for(let q=0;q<ids.length;q++){const i=ids[q]*3;Q[i]=Q0[i]+A[i];Q[i+1]=Q0[i+1]+A[i+1];Q[i+2]=Q0[i+2]+A[i+2];}
  return Q;}
/* Músculos que cruzan el hombro o la cadera: el peso varía suavemente a lo largo del eje del músculo (de su extremo en el tronco a su extremo en el miembro), así se estira entero en lugar de desgarrarse */
function axisT(pos,n){/* posición de cada punto (0 a 1) a lo largo del eje principal de la pieza */let cx=0,cy=0,cz=0;for(let i=0;i<n;i++){cx+=pos[i*3];cy+=pos[i*3+1];cz+=pos[i*3+2];}cx/=n;cy/=n;cz/=n;let xx=0,xy=0,xz=0,yy=0,yz=0,zz=0;
  for(let i=0;i<n;i++){const x=pos[i*3]-cx,y=pos[i*3+1]-cy,z=pos[i*3+2]-cz;xx+=x*x;xy+=x*y;xz+=x*z;yy+=y*y;yz+=y*z;zz+=z*z;}let v=[0.3,1,0.2];for(let k=0;k<40;k++){const w=[xx*v[0]+xy*v[1]+xz*v[2],xy*v[0]+yy*v[1]+yz*v[2],xz*v[0]+yz*v[1]+zz*v[2]],l=Math.hypot(...w)||1;v=w.map(t=>t/l);}
  const T=new Float32Array(n);let lo=1e9,hi=-1e9;for(let i=0;i<n;i++){const t=T[i]=(pos[i*3]-cx)*v[0]+(pos[i*3+1]-cy)*v[1]+(pos[i*3+2]-cz)*v[2];if(t<lo)lo=t;if(t>hi)hi=t;}for(let i=0;i<n;i++)T[i]=(T[i]-lo)/((hi-lo)||1);return T;}
function smoothAlong(pos,W,n,tail,arm){let cx=0,cy=0,cz=0;for(let i=0;i<n;i++){cx+=pos[i*3];cy+=pos[i*3+1];cz+=pos[i*3+2];}cx/=n;cy/=n;cz/=n;
  let xx=0,xy=0,xz=0,yy=0,yz=0,zz=0;const st=Math.max(1,n/3000|0);for(let i=0;i<n;i+=st){const x=pos[i*3]-cx,y=pos[i*3+1]-cy,z=pos[i*3+2]-cz;xx+=x*x;xy+=x*y;xz+=x*z;yy+=y*y;yz+=y*z;zz+=z*z;}
  let v=[0.3,1,0.2];for(let k=0;k<30;k++){const w=[xx*v[0]+xy*v[1]+xz*v[2],xy*v[0]+yy*v[1]+yz*v[2],xz*v[0]+yz*v[1]+zz*v[2]];const l=Math.hypot(...w)||1;v=w.map(t=>t/l);}
  const t=new Float32Array(n);let lo=1e9,hi=-1e9;for(let i=0;i<n;i++){t[i]=(pos[i*3]-cx)*v[0]+(pos[i*3+1]-cy)*v[1]+(pos[i*3+2]-cz)*v[2];if(t[i]<lo)lo=t[i];if(t[i]>hi)hi=t[i];}
  const L=hi-lo||1e-6;let a0=0,n0=0,a1=0,n1=0;for(let i=0;i<n;i++){const u=(t[i]-lo)/L;if(u<0.15){a0+=W[i];n0++;}else if(u>0.85){a1+=W[i];n1++;}}
  const e0=n0?a0/n0:0,e1=n1?a1/n1:0;
  if(tail&&arm){/* el extremo humeral es el más cercano al eje del húmero */let p0=[0,0,0],p1=[0,0,0],c0=0,c1=0;for(let i=0;i<n;i++){const u=(t[i]-lo)/L,x=pos[i*3],y=pos[i*3+1],z=pos[i*3+2];if(u<0.1){p0[0]+=x;p0[1]+=y;p0[2]+=z;c0++;}else if(u>0.9){p1[0]+=x;p1[1]+=y;p1[2]+=z;c1++;}}
    const d0=c0?segDist(p0[0]/c0,p0[1]/c0,p0[2]/c0,arm[0],arm[1]):1,d1=c1?segDist(p1[0]/c1,p1[1]/c1,p1[2]/c1,arm[0],arm[1]):1,up=d1<=d0;
    for(let i=0;i<n;i++){let u=(t[i]-lo)/L;if(!up)u=1-u;u=(u-tail)/(0.97-tail);u=u<0?0:u>1?1:u*u*(3-2*u);W[i]=u;}return;}
  if(Math.abs(e1-e0)<0.45)return;
  if(false){const a=Math.min(e0,e1),b=Math.max(e0,e1,0.85),up=e1>=e0;for(let i=0;i<n;i++){let u=(t[i]-lo)/L;if(!up)u=1-u;u=(u-tail)/(0.97-tail);u=u<0?0:u>1?1:u*u*(3-2*u);W[i]=a+(b-a)*u;}return;}
  for(let i=0;i<n;i++){let u=(t[i]-lo)/L;u=u<0.08?0:u>0.92?1:(u-0.08)/0.84;u=u*u*(3-2*u);const sm=e0+(e1-e0)*u;W[i]=0.25*W[i]+0.75*sm;}}
/* esfera envolvente EN REPOSO: la de la geometría se recalcula deformada en deform(), y un peso pedido por primera vez con otra
   postura puesta (por ejemplo, al llegar la alta resolución con el brazo levantado) salía nulo: la pieza se quedaba en el sitio */
function restSph(m){const u=m.userData,g=m.geometry;if(u.rsG===g)return u.rsS;const a=u.rest||g.attributes.position.array,n=a.length,s=new THREE.Sphere(),lo=[1e9,1e9,1e9],hi=[-1e9,-1e9,-1e9];
  for(let i=0;i<n;i+=3)for(let k=0;k<3;k++){const v=a[i+k];if(v<lo[k])lo[k]=v;if(v>hi[k])hi[k]=v;}s.center.set((lo[0]+hi[0])/2,(lo[1]+hi[1])/2,(lo[2]+hi[2])/2);
  const c=s.center;let r2=0;for(let i=0;i<n;i+=3){const d=(a[i]-c.x)**2+(a[i+1]-c.y)**2+(a[i+2]-c.z)**2;if(d>r2)r2=d;}s.radius=Math.sqrt(r2);u.rsG=g;return u.rsS=s;}
function segLimb(k){if(!k)return 'T';if(/^(arm|fore|hand|clv|scap)_|^(mc|fp|fm|fd)\d_|^(tm|tp|td)_/.test(k))return 'U';if(/^(thigh|leg|foot|heel)_|^(mt|tp|tm|td)\d_/.test(k))return 'L';return 'T';}
function prepWeights(){}
const deformed=new Set();
function qOf(jn,comp){if(comp&&comp.q)return comp.q.clone();const J=JOINTS[jn];const long=J.long||new V3(0,1,0);
  const qx=new Q().setFromAxisAngle(J.xax||new V3(1,0,0),D(comp.x)),qy=new Q().setFromAxisAngle(long,D(comp.y)),qz=new Q().setFromAxisAngle(J.zax||new V3(0,0,1),D(comp.z));
  /* orden clínico (como un goniómetro): flexión, luego abducción y por último la rotación alrededor del eje largo del hueso ya colocado; así la rotación externa con el brazo abducido levanta el antebrazo en lugar de llevar el brazo hacia atrás */
  const q0=qx.multiply(qz).multiply(qy);return comp.w?new Q().setFromAxisAngle(new V3(0,1,0),D(comp.w)).multiply(q0):q0;}
/* ───── Músculos del hombro: envoltura sobre el hueso y reparto de la deformación ─────
   Solo por analogía geométrica con los modelos musculoesqueléticos (sin fuerzas ni propiedades del tejido), los músculos que pasan sobre la cabeza del húmero la rodean y no
   la atraviesan, y los que se apoyan en el tórax no entran en él. Tras deformar cada músculo:
   1) cada punto que en reposo estaba junto a la cabeza humeral conserva su distancia a ella (su capa: tendón, bolsa,
      deltoides), medida desde el centro de la cabeza ya colocado;
   2) cada punto que en reposo estaba sobre la pared torácica conserva su separación del contorno costal;
   3) donde la malla se ha estirado o plegado de forma brusca, el desplazamiento se suaviza con sus vecinos (la
      deformación se reparte a lo largo del músculo en lugar de concentrarse en un pliegue) y se vuelven a aplicar 1 y 2. */
/* Reconstrucción por fibras (modelo de origen–inserción): cada punto del músculo tiene un parámetro t entre su origen (0)
   y su inserción en el húmero (1), calculado en reposo como dO/(dO+dH), siendo dO la distancia al hueso de origen y dH
   la distancia al húmero. En cada postura el punto se coloca en la mezcla (1−t)·[hueso de origen] + t·[húmero]: el
   estiramiento se reparte a lo largo de toda la fibra, como aproximación geométrica, en lugar de concentrarse en un pliegue. */
const MUS_ORG=[[/^Clavicular (part of deltoid|head of pectoralis major) muscle$/,'clv'],[/^((Acromial|Scapular spinal) part of deltoid|Supraspinatus|Infraspinatus|Teres minor|Teres major|Subscapularis|Coracobrachialis) muscle$/,'scap'],[/^(Latissimus dorsi|(Sternocostal head|Abdominal part) of pectoralis major) muscle$/,'thx']];
function boneHash(list){const cs=0.01,H=new Map();for(const m of list){const a=m.userData.rest||m.geometry.attributes.position.array;for(let i=0;i<a.length;i+=3){const k=((Math.floor(a[i]/cs)+512)*1024+Math.floor(a[i+1]/cs)+512)*1024+Math.floor(a[i+2]/cs)+512;let b=H.get(k);if(!b)H.set(k,b=[]);b.push(a[i],a[i+1],a[i+2]);}}
  return p=>{const fx=Math.floor(p[0]/cs),fy=Math.floor(p[1]/cs),fz=Math.floor(p[2]/cs);let best=1e9;for(let r=0;r<=12;r++)/* también la celda del propio punto: sin ella, los puntos pegados al hueso daban hasta 1 cm de distancia */{for(let a=-r;a<=r;a++)for(let b=-r;b<=r;b++)for(let c=-r;c<=r;c++){if(Math.max(Math.abs(a),Math.abs(b),Math.abs(c))!==r)continue;const L=H.get(((fx+a+512)*1024+fy+b+512)*1024+fz+c+512);if(!L)continue;for(let t=0;t<L.length;t+=3){const d=(L[t]-p[0])**2+(L[t+1]-p[1])**2+(L[t+2]-p[2])**2;if(d<best)best=d;}}if(best<1e9&&Math.sqrt(best)<(r-1)*cs)break;}return Math.sqrt(best);};}
const BONEH={};
function boneSet(kind,S){const k=kind+S;if(BONEH[k])return BONEH[k];const sd=S==='R'?'derecho':'izquierdo';
  const re=kind==='hum'?/^Humerus$/:kind==='scap'?/^Scapula$/:kind==='clv'?/^Clavicle$/:/^(.* rib|Body of sternum|Manubrium of sternum|Xiphoid process|Vertebra [TL]\d+|Hip bone)$/;
  const L=meshes.filter(m=>m.userData.c&&BS(m.userData.sys)==='oseo'&&sexOk(m.userData.sys)&&re.test(m.userData.c.en)&&(!m.userData.c.side||m.userData.c.side===sd||/Vertebra|sternum|Xiphoid/.test(m.userData.c.en)));if(!L.length)return null;return BONEH[k]=boneHash(L);}
function musFib(m,S){const u=m.userData;if(u.mf&&u.mf.S===S&&u.mf.g===m.geometry.uuid)return u.mf;const og=MUS_ORG.find(x=>x[0].test(u.c.en));if(!og)return u.mf={S,g:m.geometry.uuid,none:1};
  const dH=boneSet('hum',S),dO=boneSet(og[1],S);if(!dH||!dO)return null;const R=u.rest,n=R.length/3,t=new Float32Array(n);
  for(let i=0;i<n;i++){const p=[R[i*3],R[i*3+1],R[i*3+2]],a=dO(p),b=dH(p);t[i]=a/(a+b+1e-6);}
  /* se estira a [0,1]: los puntos pegados al origen quedan en 0 y los de la inserción en 1 */
  let lo=1,hi=0;for(const v of t){if(v<lo)lo=v;if(v>hi)hi=v;}for(let i=0;i<n;i++){let v=(t[i]-lo)/((hi-lo)||1);t[i]=v<0.04?0:v>0.96?1:(v-0.04)/0.92;}
  return u.mf={S,g:m.geometry.uuid,org:og[1],t};}
/* músculos cortos que rodean la cabeza humeral: se interpola el giro; los largos (dorsal, redondo mayor, pectoral esternal) se reparten en línea recta entre origen e inserción, que es como se estiran (medido: menos pliegues en cada caso) */
const MUS_ROT=/^(Teres minor|Infraspinatus|Coracobrachialis) muscle$|^Clavicular (part of deltoid|head of pectoralis major) muscle$/;
function chainXf(ops,set,x,y,z){const p=new V3(x,y,z);for(const o of ops){if(!set.has(o.jn))continue;p.sub(o.p).applyAxisAngle(o.ax,o.ang).add(o.p);if(o.tr)p.add(o.tr);}return p;}
function musRebuild(m,ops,S){const u=m.userData,f=musFib(m,S);if(!f||f.none)return false;const R=u.rest,P=m.geometry.attributes.position.array,n=R.length/3,t=f.t;
  const prox=new Set(ops.filter(o=>!/_(R|L)$/.test(o.jn)).map(o=>o.jn));/* tronco y columna */
  const so=new Set(prox),si=new Set(prox);if(f.org==='clv'){so.add('sc_'+S);}else if(f.org==='scap'){so.add('sc_'+S);so.add('acr_'+S);}
  ['sc_'+S,'acr_'+S,'shoulder_'+S].forEach(j=>si.add(j));
  /* se interpola el GIRO (no la posición): cada articulación entre origen e inserción actúa con la fracción t de su ángulo;
     interpolar posiciones de puntos girados mucho (más de 90°) acorta y retuerce la parte media del músculo */
  if(!MUS_ROT.test(u.c.en)){for(let i=0;i<n;i++){const a=chainXf(ops,so,R[i*3],R[i*3+1],R[i*3+2]),b=chainXf(ops,si,R[i*3],R[i*3+1],R[i*3+2]),w=t[i];P[i*3]=a.x+(b.x-a.x)*w;P[i*3+1]=a.y+(b.y-a.y)*w;P[i*3+2]=a.z+(b.z-a.z)*w;}return true;}
  const p=new V3();for(let i=0;i<n;i++){p.set(R[i*3],R[i*3+1],R[i*3+2]);const w=t[i];for(const o of ops){const f=so.has(o.jn)?1:si.has(o.jn)?w:0;if(f<=0)continue;p.sub(o.p).applyAxisAngle(o.ax,o.ang*f).add(o.p);if(o.tr)p.addScaledVector(o.tr,f);}P[i*3]=p.x;P[i*3+1]=p.y;P[i*3+2]=p.z;}
  return true;}

/* la reconstrucción por fibras queda desactivada: en las pruebas reducía la penetración pero separaba en jirones el dorsal y el pectoral junto a la axila */
const MUS_REBUILD=false;
const SHM=/^((Clavicular|Acromial|Scapular spinal) part of deltoid muscle|(Supraspinatus|Infraspinatus|Teres major|Teres minor|Subscapularis|Coracobrachialis) muscle|Latissimus dorsi muscle|(Sternocostal head|Clavicular head|Abdominal part) of pectoralis major muscle|Long head of (biceps|triceps) brachii|Short head of biceps brachii)$/;
const HUMHEAD={};
function humHead(S){if(HUMHEAD[S])return HUMHEAD[S];const J=JOINTS['shoulder_'+S];const h=meshes.find(m=>m.userData.c&&m.userData.c.en==='Humerus'&&sexOk(m.userData.sys)&&m.userData.c.side===(S==='R'?'derecho':'izquierdo'));if(!J||!h)return null;
  const a=h.userData.rest||h.geometry.attributes.position.array,C=J.pivot,ds=[];for(let i=0;i<a.length;i+=3){const d=Math.hypot(a[i]-C.x,a[i+1]-C.y,a[i+2]-C.z);if(d<0.045)ds.push(d);}if(ds.length<20)return null;ds.sort((x,y)=>x-y);
  /* radio de la cabeza: percentil 75 de la superficie ósea alrededor del centro articular */
  return HUMHEAD[S]={r:ds[(ds.length*0.75)|0]};}
/* campo de distancias con signo de cada hueso rígido del hombro (húmero, escápula, clavícula), calculado una vez en su
   posición de reposo sobre una rejilla de 4 mm. En cada postura un punto del músculo se lleva al marco de reposo del hueso
   y se consulta su distancia: si ha quedado más cerca de la superficie que en reposo (o dentro), se empuja hacia fuera
   siguiendo el gradiente. Es solo geometría: no calcula fuerzas ni presión de contacto. */
const BSDF={};
/* distancia² del punto (x,y,z) al triángulo a,b,c de A (Ericson, «Real-Time Collision Detection») */
function triD2(A,a,b,c,x,y,z){const ax=A[a],ay=A[a+1],az=A[a+2],abx=A[b]-ax,aby=A[b+1]-ay,abz=A[b+2]-az,acx=A[c]-ax,acy=A[c+1]-ay,acz=A[c+2]-az,px=x-ax,py=y-ay,pz=z-az,d1=abx*px+aby*py+abz*pz,d2=acx*px+acy*py+acz*pz;let v=0,w=0;
  if(!(d1<=0&&d2<=0)){const bx=px-abx,by=py-aby,bz=pz-abz,d3=abx*bx+aby*by+abz*bz,d4=acx*bx+acy*by+acz*bz;if(d3>=0&&d4<=d3)v=1;else{const vc=d1*d4-d3*d2;if(vc<=0&&d1>=0&&d3<=0)v=d1/(d1-d3||1e-30);else{const cx=px-acx,cy=py-acy,cz=pz-acz,d5=abx*cx+aby*cy+abz*cz,d6=acx*cx+acy*cy+acz*cz;if(d6>=0&&d5<=d6)w=1;else{const vb=d5*d2-d1*d6;if(vb<=0&&d2>=0&&d6<=0)w=d2/(d2-d6||1e-30);else{const va=d3*d6-d5*d4;if(va<=0&&d4-d3>=0&&d5-d6>=0){w=(d4-d3)/(d4-d3+d5-d6||1e-30);v=1-w;}else{const q=1/(va+vb+vc||1e-30);v=vb*q;w=vc*q;}}}}}}
  const ex=px-v*abx-w*acx,ey=py-v*aby-w*acy,ez=pz-v*abz-w*acz;return ex*ex+ey*ey+ez*ez;}
/* El módulo es la distancia exacta a los triángulos (no al vértice más cercano: en las mallas normales hay varios milímetros entre vértices)
   y el signo se decide contando cruces de rayos en los tres ejes, por mayoría. Con la normal del vértice más cercano, en las mallas de mujer
   había miles de celdas de fuera marcadas como dentro, a más de 10 cm del hueso, y los músculos salían disparados */
/* bsdfGen hace lo mismo por partes, para prepararlo sin bloquear la página (gxWarm) */
function bsdf(name,S){const key=name+S;if(BSDF[key])return BSDF[key];const g=bsdfGen(name,S);let r;do r=g.next();while(!r.done);return r.value;}
function* bsdfGen(name,S){const key=name+S,sd=S==='R'?'derecho':'izquierdo';
  const m=meshes.find(x=>x.userData.c&&x.userData.c.en===name&&x.userData.c.side===sd&&BS(x.userData.sys)==='oseo'&&sexOk(x.userData.sys));if(!m||!m.geometry.index)return null;
  if(PP.ok){const C=ppCampo(key,m);if(C)return yield* bsdfRec(key,m,C);}/* preparación guardada: el triángulo más cercano de cada celda y su signo */
  const A=m.userData.rest||m.geometry.attributes.position.array.slice()/* copia: si el hueso aún no se ha movido, esas posiciones son las vivas y pueden cambiar entre dos tandas */,I0=m.geometry.index.array,nt=I0.length/3,I=new Int32Array(I0.length);for(let t=0;t<I.length;t++)I[t]=I0[t]*3;
  /* B3.7: las falanges de la mano son finas (8–10 mm): rejilla de 1 mm y margen de 7 mm (con 4 mm la interpolación erraba ~1 mm) */const fino=/ phalanx of \w+ finger of hand$/.test(name),h=fino?0.001:0.004,M=fino?0.007:0.035;let x0=1e9,y0=1e9,z0=1e9,x1=-1e9,y1=-1e9,z1=-1e9;for(let i=0;i<A.length;i+=3){x0=Math.min(x0,A[i]);x1=Math.max(x1,A[i]);y0=Math.min(y0,A[i+1]);y1=Math.max(y1,A[i+1]);z0=Math.min(z0,A[i+2]);z1=Math.max(z1,A[i+2]);}
  x0-=M;y0-=M;z0-=M;const NX=Math.ceil((x1+M-x0)/h)+1,NY=Math.ceil((y1+M-y0)/h)+1,NZ=Math.ceil((z1+M-z0)/h)+1,NXY=NX*NY,NC=NXY*NZ,near=new Int32Array(NC).fill(-1),dd=new Float32Array(NC).fill(1e9),vt=new Uint8Array(NC),ab=new Uint8Array(NC);
  const N=[NX,NY,NZ],O=[x0,y0,z0],ST=[1,NX,NXY];
  for(let t=0;t<nt;t++){if(t%400===399)yield;const a=I[t*3],b=I[t*3+1],c=I[t*3+2],l=[0,0,0],u=[0,0,0];for(let k=0;k<3;k++){l[k]=Math.max(0,Math.floor((Math.min(A[a+k],A[b+k],A[c+k])-O[k])/h));u[k]=Math.min(N[k]-1,Math.ceil((Math.max(A[a+k],A[b+k],A[c+k])-O[k])/h));}
    for(let k=l[2];k<=u[2];k++)for(let j=l[1];j<=u[1];j++)for(let i=l[0],q=(k*NY+j)*NX+i;i<=u[0];i++,q++){const d=triD2(A,a,b,c,x0+i*h,y0+j*h,z0+k*h);if(d<dd[q]){dd[q]=d;near[q]=t;}}}
  /* signo: cada celda cambia de lado en cada cruce de su fila; las filas se desplazan un poco para no pasar justo por una arista */
  for(let ax=0;ax<3;ax++){const p=(ax+1)%3,r=(ax+2)%3,row=new Map(),sp=ST[p],sr=ST[r],sa=ST[ax];yield;for(let t=0;t<nt;t++){if(t%2000===1999)yield;const a=I[t*3],b=I[t*3+1],c=I[t*3+2],p0=A[a+p],r0=A[a+r],p1=A[b+p],r1=A[b+r],p2=A[c+p],r2=A[c+r],Dn=(r1-r2)*(p0-p2)+(p2-p1)*(r0-r2);if(Math.abs(Dn)<1e-14)continue;
      for(let j=Math.max(0,Math.floor((Math.min(p0,p1,p2)-O[p])/h));j<N[p]&&O[p]+j*h<=Math.max(p0,p1,p2)+1e-5;j++)for(let k=Math.max(0,Math.floor((Math.min(r0,r1,r2)-O[r])/h));k<N[r]&&O[r]+k*h<=Math.max(r0,r1,r2)+1e-5;k++){const P=O[p]+j*h+1.31e-6,Q=O[r]+k*h+2.17e-6,u=((r1-r2)*(P-p2)+(p2-p1)*(Q-r2))/Dn,v=((r2-r0)*(P-p2)+(p0-p2)*(Q-r2))/Dn,w=1-u-v;if(u<0||v<0||w<0)continue;const q=j*sp+k*sr;let L=row.get(q);if(!L)row.set(q,L=[]);L.push(u*A[a+ax]+v*A[b+ax]+w*A[c+ax]);}}
    for(const [q,L] of row){if(L.length&1){/* fila con un agujero de la malla: no vota */for(let i=0;i<N[ax];i++)ab[q+i*sa]++;continue;}L.sort((a,b)=>a-b);for(let e=0;e<L.length;e+=2)for(let i=Math.ceil((L[e]-O[ax])/h);i<=(L[e+1]-O[ax])/h;i++)if(i>=0&&i<N[ax])vt[q+i*sa]++;}}
  const NI=[];for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++)for(let c=-1;c<=1;c++)if(a||b||c)NI.push(a,b,c);
  /* en las celdas interiores, los mismos vecinos y en el mismo orden, por su desplazamiento */
  const NO=new Int32Array(26);for(let q=0;q<26;q++)NO[q]=(NI[q*3+2]*NY+NI[q*3+1])*NX+NI[q*3];
  const row=(fw,k0,j0)=>{const j=fw?j0:NY-1-j0,k=fw?k0:NZ-1-k0,Y=y0+j*h,Z=z0+k*h,in2=j>0&&k>0&&j<NY-1&&k<NZ-1,c0=(k*NY+j)*NX;for(let i0=0;i0<NX;i0++){const i=fw?i0:NX-1-i0,c=c0+i;let l0=near[c],l1=-1,l2=-1;
    if(in2&&i>0&&i<NX-1){for(let q=0;q<26;q++){const v=near[c+NO[q]];if(v===l0||v<0||v===l1||v===l2)continue;l2=l1;l1=v;const d=triD2(A,I[v*3],I[v*3+1],I[v*3+2],x0+i*h,Y,Z);if(d<dd[c]){dd[c]=d;near[c]=l0=v;}}continue;}
    for(let q=0;q<78;q+=3){const ii=i+NI[q],jj=j+NI[q+1],kk=k+NI[q+2];if(ii<0||jj<0||kk<0||ii>=NX||jj>=NY||kk>=NZ)continue;const v=near[(kk*NY+jj)*NX+ii];if(v<0||v===l0||v===l1||v===l2)continue;l2=l1;l1=v;const d=triD2(A,I[v*3],I[v*3+1],I[v*3+2],x0+i*h,Y,Z);if(d<dd[c]){dd[c]=d;near[c]=l0=v;}}}};
  for(let pass=0;pass<4;pass++)for(let k0=0;k0<NZ;k0++)for(let j0=0;j0<NY;j0++){if(!(j0&15))yield;row(pass%2===0,k0,j0);}
  yield;const D=new Float32Array(NC);for(let c=0;c<NC;c++)D[c]=near[c]<0?1:Math.sqrt(dd[c])*(vt[c]*2>3-ab[c]?-1:1);
  if(PP.gen){const sg=new Uint8Array((NC+7)>>3);for(let c=0;c<NC;c++)if(vt[c]*2>3-ab[c])sg[c>>3]|=1<<(c&7);PP.gen.campos[key]={mk:ppKey(m),mh:ppMH(m),x0,y0,z0,h,NX,NY,NZ,near,sg};}
  return BSDF[key]||(BSDF[key]={x0,y0,z0,h,NX,NY,NZ,D});}
/* el mismo campo a partir de lo guardado (ppCampo): la distancia al triángulo más cercano se mide otra vez con triD2, con las mismas
   coordenadas de la celda y el mismo redondeo (dd es Float32), así que el resultado es idéntico; en near, «sin triángulo» es NEG */
function* bsdfRec(key,m,C){const A=m.userData.rest||m.geometry.attributes.position.array.slice(),I=m.geometry.index.array,{x0,y0,z0,h,NX,NY,NZ}=C,NC=NX*NY*NZ,near=C.near,sg=C.sg,NEG=near.BYTES_PER_ELEMENT===2?65535:-1,D=new Float32Array(NC),f=Math.fround;
  for(let k=0,c=0;k<NZ;k++){if(k%4===3)yield;const Z=z0+k*h;for(let j=0;j<NY;j++){const Y=y0+j*h;for(let i=0;i<NX;i++,c++){const v=near[c];if(v===NEG){D[c]=1;continue;}const d=f(triD2(A,I[v*3]*3,I[v*3+1]*3,I[v*3+2]*3,x0+i*h,Y,Z));D[c]=Math.sqrt(d)*((sg[c>>3]>>(c&7))&1?-1:1);}}}
  PP.st.campos++;return BSDF[key]||(BSDF[key]={x0,y0,z0,h,NX,NY,NZ,D});}
/* distancia en el punto (x,y,z) del marco de reposo, interpolada; null fuera de la rejilla */
function bsdfAt(F,x,y,z){const fx=(x-F.x0)/F.h,fy=(y-F.y0)/F.h,fz=(z-F.z0)/F.h,i=Math.floor(fx),j=Math.floor(fy),k=Math.floor(fz);if(i<0||j<0||k<0||i>=F.NX-1||j>=F.NY-1||k>=F.NZ-1)return null;
  const u=fx-i,v=fy-j,w=fz-k,NX=F.NX,NXY=F.NX*F.NY,D=F.D,c=(k*F.NY+j)*NX+i;
  return ((D[c]*(1-u)+D[c+1]*u)*(1-v)+(D[c+NX]*(1-u)+D[c+NX+1]*u)*v)*(1-w)+((D[c+NXY]*(1-u)+D[c+NXY+1]*u)*(1-v)+(D[c+NXY+NX]*(1-u)+D[c+NXY+NX+1]*u)*v)*w;}
const MUS_BONES=['Humerus','Scapula','Clavicle'];
/* marco de cada hueso en la postura: imagen del origen y de los tres ejes por la cadena de articulaciones que lo mueve */
function boneFrames(ops,S){const prox=ops.filter(o=>!/_(R|L)$/.test(o.jn)).map(o=>o.jn),out=[];
  for(const b of MUS_BONES){const set=new Set(prox);set.add('sc_'+S);if(b!=='Clavicle')set.add('acr_'+S);if(b==='Humerus')set.add('shoulder_'+S);
    const c0=chainXf(ops,set,0,0,0),ex=chainXf(ops,set,1,0,0).sub(c0),ey=chainXf(ops,set,0,1,0).sub(c0),ez=chainXf(ops,set,0,0,1).sub(c0);out.push({c0,ex,ey,ez});}
  return out;}
function musPrep(m,S){const u=m.userData,bk=MUS_BONES.map(b=>bsdf(b,S)?1:0).join('');if(u.mp&&u.mp.S===S&&u.mp.bk===bk&&u.mp.g===m.geometry.uuid)return u.mp;const R=u.rest,n=R.length/3,J=JOINTS['shoulder_'+S],H=humHead(S);if(!J||!H)return null;
  const C=J.pivot,dh=new Float32Array(n).fill(-1);for(let i=0;i<n;i++){const d=Math.hypot(R[i*3]-C.x,R[i*3+1]-C.y,R[i*3+2]-C.z);if(d<H.r+0.035)dh[i]=Math.max(d,H.r+0.002);}
  let gt=null;const T=typeof stcInit==='function'?stcInit():null;if(T){gt=new Float32Array(n).fill(9);const p=new V3();for(let i=0;i<n;i++){p.set(R[i*3],R[i*3+1],R[i*3+2]);const g=stcG(T.map,p);if(g<0.035)gt[i]=Math.max(0.002,g);}}
  const I=m.geometry.index?m.geometry.index.array:null,nb=[...Array(n)].map(()=>[]);if(I){for(let t=0;t<I.length;t+=3){const a=I[t],b=I[t+1],c=I[t+2];nb[a].push(b,c);nb[b].push(a,c);nb[c].push(a,b);}}
  const NB=nb.map(l=>Int32Array.from(new Set(l)));const L0=NB.map((l,i)=>Float32Array.from(l,j=>Math.hypot(R[i*3]-R[j*3],R[i*3+1]-R[j*3+1],R[i*3+2]-R[j*3+2])));
  /* holgura de reposo respecto a cada hueso: nunca más cerca que en reposo, y como mucho 3 mm */
  const BF=MUS_BONES.map(b=>bsdf(b,S)),bi=[],bc=BF.map(F=>{if(!F){bi.push(null);return null;}const a=new Float32Array(n),ix=[];for(let i=0;i<n;i++){const d=bsdfAt(F,R[i*3],R[i*3+1],R[i*3+2]);a[i]=d===null?0.003:Math.max(-0.008,Math.min(d,0.003));if(d!==null&&d<0.06)ix.push(i);}bi.push(Int32Array.from(ix));return a;});
  /* solo se vigilan los puntos que en reposo están a menos de 6 cm de cada hueso */
  return u.mp={S,bk,g:m.geometry.uuid,dh,gt,BF,bc,bi,NB,L0};}
/* durante la reproducción de la sentadilla se omite el ajuste fino de los músculos del hombro (es lo más caro de deform);
   al pausar, o 180 ms después de quedarse quieta la postura, se recalcula completo */
let MUS_SKIP=false;
function musPost(m,ops){if(MUS_SKIP||GXL)return;const u=m.userData,c=u.c,S=c.side==='derecho'?'R':c.side==='izquierdo'?'L':null;if(!S)return;
  const chain=['acr_'+S,'sc_'+S],used=ops.filter(o=>chain.includes(o.jn)||o.jn==='shoulder_'+S);if(!used.length)return;const mp=musPrep(m,S);if(!mp)return;
  if(MUS_HQ&&u.hq&&u.hq.sig===MUS_SIG&&u.hq.g===m.geometry.uuid){const G=m.geometry.attributes;G.position.array.set(u.hq.P);G.normal.array.set(u.hq.N);G.position.needsUpdate=true;G.normal.needsUpdate=true;return;}
  const trunk=ops.some(o=>/^(trunk|thor|lumbar)/.test(o.jn));const T=!trunk&&mp.gt?stcInit():null;
  /* centro de la cabeza humeral colocado: sigue a la escápula (la glenoide lo lleva) */
  const C=JOINTS['shoulder_'+S].pivot.clone();for(const o of ops){if(!chain.includes(o.jn))continue;C.sub(o.p).applyAxisAngle(o.ax,o.ang).add(o.p);}
  const P=m.geometry.attributes.position.array,R=u.rest,n=R.length/3,{dh,gt,BF,bc,bi,NB,L0}=mp,p=new V3();
  const FR=boneFrames(ops,S);
  const bonePush=()=>{for(let b=0;b<BF.length;b++){const F=BF[b];if(!F)continue;const f=FR[b],L=bi[b];for(let q=0;q<L.length;q++){const i=L[q],dx=P[i*3]-f.c0.x,dy=P[i*3+1]-f.c0.y,dz=P[i*3+2]-f.c0.z,
      x=dx*f.ex.x+dy*f.ex.y+dz*f.ex.z,y=dx*f.ey.x+dy*f.ey.y+dz*f.ey.z,z=dx*f.ez.x+dy*f.ez.y+dz*f.ez.z,d=bsdfAt(F,x,y,z);if(d===null||d>=bc[b][i])continue;
      const e=F.h*0.5,gx=(bsdfAt(F,x+e,y,z)??d)-(bsdfAt(F,x-e,y,z)??d),gy=(bsdfAt(F,x,y+e,z)??d)-(bsdfAt(F,x,y-e,z)??d),gz=(bsdfAt(F,x,y,z+e)??d)-(bsdfAt(F,x,y,z-e)??d),gl=Math.sqrt((gx)**2+(gy)**2+(gz)**2);if(gl<1e-9)continue;
      const k=(bc[b][i]-d)/gl,wx=gx*k,wy=gy*k,wz=gz*k;P[i*3]+=f.ex.x*wx+f.ey.x*wy+f.ez.x*wz;P[i*3+1]+=f.ex.y*wx+f.ey.y*wy+f.ez.y*wz;P[i*3+2]+=f.ex.z*wx+f.ey.z*wy+f.ez.z*wz;}}};
  if(MUS_REBUILD&&!ops.some(o=>/^(elbow|fore|wrist)_/.test(o.jn)))musRebuild(m,ops,S);
  const keep=()=>{bonePush();for(let i=0;i<n;i++){if(dh[i]>0){const x=P[i*3]-C.x,y=P[i*3+1]-C.y,z=P[i*3+2]-C.z,r=Math.sqrt((x)**2+(y)**2+(z)**2);if(r<dh[i]&&r>1e-6){const f=dh[i]/r;P[i*3]=C.x+x*f;P[i*3+1]=C.y+y*f;P[i*3+2]=C.z+z*f;}}
      if(T&&gt[i]<1){p.set(P[i*3],P[i*3+1],P[i*3+2]);const g=stcG(T.map,p);if(g<gt[i]){const zc=T.map.zc,x=p.x,z=p.z-zc,r=Math.hypot(x,z);if(r>1e-6){const f=(r+gt[i]-g)/r;P[i*3]=x*f;P[i*3+2]=zc+z*f;}}}}};
  keep();
  /* reparto de la tensión: solo donde las aristas se han estirado más de 1,5 veces o encogido a menos de 0,6 */
  const D=new Float32Array(n*3);for(let it=0;it<4;it++){let any=false;
    for(let i=0;i<n;i++){const l=NB[i];if(!l.length)continue;let bad=0;for(let k=0;k<l.length;k++){const j=l[k],r=Math.sqrt((P[i*3]-P[j*3])**2+(P[i*3+1]-P[j*3+1])**2+(P[i*3+2]-P[j*3+2])**2)/(L0[i][k]||1e-6);if(r>1.5||r<0.6){bad=1;break;}}
      if(!bad){D[i*3]=D[i*3+1]=D[i*3+2]=NaN;continue;}any=true;let sx=0,sy=0,sz=0;for(const j of l){sx+=P[j*3]-R[j*3];sy+=P[j*3+1]-R[j*3+1];sz+=P[j*3+2]-R[j*3+2];}const k=l.length;D[i*3]=R[i*3]+sx/k;D[i*3+1]=R[i*3+1]+sy/k;D[i*3+2]=R[i*3+2]+sz/k;}
    if(!any)break;for(let i=0;i<n;i++){if(D[i*3]===D[i*3]){P[i*3]=P[i*3]*0.4+D[i*3]*0.6;P[i*3+1]=P[i*3+1]*0.4+D[i*3+1]*0.6;P[i*3+2]=P[i*3+2]*0.4+D[i*3+2]*0.6;}}keep();}
  musRelax(m,S,mp,P,keep);
  m.geometry.computeVertexNormals();
  if(MUS_HQ)u.hq={sig:MUS_SIG,g:m.geometry.uuid,P:P.slice(),N:m.geometry.attributes.normal.array.slice()};else u.hq=null;}
/* reparto del estiramiento a lo largo del músculo (dinámica basada en posiciones): cada arista puede alargarse o acortarse
   dentro de una banda geométrica (sin fuente anatómica); las que se salen se corrigen moviendo sus dos extremos, salvo los puntos pegados al hueso
   de origen o al húmero (inserción), que quedan fijos. Así el alargamiento que exige la nueva posición del húmero se
   reparte por todo el vientre muscular en lugar de concentrarse en una franja, y el músculo no atraviesa el tórax ni la cabeza humeral. */
let MUS_RLX={k:160,kq:30,lo:0.75,hi:1.75},MUS_HQ=false,MUS_T=null,MUS_LAST=null,MUS_SIG='',MUS_PREV='';
function musRelax(m,S,mp,P,keep){const o=(typeof window!=='undefined'&&window.__mr)||MUS_RLX;if(!o||!o.k)return;const u=m.userData,f=musFib(m,S);if(!f||!f.t)return;
  if(!mp.E){const I=m.geometry.index?m.geometry.index.array:null;if(!I)return;const R=u.rest,seen=new Set(),E=[],L=[];
    for(let t=0;t<I.length;t+=3)for(const [a,b] of [[I[t],I[t+1]],[I[t+1],I[t+2]],[I[t+2],I[t]]]){const k=a<b?a*1e6+b:b*1e6+a;if(seen.has(k))continue;seen.add(k);
      if((f.t[a]<=0||f.t[a]>=1)&&(f.t[b]<=0||f.t[b]>=1))continue;/* arista entre dos puntos fijos: no hace falta */
      const l=Math.sqrt((R[a*3]-R[b*3])**2+(R[a*3+1]-R[b*3+1])**2+(R[a*3+2]-R[b*3+2])**2);if(l<1e-6)continue;E.push(a,b);L.push(l);}
    const n=R.length/3,iw=new Float32Array(n);for(let i=0;i<n;i++)iw[i]=(f.t[i]<=0||f.t[i]>=1)?0:1;
    mp.E=Int32Array.from(E);mp.EL=Float32Array.from(L);mp.iw=iw;}
  const E=mp.E,EL=mp.EL,iw=mp.iw,K=MUS_HQ?o.k:(o.kq||o.k),lo=o.lo,hi=o.hi;
  /* solo se revisan las aristas que tocan un punto movido en la pasada anterior */
  const n=iw.length;let cur=new Uint8Array(n).fill(1),nxt=new Uint8Array(n);
  for(let it=0;it<K;it++){let any=false;
    for(let e=0;e<E.length;e+=2){const ia=E[e],ib=E[e+1];if(!cur[ia]&&!cur[ib])continue;const a=ia*3,b=ib*3,wa=iw[ia],wb=iw[ib],ws=wa+wb;if(ws<=0)continue;const dx=P[b]-P[a],dy=P[b+1]-P[a+1],dz=P[b+2]-P[a+2],l=Math.sqrt(dx*dx+dy*dy+dz*dz)||1e-9,l0=EL[e>>1];
      const tgt=l>l0*hi?l0*hi:l<l0*lo?l0*lo:l;if(tgt===l)continue;any=true;nxt[ia]=nxt[ib]=1;const c=(l-tgt)/l/ws;
      P[a]+=dx*c*wa;P[a+1]+=dy*c*wa;P[a+2]+=dz*c*wa;P[b]-=dx*c*wb;P[b+1]-=dy*c*wb;P[b+2]-=dz*c*wb;}
    if(it%10===9||it===K-1||!any){keep();if(!any)break;cur.fill(1);nxt.fill(0);continue;}
    const t=cur;cur=nxt;nxt=t;nxt.fill(0);}}

/* desplazamiento de la tibia (mm, en el sistema de la tibia: y = a lo largo de la tibia, z = anteroposterior) según los grados de flexión */
let KNEE_TR=[[0,0,0]];
/* trapeciometacarpiana (silla de montar): en extensión la base del metacarpiano se desliza un poco (mm a 20°, mano derecha, ajustado a las mallas) */
const CMC_TR=[0,-1,0]; /* ajuste del modelo, no deslizamiento fisiológico: crece de 0 a 20° y también actúa en la oposición, donde el eje combinado da un giro z; medido: el metacarpiano entra 1,34 mm en el trapecio con él y 2,04 mm sin él */
function cmcTr(q,jn){const fl=jn.endsWith('_L')?-1:1,z=2*Math.atan2(q.z,q.w)*fl*180/Math.PI;if(z>=0||!(CMC_TR[0]||CMC_TR[1]||CMC_TR[2]))return null;const f=Math.min(1,-z/20);return new V3(CMC_TR[0]*fl*f,CMC_TR[1]*f,CMC_TR[2]*f).multiplyScalar(0.001);}
function kneeTr(q,jn){const J=JOINTS[jn];if(!J)return null;const ax=J.xax||new V3(1,0,0);let ang=2*Math.acos(Math.min(1,Math.abs(q.w)))*180/Math.PI;const s=Math.sqrt(Math.max(0,1-q.w*q.w));if(s>1e-6){const d=(q.x*ax.x+q.y*ax.y+q.z*ax.z)/s*(q.w<0?-1:1);ang*=Math.abs(d);}
  const T=(typeof window!=='undefined'&&window.__kneeTrOv)?window.__kneeTrOv(ang):(()=>{const K=KNEE_TR;if(ang<=K[0][0])return [K[0][1],K[0][2]];for(let i=1;i<K.length;i++){if(ang<=K[i][0]){const f=(ang-K[i-1][0])/(K[i][0]-K[i-1][0]);return [K[i-1][1]+(K[i][1]-K[i-1][1])*f,K[i-1][2]+(K[i][2]-K[i-1][2])*f];}}const L=K[K.length-1];return [L[1],L[2]];})();
  if(!T||(!T[0]&&!T[1]))return null;return new V3(0,T[0]/1000,T[1]/1000);}
/* tobillo: el giro se separa en tres. La parte talocrural (alrededor del eje transversal, en la mortaja) mueve todo el pie. El resto
   (inversión-eversión) se reparte entre la subastragalina, de eje oblicuo (38° sobre la horizontal y 29° hacia medial; Inman: 42° y 23°),
   y la mediotarsiana (Chopart), alrededor de la cabeza del astrágalo. El calcáneo gira la fracción STJ_K; el navicular, el cuboides y el
   antepié llegan a la orientación pedida, que es la que se mide. Centros (mm desde el pivote, pie derecho), eje y fracción ajustados a las
   mallas (pendientes de revisión profesional): con todo el pie girando en bloque, el calcáneo y el navicular entraban hasta 4,6 mm en el astrágalo */
const STJ_P=[8.4,-6,-7],STJ_D=[0.375,0.6225,0.687],STJ_K=0.36,MTJ_P=[-11.3,-9.7,28.1];
/* con el pie en carga (cl: sentadilla), el talón y el antepié están apoyados y no giran uno respecto al otro: todo el pie va en bloque
   bajo el astrágalo, alrededor de este punto (con el reparto anterior, el talón deslizaba 14 mm) */
const STJ_CL=[6,-18,0];
function ankleSplit(o){const J=JOINTS[o.jn],a=J.xax||new V3(1,0,0),q=new Q().setFromAxisAngle(o.ax,o.ang),pr=q.x*a.x+q.y*a.y+q.z*a.z,tw=new Q(a.x*pr,a.y*pr,a.z*pr,q.w).normalize(),sw=tw.clone().invert().multiply(q);/* q = talocrural · subastragalina · mediotarsiana */
  const S=o.jn.slice(-1),fl=S==='L'?-1:1,pt=v=>J.pivot.clone().add(new V3(v[0]*fl,v[1],v[2]).multiplyScalar(0.001));
  const toOp=(qq,p,jn)=>{const an=2*Math.acos(Math.min(1,Math.abs(qq.w))),s=Math.sqrt(Math.max(0,1-qq.w*qq.w));let ax=s>1e-6?new V3(qq.x/s,qq.y/s,qq.z/s):new V3(1,0,0);if(qq.w<0)ax.negate();return Object.assign({},o,{jn,ang:an,ax,p,tr:null});};
  if(o.cl){const T=toOp(tw,J.pivot,o.jn);T.tr=o.tr;return {tw:T,sw:toOp(sw,pt(STJ_CL),'subt_'+S),md:toOp(new Q(),J.pivot,'mdt_'+S)};}
  let an=2*Math.atan2(sw.z,sw.w);if(an>Math.PI)an-=2*Math.PI;if(an<-Math.PI)an+=2*Math.PI;
  const q1=new Q().setFromAxisAngle(new V3(STJ_D[0]*fl,STJ_D[1],STJ_D[2]).normalize(),an*STJ_K),T=toOp(tw,J.pivot,o.jn);T.tr=o.tr;
  return {tw:T,sw:toOp(q1,pt(STJ_P),'subt_'+S),md:toOp(q1.clone().invert().multiply(sw),pt(MTJ_P),'mdt_'+S)};}
/* peso de cada pieza en la subastragalina (subt) y en la mediotarsiana (mdt): el del tobillo por la fracción entre los huesos de cada lado */
const FT_FORE=/^(Navicular bone|Cuboid bone|.* cuneiform bone|.* metatarsal bone|Sesamoid bones of foot|.* phalanx of .* finger of foot)$/;
function footW(m,jn){const u=m.userData,S=jn.slice(-1),mid=jn[0]==='m',A=weightsFor(m,'ankle_'+S);if(!A)return null;const en=u.c.en;
  if(BS(u.sys)==='oseo')return (mid?FT_FORE.test(en):en!=='Talus')?A:null;if(u.ach)return mid?null:A;
  const sd=S==='R'?'derecho':'izquierdo',set=re=>{const k='f'+re.source+S;if(BONEH[k])return BONEH[k];const L=meshes.filter(b=>b.userData.c&&BS(b.userData.sys)==='oseo'&&sexOk(b.userData.sys)&&re.test(b.userData.c.en)&&b.userData.c.side===sd);return L.length?BONEH[k]=boneHash(L):null;};
  const R=u.rest||m.geometry.attributes.position.array,n=R.length/3,W=new Float32Array(n),T=bsdf('Talus',S),C=bsdf('Calcaneus',S),D=set(mid?FT_FORE:/^Calcaneus$/),N=mid?null:set(FT_FORE),pz=JOINTS['ankle_'+S].pivot.z;if(!T||!C||!D||!N&&!mid)return A;let any=false;
  for(let i=0;i<n;i++){if(A[i]<0.002)continue;const x=R[i*3],y=R[i*3+1],z=R[i*3+2],d=bsdfAt(T,x,y,z),c=mid?bsdfAt(C,x,y,z):null;let a=Math.max(0,d===null?0.035:d),t;if(mid)a=Math.min(a,Math.max(0,c===null?0.035:c));
    /* la distancia al otro lado solo se busca cerca de la articulación: desde los dedos, la búsqueda tardaba decenas de segundos en total */
    if(a>(mid?0.03:0.016)||(mid&&z<pz-0.005))t=mid&&z<pz?0:1;else{const p=[x,y,z],b=N?Math.min(D(p),N(p)):D(p);t=(a/(a+b+1e-6)-0.15)/0.7;t=t<0?0:t>1?1:t*t*(3-2*t);
      if(!mid){/* lejos del astrágalo, el tejido sigue al pie */let f=(a-0.004)/0.012;f=f<0?0:f>1?1:f;t+=(1-t)*f;}}
    W[i]=A[i]*t;if(W[i]>0.002)any=true;}
  return any?W:null;}
/* ───── Contacto final con los huesos (rodilla, codo y antebrazo) ─────
   En la postura ya colocada, los puntos que quedan más cerca del hueso que en reposo (como mucho, la holgura de la tabla, en m) salen por su distancia con
   signo, y lo que se mueven se reparte entre sus vecinos; los que el grafo fija a un hueso no se mueven. Los que
   están a más de 3 mm de profundidad (hasta 6), o cerca del centro de un hueso fino, salen cada vez menos: ahí no está claro por qué lado salir y
   saltaban de un lado a otro. Actúa desde el primer grado. En la
   rodilla, antes empezaba de golpe a los 80° y tomaba la normal del vértice de hueso más cercano: los isquiotibiales saltaban hasta 18 mm
   de un grado a otro y salían picos. [articulaciones, huesos con las articulaciones que los mueven, piezas, holgura, profundidades entre las que deja
   de empujar: 3–6 mm; en la rodilla, 8–16, porque el fémur y la tibia son gruesos] */
const BP_A=[['Humerus',['sc','acr','shoulder']],['Ulna',['sc','acr','shoulder','elbow']],['Radius',['sc','acr','shoulder','elbow','fore']]],BP_T=[[['knee'],[['Femur',['hip']],['Tibia',['hip','knee']],['Fibula',['hip','knee']]],/^((Semimembranosus|Semitendinosus) muscle|(Long|Short) head of biceps femoris)$/,0.0008,[0.008,0.016]],
 [['elbow','fore'],BP_A,/^Anconeus muscle$/,0.004],/* sus triángulos son grandes: con menos holgura, el cóndilo los atravesaba */
 [['elbow','fore'],BP_A,
  /^(Brachioradialis muscle|Brachialis muscle|(Long|Short) head of biceps brachii|(Superficial|Deep) head of pronator teres|(Long|Lateral|Medial) head of triceps brachii|Supinator|Pronator quadratus|(Humeral|Ulnar) head of extensor carpi ulnaris|(Humero-ulnar|Radial) head of flexor digitorum superficialis|Flexor digitorum profundus)$/,0.0008],
 /* pasan bajo la clavícula y sobre ella, y su grafo no la tiene en cuenta */
 [['sc'],[['Clavicle',['sc']]],/^(Serratus anterior muscle|Descending part of trapezius muscle)$/,0.0008]],BP_R={knee:['kn'],elbow:['el','fo'],sc:['sh']};
function bonePushW(Q,K,FR,first){const {F,o}=K.cl,L=K.L;for(let b=0;b<F.length;b++){const f=F[b],c=o[b],m=FR[b+1],w=K.w[b];for(let q=0;q<L.length;q++){const i=L[q];if(!first&&!w[i])continue;const k=i*3,dx=Q[k]-m[9],dy=Q[k+1]-m[10],dz=Q[k+2]-m[11],x=m[0]*dx+m[3]*dy+m[6]*dz,y=m[1]*dx+m[4]*dy+m[7]*dz,z=m[2]*dx+m[5]*dy+m[8]*dz,d=bsdfAt(f,x,y,z);
      if(first){let t=d===null?1:(d-Math.min(0,c[i])+K.pf[1])/(K.pf[1]-K.pf[0]);t=t<=0?0:t>=1?1:t*t*(3-2*t);if(t&&d!==null&&d<c[i]){const e=f.h*0.5,g=(p,r)=>(p??d)-(r??d),l=Math.hypot(g(bsdfAt(f,x+e,y,z),bsdfAt(f,x-e,y,z)),g(bsdfAt(f,x,y+e,z),bsdfAt(f,x,y-e,z)),g(bsdfAt(f,x,y,z+e),bsdfAt(f,x,y,z-e)))/(2*e);let v=(l-0.35)/0.5;t*=v<=0?0:v>=1?1:v*v*(3-2*v);}w[i]=t;}if(d===null||d>=c[i]||!w[i])continue;KXO[0]=x;KXO[1]=y;KXO[2]=z;gxOut(f,c[i]);const ex=(KXO[0]-x)*w[i],ey=(KXO[1]-y)*w[i],ez=(KXO[2]-z)*w[i];Q[k]+=m[0]*ex+m[1]*ey+m[2]*ez;Q[k+1]+=m[3]*ex+m[4]*ey+m[5]*ez;Q[k+2]+=m[6]*ex+m[7]*ey+m[8]*ez;}}}
function bcData(m,F,hg,pf){const u=m.userData;if(u.bp&&u.bp.g===m.geometry&&u.bp.F0===F[0])return u.bp;const R=u.rest||m.geometry.attributes.position.array,n=R.length/3,o=F.map(f=>{const a=new Float32Array(n);for(let i=0;i<n;i++){const d=f&&bsdfAt(f,R[i*3],R[i*3+1],R[i*3+2]);a[i]=d==null?hg:Math.min(d,hg);}return a;});
  return u.bp={pf,g:m.geometry,F0:F[0],cl:{F,o,fr:F.map((f,k)=>k+1),T:null},w:F.map(()=>new Float32Array(n))};}
/* los bucles del contacto, en funciones pequeñas: dentro de boneContact (muy grande), el primer contacto se ejecutaba a veces sin optimizar
   y tardaba unos 300 ms */
function bcCopia(A,B,L){for(let k=0;k<L.length;k++){const o=L[k]*3;A[o]=B[o];A[o+1]=B[o+1];A[o+2]=B[o+2];}}
function bcMueve(Q,P,L){for(let k=0;k<L.length;k++){const o=L[k]*3;if(Q[o]!==P[o]||Q[o+1]!==P[o+1]||Q[o+2]!==P[o+2])return true;}return false;}
function bcResta(A,Q,P,L){for(let k=0;k<L.length;k++){const o=L[k]*3;A[o]=Q[o]-P[o];A[o+1]=Q[o+1]-P[o+1];A[o+2]=Q[o+2]-P[o+2];}}
function bcSuma(Q,P,A,L){for(let k=0;k<L.length;k++){const o=L[k]*3;Q[o]=P[o]+A[o];Q[o+1]=P[o+1]+A[o+1];Q[o+2]=P[o+2]+A[o+2];}}
function bcMedia(A,B,L,kq,NB){for(let q=0;q<kq.length;q++){const i=L[q]*3,l=NB[kq[q]];let x=0,y=0,z=0;for(let j=0;j<l.length;j++){const b=l[j]*3;x+=A[b];y+=A[b+1];z+=A[b+2];}const f=0.7/(l.length||1);B[i]=0.3*A[i]+f*x;B[i+1]=0.3*A[i+1]+f*y;B[i+2]=0.3*A[i+2]+f*z;}}
function boneContact(touched,ops){const pr=ops.filter(o=>!/_(R|L)$/.test(o.jn)).map(o=>o.jn);for(const [J,BN,RE,hg,pf=[0.003,0.006]] of BP_T)for(const S of ['R','L']){if(GXL&&BP_R[J[0]].some(r=>GXL.has(r+S)))continue;if(!ops.some(o=>J.some(j=>o.jn===j+'_'+S))||(J[0]==='elbow'&&ops.some(o=>o.rep&&o.jn==='shoulder_'+S)))continue;/* en la marcha y la sentadilla el codo apenas se dobla */const F=BN.map(b=>bsdf(b[0],S));if(F.some(f=>!f))continue;let FR=null;
    for(const m of touched){const u=m.userData,c=u.c;if(!c||c.side!==(S==='R'?'derecho':'izquierdo')||BS(u.sys)!=='muscular'||!RE.test(c.en)||!m.geometry.index)continue;
      const R=u.rest,n=R.length/3,tp=frxTopo(m),pins=u.gxL||[],K=bcData(m,F,hg,pf);
      const near=J[0]==='elbow'&&!ops.some(o=>o.jn==='fore_'+S)?JOINTS['elbow_'+S].pivot:null/* sin pronación basta con la zona del codo */,bx=J[0]==='sc'&&c.en[0]==='S'?F[0]:null/* del serrato, solo lo que rodea la clavícula: lo demás no llega a tocarla */,ks=(near?'c':'')+pins.map(b=>b.k0).join();if(K.ks!==ks){K.ks=ks;K.fx=new Uint8Array(n);for(const {bd} of pins)for(let i=0;i<n;i++)if(bd.pin[i])K.fx[i]=1;K.q=Int32Array.from(tp.ids.map((i,k)=>k).filter(k=>{const i=tp.ids[k]*3;return !K.fx[tp.ids[k]]&&(!near||(R[i]-near.x)**2+(R[i+1]-near.y)**2+(R[i+2]-near.z)**2<0.0121)&&(!bx||R[i]>bx.x0-0.03&&R[i]<bx.x0+bx.NX*bx.h+0.03&&R[i+1]>bx.y0-0.03&&R[i+1]<bx.y0+bx.NY*bx.h+0.03&&R[i+2]>bx.z0-0.03&&R[i+2]<bx.z0+bx.NZ*bx.h+0.03);}));K.L=Int32Array.from(K.q,k=>tp.ids[k]);}
      if(!FR)FR=[null].concat(BN.map(b=>{const set=new Set(pr.concat(b[1].map(j=>j+'_'+S))),t=chainXf(ops,set,0,0,0),x=chainXf(ops,set,1,0,0).sub(t),y=chainXf(ops,set,0,1,0).sub(t),z=chainXf(ops,set,0,0,1).sub(t);return [x.x,y.x,z.x,x.y,y.y,z.y,x.z,y.z,z.z,t.x,t.y,t.z];}));
      const pa=m.geometry.attributes.position,P=pa.array;if(BPQ.length<n*3){BPQ=new Float64Array(n*3);BPA=new Float64Array(n*3);BPB=new Float64Array(n*3);}const Q=BPQ,L=K.L;bcCopia(Q,P,tp.ids);
      let A=BPA,B=BPB;bonePushW(Q,K,FR,true);if(!bcMueve(Q,P,L))continue;
      A.fill(0,0,n*3);B.fill(0,0,n*3);
      for(let r=0;r<4;r++){if(r)bonePushW(Q,K,FR,false);bcResta(A,Q,P,L);
        for(let it=0;it<(r<3?3:1);it++){bcMedia(A,B,L,K.q,tp.NB);const t=A;A=B;B=t;}
        bcSuma(Q,P,A,L);}
      for(let i=0;i<n;i++){const q=tp.rep[i];if(q!==i){const o=q*3;P[i*3]=Q[o];P[i*3+1]=Q[o+1];P[i*3+2]=Q[o+2];}}bcCopia(P,Q,tp.ids);
      pa.needsUpdate=true;m.geometry.computeBoundingSphere();}}}
let BPQ=new Float64Array(0),BPA=BPQ,BPB=BPQ;
/* dorsal ancho y redondo mayor con el brazo elevado: el vientre no puede despegarse del tórax como una cortina.
   Cada punto guarda su distancia de reposo a la parrilla costal (costillas, esternón, hueso coxal); al deformar, la
   holgura permitida crece solo cerca del húmero (pliegue axilar posterior) y el resto se devuelve contra el tronco. */
const LH_MUS=/^(Latissimus dorsi|Teres major) muscle$/,LH_BONE=/(rib|^Costal cartilage|sternum|^Hip bone$)/i;
function latHug(touched,ops){const sides=[...new Set(ops.filter(o=>/^shoulder_/.test(o.jn)&&o.ang>0.45).map(o=>o.jn.endsWith('_L')?'izquierdo':'derecho'))];if(!sides.length)return;
  /* rendimiento: la búsqueda del punto de costilla más cercano se hace UNA vez, en reposo; en cada fotograma solo se mide
     la distancia a ese mismo punto (ya movido si el tronco se mueve) */
  for(const side of sides){LH_B[side]=LH_B[side]||meshes.filter(m=>{const c=m.userData.c;return c&&/oseo/.test(m.userData.sys||'')&&LH_BONE.test(c.en)&&(c.side===side||!c.side);});const bones=LH_B[side];if(!bones.length)continue;
    for(const m of touched){const u=m.userData,c=u.c;if(!c||c.side!==side||u.sys!=='muscular'||u.gxOn||!LH_MUS.test(c.en)||!u.rest)continue;
      const R=u.rest,n=R.length/3,P=m.geometry.attributes.position.array;
      if(!u.lhD0||u.lhD0.length!==n){const cs=0.04,H=new Map(),key=(x,y,z)=>((Math.floor(x/cs)*73856093)^(Math.floor(y/cs)*19349663)^(Math.floor(z/cs)*83492791));
        bones.forEach((b,bi)=>{const a=b.userData.rest||b.geometry.attributes.position.array;for(let i=0;i<a.length;i+=6){const k=key(a[i],a[i+1],a[i+2]);let L=H.get(k);if(!L)H.set(k,L=[]);L.push(a[i],a[i+1],a[i+2],bi,i);}});
        u.lhD0=new Float32Array(n);u.lhA=new Int32Array(n*2);
        for(let i=0;i<n;i++){const x=R[i*3],y=R[i*3+1],z=R[i*3+2],fx=Math.floor(x/cs),fy=Math.floor(y/cs),fz=Math.floor(z/cs);let bd=1e9,ab=-1,ai=0;
          for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++)for(let d=-1;d<=1;d++){const L=H.get(((fx+a)*73856093)^((fy+b)*19349663)^((fz+d)*83492791));if(!L)continue;for(let t=0;t<L.length;t+=5){const q=(L[t]-x)**2+(L[t+1]-y)**2+(L[t+2]-z)**2;if(q<bd){bd=q;ab=L[t+3];ai=L[t+4];}}}
          u.lhD0[i]=ab<0?-1:Math.sqrt(bd);u.lhA[i*2]=ab;u.lhA[i*2+1]=ai;}}
      const W=weightsFor(m,'shoulder_'+(side==='izquierdo'?'L':'R'));let ch=0;
      for(let i=0;i<n;i++){const d0=u.lhD0[i];if(d0<0)continue;const w=W?W[i]:0;const free=w>0.85?1:w<0.25?0:(w-0.25)/0.6;if(free>=1)continue;
        const B=bones[u.lhA[i*2]].geometry.attributes.position.array,j=u.lhA[i*2+1],qx=B[j],qy=B[j+1],qz=B[j+2];
        const x=P[i*3],y=P[i*3+1],z=P[i*3+2],dx=x-qx,dy=y-qy,dz=z-qz,d=Math.sqrt(dx*dx+dy*dy+dz*dz);const allow=d0+0.006+free*free*0.07;if(d<=allow)continue;
        const k=allow/d;P[i*3]=qx+dx*k;P[i*3+1]=qy+dy*k;P[i*3+2]=qz+dz*k;ch++;}
      if(ch){m.geometry.attributes.position.needsUpdate=true;m.geometry.computeVertexNormals();m.geometry.computeBoundingSphere();}}}}
const LH_B={};
/* ───── Partes blandas alrededor de una articulación: grafo elástico ─────
   Cada músculo (o grupo contiguo: las tres partes del deltoides, las tres del pectoral mayor) se representa con unas decenas de nodos
   repartidos por su superficie. Los que están en el origen y en la inserción van fijos a su hueso; los demás buscan la forma que
   menos deforma el tejido (cada nodo conserva, girada, la disposición de sus vecinos) sin entrar en los huesos ni en el tórax. Cada punto de la malla sigue el giro y el desplazamiento de sus nodos cercanos: el alargamiento se reparte por
   todo el músculo y los músculos rodean la cabeza humeral. El resultado depende solo de la postura, nunca de la anterior.
   Antes cada punto tomaba su peso de una rejilla por cercanía: en la axila, puntos vecinos seguían a huesos distintos y la malla se rasgaba.
   GX_T: [nombre, piezas, n.º de nodos, fijaciones, opciones]. Cada fijación es [hueso, distancia máxima (mm; 99 = todo lo que cumpla la
   condición), condición, piezas a las que se aplica]; las coordenadas de las condiciones son mm desde el centro glenohumeral (x lateral,
   y arriba, z delante), iguales en los dos lados. Huesos: T tronco (vértebras, pelvis y occipital), E esternón y cartílagos, R costillas, W serrato posterior
   inferior (el dorsal que lo cubre no se desplaza: si no, asomaba a través de él),
   C clavícula, S escápula, H húmero. Opciones: y, altura por debajo de la cual todo va con un marco (yb; si falta, el húmero); Y, altura a partir de la cual no hay nodos; cap, grosor que se conserva por capas (m); fam, piezas que se apoyan en el resto
   sin ir unidas a él (el serrato bajo el dorsal ancho: aristas más débiles, mallas separadas y sin contacto con el húmero); nc, sin contacto
   con la clavícula; th, separación del tórax que se conserva (m; -1, sin contacto: el subclavio está entre la clavícula y la 1.ª costilla, dentro del contorno
   torácico, y el empuje lo plegaba); fh, familia que sí conserva el contacto con el húmero (el redondo mayor, que tenía
   pocos nodos propios y se plegaba con el brazo arriba); fl, familia sin contacto con el primer hueso de la región (el gemelo superior, tan corto que el
   fémur lo plegaba); tn, el contacto con el tórax solo en los nodos (el contorno va a saltos de 1 cm y 2° y, aplicado punto a punto, arrugaba la malla); inv, fascias que siguen la forma del grupo;
   rec, músculo recto, cuyo tendón de
   origen pivota sobre el hueso */
const GX_REG={
 /* p: articulación que da el origen de coordenadas; j: cadena de articulaciones, de la más próxima al tronco a la más lejana; m: las que mueven cada marco;
    b: huesos que se evitan y el marco de cada uno; N: marco de cada letra */
 sh:{p:'shoulder',j:['sc','acr','shoulder'],m:[null,[],['sc'],['sc','acr'],['sc','acr','shoulder']],b:[['Humerus',4],['Scapula',3],['Clavicle',2]],N:{T:1,E:1,R:1,W:1,C:2,S:3,H:4},th:1},
 /* codo: H húmero, U cúbito, A radio (se mueve con el cúbito) */
 el:{p:'elbow',j:['elbow'],m:[null,[],['elbow']],b:[['Humerus',1],['Ulna',2],['Radius',2]],N:{H:1,U:2,A:2}},
 /* pronación y supinación: antes de flexionar el codo; H húmero y U cúbito están quietos y Q radio gira */
 fo:{p:'elbow',j:['fore'],m:[null,[],['fore']],b:[['Ulna',1],['Radius',2]],N:{H:1,U:1,Q:2}},
 /* cadera: T pelvis y sacro, M fémur */
 hi:{p:'hip',j:['hip'],m:[null,[],['hip']],b:[['Femur',2],['Hip bone',1]],N:{T:1,M:2}},
 /* rodilla: M fémur, N tibia, L peroné y K rótula (su movimiento es el del aparato extensor, no el de la articulación) */
 kn:{p:'knee',j:['knee'],m:[null,[],['knee'],['rot']],b:[['Femur',1],['Tibia',2],['Fibula',2]],N:{M:1,N:2,L:2,K:3}}};
const GX_T=[
 ['delt',/^(Clavicular|Acromial|Scapular spinal) part of deltoid muscle$/,120,[['C',4],['S',4,(x,y,z)=>y>18||z<-34],['H',4,(x,y)=>y<-72]],{th:0.016,inv:/^Deltoid fascia$/}],
 ['supra',/^Supraspinatus muscle$/,50,[['S',4,x=>x<-22],['H',4,x=>x>12]],{}],
 ['infra',/^Infraspinatus muscle$/,70,[['S',4,x=>x<-26],['H',4,x=>x>12]],{}],
 ['tmin',/^Teres minor muscle$/,45,[['S',4,x=>x<-24],['H',4,x=>x>12]],{}],
 ['subs',/^Subscapularis muscle$/,70,[['S',4,x=>x<-30],['H',4,x=>x>-8]],{tn:1}],
 ['cora',/^Coracobrachialis muscle$/,45,[['S',4.5],['H',4]],{rec:1}],
 ['bsh',/^Short head of biceps brachii$/,45,[['S',4.5],['H',99,(x,y)=>y<-115]],{y:-135,rec:1}],
 ['blo',/^Long head of biceps brachii$/,45,[['S',4.5,x=>x<-21],['H',99,(x,y)=>y<-14||x>2]],{y:-60}],
 ['tri',/^Long head of triceps brachii$/,50,[['S',4.5],['H',99,(x,y)=>y<-130]],{y:-150}],
 ['lat',/^(Latissimus dorsi|Teres major|Serratus anterior) muscle$/,330,[['T',6,0,/^L/],['W',8,(x,y)=>y<-205,/^L/],['R',4,(x,y)=>y<-190,/^L/],['S',4,0,/^[LT]/],['H',4,0,/^[LT]/],['S',4,x=>x<-80,/^Se/],['R',4,(x,y,z)=>y<10&&z>(y>-20?0:22),/^Se/]],{fam:[/^Serratus/,/^Teres/],fh:2,nc:1}],
 ['pec',/^((Sternocostal|Clavicular) head|Abdominal part) of pectoralis major muscle$/,120,[['E',5],['C',4],['H',4]],{th:0.016,tn:1,inv:/^Pectoral fascia$/}],
 ['rom',/^Rhomboid (major|minor) muscle$/,70,[['T',99,x=>x<-163],['S',4]],{tn:1}],
 ['trap',/^(Ascending|Descending|Transverse) part of trapezius muscle$/,130,[['T',99,x=>x<-163],['T',5],['S',4],['C',4]],{nc:1}],
 ['lev',/^Levator scapulae$/,45,[['T',5],['S',4]],{}],
 ['pmin',/^Pectoralis minor muscle$/,50,[['R',4,(x,y,z)=>y<-70||z>85],['S',4.5]],{inv:/^Clavipectoral fascia$/}],
 ['omo',/^Omohyoid muscle$/,40,[['T',99,x=>x<-118],['S',4.5]],{nc:1,th:-1}],
 ['subc',/^Subclavius muscle$/,40,[['E',4,x=>x<-130],['R',4,x=>x<-130],['C',2.5,x=>x>-112]],{nc:1,th:-1}],
 ['cap',/^(Articular capsule of glenohumeral joint|(Superior|Middle|Inferior) glenohumeral ligament|Coracohumeral ligament)$/,110,[['S',4,x=>x<-19],['H',4,(x,y,z)=>0.65*y-0.7*x-0.3*z<-10||(z>15&&x>-10)]],{}],
 /* flexores y extensores del antebrazo: cada músculo es una familia (no van unidos, pero se agrupan para mantener la proximidad de las mallas) */
 ['tric',/^(Long|Lateral|Medial) head of triceps brachii$/,210,[['H',99,(x,y)=>y>125],['U',4.5],['H',3.5,(x,y)=>y>40]],{reg:'el',Y:130,cap:0.02}],
 ['anc',/^Anconeus muscle$/,40,[['H',2.5,(x,y)=>y>8],['U',4,(x,y)=>y<-30]],{reg:'el',rec:1}],
 ['capc',/^Articular capsule of elbow joint$/,90,[['H',3.5,(x,y)=>y>14||x<-24],['U',3.5,(x,y)=>y<-8],['A',3.5,(x,y)=>y<-8]],{reg:'el'}],
 /* origen epicondíleo de los extensores: solo el tramo que cruza el codo */
 ['exc',/^(Extensor carpi radialis brevis|Extensor digitorum|Extensor digiti minimi|Humeral head of extensor carpi ulnaris|Supinator)$/,130,[['H',4],['U',99,(x,y)=>y<-65],['U',3.5,(x,y)=>y<-16,/^Sup/],['A',3.5,(x,y)=>y<-25,/^Sup/]],{reg:'el',y:-110,yb:2,cap:0.014,fam:[/brevis/,/digitorum/,/minimi/,/ulnaris/,/^Sup/]}],
 /* origen epitroclear de los flexores: igual, solo el tramo que cruza el codo */
 ['fxc',/^(Superficial head of pronator teres|Flexor carpi radialis|Palmaris longus muscle|Humeral head of flexor carpi ulnaris|Humero-ulnar head of flexor digitorum superficialis)$/,130,[['H',4],['U',99,(x,y)=>y<-90]],{reg:'el',rec:1,y:-110,yb:2,cap:0.014,fam:[/teres/,/radialis/,/Palmaris/,/ulnaris/,/superficialis/]}],
 /* músculos cortos de la cadera (aductores cortos, pectíneo y rotadores profundos) */
 ['cad',/^(Pectineus|Adductor (brevis|minimus)|Quadratus femoris|(Superior|Inferior) gemellus|Obturator (externus|internus)|Piriformis)( muscle)?$/,320,[['T',2.5,x=>x<20],['M',4,x=>x>36,/gemellus|^Pir/],['M',4,x=>x>30,/^Quad|externus/],['M',4,x=>x>27,/internus/],['M',4,(x,y)=>y<-45,/^(Pect|Add)/]],{reg:'hi',k:5,fl:5,fam:[/^Pect/,/brevis/,/minimus/,/^Quad/,/^Sup/,/^Inf/,/externus/,/internus/,/^Pir/]}],
 ['ilp',/^(Iliacus muscle|Psoas major)$/,200,[['T',3,(x,y)=>y>25],['M',4,(x,y)=>y<-35]],{reg:'hi',k:5}],
 /* el tensor y el tracto iliotibial, unidos: si no, el tensor se encogía a un tercio con la cadera flexionada */
 ['tfl',/^(Tensor fasciae latae|Iliotibial tract)$/,140,[['T',4,(x,y)=>y>70],['M',99,(x,y)=>y<-110]],{reg:'hi',k:5,y:-140,yb:2}],
 ['gem',/^((Medial|Lateral) head of gastrocnemius|Plantaris muscle)$/,150,[['M',4],['N',99,(x,y)=>y<-125]],{reg:'kn',rec:1,y:-150,yb:2,fam:[/^Medial/,/^Lateral/,/^Plantaris/]}],
 ['pop',/^Popliteus muscle$/,50,[['M',4,x=>x>25],['N',4]],{reg:'kn'}],
 ['capk',/^Articular capsule of knee joint$/,130,[['K',5],['M',3,(x,y)=>y>2],['N',3.5,(x,y)=>y<-25]],{reg:'kn'}],
 ['flex',/^((Superficial|Deep) head of pronator teres|(Humeral|Ulnar) head of flexor carpi ulnaris|Humero-ulnar head of flexor digitorum superficialis|Flexor digitorum profundus|Flexor carpi radialis|Palmaris longus muscle)$/,255,
  [['H',4],['U',4,(x,y)=>y>-120,/ulnaris|profundus/],['U',4,(x,y)=>y>-40,/superficialis|teres/],['Q',4,(x,y)=>y<-90,/teres/],['Q',99,(x,y)=>y<-222]],{reg:'fo',rec:1,k:5,fam:[/^Radial/,/teres/,/ulnaris/,/superficialis/,/profundus/,/radialis/,/Palmaris/]}],
 ['fdr',/^Radial head of flexor digitorum superficialis$/,30,[['Q',99]],{reg:'fo'}],/* nace del radio y gira entera con él */
 ['ext',/^(Extensor carpi radialis (longus|brevis)|Brachioradialis muscle|Extensor digitorum|Extensor digiti minimi|(Humeral|Ulnar) head of extensor carpi ulnaris|Abductor pollicis longus|Extensor pollicis brevis)$/,270,
  [['H',99,(x,y)=>y>0,/^Brachio/],['H',4,0,/^Ext|^(Hum|Uln)/],['U',4,(x,y)=>y>-200&&y<-60,/ulnaris/],['U',3.5,(x,y)=>y>-150,/pollicis/],['Q',3.5,(x,y)=>y>-190,/pollicis/],['Q',99,(x,y)=>y<-250,/ulnaris/],['Q',99,(x,y)=>y<-220,/^(?!.*ulnaris)/]],
  {reg:'fo',k:5,fam:[/radialis/,/^Brachio/,/digitorum$/,/minimi/,/ulnaris/,/Abductor/,/brevis$/]}],
 ['fpl',/^Flexor pollicis longus$/,50,[['Q',4,(x,y)=>y>-190],['Q',99,(x,y)=>y<-222]],{reg:'fo'}],
 ['sup',/^Supinator$/,70,[['H',3.5],['U',3],['Q',3,(x,y)=>y<-60]],{reg:'fo'}],
 ['pq',/^Pronator quadratus$/,40,[['U',3.5,x=>x<27],['Q',3.5,x=>x>42]],{reg:'fo'}],
 ['iom',/^Interosseous membrane of forearm$/,140,[['U',1.5],['Q',1.5]],{reg:'fo'}]];
/* Piel, nervios, vasos, ganglios y bolsas del hombro: cada punto sigue a los nodos de los músculos que tiene cerca y el reparto se suaviza
   sobre la malla. En la piel, cada región sigue solo a los músculos del brazo o solo a los del tronco (en reposo están a pocos milímetros)
   y todas las regiones se tratan como una sola malla. Lo que está dentro del tórax no se mueve, y lo del brazo va con el húmero */
const GX_PA=/^((Anterior|Posterior) region of arm|(Medial|Lateral) bicipital groove)$/,GX_PT=/^((Deltoid|Pectoral|Mammary|Inframammary|Scapular|Infrascapular|Interscapular|Presternal|Vertebral|Hypochondriac) region|Deltopectoral triangle|Infraclavicular fossa|Triangle of auscultation|Lateral region of (thorax|neck)|Posterior region of neck|(Greater|Lesser) supraclavicular fossa)$/;
const GX_PG=['delt','bsh','blo','tri','cora','lat','pec','trap','infra','subs','pmin','tmin','supra'],GX_PN=[5,1,9];/* brazo, los cinco primeros; tronco, el deltoides y de 'lat' a 'infra'; los conductos, todos */
const GX_TUB=/^(nervioso_periferico|arterial|venoso|linfatico|bolsas)$/;
const GX_ANY=new Map();/* ¿alguna entrada usa esta pieza? (por nombre, una vez) */
function gxAny(en){let v=GX_ANY.get(en);if(v===undefined)GX_ANY.set(en,v=GX_PA.test(en)||GX_PT.test(en)||GX_T.some(t=>t[1].test(en)||(t[4].inv&&t[4].inv.test(en))));return v;}
const GX_B={T:/^(Vertebra .*|Atlas|Axis|Sacrum|Hip bone|Occipital bone)$/,E:/^(Body of sternum|Manubrium of sternum|Xiphoid process|Costal cartilage .*)$/,R:/ rib$/,C:/^Clavicle$/,S:/^Scapula$/,H:/^Humerus$/,U:/^Ulna$/,Q:/^Radius$/,A:/^Radius$/,M:/^Femur$/,N:/^Tibia$/,L:/^Fibula$/,K:/^Patella$/,W:/^Serratus posterior inferior/};
const gxReg=T=>GX_REG[T[4].reg||'sh'];const GX={};let GX_IT=1,GX_FW=0.2,GX_KC=8,GX_RW=6;
function gxHash(S,k){const key='gx'+k+S;if(BONEH[key])return BONEH[key];const sd=S==='R'?'derecho':'izquierdo',re=GX_B[k],cs=0.006,H=new Map();let n=0;
  for(const m of meshes){const c=m.userData.c;if(!c||!sexOk(m.userData.sys)||!(k==='W'?/^muscular$/:/^(oseo|articular)$/).test(BS(m.userData.sys))||!re.test(c.en)||(c.side&&c.side!==sd))continue;if(k==='R'&&/^Costal cartilage/.test(c.en))continue;
    const a=m.userData.rest||m.geometry.attributes.position.array;for(let i=0;i<a.length;i+=3){const q=Math.floor(a[i]/cs)+','+Math.floor(a[i+1]/cs)+','+Math.floor(a[i+2]/cs);let l=H.get(q);if(!l)H.set(q,l=[]);l.push(a[i],a[i+1],a[i+2]);n++;}}
  if(!n)return null;
  return BONEH[key]=(x,y,z)=>{let b=1;const X=Math.floor(x/cs),Y=Math.floor(y/cs),Z=Math.floor(z/cs);for(let i=-1;i<2;i++)for(let j=-1;j<2;j++)for(let l=-1;l<2;l++){const L=H.get((X+i)+','+(Y+j)+','+(Z+l));if(L)for(let t=0;t<L.length;t+=3){const d=(L[t]-x)**2+(L[t+1]-y)**2+(L[t+2]-z)**2;if(d<b)b=d;}}return Math.sqrt(b)*1000;};}
/* marco al que va fijo un punto en reposo (0 libre; 1 el de la base, y los siguientes según GX_REG) */
function gxAtt(S,T,x,y,z,en){const g=gxReg(T),c=JOINTS[g.p+'_'+S].pivot,fl=S==='R'?-1:1,X=(x-c.x)*fl*1e3,Y=(y-c.y)*1e3,Z=(z-c.z)*1e3;let b=0,bd=1;
  for(const [k,d,f,re] of T[3]){if((re&&!re.test(en))||(f&&!f(X,Y,Z)))continue;if(d>50){b=g.N[k];break;}const h=gxHash(S,k);if(!h)continue;const v=h(x,y,z)/d;if(v<bd){bd=v;b=g.N[k];}}return b;}
const gxFam=(T,en)=>T[4].fam?T[4].fam.findIndex(r=>r.test(en))+1:0;
/* por partes: trabaja con una copia de las posiciones, porque las de una pieza que aún no se ha movido pueden cambiar entre dos tandas */
function* gxBuildGen(S,T,list){const V=[],A=[],fm=[],g=gxReg(T),c=JOINTS[g.p+'_'+S].pivot,RR=list.map(m=>m.userData.rest||m.geometry.attributes.position.array.slice());let nq=0;
  for(let h=0;h<list.length;h++){const m=list[h],R=RR[h];for(const i of frxTopo(m).ids){if(++nq%300===0)yield;const y=R[i*3+1];const h=(y-c.y)*1e3;if((T[4].y&&h<T[4].y)||h>(T[4].Y||1e9))continue;V.push([R[i*3],y,R[i*3+2]]);fm.push(gxFam(T,m.userData.c.en));A.push(gxAtt(S,T,R[i*3],y,R[i*3+2],m.userData.c.en));}}
  const nv=V.length,N=Math.min(T[2],nv),D=new Float32Array(nv).fill(9),id=[];
  /* muestreo por el punto más lejano: primero una parte en las fijaciones y luego por toda la pieza */
  const add=i=>{id.push(i);for(let j=0;j<nv;j++){const d=(V[i][0]-V[j][0])**2+(V[i][1]-V[j][1])**2+(V[i][2]-V[j][2])**2;if(d<D[j])D[j]=d;}};
  const far=f=>{let b=-1,bd=1e-9;for(let j=0;j<nv;j++)if(D[j]>bd&&(!f||A[j])){bd=D[j];b=j;}return b;};
  for(let q=0;q<N*0.3;q++){const j=far(1);if(j<0)break;add(j);if(q%16===15)yield;}while(id.length<N){const j=far(0);if(j<0)break;add(j);if(id.length%16===0)yield;}
  /* un músculo fino puede quedarse casi sin nodos en un grupo grande: al menos 14 por familia */
  if(T[4].fam)for(let f=0;f<=T[4].fam.length;f++){let k=0;for(const i of id)if(fm[i]===f)k++;for(;k<14;k++){let b=-1,bd=1e-9;for(let j=0;j<nv;j++)if(fm[j]===f&&D[j]>bd){bd=D[j];b=j;}if(b<0)break;add(b);}}
  const n=id.length,X0=new Float64Array(n*3),B=new Uint8Array(n),fa=new Uint8Array(n);let sp=0;id.forEach((i,q)=>{X0.set(V[i],q*3);B[q]=A[i];fa[q]=fm[i];});for(let j=0;j<nv;j++)sp=Math.max(sp,D[j]);sp=Math.sqrt(sp);
  const dist=(a,b)=>Math.hypot(X0[a*3]-X0[b*3],X0[a*3+1]-X0[b*3+1],X0[a*3+2]-X0[b*3+2]),E=[],seen=new Set();
  for(let a=0;a<n;a++){const L=[];for(let b=0;b<n;b++)if(b!==a)L.push([dist(a,b),b]);L.sort((p,q)=>p[0]-q[0]);L.forEach(([d,b],q)=>{if(q<6||(d<1.9*sp&&q<14)){const k=a<b?a*1000+b:b*1000+a;if(!seen.has(k)&&!(B[a]&&B[b]&&B[a]!==B[b])){seen.add(k);E.push([a,b,fa[a]===fa[b]?1:GX_FW]);}}});}
  /* fracción entre origen (0) e inserción (1): solución armónica sobre el grafo. Donde crece deprisa (el tendón, más estrecho que el
     vientre) se concentraría el alargamiento: ahí se refuerzan las aristas, hasta que crece a un ritmo parecido en todo el músculo */
  /* un nodo libre junto al hueso y rodeado de nodos fijos a él también va fijo: si quedaba suelto, el contacto podía pasarlo al otro lado
     de la diáfisis y la malla hacía un pico (tríceps de la mujer a 150°) */
  {const nx=Array.from({length:n},()=>[]);for(const [a,b] of E)if(fa[a]===fa[b]){nx[a].push(b);nx[b].push(a);}
    for(let i=0;i<n;i++){if(B[i]||nx[i].length<3)continue;const c=new Map();for(const j of nx[i])if(B[j])c.set(B[j],(c.get(B[j])||0)+1);for(const [k,v] of c){if(v<nx[i].length*0.6)continue;let d=9;g.b.forEach(([b,fr])=>{if(fr!==k)return;const F=bsdf(b,S),q=F&&bsdfAt(F,X0[i*3],X0[i*3+1],X0[i*3+2]);if(q!=null&&q<d)d=q;});if(d<0.008)B[i]=k;}}}
  const t=new Float64Array(n),s=new Float64Array(n),w=new Float64Array(n),top=B.reduce((a,b)=>Math.max(a,b),0),low=B.reduce((a,b)=>b?Math.min(a,b):a,9);for(let i=0;i<n;i++)t[i]=B[i]?(B[i]-low)/Math.max(1,top-low):0.5;
  const harm=(t,N)=>{for(let it=0;it<N;it++){s.fill(0);w.fill(0);for(const [a,b,g] of E){if(fa[a]!==fa[b])continue;s[a]+=g*t[b];s[b]+=g*t[a];w[a]+=g;w[b]+=g;}for(let i=0;i<n;i++)if(!B[i]&&w[i])t[i]=s[i]/w[i];}};
  for(let r=0;r<=GX_RW;r++){yield;harm(t,r?200:600);
    if(r===GX_RW)break;s.fill(0);w.fill(0);for(const [a,b] of E){if(fa[a]!==fa[b])continue;const d=dist(a,b),v=Math.abs(t[a]-t[b])/Math.max(d,1e-4);s[a]+=v*v;s[b]+=v*v;w[a]++;w[b]++;}
    const Q=[];for(let i=0;i<n;i++){s[i]=Math.sqrt(s[i]/(w[i]||1));if(!B[i])Q.push(s[i]);}Q.sort((x,y)=>x-y);const md=Q[Q.length>>1]||1;
    for(const q of E)if(fa[q[0]]===fa[q[1]])q[2]=Math.max(0.4,Math.min(10,q[2]*Math.sqrt(Math.max(0.3,Math.min(4,(s[q[0]]+s[q[1]])/2/md)))));}
  /* y la fracción de cada articulación de la cadena que le llega a cada nodo: 0 donde su hueso no la sigue y 1 donde sí */
  const tau={};for(const jn of g.j){const q=tau[jn]=new Float64Array(n);let a=0,b=0;for(let i=0;i<n;i++){const v=B[i]?(g.m[B[i]].includes(jn)?1:0):NaN;if(v===1)a=1;if(v===0)b=1;q[i]=v;}for(let i=0;i<n;i++)if(q[i]!==q[i])q[i]=a&&b?t[i]:a;if(a&&b)harm(q,400);yield;}
  const fr=[];for(let i=0;i<n;i++)if(!B[i])fr.push(i);
  const nf=fr.length,K=T[4].k||(T[4].rec?2:GX_KC),e=new Int32Array(E.length*2);E.forEach((q,i)=>{e[i*2]=q[0];e[i*2+1]=q[1];});
  const ew=Float64Array.from(E,q=>q[2]),I=yield* gxInvGen(n,B,e,ew,K),G={n,fa,g,tau,top,ew,X0,B,t,fr:Int32Array.from(fr),nf,I,K,e,sp,cl:null};
  G.f=gxDirF(n,fa,e,X0,t);
  G.rec=T[4].rec;
  G.cl=gxClear(S,X0,n,T,i=>fa[i],0.014);return G;}
/* dirección de la fibra en cada nodo: hacia donde crece t (también para un grafo guardado, ppGrafoGen) */
function gxDirF(n,fa,e,X0,t){const f=new Float64Array(n*3),dist=(a,b)=>Math.hypot(X0[a*3]-X0[b*3],X0[a*3+1]-X0[b*3+1],X0[a*3+2]-X0[b*3+2]);
  for(let q=0;q<e.length;q+=2){const a=e[q],b=e[q+1];if(fa[a]!==fa[b])continue;const d=dist(a,b),v=(t[b]-t[a])/(d*d+1e-9);for(let k=0;k<3;k++){const w=v*(X0[b*3+k]-X0[a*3+k]);f[a*3+k]+=w;f[b*3+k]+=w;}}
  for(let i=0;i<n;i++){const l=Math.hypot(f[i*3],f[i*3+1],f[i*3+2])||1;for(let k=0;k<3;k++)f[i*3+k]/=l;}return f;}
/* matriz del grafo (aristas e con su peso ew, nodos libres los de B=0, K en la diagonal) y su inversa (simétrica y definida positiva) por
   Gauss-Jordan: se calcula una vez. Aparte, para repetirla igual con un grafo guardado (ppGrafoGen) */
function* gxInvGen(n,B,e,ew,K){const ix=new Int32Array(n).fill(-1);let nf=0;for(let i=0;i<n;i++)if(!B[i])ix[i]=nf++;const M=new Float64Array(nf*nf);
  for(let k=0;k<ew.length;k++){const a=e[k*2],b=e[k*2+1],g=ew[k],p=ix[a],q=ix[b];if(p>=0)M[p*nf+p]+=g;if(q>=0)M[q*nf+q]+=g;if(p>=0&&q>=0){M[p*nf+q]-=g;M[q*nf+p]-=g;}}for(let p=0;p<nf;p++)M[p*nf+p]+=K;
  const I=new Float64Array(nf*nf);for(let p=0;p<nf;p++)I[p*nf+p]=1;for(let p=0;p<nf;p++){if(p%24===23)yield;const d=1/M[p*nf+p];for(let q=0;q<nf;q++){M[p*nf+q]*=d;I[p*nf+q]*=d;}for(let r=0;r<nf;r++){if(r===p)continue;const f=M[r*nf+p];if(!f)continue;for(let q=0;q<nf;q++){M[r*nf+q]-=f*M[p*nf+q];I[r*nf+q]-=f*I[p*nf+q];}}}
  return I;}
/* holgura de reposo con cada hueso (como mucho 8 mm con el húmero, porque los triángulos largos cortan su cabeza, 14 mm los nodos, que están más separados, 5 mm con la escápula y 3 mm con la clavícula) y con el tórax */
function gxClear(S,X,n,Tg,fa,hm){const g=gxReg(Tg),nc=Tg[4].nc,F=g.b.map((b,k)=>nc&&k===2?null:bsdf(b[0],S)),T=g.th&&(hm||!Tg[4].tn)?stcInit():null,o=[];F.forEach((f,k)=>{const a=new Float32Array(n),mx=g.p==='knee'?(hm?0.012:0.006):g.p==='elbow'&&g.j[0]==='elbow'?(hm?0.012:0.008):!g.th?(hm?0.005:0.003):k===1?0.005:k?0.003:hm||0.008;for(let i=0;i<n;i++){const d=f?bsdfAt(f,X[i*3],X[i*3+1],X[i*3+2]):null;a[i]=!k&&(g.th?fa(i)&&fa(i)!==Tg[4].fh:fa(i)&&fa(i)===Tg[4].fl)?-1:d===null?mx:Math.min(d,mx);}o.push(a);});
  const a=new Float32Array(n);for(let i=0;i<n;i++)a[i]=T?Math.min(Tg[4].th||0.004,gxThx(T.map,X[i*3],X[i*3+1],X[i*3+2])):-1;o.push(a);if(Tg[4].cap){/* capa: la distancia al hueso más cercano, la misma para todos. Así el tendón conserva su grosor al pasar de un hueso a otro */
    for(let i=0;i<n;i++){let d=Tg[4].cap;for(const f of F){const q=f&&bsdfAt(f,X[i*3],X[i*3+1],X[i*3+2]);if(q!=null&&q<d)d=q;}F.forEach((f,k)=>{o[k][i]=d;});}}
  return {F,T,o,fr:g.b.map(b=>b[1])};}
/* separación del contorno torácico, interpolada (stcG va a saltos de 1 cm y 2°) */
function gxThx(M,x,y,z0){const z=z0-M.zc,fy=(y-M.y0)/STC_DY,ft=Math.atan2(x,z)*180/Math.PI/STC_DT,iy=Math.floor(fy),it=Math.floor(ft);if(iy<0||iy>=M.NY-1)return 1;const u=fy-iy,v=ft-it,a=((it%M.NT)+M.NT)%M.NT,b=(a+1)%M.NT,R=M.R,q=iy*M.NT,p=q+M.NT;if(R[q+a]<0||R[q+b]<0||R[p+a]<0||R[p+b]<0)return 1;
  return Math.sqrt(x*x+z*z)-((R[q+a]*(1-v)+R[q+b]*v)*(1-u)+(R[p+a]*(1-v)+R[p+b]*v)*u);}
/* como sdfPush, pero en el centro de un hueso fino (donde la salida cambia de lado) el empuje se anula poco a poco: ningún punto salta */
function gxOut(F,b){const e=F.h*0.5;for(let k=0;k<2;k++){const x=KXO[0],y=KXO[1],z=KXO[2],d=bsdfAt(F,x,y,z);if(d===null||d>=b)return;
    const gx=(bsdfAt(F,x+e,y,z)??d)-(bsdfAt(F,x-e,y,z)??d),gy=(bsdfAt(F,x,y+e,z)??d)-(bsdfAt(F,x,y-e,z)??d),gz=(bsdfAt(F,x,y,z+e)??d)-(bsdfAt(F,x,y,z-e)??d),l=Math.sqrt(gx*gx+gy*gy+gz*gz);if(l<1e-7)return;
    const s=Math.max(0,Math.min(1,(l/(2*e)-0.05)/0.4)),q=Math.min(b-d,0.01)*s/l;KXO[0]+=gx*q;KXO[1]+=gy*q;KXO[2]+=gz*q;}}
/* saca de los huesos y del tórax los puntos L de P que estén más cerca que en reposo */
function gxPush(P,L,nl,cl,FR,soft){for(let b=0;b<cl.F.length;b++){const F=cl.F[b],c=cl.o[b],m=FR[cl.fr[b]];if(!F)continue;for(let q=0;q<nl;q++){const i=L?L[q]:q,k=i*3,dx=P[k]-m[9],dy=P[k+1]-m[10],dz=P[k+2]-m[11],x=m[0]*dx+m[3]*dy+m[6]*dz,y=m[1]*dx+m[4]*dy+m[7]*dz,z=m[2]*dx+m[5]*dy+m[8]*dz,d=bsdfAt(F,x,y,z);if(d===null||d>=c[i])continue;
      KXO[0]=x;KXO[1]=y;KXO[2]=z;if(soft)gxOut(F,c[i]);else sdfPush(F,c[i],0.02);const ex=KXO[0],ey=KXO[1],ez=KXO[2];P[k]=m[0]*ex+m[1]*ey+m[2]*ez+m[9];P[k+1]=m[3]*ex+m[4]*ey+m[5]*ez+m[10];P[k+2]=m[6]*ex+m[7]*ey+m[8]*ez+m[11];}}
  if(cl.T){const M=cl.T.map,c=cl.o[cl.F.length];for(let q=0;q<nl;q++){const i=L?L[q]:q,k=i*3,g=gxThx(M,P[k],P[k+1],P[k+2]);if(g>=c[i])continue;const x=P[k],z=P[k+2]-M.zc,r=Math.hypot(x,z),f=(r+Math.min(c[i]-g,0.03))/r;P[k]=x*f;P[k+2]=M.zc+z*f;}}}
/* movimiento de la rótula en la fracción f del giro de la rodilla, con la misma tabla que el aparato extensor (PAT_K) */
function gxPat(ops,f){const o=ops[0],a=o.ang*(f===undefined?1:f);let th=2*Math.atan2(o.ax.x*Math.sin(a/2),Math.cos(a/2));if(th>Math.PI)th-=2*Math.PI;const r=patRow(th*180/Math.PI,0),T=patT(r[1],r[2],r[3]),p=o.p;
  return Object.assign([1,0,0,0,T.c,-T.s,0,T.s,T.c,kxDx({ax:o.ax,ang:a}),p.y+T.ty-p.y*T.c+p.z*T.s,p.z+T.tz-p.y*T.s-p.z*T.c],{q:new Q().setFromAxisAngle(new V3(1,0,0),T.A)});}
/* matriz (9 + traslación) de cada hueso: 1 tronco, 2 clavícula, 3 escápula, 4 húmero. «f» es la fracción del giro */
const _gxq=new Q(),_gxq2=new Q(),_gxv=new V3();
function gxMat(ops,names,f){if(names[0]==='rot')return gxPat(ops,f);const q=new Q(),p=new V3();for(const o of ops){if(!names.includes(o.jn.split('_')[0]))continue;_gxq.setFromAxisAngle(o.ax,o.ang*(f===undefined?1:f));q.premultiply(_gxq);p.sub(o.p).applyQuaternion(_gxq).add(o.p);}
  const e=new THREE.Matrix4().makeRotationFromQuaternion(q).elements;return Object.assign([e[0],e[4],e[8],e[1],e[5],e[9],e[2],e[6],e[10],p.x,p.y,p.z],{q});}
/* el giro del húmero respecto a la escápula se separa en torsión sobre su eje largo y balanceo: con el brazo arriba el giro único ronda
   los 180°, cambia de sentido entre un grado y el siguiente y los músculos saltaban al otro lado del hueso */
function gxSplit(o,S){const a=JOINTS['shoulder_'+S].long,q=new Q().setFromAxisAngle(o.ax,o.ang);let d=q.x*a.x+q.y*a.y+q.z*a.z;if(q.w<0){q.set(-q.x,-q.y,-q.z,-q.w);d=-d;}
  const tw=new Q(a.x*d,a.y*d,a.z*d,q.w),l=tw.length();if(l<1e-6)return [o];tw.normalize();const sw=q.clone().multiply(tw.clone().invert()),f=g=>{if(g.w<0)g.set(-g.x,-g.y,-g.z,-g.w);const an=2*Math.acos(Math.min(1,g.w)),s=Math.sqrt(Math.max(0,1-g.w*g.w));return {jn:o.jn,p:o.p,ang:an,ax:s>1e-6?new V3(g.x/s,g.y/s,g.z/s):new V3(1,0,0)};};
  return [f(tw),f(sw)];}
/* la postura se alcanza por etapas desde el reposo (fracciones fijas de cada giro): así cada músculo rodea siempre el hueso por el mismo
   lado, y al cambiar un grado la forma cambia poco. En cada etapa se parte de la anterior más lo que avanza la mezcla de giros */
/* GX_SV: mientras el hombro se mueve, menos vueltas (con las mismas etapas); al quedarse quieto, deform se repite con MUS_HQ y todas */
let GX_ST=[[0.3,8],[0.55,8],[0.8,8],[1,22]],GX_SV=[[0.3,1],[0.55,1],[0.8,1],[1,26]];
/* gxSolve por partes (gxSolveG cede entre iteraciones): así las posturas fijas se pueden preparar entre fotogramas (kpWarm) */
function gxSolve(G,S,sp,sig){const g=gxSolveG(G,S,sp,sig);let r;do r=g.next();while(!r.done);return r.value;}
function* gxSolveG(G,S,sp,sig){if(G.sig===sig)return G;const ops=sp(),ST=MUS_HQ||sig[0]==='f'?GX_ST:GX_SV;const {n,X0,B,t,fr,nf,I,K,e,ew,cl}=G;let FR=null;
  const X=new Float64Array(n*3),q=new Float64Array(n*4),V=new Float64Array(n*3),tau=G.tau;
  /* forma inicial: cada nodo toma la fracción t de los giros que hay entre su origen y el húmero */
  const tq=ops.map(o=>tau[o.jn.split('_')[0]]),seed=f=>{FR=G.g.m.map(l=>l&&gxMat(ops,l,f));
   for(let i=0;i<n;i++){if(B[i]){const m=FR[B[i]],x=X0[i*3],y=X0[i*3+1],z=X0[i*3+2];X[i*3]=m[0]*x+m[1]*y+m[2]*z+m[9];X[i*3+1]=m[3]*x+m[4]*y+m[5]*z+m[10];X[i*3+2]=m[6]*x+m[7]*y+m[8]*z+m[11];q[i*4]=m.q.x;q[i*4+1]=m.q.y;q[i*4+2]=m.q.z;q[i*4+3]=m.q.w;continue;}
    _gxq2.identity();_gxv.set(X0[i*3],X0[i*3+1],X0[i*3+2]);for(let k=0;k<ops.length;k++){const o=ops[k],w=tq[k][i];if(!w)continue;_gxq.setFromAxisAngle(o.ax,o.ang*f*w);_gxq2.premultiply(_gxq);_gxv.sub(o.p).applyQuaternion(_gxq).add(o.p);}
    const k=i*3,x=_gxv.x,y=_gxv.y,z=_gxv.z;if(f===ST[0][0]){X[k]=x;X[k+1]=y;X[k+2]=z;q[i*4]=_gxq2.x;q[i*4+1]=_gxq2.y;q[i*4+2]=_gxq2.z;q[i*4+3]=_gxq2.w;}else{X[k]+=x-V[k];X[k+1]+=y-V[k+1];X[k+2]+=z-V[k+2];}V[k]=x;V[k+1]=y;V[k+2]=z;}};
  /* aristas de reposo. Donde la fibra queda corta, el músculo se contrae: sus aristas se acortan a lo largo de la fibra y se ensanchan a
     través de ella (si no, la malla se doblaba sobre sí misma, como una tela). L: acortamiento de cada nodo, suavizado con sus vecinos */
  const ne=e.length/2,EX=new Float64Array(ne*3),L=new Float64Array(n).fill(1),Ld=new Float64Array(n),Ln=new Float64Array(n),Fq=G.f;let cut=false;
  for(let k=0;k<ne;k++)for(let a=0;a<3;a++)EX[k*3+a]=X0[e[k*2+1]*3+a]-X0[e[k*2]*3+a];
  const rest=()=>{Ld.fill(0);Ln.fill(0);for(let k=0;k<ne;k++){if(ew[k]<=GX_FW)continue;const i=e[k*2],j=e[k*2+1];for(const h of [i,j]){const f=h*3,r=h*9,fx=Rm[r]*Fq[f]+Rm[r+1]*Fq[f+1]+Rm[r+2]*Fq[f+2],fy=Rm[r+3]*Fq[f]+Rm[r+4]*Fq[f+1]+Rm[r+5]*Fq[f+2],fz=Rm[r+6]*Fq[f]+Rm[r+7]*Fq[f+1]+Rm[r+8]*Fq[f+2];
      const u=(X0[j*3]-X0[i*3])*Fq[f]+(X0[j*3+1]-X0[i*3+1])*Fq[f+1]+(X0[j*3+2]-X0[i*3+2])*Fq[f+2],v=(X[j*3]-X[i*3])*fx+(X[j*3+1]-X[i*3+1])*fy+(X[j*3+2]-X[i*3+2])*fz;Ld[h]+=u*v;Ln[h]+=u*u;}}
    for(let i=0;i<n;i++)L[i]=Ln[i]>1e-12?Math.max(0.35,Math.min(1.1,Ld[i]/Ln[i])):1;
    for(let it=0;it<3;it++){Ld.fill(0);Ln.fill(0);for(let k=0;k<ne;k++){const i=e[k*2],j=e[k*2+1];if(ew[k]<=GX_FW)continue;Ld[i]+=L[j];Ld[j]+=L[i];Ln[i]++;Ln[j]++;}for(let i=0;i<n;i++)if(Ln[i])L[i]=0.4*L[i]+0.6*Ld[i]/Ln[i];}
    cut=false;for(let i=0;i<n;i++){if(L[i]>0.98)L[i]=1;else cut=true;}
    for(let k=0;k<ne;k++){const i=e[k*2],j=e[k*2+1],l=ew[k]<=GX_FW?1:(L[i]+L[j])/2,o=k*3;let d=0,q=0;const u=[0,0,0],f=[0,0,0];for(let a=0;a<3;a++){u[a]=X0[j*3+a]-X0[i*3+a];f[a]=(Fq[i*3+a]+Fq[j*3+a])/2;q+=f[a]*f[a];d+=u[a]*f[a];}
      const w=Math.min(1.25,1/Math.sqrt(l)),m=l<1&&q>0.1?(l-w)*d/q:0,g=l<1&&q>0.1?w:1;for(let a=0;a<3;a++)EX[o+a]=u[a]*g+m*f[a];}};
  seed(ST[0][0]);
  const Rm=new Float64Array(n*9),C=new Float64Array(n*9),Y=new Float64Array(n*3),U=new Float64Array(n*3),b=new Float64Array(nf*3),ix=G.ix||(G.ix=(()=>{const a=new Int32Array(n).fill(-1);fr.forEach((i,k)=>a[i]=k);return a;})());
  const rot=i=>{const x=q[i*4],y=q[i*4+1],z=q[i*4+2],w=q[i*4+3],r=i*9;Rm[r]=1-2*(y*y+z*z);Rm[r+1]=2*(x*y-z*w);Rm[r+2]=2*(x*z+y*w);Rm[r+3]=2*(x*y+z*w);Rm[r+4]=1-2*(x*x+z*z);Rm[r+5]=2*(y*z-x*w);Rm[r+6]=2*(x*z-y*w);Rm[r+7]=2*(y*z+x*w);Rm[r+8]=1-2*(x*x+y*y);};
  for(let i=0;i<n;i++)rot(i);
  for(let st=0;st<ST.length;st++){const NI=ST[st][1]*GX_IT*(G.rec?2:1);if(st){seed(ST[st][0]);for(let i=0;i<n;i++)if(B[i])rot(i);}rest();for(let it=0;it<=NI;it++){if(it&1)yield;if(it&&it===NI>>1)rest();
    /* giro de cada nodo libre: el que mejor lleva sus aristas de reposo a las actuales (extracción de Müller, que parte del giro anterior) */
    C.fill(0);for(let k=0;k<e.length;k+=2){const i=e[k],j=e[k+1],o3=(k>>1)*3,ux=EX[o3],uy=EX[o3+1],uz=EX[o3+2],g=ew[k>>1],vx=(X[j*3]-X[i*3])*g,vy=(X[j*3+1]-X[i*3+1])*g,vz=(X[j*3+2]-X[i*3+2])*g;
      for(const h of [i,j]){if(B[h])continue;const r=h*9;C[r]+=vx*ux;C[r+1]+=vx*uy;C[r+2]+=vx*uz;C[r+3]+=vy*ux;C[r+4]+=vy*uy;C[r+5]+=vy*uz;C[r+6]+=vz*ux;C[r+7]+=vz*uy;C[r+8]+=vz*uz;}}
    for(let f=0;f<nf;f++){const i=fr[f],r=i*9;for(let s=0;s<3;s++){let ox=0,oy=0,oz=0,dt=0;for(let c=0;c<3;c++){const rx=Rm[r+c],ry=Rm[r+3+c],rz=Rm[r+6+c],ax=C[r+c],ay=C[r+3+c],az=C[r+6+c];ox+=ry*az-rz*ay;oy+=rz*ax-rx*az;oz+=rx*ay-ry*ax;dt+=rx*ax+ry*ay+rz*az;}
        const g=1/(Math.abs(dt)+1e-9);ox*=g;oy*=g;oz*=g;const w=Math.sqrt(ox*ox+oy*oy+oz*oz);if(w<1e-5)break;const h=Math.min(w,1)/2,sn=Math.sin(h)/w,ax=ox*sn,ay=oy*sn,az=oz*sn,aw=Math.cos(h),o=i*4,bx=q[o],by=q[o+1],bz=q[o+2],bw=q[o+3];
        q[o]=aw*bx+ax*bw+ay*bz-az*by;q[o+1]=aw*by-ax*bz+ay*bw+az*bx;q[o+2]=aw*bz+ax*by-ay*bx+az*bw;q[o+3]=aw*bw-ax*bx-ay*by-az*bz;const l=1/Math.hypot(q[o],q[o+1],q[o+2],q[o+3]);q[o]*=l;q[o+1]*=l;q[o+2]*=l;q[o+3]*=l;rot(i);}}
    if(it===NI)break;
    /* contacto por multiplicadores (ADMM): U acumula lo que falta para salir del hueso, así un músculo muy estirado también lo rodea (parámetros numéricos, no tensión ni contacto medidos) */
    for(let f=0;f<nf;f++)for(let a=fr[f]*3,c=a+3;a<c;a++)Y[a]=X[a]+U[a];gxPush(Y,fr,nf,cl,FR);for(let f=0;f<nf;f++)for(let a=0;a<3;a++){const i=fr[f]*3+a;U[i]+=X[i]-Y[i];b[f*3+a]=K*(Y[i]-U[i]);}
    for(let k=0;k<e.length;k+=2){const i=e[k],j=e[k+1],p=ix[i],s=ix[j];if(p<0&&s<0)continue;const o3=(k>>1)*3,ux=EX[o3],uy=EX[o3+1],uz=EX[o3+2],r=(G.rec&&B[i]&&B[i]!==G.top?j:i)*9,h=(G.rec&&B[j]&&B[j]!==G.top?i:j)*9/* el tendón de origen pivota sobre el hueso */,g=ew[k>>1],
      vx=g*((Rm[r]+Rm[h])*ux+(Rm[r+1]+Rm[h+1])*uy+(Rm[r+2]+Rm[h+2])*uz)/2,vy=g*((Rm[r+3]+Rm[h+3])*ux+(Rm[r+4]+Rm[h+4])*uy+(Rm[r+5]+Rm[h+5])*uz)/2,vz=g*((Rm[r+6]+Rm[h+6])*ux+(Rm[r+7]+Rm[h+7])*uy+(Rm[r+8]+Rm[h+8])*uz)/2;
      if(p>=0){b[p*3]-=vx;b[p*3+1]-=vy;b[p*3+2]-=vz;if(s<0){b[p*3]+=g*X[j*3];b[p*3+1]+=g*X[j*3+1];b[p*3+2]+=g*X[j*3+2];}}
      if(s>=0){b[s*3]+=vx;b[s*3+1]+=vy;b[s*3+2]+=vz;if(p<0){b[s*3]+=g*X[i*3];b[s*3+1]+=g*X[i*3+1];b[s*3+2]+=g*X[i*3+2];}}}
    /* de dos en dos filas: la matriz es densa y este producto es lo más caro */
    for(let f=0;f<nf;f+=2){let x=0,y=0,z=0,x2=0,y2=0,z2=0;const o=f*nf,o2=f+1<nf?o+nf:o;for(let g=0,c=0;g<nf;g++,c+=3){const a=I[o+g],a2=I[o2+g],bx=b[c],by=b[c+1],bz=b[c+2];x+=a*bx;y+=a*by;z+=a*bz;x2+=a2*bx;y2+=a2*by;z2+=a2*bz;}
      let i=fr[f]*3;X[i]=x;X[i+1]=y;X[i+2]=z;if(f+1<nf){i=fr[f+1]*3;X[i]=x2;X[i+1]=y2;X[i+2]=z2;}}}}
  /* movimiento de cada nodo: R·p + T */
  const M=new Float64Array(n*12);for(let i=0;i<n;i++){const r=i*9,k=i*12,x=X0[i*3],y=X0[i*3+1],z=X0[i*3+2];for(let a=0;a<9;a++)M[k+a]=Rm[r+a];
    if(cut&&!B[i]&&L[i]<1){const f=i*3,w=Math.min(1.25,1/Math.sqrt(L[i])),q=L[i]-w;for(let a=0;a<9;a+=3){const d=(M[k+a]*Fq[f]+M[k+a+1]*Fq[f+1]+M[k+a+2]*Fq[f+2])*q;for(let c=0;c<3;c++)M[k+a+c]=M[k+a+c]*w+d*Fq[f+c];}}
    for(let a=0;a<3;a++)M[k+9+a]=X[i*3+a]-(M[k+a*3]*x+M[k+a*3+1]*y+M[k+a*3+2]*z);}
  G.M=M;G.FR=FR;G.sig=sig;return G;}
const GX_K=8;
/* nodos y pesos de cada punto de la malla, holguras y puntos fijos */
/* los GX_K+1 nodos más cercanos, ordenados por distancia [d², nodo] */
const _gd=new Float64Array(GX_K+1),_gj=new Int32Array(GX_K+1);
function gxNear(X,fj,x,y,z){let n=0;for(let q=0;q<fj.length;q++){const j=fj[q],k=j*3,dx=X[k]-x,dy=X[k+1]-y,dz=X[k+2]-z,d=dx*dx+dy*dy+dz*dz;if(n>GX_K&&d>=_gd[GX_K])continue;let p=n<=GX_K?n++:GX_K;while(p>0&&_gd[p-1]>d){_gd[p]=_gd[p-1];_gj[p]=_gj[p-1];p--;}_gd[p]=d;_gj[p]=j;}
  const L=[];for(let k=0;k<n;k++)L.push([_gd[k],_gj[k]]);return L;}
function gxBind(m,G,T,S){const u=m.userData,bd0=u.gb&&u.gb[T[0]];if(bd0&&bd0.g===m.geometry&&bd0.G===G)return bd0;if(PP.ok){const P=ppReparto(m,G,T,S);if(P)return (u.gb||(u.gb={}))[T[0]]=P;}const R=u.rest||m.geometry.attributes.position.array,n=R.length/3,J=new Int16Array(n*GX_K),W=new Float32Array(n*GX_K),pin=new Uint8Array(n),X=G.X0,tp=frxTopo(m),en=u.c.en,fam=gxFam(T,en);
  const fj=[];for(let j=0;j<G.n;j++)if(G.fa[j]===fam)fj.push(j);const J9=PP.gen?new Uint16Array(tp.ids.length*(GX_K+1)):null;let q9=0;
  for(const i of tp.ids){const L=gxNear(X,fj,R[i*3],R[i*3+1],R[i*3+2]);const dm=Math.sqrt(L[GX_K][0]);let s=0;if(J9){for(let k=0;k<=GX_K;k++)J9[q9*(GX_K+1)+k]=L[k][1];q9++;}
    for(let k=0;k<GX_K;k++){const w=(1-Math.sqrt(L[k][0])/dm)**2;J[i*GX_K+k]=L[k][1];W[i*GX_K+k]=w;s+=w;}for(let k=0;k<GX_K;k++)W[i*GX_K+k]/=s;pin[i]=T[4].y&&(R[i*3+1]-JOINTS[gxReg(T).p+'_'+S].pivot.y)*1e3<T[4].y?T[4].yb||4:T[4].inv&&T[4].inv.test(en)?0:gxAtt(S,T,R[i*3],R[i*3+1],R[i*3+2],en);}
  for(let i=0;i<n;i++){const r=tp.rep[i];if(r===i)continue;for(let k=0;k<GX_K;k++){J[i*GX_K+k]=J[r*GX_K+k];W[i*GX_K+k]=W[r*GX_K+k];}pin[i]=pin[r];}
  /* vértices sueltos entre vértices fijos a un mismo hueso: también fijos; y los fijos que se quedan solos entre vértices libres, libres */
  const q0=new Map(tp.ids.map((i,q)=>[i,q]));for(let it=0;it<4;it++){const add=[];for(const i of tp.ids){const l=tp.NB[q0.get(i)];if(l.length<3)continue;if(pin[i]){let k=0;for(const j of l)if(pin[j]===pin[i])k++;if(l.length>4&&k<=l.length*0.25)add.push([i,0]);continue;}const c=new Map();for(const j of l)if(pin[j])c.set(pin[j],(c.get(pin[j])||0)+1);for(const [k,v] of c)if(v>=l.length*0.75)add.push([i,k]);}if(!add.length)break;for(const [i,k] of add)pin[i]=k;for(let i=0;i<n;i++)pin[i]=pin[tp.rep[i]];}
  if(J9)PP.gen.reparto.push([m,T[0],G,J9,Uint8Array.from(tp.ids,i=>pin[i])]);
  return (u.gb||(u.gb={}))[T[0]]={g:m.geometry,G,J,W,pin,cl:gxClear(S,R,n,T,()=>fam),tp};}
/* deja en KXM la mezcla de los movimientos de los nodos del punto i */
const KXM=new Float64Array(12);
function gxM(bd,M,i){const J=bd.J,W=bd.W;let a0=0,a1=0,a2=0,a3=0,a4=0,a5=0,a6=0,a7=0,a8=0,a9=0,a10=0,a11=0;for(let k=i*GX_K,e=k+GX_K;k<e;k++){const w=W[k];if(!w)continue;const o=J[k]*12;a0+=w*M[o];a1+=w*M[o+1];a2+=w*M[o+2];a3+=w*M[o+3];a4+=w*M[o+4];a5+=w*M[o+5];a6+=w*M[o+6];a7+=w*M[o+7];a8+=w*M[o+8];a9+=w*M[o+9];a10+=w*M[o+10];a11+=w*M[o+11];}
  KXM[0]=a0;KXM[1]=a1;KXM[2]=a2;KXM[3]=a3;KXM[4]=a4;KXM[5]=a5;KXM[6]=a6;KXM[7]=a7;KXM[8]=a8;KXM[9]=a9;KXM[10]=a10;KXM[11]=a11;}
/* como gxM con dos juegos de matrices a la vez (M1 → KXM, M2 → KXM2), en una sola pasada por los nodos (gxBlend) */
const KXM2=new Float64Array(12);
function gxM2(bd,M1,M2,i){const J=bd.J,W=bd.W;KXM.fill(0);KXM2.fill(0);for(let k=i*GX_K,e=k+GX_K;k<e;k++){const w=W[k];if(!w)continue;const o=J[k]*12;for(let a=0;a<12;a++){KXM[a]+=w*M1[o+a];KXM2[a]+=w*M2[o+a];}}}
/* siempre en el mismo orden: las piezas llegan según termina cada descarga, y el muestreo de nodos (y con él la forma) dependía de eso */
const gxOrd=(a,b)=>a.userData.c.id<b.userData.c.id?-1:a.userData.c.id>b.userData.c.id?1:0;
function* gxGroupGen(T,S){const key=T[0]+S,G0=GX[key];if(G0&&G0.vr===GEOV&&G0.ml===meshes.length)return G0;const sd=S==='R'?'derecho':'izquierdo',list=meshes.filter(x=>x.userData.c&&x.userData.c.side===sd&&sexOk(x.userData.sys)&&/^(muscular|articular)$/.test(BS(x.userData.sys))&&T[1].test(x.userData.c.en)).sort(gxOrd);if(!list.length)return null;
  const gs=list.map(x=>x.geometry.uuid).join();let G=GX[key];if(!G||G.gs!==gs){const sk=PP.ok||PP.gen?ppSysKey():'',N=(PP.ok&&(yield* ppGrafoGen(T,S,list)))||(yield* gxBuildGen(S,T,list));N._sk=sk;/* preparación guardada; _sk: mallas con las que se hizo */G=GX[key];/* si mientras tanto lo ha creado otra llamada, vale ese: las piezas ya están asociadas a él */if(!G||G.gs!==gs){G=GX[key]=N;G.gs=gs;}}G.vr=GEOV;G.ml=meshes.length;return G;}
function gxGroup(T,S){const G=GX[T[0]+S];if(G&&G.vr===GEOV&&G.ml===meshes.length)return G;const g=gxGroupGen(T,S);let r;do r=g.next();while(!r.done);return r.value;}
/* nodos de varios grupos juntos, con sus movimientos en esta postura; 0 es el tronco y 1 el húmero */
function gxPool(S,sp,sig,KN,ch){const Gs=GX_PG.map(k=>gxGroup(GX_T.find(t=>t[0]===k),S));if(Gs.some(g=>!g))return null;let P=GX['nodos'+S];
  if(!P||P.Gs.some((g,i)=>g!==Gs[i])){const off=[];let N=2;for(const g of Gs){off.push(N);N+=g.n;}P=GX['nodos'+S]={Gs,off,M:new Float64Array(N*12),sig:null};}
  if(P.sig!==sig){/* con posturas fijas, la misma mezcla que los músculos */if(KN){Gs.forEach((g,k)=>{gxBlendG(g,S,ch,KN,sig);P.M.set(g.Mb,P.off[k]*12);});P.M.set(Gs[0].FRb[1],0);P.M.set(Gs[0].FRb[4],12);}
    else{const sq=sig.slice(0,sig.lastIndexOf('|'));Gs.forEach((g,k)=>{gxSolve(g,S,sp,sq);P.M.set(g.M,P.off[k]*12);});P.M.set(Gs[0].FR[1],0);P.M.set(Gs[0].FR[4],12);}P.sig=sig;}return P;}
function gxSkin(m,S,sp,sig,out,KN,ch){const u=m.userData,tub=GX_TUB.test(BS(u.sys)),isP=x=>GX_PA.test(x.userData.c.en)||GX_PT.test(x.userData.c.en);if(!m.geometry.index)return null;
  if(tub){if(u.gxFar===undefined){const c=JOINTS['shoulder_'+S].pivot,b=restSph(m);u.gxFar=b.center.distanceTo(c)>b.radius+0.16;}if(u.gxFar||SCAPNV.test(u.c.en)||TRNK_W.test(u.c.en))return null;}else if(!isP(m))return null;
  const N=gxPool(S,sp,sig,KN,ch);if(!N)return null;const list=tub?[m]:meshes.filter(x=>x.userData.sys===u.sys&&x.userData.c&&x.userData.c.side===u.c.side&&isP(x)&&x.geometry.index).sort(gxOrd);
  const gs=list.map(x=>x.geometry.uuid).join(),key=(tub?'tubo'+u.c.id:'piel'+u.sys)+S;let P=GX[key];
  if(!P||P.gs!==gs||P.N!==N){const T=stcInit(),H=new Map(),V=[],cls=[],nb=[],rep=new Map(),c=JOINTS['shoulder_'+S].pivot,fl=S==='R'?-1:1;
    for(const x of list){const R=x.userData.rest||x.geometry.attributes.position.array,n=R.length/3,I=x.geometry.index.array,r=new Int32Array(n),k=tub?3:GX_PA.test(x.userData.c.en)?1:2;
      for(let i=0;i<n;i++){const h=Math.round(R[i*3]*5e3)+','+Math.round(R[i*3+1]*5e3)+','+Math.round(R[i*3+2]*5e3);let q=H.get(h);if(q===undefined){H.set(h,q=V.length);V.push([R[i*3],R[i*3+1],R[i*3+2]]);cls.push(0);nb.push(new Set());}cls[q]|=k;r[i]=q;}
      for(let t=0;t<I.length;t+=3){const a=r[I[t]],b=r[I[t+1]],d=r[I[t+2]];if(a!==b){nb[a].add(b);nb[b].add(a);}if(b!==d){nb[b].add(d);nb[d].add(b);}if(d!==a){nb[d].add(a);nb[a].add(d);}}rep.set(x,r);}
    const nv=V.length,J=new Int16Array(nv*GX_K),W=new Float32Array(nv*GX_K),fx=new Uint8Array(nv);
    for(let q=0;q<nv;q++){const v=V[q],x=(v[0]-c.x)*fl*1e3,y=(v[1]-c.y)*1e3,arm=tub?x>-12-(y+150)*0.13:cls[q]===1;
      if(y<-150&&arm){fx[q]=1;J[q*GX_K]=1;W[q*GX_K]=1;continue;}
      if(tub?y<-215||x<-125||y>85||(T&&gxThx(T.map,v[0],v[1],v[2])<0.002):!(cls[q]&1)&&(y<-240||x<-140||(y>85&&x<-60))){fx[q]=1;W[q*GX_K]=1;continue;}
      const L=[];N.Gs.forEach((g,k)=>{if(!tub&&!((cls[q]&1&&k<GX_PN[0])||(cls[q]&2&&((k>=GX_PN[0]&&k<GX_PN[2])||k<GX_PN[1]))))return;for(let j=0;j<g.n;j++)L.push([(g.X0[j*3]-v[0])**2+(g.X0[j*3+1]-v[1])**2+(g.X0[j*3+2]-v[2])**2,N.off[k]+j]);});
      L.sort((a,b)=>a[0]-b[0]);const dm=Math.sqrt(L[GX_K][0]);let t=0;for(let k=0;k<GX_K;k++){const w=(1-Math.sqrt(L[k][0])/dm)**2;J[q*GX_K+k]=L[k][1];W[q*GX_K+k]=w;t+=w;}for(let k=0;k<GX_K;k++)W[q*GX_K+k]/=t;}
    let e=0,ne=0;for(let q=0;q<nv;q++)for(const j of nb[q]){e+=Math.hypot(V[q][0]-V[j][0],V[q][1]-V[j][1],V[q][2]-V[j][2]);ne++;}
    P=GX[key]={gs,N,M:N.M,V,NB:nb.map(l=>Int32Array.from(l)),J,W,fx,bd:new Map(),sig:null,it:tub?Math.max(8,Math.min(200,Math.round((0.03*ne/(e||1))**2))):8};
    for(const x of list){const r=rep.get(x),n=r.length,j=new Int16Array(n*GX_K),w=new Float32Array(n*GX_K);for(let i=0;i<n;i++)for(let k=0;k<GX_K;k++){j[i*GX_K+k]=J[r[i]*GX_K+k];w[i*GX_K+k]=W[r[i]*GX_K+k];}P.bd.set(x,{J:j,W:w,A:null,tp:{rep:r}});}}
  if(P.sig!==sig){/* la forma suavizada se calcula aparte del detalle (el grosor del nervio o del vaso), que gira con el tejido: si se suaviza todo junto, el conducto se aplasta */
    const n=P.V.length,D=new Float32Array(n*3),Rt=new Float32Array(n*9);for(let q=0;q<n;q++){gxM(P,P.M,q);const v=P.V[q];for(let a=0;a<3;a++)D[q*3+a]=KXM[a*3]*v[0]+KXM[a*3+1]*v[1]+KXM[a*3+2]*v[2]+KXM[9+a];for(let a=0;a<9;a++)Rt[q*9+a]=KXM[a];}
    const keep=q=>!tub&&P.fx[q],sm=(X,w,N)=>{let A=X.slice(),B=X.slice();for(let it=0;it<N;it++){for(let q=0;q<n;q++){const l=P.NB[q],m=l.length;if(!m||keep(q))continue;for(let a=0;a<w;a++){let t=0;for(let j=0;j<m;j++)t+=A[l[j]*w+a];B[q*w+a]=0.5*A[q*w+a]+0.5*t/m;}}const t=A;A=B;B=t;}return A;};
    if(!P.de){const V=Float32Array.from(P.V.flat()),C=sm(V,3,P.it);P.de=V.map((v,k)=>v-C[k]);}
    const A=sm(D,3,P.it),Q=sm(Rt,9,Math.min(P.it,24));
    for(let q=0;q<n;q++){const k=q*9,o=q*3,d0=P.de[o],d1=P.de[o+1],d2=P.de[o+2];if(keep(q)){A[o]=A[o+1]=A[o+2]=0;continue;}
      /* giro: columnas ortonormalizadas */let a0=Q[k],a1=Q[k+3],a2=Q[k+6],l=1/(Math.hypot(a0,a1,a2)||1);a0*=l;a1*=l;a2*=l;let b0=Q[k+1],b1=Q[k+4],b2=Q[k+7];const t=a0*b0+a1*b1+a2*b2;b0-=t*a0;b1-=t*a1;b2-=t*a2;l=1/(Math.hypot(b0,b1,b2)||1);b0*=l;b1*=l;b2*=l;
      A[o]+=a0*d0+b0*d1+(a1*b2-a2*b1)*d2-D[o];A[o+1]+=a1*d0+b1*d1+(a2*b0-a0*b2)*d2-D[o+1];A[o+2]+=a2*d0+b2*d1+(a0*b1-a1*b0)*d2-D[o+2];}
    for(const b of P.bd.values())b.A=A;P.sig=sig;}
  return out(P,P.bd.get(m));}
/* grafos que mueven la pieza en esta postura: como mucho uno por región. own[k]: el que se encarga de la articulación k */
function gxAll(m,ops){const c=m.userData.c;if(!c||!RIG||!(gxAny(c.en)||GX_TUB.test(BS(m.userData.sys))))return null;let own=null;for(const r in GX_REG){const G=gxFor(m,ops,r);if(G){own=own||new Array(ops.length).fill(null);for(const k of G.ch)own[k]=G;}}return own;}
/* corrección fina de una pieza para los movimientos M de sus nodos: los puntos fijos van exactos con su hueso, los que entran en un hueso
   salen, y lo que se mueve se reparte entre vecinos. Devuelve el desplazamiento de cada punto (y deja sus matrices en bd.MM) */
function gxFine(m,bd,M,FR,full){const u=m.userData;const R=u.rest||m.geometry.attributes.position.array,n=R.length/3,{tp,pin,cl}=bd,Y=new Float64Array(n*3),P=new Float64Array(n*3);let A=new Float32Array(n*3),B=new Float32Array(n*3);
    const MM=bd.MM||(bd.MM=new Float32Array(n*12));for(const i of tp.ids){gxM(bd,M,i);MM.set(KXM,i*12);const x=R[i*3],y=R[i*3+1],z=R[i*3+2],f=pin[i]&&FR[pin[i]];for(let a=0;a<3;a++){Y[i*3+a]=KXM[a*3]*x+KXM[a*3+1]*y+KXM[a*3+2]*z+KXM[9+a];if(f)A[i*3+a]=f[a*3]*x+f[a*3+1]*y+f[a*3+2]*z+f[9+a]-Y[i*3+a];}}
    const pos=bd.ps||(bd.ps=tp.ids.map((i,k)=>k).filter(k=>!pin[tp.ids[k]]));bd.fr=bd.fr||Int32Array.from(pos.map(k=>tp.ids[k]));
    const CS=bd.cs||(bd.cs=(()=>{const of=new Int32Array(pos.length+1),nb=[];pos.forEach((k,q)=>{for(const j of tp.NB[k])nb.push(j*3);of[q+1]=nb.length;});return {of,nb:Int32Array.from(nb)};})()),{of,nb}=CS,fr=bd.fr,np=fr.length;
    const smooth=N=>{B.set(A);for(let it=0;it<N;it++){for(let q=0;q<np;q++){const i=fr[q]*3,e0=of[q],e1=of[q+1];let x=0,y=0,z=0;for(let j=e0;j<e1;j++){const b=nb[j];x+=A[b];y+=A[b+1];z+=A[b+2];}const f=0.7/(e1-e0||1);B[i]=0.3*A[i]+f*x;B[i+1]=0.3*A[i+1]+f*y;B[i+2]=0.3*A[i+2]+f*z;}const t=A;A=B;B=t;}};
    const nr=full?4:2;smooth(3);for(let r=0;r<nr;r++){for(let i=0;i<P.length;i++)P[i]=Y[i]+A[i];gxPush(P,bd.fr,bd.fr.length,cl,FR,1);for(const i of bd.fr)for(let a=0;a<3;a++)A[i*3+a]=P[i*3+a]-Y[i*3+a];smooth(r<nr-1?3:1);}
    return A;}
/* picos: lo que un punto se aparta de la media de sus vecinos más de 2,5 mm (y 0,15 aristas) que en reposo, girado con el tejido, se quita */
let GXP=new Float64Array(0),GXQ=GXP;
/* Lt (opcional): lo que cada punto debe apartarse de la media de sus vecinos, en coordenadas del mundo; si no, lo de reposo girado con el tejido */
function gxSpikeT(m,bd){const u=m.userData,R=u.rest||m.geometry.attributes.position.array,{tp}=bd,ids=tp.ids,n=ids.length;
  return bd.sp||(bd.sp=(()=>{const l0=new Float32Array(n*4),of=new Int32Array(n+1),q0=new Map(ids.map((i,k)=>[i,k]));for(let k=0;k<n;k++)of[k+1]=of[k]+tp.NB[k].length;const nb=new Int32Array(of[n]),nk=new Int32Array(of[n]);
    for(let k=0;k<n;k++){const i=ids[k],l=tp.NB[k],v=l.length||1;let x=0,y=0,z=0,e=0;l.forEach((j,c)=>{nb[of[k]+c]=j*3;nk[of[k]+c]=q0.get(j);x+=R[j*3];y+=R[j*3+1];z+=R[j*3+2];e+=Math.hypot(R[j*3]-R[i*3],R[j*3+1]-R[i*3+1],R[j*3+2]-R[i*3+2]);});l0[k*4]=R[i*3]-x/v;l0[k*4+1]=R[i*3+1]-y/v;l0[k*4+2]=R[i*3+2]-z/v;l0[k*4+3]=0.0025+0.15*e/v;}
    return {l0,of,nb,nk,all:Int32Array.from(ids,(i,k)=>k),mk:new Int32Array(n),st:0};})());}
function gxSpike(m,bd,A,Lt){const u=m.userData,R=u.rest||m.geometry.attributes.position.array,{tp,MM}=bd,ids=tp.ids,n=ids.length;if(GXP.length<R.length){GXP=new Float64Array(R.length);GXQ=new Float64Array(R.length);}const P=GXP,B=GXQ;
  const T=gxSpikeT(m,bd),{l0,of,nb,nk}=T;
  for(let k=0;k<n;k++){const i=ids[k],o=i*3,M=i*12,x=R[o],y=R[o+1],z=R[o+2];P[o]=MM[M]*x+MM[M+1]*y+MM[M+2]*z+MM[M+9]+A[o];P[o+1]=MM[M+3]*x+MM[M+4]*y+MM[M+5]*z+MM[M+10]+A[o+1];P[o+2]=MM[M+6]*x+MM[M+7]*y+MM[M+8]*z+MM[M+11]+A[o+2];}
  let L=T.all;const mv=new Set();for(let it=0;it<5;it++){const C=[];for(let h=0;h<L.length;h++){const k=L[h],a=of[k],b=of[k+1],v=b-a;if(v<3)continue;const i=ids[k],p=i*3,M=i*12,q=k*4;let sx=0,sy=0,sz=0;for(let j=a;j<b;j++){const c=nb[j];sx+=P[c];sy+=P[c+1];sz+=P[c+2];}
      const x=P[p]-sx/v-(Lt?Lt[k*3]:MM[M]*l0[q]+MM[M+1]*l0[q+1]+MM[M+2]*l0[q+2]),y=P[p+1]-sy/v-(Lt?Lt[k*3+1]:MM[M+3]*l0[q]+MM[M+4]*l0[q+1]+MM[M+5]*l0[q+2]),z=P[p+2]-sz/v-(Lt?Lt[k*3+2]:MM[M+6]*l0[q]+MM[M+7]*l0[q+1]+MM[M+8]*l0[q+2]),d=x*x+y*y+z*z;if(d<=l0[q+3]*l0[q+3])continue;
      const f=1-l0[q+3]/Math.sqrt(d);C.push(k);B[p]=P[p]-f*x;B[p+1]=P[p+1]-f*y;B[p+2]=P[p+2]-f*z;}
    if(!C.length)break;T.st++;const N=[];for(const k of C){const p=ids[k]*3;P[p]=B[p];P[p+1]=B[p+1];P[p+2]=B[p+2];mv.add(k);if(T.mk[k]!==T.st){T.mk[k]=T.st;N.push(k);}for(let j=of[k];j<of[k+1];j++){const c=nk[j];if(T.mk[c]!==T.st){T.mk[c]=T.st;N.push(c);}}}L=N;}
  for(const k of mv){const i=ids[k],o=i*3,M=i*12,x=R[o],y=R[o+1],z=R[o+2];A[o]=P[o]-(MM[M]*x+MM[M+1]*y+MM[M+2]*z+MM[M+9]);A[o+1]=P[o+1]-(MM[M+3]*x+MM[M+4]*y+MM[M+5]*z+MM[M+10]);A[o+2]=P[o+2]-(MM[M+6]*x+MM[M+7]*y+MM[M+8]*z+MM[M+11]);}
  return A;}
/* ───── Posturas fijas (codo, antebrazo, rodilla y balanceo del brazo) ─────
   Un músculo muy estirado contra dos huesos tiene varias formas posibles, y un cambio mínimo puede llevar de una a otra: al mover la
   articulación, los puntos saltaban hasta 25 mm de un grado al siguiente. Como aquí la postura depende de uno o dos ángulos, la forma se
   calcula solo en posturas fijas (cada 7,5° y, en la rotación de la rodilla, cada 10°), se guarda respecto al giro repartido de cada nodo
   y se mezclan las vecinas: el resultado es continuo, el reposo es exacto y en cada fotograma no hay que resolver el grafo */
const GX_DA=7.5*Math.PI/180,GX_DB=10*Math.PI/180;
function gxKnots(rg,S,ch){if(ch.length!==1||ch[0].tr||(rg==='sh'&&!ch[0].rep))return null;const o=ch[0],J=JOINTS[o.jn],X=new V3(1,0,0),L=J.long||X,wr=a=>a>Math.PI?a-2*Math.PI:a<-Math.PI?a+2*Math.PI:a;let a=0,b=0,axA=X,YY=new V3(0,1,0);
  if(rg==='sh'){/* marcha y sentadilla: balanceo (x) y apertura (alrededor de la vertical) del brazo, sin cintura escapular */const q=new Q().setFromAxisAngle(o.ax,o.ang),v=X.clone().applyQuaternion(q);if(Math.abs(v.y)>2e-4)return null;b=Math.atan2(-v.z,v.x);const r=new Q().setFromAxisAngle(YY,-b).multiply(q);a=wr(2*Math.atan2(r.x,r.w));}
  else   if(rg==='kn'){const q=new Q().setFromAxisAngle(o.ax,o.ang),v=L.clone().applyQuaternion(q);if(Math.abs(v.x-L.x)>2e-4)return null;a=wr(Math.atan2(v.z,v.y)-Math.atan2(L.z,L.y));const r=new Q().setFromAxisAngle(X,-a).multiply(q);b=wr(2*Math.atan2(r.x*L.x+r.y*L.y+r.z*L.z,r.w));}
  else{if(rg==='fo')axA=L;const d=o.ax.dot(axA);if(Math.abs(d)<0.99999)return null;a=o.ang*Math.sign(d);}
  const op=(a,b)=>{const q=new Q().setFromAxisAngle(axA,a);if(b){if(rg==='sh')q.premultiply(new Q().setFromAxisAngle(YY,b));else q.multiply(new Q().setFromAxisAngle(L,b));}if(q.w<0)q.set(-q.x,-q.y,-q.z,-q.w);const an=2*Math.acos(Math.min(1,q.w)),s=Math.sqrt(Math.max(0,1-q.w*q.w));return {jn:o.jn,p:o.p,ang:an,ax:s>1e-7?new V3(q.x/s,q.y/s,q.z/s):X.clone(),tr:null};};
  const cut=(v,d)=>{const k=Math.floor(v/d+1e-7),f=Math.max(0,v/d-k);return f<1e-5?[[k,1]]:[[k,1-f],[k+1,f]];},out=[];
  for(const [i,w] of cut(a,GX_DA))for(const [j,v] of cut(b,GX_DB))out.push({key:i+','+j,w:w*v,rest:!i&&!j,op:()=>op(i*GX_DA,j*GX_DB)});return out;}
/* Rango articular del hombro (clavícula, escápula y glenohumeral a la vez): el grafo se resuelve solo en posturas fijas del movimiento, cada
   GX_RD grados del parámetro, y se mezclan las dos vecinas como en gxKnots. Resolverlo en cada postura daba una forma con ruido: la cápsula y
   sus ligamentos se apartaban hasta 8 mm de la media de sus vecinas a 0,5° (contacto con la cabeza humeral), y ni las posturas en la GPU
   podían seguirla. rk: {id, at(s) → postura}, lo pone el rango articular (romRK) */
const GX_RD=5;
function gxKnotsR(rk,S,nm){const s=rk.s,k=Math.floor(s/GX_RD+1e-7),f=Math.max(0,s/GX_RD-k),opsAt=j=>{const c=rk.cache||(rk.cache=new Map());let o=c.get(j);if(!o){o=poseOps(rk.at(j*GX_RD)).filter(x=>nm.includes(x.jn)).flatMap(x=>x.jn[1]==='h'?gxSplit(x,S):[x]);c.set(j,o);}return o;};
  /* entre dos posturas fijas, en línea recta. Con una curva cúbica por las cuatro más cercanas (probada) la diferencia con el cálculo directo
     entre posturas fijas era la misma: no es error de interpolación, sino el ruido del propio cálculo directo */
  const L=f<1e-5?[[k,1]]:[[k,1-f],[k+1,f]],r=L.map(([j,w])=>{const o=opsAt(j);return {key:'r'+rk.id+'|'+S+'|'+j,w,rest:!o.length,op:()=>o};});r.sp=true;return r;}
/* prepara entre fotogramas las posturas fijas de los grafos que necesitará la postura A (cada una era una tarea de ~0,5 s a ×6 dentro de deform) */
function* gxWarmGen(A){const ops=poseOps(A);ops.rk=A.rk;for(const rg in GX_REG)for(const S of ['R','L']){const nm=GX_REG[rg].j.map(j=>j+'_'+S),ch=ops.filter(o=>nm.includes(o.jn));if(!ch.length)continue;
    const KN=gxKnots(rg,S,ch)||(rg==='sh'&&ops.rk?gxKnotsR(ops.rk,S,nm):null);if(!KN)continue;
    for(const T of GX_T){if((T[4].reg||'sh')!==rg)continue;const G=GX[T[0]+S];if(!G||G.vr!==GEOV||G.ml!==meshes.length)continue;for(const q of KN)if(!q.rest&&!(G.kn&&G.kn.has(q.key))){yield;yield* gxKnotGen(G,S,q);}}}}
/* giro repartido de cada nodo: el de su hueso si está fijo o, si no, el de cada articulación en su fracción */
function gxSeed(G,ops,FR){const {n,B,tau}=G,P=new Float64Array(n*12),tq=ops.map(o=>tau[o.jn.split('_')[0]]);
  for(let i=0;i<n;i++){if(B[i]){for(let a=0;a<12;a++)P[i*12+a]=FR[B[i]][a];continue;}_gxq2.identity();_gxv.set(0,0,0);for(let k=0;k<ops.length;k++){const o=ops[k],w=tq[k][i];if(!w)continue;_gxq.setFromAxisAngle(o.ax,o.ang*w);_gxq2.premultiply(_gxq);_gxv.sub(o.p).applyQuaternion(_gxq).add(o.p);}
    const {x,y,z,w}=_gxq2,k=i*12;P[k]=1-2*(y*y+z*z);P[k+1]=2*(x*y-z*w);P[k+2]=2*(x*z+y*w);P[k+3]=2*(x*y+z*w);P[k+4]=1-2*(x*x+z*z);P[k+5]=2*(y*z-x*w);P[k+6]=2*(x*z-y*w);P[k+7]=2*(y*z+x*w);P[k+8]=1-2*(x*x+y*y);P[k+9]=_gxv.x;P[k+10]=_gxv.y;P[k+11]=_gxv.z;}
  return P;}
/* una postura fija del grafo y la corrección fina de una pieza en ella: cada una se calcula una vez. Con más de 160 guardadas, se quita la que lleva más tiempo sin usarse */
const gxCap=M=>{if(M.size>160)M.delete(M.keys().next().value);};
function gxKnotG(G,S,q){G.kn=G.kn||new Map();let s=G.kn.get(q.key);if(s){G.kn.delete(q.key);G.kn.set(q.key,s);return s;}const g=gxKnotGen(G,S,q);let r;do r=g.next();while(!r.done);return r.value;}
function* gxKnotGen(G,S,q){G.kn=G.kn||new Map();let s=G.kn.get(q.key);if(s)return s;const n=G.n,o=q.op(),ops=Array.isArray(o)?o:o.jn[1]==='h'?gxSplit(o,S):[o];yield* gxSolveG(G,S,()=>ops,'f'+q.key);const P=gxSeed(G,ops,G.FR),M=G.M.slice(),N=new Float64Array(n*12);
  for(let i=0;i<n;i++){const k=i*12;for(let a=0;a<3;a++){for(let c=0;c<3;c++)N[k+a*3+c]=P[k+a]*M[k+c]+P[k+3+a]*M[k+3+c]+P[k+6+a]*M[k+6+c];N[k+9+a]=P[k+a]*(M[k+9]-P[k+9])+P[k+3+a]*(M[k+10]-P[k+10])+P[k+6+a]*(M[k+11]-P[k+11]);}}
  gxCap(G.kn);G.kn.set(q.key,s={M,N,FR:G.FR,P});return s;}
/* cada punto de la pieza en una postura fija, en el sistema del giro repartido de sus nodos (gxSeed: giros puros que cambian poco a poco con
   la postura) o, si está fijo, en el de su hueso: Y. Y Lp: lo que se aparta de la media de sus vecinos, en ese mismo sistema.
   Antes se guardaba en el sistema de los nodos ya resueltos, y la mezcla de esos nodos puede ser casi singular (en el supraespinoso a 160° de
   abducción, determinante 0,001: el punto quedaba a 40 cm de su sitio en el sistema local y la mezcla de dos posturas lo dejaba fuera).
   Lp solo hace falta para quitar los picos de la mezcla (sp: rango del hombro); sin ella, la sentadilla guardaba 17 MB más */
function gxKnotP(m,bd,s,q,sp){bd.kn=bd.kn||new Map();const d=bd.kn.get(q.key);if(d&&(d.Lp||!sp)){bd.kn.delete(q.key);bd.kn.set(q.key,d);return;}const A0=gxFine(m,bd,s.M,s.FR,true),A=gxSpike(m,bd,A0.slice()),MM=bd.MM;
  const R=m.userData.rest||m.geometry.attributes.position.array,ids=bd.tp.ids,NB=bd.tp.NB,Y=new Float32Array(A.length),Lp=sp?new Float32Array(ids.length*3):null,X=new Float64Array(A.length),T=new Float64Array(12);
  for(const i of ids){const o=i*3,k=i*12;for(let a=0;a<3;a++)X[o+a]=MM[k+a*3]*R[o]+MM[k+a*3+1]*R[o+1]+MM[k+a*3+2]*R[o+2]+MM[k+9+a]+A[o+a];}
  for(let h=0;h<ids.length;h++){const i=ids[h],o=i*3,p=bd.pin[i]&&s.FR[bd.pin[i]];if(p){for(let a=0;a<12;a++)T[a]=p[a];}else{gxM(bd,s.P,i);T.set(KXM);}gxInv3(T,0);
    const x=X[o]-T[9],y=X[o+1]-T[10],z=X[o+2]-T[11];for(let a=0;a<3;a++)Y[o+a]=KXI[a*3]*x+KXI[a*3+1]*y+KXI[a*3+2]*z;
    const l=NB[h],v=l.length;if(!v||!sp)continue;let ex=X[o],ey=X[o+1],ez=X[o+2];for(const j of l){ex-=X[j*3]/v;ey-=X[j*3+1]/v;ez-=X[j*3+2]/v;}for(let a=0;a<3;a++)Lp[h*3+a]=KXI[a*3]*ex+KXI[a*3+1]*ey+KXI[a*3+2]*ez;}
  gxCap(bd.kn);bd.kn.set(q.key,{Y,Lp});}
/* inversa de la parte 3×3 de M desde k (en KXI) */
const KXI=new Float64Array(9);
function gxInv3(M,k){const a=M[k],b=M[k+1],c=M[k+2],d=M[k+3],e=M[k+4],f=M[k+5],g=M[k+6],h=M[k+7],i=M[k+8],A=e*i-f*h,B=f*g-d*i,C=d*h-e*g,t=a*A+b*B+c*C,r=Math.abs(t)>1e-12?1/t:0;
  KXI[0]=A*r;KXI[1]=(c*h-b*i)*r;KXI[2]=(b*f-c*e)*r;KXI[3]=B*r;KXI[4]=(a*i-c*g)*r;KXI[5]=(c*d-a*f)*r;KXI[6]=C*r;KXI[7]=(b*g-a*h)*r;KXI[8]=(a*e-b*d)*r;}
/* movimiento de los nodos del grupo mezclando sus posturas fijas (G.Mb, G.FRb). sig ya lleva el modo y las posturas fijas */
function gxBlendG(G,S,ch,KN,sig){const n=G.n;for(const q of KN)if(!q.rest)gxKnotG(G,S,q);
  if(G.bs!==sig){const FR=G.g.m.map(l=>l&&gxMat(ch,l)),P=gxSeed(G,ch.flatMap(o=>o.jn[1]==='h'?gxSplit(o,S):[o]),FR),M=G.Mb||(G.Mb=new Float64Array(n*12)),N=new Float64Array(12);
    for(let i=0;i<n;i++){const k=i*12;N.fill(0);for(const q of KN){if(q.rest){N[0]+=q.w;N[4]+=q.w;N[8]+=q.w;continue;}const s=G.kn.get(q.key).N;for(let a=0;a<12;a++)N[a]+=q.w*s[k+a];}
      for(let a=0;a<9;a+=3){for(let c=0;c<3;c++)M[k+a+c]=P[k+a]*N[c]+P[k+a+1]*N[3+c]+P[k+a+2]*N[6+c];M[k+9+a/3]=P[k+a]*N[9]+P[k+a+1]*N[10]+P[k+a+2]*N[11]+P[k+9+a/3];}}
    G.FRb=FR;G.Pb=P;G.bs=sig;}
  return G;}
function gxBlend(m,G,bd,S,ch,KN,sig){const u=m.userData;
  const sp0=KN.sp&&KN.length>1;for(const q of KN)if(!q.rest)gxKnotP(m,bd,gxKnotG(G,S,q),q,sp0);
  gxBlendG(G,S,ch,KN,sig);
  /* posición: la mezcla de las Y de cada postura fija, llevada con el giro repartido de esta postura (o con su hueso, si está fijo). En una
     postura fija es exactamente la del cálculo directo. MM (con la que también giran las normales): la mezcla de los nodos, como antes */
  const R=u.rest||m.geometry.attributes.position.array,nv=R.length/3,A=bd.Ab&&bd.Ab.length===nv*3?bd.Ab:(bd.Ab=new Float32Array(nv*3)),MM=bd.MM||(bd.MM=new Float32Array(nv*12)),ids=bd.tp.ids,nk=ids.length,
    Ks=KN.map(q=>[q.w,q.rest?null:bd.kn.get(q.key)]),sp=KN.sp&&KN.length>1,Lw=sp?(bd.Lw&&bd.Lw.length===nk*3?bd.Lw:(bd.Lw=new Float32Array(nk*3))):null,l0=sp?gxSpikeT(m,bd).l0:null,T=new Float64Array(12);
  for(let h=0;h<nk;h++){const i=ids[h],o=i*3,f=bd.pin[i]&&G.FRb[bd.pin[i]];if(f){for(let a=0;a<12;a++)T[a]=f[a];gxM(bd,G.Mb,i);}else{gxM2(bd,G.Mb,G.Pb,i);T.set(KXM2);}MM.set(KXM,i*12);
    let y0=0,y1=0,y2=0,e0=0,e1=0,e2=0;for(const [w,K] of Ks){if(K){y0+=w*K.Y[o];y1+=w*K.Y[o+1];y2+=w*K.Y[o+2];if(sp){e0+=w*K.Lp[h*3];e1+=w*K.Lp[h*3+1];e2+=w*K.Lp[h*3+2];}}else{y0+=w*R[o];y1+=w*R[o+1];y2+=w*R[o+2];if(sp){e0+=w*l0[h*4];e1+=w*l0[h*4+1];e2+=w*l0[h*4+2];}}}
    for(let a=0;a<3;a++){A[o+a]=T[a*3]*y0+T[a*3+1]*y1+T[a*3+2]*y2+T[9+a]-(KXM[a*3]*R[o]+KXM[a*3+1]*R[o+1]+KXM[a*3+2]*R[o+2]+KXM[9+a]);if(sp)Lw[h*3+a]=T[a*3]*e0+T[a*3+1]*e1+T[a*3+2]*e2;}}
  /* rango del hombro entre dos posturas fijas: lo que queda apartado de sus vecinos se quita como en el cálculo directo, pero frente a la mezcla
     de lo que cada punto se aparta de sus vecinos en las posturas fijas (no frente al reposo): en la propia postura fija no cambia nada (con
     gxSpike normal, que no es idempotente, el dorsal ancho se movía hasta 6 mm en ella) */
  if(sp)gxSpike(m,bd,A,Lw);
  bd.A=A;bd.sig=sig;}
function gxFor(m,ops,rg){const u=m.userData,c=u.c,S=c.side==='derecho'?'R':c.side==='izquierdo'?'L':null;if(!S||GXL&&GXL.has(rg+S))return null;const g=GX_REG[rg],nm=g.j.map(j=>j+'_'+S),ch=ops.filter(o=>nm.includes(o.jn));if(!ch.length)return null;
  const bs=BS(u.sys);if(!(GX_TUB.test(bs)||/^(muscular|articular|piel|fascia)$/.test(bs))||g.b.some(b=>!bsdf(b[0],S)))return null;
  const sig=(MUS_HQ?'q':'v')+ch.map(o=>o.jn+[o.ax.x,o.ax.y,o.ax.z,o.ang].map(v=>v.toFixed(6))).join('|'),sp=()=>ch.flatMap(o=>o.jn[1]==='h'?gxSplit(o,S):[o]),out=(G,bd)=>({G,bd,k0:ops.indexOf(ch[0]),ch:ch.map(o=>ops.indexOf(o))});
  /* el resultado depende del modo (posturas fijas mezcladas o cálculo directo): va en la firma. Si no, el que se calculaba antes con la misma
     postura (por ejemplo, la contracción concéntrica, que es directa, y el rango articular, que mezcla) se quedaba */
  const KN=gxKnots(rg,S,ch)||(rg==='sh'&&ops.rk?gxKnotsR(ops.rk,S,nm):null),msig=sig+(KN?'|k'+KN.map(q=>q.key).join(','):'|d');
  if(bs==='piel'||GX_TUB.test(bs))return rg==='sh'?gxSkin(m,S,sp,msig,out,KN,ch):null;
  const T=GX_T.find(t=>(t[4].reg||'sh')===rg&&(bs==='fascia'?t[4].inv&&t[4].inv.test(c.en):t[1].test(c.en)));if(!T)return null;const G=gxGroup(T,S);if(!G)return null;
  const bd=gxBind(m,G,T,S);
  if(KN){if(bd.sig!==msig)gxBlend(m,G,bd,S,ch,KN,msig);return out(G,bd);}
  gxSolve(G,S,sp,sig);
  if(bd.sig!==msig){bd.A=gxSpike(m,bd,gxFine(m,bd,G.M,G.FR,MUS_HQ));bd.sig=msig;}
  return out(G,bd);}
/* ───── Preparación por partes ─────
   Lo que se calcula una sola vez (campos de distancia de los huesos, grafos, reparto de cada pieza, pesos y posturas fijas) se hace en
   tandas cortas, para que la página no se bloquee:
   - gxHold: si faltan muchos pesos, la postura espera a tenerlos y el tiempo de la animación se para (GXH). Después se coloca la de ese momento.
   - gxLater: las regiones sin preparar (hombro, codo…, de cada lado) se colocan solo con sus pesos (GXL: forma provisional, sin grafo ni
     contacto). En la marcha y la sentadilla, una región está lista cuando tiene las posturas fijas de todo el ciclo. Al completarse las que
     hacen falta, la forma cambia con una transición corta (shpSwap).
   Cada dato guardado va con su malla y GXD y GXC guardan una firma (huesos, cuerpo, mallas visibles y su geometría): si cambia algo, la
   tarea en curso se abandona y se vuelve a empezar; lo que ya estaba calculado para las mismas mallas no se repite.
   El cálculo completo (MUS_HQ) no usa nunca la forma provisional */
/* en un equipo lento, entre dos posturas de una animación pasan más de 180 ms: no es que se haya parado */
function musIdle(A0){if(MUS_LAST!==A0)return;if(GXH||currentTab==='mov'&&(playing||gait.on&&gait.play||SQ.on&&SQ.play)){MUS_T=setTimeout(()=>musIdle(A0),180);return;}shpSwap(A0,true);}
let GXW=null,GXL=null,GXLP=null,GXH=null;const GXD={},GXC={};let GXCA=null;
let GXZ=null;
/* piezas de cada región y lado: [pieza, entrada de GX_T] */
function gxParts(){const k=meshes.length+BODY;if(GXZ&&GXZ.k===k)return GXZ.l;const l={};for(const r in GX_REG)for(const S of ['R','L'])l[r+S]=[];
  for(const m of meshes){const c=m.userData.c,bs=c&&BS(m.userData.sys),S=c&&(c.side==='derecho'?'R':c.side==='izquierdo'?'L':'');if(!S||!/^(muscular|articular|fascia)$/.test(bs)||!gxAny(c.en)||!sexOk(m.userData.sys))continue;
    for(const r in GX_REG){const T=GX_T.find(t=>(t[4].reg||'sh')===r&&(bs==='fascia'?t[4].inv&&t[4].inv.test(c.en):t[1].test(c.en)));if(T)l[r+S].push([m,T]);}}
  GXZ={k,l};return l;}
function gxSig(t){let h=BONEV|0;for(const [m] of gxParts()[t])h=(Math.imul(h,31)+m.geometry.id*2+(visibleDeep(m)?1:0))|0;return BODY+BONEV+':'+h;}
/* los hombros, primero: es donde más se aparta la forma provisional */
function gxTags(A){const o=[];for(const r in GX_REG)for(const S of ['R','L'])if(A.some(a=>GX_REG[r].j.some(j=>a.jn===j+'_'+S)))o.push(r+S);return o;}
/* ciclo en marcha (con lo que cambia sus ángulos) o nada */
function gxCyc(){/* con las posturas en la GPU, la marcha y la sentadilla no necesitan las posturas fijas de todo el ciclo (unos 2 min en un móvil lento): las claves piden las suyas al calcularse, como en el rango articular */if(KP.ok&&KP.on)return '';return currentTab!=='mov'?'':SQ.on?'sq'+SQ.depth+JSON.stringify(sqProf()):gait.on?'gait'+gait.pat:'';}
function gxReady(t,cy){const g=gxSig(t);return GXD[t]===g&&(!cy||GXC[t+cy]===g);}
function gxCan(){return currentTab==='mov'&&!!RIG&&!!SKIN&&(SYS.oseo.state==='loaded'||meshes.some(m=>BS(m.userData.sys)==='oseo'));}
/* regiones de esta postura que aún van con la forma provisional */
function gxLater(A){if(!A.length||!gxCan())return null;const cy=gxCyc(),w=gxTags(A).filter(t=>!gxReady(t,cy));if(!w.length)return null;gxRun(w);return new Set(w);}
/* ¿han cambiado las regiones provisionales de la postura que se ve? (una ya está lista, u otra deja de estarlo porque cambian el ciclo o las
   mallas). Entonces se recalcula esa misma postura con la transición y, después, se coloca la nueva: si no, la forma cambiaría de golpe */
function gxCambio(){const A=MUS_LAST;if(KP.show||!A||!A.length||!deformed.size||!gxCan())return false;const cy=gxCyc();return (GXLP?[...GXLP].join():'')!==gxTags(A).filter(t=>!gxReady(t,cy)).join();}
/* pesos que faltan en las piezas visibles para estas articulaciones (las de una región lista no los usan) */
function gxMiss(A){const cy=gxCyc(),jn=[];for(const a of A){jn.push(a.jn);if(/^ankle_/.test(a.jn))jn.push('subt'+a.jn.slice(5),'mdt'+a.jn.slice(5));}
  const ok=new Map();for(const t of gxTags(A))if(gxReady(t,cy))for(const j of GX_REG[t.slice(0,-1)].j)ok.set(j+'_'+t.slice(-1),t);
  const G=new Map();for(const t of new Set(ok.values()))for(const [m] of gxParts()[t]){let s=G.get(m);if(!s)G.set(m,s=new Set());s.add(t);}
  const L=[];for(const m of meshes){const W=m.userData.W;let g;for(const j of jn){if(W&&j in W)continue;if(g===undefined){if(!visibleDeep(m))break;g=G.get(m)||null;}if(g&&g.has(ok.get(j)))continue;L.push([m,j]);}}return L;}
/* huesos cuyo campo de distancias usan los pesos, la rótula, el antebrazo, el pie y los dedos en esta postura; GXX: los que no se pudieron calcular */
const GXX=new Set();
function gxBones(A){const o=new Set();for(const a of A){const x=/^([a-z]+)\d?_([RL])$/.exec(a.jn);if(!x)continue;const [,j,S]=x;for(const b of j==='knee'?['Femur']:/^(elbow|fore|wrist)$/.test(j)?['Radius','Ulna']:j==='ankle'?['Talus','Calcaneus']:[])if(!BSDF[b+S]&&!GXX.has(b+S+BONEV+BODY))o.add(b+S);}
  return [...o].filter(k=>meshes.some(x=>x.userData.c&&x.geometry.index&&x.userData.c.en===k.slice(0,-1)&&x.userData.c.side===(k.endsWith('R')?'derecho':'izquierdo')&&BS(x.userData.sys)==='oseo'&&sexOk(x.userData.sys)));}
function gxHold(A){if(A.length&&gxCan())ppOpen();
  /* sin los pesos de la piel (skinvox) no hay preparación por partes y deform lo calcularía todo de golpe con pesos que después se descartan:
     la postura espera a tenerlos (en un móvil lento, unos segundos de tarea larga) */
  if(A.length&&!MUS_HQ&&!SKIN&&SKIN_P!=='fallo'&&currentTab==='mov'&&RIG){skinFetch();clearTimeout(GXA);GXA=setTimeout(applyPose,150);return true;}if(MUS_HQ||!A.length||!gxCan()||KP.show&&!KP.busy/* dibujando con las claves: todo estaba preparado al empezar, y si cambian las piezas visibles se deja de dibujar así */){GXH=null;return false;}if(BONEV!==BONEV0)boneReset();const B=gxBones(A),L=gxMiss(A);if(!B.length&&L.length<60){GXH=null;return false;}GXH={B,L};gxRun([]);return true;}
function gxWarm(){try{ccWarm();}catch(e){}if(gxCan()){ppOpen();gxRun([]);}}
/* tareas por partes: cada «yield» es un punto donde se puede parar */
function* gxHoldGen({B,L}){yield* ppWaitGen();for(const k of B){if(!BSDF[k])try{yield* bsdfGen(k.slice(0,-1),k.slice(-1));}catch(e){console.error('hueso',k,e);}if(!BSDF[k])GXX.add(k+BONEV+BODY);yield;}for(const [m,j] of L){const u=m.userData;let w=null;try{w=weightsFor(m,j);}catch(e){console.error('pesos',u.c&&u.c.id,j,e);}/* siempre queda guardado: si no, la postura esperaría sin fin */if(!u.W||!(j in u.W))(u.W=u.W||{})[j]=w;yield;}}
function* gxPrepGen(t){yield* ppWaitGen();const r=t.slice(0,-1),S=t.slice(-1),g=gxSig(t);/* el contacto final del codo y el antebrazo usa los tres huesos */for(const b of r==='fo'||r==='el'?['Humerus','Ulna','Radius']:GX_REG[r].b.map(b=>b[0])){if(!BSDF[b+S])yield* bsdfGen(b,S);yield;}
  if(GX_REG[r].th){stcInit();yield;}for(const [m,T] of gxParts()[t]){const G=yield* gxGroupGen(T,S);yield;if(G&&visibleDeep(m)){gxBind(m,G,T,S);yield;}}
  for(const [J,BN,RE,hg,pf=[0.003,0.006]] of BP_T){if(!BP_R[J[0]].includes(r))continue;const F=BN.map(b=>BSDF[b[0]+S]);if(F.some(f=>!f))continue;
    for(const m of meshes){const c=m.userData.c;if(!c||c.side!==(S==='R'?'derecho':'izquierdo')||BS(m.userData.sys)!=='muscular'||!RE.test(c.en)||!m.geometry.index||!visibleDeep(m))continue;frxTopo(m);bcData(m,F,hg,pf);yield;}}
  /* y las posturas fijas de lo que se ve ahora: si no, se calcularían de golpe al pasar a la forma completa. Dos vueltas, porque la postura puede haber cambiado */
  if(!gxCyc())for(let v=0;v<2;v++){const A=MUS_LAST?MUS_LAST.filter(a=>GX_REG[r].j.some(j=>a.jn===j+'_'+S)):[];if(A.length)yield* gxKnotsGen(t,A);}
  if(gxSig(t)===g)GXD[t]=g;}
function* gxKnotsGen(t,A,KN=gxKnots(t.slice(0,-1),t.slice(-1),poseOps(A))){const S=t.slice(-1);if(KN)for(const q of KN)if(!q.rest)for(const [m,T] of gxParts()[t]){if(!visibleDeep(m))continue;const G=gxGroup(T,S);if(!G)continue;const bd=gxBind(m,G,T,S);if(bd.kn&&bd.kn.has(q.key))continue;const s=gxKnotG(G,S,q);yield;gxKnotP(m,bd,s,q);yield;}}
function* gxCycGen(t,cy){const r=t.slice(0,-1),S=t.slice(-1),g=gxSig(t),nm=GX_REG[r].j.map(j=>j+'_'+S),K=new Map(),sq=cy[0]==='s';
  /* las posturas del ciclo se calculan una vez para todas las regiones */const k=cy+BODY+BONEV;if(!GXCA||GXCA.k!==k)GXCA={k,A:[]};const C=GXCA.A;
  for(let p=0;p<200;p++){const A=C[p]||(C[p]=gxPose(sq,p/2)),ch=poseOps(A.filter(a=>nm.includes(a.jn)));if(ch.length){const KN=gxKnots(r,S,ch);if(KN)for(const q of KN)if(!q.rest)K.set(q.key,q);}yield;}
  yield* gxKnotsGen(t,null,[...K.values()]);
  if(gxSig(t)===g)GXC[t+cy]=g;}
/* postura del punto p del ciclo, sin cambiar nada de lo que se ve */
function gxPose(sq,p){const q0=body.quaternion.clone(),p0=body.position.clone(),g=gait.p,k=['p','cur','root','lastPitch','lv'],v=k.map(x=>SQ[x]);if(SQ.lv)SQ.lv={...SQ.lv};/* cada pierna parte de su última solución (SQ.lv): si cambiara aquí, cambiarían los huesos */let A;try{if(sq){SQ.p=p;A=sqActive();}else{gait.p=p;A=gaitActive();}}finally{gait.p=g;k.forEach((x,i)=>SQ[x]=v[i]);body.quaternion.copy(q0);body.position.copy(p0);body.updateMatrixWorld(true);}return A;}
/* en tiempo libre: los pesos que suelen hacer falta al empezar a moverse */
function* gxIdleGen(k){yield* ppWaitGen();for(const S of ['R','L'])for(const b of ['Talus','Calcaneus'])if(!BSDF[b+S])yield* bsdfGen(b,S);
  for(const j of ['lumb','thor',...['hip','knee','ankle','subt','mdt','shoulder','elbow','fore','mtp1','mtp2','mtp3','mtp4','mtp5'].flatMap(j=>[j+'_R',j+'_L'])])if(JOINTS[j]||/^(subt|mdt)_/.test(j))for(const m of meshes){if(!visibleDeep(m)||m.userData.W&&j in m.userData.W)continue;weightsFor(m,j);yield;}
  if(spSegs()){if(!ppCol())for(const g of spBones().G){spGrid(g);yield;}/* con la unión guardada, las rejillas casi no hacen falta: se hacen las que se pidan */for(const m of meshes)if(visibleDeep(m)){spBind(m);yield;}}/* unión a la columna */
  GXD.pesos=k;}
function gxRun(want){if(GXW){if(want.length)GXW.want=want;return;}const W=GXW={want,show:false};let gen=null,id='',st='',fin=performance.now(),g1=0;
  const pick=()=>{const cy=gxCyc();if(GXH)return ['espera',gxHoldGen(GXH)];W.want=W.want.filter(t=>!gxReady(t,cy));
    /* cada región, entera antes de pasar a la siguiente */for(const t of W.want)return GXD[t]!==gxSig(t)?['prep'+t,gxPrepGen(t)]:['ciclo'+t+cy,gxCycGen(t,cy)];
    for(const t in gxParts())if(GXD[t]!==gxSig(t))return ['libre'+t,gxPrepGen(t)];const k=GEOV+':'+meshes.length+BODY+meshes.reduce((a,m)=>a+(visibleDeep(m)?1:0),0);return GXD.pesos!==k?['pesos',gxIdleGen(k)]:null;};
  const prisa=()=>!!GXH||W.want.length>0,next=()=>prisa()?setTimeout(()=>{const g0=performance.now()-fin,g=Math.min(g0,g1);g1=g0;go(!GXH?Math.max(KP.ok&&KP.on&&KP.cpuMs>60?90:30,Math.min(300,g*0.6)):g<60?100:Math.min(300,g*4));/* equipo lento con las claves activas: la animación de la CPU va frenada (kpPose) y la preparación puede usar tandas más largas */},0)/* en la espera no hay nada que animar; en un equipo lento, la tanda se alarga con lo que tarda el resto del fotograma (el menor de los dos últimos: un parón suelto, como compilar un programa gráfico, no cuenta) */:window.requestIdleCallback?requestIdleCallback(d=>go(Math.max(4,Math.min(20,d.timeRemaining()-2))),{timeout:4000}):setTimeout(()=>go(8),40);
  const go=ms=>{if(!gxCan()){GXW=null;GXH=null;if(GXLP&&MUS_LAST&&MUS_LAST.length)setTimeout(()=>{if(!GXW&&GXLP&&MUS_LAST.length)deform(MUS_LAST);},0);return;}
    if(BONEV!==BONEV0)boneReset();const t0=performance.now();let hecho=false;
    do{/* si ha cambiado alguna malla, el cuerpo o lo que se necesita antes, se deja la tarea y se elige otra vez */const s=GEOV+':'+BONEV+':'+meshes.length+BODY;if(gen&&(s!==st||GXH&&id!=='espera'||(id==='pesos'||id.startsWith('libre'))&&W.want.length))gen=null;
      if(!gen){const x=pick();if(!x){hecho=true;break;}[id,gen]=x;st=s;}
      let r;try{r=gen.next();}catch(e){r={done:true};if(/^(prep|libre)/.test(id))GXD[id.replace(/^(prep|libre)/,'')]=gxSig(id.replace(/^(prep|libre)/,''));else if(id.startsWith('ciclo'))GXC[id.slice(5)]=gxSig(id.slice(5,8));else if(id==='pesos')hecho=true;}
      if(r.done){gen=null;if(id==='espera'){GXH=null;break;}}else if(r.value===PP_W)break;/* esperando la preparación guardada: se deja libre el hilo */}while(!hecho&&performance.now()-t0<ms&&!(typeof kpYield==='function'&&kpYield()));/* un toque o una tecla cortan la tanda, como los trozos de las claves */
    /* colocar la postura o cambiar de forma va en otra tarea: junto con la tanda, en un equipo lento pasaba de 1 s */
    if(id==='espera'&&!gen&&!GXH){id='';clearTimeout(GXA);GXA=setTimeout(applyPose,0);}
    else if(!GXH&&gxCambio())setTimeout(()=>{if(!GXH&&gxCambio())shpSwap(MUS_LAST,false);},0);
    if(hecho){if(GXW===W)GXW=null;return;}fin=performance.now();next();};
  next();}
/* ───── Transición entre dos formas de la misma postura ─────
   Al pasar de la forma rápida o provisional a la completa, los puntos saltaban. La diferencia entre lo que se veía y la forma nueva se suma
   a esta y baja a cero en SHP_T ms (o en 8 fotogramas, si tardan más), también si la postura sigue cambiando. Al terminar queda exactamente la forma calculada.
   Si se pide el cálculo completo desde fuera (MUS_HQ), la transición se anula */
let SHP=null,SHP_HQ=false,SHP_IN=false;const SHP_T=260;
function shpBegin(A){if(SHP&&(!A.length||MUS_HQ&&!SHP_IN))SHP=null;if(SHP)for(const e of SHP.l.values())e.P=null;}
function shpHQ(A){SHP_IN=true;MUS_HQ=true;try{return deform(A);}finally{MUS_HQ=false;SHP_IN=false;}}
function shpSwap(A,hq){/* había una postura calculándose por trozos: se termina entera y en el acto (los dos escribían en las mismas mallas) */const J=KP.cj;if(J){KP.cj=null;SHP=null;SHP_IN=true;MUS_HQ=hq;try{deform(J.A);}finally{MUS_HQ=false;SHP_IN=false;}J.fin&&J.fin();KP.cpuAt=performance.now();DRAW.force=true;return;}
  const V=new Map();if(!KP.bad&&!KP.show)/* si se venía dibujando con las claves, la CPU no tiene la forma que se veía: no hay transición */for(const m of deformed){const u=m.userData;if(BS(u.sys)!=='oseo'&&u.sys!=='insercion'&&visibleDeep(m)){const G=m.geometry.attributes;V.set(m,[G.position.array.slice(),G.normal.array.slice()]);}}
  SHP=null;SHP_IN=true;MUS_HQ=hq;try{deform(A);}finally{MUS_HQ=false;SHP_IN=false;}
  const l=new Map();for(const [m,[P0,N0]] of V){if(!deformed.has(m))continue;const G=m.geometry.attributes,P=G.position.array,N=G.normal.array;if(P.length!==P0.length)continue;let d=0;for(let i=0;i<P.length;i++){P0[i]-=P[i];N0[i]-=N[i];const e=Math.abs(P0[i]);if(e>d)d=e;}if(d>5e-5)l.set(m,{g:m.geometry,D:P0,E:N0,P:null,N:null});}
  if(l.size){SHP={l,t:performance.now(),a:0};shpPut(1);}}
/* suma la diferencia que queda a la forma recién calculada (que se guarda, para poder terminar en ella) */
function shpPut(k){for(const [m,e] of SHP.l){if(m.geometry!==e.g||!deformed.has(m)){SHP.l.delete(m);continue;}const G=m.geometry.attributes,P=G.position.array,N=G.normal.array;if(!e.P){e.P=P.slice();e.N=N.slice();}
    if(k>0)for(let i=0;i<P.length;i++){P[i]=e.P[i]+k*e.D[i];N[i]=e.N[i]+k*e.E[i];}else{P.set(e.P);N.set(e.N);}G.position.needsUpdate=G.normal.needsUpdate=true;m.geometry.computeBoundingSphere();}}
/* avanza con el reloj, pero como mucho 1/8 por fotograma: en un equipo lento dura más y sigue siendo continua */
const shpK=()=>{const t=SHP.a;return 1-t*t*(3-2*t);};
function shpEnd(){if(!SHP||SHP_IN&&!MUS_HQ)return;const k=shpK();if(k>0)shpPut(k);else SHP=null;}
function shpTick(){if(!SHP)return;const n=performance.now();SHP.a=Math.min(1,SHP.a+Math.min(0.125,(n-SHP.t)/SHP_T));SHP.t=n;const k=shpK();shpPut(k);if(k<=0)SHP=null;DRAW.force=true;}
/* articulaciones de una postura, con el eje, el giro y el desplazamiento que usa deform */
function poseOps(active){/* la columna va aparte: un giro por vértebra (20b-columna.js), siempre los últimos */const SX=active.some(a=>SP_AX.test(a.jn)&&!a.tr)?spOps(active.filter(a=>SP_AX.test(a.jn)&&!a.tr)):null;if(SX)active=active.filter(a=>!SP_AX.test(a.jn)||a.tr);
  active=active.map(a=>{if(a.tr||!/^(knee|cmc)_/.test(a.jn))return a;if(a.jn[0]==='c'){const t=cmcTr(a.q,a.jn);return t?Object.assign({},a,{tr:t}):a;}const t=kneeTr(a.q,a.jn);return t?Object.assign({},a,{tr:t}):a;});
  const O=active.map(a=>{const q=a.q;let ang=2*Math.acos(Math.min(1,Math.abs(q.w)));const s=Math.sqrt(Math.max(0,1-q.w*q.w));
    let ax=s>1e-6?new V3(q.x/s,q.y/s,q.z/s):new V3(1,0,0);if(q.w<0){ax.negate();}return {jn:a.jn,ang,ax,p:JOINTS[a.jn].pivot,cl:a.cl,rep:a.rep,tr:a.tr?a.tr.clone().applyQuaternion(a.q):null};}).flatMap(vcSplit).filter(o=>o.ang>1e-4||o.tr);if(SX){O.push(...SX.ops);O.spS=SX.S;}return O;
}
/* columna lumbar o torácica: un giro por segmento, cada uno sobre su centro, de arriba (distal) abajo (proximal), como el resto de ops */
function vcSplit(o){const C=!o.tr&&vcChain(o.jn);if(!C)return [o];return C.segs.slice().reverse().map(sg=>({jn:sg.jn,ang:o.ang*sg.f,ax:o.ax,p:sg.p,cl:o.cl,rep:o.rep,tr:null,vc:o.jn}));}
const VCPL=new WeakMap();
/* W9: plan de la cadena de la columna por punto (depende solo de los pesos, se guarda mientras no cambien): en el tramo de segmentos de la cadena
   (cb…ce) cada punto lleva ceros, como mucho un segmento a medias (jp) y después segmentos enteros (ra…rb). Si no sigue ese patrón, jp = −2 y se
   aplica uno a uno */
function vcPlan(WW,cb,ce,n){const A=WW.slice(cb,ce+1),o=VCPL.get(WW[cb]);if(o&&o.n===n&&o.A.length===A.length&&o.A.every((x,k)=>x===A[k]))return o;
  const jp=new Int8Array(n),ra=new Int8Array(n),rb=new Int8Array(n);
  for(let i=0;i<n;i++){let st=0,p=-1,r0=-1,r1=-1,bad=false;for(let j=cb;j<=ce;j++){const w=WW[j][i];if(w<0.001){if(st)bad=true;}else if(w===1){if(st<2){r0=j;st=2;}r1=j;}else{if(st===0){p=j;st=1;}else bad=true;}if(bad)break;}
    jp[i]=bad?-2:p<0?-1:p-cb;ra[i]=r0<0?-1:r0-cb;rb[i]=r1<0?-1:r1-cb;/* relativos al principio del tramo: el mismo plan sirve si delante hay otros giros */}
  const P={n,A,jp,ra,rb};VCPL.set(WW[cb],P);return P;}
/* piezas sin ningún caso especial (la mayoría): las mismas operaciones que el bucle general de deform y en el mismo orden, sin sus
   comprobaciones. El resultado es idéntico bit a bit: si cambia una fórmula allí, hay que cambiarla aquí (salvo la composición de W9) */
function skinPlain(R,RN,P,N,n,ops,Ws,LINs,CS){const K=[];for(let k=0;k<ops.length;k++)if(Ws[k])K.push(k);const q=K.length,F=new Float64Array(q*12),WW=K.map(k=>Ws[k]);
  K.forEach((k,j)=>{const o=ops[k],b=j*12;F[b]=o.ax.x;F[b+1]=o.ax.y;F[b+2]=o.ax.z;F[b+3]=o.p.x;F[b+4]=o.p.y;F[b+5]=o.p.z;F[b+6]=CS[k*2];F[b+7]=CS[k*2+1];F[b+8]=o.ang;F[b+9]=LINs[k]?1:0;F[b+10]=o.tr?1:0;});const TR=K.map(k=>ops[k].tr);
  /* W9: los segmentos seguidos de la cadena de la columna (vcSplit) que un punto lleva enteros (peso 1) se aplican como un solo movimiento rígido,
     compuesto una vez por pieza y tramo (girar 17 segmentos uno a uno era 5 veces más lento). Igual que girarlos uno a uno salvo redondeo (< 1e-6 mm) */
  let cb=-1,ce=-1;for(let j=0;j<q;j++)if(ops[K[j]].vc){if(cb<0)cb=j;ce=j;}
  let PL=null;if(cb>=0&&ce>cb){let ok=true;for(let j=cb;j<=ce;j++)if(!ops[K[j]].vc||F[j*12+9]===1||F[j*12+10]===1)ok=false;if(ok)PL=vcPlan(WW,cb,ce,n);}
  const CC=new Array(q*q),G=ops._vcC||(ops._vcC=new Map()),comp=(a,r)=>{/* la composición solo depende de los giros: se comparte entre piezas (ops._vcC) */const key=K.slice(a,r+1).join();let M=G.get(key);if(M)return CC[a*q+r]=M;M=new Float64Array(12);M[0]=M[4]=M[8]=1;
      for(let j=a;j<=r;j++){const b=j*12,kx=F[b],ky=F[b+1],kz=F[b+2],c=F[b+6],s=F[b+7],e=1-c,Q=[c+kx*kx*e,kx*ky*e-kz*s,kx*kz*e+ky*s,ky*kx*e+kz*s,c+ky*ky*e,ky*kz*e-kx*s,kz*kx*e-ky*s,kz*ky*e+kx*s,c+kz*kz*e],Nn=new Float64Array(12);
        for(let u=0;u<3;u++)for(let v=0;v<3;v++)Nn[u*3+v]=Q[u*3]*M[v]+Q[u*3+1]*M[3+v]+Q[u*3+2]*M[6+v];
        const tx=M[9]-F[b+3],ty=M[10]-F[b+4],tz=M[11]-F[b+5];Nn[9]=Q[0]*tx+Q[1]*ty+Q[2]*tz+F[b+3];Nn[10]=Q[3]*tx+Q[4]*ty+Q[5]*tz+F[b+4];Nn[11]=Q[6]*tx+Q[7]*ty+Q[8]*tz+F[b+5];
        if(F[b+10]===1){const T=TR[j];Nn[9]+=T.x;Nn[10]+=T.y;Nn[11]+=T.z;}M=Nn;}G.set(key,M);return CC[a*q+r]=M;};
  const JP=PL&&PL.jp,RA=PL&&PL.ra,RB=PL&&PL.rb;
  for(let i=0;i<n;i++){const i0=i*3;let x=R[i0],y=R[i0+1],z=R[i0+2],nx=RN[i0],ny=RN[i0+1],nz=RN[i0+2];
    if(PL&&JP[i]!==-2){for(let j=0;j<cb;j++){const W0=WW[j][i];if(W0<0.001)continue;{const w=W0,b=(j)*12,LIN=F[b+9]===1&&w<0.999,kx=F[b],ky=F[b+1],kz=F[b+2],px=F[b+3],py=F[b+4],pz=F[b+5];let c=F[b+6],s=F[b+7];if(!LIN&&w!==1){const th=F[b+8]*w;c=Math.cos(th);s=Math.sin(th);}
      const vx=x-px,vy=y-py,vz=z-pz;let d=kx*vx+ky*vy+kz*vz;let rx=vx*c+(ky*vz-kz*vy)*s+kx*d*(1-c),ry=vy*c+(kz*vx-kx*vz)*s+ky*d*(1-c),rz=vz*c+(kx*vy-ky*vx)*s+kz*d*(1-c);
      if(LIN){x=x+(rx+px-x)*w;y=y+(ry+py-y)*w;z=z+(rz+pz-z)*w;}else{x=rx+px;y=ry+py;z=rz+pz;}if(F[b+10]===1){const t=TR[j];x+=t.x*w;y+=t.y*w;z+=t.z*w;}
      let cn=c,sn=s;if(LIN){const tn=F[b+8]*w;cn=Math.cos(tn);sn=Math.sin(tn);}d=kx*nx+ky*ny+kz*nz;rx=nx*cn+(ky*nz-kz*ny)*sn+kx*d*(1-cn);ry=ny*cn+(kz*nx-kx*nz)*sn+ky*d*(1-cn);rz=nz*cn+(kx*ny-ky*nx)*sn+kz*d*(1-cn);nx=rx;ny=ry;nz=rz;}}
      const jp=JP[i]<0?-1:JP[i]+cb,ra=RA[i]<0?-1:RA[i]+cb,rb=RB[i]<0?-1:RB[i]+cb;if(jp>=0){/* segmento a medias de la cadena: sin interpolación lineal ni desplazamiento (lo comprueba vcPlan/PL); seno y coseno por serie de Taylor (error < 1e-12) */
        const w=WW[jp][i],b=jp*12,kx=F[b],ky=F[b+1],kz=F[b+2],px=F[b+3],py=F[b+4],pz=F[b+5],th=F[b+8]*w;let c,s;if(th<0.6&&th>-0.6){const h=th*th;c=1-h/2*(1-h/12*(1-h/30*(1-h/56*(1-h/90*(1-h/132)))));s=th*(1-h/6*(1-h/20*(1-h/42*(1-h/72*(1-h/110*(1-h/156))))));}else{c=Math.cos(th);s=Math.sin(th);}
        const c1=1-c,vx=x-px,vy=y-py,vz=z-pz;let d=(kx*vx+ky*vy+kz*vz)*c1;x=vx*c+(ky*vz-kz*vy)*s+kx*d+px;y=vy*c+(kz*vx-kx*vz)*s+ky*d+py;z=vz*c+(kx*vy-ky*vx)*s+kz*d+pz;
        d=(kx*nx+ky*ny+kz*nz)*c1;const rx=nx*c+(ky*nz-kz*ny)*s+kx*d,ry=ny*c+(kz*nx-kx*nz)*s+ky*d;nz=nz*c+(kx*ny-ky*nx)*s+kz*d;nx=rx;ny=ry;}
      if(ra>=0){if(ra===rb){const w=1,b=(ra)*12,LIN=F[b+9]===1&&w<0.999,kx=F[b],ky=F[b+1],kz=F[b+2],px=F[b+3],py=F[b+4],pz=F[b+5];let c=F[b+6],s=F[b+7];if(!LIN&&w!==1){const th=F[b+8]*w;c=Math.cos(th);s=Math.sin(th);}
      const vx=x-px,vy=y-py,vz=z-pz;let d=kx*vx+ky*vy+kz*vz;let rx=vx*c+(ky*vz-kz*vy)*s+kx*d*(1-c),ry=vy*c+(kz*vx-kx*vz)*s+ky*d*(1-c),rz=vz*c+(kx*vy-ky*vx)*s+kz*d*(1-c);
      if(LIN){x=x+(rx+px-x)*w;y=y+(ry+py-y)*w;z=z+(rz+pz-z)*w;}else{x=rx+px;y=ry+py;z=rz+pz;}if(F[b+10]===1){const t=TR[ra];x+=t.x*w;y+=t.y*w;z+=t.z*w;}
      let cn=c,sn=s;if(LIN){const tn=F[b+8]*w;cn=Math.cos(tn);sn=Math.sin(tn);}d=kx*nx+ky*ny+kz*nz;rx=nx*cn+(ky*nz-kz*ny)*sn+kx*d*(1-cn);ry=ny*cn+(kz*nx-kx*nz)*sn+ky*d*(1-cn);rz=nz*cn+(kx*ny-ky*nx)*sn+kz*d*(1-cn);nx=rx;ny=ry;nz=rz;}else{const M=CC[ra*q+rb]||comp(ra,rb),a=x,b=y,c=z,p=nx,o=ny,e=nz;x=M[0]*a+M[1]*b+M[2]*c+M[9];y=M[3]*a+M[4]*b+M[5]*c+M[10];z=M[6]*a+M[7]*b+M[8]*c+M[11];
          nx=M[0]*p+M[1]*o+M[2]*e;ny=M[3]*p+M[4]*o+M[5]*e;nz=M[6]*p+M[7]*o+M[8]*e;}}
      for(let j=ce+1;j<q;j++){const W0=WW[j][i];if(W0<0.001)continue;{const w=W0,b=(j)*12,LIN=F[b+9]===1&&w<0.999,kx=F[b],ky=F[b+1],kz=F[b+2],px=F[b+3],py=F[b+4],pz=F[b+5];let c=F[b+6],s=F[b+7];if(!LIN&&w!==1){const th=F[b+8]*w;c=Math.cos(th);s=Math.sin(th);}
      const vx=x-px,vy=y-py,vz=z-pz;let d=kx*vx+ky*vy+kz*vz;let rx=vx*c+(ky*vz-kz*vy)*s+kx*d*(1-c),ry=vy*c+(kz*vx-kx*vz)*s+ky*d*(1-c),rz=vz*c+(kx*vy-ky*vx)*s+kz*d*(1-c);
      if(LIN){x=x+(rx+px-x)*w;y=y+(ry+py-y)*w;z=z+(rz+pz-z)*w;}else{x=rx+px;y=ry+py;z=rz+pz;}if(F[b+10]===1){const t=TR[j];x+=t.x*w;y+=t.y*w;z+=t.z*w;}
      let cn=c,sn=s;if(LIN){const tn=F[b+8]*w;cn=Math.cos(tn);sn=Math.sin(tn);}d=kx*nx+ky*ny+kz*nz;rx=nx*cn+(ky*nz-kz*ny)*sn+kx*d*(1-cn);ry=ny*cn+(kz*nx-kx*nz)*sn+ky*d*(1-cn);rz=nz*cn+(kx*ny-ky*nx)*sn+kz*d*(1-cn);nx=rx;ny=ry;nz=rz;}}}
    else for(let j=0;j<q;j++){const W0=WW[j][i];if(W0<0.001)continue;{const w=W0,b=(j)*12,LIN=F[b+9]===1&&w<0.999,kx=F[b],ky=F[b+1],kz=F[b+2],px=F[b+3],py=F[b+4],pz=F[b+5];let c=F[b+6],s=F[b+7];if(!LIN&&w!==1){const th=F[b+8]*w;c=Math.cos(th);s=Math.sin(th);}
      const vx=x-px,vy=y-py,vz=z-pz;let d=kx*vx+ky*vy+kz*vz;let rx=vx*c+(ky*vz-kz*vy)*s+kx*d*(1-c),ry=vy*c+(kz*vx-kx*vz)*s+ky*d*(1-c),rz=vz*c+(kx*vy-ky*vx)*s+kz*d*(1-c);
      if(LIN){x=x+(rx+px-x)*w;y=y+(ry+py-y)*w;z=z+(rz+pz-z)*w;}else{x=rx+px;y=ry+py;z=rz+pz;}if(F[b+10]===1){const t=TR[j];x+=t.x*w;y+=t.y*w;z+=t.z*w;}
      let cn=c,sn=s;if(LIN){const tn=F[b+8]*w;cn=Math.cos(tn);sn=Math.sin(tn);}d=kx*nx+ky*ny+kz*nz;rx=nx*cn+(ky*nz-kz*ny)*sn+kx*d*(1-cn);ry=ny*cn+(kz*nx-kx*nz)*sn+ky*d*(1-cn);rz=nz*cn+(kx*ny-ky*nx)*sn+kz*d*(1-cn);nx=rx;ny=ry;nz=rz;}}
    P[i0]=x;P[i0+1]=y;P[i0+2]=z;N[i0]=nx;N[i0+1]=ny;N[i0+2]=nz;}}
function deform(active){if(KP.show&&!KP.busy)kpHide();if(BONEV!==BONEV0)boneReset();
  /* mientras el hombro se está moviendo los músculos se relajan con pocas iteraciones; cuando la postura se queda quieta
     (180 ms sin cambios) se repite una vez con el cálculo completo */
  /* si la postura es la misma que en la llamada anterior (animación detenida en un punto) también se usa el cálculo completo,
     y su resultado se guarda para no repetirlo en cada fotograma */
  MUS_SIG=active.map(a=>a.jn+(a.q?[a.q.x,a.q.y,a.q.z,a.q.w].map(v=>v.toFixed(4)).join(','):'')+(a.tr?[a.tr.x,a.tr.y,a.tr.z].map(v=>v.toFixed(4)).join(','):'')).join('|');
  const _st=MUS_SIG===MUS_PREV;MUS_PREV=MUS_SIG;
  GXL=null;shpBegin(active);if(!MUS_HQ){const A0=active;MUS_LAST=A0;clearTimeout(MUS_T);GXL=gxLater(A0);if(!GXL&&A0.some(a=>/^(shoulder|sc|acr)_/.test(a.jn))){if(_st&&!SHP_IN/* el cambio de forma repite la postura: no es que se haya parado */){if(SHP_HQ)return shpHQ(A0);return shpSwap(A0,true);}MUS_T=setTimeout(()=>musIdle(A0),180);}}
  GXLP=GXL;SHP_HQ=MUS_HQ;
  // active: [{jn,q}] sorted distal→proximal
  /* rodilla: en flexión el fémur rueda y se desliza hacia atrás sobre la meseta tibial; el desplazamiento de la tibia
     se toma de una tabla calculada para que los cóndilos no atraviesen la tibia en ningún ángulo (ver KNEE_TR) */
  const all=poseOps(active),SPX=all.spS,ops=SPX?all.filter(o=>!o.sp):all;/* con la columna en juego, aquí se calculan los miembros y la cabeza sobre el tronco en reposo; spStage lo lleva todo a su vértebra al final */ops.rk=active.rk;/* rango articular: parámetro y posturas a lo largo del movimiento (posturas fijas del grafo del hombro, gxKnotsR) */
  const touched=new Set();
  for(const m of meshes){
    if(!ops.length) break;
    /* rendimiento: las mallas ocultas (sistemas apagados, piezas escondidas) no se deforman; al mostrarlas se vuelve a colocar la postura */
    if(KP.only&&!KP.only.has(m))continue;/* KP.only: solo unas piezas (un trozo del cálculo de una clave, o las que siguen en la CPU mientras el resto va con las claves) */if(!visibleDeep(m)) continue;
    const GG=gxAll(m,ops),Ws=ops.map((o,k)=>GG&&GG[k]?null:weightsFor(m,o.jn));m.userData.gxOn=!!GG;m.userData.gxL=GG?GG.filter((g,k)=>g&&g.k0===k):null;if(!GG&&Ws.every(w=>!w)) continue;
    {const u=m.userData;if(u.ccL===undefined)u.ccL=!!u.c&&BS(u.sys)==='articular'&&CC_LIG.some(F=>F[0].test(u.c.en));if(u.ccL&&!GG){/* B7.1 v2: los ligamentos craneocervicales los coloca entero ccPost (fibras rectas y contacto) */if(!u.rest){u.rest=m.geometry.attributes.position.array.slice();u.restN=m.geometry.attributes.normal.array.slice();}touched.add(m);continue;}}
    /* el astrágalo queda en la mortaja: solo sigue la flexión dorsal/plantar (giro alrededor del eje talocrural); la inversión y la eversión ocurren por debajo, repartidas entre la subastragalina y la mediotarsiana (ankleSplit) */
    const IB=m.userData.sys==='insercion'?insBones(m):null,PAT=IB&&IB.uno&&IB.uno.userData.c.en==='Patella',TAL=m.userData.c&&(m.userData.c.en==='Talus'||(IB&&IB.uno&&IB.uno.userData.c.en==='Talus'));const opsM=!GG&&(ops._ank!==undefined?ops._ank:(ops._ank=ops.some(o=>/^ankle_/.test(o.jn))))/* W9: una vez por postura */?ops.flatMap(o=>{if(!/^ankle_/.test(o.jn))return [o];const sp=o._as||(o._as=ankleSplit(o));/* una vez por postura, no por pieza */return TAL?[sp.tw]:[sp.md,sp.sw,sp.tw].filter(x=>x.ang>1e-6||x===sp.tw);}):ops;
    const WsM=opsM===ops?Ws:opsM.map(o=>weightsFor(m,o.jn));
    const u=m.userData,g=m.geometry,pa=g.attributes.position,na=g.attributes.normal;const ARC=!u.arcm&&/pectoralis major/i.test(u.c.en);/* el pectoral mayor gira en arco alrededor del hombro: la interpolación lineal lo aplastaba contra el tórax en la elevación máxima */const LINs=opsM.map(o=>!!(u.lin&&u.lin[o.jn])&&!(ARC&&/^shoulder/.test(o.jn)));
    /* B3.5c: retináculo inferior: en la flexión plantar, su peso armónico con interpolación lineal (cuerda); en la flexión dorsal: la fracción tibia/pie y en arco, como los tendones que tiene debajo (con el peso
       armónico de la flexión plantar se metía bajo ellos, hasta 4,5 mm, medido). En 0° los dos repartos dan la misma postura: sin salto */
    if(u.rinf===undefined)u.rinf=!!u.c&&/^Inferior extensor retinaculum of ankle$/.test(u.c.en);
    if(u.rinf)for(let k=0;k<opsM.length;k++){const o=opsM[k];if(!/^ankle_/.test(o.jn))continue;LINs[k]=true;if(-o.ax.x*Math.sin(o.ang)>0){const r=retMalW(m,o.jn.slice(-1));if(r){WsM[k]=r;LINs[k]=false;}}}
    if(!u.rest){u.rest=pa.array.slice();u.restN=na.array.slice();}
    const R=u.rest,RN=u.restN,P=pa.array,N=na.array,n=R.length/3;
    /* músculos del hombro por fibra: cada punto se desplaza la fracción de su fibra del desplazamiento de la inserción (la fibra sigue recta del origen a la inserción); solo junto al tendón gira con el hueso */
    /* solo si se mueve el hombro de su lado: al pedir sus pesos (por ejemplo, al prepararlos) se activa arcm, y la forma al mover el tronco dependía de eso */let FIB=null;if(!GG&&u.arcm&&u.shS&&opsM.some(o=>/^(shoulder|acr|sc)_/.test(o.jn)&&o.jn.endsWith('_'+u.shS.S))){FIB=[];const b=u.shS.bi;let Ix=R[b*3],Iy=R[b*3+1],Iz=R[b*3+2];for(let k=0;k<opsM.length;k++){if(!WsM[k]){FIB.push(null);continue;}const o=opsM[k],c=Math.cos(o.ang),s=Math.sin(o.ang),kx=o.ax.x,ky=o.ax.y,kz=o.ax.z,vx=Ix-o.p.x,vy=Iy-o.p.y,vz=Iz-o.p.z,d=kx*vx+ky*vy+kz*vz;
      const rx=vx*c+(ky*vz-kz*vy)*s+kx*d*(1-c)+o.p.x,ry=vy*c+(kz*vx-kx*vz)*s+ky*d*(1-c)+o.p.y,rz=vz*c+(kx*vy-ky*vx)*s+kz*d*(1-c)+o.p.z;FIB.push([rx-Ix,ry-Iy,rz-Iz]);Ix=rx;Iy=ry;Iz=rz;}}
    /* seno y coseno del giro completo, una vez por articulación: la mayoría de los puntos giran enteros con su hueso */const CS=opsM._cs||(opsM._cs=(()=>{const C=new Float64Array(opsM.length*2);opsM.forEach((o,k)=>{C[k*2]=Math.cos(o.ang);C[k*2+1]=Math.sin(o.ang);});return C;})());/* W9: una vez por postura (los giros no cambian entre piezas) */
    const FP=GG&&GG.some((g,k)=>g&&opsM[k].jn[0]==='f')?null:forePrep(m,opsM);let KX=null,kxi=-1;if(u.c&&(PAT||(u.sys!=='insercion'&&(KX_P.test(u.c.en)||KX_RE.test(u.c.en)))))for(let k=0;k<opsM.length;k++)if((KX=kxInit(m,opsM[k]))){kxi=k;break;}
    /* ACH: el tendón de Aquiles sigue recto hasta el calcáneo; cada punto toma la fracción de su altura del desplazamiento de la inserción y solo junto al hueso gira con él (antes hacía un escalón encima del talón) */
    let ACH=false;if(!FIB&&u.ach){const S=/der/.test(u.c.side)?'R':'L';if(opsM.some(o=>o.jn==='ankle_'+S)){ACH=true;FIB=[];let I=new V3(RIG['heel_'+S][0],0.045,RIG['heel_'+S][2]+0.003);for(const o of opsM){if(o.jn!=='ankle_'+S&&o.jn!=='subt_'+S){FIB.push(null);continue;}const q=I.clone().sub(o.p).applyAxisAngle(o.ax,o.ang).add(o.p);FIB.push([q.x-I.x,q.y-I.y,q.z-I.z]);I=q;}}}
    const DP=digP(m),SK=DP&&DP.sl?opsM.map((o,k)=>{const r=digRank(o.jn);return !!r&&r[1]===DP.lv&&slideC(o,R,WsM[k]);}):null,PX=pxPrep(m,opsM),PQ=pipPrep(m,opsM),SL=retSlide(m,opsM,WsM);const RX=FP&&FRX.test(u.c.en)?foreRelax(m,FP,opsM,WsM):null,RP=RX?u.frx.rep:null;
    if(!GG&&!FP&&!FIB&&kxi<0&&!SK&&!PX&&!PQ&&!SL)skinPlain(R,RN,P,N,n,opsM,WsM,LINs,CS);else
    for(let i=0;i<n;i++){let x=R[i*3],y=R[i*3+1],z=R[i*3+2],nx=RN[i*3],ny=RN[i*3+1],nz=RN[i*3+2];if(RX){const q=RP[i]*3;x=RX[q];y=RX[q+1];z=RX[q+2];}
      for(let k=RX?FP.k:0;k<opsM.length;k++){if(SL&&k===SL.k+1){const g=SL.g[i];x+=g*SL.v[0];y+=g*SL.v[1];z+=g*SL.v[2];}const gk=GG&&GG[k];if(gk){if(k===gk.k0){const MM=gk.bd.MM,r=gk.bd.tp.rep[i]*3,A=gk.bd.A;let m0=0;if(MM)m0=r*4;else gxM(gk.bd,gk.G.M,i);const M=MM||KXM,a=x,b=y,c=z,p=nx,q=ny,e=nz;x=M[m0+0]*a+M[m0+1]*b+M[m0+2]*c+M[m0+9]+A[r];y=M[m0+3]*a+M[m0+4]*b+M[m0+5]*c+M[m0+10]+A[r+1];z=M[m0+6]*a+M[m0+7]*b+M[m0+8]*c+M[m0+11]+A[r+2];
          nx=M[m0+0]*p+M[m0+1]*q+M[m0+2]*e;ny=M[m0+3]*p+M[m0+4]*q+M[m0+5]*e;nz=M[m0+6]*p+M[m0+7]*q+M[m0+8]*e;const l=1/(Math.sqrt(nx*nx+ny*ny+nz*nz)||1);nx*=l;ny*=l;nz*=l;}continue;}
        const W=WsM[k];if(FP&&!RX&&k===FP.k){forePush(FP,i,x,y,z);x=KXO[0];y=KXO[1];z=KXO[2];}
        if(!W&&k!==kxi)continue;let KE=0,kx0=0,kx1=0,kx2=0;if(k===kxi){KE=kxMap(KX,i,x,y,z);if(KE){if(!KX.mode&&KE===1)kxPush(KX,i);kx0=KXO[0];kx1=KXO[1];kx2=KXO[2];if(KE>=0.999||!W){const c=Math.cos(KXO[3]),s=Math.sin(KXO[3]),t=ny;x=kx0;y=kx1;z=kx2;ny=t*c-nz*s;nz=t*s+nz*c;continue;}}}if(!W)continue;const w=W[i];if(w<0.001){if(KE){x+=(kx0-x)*KE;y+=(kx1-y)*KE;z+=(kx2-z)*KE;}if(PQ&&PQ[k]&&PQ[k].ix[i]>=0){/* lo que se queda con la proximal también puede tocar la media al girar */KXO[0]=x;KXO[1]=y;KXO[2]=z;pqPush(PQ[k],i,opsM[k],CS[k*2],CS[k*2+1]);x=KXO[0];y=KXO[1];z=KXO[2];}continue;}
        if(FIB&&FIB[k]){const o=opsM[k],F=FIB[k],c=Math.cos(o.ang),s=Math.sin(o.ang),kx=o.ax.x,ky=o.ax.y,kz=o.ax.z,vx=x-o.p.x,vy=y-o.p.y,vz=z-o.p.z;let d=kx*vx+ky*vy+kz*vz;
          const rx=vx*c+(ky*vz-kz*vy)*s+kx*d*(1-c)+o.p.x,ry=vy*c+(kz*vx-kx*vz)*s+ky*d*(1-c)+o.p.y,rz=vz*c+(kx*vy-ky*vx)*s+kz*d*(1-c)+o.p.z,q=ACH?Math.pow(w,10):w*w*w;
          const tx=x+w*F[0],ty=y+w*F[1],tz=z+w*F[2];x=tx+(rx-tx)*q;y=ty+(ry-ty)*q;z=tz+(rz-tz)*q;
          const tn=o.ang*q,cn=Math.cos(tn),sn=Math.sin(tn);d=kx*nx+ky*ny+kz*nz;const ax2=nx*cn+(ky*nz-kz*ny)*sn+kx*d*(1-cn),ay2=ny*cn+(kz*nx-kx*nz)*sn+ky*d*(1-cn),az2=nz*cn+(kx*ny-ky*nx)*sn+kz*d*(1-cn);nx=ax2;ny=ay2;nz=az2;continue;}
        if(SK&&SK[k]&&WsM[k]&&WsM[k][i]>0.5&&slideX(opsM[k],x,y,z,SK[k])){x=KXO[0];y=KXO[1];z=KXO[2];continue;}
        const o=opsM[k],LIN=LINs[k]&&w<0.999,FULL=LIN||w===1,th=o.ang*w,c=FULL?CS[k*2]:Math.cos(th),s=FULL?CS[k*2+1]:Math.sin(th),kx=o.ax.x,ky=o.ax.y,kz=o.ax.z;
        let vx=x-o.p.x,vy=y-o.p.y,vz=z-o.p.z;let d=kx*vx+ky*vy+kz*vz;
        let rx=vx*c+(ky*vz-kz*vy)*s+kx*d*(1-c),ry=vy*c+(kz*vx-kx*vz)*s+ky*d*(1-c),rz=vz*c+(kx*vy-ky*vx)*s+kz*d*(1-c);
        if(LIN){x=x+(rx+o.p.x-x)*w;y=y+(ry+o.p.y-y)*w;z=z+(rz+o.p.z-z)*w;}else{x=rx+o.p.x;y=ry+o.p.y;z=rz+o.p.z;}if(o.tr){x+=o.tr.x*w;y+=o.tr.y*w;z+=o.tr.z*w;}if(KE){x+=(kx0-x)*KE;y+=(kx1-y)*KE;z+=(kx2-z)*KE;}
        /* la normal gira según el peso (también en la interpolación lineal): si no, el tejido poco ponderado se sombrea como si hubiera girado entero */let cn=c,sn=s;if(LIN){const tn=o.ang*w;cn=Math.cos(tn);sn=Math.sin(tn);}d=kx*nx+ky*ny+kz*nz;rx=nx*cn+(ky*nz-kz*ny)*sn+kx*d*(1-cn);ry=ny*cn+(kz*nx-kx*nz)*sn+ky*d*(1-cn);rz=nz*cn+(kx*ny-ky*nx)*sn+kz*d*(1-cn);nx=rx;ny=ry;nz=rz;
        if(PX&&PX.k===k){KXO[0]=x;KXO[1]=y;KXO[2]=z;for(let b=0;b<PX.F.length;b++)sdfPush(PX.F[b],PX.B[b][i],0.005);x=KXO[0];y=KXO[1];z=KXO[2];}
        if(PQ&&PQ[k]&&PQ[k].ix[i]>=0){KXO[0]=x;KXO[1]=y;KXO[2]=z;pqPush(PQ[k],i,o,CS[k*2],CS[k*2+1]);x=KXO[0];y=KXO[1];z=KXO[2];}}
      if(SL&&SL.k===opsM.length-1){const g=SL.g[i];x+=g*SL.v[0];y+=g*SL.v[1];z+=g*SL.v[2];}
      if(FP&&!RX&&FP.k===opsM.length){forePush(FP,i,x,y,z);x=KXO[0];y=KXO[1];z=KXO[2];}
      P[i*3]=x;P[i*3+1]=y;P[i*3+2]=z;N[i*3]=nx;N[i*3+1]=ny;N[i*3+2]=nz;}
    if(!GG&&u.c&&VC_AN.tri.test(u.c.en)&&opsM.some(o=>o.vc)){try{vcGlue(m,opsM);}catch(e){}}/* el anclaje se calcula aquí si hace falta: con los pesos de la preparación guardada no se calcula al pedirlos *//* W9: ligamentos longitudinales pegados a su anclaje */
    if(!GG&&u.c&&u.sys==='muscular'&&SHM.test(u.c.en)){try{musPost(m,ops);}catch(e){}}
    if((FIB&&!ACH)||RX||SK){/* músculos por fibra: sombreado recalculado con la forma estirada (si no, la fibra estirada brilla pálida como si mirara a la luz) */g.computeVertexNormals();}
    pa.needsUpdate=true;na.needsUpdate=true;bsFast(g);touched.add(m);
  }
  if(!GXL)try{latHug(touched,ops);}catch(e){}
  try{ccPost(touched,ops);}catch(e){}
  try{boneContact(touched,ops);}catch(e){}
  if(SPX)spStage(touched,SPX);
  if(KP.only){if(KP.tch)for(const m of touched)KP.tch.add(m);GXL=null;return;}
  for(const m of deformed){if(!touched.has(m)){const u=m.userData,g=m.geometry;g.attributes.position.array.set(u.rest);g.attributes.normal.array.set(u.restN);g.attributes.position.needsUpdate=true;g.attributes.normal.needsUpdate=true;g.computeBoundingSphere();}}
  deformed.clear();touched.forEach(m=>deformed.add(m));
  if(!deformed.size)GXLP=null;/* en reposo no hay nada provisional a la vista */GXL=null;if(FZ)FZ.g=GXLP?-1:GEOV;/* copia fija del cambio de malla (12-alta-resolucion): esta postura ya está completa con las mallas actuales */shpEnd();if(!KP.busy&&(KP.bad||KP.dirty.size))kpFlush();
}

