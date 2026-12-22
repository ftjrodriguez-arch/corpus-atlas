/* ───────── Columna por vértebras y caja torácica (sp) ─────────
   Los giros del tronco («trunk»), la columna lumbar («lumb»), la torácica («thor») y el cuello («cervical») se reparten entre 23 segmentos,
   de L5-S1 a C2-C3 (vcChain), con una proporción distinta en cada plano (data/rom_ajustes.json → columna.segmentos y tronco.reparto).
   · Nivel: S1 = 0, L5 = 1 … T12 = 6 … T1 = 17 … C2 = 23 (el mismo orden que VC_ORD). Cada hueso tiene un nivel y se mueve entero con la
     transformación acumulada de su nivel. El atlas y el cráneo llevan el 23: su giro propio lo hacen «aa» y «ao», que van antes.
   · Costillas: van con su vértebra y, además, giran sobre su cabeza (articulación costovertebral) hasta que su extremo anterior
     acompaña al esternón (1–7) o, en parte, a la pieza de encima (8–12: columna.union.seguimiento). El esternón (manubrio, cuerpo y
     xifoides) es una pieza: se coloca donde mejor encaja entre las dos esternoclaviculares (que van con T1) y los extremos de las
     costillas 1–7 llevados por sus vértebras (Kapandji III p. 148: el esternón se inclina para seguir la rotación de los cuerpos
     vertebrales). El cartílago costal pasa de la costilla al esternón (o al cartílago de encima) y absorbe la diferencia.
   · Partes blandas: cada punto se mueve con la media de los huesos que tiene cerca, con un peso que decae con la distancia (spBind): sobre
     un hueso va con él y entre dos pasa de uno a otro de forma continua. Así ni se despega del hueso ni se mete en él.
   Todo se aplica al final de cada pieza (spStage), después de los giros de los miembros y de la cabeza. */
const SP_CH=['lumb','thor','cervical'],SP_N=23,SP_RE=/^(?:(lumb|thor|cervical)(\d+)|cv(\d+)([RL])|stern)$/,SP_AX=/^(trunk|lumb|thor|cervical)$/;
const SP_ORD=['First','Second','Third','Fourth','Fifth','Sixth','Seventh','Eighth','Ninth','Tenth','Eleventh','Twelfth'];
const SP_SKULL=/^(Frontal bone|Parietal bone|Occipital bone|Temporal bone|Sphenoid|Sinus of|Ethmoid|.* cells of ethmoid|Zygomatic|Maxilla|Mandible|Nasal |Lacrimal|Palatine|Vomer|Inferior nasal concha|Upper |Lower |Malleus|Incus|Stapes|Major alar|Lateral process of nasal|Atlas)/;
const SP_LARX=/^(Thyroid|Cricoid|Arytenoid|Corniculate|Cuneiform) cartilage$/,SP_HYO=/^Hyoid bone$/,SP_ST=/^(Manubrium of sternum|Body of sternum|Xiphoid process)$/,SP_GIR=/^(Clavicle|Scapula|Humerus|Radius|Ulna)$/;
/* músculos que van solo de la escápula o la clavícula al brazo: se mueven enteros con la cintura escapular, no con las costillas que tienen debajo */
const SP_CES=/^(Subscapularis|Supraspinatus|Infraspinatus|Teres (major|minor)|Coracobrachialis|(Acromial|Clavicular|Scapular spinal) part of deltoid|Deltoid)\b/;
const SP_ARM=/^(arm|fore|hand|mc\d|fp\d|fm\d|fd\d|tm|tp|td)_/;
let SPS=null,SPB=null;
/* los 23 segmentos de abajo arriba: eje, centro y proporción en cada plano. null si faltan los datos (entonces «trunk» y «cervical» giran como una bisagra) */
function spSegs(){if(!ROM_AJ||!ROM_AJ.columna||!ROM_AJ.columna.segmentos||!JOINTS.lumb)return null;if(SPS&&SPS.b===BODY&&SPS.J===JOINTS.lumb)return SPS.L;const L=[],Q=ROM_AJ.columna.segmentos;
  for(const c of SP_CH){const C=vcChain(c);if(!C)return null;const y=Q[c].y,z=Q[c].z,sy=y.reduce((a,b)=>a+b,0),sz=z.reduce((a,b)=>a+b,0);C.segs.forEach((s,i)=>L.push({jn:s.jn,ch:c,p:s.p,f:[s.f,y[i]/sy,z[i]/sz]}));}
  if(L.length!==SP_N)return null;SPS={b:BODY,J:JOINTS.lumb,L};return L;}
/* matrices de 3×4 por filas: M[0…8] giro, M[9…11] desplazamiento */
const spI=()=>{const M=new Float64Array(12);M[0]=M[4]=M[8]=1;return M;};
function spRot(q,p,t){const x=q.x,y=q.y,z=q.z,w=q.w,M=new Float64Array(12);M[0]=1-2*(y*y+z*z);M[1]=2*(x*y-z*w);M[2]=2*(x*z+y*w);M[3]=2*(x*y+z*w);M[4]=1-2*(x*x+z*z);M[5]=2*(y*z-x*w);M[6]=2*(x*z-y*w);M[7]=2*(y*z+x*w);M[8]=1-2*(x*x+y*y);
  for(let r=0;r<3;r++)M[9+r]=[p.x,p.y,p.z][r]-(M[r*3]*p.x+M[r*3+1]*p.y+M[r*3+2]*p.z)+(t?t[r]:0);return M;}
