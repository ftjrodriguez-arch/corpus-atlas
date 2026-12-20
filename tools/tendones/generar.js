/* Genera data/tendones.json: corrección por vértice de la proporción de tendón (vattr.g) de los músculos.
   Uso: servidor local y `node tools/tendones/generar.js http://localhost:8765/index.html data/tendones.json`
   (necesita playwright en NODE_PATH, como tools/pruebas). Hay que repetirlo si cambian las mallas de músculos.

   tools/vattr.py marcó como tendón lo que es más fino que el 42 % del vientre, pero solo a menos del 42 % de los extremos
   del eje recto de la malla y si el vientre mide más de 6 mm de grosor. Quedaron rojos tendones enteros (flexor largo del
   pulgar, plantar, palmar largo, bíceps…). Aquí se compara la sección local con la del vientre a lo largo de la fibra:
   1. en cada parte conexa se mide la distancia por la superficie desde un extremo y se corta la malla cada 3 mm; cada
      contorno es un nudo (área y perímetro) y los nudos vecinos se unen: así cada cabeza y cada tendón es una rama;
   2. en cada rama, desde su punta, se busca la meseta de sección casi constante: es tendón si mide ≤ 16 % del vientre,
      dura al menos 3 veces su diámetro (y 10 mm) y es compacta (perímetro² / 4π·área ≤ 10). Un vientre que se afila no
      forma meseta; una aponeurosis ancha no es compacta: ninguno de los dos cambia;
   3. donde se juntan tendones, la sección admitida es la suma; si el tendón se ensancha en la inserción y vuelve a
      estrecharse antes del vientre, cuenta hasta la inserción (≤ 25 % del vientre y ≤ 120 mm);
   4. la unión con el vientre es gradual: de 1 a 0 mientras la sección pasa de 1,5 a 2,6 veces la del tendón.
   5. de las marcas antiguas solo se quitan las de LIMPIA y las islas diminutas.
   Salida: {v, t:{id:[{n, d, r}…]}}: n = vértices de la malla a la que corresponde (normal, alta resolución o femenina);
   d = valores que se suben y r = valores que se bajan, en base64 de [salto de índice (varint), valor 0–255]. */
const {chromium}=require('playwright');const fs=require('fs');
const [,,URL_='http://localhost:8765/index.html',OUT='data/tendones.json',SOLO]=process.argv;
/* Excepciones tras mirar cada resultado: aquí no hay tendón diferenciado o la meseta es fibra muscular */
const NO=/^(Rotatores|Platysma|Diaphragm|.*intercostal.*|Levatores .*|Multifidus .*|Interspinales .*|.*intertransversarii.*|Intertransversarii.*|.*orbicularis.*|.*aponeurosis|.*retinacul.*|.*fascia.*|.*ligament|Linea alba|Iliotibial tract|Cremaster muscle|.*muscle of tongue|Auricularis .*|.*trapezius.*|Rhomboid .*|Serratus .*|Transversus .*|.*abdominal oblique.*|Latissimus dorsi muscle|Gluteus .*|Subcostales.*|Tendinous .*|Quadratus lumborum muscle|Pubococcygeus muscle|Mylohyoid muscle|Inferior oblique muscle|Depressor anguli oris|Temporalis muscle|Scalenus .*|Longus .*|Semispinalis capitis muscle|Supinator)$/i;
/* En los dos del pie el tendón distal es casi tan grueso como el vientre, que es delgado, y la sección no los separa; en el
   palmar largo la malla incluye el abanico de la aponeurosis palmar (tendón y abanico son fibrosos). Se fija la
   distancia por la superficie desde la punta distal, en m: [tendón completo, empieza el vientre], con la unión a la altura
   del tobillo y, en el palmar largo, donde la sección empieza a crecer. Aproximación didáctica, pendiente de revisión profesional. */
