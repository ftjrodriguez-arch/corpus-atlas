// B12.3 · fotos de la escena de digestión (GPU real). Uso (con el servidor en marcha):
//   NODE_PATH=<node_modules con playwright> node tools/neuro/fotos_digestion.js SALIDA "[[nombre, vista, paso, variante, w, yaw, pit, th, ph, zoom, ty, tx],…]" [tel] [PUERTO] [lang]
// w = posición (0–1) del bolo o del endoscopio; yaw/pit = mirada (vista 2); th/ph/zoom/ty/tx = órbita (vistas 1 y 3). Valores null = los del encuadre.
const {chromium}=require('playwright');const fs=require('fs');
const out=process.argv[2];const pasos=JSON.parse(process.argv[3]);const tel=process.argv[4]==='tel',puerto=process.argv[5]||'9012',lang=process.argv[6]||'es';
const w=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{fs.mkdirSync(out,{recursive:true});const b=await chromium.launch({args:['--use-angle=d3d11','--ignore-gpu-blocklist','--enable-gpu']});
 const p=await b.newPage({viewport:tel?{width:390,height:772}:{width:1280,height:800},isMobile:tel,hasTouch:tel});const errs=[];p.on('pageerror',e=>errs.push(e.stack.split('\n').slice(0,3).join(' | ')));p.on('console',m=>{if(m.type()==='error')errs.push(m.text())});
 await p.goto(`http://localhost:${puerto}/micro/digestion.html?qa&lang=${lang}`);await p.waitForFunction(()=>window.__dig,null,{timeout:90000});await w(1200);
 for(const [nom,v,s,it,ww,yaw,pit,th,ph,zoom,ty,tx] of pasos){await p.evaluate(([v,s,it,ww,yaw,pit,th,ph,zoom,ty,tx])=>{const S=__dig;window.__digFix=ww===null||ww===undefined?.5:ww;S.setView(v);S.goStep(s||1);if(it&&it!=='nor')S.setInt(it);else S.setInt('nor');S.goStep(s||1);S.fit();
   S.ST.mov=false;S.ST.w=window.__digFix;if(v===2){S.eye.yaw=yaw||0;S.eye.pit=pit||0;}else{if(th!=null)S.orb.th=th;if(ph!=null)S.orb.ph=ph;if(zoom){S.orb.r/=zoom;}if(ty)S.orb.ty+=ty;if(tx)S.orb.tx+=tx;}S.pose();S.redraw();},[v,s,it,ww,yaw,pit,th,ph,zoom,ty,tx]);
  await w(2600);await p.screenshot({path:out+'/'+nom+'.png'});}
 console.log('errores:',errs.slice(0,6));await b.close();})();
