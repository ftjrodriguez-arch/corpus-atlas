/* Vuelca las mallas en reposo que usan gen_zonas.py y gen_calcaneo.py: malla_m.json (baja), malla_mhr.json (alta) y malla_f.json (mujer).
   Quita al vuelo lo que ya añadieron esos guiones a data/nuevos.json, para partir siempre de las zonas del atlas. Solo lee la app.
     node tools/zonas/volcar.js http://localhost:8765/index.html <carpeta de salida>      CORPUS_GPU=1 usa la tarjeta gráfica */
const {chromium}=require('playwright'),fs=require('fs'),path=require('path'),[,,URL,S]=process.argv;if(!S){console.log('Uso: node tools/zonas/volcar.js URL CARPETA');process.exit(2);}
const N=['Gluteus maximus muscle','Sacrum','Coccyx','Sacrotuberous ligament','Triceps surae muscle','Calcaneus','Hip bone'],z=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{const b=await chromium.launch({args:process.env.CORPUS_GPU?['--use-angle=d3d11','--ignore-gpu-blocklist','--enable-gpu']:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 try{const p=await(await b.newContext({viewport:{width:1000,height:700},locale:'es-ES',serviceWorkers:'block'})).newPage();p.setDefaultTimeout(300000);
  await p.route(/\/data\/nuevos\.json/,async r=>{const q=await r.fetch(),j=await q.json();delete j.cam;j.insercion=j.insercion.filter(x=>!/^x(24[6-9]|25[01])$/.test(x.id));r.fulfill({json:j});});
  await p.goto(URL+'?qa');await p.waitForFunction(()=>window.__qa&&__qa.ready&&__corpus.SYS.muscular.state==='loaded'&&__corpus.SYS.oseo.state==='loaded');
  const ev=x=>p.evaluate(x=>__qa.ev(x),x),vuelca=async t=>{const r=await ev(`meshes.filter(m=>${JSON.stringify(N)}.includes(m.userData.c.en)&&sexOk(m.userData.sys)).map(m=>{const u=m.userData,g=m.geometry;return {id:u.c.id,en:u.c.en,sys:u.sys,side:u.c.side,hr:!!g.userData.hr,g:{P:Array.from(u.rest||g.attributes.position.array,v=>+v.toFixed(6)),I:Array.from(g.index.array)}};})`);
   fs.mkdirSync(S,{recursive:true});fs.writeFileSync(path.join(S,'malla_'+t+'.json'),JSON.stringify(r));console.log(t,r.length,'piezas,',r.filter(x=>x.hr).length,'en alta');};
  await ev("(async()=>{for(const r in HR)if(HR[r].state==='loaded')unloadHR(r);await loadSys('insercion');await loadSys('articular');return 0})()");await vuelca('m');
  await ev("(async()=>{await loadHR('tronco');await loadHR('inferior');return 0})()");await z(3000);await vuelca('mhr');
  await ev("setBody('f');0");await z(12000);await vuelca('f');
 }finally{await b.close();}})().catch(e=>{console.error(e);process.exit(1);});