const FIJO={'Extensor hallucis longus':[.145,.175],'Fibularis tertius muscle':[.045,.07],'Palmaris longus muscle':[.2,.23]};
/* Marcas antiguas que no son tendón: el criterio de grosor también blanqueaba los bordes finos y carnosos. 1 = se quitan
   todas; [eje, a, b] = se conservan al pasar de a a b en la altura («y») o en la distancia al plano medio («x») dentro del
   músculo, de 0 a 1 (por ejemplo, en el subescapular solo queda la mitad lateral, que lleva el tendón). En el recto posterior mayor se conserva el origen:
   las marcas están pegadas al axis y dentro de su área de origen (n326). En el geniogloso no: ninguna llega a menos de 2 mm
   de la mandíbula y no hay área de origen, así que la malla no permite localizar su origen tendinoso (límite declarado). */
const LIMPIA={'Levator anguli oris':1,'Ary-epiglottic part of oblique arytenoid muscle':1,'Rectus lateralis capitis muscle':1,'Genioglossus muscle':1,'Medial pterygoid muscle':1,'Obliquus inferior capitis muscle':1,
 'Dorsal parts of lateral intertransversarii lumborum muscles':1,'Ventral parts of lateral intertransversarii lumborum muscles':1,'Quadratus femoris muscle':1,'Pronator quadratus':1,'Quadratus lumborum muscle':1,
 'Subscapularis muscle':['x',.5,.75],'Infraspinatus muscle':['x',.5,.75],'Supraspinatus muscle':['x',.5,.7],'Teres minor muscle':['x',.5,.7],'Clavicular head of pectoralis major muscle':['x',.6,.8],'Iliacus muscle':['y',.4,.25],'Brachialis muscle':['y',.5,.35],
 'Rectus posterior major capitis muscle':['y',.3,.15]};
/* Psoas mayor: solo el tendón distal (la parte alta no es tendón). El inicio sale de la geometría, con los pasos 2 y 4 desde el
   trocánter menor: en la alta resolución derecha, meseta de 136 mm² y 138 mm por la superficie. Acaba a 887 mm de altura
   y la unión con el vientre es gradual hasta 2,6 veces esa sección (908 mm). Es una medida del modelo, no un dato
   anatómico; pendiente de revisión profesional. */
const DISTAL=/^Psoas major$/;
/* Un solo resultado para las tres mallas y los dos lados: el de la alta resolución derecha, trasladado por cercanía (reflejado
   en el izquierdo). Sin esto, la meseta del braquial quedaba justo en el umbral: salía en el lado derecho y no en el izquierdo.
   La malla de la mujer tiene los mismos vértices que la normal, solo que deformados, y comparte su entrada; si no los tiene en el
   mismo orden (cadera de la mujer rehecha en B3.8b), lleva una entrada propia con «f» (ver tenFix). */
