/* ───────── Idiomas: español, inglés, portugués ───────── */
/* v180: la app se ofrece solo en español e inglés (decisión del usuario, 2026-12-23). Los archivos y el código de pt, fr y de se conservan sin usar; quien los tuviera elegidos pasa a español (pt) o inglés (fr, de) */
const LANG_OK=l=>l==='es'||l==='en'?l:l==='fr'||l==='de'?'en':'es';
let LANG=LANG_OK(store.get('lang',null)||String(navigator.language||'').slice(0,2).toLowerCase());
/* francés y alemán: interfaz y nombres propios; el contenido largo (fichas, lecciones, casos) usa el inglés */
const LEN=()=>LANG==='en'||LANG==='fr'||LANG==='de',LBL=l=>l==='fr'||l==='de'?'en':l;
/* v173: nombre de un relieve óseo, guardado como [es, en, [x,y,z], pt, fr, de]; si falta un idioma, se usa el inglés o el español */
const lmT=l=>(LANG==='pt'?l[3]:LANG==='fr'?l[4]:LANG==='de'?l[5]:'')||(LANG==='es'?l[0]:l[1]);
let I18N=null;const _orig=new WeakMap(),_origA=new WeakMap();
const nameL=r=>{if(LANG==='es')return r[2];if(LANG==='en')return r[1];const N=I18N&&(LANG==='pt'?I18N.names:I18N['names_'+LANG]);return N&&N[r[2]]||(LANG==='pt'?r[2]:r[1]);};
const SIDE_L=sd=>sd;
const RX={en:[[/^(\d+) estructuras$/,'$1 structures'],[/^(\d+) % del ciclo$/,'$1 % of the cycle'],[/^ ?(\d+) de (\d+) archivos$/,' $1 of $2 files'],[/^Cargando (.*)$/,'Loading $1'],[/^Puntuación: (\d+) de (\d+)(.*)$/,'Score: $1 of $2$3'],[/^(.*) \(derecho\)$/,(m,a)=>trW(a)+' (right)'],[/^(.*) \(izquierdo\)$/,(m,a)=>trW(a)+' (left)'],[/^(.*) triángulos$/,'$1 triangles'],[/^Región · (.*)$/,'Region · $1'],[/^Sistema · (.*)$/,'System · $1'],[/^Mujer · (.*)$/,'Female · $1'],[/^(\d+) tarjetas · (\d+) pendientes hoy · (\d+) nuevas · (\d+) dominadas$/,'$1 cards · $2 due today · $3 new · $4 mastered'],[/^lado (izquierdo|derecho)$/,(m,a)=>a==='izquierdo'?'left side':'right side']],
 pt:[[/^(\d+) estructuras$/,'$1 estruturas'],[/^(\d+) % del ciclo$/,'$1 % do ciclo'],[/^ ?(\d+) de (\d+) archivos$/,' $1 de $2 arquivos'],[/^Cargando (.*)$/,'Carregando $1'],[/^Puntuación: (\d+) de (\d+)(.*)$/,'Pontuação: $1 de $2$3'],[/^(.*) \(derecho\)$/,(m,a)=>trW(a)+' (direito)'],[/^(.*) \(izquierdo\)$/,(m,a)=>trW(a)+' (esquerdo)'],[/^(.*) triángulos$/,'$1 triângulos'],[/^Región · (.*)$/,'Região · $1'],[/^Sistema · (.*)$/,'Sistema · $1'],[/^Mujer · (.*)$/,'Mulher · $1'],[/^(\d+) tarjetas · (\d+) pendientes hoy · (\d+) nuevas · (\d+) dominadas$/,'$1 cartões · $2 para hoje · $3 novos · $4 dominados'],[/^lado (izquierdo|derecho)$/,(m,a)=>a==='izquierdo'?'lado esquerdo':'lado direito']],
 fr:[[/^(\d+) estructuras$/,'$1 structures'],[/^(\d+) % del ciclo$/,'$1 % du cycle'],[/^ ?(\d+) de (\d+) archivos$/,' $1 sur $2 fichiers'],[/^Cargando (.*)$/,'Chargement : $1'],[/^Puntuación: (\d+) de (\d+)(.*)$/,'Score : $1 sur $2$3'],[/^(.*) \(derecho\)$/,(m,a)=>trW(a)+' (droit)'],[/^(.*) \(izquierdo\)$/,(m,a)=>trW(a)+' (gauche)'],[/^(.*) triángulos$/,'$1 triangles'],[/^Región · (.*)$/,'Région · $1'],[/^Sistema · (.*)$/,'Système · $1'],[/^Mujer · (.*)$/,'Femme · $1'],[/^(\d+) tarjetas · (\d+) pendientes hoy · (\d+) nuevas · (\d+) dominadas$/,'$1 cartes · $2 à revoir aujourd’hui · $3 nouvelles · $4 maîtrisées'],[/^lado (izquierdo|derecho)$/,(m,a)=>a==='izquierdo'?'côté gauche':'côté droit']],
 de:[[/^(\d+) estructuras$/,'$1 Strukturen'],[/^(\d+) % del ciclo$/,'$1 % des Zyklus'],[/^ ?(\d+) de (\d+) archivos$/,' $1 von $2 Dateien'],[/^Cargando (.*)$/,'Lade $1'],[/^Puntuación: (\d+) de (\d+)(.*)$/,'Punkte: $1 von $2$3'],[/^(.*) \(derecho\)$/,(m,a)=>trW(a)+' (rechts)'],[/^(.*) \(izquierdo\)$/,(m,a)=>trW(a)+' (links)'],[/^(.*) triángulos$/,'$1 Dreiecke'],[/^Región · (.*)$/,'Region · $1'],[/^Sistema · (.*)$/,'System · $1'],[/^Mujer · (.*)$/,'Frau · $1'],[/^(\d+) tarjetas · (\d+) pendientes hoy · (\d+) nuevas · (\d+) dominadas$/,'$1 Karten · $2 heute fällig · $3 neu · $4 beherrscht'],[/^lado (izquierdo|derecho)$/,(m,a)=>a==='izquierdo'?'linke Seite':'rechte Seite']]};
