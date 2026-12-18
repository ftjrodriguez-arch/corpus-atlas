/* Genera data/cartilago.json: carillas articulares de las articulaciones sinoviales de los miembros.
   Uso: servidor local y `node tools/cartilago/generar.js http://localhost:8765/index.html data/cartilago.json`
   (necesita playwright en NODE_PATH, como tools/pruebas).

   El valor horneado «vattr.b» (tools/vattr.py) solo mide si hay otro hueso a menos de 7 mm en reposo: marca los alvéolos
   dentarios o la sindesmosis tibiofibular y casi no marca los cóndilos, la tróclea, la rótula ni el húmero distal. Aquí una
   carilla es la superficie que se enfrenta al otro hueso de SU articulación en alguna postura del recorrido, según el
   propio simulador: para cada par de huesos y cada postura se marcan los vértices que tienen delante (en la dirección de
   su normal), a menos de «d», una superficie del otro hueso orientada en sentido contrario. Después se quitan las islas
   pequeñas, se rellenan los huecos y se suaviza el borde. Se usan las mallas de alta resolución del lado derecho (las del
   izquierdo son su reflejo); la app traslada el resultado a cualquier malla del mismo hueso por cercanía.

   Solo entran los pares de la lista. Fuera quedan, porque el método o el modelo no son fiables ahí:
   - las cigapofisarias, que sí tienen cartílago hialino (y, en general, columna y costillas), y la sacroilíaca;
   - la temporomandibular, la acromioclavicular y la esternoclavicular, con fibrocartílago, y la sínfisis del pubis;
   - los sesamoideos, sin analizar;
   - las caras laterales entre metacarpianos, entre metatarsianos, entre cuñas y entre el cuboides y la cuña lateral: mezclan
     carilla e inserción de ligamentos. En el cuboides, la superficie enfrentada crece sin escalón de 108 mm² (a 0,6 mm)
     a 378 mm² (a 3 mm), así que no hay un límite que separe la carilla;
   - la tibiofibular proximal (los huesos casi se tocan y la carilla saldría mayor que la real);
   - la cara distal de la cabeza del cúbito, que sí tiene cartílago frente al disco: en el modelo el disco está desplazado
     hacia el radio y solo cubre parte de esa cara, y la fóvea no tiene relieve, así que no se puede delimitar.
   Los pares del tobillo solo usan flexión dorsal y plantar: el reparto de la inversión y la eversión entre la subastragalina
   y la mediotarsiana (ankleSplit, v173) no cambia sus carillas.
   En el carpo, los pares incluyen la zona donde se insertan los ligamentos interóseos (ver LIG): su carilla sale mayor que
   la real. Todo está pendiente de revisión profesional.

   Zonas: «esfera» (cadera y hombro) ajusta una esfera a lo que está enfrentado en reposo y solo admite lo que queda a
   menos de 1,6 mm de ella (2 mm en la cavidad): así no entran el cuello, los tubérculos, la fosa del acetábulo ni el
   acromion; «maleolo» y «extremos» limitan la altura dentro del hueso; en la cabeza del cúbito, «extremos» quita además lo
   que mira hacia medial: el simulador deja quieto el cúbito y hace girar el radio unos 170°, y marcaba así el lado cubital,
   que no es articular (es un límite prudente: no mide dónde acaba la carilla y tampoco llega a su parte posterolateral);
   «rotula» solo admite lo que mira hacia atrás (a 60° o menos) y no hacia arriba: así no entra la base, donde se inserta
   el tendón del cuádriceps; «meseta» solo admite lo que mira hacia arriba en el extremo de la tibia y tiene encima un
   cóndilo (queda más lejos, porque en medio está el menisco).

   Salida: {v, b:{hueso:{o:[x,y,z], k:[claves], n, d}}, f:{…mallas propias de la mujer…}}. d = base64 de n registros de
   9 bytes: x, y, z (Uint16, pasos de 0,05 mm desde o), clave (índice en k), peso 0–255 y medio espacio articular en
   reposo (pasos de 0,02 mm; 255 = no enfrentado en reposo). La app usa el peso para el color de la superficie y, con el
   grosor objetivo didáctico de cada clave (CAP_CART), para el volumen del corte. */
