/* ───────── Cámara orbital ───────── */
const orb={tgt:new V3(0,0.88,0),r:3.5,th:0.42,ph:1.45,T:{tgt:new V3(0,0.88,0),r:3.5,th:0.42,ph:1.43}};
const VIEWS={ant:[0,1.45],post:[Math.PI,1.45],latd:[-Math.PI/2,1.45],lati:[Math.PI/2,1.45],sup:[0,0.12],inf:[0,Math.PI-0.12]};
function setView(v){if(v==='reset'){orb.T.th=0.42;orb.T.ph=1.45;orb.T.r=isPhone()?3.9:3.5;orb.T.tgt.set(0,0.88,0);fitSoon(new V3(0,0.9,0),0.34,0.93);return;}
  const [th,ph]=VIEWS[v];let d=th-orb.th;d=Math.atan2(Math.sin(d),Math.cos(d));orb.T.th=orb.th+d;orb.T.ph=ph;}
$$('[data-view]').forEach(b=>b.onclick=()=>setView(b.dataset.view));
let hintDone=false;
if(window.innerWidth<600||matchMedia('(pointer:coarse)').matches) $('#hintTxt').textContent='Arrastra para girar · mantén pulsado y desliza para ver nombres · toca para identificar';
const ptrs=new Map();let downInfo=null,lastPinch=null;
cv.addEventListener('contextmenu',e=>e.preventDefault());
cv.addEventListener('pointerdown',e=>{spin=false;if(!hintDone){hintDone=true;setTimeout(()=>{if(!quiz.on&&!patchFocus)$('#hintTxt').hidden=true;},2500);}cv.setPointerCapture(e.pointerId);ptrs.set(e.pointerId,{x:e.clientX,y:e.clientY});
  if(ptrs.size===1) downInfo={x:e.clientX,y:e.clientY,moved:0,btn:e.button,shift:e.shiftKey}; else if(downInfo) downInfo.moved=99;lastPinch=null;FIT_USER=true;hovDown(e);});
cv.addEventListener('pointermove',e=>{if(!ptrs.has(e.pointerId))return;const p=ptrs.get(e.pointerId);const dx=e.clientX-p.x,dy=e.clientY-p.y;p.x=e.clientX;p.y=e.clientY;
  if(downInfo) downInfo.moved+=Math.abs(dx)+Math.abs(dy);
  if(hovMove(e))return;
  if(ptrs.size===1){ if(downInfo&&(downInfo.btn===2||downInfo.shift)) pan(dx,dy); else {orb.T.th-=dx*0.008;orb.T.ph=Math.min(Math.PI-0.05,Math.max(0.05,orb.T.ph-dy*0.008));} }
  else if(ptrs.size===2){const [a,b]=[...ptrs.values()];const d=Math.hypot(a.x-b.x,a.y-b.y),mx=(a.x+b.x)/2,my=(a.y+b.y)/2;
    if(lastPinch){orb.T.r=Math.min(12,Math.max((typeof VIS!=='undefined'&&VIS.on)?0.008:0.12,orb.T.r*lastPinch.d/d));if(EXPL){orb.T.th-=(mx-lastPinch.mx)*0.008;orb.T.ph=Math.min(Math.PI-0.05,Math.max(0.05,orb.T.ph-(my-lastPinch.my)*0.008));}else pan(mx-lastPinch.mx,my-lastPinch.my);}lastPinch={d,mx,my};}
});
const endPtr=e=>{if(!ptrs.has(e.pointerId))return;if(hovUp(e))return;ptrs.delete(e.pointerId);if(ptrs.size<2)lastPinch=null;
  if(ptrs.size===0&&downInfo&&downInfo.moved<7&&downInfo.btn===0) pick(e.clientX,e.clientY);if(ptrs.size===0)downInfo=null;};
