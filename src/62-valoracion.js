/* ───── Goniómetro manipulable: lo coloca y mueve quien estudia (fulcro y dos brazos), como uno real sobre una foto.
   No se coloca solo: aparece en el centro y hay que llevar el fulcro a la articulación y alinear cada brazo con sus referencias.
   Con un rango articular en pantalla, «Comprobar» compara la lectura con el ángulo real del modelo. ───── */
const GONI={on:false,x:0,y:0,a0:-90,a1:-30,L0:130,L1:130,sc:'sup',quiz:null};
(()=>{const st=$('#stage');if(!st)return;const NS='http://www.w3.org/2000/svg';
  const sv=document.createElementNS(NS,'svg');sv.id='goniSvg';sv.setAttribute('aria-hidden','true');st.appendChild(sv);
  const box=document.createElement('div');box.id='goniBox';box.className='gonibox';box.hidden=true;box.setAttribute('role','region');st.appendChild(box);
  const D=Math.PI/180,norm=a=>((a%360)+360)%360;
  const inner=()=>{const d=norm(GONI.a1-GONI.a0);return d>180?360-d:d;};
  const reading=()=>{const t=inner();return Math.round(GONI.sc==='sup'?t:180-t);};
  const pt=(a,L)=>[GONI.x+Math.cos(a*D)*L,GONI.y-Math.sin(a*D)*L];
  function draw(){if(!GONI.on){sv.innerHTML='';sv.style.display='none';return;}sv.style.display='';
    const R=48,[x0,y0]=pt(GONI.a0,GONI.L0),[x1,y1]=pt(GONI.a1,GONI.L1);let tk='';
    for(let a=0;a<360;a+=10){const r0=a%30?R-6:R-12,aa=(GONI.a0+a)*D;tk+=`M${GONI.x+Math.cos(aa)*r0} ${GONI.y-Math.sin(aa)*r0}L${GONI.x+Math.cos(aa)*R} ${GONI.y-Math.sin(aa)*R}`;}
    /* arco entre los brazos (por el lado menor) */
    let d=norm(GONI.a1-GONI.a0),s=GONI.a0,e=GONI.a1;if(d>180){s=GONI.a1;e=GONI.a0;d=360-d;}
    const rA=R*0.62,[ax,ay]=[GONI.x+Math.cos(s*D)*rA,GONI.y-Math.sin(s*D)*rA],[bx,by]=[GONI.x+Math.cos(e*D)*rA,GONI.y-Math.sin(e*D)*rA];
    const mid=(s+d/2)*D,lx=GONI.x+Math.cos(mid)*(R+22),ly=GONI.y-Math.sin(mid)*(R+22);
    sv.innerHTML=`<circle cx="${GONI.x}" cy="${GONI.y}" r="${R}" class="g-disk"/><path d="${tk}" class="g-tick"/>
      <path d="M${GONI.x} ${GONI.y}L${ax} ${ay}A${rA} ${rA} 0 0 0 ${bx} ${by}Z" class="g-arc"/>
      <line x1="${GONI.x}" y1="${GONI.y}" x2="${x0}" y2="${y0}" class="g-arm g-fix"/><line x1="${GONI.x}" y1="${GONI.y}" x2="${x1}" y2="${y1}" class="g-arm g-mov"/>
      <text x="${lx}" y="${ly}" class="g-val">${reading()}°</text>
      <circle cx="${x0}" cy="${y0}" r="17" class="g-h g-hfix" data-h="0"/><circle cx="${x1}" cy="${y1}" r="17" class="g-h g-hmov" data-h="1"/>
      <circle cx="${GONI.x}" cy="${GONI.y}" r="15" class="g-h g-hful" data-h="f"/>`;
    const r=box.querySelector('#goniRead');if(r)r.textContent=reading()+'°';}
  /* arrastre: fulcro mueve todo; los extremos giran y alargan cada brazo */
  let drag=null;
  sv.addEventListener('pointerdown',e=>{const h=e.target.closest('[data-h]');if(!h)return;e.preventDefault();e.stopPropagation();const r=st.getBoundingClientRect();
    drag={h:h.dataset.h,dx:e.clientX-r.left-GONI.x,dy:e.clientY-r.top-GONI.y,id:e.pointerId};try{sv.setPointerCapture(e.pointerId);}catch(_){}});
  sv.addEventListener('pointermove',e=>{if(!drag||e.pointerId!==drag.id)return;e.preventDefault();const r=st.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top;
    if(drag.h==='f'){GONI.x=Math.max(10,Math.min(r.width-10,x-drag.dx));GONI.y=Math.max(10,Math.min(r.height-10,y-drag.dy));}
    else{const a=Math.atan2(-(y-GONI.y),x-GONI.x)/D,L=Math.max(60,Math.min(Math.max(r.width,r.height),Math.hypot(x-GONI.x,y-GONI.y)));if(drag.h==='0'){GONI.a0=a;GONI.L0=L;}else{GONI.a1=a;GONI.L1=L;}}
    draw();if(!GONI.moved){GONI.moved=true;const hp=box.querySelector('#goniHelp');if(hp)hp.hidden=true;}const m=box.querySelector('#goniMsg');if(m&&m.dataset.k==='chk')m.textContent='';});
  const up=e=>{if(drag&&e.pointerId===drag.id)drag=null;};sv.addEventListener('pointerup',up);sv.addEventListener('pointercancel',up);
  const romOk=()=>currentTab==='mov'&&!(typeof CT!=='undefined'&&CT.on)&&!(typeof SQ!=='undefined'&&SQ.on)&&!(typeof gait!=='undefined'&&gait.on)&&curM&&(curM.u||'°')==='°';
  function panel(){if(!GONI.on){box.hidden=true;return;}box.hidden=false;
    box.innerHTML=`<div class="row" style="justify-content:space-between;align-items:center;gap:6px"><b>${TL('Goniómetro','Goniometer','Goniômetro')} <span id="goniRead" class="mono">${reading()}°</span></b><button class="btn" id="goniX" aria-label="${TL('Cerrar','Close','Fechar')}">✕</button></div>
      <p class="small muted" id="goniHelp" style="margin:2px 0 4px"${GONI.moved?' hidden':''}>${TL('Arrastra el círculo central hasta la articulación (fulcro) y cada extremo a lo largo de su segmento: brazo fijo y brazo móvil (verde).','Drag the centre circle onto the joint (fulcrum) and each end along its segment: stationary arm and moving arm (green).','Arraste o círculo central até a articulação (fulcro) e cada extremo ao longo do seu segmento: braço fixo e braço móvel (verde).')}</p>
      <div class="row" style="gap:6px;flex-wrap:wrap"><button class="btn" id="goniSc" title="${TL('Cambiar la escala de lectura','Switch reading scale','Trocar a escala de leitura')}">${GONI.sc==='sup'?TL('0° = brazos juntos','0° = arms together','0° = braços juntos'):TL('0° = brazos en línea','0° = arms in line','0° = braços em linha')}</button>
      ${romOk()&&curJ.id==='codo'?`<p class="small muted" style="margin:4px 0">${esc(codoAviso())}</p>`:''}${(typeof ECOE==='undefined'||!ECOE.on)?`<button class="btn" id="goniView">${TL('Mirar el plano de frente','Face the plane','Olhar o plano de frente')}</button><button class="btn pri" id="goniChk">${TL('Comprobar','Check','Conferir')}</button>`:''}</div>
      <p class="small" id="goniMsg" style="margin:4px 0 0"></p>`;
    box.querySelector('#goniX').onclick=()=>setGoni(false);
    box.querySelector('#goniSc').onclick=()=>{GONI.sc=GONI.sc==='sup'?'lin':'sup';panel();draw();};
    const need=()=>{const m=box.querySelector('#goniMsg');m.dataset.k='';m.textContent=TL('Para comprobar, elige una articulación y un movimiento en Movimiento → Articulación y pon un ángulo con el deslizador (o usa «Mide este ángulo»).','To check, pick a joint and movement in Movement → Joint and set an angle with the slider (or use “Measure this angle”).','Para conferir, escolha uma articulação e um movimento em Movimento → Articulação e ajuste um ângulo com o controle (ou use «Meça este ângulo»).');};
    const v=box.querySelector('#goniView');if(v)v.onclick=()=>{if(!romOk()){need();return;}setView(curM.pl==='sag'?(romSide==='L'?'lati':'latd'):curM.pl==='fro'?'ant':'sup');};
    const c=box.querySelector('#goniChk');if(c)c.onclick=()=>{if(!romOk()){need();return;}const real=Math.round(romDeg(curM,angle)),r=reading(),d=Math.abs(r-real),m=box.querySelector('#goniMsg');m.dataset.k='chk';
      if(curJ.id==='codo'){/* en el codo no se juzga la lectura */m.innerHTML=`${TL('Tu lectura','Your reading','Sua leitura')}: <b>${r}°</b>`;return;}
      m.innerHTML=`${TL('Tu lectura','Your reading','Sua leitura')}: <b>${r}°</b> · ${TL('ángulo real del modelo','true model angle','ângulo real do modelo')}: <b>${real}°</b> · ${TL('diferencia','difference','diferença')}: <b>${d}°</b><br>`+
        (d<=5?TL('Muy bien: en la práctica se considera habitual una diferencia de hasta unos 5° entre mediciones.','Well done: differences of up to about 5° between measurements are considered usual in practice.','Muito bem: na prática considera-se habitual uma diferença de até uns 5° entre medições.')
             :TL('Revisa el fulcro y la alineación de los brazos con sus referencias, mira el plano de frente y comprueba la escala de lectura.','Check the fulcrum and the alignment of the arms with their landmarks, face the plane and check the reading scale.','Revise o fulcro e o alinhamento dos braços com as referências, olhe o plano de frente e confira a escala de leitura.'));
      if(GONI.quiz){GONI.quiz=null;try{updateReadout();}catch(_){}}};}
  window.setGoni=function(on,opt){GONI.on=on;if(on&&isPhone()&&!(typeof ECOE!=='undefined'&&ECOE.on)&&!['peek','mini'].includes(document.body.dataset.sheet))setSheet('peek');/* en el teléfono, el panel se recoge: la tarjeta y los brazos no caben encima */const b=$('#gonBtn');if(b)b.setAttribute('aria-pressed',on);
    if(on&&!(opt&&opt.keep)){const r=st.getBoundingClientRect(),sh=isPhone()?(parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--sheet'))||0):0;
      panel();const bb=box.getBoundingClientRect(),top=70,bot=bb.top-r.top-20;GONI.x=r.width*0.28;GONI.y=Math.max(top+40,(top+bot)/2);GONI.a0=-90;GONI.a1=-35;GONI.L0=GONI.L1=Math.min(150,r.width*0.32);
      /* al recogerse el panel queda más sitio: se vuelve a centrar si aún no se ha tocado */let y0=GONI.y;if(isPhone())for(const t of [300,700,1400])setTimeout(()=>{if(!GONI.on||GONI.y!==y0||drag)return;GONI.y=Math.max(top+40,(top+box.getBoundingClientRect().top-st.getBoundingClientRect().top-20)/2);y0=GONI.y;draw();},t);}
    if(!on&&GONI.quiz){GONI.quiz=null;try{updateReadout();}catch(_){}}draw();panel();};
  window.goniRefresh=()=>{if(GONI.on){panel();draw();}};window.goniReading=()=>GONI.on?reading():null;
  addEventListener('resize',()=>{if(GONI.on){const r=st.getBoundingClientRect();GONI.x=Math.min(GONI.x,r.width-10);GONI.y=Math.min(GONI.y,r.height-10);draw();}});
  /* durante «Mide este ángulo» el número real queda oculto hasta comprobar */
  const _ur=updateReadout;updateReadout=function(){_ur.apply(this,arguments);if(GONI.quiz){const d=$('#deg');if(d)d.innerHTML=`?°<small> / ${romRef(curM)}°</small>`;}};
  const b=$('#gonBtn');if(b)b.onclick=()=>setGoni(!GONI.on);
  const _st=showTab;showTab=function(t){const r=_st.apply(this,arguments);try{goniRefresh();}catch(_){}return r;};
})();
/* ───── Goniometría: cómo medir cada movimiento (datos de ROM) y práctica «mide este ángulo» ───── */
function renderGoniCard(){const el=$('#goniCard');if(!el)return;const J=ROM.filter(j=>j.moves.some(m=>m.gon&&m.gon[1]));
  const cur=renderGoniCard.j&&J.includes(renderGoniCard.j)?renderGoniCard.j:J[0];renderGoniCard.j=cur;
  el.innerHTML=`<h3>${TL('Goniometría: cómo medir cada movimiento','Goniometry: how to measure each movement','Goniometria: como medir cada movimento')}</h3>
   <p class="muted small">${TL('Posición del paciente, dónde va el fulcro, con qué se alinea cada brazo y el rango de referencia. «Mide este ángulo» coloca la articulación en un ángulo oculto: abre el goniómetro, colócalo tú y comprueba tu lectura.','Patient position, where the fulcrum goes, what each arm lines up with and the reference range. “Measure this angle” sets the joint at a hidden angle: open the goniometer, place it yourself and check your reading.','Posição do paciente, onde vai o fulcro, com o que se alinha cada braço e a amplitude de referência. «Meça este ângulo» coloca a articulação num ângulo oculto: abra o goniômetro, posicione-o você mesmo e confira sua leitura.')}</p>
   <div class="chips">${J.map((j,k)=>`<button data-gj="${k}" aria-pressed="${j===cur}">${esc(j.n)}</button>`).join('')}</div>
   ${cur.moves.filter(m=>m.gon&&m.gon[1]).map((m,k)=>`<details class="gonimv"><summary><b>${esc(m.n)}</b> <span class="muted small mono">${m.sim?'':`0–${romRef(m)}°`}</span></summary>${cur.id==='codo'?`<p class="small muted">${esc(codoAviso())}</p>`:''}<dl class="kv"><dt>${TL('Posición','Position','Posição')}</dt><dd>${esc(m.pos||'')}</dd><dt>${TL('Fulcro','Fulcrum','Fulcro')}</dt><dd>${esc(m.gon[0])}</dd><dt>${TL('Brazo fijo','Stationary arm','Braço fixo')}</dt><dd>${esc(m.gon[1])}</dd><dt>${TL('Brazo móvil','Moving arm','Braço móvel')}</dt><dd>${esc(m.gon[2])}</dd><dt>${TL('Sensación final','End feel','Sensação final')}</dt><dd>${esc(m.ef||'')}</dd></dl>
     <div class="row">${cur.id==='codo'?'':`<button class="btn pri" data-gq="${k}">${TL('Mide este ángulo','Measure this angle','Meça este ângulo')}</button>`}<button class="btn" data-gs="${k}">${TL('Ver el movimiento','See the movement','Ver o movimento')}</button></div></details>`).join('')}`;
  el.querySelectorAll('[data-gj]').forEach(b=>b.onclick=()=>{renderGoniCard.j=J[+b.dataset.gj];renderGoniCard();});
  const mvs=cur.moves.filter(m=>m.gon&&m.gon[1]);
  const go=(m,ang)=>{if(typeof CT!=='undefined'&&CT.on)ctStop();if(typeof gait!=='undefined'&&gait.on)setGait(false);if(typeof SQ!=='undefined'&&SQ.on)setSq(false);if(PHY.on)phyStop();
    curJ=cur;curM=m;angle=ang;try{stopPlay();}catch(_){}if(currentTab!=='mov')showTab('mov');renderROM();try{applyPose();}catch(_){}
    try{setView(m.pl==='sag'?(romSide==='L'?'lati':'latd'):m.pl==='fro'?'ant':'sup');}catch(_){}setTimeout(()=>{try{$('#focusJ').click();}catch(_){}},60);};
  el.querySelectorAll('[data-gq]').forEach(b=>b.onclick=()=>{const m=mvs[+b.dataset.gq];const a=Math.round(m.max*(0.3+Math.random()*0.6));GONI.quiz={a};go(m,a);updateReadout();
    if(isPhone())setSheet('peek');setGoni(true);const g=$('#goniMsg');if(g)g.textContent=TL('Coloca el goniómetro y pulsa «Comprobar».','Place the goniometer and press “Check”.','Posicione o goniômetro e toque em «Conferir».');});
  el.querySelectorAll('[data-gs]').forEach(b=>b.onclick=()=>{GONI.quiz=null;go(mvs[+b.dataset.gs],0);setTimeout(()=>{try{$('#play').click();}catch(_){}},100);});}
renderGoniCard();
/* ───── v168: perfil de movilidad del paciente (solo en este dispositivo) ───── */
const MOB={on:false,j:null};
function mobData(){const d=store.get('mob',null);return d&&Array.isArray(d.list)?d:{cur:null,list:[]};}
function mobSave(d){store.set('mob',d);}
function mobCur(d){return d.list.find(p=>p.id===d.cur)||null;}
function mobJoints(){return ROM.filter(j=>j.moves.some(m=>(m.u||'°')==='°'&&m.max>0));}
function mobRows(P){const out=[];if(!P)return out;for(const j of mobJoints())for(const m of j.moves){if((m.u||'°')!=='°'||!(m.max>0)||m.sim||m.nomob)continue;for(const S of (j.sided?['R','L']:['']))
  {const v=P.v[j.id+'|'+m.n+'|'+S];if(v==null||v==='')continue;const pct=Math.max(0,Math.min(1.5,(+v)/romRef(m)));out.push({j,m,S,v:+v,pct});}}return out;}
const mobCol=p=>p>=0.8?'ok':p>=0.5?'mid':'low';
const mobSide=S=>S==='R'?TL('der.','R','dir.'):S==='L'?TL('izq.','L','esq.'):'';
function mobPaint(on){MOB.on=on;const P=mobCur(mobData()),R=on?mobRows(P).filter(r=>r.pct<0.8):[],L=new Map();
  for(const r of R)for(const en of (r.m.ag||[])){const k=en+'|'+r.S,sev=Math.min(1,(0.8-r.pct)/0.8+0.25);L.set(k,Math.max(L.get(k)||0,sev));}
  for(const m of meshes){if(m.userData.sys!=='muscular')continue;const u=m.userData,c=u.c,S=c.side==='izquierdo'?'L':c.side==='derecho'?'R':'';
    const lv=on?Math.max(L.get(c.en+'|'+S)||0,L.get(c.en+'|')||0):0;if((u.lv||0)!==lv){u.lv=lv;refreshState(m);}}
  const b=$('#mobPaint');if(b){b.setAttribute('aria-pressed',on);b.textContent=on?TL('Quitar los colores','Remove the colours','Tirar as cores'):TL('Colorear en el modelo','Colour on the model','Colorir no modelo');}}
function renderMob(){const el=$('#mobCard');if(!el)return;const d=mobData(),P=mobCur(d),J=mobJoints();const cur=MOB.j&&J.includes(MOB.j)?MOB.j:J[0];MOB.j=cur;
  const rows=mobRows(P),lim=rows.filter(r=>r.pct<0.8).sort((a,b)=>a.pct-b.pct);
  el.innerHTML=`<h3>${TL('Perfil de movilidad del paciente','Patient mobility profile','Perfil de mobilidade do paciente')}</h3>
   <p class="muted small">${TL('Anota los grados que mides con el goniómetro y compáralos con el rango de referencia. Se guarda solo en este dispositivo: usa iniciales o un código, no el nombre completo.','Record the degrees you measure with the goniometer and compare them with the reference range. It is stored only on this device: use initials or a code, not the full name.','Anote os graus medidos com o goniômetro e compare com a amplitude de referência. Fica guardado só neste dispositivo: use iniciais ou um código, não o nome completo.')}</p>
   <div class="row" style="gap:6px;flex-wrap:wrap;align-items:center">${d.list.length?`<select id="mobSel" aria-label="${TL('Paciente','Patient','Paciente')}">${d.list.map(p=>`<option value="${p.id}"${p.id===d.cur?' selected':''}>${esc(p.name||'—')} · ${esc(p.date||'')}</option>`).join('')}</select>`:''}
     <button class="btn${P?'':' pri'}" id="mobNew">${TL('Nuevo perfil','New profile','Novo perfil')}</button>${P?`<button class="btn" id="mobDel">${TL('Borrar','Delete','Apagar')}</button>`:''}</div>
   ${P?`<label class="small" style="display:block;margin:6px 0">${TL('Iniciales o código','Initials or code','Iniciais ou código')} <input id="mobName" maxlength="24" value="${esc(P.name||'')}" style="width:9em"></label>
   <div class="chips">${J.map((j,k)=>`<button data-mj="${k}" aria-pressed="${j===cur}">${esc(j.n)}${rows.some(r=>r.j===j&&r.pct<0.8)?' •':''}</button>`).join('')}</div>
   <table class="mobt"><thead><tr><th>${TL('Movimiento','Movement','Movimento')}</th><th>${TL('Ref.','Ref.','Ref.')}</th>${cur.sided?`<th>${TL('Der.','Right','Dir.')}</th><th>${TL('Izq.','Left','Esq.')}</th>`:`<th>${TL('Medido','Measured','Medido')}</th>`}</tr></thead><tbody>
   ${cur.moves.filter(m=>(m.u||'°')==='°'&&m.max>0&&!m.sim&&!m.nomob).map(m=>`<tr><td>${esc(m.n)}</td><td class="mono">${romRef(m)}°</td>${(cur.sided?['R','L']:['']).map(S=>{const k=cur.id+'|'+m.n+'|'+S,v=P.v[k];const pc=v!=null&&v!==''?(+v)/romRef(m):null;
     return `<td><input type="number" inputmode="numeric" min="0" max="${Math.round(m.max*1.5)}" data-mk="${esc(k)}" value="${v??''}" aria-label="${esc(m.n)} ${mobSide(S)}" class="mobin ${pc==null?'':mobCol(pc)}"><button class="mobg" data-mg="${esc(k)}" title="${TL('Copiar la lectura del goniómetro','Copy the goniometer reading','Copiar a leitura do goniômetro')}" aria-label="${TL('Copiar la lectura del goniómetro','Copy the goniometer reading','Copiar a leitura do goniômetro')}">📐</button></td>`;}).join('')}</tr>`).join('')}</tbody></table>
   <h4 class="small" style="margin:10px 0 4px">${TL('Movimientos limitados (menos del 80 % de la referencia)','Limited movements (under 80% of the reference)','Movimentos limitados (menos de 80% da referência)')}</h4>
   ${lim.length?`<ul class="moblim">${lim.map((r,i)=>`<li><span class="mobdot ${mobCol(r.pct)}"></span>${esc(r.j.n)} · ${esc(r.m.n)} ${mobSide(r.S)}: <b>${r.v}°</b> / ${romRef(r.m)}° (${Math.round(r.pct*100)} %) <button class="btn mini" data-mv="${i}">${TL('Ver','Show','Ver')}</button></li>`).join('')}</ul>
     <div class="row" style="gap:6px;flex-wrap:wrap"><button class="btn pri" id="mobPaint" aria-pressed="${MOB.on}">${MOB.on?TL('Quitar los colores','Remove the colours','Tirar as cores'):TL('Colorear en el modelo','Colour on the model','Colorir no modelo')}</button><button class="btn" id="mobPrint">${TL('Imprimir o guardar en PDF','Print or save as PDF','Imprimir ou salvar em PDF')}</button></div>
     <p class="muted small" style="margin:4px 0 0">${TL('El color marca los músculos que realizan cada movimiento limitado: más intenso cuanto más falta para la referencia. La causa (dolor, rigidez articular, acortamiento del antagonista o debilidad) la decide la exploración clínica.','The colour marks the muscles that perform each limited movement: stronger the further it is from the reference. The cause (pain, joint stiffness, a short antagonist or weakness) is for the clinical examination to decide.','A cor marca os músculos que realizam cada movimento limitado: mais intensa quanto mais falta para a referência. A causa (dor, rigidez articular, encurtamento do antagonista ou fraqueza) é decidida pelo exame clínico.')}</p>`
     :`<p class="muted small">${rows.length?TL('Ningún movimiento por debajo del 80 % de la referencia.','No movement below 80% of the reference.','Nenhum movimento abaixo de 80% da referência.'):TL('Todavía no hay mediciones.','No measurements yet.','Ainda não há medições.')}</p>`}`:''}`;
  const D=()=>mobData();
  const nb=$('#mobNew');if(nb)nb.onclick=()=>{const d=D();const id='p'+Date.now().toString(36);const dt=new Date().toISOString().slice(0,10);d.list.push({id,name:'',date:dt,v:{}});d.cur=id;mobSave(d);renderMob();setTimeout(()=>{const n=$('#mobName');if(n)n.focus();},30);};
  const sel=$('#mobSel');if(sel)sel.onchange=()=>{const d=D();d.cur=sel.value;mobSave(d);if(MOB.on)mobPaint(true);renderMob();};
  const del=$('#mobDel');if(del)del.onclick=()=>{const d=D(),p=mobCur(d);if(!p)return;if(!confirm(TL('¿Borrar este perfil de este dispositivo?','Delete this profile from this device?','Apagar este perfil deste dispositivo?')))return;d.list=d.list.filter(x=>x!==p);d.cur=d.list.length?d.list[d.list.length-1].id:null;mobSave(d);if(MOB.on)mobPaint(false);renderMob();};
  const nm=$('#mobName');if(nm)nm.onchange=()=>{const d=D(),p=mobCur(d);if(!p)return;p.name=nm.value.trim().slice(0,24);mobSave(d);renderMob();};
  el.querySelectorAll('[data-mj]').forEach(b=>b.onclick=()=>{MOB.j=J[+b.dataset.mj];renderMob();});
  el.querySelectorAll('[data-mk]').forEach(inp=>inp.onchange=()=>{const d=D(),p=mobCur(d);if(!p)return;const v=inp.value.trim();if(v===''||isNaN(+v))delete p.v[inp.dataset.mk];else p.v[inp.dataset.mk]=Math.max(0,Math.round(+v));mobSave(d);if(MOB.on)mobPaint(true);renderMob();});
  el.querySelectorAll('[data-mg]').forEach(b=>b.onclick=()=>{const r=typeof goniReading==='function'?goniReading():null;if(r==null){if(typeof setGoni==='function')setGoni(true);return;}const inp=el.querySelector(`[data-mk="${CSS.escape(b.dataset.mg)}"]`);if(inp){inp.value=r;inp.onchange();}});
  el.querySelectorAll('[data-mv]').forEach(b=>b.onclick=()=>{const r=lim[+b.dataset.mv];if(!r)return;if(typeof CT!=='undefined'&&CT.on)ctStop();if(typeof gait!=='undefined'&&gait.on)setGait(false);if(typeof SQ!=='undefined'&&SQ.on)setSq(false);if(PHY.on)phyStop();
    if(r.S)romSide=r.S;curJ=r.j;curM=r.m;angle=Math.min(r.v,r.m.max);try{stopPlay();}catch(_){}renderROM();try{setSide(romSide);}catch(_){}try{applyPose();updateReadout();}catch(_){}
    try{setView(r.m.pl==='sag'?(romSide==='L'?'lati':'latd'):r.m.pl==='fro'?'ant':'sup');}catch(_){}setTimeout(()=>{try{$('#focusJ').click();}catch(_){}},60);if(MOB.on)setTimeout(()=>mobPaint(true),120);});
  const pb=$('#mobPaint');if(pb)pb.onclick=()=>mobPaint(!MOB.on);
  const pr=$('#mobPrint');if(pr)pr.onclick=()=>{let pa=document.getElementById('printArea');if(!pa){pa=document.createElement('div');pa.id='printArea';document.body.appendChild(pa);}
    const all=mobRows(mobCur(D()));pa.innerHTML=`<h1>${TL('Perfil de movilidad','Mobility profile','Perfil de mobilidade')}: ${esc(P.name||'—')}</h1><p class="pmeta">${esc(P.date||'')} · Corpus Atlas</p>
      <table class="mobt"><thead><tr><th>${TL('Articulación','Joint','Articulação')}</th><th>${TL('Movimiento','Movement','Movimento')}</th><th>${TL('Lado','Side','Lado')}</th><th>${TL('Medido','Measured','Medido')}</th><th>${TL('Referencia','Reference','Referência')}</th><th>%</th></tr></thead><tbody>${all.map(r=>`<tr><td>${esc(r.j.n)}</td><td>${esc(r.m.n)}</td><td>${mobSide(r.S)}</td><td>${r.v}°</td><td>${romRef(r.m)}°</td><td>${Math.round(r.pct*100)}${r.pct<0.8?' ⚠':''}</td></tr>`).join('')}</tbody></table>
      <p class="pmeta">${TL('Rangos de referencia orientativos; la interpretación es clínica.','Reference ranges are a guide; interpretation is clinical.','Amplitudes de referência orientativas; a interpretação é clínica.')}</p>`;
    document.body.classList.add('printing');const done=()=>{document.body.classList.remove('printing');removeEventListener('afterprint',done);};addEventListener('afterprint',done);setTimeout(()=>{window.print();setTimeout(done,60000);},50);};}
renderMob();
/* ───── Exploración neurológica (ISNCSCI/ASIA): puntos sensitivos clave sobre la piel, músculos clave y reflejos ─────
   Los puntos se calculan sobre los huesos del propio modelo (posición anatómica) y se proyectan a la piel con un rayo:
   son una guía docente aproximada; los dermatomas se solapan y varían entre personas. */
const ASIA={on:false,mode:'derm',sel:null,g:new THREE.Group(),pts:null};scene.add(ASIA.g);
const ASIA_PTS=[
 ['C2',['Al menos 1 cm lateral a la protuberancia occipital externa','At least 1 cm lateral to the external occipital protuberance','Pelo menos 1 cm lateral à protuberância occipital externa'],'Occipital bone',[.62,.35,0],['post']],
 ['C3',['Fosa supraclavicular, en la línea medioclavicular','Supraclavicular fossa, at the midclavicular line','Fossa supraclavicular, na linha hemiclavicular'],'Clavicle',[.5,1,.35],['sup','ant']],
 ['C4',['Sobre la articulación acromioclavicular','Over the acromioclavicular joint','Sobre a articulação acromioclavicular'],'Clavicle',[.5,1,.5],['sup'],0,2],
 ['C5',['Cara lateral de la fosa antecubital, justo por encima del pliegue del codo','Lateral antecubital fossa, just proximal to the elbow crease','Face lateral da fossa cubital, logo acima da prega do cotovelo'],'Humerus',[.95,.1,.65],['lat','ant']],
 ['C6',['Cara dorsal de la falange proximal del pulgar','Dorsal surface of the proximal phalanx of the thumb','Face dorsal da falange proximal do polegar'],'Proximal phalanx of first finger of hand',[.5,.5,.5],['lat','post']],
 ['C7',['Cara dorsal de la falange proximal del dedo medio','Dorsal surface of the proximal phalanx of the middle finger','Face dorsal da falange proximal do dedo médio'],'Proximal phalanx of third finger of hand',[.5,.5,.5],['post']],
 ['C8',['Cara dorsal de la falange proximal del meñique','Dorsal surface of the proximal phalanx of the little finger','Face dorsal da falange proximal do dedo mínimo'],'Proximal phalanx of fifth finger of hand',[.5,.5,.5],['post','med']],
 ['T1',['Cara medial de la fosa antecubital, justo por encima del epicóndilo medial','Medial antecubital fossa, just proximal to the medial epicondyle','Face medial da fossa cubital, logo acima do epicôndilo medial'],'Humerus',[.05,.12,.6],['med','ant'],0,1],
 ['T2',['Vértice de la axila','Apex of the axilla','Ápice da axila'],{ax:1}],
 ['T3',['Tercer espacio intercostal, línea medioclavicular','Third intercostal space, midclavicular line','Terceiro espaço intercostal, linha hemiclavicular'],{ic:3}],
 ['T4',['Cuarto espacio intercostal (línea del pezón), línea medioclavicular','Fourth intercostal space (nipple line), midclavicular line','Quarto espaço intercostal (linha do mamilo), linha hemiclavicular'],{ic:4}],
 ['T5',['Quinto espacio intercostal, línea medioclavicular','Fifth intercostal space, midclavicular line','Quinto espaço intercostal, linha hemiclavicular'],{ic:5}],
 ['T6',['Nivel del apéndice xifoides, línea medioclavicular','Level of the xiphisternum, midclavicular line','Nível do apêndice xifoide, linha hemiclavicular'],{lv:'xif'}],
 ['T7',['Línea medioclavicular, a un cuarto de la distancia entre T6 y T10','Midclavicular line, one quarter of the way from T6 to T10','Linha hemiclavicular, a um quarto da distância entre T6 e T10'],{mix:['T6','T10',.25]}],
 ['T8',['Línea medioclavicular, a mitad de camino entre T6 y T10','Midclavicular line, halfway between T6 and T10','Linha hemiclavicular, a meio caminho entre T6 e T10'],{mix:['T6','T10',.5]}],
 ['T9',['Línea medioclavicular, a tres cuartos de la distancia entre T6 y T10','Midclavicular line, three quarters of the way from T6 to T10','Linha hemiclavicular, a três quartos da distância entre T6 e T10'],{mix:['T6','T10',.75]}],
 ['T10',['Línea medioclavicular, a la altura del ombligo','Midclavicular line, at the level of the umbilicus','Linha hemiclavicular, na altura do umbigo'],{lv:'umb'}],
 ['T11',['Línea medioclavicular, a mitad de camino entre T10 y T12','Midclavicular line, halfway between T10 and T12','Linha hemiclavicular, a meio caminho entre T10 e T12'],{mix:['T10','T12',.5]}],
 ['T12',['Punto medio del ligamento inguinal','Midpoint of the inguinal ligament','Ponto médio do ligamento inguinal'],'Inguinal ligament',[.5,.5,1],['ant']],
 ['L1',['A mitad de camino entre T12 y L2','Halfway between T12 and L2','A meio caminho entre T12 e L2'],{mix:['T12','L2',.5]}],
 ['L2',['Cara anteromedial del muslo, a mitad de camino entre T12 y el cóndilo femoral medial','Anteromedial thigh, halfway between T12 and the medial femoral condyle','Face anteromedial da coxa, a meio caminho entre T12 e o côndilo femoral medial'],'Femur',[.35,.58,1],['ant','med'],0,0,.12],
 ['L3',['Cóndilo femoral medial, por encima de la rodilla','Medial femoral condyle, above the knee','Côndilo femoral medial, acima do joelho'],'Femur',[0,.07,.55],['med']],
 ['L4',['Maléolo medial','Medial malleolus','Maléolo medial'],'Tibia',[0,.02,.5],['med']],
 ['L5',['Dorso del pie, en la tercera articulación metatarsofalángica','Dorsum of the foot at the third metatarsophalangeal joint','Dorso do pé, na terceira articulação metatarsofalângica'],'Third metatarsal bone',[.5,.8,.95],['sup']],
 ['S1',['Cara lateral del talón','Lateral heel','Face lateral do calcanhar'],'Calcaneus',[1,.45,.25],['lat']],
 ['S2',['Línea media de la fosa poplítea','Midline of the popliteal fossa','Linha média da fossa poplítea'],'Femur',[.5,.04,0],['post'],0,1],
 ['S3',['Tuberosidad isquiática o pliegue infraglúteo','Ischial tuberosity or infragluteal fold','Tuberosidade isquiática ou prega infraglútea'],'Hip bone',[.4,.04,.25],['post','inf'],0,0,.14],
 ['S4-5',['Zona perianal, a menos de 1 cm de la unión mucocutánea (punto único)','Perianal area, less than 1 cm lateral to the mucocutaneous junction (single point)','Região perianal, a menos de 1 cm da junção mucocutânea (ponto único)'],'Coccyx',[.8,0,.6],['inf'],1,0,.12]];
const ASIA_MUS=[
 ['C5',['Flexores del codo','Elbow flexors','Flexores do cotovelo'],['Biceps brachii muscle','Long head of biceps brachii','Short head of biceps brachii','Brachialis muscle']],
 ['C6',['Extensores de la muñeca','Wrist extensors','Extensores do punho'],['Extensor carpi radialis longus','Extensor carpi radialis brevis']],
 ['C7',['Extensores del codo','Elbow extensors','Extensores do cotovelo'],['Triceps brachii muscle','Long head of triceps brachii','Lateral head of triceps brachii','Medial head of triceps brachii']],
 ['C8',['Flexor profundo del dedo medio','Finger flexor (FDP, middle finger)','Flexor profundo do dedo médio'],['Flexor digitorum profundus']],
 ['T1',['Abductor del meñique','Small finger abductor','Abdutor do dedo mínimo'],['Abductor digiti minimi of hand']],
 ['L2',['Flexores de la cadera','Hip flexors','Flexores do quadril'],['Psoas major','Iliacus muscle']],
 ['L3',['Extensores de la rodilla','Knee extensors','Extensores do joelho'],['Rectus femoris muscle','Vastus lateralis muscle','Vastus medialis muscle','Vastus intermedius muscle']],
 ['L4',['Flexores dorsales del tobillo','Ankle dorsiflexors','Dorsiflexores do tornozelo'],['Tibialis anterior muscle']],
 ['L5',['Extensor largo del dedo gordo','Long toe extensor','Extensor longo do hálux'],['Extensor hallucis longus']],
 ['S1',['Flexores plantares del tobillo','Ankle plantar flexors','Flexores plantares do tornozelo'],['Soleus muscle','Lateral head of gastrocnemius','Medial head of gastrocnemius']]];
const ASIA_REF=[
 ['C5–C6',['Bicipital','Biceps','Bicipital'],['Biceps brachii muscle','Long head of biceps brachii','Short head of biceps brachii'],['Golpe sobre el tendón del bíceps en el pliegue del codo, con el pulgar del examinador encima','Tap the biceps tendon at the elbow crease, under the examiner’s thumb','Percussão do tendão do bíceps na prega do cotovelo, sob o polegar do examinador']],
 ['C6',['Braquiorradial','Brachioradialis','Braquiorradial'],['Brachioradialis muscle'],['Golpe sobre el radio distal, unos 5 cm por encima de la muñeca','Tap the distal radius about 5 cm above the wrist','Percussão do rádio distal, uns 5 cm acima do punho']],
 ['C7',['Tricipital','Triceps','Tricipital'],['Triceps brachii muscle','Long head of triceps brachii','Lateral head of triceps brachii','Medial head of triceps brachii'],['Golpe sobre el tendón del tríceps por encima del olécranon, con el codo flexionado','Tap the triceps tendon above the olecranon, elbow flexed','Percussão do tendão do tríceps acima do olécrano, cotovelo fletido']],
 ['L3–L4',['Rotuliano','Patellar','Patelar'],['Patellar ligament','Rectus femoris muscle'],['Golpe sobre el tendón rotuliano con la rodilla flexionada y relajada','Tap the patellar tendon with the knee flexed and relaxed','Percussão do tendão patelar com o joelho fletido e relaxado']],
 ['S1',['Aquíleo','Achilles','Aquileu'],['Calcaneal tendon','Soleus muscle'],['Golpe sobre el tendón calcáneo con el tobillo en ligera flexión dorsal','Tap the calcaneal tendon with the ankle slightly dorsiflexed','Percussão do tendão calcâneo com o tornozelo em leve dorsiflexão']]];
const asiaCol=l=>/^C/.test(l)?0x2dd4bf:/^T/.test(l)?0xfbbf24:/^L/.test(l)?0xfb923c:0xe23fbf;
function asiaMesh(en,side){return meshes.find(m=>m.userData.c&&m.userData.c.en===en&&(!side||!m.userData.c.side||m.userData.c.side===side)&&sexOk(m.userData.sys));}
function asiaBox(en,side){const m=asiaMesh(en,side);if(!m)return null;m.updateMatrixWorld(true);const g=m.geometry;if(!g.boundingBox)g.computeBoundingBox();const b=g.boundingBox.clone().applyMatrix4(m.matrixWorld);return b;}
/* ejes del modelo: arriba = +y; anterior y derecho se miden con el propio esqueleto */
/* caja del hueso solo a la altura del punto (±2 % del largo): la del hueso entero incluye la cabeza, que desplaza hacia dentro el codo (T1) y hacia fuera la fosa poplítea (S2) */
function asiaCorte(en,side,b,fy){const m=asiaMesh(en,side),a=m&&m.geometry.attributes.position;if(!a)return b;const h=b.max.y-b.min.y,y=b.min.y+h*fy,c=new THREE.Box3(),v=new V3();
  for(let i=0;i<a.count;i++){v.fromBufferAttribute(a,i).applyMatrix4(m.matrixWorld);if(Math.abs(v.y-y)<=h*.02)c.expandByPoint(v);}
  if(c.isEmpty())return b;c.min.y=b.min.y;c.max.y=b.max.y;return c;}
/* C4: extremo acromial de la clavícula (el 6 % más lateral); en la caja del hueso entero, la mitad anteroposterior queda por delante de la articulación */
function asiaPunta(en,side,b,lat){const m=asiaMesh(en,side),a=m&&m.geometry.attributes.position;if(!a)return b;const w=b.max.x-b.min.x,c=new THREE.Box3(),v=new V3();
  for(let i=0;i<a.count;i++){v.fromBufferAttribute(a,i).applyMatrix4(m.matrixWorld);if((lat>0?b.max.x-v.x:v.x-b.min.x)<=w*.06)c.expandByPoint(v);}
  return c.isEmpty()?b:c;}
function asiaAxes(){const x=asiaBox('Xiphoid process'),c=asiaBox('Coccyx'),h=asiaBox('Humerus','derecho');if(!x||!c||!h)return null;
  return {ant:Math.sign(x.getCenter(new V3()).z-c.getCenter(new V3()).z)||1,right:Math.sign(h.getCenter(new V3()).x)||-1};}
function asiaCompute(){const A=asiaAxes();if(!A)return null;const skin=meshes.filter(m=>/^piel/.test(BS(m.userData.sys))&&sexOk(m.userData.sys)&&m.visible);
  const ray=new THREE.Raycaster(),out={};
  const dirV=(names,lat)=>{const v=new V3();for(const n of names){if(n==='ant')v.z+=A.ant;else if(n==='post')v.z-=A.ant;else if(n==='sup')v.y+=1;else if(n==='inf')v.y-=1;else if(n==='lat')v.x+=lat;else if(n==='med')v.x-=lat;}return v.normalize();};
  /* el rayo empieza solo unos centímetros fuera del hueso: así no choca con el otro brazo, la otra pierna o el tronco */
  const onSkin=(p,d,o)=>{if(!skin.length)return p.clone();o=o||0.07;ray.set(p.clone().addScaledVector(d,o),d.clone().negate());ray.far=o+0.05;const h=ray.intersectObjects(skin,false);return h.length?h[0].point.clone().addScaledVector(d,0.002):p.clone().addScaledVector(d,0.012);};
  /* S4-5 en el hombre: su piel tiene la región anal como pieza propia; el punto es el de esa piel más cercano al esfínter, a 1 cm de la línea media */
  const anal=(lat,side)=>{const m=BODY==='m'&&asiaMesh('Anal region',side),e=asiaBox('External anal sphincter',side);if(!m||!e||!skin.includes(m))return null;const c=e.getCenter(new V3());c.x=lat*.01;const P=m.geometry.attributes.position,I=m.geometry.index,a=[new V3(),new V3(),new V3()],q=new V3(),r=new V3();let b=1;
    for(let i=0;i<I.count;i+=3){a.forEach((v,k)=>v.fromBufferAttribute(P,I.getX(i+k)).applyMatrix4(m.matrixWorld));for(let u=0;u<=6;u++)for(let v=0;v<=6-u;v++){q.set(0,0,0).addScaledVector(a[0],u/6).addScaledVector(a[1],v/6).addScaledVector(a[2],1-(u+v)/6);const d=Math.hypot(4*(q.x-c.x),q.y-c.y,q.z-c.z);if(d<b){b=d;r.copy(q);}}}return b<.06?r:null;};
  const mcl=side=>{const b=asiaBox('Clavicle',side);return b?b.getCenter(new V3()).x:0;};
  const ribY=(n,side)=>{const nm=['First','Second','Third','Fourth','Fifth','Sixth','Seventh'][n-1]+' rib';const m=asiaMesh(nm,side);if(!m)return null;const x0=mcl(side),a=m.geometry.attributes.position,v=new V3();let best=null;
    m.updateMatrixWorld(true);for(let i=0;i<a.count;i+=3){v.fromBufferAttribute(a,i).applyMatrix4(m.matrixWorld);if(Math.abs(v.x-x0)<0.015&&(!best||v.z*A.ant>best.z*A.ant))best=v.clone();}return best?best.y:null;};
  for(const side of ['derecho','izquierdo']){const lat=side==='derecho'?A.right:-A.right;const R=out[side]={};
    const front=(y,fb)=>{const x0=mcl(side);const d=new V3(0,0,A.ant);const p=fb||new V3(x0,y,0.1*A.ant);/* la piel del hombre son parches: si el rayo cae justo en la junta de dos (T6 izquierdo), se prueba a unos milímetros */for(const e of [0,.003,-.003,.006,-.006]){ray.set(new V3(x0+e,y,A.ant*0.5),new V3(0,0,-A.ant));ray.far=1;const h=(skin.length?ray.intersectObjects(skin,false):[]).filter(x=>x.point.z*A.ant>0.02);if(h.length)return h[0].point.clone().addScaledVector(d,0.002);}return p;};
    for(const P of ASIA_PTS){const [lv,,bn,f,dirs,single,corte,lejos]=P;if(single&&side==='izquierdo')continue;
      if(typeof bn==='string'){const sd=asiaMesh(bn,side)?side:null;let b=asiaBox(bn,sd);if(!b)continue;if(corte===2)b=asiaPunta(bn,sd,b,lat);else if(corte)b=asiaCorte(bn,sd,b,f[1]);const mn=b.min,mx=b.max;
        const fx=lat>0?f[0]:1-f[0],fz=A.ant>0?f[2]:1-f[2];const p=new V3(mn.x+(mx.x-mn.x)*fx,mn.y+(mx.y-mn.y)*f[1],mn.z+(mx.z-mn.z)*fz);
        if(f[0]<0)p.x=(lat>0?mn.x:mx.x)-lat*0.025;R[lv]=onSkin(p,dirV(dirs,lat),lejos||(dirs.includes('med')?0.03:0.07));if(lv==='S4-5')R[lv]=anal(lat,side)||R[lv];}
      else if(bn.ax){/* T2, vértice de la axila: desde el hueco entre el brazo y el tronco, el punto más alto de la piel que cierra ese hueco */
        const h=asiaBox('Humerus',side);if(!h||!skin.length)continue;const H=h.max.y-h.min.y,xc=lat>0?h.min.x:h.max.x,zc=(h.min.z+h.max.z)/2,y0=h.min.y+H*.3,n=new V3();let q=null;
        for(let i=-6;i<=12;i++)for(let k=-4;k<=4;k++){ray.set(new V3(xc+lat*i*.005,y0,zc+k*.008),new V3(0,1,0));ray.far=H*.75;const t=ray.intersectObjects(skin,false)[0];if(!t)continue;
          n.copy(t.face.normal).transformDirection(t.object.matrixWorld);if(n.y<-.2&&(!q||t.point.y>q.y))q=t.point.clone();}
        if(q)R[lv]=q.add(new V3(0,-.002,0));}
      else if(bn.ic){const a=ribY(bn.ic,side),b=ribY(bn.ic+1,side);if(a!=null&&b!=null)R[lv]=front((a+b)/2);}
      else if(bn.lv==='xif'){const b=asiaBox('Xiphoid process');if(b){let y=b.getCenter(new V3()).y;if(R.T5)y=Math.min(y,R.T5.y-0.015);R[lv]=front(y);}}
      else if(bn.lv==='umb'){const b=asiaBox('Hip bone',side);if(b)R[lv]=front(b.max.y+0.025);}}
    for(const P of ASIA_PTS){const [lv,,bn]=P;if(bn&&bn.mix){const a=R[bn.mix[0]],b=R[bn.mix[1]];if(a&&b){const p=a.clone().lerp(b,bn.mix[2]);R[lv]=front(p.y,p);if(lv==='L1'){R[lv]=onSkin(a.clone().lerp(b,.5),new V3(0,0,A.ant));}}}}}
  return out;}
function asiaClear(){ASIA.g.clear();removeLabels('lm');for(const m of (ASIA.marks||[])){m.userData.sq=false;m.userData.hint=false;refreshState(m);}ASIA.marks=[];for(const P of (ASIA.pins||[]))removePin(P);ASIA.pins=[];}
/* un punto suelto: la cámara mira hacia él por la cara en la que está (el talón, desde fuera; el hueco poplíteo, desde atrás…), con el
   menor desvío posible para que no quede delante otra parte del cuerpo. No depende de cómo estuviera girado el modelo */
const asiaDir=(th,ph)=>new V3(Math.sin(ph)*Math.sin(th),Math.cos(ph),Math.sin(ph)*Math.cos(th));
/* parte libre (0–1) de un disco de 1,5 cm alrededor del punto, visto desde esa dirección */
function asiaLibre(p,d,skin){const ry=new THREE.Raycaster(),u=new V3().crossVectors(Math.abs(d.y)>.95?new V3(0,0,1):new V3(0,1,0),d).normalize(),v=new V3().crossVectors(d,u);let n=0;
  /* un punto calculado algo por dentro de la piel (cara interna del muslo, glúteo, axila) se mira desde la superficie que lo cubre */
  ry.set(p.clone().addScaledVector(d,.08),d.clone().negate());ry.far=.078;const c=ry.intersectObjects(skin,false);if(c.length)p=c[c.length-1].point;
  for(const [a,b] of [[0,0],[1,0],[-1,0],[0,1],[0,-1]]){ry.set(p.clone().addScaledVector(d,a||b?.02:.006).addScaledVector(u,a*.015).addScaledVector(v,b*.015),d);ry.far=1.6;const h=ry.intersectObjects(skin,false).length>0;if(h&&!a&&!b)return 0;if(!h)n++;}return n/5;}
function asiaVista(lv){const A=asiaAxes(),P=ASIA_PTS.find(p=>p[0]===lv),R=ASIA.pts.derecho[lv]||ASIA.pts.izquierdo[lv];if(!A||!P||!R)return null;
  const S0=ASIA.pts.derecho[lv]?A.right:-A.right,ds=lv==='T2'?/* axila, con el brazo caído */['ant']:lv==='S4-5'?['post','inf']:typeof P[2]==='string'?P[4]:['ant'],w=new V3();for(const n of ds)if(n==='ant')w.z+=A.ant;else if(n==='post')w.z-=A.ant;else if(n==='sup')w.y+=1;else if(n==='inf')w.y-=1;else w.x+=n==='lat'?S0:-S0;w.normalize();
  const skin=meshes.filter(m=>/^piel/.test(BS(m.userData.sys))&&sexOk(m.userData.sys)&&m.visible),C=[];for(const ph of [1.45,1.15,.85,.55,1.75,2.05])for(let i=0;i<24;i++){const th=i*Math.PI/12,d=asiaDir(th,ph);C.push({th,ph,d,k:d.dot(w)-.12*Math.abs(ph-1.45)});}
  C.sort((a,b)=>b.k-a.k);let me=null;for(const c of C.slice(0,60)){const l=asiaLibre(R,c.d,skin);if(l>=1){me=c;c.l=l;break;}}
  if(!me)for(const c of C.slice(0,60)){c.l=asiaLibre(R,c.d,skin);if(!me||c.l*1.5+c.k>me.l*1.5+me.k)me=c;}
  /* el otro lado solo se enseña si se ve igual de bien desde ahí */
  const o=ASIA.pts.izquierdo[lv],los2=!!(ASIA.pts.derecho[lv]&&o&&Math.abs(w.x)<.3&&Math.abs(o.x-R.x)<.5&&asiaLibre(o,me.d,skin)>=.8);return {th:me.th,ph:me.ph,l:me.l,cara:me.d.dot(w),dos:los2};}
async function asiaShowPts(only,quiz){asiaClear();resetActivity();
  const ks=k=>Object.keys(SYS).find(x=>BS(x)===k&&sexOk(x));const kp=ks('piel');if(kp){SYS[kp].on=true;if(SYS[kp].state!=='loaded')await loadSys(kp);SYS[kp].op=0.55;}const ko=ks('oseo');if(ko){SYS[ko].on=true;if(SYS[ko].state!=='loaded')await loadSys(ko);}
  const km=ks('muscular');if(km)SYS[km].on=false;applySystems();renderSysList();try{syncAllMats();}catch(_){}
  if(!ASIA.pts)ASIA.pts=asiaCompute();if(!ASIA.pts)return;const box=new THREE.Box3(),V=only?asiaVista(only):null;ASIA.vista=V;
  for(const side of ['derecho','izquierdo'])for(const [lv,txt] of ASIA_PTS){const p=ASIA.pts[side][lv];if(!p||(only&&only!==lv)||V&&!V.dos&&side==='izquierdo'&&ASIA.pts.derecho[lv])continue;
    const s=new THREE.Mesh(new THREE.SphereGeometry(only?0.008:0.0055,14,10),new THREE.MeshBasicMaterial({color:asiaCol(lv),depthTest:false,transparent:true}));s.position.copy(p);s.renderOrder=33;ASIA.g.add(s);box.expandByPoint(p);
    if(!quiz&&(only||side==='derecho'||lv==='S4-5')){const L=addLabel(lv,()=>p,'','lm');L.on=true;L.pos=p;}}
  if(V){orb.T.th=orb.th+Math.atan2(Math.sin(V.th-orb.th),Math.cos(V.th-orb.th));orb.T.ph=V.ph;}
  if(only&&!box.isEmpty())/* los dos lados y sus rótulos caben en la zona libre (descontando la tarjeta y las barras) */fitSoon(box.getCenter(new V3()),(box.max.x-box.min.x)/2+.02,.05,0,{kf:.34,dmin:.55});else{setView('ant');}
  if(isPhone())setSheet('peek');}
async function asiaShowMus(list,how,quiz){asiaClear();resetActivity();const ks=k=>Object.keys(SYS).find(x=>BS(x)===k&&sexOk(x));
  for(const k of ['muscular','oseo']){const kk=ks(k);if(kk){SYS[kk].on=true;if(SYS[kk].state!=='loaded')await loadSys(kk);}}const kp=ks('piel');if(kp)SYS[kp].on=false;
  const ka=ks('articular');if(ka&&list.some(en=>/ligament/.test(en))){SYS[ka].on=true;if(SYS[ka].state!=='loaded')await loadSys(ka);}
  applySystems();renderSysList();const b=new THREE.Box3();ASIA.marks=[];ASIA.pins=[];
  for(const m of meshes){const c=m.userData.c;if(!c||!list.includes(c.en)||!sexOk(m.userData.sys)||(c.side&&c.side!=='derecho'))continue;m.userData.sq=true;refreshState(m);ASIA.marks.push(m);m.geometry.computeBoundingBox();b.union(m.geometry.boundingBox);
    if(!quiz&&ASIA.pins.length<3&&!ASIA.pins.some(P=>P.m.userData.c.en===c.en)){m.userData.pinTxt=nameL(Object.values(CAT).find(r=>r[1]===c.en)||[0,c.en,c.es||c.en])||c.es;const n0=PINS.length;addPin(m,m.geometry.boundingBox.getCenter(new V3()));if(PINS.length>n0)ASIA.pins.push(PINS[PINS.length-1]);}}
  if(!b.isEmpty()){const sz=b.getSize(new V3()).length();focusOn(b.getCenter(new V3()),Math.max(0.3,Math.min(1.4,sz*1.4)));setView(how||'ant');}if(isPhone())setSheet('peek');}
function renderAsia(){const el=$('#asiaBox');if(!el)return;const i=VI();const M=ASIA.mode;
  const seg=`<div class="seg" style="margin:6px 0">${[['derm',TL('Dermatomas','Dermatomes','Dermátomos')],['mio',TL('Músculos clave','Key muscles','Músculos-chave')],['ref',TL('Reflejos','Reflexes','Reflexos')]].map(([k,n])=>`<button data-am="${k}" aria-pressed="${M===k}">${n}</button>`).join('')}</div>`;
  let body='';
  if(M==='derm')body=`<p class="muted small">${TL('Los 28 puntos sensitivos clave de la exploración ISNCSCI (ASIA) sobre la piel del modelo. Son una guía aproximada: los dermatomas se solapan y varían entre personas.','The 28 key sensory points of the ISNCSCI (ASIA) examination on the model’s skin. They are an approximate guide: dermatomes overlap and vary between people.','Os 28 pontos sensitivos-chave do exame ISNCSCI (ASIA) sobre a pele do modelo. São um guia aproximado: os dermátomos se sobrepõem e variam entre as pessoas.')}</p>
    <div class="row"><button class="btn pri" data-a="all">${TL('Ver todos los puntos','Show all points','Ver todos os pontos')}</button><button class="btn" data-a="clr">${TL('Quitar','Clear','Limpar')}</button></div>
    <div class="asiaList">${ASIA_PTS.map(([lv,t])=>`<button class="asiaRow" data-ap="${lv}"><b style="color:#${asiaCol(lv).toString(16).padStart(6,'0')}">${lv}</b><span>${esc(TL(...t))}</span></button>`).join('')}</div>`;
  else if(M==='mio')body=`<p class="muted small">${TL('Los 10 músculos clave de ASIA (fuerza 0–5). Toca un nivel para verlos en el modelo.','The 10 ASIA key muscles (strength 0–5). Tap a level to see them on the model.','Os 10 músculos-chave da ASIA (força 0–5). Toque um nível para vê-los no modelo.')}</p>
    <div class="asiaList">${ASIA_MUS.map(([lv,t],k)=>`<button class="asiaRow" data-amu="${k}"><b style="color:#${asiaCol(lv).toString(16).padStart(6,'0')}">${lv}</b><span>${esc(TL(...t))}</span></button>`).join('')}</div>`;
  else body=`<p class="muted small">${TL('Reflejos osteotendinosos: 0 ausente, 1+ disminuido, 2+ normal, 3+ vivo, 4+ con clonus. Compara siempre los dos lados.','Tendon reflexes: 0 absent, 1+ reduced, 2+ normal, 3+ brisk, 4+ with clonus. Always compare both sides.','Reflexos osteotendíneos: 0 ausente, 1+ diminuído, 2+ normal, 3+ vivo, 4+ com clônus. Compare sempre os dois lados.')}</p>
    <div class="asiaList">${ASIA_REF.map(([lv,t,,h],k)=>`<button class="asiaRow" data-ar="${k}"><b style="color:#${asiaCol(lv[0]).toString(16).padStart(6,'0')}">${lv}</b><span><b>${esc(TL(...t))}</b> · ${esc(TL(...h))}</span></button>`).join('')}</div>`;
  el.innerHTML=seg+body;
  el.querySelectorAll('[data-am]').forEach(b=>b.onclick=()=>{ASIA.mode=b.dataset.am;renderAsia();});
  el.querySelectorAll('[data-a]').forEach(b=>b.onclick=()=>{if(b.dataset.a==='all')asiaShowPts();else{asiaClear();}});
  el.querySelectorAll('[data-ap]').forEach(b=>b.onclick=()=>asiaShowPts(b.dataset.ap));
  el.querySelectorAll('[data-amu]').forEach(b=>b.onclick=()=>{const x=ASIA_MUS[+b.dataset.amu];asiaShowMus(x[2],/C8|T1/.test(x[0])?'ant':/S1|C7/.test(x[0])?'post':'ant');});
  el.querySelectorAll('[data-ar]').forEach(b=>b.onclick=()=>{const x=ASIA_REF[+b.dataset.ar];asiaShowMus(x[2],x[0]==='S1'||x[0]==='C7'?'post':'ant');});}
renderAsia();
{const _sb=setBody;setBody=function(b){ASIA.pts=null;try{asiaClear();}catch(e){}return _sb.apply(this,arguments);};}
