// Una postura pedida antes de que termine la preparación (forma provisional) debe acabar exactamente igual que si se pide después
// Uso: node preparacion.js http://localhost:8765/index.html   (sale con código 1 si algo no coincide; CORPUS_GPU y CORPUS_BASE: ver comun_mov.js)
const {abrir,espera}=require('./comun_mov.js');const URL=process.argv[2]||'http://localhost:8765/index.html';
(async()=>{let mal=0,hash='';const R=[];for(const ya of [true,false]){const S=await abrir(URL);
 await S.ev("autoHR=false;(async()=>{for(const k of ['oseo','articular','muscular'])await loadSys(k);})()");for(let k=0;k<60&&!(await S.ev("!!SKIN&&!!RIG"));k++)await espera(500);await espera(1500);
 await S.ev("showTab('mov');setSide('R');setMvView('both');for(const k of ['oseo','articular','muscular'])SYS[k].on=true;applySystems();0");if(!ya)await espera(12000);
 const o=[];for(const [id,i,a] of [['hombro',0,110],['codo',0,140],['antebrazo',0,70],['rodilla',0,120]]){const g=await S.ev(`(()=>{curJ=ROM.find(x=>x.id==='${id}');curM=curJ.moves[${i}];angle=${a};applyPose();return GXW&&GXW.re?'provisional':'completa';})()`);let n=0;while(await S.ev("!!(GXW&&GXW.re)")&&n++<100)await espera(100);await espera(600);
  const h=await S.ev(`(()=>{const o={};for(const m of deformed)if(visibleDeep(m)){const P=m.geometry.attributes.position.array;let s=0;for(let i=0;i<P.length;i++)s=(s*31+Math.round(P[i]*1e7))|0;o[m.userData.c.id]=s;}return o;})()`);o.push([id,g,h]);}
 hash=S.hash();R.push(o);await S.b.close();}
 R[0].forEach(([id,g,h],k)=>{const b=R[1][k][2],dif=Object.keys({...h,...b}).filter(x=>h[x]!==b[x]);if(dif.length)mal++;console.log(id,g,'→',Object.keys(h).length+' piezas, distintas:',dif.length,dif.slice(0,5).join(' '));});console.log((mal?mal+' posturas no coinciden':'todo coincide')+' · index.html '+hash);process.exit(mal?1:0);})().catch(e=>{console.error(e);process.exit(2)});