const {chromium}=require('playwright');const fs=require('fs');
const [,,URL_='http://localhost:8765/index.html',OUT='data/cartilago.json']=process.argv;
const FIN=['second','third','fourth','fifth'],ORD=['First','Second','Third','Fourth','Fifth'];
/* posturas: [id de ROM, movimiento, ángulos] */
const H=[['hombro','Flexión',[60,120,170]],['hombro','Extensión',[30,60]],['hombro','Abducción',[45,90,135,170]],['hombro','Aducción',[30]],['hombro','Rotación interna',[35,70]],['hombro','Rotación externa',[45,90]],['hombro','Abducción horizontal',[45]],['hombro','Aducción horizontal',[60,120]]];
const CA=[['cadera','Flexión',[30,60,90,120]],['cadera','Extensión',[10,20]],['cadera','Abducción',[22,45]],['cadera','Aducción',[30]],['cadera','Rotación interna',[45]],['cadera','Rotación externa',[45]]];
const R=[['rodilla','Flexión',[15,30,45,60,75,90,105,120,135]]];
const T=[['tobillo','Dorsiflexión',[8]],['tobillo','Flexión plantar',[15,30]]];/* en los extremos, la tibia topa con el cuello y la apófisis posterior, que no son articulares */
const C=[['codo','Flexión',[20,40,60,80,100,115]]];/* más allá, la coronoides entra en su fosa, que no es articular */
const A=[['antebrazo','Pronación',[40,80]],['antebrazo','Supinación',[40,80]]];
const M=[['muneca','Flexión',[35,70]],['muneca','Extensión',[35,70]],['muneca','Desviación radial',[20]],['muneca','Desviación cubital',[30]]];
const D=[['dedos','Flexión',[30,60,90]],['dedos','Extensión',[40]]];
const PU=[['pulgar','Flexión',[25,50]],['pulgar','Extensión',[20]]];
const DP=[['dedospie','Flexión',[25,45]],['dedospie','Extensión',[35,70]]];
/* pares: [hueso, clave, hueso, clave, distancia máx. en mm (o [en el primero, en el segundo]), posturas, área mínima de una carilla en mm²] */
const P=[['Femur','femur_cabeza','Hip bone','acetabulo',5,CA,150,'esfera'],['Femur','femur_condilos','Tibia','tibia_meseta',[9,17],R,150,'meseta'],['Femur','femur_troclea','Patella','rotula',[7,9],R,120,'rotula'],
 ['Talus','tobillo','Tibia','tobillo',4,T,60],['Talus','tobillo','Fibula','tobillo',3.5,T,40,'maleolo'],
 ['Talus','tarso','Calcaneus','tarso',3.5,[],40],['Talus','tarso','Navicular bone','tarso',3.5,[],60],['Calcaneus','tarso','Cuboid bone','tarso',3.5,[],60],
 ['Humerus','humero_cabeza','Scapula','glenoides',5,H,100,'esfera'],['Humerus','humero_distal','Ulna','ulna',6.5,C,60],['Humerus','humero_distal','Radius','radio_cabeza',7.5,C,40],
 ['Radius','radiocubital','Ulna','radiocubital',3.2,A,20,'extremos'],['Radius','radiocarpiana','Scaphoid bone','radiocarpiana',4,M,30],['Radius','radiocarpiana','Lunate bone','radiocarpiana',4,M,30]];
