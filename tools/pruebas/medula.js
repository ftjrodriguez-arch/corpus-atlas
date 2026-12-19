// B11.7 · Prueba de aceptación de la médula por niveles. Mide en las mallas (el mismo corte que la app dibuja) y comprueba:
//  (a) razón gris/total crece de T6 a L3 y es mayor en C6 que en T6 (orden de PRO p. 397);
//  (b) asta lateral en T1–L2 (y en C8, PRO p. 397) y no en C6 ni S2;
//  (c) segmento ↔ vértebra: los 6 puntos de PRO p. 395 con ±1 nivel (cuerpo vertebral medido en las mallas).
// Uso (desde la raíz): python -m http.server 8972 &  NODE_PATH=<node_modules con playwright> node tools/pruebas/medula.js http://localhost:8972/index.html [salida.json]
const {chromium}=require('playwright');const fs=require('fs');
const url=(process.argv[2]||'http://localhost:8972/index.html')+'?qa';
(async()=>{const b=await chromium.launch({args:['--use-angle=d3d11','--ignore-gpu-blocklist','--enable-gpu']});const p=await b.newPage({viewport:{width:1200,height:800}});const errs=[];p.on('pageerror',e=>errs.push(e.message));
 await p.goto(url);await p.waitForFunction(()=>window.__qa&&__qa.ready&&__corpus.meshes.length>500,null,{timeout:180000});
 const ev=s=>p.evaluate(s=>__qa.ev(s),s);await ev("medOpen()");await p.waitForFunction(()=>__qa.ev('MED.on&&MED.M!==undefined'),null,{timeout:120000});await new Promise(r=>setTimeout(r,2500));
 const T=JSON.parse(await ev(`JSON.stringify(MED.d.seg.map(s=>{const M=medMedidas(s.yc);return {n:s.n,i:s.i,yc:s.yc,vert:medVert(s.yc),ancho:+M.ancho.toFixed(2),ap:+M.ap.toFixed(2),gris:+M.gris.toFixed(1),total:+M.total.toFixed(1),razon:+M.razon.toFixed(3),asta:M.asta,tractos:M.tractos.length}}))`));
 const R=n=>T.find(x=>x.n===n);const ok=[];const t=(nom,c,det)=>{ok.push([c,nom,det]);console.log((c?'✔ ':'✘ ')+nom+(det?'  '+det:''));};
 t('(a) gris/total: C6 > T6',R('C6').razon>R('T6').razon,`C6 ${R('C6').razon} · T6 ${R('T6').razon}`);
 const cad=['T6','T8','T10','T12','L1','L2','L3'].map(n=>R(n).razon);t('(a) gris/total crece de T6 a L3',cad.every((v,i)=>!i||v>=cad[i-1]-1e-9)&&R('L3').razon>R('T6').razon,cad.join(' → '));
 t('(a) S2 > L3',R('S2').razon>R('L3').razon,`S2 ${R('S2').razon}`);
 const ast=T.filter(x=>x.asta).map(x=>x.n);t('(b) asta lateral en T1–L2',['T1','T6','T12','L1','L2'].every(n=>R(n).asta),ast.join(' '));
 t('(b) sin asta lateral en C6 ni S2',!R('C6').asta&&!R('S2').asta);
 const ORD=[...Array(7).keys()].map(i=>'C'+(i+1)).concat([...Array(12).keys()].map(i=>'T'+(i+1)),[...Array(5).keys()].map(i=>'L'+(i+1)));const oi=n=>ORD.indexOf(n)+1;
 const PRO=[['C8',6.5,'borde inferior de C6 / superior de C7'],['T6',12,'T5'],['T12',17,'T10'],['L5',18,'T11'],['S1',19,'T12'],['Co1',20,'L1']];
 for(const [n,o,d] of PRO){const v=R(n).vert;t(`(c) ${n} ↔ cuerpo ${v} (PRO p. 395: ${d})`,Math.abs(oi(v)-o)<=1,`distancia ${Math.abs(oi(v)-o)} nivel(es)`);}
 t('sin errores de página',errs.length===0,errs.join(' | '));
 if(process.argv[3])fs.writeFileSync(process.argv[3],JSON.stringify({fecha:new Date().toISOString(),niveles:T,resultados:ok},null,1));
 await b.close();process.exit(ok.every(x=>x[0])?0:1);})().catch(e=>{console.error(e);process.exit(1)});
