/* ───────── Alta resolución por región (mallas originales, Draco) ───────── */
const HRGEO={};
const HR={superior:{n:'Miembro superior',mb:4.3,tris:'1,64 M'},inferior:{n:'Miembro inferior',mb:3.9,tris:'1,43 M'},tronco:{n:'Tronco y vísceras',mb:5.6,tris:'2,73 M'},cabeza:{n:'Cabeza, cuello y encéfalo',mb:6.4,tris:'2,93 M'}};
for(const k in HR){HR[k].state='idle';HR[k].ids=[];}
let autoHR=store.get('autoHR',true);
/* Datos de movimiento guardados en cada pieza: dependen de su malla y de las de los huesos. Si cambia la malla de una pieza (alta
   resolución, cuerpo de mujer) se borran los suyos; si cambia la de un hueso, se borran los de todas (BONEV, en deform). Sin esto, el
   reparto del pectoral guardado con la malla normal se aplicaba a la de alta resolución, que tiene más puntos: salían posiciones NaN
   y el músculo se dibujaba como tiras enormes. Además, la forma dependía de lo que se hubiera movido antes de que llegara */
var BONEV=0,BONEV0=0,GEOV=0;
function softReset(u){for(const k of ['shS','arcm','mp','mf','hq','lhD0','lhA','fpB','fpG','frx','frxQ','kxT','kxG','kxB','kxBG','kxM','kxV','kxVG','kxC','rsG','gb','ach','home','gxFar','insG','insB','dpG','dp','dtG','dt','rtG','rt','pxG','px','kx4','kx4G','bp','rsl','rw0','rw0G'])delete u[k];u.W={};u.lin={};}
function geoChanged(m){GEOV++;softReset(m.userData);if(BS(m.userData.sys)==='oseo')BONEV++;
  /* B3.5c: los pesos y el deslizamiento de los tendones extensores del tobillo dependen de la malla de los retináculos (retFoot, retMalW, retSlide) */
  const c=m.userData.c;if(c&&RETP.test(c.en))for(const t of meshes){const e=t.userData.c;if(e&&e.side===c.side&&RET_T.test(e.en))softReset(t.userData);}}
function boneReset(){GEOV++;BONEV0=BONEV;STC=null;STC_C.clear();for(const o of [BSDF,HUMHEAD,BONEH,GX,ITB_G,LH_B])for(const k in o)delete o[k];for(const m of meshes)softReset(m.userData);}
function swapGeo(m,g){const u=m.userData;if(BODY==='f'&&u.geoF)return;if(u.rest){m.geometry.attributes.position.array.set(u.rest);m.geometry.attributes.normal.array.set(u.restN);m.geometry.attributes.position.needsUpdate=true;m.geometry.attributes.normal.needsUpdate=true;}
  if(!u.lrGeo)u.lrGeo=m.geometry;m.geometry=g;applyTint(m);u.rest=null;u.restN=null;geoChanged(m);deformed.delete(m);if(BS(u.sys)==='muscular'||fiberOK(m))addFiberDir(m);else if(TUBE_SYS.includes(BS(u.sys)))addAxisDir(m);}
function unswapGeo(m){const u=m.userData;if(!u.lrGeo)return;const hr=m.geometry;if(u.rest){hr.attributes.position.array.set(u.rest);}m.geometry=u.lrGeo;u.lrGeo=null;u.rest=null;u.restN=null;geoChanged(m);deformed.delete(m);}
/* v161: corazón y grandes vasos del Human Reference Atlas (HuBMAP HRA v1.3, CC BY 4.0; Browne y Schlehlein 2024),
   registrados a la posición del corazón del atlas. Sustituyen la geometría de las piezas del mismo nombre
   (se conservan nombre, color, fichas y lógica de los recorridos). */
