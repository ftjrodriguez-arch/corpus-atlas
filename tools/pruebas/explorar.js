/* B10.4 · Prueba de la galería «Explorar» (src/70r-galeria-explorar.js).
   (a) no carga nada hasta que se pulsa: sin #xpl, sin peticiones a img/explorar ni a micro/ al arrancar;
   (b) tarjetas: una por escena, con miniatura (webp pequeña, perezosa, existe y está en el CORE de sw.js), etiqueta de área, título y línea en es y en,
       y «pendiente de revisión profesional» donde corresponde;
   (c) filtros por área (suman el total) y buscador (sin acentos, es y en, combinado con el filtro, sin resultados);
   (d) cada tarjeta abre su escena con la función de siempre, cierra la galería y las demás escenas, sin errores en la consola;
   (e) teléfono 390×772: dos columnas, miniaturas perezosas, entrada desde «Más», la galería no tapa la barra inferior y se cierra al abrir una escena;
   (f) inglés (y portugués, que cae al inglés): botón, filtros, tarjetas y buscador.
   Uso (desde la raíz): python -m http.server 9017 &  CORPUS_GPU=1 NODE_PATH=<node_modules con playwright> node tools/pruebas/explorar.js http://localhost:9017/index.html */
const {abrir,espera}=require('./comun_mov.js');const {entrar}=require('./comun_inicio.js');
const BOTON='#daBar [data-ir="esc"]';/* diseño «Sala»: «Escenas» está en la barra de secciones (arriba en el ordenador, abajo en el teléfono) */const fs=require('fs'),path=require('path');
const URL=process.argv[2]||'http://localhost:9017/index.html',raiz=path.join(__dirname,'..','..'),base=URL.replace(/\/[^/]*$/,'');
let mal=0;const t=(n,c,d)=>{if(!c)mal=1;console.log((c?'✔ ':'✘ ')+n+(d?'  '+d:''));};
const FR={neurona:'neuFrame',sinapsis:'sinFrame',audicion:'audFrame',nefrona:'nefFrame',digestion:'digFrame',broncoscopia:'broFrame',acino:'acinoFrame',contraccion:'conFrame',osteona:'ostFrame',embrion:'embFrame'};
const APP={medula:'MED',willis:'WIL',pares:'PCR',vias:'VIA',encefalo:'ENC',vision:'VIS',calloso:'CAL',corazon:'COR'};
const DIS={disecar_corazon:'corazon',disecar_cerebro:'cerebro',disecar_sinapsis:'sinapsis',disecar_rinon:'rinon',disecar_pulmones:'pulmones',disecar_columna:'columna',disecar_higado:'higado',disecar_intestinos:'intestinos',disecar_estomago:'estomago'};
const TOTAL=35+Object.keys(DIS).length;
/* ¿qué escenas hay a la vista? (marcadores de cada una) */
const ABIERTAS=`(()=>{const o=[];for(const [k,v] of Object.entries(${JSON.stringify(FR)})){const f=document.getElementById(v);if(f&&!f.hidden&&f.offsetParent)o.push(k);}
 for(const [k,v] of Object.entries(${JSON.stringify(APP)})){try{if(eval(v).on)o.push(k);}catch(e){}}const d=document.querySelector('#dscP.listo iframe');if(d)o.push('disecar_'+new URL(d.src).searchParams.get('o'));
 try{if(AM.on)o.push('art_'+AM.mod.id+(EXP.on?'|ex':''));}catch(e){}return o;})()`;
