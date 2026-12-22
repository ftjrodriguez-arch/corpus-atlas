/* ◆ arreglos del repaso de módulos (escenas y recorridos en el teléfono, leyendas) */
/* ───── Escenas al microscopio en el teléfono ─────
   La hoja inferior tapaba el botón «Cerrar». Mientras hay una escena abierta fuera de un recorrido, la hoja se retira;
   vuelve al cerrarla. Al tocar otra pestaña o pulsar Escape la escena se cierra sola. */
const MICRO_FR=['acinoFrame','embFrame','neuFrame','sinFrame','conFrame','nefFrame','audFrame','digFrame','ostFrame','broFrame'];
function microAbierta(){return MICRO_FR.map(i=>document.getElementById(i)).filter(f=>f&&!f.hidden&&!f.classList.contains('min'));}
function microCierra(){for(const i of MICRO_FR){const f=document.getElementById(i);if(f)f.hidden=true;}}
{const st=document.getElementById('stage'),vistos=new WeakSet();
  const s=document.createElement('style');s.id='v174arr';s.textContent='@media (max-width:879px){body.micro-on:not(.phy-on) #panel,body.micro-on:not(.phy-on) #actbar{display:none!important}}';document.head.appendChild(s);
  const upd=()=>document.body.classList.toggle('micro-on',microAbierta().length>0);
  const mo=new MutationObserver(upd);
  const mira=()=>{for(const i of MICRO_FR){const f=document.getElementById(i);if(f&&!vistos.has(f)){vistos.add(f);mo.observe(f,{attributes:true,attributeFilter:['hidden','class']});upd();}}};
  if(st)new MutationObserver(mira).observe(st,{childList:true});mira();
  document.addEventListener('click',e=>{if(!PHY.on&&e.target.closest&&e.target.closest('#mnav'))microCierra();},true);
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!PHY.on)microCierra();});}
/* ───── Leyenda de los recorridos: solo ocupa lo que dibuja ─────
   Muchas leyendas son tres líneas en un lienzo de 540×320 que tapaba la cabeza y el tronco. Se mide lo dibujado
   (en una copia reducida, pocas veces) y se recorta el resto. El recuadro solo crece dentro de un mismo paso. */
const INS_R={paso:null,x:0,y:0,n:0,t:0,cv:null};
function insRecorta(){const c=document.getElementById('phyInset');if(!c)return;
  if(c.hidden||!c.classList.contains('huge')||c.classList.contains('mini')){if(c.style.clipPath)c.style.clipPath='';return;}
  const k=PHY_TOUR+'|'+PHY.step+'|'+LANG+'|'+c.width+'|'+c.height,now=performance.now();
  if(k!==INS_R.paso){INS_R.paso=k;INS_R.x=INS_R.y=0;INS_R.n=0;INS_R.t=0;}
  if(now-INS_R.t<(INS_R.n<12?250:2000)||!c.width||!c.height)return;INS_R.t=now;INS_R.n++;
  const W=Math.max(1,c.width>>2),H=Math.max(1,c.height>>2),q=INS_R.cv||(INS_R.cv=document.createElement('canvas'));q.width=W;q.height=H;
  const g=q.getContext('2d',{willReadFrequently:true});g.drawImage(c,0,0,W,H);const d=g.getImageData(0,0,W,H).data;
  const i0=(W*(H-2)+W-2)*4,b=[d[i0],d[i0+1],d[i0+2]];let mx=0,my=0;/* fondo: la esquina inferior derecha */
  for(let y=0;y<H;y++)for(let x=W-1;x>=0;x--){const i=(y*W+x)*4;if(Math.abs(d[i]-b[0])+Math.abs(d[i+1]-b[1])+Math.abs(d[i+2]-b[2])>14){if(x>mx)mx=x;my=y;break;}}
  if(!my)return;INS_R.x=Math.max(INS_R.x,(mx+4)/W);INS_R.y=Math.max(INS_R.y,(my+4)/H);
  const r=INS_R.x>.9?0:(1-INS_R.x)*100,ab=INS_R.y>.92?0:(1-INS_R.y)*100;
  c.style.clipPath=r||ab?`inset(0 ${r.toFixed(1)}% ${ab.toFixed(1)}% 0 round 12px)`:'';}

