/* ───────── Importar .glb ───────── */
$('#glbIn').addEventListener('change',e=>{const f=e.target.files[0];$('#glbErr').hidden=true;if(!f)return;
  const rd=new FileReader();rd.onload=()=>loader.parse(rd.result,'',g=>{const s=SYS.importado;const grp=s.group||new THREE.Group();
    g.scene.updateMatrixWorld(true);let n=0;
    g.scene.traverse(o=>{if(!o.isMesh)return;n++;const geo=o.geometry.clone();geo.applyMatrix4(o.matrixWorld);if(!geo.attributes.normal)geo.computeVertexNormals();geo.computeBoundingSphere();
      const id='imp'+Date.now()+'_'+n;const c={id,en:o.name||('Malla '+n),es:o.name||('Malla importada '+n),la:'',sys:'importado',side:'',ins:''};CAT[id]=[id,c.en,c.es,'','importado','',''];
      const m=new THREE.Mesh(geo,matFor('importado','',''));m.userData={c,sys:'importado',state:''};grp.add(m);meshes.push(m);byId[id]=m;});
    if(!s.group){s.group=grp;body.add(grp);}s.state='loaded';s.count=grp.children.length;s.on=true;applySystems();renderSysList();},
    ()=>{$('#glbErr').textContent='No se pudo leer el archivo. Comprueba que sea un .glb válido.';$('#glbErr').hidden=false;});
  rd.readAsArrayBuffer(f);});

/* ───────── Asistente IA ───────── */
let aiCtl=null,aiTurns=[],aiFor=null;
function aiContext(){if(!selected)return 'No hay ninguna estructura seleccionada.';const m=selected.m,c=m.userData.c,inf=infoFor(c);
  return JSON.stringify({estructura:c.es,latin:c.la,lado:c.side,sistema:SYS[m.userData.sys].n,region:EX.reg[c.id]||null,ficha:inf?inf.d:null},null,0).slice(0,6000);}
function aiCard(){if(!SAMPLE)return '';const nm=selected?esc(selected.m.userData.c.es):'anatomía';
  return `<div class="card ai"><h3>Asistente IA</h3><p class="muted small">${TL('Responde con la ficha de esta estructura como contexto. Usa tu cuenta de Claude; verifica lo clínico en fuentes primarias.','Answers using this structure’s record as context. Uses your Claude account; check clinical points against primary sources.','Responde usando a ficha desta estrutura como contexto. Usa sua conta do Claude; confira o conteúdo clínico em fontes primárias.')}</p>
   <div class="chips">${['Explícamelo como a un estudiante','Lesiones típicas y cómo se exploran','Hazme 3 preguntas de examen'].map(t=>`<button data-aiq="${t}">${t}</button>`).join('')}</div>
   <textarea id="aiQ" class="field" placeholder="${TL('Pregunta sobre','Ask about','Pergunte sobre')} ${nm}…"></textarea>
   <div class="row"><button class="btn pri" id="aiSend">Preguntar</button><button class="btn" id="aiStop" hidden>Detener</button></div>
   <div class="aiout" id="aiOut" hidden></div></div>`;}
function bindAi(root){if(!SAMPLE)return;root.querySelectorAll('[data-aiq]').forEach(b=>b.onclick=()=>{$('#aiQ').value=b.dataset.aiq;askAi();});
  $('#aiSend').onclick=askAi;$('#aiStop').onclick=()=>aiCtl&&aiCtl.abort();
  $('#aiQ').addEventListener('keydown',e=>{if(e.key==='Enter'&&(e.metaKey||e.ctrlKey))askAi();});}
