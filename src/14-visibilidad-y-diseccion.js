/* ───────── Visibilidad ───────── */
const hiddenIds=new Set();let patchFocus=null;
const _bb=new THREE.Box3();
function slabHit(m){const g=m.geometry;if(!g.boundingBox)g.computeBoundingBox();_bb.copy(g.boundingBox).applyMatrix4(m.matrixWorld);const n=SLAB_U.value,w=n.w;
  const a=n.x*(n.x>0?_bb.min.x:_bb.max.x)+n.y*(n.y>0?_bb.min.y:_bb.max.y)+n.z*(n.z>0?_bb.min.z:_bb.max.z)+w,b=n.x*(n.x>0?_bb.max.x:_bb.min.x)+n.y*(n.y>0?_bb.max.y:_bb.min.y)+n.z*(n.z>0?_bb.max.z:_bb.min.z)+w;return a<0.006&&b>0;}
/* zonas de origen e inserción de un músculo («Ver origen e inserción»): la capa se enciende solo mientras se miran; al ir a otra cosa vuelve a como estaba */
let AREAS=null;
function areasPon(m,ids,on0){if(AREAS)on0=AREAS.on;else AREAS={tap:new Set()};AREAS.on=on0;AREAS.m=m;AREAS.k='';AREAS.ids=ids;patchFocus=new Set(ids);isoSet=new Set([m.userData.c.id,...ids]);/* ligamento en el que también nace (EX.oi.apoyo): se enseña con las zonas */const ap=EX.oi&&EX.oi.apoyo[m.userData.c.en];if(ap){for(const r of Object.values(CAT))if(ap.includes(r[1])&&(!r[5]||SIDE_L(r[5])===m.userData.c.side))isoSet.add(r[0]);if(AREAS.art===undefined)AREAS.art=SYS.articular.on;SYS.articular.on=true;loadSys('articular').then(()=>applySystems());}m.userData.ghost=true;refreshState(m);
  /* las zonas se pintan después de lo translúcido (músculo y huesos atenuados), con su color entero */for(const i of ids){const p=findMesh(i);if(p){p.renderOrder=40;p.material.userData.area=true;}}}
function areasQuita(){const A=AREAS;AREAS=null;tapaPon([],A.tap);for(const i of A.ids){const p=findMesh(i);if(p){p.renderOrder=0;p.material.userData.area=false;}}SYS.insercion.on=A.on;if(A.art!==undefined)SYS.articular.on=A.art;if(A.m.userData.ghost){A.m.userData.ghost=false;refreshState(A.m);}$('#hintTxt').hidden=true;renderSysList();}
/* si una pieza se dibuja o no, con todo lo que la puede quitar (capas, aislar, disección, plano…) */
function seVe(m){let v=!hiddenIds.has(m.userData.c.id);
    if(v&&patchFocus&&m.userData.sys==='insercion') v=patchFocus.has(m.userData.c.id);
    if(v&&isoSet) v=isoSet.has(m.userData.c.id)||(BS(m.userData.sys)==='oseo'&&!isoOnly);
    if(v&&DIS_EXC&&DIS_EXC.test(m.userData.c.en)) v=false;
    if(v&&BODY==='f'&&MALE_ONLY.test(m.userData.c.en)) v=false;
    if(v&&BODY==='f'&&MALE_NEW.has(m.userData.c.id)) v=false;
    if(v&&m.userData.fonly&&BODY!=='f') v=false;
    if(v&&studio&&/hairs|eyelash/i.test(m.userData.c.en)) v=false;
    if(v&&DIS_FLT&&DIS_FLT[m.userData.sys]&&!DIS_FLT[m.userData.sys].test(m.userData.c.en)) v=false;
    if(v&&SLABON_U.value) v=slabHit(m);
    if(v&&m.userData.sys==='muscular'&&DEPTH_OFF.size&&DEPTH_OFF.has(EX.dep[m.userData.c.id]||'')) v=false;
    return v;}