cv.addEventListener('pointerup',endPtr);cv.addEventListener('pointercancel',e=>{ptrs.delete(e.pointerId);downInfo=null;});
let _whT=0,_whP=null;
cv.addEventListener('wheel',e=>{e.preventDefault();FIT_USER=true;
  let dy=e.deltaY*(e.deltaMode===1?33:e.deltaMode===2?400:1);dy=Math.max(-240,Math.min(240,dy));
  const f=Math.exp(dy*(e.ctrlKey?0.01:0.0024));/* ≈21 % por muesca de ratón; pellizco de trackpad suave */
  const r0=orb.T.r,r1=Math.min(12,Math.max((typeof VIS!=='undefined'&&VIS.on)?0.008:0.12,r0*f));
  if(r1<r0){const now=performance.now();
    if(now-_whT>140||!_whP){_whT=now;let h=null;try{h=typeof hitAt==='function'?hitAt(e.clientX,e.clientY):null;}catch(_){}
      if(h)_whP=h.point.clone();else{const r=cv.getBoundingClientRect();ray.setFromCamera(new THREE.Vector2(((e.clientX-r.left)/r.width)*2-1,-((e.clientY-r.top)/r.height)*2+1),camera);
        const n=camera.getWorldDirection(new V3());const pl=new THREE.Plane().setFromNormalAndCoplanarPoint(n,orb.T.tgt);const p=new V3();_whP=ray.ray.intersectPlane(pl,p)?p:null;}}
    if(_whP)orb.T.tgt.lerp(_whP,Math.min(0.6,1-r1/r0));}
  else _whP=null;
  orb.T.r=r1;},{passive:false});
function pan(dx,dy){const right=new V3().setFromMatrixColumn(camera.matrix,0),up=new V3().setFromMatrixColumn(camera.matrix,1);const k=orb.r*0.0011;orb.T.tgt.addScaledVector(right,-dx*k).addScaledVector(up,dy*k);}
function focusOn(v,r){orb.T.tgt.copy(v);orb.T.r=r;}
function focusMesh(m){m.updateMatrixWorld(true);try{fitMeshes([m]);return;}catch(e){}const bb=new THREE.Box3().setFromObject(m),s=bb.getBoundingSphere(new THREE.Sphere());focusOn(s.center.clone(),Math.max(0.3,s.radius*5.4));}/* v159: mismo encuadre que al seleccionar (descuenta barras y tarjeta) */

