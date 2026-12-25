// B12.5 · Prueba de aceptación de la escena de visión (ojo, retina por capas, vía visual con campos y reflejos pupilares). Mide en las mallas y en el estado de la app:
//  (a) 8 lesiones predefinidas × 2 lados: la esfera corta los haces que corresponde y el campo visual de cada ojo es el de PRO p. 478 (el campo sale de los haces cortados, no de una tabla);
//  (b) reflejos pupilares: tamaños de pupila directa y consensual según PRO pp. 480–481 (aferente, eferente, retroquiasmática, Argyll-Robertson, Horner);
//  (c) orientación: cámara desde arriba (th = π) y esquema 2D con D a la derecha, igual que el 3D;
//  (d) pupila deformada por vértices: el agujero del iris mide lo pedido, el borde exterior no se mueve y al cerrar la malla vuelve a su forma;
//  (e) retina por capas: 12 láminas apiladas sin huecos ni solapes, fóvea con las capas internas adelgazadas, 7 células, sin primitivas;
//  (f) rótulos: cada uno sobre un vértice visible (nada lo tapa) de su pieza y sin pisarse, en los cuatro modos;
//  (g) cierre limpio (sin piezas v/y, sin panel, iris restaurado) y sin errores de página.
// Uso (desde la raíz): python -m http.server 8991 &  NODE_PATH=<node_modules con playwright> node tools/pruebas/vision.js http://localhost:8991/index.html [salida.json]
const {chromium}=require('playwright');const {entrar}=require('./comun_inicio.js');const fs=require('fs');
const url=(process.argv[2]||'http://localhost:8991/index.html')+'?qa';
(async()=>{const b=await chromium.launch({args:['--use-angle=d3d11','--ignore-gpu-blocklist','--enable-gpu']});const p=await b.newPage({viewport:{width:1360,height:860},locale:'es-ES'});const errs=[];p.on('pageerror',e=>errs.push(e.message));
 await p.goto(url);await p.waitForFunction(()=>window.__qa&&__qa.ready&&__corpus.meshes.length>500,null,{timeout:180000});await entrar(p);
 await p.evaluate(()=>{const x=document.querySelector('#welcome');if(x)x.hidden=true;document.body.classList.remove('wopen');});
 const ev=s=>p.evaluate(s=>__qa.ev(s),s);const w=ms=>new Promise(r=>setTimeout(r,ms));
 const ok=[];const t=(nom,c,det)=>{ok.push([c,nom,det]);console.log((c?'✔ ':'✘ ')+nom+(det?'  '+det:''));};
 await ev("setLang('es')");await w(500);
 const rest0=JSON.parse(await ev("JSON.stringify((()=>{loadSys('nervioso_central');return 1})())"));await w(2500);
 await ev("visOpen()");await p.waitForFunction(()=>__qa.ev('VIS.on&&!!document.getElementById("visPanel")&&VIS.p&&VIS.mode'),null,{timeout:120000});await w(3000);
 // ---- (a) campos visuales ----
 const Q=['N-sup','N-inf','T-sup','T-inf'],ALL=Q,NAS=['N-sup','N-inf'],TEM=['T-sup','T-inf'];
 const esp=(k,H)=>{const O=H==='D'?'I':'D',m={D:[],I:[]};
   if(k==='nop'){m[H]=ALL;return m;} if(k==='qui'){m.D=TEM;m.I=TEM;return m;}
   const hemi=(sel)=>{m[H]=sel.map(q=>'N-'+q);m[O]=sel.map(q=>'T-'+q);return m;};
   if(k==='cin'||k==='lgn'||k==='occ')return hemi(['sup','inf']);if(k==='mey')return hemi(['sup']);if(k==='par')return hemi(['inf']);if(k==='pol')return m;return m;};
 const R=JSON.parse(await ev(`JSON.stringify((()=>{const out=[];visMode('via');for(const P of VIS_PRE){for(const H of ['D','I']){if(P[0]==='qui'&&H==='I')continue;VIS.lado=H;visPreset(P[0]);const L=VIS.les,lost=visLost(L);out.push({k:P[0],H,D:[...lost.D].sort(),I:[...lost.I].sort(),mac:L.mac||'',n:L.cuts.length,hit:L.cuts.map(c=>c.p.lado+':'+c.p.R[c.b].nombre)});}}return out;})())`));
 for(const r of R){const e=esp(r.k,r.H),a=JSON.stringify(r.D)===JSON.stringify(e.D.slice().sort())&&JSON.stringify(r.I)===JSON.stringify(e.I.slice().sort());
   const mac=r.k==='occ'?r.mac==='sparing':r.k==='pol'?r.mac==='scotoma':r.mac==='';
   t(`(a) ${r.k} ${r.k==='qui'?'(centro)':r.H}: campo perdido OD=${JSON.stringify(r.D)} OI=${JSON.stringify(r.I)}`,a&&mac,a?'':'esperado OD='+JSON.stringify(e.D)+' OI='+JSON.stringify(e.I));}
 t('(a) 6 lesiones típicas distintas (nervio, quiasma, cintilla, Meyer, parietal, occipital) dan 6 campos distintos',new Set(R.filter(r=>r.H==='D'&&['nop','qui','cin','mey','par','occ'].includes(r.k)).map(r=>JSON.stringify([r.D,r.I,r.mac]))).size===6);
 // el texto del déficit viene de viaVisual: patrones
 const T=JSON.parse(await ev(`JSON.stringify((()=>{const o={};for(const k of ['qui','cin','mey','par','occ','pol','nop']){VIS.lado='D';visPreset(k);o[k]=document.querySelector('#visDef').textContent;}VIS.lado='I';visPreset('cin');o.cinI=document.querySelector('#visDef').textContent;return o;})())`));
 t('(a) quiasma: hemianopsia bitemporal',/bitemporal/.test(T.qui),T.qui.slice(0,160));
 t('(a) cintilla D: hemianopsia homónima izquierda; cintilla I: derecha',/homónima izquierda/.test(T.cin)&&/homónima derecha/.test(T.cinI));
 t('(a) Meyer D: cuadrantanopsia superior del lado contrario; parietal D: inferior',/superior/.test(T.mey)&&/inferior/.test(T.par));
 t('(a) occipital: respeto macular; polo: escotoma central hemianóptico homónimo',/Respeto macular/.test(T.occ)&&/Escotoma central hemianóptico homónimo/.test(T.pol));
 t('(a) nervio óptico D: ceguera del ojo derecho solamente',/Ceguera del ojo derecho/.test(T.nop)&&!/izquierdo/.test(T.nop.replace(/lado izquierdo|El déficit|izquierdo del paciente/g,'')));
 t('(a) lado de la lesión y lado del déficit separados en el recuadro',/Lado de la lesión/.test(T.cin)&&/Lado del déficit/.test(T.cin));
 // lesión libre: esfera en el nervio izquierdo
 const F=JSON.parse(await ev(`JSON.stringify((()=>{const n=visNearest([20,1600,38],20);visLesion(n,3);const l=visLost(VIS.les);return {D:[...l.D],I:[...l.I]};})())`));
 t('(a) lesión libre en el nervio óptico izquierdo: solo el ojo izquierdo, los 4 cuadrantes',F.D.length===0&&F.I.length===4,JSON.stringify(F));
 // gris solo más allá del corte
 const G=JSON.parse(await ev(`JSON.stringify((()=>{VIS.lado='D';visPreset('cin');const out={};for(const p of VIA.d.piezas){if(p.via!=='vis')continue;const m=byId[p.id],t=m.geometry.attributes.vtint,uv=m.geometry.userData.uv;let g=0,n=t.count,antes=0;for(let i=0;i<n;i++){if(t.array[i*4+3]===255&&t.array[i*4]===107){g++;const s=uv[i*2];if(s<.3)antes++;}}out[p.id]={g,n,antes};}return out;})())`));
 t('(a) cintilla D: el gris no aparece antes del quiasma y sí en los haces del hemisferio derecho',Object.values(G).every(x=>x.antes===0)&&Object.values(G).some(x=>x.g>0),JSON.stringify(G));

 // ---- (a1) el DIBUJO del campo visual (no solo visLost): lesión del hemisferio D → pérdida en la mitad IZQUIERDA del campo de ambos ojos (PRO p. 478 (3), (6), (7)) ----
 {const FS=JSON.parse(await ev(`JSON.stringify((()=>{visMode('via');const out={};const gris=(g,x,y)=>{const d=g.getImageData(Math.round(x),Math.round(y),1,1).data;return d[0]===75&&d[1]===85&&d[2]===99;};
   for(const k of ['cin','occ','pol']){for(const H of ['D','I']){VIS.lado=H;visPreset(k);visDrawField();const cv=VIS.cf,g=cv.getContext('2d'),W=cv.width,Hh=cv.height,R=Math.min((Hh-62)/2,W/4-12),cy=26+R,o=[];
     for(const cx of [W*.27,W*.73]){const dx=k==='pol'?R*.1:R*.5,dy=k==='pol'?-R*.08:-R*.4;o.push({izq:gris(g,cx-dx,cy+dy),der:gris(g,cx+dx,cy+dy)});}out[k+H]=o;}}
   VIS.les=null;VIS.pre='';visRefresh();return out;})())`));
  for(const k of ['cin','occ','pol']){const D=FS[k+'D'],I=FS[k+'I'];
   t(`(a1) dibujo del campo (${k}): lesión D → gris solo en la mitad izquierda de AMBOS círculos; lesión I → solo en la derecha`,D.every(c=>c.izq&&!c.der)&&I.every(c=>!c.izq&&c.der),JSON.stringify({D,I}));}}
 // ---- (a2) tocar la vía: en el esquema 2D y en el 3D ----
 {await ev("visMode('via');visPreset('')");await w(1500);
  const C=JSON.parse(await ev(`JSON.stringify((()=>{const r=VIS.cv.getBoundingClientRect(),v=VIS.vw,n=visRamas().find(b=>b.ojo==='D'&&b.bi===0),P=n.r.puntos[Math.floor(n.r.puntos.length*.15)];return {x:r.left+v.X(P[0])/VIS.cv.width*r.width,y:r.top+v.Y(P[2])/VIS.cv.height*r.height};})())`));
  await p.mouse.click(C.x,C.y);await w(800);
  const A=JSON.parse(await ev(`JSON.stringify((()=>{const l=visLost(VIS.les);return {D:l.D.size,I:l.I.size,pre:VIS.pre,txt:document.querySelector('#visDef').textContent.slice(0,700)};})())`));
  t('(a2) tocar el nervio óptico derecho en el esquema 2D: ceguera del ojo derecho solamente',A.D===4&&A.I===0&&/Ceguera del ojo derecho/.test(A.txt),JSON.stringify(A));
  const Q=JSON.parse(await ev(`JSON.stringify((()=>{visPreset('');const q=new V3(0,1.612,.0155).project(camera),r=stage.getBoundingClientRect();return {x:r.left+(q.x+1)/2*r.width,y:r.top+(1-q.y)/2*r.height};})())`));await w(500);
  await p.mouse.click(Q.x,Q.y);await w(900);
  const B=JSON.parse(await ev(`JSON.stringify((()=>{const l=VIS.les?visLost(VIS.les):null;return l?{D:[...l.D].sort(),I:[...l.I].sort(),r:VIS.les.r}:null;})())`));
  t('(a2) tocar el quiasma en el 3D: corta fibras que cruzan (hay pérdida en ambos ojos o en uno) y aparece el recuadro de déficit',!!B&&(B.D.length+B.I.length)>0,JSON.stringify(B));
  await ev("VIS.les=null;VIS.pre='';visRefresh()");}
 // ---- (c) orientación ----
 const O=JSON.parse(await ev(`JSON.stringify((()=>{visMode('via');visDrawVia();const v=VIS.vw;const a={thVia:+orb.th.toFixed(3),phVia:+orb.ph.toFixed(3),Xd:v.X(-30),Xi:v.X(30),Yant:v.Y(60),Ypos:v.Y(-60)};visMode('ojo');VIS.fv='sec';visScene();visCam();a.thOjo=+orb.th.toFixed(3);a.sec=sectLocalOn();VIS.fv='front';visScene();visCam();a.thFr=+orb.th.toFixed(3);a.sec2=sectLocalOn();return a;})())`));
 t('(c) vía: cámara desde arriba con la parte anterior hacia arriba (th = π) y esquema 2D con D a la derecha y anterior arriba',Math.abs(O.thVia-Math.PI)<.01&&O.phVia<.5&&O.Xd>O.Xi&&O.Yant<O.Ypos,JSON.stringify(O));
 t('(c) ojo: corte horizontal visto desde arriba (th = π, con corte); frente con th = 0 y sin corte',Math.abs(O.thOjo-Math.PI)<.01&&O.sec&&Math.abs(O.thFr)<.01&&!O.sec2);
 // ---- (d) pupila ----
 const D=JSON.parse(await ev(`JSON.stringify((()=>{const out={};const m=byId['n3398'];const rest=m.geometry.attributes.position.array.slice();const rad=(mm)=>{visIrisSet('D',mm);const P=m.geometry.attributes.position.array,r=VD.get(m).c;let a=1e9,z=0;for(let i=0;i<P.length;i+=3){const d=Math.hypot(P[i]-r[0],P[i+1]-r[1]);a=Math.min(a,d);z=Math.max(z,d);}return [+(a*2000).toFixed(2),+(z*2000).toFixed(2)];};
  out.r2=rad(2);out.r4=rad(4);out.r7=rad(7);out.rest=rest.length;out.p0=VD.get(m).rest.slice(0,9);return out;})())`));
 t('(d) la pupila mide lo pedido (2, 4 y 7 mm de diámetro) y el borde exterior del iris no se mueve',Math.abs(D.r2[0]-2)<.1&&Math.abs(D.r4[0]-4)<.1&&Math.abs(D.r7[0]-7)<.1&&Math.abs(D.r2[1]-D.r7[1])<.15,JSON.stringify([D.r2,D.r4,D.r7]));
 // ---- (e) retina ----
 const RT=JSON.parse(await ev(`JSON.stringify((()=>{visMode('retina');const o={capas:[],celulas:0,prim:0,fov:null};const P=VIS.ret.d.piezas;const cols=(m)=>{const V=viaVerts(m),h={};for(let i=0;i<V.length;i+=3){const k=Math.round(V[i]*1e5)+'|'+Math.round(V[i+2]*1e5);const q=h[k]||(h[k]=[1e9,-1e9]);q[0]=Math.min(q[0],V[i+1]);q[1]=Math.max(q[1],V[i+1]);}return h;};
  const C=P.filter(p=>p.tipo==='capa').map(p=>({p,h:cols(byId[p.id]),tri:byId[p.id].geometry.index.count/3}));o.celulas=P.filter(p=>p.tipo==='celula').length;
  const ks=Object.keys(C[0].h);let mx=0,solap=0;for(const k of ks){for(let i=0;i<C.length-1;i++){const a=C[i].h[k],b=C[i+1].h[k];if(!a||!b)continue;mx=Math.max(mx,Math.abs(a[1]-b[0])*1000);}}
  o.hueco=+mx.toFixed(4);o.n=C.length;o.tri=C.map(c=>c.tri);
  const fx=VIS.ret.d.centro[0]+VIS.ret.d.fovea_x,cz=VIS.ret.d.centro[2],kx=k=>Number(k.split('|')[0])/1e5*1000,kz=k=>Number(k.split('|')[1])/1e5*1000;const mid=ks.filter(k=>Math.abs(kz(k)-cz)<.05);const near=k=>Math.abs(kx(k)-fx);let kf=mid.reduce((a,b)=>near(b)<near(a)?b:a);let kn=mid.reduce((a,b)=>Math.abs(kx(b)-(VIS.ret.d.centro[0]-2.6))<Math.abs(kx(a)-(VIS.ret.d.centro[0]-2.6))?b:a);
  const th=(i,k)=>{const q=C[i].h[k];return q[1]-q[0];};o.gang={fov:+(th(9,kf)*1000).toFixed(3),nor:+(th(9,kn)*1000).toFixed(3)};o.nuc={fov:+(th(5,kf)*1000).toFixed(3),nor:+(th(5,kn)*1000).toFixed(3)};
  o.alt=C.map(c=>{const hs=Object.values(c.h);return +(Math.max(...hs.map(q=>q[1]))-Math.min(...hs.map(q=>q[1]))).toFixed(5)});return o;})())`));
 t('(e) 12 láminas apiladas (PRO p. 169 C: 10 capas + coroides + membrana de Bruch) y 7 células',RT.n===12&&RT.celulas===7,JSON.stringify([RT.n,RT.celulas]));
 t('(e) las capas se tocan sin huecos ni solapes (máx. diferencia entre el techo de una y el suelo de la siguiente en cada columna)',RT.hueco<0.002,'mm '+RT.hueco);
 t('(e) fóvea: la capa de células ganglionares se adelgaza al <25 % en el centro de la fóvea (PRO p. 169 E) y no en el resto',RT.gang.fov<.25*RT.gang.nor&&RT.gang.nor>0.1,JSON.stringify(RT.gang));
 t('(e) sin primitivas: cada lámina es una malla de >300 triángulos con superficie ondulada (no una caja)',RT.tri.every(x=>x>300)&&RT.alt.filter(a=>a>0).length>=8,JSON.stringify(RT.alt));
 // ---- (b) reflejos ----
 const RF=JSON.parse(await ev(`JSON.stringify((()=>{visMode('pupila');const out=[];const run=(rl,rls,luz,near)=>{VIS.rl=rl;VIS.rls=rls;VIS.luz=luz;VIS.near=near;const r=visReflex();out.push({rl,rls,luz,near,D:r.pup.D,I:r.pup.I});};
  run('','D','D',false);run('','D','I',false);run('','D','dark',false);run('','D','',false);
  run('opt','D','D',false);run('opt','D','I',false);run('opt','I','D',false);run('opt','I','I',false);
  run('eff','D','D',false);run('eff','D','I',false);run('eff','I','D',false);
  run('retro','D','D',false);run('retro','D','I',false);
  run('ar','D','D',false);run('ar','D','I',false);run('ar','D','',true);run('','D','',true);run('eff','D','',true);
  run('hor','D','dark',false);run('hor','D','D',false);run('hor','D','',false);return out;})())`));
 const f=(rl,rls,luz,near)=>RF.find(r=>r.rl===rl&&r.rls===rls&&r.luz===luz&&r.near===!!near);
 const cc=r=>r.D<=2.01&&r.I<=2.01,no=r=>r.D>2.5&&r.I>2.5;
 t('(b) normal: luz en un ojo contrae las dos pupilas (directa y consensual); oscuridad las dilata',cc(f('','D','D'))&&cc(f('','D','I'))&&f('','D','dark').D>4.5&&f('','D','dark').I>4.5);
 t('(b) nervio óptico D: luz en D no contrae ninguna pupila; luz en I contrae las dos (PRO p. 481 B)',no(f('opt','D','D'))&&cc(f('opt','D','I')));
 t('(b) nervio óptico I: luz en D contrae las dos; luz en I ninguna',cc(f('opt','I','D'))&&no(f('opt','I','I')));
 t('(b) eferencia D: se pierden la directa y la consensual de ese ojo; el otro ojo se contrae con luz en cualquiera',f('eff','D','D').D>2.5&&f('eff','D','D').I<=2.01&&f('eff','D','I').D>2.5&&f('eff','D','I').I<=2.01&&f('eff','I','D').I>2.5&&f('eff','I','D').D<=2.01);
 t('(b) lesión de radiación óptica o corteza: el reflejo luminoso se conserva (PRO p. 481 B)',cc(f('retro','D','D'))&&cc(f('retro','D','I')));
 t('(b) Argyll-Robertson: sin reacción a la luz y sí a la cercanía (PRO p. 480 A)',no(f('ar','D','D'))&&no(f('ar','D','I'))&&cc(f('ar','D','',true)));
 t('(b) Horner D: miosis que no se dilata en la oscuridad (anisocoria > 1 mm) y se contrae con luz (PRO p. 467 D)',f('hor','D','dark').D<=2.01&&f('hor','D','dark').I-f('hor','D','dark').D>1&&cc(f('hor','D','D')));
 t('(b) la cercanía contrae las pupilas (PRO p. 480 A) salvo la eferencia lesionada',cc(f('','D','',true))&&f('eff','D','',true).D>2.5&&f('eff','D','',true).I<=2.01);
 // ---- (b2) textos y citas de la revisión clínica (director-clinico, 2026-12-20) ----
 {const CT=JSON.parse(await ev(`JSON.stringify((()=>{visMode('pupila');const g=(rl,lado)=>{VIS.rl=rl;VIS.rls=lado;VIS.luz='D';VIS.near=false;return visReflex().txt.join(' ');};const o={eff:g('eff','D'),hor:g('hor','D'),ar:g('ar','D'),opt:g('opt','D')};o.tx=Object.values(VIS_TX).map(x=>x[0]+' '+x[1]).join(' ');o.nodes=(()=>{VIS.rl='';VIS.luz='D';visDrawReflex();return 1;})();return o;})())`));
  t('(b2) eferencia: pupila dilatada, sin reacción directa ni consensual de ese ojo, con cita (PRO p. 118; PRO p. 173; Gray p0927) y sin «[sin confirmar]»',/dilatada/.test(CT.eff)&&/directa ni consensual/.test(CT.eff)&&/PRO p\. 118/.test(CT.eff)&&/PRO p\. 173/.test(CT.eff)&&/Gray p0927/.test(CT.eff)&&!/sin confirmar/.test(CT.eff),CT.eff.slice(0,200));
  t('(b2) Horner: miosis ipsilateral, hendidura palpebral estrecha, anhidrosis de la cara (Gray p0957) y la discrepancia del párpado escrita (PRO p. 467 D sin ptosis / Gray p0957 ptosis parcial)',/ipsilateral/.test(CT.hor)&&/hendidura palpebral/.test(CT.hor)&&/anhidrosis/.test(CT.hor)&&/no hay ptosis/.test(CT.hor)&&/ptosis parcial/.test(CT.hor)&&/Gray p0957/.test(CT.hor)&&!/PRO p\. 166/.test(CT.hor),CT.hor.slice(0,200));
  t('(b2) Argyll-Robertson: fotomotor abolido y acomodación conservada con cita (PRO p. 480 A; Latarjet p0435), lateralidad y diámetros [sin confirmar]',/fotomotora/.test(CT.ar)&&/Latarjet p0435/.test(CT.ar)&&/PRO p\. 480 A/.test(CT.ar)&&/aterali[^\[]*\[sin confirmar\]/.test(CT.ar)&&/diámetros[^\[]*\[sin confirmar\]/.test(CT.ar),CT.ar.slice(0,220));
  t('(b2) fichas: sin «estasis papilar / presión intracraneal»; lente de 4 mm y mácula a 3–4 mm marcadas [sin confirmar]',!/estasis papilar|presión intracraneal|papilloedema|intracranial/.test(CT.tx)&&/4 mm[^\]]*sin confirmar/.test(CT.tx)&&/3–4 mm[^\]]*sin confirmar/.test(CT.tx));
  const PR=JSON.parse(await ev(`JSON.stringify((()=>{const src=visDrawReflex.toString();return {unico:src.includes('p:[.5,.44]')&&!src.includes('pD:[.3'),area:src.includes('Área pretectal')};})())`));
  t('(b2) el circuito tiene un solo «Área pretectal» que inerva ambos núcleos de Edinger-Westphal (no «Pretectal D/I»)',PR.unico&&PR.area,JSON.stringify(PR));
  const HC=JSON.parse(await ev(`JSON.stringify((()=>{const src=visDrawReflex.toString();return {vias:['Hipotálamo','Médula T1','Gg. cervical sup.','Plexo carotídeo','M. dilatador'].every(x=>src.includes(x)),marca:src.includes("mark('g'+s)")};})())`));
  t('(b2) Horner: el circuito dibuja la vía simpática (hipotálamo, médula T1, ganglio cervical superior, plexo carotídeo, dilatador) con el corte marcado',HC.vias&&HC.marca,JSON.stringify(HC));
  await ev("VIS.rl='';VIS.near=false;VIS.luz='D';visReflexApply(true);visRefresh()");}
 // ---- (e2) ojo en corte: retina translúcida, coroides propia, cámara anterior y «Cuerpo vítreo» sobre el vítreo ----
 {await ev("visMode('ojo');VIS.fv='sec';VIS.eye='D';visScene();visCam();visRefresh()");await w(1500);
  const EO=JSON.parse(await ev(`JSON.stringify((()=>{const E=visE(),st=k=>byId[E[k]].userData.ex,rs=visSecQ(),S=viaSlice(Object.values(E),1.5904),inside=(P,L)=>{let c=false;for(let i=0,j=L.length-1;i<L.length;j=i++){const a=L[i],b=L[j];if((a[1]>P[1])!==(b[1]>P[1])&&P[0]<(b[0]-a[0])*(P[1]-a[1])/(b[1]-a[1])+a[0])c=!c;}return c;};
    const ptIn=(k)=>{const c=rs[k+'c'];if(!c)return false;return (S[E[k]]||[]).some(L=>L.length>=5&&inside([c[0]/1000,c[2]/1000],L));};
    const labs=VIS.lab.map(L=>L.el.textContent);return {ret:st('ret'),ch:st('ch'),vit:st('vit'),ac:st('ac'),vitIn:ptIn('vit'),acIn:ptIn('ac'),labs,pt:VIS.lab.filter(L=>/vítreo/i.test(L.el.textContent)).map(L=>!!L.pt),orig:VIS_COL.ch[1]};})())`));
  t('(e2) retina fina y translúcida (estado «pt»), coroides con color propio (violeta, no rojo de músculo) y vítreo translúcido',/^pt/.test(EO.ret)&&/^pt8b5cf6$/.test(EO.ch)&&/^pt/.test(EO.vit),JSON.stringify([EO.ret,EO.ch,EO.vit]));
  t('(e2) rótulos de coroides y cámara anterior; «Cuerpo vítreo» apunta a un punto DENTRO del vítreo (y la cámara anterior, dentro de la suya)',EO.labs.some(x=>/coroides/i.test(x))&&EO.labs.some(x=>/cámara anterior/i.test(x))&&EO.pt[0]===true&&EO.vitIn&&EO.acIn,JSON.stringify({vitIn:EO.vitIn,acIn:EO.acIn,labs:EO.labs}));
  t('(e2) orientación en el 3D: rótulos «Anterior» y «Posterior» en el corte horizontal',EO.labs.some(x=>/Anterior/.test(x))&&EO.labs.some(x=>/Posterior/.test(x)));}
 // ---- (f) rótulos ----
 const LB=[];
 for(const [modo,js] of [['ojo corte',"visMode('ojo');VIS.fv='sec';visScene();visCam();visIrisSet('D',VIS.pup.D);visRefresh()"],['ojo frente',"VIS.fv='front';visScene();visCam();visIrisSet('D',VIS.pup.D);visRefresh()"],['retina',"visMode('retina')"],['retina células',"VIS.rt.cap=0;visCam();visScene();visRefresh()"],['vía',"VIS.rt.cap=1;visCam();visMode('via')"],['vía con lesión',"VIS.lado='D';visPreset('mey')"],['pupila',"visMode('pupila')"]]){
   await ev(js);await w(2200);
   LB.push([modo,JSON.parse(await ev(`JSON.stringify((()=>{const r=stage.getBoundingClientRect();visLay(r);const o={n:VIS.lab.length,vis:0,mal:[],solap:[]};const rects=[];for(const L of VIS.lab){if(!L.ok)continue;o.vis++;const m=byId[L.id];if(L.pt){continue;}if(!m){o.mal.push(L.el.textContent);continue;}const V=viaVerts(m);let enP=false;for(let i=0;i<V.length;i+=3)if(Math.abs(V[i]-L.P.x)<1e-6&&Math.abs(V[i+1]-L.P.y)<1e-6&&Math.abs(V[i+2]-L.P.z)<1e-6){enP=true;break;}
     if(!enP||visOccl(L.id,L.P,camera.position))o.mal.push(L.el.textContent+(enP?' (tapado)':' (no es vértice)'));const wh=visWH(L);rects.push([L.cx-wh[0]/2,L.cy-wh[1]/2,L.cx+wh[0]/2,L.cy+wh[1]/2,L.el.textContent]);}
     for(let i=0;i<rects.length;i++)for(let j=i+1;j<rects.length;j++){const a=rects[i],b=rects[j];if(a[0]<b[2]&&b[0]<a[2]&&a[1]<b[3]&&b[1]<a[3])o.solap.push(a[4]+' × '+b[4]);}const R2=[...document.querySelectorAll('.lbl.wlx')].filter(e=>!e.hidden).map(e=>{const q=e.querySelector('.wt').getBoundingClientRect();return [q.left,q.top,q.right,q.bottom,e.querySelector('.wt').textContent];});for(let i=0;i<R2.length;i++)for(let j=i+1;j<R2.length;j++){const a=R2[i],b=R2[j];if(a[0]<b[2]&&b[0]<a[2]&&a[1]<b[3]&&b[1]<a[3])o.solap.push('DOM '+a[4]+' × '+b[4]);}return o;})())`))]);}
 for(const [modo,o] of LB)t(`(f) rótulos (${modo}): ${o.vis}/${o.n} visibles, todos sobre un vértice visible de su pieza y sin pisarse`,o.vis>=2&&o.mal.length===0&&o.solap.length===0,o.mal.concat(o.solap).slice(0,4).join(' | '));

 // ---- teléfono: 3D en la mitad superior, rótulos sin pisarse (DOM real), sin desbordar ----
 {const pt=await b.newPage({viewport:{width:390,height:772},locale:'es-ES',isMobile:true,hasTouch:true});pt.on('pageerror',e=>errs.push('tel: '+e.message));
  await pt.goto(url);await pt.waitForFunction(()=>window.__qa&&__qa.ready&&__corpus.meshes.length>500,null,{timeout:180000});await entrar(pt);await pt.evaluate(()=>{const x=document.querySelector('#welcome');if(x)x.hidden=true;document.body.classList.remove('wopen');});
  const e2=s=>pt.evaluate(s=>__qa.ev(s),s);await e2("setLang('es')");await w(500);await e2("visOpen()");await pt.waitForFunction(()=>__qa.ev('VIS.on&&!!document.getElementById("visPanel")&&VIS.p&&VIS.mode'),null,{timeout:120000});await w(3000);
  for(const [modo,js] of [['ojo corte',"1"],['ojo frente',"VIS.fv='front';visScene();visCam();visIrisSet('D',VIS.pup.D);visRefresh()"],['retina',"visMode('retina')"],['vía',"visMode('via')"],['vía con lesión',"VIS.lado='D';visPreset('cin')"],['pupila',"visMode('pupila')"]]){
   await e2(js);await w(3200);
   const o=JSON.parse(await e2(`JSON.stringify((()=>{const pn=document.getElementById('visPanel').getBoundingClientRect(),r=stage.getBoundingClientRect();const R2=[...document.querySelectorAll('.lbl.wlx')].filter(e=>!e.hidden).map(e=>{const q=e.querySelector('.wt').getBoundingClientRect();return [q.left,q.top,q.right,q.bottom,e.querySelector('.wt').textContent];});const sol=[];for(let i=0;i<R2.length;i++)for(let j=i+1;j<R2.length;j++){const a=R2[i],b=R2[j];if(a[0]<b[2]&&b[0]<a[2]&&a[1]<b[3]&&b[1]<a[3])sol.push(a[4]+' × '+b[4]);}
     const v=VIS.cp.clone().project(camera),py=r.top+(1-v.y)/2*r.height,px=r.left+(v.x+1)/2*r.width;const fuera=R2.filter(q=>q[3]>pn.top+2||q[0]<-1||q[2]>innerWidth+1).map(q=>q[4]);
     return {panelTop:Math.round(pn.top),h:innerHeight,n:R2.length,sol,fuera,ctrY:Math.round(py),ctrX:Math.round(px),ancho:document.documentElement.scrollWidth<=innerWidth,cf:(()=>{const c=document.getElementById(VIS.mode==='pupila'?'visCp':'visCf');if(!c||c.hidden)return null;const q=c.getBoundingClientRect();return q.top>=pn.top-1&&q.bottom<=pn.bottom+1;})(),min:Math.round(Math.min(...[...document.querySelectorAll('#visPanel button')].filter(b=>b.offsetParent).map(b=>b.getBoundingClientRect().height)))};})())`));
   t(`(h) teléfono (${modo}): panel desde ${o.panelTop}/${o.h} px, el 3D queda arriba (centro y=${o.ctrY}), ${o.n} rótulos sin pisarse ni tapados por el panel, sin desbordar y botones ≥ 24 px y, en vía y pupila, el campo visual o las pupilas a escala se ven sin desplazar el panel`,o.panelTop>=.38*o.h&&o.ctrY<o.panelTop&&o.ctrY>40&&o.ctrX>0&&o.ctrX<390&&o.sol.length===0&&o.fuera.length===0&&o.ancho&&o.min>=24&&(o.cf===null||o.cf===true),JSON.stringify(o));}
  await pt.close();}
 // ---- (g) cierre ----
 await ev("visMode('ojo');VIS.fv='sec';visScene();visCam();visIrisSet('D',2);");
 const Z=JSON.parse(await ev(`JSON.stringify((()=>{const m=byId['n3398'];visClose();const P=m.geometry.attributes.position.array;let r0=1e9,cx=0,cy=0,n=P.length/3;for(let i=0;i<P.length;i+=3){cx+=P[i];cy+=P[i+1];}cx/=n;cy/=n;for(let i=0;i<P.length;i+=3)r0=Math.min(r0,Math.hypot(P[i]-cx,P[i+1]-cy));return {vy:meshes.filter(m=>m.userData.via||m.userData.visR).length,y1:!!byId.y1,v7:!!byId.v7,on:VIS.on,panel:!!document.getElementById('visPanel'),cls:document.body.classList.contains('vison'),iris:+(r0*2000).toFixed(2),sec:sectLocalOn(),labs:document.querySelectorAll('.lbl.wlx').length};})())`));
 t('(g) al cerrar: sin piezas v/y, sin panel, sin clase del cuerpo, sin corte, sin rótulos, y el iris vuelve a su forma (agujero de ≈3,1 mm)',Z.vy===0&&!Z.y1&&!Z.v7&&!Z.on&&!Z.panel&&!Z.cls&&!Z.sec&&Z.labs===0&&Math.abs(Z.iris-3.14)<.1,JSON.stringify(Z));
 // abrir otra escena cierra esta
 const X=JSON.parse(await ev(`JSON.stringify((()=>{visOpen();return 1;})())`));await p.waitForFunction(()=>__qa.ev('VIS.on&&!!document.getElementById("visPanel")&&VIS.p&&VIS.mode'),null,{timeout:60000});await w(1500);
 const Y=JSON.parse(await ev(`JSON.stringify((()=>{viaOpen();return 1;})())`));await w(1500);
 const Y2=JSON.parse(await ev(`JSON.stringify({vis:VIS.on,panel:!!document.getElementById('visPanel'),cls:document.body.classList.contains('vison')})`));
 t('(g) abrir «Vías nerviosas» cierra la visión',!Y2.vis&&!Y2.panel&&!Y2.cls,JSON.stringify(Y2));
 t('sin errores de página',errs.length===0,errs.slice(0,3).join(' | '));
 if(process.argv[3])fs.writeFileSync(process.argv[3],JSON.stringify({ok,R,RF,RT,D},null,1));
 const fallos=ok.filter(x=>!x[0]).length;console.log(fallos?`\n${fallos} fallo(s)`:'\nTodo ✔');await b.close();process.exit(fallos?1:0);})();
