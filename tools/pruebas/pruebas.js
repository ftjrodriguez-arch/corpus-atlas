/* Batería de pruebas de Corpus Atlas.
   Uso: node pruebas.js http://localhost:8765/index.html
   Sale con código 1 si algo falla. Cada prueba imprime ✔ o ✘ con el detalle. */
const {chromium}=require('playwright');
const URL=process.argv[2]||'http://localhost:8765/index.html';
const ARGS={args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']};
let fallos=0;const ok=(c,n,d='')=>{console.log((c?'✔ ':'✘ ')+n+(d?'  — '+d:''));if(!c)fallos++;};
const espera=ms=>new Promise(r=>setTimeout(r,ms));
async function abrir(b,W,H){const p=await b.newPage({viewport:{width:W,height:H},locale:'es-ES'});const errs=[],bad=[];
  p.on('pageerror',e=>errs.push(e.message));p.on('response',r=>{if(r.status()>=400&&!/importado\.txt/.test(r.url()))bad.push(r.status()+' '+r.url().split('/').slice(-2).join('/'));});
  await p.goto(URL);await p.waitForFunction(()=>window.__corpus&&__corpus.meshes&&__corpus.meshes.length>500,null,{timeout:120000});
  await p.evaluate(()=>{const w=document.querySelector('#welcome');if(w)w.hidden=true;document.body.classList.remove('wopen');});
  return {p,errs,bad};}
const buscar=(p,t)=>p.evaluate(async t=>{const q=document.querySelector('#q');q.value=t;q.dispatchEvent(new Event('input'));await new Promise(r=>setTimeout(r,250));
  return [...document.querySelectorAll('#results button')].map(b=>({t:b.textContent.trim(),est:!!b.dataset.est}));},t);
(async()=>{const b=await chromium.launch(ARGS);
 /* ── v173: piezas de las capas que no se cargan al abrir (en su propia pestaña, antes de las demás) ── */
 const pq=await b.newPage();await pq.goto(URL+(URL.includes('?')?'&':'?')+'qa',{waitUntil:'commit'});await pq.waitForFunction(()=>window.__qa&&__qa.ready&&__corpus.SYS.muscular.state==='loaded',null,{timeout:120000});
 const n173=await pq.evaluate(async()=>{await __qa.ev("Promise.all(['articular','bolsas'].map(k=>loadSys(k)))");const G=i=>__corpus.meshes.find(m=>m.userData.c.id===i);let n=0;for(let i=65;i<=88;i++){const m=G('x'+i);if(m&&m.geometry.attributes.position.count>90&&m.userData.c.side===(i%2?'izquierdo':'derecho')&&m.userData.c.sys===(i<67?'muscular':i<83?'bolsas':'articular'))n++;}let cc=0;for(let i=224;i<=232;i++){const m=G('x'+i),lado=i===227?'izquierdo':i===228?'derecho':'';if(m&&m.geometry.attributes.position.count>90&&m.userData.c.side===lado&&m.userData.c.sys==='articular')cc++;}await __qa.ev("loadSys('nervioso_periferico')");for(let k=0;k<80&&!(G('x245')&&G('x245').geometry.attributes.position.count);k++)await new Promise(r=>setTimeout(r,250));const nv={};for(let i=236;i<=245;i++){const m=G('x'+i);nv['x'+i]=m?[m.geometry.attributes.position.count,m.userData.c.side,m.userData.c.sys]:0;}await __qa.ev("loadSys('digestivo')");for(let k=0;k<80&&!(G('x235')&&G('x235').geometry.attributes.position.count);k++)await new Promise(r=>setTimeout(r,250));const il={};for(const i of ['n3498','x233','n3504','x234','x235']){const m=G(i);il[i]=m?m.geometry.attributes.position.count:0;}return {il,nv,n,cc,sum:['n1766','n1774'].filter(i=>G(i)&&G(i).geometry.attributes.position.count>400).length};});await pq.close();
 ok(n173.n===24&&n173.sum===2,'Las 24 piezas de v173 (x65–x88) y los tres interóseos palmares están en la escena',JSON.stringify(n173));
 ok(n173.cc===9,'B7.1: los 9 ligamentos craneocervicales (x224–x232: cruciforme, alares, apical, tectoria y atlantooccipitales) están en la escena',JSON.stringify(n173));
 ok(Object.keys(n173.nv).length===10&&Object.entries(n173.nv).every(([k,v])=>k==='x238'?!v/* retirado: recorrido por corregir */:v&&v[0]>60&&v[2]==='nervioso_periferico'&&v[1]===(+k.slice(1)%2?'izquierdo':'derecho')),'B7.1 n.º 5: frénico, laríngeo recurrente y laríngeo superior con sus ramas (x236–x245, pares derecha e impares izquierda; sin el recurrente derecho) están en la escena',JSON.stringify(n173.nv));
 ok(n173.il.x233>900&&n173.il.x234>80&&n173.il.x235===35&&n173.il.n3498>900&&n173.il.n3498<3347&&n173.il.n3504>100&&n173.il.n3504<197+400,'B7.1 n.º 4: íleon (x233), ciego (x234) y válvula ileocecal (x235) del hombre, con el yeyuno y el colon ascendente ya cortados (n3498, n3504), están en la escena',JSON.stringify(n173.il));
 /* ── escritorio ── */
 const {p,errs,bad}=await abrir(b,1280,900);
 await p.waitForFunction(()=>__corpus.meshes.some(m=>m.userData.c.id==='x63'),null,{timeout:60000}).catch(()=>{});
 ok(await p.evaluate(()=>__corpus.SYS.muscular.state==='loaded'&&__corpus.SYS.oseo.state==='loaded'),'Carga de músculos y huesos');
 const nx=await p.evaluate(()=>{const s=new Set(__corpus.meshes.map(m=>m.userData.c.id));let n=0;for(let i=1;i<=63;i++)if(s.has('x'+i))n++;return n;});
 ok(nx===63,'Las 63 piezas nuevas musculares (x1–x63) están en la escena',nx+'/63');
 for(const [t,esp] of [['psoas menor','psoas menor'],['semiespinoso de la cabeza','semiespinoso de la cabeza'],['esfínter externo de la uretra','esfínter externo'],['bíceps braquial','bíceps']]){
   const r=await buscar(p,t);ok(r.length&&r[0].est&&r[0].t.toLowerCase().includes(esp),'Búsqueda «'+t+'»: la estructura sale primero',r[0]&&r[0].t.slice(0,50));}
 const f=await p.evaluate(async()=>{document.querySelector('#results button').click();await new Promise(r=>setTimeout(r,800));
   return {h:(document.querySelector('#infoBox h2')||{}).textContent,kv:document.querySelectorAll('#infoBox dl.kv dt').length,sec:document.querySelectorAll('#infoBox details.fsec').length,mas:!!document.querySelector('#aMoreBtn')&&!document.querySelector('#aMoreBtn').hidden};});
 ok(f.h&&f.kv>=4&&f.sec>=2,'Ficha con datos y secciones plegables',`${f.kv} datos, ${f.sec} secciones`);ok(f.mas,'Barra de acciones con menú ⋯');
 const c=await p.evaluate(async()=>{const m=__corpus.meshes.find(x=>x.userData.c.id==='x3');__corpus.select(m);await new Promise(r=>setTimeout(r,300));document.querySelector('#aCon').click();await new Promise(r=>setTimeout(r,300));
   const t=document.querySelector('#conChip').textContent,on=!!__corpus.contraction;document.querySelector('#aCon').click();await new Promise(r=>setTimeout(r,200));const back=m.matrixAutoUpdate&&m.matrix.equals(new m.matrix.constructor());return {t,on,back};});
 ok(c.on&&/lengua/.test(c.t),'Contracción en el sitio (estilogloso)',c.t.slice(0,60));ok(c.back,'Al parar, la malla vuelve a su forma');
 const iso=await p.evaluate(async()=>{const m=__corpus.meshes.find(x=>x.userData.c.id==='x2');__corpus.select(m);await new Promise(r=>setTimeout(r,300));const th0=__corpus.orb.T.th;document.querySelector('#iIso').click();const th=((__corpus.orb.T.th%(2*Math.PI))+2*Math.PI)%(2*Math.PI);return Math.round(th*57.3);});
 ok(iso>100&&iso<260,'Aislar orienta la cámara hacia la nuca (semiespinoso)',iso+'°');
 const sq=await p.evaluate(async()=>{__corpus.showTab('mov');await new Promise(r=>setTimeout(r,500));const b=document.querySelector('#sqBtn');if(!b)return {err:'sin botón'};b.click();await new Promise(r=>setTimeout(r,1500));const sr=document.querySelector('#sqR');sr.value=30;sr.dispatchEvent(new Event('input'));/* v174: el cuerpo espera de pie y sin colores hasta tener todas las piezas; con el equipo cargado puede pasar de 1,5 s */for(const t0=performance.now();performance.now()-t0<30000&&!__corpus.meshes.some(m=>m.userData.sq||m.userData.lv>0.05);)await new Promise(r=>setTimeout(r,200));await new Promise(r=>setTimeout(r,1500));
   const n=__corpus.meshes.filter(m=>m.userData.sq||m.userData.lv>0.05).length;const body=__corpus.meshes[0].parent;let q=__corpus.meshes.find(m=>m.userData.c.en==='Femur');
   const r={n,ph:(document.querySelector('#sqPhase')||{}).textContent||'',bodyMoved:false};let g=q;while(g&&g.parent){if(g.position&&g.position.lengthSq()>1e-8)r.bodyMoved=true;g=g.parent;}
   document.querySelector('#sqBtn').click();await new Promise(r=>setTimeout(r,800));r.after=__corpus.meshes.filter(m=>m.userData.sq||m.userData.lv>0.05).length;return r;});
 ok(sq.n>=8&&sq.after===0,'Sentadilla de cadena cerrada: músculos activos coloreados y se limpian al salir',JSON.stringify(sq));
 const zan=await buscar(p,'zancada');ok(zan.some(x=>/Zancada/.test(x.t)),'Búsqueda: ejercicio nuevo (zancada)',zan[0]&&zan[0].t.slice(0,60));
 const kin=await p.evaluate(async()=>{openKin();for(let i=0;i<60&&!document.querySelector('#bioCard #bioMode');i++)await new Promise(r=>setTimeout(r,500));const c=document.querySelector('#bioCard');if(!c)return {};
   const n=+((c.querySelector('#bioR [data-r="all"]')||{}).textContent||'').replace(/\D/g,'');c.querySelector('#bioMode [data-m="exam"]').click();await new Promise(r=>setTimeout(r,200));c.querySelector('[data-b="exgo"]').click();await new Promise(r=>setTimeout(r,200));
   const o=c.querySelectorAll('.bioopts .btn');o[0].click();await new Promise(r=>setTimeout(r,200));return {n,opts:o.length,ok:c.querySelectorAll('.bioopts .btn.ok').length,link:!!document.querySelector('.kinlink')};});
 ok(kin.n>=450&&kin.opts===4&&kin.ok===1&&kin.link,'Kinesiología: acceso directo, banco de preguntas y examen con la correcta marcada',JSON.stringify(kin));
 const hdr=await p.evaluate(()=>{const h=document.querySelector('header');return h.scrollWidth-h.clientWidth;});ok(hdr<=0,'Cabecera sin desbordar a 1280 px');
 await p.evaluate(()=>document.querySelector('#langSeg [data-lang="en"]').click());await espera(2500);
 const en=await buscar(p,'femur');ok(en.length&&/Bones|Ligaments|Brain/.test(en.map(x=>x.t).join(' ')),'Inglés: sistema traducido en la búsqueda',en[0]&&en[0].t.slice(0,50));
 await p.evaluate(()=>document.querySelector('#langSeg [data-lang="es"]').click());await espera(1500);
 await p.evaluate(()=>document.querySelector('#b-f').click());await espera(9000);
 const fem=await p.evaluate(()=>{const v=o=>{if(!o.visible)return false;let q=o.parent;while(q){if(!q.visible)return false;q=q.parent;}return true;};
   const M=['x29','x33','x37','x38'],ok=['x1','x3','x42','x46','x35','x44','x52','x60'];const g=i=>__corpus.meshes.find(m=>m.userData.c.id===i);
   return {ocultos:M.filter(i=>g(i)&&!v(g(i))).length,deM:M.length,vis:ok.filter(i=>g(i)&&v(g(i))).length,deV:ok.length,geoF:['x35','x36','x44','x45','x39','x40','x41'].filter(i=>g(i)&&g(i).userData.geoF&&g(i).geometry===g(i).userData.geoF).length};});
 ok(fem.ocultos===fem.deM,'Mujer: se ocultan las piezas solo modeladas en el hombre',fem.ocultos+'/'+fem.deM);ok(fem.vis===fem.deV,'Mujer: se ven cabeza, cuello, psoas menor, articular de la rodilla y músculos menores',fem.vis+'/'+fem.deV);
 ok(fem.geoF===7,'Mujer: psoas menor, articular de la rodilla y periné profundo con geometría femenina',fem.geoF+'/7');
 await p.evaluate(()=>document.querySelector('#b-m').click());await espera(5000);
 const vuelta=await p.evaluate(()=>['x35','x44'].filter(i=>{const m=__corpus.meshes.find(x=>x.userData.c.id===i);return m&&m.geometry!==m.userData.geoF;}).length);
 ok(vuelta===2,'Hombre otra vez: recuperan la geometría masculina',vuelta+'/2');
 /* v172: módulos de articulaciones, desde la interfaz */
 const am=await p.evaluate(async()=>{const z=ms=>new Promise(r=>setTimeout(r,ms)),$=s=>document.querySelector(s);__corpus.showTab('mov');await z(500);const n=document.querySelectorAll('#artCard [data-am]').length;
   const est=()=>JSON.stringify(Object.keys(__corpus.SYS).map(k=>[__corpus.SYS[k].on,__corpus.SYS[k].op])),antes=est();$('#artCard [data-am=rodilla]').click();for(let i=0;i<40&&!$('#artCard .amart');i++)await z(500);const tipos=document.querySelectorAll('#artCard .amart').length;
   $('#artCard [data-sec=mus]').click();await z(400);const prim=__corpus.meshes.filter(m=>m.userData.ag&&m.visible).length,op=__corpus.meshes.filter(m=>m.userData.an&&m.visible).length;
   $('#artCard [data-sec=mov]').click();const s=$('#amK');s.value=100;s.dispatchEvent(new Event('input'));await z(400);const deg=$('#amDeg').textContent;
   $('#artCard [data-sec=corte]').click();await z(1500);const cortes=document.querySelectorAll('#artCard [data-cut]').length;
   $('#amTrB').click();await z(1200);const tr=!!$('#amTr p').textContent;$('#amTr [data-a=x]').click();await z(500);const fin=!$('#amTr');$('#amX').click();await z(800);return {n,tipos,prim,op,deg,cortes,tr,fin,igual:est()===antes,fuera:!document.body.classList.contains('am-on')};});
 ok(am.n===14&&am.tipos>=2&&am.prim>0&&am.op>0&&am.deg==='135°'&&am.cortes>0&&am.tr&&am.fin&&am.igual&&am.fuera,'Módulos de articulaciones: tipo, músculos, movimiento, corte, tráiler y salida',JSON.stringify(am));
 /* v173: taller de piezas de la cadera: despiece al 100 %, ficha del rodete, Solo esta / Todas y todo a su sitio al salir */
 const pz=await p.evaluate(async()=>{const z=ms=>new Promise(r=>setTimeout(r,ms)),$=s=>document.querySelector(s),M=()=>__corpus.meshes;__corpus.showTab('mov');await z(500);$('#artCard [data-am=cadera]').click();for(let i=0;i<40&&!$('#artCard .amart');i++)await z(500);
   $('#artCard [data-sec=pz]').click();await z(600);const filas=document.querySelectorAll('#artCard [data-pz]').length,s=$('#amPk');s.value=100;s.dispatchEvent(new Event('input'));await z(300);
   const mov=M().filter(m=>m.userData.offT&&m.userData.offT.length()>.02).length;$('#artCard [data-pz="articular|Acetabular labrum"]').click();await z(400);const ficha=(($('#amPzF h3')||{}).textContent||''),hint=M().filter(m=>m.userData.hint).length;
   $('#amPzF [data-pzs="1"]').click();await z(400);const solo=M().filter(m=>m.visible).length;$('#amPzF [data-pzs="0"]').click();await z(400);const todas=M().filter(m=>m.visible).length;
   $('#amX').click();await z(800);const resto=M().filter(m=>m.userData.offT&&m.userData.offT.length()>1e-9).length;return {filas,mov,ficha,hint,solo,todas,resto};});
 ok(pz.filas>=10&&pz.mov>=8&&/odete/.test(pz.ficha)&&pz.hint>=1&&pz.solo===1&&pz.todas>pz.solo&&pz.resto===0,'Taller de piezas (cadera): despiece, ficha del rodete, Solo esta/Todas y vuelta a su sitio',JSON.stringify(pz));
 ok(!errs.length,'Sin errores de JavaScript (escritorio)',errs.slice(0,2).join(' | '));ok(!bad.length,'Sin descargas fallidas',bad.slice(0,3).join(' | '));
 await p.close();
 /* ── v173: primera visita y segunda con el idioma guardado (en francés y alemán no cargaba ninguna pieza) ── */
 for(const l of ['fr-FR','de-DE']){const c=await b.newContext({locale:l}),n=[];for(let i=0;i<2;i++){const q=await c.newPage();await q.goto(URL,{waitUntil:'commit'});
   await q.waitForFunction(()=>window.__corpus&&__corpus.meshes.length>500,null,{timeout:120000}).catch(()=>{});n.push(await q.evaluate(()=>window.__corpus?__corpus.meshes.length:0));await q.close();}
  ok(n.every(x=>x>500),'Primera y segunda visita en '+l+': cargan las piezas',n.join(' y '));await c.close();}
 /* ── teléfono ── */
 const m=await abrir(b,390,844);
 const mv=await m.p.evaluate(()=>{const pn=document.querySelector('.panel').getBoundingClientRect();const big=[...document.querySelectorAll('button,[role=switch]')].filter(e=>{const r=e.getBoundingClientRect();if(!r.width||!r.height||e.closest('[hidden]'))return false;const s=getComputedStyle(e);if(s.display==='none'||s.visibility==='hidden')return false;return document.documentElement.scrollWidth>innerWidth;});
   return {hoja:Math.round(pn.height),ancho:document.documentElement.scrollWidth-innerWidth};});
 /* en el diseño nuevo el inicio no lleva hoja: tiene que estar cerrada y abrirse al tocar «Movimiento» */
 if(await m.p.evaluate(()=>document.documentElement.classList.contains('da'))){await m.p.locator('#daBar nav button').nth(1).click();await m.p.waitForTimeout(700);
  const h=await m.p.evaluate(()=>Math.round(document.querySelector('#panel').getBoundingClientRect().height));ok(mv.hoja===0&&h>200,'Teléfono: hoja cerrada en el inicio y abierta en Movimiento',mv.hoja+' y '+h+' px');}
 else ok(mv.hoja>0&&mv.hoja<200,'Teléfono: hoja inferior en reposo',mv.hoja+' px');ok(mv.ancho<=0,'Teléfono: sin desplazamiento horizontal');
 const peq=await m.p.evaluate(()=>{window.__corpus.showTab('sistemas');const out=[];for(const e of document.querySelectorAll('#tab-sistemas button,#tab-sistemas [role=switch]')){const r=e.getBoundingClientRect();if(!r.width||!r.height)continue;const b=getComputedStyle(e,'::before');let w=r.width,h=r.height;if(b.content!=='none'&&b.position==='absolute'){w-=2*parseFloat(b.left||0);h-=2*parseFloat(b.top||0);}if(w<24||h<24)out.push(Math.round(w)+'x'+Math.round(h)+' '+(e.textContent.trim().slice(0,15)||e.getAttribute('aria-label')));}return out;});
 ok(!peq.length,'Teléfono: zonas táctiles ≥ 24 px en Capas',peq.slice(0,3).join(' | '));
 ok(!m.errs.length,'Sin errores de JavaScript (teléfono)',m.errs.slice(0,2).join(' | '));
 await b.close();
 console.log(fallos?`\n${fallos} prueba(s) fallida(s)`:'\nTodas las pruebas pasan');process.exit(fallos?1:0);})();