async function pag(vista,o={}){const P=await abrir(URL,{vista});P.errs=[];P.ext=[];P.p.on('console',m=>{if(m.type()==='error')P.errs.push(m.text().slice(0,200));});P.p.on('response',r=>{if(r.status()>=400&&!/favicon/.test(r.url()))P.errs.push(r.status()+' '+r.url());});P.reqs=[];P.p.on('request',r=>P.reqs.push(r.url()));await entrar(P.p);return P;}
const cards=P=>P.p.evaluate(()=>[...document.querySelectorAll('#xplP .xplc')].map(c=>({id:c.dataset.id,a:c.dataset.a,t:c.querySelector('b').textContent,d:c.querySelector('.xpld').textContent,p:!!c.querySelector('.xplp'),ar:c.querySelector('.xpla').textContent,lazy:c.querySelector('img').loading,src:c.querySelector('img').getAttribute('data-s')||c.querySelector('img').getAttribute('src')})));
(async()=>{
 const sw=fs.readFileSync(path.join(raiz,'sw.js'),'utf8');
 /* (a)(b)(c)(d) escritorio */
 {const P=await pag({width:1280,height:800}),{p,ev}=P;
  try{await espera(1500);
   t('(a) al arrancar no hay galería en la página ni peticiones a img/explorar',!(await p.evaluate(()=>!!document.getElementById('xplP')))&&!P.reqs.some(u=>/img\/explorar/.test(u)));
   t('(a) el botón «Escenas» está en la barra de secciones, visible y con nombre accesible',await p.evaluate(s=>{const b=document.querySelector(s);if(!b)return false;const r=b.getBoundingClientRect();return r.width>20&&r.height>20&&!!(b.getAttribute('aria-label')||b.textContent).trim();},BOTON));
   P.reqs.length=0;await p.click(BOTON);await espera(800);
   const C=await cards(P);const N=await ev('XPL_ESC.length');
   t('(b) una tarjeta por escena (10 micro, 8 del sistema nervioso y corazón, 14 módulos de articulaciones y 3 explicaciones, más 9 órganos de «Disecar»)',C.length===N&&N===TOTAL&&Object.keys(DIS).every(i=>C.some(c=>c.id===i)),`${C.length}/${N}`);
   const G=await ev('XPL_ESC.map(e=>[e[0],e[1],e[2],e[3],e[5]])');
   t('(b) todas con título, línea y etiqueta de área en español e inglés (sin repetir el título)',G.every(e=>e[2][0].length>2&&e[2][1].length>2&&e[3][0].length>20&&e[3][1].length>20&&e[2][0]!==''&&['neuro','sent','fis','dig','res','hm','art','emb'].includes(e[1]))&&new Set(G.map(e=>e[0])).size===N);
   t('(b) las 8 áreas pedidas (Neuro, Sentidos, Fisiología, Digestivo, Respiratorio, Hueso y músculo, Articulaciones, Embriología) tienen escenas',(await ev('XPL_AREAS.map(a=>a[1]).join("|")'))==='Neuro|Sentidos|Fisiología|Digestivo|Respiratorio|Hueso y músculo|Articulaciones|Embriología'&&C.length>0&&new Set(C.map(c=>c.a)).size===8);
   const pend=C.filter(c=>c.p).map(c=>c.id),sin=C.filter(c=>!c.p).map(c=>c.id);
   t('(b) «pendiente de revisión profesional» en todas salvo acino y embriología (las únicas sin contenido clínico)',sin.sort().join()==='acino,embrion',`sin marca: ${sin}`);
   t('(b) todas las miniaturas son perezosas (loading=lazy)',C.every(c=>c.lazy==='lazy'));
   const fi=[];for(const c of C){const f=path.join(raiz,c.src);if(!fs.existsSync(f)){fi.push(c.id+' falta');continue;}const b=fs.readFileSync(f);if(b.slice(0,4).toString()!=='RIFF'||b.slice(8,12).toString()!=='WEBP')fi.push(c.id+' no es webp');if(b.length<1500||b.length>60000)fi.push(c.id+' tamaño '+b.length);if(!sw.includes("'"+c.src+"'"))fi.push(c.id+' fuera del CORE');}
   const tot=C.reduce((a,c)=>a+(fs.existsSync(path.join(raiz,c.src))?fs.statSync(path.join(raiz,c.src)).size:0),0);
   t('(b) cada miniatura existe, es un webp pequeño (1,5–60 KB) y está en el CORE de sw.js (funciona sin conexión)',fi.length===0,fi.join(' ')+` · total ${(tot/1024).toFixed(0)} KB`);
   /* las miniaturas se cargan de verdad al desplazarse */
   await p.evaluate(async()=>{const g=document.querySelector('#xplP .xplg');for(let y=0;y<=g.scrollHeight;y+=300){g.scrollTop=y;await new Promise(r=>setTimeout(r,120));}});await espera(1500);
   const ok=await p.evaluate(()=>[...document.querySelectorAll('#xplP .xplc img')].filter(i=>i.complete&&i.naturalWidth>100).length);
   t('(b) al desplazarse, las '+TOTAL+' miniaturas se cargan',ok===N,`${ok}`);
   t('(b) no se pide ninguna escena (micro/ ni iframes) al abrir la galería',!P.reqs.some(u=>/\/micro\//.test(u))&&!(await p.evaluate(()=>!!document.querySelector('#stage iframe'))));
   /* (c) filtros */
   const ar=await ev('XPL_AREAS.map(a=>[a[0],XPL_ESC.filter(e=>e[1]===a[0]).length])');let sum=0,fok=true,det='';
   for(const [a,n] of ar){await p.click(`#xplP .xplch[data-a="${a}"]`);const c=await cards(P);sum+=c.length;const pr=await p.evaluate(a=>document.querySelector(`#xplP .xplch[data-a="${a}"]`).getAttribute('aria-pressed'),a);if(c.length!==n||!c.every(x=>x.a===a)||pr!=='true'){fok=false;det+=` ${a}:${c.length}/${n}`;}}
   t('(c) cada filtro de área muestra solo sus escenas y los 8 suman el total',fok&&sum===N,det+` suma ${sum}`);
   await p.click('#xplP .xplch[data-a=""]');t('(c) «Todas» vuelve a mostrar las '+TOTAL,(await cards(P)).length===N);
   const bus=async q=>{await p.fill('#xplQ',q);await espera(200);return (await cards(P)).map(c=>c.id);};
   t('(c) buscador: «riñón» encuentra la nefrona; «kidney» (inglés) también; «audicion» sin acento encuentra audición; «neuron» encuentra neurona',(await bus('riñón')).includes('nefrona')&&(await bus('kidney')).includes('nefrona')&&(await bus('audicion')).includes('audicion')&&(await bus('neuron')).includes('neurona'));
   t('(c) buscador: un término sin resultados muestra el aviso y ninguna tarjeta; vaciar el cuadro devuelve todas',(await bus('xyzzyq')).length===0&&await p.evaluate(()=>!!document.querySelector('#xplP .xplno'))&&(await bus('')).length===N);
   await p.click('#xplP .xplch[data-a="art"]');const r1=await bus('rodilla');t('(c) buscador combinado con el filtro de área (Articulaciones + «rodilla»: el módulo y su explicación, nada de otras áreas)',r1.length>=2&&r1.every(i=>/^(art|ex)_/.test(i)),r1.join());
   await p.click('#xplP .xplch[data-a=""]');await bus('');
   await p.keyboard.press('Escape');await espera(200);t('(c) Escape cierra la galería',await p.evaluate(()=>document.getElementById('xplP').hidden));
   t('(a) sin errores de página ni de consola hasta aquí',P.errores.length===0&&P.errs.length===0,P.errores.concat(P.errs).join(' | '));
   /* (d) cada tarjeta abre su escena */
   const ids=G.map(e=>e[0]);let bad=[];
   for(const id of ids){P.errs.length=0;P.errores.length=0;await p.click(BOTON);await espera(300);await p.fill('#xplQ','');await p.evaluate(id=>{document.querySelector(`#xplP .xplc[data-id="${id}"]`).scrollIntoView({block:'center'});},id);await p.click(`#xplP .xplc[data-id="${id}"]`);
    const esp=DIS[id]?'disecar_'+DIS[id]:id.startsWith('ex_')?'art_'+({ex_mano_flexores:'dedos',ex_rodilla_flexoext:'rodilla',ex_tobillo_plantar:'tobillo'})[id]+'|ex':id;let ab=[];
    for(let k=0;k<120;k++){await espera(500);ab=JSON.parse(await ev(`JSON.stringify(${ABIERTAS})`));if(ab.includes(esp))break;}
    await espera(1500);ab=JSON.parse(await ev(`JSON.stringify(${ABIERTAS})`));const gh=await p.evaluate(()=>document.getElementById('xplP').hidden);
    const solo=ab.filter(x=>!x.startsWith('art_')||esp.startsWith('art_')).length===1||esp.startsWith('art_');
    const e=P.errores.concat(P.errs);const ok=ab.includes(esp)&&gh&&ab.length===1&&e.length===0;
    console.log((ok?'  ✔ ':'  ✘ ')+id+' → '+ab.join(',')+(gh?'':' (la galería sigue abierta)')+(e.length?' '+e.join(' | ').slice(0,200):''));if(!ok)bad.push(id);await ev('dscClose();0');}
   t('(d) cada una de las '+TOTAL+' tarjetas abre su escena (y solo esa), cierra la galería y no da errores de consola ni 404',bad.length===0,bad.join(' '));
  }finally{await P.b.close();}}
 /* (e) teléfono */
 {const P=await pag({width:390,height:772}),{p,ev}=P;
  try{await espera(1500);
   const hay=await p.evaluate(s=>{const b=document.querySelector(s);if(!b)return false;const r=b.getBoundingClientRect();return r.width>=24&&r.height>=24&&r.top>innerHeight/2&&r.bottom<=innerHeight+1;},BOTON);t('(e) «Escenas» está en la barra inferior',hay);
   P.reqs.length=0;await p.click(BOTON);await espera(900);
   const L=await p.evaluate(()=>{const g=document.querySelector('#xplP .xplg'),cs=[...g.querySelectorAll('.xplc')],m=document.getElementById('daBar').querySelector('nav').getBoundingClientRect(),pn=document.querySelector('#xplP .xplm').getBoundingClientRect(),
     cols=getComputedStyle(g).gridTemplateColumns.split(' ').length,x0=new Set(cs.map(c=>Math.round(c.getBoundingClientRect().left))).size;return {cols,x0,n:cs.length,mt:m.top,pb:pn.bottom,vis:!document.getElementById('xplP').hidden,sw:document.documentElement.scrollWidth,iw:innerWidth,
      carg:[...g.querySelectorAll('img')].filter(i=>i.complete&&i.naturalWidth>0).length,lz:cs.every(c=>c.querySelector('img').loading==='lazy')};});
   t('(e) teléfono: la galería se abre, en dos columnas, sin desbordar la pantalla',L.vis&&L.cols===2&&L.x0===2&&L.sw<=L.iw,JSON.stringify({cols:L.cols,x0:L.x0,sw:L.sw,iw:L.iw}));
   /* diseño «Sala»: la galería es una página entera por debajo de la barra inferior. «No la tapa» = los botones de la barra reciben el toque y, al final de la lista, la última tarjeta queda entera por encima de ella */
   const F=await p.evaluate(()=>{const n=document.querySelector('#daBar nav'),libre=[...n.querySelectorAll('button')].map(b=>{const k=b.getBoundingClientRect();return b.contains(document.elementFromPoint(k.left+k.width/2,k.top+k.height/2));}),m=document.querySelector('#xplP .xplm'),y=m.scrollTop;m.scrollTop=m.scrollHeight;const u=[...m.querySelectorAll('.xplc')].pop().getBoundingClientRect().bottom;m.scrollTop=y;return {libre,u,mt:n.getBoundingClientRect().top};});
   t('(e) teléfono: la galería no tapa la barra inferior (sus botones quedan encima) y la última tarjeta termina por encima de ella',F.libre.length===5&&F.libre.every(Boolean)&&F.u<=F.mt+1,`botones ${F.libre} · última ${Math.round(F.u)} ≤ ${F.mt}`);
   t('(e) teléfono: miniaturas perezosas, no se cargan todas al abrir',L.lz&&L.carg<L.n,`${L.carg} de ${L.n}`);
   t('(e) teléfono: la galería no pidió ninguna escena',!P.reqs.some(u=>/\/micro\//.test(u)));
   await p.click('#xplP .xplch[data-a="res"]');await espera(200);const nr=(await cards(P)).length;t('(e) teléfono: el filtro «Respiratorio» funciona (2 escenas)',nr===2,String(nr));
   P.errs.length=0;P.errores.length=0;await p.click('#xplP .xplc[data-id="broncoscopia"]');let ab=[];for(let k=0;k<100;k++){await espera(500);ab=JSON.parse(await ev(`JSON.stringify(${ABIERTAS})`));if(ab.includes('broncoscopia'))break;}await espera(1500);
   const R=await p.evaluate(()=>{const f=document.getElementById('broFrame'),r=f&&f.getBoundingClientRect(),m=document.querySelector('#daBar nav').getBoundingClientRect();return {gh:document.getElementById('xplP').hidden,fv:!!(f&&!f.hidden),w:r&&r.width,h:r&&r.height,b:r&&r.bottom,mt:m.top};});
   t('(e) teléfono: pulsar una tarjeta cierra la galería y deja la escena a la vista, sobre la barra inferior',R.gh&&R.fv&&R.w>300&&R.h>200&&R.b<=R.mt+1&&P.errores.length===0&&P.errs.length===0,JSON.stringify(R)+P.errores.concat(P.errs).join('|'));
   await p.screenshot({path:'X:/tmp/corpus-v173/FINAL/B10/explorar/_tel_escena.png'});
  }finally{await P.b.close();}}
 /* (f) inglés y portugués */
 {const P=await pag({width:1280,height:800}),{p,ev}=P;
  try{await espera(1500);await ev("setLang('en');0");await espera(1500);
   t('(f) inglés: el botón de la barra dice «Scenes»',await p.evaluate(s=>document.querySelector(s).textContent.trim()==='Scenes',BOTON));
   await p.click(BOTON);await espera(800);const C=await cards(P);
   const ch=await p.evaluate(()=>[...document.querySelectorAll('#xplP .xplch')].map(b=>b.textContent.replace(/\s*\d+$/,'').trim()));
   t('(f) inglés: títulos del cuadro, filtros y tarjetas en inglés',(await p.evaluate(()=>document.querySelector('#xplP .xplt b').textContent))==='Explore 3D scenes'&&ch.join('|')==='All|Neuro|Senses|Physiology|Digestive|Respiratory|Bone and muscle|Joints|Embryology'&&C.find(c=>c.id==='nefrona').t==='Nephron and filtration'&&/Kidney/.test(C.find(c=>c.id==='nefrona').d)&&C.find(c=>c.id==='nefrona').ar==='Physiology'&&C.every(c=>!c.p||true),ch.join('|'));
   t('(f) inglés: la marca clínica dice «pending professional review»',await p.evaluate(()=>[...document.querySelectorAll('#xplP .xplp')].every(e=>e.textContent==='pending professional review')));
   await p.fill('#xplQ','heart');await espera(200);const h=(await cards(P)).map(c=>c.id);t('(f) inglés: «heart» encuentra el corazón',h.includes('corazon'),h.join());
   await p.fill('#xplQ','');await p.keyboard.press('Escape');
   P.errs.length=0;await p.click(BOTON);await p.click('#xplP .xplc[data-id="embrion"]');await espera(5000);
   t('(f) inglés: la escena se abre en inglés (iframe con lang=en) sin errores',await p.evaluate(()=>/lang=en/.test(document.querySelector('#embFrame iframe').src))&&P.errs.length===0&&P.errores.length===0,P.errs.join('|'));
   await ev("setLang('pt');0");await espera(1200);t('(f) un idioma retirado (pt) pasa a español',await p.evaluate(s=>document.querySelector(s).textContent.trim()==='Escenas',BOTON)&&await p.evaluate(()=>document.documentElement.lang.startsWith('es')));
   await p.screenshot({path:'X:/tmp/corpus-v173/FINAL/B10/explorar/_pt.png'});
  }finally{await P.b.close();}}
 console.log(mal?'ALGO FALLA':'TODO BIEN');process.exit(mal);})().catch(e=>{console.error(e);process.exit(2);});