const AI_ERR={not_granted:'El asistente no tiene permiso en esta vista.',sampling_disabled:'Claude no está disponible para esta cuenta.',rate_limited:'Demasiadas preguntas seguidas. Inténtalo en un momento.',refused:'Claude no respondió a esa pregunta. Prueba a reformularla.',session_expired:'Tu sesión expiró. Vuelve a iniciar sesión.',prompt_too_large:'La pregunta es demasiado larga.'};
async function askAi(){const q=$('#aiQ').value.trim();if(!q||!SAMPLE)return;const out=$('#aiOut');out.hidden=false;out.textContent=TL('Pensando…','Thinking…','Pensando…');
  const key=selected?selected.m.userData.c.id:'';if(aiFor!==key){aiTurns=[];aiFor=key;}
  const rules='Eres un asistente de anatomía y biomecánica para estudiantes y profesionales de la salud. '+TL('Responde en español','Answer in English','Responde en portugués de Brasil')+', con precisión de libro de texto (Rouvière, Netter, Kapandji, Daniels), de forma clara y breve (máximo 180 palabras salvo que se pida más). Si algo es incierto, dilo. Contexto de la estructura seleccionada en el atlas 3D: '+aiContext();
  aiTurns.push({role:'user',content:q});const turns=[{role:'user',content:rules},...aiTurns.slice(-6)];
  aiCtl=new AbortController();$('#aiStop').hidden=false;$('#aiSend').disabled=true;
  try{const {text}=await SAMPLE(turns,{cache:false,signal:aiCtl.signal,onText:({text})=>{out.textContent=text;}});aiTurns.push({role:'assistant',content:text});$('#aiQ').value='';}
  catch(e){aiTurns.pop();out.textContent=(e&&e.text)||'';if(e&&e.code!=='cancelled'){const p=document.createElement('p');p.className='err';p.textContent=AI_ERR[e.code]||TL('No se pudo obtener respuesta. Inténtalo de nuevo.','Could not get an answer. Please try again.','Não foi possível obter resposta. Tente de novo.');out.appendChild(p);if(['not_granted','sampling_disabled'].includes(e.code)){SAMPLE=null;renderActbar();}}}
  finally{$('#aiStop').hidden=true;$('#aiSend').disabled=false;}}
(async()=>{try{if(window.claude&&claude.use){const s=await claude.use('sample');if(s){SAMPLE=s;renderInfo();renderActbar();}}}catch(e){}})();



/* Órganos completos (agrupaciones de piezas del atlas) */
let ORG=[];fetch('data/organs.json').then(r=>r.ok?r.json():[]).then(o=>{ORG=o;}).catch(()=>{});
const oT=o=>TL(o.es,o.en,o.pt);
function orgIds(o){const want=new Set(o.parts),ids=[];for(const id in CAT){const r=CAT[id];if(want.has(r[1])&&!r[6]&&sexOk(r[4]))ids.push(id);}return ids;}
async function showOrgan(o){if(!o)return;select(null);clearLm();
  let ids=orgIds(o);if(!ids.length&&o.body&&BODY!==o.body){setBody(o.body);ids=orgIds(o);}
  if(!ids.length){toast(TL('Este órgano no está disponible en el modelo actual.','This organ is not available in the current model.','Este órgão não está disponível no modelo atual.'));return;}
  const syss=[...new Set(ids.map(id=>CAT[id][4]))];for(const k of syss){SYS[k].on=true;if(SYS[k].op<.3)SYS[k].op=1;}renderSysList();await Promise.all(syss.map(k=>loadSys(k)));
  ids.forEach(id=>hiddenIds.delete(id));isoOnly=true;isoSet=new Set(ids);applySystems();
  const box=new THREE.Box3();for(const id of ids){const m=findMesh(id);if(!m)continue;m.updateMatrixWorld();m.geometry.computeBoundingBox();box.union(m.geometry.boundingBox.clone().applyMatrix4(m.matrixWorld));}
  if(!box.isEmpty()){const sp=box.getBoundingSphere(new THREE.Sphere());focusOn(sp.center,Math.max(0.18,sp.radius*3.2));}
  toast(TL(`${o.es}: ${ids.length} estructuras aisladas. «Mostrar estructuras ocultas» devuelve el resto del cuerpo.`,`${o.en}: ${ids.length} structures isolated. “Show hidden structures” brings back the rest of the body.`,`${o.pt}: ${ids.length} estruturas isoladas. “Mostrar estruturas ocultas” traz de volta o resto do corpo.`));}