const HRA={p:null,ids:new Set(),hide:new Set()};
function hraHideGeo(m,id){if(HRGEO[id])return;const g=(m.userData.lrGeo||m.geometry).clone();g.setDrawRange(0,0);g.userData.hr=true;HRGEO[id]=g;swapGeo(m,g);}
function hraLoad(){if(HRA.p)return HRA.p;
  HRA.p=Promise.all([fetch('data/heart_hra.glb').then(r=>{if(!r.ok)throw 0;return r.arrayBuffer();}),fetch('data/heart_hra_hide.json').then(r=>r.ok?r.json():[]).catch(()=>[])])
   .then(([buf,hide])=>new Promise((res,rej)=>loader.parse(buf,'',g=>res([g,hide]),rej)))
   .then(([g,hide])=>{const byName={};for(const id in CAT){const r=CAT[id];if(r&&r[1])(byName[r[1]]=byName[r[1]]||[]).push(id);}
     const prep=geo=>{setVattr(geo,geo.attributes.color);if(!geo.attributes.normal)geo.computeVertexNormals();geo.computeBoundingSphere();geo.userData.hr=true;geo.userData.hra=true;return geo;};
     g.scene.traverse(o=>{if(!o.isMesh||!o.geometry.index)return;const ids=byName[o.name]||byName[o.name.replace(/_/g,' ')]||(o.parent&&byName[o.parent.name.replace(/_/g,' ')]);if(!ids)return;const geo=prep(o.geometry);
       for(const id of ids){HRGEO[id]=geo;HRA.ids.add(id);const m=byId[id];if(m&&m.geometry!==geo)swapGeo(m,geo);}});
     /* piezas cuyo contenido ya está en otra malla: se dejan sin dibujar (misma geometría, rango vacío, para que su centro siga en su sitio) */
     for(const n of hide||[]){const ids=byName[n];if(!ids)continue;for(const id of ids){if(HRA.ids.has(id))continue;HRA.hide.add(id);HRA.ids.add(id);const m=byId[id];if(m)hraHideGeo(m,id);}}
     try{DRAW.t=0;}catch(e){}return true;})
   .catch(e=>{console.warn('HRA',e);return false;});return HRA.p;}
/* v169: HuBMAP HRA v1.4 (ojo completo, cartílagos traqueales, carina y tonsilas palatinas), ajustado al cuerpo de Corpus con
   tools/hra14. Cada malla de data/hra14.glb lleva el id del catálogo: si la pieza ya existe se cambia su geometría (la alta
   resolución regional no la pisa: HRA.ids); si es nueva (ids «h…») se crea en su capa. */
/* v171: los cartílagos traqueales (h27) quedaban hundidos en la pared por delante y parecían rotos. Se separan hacia fuera
   desde el eje de la tráquea: 1,6 mm delante, que baja hasta 0 a los lados. */
function trqAdj(g){const a=g.attributes.position,n=a.count,N=12;let y0=9,y1=-9;for(let i=0;i<n;i++){const y=a.getY(i);y0=Math.min(y0,y);y1=Math.max(y1,y);}
  const S=Array.from({length:N},()=>[9,-9,-9]);for(let i=0;i<n;i++){const s=S[Math.min(N-1,Math.floor((a.getY(i)-y0)/(y1-y0)*N))];s[0]=Math.min(s[0],a.getX(i));s[1]=Math.max(s[1],a.getX(i));s[2]=Math.max(s[2],a.getZ(i));}
  const L=S.map((s,k)=>[(k+.5)/N,(s[0]+s[1])/2,s[2]-(s[1]-s[0])/2]).filter((r,k)=>S[k][0]<9);
  const fit=j=>{let x=0,y=0,xx=0,xy=0;for(const r of L){x+=r[0];y+=r[j];xx+=r[0]*r[0];xy+=r[0]*r[j];}const m=(L.length*xy-x*y)/(L.length*xx-x*x);return [m,(y-m*x)/L.length];},fx=fit(1),fz=fit(2);
  for(let i=0;i<n;i++){const t=(a.getY(i)-y0)/(y1-y0),dx=a.getX(i)-(fx[0]*t+fx[1]),dz=a.getZ(i)-(fz[0]*t+fz[1]),r=Math.hypot(dx,dz)||1,c=Math.max(0,dz/r)*.0016;a.setXYZ(i,a.getX(i)+dx/r*c,a.getY(i),a.getZ(i)+dz/r*c);}a.needsUpdate=true;}
