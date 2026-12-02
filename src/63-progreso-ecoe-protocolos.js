/* ───── Guardar y cargar el progreso en un archivo (sin cuentas ni servidor) ───── */
(()=>{const ex=$('#progExp'),ib=$('#progImpB'),inp=$('#progImp');if(!ex||!inp)return;
  ex.onclick=()=>{const data={};try{for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(/^corpus/.test(k))data[k]=localStorage.getItem(k);}}catch(e){}
    const blob=new Blob([JSON.stringify({app:'corpus-atlas',v:1,fecha:new Date().toISOString(),data},null,1)],{type:'application/json'});
    const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='corpus-progreso-'+new Date().toISOString().slice(0,10)+'.json';document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove();},1500);
    try{toast(TL('Progreso guardado en tu carpeta de descargas.','Progress saved to your downloads folder.','Progresso salvo na sua pasta de downloads.'));}catch(e){}};
  ib.onclick=()=>inp.click();
  inp.onchange=()=>{const f=inp.files&&inp.files[0];inp.value='';if(!f)return;const r=new FileReader();r.onload=()=>{let o=null;try{o=JSON.parse(r.result);}catch(e){}
    if(!o||o.app!=='corpus-atlas'||!o.data||typeof o.data!=='object'){try{toast(TL('Ese archivo no es un progreso de Corpus.','That file is not a Corpus progress file.','Esse arquivo não é um progresso do Corpus.'));}catch(e){}return;}
    if(!confirm(TL('¿Reemplazar el progreso de este dispositivo por el del archivo?','Replace this device’s progress with the one in the file?','Substituir o progresso deste dispositivo pelo do arquivo?')))return;
    try{const del=[];for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(/^corpus/.test(k))del.push(k);}del.forEach(k=>localStorage.removeItem(k));
      for(const k in o.data)if(/^corpus/.test(k)&&typeof o.data[k]==='string')localStorage.setItem(k,o.data[k]);}catch(e){}
    location.reload();};r.readAsText(f);};})();
/* ───── Práctica ECOE (examen clínico objetivo estructurado): circuito de estaciones cronometradas, sin conexión ─────
   Estaciones: identificar una estructura, medir con el goniómetro, dermatoma, músculo clave, caso clínico y kinesiología. */