/* ───────── Selección ───────── */
const ray=new THREE.Raycaster();let selected=null;
function visibleDeep(o){while(o){if(!o.visible)return false;o=o.parent;}return true;}
function pick(cx,cy){
  if(typeof MQ!=='undefined'&&MQ){mqAnswer(cx,cy);return;}
  const r=cv.getBoundingClientRect();const ndc=new THREE.Vector2(((cx-r.left)/r.width)*2-1,-((cy-r.top)/r.height)*2+1);
  ray.setFromCamera(ndc,camera);kpPick(ray);
  const cand=meshes.filter(m=>visibleDeep(m)&&m.material.opacity>0.04);
  const hc=clipArr.length?capHit(ndc):null;/* v172: en la superficie del corte, la pieza que se ve */
  const hits=hc?[hc]:ray.intersectObjects(cand,false).filter(h=>clipArr.every(pl=>pl.distanceToPoint(h.point)>=-0.0005));
  if(typeof AM!=='undefined'&&AM.on&&AM.sec==='pz'){const q=pinDotAt(cx,cy);if(q){amPzTap(q.m);return;}/* v173 (AUDITORIA10): un punto sin caja se toca en un radio de ~22 px (teléfono) o 10 px (escritorio), antes de buscar la malla de debajo */const h=hits.find(x=>AM.pz.off.has(x.object));if(h)amPzTap(h.object);return;}/* v173: en el taller de piezas, tocar una pieza abre su ficha */
  if(!hits.length){if(!quiz.on&&!exam.on)select(null);return;}
  if(pinMode&&!exam.on&&!quiz.on){addPin(hits[0].object,kpW2L(hits[0].object,hits[0].point.clone()));return;}
  if(exam.on){examPick(hits[0].object);return;}
  if(quiz.on){quizAnswer(hits[0].object);return;}
  select(hits[0].object,hits[0].point);
}
const SEMI=/omentum|^Palmar aponeurosis$|^Plantar aponeurosis$|^Articular capsules? of|^Pubic symphysis$|Synovial membrane|^Frenula capsulae$/i;
const MEMB=/^(Pleura|Spinal dura|Pericardium|Peritoneum)$|cornea|conjunctiva|aqueous|vitreous|tear film|anterior chamber|posterior chamber/i;
function setState(m,st){m.userData.state=st;m.material=matFor(m.userData.sys,m.userData.c.ins,st===''&&MEMB.test(m.userData.c.en)?'memb':st===''&&SEMI.test(m.userData.c.en)?'semi':st);}
function refreshState(m){const u=m.userData;const st=u.sel&&u.ghost?'ghost':u.sel?'sel':u.wk?'pc12b4cb':u.hint?(u.pzh?'pzh':'hint'):u.ex?u.ex:u.lv>0.05?'lv'+Math.min(5,1+Math.floor(u.lv*5)):u.sq?'sq':u.ag?'ag':u.an?'an':'';if(st!==u.state) setState(m,st);}
function select(m,point){
  if(m&&typeof PCR!=='undefined'&&PCR.on&&pcrPick(m))return;/* B11.8: con los pares craneales abiertos, tocar un nervio elige su par */
  if(m&&typeof WIL!=='undefined'&&WIL.on&&wilPick(m))return;
  if(m&&typeof VIS!=='undefined'&&VIS.on&&visPick(m,point))return;
  if(m&&typeof CAL!=='undefined'&&CAL.on&&calPick(m,point))return;/* B11.2: con el cuerpo calloso abierto, tocar una pieza muestra su ficha *//* B12.5: con la visión abierta, tocar una pieza muestra su ficha o corta la vía */
  if(m&&typeof COR!=='undefined'&&COR.on&&corPick(m))return;/* B12.1: con el corazón abierto, tocar una pieza muestra su ficha */
  if(m&&typeof ENC!=='undefined'&&ENC.on&&encPick(m))return;/* B11.1: con las partes del encéfalo abiertas, tocar una pieza muestra su ficha o responde a la pregunta *//* B11.9: con el polígono de Willis abierto, tocar una arteria muestra su territorio u ocluye */
  if(m&&!INFO_REQ)loadInfoMain();
  stopTools();clearLm();
  if(selected){selected.m.userData.sel=false;selected.m.userData.ghost=false;refreshState(selected.m);}
  if((patchFocus||isoSet)&&!lesson&&!SOLO){patchFocus=null;isoSet=null;applySystems();}
  selected=null;
  if(!m){renderInfo();renderActbar();return;}
  m.userData.sel=true;refreshState(m);
  const local=point?kpW2L(m,point.clone()):(m.geometry.computeBoundingSphere(),m.geometry.boundingSphere.center.clone());
  selected={m,local};tagLabel.el.textContent=label(m.userData.c);
  $('#hintTxt').hidden=true;renderActbar();
  renderInfo();
  if(gloBusy)return;
  if(window.innerWidth<880||currentTab!=='mov') showTab('estr');
}
function findMesh(id){return byId[id];}

