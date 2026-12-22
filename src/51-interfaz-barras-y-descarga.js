/* ───────── Interfaz limpia: barra rápida de capas, herramientas, conteos, etiquetas ───────── */
const QIC={skin:'🧍',mus:'💪',bone:'🦴',nerv:'⚡',vas:'🩸',org:'🫁'};
const QGRP=[['skin',['Piel','Skin','Pele'],'#d29f82',/^(piel|piel_f|f_piel)$/,/^(piel|piel_f|f_piel)$/],
 ['mus',['Músculos','Muscles','Músculos'],'#c2453a',/^(muscular|f_muscular)$/,/^(muscular|f_muscular|fascia|bolsas|insercion)$/],
 ['bone',['Huesos','Bones','Ossos'],'#ece2cb',/^(oseo|f_oseo)$/,/^(oseo|f_oseo|articular|f_articular)$/],
 ['nerv',['Nervios','Nerves','Nervos'],'#e3c23f',/^(nervioso_central|nervioso_periferico|f_nervioso)$/,/^(nervioso_central|nervioso_periferico|f_nervioso)$/],
 ['vas',['Vasos','Vessels','Vasos'],'#d1453a',/^(arterial|venoso|f_vasos)$/,/^(arterial|venoso|linfatico|f_vasos)$/],
 ['org',['Órganos','Organs','Órgãos'],'#c98b67',/^(respiratorio|digestivo|urinario|reproductor|reproductor_f|endocrino|f_visceras|f_reproductor)$/,/^(respiratorio|digestivo|urinario|reproductor|reproductor_f|endocrino|f_visceras|f_reproductor|mama|f_mama|f_ojos)$/]];
function qKeys(re){return Object.keys(SYS).filter(k=>re.test(k)&&sexOk(k));}
function renderQbar(){let el=$('#qbar');if(!el){el=document.createElement('div');el.id='qbar';el.className='qbar';el.setAttribute('role','toolbar');stage.appendChild(el);}
  el.innerHTML=QGRP.map(([id,n,c,main,all])=>{const on=qKeys(all).some(k=>SYS[k].on);return qKeys(main).length?`<button data-q="${id}" aria-pressed="${on}" style="--c:${c}" title="${esc(TL(n[0],n[1],n[2]))}" aria-label="${esc(TL(n[0],n[1],n[2]))}"><i>${QIC[id]}</i><span>${esc(TL(n[0],n[1],n[2]))}</span></button>`:'';}).join('');
  el.querySelectorAll('[data-q]').forEach(b=>b.onclick=()=>{const g=QGRP.find(x=>x[0]===b.dataset.q);const on=qKeys(g[4]).some(k=>SYS[k].on);
    if(on){for(const k of qKeys(g[4]))SYS[k].on=false;applySystems();renderSysList();}else{for(const k of qKeys(g[3]))setOn(k,true);}});}
const _renderSysList=renderSysList;
renderSysList=function(){_renderSysList();if(typeof lblTogRender==='function')lblTogRender();try{mqRender();}catch(_){}try{renderWelcomeExtra();}catch(_){}const el=$('#sysList');if(!el)return;const adv=store.get('sysAdv',false);el.classList.toggle('adv',!!adv);
  const t=document.createElement('div');t.className='sysadv';t.innerHTML=`<button>${adv?TL('Ocultar opacidad y rayos X','Hide opacity and X-ray','Ocultar opacidade e raios X'):TL('Opacidad y rayos X por capa','Opacity and X-ray per layer','Opacidade e raios X por camada')}</button>`;t.querySelector('button').onclick=()=>{store.set('sysAdv',!adv);renderSysList();};el.prepend(t);
  const rows=el.querySelectorAll('.sys');let i=0;for(const k in SYS){const s=SYS[k];if(k==='importado'&&s.state!=='loaded')continue;if(!sexOk(k))continue;const row=rows[i++];if(!row||s.state!=='loaded')continue;const sm=row.querySelector('.nm small');if(!sm)continue;
    if(k==='oseo')sm.innerHTML=TL('<b>206 huesos</b> · más dientes y cartílagos','<b>206 bones</b> · plus teeth and cartilage','<b>206 ossos</b> · mais dentes e cartilagens');
    else if(k==='muscular')sm.innerHTML=TL('<b>más de 400 músculos en 3D</b> · de los 600–650 del cuerpo · '+s.count+' piezas','<b>over 400 muscles in 3D</b> · of the body’s 600–650 · '+s.count+' pieces','<b>mais de 400 músculos em 3D</b> · dos 600–650 do corpo · '+s.count+' peças');}
  if(typeof renderQbar==='function')renderQbar();};
$('#toolsTog').onclick=()=>{const t=$('.tools');const min=t.classList.toggle('min');$('#toolsTog').setAttribute('aria-expanded',!min);};
$('#phyOpts').onclick=()=>{const c=$('.phycard');if(c)c.classList.toggle('optopen');};
/* Etiquetas con líneas guía: las de los recorridos y las referencias se ordenan en dos columnas a los lados del modelo */
let LBL_ON=store.get('lblOn',true);
const leadSvg=document.createElementNS('http://www.w3.org/2000/svg','svg');leadSvg.setAttribute('class','leads');labelsEl.prepend(leadSvg);
const lblTog=document.createElement('button');lblTog.id='lblTog';lblTog.className='lbltog';lblTog.hidden=true;stage.appendChild(lblTog);
function lblTogRender(){lblTog.setAttribute('aria-pressed',LBL_ON);lblTog.innerHTML=`<i>🏷️</i><span>${LBL_ON?TL('Ocultar nombres','Hide names','Ocultar nomes'):TL('Mostrar nombres','Show names','Mostrar nomes')}</span>`;lblTog.title=TL('Muestra u oculta los nombres. Toca un nombre para quitar solo ese.','Show or hide the names. Tap a name to remove just that one.','Mostra ou oculta os nomes. Toque um nome para tirar só esse.');}
lblTog.onclick=()=>{LBL_ON=!LBL_ON;store.set('lblOn',LBL_ON);if(LBL_ON)for(const L of labels)L.off=false;lblTogRender();};lblTogRender();
labelsEl.addEventListener('click',e=>{const el=e.target.closest('.lbl');if(!el)return;const L=labels.find(x=>x.el===el);if(L&&L.co){L.off=true;e.stopPropagation();}});
function lblRect(el,r){if(!el||el.hidden)return null;const b=el.getBoundingClientRect();if(!b.width||!b.height)return null;return {x0:b.left-r.left,x1:b.right-r.left,y0:b.top-r.top,y1:b.bottom-r.top};}
function coLayout(list,placed){const r=cvRect(performance.now()),W=r.width,H=r.height;let svg='';
  if(!list.length){leadSvg.innerHTML='';return;}
  const obs=[lblRect($('#phyInset'),r),lblRect(lblTog,r),...[...document.querySelectorAll('.tools > *')].map(e=>lblRect(e,r))].filter(o=>o&&o.x1>0&&o.x0<W);
  const card=lblRect(document.querySelector('.phy .phycard'),r);const top=6,bot=Math.min(H,card?card.y0:H)-6;
  let lE=6,rE=W-6;for(const o of obs)if(o.y1-o.y0>0.4*H){if(o.x0>W/2)rE=Math.min(rE,o.x0-6);else lE=Math.max(lE,o.x1+6);}
  for(const L of list){const el=L.el;if(L._t!==el.textContent||!L.w){L._t=el.textContent;el.style.transform='none';L.w=el.offsetWidth;L.h=el.offsetHeight;}}
  let mn=1e9,mx=-1e9;for(const L of list){mn=Math.min(mn,L.ax);mx=Math.max(mx,L.ax);}const mid=list.length>1?(mn+mx)/2:W/2;
  const sides=[list.filter(L=>L.ax<mid),list.filter(L=>L.ax>=mid)];
  /* reparte si un lado queda muy cargado */
  while(Math.abs(sides[0].length-sides[1].length)>2){const a=sides[0].length>sides[1].length?0:1;sides[a].sort((p,q)=>p.ax-q.ax);const L=a?sides[1].shift():sides[0].pop();sides[1-a].push(L);}
  const wL=Math.max(0,...sides[0].map(L=>L.w)),wR=Math.max(0,...sides[1].map(L=>L.w));
  const xL=Math.max(lE+wL,Math.min(mn-22,W/2-8)),xR=Math.min(rE-wR,Math.max(mx+22,W/2+8));
  sides.forEach((S,k)=>{if(!S.length)return;const x0=k?xR:xL-wL,x1=k?xR+wR:xL;
    const forb=obs.filter(o=>o.x0<x1&&o.x1>x0).map(o=>[o.y0-3,o.y1+3]).sort((a,b)=>a[0]-b[0]);
    S.sort((p,q)=>p.ay-q.ay);let prev=top;const ys=[];
    for(const L of S){let y=Math.max(L.ay,prev+L.h/2);for(const f of forb)if(y+L.h/2>f[0]&&y-L.h/2<f[1])y=f[1]+L.h/2;ys.push(y);prev=y+L.h/2+4;}
    for(let i=S.length-1,lim=bot;i>=0;i--){const L=S[i];if(ys[i]+L.h/2>lim)ys[i]=lim-L.h/2;let ok=true;for(const f of forb)if(ys[i]+L.h/2>f[0]&&ys[i]-L.h/2<f[1]){ys[i]=f[0]-L.h/2;}lim=ys[i]-L.h/2-4;}
    S.forEach((L,i)=>{const el=L.el,y=ys[i],h=L.h;if(y-h/2<top-1||y+h/2>bot+1){el.style.visibility='hidden';return;}
      el.style.visibility='';el.style.left=(k?xR:xL)+'px';el.style.top=y+'px';el.style.transform=k?'translate(0,-50%)':'translate(-100%,-50%)';
      placed.push({x0:x0,x1:x1,y0:y-h/2,y1:y+h/2});
      const ex=k?xR-2:xL+2,sx=k?ex-8:ex+8;const hc=L.el.classList.contains('hl')?' class="hl"':'';svg+=`<path${hc} d="M${ex.toFixed(1)} ${y.toFixed(1)}H${sx.toFixed(1)}L${L.ax.toFixed(1)} ${L.ay.toFixed(1)}"/><circle${hc} cx="${L.ax.toFixed(1)}" cy="${L.ay.toFixed(1)}" r="${hc?4.2:2.6}"/>`;});});
  leadSvg.innerHTML=svg;}
