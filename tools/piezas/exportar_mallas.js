/* Exporta las mallas EN REPOSO de Corpus (coordenadas del atlas, metros) para modelar piezas nuevas con Blender.
   Uso: node exportar_mallas.js <url con ?qa> <carpeta de salida>
   Escribe, para cada juego (m_lr, m_hr, f_lr), un .json con el índice y un .bin con las posiciones (Float32) y los índices (Uint32). */
const {chromium}=require('playwright');const fs=require('fs'),path=require('path');
const [,,URL='http://localhost:8793/index.html?qa',OUT='X:/tmp/corpus-v173/piezas/mallas']=process.argv;
const w=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{fs.mkdirSync(OUT,{recursive:true});
 const b=await chromium.launch({args:['--use-angle=d3d11','--ignore-gpu-blocklist','--enable-gpu']});
 const p=await b.newPage({viewport:{width:600,height:600}});
 await p.goto(URL);await p.waitForFunction(()=>window.__qa&&__qa.ready&&__corpus.meshes.length>500,null,{timeout:180000});
 await p.evaluate(()=>__qa.ev(`autoHR=false;Promise.all(['oseo','articular','muscular','bolsas','fascia','piel','arterial','nervioso_periferico'].map(k=>loadSys(k))).then(()=>1)`));
 const sacar=async(juego,filtro)=>{
   const idx=await p.evaluate(f=>__qa.ev(`(()=>{window.__D=[];for(const m of meshes){const u=m.userData;if(!/^(oseo|articular|muscular|bolsas|fascia|piel|arterial|nervioso_periferico)$/.test(BS(u.sys))||!(${f}))continue;const g=m.geometry;__D.push({id:u.c.id,en:u.c.en,side:u.c.side,sys:u.sys,P:(u.rest||g.attributes.position.array),I:g.index.array});}return __D.map(d=>({id:d.id,en:d.en,side:d.side,sys:d.sys,n:d.P.length/3,t:d.I.length/3}));})()`),filtro);
   const fd=fs.openSync(path.join(OUT,juego+'.bin'),'w');let off=0;
   for(let k=0;k<idx.length;k++){const s=await p.evaluate(k=>{const d=window.__D[k];const enc=a=>{const u=new Uint8Array(a.buffer,a.byteOffset,a.byteLength);let s='';for(let i=0;i<u.length;i+=32768)s+=String.fromCharCode.apply(null,u.subarray(i,i+32768));return btoa(s);};return [enc(Float32Array.from(d.P)),enc(Uint32Array.from(d.I))];},k);
     for(const t of s){const buf=Buffer.from(t,'base64');fs.writeSync(fd,buf);}idx[k].o=off;off+=idx[k].n*12+idx[k].t*12;}
   fs.closeSync(fd);fs.writeFileSync(path.join(OUT,juego+'.json'),JSON.stringify(idx));console.log(juego,idx.length,'mallas',(off/1e6).toFixed(1)+' MB');};
 await sacar('m_lr','sexOk(u.sys)&&!u.fonly');
 await p.evaluate(()=>__qa.ev(`Promise.all([loadHR('superior'),loadHR('inferior')]).then(()=>1)`));
 await sacar('m_hr','sexOk(u.sys)&&g_hr(m)'.replace('g_hr(m)','m.geometry.userData.hr'));
 await p.evaluate(()=>__qa.ev(`setBody('f')`));await w(12000);
 await p.evaluate(()=>__qa.ev(`loadSys('piel_f').then(()=>1)`));
 await sacar('f_lr','sexOk(u.sys)&&(u.geoF||/piel/.test(u.sys))');
 await b.close();})();
