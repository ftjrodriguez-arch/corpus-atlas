/* ───────── Mi progreso (guardado en este dispositivo) ───────── */
const PROG=Object.assign({les:{},tour:{},exam:[],glo:[],gq:[],step:[],days:[]},store.get('prog',{}));
function wkKey(d){d=new Date(Date.UTC(d.getFullYear(),d.getMonth(),d.getDate()));const day=d.getUTCDay()||7;d.setUTCDate(d.getUTCDate()+4-day);const y=new Date(Date.UTC(d.getUTCFullYear(),0,1));return d.getUTCFullYear()+'-W'+Math.ceil(((d-y)/864e5+1)/7);}
function progMark(kind,key,ok,n){try{const today=new Date().toISOString().slice(0,10);if(!PROG.days.includes(today)){PROG.days.push(today);PROG.days=PROG.days.slice(-120);}
  const wk=wkKey(new Date());if(!PROG.wk||PROG.wk.k!==wk)PROG.wk={k:wk,days:[],act:0,rev:0};if(!PROG.wk.days.includes(today))PROG.wk.days.push(today);if(kind==='step'&&!PROG.step.includes(key))PROG.wk.act++;if(kind==='les'||kind==='tour'||kind==='exam'||kind==='gq')PROG.wk.rev++;
  if(kind==='les'||kind==='tour'){const o=PROG[kind][key]||{best:0,n:n,times:0};o.times++;o.n=n;o.best=Math.max(o.best,ok);o.last=Date.now();PROG[kind][key]=o;}
  else if(kind==='exam'||kind==='gq'){PROG[kind].unshift({k:key,ok,n,d:Date.now()});PROG[kind]=PROG[kind].slice(0,30);}
  else if(kind==='glo'){if(!PROG.glo.includes(key)){PROG.glo.push(key);}}
  else if(kind==='step'){if(!PROG.step.includes(key))PROG.step.push(key);}
  store.set('prog',PROG);if(kind!=='glo'&&kind!=='step'||Math.random()<0.2)renderProg();}catch(e){}}

function weekHtml(){const wk=wkKey(new Date());const W=(PROG.wk&&PROG.wk.k===wk)?PROG.wk:{days:[],act:0,rev:0};const G=PROG.goal||{days:5,rev:5};
  const bar=(v,g,c,lbl)=>`<div class="wkrow"><span>${lbl}</span><div class="bar"><i style="width:${Math.min(100,100*v/g)}%;background:${c}"></i></div><b>${v}/${g}</b></div>`;
  const ok=W.days.length>=G.days&&W.rev>=G.rev;
  return `<div class="wkgoal"><div class="row" style="justify-content:space-between"><b class="small">${TL('Meta de esta semana','This week’s goal','Meta desta semana')}${ok?' ✓':''}</b><button class="link small" id="goalEdit">${TL('Cambiar','Change','Alterar')}</button></div>${bar(W.days.length,G.days,'#38bdf8',TL('Días de estudio','Study days','Dias de estudo'))}${bar(W.rev,G.rev,'#f472b6',TL('Repasos y exámenes','Reviews and exams','Revisões e provas'))}<span class="muted small">${W.act} ${TL('pasos nuevos de fisiología','new physiology steps','passos novos de fisiologia')}</span></div>`;}