function applySystems(){
  if(AREAS&&!patchFocus)areasQuita();
  for(const k in SYS){const s=SYS[k];if(s.group) s.group.visible=s.on&&sexOk(k);}
  syncAllMats();
  for(const m of meshes)m.visible=seVe(m);
  $('#unhide').hidden=hiddenIds.size===0&&!isoSet&&!DIS_EXC;
  {const l=$('#legend'),q=AREAS&&AREAS.ids.map(i=>entry(i).ins);l.hidden=!(SYS.insercion.on&&SYS.insercion.state==='loaded');/* si del músculo solo hay una de las dos zonas, la leyenda no anuncia la otra */[...l.children].forEach((s,i)=>s.hidden=!!q&&!q.includes(i?'inserción':'origen'));}
  store.set('sys',Object.fromEntries(Object.entries(SYS).map(([k,v])=>{let on=v.on,op=v.op;try{const sv=(PHY.on&&PHY.saved&&PHY.saved.sys[k])||(CT.saved&&CT.saved[k])||(AM.saved&&AM.saved.sys[k]);if(sv){on=sv.on;op=sv.op;}if(JV&&JV.op!=null&&BS(k)==='oseo')op=JV.op;if(AREAS&&k==='insercion')on=AREAS.on;if(AREAS&&k==='articular'&&AREAS.art!==undefined)on=AREAS.art;}catch(e){}return [k,{on,op}];})));
  if(typeof SQ!=='undefined'&&RIG&&currentTab==='mov'&&(SQ.on||gait.on||angle)){clearTimeout(applySystems.t);applySystems.t=setTimeout(()=>{try{applyPose();}catch(e){}},0);}
}
let isoSet=null;let DIS_FLT=null,DIS_EXC=null;
function setOn(k,on){DIS_FLT=null;DIS_EXC=null;if(on&&!sexOk(k)){setBody(sexOf(k)||'m');}SYS[k].on=on;if(on&&SYS[k].state!=='loaded') loadSys(k);applySystems();renderSysList();}
function renderSysList(){
  const el=$('#sysList');el.innerHTML='';let lastG='';
  for(const k in SYS){const s=SYS[k];if(k==='importado'&&s.state!=='loaded')continue;if(!sexOk(k))continue;
    if(s.g!==lastG){lastG=s.g;const h=document.createElement('h3');h.className='sysgrp';h.textContent=s.g;el.appendChild(h);}
    const st=s.state==='loaded'?`${s.count} estructuras`:s.state==='loading'?'descargando…':s.state==='error'?'error al descargar, toca para reintentar':`${s.mb.toString().replace('.',',')} MB`;
    const row=document.createElement('div');row.className='sys';
    row.innerHTML=`<span class="dot" style="background:${k==='insercion'?'linear-gradient(90deg,var(--orig) 50%,var(--ins) 50%)':s.c}"></span><span class="nm">${s.n}<small>${st}</small></span><button class="sw" role="switch" aria-checked="${s.on}" aria-label="Mostrar ${s.n}"></button><div class="oprow"><input type="range" min="0.05" max="1" step="0.05" value="${s.op}" aria-label="Opacidad ${s.n}"><button class="rx" aria-pressed="${!!s.rx}" title="Rayos X en esta capa">RX</button></div>${k==='muscular'?`<div class="depth">${[['s','Superficiales'],['i','Intermedios'],['p','Profundos']].map(([d,t])=>`<button data-d="${d}" aria-pressed="${!DEPTH_OFF.has(d)}">${t}</button>`).join('')}<small class="muted" style="flex-basis:100%">Superficial, intermedio y profundo son una clasificación didáctica por planos de cada región; la Terminologia Anatomica no la establece.</small></div>`:''}`;
    row.querySelector('.sw').onclick=()=>setOn(k,!s.on);
    row.querySelector('input').oninput=e=>{s.op=+e.target.value;s.rx=false;applySystems();renderSysList();};
    row.querySelector('.rx').onclick=()=>{if(s.rx){s.op=s.opPrev||1;s.rx=false;}else{s.opPrev=s.op;s.op=.15;s.rx=true;if(!s.on)setOn(k,true);}applySystems();renderSysList();};
    row.querySelectorAll('[data-d]').forEach(b=>b.onclick=()=>{const d=b.dataset.d;DEPTH_OFF.has(d)?DEPTH_OFF.delete(d):DEPTH_OFF.add(d);store.set('depthOff',[...DEPTH_OFF]);applySystems();renderSysList();});
    el.appendChild(row);}
}
const PRESETS={osteo:{oseo:1,muscular:1},artro:{oseo:1,articular:1,bolsas:1},vasc:{oseo:.35,arterial:1,venoso:1},neuro:{oseo:.35,nervioso_central:1,nervioso_periferico:1},visc:{oseo:.35,respiratorio:1,digestivo:1,urinario:1,reproductor:1,endocrino:1,arterial:1}};
$$('[data-preset]').forEach(b=>b.onclick=()=>{const p0=PRESETS[b.dataset.preset],p={};for(const k in p0){const k2=SEXKEY(k);if(k2)p[k2]=p0[k];}if(BODY==='f'&&b.dataset.preset==='visc')p.mama=1;
  for(const k in SYS){if(!sexOk(k))continue;SYS[k].on=k in p;if(k in p){SYS[k].op=p[k];if(SYS[k].state!=='loaded') loadSys(k);}}
  isoSet=null;patchFocus=null;DIS_FLT=null;DIS_EXC=b.dataset.preset==='visc'?/^(Greater omentum)$/:null;applySystems();renderSysList();});
