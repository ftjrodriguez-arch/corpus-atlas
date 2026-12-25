// B12.2 · Prueba de aceptación de la nefrona y la filtración (micro/nefrona.html, integrada en la app).
//  (a) 5 vistas (riñón 3 pasos, corpúsculo 3, barrera 3, tramos 6, yuxtaglomerular 3), cada paso con texto es/en y cita o «sin confirmar»; los 6 tramos en el orden anatómico;
//  (b) citas exactas: SNE 676-678 y 683, CHI 561, 578, 580-588, 672, 709, GRA 411; lo que no consta dice «sin confirmar»;
//  (c) 0 primitivas (guion, página, parte de la app, sin microNephron), nefrona.glb ≤ 1,5 MB, piezas de cada vista;
//  (d) sin conexión: sw.js precarga las piezas y la página no pide nada fuera de su origen;
//  (e) rótulos (todas las vistas y pasos, escritorio y teléfono): sobre un vértice real y visible de su pieza, sin pisarse, sin cruces; 3D en la mitad de arriba en 390×772;
//  (f) lo que se ve: la albúmina no cruza la membrana basal sana y sí la dañada; los eritrocitos no pasan; partículas que salen del túbulo por tramo; marcas de bloqueo del diurético en su tramo;
//      la arteriola eferente se estrecha con la angiotensina II; la mácula densa toca las dos arteriolas; pedicelos fusionados y menos cargas en la proteinuria;
//  (g) «Esquema NO a escala», «pendiente de revisión profesional» y «sin confirmar» presentes;
//  (h) en la app: botón «Nefrona y filtración 3D», el paso mi0 abre la escena y los demás la cierran, la nefrona antigua (primitivas) ya no está; sin errores ni 404.
// Uso (desde la raíz): python -m http.server 9004 &  NODE_PATH=<node_modules con playwright> node tools/pruebas/nefrona.js http://localhost:9004
const {chromium}=require('playwright');const fs=require('fs');const path=require('path');
const {base:dir,entrar}=require('./comun_inicio.js'),base=dir(process.argv[2],'http://localhost:9004');
const raiz=path.join(__dirname,'..','..');
const w=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{const b=await chromium.launch({args:['--use-angle=d3d11','--ignore-gpu-blocklist','--enable-gpu']});const res=[];const t=(nom,c,det)=>{res.push(!!c);console.log((c?'✔ ':'✘ ')+nom+(det?'  '+det:''));};
 const rd=f=>fs.readFileSync(path.join(raiz,f),'utf8');
 const py=rd('tools/neuro/nefrona.py'),ht=rd('micro/nefrona.html'),pj=rd('src/70l-nefrona.js'),sw=rd('sw.js'),ix=rd('index.html'),s49=rd('src/49-microscopio-y-rutas.js');
 const PRIM=/(IcosahedronGeometry|SphereGeometry|CylinderGeometry|BoxGeometry|TorusGeometry|CapsuleGeometry|ConeGeometry|PlaneGeometry|CircleGeometry)/;
 t('(c) el guion de Blender no usa ninguna primitiva (primitive_*, ico_sphere, uv_sphere…)',!/primitive_|ico_sphere|uv_sphere|primitive_cube|primitive_cylinder/.test(py.replace(/#.*$/gm,'').replace(/"""[\s\S]*?"""/g,'')));
 t('(c) la página micro/nefrona.html y su parte en la app no crean geometrías primitivas de three.js',!PRIM.test(ht)&&!PRIM.test(pj));
 t('(c) la nefrona antigua hecha con primitivas (microNephron) ya no existe en la app',!/microNephron/.test(ix)&&!/microNephron/.test(s49));
 const glb=fs.statSync(path.join(raiz,'micro/nefrona.glb')).size,js=JSON.parse(rd('micro/nefrona.json'));const PZ=js.piezas;
 t('(c) nefrona.glb ≤ 1,5 MB y todas las piezas con vértices',glb<=1.5e6&&Object.values(PZ).every(p=>p.nv>20),`${(glb/1024).toFixed(0)} KB · ${Object.keys(PZ).length} piezas · ${Object.values(PZ).reduce((a,p)=>a+p.nv,0)} vértices`);
 t('(c) corpúsculo: glomérulo (ovillo), cápsula, podocitos con procesos y pedicelos, aferente, eferente con objetivo «contraida», células yuxtaglomerulares con gránulos, rama gruesa, mácula densa, distal y mesangio',['c2_glomerulo','c2_capsula','c2_podocitos','c2_procesos','c2_pedicelos','c2_aferente','c2_eferente','c2_jg','c2_gran','c2_tal','c2_md','c2_dct','c2_mesangio','c2_cuello'].every(n=>PZ[n]&&PZ[n].nv>50)&&PZ.c2_eferente.mo.join()==='contraida');
 t('(c) barrera: endotelio fenestrado, membrana basal, fibras, cargas (normal y reducidas), pedicelos (normales y fusionados), diafragma, células, tres eritrocitos',['b3_endotelio','b3_gbm','b3_fibras','b3_cargas','b3_cargas_d','b3_pedicelos','b3_pedicelos_d','b3_diafragma','b3_celulas','b3_rbc_0','b3_rbc_1','b3_rbc_2'].every(n=>PZ[n]&&PZ[n].nv>20));
 t('(c) tramos: corpúsculo, proximal, descendente, curva, ascendente fina, gruesa, distal, colector, cada uno con tubo y epitelio con ventana; corteza y médula',['pct','dsc','hpin','asf','tal','dct','cd'].every(k=>PZ['n4_'+k])&&['pct','dsc','asf','tal','dct','cd'].every(k=>PZ['n4_'+k+'_epi'])&&PZ.n4_glomerulo&&PZ.n4_corteza&&PZ.n4_medula&&PZ.n4_md&&PZ.k1_nefrona&&PZ.k1_glomerulo);
 t('(c) plantillas de partículas: agua, sodio, potasio, hidrogeniones, glucosa, albúmina y marca de bloqueo',['tpl_agua','tpl_na','tpl_k','tpl_h','tpl_glu','tpl_alb','tpl_bloq'].every(n=>PZ[n]));
 t('(c) el riñón es el del HuBMAP HRA que ya está en la app (data/rinon_hra.glb) y se sigue precargando',/rinon_hra\.glb/.test(ht)&&/rinon_hra\.glb/.test(sw)&&fs.existsSync(path.join(raiz,'data/rinon_hra.glb')));
 t('(d) sw.js precarga las tres piezas de la escena',['micro/nefrona.html','micro/nefrona.glb','micro/nefrona.json'].every(f=>sw.includes(f)));
 async function abre(vp,lang,v,tel,s){const p=await b.newPage({viewport:vp,isMobile:!!tel,hasTouch:!!tel});const errs=[],ext=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error')errs.push(m.text())});p.on('request',r=>{const u=r.url();if(!u.startsWith(base)&&!u.startsWith('data:')&&!u.startsWith('blob:'))ext.push(u)});
  await p.goto(`${base}/micro/nefrona.html?qa&lang=${lang}&v=${v||1}${s?'&s='+s:''}`);await p.waitForFunction(()=>window.__listo,null,{timeout:60000});await w(1200);return {p,errs,ext};}
 // (a) (b) (g) textos
 {const {p,errs,ext}=await abre({width:1280,height:800},'es');
  const D=await p.evaluate(()=>{const o={};for(const l of ['es','en']){const T0=T[l];const cita=/(CHI (pág\. PDF|PDF p\.) \d+|SNE (pág\. PDF|PDF p\.) \d+|GRA (pág\. PDF|PDF p\.) \d+|sin confirmar|unconfirmed)/i;
    o[l]={pasos:Object.fromEntries([1,2,3,4,5].map(v=>[v,T0.pasos[v].map(x=>x.length===3&&x[0].length>3&&x[1].length>60&&x[2].length>2&&cita.test(x[2]+' '+x[1]))])),n:Object.fromEntries([1,2,3,4,5].map(v=>[v,T0.pasos[v].length])),fi:Object.keys(T0.fi),
      fiOk:Object.entries(T0.fi).map(([k,x])=>[k,x[0].length>2&&x[1].length>25&&cita.test(x[1])]),intOk:Object.entries(T0.int).map(([k,x])=>[k,x[0].length>2&&cita.test(x[1])]),ints:Object.keys(T0.int),clinOk:Object.entries(T0.clin).map(([k,x])=>[k,cita.test(x[1])]),
      pend:/revisión profesional|professional review/.test(T0.pend),esc:/NO a escala|NOT-to-scale|NOT to scale/.test(T0.esc)&&/NO a escala|NOT to scale/.test(T0.esc2),sinc:/sin confirmar|unconfirmed/i.test(JSON.stringify(T0))};}
    return {o,NP:window.__nef.NP,labs:Object.keys(window.__nef.ROT().reduce((a,q)=>(a[q.k]=1,a),{})),tit:[1,2,3,4,5,6].map(k=>T.es.pasos[4][k-1][0])};});
  t('(a) riñón 3 pasos, corpúsculo 3, barrera 3, tramos 6 y yuxtaglomerular 3, con título, texto y cita o «sin confirmar» en es y en',[1,2,3,4,5].every(v=>D.o.es.n[v]===D.NP[v]&&D.o.en.n[v]===D.NP[v]&&D.o.es.pasos[v].every(x=>x)&&D.o.en.pasos[v].every(x=>x))&&D.NP[4]===6,JSON.stringify([D.o.es.n,D.NP]));
  t('(a) los 6 tramos de la nefrona van en el orden anatómico: corpúsculo, proximal, asa descendente, asa ascendente, distal, colector',/Corpúsculo/.test(D.tit[0])&&/proximal/.test(D.tit[1])&&/descendente/.test(D.tit[2])&&/ascendente/.test(D.tit[3])&&/distal/.test(D.tit[4])&&/colector/.test(D.tit[5]),D.tit.join(' | '));
  t('(g) es y en tienen las mismas fichas e intervenciones',JSON.stringify(D.o.es.fi)===JSON.stringify(D.o.en.fi)&&JSON.stringify(D.o.es.ints)===JSON.stringify(D.o.en.ints));
  for(const l of ['es','en']){t(`(g) ${l}: todas las fichas (${D.o[l].fiOk.length}) llevan cita o dicen «sin confirmar»`,D.o[l].fiOk.every(x=>x[1]),D.o[l].fiOk.filter(x=>!x[1]).map(x=>x[0]).join(' '));
   t(`(g) ${l}: las intervenciones y los recuadros clínicos llevan cita o «sin confirmar»; «pendiente de revisión profesional», «NO a escala» y «sin confirmar» presentes`,D.o[l].intOk.every(x=>x[1])&&D.o[l].clinOk.every(x=>x[1])&&D.o[l].pend&&D.o[l].esc&&D.o[l].sinc);}
  t('(g) todo rótulo tiene su ficha en es y en',D.labs.every(k=>D.o.es.fi.includes(k)&&D.o.en.fi.includes(k)),D.labs.filter(k=>!D.o.es.fi.includes(k)).join(' '));
  const X=await p.evaluate(()=>{const e=T.es,n=T.en,j=o=>JSON.stringify(o);return {es:j(e),en:j(n),v1:e.pasos[1].map(x=>x[1]).join('|'),v2:e.pasos[2].map(x=>x[1]).join('|'),v3:e.pasos[3].map(x=>x[1]).join('|'),v4:e.pasos[4].map(x=>x[1]).join('|'),v5:e.pasos[5].map(x=>x[1]).join('|'),prot:e.int.prot[1],asa:e.int.asa[1],tia:e.int.tia[1],ang:e.int.ang[1],c4:e.clin[4][1],cons:e.src};});
  t('(b) anatomía macroscópica con SNE pág. PDF 676 (corteza, médula, ~12 pirámides, columnas, papila indenta el cáliz), 677 (figura 7-64C) y 678 (aferentes: ramas de las interlobulares)',/SNE pág\. PDF 676/.test(X.v1)&&/cerca de una docena de pirámides renales/.test(X.v1)&&/SNE pág\. PDF 677/.test(X.v1)&&/SNE pág\. PDF 678/.test(X.v1)&&/ramas de las arterias interlobulares/.test(X.v2));
  t('(b) cifras de CHI pág. PDF 578: 125 ml/min, 20 % del plasma, 75 % cortical y 25 % medular; sin la cifra de «180 litros» ni «99 %» que no constan',/125 ml\/min/.test(X.v2)&&/20 %/.test(X.v2)&&/CHI pág\. PDF 578/.test(X.v2)&&/75 %/.test(X.v1)&&/25 % medular/.test(X.v1)&&!/180 l|99 ?%/i.test(X.es));
  t('(b) proteinuria con CHI pág. PDF 585 (>50 % albúmina, selectiva >80 %), 586 (primero proteínas, luego hematíes) y 587 (carga molecular, tamaño del poro, hemodinámica; pérdida de cargas negativas de la membrana basal, proteoglicanos)',/más del 50 %/.test(X.v3+X.prot)&&/80 %/.test(X.v3)&&/CHI pág\. PDF 585/.test(X.prot)&&/CHI pág\. PDF 586/.test(X.v3)&&/CHI pág\. PDF 587/.test(X.v3)&&/carga molecular/.test(X.v3)&&/proteoglicanos/.test(X.v3));
  t('(b) tramos: sodio y bicarbonato CHI 588 (sin localizar por tramo), proteínas filtradas CHI 584, contraste secretado GRA 411, ADH en el distal CHI 561 (otros textos: colector), aldosterona en los distales CHI 560 y 581, cilindros CHI 584, colector SNE 683; la papila del colector sin confirmar',/CHI pág\. PDF 588; sin localizar por tramo/.test(X.v4)&&/GRA pág\. PDF 411/.test(X.v4)&&/CHI pág\. PDF 561/.test(X.v4)&&/otros textos sitúan la ADH/.test(X.v4)&&/CHI pág\. PDF 560, 581/.test(X.v4)&&/CHI pág\. PDF 584/.test(X.v4)&&/SNE pág\. PDF 683/.test(X.v4)&&/no consta en los libros: sin confirmar/.test(X.v4));
  t('(b) diuréticos: «sin confirmar» el tramo que bloquea cada tipo; los libros solo los citan como medio de deshidratar (CHI pág. PDF 672) y el factor natriurético (CHI 562)',/Sin confirmar/.test(X.asa)&&/Sin confirmar/.test(X.tia)&&/CHI pág\. PDF 672/.test(X.asa)&&/CHI pág\. PDF 562/.test(X.c4)&&/sin confirmar/.test(X.c4));
  t('(b) yuxtaglomerular: CHI 709 (solo en el contexto de la altitud y la EPO), renina y angiotensina II CHI 580 (figura 32.3), eferente CHI 581 y 583; la mácula densa y la renina en las células quedan «sin confirmar»',/CHI pág\. PDF 709/.test(X.v5)&&/altitud/.test(X.v5)&&/CHI pág\. PDF 579-580/.test(X.v5)&&/CHI pág\. PDF 581/.test(X.ang)&&/CHI pág\. PDF 583/.test(X.ang)&&/sin confirmar/.test(X.v5));
  t('(d) la página no pide nada fuera de su origen (sin conexión)',ext.length===0,ext.join(' '));
  t('(g) sin errores de página',errs.length===0,errs.join(' | '));await p.close();}
 // (e) rótulos y teléfono
 for(const [vp,nom,tel] of [[{width:1280,height:800},'escritorio',0],[{width:390,height:772},'teléfono',1]]){
  const {p,errs}=await abre(vp,'es',1,tel);
  const casos=[[1,1,'nor',0],[1,3,'nor',0],[2,1,'nor',0],[2,2,'nor',0],[2,3,'nor',0],[3,1,'nor',0],[3,3,'prot',0],[4,1,'nor',1],[4,1,'nor',0],[4,2,'nor',0],[4,3,'nor',0],[4,4,'nor',0],[4,5,'nor',0],[4,6,'nor',0],[5,1,'nor',0],[5,2,'nor',0],[5,3,'nor',0]];
  for(const [v,paso,it,todo] of casos){await p.evaluate(([v,paso,it,todo])=>{const S=__nef;S.setView(v);S.ST.run=false;S.goStep(paso);if(it!=='nor')S.setInt(it);if(v===4)S.ST.whole=!!todo;S.aplica();S.fit();S.ui(false);S.relabel();},[v,paso,it,todo]);await w(1500);
   const R=await p.evaluate(()=>{const escE=document.getElementById('esc'),cv=document.getElementById('c').getBoundingClientRect(),top=document.getElementById('top').getBoundingClientRect(),esc=escE.getBoundingClientRect(),nota=document.getElementById('nota'),nr=nota.hidden?null:nota.getBoundingClientRect();
    const S=__nef,T3=window.THREE,cm=S.camera,out={n:(window.__lb||[]).length,solapes:[],fuera:[],noVertice:[],ocluido:[],cvBottom:cv.bottom,scrollW:document.documentElement.scrollWidth,escVis:esc.width>0&&esc.height>0&&/NO a escala|NOT to scale/.test(escE.textContent),notaVis:!nr||nr.width>0,cruces:window.__cruces};
    const L=window.__lb;const rects=L.map(l=>({k:l.k,x0:l.x,y0:l.y-l.h/2,x1:l.x+l.w,y1:l.y+l.h/2}));
    for(let i=0;i<rects.length;i++){const a=rects[i];if(a.x0<-1||a.x1>cv.width+1||a.y0<top.bottom-2||a.y1>cv.height+1||(a.y1>esc.top-cv.top&&a.x0<esc.right&&a.x1>esc.left)||(nr&&a.y1>nr.top-cv.top&&a.x0<nr.right&&a.x1>nr.left))out.fuera.push(a.k);
      for(let j=i+1;j<rects.length;j++){const c=rects[j];if(a.x0<c.x1&&c.x0<a.x1&&a.y0<c.y1&&c.y0<a.y1)out.solapes.push(a.k+'×'+c.k);}}
    for(const l of L){const m=S.M[l.pieza];const pos=m.geometry.attributes.position;m.updateWorldMatrix(true,false);const P=new T3.Vector3(l.wx,l.wy,l.wz);let mejor=1e9;const v=new T3.Vector3();
      for(let i=0;i<pos.count;i++){v.fromBufferAttribute(pos,i).applyMatrix4(m.matrixWorld);const d=v.distanceTo(P);if(d<mejor)mejor=d;}
      const pr=P.clone().project(cm),sx=(pr.x+1)/2*cv.width,sy=(1-pr.y)/2*cv.height;
      if(mejor>.05||Math.hypot(sx-l.sx,sy-l.sy)>1.2)out.noVertice.push(l.k+':'+mejor.toFixed(2));else{const o=cm.position,dir=P.clone().sub(o).normalize(),rc=new T3.Raycaster(o,dir,0,P.distanceTo(o)+.01);
        const bl=Object.values(S.M).filter(q=>{for(let z=q;z;z=z.parent)if(!z.visible)return false;return q.material&&!q.material.transparent&&q!==m;});const h=rc.intersectObjects(bl,false);if(h.length&&h[0].distance<P.distanceTo(o)-.35)out.ocluido.push(l.k+'←'+h[0].object.name);}}
    return out;});
   const nm=`${nom} vista ${v} paso ${paso}${it!=='nor'?' '+it:''}${todo?' (toda)':''}`;
   t(`(e) ${nm}: ${R.n} rótulos, sobre un vértice real de su pieza, visibles, sin pisarse y fuera de los avisos`,R.n>=(nom==='teléfono'?3:4)&&!R.solapes.length&&!R.fuera.length&&!R.noVertice.length&&!R.ocluido.length,JSON.stringify({solapes:R.solapes,fuera:R.fuera,noVertice:R.noVertice,ocluido:R.ocluido}));
   if(nom==='escritorio')t(`(e) ${nm}: las líneas de los rótulos no se cruzan`,R.cruces===0,String(R.cruces));
   if(nom==='teléfono')t(`(e) ${nm}: el 3D queda en la mitad de arriba, sin desbordar, y el aviso «NO a escala» se ve`,R.cvBottom<=772*.52&&R.scrollW<=392&&R.escVis,`bottom ${R.cvBottom} scrollW ${R.scrollW}`);
   else t(`(e) ${nm}: el aviso «NO a escala» y la nota se ven`,R.escVis&&R.notaVis);}
  t(`(e) ${nom}: sin errores de página`,errs.length===0,errs.join(' | '));await p.close();}
 // (f) lo que se ve
 {const {p}=await abre({width:1280,height:800},'es',3);
  const alb=await p.evaluate(async()=>{const S=__nef,T3=THREE,out={};for(const it of ['nor','prot']){S.setView(3);S.setInt(it);S.aplica();await new Promise(r=>setTimeout(r,300));const ps=S.PSY.find(s=>s.sc===1.6);let mx=-99,n=0;const o={p:null,s:1};
      for(let tt=0;tt<12;tt+=.25)for(let i=0;i<ps.n;i++){o.s=1;ps.fn(i,tt,o);if(o.p.y>mx)mx=o.p.y;if(o.p.y>-9&&o.s>.2)n++;}out[it]={mx:+mx.toFixed(1),n};}
    const rb=['b3_rbc_0','b3_rbc_1','b3_rbc_2'].map(n=>{const g=S.M[n].geometry;g.computeBoundingBox();return g.boundingBox.max.y;});out.rbc=rb;return out;});
  t('(f) barrera sana: la albúmina sube hasta la membrana basal y vuelve (nunca llega al espacio de Bowman); con la barrera dañada la atraviesa; los eritrocitos quedan en la luz del capilar',alb.nor.mx<-8&&alb.nor.n===0&&alb.prot.mx>20&&alb.rbc.every(y=>y<-9),JSON.stringify(alb));
  const vis=await p.evaluate(()=>{const S=__nef,o={};for(const it of ['nor','prot']){S.setView(3);S.setInt(it);S.aplica();const f=n=>!!S.M[n]&&S.M[n].visible;o[it]={ped:f('b3_pedicelos'),pedd:f('b3_pedicelos_d'),car:f('b3_cargas'),card:f('b3_cargas_d'),dia:f('b3_diafragma'),diad:f('b3_diafragma_d')};}
    const cn=S.PM.b3_cargas.nv,cd=S.PM.b3_cargas_d.nv;o.cn=cn;o.cd=cd;return o;});
  t('(f) proteinuria: se cambian los pedicelos por pedicelos fusionados, el diafragma por unas pocas hendiduras y las cargas negativas por muchas menos',vis.nor.ped&&!vis.nor.pedd&&vis.nor.car&&vis.nor.dia&&!vis.prot.ped&&vis.prot.pedd&&vis.prot.card&&!vis.prot.car&&vis.prot.diad&&!vis.prot.dia&&vis.cd<vis.cn*.3,JSON.stringify(vis));
  const ep=await p.evaluate(()=>{const S=__nef;S.setView(5);S.goStep(2);const out={};for(const it of ['nor','ang']){S.setInt(it);S.aplica();const m=S.M.c2_eferente;out[it]=m.morphTargetInfluences[0];}
    S.setInt('nor');const g=S.M.c2_eferente.geometry,pa=g.attributes.position,mp=g.morphAttributes.position[0];let a=0,b=0;const n=pa.count,c={x:0,y:0,z:0};for(let i=0;i<n;i++){c.x+=pa.getX(i)/n;c.y+=pa.getY(i)/n;c.z+=pa.getZ(i)/n;}
    for(let i=0;i<n;i++){a=Math.max(a,Math.hypot(pa.getX(i)-c.x,pa.getY(i)-c.y,pa.getZ(i)-c.z));}
    const r0=[],r1=[];for(let i=0;i<n;i+=Math.max(1,n>>7)){r0.push(Math.hypot(pa.getX(i),pa.getY(i),pa.getZ(i)));r1.push(Math.hypot(mp.getX(i)+pa.getX(i),mp.getY(i)+pa.getY(i),mp.getZ(i)+pa.getZ(i)));}
    out.sum0=r0.reduce((x,y)=>x+y,0);out.sum1=r1.reduce((x,y)=>x+y,0);return out;});
  const fa=await p.evaluate(()=>{const S=__nef;S.setView(5);S.goStep(3);S.setInt('nor');S.aplica();const n0=S.PSY.reduce((a,x)=>a+x.n,0);S.setInt('ang');S.aplica();const n1=S.PSY.reduce((a,x)=>a+x.n,0);return [n0,n1];});
  t('(f) angiotensina II: el filtrado NO aumenta (no hay más partículas filtradas que en estado normal)',fa[1]<=fa[0],JSON.stringify(fa));
  t('(f) angiotensina II: la arteriola eferente se estrecha (objetivo «contraida» al 100 %) y la normal no',ep.nor===0&&ep.ang===1,JSON.stringify(ep));
  const md=await p.evaluate(()=>{const S=__nef;S.setView(5);const w=S.DATA.extra.c2.w,u=S.DATA.extra.c2.vpd;const rg=(n,umin)=>{const m=S.M[n],pos=m.geometry.attributes.position;let lo=1e9,hi=-1e9;for(let i=0;i<pos.count;i++){const x=pos.getX(i),y=pos.getY(i);if(x*u[0]+y*u[1]<umin)continue;const q=x*w[0]+y*w[1];lo=Math.min(lo,q);hi=Math.max(hi,q);}return [+lo.toFixed(1),+hi.toFixed(1)];};
    return {a:rg('c2_aferente',48),e:rg('c2_eferente',48),m:rg('c2_md',48)};});
  t('(f) la mácula densa queda entre las dos arteriolas y toca a las dos (a la altura del polo, su extensión lateral llega hasta casi la pared de cada una)',md.m[0]<0&&md.m[1]>0&&md.m[1]>=md.a[0]-3&&md.m[0]<=md.e[1]+3&&md.a[0]>0&&md.e[1]<0,JSON.stringify(md));
  const fl=await p.evaluate(async()=>{const S=__nef,out={};const cuenta=(st,it,whole)=>{S.setView(4);S.setInt(it||'nor');S.goStep(st);S.ST.whole=!!whole;S.aplica();return S.PSY.map(s=>s.n);};
    out.bloqA=(()=>{S.setView(4);S.setInt('asa');S.aplica();return S.PSY.filter(s=>s.sc===1.4).map(s=>s.n);})();out.bloqT=(()=>{S.setView(4);S.setInt('tia');S.aplica();return S.PSY.filter(s=>s.sc===1.4).map(s=>s.n);})();out.bloqN=(()=>{S.setView(4);S.setInt('nor');S.goStep(4);S.aplica();return S.PSY.filter(s=>s.sc===1.4).length;})();
    const pos=(it)=>{S.setView(4);S.setInt(it);S.aplica();const ps=S.PSY.filter(s=>s.sc===1.4);const o={p:null,s:1};ps[0].fn(2,0,o);return o.p.y;};out.yA=pos('asa');out.yT=pos('tia');const T=S.DATA.extra.trayecto;out.tal=T.seg.tal;out.dct=T.seg.dct;
    out.salen=[2,3,4,5,6].map(k=>{S.setView(4);S.setInt('nor');S.goStep(k);S.aplica();return S.PSY.reduce((a,s)=>a+s.n,0);});
    S.setView(4);S.setInt('nor');S.goStep(4);S.aplica();const na4=S.PSY.map(s=>s.n).reduce((a,x)=>a+x,0);S.setInt('asa');S.aplica();const na4a=S.PSY.map(s=>s.n).reduce((a,x)=>a+x,0);out.na4=[na4,na4a];return out;});
  t('(f) diuréticos: el de asa pone marcas rojas de bloqueo en la rama gruesa ascendente (paso 4) y el tiazídico en el túbulo distal (paso 5); en estado normal no hay marcas',fl.bloqA.length===1&&fl.bloqA[0]===5&&fl.bloqT.length===1&&fl.bloqN===0,JSON.stringify([fl.bloqA,fl.bloqT,fl.bloqN]));
  t('(f) cada paso de los tramos tiene partículas (agua, sodio, glucosa, potasio, hidrogeniones) con un reparto distinto por tramo',fl.salen.every(n=>n>20)&&new Set(fl.salen).size>=3,JSON.stringify(fl.salen));
  await p.close();}
 // (h) en la app
 {const p=await b.newPage({viewport:{width:1360,height:860},locale:'es-ES'});const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('response',r=>{if(r.status()>=400&&!/importado\.txt/.test(r.url()))errs.push(r.status()+' '+r.url());});
  await p.goto(base+'/index.html?qa');await p.waitForFunction(()=>window.__qa&&__qa.ready&&__corpus.meshes.length>500,null,{timeout:180000});await entrar(p);await p.evaluate(()=>{const x=document.querySelector('#welcome');if(x)x.hidden=true;document.body.classList.remove('wopen');});await w(4000);
  const ev=s=>p.evaluate(s=>__qa.ev(s),s);
  const bt=await ev("!!document.querySelector('.neflink')&&document.querySelector('.neflink').textContent");
  t('(h) en Estudiar hay un botón «Nefrona y filtración 3D»',/Nefrona y filtración 3D/.test(bt||''),String(bt));
  const i0=await ev("TOURS.micro.steps.findIndex(s=>s.id==='mi0')");
  await ev(`phyStart('micro',${i0})`);await w(6000);
  const f=await p.evaluate(()=>{const f=document.getElementById('nefFrame');return f?{hid:f.hidden,src:(f.querySelector('iframe')||{}).src||'',w:f.getBoundingClientRect().width}:null;});
  t('(h) el paso «La nefrona» (mi0) abre la escena 3D en el escenario',f&&!f.hid&&/micro\/nefrona\.html\?embed=1/.test(f.src)&&f.w>300,JSON.stringify(f));
  await w(3000);const ifr=p.frames().find(x=>/nefrona\.html/.test(x.url()));const li=ifr?await ifr.evaluate(()=>!!window.__listo&&document.querySelectorAll('.lb').length):0;
  t('(h) la escena dentro de la app carga las mallas (con el riñón del atlas) y pone rótulos',li>0,String(li));
  await ev("neuronaShow(1)");await w(800);t('(h) abrir la neurona cierra la nefrona',await p.evaluate(()=>document.getElementById('nefFrame').hidden===true));
  await ev("nefronaShow(2)");await w(500);await ev("contraccionShow(1)");await w(500);t('(h) abrir la contracción cierra la nefrona',await p.evaluate(()=>document.getElementById('nefFrame').hidden===true));
  await ev("nefronaShow(3)");await w(500);await ev("phyResetPose()");await w(500);t('(h) phyResetPose cierra la nefrona',await p.evaluate(()=>document.getElementById('nefFrame').hidden===true));
  await ev(`phyStart('micro',${i0})`);await w(3000);await ev(`phyGo(${i0}+1)`);await w(2500);
  t('(h) al pasar al paso siguiente (sarcómero) se cierra la nefrona y se abre la contracción',await p.evaluate(()=>{const f=document.getElementById('nefFrame'),c=document.getElementById('conFrame');return (!f||f.hidden)&&c&&!c.hidden;}));
  t('(h) los textos del paso mi0 en es y en citan SNE y CHI, dicen que el esquema no está a escala, «sin confirmar» y pendiente de revisión',await ev(`(()=>{const s=TOURS.micro.steps[${i0}];return /SNE pág\\. PDF 676/.test(s.es[1])&&/CHI pág\\. PDF 578/.test(s.es[1])&&/NO a escala/.test(s.es[1])&&/sin confirmar/.test(s.es[1])&&/revisión profesional/.test(s.es[1])&&/SNE PDF p\\. 676/.test(s.en[1])&&/NOT-to-scale/.test(s.en[1])&&!/180/.test(s.es[1]+s.en[1]);})()`));
  t('(h) la app sin errores de página ni 404',errs.length===0,errs.join(' | '));await p.close();}
 await b.close();const malas=res.filter(x=>!x).length;console.log(malas?`\n${malas} fallos de ${res.length}`:`\n${res.length}/${res.length} ✔`);process.exit(malas?1:0);})();