const IGUAL=/^(Psoas major|Brachialis muscle|Obturator internus|Levator scapulae)$/;
const CODIGO=`(async(SOLO,NO,FIJO,LIMPIA,DISTAL,IGUAL,modo)=>{const ST=.003,out={},rep=[];const ss=(a,b,x)=>{x=Math.min(1,Math.max(0,(x-a)/(b-a)));return x*x*(3-2*x);};
 for(const m of meshes){const u=m.userData;if(BS(u.sys)!=='muscular'||FIBRO.test(u.c.en)||(SOLO&&!SOLO.test(u.c.en)))continue;const igu=IGUAL.test(u.c.en);if(modo==='ref'&&!(igu&&u.c.side==='derecho'))continue;const gM=m.userData.geoM,igualM=modo!=='mujer'||!!(gM&&gM.index&&gM.index.array.length===m.geometry.index.array.length&&gM.attributes.position.count===m.geometry.attributes.position.count&&gM.index.array.every((x,i)=>x===m.geometry.index.array[i]));
  if(modo==='mujer'&&igu&&igualM){rep.push(u.c.en+' | '+u.c.id+' | '+m.geometry.attributes.position.count+' | comparte la malla normal');(out[u.c.id]=out[u.c.id]||[]).push({n:m.geometry.attributes.position.count,comp:1});continue;}const no=NO.test(u.c.en);
  const g=m.geometry,p=u.rest&&u.rest.length===g.attributes.position.array.length?u.rest:g.attributes.position.array,n=p.length/3,ix=g.index.array,va=g.attributes.vattr.array;await new Promise(z=>setTimeout(z,0));
  if(igu&&modo!=='ref'){const Q=window.__REF[u.c.en],sx=u.c.side==='izquierdo'?-1:1,d=[],r=[];let ld=0,lr=0,t0=0,t1=0,far=0;
   const pon=(L,k,v)=>{do{L.push(k>127?(k&127)|128:k);k>>=7;}while(k);L.push(v);};
   for(let i=0;i<n;i++){const x=p[i*3]*sx,y=p[i*3+1],z=p[i*3+2],B=[];for(let k=0;k<Q.g.length;k++){const e=(Q.p[k*3]-x)**2+(Q.p[k*3+1]-y)**2+(Q.p[k*3+2]-z)**2;if(B.length<4||e<B[3][0]){B.push([e,k]);B.sort((a,b)=>a[0]-b[0]);if(B.length>4)B.pop();}}
     let s=0,w=0;for(const [e,k] of B){const q=1/(1e-10+e);w+=q;s+=q*Q.g[k];}far=Math.max(far,B[0][0]);const v=Math.round(s/w),o=va[i*3+1];if(o>112)t0++;if(v>112)t1++;
     if(v>o+3&&ss(.15,.75,v/255)>ss(.15,.75,o/255)+.02){pon(d,i-ld,v);ld=i;}else if(v<o-3&&o>=38){pon(r,i-lr,v<=39?0:v);lr=i;}}
   const b64=L=>{let s='';for(const x of L)s+=String.fromCharCode(x);return btoa(s);},E={n};if(!igualM)E.f=1;if(d.length)E.d=b64(d);if(r.length)E.r=b64(r);(out[u.c.id]=out[u.c.id]||[]).push(E);
   rep.push([u.c.en,u.c.id,u.c.side,n,'antes '+Math.round(t0/n*100)+' %','ahora '+Math.round(t1/n*100)+' %','de la referencia (vértice más lejano a '+(Math.sqrt(far)*1e3).toFixed(1)+' mm)'].join(' | '));continue;}
  const id=new Int32Array(n),H=new Map();for(let i=0;i<n;i++){const k=Math.round(p[i*3]*2e4)+'_'+Math.round(p[i*3+1]*2e4)+'_'+Math.round(p[i*3+2]*2e4),j=H.get(k);if(j===undefined){H.set(k,i);id[i]=i;}else id[i]=j;}
  const NB=new Map(),add=(a,b)=>{let l=NB.get(a);if(!l)NB.set(a,l=new Set());l.add(b);};for(let i=0;i<ix.length;i+=3)for(let j=0;j<3;j++){const a=id[ix[i+j]],b=id[ix[i+(j+1)%3]];if(a!==b){add(a,b);add(b,a);}}
  const D=(a,b)=>Math.hypot(p[a*3]-p[b*3],p[a*3+1]-p[b*3+1],p[a*3+2]-p[b*3+2]);
  const dij=s=>{const d=new Float64Array(n).fill(1e9),h=[];const push=(k,v)=>{let i=h.length;h.push([k,v]);while(i){const q=(i-1)>>1;if(h[q][0]<=h[i][0])break;[h[q],h[i]]=[h[i],h[q]];i=q;}};
   const pop=()=>{const t=h[0],e=h.pop();if(h.length){h[0]=e;let i=0;for(;;){let l=2*i+1;if(l>=h.length)break;if(l+1<h.length&&h[l+1][0]<h[l][0])l++;if(h[i][0]<=h[l][0])break;[h[l],h[i]]=[h[i],h[l]];i=l;}}return t;};
   d[s]=0;push(0,s);while(h.length){const [k,v]=pop();if(k>d[v])continue;for(const q of NB.get(v)){const e=k+D(v,q);if(e<d[q]){d[q]=e;push(e,q);}}}return d;};
  const comp=new Int32Array(n).fill(-1),CS=[];for(const v of NB.keys()){if(comp[v]>=0)continue;const s=[v],l=[];comp[v]=CS.length;while(s.length){const a=s.pop();l.push(a);for(const b of NB.get(a))if(comp[b]<0){comp[b]=CS.length;s.push(b);}}CS.push(l);}
  const TV=new Float32Array(n);let info=[];
  let yM=0;if(DISTAL.test(u.c.en)){let a=9,b=-9;for(let i=0;i<n;i++){a=Math.min(a,p[i*3+1]);b=Math.max(b,p[i*3+1]);}yM=(a+b)/2;}else yM=9;
  if(!no)CS.forEach((l,ci)=>{if(l.length<24)return;const d0=dij(l[0]);let a=l[0];for(const v of l)if(d0[v]>d0[a])a=v;const d=dij(a);let Lg=0;for(const v of l)Lg=Math.max(Lg,d[v]);const N=Math.floor(Lg/ST);if(N<8)return;
   const lev=k=>(k+.5)*ST+1e-7;/* cortes k=0…N-1; la banda k va del corte k-1 al k (0…N) */
   const TR=[];for(let i=0;i<ix.length;i+=3){const T=[id[ix[i]],id[ix[i+1]],id[ix[i+2]]];if(comp[T[0]]===ci&&T[0]!==T[1]&&T[1]!==T[2]&&T[0]!==T[2])TR.push(T);}
   const bandOf=x=>Math.min(N,Math.max(0,Math.floor((x-1e-7)/ST+.5)));
   /* bandas: triángulos unidos por las aristas que pasan por esa banda */
   const key=new Map(),par=[];const el=k=>{let v=key.get(k);if(v===undefined){v=par.length;par.push(v);key.set(k,v);}return v;};const f=x=>{while(par[x]!==x)x=par[x]=par[par[x]];return x;};const un=(x,y)=>{par[f(x)]=f(y);};
   TR.forEach((T,t)=>{const lo=bandOf(Math.min(d[T[0]],d[T[1]],d[T[2]])),hi=bandOf(Math.max(d[T[0]],d[T[1]],d[T[2]]));for(let b=lo;b<=hi;b++){const et=el('t'+t+'_'+b);for(let j=0;j<3;j++){const A=T[j],B=T[(j+1)%3],x=bandOf(Math.min(d[A],d[B])),y=bandOf(Math.max(d[A],d[B]));if(b>=x&&b<=y)un(et,el('e'+Math.min(A,B)+'_'+Math.max(A,B)+'_'+b));}}});
   const band=new Map();for(const [k,v] of key)if(k[0]==='t'){const r=f(v);if(!band.has(r))band.set(r,{N:[],t:0});}
   /* contornos de cada corte */
   const seg=Array.from({length:N},()=>[]);TR.forEach((T,t)=>{const lo=Math.min(d[T[0]],d[T[1]],d[T[2]]),hi=Math.max(d[T[0]],d[T[1]],d[T[2]]);for(let k=Math.max(0,Math.ceil((lo-1e-7)/ST-.5));k<N&&lev(k)<hi;k++){const x=lev(k);if(x<=lo)continue;const e=[];
     for(let j=0;j<3;j++){const A=T[j],B=T[(j+1)%3];if((d[A]<x)===(d[B]<x))continue;const w=(x-d[A])/(d[B]-d[A]);const q=[A<B?A+'_'+B:B+'_'+A,p[A*3]+w*(p[B*3]-p[A*3]),p[A*3+1]+w*(p[B*3+1]-p[A*3+1]),p[A*3+2]+w*(p[B*3+2]-p[A*3+2])];if(d[A]<x)e.unshift(q);else e.push(q);}
     if(e.length===2)seg[k].push([e[0],e[1],t]);}});
   const nd=[];seg.forEach((S,k)=>{const P=new Map(),F=x=>{while(P.get(x)!==x)x=P.get(x);return x;};for(const e of S){for(const q of [e[0],e[1]])if(!P.has(q[0]))P.set(q[0],q[0]);P.set(F(e[0][0]),F(e[1][0]));}
    const G=new Map();for(const e of S){const r=F(e[0][0]);let q=G.get(r);if(!q)G.set(r,q=[]);q.push(e);}
    for(const q of G.values()){const o=q[0][0];let ax=0,ay=0,az=0,w=0;for(const e of q){const ux=e[0][1]-o[1],uy=e[0][2]-o[2],uz=e[0][3]-o[3],vx=e[1][1]-o[1],vy=e[1][2]-o[2],vz=e[1][3]-o[3];ax+=uy*vz-uz*vy;ay+=uz*vx-ux*vz;az+=ux*vy-uy*vx;w+=Math.hypot(e[0][1]-e[1][1],e[0][2]-e[1][2],e[0][3]-e[1][3]);}
     const x={y:q.reduce((s,e)=>s+e[0][2],0)/q.length,k,A:Math.hypot(ax,ay,az)/2*1e6,P:w*1e3,nb:new Set(),B:[],t:0,ref:0,ch:[]},ii=nd.length;nd.push(x);const sb=new Set();for(const e of q)for(const b of [k,k+1])sb.add(f(el('t'+e[2]+'_'+b)));for(const r of sb){if(!band.has(r))continue;band.get(r).N.push(ii);x.B.push(r);}}});
   for(const b of band.values())for(const i of b.N)for(const j of b.N)if(i!==j&&nd[i].k!==nd[j].k)nd[i].nb.add(j);
   if(nd.length<6)return;let root=0;for(let i=0;i<nd.length;i++)if(nd[i].A>nd[root].A)root=i;const sA=nd.map(x=>x.A).sort((x,y)=>x-y),AB=sA[Math.floor(sA.length*.95)];
   /* árbol desde el vientre */
   const ord=[root];nd[root].p=-1;nd[root].dep=0;const seen=new Set([root]);for(let h=0;h<ord.length;h++)for(const j of nd[ord[h]].nb)if(!seen.has(j)){seen.add(j);nd[j].p=ord[h];nd[j].dep=nd[ord[h]].dep+1;nd[ord[h]].ch.push(j);ord.push(j);}
   for(let h=ord.length-1;h>=0;h--){const x=nd[ord[h]];x.h=1+Math.max(0,...x.ch.map(j=>nd[j].h));x.mx=Math.max(x.A,...x.ch.map(j=>nd[j].mx));x.mc=Math.max(x.P**2>10*4*Math.PI*x.A?0:x.A,...x.ch.map(j=>nd[j].mc));}/* mc: sin contar los abanicos planos (aponeurosis palmar) */
   const med=L=>{const s=L.slice().sort((x,y)=>x-y);return s[s.length>>1];};
   /* 2. meseta desde cada punta (las ramitas de menos de 9 mm no cuentan como punta propia) */
   for(const i0 of ord){if(nd[i0].ch.length||i0===root||nd[i0].y>yM)continue;const ch=[];let i=i0;while(i>=0){ch.push(i);i=nd[i].p;}
    let stop=ch.findIndex((j,q)=>q>0&&nd[j].ch.filter(c=>nd[c].h>=3).length>1);if(stop<0)stop=ch.length;
    /* la punta suele ser más fina: se prueba a empezar la meseta hasta 24 mm más arriba y se queda la más larga */
    let L=[],ref=0,e=0;for(let s0=0;s0<=8&&s0<stop;s0++){if(s0&&Math.max(...ch.slice(0,s0).map(j=>nd[j].A))>1.7*nd[ch[s0]].A)break;let M=[],f=s0;for(let q=s0;q<stop;q++){const A=nd[ch[q]].A;if(M.length>=2&&A>1.7*med(M))break;M.push(A);f=q;}
     if(M.length&&med(M)<=(s0?.13:.16)*AB&&(!s0||(f+1)*ST*1e3>10*Math.sqrt(med(M)/Math.PI))&&(f>e||!L.length)){L=M;e=f;}}/* si se salta la punta, más exigente: ≤ 13 % y 5 diámetros */
    if(!L.length)continue;ref=med(L);const len=(e+1)*ST*1e3,di=2*Math.sqrt(ref/Math.PI),cm=med(ch.slice(0,e+1).map(j=>nd[j].P**2/(4*Math.PI*Math.max(nd[j].A,1e-3))));
    const junta=stop<ch.length&&e>=stop-1;/* acaba en la unión con otro tendón: no necesita llegar a la longitud mínima completa */
    if(ref>.16*AB||cm>10||len<Math.max(junta?6:10,(junta?1.5:3)*di))continue;
    for(let q=0;q<=e;q++){const x=nd[ch[q]];if(ref>x.ref){x.ref=ref;x.t=1;}}
    if(!junta)for(let q=e+1;q<stop;q++){const x=nd[ch[q]],t=1-ss(1.5,2.6,x.A/ref);if(t<=0)break;x.t=Math.max(x.t,t);}
    info.push([ref.toFixed(0)+'mm²',len.toFixed(0)+'mm'].join('×')+(yM<9?' (fin de la meseta a '+(nd[ch[Math.min(ch.length-1,e+1)]].y*1e3).toFixed(0)+' mm de altura; 2,6 veces su sección a '+(nd[ch[Math.max(0,ch.findIndex((j,q)=>q>e&&nd[j].A>2.6*ref))]].y*1e3).toFixed(0)+')':''));}
   /* 3a. uniones de tendones: la sección admitida es la suma */
   for(let h=ord.length-1;h>=0;h--){const x=nd[ord[h]],c=x.ch.map(j=>nd[j]).filter(y=>y.t>.6&&y.ref);if(x.ref||!c.length||!x.ch.filter(j=>nd[j].h>=3).every(j=>nd[j].t>.6))continue;if(c.length<2&&!c[0].sum)continue;
    const r=c.reduce((s,y)=>s+y.ref,0);if(r>.2*AB)continue;const t=1-ss(1.5,2.6,x.A/r);if(t>x.t)x.t=t;if(t>.6){x.ref=r;x.sum=true;}}
   /* 3b. cintura: se ensancha hacia la inserción y vuelve a estrecharse */
   for(const i of ord){const x=nd[i];if(x.y>yM||x.t>.6||x.A>.16*AB||i===root||x.h*ST*1e3<10||x.h*ST*1e3>120||x.mx<1.6*x.A||x.mc>.25*AB)continue;const pA=nd[x.p].A;if(pA<x.A*.98)continue;
    /* tiene que ser un mínimo claro: más adelante (hacia la punta) todo el tronco es igual o mayor */
    const near=x.ch.filter(j=>nd[j].h>=3);if(!near.length||near.reduce((s,j)=>s+nd[j].A,0)<.9*x.A)continue;const cm=x.P**2/(4*Math.PI*Math.max(x.A,1e-3));if(cm>10)continue;
    const st=[i];while(st.length){const j=st.pop();nd[j].t=1;st.push(...nd[j].ch);}x.ref=x.A;let k=x.p,L=[x.A],tr=0;while(k>=0&&nd[k].ch.filter(c=>nd[c].h>=3).length<2){const A=nd[k].A;const r=Math.min(med(L),1.5*x.A),t=1-ss(1.5,2.6,A/r);if(t<=0)break;nd[k].t=Math.max(nd[k].t,t);if(A<=1.5*r){L.push(A);tr++;}k=nd[k].p;}
    info.push('cintura '+x.A.toFixed(0)+'mm²×'+((x.h+tr)*ST*1e3).toFixed(0)+'mm');}
   const FX=FIJO[u.c.en];if(FX){let z=l[0];for(const v of l)if(p[v*3+1]<p[z*3+1]||(FX&&p[v*3+1]<p[z*3+1]+.02&&p[v*3+2]>p[z*3+2]+.02))z=v;const df=dij(z);for(const v of l)TV[v]=1-ss(FX[0],FX[1],df[v]);info.push('fijo');return;}
   if(!nd.some(x=>x.t>0))return;
   /* 4. de los nudos a los vértices, por la banda en la que están */
   const vb=new Map();TR.forEach((T,t)=>{for(const v of T){const b=bandOf(d[v]);if(!vb.has(v))vb.set(v,f(el('t'+t+'_'+b)));}});
   for(const v of l){const B=band.get(vb.get(v));if(!B||!B.N.length)continue;const b=bandOf(d[v]),lo=B.N.filter(i=>nd[i].k===b-1),hi=B.N.filter(i=>nd[i].k===b),av=q=>q.reduce((s,i)=>s+nd[i].t,0)/q.length;
    TV[v]=!lo.length?(hi.length?av(hi):0):!hi.length?av(lo):(()=>{const w=Math.min(1,Math.max(0,(d[v]-lev(b-1))/ST));return av(lo)*(1-w)+av(hi)*w;})();}
   for(let t=0;t<2;t++){const o=TV.slice();for(const v of l){let s=0;const q=NB.get(v);for(const j of q)s+=o[j];TV[v]=.5*o[v]+.5*s/q.size;}}});
  /* limpieza de las marcas antiguas: lista de arriba e islas diminutas (< 40 mm² y < 1 % de la pieza) */
  const K=new Float32Array(n).fill(1),LI=LIMPIA[u.c.en];{if(LI){let a=1e9,z=-1e9;const co=i=>LI[0]==='x'?Math.abs(p[i*3]):p[i*3+1];if(LI===1)K.fill(0);else{for(let i=0;i<n;i++){a=Math.min(a,co(i));z=Math.max(z,co(i));}for(let i=0;i<n;i++)K[i]=ss(LI[1],LI[2],(co(i)-a)/(z-a));}}
   const ar=new Float64Array(n);let AT=0;for(let i=0;i<ix.length;i+=3){const a=ix[i]*3,b=ix[i+1]*3,c=ix[i+2]*3,ux=p[b]-p[a],uy=p[b+1]-p[a+1],uz=p[b+2]-p[a+2],vx=p[c]-p[a],vy=p[c+1]-p[a+1],vz=p[c+2]-p[a+2],s=Math.hypot(uy*vz-uz*vy,uz*vx-ux*vz,ux*vy-uy*vx)*1e6/6;AT+=3*s;for(const q of [a,b,c])ar[id[q/3]]+=s;}
   const G0=new Float32Array(n);for(let i=0;i<n;i++)G0[id[i]]=Math.max(G0[id[i]],va[i*3+1]/255,.15+.6*TV[id[i]]);const vis=new Uint8Array(n);
   for(const v0 of NB.keys()){if(vis[v0]||G0[v0]<.2)continue;const st=[v0],l=[];vis[v0]=1;let s=0;while(st.length){const v=st.pop();l.push(v);s+=ar[v];for(const q of NB.get(v))if(!vis[q]&&G0[q]>=.2){vis[q]=1;st.push(q);}}if(s<40&&s<.01*AT)for(const v of l){K[v]=0;TV[v]=0;}}
   for(let i=0;i<n;i++)if(id[i]!==i)K[i]=Math.min(K[i],K[id[i]]);}
  const rb=[];let rl=0,rc=0;for(let i=0;i<n;i++){const o=va[i*3+1];if(o<38||K[i]>.99)continue;const v=Math.max(Math.round(o*K[i]),Math.round((.15+.6*TV[id[i]])*255));if(v>=o-3)continue;let k=i-rl;rl=i;do{rb.push(k>127?(k&127)|128:k);k>>=7;}while(k);rb.push(v<=39?0:v);rc++;}
  /* solo lo que cambia el color: el sombreador usa smoothstep(.15,.75,g) */
  const b=[];let last=0,c=0,old=0,nu=0;for(let i=0;i<n;i++){const t=TV[id[i]],o=va[i*3+1]/255,v=.15+.6*t;if(ss(.15,.75,o)>.5)old++;if(t<.02||ss(0,1,t)<=ss(.15,.75,o)+.02)continue;if(ss(0,1,t)>.5&&ss(.15,.75,o)<=.5)nu++;let k=i-last;last=i;do{b.push(k>127?(k&127)|128:k);k>>=7;}while(k);b.push(Math.min(255,Math.round(v*255)+(t>.98?40:0)));c++;}
  if(modo==='ref'){const G=Array.from({length:n},(_,i)=>{let o=va[i*3+1];if(o>=38&&K[i]<=.99){const v=Math.max(Math.round(o*K[i]),Math.round((.15+.6*TV[id[i]])*255));if(v<o-3)o=v<=39?0:v;}return Math.max(o,TV[id[i]]>=.02?Math.min(255,Math.round((.15+.6*TV[id[i]])*255)+(TV[id[i]]>.98?40:0)):0);});
   (window.__REF=window.__REF||{})[u.c.en]={p:Array.from(p),g:G};rep.push([u.c.en,u.c.id,n,...info].join(' | '));continue;}
  if(nu<4&&!rc)continue;const b64=L=>{let s='';for(const x of L)s+=String.fromCharCode(x);return btoa(s);};const E={n};if(!igualM)E.f=1;if(nu>=4)E.d=b64(b);if(rc)E.r=b64(rb);(out[u.c.id]=out[u.c.id]||[]).push(E);
  if(u.c.side!=='izquierdo')rep.push([u.c.en,u.c.id,n,'antes '+Math.round(old/n*100)+' %','nuevos '+Math.round(nu/n*100)+' %','quitados '+Math.round(rc/n*100)+' %',info.join(' ')].join(' | '));}
 return {out,rep};})`;
