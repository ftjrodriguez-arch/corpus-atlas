/* ───────── Casos clínicos ───────── */
const TL=(es,en,pt)=>LANG==='en'?en:LANG==='pt'?(pt||en):LANG==='es'?es:(TLX(es)??en);/* los textos nuevos solo llevan español e inglés: si falta otro idioma, inglés */
/* v160: francés/alemán. Si el texto lleva cifras (contadores), se busca la plantilla «#…{n}…» y se vuelven a poner las cifras en orden */
const TLN=/\d+(?:[.,]\d+)?/g;function TLX(es){const D=I18N&&I18N.ui[LANG];if(!D||typeof es!=='string')return undefined;const v=D[es];if(v!==undefined)return v;if(!/\d/.test(es))return undefined;const t=D['#'+es.replace(TLN,'{n}')];if(t===undefined)return undefined;const nums=es.match(TLN);let k=0;return t.replace(/\{n\}/g,()=>nums[k++]??'');}
let CASES=[],caseOn=null,CASES_ES=null,LESSONS_ES=null;const CONTENT_TR={};
async function loadContentTr(l){try{let d={les:LESSONS_ES,cas:CASES_ES};
  if(l!=='es'){d=CONTENT_TR[l];if(!d){const get=u=>fetch(u).then(r=>r.ok?r.json():null).catch(()=>null);/* lecciones en francés y alemán propias; si faltan, en inglés */
    const [a,b]=await Promise.all([(l==='fr'||l==='de')?get('data/lessons_'+l+'.json').then(x=>x||get('data/lessons_en.json')):get('data/lessons_'+LBL(l)+'.json'),(l==='fr'||l==='de')?get('data/cases_'+l+'.json').then(x=>x||get('data/cases_en.json')):get('data/cases_'+LBL(l)+'.json')]);d=CONTENT_TR[l]={les:a,cas:b};}}
  if(LANG!==l)return;
  if(d.les&&d.les.length&&!lesson){LESSONS=d.les;if(typeof renderLessons==='function')renderLessons();}
  if(d.cas&&d.cas.length&&!caseOn){CASES=d.cas;renderCases();}}catch(e){}}
function caseIds(names,side){const out=[];for(const en of names||[]){let r=Object.values(CAT).filter(x=>x[1]===en&&!x[6]&&sexOk(x[4]));
  if(!r.length)r=Object.values(CAT).filter(x=>x[1]===en&&sexOk(x[4]));
  const pick=r.filter(x=>!x[5]||x[5]===side);(pick.length?pick:r.slice(0,1)).forEach(x=>out.push(x[0]));}return out;}
function clearCase(){if(!caseOn)return;if(caseOn.cut){for(const k in PLANES)PLANES[k].cut=false;updatePlanes();renderPlanes();}isoOnly=false;tapaPon([],caseOn.tap);casoHalo(0);for(const id of caseOn.all){const m=findMesh(id);if(m){m.userData.ag=false;if(m.userData.ex===CASO_C)m.userData.ex='';if(m.renderOrder===40){m.renderOrder=0;m.material.userData.area=false;}refreshState(m);}}caseOn=null;isoSet=null;applySystems();}
async function openCase(i){const cs=CASES[i];if(!cs)return;if(cs.body&&BODY!==cs.body)setBody(cs.body);else if(!cs.body&&BODY==='vh')setBody('m');clearCase();select(null);resetActivity();
  const side=cs.side||'derecho',L=caseIds(cs.lesion,side),A=caseIds(cs.afectados,side),R=caseIds(cs.relacionados,side),all=[...new Set([...L,...A,...R])];
  const need=[...new Set(all.map(id=>CAT[id][4]))];for(const k of need){SYS[k].on=true;if(SYS[k].op<.3)SYS[k].op=1;}SYS.oseo.on=true;renderSysList();
  await Promise.all([...need,'oseo'].map(k=>loadSys(k)));
  caseOn={cs,all,les:L,afe:new Set(A),tap:new Set(),k:''};isoOnly=!!cs.solo;isoSet=new Set(all);hiddenIds.clear();
  if(cs.cut){for(const k in PLANES){PLANES[k].cut=k===cs.cut.p;PLANES[k].show=false;if(k===cs.cut.p)PLANES[k].pos=cs.cut.pos;}caseOn.cut=true;updatePlanes();renderPlanes();}
  applySystems();
  for(const id of L){const m=findMesh(id);if(m){m.userData.ex=CASO_C;refreshState(m);if(!cs.cut){m.renderOrder=40;m.material.userData.area=true;}}}syncAllMats();
  for(const id of A){if(L.includes(id))continue;const m=findMesh(id);if(m){m.userData.ag=true;refreshState(m);}}
  const box=new THREE.Box3();for(const id of (cs.foco?caseIds(cs.foco,side):[...L,...A])){const m=findMesh(id);if(m){m.geometry.computeBoundingBox();box.union(m.geometry.boundingBox);}}
  if(!box.isEmpty()){const s=box.getSize(new V3());fitSoon(box.getCenter(new V3()),Math.max(.05,Math.max(s.x,s.z)/2*1.05),Math.max(.05,s.y/2*1.05));}/* dentro de la zona libre, sin la tarjeta ni las barras */
  setView({anterior:'ant',posterior:'post',superior:'sup',inferior:'inf',lateral:side==='izquierdo'?'lati':'latd',medial:side==='izquierdo'?'latd':'lati'}[cs.camara]||'ant');
  if(!cs.cut&&!cs.solo){const P=casoMs();if(P.length)tapaGiro(P,orb.T.th,cs.camara==='medial'?.08:.5);}/* desde el lado indicado o el más cercano en el que se vea la lesión */
  renderCases(i);}

