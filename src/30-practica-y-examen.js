/* ───────── Registro de mediciones ───────── */
let LOG=store.get('log',[]);if(!Array.isArray(LOG))LOG=[];
/* v173: antes se guardaba el tipo en el idioma de la pantalla y no se podía comparar al cambiar de idioma */
{const TY={'Active':'Activo','Passive':'Pasivo','Ativo':'Activo','Passivo':'Pasivo','Actif':'Activo','Passif':'Pasivo','Aktiv':'Activo','Passiv':'Pasivo'};for(const e of LOG)if(e&&TY[e.ty])e.ty=TY[e.ty];}
$('#patId').value=store.get('pat','');
$('#patId').addEventListener('input',e=>{store.set('pat',e.target.value.trim());renderLog();});
const pad=n=>String(n).padStart(2,'0');
const fdate=iso=>{const d=new Date(iso);return `${pad(d.getDate())}/${pad(d.getMonth()+1)}/${d.getFullYear()} ${pad(d.getHours())}:${pad(d.getMinutes())}`;};
function sideLabel(e){return e.s==='R'?(e.sided?'Derecho':'Hacia la derecha'):e.s==='L'?(e.sided?'Izquierdo':'Hacia la izquierda'):'—';}
$('#logSave').onclick=()=>{const p=$('#patId').value.trim();
  if(!p){$('#logMsg').textContent='Escribe un código de paciente antes de guardar.';$('#logMsg').style.color='var(--bad)';$('#patId').focus();return;}
  const e={t:new Date().toISOString(),p,jid:curJ.id,j:curJ.n,m:curM.n,s:(curJ.sided||curM.ax!=='x')?romSide:'',sided:curJ.sided,a:Math.round(romDeg(curM,angle)),ref:curM.sim?'':romRef(curM),ty:$('#logType').value};
  LOG.unshift(e);LOG=LOG.slice(0,500);store.set('log',LOG);$('#logMsg').textContent=`${TL('Guardado','Saved','Salvo')}: ${trW(e.j)}, ${trW(e.m).toLowerCase()}, ${e.a}°.`;$('#logMsg').style.color='var(--ok)';renderLog();};
function renderLog(){const p=$('#patId').value.trim();const rows=LOG.filter(e=>!p||e.p===p).slice(0,30);const tb=$('#logTbl');
  if(!rows.length) tb.innerHTML=`<tbody><tr><td class="muted">${p?TL('Sin mediciones para este paciente.','No measurements for this patient.','Sem medições para este paciente.'):TL('Aún no hay mediciones guardadas.','No measurements saved yet.','Ainda não há medições salvas.')} ${TL('Ajusta el ángulo con el deslizador y pulsa Guardar medición.','Set the angle with the slider and press Save measurement.','Ajuste o ângulo com o controle deslizante e toque em Salvar medição.')}</td></tr></tbody>`;
  else tb.innerHTML='<thead><tr><th>Fecha</th><th>Paciente</th><th>Movimiento</th><th>Lado</th><th>Tipo</th><th style="text-align:right">Ángulo</th><th style="text-align:right">% ref.</th><th></th></tr></thead><tbody>'+
    rows.map(e=>`<tr><td>${fdate(e.t)}</td><td>${esc(e.p)}</td><td>${esc(e.j)} · ${esc(e.m.toLowerCase())}</td><td>${sideLabel(e)}</td><td>${esc(trW(e.ty))}</td><td style="text-align:right;font-family:var(--f-mono)">${e.a}°</td><td style="text-align:right;font-family:var(--f-mono);color:${!e.ref?'var(--muted)':e.a>=e.ref*0.9?'var(--ok)':'var(--warn)'}">${e.ref?Math.round(e.a/e.ref*100)+'%':'—'}</td><td><button class="link" data-del="${e.t}">Borrar</button></td></tr>`).join('')+'</tbody>';
  tb.querySelectorAll('[data-del]').forEach(b=>b.onclick=()=>{LOG=LOG.filter(x=>x.t!==b.dataset.del);store.set('log',LOG);renderLog();});
  const cmp=$('#cmp'),ty=$('#logType').value;
  if(p&&curJ.sided){const last=s=>LOG.find(e=>e.p===p&&e.jid===curJ.id&&e.m===curM.n&&e.s===s&&e.ty===ty);const r=last('R'),l=last('L');
    if(r&&l){const d=Math.abs(r.a-l.a),pct=Math.round(d/Math.max(r.a,l.a,1)*100);cmp.innerHTML=`<b>${trW(curJ.n)}, ${trW(curM.n).toLowerCase()} (${trW(ty).toLowerCase()}):</b> ${TL('derecho','right','direito')} ${r.a}° · ${TL('izquierdo','left','esquerdo')} ${l.a}° · ${TL('diferencia','difference','diferença')} <b style="color:${pct>10?'var(--warn)':'var(--ok)'}">${d}° (${pct} %)</b>`;}
    else cmp.textContent=TL('Para comparar los dos lados, guarda este movimiento y el mismo tipo de medición en cada lado para este paciente.','To compare both sides, save this movement and the same type of measurement on each side for this patient.','Para comparar os dois lados, salve este movimento e o mesmo tipo de medição em cada lado para este paciente.');}
  else cmp.textContent=p?'La comparación de lados aplica a articulaciones de las extremidades.':'Escribe un código de paciente para ver su historial y comparar lados.';}
$('#logType').onchange=renderLog;
$('#logCsv').onclick=async()=>{const p=$('#patId').value.trim();const rows=LOG.filter(e=>!p||e.p===p);
  const csv=['fecha,paciente,articulacion,movimiento,lado,tipo,angulo_grados,referencia_grados'].concat(rows.map(e=>[e.t,e.p,e.j,e.m,sideLabel(e),e.ty,e.a,e.ref].map(v=>`"${String(v).replace(/"/g,'""')}"`).join(','))).join('\n');
  try{await navigator.clipboard.writeText(csv);$('#logMsg').textContent=`${rows.length} mediciones copiadas como CSV.`;$('#logMsg').style.color='var(--ok)';}
  catch(err){const ta=$('#csvOut');ta.hidden=false;ta.value=csv;ta.select();$('#logMsg').textContent='Copia el texto seleccionado.';$('#logMsg').style.color='var(--muted)';}};
let clearArm=0;
$('#logClear').onclick=()=>{const p=$('#patId').value.trim();
  if(Date.now()-clearArm>4000){clearArm=Date.now();$('#logClear').textContent=p?`${TL('Confirmar: borrar todo de','Confirm: delete everything for','Confirmar: apagar tudo de')} ${p}`:'Confirmar: borrar todo el registro';setTimeout(()=>{$('#logClear').textContent='Borrar registro';},4000);return;}
  LOG=p?LOG.filter(e=>e.p!==p):[];store.set('log',LOG);clearArm=0;$('#logClear').textContent='Borrar registro';renderLog();};

/* ───────── Pestañas y modo ───────── */
let currentTab='sistemas';
function showTab(t){if(t!=='mov'&&typeof AM!=='undefined'&&AM.on)amStop();if(t!=='mov'&&typeof CT!=='undefined'&&CT.on)ctStop();currentTab=t;$$('.tabs button').forEach(b=>b.setAttribute('aria-selected',b.dataset.tab===t));['sistemas','planos','mov','estr','lec','glo'].forEach(x=>$('#tab-'+x).hidden=x!==t);if(t==='glo')gloLoad();if(t==='lec'&&typeof renderProg==='function')renderProg();if(t==='lec'&&typeof renderBio==='function')renderBio();if(t==='lec'&&typeof renderRC==='function')renderRC();if(t==='lec'&&typeof renderRoute==='function')renderRoute();if(t==='lec'&&typeof renderVars==='function')renderVars();if(t==='mov'&&typeof mvLigSetup==='function')mvLigSetup();
  applyPose();applyAgonists();store.set('tab',t);}
$$('.tabs button').forEach(b=>b.onclick=()=>showTab(b.dataset.tab));
function setMode(m){document.body.classList.toggle('mode-pro',m==='pro');document.body.classList.toggle('mode-stu',m!=='pro');$('#m-stu').setAttribute('aria-pressed',m!=='pro');$('#m-pro').setAttribute('aria-pressed',m==='pro');store.set('mode',m);if(m==='pro'&&quiz.on)stopQuiz();}
$('#m-stu').onclick=()=>setMode('stu');$('#m-pro').onclick=()=>setMode('pro');

/* ───────── Práctica ───────── */
const quiz={on:false,target:null,ok:0,n:0};
const qs=$('#quizSys');
qs.innerHTML='<option value="">Todas las capas visibles</option>'+Object.keys(SYS).filter(k=>k!=='piel').map(k=>`<option value="${k}">${SYS[k].n}</option>`).join('');
qs.value=store.get('quizSys','');
let QSTAT=store.get('qstat',{});
function quizStatLine(){const k=qs.value||'todos',s=QSTAT[k];return s&&s.n?` · ${TL('histórico en esta capa','history on this layer','histórico nesta camada')}: ${Math.round(s.ok/s.n*100)} % ${TL('de','of','de')} ${s.n}`:'';}
qs.onchange=async()=>{store.set('quizSys',qs.value);if(quiz.on){if(qs.value){setOn(qs.value,true);await loadSys(qs.value);}nextQ();}};
function nextQ(){const sel=qs.value;const pool=meshes.filter(m=>visibleDeep(m)&&m.material.opacity>0.1&&(!sel||m.userData.sys===sel)&&m.userData.c.es&&!m.userData.c.ins&&!sinId(m.userData.c));
  if(!pool.length){$('#quizMsg').textContent='Activa al menos una capa para practicar.';stopQuiz();return;}
  quiz.target=pool[Math.random()*pool.length|0].userData.c;$('#quizbar').textContent=TL('Toca: ','Tap: ','Toque: ')+label(quiz.target);$('#quizbar').hidden=false;}
async function startQuiz(){if(qs.value){setOn(qs.value,true);await loadSys(qs.value);}quiz.on=true;quiz.ok=0;quiz.n=0;select(null);$('#quizStart').hidden=true;$('#quizSkip').hidden=false;$('#quizStop').hidden=false;$('#quizMsg').textContent='Puntuación: 0 de 0';nextQ();}
function stopQuiz(){quiz.on=false;$('#quizbar').hidden=true;$('#quizStart').hidden=false;$('#quizSkip').hidden=true;$('#quizStop').hidden=true;}
function quizAnswer(m){quiz.n++;const c=m.userData.c,t=quiz.target;const ok=c.en===t.en&&c.side===t.side;if(ok)quiz.ok++;
  const k=qs.value||'todos';QSTAT[k]=QSTAT[k]||{ok:0,n:0};QSTAT[k].n++;if(ok)QSTAT[k].ok++;store.set('qstat',QSTAT);
  $('#quizMsg').innerHTML=(ok?`<b style="color:var(--ok)">Correcto.</b> `:`<b style="color:var(--bad)">${TL('Eso es','That is','Isso é')} ${esc(label(c))}.</b> ${TL('Buscabas','You were looking for','Você procurava')} ${esc(label(t))}. `)+`${TL('Puntuación','Score','Pontuação')}: ${quiz.ok} ${TL('de','of','de')} ${quiz.n}${quizStatLine()}`;
  if(!ok){const tm=findMesh(t.id);if(tm){tm.userData.hint=true;refreshState(tm);setTimeout(()=>{tm.userData.hint=false;refreshState(tm);},1500);}}
  nextQ();}
$('#quizStart').onclick=startQuiz;$('#quizStop').onclick=stopQuiz;$('#quizSkip').onclick=()=>{quiz.n++;$('#quizMsg').textContent=`${TL('Era','It was','Era')} ${label(quiz.target)}. ${TL('Puntuación','Score','Pontuação')}: ${quiz.ok} ${TL('de','of','de')} ${quiz.n}`;nextQ();};

/* ───────── Bibliografía y revisión abierta ───────── */
const REFS={
 mus:['Moore KL, Dalley AF, Agur AMR. <i>Anatomía con orientación clínica</i>. 9.ª ed. Wolters Kluwer; 2022.','Netter FH. <i>Atlas de anatomía humana</i>. 8.ª ed. Elsevier; 2023.','Kendall FP et al. <i>Músculos: pruebas funcionales, postura y dolor</i>. 5.ª ed. Marbán; 2007.','Avers D, Brown M. <i>Daniels y Worthingham. Técnicas de balance muscular</i>. 10.ª ed. Elsevier; 2019.','Kapandji AI. <i>Fisiología articular</i>. 6.ª ed. Panamericana; 2012.'],
 lig:['Moore KL, Dalley AF, Agur AMR. <i>Anatomía con orientación clínica</i>. 9.ª ed. 2022.','Rouvière H, Delmas A. <i>Anatomía humana descriptiva, topográfica y funcional</i>. 11.ª ed. Elsevier Masson; 2005.','Kapandji AI. <i>Fisiología articular</i>. 6.ª ed. 2012.','Magee DJ. <i>Ortopedia</i> (valoración). 6.ª ed. Elsevier; 2014.'],
 bone:['Moore KL, Dalley AF, Agur AMR. <i>Anatomía con orientación clínica</i>. 9.ª ed. 2022.','Rouvière H, Delmas A. <i>Anatomía humana</i>. 11.ª ed. 2005.','Netter FH. <i>Atlas de anatomía humana</i>. 8.ª ed. 2023.'],
 gen:['Moore KL, Dalley AF, Agur AMR. <i>Anatomía con orientación clínica</i>. 9.ª ed. 2022.','Standring S (ed.). <i>Gray’s Anatomy</i>. 42.ª ed. Elsevier; 2020.','FIPAT. <i>Terminologia Anatomica</i>. 2.ª ed. 2019.']};