const ECOE={on:false,st:[],i:0,t:0,dur:90,n:6,timer:0,ans:null};
(()=>{const st=$('#stage');const box=document.createElement('div');box.id='ecoeBox';box.className='ecoebox';box.hidden=true;st.appendChild(box);ECOE.box=box;})();
const ecoeL=a=>TL(a[0],a[1],a[2]),shuf=a=>a.map(x=>[Math.random(),x]).sort((p,q)=>p[0]-q[0]).map(x=>x[1]);
function ecoeMk(kind){
  if(kind==='ident'){const ms=meshes.filter(m=>m.visible&&!sinId(m.userData.c)&&BS(m.userData.sys)==='muscular'&&sexOk(m.userData.sys)&&(!m.userData.c.side||m.userData.c.side==='derecho')&&Object.values(CAT).some(r=>r[1]===m.userData.c.en));
    const big=ms.filter(m=>{m.geometry.computeBoundingSphere();return m.geometry.boundingSphere.radius>0.06&&!/intercostal|subcostal|levator costarum|transversus thoracis/i.test(m.userData.c.en);});if(big.length<8)return null;
    const m=big[Math.floor(Math.random()*big.length)],c0=m.geometry.boundingSphere.center;const near=big.filter(x=>x!==m&&x.userData.c.en!==m.userData.c.en).sort((a,b)=>a.geometry.boundingSphere.center.distanceTo(c0)-b.geometry.boundingSphere.center.distanceTo(c0)).slice(0,8);
    const nm=x=>{const r=Object.values(CAT).find(r=>r[1]===x.userData.c.en);return r?nameL(r):x.userData.c.en;};const ds=[...new Set(shuf(near).map(nm))].filter(n=>n!==nm(m)).slice(0,3);if(ds.length<3)return null;
    const o=shuf([nm(m),...ds]);return {kind,q:TL('¿Qué músculo está resaltado?','Which muscle is highlighted?','Qual músculo está destacado?'),o,a:o.indexOf(nm(m)),m};}
  if(kind==='gonio'){const J=ROM.filter(j=>['hombro','muneca','cadera','rodilla','tobillo'].includes(j.id)&&j.moves.some(m=>m.gon&&m.gon[1]&&(m.u||'°')==='°'));const j=J[Math.floor(Math.random()*J.length)],mv=shuf(j.moves.filter(m=>m.gon&&m.gon[1]))[0];
    return {kind,j,mv,a:Math.round(mv.max*(0.3+Math.random()*0.6)),q:TL(`Mide con el goniómetro: ${j.n}, ${mv.n.toLowerCase()}. Colócalo tú y entrega tu lectura.`,`Measure with the goniometer: ${j.n}, ${mv.n.toLowerCase()}. Place it yourself and submit your reading.`,`Meça com o goniômetro: ${j.n}, ${mv.n.toLowerCase()}. Posicione-o você mesmo e entregue sua leitura.`)};}
  if(kind==='derm'){const P=shuf(ASIA_PTS.filter(p=>p[0]!=='S4-5'))[0],lv=P[0],all=ASIA_PTS.map(p=>p[0]);const k=all.indexOf(lv);const ds=shuf(all.filter((x,i)=>x!==lv&&Math.abs(i-k)<=4)).slice(0,3);const o=shuf([lv,...ds]);
    return {kind,lv,o,a:o.indexOf(lv),q:TL('¿Qué dermatoma explora el punto sensitivo clave marcado?','Which dermatome does the marked key sensory point test?','Qual dermátomo o ponto sensitivo-chave marcado avalia?')};}
  if(kind==='mio'){const M=shuf(ASIA_MUS)[0];const o=shuf([M[0],...shuf(ASIA_MUS.filter(x=>x!==M).map(x=>x[0])).slice(0,3)]);
    return {kind,M,o,a:o.indexOf(M[0]),q:TL('¿Qué nivel medular explora el grupo muscular resaltado (músculo clave de ASIA)?','Which spinal level does the highlighted muscle group (ASIA key muscle) test?','Qual nível medular o grupo muscular destacado (músculo-chave da ASIA) avalia?')};}
  if(kind==='caso'){if(typeof RC_CASES==='undefined'||!RC_CASES||!RC_CASES.length)return null;const c=RC_CASES[Math.floor(Math.random()*RC_CASES.length)];const idx=shuf([0,1,2,3]);
    return {kind,c,o:idx.map(i=>ecoeL(c.dx.o[i])),a:idx.indexOf(c.dx.a),q:ecoeL(c.h)+' '+TL('¿Cuál es el diagnóstico más probable?','What is the most likely diagnosis?','Qual é o diagnóstico mais provável?')};}
  if(kind==='kin'){if(typeof BIO_Q==='undefined'||!BIO_Q)return null;const L=BIO_Q.filter(q=>q.d);const q=L[Math.floor(Math.random()*L.length)];
    const o=shuf([ecoeL(q.a),...q.d[0].map((_,k)=>TL(q.d[0][k],q.d[1][k],q.d[2][k]))]);return {kind,bq:q,o,a:o.indexOf(ecoeL(q.a)),q:ecoeL(q.q)};}
  return null;}
