// B11.2 · fotos de la escena del cuerpo calloso (GPU real). Uso (desde la raíz, con el servidor en marcha):
//   NODE_PATH=<node_modules con playwright> node tools/calloso/fotos.js SALIDA "[[nombre, js, espera_ms],…]" [tel] [PUERTO]
const {chromium}=require('playwright');const fs=require('fs');
const out=process.argv[2];const pasos=process.argv[3][0]==='@'?JSON.parse(fs.readFileSync(process.argv[3].slice(1),'utf8')):JSON.parse(process.argv[3]);const tel=process.argv[4]==='tel',puerto=process.argv[5]||'8995';
(async()=>{fs.mkdirSync(out,{recursive:true});const b=await chromium.launch({args:['--use-angle=d3d11','--ignore-gpu-blocklist','--enable-gpu']});
 const p=await b.newPage({viewport:tel?{width:390,height:772}:{width:1360,height:860},locale:'es-ES',isMobile:tel,hasTouch:tel});const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error')errs.push('console: '+m.text());});p.on('response',r=>{if(r.status()>=400)errs.push(r.status()+' '+r.url());});
 await p.goto('http://localhost:'+puerto+'/index.html?qa');await p.waitForFunction(()=>window.__qa&&__qa.ready&&__corpus.meshes.length>500,null,{timeout:180000});
 await p.evaluate(()=>{const x=document.querySelector('#welcome');if(x)x.hidden=true;document.body.classList.remove('wopen');});
 const ev=s=>p.evaluate(s=>__qa.ev(s),s);const w=ms=>new Promise(r=>setTimeout(r,ms));
 await ev("setLang('es')");await w(800);
 await ev("calOpen()");await p.waitForFunction(()=>__qa.ev('CAL.on&&!!document.getElementById("calPanel")&&CAL.p&&CAL.mode'),null,{timeout:120000});await w(3000);
 for(const [nom,js,wait] of pasos){if(js)await ev(js);await w(wait||2200);await p.screenshot({path:out+'/'+nom+'.png'});}
 console.log('errores:',errs.slice(0,8));await b.close();})();