$('#autoHR').checked=autoHR;$('#autoHR').onchange=e=>{autoHR=e.target.checked;store.set('autoHR',autoHR);};
$('#unhide').onclick=()=>{hiddenIds.clear();DIS_EXC=null;isoSet=null;patchFocus=null;if(selected){selected.m.userData.ghost=false;refreshState(selected.m);}applySystems();};

/* ───────── Cuerpo: hombre (Z-Anatomy) o mujer (Visible Human Female) ───────── */
function setBody(b){if(b!==BODY){try{amStop();}catch(e){}select(null);stopTools&&stopTools();try{boneReset();}catch(e){}}BODY=b;store.set('body',b);document.body.classList.toggle('body-f',b==='vh');document.body.classList.toggle('body-w',b==='f');
  $('#b-m').setAttribute('aria-pressed',b==='m');$('#b-f').setAttribute('aria-pressed',b!=='m');
  isoSet=null;patchFocus=null;DIS_FLT=null;DIS_EXC=null;disStage=-1;hiddenIds.clear();
  if(b==='f'&&currentTab==='mov'){playing=false;}
  for(const k in SYS) if(sexOk(k)&&SYS[k].on&&SYS[k].state!=='loaded'&&CAT_READY) loadSys(k);
  if(b==='f'){for(const k of FEM_OVR)if(SYS[k].state==='loaded')loadFemOvr(k);for(const r of ['inferior','tronco'])if(HR[r].state==='loaded')unloadHR(r);}applyFemGeo();
  applySystems();renderSysList();renderDis();if(CAT_READY){renderSrsDecks();renderExamSetup(exam.shared);}if(b==='vh')for(const k in HR)if(HR[k].state==='loaded')unloadHR(k);applyPose&&applyPose();}
let CAT_READY=false;
$('#b-m').onclick=()=>setBody('m');$('#b-f').onclick=()=>setBody('f');

/* ───────── Disección capa por capa ───────── */
const VN=['arterial','venoso','nervioso_periferico'];
const DIS=[
 {n:'Piel',s:'Piel',t:'Superficie corporal y regiones topográficas. Debajo esperan fascias, músculos y hueso.',on:{piel:1,nervioso_central:1},flt:{nervioso_central:/^(Sclera|Iris)\b/},dep:[]},
 {n:'Fascias',s:'Fascia',t:'Fascia profunda, retináculos y tractos (iliotibial, toracolumbar). Envuelven y compartimentan los músculos.',on:{fascia:1,muscular:1,oseo:1},dep:[]},
 {n:'Músculos superficiales',s:'Sup.',t:'Primer plano muscular con sus tendones nacarados y aponeurosis. Vasos y nervios asoman entre los vientres.',on:{muscular:1,oseo:1,arterial:1,venoso:1,nervioso_periferico:1},dep:[]},
 {n:'Músculos intermedios',s:'Int.',t:'Se retira el plano superficial: aparecen los músculos del segundo plano y los paquetes vasculonerviosos.',on:{muscular:1,oseo:1,arterial:1,venoso:1,nervioso_periferico:1},dep:['s']},
 {n:'Músculos profundos',s:'Prof.',t:'Solo los músculos pegados al hueso y a las cápsulas: subescapular, rotadores de la cadera, interóseos y transversoespinosos.',on:{muscular:1,oseo:1,arterial:1,venoso:1,nervioso_periferico:1,articular:1},dep:['s','i']},
 {n:'Vasos y nervios',s:'V-N',t:'Sin músculos: el trayecto completo de arterias, venas y nervios periféricos sobre el esqueleto articulado.',on:{oseo:1,arterial:1,venoso:1,nervioso_periferico:1,articular:1},dep:[]},
 {n:'Ligamentos y cápsulas',s:'Lig.',t:'Cápsulas articulares, ligamentos, discos y bolsas sinoviales. El cartílago articular se ve azulado y brillante.',on:{oseo:1,articular:1,bolsas:1},dep:[]},
 {n:'Huesos',s:'Hueso',t:'Esqueleto: relieves óseos, superficies articulares y cartílago hialino.',on:{oseo:1},dep:[]}];