function spMul(A,B){const M=new Float64Array(12);for(let r=0;r<3;r++){for(let c=0;c<3;c++)M[r*3+c]=A[r*3]*B[c]+A[r*3+1]*B[3+c]+A[r*3+2]*B[6+c];M[9+r]=A[r*3]*B[9]+A[r*3+1]*B[10]+A[r*3+2]*B[11]+A[9+r];}return M;}
function spInv(A){const M=new Float64Array(12);for(let r=0;r<3;r++)for(let c=0;c<3;c++)M[r*3+c]=A[c*3+r];for(let r=0;r<3;r++)M[9+r]=-(M[r*3]*A[9]+M[r*3+1]*A[10]+M[r*3+2]*A[11]);return M;}
const spMix=(A,B,t)=>{const M=new Float64Array(12);for(let k=0;k<12;k++)M[k]=A[k]+(B[k]-A[k])*t;return M;};
const spPt=(M,p)=>new V3(M[0]*p.x+M[1]*p.y+M[2]*p.z+M[9],M[3]*p.x+M[4]*p.y+M[5]*p.z+M[10],M[6]*p.x+M[7]*p.y+M[8]*p.z+M[11]);
const spLog=q=>{const s=q.w<0?-1:1,w=Math.min(1,q.w*s),n=Math.hypot(q.x,q.y,q.z);if(n<1e-12)return new V3();const a=2*Math.atan2(n,w)*s/n;return new V3(q.x*a,q.y*a,q.z*a);};
const spExp=v=>{const a=v.length();return a<1e-12?new Q():new Q().setFromAxisAngle(v.clone().multiplyScalar(1/a),a);};
/* fracción de cada segmento para una articulación («trunk» = lumbar y torácica con el reparto del movimiento del tronco) */
function spFrac(jn,L,r){if(jn!=='trunk')return L.map(s=>s.ch===jn?s.f:null);const T=ROM_AJ.tronco.reparto,A=[T[r.x>=0?'x:1':'x:-1'].nodos,T['y:-1'].nodos,T['z:1'].nodos];return L.map(s=>s.ch==='cervical'?null:[0,1,2].map(e=>s.f[e]*A[e][s.ch]));}
/* giros de la columna de una postura → un giro por segmento (de arriba abajo, como el resto de ops) más los de las costillas y el esternón */
function spOps(A){const L=spSegs();if(!L)return null;const R=L.map(()=>new V3());
  for(const a of A){const q=a.q.clone();if(q.w<0)q.set(-q.x,-q.y,-q.z,-q.w);const r0=spLog(q),F=spFrac(a.jn,L,r0),r=r0.clone();
    /* con giros en varios planos a la vez los segmentos no conmutan: se corrige hasta que la suma da el giro pedido */
    for(let it=0;it<4;it++){const P=new Q();for(let k=0;k<SP_N;k++)if(F[k])P.multiply(spExp(new V3(r.x*F[k][0],r.y*F[k][1],r.z*F[k][2])));const e=spLog(q.clone().multiply(P.invert()));if(e.length()<1e-9)break;r.add(e);}
    for(let k=0;k<SP_N;k++)if(F[k]){R[k].x+=r.x*F[k][0];R[k].y+=r.y*F[k][1];R[k].z+=r.z*F[k][2];}}
  const T=[spI()],G=[];let lo=-1,hi=0;for(let k=0;k<SP_N;k++){const a=R[k].length();if(a>1e-7){if(lo<0)lo=k;hi=k+1;G.push({ax:R[k].clone().multiplyScalar(1/a),ang:a,p:L[k].p});T.push(spMul(T[k],spRot(spExp(R[k]),L[k].p)));}else{G.push(null);T.push(T[k]);}}
  if(lo<0)return {ops:[],S:null};
  const ops=[],S={T,G,lo,hi,X:null},B=spBones();if(B&&B.cj&&lo<17&&hi>6)spThorax(S,B,ops);
  if(!S.X&&B)S.X=B.E.map(e=>T[e.lev]);
  for(let k=SP_N-1;k>=0;k--)if(G[k])ops.push({jn:L[k].jn,ang:G[k].ang,ax:G[k].ax,p:L[k].p,tr:null,sp:1});
  return {ops,S};}
/* giro que mejor lleva los puntos A (con peso w) a los puntos B: cuaternión de Horn, por Jacobi */
function spFit(A,B,w){let s=0;const a=new V3(),b=new V3();A.forEach((p,i)=>{s+=w[i];a.addScaledVector(p,w[i]);b.addScaledVector(B[i],w[i]);});a.multiplyScalar(1/s);b.multiplyScalar(1/s);const M=new Array(9).fill(0);
  A.forEach((p,i)=>{const x=[p.x-a.x,p.y-a.y,p.z-a.z],y=[B[i].x-b.x,B[i].y-b.y,B[i].z-b.z];for(let r=0;r<3;r++)for(let c=0;c<3;c++)M[r*3+c]+=w[i]*x[r]*y[c];});
  const [xx,xy,xz,yx,yy,yz,zx,zy,zz]=M,N=[[xx+yy+zz,yz-zy,zx-xz,xy-yx],[yz-zy,xx-yy-zz,xy+yx,zx+xz],[zx-xz,xy+yx,yy-xx-zz,yz+zy],[xy-yx,zx+xz,yz+zy,zz-xx-yy]],V=[[1,0,0,0],[0,1,0,0],[0,0,1,0],[0,0,0,1]];
  for(let it=0;it<20;it++)for(let p=0;p<3;p++)for(let r=p+1;r<4;r++){if(Math.abs(N[p][r])<1e-20)continue;const t=.5*Math.atan2(2*N[p][r],N[r][r]-N[p][p]),c=Math.cos(t),n=Math.sin(t);for(let k=0;k<4;k++){const u=N[k][p],v=N[k][r];N[k][p]=c*u-n*v;N[k][r]=n*u+c*v;}for(let k=0;k<4;k++){const u=N[p][k],v=N[r][k];N[p][k]=c*u-n*v;N[r][k]=n*u+c*v;}for(let k=0;k<4;k++){const u=V[k][p],v=V[k][r];V[k][p]=c*u-n*v;V[k][r]=n*u+c*v;}}
  let j=0;for(let k=1;k<4;k++)if(N[k][k]>N[j][j])j=k;const q=new Q(V[1][j],V[2][j],V[3][j],V[0][j]).normalize();if(q.w<0)q.set(-q.x,-q.y,-q.z,-q.w);const o=b.sub(a.applyQuaternion(q));return {q,M:spRot(q,new V3(),[o.x,o.y,o.z])};}
/* costillas, esternón y cartílagos de la postura: matriz de cada pieza (S.X) */
function spThorax(S,B,ops){const T=S.T,X={},A=[],C=[],W=[];
  for(const p of B.sc){A.push(p);C.push(spPt(T[17],p));W.push(ROM_AJ.columna.union.esternoclavicular);}
  for(const c of B.cj)if(c.i<=7){A.push(c.J);C.push(spPt(T[18-c.i],c.J));W.push(1);}
  const F=spFit(A,C,W);X.stern=F.M;
  {const M=spMul(spInv(T[17]),F.M),q=spFit([new V3(),new V3(1,0,0),new V3(0,1,0),new V3(0,0,1)],[new V3(),new V3(1,0,0),new V3(0,1,0),new V3(0,0,1)].map(p=>spPt(M,p)),[1,1,1,1]).q,p=B.sc[0].clone().lerp(B.sc[1],.5),d=spPt(M,p).sub(p),v=spLog(q),a=v.length();ops.push({jn:'stern',ang:a,ax:a>1e-9?v.multiplyScalar(1/a):new V3(1,0,0),p,tr:d,sp:1});}
  for(const c of B.cj){/* de la 1 a la 12: el extremo de cada una depende de la anterior */
    const k=c.i+c.S,r0=X['r'+(c.i-1)+c.S],up=c.i<=7?F.M:c.i>10?r0:spMix(r0,X['e'+(c.i-1)+c.S],c.su),sg=ROM_AJ.columna.union.seguimiento[c.i],a=c.E.clone().sub(c.H).normalize(),b=spPt(spInv(T[18-c.i]),spPt(up,c.E)).sub(c.H).normalize(),q=new Q().setFromUnitVectors(a,b),v=spLog(q).multiplyScalar(sg===undefined?1:sg),n=v.length();q.copy(spExp(v));
    X['r'+k]=spMul(T[18-c.i],spRot(q,c.H));X['e'+k]=up;ops.push({jn:'cv'+k,ang:n,ax:n>1e-9?v.multiplyScalar(1/n):new V3(1,0,0),p:c.H,tr:null,sp:1});}
  S.X=B.E.map(e=>X[e.x]);}
/* nivel de un hueso */
function spLev(m){const c=m.userData.c,k=vcKey(c.en);if(k){const o=VC_ORD.indexOf(k);return Math.min(o,SP_N);}
  const r=/^(\w+) rib$/.exec(c.en),i=r?SP_ORD.indexOf(r[1])+1:0;if(i)return 18-i;if(SP_ST.test(c.en))return 17;if(SP_SKULL.test(c.en))return SP_N;if(SP_GIR.test(c.en)||/finger of hand$|metacarpal|^(Scaphoid|Lunate|Triquetrum|Pisiform|Trapezium|Trapezoid|Capitate|Hamate) bone$/.test(c.en))return 17;
  if(SP_HYO.test(c.en)||SP_LARX.test(c.en))return -1;return 0;}