/* B2.3a: riñón del hombre del HRA v1.2 (CC BY 4.0, data/rinon_hra.glb, tools/rinon_hra): sustituye n3551/n3552 y n3555/n3556 y añade
   corteza, columnas, pirámides y papilas (h28–h35). Va por la misma vía; se carga con el sistema urinario. En el cuerpo de mujer
   (BODY 'f') el riñón es el suyo (geoF): solo se guarda la malla nueva como la de hombre (geoM) para cuando se vuelva a él.
   B2.3b: data/oido_nih.glb (NIH 3D 3DPX-002432, CC BY; tools/oido_nih) sustituye la cóclea n3285/n3286 y el vestíbulo n3283/n3284 y añade los tres
   canales semicirculares (h46–h51); sirven los dos cuerpos. */
const HRA14={p:null,geo:null,sys:['nervioso_central','respiratorio','linfatico','urinario','digestivo','arterial'],files:['data/hra14.glb','data/rinon_hra.glb','data/rinon_hra_f.glb','data/oido_nih.glb','data/ileon.glb','data/willis.glb','data/neuro_k.glb'],fonly:new Set(['h36','h37','h38','h39','h40','h41','h44','h45'])};/* B11.9: willis.glb rehace n2314–n2316 (tools/willis) para cerrar el círculo arterial */
function hra14Apply(){if(!HRA14.geo||BODY==='vh')return;let ch=false;
  for(const id in HRA14.geo){const r=CAT[id];if(!r)continue;const k=r[4],s=SYS[k];if(!s||s.state!=='loaded'||!s.group)continue;const geo=HRA14.geo[id];let m=byId[id];
    if(m&&m.userData.geoF){if(BODY!=='f'&&m.geometry!==geo){HRGEO[id]=geo;HRA.ids.add(id);m.userData.geoM=geo;for(const q in HR){const i=HR[q].ids.indexOf(id);if(i>=0)HR[q].ids.splice(i,1);}swapGeo(m,geo);ch=true;}else if(BODY==='f')m.userData.geoM=geo;continue;}
    if(m){if(HRGEO[id]===geo)continue;for(const q in HR){const i=HR[q].ids.indexOf(id);if(i>=0)HR[q].ids.splice(i,1);}
      HRGEO[id]=geo;HRA.ids.add(id);if(m.geometry!==geo)swapGeo(m,geo);ch=true;}
    else{const c=entry(id);m=new THREE.Mesh(geo,matFor(k,c.ins,MEMB.test(c.en)?'memb':SEMI.test(c.en)?'semi':''));m.userData={c,sys:k,state:'',nuevo:true};if(HRA14.fonly.has(id))m.userData.fonly=true;
      applyTint(m);s.group.add(m);meshes.push(m);byId[id]=m;HRA.ids.add(id);s.count=s.group.children.length;ch=true;}}
  if(ch){try{ileonSync();}catch(e){}applySystems();renderSysList();if(currentTab==='mov'){try{prepWeights();applyPose();applyAgonists();}catch(e){}}try{DRAW.t=0;}catch(e){}}}
/* B7.1 n.º 4 (tools/mallas/b71_ileon.py): el «Yeyuno» n3498 del hombre era todo el intestino delgado y el «Colon ascendente» n3504 incluía el ciego. Se cortan
   por un anillo común: n3498 queda como yeyuno (40 % proximal) y el resto es el íleon x233; n3504 queda como colon ascendente y por debajo de la entrada del íleon
   está el ciego x234; la válvula ileocecal x235 viene de la mujer (f448) llevada al extremo del íleon. Normal resolución: data/ileon.glb (por la vía de hra14);
   alta resolución: data/ileon_hr.glb, que sustituye a esas cinco mallas mientras el tronco está en alta (así encajan con las tenias y el resto del colon de cada resolución). */