const trW=w=>{const D=I18N&&I18N.ui[LANG]||{};return D[w]??(I18N&&LANG==='pt'?(I18N.ui.en||{})[w]:null)??(I18N&&(LANG==='fr'||LANG==='de')?((I18N['names_'+LANG]||{})[w]??(I18N.ui.en||{})[w]):null)??w;};
const PREF=['Mostrar','Opacidad','Alta resolución','Posición del plano'];
function trText(t){if(LANG==='es'||!I18N)return null;const D=I18N.ui[LANG]||{};const k=t.trim();if(!k)return null;
  if(D[k]!=null)return t.replace(k,D[k]);const X=TLX(k);if(X!==undefined)return t.replace(k,()=>X);if(LANG==='pt'&&(I18N.ui.en||{})[k]!=null)return t.replace(k,()=>I18N.ui.en[k]);if(LANG==='fr'||LANG==='de'){const N=I18N['names_'+LANG];if(N&&N[k]!=null)return t.replace(k,N[k]);const E=I18N.ui.en||{};if(E[k]!=null)return t.replace(k,E[k]);}for(const p of PREF){if(k.startsWith(p+' ')&&D[p]){const rest=k.slice(p.length+1);return t.replace(k,D[p]+' '+(D[rest]??(I18N&&(LANG==='pt'?I18N.names:I18N['names_'+LANG]||{})[rest])??rest));}}for(const [re,to] of RX[LANG]||[]){if(re.test(k))return t.replace(k,k.replace(re,to));}return null;}
