// B12.6 · fotos de la escena de audición y equilibrio (GPU real). Uso: NODE_PATH=<node_modules con playwright> node tools/neuro/fotos_audicion.js <puerto> <salida> [lista "v.s.int.t.nombre,..."] [tel]
// Cada foto: vista.paso.variante.tiempo(s) y nombre. Variante: nor, cer, perf, fij, dano, calor, frio, perd, f200/f2000/f20000 (frecuencia), gd/gi/gaba/glat (giro), ia/itr/id/ii (inclinación). Con "tel" usa 390×772 (teléfono).
const {chromium}=require('playwright');const fs=require('fs');const path=require('path');
const [,, puerto='9010', out='X:/tmp/corpus-v173/FINAL/B12/audicion/fotos', lista='', tel='']=process.argv;
const w=ms=>new Promise(r=>setTimeout(r,ms));
const L=(lista||'1.1.nor.0.a_1_1,1.2.nor.0.a_1_2,1.3.nor.0.a_1_3,1.4.nor.0.a_1_4').split(',').map(s=>s.split('.'));
(async()=>{fs.mkdirSync(out,{recursive:true});const b=await chromium.launch({args:['--use-angle=d3d11','--ignore-gpu-blocklist','--enable-gpu']});
 const vp=tel?{width:390,height:772}:{width:1280,height:800};const p=await b.newPage({viewport:vp,isMobile:!!tel,hasTouch:!!tel});const errs=[];p.on("pageerror",e=>errs.push(e.message+" "+(e.stack||"").split("\n").slice(1,3).join("|")));p.on('console',m=>{if(m.type()==='error')errs.push(m.text())});
 await p.goto(`http://localhost:${puerto}/micro/audicion.html?qa&lang=es`);await p.waitForFunction(()=>window.__listo,null,{timeout:90000});await w(800);
 for(const [v,s,i,t,nombre] of L){await p.evaluate(([v,s,i,t])=>{const A=__aud;window.__fixT=0;A.setView(+v);A.goStep(+s);if(/^f\d+$/.test(i))A.setFreq(+i.slice(1));else if(/^g(d|i|aba|lat)$/.test(i)){A.giro(i);window.__fixT=A.HT.t0+ +String(t).replace("p",".");}else if(/^i(a|tr|d|i)$/.test(i)){A.inclina(i);window.__fixT=A.HT.t0+ +String(t).replace("p",".");}else{if(i&&i!=='nor'&&i!=='x')A.setInt(i);window.__fixT=+String(t).replace("p",".");}A.relabel();},[v,s,i,t]);await w(1800);
  await p.evaluate(()=>{__aud.relabel();});await w(700);await p.screenshot({path:path.join(out,(tel?'tel_':'')+nombre+'.png')});console.log(nombre);}
 console.log('errores',JSON.stringify(errs.slice(0,6)));await b.close();})();
