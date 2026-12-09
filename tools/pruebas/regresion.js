// Prueba de regresión: cada postura tras una secuencia debe coincidir vértice a vértice con la misma postura en una página recién abierta
// Uso: node regresion.js http://localhost:8765/index.html [ids de CTESTS separados por coma]
// Con las pruebas clínicas reales (ctStart), en orden directo e inverso, posturas del lado izquierdo y la vuelta exacta al reposo.
// Sale con código 1 si algo no coincide. CORPUS_GPU y CORPUS_BASE: ver comun_mov.js
const {abrir,preparar,espera:w}=require('./comun_mov.js');const URL=process.argv[2]||'http://localhost:8765/index.html',IDS=(process.argv[3]||'mill,golfer,speed,obrien,jobe,ulnt1,neer').split(',');
const LADO_IZQ=[['hombro',2,1],['antebrazo',0,1],['hombro',0,.8],['codo',0,1],['hombro',7,1],['rodilla',0,1],['tobillo',2,1]];
async function nueva(){const r=await abrir(URL,{vista:{width:900,height:900}});await w(3500);await r.p.evaluate(()=>__qa.ev("autoHR=false;showTab('mov');0"));await w(1500);
 await r.p.evaluate(()=>__qa.ev(`window.__pos=()=>{const o={};for(const m of meshes){const u=m.userData;if(!u.rest||!visibleDeep(m)||!deformed.has(m))continue;const P=m.geometry.attributes.position.array;let s='';const b=new Uint8Array(P.buffer,P.byteOffset,P.byteLength);for(let i=0;i<b.length;i+=8192)s+=String.fromCharCode.apply(null,b.subarray(i,i+8192));o[u.c.id+' '+u.c.en+' '+u.sys]=btoa(s);}return o;};
  window.__ct=async id=>{const t=CTESTS.find(t=>t.id===id);if(!t)throw new Error('no existe la prueba '+id);await ctStart(t);
    /* «squat» no abre una prueba: ctStart abre el módulo de la sentadilla (SQ) y CT.test queda vacío. Se prueba su postura de CTESTS igual que las demás */
    if(CT.test!==t){if(SQ.on)setSq(false);CT.test=t;CT.t=0;CT.on=true;}CT.focus=false;};
  window.__fijo=()=>{clearInterval(window.__f);window.__f=setInterval(()=>{CT.t=1.6},10);};0`));return r;}
const ct=async(p,id)=>{await p.evaluate(id=>__qa.ev(`__ct('${id}')`),id);await w(1200);await p.evaluate(()=>__qa.ev('__fijo();0'));await w(1600);return p.evaluate(()=>__qa.ev(`(()=>{clearInterval(window.__f);const C=ctComps(1),act=[];for(const n in C){const jn=n.includes('_')?n:jname(n);if(JOINTS[jn])act.push({k:n.split('_')[0],jn,q:qOf(jn,C[n])});}act.sort((a,b)=>(DEPTH[b.k]||0)-(DEPTH[a.k]||0));CT.on=false;MUS_HQ=true;try{deform(act);}finally{MUS_HQ=false;}clearTimeout(MUS_T);const r=__pos();CT.on=true;return r;})()`));};
const rom=(p,[id,i,f])=>p.evaluate(a=>__qa.ev(`(async()=>{ctStop();for(const k of ['oseo','articular','muscular'])await loadSys(k);setSide('L');setMvView('both');for(const k of ['oseo','articular','muscular'])SYS[k].on=true;applySystems();curJ=ROM.find(x=>x.id==='${a[0]}');curM=curJ.moves[${a[1]}];angle=curM.max*${a[2]};applyPose();MUS_HQ=true;try{applyPose();}finally{MUS_HQ=false;}clearTimeout(MUS_T);return __pos();})()`),[id,i,f]);
const comp=(a,b)=>{let peor=0,n=0,quien=[];for(const k in b){if(!a[k]){quien.push('falta '+k);continue;}if(a[k]===b[k])continue;const A=new Float32Array(Uint8Array.from(Buffer.from(a[k],'base64')).buffer),B=new Float32Array(Uint8Array.from(Buffer.from(b[k],'base64')).buffer);let d=0;if(A.length!==B.length)d=9;else for(let i=0;i<A.length;i++)d=Math.max(d,Math.abs(A[i]-B[i]));if(d>1e-6){n++;quien.push(k+' '+(d*1e3).toFixed(2)+' mm');}peor=Math.max(peor,d);}return {piezas:Object.keys(b).length,distintas:n,peor_mm:+(peor*1e3).toFixed(4),ej:quien.sort((x,y)=>(parseFloat(y.split(' ').slice(-2)[0])||0)-(parseFloat(x.split(' ').slice(-2)[0])||0)).slice(0,8)};};
/* Mezcla de posturas fijas del rango del hombro (gxKnotsR) frente al cálculo directo puro (la misma postura sin romRK). El cálculo directo
   oscila por sí solo (la cápsula, 2–4 mm por grado), así que entre posturas fijas no es una referencia exacta. Criterio:
   - en cada postura fija, todas las piezas ≤ 0,5 mm;
   - entre dos posturas fijas, cada músculo ≤ 3 mm y ≤ la oscilación del propio directo en ese tramo (tolerancia por pieza y tramo),
     con 1 mm como mínimo (lo que se exigía antes). La oscilación se mide con h/4 (2,5° con posturas fijas cada h = 10°): la mayor
     desviación del directo respecto a la media de sus vecinas a ±2,5° en los tres puntos interiores del tramo;
   - cápsula y ligamentos (sistema articular): solo continuidad (desviación de la mezcla respecto a la media de sus vecinas a ±0,625°
     ≤ 0,5 mm) y ningún pico (como picos.js: un punto que se aparta de sus vecinos ≥ 6 mm y 4 veces más que ellos). */