const ILE={ids:['n3498','x233','n3504','x234','x235','n3499'],hr:null,p:null};
function ileonHrLoad(){if(!ILE.p)ILE.p=fetch('data/ileon_hr.glb').then(r=>{if(!r.ok)throw 0;return r.arrayBuffer();}).then(buf=>new Promise((res,rej)=>loader.parse(buf,'',res,rej)))
   .then(g=>{const G={};g.scene.traverse(o=>{if(!o.isMesh||!o.geometry.index||!ILE.ids.includes(o.name))return;const geo=o.geometry;setVattr(geo,null);geo.computeVertexNormals();geo.computeBoundingSphere();geo.userData.hr=true;if(o.name==='x234')geo.userData.capLim=.3;G[o.name]=geo;});ILE.hr=G;})
   .catch(e=>{console.warn('ileon HR',e);ILE.p=null;});return ILE.p||Promise.resolve();}
function ileonSync(nohr){if(BODY==='vh'||!HRA14.geo)return;const alta=HR.tronco.state==='loaded';if(alta&&!ILE.hr&&!nohr){ileonHrLoad().then(()=>ileonSync(true));return;}
  const G=alta&&ILE.hr?ILE.hr:null;for(const id of ILE.ids){const m=byId[id];if(!m)continue;const u=m.userData,g=(G&&G[id])||HRA14.geo[id];if(!g)continue;
    if(u.geoF){u.geoM=g;if(BODY==='f')continue;}
    if(m.geometry===g)continue;if(u.rest){m.geometry.attributes.position.array.set(u.rest);m.geometry.attributes.normal.array.set(u.restN);m.geometry.attributes.position.needsUpdate=true;m.geometry.attributes.normal.needsUpdate=true;}
    m.geometry=g;applyTint(m);u.rest=null;u.restN=null;geoChanged(m);deformed.delete(m);if(TUBE_SYS.includes(BS(u.sys)))addAxisDir(m);}
  try{DRAW.t=0;}catch(e){}}
function hra14Load(){if(!HRA14.p)HRA14.p=Promise.all(HRA14.files.map(f=>fetch(f).then(r=>{if(!r.ok)throw 0;return r.arrayBuffer();}).then(buf=>new Promise((res,rej)=>loader.parse(buf,'',res,rej))).catch(e=>{console.warn('HRA14',f,e);return null;})))
   .then(gs=>{const G={};for(const g of gs){if(!g)continue;g.scene.traverse(o=>{if(!o.isMesh||!o.geometry.index)return;const id=CAT[o.name]?o.name:(o.parent&&CAT[o.parent.name]?o.parent.name:null);if(!id)return;
       const geo=o.geometry;if(id==='h27')trqAdj(geo);setVattr(geo,null);geo.computeVertexNormals();geo.computeBoundingSphere();geo.userData.hr=true;geo.userData.hra=true;if(id==='x234')geo.userData.capLim=.3;G[id]=geo;});}HRA14.geo=G;})
   .catch(e=>{console.warn('HRA14',e);HRA14.p=null;});
  return (HRA14.p||Promise.resolve()).then(()=>hra14Apply());}
/* Cambio de malla con una postura a la vista (Movimiento). Al llegar (o quitarse) la alta resolución cambian los huesos (BONEV): todas
   las regiones se vuelven a preparar por partes y, mientras tanto, se verían con la forma provisional (sin grafo ni contacto: trapecio
   sin deformar, dorsal y serrato en tiras) durante 2–3 s, o más en un equipo lento. Desde d9fe956 era así; antes se preparaba de golpe
   y la página se bloqueaba. Ahora se conserva a la vista una copia fija de las piezas colocadas tal como estaban (FZ; también
   los huesos: los nuevos esperan sus pesos en reposo, GXH) y las piezas reales
   no se dibujan (capa vacía, sin tocar visible: el resto del código las sigue tratando igual) hasta que la postura vuelve a estar
   completa con las mallas nuevas. Si la postura cambia antes, se quita la copia: es el caso de moverse antes de tiempo (forma provisional) */
