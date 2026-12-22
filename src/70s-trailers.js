/* ◆ pantalla «Tráileres»: trailers/index.html en una capa a pantalla completa. No carga nada hasta que se abre y se descarga entera al cerrar */
const TRL={el:null,foco:null};
function trlOpen(){if(TRL.el)return;try{xplClose();const m=document.getElementById('mmore');if(m)m.hidden=true;}catch(e){}TRL.foco=document.activeElement;
  const d=document.createElement('div'),t=TL('Tráileres','Trailers');d.id='trlP';d.setAttribute('role','dialog');d.setAttribute('aria-modal','true');d.setAttribute('aria-label',t);
  d.innerHTML=`<iframe title="${esc(t)}" allow="autoplay; fullscreen" src="trailers/index.html?lang=${LANG==='es'?'es':'en'}"></iframe><button type="button">${esc(TL('Volver al atlas','Back to the atlas'))}</button>`;
  d.querySelector('button').onclick=trlClose;document.body.appendChild(d);TRL.el=d;d.querySelector('button').focus({preventScroll:true});}
function trlClose(){if(!TRL.el)return;TRL.el.remove();TRL.el=null;if(TRL.foco&&TRL.foco.focus)TRL.foco.focus({preventScroll:true});}
document.addEventListener('keydown',e=>{if(TRL.el&&e.key==='Escape'){e.stopPropagation();trlClose();}},true);
/* mientras se ve un tráiler, el botón de volver se aparta: el tráiler tiene el suyo */
addEventListener('message',e=>{const f=TRL.el&&TRL.el.querySelector('iframe');if(!f||e.source!==f.contentWindow||!e.data)return;if(e.data.trailers==='ver')TRL.el.classList.add('viendo');if(e.data.trailers==='lista')TRL.el.classList.remove('viendo');});
const TRL_SVG='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="1.5"/><path d="M10 9.2v5.6l4.8-2.8z"/></svg>';
function trlTxt(){const b=document.getElementById('trlBtn');if(!b)return;const t=TL('Tráileres','Trailers');b.title=t;b.setAttribute('aria-label',t);b.querySelector('span').textContent=t;}
{const c=document.createElement('style');c.textContent=`#trlP{position:fixed;inset:0;z-index:90;background:#0b0a0c}#trlP iframe{border:0;width:100%;height:100%;display:block}
#trlP>button{position:absolute;top:max(14px,env(safe-area-inset-top));right:16px;height:44px;padding:0 18px;border:0;border-radius:3px;background:#f4e9de;color:#17111a;font:600 15px var(--f-ui);cursor:pointer}#trlP>button:focus-visible{outline:3px solid #ffb48a;outline-offset:3px}#trlP.viendo>button{display:none}
@media (max-width:879px){.hdr-r #trlBtn{display:none}}`;document.head.appendChild(c);
 const x=document.getElementById('xplBtn');if(x){const b=document.createElement('button');b.className='icon-btn';b.id='trlBtn';b.type='button';b.setAttribute('aria-haspopup','dialog');b.innerHTML=TRL_SVG+'<span></span>';b.onclick=trlOpen;x.after(b);trlTxt();}
 const mm=document.querySelector('#mmore .mm');if(mm)new MutationObserver(()=>{const g=mm.querySelector('.mg');if(g&&!g.querySelector('[data-trl]')){const b=document.createElement('button');b.type='button';b.dataset.trl='1';b.innerHTML=TRL_SVG+'<span>'+esc(TL('Tráileres','Trailers'))+'</span>';b.addEventListener('click',e=>{e.stopPropagation();trlOpen();});g.prepend(b);}}).observe(mm,{childList:true});
 const _rt=window.retitleFolds;window.retitleFolds=function(){if(_rt)_rt.apply(this,arguments);try{trlTxt();}catch(e){}};}
/* ◆ fin de tráileres */