document.addEventListener('click',e=>{if(e.target&&e.target.id==='goalEdit'){const G=PROG.goal||{days:5,rev:5};const opts=[[3,3],[5,5],[7,10]];const i=(opts.findIndex(o=>o[0]===G.days)+1)%opts.length;PROG.goal={days:opts[i][0],rev:opts[i][1]};store.set('prog',PROG);renderProg();toast(TL(`Meta: ${opts[i][0]} días y ${opts[i][1]} repasos por semana`,`Goal: ${opts[i][0]} days and ${opts[i][1]} reviews a week`,`Meta: ${opts[i][0]} dias e ${opts[i][1]} revisões por semana`));}});
function streak(){const ds=new Set(PROG.days);let n=0;const d=new Date();for(;;){const k=d.toISOString().slice(0,10);if(ds.has(k)){n++;d.setDate(d.getDate()-1);}else break;}return n;}
function renderProg(){const box=$('#progBox');if(!box)return;
  const nT=Object.keys(TOURS).length,dT=Object.keys(PROG.tour).filter(k=>TOURS[k]).length,nL=LESSONS.length||22,dL=Object.keys(PROG.les).length;
  const tot=Object.values(TOURS).reduce((a,t)=>a+t.steps.length,0),dS=PROG.step.length;const nG=GLO?GLO.length:1503,dG=PROG.glo.length;
  const ring=(v,c,lbl,sub)=>{const r=22,C=2*Math.PI*r,f=Math.max(0,Math.min(1,v));return `<div class="pring"><svg viewBox="0 0 56 56"><circle cx="28" cy="28" r="${r}" fill="none" stroke="var(--line)" stroke-width="6"/><circle cx="28" cy="28" r="${r}" fill="none" stroke="${c}" stroke-width="6" stroke-linecap="round" stroke-dasharray="${C*f} ${C}" transform="rotate(-90 28 28)"/><text x="28" y="32" text-anchor="middle" font-size="12" font-weight="700" fill="currentColor">${Math.round(f*100)}%</text></svg><b>${lbl}</b><small>${sub}</small></div>`;};
  const ex=PROG.exam[0],avg=PROG.exam.length?PROG.exam.slice(0,10).reduce((a,e)=>a+e.ok/e.n,0)/Math.min(10,PROG.exam.length):0;
  const st=streak();
  box.innerHTML=`<div class="card"><div class="row" style="justify-content:space-between"><h3>${TL('Mi progreso','My progress','Meu progresso')}</h3><span class="small muted">${st?`🔥 ${st} ${TL(st===1?'día seguido':'días seguidos',st===1?'day in a row':'days in a row',st===1?'dia seguido':'dias seguidos')}`:TL('Estudia hoy para empezar una racha','Study today to start a streak','Estude hoje para começar uma sequência')}</span></div>
   <div class="prings">${ring(dL/nL,'#38bdf8',TL('Lecciones','Lessons','Lições'),`${dL}/${nL}`)}${ring(dS/tot,'#f472b6',TL('Fisiología','Physiology','Fisiologia'),`${dS}/${tot} ${TL('pasos','steps','passos')}`)}${ring(dG/nG,'#a3e635',TL('Glosario','Glossary','Glossário'),`${dG} ${dG===1?TL('término','term','termo'):TL('términos','terms','termos')}`)}${typeof BIO_Q!=='undefined'?(()=>{let k={};try{k=JSON.parse(localStorage.getItem('corpus.bio')||'{}').k||{};}catch(e){}const n=BIO_Q.filter(q=>k[q.id]).length;return ring(n/BIO_Q.length,'#f97316',TL('Kinesiología','Kinesiology','Cinesiologia'),`${n}/${BIO_Q.length}`);})():''}${ring(avg,'#fbbf24',TL('Exámenes','Exams','Provas'),PROG.exam.length?`${TL('media','average','média')} ${(avg*10).toFixed(1).replace('.',',')}`:'—')}</div>
   ${weekHtml()}
   ${Object.keys(PROG.tour).length?`<p class="small muted" style="margin-top:6px">${TL('Repasos de fisiología','Physiology reviews','Revisões de fisiologia')}: ${Object.entries(PROG.tour).filter(([k])=>TOURS[k]).map(([k,o])=>`${esc(tN(TOURS[k]))} ${o.best}/${o.n}`).join(' · ')}</p>`:''}
   <div class="row"><button class="btn" id="progReset" style="font-size:12px;padding:4px 10px">${TL('Reiniciar progreso','Reset progress','Reiniciar progresso')}</button><span class="muted small">${TL('Se guarda solo en este dispositivo.','Saved only on this device.','Salvo só neste dispositivo.')}</span></div></div>`;
  $('#progReset').onclick=()=>{if(!confirmReset())return;for(const k of ['les','tour'])PROG[k]={};for(const k of ['exam','glo','gq','step','days'])PROG[k]=[];store.set('prog',PROG);renderProg();};
  $$('.phytour').forEach(b=>{const o=PROG.tour[b.dataset.tour];let m=b.querySelector('.pdone');if(o&&!m){m=document.createElement('span');m.className='pdone';b.appendChild(m);}if(m&&o)m.textContent=`✓ ${o.best}/${o.n}`;});}