function refsFor(inf,c){const k=inf?inf.kind:'gen';const list=REFS[k]||REFS.gen;
  return `<details class="refs"><summary>${TL('Bibliografía de referencia','Reference bibliography','Bibliografia de referência')}</summary><p>${TL('Ficha redactada a partir de la bibliografía anatómica y clínica estándar; verifica siempre los datos en las fuentes:','Record written from standard anatomical and clinical references; always check the data against the sources:','Ficha redigida a partir da bibliografia anatômica e clínica padrão; confira sempre os dados nas fontes:')}</p><ol>${list.map(r=>`<li>${r}</li>`).join('')}</ol><p>${TL('Nomenclatura','Nomenclature','Nomenclatura')}: Terminologia Anatomica (FIPAT). ${TL('Modelo','Model','Modelo')}: ${c.sys.startsWith('f_')?'HuBMAP Human Reference Atlas (Visible Human Female), CC BY 4.0':(typeof HRA!=='undefined'&&HRA.ids.has(c.id))?'HuBMAP Human Reference Atlas (Heart / Blood Vasculature, Male v1.3; Browne y Schlehlein 2024), CC BY 4.0':'Z-Anatomy / BodyParts3D, CC BY-SA 4.0'}.</p></details>`;}
const REPO='https://github.com/ftjrodriguez-arch/corpus-atlas';
function reviewURL(c,inf){const d=inf?inf.d:{};const lines=Object.entries(d).filter(([,v])=>v&&typeof v==='string').map(([k,v])=>`- **${k}**: ${v}`).join('\n').slice(0,4500);
  const body=`**Estructura:** ${c.es} (${c.la||'—'})\n**Término del atlas:** ${c.en} · id \`${c.id}\` · capa ${c.sys}${c.side?' · lado '+c.side:''}\n\n### ¿Qué hay que corregir?\n(escribe aquí la corrección)\n\n### Fuente que lo respalda\n(libro, artículo o guía, con página si es posible)\n\n### Tu perfil (opcional)\n(p. ej. anatomista, fisioterapeuta, estudiante de 3.º)\n\n---\n<details><summary>Ficha actual</summary>\n\n${lines}\n</details>`;
  return `${REPO}/issues/new?labels=correcci%C3%B3n&title=${encodeURIComponent('Corrección: '+c.es)}&body=${encodeURIComponent(body)}`;}

/* ───────── Enlaces para compartir una vista exacta ───────── */
const PUBLIC_URL='https://ftjrodriguez-arch.github.io/corpus-atlas/';
const r3=x=>Math.round(x*1000)/1000;
function shareState(){const v=snapshot('');delete v.n;v.cam={t:v.cam.t.map(r3),r:r3(v.cam.r),th:r3(v.cam.th),ph:r3(v.cam.ph)};
  v.sys=Object.fromEntries(Object.entries(v.sys).filter(([k])=>sexOk(k)&&k!=='importado').map(([k,o])=>[k,[o.on?1:0,r3(o.op)]]));
  v.planes=Object.fromEntries(Object.entries(v.planes).filter(([,p])=>p.show||p.cut).map(([k,p])=>[k,Object.assign({pos:r3(p.pos),show:p.show,cut:p.cut},p.inv?{inv:true}:{})]));
  v.b=BODY;if(xray)v.x=1;if(studio)v.st=1;if(selected)v.sel=selected.m.userData.c.id;if(disStage>=0)v.d=disStage;if(currentTab!=='sistemas')v.tab=currentTab;
  if(gait.on)v.g=[Math.round(gait.p),gait.pat];if(DIS_FLT)v.df=1;if(typeof LANG!=='undefined'&&LANG!=='es')v.l=LANG;if(!v.hidden.length)delete v.hidden;return v;}
