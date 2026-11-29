/* Utilidades de las pruebas de movimiento (picos.js, regresion.js y hrorden.js).
   Por defecto dibujan por software, como pruebas.js; con CORPUS_GPU=1 usan la tarjeta gráfica (mucho más rápido en Windows).
   CORPUS_BASE=ruta sirve otro index.html con los mismos datos, para comparar dos versiones. */
const {chromium}=require('playwright'),fs=require('fs'),crypto=require('crypto');
const espera=ms=>new Promise(r=>setTimeout(r,ms));
const ARGS=process.env.CORPUS_GPU?['--use-angle='+(process.platform==='win32'?'d3d11':'default'),'--ignore-gpu-blocklist','--enable-gpu']:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'];
async function abrir(url,o={}){const b=await chromium.launch({args:ARGS}),c=await b.newContext({viewport:o.vista||{width:320,height:320},locale:'es-ES',serviceWorkers:'block'}),p=await c.newPage();p.setDefaultTimeout(0);
  const errores=[];p.on('pageerror',e=>errores.push(e.message));let hash='';
  /* el resumen del index.html que ha cargado esta página: así cada resultado dice de qué versión es */
  await p.route(/index\.html/,async r=>{let body;if(process.env.CORPUS_BASE)body=fs.readFileSync(process.env.CORPUS_BASE);else{const q=await r.fetch();body=await q.body();}hash=crypto.createHash('sha256').update(body).digest('hex').slice(0,12);await r.fulfill({body,contentType:'text/html; charset=utf-8'});});
  await p.goto(url+(url.includes('?')?'&':'?')+'qa',{waitUntil:'commit'});await p.waitForFunction(()=>window.__qa&&__qa.ready&&__corpus.meshes.length>500,null,{timeout:180000,polling:500});
  await p.evaluate(()=>{const x=document.querySelector('#welcome');if(x)x.hidden=true;document.body.classList.remove('wopen');});
  const ev=s=>p.evaluate(s=>__qa.ev(s),s);return {b,p,ev,errores,hash:()=>hash};}
/* carga los sistemas, espera a los datos de contacto y deja a la vista huesos, ligamentos y músculos */
async function preparar({ev,p},{cuerpo='m',lado='R',hr=false}={}){
  await ev(`autoHR=false;(async()=>{if(BODY!=='${cuerpo}')setBody('${cuerpo}');for(const k of ['oseo','articular','muscular'])await loadSys(k);showTab('mov');setSide('${lado}');setMvView('both');for(const k of ['oseo','articular','muscular'])SYS[k].on=true;applySystems();})()`);
  for(let k=0;k<120&&!(await ev("!!SKIN&&!!RIG"));k++)await espera(500);await espera(cuerpo==='f'?9000:2500);
  if(hr){await ev("loadHR('superior').then(()=>loadHR('inferior'))");await espera(3000);}}
module.exports={abrir,preparar,espera};