/* huesos del tronco y el cuello en reposo: puntos de unión de las costillas y distancia a cada hueso en una rejilla. Se rehace si cambian las mallas */
function spKey(){return GEOV+':'+BONEV+':'+meshes.length+BODY;}
function spRest(m){return m.userData.rest||m.geometry.attributes.position.array;}
function spBones(){const key=spKey();if(SPB&&SPB.key===key)return SPB;const O=meshes.filter(m=>m.userData.c&&BS(m.userData.sys)==='oseo'&&sexOk(m.userData.sys)).sort((a,b)=>a.userData.c.id<b.userData.c.id?-1:a.userData.c.id>b.userData.c.id?1:0)/* siempre en el mismo orden: el resultado no depende de qué pieza cargó antes */,sig=BODY+O.map(m=>m.geometry.uuid).join();if(SPB&&SPB.sig===sig){SPB.key=key;return SPB;}
  const B=SPB={key,sig,ix:{},E:[],cj:null,sc:null,G:[],n:(SPB?SPB.n:0)+1,lv:{}},by=(re,s)=>O.filter(m=>re.test(m.userData.c.en)&&(!s||m.userData.c.side===s)),near=(P,Z,mg)=>{/* centro de los puntos de P que están junto a Z. Los que están más lejos de la caja de Z que el mejor hallado no se miran */const st=Math.max(1,(Z.length/3/500)|0)*3,d=new Float64Array(P.length/3).fill(1e9),cZ=spCaja(Z);let mn=1e9;const dc=new Float64Array(d.length),od=[];for(let i=0;i<d.length;i++){dc[i]=spCajaD([P[i*3],P[i*3+1],P[i*3+2],P[i*3],P[i*3+1],P[i*3+2]],cZ);od.push(i);}od.sort((a,b)=>dc[a]-dc[b]);for(const i of od){if(dc[i]>mn+mg+1e-6)break;let b=1e9;for(let j=0;j<Z.length;j+=st){const e=(P[i*3]-Z[j])**2+(P[i*3+1]-Z[j+1])**2+(P[i*3+2]-Z[j+2])**2;if(e<b)b=e;}d[i]=Math.sqrt(b);if(d[i]<mn)mn=d[i];}const c=new V3();let n=0;for(let i=0;i<d.length;i++)if(d[i]<mn+mg){c.x+=P[i*3];c.y+=P[i*3+1];c.z+=P[i*3+2];n++;}return c.multiplyScalar(1/n);};
  const cat=L=>{const n=L.reduce((a,m)=>a+spRest(m).length,0),o=new Float32Array(n);let k=0;for(const m of L){o.set(spRest(m),k);k+=spRest(m).length;}return o;};
  const cat3=(P,y)=>{const o=[];for(let i=0;i<P.length;i+=3)if(P[i+1]>y||Math.abs(P[i])<0.12)o.push(P[i],P[i+1],P[i+2]);return Float32Array.from(o);};
  const ST=by(SP_ST),MN=by(/^Manubrium/),CL=['derecho','izquierdo'].map(s=>by(/^Clavicle$/,s)[0]);
  if(ST.length&&MN.length&&CL.every(Boolean)){B.sc=CL.map(c=>near(spRest(c),spRest(MN[0]),0.004));const st=cat(ST),cj=[];
    for(const [S,sd] of [['R','derecho'],['L','izquierdo']]){let pr=null;for(let i=1;i<=10;i++){const r=by(new RegExp('^'+SP_ORD[i-1]+' rib$'),sd)[0],c=by(new RegExp('^Costal cartilage of '+SP_ORD[i-1].toLowerCase()+' rib$'),sd)[0];if(!r||!c){pr=null;break;}
          const R=spRest(r),K=spRest(c),up=i<=7?st:spRest(pr.c),H=new V3();/* cabeza: los puntos más próximos a la línea media */let mn=1e9,n=0;for(let k=0;k<R.length;k+=3)mn=Math.min(mn,Math.abs(R[k]));for(let k=0;k<R.length;k+=3)if(Math.abs(R[k])<mn+0.004){H.x+=R[k];H.y+=R[k+1];H.z+=R[k+2];n++;}H.multiplyScalar(1/n);
          const x={i,S,r,c,H,E:near(R,K,0.004),J:near(K,up,0.004),M:null,su:0};x.s=spCart(x,K);if(i>7)x.su=spCart(pr,Float32Array.of(x.J.x,x.J.y,x.J.z))[0];cj.push(x);pr=x;}}
    if(cj.length===20){for(const [S,sd] of [['R','derecho'],['L','izquierdo']])for(const i of [11,12]){/* flotantes: del extremo de la cabeza a la punta */const r=by(new RegExp('^'+SP_ORD[i-1]+' rib$'),sd)[0];if(!r)continue;const R=spRest(r),H=new V3(),E=new V3();let a=0,b=0;for(let k=0;k<R.length;k+=3){if(Math.abs(R[k])<Math.abs(R[a]))a=k;}for(let k=0;k<R.length;k+=3)if((R[k]-R[a])**2+(R[k+1]-R[a+1])**2+(R[k+2]-R[a+2])**2>(R[b]-R[a])**2+(R[b+1]-R[a+1])**2+(R[b+2]-R[a+2])**2)b=k;cj.push({i,S,r,H:H.fromArray(R,a),E:E.fromArray(R,b)});}
      B.cj=cj.sort((a,b)=>a.i-b.i);}}
  /* nivel del hioides y de la laringe (rígida entera): el medio del reparto por altura en sus puntos */
  for(const [k,re] of [['hyo',SP_HYO],['lar',/^Thyroid cartilage$/]]){const m=by(re)[0];if(!m)continue;const W=spCervW(spRest(m));let s=0;for(const v of W)s+=v;B.lv[k]=17+s/W.length;}
  /* grupos de huesos con el mismo movimiento: nivel y, en costillas, esternón y cartílagos, el añadido (índice en B.E) */
  const add=(P,lev,e,k,cj)=>{if(P.length)B.G.push({P:Float32Array.from(P)/* copia: la malla se mueve en su sitio y la rejilla se hace después */,lev,e:e===undefined?-1:e,k,cj});},ex=(x,lev)=>B.ix[x]=B.E.push({x,lev})-1,LV=new Map();
  for(const m of O){const en=m.userData.c.en;if(/ rib$/.test(en)||SP_ST.test(en)||/^(Femur|Patella|Tibia|Fibula|Radius|Ulna|Scaphoid|Lunate|Triquetrum|Pisiform|Trapezium|Trapezoid|Capitate|Hamate)( bone)?$|finger of |metatars|metacarp|sesamoid/i.test(en))continue;const l=spLev(m),k=/^Atlas/.test(en)?'C1':l>=0?l:SP_HYO.test(en)?'hyo':'lar';if(!LV.has(k))LV.set(k,[]);LV.get(k).push(m);}
  for(const [k,L] of LV){const l=typeof k==='number'?k:k==='C1'?SP_N:B.lv[k];if(l!==undefined){let P=cat(L);/* del brazo, solo el extremo de arriba: colgando, el codo y la mano quedan junto al tronco */if(k===17)P=cat3(P,1.3);/* y de la pelvis, sin el pie */if(k===0)P=cat3(P,0.75).filter((v,i,A)=>A[i-i%3+1]>0.75);add(P,l,undefined,k);}}
  /* costillas, esternón y cartílagos: su movimiento es el de su pieza (B.E); el cartílago, una mezcla continua de la costilla (e) y su otro extremo (e2) */
  if(B.cj){add(cat(ST),17,ex('stern',17));for(const c of B.cj){const k=c.i+c.S,a=ex('r'+k,18-c.i);add(spRest(c.r),18-c.i,a);if(c.i>10)continue;const e=c.i<=7?B.ix.stern:ex('e'+k,18-c.i);B.ix['e'+k]=e;add(spRest(c.c),18-c.i,a,undefined,{...c,e2:e});}}
  else{for(const r of by(/ rib$/))if(spLev(r)>0)add(spRest(r),spLev(r));if(ST.length)add(cat(ST),17);}
  return B;}
