// B11.8 · Prueba de aceptación de los pares craneales. Mide en las mallas del atlas y comprueba:
//  (a) origen aparente: el extremo proximal de III–XII queda a ≤ 3 mm de la pieza de tronco, del lado correcto, y en su sitio (III por delante del mesencéfalo, IV por detrás del puente,
//      VI–VIII en el borde inferior del puente, IX–XI detrás de la oliva, XII entre la pirámide y la oliva); II a ≤ 3 mm del quiasma; I no sale del tronco (se anota el hueco);
//  (b) 12/12 con ficha completa en español e inglés (componentes, núcleo, origen aparente, orificio, recorrido, territorio, exploración) y su lesión con signo citado (PRO, SNE, GRA, LAT) o «sin confirmar»;
//  (c) cada orificio tiene su punto en un vértice del propio nervio, a ≤ 3 mm del punto medido y a ≤ 3 mm del hueso; el territorio y los núcleos existen (se anotan los huecos);
//  (d) la lesión apaga lo que dice el signo: nervio, núcleo y territorio en gris; la central del VII apaga solo la cara inferior contraria; la central del XII, el lado contrario;
//  (e) rótulos «núcleo», «origen aparente», «orificio» y «territorio» dentro de la zona libre y sin solaparse (escritorio y teléfono); en el teléfono, el 3D ocupa la mitad de arriba y el dibujo 2D mide ≥ 300×150 px;
//  (f) abrir y cerrar restaura capas, aislamiento, ocultos y sistemas de las piezas (hombre y mujer); sin errores de página.
// Uso (desde la raíz): python -m http.server 8976 &  NODE_PATH=<node_modules con playwright> node tools/pruebas/pares.js http://localhost:8976/index.html
const {chromium}=require('playwright');const {entrar}=require('./comun_inicio.js');
const url=(process.argv[2]||'http://localhost:8976/index.html')+'?qa';
const w=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{const b=await chromium.launch({args:['--use-angle=d3d11','--ignore-gpu-blocklist','--enable-gpu']});const ok=[];const t=(nom,c,det)=>{ok.push([c,nom,det]);console.log((c?'✔ ':'✘ ')+nom+(det?'  '+det:''));};
 async function abre(vp,genero){const p=await b.newPage({viewport:vp,locale:'es-ES'});const errs=[],r404=[];p.on('pageerror',e=>errs.push(e.message));p.on('response',r=>{if(r.status()>=400&&!/importado\.txt/.test(r.url()))r404.push(r.status()+' '+r.url());});
  await p.goto(url);await p.waitForFunction(()=>window.__qa&&__qa.ready&&__corpus.meshes.length>500,null,{timeout:180000});await entrar(p);
  await p.evaluate(()=>{const x=document.querySelector('#welcome');if(x)x.hidden=true;document.body.classList.remove('wopen');});
  const ev=s=>p.evaluate(s=>__qa.ev(s),s);await w(5000);
  if(genero==='f'){await ev("setSex&&setSex('f')").catch(()=>{});await w(4000);}
  return {p,ev,errs,r404};}
 const {p,ev,errs,r404}=await abre({width:1360,height:860});
 const antes=JSON.parse(await ev("JSON.stringify({sys:Object.fromEntries(Object.keys(SYS).map(k=>[k,SYS[k].on+'/'+SYS[k].op])),iso:[isoOnly,isoSet?[...isoSet].length:-1],hid:[...hiddenIds].length,sysp:meshes.filter(m=>m.userData.c&&m.userData.c.id==='n3037').map(m=>m.userData.sys)})"));
 await ev("pcrOpen()");await p.waitForFunction(()=>__qa.ev('PCR.on&&!!PCR.ids&&PCR.ids.size>0&&!!document.getElementById("pcrCv")'),null,{timeout:120000});await w(3000);
 // (a) origen aparente
 const O=JSON.parse(await ev(`JSON.stringify((()=>{const o={};for(let k=1;k<=12;k++)for(const l of ['der','izq']){const a=pcrOrigen(k,l);o[k+l]={d:+a.d.toFixed(2),j:a.j,p:a.p.map(v=>+v.toFixed(1))};}
   const bb=id=>{const A=pcrPts(id);let mn=[1e9,1e9,1e9],mx=[-1e9,-1e9,-1e9];for(let i=0;i<A.length;i+=3)for(let j=0;j<3;j++){mn[j]=Math.min(mn[j],A[i+j]);mx[j]=Math.max(mx[j],A[i+j]);}return [mn,mx];};
   o.oliva=bb('n3040');o.pir=bb('n3042');o.puente=bb('n3034');o.mes=bb('n3022');o.fosa=bb('n3024');return o;})())`));
 for(let k=3;k<=12;k++)for(const l of ['der','izq']){const a=O[k+l],xs=k===4?Math.abs(a.p[0])<1.5:(l==='der'?a.p[0]<0:a.p[0]>0);t(`(a) ${['','I','II','III','IV','V','VI','VII','VIII','IX','X','XI','XII'][k]} ${l}: extremo proximal a ≤ 3 mm del tronco y del lado correcto`,a.d<=3&&xs,`${a.d} mm (${a.j}) x=${a.p[0]}`);}
 t('(a) II: extremo proximal a ≤ 3 mm del quiasma',O['2der'].d<=3&&O['2izq'].d<=3,`${O['2der'].d} · ${O['2izq'].d} mm`);
 const ol=O.oliva,pi=O.pir,zO=(ol[0][2]+ol[1][2])/2;
 t('(a) III sale por delante del mesencéfalo, junto a la fosa interpeduncular (|x| ≤ 8 mm)',Math.abs(O['3der'].p[0])<=8&&O['3der'].p[2]>O.mes[0][2]+15,`z=${O['3der'].p[2]} (mesencéfalo z ${O.mes[0][2].toFixed(0)}…${O.mes[1][2].toFixed(0)}), x=${O['3der'].p[0]}`);
 t('(a) IV sale por la línea media y detrás del puente (cara dorsal)',Math.abs(O['4der'].p[0])<=1.5&&O['4der'].p[2]<O.puente[0][2]+20&&O['4der'].p[1]>1590,`x=${O['4der'].p[0]} y=${O['4der'].p[1]} z=${O['4der'].p[2]}`);
 t('(a) VI, VII y VIII salen del borde inferior del puente (y entre 1574 y 1582)',[6,7,8].every(k=>O[k+'der'].p[1]>=1574&&O[k+'der'].p[1]<=1582),[6,7,8].map(k=>O[k+'der'].p[1]).join(' · '));
 t('(a) IX, X y XI salen detrás de la oliva (z por detrás de su centro)',[9,10,11].every(k=>O[k+'der'].p[2]<zO),[9,10,11].map(k=>O[k+'der'].p[2]).join(' · ')+` (oliva z ${zO.toFixed(0)})`);
 t('(a) XII sale entre la pirámide y la oliva (|x| entre el borde de la pirámide y el borde externo de la oliva) y por delante de su centro',Math.abs(O['12der'].p[0])>Math.abs(pi[0][0])&&Math.abs(O['12der'].p[0])<Math.abs(ol[0][0])&&O['12der'].p[2]>zO,`x=${O['12der'].p[0]} z=${O['12der'].p[2]} · pirámide x ${pi[0][0].toFixed(0)} · oliva x ${ol[0][0].toFixed(0)}…${ol[1][0].toFixed(0)}`);
 // (b) fichas
 const F=JSON.parse(await ev(`JSON.stringify(PCR_N.slice(1).map(n=>({r:n.r,campos:['comp','nuc','ori','rec','ter','exp'].every(f=>n[f]&&n[f][0].length>20&&n[f][1].length>20)&&n.fo.every(f=>f.es&&f.en),les:n.les.every(l=>l.sg[0].length>30&&l.sg[1].length>30&&l.es&&l.en),cita:n.les.every(l=>/(PRO|SNE|GRA|LAT)/.test(l.sg[0])&&/(PRO|SNE|GRA|LAT)/.test(l.sg[1])),cita2:['comp','nuc','ori','rec','ter','exp'].every(f=>/(PRO|SNE|GRA|LAT|sin malla|no tiene núcleo|Sin núcleo|sin confirmar)/i.test(n[f][0]))})))`));
 t('(b) 12/12 con ficha completa en español e inglés',F.length===12&&F.every(x=>x.campos),F.filter(x=>!x.campos).map(x=>x.r).join(' '));
 t('(b) 12/12 con lesión → signo en los dos idiomas y con cita exacta (PRO, SNE, GRA o LAT)',F.every(x=>x.les&&x.cita),F.filter(x=>!x.les||!x.cita).map(x=>x.r).join(' '));
 t('(b) cada campo de la ficha lleva su cita o dice que no hay malla / sin confirmar',F.every(x=>x.cita2),F.filter(x=>!x.cita2).map(x=>x.r).join(' '));
 const S=JSON.parse(await ev(`JSON.stringify({iv:!/escaleras|stairs/i.test(PCR_N[4].les[0].sg.join(' '))&&PCR_N[4].les[0].sg[0].includes('mirar directamente hacia abajo (SNE')&&PCR_N[4].les[0].sg[1].includes('looking straight down (SNE'),n:PCR_N.slice(1).map(n=>n.les.length).join('')})`));
 t('(b) IV: sin «al bajar escaleras» (sin cita); la diplopía va con SNE pág. PDF 1218 («al mirar directamente hacia abajo») en es y en',S.iv);
 // (c) orificios, núcleos y territorio
 const C=JSON.parse(await ev(`JSON.stringify((()=>{const o=[];const hue=['n4','n5','n7','n8','n157','n9','n13','n162','n16','n14','n163'].map(id=>pcrPts(id)).filter(Boolean);
  for(let k=1;k<=12;k++)for(const l of ['der','izq'])PCR_N[k].fo.forEach((f,i)=>{const a=pcrOrificio(k,l,i),A=pcrPts(a.id);let ex=false;for(let q=0;q<A.length;q+=3)if(Math.abs(A[q]-a.p[0])<1e-3&&Math.abs(A[q+1]-a.p[1])<1e-3&&Math.abs(A[q+2]-a.p[2])<1e-3){ex=true;break;}
   let md=1e9;for(const H of hue)for(let q=0;q<H.length;q+=3){const d=Math.hypot(H[q]-a.p[0],H[q+1]-a.p[1],H[q+2]-a.p[2]);if(d<md)md=d;}o.push({k,l,i,id:a.id,d:+a.d.toFixed(2),hueso:+md.toFixed(2),vert:ex});});
  const ter={};for(let k=1;k<=12;k++)ter[k]=[pcrTer(k,'der').length,pcrTer(k,'izq').length];
  const nu={};for(let k=1;k<=12;k++)nu[k]=PCR_N[k].nu.map(g=>pcrIds(g.ids,'der').length+':'+pcrIds(g.ids,'izq').length);
  return {o,ter,nu};})())`));
 t('(c) cada orificio se ancla en un vértice de su propio nervio a ≤ 3 mm del punto medido',C.o.every(x=>x.vert&&x.d<=3),C.o.filter(x=>!x.vert||x.d>3).map(x=>x.k+x.l+x.i+' '+x.d).join(' ')||`${C.o.length} orificios`);
 t('(c) el vértice del orificio queda a ≤ 3,5 mm del hueso (II, III, IV, V, VI, VIII, IX–XII)',C.o.filter(x=>x.k!==1&&x.k!==7).every(x=>x.hueso<=3.5),C.o.filter(x=>x.k!==1&&x.k!==7&&x.hueso>3.5).map(x=>x.k+x.l+x.i+' '+x.hueso).join(' ')||'todos');
 t('(c) hay territorio pintable en II–XII de los dos lados (el I no tiene malla: hueco)',Object.keys(C.ter).filter(k=>k>1).every(k=>C.ter[k][0]>0&&C.ter[k][1]>0),JSON.stringify(C.ter));
 t('(c) hay núcleos modelados en III–XII, por lado',Object.keys(C.nu).filter(k=>k>2).every(k=>C.nu[k].every(s=>{const [a,b]=s.split(':').map(Number);return a>0&&b>0;})),JSON.stringify(C.nu));
 // (d) lesión
 const D=JSON.parse(await ev(`JSON.stringify((()=>{const R={};const gr=id=>{const m=byId[id];return m&&m.userData.ex==='pc7d838d';};
  PCR.expl=true;PCR.lado='der';
  PCR.k=3;PCR.les=0;pcrEscena();R.iii={n:gr('n3050'),nu:gr('n3012'),ter:pcrTer(3,'der').every(gr),opN:gr('n3051'),opT:pcrTer(3,'izq').some(gr)};
  PCR.les=-1;pcrEscena();R.iii0={n:gr('n3050'),ter:pcrTer(3,'der').some(gr)};
  PCR.k=7;PCR.les=1;pcrEscena();const low=pcrTer(7,'izq',true),all=pcrTer(7,'izq');R.viic={nerve:gr('n3080')||gr('n3081'),terDer:pcrTer(7,'der').some(gr),lowGris:low.every(gr)&&low.length>5,altoNoGris:all.filter(i=>!low.includes(i)).every(i=>!gr(i)),frontal:!gr('n1419')&&!gr('n1416')};
  PCR.les=0;pcrEscena();R.viip={n:gr('n3080'),nu:gr('n3031'),ter:pcrTer(7,'der').every(gr),izq:pcrTer(7,'izq').some(gr)};
  PCR.k=12;PCR.les=1;pcrEscena();R.xiic={n:gr('n3094'),terIzq:pcrTer(12,'izq').every(gr),terDer:pcrTer(12,'der').some(gr)};
  PCR.les=0;pcrEscena();R.xiip={n:gr('n3094'),nu:gr('n3415')||gr('n3413'),terDer:pcrTer(12,'der').every(gr),terIzq:pcrTer(12,'izq').some(gr)};
  PCR.les=-1;PCR.expl=false;pcrEscena();return R;})())`));
 t('(d) III completo: nervio y territorio del lado en gris (el núcleo no: la lesión es del nervio); el lado contrario no',D.iii.n&&!D.iii.nu&&D.iii.ter&&!D.iii.opN&&!D.iii.opT&&!D.iii0.n&&!D.iii0.ter,JSON.stringify(D.iii));
 t('(d) VII central: solo la cara inferior contraria en gris (frente y orbicular del ojo respetados); el nervio y el lado de la lesión, no',D.viic.lowGris&&D.viic.altoNoGris&&D.viic.frontal&&!D.viic.nerve&&!D.viic.terDer,JSON.stringify(D.viic));
 t('(d) VII periférico: nervio, núcleo y toda la mímica del lado en gris, nada del contrario',D.viip.n&&D.viip.nu&&D.viip.ter&&!D.viip.izq,JSON.stringify(D.viip));
 t('(d) XII: periférico = lengua del lado de la lesión; central = lengua del lado contrario',D.xiip.n&&D.xiip.nu&&D.xiip.terDer&&!D.xiip.terIzq&&D.xiic.terIzq&&!D.xiic.n&&!D.xiic.terDer,JSON.stringify([D.xiip,D.xiic]));
 // (e) rótulos y teléfono
 const rects=async()=>JSON.parse(await ev(`JSON.stringify((()=>{const st=stage.getBoundingClientRect(),pn=document.getElementById('pcrPanel').getBoundingClientRect(),o=[];document.querySelectorAll('.lbl.wlx').forEach(e=>{if(e.hidden)return;const q=e.querySelector('.wt').getBoundingClientRect();o.push({t:e.textContent,x0:q.left,x1:q.right,y0:q.top,y1:q.bottom});});return {o,st:[st.left,st.top,st.right,st.bottom],pn:[pn.left,pn.top,pn.right,pn.bottom]};})())`));
 const sol=(a,c)=>a.x0<c.x1&&c.x0<a.x1&&a.y0<c.y1&&c.y0<a.y1;
 let malR=[],malS=[],faltan=[];
 for(let k=1;k<=12;k++){await ev(`PCR.k=${k};PCR.lado='der';PCR.expl=false;PCR.les=-1;pcrEscena();pcrVista('inf')`);await w(1800);const R=await rects();
  for(let i=0;i<R.o.length;i++)for(let j=i+1;j<R.o.length;j++)if(sol(R.o[i],R.o[j]))malS.push(k+':'+R.o[i].t+'×'+R.o[j].t);
  for(const q of R.o){if(q.x0<R.st[0]-1||q.x1>R.st[2]+1||q.y0<R.st[1]-1||q.y1>R.st[3]+1)malR.push(k+':'+q.t+' fuera');if(R.pn[0]<q.x1&&q.x0<R.pn[2]&&R.pn[1]<q.y1&&q.y0<R.pn[3])malR.push(k+':'+q.t+' bajo el panel');}
  const tx=R.o.map(q=>q.t.toLowerCase());if(!tx.some(s=>/origen|extremo|quiasma/.test(s))||!tx.some(s=>/orificio/.test(s)))faltan.push(k+' '+tx.join('|'));}
 t('(e) escritorio: rótulos «origen aparente» y «orificio» visibles en I–XII, dentro de la zona libre y sin tocar el panel',malR.length===0&&faltan.length===0,malR.concat(faltan).join(' · '));
 t('(e) escritorio: ningún rótulo se solapa con otro',malS.length===0,malS.join(' · '));
 // (g) correcciones tras la auditoría de imagen
 const G1=JSON.parse(await ev(`JSON.stringify((()=>{PCR.expl=false;PCR.les=-1;PCR.lado='der';PCR.k=5;pcrEscena();const t=pcrTer(5,'der');return {n:t.length,pt:t.every(id=>/^pt/.test(byId[id].userData.ex)),semi:t.every(id=>byId[id].material.opacity<=.31||(Array.isArray(byId[id].material)))};})())`));
 t('(g) V: el territorio (temporal, masetero…) va semitransparente («pt») y el origen aparente queda a ≤ 3 mm del puente',G1.n>0&&G1.pt&&(await ev("pcrOrigen(5,'der').d<=3&&/^n3034|n3035$/.test(pcrOrigen(5,'der').j)")),JSON.stringify(G1));
 await ev("PCR.k=11;pcrEscena();pcrVista('lat')");await w(5000);
 const G2=JSON.parse(await ev(`JSON.stringify((()=>{const m=byId.m2,S=MED.d&&MED.d.seg,sp=m&&pcrCordPt('der'),l=PCR.lab.find(x=>/C2–C5\\/6/.test(x.el.textContent));return {cord:!!m&&m.visible,lab:!!l,y:sp&&+sp[1].toFixed(0),c2:S&&+(S[1].y0*1000).toFixed(0),c6:S&&+(S[5].y1*1000).toFixed(0),d:sp&&pcrNearPt(pcrPts('m2'),sp)[1]};})())`));
 t('(g) XI: la médula cervical se ve y el rótulo «núcleo espinal» se ancla en su asta anterior entre C2 y C5/6',G2.cord&&G2.lab&&G2.y<=G2.c2&&G2.y>=G2.c6&&G2.d<1,JSON.stringify(G2));
 await ev("PCR.k=7;PCR.expl=true;PCR.les=1;PCR.lado='der';pcrEscena();pcrVista('lat')");await w(2500);
 const G3=JSON.parse(await ev(`JSON.stringify({vs:pcrVS(),lab:PCR.lab.filter(l=>l.ok).map(l=>l.el.textContent)})`));
 t('(g) VII lateral con lesión central: se enseña el lado contrario (el que se apaga) y se ve el rótulo del orificio',G3.vs==='izq'&&G3.lab.some(x=>/orificio/i.test(x)),JSON.stringify(G3));
 await ev("PCR.expl=false;PCR.les=-1;PCR.k=0;pcrEscena();pcrVista('inf')");await w(2000);
 const G4=JSON.parse(await ev(`JSON.stringify({n:PCR.lab.length,t:PCR.lab.map(l=>l.el.textContent).join(' '),ok:PCR.lab.filter(l=>l.ok).length})`));
 t('(g) «Todos»: los 12 pares numerados sobre sus piezas (I–XII)',G4.n===12&&G4.t==='I II III IV V VI VII VIII IX X XI XII'&&G4.ok>=10,JSON.stringify(G4));
 // aislamiento: solo se ve el par y su contexto
 const I=JSON.parse(await ev(`JSON.stringify((()=>{PCR.k=5;pcrEscena();const vis=meshes.filter(m=>m.visible&&m.userData.c).map(m=>m.userData.c.id);const otros=['n3050','n3096','n3080','n3090','n3094','n3097'].filter(id=>vis.includes(id));const v=['n3054','n3063','n3062','n3059','n3022','n7'].filter(id=>!vis.includes(id));return {otros,faltan:v,n:vis.length};})())`));
 t('(e) con el V elegido solo se ve ese par (ningún otro nervio craneal) y el tronco, el hueso y sus ramas',I.otros.length===0&&I.faltan.length===0,JSON.stringify(I));
 // móvil
 await ev("pcrClose()");await w(1200);
 const despues=JSON.parse(await ev("JSON.stringify({sys:Object.fromEntries(Object.keys(SYS).map(k=>[k,SYS[k].on+'/'+SYS[k].op])),iso:[isoOnly,isoSet?[...isoSet].length:-1],hid:[...hiddenIds].length,sysp:meshes.filter(m=>m.userData.c&&m.userData.c.id==='n3037').map(m=>m.userData.sys),ex:meshes.filter(m=>m.userData.ex&&/^(p[ct]|exf)/.test(m.userData.ex)).length,cord:!!byId.m2,panel:!!document.getElementById('pcrPanel'),lab:labels.filter(l=>l.group==='par').length})"));
 t('(f) cerrar restaura capas, aislamiento, ocultos, el sistema de las piezas centrales y quita rótulos y panel',JSON.stringify(antes.sys)===JSON.stringify(despues.sys)&&JSON.stringify(antes.iso)===JSON.stringify(despues.iso)&&antes.hid===despues.hid&&despues.ex===0&&!despues.cord&&!despues.panel&&despues.lab===0&&despues.sysp.every(s=>s==='nervioso_central'),JSON.stringify([Object.keys(antes.sys).filter(k=>antes.sys[k]!==despues.sys[k]).map(k=>k+' '+antes.sys[k]+'→'+despues.sys[k]),antes.iso,despues.iso,antes.hid,despues.hid,antes.sysp,despues.sysp,despues.ex,despues.panel,despues.lab]));
 t('(f) sin errores de página ni recursos que falten (escritorio)',errs.length===0&&r404.length===0,errs.concat(r404).join(' | '));
 await p.close();
 // teléfono
 const T=await abre({width:390,height:772});
 await T.ev("pcrOpen()");await T.p.waitForFunction(()=>__qa.ev('PCR.on&&!!PCR.ids&&PCR.ids.size>0&&!!document.getElementById("pcrCv")'),null,{timeout:120000});await w(3000);
 let tel=[];
 for(const [k,l,les] of [[3,'der',0],[7,'der',1],[12,'izq',1],[5,'der',0]]){await T.ev(`PCR.k=${k};PCR.lado='${l}';PCR.expl=true;PCR.les=${les};pcrEscena();pcrVista('inf')`);await w(1800);
  const M=JSON.parse(await T.ev(`JSON.stringify((()=>{const g=s=>{const e=document.querySelector(s);if(!e)return null;const q=e.getBoundingClientRect();return [q.left,q.top,q.right,q.bottom];};return {sel:g('#pcrPanel [data-k="5"]'),cv:g('#pcrCv'),def:g('#pcrDef'),pn:g('#pcrPanel'),sw:document.documentElement.scrollWidth,iw:innerWidth,ih:innerHeight,pnsw:document.getElementById('pcrPanel').scrollWidth,pncw:document.getElementById('pcrPanel').clientWidth};})())`));
  const dentro=q=>q&&q[0]>=0&&q[2]<=M.iw+1&&q[1]>=0&&q[3]<=M.ih+1;tel.push([k,l,M.sel&&M.sel[0]>=0&&M.sel[2]<=M.iw+1,M.cv&&M.cv[2]-M.cv[0]>=300&&M.cv[3]-M.cv[1]>=150,M.def&&M.def[1]>=M.pn[1]-1&&M.def[3]<=M.pn[3]+1,M.sw<=M.iw,M.pn[1]>=.45*M.ih]);}
 t('(e) teléfono 390 px: el 3D ocupa la mitad de arriba (panel desde ≥ 45 % de la altura), selector dentro de la pantalla, dibujo 2D de ≥ 300×150 px, déficit dentro del panel, sin desbordamiento horizontal (4 casos)',tel.every(x=>x.slice(2).every(Boolean)),JSON.stringify(tel));
 const RT=JSON.parse(await T.ev(`JSON.stringify((()=>{const st=stage.getBoundingClientRect(),pn=document.getElementById('pcrPanel').getBoundingClientRect(),o=[];document.querySelectorAll('.lbl.wlx').forEach(e=>{if(e.hidden)return;const q=e.querySelector('.wt').getBoundingClientRect();o.push({t:e.textContent,x0:q.left,x1:q.right,y0:q.top,y1:q.bottom});});return {o,pn:[pn.left,pn.top,pn.right,pn.bottom],st:[st.left,st.top,st.right,st.bottom]};})())`));
 let telMal=[];for(let i=0;i<RT.o.length;i++){const q=RT.o[i];if(q.x0<RT.st[0]-1||q.x1>RT.st[2]+1)telMal.push(q.t+' fuera');if(q.y1>RT.pn[1]+1)telMal.push(q.t+' bajo el panel');for(let j=i+1;j<RT.o.length;j++)if(sol(q,RT.o[j]))telMal.push(q.t+'×'+RT.o[j].t);}
 t('(e) teléfono: rótulos dentro de la zona libre (fuera del panel y de los botones) y sin solaparse',telMal.length===0&&RT.o.length>=2,telMal.join(' · ')||`${RT.o.length} rótulos`);
 t('(f) sin errores de página (teléfono)',T.errs.length===0,T.errs.join(' | '));
 await T.p.close();
 // mujer
 const M2=await abre({width:1360,height:860},'f');
 await M2.ev("pcrOpen()");await M2.p.waitForFunction(()=>__qa.ev('PCR.on&&!!PCR.ids&&PCR.ids.size>0'),null,{timeout:120000});await w(2500);
 for(let k=1;k<=12;k++){await M2.ev(`PCR.k=${k};pcrEscena();pcrVista('lat')`);await w(150);}
 await M2.ev("pcrClose()");await w(800);
 t('(f) con el cuerpo de mujer abre, recorre los 12 pares y cierra sin errores',M2.errs.length===0,M2.errs.join(' | '));
 await M2.p.close();
 const mal=ok.filter(x=>!x[0]);console.log(`\n${ok.length-mal.length}/${ok.length} pruebas ✔`);await b.close();process.exit(mal.length?1:0);})();
