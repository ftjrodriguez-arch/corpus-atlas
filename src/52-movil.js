/* ───── Móvil simplificado: menú «Más» con todas las herramientas etiquetadas, aviso breve y hoja inferior más baja ───── */
(()=>{
  const tg=$('#toolsTog');if(!tg)return;
  const mm=document.createElement('div');mm.className='mmenu';mm.id='mMenu';mm.hidden=true;mm.setAttribute('role','menu');stage.appendChild(mm);
  const pressed=sel=>{const b=document.querySelector(sel);return !!b&&b.getAttribute('aria-pressed')==='true';};
  const ITEMS=()=>[
    ['sec',TL('Ver','View','Ver')],
    ['#viewMenuBtn',svgI('views'),TL('Vistas','Views','Vistas')],
    ['#qbar [data-x="all"]',svgI('all'),TL('Cuerpo entero','Whole body','Corpo inteiro')],
    ['#qbar [data-x="solo"]',svgI('solo'),TL('Ver solo…','Show only…','Ver só…'),'#qbar [data-x="solo"]'],
    ['#xrayBtn',svgI('xray'),TL('Rayos X','X-ray','Raios X'),'#xrayBtn'],
    ['#studioBtn',svgI('atlas'),TL('Estilo atlas','Atlas style','Estilo atlas'),'#studioBtn'],
    ['#qbar [data-x="expl"]',svgI('expl'),TL('Nombres al deslizar','Names on slide','Nomes ao deslizar'),'#qbar [data-x="expl"]'],
    ['sec',TL('Aprender','Learn','Aprender')],
    ['fn:phy',svgI('phy'),TL('Cómo funciona','How it works','Como funciona')],
    ['#helpBtn',svgI('help'),TL('Ayuda y guía','Help & guide','Ajuda e guia')],
    ['sec',TL('Compartir','Share','Compartilhar')],
    ['#shareBtn',svgI('link'),TL('Enlace a esta vista','Link to this view','Link desta vista')],
    ['#fsBtn',svgI('full'),TL('Pantalla completa','Full screen','Tela cheia'),'#fsBtn']];
  function render(){const phy=document.body.classList.contains('phy-on');mm.innerHTML=ITEMS().map((it,k)=>it[0]==='sec'?`<p>${esc(it[1])}</p>`:(phy&&/solo/.test(it[0]))?'':`<button role="menuitem" data-k="${k}"${it[3]?` aria-pressed="${pressed(it[3])}"`:''}><i>${it[1]}</i><span>${esc(it[2])}</span></button>`).join('');
    mm.querySelectorAll('[data-k]').forEach(b=>b.onclick=e=>{e.stopPropagation();const it=ITEMS()[+b.dataset.k];close();
      if(it[0]==='fn:phy'){showTab('mov');setSheet('half');return;}
      const t=document.querySelector(it[0]);if(t)setTimeout(()=>t.click(),0);});}
  function open(){if(typeof sheetState!=='undefined'&&sheetState!=='peek'&&sheetState!=='mini')setSheet('peek');render();mm.hidden=false;tg.setAttribute('aria-expanded','true');}
  function close(){mm.hidden=true;tg.setAttribute('aria-expanded','false');}
  const orig=tg.onclick;
  tg.onclick=e=>{if(!isPhone())return orig&&orig.call(tg,e);e.stopPropagation();mm.hidden?open():close();};
  tg.setAttribute('aria-label',TL('Más herramientas','More tools','Mais ferramentas'));tg.title=tg.getAttribute('aria-label');
  document.addEventListener('pointerdown',e=>{if(!mm.hidden&&!e.target.closest('#mMenu,#toolsTog'))close();});
  addEventListener('resize',()=>{if(!isPhone())close();});
  /* aviso: más breve en el teléfono y se retira solo */
  const h=$('#hintTxt');
  if(h&&!isPhone())setTimeout(()=>{if(!quiz.on&&!patchFocus)h.hidden=true;},9000);
  if(h&&isPhone()){h.textContent=TL('Un dedo: girar · dos: acercar · toca una estructura para ver su ficha','One finger: rotate · two: zoom · tap a structure to see its card','Um dedo: girar · dois: aproximar · toque uma estrutura para ver a ficha');
    setTimeout(()=>{if(!quiz.on&&!patchFocus)h.hidden=true;},7000);}
  /* hoja inferior en reposo: solo buscador y pestañas */
  if(typeof setSheet==='function'){setSheet=(o=>st=>{o(st);document.body.dataset.sheet=st;})(setSheet);document.body.dataset.sheet=sheetState;}
  if(typeof SHEET==='object'){SHEET.peek=88;if(isPhone()&&sheetState==='peek')setSheet('peek');}
  /* menú «Más» en la cabecera del teléfono (vuelve a su sitio en pantalla grande) */
  {const home=tg.parentNode,hr=document.querySelector('.hdr-r');const place=()=>{if(isPhone()){if(tg.parentNode!==hr)hr.insertBefore(tg,hr.firstChild);}else if(tg.parentNode!==home)home.insertBefore(tg,home.firstChild);};place();addEventListener('resize',place);}
  /* tarjeta de selección: botón «Ficha» que abre la ficha completa */
  {const ab=document.querySelector('.actbtns');if(ab&&!$('#aCard')){const b=document.createElement('button');b.id='aCard';b.textContent=TL('Ficha','Card','Ficha');ab.insertBefore(b,ab.firstChild);
    b.onclick=()=>{showTab('estr');if(isPhone())setSheet('half');};}
   const an=$('#actName');if(an){an.style.cursor='pointer';an.onclick=()=>{if(isPhone()){showTab('estr');setSheet('half');}};}}
  /* recorridos: en el teléfono, cada sección se pliega; abierta la primera y las que el usuario abrió */
  const OPEN=new Set(store.get('tgrpOpen',[]));const keyOf=h=>(h.firstChild&&h.firstChild.textContent||h.textContent).trim();
  function foldGroups(root){if(!isPhone())return;root.querySelectorAll('.tgrp').forEach((h,i,all)=>{if(h.dataset.fold)return;h.dataset.fold='1';h.setAttribute('role','button');h.tabIndex=0;
    const first=h===h.parentElement.querySelector('.tgrp');const open=OPEN.size?OPEN.has(keyOf(h)):first;h.classList.toggle('shut',!open);h.setAttribute('aria-expanded',open);});}
  document.addEventListener('click',e=>{const h=e.target.closest('.pbody .tgrp');if(!h||!isPhone())return;const shut=h.classList.toggle('shut');h.setAttribute('aria-expanded',!shut);
    const k=keyOf(h);shut?OPEN.delete(k):OPEN.add(k);store.set('tgrpOpen',[...OPEN]);});
  const pb=document.querySelector('.pbody');if(pb){foldGroups(pb);new MutationObserver(()=>foldGroups(pb)).observe(pb,{childList:true,subtree:true});}
  /* pestañas: etiqueta corta en el teléfono, nombre completo como título */
  const mt=document.querySelector('.tabs [data-tab="mov"]');if(mt){mt.dataset.full=mt.textContent;mt.title=mt.textContent;
    const fit=()=>{mt.textContent=isPhone()?TL('Función','Function','Função'):mt.dataset.full;};fit();addEventListener('resize',fit);
    /* si el cambio de idioma reescribe la pestaña, se guarda el nombre completo y se vuelve a la etiqueta corta */
    new MutationObserver(()=>{const sh=TL('Función','Function','Função');if(!isPhone()||mt.textContent===sh)return;if(!['Función','Function','Função'].includes(mt.textContent)){mt.dataset.full=mt.textContent;mt.title=mt.textContent;}mt.textContent=sh;}).observe(mt,{childList:true,characterData:true,subtree:true});}
})();