/* ───────── Glosario médico ───────── */
var gloBusy=false,GLO_FAIL=false,gloLim=150;let GLO=null,GLO_P=null,gloOpen=-1,gloLetter='';const GLO_IMG=new Map();
const GLO_CAT={'Osteología':['Osteology','Osteologia'],'Huesos del cuerpo':['Bones of the body','Ossos do corpo'],'Artrología':['Arthrology','Artrologia'],'Miología':['Myology','Miologia'],'Tejidos':['Tissues','Tecidos'],'Posición y dirección':['Position and direction','Posição e direção'],'Planos y ejes':['Planes and axes','Planos e eixos'],'Movimientos':['Movements','Movimentos'],'Regiones del cuerpo':['Body regions','Regiões do corpo'],'Términos clínicos':['Clinical terms','Termos clínicos'],'Semiología':['Semiology','Semiologia'],'Raíces y afijos':['Roots and affixes','Raízes e afixos'],'Angiología':['Angiology','Angiologia'],'Neuroanatomía':['Neuroanatomy','Neuroanatomia'],'Esplacnología':['Splanchnology','Esplancnologia'],'Generalidades':['General terms','Generalidades'],'Imagenología':['Medical imaging','Imagenologia'],'Embriología':['Embryology','Embriologia'],'Histología':['Histology','Histologia'],'Fisiología':['Physiology','Fisiologia'],'Anatomía topográfica':['Topographic anatomy','Anatomia topográfica'],'Pruebas ortopédicas':['Orthopaedic tests','Testes ortopédicos'],'Exploración neurológica':['Neurological examination','Exame neurológico'],'Enfermedades y lesiones':['Diseases and injuries','Doenças e lesões'],'Patología general':['General pathology','Patologia geral'],'Farmacología básica':['Basic pharmacology','Farmacologia básica']};
const gCat=c=>{const t=GLO_CAT[c];return t?TL(c,t[0],t[1]):c;};
const gT=g=>TL(g.t,g.en||g.t,g.pt||g.t),gD=g=>TL(g.def,g.def_en||g.def,g.def_pt||g.def);
const gKey=s=>norm(s).replace(/[^a-z0-9]+/g,' ').trim();
function gloLoad(){if(GLO_P)return GLO_P;
  return GLO_P=fetch('data/glossary.json').then(r=>{if(!r.ok)throw 0;return r.json();}).then(d=>{GLO=d;GLO.byKey=new Map();
    d.forEach((g,i)=>{g.i=i;g.k=gKey([g.t,g.en,g.pt,...(g.sin||[])].join(' | '));g.kd=gKey([g.def,g.def_en,g.def_pt].join(' '));for(const n of [g.t,g.en,g.pt,...(g.sin||[])])if(n&&!GLO.byKey.has(gKey(n)))GLO.byKey.set(gKey(n),i);});
    renderGloCats();renderGlo();return d;}).catch(()=>{GLO_P=null;GLO_FAIL=true;$('#gloCount').textContent=TL('No se pudo cargar el glosario.','The glossary could not be loaded.','Não foi possível carregar o glossário.');});}
function renderGloCats(){if(!GLO)return;const sel=$('#gloCat'),v=sel.value;const cs=[...new Set(GLO.map(g=>g.cat))].sort((a,b)=>Object.keys(GLO_CAT).indexOf(a)-Object.keys(GLO_CAT).indexOf(b));
  sel.innerHTML=`<option value="">${TL('Todas las categorías','All categories','Todas as categorias')}</option>`+cs.map(c=>`<option value="${esc(c)}">${esc(gCat(c))} (${GLO.filter(g=>g.cat===c).length})</option>`).join('');sel.value=v;}
function gloFilter(){const q=gKey($('#gloQ').value),cat=$('#gloCat').value;let L=GLO.filter(g=>!cat||g.cat===cat);
  if(q){const sc=g=>{const t=gKey(gT(g));return t===q?0:t.startsWith(q)?1:g.k.split(' | ').some(n=>n.startsWith(q))?2:g.k.includes(q)?3:g.kd.includes(q)?4:9;};L=L.map(g=>[sc(g),g]).filter(x=>x[0]<9).sort((a,b)=>a[0]-b[0]||gT(a[1]).localeCompare(gT(b[1]),LANG)).map(x=>x[1]);}
  else L=L.slice().sort((a,b)=>gT(a).localeCompare(gT(b),LANG));
  return L;}