async function ecoeShow(){const S=ECOE.st[ECOE.i];if(!S)return ecoeEnd();try{asiaClear();}catch(_){}if(ECOE.hl){ECOE.hl.userData.hint=false;refreshState(ECOE.hl);ECOE.hl=null;}if(GONI.on)setGoni(false);
  const sysOn=async(k,on)=>{const kk=Object.keys(SYS).find(x=>BS(x)===k&&sexOk(x));if(!kk)return;SYS[kk].on=on;if(on&&SYS[kk].state!=='loaded')await loadSys(kk);if(on)SYS[kk].op=1;};
  if(S.kind==='ident'||S.kind==='gonio'){await sysOn('piel',false);await sysOn('muscular',true);applySystems();renderSysList();}
  if(S.kind==='ident'){resetActivity();showTab('sistemas');S.m.userData.hint=true;refreshState(S.m);ECOE.hl=S.m;focusMesh(S.m);}
  else if(S.kind==='gonio'){resetActivity();curJ=S.j;curM=S.mv;angle=S.a;GONI.quiz={a:S.a};if(currentTab!=='mov')showTab('mov');renderROM();try{applyPose();updateReadout();}catch(_){}
    try{setView(S.mv.pl==='sag'?(romSide==='L'?'lati':'latd'):S.mv.pl==='fro'?'ant':'sup');}catch(_){}setTimeout(()=>{try{$('#focusJ').click();}catch(_){}setGoni(true);},80);}
  else if(S.kind==='derm'){await asiaShowPts(S.lv,true);}
  else if(S.kind==='mio'){await asiaShowMus(S.M[2],/S1|C7/.test(S.M[0])?'post':'ant',true);}
  if(isPhone())setSheet('peek');ECOE.ans=null;ECOE.t=ECOE.dur;ecoeRender();clearInterval(ECOE.timer);
  ECOE.timer=setInterval(()=>{ECOE.t--;const b=ECOE.box.querySelector('.ecoebar i');if(b)b.style.width=Math.max(0,ECOE.t/ECOE.dur*100)+'%';const tt=ECOE.box.querySelector('#ecoeT');if(tt)tt.textContent=Math.max(0,ECOE.t)+' s';
    if(ECOE.t<=0){clearInterval(ECOE.timer);if(ECOE.ans==null)ecoeAnswer(-1);}},1000);}
function ecoeAnswer(v){const S=ECOE.st[ECOE.i];if(ECOE.ans!=null)return;clearInterval(ECOE.timer);
  if(S.kind==='gonio'){const r=v<0?null:v,d=r==null?99:Math.abs(r-Math.round(romDeg(S.mv,S.a)));S.score=d<=5?1:d<=10?0.5:0;S.got=r;}else{S.score=v===S.a?1:0;S.got=v;}ECOE.ans=v;ecoeRender();}
function ecoeRender(){const b=ECOE.box,S=ECOE.st[ECOE.i];if(!ECOE.on){b.hidden=true;return;}b.hidden=false;
  const head=`<div class="row" style="justify-content:space-between;align-items:center"><b>ECOE · ${TL('estación','station','estação')} ${ECOE.i+1}/${ECOE.st.length}</b><span class="mono" id="ecoeT">${Math.max(0,ECOE.t)} s</span><button class="btn" id="ecoeX" aria-label="${TL('Salir','Exit','Sair')}">✕</button></div><div class="ecoebar"><i style="width:${Math.max(0,ECOE.t/ECOE.dur*100)}%"></i></div>`;
  let body=`<p class="small ecoeq">${esc(S.q)}</p>`;
  if(S.kind==='gonio'){body+=ECOE.ans==null?`<button class="btn pri" id="ecoeG">${TL('Entregar mi lectura','Submit my reading','Entregar minha leitura')} (<span id="ecoeGv">${GONI.on?'':'—'}</span>)</button>`
      :`<p class="small"><b>${S.got==null?TL('Sin respuesta','No answer','Sem resposta'):TL('Tu lectura','Your reading','Sua leitura')+': '+S.got+'°'}</b> · ${TL('ángulo real','true angle','ângulo real')}: <b>${Math.round(romDeg(S.mv,S.a))}°</b> · ${S.score===1?'✓':S.score?'±':'✗'}</p>`;}
  else body+=`<div class="bioopts">${S.o.map((o,j)=>`<button class="btn${ECOE.ans!=null?(j===S.a?' ok':j===ECOE.ans?' bad':''):''}" data-eo="${j}" ${ECOE.ans!=null?'disabled':''}>${esc(o)}</button>`).join('')}</div>`;
  if(ECOE.ans!=null)body+=`<button class="btn pri" id="ecoeN">${ECOE.i<ECOE.st.length-1?TL('Siguiente estación →','Next station →','Próxima estação →'):TL('Ver resultado','See result','Ver resultado')}</button>`;
  b.innerHTML=head+body;
  b.querySelector('#ecoeX').onclick=()=>ecoeStop();
  b.querySelectorAll('[data-eo]').forEach(x=>x.onclick=()=>ecoeAnswer(+x.dataset.eo));
  const g=b.querySelector('#ecoeG');if(g){const upd=()=>{const v=b.querySelector('#ecoeGv');if(v&&GONI.on)v.textContent=(document.getElementById('goniRead')||{}).textContent||'';};upd();clearInterval(ECOE.gt);ECOE.gt=setInterval(upd,400);
    g.onclick=()=>{clearInterval(ECOE.gt);const t=(document.getElementById('goniRead')||{}).textContent||'';const v=parseInt(t,10);ecoeAnswer(isNaN(v)?-1:v);};}
  const n=b.querySelector('#ecoeN');if(n)n.onclick=()=>{ECOE.i++;ecoeShow();};}
