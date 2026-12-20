// B11.3 · Mide en las mallas del atlas (las que carga la app) los puntos de anclaje de las vías: tools/vias/anclas.json y cortes_capsula.json.
// Uso: python -m http.server 8980 &  NODE_PATH=<node_modules con playwright> node tools/vias/medir.js http://localhost:8980/index.html
// Coordenadas en mm, ejes del atlas (x < 0 = lado derecho del paciente, y arriba, z hacia delante).
const {chromium}=require('playwright');const fs=require('fs');const path=require('path');
const url=(process.argv[2]||'http://localhost:8980/index.html')+'?qa';
(async()=>{const b=await chromium.launch({args:['--use-angle=d3d11','--ignore-gpu-blocklist','--enable-gpu']});const p=await b.newPage({viewport:{width:1200,height:800}});
await p.goto(url);await p.waitForFunction(()=>window.__qa&&__qa.ready&&__corpus.meshes.length>500,null,{timeout:180000});
const ev=s=>p.evaluate(s=>__qa.ev(s),s);
await ev("Promise.all([loadSys('nervioso_central'),loadSys('nervioso_periferico'),loadSys('oseo')])");await new Promise(r=>setTimeout(r,9000));
const R=JSON.parse(await ev(`JSON.stringify((()=>{
const W=id=>{const m=byId[id];if(!m)return null;m.updateMatrixWorld(true);const P=m.geometry.attributes.position.array,e=m.matrixWorld.elements,a=new Float32Array(P.length);for(let i=0;i<P.length;i+=3){const x=P[i],y=P[i+1],z=P[i+2];a[i]=(e[0]*x+e[4]*y+e[8]*z+e[12])*1000;a[i+1]=(e[1]*x+e[5]*y+e[9]*z+e[13])*1000;a[i+2]=(e[2]*x+e[6]*y+e[10]*z+e[14])*1000;}return a;};
const r1=v=>Math.round(v*10)/10;
const cen=id=>{const a=W(id);if(!a)return null;let x=0,y=0,z=0,n=a.length/3,x0=1e9,x1=-1e9,y0=1e9,y1=-1e9,z0=1e9,z1=-1e9;for(let i=0;i<a.length;i+=3){x+=a[i];y+=a[i+1];z+=a[i+2];x0=Math.min(x0,a[i]);x1=Math.max(x1,a[i]);y0=Math.min(y0,a[i+1]);y1=Math.max(y1,a[i+1]);z0=Math.min(z0,a[i+2]);z1=Math.max(z1,a[i+2]);}return {c:[r1(x/n),r1(y/n),r1(z/n)],mn:[r1(x0),r1(y0),r1(z0)],mx:[r1(x1),r1(y1),r1(z1)]};};
/* vértice del id más cercano a un punto */
const near=(id,q)=>{const a=W(id);let b=1e9,k=0;for(let i=0;i<a.length;i+=3){const d=(a[i]-q[0])**2+(a[i+1]-q[1])**2+(a[i+2]-q[2])**2;if(d<b){b=d;k=i;}}return [r1(a[k]),r1(a[k+1]),r1(a[k+2])];};
/* centro de la sección de un id a la altura y (promedio de los puntos de corte) */
const sec=(id,y)=>{const a=W(id),m=byId[id],I=m.geometry.index.array;let x=0,z=0,n=0;for(let t=0;t<I.length;t+=3)for(const [u,v] of [[0,1],[1,2],[2,0]]){const A=I[t+u]*3,B=I[t+v]*3,ya=a[A+1]-y,yb=a[B+1]-y;if(ya>0!==yb>0){const f=ya/(ya-yb);x+=a[A]+(a[B]-a[A])*f;z+=a[A+2]+(a[B+2]-a[A+2])*f;n++;}}return n?[r1(x/n),y,r1(z/n)]:null;};
const out={cen:{},near:{},sec:{}};
for(const id of ['n2994','n3001','n3002','n3020','n3018','n3016','n3377','n3408','n3411','n3037','n3409','n3026','n3340','n3354','n3349','n3390','n3285','n3005','n3008','n2992','n2993','n3009','n3010','n3034','n3035','n3042','n3039','n3040','n3418','n3038','n3022','n3025','n3369','n3330','n3341','n3323','n3283','n3298','n3379','n3394','n3395','n3331','n3347','n3350','n3292','n3300','n3306','n3307','n3309','n3384','n3304','n3382','n3036'])out.cen[id]=cen(id);
/* nervios periféricos: ópticos (II) y vestibulococlear (VIII) */
for(const id of ['n3048','n3049','n3086','n3087','n3083','n3085'])out.cen[id]=cen(id);
/* puntos en la superficie de la corteza: vértice más cercano a una sugerencia */
out.near.mano=near('n3330',[-40,1676,-2]);out.near.cara=near('n3330',[-56,1648,6]);out.near.pierna=near('n3323',[-6,1695,-30]);
out.near.sMano=near('n3341',[-44,1672,-12]);out.near.sPierna=near('n3341',[-6,1690,-40]);out.near.sCara=near('n3341',[-58,1650,-2]);
out.near.heschl=near('n3354',[-48,1633,-8]);
out.near.calcUp=near('n3349',[-8,1623,-70]);out.near.calcLo=near('n3349',[-8,1608,-70]);out.near.calcPolo=near('n3349',[-8,1615,-92]);
out.near.vermis=near('n3306',[0,1604,-38]);
/* secciones del tronco a distintas alturas */
for(const [id,ys] of Object.entries({n3042:[1565,1570,1575],n3009:[1604,1610,1616],n3034:[1578,1585,1592,1600],n3377:[1585,1592,1600],n3022:[1606,1612],n3418:[1542,1550,1560,1570,1578],n3020:[1606],n3016:[1608],n3040:[1568]}))for(const y of ys)out.sec[id+'@'+y]=sec(id,y);
return out;})())`));
/* cápsula interna: frontera entre el tálamo/caudado (medial) y el lenticular (lateral), cada 2 mm de altura y cada 2 mm hacia delante */
const C=JSON.parse(await ev(`JSON.stringify((()=>{
const W=id=>{const m=byId[id];m.updateMatrixWorld(true);const P=m.geometry.attributes.position.array,e=m.matrixWorld.elements,a=new Float32Array(P.length);for(let i=0;i<P.length;i+=3){const x=P[i],y=P[i+1],z=P[i+2];a[i]=(e[0]*x+e[4]*y+e[8]*z+e[12])*1000;a[i+1]=(e[1]*x+e[5]*y+e[9]*z+e[13])*1000;a[i+2]=(e[2]*x+e[6]*y+e[10]*z+e[14])*1000;}return a;};
const A={n2994:W('n2994'),n2968:W('n2968'),n2974:W('n2974')};const I={n2994:byId.n2994.geometry.index.array,n2968:byId.n2968.geometry.index.array,n2974:byId.n2974.geometry.index.array};
const xs=(id,y,z)=>{const a=A[id],ix=I[id],r=[];for(let t=0;t<ix.length;t+=3){const T=[ix[t]*3,ix[t+1]*3,ix[t+2]*3];for(let k=0;k<3;k++){const u=T[k],v=T[(k+1)%3];const y0=a[u+1]-y,y1=a[v+1]-y;if(y0>0!==y1>0){const f=y0/(y0-y1);const zz=a[u+2]+(a[v+2]-a[u+2])*f,xx=a[u]+(a[v]-a[u])*f;r.push([xx,zz]);}}}return r;};
const res={};for(let y=1612;y<=1654;y+=2){const pts={n2994:xs('n2994',y),n2968:xs('n2968',y),n2974:xs('n2974',y)};const row=[];
 for(let z=-24;z<=34;z+=2){const at=id=>{const q=pts[id].filter(p=>Math.abs(p[1]-z)<1.2).map(p=>p[0]);return q.length?[Math.min(...q),Math.max(...q)]:null;};
  const T=at('n2994'),Cd=at('n2968'),L=at('n2974');const med=[T,Cd].filter(Boolean);if(!L||!med.length)continue;const mlat=Math.min(...med.map(m=>m[0])),lmed=L[1];/* x<0 derecha: el borde lateral del medial es su x mínima; el borde medial del lenticular, su x máxima... */
  row.push([z,Math.min(...med.map(m=>m[0])),L[1],med.map(m=>m[1]).reduce((a,b)=>Math.max(a,b)),L[0]]);}
 res[y]=row;}return res;})())`));
/* centro-l�neas de nervios y tractos (promedio de v�rtices por tramos a lo largo del eje de mayor extensi�n) */
R.lin=JSON.parse(await ev(`JSON.stringify((()=>{const out={};const r1=v=>Math.round(v*10)/10;
 for(const [id,ax,n] of [['n3048',2,8],['n2992',2,6],['n3083',0,5],['n3087',0,4],['n3377',1,6],['n3379',0,5]]){const m=byId[id];m.updateMatrixWorld(true);const P=m.geometry.attributes.position.array,e=m.matrixWorld.elements,a=[];for(let i=0;i<P.length;i+=3){const x=P[i],y=P[i+1],z=P[i+2];a.push([(e[0]*x+e[4]*y+e[8]*z+e[12])*1000,(e[1]*x+e[5]*y+e[9]*z+e[13])*1000,(e[2]*x+e[6]*y+e[10]*z+e[14])*1000]);}
  let lo=1e9,hi=-1e9;for(const p of a){lo=Math.min(lo,p[ax]);hi=Math.max(hi,p[ax]);}const B=Array.from({length:n},()=>[0,0,0,0]);for(const p of a){const k=Math.min(n-1,Math.floor((p[ax]-lo)/(hi-lo)*n));B[k][0]+=p[0];B[k][1]+=p[1];B[k][2]+=p[2];B[k][3]++;}
  out[id]=B.filter(b=>b[3]).map(b=>[r1(b[0]/b[3]),r1(b[1]/b[3]),r1(b[2]/b[3])]);}return out;})())`));
/* tractos medulares en el segmento C1 (altura y = 1,5350 m): centro de cada lazo de la secci�n, para empalmar los tubos con las piezas m� */
await ev("medOpen()");await p.waitForFunction(()=>__qa.ev('MED.on&&MED.M!==undefined'),null,{timeout:120000});await new Promise(r=>setTimeout(r,2500));
R.spin=JSON.parse(await ev(`JSON.stringify((()=>{const out={};for(const Y of [1.5350,1.5200,1.4000]){const S=medSlice(Y);const o={};for(const pz of MED.d.piezas){const L=S[pz.id];if(!L||!L.length)continue;const c=medCen(L[0]);o[pz.clave+(pz.lado?':'+pz.lado[0]:'')]=[Math.round(c[0]*1e4)/10,Math.round(Y*1e4)/10*100/100,Math.round(c[1]*1e4)/10,Math.round(Math.sqrt(Math.abs(medArea(L[0]))*1e6)*10)/10];}out[Y]=o;}return out;})())`));
fs.writeFileSync(path.join(__dirname,'anclas.json'),JSON.stringify(R,null,1));fs.writeFileSync(path.join(__dirname,'cortes_capsula_bruto.json'),JSON.stringify(C));
console.log(Object.keys(R.cen).length,'centros',Object.keys(C).length,'alturas');await b.close();})();