const CASE_TOUR={'radial-canal-torsion':['hand',2],'radiculopatia-c6':['cerv',2],'axilar-cuello-quirurgico':['cerv',1],'toracico-largo-escapula-alada':['cerv',1],'tunel-carpiano':['hand',0],'cubital-codo':['elbow',2],'manguito-supraespinoso':['shoulder',3],'capsulitis':['shoulder',1],'epicondilalgia-lateral':['hand',1],'de-quervain':['hand',3],'lca-triada':['knee',3],'menisco-medial':['knee',2],'femoropatelar':['knee',1],'esguince-tobillo-lateral':['ankle',1],'tendon-calcaneo':['ankle',2],'fascitis-plantar':['ankle',3],'radiculopatia-l5':['disc',2],'ciatica':['hip',3],'piramidal':['hip',3],'gluteo-medio-trendelenburg':['hip',1],'nervio-femoral':['neuro',1],'mama-axila':['lymph',1],'ictus-acm':['brain',2],'bell':['face',0],'tercer-par':['face',2],'endometriosis':['repro',2],'cintura-pelvica':['preg',0],'desgarro-perineal':['preg',2],'prolapso':['repro',2]};
const CASE_CT={'lca-triada':['lachman','pivot','valgo'],'menisco-medial':['mcmurray','apley'],'tunel-carpiano':['phalen','tinel'],'manguito-supraespinoso':['jobe','hawkins','neer'],'esguince-tobillo-lateral':['cajonT','tilt'],'tendon-calcaneo':['thompson'],'radiculopatia-l5':['lasegue'],'ciatica':['lasegue'],'radiculopatia-c6':['spurling'],'de-quervain':['finkelstein'],'gluteo-medio-trendelenburg':['trend']};
function caseCtBtns(c){const ids=CASE_CT[c.id];if(!ids||typeof CTESTS==='undefined')return '';return `<div class="small" style="margin:8px 0 4px"><b>${TL('Pruebas en el modelo','Tests on the model','Testes no modelo')}</b></div><div class="chips">${ids.map(id=>{const t=CTESTS.find(x=>x.id===id);return t?`<button data-cct="${id}">🩺 ${esc(TL(...t.n))}</button>`:'';}).join('')}</div>`;}
const CASE_TOUR2={'peroneo-comun-pie-caido':[['pgait',2],['derm',2]],'radiculopatia-l5':[['derm',4],['pgait',2]],'ciatica':[['derm',4],['pain',1]],'gluteo-medio-trendelenburg':[['pgait',1],['lev',4]],'ictus-acm':[['pgait',4]],'radiculopatia-c6':[['derm',1]],'nervio-femoral':[['derm',3]],'toracico-largo-escapula-alada':[['ans',0]].filter(()=>false),'lca-triada':[['walk',2]],'tendon-calcaneo':[['lev',1],['fib',3]],'fascitis-plantar':[['walk',4]],'menisco-medial':[['pgait',3]],'femoropatelar':[['lev',3]]};
function caseTourBtn(c){return caseTourBtnOne(c,CASE_TOUR[c.id])+(CASE_TOUR2[c.id]||[]).map(tf=>caseTourBtnOne(c,tf)).join('');}
function caseTourBtnOne(c,tf){if(!tf||!TOURS[tf[0]])return '';const T=TOURS[tf[0]];return `<button class="phystart" data-ctour="${tf[0]}|${tf[1]}" style="--c:${T.col};margin:6px 0"><span class="ic" style="background:${T.col}">${T.ic}</span><span><b>${TL('Ver la anatomía funcional','See the functional anatomy','Ver a anatomia funcional')}</b><small>${esc(tN(T))} · ${esc(pTx(T.steps[tf[1]])[0])}</small></span></button>`;}
function renderCases(open){const el=$('#caseBox');if(!el)return;
  if(open==null){el.innerHTML=`<div class="card"><h3>Casos clínicos</h3><p class="muted small">${TL('Cada caso resalta en el modelo la estructura lesionada (turquesa) y los músculos que pierden su función (naranja), con la explicación anatómica, los signos y las pruebas.','Each case highlights the injured structure (turquoise) and the muscles that lose function (orange) on the model, with the anatomical explanation, signs and tests.','Cada caso destaca no modelo a estrutura lesionada (turquesa) e os músculos que perdem a função (laranja), com a explicação anatômica, os sinais e os testes.')}</p>${CASES.map((c,i)=>`<div class="lesson"><div><b>${esc(c.titulo)}</b><span class="muted small">${esc(c.region)}</span></div><button class="btn" data-case="${i}">Abrir</button></div>`).join('')}</div>`;
    el.querySelectorAll('[data-case]').forEach(b=>b.onclick=()=>openCase(+b.dataset.case));return;}
  const c=CASES[open];const nm=en=>{const r=Object.values(CAT).find(x=>x[1]===en);return r?(entry(r[0])||{}).es||r[2]:en;};
  el.innerHTML=`<div class="card"><button class="link" id="caseBack">← Todos los casos</button><h3 style="margin-top:6px">${esc(c.titulo)}</h3>
   <p><b>${TL('Presentación.','Presentation.','Apresentação.')}</b> ${esc(c.presentacion)}</p><p><b>${TL('Anatomía.','Anatomy.','Anatomia.')}</b> ${esc(c.anatomia)}</p>
   <dl class="kv"><dt>Lesión</dt><dd>${c.lesion.map(e=>`<span class="c-les">${esc(nm(e))}</span>`).join(', ')}</dd><dt>Afectados</dt><dd>${c.afectados.map(e=>`<span class="c-afe">${esc(nm(e))}</span>`).join(', ')}</dd></dl>
   <h4 class="small" style="margin:8px 0 2px">Signos</h4><ul class="small">${c.signos.map(x=>`<li>${esc(x)}</li>`).join('')}</ul>
   <h4 class="small" style="margin:8px 0 2px">Pruebas clínicas</h4><ul class="small">${c.pruebas.map(x=>`<li>${esc(x)}</li>`).join('')}</ul>
   <p class="small"><b>${TL('Fisioterapia.','Physiotherapy.','Fisioterapia.')}</b> ${esc(c.fisioterapia)}</p>
   ${caseTourBtn(c)}${caseCtBtns(c)}
   <div class="row"><button class="btn" id="caseClose">Cerrar caso</button><button class="btn" id="caseShare">Compartir</button></div></div>`;
  el.querySelectorAll('[data-cct]').forEach(b=>b.onclick=()=>{clearCase();renderCases();showTab('mov');if(isPhone())setSheet('peek');ctStart(CTESTS.find(x=>x.id===b.dataset.cct));});
  el.querySelectorAll('[data-ctour]').forEach(b=>b.onclick=()=>{const [t,k]=b.dataset.ctour.split('|');clearCase();renderCases();if(isPhone())setSheet('peek');phyStart(t,+k);});
  $('#caseBack').onclick=()=>{clearCase();renderCases();};$('#caseClose').onclick=()=>{clearCase();renderCases();};$('#caseShare').onclick=()=>$('#shareBtn').click();}

