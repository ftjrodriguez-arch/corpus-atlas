// B11.1 · fotos de la escena de partes del encéfalo (GPU real). Uso (desde la raíz, con el servidor en marcha):
//   NODE_PATH=<node_modules con playwright> node tools/neuro/fotos.js SALIDA "[[nombre, js, espera_ms],…]" [tel] [PUERTO] [cuerpo]
const {chromium}=require('playwright');const fs=require('fs');
const out=process.argv[2];const pasos=process.argv[3][0]==='@'?JSON.parse(fs.readFileSync(process.argv[3].slice(1),'utf8')):JSON.parse(process.argv[3]);const tel=process.argv[4]==='tel',puerto=process.argv[5]||'8987',cuerpo=process.argv[6]||'m';
(async()=>{fs.mkdirSync(out,{recursive:true});const b=await chromium.launch({args:['--use-angle=d3d11','--ignore-gpu-blocklist','--enable-gpu']});
 const p=await b.newPage({viewport:tel?{width:390,height:772}:{width:1360,height:860},locale:'es-ES',isMobile:tel,hasTouch:tel});const errs=[];p.on('pageerror',e=>errs.push(e.message));
 await p.goto('http://localhost:'+puerto+'/index.html?qa');await p.waitForFunction(()=>window.__qa&&__qa.ready&&__corpus.meshes.length>500,null,{timeout:180000});
 await p.evaluate(()=>{const x=document.querySelector('#welcome');if(x)x.hidden=true;document.body.classList.remove('wopen');});
 const ev=s=>p.evaluate(s=>__qa.ev(s),s);const w=ms=>new Promise(r=>setTimeout(r,ms));
 await ev("setLang('es')");await w(800);
 if(cuerpo!=='m'){await ev("setBody('"+cuerpo+"')");await w(6000);}
 await ev("encOpen()");await p.waitForFunction(()=>__qa.ev('ENC.on&&ENC.cls&&!!document.getElementById("encPanel")&&ENC.show&&ENC.show.size>0'),null,{timeout:120000});await w(3000);
 for(const [nom,js,wait] of pasos){if(js)await ev(js);await w(wait||2200);await p.screenshot({path:out+'/'+nom+'.png'});}
 console.log('errores:',errs.slice(0,6));await b.close();})();
