/* ◆ contracción muscular (B12.4) */
/* ───── Contracción muscular en 3D (micro/contraccion.html): esquema ampliado, NO a escala ─────
   Sustituye al sarcómero antiguo de la app (hecho con cilindros y esferas). Mallas: micro/contraccion.glb + micro/contraccion.json, generadas con Blender por tools/neuro/sarcomero.py
   (filamentos como hélices de monómeros, cabeza de miosina con tres estados, tríadas, fibras y fascículos; ninguna primitiva). Va en un iframe, como el acino, el embrión, la neurona y la
   sinapsis: la escena es autónoma (su propio WebGL, línea de tiempo, rótulos y gráficos) y no toca las capas ni la cámara del cuerpo. Vistas: 1 niveles (músculo, fascículo, fibra,
   miofibrilla, sarcómero), 2 deslizamiento, 3 ciclo de puentes cruzados, 4 acoplamiento excitación-contracción, 5 relación longitud-tensión.
   Citas (CHI = Chicharro, Fisiología del ejercicio, página del PDF; NEU = Neumann, página impresa; GRA = Gray, Anatomía para estudiantes, página del PDF): CHI 36, 94-103, 106, 121-122;
   NEU pp. 44-48, 53; GRA 101, 1155. Clínica (rigor mortis, tetania, distrofia): pendiente de revisión profesional. */
function contraccionShow(v,s){let f=document.getElementById('conFrame');const st=document.getElementById('stage');if(!st)return;
  try{neuronaHide();}catch(e){}try{sinapsisHide();}catch(e){}
  if(!document.getElementById('conCss')){const c=document.createElement('style');c.id='conCss';c.textContent='#conFrame{position:absolute;inset:8px;z-index:30;pointer-events:none}#conFrame iframe{position:absolute;left:0;right:0;top:0;bottom:48px;width:100%;height:calc(100% - 48px);border:0;display:block;border-radius:14px;background:#0b1120;border:1px solid rgba(127,127,127,.28);box-shadow:0 10px 40px rgba(0,0,0,.45);pointer-events:auto}#conFrame .acx{position:absolute;right:0;bottom:4px;pointer-events:auto}@media (max-width:879px){html body.mnav #stage #conFrame{top:58px;bottom:calc(var(--mnav-h,64px) + 40px)}}';document.head.appendChild(c);}
  if(!f){f=document.createElement('div');f.id='conFrame';f.innerHTML='<iframe title="Contracción muscular 3D" allow="fullscreen"></iframe><button class="btn acx" type="button"></button>';st.appendChild(f);f.querySelector('.acx').onclick=()=>{f.hidden=true;};}
  const ifr=f.querySelector('iframe');v=v||1;
  if(!ifr.dataset.src){ifr.src='micro/contraccion.html?embed=1&lang='+LANG+'&v='+v+(s?'&s='+s:'');ifr.dataset.src='1';}else{try{ifr.contentWindow.postMessage({contraccion:'lang',lang:LANG},'*');ifr.contentWindow.postMessage({contraccion:'view',v},'*');if(s)ifr.contentWindow.postMessage({contraccion:'step',s},'*');}catch(e){}}
  f.querySelector('.acx').textContent=TL('Cerrar contracción muscular','Close muscle contraction');f.hidden=false;
  /* teléfono: la escena termina por encima de la tarjeta del recorrido (y de «Cerrar»), como la de la neurona y la sinapsis */
  const fit=()=>{const c=document.querySelector('.phycard'),sr=st.getBoundingClientRect();if(window.innerWidth<=879&&c&&c.offsetParent&&!f.hidden){const t=c.getBoundingClientRect().top;f.style.bottom=Math.max(120,Math.round(sr.bottom-t+6))+'px';}else f.style.bottom='';};
  fit();setTimeout(fit,400);setTimeout(fit,1500);}
function contraccionHide(){const f=document.getElementById('conFrame');if(f)f.hidden=true;}
function conLinkTxt(){let b=document.querySelector('.conlink');if(!b){const a=document.querySelector('.sinlink')||document.querySelector('.neulink')||document.querySelector('.callink')||document.querySelector('.emblink');if(!a)return;b=document.createElement('button');b.className='phylink conlink';b.onclick=()=>contraccionShow(1);a.after(b);}
  b.innerHTML=`💪 ${esc(TL('Contracción muscular 3D','3D muscle contraction'))}<span>${esc(TL('niveles, deslizamiento, puentes cruzados y calcio; esquema, no a escala →','levels, sliding, cross-bridges and calcium; schematic, not to scale →'))}</span>`;}
{const _elt3=embLinkTxt;embLinkTxt=function(){_elt3();try{conLinkTxt();}catch(e){}};}
{const _nsh3=neuronaShow;neuronaShow=function(){try{contraccionHide();}catch(e){}return _nsh3.apply(this,arguments);};}
{const _ssh3=sinapsisShow;sinapsisShow=function(){try{contraccionHide();}catch(e){}return _ssh3.apply(this,arguments);};}
{const _prs3=phyResetPose;phyResetPose=function(){try{contraccionHide();}catch(e){}return _prs3.apply(this,arguments);};}