/* rectángulos del lienzo y de las barras, leídos como mucho cada 250 ms: leerlos en cada fotograma obligaba a recalcular la página en mitad de él */
let CLR=null,CLRt=-1e9;addEventListener('resize',()=>{CLR=null;});function railRects(){const n=performance.now();if(!CLR||n-CLRt>250){CLRt=n;CLR=[cv.getBoundingClientRect(),[...document.querySelectorAll('#qbar,.tools')].map(r=>r.getBoundingClientRect())];}return CLR;}
function cullLabels(){/* la etiqueta del eje no puede quedar debajo de la barra de capas de la izquierda (teléfono) */
  try{if(typeof axisLbl!=='undefined'&&axisLbl&&axisLbl.el&&!axisLbl.el.hidden){const [cr,rails]=railRects();for(const rr of rails){const el=axisLbl.el,x=parseFloat(el.style.left),y=parseFloat(el.style.top);
    if(rr.width&&rr.left<cr.left+120&&!isNaN(x)&&!isNaN(y)){const minX=rr.right-cr.left+6,top=rr.top-cr.top,bot=rr.bottom-cr.top;if(y>top-20&&y<bot&&x-el.offsetWidth/2<minX)el.style.left=(minX+el.offsetWidth/2)+'px';}}}}catch(_){}if(typeof guideTick==='function')try{guideTick();}catch(_){}const vis=[],co=[];let tag=null;for(const L of labels){if(!L.show)continue;if(L.group==='par'||L.group==='vis'||L.group==='cal')continue;/* B12.5: los de la visión se reparten solos (visLblOk) y su punto no se mueve *//* B11.8: los rótulos de los pares craneales se reparten solos (parLblOk) y su punto no se mueve */if(L.co)co.push(L);else if(L.group==='tag')tag=L;else vis.push(L);}
  lblTog.hidden=!labels.some(L=>L.co&&L.on&&(L.group==='lm'||PHY.on));if(typeof mqBtn!=='undefined'){const av=mqAvail();mqBtn.hidden=!av;if(MQ&&!av)mqStop();}
  const placed=[];coLayout(co,placed);const order=tag?[tag,...vis]:vis;for(const L of order){const el=L.el;if(L._t!==el.textContent){L._t=el.textContent;L.w=el.offsetWidth;L.h=el.offsetHeight;}if(!L.w){L.w=el.offsetWidth;L.h=el.offsetHeight;}
    const x=parseFloat(el.style.left),y=parseFloat(el.style.top);if(isNaN(x)||isNaN(y)){el.style.visibility='';continue;}const tg=L.group==='tag';const w=L.w,h=L.h;let ok=null;/* la etiqueta de la estructura tocada se da la vuelta si no cabe a la derecha */let fl=false;if(tg){const W=cv.clientWidth;fl=x+10+w>W-6&&x-10-w>6;el.classList.toggle('flip',fl);}
    for(const dy of tg?[0]:[0,-(h+3),h+3,-2*(h+3),2*(h+3)]){const R=tg?{x0:fl?x-10-w:x+10,x1:fl?x-10:x+10+w,y0:y+dy-h/2,y1:y+dy+h/2}:{x0:x-w/2-2,x1:x+w/2+2,y0:y+dy-h/2-1,y1:y+dy+h/2+1};if(!placed.some(Q=>R.x0<Q.x1&&R.x1>Q.x0&&R.y0<Q.y1&&R.y1>Q.y0)){ok=[R,dy];break;}}
    if(ok){placed.push(ok[0]);el.style.visibility='';if(ok[1])el.style.top=(y+ok[1])+'px';}else el.style.visibility='hidden';}}
