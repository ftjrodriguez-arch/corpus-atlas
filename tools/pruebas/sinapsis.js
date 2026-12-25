// B11.4 · Prueba de aceptación de la sinapsis (micro/sinapsis.html, integrada en la app).
//  (a) 7 pasos en orden (química y placa; 3 en la eléctrica), cada uno con texto es/en y cita no vacía;
//  (b) el paso «fusión» llega a su estado final (vesícula fusionada) en ≤ 3 s y vuelve con «Atrás» (vesícula sin fusionar);
//  (c) 0 primitivas: el guion de Blender no usa bpy.ops.mesh.primitive_*, la página y la parte de la app no crean Sphere/Box/Cylinder/Icosahedron…; las mallas pesan ≤ 1,5 MB;
//  (d) sin conexión: sw.js precarga las tres piezas y la página no pide nada fuera de su origen;
//  (e) rótulos (3 vistas, escritorio y teléfono): cada uno sobre un vértice real y visible de su pieza, sin pisarse y fuera del aviso «NO a escala»; teléfono 390×772: el 3D en la mitad de arriba;
//  (f) lo afectado por la clínica se ve: miastenia (receptores que faltan y anticuerpos; potencial menor), toxina botulínica (SNARE cortado, vesículas sin fusionar, hendidura vacía),
//      curare (bloqueantes en los receptores; no se abren), inhibidor de la acetilcolinesterasa (el transmisor y los receptores abiertos persisten), ISRS (transportador gris y transmisor que persiste),
//      tétanos (inhibidora sin liberación ni PPSI); el potencial postsináptico sube en la excitadora y baja en la inhibidora;
//  (g) cada ficha e intervención lleva cita (PRO p. …, CHI pág. PDF …) o dice «sin confirmar»; «pendiente de revisión profesional» y «NO a escala»; es y en con las mismas claves;
//  (h) en la app: botón «Sinapsis 3D» en Estudiar que abre la escena; sin errores de página ni 404.
// Uso (desde la raíz): python -m http.server 8998 &  NODE_PATH=<node_modules con playwright> node tools/pruebas/sinapsis.js http://localhost:8998
const {chromium}=require('playwright');const fs=require('fs');const path=require('path');
const {base:dir,entrar}=require('./comun_inicio.js'),base=dir(process.argv[2],'http://localhost:8998');
const raiz=path.join(__dirname,'..','..');
const w=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{const b=await chromium.launch({args:['--use-angle=d3d11','--ignore-gpu-blocklist','--enable-gpu']});const res=[];const t=(nom,c,det)=>{res.push(c);console.log((c?'✔ ':'✘ ')+nom+(det?'  '+det:''));};
 const py=fs.readFileSync(path.join(raiz,'tools/neuro/sinapsis.py'),'utf8'),ht=fs.readFileSync(path.join(raiz,'micro/sinapsis.html'),'utf8'),pj=fs.readFileSync(path.join(raiz,'src/70j-sinapsis.js'),'utf8'),sw=fs.readFileSync(path.join(raiz,'sw.js'),'utf8');
 const PRIM=/(IcosahedronGeometry|SphereGeometry|CylinderGeometry|BoxGeometry|TorusGeometry|CapsuleGeometry|ConeGeometry|PlaneGeometry|CircleGeometry)/;
 t('(c) el guion de Blender no usa ninguna primitiva (primitive_*, ico_sphere, uv_sphere…)',!/primitive_|ico_sphere|uv_sphere|primitive_cube|primitive_cylinder/.test(py.replace(/#.*$/gm,'').replace(/"""[\s\S]*?"""/g,'')));
 t('(c) la página micro/sinapsis.html y su parte en la app no crean geometrías primitivas de three.js',!PRIM.test(ht)&&!PRIM.test(pj));
 const glb=fs.statSync(path.join(raiz,'micro/sinapsis.glb')).size,js=JSON.parse(fs.readFileSync(path.join(raiz,'micro/sinapsis.json'),'utf8'));
 t('(c) sinapsis.glb ≤ 1,5 MB y todas las piezas con vértices',glb<=1.5e6&&Object.values(js.piezas).every(p=>p.nv>20),`${(glb/1024).toFixed(0)} KB · ${Object.keys(js.piezas).length} piezas · ${Object.values(js.piezas).reduce((a,p)=>a+p.nt,0)} triángulos`);
 t('(c) hay vesículas con objetivos de forma (poro en omega y fusión) y receptores con «abierto»',['s1_ves_a','s1_ves_b','s1_ves_c','s2_ves_a'].every(n=>js.piezas[n].mo.join()==='omega,fusion')&&js.piezas['s1_ri_1'].mo.join()==='abierto'&&js.piezas['s2_rn_1'].mo.join()==='abierto');
 t('(d) sw.js precarga las tres piezas de la escena',['micro/sinapsis.html','micro/sinapsis.glb','micro/sinapsis.json'].every(f=>sw.includes(f)));
 async function abre(vp,lang,v,tel){const p=await b.newPage({viewport:vp,isMobile:!!tel,hasTouch:!!tel});const errs=[],ext=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error')errs.push(m.text())});p.on('request',r=>{if(!r.url().startsWith(base)&&!r.url().startsWith('data:')&&!r.url().startsWith('blob:'))ext.push(r.url());});
  await p.goto(`${base}/micro/sinapsis.html?qa&lang=${lang}&v=${v||1}`);await p.waitForFunction(()=>window.__listo,null,{timeout:60000});await w(1200);return {p,errs,ext};}
 // (a) (g) textos
 {const {p,errs,ext}=await abre({width:1280,height:800},'es');
  const D=await p.evaluate(()=>{const o={};for(const l of ['es','en']){const T0=T[l];const cita=/(PRO p\. \d+|CHI (pág\. PDF|PDF p\.) \d+|sin confirmar|unconfirmed)/i;
    o[l]={pasos:Object.fromEntries([1,2,3].map(v=>[v,T0.pasos[v].map(x=>x.length===3&&x[0].length>3&&x[1].length>40&&x[2].length>2&&cita.test(x[2]+' '+x[1]))])),
      n:Object.fromEntries([1,2,3].map(v=>[v,T0.pasos[v].length])),fi:Object.fromEntries(Object.entries(T0.fi).map(([k,v])=>[k,Object.keys(v)])),
      fiOk:Object.entries(T0.fi).flatMap(([k,v])=>Object.entries(v).map(([kk,x])=>[k+'.'+kk,x[0].length>2&&x[1].length>25&&cita.test(x[1])])),
      intOk:Object.entries(T0.int).map(([k,x])=>[k,x[0].length>2&&cita.test(x[1])]),ints:Object.keys(T0.int),clinOk:Object.entries(T0.clin).map(([k,x])=>[k,cita.test(x[1])]),pend:/revisión profesional|professional review/.test(T0.pend),esc:/NO a escala|NOT to scale/.test(T0.esc2)};}
    return {o,NP:window.__sin.NP,D:window.__sin.D,LAB:DATA.rot.map(q=>q.v+q.k)};});
  t('(a) química y placa: 7 pasos; eléctrica: 3; cada paso con título, texto y cita en es y en',[1,2,3].every(v=>D.o.es.n[v]===D.NP[v]&&D.o.en.n[v]===D.NP[v])&&D.NP[1]===7&&D.NP[2]===7&&D.o.es.pasos[1].every(Boolean)&&D.o.es.pasos[2].every(Boolean)&&D.o.es.pasos[3].every(Boolean)&&D.o.en.pasos[1].every(Boolean)&&D.o.en.pasos[2].every(Boolean)&&D.o.en.pasos[3].every(Boolean),JSON.stringify(D.o.es.n));
  const orden=await p.evaluate(()=>[1,2,3,4,5,6,7].map(k=>T.es.pasos[1][k-1][0]));
  t('(a) los 7 pasos van en orden: potencial de acción, calcio, SNARE, fusión, receptores, potencial postsináptico, terminación',/acción/i.test(orden[0])&&/calcio/i.test(orden[1])&&/SNARE/.test(orden[2])&&/Fusión/.test(orden[3])&&/receptores/i.test(orden[4])&&/postsináptico/i.test(orden[5])&&/Terminación/.test(orden[6]),orden.join(' | '));
  t('(g) es y en tienen las mismas fichas, intervenciones y recuadros clínicos',JSON.stringify(D.o.es.fi)===JSON.stringify(D.o.en.fi)&&JSON.stringify(D.o.es.ints)===JSON.stringify(D.o.en.ints)&&D.o.es.clinOk.length===D.o.en.clinOk.length);
  for(const l of ['es','en']){t(`(g) ${l}: todas las fichas (${D.o[l].fiOk.length}) llevan cita o dicen «sin confirmar»`,D.o[l].fiOk.every(x=>x[1]),D.o[l].fiOk.filter(x=>!x[1]).map(x=>x[0]).join(' '));
   t(`(g) ${l}: las ${D.o[l].intOk.length} intervenciones y los recuadros clínicos llevan cita o «sin confirmar»; «pendiente de revisión profesional» y «NO a escala»`,D.o[l].intOk.every(x=>x[1])&&D.o[l].clinOk.every(x=>x[1])&&D.o[l].pend&&D.o[l].esc);}
  const C=await p.evaluate(()=>({b:T.es.int.bot[1],m:T.es.int.mias[1],c:T.es.int.cur[1],a:T.es.int.ache[1],i:T.es.int.isrs[1],te:T.es.int.tet[1],p1:T.es.clin[1][1]}));
  t('(g) citas exactas: botulínica CHI pág. PDF 62 y PRO p. 293 D y p. 78; miastenia CHI 62; tétanos PRO p. 401; ISRS CHI 788; fármacos PRO p. 293 D',/CHI pág\. PDF 62/.test(C.b)&&/PRO p\. 293 D/.test(C.b)&&/PRO p\. 78/.test(C.b)&&/CHI pág\. PDF 62/.test(C.m)&&/PRO p\. 401/.test(C.te)&&/CHI pág\. PDF 788/.test(C.i)&&/PRO p\. 293 D/.test(C.p1)&&/CHI pág\. PDF 62/.test(C.c)&&/62-63/.test(C.a));
  t('(g) lo sin cita queda «sin confirmar»: SNARE, canales de Ca²⁺, receptor metabotrópico, sinapsis eléctrica y mecanismos de las toxinas',await p.evaluate(()=>{const e=T.es;return /sin confirmar/.test(e.pasos[1][2][1])&&/sin confirmar/.test(e.pasos[1][1][1])&&/sin confirmar/.test(e.pasos[1][4][1])&&/sin confirmar/.test(e.pasos[3][0][1])&&/sin confirmar/.test(e.int.bot[1])&&/sin confirmar/.test(e.int.tet[1]);}));
  t('(d) la página no pide nada fuera de su origen (sin conexión)',ext.length===0,ext.join(' '));
  t('(g) sin errores de página',errs.length===0,errs.join(' | '));await p.close();}
 // (b) paso fusión ≤ 3 s y vuelve con Atrás
 for(const v of [1,2]){const {p}=await abre({width:1280,height:800},'es',v);
  const g=()=>p.evaluate(()=>{const n=Object.keys(__sin.M).filter(k=>/_ves_[abc]$/.test(k)&&__sin.PM[k].v===__sin.VIEW);return {fu:n.map(k=>+__sin.M[k].morphTargetInfluences[1].toFixed(2)),t:+__sin.ST.t.toFixed(2),run:__sin.ST.run};});
  await p.evaluate(()=>{document.querySelector('#tl2 .chip[data-k="4"]').click();});const t0=Date.now();await p.waitForFunction(()=>!__sin.ST.run,null,{timeout:6000});const dt=(Date.now()-t0)/1000;const fin=await g();
  t(`(b) vista ${v}: al pulsar el paso 4 (fusión) llega al estado final en ≤ 3 s (${dt.toFixed(2)} s) con las vesículas fusionadas`,dt<=3.1&&fin.fu.every(x=>x>=.99),JSON.stringify(fin));
  await p.evaluate(()=>{document.getElementById('bAt').click();});await p.waitForFunction(()=>!__sin.ST.run,null,{timeout:6000});const at=await g();
  t(`(b) vista ${v}: «Atrás» vuelve al paso 3 con las vesículas sin fusionar`,at.fu.every(x=>x===0)&&Math.abs(at.t-3*2.8)<.02,JSON.stringify(at));
  await p.close();}
 // (e) rótulos y teléfono
 for(const [vp,nom,tel] of [[{width:1280,height:800},'escritorio',0],[{width:390,height:772},'teléfono',1]]){
  const {p,errs}=await abre(vp,'es',1,tel);
  for(let v=1;v<=3;v++){await p.evaluate(v=>__sin.setView(v),v);await w(1100);
   const R=await p.evaluate(()=>{const cv=document.getElementById('c').getBoundingClientRect(),top=document.getElementById('top').getBoundingClientRect(),esc=document.getElementById('esc').getBoundingClientRect();
    const S=__sin,T3=window.THREE,cm=S.camera,out={n:(window.__lb||[]).length,fundida:DATA.rot.some(q=>q.v===S.VIEW&&q.k==='vesd'&&S.M[q.p].morphTargetInfluences[1]>.5)?1:0/* vesícula ya unida a la membrana: su nombre no debe salir */,esperados:DATA.rot.filter(q=>q.v===S.VIEW).length,solapes:[],fuera:[],noVertice:[],ocluido:[],canvas:[Math.round(cv.width),Math.round(cv.height)],cvBottom:cv.bottom,scrollW:document.documentElement.scrollWidth,escVis:esc.width>20&&getComputedStyle(document.getElementById('esc')).display!=='none'};
    const L=window.__lb;const rects=L.map(l=>({k:l.k,x0:l.x,y0:l.y-l.h/2,x1:l.x+l.w,y1:l.y+l.h/2}));
    for(let i=0;i<rects.length;i++){const a=rects[i];if(a.x0<-1||a.x1>cv.width+1||a.y0<top.bottom-2||a.y1>cv.height+1||(a.y1>esc.top-cv.top&&a.x0<esc.right&&a.x1>esc.left))out.fuera.push(a.k);
      for(let j=i+1;j<rects.length;j++){const c=rects[j];if(a.x0<c.x1&&c.x0<a.x1&&a.y0<c.y1&&c.y0<a.y1)out.solapes.push(a.k+'×'+c.k);}}
    for(const l of L){const m=S.M[l.pieza];const pos=m.geometry.attributes.position;let mejor=1e9,iv=-1;const v=new T3.Vector3();
      for(let i=0;i<pos.count;i++){v.set(pos.getX(i)*m.scale.x+m.position.x,pos.getY(i)*m.scale.y+m.position.y,pos.getZ(i)*m.scale.z+m.position.z).project(cm);const sx=(v.x+1)/2*cv.width,sy=(1-v.y)/2*cv.height;const d=Math.hypot(sx-l.sx,sy-l.sy);if(d<mejor){mejor=d;iv=i;}}
      if(mejor>1.2)out.noVertice.push(l.k+':'+mejor.toFixed(1));else{const P=new T3.Vector3(pos.getX(iv)*m.scale.x+m.position.x,pos.getY(iv)*m.scale.y+m.position.y,pos.getZ(iv)*m.scale.z+m.position.z),o=cm.position,dir=P.clone().sub(o).normalize(),rc=new T3.Raycaster(o,dir,0,P.distanceTo(o)+.01);
        const bl=Object.values(S.M).filter(q=>q.visible&&S.PM[q.name].v===S.VIEW&&S.PM[q.name].op>=1);const h=rc.intersectObjects(bl,false);if(h.length&&h[0].distance<P.distanceTo(o)-.35&&h[0].object!==m)out.ocluido.push(l.k+'←'+h[0].object.name);}}
    return out;});
   const ess=await p.evaluate(()=>__sin.ESS[__sin.VIEW]);const esper=(nom==='teléfono'&&ess?ess.length:R.esperados)-R.fundida;const minimo=nom==='teléfono'&&ess?Math.ceil(esper*.8):esper;
   if(R.fundida)t(`(e) ${nom} vista ${v}: la vesícula fundida ya no lleva nombre`,!(await p.evaluate(()=>__lb.some(l=>l.k==='vesd'))));
   t(`(e) ${nom} vista ${v}: ${R.n}/${esper} rótulos${nom==='teléfono'&&ess?' esenciales (el resto, en la lista)':''}, sobre un vértice real de su pieza, visibles, sin pisarse y fuera del aviso`,R.n>=minimo&&(nom!=='teléfono'||!ess||R.n<=ess.length)&&!R.solapes.length&&!R.fuera.length&&!R.noVertice.length&&!R.ocluido.length,[R.solapes.join(','),R.fuera.join(','),R.noVertice.join(','),R.ocluido.join(',')].filter(Boolean).join(' · '));
   if(nom==='escritorio'&&v<3)t(`(e) escritorio vista ${v}: las líneas de los rótulos no se cruzan`,await p.evaluate(()=>window.__cruces)===0,String(await p.evaluate(()=>window.__cruces)));
   if(nom==='teléfono')t(`(e) teléfono vista ${v}: el 3D (${R.canvas.join('×')}) queda en la mitad de arriba, sin desbordar, y el aviso «NO a escala» se ve`,R.cvBottom<=772*.52&&R.scrollW<=392&&R.escVis,`bottom ${R.cvBottom} scrollW ${R.scrollW}`);
   else t(`(e) escritorio vista ${v}: el aviso «NO a escala» se ve`,R.escVis);}
  t(`(e) ${nom}: sin errores de página`,errs.length===0,errs.join(' | '));await p.close();}
 // (f) la clínica se ve en la imagen
 {const {p}=await abre({width:1280,height:800},'es',2);
  const est=(v,tt,it,mo)=>p.evaluate(([v,tt,it,mo])=>{const S=__sin;if(S.VIEW!==v)S.setView(v);S.ST.run=false;S.ST.t=tt*S.D;S.setModo(mo||'exc');S.setInt(it);S.aplica();
    const vis=(re)=>Object.keys(S.M).filter(k=>re.test(k)&&S.PM[k].v===S.VIEW&&S.M[k].visible&&S.M[k].scale.x>.01);const inst=m=>{let n=0;const a=new window.THREE.Matrix4(),p=new window.THREE.Vector3();for(let i=0;i<m.count;i++){m.getMatrixAt(i,a);p.setFromMatrixPosition(a);if(p.y>-500)n++;}return n;};
    const rec=Object.keys(S.M).filter(k=>/_(rn|ri)_\d$/.test(k)&&S.PM[k].v===S.VIEW);const mols=(()=>{const a=new window.THREE.Matrix4(),pp=new window.THREE.Vector3(),s=new window.THREE.Vector3(),q=new window.THREE.Quaternion();let n=0;for(let i=0;i<S.MM.count;i++){S.MM.getMatrixAt(i,a);a.decompose(pp,q,s);if(pp.y>-500&&s.x>.2)n++;}return n;})();
    const ves=Object.keys(S.M).filter(k=>/_ves_[abc]$/.test(k)&&S.PM[k].v===S.VIEW);
    return {rec:rec.filter(k=>S.M[k].visible).length,ab:rec.map(k=>+S.M[k].morphTargetInfluences[0].toFixed(2)),fu:ves.map(k=>+S.M[k].morphTargetInfluences[1].toFixed(2)),snr:vis(/snare_[abc]_roto$/).length,sn:vis(/snare_[abc]$/).length,anti:inst(S.AM),bloq:inst(S.BM),tox:inst(S.TM),mols,psp:+S.PSP.toFixed(3),
      tr:(()=>{const k=Object.keys(S.M).find(k=>/s1_transportadores|s2_transp_colina/.test(k)&&S.PM[k].v===S.VIEW);return k?S.M[k].material.color.getHex():0;})(),vesCol:(()=>{const k=Object.keys(S.M).find(k=>/_ves_a$/.test(k)&&S.PM[k].v===S.VIEW);return k?S.M[k].material.color.getHex():0;})(),ache:S.M['s2_acetilcolinesterasa']?S.M['s2_acetilcolinesterasa'].material.color.getHex():0};},[v,tt,it,mo]);
  const N=await est(2,7,'nor'),N6=await est(2,6,'nor'),Mi=await est(2,6,'mias'),Bo=await est(2,4,'bot'),Bo7=await est(2,7,'bot'),Cu=await est(2,6,'cur'),Ac=await est(2,7,'ache'),Nn=await est(2,7,'nor'),Ni=await est(2,4,'nor');
  t('(f) normal: al final del paso 6 los 6 receptores están abiertos y el potencial es máximo; al final de la terminación se cierran',N6.rec===6&&N6.ab.every(x=>x>.95)&&N6.psp>.95&&Nn.ab.every(x=>x<.05),JSON.stringify([N6.ab,N6.psp,Nn.ab]));
  t('(f) miastenia: faltan 3 de 6 receptores, los que quedan llevan anticuerpos (6 instancias) y el potencial es menor que el normal',Mi.rec===3&&Mi.anti===6&&N6.anti===0&&Mi.psp<N6.psp*.6&&Mi.psp>0,JSON.stringify({rec:Mi.rec,anti:Mi.anti,psp:Mi.psp,normal:N6.psp}));
  t('(f) botulínica: SNARE cortado (3 piezas) y sin completos, toxina visible, vesículas sin fusionar, sin transmisor liberado (todo sigue dentro) y sin potencial',Bo.snr===3&&Bo.sn===0&&Bo.tox===3&&Bo.fu.every(x=>x===0)&&Bo7.ab.every(x=>x===0)&&Bo7.psp===0&&Ni.snr===0&&Ni.sn===3,JSON.stringify([Bo.snr,Bo.sn,Bo.tox,Bo.fu,Bo7.psp]));
  t('(f) curare: los bloqueantes ocupan los 6 receptores, no se abre ninguno y el potencial es nulo',Cu.bloq===6&&Cu.ab.every(x=>x===0)&&Cu.psp===0&&N6.bloq===0,JSON.stringify([Cu.bloq,Cu.ab,Cu.psp]));
  t('(f) inhibidor de la acetilcolinesterasa: la enzima se oscurece, los receptores siguen abiertos y el transmisor persiste al final (más moléculas que en la placa normal)',Ac.ache!==Nn.ache&&Ac.ab.every(x=>x>.95)&&Ac.psp>.95&&Ac.mols>Nn.mols&&Ac.mols>=20,JSON.stringify([Ac.ache.toString(16),Nn.ache.toString(16),Ac.mols,Nn.mols]));
  const Q=await est(1,7,'nor'),Is=await est(1,7,'isrs'),Q6=await est(1,6,'nor'),Te=await est(1,6,'tet','inh'),Inh=await est(1,6,'nor','inh'),Bq=null;
  t('(f) ISRS: el transportador pasa a gris y el transmisor persiste en la hendidura al final de la terminación',Is.tr!==Q.tr&&Is.mols>Q.mols&&Is.mols>=20,JSON.stringify([Is.tr.toString(16),Q.tr.toString(16),Is.mols,Q.mols]));
  t('(f) excitadora: el potencial sube (PPSE > 0); inhibidora: baja (PPSI < 0); tétanos (inhibidora): no hay liberación ni potencial',Q6.psp>.5&&Inh.psp<-.5&&Te.psp===0&&Te.fu.every(x=>x===0),JSON.stringify([Q6.psp,Inh.psp,Te.psp]));
  t('(f) tétanos y botulínica se distinguen: el tétanos (inhibidora, vesículas turquesa, toxina violeta, SNARE entero) frente a la botulínica (placa, toxina verde, SNARE cortado)',Te.tox===3&&Te.sn===3&&Te.snr===0&&Bo.snr===3&&Bo.sn===0&&Te.vesCol!==undefined&&Te.vesCol!==Bo.vesCol,JSON.stringify([Te.tox,Te.sn,Te.snr,Bo.snr,Te.vesCol,Bo.vesCol]));
  t('(f) la botulínica ya no se ofrece en la química general (solo en la placa motora)',await p.evaluate(()=>INTS[1].indexOf('bot')<0&&INTS[2].indexOf('bot')>=0));
  const E=await est(3,3,'nor');t('(f) eléctrica: al final la célula postsináptica está despolarizada (potencial > 0,9) sin vesículas ni receptores',E.psp>.9&&E.rec===0);
  await p.close();}
 // (h) en la app
 {const p=await b.newPage({viewport:{width:1360,height:860},locale:'es-ES'});const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('response',r=>{if(r.status()>=400&&!/importado\.txt/.test(r.url()))errs.push(r.status()+' '+r.url());});
  await p.goto(base+'/index.html?qa');await p.waitForFunction(()=>window.__qa&&__qa.ready&&__corpus.meshes.length>500,null,{timeout:180000});await entrar(p);await p.evaluate(()=>{const x=document.querySelector('#welcome');if(x)x.hidden=true;document.body.classList.remove('wopen');});await w(4000);
  const ev=s=>p.evaluate(s=>__qa.ev(s),s);
  const bt=await ev("!!document.querySelector('.sinlink')&&document.querySelector('.sinlink').textContent");
  t('(h) en Estudiar hay un botón «Sinapsis 3D»',/Sinapsis 3D/.test(bt||''),String(bt));
  await ev("sinapsisShow(2)");await w(6000);
  const f=await p.evaluate(()=>{const f=document.getElementById('sinFrame');return f?{hid:f.hidden,src:(f.querySelector('iframe')||{}).src||'',w:f.getBoundingClientRect().width}:null;});
  t('(h) sinapsisShow abre la escena (placa motora) en el escenario',f&&!f.hid&&/micro\/sinapsis\.html\?embed=1/.test(f.src)&&/v=2/.test(f.src)&&f.w>300,JSON.stringify(f));
  await w(2500);const ifr=p.frames().find(x=>/sinapsis\.html/.test(x.url()));const li=ifr?await ifr.evaluate(()=>!!window.__listo&&document.querySelectorAll('.lb').length):0;
  t('(h) la escena dentro de la app carga las mallas y pone rótulos',li>0,String(li));
  await ev("neuronaShow(1)");await w(800);t('(h) abrir la neurona cierra la sinapsis (no se superponen)',await p.evaluate(()=>document.getElementById('sinFrame').hidden===true));
  await ev("sinapsisShow(1)");await w(500);await ev("phyResetPose()");await w(500);t('(h) phyResetPose cierra la sinapsis',await p.evaluate(()=>document.getElementById('sinFrame').hidden===true));
  t('(h) la app sin errores de página ni 404',errs.length===0,errs.join(' | '));await p.close();}
 await b.close();const malas=res.filter(x=>!x).length;console.log(malas?`\n${malas} fallos de ${res.length}`:`\n${res.length}/${res.length} ✔`);process.exit(malas?1:0);})();
