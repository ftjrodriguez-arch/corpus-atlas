/* ───────── Búsqueda ───────── */
let SEARCH=[];
/* Siglas y nombres de uso corriente (separados por |) → nombre en inglés del catálogo; con * al final, principio del nombre */
const SIGLAS=[
 ['lca|acl',['Anterior cruciate ligament']],['lcp|pcl',['Posterior cruciate ligament']],
 ['lcl|lle|ligamento lateral externo',['Fibular collateral ligament']],
 ['lcm|lli|mcl|ligamento lateral interno',['Superficial part of tibial collateral ligament','Deep part of tibial collateral ligament']],
 ['lpaa|atfl',['Anterior talofibular ligament']],['lpap|ptfl',['Posterior talofibular ligament']],['lpc|cfl',['Calcaneofibular ligament']],
 ['atm|tmj',['Articular disc of temporomandibular joint','Articular capsule of temporomandibular joint','Lateral temporomandibular ligament']],
 ['ecm|scm',['Sternocleidomastoid muscle']],['tfl',['Tensor fasciae latae*']],['cintilla iliotibial|it band|itb',['Iliotibial tract']],
 ['ql',['Quadratus lumborum muscle']],['vmo',['Vastus medialis muscle']],
 ['aquiles|achilles',['Calcaneal tendon']],['fascia plantar|plantar fascia',['Plantar aponeurosis']],
 ['labrum',['Glenoid labrum','Acetabular labrum']],
 ['fct|tfcc|fibrocartilago triangular',['Articular disc of distal radio-ulnar joint']],
 ['ecrb',['Extensor carpi radialis brevis']],['ecrl',['Extensor carpi radialis longus']],
 ['vci|ivc',['Inferior vena cava*']],['vcs|svc',['Superior vena cava']],['aci|ica',['Internal carotid artery']],['ace|eca',['External carotid artery']],
 ['ciatica|sciatica',['Sciatic nerve']],
 ['manguito rotador|manguito de los rotadores|rotator cuff',['Supraspinatus muscle','Infraspinatus muscle','Teres minor muscle','Subscapularis muscle']]];