/* fracción de cada punto del cartílago: 0 junto a la costilla y 1 junto al esternón (o al cartílago de encima) */
function spCart(c,P){const d=c.J.clone().sub(c.E),l=d.lengthSq(),o=new Float32Array(P.length/3);for(let i=0;i<o.length;i++){let t=((P[i*3]-c.E.x)*d.x+(P[i*3+1]-c.E.y)*d.y+(P[i*3+2]-c.E.z)*d.z)/l;t=t<0?0:t>1?1:t;o[i]=t*t*(3-2*t);}return o;}
/* reparto por altura en el cuello: niveles de C7 a C2 (0–6) según los planos de los discos, perpendiculares al eje de la columna cervical */
function spCervW(P){const L=spSegs().slice(17),n=P.length/3,o=new Float32Array(n),c=L.map(s=>s.p),D=c.map((p,k)=>{const a=c[Math.max(0,k-1)],b=c[Math.min(5,k+1)],t=b.clone().sub(a).normalize(),h0=k?p.distanceTo(c[k-1]):p.distanceTo(c[1]),h1=k<5?p.distanceTo(c[k+1]):h0;return [t.y,t.z,p.y,p.z,h0,h1];});
  for(let i=0;i<n;i++){let s=0;for(const d of D){const e=(P[i*3+1]-d[2])*d[0]+(P[i*3+2]-d[3])*d[1],w=.5+e/(e<0?d[4]:d[5]);s+=w<0?0:w>1?1:w;}o[i]=s;}return o;}
/* distancia a cada grupo de huesos: rejilla fina (7 mm) hasta 28 mm y otra de todo el tronco (27 mm) más lejos */
const SP_H=0.007,SP_R=0.028,SP_F={h:0.027,o:[-0.306,0.79,-0.27],d:[24,37,22]};
function spVox(P,h){const q=new Set(),S=[];for(let i=0;i<P.length;i+=3){const k=(Math.round(P[i]/h)+500)*1e6+(Math.round(P[i+1]/h)+100)*1e3+Math.round(P[i+2]/h)+500;if(q.has(k))continue;q.add(k);S.push(P[i],P[i+1],P[i+2]);}return S;}
function spGrid(g){if(g.D)return;const H=SP_H,R=SP_R,S=spVox(g.P,0.006),lo=[1e9,1e9,1e9],hi=[-1e9,-1e9,-1e9];for(let i=0;i<S.length;i++){const e=i%3;if(S[i]<lo[e])lo[e]=S[i];if(S[i]>hi[e])hi[e]=S[i];}
  const o=lo.map(v=>Math.floor((v-R)/H)),d=hi.map((v,e)=>Math.ceil((v+R)/H)-o[e]+1),r=Math.ceil(R/H),D=new Float32Array(d[0]*d[1]*d[2]).fill(1e3);
  for(let i=0;i<S.length;i+=3){const x=S[i]/H-o[0],y=S[i+1]/H-o[1],z=S[i+2]/H-o[2],a=Math.round(x),b=Math.round(y),c=Math.round(z);
    for(let X=Math.max(0,a-r);X<=Math.min(d[0]-1,a+r);X++)for(let Y=Math.max(0,b-r);Y<=Math.min(d[1]-1,b+r);Y++){const e=(X-x)*(X-x)+(Y-y)*(Y-y);let k=(X*d[1]+Y)*d[2]+Math.max(0,c-r);for(let Z=Math.max(0,c-r);Z<=Math.min(d[2]-1,c+r);Z++,k++){const f=e+(Z-z)*(Z-z);if(f<D[k])D[k]=f;}}}
  for(let k=0;k<D.length;k++)D[k]=Math.min(R*1.2,Math.sqrt(D[k])*H);
  const F=SP_F,L=spVox(g.P,0.02),W=new Float32Array(F.d[0]*F.d[1]*F.d[2]);let k=0;for(let a=0;a<F.d[0];a++)for(let b=0;b<F.d[1];b++)for(let c=0;c<F.d[2];c++){const x=F.o[0]+a*F.h,y=F.o[1]+b*F.h,z=F.o[2]+c*F.h;let m=1e9;for(let i=0;i<L.length;i+=3){const u=L[i]-x,v=L[i+1]-y,w=L[i+2]-z,e=u*u+v*v+w*w;if(e<m)m=e;}W[k++]=Math.sqrt(m);}
  g.o=o;g.d=d;g.D=D;g.F=W;}
function spTri(D,d,a,b,c){const i=a|0,j=b|0,k=c|0,u=a-i,v=b-j,w=c-k,s=d[2],p=(i*d[1]+j)*s+k,q=p+d[1]*s,A=D[p]+(D[p+1]-D[p])*w,B=D[p+s]+(D[p+s+1]-D[p+s])*w,E=D[q]+(D[q+1]-D[q])*w,G=D[q+s]+(D[q+s+1]-D[q+s])*w,x=A+(B-A)*v;return x+(E+(G-E)*v-x)*u;}
function spDist(g,x,y,z){const F=SP_F,cl=(v,n)=>v<0?0:v>n-1.001?n-1.001:v,f=spTri(g.F,F.d,cl((x-F.o[0])/F.h,F.d[0]),cl((y-F.o[1])/F.h,F.d[1]),cl((z-F.o[2])/F.h,F.d[2]));if(f>SP_R+0.012)return f;
  const o=g.o,d=g.d,a=x/SP_H-o[0],b=y/SP_H-o[1],c=z/SP_H-o[2];if(!(a>=0&&b>=0&&c>=0&&a<d[0]-1&&b<d[1]-1&&c<d[2]-1))return f;const n=spTri(g.D,d,a,b,c);let t=(n-0.018)/(SP_R-0.018);if(t>=1)return f;if(t<=0)return n;t=t*t*(3-2*t);return n+(f-n)*t;}
/* nivel que corresponde a un peso acumulado de la cadena lumbar o torácica (weightsFor): el reparto por altura */
function spWLev(W,C,L){if(!W)return;const s=C.segs,n=W.length;for(let i=0;i<n;i++){const w=W[i];if(w<=0)continue;if(w>=0.9999){L[i]+=s.length;continue;}let k=0;while(k<s.length-1&&w>s[k].F1)k++;L[i]+=k+(w-s[k].F0)/(s[k].F1-s[k].F0);}}
/* a qué va unida una pieza: {r:nivel, e} si es rígida; {l,J,c} por punto si no (hasta SP_K piezas de B.E, J−1, con su peso c; el resto del peso, al
   nivel l); null si la columna no la mueve. */
