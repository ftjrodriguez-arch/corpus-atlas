/* ───────── Inicio ───────── */
setMode(store.get('mode','stu'));
renderSysList();renderHR();renderDis();planeColors();renderPlanes();updatePlanes();renderInfo();renderViews();
resize();requestAnimationFrame(frame);
window.__corpus={orb,HR,loadHR,setDissection,SYS,setGait,gait,showTab,setGaitPattern,shareLink,applyShared,get meshes(){return meshes},select:m=>select(m),get selected(){return selected},get body(){return BODY},get contraction(){return contraction}};
/* Gancho de verificación visual (qa/visual): solo existe con ?qa en la dirección; evalúa dentro del ámbito de la app para medir y capturar */
if(/[?&]qa\b/.test(location.search))window.__qa={ev:src=>eval(src),get ready(){return !!RIG&&meshes.length>0},render:()=>{camera.position.set(orb.tgt.x+orb.r*Math.sin(orb.ph)*Math.sin(orb.th),orb.tgt.y+orb.r*Math.cos(orb.ph),orb.tgt.z+orb.r*Math.sin(orb.ph)*Math.cos(orb.th));camera.lookAt(orb.tgt);camLight.position.copy(camera.position);renderer.render(scene,camera);return renderer.domElement.toDataURL('image/jpeg',0.85);}};
fetch('data/cases.json').then(r=>r.ok?r.json():[]).then(c=>{CASES=c;CASES_ES=c;renderCases();if(LANG!=='es')loadContentTr(LANG);}).catch(()=>{});
Promise.all(['catalog','rig','lessons','extras','fem','rom_ajustes'].map(n=>fetch('data/'+n+'.json').then(r=>{if(!r.ok)throw new Error(n);return r.json();}))).then(([cat,rig,les,ex,fem,raj])=>{ROM_AJ=raj;
  cat=cat.concat(fem.cat,fem.full||[]);FEM_INFO=fem.info;FEM_OVR=fem.ovr||[];FEM_ONLY=new Set(fem.fonly||[]);CAT_READY=true;
  LESSONS=les;LESSONS_ES=les;EX=ex;
  for(const r of cat)if(!OCULTAS.has(r[0]))CAT[r[0]]=r;RIG=rig;buildRig();buildRig2();
  buildSearch();if(LANG!=='es')setLang(LANG);
  setSide(romSide);renderLessons();showTab(store.get('tab','sistemas'));
  const shared=readHash();if(shared&&shared.b)BODY=shared.b;
  if(!shared&&!store.get('welcomed',false))openWelcome();
  if(isPhone()){setSheet('peek');orb.T.r=orb.r=4.4;}setView('reset');
  setBody(BODY);
  if(shared)applyShared(shared);
  renderReviewCard();
  {const ps=Object.values(SYS).filter(s=>s.promise).map(s=>s.promise);Promise.race([Promise.all(ps),new Promise(r=>setTimeout(r,9000))]).then(()=>setTimeout(loadInfoMain,300));}
  if(/github\.io$/.test(location.hostname)||matchMedia('(display-mode: standalone)').matches){const ph=$('#pwaHint');if(ph)ph.remove();}
  try{const qp=new URLSearchParams(location.search);const qt=qp.get('tab');if(qt&&document.getElementById('tab-'+qt))showTab(qt);const tr=qp.get('tour');if(tr&&TOURS[tr])setTimeout(()=>phyStart(tr,0),600);}catch(e){}
  const exS=readExamHash();if(exS){exam.shared=exS;if(exS.b&&exS.b!==BODY)setBody(exS.b);showTab('lec');renderExamSetup(exS);$('#examCard').scrollIntoView({block:'start'});}else renderExamSetup();
  for(const k in SYS) if(SYS[k].on&&sexOk(k)&&SYS[k].state==='idle') loadSys(k);
}).catch(()=>{$('#hintTxt').textContent='No se pudieron cargar los datos del atlas. Recarga la página para intentarlo de nuevo.';});

