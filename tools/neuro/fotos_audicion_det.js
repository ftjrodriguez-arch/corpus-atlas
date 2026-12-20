// B12.6 · fotos de detalle de una pieza de la escena de audición (GPU real): encuadra la caja de la pieza (o varias) con la cámara indicada.
// Uso: NODE_PATH=<node_modules con playwright> node tools/neuro/fotos_audicion_det.js <puerto> <salida> "v.s.variante.t.nombre.pieza1+pieza2.th_ph_factor,..." [tel]   (p = coma decimal, n = menos)
const {chromium}=require('playwright');const fs=require('fs');const path=require('path');
const [,, puerto='9010', out='X:/tmp/corpus-v173/FINAL/B12/audicion/fotos2', lista='', tel='']=process.argv;
const w=ms=>new Promise(r=>setTimeout(r,ms));const num=x=>+String(x).replace('n','-').replace('p','.');
const L=lista.split(',').map(s=>s.split('.'));
(async()=>{fs.mkdirSync(out,{recursive:true});const b=await chromium.launch({args:['--use-angle=d3d11','--ignore-gpu-blocklist','--enable-gpu']});
 const p=await b.newPage({viewport:tel?{width:390,height:772}:{width:1280,height:800},isMobile:!!tel,hasTouch:!!tel});const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error')errs.push(m.text())});
 await p.goto(`http://localhost:${puerto}/micro/audicion.html?qa&lang=es`);await p.waitForFunction(()=>window.__listo,null,{timeout:90000});await w(800);
 for(const [v,s,i,t,nombre,piezas,cam] of L){await p.evaluate(([v,s,i,t,piezas,cam])=>{const A=__aud,N=x=>+String(x).replace('n','-').replace('p','.');window.__fixT=N(t);A.setView(+v);A.goStep(+s);if(i&&i!=='nor')A.setInt(i);
   let mn=[1e9,1e9,1e9],mx=[-1e9,-1e9,-1e9];
   for(const n of piezas.split('+')){const m=A.M[n];m.geometry.computeBoundingBox();m.updateWorldMatrix(true,false);const bx=m.geometry.boundingBox.clone().applyMatrix4(m.matrixWorld);for(const q of [bx.min,bx.max]){mn=[Math.min(mn[0],q.x),Math.min(mn[1],q.y),Math.min(mn[2],q.z)];mx=[Math.max(mx[0],q.x),Math.max(mx[1],q.y),Math.max(mx[2],q.z)];}}
   const [th,ph,f]=cam.split('_').map(N);const sz=Math.hypot(mx[0]-mn[0],mx[1]-mn[1],mx[2]-mn[2]);A.orb.tx=(mn[0]+mx[0])/2;A.orb.ty=(mn[1]+mx[1])/2;A.orb.tz=(mn[2]+mx[2])/2;A.orb.th=th;A.orb.ph=ph;A.orb.r=Math.max(8,sz*f);A.relabel();},[v,s,i,t,piezas,cam]);
  await w(1800);await p.evaluate(()=>{__aud.relabel();});await w(700);await p.screenshot({path:path.join(out,(tel?'tel_':'')+nombre+'.png')});console.log(nombre);}
 console.log('errores',JSON.stringify(errs.slice(0,6)));await b.close();})();