function renderGlo(){if(!GLO)return;const q=$('#gloQ').value.trim();let L=gloFilter();
  const first=g=>norm(gT(g)).replace(/^[^a-z]+/,'').charAt(0).toUpperCase();
  const have=new Set(L.map(first));if(q)gloLetter='';
  $('#gloAZ').innerHTML=[...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'].map(c=>`<button data-az="${c}" aria-pressed="${gloLetter===c}" ${have.has(c)?'':'disabled'}>${c}</button>`).join('');
  $('#gloAZ').querySelectorAll('[data-az]').forEach(b=>b.onclick=()=>{gloLim=150;gloLetter=gloLetter===b.dataset.az?'':b.dataset.az;renderGlo();});
  if(gloLetter)L=L.filter(g=>first(g)===gloLetter);
  $('#gloCount').textContent=TL(`${L.length} de ${GLO.length} términos`,`${L.length} of ${GLO.length} terms`,`${L.length} de ${GLO.length} termos`);
  const oi=L.findIndex(g=>g.i===gloOpen);if(oi>=gloLim)gloLim=oi+20;const more=L.length-gloLim;L=L.slice(0,gloLim);
  $('#gloList').innerHTML=L.map(g=>`<button class="gloRow" data-g="${g.i}" aria-expanded="${g.i===gloOpen}"><b>${esc(gT(g))}</b><small>${esc(gCat(g.cat))}</small></button>${g.i===gloOpen?gloCard(g):''}`).join('')||`<p class="muted">${TL('Sin resultados. Prueba otra palabra, en español, inglés o portugués.','No results. Try another word, in Spanish, English or Portuguese.','Sem resultados. Tente outra palavra, em espanhol, inglês ou português.')}</p>`;
  if(!q&&!$('#gloCat').value&&!gloLetter&&gloOpen<0){const d=new Date(),n=(d.getFullYear()*372+d.getMonth()*31+d.getDate())*7919%GLO.length,g=GLO[n];const c=document.createElement('div');c.className='card';c.style.marginBottom='10px';c.innerHTML=`<h3>${TL('Término del día','Term of the day','Termo do dia')}</h3><button class="link" data-g="${g.i}" style="text-align:left;font:500 18px/1.2 var(--f-display)">${esc(gT(g))}</button><p class="small muted">${esc(gD(g).slice(0,160))}${gD(g).length>160?'…':''}</p>`;$('#gloList').prepend(c);}
  if(more>0){const b=document.createElement('button');b.className='btn';b.style.margin='10px 0';b.textContent=TL(`Mostrar ${Math.min(more,200)} más (quedan ${more})`,`Show ${Math.min(more,200)} more (${more} left)`,`Mostrar mais ${Math.min(more,200)} (restam ${more})`);b.onclick=()=>{gloLim+=200;renderGlo();};$('#gloList').appendChild(b);}
  gloWire();}
function gloExLabel(x){const R=gloResolve(x);if(R&&R.org)return oT(R.org);/* v173: en español, 90 ejemplos traían el nombre inglés del catálogo en `txt` («Ulnar nerve»): se usa el nombre español del catálogo (r[2]) o del hito (l[0]) */if(LANG==='es'&&R&&R.id&&!R.lm&&CAT[R.id][1]===x.txt)return CAT[R.id][2];if(LANG==='es'&&R&&R.lm&&R.lm[1]===x.txt&&R.lm[0])return R.lm[0];if(LANG==='es'||!R)return x.txt;if(R.lm)return lmT(R.lm);return nameL(CAT[R.id])||x.txt;}

function gloPhy(g){const t=gKey(g.t);let tf=phyTourFor(t);if(!tf&&(g.ej||[]).some(x=>x.org==='corazon'))tf=['heart',0];if(!tf)return '';const T=TOURS[tf[0]];return `<button class="phystart" data-phyg="${tf[0]}|${tf[1]}" style="--c:${T.col}"><span class="ic" style="background:${T.col}">${T.ic}</span><span><b>${TL('Verlo en acción','See it in action','Ver em ação')}</b><small>${esc(tN(T))} · ${esc(pTx(T.steps[tf[1]])[0])}</small></span></button>`;}
function gloCard(g){progMark('glo',g.t);const other=[['ES',g.t],['EN',g.en],['PT',g.pt]].filter(([l,n])=>n&&l.toLowerCase()!==LANG);
  const lbl=(es,en,pt)=>`<h3>${TL(es,en,pt)}</h3>`;
  const ex=(g.ej||[]).map((x,k)=>{const key=g.i+':'+k,img=GLO_IMG.get(key);return `<button data-gex="${k}" title="${esc(TL('Ver en 3D y fotografiar','Show in 3D and photograph','Ver em 3D e fotografar'))}"><span class="ph" data-ph="${key}">${img?`<img src="${img}" alt="">`:TL('Ver en 3D','Show in 3D','Ver em 3D')}</span><span>${esc(gloExLabel(x))}</span></button>`;}).join('');
  const rel=(g.rel||[]).map(r=>{const i=GLO.byKey.get(gKey(r));return i!=null?`<button data-grel="${i}">${esc(gT(GLO[i]))}</button>`:'';}).join('');
  return `<div class="gloCard" data-gc="${g.i}">
    <div class="nm">${other.map(([l,n])=>`<b>${l}</b> ${esc(n)}`).join(' · ')} · <span>${esc(gCat(g.cat))}</span></div>
    <p class="df">${gloLinkify(gD(g),g)}</p>${'speechSynthesis' in window?`<button class="btn" data-gsay style="align-self:flex-start;padding:4px 10px;font-size:12px">🔊 ${TL('Escuchar','Listen','Ouvir')}</button>`:''}
    ${g.etim?`<p class="small"><span class="muted">${TL('Etimología','Etymology','Etimologia')}:</span> <i>${esc(TL(g.etim,g.etim_en||g.etim,g.etim_pt||g.etim))}</i></p>`:''}
    ${(g.sin||[]).length&&LANG==='es'?`<div>${lbl('Sinónimos','Synonyms','Sinônimos')}<div class="gloChips" style="margin-top:5px">${g.sin.map(x=>`<span>${esc(x)}</span>`).join('')}</div></div>`:''}
    ${ex?`<div>${lbl('Ejemplos en el modelo 3D','Examples on the 3D model','Exemplos no modelo 3D')}<div class="gloEx" style="margin-top:6px">${ex}</div>${(g.ej||[]).length>1?`<button class="btn" data-gall style="margin-top:8px">${TL('Fotografiar todos los ejemplos','Photograph all examples','Fotografar todos os exemplos')}</button>`:''}</div>`:''}
    ${gloPhy(g)}
    ${rel?`<div>${lbl('Términos relacionados','Related terms','Termos relacionados')}<div class="gloChips" style="margin-top:5px">${rel}</div></div>`:''}
  </div>`;}
function gloWire(){const box=$('#gloList');
  box.querySelectorAll('[data-ph]').forEach(ph=>{if(ph.querySelector('img'))return;const [gi,k]=ph.dataset.ph.split(':').map(Number);const g=GLO[gi];gloDB.get(gPhKey(g,k)).then(u=>{if(u&&!ph.querySelector('img')){GLO_IMG.set(ph.dataset.ph,u);ph.innerHTML=`<img src="${u}" alt="">`;}});});
  box.querySelectorAll('[data-g]').forEach(b=>b.onclick=()=>{const i=+b.dataset.g;gloOpen=gloOpen===i?-1:i;renderGlo();if(gloOpen>=0)gloScroll(i);});
  box.querySelectorAll('[data-grel]').forEach(b=>b.onclick=()=>gloOpenTerm(+b.dataset.grel));
  box.querySelectorAll('[data-gsay]').forEach(b=>b.onclick=()=>{const c=b.closest('.gloCard');const g=GLO[+c.dataset.gc];try{voxSay(gT(g)+'. '+gD(g));}catch(e){}});
  box.querySelectorAll('[data-phyg]').forEach(b=>b.onclick=()=>{if(isPhone())setSheet('peek');const [t,k]=b.dataset.phyg.split('|');phyStart(t,+k);});
  const card=box.querySelector('.gloCard');if(!card)return;const g=GLO[+card.dataset.gc];
  card.querySelectorAll('[data-gex]').forEach(b=>b.onclick=()=>{const k=+b.dataset.gex,key=g.i+':'+k;if(GLO_IMG.has(key)&&b.dataset.shown)gloZoom(GLO_IMG.get(key),gloExLabel(g.ej[k]));else gloShow(g,k).then(()=>{b.dataset.shown=1;});});
  const all=card.querySelector('[data-gall]');if(all)all.onclick=async()=>{if(gloBusy)return;all.disabled=true;for(let k=0;k<g.ej.length;k++)await gloShow(g,k);all.disabled=false;if(isPhone())setSheet('half');};}
function gloScroll(i){const el=$('#gloList').querySelector(`[data-g="${i}"]`);if(el)el.scrollIntoView({block:'start',behavior:'smooth'});}
function gloOpenTerm(i){if(!GLO)return gloLoad().then(()=>gloOpenTerm(i));showTab('glo');$('#gloQ').value='';$('#gloCat').value='';gloLetter='';gloOpen=i;renderGlo();setTimeout(()=>gloScroll(i),30);}
function gloResolve(x){const side=romSide==='L'?'izquierdo':'derecho';
  if(x.org){const o=ORG.find(o=>o.id===x.org);return o?{org:o}:null;}
  if(x.lm){let best=null;for(const id in EX.lm){const e=EX.lm[id].find(l=>l[1]===x.lm);if(!e)continue;const r=CAT[id];if(!best||(r&&r[5]===side))best={id,lm:e};}return best;}
  if(x.s){const rs=Object.values(CAT).filter(r=>r[1]===x.s);if(!rs.length)return null;const ok=r=>r[4]!=='insercion'&&sexOk(r[4]);
    const r=rs.find(r=>ok(r)&&(!r[5]||r[5]===side))||rs.find(ok)||rs.find(r=>r[4]!=='insercion')||rs[0];return {id:r[0]};}
  return null;}

function gloInfoCard(c,lms){if(GLO_FAIL)return '';if(!GLO){gloLoad()&&GLO_P.then(()=>{if(selected&&selected.m.userData.c===c)renderInfo();});return '';}
  const lmEn=new Set(lms.map(l=>l[1])),hits=new Map();
  for(const g of GLO)for(const x of g.ej||[])if(x.s===c.en||(x.lm&&lmEn.has(x.lm))){hits.set(g.i,0);break;}
  const txt=' '+gKey([c.esES||c.es,...lms.map(l=>l[0])].join(' '))+' ';
  for(const g of GLO){if(hits.has(g.i))continue;const w=gKey(g.t);if(w.length>3&&!w.includes(' ')&&txt.includes(' '+w+' '))hits.set(g.i,1);}
  const L=[...hits].sort((a,b)=>a[1]-b[1]).slice(0,18).map(([i])=>GLO[i]);if(!L.length)return '';
  return `<div class="card"><h3>Términos del glosario</h3><div class="gloChips">${L.map(g=>`<button data-gterm="${g.i}">${esc(gT(g))}</button>`).join('')}</div></div>`;}

const gPhKey=(g,k)=>{const x=g.ej[k]||{};return g.t+'|'+(x.s||x.lm||k)+'|'+(BODY||'');};
const gloDB=(()=>{let P=null;const open=()=>P||(P=new Promise((res,rej)=>{try{const r=indexedDB.open('corpus-glo',1);r.onupgradeneeded=()=>r.result.createObjectStore('img');r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error);}catch(e){rej(e);}}));
  return {get:async k=>{try{const db=await open();return await new Promise(r=>{const q=db.transaction('img').objectStore('img').get(k);q.onsuccess=()=>r(q.result||null);q.onerror=()=>r(null);});}catch(e){return null;}},
    set:async(k,v)=>{try{const db=await open();db.transaction('img','readwrite').objectStore('img').put(v,k);}catch(e){}}};})();