/* ───────── Vistas guardadas ───────── */
let VIEWS_SAVED=store.get('views',[]);if(!Array.isArray(VIEWS_SAVED))VIEWS_SAVED=[];
function snapshot(name){return {n:name,cam:{t:orb.T.tgt.toArray(),r:orb.T.r,th:orb.T.th,ph:orb.T.ph},sys:Object.fromEntries(Object.entries(SYS).map(([k,v])=>[k,{on:v.on,op:v.op}])),
  planes:Object.fromEntries(Object.entries(PLANES).map(([k,p])=>[k,{pos:p.pos,show:p.show,cut:p.cut,inv:p.inv}])),hidden:[...hiddenIds]};}
function loadView(v){orb.T.tgt.fromArray(v.cam.t);orb.T.r=v.cam.r;orb.T.th=v.cam.th;orb.T.ph=v.cam.ph;
  for(const k in v.sys) if(SYS[k]){SYS[k].on=v.sys[k].on;SYS[k].op=v.sys[k].op;if(SYS[k].on) loadSys(k);}
  for(const k in v.planes) if(PLANES[k]) Object.assign(PLANES[k],{inv:false},v.planes[k]);
  hiddenIds.clear();(v.hidden||[]).forEach(h=>hiddenIds.add(h));isoSet=null;patchFocus=null;
  renderSysList();applySystems();renderPlanes();updatePlanes();}
function renderViews(){const el=$('#viewList');
  if(!VIEWS_SAVED.length){el.innerHTML='<p class="muted small" style="margin-top:6px">Aún no hay vistas guardadas.</p>';return;}
  el.innerHTML=VIEWS_SAVED.map((v,i)=>`<div class="vrow"><span>${esc(v.n)}</span><div class="row"><button class="btn" data-vload="${i}">Abrir</button><button class="link" data-vdel="${i}">Borrar</button></div></div>`).join('');
  el.querySelectorAll('[data-vload]').forEach(b=>b.onclick=()=>loadView(VIEWS_SAVED[+b.dataset.vload]));
  el.querySelectorAll('[data-vdel]').forEach(b=>b.onclick=()=>{VIEWS_SAVED.splice(+b.dataset.vdel,1);store.set('views',VIEWS_SAVED);renderViews();});}
$('#viewSave').onclick=()=>{const name=$('#viewName').value.trim()||`${TL('Vista','View','Vista')} ${VIEWS_SAVED.length+1}`;VIEWS_SAVED.unshift(snapshot(name));VIEWS_SAVED=VIEWS_SAVED.slice(0,30);store.set('views',VIEWS_SAVED);$('#viewName').value='';renderViews();};
$('#viewName').addEventListener('keydown',e=>{if(e.key==='Enter')$('#viewSave').click();});

/* ───────── Herramientas sobre la selección ───────── */
let isoOnly=false,spin=false,contraction=null;const vecGroup=new THREE.Group();scene.add(vecGroup);const extracted=new Set();
function movesFor(c){const own=[c.en,parentName(c.en)];const out=[];
  for(const j of ROM) for(const mv of j.moves){const i=mv.ag.findIndex(a=>own.includes(a)||mnorm(a)===mnorm(c.en)||mnorm(a)===mnorm(parentName(c.en)));if(i>=0)out.push([j,mv,i]);}
  return out.sort((a,b)=>a[2]-b[2]);}
function renderActbar(){const bar=$('#actbar');if(!selected||lesson){bar.hidden=true;return;}
  const c=selected.m.userData.c;bar.hidden=false;$('#actName').textContent=label(c);
  const isMus=selected.m.userData.sys==='muscular';
  $('#aVec').hidden=!isMus;$('#aJoint').hidden=!['articular','oseo'].includes(BS(selected.m.userData.sys));$('#aMove').hidden=!romForMesh(selected.m);$('#aJoint').setAttribute('aria-pressed',!!JV);$('#aCon').hidden=!isMus;$('#aAsk').hidden=!SAMPLE;
  $('#aIso').setAttribute('aria-pressed',isoOnly);$('#aExt').setAttribute('aria-pressed',extracted.has(selected.m));
  $('#aVec').setAttribute('aria-pressed',vecGroup.children.length>0);$('#aCon').setAttribute('aria-pressed',!!contraction);try{actMicro();}catch(_){}}
