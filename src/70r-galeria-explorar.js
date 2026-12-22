/* ◆ galería Explorar (B10.4) */
/* ───── Galería «Explorar»: cuadrícula de escenas con miniatura, puerta de entrada a las escenas 3D de la app (micro/*.html, módulos del sistema nervioso,
   corazón y módulos de articulaciones con sus explicaciones). No duplica lógica: cada tarjeta llama a la función que ya abre su escena (embrionShow, acinoShow,
   medOpen, amStart…). No carga nada hasta que se pulsa el botón de la cabecera (o «Más» en el teléfono): las miniaturas (img/explorar/*.webp, en el CORE de sw.js)
   son perezosas y la lista se construye la primera vez que se abre. Etiquetas de área, filtros y buscador (sin acentos, en español e inglés).
   La marca «pendiente de revisión profesional» sale en toda escena con contenido clínico (todas salvo el acino y la embriología). ───── */
const XPL={on:false,area:'',q:'',el:null};
const XPL_AREAS=[['neuro','Neuro','Neuro'],['sent','Sentidos','Senses'],['fis','Fisiología','Physiology'],['dig','Digestivo','Digestive'],['res','Respiratorio','Respiratory'],['hm','Hueso y músculo','Bone and muscle'],['art','Articulaciones','Joints'],['emb','Embriología','Embryology']];
/* id, área, [título es, en], [descripción es, en], función que abre la escena, pendiente de revisión profesional */
const XPL_ESC=[
 ['neurona','neuro',['Neurona y glía','Neuron and glia'],['Una neurona con sus partes y las células de la glía; esquema, no a escala.','A neuron with its parts and the glial cells; schematic, not to scale.'],()=>neuronaShow(1),1],
 ['sinapsis','neuro',['Sinapsis','Synapse'],['Sinapsis química, placa motora y sinapsis eléctrica; esquema, no a escala.','Chemical synapse, motor end plate and electrical synapse; schematic, not to scale.'],()=>sinapsisShow(1),1],
 ['medula','neuro',['Médula espinal por niveles','Spinal cord by levels'],['Cortes cervical, torácico, lumbar y sacro con sus tractos y núcleos.','Cervical, thoracic, lumbar and sacral sections with their tracts and nuclei.'],()=>medOpen(),1],
 ['willis','neuro',['Polígono de Willis y territorios','Circle of Willis and territories'],['Arterias cerebrales, territorios vasculares y su clínica.','Cerebral arteries, vascular territories and their clinical picture.'],()=>wilOpen(),1],
 ['pares','neuro',['Los 12 pares craneales','The 12 cranial nerves'],['Núcleo, origen aparente, orificio de salida, territorio y lesión de cada par.','Nucleus, apparent origin, exit opening, territory and lesion of each nerve.'],()=>pcrOpen(),1],
 ['vias','neuro',['Vías nerviosas por niveles','Nerve pathways by levels'],['Corticoespinal, sensitivas, visual, auditiva y cerebelosas, con cortes en cada nivel.','Corticospinal, sensory, visual, auditory and cerebellar pathways, with sections at each level.'],()=>viaOpen(),1],
 ['encefalo','neuro',['Partes del encéfalo','Parts of the brain'],['Lóbulos, núcleos de la base, tálamo, tronco del encéfalo y cerebelo.','Lobes, basal nuclei, thalamus, brainstem and cerebellum.'],()=>encOpen(),1],
 ['calloso','neuro',['Cuerpo calloso y comisuras','Corpus callosum and commissures'],['Fibras, cortes sagital y coronal, y síndromes de desconexión.','Fibres, sagittal and coronal sections, and disconnection syndromes.'],()=>calOpen(),1],
 ['vision','sent',['Visión: del ojo a la corteza','Vision: from the eye to the cortex'],['Ojo, retina, vía visual, campos visuales y reflejos pupilares.','Eye, retina, visual pathway, visual fields and pupillary reflexes.'],()=>visOpen(),1],
 ['audicion','sent',['Audición y equilibrio','Hearing and balance'],['Recorrido del sonido, cóclea y órgano de Corti, canales semicirculares y otoconias.','Sound pathway, cochlea and organ of Corti, semicircular canals and otoconia.'],()=>audicionShow(1),1],
 ['corazon','fis',['Corazón: válvulas, conducción y ciclo','Heart: valves, conduction and cycle'],['Cuerdas tendinosas, nodo sinusal, haz de His y ciclo cardíaco sobre el corazón real.','Chordae tendineae, sinoatrial node, bundle of His and cardiac cycle on the real heart.'],()=>corOpen(),1],
 ['nefrona','fis',['Nefrona y filtración','Nephron and filtration'],['Riñón, corpúsculo renal, barrera de filtración, tramos y aparato yuxtaglomerular.','Kidney, renal corpuscle, filtration barrier, segments and juxtaglomerular apparatus.'],()=>nefronaShow(1),1],
 ['digestion','dig',['Digestión','Digestion'],['Recorrido del bolo con peristaltismo, vista endoscópica y pared intestinal hasta el borde en cepillo.','Journey of the bolus with peristalsis, endoscopic view and intestinal wall down to the brush border.'],()=>digestionShow(1),1],
 ['broncoscopia','res',['Broncoscopia','Bronchoscopy'],['Vías aéreas del atlas con una cámara dentro de la luz; cuerpo extraño y tumor de la carina.','Atlas airways with a camera inside the lumen; foreign body and tumour at the carina.'],()=>broncoscopiaShow(1),1],
 ['acino','res',['Acino pulmonar','Pulmonary acinus'],['El intercambio de gases por dentro: bronquiolo, conductos alveolares y alvéolos.','Gas exchange from the inside: bronchiole, alveolar ducts and alveoli.'],()=>acinoShow('todo'),0],
 ['contraccion','hm',['Contracción muscular','Muscle contraction'],['Niveles, deslizamiento de los filamentos, puentes cruzados y calcio; esquema, no a escala.','Levels, filament sliding, cross-bridges and calcium; schematic, not to scale.'],()=>contraccionShow(1),1],
 ['osteona','hm',['Osteona y hueso por dentro','Osteon and bone from the inside'],['Del fémur del atlas al corte de la diáfisis, las osteonas, el osteocito y las trabéculas; osteoporosis y fractura.','From the atlas femur to the shaft section, osteons, the osteocyte and trabeculae; osteoporosis and fracture.'],()=>osteonaShow(1),1],
 ['embrion','emb',['Embriología','Embryology'],['Seis embriones humanos de los estadios Carnegie 12 a 23 (semanas 4 a 8).','Six human embryos from Carnegie stages 12 to 23 (weeks 4 to 8).'],()=>embrionShow(),0]];
{const AR=[['hombro',['Hombro','Shoulder'],['Complejo articular más móvil: húmero, clavícula y escápula se mueven juntos.','The most mobile joint complex: humerus, clavicle and scapula move together.']],
 ['codo',['Codo y antebrazo','Elbow and forearm'],['Bisagra que dobla el brazo y pivote que gira la palma.','A hinge that bends the arm and a pivot that turns the palm.']],
 ['muneca',['Muñeca','Wrist'],['Radiocarpiana y mediocarpiana en serie, con su primera fila del carpo.','Radiocarpal and midcarpal joints in series, with the proximal carpal row.']],
 ['dedos',['Dedos de la mano','Fingers'],['Metacarpofalángica de dos ejes y dos bisagras interfalángicas.','Two-axis metacarpophalangeal joint and two interphalangeal hinges.']],
 ['pulgar',['Pulgar','Thumb'],['La articulación en silla de montar de su base y la pinza.','The saddle joint at its base and the pinch.']],
 ['cadera',['Cadera','Hip'],['Esferoidea profunda: movilidad y estabilidad en los tres planos.','Deep ball-and-socket joint: mobility and stability in all three planes.']],
 ['rodilla',['Rodilla','Knee'],['Flexión, extensión y rotación con meniscos, ligamentos y músculos.','Flexion, extension and rotation with menisci, ligaments and muscles.']],
 ['tobillo',['Tobillo y retropié','Ankle and hindfoot'],['Talocrural, subastragalina y transversa del tarso; sindesmosis.','Talocrural, subtalar and transverse tarsal joints; syndesmosis.']],
 ['dedospie',['Antepié y dedos del pie','Forefoot and toes'],['Del tarso a la punta de los dedos: reparto de carga y despegue.','From the tarsus to the tips of the toes: load sharing and push-off.']],
 ['cervical',['Columna cervical','Cervical spine'],['Las dos articulaciones altas y los discos de C2 hacia abajo.','The two upper joints and the discs from C2 downwards.']],
 ['torax',['Columna torácica y costillas','Thoracic spine and ribs'],['Vértebras, costillas y esternón: caja estable que se expande al respirar.','Vertebrae, ribs and sternum: a stable cage that expands with breathing.']],
 ['lumbar',['Columna lumbar','Lumbar spine'],['Discos y carillas: flexión y extensión, y movimiento toracolumbar conjunto.','Discs and facets: flexion and extension, and combined thoracolumbar movement.']],
 ['pelvis',['Articulaciones de la pelvis','Joints of the pelvis'],['Sacroilíacas y sínfisis del pubis: un anillo que transmite la carga.','Sacro-iliac joints and pubic symphysis: a ring that transmits load.']],
 ['atm',['Articulación temporomandibular','Temporomandibular joint'],['Dos articulaciones, un disco y dos espacios: giro y deslizamiento.','Two joints, a disc and two spaces: rotation and gliding.']]];
 for(const [id,t,d] of AR)XPL_ESC.push(['art_'+id,'art',t,d,()=>amStart(id),1]);
 for(const [id,mod,t,d] of [['mano_flexores','dedos',['Flexores de la mano (explicación)','Hand flexors (explained)'],['Explicación con tráiler de cómo flexionan los dedos los flexores.','Trailer-style explanation of how the flexors bend the fingers.']],
  ['rodilla_flexoext','rodilla',['Rodilla: flexión y extensión (explicación)','Knee: flexion and extension (explained)'],['Explicación con tráiler de la flexión y la extensión de la rodilla.','Trailer-style explanation of knee flexion and extension.']],
  ['tobillo_plantar','tobillo',['Flexión plantar (explicación)','Plantar flexion (explained)'],['Explicación con tráiler de la flexión plantar del tobillo.','Trailer-style explanation of ankle plantar flexion.']]])
  XPL_ESC.push(['ex_'+id,'art',t,d,()=>{amStart(mod).then(()=>{try{if(AM.on)amGo('ex');}catch(e){}});},1]);}