let _rc=0;function confirmReset(){if(Date.now()-_rc<4000)return true;_rc=Date.now();toast(TL('Pulsa otra vez para borrar el progreso.','Tap again to erase your progress.','Toque de novo para apagar o progresso.'));return false;}
const LES_TOUR={manguito:['shoulder',0],carpo:['hand',0],rodilla:['knee',0],tobillo:['ankle',1],plexo:['cerv',1],lumbar:['disc',0],extensor:['neuro',1],suelo_f:['preg',2],corazon:['heart',0],cerebro:['brain',0],pares:['face',2],cuello:['cerv',0],torax:['resp',1],abdomen:['dig',1],gluteo:['hip',3],antebrazo:['elbow',1],mano:['hand',3],pie:['ankle',3],axila:['lymph',1]};
/* ───────── Lecciones guiadas ───────── */
let LESSONS=[],lesson=null,lstep=0,lhl=[];
/* ───── Variantes anatómicas (data/variants.json): lista en Estudiar y aviso en la ficha de la estructura ───── */
let VARS=null,VAR_BY={};
const VI=()=>LANG==='pt'?2:(LANG==='es'?0:1);
function loadVars(){if(VARS)return Promise.resolve(VARS);return fetch('data/variants.json').then(r=>r.ok?r.json():[]).then(v=>{VARS=Array.isArray(v)?v:[];VAR_BY={};for(const x of VARS)for(const en of x.en)(VAR_BY[en]=VAR_BY[en]||[]).push(x);return VARS;}).catch(()=>{VARS=[];return VARS;});}
function varShow(x){const rows=Object.values(CAT).filter(r=>x.en.includes(r[1])&&r[4]!=='insercion'&&(!r[5]||r[5]==='derecho'));const m=rows.length?findMesh(rows[0][0]):null;
  const need=[...new Set(rows.map(r=>r[4]))];Promise.all(need.map(k=>{if(SYS[k]){SYS[k].on=true;return loadSys(k);}})).then(()=>{applySystems();const mm=rows.length?findMesh(rows[0][0]):null;if(mm){select(mm,null);focusMesh(mm);setView(x.view||'ant');if(isPhone())setSheet('peek');}});}
function renderVars(){const box=$('#varBox');if(!box)return;loadVars().then(V=>{if(!V.length){box.innerHTML='';return;}const i=VI();
  box.innerHTML=`<p class="muted small">${TL('Diferencias frecuentes respecto a la anatomía «de libro»: cómo se reconocen, cuánto aparecen y por qué importan.','Common departures from “textbook” anatomy: how to recognise them, how often they occur and why they matter.','Diferenças frequentes em relação à anatomia «de livro»: como reconhecê-las, com que frequência aparecem e por que importam.')}</p><div class="chips">${V.map((x,k)=>`<button data-var="${k}">${esc(TL(...x.t))}</button>`).join('')}</div><div id="varDet"></div>`;
  box.querySelectorAll('[data-var]').forEach(b=>b.onclick=()=>{const x=V[+b.dataset.var];box.querySelectorAll('[data-var]').forEach(y=>y.setAttribute('aria-pressed',y===b));
    $('#varDet').innerHTML=`<dl class="kv" style="margin-top:8px"><dt>${TL('Qué es','What it is','O que é')}</dt><dd>${esc(TL(...x.x))}</dd><dt>${TL('Frecuencia','Frequency','Frequência')}</dt><dd>${esc(TL(...x.prev))}</dd><dt>${TL('Importancia','Why it matters','Importância')}</dt><dd>${esc(TL(...x.clin))}</dd></dl><button class="btn" id="varGo">${TL('Ver en el modelo','Show on the model','Ver no modelo')}</button>`;$('#varGo').onclick=()=>varShow(x);});});}