function stopTools(){$('#hintTxt').hidden=true;if(JV)jointOff();if(isoOnly){isoOnly=false;isoSet=null;spin=false;applySystems();}
  removeLabels('vec');
  if(vecGroup.children.length){vecGroup.clear();patchFocus=null;isoSet=null;if(selected){selected.m.userData.ghost=false;refreshState(selected.m);}applySystems();$('#legend').hidden=true;}
  if(contraction){contraction=null;angle=0;$('#conChip').hidden=true;applyPose();}}

/* ───────── Ver la articulación: huesos + todas sus partes (ligamentos, cartílagos, cápsula) etiquetadas ───────── */
let JV=null;
function jointOff(){if(!JV)return;if(JV.op!=null){const ko=Object.keys(SYS).find(x=>BS(x)==='oseo'&&sexOk(x));if(ko){SYS[ko].op=JV.op;syncAllMats();}}for(const P of JV.pins)removePin(P);isoOnly=false;isoSet=null;spin=false;$('#jointLeg').hidden=true;JV=null;applySystems();renderActbar();}
async function jointView(m){if(JV){jointOff();return;}amStop();
  for(const k of ['oseo','articular']){const kk=Object.keys(SYS).find(x=>BS(x)===k&&sexOk(x));if(kk){SYS[kk].on=true;if(SYS[kk].state!=='loaded')await loadSys(kk);}}renderSysList();
  const box=new THREE.Box3();m.geometry.computeBoundingBox();box.copy(m.geometry.boundingBox);
  const sz=box.getSize(new V3());const isBone=BS(m.userData.sys)==='oseo';const pad=isBone?0.012:Math.max(0.02,Math.min(0.04,sz.length()*0.35));box.expandByScalar(pad);
  const ok=x=>sexOk(x.userData.sys)&&!(x.userData.fonly&&BODY!=='f');const bb=x=>{x.geometry.computeBoundingBox();return x.geometry.boundingBox;};
  let parts=meshes.filter(x=>BS(x.userData.sys)==='articular'&&ok(x)&&(x===m||box.containsPoint(bb(x).getCenter(new V3()))||(bb(x).intersectsBox(box)&&bb(x).getSize(new V3()).length()<sz.length()*0.6))&&bb(x).getSize(new V3()).length()<0.3&&(x===m||!/membrane|Oblique cord/i.test(x.userData.c.en)));
  if(isBone)parts=parts.filter(x=>{const b=bb(x);return b.intersectsBox(m.geometry.boundingBox.clone().expandByScalar(0.004));});
  const pb=new THREE.Box3();for(const x of [m,...parts])pb.union(bb(x));pb.expandByScalar(0.01);
  const bones=meshes.filter(x=>BS(x.userData.sys)==='oseo'&&ok(x)&&bb(x).intersectsBox(pb));
  if(!parts.length){toast(TL('No hay ligamentos ni cartílagos modelados aquí','No ligaments or cartilage modelled here','Não há ligamentos nem cartilagens modelados aqui'));return;}
  isoOnly=true;isoSet=new Set([...parts,...bones].map(x=>x.userData.c.id));hiddenIds.clear();applySystems();
  const pins=[];const seen=new Set();const ctr=pb.getCenter(new V3());
  const sorted=parts.slice().sort((a,b)=>(a===m?-1:b===m?1:0)||bb(b).getSize(new V3()).length()-bb(a).getSize(new V3()).length());
  for(const x of sorted){const key=x.userData.c.es+'|'+x.userData.c.side;if(seen.has(key)||pins.length>=(isPhone()?6:8))continue;seen.add(key);
    const a=x.geometry.attributes.position,c=bb(x).getCenter(new V3());let best=0,bd=1e9;const st=Math.max(1,a.count/400|0);
    for(let i=0;i<a.count;i+=st){const dx=a.getX(i)-c.x,dy=a.getY(i)-c.y,dz=a.getZ(i)-c.z;const d=dx*dx+dy*dy+dz*dz-0.25*((a.getX(i)-ctr.x)**2+(a.getY(i)-ctr.y)**2+(a.getZ(i)-ctr.z)**2);if(d<bd){bd=d;best=i;}}
    const n0=PINS.length;x.userData.pinShort=true;addPin(x,new V3(a.getX(best),a.getY(best),a.getZ(best)));if(PINS.length>n0)pins.push(PINS[PINS.length-1]);}
  const ko=Object.keys(SYS).find(x=>BS(x)==='oseo'&&sexOk(x));JV={m,pins,op:ko?SYS[ko].op:null};if(isPhone())setSheet('peek');if(ko){SYS[ko].op=0.55;syncAllMats();}const r=pb.getSize(new V3()).length();focusOn(ctr,Math.max(0.2,r*2.3));$('#jointLeg').hidden=false;renderActbar();}
$('#aJoint').onclick=()=>{if(selected)jointView(selected.m);};
function romForMesh(m){if(!RIG||!m||!['articular','oseo'].includes(BS(m.userData.sys)))return null;m.geometry.computeBoundingSphere();const c=m.geometry.boundingSphere.center;let best=null,bd=0.09;
  for(const j of ROM){for(const S of (j.sided?['R','L']:[''])){const J=JOINTS[j.sided?j.node+'_'+S:j.node];if(!J)continue;const d=J.pivot.distanceTo(c);if(d<bd){bd=d;best={j,S};}}}return best;}
