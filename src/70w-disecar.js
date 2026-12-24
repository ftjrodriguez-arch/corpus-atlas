/* ◆ pantalla «Disecar»: disecar/index.html?o=<órgano> en una capa a pantalla completa. Igual que los tráileres: no carga nada hasta que se abre y se descarga entera al cerrar */
const DSC={el:null,foco:null};
/* v: escena con la que se abre, en los órganos que tienen varias */
function dscOpen(o,v){if(DSC.el)return;try{trlClose();xplClose();const m=document.getElementById('mmore');if(m)m.hidden=true;}catch(e){}DSC.foco=document.activeElement;
  const d=document.createElement('div'),t=TL('Disecar','Dissect');d.id='dscP';d.setAttribute('role','dialog');d.setAttribute('aria-modal','true');d.setAttribute('aria-label',t);
  d.innerHTML=`<iframe title="${esc(t)}" src="disecar/index.html?o=${encodeURIComponent(o)}&lang=${LANG==='es'?'es':'en'}&tema=${document.documentElement.dataset.theme==='light'?'claro':'oscuro'}&embed=1${v?'&v='+v:''}"></iframe><button type="button">${esc(TL('Volver al atlas','Back to the atlas'))}</button>`;
  d.querySelector('button').onclick=dscClose;document.body.appendChild(d);DSC.el=d;d.querySelector('button').focus({preventScroll:true});}
function dscClose(){if(!DSC.el)return;DSC.el.remove();DSC.el=null;if(DSC.foco&&DSC.foco.focus)DSC.foco.focus({preventScroll:true});}
document.addEventListener('keydown',e=>{if(DSC.el&&e.key==='Escape'){e.stopPropagation();dscClose();}},true);
/* escenas de la app a las que se puede ir desde un órgano */
const DSC_IR={corazon:()=>corOpen(),miocardio:()=>phyStart('micro',14),encefalo:()=>encOpen(),vias:()=>viaOpen(),calloso:()=>calOpen(),willis:()=>wilOpen(),neurona:()=>neuronaShow(1),sinapsis:()=>sinapsisShow(1),placa:()=>sinapsisShow(2)};
addEventListener('message',e=>{const m=e.data,de=p=>p&&p.querySelector('iframe').contentWindow===e.source;if(!m||!m.disecar)return;
  if(m.disecar==='abrir'&&de(TRL.el)&&/^[a-z_]+$/.test(m.id||''))return dscOpen(m.id);if(!de(DSC.el))return;
  if(m.disecar==='listo'){/* el órgano tiene su propio botón de volver */DSC.el.classList.add('listo');DSC.el.querySelector('iframe').focus();}
  if(m.disecar==='cerrar')dscClose();if(m.disecar==='ir'&&Object.hasOwn(DSC_IR,m.a)){dscClose();xplClose();xplCloseAll();DSC_IR[m.a]();}});
{const c=document.createElement('style');c.textContent=`#dscP{position:fixed;inset:0;z-index:90;background:#0d1114}[data-theme=light] #dscP{background:#dce3e4}#dscP iframe{border:0;width:100%;height:100%;display:block}
#dscP>button{position:absolute;top:max(14px,env(safe-area-inset-top));right:16px;height:44px;padding:0 18px;border:0;border-radius:3px;background:#f4e9de;color:#17111a;font:600 15px var(--f-ui);cursor:pointer}#dscP>button:focus-visible{outline:3px solid #ffb48a;outline-offset:3px}#dscP.listo>button{display:none}`;document.head.appendChild(c);
 const i=XPL_ESC.findIndex(e=>e[0]==='corazon');XPL_ESC.splice(i,0,['disecar_corazon','fis',['Disecar el corazón','Dissect the heart'],['Ábrelo, separa sus piezas y toca cada una para saber qué es; con examen.','Open it, take it apart and tap each part to learn what it is; with a quiz.'],()=>dscOpen('corazon'),1]);
 const jc=XPL_ESC.findIndex(e=>e[0]==='encefalo');XPL_ESC.splice(jc<0?i+1:jc,0,['disecar_cerebro','neuro',['Disecar el cerebro','Dissect the brain'],['Toca cada giro, mira por dentro los núcleos, el hipotálamo, el cerebelo y las arterias, y sigue una orden hasta la mano.','Tap each gyrus, look inside at the nuclei, hypothalamus, cerebellum and arteries, and follow a command to the hand.'],()=>dscOpen('cerebro'),1]);
 const j=XPL_ESC.findIndex(e=>e[0]==='sinapsis');XPL_ESC.splice(j,0,['disecar_sinapsis','neuro',['Disecar la neurona y la sinapsis','Dissect the neuron and the synapse'],['Todos los tipos de sinapsis, el impulso nervioso y los neurotransmisores. Toca, separa y corta; con examen.','Every type of synapse, the nerve impulse and the neurotransmitters. Tap, separate and cut; with a quiz.'],()=>dscOpen('sinapsis'),1]);
 /* la neurona y la sinapsis 3D llevan al órgano que se diseca */const pon=(id,v)=>{const f=document.getElementById(id);if(!f)return;let b=f.querySelector('.dsx');if(!b){b=document.createElement('button');b.type='button';b.className='btn dsx';b.style.cssText='position:absolute;left:0;bottom:4px;pointer-events:auto';b.onclick=()=>{f.hidden=true;dscOpen('sinapsis',v);};f.append(b);}b.textContent=TL('Disecar pieza a pieza','Dissect part by part');};
 const ns=neuronaShow,ss=sinapsisShow;neuronaShow=function(){const r=ns.apply(this,arguments);pon('neuFrame','ne');return r;};sinapsisShow=function(){const r=ss.apply(this,arguments);pon('sinFrame','ad');return r;};}
/* ◆ fin de disecar */
