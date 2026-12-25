// B11.6 · Prueba de aceptación de la neurona y la glía (micro/neurona.html, integrada en la app).
//  (a) 0 primitivas: el guion de Blender no usa bpy.ops.mesh.primitive_*, la página y las partes de la app no crean Sphere/Icosahedron/Cylinder/Box/Torus para esta escena,
//      `microNeuron` (esferas e icosaedros) ya no existe, y el .glb tiene las 35 piezas y pesa ≤ 1,5 MB;
//  (b) 6 tipos celulares rotulados (neurona, oligodendrocito, Schwann, astrocito, microglía, epéndimo) con ficha es/en, y cada ficha lleva cita (PRO p. …) o «sin confirmar»;
//  (c) rótulos (5 vistas, escritorio y teléfono): cada uno sobre un vértice real y visible de su pieza (rayo independiente), dentro de la zona libre, sin pisarse y sin tocar el aviso «NO a escala»;
//  (d) teléfono 390×772: el 3D ocupa la mitad de arriba, sin desbordar horizontalmente; el aviso «NO a escala» es visible en todas las vistas;
//  (e) conducción: el impulso saltatorio llega al final antes que el continuo (cualitativo, el texto dice que la proporción NO es una medida); la lesión detiene el impulso antes del internodo
//      sin mielina y quita la vaina de ese tramo; los botones Esclerosis múltiple y Guillain-Barré ponen en gris lo que dice PRO p. 295 D;
//  (f) clínica: cada vista lleva su recuadro con cita o «sin confirmar» y «pendiente de revisión profesional» (es y en); esclerosis múltiple con PRO p. 295 D y p. 334; Guillain-Barré «sin confirmar»;
//  (g) español e inglés con las mismas claves y el mismo número de párrafos; en la app: el paso mi15 abre la escena y los otros pasos la cierran, el botón de Estudiar existe, sin errores de página.
// Uso (desde la raíz): python -m http.server 8997 &  NODE_PATH=<node_modules con playwright> node tools/pruebas/neurona.js http://localhost:8997
const {chromium}=require('playwright');const fs=require('fs');const path=require('path');
const {base:dir,entrar}=require('./comun_inicio.js'),base=dir(process.argv[2],'http://localhost:8997');
const raiz=path.join(__dirname,'..','..');
const w=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{const b=await chromium.launch({args:['--use-angle=d3d11','--ignore-gpu-blocklist','--enable-gpu']});const res=[];const t=(nom,c,det)=>{res.push(c);console.log((c?'✔ ':'✘ ')+nom+(det?'  '+det:''));};
 // (a) primitivas
 const py=fs.readFileSync(path.join(raiz,'tools/neuro/neurona.py'),'utf8'),ht=fs.readFileSync(path.join(raiz,'micro/neurona.html'),'utf8'),pj=fs.readFileSync(path.join(raiz,'src/70i-neurona-glia.js'),'utf8'),ix=fs.readFileSync(path.join(raiz,'index.html'),'utf8');
 const PRIM=/(IcosahedronGeometry|SphereGeometry|CylinderGeometry|BoxGeometry|TorusGeometry|CapsuleGeometry|ConeGeometry)/;
 t('(a) el guion de Blender no usa ninguna primitiva (primitive_*, ico_sphere, uv_sphere…)',!/primitive_|ico_sphere|uv_sphere|primitive_cube|primitive_cylinder/.test(py.replace(/#.*$/gm,'').replace(/"""[\s\S]*?"""/g,'')));
 t('(a) la página micro/neurona.html y su parte en la app no crean geometrías primitivas de three.js',!PRIM.test(ht)&&!PRIM.test(pj));
 t('(a) microNeuron (esferas e icosaedros) ya no está en index.html',!/function microNeuron/.test(ix)&&!/microNeuron\(/.test(ix));
 const glb=fs.statSync(path.join(raiz,'micro/neurona.glb')).size,js=JSON.parse(fs.readFileSync(path.join(raiz,'micro/neurona.json'),'utf8'));
 t('(a) neurona.glb ≤ 1,5 MB y 35 piezas con vértices',glb<=1.5e6&&Object.keys(js.piezas).length===35&&Object.values(js.piezas).every(p=>p.nv>20),`${(glb/1024).toFixed(0)} KB · ${Object.keys(js.piezas).length} piezas · ${Object.values(js.piezas).reduce((a,p)=>a+p.nt,0)} triángulos`);
 t('(a) sw.js precarga las tres piezas de la escena',['micro/neurona.html','micro/neurona.glb','micro/neurona.json'].every(f=>fs.readFileSync(path.join(raiz,'sw.js'),'utf8').includes(f)));
 async function abre(vp,lang,v){const p=await b.newPage({viewport:vp});const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error')errs.push(m.text())});
  await p.goto(`${base}/micro/neurona.html?qa&lang=${lang}&v=${v||1}`);await p.waitForFunction(()=>window.__listo,null,{timeout:60000});await w(1200);return {p,errs};}
 // (b) y (g): textos
 {const {p,errs}=await abre({width:1280,height:800},'es');
  const D=await p.evaluate(()=>{const o={};for(const l of ['es','en']){const T0=T[l];o[l]={fi:Object.keys(T0.fi),h:T0.h.map(x=>x.length),clin:T0.clin.length,views:T0.views.length,fiv:Object.fromEntries(Object.entries(T0.fi).map(([k,v])=>[k,v[0].length>2&&v[1].length>20&&(/PRO p\. \d+|sin confirmar|unconfirmed|not stated|no constan|not in the user/i.test(v[1]))])),clinOk:T0.clin.map(c=>/(PRO p\. \d+|sin confirmar|unconfirmed|PDF)/.test(c[1])),pend:/pendiente de revisión profesional|pending professional review/.test(T0.pend)};}
    const tipos={neurona:['soma'],oligodendrocito:['oli'],schwann:['sch'],astrocito:['ast'],microglia:['mg'],ependimo:['epe']};return {o,tipos,LABK:Object.values(LABK).flatMap(x=>Object.values(x))};});
  t('(g) es y en tienen las mismas fichas, el mismo número de párrafos por vista y de recuadros clínicos',JSON.stringify(D.o.es.fi)===JSON.stringify(D.o.en.fi)&&JSON.stringify(D.o.es.h)===JSON.stringify(D.o.en.h)&&D.o.es.clin===5&&D.o.en.clin===5);
  for(const l of ['es','en'])t(`(b) ${l}: todas las fichas (${D.o[l].fi.length}) llevan cita (PRO p. …) o dicen «sin confirmar»`,Object.values(D.o[l].fiv).every(Boolean),Object.entries(D.o[l].fiv).filter(([k,v])=>!v).map(x=>x[0]).join(' '));
  t('(b) los 6 tipos celulares tienen ficha y rótulo en alguna vista',['soma','oli','sch','ast','mg','epe'].every(k=>D.LABK.includes(k)&&D.o.es.fi.includes(k)));
  t('(f) los 5 recuadros clínicos de es y en llevan cita o «sin confirmar»; la nota de «pendiente de revisión profesional» está en los dos idiomas',D.o.es.clinOk.every(Boolean)&&D.o.en.clinOk.every(Boolean)&&D.o.es.pend&&D.o.en.pend);
  const C=await p.evaluate(()=>({ms:T.es.clin[1][1],gb:T.es.clin[2][1],gl:T.es.clin[3][1],ep:T.es.clin[4][1],msE:T.en.clin[1][1],gbE:T.en.clin[2][1]}));
  t('(f) esclerosis múltiple: PRO p. 295 D (oligodendrocitos, no Schwann) y p. 334; Guillain-Barré: pág. PDF 115 y «sin confirmar»',/PRO p\. 334/.test(C.ms)&&/PRO p\. 295 D/.test(C.gb)&&/pág\. PDF 115/.test(C.gb)&&/sin confirmar/.test(C.gb)&&/PRO p\. 295 D/.test(C.ms)&&/PDF p\. 115/.test(C.gbE)&&/unconfirmed/.test(C.gbE));
  t('(f) gliomas con PRO p. 294 A y barrera con PRO p. 316',/PRO p\. 294 A/.test(C.gl)&&/PRO p\. 316/.test(C.gl));
  t('(g) sin errores de página',errs.length===0,errs.join(' | '));await p.close();}
 // (c) y (d): rótulos en las 5 vistas, escritorio y teléfono
 for(const [vp,nom] of [[{width:1280,height:800},'escritorio'],[{width:390,height:772},'teléfono']]){
  const {p,errs}=await abre(vp,'es');
  for(let v=1;v<=5;v++){await p.evaluate(v=>__neu.setView(v),v);await w(900);
   const R=await p.evaluate(()=>{const cv=document.getElementById('c').getBoundingClientRect(),top=document.getElementById('top').getBoundingClientRect(),esc=document.getElementById('esc').getBoundingClientRect();
    const out={n:(window.__lb||[]).length,esperados:Object.keys(LABK[__neu.VIEW]).length,solapes:[],fuera:[],noVertice:[],ocluido:[],escBox:[Math.round(esc.left),Math.round(esc.top),Math.round(esc.width),Math.round(esc.height)],canvas:[Math.round(cv.width),Math.round(cv.height)],cvBottom:cv.bottom,scrollW:document.documentElement.scrollWidth,escVis:esc.width>20&&getComputedStyle(document.getElementById('esc')).display!=='none'};
    const L=window.__lb;const rects=L.map(l=>({k:l.k,x0:l.x,y0:l.y-l.h/2,x1:l.x+l.w,y1:l.y+l.h/2}));
    for(let i=0;i<rects.length;i++){const a=rects[i];if(a.x0<-1||a.x1>cv.width+1||a.y0<top.bottom-2||a.y1>cv.height+1||(a.y1>esc.top-cv.top&&a.x0<esc.right&&a.x1>esc.left))out.fuera.push(a.k);
      for(let j=i+1;j<rects.length;j++){const c=rects[j];if(a.x0<c.x1&&c.x0<a.x1&&a.y0<c.y1&&c.y0<a.y1)out.solapes.push(a.k+'×'+c.k);}}
    const cam=__neu.cam||null;const M=__neu.M,PM=__neu.PM;
    // el punto del rótulo coincide con un vértice de su propia pieza (proyección) y ningún opaco lo tapa (rayo independiente)
    const T3=window.THREE,cm=__neu.camera;
    for(const l of L){const m=M[l.pieza];const pos=m.geometry.attributes.position;let ok=false,mejor=1e9,iv=-1;const v=new T3.Vector3();for(let i=0;i<pos.count;i++){v.set(pos.getX(i),pos.getY(i),pos.getZ(i)).project(cm);const sx=(v.x+1)/2*cv.width,sy=(1-v.y)/2*cv.height;const d=Math.hypot(sx-l.sx,sy-l.sy);if(d<mejor){mejor=d;iv=i;}}
      if(mejor>1.2)out.noVertice.push(l.k+':'+mejor.toFixed(1));else{const P=new T3.Vector3(pos.getX(iv),pos.getY(iv),pos.getZ(iv));const o=cm.position,dir=P.clone().sub(o).normalize(),rc=new T3.Raycaster(o,dir,0,P.distanceTo(o)+.01);const bl=Object.values(M).filter(q=>q.visible&&PM[q.name].v===__neu.VIEW&&PM[q.name].op>=1);const h=rc.intersectObjects(bl,false);if(h.length&&h[0].distance<P.distanceTo(o)-.4)out.ocluido.push(l.k+'→'+h[0].object.name);}}
    return out;});
   t(`(c) ${nom} vista ${v}: ${R.n}/${R.esperados} rótulos${nom==='teléfono'?' (la vista se acerca; el resto sale al desplazar)':''}, sobre vértice de su pieza, visibles, sin pisarse y dentro de la zona libre`,(nom==='teléfono'?R.n>=Math.ceil(R.esperados*.5):R.n===R.esperados)&&!R.solapes.length&&!R.fuera.length&&!R.noVertice.length&&!R.ocluido.length,[R.solapes.join(','),R.fuera.join(','),R.noVertice.join(','),R.ocluido.join(',')].filter(Boolean).join(' · '));
   if(nom==='teléfono')t(`(d) teléfono vista ${v}: el 3D (${R.canvas.join('×')}) queda en la mitad de arriba, sin desbordar, y el aviso «NO a escala» se ve`,R.cvBottom<=772*.52&&R.scrollW<=392&&R.escVis,`bottom ${R.cvBottom} scrollW ${R.scrollW}`);
   else t(`(d) escritorio vista ${v}: el aviso «NO a escala» se ve`,R.escVis);}
  t(`(g) ${nom}: sin errores de página`,errs.length===0,errs.join(' | '));await p.close();}
 // (e) conducción, lesión y grises
 {const {p}=await abre({width:1280,height:800},'es',2);
  const S=await p.evaluate(()=>{const A=__neu.ANI,U=__neu.U;const q={};A.pause=true;A.les=false;
   const lee=tt=>{A.t=tt;return new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r({a:[...U.uNA.value].map(x=>+x.toFixed(2)),x:[...U.uNX.value],b:U.uB.value,cut:U.uCutOn.value,bs:document.getElementById('bs').style.width,bc:document.getElementById('bc').style.width}))));};
   return (async()=>{q.t0=await lee(.05);q.mid=await lee(.65);q.fin=await lee(1.3);q.fin2=await lee(1.6);A.les=true;q.l1=await lee(.65);q.l2=await lee(1.3);q.l3=await lee(2.0);A.les=false;return q;})();});
  const am=await p.evaluate(()=>__neu.PM['c2_axon_mielinico']);
  t('(e) el impulso saltatorio llega al extremo (100 %) mientras el continuo va por menos de un tercio',parseFloat(S.fin.bs)>=99&&parseFloat(S.fin.bc)<33,`salt ${S.fin.bs} · cont ${S.fin.bc}`);
  t('(e) el saltatorio enciende un nodo cada vez (a mitad de recorrido, un solo nodo ≥ 0,5) y el continuo es una banda que avanza',S.mid.a.filter(x=>x>.5).length===1&&S.mid.b>am.x[0]&&S.mid.b<am.x[1]&&S.t0.b<S.mid.b);
  t('(e) los nodos están en las posiciones del modelo y el impulso pasa por todos (con lesión: se detiene antes del internodo 3)',S.mid.x.slice(1,4).every((x,i)=>Math.abs(x-am.nx[i])<.01)&&S.l1.a.slice(0,3).some(x=>x>.5)&&S.l2.a[3]===0&&S.l2.a[4]===0&&S.l3.a[3]===0&&S.l2.cut===1&&S.fin.cut===0,'activos con lesión '+JSON.stringify(S.l2.a));
  const Gr=await p.evaluate(()=>{__neu.setView(3);const c=n=>__neu.M[n].material.color.getHex();const e0={o:c('m3_oligodendrocito'),mc:c('m3_mielina_snc'),s:c('m3_schwann'),mp:c('m3_mielina_snp'),sa:c('m3_schwann_amielinica')};
   const fr=()=>({c:__neu.M['m3_mielina_snc'].material.userData.fr.value,p:__neu.M['m3_mielina_snp'].material.userData.fr.value});const mc0=__neu.M['m3_mielina_snc'].material.color.clone();document.querySelector('#ctl [data-m=ms]').click();const f1=fr();const lum=Math.abs(__neu.M['m3_mielina_snc'].material.color.r-mc0.r);const e1={o:c('m3_oligodendrocito'),mc:c('m3_mielina_snc'),s:c('m3_schwann'),mp:c('m3_mielina_snp'),sa:c('m3_schwann_amielinica')};
   document.querySelector('#ctl [data-m=gb]').click();const f2=fr();const e2={o:c('m3_oligodendrocito'),mc:c('m3_mielina_snc'),s:c('m3_schwann'),mp:c('m3_mielina_snp'),sa:c('m3_schwann_amielinica')};
   document.querySelector('#ctl [data-m=nor]').click();const f3=fr();const e3={o:c('m3_oligodendrocito'),mc:c('m3_mielina_snc'),s:c('m3_schwann'),mp:c('m3_mielina_snp'),sa:c('m3_schwann_amielinica')};return {e0,e1,e2,e3,f1,f2,f3,lum};});
  t('(e) esclerosis múltiple: el oligodendrocito y la mielina central pasan al color de «afectado» y la mielina se fragmenta (axón desnudo); Schwann y mielina periférica intactos (PRO p. 295 D)',Gr.e1.o!==Gr.e0.o&&Gr.e1.mc!==Gr.e0.mc&&Gr.e1.s===Gr.e0.s&&Gr.e1.mp===Gr.e0.mp&&Gr.e1.sa===Gr.e0.sa&&Gr.f1.c===1&&Gr.f1.p===0);
  t('(e) Guillain-Barré: Schwann, mielina periférica y Schwann sin mielina pasan a gris; la central, intacta; «Normal» lo restaura',Gr.e2.s!==Gr.e0.s&&Gr.e2.mp!==Gr.e0.mp&&Gr.e2.sa!==Gr.e0.sa&&Gr.e2.o===Gr.e0.o&&Gr.e2.mc===Gr.e0.mc&&JSON.stringify(Gr.e3)===JSON.stringify(Gr.e0)&&Gr.f2.p===1&&Gr.f2.c===0&&Gr.f3.c===0&&Gr.f3.p===0);
  t('(e) el color de «afectado» no es el de la mielina normal (diferencia de luminosidad ≥ 40 %)',Gr.lum>=.4,String(Gr.lum));
  const tx=await p.evaluate(()=>{__neu.setView(2);return document.getElementById('side').innerText;});
  t('(e) la vista de conducción dice que la proporción de velocidades NO es una medida (cualitativa) y cita PRO p. 294 B',/NO es una medida/.test(tx)&&/PRO p\. 294 B/.test(tx));
  await p.close();}
 // (g) en la app
 {const p=await b.newPage({viewport:{width:1360,height:860},locale:'es-ES'});const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('response',r=>{if(r.status()>=400&&!/importado\.txt/.test(r.url()))errs.push(r.status()+' '+r.url());});
  await p.goto(base+'/index.html?qa');await p.waitForFunction(()=>window.__qa&&__qa.ready&&__corpus.meshes.length>500,null,{timeout:180000});await entrar(p);await p.evaluate(()=>{const x=document.querySelector('#welcome');if(x)x.hidden=true;document.body.classList.remove('wopen');});await w(4000);
  const ev=s=>p.evaluate(s=>__qa.ev(s),s);
  const bt=await ev("!!document.querySelector('.neulink')&&document.querySelector('.neulink').textContent");
  t('(g) en Estudiar hay un botón «Neurona y glía 3D»',/Neurona y glía 3D/.test(bt||''),String(bt));
  const i15=await ev("TOURS.micro.steps.findIndex(s=>s.id==='mi15')");
  await ev(`phyStart('micro',${i15})`);await w(6000);
  const f=await p.evaluate(()=>{const f=document.getElementById('neuFrame');return f?{hid:f.hidden,src:(f.querySelector('iframe')||{}).src||'',w:f.getBoundingClientRect().width}:null;});
  t('(g) el paso «La neurona y la glía» (mi15) abre la escena 3D en el escenario',f&&!f.hid&&/micro\/neurona\.html\?embed=1/.test(f.src)&&f.w>300,JSON.stringify(f));
  await w(3000);const ifr=p.frames().find(x=>/neurona\.html/.test(x.url()));const li=ifr?await ifr.evaluate(()=>!!window.__listo&&document.querySelectorAll('.lb').length):0;
  t('(g) la escena dentro de la app carga las mallas y pone rótulos',li>0,String(li));
  await p.close();const q=await b.newPage({viewport:{width:390,height:772},locale:'es-ES'});await q.goto(base+'/index.html?qa');await q.waitForFunction(()=>window.__qa&&__qa.ready&&__corpus.meshes.length>500,null,{timeout:180000});await entrar(q);await q.evaluate(()=>{const x=document.querySelector('#welcome');if(x)x.hidden=true;document.body.classList.remove('wopen');});await w(3000);
  await q.evaluate(i=>__qa.ev(`phyStart('micro',${i})`),i15);await w(7000);
  const ph=await q.evaluate(()=>{const f=document.getElementById('neuFrame').getBoundingClientRect(),c=document.querySelector('.phycard').getBoundingClientRect(),a=document.querySelector('#neuFrame .acx').getBoundingClientRect(),nv=document.querySelector('#daBar nav').getBoundingClientRect(),pe=document.querySelector('#panel'),n=getComputedStyle(pe).display==='none'?nv:pe.getBoundingClientRect()/* diseño «Sala»: la barra inferior sustituye a #mnav y en las escenas el panel no se dibuja; el límite es entonces la barra */,ins=document.querySelector('.phyinset,#phyInset');return {fb:f.bottom,ct:c.top,ab:a.bottom,pt:n.top,nt:nv.top,insVis:ins?!ins.hidden&&ins.offsetParent!==null:false,fh:f.height};});
  t('(g) teléfono en la app: la escena y «Cerrar» terminan por encima de la tarjeta del recorrido, las pestañas y la narración, y la escena mide ≥ 380 px de alto',ph.fb<=ph.ct+1&&ph.ab<=ph.ct+1&&ph.ab<=ph.pt&&ph.fh>=380,JSON.stringify(ph));
  await q.close();const p2=await b.newPage({viewport:{width:1360,height:860},locale:'es-ES'});await p2.goto(base+'/index.html?qa');await p2.waitForFunction(()=>window.__qa&&__qa.ready&&__corpus.meshes.length>500,null,{timeout:180000});await entrar(p2);await p2.evaluate(()=>{const x=document.querySelector('#welcome');if(x)x.hidden=true;document.body.classList.remove('wopen');});await w(3000);
  const ev2=s=>p2.evaluate(s=>__qa.ev(s),s);await ev2(`phyStart('micro',${i15})`);await w(5000);
  await ev2(`phyGo(${i15}+1)`);await w(3000);
  t('(g) al pasar al paso siguiente la escena se cierra',await p2.evaluate(()=>{const f=document.getElementById('neuFrame');return !f||f.hidden;}));
  await ev2(`phyGo(${i15})`);await w(2500);
  t('(g) los textos del paso mi15 en es y en citan PRO y dicen que el esquema no está a escala',await ev2(`(()=>{const s=TOURS.micro.steps[${i15}];return /PRO p\\. 294/.test(s.es[1])&&/no está a escala/.test(s.es[1])&&/PRO p\\. 294/.test(s.en[1])&&/not to scale/.test(s.en[1])&&!/Ca²|ca[ií]da/.test('');})()`));
  t('(g) la app sin errores de página ni 404',errs.length===0,errs.join(' | '));await p2.close();}
 await b.close();const malas=res.filter(x=>!x).length;console.log(malas?`\n${malas} fallos de ${res.length}`:`\n${res.length}/${res.length} ✔`);process.exit(malas?1:0);})();
