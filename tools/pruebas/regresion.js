// Prueba de regresión: cada postura tras una secuencia debe coincidir vértice a vértice con la misma postura en una página recién abierta
// Uso: node regresion.js http://localhost:8765/index.html [ids de CTESTS separados por coma]
// Con las pruebas clínicas reales (ctStart), en orden directo e inverso, posturas del lado izquierdo y la vuelta exacta al reposo.
// Sale con código 1 si algo no coincide. CORPUS_GPU y CORPUS_BASE: ver comun_mov.js
const {abrir,preparar,espera:w}=require('./comun_mov.js');const URL=process.argv[2]||'http://localhost:8765/index.html',IDS=(process.argv[3]||'mill,golfer,speed,obrien,jobe,ulnt1,neer').split(',');
const LADO_IZQ=[['hombro',2,1],['antebrazo',0,1],['hombro',0,.8],['codo',0,1],['hombro',7,1],['rodilla',0,1],['tobillo',2,1]];
async function nueva(){const r=await abrir(URL,{vista:{width:900,height:900}});await w(3500);await r.p.evaluate(()=>__qa.ev("autoHR=false;showTab('mov');0"));await w(1500);
 await r.p.evaluate(()=>__qa.ev(`window.__pos=()=>{const o={};for(const m of meshes){const u=m.userData;if(!u.rest||!visibleDeep(m)||!deformed.has(m))continue;const P=m.geometry.attributes.position.array;let s='';const b=new Uint8Array(P.buffer,P.byteOffset,P.byteLength);for(let i=0;i<b.length;i+=8192)s+=String.fromCharCode.apply(null,b.subarray(i,i+8192));o[u.c.id+' '+u.c.en+' '+u.sys]=btoa(s);}return o;};
  window.__ct=async id=>{await ctStart(CTESTS.find(t=>t.id===id));CT.focus=false;};
  window.__fijo=()=>{clearInterval(window.__f);window.__f=setInterval(()=>{CT.t=1.6},10);};0`));return r;}
const ct=async(p,id)=>{await p.evaluate(id=>__qa.ev(`__ct('${id}')`),id);await w(1200);await p.evaluate(()=>__qa.ev('__fijo();0'));await w(1600);return p.evaluate(()=>__qa.ev(`(()=>{clearInterval(window.__f);const C=ctComps(1),act=[];for(const n in C){const jn=n.includes('_')?n:jname(n);if(JOINTS[jn])act.push({k:n.split('_')[0],jn,q:qOf(jn,C[n])});}act.sort((a,b)=>(DEPTH[b.k]||0)-(DEPTH[a.k]||0));CT.on=false;MUS_HQ=true;try{deform(act);}finally{MUS_HQ=false;}clearTimeout(MUS_T);const r=__pos();CT.on=true;return r;})()`));};
const rom=(p,[id,i,f])=>p.evaluate(a=>__qa.ev(`(async()=>{ctStop();for(const k of ['oseo','articular','muscular'])await loadSys(k);setSide('L');setMvView('both');for(const k of ['oseo','articular','muscular'])SYS[k].on=true;applySystems();curJ=ROM.find(x=>x.id==='${a[0]}');curM=curJ.moves[${a[1]}];angle=curM.max*${a[2]};applyPose();MUS_HQ=true;try{applyPose();}finally{MUS_HQ=false;}clearTimeout(MUS_T);return __pos();})()`),[id,i,f]);
const comp=(a,b)=>{let peor=0,n=0,quien=[];for(const k in b){if(!a[k]){quien.push('falta '+k);continue;}if(a[k]===b[k])continue;const A=new Float32Array(Uint8Array.from(Buffer.from(a[k],'base64')).buffer),B=new Float32Array(Uint8Array.from(Buffer.from(b[k],'base64')).buffer);let d=0;if(A.length!==B.length)d=9;else for(let i=0;i<A.length;i++)d=Math.max(d,Math.abs(A[i]-B[i]));if(d>1e-6){n++;quien.push(k+' '+(d*1e3).toFixed(2)+' mm');}peor=Math.max(peor,d);}return {piezas:Object.keys(b).length,distintas:n,peor_mm:+(peor*1e3).toFixed(4),ej:quien.sort((x,y)=>(parseFloat(y.split(' ').slice(-2)[0])||0)-(parseFloat(x.split(' ').slice(-2)[0])||0)).slice(0,8)};};
/* Mezcla de posturas fijas del rango del hombro (gxKnotsR) frente al cálculo directo puro (la misma postura sin romRK). En cada postura fija
   deben coincidir (≤ 0,5 mm); entre dos, la mezcla no debe apartarse más de 1 mm. Excepción, como en posturas.js: la pieza cuyo cálculo directo
   no es suave ahí (su desviación de la media de las vecinas no baja ni a la mitad al pasar de 2,5° a 0,625°): se lista con sus cifras y no cuenta */