const xplN=s=>String(s||'').normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase();
function xplCloseAll(){for(const id of ['acinoFrame','embFrame','neuFrame','sinFrame','conFrame','nefFrame','audFrame','digFrame','ostFrame','broFrame']){const f=document.getElementById(id);if(f)f.hidden=true;}
  for(const fn of ['medClose','wilClose','pcrClose','viaClose','encClose','visClose','calClose','corClose','amStop']){try{if(typeof eval(fn)==='function')eval(fn)();}catch(e){}}}
function xplHtml(){const T=(a)=>TL(a[0],a[1]),ar=Object.fromEntries(XPL_AREAS.map(a=>[a[0],a]));
  const q=xplN(XPL.q.trim());const vis=XPL_ESC.filter(e=>(!XPL.area||e[1]===XPL.area)&&(!q||xplN([e[2][0],e[2][1],e[3][0],e[3][1],ar[e[1]][1],ar[e[1]][2]].join(' ')).includes(q)));
  const cnt=Object.fromEntries(XPL_AREAS.map(a=>[a[0],XPL_ESC.filter(e=>e[1]===a[0]).length]));
  const chips=`<button type="button" class="xplch" data-a="" aria-pressed="${!XPL.area}">${esc(TL('Todas','All'))} <i>${XPL_ESC.length}</i></button>`+XPL_AREAS.map(a=>`<button type="button" class="xplch" data-a="${a[0]}" aria-pressed="${XPL.area===a[0]}">${esc(TL(a[1],a[2]))} <i>${cnt[a[0]]}</i></button>`).join('');
  const cards=vis.map(e=>`<button type="button" class="xplc" data-id="${e[0]}" data-a="${e[1]}"><span class="xpli"><img data-s="img/explorar/${e[0]}.webp" width="320" height="200" loading="lazy" decoding="async" alt=""></span><span class="xpla">${esc(TL(ar[e[1]][1],ar[e[1]][2]))}</span><b>${esc(T(e[2]))}</b><span class="xpld">${esc(T(e[3]))}</span>${e[5]?`<em class="xplp">${esc(TL('pendiente de revisión profesional','pending professional review'))}</em>`:''}</button>`).join('');
  return {chips,cards:cards||`<p class="xplno">${esc(TL('Ninguna escena coincide con la búsqueda.','No scene matches the search.'))}</p>`,n:vis.length};}