const SP_K=16;
function spBind(m){const u=m.userData,B=spBones();if(u.sp&&u.sp.g===m.geometry&&u.sp.n===B.n)return u.sp.b;const b=spBind0(m,B);if(b){let mx=b.r||0;if(b.l){const L=b.l,J=b.J,v=new Uint8Array(256);for(let i=0;i<L.length;i++)if(L[i]>mx)mx=L[i];for(let i=0;i<J.length;i++)v[J[i]]=1;for(let j=1;j<256;j++)if(v[j])mx=Math.max(mx,B.E[j-1].lev+.01);}else if(b.e>=0)mx+=.01;/* la costilla gira además sobre su cabeza: se mueve aunque su vértebra sea la primera quieta (la 12.ª en los movimientos torácicos) */b.mx=mx;if(b.l)spPack(b);}u.sp={g:m.geometry,n:B.n,b};return b&&b.mx>1e-4?b:u.sp.b=null;}
/* al terminar, los huecos se compactan: las piezas del punto i están en J y c desde o[i] hasta o[i+1]; ws, lo que queda por nivel */
function spPack(b){const n=b.l.length,o=new Uint32Array(n+1),ws=new Float32Array(n);let t=0;for(let i=0;i<n;i++){o[i]=t;for(let j=i*SP_K;j<(i+1)*SP_K&&b.J[j];j++)t++;}o[n]=t;const J=new Uint8Array(t),c=new Float32Array(t);t=0;
  for(let i=0;i<n;i++){let w=1;for(let j=i*SP_K;j<(i+1)*SP_K&&b.J[j];j++){J[t]=b.J[j];w-=c[t++]=b.c[j];}ws[i]=w<1e-6?0:w;}b.o=o;b.J=J;b.c=c;b.ws=ws;}
const spFill=(n,l)=>({l:new Float32Array(n).fill(l),J:new Uint8Array(n*SP_K),c:new Float32Array(n*SP_K)});
/* recto del abdomen, sus intersecciones tendinosas y la línea alba: un solo campo, sacado de la unión de los dos rectos y suavizado
   (columna.union.recto_mm) en el plano del músculo (x, y), igual en todo su grosor. Así las intersecciones van dentro del recto, sus dos caras no se
   cruzan y la pared se curva sin quebrarse bajo el reborde costal */
const SP_REC=/^(Rectus abdominis muscle|Tendinous intersection of rectus abdominis|Linea alba)/;
function spRecto(B){if(B.rec!==undefined)return B.rec;B.rec=null;const M=meshes.filter(m=>m.userData.c&&BS(m.userData.sys)==='muscular'&&/^Rectus abdominis muscle/.test(m.userData.c.en)&&sexOk(m.userData.sys));if(!M.length)return null;
  const h=.004,V=M.map(m=>[spRest(m),spBind0(m,B,1)]).filter(v=>v[1]&&v[1].l),NC=B.E.length+2,NE=NC-2;if(!V.length)return null;let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9;for(const [R] of V)for(let i=0;i<R.length;i+=3){x0=Math.min(x0,R[i]);x1=Math.max(x1,R[i]);y0=Math.min(y0,R[i+1]);y1=Math.max(y1,R[i+1]);}
  const nx=Math.ceil((x1-x0)/h)+2,ny=Math.ceil((y1-y0)/h)+2,N=nx*ny;let D=new Float32Array(N*(NC+1));const S=NC+1;
  for(const [R,b] of V)for(let i=0;i<b.l.length;i++){const a=(R[i*3]-x0)/h,c=(R[i*3+1]-y0)/h,p=a|0,q=c|0;let ws=1;for(let k=i*SP_K;k<(i+1)*SP_K&&b.J[k];k++)ws-=b.c[k];
    for(const [e,f,w] of [[0,0,(1-a+p)*(1-c+q)],[1,0,(a-p)*(1-c+q)],[0,1,(1-a+p)*(c-q)],[1,1,(a-p)*(c-q)]]){const o=((q+f)*nx+p+e)*S;D[o+NC]+=w;D[o+NE]+=w*ws;D[o+NE+1]+=w*ws*b.l[i];for(let k=i*SP_K;k<(i+1)*SP_K&&b.J[k];k++)D[o+b.J[k]-1]+=w*b.c[k];}}
  const sg=ROM_AJ.columna.union.recto_mm/1000/h,r=Math.ceil(sg*3),K=[];for(let k=-r;k<=r;k++)K.push(Math.exp(-k*k/(2*sg*sg)));
  for(const [dx,dy] of [[1,0],[0,1]]){const O=new Float32Array(D.length);for(let y=0;y<ny;y++)for(let x=0;x<nx;x++){const o=(y*nx+x)*S;for(let k=-r;k<=r;k++){const a=x+dx*k,c=y+dy*k;if(a<0||c<0||a>=nx||c>=ny)continue;const q=(c*nx+a)*S;if(!D[q+NC])continue;const w=K[k+r];for(let e=0;e<S;e++)O[o+e]+=w*D[q+e];}}D=O;}
  return B.rec={x0,y0,h,nx,ny,S,NC,NE,D};}
function spRecBind(R,F){const n=R.length/3,b=spFill(n,0),{S,NC,NE,D,nx,ny}=F,A=new Float64Array(S),id=new Int32Array(SP_K);
  for(let i=0;i<n;i++){const a=Math.min(nx-1.001,Math.max(0,(R[i*3]-F.x0)/F.h)),c=Math.min(ny-1.001,Math.max(0,(R[i*3+1]-F.y0)/F.h)),p=a|0,q=c|0;A.fill(0);
    for(const [e,f,w] of [[0,0,(1-a+p)*(1-c+q)],[1,0,(a-p)*(1-c+q)],[0,1,(1-a+p)*(c-q)],[1,1,(a-p)*(c-q)]]){const o=((q+f)*nx+p+e)*S,s=D[o+NC];if(s>0)for(let k=0;k<NC;k++)A[k]+=w*D[o+k]/s;}
    let k=0,t=A[NE];for(let e=0;e<NE;e++)t+=A[e];for(let e=0;e<NE;e++){const v=A[e];if(v<=1e-3)continue;let j=k<SP_K?k++:v>A[id[SP_K-1]]?SP_K-1:-1;if(j<0)continue;while(j>0&&A[id[j-1]]<v){id[j]=id[j-1];j--;}id[j]=e;}
    let s=A[NE];for(let j=0;j<k;j++)s+=A[id[j]];for(let j=0;j<k;j++){b.J[i*SP_K+j]=id[j]+1;b.c[i*SP_K+j]=A[id[j]]/s;}b.l[i]=A[NE]>1e-9?A[NE+1]/A[NE]:0;}
  return b;}
/* tirón de los huesos en un nodo de una malla de Q.nodo_mm común a todas las piezas: [pieza de B.E, peso…], con el peso de lo que va por nivel en
   NE y peso·nivel en NE+1. Los Q.vecinos huesos más cercanos; a cada peso se le resta el del siguiente, para que no haya saltos cuando entra o sale uno */
