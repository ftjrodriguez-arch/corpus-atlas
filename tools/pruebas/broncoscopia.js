// B10.2 · Prueba de aceptación de la broncoscopia (micro/broncoscopia.html, integrada en la app).
//  (a) 2 vistas (conjunto 4 pasos, broncoscopia 4 pasos) con título, texto y cita o «sin confirmar» en es y en; todo rótulo tiene ficha con cita o «sin confirmar»; variantes cuerpo extraño y tumor de la carina;
//  (b) citas exactas de los libros (SNE 412, 413, 420, 421; GRA 198, 204): número de anillos, color y relieve de la mucosa y el nombre «intermedio» dicen «sin confirmar»;
//  (c) 0 primitivas (guiones, página y parte de la app), broncoscopia.glb ≤ 2,2 MB, piezas del atlas (tráquea, anillos HRA h27, bronquios principales y lobares, segmentarios, pulmones) y la luz nueva con relieve (Skin de Blender);
//  (d) sin conexión: sw.js precarga las piezas y la página no pide nada fuera de su origen;
//  (e) rótulos (vistas, pasos y variantes, escritorio y teléfono): visibles, sin pisarse, sin cruces; 3D en la mitad de arriba en 390×772;
//  (f) lo que se ve: la cámara va dentro de la luz (4 recorridos, 3 posiciones), la luz tiene relieve de anillos en la tráquea, el cuerpo extraño solo en el paso 3 y el tumor solo en el paso 2 de su variante;
//  (g) «Esquema», «pendiente de revisión profesional» y «sin confirmar» presentes;
//  (h) en la app: botón «Broncoscopia 3D», la escena se abre en el escenario y las demás (y phyResetPose) la cierran; sin errores ni 404.
// Uso (desde la raíz): python -m http.server 9014 &  NODE_PATH=<node_modules con playwright> node tools/pruebas/broncoscopia.js http://localhost:9014
const {chromium}=require('playwright');const fs=require('fs');const path=require('path');
const {base:dir,entrar}=require('./comun_inicio.js'),base=dir(process.argv[2],'http://localhost:9014');const raiz=path.join(__dirname,'..','..');
const w=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{const b=await chromium.launch({args:['--use-angle=d3d11','--ignore-gpu-blocklist','--enable-gpu']});const res=[];const t=(nom,c,det)=>{res.push(!!c);console.log((c?'✔ ':'✘ ')+nom+(det?'  '+det:''));};
 const rd=f=>fs.readFileSync(path.join(raiz,f),'utf8');
 const py=['broncoscopia.py','broncoscopia_rot.py'].map(f=>rd('tools/neuro/'+f)).join('\n'),ht=rd('micro/broncoscopia.html'),pj=rd('src/70q-broncoscopia.js'),sw=rd('sw.js');
 const PRIM=/(IcosahedronGeometry|SphereGeometry|CylinderGeometry|BoxGeometry|TorusGeometry|CapsuleGeometry|ConeGeometry|PlaneGeometry|CircleGeometry)/;
 t('(c) los guiones de Blender no usan ninguna primitiva (primitive_*, ico_sphere, uv_sphere…)',!/primitive_|ico_sphere|uv_sphere|primitive_cube|primitive_cylinder/.test(py.replace(/#.*$/gm,'').replace(/"""[\s\S]*?"""/g,'')));
 t('(c) la página micro/broncoscopia.html y su parte en la app no crean geometrías primitivas de three.js',!PRIM.test(ht)&&!PRIM.test(pj));
 const glb=fs.statSync(path.join(raiz,'micro/broncoscopia.glb')).size,js=JSON.parse(rd('micro/broncoscopia.json')),PZ=js.piezas;
 t('(c) broncoscopia.glb ≤ 2,2 MB y todas las piezas con vértices',glb<=2.2e6&&Object.values(PZ).every(p=>p.nv>20),`${(glb/1024).toFixed(0)} KB · ${Object.keys(PZ).length} piezas · ${Object.values(PZ).reduce((a,p)=>a+p.nv,0)} vértices`);
 t('(c) piezas del atlas: tráquea, anillos de HRA v1.4 (h27), bronquios principales, lobares (6), segmentarios, 5 lóbulos pulmonares, cricoides y tiroides; luz nueva, cuerpo extraño y tumor',['a_traquea','a_cart','a_bpd','a_bpi','a_lsd','a_int','a_lmd','a_lid','a_lsi','a_lii','a_segmentarios','a_pul_sd','a_pul_md','a_pul_id','a_pul_si','a_pul_ii','a_cricoides','a_tiroides','l_via','x_cuerpo','x_tumor'].every(n=>PZ[n])&&PZ.a_cart.nv>3000);
 t('(c) la luz (l_via) se construye con el modificador Skin de Blender sobre los ejes medidos en las mallas del atlas, con relieve de anillos, pared posterior aplanada y vasos (más de 10 000 vértices)',/'SKIN'/.test(py)&&/flat = /.test(py)&&/ves = /.test(py)&&PZ.l_via.nv>10000,String(PZ.l_via.nv));
 t('(c) el cuerpo extraño y el tumor son formas orgánicas irregulares (lóbulos con ruido, sin primitivas): el tumor, un racimo de 16 lóbulos',/organico\(mt/.test(py)&&/range\(16\)/.test(py)&&PZ.x_tumor.nv>1000&&PZ.x_cuerpo.nv>300,`${PZ.x_tumor.nv} · ${PZ.x_cuerpo.nv}`);
 t('(d) sw.js precarga las tres piezas de la escena',['micro/broncoscopia.html','micro/broncoscopia.glb','micro/broncoscopia.json'].every(f=>sw.includes(f)));
 t('(c) las vías del atlas se vuelcan con tools/neuro/volcar_ids.js',fs.existsSync(path.join(raiz,'tools/neuro/volcar_ids.js'))&&/volcar_ids/.test(py));
 async function abre(vp,lang,v,tel){const p=await b.newPage({viewport:vp,isMobile:!!tel,hasTouch:!!tel});const errs=[],ext=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error')errs.push(m.text())});p.on('request',r=>{const u=r.url();if(!u.startsWith(base)&&!u.startsWith('data:')&&!u.startsWith('blob:'))ext.push(u);});p.on('response',r=>{if(r.status()>=400)errs.push(r.status()+' '+r.url());});
  await p.goto(`${base}/micro/broncoscopia.html?qa&lang=${lang}&v=${v||1}`);await p.waitForFunction(()=>window.__bro,null,{timeout:90000});await w(1500);return {p,errs,ext};}
 // (a) (b) (g) textos
 {const {p,errs,ext}=await abre({width:1280,height:800},'es');
  const D=await p.evaluate(()=>{const cita=/((SNE|GRA) (pág\. PDF|PDF pp?\.) ?\d+|sin confirmar|unconfirmed)/i;const o={};
   for(const l of ['es','en']){const T0=T[l];o[l]={n:[1,2].map(v=>T0.pasos[v].length),pasos:[1,2].map(v=>T0.pasos[v].map(x=>x.length===3&&x[0].length>3&&x[1].length>80&&x[2].length>2&&cita.test(x[2]+' '+x[1]))),fiOk:Object.entries(T0.fi).map(([k,x])=>[k,x[0].length>2&&x[1].length>20&&cita.test(x[1])]),fi:Object.keys(T0.fi),
     intOk:Object.entries(T0.int).map(([k,x])=>[k,x[0].length>2&&cita.test(x[1])]),pend:/revisión profesional|professional review/.test(T0.pend),esc:/Esquema|Diagram/.test(T0.esc)&&/Esquema|Diagram/.test(T0.esc2),sinc:/sin confirmar|unconfirmed/i.test(JSON.stringify(T0)),views:T0.views.length};}
   return {o,labs:[...new Set(__bro.DATA.rot.map(q=>q.k))],ps:T.es.pasos,pe:T.en.pasos,fe:T.es.fi,fen:T.en.fi,ie:T.es.int,ien:T.en.int};});
  t('(a) 2 vistas con 4 pasos cada una, con título, texto y cita o «sin confirmar» en es y en',D.o.es.views===2&&D.o.es.n.join()==='4,4'&&D.o.en.n.join()==='4,4'&&D.o.es.pasos.flat().every(x=>x)&&D.o.en.pasos.flat().every(x=>x));
  t('(a) todo rótulo tiene su ficha, con cita o «sin confirmar», en es y en',D.labs.every(k=>D.o.es.fi.includes(k)&&D.o.en.fi.includes(k))&&D.o.es.fiOk.every(x=>x[1])&&D.o.en.fiOk.every(x=>x[1]),D.labs.filter(k=>!D.o.es.fi.includes(k)).join(' ')+' '+D.o.es.fiOk.filter(x=>!x[1]).map(x=>x[0]).join(' '));
  t('(a) las dos variantes clínicas (cuerpo extraño y tumor de la carina) citan los libros en es y en',D.o.es.intOk.length===2&&D.o.es.intOk.every(x=>x[1])&&D.o.en.intOk.every(x=>x[1]));
  t('(g) «pendiente de revisión profesional», «Esquema» y «sin confirmar» presentes en es y en',D.o.es.pend&&D.o.en.pend&&D.o.es.esc&&D.o.en.esc&&D.o.es.sinc&&D.o.en.sinc);
  const P=D.ps,I=D.ie,F=D.fe;
  t('(b) tráquea: GRA 198 (CVI a TIV/V, anillos en C abiertos por detrás, pared posterior de músculo liso), SNE 412 (11,25 cm y 2,5 cm; ángulo del esternón T4–T5) y SNE 413 (anillos en U, músculo traqueal, esófago); el número de anillos «sin confirmar»',
    /SNE pág\. PDF 412, 413; GRA pág\. PDF 198/.test(P[1][0][2])&&/11,25 cm/.test(P[1][0][1])&&/2,5 cm de diámetro/.test(P[1][0][1])&&/músculo traqueal/.test(P[1][0][1])&&/El número de anillos: sin confirmar/.test(P[1][0][1])&&/T4–T5/.test(P[1][1][1])&&/sin confirmar/.test(F.cart[1]));
  t('(b) carina y bronquios: SNE 420 (surco pequeño que separa las aberturas) y SNE 421 (derecho más ancho, corto 2,5 cm y vertical; izquierdo 5 cm, bajo el arco de la aorta y delante del esófago; lobares)',
    /SNE pág\. PDF 412, 420, 421/.test(P[1][1][2])&&/surco pequeño/.test(P[1][1][1])&&/cerca de 2,5 cm/.test(P[1][1][1])&&/cerca de 5 cm/.test(P[1][1][1])&&/lobar superior/.test(P[1][2][1])&&/lobares medio e inferior/.test(P[1][2][1])&&/lobares superior e inferior/.test(P[1][3][1])&&/SNE pág\. PDF 420/.test(F.car[1]));
  t('(b) lo que no consta está dicho: el nombre «intermedio», el aspecto de la mucosa y el relieve «sin confirmar»',/sin confirmar/.test(P[1][2][1])&&/intermedio/.test(P[1][2][1])&&/sin confirmar/.test(F.int[1])&&/sin confirmar/.test(P[2][0][1])&&/sin confirmar/.test(F.anillos[1])&&/sin confirmar/.test(F.membrana[1])&&/sin confirmar/.test(F.tumor[1]));
  t('(b) broncoscopia: SNE 421 (explora tráquea, bifurcación, carina y principales; con experiencia lobares y primeros segmentarios; biopsias y cuerpos extraños) y GRA 204 (por la nariz, cuerdas vocales; figura 3.48B tumor en la carina)',
    /SNE pág\. PDF 413, 421; GRA pág\. PDF 198, 204/.test(P[2][0][2])&&/primeros segmentarios/.test(P[2][0][1])&&/cuerdas vocales/.test(P[2][0][1])&&/3\.48B/.test(P[2][1][1])&&/SNE 420, figura 5-15A/.test(P[2][1][1]));
  t('(b) clínica con cita: cuerpo extraño SNE 421 + GRA 198 (derecho más ancho y vertical; grandes en el principal derecho, pequeños en el lobar inferior derecho) y tumor GRA 204 (figura 3.48B) + SNE 421 (biopsias)',
    /SNE pág\. PDF 421; GRA pág\. PDF 198/.test(I.cuerpo[1])&&/lobar inferior derecho/.test(I.cuerpo[1])&&/GRA pág\. PDF 204/.test(I.tumor[1])&&/3\.48B/.test(I.tumor[1])&&/SNE pág\. PDF 421/.test(I.tumor[1])&&/sin confirmar/.test(I.tumor[1]));
  t('(b) en inglés las citas son las mismas (SNE PDF p., GRA PDF p.)',/SNE PDF p\. 412/.test(D.pe[1][0][1])&&/GRA PDF p\. 198/.test(D.pe[1][0][1])&&/SNE PDF p\. 421/.test(D.ien.cuerpo[1])&&/GRA PDF p\. 204/.test(D.ien.tumor[1]));
  t('(d) la página no pide nada fuera de su origen (sin conexión)',ext.length===0,ext.join(' '));
  t('(g) sin errores de página ni 404',errs.length===0,errs.join(' | '));await p.close();}
 // (e) rótulos y teléfono
 const casos=[];for(let s=1;s<=4;s++)casos.push([1,s,'nor',0]);for(let s=1;s<=4;s++)casos.push([2,s,'nor',s===2?.8:s===1?.3:.45]);casos.push([2,2,'tumor',.8],[2,3,'cuerpo',.4]);
 for(const [vp,nom,tel] of [[{width:1280,height:800},'escritorio',0],[{width:390,height:772},'teléfono',1]]){
  const {p,errs}=await abre(vp,'es',1,tel);
  for(const [v,paso,it,ww] of casos){await p.evaluate(([v,paso,it,ww])=>{const S=__bro;window.__broFix=v===2?ww:undefined;S.setView(v);S.goStep(paso);S.setInt(it);S.goStep(paso);S.ST.mov=false;if(v===2)S.ST.w=ww;S.redraw();},[v,paso,it,ww]);await w(2200);
   await p.evaluate(()=>__bro.redraw());await w(900);
   const R=await p.evaluate(()=>{const S=__bro,T3=window.THREE,cv=document.getElementById('c').getBoundingClientRect(),top=document.getElementById('top').getBoundingClientRect(),escE=document.getElementById('esc'),esc=escE.getBoundingClientRect(),nota=document.getElementById('nota'),nr=nota.hidden?null:nota.getBoundingClientRect();
    const out={n:(window.__lb||[]).length,solapes:[],fuera:[],noVertice:[],cvBottom:cv.bottom,scrollW:document.documentElement.scrollWidth,escVis:esc.width>0&&esc.height>0&&/Esquema|Diagram/.test(escE.textContent),cruces:window.__cruces,vh:innerHeight,mapa:window.__mapa||null};
    const L=window.__lb||[];const rects=L.map(l=>({k:l.k,x0:l.x,y0:l.y-l.h/2,x1:l.x+l.w,y1:l.y+l.h/2}));
    for(let i=0;i<rects.length;i++){const a=rects[i];if(a.x0<-1||a.x1>cv.width+1||a.y0<top.bottom-2||a.y1>cv.height+1||(a.y1>esc.top-cv.top&&a.x0<esc.right&&a.x1>esc.left)||(nr&&a.y1>nr.top-cv.top&&a.x0<nr.right&&a.x1>nr.left)||(window.__mapa&&a.x1>window.__mapa.x&&a.x0<window.__mapa.x+window.__mapa.w&&a.y1>window.__mapa.y&&a.y0<window.__mapa.y+window.__mapa.h))out.fuera.push(a.k);
      for(let j=i+1;j<rects.length;j++){const c=rects[j];if(a.x0<c.x1&&c.x0<a.x1&&a.y0<c.y1&&c.y0<a.y1)out.solapes.push(a.k+'×'+c.k);}}
    if(S.VIEW!==2)for(const l of L){const m=S.M[l.pieza];if(!m){out.noVertice.push(l.k);continue;}const pos=m.geometry.attributes.position;m.updateWorldMatrix(true,false);const Pp=new T3.Vector3(l.wx,l.wy,l.wz);let mejor=1e9;const v=new T3.Vector3();
      for(let i=0;i<pos.count;i++){v.fromBufferAttribute(pos,i).applyMatrix4(m.matrixWorld);const d=v.distanceTo(Pp);if(d<mejor)mejor=d;}if(mejor>.05)out.noVertice.push(l.k+':'+mejor.toFixed(2));}
    return out;});
   const nm=`${nom} ${v}.${paso}${it!=='nor'?' '+it:''}`;
   t(`(e) ${nm}: hay rótulos (${R.n})`,R.n>=1,String(R.n));
   t(`(e) ${nm}: sin pisarse ni fuera del escenario ni sobre el pie ni sobre el mapa`,R.solapes.length===0&&R.fuera.length===0,R.solapes.concat(R.fuera).join(' '));
   if(v!==2)t(`(e) ${nm}: cada rótulo sale de un vértice real de su pieza`,R.noVertice.length===0,R.noVertice.join(' '));
   if(nom==='escritorio')t(`(e) ${nm}: las líneas no se cruzan`,R.cruces===0,String(R.cruces));
   if(tel){t(`(e) ${nm}: el 3D está en la mitad de arriba (y sin desbordar)`,R.cvBottom<=R.vh*.56&&R.scrollW<=392,`${R.cvBottom.toFixed(0)} / ${R.vh}`);}
   else t(`(e) ${nm}: «Esquema» visible`,R.escVis);
   if(v===2&&nom==='escritorio'&&R.mapa)t(`(e) ${nm}: el mapa está dentro del escenario`,R.mapa.x>=0&&R.mapa.x+R.mapa.w<=1280&&R.mapa.y>=0);}
  t(`(e) ${nom}: sin errores`,errs.length===0,errs.join(' | '));await p.close();}
 // (f) cámara dentro de la luz, relieve, variantes
 {const {p,errs}=await abre({width:1280,height:800},'es',2);
  const C=await p.evaluate(async()=>{const S=__bro,w=ms=>new Promise(r=>setTimeout(r,ms)),out={c:[]},vis=()=>Object.keys(S.M).filter(n=>S.M[n].visible);
   for(const step of [1,2,3,4])for(const ww of [.1,.5,.9]){S.setView(2);S.goStep(step);S.ST.mov=false;S.ST.w=ww;window.__broFix=ww;await w(450);S.cam.updateMatrixWorld();
     const m=S.M.l_via,pos=m.geometry.attributes.position,cp=S.cam.position;let mn=1e9;const v=new THREE.Vector3();for(let i=0;i<pos.count;i++){v.fromBufferAttribute(pos,i);mn=Math.min(mn,v.distanceTo(cp));}
     const rc=new THREE.Raycaster();rc.layers.enableAll();let hit=0;for(const d of [[1,0,0],[-1,0,0],[0,0,1],[0,0,-1],[0,1,0],[0,-1,0]]){rc.set(cp,new THREE.Vector3(...d));rc.far=400;if(rc.intersectObject(m,false).length)hit++;}
     out.c.push({step,ww,mn,hit});}
   // relieve de la tráquea: radio de los vértices de la luz en una franja de y (sección) y a lo largo de y
   const pos=S.M.l_via.geometry.attributes.position;const rad=[];for(let i=0;i<pos.count;i++){const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i);if(y>-30&&y<50&&Math.abs(x)<14)rad.push([y,Math.hypot(x,z-(y*.2-4))]);}
   const bins={};for(const [y,r] of rad){const k=Math.round(y/1.2);(bins[k]=bins[k]||[]).push(r);}const med=Object.values(bins).filter(a=>a.length>8).map(a=>a.sort((p,q)=>p-q)[Math.floor(a.length*.3)]);
   const mean=med.reduce((a,b)=>a+b,0)/med.length;out.rel={n:med.length,sd:Math.sqrt(med.reduce((a,b)=>a+(b-mean)**2,0)/med.length),mean};
   S.setInt('nor');S.setView(2);S.goStep(2);await w(300);out.n2=vis();S.setInt('tumor');await w(300);out.t2=vis();S.setInt('cuerpo');await w(300);out.c3=vis();S.goStep(2);await w(300);out.c2=vis();S.setInt('nor');S.setView(2);S.goStep(3);await w(300);out.n3=vis();
   S.setView(1);S.goStep(3);await w(300);out.pul3=[S.M.a_pul_id.material.opacity,S.M.a_pul_si.material.opacity];S.goStep(4);await w(300);out.pul4=[S.M.a_pul_id.material.opacity,S.M.a_pul_si.material.opacity];
   return out;});
  t('(f) la cámara está dentro de la luz (4 recorridos, 3 posiciones): a más de 0,3 mm de la pared y con pared en casi todas las direcciones',C.c.every(c=>c.mn>.3&&c.hit>=5),C.c.map(c=>`${c.step}/${c.ww}:${c.mn.toFixed(1)}/${c.hit}`).join(' '));
  t('(f) la luz de la tráquea tiene relieve: el radio varía a lo largo del eje (anillos de cartílago) más de 0,3 mm',C.rel.n>20&&C.rel.sd>.3,`n ${C.rel.n} · sd ${C.rel.sd.toFixed(2)} mm · radio ${C.rel.mean.toFixed(1)}`);
  t('(f) el tumor solo se ve en su variante y en el paso 2; el cuerpo extraño solo en su variante y en el paso 3',!C.n2.includes('x_tumor')&&C.t2.includes('x_tumor')&&!C.t2.includes('x_cuerpo')&&C.c3.includes('x_cuerpo')&&!C.c2.includes('x_cuerpo')&&!C.n3.includes('x_cuerpo'));
  t('(f) vista de conjunto: el pulmón del paso se ve más que el otro (derecho en el paso 3, izquierdo en el 4)',C.pul3[0]>C.pul3[1]&&C.pul4[1]>C.pul4[0],JSON.stringify([C.pul3,C.pul4]));
  t('(g) sin errores de página ni 404',errs.length===0,errs.join(' | '));await p.close();}
 // (h) en la app
 {const p=await b.newPage({viewport:{width:1280,height:800}});const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!/404/.test(m.text()))errs.push(m.text())});p.on('response',r=>{if(r.status()>=400&&!/m2\/importado\.txt/.test(r.url()))errs.push(r.status()+' '+r.url());});
  await p.goto(base+'/index.html?qa');await p.waitForFunction(()=>window.__qa&&__qa.ready&&__corpus.meshes.length>500,null,{timeout:180000});await entrar(p);await p.evaluate(()=>{const x=document.querySelector('#welcome');if(x)x.hidden=true;document.body.classList.remove('wopen');});await w(4000);
  const ev=s=>p.evaluate(s=>__qa.ev(s),s);
  const bt=await ev("!!document.querySelector('.brolink')&&document.querySelector('.brolink').textContent");
  t('(h) en Estudiar hay un botón «Broncoscopia 3D»',/Broncoscopia 3D|3D bronchoscopy/.test(bt||''),String(bt));
  await ev("broncoscopiaShow(2)");await w(1500);
  const f=await p.evaluate(()=>{const f=document.getElementById('broFrame');return f?{hid:f.hidden,src:(f.querySelector('iframe')||{}).src||'',w:f.getBoundingClientRect().width}:null;});
  t('(h) el botón abre la escena 3D en el escenario',f&&!f.hid&&/micro\/broncoscopia\.html\?embed=1/.test(f.src)&&f.w>300,JSON.stringify(f));
  await w(6000);const ifr=p.frames().find(x=>/broncoscopia\.html/.test(x.url()));const li=ifr?await ifr.evaluate(()=>!!window.__bro&&document.querySelectorAll('.lb').length):0;
  t('(h) la escena dentro de la app carga las mallas y pone rótulos',li>0,String(li));
  await ev("neuronaShow(1)");await w(800);t('(h) abrir la neurona cierra la broncoscopia',await p.evaluate(()=>document.getElementById('broFrame').hidden===true));
  await ev("broncoscopiaShow(1)");await w(500);await ev("osteonaShow(1)");await w(500);t('(h) abrir la osteona cierra la broncoscopia',await p.evaluate(()=>document.getElementById('broFrame').hidden===true));
  await ev("broncoscopiaShow(1)");await w(500);await ev("phyResetPose()");await w(500);t('(h) phyResetPose cierra la broncoscopia',await p.evaluate(()=>document.getElementById('broFrame').hidden===true));
  await ev("osteonaShow(1)");await w(500);await ev("broncoscopiaShow(1)");await w(500);t('(h) abrir la broncoscopia cierra la osteona',await p.evaluate(()=>document.getElementById('ostFrame').hidden===true&&document.getElementById('broFrame').hidden===false));
  t('(h) la app sin errores de página ni 404',errs.length===0,errs.join(' | '));await p.close();}
 await b.close();const malas=res.filter(x=>!x).length;console.log(malas?`\n${malas} fallos de ${res.length}`:`\n${res.length}/${res.length} ✔`);process.exit(malas?1:0);})();