for(const [a,b] of [['Scaphoid bone','Lunate bone'],['Scaphoid bone','Capitate bone'],['Scaphoid bone','Trapezium bone'],['Scaphoid bone','Trapezoid bone'],['Lunate bone','Capitate bone'],['Lunate bone','Triquetrum bone'],['Triquetrum bone','Hamate bone'],['Triquetrum bone','Pisiform bone'],['Capitate bone','Hamate bone'],['Capitate bone','Trapezoid bone'],['Trapezium bone','Trapezoid bone']])P.push([a,'carpo',b,'carpo',2.8,[],12]);
for(const [a,b] of [['Trapezium bone',0],['Trapezium bone',1],['Trapezoid bone',1],['Capitate bone',1],['Capitate bone',2],['Hamate bone',3],['Hamate bone',4]])P.push([a,'carpometacarpiana',ORD[b]+' metacarpal bone','carpometacarpiana',2.8,[],15]);
P.push(['First metacarpal bone','metacarpofalangica','Proximal phalanx of first finger of hand','metacarpofalangica',3.5,PU,20],['Proximal phalanx of first finger of hand','interfalangica','Distal phalanx of first finger of hand','interfalangica',3,PU,12]);
FIN.forEach((f,i)=>P.push([ORD[i+1]+' metacarpal bone','metacarpofalangica',`Proximal phalanx of ${f} finger of hand`,'metacarpofalangica',3.5,D,20],[`Proximal phalanx of ${f} finger of hand`,'interfalangica',`Middle phalanx of ${f} finger of hand`,'interfalangica',3,D,12],[`Middle phalanx of ${f} finger of hand`,'interfalangica',`Distal phalanx of ${f} finger of hand`,'interfalangica',3,D,10]));
for(const c of ['Medial','Intermediate','Lateral'])P.push(['Navicular bone','tarso',c+' cuneiform bone','tarso',3,[],30]);
for(const [a,b] of [['Medial cuneiform bone',0],['Intermediate cuneiform bone',1],['Lateral cuneiform bone',2],['Cuboid bone',3],['Cuboid bone',4]])P.push([a,'tarsometatarsiana',ORD[b]+' metatarsal bone','tarsometatarsiana',2.8,[],25]);
P.push(['First metatarsal bone','metatarsofalangica','Proximal phalanx of first finger of foot','metatarsofalangica',3.5,DP,40],['Proximal phalanx of first finger of foot','interfalangica_pie','Distal phalanx of first finger of foot','interfalangica_pie',3,DP,20]);
FIN.forEach((f,i)=>P.push([ORD[i+1]+' metatarsal bone','metatarsofalangica',`Proximal phalanx of ${f} finger of foot`,'metatarsofalangica',3.5,DP,20],[`Proximal phalanx of ${f} finger of foot`,'interfalangica_pie',`Middle phalanx of ${f} finger of foot`,'interfalangica_pie',3,DP,10],[`Middle phalanx of ${f} finger of foot`,'interfalangica_pie_distal',`Distal phalanx of ${f} finger of foot`,'interfalangica_pie_distal',3,DP,8]));

/* Ligamentos que se insertan dentro de la zona enfrentada: lo que tocan no es carilla. [ligamento, huesos, distancia en m].
   Los interóseos del carpo no entran: en el modelo son una banda de 1–4 mm en mitad de la cara, que no dibuja su inserción. */
const LIG=[['Ligament of head of femur',['Femur'],.0018],['Talocalcaneal interosseous ligament',['Talus','Calcaneus'],.001]];