/* huesos que pueden estar entre los más cercanos en una celda de la rejilla gruesa: los demás no se miran */
function spCand(B,x,y,z){const F=SP_F,cl=(v,n)=>v<0?0:v>n-2?n-2:v|0,i=cl((x-F.o[0])/F.h,F.d[0]),j=cl((y-F.o[1])/F.h,F.d[1]),k=cl((z-F.o[2])/F.h,F.d[2]),q=(i*F.d[1]+j)*F.d[2]+k,C=B.cd||(B.cd=new Map());let o=C.get(q);if(o)return o;
  const s=F.d[2],e=s*F.d[1],lo=[],hi=[];for(const g of B.G){spGrid(g);const D=g.F;let a=1e9,b=0;for(const p of [q,q+1,q+s,q+s+1,q+e,q+e+1,q+e+s,q+e+s+1]){const v=D[p];if(v<a)a=v;if(v>b)b=v;}lo.push(a);hi.push(b);}
  const m=hi.slice().sort((a,b)=>a-b)[Math.min(hi.length-1,ROM_AJ.columna.union.vecinos)]+0.012;o=[];for(let g=0;g<lo.length;g++)if(lo[g]<=m)o.push(g);C.set(q,o);return o;}
function spNode(B,ix,iy,iz){const M=B.nd||(B.nd=ppNodos()||new Map()),key=(((ix+256)&511)<<18|((iy+64)&511)<<9|(iz+256)&511),o=M.get(key);if(o)return o;
  const Q=ROM_AJ.columna.union,h=Q.nodo_mm/1000,X=ix*h,Y=iy*h,Z=iz*h,mg=Q.margen_mm/1000,ex=Q.exponente,K=Q.vecinos,G=B.G,NE=B.E.length,id=[],w=[];let k=0;
  for(const g of spCand(B,X,Y,Z)){const v=1/Math.pow(spDist(G[g],X,Y,Z)+mg,ex);w[g]=v;let j=k<=K?k++:v>w[id[K]]?K:-1;if(j<0)continue;while(j>0&&w[id[j-1]]<v){id[j]=id[j-1];j--;}id[j]=g;}
  const S=new Map(),w0=w[id[K]],put=(e,v)=>{if(v>0)S.set(e,(S.get(e)||0)+v);};
  for(let a=0;a<K;a++){const g=G[id[a]],v=w[id[a]]-w0;if(g.e<0){put(NE,v);put(NE+1,v*g.lev);}else if(g.cj){const t=spCart(g.cj,[X,Y,Z])[0];put(g.e,v*(1-t));put(g.cj.e2,v*t);}else put(g.e,v);}
  const r=new Float32Array(S.size*2);let i=0;for(const [e,v] of S){r[i++]=e;r[i++]=v;}M.set(key,r);return r;}
function spBind0(m,B,bruto){const u=m.userData,c=u.c;if(!c||!RIG)return null;const en=c.en,R=spRest(m),n=R.length/3,S=c.side==='derecho'?'R':'L',ix=k=>B.ix[k]===undefined?-1:B.ix[k];
  if(SP_HYO.test(en)||SP_LARX.test(en)){const l=B.lv[SP_HYO.test(en)?'hyo':'lar'];return l===undefined?null:{r:l,e:-1};}
  if(BS(u.sys)==='oseo'){let r=/^(\w+) rib$/.exec(en),i=r?SP_ORD.indexOf(r[1])+1:0;if(i)return {r:18-i,e:ix('r'+i+S)};if(SP_ST.test(en))return {r:17,e:ix('stern')};
    r=/^Costal cartilage of (\w+) rib$/.exec(en);if(r&&B.cj){i=SP_ORD.findIndex(o=>o.toLowerCase()===r[1])+1;const cj=B.cj.find(x=>x.i===i&&x.S===S);if(cj){const b=spFill(n,18-i),t=spCart(cj,R),a=ix('r'+i+S),e=ix('e'+i+S);for(let k=0;k<n;k++){b.J[k*SP_K]=a+1;b.c[k*SP_K]=1-t[k];b.J[k*SP_K+1]=e+1;b.c[k*SP_K+1]=t[k];}return b;}}
    const l=spLev(m);return l>0?{r:l,e:-1}:null;}
  {const g=spLig(m);if(g){const b=spFill(n,0),v=k=>SP_CRA.test(k)?SP_N:B.lv[k],p=v(g.de),q=v(g.a);if(p!==undefined&&q!==undefined){if(g.de===g.a||p===q)return {r:p,e:-1};for(let i=0;i<n;i++)b.l[i]=p+(q-p)*g.t[i];return b;}}}
  if(CC_LIG.some(F=>F[0].test(en))&&BS(u.sys)==='articular')return {r:SP_N,e:-1};
  if(u.sys==='insercion'){const I=insBones(m);if(I){const b=spFill(n,0),V=I.bone.map(x=>x&&spBind(x));let ok=true;for(let k=0;k<n&&ok;k++){const v=V[I.of[k]];if(!v)continue;if(v.l){ok=false;break;}b.l[k]=v.r;if(v.e>=0){b.J[k*SP_K]=v.e+1;b.c[k*SP_K]=1;}}if(ok)return b;}}
  if(VC_AN.tri.test(en)||VC_AN.re.test(en)){const l=ppColumna(m,'l');if(l&&l.length===n){const b=spFill(n,0);b.l.set(l);return b;}}
  if(VC_AN.tri.test(en)){const T=vcTri(m);if(T){const P=T.L.map(([d,o])=>o>=0?Math.min(o,SP_N):spBind(d)),b=spFill(n,0);for(let i=0;i<n;i++){const p=P[T.pc[i]];b.l[i]=typeof p==='number'?p:!p?0:p.l?p.l[T.vi[i*3]]*T.bc[i*3]+p.l[T.vi[i*3+1]]*T.bc[i*3+1]+p.l[T.vi[i*3+2]]*T.bc[i*3+2]:p.r;}return b;}}
  if(VC_AN.re.test(en)){const A=vcAnchor(m);if(A){const b=spFill(n,0);for(let i=0;i<n;i++){const a=Math.min(A.lo[i],SP_N);b.l[i]=a+(Math.min(A.up[i],SP_N)-a)*A.t[i];}return b;}}
  if(VERT_FIX.test(en))return null;
  const hs=homeOf(m);if(SP_CES.test(en)&&BS(u.sys)==='muscular'||SP_ARM.test(hs)&&!/^arm_/.test(hs))return {r:17,e:-1};
  if(!bruto&&SP_REC.test(en)){const F=spRecto(B);if(F)return spRecBind(R,F);}
  const Wl=weightsFor(m,'lumb'),Wt=weightsFor(m,'thor');if(!Wl&&!Wt)return null;
  if(/^(head|jaw|maxilla)$/.test(hs)&&(!/^(muscular|piel|fascia)$/.test(BS(u.sys))||BS(u.sys)==='muscular'&&!spToca(m,g=>g.lev>0&&g.lev<SP_N||g.k==='C1',.008,'c')))return {r:SP_N,e:-1};/* cara, masticadores y demás músculos que solo tocan el cráneo y la mandíbula: enteros con la cabeza */
  const b=spFill(n,0),L=b.l,arm=/^arm_/.test(hs),Q=ROM_AJ.columna.union,wb=1/Math.pow((Q.fondo_mm+Q.margen_mm)/1000,Q.exponente),NE=B.E.length,A=new Float64Array(NE+2),h0=Q.nodo_mm/1000,id=new Int32Array(SP_K),CN=[];let cx=1e9,cy=0,cz=0;
  spWLev(Wl,vcChain('lumb'),L);spWLev(Wt,vcChain('thor'),L);{const C=spCervW(R);for(let i=0;i<n;i++)L[i]+=C[i];}
  for(let i=0;i<n;i++){const X=R[i*3],Y=R[i*3+1],Z=R[i*3+2],o=i*SP_K;
    let f=1;if(arm){f=(Y-1.25)/0.07;f=f<=0?0:f>1?1:f*f*(3-2*f);}/* del brazo, solo lo que está junto a la axila */
    let h=(Y-0.84)/0.08;h=h<=0?0:h>1?1:h*h*(3-2*h);/* por debajo de la pelvis no hay columna que seguir */
    if(f*h<=0){L[i]=17*(1-f)*h;continue;}
    const gx=X/h0,gy=Y/h0,gz=Z/h0,x0=Math.floor(gx),y0=Math.floor(gy),z0=Math.floor(gz);
    if(x0!==cx||y0!==cy||z0!==cz){cx=x0;cy=y0;cz=z0;for(let a=0;a<8;a++)CN[a]=spNode(B,x0+(a&1),y0+(a>>1&1),z0+(a>>2));}
    A.fill(0);for(let a=0;a<8;a++){const p=(a&1?gx-x0:1-gx+x0)*(a&2?gy-y0:1-gy+y0)*(a&4?gz-z0:1-gz+z0);if(p<1e-4)continue;const N=CN[a];for(let q=0;q<N.length;q+=2)A[N[q]]+=p*N[q+1];}
    let s=wb,sl=A[NE]+wb,l=A[NE+1]+wb*L[i],q=0;s+=A[NE];
    for(let e=0;e<NE;e++){const v=A[e];if(v<=0)continue;s+=v;let k;if(q<SP_K)k=q++;else{const w=id[SP_K-1];if(A[w]>=v){sl+=v;l+=v*B.E[e].lev;continue;}sl+=A[w];l+=A[w]*B.E[w].lev;k=SP_K-1;}while(k>0&&A[id[k-1]]<v){id[k]=id[k-1];k--;}id[k]=e;}
    const g=f*h/s,mn=s*Q.poda;let z=0;for(let k=0;k<q;k++){const e=id[k],v=A[e]-mn,c=v>0?v:0,d=A[e]-c;sl+=d;l+=d*B.E[e].lev;if(c>0){b.J[o+z]=e+1;b.c[o+z++]=c*g;}}
    l=l*g+17*(1-f)*h;sl=sl*g+(1-f)*h+(1-h);L[i]=sl>1e-9?l/sl:0;}
  /* lo que apenas cambia de nivel en toda la pieza va entero con el hueso de ese nivel: del axis al cráneo (suboccipitales), hioides (tendón del digástrico) o laringe (sus músculos propios) */
  if(BS(u.sys)==='muscular'&&!b.c.some(v=>v>.06)){let lo=1e9,hi=-1e9;for(const v of L){if(v<lo)lo=v;if(v>hi)hi=v;}if(lo>17&&hi-lo<.9){const md=(lo+hi)/2;let r=null,d=.8;for(const v of [SP_N,B.lv.hyo,B.lv.lar])if(v!==undefined&&Math.abs(v-md)<d){d=Math.abs(v-md);r=v;}if(r!==null)return {r,e:-1};}}
  return b;}