function patchesFor(c){
  const own=[mnorm(c.en),mnorm(parentName(c.en))],com=EX.oi&&EX.oi.zonas[c.en]||[],/* zonas de un tendón común (EX.oi) */
   Z=Object.values(CAT).filter(r=>r[4]==='insercion'&&(!c.side||!r[5]||r[5]===c.side)&&(com.includes(r[1])||com.includes(r[0])||own.includes(mnorm(r[1]))||own.includes(mnorm(parentName(r[1])))));
  /* v178: fuera las de las cabezas hermanas (se quedan las suyas, las del músculo entero y las comunes) y las que están mal situadas (EX.oi.fuera: flexor corto del dedo gordo, por rehacer) */
  return Z.filter(r=>!(EX.oi&&EX.oi.fuera.includes(r[0]))&&(com.includes(r[1])||com.includes(r[0])||own.includes(mnorm(r[1]))||mnorm(parentName(r[1]))===own[0])).map(r=>r[0]);
}
function row(k,v){return v?`<dt>${k}</dt><dd>${esc(v)}</dd>`:'';}
function renderInfo(){
  const box=$('#infoBox');
  if(!selected){box.innerHTML='<div class="view"><div class="empty">Toca una estructura del modelo o búscala arriba para ver su ficha: nombre oficial en español y latín, origen, inserción, inervación, irrigación, acción, prueba muscular y relevancia clínica.</div>'+aiCard()+'</div>';bindAi(box);return;}
  const m=selected.m,c=m.userData.c,s=SYS[m.userData.sys],inf=infoFor(c);
  let body='';
  if(inf&&inf.kind==='mus'){const d=inf.d;
    body=`<dl class="kv">${row('Origen',d.origen)}${row('Inserción',d.insercion)}${row('Inervación',d.inervacion)}${row('Irrigación',d.irrigacion)}${row('Acción',d.accion)}</dl>`+(d.clinica?`<div class="note"><h3>Relevancia clínica</h3><p>${esc(d.clinica)}</p></div>`:'');}
  else if(inf&&inf.kind==='lig'){const d=inf.d;
    body=`<dl class="kv">${row('Tipo',d.tipo)}${row('Articulación',d.articulacion)}${row(TL('Une','Connects','Une'),d.une)}${row('Función',d.funcion)}</dl>`+(d.clinica?`<div class="note"><h3>Relevancia clínica</h3><p>${esc(d.clinica)}</p></div>`:'');}
  else if(inf&&inf.kind==='bone'){const d=inf.d;
    body=`<p>${esc(d.descripcion||'')}</p><dl class="kv">${row('Tipo',d.tipo)}${row(TL('Articula con','Articulates with','Articula-se com'),d.articula)}<dt class="only-pro">${TL('Palpación e imagen','Palpation and imaging','Palpação e imagem')}</dt><dd class="only-pro">${esc(d.referencias||'—')}</dd></dl>`+(d.clinica?`<div class="note"><h3>Relevancia clínica</h3><p>${esc(d.clinica)}</p></div>`:'');}
  else if(inf&&inf.kind==='gen'){const d=inf.d,t=norm((inf.es||d).tipo||'');
    const L=/vena|seno|venos/.test(t)?[TL('Se forma','Formed by','Forma-se'),'Desemboca en',TL('Tributarias','Tributaries','Tributárias'),TL('Drena','Drains','Drena')]:/arteria|arterial/.test(t)?['Nace de','Continúa como',TL('Ramas','Branches','Ramos'),TL('Irriga','Supplies','Irriga')]:/nervio|ramo|plexo|tronco|division|fasciculo|ganglio(?! linf)/.test(t)?['Origen',TL('Termina','Ends','Termina'),TL('Ramas','Branches','Ramos'),TL('Inerva','Supplies','Inerva')]:/linf/.test(t)?['Origen','Drenaje eferente',TL('Ramas','Branches','Ramos'),'Región que drena']:/tracto|via|fascicul/.test(t)?['Origen',TL('Destino','Destination','Destino'),TL('Ramas','Branches','Ramos'),'Irrigación']:['Inserción proximal','Inserción distal',TL('Ramas','Branches','Ramos'),'Relación / irrigación'];
    body=`<p>${esc(d.descripcion||'')}</p><dl class="kv">${row('Tipo',d.tipo)}${row(L[0],d.origen)}${row(L[1],d.destino)}${row(L[2],d.ramas)}${row(L[3],d.territorio)}${row('Función',d.funcion)}</dl>`+(d.clinica?`<div class="note"><h3>Relevancia clínica</h3><p>${esc(d.clinica)}</p></div>`:'');}
  else body=`<p class="muted small">${TL('Estructura del atlas. Nombre en inglés:','Atlas structure. English name:','Estrutura do atlas. Nome em inglês:')} ${esc(c.en)}.</p>`;
  body+=crossLinks(c,inf);
  const reg=EX.reg[c.id];const dep={s:TL('Superficial','Superficial','Superficial'),i:TL('Intermedio','Intermediate','Intermediário'),p:TL('Profundo','Deep','Profundo')}[EX.dep[c.id]];
  let extra=`<dl class="kv">${row('Región',reg&&trW(reg))}${dep?row('Plano muscular',dep):''}</dl>${dep?`<p class="small muted">Superficial, intermedio y profundo son una clasificación didáctica por planos de cada región; la Terminologia Anatomica no la establece.</p>`:''}`;
  if(inf&&inf.kind==='mus'){const d=inf.d;const mv=movesFor(c);
    if(d.biomecanica) extra+=`<div class="card"><h3>Función biomecánica (plano / eje)</h3><p class="small">${esc(d.biomecanica)}</p>${mv.length?`<div class="chips" style="margin-top:4px">${mv.map(([j,v],i)=>`<button data-mv="${i}">${esc(v.n)} ${esc(j.n.toLowerCase())}</button>`).join('')}</div><p class="muted" style="font-size:11.5px">Toca un movimiento para verlo en el simulador.</p>`:''}</div>`;
    if(d.prueba) extra+=`<div class="card"><h3>Prueba muscular manual</h3><p class="small">${esc(d.prueba)}</p></div>`;}
  const lms=EX.lm[c.id]||[];
  if(lms.length) extra+=`<div class="card"><h3>${TL('Accidentes óseos','Bony landmarks','Acidentes ósseos')} (${lms.length})</h3><div class="lms">${lms.map((l,i)=>`<button data-lm="${i}">${esc(lmT(l))}</button>`).join('')}</div><div class="row"><button class="btn" id="lmAll">Mostrar todos</button><button class="btn" id="lmNone">Ocultar marcas</button></div></div>`;
  extra+=gloInfoCard(c,lms);
  extra+=aiCard();
  const patches=(m.userData.sys==='muscular')?patchesFor(c):[];
  box.innerHTML=`<div class="view" style="gap:10px">
    <span class="info-sys"><span class="dot" style="background:${m.userData.sys==='insercion'?(c.ins==='origen'?'var(--orig)':'var(--ins)'):s.c}"></span>${esc(s.n)}${c.side?'<span> · '+TL('lado '+c.side,c.side==='izquierdo'?'left side':'right side',c.side==='izquierdo'?'lado esquerdo':'lado direito')+'</span>':''}</span>
    <h2>${esc((LANG==='fr'||LANG==='de')?c.es:(inf&&inf.tr&&inf.d.es)||c.es)}${c.ins?` <span class="muted" style="font-size:15px">(${TL(c.ins,c.ins==='origen'?'origin':'insertion',c.ins==='origen'?'origem':'inserção')})</span>`:''}</h2>
    ${c.la?`<p class="latin">${esc(c.la)}</p>`:''}
    ${LANG!=='es'&&!(inf&&inf.tr)?(INFO_READY?'<p class="muted small">Ficha disponible por ahora solo en español.</p>':'<p class="muted small">Cargando la ficha…</p>'):''}
    ${body}
    ${RECON.includes(c.id)?`<p class="muted small">${TL('Forma modelada, en todo o en parte, para Corpus y con medidas aproximadas. Pendiente de revisión profesional.','Shape modelled, wholly or partly, for Corpus with approximate measurements. Pending professional review.','Forma modelada, no todo ou em parte, para o Corpus e com medidas aproximadas. Pendente de revisão profissional.')}</p>`:''}
    <div class="row">${patches.length?`<button class="btn pri" id="iPatch">Ver origen e inserción</button>`:''}<button class="btn" id="iFocus">Centrar</button><button class="btn" id="iIso">Aislar</button><button class="btn" id="iHide">Ocultar</button></div>
    ${extra}
    ${refsFor(inf,c)}
    <div class="row"><button class="btn" id="iShare">Compartir esta estructura</button><button class="btn" id="iFix" title="Envía una corrección o una sugerencia sobre esta ficha o el modelo">Proponer corrección</button></div>
    <div id="revBox"></div>
    <p class="muted" style="font-size:11.5px">${TL('Término del atlas','Atlas term','Termo do atlas')}: ${esc(c.en)} · id ${esc(c.id)}</p></div>`;
  box.querySelectorAll('[data-mv]').forEach(b=>b.onclick=()=>{const [j,v]=movesFor(c)[+b.dataset.mv];curJ=j;curM=v;angle=0;if(c.side)romSide=c.side==='izquierdo'?'L':'R';showTab('mov');renderROM();setSide(romSide);});
  box.querySelectorAll('[data-lm]').forEach(b=>b.onclick=()=>{box.querySelectorAll('[data-lm]').forEach(x=>x.setAttribute('aria-pressed','false'));b.setAttribute('aria-pressed','true');showLm([lms[+b.dataset.lm]],true);});
  if(lms.length){$('#lmAll').onclick=()=>showLm(lms,false);$('#lmNone').onclick=()=>{clearLm();box.querySelectorAll('[data-lm]').forEach(x=>x.setAttribute('aria-pressed','false'));};}
  $('#iShare').onclick=()=>$('#shareBtn').click();
  $('#iFix').onclick=()=>openReview(c,inf);
  bindAi(box);
  box.querySelectorAll('[data-goto]').forEach(b=>b.onclick=()=>goTo(b.dataset.goto));
  box.querySelectorAll('[data-gterm]').forEach(b=>b.onclick=()=>gloOpenTerm(+b.dataset.gterm));
  $('#iFocus').onclick=()=>focusMesh(m);
  $('#iHide').onclick=()=>{hiddenIds.add(c.id);select(null);applySystems();};
  $('#iIso').onclick=()=>{isoSet=new Set([c.id]);applySystems();if(typeof isoView==='function')isoView(m);focusMesh(m);};
  if(patches.length) $('#iPatch').onclick=async()=>{
    const on0=SYS.insercion.on;SYS.insercion.on=true;SYS.oseo.on=true;await loadSys('insercion');if(!selected||selected.m!==m){SYS.insercion.on=on0;applySystems();return;}
    areasPon(m,patches,on0);applySystems();renderSysList();areasMira();
    $('#hintTxt').hidden=false;$('#hintTxt').textContent='Rojo: origen · azul: inserción. Pulsa Mostrar estructuras ocultas en Capas para volver al modelo completo.';};
}

