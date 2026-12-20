/* ◆ audición y equilibrio (B12.6) */
/* ───── Audición y equilibrio en 3D (micro/audicion.html): recorrido del sonido, cóclea y órgano de Corti, equilibrio y clínica ─────
   Mallas: micro/audicion.glb + micro/audicion.json, generadas con Blender por tools/neuro/audicion.py (pabellón, conducto, cerumen, tímpano perforado, cóclea desenrollada, corte y órgano de Corti,
   laberinto vestibular ampliado, detalle sensorial y neurinoma; sin primitivas). Las piezas del oído (huesecillos, tímpano, tuba, músculos, vestíbulo, cóclea y conductos del NIH 3D 3DPX-002432, nervios y
   núcleos) son las del atlas, volcadas con tools/neuro/volcar_oido.js. Va en un iframe, como el acino, la neurona, la sinapsis, la contracción y la nefrona. Vistas: 1 recorrido del sonido, 2 cóclea,
   3 equilibrio, 4 clínica. Citas: PRO = Prometheus (página impresa), SNE = Snell, GRA = Gray (página del PDF). Lo que no consta: «sin confirmar». Clínica: pendiente de revisión profesional.
   Enlaza con la escena de vías nerviosas (70e): el botón «Ver la vía auditiva completa» abre la vía auditiva (grupo 'aud'). */
function audicionShow(v,s){let f=document.getElementById('audFrame');const st=document.getElementById('stage');if(!st)return;
  try{neuronaHide();}catch(e){}try{sinapsisHide();}catch(e){}try{contraccionHide();}catch(e){}try{nefronaHide();}catch(e){}try{corClose();}catch(e){}
  if(!document.getElementById('audCss')){const c=document.createElement('style');c.id='audCss';c.textContent='#audFrame{position:absolute;inset:8px;z-index:30;pointer-events:none}#audFrame iframe{position:absolute;left:0;right:0;top:0;bottom:48px;width:100%;height:calc(100% - 48px);border:0;display:block;border-radius:14px;background:#0b1120;border:1px solid rgba(127,127,127,.28);box-shadow:0 10px 40px rgba(0,0,0,.45);pointer-events:auto}#audFrame .acx{position:absolute;right:0;bottom:4px;pointer-events:auto}@media (max-width:879px){html body.mnav #stage #audFrame{top:58px;bottom:calc(var(--mnav-h,64px) + 40px)}}';document.head.appendChild(c);}
  if(!f){f=document.createElement('div');f.id='audFrame';f.innerHTML='<iframe title="Audición y equilibrio 3D" allow="fullscreen"></iframe><button class="btn acx" type="button"></button>';st.appendChild(f);f.querySelector('.acx').onclick=()=>{f.hidden=true;};}
  const ifr=f.querySelector('iframe');v=v||1;
  if(!ifr.dataset.src){ifr.src='micro/audicion.html?embed=1&lang='+LANG+'&v='+v+(s?'&s='+s:'');ifr.dataset.src='1';}else{try{ifr.contentWindow.postMessage({audicion:'lang',lang:LANG},'*');ifr.contentWindow.postMessage({audicion:'view',v},'*');if(s)ifr.contentWindow.postMessage({audicion:'step',s},'*');}catch(e){}}
  f.querySelector('.acx').textContent=TL('Cerrar audición','Close hearing');f.hidden=false;
  const fit=()=>{const c=document.querySelector('.phycard'),sr=st.getBoundingClientRect();if(window.innerWidth<=879&&c&&c.offsetParent&&!f.hidden){const t=c.getBoundingClientRect().top;f.style.bottom=Math.max(120,Math.round(sr.bottom-t+6))+'px';}else f.style.bottom='';};
  fit();setTimeout(fit,400);setTimeout(fit,1500);}
function audicionHide(){const f=document.getElementById('audFrame');if(f)f.hidden=true;}
function audLinkTxt(){let b=document.querySelector('.audlink');if(!b){const a=document.querySelector('.corlink')||document.querySelector('.neflink')||document.querySelector('.conlink')||document.querySelector('.sinlink')||document.querySelector('.neulink')||document.querySelector('.callink')||document.querySelector('.emblink');if(!a)return;b=document.createElement('button');b.className='phylink audlink';b.onclick=()=>audicionShow(1);a.after(b);}
  b.innerHTML=`👂 ${esc(TL('Audición y equilibrio 3D','3D hearing and balance'))}<span>${esc(TL('recorrido del sonido, cóclea y órgano de Corti, canales semicirculares, otoconias y clínica; esquema, no a escala →','sound pathway, cochlea and organ of Corti, semicircular canals, otoconia and clinical cases; schematic, not to scale →'))}</span>`;}
{const _elt5=embLinkTxt;embLinkTxt=function(){_elt5();try{audLinkTxt();}catch(e){}};}
for(const f of ['viaOpen','neuronaShow','sinapsisShow','contraccionShow','nefronaShow','calOpen','wilOpen','medOpen','encOpen','visOpen','pcrOpen','corOpen','embrionShow']){try{const o=eval(f);if(typeof o==='function'){eval(f+'=function(){try{audicionHide();}catch(e){}return o.apply(this,arguments);}');}}catch(e){}}
{const _prs5=phyResetPose;phyResetPose=function(){try{audicionHide();}catch(e){}return _prs5.apply(this,arguments);};}
/* la escena pide la vía auditiva: se cierra y se abre «Vías nerviosas» en el grupo auditivo cuando termina de cargar */
addEventListener('message',e=>{const d=e.data||{};if(d.audicion!=='via')return;try{audicionHide();viaOpen();}catch(x){return;}let n=0;const t=setInterval(()=>{n++;try{if(VIA.on&&VIA.d&&VIA.geo&&typeof viaGroup==='function'){clearInterval(t);viaGroup('aud');}}catch(x){}if(n>60)clearInterval(t);},300);});
/* ◆ fin de audición y equilibrio */
