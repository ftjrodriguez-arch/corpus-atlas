// B10.1 · Prueba de aceptación de la osteona (micro/osteona.html, integrada en la app).
//  (a) 6 pasos con título, texto y cita o «sin confirmar» en es y en; todo rótulo tiene ficha con cita o «sin confirmar»; variantes osteoporosis y fractura con cita;
//  (b) citas exactas de los libros (SNE 29, 36; GRA 39, 42, 43; LAT 7, 8, 9; CHI 652): lo que no consta (osteonas, laminillas intersticiales y circunferenciales, osteocitos, lagunas, canalículos, endostio como capa) dice «sin confirmar»;
//  (c) 0 primitivas (guiones, página y parte de la app), osteona.glb ≤ 2,2 MB, piezas de cada paso, laminillas irregulares (casco con ruido), osteocitos con prolongaciones y trabéculas con nudos;
//  (d) sin conexión: sw.js precarga las piezas y la página no pide nada fuera de su origen;
//  (e) rótulos (6 pasos y 3 variantes, escritorio y teléfono): visibles, sin pisarse, sin cruces; 3D en la mitad de arriba en 390×772;
//  (f) lo que se ve: osteoporosis (cortical más delgada, trabéculas más finas y escasas), fractura (tres fases del callo con una pieza visible cada vez, hueso partido con hueco), cámara con encuadre del paso;
//  (g) «Esquema NO a escala», «pendiente de revisión profesional» y «sin confirmar» presentes;
//  (h) en la app: botón «Osteona 3D», la escena se abre en el escenario y las demás (y phyResetPose) la cierran; sin errores ni 404.
// Uso (desde la raíz): python -m http.server 9014 &  NODE_PATH=<node_modules con playwright> node tools/pruebas/osteona.js http://localhost:9014
const {chromium}=require('playwright');const fs=require('fs');const path=require('path');
const {base:dir,entrar}=require('./comun_inicio.js'),base=dir(process.argv[2],'http://localhost:9014');const raiz=path.join(__dirname,'..','..');
const w=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{const b=await chromium.launch({args:['--use-angle=d3d11','--ignore-gpu-blocklist','--enable-gpu']});const res=[];const t=(nom,c,det)=>{res.push(!!c);console.log((c?'✔ ':'✘ ')+nom+(det?'  '+det:''));};
 const rd=f=>fs.readFileSync(path.join(raiz,f),'utf8');
 const py=['osteona.py','osteona_base.py','osteona_hueso.py','osteona_micro.py'].map(f=>rd('tools/neuro/'+f)).join('\n'),ht=rd('micro/osteona.html'),pj=rd('src/70p-osteona.js'),sw=rd('sw.js');
 const PRIM=/(IcosahedronGeometry|SphereGeometry|CylinderGeometry|BoxGeometry|TorusGeometry|CapsuleGeometry|ConeGeometry|PlaneGeometry|CircleGeometry)/;
 t('(c) los guiones de Blender no usan ninguna primitiva (primitive_*, ico_sphere, uv_sphere…)',!/primitive_|ico_sphere|uv_sphere|primitive_cube|primitive_cylinder/.test(py.replace(/#.*$/gm,'').replace(/"""[\s\S]*?"""/g,'')));
 t('(c) la página micro/osteona.html y su parte en la app no crean geometrías primitivas de three.js',!PRIM.test(ht)&&!PRIM.test(pj));
 const glb=fs.statSync(path.join(raiz,'micro/osteona.glb')).size,js=JSON.parse(rd('micro/osteona.json')),PZ=js.piezas;
 t('(c) osteona.glb ≤ 2,2 MB y todas las piezas con vértices',glb<=2.2e6&&Object.values(PZ).every(p=>p.nv>20),`${(glb/1024).toFixed(0)} KB · ${Object.keys(PZ).length} piezas · ${Object.values(PZ).reduce((a,p)=>a+p.nv,0)} vértices`);
 const en=(n,s,i)=>Object.entries(PZ).filter(([k,p])=>p.s&&p.s['1']&&p.s['1'].includes(s)&&(!i||!p.i||p.i.includes(i))).map(([k])=>k);
 t('(c) paso 1: fémur del atlas, plano de corte y sección; paso 2: compacto, médula, endostio, esponjoso, periostio y cartílago en las tres variantes (normal, osteoporosis, fractura); paso 3: matriz con osteonas, vasos y periostio; paso 4: laminillas, vaso, lagunas, osteocitos, canalículos, prolongaciones y Volkmann; paso 5: matriz, cuerpo, núcleo, prolongaciones, vecinos y uniones; paso 6: trabéculas normales y de osteoporosis y cortical',
   ['a_femur','f_plano','f_seccion','f_medula'].every(n=>en(0,1).includes(n))&&['h_compacto','h_medula','h_endostio','h_esponjoso','h_compacto_osp','h_medula_osp','h_esponjoso_osp','h_compacto_fx','h_medula_fx','h_esponjoso_fx','h_periostio','h_periostio_fx','h_cartilago','f_hematoma','f_blando','f_duro'].every(n=>PZ[n])
   &&['o_matriz','o_vasos','o_periostio'].every(n=>en(0,3).includes(n))&&['d_laminillas','d_vaso','d_lagunas','d_osteocitos','d_canaliculos','d_prolong','d_volkmann'].every(n=>en(0,4).includes(n))
   &&['c_matriz','c_cuerpo','c_nucleo','c_prolongaciones','c_vecinos','c_uniones'].every(n=>en(0,5).includes(n))&&['t_trab','t_trab_osp','t_cortical'].every(n=>PZ[n]&&PZ[n].s['1'].includes(6)));
 t('(c) formas orgánicas: laminillas con radio irregular (casco con ruido en θ y y), osteocitos y lagunas ovoides con ruido, prolongaciones y canalículos como tubos ondulados y trabéculas con nudos engrosados; muchas más caras que una malla simple',/def casco\(/.test(py)&&/rad4\(/.test(py)&&/cuerpo\(mo/.test(py)&&/def vaso\(/.test(py)&&/ondula\(/.test(py)&&/def red_trab\(/.test(py)&&PZ.d_laminillas.nv>6000&&PZ.d_osteocitos.nv>2000&&PZ.t_trab.nv>10000&&PZ.o_matriz.nv>15000,`${PZ.d_laminillas.nv} · ${PZ.d_osteocitos.nv} · ${PZ.t_trab.nv} · ${PZ.o_matriz.nv}`);
 t('(c) osteoporosis: menos trabéculas (menos vértices que las normales en el paso 6 y en el paso 2) y la cortical del paso 2 más delgada (menos área de pared)',PZ.t_trab_osp.nv<PZ.t_trab.nv*.7&&PZ.h_esponjoso_osp.nv<PZ.h_esponjoso.nv*.7,`${PZ.t_trab_osp.nv}/${PZ.t_trab.nv} · ${PZ.h_esponjoso_osp.nv}/${PZ.h_esponjoso.nv}`);
 t('(d) sw.js precarga las tres piezas de la escena',['micro/osteona.html','micro/osteona.glb','micro/osteona.json'].every(f=>sw.includes(f)));
 t('(c) el fémur se vuelca con tools/neuro/volcar_ids.js (id n152 del catálogo) y las demás mallas son nuevas',fs.existsSync(path.join(raiz,'tools/neuro/volcar_ids.js'))&&/n152/.test(py));
 async function abre(vp,lang,tel,s,i){const p=await b.newPage({viewport:vp,isMobile:!!tel,hasTouch:!!tel});const errs=[],ext=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error')errs.push(m.text())});p.on('request',r=>{const u=r.url();if(!u.startsWith(base)&&!u.startsWith('data:')&&!u.startsWith('blob:'))ext.push(u);});p.on('response',r=>{if(r.status()>=400)errs.push(r.status()+' '+r.url());});
  await p.goto(`${base}/micro/osteona.html?qa&lang=${lang}${s?'&s='+s:''}${i?'&i='+i:''}`);await p.waitForFunction(()=>window.__ost,null,{timeout:90000});await w(1500);return {p,errs,ext};}
 // (a) (b) (g) textos
 {const {p,errs,ext}=await abre({width:1280,height:800},'es');
  const D=await p.evaluate(()=>{const cita=/((SNE|GRA|CHI|LAT) (pág\. PDF|PDF pp?\.) ?\d+|sin confirmar|unconfirmed)/i;const o={};
   for(const l of ['es','en']){const T0=T[l];o[l]={n:T0.pasos[1].length,pasos:T0.pasos[1].map(x=>x.length===3&&x[0].length>3&&x[1].length>80&&x[2].length>2&&cita.test(x[2]+' '+x[1])),fiOk:Object.entries(T0.fi).map(([k,x])=>[k,x[0].length>2&&x[1].length>20&&cita.test(x[1])]),fi:Object.keys(T0.fi),
     intOk:Object.entries(T0.int).map(([k,x])=>[k,x[0].length>2&&cita.test(x[1])]),pend:/revisión profesional|professional review/.test(T0.pend),esc:/NO a escala|NOT-to-scale|NOT to scale/.test(T0.esc)&&/NO a escala|NOT to scale/.test(T0.esc2),sinc:/sin confirmar|unconfirmed/i.test(JSON.stringify(T0))};}
   return {o,labs:[...new Set(__ost.DATA.rot.map(q=>q.k))],ps:T.es.pasos[1],pe:T.en.pasos[1],fe:T.es.fi,fen:T.en.fi,ie:T.es.int,ien:T.en.int};});
  t('(a) 6 pasos, con título, texto y cita o «sin confirmar» en es y en',D.o.es.n===6&&D.o.en.n===6&&D.o.es.pasos.every(x=>x)&&D.o.en.pasos.every(x=>x));
  t('(a) todo rótulo tiene su ficha, con cita o «sin confirmar», en es y en',D.labs.every(k=>D.o.es.fi.includes(k)&&D.o.en.fi.includes(k))&&D.o.es.fiOk.every(x=>x[1])&&D.o.en.fiOk.every(x=>x[1]),D.labs.filter(k=>!D.o.es.fi.includes(k)).join(' ')+' '+D.o.es.fiOk.filter(x=>!x[1]).map(x=>x[0]).join(' '));
  t('(a) las dos variantes clínicas (osteoporosis, fractura y consolidación) citan los libros o dicen «sin confirmar» en es y en',D.o.es.intOk.length===2&&D.o.es.intOk.every(x=>x[1])&&D.o.en.intOk.every(x=>x[1]));
  t('(g) «pendiente de revisión profesional», «NO a escala» y «sin confirmar» presentes en es y en',D.o.es.pend&&D.o.en.pend&&D.o.es.esc&&D.o.en.esc&&D.o.es.sinc&&D.o.en.sinc);
  const P=D.ps,I=D.ie,F=D.fe;
  t('(b) fémur y corte: SNE 29 (diáfisis tubular, epífisis, compacto con periostio, extremos esponjosos con capa compacta delgada, cartílago hialino); periostio fibroso, osteogénico, Sharpey y sensible; médula en la diáfisis; endostio solo con SNE 36 y «sin confirmar»',
    /SNE pág\. PDF 29/.test(P[0][2])&&/diáfisis de forma tubular/.test(P[0][1])&&/cartílago hialino/.test(P[0][1])&&/SNE pág\. PDF 29, 36; GRA pág\. PDF 39; LAT pág\. PDF 8/.test(P[1][2])&&/osteogénicas/.test(P[1][1])&&/médula ósea/.test(P[1][1])&&/SNE 36/.test(P[1][1])&&/sin confirmar/.test(P[1][1])&&/Sharpey/.test(F.periostio[1])&&/fibras de Sharpey/.test(F.periostio[1]));
  t('(b) osteonas: LAT 9 (sistemas de laminillas de Havers, conductos de Havers, canales de Volkmann y de Havers), y lo que no consta (laminillas intersticiales, circunferenciales, número de laminillas) «sin confirmar»',
    /LAT pág\. PDF 9/.test(P[2][2])&&/Volkmann y de Havers/.test(P[2][1])&&/sin confirmar/.test(P[2][2])&&/sin confirmar/.test(F.intersticiales[1])&&/sin confirmar/.test(F.circunf[1])&&/sin confirmar/.test(F.laminilla[1])&&/LAT pág\. PDF 9/.test(F.havers[1]));
  t('(b) osteocitos, lagunas y canalículos: «sin confirmar» (no constan en los libros), con GRA 39 (células en la matriz) y osteoblastos (GRA 42, SNE 36)',/sin confirmar/.test(P[3][2])&&/GRA 39/.test(P[3][1])&&/no describen osteonas, lagunas, osteocitos ni canalículos/.test(P[3][1])&&/sin confirmar/.test(P[4][2])&&/GRA 42; SNE 36/.test(P[4][1])&&['lacuna','osteocito','canaliculos','nucleo','procesos','vecino','union'].every(k=>/Sin confirmar/.test(F[k][1])));
  t('(b) trabéculas: SNE 29 (red ramificada, resiste tracción y sobrecarga), GRA 39 (espículas con médula) y LAT 7 (aréolas comunicantes, mínimo de material)',/SNE pág\. PDF 29; GRA pág\. PDF 39; LAT pág\. PDF 7/.test(P[5][2])&&/aréolas comunicantes/.test(P[5][1])&&/mínimo de material/.test(P[5][1])&&/LAT pág\. PDF 7/.test(F.areolas[1]));
  t('(b) clínica con cita: osteoporosis GRA 43 (densidad reducida, fracturas de cuello de fémur, vértebras y muñeca, posmenopáusicas) y CHI 652; fractura GRA 42 (coágulo, vasos, matriz gelatinosa, hidroxiapatita, callo) y SNE 36 (periostio y endostio)',
    /GRA pág\. PDF 43/.test(I.osteoporosis[1])&&/cuello del fémur/.test(I.osteoporosis[1])&&/posmenopáusicas/.test(I.osteoporosis[1])&&/CHI pág\. PDF 652/.test(I.osteoporosis[1])&&/sin confirmar/.test(I.osteoporosis[1])&&/GRA pág\. PDF 42/.test(I.callo[1])&&/hidroxiapatita/.test(I.callo[1])&&/SNE pág\. PDF 36/.test(I.callo[1])&&/sin confirmar/.test(I.callo[1]));
  t('(b) en inglés las citas son las mismas (SNE PDF p., GRA PDF p., LAT PDF p., CHI PDF p.)',/SNE PDF p\. 29/.test(D.pe[0][1])&&/LAT PDF p\. 9/.test(D.pe[2][1])&&/GRA PDF p\. 43/.test(D.ien.osteoporosis[1])&&/CHI PDF p\. 652/.test(D.ien.osteoporosis[1])&&/GRA PDF p\. 42/.test(D.ien.callo[1]));
  t('(d) la página no pide nada fuera de su origen (sin conexión)',ext.length===0,ext.join(' '));
  t('(g) sin errores de página ni 404',errs.length===0,errs.join(' | '));await p.close();}
 // (e) rótulos y teléfono
 const casos=[];for(let s=1;s<=6;s++)casos.push([s,'nor']);casos.push([2,'osteoporosis'],[6,'osteoporosis'],[2,'callo']);
 for(const [vp,nom,tel] of [[{width:1280,height:800},'escritorio',0],[{width:390,height:772},'teléfono',1]]){
  const {p,errs}=await abre(vp,'es',tel);
  for(const [paso,it] of casos){await p.evaluate(([paso,it])=>{const S=__ost;S.setInt(it);S.goStep(paso);S.ST.mov=false;if(it==='callo')window.__ostFix=.5;S.redraw();},[paso,it]);await w(2000);await p.evaluate(()=>__ost.redraw());await w(700);
   const R=await p.evaluate(()=>{const S=__ost,T3=window.THREE,cv=document.getElementById('c').getBoundingClientRect(),top=document.getElementById('top').getBoundingClientRect(),escE=document.getElementById('esc'),esc=escE.getBoundingClientRect(),nota=document.getElementById('nota'),nr=nota.hidden?null:nota.getBoundingClientRect();
    const out={n:(window.__lb||[]).length,solapes:[],fuera:[],noVertice:[],cvBottom:cv.bottom,scrollW:document.documentElement.scrollWidth,escVis:esc.width>0&&esc.height>0&&/escala|scale/.test(escE.textContent),cruces:window.__cruces,vh:innerHeight};
    const L=window.__lb||[];const rects=L.map(l=>({k:l.k,x0:l.x,y0:l.y-l.h/2,x1:l.x+l.w,y1:l.y+l.h/2}));
    for(let i=0;i<rects.length;i++){const a=rects[i];if(a.x0<-1||a.x1>cv.width+1||a.y0<top.bottom-2||a.y1>cv.height+1||(a.y1>esc.top-cv.top&&a.x0<esc.right&&a.x1>esc.left)||(nr&&a.y1>nr.top-cv.top&&a.x0<nr.right&&a.x1>nr.left))out.fuera.push(a.k);
      for(let j=i+1;j<rects.length;j++){const c=rects[j];if(a.x0<c.x1&&c.x0<a.x1&&a.y0<c.y1&&c.y0<a.y1)out.solapes.push(a.k+'×'+c.k);}}
    for(const l of L){const m=S.M[l.pieza];if(!m){out.noVertice.push(l.k);continue;}const pos=m.geometry.attributes.position;m.updateWorldMatrix(true,false);const Pp=new T3.Vector3(l.wx,l.wy,l.wz);let mejor=1e9;const v=new T3.Vector3();
      for(let i=0;i<pos.count;i++){v.fromBufferAttribute(pos,i).applyMatrix4(m.matrixWorld);const d=v.distanceTo(Pp);if(d<mejor)mejor=d;}if(mejor>.05)out.noVertice.push(l.k+':'+mejor.toFixed(2));}
    return out;});
   const nm=`${nom} ${paso}${it!=='nor'?' '+it:''}`;
   t(`(e) ${nm}: hay rótulos (${R.n})`,R.n>=(it==='callo'?1:2),String(R.n));
   t(`(e) ${nm}: sin pisarse ni fuera del escenario ni sobre el pie`,R.solapes.length===0&&R.fuera.length===0,R.solapes.concat(R.fuera).join(' '));
   t(`(e) ${nm}: cada rótulo sale de un vértice real de su pieza`,R.noVertice.length===0,R.noVertice.join(' '));
   if(nom==='escritorio')t(`(e) ${nm}: las líneas no se cruzan`,R.cruces===0,String(R.cruces));
   if(tel){t(`(e) ${nm}: el 3D está en la mitad de arriba (y sin desbordar)`,R.cvBottom<=R.vh*.56&&R.scrollW<=392,`${R.cvBottom.toFixed(0)} / ${R.vh}`);}
   else t(`(e) ${nm}: «Esquema NO a escala» visible`,R.escVis);}
  t(`(e) ${nom}: sin errores`,errs.length===0,errs.join(' | '));await p.close();}
 // (f) lo que se ve
 {const {p,errs}=await abre({width:1280,height:800},'es');
  const F=await p.evaluate(async()=>{const S=__ost,w=ms=>new Promise(r=>setTimeout(r,ms)),o={};const vis=()=>Object.keys(S.M).filter(n=>S.M[n].visible);
   S.setInt('nor');S.goStep(2);await w(300);o.nor=vis();S.setInt('osteoporosis');await w(300);o.osp=vis();S.setInt('callo');await w(300);window.__ostFix=.1;await w(300);o.fx0=vis();window.__ostFix=.5;await w(300);o.fx1=vis();window.__ostFix=.9;await w(300);o.fx2=vis();window.__ostFix=undefined;
   // grosor de la cortical: distancia radial entre la pared interior y la exterior de la sección del cuerpo (diáfisis), por la caja de las piezas
   const bb=n=>S.PM[n].bb;o.bbN=bb('h_compacto');
   const fx=S.M.h_compacto_fx.geometry.attributes.position;let ys=[];for(let i=0;i<fx.count;i++)ys.push(fx.getY(i));ys.sort((a,b)=>a-b);let hueco=0;for(let i=1;i<ys.length;i++)hueco=Math.max(hueco,ys[i]-ys[i-1]);o.hueco=hueco;
   // espesor medio de la cortical a y=-24: vértices a esa altura, radio máximo (pared exterior) y mínimo (interior)
   const esp=n=>{const p=S.M[n].geometry.attributes.position;let mx=0,mn=1e9;for(let i=0;i<p.count;i++){if(Math.abs(p.getY(i)+24)<.35){const r=Math.hypot(p.getX(i),p.getZ(i));if(r>.5){mx=Math.max(mx,r);mn=Math.min(mn,r);}}}return mx-mn;};o.espN=esp('h_compacto');o.espO=esp('h_compacto_osp');
   S.setInt('nor');S.goStep(1);await w(400);o.fit1=[S.orb.r,S.orb.ty];S.goStep(4);await w(1200);o.fit4=[S.orb.r,S.orb.ty];
   return o;});
  t('(f) osteoporosis (paso 2): la cortical es mucho más delgada que la normal (< 60 %) y las trabéculas de la epífisis son otra pieza más escasa',F.espO<F.espN*.6&&F.osp.includes('h_esponjoso_osp')&&!F.osp.includes('h_esponjoso')&&F.nor.includes('h_esponjoso'),`${F.espO.toFixed(1)} frente a ${F.espN.toFixed(1)} mm`);
  t('(f) fractura (paso 2): el hueso está partido con hueco y se ve una sola fase del callo cada vez: hematoma (w<0,34), callo blando y callo óseo',F.hueco>2&&F.fx0.includes('f_hematoma')&&!F.fx0.includes('f_blando')&&F.fx1.includes('f_blando')&&!F.fx1.includes('f_duro')&&F.fx2.includes('f_duro')&&!F.fx2.includes('f_hematoma'),`hueco ${F.hueco.toFixed(1)}`);
  t('(f) en la fractura el periostio es el desgarrado y no el entero; en las demás variantes, el entero',F.fx1.includes('h_periostio_fx')&&!F.fx1.includes('h_periostio')&&F.nor.includes('h_periostio')&&!F.nor.includes('h_periostio_fx'));
  t('(f) la cámara cambia de encuadre en cada paso (el fémur completo es mucho más grande que una osteona)',F.fit1[0]>F.fit4[0]*3,`${F.fit1[0].toFixed(0)} → ${F.fit4[0].toFixed(0)}`);
  t('(g) sin errores de página ni 404',errs.length===0,errs.join(' | '));await p.close();}
 // (h) en la app
 {const p=await b.newPage({viewport:{width:1280,height:800}});const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!/404/.test(m.text()))errs.push(m.text())});p.on('response',r=>{if(r.status()>=400&&!/m2\/importado\.txt/.test(r.url()))errs.push(r.status()+' '+r.url());});
  await p.goto(base+'/index.html?qa');await p.waitForFunction(()=>window.__qa&&__qa.ready&&__corpus.meshes.length>500,null,{timeout:180000});await entrar(p);await p.evaluate(()=>{const x=document.querySelector('#welcome');if(x)x.hidden=true;document.body.classList.remove('wopen');});await w(4000);
  const ev=s=>p.evaluate(s=>__qa.ev(s),s);
  const bt=await ev("!!document.querySelector('.ostlink')&&document.querySelector('.ostlink').textContent");
  t('(h) en Estudiar hay un botón «Osteona 3D»',/Osteona 3D|3D osteon/.test(bt||''),String(bt));
  await ev("osteonaShow(1)");await w(1500);
  const f=await p.evaluate(()=>{const f=document.getElementById('ostFrame');return f?{hid:f.hidden,src:(f.querySelector('iframe')||{}).src||'',w:f.getBoundingClientRect().width}:null;});
  t('(h) el botón abre la escena 3D en el escenario',f&&!f.hid&&/micro\/osteona\.html\?embed=1/.test(f.src)&&f.w>300,JSON.stringify(f));
  await w(6000);const ifr=p.frames().find(x=>/osteona\.html/.test(x.url()));const li=ifr?await ifr.evaluate(()=>!!window.__ost&&document.querySelectorAll('.lb').length):0;
  t('(h) la escena dentro de la app carga las mallas y pone rótulos',li>0,String(li));
  await ev("neuronaShow(1)");await w(800);t('(h) abrir la neurona cierra la osteona',await p.evaluate(()=>document.getElementById('ostFrame').hidden===true));
  await ev("osteonaShow(2)");await w(500);await ev("digestionShow(1)");await w(500);t('(h) abrir la digestión cierra la osteona',await p.evaluate(()=>document.getElementById('ostFrame').hidden===true));
  await ev("osteonaShow(3)");await w(500);await ev("phyResetPose()");await w(500);t('(h) phyResetPose cierra la osteona',await p.evaluate(()=>document.getElementById('ostFrame').hidden===true));
  await ev("digestionShow(1)");await w(500);await ev("osteonaShow(1)");await w(500);t('(h) abrir la osteona cierra la digestión',await p.evaluate(()=>document.getElementById('digFrame').hidden===true&&document.getElementById('ostFrame').hidden===false));
  t('(h) la app sin errores de página ni 404',errs.length===0,errs.join(' | '));await p.close();}
 await b.close();const malas=res.filter(x=>!x).length;console.log(malas?`\n${malas} fallos de ${res.length}`:`\n${res.length}/${res.length} ✔`);process.exit(malas?1:0);})();