/* se ejecuta dentro de la página (window.__qa.ev): solo usa lo que ya existe en la app */
const CODIGO=`(async(P,LIG,soloF)=>{
 const bone=en=>meshes.find(m=>m.userData.sys==='oseo'&&m.userData.c.en===en&&m.userData.c.side==='derecho');
 const G={},ML={};for(const q of P)for(const en of [q[0],q[2]])if(!G[en]){const m=bone(en);if(!m)throw new Error('falta '+en);const g=m.geometry,u=m.userData;
   G[en]={m,n:g.attributes.position.count,ix:g.index.array,rest:(u.rest||g.attributes.position.array).slice(),rn:(u.restN||g.attributes.normal.array).slice(),w:{},cap:{}};}
 const pose=s=>{if(!s){curJ=ROM.find(j=>j.id==='hombro');curM=curJ.moves[0];angle=0;}else{curJ=ROM.find(j=>j.id===s[0]);curM=curJ.moves.find(m=>m.n===s[1]);if(!curM)throw new Error('falta '+s);angle=s[2];}applyPose();};
 const get=en=>{const g=G[en].m.geometry;return {p:g.attributes.position.array.slice(),n:g.attributes.normal.array.slice()};};
 const rep=[];const poses=[null];for(const q of P)for(const s of q[5])for(const a of s[2]){const k=[s[0],s[1],a];if(!poses.some(x=>x&&x.join()===k.join()))poses.push(k);}
 const CELL=.002;
 /* muestras de la superficie de B (≤ 0,8 mm) cerca de A, en una rejilla */
 const muestra=(B,ix,lo,hi,solo)=>{const H=new Map(),p=B.p,nn=B.n;const add=(x,y,z,a,b,c)=>{if(x<lo[0]||y<lo[1]||z<lo[2]||x>hi[0]||y>hi[1]||z>hi[2])return;const k=(Math.floor(x/CELL)+2048)*16777216+(Math.floor(y/CELL)+512)*4096+(Math.floor(z/CELL)+2048);let l=H.get(k);if(!l)H.set(k,l=[]);l.push(x,y,z,a,b,c);};
  for(let i=0;i<ix.length;i+=3){const a=ix[i]*3,b=ix[i+1]*3,c=ix[i+2]*3;let out=false;if(solo&&!(solo[a/3]&&solo[b/3]&&solo[c/3]))continue;for(let j=0;j<3;j++)if(Math.max(p[a+j],p[b+j],p[c+j])<lo[j]||Math.min(p[a+j],p[b+j],p[c+j])>hi[j])out=true;if(out)continue;
   const L=Math.max(Math.hypot(p[a]-p[b],p[a+1]-p[b+1],p[a+2]-p[b+2]),Math.hypot(p[a]-p[c],p[a+1]-p[c+1],p[a+2]-p[c+2]),Math.hypot(p[c]-p[b],p[c+1]-p[b+1],p[c+2]-p[b+2])),N=Math.max(1,Math.ceil(L/.0008));
   for(let s=0;s<=N;s++)for(let t=0;t<=N-s;t++){const u=s/N,v=t/N,w=1-u-v,f=j=>w*p[a+j]+u*p[b+j]+v*p[c+j],g=j=>w*nn[a+j]+u*nn[b+j]+v*nn[c+j];const l=Math.hypot(g(0),g(1),g(2))||1;add(f(0),f(1),f(2),g(0)/l,g(1)/l,g(2)/l);}}
  return H;};
 const enfrenta=(Ae,A,Be,B,key,d,zona,rest)=>{const cono=zona==='meseta'&&Ae==='Tibia'?.93:.75;const n=G[Ae].n,W=G[Ae].w[key]||(G[Ae].w[key]=new Float32Array(n)),K=G[Ae].cap[key]||(G[Ae].cap[key]=new Float32Array(n).fill(9));
  const lo=[9,9,9],hi=[-9,-9,-9];for(let i=0;i<A.p.length;i+=3)for(let j=0;j<3;j++){lo[j]=Math.min(lo[j],A.p[i+j]-d);hi[j]=Math.max(hi[j],A.p[i+j]+d);}
  const H=muestra(B,G[Be].ix,lo,hi,cono>.9?G[Be].w.femur_condilos:null),r=Math.ceil(d/CELL);
  let bl=[9,9,9],bh=[-9,-9,-9];for(let i=0;i<B.p.length;i+=3)for(let j=0;j<3;j++){bl[j]=Math.min(bl[j],B.p[i+j]-d);bh[j]=Math.max(bh[j],B.p[i+j]+d);}
  const ry=G[Ae].rest;let y0=9,y1=-9;for(let i=1;i<ry.length;i+=3){y0=Math.min(y0,ry[i]);y1=Math.max(y1,ry[i]);}
  const E=zona==='esfera'?G[Ae].esf:null;
  for(let i=0;i<n;i++){const x=A.p[i*3],y=A.p[i*3+1],z=A.p[i*3+2];if(E&&Math.abs(Math.hypot(ry[i*3]-E[0],ry[i*3+1]-E[1],ry[i*3+2]-E[2])-E[3])>E[4])continue;if(x<bl[0]||y<bl[1]||z<bl[2]||x>bh[0]||y>bh[1]||z>bh[2])continue;
   const u=(ry[i*3+1]-y0)/(y1-y0);if(zona==='meseta'&&Ae==='Tibia'&&(u<.95||G[Ae].rn[i*3+1]<.8))continue;if(zona==='extremos'&&((u>.05&&u<(Ae==='Ulna'?.86:.95))||(Ae==='Ulna'&&u<=.05&&G[Ae].rn[i*3]>0)))continue;if(zona==='rotula'&&Ae==='Patella'&&(G[Ae].rn[i*3+2]>-.5||G[Ae].rn[i*3+1]>.6))continue;if(zona==='maleolo'&&u>.075&&Ae==='Fibula')continue;
   const a=A.n[i*3],b=A.n[i*3+1],c=A.n[i*3+2];let best=9;const cx=Math.floor(x/CELL)+2048,cy=Math.floor(y/CELL)+512,cz=Math.floor(z/CELL)+2048;
   for(let X=-r;X<=r;X++)for(let Y=-r;Y<=r;Y++)for(let Z=-r;Z<=r;Z++){const l=H.get((cx+X)*16777216+(cy+Y)*4096+cz+Z);if(!l)continue;for(let k=0;k<l.length;k+=6){const dx=l[k]-x,dy=l[k+1]-y,dz=l[k+2]-z,D=Math.hypot(dx,dy,dz);if(D>d||D>=best)continue;
     if(l[k+3]*a+l[k+4]*b+l[k+5]*c>-.35)continue;const h=dx*a+dy*b+dz*c;
     /* delante (con algo de margen lateral) o ligeramente dentro, si el simulador los solapa un poco */
     if(h>cono*D||(h<0&&h>-.0025&&D<.003))best=D;}}
   if(best<9){W[i]=1;if(rest)K[i]=Math.min(K[i],best/2);}}};
 /* esfera por mínimos cuadrados (con rechazo de los puntos alejados) de los vértices de «en» enfrentados en reposo */
 const esfera=(en,key,tol)=>{const g=G[en],W=g.w[key],p=g.rest;let L=[];for(let i=0;i<g.n;i++)if(W[i])L.push(i);let S=null;
  for(let t=0;t<12;t++){const M=Array.from({length:4},()=>new Float64Array(5));for(const i of L){const v=[p[i*3],p[i*3+1],p[i*3+2],1],b=v[0]*v[0]+v[1]*v[1]+v[2]*v[2];for(let a=0;a<4;a++){for(let c=0;c<4;c++)M[a][c]+=v[a]*v[c];M[a][4]+=v[a]*b;}}
   for(let a=0;a<4;a++){let m=a;for(let c=a+1;c<4;c++)if(Math.abs(M[c][a])>Math.abs(M[m][a]))m=c;[M[a],M[m]]=[M[m],M[a]];for(let c=0;c<4;c++)if(c!==a){const f=M[c][a]/M[a][a];for(let d=a;d<5;d++)M[c][d]-=f*M[a][d];}}
   const q=M.map((r,a)=>r[4]/r[a]),c=[q[0]/2,q[1]/2,q[2]/2],R=Math.sqrt(q[3]+c[0]**2+c[1]**2+c[2]**2);S=[...c,R,tol];
   const e=i=>Math.abs(Math.hypot(p[i*3]-c[0],p[i*3+1]-c[1],p[i*3+2]-c[2])-R);const N=L.slice().sort((a,b)=>e(a)-e(b)).slice(0,Math.max(40,Math.ceil(L.length*.94)));if(N.length===L.length||e(N[N.length-1])<.0008){break;}L=N;}
  return S;};
 for(const q of P)if(q[7]==='esfera'&&!(soloF&&!soloF.includes(q[0])&&!soloF.includes(q[2]))){pose(null);const A=get(q[0]),B=get(q[2]);enfrenta(q[0],A,q[2],B,q[1],q[4]/1e3,'',false);enfrenta(q[2],B,q[0],A,q[3],q[4]/1e3,'',false);
   G[q[0]].esf=esfera(q[0],q[1],.0016);G[q[2]].esf=esfera(q[2],q[3],.002);rep.push(q[0]+' / '+q[2]+' esferas: radio '+(G[q[0]].esf[3]*1e3).toFixed(1)+' y '+(G[q[2]].esf[3]*1e3).toFixed(1)+' mm, centros a '+(Math.hypot(...[0,1,2].map(j=>G[q[0]].esf[j]-G[q[2]].esf[j]))*1e3).toFixed(1)+' mm');
   for(const [e,k] of [[q[0],q[1]],[q[2],q[3]]]){delete G[e].w[k];delete G[e].cap[k];}}
 for(const s of [...poses,...poses.filter(s=>!s||s[0]==='rodilla').map(s=>({s}))]){const mes=!!(s&&s.s!==undefined),st=mes?s.s:s;pose(st);await new Promise(z=>setTimeout(z,0));
  for(const q of P){if(st&&!q[5].some(x=>x[0]===st[0]&&x[1]===st[1]&&x[2].includes(st[2])))continue;if(mes&&q[7]!=='meseta')continue;/* segunda vuelta: la meseta, frente a los cóndilos ya completos */if(soloF&&!soloF.includes(q[0])&&!soloF.includes(q[2]))continue;
   const A=get(q[0]),B=get(q[2]);const [d1,d2]=Array.isArray(q[4])?q[4]:[q[4],q[4]];if(!mes)enfrenta(q[0],A,q[2],B,q[1],d1/1e3,q[7],!st);if(mes||q[7]!=='meseta')enfrenta(q[2],B,q[0],A,q[3],d2/1e3,q[7],!st);}}
 pose(null);
 /* la fosita de la cabeza del fémur no tiene cartílago: se quita lo que toca el ligamento de la cabeza */
 /* vértices de un hueso que tocan los ligamentos de LIG, muestreados cada 0,5 mm */
 const toca=en=>{const S=new Set(),g=G[en];for(const [l,B,d] of LIG){if(!B.includes(en))continue;const m=meshes.find(m=>m.userData.c.en===l&&m.userData.c.side==='derecho');if(!m)throw new Error('falta '+l);
   const a=m.geometry.attributes.position.array,ix=m.geometry.index.array,Q=[];for(let i=0;i<ix.length;i+=3){const [A,B2,C]=[ix[i]*3,ix[i+1]*3,ix[i+2]*3],e=(x,y)=>Math.hypot(a[x]-a[y],a[x+1]-a[y+1],a[x+2]-a[y+2]),N=Math.max(1,Math.ceil(Math.max(e(A,B2),e(B2,C),e(A,C))/.0005));
     for(let s=0;s<=N;s++)for(let t=0;t<=N-s;t++){const u=s/N,v=t/N,w=1-u-v;Q.push(w*a[A]+u*a[B2]+v*a[C],w*a[A+1]+u*a[B2+1]+v*a[C+1],w*a[A+2]+u*a[B2+2]+v*a[C+2]);}}
   for(let i=0;i<g.n;i++){const x=g.rest[i*3],y=g.rest[i*3+1],z=g.rest[i*3+2];for(let k=0;k<Q.length;k+=3)if((Q[k]-x)**2+(Q[k+1]-y)**2+(Q[k+2]-z)**2<d*d){S.add(i);break;}}}return S;};
 /* la fosita de la cabeza del fémur no tiene cartílago: se quita lo que toca el ligamento de la cabeza */
 if(G['Femur']&&G['Femur'].w.femur_cabeza)for(const i of toca('Femur'))G['Femur'].w.femur_cabeza[i]=0;
 const out={};
 for(const en in G){if(soloF&&!soloF.includes(en))continue;const g=G[en],ix=g.ix,n=g.n,p=g.rest,keys=[],rec=[];
  const id=new Int32Array(n),HH=new Map();for(let i=0;i<n;i++){const k=Math.round(p[i*3]*2e5)+'_'+Math.round(p[i*3+1]*2e5)+'_'+Math.round(p[i*3+2]*2e5),j=HH.get(k);if(j===undefined){HH.set(k,i);id[i]=i;}else id[i]=j;}
  const NB=Array.from({length:n},()=>new Set());for(let i=0;i<ix.length;i+=3)for(let j=0;j<3;j++){const a=id[ix[i+j]],b=id[ix[i+(j+1)%3]];if(a!==b){NB[a].add(b);NB[b].add(a);}}
  const va=new Float64Array(n);for(let i=0;i<ix.length;i+=3){const a=ix[i]*3,b=ix[i+1]*3,c=ix[i+2]*3,ux=p[b]-p[a],uy=p[b+1]-p[a+1],uz=p[b+2]-p[a+2],vx=p[c]-p[a],vy=p[c+1]-p[a+1],vz=p[c+2]-p[a+2],s=Math.hypot(uy*vz-uz*vy,uz*vx-ux*vz,ux*vy-uy*vx)*1e6/6;for(const q of [a,b,c])va[id[q/3]]+=s;}
  const minA=k=>Math.min(...P.filter(q=>(q[0]===en&&q[1]===k)||(q[2]===en&&q[3]===k)).map(q=>q[6]));
  const U=new Float32Array(n),best=new Int16Array(n).fill(-1),cap=new Float32Array(n).fill(9);
  for(const k in g.w){let W=g.w[k];for(let i=0;i<n;i++)if(W[i])W[id[i]]=1;
   const comp=(val,lim)=>{const seen=new Uint8Array(n),r=[];for(let i=0;i<n;i++){if(id[i]!==i||seen[i]||!!W[i]!==val)continue;const st=[i],L=[];seen[i]=1;let s=0;while(st.length){const v=st.pop();L.push(v);s+=va[v];for(const q of NB[v])if(!seen[q]&&!!W[q]===val){seen[q]=1;st.push(q);}}r.push([s,L]);}
     for(const [s,L] of r)if(s<lim)for(const v of L)W[v]=val?0:1;return r.map(x=>x[0]).filter(s=>s>=lim);};
   /* cierre de un anillo (une manchas separadas por un vértice), huecos e islas */
   const dil=(v)=>{const o=W.slice();for(let i=0;i<n;i++)if(id[i]===i&&!!o[i]!==v)for(const q of NB[i])if(!!o[q]===v){W[i]=v?1:0;break;}};
   dil(true);dil(true);dil(false);dil(false);comp(false,k==='femur_cabeza'?25:60);
   let lq=0;/* después de rellenar los huecos, para que no se vuelvan a cerrar */if(k==='tarso')for(const i of toca(en))if(W[id[i]]){W[id[i]]=0;lq+=va[id[i]];}
   /* glenoides: sin borde afinado, el grosor doblaría el reborde hacia el cuello; se quita lo inclinado más de 45° respecto a la cavidad */
   if(k==='glenoides'){const m=[0,0,0],N=g.rn;for(let i=0;i<n;i++)if(id[i]===i&&W[i])for(let j=0;j<3;j++)m[j]+=N[i*3+j]*va[i];const l=Math.hypot(...m);for(let i=0;i<n;i++)if(id[i]===i&&(N[i*3]*m[0]+N[i*3+1]*m[1]+N[i*3+2]*m[2])/l<.707)W[i]=0;}
   const is=comp(true,minA(k));
   let a=0;for(let i=0;i<n;i++)if(id[i]===i&&W[i])a+=va[i];if(!a)continue;if(lq)rep.push(en+' | '+k+' | inserción del ligamento interóseo: -'+lq.toFixed(0)+' mm²');
   let S=W.slice();for(let t=0;t<3;t++){const o=S.slice();for(let i=0;i<n;i++)if(id[i]===i){let s=0;for(const q of NB[i])s+=o[q];S[i]=.5*o[i]+.5*s/Math.max(1,NB[i].size);}}
   /* el borde se afina hacia dentro: no sale de la carilla medida. La glenoides no se afina (su cartílago suele ser más fino
      en el centro): lleva peso 1 hasta el borde y dos anillos con peso 0 por fuera, para que la app no lo extienda */
   const ki=keys.length;keys.push(k);const gp=[],gl=k==='glenoides';for(let i=0;i<n;i++)if(id[i]===i&&W[i]){const w=gl?1:Math.min(1,Math.max(0,(S[i]-.3)/.6));if(w>U[i]){U[i]=w;best[i]=ki;}if(g.cap[k][i]<9){gp.push(g.cap[k][i]*2e3);cap[i]=Math.min(cap[i],g.cap[k][i]);}}
   if(gl){let A=W;for(let t=0;t<2;t++){const o=A.slice();for(let i=0;i<n;i++)if(id[i]===i&&!A[i])for(const q of NB[i])if(A[q]){o[i]=1;if(best[i]<0)best[i]=ki;break;}A=o;}}
   gp.sort((x,y)=>x-y);rep.push([en,k,Math.round(a)+' mm²','islas '+is.map(x=>Math.round(x)).join('/'),'espacio en reposo p10/50/90 '+[.1,.5,.9].map(x=>gp.length?gp[Math.floor((gp.length-1)*x)].toFixed(1):'-').join(' ')].join(' | '));}
  if(!keys.length){rep.push(en+' | SIN CARILLA');continue;}
  /* medio espacio suavizado entre los vértices enfrentados */
  for(let t=0;t<2;t++){const o=cap.slice();for(let i=0;i<n;i++)if(id[i]===i&&o[i]<9){let s=o[i]*2,k=2;for(const q of NB[i])if(o[q]<9){s+=o[q];k++;}cap[i]=s/k;}}
  const lo=[9,9,9];for(let i=0;i<n;i++)if(best[i]>=0)for(let j=0;j<3;j++)lo[j]=Math.min(lo[j],p[i*3+j]);
  /* vértices de las carillas y, donde la malla es más abierta, puntos intermedios a 1,4 mm o más de los que ya hay: en las zonas
     planas hay triángulos de varios mm y otra malla del mismo hueso se quedaría sin datos en medio de la carilla */
  const V=[],ya=new Map(),S0=28,pon=(x,y,z,b,u,c,sep)=>{const q=[x,y,z].map((v,j)=>Math.round((v-lo[j])/5e-5)),h=q.map(v=>Math.floor(v/S0));
   for(let X=-1;X<2;X++)for(let Y=-1;Y<2;Y++)for(let Z=-1;Z<2;Z++)for(const o of ya.get([h[0]+X,h[1]+Y,h[2]+Z].join())||[])if((o[0]-q[0])**2+(o[1]-q[1])**2+(o[2]-q[2])**2<(sep?S0*S0:1))return;
   const k=h.join();if(!ya.has(k))ya.set(k,[]);ya.get(k).push(q);V.push([...q,b,Math.round(u*255),c>=9?255:Math.min(254,Math.round(c/2e-5))]);};
  for(let i=0;i<n;i++)if(best[i]>=0)pon(p[i*3],p[i*3+1],p[i*3+2],best[i],U[i],cap[i]);
  for(let i=0;i<ix.length;i+=3){const T=[id[ix[i]],id[ix[i+1]],id[ix[i+2]]];if(T.some(v=>best[v]<0))continue;const e=(a,b)=>Math.hypot(p[a*3]-p[b*3],p[a*3+1]-p[b*3+1],p[a*3+2]-p[b*3+2]),N=Math.ceil(Math.max(e(T[0],T[1]),e(T[1],T[2]),e(T[0],T[2]))/.0007);
   for(let a=0;a<=N;a++)for(let b=0;b<=N-a;b++){const w=[a/N,b/N,(N-a-b)/N];if(w.some(x=>x>.999))continue;const f=j=>w[0]*p[T[0]*3+j]+w[1]*p[T[1]*3+j]+w[2]*p[T[2]*3+j];
     let u=0,c=0,cw=0,m=0;for(let j=0;j<3;j++){u+=w[j]*U[T[j]];if(cap[T[j]]<9){c+=w[j]*cap[T[j]];cw+=w[j];}if(w[j]>w[m])m=j;}pon(f(0),f(1),f(2),best[T[m]],u,cw>0?c/cw:9,true);}}
  const buf=new Uint8Array(V.length*9);V.forEach((v,q)=>{for(let j=0;j<3;j++){buf[q*9+j*2]=v[j]&255;buf[q*9+j*2+1]=v[j]>>8;}buf[q*9+6]=v[3];buf[q*9+7]=v[4];buf[q*9+8]=v[5];});
  let s='';for(let i=0;i<buf.length;i++)s+=String.fromCharCode(buf[i]);out[en]={o:lo.map(x=>+x.toFixed(5)),k:keys,n:V.length,d:btoa(s)};}
 return {out,rep};})`;
