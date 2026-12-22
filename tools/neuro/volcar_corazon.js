// B12.1 · vuelca la geometría del corazón del atlas (HRA) a un JSON de trabajo (GPU real, servidor en el puerto 9008). Salida: X:/tmp/corpus-v173/FINAL/B12/corazon/corazon_hra.json. Lo reduce tools/neuro/corazon_ref.py
const {chromium}=require('playwright');const fs=require('fs');
(async()=>{const b=await chromium.launch({args:['--use-angle=d3d11','--ignore-gpu-blocklist','--enable-gpu']});
const p=await b.newPage({viewport:{width:1000,height:700}});
await p.goto('http://localhost:9008/index.html?qa');await p.waitForFunction(()=>window.__qa&&__qa.ready&&__corpus.meshes.length>500,null,{timeout:180000});
const ev=s=>p.evaluate(s=>__qa.ev(s),s);const w=ms=>new Promise(r=>setTimeout(r,ms));
await ev("loadSys('arterial');loadSys('venoso')");await w(7000);await ev('hraLoad()');await w(4000);
const r=await ev(`JSON.stringify(meshes.filter(m=>(m.userData.sys==='arterial'||m.userData.sys==='venoso')&&/atrium|ventricle|valve|leaflet|papillary|Pulmonary trunk|Ascending aorta|coronary sinus|Superior vena|Inferior vena|pulmonary vein|Aortic arch|Thoracic aorta|Coronary|interventricular|Circumflex/i.test(m.userData.c.en)).map(m=>{m.updateMatrixWorld(true);const g=m.geometry,P=g.attributes.position;return {id:m.userData.c.id,en:m.userData.c.en,mw:m.matrixWorld.elements.map(v=>+v.toFixed(5)),dr:g.drawRange.count,p:Array.from(P.array,v=>+v.toFixed(5)),i:Array.from(g.index.array)}}))`);
fs.writeFileSync('X:/tmp/corpus-v173/FINAL/B12/corazon/corazon_hra.json',r);console.log(r.length);await b.close();})();