var FZ=null;
function fzLoading(){for(const k in HR)if(HR[k].state==='loading')return true;return false;}
function fzOn(){if(FZ||currentTab!=='mov'||!deformed.size||GXLP||GXH||typeof gxCan!=='function'||!gxCan())return;
  try{if(KP.show)kpSync();}catch(e){}if(GXLP||!deformed.size)return;const l=[];
  for(const m of deformed){const u=m.userData,g=m.geometry;if(!u.c||!visibleDeep(m)||!g.attributes.position||!g.attributes.normal)continue;
    const q=new THREE.BufferGeometry(),sh=[];if(g.index){q.setIndex(g.index);sh.push('index');}
    for(const n in g.attributes){if(n==='position'||n==='normal')q.setAttribute(n,new THREE.BufferAttribute(g.attributes[n].array.slice(),3));else{q.setAttribute(n,g.attributes[n]);sh.push(n);}}
    q.computeBoundingSphere();m.updateMatrixWorld();const p=new THREE.Mesh(q,m.material);p.matrixAutoUpdate=false;p.matrix.copy(m.matrixWorld);p.raycast=()=>{};p.castShadow=m.castShadow;p.receiveShadow=m.receiveShadow;p.renderOrder=m.renderOrder;p.userData.fz=true;
    scene.add(p);l.push([m,p,sh,m.layers.mask]);m.layers.mask=0;}
  if(!l.length)return;FZ={l,A:MUS_LAST,body:BODY,t:performance.now()};try{DRAW.force=true;}catch(e){}}
/* ¿es la misma postura? Con los huesos nuevos, el contacto de la escápula con el tórax (stcApply) la cambia unas centésimas de grado:
   eso no es moverse. Tolerancia: 1° por articulación */
function fzSame(A,B){if(A===B)return true;if(!A||!B||A.length!==B.length)return false;for(let i=0;i<A.length;i++){const a=A[i],b=B[i];if(a.jn!==b.jn)return false;if(!a.q||!b.q){if(a.q!==b.q)return false;continue;}
  if(Math.abs(a.q.x*b.q.x+a.q.y*b.q.y+a.q.z*b.q.z+a.q.w*b.q.w)<0.999962)return false;}return true;}
function fzOff(){const F=FZ;if(!F)return;FZ=null;for(const [m,p,sh,mk] of F.l){m.layers.mask=mk;scene.remove(p);const q=p.geometry;for(const n of sh)if(n==='index')q.setIndex(null);else q.deleteAttribute(n);q.dispose();}
  /* la transición de la forma provisional a la completa se ha hecho con las piezas ocultas: se termina ya en la completa */
  if(SHP){try{shpPut(0);}catch(e){}SHP=null;}try{DRAW.force=true;}catch(e){}}
/* cada fotograma: se quita cuando la postura ya está completa con las mallas nuevas, si cambia la postura, la pestaña o el cuerpo */
function fzTick(){const F=FZ;if(!F)return;if(currentTab!=='mov'||BODY!==F.body||!fzSame(MUS_LAST,F.A)||performance.now()-F.t>60000)return fzOff();
  for(const [m,p] of F.l){p.visible=visibleDeep(m);p.material=m.material;}
  if(F.g===GEOV&&!fzLoading()&&!GXLP&&!GXH&&!(GXW&&GXW.want.length)&&!KP.skipT&&!KP.cj)fzOff();}