/* cabeza («ao» y «aa»): mismos huesos y mismos pesos que en la columna. W: reparto de weightsFor0; cada punto se acerca al valor de los huesos que
   tiene al lado (cráneo 1; atlas 0 y 1; del axis para abajo, 0). El hioides y la laringe van enteros con una parte del giro de la cabeza
   (columna.union.cabeza, por revisar) */
/* ¿tiene la pieza algún punto a menos de d de los huesos que cumplen f? */
function spToca(m,f,d,q){const g0=ppColumna(m,q);if(g0!==undefined)return !!g0;const r=spToca0(m,f,d);(m.userData.spT=m.userData.spT||{})[q]=r;return r;}
/* caja de unos puntos y distancia entre dos cajas */
function spCaja(P){const c=[1e9,1e9,1e9,-1e9,-1e9,-1e9];for(let i=0;i<P.length;i+=3)for(let e=0;e<3;e++){const v=P[i+e];if(v<c[e])c[e]=v;if(v>c[e+3])c[e+3]=v;}return c;}
function spCajaD(a,b){let s=0;for(let e=0;e<3;e++){const v=Math.max(0,a[e]-b[e+3],b[e]-a[e+3]);s+=v*v;}return Math.sqrt(s);}
function spToca0(m,f,d){const R=spRest(m),cR=spCaja(R),F=spBones().G.filter(f).filter(g=>spCajaD(cR,g.bx||(g.bx=spCaja(g.P)))<d+.02);/* 20 mm: más de lo que la rejilla puede acortar una distancia */for(const g of F)spGrid(g);for(let i=0;i<R.length;i+=3)for(const g of F)if(spDist(g,R[i],R[i+1],R[i+2])<d)return true;return false;}
const SP_CRA=/^(temporal|mandibula)$/;
/* ligamentos y músculos entre el cráneo, el hioides y la laringe (columna.union.ligamentos): t = 0 en la inserción del primer hueso y 1 en la del segundo, por la distancia a
   cada uno; así los extremos llevan justo el giro de su hueso, en la columna y en la cabeza, y no se sueltan */
function spLig(m){const u=m.userData;if(!/^(articular|muscular)$/.test(BS(u.sys)))return null;const F=ROM_AJ.columna.union.ligamentos.lista[u.c.en];if(!F)return null;const R=spRest(m),k=spKey();if(u.spLg&&u.spLg.R===R&&u.spLg.k===k)return u.spLg.g;
  const re={temporal:/^Temporal bone$/,mandibula:/^Mandible$/,hyo:SP_HYO,lar:SP_LARX},z=ROM_AJ.columna.union.ligamentos[BS(u.sys)==='muscular'?'insercion_musculo_mm':'insercion_mm']/1000,P=F.map(x=>meshes.filter(o=>BS(o.userData.sys)==='oseo'&&sexOk(o.userData.sys)&&re[x].test(o.userData.c.en)&&(x!=='temporal'||!u.c.side||o.userData.c.side===u.c.side)).map(spRest));let g=null;const gd=ppColumna(m,'g');
  if(gd&&gd.length===R.length/3)g={de:F[0],a:F[1],t:gd};else if(P[0].length&&P[1].length){const n=R.length/3,t=new Float32Array(n),D=(L,i)=>{let b=1e9;const x=R[i],y=R[i+1],w=R[i+2];for(const Q of L)for(let j=0;j<Q.length;j+=3){const e=(Q[j]-x)**2+(Q[j+1]-y)**2+(Q[j+2]-w)**2;if(e<b)b=e;}return Math.max(0,Math.sqrt(b)-z);};
    if(F[0]!==F[1])for(let i=0;i<n;i++){const a=D(P[0],i*3),b=D(P[1],i*3);t[i]=a+b>1e-9?a/(a+b):.5;}g={de:F[0],a:F[1],t};}
  u.spLg={R,k,g};return g;}