const SKIP_TR=el=>el&&el.closest&&el.closest('.phycard,#gloList,#gloQuiz,#gloCat,#gloCount,#gloAZ,.gloZoom,#infoBox .kv dd,#infoBox > .view > p:not(.muted),.latin,#caseBox p,#caseBox li,#srsA,.refs,script,style');
function trNode(root){if(!root)return;const walk=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);let n;
  const list=[];while((n=walk.nextNode()))list.push(n);
  for(const t of list){const p=t.parentElement;if(!p||SKIP_TR(p))continue;let o=_orig.get(t);
    if(o==null||(t.nodeValue!==o&&t.nodeValue!==t.__tr)){o=t.nodeValue;_orig.set(t,o);}
    let tr=null;try{tr=LANG==='es'?null:trText(o);}catch(e){}const want=tr??o;if(t.nodeValue!==want){t.__tr=want;t.nodeValue=want;}}
  const els=root.querySelectorAll?[root,...root.querySelectorAll('[placeholder],[aria-label],[title]')]:[];
  for(const el of els){if(!el.getAttribute)continue;let o=_origA.get(el);if(!o){o={};_origA.set(el,o);}
    for(const a of ['placeholder','aria-label','title']){const v=el.getAttribute(a);if(v==null)continue;if(o[a]==null||(v!==o[a]&&v!==o['_'+a]))o[a]=v;
      const tr=LANG==='es'?null:trText(o[a]);const want=tr??o[a];if(v!==want){o['_'+a]=want;el.setAttribute(a,want);}}}}