/* carga perezosa propia (además de loading=lazy): la miniatura se pide solo cuando la tarjeta está a menos de 300 px de la parte visible de la lista */
function xplLazy(){const g=XPL.el&&XPL.el.querySelector('.xplg');if(!g)return;const im=[...g.querySelectorAll('img[data-s]')];if(!('IntersectionObserver' in window)){im.forEach(i=>{i.src=i.dataset.s;i.removeAttribute('data-s');});return;}
  if(XPL.io)XPL.io.disconnect();XPL.io=new IntersectionObserver(es=>{for(const e of es)if(e.isIntersecting){const i=e.target;if(i.dataset.s){i.src=i.dataset.s;i.removeAttribute('data-s');}XPL.io.unobserve(i);}},{root:g,rootMargin:'300px 0px'});im.forEach(i=>XPL.io.observe(i));}
function xplRender(keep){const el=XPL.el;if(!el)return;const h=xplHtml();
  el.querySelector('.xplt b').textContent=TL('Explorar escenas 3D','Explore 3D scenes');el.querySelector('.xplt span').textContent=TL(`${h.n} de ${XPL_ESC.length} escenas`,`${h.n} of ${XPL_ESC.length} scenes`);
  const s=el.querySelector('#xplQ');s.placeholder=TL('Buscar escena, órgano o tema…','Search scene, organ or topic…');s.setAttribute('aria-label',s.placeholder);
  el.querySelector('.xplf').innerHTML=h.chips;el.querySelector('.xplg').innerHTML=h.cards;xplLazy();el.querySelector('.xplx').setAttribute('aria-label',TL('Cerrar','Close'));el.querySelector('.xplx').title=TL('Cerrar','Close');}