function varInfoBox(c){const L=VAR_BY[c.en];if(!L||!L.length)return '';const i=VI();return `<div class="card varcard"><h3>${TL('Variante anatómica','Anatomical variant','Variante anatômica')}</h3>${L.map(x=>`<p><b>${esc(TL(...x.t))}</b> · <span class="muted small">${esc(TL(...x.prev))}</span><br><span class="small">${esc(TL(...x.x))} ${esc(TL(...x.clin))}</span></p>`).join('')}</div>`;}
function renderLessons(){
  const box=$('#lecBox');
  if(!lesson){const AORD=[['Osteología','Osteology','Osteologia','Ostéologie','Osteologie'],['Artrología','Arthrology','Artrologia','Arthrologie'],['Miología','Myology','Miologia','Myologie'],['Neuroanatomía','Neuroanatomy','Neuroanatomia','Neuroanatomie'],['Esplacnología','Splanchnology','Esplancnologia','Splanchnologie'],['Angiología','Angiology','Angiologia','Angiologie'],['Valoración clínica','Clinical assessment','Avaliação clínica','Évaluation clinique','Klinische Untersuchung'],['Desarrollo motor','Motor development','Desenvolvimento motor','Développement moteur','Motorische Entwicklung']];
    const gi=a=>{const k=AORD.findIndex(x=>x.includes(a));return k<0?99:k;};const groups={};LESSONS.forEach((l,i)=>{const g=l.a||TL('Otras','Other','Outras');(groups[g]=groups[g]||[]).push([l,i]);});
    const LROW=(l,i)=>`<div class="lesson"><div><b>${esc(l.t)}</b><span class="muted small">${esc(l.r)} · ${l.steps.length} ${TL('pasos','steps','passos')}${l.obj?' · '+(Array.isArray(l.q)?l.q.length:1)+' '+TL('preguntas','questions','perguntas'):''}${PROG.les[l.id||l.t]?` · <span class="ok">✓ ${PROG.les[l.id||l.t].best}/${PROG.les[l.id||l.t].n}</span>`:''}</span></div><div class="row" style="gap:6px;flex-wrap:nowrap">${LES_TOUR[l.id]&&TOURS[LES_TOUR[l.id][0]]?`<button class="btn" data-ltour="${LES_TOUR[l.id].join('|')}" title="${esc(TL('Ver la fisiología en acción','See physiology in action','Ver a fisiologia em ação'))}" style="padding:6px 9px">${TOURS[LES_TOUR[l.id][0]].ic}</button>`:''}<button class="btn pri" data-les="${i}">Empezar</button></div></div>`;
    box.innerHTML=`<div class="view"><p class="muted small">${TL('Lecciones por asignatura: cada una empieza con sus objetivos, muestra en el modelo solo lo que explica y termina con un examen de 5 preguntas. Lo que falles pasa al repaso espaciado.','Lessons by subject: each one starts with its objectives, shows on the model only what it explains and ends with a 5-question quiz. What you miss goes to spaced review.','Lições por disciplina: cada uma começa com seus objetivos, mostra no modelo só o que explica e termina com uma prova de 5 perguntas. O que errar vai para a revisão espaçada.')}</p>${Object.keys(groups).sort((a,b)=>gi(a)-gi(b)).map((g,k)=>`<details class="lgrp"${k===0?' open':''}><summary><b>${esc(g)}</b> <span class="muted small">${groups[g].length}</span></summary>${groups[g].map(([l,i])=>LROW(l,i)).join('')}</details>`).join('')}</div>`;
    box.querySelectorAll('[data-ltour]').forEach(b=>b.onclick=()=>{const [t,k]=b.dataset.ltour.split('|');if(isPhone())setSheet('peek');phyStart(t,+k);});
    box.querySelectorAll('[data-les]').forEach(b=>b.onclick=()=>{lesson=LESSONS[+b.dataset.les];lstep=0;if(lesson.body&&BODY!==lesson.body)setBody(lesson.body);else if(!lesson.body&&BODY==='vh')setBody('m');showStep();});return;}
  const n=lesson.steps.length;
  if(lstep>=n){const QS=Array.isArray(lesson.q)?lesson.q:[lesson.q];let ok=0,done=0;
    box.innerHTML=`<div class="view"><div class="steps">${lesson.steps.map(()=>'<i class="on"></i>').join('')}</div><h3>${esc(lesson.t)} · ${TL('examen','quiz','prova')}</h3>${QS.map((q,j)=>`<div class="lq" data-q="${j}"><h2>${esc(q.p)}</h2><div>${q.o.map((o,i)=>`<button class="opt" data-o="${i}">${esc(o)}</button>`).join('')}</div><p class="small qres"></p></div>`).join('')}<p id="qRes" class="small"></p><div class="row"><button class="btn" id="lBack">Volver al último paso</button><button class="btn pri" id="lExit">Terminar lección</button></div></div>`;
    box.querySelectorAll('.lq').forEach(w=>{const q=QS[+w.dataset.q];w.querySelectorAll('[data-o]').forEach(b=>b.onclick=()=>{const i=+b.dataset.o;w.querySelectorAll('[data-o]').forEach(x=>{x.disabled=true;if(+x.dataset.o===q.a)x.classList.add('ok');});if(i!==q.a){b.classList.add('bad');if(q.en){try{SRS['id:'+q.en]={b:0,due:Date.now()};store.set('srs',SRS);w.dataset.srs='1';}catch(_){}}}else ok++;done++;
      w.querySelector('.qres').textContent=i===q.a?TL('Correcto.','Correct.','Correto.'):TL('La respuesta correcta está marcada en verde.','The correct answer is marked in green.','A resposta correta está marcada em verde.')+(w.dataset.srs?' '+TL('Añadida al repaso espaciado.','Added to spaced review.','Adicionada à revisão espaçada.'):'');if(done===QS.length)progMark('les',lesson.id||lesson.t,ok,QS.length);if(QS.length>1&&done===QS.length)$('#qRes').innerHTML=`<b>${TL('Resultado','Result','Resultado')}: ${ok} ${TL('de','of','de')} ${QS.length}</b>`;});});
    $('#lBack').onclick=()=>{lstep=n-1;showStep();};$('#lExit').onclick=exitLesson;return;}
  const st=lesson.steps[lstep];
  box.innerHTML=`<div class="view"><div class="steps">${lesson.steps.map((_,i)=>`<i class="${i<=lstep?'on':''}"></i>`).join('')}</div>
    <h3>${esc(lesson.t)} · ${TL('paso','step','passo')} ${lstep+1} ${TL('de','of','de')} ${n}</h3>${lstep===0&&lesson.obj?`<div class="card lobj"><h3>${TL('Al terminar sabrás','By the end you will be able to','Ao terminar você saberá')}</h3><ul>${lesson.obj.map(o=>`<li>${esc(o)}</li>`).join('')}</ul></div>`:''}<h2>${esc(st.t)}</h2><p>${esc(st.x)}</p>
    <div class="card"><h3>En pantalla</h3><div style="display:flex;flex-direction:column;gap:4px">${[...new Set(st.show)].map(en=>{const r=Object.values(CAT).find(x=>x[1]===en&&x[4]!=='insercion'&&(!x[5]||x[5]==='derecho'))||Object.values(CAT).find(x=>x[1]===en);return r?`<button class="link small" data-goto="${r[0]}">${esc(nameL(r))}</button>`:'';}).join('')}</div></div>
    <div class="row"><button class="btn" id="lPrev" ${lstep?'':'disabled'}>Paso anterior</button><button class="btn pri" id="lNext">${lstep===n-1?TL('Examen final','Final quiz','Prova final'):TL('Siguiente','Next','Próximo')}</button><button class="btn" id="lExit">Salir</button><button class="btn" id="lPrint" title="${TL('Imprimir o guardar en PDF','Print or save as PDF','Imprimir ou salvar em PDF')}">🖨 ${TL('Imprimir / PDF','Print / PDF','Imprimir / PDF')}</button></div></div>`;
  {const pb=box.querySelector('#lPrint');if(pb)pb.onclick=()=>printLesson(lesson);}
  box.querySelectorAll('[data-goto]').forEach(b=>b.onclick=()=>{const m=findMesh(b.dataset.goto);if(m){select(m,null);focusMesh(m);showTab('lec');}});
  $('#lPrev').onclick=()=>{lstep--;showStep();};$('#lNext').onclick=()=>{lstep++;showStep();};$('#lExit').onclick=exitLesson;
}
function clearLessonHl(){lhl.forEach(m=>{m.userData.hint=false;refreshState(m);});lhl=[];}
async function showStep(){
  renderLessons();renderActbar();clearLessonHl();if(!lesson||lstep>=lesson.steps.length) return;
  const st=lesson.steps[lstep];
  const rows=Object.values(CAT).filter(r=>st.show.includes(r[1])&&sexOk(r[4])&&(lesson.both||!r[5]||r[5]==='derecho'));
  const need=[...new Set(rows.map(r=>r[4]))];
  await Promise.all(need.map(k=>{SYS[k].on=true;if(SYS[k].op<.3)SYS[k].op=1;return loadSys(k);}));
  if(!lesson||lesson.steps[lstep]!==st) return;
  SYS.oseo.on=true;setXray(false);
  {const cu=st.cut||null;if(cu||lesson.cutUsed){for(const k in PLANES){PLANES[k].cut=!!(cu&&cu.p===k);PLANES[k].show=false;if(cu&&cu.p===k)PLANES[k].pos=cu.pos;}updatePlanes();renderPlanes();}if(cu)lesson.cutUsed=true;}
  isoOnly=!!(lesson.only||st.only);isoSet=new Set(rows.map(r=>r[0]));patchFocus=null;applySystems();renderSysList();
  const box=new THREE.Box3();
  for(const r of rows){const m=findMesh(r[0]);if(!m)continue;if(r[4]!=='oseo'||rows.every(x=>x[4]==='oseo')){m.userData.hint=true;refreshState(m);lhl.push(m);}m.geometry.computeBoundingBox();box.union(m.geometry.boundingBox);}
  if(!box.isEmpty()){const sz=box.getSize(new V3()).length();focusOn(box.getCenter(new V3()),Math.max(0.35,sz*2.1));}
  setView(st.view||'ant');
}
function exitLesson(){clearLessonHl();isoOnly=false;if(lesson&&lesson.cutUsed){for(const k in PLANES)PLANES[k].cut=false;lesson.cutUsed=false;updatePlanes();renderPlanes();}lesson=null;isoSet=null;applySystems();renderLessons();}
$('#xrayBtn').onclick=()=>setXray(!xray);$('#liteChk').onchange=e=>{store.set('liteUser',true);setLite(e.target.checked);};setLite(lite);
/* Teclado: flechas giran, +/− acercan, 1–6 vistas, X rayos X, E estudio, Esc deselecciona, / busca */
document.addEventListener('keydown',e=>{const t=e.target;if(t&&(/INPUT|TEXTAREA|SELECT/.test(t.tagName)||t.isContentEditable))return;if(e.ctrlKey||e.metaKey||e.altKey)return;
  const k=e.key;let hit=true;
  if(k==='ArrowLeft')orb.T.th-=0.25;else if(k==='ArrowRight')orb.T.th+=0.25;else if(k==='ArrowUp')orb.T.ph=Math.max(0.1,orb.T.ph-0.2);else if(k==='ArrowDown')orb.T.ph=Math.min(Math.PI-0.1,orb.T.ph+0.2);
  else if(k==='+'||k==='=')orb.T.r=Math.max(0.15,orb.T.r*0.82);else if(k==='-'||k==='_')orb.T.r=Math.min(12,orb.T.r/0.82);
  else if('123456'.includes(k)&&k.length===1)setView(['ant','post','latd','lati','sup','inf'][+k-1]);
  else if(k==='x'||k==='X')setXray(!xray);else if(k==='e'||k==='E')setStudio(!studio);else if(k==='Escape')select(null);else if(k==='/'){$('#q').focus();}else if(k==='f'||k==='F'){$('#fsBtn').click();}else hit=false;
  if(hit)e.preventDefault();});$('#studioBtn').onclick=()=>setStudio(!studio);if(store.get('studio',!lite))setStudio(true);

