/* ◆ constantes y valores normales (data/constantes.json) y curva de la hemoglobina */
/* Los valores y sus citas viven en data/constantes.json. La curva usa la ecuación de Severinghaus (J Appl Physiol 1979;46:599-602),
   desplazada según la P50; contrastada con Chicharro, pág. PDF 384 (97 % a 100 mmHg y 75 % a 40 mmHg) y 715 (P50 de 24 a 27 mmHg a nivel del mar). */
let CTE=null;const HB={po2:100,p50:27};
const hbSat=(p,p50)=>{const x=p*26.8/p50;return x<=0?0:100/(23400/(x*x*x+150*x)+1);};
const cteN=(n,d=0)=>LANG==='en'?n.toFixed(d):n.toFixed(d).replace('.',',');
function cteBusca(q){return q.length>=4&&/^(constante|signos? vital|valores? norm|vital sign|normal val|gasomet|hemoglob|haemoglob|saturac|oxygen sat|frecuencia card|heart rate|frecuencia resp|respiratory rate|presion art|blood press)/.test(q);}
function cteAbre(){showTab('lec');if(isPhone())setSheet('full');const d=$('#cteBox');d.open=true;setTimeout(()=>d.scrollIntoView({block:'start'}),80);}
function hbDibuja(){const h=$('#hbCurva');if(!h)return;const W=320,H=190,x0=34,y0=160,X=p=>x0+p*(W-x0-8)/110,Y=s=>y0-s*1.45;
  const cur=p50=>{let d='';for(let p=0;p<=110;p+=2)d+=(p?'L':'M')+X(p).toFixed(1)+' '+Y(hbSat(p,p50)).toFixed(1);return d;};
  const s=hbSat(HB.po2,HB.p50),cx=X(HB.po2),cy=Y(s);
  h.innerHTML=`<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(TL('Saturación de la hemoglobina según la presión de oxígeno','Haemoglobin saturation by oxygen pressure'))}" style="width:100%;max-width:460px;display:block;font:10px var(--f-ui)">
   ${[0,25,50,75,100].map(v=>`<line x1="${x0}" x2="${W-8}" y1="${Y(v)}" y2="${Y(v)}" stroke="var(--line)"/><text x="${x0-5}" y="${Y(v)+3}" text-anchor="end" fill="var(--muted)">${v}</text>`).join('')}
   ${[0,20,40,60,80,100].map(v=>`<text x="${X(v)}" y="${y0+13}" text-anchor="middle" fill="var(--muted)">${v}</text>`).join('')}
   <text x="${(W+x0)/2}" y="${H-3}" text-anchor="middle" fill="var(--muted)">${TL('Presión de oxígeno (mmHg)','Oxygen pressure (mmHg)')}</text><text x="${x0}" y="9" fill="var(--muted)">${TL('Saturación (%)','Saturation (%)')}</text>
   ${HB.p50!==27?`<path d="${cur(27)}" fill="none" stroke="var(--muted)" stroke-width="1.5" stroke-dasharray="4 4"/>`:''}
   <path d="${cur(HB.p50)}" fill="none" stroke="#ef5350" stroke-width="2.5"/><path d="M${cx} ${y0}V${cy}H${x0}" fill="none" stroke="var(--ink)" stroke-dasharray="2 3" opacity=".6"/><circle cx="${cx}" cy="${cy}" r="5" fill="#ef5350" stroke="var(--ink)" stroke-width="1.5"/></svg>`;
  $('#hbRes').innerHTML=`<b>${cteN(s)} %</b> ${TL('de saturación','saturation')} · <b>${cteN(15*1.34*s/100,1)} ml</b> ${TL('de oxígeno por 100 ml de sangre (con 15 g de hemoglobina)','of oxygen per 100 ml of blood (with 15 g of haemoglobin)')}`;
  $('#hbPv').textContent=HB.po2+' mmHg';$('#hbKv').textContent=HB.p50+' mmHg';
  $('#hbTxt').textContent=HB.p50>27?TL('Curva a la derecha: la hemoglobina suelta el oxígeno con más facilidad. Ocurre con más temperatura, más acidez o más 2,3-DPG, como en el músculo que trabaja.','Shifted right: haemoglobin releases oxygen more easily. This happens with higher temperature, more acidity or more 2,3-DPG, as in working muscle.'):HB.p50<24?TL('Curva a la izquierda: la hemoglobina retiene más el oxígeno. Ocurre, por ejemplo, con la alcalosis de la hiperventilación.','Shifted left: haemoglobin holds on to oxygen. This happens, for example, with the alkalosis of hyperventilation.'):TL('Posición normal a nivel del mar. La parte plana protege la carga en el pulmón; la parte empinada facilita la entrega en los tejidos.','Normal position at sea level. The flat part protects loading in the lung; the steep part helps delivery to tissues.');}