let trPending=false;const TR_TG=new Set();const TR_OPT={childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:['placeholder','aria-label','title']};const trObs=new MutationObserver(recs=>{if(LANG==='es')return;for(const r of recs){const t=r.target;TR_TG.add(t&&t.nodeType===1?t:t&&t.parentElement);}if(trPending)return;trPending=true;requestAnimationFrame(()=>{trPending=false;trObs.disconnect();try{for(const t of TR_TG)if(t&&t.isConnected)trNode(t);}catch(e){console.warn('tr',e);}finally{TR_TG.clear();if(LANG!=='es')trObs.observe(document.body,TR_OPT);}});});/* v154: traduce solo lo que cambió */
window.__tlx=t=>TLX(t);
async function setLang(l){l=LANG_OK(l);
  if(l!=='es'&&!I18N){try{I18N=await (await fetch('data/i18n.json')).json();}catch(e){l='es';}}
  if((l==='fr'||l==='de')&&I18N&&!I18N['names_'+l]){try{const x=await (await fetch('data/i18n_'+l+'.json')).json();I18N.ui[l]=x.ui;I18N['names_'+l]=x.names;}catch(e){l='en';}
    try{const c=await (await fetch('data/content_'+l+'.json')).json();if(I18N.ui[l])for(const k in c)if(!(k in I18N.ui[l]))I18N.ui[l][k]=c[k];}catch(e){}/* v160: textos de contenido FR/DE (clave = texto en español) */}
  LANG=l;store.set('lang',l);document.documentElement.lang=l;try{for(const m of meshes){const c=m.userData&&m.userData.c;if(c&&c.id&&CAT[c.id])c.es=nameL(CAT[c.id]);}}catch(e){}loadInfoTr(l);loadContentTr(l);if(typeof renderPhyTours==='function'){renderPhyTours();renderProg();}if(typeof renderBio==='function')renderBio();if(typeof renderRC==='function')renderRC();if(typeof renderRoute==='function')renderRoute();setTimeout(renderProg,0);
$('#phyBtn').onclick=e=>{e.stopPropagation();togglePop($('#phyBtn'),$('#phyPop'));};document.addEventListener('pointerdown',e=>{if(!e.target.closest('#phyPop,#phyBtn')&&!$('#phyPop').hidden)togglePop($('#phyBtn'),$('#phyPop'),false);});
  $$('#langSeg button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.lang===l));
  if(typeof SEARCH!=='undefined'&&SEARCH.length)buildSearch();
  /* paneles generados con textos traducidos: se vuelven a dibujar en el idioma nuevo */for(const f of ['renderPlanes','renderGloCats','renderGlo','renderLessons','renderROM','renderViews','renderSrsDecks','renderGaitBar','renderSqCard','renderVars','renderGoniCard','renderMob','goniRefresh','renderAsia','renderEcoe','renderProt']){try{if(typeof window[f]==='function'||eval('typeof '+f)==='function')eval(f+'()');}catch(e){}}
  if(selected)renderInfo();if(typeof renderSysList==='function')renderSysList();try{renderDis();}catch(e){}try{window.retitleFolds&&retitleFolds();}catch(e){}try{window.renderNav&&renderNav();}catch(e){}
  trObs.disconnect();try{trNode(document.body);}catch(e){console.warn('tr',e);}if(l!=='es')trObs.observe(document.body,TR_OPT);
  if(typeof tagLabel!=='undefined'&&selected)tagLabel.el.textContent=label(selected.m.userData.c);}
$$('#langSeg button').forEach(b=>b.onclick=()=>setLang(b.dataset.lang));
function buildSearch(){SEARCH=Object.values(CAT).map(r=>({k:norm([r[2],r[3],r[1],I18N&&I18N.names[r[2]]||'',I18N&&I18N.names_fr&&I18N.names_fr[r[2]]||'',I18N&&I18N.names_de&&I18N.names_de[r[2]]||''].join(' | ')),c:r}));}


/* ───────── Interfaz: ajustes, menú de vistas, pantalla completa, bienvenida y hoja inferior ───────── */
function togglePop(btn,pop,force){const open=force??pop.hidden;pop.hidden=!open;btn.setAttribute('aria-expanded',open);}
$('#setBtn').onclick=e=>{e.stopPropagation();togglePop($('#setBtn'),$('#setPop'));togglePop($('#viewMenuBtn'),$('#viewPop'),false);};
$('#viewMenuBtn').onclick=e=>{e.stopPropagation();togglePop($('#viewMenuBtn'),$('#viewPop'));togglePop($('#setBtn'),$('#setPop'),false);};
$('#viewPop').querySelectorAll('[data-view]').forEach(b=>b.addEventListener('click',()=>togglePop($('#viewMenuBtn'),$('#viewPop'),false)));
document.addEventListener('pointerdown',e=>{if(!e.target.closest('#setPop,#setBtn'))togglePop($('#setBtn'),$('#setPop'),false);if(!e.target.closest('#viewPop,#viewMenuBtn'))togglePop($('#viewMenuBtn'),$('#viewPop'),false);});
document.addEventListener('keydown',e=>{if(e.key==='Escape'){togglePop($('#setBtn'),$('#setPop'),false);togglePop($('#viewMenuBtn'),$('#viewPop'),false);if(!$('#welcome').hidden)closeWelcome();}});
$('#fsBtn').onclick=()=>{const d=document;try{if(d.fullscreenElement)d.exitFullscreen();else d.documentElement.requestFullscreen();}catch(e){toast('La pantalla completa no está disponible en este navegador.');}};
document.addEventListener('fullscreenchange',()=>$('#fsBtn').setAttribute('aria-pressed',!!document.fullscreenElement));
/* hoja inferior (móvil) */
/* se consulta varias veces por fotograma: leer window.innerWidth con la página cambiada obliga al navegador a recalcularla */
let _ipT=-1e9,_ipV=false;const isPhone=()=>{const n=performance.now();if(n-_ipT>300){_ipV=window.innerWidth<880;_ipT=n;}return _ipV;};addEventListener('resize',()=>{_ipT=-1e9;});
const SHEET={mini:34,peek:150,half:()=>Math.round(innerHeight*0.42),full:()=>Math.round(innerHeight*0.62)};
let sheetState='peek';
function sheetH(st){return st==='mini'?SHEET.mini:st==='peek'?SHEET.peek:st==='half'?SHEET.half():SHEET.full();}
function applySheet(px){const p=$('#panel');if(!isPhone()){p.style.height='';document.documentElement.style.removeProperty('--sheet');viewOffset();return;}
  const nv=(typeof window.MNAV_H==='number'&&document.body.classList.contains('mnav'))?window.MNAV_H:0;p.style.height=px+'px';p.style.bottom=nv+'px';document.documentElement.style.setProperty('--sheet',(px+nv)+'px');viewOffset();}
var SHEET_PX=-1;function setSheet(st){sheetState=st;const px=sheetH(st);applySheet(px);if(px!==SHEET_PX){SHEET_PX=px;if(typeof refitSheet==='function')refitSheet();}}
function viewOffset(){const r=stage.getBoundingClientRect();const sh=isPhone()?parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--sheet'))||SHEET.peek:0;
  if(sh>0){const mo=(typeof medOff==='function'?medOff(r):0)||(typeof wilOff==='function'?wilOff(r):0)||(typeof pcrOff==='function'?pcrOff(r):0)||(typeof viaOff==='function'?viaOff(r):0)||(typeof encOffs==='function'?encOffs(r):0)||(typeof visOffs==='function'?visOffs(r):0)||(typeof calOffs==='function'?calOffs(r):0)||(typeof corOffs==='function'?corOffs(r):0),off=mo||Math.min(r.height*0.36,sh/2);camera.setViewOffset(r.width,r.height,0,off,r.width,r.height);}else{const vx=(typeof viaOffX==='function'?viaOffX(r):0)||(typeof visOffX==='function'?visOffX(r):0)||(typeof calOffX==='function'?calOffX(r):0)||(typeof corOffX==='function'?corOffX(r):0);if(vx>0)camera.setViewOffset(r.width,r.height,vx,0,r.width,r.height);else camera.clearViewOffset();}}
(()=>{const h=$('#sheetH'),p=$('#panel');let y0=null,h0=0,moved=false;
  const start=e=>{if(!isPhone())return;y0=e.clientY;h0=p.getBoundingClientRect().height;moved=false;p.classList.add('dragging');h.setPointerCapture(e.pointerId);};
  const move=e=>{if(y0==null)return;const d=y0-e.clientY;if(Math.abs(d)>4)moved=true;applySheet(Math.max(PHY.on?30:110,Math.min(sheetH('full'),h0+d)));};
  const end=e=>{if(y0==null)return;p.classList.remove('dragging');const cur=p.getBoundingClientRect().height;y0=null;
    if(!moved){setSheet(sheetState==='mini'||sheetState==='peek'?'half':sheetState==='half'?'full':(PHY.on?'mini':'peek'));return;}
    const c=[[PHY.on?'mini':'peek',sheetH(PHY.on?'mini':'peek')],['half',sheetH('half')],['full',sheetH('full')]].sort((a,b)=>Math.abs(a[1]-cur)-Math.abs(b[1]-cur))[0][0];setSheet(c);};
  /* arrastre: ver «hoja inferior fluida» al final */
  h.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();setSheet(sheetState==='peek'?'half':'peek');}});
  $$('.tabs button').forEach(b=>b.addEventListener('click',()=>{if(isPhone()&&sheetState==='peek')setSheet('half');}));
  $('#q').addEventListener('focus',()=>{if(isPhone()&&sheetState==='peek')setSheet('half');});
  addEventListener('resize',()=>{if(isPhone())setSheet(sheetState);else applySheet(0);});})();