function ecoeEnd(){ecoeRestore();clearInterval(ECOE.timer);clearInterval(ECOE.gt);ECOE.on=false;ECOE.box.hidden=true;if(GONI.on)setGoni(false);GONI.quiz=null;try{asiaClear();}catch(_){}if(ECOE.hl){ECOE.hl.userData.hint=false;refreshState(ECOE.hl);ECOE.hl=null;}
  const tot=ECOE.st.reduce((a,s)=>a+(s.score||0),0);try{progMark('exam','ecoe',Math.round(tot),ECOE.st.length);}catch(_){}ECOE.last={tot,st:ECOE.st};showTab('lec');renderEcoe();const c=$('#ecoeCard');if(c)c.scrollIntoView({block:'start'});}
function ecoeStop(){ecoeRestore();clearInterval(ECOE.timer);clearInterval(ECOE.gt);ECOE.on=false;ECOE.box.hidden=true;if(GONI.on)setGoni(false);GONI.quiz=null;try{asiaClear();}catch(_){}if(ECOE.hl){ECOE.hl.userData.hint=false;refreshState(ECOE.hl);ECOE.hl=null;}}
async function ecoeStart(){try{if(typeof loadBanks==='function')await loadBanks();}catch(_){}const kinds=['ident','gonio','derm','mio','caso','kin'];const st=[];
  for(const k of shuf(kinds).concat(shuf(kinds)).slice(0,ECOE.n)){let s=null;for(let t=0;t<5&&!s;t++)s=ecoeMk(k);if(s)st.push(s);}
  ECOE.saved=Object.fromEntries(Object.keys(SYS).map(k=>[k,{on:SYS[k].on,op:SYS[k].op}]));ECOE.st=st;ECOE.i=0;ECOE.on=true;ECOE.last=null;ecoeShow();}