(async()=>{const b=await chromium.launch({args:['--use-angle=d3d11','--ignore-gpu-blocklist','--enable-gpu']});const p=await b.newPage({viewport:{width:700,height:600},locale:'es-ES'});p.on('pageerror',e=>console.error(e.message));
 await p.route(/tendones\.json/,r=>r.fulfill({status:404,body:''}));/* siempre desde el dato original */
 await p.goto(URL_+(URL_.includes('?')?'&':'?')+'qa');await p.waitForFunction(()=>window.__qa&&__qa.ready&&__corpus.meshes.length>500,null,{timeout:180000});const ev=s=>p.evaluate(s=>__qa.ev(s),s);
 await ev("(async()=>{document.querySelector('#welcome').hidden=true;autoHR=false;for(const k of ['oseo','muscular'])await loadSys(k);})()");await p.waitForTimeout(3000);
 const T={},une=r=>{for(const k in r.out)for(const q of r.out[k]){const l=T[k]=T[k]||[];if(!l.some(x=>x.n===q.n&&!!x.f===!!q.f)){if(q.comp)throw new Error(k+': la malla de la mujer no coincide con la normal');l.push(q);}}};
 const run=async (t,modo)=>{const r=await ev(CODIGO+`(${SOLO?'/'+SOLO+'/':'null'},${NO},${JSON.stringify(FIJO)},${JSON.stringify(LIMPIA)},${DISTAL},${IGUAL},'${modo}')`);console.log('== '+t+': '+r.rep.length+' músculos\n'+r.rep.join('\n'));une(r);};
 const HRon=async()=>{await ev("Promise.all(Object.keys(HR).map(loadHR)).then(()=>1)");await p.waitForTimeout(3000);};
 await HRon();await run('referencia (alta resolución derecha)','ref');await ev("Object.keys(HR).forEach(unloadHR);1");await p.waitForTimeout(1500);
 await run('malla normal','normal');await HRon();await run('alta resolución','alta');
 await ev("Object.keys(HR).forEach(unloadHR);setBody('f');1");await p.waitForFunction(()=>__qa.ev("BODY==='f'&&meshes.some(m=>m.userData.sys==='muscular'&&m.userData.geoF&&m.geometry===m.userData.geoF)"),null,{timeout:60000});await p.waitForTimeout(5000);await run('mujer','mujer');
 /* siempre en el mismo orden: el de las mallas depende de qué capa termina antes de cargar */
 const O={};for(const k of Object.keys(T).sort((a,b)=>a[0]<b[0]?-1:a[0]>b[0]?1:a.slice(1)-b.slice(1)))O[k]=T[k].sort((a,b)=>a.n-b.n||(a.f||0)-(b.f||0));
 fs.writeFileSync(OUT,JSON.stringify({v:1,t:O}));console.log(OUT,fs.statSync(OUT).size,'bytes',Object.keys(T).length,'piezas');await b.close();})().catch(e=>{console.error(e);process.exit(1);});
