/* ◆ nefrona y filtración (B12.2) */
/* ───── Nefrona y filtración en 3D (micro/nefrona.html): esquema ampliado, NO a escala ─────
   Sustituye a la nefrona antigua de la app (hecha con esferas y tubos). Mallas: micro/nefrona.glb + micro/nefrona.json, generadas con Blender por tools/neuro/nefrona.py
   (ovillo de capilares, podocitos con pedicelos, barrera con endotelio fenestrado, tramos con epitelio; ninguna primitiva); el riñón es el del HuBMAP HRA que ya está en la app (data/rinon_hra.glb).
   Va en un iframe, como el acino, la neurona, la sinapsis y la contracción. Vistas: 1 riñón, 2 corpúsculo renal, 3 barrera de filtración, 4 nefrona por tramos, 5 aparato yuxtaglomerular.
   Citas (CHI = Chicharro, página del PDF; SNE = Snell, página del PDF; GRA = Gray, página del PDF): CHI 561, 578, 580-588, 672, 709; SNE 676-678, 683; GRA 411. Lo que no consta: «sin confirmar».
   Clínica (proteinuria, diuréticos, angiotensina II): pendiente de revisión profesional. */
function nefronaShow(v,s){let f=document.getElementById('nefFrame');const st=document.getElementById('stage');if(!st)return;
  try{neuronaHide();}catch(e){}try{sinapsisHide();}catch(e){}try{contraccionHide();}catch(e){}
  if(!document.getElementById('nefCss')){const c=document.createElement('style');c.id='nefCss';c.textContent='#nefFrame{position:absolute;inset:8px;z-index:30;pointer-events:none}#nefFrame iframe{position:absolute;left:0;right:0;top:0;bottom:48px;width:100%;height:calc(100% - 48px);border:0;display:block;border-radius:14px;background:#0b1120;border:1px solid rgba(127,127,127,.28);box-shadow:0 10px 40px rgba(0,0,0,.45);pointer-events:auto}#nefFrame .acx{position:absolute;right:0;bottom:4px;pointer-events:auto}@media (max-width:879px){html body.mnav #stage #nefFrame{top:58px;bottom:calc(var(--mnav-h,64px) + 40px)}}';document.head.appendChild(c);}
  if(!f){f=document.createElement('div');f.id='nefFrame';f.innerHTML='<iframe title="Nefrona y filtración 3D" allow="fullscreen"></iframe><button class="btn acx" type="button"></button>';st.appendChild(f);f.querySelector('.acx').onclick=()=>{f.hidden=true;};}
  const ifr=f.querySelector('iframe');v=v||1;
  if(!ifr.dataset.src){ifr.src='micro/nefrona.html?embed=1&lang='+LANG+'&v='+v+(s?'&s='+s:'');ifr.dataset.src='1';}else{try{ifr.contentWindow.postMessage({nefrona:'lang',lang:LANG},'*');ifr.contentWindow.postMessage({nefrona:'view',v},'*');if(s)ifr.contentWindow.postMessage({nefrona:'step',s},'*');}catch(e){}}
  f.querySelector('.acx').textContent=TL('Cerrar nefrona','Close nephron');f.hidden=false;
  /* teléfono: la escena termina por encima de la tarjeta del recorrido (y de «Cerrar»), como la de la neurona, la sinapsis y la contracción */
  const fit=()=>{const c=document.querySelector('.phycard'),sr=st.getBoundingClientRect();if(window.innerWidth<=879&&c&&c.offsetParent&&!f.hidden){const t=c.getBoundingClientRect().top;f.style.bottom=Math.max(120,Math.round(sr.bottom-t+6))+'px';}else f.style.bottom='';};
  fit();setTimeout(fit,400);setTimeout(fit,1500);}
function nefronaHide(){const f=document.getElementById('nefFrame');if(f)f.hidden=true;}
function nefLinkTxt(){let b=document.querySelector('.neflink');if(!b){const a=document.querySelector('.conlink')||document.querySelector('.sinlink')||document.querySelector('.neulink')||document.querySelector('.callink')||document.querySelector('.emblink');if(!a)return;b=document.createElement('button');b.className='phylink neflink';b.onclick=()=>nefronaShow(1);a.after(b);}
  b.innerHTML=`🫘 ${esc(TL('Nefrona y filtración 3D','3D nephron and filtration'))}<span>${esc(TL('riñón, corpúsculo, barrera de filtración, tramos y aparato yuxtaglomerular; esquema, no a escala →','kidney, corpuscle, filtration barrier, segments and juxtaglomerular apparatus; schematic, not to scale →'))}</span>`;}
{const _elt4=embLinkTxt;embLinkTxt=function(){_elt4();try{nefLinkTxt();}catch(e){}};}
{const _nsh4=neuronaShow;neuronaShow=function(){try{nefronaHide();}catch(e){}return _nsh4.apply(this,arguments);};}
{const _ssh4=sinapsisShow;sinapsisShow=function(){try{nefronaHide();}catch(e){}return _ssh4.apply(this,arguments);};}
{const _csh4=contraccionShow;contraccionShow=function(){try{nefronaHide();}catch(e){}return _csh4.apply(this,arguments);};}
{const _prs4=phyResetPose;phyResetPose=function(){try{nefronaHide();}catch(e){}return _prs4.apply(this,arguments);};}
