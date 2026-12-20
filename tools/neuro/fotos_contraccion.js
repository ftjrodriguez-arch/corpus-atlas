// B12.4 · fotos de la escena de la contracción muscular (GPU real). Uso (con el servidor en marcha):
//   NODE_PATH=<node_modules con playwright> node tools/neuro/fotos_contraccion.js SALIDA "[[nombre, vista, tSegundos|paso, intervencion, zoom, dy, dx],…]" [tel] [PUERTO]
// t: si es < 20 se toma como número de paso (al FINAL del paso, en pasos fraccionarios p. ej. 3.5); si no, segundos.
const {chromium}=require('playwright');const fs=require('fs');
const out=process.argv[2];const pasos=JSON.parse(process.argv[3]);const tel=process.argv[4]==='tel',puerto=process.argv[5]||'9001';
const w=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{fs.mkdirSync(out,{recursive:true});const b=await chromium.launch({args:['--use-angle=d3d11','--ignore-gpu-blocklist','--enable-gpu']});
 const p=await b.newPage({viewport:tel?{width:390,height:772}:{width:1280,height:800},isMobile:tel,hasTouch:tel});const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error')errs.push(m.text())});
 await p.goto(`http://localhost:${puerto}/micro/contraccion.html?qa&lang=es`);await p.waitForFunction(()=>window.__listo,null,{timeout:60000});await w(800);
 for(const [nom,v,t,it,zoom,dy,dx] of pasos){await p.evaluate(([v,t,it,zoom,dy,dx])=>{const S=__con;if(S.VIEW!==v)S.setView(v);S.ST.run=false;S.setInt(it||'nor');S.ST.t=t<20?t*S.D:t;S.aplica();S.fit();S.ui(false);if(zoom){S.orb.r/=zoom;S.orb.ty+=(dy||0);S.orb.tx+=(dx||0);S.relabel();}},[v,t,it,zoom,dy,dx]);
  await w(1700);await p.screenshot({path:out+'/'+nom+'.png'});}
 console.log('errores:',errs.slice(0,6));await b.close();})();