$('#aMove').onclick=()=>{if(!selected)return;const r=romForMesh(selected.m);if(!r)return;if(JV)jointOff();if(gait.on)setGait(false);curJ=r.j;curM=r.j.moves[0];angle=0;if(r.S)romSide=r.S;
  showTab('mov');setSide(romSide);setMvView('lig');$('#focusJ').click();if(isPhone())setSheet('peek');playing=true;playT=0;$('#play').textContent='Detener';};

const JOINTS_IDX=[
 {n:['Hombro','Shoulder','Ombro'],t:['Esférica (enartrosis)','Ball and socket','Esferoide (enartrose)'],rx:/^Glenoid labrum$/},
 {n:['Acromioclavicular','Acromioclavicular','Acromioclavicular'],t:['Plana','Plane','Plana'],rx:/^Articular disc of acromioclavicular joint$|^Acromioclavicular ligament$/},
 {n:['Codo','Elbow','Cotovelo'],t:['Bisagra + pivote','Hinge + pivot','Gínglimo + pivô'],rx:/^Annular ligament of radius$/},
 {n:['Muñeca','Wrist','Punho'],t:['Elipsoidea (condílea)','Ellipsoid (condyloid)','Elipsoide (condilar)'],rx:/^Articular disc of distal radio-ulnar joint$/},
 {n:['Cadera','Hip','Quadril'],t:['Esférica (enartrosis)','Ball and socket','Esferoide (enartrose)'],rx:/^Acetabular labrum$/},
 {n:['Rodilla','Knee','Joelho'],t:['Bisagra modificada','Modified hinge','Gínglimo modificado'],rx:/^Anterior cruciate ligament$/},
 {n:['Tobillo','Ankle','Tornozelo'],t:['Bisagra (tróclea)','Hinge','Gínglimo'],rx:/^Anterior talofibular ligament$/},
 {n:['Columna cervical','Cervical spine','Coluna cervical'],t:['Disco + carillas','Disc + facet joints','Disco + facetas'],rx:/^Intervertebral disc C5-C6$/},
 {n:['Columna lumbar','Lumbar spine','Coluna lombar'],t:['Disco + carillas','Disc + facet joints','Disco + facetas'],rx:/^Intervertebral disc L4-L5$/},
 {n:['Sacroilíaca','Sacroiliac','Sacroilíaca'],t:['Sinovial muy firme','Very stable synovial','Sinovial muito firme'],rx:/^Anterior sacro-iliac ligament$/},
 {n:['Sínfisis del pubis','Pubic symphysis','Sínfise púbica'],t:['Cartilaginosa (anfiartrosis)','Cartilaginous','Cartilagínea (anfiartrose)'],rx:/^Pubic symphysis$/},
 {n:['Temporomandibular','Temporomandibular','Temporomandibular'],t:['Bicondílea con disco','Bicondylar with disc','Bicondilar com disco'],rx:/^Articular disc of temporomandibular joint$/}];
async function openJoint(j){amStop();if(PHY.on)phyStop();if(JV)jointOff();const ka=Object.keys(SYS).find(x=>BS(x)==='articular'&&sexOk(x));if(ka&&SYS[ka].state!=='loaded'){toast(TL('Cargando articulaciones…','Loading joints…','Carregando articulações…'));await loadSys(ka);}
  const ms=meshes.filter(m=>j.rx.test(m.userData.c.en)&&sexOk(m.userData.sys)&&!(m.userData.fonly&&BODY!=='f'));const m=ms.find(m=>m.userData.c.side==='derecho')||ms[0];if(!m){toast(TL('No disponible en este modelo','Not available in this model','Não disponível neste modelo'));return;}
  if(isPhone())setSheet('peek');select(m,null);await jointView(m);}

/* Aislar: orienta la cámara hacia el lado desde el que el músculo se ve sin obstáculos */
function isoView(m){try{m.updateMatrixWorld(true);const P=m.geometry.attributes.position,n=P.count,K=Math.min(80,n),pts=[],c=new V3();
  for(let k=0;k<K;k++){const v=new V3().fromBufferAttribute(P,(k*7919+13)%n).applyMatrix4(m.matrixWorld);pts.push(v);c.add(v);}c.multiplyScalar(1/K);
  const occ=meshes.filter(o=>o!==m&&o.visible&&(()=>{let p=o.parent;while(p){if(!p.visible)return false;p=p.parent;}return true;})());
  const rc=new THREE.Raycaster(),out=new V3(c.x,0,c.z),ol=out.length();if(ol>1e-4)out.multiplyScalar(1/ol);
  const C=[];for(let i=0;i<8;i++)C.push([i*Math.PI/4,1.45]);C.push([orb.th,0.35],[0,2.75],[Math.PI,2.75]);
  /* área aparente: dispersión de los puntos en el plano perpendicular a la mirada */
  const area=d=>{const u=new V3(),w=new V3();u.crossVectors(d,Math.abs(d.y)>0.9?new V3(1,0,0):new V3(0,1,0)).normalize();w.crossVectors(d,u);let a=0,b=0,ab=0;
    for(const p of pts){const q=p.clone().sub(c),x=q.dot(u),y=q.dot(w);a+=x*x;b+=y*y;ab+=x*y;}return Math.sqrt(Math.max(0,a*b-ab*ab));};
  const R=C.map(([th,ph])=>{const d=new V3(Math.sin(ph)*Math.sin(th),Math.cos(ph),Math.sin(ph)*Math.cos(th));let free=0;
    for(const p of pts){rc.set(p.clone().addScaledVector(d,0.002),d);rc.far=3;if(!rc.intersectObjects(occ,false).length)free++;}return {th,ph,d,free:free/K,ar:area(d)};});
  const amax=Math.max(1e-9,...R.map(r=>r.ar));let best=null;
  for(const r of R){const sc=r.free+0.5*r.ar/amax+0.2*(ol>1e-4?out.dot(r.d):0)+0.04*Math.cos(r.th)-(r.ph!==1.45?0.1:0);if(!best||sc>best.sc)best={th:r.th,ph:r.ph,sc};}
  let dd=best.th-orb.th;dd=Math.atan2(Math.sin(dd),Math.cos(dd));orb.T.th=orb.th+dd;orb.T.ph=best.ph;}catch(e){}}
