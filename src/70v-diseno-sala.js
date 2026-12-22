/* ◆ diseño «Sala» (propuesta A, oscuro como un tráiler): armazón nuevo de toda la app */
/* ───── Se activa con ?diseno=a o en Ajustes (store 'diseno' = 'a'); sin eso no hace nada y la app queda como siempre. ─────
   No duplica funciones: las tarjetas que ya existen (con sus identificadores y sus eventos) pasan a ser «herramientas», cada una en su
   propio apartado del único panel. ir(sección, herramienta) es la única puerta: lo que antes hacía showTab() o scrollIntoView() acaba aquí.
   Estilos en 03b-estilos-diseno-sala.html (todo cuelga de html.da). Inventario y decisiones: X:\tmp\corpus-v173\DISENO_A\ESTADO.md */
const DA={on:document.documentElement.classList.contains('da'),st:'',h:'',prev:null,arr:true,off:[0,0],esc:false};
/* Ajustes, en los dos aspectos: elegir el aspecto (recarga la página) */
{const pop=$('#setPop'),fila=pop&&$('#langSeg').closest('.poprow');if(fila){const d=document.createElement('div');d.className='poprow';d.id='disenoFila';
  const pinta=()=>{d.innerHTML=`<span>${TL('Aspecto','Look')}</span><div class="seg" role="group" aria-label="${TL('Aspecto','Look')}"><button data-dis="" aria-pressed="${!DA.on}">${TL('Actual','Current')}</button><button data-dis="a" aria-pressed="${DA.on}">${TL('Sala (en prueba)','Screening room (trial)')}</button></div>`;
    d.querySelectorAll('button').forEach(b=>b.onclick=()=>{if((b.dataset.dis==='a')===DA.on)return;store.set('diseno',b.dataset.dis);const u=new URL(location.href);u.searchParams.delete('diseno');u.hash='';location.href=u.href;});};
  pinta();fila.after(d);const _rf=window.retitleFolds;window.retitleFolds=function(){if(_rf)_rf.apply(this,arguments);pinta();};}}