/* Interfaz móvil v147 */
/* ficha: aviso de variante anatómica de la estructura */
{const _ri=renderInfo;renderInfo=function(){_ri.apply(this,arguments);try{if(!selected)return;const c=selected.m.userData.c;const put=()=>{const h=varInfoBox(c);if(!h)return;const box=$('#infoBox');if(!box||box.querySelector('.varcard'))return;const v=box.querySelector('.view')||box;v.insertAdjacentHTML('beforeend',h);};if(VARS)put();else loadVars().then(()=>{if(selected&&selected.m.userData.c===c)put();});}catch(_){}};}
window.MNAV_H=62;
(()=>{const ic={
  exp:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><circle cx="12" cy="5" r="2.5"/><path d="M12 8v7M8 11h8M9.5 21l2.5-6 2.5 6"/></svg>',
  mov:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><circle cx="14" cy="4.5" r="2"/><path d="M8 21l3-6 3 2 1 4M11 15l1-5 4 3 3-1M12 10l-4 2-2 3"/></svg>',
  lec:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2z"/><path d="M4 19V5"/></svg>',
  mas:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/></svg>',
  ficha:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M6 3h9l4 4v14H6z"/><path d="M9 12h7M9 16h7M9 8h4"/></svg>',
  pla:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3v18"/></svg>',
  glo:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M4 19V5a2 2 0 0 1 2-2h12v18H6a2 2 0 0 1-2-2z"/><path d="M8 7h6M8 11h6"/></svg>',
  tool:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3"/></svg>'};
  const T=(es,en,pt)=>typeof TL==='function'?TL(es,en,pt):es;
  const nav=document.getElementById('mnav'),more=document.getElementById('mmore'),mm=more.querySelector('.mm');
  const tabOf={exp:'sistemas',mov:'mov',lec:'lec'};
  const render=()=>{const cur=typeof currentTab!=='undefined'?currentTab:'';const sec=cur==='sistemas'?'exp':cur==='mov'?'mov':cur==='lec'?'lec':'mas';
    nav.innerHTML=[['exp',T('Explorar','Explore','Explorar')],['mov',T('Mover','Move','Mover')],['lec',T('Estudiar','Study','Estudar')],['mas',T('Más','More','Mais')]].map(([k,n])=>`<button type="button" data-k="${k}"${k===sec?' aria-current="page"':''}>${ic[k]}<span>${n}</span></button>`).join('');};
  const go=k=>{if(k==='mas'){openMore();return;}more.hidden=true;const t=tabOf[k];const same=currentTab===t;showTab(t);
    if(typeof setSheet==='function'){if(k==='exp')setSheet(same&&sheetState!=='full'?(sheetState==='peek'?'half':'peek'):'peek');else setSheet(same&&sheetState==='full'?'half':(same?'full':'half'));}render();};
  window.renderNav=()=>{const a=!more.hidden;render();if(a)openMore();};
  nav.addEventListener('click',e=>{const b=e.target.closest('button[data-k]');if(b)go(b.dataset.k);});
  const tools=()=>[['#viewMenuBtn',T('Vistas','Views','Vistas')],['#phyBtn',T('Funciones','Functions','Funções')],['#xrayBtn',T('Rayos X','X-ray','Raios X')],['#studioBtn','Atlas'],['#shareBtn',T('Compartir','Share','Compartilhar')],['#helpBtn',T('Ayuda','Help','Ajuda')],['#setBtn',T('Ajustes','Settings','Ajustes')]];
  function openMore(){const tb=(id,n)=>`<button type="button" data-tab="${id}">${id==='estr'?ic.ficha:id==='planos'?ic.pla:ic.glo}<span>${n}</span></button>`;
    mm.innerHTML=`<h3>${T('Secciones','Sections','Seções')}</h3><div class="mg">${tb('estr',T('Ficha','Card','Ficha'))}${tb('planos',T('Planos','Planes','Planos'))}${tb('glo',T('Glosario','Glossary','Glossário'))}<button type="button" data-kin="1">${ic.glo}<span>${T('Kinesiología','Kinesiology','Cinesiologia')}</span></button></div>
      <h3>${T('Herramientas','Tools','Ferramentas')}</h3><div class="mg">${tools().filter(([s])=>document.querySelector(s)).map(([s,n],i)=>`<button type="button" data-tool="${s}">${ic.tool}<span>${n}</span></button>`).join('')}</div>`;
    more.hidden=false;render();nav.querySelectorAll('button').forEach(b=>b.toggleAttribute('aria-current',b.dataset.k==='mas'));}
  more.addEventListener('click',e=>{if(e.target===more){more.hidden=true;render();return;}const b=e.target.closest('button');if(!b)return;more.hidden=true;
    if(b.dataset.kin){if(window.openKin)openKin();if(typeof setSheet==='function')setSheet('full');render();}
    else if(b.dataset.tab){showTab(b.dataset.tab);if(typeof setSheet==='function')setSheet('half');render();}
    else if(b.dataset.tool){const el=document.querySelector(b.dataset.tool);render();if(el)setTimeout(()=>el.click(),30);}});
  /* latín bajo el nombre de la estructura tocada */
  const _ra=renderActbar;renderActbar=function(){_ra.apply(this,arguments);try{const bar=document.getElementById('actbar');let la=document.getElementById('actLat');if(!la){la=document.createElement('span');la.id='actLat';const nm=document.getElementById('actName');nm.after(la);}
    const c=selected&&selected.m.userData.c;la.textContent=c&&c.la?c.la:'';la.hidden=!la.textContent;}catch(_){}};
  /* las pestañas siguen mandando: cuando cambian, la barra se actualiza */
  const _st=showTab;showTab=function(t){_st.apply(this,arguments);render();};
  const apply=()=>{const on=isPhone();document.body.classList.toggle('mnav',on);document.documentElement.style.setProperty('--mnav-h',window.MNAV_H+'px');
    if(on&&typeof SHEET==='object')SHEET.peek=112;if(typeof setSheet==='function'&&on)setSheet(sheetState||'peek');render();};
  apply();addEventListener('resize',()=>{clearTimeout(apply.t);apply.t=setTimeout(apply,150);});
})();