/* ───── Encuadre según la pantalla: lo que se enfoca cabe entero en la zona libre del visor ───── */
var FIT_ID=0,FIT_USER=false;
function fitUsable(){const r=stage.getBoundingClientRect(),W=r.width,H=r.height,ph=isPhone();let x0=6,x1=W-6,y0=6,y1=H-6;
  const vis=el=>el&&!el.hidden&&el.offsetParent!==null&&getComputedStyle(el).display!=='none'&&getComputedStyle(el).visibility!=='hidden';
  const q=$('#qbar');if(vis(q)){const b=q.getBoundingClientRect();if(b.width&&b.height>0.25*H)x0=Math.max(x0,b.right-r.left+4);
    else if(b.height&&b.top-r.top<H*0.2)y0=Math.max(y0,b.bottom-r.top+8);/* v158: la fila de capas de arriba también tapa */}
  const ab=$('#actbar');if(vis(ab)){const b=ab.getBoundingClientRect();if(b.height&&b.top-r.top>H*0.4)y1=Math.min(y1,b.top-r.top-8);/* v158: y la tarjeta de la estructura de abajo */}
  const t=document.querySelector('.tools');if(vis(t)){const b=t.getBoundingClientRect();if(b.height>0.4*H)x1=Math.min(x1,b.left-r.left-4);}
  const c=document.querySelector('.phy .phycard');if(PHY.on&&vis(c)){const b=c.getBoundingClientRect();if(b.top-r.top>H*0.3)y1=Math.min(y1,b.top-r.top-6);}
  if(ph){const sh=parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--sheet'))||SHEET.peek;y1=Math.min(y1,innerHeight-sh-r.top-6);}
  const at=$('#amTr');if(at){const bt=at.querySelector('.top').getBoundingClientRect(),bb=at.querySelector('.bot').getBoundingClientRect();y0=Math.max(y0,bt.bottom-r.top);y1=Math.min(y1,bb.top-r.top);}const ins=$('#phyInset');if(PHY.on&&vis(ins)){const b=ins.getBoundingClientRect();if(b.width>0.5*W&&b.bottom-r.top<H*0.45)y0=Math.max(y0,b.bottom-r.top+4);}
  return {W,H,x0,x1,y0,y1};}
function fitNow(c,hx,hy,o){o=o||{};const U=fitUsable();const sh=isPhone()?parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--sheet'))||SHEET.peek:0;const off=sh>0?Math.min(U.H*0.36,sh/2):0;
  const f=(U.H/2)/Math.tan(camera.fov*Math.PI/360),uw=Math.max(90,U.x1-U.x0),uh=Math.max(90,U.y1-U.y0);
  const kf=o.kf||(isPhone()?0.32:0.34),d=Math.min(12,Math.max(o.dmin||0.25,hx*f/(kf*uw),hy*f/(kf*uh)));/* v173: o.kf y o.dmin, del taller de piezas (más lleno y más cerca) *//* v158: la estructura ocupa ~2/3 del espacio libre (antes casi todo) y nunca más cerca de 25 cm */
  const px=(U.x0+U.x1)/2-U.W/2,py=(U.y0+U.y1)/2-(U.H/2-off);const th=orb.T.th,phi=orb.T.ph;
  const fw=new V3(-Math.sin(phi)*Math.sin(th),-Math.cos(phi),-Math.sin(phi)*Math.cos(th)),right=new V3().crossVectors(fw,new V3(0,1,0)).normalize(),up=new V3().crossVectors(right,fw);
  const k=d/f;orb.T.tgt.copy(c).addScaledVector(right,-px*k).addScaledVector(up,py*k);orb.T.r=d;}
var LAST_FIT=null;function refitSheet(){if(LAST_FIT&&!FIT_USER&&isPhone()){const L=LAST_FIT,id=++FIT_ID;setTimeout(()=>{if(id===FIT_ID&&!FIT_USER)fitNow(L[0],L[1],L[2],L[4]);},320);}}
function fitSoon(c,hx,hy,rough,o){const id=++FIT_ID;FIT_USER=false;LAST_FIT=[c.clone(),hx,hy,undefined,o];orb.T.tgt.copy(c);if(rough)orb.T.r=rough;try{fitNow(c,hx,hy,o);}catch(e){}
  requestAnimationFrame(()=>requestAnimationFrame(()=>{if(id===FIT_ID)fitNow(c,hx,hy,o);}));
  setTimeout(()=>{if(id===FIT_ID&&!FIT_USER)fitNow(c,hx,hy,o);},450);}
function fitMeshes(ms){const b=new THREE.Box3();for(const m of ms){m.updateMatrixWorld(true);b.expandByObject(m);}if(b.isEmpty())return;const s=b.getSize(new V3());fitSoon(b.getCenter(new V3()),Math.max(s.x,s.z)/2*1.05,s.y/2*1.05);}

/* ───── Nombres al pasar: ratón encima, o mantener pulsado y deslizar el dedo ───── */
var EXPL=store.get('expl',false),scrub=false,LPT=0,HVT=0,hovLast=0,hovM=null;
const hovTip=document.createElement('div');hovTip.className='hovtip';hovTip.hidden=true;stage.appendChild(hovTip);
function hitAt(cx,cy){const r=cv.getBoundingClientRect();if(clipArr.length){const hc=capHit(new THREE.Vector2(((cx-r.left)/r.width)*2-1,-((cy-r.top)/r.height)*2+1));if(hc)return hc;}ray.setFromCamera(new THREE.Vector2(((cx-r.left)/r.width)*2-1,-((cy-r.top)/r.height)*2+1),camera);
  const h=ray.intersectObjects(meshes.filter(m=>visibleDeep(m)&&m.material.opacity>0.04),false).filter(h=>clipArr.every(pl=>pl.distanceToPoint(h.point)>=-0.0005));return h[0]||null;}
function hovSet(m){if(hovM===m)return;if(hovM){hovM.userData.hint=hovM.userData._ph;refreshState(hovM);}hovM=m;if(m&&!PHY.on){m.userData._ph=m.userData.hint;m.userData.hint=true;refreshState(m);}else hovM=PHY.on?null:m;}
function hovHide(){hovTip.hidden=true;hovSet(null);}
function hovShow(cx,cy,touch){if(quiz.on||exam.on){hovHide();return;}const now=performance.now();if(now-hovLast<70)return;hovLast=now;const q=typeof AM!=='undefined'&&AM.on&&AM.sec==='pz'?pinDotAt(cx,cy):null,h=q?{object:q.m}:hitAt(cx,cy),r=stage.getBoundingClientRect();/* v173 (AUDITORIA11): sobre un anillo (punto sin caja) sale el nombre de su pieza */
  if(!h){hovTip.hidden=true;hovSet(null);return;}hovSet(h.object);hovTip.textContent=label(h.object.userData.c);hovTip.hidden=false;
  const x=Math.min(r.width-8,Math.max(8,cx-r.left));hovTip.style.left=x+'px';hovTip.style.top=Math.max(14,cy-r.top-(touch?64:20))+'px';}
cv.addEventListener('pointermove',e=>{if(e.pointerType!=='mouse')return;if(ptrs.size){hovHide();return;}hovShow(e.clientX,e.clientY,false);});
cv.addEventListener('pointerleave',e=>{if(e.pointerType==='mouse')hovHide();});
function hovDown(e){if(e.pointerType==='mouse')return;clearTimeout(LPT);if(ptrs.size>1){scrub=false;hovHide();return;}
  LPT=setTimeout(()=>{if(downInfo&&downInfo.moved<9&&ptrs.size===1){scrub=true;hovLast=0;const p=[...ptrs.values()][0];hovShow(p.x,p.y,true);try{navigator.vibrate&&navigator.vibrate(12);}catch(_){}}},380);}
function hovMove(e){if(e.pointerType==='mouse'||ptrs.size!==1)return false;if(!scrub&&!(EXPL&&downInfo&&downInfo.moved>4))return false;
  scrub=true;clearTimeout(LPT);if(downInfo)downInfo.moved=99;hovShow(e.clientX,e.clientY,true);return true;}
function hovUp(e){clearTimeout(LPT);if(!scrub)return false;scrub=false;ptrs.delete(e.pointerId);if(ptrs.size<2)lastPinch=null;downInfo=null;clearTimeout(HVT);HVT=setTimeout(hovHide,1800);return true;}

/* ───── Ver solo un órgano o sistema ───── */
var SOLO=null,SOLO_SAVE=null;
const solN=m=>m.userData.c.en;
const SOLO_DEF=[
 ['heart','❤️',['Corazón','Heart','Coração'],/^(arterial|venoso|f_vasos)$/,m=>{const n=solN(m);return HRX.atr.test(n)||HRX.ven.test(n)||HRX.av.test(n)||HRX.sl.test(n)||GVRX.test(n);}],
 ['lungs','🫁',['Pulmones','Lungs','Pulmões'],/^(respiratorio|f_visceras)$/,m=>{const n=solN(m);return BRX.lung.test(n)||BRX.br.test(n)||/^Trachea$/.test(n);}],
 ['brain','🧠',['Encéfalo','Brain','Encéfalo'],/^(nervioso_central|f_nervioso)$/,m=>{m.geometry.computeBoundingSphere();return m.geometry.boundingSphere.center.y>1.47;}],
 ['dig','🍽️',['Aparato digestivo','Digestive system','Sistema digestório'],/^(digestivo|f_visceras)$/,null],
 ['uri','💧',['Riñones y vías urinarias','Kidneys and urinary tract','Rins e vias urinárias'],/^(urinario|f_visceras)$/,null],
 ['circ','🩸',['Sistema circulatorio','Circulatory system','Sistema circulatório'],/^(arterial|venoso|f_vasos)$/,null],
 ['nerv','⚡',['Sistema nervioso','Nervous system','Sistema nervoso'],/^(nervioso_central|nervioso_periferico|f_nervioso)$/,null],
 ['skel','🦴',['Esqueleto y articulaciones','Skeleton and joints','Esqueleto e articulações'],/^(oseo|f_oseo|articular|f_articular)$/,null],
 ['mus','💪',['Músculos','Muscles','Músculos'],/^(muscular|f_muscular)$/,null]];
const MICRO_MENU=[['🫧',['Alvéolos','Alveoli','Alvéolos'],'lungs',4],['🔬',['Nefrona','Nephron','Néfron'],'micro',0],['🔬',['Sarcómero (contracción)','Sarcomere (contraction)','Sarcômero (contração)'],'micro',1],['🔬',['Hueso por dentro','Inside the bone','Osso por dentro'],'micro',2],['🔬',['Capas de la piel','Layers of the skin','Camadas da pele'],'micro',3]];
function soloShow(id){const d=SOLO_DEF.find(x=>x[0]===id);if(!d)return;
  if(!SOLO_SAVE){SOLO_SAVE={};for(const k in SYS)SOLO_SAVE[k]={on:SYS[k].on,op:SYS[k].op};}
  SOLO=id;select(null);const keys=qKeys(d[3]);
  for(const k in SYS){SYS[k].on=keys.includes(k);if(SYS[k].on){SYS[k].op=1;if(SYS[k].state!=='loaded')loadSys(k);}}
  isoOnly=false;isoSet=null;hiddenIds.clear();applySystems();renderSysList();soloRender();
  let tries=0,lastN=-1;const go=()=>{if(SOLO!==id)return;const ready=keys.every(k=>SYS[k].state==='loaded');
    let ms=meshes.filter(m=>keys.includes(m.userData.sys)||keys.includes(BS(m.userData.sys)));if(d[4])ms=ms.filter(d[4]);
    if(d[4]&&ms.length){isoOnly=true;isoSet=new Set(ms.map(m=>m.userData.c.id));applySystems();}
    if(ms.length&&ms.length!==lastN){lastN=ms.length;fitMeshes(ms);}
    if((!ready||!ms.length)&&tries++<60)setTimeout(go,500);};go();}
function soloExit(){if(!SOLO&&!SOLO_SAVE)return;SOLO=null;isoOnly=false;isoSet=null;hiddenIds.clear();
  if(SOLO_SAVE){for(const k in SOLO_SAVE)if(SYS[k]){SYS[k].on=SOLO_SAVE[k].on;SYS[k].op=SOLO_SAVE[k].op;}SOLO_SAVE=null;}
  applySystems();renderSysList();soloRender();setView('reset');}
const soloChip=document.createElement('div');soloChip.id='soloChip';soloChip.className='solochip';soloChip.hidden=true;stage.appendChild(soloChip);
const soloPop=document.createElement('div');soloPop.id='soloPop';soloPop.className='solopop';soloPop.hidden=true;stage.appendChild(soloPop);
function soloRender(){const d=SOLO_DEF.find(x=>x[0]===SOLO);soloChip.hidden=!d;
  if(d){soloChip.innerHTML=`<span>${d[1]} ${esc(TL(...d[2]))}</span><button>✕ ${TL('Ver todo','Show all','Ver tudo')}</button>`;soloChip.querySelector('button').onclick=soloExit;}
  soloPop.innerHTML=`<p>${TL('Ver solo…','Show only…','Ver só…')}</p>`+SOLO_DEF.map(x=>`<button data-solo="${x[0]}" aria-pressed="${SOLO===x[0]}"><i>${x[1]}</i>${esc(TL(...x[2]))}</button>`).join('');
  soloPop.innerHTML+=`<p>${TL('Al microscopio','Under the microscope','Ao microscópio')}</p>`+MICRO_MENU.map((x,i)=>`<button data-micro="${i}"><i>${x[0]}</i>${esc(TL(...x[1]))}</button>`).join('');
  soloPop.querySelectorAll('[data-micro]').forEach(b=>b.onclick=()=>{soloPop.hidden=true;if(SOLO||SOLO_SAVE)soloExit();const x=MICRO_MENU[+b.dataset.micro];if(isPhone())setSheet('peek');phyStart(x[2],x[3]);});
  soloPop.querySelectorAll('[data-solo]').forEach(b=>b.onclick=()=>{soloPop.hidden=true;soloShow(b.dataset.solo);});
  const sb=document.querySelector('#qbar [data-x="solo"]');if(sb)sb.setAttribute('aria-pressed',!!SOLO);}
document.addEventListener('pointerdown',e=>{if(!soloPop.hidden&&!e.target.closest('#soloPop,[data-x="solo"]'))soloPop.hidden=true;});

/* ───── Iconos de trazo (formas basadas en Lucide, licencia ISC): iguales en todos los sistemas, toman el color de la capa ───── */
const ICO={
 skin:'<circle cx="12" cy="4.6" r="2.4"/><path d="M12 7.6v7.2M7.5 10.2l4.5-1.4 4.5 1.4M9.4 21.4l2.6-6.6 2.6 6.6"/>',
 mus:'<path d="M2.8 12c3.8-6.2 14.6-6.2 18.4 0-3.8 6.2-14.6 6.2-18.4 0z"/><path d="M6.5 12h11M8 9.6c2.8 1 5.2 1 8 0M8 14.4c2.8-1 5.2-1 8 0"/>',
 bone:'<path d="M17 10c.7-.7 1.69 0 2.5 0a2.5 2.5 0 1 0 0-5 .5.5 0 0 1-.5-.5 2.5 2.5 0 1 0-5 0c0 .81.7 1.8 0 2.5l-7 7c-.7.7-1.69 0-2.5 0a2.5 2.5 0 0 0 0 5c.28 0 .5.22.5.5a2.5 2.5 0 1 0 5 0c0-.81-.7-1.8 0-2.5Z"/>',
 nerv:'<path d="M12 3v5M12 8l-5 4M12 8l5 4M7 12l-2.5 5M7 12l2 6M17 12l-2 6M17 12l2.5 5"/><circle cx="12" cy="3" r="1.2"/>',
 vas:'<path d="M12 21.5a6.5 6.5 0 0 0 6.5-6.5c0-1.9-.9-3.6-2.8-5.1S12.5 6.2 12 3.5c-.5 2.7-1.9 4.8-3.7 6.4C6.4 11.4 5.5 13.1 5.5 15a6.5 6.5 0 0 0 6.5 6.5z"/>',
 org:'<path d="M12 3.5V11M12 11l-2.6 2M12 11l2.6 2"/><path d="M8.6 6.5C6.2 6.5 4 10.6 4 15.7c0 2.4 1 4.3 3 4.3s2.6-1.6 2.6-3.2V9.4c0-1.6-.4-2.9-1-2.9zM15.4 6.5c2.4 0 4.6 4.1 4.6 9.2 0 2.4-1 4.3-3 4.3s-2.6-1.6-2.6-3.2V9.4c0-1.6.4-2.9 1-2.9z"/>',
 views:'<path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z"/><path d="m3.3 7 8.7 5 8.7-5M12 22V12"/>',
 all:'<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/>',
 solo:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.3"/>',
 xray:'<path d="M3 7V5a2 2 0 0 1 2-2h2M17 3h2a2 2 0 0 1 2 2v2M21 17v2a2 2 0 0 1-2 2h-2M7 21H5a2 2 0 0 1-2-2v-2"/><path d="M12 6.5v11M8 9h8M8.5 12h7M9 15h6"/>',
 atlas:'<path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9z"/><path d="M19 15.5l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8z"/>',
 expl:'<path d="M12.6 21.5H11c-2.3 0-3.7-.7-4.9-1.9l-3-3a1.6 1.6 0 0 1 2.3-2.3L7 15.8V5a1.6 1.6 0 0 1 3.2 0v5.5V9a1.6 1.6 0 0 1 3.2 0v1.5a1.6 1.6 0 0 1 3.2 0v1a1.6 1.6 0 0 1 3.2 0v3.3a6.7 6.7 0 0 1-6.7 6.7z"/>',
 phy:'<path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/><path d="M3.2 12h6.3l.5-1 2 4.5 2-7 1.5 3.5h5.3"/>',
 help:'<circle cx="12" cy="12" r="9.5"/><path d="M9.1 9a3 3 0 0 1 5.8 1c0 2-3 3-3 3M12 17h.01"/>',
 link:'<path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/>',
 full:'<path d="M8 3H5a2 2 0 0 0-2 2v3M21 8V5a2 2 0 0 0-2-2h-3M16 21h3a2 2 0 0 0 2-2v-3M3 16v3a2 2 0 0 0 2 2h3"/>'};
const svgI=k=>`<svg class="ico" viewBox="0 0 24 24" aria-hidden="true">${ICO[k]}</svg>`;
for(const k of ['skin','mus','bone','nerv','vas','org'])QIC[k]=svgI(k);
/* ───── Barra lateral izquierda: capas, ver solo, nombres al deslizar y vista completa ───── */
const _renderQbar0=renderQbar;
renderQbar=function(){_renderQbar0();const el=$('#qbar');if(!el)return;
  el.querySelectorAll('[data-q]').forEach(b=>{const s=b.querySelector('span');if(s)s.textContent=s.textContent.split(' ')[0];});
  const xb=(id,ic,t,on)=>`<button data-x="${id}" aria-pressed="${on}" title="${esc(t[1])}" aria-label="${esc(t[1])}"><i>${ic}</i><span>${esc(t[0])}</span></button>`;
  el.insertAdjacentHTML('beforeend','<hr>'+xb('solo',svgI('solo'),[TL('Solo','Only','Só'),TL('Ver solo un órgano o sistema','Show only one organ or system','Ver só um órgão ou sistema')],!!SOLO)
    +xb('expl',svgI('expl'),[TL('Nombres','Names','Nomes'),TL('Deslizar un dedo muestra el nombre de cada estructura (gira con dos dedos)','Slide one finger to see the name of each structure (rotate with two fingers)','Deslize um dedo para ver o nome de cada estrutura (gire com dois dedos)')],EXPL)
    +xb('all',svgI('all'),[TL('Todo','All','Tudo'),TL('Ver el cuerpo entero','Show the whole body','Ver o corpo inteiro')],false));
  el.querySelector('[data-x="solo"]').onclick=e=>{const b=e.currentTarget.getBoundingClientRect(),r=stage.getBoundingClientRect();soloRender();soloPop.style.left=(b.right-r.left+8)+'px';soloPop.style.top='8px';soloPop.hidden=!soloPop.hidden;};
  el.querySelector('[data-x="expl"]').onclick=()=>{EXPL=!EXPL;store.set('expl',EXPL);renderQbar();const h=$('#hintTxt');if(h&&EXPL){h.textContent=TL('Desliza un dedo sobre el modelo para ver los nombres · gira con dos dedos','Slide one finger over the model to see the names · rotate with two fingers','Deslize um dedo sobre o modelo para ver os nomes · gire com dois dedos');h.hidden=false;setTimeout(()=>{h.hidden=true;},4000);}};
  el.querySelector('[data-x="all"]').onclick=()=>{if(SOLO||SOLO_SAVE)soloExit();else setView('reset');};};

/* ───── Descarga en segundo plano: tras la carga visible baja todas las capas (hombre y mujer), la alta resolución y los textos a la caché local, de uno en uno y cediendo el paso a lo que pida el usuario ───── */
<<<<<<< HEAD
const BG_FILES=[["data/vias.glb",298932],["data/neuro_k.glb",49968],["data/retina.glb",32568],["data/retina.json",2966],["data/calloso.glb",477700],["data/calloso.json",282845],["data/vias.json",73288],["data/medula.glb",82424],["data/willis.glb",2396],["data/medula.json",14027],["data/info.json",1114966],["data/bio.json",1145009],["data/rc.json",419302],["data/nuevos.json",2011096],["data/glossary.json",1447342],["m2/oseo.txt",2136288],["m2/muscular.txt",4060632],["m2/piel.txt",437568],["m2/arterial.txt",1442972],["m2/venoso.txt",693848],["m2/nervioso_periferico.txt",767264],["m2/nervioso_central.txt",2885656],["m2/digestivo.txt",191900],["m2/respiratorio.txt",148440],["m2/articular.txt",1160336],["m2/insercion.txt",1029372],["m2/fascia.txt",273580],["m2/urinario.txt",84892],["m2/endocrino.txt",33480],["m2/linfatico.txt",357448],["m2/reproductor.txt",34784],["m2/bolsas.txt",176336],["m2/mama.txt",988728],["m2/oseo__f.txt",353292],["m2/muscular__f.txt",1657320],["m2/arterial__f.txt",237168],["m2/venoso__f.txt",224040],["m2/nervioso_periferico__f.txt",168872],["m2/nervioso_central__f.txt",27728],["m2/digestivo__f.txt",113132],["m2/articular__f.txt",208800],["m2/insercion__f.txt",157836],["m2/fascia__f.txt",172748],["m2/urinario__f.txt",232492],["m2/linfatico__f.txt",116460],["m2/bolsas__f.txt",42240],["m2/f_articular.txt",59004],["m2/f_mama.txt",664588],["m2/f_muscular.txt",83228],["m2/f_nervioso.txt",1229276],["m2/f_ojos.txt",274360],["m2/f_oseo.txt",811416],["m2/f_piel.txt",242064],["m2/f_reproductor.txt",329712],["m2/f_vasos.txt",591280],["m2/f_visceras.txt",1251768],["m2/piel_f.txt",1043280],["m2/reproductor_f.txt",375248],["hr/tronco_loc.txt",4691552],["hr/tronco_nv.txt",2915264],["hr/superior_loc.txt",4400060],["hr/superior_nv.txt",1232632],["hr/inferior_loc.txt",4123672],["hr/inferior_nv.txt",1148316],["hr/cabeza_loc.txt",3669272],["hr/cabeza_nv.txt",4728812],["trailers/cerebro.js",13366],["trailers/cerebro_comun.js",3337],["trailers/columna.js",14170],["trailers/corazon.js",15809],["trailers/cuerpo.js",21502],["trailers/digestion.js",34109],["trailers/galeria.js",4002],["trailers/hombro.js",8116],["trailers/index.html",2481],["trailers/lista.js",6508],["trailers/mano.js",8415],["trailers/micro3d.js",9453],["trailers/micro_calloso.js",3878],["trailers/micro_cerebelo.js",9355],["trailers/micro_cerebro.js",374],["trailers/micro_columna.js",355],["trailers/micro_corazon.js",356],["trailers/micro_cuerpo.js",413],["trailers/micro_digestion.js",386],["trailers/micro_hombro.js",376],["trailers/micro_mano.js",337],["trailers/micro_musculo.js",399],["trailers/micro_oido.js",400],["trailers/micro_ojo.js",416],["trailers/micro_pulmones.js",362],["trailers/micro_rinones.js",362],["trailers/micro_rodilla.js",348],["trailers/micro_sinapsis.js",423],["trailers/mini/cerebro.jpg",87845],["trailers/mini/columna.jpg",67618],["trailers/mini/corazon.jpg",70064],["trailers/mini/cuerpo.jpg",102022],["trailers/mini/digestion.jpg",85194],["trailers/mini/hombro.jpg",97438],["trailers/mini/mano.jpg",46223],["trailers/mini/micro_calloso.jpg",121630],["trailers/mini/micro_cerebelo.jpg",79237],["trailers/mini/micro_cerebro.jpg",111016],["trailers/mini/micro_columna.jpg",62770],["trailers/mini/micro_corazon.jpg",82827],["trailers/mini/micro_cuerpo.jpg",149630],["trailers/mini/micro_digestion.jpg",154290],["trailers/mini/micro_hombro.jpg",78084],["trailers/mini/micro_mano.jpg",59848],["trailers/mini/micro_musculo.jpg",187000],["trailers/mini/micro_oido.jpg",79623],["trailers/mini/micro_ojo.jpg",139365],["trailers/mini/micro_pulmones.jpg",185031],["trailers/mini/micro_rinones.jpg",173552],["trailers/mini/micro_rodilla.jpg",56262],["trailers/mini/micro_sinapsis.jpg",133564],["trailers/mini/musculo.jpg",60612],["trailers/mini/oido.jpg",115040],["trailers/mini/ojo.jpg",145029],["trailers/mini/pulmones.jpg",91455],["trailers/mini/rinones.jpg",118424],["trailers/mini/rodilla.jpg",56930],["trailers/mini/sinapsis.jpg",171905],["trailers/modelos/brazo.bin",2169143],["trailers/modelos/cerebro.glb",2834892],["trailers/modelos/columna.bin",4768862],["trailers/modelos/corazon.glb",733152],["trailers/modelos/corazon_red.glb",507532],["trailers/modelos/craneo.glb",1731148],["trailers/modelos/cuerpo.glb",3744636],["trailers/modelos/digestion.glb",1082360],["trailers/modelos/digestion_cuerpo.glb",4424488],["trailers/modelos/encefalo.glb",5447636],["trailers/modelos/encefalo_red.glb",627724],["trailers/modelos/hombro.bin",5155411],["trailers/modelos/mano.bin",1498808],["trailers/modelos/mano_derecha.glb",870640],["trailers/modelos/oido.glb",2898508],["trailers/modelos/oido_cuerpo.glb",1076852],["trailers/modelos/ojo.glb",2507032],["trailers/modelos/ojo_cuerpo.glb",659152],["trailers/modelos/rinones.glb",2481708],["trailers/modelos/rinones_cuerpo.glb",916024],["trailers/modelos/rodilla.bin",2442728],["trailers/modelos/sinapsis.glb",2310128],["trailers/modelos/torax.glb",3625684],["trailers/motor.js",32604],["trailers/movimiento.js",8676],["trailers/musculo.js",20716],["trailers/oido.js",29568],["trailers/ojo.js",37250],["trailers/pulmones.js",18777],["trailers/rinones.js",40275],["trailers/rodilla.js",7016],["trailers/sinapsis.js",27705]];
=======
const BG_FILES=[["data/vias.glb",298932],["data/neuro_k.glb",49968],["data/retina.glb",32568],["data/retina.json",2966],["data/calloso.glb",477700],["data/calloso.json",282845],["data/vias.json",73288],["data/medula.glb",82424],["data/willis.glb",2396],["data/medula.json",14027],["data/info.json",1114966],["data/bio.json",1145009],["data/rc.json",419302],["data/nuevos.json",2011096],["data/glossary.json",1447342],["m2/oseo.txt",2136288],["m2/muscular.txt",4060632],["m2/piel.txt",437568],["m2/arterial.txt",1442972],["m2/venoso.txt",693848],["m2/nervioso_periferico.txt",767264],["m2/nervioso_central.txt",2885656],["m2/digestivo.txt",191900],["m2/respiratorio.txt",148440],["m2/articular.txt",1160336],["m2/insercion.txt",1029372],["m2/fascia.txt",273580],["m2/urinario.txt",84892],["m2/endocrino.txt",33480],["m2/linfatico.txt",357448],["m2/reproductor.txt",34784],["m2/bolsas.txt",176336],["m2/mama.txt",988728],["m2/oseo__f.txt",353292],["m2/muscular__f.txt",1657320],["m2/arterial__f.txt",237168],["m2/venoso__f.txt",224040],["m2/nervioso_periferico__f.txt",168872],["m2/nervioso_central__f.txt",27728],["m2/digestivo__f.txt",113132],["m2/articular__f.txt",208800],["m2/insercion__f.txt",157836],["m2/fascia__f.txt",172748],["m2/urinario__f.txt",232492],["m2/linfatico__f.txt",116460],["m2/bolsas__f.txt",42240],["m2/f_articular.txt",59004],["m2/f_mama.txt",664588],["m2/f_muscular.txt",83228],["m2/f_nervioso.txt",1229276],["m2/f_ojos.txt",274360],["m2/f_oseo.txt",811416],["m2/f_piel.txt",242064],["m2/f_reproductor.txt",329712],["m2/f_vasos.txt",591280],["m2/f_visceras.txt",1251768],["m2/piel_f.txt",1043280],["m2/reproductor_f.txt",375248],["hr/tronco_loc.txt",4691552],["hr/tronco_nv.txt",2915264],["hr/superior_loc.txt",4400060],["hr/superior_nv.txt",1232632],["hr/inferior_loc.txt",4123672],["hr/inferior_nv.txt",1148316],["hr/cabeza_loc.txt",3669272],["hr/cabeza_nv.txt",4728812],["trailers/cerebro.js",13307],["trailers/cerebro_comun.js",3337],["trailers/columna.js",14170],["trailers/corazon.js",15742],["trailers/cuerpo.js",21417],["trailers/digestion.js",34004],["trailers/galeria.js",4018],["trailers/hombro.js",8116],["trailers/index.html",2481],["trailers/lista.js",6476],["trailers/mano.js",8415],["trailers/micro3d.js",9453],["trailers/micro_calloso.js",3861],["trailers/micro_cerebelo.js",9355],["trailers/micro_cerebro.js",377],["trailers/micro_columna.js",355],["trailers/micro_corazon.js",353],["trailers/micro_cuerpo.js",413],["trailers/micro_digestion.js",386],["trailers/micro_hombro.js",376],["trailers/micro_mano.js",337],["trailers/micro_musculo.js",396],["trailers/micro_oido.js",400],["trailers/micro_ojo.js",413],["trailers/micro_pulmones.js",365],["trailers/micro_rinones.js",365],["trailers/micro_rodilla.js",348],["trailers/micro_sinapsis.js",423],["trailers/mini/cerebro.jpg",87845],["trailers/mini/columna.jpg",67618],["trailers/mini/corazon.jpg",70064],["trailers/mini/cuerpo.jpg",102022],["trailers/mini/digestion.jpg",85194],["trailers/mini/hombro.jpg",97438],["trailers/mini/mano.jpg",46223],["trailers/mini/micro_calloso.jpg",121630],["trailers/mini/micro_cerebelo.jpg",79237],["trailers/mini/micro_cerebro.jpg",111016],["trailers/mini/micro_columna.jpg",62770],["trailers/mini/micro_corazon.jpg",82827],["trailers/mini/micro_cuerpo.jpg",149630],["trailers/mini/micro_digestion.jpg",154290],["trailers/mini/micro_hombro.jpg",78084],["trailers/mini/micro_mano.jpg",59848],["trailers/mini/micro_musculo.jpg",187000],["trailers/mini/micro_oido.jpg",79623],["trailers/mini/micro_ojo.jpg",139365],["trailers/mini/micro_pulmones.jpg",185031],["trailers/mini/micro_rinones.jpg",173552],["trailers/mini/micro_rodilla.jpg",56262],["trailers/mini/micro_sinapsis.jpg",133564],["trailers/mini/musculo.jpg",60612],["trailers/mini/oido.jpg",115040],["trailers/mini/ojo.jpg",145029],["trailers/mini/pulmones.jpg",91455],["trailers/mini/rinones.jpg",118424],["trailers/mini/rodilla.jpg",56930],["trailers/mini/sinapsis.jpg",171905],["trailers/modelos/brazo.bin",2169143],["trailers/modelos/cerebro.glb",2834892],["trailers/modelos/columna.bin",4768862],["trailers/modelos/corazon.glb",733152],["trailers/modelos/corazon_red.glb",507532],["trailers/modelos/craneo.glb",1731148],["trailers/modelos/cuerpo.glb",3744636],["trailers/modelos/digestion.glb",1082360],["trailers/modelos/digestion_cuerpo.glb",4424488],["trailers/modelos/encefalo.glb",5447636],["trailers/modelos/encefalo_red.glb",627724],["trailers/modelos/hombro.bin",5155411],["trailers/modelos/mano.bin",1498808],["trailers/modelos/mano_derecha.glb",870640],["trailers/modelos/oido.glb",2898508],["trailers/modelos/oido_cuerpo.glb",1076852],["trailers/modelos/ojo.glb",2507032],["trailers/modelos/ojo_cuerpo.glb",659152],["trailers/modelos/rinones.glb",2481708],["trailers/modelos/rinones_cuerpo.glb",916024],["trailers/modelos/rodilla.bin",2442728],["trailers/modelos/sinapsis.glb",2310128],["trailers/modelos/torax.glb",3625684],["trailers/motor.js",32602],["trailers/movimiento.js",8634],["trailers/musculo.js",20705],["trailers/oido.js",29462],["trailers/ojo.js",37117],["trailers/pulmones.js",18777],["trailers/rinones.js",40275],["trailers/rodilla.js",6984],["trailers/sinapsis.js",27575]];
>>>>>>> tr-micro
const BG={on:store.get('bgdl',!(navigator.connection&&(navigator.connection.saveData||/(^|-)(2g|3g)$/.test(navigator.connection.effectiveType||'')))),i:0,done:0,bytes:0,total:BG_FILES.reduce((a,f)=>a+f[1],0),run:false,fin:false,err:0};
function bgUI(){const el=$('#bgdlRow');if(!el)return;const mb=x=>(x/1e6).toFixed(0);
  el.querySelector('.sw').setAttribute('aria-checked',BG.on);
  el.querySelector('small').textContent=BG.fin?TL('Todo descargado: las capas y textos abren sin esperar a la red','All downloaded: layers and texts open without waiting for the network','Tudo baixado: camadas e textos abrem sem esperar pela rede')
    :BG.on?TL(`${BG.done} de ${BG_FILES.length} archivos · ${mb(BG.bytes)} de ${mb(BG.total)} MB`,`${BG.done} of ${BG_FILES.length} files · ${mb(BG.bytes)} of ${mb(BG.total)} MB`,`${BG.done} de ${BG_FILES.length} arquivos · ${mb(BG.bytes)} de ${mb(BG.total)} MB`)
    :TL(`Desactivada · ${mb(BG.total)} MB en total`,`Off · ${mb(BG.total)} MB in total`,`Desativado · ${mb(BG.total)} MB no total`);}
(()=>{const pop=$('#setPop');if(!pop)return;const d=document.createElement('div');d.id='bgdlRow';d.className='card';d.style.cssText='padding:9px 10px;gap:4px';
  d.innerHTML=`<div class="poprow"><b style="font-size:13px">${TL('Descargar todo en segundo plano','Download everything in the background','Baixar tudo em segundo plano')}</b><button class="sw" role="switch" aria-checked="false" aria-label="${TL('Descargar todo en segundo plano','Download everything in the background','Baixar tudo em segundo plano')}"></button></div><small class="muted"></small>`;
  pop.insertBefore(d,pop.children[1]||null);d.querySelector('.sw').onclick=()=>{BG.on=!BG.on;store.set('bgdl',BG.on);bgUI();if(BG.on)bgStart();};bgUI();})();
const bgIdle=()=>new Promise(r=>(window.requestIdleCallback||setTimeout)(()=>r(),{timeout:1500}));
async function bgStart(){if(BG.run||BG.fin||!BG.on||!window.caches||!window.__CC)return;BG.run=true;
  try{if(navigator.storage&&navigator.storage.persist)navigator.storage.persist().catch(()=>{});
    const C={},cOf=async u=>{const n=window.__CC(u);return C[n]||(C[n]=await caches.open(n));};
    if(!BG.i){for(const [u,b] of BG_FILES){if(await (await cOf(u)).match(u)){BG.done++;BG.bytes+=b;}}}
    bgUI();
    for(;BG.i<BG_FILES.length;BG.i++){if(!BG.on)break;
      while(Object.keys(loadQueue.parts).length||document.hidden)await new Promise(r=>setTimeout(r,800));
      await bgIdle();const [u,b]=BG_FILES[BG.i];
      const c=await cOf(u);if(await c.match(u))continue;
      try{if(/^data\//.test(u)){const r=await fetch(u);if(!r.ok)throw new Error(r.status);await c.put(u,r.clone());}else await c.add(u);BG.done++;BG.bytes+=b;}catch(e){BG.err++;if(e&&e.name==='QuotaExceededError'){BG.on=false;toast(TL('No queda espacio en el navegador para descargar todo; se descargará cada capa al abrirla.','No browser storage left to download everything; each layer will download when opened.','Sem espaço no navegador para baixar tudo; cada camada será baixada ao abrir.'));break;}}
      bgUI();}
    if(BG.i>=BG_FILES.length&&BG.on){BG.fin=BG.err===0;bgUI();if(BG.fin&&!store.get('bgdlToast',false)){store.set('bgdlToast',true);toast(TL('Listo: todo el atlas quedó guardado en este dispositivo.','Done: the whole atlas is saved on this device.','Pronto: todo o atlas ficou salvo neste dispositivo.'));}}
  }catch(e){}finally{BG.run=false;}}
/* leyenda origen/inserción: solo cuando la cámara está lo bastante cerca para distinguir las marcas */
(()=>{const lg=$('#legend');if(!lg)return;setInterval(()=>{lg.classList.toggle('far',orb.r>1.9&&!vecGroup.children.length);},400);})();
/* arranca cuando ya se ve el modelo y no hay nada cargando */
(function bgWait(){const ready=SYS.muscular&&SYS.muscular.state==='loaded'&&!Object.keys(loadQueue.parts).length;if(ready)setTimeout(bgStart,2500);else setTimeout(bgWait,1000);})();


/* escritorio: la barra de capas vive en la cabecera; en el teléfono vuelve al escenario */
(function(){function qPlace(){const q=document.getElementById('qbar'),h=document.querySelector('header');if(!q||!h)return;
  if(!isPhone()){if(q.parentNode!==h)h.insertBefore(q,h.querySelector('.seg'));}else if(q.parentNode!==stage)stage.appendChild(q);
  if(typeof viewOffset==='function')viewOffset();}
 if(typeof renderQbar==='function'){const _rq=renderQbar;renderQbar=function(){const r=_rq.apply(this,arguments);qPlace();return r;};}
 addEventListener('resize',qPlace);setTimeout(qPlace,0);setTimeout(qPlace,1500);setTimeout(qPlace,5000);})();
/* escritorio: las herramientas de la vista también suben a la cabecera, junto a Ajustes */
(function(){const t=document.querySelector('.tools');if(!t)return;const home=t.parentNode,next=t.nextSibling;
 function tPlace(){const r=document.querySelector('.hdr-r'),sb=document.getElementById('setBtn');if(!r)return;
  if(!isPhone()){if(t.parentNode!==r){r.insertBefore(t,sb);t.classList.remove('min');}}else if(t.parentNode!==home){home.insertBefore(t,next&&next.parentNode===home?next:null);t.classList.add('min');}}
 t.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;
  if(b.id!=='viewMenuBtn'&&!$('#viewPop').hidden)togglePop($('#viewMenuBtn'),$('#viewPop'),false);
  if(b.id!=='phyBtn'&&!$('#phyPop').hidden)togglePop($('#phyBtn'),$('#phyPop'),false);},true);
 document.addEventListener('pointerdown',e=>{if(!$('#viewPop').hidden&&!e.target.closest('#viewPop,#viewMenuBtn'))togglePop($('#viewMenuBtn'),$('#viewPop'),false);});
 /* en escritorio, cada desplegable se abre bajo su icono (alineado a su borde derecho y dentro del escenario) */
 function popPlace(){if(isPhone()){['#viewPop','#phyPop'].forEach(q=>{const pp=$(q);if(pp)['position','right','top','max-height','z-index'].forEach(k=>pp.style.removeProperty(k));});return;}const sr=stage.getBoundingClientRect();[['#viewMenuBtn','#viewPop'],['#phyBtn','#phyPop']].forEach(([bs,ps])=>{const bt=$(bs),pp=$(ps);if(!bt||!pp||pp.hidden)return;
   const br=bt.getBoundingClientRect(),w=pp.offsetWidth||220;let right=innerWidth-br.right-4;right=Math.max(8,Math.min(right,innerWidth-w-8));
   pp.style.setProperty('position','fixed','important');pp.style.setProperty('right',right+'px','important');pp.style.setProperty('top',(br.bottom+8)+'px','important');
   pp.style.setProperty('max-height',(innerHeight-br.bottom-24)+'px','important');pp.style.setProperty('z-index','60','important');});}
 t.addEventListener('click',()=>setTimeout(popPlace,0),true);addEventListener('resize',popPlace);
 addEventListener('resize',tPlace);tPlace();setTimeout(tPlace,1500);})();
/* panel Capas minimalista: flechas de disección en la cabecera de la tarjeta y detalles como información emergente */
(function(){const d=document.querySelector('.dis');if(d&&!d.querySelector('.dishd')){const h=d.querySelector('h3'),p=$('#disPrev'),n=$('#disNext');const hd=document.createElement('div');hd.className='dishd';d.insertBefore(hd,h);hd.append(h,p,n);
  p.textContent='‹';n.textContent='›';p.title=TL('Capa más superficial','More superficial layer','Camada mais superficial');n.title=TL('Capa más profunda','Deeper layer','Camada mais profunda');
  const dp=d.querySelector('p.muted');if(dp)h.title=dp.textContent;}
 const _rd=renderDis;renderDis=function(){_rd.apply(this,arguments);const nm=$('#disName'),tx=$('#disTxt');if(nm&&tx)nm.title=tx.textContent;
  const SS={'Piel':['Skin','Pele'],'Fascia':['Fascia','Fáscia'],'Sup.':['Sup.','Sup.'],'Int.':['Int.','Int.'],'Prof.':['Deep','Prof.'],'V-N':['V-N','V-N'],'Lig.':['Lig.','Lig.'],'Hueso':['Bone','Osso'],'Mama':['Breast','Mama'],'Vísc.':['Visc.','Vísc.'],'Pelvis':['Pelvis','Pelve']};
  if(LANG!=='es')document.querySelectorAll('#disSteps button[data-s]').forEach(x=>{const t=SS[x.dataset.s];if(t)x.dataset.s=TL(x.dataset.s,t[0],t[1]);});
  const r=$('#disR');if(r){$('#disPrev').disabled=+r.value<=0&&disStage>=0;$('#disNext').disabled=+r.value>=+r.max;}};
 const _rs=renderSysList;renderSysList=function(){_rs.apply(this,arguments);document.querySelectorAll('#sysList .sys').forEach(row=>{const sm=row.querySelector('.nm small'),nm=row.querySelector('.nm');if(!sm||!nm)return;
   const t=sm.textContent.trim();if(/descarg|error|downloading|baixando/i.test(t))sm.classList.add('live');nm.title=nm.firstChild&&nm.firstChild.nodeType===3?nm.firstChild.textContent.trim()+(t?' · '+t:''):t;});};
 try{renderDis();renderSysList();}catch(e){}})();
/* Ficha: reorganiza la ficha ya montada en secciones plegables (los botones conservan sus eventos) */
(function(){const KEY='fsecOpen';const getOpen=()=>{try{return new Set(store.get(KEY,[]))}catch(e){return new Set()}};
 function sec(title,nodes,key,count){const d=document.createElement('details');d.className='fsec';d.dataset.k=key;if(getOpen().has(key))d.open=true;
  d.innerHTML=`<summary>${esc(title)}${count?` <small>${count}</small>`:''}</summary><div class="fbody"></div>`;const b=d.querySelector('.fbody');nodes.forEach(n=>b.appendChild(n));
  d.addEventListener('toggle',()=>{const o=getOpen();d.open?o.add(key):o.delete(key);store.set(KEY,[...o]);});return d;}
 const _ri=renderInfo;renderInfo=function(){_ri.apply(this,arguments);try{const box=$('#infoBox'),v=box&&box.querySelector('.view');if(!v)return;
  if(!selected){const e=v.querySelector('.empty');if(e)e.textContent=TL('Toca una estructura del modelo o búscala arriba para ver su ficha.','Tap a structure on the model or search above to see its record.','Toque uma estrutura do modelo ou busque acima para ver a ficha.');
   const ai=v.querySelector(':scope > .card.ai');if(ai){const h=ai.querySelector('h3');if(h)h.remove();v.appendChild(sec(TL('Asistente IA','AI assistant','Assistente IA'),[ai],'ai'));}return;}
  const kids=[...v.children];const firstRow=kids.find(k=>k.classList.contains('row')&&k.querySelector('#iFocus'));
  const cards=kids.filter(k=>k.classList.contains('card'));
  for(const c of cards){const h=c.querySelector(':scope > h3');let t=h?h.textContent.trim():'';let cnt='';const m=t.match(/^(.*?)\s*\((\d+)\)$/);if(m){t=m[1];cnt=m[2];}
   const key=c.classList.contains('ai')?'ai':t.toLowerCase().replace(/[^a-záéíóúñ]+/g,'-').slice(0,30);if(h)h.remove();
   const d=sec(t||TL('Más','More','Mais'),[c],key,cnt);v.appendChild(d);}
  /* región y plano muscular: a la línea del sistema */
  {const isys=v.querySelector(':scope > .info-sys');for(const dl of [...v.querySelectorAll(':scope > dl.kv')]){const dts=[...dl.querySelectorAll('dt')].map(x=>x.textContent.trim());
    if(isys&&dts.length&&dts.every(t=>/^(Región|Region|Região|Plano muscular|Muscle plane|Plano muscular)$/i.test(t))){[...dl.querySelectorAll('dd')].forEach(dd=>{const sp=document.createElement('span');sp.textContent=' · '+dd.textContent.trim();isys.appendChild(sp);});dl.remove();}}}
  const tail=[];const refs=v.querySelector(':scope > details.refs');if(refs)tail.push(refs);
  const shareRow=$('#iShare')&&$('#iShare').closest('.row');if(shareRow)tail.push(shareRow);const rev=$('#revBox');if(rev)tail.push(rev);
  const meta=[...v.children].filter(k=>k.tagName==='P'&&/id /.test(k.textContent)&&k.classList.contains('muted')).pop();if(meta){meta.classList.add('fmeta');tail.push(meta);}
  if(tail.length)v.appendChild(sec(TL('Bibliografía y compartir','References & sharing','Bibliografia e compartilhar'),tail,'refs'));
  /* orden: el asistente IA siempre el último antes de bibliografía */
  const aiS=v.querySelector(':scope > details.fsec[data-k="ai"]'),rf=v.querySelector(':scope > details.fsec[data-k="refs"]');if(aiS&&rf)v.insertBefore(aiS,rf);
 }catch(e){console.warn('ficha',e);}};
 try{renderInfo();}catch(e){}})();
/* v162 · teléfono: al tocar una estructura la hoja baja a lo mínimo (nombre y acciones ya están en la tarjeta) */
/* v162 · teléfono: al escribir en el buscador la hoja sube para que se vean los resultados */
(function(){const q=document.getElementById('q');if(!q)return;const up=()=>{try{if(isPhone()&&(sheetState==='mini'||sheetState==='peek')&&q.value.trim())setSheet('half');}catch(e){}};q.addEventListener('input',up);q.addEventListener('focus',up);})();
(function(){if(typeof select!=='function')return;const _s=select;select=function(m){const r=_s.apply(this,arguments);try{if(m&&isPhone()&&sheetState==='peek'&&!document.body.classList.contains('phy-on'))setSheet('mini');}catch(e){}return r;};})();
/* barra de acciones: Etiquetar, Extraer, Preguntar a la IA y Al microscopio pasan al menú «⋯» */
(function(){const bar=$('#actbar'),bt=bar&&bar.querySelector('.actbtns');if(!bt)return;
 const more=document.createElement('button');more.id='aMoreBtn';more.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="5" cy="12" r="2" fill="currentColor"/><circle cx="12" cy="12" r="2" fill="currentColor"/><circle cx="19" cy="12" r="2" fill="currentColor"/></svg>';more.setAttribute('aria-haspopup','menu');more.setAttribute('aria-expanded','false');more.title=TL('Más acciones','More actions','Mais ações');bt.appendChild(more);
 const menu=document.createElement('div');menu.className='amenu';menu.hidden=true;menu.setAttribute('role','menu');bar.appendChild(menu);
 const OV=['aPin','aExt','aAsk','aMicro'];
 const close=()=>{menu.hidden=true;more.setAttribute('aria-expanded','false');};
 more.onclick=e=>{e.stopPropagation();menu.hidden=!menu.hidden;more.setAttribute('aria-expanded',!menu.hidden);if(!menu.hidden){const br=bar.getBoundingClientRect(),mr=more.getBoundingClientRect(),w=menu.offsetWidth;let l=mr.left-br.left;l=Math.max(6,Math.min(l,br.width-w-6));menu.style.left=l+'px';menu.style.right='auto';}};
 menu.addEventListener('click',()=>setTimeout(close,0));
 document.addEventListener('pointerdown',e=>{if(!menu.hidden&&!e.target.closest('.amenu,#aMoreBtn'))close();});
 const PH=['aHide','aVec'];
 const _ra=renderActbar;renderActbar=function(){const r=_ra.apply(this,arguments);try{for(const id of OV){const b=document.getElementById(id);if(b&&b.parentNode!==menu)menu.appendChild(b);}
   for(const id of PH){const b=document.getElementById(id);if(!b)continue;if(innerWidth<600){if(b.parentNode!==menu)menu.insertBefore(b,menu.firstChild);}else if(b.parentNode!==bt)bt.insertBefore(b,$('#aCon'));}
   more.hidden=![...menu.children].some(b=>!b.hidden);bt.appendChild(more);if(more.hidden)close();}catch(e){}return r;};
 addEventListener('resize',()=>{if(!bar.hidden)try{renderActbar();}catch(e){}});
 try{renderActbar();}catch(e){}})();
/* Estudiar / Movimiento / Planos: el núcleo de cada pestaña arriba y los bloques largos en secciones plegables */
(function(){const KEY='tabFold';const open=()=>{try{return new Set(store.get(KEY,[]))}catch(e){return new Set()}};
 function fold(el,title,key,count){if(!el||el.closest('details.fsec'))return null;const d=document.createElement('details');d.className='fsec tabfold';d.dataset.k=key;if(open().has(key))d.open=true;
  d.innerHTML=`<summary>${esc(title)}${count?` <small>${count}</small>`:''}</summary><div class="fbody"></div>`;el.parentNode.insertBefore(d,el);d.querySelector('.fbody').appendChild(el);
  d.addEventListener('toggle',()=>{const o=open();d.open?o.add(key):o.delete(key);store.set(KEY,[...o]);});return d;}
 const h3=el=>{const h=el&&el.querySelector('h3');return h?h.textContent.replace(/\s+/g,' ').trim():'';};
 const TT={cases:['Casos clínicos','Clinical cases','Casos clínicos'],lec:['Lecciones guiadas','Guided lessons','Lições guiadas'],route:['Ruta de estudio','Study route','Rota de estudo'],bio:['Kinesiología y biomecánica','Kinesiology & biomechanics','Cinesiologia e biomecânica'],rc:['Razonamiento clínico','Clinical reasoning','Raciocínio clínico'],rev:['Revisión experta','Expert review','Revisão especializada'],exam:['Modo examen','Exam mode','Modo exame'],srs:['Repaso espaciado','Spaced review','Revisão espaçada'],practice:['Práctica de identificación','Identification practice','Prática de identificação'],phy:['Fisiología en acción','Physiology in action','Fisiologia em ação'],gait:['Ciclo de la marcha','Gait cycle','Ciclo da marcha'],ct:['Pruebas clínicas y movimientos funcionales','Clinical tests & functional movements','Testes clínicos e movimentos funcionais'],ptbl:['Tabla de planos, ejes y movimientos','Planes, axes and movements table','Tabela de planos, eixos e movimentos']};
 window.openKin=function(){showTab('lec');const d=$('#tab-lec details.fsec[data-k="bio"]');if(d){d.open=true;setTimeout(()=>d.scrollIntoView({block:'start'}),60);}};
 window.kinLinkTxt=function(){const k=document.querySelector('.kinlink');if(k)k.innerHTML=`🦴 ${esc(TL('Kinesiología y biomecánica','Kinesiology & biomechanics','Cinesiologia e biomecânica'))}<span>${typeof BIO_Q!=='undefined'&&BIO_Q?BIO_Q.length+' '+esc(TL('preguntas','questions','perguntas')):''} →</span>`;};
 window.retitleFolds=function(){try{kinLinkTxt();}catch(e){}try{embLinkTxt();amLinkTxt();medLinkTxt();wilLinkTxt();pcrLinkTxt();viaLinkTxt();encLinkTxt();visLinkTxt();calLinkTxt();renderAM();}catch(e){}document.querySelectorAll('details.tabfold').forEach(d=>{const t=TT[d.dataset.k],sm=d.querySelector(':scope > summary');if(t&&sm&&sm.firstChild)sm.firstChild.textContent=TL(...t);});
  try{toursSum();}catch(e){}
  const rh=document.querySelector('#romBox > .rhd');if(rh)rh.textContent=TL('Rango articular','Range of motion','Amplitude articular');};
 /* si algo del programa desplaza la vista hacia un bloque plegado, se abre primero */
 const _siv=Element.prototype.scrollIntoView;Element.prototype.scrollIntoView=function(){let p=this.closest&&this.closest('details.fsec');while(p){p.open=true;p=p.parentElement&&p.parentElement.closest('details.fsec');}return _siv.apply(this,arguments);};
 function go(){try{
  /* Estudiar */
  const L=$('#tab-lec');if(L&&!L.dataset.fold){L.dataset.fold=1;
   const ph=L.querySelector(':scope > .phyhost');if(ph){const b=document.createElement('button');b.className='phylink';b.innerHTML=`⚡ ${esc(TL('Fisiología en acción','Physiology in action','Fisiologia em ação'))}<span>${esc(TL('en Movimiento','in Movement','em Movimento'))} →</span>`;
     b.onclick=()=>{showTab('mov');const d=$('#tab-mov details.fsec[data-k="phy"]');if(d){d.open=true;d.scrollIntoView({behavior:'smooth',block:'start'});}};/* v158: los recorridos se ven aquí mismo, en un apartado abierto (antes había que ir a Movimiento y desplegarlo) */
      const td=document.createElement('details');td.className='fsec toursec';td.dataset.k='tours';td.open=true;const ts=document.createElement('summary');td.append(ts);L.prepend(td);td.append(ph);toursSum();/* primero en Estudiar */
      const kb=document.createElement('button');kb.className='phylink kinlink';kb.onclick=()=>window.openKin&&openKin();td.after(kb);setTimeout(()=>{try{kinLinkTxt();}catch(e){}},0);
      const eb=document.createElement('button');eb.className='phylink emblink';eb.onclick=()=>embrionShow();kb.after(eb);const mdb=document.createElement('button');mdb.className='phylink medlink';mdb.onclick=()=>medOpen();eb.after(mdb);const wlb=document.createElement('button');wlb.className='phylink wilink';wlb.onclick=()=>wilOpen();mdb.after(wlb);const pcb=document.createElement('button');pcb.className='phylink pcrlink';pcb.onclick=()=>pcrOpen();wlb.after(pcb);const vib=document.createElement('button');vib.className='phylink vialink';vib.onclick=()=>viaOpen();pcb.after(vib);const enb=document.createElement('button');enb.className='phylink enclink';enb.onclick=()=>encOpen();vib.after(enb);const vsb=document.createElement('button');vsb.className='phylink vislink';vsb.onclick=()=>visOpen();enb.after(vsb);const clb=document.createElement('button');clb.className='phylink callink';clb.onclick=()=>calOpen();vsb.after(clb);const ab=document.createElement('button');ab.className='phylink artlink';ab.onclick=()=>{showTab('mov');const c=$('#artCard');if(c)c.scrollIntoView({block:'start'});};kb.after(ab);setTimeout(()=>{try{embLinkTxt();amLinkTxt();medLinkTxt();wilLinkTxt();pcrLinkTxt();viaLinkTxt();encLinkTxt();visLinkTxt();calLinkTxt();}catch(e){}},0);}
   const T=[['#caseBox',TL('Casos clínicos','Clinical cases','Casos clínicos'),'cases'],['#routeCard',TL('Ruta de estudio','Study route','Rota de estudo'),'route'],['#bioCard',TL('Kinesiología y biomecánica','Kinesiology & biomechanics','Cinesiologia e biomecânica'),'bio'],['#rcCard',TL('Razonamiento clínico','Clinical reasoning','Raciocínio clínico'),'rc'],['#revCard',TL('Revisión experta','Expert review','Revisão especializada'),'rev'],['#examCard',TL('Modo examen','Exam mode','Modo exame'),'exam'],['#srsCard',TL('Repaso espaciado','Spaced review','Revisão espaçada'),'srs']];
   const lh=[...L.children].find(x=>x.matches('h3.sect')&&/Lecciones|Lessons|Lições/.test(x.textContent)),lb=$('#lecBox');
   if(lh&&lb){const w=document.createElement('div');lh.parentNode.insertBefore(w,lh);w.append(lh,lb);fold(w,lh.textContent.trim(),'lec');}
   for(const [q,t,k] of T){const el=$(q);if(el)fold(el,t||h3(el)||k,k);}
   const pr=[...L.children].find(x=>x.matches('.card.only-stu'));if(pr)fold(pr,TL('Práctica de identificación','Identification practice','Prática de identificação'),'practice');
   [...L.children].filter(x=>x.matches('h3.sect')&&/Practicar|Practice|Praticar/.test(x.textContent)).forEach(x=>x.remove());}
  /* Movimiento: rango articular arriba */
  const M=$('#tab-mov');if(M&&!M.dataset.fold){const jc=$('#jointChips');if(jc){M.dataset.fold=1;const start=jc.previousElementSibling&&jc.previousElementSibling.matches('.row')?jc.previousElementSibling:jc;
    const box=document.createElement('div');box.id='romBox';box.innerHTML=`<div class="rhd">${esc(TL('Rango articular','Range of motion','Amplitude articular'))}</div>`;
    const nodes=[];let n=start;while(n){nodes.push(n);n=n.nextElementSibling;}M.insertBefore(box,M.firstChild);{const ac=$('#artCard');if(ac)M.insertBefore(ac,box);}nodes.forEach(x=>box.appendChild(x));
    const an=$('#animCard');if(an)fold(an,TL('Fisiología en acción','Physiology in action','Fisiologia em ação'),'phy');
    const g=$('#gaitCard');if(g)fold(g,TL('Ciclo de la marcha','Gait cycle','Ciclo da marcha'),'gait');const ct=$('#ctCard');if(ct)fold(ct,TL('Pruebas clínicas y movimientos funcionales','Clinical tests & functional movements','Testes clínicos e movimentos funcionais'),'ct');}}
  /* Planos: tabla plegada y explicaciones como información emergente */
  const P=$('#tab-planos');if(P&&!P.dataset.fold){const tw=P.querySelector(':scope > .tblwrap');if(tw){P.dataset.fold=1;fold(tw,TL('Tabla de planos, ejes y movimientos','Planes, axes and movements table','Tabela de planos, eixos e movimentos'),'ptbl');}
   const ip=P.querySelector(':scope > p.muted');if(ip)P.title=ip.textContent.trim();}
 }catch(e){console.warn('pestañas',e);}}
 go();setTimeout(go,1500);setTimeout(go,6000);
 const _st=showTab;showTab=function(){const r=_st.apply(this,arguments);go();return r;};})();
/* accesibilidad: idioma del documento y etiqueta del selector de archivos */
(function(){try{const d=document.documentElement;if(!d.lang)d.lang=(typeof LANG!=='undefined'&&LANG)||'es';const g=document.getElementById('glbIn');if(g&&!g.getAttribute('aria-label'))g.setAttribute('aria-label',TL('Importar un modelo 3D (.glb o .gltf)','Import a 3D model (.glb or .gltf)','Importar um modelo 3D (.glb ou .gltf)'));}catch(e){}})();
/* iconos: cada emoji de la interfaz se envuelve en <i class="emo"> para pintarlo como silueta */
(function(){let RX;try{RX=/(?![\u2190-\u21FF\u2713\u2714\u2715\u2717\u2718])\p{Extended_Pictographic}\uFE0F?/gu;}catch(e){return;}
 const SKIPE=el=>!el||el.closest('.ic,.emo,script,style,textarea,input,.lbl,#gloList .gdef,.kv dd');
 function wrap(root){if(!root||!root.querySelectorAll)return;const w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);const L=[];let n;while((n=w.nextNode()))if(RX.test(n.nodeValue)){RX.lastIndex=0;L.push(n);}RX.lastIndex=0;
  for(const t of L){const p=t.parentElement;if(SKIPE(p))continue;const v=t.nodeValue;const f=document.createDocumentFragment();let last=0;v.replace(RX,(m,off)=>{if(off>last)f.appendChild(document.createTextNode(v.slice(last,off)));const i=document.createElement('i');i.className='emo';i.setAttribute('aria-hidden','true');i.textContent=m;f.appendChild(i);last=off+m.length;return m;});if(last<v.length)f.appendChild(document.createTextNode(v.slice(last)));t.replaceWith(f);}}
 let pend=false;const TG=new Set();const ob=new MutationObserver(recs=>{for(const r of recs){const t=r.target;TG.add(t&&t.nodeType===1?t:t&&t.parentElement);}if(pend)return;pend=true;requestAnimationFrame(()=>{pend=false;ob.disconnect();try{for(const t of TG)if(t&&t.isConnected)wrap(t);}catch(e){}TG.clear();ob.observe(document.body,{childList:true,subtree:true});});});/* v154: solo recorre los nodos que cambiaron (antes, la página entera en cada cambio de texto) */
 wrap(document.body);ob.observe(document.body,{childList:true,subtree:true});})();
