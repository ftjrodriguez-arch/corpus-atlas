/* ◆ neurona y glía (B11.6) */
/* ───── Neurona y glía en 3D (micro/neurona.html): esquema ampliado, NO a escala ─────
   Mallas: micro/neurona.glb + micro/neurona.json, generadas con Blender por tools/neuro/neurona.py (tubos de radio variable, cuerpos de radio variable por dirección,
   cintas en espiral para la mielina y láminas para los pies perivasculares; ninguna primitiva). Va en un iframe, como el acino (micro/acino.html) y el embrión:
   la escena es autónoma (su propio WebGL, rótulos y animación de la conducción), se comparte con otras escenas micro y no toca las capas ni la cámara del cuerpo.
   Citas (PRO = Prometheus, Neuroanatomía, página impresa): pp. 292-295 (neurona, glía, mielina), p. 316 (barrera hematoencefálica), p. 334 (esclerosis múltiple). Clínica: pendiente de revisión profesional. */
function neuronaShow(v){let f=document.getElementById('neuFrame');const st=document.getElementById('stage');if(!st)return;
  if(!document.getElementById('neuCss')){const s=document.createElement('style');s.id='neuCss';s.textContent='#neuFrame{position:absolute;inset:8px;z-index:30;pointer-events:none}#neuFrame iframe{position:absolute;left:0;right:0;top:0;bottom:48px;width:100%;height:calc(100% - 48px);border:0;display:block;border-radius:14px;background:#0b1120;border:1px solid rgba(127,127,127,.28);box-shadow:0 10px 40px rgba(0,0,0,.45);pointer-events:auto}#neuFrame .acx{position:absolute;right:0;bottom:4px;pointer-events:auto}@media (max-width:879px){html body.mnav #stage #neuFrame{top:58px;bottom:calc(var(--mnav-h,64px) + 40px)}}';document.head.appendChild(s);}
  if(!f){f=document.createElement('div');f.id='neuFrame';f.innerHTML='<iframe title="Neurona y glía 3D" allow="fullscreen"></iframe><button class="btn acx" type="button"></button>';st.appendChild(f);f.querySelector('.acx').onclick=()=>{f.hidden=true;};}
  const ifr=f.querySelector('iframe');v=v||1;
  if(!ifr.dataset.src){ifr.src='micro/neurona.html?embed=1&lang='+LANG+'&v='+v;ifr.dataset.src='1';}else{try{ifr.contentWindow.postMessage({neurona:'lang',lang:LANG},'*');ifr.contentWindow.postMessage({neurona:'view',v},'*');}catch(e){}}
  f.querySelector('.acx').textContent=TL('Cerrar neurona y glía','Close neuron and glia');f.hidden=false;
  /* teléfono: la escena termina por encima de la tarjeta del recorrido (y de «Cerrar»), sin pisar la narración ni las pestañas */
  const fit=()=>{const c=document.querySelector('.phycard'),sr=st.getBoundingClientRect();if(window.innerWidth<=879&&c&&c.offsetParent&&!f.hidden){const t=c.getBoundingClientRect().top;f.style.bottom=Math.max(120,Math.round(sr.bottom-t+6))+'px';}else f.style.bottom='';};
  fit();setTimeout(fit,400);setTimeout(fit,1500);}
function neuronaHide(){const f=document.getElementById('neuFrame');if(f)f.hidden=true;}
function neuLinkTxt(){let b=document.querySelector('.neulink');if(!b){const a=document.querySelector('.callink')||document.querySelector('.emblink');if(!a)return;b=document.createElement('button');b.className='phylink neulink';b.onclick=()=>neuronaShow(1);a.after(b);}
  b.innerHTML=`🧫 ${esc(TL('Neurona y glía 3D','3D neuron and glia'))}<span>${esc(TL('esquema, no a escala →','schematic, not to scale →'))}</span>`;}
{const _elt=embLinkTxt;embLinkTxt=function(){_elt();try{neuLinkTxt();}catch(e){}};}
{const _prs=phyResetPose;phyResetPose=function(){try{neuronaHide();}catch(e){}return _prs.apply(this,arguments);};}