const MEZCLA=[['m','hombro','Flexión','R'],['m','hombro','Abducción','L'],['f','hombro','Flexión','L']];
const MZ=(id,mv,la)=>`(()=>{KP.on=false;setSide('${la}');const j=ROM.find(x=>x.id==='${id}');curJ=j;curM=j.moves.find(x=>x.n==='${mv}');angle=0;applyPose();
 const act=(s,rk)=>{angle=s;const A=kpSort(Object.entries(comps(s)).map(([k,cm])=>({k,jn:jname(k),q:qOf(jname(k),cm)})));if(rk)A.rk=romRK(s);return A;};
 const run=(s,rk)=>{const A=act(s,rk);const sv=MUS_HQ;MUS_HQ=true;MUS_PREV='#';try{deform(A);}finally{MUS_HQ=sv;}};
 run(curM.max*0.5,false);/* v173: gxOn solo se marca al deformar; en reposo ninguna pieza lo tenía y la lista L quedaba vacía (la prueba no medía nada y daba 0 mm) */
 const L=meshes.filter(m=>visibleDeep(m)&&m.userData.c&&/^(muscular|articular)$/.test(BS(m.userData.sys||''))&&m.userData.gxOn),CAP=L.map(m=>BS(m.userData.sys)==='articular');
 const snap=()=>L.map(m=>Float32Array.from(m.geometry.attributes.position.array)),clamp=s=>Math.max(0,Math.min(curM.max,s)),Dc={},Mc={},dir=s=>{s=clamp(s);return Dc[s]||(run(s,false),Dc[s]=snap());},mix=s=>{s=clamp(s);return Mc[s]||(run(s,true),Mc[s]=snap());};
 const dif=(a,b)=>{let r=0;for(let k=0;k<a.length;k+=3)r=Math.max(r,Math.hypot(a[k]-b[k],a[k+1]-b[k+1],a[k+2]-b[k+2]));return r*1e3;};
 const lap=(F,i,s,h)=>{const a=F(s-h)[i],b=F(s)[i],c=F(s+h)[i];let r=0;for(let k=0;k<a.length;k+=3)r=Math.max(r,Math.hypot(b[k]-(a[k]+c[k])/2,b[k+1]-(a[k+1]+c[k+1])/2,b[k+2]-(a[k+2]+c[k+2])/2));return r*1e3;};
 const TP=new Map(),topo=m=>{if(TP.has(m))return TP.get(m);const R=m.userData.rest,I=m.geometry.index&&m.geometry.index.array,n=R.length/3,M=new Map(),rep=new Int32Array(n),ids=[];
   for(let i=0;i<n;i++){const h=Math.round(R[i*3]*2e5)+','+Math.round(R[i*3+1]*2e5)+','+Math.round(R[i*3+2]*2e5);let q=M.get(h);if(q===undefined){M.set(h,q=ids.length);ids.push(i);}rep[i]=q;}
   const nb=ids.map(()=>new Set());if(I)for(let t=0;t<I.length;t+=3){const a=rep[I[t]],b=rep[I[t+1]],c=rep[I[t+2]];for(const [x,y] of [[a,b],[b,c],[c,a]])if(x!==y){nb[x].add(y);nb[y].add(x);}}
   const T={ids,nb:nb.map(s=>[...s])};T.d0=lp(T,R);TP.set(m,T);return T;},
  lp=(T,P)=>T.ids.map((o,q)=>{const l=T.nb[q];if(l.length<3)return [0,0];let x=0,y=0,z=0,e=0;for(const j of l){const p=T.ids[j]*3;x+=P[p];y+=P[p+1];z+=P[p+2];e+=Math.hypot(P[p]-P[o*3],P[p+1]-P[o*3+1],P[p+2]-P[o*3+2]);}const v=l.length;return [Math.hypot(P[o*3]-x/v,P[o*3+1]-y/v,P[o*3+2]-z/v),e/v];}),
  pico=(m,P)=>{const T=topo(m),Ld=lp(T,P),x=Ld.map((d,q)=>{const s=T.d0[q][1]>1e-6?Math.max(1,d[1]/T.d0[q][1]):1;return Math.max(0,d[0]-T.d0[q][0]*s);});let b=0;
   x.forEach((v,q)=>{if(v<0.006)return;const l=T.nb[q];let t=0;for(const j of l)t+=x[j];if(v/(t/l.length+5e-4)>=4&&v>b)b=v;});return b*1e3;};
 const R={nudo:0,entre:0,tolMax:0,capCont:0,picos:[],fallos:[]};const GR=GX_RD,H=GR/4;
 for(let s=0;s<=curM.max+1e-9;s+=2.5){const k=Math.abs(s/GR-Math.round(s/GR))<1e-6,B=mix(s),D=dir(s),k0=Math.floor(s/GR+1e-9)*GR,mids=[1,2,3].map(t=>k0+t*H).filter(x=>x<=curM.max);
   L.forEach((m,i)=>{const n=m.userData.c.en,d=dif(B[i],D[i]);
     if(k){if(d>R.nudo)R.nudo=d;if(d>0.5)R.fallos.push(s+'° (postura fija) '+n+' '+d.toFixed(2)+' mm');}
     else if(!CAP[i]){const osc=Math.max(...mids.map(x=>lap(dir,i,x,H))),tol=Math.min(3,Math.max(1,osc));if(tol>R.tolMax)R.tolMax=tol;if(d>R.entre)R.entre=d;if(d>tol)R.fallos.push(s+'° '+n+' '+d.toFixed(2)+' mm > tolerancia '+tol.toFixed(2));}
     if(CAP[i]){const c=lap(mix,i,s,0.625);if(c>R.capCont)R.capCont=c;if(c>0.5)R.fallos.push(s+'° '+n+' continuidad '+c.toFixed(2)+' mm');const p=pico(m,B[i]);if(p)R.picos.push(s+'° '+n+' pico '+p.toFixed(1)+' mm');}});}
 for(const x of ['nudo','entre','tolMax','capCont'])R[x]=+R[x].toFixed(2);R.nL=L.length;return R;})()`.replace(/\n/g,' ');