/* bienvenida */
function openWelcome(){$('#welcome').hidden=false;$('#hintTxt').hidden=true;document.body.classList.add('wopen');}
function closeWelcome(){$('#welcome').hidden=true;store.set('welcomed',true);document.body.classList.remove('wopen');}
$('#wClose').onclick=closeWelcome;$('#helpBtn').onclick=openWelcome;
$('#welcome').addEventListener('click',e=>{if(e.target.id==='welcome')closeWelcome();});
$$('[data-w]').forEach(b=>b.onclick=()=>{const w=b.dataset.w;closeWelcome();
  if(w==='dissect'){showTab('sistemas');setDissection(0);if(isPhone())setSheet('half');}
  else if(w==='move'){if(BODY==='vh')setBody('m');showTab('mov');setGait(true);if(isPhone())setSheet('half');}
  else if(w==='study'){showTab('lec');if(isPhone())setSheet('full');}
  else if(w==='physio'){if(BODY==='vh')setBody('m');showTab('mov');if(isPhone())setSheet('full');setTimeout(()=>{const h=document.querySelector('#tab-mov .phyhost');if(h)h.scrollIntoView({behavior:'smooth'});},150);}
  else if(w==='rc'){showTab('lec');if(isPhone())setSheet('full');setTimeout(()=>{const c=$('#rcCard');if(c)c.scrollIntoView({behavior:'smooth'});},150);}
  else if(w==='bio'){showTab('lec');if(isPhone())setSheet('full');setTimeout(()=>{const c=$('#bioCard');if(c)c.scrollIntoView({behavior:'smooth'});},150);}
  else if(w==='ct'){if(BODY==='vh')setBody('m');showTab('mov');if(isPhone())setSheet('full');setTimeout(()=>{const c=$('#ctCard');if(c)c.scrollIntoView({behavior:'smooth'});},150);}});