$('#aIso').onclick=()=>{if(!selected)return;if(isoOnly){isoOnly=false;isoSet=null;spin=false;applySystems();}else{isoOnly=true;isoSet=new Set([selected.m.userData.c.id]);const im=selected.m;applySystems();isoView(im);spin=false;fitMeshes([im]);[500,1200].forEach(t=>setTimeout(()=>{if(isoOnly&&selected&&selected.m===im)fitMeshes([im]);},t));setTimeout(()=>{if(isoOnly&&selected&&selected.m===im)spin=true;},1800);}renderActbar();};
$('#aHide').onclick=()=>{if(!selected)return;hiddenIds.add(selected.m.userData.c.id);select(null);applySystems();};
$('#aExt').onclick=()=>{if(!selected)return;const m=selected.m;
  if(extracted.has(m)){m.userData.offT=new V3();extracted.delete(m);}
  else{m.geometry.computeBoundingSphere();const c=m.geometry.boundingSphere.center;const d=new V3(c.x,0,c.z);if(d.length()<0.02)d.set(0,0,1);d.normalize();d.y=0.15;m.userData.offT=d.normalize().multiplyScalar(0.18);extracted.add(m);}
  renderActbar();};
$('#aAsk').onclick=()=>{showTab('estr');setTimeout(()=>{const q=$('#aiQ');if(q){q.focus();q.scrollIntoView({block:'center'});}},50);};
function centroid(meshes_){const s=new V3();let n=0;for(const m of meshes_){const a=m.geometry.attributes.position.array;for(let i=0;i<a.length;i+=9){s.x+=a[i];s.y+=a[i+1];s.z+=a[i+2];n++;}}return n?s.multiplyScalar(1/n):null;}
function pca(m){const a=m.geometry.attributes.position.array,n=a.length/3,c=centroid([m]);let xx=0,xy=0,xz=0,yy=0,yz=0,zz=0;
  for(let i=0;i<n;i++){const x=a[i*3]-c.x,y=a[i*3+1]-c.y,z=a[i*3+2]-c.z;xx+=x*x;xy+=x*y;xz+=x*z;yy+=y*y;yz+=y*z;zz+=z*z;}
  let v=new V3(0,1,0);for(let k=0;k<30;k++){v=new V3(xx*v.x+xy*v.y+xz*v.z,xy*v.x+yy*v.y+yz*v.z,xz*v.x+yz*v.y+zz*v.z).normalize();}
  let lo=Infinity,hi=-Infinity;for(let i=0;i<n;i++){const t=(a[i*3]-c.x)*v.x+(a[i*3+1]-c.y)*v.y+(a[i*3+2]-c.z)*v.z;if(t<lo)lo=t;if(t>hi)hi=t;}
  const A=c.clone().addScaledVector(v,lo*0.92),B=c.clone().addScaledVector(v,hi*0.92);return A.y>B.y?[A,B]:[B,A];}
function marker(p,col,txt){const g=new THREE.Group();const s=new THREE.Mesh(new THREE.SphereGeometry(0.009,20,14),new THREE.MeshBasicMaterial({color:col,depthTest:false,transparent:true}));
  const halo=new THREE.Mesh(new THREE.SphereGeometry(0.018,20,14),new THREE.MeshBasicMaterial({color:col,depthTest:false,transparent:true,opacity:.25}));g.add(s,halo);g.position.copy(p);g.renderOrder=30;g.traverse(o=>o.renderOrder=30);vecGroup.add(g);
  const L=addLabel(txt,()=>g.parent?g.position:null,'',`vec`);L.el.style.borderColor=col;return g;}
