// B12.6 · Prueba de aceptación de audición y equilibrio (micro/audicion.html, integrada en la app).
//  (a) 4 vistas (recorrido del sonido 4 pasos, cóclea 6, equilibrio 5, clínica 4), cada paso con título, texto y cita o «sin confirmar», en es y en; fichas de todos los rótulos con cita o «sin confirmar»;
//  (b) citas exactas de los libros consultados: PRO p. 142–155 y 484–487, SNE pág. PDF 1230 y 1240, GRA pág. PDF 993–994; lo que no consta (Rinne y Weber, VPPB, el término «neurosensorial», sentido del nistagmo) dice «sin confirmar»;
//  (c) 0 primitivas (guiones de Blender, página y parte de la app), audicion.glb ≤ 1,5 MB, todas las piezas con vértices, el oído del atlas es el del NIH 3D (sin pieza no comercial);
//  (d) sin conexión: sw.js precarga las tres piezas y la página no pide nada fuera de su origen;
//  (e) rótulos (todas las vistas, pasos y variantes; escritorio y teléfono): sobre un vértice real y visible de su pieza, sin pisarse, sin cruces; 3D en la mitad de arriba en 390×772;
//  (f) lo que se ve y se mueve: la cadena se mueve y el tímpano con ella; con tapón de cerumen no llega, con la cadena rígida el estribo no se mueve; el máximo de la onda en la membrana basilar cae donde dice el libro
//      (agudos en la base, graves en el vértice); girar a la derecha excita el conducto lateral derecho y baja el izquierdo; las otoconias se desplazan al inclinar la cabeza; el conducto lateral queda vertical
//      en la prueba calórica; el agua caliente y la fría van en sentidos contrarios; la lesión aguda deja una barra a cero;
//  (g) «pendiente de revisión profesional», «sin confirmar» y «NO a escala» presentes;
//  (h) en la app: botón «Audición y equilibrio 3D» en Estudiar, abre la escena, la cierran las demás y phyResetPose, y el botón de la vía auditiva abre «Vías nerviosas» en el grupo auditivo.
// Uso (desde la raíz): python -m http.server 9010 &  NODE_PATH=<node_modules con playwright> node tools/pruebas/audicion.js http://localhost:9010
const {chromium}=require('playwright');const fs=require('fs');const path=require('path');
const {base:dir,entrar}=require('./comun_inicio.js'),base=dir(process.argv[2],'http://localhost:9010');
const raiz=path.join(__dirname,'..','..');
const w=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{const b=await chromium.launch({args:['--use-angle=d3d11','--ignore-gpu-blocklist','--enable-gpu']});const res=[];const t=(nom,c,det)=>{res.push(!!c);console.log((c?'✔ ':'✘ ')+nom+(det?'  '+det:''));};
 const rd=f=>fs.readFileSync(path.join(raiz,f),'utf8');
 const py=['audicion.py','audicion_base.py','audicion_real.py','audicion_coclea.py','audicion_vest.py','audicion_rot.py'].map(f=>rd('tools/neuro/'+f)).join('\n'),ht=rd('micro/audicion.html'),pj=rd('src/70n-audicion.js'),sw=rd('sw.js'),ix=rd('index.html');
 const PRIM=/(IcosahedronGeometry|SphereGeometry|CylinderGeometry|BoxGeometry|TorusGeometry|CapsuleGeometry|ConeGeometry|PlaneGeometry|CircleGeometry)/;
 t('(c) los guiones de Blender no usan ninguna primitiva (primitive_*, ico_sphere, uv_sphere…)',!/primitive_|ico_sphere|uv_sphere|primitive_cube|primitive_cylinder/.test(py.replace(/#.*$/gm,'').replace(/"""[\s\S]*?"""/g,'')));
 t('(c) la página micro/audicion.html y su parte en la app no crean geometrías primitivas de three.js',!PRIM.test(ht)&&!PRIM.test(pj));
 const glb=fs.statSync(path.join(raiz,'micro/audicion.glb')).size,js=JSON.parse(rd('micro/audicion.json'));const PZ=js.piezas;
 t('(c) audicion.glb ≤ 1,5 MB y todas las piezas con vértices',glb<=1.5e6&&Object.values(PZ).every(p=>p.nv>20),`${(glb/1024).toFixed(0)} KB · ${Object.keys(PZ).length} piezas · ${Object.values(PZ).reduce((a,p)=>a+p.nv,0)} vértices`);
 t('(c) piezas del atlas: huesecillos, membrana timpánica, tuba, músculos del oído medio, vestíbulo, cóclea, tres conductos, nervios y núcleos',['a_malleus','a_incus','a_stapes','a_tm','a_tuba','a_tensor','a_estapedio','a_vest','a_coclea','a_ca','a_cp','a_cl','a_ncoc','a_nvest','a_nVIII','a_nuc_ant','a_nuc_post','a_ci','a_cgm','a_heschl','a_hueso'].every(n=>PZ[n]));
 t('(c) piezas nuevas: pabellón, conducto (dos tramos), cerumen, tímpano perforado, cóclea desenrollada, corte, órgano de Corti (internas, 3 hileras, pilares, tectoria, cilios) y su variante dañada',['r_pabellon','r_cond_cart','r_cond_oseo','r_cond_luz','r_cerumen','r_tm_perf','u_basilar','u_rampa_vest','u_rampa_timp','u_rampa_media','u_helicotrema','u_ventana_oval','u_ventana_redonda','u_estribo','c_basilar','c_reissner','c_limbo','c_lamina','c_ganglio','c_nervio','k_ihc','k_ohc1','k_ohc2','k_ohc3','k_pilares','k_deiters','k_tectoria','k_cilios_ihc','k_cilios_ohc1','k_aferentes','k_eferentes','kd_ohc','kd_cilios'].every(n=>PZ[n]));
 t('(c) piezas nuevas del equilibrio y la clínica: utrículo, sáculo, tres conductos con cresta y cúpula, máculas con otoconias, nervio y ganglios, detalle sensorial y neurinoma',['l_utriculo','l_saculo','l_canal_a','l_canal_l','l_canal_p','l_cupula_a','l_cupula_l','l_cupula_p','l_cresta_l','l_mac_u','l_mac_s','l_otoconias_u','l_otoconias_s','l_nervio_vest','l_ganglio_sup','l_ganglio_inf','s_cresta','s_cupula','s_cilios_c','s_macula','s_gel','s_otoconias','t_neurinoma','t_facial'].every(n=>PZ[n]));
 const cat=JSON.parse(rd('data/catalog.json')),at=rd('ATTRIBUTION.md'),ld=rd('LICENSE-DATA.md');
 t('(c) el oído interno es el del NIH 3D (CC BY): catálogo con los conductos h46–h51, atribución a nevitdilmen y sin excepción no comercial del oído',['h46','h47','h48','h49','h50','h51'].every(i=>cat.some(r=>r[0]===i))&&/3DPX-002432/.test(at)&&/nevitdilmen/.test(at)&&!/oído interno de la Universidad de Dundee \(CC BY-NC-SA 4\.0\)\*\* y/.test(ld.replace(/\s+/g,' ')));
 t('(d) sw.js precarga las tres piezas de la escena y el oído NIH 3D',['micro/audicion.html','micro/audicion.glb','micro/audicion.json','data/oido_nih.glb'].every(f=>sw.includes(f)));

 {const lec=JSON.parse(rd('data/lessons.json')).find(x=>x.id==='oido'),len=JSON.parse(rd('data/lessons_en.json')).find(x=>x.id==='oido'),tx=o=>o.steps.map(z=>z.x).join(' ')+' '+o.q.map(z=>z.p+z.o.join(' ')).join(' ');const E=tx(lec);
  t('(b) lección «oido» corregida por la revisión clínica: 22 veces (17 × 1,3), lóbulo carnoso (GRA 980), conducto con PRO 3 cm y SNE 2,5 cm, reflejo triangular, hiperacusia con SNE 1219, neurinoma «dificultad auditiva lenta y progresiva e inseguridad al andar» (PRO 128); sin «tercios», «cono luminoso», «fibroadiposo», «acúfenos», «otitis media en niños» ni «tuba más corta y horizontal»',
    /unas 22 veces \(17 por la diferencia de áreas × 1,3/.test(E)&&/carnoso por carecer de cartílago \(GRA pág\. PDF 980\)/.test(E)&&/PRO p\. 145: unos 3 cm; SNE pág\. PDF 1230: unos 2,5 cm/.test(E)&&/reflejo triangular \(PRO p\. 145\)/.test(E)&&/hiperacusia \(SNE pág\. PDF 1219\)/.test(E)&&/dificultad auditiva lenta y progresiva e inseguridad al andar \(PRO p\. 128\)/.test(E)&&/otosclerosis no consta en los libros/.test(E)&&!/tercio|cono luminoso|fibroadiposo|acúfenos|otitis media|más corta y horizontal|unilateral|\b20 veces/.test(E),E.length+'');
  const N=tx(len);t('(b) lección «oido» en inglés con el mismo significado (22 times, fleshy lobule, PRO 3 cm / SNE 2.5 cm, triangular reflex, SNE 1219, slow progressive difficulty hearing)',/about 22 times/.test(N)&&/fleshy because it lacks cartilage/.test(N)&&/PRO p\. 145: about 3 cm; SNE PDF p\. 1230: about 2\.5 cm/.test(N)&&/triangular reflex/.test(N)&&/SNE PDF p\. 1219/.test(N)&&/slow, progressive difficulty hearing and unsteadiness when walking/.test(N)&&!/tinnitus|fibrofatty|cone of light|otitis media|shorter and more horizontal|\b20 times/.test(N));
  const pt=JSON.parse(rd('data/lessons_pt.json')).find(x=>x.id==='oido'),fr=JSON.parse(rd('data/lessons_fr.json')).find(x=>x.id==='oido');
  t('(b) en pt y fr lo que cambió de significado queda en inglés (sin versión antigua que lo contradiga)',[0,1,2,3,5].every(i=>{/* el inglés dice ahora «the reference books consulted»; pt y fr no se tocan (regla de idiomas) y conservan la expresión anterior, con el mismo significado */const n=t=>t.replace(/the (user['’]s books|reference books consulted)/g,'@');return n(pt.steps[i].x)===n(len.steps[i].x)&&n(fr.steps[i].x)===n(len.steps[i].x);})&&pt.q[3].p===len.q[3].p&&fr.q[4].p===len.q[4].p&&!/\b20 vezes|\b20 fois|fibro/.test(tx(pt)+tx(fr)));}
 async function abre(vp,lang,v,tel,s){const p=await b.newPage({viewport:vp,isMobile:!!tel,hasTouch:!!tel});const errs=[],ext=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error')errs.push(m.text())});p.on('request',r=>{const u=r.url();if(!u.startsWith(base)&&!u.startsWith('data:')&&!u.startsWith('blob:'))ext.push(u)});
  await p.goto(`${base}/micro/audicion.html?qa&lang=${lang}&v=${v||1}${s?'&s='+s:''}`);await p.waitForFunction(()=>window.__listo,null,{timeout:90000});await w(1200);return {p,errs,ext};}
 // (a) (b) (g) textos
 {const {p,errs,ext}=await abre({width:1280,height:800},'es');
  const D=await p.evaluate(()=>{const o={};const cita=/(PRO p\. \d+|PRO p\.|SNE (pág\. PDF|PDF p\.) \d+|GRA (pág\. PDF|PDF p\.) \d+|sin confirmar|unconfirmed)/i;
    for(const l of ['es','en']){const T0=T[l];o[l]={n:Object.fromEntries([1,2,3,4].map(v=>[v,T0.pasos[v].length])),pasosOk:Object.fromEntries([1,2,3,4].map(v=>[v,T0.pasos[v].every(x=>x.length===3&&x[0].length>3&&x[1].length>80&&x[2].length>4&&cita.test(x[2]+' '+x[1]))])),
      fiOk:Object.entries(T0.fi).map(([k,x])=>[k,x[0].length>2&&x[1].length>25&&cita.test(x[1])]),vars:Object.entries(T0.vars).map(([k,x])=>[k,x[0].length>2&&x[1].length>40&&cita.test(x[1])]),clinOk:Object.entries(T0.clin).map(([k,x])=>[k,cita.test(x[1])]),
      pend:/revisión profesional|professional review/.test(T0.pend),esc:/escala|scale/.test(T0.esc)&&/NO a escala|NOT to scale/.test(T0.esc),sinc:/sin confirmar|unconfirmed/i.test(JSON.stringify(T0)),fi:Object.keys(T0.fi)};}
    return {o,NP:window.__aud.NP,labs:[...new Set(window.__aud.ROT().map(q=>q.k))],ps:Object.fromEntries([1,2,3,4].map(v=>[v,T.es.pasos[v].map(x=>x[1]+' '+x[2]).join(' | ')])),psE:Object.fromEntries([1,2,3,4].map(v=>[v,T.en.pasos[v].map(x=>x[1]+' '+x[2]).join(' | ')])),fi:T.es.fi,vr:T.es.vars,all:JSON.stringify(T.es)+JSON.stringify(T.en)};});
  t('(a) 4 pasos de recorrido, 6 de cóclea, 5 de equilibrio y 4 de clínica, con título, texto y cita o «sin confirmar» en es y en',[1,2,3,4].every(v=>D.o.es.n[v]===D.NP[v]&&D.o.en.n[v]===D.NP[v]&&D.o.es.pasosOk[v]&&D.o.en.pasosOk[v])&&D.NP[1]===4&&D.NP[2]===6&&D.NP[3]===5&&D.NP[4]===4,JSON.stringify([D.o.es.n,D.NP]));
  t('(a) es y en tienen las mismas fichas',JSON.stringify(D.o.es.fi)===JSON.stringify(D.o.en.fi));
  for(const l of ['es','en'])t(`(a) ${l}: todas las fichas (${D.o[l].fiOk.length}), variantes clínicas y recuadros llevan cita o dicen «sin confirmar»`,D.o[l].fiOk.every(x=>x[1])&&D.o[l].vars.every(x=>x[1])&&D.o[l].clinOk.every(x=>x[1]),[...D.o[l].fiOk,...D.o[l].vars].filter(x=>!x[1]).map(x=>x[0]).join(' '));
  t('(a) todo rótulo tiene su ficha en es y en',D.labs.every(k=>D.o.es.fi.includes(k)&&D.o.en.fi.includes(k)),D.labs.filter(k=>!D.o.es.fi.includes(k)).join(' '));
  t('(g) «pendiente de revisión profesional», «NO a escala» y «sin confirmar» presentes en es y en',D.o.es.pend&&D.o.en.pend&&D.o.es.esc&&D.o.en.esc&&D.o.es.sinc&&D.o.en.sinc);
  const X=D.ps;
  t('(b) conducto y tímpano: PRO p. 145 (unos 3 cm y 0,6 cm de diámetro, 75 mm²) y SNE pág. PDF 1230 (2,5 cm y 5 mm): los libros difieren',/PRO p\. 142, 143 y 145/.test(X[1])&&/PRO: 3 cm de longitud y 0,6 cm de diámetro medio; SNE: 2,5 cm de longitud y 5 mm de ancho cerca del tímpano \(medidas no equivalentes\)/.test(X[1])&&/SNE pág\. PDF 1230/.test(X[1])&&/75 mm²/.test(X[1]+D.fi.tm[1]));
  t('(b) amplificación de PRO p. 148: ×17 (áreas), ×1,3 (palanca), unas 22 veces en total, sordera de conducción de unos 20 dB',/×17/.test(X[1])&&/×1,3/.test(X[1])&&/22 veces/.test(X[1])&&/20 dB/.test(X[1])&&/PRO p\. 145 y 148/.test(X[1]));
  t('(b) cóclea de PRO p. 152: 30–35 mm, 2 ½ vueltas, modiolo con el ganglio espiral, base al conducto auditivo interno y vértice a lateral y adelante (PRO p. 150)',/30–35 mm/.test(X[2])&&/2 ½ vueltas/.test(X[2])&&/modiolo/.test(X[2])&&/lateral y adelante/.test(X[2])&&/PRO p\. 150 y 152/.test(X[2])&&/SNE pág\. PDF 1240/.test(X[2]));
  t('(b) tonotopía de PRO p. 152: altas hasta 20.000 Hz en las franjas estrechas junto a la base, bajas hasta 200 Hz en las anchas hacia el vértice; la escala logarítmica y la envolvente, sin confirmar',/hasta 20\.000 Hz/.test(X[2])&&/hasta 200 Hz/.test(X[2])&&/franjas estrechas/.test(X[2])&&/PRO p\. 152 y 153/.test(X[2])&&/escala y envolvente: sin confirmar/.test(X[2]));
  t('(b) órgano de Corti de PRO p. 152–153 y 485: 50–100 estereocilios, movimiento de tijera, células externas activas, internas con glutamato, eferentes de la oliva superior; número de hileras sin confirmar',/50–100/.test(X[2])&&/tijera/.test(X[2])&&/cambian de longitud activamente/.test(X[2])&&/glutamato/.test(X[2])&&/oliva superior/.test(X[2])&&/sin confirmar/.test(X[2])&&/PRO p\. 152, 153 y 485/.test(X[2]));
  t('(b) vía auditiva de PRO p. 484 y 129: núcleos cocleares, cuerpo trapezoide y oliva superior (binaural), lemnisco lateral, colículo inferior, cuerpo geniculado medial y giros de Heschl (área 41)',/núcleos cocleares/.test(X[2])&&/oliva superior/.test(X[2])&&/lemnisco lateral/.test(X[2])&&/colículo inferior/.test(X[2])&&/cuerpo geniculado medial/.test(X[2])&&/Heschl, área 41/.test(X[2])&&/PRO p\. 129 y 484/.test(X[2]));
  t('(b) equilibrio de PRO p. 150: ángulos de 45° y lateral inclinado 30° hacia delante; PRO p. 154–155: cinocilio y unos 80 estereocilios, unas 7.000 células, otoconias de carbonato cálcico, giro a la derecha: la endolinfa va a la izquierda',/45°/.test(X[3])&&/30° hacia delante/.test(X[3])&&/PRO p\. 150/.test(X[3])&&/unos 80 estereocilios/.test(X[3])&&/7\.000/.test(X[3])&&/carbonato cálcico/.test(X[3])&&/fluye hacia la izquierda/.test(X[3])&&/PRO p\. 154 y 155 F/.test(X[3]));
  t('(b) utrículo y sáculo: PRO p. 154 (horizontal / vertical) y GRA pág. PDF 994 (vertical y centrífuga / lineal): los libros discrepan, sin confirmar',/PRO p\. 154; GRA pág\. PDF 994/.test(X[3])&&/los libros discrepan/.test(X[3])&&/GRA pág\. PDF 994/.test(D.fi.utr[1]+D.fi.sac[1]));
  t('(b) nervio y núcleos vestibulares: PRO p. 128, 129, 151, 486 y 487 (cuatro núcleos, tracto vestibuloespinal lateral, fascículo longitudinal medial, hipotálamo)',/cuatro núcleos vestibulares/.test(X[3])&&/vestibuloespinal lateral/.test(X[3])&&/longitudinal medial/.test(X[3])&&/hipotálamo/.test(X[3])&&/PRO p\. 128, 129, 151, 486 y 487/.test(X[3]));
  t('(b) clínica: hipoacusia de conducción (PRO p. 142, 145, 148; SNE pág. PDF 1230), Rinne y Weber no constan (sin confirmar), neurosensorial (PRO p. 128, 151, 153, 484; el término sin confirmar), neurinoma (PRO p. 128 y 151) y prueba calórica (PRO p. 129, 150, 479 y 487; nistagmo contralateral con agua fría; VPPB y sentido con calor sin confirmar)',
    /PRO p\. 142, 145 y 148; SNE pág\. PDF 1230/.test(X[4])&&/Rinne y Weber no constan/.test(X[4])&&/sin confirmar/.test(X[4])&&/PRO p\. 128, 151, 153 y 484/.test(X[4])&&/«neurosensorial».*sin confirmar/.test(X[4])&&/PRO p\. 128 y 151/.test(X[4])&&/44 °C o a 30 °C/.test(X[4])&&/PRO p\. 129, 150, 479 y 487/.test(X[4])&&/nistagmo contralateral/.test(X[4])&&/VPPB/.test(X[4])&&/sin confirmar/.test(X[4]));
  t('(b) lo que no consta está dicho: Rinne, Weber y VPPB no aparecen como datos y en inglés ocurre lo mismo',/not in the reference books consulted/.test(D.psE[4])&&/BPPV\) are not in the books/.test(D.psE[4])&&!/Rinne:|Weber:/.test(D.all));
  t('(b) en inglés las citas son las mismas (PRO p., SNE PDF p., GRA PDF p.)',/PRO p\. 154; GRA PDF p\. 994/.test(D.psE[3])&&/SNE PDF p\. 1230/.test(D.psE[1])&&/PRO p\. 129 and 484/.test(D.psE[2]));
  t('(d) la página no pide nada fuera de su origen (sin conexión)',ext.length===0,ext.join(' '));
  t('(g) sin errores de página',errs.length===0,errs.join(' | '));await p.close();}
 // (e) rótulos y teléfono
 const casos=[[1,1,'nor'],[1,2,'nor'],[1,3,'nor'],[1,4,'nor'],[2,1,'nor'],[2,2,'nor'],[2,3,'nor'],[2,4,'nor'],[2,5,'nor'],[2,6,'nor'],[3,1,'nor'],[3,2,'nor'],[3,3,'nor'],[3,4,'nor'],[3,5,'nor'],[4,1,'nor'],[4,1,'cer'],[4,1,'perf'],[4,1,'fij'],[4,2,'nor'],[4,2,'dano'],[4,3,'nor'],[4,4,'calor'],[4,4,'perd']];
 for(const [vp,nom,tel] of [[{width:1280,height:800},'escritorio',0],[{width:390,height:772},'teléfono',1]]){
  const {p,errs}=await abre(vp,'es',1,tel);
  for(const [v,paso,it] of casos){await p.evaluate(([v,paso,it])=>{const S=__aud;window.__fixT=0;S.ST.run=false;S.setView(v);S.goStep(paso);if(it!=='nor')S.setInt(it);S.relabel();},[v,paso,it]);await w(1500);
   await p.evaluate(()=>{__aud.relabel();});await w(500);
   const R=await p.evaluate(()=>{const escE=document.getElementById('esc'),cv=document.getElementById('c').getBoundingClientRect(),top=document.getElementById('top').getBoundingClientRect(),esc=escE.getBoundingClientRect(),nota=document.getElementById('nota'),nr=nota.hidden?null:nota.getBoundingClientRect();
    const S=__aud,T3=window.THREE,cm=S.camera,out={n:(window.__lb||[]).length,solapes:[],fuera:[],noVertice:[],ocluido:[],cvBottom:cv.bottom,scrollW:document.documentElement.scrollWidth,escVis:esc.width>0&&esc.height>0&&/escala|scale/.test(escE.textContent),notaVis:!nr||nr.width>0,cruces:window.__cruces};
    const L=window.__lb;const rects=L.map(l=>({k:l.k,x0:l.x,y0:l.y-l.h/2,x1:l.x+l.w,y1:l.y+l.h/2}));
    for(let i=0;i<rects.length;i++){const a=rects[i];if(a.x0<-1||a.x1>cv.width+1||a.y0<top.bottom-2||a.y1>cv.height+1||(a.y1>esc.top-cv.top&&a.x0<esc.right&&a.x1>esc.left)||(nr&&a.y1>nr.top-cv.top&&a.x0<nr.right&&a.x1>nr.left))out.fuera.push(a.k);
      for(let j=i+1;j<rects.length;j++){const c=rects[j];if(a.x0<c.x1&&c.x0<a.x1&&a.y0<c.y1&&c.y0<a.y1)out.solapes.push(a.k+'×'+c.k);}}
    for(const l of L){const m=S.M[l.pieza];const pos=m.geometry.attributes.position;m.updateWorldMatrix(true,false);const P=new T3.Vector3(l.wx,l.wy,l.wz);let mejor=1e9;const v=new T3.Vector3();
      for(let i=0;i<pos.count;i++){v.fromBufferAttribute(pos,i).applyMatrix4(m.matrixWorld);const d=v.distanceTo(P);if(d<mejor)mejor=d;}
      const pr=P.clone().project(cm),sx=(pr.x+1)/2*cv.width,sy=(1-pr.y)/2*cv.height;
      if(mejor>.08||Math.hypot(sx-l.sx,sy-l.sy)>1.2)out.noVertice.push(l.k+':'+mejor.toFixed(2));else{const o=cm.position,dir=P.clone().sub(o).normalize(),rc=new T3.Raycaster(o,dir,0,P.distanceTo(o)+.01);
        const bl=Object.values(S.M).filter(q=>{for(let z=q;z;z=z.parent)if(!z.visible)return false;return q.material&&!q.material.transparent&&q!==m&&q.name!=='a_hueso';});const h=rc.intersectObjects(bl,false);if(h.length&&h[0].distance<P.distanceTo(o)-.35)out.ocluido.push(l.k+'←'+h[0].object.name);}}
    return out;});
   const nm=`${nom} vista ${v} paso ${paso}${it!=='nor'?' '+it:''}`;
   t(`(e) ${nm}: ${R.n} rótulos, sobre un vértice real de su pieza, visibles, sin pisarse y fuera de los avisos`,R.n>=3&&!R.solapes.length&&!R.fuera.length&&!R.noVertice.length&&!R.ocluido.length,JSON.stringify({solapes:R.solapes,fuera:R.fuera,noVertice:R.noVertice,ocluido:R.ocluido}));
   if(nom==='escritorio')t(`(e) ${nm}: las líneas de los rótulos no se cruzan`,R.cruces===0,String(R.cruces));
   if(nom==='teléfono')t(`(e) ${nm}: el 3D queda en la mitad de arriba, sin desbordar, y el aviso de escala se ve`,R.cvBottom<=772*.52&&R.scrollW<=392&&R.escVis,`bottom ${R.cvBottom} scrollW ${R.scrollW}`);
   else t(`(e) ${nm}: el aviso de escala y la nota se ven`,R.escVis&&R.notaVis);}
  t(`(e) ${nom}: sin errores de página`,errs.length===0,errs.join(' | '));await p.close();}
 // (f) lo que se ve y se mueve
 {const {p}=await abre({width:1280,height:800},'es',1);
  const F=await p.evaluate(async()=>{const S=__aud,o={};const w=ms=>new Promise(r=>setTimeout(r,ms));window.__fixT=null;S.ST.anim=true;
    const medir=async(v,s,it)=>{S.setView(v);S.goStep(s);if(it&&it!=='nor')S.setInt(it);S.aplica();let mx={tm:0,mal:0,sta:0};for(let k=0;k<26;k++){window.__fixT=k*.13;await w(60);mx.tm=Math.max(mx.tm,Math.abs(S.SIM.tm));mx.mal=Math.max(mx.mal,Math.abs(S.SIM.mal));mx.sta=Math.max(mx.sta,Math.abs(S.SIM.sta));}return mx;};
    o.nor=await medir(1,2);o.cer=await medir(4,1,'cer');o.perf=await medir(4,1,'perf');o.fij=await medir(4,1,'fij');
    // desplazamiento del tímpano: pequeño (≤ 1,2 mm) y hacia dentro en el máximo
    // máximo de la onda en la membrana basilar según la frecuencia
    S.setView(2);S.goStep(3);S.aplica();o.bm={};for(const f of [200,2000,20000]){S.setFreq(f);let mxA=0,xm=0;for(let k=0;k<30;k++){window.__fixT=k*.07;await w(50);const bm=S.M.u_basilar,a=bm.geometry.attributes.position;let m=0,xx=0;for(let i=0;i<a.count;i+=1){const x=a.array[3*i],yy=a.array[3*i+1];const d=Math.abs(yy-.12*0);if(Math.abs(yy)>m){m=Math.abs(yy);xx=x;}}if(m>mxA){mxA=m;xm=xx;}}o.bm[f]={peak:S.SIM.bm.peak,xm,amp:mxA};}
    // células ciliadas externas activas: la cizalla y el desplazamiento son mayores
    S.setView(2);S.goStep(5);S.aplica();S.SIM.ohc=true;let a1=0,a0=0;for(let k=0;k<30;k++){window.__fixT=k*.07;await w(40);a1=Math.max(a1,Math.abs(S.SIM.shear));}S.SIM.ohc=false;for(let k=0;k<30;k++){window.__fixT=k*.07;await w(40);a0=Math.max(a0,Math.abs(S.SIM.shear));}S.SIM.ohc=true;o.ohc=[a1,a0];
    // giro de la cabeza
    S.setView(3);S.goStep(2);S.aplica();o.giro={};
    for(const g of ['gd','gi','gaba','glat']){window.__fixT=null;S.giro(g);const t0=S.HT.t0;window.__fixT=t0+1.3;await w(300);o.giro[g]={R:S.SIM.rate.R,L:S.SIM.rate.L,f:{...S.SIM.flow},fl:{...S.SIM.flowL},cup:{...S.SIM.cup},cupL:{...S.SIM.cupL}};window.__fixT=t0+3.2;await w(200);}
    o.nl=S.DATA.extra.canales.l.n;o.dirs=['a','l','p'].map(k=>S.DATA.extra.canales[k].dir);
    // inclinación
    S.goStep(3);S.aplica();o.inc={};window.__fixT=null;await w(100);window.__fixT=0;await w(200);o.inc.rec={u:S.SIM.oto.u,s:S.SIM.oto.s,g:[...S.SIM.gravity]};
    for(const i of ['ia','itr','id','ii']){S.inclina(i);window.__fixT=S.HT.t0+1.2;await w(300);o.inc[i]={u:S.SIM.oto.u,s:S.SIM.oto.s,g:[...S.SIM.gravity]};window.__fixT=S.HT.t0;S.inclina('rec');window.__fixT=S.HT.t0+1;await w(100);}
    // calórica
    S.setView(4);S.goStep(4);o.cal={};for(const i of ['calor','frio','perd']){S.setInt(i);window.__fixT=1;await w(300);window.__fixT=2;await w(300);const q=S.HEAD.quaternion,nn=new THREE.Vector3(...S.DATA.extra.canales.l.n).applyQuaternion(q);const fl=S.PSY.filter(q=>q.k==='endo'&&q.c==='l'),sc=fl.length?Math.hypot(fl[0].im.instanceMatrix.array[0],fl[0].im.instanceMatrix.array[1],fl[0].im.instanceMatrix.array[2]):0,tg=fl.length?[fl[0].im.instanceMatrix.array[8],fl[0].im.instanceMatrix.array[9],fl[0].im.instanceMatrix.array[10]]:[0,0,0];o.cal[i]={cup:S.SIM.cup.l,R:S.SIM.rate.R,L:S.SIM.rate.L,ny:nn.y,part:S.PSY.length,flecha:sc,tg,hex:S.PSY.length?S.PSY[0].im.material.color.getHex():0,fl:S.SIM.flow.l};}
    return o;});
  const nl=F.nl;
  t('(f) PRO p. 148: la cadena se mueve (martillo, yunque y estribo giran) y el tímpano se desplaza con ella',F.nor.mal>.01&&F.nor.sta>.002&&F.nor.tm>.3&&F.nor.tm<1.6,JSON.stringify(F.nor));
  t('(f) tapón de cerumen: la onda no llega al tímpano ni mueve la cadena; perforación: se mueve mucho menos; cadena rígida: el estribo se queda quieto mientras el tímpano, el martillo y el yunque vibran',F.cer.tm<.05&&F.cer.mal<.005&&F.perf.mal<F.nor.mal*.5&&F.perf.mal>0&&F.fij.sta===0&&F.fij.mal>F.nor.mal*.6&&F.fij.tm>F.nor.tm*.6,JSON.stringify([F.cer,F.perf,F.fij]));
  t('(f) PRO p. 152: el máximo de la onda en la membrana basilar cae junto a la base con 20.000 Hz, en medio con 2.000 Hz y hacia el vértice con 200 Hz',F.bm[20000].peak<F.bm[2000].peak&&F.bm[2000].peak<F.bm[200].peak&&F.bm[20000].peak<6&&F.bm[200].peak>26&&Math.abs(F.bm[20000].xm-F.bm[20000].peak)<5&&Math.abs(F.bm[200].xm-F.bm[200].peak)<5&&F.bm[2000].amp>.5,JSON.stringify(F.bm));
  t('(f) PRO p. 153: con las células ciliadas externas activas la cizalla del órgano de Corti es mayor',F.ohc[0]>F.ohc[1]*1.5,JSON.stringify(F.ohc));
  t('(f) el plano del conducto lateral está inclinado unos 28–30° de la horizontal (|n·y| = cos) y es el de PRO p. 150',Math.abs(nl[1])>.84&&Math.abs(nl[1])<.93,JSON.stringify(nl));
  t('(f) PRO p. 155 F: al girar a la derecha sube la frecuencia del conducto lateral derecho y baja la del izquierdo; al girar a la izquierda, al revés',F.giro.gd.R>.55&&F.giro.gd.L<.45&&F.giro.gi.R<.45&&F.giro.gi.L>.55,JSON.stringify([F.giro.gd.R,F.giro.gd.L,F.giro.gi.R,F.giro.gi.L]));
  t('(f) las cúpulas del conducto lateral se desvían en sentidos contrarios a derecha e izquierda (PRO p. 155 F) y el flujo de la endolinfa es opuesto al giro',Math.abs(F.giro.gd.cup.l)>.2&&Math.sign(F.giro.gd.f.l)===-Math.sign(F.giro.gd.fl.l)&&Math.abs(F.giro.gd.f.l)>.2,JSON.stringify([F.giro.gd.cup,F.giro.gd.cupL]));
  t('(f) PRO p. 154: cada conducto reacciona al giro en su plano: el cabeceo mueve sobre todo los conductos anterior y posterior y el giro horizontal, el lateral',Math.abs(F.giro.gaba.f.a)+Math.abs(F.giro.gaba.f.p)>Math.abs(F.giro.gaba.f.l)*3&&Math.abs(F.giro.gd.f.l)>Math.abs(F.giro.gd.f.a)&&Math.abs(F.giro.gd.f.l)>Math.abs(F.giro.gd.f.p),JSON.stringify([F.giro.gaba.f,F.giro.gd.f]));
  t('(f) PRO p. 154: las máculas notan la inclinación (la gravedad en los ejes de la cabeza cambia y las otoconias se desplazan en el plano de cada mácula)',F.inc.ia.g[2]>.3&&F.inc.itr.g[2]<-.3&&Math.abs(F.inc.id.g[0])>.3&&Math.abs(F.inc.ii.g[0])>.3&&F.inc.id.g[0]*F.inc.ii.g[0]<0&&F.inc.ia.u>F.inc.rec.u+.2,JSON.stringify(F.inc));
  t('(f) PRO p. 150: en la prueba calórica el conducto lateral queda vertical, el agua caliente y la fría deflexionan la cúpula en sentidos contrarios',Math.abs(F.cal.calor.ny)<.15&&F.cal.calor.cup*F.cal.frio.cup<0&&Math.abs(F.cal.calor.cup)>.3,JSON.stringify(F.cal));
  t('(f) PRO p. 487: en la pérdida aguda de un laberinto la barra del lado afectado queda a cero y la otra sigue en reposo',F.cal.perd.R===0&&Math.abs(F.cal.perd.L-.5)<.2,JSON.stringify(F.cal.perd));
  t('(f) prueba calórica: se ve la corriente de endolinfa (flechas rojas con 44 °C y azules con 30 °C, en sentidos contrarios) y las barras quedan asimétricas (sube con calor, baja con frío; el otro lado, en reposo)',
    F.cal.calor.flecha>.3&&F.cal.frio.flecha>.3&&F.cal.perd.flecha<.01&&F.cal.calor.hex!==F.cal.frio.hex&&F.cal.calor.fl*F.cal.frio.fl<0&&F.cal.calor.R>.65&&F.cal.frio.R<.35&&Math.abs(F.cal.calor.L-.5)<.05&&Math.abs(F.cal.frio.L-.5)<.05,JSON.stringify(F.cal));
  await p.close();}
 // (f2) B12.6 correcciones: cadena rígida marcada, membrana basilar más ancha en el vértice y onda más visible, rótulos del pabellón, formas orgánicas, cúpula y otoconias
 {const {p,errs}=await abre({width:1280,height:800},'es',4);
  const G=await p.evaluate(async()=>{const S=__aud,o={};const w=ms=>new Promise(r=>setTimeout(r,ms));window.__fixT=null;
    S.setView(4);S.goStep(1);S.setInt('fij');S.aplica();await w(200);o.anq=S.M.a_anq&&S.M.a_anq.visible;S.setInt('nor');S.aplica();o.anqNor=S.M.a_anq.visible;S.setInt('fij');
    window.__fixT=.4;await w(300);const a=S.M.a_anq.material.emissiveIntensity;o.anqEm=a;
    const e=S.DATA.extra;o.bm={a:e.bm[0],b:e.bm[1]};S.setView(2);S.goStep(3);S.setFreq(2000);S.aplica();let mx=0;for(let k=0;k<30;k++){window.__fixT=k*.07;await w(40);mx=Math.max(mx,S.SIM.bm.amp);}o.amp=mx;
    S.setView(1);S.goStep(1);o.rot=S.ROT().filter(q=>q.p==='r_pabellon').map(q=>q.k);
    o.piezas=['a_tuba','a_tensor','a_estapedio','a_anq','t_capsula','t_nervio_tumor','t_coclear','tpl_flecha','u_aros'].map(n=>[n,!!(S.M[n]||S.TPL[n])]);
    S.setView(3);S.goStep(2);S.giro('gd');window.__fixT=S.HT.t0+1.3;await w(300);o.cup=Math.abs(S.SIM.cup.l);const fl=S.PSY.filter(q=>q.k==='endo'&&q.c==='l'&&q.side===0)[0];o.flechaGiro=fl?Math.hypot(fl.im.instanceMatrix.array[0],fl.im.instanceMatrix.array[1],fl.im.instanceMatrix.array[2]):0;
    return o;});
  t('(f) cadena rígida: la platina anquilosada (collar en la ventana oval) está marcada solo en esa variante y resalta',G.anq===true&&G.anqNor===false&&G.anqEm>0,JSON.stringify([G.anq,G.anqNor,G.anqEm]));
  t('(f) PRO p. 152: la membrana basilar se ensancha de la base al vértice (≥ 5 veces) y la onda viajera tiene amplitud visible',(G.bm.a+G.bm.b)/G.bm.a>=5&&G.amp>2.5,JSON.stringify([G.bm,G.amp]));
  t('(f) pabellón (GRA pág. PDF 980): rótulos de hélix, antihélix, trago, antitrago, lóbulo y concha',['helix','antihelix','tragus','antitragus','lobulo','concha'].every(k=>G.rot.includes(k)),G.rot.join(' '));
  t('(c) formas orgánicas modeladas con Blender: tuba, tensor, estapedio, collar de la platina, cápsula, nervios del neurinoma, flecha de corriente y anillos de las rampas',G.piezas.every(x=>x[1]),JSON.stringify(G.piezas.filter(x=>!x[1])));
  t('(f) PRO p. 154–155: al girar se ve la cúpula desplazada y las flechas de la endolinfa',G.cup>.3&&G.flechaGiro>.3,JSON.stringify([G.cup,G.flechaGiro]));
  t('(g) sin errores de página (correcciones)',errs.length===0,errs.join(' | '));await p.close();}

 // (h) en la app
 {const p=await b.newPage({viewport:{width:1360,height:860},locale:'es-ES'});const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('response',r=>{if(r.status()>=400&&!/importado\.txt/.test(r.url()))errs.push(r.status()+' '+r.url());});
  await p.goto(base+'/index.html?qa');await p.waitForFunction(()=>window.__qa&&__qa.ready&&__corpus.meshes.length>500,null,{timeout:180000});await entrar(p);await p.evaluate(()=>{const x=document.querySelector('#welcome');if(x)x.hidden=true;document.body.classList.remove('wopen');});await w(4000);
  const ev=s=>p.evaluate(s=>__qa.ev(s),s);
  const bt=await ev("!!document.querySelector('.audlink')&&document.querySelector('.audlink').textContent");
  t('(h) en Estudiar hay un botón «Audición y equilibrio 3D»',/Audición y equilibrio 3D/.test(bt||''),String(bt));
  await ev("audicionShow(1)");await w(1500);
  const f=await p.evaluate(()=>{const f=document.getElementById('audFrame');return f?{hid:f.hidden,src:(f.querySelector('iframe')||{}).src||'',w:f.getBoundingClientRect().width}:null;});
  t('(h) el botón abre la escena 3D en el escenario',f&&!f.hid&&/micro\/audicion\.html\?embed=1/.test(f.src)&&f.w>300,JSON.stringify(f));
  await w(5000);const ifr=p.frames().find(x=>/audicion\.html/.test(x.url()));const li=ifr?await ifr.evaluate(()=>!!window.__listo&&document.querySelectorAll('.lb').length):0;
  t('(h) la escena dentro de la app carga las mallas y pone rótulos',li>0,String(li));
  await ev("neuronaShow(1)");await w(800);t('(h) abrir la neurona cierra la audición',await p.evaluate(()=>document.getElementById('audFrame').hidden===true));
  await ev("audicionShow(2)");await w(500);await ev("nefronaShow(1)");await w(500);t('(h) abrir la nefrona cierra la audición',await p.evaluate(()=>document.getElementById('audFrame').hidden===true));
  await ev("audicionShow(3)");await w(500);await ev("phyResetPose()");await w(500);t('(h) phyResetPose cierra la audición',await p.evaluate(()=>document.getElementById('audFrame').hidden===true));
  await ev("audicionShow(2,6)");await w(6000);
  await p.evaluate(()=>{const f=[...document.querySelectorAll('iframe')].find(x=>/audicion/.test(x.src));f.contentWindow.postMessage({audicion:'step',s:6},'*');});await w(1500);
  const ifr2=p.frames().find(x=>/audicion\.html/.test(x.url()));await ifr2.evaluate(()=>document.getElementById('bVia')&&document.getElementById('bVia').click());await w(14000);
  const vv=await ev("({on:!!VIA.on,g:VIA.g,aud:document.getElementById('audFrame').hidden})");
  t('(h) el botón «Ver la vía auditiva completa» cierra la audición y abre «Vías nerviosas» en el grupo auditivo',vv&&vv.on&&vv.g==='aud'&&vv.aud,JSON.stringify(vv));
  t('(h) la app sin errores de página ni 404',errs.length===0,errs.join(' | '));await p.close();}
 await b.close();const malas=res.filter(x=>!x).length;console.log(malas?`\n${malas} fallos de ${res.length}`:`\n${res.length}/${res.length} ✔`);process.exit(malas?1:0);})();