function loadHR(r){const h=HR[r];if(h.state==='loaded'||h.state==='loading')return h.promise;h.state='loading';renderHR();
  const parts=['loc','nv'];
  h.promise=Promise.all(parts.map(lv=>{const key='hr_'+r+'_'+lv;loadQueue.parts[key]={l:0,t:0,name:h.n,hr:1};showLoad();
    return fetchB64('hr/'+r+'_'+lv+'.txt',l=>{if(loadQueue.parts[key]){loadQueue.parts[key].l=l/1.333;loadQueue.parts[key].t=h.mb*1e6/2;showLoad();}})
      .then(buf=>Promise.all([SEAM_P,NUEVOS_P]).then(()=>buf)).then(buf=>new Promise((res,rej)=>loader.parse(buf,'',res,rej)))
      .then(async g=>{const L=[];g.scene.traverse(o=>{if(o.isMesh&&o.geometry.index)L.push(o);});let t0=performance.now();
          for(const o of L){const geo=o.geometry;seamFix('hr/'+r+'_'+lv,o.name,geo.attributes.position.array);setVattr(geo,geo.attributes.color);sumGeo(o.name,geo);tenFix(o.name,geo);cartFix(o.name,geo,'b');geo.computeVertexNormals();vcNrm(o.name,geo);geo.computeBoundingSphere();
          geo.userData.hr=true;if(HRA.ids.has(o.name)||OCULTAS.has(o.name))continue;HRGEO[o.name]=geo;h.ids.push(o.name);const m=byId[o.name];if(m){if(m.geometry!==geo)fzOn();swapGeo(m,geo);}
          if(performance.now()-t0>12){if(currentTab==='mov'&&performance.now()-(loadHR.pt||0)>250){loadHR.pt=performance.now();try{applyPose();}catch(e){}}await new Promise(z=>setTimeout(z,0));t0=performance.now();}}})/* v154: por tandas de ~12 ms */
      .finally(()=>{delete loadQueue.parts[key];showLoad();});}))
    .then(()=>{h.state='loaded';renderHR();if(r==='tronco')try{ileonSync();}catch(e){}applyPose();},()=>{h.state='error';h.promise=null;renderHR();});
  return h.promise;}
function unloadHR(r){const h=HR[r];if(h.ids.length)fzOn();for(const id of h.ids){const m=byId[id];if(m)unswapGeo(m);const g=HRGEO[id];delete HRGEO[id];if(g)g.dispose();}h.ids=[];h.state='idle';h.promise=null;renderHR();if(r==='tronco')try{ileonSync();}catch(e){}applyPose();}
function renderHR(){const el=$('#hrList');if(!el)return;
  el.innerHTML=Object.entries(HR).map(([k,h])=>`<div class="hrrow"><span><b>${h.n}</b><small>${h.state==='loading'?'descargando…':h.state==='loaded'?h.tris+' triángulos activos':h.state==='error'?'error, toca para reintentar':h.mb.toString().replace('.',',')+' MB · '+h.tris+' triángulos'}</small></span><button class="sw" role="switch" aria-checked="${h.state==='loaded'||h.state==='loading'}" data-hr="${k}" aria-label="Alta resolución ${h.n}"></button></div>`).join('');
  el.querySelectorAll('[data-hr]').forEach(b=>b.onclick=()=>{const k=b.dataset.hr;HR[k].state==='loaded'?unloadHR(k):loadHR(k);});}
function regionAt(v){if(!RIG)return null;const sx=Math.abs(RIG.shoulder_R[0])*0.85;
  if(v.y>1.47)return 'cabeza';if(Math.abs(v.x)>sx&&v.y>0.62)return 'superior';if(v.y<0.9)return 'inferior';return 'tronco';}
let hrTick=0;
function autoHRTick(dt){if(FZ)fzTick();hrTick+=dt;if(hrTick<1)return;hrTick=0;if(BODY==='vh'||!autoHR||orb.r>1.05||KPW||currentTab==='mov'&&(gait.on&&gait.play||SQ.on&&SQ.play)/* en marcha no: habría que calcular otra vez todas las posturas; llega al pausar */)return;const r=regionAt(orb.tgt);if(BODY==='f'&&(r==='inferior'||r==='tronco'))return;if(r&&HR[r].state==='idle'){
  const loaded=Object.keys(HR).filter(k=>HR[k].state==='loaded');if(loaded.length>=2)unloadHR(loaded[0]);loadHR(r);}}