function xplOpen(){if(!XPL.el){const c=document.createElement('style');c.id='xplCss';c.textContent=`
#xplP{position:fixed;left:0;right:0;top:0;bottom:0;z-index:60;background:rgba(5,9,12,.74);display:flex;align-items:flex-start;justify-content:center;padding:58px 14px 14px}
#xplP[hidden]{display:none}
#xplP .xplm{width:min(1120px,100%);max-height:100%;display:flex;flex-direction:column;background:var(--panel);border:1px solid var(--line);border-radius:14px;box-shadow:0 18px 60px rgba(0,0,0,.55);overflow:hidden}
#xplP .xplh{display:flex;align-items:center;gap:12px;padding:12px 14px 8px;flex-wrap:wrap}
#xplP .xplt{display:flex;flex-direction:column;gap:2px;min-width:0;flex:1 1 180px}#xplP .xplt b{font-size:16px;color:var(--ink)}#xplP .xplt span{font-size:12px;color:var(--muted)}
#xplP #xplQ{flex:1 1 220px;min-width:0;max-width:340px;height:36px;border-radius:9px;border:1px solid var(--line);background:var(--panel2);color:var(--ink);padding:0 11px;font:inherit;font-size:14px}
#xplP .xplx{width:36px;height:36px;border-radius:9px;border:1px solid var(--line);background:var(--chip);color:var(--ink);font-size:20px;line-height:1;cursor:pointer}
#xplP .xplf{display:flex;gap:6px;padding:4px 14px 10px;overflow-x:auto;scrollbar-width:none;flex:none}#xplP .xplf::-webkit-scrollbar{display:none}
#xplP .xplch{flex:none;height:32px;padding:0 11px;border-radius:999px;border:1px solid var(--line);background:var(--chip);color:var(--muted);font:600 12.5px var(--f-ui);cursor:pointer;white-space:nowrap}
#xplP .xplch i{font-style:normal;opacity:.7;margin-left:3px}#xplP .xplch[aria-pressed="true"]{border-color:var(--accent);color:var(--ink);background:var(--accent-soft)}
#xplP .xplg{display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:12px;padding:4px 14px 16px;overflow:auto;min-height:0}
#xplP .xplc{display:flex;flex-direction:column;align-items:stretch;text-align:left;gap:5px;padding:8px;border-radius:12px;border:1px solid var(--line);background:var(--panel2);color:var(--ink);cursor:pointer;font:inherit;position:relative}
#xplP .xplc:hover,#xplP .xplc:focus-visible{border-color:var(--accent)}
#xplP .xpli{display:block;aspect-ratio:16/10;border-radius:8px;overflow:hidden;background:#0b1120}#xplP .xpli img{width:100%;height:100%;object-fit:cover;display:block}
#xplP .xpla{position:absolute;top:14px;left:14px;font-size:10.5px;font-weight:700;padding:2px 8px;border-radius:999px;background:rgba(7,11,14,.82);color:var(--accent);letter-spacing:.02em}
#xplP .xplc b{font-size:13.5px;line-height:1.25}#xplP .xpld{font-size:12px;line-height:1.35;color:var(--muted)}
#xplP .xplp{font-style:normal;font-size:10.5px;color:#e5b567;line-height:1.2}
#xplP .xplno{grid-column:1/-1;color:var(--muted);padding:20px 4px}
@media (max-width:879px){#xplP{padding:0;bottom:0}body.mnav #xplP{bottom:var(--mnav-h,62px)}#xplP .xplm{width:100%;height:100%;border-radius:0;border-width:0}
 #xplP .xplg{grid-template-columns:repeat(2,minmax(0,1fr));gap:9px;padding:4px 10px 14px}#xplP .xplc{padding:6px;gap:4px}#xplP .xplc b{font-size:12.5px}#xplP .xpld{display:none}#xplP .xpla{top:10px;left:10px;font-size:10px}#xplP .xplh{padding:10px 10px 6px}#xplP .xplf{padding:2px 10px 8px}}`;document.head.appendChild(c);
  const el=document.createElement('div');el.id='xplP';el.hidden=true;el.innerHTML=`<div class="xplm" role="dialog" aria-modal="true" aria-label="Explorar escenas 3D"><div class="xplh"><div class="xplt"><b></b><span></span></div><input id="xplQ" type="search" autocomplete="off" enterkeyhint="search"><button type="button" class="xplx">×</button></div><div class="xplf" role="group"></div><div class="xplg"></div></div>`;
  document.body.appendChild(el);XPL.el=el;
  el.addEventListener('click',e=>{if(e.target===el){xplClose();return;}if(e.target.closest('.xplx')){xplClose();return;}
    const ch=e.target.closest('.xplch');if(ch){XPL.area=ch.dataset.a;xplRender();return;}
    const cd=e.target.closest('.xplc');if(cd){const s=XPL_ESC.find(x=>x[0]===cd.dataset.id);if(s)xplGo(s);}});
  el.querySelector('#xplQ').addEventListener('input',e=>{XPL.q=e.target.value;const h=xplHtml();el.querySelector('.xplg').innerHTML=h.cards;xplLazy();el.querySelector('.xplt span').textContent=TL(`${h.n} de ${XPL_ESC.length} escenas`,`${h.n} of ${XPL_ESC.length} scenes`);});
  document.addEventListener('keydown',e=>{if(XPL.on&&e.key==='Escape'){e.stopPropagation();xplClose();}},true);}
  XPL.on=true;XPL.el.hidden=false;xplRender();const b=document.getElementById('xplBtn');if(b)b.setAttribute('aria-expanded','true');
  const q=XPL.el.querySelector('#xplQ');q.value=XPL.q;if(!isPhone())q.focus({preventScroll:true});}