if(DA.on)(()=>{
const B=document.body,html=document.documentElement,calma=matchMedia('(prefers-reduced-motion: reduce)');
const el=(h)=>{const t=document.createElement('template');t.innerHTML=h.trim();return t.content.firstChild;};
const sv=d=>`<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
const IC={lupa:sv('<circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5 21 21"/>'),x:sv('<path d="M5 5l14 14M19 5 5 19"/>'),atr:sv('<path d="M15 5l-7 7 7 7"/>'),vista:sv('<circle cx="12" cy="12" r="3.2"/><path d="M2.5 12C5 7.5 8.3 5.5 12 5.5s7 2 9.5 6.500c-2.5 4.5-5.8 6.5-9.5 6.500S5 16.5 2.5 12z"/>'),aju:sv('<path d="M4 8h16M4 16h16"/><circle cx="9" cy="8" r="2.4"/><circle cx="15" cy="16" r="2.4"/>'),
 exp:sv('<circle cx="12" cy="4.6" r="2.2"/><path d="M12 7v8M7 9.500h10M9 21l3-6 3 6"/>'),mov:sv('<circle cx="14.5" cy="4.5" r="2"/><path d="M8 21l3-6 3.5 2 .5 4M11 15l1-5.5 4 3 3-1M12 9.5 8 11.500l-2 3"/>'),est:sv('<path d="M4 5.500C7 4.5 10 5 12 7c2-2 5-2.5 8-1.500V18c-3-1-6-.5-8 1.5-2-2-5-2.5-8-1.500zM12 7v12.5"/>'),esc:sv('<path d="M12 3l8 4.500v9L12 21l-8-4.500v-9zM4 7.500l8 4.5 8-4.500M12 12v9"/>'),tra:sv('<rect x="3" y="5" width="18" height="14"/><path d="M10 9v6l5-3z"/>')};
/* ── aspecto fijo: oscuro ── */
{const f=()=>{if(html.dataset.theme!=='dark')html.dataset.theme='dark';};f();new MutationObserver(f).observe(html,{attributes:true,attributeFilter:['data-theme']});const m=document.querySelector('meta[name="theme-color"]');if(m)m.setAttribute('content','#0a0d10');}
/* ── capas de la piel al hueso: las de la app, con los órganos en su sitio ── */
DIS.splice(6,0,{n:'Órganos',s:'Órg.',t:'Sin la caja torácica: pulmones, corazón, hígado, tubo digestivo y riñones en su sitio.',on:{oseo:1,respiratorio:1,digestivo:1,urinario:1,endocrino:1,arterial:1,venoso:1},flt:{oseo:/^(?!.*(\brib\b|\bribs\b|sternum|manubrium|xiphoid|costal|clavicle|scapula)).*$/i,digestivo:/^(?!.*(omentum|mesentery|mesocolon)).*$/i},dep:[]});
const CORTO=[['Piel','Skin'],['Fascias','Fascia'],['Músculo superficial','Superficial muscle'],['Músculo intermedio','Middle muscle'],['Músculo profundo','Deep muscle'],['Vasos y nervios','Vessels and nerves'],['Órganos','Organs'],['Ligamentos','Ligaments'],['Hueso','Bone']];
const CORTO_VH=[['Piel','Skin'],['Mama','Breast'],['Vísceras','Viscera'],['Pelvis','Pelvis'],['Esqueleto y nervios','Skeleton and nerves']];
const etapaDe=c=>{const k=BS(c.sys);if(k==='muscular')return {s:2,i:3,p:4}[EX.dep[c.id]]||2;return {piel:0,fascia:1,oseo:8,articular:7,bolsas:7,arterial:5,venoso:5,nervioso_periferico:5,insercion:8}[k]??6;};
/* ── inventario: sección → grupos → herramientas [id, pestaña de la app, título, descripción, nodos] ── */
const Q=s=>$(s),carta=s=>{const e=$(s);return e&&e.closest('.card');};
const SEC={
 exp:{t:['Explorar','Explore'],g:[[null,[
  ['sis','sistemas',['Sistemas','Systems'],['Enciende, apaga o aclara cada sistema del cuerpo.','Turn each body system on, off or lighter.'],()=>[Q('#tab-sistemas .presets'),Q('#sysList'),...document.querySelectorAll('#tab-sistemas > .femonly,#tab-sistemas > .wonly')]],
  ['solo','sistemas',['Ver solo un órgano','Show a single organ'],['Un órgano o un sistema sin nada alrededor.','One organ or system with nothing around it.'],()=>[Q('#soloPop')]],
  ['cor','planos',['Planos y cortes','Planes and sections'],['Corta el cuerpo y mira los ejes del movimiento.','Cut the body and see the axes of movement.'],()=>[...Q('#tab-planos').children]],
  ['vis','sistemas',['Vistas guardadas','Saved views'],['Guarda la cámara y las capas para volver a ellas.','Save the camera and layers to come back later.'],()=>[carta('#viewSave')]],
  ['hr','sistemas',['Alta resolución','High resolution'],['Las mallas originales, para mirar de cerca.','The original meshes, for close study.'],()=>[Q('#hrCard')]],
  ['glb','sistemas',['Importar un modelo','Import a model'],['Añade tus propias mallas (.glb).','Add your own meshes (.glb).'],()=>[carta('#glbIn')]]]]]},
 mov:{t:['Movimiento','Movement'],g:[[null,[
  ['rom','mov',['Rango articular','Range of motion'],['Mueve cada articulación, mide con el goniómetro y mira qué músculos trabajan.','Move each joint, measure it and see which muscles work.'],()=>[Q('#tab-mov > .femonly'),Q('#romBox')]],
  ['art','mov',['Articulaciones por dentro','Inside the joints'],['Huesos, ligamentos, músculos y cortes de 14 articulaciones.','Bones, ligaments, muscles and sections of 14 joints.'],()=>[Q('#artCard')]],
  ['mar','mov',['Ciclo de la marcha','Gait cycle'],['Normal y patológica, fase a fase.','Normal and pathological, phase by phase.'],()=>[Q('#gaitCard')]],
  ['sen','mov',['Sentadilla','Squat'],['Técnica, músculos que trabajan y errores.','Technique, working muscles and mistakes.'],()=>[Q('#sqCard')]],
  ['pru','mov',['Pruebas clínicas y ejercicios','Clinical tests and exercises'],['Maniobras, movimientos funcionales y ergonomía animados.','Animated manoeuvres, functional movements and ergonomics.'],()=>[Q('#ctCard')]],
  ['ter','mov',['Ejercicio terapéutico','Therapeutic exercise'],['Fases y objetivos según la patología.','Phases and goals by condition.'],()=>[Q('#protCard')]],
  ['lat','mov',['Latido y respiración','Heartbeat and breathing'],['El corazón y el tórax en movimiento.','The heart and the thorax in motion.'],()=>[Q('#animCard')]],
  ['mob','mov',['Perfil de movilidad','Mobility profile'],['Compara las mediciones de una persona con lo normal.','Compare a person’s measurements with normal values.'],()=>[Q('#mobCard')]]]]]},
 est:{t:['Estudiar','Study'],g:[[['Aprender','Learn'],[
  ['lec','lec',['Lecciones','Lessons'],['Paso a paso sobre el modelo, con preguntas al final.','Step by step on the model, with questions at the end.'],()=>[Q('#tab-lec > .femonly'),Q('#lecBox')]],
  ['rec','lec',['Recorridos narrados','Narrated tours'],['El cuerpo en funcionamiento, contado en voz alta.','The body at work, told out loud.'],()=>[Q('#tab-lec .phyhost')]],
  ['rut','lec',['Ruta de estudio','Study route'],['Los recorridos en orden, de lo básico a lo clínico.','The tours in order, from basic to clinical.'],()=>[Q('#routeCard')]],
  ['glo','glo',['Glosario','Glossary'],['Términos con su origen y ejemplos en el modelo.','Terms with their origin and examples on the model.'],()=>[...Q('#tab-glo').children]],
  ['cte','lec',['Constantes y valores normales','Vital signs and normal values'],['Con su fuente y la curva de la hemoglobina.','With sources and the haemoglobin curve.'],()=>[Q('#cteBox')]],
  ['var','lec',['Variantes anatómicas','Anatomical variants'],['Lo que cambia de una persona a otra.','What differs from person to person.'],()=>[Q('#varBox')]]]],
 [['Practicar','Practise'],[
  ['ide','lec',['Encontrar estructuras','Find structures'],['Te decimos un nombre y lo tocas en el modelo.','We give you a name, you tap it on the model.'],()=>[carta('#quizStart')]],
  ['kin','lec',['Kinesiología y biomecánica','Kinesiology and biomechanics'],['Preguntas con respuesta: tarjetas, lista o examen.','Questions with answers: cards, list or exam.'],()=>[Q('#bioCard')]],
  ['srs','lec',['Repaso espaciado','Spaced review'],['Tarjetas que vuelven justo antes de olvidarlas.','Cards that return just before you forget them.'],()=>[Q('#srsCard')]],
  ['exa','lec',['Examen','Exam'],['Cronometrado y sin ayudas.','Timed and without help.'],()=>[Q('#examCard')]]]],
 [['Clínica','Clinical'],[
  ['cas','lec',['Casos clínicos','Clinical cases'],['Historias breves con la estructura resaltada.','Short histories with the structure highlighted.'],()=>[Q('#caseBox')]],
  ['raz','lec',['Razonamiento clínico','Clinical reasoning'],['Elige la prueba, decide el diagnóstico y el plan.','Choose the test, decide the diagnosis and plan.'],()=>[Q('#rcCard')]],
  ['eco','lec',['ECOE','OSCE'],['Un circuito de estaciones cronometradas.','A circuit of timed stations.'],()=>[Q('#ecoeCard')]],
  ['asi','lec',['Exploración neurológica (ASIA)','Neurological examination (ASIA)'],['Dermatomas, músculos clave y reflejos.','Dermatomes, key muscles and reflexes.'],()=>[Q('#asiaBox')]]]],
 [['Tu avance','Your progress'],[
  ['pro','lec',['Mi progreso','My progress'],['Racha, objetivo de la semana y lo que llevas hecho.','Streak, weekly goal and what you have done.'],()=>[Q('#progBox')]],
  ['rev','lec',['Revisión experta','Expert review'],['Piezas reconstruidas que esperan tu corrección.','Rebuilt pieces waiting for your correction.'],()=>[Q('#revCard')]]]]]},
 aju:{t:['Ajustes','Settings'],g:[]},fic:{t:['Ficha','Card'],g:[]},ini:{t:['Inicio','Home'],g:[]},esc:{t:['Escenas','Scenes'],g:[]},tra:{t:['Tráileres','Trailers'],g:[]}};
const HE={};/* id → [sección, herramienta] */
/* ── montaje: cada herramienta, en su apartado del panel ── */
const panel=$('#panel'),pb=panel.querySelector('.pbody'),ptop=panel.querySelector('.ptop');
const cab=el(`<div id="daCab"><button class="da-atr" type="button">${IC.atr}<span></span></button><h2 tabindex="-1"></h2><button class="da-x" type="button">${IC.x}</button></div>`);
const indice=el('<div class="da-h" id="daInd"></div>');
for(const s in SEC)for(const [,L] of SEC[s].g)for(const t of L){HE[t[0]]=[s,t];const c=el(`<section class="da-h" data-h="${t[0]}" hidden></section>`);let N=[];try{N=t[4]();}catch(e){console.warn('sala',t[0],e);}for(const n of N)if(n)c.appendChild(n);pb.appendChild(c);}
{const c=el('<section class="da-h" data-h="aju" hidden></section>'),p=$('#setPop'),off=()=>{const o=document.querySelector('.offcard');if(o&&!c.contains(o))c.appendChild(o);};
 c.append(p);const ay=el('<div class="da-ayuda"></div>');c.append(ay);c.pinta=()=>{ay.innerHTML=`<h3>${TL('Cómo se maneja','How to use it')}</h3><p>${TL('Arrastra para girar. Pellizca o usa la rueda para acercar. Con dos dedos o el botón derecho, desplaza. Toca una estructura para ver su ficha.','Drag to turn. Pinch or use the wheel to zoom. Two fingers or the right button to pan. Tap a structure to see its card.')}</p><p><a href="presentacion.html" target="_blank" rel="noopener">${TL('Qué es Corpus y cómo compartirlo','What Corpus is and how to share it')}</a></p>`;};
 pb.appendChild(c);SEC.aju.nodo=c;setTimeout(off,0);setTimeout(off,3000);}
pb.prepend(indice);ptop.prepend(cab);
{const f=el('<section class="da-h" data-h="fic" hidden></section>');f.append($('#infoBox'));pb.appendChild(f);}
$('#cteBox').open=true;
/* ── armazón: barra, inicio, capas, vista y buscador ── */
const NAV=['exp','mov','est','esc','tra'];
const barra=el('<div id="daBar"></div>'),ini=el('<section id="daIni"></section>'),capas=el('<section id="daCapas"><div class="da-rail"><input type="range" min="0" step="1"><ol></ol></div></section>'),tira=el('<div id="daTira"></div>'),vis=el('<div id="daVis" role="group" hidden></div>'),bus=el('<div id="daBus" role="dialog" aria-modal="true" hidden><div></div></div>'),chip=el('<div id="daChip" hidden><b></b><button type="button"></button></div>');
/* avisos y botones sueltos: una sola pila centrada en la zona libre, así no se pisan entre ellos */
const avi=el('<div id="daAv"></div>'),prep=el('<div id="daPrep" role="status" hidden></div>');avi.append(...['#unhide','#soloChip','#conChip','#animChip','#toast','#loader'].map(q=>$(q)).filter(Boolean),chip,prep);
const FIJOS=['#unhide','#soloChip','#conChip','#animChip','#daChip'].map(q=>avi.querySelector(q));
B.append(barra,ini,capas,tira,vis,bus,avi);
{const c=bus.firstChild,s=document.querySelector('.search');s.prepend(el(IC.lupa));s.append(el(`<button type="button" class="da-x">${IC.x}</button>`));c.append(s,el('<div class="da-sug"></div>'));}
function textos(){const n=k=>TL(...SEC[k].t);
 barra.innerHTML=`<button class="da-marca" data-ir="ini" type="button">Corpus Atlas</button><nav aria-label="${TL('Secciones','Sections')}">${NAV.map(k=>`<button type="button" data-ir="${k}">${IC[k]}<span>${esc(k==='mov'&&isPhone()?TL('Mover','Move'):n(k))}</span></button>`).join('')}</nav><div class="da-acc"><button type="button" data-ac="bus" aria-label="${TL('Buscar','Search')}">${IC.lupa}<span>${TL('Buscar','Search')}</span></button><button type="button" data-ac="vis" aria-expanded="false" aria-label="${TL('Vista y cuerpo','View and body')}">${IC.vista}<span>${TL('Vista','View')}</span></button><button type="button" data-ir="aju" aria-label="${n('aju')}">${IC.aju}<span>${n('aju')}</span></button></div>`;
 ini.innerHTML=`<h1>${TL('El cuerpo humano, capa a capa.','The human body, layer by layer.')}</h1><div><button type="button" class="btn pri" data-ir="exp">${TL('Explorar el cuerpo','Explore the body')}</button><button type="button" class="btn" data-ir="tra">${TL('Ver un tráiler','Watch a trailer')}</button></div>`;
 tira.innerHTML=[['sis',TL('Sistemas','Systems')],['solo',TL('Ver solo','Isolate')],['cor',TL('Cortes','Sections')],['',TL('Más','More')]].map(x=>`<button type="button" data-he="${x[0]}">${x[1]}</button>`).join('');
 bus.setAttribute('aria-label',TL('Buscar','Search'));const bx=bus.querySelector('.da-x');bx.setAttribute('aria-label',TL('Cerrar','Close'));$('#q').placeholder=TL('Bíceps, fémur, nervio mediano…','Biceps, femur, median nerve…');
 cab.querySelector('.da-x').setAttribute('aria-label',TL('Cerrar el panel','Close the panel'));SEC.aju.nodo.pinta();
 capas.querySelector('input').setAttribute('aria-label',TL('Profundidad: de la piel al hueso','Depth: from skin to bone'));rail();marca();if(DA.st)titulo();if(!DA.h)pintaIndice();}
/* capas */
const etapas=()=>BODY==='vh'?CORTO_VH:CORTO;
function rail(){const L=etapas(),i=disStage,r=capas.querySelector('input'),ol=capas.querySelector('ol');r.max=L.length-1;r.value=Math.max(0,i);r.setAttribute('aria-valuetext',i<0?TL('Capas elegidas a mano','Layers chosen by hand'):TL(...L[i]));
 ol.innerHTML=L.map((c,k)=>`<li${k===i?' data-on':''}>${esc(TL(...c))}</li>`).join('');capas.firstChild.style.setProperty('--k',Math.max(0,i)/(L.length-1));capas.classList.toggle('libre',i<0);}
capas.querySelector('input').addEventListener('input',e=>{const v=+e.target.value;if(v===disStage)return;if(selected)cierraFicha(true);setDissection(v);});
{const r0=renderDis;renderDis=function(){r0.apply(this,arguments);rail();};const s0=setOn;setOn=function(){disStage=-1;const r=s0.apply(this,arguments);rail();return r;};
 document.addEventListener('click',e=>{if(e.target.closest('[data-preset],[data-solo]')){disStage=-1;rail();}},true);}
/* vista */
const VOPS=()=>[['v:ant',TL('De frente','Front')],['v:post',TL('De espalda','Back')],['v:latd',TL('Lado derecho','Right side')],['v:lati',TL('Lado izquierdo','Left side')],['v:sup',TL('Desde arriba','From above')],['v:inf',TL('Desde abajo','From below')],['f:todo',TL('Cuerpo entero','Whole body')],0,
 ['#b-m',TL('Hombre','Man'),1],['#b-f',TL('Mujer','Woman'),1],0,
 ['#xrayBtn',TL('Rayos X','X-ray'),1],['f:expl',TL('Nombres al deslizar el dedo','Names while sliding'),EXPL],['#pinModeBtn',TL('Etiquetar al tocar','Label on tap'),1],['#pinClearBtn',TL('Quitar etiquetas','Remove labels')],['#studioBtn',TL('Tejidos realzados','Enhanced tissues'),1],0,
 ['#shareBtn',TL('Copiar enlace a esta vista','Copy link to this view')],['#pngBtn',TL('Guardar imagen','Save image')],['#teachBtn',TL('Modo clase (proyector)','Class mode (projector)'),1],['#fsBtn',TL('Pantalla completa','Full screen'),1]];
function pintaVis(){vis.innerHTML='<div>'+VOPS().map((v,i)=>{if(!v)return '</div><div>';const b=v[0][0]==='#'?$(v[0]):null;if(v[0][0]==='#'&&!b)return '';const p=v[2]===undefined?null:v[2]===1?b.getAttribute('aria-pressed')==='true':!!v[2];return `<button type="button" data-vi="${i}"${p===null?'':` aria-pressed="${p}"`}>${esc(v[1])}</button>`;}).join('')+'</div>';}
/* en la mujer, las mamas acompañan también al músculo superficial, como en el aspecto actual */
{const s0=setDissection;setDissection=function(i){s0.apply(this,arguments);if(BODY==='f'&&disStage===2&&SYS.mama){SYS.mama.on=true;SYS.mama.op=1;if(SYS.mama.state!=='loaded')loadSys('mama');applySystems();renderSysList();}};}
/* al cambiar de cuerpo se conserva la capa que se estaba viendo */
function cambiaCuerpo(k){const d=DA.st==='ini'?2:disStage;$(k).click();setTimeout(()=>{if(d>=0&&(DA.st==='ini'||DA.st==='exp'))setDissection(Math.min(d,etapas().length-1));cuerpo();},60);}
function abreVis(o){if(o)pintaVis();vis.hidden=!o;const b=barra.querySelector('[data-ac=vis]');if(b)b.setAttribute('aria-expanded',!!o);}
vis.addEventListener('click',e=>{const b=e.target.closest('[data-vi]');if(!b)return;const [k]=VOPS()[+b.dataset.vi],dos=b.hasAttribute('aria-pressed');
 if(k==='f:todo'){if(SOLO||SOLO_SAVE)soloExit();if(selected)cierraFicha();cuerpo(true);}else if(k==='f:expl'){EXPL=!EXPL;store.set('expl',EXPL);}else if(k[0]==='v'){setView(k.slice(2));if(DA.st==='ini')ir('exp');}else if(k==='#b-m'||k==='#b-f')cambiaCuerpo(k);else $(k).click();
 if(dos)pintaVis();else abreVis(false);});
/* buscador: el de la app, con sugerencias al abrirlo */
let foco0=null;
function abreBus(){if(!bus.hidden)return;foco0=document.activeElement;abreVis(false);bus.hidden=false;const i=$('#q');i.value='';$('#results').hidden=true;
 const s=bus.querySelector('.da-sug'),V=[];for(const n of [TL('bíceps braquial','biceps brachii'),TL('fémur','femur'),TL('nervio mediano','median nerve'),TL('diafragma','diaphragm'),TL('menisco','meniscus')])V.push(`<button type="button" data-sug="${n}">${may(n)}</button>`);s.innerHTML=`<p>${TL('Por ejemplo','For example')}</p>`+V.join('');i.focus({preventScroll:true});}
function cierraBus(v){if(bus.hidden)return;bus.hidden=true;$('#q').blur();if(v&&foco0&&foco0.focus)foco0.focus({preventScroll:true});}
const may=s=>s?s[0].toUpperCase()+s.slice(1):s;
bus.addEventListener('click',e=>{const s=e.target.closest('[data-sug]');if(s){const i=$('#q');i.value=s.dataset.sug;i.dispatchEvent(new Event('input'));i.focus();return;}if(e.target===bus||e.target.closest('.da-x')||e.target.closest('#results button'))cierraBus(e.target===bus);});
$('#q').addEventListener('keydown',e=>{if(e.key==='Enter'){const b=$('#results button');if(b&&!$('#results').hidden)b.click();}if(e.key==='ArrowDown'){const b=$('#results button');if(b){b.focus();e.preventDefault();}}});
$('#results').addEventListener('keydown',e=>{const b=e.target.closest('button'),n=b&&(e.key==='ArrowDown'?b.nextElementSibling:e.key==='ArrowUp'?b.previousElementSibling||$('#q'):null);if(n){n.focus();e.preventDefault();}});
/* ── una sola puerta ── */
const T0=showTab;
const escena3D=()=>MED.on||WIL.on||PCR.on||VIA.on||ENC.on||VIS.on||CAL.on||COR.on||EXP.on;
const fuera=()=>{try{return !!escena3D();}catch(e){return false;}};
const enPanel=()=>!!DA.h||DA.st==='mov'||DA.st==='est'||(DA.st==='exp'&&DA.ind);
function titulo(){const s=SEC[DA.st],t=DA.h&&HE[DA.h],b=cab.querySelector('.da-atr'),h=cab.querySelector('h2');h.textContent=DA.st==='fic'?'':t?TL(...t[1][2]):TL(...s.t);
 const p=DA.st==='fic'?DA.prev&&DA.prev.st!=='exp'&&DA.prev.st!=='ini'?DA.prev:null:t?{st:DA.st}:null;b.hidden=!p;if(p){const n=p.h&&HE[p.h]?TL(...HE[p.h][1][2]):TL(...SEC[p.st].t);b.querySelector('span').textContent=n;b.setAttribute('aria-label',TL('Volver a ','Back to ')+n);}}
function marca(){const k=DA.st==='fic'?(DA.prev&&DA.prev.st!=='ini'?DA.prev.st:'exp'):DA.st;barra.querySelectorAll('[data-ir]').forEach(b=>{if(b.dataset.ir===k&&k!=='ini')b.setAttribute('aria-current','page');else b.removeAttribute('aria-current');});}
function pintaIndice(){const s=SEC[DA.st];if(!s||!s.g.length)return;indice.innerHTML=s.g.map(([g,L])=>`${g?`<h3>${esc(TL(...g))}</h3>`:''}<ul>${L.map(t=>`<li><button type="button" data-he="${t[0]}"><b>${esc(TL(...t[2]))}</b><small>${esc(TL(...t[3]))}</small></button></li>`).join('')}</ul>`).join('');}
/* vasos y nervios, apagados mientras se trabaja el movimiento (sus ramas finas no siguen bien al músculo) y como estaban al salir */
function vasos(off){if(off&&!DA.vn){DA.vn=VN.filter(k=>SYS[k].on&&sexOk(k));if(DA.vn.length){DA.vn.forEach(k=>SYS[k].on=false);applySystems();renderSysList();}}else if(!off&&DA.vn){const L=DA.vn;DA.vn=null;if(L.length){L.forEach(k=>{SYS[k].on=true;if(SYS[k].state!=='loaded')loadSys(k);});applySystems();renderSysList();}}}
function ir(st,h,o){o=o||{};h=h||'';const mismo=DA.st===st&&DA.h===h;cierraBus();abreVis(false);
 /* lo que estaba en marcha en una herramienta se apaga al irse a otra (no al abrir una ficha ni los ajustes) */
 if(!mismo&&!o.deja&&st!=='fic'&&st!=='aju'){if(lesson&&h!=='lec')exitLesson();if(ANIM.mode&&h!=='lat')stopAnim();if(gait.on&&h!=='mar')setGait(false);if(SQ.on&&h!=='sen')setSq(false);if(CT.on&&h!=='pru'&&h!=='ter')ctStop();}
 if(!o.deja){if(PHY.on)phyStop();if(fuera()||microAbierta().length)xplCloseAll();else if(AM.on&&h!=='art')amStop();}
 let gira=DA.st==='fic'&&st!=='fic';if(gira){DA.int=1;try{select(null);}finally{DA.int=0;}}
 if(st==='fic'){if(DA.st!=='fic')DA.prev={st:DA.st,h:DA.h,ind:DA.ind};h='fic';}else if(st!=='aju')DA.prev=null;if(st==='aju')h='aju';
 DA.st=st;DA.h=h;DA.ind=!!o.ind;if(st!=='aju'){const q=st==='fic'?DA.prev||{}:{st,h};vasos(q.st==='mov'&&/^(rom|mar|sen|pru|ter|mob)$/.test(q.h));}
 const tab=st==='fic'?'estr':HE[h]?HE[h][1][1]:{est:'lec'}[st]||'sistemas';if(currentTab!==tab)T0(tab);
 if(st==='esc'){xplOpen();document.activeElement&&document.activeElement.blur();}else if(XPL.on)xplClose();if(st==='tra')trlOpen();else if(TRL.el)trlClose();
 pinta();if(isPhone()&&enPanel())setSheet(o.sheet||(st==='fic'?'half':h&&(st==='mov'||st==='exp')?'half':'full'));else setSheet('peek');
 titulo();marca();if(!h)pintaIndice();if(h==='solo'){soloRender();$('#soloPop').hidden=false;}if(!mismo)pb.scrollTop=0;
 atenua();if(st==='ini'||(!o.quieto&&!mismo&&st!=='fic'&&!selected&&!SOLO&&!PHY.on&&!AM.on&&!isoSet))cuerpo(gira);
 if(!mismo&&!o.sinFoco&&enPanel()&&st!=='fic')cab.querySelector('h2').focus({preventScroll:true});}
function pinta(){B.dataset.da=DA.st;B.dataset.dah=DA.h;B.classList.toggle('da-pan',enPanel());for(const c of pb.querySelectorAll(':scope > .da-h'))c.hidden=c===indice?!!DA.h||!enPanel():c.dataset.h!==DA.h;DRAW.force=true;DA.lt=0;}
const atras=()=>{if(DA.st==='fic'){const p=DA.prev;if(p&&p.st!=='exp'&&p.st!=='ini')ir(p.st,p.h,{ind:p.ind,quieto:1});else cierraFicha();}else if(DA.h&&HE[DA.h])ir(DA.st,'',{ind:1,quieto:1});else ir('exp','',{quieto:1});};
function cierraFicha(quieto){const h=isoSet;isoSet=null;isoOnly=false;ir('exp','',{quieto:1});if(h)applySystems();if(!quieto)cuerpo(true);}
document.addEventListener('click',e=>{const b=e.target.closest('[data-ir],[data-he],[data-ac],.da-atr,#daCab .da-x');if(!b)return;
 if(b.dataset.ir){const k=b.dataset.ir;ir(k,'');}else if(b.dataset.he!==undefined){const t=HE[b.dataset.he];t?ir(t[0],b.dataset.he):ir('exp','',{ind:1,quieto:1});}
 else if(b.dataset.ac==='bus')abreBus();else if(b.dataset.ac==='vis')abreVis(vis.hidden);else if(b.classList.contains('da-atr'))atras();else if(DA.st==='fic'&&!(DA.prev&&DA.prev.st!=='exp'))cierraFicha();else ir('exp','');});
document.addEventListener('pointerdown',e=>{if(!vis.hidden&&!e.target.closest('#daVis,[data-ac=vis]'))abreVis(false);});
document.addEventListener('keydown',e=>{const enTexto=/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)&&e.target.type!=='range';
 if(e.key==='/'&&!enTexto){e.preventDefault();e.stopPropagation();abreBus();return;}
 if(e.key!=='Escape')return;if(!bus.hidden){e.stopPropagation();cierraBus(true);return;}if(!vis.hidden){abreVis(false);return;}
 if(PHY.on||fuera()||microAbierta().length||AM.tr||TRL.el||lesson||quiz.on||exam.on)return;if(XPL.on){e.stopPropagation();ir('exp','');return;}if(DA.st==='fic'||DA.h||enPanel()){e.stopPropagation();atras();}},true);
/* lo que el resto del programa pide con showTab() y scrollIntoView() pasa por ir() */
showTab=function(t){if(DA.arr||DA.int)return T0.apply(this,arguments);
 if(t==='estr'){if(selected)ir('fic','',{deja:1});return;}if(t==='glo')return ir('est','glo',{deja:1,sinFoco:1});if(t==='planos')return ir('exp','cor',{deja:1});if(t==='sistemas')return ir('exp','',{deja:1});
 if(t==='mov')return DA.st==='mov'&&DA.h?T0(t):ir('mov','rom',{deja:1});if(DA.st==='est')return T0(t);return ir('est','',{deja:1});};
{const s0=Element.prototype.scrollIntoView;Element.prototype.scrollIntoView=function(o){const c=this.closest&&this.closest('.da-h[data-h]');if(c&&!DA.arr&&c.dataset.h!==DA.h&&HE[c.dataset.h])ir(HE[c.dataset.h][0],c.dataset.h,{deja:1});
  if(c&&(this.parentElement===c||this.parentElement.parentElement===c)){pb.scrollTop=0;return;}return s0.call(this,typeof o==='object'&&calma.matches?{...o,behavior:'auto'}:o);};}
window.openKin=()=>{T0('lec');ir('est','kin',{deja:1});};
{const a0=amStart;amStart=async function(){if(DA.st!=='mov'||DA.h!=='art')ir('mov','art',{deja:1,quieto:1});return a0.apply(this,arguments);};
 const p0=phyStart;phyStart=async function(){if(DA.st!=='est')ir('est','rec',{deja:1,quieto:1});B.classList.add('da-pan');return p0.apply(this,arguments);};}
/* las escenas al microscopio son páginas propias (micro/*.html): se les pone la misma ropa al cargar, sin tocar sus archivos */
const MICSS=`:root{color-scheme:dark}html,body{background:#0a0d10;color:#f1efe9;font:14.5px/1.5 'Public Sans',system-ui,sans-serif}#stage,body.embed{background:radial-gradient(60% 75% at 50% 45%,#2b353d 0%,#161c21 50%,#0a0d10 100%)!important}
#top button,#top select{background:#262b2f!important}#top button.on{background:#ff8d5c!important}
button,select{font-family:inherit!important;color:#f1efe9!important;background:rgba(241,239,233,.1)!important;border:0!important;border-radius:4px!important;min-height:36px!important;padding:6px 12px!important;font-weight:500!important}select option{background:#14181c}button:hover{background:rgba(241,239,233,.18)!important}button.on,#ui button.on,button[aria-pressed=true]{background:#ff8d5c!important;color:#1c0d05!important}button:disabled{opacity:.45}:focus-visible{outline:2px solid #ffb48a!important;outline-offset:1px!important}
#ttl{font:600 18px 'Public Sans',sans-serif!important;color:#f1efe9!important;text-shadow:none!important;margin-right:12px!important}#top{left:18px!important;top:14px!important}#side{background:#0d1114!important;border:0!important;padding:14px 22px 24px!important;line-height:1.55!important}#side h2,#info h2{font-size:21px!important;font-weight:600!important;letter-spacing:-.01em}#paso b,#paso h3{color:#f1efe9!important}#viaje b,#viaje .on{background:none!important;color:#ffb48a!important;border:0!important}.sub,#info .sub{color:#ffb48a!important;font-weight:500!important;font-size:14px!important}
#paso,.ficha,.clin,#med,#viaje,.pan{border:0!important;border-radius:4px!important;background:rgba(241,239,233,.06)!important;padding:12px 14px!important}#info,#cap,#leg,#memW{background:rgba(13,17,20,.86)!important}#leg,#memW{padding:0!important}.ficha b,.clin b{color:#ffb48a!important}#chart,#side canvas{border:0!important;border-radius:4px!important}
#esc,#nota{background:none!important;border:0!important;color:#c4c6c4!important;font-weight:400!important;font-size:13px!important;left:12px!important}.pend{color:#c4c6c4!important;font-weight:400!important;font-size:13px!important}.cita,.src,#info .src{color:#a9adb0!important;opacity:1!important;font-size:12.5px!important}
.lb:not(:empty){font-family:'Public Sans',sans-serif!important;font-weight:500!important;font-size:13px}#lbs svg~.lb,.lb{border:0!important;border-radius:3px!important}#lbs line{stroke:#c4c6c4}.lb.sel{color:#ffb48a!important}
@media(max-width:879px){button,select{min-height:44px!important}#top{left:12px!important;top:8px!important}#ttl{font-size:16px!important}#side{padding:12px 18px 20px!important}.lb{font-size:12px}}@media(prefers-reduced-motion:reduce){*{transition:none!important}}`;
function visteMicro(f){try{const d=f.contentDocument;if(!d||!d.head||!/\/micro\//.test(d.URL)||d.getElementById('daMic'))return;const l=d.createElement('link');l.rel='stylesheet';l.href=new URL('fonts/fonts.css',location.href).href;const s=d.createElement('style');s.id='daMic';s.textContent=MICSS;d.head.append(l,s);f.contentWindow.dispatchEvent(new Event('resize'));}catch(e){}}
document.addEventListener('load',e=>{if(e.target.tagName==='IFRAME')visteMicro(e.target);},true);
{const mira=(n,k)=>{if(ANIM.mode!=='heart'||n!==k.n)return;const b=new THREE.Box3();if(isoSet)for(const id of isoSet){const m=findMesh(id);if(m&&m.visible)b.expandByObject(m);}if(b.isEmpty()){if(k.i++<30)setTimeout(()=>mira(n,k),300);return;}const s=b.getSize(new V3());fitSoon(b.getCenter(new V3()),s.x/2*1.1,s.y/2*1.1,0,{kf:.4,dmin:.2});};
 $('#animHeart').addEventListener('click',()=>{const k={n:DA.lat=(DA.lat||0)+1,i:0};setTimeout(()=>{if(DA.lat===k.n)mira(k.n,k);},900);});}
$('#gaitBtn').addEventListener('click',()=>{if(gait.on)setView('latd');});
openWelcome=function(){ir('aju');};$('#helpBtn').onclick=openWelcome;
{const f=e=>{if(isPhone()&&e.target.closest('#quizStart'))setTimeout(()=>setSheet('peek'),50);else if(isPhone()&&e.target.closest('#exStart,.da-h .lesson .btn,.da-h[data-h=var] .chips button,.gloEx button,.asiaRow'))setTimeout(()=>setSheet('half'),50);};document.addEventListener('click',f,true);}
/* ── ficha: nombre, acciones, datos y lo demás plegado ── */
const acts=el('<div class="da-acts"><h3></h3></div>');{const bt=document.querySelector('.actbtns');acts.append(bt);const caja=el('<div hidden></div>');B.append(caja);caja.append(acts);
 const ra=renderActbar;renderActbar=function(){ra.apply(this,arguments);const mn=document.querySelector('#actbar .amenu');if(mn)[...mn.children].forEach(b=>bt.appendChild(b));acts.querySelector('h3').textContent=TL('En el modelo','On the model');acts.hidden=![...bt.children].some(b=>!b.hidden&&!/^(aHide|aCard|aMoreBtn)$/.test(b.id));
  const c=selected&&selected.m.userData.c,v=c&&DA.st!=='fic'&&DA.st!=='exp'&&DA.st!=='ini'&&!lesson&&!quiz.on&&!exam.on;chip.hidden=!v;if(v){chip.firstChild.textContent=label(c);chip.lastChild.textContent=TL('Ver ficha','Open card');}};
 chip.lastChild.onclick=()=>ir('fic','',{deja:1});
 const ri=renderInfo;renderInfo=function(){caja.append(acts);ri.apply(this,arguments);if(!selected)return;try{const v=$('#infoBox .view'),h=v.querySelector('h2');if(!v||!h)return;
   const fila=$('#iFocus').closest('.row'),dl=v.querySelector(':scope > dl.kv'),la=v.querySelector(':scope > .latin');fila.classList.add('da-fila');(la||h).after(fila);
   if(LANG==='es')h.firstChild.textContent=may(h.firstChild.textContent.replace(/^Músculos? /,''));
   if(dl){const k=[...dl.children].filter(x=>x.tagName==='DT').find(x=>/^(Acción|Función|Action|Function|Ação|Função)$/i.test(x.textContent.trim()));if(k){const d=k.nextElementSibling;dl.prepend(k,d);}}
   const f=v.querySelector(':scope > details.fsec');f?f.before(acts):v.append(acts);
   /* al abrirla, lo justo: nombre, función e inervación; el resto, con «Ver más» (se recuerda mientras dure la sesión) */
   if(dl)[...dl.children].forEach(x=>{if(x.tagName!=='DT')return;const k=x===dl.firstElementChild||/^(Inervación|Innervation|Inervação|Función|Function|Une|Connects)$/i.test(x.textContent.trim());if(!k){x.classList.add('da-ex');x.nextElementSibling.classList.add('da-ex');}});
   const vm=el('<button type="button" class="btn"></button>'),pm=()=>{v.classList.toggle('da-corta',!DA.mas);vm.textContent=DA.mas?TL('Ver menos','See less'):TL('Ver más','See more');vm.setAttribute('aria-expanded',!!DA.mas);};vm.onclick=()=>{DA.mas=!DA.mas;pm();pb.scrollTop=0;if(DA.mas&&isPhone())setSheet('full');else if(isPhone())setSheet('half');};fila.append(vm);pm();
   const iso=$('#iIso');if(iso){const p=iso.onclick,pon=()=>{iso.textContent=isoSet?TL('Ver todo','Show all'):TL('Aislar','Isolate');iso.setAttribute('aria-pressed',!!isoSet);};iso.onclick=()=>{if(isoSet){isoSet=null;isoOnly=false;patchFocus=null;applySystems();}else{p();}pon();atenua();};pon();if(!$('#iPatch'))iso.classList.add('pri');}}catch(e){console.warn('sala ficha',e);}};}
{const s0=select;select=function(m){const antes=DA.st;if(m&&(antes==='esc'||antes==='tra'))return;const r=s0.apply(this,arguments);if(DA.arr||DA.int)return r;
  if(m&&DA.st==='fic'){atenua();if(!PHY.on&&!AM.on&&!lesson)encuadra(antes);}else if(!m&&DA.st==='fic'&&!selected)atras();return r;};}
/* ir a una estructura desde el buscador, el glosario o una lección: se abre la capa en la que se ve */
{const g0=goTo;goTo=async function(id){const c=entry(id);if(!c)return;const x0=xray;if(BODY!=='vh'&&!lesson&&!PHY.on&&sexOf(c.sys)!=='vh'){if(DA.st==='esc'||DA.st==='tra'||DA.st==='ini')ir('exp','',{quieto:1});isoSet=null;isoOnly=false;const e=etapaDe(c);if(disStage!==e)setDissection(e);}
  await g0(id);if(!x0&&xray)setXray(false);if(selected&&DA.st==='fic')encuadra('ini');};}
/* ── atenuar lo demás: arcilla lisa; la estructura elegida conserva su color ── */
const GRIS='pc4b545c';let dim=false;
{const r0=refreshState;refreshState=function(m){r0(m);if(!dim)return;const u=m.userData;if(u.sel&&u.state==='sel'){if(!/^(articular|bolsas|fascia)$/.test(BS(u.sys)))setState(m,'');/* lo blanquecino no destacaría sobre el gris: conserva el brillo de selección */}else if(u.state===''&&!u.sel&&u.sys!=='insercion'&&BS(u.sys)!=='piel'&&!MEMB.test(u.c.en)&&!SEMI.test(u.c.en))setState(m,GRIS);};}
function atenua(){const d=DA.st==='fic'&&!!selected&&!PHY.on&&!AM.on&&!lesson&&!isoSet;const n=meshes.length;if(d===dim&&n===DA.nm&&!d)return;dim=d;DA.nm=n;for(const m of meshes){if(m.userData.state===GRIS)m.userData.state='?';refreshState(m);}DRAW.force=true;}
/* lo que tapa la pieza elegida se vuelve translúcido; se repasa al girar */
const TAP=new Set();let tapK='';
function ventana(){if(!dim||!selected){if(TAP.size){tapaPon([],TAP);}tapK='';return;}if(Math.abs(orb.th-orb.T.th)+Math.abs(orb.ph-orb.T.ph)>.03&&tapK)return;
 const m=selected.m,k=[m.userData.c.id,m.geometry.id,orb.T.th.toFixed(1),orb.T.ph.toFixed(1),orb.T.r.toFixed(1),disStage,meshes.length,BODY].join();if(k===tapK)return;tapK=k;tapaPon([],TAP);tapaPon(tapaMira(m,orb.T.th,orb.T.ph,Math.max(.3,orb.T.r)).L,TAP);}
/* ── cámara: el cuerpo ocupa la zona libre de la pantalla ── */
function libre(){const W=stage.clientWidth,H=stage.clientHeight,m=isPhone();if(DA.st==='ini')return m?[0,56,W,H-250]:[W*.3,78,W,H];
 const U=fu0();let r=[U.x0,U.y0,U.x1,U.y1];if(ECOE.on){const b=ECOE.box.getBoundingClientRect(),g=$('#goniBox');if(m){const g1=g&&!g.hidden?g.getBoundingClientRect().height+8:0;return [6,60,W-6,Math.max(170,b.top-8-g1)];}return [464,80,W-24,H-30];}
 const tr=$('#amTr')||$('#exOv');if(tr)return r;
 const qb=$('#quizbar');if(qb&&!qb.hidden)r[1]=Math.max(r[1],qb.getBoundingClientRect().bottom+8);
 if(m){r[1]=Math.max(r[1],58);r[3]=Math.min(r[3],H-66-(DA.st==='exp'&&!enPanel()?52:0));if(DA.st==='exp'&&!enPanel())r[2]=W-52;if(FIJOS.some(x=>x&&x.offsetHeight))r[3]-=54;}
 else{const p=panel.getBoundingClientRect();r[1]=Math.max(r[1],76);r[3]=Math.min(r[3],H-(DA.st==='exp'&&!enPanel()&&!FIJOS.some(x=>x&&x.offsetHeight)?28:78));if(p.width)r[0]=Math.max(r[0],p.right+16);if(DA.st==='exp')r[2]=W-(enPanel()?230:200);else r[2]=W-24;if(DA.st==='exp'&&!enPanel())r[0]=180;}
 if(r[3]-r[1]<120){r[1]=58;r[3]=Math.max(200,r[3]);}return r;}
const fu0=fitUsable,fn0=fitNow,vo0=viewOffset;
/* un encuadre directo anula el de cuerpo entero que estuviera en espera (la estación de dermatoma acababa lejos y no se veía el punto) */
/* el resalte de examen solo teñía el brillo: en las piezas blancas (aponeurosis, tendones) no se distinguía */
{const s0=setState;setState=function(m,st){return s0.call(this,m,st==='hint'&&/aponeuros|tendon|tendin|retinac|fascia|iliotibial|linea alba/i.test(m.userData.c.en)?'pcf0813f':st);};}
{const f0=focusOn;focusOn=function(){FIT_ID++;return f0.apply(this,arguments);};}
fitNow=function(c,hx,hy,o){if(fuera()){if(o&&o.da)return;return fn0(c,hx,hy,o);}o=o||{};const r=libre(),W=Math.max(90,r[2]-r[0]),H=Math.max(90,r[3]-r[1]),f=(stage.clientHeight/2)/Math.tan(camera.fov*Math.PI/360),kf=o.kf||.37;orb.T.tgt.copy(c);orb.T.r=DA.fr=Math.min(12,Math.max(o.dmin||.25,hx*f/(kf*W),hy*f/(kf*H)));DA.fz=Math.round(r[1])+'|'+Math.round(r[3]);};
viewOffset=function(){if(fuera())return vo0();const W=stage.clientWidth,H=stage.clientHeight;if(W&&H)camera.setViewOffset(W,H,-DA.off[0],-DA.off[1],W,H);};
{const a0=applySheet;applySheet=function(px){a0(px);if(isPhone()&&(!enPanel()||DA.solo3D)){html.style.setProperty('--sheet',(window.MNAV_H||62)+'px');viewOffset();}};}
SHEET.full=()=>innerHeight-(window.MNAV_H||62)-58;SHEET.half=()=>Math.round(innerHeight*.46);
function cuerpo(gira){const m=isPhone();if(gira){orb.T.th=Math.round(orb.th/(2*Math.PI))*2*Math.PI;orb.T.ph=Math.PI/2;}if(DA.st==='ini')return fitSoon(new V3(0,m?1.2:1.17,0),.34,m?.56:.54,0,{kf:.5,da:1});fitSoon(new V3(0,.875,0),.36,.875,0,{kf:.485,da:1});}
function encuadra(de){const m=selected&&selected.m;if(!m)return;if(de!=='mov'&&(de==='ini'||orb.r>1.3)){let d=tapaLado(m)-orb.th;d=Math.atan2(Math.sin(d),Math.cos(d));orb.T.th=orb.th+d;orb.T.ph=1.42;}
 const b=new THREE.Box3().setFromObject(m),s=b.getSize(new V3());fitSoon(b.getCenter(new V3()),Math.max(s.x,s.z)/2*1.15,s.y/2*1.15,0,{dmin:isPhone()?.24:/* un órgano, con lo que lo rodea, para poder situarlo *//^(oseo|muscular|articular|arterial|venoso|nervioso_periferico)$/.test(BS(m.userData.sys))?.24:.85});}
{const sv0=setView;setView=function(v){sv0.apply(this,arguments);if(v==='reset'&&!fuera()&&!DA.arr)cuerpo();};}
/* encuadre de la sentadilla y de cada paso de una lección: la figura o las piezas que se explican, centradas en la zona libre */
{const s0=setSq;setSq=function(on){if(on){if(gait.on)setGait(false);espera();}s0.apply(this,arguments);if(on)fitSoon(new V3(0,.84,.24),.55,.88,0,{kf:.47});};
 const g0=setGait;setGait=function(on){if(on){if(SQ.on)setSq(false);espera();}return g0.apply(this,arguments);};
 const l0=showStep;showStep=async function(){await l0.apply(this,arguments);if(!lesson||!isoSet)return;const b=new THREE.Box3();for(const id of isoSet){const m=findMesh(id);if(m)b.expandByObject(m);}if(b.isEmpty())return;const s=b.getSize(new V3());fitSoon(b.getCenter(new V3()),Math.max(s.x,s.z)/2*1.1,s.y/2*1.1,0,{kf:.35,dmin:.35});};}
/* módulo del hombro: de tres cuartos y con sitio para el brazo elevado (de lado, el tórax y el cuello tapaban la articulación) */
{const f0=amFit;amFit=function(th,ph){if(th!=null&&AM.mod&&AM.mod.id==='hombro'&&AM.sec!=='mv'){th=-.55;ph=1.42;}return f0.call(this,th,ph);};
 const c0=amCenter;amCenter=function(c,h,o){if(AM.mod&&AM.mod.id==='hombro'&&!o){c=c.clone().add(new V3(romSide==='L'?.03:-.03,.03,0));h*=1.5;}return c0.call(this,c,h,o);};}
/* en inglés, los textos de la marcha se reescriben en cada paso: se traducen en el acto (si no, parpadeaban en español) */
{const r0=renderGait;renderGait=function(){r0.apply(this,arguments);if(LANG!=='es'&&gait.on)for(const q of ['#gaitPhase','#gaitPct','#gaitGoal','#gaitAng','#gaitMus'])trNode($(q));};}
/* ── arranque de la marcha y la sentadilla ──
   Mientras se calculan las posturas, el cuerpo se queda de pie, en reposo y con sus colores, con el aviso y su barra; el movimiento, los
   colores, el porcentaje y los números empiezan juntos y desde el principio cuando la tarjeta gráfica ya puede moverlo de forma continua
   (KP.show). Lo que la CPU calcula entretanto no se sube: huesos y músculos no pueden salir en posturas distintas */
const anda=()=>currentTab==='mov'&&(gait.on&&gait.play||SQ.on&&SQ.play);
const raiz=(q,p)=>{body.quaternion.copy(q);body.position.copy(p);body.updateMatrixWorld(true);},Q0=new THREE.Quaternion(),P0=new V3();
/* sube a la tarjeta la forma actual de todas las piezas visibles, estén o no en el encuadre */
let rtS=null;function sube(){rtS=rtS||new THREE.WebGLRenderTarget(4,4);const c=new THREE.OrthographicCamera(-4,4,4,-4,.01,30),t=renderer.getRenderTarget(),e=renderer.shadowMap.autoUpdate,L=[];c.position.set(0,1,12);c.lookAt(0,1,0);c.updateMatrixWorld();for(const m of meshes)if(m.frustumCulled){m.frustumCulled=false;L.push(m);}
 try{renderer.shadowMap.autoUpdate=false;renderer.setRenderTarget(rtS);renderer.render(scene,c);}finally{renderer.setRenderTarget(t);renderer.shadowMap.autoUpdate=e;for(const m of L)m.frustumCulled=true;}}
/* foto de las versiones que tiene la tarjeta; antes de cada dibujo de la espera se vuelve a ellas */
function congela(){const G=DA.gpu;for(const [g,v] of G.v){const a=g.attributes,n=a.normal;if(a.position.version!==v[0]||n&&n.version!==v[1]){G.d.add(g);a.position.version=v[0];if(n)n.version=v[1];}}}
function suelta(){const G=DA.gpu;if(!G)return;congela();DA.gpu=null;for(const m of meshes)if(G.d.has(m.geometry)&&m.userData.kpS!==1){const a=m.geometry.attributes;a.position.needsUpdate=true;if(a.normal)a.normal.needsUpdate=true;}BATCH.on=G.b;}
function reposo(){try{if(DA.gpu)suelta();if(KP.show)kpHide();if(KP.cj)kpCpuDrop();SHP=null;raiz(Q0,P0);const h=MUS_HQ;SHP_IN=true;try{deform([]);}finally{SHP_IN=false;MUS_HQ=h;}
  for(const m of meshes){const u=m.userData;if(u.ag||u.an||u.sq||u.lv||u.hint){u.ag=u.an=u.sq=u.hint=false;u.lv=0;refreshState(m);}}
  sube();DA.gpu={v:new Map(meshes.map(m=>{const a=m.geometry.attributes;return [m.geometry,[a.position.version,a.normal?a.normal.version:0]];})),d:new Set(),b:BATCH.on,n:meshes.length};BATCH.on=false;
 }catch(e){console.warn('sala',e);DA.gpu=null;}}
function espera(){if(DA.prep||!RIG)return;reposo();DA.prep=performance.now();DA.pp=0;DA.pc=0;DA.pd=0;DA.pw='';prep.innerHTML=`<span>${TL('Preparando el movimiento…','Preparing the movement…')}</span><i><b></b></i>`;prep.hidden=false;B.classList.add('da-prep');}
function esperaFin(){DA.prep=0;prep.hidden=true;B.classList.remove('da-prep');if(anda()){/* desde el principio del ciclo */gait.p=0;SQ.p=0;KP.domT=0;}suelta();if(anda())applyPose();DRAW.force=true;if(gait.on){renderGait();gaitAgonists();}if(SQ.on){renderSq();sqAgonists();}}
function esperaMira(now){const t=now-DA.prep;let c=null;try{c=KP.ok&&KP.on&&kpCtx();}catch(e){}
 /* sin claves posibles (función desactivada, plano de corte…) basta con una postura completa */
 if(!anda()||KP.show||!c&&!GXH&&!SHP&&!KP.cj&&KP.cpuAt>DA.prep||t>180000)return esperaFin();
 if(now-DA.pc>200){DA.pc=now;let p=0;const T=KP.trk;if(GXH){let n=0;for(const [m,j] of GXH.L)if(m.userData.W&&j in m.userData.W)n++;p=.4*n/Math.max(1,GXH.L.length);}
  else if(T){const N=T.cyc?5:4,J=T.job;p=.45+.5*Math.min(1,((T.obs.length-1?1:0)+T.P.length+(J?J.i/Math.max(1,J.L.length):0))/N);}DA.pp=Math.max(DA.pp,p);prep.querySelector('b').style.width=Math.round(DA.pp*100)+'%';}}
{const g0=renderGait,s0=renderSq,ga=gaitAgonists,sa=sqAgonists,p=k=>{const v=k[0][k[1]];k[0][k[1]]=0;try{return k[2]();}finally{k[0][k[1]]=v;}};
 renderGait=function(){return DA.prep?p([gait,'p',()=>g0.apply(this,arguments)]):g0.apply(this,arguments);};renderSq=function(){if(!DA.prep)return s0.apply(this,arguments);const c=SQ.cur;SQ.cur=null;try{return p([SQ,'p',()=>s0.apply(this,arguments)]);}finally{SQ.cur=c;}};
 gaitAgonists=function(){if(DA.prep)return;return ga.apply(this,arguments);};sqAgonists=function(){if(DA.prep)return;return sa.apply(this,arguments);};}
{const n0=needDraw;needDraw=function(now){if(DA.prep&&KP.show)esperaFin();if(!DA.prep)return n0.apply(this,arguments);
  if(DA.gpu&&DA.gpu.n!==meshes.length)reposo();/* han llegado piezas: también en reposo */
  /* en la espera solo se dibuja mientras la cámara llega a su sitio o cambia el tamaño: el resto del tiempo es para el cálculo */
  const w=cv.width+'|'+cv.height,mv=Math.abs(orb.th-orb.T.th)+Math.abs(orb.ph-orb.T.ph)+Math.abs(orb.r-orb.T.r)+orb.tgt.distanceTo(orb.T.tgt)>.004,q=w!==DA.pw||mv||DA.pd<3||now-DA.prep<450;if(!q)return false;if(!mv)DA.pd++;DA.pw=w;n0.apply(this,arguments);if(DA.gpu)congela();return true;};
 const p0=applyPose,k0=kpPose,u0=autoHRTick,h0=shpTick;let rz=null;
 applyPose=function(){rz=[body.quaternion.clone(),body.position.clone()];const r=p0.apply(this,arguments);if(DA.prep&&!KP.show)raiz(Q0,P0);return r;};
 kpPose=function(A){const r=k0.apply(this,arguments),T=KP.trk;if(r!==false||!T||!anda())return r;
  /* con los pesos listos no hacen falta posturas de la CPU: todo el tiempo para las claves */
  if(DA.prep)return kpPrepOK(A)?2:r;
  /* las claves se han perdido a mitad del movimiento (otro patrón, otra profundidad, otra capa): otra espera, en vez de posturas a saltos */
  if(!kpPrepOK(A)||!kpReady(T,T.ls)){espera();return 2;}return r;};
 /* la malla fina de cerca no se cambia en marcha: obligaría a calcular otra vez todas las posturas */
 autoHRTick=function(){if(DA.prep||anda())return;return u0.apply(this,arguments);};
 shpTick=function(){if(DA.prep&&SHP)SHP.a=1;return h0.apply(this,arguments);};
 /* En el rango articular y los ejercicios la CPU sí coloca posturas a la vista. La transición entre dos formas y el cálculo por trozos
    escriben en las mismas mallas: nunca a la vez */
 const s1=kpCpuStep;kpCpuStep=function(){if(SHP)return;return s1.apply(this,arguments);};
 /* y el apoyo del cuerpo (pelvis, tronco) cambia con las piezas, no antes */
 const c0=kpCpuStart;kpCpuStart=function(A,fin){const q=body.quaternion.clone(),p=body.position.clone();if(rz)raiz(rz[0],rz[1]);return c0.call(this,A,()=>{raiz(q,p);fin&&fin();});};
 const w0=shpSwap;shpSwap=function(A,hq){const J=KP.cj;if(!J)return w0.apply(this,arguments);/* se coloca entera en el acto: esta ya es una postura completa */KP.cj=null;SHP=null;SHP_IN=true;MUS_HQ=hq;try{deform(A);}finally{MUS_HQ=false;SHP_IN=false;}if(J.A===A){J.fin();KP.cpuAt=performance.now();}DRAW.force=true;};}
/* ── ECOE: la caja ocupa el sitio del panel; el goniómetro nace en la zona libre ── */
{const s0=setGoni;setGoni=function(on,o){s0.apply(this,arguments);if(on&&!(o&&o.keep)){const r=libre();GONI.x=r[0]+(r[2]-r[0])*.24;GONI.y=r[1]+(r[3]-r[1])*.42;GONI.L0=GONI.L1=Math.min(150,(r[2]-r[0])*.3);goniRefresh();}};window.setGoni=setGoni;
 const e0=ecoeRender;ecoeRender=function(){e0.apply(this,arguments);B.classList.toggle('da-ecoe',!!ECOE.on);const k=ECOE.on&&ECOE.st[ECOE.i];if(k)B.dataset.eco=k.kind;else delete B.dataset.eco;html.style.setProperty('--ecoe',ECOE.box.offsetHeight+'px');DA.lt=0;};}
/* ── luz de la sala ── */
function luz(){const h=(l,c,i)=>{l.color.set(c);l.intensity=i;};h(key,0xfff1e2,1.9);h(rim,0xbcd6ff,1.5);h(rim2,0xffd2b0,.9);h(fill,0xffe3d0,.1);renderer.toneMappingExposure=1.02;DRAW.force=true;}
{const s0=setStudio;setStudio=function(on){s0.apply(this,arguments);if(on)luz();else key.color.set(0xffffff);};}
/* ── emojis fuera (salvo los botones que no tienen más texto: se quedan como silueta) ── */
let emoT=0;const emos=()=>{for(const i of document.querySelectorAll('.emo:not([data-da])')){const p=i.closest('button,a,span,b,h3,summary')||i.parentElement;i.dataset.da=p&&p.textContent.trim()===i.textContent.trim()?'solo':'no';}};
/* ── reloj propio: centro de la vista, escenas abiertas y piezas recién llegadas ── */
let tl=performance.now();
function lento(){const micro=microAbierta().length>0,s=fuera()||micro;if(s!==DA.solo3D){DA.solo3D=s;B.classList.toggle('da-esc',s);if(isPhone())setSheet(sheetState);viewOffset();if(!s&&DA.st==='esc'&&!PHY.on&&!AM.on)xplOpen();if(!s)DA.off=[DA.off[0]+.4,DA.off[1]];}
 B.classList.toggle('da-ecoe',!!ECOE.on);if(!ECOE.on)delete B.dataset.eco;if(AM.on&&!(DA.st==='mov'&&DA.h==='art'))ir('mov','art',{deja:1,quieto:1});if(PHY.on!==DA.phy){DA.phy=PHY.on;B.classList.toggle('da-pan',enPanel());if(!PHY.on){pinta();if(isPhone())setSheet('full');titulo();}}
 const n=meshes.length;if(n!==DA.nm)atenua();ventana();if(isPhone()&&s)for(const l of document.querySelectorAll('#stage .lbl:not([hidden]),#stage .pin')){const y=l.getBoundingClientRect().top;l.style.visibility=y<58?'hidden':'';}$('#unhide').textContent=TL('Mostrar todo','Show everything');emos();
 if(XPL.on&&DA.st!=='esc')ir('esc');if(TRL.el&&DA.st!=='tra')ir('tra');else if(!TRL.el&&DA.st==='tra'&&!DA.trl)ir('exp');
 if(ANIM.mode||DA.st!=='mov')for(const o of [arcLine,arcFan,arcRays,axisLine])if(o.visible){o.visible=false;DRAW.force=true;}
 const r=libre();if(DA.fz&&DA.fz!==Math.round(r[1])+'|'+Math.round(r[3])&&LAST_FIT&&!FIT_USER&&!fuera()&&!AM.on&&orb.T.r===DA.fr)fitNow(LAST_FIT[0],LAST_FIT[1],LAST_FIT[2],LAST_FIT[4]);DA.obj=[(r[0]+r[2])/2-stage.clientWidth/2,(r[1]+r[3])/2-stage.clientHeight/2];}
function tic(now){requestAnimationFrame(tic);const dt=Math.min(.05,(now-tl)/1000);tl=now;if(DA.arr)return;if(DA.prep)esperaMira(now);if(!DA.lt||now-DA.lt>200){DA.lt=now;try{lento();}catch(e){if(!DA.err){DA.err=1;console.warn('sala',e);}}}
 if(DA.obj&&!fuera()){const a=calma.matches?1:1-Math.exp(-dt*7),dx=DA.obj[0]-DA.off[0],dy=DA.obj[1]-DA.off[1];if(Math.abs(dx)+Math.abs(dy)>.3){DA.off[0]+=dx*a;DA.off[1]+=dy*a;viewOffset();DRAW.force=true;}}
 if(DA.st==='ini'&&!calma.matches&&!ptrs.size&&vis.hidden&&bus.hidden){orb.T.th+=dt*.14;DRAW.force=true;}}
cv.addEventListener('pointerup',()=>{if(DA.st==='ini'&&downInfo&&downInfo.moved<6)setTimeout(()=>{if(DA.st==='ini')ir('exp');},0);},true);
/* ── arranque ── */
{const _rf=window.retitleFolds;window.retitleFolds=function(){if(_rf)_rf.apply(this,arguments);textos();};}
let ph0=isPhone();addEventListener('resize',()=>setTimeout(()=>{if(isPhone()!==ph0){ph0=isPhone();textos();}if(!DA.arr){if(isPhone())setSheet(sheetState);DA.lt=0;if(!selected&&!PHY.on&&!AM.on&&!fuera())cuerpo();}},200));
/* en teléfono, el aviso de la descarga cabe en una línea */
{const t0=toast;toast=function(t){return t0.call(this,isPhone()&&/^(Listo: todo el atlas|Done: the whole atlas)/.test(t)?TL('Atlas guardado en el teléfono','Atlas saved on this phone'):t);};}
closeWelcome();B.classList.add('da-carga');textos();
(async()=>{while(!CAT_READY||!RIG)await new Promise(r=>setTimeout(r,50));await new Promise(r=>setTimeout(r,0));
 const u=new URLSearchParams(location.search),qt=u.get('tab'),comp=!!location.hash&&location.hash.length>2;requestAnimationFrame(tic);setStudio(true);luz();DA.arr=false;
 if(comp||qt||u.get('tour')||exam.shared){const t=currentTab;if(exam.shared)ir('est','exa');else if(selected)ir('fic','',{deja:1});else{DA.st='exp';showTab(t);}}
 else{setXray(false);ir('ini');setDissection(2);orb.th=orb.T.th=-.5;orb.ph=orb.T.ph=1.45;}
 lento();DA.off=[...DA.obj];viewOffset();const t0=performance.now();while((SYS.muscular.state!=='loaded'||SYS.oseo.state!=='loaded')&&performance.now()-t0<30000)await new Promise(r=>setTimeout(r,80));B.classList.remove('da-carga');DA.listo=true;})();
window.__da={DA,ir,libre};
})();
/* ◆ fin del diseño «Sala» */