const DIS_F=[
 {n:'Piel',s:'Piel',t:'Superficie de la mujer del Visible Human Project: contorno, mamas y relieves.',on:{f_piel:1},dep:[]},
 {n:'Mama',s:'Mama',t:'Glándula mamaria: lóbulos, conductos galactóforos, pezón y areola, envueltos en tejido adiposo.',on:{f_mama:1,f_oseo:1,f_visceras:1,f_reproductor:1,f_vasos:1},dep:[]},
 {n:'Vísceras',s:'Vísc.',t:'Corazón, pulmones, hígado, intestino, riñones y vasos en su posición real.',on:{f_visceras:1,f_reproductor:1,f_vasos:1,f_oseo:1},dep:[]},
 {n:'Pelvis femenina',s:'Pelvis',t:'Útero, ovarios, trompas, vagina y vejiga dentro de la pelvis ósea femenina.',on:{f_reproductor:1,f_oseo:1,f_vasos:1,f_visceras:1},flt:{f_visceras:/bladder|ureter|kidney|renal|ureteral/i},dep:[]},
 {n:'Esqueleto y sistema nervioso',s:'Hueso',t:'Pelvis, columna, rodillas, médula espinal y encéfalo.',on:{f_oseo:1,f_articular:1,f_nervioso:1},dep:[]}];
const DISL=()=>BODY==='vh'?DIS_F:DIS;
let disStage=-1;const FADE={};let fading=[];
function fadeMat(k){if(!FADE[k]){FADE[k]=baseMat(k,'e');FADE[k].transparent=true;FADE[k].depthWrite=false;}return FADE[k];}
function visNow(m){return m.visible&&m.parent&&m.parent.visible;}
function setDissection(i){if(typeof AM!=='undefined'&&AM.on)amStop();const D=DISL();i=Math.max(0,Math.min(D.length-1,i));const st=D[i];
  const before=meshes.filter(visNow);
  const onK=new Set(Object.keys(st.on).map(SEXKEY).filter(Boolean));if(BODY==='f'&&i<=1)onK.add('mama');
  for(const k in SYS){if(k==='importado'||!sexOk(k))continue;const want=onK.has(k);SYS[k].on=want;SYS[k].rx=false;
    SYS[k].op=want?(k==='fascia'?.92:1):SYS[k].op;if(want&&SYS[k].state!=='loaded')loadSys(k);}
  DEPTH_OFF.clear();st.dep.forEach(d=>DEPTH_OFF.add(d));store.set('depthOff',[...DEPTH_OFF]);
  isoSet=null;patchFocus=null;DIS_FLT=st.flt||null;DIS_EXC=null;applySystems();renderSysList();
  // crossfade: lo que desaparece se desvanece en lugar de cortarse
  const gone=before.filter(m=>!visNow(m));
  for(const f of fading){f.m.material=f.mat;}fading=[];
  const grpOn=new Set();
  for(const m of gone){const g=m.parent;if(!g.visible){grpOn.add(g);}fading.push({m,mat:m.material});m.material=fadeMat(m.userData.sys);m.visible=true;}
  for(const g of grpOn){g.visible=true;for(const c of g.children)if(!gone.includes(c))c.visible=false;}
  fadeT=0;disStage=i;renderDis();store.set('dis',i);}
let fadeT=1;
function fadeTick(dt){if(!fading.length)return;fadeT=Math.min(1,fadeT+dt/0.6);const op=1-fadeT*fadeT*(3-2*fadeT);
  for(const k in FADE)FADE[k].opacity=op;
  if(fadeT>=1){for(const f of fading)f.m.material=f.mat;fading=[];applySystems();}}
function renderDis(){const el=$('#disSteps');if(!el)return;const DIS=DISL();$('#disR').max=DIS.length-1;el.style.gridTemplateColumns=`repeat(${DIS.length},1fr)`;
  el.innerHTML=DIS.map((d,i)=>`<button data-i="${i}" data-s="${d.s}" aria-current="${i===disStage}" title="${d.n}">${d.n}</button>`).join('');
  el.querySelectorAll('button').forEach(b=>b.onclick=()=>setDissection(+b.dataset.i));
  const d=DIS[Math.max(0,disStage)];$('#disR').value=Math.max(0,disStage);$('#disName').textContent=disStage<0?'Elige una capa para empezar':d.n;$('#disTxt').textContent=disStage<0?'El modelo muestra ahora las capas que tengas activas abajo.':d.t;
  $('#disPrev').disabled=disStage<=0;$('#disNext').disabled=disStage>=DIS.length-1;}
$('#disR').oninput=e=>setDissection(+e.target.value);
$('#disPrev').onclick=()=>setDissection(disStage-1);$('#disNext').onclick=()=>setDissection(disStage<0?0:disStage+1);