/* nombres del catálogo de una sigla, solo si lo escrito coincide entero con ella; si no, null */
function siglaDe(q){const k=gKey(q);for(const [a,n] of SIGLAS)if(a.split('|').includes(k))return n;return null;}
const siglaEs=(n,r)=>n.some(x=>x.endsWith('*')?r.c[1].startsWith(x.slice(0,-1)):r.c[1]===x)&&!r.c[6];
const PRI={muscular:0,oseo:1,articular:2,nervioso_periferico:3,arterial:4,venoso:5,fascia:6,bolsas:7,insercion:8};
$('#q').addEventListener('input',e=>{
  const q=norm(e.target.value.trim());const out=$('#results');
  if(q.length<2){out.hidden=true;return;}
  const seen=new Set(),all=[],sg=siglaDe(q);
  const sexS=c=>{if(BODY==='f'&&MALE_NEW.has(c[0]))return false;const mm=byId[c[0]];return !(mm&&mm.userData.fonly&&BODY!=='f');};
  for(const r of SEARCH){if((r.k.includes(q)||sg&&siglaEs(sg,r))&&sexS(r.c)){const key=r.c[2]+'|'+r.c[4]+'|'+r.c[6];if(seen.has(key))continue;seen.add(key);all.push(r);}}
  const ex=r=>{const e=norm(r.c[2]);return e===q?0:e.startsWith(q)?1:2;};
  all.sort((a,b)=>(sg?siglaEs(sg,b)-siglaEs(sg,a):0)||ex(a)-ex(b)||(PRI[a.c[4]]??9)-(PRI[b.c[4]]??9)||(a.k.startsWith(q)?0:1)-(b.k.startsWith(q)?0:1)||a.c[2].length-b.c[2].length);
  const res=all.slice(0,14).map(r=>r.c);
  out.innerHTML=res.length?'':'<p class="muted" style="padding:10px">Sin resultados. Prueba con otro nombre, en latín o en inglés.</p>';
  {const qo=gKey(e.target.value);const oh=ORG.filter(o=>[o.es,o.en,o.pt].some(n=>gKey(n).startsWith(qo)||gKey(n).includes(' '+qo))).slice(0,2);
    if(oh.length&&!res.length)out.innerHTML='';
    {const tf=qo.length>=3&&phyTourFor(qo);if(tf){const T=TOURS[tf[0]];const b=document.createElement('button');b.innerHTML=`<span><span class="muted">${TL('En acción:','In action:','Em ação:')}</span> ${esc(tN(T))} · ${esc(pTx(T.steps[tf[1]])[0])}</span><small>${T.steps.length} ${TL('pasos','steps','passos')}</small>`;b.onclick=()=>{out.hidden=true;e.target.value='';phyStart(tf[0],tf[1]);};out.appendChild(b);if(!res.length&&!oh.length)out.querySelectorAll('p').forEach(x=>x.remove());}}
    {const clr=()=>{if(!res.length&&!oh.length)out.querySelectorAll('p').forEach(x=>x.remove());};
     if(qo.length>=3&&typeof CTESTS!=='undefined'){const cs=CTESTS.filter(t=>t.n.some(n=>gKey(n).includes(qo))).slice(0,2);cs.forEach(t=>{clr();const b=document.createElement('button');b.innerHTML=`<span><span class="muted">${t.fx?TL('Movimiento funcional:','Functional movement:','Movimento funcional:'):TL('Prueba clínica:','Clinical test:','Teste clínico:')}</span> ${esc(TL(...t.n))}</span><small>${TL('animada','animated','animado')}</small>`;b.onclick=()=>{out.hidden=true;e.target.value='';showTab('mov');if(isPhone())setSheet('half');setTimeout(()=>{const x=document.querySelector(`#ctCard [data-ct="${t.id}"]`);if(x){x.click();setTimeout(()=>{const c=$('#ctCard');if(c)c.scrollIntoView({block:'start'});},60);}},80);};out.appendChild(b);});}
     if(qo.length>=4&&typeof BIO_Q!=='undefined'){const L=LEN()?1:LANG==='pt'?2:0;const bq=BIO_Q.filter(x=>gKey(x.q[L]||x.q[1]).includes(qo)||gKey(x.a[L]||x.a[1]).includes(qo)).slice(0,2);bq.forEach(x=>{clr();const b=document.createElement('button');b.innerHTML=`<span><span class="muted">${TL('Biomecánica:','Biomechanics:','Biomecânica:')}</span> ${esc(x.q[L]||x.q[1])}</span><small>${esc(TL(...BIO_R[x.r]))}</small>`;b.onclick=()=>{out.hidden=true;e.target.value='';showTab('lec');if(isPhone())setSheet('full');BIO.r=x.r;BIO.mode='list';BIO.order=[];renderBio();setTimeout(()=>{const d=document.querySelector(`#bioCard details[data-id="${x.id}"]`);if(d){d.open=true;d.scrollIntoView({block:'center'});}},100);};out.appendChild(b);});}}
    oh.forEach(o=>{const b=document.createElement('button');b.innerHTML=`<span><span class="muted">${TL('Órgano completo:','Whole organ:','Órgão inteiro:')}</span> ${esc(oT(o))}</span><small>${o.parts.length} ${TL('piezas','parts','peças')}</small>`;b.onclick=()=>{out.hidden=true;e.target.value='';showOrgan(o);};out.appendChild(b);});}
  if(cteBusca(q)){if(!res.length)out.querySelectorAll('p').forEach(x=>x.remove());const b=document.createElement('button');b.innerHTML=`<span><span class="muted">${TL('Consulta:','Reference:')}</span> ${TL('Constantes y valores normales','Vital signs and normal values')}</span><small>${TL('Estudiar','Study')}</small>`;b.onclick=()=>{out.hidden=true;e.target.value='';cteAbre();};out.appendChild(b);}
  if(GLO){const qq=gKey(e.target.value);const gh=GLO.filter(g=>g.k.split(' | ').some(n=>n.startsWith(qq))).map(g=>[(gKey(gT(g)).startsWith(qq)?0:gKey(g.t).startsWith(qq)?1:2)*100+gT(g).length,g]).sort((a,b)=>a[0]-b[0]).map(x=>x[1]).slice(0,3);
    if(gh.length&&!res.length)out.innerHTML='';
    gh.forEach(g=>{const b=document.createElement('button');b.innerHTML=`<span><span class="muted">${TL('Glosario:','Glossary:','Glossário:')}</span> ${esc(gT(g))}</span><small>${esc(gCat(g.cat))}</small>`;b.onclick=()=>{out.hidden=true;e.target.value='';gloOpenTerm(g.i);};out.appendChild(b);});}else if(!GLO_FAIL)gloLoad();
  res.forEach(r=>{const b=document.createElement('button');b.innerHTML=`<span>${esc(nameL(r))}${r[6]?` <span class="muted">(${TL(r[6],r[6]==='origen'?'origin':'insertion',r[6]==='origen'?'origem':'inserção')})</span>`:''}</span><small>${esc((n=>trText(n)??n)(SYS[r[4]]?.n||''))}${sexOf(r[4])==='vh'?'<span> · Visible Human</span>':sexOf(r[4])==='f'?'<span> · '+TL('mujer','female','feminino')+'</span>':''}</small>`;
    b.onclick=()=>{out.hidden=true;e.target.value='';goTo(r[0]);};b.dataset.est='1';out.appendChild(b);});
  /* si lo escrito coincide con el nombre de una estructura, las estructuras van primero (antes que recorridos, órganos o glosario) */
  if(res.length){const e0=norm(nameL(res[0])),e1=norm(res[0][2]);if(sg||e0.startsWith(q)||e1.startsWith(q)||e0.includes(' '+q)||e1.includes(' '+q)){const est=[...out.querySelectorAll('[data-est]')];est.reverse().forEach(x=>out.prepend(x));}}
  out.hidden=false;
});
document.addEventListener('pointerdown',e=>{if(!e.target.closest('.search'))$('#results').hidden=true;});
async function goTo(id){if(AM.on)amStop();
  let c=entry(id);if(!c)return;
  const side=romSide==='L'?'izquierdo':'derecho';
  if(c.side&&c.side!==side){const alt=Object.values(CAT).find(r=>r[1]===c.en&&r[5]===side&&r[4]===c.sys&&r[6]===c.ins);if(alt)c=entry(alt[0]);}
  if(!sexOk(c.sys))setBody(sexOf(c.sys)||'m');
  const s=SYS[c.sys];s.on=true;if(s.op<.3)s.op=1;renderSysList();await loadSys(c.sys);
  hiddenIds.delete(c.id);applySystems();
  const m=findMesh(c.id);if(!m)return;select(m,null);focusMesh(m);
  if(!['muscular','oseo','piel','fascia'].includes(BS(c.sys))&&(BODY==='vh'?SYS.f_piel.on:SYS.muscular.on)) setXray(true);
}

