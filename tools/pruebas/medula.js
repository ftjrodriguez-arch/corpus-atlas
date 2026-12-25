// B11.7 · Prueba de aceptación de la médula por niveles. Mide en las mallas (el mismo corte que la app dibuja) y comprueba:
//  (a) razón gris/total crece de T6 a L3 y es mayor en C6 que en T6 (orden de PRO p. 397);
//  (b) asta lateral en T1–L2 (y en C8, PRO p. 397) y no en C6 ni S2;
//  (c) segmento ↔ vértebra: los 6 puntos de PRO p. 395 con ±1 nivel (cuerpo vertebral medido en las mallas).
// Uso (desde la raíz): python -m http.server 8972 &  NODE_PATH=<node_modules con playwright> node tools/pruebas/medula.js http://localhost:8972/index.html [salida.json]
const {chromium}=require('playwright');const {entrar}=require('./comun_inicio.js');const fs=require('fs');
const url=(process.argv[2]||'http://localhost:8972/index.html')+'?qa';
(async()=>{const b=await chromium.launch({args:['--use-angle=d3d11','--ignore-gpu-blocklist','--enable-gpu']});const p=await b.newPage({viewport:{width:1200,height:800}});const errs=[];p.on('pageerror',e=>errs.push(e.message));
 await p.goto(url);await p.waitForFunction(()=>window.__qa&&__qa.ready&&__corpus.meshes.length>500,null,{timeout:180000});await entrar(p);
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
 // (d) ningún tracto asoma por la pared de la blanca: en 60 alturas, todo vértice de los lazos de tractos cae dentro del lazo de la blanca (m1)
 const D=JSON.parse(await ev(`JSON.stringify((()=>{let mal=0,tot=0,ej=[];const ys=[];for(let k=0;k<60;k++)ys.push(MED.d.seg[0].y0-(MED.d.seg[0].y0-MED.d.seg[30].y1)*(k+.37)/60);
   for(const y of ys){const S=medSlice(y),bl=(S.m1||[])[0];if(!bl)continue;for(const p of MED.d.piezas){if(p.clave[0]!=='n'||!S[p.id])continue;for(const l of S[p.id])for(const q of l){tot++;if(!medIn(bl,q[0],q[1])){mal++;if(ej.length<4)ej.push(p.clave+'@'+y.toFixed(3));}}}}return {mal,tot,ej};})())`));
 t('(d) los tractos no asoman por la pared de la blanca',D.mal===0,`${D.mal} de ${D.tot} puntos fuera ${D.ej.join(' ')}`);
 // (e) lesión: centromedular apaga solo los espinotalámicos (4 piezas); Brown-Séquard derecho apaga solo piezas derechas; el tinte cubre solo un tramo
 const E=JSON.parse(await ev(`JSON.stringify((()=>{const r={};const set=(l,les,lado)=>{MED.les=les;MED.lado=lado||'der';medLevel(MED.d.seg.find(x=>x.n===l).i,false,true);};
   set('C6','cen');r.cen=medLesion(MED.M).afect.map(id=>MED.d.piezas.find(p=>p.id===id).clave).sort();
   set('T10','bs','der');const l=medLesion(MED.M);r.bsLados=[...new Set(l.afect.map(id=>MED.d.piezas.find(p=>p.id===id).lado))];
   const m=byId['m30'],t=m.geometry.attributes.vtint.array,yr=medYr(m);let a=0,b=0;for(let i=0;i<yr.length;i++){if(t[i*4+3]){a++;}else b++;}r.tinte=[a,b];
   const sg=MED.d.seg.find(x=>x.n==='T10');let fuera=0;for(let i=0;i<yr.length;i++)if(t[i*4+3]&&(yr[i]>sg.y0||yr[i]<sg.y1-1e-5))fuera++;r.fuera=fuera;
   set('C6','cen');r.cenSig=JSON.stringify([[...medSignos(medLesion(MED.M)).S.der],[...medSignos(medLesion(MED.M)).S.izq]]);
   set('T6','ant');r.ant=JSON.stringify([...medSignos(medLesion(MED.M)).S.der,...medSignos(medLesion(MED.M)).S.izq]);
   MED.les='';medLevel(MED.lv,false,true);r.limpio=byId['m30'].userData.medG===false;return r;})())`));
 t('(e) centromedular: solo los espinotalámicos (anterior y lateral, ambos lados)',JSON.stringify(E.cen)==='["n3435","n3435","n3436","n3436"]',E.cen.join(' '));
 t('(e) centromedular: la lista solo dice dolor y temperatura (bilateral)',!/propiocep|proprioception|Ataxia|tacto|touch/i.test(E.cenSig)&&/dolor y temperatura|pain and temperature/.test(E.cenSig),E.cenSig);
 t('(e) medular anterior: sin ataxia ni tacto grueso en la lista',!/Ataxia|tacto grueso|crude touch/i.test(E.ant),'');
 t('(e) Brown-Séquard derecho: solo piezas del lado derecho (y asta)',E.bsLados.every(x=>x==='derecho'||x===''),E.bsLados.join(','));
 t('(e) el tinte gris cubre solo el segmento del corte',E.tinte[0]>0&&E.tinte[1]>E.tinte[0]&&E.fuera===0,`${E.tinte[0]} vértices grises, ${E.tinte[1]} en color, ${E.fuera} fuera del tramo`);
 t('(e) al quitar la lesión se borra el tinte',E.limpio);
 // (f) simetría izquierda/derecha de los tractos pares (la lámina de Z-Anatomy tenía el fascículo cuneiforme derecho partido y 3 veces más pequeño: se espeja el izquierdo)
 const Y=JSON.parse(await ev(`JSON.stringify((()=>{const ar=L=>{let s=0;for(let i=0;i<L.length;i++){const a=L[i],b=L[(i+1)%L.length];s+=a[0]*b[1]-b[0]*a[1];}return Math.abs(s/2)*1e6;};const out=[];
   for(const n of ['C6','T3']){const sg=MED.d.seg.find(x=>x.n===n),S=medSlice(sg.yc);const por={};for(const p of MED.d.piezas){if(p.clave[0]!=='n'||!S[p.id])continue;const A=S[p.id].reduce((q,l)=>q+ar(l),0),a=(por[p.clave]=por[p.clave]||{});a[(p.lado||'')[0]]=A;}
    for(const [k,v] of Object.entries(por))if(v.i!==undefined&&v.d!==undefined)out.push({n,k,i:+v.i.toFixed(3),d:+v.d.toFixed(3),r:+(Math.max(v.i,v.d)/Math.min(v.i,v.d)).toFixed(3)});}return out;})())`));
 const cun=Y.filter(x=>x.k==='n3422'),asim=cun.filter(x=>x.r>1.1);t('(f) fascículo cuneiforme (C6, T3): izquierdo y derecho de la misma área (±10 %); el resto de pares conserva la asimetría de la blanca de la lámina (≤ 40 %)',cun.length>=1&&asim.length===0&&Y.every(x=>x.r<1.4),JSON.stringify(cun)+' · mayor razón del resto '+Math.max(...Y.filter(x=>x.k!=='n3422').map(x=>x.r)));
 t('sin errores de página',errs.length===0,errs.join(' | '));
 if(process.argv[3])fs.writeFileSync(process.argv[3],JSON.stringify({fecha:new Date().toISOString(),niveles:T,resultados:ok},null,1));
 await b.close();process.exit(ok.every(x=>x[0])?0:1);})().catch(e=>{console.error(e);process.exit(1)});