$('#aVec').onclick=async()=>{if(!selected)return;if(vecGroup.children.length){stopTools();renderActbar();return;}
  const m=selected.m,c=m.userData.c;const ids=patchesFor(c);let O=null,I=null,approx=false;
  if(ids.length){const on0=SYS.insercion.on;SYS.insercion.on=true;SYS.oseo.on=true;await loadSys('insercion');if(!selected||selected.m!==m){SYS.insercion.on=on0;applySystems();return;}areasPon(m,ids,on0);
    const pm=ids.map(findMesh).filter(Boolean);O=centroid(pm.filter(x=>x.userData.c.ins==='origen'));I=centroid(pm.filter(x=>x.userData.c.ins==='inserción'));}
  if(!O||!I){[O,I]=pca(m);approx=true;}
  marker(O,cssVar('--orig'),approx?TL('Origen (aprox.)','Origin (approx.)','Origem (aprox.)'):'Origen');marker(I,cssVar('--ins'),approx?TL('Inserción (aprox.)','Insertion (approx.)','Inserção (aprox.)'):'Inserción');
  const dir=O.clone().sub(I);const len=dir.length();dir.normalize();
  const shaft=new THREE.Mesh(new THREE.CylinderGeometry(0.0025,0.0025,len*0.86,10),new THREE.MeshBasicMaterial({color:0xffd34d,depthTest:false,transparent:true}));
  shaft.position.copy(I.clone().addScaledVector(dir,len*0.43));shaft.quaternion.setFromUnitVectors(new V3(0,1,0),dir);
  const head=new THREE.Mesh(new THREE.ConeGeometry(0.009,0.026,16),new THREE.MeshBasicMaterial({color:0xffd34d,depthTest:false,transparent:true}));
  head.position.copy(I.clone().addScaledVector(dir,len*0.86+0.012));head.quaternion.copy(shaft.quaternion);[shaft,head].forEach(o=>{o.renderOrder=31;vecGroup.add(o);});
  m.userData.ghost=true;refreshState(m);isoSet=new Set([c.id,...ids]);applySystems();$('#legend').hidden=false;AREAS?areasMira():focusMesh(m);
  $('#hintTxt').hidden=false;$('#hintTxt').textContent=`${TL('Vector de tracción (amarillo): la inserción se acerca al origen al contraerse. Longitud','Line of pull (yellow): the insertion moves toward the origin on contraction. Length','Vetor de tração (amarelo): a inserção se aproxima da origem ao contrair. Comprimento')} ${(len*100).toFixed(1)} cm${approx?TL(' (estimada por la forma del músculo)',' (estimated from muscle shape)',' (estimada pela forma do músculo)'):''}.`;
  renderActbar();};
$('#aCon').onclick=()=>{if(!selected)return;if(contraction){stopTools();renderActbar();return;}
  const c=selected.m.userData.c;const mv=movesFor(c)[0];if(!mv){conLocal(selected.m,c);return;}
  curJ=mv[0];curM=mv[1];if(c.side)romSide=c.side==='izquierdo'?'L':'R';
  contraction={t:0,c};$('#conChip').hidden=false;$('#conChip').textContent=`${TL('Contracción concéntrica','Concentric contraction','Contração concêntrica')} · ${curM.n} ${curJ.n.toLowerCase()}`;renderROM();renderActbar();
  const J=JOINTS[jname(curJ.node)];if(J) focusOn(J.pivot.clone().lerp(selected.m.geometry.boundingSphere.center,.5),Math.max(0.8,curJ.R*6));};
/* contracción in situ para músculos sin movimiento articular (lengua, paladar, oído, cara, periné…) */
const LOCAL_ACT=[
 [/^Styloglossus/,['retrae y eleva la lengua','retracts and elevates the tongue','retrai e eleva a língua']],
 [/^Levator veli palatini/,['eleva el velo del paladar al tragar y hablar','elevates the soft palate in swallowing and speech','eleva o véu palatino ao deglutir e falar']],
 [/^Tensor veli palatini/,['tensa el velo del paladar y abre la trompa auditiva','tenses the soft palate and opens the auditory tube','tensiona o véu palatino e abre a tuba auditiva']],
 [/^Palatoglossus/,['eleva la raíz de la lengua y cierra el istmo de las fauces','elevates the tongue root and closes the oropharyngeal isthmus','eleva a raiz da língua e fecha o istmo das fauces']],
 [/^Musculus uvulae/,['acorta y eleva la úvula','shortens and elevates the uvula','encurta e eleva a úvula']],
 [/^Superior longitudinal muscle of tongue/,['acorta la lengua y curva la punta hacia arriba','shortens the tongue and curls the tip up','encurta a língua e curva a ponta para cima']],
 [/^Inferior longitudinal muscle of tongue/,['acorta la lengua y curva la punta hacia abajo','shortens the tongue and curls the tip down','encurta a língua e curva a ponta para baixo']],
 [/^Transverse muscle of tongue/,['estrecha y alarga la lengua','narrows and elongates the tongue','estreita e alonga a língua']],
 [/^Vertical muscle of tongue/,['aplana y ensancha la lengua','flattens and widens the tongue','achata e alarga a língua']],
 [/^Palmaris brevis/,['arruga la piel de la eminencia hipotenar y protege el nervio cubital','wrinkles the hypothenar skin and protects the ulnar nerve','enruga a pele hipotenar e protege o nervo ulnar']],
 [/^Depressor supercilii/,['desciende la cabeza de la ceja (gesto de enfado)','depresses the medial eyebrow (frowning)','abaixa a cabeça do supercílio (expressão de raiva)']],
 [/^Stapedius/,['frena el estribo y amortigua los sonidos fuertes (reflejo estapedial)','damps the stapes against loud sounds (stapedial reflex)','freia o estribo e amortece sons fortes (reflexo estapediano)']],
 [/^Tensor tympani/,['tensa la membrana timpánica','tenses the tympanic membrane','tensiona a membrana timpânica']],
 [/^Bulbospongiosus/,[()=>BODY==='f'?'estrecha el orificio vaginal y comprime el bulbo del vestíbulo':'vacía la uretra y comprime el bulbo del pene',()=>BODY==='f'?'constricts the vaginal orifice and compresses the vestibular bulb':'empties the urethra and compresses the penile bulb',()=>BODY==='f'?'estreita o orifício vaginal e comprime o bulbo do vestíbulo':'esvazia a uretra e comprime o bulbo do pênis']],
 [/^Ischiocavernosus/,[()=>BODY==='f'?'comprime el pilar del clítoris y mantiene la erección':'comprime el pilar del pene y mantiene la erección',()=>BODY==='f'?'compresses the crus of the clitoris, sustaining erection':'compresses the crus of the penis, sustaining erection',()=>BODY==='f'?'comprime o ramo do clitóris e mantém a ereção':'comprime o ramo do pênis e mantém a ereção']],
 [/^Superficial transverse perineal/,['fija el cuerpo perineal','stabilises the perineal body','fixa o corpo perineal']],
 [/^Cremaster/,['eleva el testículo (reflejo cremastérico)','elevates the testis (cremasteric reflex)','eleva o testículo (reflexo cremastérico)']],
 [/^Psoas minor/,['flexiona débilmente la columna lumbar y tensa la fascia ilíaca','weakly flexes the lumbar spine and tenses the iliac fascia','flexiona fracamente a coluna lombar e tensiona a fáscia ilíaca']],
 [/^Deep transverse perineal/,['estabiliza el cuerpo perineal y sostiene la uretra','stabilises the perineal body and supports the urethra','estabiliza o corpo perineal e sustenta a uretra']],
 [/^External urethral sphincter/,['cierra la uretra (continencia urinaria)','closes the urethra (urinary continence)','fecha a uretra (continência urinária)']],
 [/^Salpingopharyngeus/,['eleva la faringe y ayuda a abrir la trompa auditiva','elevates the pharynx and helps open the auditory tube','eleva a faringe e ajuda a abrir a tuba auditiva']],
 [/^Articularis genus/,['tira de la bolsa suprarrotuliana hacia arriba','pulls the suprapatellar bursa upwards','puxa a bolsa suprapatelar para cima']],
 [/^Auricularis superior/,['eleva la oreja','elevates the auricle','eleva a orelha']],
 [/^Auricularis anterior/,['lleva la oreja hacia delante','draws the auricle forwards','leva a orelha para a frente']],
 [/^Auricularis posterior/,['lleva la oreja hacia atrás','draws the auricle backwards','leva a orelha para trás']],
 [/^Subcostales\smuscles/,['deprime las costillas (espiración forzada)', 'depresses the ribs (forced expiration)', 'abaixa as costelas (expiração forçada)']],
 [/^Scalenus\sminimus/,['tensa la cúpula pleural', 'tenses the pleural cupula', 'tensiona a cúpula pleural']],
 [/^Articularis\scubiti\smuscle/,['tira de la cápsula posterior del codo', 'pulls the posterior elbow capsule', 'puxa a cápsula posterior do cotovelo']],
 [/^Intertransversarii\scervicis/,['inclina el cuello hacia su lado', 'bends the neck to its side', 'inclina o pescoço para o seu lado']],
 [/^Vocalis\smuscle/,['ajusta la tensión del pliegue vocal', 'adjusts vocal fold tension', 'ajusta a tensão da prega vocal']],
 [/^Lacrimal\spart\sof\sorbicularis\soculi/,['bombea las lágrimas al parpadear', 'pumps tears when blinking', 'bombeia as lágrimas ao piscar']]];