function ecoeRestore(){if(!ECOE.saved)return;for(const k in ECOE.saved)if(SYS[k]){SYS[k].on=ECOE.saved[k].on;SYS[k].op=ECOE.saved[k].op;}ECOE.saved=null;try{syncAllMats();}catch(_){}applySystems();renderSysList();}
const ECOE_K={ident:['Identificación','Identification','Identificação'],gonio:['Goniometría','Goniometry','Goniometria'],derm:['Dermatoma','Dermatome','Dermátomo'],mio:['Miotoma','Myotome','Miótomo'],caso:['Caso clínico','Clinical case','Caso clínico'],kin:['Kinesiología','Kinesiology','Cinesiologia']};
function renderEcoe(){const el=$('#ecoeCard');if(!el)return;
  el.innerHTML=`<p class="muted small">${TL('Un circuito de estaciones cronometradas como en el examen práctico: identificar una estructura, medir con el goniómetro, localizar un dermatoma, reconocer un músculo clave, resolver un caso y una pregunta de kinesiología.','A circuit of timed stations as in the practical exam: identify a structure, measure with the goniometer, place a dermatome, recognise a key muscle, solve a case and a kinesiology question.','Um circuito de estações cronometradas como na prova prática: identificar uma estrutura, medir com o goniômetro, localizar um dermátomo, reconhecer um músculo-chave, resolver um caso e uma pergunta de cinesiologia.')}</p>
   <div class="row" style="gap:6px;flex-wrap:wrap"><span class="small">${TL('Estaciones','Stations','Estações')}</span><div class="seg">${[6,10].map(n=>`<button data-en="${n}" aria-pressed="${ECOE.n===n}">${n}</button>`).join('')}</div>
   <span class="small">${TL('Tiempo','Time','Tempo')}</span><div class="seg">${[60,90,120].map(n=>`<button data-ed="${n}" aria-pressed="${ECOE.dur===n}">${n} s</button>`).join('')}</div></div>
   <button class="btn pri" id="ecoeGo" style="margin-top:8px">${TL('Empezar el circuito','Start the circuit','Começar o circuito')}</button>
   ${ECOE.last?`<div class="card" style="margin-top:8px"><b>${TL('Resultado','Result','Resultado')}: ${ECOE.last.tot} / ${ECOE.last.st.length}</b>${ECOE.last.st.map((s,i)=>`<p class="small" style="margin:4px 0">${s.score===1?'✓':s.score?'±':'✗'} ${i+1}. ${esc(ecoeL(ECOE_K[s.kind]))}: ${s.kind==='gonio'?`${TL('real','true','real')} ${s.a}°${s.got!=null?`, ${TL('tú','you','você')} ${s.got}°`:''}`:esc(s.o[s.a])}</p>`).join('')}</div>`:''}`;
  el.querySelectorAll('[data-en]').forEach(b=>b.onclick=()=>{ECOE.n=+b.dataset.en;renderEcoe();});
  el.querySelectorAll('[data-ed]').forEach(b=>b.onclick=()=>{ECOE.dur=+b.dataset.ed;renderEcoe();});
  el.querySelector('#ecoeGo').onclick=()=>ecoeStart();}
renderEcoe();
/* ───── Imprimir una lección (o guardarla como PDF desde el diálogo de impresión) ───── */
function printLesson(L){if(!L)return;let pa=document.getElementById('printArea');if(!pa){pa=document.createElement('div');pa.id='printArea';document.body.appendChild(pa);}
  const nm=en=>{const r=Object.values(CAT).find(x=>x[1]===en&&x[4]!=='insercion')||Object.values(CAT).find(x=>x[1]===en);return r?nameL(r):en;};
  const QS=Array.isArray(L.q)?L.q:(L.q?[L.q]:[]);
  pa.innerHTML=`<h1>${esc(L.t)}</h1><p class="pmeta">${esc(L.a||'')} · ${esc(L.r||'')} · Corpus Atlas</p>
   ${L.obj?`<h2>${TL('Objetivos','Objectives','Objetivos')}</h2><ul>${L.obj.map(o=>`<li>${esc(o)}</li>`).join('')}</ul>`:''}
   ${L.steps.map((s,i)=>`<h2>${i+1}. ${esc(s.t)}</h2><p>${esc(s.x)}</p><p class="pmeta">${TL('En el modelo','On the model','No modelo')}: ${[...new Set(s.show)].map(en=>esc(nm(en))).join(', ')}</p>`).join('')}
   ${QS.length?`<h2>${TL('Examen','Quiz','Prova')}</h2><ol>${QS.map(q=>`<li><p>${esc(q.p)}</p><ol type="a">${q.o.map(o=>`<li>${esc(o)}</li>`).join('')}</ol></li>`).join('')}</ol>
   <p class="pkey">${TL('Respuestas','Answers','Respostas')}: ${QS.map((q,i)=>`${i+1}${'abcd'[q.a]}`).join(' · ')}</p>`:''}
   <p class="pmeta">Corpus Atlas · ${TL('atlas anatómico libre','free anatomy atlas','atlas anatômico livre')} · CC BY-SA 4.0 · ftjrodriguez-arch.github.io/corpus-atlas</p>`;
  document.body.classList.add('printing');const done=()=>{document.body.classList.remove('printing');removeEventListener('afterprint',done);};addEventListener('afterprint',done);setTimeout(()=>{window.print();setTimeout(done,60000);},50);}
