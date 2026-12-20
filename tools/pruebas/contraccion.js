// B12.4 · Prueba de aceptación de la contracción muscular (micro/contraccion.html, integrada en la app).
//  (a) 5 vistas (niveles 5 pasos, deslizamiento 3, puentes cruzados 5, acoplamiento 5, longitud-tensión 5), cada paso con texto es/en y cita o «sin confirmar»;
//  (b) citas exactas: rigor CHI 103, tetania GRA 1155, distrofia GRA 101 y CHI 36, longitud-tensión CHI 122 y NEU 48, ciclo CHI 101, bandas CHI 96;
//  (c) 0 primitivas (guion, página, parte de la app, sin microSarc), contraccion.glb ≤ 1,5 MB, plantillas y cabeza con objetivos «suelta» y «armada»;
//  (d) sin conexión: sw.js precarga las tres piezas y la página no pide nada fuera de su origen;
//  (e) rótulos (todas las vistas y niveles, escritorio y teléfono): sobre un vértice real y visible de su pieza, sin pisarse, fuera de los avisos; 3D en la mitad de arriba en 390×772;
//  (f) la ciencia y la clínica se ven: el sarcómero se acorta con la banda A constante y I y H más estrechas; longitud-tensión con el máximo de cabezas en contacto cerca del reposo;
//      ciclo (ATP → suelta → armada → golpe → ADP) con el filamento fino desplazado; rigor mortis (sin ATP: cabeza fija, sin desplazamiento); acoplamiento (potencial, calcio, tropomiosina abierta,
//      sarcómero corto, recaptación); tetania (calcio extracelular escaso y contracción sin relajar); distrofia (sarcolema roto en lugar del normal);
//  (g) «Esquema NO a escala», «pendiente de revisión profesional» y «sin confirmar» presentes; aviso de interpolación visible en las vistas 2, 4 y 5;
//  (h) en la app: botón «Contracción muscular 3D», el paso mi1 abre la escena y los demás la cierran, el sarcómero antiguo (primitivas) ya no está; sin errores ni 404.
// Uso (desde la raíz): python -m http.server 9001 &  NODE_PATH=<node_modules con playwright> node tools/pruebas/contraccion.js http://localhost:9001
const {chromium}=require('playwright');const fs=require('fs');const path=require('path');
const base=(process.argv[2]||'http://localhost:9001').replace(/\/$/,'');
const raiz=path.join(__dirname,'..','..');
const w=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{const b=await chromium.launch({args:['--use-angle=d3d11','--ignore-gpu-blocklist','--enable-gpu']});const res=[];const t=(nom,c,det)=>{res.push(!!c);console.log((c?'✔ ':'✘ ')+nom+(det?'  '+det:''));};
 const py=fs.readFileSync(path.join(raiz,'tools/neuro/sarcomero.py'),'utf8'),ht=fs.readFileSync(path.join(raiz,'micro/contraccion.html'),'utf8'),pj=fs.readFileSync(path.join(raiz,'src/70k-contraccion.js'),'utf8'),sw=fs.readFileSync(path.join(raiz,'sw.js'),'utf8'),ix=fs.readFileSync(path.join(raiz,'index.html'),'utf8'),s49=fs.readFileSync(path.join(raiz,'src/49-microscopio-y-rutas.js'),'utf8');
 const PRIM=/(IcosahedronGeometry|SphereGeometry|CylinderGeometry|BoxGeometry|TorusGeometry|CapsuleGeometry|ConeGeometry|PlaneGeometry|CircleGeometry)/;
 t('(c) el guion de Blender no usa ninguna primitiva (primitive_*, ico_sphere, uv_sphere…)',!/primitive_|ico_sphere|uv_sphere|primitive_cube|primitive_cylinder/.test(py.replace(/#.*$/gm,'').replace(/"""[\s\S]*?"""/g,'')));
 t('(c) la página micro/contraccion.html y su parte en la app no crean geometrías primitivas de three.js',!PRIM.test(ht)&&!PRIM.test(pj));
 t('(c) el sarcómero antiguo hecho con primitivas (microSarc) ya no existe en la app',!/microSarc/.test(ix)&&!/microSarc/.test(s49));
 const glb=fs.statSync(path.join(raiz,'micro/contraccion.glb')).size,js=JSON.parse(fs.readFileSync(path.join(raiz,'micro/contraccion.json'),'utf8'));
 t('(c) contraccion.glb ≤ 1,5 MB y todas las piezas con vértices',glb<=1.5e6&&Object.values(js.piezas).every(p=>p.nv>20),`${(glb/1024).toFixed(0)} KB · ${Object.keys(js.piezas).length} piezas · ${Object.values(js.piezas).reduce((a,p)=>a+p.nt,0)} triángulos`);
 t('(c) hay plantillas de filamentos (grueso, actina, tropomiosina-troponina), cabeza, disco Z, línea M, titina, ion, ATP, ADP y Pi',['tpl_grueso','tpl_cabeza','tpl_actina','tpl_regulador','tpl_z','tpl_m','tpl_titina','tpl_ion','tpl_atp','tpl_adp','tpl_pi'].every(n=>js.piezas[n]));
 t('(c) las cabezas del ciclo tienen los objetivos de forma «suelta» y «armada» con la misma topología',['c3_cab_1','c3_cab_2','c3_cab_3'].every(n=>js.piezas[n].mo.join()==='suelta,armada'));
 t('(c) niveles: epimisio, fascículos, perimisio, tendón, fibras, endomisio, sarcolema, miofibrillas bandeadas, túbulos T y variante distrófica',['n1_epimisio','n1_fasciculos','n1_perimisio','n1_tendon_d','n2_fibras','n2_endomisio','n3_sarcolema','n3_miofibrillas','n3_tubulos_t','n3_reticulo','d3_sarcolema','d3_miofibrillas','d3_restos','e4_cisternas','e4_ryr','e4_dhpr','e4_bombas'].every(n=>js.piezas[n]));
 t('(d) sw.js precarga las tres piezas de la escena',['micro/contraccion.html','micro/contraccion.glb','micro/contraccion.json'].every(f=>sw.includes(f)));
 async function abre(vp,lang,v,tel,s){const p=await b.newPage({viewport:vp,isMobile:!!tel,hasTouch:!!tel});const errs=[],ext=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error')errs.push(m.text())});p.on('request',r=>{if(!r.url().startsWith(base)&&!r.url().startsWith('data:')&&!r.url().startsWith('blob:'))ext.push(r.url());});
  await p.goto(`${base}/micro/contraccion.html?qa&lang=${lang}&v=${v||1}${s?'&s='+s:''}`);await p.waitForFunction(()=>window.__listo,null,{timeout:60000});await w(1200);return {p,errs,ext};}
 // (a) (b) (g) textos
 {const {p,errs,ext}=await abre({width:1280,height:800},'es');
  const D=await p.evaluate(()=>{const o={};for(const l of ['es','en']){const T0=T[l];const cita=/(CHI (pág\. PDF|PDF p\.) \d+|NEU p\. \d+|GRA (pág\. PDF|PDF p\.) \d+|sin confirmar|unconfirmed)/i;
    o[l]={pasos:Object.fromEntries([1,2,3,4,5].map(v=>[v,T0.pasos[v].map(x=>x.length===3&&x[0].length>3&&x[1].length>60&&x[2].length>2&&cita.test(x[2]+' '+x[1]))])),
      n:Object.fromEntries([1,2,3,4,5].map(v=>[v,T0.pasos[v].length])),fi:Object.keys(T0.fi),
      fiOk:Object.entries(T0.fi).map(([k,x])=>[k,x[0].length>2&&x[1].length>25&&cita.test(x[1])]),
      intOk:Object.entries(T0.int).map(([k,x])=>[k,x[0].length>2&&cita.test(x[1])]),ints:Object.keys(T0.int),clinOk:Object.entries(T0.clin).map(([k,x])=>[k,cita.test(x[1])]),pend:/revisión profesional|professional review/.test(T0.pend),esc:/NO a escala|NOT to scale/.test(T0.esc+T0.esc2),
      interp:/interpolad/.test(T0.interp)||/interpolated/.test(T0.interp),sinc:/sin confirmar|unconfirmed/.test(JSON.stringify(T0))};}
    return {o,NP:window.__con.NP,labs:Object.keys(window.__con.ROT().reduce((a,q)=>(a[q.k]=1,a),{}))};});
  t('(a) niveles 5 pasos, deslizamiento 3, puentes cruzados 5, acoplamiento 5 y longitud-tensión 5, con título, texto y cita en es y en',[1,2,3,4,5].every(v=>D.o.es.n[v]===D.NP[v]&&D.o.en.n[v]===D.NP[v])&&D.NP[2]===3&&[1,3,4,5].every(v=>D.NP[v]===5)&&[1,2,3,4,5].every(v=>D.o.es.pasos[v].every(Boolean)&&D.o.en.pasos[v].every(Boolean)));
  const ord=await p.evaluate(()=>[1,2,3,4,5].map(k=>T.es.pasos[1][k-1][0]).concat([1,2,3,4,5].map(k=>T.es.pasos[3][k-1][0]),[1,2,3,4,5].map(k=>T.es.pasos[4][k-1][0])));
  t('(a) niveles en orden: músculo, fascículo, fibra, miofibrilla, sarcómero; ciclo: rigor, ATP, hidrólisis, golpe, ADP; acoplamiento: potencial, túbulos T, calcio, troponina, recaptación',/Músculo/.test(ord[0])&&/Fascículo/.test(ord[1])&&/Fibra/.test(ord[2])&&/Miofibrilla/.test(ord[3])&&/Sarcómero/.test(ord[4])&&/rigor/i.test(ord[5])&&/ATP/.test(ord[6])&&/Hidrólisis/.test(ord[7])&&/Golpe/.test(ord[8])&&/ADP/.test(ord[9])&&/sarcolema/i.test(ord[10])&&/T/.test(ord[11])&&/calcio/i.test(ord[12])&&/calcio/i.test(ord[13])&&/relajación/i.test(ord[14]));
  t('(g) es y en tienen las mismas fichas e intervenciones',JSON.stringify(D.o.es.fi)===JSON.stringify(D.o.en.fi)&&JSON.stringify(D.o.es.ints)===JSON.stringify(D.o.en.ints));
  for(const l of ['es','en']){t(`(g) ${l}: todas las fichas (${D.o[l].fiOk.length}) llevan cita o dicen «sin confirmar»`,D.o[l].fiOk.every(x=>x[1]),D.o[l].fiOk.filter(x=>!x[1]).map(x=>x[0]).join(' '));
   t(`(g) ${l}: las intervenciones y los recuadros clínicos llevan cita o «sin confirmar»; «pendiente de revisión profesional», «NO a escala», aviso de interpolación y «sin confirmar»`,D.o[l].intOk.every(x=>x[1])&&D.o[l].clinOk.every(x=>x[1])&&D.o[l].pend&&D.o[l].esc&&D.o[l].interp&&D.o[l].sinc);}
  t('(g) todo rótulo tiene su ficha en es y en',D.labs.every(k=>D.o.es.fi.includes(k)&&D.o.en.fi.includes(k)),D.labs.filter(k=>!D.o.es.fi.includes(k)).join(' '));
  const C=await p.evaluate(()=>({r:T.es.int.rig[1],h:T.es.int.hca[1],d:T.es.int.dis[1],c3:T.es.pasos[3].map(x=>x[2]).join(' '),c5:T.es.pasos[5].map(x=>x[2]).join(' '),b:T.es.fi.bA[1],ch:T.es.ch5.nota,re:T.es.fi.regla[1]}));
  t('(b) citas exactas: rigor mortis CHI pág. PDF 103; hipocalcemia/tetania GRA pág. PDF 1155; distrofia GRA pág. PDF 101 y CHI pág. PDF 36; ciclo CHI pág. PDF 101; longitud-tensión CHI pág. PDF 122 y NEU p. 48; bandas CHI pág. PDF 96',
    /CHI pág\. PDF 103/.test(C.r)&&/GRA pág\. PDF 1155/.test(C.h)&&/GRA pág\. PDF 101/.test(C.d)&&/CHI pág\. PDF 36/.test(C.d)&&/CHI pág\. PDF 101/.test(C.c3)&&/CHI pág\. PDF 122/.test(C.c5)&&/NEU p\. 48/.test(C.c5)&&/CHI pág\. PDF 96/.test(C.b));
  t('(g) lo sin cita queda «sin confirmar»: mecanismo del tetania, causa de la distrofia, acoplamiento DHPR-RyR y las cifras de la figura 6.9 (OCR)',/sin confirmar/.test(C.h)&&/sin confirmar/.test(C.d)&&/sin confirmar/.test(await p.evaluate(()=>T.es.pasos[4][2][1]))&&/sin confirmar/.test(C.ch)&&/2,5.2,8/.test(C.re));
  t('(d) la página no pide nada fuera de su origen (sin conexión)',ext.length===0,ext.join(' '));
  t('(g) sin errores de página',errs.length===0,errs.join(' | '));await p.close();}
 // (e) rótulos y teléfono
 for(const [vp,nom,tel] of [[{width:1280,height:800},'escritorio',0],[{width:390,height:772},'teléfono',1]]){
  const {p,errs}=await abre(vp,'es',1,tel);
  const casos=[];for(let l=1;l<=5;l++)casos.push([1,l]);casos.push([2,2],[3,3],[4,3],[5,3]);
  for(const [v,paso] of casos){await p.evaluate(([v,paso])=>{const S=__con;if(S.VIEW!==v)S.setView(v);S.ST.run=false;S.setInt('nor');S.ST.t=paso*S.D;S.aplica();S.fit();S.ui(false);},[v,paso]);await w(1300);
   const R=await p.evaluate(()=>{const escE=document.getElementById('esc'),cv=document.getElementById('c').getBoundingClientRect(),top=document.getElementById('top').getBoundingClientRect(),esc=escE.getBoundingClientRect(),nota=document.getElementById('nota'),nr=nota.hidden?null:nota.getBoundingClientRect();
    const S=__con,T3=window.THREE,cm=S.camera,out={n:(window.__lb||[]).length,solapes:[],fuera:[],noVertice:[],ocluido:[],cvBottom:cv.bottom,scrollW:document.documentElement.scrollWidth,escVis:esc.width>0&&esc.height>0&&/NO a escala|NOT to scale/.test(escE.textContent),notaVis:!nr||(nr.width>0&&/interpol|Esquema de un|Longitudes/.test(nota.textContent)),cruces:window.__cruces};
    const L=window.__lb;const rects=L.map(l=>({k:l.k,x0:l.x,y0:l.y-l.h/2,x1:l.x+l.w,y1:l.y+l.h/2}));
    for(let i=0;i<rects.length;i++){const a=rects[i];if(a.x0<-1||a.x1>cv.width+1||a.y0<top.bottom-2||a.y1>cv.height+1||(a.y1>esc.top-cv.top&&a.x0<esc.right&&a.x1>esc.left)||(nr&&a.y1>nr.top-cv.top&&a.x0<nr.right&&a.x1>nr.left))out.fuera.push(a.k);
      for(let j=i+1;j<rects.length;j++){const c=rects[j];if(a.x0<c.x1&&c.x0<a.x1&&a.y0<c.y1&&c.y0<a.y1)out.solapes.push(a.k+'×'+c.k);}}
    for(const l of L){const m=S.M[l.pieza];const pos=m.geometry.attributes.position;m.updateWorldMatrix(true,false);const P=new T3.Vector3(l.wx,l.wy,l.wz);let mejor=1e9;const v=new T3.Vector3();
      for(let i=0;i<pos.count;i++){v.fromBufferAttribute(pos,i).applyMatrix4(m.matrixWorld);const d=v.distanceTo(P);if(d<mejor)mejor=d;}
      const pr=P.clone().project(cm),sx=(pr.x+1)/2*cv.width,sy=(1-pr.y)/2*cv.height;
      if(mejor>.05||Math.hypot(sx-l.sx,sy-l.sy)>1.2)out.noVertice.push(l.k+':'+mejor.toFixed(2));else{const o=cm.position,dir=P.clone().sub(o).normalize(),rc=new T3.Raycaster(o,dir,0,P.distanceTo(o)+.01);
        const bl=Object.values(S.M).filter(q=>{for(let z=q;z;z=z.parent)if(!z.visible)return false;return q.material&&!q.material.transparent&&q!==m;});const h=rc.intersectObjects(bl,false);if(h.length&&h[0].distance<P.distanceTo(o)-.35)out.ocluido.push(l.k+'←'+h[0].object.name);}}
    return out;});
   const nm=`${nom} vista ${v}${v===1?' nivel '+paso:' paso '+paso}`;
   t(`(e) ${nm}: ${R.n} rótulos, sobre un vértice real de su pieza, visibles, sin pisarse y fuera de los avisos`,R.n>=(nom==='teléfono'?3:4)&&!R.solapes.length&&!R.fuera.length&&!R.noVertice.length&&!R.ocluido.length,JSON.stringify({solapes:R.solapes,fuera:R.fuera,noVertice:R.noVertice,ocluido:R.ocluido}));
   if(nom==='escritorio')t(`(e) ${nm}: las líneas de los rótulos no se cruzan`,R.cruces===0,String(R.cruces));
   if(nom==='teléfono')t(`(e) ${nm}: el 3D queda en la mitad de arriba, sin desbordar, el aviso «NO a escala» y la nota de interpolación se ven`,R.cvBottom<=772*.52&&R.scrollW<=392&&R.escVis&&R.notaVis,`bottom ${R.cvBottom} scrollW ${R.scrollW}`);
   else t(`(e) ${nm}: el aviso «NO a escala» y la nota de interpolación se ven`,R.escVis&&R.notaVis);}
  t(`(e) ${nom}: sin errores de página`,errs.length===0,errs.join(' | '));await p.close();}
 // (f) la ciencia y la clínica se ven
 {const {p}=await abre({width:1280,height:800},'es',2);
  const ev=(v,tt,it)=>p.evaluate(([v,tt,it])=>{const S=__con;if(S.VIEW!==v)S.setView(v);S.ST.run=false;S.setInt(it||'nor');S.ST.t=tt*S.D;S.aplica();
    const o={L:S.S5.L,open:S.S5.open,nAct:S.S5.nAct};const b=S.S5.bands;o.A=+(b.A.scale.x*100).toFixed(1);o.I=+(b.Il.scale.x*100).toFixed(1);o.H=b.H.visible?+(b.H.scale.x*100).toFixed(1):0;
    const c=S.C3.stat||{};o.sU=c.sU;o.aU=c.aU;o.dx=c.dx;o.atp=S.C3.nuc.map(n=>n.atp.visible).join();o.adp=S.C3.nuc.map(n=>n.adp.visible).join();o.pi=S.C3.nuc.map(n=>n.pi.visible).join();
    const e=S.E4.stat||{};o.eopen=e.open;o.eL=e.L;o.ay=e.ay;o.apx=S.APX.userData.u.uP.value;o.apy=S.APYI.userData.u.uP.value;
    o.sarc=S.M.n3_sarcolema&&S.M.n3_sarcolema.visible;o.sarcd=S.M.d3_sarcolema&&S.M.d3_sarcolema.visible;o.mfd=S.M.d3_miofibrillas&&S.M.d3_miofibrillas.visible;o.restos=S.M.d3_restos&&S.M.d3_restos.visible;
    return o;},[v,tt,it]);
  const r1=await ev(2,1),r2=await ev(2,2),r3=await ev(2,3);
  t('(f) deslizamiento: la banda A no cambia (constante) y la banda I y la zona H se acortan de reposo a contraído; el sarcómero se acorta',Math.abs(r1.A-r3.A)<.01&&r3.I<r1.I-.01&&r3.H<r1.H&&r1.H>10&&r3.L<r1.L-30&&r2.L<r1.L&&r2.L>r3.L,JSON.stringify([r1,r2,r3]));
  t('(f) la tropomiosina está cerrada en reposo y abierta al contraer',r1.open<.05&&r3.open>.95);
  const l=[];for(let k=1;k<=5;k++)l.push(await ev(5,k));
  t('(f) longitud-tensión: las longitudes del modelo van de corta a larga (2,0 → 3,9 µm) y el número de cabezas en contacto es máximo hacia el reposo y casi nulo con el sarcómero muy alargado',l.every((x,i)=>i===0||x.L>l[i-1].L)&&l[4].nAct<l[2].nAct*.08&&l[2].nAct>l[3].nAct&&l[3].nAct>l[4].nAct&&l[1].nAct>=l[2].nAct*.95,JSON.stringify(l.map(x=>[Math.round(x.L),x.nAct])));
  const rg=await p.evaluate(()=>{const c=__con.curve;return [c(2.0),c(2.5),c(2.7),c(3.3),c(3.9)].map(x=>+x.toFixed(2));});
  t('(f) la curva de longitud-tensión es una U invertida con la meseta en 2,5–2,8 µm',rg[2]>=rg[0]&&rg[2]>=rg[3]&&rg[1]>=.99&&rg[2]>=.9&&rg[3]<rg[2]&&rg[4]<.1,JSON.stringify(rg));
  const c1=await ev(3,1),c2=await ev(3,1.6),c3=await ev(3,2.9),c4=await ev(3,3.9),c5=await ev(3,5);const c0=await ev(3,.05);
  t('(f) ciclo: sin ATP en el paso 1; el ATP llega en el paso 2 y la cabeza se suelta (objetivo «suelta»); en el paso 3 pasa a «armada» con ADP y Pi; en el paso 4 el golpe desplaza el filamento fino 5,5 u hacia el centro y sale el Pi; en el paso 5 sale el ADP',
    c1.atp==='false,false,false'&&c2.atp==='true,true,true'&&c2.sU>.1&&c3.aU>.95&&c3.adp==='true,true,true'&&c3.pi==='true,true,true'&&c4.dx<-5&&c4.aU<.05&&c5.adp==='false,false,false'&&Math.abs(c5.dx+5.5)<.05,JSON.stringify([c1,c2,c3,c4,c5].map(x=>[x.atp,x.sU,x.aU,x.dx])));
  const q1=await ev(3,1,'rig'),q2=await ev(3,2,'rig'),q3=await ev(3,3,'rig'),q4=await ev(3,4,'rig'),q5=await ev(3,5,'rig');
  t('(f) rigor mortis (sin ATP): nunca aparece el ATP, la cabeza no se suelta ni se arma y el filamento fino no se desplaza en ningún paso',[q1,q2,q3,q4,q5].every(x=>x.atp==='false,false,false'&&x.sU===0&&x.aU===0&&x.dx===0&&x.adp==='false,false,false'),JSON.stringify([q2,q4].map(x=>[x.sU,x.aU,x.dx])));
  const e1=await ev(4,1),e2=await ev(4,2),e3=await ev(4,3),e4=await ev(4,4),e5=await ev(4,5);
  t('(f) acoplamiento: el potencial recorre el sarcolema (paso 1) y el túbulo T (paso 2), el calcio sale en el paso 3, la tropomiosina se abre y el sarcómero se acorta en el paso 4 y en el paso 5 se cierra y se relaja',e1.apx>150&&e2.apy<-25&&e3.eopen<.05&&e4.eopen>.95&&e4.eL<e1.eL-30&&e5.eopen<.05&&Math.abs(e5.eL-e1.eL)<1,JSON.stringify([e1.apx,e2.apy,e3.eopen,e4.eopen,e4.eL,e5.eopen,e5.eL]));
  const hc=await ev(4,5,'hca');
  const ions=await p.evaluate(()=>{const S=__con;const res={};for(const it of ['nor','hca']){S.setInt(it);S.ST.t=3*S.D;S.aplica();const ion=S.E4.lbl.parent.children.find(c=>c.isInstancedMesh&&c.count>40);const m=new window.THREE.Matrix4(),v=new window.THREE.Vector3();let n=0;for(let i=0;i<ion.count;i++){ion.getMatrixAt(i,m);v.setFromMatrixPosition(m);if(v.y>70&&v.y<110)n++;}res[it]=n;}return res;});
  t('(f) tetania (hipocalcemia): hay pocas partículas de calcio fuera de la fibra (3 frente a 24) y al final del paso 5 la tropomiosina sigue abierta y el sarcómero contraído, sin relajar',ions.hca<ions.nor/4&&ions.nor>=20&&hc.eopen>.95&&hc.eL<e1.eL-30,JSON.stringify([ions,hc.eopen,hc.eL]));
  const d0=await ev(1,3),dd=await ev(1,3,'dis');
  t('(f) distrofia: en el nivel «fibra» el sarcolema normal y las miofibrillas normales se sustituyen por el sarcolema roto, las miofibrillas desorganizadas y los restos',d0.sarc&&!d0.sarcd&&dd.sarcd&&dd.mfd&&dd.restos&&!dd.sarc,JSON.stringify([d0.sarc,d0.sarcd,dd.sarcd,dd.sarc]));
  await p.close();}
 // (h) en la app
 {const p=await b.newPage({viewport:{width:1360,height:860},locale:'es-ES'});const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('response',r=>{if(r.status()>=400&&!/importado\.txt/.test(r.url()))errs.push(r.status()+' '+r.url());});
  await p.goto(base+'/index.html?qa');await p.waitForFunction(()=>window.__qa&&__qa.ready&&__corpus.meshes.length>500,null,{timeout:180000});await p.evaluate(()=>{const x=document.querySelector('#welcome');if(x)x.hidden=true;document.body.classList.remove('wopen');});await w(4000);
  const ev=s=>p.evaluate(s=>__qa.ev(s),s);
  const bt=await ev("!!document.querySelector('.conlink')&&document.querySelector('.conlink').textContent");
  t('(h) en Estudiar hay un botón «Contracción muscular 3D»',/Contracción muscular 3D/.test(bt||''),String(bt));
  const i1=await ev("TOURS.micro.steps.findIndex(s=>s.id==='mi1')");
  await ev(`phyStart('micro',${i1})`);await w(6000);
  const f=await p.evaluate(()=>{const f=document.getElementById('conFrame');return f?{hid:f.hidden,src:(f.querySelector('iframe')||{}).src||'',w:f.getBoundingClientRect().width}:null;});
  t('(h) el paso «El sarcómero» (mi1) abre la escena 3D en el escenario',f&&!f.hid&&/micro\/contraccion\.html\?embed=1/.test(f.src)&&f.w>300,JSON.stringify(f));
  await w(2500);const ifr=p.frames().find(x=>/contraccion\.html/.test(x.url()));const li=ifr?await ifr.evaluate(()=>!!window.__listo&&document.querySelectorAll('.lb').length):0;
  t('(h) la escena dentro de la app carga las mallas y pone rótulos',li>0,String(li));
  await ev("neuronaShow(1)");await w(800);t('(h) abrir la neurona cierra la contracción (no se superponen)',await p.evaluate(()=>document.getElementById('conFrame').hidden===true));
  await ev("contraccionShow(2)");await w(500);await ev("sinapsisShow(1)");await w(500);t('(h) abrir la sinapsis cierra la contracción',await p.evaluate(()=>document.getElementById('conFrame').hidden===true));
  await ev("contraccionShow(3)");await w(500);await ev("phyResetPose()");await w(500);t('(h) phyResetPose cierra la contracción',await p.evaluate(()=>document.getElementById('conFrame').hidden===true));
  await ev(`phyStart('micro',${i1})`);await w(3000);await ev(`phyGo(${i1}+1)`);await w(2500);
  t('(h) al pasar al paso siguiente la escena se cierra',await p.evaluate(()=>{const f=document.getElementById('conFrame');return !f||f.hidden;}));
  t('(h) los textos del paso mi1 en es y en citan CHI y dicen que el esquema no está a escala y pendiente de revisión',await ev(`(()=>{const s=TOURS.micro.steps[${i1}];return /CHI pág\\. PDF 100/.test(s.es[1])&&/no está a escala/.test(s.es[1])&&/revisión profesional/.test(s.es[1])&&/CHI PDF p\\. 100/.test(s.en[1])&&/not to scale/.test(s.en[1]);})()`));
  t('(h) la app sin errores de página ni 404',errs.length===0,errs.join(' | '));await p.close();}
 await b.close();const malas=res.filter(x=>!x).length;console.log(malas?`\n${malas} fallos de ${res.length}`:`\n${res.length}/${res.length} ✔`);process.exit(malas?1:0);})();
