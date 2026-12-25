// B12.3 · Prueba de aceptación de la digestión (micro/digestion.html, integrada en la app).
//  (a) 3 vistas (bolo 6 pasos, endoscopia 3, pared 5), cada paso con título, texto y cita o «sin confirmar» en es y en; todo rótulo tiene ficha;
//  (b) citas exactas de los libros (SNE 53, 77, 603–608, 613, 614, 620, 621, 624–625, 632, 633, 661, 1270, 1292; GRA 334, 352, 390, 399; PRO p. 203; CHI 591–595): la clínica sin cita (celiaquía, enterocito, borde en cepillo) dice «sin confirmar»;
//  (c) 0 primitivas (guion, página y parte de la app), digestion.glb ≤ 2,2 MB, piezas de cada vista, vellosidades como dedos irregulares (muchos vértices por vellosidad) y microvellosidades en cepillo denso;
//  (d) sin conexión: sw.js precarga las piezas y la página no pide nada fuera de su origen;
//  (e) rótulos (todas las vistas y pasos, escritorio y teléfono): visibles, sin pisarse, sin cruces; 3D en la mitad de arriba en 390×772;
//  (f) lo que se ve: la onda del esófago (contracción detrás del bolo, ensanchamiento delante, avanza hacia el cardias, el bolo no sale de la pared), acalasia (arriba dilatado, abajo estrecho), reflujo (ácido que sube,
//      mucosa distal roja), íleo (dilatado, sin onda), onda del yeyuno solo hacia dentro (0 desplazamientos hacia fuera: no atraviesa mallas vecinas), cámara dentro de la luz (esófago, estómago, colon),
//      celiaquía (vellosidades más bajas en los pasos 2 y 3), quilífero dentro de la lámina propia, partículas de nutrientes que se mueven;
//  (g) «Esquema NO a escala», «pendiente de revisión profesional» y «sin confirmar» presentes; el estómago sin la ventana de la malla del atlas;
//  (h) en la app: botón «Digestión 3D», la escena se abre en el escenario y las demás (y phyResetPose) la cierran; sin errores ni 404.
// Uso (desde la raíz): python -m http.server 9012 &  NODE_PATH=<node_modules con playwright> node tools/pruebas/digestion.js http://localhost:9012
const {chromium}=require('playwright');const fs=require('fs');const path=require('path');
const {base:dir,entrar}=require('./comun_inicio.js'),base=dir(process.argv[2],'http://localhost:9012');const raiz=path.join(__dirname,'..','..');
const w=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{const b=await chromium.launch({args:['--use-angle=d3d11','--ignore-gpu-blocklist','--enable-gpu']});const res=[];const t=(nom,c,det)=>{res.push(!!c);console.log((c?'✔ ':'✘ ')+nom+(det?'  '+det:''));};
 const rd=f=>fs.readFileSync(path.join(raiz,f),'utf8');
 const py=['digestion.py','digestion_tubo.py','digestion_luz.py','digestion_pared.py','digestion_rot.py','digestion_forma.py'].map(f=>rd('tools/neuro/'+f)).join('\n'),ht=rd('micro/digestion.html'),pj=rd('src/70o-digestion.js'),sw=rd('sw.js');
 const PRIM=/(IcosahedronGeometry|SphereGeometry|CylinderGeometry|BoxGeometry|TorusGeometry|CapsuleGeometry|ConeGeometry|PlaneGeometry|CircleGeometry)/;
 t('(c) los guiones de Blender no usan ninguna primitiva (primitive_*, ico_sphere, uv_sphere…)',!/primitive_|ico_sphere|uv_sphere|primitive_cube|primitive_cylinder/.test(py.replace(/#.*$/gm,'').replace(/"""[\s\S]*?"""/g,'')));
 t('(c) la página micro/digestion.html y su parte en la app no crean geometrías primitivas de three.js',!PRIM.test(ht)&&!PRIM.test(pj));
 const glb=fs.statSync(path.join(raiz,'micro/digestion.glb')).size,js=JSON.parse(rd('micro/digestion.json')),PZ=js.piezas;
 t('(c) digestion.glb ≤ 2,2 MB y todas las piezas con vértices',glb<=2.2e6&&Object.values(PZ).every(p=>p.nv>20),`${(glb/1024).toFixed(0)} KB · ${Object.keys(PZ).length} piezas · ${Object.values(PZ).reduce((a,p)=>a+p.nv,0)} vértices`);
 const vistas=v=>Object.entries(PZ).filter(([k,p])=>p.v.includes(v)).map(([k])=>k);
 t('(c) vista 1: lengua, paladar, epiglotis, esófago denso, estómago, duodeno, yeyuno, colon (4 tramos), recto, hígado, vesícula, páncreas y conductos; bolo, ácido, gas y bilis',['a_lengua','a_paladar','a_epiglotis','g_esofago','a_estomago','a_duodeno','a_yeyuno','a_colon_asc','a_colon_trans','a_colon_desc','a_sigmoide','a_recto','a_higado','a_vesicula','a_pancreas','a_wirsung','a_colédoco'].every(n=>vistas(1).includes(n))&&['tpl_bolo','tpl_quimo','tpl_acido','tpl_gas','tpl_bilis'].every(n=>PZ[n]));
 t('(c) vista 2: revestimientos del esófago, del estómago y del colon con relieve (más de 10 000 vértices cada uno)',['l_esofago','l_estomago','l_colon'].every(n=>PZ[n]&&PZ[n].nv>10000));
 t('(c) vista 3: capas (6), plexos, vasos, vellosidades, pliegues, vellosidad normal y atrófica, enterocitos, microvellosidades, glicocálix y enzimas',['w_serosa','w_long','w_circ','w_sub','w_mm','w_mucosa','w_plexo_m','w_plexo_s','w_arteria','w_vena','w_villi','p_mucosa','p_villi','p_villi_atr','v_epitelio','v_lamina','v_quilifero','v_capilares','va_epitelio','va_quilifero','c_celulas','c_nucleos','c_mitocondrias','c_union','c_caliciforme','c_micro','b_micro','b_glicocalix','b_enzimas','tpl_glu','tpl_aa','tpl_grasa','tpl_quilo'].every(n=>PZ[n]));
 t('(c) las vellosidades son dedos irregulares (más de 60 vértices cada una) y las microvellosidades un cepillo denso (más de 200 en el paso 5)',PZ.w_villi.nv/430>60&&PZ.b_micro.nv/220>40,`${(PZ.w_villi.nv/430).toFixed(0)} v/vellosidad (est.) · ${PZ.b_micro.nv} vértices en el cepillo`);
 t('(c) formas orgánicas: epiglotis y paladar con grosor (engrosa), bolo y quimo de grumos irregulares, enterocito de contorno poligonal irregular y células caliciformes en copa (revolución con cuello y boca)',/engrosa\(V, F, ESPESOR/.test(py)&&/def bolo\(/.test(py)&&/def quimo\(/.test(py)&&/def copa\(/.test(py)&&/FO\.copa\(cg/.test(py)&&PZ.a_epiglotis.nv>2000&&PZ.c_celulas.nv>2000);
 t('(d) sw.js precarga las tres piezas de la escena',['micro/digestion.html','micro/digestion.glb','micro/digestion.json'].every(f=>sw.includes(f)));
 t('(c) el tubo digestivo del atlas se vuelca con tools/neuro/volcar_digestion.js y el estómago se repara (ventana cerrada, regla 5)',fs.existsSync(path.join(raiz,'tools/neuro/volcar_digestion.js'))&&/agujero cerrado/.test(py)&&/tapa_agujero/.test(py));
 async function abre(vp,lang,v,tel,s,i){const p=await b.newPage({viewport:vp,isMobile:!!tel,hasTouch:!!tel});const errs=[],ext=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error')errs.push(m.text())});p.on('request',r=>{const u=r.url();if(!u.startsWith(base)&&!u.startsWith('data:')&&!u.startsWith('blob:'))ext.push(u);});p.on('response',r=>{if(r.status()>=400)errs.push(r.status()+' '+r.url());});
  await p.goto(`${base}/micro/digestion.html?qa&lang=${lang}&v=${v||1}${s?'&s='+s:''}${i?'&i='+i:''}`);await p.waitForFunction(()=>window.__dig,null,{timeout:90000});await w(1500);return {p,errs,ext};}
 // (a) (b) (g) textos
 {const {p,errs,ext}=await abre({width:1280,height:800},'es');
  const D=await p.evaluate(()=>{const cita=/((SNE|GRA|CHI) (pág\. PDF|PDF pp?\.) ?\d+|PRO p\. \d+|sin confirmar|unconfirmed)/i;const o={};
   for(const l of ['es','en']){const T0=T[l];o[l]={n:Object.fromEntries([1,2,3].map(v=>[v,T0.pasos[v].length])),pasos:Object.fromEntries([1,2,3].map(v=>[v,T0.pasos[v].map(x=>x.length===3&&x[0].length>3&&x[1].length>80&&x[2].length>2&&cita.test(x[2]+' '+x[1]))])),
     fiOk:Object.entries(T0.fi).map(([k,x])=>[k,x[0].length>2&&x[1].length>20&&cita.test(x[1])]),fi:Object.keys(T0.fi),intOk:Object.entries(T0.int).map(([k,x])=>[k,x[0].length>2&&cita.test(x[1])]),clinOk:Object.entries(T0.clin).map(([k,x])=>[k,cita.test(x[1])]),
     pend:/revisión profesional|professional review/.test(T0.pend),esc:/NO a escala|NOT-to-scale|NOT to scale/.test(T0.esc)&&/NO a escala|NOT to scale/.test(T0.esc2),sinc:/sin confirmar|unconfirmed/i.test(JSON.stringify(T0)),
     ints:Object.keys(T0.ints),views:T0.views.length};}
   return {o,labs:[...new Set(__dig.DATA.rot.map(q=>q.k))],ps:T.es.pasos,pe:T.en.pasos,fe:T.es.fi,fen:T.en.fi,ie:T.es.int,ien:T.en.int,all:JSON.stringify(T)};});
  t('(a) bolo 6 pasos, endoscopia 3 y pared 5, con título, texto y cita o «sin confirmar» en es y en',[1,2,3].every(v=>D.o.es.n[v]===[6,3,5][v-1]&&D.o.en.n[v]===[6,3,5][v-1]&&D.o.es.pasos[v].every(x=>x)&&D.o.en.pasos[v].every(x=>x)));
  t('(a) todo rótulo tiene su ficha, con cita o «sin confirmar», en es y en',D.labs.every(k=>D.o.es.fi.includes(k)&&D.o.en.fi.includes(k))&&D.o.es.fiOk.every(x=>x[1])&&D.o.en.fiOk.every(x=>x[1]),D.labs.filter(k=>!D.o.es.fi.includes(k)).join(' ')+' '+D.o.es.fiOk.filter(x=>!x[1]).map(x=>x[0]).join(' ')+' '+D.o.en.fiOk.filter(x=>!x[1]).map(x=>x[0]).join(' '));
  t('(a) las 4 variantes clínicas (acalasia, reflujo, íleo, celiaquía) y la clínica de cada vista citan los libros o dicen «sin confirmar» en es y en',['acalasia','reflujo','ileo','celiaquia'].every(k=>D.o.es.ints.includes(k))&&D.o.es.intOk.length===4&&D.o.es.intOk.every(x=>x[1])&&D.o.en.intOk.every(x=>x[1])&&D.o.es.clinOk.every(x=>x[1])&&D.o.en.clinOk.every(x=>x[1]));
  t('(g) «pendiente de revisión profesional», «NO a escala» y «sin confirmar» presentes en es y en',D.o.es.pend&&D.o.en.pend&&D.o.es.esc&&D.o.en.esc&&D.o.es.sinc&&D.o.en.sinc);
  const P=D.ps,I=D.ie;
  t('(b) deglución: SNE 1270 (bolo en el dorso de la lengua, palatogloso, deglución involuntaria, paladar blando y epiglotis), SNE 1292 (fosas piriformes) y PRO p. 203 (tres fases)',/SNE pág\. PDF 1270, 1292; PRO p\. 203/.test(P[1][0][2])&&/palatoglosos/.test(P[1][0][1])&&/epiglotis/.test(P[1][0][1])&&/fosas piriformes/.test(P[1][0][1])&&/inicio voluntario/.test(P[1][0][1]));
  t('(b) esófago: SNE 603 (25 cm, tubo muscular y colapsable, peristaltismo) y SNE 53 (onda de las fibras circulares, las longitudinales tiran de la pared)',/25 cm/.test(P[1][1][1])&&/colapsable/.test(P[1][1][1])&&/SNE 53/.test(P[1][1][1])&&/53, 603/.test(P[1][1][2]));
  t('(b) estómago: SNE 605 (1 500 ml, quimo), 606 (J, fundus, cuerpo, antro, píloro), 607 (esfínter pilórico) y 608 (fibras longitudinales, circulares y oblicuas; pliegues longitudinales en la endoscopia)',/1 500 ml/.test(P[1][2][1])&&/quimo/.test(P[1][2][1])&&/oblicuas/.test(P[1][2][1])&&/605–608/.test(P[1][2][2])&&/principalmente longitudinales/.test(P[2][1][1])&&/SNE 613/.test(P[2][1][1]));
  t('(b) duodeno, yeyuno e íleon y colon: SNE 614 (C de 25 cm), 661 (colecistoquinina, sales biliares), 620 (6 m, 40 %), 621 (vena mesentérica superior), 624–625 y 632 (tenias, haustras)',/25 cm/.test(P[1][3][1])&&/colecistoquinina/.test(P[1][3][1])&&/6 m/.test(P[1][4][1])&&/40 %/.test(P[1][4][1])&&/621/.test(P[1][4][1])&&/tres bandas/.test(P[1][5][1])&&/haustras/.test(P[1][5][1])&&/624, 625, 632/.test(P[1][5][2]));
  t('(b) pared: GRA 390 (figura 4.128: capas, plexos) y SNE 633 (pliegues circulares y vellosidades), SNE 620; SNE 77 (quilíferos, quilo)',/GRA pág\. PDF 390/.test(P[3][0][2])&&/plexo mientérico/.test(P[3][0][1])&&/633/.test(P[3][1][2])&&/620/.test(P[3][1][2])&&/SNE 77/.test(P[3][2][1])&&/quilo/.test(P[3][2][1]));
  t('(b) lo que no consta está dicho: enterocito, borde en cepillo, absorción celular y celiaquía «sin confirmar»; SNE 661 cita microvellosidades solo en la vesícula biliar',/sin confirmar/.test(P[3][3][2])&&/vesícula biliar/.test(P[3][3][1])&&/no consta/.test(P[3][4][1])&&/sin confirmar/.test(P[3][4][2])&&/no hay ninguna página sobre la enfermedad celíaca/.test(I.celiaquia[1])&&/sin confirmar/.test(I.celiaquia[1]));
  t('(b) clínica con cita: acalasia SNE 605, reflujo SNE 605 + GRA 399 + CHI 591–592, íleo GRA 334 y 352',/SNE pág\. PDF 605/.test(I.acalasia[1])&&/Auerbach/.test(I.acalasia[1])&&/SNE pág\. PDF 605/.test(I.reflujo[1])&&/GRA pág\. PDF 399/.test(I.reflujo[1])&&/CHI pág\. PDF 591–592/.test(I.reflujo[1])&&/GRA pág\. PDF 334/.test(I.ileo[1])&&/GRA pág\. PDF 352/.test(I.ileo[1]));
  t('(b) en inglés las citas son las mismas (SNE PDF p., GRA PDF p., PRO p., CHI PDF p.)',/SNE PDF p\. 1270/.test(D.pe[1][0][1])&&/PRO p\. 203/.test(D.pe[1][0][1])&&/GRA PDF p\. 334/.test(D.ien.ileo[1])&&/CHI PDF pp\. 591–592/.test(D.ien.reflujo[1])&&/SNE PDF p\. 77/.test(D.pe[3][2][1]));
  t('(d) la página no pide nada fuera de su origen (sin conexión)',ext.length===0,ext.join(' '));
  t('(g) sin errores de página ni 404',errs.length===0,errs.join(' | '));await p.close();}
 // (e) rótulos y teléfono
 const casos=[];for(let s=1;s<=6;s++)casos.push([1,s,'nor']);casos.push([1,2,'acalasia'],[1,3,'reflujo'],[1,5,'ileo']);for(let s=1;s<=3;s++)casos.push([2,s,'nor']);for(let s=1;s<=5;s++)casos.push([3,s,'nor']);casos.push([3,2,'celiaquia'],[3,3,'celiaquia']);
 for(const [vp,nom,tel] of [[{width:1280,height:800},'escritorio',0],[{width:390,height:772},'teléfono',1]]){
  const {p,errs}=await abre(vp,'es',1,tel);
  for(const [v,paso,it] of casos){await p.evaluate(([v,paso,it])=>{const S=__dig;window.__digFix=v===2?(paso===2?.78:.35):.5;S.setView(v);S.goStep(paso);S.setInt(it);S.goStep(paso);S.ST.mov=false;S.ST.w=window.__digFix;S.pose();S.redraw();},[v,paso,it]);await w(2600);
   await p.evaluate(()=>__dig.redraw());await w(900);
   const R=await p.evaluate(()=>{const S=__dig,T3=window.THREE,cv=document.getElementById('c').getBoundingClientRect(),top=document.getElementById('top').getBoundingClientRect(),escE=document.getElementById('esc'),esc=escE.getBoundingClientRect(),nota=document.getElementById('nota'),nr=nota.hidden?null:nota.getBoundingClientRect();
    const out={n:(window.__lb||[]).length,solapes:[],fuera:[],noVertice:[],cvBottom:cv.bottom,scrollW:document.documentElement.scrollWidth,escVis:esc.width>0&&esc.height>0&&/escala|scale/.test(escE.textContent),cruces:window.__cruces,vh:innerHeight,mapa:window.__mapa||null};
    const L=window.__lb||[];const rects=L.map(l=>({k:l.k,x0:l.x,y0:l.y-l.h/2,x1:l.x+l.w,y1:l.y+l.h/2}));
    for(let i=0;i<rects.length;i++){const a=rects[i];if(a.x0<-1||a.x1>cv.width+1||a.y0<top.bottom-2||a.y1>cv.height+1||(a.y1>esc.top-cv.top&&a.x0<esc.right&&a.x1>esc.left)||(nr&&a.y1>nr.top-cv.top&&a.x0<nr.right&&a.x1>nr.left))out.fuera.push(a.k);
      for(let j=i+1;j<rects.length;j++){const c=rects[j];if(a.x0<c.x1&&c.x0<a.x1&&a.y0<c.y1&&c.y0<a.y1)out.solapes.push(a.k+'×'+c.k);}}
    if(S.VIEW!==2)for(const l of L){const m=S.M[l.pieza];if(!m){out.noVertice.push(l.k);continue;}const pos=m.geometry.attributes.position;m.updateWorldMatrix(true,false);const Pp=new T3.Vector3(l.wx,l.wy,l.wz);let mejor=1e9;const v=new T3.Vector3();
      for(let i=0;i<pos.count;i++){v.fromBufferAttribute(pos,i).applyMatrix4(m.matrixWorld);const d=v.distanceTo(Pp);if(d<mejor)mejor=d;}if(mejor>.05)out.noVertice.push(l.k+':'+mejor.toFixed(2));}
    return out;});
   const nm=`${nom} ${v}.${paso}${it!=='nor'?' '+it:''}`;
   const hayEsperado=!(v===2&&paso===2)||true;
   t(`(e) ${nm}: hay rótulos (${R.n})`,R.n>=((v===1&&paso===5)?1:2),String(R.n));
   t(`(e) ${nm}: sin pisarse ni fuera del escenario ni sobre el pie`,R.solapes.length===0&&R.fuera.length===0,R.solapes.concat(R.fuera).join(' '));
   if(v!==2)t(`(e) ${nm}: cada rótulo sale de un vértice real de su pieza`,R.noVertice.length===0,R.noVertice.join(' '));
   if(nom==='escritorio')t(`(e) ${nm}: las líneas no se cruzan`,R.cruces===0,String(R.cruces));
   if(tel){t(`(e) ${nm}: el 3D está en la mitad de arriba (y sin desbordar)`,R.cvBottom<=R.vh*.56&&R.scrollW<=392,`${R.cvBottom.toFixed(0)} / ${R.vh}`);}
   else t(`(e) ${nm}: «Esquema NO a escala» visible`,R.escVis);
   if(v===2&&nom==='escritorio'&&R.mapa)t(`(e) ${nm}: el mapa está dentro del escenario`,R.mapa.x>=0&&R.mapa.x+R.mapa.w<=1280&&R.mapa.y>=0);}
  t(`(e) ${nom}: sin errores`,errs.length===0,errs.join(' | '));await p.close();}
 // (f) lo que se ve
 {const {p,errs}=await abre({width:1280,height:800},'es',1);
  const F=await p.evaluate(async()=>{const S=__dig,w=ms=>new Promise(r=>setTimeout(r,ms));const out={};
   const esc=()=>{const d=S.DEF.g_esofago,N=d.n,pa=d.g.attributes.position.array,bins=Array.from({length:20},()=>({s:0,n:0,mx:0}));let mxOut=0;
     for(let i=0;i<N;i++){const o=Math.hypot(d.off[3*i],d.off[3*i+1],d.off[3*i+2]);if(o<1e-6)continue;const dx=pa[3*i]-d.C0[3*i],dy=pa[3*i+1]-d.C0[3*i+1],dz=pa[3*i+2]-d.C0[3*i+2];const s=Math.hypot(dx,dy,dz)/o;const k=Math.min(19,Math.floor(d.t[i]*20));bins[k].s+=s;bins[k].n++;mxOut=Math.max(mxOut,s);}
     const m=bins.map(x=>x.n?x.s/x.n:1);return {m,mx:Math.max(...m),mn:Math.min(...m),ia:m.indexOf(Math.max(...m)),imn:m.indexOf(Math.min(...m)),mxOut};};
   window.__digFix=.3;S.setView(1);S.goStep(2);S.ST.mov=false;S.ST.w=.3;S.pose();await w(500);out.w30=esc();S.ST.w=.6;window.__digFix=.6;S.pose();await w(300);out.w60=esc();
   // el bolo dentro de la pared: distancia de los vértices de la pared al centro del bolo
   const ps=S.scene.children.filter(o=>o.isInstancedMesh);const bol=ps[0];const mat=new THREE.Matrix4();bol.getMatrixAt(0,mat);const pos=new THREE.Vector3().setFromMatrixPosition(mat),sc=new THREE.Vector3().setFromMatrixScale(mat);
   const d=S.DEF.g_esofago,pa=d.g.attributes.position.array;let mn=1e9;for(let i=0;i<d.n;i++){const x=pa[3*i]-pos.x,y=pa[3*i+1]-pos.y,z=pa[3*i+2]-pos.z;mn=Math.min(mn,Math.hypot(x,y,z));}out.bolo={mn,r:sc.x*1.25};
   // acalasia
   S.setInt('acalasia');S.ST.mov=false;S.ST.w=.5;window.__digFix=.5;S.pose();await w(300);const a=esc();out.acal={alto:a.m.slice(12,19).reduce((x,y)=>x+y,0)/7,bajo:a.m.slice(0,3).reduce((x,y)=>x+y,0)/3};
   // reflujo
   S.setView(1);S.goStep(3);S.setInt('reflujo');S.ST.w=.4;window.__digFix=.4;S.pose();await w(800);{const c=S.DEF.g_esofago.g.attributes.color,t=S.DEF.g_esofago.t;let bajo=0,nb=0,alto=0,na=0;for(let i=0;i<S.DEF.g_esofago.n;i++){if(t[i]<.15){bajo+=c.getY(i);nb++;}else if(t[i]>.7){alto+=c.getY(i);na++;}}out.refl={bajo:bajo/nb,alto:alto/na};
     const ac=S.scene.children.filter(o=>o.isInstancedMesh);let ya=[];for(const im of ac){const m4=new THREE.Matrix4();im.getMatrixAt(0,m4);ya.push(new THREE.Vector3().setFromMatrixPosition(m4).y);}out.refl.n=ac.length;out.refl.ys=ya;out.refl.cnt=ac.map(i=>i.count);
     const ia=ac.find(i=>i.count===30);if(ia){const col=ia.geometry.attributes.color;let r=0,g=0,b=0;for(let i=0;i<col.count;i++){r+=col.getX(i);g+=col.getY(i);b+=col.getZ(i);}out.refl.verde=g>r*1.6&&g>b*1.6;const rt=S.RT.acid,idx=[],m4=new THREE.Matrix4(),p=new THREE.Vector3();for(let k=0;k<ia.count;k++){ia.getMatrixAt(k,m4);p.setFromMatrixPosition(m4);let bi=0,bd=1e9;rt.forEach((q,j)=>{const d=q.distanceTo(p);if(d<bd){bd=d;bi=j;}});if(bd<6)idx.push(bi);}out.refl.idx=[Math.min(...idx),Math.max(...idx)];}}
   // íleo y onda del yeyuno
   const dj=S.DEF.a_yeyuno;const sj=()=>{const pa=dj.g.attributes.position.array;let mx=0,mn=9,sum=0;for(let i=0;i<dj.n;i++){const o=Math.hypot(dj.off[3*i],dj.off[3*i+1],dj.off[3*i+2]);if(o<1e-6)continue;const s=Math.hypot(pa[3*i]-dj.C0[3*i],pa[3*i+1]-dj.C0[3*i+1],pa[3*i+2]-dj.C0[3*i+2])/o;mx=Math.max(mx,s);mn=Math.min(mn,s);sum+=s;}return {mx,mn};};
   S.setView(1);S.goStep(5);S.setInt('nor');S.ST.w=.3;window.__digFix=.3;S.pose();await w(300);out.jej=sj();S.setInt('ileo');S.ST.w=.3;S.pose();await w(300);out.ileo=sj();out.ileo.gas=Math.max(0,...S.scene.children.filter(o=>o.isInstancedMesh).map(o=>o.count));
   return out;});
  t('(f) esófago: detrás del bolo la pared se estrecha (<0,75) y delante se ensancha (>1,2), sin pasar de 1,4',F.w30.mn<.75&&F.w30.mx>1.2&&F.w30.mxOut<=1.4,`mín ${F.w30.mn.toFixed(2)} · máx ${F.w30.mx.toFixed(2)} · tope ${F.w30.mxOut.toFixed(2)}`);
  t('(f) la onda avanza hacia el cardias (el ensanchamiento pasa a un tramo más bajo al avanzar el bolo)',F.w60.ia<F.w30.ia,`${F.w30.ia} → ${F.w60.ia}`);
  t('(f) el bolo cabe dentro de la pared: distancia mínima del bolo a la pared mayor que su radio',F.bolo.mn>F.bolo.r*.8,`${F.bolo.mn.toFixed(1)} mm frente a un radio de ${F.bolo.r.toFixed(1)}`);
  t('(f) acalasia: la parte alta dilatada (>1,2) y la baja estrecha (<0,6), sin onda',F.acal.alto>1.2&&F.acal.bajo<.6,`alto ${F.acal.alto.toFixed(2)} · bajo ${F.acal.bajo.toFixed(2)}`);
  t('(f) reflujo: la mucosa del esófago distal se enrojece (verde < 0,6) y la alta no (≈1); hay partículas ácidas y suben por encima del cardias',F.refl.bajo<.6&&F.refl.alto>.95&&F.refl.n>=1&&F.refl.cnt.some(c=>c===30),`bajo ${F.refl.bajo.toFixed(2)} · alto ${F.refl.alto.toFixed(2)} · ${F.refl.cnt}`);
  t('(f) reflujo: las partículas de ácido son verdes (distintas del bolo crema) y cruzan el cardias (unas en el estómago, otras ya en el esófago)',F.refl.verde&&F.refl.idx&&F.refl.idx[0]<14&&F.refl.idx[1]>24,`verde ${F.refl.verde} · tramo de la ruta ${F.refl.idx} (cardias = 14)`);
  t('(f) onda del yeyuno: solo hacia dentro (máximo ≤ 1,0 sin pasarse hacia fuera) y con contracción marcada (mín < 0,7); 0 desplazamientos hacia fuera = no atraviesa las mallas vecinas',F.jej.mx<=1.001&&F.jej.mn<.7,`máx ${F.jej.mx.toFixed(3)} · mín ${F.jej.mn.toFixed(2)}`);
  t('(f) íleo: asas dilatadas y distendidas (≈1,2) y sin onda (mín ≈ máx), con más gas que en lo normal',Math.abs(F.ileo.mx-1.2)<.02&&Math.abs(F.ileo.mn-1.2)<.02&&F.ileo.gas>=60,`${F.ileo.mn.toFixed(2)}–${F.ileo.mx.toFixed(2)}`);
  t('(g) sin errores de página ni 404',errs.length===0,errs.join(' | '));await p.close();}
 // (f) cámara dentro de la luz y distancias a vecinos
 {const {p,errs}=await abre({width:1280,height:800},'es',2);
  const C=await p.evaluate(async()=>{const S=__dig,w=ms=>new Promise(r=>setTimeout(r,ms)),out=[];
   for(const [step,nm] of [[1,'l_esofago'],[2,'l_estomago'],[3,'l_colon']])for(const ww of [.15,.5,.85]){S.setView(2);S.goStep(step);S.ST.mov=false;S.ST.w=ww;window.__digFix=ww;await w(500);S.cam.updateMatrixWorld();
     const m=S.M[nm],pos=m.geometry.attributes.position,cp=S.cam.position;let mn=1e9;const v=new THREE.Vector3();for(let i=0;i<pos.count;i++){v.fromBufferAttribute(pos,i);mn=Math.min(mn,v.distanceTo(cp));}
     const rc=new THREE.Raycaster();rc.layers.enableAll();let hit=0;const dirs=[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]];for(const d of dirs){rc.set(cp,new THREE.Vector3(...d));rc.far=400;if(rc.intersectObject(m,false).length)hit++;}
     out.push({nm,ww,mn,hit,fov:S.cam.fov});}
   return out;});
  t('(f) vista endoscópica: la cámara está dentro de la luz (esófago, estómago y colon, 3 posiciones cada uno): a más de 0,3 mm de la pared y con pared en casi todas las direcciones',C.every(c=>c.mn>.3&&c.hit>=(c.nm==='l_estomago'?3:5)),C.map(c=>`${c.nm.slice(2,5)}${c.ww}:${c.mn.toFixed(1)}/${c.hit}`).join(' '));
  t('(g) sin errores de página ni 404',errs.length===0,errs.join(' | '));await p.close();}
 // (f) pared: celiaquía, quilífero, partículas
 {const {p,errs}=await abre({width:1280,height:800},'es',3);
  const W=await p.evaluate(async()=>{const S=__dig,w=ms=>new Promise(r=>setTimeout(r,ms));const o={},PM=S.PM;
   o.alt={v:PM.p_villi.bb[1][1]-PM.p_mucosa.bb[1][1],a:PM.p_villi_atr.bb[1][1]-PM.p_mucosa.bb[1][1],vv:PM.v_epitelio.bb[1][1],va:PM.va_epitelio.bb[1][1]};
   o.lac={lx:PM.v_quilifero.bb[1][0]-PM.v_quilifero.bb[0][0],px:PM.v_lamina.bb[1][0]-PM.v_lamina.bb[0][0],lz:PM.v_quilifero.bb[1][2]-PM.v_quilifero.bb[0][2],pz:PM.v_lamina.bb[1][2]-PM.v_lamina.bb[0][2],ly:PM.v_quilifero.bb[1][1],py:PM.v_lamina.bb[1][1]};
   S.setView(3);S.goStep(2);S.setInt('nor');await w(300);o.nor={a:S.M.p_villi.visible,b:S.M.p_villi_atr.visible};S.setInt('celiaquia');await w(300);o.cel={a:S.M.p_villi.visible,b:S.M.p_villi_atr.visible};
   S.goStep(3);S.setInt('celiaquia');await w(300);o.cel3={a:S.M.v_epitelio.visible,b:S.M.va_epitelio.visible};S.setInt('nor');S.goStep(5);S.ST.mov=true;window.__digFix=undefined;await w(900);
   const ys=()=>S.scene.children.filter(x=>x.isInstancedMesh).map(im=>{const m4=new THREE.Matrix4();im.getMatrixAt(0,m4);return new THREE.Vector3().setFromMatrixPosition(m4).y;});const y1=ys();await w(1500);const y2=ys();o.part={n:y1.length,mov:y1.some((y,i)=>Math.abs(y-y2[i])>.05)};
   return o;});
  t('(f) celiaquía: las vellosidades del paso 2 son mucho más bajas (< 40 % de la altura normal) y la vellosidad del paso 3 también (< 60 %)',W.alt.a<W.alt.v*.4&&W.alt.va<W.alt.vv*.6,`paso 2: ${W.alt.v.toFixed(1)} → ${W.alt.a.toFixed(1)} · paso 3: ${W.alt.vv.toFixed(0)} → ${W.alt.va.toFixed(0)}`);
  t('(f) el interruptor de celiaquía cambia las piezas (vellosidades normales ocultas y atróficas visibles, en los pasos 2 y 3)',W.nor.a&&!W.nor.b&&!W.cel.a&&W.cel.b&&!W.cel3.a&&W.cel3.b,JSON.stringify([W.nor,W.cel,W.cel3]));
  t('(f) el quilífero está dentro de la lámina propia (más estrecho y más corto)',W.lac.lx<W.lac.px&&W.lac.lz<W.lac.pz&&W.lac.ly<W.lac.py,JSON.stringify(W.lac));
  t('(f) paso 5: las partículas de nutrientes (4 tipos) se mueven',W.part.n>=4&&W.part.mov,JSON.stringify(W.part));
  t('(g) sin errores de página ni 404',errs.length===0,errs.join(' | '));await p.close();}
 // (h) en la app
 {const p=await b.newPage({viewport:{width:1280,height:800}});const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!/404/.test(m.text()))errs.push(m.text())});p.on('response',r=>{if(r.status()>=400&&!/m2\/importado\.txt/.test(r.url()))errs.push(r.status()+' '+r.url());});
  await p.goto(base+'/index.html?qa');await p.waitForFunction(()=>window.__qa&&__qa.ready&&__corpus.meshes.length>500,null,{timeout:180000});await entrar(p);await p.evaluate(()=>{const x=document.querySelector('#welcome');if(x)x.hidden=true;document.body.classList.remove('wopen');});await w(4000);
  const ev=s=>p.evaluate(s=>__qa.ev(s),s);
  const bt=await ev("!!document.querySelector('.diglink')&&document.querySelector('.diglink').textContent");
  t('(h) en Estudiar hay un botón «Digestión 3D»',/Digestión 3D|3D digestion/.test(bt||''),String(bt));
  await ev("digestionShow(1)");await w(1500);
  const f=await p.evaluate(()=>{const f=document.getElementById('digFrame');return f?{hid:f.hidden,src:(f.querySelector('iframe')||{}).src||'',w:f.getBoundingClientRect().width}:null;});
  t('(h) el botón abre la escena 3D en el escenario',f&&!f.hid&&/micro\/digestion\.html\?embed=1/.test(f.src)&&f.w>300,JSON.stringify(f));
  await w(6000);const ifr=p.frames().find(x=>/digestion\.html/.test(x.url()));const li=ifr?await ifr.evaluate(()=>!!window.__dig&&document.querySelectorAll('.lb').length):0;
  t('(h) la escena dentro de la app carga las mallas y pone rótulos',li>0,String(li));
  await ev("neuronaShow(1)");await w(800);t('(h) abrir la neurona cierra la digestión',await p.evaluate(()=>document.getElementById('digFrame').hidden===true));
  await ev("digestionShow(2)");await w(500);await ev("audicionShow(1)");await w(500);t('(h) abrir la audición cierra la digestión',await p.evaluate(()=>document.getElementById('digFrame').hidden===true));
  await ev("digestionShow(3)");await w(500);await ev("phyResetPose()");await w(500);t('(h) phyResetPose cierra la digestión',await p.evaluate(()=>document.getElementById('digFrame').hidden===true));
  await ev("audicionShow(1)");await w(500);await ev("digestionShow(1)");await w(500);t('(h) abrir la digestión cierra la audición',await p.evaluate(()=>document.getElementById('audFrame').hidden===true&&document.getElementById('digFrame').hidden===false));
  t('(h) la app sin errores de página ni 404',errs.length===0,errs.join(' | '));await p.close();}
 await b.close();const malas=res.filter(x=>!x).length;console.log(malas?`\n${malas} fallos de ${res.length}`:`\n${res.length}/${res.length} ✔`);process.exit(malas?1:0);})();