function renderCte(){const el=$('#cteBox');if(!el)return;el.querySelector('summary').textContent=TL('Constantes y valores normales','Vital signs and normal values');if(!el.open)return;
  const L=a=>esc(TL(a[0],a[1]));const pinta=()=>{const b=el.querySelector('.fbody');if(!CTE){b.innerHTML=`<p class="muted small">${TL('No se han podido cargar los valores.','The values could not be loaded.')}</p>`;return;}
    b.innerHTML=`<p class="muted small">${TL('Valores orientativos para estudiar; cada laboratorio y cada guía tiene los suyos. Pendiente de revisión profesional.','Reference values for study; each laboratory and guideline has its own. Pending professional review.')}</p>`+
     CTE.grupos.map(g=>`<h4 style="margin:12px 0 4px">${L(g.t)}</h4>${g.f.map(f=>`<div style="padding:7px 0;border-top:1px solid var(--line)"><div style="display:flex;justify-content:space-between;gap:12px"><span>${L(f.n)}</span><b style="text-align:right">${L(f.v)}</b></div>${f.x?`<div class="small muted">${L(f.x)}</div>`:''}<div class="small muted" style="opacity:.75">${esc(f.c)}</div></div>`).join('')}`).join('')+
     `<h4 style="margin:16px 0 4px">${TL('Curva de la hemoglobina','Haemoglobin curve')}</h4><div id="hbCurva"></div><p id="hbRes" aria-live="polite" style="margin:6px 0"></p>
      <div class="chips"><button data-hb="100">${TL('Sangre arterial','Arterial blood')}</button><button data-hb="40">${TL('Sangre venosa','Venous blood')}</button><button data-hk="27">${TL('Nivel del mar','Sea level')}</button><button data-hk="30">${TL('Altitud (4000–5500 m)','Altitude (4000–5500 m)')}</button></div>
      <label class="small" style="display:block;margin-top:8px">${TL('Presión de oxígeno','Oxygen pressure')}: <b id="hbPv"></b><input type="range" id="hbP" min="5" max="110" step="1" value="${HB.po2}" style="width:100%"></label>
      <label class="small" style="display:block">P50 (${TL('presión con la mitad de la hemoglobina ocupada','pressure at which half the haemoglobin is occupied')}): <b id="hbKv"></b><input type="range" id="hbK" min="20" max="34" step="1" value="${HB.p50}" style="width:100%"></label>
      <p class="small" id="hbTxt"></p><p class="small muted">Chicharro, Fisiología del ejercicio, pág. PDF 384, 385 y 715 · Severinghaus 1979</p>`;
    $('#hbP').oninput=e=>{HB.po2=+e.target.value;hbDibuja();};$('#hbK').oninput=e=>{HB.p50=+e.target.value;hbDibuja();};
    b.querySelectorAll('[data-hb]').forEach(x=>x.onclick=()=>{HB.po2=+x.dataset.hb;$('#hbP').value=HB.po2;hbDibuja();});b.querySelectorAll('[data-hk]').forEach(x=>x.onclick=()=>{HB.p50=+x.dataset.hk;$('#hbK').value=HB.p50;hbDibuja();});hbDibuja();};
  if(CTE)pinta();else fetch('data/constantes.json').then(r=>r.ok?r.json():null).then(j=>{CTE=j;pinta();}).catch(pinta);}
{const d=$('#cteBox');if(d)d.addEventListener('toggle',renderCte);const _sl=setLang;setLang=async function(){const r=await _sl.apply(this,arguments);renderCte();return r;};renderCte();}

