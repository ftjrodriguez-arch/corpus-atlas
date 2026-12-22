/* ◆ Fase 1 · tres propuestas de diseño sobre el modelo y las funciones reales. a = sala, b = lámina, c = color. */
(()=>{
const D=(/[?&]d=([abc])/.exec(location.search)||[])[1];const B=document.body;if(!D){ppPortada();return;}
const ph=()=>innerWidth<760,calm=matchMedia('(prefers-reduced-motion: reduce)').matches;
const T=(es,en)=>TL(es,en);
const P={st:'carga',off:[0,0],stage:2,sys:'mus',sel:[],iso:false,more:false,fuera:false,tr:false,lab:[],cic:0};window.__pp=P;
/* ── capas: las de la disección de la app, con los órganos en su sitio ── */
DIS.splice(6,0,{n:'Órganos',s:'Órg.',t:'Sin la caja torácica: pulmones, corazón, hígado, tubo digestivo y riñones en su sitio.',on:{oseo:1,respiratorio:1,digestivo:1,urinario:1,endocrino:1,arterial:1,venoso:1},flt:{oseo:/^(?!.*(\brib\b|\bribs\b|sternum|manubrium|xiphoid|costal|clavicle|scapula)).*$/i,digestivo:/^(?!.*(omentum|mesentery|mesocolon)).*$/i},dep:[]});
const CORTO=[['Piel','Skin'],['Fascias','Fascia'],['Músculo superficial','Superficial muscle'],['Músculo intermedio','Middle muscle'],['Músculo profundo','Deep muscle'],['Vasos y nervios','Vessels and nerves'],['Órganos','Organs'],['Ligamentos','Ligaments'],['Hueso','Bone']];
const FRASE=[['La superficie del cuerpo.','The surface of the body.'],['Láminas que envuelven y separan los músculos.','Sheets that wrap and separate the muscles.'],['El primer plano, con sus tendones.','The first layer, with its tendons.'],['Lo que aparece al retirar el primer plano.','What appears once the first layer is removed.'],['Los músculos pegados al hueso.','The muscles that lie against the bone.'],['Arterias, venas y nervios sobre el esqueleto.','Arteries, veins and nerves on the skeleton.'],['Las vísceras, sin la caja torácica delante.','The viscera, without the rib cage in front.'],['Cápsulas, ligamentos y discos.','Capsules, ligaments and discs.'],['El esqueleto completo.','The complete skeleton.']];
/* ── sistemas de la propuesta C: cada uno con su fondo ── */
const SI=[['mus',['Músculos','Muscles'],'#f0b429','#1d1503',2,'#e2a51d'],['hue',['Huesos','Bones'],'#1f45c4','#ffffff',8,'#2a51d0'],['lig',['Ligamentos','Ligaments'],'#c9402c','#ffffff',7,'#e9ddcf'],['vas',['Vasos y nervios','Vessels and nerves'],'#f4c3b6','#3a0f12',5,'#f7e6df'],['org',['Órganos','Organs'],'#86cdb6','#0b2a22',6,'#e8f3ee'],['pie',['Piel','Skin'],'#4b2f8f','#ffffff',0,'#5a3da0']];
const siDe=i=>[ 'pie','pie','mus','mus','mus','vas','org','lig','hue'][i];const Sx=()=>SI.find(s=>s[0]===P.sys);
const DIM=()=>D==='a'?'4b545c':D==='b'?'dfe1dc':Sx()[5].slice(1);
const etapaDe=c=>{const k=BS(c.sys);if(k==='muscular')return {s:2,i:3,p:4}[EX.dep[c.id]]||2;return {piel:0,fascia:1,oseo:8,articular:7,bolsas:7,arterial:5,venoso:5,nervioso_periferico:5}[k]??6;};
/* ── interfaz ── */
const U=document.createElement('div');U.id='pp';B.appendChild(U);
const IC={lupa:'<svg viewBox="0 0 24 24"><circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5 21 21"/></svg>',x:'<svg viewBox="0 0 24 24"><path d="M5 5l14 14M19 5 5 19"/></svg>',mas:'<svg viewBox="0 0 24 24"><path d="M4 8h16M4 16h16"/><circle cx="9" cy="8" r="2.4"/><circle cx="15" cy="16" r="2.4"/></svg>',ant:'<svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg>',sig:'<svg viewBox="0 0 24 24"><path d="M9 5l7 7-7 7"/></svg>'};
const LEMA={a:['El cuerpo humano, capa a capa.','The human body, layer by layer.'],b:['Un atlas de anatomía que se puede girar.','An anatomy atlas you can turn.'],c:['Toca un color y entra en el cuerpo.','Pick a colour and step inside the body.']}[D];
const rom=['I','II','III','IV','V','VI','VII','VIII','IX'];
U.innerHTML=`
<div class="pp-lab" aria-hidden="true"><svg></svg></div><div class="pp-labs"></div>
<div class="pp-top"><button class="pp-marca" data-p="inicio">Corpus Atlas</button>
 <nav class="pp-nav">${[['exp','Explorar','Explore'],['apr','Aprender','Learn'],['tra','Tráileres','Trailers']].map(n=>`<button data-p="${n[0]}">${T(n[1],n[2])}</button>`).join('')}</nav>
 <div class="pp-acc"><button class="pp-ic" data-p="buscar" aria-label="${T('Buscar una estructura','Search a structure')}">${IC.lupa}<span>${T('Buscar','Search')}</span></button><button class="pp-ic" data-p="vista" aria-expanded="false" aria-label="${T('Vista y cuerpo','View and body')}">${IC.mas}<span>${T('Vista','View')}</span></button></div></div>
<section class="pp-ini"><h1>${T(...LEMA)}</h1><div><button class="pp-b1" data-p="exp">${T('Explorar el cuerpo','Explore the body')}</button><button class="pp-b2" data-p="tra">${T('Ver un tráiler','Watch a trailer')}</button></div></section>
<section class="pp-capas"></section>
<section class="pp-fic" aria-live="polite"></section>
<section class="pp-lista"></section>
<div class="pp-vista" hidden></div>
<div class="pp-bus" hidden><div><label>${IC.lupa}<input type="search" autocomplete="off" spellcheck="false" placeholder="${T('Bíceps, fémur, nervio mediano…','Biceps, femur, median nerve…')}" aria-label="${T('Buscar una estructura','Search a structure')}"><button data-p="cerrarBus" aria-label="${T('Cerrar','Close')}">${IC.x}</button></label><ul></ul></div></div>
<p class="pp-car">${T('Preparando el cuerpo…','Preparing the body…')}</p>`;
const q=s=>U.querySelector(s);
const volver=document.createElement('button');volver.id='ppVolver';volver.hidden=true;volver.textContent=T('← Volver a la propuesta','← Back to the proposal');volver.onclick=()=>ppVuelve();B.appendChild(volver);
/* ── estado de pantalla ── */
function est(s){P.st=s;B.dataset.pp=s;U.querySelectorAll('.pp-nav button').forEach(b=>b.toggleAttribute('aria-current',{ini:'',exp:'exp',fic:'exp',apr:'apr',tra:'tra'}[s]===b.dataset.p));q('.pp-vista').hidden=true;DRAW.force=true;}
/* zona libre de la pantalla para el cuerpo */
function libre(){const W=stage.clientWidth,H=stage.clientHeight,m=ph(),s=P.st;let r=[0,0,W,H];
  const tr=document.getElementById('amTr');if(tr){const a=tr.querySelector('.top').getBoundingClientRect(),b=tr.querySelector('.bot').getBoundingClientRect();return [0,a.bottom,W,b.top];}
  if(D==='a'){if(s==='ini')r=m?[0,60,W,H-250]:[W*.3,40,W,H];else if(s==='exp')r=m?[0,64,W-60,H-80]:[0,72,W-120,H-24];else if(s==='fic')r=m?[0,60,W-20,H*.52]:[W*.36,60,W-130,H-40];}
  if(D==='b'){if(s==='ini')r=m?[0,190,W,H-150]:[W*.42,56,W-60,H-36];else if(s==='exp')r=m?[88,150,W-88,H-84]:[W*.3,64,W-W*.24,H-36];else if(s==='fic')r=m?[0,60,W,H*.5]:[60,64,W-440,H-36];}
  if(D==='c'){if(s==='ini')r=m?[0,40,W,H-210]:[W*.5,0,W,H];else if(s==='exp')r=m?[0,130,W,H-152]:[250,30,W-30,H-30];else if(s==='fic')r=m?[0,60,W,H*.46]:[250,40,W-470,H-40];}
  return r;}
fitNow=function(c,hx,hy,o){o=o||{};const r=libre(),W=Math.max(80,r[2]-r[0]),H=Math.max(80,r[3]-r[1]),f=(stage.clientHeight/2)/Math.tan(camera.fov*Math.PI/360),kf=o.kf||.37;
  orb.T.tgt.copy(c);orb.T.r=Math.min(12,Math.max(o.dmin||.2,hx*f/(kf*W),hy*f/(kf*H)));};
const vo0=viewOffset;viewOffset=function(){if(P.fuera)return vo0();const W=stage.clientWidth,H=stage.clientHeight;if(W&&H)camera.setViewOffset(W,H,-P.off[0],-P.off[1],W,H);};
const fit0=fitNow;
/* cuerpo entero o, en el inicio, de cerca */
function cuerpo(){const m=ph(),W=P.st==='ini';if(W&&D==='a')return fitSoon(new V3(0,m?1.2:1.17,0),.34,m?.56:.54,0,{kf:.5});
  if(W&&D==='c')return fitSoon(new V3(0,m?1.12:1.2,0),.3,m?.52:.47,0,{kf:.5});
  fitSoon(new V3(0,.875,0),.36,.875,0,{kf:.485});}
/* ── atenuar lo demás: arcilla lisa; la estructura elegida conserva su color ── */
const rs0=refreshState;const SELC=c=>{const k=BS(c.sys);return D==='b'?({oseo:'c9964a',articular:'4f86b8',fascia:'b88a4e'}[k]):D==='c'&&P.sys==='lig'?'2f6fd0':D==='c'&&P.sys==='mus'?'':null;};
refreshState=function(m){const u=m.userData;if(P.fuera||AM.on)return rs0(m);let st;if(P.sel.length){if(P.sel.includes(m)){const h=SELC(u.c);st=h?'pc'+h:'';}else st='pc'+DIM();}else st=D==='c'&&P.st!=='x'&&BS(u.sys)==='oseo'&&(P.sys==='vas'||P.sys==='org')?'pc'+Sx()[5].slice(1):'';if(st!==u.state)setState(m,st);};
const todos=()=>{for(const m of meshes)refreshState(m);DRAW.force=true;};
/* las piezas que llegan más tarde también toman su estado */
let nM=0;
/* ── selección ── */
const base=c=>(CAT[c.id]?CAT[c.id][2]:c.es).split(',')[0].trim();
const sel0=select;select=function(m,pt){if(P.fuera||AM.on||P.tr)return sel0(m,pt);if(!INFO_REQ)loadInfoMain();if(!m){if(P.st==='fic')cerrar();else P.sel=[];return;}if(P.st==='ini')return entrar();elegir(m);};
const ri0=renderInfo;renderInfo=function(){try{ri0();}catch(e){}if(P.sel.length)ficha();};
function elegir(m){const c=m.userData.c,b=base(c);P.iso=false;isoSet=null;selected={m,local:new V3()};
  P.sel=BS(c.sys)==='muscular'?meshes.filter(x=>x.userData.sys===m.userData.sys&&(x.userData.c.side||'')===(c.side||'')&&base(x.userData.c)===b&&!x.userData.c.ins):[m];if(!P.sel.includes(m))P.sel=[m];
  P.more=false;est('fic');todos();ficha();encuadra();}
function lado(){const b=new THREE.Box3();P.sel.forEach(m=>{m.updateMatrixWorld(true);b.expandByObject(m);});const c=b.getCenter(new V3());/* mira la pieza desde fuera del cuerpo */const a=Math.atan2(c.x*1.15,c.z+.02+(Math.abs(c.z)<.03?.06:0));return a;}
function encuadra(){const a=lado();let d=a-orb.th;d=Math.atan2(Math.sin(d),Math.cos(d));orb.T.th=orb.th+d;orb.T.ph=1.42;FIT_USER=false;fitMeshes(P.sel);}
function cerrar(){P.sel=[];P.iso=false;isoSet=null;isoOnly=false;selected=null;applySystems();est('exp');todos();cuerpo();}
function aislar(){P.iso=!P.iso;isoSet=P.iso?new Set(P.sel.map(m=>m.userData.c.id)):null;isoOnly=false;applySystems();todos();ficha();}
/* ── ficha corta ── */
function datos(){const m=P.sel[0],c=entry(m.userData.c.id)||m.userData.c,f=infoFor(m.userData.c),d=f?f.d:null;
  const fx=d&&(d.accion||d.funcion||d.descripcion||d.une),iv=d&&(d.inervacion||(BS(c.sys).startsWith('nervioso')?d.territorio:null));
  const ex=d?[['origen','Origen','Origin'],['insercion','Inserción','Insertion'],['articula','Se articula con','Articulates with'],['articulacion','Articulación','Joint'],['irrigacion','Irrigación','Blood supply'],['destino','Destino','Ends in'],['territorio','Territorio','Territory'],['clinica','En la clínica','In practice']].filter(k=>d[k[0]]&&d[k[0]]!==iv).map(k=>[T(k[1],k[2]),d[k[0]]]):[];
  const n=P.sel.length>1?(LANG==='es'?base(c):c.es.split(',')[0]):c.es;return {n,la:P.sel.length>1?'':(d&&d.la)||c.la,lado:c.side,fx,iv,ex,esp:!INFO_READY,cab:P.sel.length>1?P.sel.map(x=>{const e=entry(x.userData.c.id).es.split(',').slice(1).join(',').trim();return e;}).filter(Boolean):[]};}
const may=s=>s?s[0].toUpperCase()+s.slice(1):s;
function ficha(){if(!P.sel.length)return;const d=datos(),e=q('.pp-fic');e.classList.toggle('mas',P.more);
  const cap=P.more?999:ph()?110:190,rec=s=>{if(!s||s.length<=cap)return s;const p=s.split(/(?<=[;.])\s/);let o='';for(const x of p){if((o+x).length>cap&&o)break;o+=(o?' ':'')+x;}return o.replace(/[;,]$/,'.');};
  e.innerHTML=`<button class="pp-x" data-p="cerrar" aria-label="${T('Cerrar la ficha','Close')}">${IC.x}</button>
  <h2>${esc(may(d.n.replace(/^Músculos? /,'')))}</h2><p class="pp-la">${esc([d.la,d.lado].filter(Boolean).join(' · ')||d.cab.join(' · '))}</p>
  <dl>${d.fx?`<div><dt>${T('Función','Function')}</dt><dd>${esc(rec(d.fx))}</dd></div>`:''}${d.iv?`<div><dt>${T('Inervación','Innervation')}</dt><dd>${esc(rec(d.iv))}</dd></div>`:''}${d.esp?`<div><dd>…</dd></div>`:!d.fx&&!d.iv?`<div><dd>${T('Todavía no hay ficha de esta estructura.','No entry for this structure yet.')}</dd></div>`:''}${P.more?d.ex.map(x=>`<div><dt>${esc(x[0])}</dt><dd>${esc(x[1])}</dd></div>`).join(''):''}</dl>
  <div class="pp-ba"><button class="pp-b1" data-p="aislar" aria-pressed="${P.iso}">${P.iso?T('Ver todo','Show all'):T('Aislar','Isolate')}</button>${d.ex.length?`<button class="pp-b2" data-p="mas">${P.more?T('Ver menos','See less'):T('Ver más','See more')}</button>`:''}</div>`;}
/* ── capas: un solo sitio en cada propuesta ── */
function capas(){const e=q('.pp-capas'),i=P.stage;
  if(D==='a'){if(!e.firstChild){e.innerHTML=`<div class="pp-rail"><input type="range" min="0" max="8" step="1" aria-label="${T('Profundidad: de la piel al hueso','Depth: from skin to bone')}"><ol>${CORTO.map(c=>`<li>${T(...c)}</li>`).join('')}</ol></div>`;q('.pp-rail input').oninput=v=>etapa(+v.target.value);}
    const r=q('.pp-rail input');r.value=i;r.setAttribute('aria-valuetext',T(...CORTO[i]));q('.pp-rail').style.setProperty('--k',i/8);[...e.querySelectorAll('li')].forEach((l,k)=>l.toggleAttribute('data-on',k===i));}
  if(D==='b')e.innerHTML=`<p class="pp-nl">${T('Lámina','Plate')} ${rom[i]}</p><h2>${T(...CORTO[i])}</h2><p class="pp-fr">${T(...FRASE[i])}</p><div class="pp-pg"><button data-p="ant" ${i?'':'disabled'} aria-label="${T('Lámina anterior','Previous plate')}">${IC.ant}</button><span>${i+1} / 9</span><button data-p="sig" ${i<8?'':'disabled'} aria-label="${T('Lámina siguiente','Next plate')}">${IC.sig}</button></div>`;
  if(D==='c'){e.innerHTML=SI.map(s=>`<button data-s="${s[0]}" aria-pressed="${P.sys===s[0]}" style="--c:${s[2]};--t:${s[3]}"><span>${T(...s[1])}</span></button>`).join('');const s=Sx();B.style.setProperty('--fondo',s[2]);B.style.setProperty('--tinta',s[3]);B.classList.toggle('pp-osc',s[3]==='#ffffff');}}
function etapa(i,quieto){i=Math.max(0,Math.min(8,i));P.stage=i;if(D==='c'&&siDe(i)!==P.sys)P.sys=siDe(i);if(P.sel.length&&!quieto){P.sel=[];P.iso=false;selected=null;est('exp');cuerpo();}setDissection(i);capas();todos();P.lab=[];P.lt=0;}
/* ── ir a una estructura desde el buscador ── */
async function ir(id){let c=entry(id);if(!c)return;if(c.side){const r=Object.values(CAT).find(r=>r[1]===c.en&&r[5]==='derecho'&&r[4]===c.sys&&r[6]===c.ins);if(r)c=entry(r[0]);}
  q('.pp-bus').hidden=true;etapa(etapaDe(c),true);await loadSys(c.sys);SYS[c.sys].on=true;applySystems();const m=findMesh(c.id);if(m)elegir(m);}
function busca(t){const k=norm(t.trim()),ul=q('.pp-bus ul');let r=[];
  if(k.length<2)r=['Bíceps braquial','Fémur','Corazón','Nervio mediano','Diafragma'].map(n=>{const x=busca1(norm(n))[0];return x;}).filter(Boolean);else r=busca1(k);
  ul.innerHTML=r.slice(0,ph()?6:7).map(x=>`<li><button data-id="${x.id}"><b>${esc(may(x.n))}</b><small>${esc(T(...CORTO[etapaDe(entry(x.id))]))}</small></button></li>`).join('')||`<li class="pp-no">${T('No encuentro ese nombre. Prueba con otro o en latín.','No match. Try another name or Latin.')}</li>`;}
function busca1(k){const seen=new Set(),o=[];const ORD={muscular:0,oseo:1,articular:2,nervioso_periferico:3,arterial:4,venoso:5};
  for(const r of SEARCH){const c=r.c;if(c[4]==='insercion'||!sexOk(c[4])||!r.k.includes(k))continue;const n=(LANG==='es'?c[2]:nameL(c)).replace(/^Músculos? /i,''),nb=c[4]==='muscular'?n.split(',')[0]:n,kk=nb+c[4];if(seen.has(kk))continue;seen.add(kk);const e=norm(nb);o.push({id:c[0],n:nb,p:(e===k?0:e.startsWith(k)?1:e.includes(' '+k)?2:3)*10+(ORD[c[4]]??6)+e.length/200});}
  return o.sort((a,b)=>a.p-b.p);}
/* ── Aprender y Tráileres ── */
const ARTN=()=>XPL_ESC.filter(e=>e[0].startsWith('art_'));
function lista(k){const e=q('.pp-lista');est(k);const tra=k==='tra',L=tra?ARTN():XPL_ESC.filter(x=>x[1]!=='art'),ar=Object.fromEntries(XPL_AREAS.map(a=>[a[0],T(a[1],a[2])]));
  e.innerHTML=`<div class="pp-li"><h2>${tra?T('Tráileres','Trailers'):T('Aprender','Learn')}</h2><p>${tra?T('Cada articulación, en menos de un minuto.','Each joint in under a minute.'):T('Escenas que se pueden tocar, del encéfalo a la nefrona.','Scenes you can handle, from the brain to the nephron.')}</p><div class="pp-g ${k}">${L.map((x,i)=>`<button data-esc="${x[0]}" style="--c:${SI[i%6][2]};--t:${SI[i%6][3]}"><i><img loading="lazy" alt="" src="${tra?'img/explorar/'+x[0]+'.webp':'img/explorar/'+x[0]+'.webp'}"></i><b>${esc(T(...x[2]))}</b><small>${tra?esc(T(...x[3])):esc(ar[x[1]])}</small></button>`).join('')}</div></div>`;e.scrollTop=0;}
async function trailer(id){P.tr=true;P.sel=[];B.classList.add('pp-tr');try{await amStart(id.slice(4),true);}catch(e){}if(!AM.tr)ppFinTr();}
function ppFinTr(){P.tr=false;try{amStop();}catch(e){}B.classList.remove('pp-tr');etapa(P.stage,true);lista('tra');}
function fuera(id){const x=XPL_ESC.find(e=>e[0]===id);P.fuera=true;P.sel=[];todos();B.classList.remove('pp','pp-'+D);volver.hidden=false;B.classList.remove('wopen');$('#welcome').hidden=true;resize();setTimeout(()=>x[4](),60);}
function ppVuelve(){xplCloseAll();P.fuera=false;volver.hidden=true;B.classList.add('pp','pp-'+D);resize();luz();etapa(P.stage,true);todos();lista('apr');}
/* ── vista ── */
function vista(){const e=q('.pp-vista');e.innerHTML=[['ant','De frente','Front'],['latd','De lado','Side'],['post','De espalda','Back']].map(v=>`<button data-v="${v[0]}">${T(v[1],v[2])}</button>`).join('')+'<hr>'+[['m','Hombre','Man'],['f','Mujer','Woman']].map(v=>`<button data-b="${v[0]}" aria-pressed="${BODY===v[0]}">${T(v[1],v[2])}</button>`).join('');}
/* ── entradas ── */
function entrar(){est('exp');P.sel=[];todos();cuerpo();}
function inicio(){P.sel=[];P.iso=false;isoSet=null;selected=null;est('ini');if(P.stage!==2)etapa(2,true);applySystems();todos();cuerpo();}
const AC={inicio,exp:()=>{if(P.sel.length)cerrar();else entrar();},apr:()=>lista('apr'),tra:()=>lista('tra'),cerrar,aislar,mas:()=>{P.more=!P.more;ficha();},ant:()=>etapa(P.stage-1),sig:()=>etapa(P.stage+1),
  buscar:()=>{q('.pp-bus').hidden=false;const i=q('.pp-bus input');i.value='';busca('');i.focus();},cerrarBus:()=>{q('.pp-bus').hidden=true;},vista:()=>{const e=q('.pp-vista');vista();e.hidden=!e.hidden;}};
U.addEventListener('click',e=>{const b=e.target.closest('button');if(!b){if(e.target.classList.contains('pp-bus'))AC.cerrarBus();return;}const d=b.dataset;
  if(d.p)AC[d.p]();else if(d.s){P.sys=d.s;if(P.st==='ini')est('exp');etapa(SI.find(s=>s[0]===d.s)[4]);cuerpo();}else if(d.id)ir(d.id);else if(d.esc)d.esc.startsWith('art_')?trailer(d.esc):fuera(d.esc);
  else if(d.v){setView(d.v);q('.pp-vista').hidden=true;if(P.st==='ini')entrar();}else if(d.b){setBody(d.b);P.sel=[];etapa(P.stage,true);q('.pp-vista').hidden=true;if(P.st==='fic')cerrar();}else if(d.l){const m=findMesh(d.l);if(m)elegir(m);}});
q('.pp-bus input').addEventListener('input',e=>busca(e.target.value));q('.pp-bus input').addEventListener('keydown',e=>{if(e.key==='Enter'){const b=q('.pp-bus li button');if(b)b.click();}});
document.addEventListener('keydown',e=>{if(e.key!=='Escape'||P.fuera||P.tr)return;if(!q('.pp-bus').hidden)AC.cerrarBus();else if(P.st==='fic')cerrar();else if(P.st!=='ini')inicio();});
/* ── propuesta B: rótulos con línea de guía a la pieza que se ve ── */
const ROT=[[/^(Frontal region|Deltoid region|Anterior region of thigh|Umbilical region|Presternal region)$/i],[/fascia lata|thoracolumbar|rectus sheath|flexor retinaculum|iliotibial|extensor retinac|plantar aponeurosis|palmar aponeurosis/i],
 [/^(Clavicular part of deltoid|Acromial part of deltoid|Sternocostal head of pectoralis major|Long head of biceps brachii|Rectus femoris|Sartorius|Tibialis anterior|Rectus abdominis|Brachioradialis|Vastus lateralis|Masseter|External (abdominal )?oblique)/i],[/^(Pectoralis minor|Brachialis|Vastus intermedius|Adductor longus|Internal oblique|Soleus|Rectus abdominis|Extensor digitorum longus|Internal (abdominal )?oblique|Coracobrachialis)/i],[/^(Subscapularis|Iliacus|Psoas major|Pronator quadratus|Adductor magnus|Transversus abdominis|Diaphragm|Obturator externus|Extensor hallucis longus|External intercostal)/i],
 [/^(Femoral artery|Brachial artery|Median nerve|Femoral nerve|Common carotid artery|Radial artery|Anterior tibial artery|Great saphenous vein|Ulnar nerve|Cephalic vein)/i],[/^(Liver|Stomach|Transverse colon|Urinary bladder|Trachea|Small intestine|Jejunum|Ileum|(Superior|Upper) lobe|Middle lobe|Thyroid gland|Descending colon|Ascending colon)/i],[/^(Patellar ligament|Anterior longitudinal ligament|Iliofemoral ligament|Interosseous membrane|Inguinal ligament|Coraco-?acromial|Pubic symphysis|Articular capsule of (shoulder|elbow|knee)|Anterior talofibular|Deltoid ligament|Medial collateral|Tibial collateral)/i],[/^(Clavicle|Humerus|Sternum|Body of sternum|Hip bone|Femur|Patella|Tibia|Radius|Scapula|Fibula|Mandible)$/i]];
const nd=new THREE.Vector2();
function rotulos(){if(D!=='b'||P.st!=='exp')return;const m=ph(),mx=4,rx=ROT[P.stage][0],W=stage.clientWidth,H=stage.clientHeight,v=new V3();const cand=[],vis=meshes.filter(x=>visNow(x)&&x.material.opacity>.3);
  for(const x of vis){if(x.userData.c.ins||!rx.test(x.userData.c.en))continue;const g=x.geometry;if(!g.boundingSphere)g.computeBoundingSphere();v.copy(g.boundingSphere.center).applyMatrix4(x.matrixWorld).project(camera);nd.set(v.x,v.y);ray.setFromCamera(nd,camera);const h=ray.intersectObjects(vis,false)[0];if(!h||h.object!==x)continue;
    const n=base(x.userData.c).replace(/^Músculos? /,'');cand.push({id:x.userData.c.id,n:may(LANG==='es'?n:entry(x.userData.c.id).es.split(',')[0]),w:h.object.worldToLocal(h.point.clone()),o:x,x:(v.x+1)/2*W,y:(1-v.y)/2*H});}
  const cx=(libre()[0]+libre()[2])/2,izq=[],der=[],seen=new Set();cand.sort((a,b)=>a.y-b.y);const min=m?44:60;
  for(const c of cand){if(seen.has(c.n))continue;const s=c.x<cx?izq:der;if(s.length&&c.y-s[s.length-1].y<min)continue;if(s.length>=mx/2)continue;seen.add(c.n);s.push(c);}
  P.lab=[...izq.map(c=>({...c,s:0})),...der.map(c=>({...c,s:1}))];q('.pp-labs').innerHTML=P.lab.map(l=>`<button data-l="${l.id}" class="s${l.s}">${esc(l.n)}</button>`).join('');q('.pp-lab svg').innerHTML=P.lab.map(()=>'<path/><circle r="2.2"/>').join('');P.lk='';}
function lineas(){if(D!=='b')return;const s=q('.pp-lab svg'),b=[...q('.pp-labs').children];if(P.st!=='exp'){if(b.length){q('.pp-labs').innerHTML='';s.innerHTML='';P.lab=[];}return;}
  const W=stage.clientWidth,H=stage.clientHeight,r=libre(),m=ph(),v=new V3();P.lab.forEach((l,i)=>{v.copy(l.w).applyMatrix4(l.o.matrixWorld).project(camera);const x=(v.x+1)/2*W,y=(1-v.y)/2*H;
    const ex=l.s?(m?W-10:r[2]+6):(m?10:r[0]-6),y0=l.y;const p=s.children[i*2],c=s.children[i*2+1];b[i].style.top=y0+'px';if(l.s){b[i].style.left=m?'auto':ex+'px';b[i].style.right=m?'10px':'auto';}else{b[i].style.right=m?'auto':(W-ex)+'px';b[i].style.left=m?'10px':'auto';}
    const bw=b[i].offsetWidth,a=m?(l.s?W-10-bw-4:10+bw+4):ex+(l.s?-6:6),k=l.s?-18:18;p.setAttribute('d',`M${a} ${y0}H${a+k}L${x} ${y}`);c.setAttribute('cx',x);c.setAttribute('cy',y);});}
/* ── luz y fondo de cada propuesta ── */
function luz(){try{setStudio(D==='a');}catch(e){}const h=(l,c,i)=>{l.color.set(c);l.intensity=i;};
  if(D==='a'){h(key,0xfff1e2,1.9);h(rim,0xbcd6ff,1.5);h(rim2,0xffd2b0,.9);h(fill,0xffe3d0,.1);renderer.toneMappingExposure=1.02;}
  if(D==='b'){h(key,0xffffff,.95);h(rim,0xffffff,.35);h(rim2,0xffffff,.2);h(fill,0xffffff,.5);renderer.toneMappingExposure=1.12;}
  if(D==='c'){h(key,0xfff4e4,1.15);h(rim,0xffffff,.9);h(rim2,0xffffff,.6);h(fill,0xfff0e0,.45);renderer.toneMappingExposure=1.12;}{const f=scene.children.find(o=>o.isMesh&&o.geometry.type==='PlaneGeometry'&&o.renderOrder===-1);if(f)f.material.opacity=D==='a'?1:D==='b'?.42:.7;}DRAW.force=true;}
/* ── reloj propio ── */
let tl=performance.now(),qui=0,lx='';
function tic(now){requestAnimationFrame(tic);const dt=Math.min(.05,(now-tl)/1000);tl=now;if(P.fuera)return;
  if(P.tr&&AM.on&&!AM.tr&&!AM.rec){if(P.trv)ppFinTr();}P.trv=!!AM.tr;
  if(meshes.length!==nM){nM=meshes.length;todos();}
  const r=libre(),W=stage.clientWidth,H=stage.clientHeight,tx=(r[0]+r[2])/2-W/2,ty=(r[1]+r[3])/2-H/2,a=1-Math.exp(-dt*7);const dx=tx-P.off[0],dy=ty-P.off[1];
  if(Math.abs(dx)+Math.abs(dy)>.3){P.off[0]+=dx*a;P.off[1]+=dy*a;viewOffset();DRAW.force=true;}
  if(P.st==='ini'&&!calm&&!ptrs.size){orb.T.th+=dt*.14;DRAW.force=true;}
  if(D==='b'&&P.st==='exp'){const k=[orb.r,orb.th,orb.ph,P.stage,nM].map(x=>x.toFixed(3)).join();const mv=k!==lx;lx=k;if(mv){qui=now;}else if(P.lk!==k&&now-qui>350&&!fading.length){rotulos();P.lk=k;}lineas();}else if(D==='b'){lineas();lx='';}
  }
requestAnimationFrame(tic);
/* ── arranque ── */
closeWelcome();openWelcome=function(){};toast=function(){};
(async()=>{while(!CAT_READY||!RIG)await new Promise(r=>setTimeout(r,60));if(BODY==='vh')setBody('m');setSheet&&(document.documentElement.style.setProperty('--sheet','0px'));luz();est('ini');P.stage=2;etapa(2,true);capas();if(D==='c')vista();
  cuerpo();orb.th=orb.T.th=-.5;orb.ph=orb.T.ph=1.45;P.off=[(libre()[0]+libre()[2])/2-stage.clientWidth/2,(libre()[1]+libre()[3])/2-stage.clientHeight/2];viewOffset();
  while(SYS.muscular.state!=='loaded'||SYS.oseo.state!=='loaded')await new Promise(r=>setTimeout(r,80));orb.r=orb.T.r*1.25;todos();luz();B.classList.remove('pp-carga');P.listo=performance.now();loadInfoMain();})();
})();
/* portada: las tres propuestas para abrir */
function ppPortada(){const d=document.createElement('main');d.id='ppPort';d.innerHTML=`<h1>Tres propuestas para Corpus Atlas</h1><p>Ábrelas y úsalas: el modelo, el buscador, las fichas y los tráileres funcionan. Elige una, o di qué tomarías de cada una.</p><div>${[['a','A · Sala','Oscura, como un tráiler. Una sola barra baja de la piel al hueso.'],['b','B · Lámina','Papel claro y rótulos con línea, como un atlas impreso que se gira.'],['c','C · Color','Cada sistema tiene su color y llena la pantalla.']].map(x=>`<a href="?d=${x[0]}"><img src="propuestas/img/portada-${x[0]}.webp" alt=""><b>${x[1]}</b><span>${x[2]}</span></a>`).join('')}</div>`;document.body.appendChild(d);document.body.classList.remove('pp-carga');}