const MEZCLA=[['m','hombro','Flexión','R'],['m','hombro','Abducción','L'],['f','hombro','Flexión','L']];
const MZ=(id,mv,la)=>`(()=>{KP.on=false;setSide('${la}');const j=ROM.find(x=>x.id==='${id}');curJ=j;curM=j.moves.find(x=>x.n==='${mv}');angle=0;applyPose();
 const act=(s,rk)=>{angle=s;const A=kpSort(Object.entries(comps(s)).map(([k,cm])=>({k,jn:jname(k),q:qOf(jname(k),cm)})));if(rk)A.rk=romRK(s);return A;};
 const run=(s,rk)=>{const A=act(s,rk);const sv=MUS_HQ;MUS_HQ=true;MUS_PREV='#';try{deform(A);}finally{MUS_HQ=sv;}};
 const L=meshes.filter(m=>visibleDeep(m)&&m.userData.c&&/^(muscular|articular)$/.test(BS(m.userData.sys||''))&&m.userData.gxOn);
 const snap=()=>L.map(m=>Float32Array.from(m.geometry.attributes.position.array)),Dc={},dir=s=>{s=Math.max(0,Math.min(curM.max,s));return Dc[s]||(run(s,false),Dc[s]=snap());};
 const dif=(a,b)=>{let r=0;for(let k=0;k<a.length;k+=3)r=Math.max(r,Math.hypot(a[k]-b[k],a[k+1]-b[k+1],a[k+2]-b[k+2]));return r*1e3;};
 const lap=(i,s,h)=>{const a=dir(s-h)[i],b=dir(s)[i],c=dir(s+h)[i];let r=0;for(let k=0;k<a.length;k+=3)r=Math.max(r,Math.hypot(b[k]-(a[k]+c[k])/2,b[k+1]-(a[k+1]+c[k+1])/2,b[k+2]-(a[k+2]+c[k+2])/2));return r*1e3;};
 const R={nudo:0,entre:0,fallos:[],exc:[]};const GR=GX_RD;
 for(let s=0;s<=curM.max+1e-9;s+=2.5){const k=Math.abs(s/GR-Math.round(s/GR))<1e-6;run(s,true);const B=snap(),D=dir(s);
   L.forEach((m,i)=>{const d=dif(B[i],D[i]),n=m.userData.c.en;if(k){if(d>R.nudo)R.nudo=d;if(d>0.5)R.fallos.push(s+'° (postura fija) '+n+' '+d.toFixed(2)+' mm');return;}
     if(d<=1){if(d>R.entre)R.entre=d;return;}const e1=lap(i,s,2.5),e4=lap(i,s,0.625);if(e4>e1/2&&s>=2.5&&s<=curM.max-2.5)R.exc.push(s+'° '+n+' '+d.toFixed(2)+' mm (directo: '+e1.toFixed(2)+' a 2,5°, '+e4.toFixed(2)+' a 0,625°)');
     else{if(d>R.entre)R.entre=d;R.fallos.push(s+'° '+n+' '+d.toFixed(2)+' mm (directo: '+e1.toFixed(2)+' a 2,5°, '+e4.toFixed(2)+' a 0,625°)');}});}
 R.nudo=+R.nudo.toFixed(2);R.entre=+R.entre.toFixed(2);return R;})()`.replace(/\n/g,' ');
async function mezcla(){let mal=0;for(const [cu,id,mv,la] of MEZCLA){const S=await abrir(URL,{vista:{width:480,height:640}});await preparar(S,{cuerpo:cu,lado:la});const r=await S.ev(MZ(id,mv,la));await S.b.close();
  const ok=!r.fallos.length;if(!ok)mal++;console.log((ok?'✔ ':'✘ ')+`mezcla frente al directo · ${cu} ${id} ${mv} ${la}: posturas fijas ≤ ${r.nudo} mm, entre ellas ≤ ${r.entre} mm (sin excepciones)`+(r.fallos.length?' · '+r.fallos.length+' fuera de límite: '+r.fallos.slice(0,8).join('; '):'')+(r.exc.length?' · '+r.exc.length+' excepciones: '+r.exc.slice(0,6).join('; '):''));}
 return mal;}
let HASH='';(async()=>{let mal=0;if(process.env.SOLO_MEZCLA){mal=await mezcla();console.log(mal?mal+' movimientos con la mezcla fuera de límite':'mezcla dentro de límite');process.exit(mal?1:0);}const ver=(t,r)=>{if(r.distintas||r.ej.length)mal++;console.log((r.distintas||r.ej.length?'✘ ':'✔ ')+t,JSON.stringify(r));};
 const ref={};for(const id of IDS){const {b,p,hash}=await nueva();HASH=hash();ref[id]=await ct(p,id);await b.close();}
 for(const [t,L] of [['directo',IDS],['inverso',[...IDS].reverse()]]){const {b,p}=await nueva();for(const id of L)ver(t+' · '+id,comp(await ct(p,id),ref[id]));
  ver(t+' · reposo',await p.evaluate(()=>__qa.ev("ctStop();angle=0;deform([]);(()=>{let mx=0,n=0,q=[];for(const m of meshes){const u=m.userData;if(!u.rest)continue;n++;const P=m.geometry.attributes.position.array,N=m.geometry.attributes.normal.array;let d=0;for(let i=0;i<P.length;i++)d=Math.max(d,Math.abs(P[i]-u.rest[i]),Math.abs(N[i]-u.restN[i]));if(d){q.push(u.c.id);mx=Math.max(mx,d);}}return {piezas:n,distintas:q.length,peor_mm:mx,ej:q.slice(0,5)};})()")));await b.close();}
 const rl=[];for(const a of LADO_IZQ){const {b,p}=await nueva();rl.push(await rom(p,a));await b.close();}
 for(const [t,O] of [['izquierdo directo',[0,1,2,3,4,5,6]],['izquierdo inverso',[6,5,4,3,2,1,0]]]){const {b,p}=await nueva();for(const i of O)ver(t+' · '+LADO_IZQ[i].join(' '),comp(await rom(p,LADO_IZQ[i]),rl[i]));await b.close();}
 mal+=await mezcla();
 console.log((mal?mal+' posturas o movimientos no coinciden':'todas coinciden')+' · index.html '+HASH);process.exit(mal?1:0);})().catch(e=>{console.error(e);process.exit(2)});