/* Práctica con tarjetas del glosario */
let GQ=null;
function gloMask(txt,g){let o=txt;for(const n of [g.t,g.en,g.pt,...(g.sin||[])]){if(!n||n.length<3)continue;const w=n.replace(/^-|-$/g,'').replace(/[.*+?^${}()|[\]\\]/g,'\\$&');o=o.replace(new RegExp(w,'gi'),'＿＿＿');}return o;}
function gloQuizStart(){if(!GLO)return;const cat=$('#gloCat').value;let pool=GLO.filter(g=>(!cat||g.cat===cat)&&gD(g));if(pool.length<4)pool=GLO.slice();
  pool=pool.slice().sort(()=>Math.random()-.5).slice(0,10);GQ={qs:pool,i:0,ok:0,miss:[],cat};$('#gloMain').hidden=true;$('#gloTools').hidden=true;$('#gloQuiz').hidden=false;gloQuizRender();}
function gloQuizEnd(){GQ=null;$('#gloQuiz').hidden=true;$('#gloMain').hidden=false;$('#gloTools').hidden=false;}
function gloQuizRender(){const box=$('#gloQuiz');if(!GQ)return;
  if(GQ.i>=GQ.qs.length){const n=GQ.qs.length;if(!GQ.saved){GQ.saved=1;progMark('gq',GQ.cat||'todo',GQ.ok,n);}box.innerHTML=`<div class="card"><h3>${TL('Resultado','Result','Resultado')}</h3><h2>${GQ.ok} / ${n}</h2>
    ${GQ.miss.length?`<p class="small muted">${TL('Repasa:','Review:','Revise:')}</p><div class="gloChips">${GQ.miss.map(i=>`<button data-grel="${i}">${esc(gT(GLO[i]))}</button>`).join('')}</div>`:`<p class="small">${TL('¡Todas correctas!','All correct!','Todas corretas!')}</p>`}
    <div class="row"><button class="btn pri" id="gqAgain">${TL('Otra ronda','Another round','Outra rodada')}</button><button class="btn" id="gqExit">${TL('Volver al glosario','Back to the glossary','Voltar ao glossário')}</button></div></div>`;
    $('#gqAgain').onclick=gloQuizStart;$('#gqExit').onclick=gloQuizEnd;box.querySelectorAll('[data-grel]').forEach(b=>b.onclick=()=>{gloQuizEnd();gloOpenTerm(+b.dataset.grel);});return;}
  const g=GQ.qs[GQ.i],rev=GQ.i%2===1;
  const same=GLO.filter(x=>x!==g&&x.cat===g.cat&&gD(x)),oth=GLO.filter(x=>x!==g&&gD(x));
  const pick=a=>a.slice().sort(()=>Math.random()-.5);let ds=pick(same).slice(0,3);if(ds.length<3)ds=ds.concat(pick(oth.filter(x=>!ds.includes(x))).slice(0,3-ds.length));
  const opts=pick([g,...ds]);
  const prompt=rev?`<p class="small muted">${TL('¿Qué definición corresponde a…','Which definition matches…','Qual definição corresponde a…')}</p><h2>${esc(gT(g))}</h2>`:`<p class="small muted">${TL('¿Qué término corresponde a esta definición?','Which term matches this definition?','Qual termo corresponde a esta definição?')}</p><p class="df" style="font-size:15px;line-height:1.55">${esc(gloMask(gD(g),g))}</p>`;
  box.innerHTML=`<div class="card"><div class="row" style="justify-content:space-between"><h3>${TL('Pregunta','Question','Pergunta')} ${GQ.i+1} / ${GQ.qs.length} · ${esc(gCat(g.cat))}</h3><span class="small muted">${GQ.ok} ✓</span></div>${prompt}
    <div>${opts.map(o=>`<button class="opt" data-go="${o.i}">${esc(rev?gloMask(gD(o),o):gT(o))}</button>`).join('')}</div><div id="gqFb"></div>
    <div class="row"><button class="btn" id="gqExit2">${TL('Salir','Exit','Sair')}</button></div></div>`;
  $('#gqExit2').onclick=gloQuizEnd;
  box.querySelectorAll('[data-go]').forEach(b=>b.onclick=()=>{if(box.dataset.done==='1')return;box.dataset.done='1';const ok=+b.dataset.go===g.i;
    box.querySelectorAll('[data-go]').forEach(x=>{if(+x.dataset.go===g.i)x.classList.add('ok');});if(!ok){b.classList.add('bad');GQ.miss.push(g.i);}else GQ.ok++;
    const ej=(g.ej||[]).findIndex(x=>gloResolve(x));
    $('#gqFb').innerHTML=`<p class="small" style="margin:6px 0">${ok?'':`<b>${esc(gT(g))}</b>: `}${rev?'':esc(gD(g))}</p><div class="row">${ej>=0?`<button class="btn" id="gqSee">${TL('Ver en 3D','Show in 3D','Ver em 3D')}</button>`:''}<button class="btn pri" id="gqNext">${GQ.i+1<GQ.qs.length?TL('Siguiente','Next','Próxima'):TL('Ver resultado','See result','Ver resultado')}</button></div>`;
    if(ej>=0)$('#gqSee').onclick=()=>gloShow(g,ej);
    $('#gqNext').onclick=()=>{box.dataset.done='';GQ.i++;gloQuizRender();};});
  box.dataset.done='';}