/* ───────── Enlaces entre sistemas ───────── */
const expand=t=>(' '+norm(t).replace(/\bnn\.\s*/g,'nervios ').replace(/\bn\.\s*/g,'nervio ').replace(/\baa\.\s*/g,'arterias ').replace(/\ba\.\s*/g,'arteria ').replace(/\bvv\.\s*/g,'venas ').replace(/\bv\.\s*/g,'vena ').replace(/\bmm?\.\s*/g,'musculo ').replace(/[(),;:.]/g,' ').replace(/\bcubital(es)?\b/g,'ulnar$1').replace(/\bperone(o|a|os|as)\b/g,'fibular').replace(/\bdel musculo /g,'del ').replace(/\s+/g,' ')+' ');
let NAMEIDX=null;
function nameIndex(){if(NAMEIDX)return NAMEIDX;NAMEIDX={};
  for(const r of Object.values(CAT)){if(!['nervioso_periferico','arterial','venoso'].includes(r[4])||r[6])continue;const k=expand(r[2]).trim();if(k.split(' ').length<2)continue;(NAMEIDX[k]=NAMEIDX[k]||[]).push(r);}
  return NAMEIDX;}
function findNamed(text,sys){const t=expand(text);const out=[];
  for(const [k,rows] of Object.entries(nameIndex())){if(!rows.some(r=>sys.includes(r[4])))continue;
    const sing=k.replace(/^(nervio|arteria|vena)s /,'$1 ');if(t.includes(' '+k+' ')||t.includes(' '+sing+' ')||t.includes(' '+k.replace(/^(nervio|arteria|vena) /,'$1s ')+' ')) out.push([k,rows]);}
  out.sort((a,b)=>b[0].length-a[0].length);
  const keep=[];for(const o of out){if(!keep.some(x=>x[0].includes(o[0])))keep.push(o);}return keep.slice(0,3);}