async function mezcla(){let mal=0;for(const [cu,id,mv,la] of MEZCLA){const S=await abrir(URL,{vista:{width:480,height:640}});await preparar(S,{cuerpo:cu,lado:la});const r=await S.ev(MZ(id,mv,la));await S.b.close();
  const ok=!r.fallos.length&&!r.picos.length&&r.nL>0;if(!ok)mal++;console.log((ok?'✔ ':'✘ ')+`mezcla frente al directo · ${cu} ${id} ${mv} ${la} (${r.nL} piezas medidas): posturas fijas ≤ ${r.nudo} mm · músculos entre ellas ≤ ${r.entre} mm (tolerancia máxima usada ${r.tolMax}) · cápsula y ligamentos: continuidad ≤ ${r.capCont} mm, ${r.picos.length} picos`+(r.fallos.length?' · '+r.fallos.length+' fuera de límite: '+r.fallos.slice(0,10).join('; '):'')+(r.picos.length?' · picos: '+r.picos.slice(0,6).join('; '):''));}
 return mal;}
let HASH='';(async()=>{let mal=0;if(process.env.SOLO_MEZCLA){mal=await mezcla();console.log(mal?mal+' movimientos con la mezcla fuera de límite':'mezcla dentro de límite');process.exit(mal?1:0);}const ver=(t,r)=>{if(r.distintas||r.ej.length)mal++;console.log((r.distintas||r.ej.length?'✘ ':'✔ ')+t,JSON.stringify(r));};
 const ref={};for(const id of IDS){const {b,p,hash}=await nueva();HASH=hash();ref[id]=await ct(p,id);await b.close();}
 for(const [t,L] of [['directo',IDS],['inverso',[...IDS].reverse()]]){const {b,p}=await nueva();for(const id of L)ver(t+' · '+id,comp(await ct(p,id),ref[id]));
  ver(t+' · reposo',await p.evaluate(()=>__qa.ev("ctStop();angle=0;deform([]);(()=>{let mx=0,n=0,q=[];for(const m of meshes){const u=m.userData;if(!u.rest)continue;n++;const P=m.geometry.attributes.position.array,N=m.geometry.attributes.normal.array;let d=0;for(let i=0;i<P.length;i++)d=Math.max(d,Math.abs(P[i]-u.rest[i]),Math.abs(N[i]-u.restN[i]));if(d){q.push(u.c.id);mx=Math.max(mx,d);}}return {piezas:n,distintas:q.length,peor_mm:mx,ej:q.slice(0,5)};})()")));await b.close();}
 const rl=[];for(const a of LADO_IZQ){const {b,p}=await nueva();rl.push(await rom(p,a));await b.close();}
 for(const [t,O] of [['izquierdo directo',[0,1,2,3,4,5,6]],['izquierdo inverso',[6,5,4,3,2,1,0]]]){const {b,p}=await nueva();for(const i of O)ver(t+' · '+LADO_IZQ[i].join(' '),comp(await rom(p,LADO_IZQ[i]),rl[i]));await b.close();}
 mal+=await mezcla();
 console.log((mal?mal+' posturas o movimientos no coinciden':'todas coinciden')+' · index.html '+HASH);process.exit(mal?1:0);})().catch(e=>{console.error(e);process.exit(2)});