(async()=>{const b=await chromium.launch({args:['--use-angle=d3d11','--ignore-gpu-blocklist','--enable-gpu']});const p=await b.newPage({viewport:{width:700,height:600},locale:'es-ES'});p.on('pageerror',e=>console.error(e.message));
 const u=URL_+(URL_.includes('?')?'&':'?')+'qa';await p.goto(u);await p.waitForFunction(()=>window.__qa&&__qa.ready&&__corpus.meshes.length>500,null,{timeout:180000});const ev=s=>p.evaluate(s=>__qa.ev(s),s);
 await ev("(async()=>{document.querySelector('#welcome').hidden=true;autoHR=false;for(const k of ['oseo','articular'])await loadSys(k);showTab('mov');setSide('R');})()");
 await ev("Promise.all([loadHR('superior'),loadHR('inferior')]).then(()=>1)");await p.waitForTimeout(4000);
 const m=await ev(CODIGO+`(${JSON.stringify(P)},${JSON.stringify(LIG)})`);console.log(m.rep.join('\n'));
 /* mujer: solo los huesos con malla propia */
 await ev("unloadHR('superior');unloadHR('inferior');setBody('f');1");await p.waitForFunction(()=>__qa.ev("BODY==='f'&&meshes.some(m=>m.userData.sys==='oseo'&&m.userData.geoF&&m.geometry===m.userData.geoF)"),null,{timeout:60000});await p.waitForTimeout(4000);
 await ev("showTab('mov');setSide('R');1");
 const F=await ev(`[...new Set(meshes.filter(m=>m.userData.sys==='oseo'&&m.userData.geoF&&m.geometry===m.userData.geoF).map(m=>m.userData.c.en))].filter(e=>${JSON.stringify([...new Set(P.flatMap(q=>[q[0],q[2]]))])}.includes(e))`);console.log('MUJER',F.join(', '));
 const f=await ev(CODIGO+`(${JSON.stringify(P)},${JSON.stringify(LIG)},${JSON.stringify(F)})`);console.log(f.rep.join('\n'));
 fs.writeFileSync(OUT,JSON.stringify({v:1,b:m.out,f:f.out}));console.log(OUT,fs.statSync(OUT).size,'bytes',Object.values(m.out).reduce((a,x)=>a+x.n,0),'puntos');await b.close();})().catch(e=>{console.error(e);process.exit(1);});