const b64u=str=>btoa(unescape(encodeURIComponent(str))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
const unb64u=str=>decodeURIComponent(escape(atob(str.replace(/-/g,'+').replace(/_/g,'/'))));
function shareLink(){const base=/github\.io$|^localhost$|^127\./.test(location.hostname)?location.origin+location.pathname:PUBLIC_URL;return base+'#v='+b64u(JSON.stringify(shareState()));}
function toast(t){const el=$('#toast');el.textContent=t;el.hidden=false;clearTimeout(toast.t);toast.t=setTimeout(()=>el.hidden=true,3800);}
$('#shareBtn').onclick=async()=>{const url=shareLink();let ok=false;
  try{if(navigator.share&&matchMedia('(pointer:coarse)').matches){await navigator.share({title:'Corpus · Atlas anatómico 3D',url});return;}}catch(e){}
  try{await navigator.clipboard.writeText(url);ok=true;}catch(e){}
  if(!ok){const ta=document.createElement('textarea');ta.value=url;document.body.appendChild(ta);ta.select();try{ok=document.execCommand('copy');}catch(e){}ta.remove();}
  toast(ok?'Enlace copiado: quien lo abra verá el atlas exactamente así.':'No se pudo copiar automáticamente: '+url);};
async function applyShared(v){
  if(v.l&&typeof setLang==='function')setLang(v.l);
  if(v.b&&v.b!==BODY)setBody(v.b);
  const sys={};for(const k in (v.sys||{})){const o=v.sys[k];sys[k]={on:!!o[0],op:o[1]};}
  for(const k in SYS)if(sexOk(k)&&k!=='importado'&&!(k in sys))sys[k]={on:false,op:SYS[k].op};
  const planes={};for(const k in PLANES)planes[k]=(v.planes||{})[k]||{pos:PLANES[k].pos,show:false,cut:false};
  loadView({cam:v.cam,sys,planes,hidden:v.hidden||[]});orb.tgt.copy(orb.T.tgt);orb.r=orb.T.r;orb.th=orb.T.th;orb.ph=orb.T.ph;
  if(v.x)setXray(true);if(v.st)setStudio(true);
  if(typeof v.d==='number'){disStage=v.d;if(v.df){const st=DISL()[v.d];DIS_FLT=st&&st.flt||null;applySystems();}renderDis();}
  if(v.tab)showTab(v.tab);
  if(v.g){showTab('mov');setGait(true);gait.p=v.g[0];if(v.g[1])setGaitPattern(v.g[1]);gait.play=false;$('#gaitPlay').textContent='Reproducir';gaitUpdate();}
  if(v.sel){const c=entry(v.sel);if(c){await loadSys(c.sys);const m=findMesh(c.id);if(m)select(m,null);}}
}
function readHash(){const h=location.hash.match(/#v=([A-Za-z0-9_-]+)/);if(!h)return null;try{return JSON.parse(unb64u(h[1]));}catch(e){return null;}}

/* ───────── Etiquetas sobre el modelo, imagen y modo clase ───────── */
const PINS=[];let pinMode=false;const SVGNS='http://www.w3.org/2000/svg';const pinSvg=$('#pinSvg');
function addPin(m,local){if(PINS.some(p=>p.m===m))return;const el=document.createElement('div');el.className='pin';el.title=TL('Quitar esta etiqueta','Remove this label','Remover este rótulo');
  const ln=document.createElementNS(SVGNS,'line'),dot=document.createElementNS(SVGNS,'circle');dot.setAttribute('r','3.2');pinSvg.append(ln,dot);labelsEl.appendChild(el);
  const P={m,local,el,ln,dot,txt:''};el.onclick=()=>removePin(P);PINS.push(P);}
function removePin(P){P.el.remove();P.ln.remove();P.dot.remove();PINS.splice(PINS.indexOf(P),1);}
function clearPins(){while(PINS.length)removePin(PINS[0]);}
/* v173 (AUDITORIA6): una pieza que en pantalla casi no se ve (p. ej. el ligamento interóseo escafosemilunar visto de canto, una raya
   sin grosor) dejaría un rótulo en el vacío: no se rotula si su área proyectada es menor de PIN_AREA px² (CSS). Antes se decidía por
   la orientación de la normal media de las láminas y se ocultaban también piezas que sí se ven (disco articular, colateral radial
   del codo, porciones del deltoideo, coracoacromial). Área: suma de las áreas de sus triángulos proyectados, la mitad (una
   superficie cerrada se proyecta por delante y por detrás), con hasta 1500 triángulos de muestra. Se recalcula cada 350 ms. */
const PIN_AREA=4,_pcA=new THREE.Vector3(),_pcB=new THREE.Vector3(),_pcC=new THREE.Vector3();
function pinCanto(P){const t=performance.now();if(P.canT&&(t-P.canT<350||PLY.rf>2))return !!P.can;P.canT=t;PLY.rf++;/* v173 (AUDITORIA9): como mucho 3 por fotograma (antes todos a la vez cada 350 ms: tirones de 15-20 ms con la CPU frenada) */
  const m=P.m,g=m.geometry,pa=g.attributes.position,ix=g.index,nt=Math.floor((ix?ix.count:pa.count)/3);if(!nt)return P.can=false;
  const r=renderer.domElement.getBoundingClientRect(),hw=r.width/2,hh=r.height/2,st=Math.max(1,Math.floor(nt/1500));m.updateWorldMatrix(true,false);
  const pr=(i,o)=>{o.fromBufferAttribute(pa,i).applyMatrix4(m.matrixWorld).project(camera);o.x*=hw;o.y*=hh;};let A=0,k=0;
  for(let q=0;q<nt;q+=st){const i0=ix?ix.getX(q*3):q*3,i1=ix?ix.getX(q*3+1):q*3+1,i2=ix?ix.getX(q*3+2):q*3+2;pr(i0,_pcA);pr(i1,_pcB);pr(i2,_pcC);
    A+=Math.abs((_pcB.x-_pcA.x)*(_pcC.y-_pcA.y)-(_pcC.x-_pcA.x)*(_pcB.y-_pcA.y))/2;k++;}
  P.ar=A*(nt/k)/2;return P.can=P.ar<PIN_AREA;}
/* v173 (AUDITORIA8, AUDITORIA9): colocación de los rótulos con líneas guía por coste. Cada rótulo va en la columna de su lado (la
   izquierda o la derecha del lienzo, según dónde cae su punto) y a una altura; se busca la colocación de menor coste. El lado es una
   restricción: ir a la columna del otro lado cuesta más que un cruce (en la novena auditoría costaba menos y el peroneoastragalino
   anterior acababa entre las porciones del ligamento medial). Coste: cajas solapadas
   (prohibido), caja sobre un punto señalado (el suyo o el de otra pieza), líneas que se cruzan, línea que atraviesa otra caja, línea que
   pasa a menos de 6 px de otro punto, dos líneas juntas en paralelo (< 8 px en su tramo central), la distancia vertical entre la caja y su
   punto (castigo progresivo, sin escalón) y la longitud de la línea. Se parte del reparto de
   siempre (cada columna ordenada por la altura de su punto) y se mejora moviendo un rótulo cada vez (alturas candidatas cada 6 px y junto a
   las cajas y los puntos vecinos) o intercambiando dos rótulos, hasta que nada mejora. Si el punto queda bajo la columna, la línea sale del
   borde de arriba o de abajo de la caja.
   Tiempo: mientras la imagen se mueve se parte de la colocación anterior (sin saltos) y el cálculo se corta a los PIN_BM ms (también en el
   bucle de intercambios); un punto que pasa cerca del centro no cambia de columna hasta alejarse PIN_HYS del ancho, y un rótulo solo pasa a
   la otra columna si eso baja el coste en más de PIN_SW (histéresis: al girar la muñeca los rótulos saltaban de lado a cada fotograma). Con la imagen quieta (200 ms) se hace el cálculo completo desde el reparto de
   partida y desde la colocación que traía el movimiento, repartido en trozos de PIN_BQ ms por fotograma (antes era de una vez: 0,4 s de
   bloqueo con la CPU frenada ×4); se queda el de menor coste.
   En el teléfono solo se usa la parte del lienzo que no tapa la hoja inferior, y un punto que queda detrás de la hoja no se rotula.
   Si el módulo limita los rótulos (amPzMax: rodilla), los que pasan del límite se quedan en su punto, sin caja ni línea; tocar la pieza
   la selecciona y saca su rótulo. */
const PLY={sig:'',sigT:0,done:false,vb:0,vbT:-1e9,mv:{k:0,q:0,a:0,b:1,sw:false,it:0},cs:null,rm:0,rmT:-1e9},PIN_BM=3,PIN_BQ=5,PIN_HYS=.1,PIN_SW=3000;
function pinVisBot(r){const t=performance.now();if(t-PLY.vbT>250||t<PLY.vbT){PLY.vbT=t;let b=r.height;
    if(isPhone()){const pn=document.getElementById('panel');if(pn){const pt=pn.getBoundingClientRect().top-r.top;if(pt<b)b=Math.max(0,pt);}}PLY.vb=b;}return PLY.vb;}
/* margen derecho de la columna de la derecha: el ancho de la barra de herramientas de la vista si está dentro del lienzo y a la vista
   (antes, siempre 58–62 px; en el teléfono y en el escritorio esa barra no está en el lienzo y la columna derecha quedaba 60 px más adentro, sobre la pieza) */
function pinRm(r){const t=performance.now();if(t-PLY.rmT<500&&t>=PLY.rmT)return PLY.rm;PLY.rmT=t;let m=0;const cv=renderer.domElement.getBoundingClientRect();
  for(const e of document.querySelectorAll('.tools,.legend')){if(e.offsetParent===null)continue;const q=e.getBoundingClientRect();if(q.width<1||q.left>=cv.right||q.right<=cv.right-120||q.bottom<=cv.top||q.top>=cv.bottom)continue;m=Math.max(m,cv.right-q.left+4);}
  return PLY.rm=m;}
/* v173 (AUDITORIA17): 1 si la cámara está exactamente en su objetivo y las piezas separadas del taller en su sitio. Va en las firmas de la colocación: el cálculo quieto se rehace al llegar, con las posiciones finales */
function pinCamQuiet(){if(orb.th!==orb.T.th||orb.ph!==orb.T.ph||orb.r!==orb.T.r||!orb.tgt.equals(orb.T.tgt))return 0;if(typeof AM!=='undefined'&&AM.on&&AM.seps)for(const m of AM.seps){const t=m.userData.offT;if(t&&!m.position.equals(t))return 0;}return 1;}
function pinHide(P){P.el.hidden=true;P.ln.style.display=P.dot.style.display='none';}
/* v173 (AUDITORIA10): puntos de la propia pieza en pantalla (14 vértices repartidos, índices fijos por pieza) para que ninguna caja de rótulo tape una lámina o un ligamento
   (colateral tibial: las cajas de sus dos porciones quedaban encima de las propias porciones). Solo las piezas articulares; los huesos son grandes y las cajas van en los bordes */
const _psV=new THREE.Vector3();
function pinSamples(P,r){const g=P.m.geometry,pa=g.attributes.position,n=pa.count;if(!P._smI||P._smN!==n){P._smN=n;P._smI=[];const k=Math.min(14,n);for(let q=0;q<k;q++)P._smI.push(Math.floor((q+.5)*n/k));}
  const hw=r.width/2,hh=r.height/2,o=[];let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;for(const i of P._smI){_psV.fromBufferAttribute(pa,i);P.m.localToWorld(_psV);_psV.project(camera);const x=(_psV.x+1)*hw,y=(1-_psV.y)*hh;o.push(x,y);if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y;}
  return {p:o,x0,y0,x1,y1};}
function layoutPins(r){if(!PINS.length)return;PLY.rf=0;PLY.ob=[];const items=[];const cx=r.width/2,teach=document.body.classList.contains('teach'),gap=teach?40:26,pad=10,vb=pinVisBot(r);
  for(const P of PINS){const t=P.m.userData.pinTxt&&currentTab==='mov'?P.m.userData.pinTxt:P.m.userData.pinShort&&JV?P.m.userData.c.es:label(P.m.userData.c);if(t!==P.txt){P.txt=t;P.el.textContent=t;P.w=P.el.offsetWidth;P.h=P.el.offsetHeight;}
    const v=(P.amB?P.m.localToWorld(P.local.clone()):kpL2W(P.m,P.local.clone())).project(camera);/* v173: en los módulos el vértice es de la propia pieza y la matriz de la pieza lleva la postura (kpL2W lo dejaba en reposo con las posturas en la GPU) */let ok=visibleDeep(P.m)&&v.z<1&&Math.abs(v.x)<1.05&&Math.abs(v.y)<1.05&&!(P.amB&&typeof amPzOcc==='function'&&amPzOcc(P))&&!P.camOcc&&!(P.amB&&pinCanto(P));
    const ix=(v.x+1)/2*r.width,iy=(1-v.y)/2*r.height;if(ok&&vb<r.height-1&&iy>vb-4)ok=false;/* punto detrás de la hoja inferior del teléfono */
    P.ok=ok;if(!ok){pinHide(P);continue;}
    items.push({P,x:ix,y:iy,w:P.w,h:P.h,sm:P.amB==='articular'?pinSamples(P,r):null});}
  /* v173: una pieza que casi no se ve (< 10 px²) no se rotula si su punto cae a menos de 6 px del de otra pieza: serían dos rótulos para el mismo sitio (disco articular del codo sobre el radiocubital palmar) */
  for(let n=items.length-1;n>=0;n--){const a=items[n];if(!(a.P.amB&&a.P.ar<10))continue;if(items.some(o=>o!==a&&!(o.P.amB&&o.P.ar<10)&&Math.hypot(o.x-a.x,o.y-a.y)<6)){a.P.ok=false;pinHide(a.P);items.splice(n,1);}}
  /* v173 (AUDITORIA9): límite de rótulos con caja (rodilla: 12). Van primero la pieza elegida y luego las que más se ven en pantalla; la que ya tenía caja
     cuenta como si se viera 2,5 veces más, para que no se cambien a cada fotograma. Las demás se quedan con su punto */
  const mx=typeof amPzMax==='function'?amPzMax():0;
  /* v173 (AUDITORIA13): tobillo de frente en el teléfono: el peroneoastragalino anterior queda como anillo sin caja (su punto está casi bajo el del calcaneoperoneo y las dos cajas juntas no dejaban ver cuál es cuál; con el calcaneoperoneo como anillo la línea del anterior seguía pasando a 2 px de su punto); de lado conserva su nombre */
  /* v173 (AUDITORIA14): regla de los anillos. Si la línea de un rótulo pasa por el punto o por debajo de la caja de otro, ese rótulo se queda en anillo (sin caja): se decide con la colocación terminada (`pinRingPick`) y se repite la colocación sin él; la marca `_rg` se borra cuando cambia la firma de los puntos (`PLY.s0`) */
  const rgOn=typeof AM!=='undefined'&&AM.on&&AM.sec==='pz'&&!!AM.mod&&PIN_RG;const cq=pinCamQuiet();let s0=Math.round(r.width)+'|'+Math.round(vb)+'|'+(teach?1:0)+'|'+(rgOn?1:0)+'|'+cq;for(const i of items)s0+='|'+i.P.txt.length+','+i.w+','+i.h+','+Math.round(i.x*10)+','+Math.round(i.y*10);
  if(s0!==PLY.s0){PLY.s0=s0;PLY.s0T=performance.now();PLY.rgN=0;for(const P of PINS)P._rg=false;}const fresh=items.every(i=>!i.P.amB||(i.P.canT||0)>PLY.s0T),calm=fresh&&performance.now()-(PLY.s0T||0)>250;/* v173 (AUDITORIA17): «fresh»: el área de cada pieza (pinCanto, cada 350 ms) ya se midió con los puntos quietos; el límite y la regla de los anillos desempatan por el área y, medida a media vuelta de la cámara, el desempate cambiaba según la sesión (popliteoperoneo 202 px² frente a cápsula tibioperonea 200 px² en la rodilla de frente) */
  const fz=mx&&AM.mod&&AM.mod.id==='tobillo'&&Math.abs(Math.sin(orb.th))<.5?items.filter(i=>/^Anterior talofibular ligament$/.test(i.P.m.userData.c.en)):[];if(rgOn)for(const i of items)if(i.P._rg&&!fz.includes(i))fz.push(i);const nrg=rgOn?fz.filter(i=>i.P._rg).length:0;/* la caja que deja un rótulo pasado a anillo no la ocupa otra pieza (volvía a cambiar el reparto de la rodilla) */for(const i of fz)items.splice(items.indexOf(i),1);
  if((mx&&items.length>mx-nrg)||fz.length){const sel=typeof amPzSelM==='function'?amPzSelM():null,pri=typeof AM!=='undefined'&&AM.on&&AM.mod&&typeof AM_PZPRI!=='undefined'?AM_PZPRI[AM.mod.id]:null,/* v173 (AUDITORIA12): los ligamentos que se lesionan más (tobillo del teléfono: peroneoastragalino anterior y calcaneoperoneo) conservan su caja antes que los huesos */sc=i=>i.P.m===sel?1e12:(pri&&pri.test(i.P.m.userData.c.en)?1e9:0)+(i.P.ar||0)*(i.P._full&&!calm?2.5:1);/* v173 (AUDITORIA17): la ventaja de la que ya tenía caja (2,5) solo vale mientras los puntos se mueven; quietos (250 ms sin cambiar), manda el área: antes el reparto final dependía de qué piezas tenían caja durante el giro de la cámara */items.sort((a,b)=>sc(b)-sc(a)||PINS.indexOf(a.P)-PINS.indexOf(b.P));
    for(const i of fz.concat(mx?items.splice(Math.max(1,mx-nrg)):[])){const P=i.P;P._full=false;P.ok=false;P.el.hidden=true;P.ln.style.display='none';P.dot.style.display='';P.dot.setAttribute('cx',i.x);P.dot.setAttribute('cy',i.y);P.dot.setAttribute('class','hu');P.dot.setAttribute('r','3.6');PLY.ob.push({x:i.x,y:i.y,P,sm:i.sm});}
    items.sort((a,b)=>PINS.indexOf(a.P)-PINS.indexOf(b.P));}
  for(const i of items){const P=i.P;P._full=true;P.el.hidden=false;P.ln.style.display=P.dot.style.display='';P.dot.removeAttribute('class');P.dot.setAttribute('r','3.2');}
  if(!items.length)return;
  const rm=pinRm(r),W=r.width;let sig=Math.round(W)+'|'+Math.round(vb)+'|'+(teach?1:0)+'|'+cq;for(const i of items)sig+='|'+i.P.txt.length+','+i.w+','+i.h+','+Math.round(i.x*10)+','+Math.round(i.y*10);/* v173 (AUDITORIA17): firmas a 0,1 px (antes, 2 px): la cámara y las piezas separadas se acercan a su sitio poco a poco, y con 2 px el cálculo quieto empezaba con los puntos aún moviéndose por debajo del píxel; el resultado dependía del fotograma en que empezaba */
  const now=performance.now();let still=sig===PLY.sig;/* v173 (AUDITORIA11): rótulos nuevos con la misma firma que los anteriores (se quitan y se vuelven a crear al cambiar de sección y volver) no tienen colocación guardada: cada caja caía a la altura de su punto y se solapaban (dedos de lado, teléfono) */if(still&&items.some(i=>i.P._s==null))still=false;if(!still){PLY.sig=sig;PLY.sigT=now;PLY.done=false;PLY.cs=null;PLY.tw=0;}
  /* lado de cada rótulo: el de su punto; en movimiento, un punto a menos de PIN_HYS·W del centro sigue en la columna que tenía */
  for(const i of items){const n=i.x>=cx+(i.P.amB==='oseo'&&typeof AM!=='undefined'&&AM.on&&AM.mod&&AM.mod.id==='muneca'&&Math.abs(Math.sin(orb.th))<.5?Math.max(6,.012*W):0)?1:0,P=i.P;/* un hueso de la muñeca a menos de 6 px (1,2 % del ancho) a la derecha del centro (el radio) cuenta como central y va a la izquierda: su línea cruzaba el cúbito. Solo ese caso: con cualquier punto la columna contraria sube en el escritorio */i.nat=!still&&P._nat!=null&&Math.abs(i.x-cx)<PIN_HYS*W?P._nat:n;}
  const sv=(k,l)=>{for(const i of items){i.P[k]=i.s;i.P[l]=i.ly;}},ld=(k,l)=>{for(const i of items){i.s=i.P[k];i.ly=i.P[l];}};
  if(!still){/* en movimiento: parte de la colocación anterior y como mucho PIN_BM ms */
    pinWarm(items,vb);const st=PLY.mv;st.q=0;st.it=0;st.lim=null;st.pr=null;pinSolve(items,W,vb,cx,gap,pad,rm,st,PIN_BM);sv('_s','_ly');}
  else if(!PLY.done&&now-PLY.sigT>200){/* quieta: cálculo completo en trozos de PIN_BQ ms por fotograma, primero desde el reparto de partida y luego
      desde la colocación que traía el movimiento; se queda la de menor coste (con empate, la del reparto de partida) */
    if(!PLY.cs){pinStart(items,vb,gap);sv('_cs','_cly');for(const i of items){i.s=i.nat;i.ly=Math.min(pinYHi(i,vb),Math.max(pinYLo(i,vb),i.y));}sv('_ws','_wly');
      PLY.cs={k:0,q:0,a:0,b:1,sw:false,it:0,fin:false};PLY.ws={k:0,q:0,a:0,b:1,sw:false,it:0,fin:false};}
    for(const [S,k,l] of [[PLY.cs,'_cs','_cly'],[PLY.ws,'_ws','_wly']]){if(S.fin)continue;const rem=PIN_BQ-(performance.now()-now);if(rem<.5)break;
      ld(k,l);S.fin=pinSolve(items,W,vb,cx,gap,pad,rm,S,rem);sv(k,l);if(!S.fin)break;}
    if(PLY.cs.fin&&PLY.ws.fin){ld('_ws','_wly');const c0=pinSolve(items,W,vb,cx,gap,pad,rm,null,0);ld('_cs','_cly');const c1=pinSolve(items,W,vb,cx,gap,pad,rm,null,0);
      if(c0<c1-1)ld('_ws','_wly');sv('_s','_ly');PLY.done=true;PLY.tw=now;}
    else ld('_s','_ly');}
  else ld('_s','_ly');
  /* al terminar el cálculo quieto, las cajas se deslizan 0,26 s de la colocación del movimiento a la definitiva (antes saltaban de columna de golpe) */
  const tw0=PLY.tw&&now-PLY.tw<260?PLY.tw:0,te=tw0?1-Math.pow(1-(now-tw0)/260,3):1;
  for(const i of items){if(i.s==null||i.ly==null){i.s=i.nat;i.ly=i.y;}const P=i.P,s=i.s,lx0=s?W-pad-P.w-rm:pad;if(tw0&&P._tw!==tw0){P._tw=tw0;P._tx=P.lx;P._ty=P.ly;}
    let lx=lx0,ly=i.ly;if(tw0&&P._tx!=null&&P._ty!=null){lx=P._tx+(lx0-P._tx)*te;ly=P._ty+(ly-P._ty)*te;}
    const g=pinGeo(i,s,ly,lx);i.g=g;P._nat=i.nat;P.side=s;P.ax=i.x;P.ay=i.y;P.lx=lx;P.ly=ly;P.at=g.at;
    P.el.style.left=lx+'px';P.el.style.top=(ly-P.h/2)+'px';
    P.ln.setAttribute('x1',g.ax);P.ln.setAttribute('y1',g.ay);P.ln.setAttribute('x2',i.x);P.ln.setAttribute('y2',i.y);P.dot.setAttribute('cx',i.x);P.dot.setAttribute('cy',i.y);}
  if(rgOn&&fresh&&PLY.done&&PLY.tw&&now-PLY.tw>=300){const bad=(PLY.rgN||0)<3?pinRingPick(items):[];if(bad.length){for(const P of bad)P._rg=true;PLY.rgN=(PLY.rgN||0)+1;PLY.sig='';PLY.done=false;}else pinNearFix(items,vb,gap);/* el ajuste de la línea junto a un punto va después de la regla de los anillos, con esta ya estable */}}
/* v173 (AUDITORIA14): rótulos cuya línea pasa por el punto o por debajo de la caja de otro (con la colocación terminada). Devuelve los que se quedan en anillo: primero el que más líneas así tiene
   (con empate, la pieza que menos se ve); nunca la pieza elegida, las de prioridad clínica (AM_PZPRI) ni, en el tobillo, el tibioperoneo anterior. Quitar un rótulo quita las líneas suyas y las que pasaban bajo su caja */
const PIN_MD=9,PIN_RG=!/[?&]norg\b/.test(location.search),PIN_BN=!/[?&]nobone\b/.test(location.search);
/* 1 si la pieza es de rango clínico en el módulo abierto (AM_PZRNK) */
const pinRk=i=>{const r=typeof AM_PZRNK!=='undefined'&&AM.on&&AM.mod?AM_PZRNK[AM.mod.id]:null;return r&&r.test(i.P.m.userData.c.en)?1:0;};
function pinRingPick(it){const sel=typeof amPzSelM==='function'?amPzSelM():null,pri=typeof AM_PZPRI!=='undefined'&&AM.mod?AM_PZPRI[AM.mod.id]:null,prot=i=>i.P.m===sel||(PIN_BN&&i.P.amB==='oseo')/* v173 (AUDITORIA15): los huesos de la articulación nunca pasan a anillo (la tibia en la rodilla) */||(pri&&pri.test(i.P.m.userData.c.en))||(AM.mod&&AM.mod.id==='tobillo'&&/^Anterior tibiofibular ligament$/.test(i.P.m.userData.c.en));/* tobillo: el tibioperoneo anterior (sindesmosis) tampoco pasa a anillo */
  const sp=(g,px,py)=>{const vx=g.px-g.ax,vy=g.py-g.ay,L2=vx*vx+vy*vy||1;let t=((px-g.ax)*vx+(py-g.ay)*vy)/L2;t=t<0?0:t>1?1:t;return Math.hypot(g.ax+t*vx-px,g.ay+t*vy-py);};
  const sr=(g,q)=>{let t0=0,t1=1;const dx=g.px-g.ax,dy=g.py-g.ay,P=[-dx,dx,-dy,dy],Q=[g.ax-(q.l-1),(q.r+1)-g.ax,g.ay-(q.t-1),(q.b+1)-g.ay];for(let k=0;k<4;k++){if(P[k]===0){if(Q[k]<0)return false;}else{const t=Q[k]/P[k];if(P[k]<0){if(t>t1)return false;if(t>t0)t0=t;}else{if(t<t0)return false;if(t<t1)t1=t;}}}return t1-t0>1e-6;};
  const sx=(a,b)=>{const d=(p,q,r)=>(r.x-p.x)*(q.y-p.y)-(q.x-p.x)*(r.y-p.y),A={x:a.g.ax,y:a.g.ay},B={x:a.x,y:a.y},C={x:b.g.ax,y:b.g.ay},D={x:b.x,y:b.y},d1=d(C,D,A),d2=d(C,D,B),d3=d(A,B,C),d4=d(A,B,D);return((d1>0&&d2<0)||(d1<0&&d2>0))&&((d3>0&&d4<0)||(d3<0&&d4>0));};
  let E=[];for(const a of it){if(!a.g)continue;for(const c of it){if(a===c||!c.g||Math.hypot(a.x-c.x,a.y-c.y)<=4)continue;const bx=sr(a.g,c.g);if(bx||sp(a.g,c.x,c.y)<3)E.push({a,c,bx});}}
  /* dos líneas que se cruzan: se queda en anillo la de la pieza que menos se ve (si es de las que no se tocan, la otra) */
  for(let k=0;k<it.length;k++)for(let j=k+1;j<it.length;j++){const a=it[k],c=it[j];if(!a.g||!c.g||!sx(a,c))continue;let lo=(pinRk(a)-pinRk(c)||(a.P.ar||0)-(c.P.ar||0))<=0?a:c,hi=lo===a?c:a;if(prot(lo)){if(prot(hi))continue;[lo,hi]=[hi,lo];}E.push({a:lo,c:hi,bx:false,cr:true});}
  /* v173 (AUDITORIA18): dos puntos con caja a menos de PIN_MD px (9) no se distinguen (rodilla de lado en el teléfono: LCA a 6 y 7 px de las dos porciones del colateral tibial, con dos líneas que parecían una sola). Pasa a anillo el de la pieza que menos se ve, con el mismo orden que en los cruces */
  for(let k=0;k<it.length;k++)for(let j=k+1;j<it.length;j++){const a=it[k],c=it[j];if(!a.g||!c.g||Math.hypot(a.x-c.x,a.y-c.y)>=PIN_MD)continue;let lo=(pinRk(a)-pinRk(c)||(a.P.ar||0)-(c.P.ar||0))<=0?a:c,hi=lo===a?c:a;if(prot(lo)){if(prot(hi))continue;[lo,hi]=[hi,lo];}E.push({a:lo,c:hi,bx:false,cr:true});}
  const out=[];
  while(E.length){const n=new Map(),ad=(x)=>n.set(x,(n.get(x)||0)+1);for(const e of E){ad(e.a);if(e.bx&&!e.cr&&pinRk(e.a)>pinRk(e.c))ad(e.c);/* la línea es de una pieza de rango clínico y la caja de otra que no lo es: se puede quitar la caja */}let best=null;
    for(const [a,k] of n){if(prot(a))continue;const r=pinRk(a);if(!best||r<best.r||(r===best.r&&(k>best.k||(k===best.k&&(a.P.ar||0)<(best.a.P.ar||0)))))best={a,k,r};}
    if(!best){/* el rótulo de la línea es de los que no se tocan: se quita el de la caja si se puede */const e=E.find(e=>e.bx&&!prot(e.c));if(!e)break;best={a:e.c};}
    out.push(best.a.P);const x=best.a;E=E.filter(e=>e.a!==x&&!(e.c===x&&(e.bx||e.cr)));}
  return out;}
/* v173 (AUDITORIA19): con la colocación terminada, si la línea de un rótulo pasa a menos de 6 px del punto de otro rótulo, su caja se lleva al hueco libre de la misma columna más cercano a la altura de su punto, y que menos piezas tape, donde su línea no pase junto a ningún punto, no cruce otra línea ni atraviese otra caja (pelvis de frente en el teléfono: la línea del sacroespinoso pasaba a 4,8 px del punto del sacrotuberoso y parecía acabar en él). Devuelve true si movió alguna caja */
function pinNearFix(it,H,gap){const key=PLY.s0+'#'+PLY.sig+'#'+it.map(i=>i.g?Math.round(i.g.y):'-').join(',');if(PLY.nfK===key)return false;/* sin nada que arreglar con esta colocación: no se vuelve a buscar en cada fotograma */const sp=(ax,ay,bx,by,px,py)=>{const vx=bx-ax,vy=by-ay,L2=vx*vx+vy*vy||1;let t=((px-ax)*vx+(py-ay)*vy)/L2;t=t<0?0:t>1?1:t;return Math.hypot(ax+t*vx-px,ay+t*vy-py);};
  const nr=(g,x,y)=>sp(g.ax,g.ay,g.px,g.py,x,y),cr=(g,h)=>{const d=(p,q,r,s,t,u)=>(t-p)*(s-q)-(r-p)*(u-q);const d1=d(h.ax,h.ay,h.px,h.py,g.ax,g.ay),d2=d(h.ax,h.ay,h.px,h.py,g.px,g.py),d3=d(g.ax,g.ay,g.px,g.py,h.ax,h.ay),d4=d(g.ax,g.ay,g.px,g.py,h.px,h.py);return((d1>0&&d2<0)||(d1<0&&d2>0))&&((d3>0&&d4<0)||(d3<0&&d4>0));};
  const thr=(g,q)=>{const L=Math.hypot(g.px-g.ax,g.py-g.ay),n=Math.max(2,Math.ceil(L/2));for(let k=1;k<n;k++){const x=g.ax+(g.px-g.ax)*k/n,y=g.ay+(g.py-g.ay)*k/n;if(x>q.l-1&&x<q.r+1&&y>q.t-1&&y<q.b+1)return true;}return false;};
  const bad=(a,g)=>{for(const o of it){if(o===a||!o.g)continue;if(Math.hypot(a.x-o.x,a.y-o.y)>4&&nr(g,o.x,o.y)<6)return true;if(cr(g,o.g)||thr(g,o.g))return true;}return false;};
  for(const a of it){if(!a.g)continue;if(!it.some(c=>c!==a&&c.g&&Math.hypot(a.x-c.x,a.y-c.y)>4&&nr(a.g,c.x,c.y)<6))continue;
    const col=it.filter(o=>o!==a&&o.g&&o.g.s===a.g.s),lo=pinYLo(a,H),hi=pinYHi(a,H);let best=null;
    for(let y=Math.ceil(lo);y<=hi;y++){if(col.some(o=>Math.abs(o.g.y-y)<Math.max(gap,(a.h+o.h)/2+4)))continue;const g=pinGeo(a,a.g.s,y,a.g.l);if(bad(a,g)||col.some(o=>thr(o.g,g)))continue;let m=0;for(const S of it.map(o=>o.sm).concat((PLY.ob||[]).map(o=>o.sm))){if(!S||S.x1<g.l||S.x0>g.r||S.y1<g.t||S.y0>g.b)continue;for(let q=0;q<S.p.length;q+=2)if(S.p[q]>g.l&&S.p[q]<g.r&&S.p[q+1]>g.t&&S.p[q+1]<g.b)m++;}const d=Math.abs(y-a.y)+60*m;/* mejor un hueco que no tape piezas (60 por punto de muestra tapado) */if(!best||d<best.d)best={y,d,g};}
    if(best){a.P._ly=best.y;a.ly=best.y;a.g=best.g;return true;}}PLY.nfK=key;return false;}
/* geometría de un rótulo: caja y punto de salida de la línea (borde interior de la caja; si el punto queda bajo la caja, borde de arriba o de abajo) */
function pinGeo(i,s,y,lx,g){g=g||{};const l=lx,rr=l+i.w,t=y-i.h/2,b=y+i.h/2;g.l=l;g.r=rr;g.t=t;g.b=b;g.y=y;g.s=s;g.px=i.x;g.py=i.y;
  if(s?i.x<l-2:i.x>rr+2){g.ax=s?l-2:rr+2;g.ay=y;g.at=0;}else{g.ax=Math.min(rr-4,Math.max(l+4,i.x));g.ay=i.y<y?t-2:b+2;g.at=i.y<y?-1:1;}return g;}
const pinYLo=(i,H)=>Math.min(i.h/2+3,H/2),pinYHi=(i,H)=>Math.max(H-i.h/2-3,pinYLo(i,H));
/* reparto de partida: cada columna (la del lado de su punto) ordenada por la altura del punto, sin solapes y sin pasar del borde */
function pinStart(it,H,gap){for(const s of [0,1]){const col=it.filter(i=>i.nat===s).sort((a,b)=>a.y-b.y);let y=-1e9,ph=0;
    for(const i of col){const h2=Math.max(gap,(ph+i.h)/2+4);i.ly=Math.max(i.y,y+h2,pinYLo(i,H));y=i.ly;ph=i.h;}
    let over=col.length?col[col.length-1].ly-pinYHi(col[col.length-1],H):0;if(over>0)for(let k=col.length-1;k>=0;k--){col[k].ly-=over;if(k>0)over=Math.max(0,col[k-1].ly+Math.max(gap,(col[k-1].h+col[k].h)/2+4)-col[k].ly);}
    for(const i of col){i.s=s;i.ly=Math.min(pinYHi(i,H),Math.max(pinYLo(i,H),i.ly));}}}
/* en movimiento: la colocación anterior, con la caja desplazada lo que se movió su punto; si el lado de su punto cambió, en la columna de su lado */
function pinWarm(it,H){for(const i of it){const P=i.P;if(P._s!=null&&P._ly!=null){i.ly=P._ly+(i.y-(P._py!=null?P._py:i.y));}else i.ly=i.y;i.s=P._s!=null&&P._nat===i.nat?P._s:i.nat;i.ly=Math.min(pinYHi(i,H),Math.max(pinYLo(i,H),i.ly));P._py=i.y;}}
/* mejora la colocación (i.s, i.ly) de los rótulos. st guarda por dónde iba (se puede seguir en el fotograma siguiente); devuelve true
   si ya no mejora nada y false si se cortó por tiempo (budget, ms). Sin st, devuelve el coste total de la colocación */
function pinSolve(it,W,H,cx,gap,pad,rm,st,budget){const T0=performance.now(),n=it.length,WC=2000,WP=600,WPA=400,WS=1e4,WQ=250,OB=PLY.ob||[];
  const lxOf=(i,s)=>s?W-pad-i.w-rm:pad,yLo=i=>pinYLo(i,H),yHi=i=>pinYHi(i,H),out=()=>budget>0&&performance.now()-T0>budget;
  /* utilidades geométricas */
  const sx=(ax,ay,bx,by,cx_,cy,dx,dy)=>{const d=(px,py,qx,qy,rx,ry)=>(rx-px)*(qy-py)-(qx-px)*(ry-py);const d1=d(cx_,cy,dx,dy,ax,ay),d2=d(cx_,cy,dx,dy,bx,by),d3=d(ax,ay,bx,by,cx_,cy),d4=d(ax,ay,bx,by,dx,dy);return ((d1>0&&d2<0)||(d1<0&&d2>0))&&((d3>0&&d4<0)||(d3<0&&d4>0));};
  const sp=(ax,ay,bx,by,px,py)=>{const vx=bx-ax,vy=by-ay,L2=vx*vx+vy*vy||1;let t=((px-ax)*vx+(py-ay)*vy)/L2;t=t<0?0:t>1?1:t;return Math.hypot(ax+t*vx-px,ay+t*vy-py);};
  const sr=(g,q)=>{/* la línea de g atraviesa la caja q (agrandada 1 px): recorte de Liang-Barsky */let t0=0,t1=1;const dx=g.px-g.ax,dy=g.py-g.ay;
    const P=[-dx,dx,-dy,dy],Q=[g.ax-(q.l-1),(q.r+1)-g.ax,g.ay-(q.t-1),(q.b+1)-g.ay];for(let k=0;k<4;k++){if(P[k]===0){if(Q[k]<0)return false;}else{const t=Q[k]/P[k];if(P[k]<0){if(t>t1)return false;if(t>t0)t0=t;}else{if(t<t0)return false;if(t<t1)t1=t;}}}return t1-t0>1e-6;};
  const cov=(g,px,py)=>px>g.l-3&&px<g.r+3&&py>g.t-3&&py<g.b+3;
  const par=(a,c)=>{const la=Math.hypot(a.px-a.ax,a.py-a.ay),lc=Math.hypot(c.px-c.ax,c.py-c.ay);if(la<20||lc<20)return false;
    if(Math.max(a.ax,a.px)+8<Math.min(c.ax,c.px)||Math.max(c.ax,c.px)+8<Math.min(a.ax,a.px)||Math.max(a.ay,a.py)+8<Math.min(c.ay,c.py)||Math.max(c.ay,c.py)+8<Math.min(a.ay,a.py))return false;
    for(const t of [.25,.5,.75]){if(sp(c.ax,c.ay,c.px,c.py,a.ax+(a.px-a.ax)*t,a.ay+(a.py-a.ay)*t)>=9)return false;if(sp(a.ax,a.ay,a.px,a.py,c.ax+(c.px-c.ax)*t,c.ay+(c.py-c.ay)*t)>=9)return false;}return true;};
  /* coste de una pareja de rótulos */
  const pc=(a,i,c,j)=>{let k=0;const sep=Math.max(gap,(i.h+j.h)/2+4);if(a.l<c.r+2&&c.l<a.r+2&&Math.abs(a.y-c.y)<sep)k+=1e5+(sep-Math.abs(a.y-c.y))*100;
    if(cov(a,j.x,j.y))k+=WC;if(cov(c,i.x,i.y))k+=WC;
    if(sx(a.ax,a.ay,a.px,a.py,c.ax,c.ay,c.px,c.py))k+=WC;if(sr(a,c))k+=WC;if(sr(c,a))k+=WC;
    if(Math.hypot(i.x-j.x,i.y-j.y)>4){const d1=sp(a.ax,a.ay,a.px,a.py,j.x,j.y),d2=sp(c.ax,c.ay,c.px,c.py,i.x,i.y);/* v173 (AUDITORIA12): una línea a < 3 px del punto de otro rótulo (la del colateral tibial profundo por el de «Peroné», rodilla de lado en el teléfono) cuesta el triple, como con los anillos */k+=(d1<3?WP*3:d1<6?WP:0)+(d2<3?WP*3:d2<6?WP:0);}
    if(par(a,c))k+=WPA;return k;};
  /* coste propio: distancia vertical (sin escalón: rampa suave de 0 a 1500 entre 60 y 160 px y luego 2 por píxel), columna del otro lado (de 2500,
     punto junto al centro, a 10 000, punto a un cuarto del ancho o más: siempre más que un cruce), longitud de la línea y caja sobre su propio punto */
  const sw=i=>WS*(.25+.75*Math.min(1,Math.abs(i.x-cx)/(.25*W)));
  const un=(g,i)=>{const d=Math.abs(g.y-i.y),e=d<60?0:d>160?1:(d-60)/100;return d+1500*e*e*(3-2*e)+(d>160?2*(d-160):0)+(g.s!==i.nat?sw(i):0)+0.05*Math.hypot(g.px-g.ax,g.py-g.ay)+(cov(g,i.x,i.y)?WC:0);};
  const G=it.map(i=>pinGeo(i,i.s,i.ly,lxOf(i,i.s)));const tmp={};
  /* caja sobre la pieza de otro rótulo o la propia (WQ por punto de muestra tapado, hasta 4) y sobre un punto sin caja o línea a < 6 px de él */
  const qc=(g,k)=>{let c=0,m=0,f=0;for(let j=0;j<n;j++){const S=it[j].sm;if(!S||S.x1<g.l-2||S.x0>g.r+2||S.y1<g.t-2||S.y0>g.b+2)continue;const p=S.p;let mj=0;for(let q=0;q<p.length;q+=2)if(p[q]>g.l-2&&p[q]<g.r+2&&p[q+1]>g.t-2&&p[q+1]<g.b+2)mj++;m+=mj;if(mj>=.2*(p.length/2))f+=WQ*4;}/* una caja sobre el 40 % o más de una pieza (la cinta del colateral cubital en la muñeca del teléfono) cuesta más que cambiar de columna (el 20 %: colateral tibial) */
    for(const o of OB){const S=o.sm;if(!S||S.x1<g.l-2||S.x0>g.r+2||S.y1<g.t-2||S.y0>g.b+2)continue;const p=S.p;let mj=0;for(let q=0;q<p.length;q+=2)if(p[q]>g.l-2&&p[q]<g.r+2&&p[q+1]>g.t-2&&p[q+1]<g.b+2)mj++;m+=mj;if(mj>=.2*(p.length/2))f+=WQ*1.8;}/* también las piezas de los puntos sin caja (v173, AUDITORIA12: el 20 % y 450, como en 5498d96; fe6735a lo había aflojado y el colateral tibial de «Todas» en el teléfono volvió a quedar tapado) */
    c=Math.min(m,4)*WQ+Math.min(Math.max(m-4,0),12)*WQ/4+f;/* v173 (AUDITORIA12): más allá de 4 puntos tapados sigue costando (WQ/4 por punto, hasta 16): la caja de la porción superficial del colateral tibial tapaba el origen femoral de las dos cintas en el escritorio */for(const o of OB){if(cov(g,o.x,o.y))c+=WC;else{const d=sp(g.ax,g.ay,g.px,g.py,o.x,o.y);if(d<3)c+=WP*3;else if(d<6)c+=WP;}}return c;};
  const costOf=(k,g,lim)=>{const i=it[k];let c=un(g,i);if(c>=lim)return c;c+=qc(g,k);for(let j=0;j<n;j++){if(j===k)continue;if(c>=lim)return c;c+=pc(g,i,G[j],it[j]);}return c;};
  const total=()=>{let c=0;for(let k=0;k<n;k++){c+=un(G[k],it[k])+qc(G[k],k);for(let j=k+1;j<n;j++)c+=pc(G[k],it[k],G[j],it[j]);}return c;};
  if(!st)return total();if(!n)return true;
  if(st.lim==null)st.lim=st.it+14*n;const lim=st.lim;
  for(;;){if(out())return false;
    if(st.q>=n){/* una vuelta entera sin mover nada: intercambio de dos rótulos de la misma columna (desata los cruces que un solo movimiento no puede quitar sin solapar cajas) */
      while(st.a<n-1){if(st.b>=n){st.a++;st.b=st.a+1;continue;}if(out())return false;const k=st.a,j=st.b++,a=it[k],b=it[j];if(a.s!==b.s||a.ly===b.ly)continue;
        const old=costOf(k,G[k],1e12)+costOf(j,G[j],1e12)-pc(G[k],a,G[j],b);
        const gk=pinGeo(a,b.s,b.ly,lxOf(a,b.s)),gj=pinGeo(b,a.s,a.ly,lxOf(b,a.s)),sk=G[k],sj=G[j];G[k]=gk;G[j]=gj;
        const nw=costOf(k,gk,1e12)+costOf(j,gj,1e12)-pc(gk,a,gj,b);
        if(nw<old-0.5){const u=a.ly;a.ly=b.ly;b.ly=u;st.sw=true;continue;}G[k]=sk;G[j]=sj;
        /* v173 (AUDITORIA12): dos rótulos contiguos de la misma columna se mueven juntos (un solo movimiento no puede quitar una caja de encima de una pieza si el vecino la deja sin sitio: caja del colateral tibial superficial sobre el origen de las cintas) */
        if(Math.abs(a.ly-b.ly)<Math.max(gap,(a.h+b.h)/2+4)+12){const oa=a.ly,ob=b.ly;for(const d of [-32,-24,-16,-10,-5,5,10,16,24,32]){const ya=oa+d,yb=ob+d;if(ya<yLo(a)||ya>yHi(a)||yb<yLo(b)||yb>yHi(b))continue;
          const g1=pinGeo(a,a.s,ya,lxOf(a,a.s)),g2=pinGeo(b,b.s,yb,lxOf(b,b.s));G[k]=g1;G[j]=g2;const n2=costOf(k,g1,1e12)+costOf(j,g2,1e12)-pc(g1,a,g2,b);
          if(n2<old-0.5){a.ly=ya;b.ly=yb;st.sw=true;break;}G[k]=sk;G[j]=sj;}}}
      st.a=0;st.b=1;if(!st.sw)return true;st.sw=false;st.q=0;}
    if(st.it>=lim)return true;
    /* mover un rótulo (por turnos: el fotograma siguiente sigue por el siguiente).
       v173 (AUDITORIA17): con la imagen quieta, si el tiempo corta el barrido de alturas de un rótulo, no se aplica lo hallado a medias: el fotograma siguiente
       sigue el mismo barrido desde donde se cortó (`st.pr`). Antes se aplicaba la mejor altura parcial y se pasaba al rótulo siguiente, y el resultado dependía
       de dónde caía el corte (de la velocidad de la máquina en ese momento): la misma toma daba rótulos distintos según la sesión */
    const mv=st===PLY.mv,k=st.k%n,i=it[k],R0=!mv&&st.pr&&st.pr.k===k?st.pr:null;let best=R0?R0.best:costOf(k,G[k],1e12),bs=R0?R0.bs:i.s,by=R0?R0.by:i.ly,cut=false,ci=0;
    const lo=yLo(i),hi=yHi(i),C=new Set();const add=y=>{if(y>=lo&&y<=hi)C.add(Math.round(y*2)/2);};
    const R=mv?120:300;add(i.y);add(lo);add(hi);for(let y=Math.max(lo,i.y-R);y<=Math.min(hi,i.y+R);y+=6)add(y);if(mv)for(let y=Math.max(lo,i.ly-R);y<=Math.min(hi,i.ly+R);y+=6)add(y);
    for(let j=0;j<n;j++){if(j===k)continue;const q=it[j],sep=Math.max(gap,(i.h+q.h)/2+4)+.5;add(G[j].y-sep);add(G[j].y+sep);add(q.y-i.h/2-4);add(q.y+i.h/2+4);}
    for(const s of [i.nat,1-i.nat]){if(s!==i.nat&&best<(mv&&PIN_SW?1e5:sw(i)))continue;/* la columna del otro lado solo si en la suya queda un defecto de ese tamaño (en movimiento, solo para no solapar cajas) */const lx=lxOf(i,s);let c8=0;
      for(const y of C){if(s===i.s&&y===i.ly)continue;ci++;if(R0&&ci<=R0.ci)continue;if((++c8&7)===0&&out()){cut=true;ci--;break;}pinGeo(i,s,y,lx,tmp);const c=costOf(k,tmp,best-0.5)+(mv&&s!==i.s?PIN_SW:0);if(c<best-0.5){best=c;bs=s;by=y;}}if(cut)break;}
    if(cut&&!mv){st.pr={k,best,bs,by,ci};return false;}st.pr=null;st.it++;st.k=k+1;
    if(bs!==i.s||by!==i.ly){i.s=bs;i.ly=by;pinGeo(i,bs,by,lxOf(i,bs),G[k]);st.q=0;}else if(!cut)st.q++;}}
/* v173 (AUDITORIA12): el rótulo del eje («Eje laterolateral») no se monta sobre las cajas de los rótulos (dedos de lado en el teléfono: la caja del 2.º metacarpiano lo tapaba).
   Si se monta, prueba otras posiciones (a la derecha de la columna izquierda, a la izquierda de la derecha, más arriba o más abajo) y se queda con la que menos tapa */
function pinAxisFit(r){const L=axisLbl,el=L.el,hw=el.offsetWidth/2,hh=el.offsetHeight/2,X0=parseFloat(el.style.left),Y0=parseFloat(el.style.top);if(isNaN(X0)||isNaN(Y0)||!hw)return;
  const B=[],D=[];let lm=0,rm=r.width;for(const P of PINS){if(!P.ok||isNaN(P.ax))continue;D.push([P.ax,P.ay]);if(P.el.hidden||isNaN(P.lx))continue;B.push({l:P.lx,r:P.lx+P.w,t:P.ly-P.h/2,b:P.ly+P.h/2});if(P.side)rm=Math.min(rm,P.lx);else lm=Math.max(lm,P.lx+P.w);}
  const sc=(x,y)=>{let k=Math.hypot(x-X0,y-Y0)*.02;const l=x-hw,rr=x+hw,t=y-hh,b=y+hh;for(const q of B)if(l<q.r+2&&rr>q.l-2&&t<q.b+2&&b>q.t-2)k+=10;for(const d of D)if(d[0]>l-4&&d[0]<rr+4&&d[1]>t-4&&d[1]<b+4)k+=4;if(l<2||rr>r.width-2||t<2||b>r.height-2)k+=20;return k;};
  let best=sc(X0,Y0);if(best<10)return;let bx=X0,by=Y0;
  for(const x of [X0,lm+hw+8,rm-hw-8])for(const dy of [0,-(hh*2+4),hh*2+4,-(hh*4+8),hh*4+8]){const c=sc(x,Y0+dy);if(c<best-.01){best=c;bx=x;by=Y0+dy;}}
  if(bx!==X0||by!==Y0){el.style.left=bx+'px';el.style.top=by+'px';}}
/* punto sin caja más cercano al toque (cx, cy en la ventana) dentro del radio de toque; null si no hay */
function pinDotAt(cx,cy){if(!PLY.ob||!PLY.ob.length)return null;const r=cv.getBoundingClientRect(),x=cx-r.left,y=cy-r.top,R=isPhone()?22:10;let b=null,bd=R;
  for(const o of PLY.ob){const d=Math.hypot(o.x-x,o.y-y);if(d<bd){bd=d;b={m:o.P.m,P:o.P};}}return b;}
/* escritorio: al pasar el ratón por un punto sin caja el cursor cambia y su nombre sale en el aviso de siempre (`hovShow`, en 51-interfaz) */
cv.addEventListener('pointermove',e=>{if(e.pointerType!=='mouse'||e.buttons)return;const q=typeof AM!=='undefined'&&AM.on&&AM.sec==='pz'?pinDotAt(e.clientX,e.clientY):null;cv.style.cursor=q?'pointer':'';});
function setPinMode(on){pinMode=on;$('#pinModeBtn').setAttribute('aria-pressed',on);$('#hintTxt').hidden=!on;if(on)$('#hintTxt').textContent='Toca estructuras para etiquetarlas · toca una etiqueta para quitarla';}
$('#pinModeBtn').onclick=()=>setPinMode(!pinMode);$('#pinClearBtn').onclick=()=>{clearPins();setPinMode(false);};
$('#aPin').onclick=()=>{if(selected)addPin(selected.m,selected.local.clone());};
async function savePNG(){const r=cv.getBoundingClientRect();nitPon(Math.max(renderer.getPixelRatio(),nitMax()));/* la foto, a la resolución completa */renderer.render(scene,camera);const dpr=cv.width/r.width;
  const c=document.createElement('canvas');c.width=cv.width;c.height=cv.height;const x=c.getContext('2d');
  const bg=getComputedStyle(stage).backgroundColor;x.fillStyle=(!bg||bg==='rgba(0, 0, 0, 0)')?'#0d1117':bg;x.fillRect(0,0,c.width,c.height);x.drawImage(cv,0,0);
  x.scale(dpr,dpr);const teach=document.body.classList.contains('teach'),fs=teach?20:13;x.font=`500 ${fs}px Spectral, Georgia, serif`;x.textBaseline='middle';
  for(const P of PINS){if(!P.ok)continue;const w=x.measureText(P.txt).width+14,h=fs+10,lx=P.side?r.width-10-w:10;
    x.strokeStyle='#e9edf2';x.lineWidth=teach?2:1.2;x.beginPath();/* la línea sale del mismo borde que en pantalla (de arriba o de abajo si el punto queda bajo la caja) */if(P.at)x.moveTo(Math.min(lx+w-4,Math.max(lx+4,P.ax)),P.ly+P.at*(h/2+2));else x.moveTo(P.side?lx-2:lx+w+2,P.ly);x.lineTo(P.ax,P.ay);x.stroke();
    x.fillStyle=getComputedStyle(document.body).getPropertyValue('--accent')||'#4fc1c6';x.beginPath();x.arc(P.ax,P.ay,3.2,0,7);x.fill();
    x.fillStyle='rgba(16,20,26,.9)';x.fillRect(lx,P.ly-h/2,w,h);x.strokeStyle='#3a4250';x.strokeRect(lx,P.ly-h/2,w,h);x.fillStyle='#e9edf2';x.fillText(P.txt,lx+7,P.ly+1);}
  x.font='500 11px system-ui, sans-serif';x.fillStyle='rgba(233,237,242,.7)';x.textBaseline='alphabetic';x.fillText(TL('Corpus · atlas anatómico 3D libre','Corpus · free 3D anatomy atlas','Corpus · atlas anatômico 3D livre')+TL(' · modelos',' · models',' · modelos')+' Z-Anatomy / BodyParts3D (CC BY-SA 4.0)',10,r.height-10);
  const blob=await new Promise(res=>c.toBlob(res,'image/png'));const name='corpus-'+(selected?selected.m.userData.c.es.replace(/[^\wáéíóúñü-]+/gi,'-').slice(0,40):'vista')+'.png';
  let dl=null;try{dl=window.claude&&claude.use?await claude.use('downloads'):null;}catch(e){}
  if(dl){try{await dl.save({filename:name,data:blob});return;}catch(e){if(e&&e.code==='declined')return;}}
  const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),4000);}
$('#pngBtn').onclick=()=>{togglePop($('#viewMenuBtn'),$('#viewPop'),false);savePNG().catch(()=>toast(TL('No se pudo guardar la imagen.','The image could not be saved.','Não foi possível salvar a imagem.')));};
let teach=false;const laser=$('#laser');
function setTeach(on){teach=on;document.body.classList.toggle('teach',on);$('#teachBtn').setAttribute('aria-pressed',on);laser.hidden=!on;for(const P of PINS)P.txt='';if(on)toast(TL('Modo clase: etiquetas grandes y puntero láser. Pulsa F para pantalla completa.','Class mode: large labels and laser pointer. Press F for full screen.','Modo aula: rótulos grandes e ponteiro laser. Pressione F para tela cheia.'));}
$('#teachBtn').onclick=()=>setTeach(!teach);
stage.addEventListener('pointermove',e=>{if(!teach)return;const r=stage.getBoundingClientRect();laser.style.left=(e.clientX-r.left)+'px';laser.style.top=(e.clientY-r.top)+'px';});

/* ───────── Fisiología animada: latido y respiración ───────── */
const ANIM={mode:null,t:0,ms:[],C:null,dAV:null,prev:null};
const HRX={atr:/^(Right|Left) atrium$/,ven:/^(Right|Left) ventricle$|papillary muscle|^(Right|Left) coronary artery$|interventricular artery|Circumflex artery of heart|inferolateral branch|cardiac vein|^Coronary sinus$/,av:/leaflet of (left|right) atrioventricular valve/,sl:/coronary leaflet|semilunar leaflet/};
const BRX={lung:/lobe of (right|left) lung|^Pleura$/,br:/bronch/,dia:/^Diaphragm$/};
const _c=new THREE.Box3(),_v=new V3();
function centerOf(ms){const b=new THREE.Box3();for(const m of ms){m.geometry.computeBoundingBox();b.union(m.geometry.boundingBox);}return b.getCenter(new V3());}
function animReset(){for(const o of ANIM.ms){o.m.scale.set(1,1,1);o.m.position.set(0,0,0);}ANIM.ms=[];ANIM.HF=null;try{thxReset();}catch(e){}}
function xf(m,c,sx,sy,sz,off){m.scale.set(sx,sy,sz);m.position.set(c.x*(1-sx)+(off?off.x:0),c.y*(1-sy)+(off?off.y:0),c.z*(1-sz)+(off?off.z:0));}
async function startAnim(mode){amStop();if(ANIM.mode===mode){stopAnim();return;}stopAnim();select(null);if(gait.on)setGait(false);
  if(BODY==='vh')setBody('m');
  const need=mode==='heart'?['arterial','venoso']:['respiratorio','muscular','oseo'];
  for(const k of need){SYS[k].on=true;if(SYS[k].op<.3)SYS[k].op=1;}renderSysList();$('#animTxt').textContent='Cargando modelos…';
  await Promise.all(need.map(k=>loadSys(k)));
  const pick=rx=>meshes.filter(m=>rx.test(m.userData.c.en)&&need.includes(BS(m.userData.sys)));
  if(mode==='heart'){const g={};for(const k in HRX)g[k]=pick(HRX[k]);const all=[...g.atr,...g.ven,...g.av,...g.sl];
    ANIM.C=centerOf(g.ven);const ca=centerOf(g.atr);ANIM.dAV=ca.clone().sub(ANIM.C).normalize();
    ANIM.ms=[...g.atr.map(m=>({m,k:'atr'})),...g.ven.map(m=>({m,k:'ven'})),...g.av.map(m=>({m,k:'av',c:centerOf([m])})),...g.sl.map(m=>({m,k:'sl',c:centerOf([m])}))];
    isoOnly=true;isoSet=new Set(all.map(m=>m.userData.c.id));
    if($('#animCut').checked){for(const k in PLANES){PLANES[k].cut=k==='fro';PLANES[k].show=false;}PLANES.fro.pos=0.03;updatePlanes();renderPlanes();ANIM.cut=true;}
    focusOn(ANIM.C.clone(),0.32);setView('ant');}
  else{const lung=pick(BRX.lung),br=pick(BRX.br),dia=pick(BRX.dia);
    const lb=new THREE.Box3();for(const m of lung){m.geometry.computeBoundingBox();lb.union(m.geometry.boundingBox);}
    ANIM.C=new V3((lb.min.x+lb.max.x)/2,lb.max.y,(lb.min.z+lb.max.z)/2);
    ANIM.ms=[...lung.map(m=>({m,k:'lung'})),...br.map(m=>({m,k:'br'})),...dia.map(m=>({m,k:'dia'}))];
    isoOnly=false;isoSet=new Set([...lung,...br,...dia].map(m=>m.userData.c.id));
    focusOn(lb.getCenter(new V3()),0.75);setView('ant');}
  hiddenIds.clear();applySystems();ANIM.mode=mode;ANIM.t=0;
  $('#animHeart').setAttribute('aria-pressed',mode==='heart');$('#animBreath').setAttribute('aria-pressed',mode==='breath');
  $('#animTxt').textContent=mode==='heart'?TL('Ciclo cardiaco a unos 70 latidos por minuto. Las aurículas se contraen primero; después los ventrículos: se cierran la mitral y la tricúspide (1.er ruido) y se abren la aórtica y la pulmonar; al relajarse, estas se cierran (2.º ruido).','Cardiac cycle at about 70 beats per minute. The atria contract first, then the ventricles: the mitral and tricuspid valves close (first heart sound) and the aortic and pulmonary valves open; as the ventricles relax these close (second heart sound).','Ciclo cardíaco a cerca de 70 batimentos por minuto. Os átrios se contraem primeiro; depois os ventrículos: fecham-se a mitral e a tricúspide (1ª bulha) e abrem-se a aórtica e a pulmonar; ao relaxarem, estas se fecham (2ª bulha).'):TL('Respiración tranquila, unas 12 por minuto. En la inspiración el diafragma se contrae y desciende y los pulmones se expanden; la espiración es pasiva.','Quiet breathing, about 12 breaths per minute. On inspiration the diaphragm contracts and descends and the lungs expand; expiration is passive.','Respiração tranquila, cerca de 12 por minuto. Na inspiração o diafragma se contrai e desce e os pulmões se expandem; a expiração é passiva.');}
function stopAnim(){if(!ANIM.mode)return;animReset();if(ANIM.cut){for(const k in PLANES)PLANES[k].cut=false;updatePlanes();renderPlanes();ANIM.cut=false;}
  ANIM.mode=null;isoOnly=false;isoSet=null;applySystems();$('#animChip').hidden=true;$('#animTxt').textContent='';
  $('#animHeart').setAttribute('aria-pressed',false);$('#animBreath').setAttribute('aria-pressed',false);}
function animTick(dt){if(!ANIM.mode)return;ANIM.t+=dt*($('#animSlow').checked?0.3:1);const chip=$('#animChip');chip.hidden=false;
  if(ANIM.mode==='heart'){const T=0.86,t=ANIM.t%T;
    const sa=t<0.13?1-0.06*Math.sin(Math.PI*t/0.13):1;const sys=t>=0.13&&t<0.45;const sv=sys?1-0.075*Math.sin(Math.PI*(t-0.13)/0.32):1;
    const close=t>=0.12&&t<0.47?1:0;const open=t>=0.16&&t<0.44?1:0;
    if(!ANIM.HF){const K=k=>ANIM.ms.filter(o=>o.k===k).map(o=>o.m);ANIM.HF=hfBuild(K('atr'),K('ven'),K('av'),K('sl'));}hfPose(ANIM.HF,(1-sa)/0.06,(1-sv)/0.075);
    for(const o of ANIM.ms){const m=o.m;
      if(o.k==='atr'||o.k==='ven'){}
      else if(o.k==='av'){const s=1-0.12*close;_v.copy(ANIM.dAV).multiplyScalar(0.004*close);xf(m,o.c,s,s,s,_v);}
      else{const s=1+0.12*open;_v.set(0,0.003*open,0);xf(m,o.c,s,s,s,_v);}}
    chip.textContent=t<0.13?'Sístole auricular':sys?'Sístole ventricular · se cierran mitral y tricúspide (1.er ruido) · se abren aórtica y pulmonar':'Diástole · se cierran aórtica y pulmonar (2.º ruido) · se llenan los ventrículos';}
  else{const T=5,t=ANIM.t%T,b=t<2?0.5-0.5*Math.cos(Math.PI*t/2):0.5+0.5*Math.cos(Math.PI*(t-2)/3);
    thxPose(0.07*b,0.02*b,{dia:ANIM.ms.filter(o=>o.k==='dia').map(o=>o.m),lungs:ANIM.ms.filter(o=>o.k!=='dia').map(o=>o.m)});
    chip.textContent=t<2?'Inspiración: el diafragma se contrae y desciende':'Espiración: el diafragma se relaja y asciende';}}
$('#animHeart').onclick=()=>startAnim('heart');$('#animBreath').onclick=()=>startAnim('breath');

/* ───────── Revisión experta ───────── */
const RECON=['gLMd','gLmd','gPrep','gGlans','gBody','gCrusd','gBulbd','gBartd','gVest','gUreth','gIscd','gBspd','gSTPd','gPB','xMVa','xTVa','xLVpa','xRect','xAnal','x21','x22','n1766','n1774','x65','x66','x67','x68','x69','x70','x71','x72','x73','x74','x75','x76','x77','x78','x79','x80','x81','x82','x83','x84','x85','x86','x87','x88','x224','x225','x226','x227','x228','x229','x230','x231','x232','x246','x247','x248','x249','x250','x251'];
const REV_PROF=['Anatomista','Médico/a','Fisioterapeuta','Enfermero/a','Docente','Estudiante','Otro'];
let REVDB=null,REVUSER=null;
(async()=>{try{if(window.claude&&claude.use){REVDB=await claude.use('db');REVUSER=await claude.use('user');renderReviewCard();}}catch(e){}})();
function openReview(c,inf){const box=$('#revBox');if(!box)return;const d=inf?inf.d:{};const fields=Object.keys(d).filter(k=>d[k]&&typeof d[k]==='string'&&k!=='la');
  box.innerHTML=`<div class="card revform"><h3>Proponer una corrección</h3><p class="muted small">${TL('Gracias por revisar. Indica qué cambiarías y en qué te basas; un enlace o una cita ayudan mucho.','Thanks for reviewing. Say what you would change and what it is based on; a link or a citation helps a lot.','Obrigado por revisar. Diga o que mudaria e em que se baseia; um link ou uma citação ajudam muito.')}</p>
   <label class="small">¿Qué parte?<select id="rvField" class="field"><option value="modelo">${TL('La forma o la posición en el modelo 3D','The shape or position on the 3D model','A forma ou a posição no modelo 3D')}</option><option value="nombre">${TL('El nombre','The name','O nome')}</option>${fields.map(k=>`<option value="${k}">${esc(k)}</option>`).join('')}<option value="otra">${TL('Otra','Other','Outra')}</option></select></label>
   <label class="small">Corrección propuesta<textarea id="rvTxt" class="field"></textarea></label>
   <label class="small">Fuente (libro, artículo, guía)<input id="rvSrc" class="field"></label>
   <label class="small">Tu perfil<select id="rvProf" class="field">${REV_PROF.map(p=>`<option>${p}</option>`).join('')}</select></label>
   <div class="row"><button class="btn pri" id="rvSend">Enviar</button><button class="btn" id="rvGh">Abrir en GitHub</button><button class="btn" id="rvCancel">Cancelar</button></div><p class="small" id="rvMsg"></p></div>`;
  box.scrollIntoView({block:'nearest'});
  $('#rvCancel').onclick=()=>box.innerHTML='';
  $('#rvGh').onclick=()=>window.open(reviewURL(c,inf),'_blank','noopener');
  $('#rvSend').onclick=async()=>{const txt=$('#rvTxt').value.trim();if(!txt){$('#rvMsg').textContent=TL('Escribe la corrección antes de enviar.','Write the correction before sending.','Escreva a correção antes de enviar.');return;}
    const rec={id:c.id,en:c.en,es:c.es,field:$('#rvField').value,text:txt.slice(0,4000),src:$('#rvSrc').value.trim().slice(0,600),prof:$('#rvProf').value,body:BODY,ts:Date.now()};
    let ok=false;if(REVDB&&REVUSER){try{const uid=await REVUSER.id();await REVDB.collection('reviews/'+uid+'/items').add(rec);await REVDB.doc('reviews/'+uid).set({last:rec.ts});ok=true;}catch(e){}}
    if(ok){$('#rvMsg').innerHTML=`<b style="color:var(--ok)">${TL('Enviado.','Sent.','Enviado.')}</b> ${TL('El equipo del atlas la revisará.','The atlas team will review it.','A equipe do atlas vai revisá-la.')}`;$('#rvSend').disabled=true;}
    else{window.open(reviewURL(c,inf).replace(encodeURIComponent('(escribe aquí la corrección)'),encodeURIComponent(txt)).replace(encodeURIComponent('(libro, artículo o guía, con página si es posible)'),encodeURIComponent(rec.src||'—')).replace(encodeURIComponent('(p. ej. anatomista, fisioterapeuta, estudiante de 3.º)'),encodeURIComponent(rec.prof)),'_blank','noopener');
      $('#rvMsg').textContent=TL('Se abrió GitHub con tu corrección ya escrita: solo falta pulsar «Submit new issue».','GitHub opened with your correction already filled in: just press “Submit new issue”.','O GitHub foi aberto com sua correção já escrita: só falta clicar em “Submit new issue”.');}};}
async function renderReviewCard(){const el=$('#revCard');if(!el)return;
  let html=`<h3>Revisión experta</h3><p class="muted small">Estas estructuras se reconstruyeron a partir de medidas de referencia o del propio atlas y necesitan la mirada de un especialista. Abre cada una y usa «Proponer corrección» en su ficha.</p><div class="chips">${RECON.filter(id=>CAT[id]).map(id=>`<button data-rv="${id}">${esc(nameL(CAT[id]))}</button>`).join('')}</div>`;
  let own=false;try{own=REVUSER?await REVUSER.isOwner():false;}catch(e){}
  if(own&&REVDB){try{const us=await REVDB.collection('reviews').get();const rows=[];for(const d of us.docs){const it=await REVDB.collection('reviews/'+d.id+'/items').get();it.docs.forEach(x=>rows.push(x.data()));}
    rows.sort((a,b)=>b.ts-a.ts);html+=`<h3 style="margin-top:10px">${TL('Correcciones recibidas','Corrections received','Correções recebidas')} (${rows.length})</h3>`+(rows.length?`<div class="tblwrap"><table class="tbl"><tbody>${rows.slice(0,50).map(r=>`<tr><td><button class="link small" data-rv="${esc(r.id)}">${esc(r.es)}</button><br><span class="muted small">${esc(r.prof)} · ${new Date(r.ts).toLocaleDateString()}</span></td><td class="small"><b>${esc(r.field)}:</b> ${esc(r.text)}${r.src?`<br><span class="muted">${TL('Fuente','Source','Fonte')}: ${esc(r.src)}</span>`:''}</td></tr>`).join('')}</tbody></table></div>`:`<p class="muted small">${TL('Todavía no hay correcciones.','No corrections yet.','Ainda não há correções.')}</p>`);}catch(e){}}
  el.innerHTML=html;el.querySelectorAll('[data-rv]').forEach(b=>b.onclick=()=>goTo(b.dataset.rv));}

/* ───────── Modo examen ───────── */
const exam={on:false,cfg:null,qs:[],i:0,ans:[],t0:0,timer:null,hl:null};
function rng(seed){let a=seed>>>0;return()=>{a=(a+0x6D2B79F5)>>>0;let t=a;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296;};}
function exSysList(){return Object.keys(SYS).filter(k=>sexOk(k)&&!['importado','insercion'].includes(k)&&!/^piel/.test(k));}
function renderExamSetup(shared){const el=$('#exSys');if(!el)return;const cur=el.value;
  el.innerHTML=exSysList().map(k=>`<option value="${k}">${esc(SYS[k].n)}</option>`).join('');if(cur&&exSysList().includes(cur))el.value=cur;else el.value=exSysList().includes('muscular')?'muscular':exSysList()[0];
  if(shared){el.value=shared.sys;$('#exN').value=shared.n;$('#exT').value=shared.t;$('#exTy').value=shared.ty;}
  $('#exInfo').innerHTML=shared?`<b>${TL('Examen compartido','Shared exam','Prova compartilhada')}</b> · ${({m:TL('hombre','male','masculino'),f:TL('mujer','female','feminino'),vh:'Visible Human'})[shared.b]||''} · ${esc(trW(SYS[shared.sys]?.n||''))} · ${shared.n} ${TL('preguntas','questions','perguntas')}${+shared.t?` · ${Math.round(shared.t/60)} min`:''}. ${TL('Pulsa «Empezar examen».','Press “Start exam”.','Toque em “Começar exame”.')}`:'';}
function exCfg(){return{b:BODY,sys:$('#exSys').value,n:+$('#exN').value,t:+$('#exT').value,ty:$('#exTy').value,seed:exam.shared&&exam.shared.seed||(Math.random()*1e9|0)};}
function exLink(c){const base=/github\.io$|^localhost$|^127\./.test(location.hostname)?location.origin+location.pathname:PUBLIC_URL;return base+'#ex='+b64u(JSON.stringify(c));}
async function startExam(cfg){if(quiz.on)stopQuiz();if(srs.on)$('#srsStop').click();select(null);
  if(cfg.b&&cfg.b!==BODY)setBody(cfg.b);
  for(const k in SYS){if(k==='importado'||!sexOk(k))continue;SYS[k].on=(k===cfg.sys||k==='oseo');if(SYS[k].on&&SYS[k].op<.3)SYS[k].op=1;}
  isoSet=null;hiddenIds.clear();DIS_FLT=null;DIS_EXC=null;applySystems();renderSysList();
  $('#exInfo').textContent='Cargando modelos…';await Promise.all([cfg.sys,'oseo'].map(k=>loadSys(k)));applySystems();
  const seen=new Set(),pool=meshes.filter(m=>m.userData.sys===cfg.sys&&visibleDeep(m)&&m.userData.c.es&&!m.userData.c.ins&&!sinId(m.userData.c)).sort((a,b)=>a.userData.c.id<b.userData.c.id?-1:1)
    .filter(m=>{const k=m.userData.c.en+'|'+m.userData.c.side;if(seen.has(k))return false;seen.add(k);return true;});
  if(pool.length<4){$('#exInfo').textContent=TL('No hay estructuras suficientes en esta capa.','There are not enough structures in this layer.','Não há estruturas suficientes nesta camada.');return;}
  const R=rng(cfg.seed),qs=[],used=new Set();
  for(let i=0;i<cfg.n;i++){let m,g=0;do{m=pool[R()*pool.length|0];g++;}while(used.has(m.userData.c.id)&&g<50);used.add(m.userData.c.id);
    const ty=cfg.ty==='mix'?(R()<.5?'find':'id'):cfg.ty;const q={ty,id:m.userData.c.id};
    if(ty==='id'){const opts=new Set([m.userData.c.es]);let h=0;while(opts.size<4&&h++<200){const o=pool[R()*pool.length|0].userData.c.es;opts.add(o);}q.o=[...opts].sort(()=>R()-.5);q.a=q.o.indexOf(m.userData.c.es);}
    qs.push(q);}
  exam.on=true;exam.cfg=cfg;exam.qs=qs;exam.i=0;exam.ans=[];exam.t0=performance.now();$('#examSetup').hidden=true;$('#examRun').hidden=false;
  clearInterval(exam.timer);exam.timer=setInterval(exTick,500);exQ();}
function exLeft(){return exam.cfg.t?Math.max(0,exam.cfg.t-(performance.now()-exam.t0)/1000):null;}
function exTick(){if(!exam.on)return;const l=exLeft();if(l!==null&&l<=0){finishExam();return;}exBar();}
function exBar(){const q=exam.qs[exam.i];if(!q)return;const l=exLeft();const c=entry(q.id);
  $('#quizbar').textContent=`${TL('Pregunta','Question','Pergunta')} ${exam.i+1}/${exam.qs.length}${l!==null?` · ${Math.floor(l/60)}:${String(Math.floor(l%60)).padStart(2,'0')}`:''} · `+(q.ty==='find'?TL('Toca: ','Tap: ','Toque: ')+label(c):TL('¿Qué estructura está resaltada?','Which structure is highlighted?','Qual estrutura está destacada?'));$('#quizbar').hidden=false;}
function exClearHl(){if(exam.hl){exam.hl.userData.hint=false;refreshState(exam.hl);exam.hl=null;}}
function exQ(){exClearHl();const q=exam.qs[exam.i];if(!q){finishExam();return;}const el=$('#examRun');exBar();setXray(q.ty==='id');
  if(q.ty==='id'){const m=findMesh(q.id);if(m){m.userData.hint=true;refreshState(m);exam.hl=m;focusMesh(m);}
    el.innerHTML=`<p class="small"><b>${TL('Pregunta','Question','Pergunta')} ${exam.i+1} ${TL('de','of','de')} ${exam.qs.length}.</b> ¿Qué estructura está resaltada en el modelo?</p>${q.o.map((o,i)=>`<button class="opt" data-eo="${i}">${esc(o)}</button>`).join('')}<div class="row"><button class="btn" id="exSkip">Saltar</button><button class="btn" id="exEnd">Entregar</button></div>`;
    el.querySelectorAll('[data-eo]').forEach(b=>b.onclick=()=>exAnswer(+b.dataset.eo===q.a,q.o[+b.dataset.eo]));}
  else el.innerHTML=`<p class="small"><b>${TL('Pregunta','Question','Pergunta')} ${exam.i+1} ${TL('de','of','de')} ${exam.qs.length}.</b> ${TL('Toca en el modelo:','Tap on the model:','Toque no modelo:')} <b>${esc(label(entry(q.id)))}</b></p><div class="row"><button class="btn" id="exSkip">Saltar</button><button class="btn" id="exEnd">Entregar</button></div>`;
  $('#exSkip').onclick=()=>exAnswer(false,TL('(sin respuesta)','(no answer)','(sem resposta)'));$('#exEnd').onclick=finishExam;}
function exAnswer(ok,given){exam.ans.push({ok,given});exam.i++;exQ();}
function examPick(m){const q=exam.qs[exam.i];if(!q||q.ty!=='find')return;const c=m.userData.c,t=entry(q.id);exAnswer(c.en===t.en&&c.side===t.side,label(c));}
function finishExam(){if(!exam.on)return;exam.on=false;clearInterval(exam.timer);exClearHl();setXray(false);$('#quizbar').hidden=true;
  while(exam.ans.length<exam.qs.length)exam.ans.push({ok:false,given:TL('(sin tiempo)','(time up)','(sem tempo)')});
  const ok=exam.ans.filter(a=>a.ok).length,n=exam.qs.length,nota=Math.round(ok/n*100)/10,secs=Math.round((performance.now()-exam.t0)/1000);
  progMark('exam',exam.cfg.sys||'todo',ok,n);const hist=store.get('exams',[]);hist.unshift({d:Date.now(),sys:exam.cfg.sys,b:exam.cfg.b,ok,n,secs});store.set('exams',hist.slice(0,20));
  $('#examRun').innerHTML=`<h2 style="margin:4px 0">${TL('Nota','Score','Nota')}: ${LANG==='en'?nota.toFixed(1):nota.toFixed(1).replace('.',',')} / 10</h2><p class="small">${ok} ${TL('de','of','de')} ${n} ${TL('correctas','correct','corretas')} · ${Math.floor(secs/60)} min ${secs%60} s</p>
   <div class="tblwrap"><table class="tbl"><thead><tr><th>#</th><th>Pregunta</th><th>Tu respuesta</th></tr></thead><tbody>${exam.qs.map((q,i)=>{const a=exam.ans[i],c=entry(q.id);return`<tr><td>${i+1}</td><td><button class="link small" data-exgo="${q.id}">${esc(label(c))}</button><br><span class="muted small">${q.ty==='find'?'tocar':'reconocer'}</span></td><td style="color:var(${a.ok?'--ok':'--bad'})">${a.ok?'Correcta':esc(a.given)}</td></tr>`;}).join('')}</tbody></table></div>
   <div class="row"><button class="btn pri" id="exAgain">Nuevo examen</button><button class="btn" id="exRetry">Repetir el mismo</button></div>`;
  $('#examRun').querySelectorAll('[data-exgo]').forEach(b=>b.onclick=()=>{const m=findMesh(b.dataset.exgo);if(m){select(m,null);focusMesh(m);}});
  $('#exAgain').onclick=()=>{exam.shared=null;$('#examSetup').hidden=false;$('#examRun').hidden=true;renderExamSetup();};
  $('#exRetry').onclick=()=>startExam(exam.cfg);}
$('#exStart').onclick=()=>startExam(exCfg());
$('#exLink').onclick=async()=>{const c=exCfg();c.seed=Math.random()*1e9|0;const url=exLink(c);let ok=false;try{await navigator.clipboard.writeText(url);ok=true;}catch(e){}
  toast(ok?TL('Enlace del examen copiado: todos los que lo abran tendrán las mismas preguntas.','Exam link copied: everyone who opens it will get the same questions.','Link da prova copiado: todos que o abrirem terão as mesmas perguntas.'):TL('Copia este enlace: ','Copy this link: ','Copie este link: ')+url);};
function readExamHash(){const h=location.hash.match(/#ex=([A-Za-z0-9_-]+)/);if(!h)return null;try{return JSON.parse(unb64u(h[1]));}catch(e){return null;}}

/* ───────── Repaso espaciado (Leitner) ───────── */
let SRS=store.get('srs',{});if(!SRS||typeof SRS!=='object')SRS={};
const SRS_DAYS=[0,1,3,7,14,30],DAY=864e5;
const srs={on:false,cur:null,queue:[],done:0,newCount:0};
function srsDecks(){const out=[];if(BODY!=='vh'){const regs=[...new Set(Object.values(EX.reg||{}))].sort();regs.forEach(r=>out.push(['r:'+r,TL('Región','Region','Região')+' · '+trW(r)]));}
  for(const k in SYS){if(!sexOk(k)||k==='insercion'||k==='importado')continue;out.push(['s:'+k,(BODY==='vh'?'Visible Human · ':TL('Sistema · ','System · ','Sistema · '))+trW(SYS[k].n)]);}return out;}
function srsPool(){const deck=$('#srsDeck').value,mode=$('#srsMode').value,seen=new Set(),pool=[];
  for(const id in CAT){const r=CAT[id];const c=entry(id);if(!c||c.ins||sinId(c)||!sexOk(c.sys)||c.sys==='insercion')continue;
    if(deck.startsWith('r:')&&EX.reg[id]!==deck.slice(2))continue;if(deck.startsWith('s:')&&c.sys!==deck.slice(2))continue;
    if(mode==='oi'){if(BS(c.sys)!=='muscular')continue;const inf=infoFor(c);if(!inf||inf.kind!=='mus'||!inf.d.origen)continue;}
    if(c.side==='izquierdo')continue;const key=c.en;if(seen.has(key))continue;seen.add(key);pool.push(c);}return pool;}
function srsKey(c){return $('#srsMode').value+':'+c.en;}
function srsStat(){if(!$('#srsDeck').options.length)return;const pool=srsPool(),now=Date.now();let due=0,nw=0,learned=0;
  for(const c of pool){const e=SRS[srsKey(c)];if(!e)nw++;else{if(e.due<=now)due++;if(e.b>=4)learned++;}}
  $('#srsStat').textContent=pool.length?`${pool.length} tarjetas · ${due} pendientes hoy · ${nw} nuevas · ${learned} dominadas`:'Este mazo no tiene tarjetas de este tipo.';}
function renderSrsDecks(){const d=$('#srsDeck'),cur=d.value;d.innerHTML=srsDecks().map(([v,n])=>`<option value="${esc(v)}">${esc(n)}</option>`).join('');if([...d.options].some(o=>o.value===cur))d.value=cur;srsStat();}
function srsNext(){if(srs.cur&&srs.cur.m){srs.cur.m.userData.hint=false;refreshState(srs.cur.m);}
  const now=Date.now(),pool=srsPool();const due=pool.filter(c=>{const e=SRS[srsKey(c)];return e&&e.due<=now;}).sort((a,b)=>SRS[srsKey(a)].due-SRS[srsKey(b)].due);
  let c=due[0];if(!c&&srs.newCount<15){const nw=pool.filter(c=>!SRS[srsKey(c)]);c=nw[Math.floor(Math.random()*nw.length)];if(c)srs.newCount++;}
  if(!c){$('#srsQ').innerHTML=`<b>¡Repaso terminado!</b> ${TL(`Has revisado ${srs.done} tarjetas. Vuelve mañana para las siguientes.`,`You reviewed ${srs.done} cards. Come back tomorrow for the next ones.`,`Você revisou ${srs.done} cartões. Volte amanhã para os próximos.`)}`;$('#srsA').hidden=true;$('#srsRevealRow').hidden=true;$('#srsGrade').hidden=true;srsStat();return;}
  srs.cur={c};showCard(c);}
async function showCard(c){const mode=$('#srsMode').value;$('#srsA').hidden=true;$('#srsGrade').hidden=true;$('#srsRevealRow').hidden=false;
  $('#srsQ').innerHTML=mode==='id'?'¿Qué estructura está resaltada en el modelo?':`<b>${esc(c.es)}</b>: ¿origen, inserción e inervación?`;
  const s=SYS[c.sys];if(!s.on){s.on=true;renderSysList();}await loadSys(c.sys);applySystems();
  const m=findMesh(c.id);if(!m)return;srs.cur.m=m;hiddenIds.delete(c.id);isoSet=new Set([c.id]);applySystems();m.userData.hint=true;refreshState(m);focusMesh(m);
  }
$('#srsReveal').onclick=()=>{const c=srs.cur&&srs.cur.c;if(!c)return;const inf=infoFor(c),mode=$('#srsMode').value;
  let h=`<p style="font-size:15px;margin:4px 0"><b>${esc(c.es)}</b>${c.la?` <i class="muted">${esc(c.la)}</i>`:''}</p>`;
  if(inf&&inf.kind==='mus'&&(mode==='oi'||true)){const d=inf.d;h+=`<dl class="kv">${row('Origen',d.origen)}${row('Inserción',d.insercion)}${mode==='oi'?row('Inervación',d.inervacion):''}</dl>`;}
  else if(inf&&inf.d&&inf.d.descripcion)h+=`<p class="small">${esc(inf.d.descripcion)}</p>`;
  $('#srsA').innerHTML=h;$('#srsA').hidden=false;$('#srsRevealRow').hidden=true;$('#srsGrade').hidden=false;};
$('#srsGrade').querySelectorAll('button').forEach(b=>b.onclick=()=>{const c=srs.cur&&srs.cur.c;if(!c)return;const g=+b.dataset.g,k=srsKey(c),e=SRS[k]||{b:0,due:0};
  e.b=g===0?1:g===1?Math.max(1,e.b):Math.min(5,e.b+1);e.due=Date.now()+SRS_DAYS[e.b]*DAY+(g===0?60e3:0);SRS[k]=e;store.set('srs',SRS);srs.done++;srsNext();});
$('#srsStart').onclick=()=>{if(quiz.on)stopQuiz();srs.on=true;srs.done=0;srs.newCount=0;select(null);$('#srsBox').hidden=false;$('#srsStart').hidden=true;$('#srsStop').hidden=false;srsNext();};
$('#srsStop').onclick=()=>{srs.on=false;isoSet=null;applySystems();if(srs.cur&&srs.cur.m){srs.cur.m.userData.hint=false;refreshState(srs.cur.m);}srs.cur=null;$('#srsBox').hidden=true;$('#srsStart').hidden=false;$('#srsStop').hidden=true;srsStat();};
$('#srsDeck').onchange=srsStat;$('#srsMode').onchange=srsStat;

