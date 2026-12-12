/* Picos y valores no válidos en las mallas al mover las articulaciones.
   Uso: node picos.js http://localhost:8765/index.html [cuerpos m,f] [mallas normal,hr] [lados R,L] [fracciones .8,.9,1] [articulaciones]
   Para cada vértice (los repetidos en las costuras cuentan como uno) mide cuánto se aparta de la media de sus vecinos, en reposo y en
   la postura. Es un pico si se aparta PICO_MM milímetros más que en reposo (ya corregido el estiramiento de la zona) y PICO_VEC veces
   más que sus vecinos. También busca NaN e Infinity en las posiciones y en las normales. Sale con código 1 si encuentra algo.
   PICO_TOP=n muestra los n vértices más apartados de cada postura, aunque no lleguen a ser picos (para ajustar los límites). */
const {abrir,preparar}=require('./comun_mov.js');
const [,,URL='http://localhost:8765/index.html',CU='m,f',MA='normal,hr',LA='R,L',FR='.8,.9,1',AR='']=process.argv;
const MM=+(process.env.PICO_MM||6),VEC=+(process.env.PICO_VEC||4),TOP=+(process.env.PICO_TOP||0);
const CODIGO=`window.__picos=(()=>{const TP=new Map();
 function topo(m){const g=m.geometry,k=g.uuid;if(TP.has(k))return TP.get(k);const R=m.userData.rest||g.attributes.position.array,n=R.length/3,I=g.index?g.index.array:null;if(!I){TP.set(k,null);return null;}
  const M=new Map(),rep=new Int32Array(n),ids=[],ix=new Int32Array(n);for(let i=0;i<n;i++){const h=Math.round(R[i*3]*2e5)+','+Math.round(R[i*3+1]*2e5)+','+Math.round(R[i*3+2]*2e5);let q=M.get(h);if(q===undefined){M.set(h,q=i);ix[i]=ids.length;ids.push(i);}rep[i]=q;}
  const nb=ids.map(()=>new Set());for(let t=0;t<I.length;t+=3){const a=rep[I[t]],b=rep[I[t+1]],c=rep[I[t+2]];for(const [x,y] of [[a,b],[b,c],[c,a]])if(x!==y){nb[ix[x]].add(y);nb[ix[y]].add(x);}}
  const r={ids,ix,nb:nb.map(s=>Int32Array.from(s)),R:R.slice()};r.d0=lap(r,r.R);TP.set(k,r);return r;}
 function lap(T,P){const n=T.ids.length,d=new Float32Array(n),e=new Float32Array(n);for(let q=0;q<n;q++){const l=T.nb[q],m=l.length;if(m<3)continue;const o=T.ids[q]*3;let x=0,y=0,z=0,s=0;for(let k=0;k<m;k++){const j=l[k]*3;x+=P[j];y+=P[j+1];z+=P[j+2];s+=Math.hypot(P[j]-P[o],P[j+1]-P[o+1],P[j+2]-P[o+2]);}d[q]=Math.hypot(P[o]-x/m,P[o+1]-y/m,P[o+2]-z/m);e[q]=s/m;}return {d,e};}
 function medir(mm,vec,top){const pic=[],nan=[],alto=[];for(const m of meshes){const u=m.userData;if(!u.rest||!deformed.has(m)||!visibleDeep(m)||BS(u.sys)==='oseo')continue;const A=m.geometry.attributes,P=A.position.array;let bad=0;for(let i=0;i<P.length;i++)if(!isFinite(P[i])||!isFinite(A.normal.array[i]))bad++;if(bad){nan.push(u.c.id+' '+u.c.en+': '+bad);continue;}
   const T=topo(m);if(!T)continue;const L=lap(T,P),n=T.ids.length,x=new Float32Array(n);for(let q=0;q<n;q++){const s=T.d0.e[q]>1e-6?Math.max(1,L.e[q]/T.d0.e[q]):1;x[q]=Math.max(0,L.d[q]-T.d0.d[q]*s);}
   let b=0,bq=-1,bv=0,nn=0;for(let q=0;q<n;q++){if(x[q]*1e3<(top?1:mm))continue;const l=T.nb[q];let s=0;for(let k=0;k<l.length;k++)s+=x[T.ix[l[k]]];const v=x[q]/(s/l.length+5e-4);if(x[q]*1e3>=mm&&v>=vec)nn++;if(v>=vec&&x[q]>b){b=x[q];bq=q;bv=v;}}
   if(bq>=0){const o=T.ids[bq]*3,t=[u.c.id+' '+u.c.en+' '+(u.c.side||''),+(b*1e3).toFixed(1),+bv.toFixed(1),nn,[T.R[o],T.R[o+1],T.R[o+2]].map(v=>+v.toFixed(3)).join(' ')];if(b*1e3>=mm)pic.push(t);else if(top)alto.push(t);}}
  pic.sort((a,b)=>b[1]-a[1]);alto.sort((a,b)=>b[1]-a[1]);return {pic,nan,alto:alto.slice(0,top)};}
 return {mov(id,i,f,mm,vec,top){curJ=ROM.find(x=>x.id===id);curM=curJ.moves[i];angle=curM.max*f;applyPose();MUS_HQ=true;try{applyPose();}finally{MUS_HQ=false;}clearTimeout(MUS_T);return medir(mm,vec,top);}};})();0`;
(async()=>{let mal=0,n=0;for(const cu of CU.split(','))for(const ma of MA.split(',')){const S=await abrir(URL);
  for(const la of LA.split(',')){if(la===LA.split(',')[0]){await preparar(S,{cuerpo:cu,lado:la,hr:ma==='hr'});await S.ev(CODIGO);}else await S.ev(`angle=0;setSide('${la}')`);
   /* sin lista, los movimientos con lado; con lista de articulaciones, también las que no tienen lado (W9: tronco) */
   const J=await S.ev("ROM.filter(j=>j.sided"+(AR?"||true":"")+").map(j=>({id:j.id,m:j.moves.map(x=>x.n)}))");
   for(const j of J){if(AR&&!AR.split(',').includes(j.id))continue;for(let i=0;i<j.m.length;i++)for(const f of FR.split(',')){n++;const r=await S.ev(`__picos.mov('${j.id}',${i},${f},${MM},${VEC},${TOP})`),t=`${cu} ${ma} ${la} ${j.id} ${j.m[i]} ${f*100} %`;
     if(r.pic.length||r.nan.length){mal++;console.log('✘ '+t+(r.nan.length?' · NaN/Infinity: '+r.nan.slice(0,4).join('; '):'')+(r.pic.length?' · picos: '+r.pic.slice(0,4).map(x=>`${x[0]} ${x[1]} mm, ×${x[2]} que sus vecinos (${x[3]} vértices) en ${x[4]}`).join('; '):''));}
     if(TOP)for(const x of r.alto)console.log('   '+t+' · '+x.join(' · '));}}}
  console.log(`— ${cu} ${ma}: index.html ${S.hash()}`);await S.b.close();}
 console.log(mal?`${mal} de ${n} posturas con picos o valores no válidos`:`sin picos ni valores no válidos en ${n} posturas`);process.exit(mal?1:0);})().catch(e=>{console.error(e);process.exit(2);});