function xplClose(){if(!XPL.el)return;XPL.on=false;XPL.el.hidden=true;const b=document.getElementById('xplBtn');if(b)b.setAttribute('aria-expanded','false');}
function xplGo(s){xplClose();try{const m=document.getElementById('mmore');if(m)m.hidden=true;}catch(e){}xplCloseAll();try{s[4]();}catch(e){console.warn('explorar',s[0],e);}}
function xplBtnTxt(){const b=document.getElementById('xplBtn');if(!b)return;const t=TL('Explorar escenas 3D','Explore 3D scenes');b.title=t;b.setAttribute('aria-label',t);b.querySelector('span').textContent=TL('Escenas','Scenes');}
{const sb=document.getElementById('setBtn');if(sb&&!document.getElementById('xplBtn')){const b=document.createElement('button');b.className='icon-btn';b.id='xplBtn';b.type='button';b.setAttribute('aria-haspopup','dialog');b.setAttribute('aria-expanded','false');
  b.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="3.5" width="7" height="7" rx="1.5"/><rect x="13.5" y="3.5" width="7" height="7" rx="1.5"/><rect x="3.5" y="13.5" width="7" height="7" rx="1.5"/><rect x="13.5" y="13.5" width="7" height="7" rx="1.5"/></svg><span></span>';
  b.onclick=()=>XPL.on?xplClose():xplOpen();sb.parentNode.insertBefore(b,sb);xplBtnTxt();
  const c=document.createElement('style');c.textContent='@media (max-width:879px){.hdr-r #xplBtn span{display:none}}';document.head.appendChild(c);}}
/* el menú «Más» del teléfono: primera entrada de «Secciones» */
{const mm=document.querySelector('#mmore .mm');if(mm){new MutationObserver(()=>{const g=mm.querySelector('.mg');if(g&&!g.querySelector('[data-xpl]')){const b=document.createElement('button');b.type='button';b.dataset.xpl='1';
  b.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/></svg><span>'+esc(TL('Escenas 3D','3D scenes'))+'</span>';
  b.addEventListener('click',e=>{e.stopPropagation();const m=document.getElementById('mmore');if(m)m.hidden=true;xplOpen();});g.prepend(b);}}).observe(mm,{childList:true});}}
{const _rf=window.retitleFolds;window.retitleFolds=function(){if(_rf)_rf.apply(this,arguments);try{xplBtnTxt();if(XPL.on)xplRender();}catch(e){}};}
/* ◆ fin de galería Explorar */