$('#gloPrac').onclick=()=>{gloLoad();if(GLO)gloQuizStart();else GLO_P&&GLO_P.then(gloQuizStart);};

let GLO_RX=null;
function gloLinkify(txt,g){try{if(!GLO_RX||GLO_RX.l!==LANG){const m=new Map();const NOL=new Set(['Posición y dirección','Planos y ejes','Raíces y afijos','Movimientos']);const okN=n=>n&&!/^-|-$/.test(n.trim())&&(/\s/.test(n.replace(/\s*\([^)]*\)/g,'').trim())?n.length>=8:n.length>=8);for(const x of GLO){if(NOL.has(x.cat))continue;const n=gT(x);if(okN(n)){const k=n.toLowerCase();if(!m.has(k))m.set(k,x.i);}
      if(LANG==='es')for(const y of x.sin||[])if(okN(y)){const k=y.toLowerCase();if(!m.has(k))m.set(k,x.i);}}
    const keys=[...m.keys()].sort((a,b)=>b.length-a.length).map(k=>k.replace(/\s*\([^)]*\)\s*/g,' ').trim()).filter(k=>k.length>=5);
    const map=new Map();[...m].forEach(([k,i])=>map.set(k.replace(/\s*\([^)]*\)\s*/g,' ').trim(),i));
    GLO_RX={l:LANG,map,rx:new RegExp('(?<![\\p{L}\\p{N}])('+[...new Set(keys)].map(k=>k.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')).join('|')+')(?![\\p{L}\\p{N}])','giu')};}
  const self=new Set([gT(g),g.t,...(g.sin||[])].map(x=>x.toLowerCase()));let out='',last=0,n=0;const used=new Set();
  txt.replace(GLO_RX.rx,(mt,_1,off)=>{const k=mt.toLowerCase(),i=GLO_RX.map.get(k);if(i==null||i===g.i||self.has(k)||used.has(i)||n>=8)return mt;used.add(i);n++;
    out+=esc(txt.slice(last,off))+`<button class="link" data-grel="${i}" style="font-weight:500">${esc(mt)}</button>`;last=off+mt.length;return mt;});
  return out+esc(txt.slice(last));}catch(e){return esc(txt);}}