function spHeadF(g,jn){if(g.k===SP_N)return 1;if(g.k==='C1')return jn==='aa'?1:0;return g.k==='hyo'||g.k==='lar'?ROM_AJ.columna.union.cabeza[g.k][jn]:0;}
const spCuello=(en,jn)=>SP_HYO.test(en)?ROM_AJ.columna.union.cabeza.hyo[jn]:SP_LARX.test(en)?ROM_AJ.columna.union.cabeza.lar[jn]:null;
function spHead(m,jn,W){const u=m.userData,c=u.c;if(!c||!spSegs())return W;const en=c.en,n=spRest(m).length/3;
  {const f=spCuello(en,jn);if(f!==null)return f>0?new Float32Array(n).fill(f):null;}
  {const g=spLig(m);if(g){const v=k=>SP_CRA.test(k)?1:ROM_AJ.columna.union.cabeza[k][jn],p=v(g.de),q=v(g.a);return g.t.map(t=>p+(q-p)*t);}}
  /* los músculos que van enteros con la cabeza (spBind0) llevan todo su giro: también el masetero, que se quedaba atrás */
  if(BS(u.sys)==='muscular'&&/^(head|jaw|maxilla)$/.test(homeOf(m))&&!spToca(m,g=>g.lev>0&&g.lev<SP_N||g.k==='C1',.008,'c'))return new Float32Array(n).fill(1);
  if(BS(u.sys)==='oseo'||u.sys==='insercion'||SP_CES.test(en))return W;const R=spRest(m);let y=-1e9;for(let i=1;i<R.length;i+=3)if(R[i]>y)y=R[i];if(y<1.42)return W;if(!spToca(m,g=>g.k==='hyo'||g.k==='lar',.008,'h'))return W;/* solo lo que toca el hioides o la laringe */const hs=homeOf(m);if(SP_ARM.test(hs)||/^(head|jaw|maxilla)$/.test(hs)&&!/^(muscular|piel|fascia)$/.test(BS(u.sys)))return W;
  const Q=ROM_AJ.columna.union,mg=Q.margen_mm/1000,wb=1/Math.pow(Q.fondo_mm/1000+mg,Q.exponente),G=spBones().G.filter(g=>g.lev>=17&&g.k!==undefined).map(g=>{spGrid(g);return [g,spHeadF(g,jn)];}),o=new Float32Array(n);let any=false;
  for(let i=0;i<n;i++){const X=R[i*3],Y=R[i*3+1],Z=R[i*3+2];let s=wb,l=wb*(W?W[i]:0);for(const [g,f] of G){const w=1/Math.pow(spDist(g,X,Y,Z)+mg,Q.exponente);s+=w;l+=w*f;}const v=l/s;o[i]=v;if(v>0.001)any=true;}
  return any?o:null;}
/* matriz de una pieza rígida */
function spRig(S,b){if(b.e>=0)return S.X[b.e];const k=Math.min(SP_N,Math.floor(b.r)),t=b.r-k,G=t>1e-6&&S.G[k];let M=S.T[k];if(G)M=spMul(M,spRot(new Q().setFromAxisAngle(G.ax,G.ang*t),G.p));return M;}
/* giros (y su peso) que lleva entera una pieza rígida: su portadora en la GPU (kpCands) */
function spCarN(b){const o=[];if(!b||b.l)return o;for(let k=0;k<Math.ceil(b.r-1e-6);k++)o.push([spSegs()[k].jn,Math.min(1,+(b.r-k).toFixed(4))]);if(b.e>=0){const x=SPB.E[b.e].x;o.push([x==='stern'?x:'cv'+x.slice(1),1]);}return o;}
/* última etapa de deform: coloca todas las piezas visibles sobre la columna de la postura. Parte de lo ya calculado (miembros, cabeza) o del reposo */
/* ¿llega la pieza a la altura del cuello? Si solo se mueve el cuello, las demás no se miran (ni se calcula su unión) */
function spAlta(m){const u=m.userData;if(u.spY===undefined||u.spYg!==m.geometry){const R=spRest(m);let y=-1e9;for(let i=1;i<R.length;i+=3)if(R[i]>y)y=R[i];u.spY=y;u.spYg=m.geometry;}return u.spY>spSegs()[17].p.y-0.1;}
function spStage(touched,S){const T=S.T.map(M=>Float64Array.from(M)),XX=S.X.map(M=>M&&Float64Array.from(M));
  for(const m of meshes){if(KP.only&&!KP.only.has(m)||!visibleDeep(m)||S.lo>=17&&!spAlta(m))continue;const b=spBind(m);if(!b||b.mx<=S.lo+1e-5)continue;
    const u=m.userData,g=m.geometry,pa=g.attributes.position,na=g.attributes.normal,P=pa.array,N=na.array;if(!u.rest){u.rest=P.slice();u.restN=N.slice();}const on=touched.has(m),A=on?P:u.rest,AN=on?N:u.restN,n=P.length/3;
    if(!b.l){const M=spRig(S,b),[a,c,d,e,f,h,i,j,k,X,Y,Z]=M;for(let q=0;q<P.length;q+=3){const x=A[q],y=A[q+1],z=A[q+2],p=AN[q],r=AN[q+1],s=AN[q+2];P[q]=a*x+c*y+d*z+X;P[q+1]=e*x+f*y+h*z+Y;P[q+2]=i*x+j*y+k*z+Z;N[q]=a*p+c*r+d*s;N[q+1]=e*p+f*r+h*s;N[q+2]=i*p+j*r+k*s;}}
    else{const L=b.l,J=b.J,C=b.c,O=b.o,WS=b.ws;for(let i=0;i<n;i++){const l=L[i],k=l>=SP_N?SP_N-1:l|0,t=l-k,E=T[k],F=T[k+1],q=i*3,w1=WS[i]*t,w0=WS[i]-w1;
        let a=E[0]*w0+F[0]*w1,b1=E[1]*w0+F[1]*w1,c=E[2]*w0+F[2]*w1,d=E[3]*w0+F[3]*w1,e=E[4]*w0+F[4]*w1,f=E[5]*w0+F[5]*w1,h=E[6]*w0+F[6]*w1,i1=E[7]*w0+F[7]*w1,j1=E[8]*w0+F[8]*w1,tx=E[9]*w0+F[9]*w1,ty=E[10]*w0+F[10]*w1,tz=E[11]*w0+F[11]*w1;
        for(let j=O[i],jf=O[i+1];j<jf;j++){const X=XX[J[j]-1],w=C[j];a+=X[0]*w;b1+=X[1]*w;c+=X[2]*w;d+=X[3]*w;e+=X[4]*w;f+=X[5]*w;h+=X[6]*w;i1+=X[7]*w;j1+=X[8]*w;tx+=X[9]*w;ty+=X[10]*w;tz+=X[11]*w;}
        const x=A[q],y=A[q+1],z=A[q+2],p=AN[q],r=AN[q+1],s=AN[q+2];P[q]=a*x+b1*y+c*z+tx;P[q+1]=d*x+e*y+f*z+ty;P[q+2]=h*x+i1*y+j1*z+tz;
        const nx=a*p+b1*r+c*s,ny=d*p+e*r+f*s,nz=h*p+i1*r+j1*s,v=1/(Math.sqrt(nx*nx+ny*ny+nz*nz)||1);N[q]=nx*v;N[q+1]=ny*v;N[q+2]=nz*v;}
      if(VC_AN.tri.test(u.c.en)){g.computeVertexNormals();vcNrm(u.c.id,g);}}
    pa.needsUpdate=true;na.needsUpdate=true;bsFast(g);touched.add(m);}}