function localAct(c){for(const [re,t] of LOCAL_ACT)if(re.test(c.en)){const v=t.map(x=>typeof x==='function'?x():x);return TL(v[0],v[1],v[2]);}return TL('acorta su vientre muscular','shortens its muscle belly','encurta o ventre muscular');}
function conLocal(m,c){const [A,B]=pca(m);const ax=B.clone().sub(A);if(ax.lengthSq()<1e-12)ax.set(0,1,0);ax.normalize();
  contraction={t:0,c,local:{m,ctr:centroid([m]),q:new THREE.Quaternion().setFromUnitVectors(new V3(0,1,0),ax),txt:localAct(c)}};
  m.matrixAutoUpdate=false;$('#conChip').hidden=false;$('#conChip').textContent=TL('Contracción','Contraction','Contração')+' · '+contraction.local.txt;renderActbar();focusMesh(m);}
function conLocalReset(){const L=contraction&&contraction.local;if(!L)return;L.m.matrix.identity();L.m.matrixAutoUpdate=true;L.m.updateMatrix();L.m.updateMatrixWorld(true);}
{const _st=stopTools;stopTools=function(){conLocalReset();return _st.apply(this,arguments);};}
function tickContraction(dt){if(!contraction)return;contraction.t+=dt;if(contraction.local){const L=contraction.local,T=1.6,ph=(contraction.t%(2*T))/T,conc=ph<1,f=0.5-0.5*Math.cos(Math.PI*(conc?ph:2-ph)),k=1-0.18*f,w=1/Math.sqrt(k);
    const R=new THREE.Matrix4().makeRotationFromQuaternion(L.q),Ri=R.clone().invert();L.m.matrix.makeTranslation(L.ctr.x,L.ctr.y,L.ctr.z).multiply(R).multiply(new THREE.Matrix4().makeScale(w,k,w)).multiply(Ri).multiply(new THREE.Matrix4().makeTranslation(-L.ctr.x,-L.ctr.y,-L.ctr.z));L.m.matrixWorldNeedsUpdate=true;
    $('#conChip').textContent=`${conc?TL('Contracción','Contraction','Contração'):TL('Relajación','Relaxation','Relaxamento')} · ${L.txt} · ${Math.round(18*f)}% ${TL('más corto','shorter','mais curto')}`;return;}
  const T=2.4,ph=(contraction.t%(2*T))/T;
  const conc=ph<1;const f=conc?ph:2-ph;angle=curM.max*(0.5-0.5*Math.cos(Math.PI*f));
  $('#conChip').textContent=`${conc?'Contracción concéntrica':'Fase excéntrica'} · ${curM.n} ${curJ.n.toLowerCase()} · ${Math.round(romDeg(curM,angle))}°`;
  applyPose();if(contraction.t>4*T){contraction.t=0;}}