/* ───── Ejercicio terapéutico por patología (data/protocols.json): fases, objetivos, ejercicios animados, criterios y precauciones ───── */
let PROT=null,PROT_I=-1;
function loadProt(){if(PROT)return Promise.resolve(PROT);return fetch('data/protocols.json').then(r=>r.ok?r.json():[]).then(v=>PROT=Array.isArray(v)?v:[]).catch(()=>PROT=[]);}
function renderProt(){const el=$('#protCard');if(!el)return;loadProt().then(P=>{if(!P.length){el.hidden=true;return;}el.hidden=false;const L=a=>TL(a[0],a[1],a[2]);
  let h=`<h3>${TL('Ejercicio terapéutico por patología','Therapeutic exercise by condition','Exercício terapêutico por patologia')}</h3><p class="muted small">${TL('Fases con objetivos, ejercicios (los animados se ven en el modelo), criterios para avanzar y precauciones. Material docente: no sustituye la valoración ni la prescripción individual.','Phases with goals, exercises (animated ones play on the model), criteria to progress and precautions. Teaching material: it does not replace individual assessment and prescription.','Fases com objetivos, exercícios (os animados aparecem no modelo), critérios para avançar e precauções. Material didático: não substitui a avaliação nem a prescrição individual.')}</p>
   <div class="chips">${P.map((x,i)=>`<button data-pi="${i}" aria-pressed="${i===PROT_I}">${esc(L(x.t))}</button>`).join('')}</div>`;
  const x=P[PROT_I];
  if(x){h+=`<p class="small" style="margin-top:8px">${esc(L(x.intro))}</p>`+x.phases.map((ph,k)=>`<div class="protph"><h4>${k+1}. ${esc(L(ph.n))}</h4><p class="small"><b>${TL('Objetivos','Goals','Objetivos')}:</b> ${esc(L(ph.obj))}</p>
      ${ph.ej.map((e,j)=>`<div class="protej"><span><b>${esc(L(e.n))}</b><br><span class="muted">${esc(L(e.dos))}</span></span>${e.ct&&CTESTS.some(c=>c.id===e.ct)?`<button class="btn" data-pe="${k}:${j}" style="flex:none">${TL('Ver','Watch','Ver')}</button>`:''}</div>`).join('')}
      <p class="small"><b>${TL('Para pasar de fase','To progress','Para avançar de fase')}:</b> ${esc(L(ph.crit))}</p><p class="small"><b>${TL('Precauciones','Precautions','Precauções')}:</b> ${esc(L(ph.prec))}</p></div>`).join('')+
     `<p class="small"><b>${TL('Cuándo derivar','When to refer','Quando encaminhar')}:</b> ${esc(L(x.red))}</p><p class="small muted">${TL('Basado en','Based on','Baseado em')}: ${esc(L(x.ref))}</p>`;}
  el.innerHTML=h;
  el.querySelectorAll('[data-pi]').forEach(b=>b.onclick=()=>{PROT_I=+b.dataset.pi===PROT_I?-1:+b.dataset.pi;renderProt();});
  el.querySelectorAll('[data-pe]').forEach(b=>b.onclick=()=>{const [k,j]=b.dataset.pe.split(':').map(Number);const t=CTESTS.find(c=>c.id===P[PROT_I].phases[k].ej[j].ct);if(!t)return;
    if(currentTab!=='mov')showTab('mov');if(isPhone())setSheet('peek');Promise.resolve(ctStart(t)).then(()=>{});});});}
renderProt();
