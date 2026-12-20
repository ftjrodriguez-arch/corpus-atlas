// B10.1 · fotos de la escena de osteona (GPU real). Uso (con el servidor en marcha):
//   NODE_PATH=<node_modules con playwright> node tools/neuro/fotos_osteona.js SALIDA "[[nombre, paso, variante, w, th, ph, zoom, ty, tx],…]" [tel] [PUERTO] [lang]
// w = fase de la consolidación (0–1); th/ph/zoom/ty/tx = órbita. Valores null = los del encuadre.
const {chromium}=require('playwright');const fs=require('fs');
const out=process.argv[2];const pasos=JSON.parse(process.argv[3]);const tel=process.argv[4]==='tel',puerto=process.argv[5]||'9014',lang=process.argv[6]||'es';
const w=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{fs.mkdirSync(out,{recursive:true});const b=await chromium.launch({args:['--use-angle=d3d11','--ignore-gpu-blocklist','--enable-gpu']});
 const p=await b.newPage({viewport:tel?{width:390,height:772}:{width:1280,height:800},isMobile:tel,hasTouch:tel});const errs=[];p.on('pageerror',e=>errs.push(e.stack.split('\n').slice(0,3).join(' | ')));p.on('console',m=>{if(m.type()==='error')errs.push(m.text())});
 await p.goto(`http://localhost:${puerto}/micro/osteona.html?qa&lang=${lang}`);await p.waitForFunction(()=>window.__ost,null,{timeout:90000});await w(1200);
 for(const [nom,s,it,ww,th,ph,zoom,ty,tx] of pasos){await p.evaluate(([s,it,ww,th,ph,zoom,ty,tx])=>{const S=__ost;window.__ostFix=undefined;S.setInt(it||'nor');S.goStep(s||1);if(it==='callo')window.__ostFix=ww==null?.5:ww;S.fit();
   S.ST.mov=false;if(th!=null)S.orb.th=th;if(ph!=null)S.orb.ph=ph;if(zoom){S.orb.r/=zoom;}if(ty)S.orb.ty+=ty;if(tx)S.orb.tx+=tx;S.redraw();},[s,it,ww,th,ph,zoom,ty,tx]);
  await w(1800);await p.screenshot({path:out+'/'+nom+'.png'});}
 console.log('errores:',errs.slice(0,6));await b.close();})();
