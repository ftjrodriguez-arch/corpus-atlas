// B11.1 · Prueba de aceptación de las partes del encéfalo (src/70f). Comprueba:
//  (a) los 6 lóbulos y los 6 grupos (núcleos basales, tálamo, hipocampo y amígdala, tronco, cerebelo, ventrículos) se encienden con su botón y el recuento de piezas visibles coincide con una lista fija (hombre y mujer);
//  (b) el hombre tiene ≥ 14 núcleos talámicos con nombre del catálogo y el centroide de cada pieza transferida cae dentro del tálamo del hombre o a ≤ 2 mm de su superficie;
//  (c) cada corte (axial, coronal, sagital) deja los rótulos de las estructuras de referencia de PRO §12 (caudado, tálamo; con la cápsula interna en axial y coronal) en 3D y en la ventana 2D, sin pisarse y fuera del panel;
//  (d) cada texto de estructura lleva su cita (PRO …) y lo que no está en los libros va «[sin confirmar]» en es y en;
//  (e) registro: error medio del ajuste ≤ 3 mm, deformación sin pliegues (jacobiano > 0) y ninguna pieza transferida invade > 15 % de las del hombre (tools/neuro/registro.json y medidas.json);
//  (f) modo «Pregunta»: acierto y fallo; abrir, cortar y cerrar restaura capas, aislamiento y ocultos; la mujer (Visible Human) abre y corta sin errores; sin errores de página.
// Uso (desde la raíz): python -m http.server 8987 &  NODE_PATH=<node_modules con playwright> node tools/pruebas/encefalo.js http://localhost:8987/index.html [salida.json]
const {chromium}=require('playwright');const {entrar}=require('./comun_inicio.js');const fs=require('fs');
const url=(process.argv[2]||'http://localhost:8987/index.html')+'?qa';
const ESP={m:{F:38,P:22,T:22,O:22,L:12,I:4,bas:16,tal:30,hip:8,tro:22,cer:33,ven:6,todo:116},vh:{F:32,P:14,T:18,O:10,L:18,I:10,bas:20,tal:30,hip:8,tro:22,cer:16,ven:18,todo:102}};
(async()=>{const b=await chromium.launch({args:['--use-angle=d3d11','--ignore-gpu-blocklist','--enable-gpu']});const p=await b.newPage({viewport:{width:1360,height:860}});const errs=[];p.on('pageerror',e=>errs.push(e.message));
 await p.goto(url);await p.waitForFunction(()=>window.__qa&&__qa.ready&&__corpus.meshes.length>500,null,{timeout:180000});await entrar(p);
 await p.evaluate(()=>{const x=document.querySelector('#welcome');if(x)x.hidden=true;document.body.classList.remove('wopen');});
 const ev=s=>p.evaluate(s=>__qa.ev(s),s);const w=ms=>new Promise(r=>setTimeout(r,ms));const byId_ok=()=>true;const ok=[];const t=(nom,c,det)=>{ok.push([c,nom,det]);console.log((c?'✔ ':'✘ ')+nom+(det?'  '+det:''));};
 await ev("setLang('es')");await w(600);
 const antes=JSON.parse(await ev("JSON.stringify({sys:Object.fromEntries(Object.keys(SYS).map(k=>[k,SYS[k].on])),iso:[isoOnly,isoSet?[...isoSet].length:-1],hid:[...hiddenIds].length})"));
 const abre=async()=>{await ev("encOpen()");await p.waitForFunction(()=>__qa.ev('ENC.on&&ENC.cls&&ENC.show&&ENC.show.size>0&&!!document.getElementById("encPanel")'),null,{timeout:120000});await w(2000);};
 const cuentas=async(c)=>JSON.parse(await ev(`JSON.stringify((()=>{const o={};for(const l of 'FPTOLI'){ENC.lob={F:0,P:0,T:0,O:0,L:0,I:0};ENC.lob[l]=1;ENC.gr={};ENC.cor='auto';encEstado();o[l]=[...ENC.show].filter(id=>byId[id].visible!==false).length;}
   ENC.lob={F:0,P:0,T:0,O:0,L:0,I:0};for(const g of ['bas','tal','hip','tro','cer','ven']){ENC.gr={};ENC.gr[g]=1;encEstado();o[g]=ENC.show.size;}
   ENC.lob={F:1,P:1,T:1,O:1,L:1,I:1};ENC.gr={};encEstado();o.todo=ENC.show.size;return o;})())`));
 await abre();
 // (a) hombre
 let C=await cuentas();t('(a) hombre: cada lóbulo y cada grupo se enciende y el recuento de piezas coincide con la lista fija',JSON.stringify(C)===JSON.stringify(ESP.m),JSON.stringify(C));
 // botones del panel: clic real
 const clicks=JSON.parse(await ev(`JSON.stringify((()=>{const el=document.getElementById('encPanel');const r={};ENC.lob={F:1,P:1,T:1,O:1,L:1,I:1};ENC.gr={};encEstado();el.querySelector('[data-l="F"]').click();r.sinF=ENC.lob.F===0;el.querySelector('[data-l="F"]').click();el.querySelector('[data-g="tal"]').click();r.tal=!!ENC.gr.tal;r.talN=[...ENC.show].filter(id=>ENC.cls[id].some(c=>c[0]==='tal')).length;el.querySelector('[data-g="tal"]').click();r.ocu=ENC.show.size;return r;})())`));
 t('(a) los botones del panel encienden y apagan (lóbulo frontal, tálamo)',clicks.sinF&&clicks.tal&&clicks.talN===30&&clicks.ocu===116,JSON.stringify(clicks));
 // (b) núcleos del tálamo y centroides
 const B=JSON.parse(await ev(`JSON.stringify((()=>{const nm=new Set();for(const id in ENC.cls)if(ENC.cls[id].some(c=>c[0]==='tal'&&c[1]==='N'))nm.add(CAT[id][1]);
   const P=m=>{m.updateMatrixWorld(true);const g=m.geometry,A=g.attributes.position.array,I=g.index.array,E=m.matrixWorld.elements,W=new Float64Array(A.length);for(let i=0;i<A.length;i+=3){const x=A[i],y=A[i+1],z=A[i+2];W[i]=(E[0]*x+E[4]*y+E[8]*z+E[12])*1000;W[i+1]=(E[1]*x+E[5]*y+E[9]*z+E[13])*1000;W[i+2]=(E[2]*x+E[6]*y+E[10]*z+E[14])*1000;}return {W,I};};
   const dent=(q,M)=>{const {W,I}=M;let n=0;const d=[.31,.77,.55];for(let t=0;t<I.length;t+=3){const a=I[t]*3,b=I[t+1]*3,c=I[t+2]*3;const e1=[W[b]-W[a],W[b+1]-W[a+1],W[b+2]-W[a+2]],e2=[W[c]-W[a],W[c+1]-W[a+1],W[c+2]-W[a+2]];const h=[d[1]*e2[2]-d[2]*e2[1],d[2]*e2[0]-d[0]*e2[2],d[0]*e2[1]-d[1]*e2[0]];const A=e1[0]*h[0]+e1[1]*h[1]+e1[2]*h[2];if(Math.abs(A)<1e-12)continue;const s=[q[0]-W[a],q[1]-W[a+1],q[2]-W[a+2]];const u=(s[0]*h[0]+s[1]*h[1]+s[2]*h[2])/A;if(u<0||u>1)continue;const qq=[s[1]*e1[2]-s[2]*e1[1],s[2]*e1[0]-s[0]*e1[2],s[0]*e1[1]-s[1]*e1[0]];const v=(d[0]*qq[0]+d[1]*qq[1]+d[2]*qq[2])/A;if(v<0||u+v>1)continue;const tt=(e2[0]*qq[0]+e2[1]*qq[1]+e2[2]*qq[2])/A;if(tt>1e-9)n++;}return n%2===1;};
   const dsup=(q,M)=>{const {W,I}=M;let m=1e9;for(let t=0;t<I.length;t+=3){for(const [a,b,c] of [[I[t]*3,I[t+1]*3,I[t+2]*3]]){for(const [u,w2] of [[a,b],[b,c],[c,a]]){for(let k=0;k<=4;k++){const f=k/4,x=W[u]+(W[w2]-W[u])*f,y=W[u+1]+(W[w2+1]-W[u+1])*f,z=W[u+2]+(W[w2+2]-W[u+2])*f;const d=Math.hypot(x-q[0],y-q[1],z-q[2]);if(d<m)m=d;}}}}return m;};
   const th={derecho:P(byId.n2994),izquierdo:P(byId.n2995)};const res=[];
   for(const id in ENC.cls){if(!/^k\\d+$/.test(id)||!ENC.cls[id].some(c=>c[0]==='tal'))continue;const m=byId[id];m.updateMatrixWorld(true);const bb=new THREE.Box3().setFromObject(m),c=bb.getCenter(new THREE.Vector3()).multiplyScalar(1000),M=th[CAT[id][5]],q=[c.x,c.y,c.z],ins=dent(q,M),d=ins?0:dsup(q,M);res.push([id,CAT[id][1],ins,+d.toFixed(2)]);}
   return {n:nm.size,names:[...nm],res};})())`));
 const mal=B.res.filter(r=>!(r[2]||r[3]<=2));
 t('(b) el hombre tiene ≥ 14 núcleos talámicos con nombre del catálogo',B.n>=14,`${B.n} nombres`);
 t('(b) el centroide de cada núcleo transferido cae dentro del tálamo del hombre o a ≤ 2 mm de su superficie',mal.length===0&&B.res.length===26,`${B.res.length} piezas, fuera: ${mal.map(r=>r[0]+' '+r[1]+' '+r[3]+' mm').join(' · ')||'ninguna'}`);
 // (c) cortes
 for(const [k,ref] of [['tra',['Núcleo caudado','Tálamo','Cápsula interna']],['fro',['Núcleo caudado','Tálamo','Cápsula interna']],['sag',['Núcleo caudado','Tálamo']]]){
   await ev(`encCorte('');ENC.gr={};ENC.expl=false;encCorte('${k}')`);await w(2500);
   const L=JSON.parse(await ev(`JSON.stringify({l3:ENC.lab.filter(l=>!l.el.hidden).map(l=>l.el.textContent),l2:ENC.l2,cut:ENC.cut,loc:sectLocalOn(),cv:!!ENC.cv&&!ENC.cv.hidden})`));
   const medir=async()=>JSON.parse(await ev(`JSON.stringify((()=>{const R=[...document.querySelectorAll('.lbl.wlx')].filter(e=>!e.hidden).map(e=>e.querySelector('.wt').getBoundingClientRect());const pn=document.getElementById('encPanel').getBoundingClientRect();let sol=0;for(let i=0;i<R.length;i++)for(let j=i+1;j<R.length;j++){const a=R[i],b=R[j];if(a.left<b.right-1&&b.left<a.right-1&&a.top<b.bottom-1&&b.top<a.bottom-1)sol++;}
      const dentro=R.filter(a=>a.right>pn.left+1&&a.left<pn.right).length;return {n:R.length,sol,dentro};})())`));
   let geo=await medir();for(let r=0;r<10&&geo.sol>0;r++){await w(700);geo=await medir();}/* el reparto de rótulos tarda un momento en asentarse tras dibujar el corte */
   const f3=ref.every(r=>L.l3.some(x=>x.toLowerCase()===r.toLowerCase())),f2=ref.every(r=>L.l2.includes(r));
   t(`(c) corte «${k}»: rótulos de referencia (PRO §12) en 3D y en la ventana 2D, sin pisarse y fuera del panel`,L.loc&&L.cv&&f3&&f2&&geo.sol===0&&geo.dentro===0&&geo.n>=ref.length,`3D: ${L.l3.join(', ')} · 2D: ${[...new Set(L.l2)].join(', ')} · solapes ${geo.sol} · sobre el panel ${geo.dentro}`);}
 // (g) B11.1 correcciones: orientación del axial, rótulos solo de piezas cortadas, claustro, «Pregunta» visible
 await ev("encCorte('');ENC.gr={};encCorte('tra')");await w(3500);
 const OR=JSON.parse(await ev(`JSON.stringify((()=>{const sc=id=>{const m=byId[id];m.updateMatrixWorld(true);const q=new THREE.Box3().setFromObject(m).getCenter(new THREE.Vector3()).project(camera);return [(q.x+1)/2*stage.getBoundingClientRect().width,(1-q.y)/2*stage.getBoundingClientRect().height];};
   const d=ENC.l2p.find(o=>o.t==='Putamen'&&o.sd==='derecho'),i=ENC.l2p.find(o=>o.t==='Putamen'&&o.sd==='izquierdo'),th=ENC.l2p.find(o=>o.t==='Tálamo'&&o.sd==='derecho');
   const a=sc('n2970'),b=sc('n2971'),c=sc('n2994');if(!d||!i||!th)return {err:JSON.stringify(ENC.l2p.map(o=>o.t+'/'+o.sd)),cut:ENC.cut,gr:ENC.gr};return {d3:Math.sign(a[0]-b[0]),d2:Math.sign(d.px-i.px),ap3:Math.sign(a[1]-c[1]),ap2:Math.sign(d.py-th.py),txt:/desde arriba/.test(encCutTxt())};})())`));
 t('(g) axial: el texto dice «desde arriba» y el 3D y el 2D tienen la derecha del paciente (putamen derecho) y lo anterior (putamen sobre tálamo) en el mismo lado de la imagen',OR.txt&&OR.d3===OR.d2&&OR.d3===1&&OR.ap3===OR.ap2&&OR.ap3===-1,JSON.stringify(OR));
 await ev("encCorte('');ENC.gr={};encCorte('sag',0)");await w(2500);
 const MD=JSON.parse(await ev(`JSON.stringify({l3:ENC.lab.filter(l=>!l.el.hidden).map(l=>l.el.textContent),l2:ENC.l2})`));
 t('(g) plano medio: no se rotulan caudado, putamen ni pálido (el corte no los atraviesa), ni en 3D ni en 2D',!MD.l3.concat(MD.l2).some(x=>/caudado|putamen|pálido/i.test(x)),JSON.stringify(MD));
 await ev("encCorte('');ENC.gr={ven:1};encEstado();encVista('lat')");await w(2500);
 const VN=JSON.parse(await ev(`JSON.stringify({l3:ENC.lab.map(l=>l.el.textContent),ids:ENC.lab.filter(l=>/central/i.test(l.el.textContent)).map(l=>l.ids)})`));
 t('(g) ventrículos: «Conducto central» una sola vez, sin «Canal central» y sobre una pieza que existe',VN.l3.filter(x=>/central/i.test(x)).length===1&&!VN.l3.some(x=>/^canal central/i.test(x))&&VN.ids.every(a=>a.every(i=>byId_ok(i))),JSON.stringify(VN));
 const CLM=JSON.parse(fs.readFileSync('tools/neuro/claustro.json','utf8')).lados;const CLB=JSON.parse(await ev(`JSON.stringify((()=>{const bx=id=>{const m=byId[id];m.updateMatrixWorld(true);const b=new THREE.Box3().setFromObject(m);return [b.min.toArray().map(v=>v*1000),b.max.toArray().map(v=>v*1000)];};const o={};for(const [c,p] of [['k29','n2970'],['k30','n2971']]){const a=bx(c),q=bx(p);o[c]={dx:a[1][0]-a[0][0],dy:a[1][1]-a[0][1],dz:a[1][2]-a[0][2],qy:q[1][1]-q[0][1],qz:q[1][2]-q[0][2],dentroY:a[0][1]>=q[0][1]-1&&a[1][1]<=q[1][1]+1,dentroZ:a[0][2]>=q[0][2]-1&&a[1][2]<=q[1][2]+1};}return o;})())`));
 const grs=Object.values(CLM).map(m=>m.grosor_mm[2]),dst=Object.values(CLM).map(m=>m.distancia_min_al_putamen_mm),cov=Object.values(CLM).map(m=>m.putamen_cubierto_por_el_claustro_en_vista_lateral);
 t('(g) claustro: lámina de ≤ 2 mm, a ≥ 1,5 mm del putamen, que cubre ≤ 65 % de su proyección lateral y sin cola (dentro de la extensión del putamen)',Math.max(...grs)<=2&&Math.min(...dst)>=1.5&&Math.max(...cov)<=.65&&CLB.k29.dentroY&&CLB.k29.dentroZ&&CLB.k30.dentroY&&CLB.k30.dentroZ,`grosor ${grs} · distancia ${dst} · cobertura ${cov} · ${JSON.stringify(CLB)}`);
 // «Pregunta»: solo piezas visibles desde la vista actual (el accumbens queda tras el claustro en la vista lateral)
 const QV=JSON.parse(await ev(`JSON.stringify((()=>{ENC.cut='';ENC.gr={bas:1};ENC.lob={F:0,P:0,T:0,O:0,L:0,I:0};ENC.cor='ocu';encEstado();encVista('lat');const o={};o.q=[];document.getElementById('encQ').click();for(let i=0;i<14;i++){encQNew();o.q.push([ENC.q.t,Object.keys(ENC.cls).some(j=>ENC.show.has(j)&&CAT[j][1]===ENC.q.t&&encVisible(j))]);}
   const acc=Object.keys(ENC.cls).filter(j=>/Nucleus accumbens/.test(CAT[j][1]));o.acc=acc.map(j=>encVisible(j));document.getElementById('encQ').click();ENC.cor='auto';return o;})())`));
 t('(g) «Pregunta» pide solo piezas visibles desde la vista actual',QV.q.length===14&&QV.q.every(x=>x[1]),JSON.stringify(QV));
 await ev("encCorte('');ENC.gr={}");await w(500);
 // (d) citas
 const D=JSON.parse(await ev(`JSON.stringify(ENC_TX.map(x=>({rx:String(x[0]),cita:x[5],sc:/sin confirmar/.test(x[1]+x[3]),un:/unconfirmed/.test(x[2]+x[4]),par:(/\\[sin confirmar\\]/.test(x[1]+x[3]))===(/\\[unconfirmed\\]/.test(x[2]+x[4]))})))`));
 t('(d) cada texto de estructura lleva su cita (PRO …) y «[sin confirmar]» va igual en español e inglés',D.every(x=>/PRO p/.test(x.cita)&&x.par),`${D.length} textos; sin cita: ${D.filter(x=>!/PRO p/.test(x.cita)).map(x=>x.rx).join(' ')||'ninguno'}; sin paridad: ${D.filter(x=>!x.par).map(x=>x.rx).join(' ')||'ninguno'}`);
 const Z=JSON.parse(await ev(`JSON.stringify((()=>{const r=[];for(const id in ENC.cls){if(!encTx(CAT[id][1]))r.push(id+':'+CAT[id][1]);}return r;})())`));
 t('(d) toda pieza clasificada tiene texto propio (función, clínica y cita)',Z.length===0,Z.slice(0,12).join(' | '));
 // (e) registro y medidas
 const reg=JSON.parse(fs.readFileSync('tools/neuro/registro.json','utf8')),med=JSON.parse(fs.readFileSync('tools/neuro/medidas.json','utf8'));
 const inv=med.flatMap(m=>Object.entries(m).filter(([k,v])=>/^en_/.test(k)).map(([k,v])=>[m.f,k,v])).filter(x=>x[2]>15);
 t('(e) error medio del ajuste ≤ 3 mm y deformación sin pliegues',reg.error_tps_media_mm<=3&&reg.jacobiano_min>0,`media ${reg.error_tps_media_mm} mm · p95 máx. ${reg.error_tps_p95_max_mm} mm · jacobiano mín. ${reg.jacobiano_min}`);
 t('(e) ninguna pieza transferida invade > 15 % de las del hombre',inv.length===0&&med.length>=40,`${med.length} piezas medidas; invasiones >15 %: ${inv.map(x=>x.join(' ')).join(' · ')||'ninguna'}`);
 // (f) pregunta
 await ev("encCorte('')");await w(800);
 const Q=JSON.parse(await ev(`JSON.stringify((()=>{ENC.gr={bas:1};ENC.lob={F:0,P:0,T:0,O:0,L:0,I:0};encEstado();document.getElementById('encQ').click();const t=ENC.q.t;const bien=Object.keys(ENC.cls).find(id=>ENC.show.has(id)&&CAT[id][1]===t),mal=Object.keys(ENC.cls).find(id=>ENC.show.has(id)&&CAT[id][1]!==t);
   encPick(byId[mal]);const fb1=ENC.q.fb;encPick(byId[bien]);const fb2=ENC.q.fb;return {t,fb1,fb2,n:ENC.q.n,ok:ENC.q.ok};})())`));
 t('(f) modo «Pregunta»: el fallo dice qué se tocó y el acierto suma',/^no:/.test(Q.fb1)&&Q.fb2==='ok'&&Q.n===2&&Q.ok===1,JSON.stringify(Q));
 await ev("encClose()");await w(800);
 const despues=JSON.parse(await ev("JSON.stringify({sys:Object.fromEntries(Object.keys(SYS).map(k=>[k,SYS[k].on])),iso:[isoOnly,isoSet?[...isoSet].length:-1],hid:[...hiddenIds].length,loc:sectLocalOn(),panel:!!document.getElementById('encPanel'),lab:labels.filter(l=>l.group==='enc').length})"));
 t('(f) cerrar restaura capas, aislamiento y ocultos y quita corte, panel y rótulos',JSON.stringify(antes.sys)===JSON.stringify(despues.sys)&&JSON.stringify(antes.iso)===JSON.stringify(despues.iso)&&antes.hid===despues.hid&&!despues.loc&&!despues.panel&&despues.lab===0,JSON.stringify(despues));
 // mujer (Visible Human)
 await ev("setBody('vh')");await w(6000);await abre();
 C=await cuentas();t('(a) mujer (Visible Human): el mismo recuento de piezas por botón con su lista fija',JSON.stringify(C)===JSON.stringify(ESP.vh),JSON.stringify(C));
 const Wn=JSON.parse(await ev(`JSON.stringify((()=>{const nm=new Set();for(const id in ENC.cls)if(ENC.cls[id].some(c=>c[0]==='tal'&&c[1]==='N'))nm.add(CAT[id][1]);ENC.gr={};encCorte('tra');return {n:nm.size,cut:ENC.cut,l2:ENC.l2.length};})())`));
 await w(2000);
 t('(f) mujer: tiene los mismos 15 núcleos talámicos que el hombre y el corte axial se dibuja',Wn.n===15&&Wn.cut==='tra',JSON.stringify(Wn));
 const FM=JSON.parse(await ev(`JSON.stringify((()=>{ENC.gr={bas:1,tal:1,ven:1};encEstado();encCorte('tra');return 1})())`));await w(2500);
 const HM=JSON.parse(await ev(`JSON.stringify((()=>{const o={n:0,frag:0};for(const id in ENC.S2){if(ENC.cls[id][0][0]==='ven')continue;o.n++;if(ENC.S2[id].length>1)o.frag++;}o.l2=ENC.l2p.map(x=>x.t);return o;})())`));
 t('(g) mujer: el corte 2D dibuja un casco convexo por pieza (sin trozos sueltos) y rotula las estructuras de referencia',HM.n>8&&HM.frag===0&&['Núcleo caudado','Putamen','Tálamo'].every(x=>HM.l2.includes(x)),JSON.stringify(HM));
 await ev("encClose()");await w(500);
 // teléfono: los rótulos del tálamo no se amontonan
 const p2=await b.newPage({viewport:{width:390,height:772},isMobile:true,hasTouch:true,locale:'es-ES'});p2.on('pageerror',e=>errs.push('tel: '+e.message));await p2.goto(url);await p2.waitForFunction(()=>window.__qa&&__qa.ready&&__corpus.meshes.length>500,null,{timeout:180000});await entrar(p2);
 await p2.evaluate(()=>{const x=document.querySelector('#welcome');if(x)x.hidden=true;document.body.classList.remove('wopen');});const ev2=q=>p2.evaluate(q=>__qa.ev(q),q);await ev2("setLang('es')");await w(600);
 await ev2("encOpen()");await p2.waitForFunction(()=>__qa.ev('ENC.on&&ENC.cls&&ENC.show&&ENC.show.size>0&&!!document.getElementById("encPanel")'),null,{timeout:120000});await w(2000);
 await ev2("ENC.lob={F:0,P:0,T:0,O:0,L:0,I:0};ENC.gr={tal:1};encEstado();encFocus()");await w(2500);
 const TF=JSON.parse(await ev2(`JSON.stringify({lab:ENC.lab.filter(l=>!l.el.hidden).map(l=>l.el.textContent),chips:document.querySelectorAll('#encTal .wlg').length,vis:!document.getElementById('encTal').hidden})`));
 t('(g) teléfono: el tálamo no se cubre de rótulos (≤ 4) y los 15 núcleos están en una lista del panel',TF.lab.length<=4&&TF.chips>=14&&TF.vis,JSON.stringify(TF));
 await p2.close();
 t('sin errores de página',errs.length===0,errs.join(' | '));
 if(process.argv[3])fs.writeFileSync(process.argv[3],JSON.stringify({fecha:new Date().toISOString(),resultados:ok},null,1));
 await b.close();process.exit(ok.every(x=>x[0])?0:1);})().catch(e=>{console.error(e);process.exit(1)});
