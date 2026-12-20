/* ◆ sinapsis (B11.4) */
/* ───── Sinapsis en 3D (micro/sinapsis.html): esquema ampliado, NO a escala ─────
   Mallas: micro/sinapsis.glb + micro/sinapsis.json, generadas con Blender por tools/neuro/sinapsis.py (superficies de radio variable por dirección, vesículas con objetivos de forma
   para el poro y la fusión, barriles con lóbulos para canales y receptores; ninguna primitiva). Va en un iframe, como el acino, el embrión y la neurona: la escena es autónoma (su propio
   WebGL, línea de tiempo de 7 pasos, rótulos y gráfico del potencial postsináptico) y no toca las capas ni la cámara del cuerpo. Vistas: 1 química, 2 placa motora, 3 eléctrica.
   Citas (PRO = Prometheus, Neuroanatomía, página impresa; CHI = Chicharro, Fisiología del ejercicio, página del PDF): PRO pp. 78, 292-294, 401; CHI págs. PDF 59-62, 67, 788.
   Clínica: pendiente de revisión profesional. */
function sinapsisShow(v,s){let f=document.getElementById('sinFrame');const st=document.getElementById('stage');if(!st)return;
  try{neuronaHide();}catch(e){}
  if(!document.getElementById('sinCss')){const c=document.createElement('style');c.id='sinCss';c.textContent='#sinFrame{position:absolute;inset:8px;z-index:30;pointer-events:none}#sinFrame iframe{position:absolute;left:0;right:0;top:0;bottom:48px;width:100%;height:calc(100% - 48px);border:0;display:block;border-radius:14px;background:#0b1120;border:1px solid rgba(127,127,127,.28);box-shadow:0 10px 40px rgba(0,0,0,.45);pointer-events:auto}#sinFrame .acx{position:absolute;right:0;bottom:4px;pointer-events:auto}@media (max-width:879px){html body.mnav #stage #sinFrame{top:58px;bottom:calc(var(--mnav-h,64px) + 40px)}}';document.head.appendChild(c);}
  if(!f){f=document.createElement('div');f.id='sinFrame';f.innerHTML='<iframe title="Sinapsis 3D" allow="fullscreen"></iframe><button class="btn acx" type="button"></button>';st.appendChild(f);f.querySelector('.acx').onclick=()=>{f.hidden=true;};}
  const ifr=f.querySelector('iframe');v=v||1;
  if(!ifr.dataset.src){ifr.src='micro/sinapsis.html?embed=1&lang='+LANG+'&v='+v+(s?'&s='+s:'');ifr.dataset.src='1';}else{try{ifr.contentWindow.postMessage({sinapsis:'lang',lang:LANG},'*');ifr.contentWindow.postMessage({sinapsis:'view',v},'*');if(s)ifr.contentWindow.postMessage({sinapsis:'step',s},'*');}catch(e){}}
  f.querySelector('.acx').textContent=TL('Cerrar sinapsis','Close synapse');f.hidden=false;
  /* teléfono: la escena termina por encima de la tarjeta del recorrido (y de «Cerrar»), como la de la neurona */
  const fit=()=>{const c=document.querySelector('.phycard'),sr=st.getBoundingClientRect();if(window.innerWidth<=879&&c&&c.offsetParent&&!f.hidden){const t=c.getBoundingClientRect().top;f.style.bottom=Math.max(120,Math.round(sr.bottom-t+6))+'px';}else f.style.bottom='';};
  fit();setTimeout(fit,400);setTimeout(fit,1500);}
function sinapsisHide(){const f=document.getElementById('sinFrame');if(f)f.hidden=true;}
function sinLinkTxt(){let b=document.querySelector('.sinlink');if(!b){const a=document.querySelector('.neulink')||document.querySelector('.callink')||document.querySelector('.emblink');if(!a)return;b=document.createElement('button');b.className='phylink sinlink';b.onclick=()=>sinapsisShow(1);a.after(b);}
  b.innerHTML=`🔬 ${esc(TL('Sinapsis 3D','3D synapse'))}<span>${esc(TL('química, placa motora y eléctrica; esquema, no a escala →','chemical, motor end plate and electrical; schematic, not to scale →'))}</span>`;}
{const _elt2=embLinkTxt;embLinkTxt=function(){_elt2();try{sinLinkTxt();}catch(e){}};}
{const _nsh=neuronaShow;neuronaShow=function(){try{sinapsisHide();}catch(e){}return _nsh.apply(this,arguments);};}
{const _prs2=phyResetPose;phyResetPose=function(){try{sinapsisHide();}catch(e){}return _prs2.apply(this,arguments);};}