/* bienvenida: tres opciones principales arriba, el resto en «Más formas de empezar» */
(function(){if(typeof renderWelcomeExtra!=='function')return;const _rwe=renderWelcomeExtra;
 renderWelcomeExtra=function(){_rwe.apply(this,arguments);try{const card=document.querySelector('#welcome .wcard');if(!card)return;
  const grid=card.querySelector('.wgrid'),nw=card.querySelector('.wnew'),st=card.querySelector('.wstats');if(!grid)return;
  let main=card.querySelector('.wmain');if(!main){main=document.createElement('div');main.className='wmain';(st||card.querySelector('p.muted')).after(main);}
  for(const k of ['explore','study','physio']){const b=grid.querySelector(`[data-w="${k}"]`);if(b)main.appendChild(b);}
  let more=card.querySelector('details.wmore');if(!more){more=document.createElement('details');more.className='wmore';more.innerHTML='<summary></summary><div class="wbody"></div>';main.after(more);}
  const n=grid.querySelectorAll('[data-w]').length+(nw?nw.querySelectorAll('button').length:0);
  more.querySelector('summary').textContent=TL('Más formas de empezar','More ways to start','Mais formas de começar')+` (${n})`;
  const body=more.querySelector('.wbody');if(nw&&nw.parentNode!==body)body.appendChild(nw);if(grid.parentNode!==body)body.appendChild(grid);
 }catch(e){console.warn('bienvenida',e);}};
 try{renderWelcomeExtra();}catch(e){}})();