const gSleep=ms=>new Promise(r=>setTimeout(r,ms));
async function gloShow(g,k){const x=g.ej[k],R=gloResolve(x);if(!R){toast(TL('Esta estructura no está disponible en el modelo actual.','This structure is not available in the current model.','Esta estrutura não está disponível no modelo atual.'));return;}
  gloBusy=true;try{if(isPhone()&&sheetState!=='peek')setSheet('peek');
    clearLm();if(R.org)await showOrgan(R.org);else{await goTo(R.id);if(R.lm)showLm([R.lm],true);}
    await gSleep(1500);const url=gloSnap(R.lm?new V3(...R.lm[2]):orb.T.tgt.clone(),!!R.lm);
    if(url){const key=g.i+':'+k;GLO_IMG.set(key,url);gloDB.set(gPhKey(g,k),url);const ph=$('#gloList').querySelector(`[data-ph="${key}"]`);if(ph)ph.innerHTML=`<img src="${url}" alt="${esc(gloExLabel(x))}">`;}
  }finally{gloBusy=false;}}
function gloSnap(p,mark){try{renderer.render(scene,camera);const W=cv.width,H=cv.height;const v=p.clone().project(camera);
  let cx=(v.x+1)/2*W,cy=(1-v.y)/2*H;const sz=Math.round(Math.min(W,H)*(mark?0.5:0.62));const px=cx,py=cy;cx=Math.max(sz/2,Math.min(W-sz/2,cx));cy=Math.max(sz/2,Math.min(H-sz/2,cy));
  const o=document.createElement('canvas');o.width=o.height=320;const c=o.getContext('2d');
  const st=getComputedStyle(document.body);c.fillStyle=studio?'#000':(st.getPropertyValue('--stage').trim()||'#15181c');c.fillRect(0,0,320,320);
  c.drawImage(cv,cx-sz/2,cy-sz/2,sz,sz,0,0,320,320);
  if(mark){const mx=(px-(cx-sz/2))/sz*320,my=(py-(cy-sz/2))/sz*320;c.lineWidth=3;c.strokeStyle='rgba(0,0,0,.55)';c.beginPath();c.arc(mx,my,15,0,7);c.stroke();c.strokeStyle='#ffd34d';c.lineWidth=2.2;c.beginPath();c.arc(mx,my,15,0,7);c.stroke();c.fillStyle='#ffd34d';c.beginPath();c.arc(mx,my,4,0,7);c.fill();}
  return o.toDataURL('image/jpeg',0.86);}catch(e){console.warn('snap',e);return null;}}
function gloZoom(url,txt){const z=document.createElement('div');z.className='gloZoom';z.innerHTML=`<img src="${url}" alt=""><p>${esc(txt)}</p><div class="row"><a class="btn" download="corpus-${gKey(txt).replace(/ /g,'-')}.jpg" href="${url}">${TL('Guardar foto','Save photo','Salvar foto')}</a><button class="btn">${TL('Cerrar','Close','Fechar')}</button></div>`;
  z.onclick=e=>{if(e.target===z||e.target.tagName==='BUTTON')z.remove();};$('#stage').appendChild(z);}
$('#gloQ').addEventListener('input',()=>{gloOpen=-1;gloLim=150;renderGlo();const L=GLO&&gloFilter();if(L&&L.length&&$('#gloQ').value.trim()&&gKey(gT(L[0]))===gKey($('#gloQ').value)){gloOpen=L[0].i;renderGlo();}});
$('#gloCat').addEventListener('change',()=>{gloOpen=-1;gloLetter='';gloLim=150;renderGlo();});