function pickSide(rows,side){return (rows.find(r=>r[5]===side)||rows.find(r=>!r[5])||rows[0])[0];}
function crossLinks(c,inf){
  const links=[];
  if(inf&&inf.kind==='mus'){
    for(const [k,rows] of findNamed(inf.d.inervacion||'',['nervioso_periferico'])) links.push([TL('Nervio','Nerve','Nervo'),rows[0][2],pickSide(rows,c.side)]);
    for(const [k,rows] of findNamed(inf.d.irrigacion||'',['arterial'])) links.push([TL('Arteria','Artery','Artéria'),rows[0][2],pickSide(rows,c.side)]);}
  if(c.sys==='nervioso_periferico'||c.sys==='arterial'){
    const key=expand(c.es).trim();const field=c.sys==='arterial'?'irrigacion':'inervacion';
    const ms=Object.entries(INFO.mus).filter(([en,d])=>d[field]&&expand(d[field]).includes(' '+key+' ')).slice(0,12);
    for(const [en] of ms){const r=Object.values(CAT).find(x=>x[1]===en&&x[4]==='muscular'&&(!c.side||!x[5]||x[5]===c.side));if(r) links.push([c.sys==='arterial'?TL('Irriga','Supplies','Irriga'):TL('Inerva','Innervates','Inerva'),r[2],r[0]]);}}
  if(!links.length) return '';
  return `<div class="card"><h3>En el modelo 3D</h3><div style="display:flex;flex-direction:column;gap:4px">${links.map(([t,n,id])=>`<span class="small"><span class="muted">${t}:</span> <button class="link" data-goto="${id}">${esc(n)}</button></span>`).join('')}</div></div>`;
}