/* bancos de preguntas (biomecánica y razonamiento clínico): se descargan aparte, en segundo plano o al abrir Estudiar */
let BANKS_P=null;function loadBanks(){if(BANKS_P)return BANKS_P;
 BANKS_P=Promise.all(['data/bio.json','data/rc.json'].map(u=>fetch(u).then(r=>{if(!r.ok)throw new Error(u);return r.json();}))).then(([b,r])=>{BIO_Q=b;RC_CASES=r;try{window.kinLinkTxt&&kinLinkTxt();}catch(e){}
  for(const f of ['renderBio','renderRC','renderProg'])try{if(typeof window[f]==='function'||eval('typeof '+f)==='function')eval(f+'()');}catch(e){}
  try{if(window.retitleFolds)retitleFolds();}catch(e){}}).catch(e=>{BANKS_P=null;console.warn('bancos',e);});return BANKS_P;}
(function bankIdle(t0){const ok=typeof SYS!=='undefined'&&SYS.muscular&&SYS.muscular.state==='loaded';if(!ok&&performance.now()-t0<15000)return setTimeout(()=>bankIdle(t0),800);setTimeout(loadBanks,1500);})(performance.now());
{const _st=showTab;showTab=function(t){if(t==='lec')loadBanks();return _st.apply(this,arguments);};}
$('#q').addEventListener('input',e=>{if(e.target.value.trim().length>=4)loadBanks();});
/* tema: oscuro (por defecto), claro o automático según el sistema */
(function(){const mq=matchMedia('(prefers-color-scheme: light)');let pref='dark';try{pref=store.get('theme','dark');}catch(e){}
 function apply(){const t=pref==='auto'?(mq.matches?'light':'dark'):pref;document.documentElement.dataset.theme=t;
  const m=document.querySelector('meta[name="theme-color"]');if(m)m.setAttribute('content',t==='light'?'#f3f6f8':'#0d1117');
  document.querySelectorAll('#themeSeg [data-theme-set]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.themeSet===pref));}
 document.querySelectorAll('#themeSeg [data-theme-set]').forEach(b=>b.onclick=()=>{pref=b.dataset.themeSet;try{store.set('theme',pref);}catch(e){}apply();});
 try{mq.addEventListener('change',()=>{if(pref==='auto')apply();});}catch(e){}apply();})();
