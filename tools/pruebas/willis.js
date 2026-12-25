// B11.9 · Prueba de aceptación del polígono de Willis y los territorios. Mide en las mallas del atlas y comprueba:
//  (a) el 100 % de los vértices de los giros tiene territorio, el precentral y el poscentral quedan partidos ACA (medial) / ACM (lateral) y el paracentral es solo ACA (PRO p. 378);
//  (b) ocluir la ACM izquierda pinta 0 vértices del lóbulo occipital medial (ACP) ni del hemisferio derecho; el M1 apaga los núcleos (lenticuloestriadas) y el M2 no; la ACP y la basilar apagan lo suyo;
//  (c) el círculo queda cerrado: distancia entre las piezas que se unen ≤ 1 mm y las 10 piezas forman un solo anillo;
//  (d) cada arteria tiene su cita (PRO/SNE) y lo que no está en los libros va «sin confirmar»;
//  (e) ventana 2D: el corte axial a la altura de la cápsula pinta de gris solo el hemisferio ocluido;
//  (f) abrir, barrer y cerrar restaura capas, aislamiento y ocultos; sin errores de página (hombre y mujer).
// Uso (desde la raíz): python -m http.server 8973 &  NODE_PATH=<node_modules con playwright> node tools/pruebas/willis.js http://localhost:8973/index.html [salida.json]
const {chromium}=require('playwright');const {entrar}=require('./comun_inicio.js');const fs=require('fs');
const url=(process.argv[2]||'http://localhost:8973/index.html')+'?qa';
(async()=>{const b=await chromium.launch({args:['--use-angle=d3d11','--ignore-gpu-blocklist','--enable-gpu']});const p=await b.newPage({viewport:{width:1360,height:860}});const errs=[];p.on('pageerror',e=>errs.push(e.message));
 await p.goto(url);await p.waitForFunction(()=>window.__qa&&__qa.ready&&__corpus.meshes.length>500,null,{timeout:180000});await entrar(p);
 const ev=s=>p.evaluate(s=>__qa.ev(s),s);const w=ms=>new Promise(r=>setTimeout(r,ms));
 const antes=JSON.parse(await ev("JSON.stringify({sys:Object.fromEntries(Object.keys(SYS).map(k=>[k,SYS[k].on])),iso:[isoOnly,isoSet?[...isoSet].length:-1],hid:[...hiddenIds].length})"));
 await ev("wilOpen()");await p.waitForFunction(()=>__qa.ev('WIL.on&&WIL.R&&!!WIL.sup'),null,{timeout:120000});await w(2500);
 const ok=[];const t=(nom,c,det)=>{ok.push([c,nom,det]);console.log((c?'✔ ':'✘ ')+nom+(det?'  '+det:''));};
 // (a) cobertura
 const A=JSON.parse(await ev(`JSON.stringify((()=>{const giros=[];for(const id in CAT){const r=CAT[id];if(r[4]==='nervioso_central'&&/^n(29(0[4-9]|[1-5]\\d|6[0-2])|298[7-9]|2990|33(1\\d|[2-5]\\d|6[0-8]|7[0-3]))$/.test(id))giros.push(id);}
   let tot=0,sin=0,sinRegla=[];for(const id of giros){const c=wilCuenta(id);if(!c){sinRegla.push(id);continue;}tot+=c.n;sin+=c.sin;}
   const dv=(id)=>{const m=byId[id],V=wilVerts(m);let sa=0,na=0,sm=0,nm=0;for(let i=0;i<V.wilA.length;i++){const c=V.wilK[i]<128?V.wilA[i]:V.wilB[i];const x=Math.abs(m.geometry.attributes.position.array[i*3]*1000);if(c===1){sa+=x;na++;}else if(c===2){sm+=x;nm++;}}return {na,nm,xa:na?sa/na:0,xm:nm?sm/nm:0};};
   return {giros:giros.length,tot,sin,sinRegla,pre:[dv('n2924'),dv('n3330')],pos:[dv('n2935'),dv('n3341')],par:wilCuenta('n2917').cod};})())`));
 t('(a) las piezas de giros y surcos del catálogo tienen regla de territorio',A.sinRegla.length===0&&A.giros>=120,`${A.giros} piezas, sin regla: ${A.sinRegla.join(' ')}`);
 t('(a) 100 % de los vértices de los giros con territorio',A.sin===0&&A.tot>30000,`${A.tot} vértices, ${A.sin} sin territorio`);
 for(const [n,d,mn] of [['precentral izq',A.pre[0],20],['precentral der',A.pre[1],20],['poscentral izq',A.pos[0],5],['poscentral der',A.pos[1],5]])t(`(a) ${n} partido ACA (medial) / ACM (lateral)`,d.na>mn&&d.nm>50&&d.xa<d.xm,`ACA ${d.na} vértices a ${d.xa.toFixed(1)} mm de la línea media · ACM ${d.nm} a ${d.xm.toFixed(1)} mm`);
 t('(a) paracentral solo ACA',Object.keys(A.par).length===1&&A.par.A>0,JSON.stringify(A.par));
 // (b) oclusión
 const O=JSON.parse(await ev(`JSON.stringify((()=>{const g=ids=>ids.map(id=>{const c=wilCuenta(id);return c?c.gris:-1;}).reduce((a,b)=>a+b,0);const R={};
   const occ=(k,l)=>{wilOcluir(k,l);};
   const OCC=['n2944','n2941','n2943','n2905','n2907'],OCCD=['n3350','n3347','n3349','n3311','n3313'],LAT=['n2924','n2934','n2950','n2958'],DER=Object.keys(WIL.R).filter(id=>CAT[id][5]==='derecho'&&WIL.sup.has(id));
   occ('M2','izq');R.m2={occ:g(OCC),lat:g(LAT),der:g(DER),put:g(['n2971']),ptot:wilCuenta('n2971').n};
   occ('M1','izq');R.m1={occ:g(OCC),occD:g(OCCD),lat:g(LAT),der:g(DER),put:g(['n2971']),ptot:wilCuenta('n2971').n,putD:g(['n2970']),thal:g(['n2995'])};
   occ('ACP','izq');R.acp={occ:g(OCC),lat:g(LAT),pre:g(['n2924']),thal:g(['n2995']),der:g(DER)};
   occ('ICA','der');R.ica={mD:g(['n3330','n3340','n3355']),aD:g(['n3331','n3323']),pD:g(['n3350']),izq:g(['n2924','n2934'])};
   occ('BAS','der');R.bas={pI:g(['n2944']),pD:g(['n3350']),mid:g(['n3025','n3022']),pons:g(['n3035','n3034']),cb:g(['n3290','n3374'])};
   occ('',null);R.limpio=g([...OCC,...OCCD,...LAT]);return R;})())`));
 t('(b) ocluir la ACM izquierda (M1): 0 vértices grises en el occipital medial (ACP)',O.m1.occ===0&&O.m1.occD===0,`occipital medial izq ${O.m1.occ} · der ${O.m1.occD}`);
 t('(b) ACM izquierda: se apaga el córtex lateral izquierdo y nada del hemisferio derecho',O.m1.lat>500&&O.m1.der===0,`lateral izq ${O.m1.lat} · hemisferio derecho ${O.m1.der}`);
 t('(b) M1 (proximal) apaga el putamen izquierdo (lenticuloestriadas) y no el derecho ni el tálamo (ACP)',O.m1.put===O.m1.ptot&&O.m1.putD===0&&O.m1.thal===0,`putamen ${O.m1.put}/${O.m1.ptot}`);
 t('(b) M2 (distal) apaga el córtex lateral y respeta los núcleos',O.m2.lat>500&&O.m2.put===0&&O.m2.occ===0,`córtex ${O.m2.lat} · putamen ${O.m2.put} · occipital ${O.m2.occ}`);
 t('(b) ACP izquierda: apaga occipital medial y tálamo, no el precentral ni el derecho',O.acp.occ>500&&O.acp.thal>0&&O.acp.pre===0&&O.acp.der===0,`occipital ${O.acp.occ} · tálamo ${O.acp.thal} · precentral ${O.acp.pre}`);
 t('(b) carótida interna derecha: ACM y ACA derechas, no la ACP ni el lado izquierdo',O.ica.mD>0&&O.ica.aD>0&&O.ica.pD===0&&O.ica.izq===0,JSON.stringify(O.ica));
 t('(b) basilar: ACP de los dos lados, mesencéfalo, puente y cerebelo superior',O.bas.pI>0&&O.bas.pD>0&&O.bas.mid>0&&O.bas.pons>0&&O.bas.cb>0,JSON.stringify(O.bas));
 t('(b) al quitar la oclusión se borra el gris',O.limpio===0,String(O.limpio));
 // (c) círculo cerrado
 const C=JSON.parse(await ev(`JSON.stringify((()=>{const pts=id=>{const m=byId[id];m.updateMatrixWorld(true);const P=m.geometry.attributes.position.array,e=m.matrixWorld.elements,o=[];for(let i=0;i<P.length;i+=3){const x=P[i],y=P[i+1],z=P[i+2];o.push([(e[0]*x+e[4]*y+e[8]*z+e[12])*1000,(e[1]*x+e[5]*y+e[9]*z+e[13])*1000,(e[2]*x+e[6]*y+e[10]*z+e[14])*1000]);}return o;};
   const d=(a,b)=>{const A=pts(a),B=pts(b);let m=1e9;for(const p of A)for(const q of B){const t=Math.hypot(p[0]-q[0],p[1]-q[1],p[2]-q[2]);if(t<m)m=t;}return +m.toFixed(2);};
   const anillo=[['n2312','n2715'],['n2715','n2314'],['n2314','n2717'],['n2717','n2313'],['n2313','n2316'],['n2316','n2331'],['n2331','n2333'],['n2333','n2329'],['n2329','n2315'],['n2315','n2312']];
   const extra=[['n2312','n2309'],['n2313','n2311'],['n2309','n2282'],['n2311','n2283'],['n2336','n2333'],['n2338','n2333'],['n2337','n2336'],['n2339','n2338'],['n2319','n2333'],['n2320','n2333'],['n2334','n2333'],['n2335','n2333']];
   return {anillo:anillo.map(([a,b])=>[a,b,d(a,b)]),extra:extra.map(([a,b])=>[a,b,d(a,b)])};})())`));
 const mal=[...C.anillo,...C.extra].filter(x=>x[2]>1);
 t('(c) el anillo del polígono se cierra: 10 uniones ≤ 1 mm (carótidas, cerebrales anteriores, comunicantes, cerebrales posteriores, basilar)',C.anillo.every(x=>x[2]<=1),C.anillo.map(x=>x[0]+'–'+x[1]+' '+x[2]).join(' · '));
 t('(c) M1, M2, vertebrales y ramas cerebelosas unidas (≤ 1 mm)',C.extra.every(x=>x[2]<=1),mal.map(x=>x.join(' ')).join(' · ')||`${C.extra.length} uniones`);
 // (d) citas
 const T=JSON.parse(await ev(`JSON.stringify(Object.entries(WIL_TX).map(([k,v])=>({k,cita:v[6],sc:/sin confirmar/.test(v[4]+v[2]),unconf:/unconfirmed/.test(v[5]+v[3])})))`));
 t('(d) cada arteria tiene cita exacta de PRO o SNE',T.every(x=>/(PRO|SNE) /.test(x.cita)),T.map(x=>x.k+': '+x.cita).join(' | '));
 t('(d) lo que no está en los libros va «sin confirmar» en español e inglés (Wallenberg, SCA, basilar)',['PICA','SCA','BAS'].every(k=>{const x=T.find(y=>y.k===k);return x.sc&&x.unconf;}));
 const X=JSON.parse(await ev(`JSON.stringify((()=>{const p=WIL_TX.PCOA,a=WIL_TX.ACOA;wilOcluir('M1','izq');const inf=document.getElementById('wilInfo').textContent,df=document.getElementById('wilDef').textContent;wilOcluir('');
   return {gray:/Gray p\\. 901/.test(p[4]+p[6])&&/Gray p\\. 901/.test(p[5]),sc:/sin confirmar/.test(p[4]),tec:/tools\\/willis|rehízo|rebuilt/.test(p.join(' ')+a.join(' ')),cing:WIL.R.n2962.a,esp:wilCuenta('n2976').cod,col:/garantiza en muchos casos el aporte|guarantees the blood supply/.test(inf),def:/Déficit:|Deficit:/.test(df),
    var:/40 %/.test(document.querySelector('.wvar').textContent)&&/apartado b|item b/.test(document.querySelector('.wvar').textContent)};})())`));
 t('(d) comunicante posterior: el III par cita a Gray p. 901 y ya no va «sin confirmar»; las fichas no llevan notas técnicas de Blender',X.gray&&!X.sc&&!X.tec,JSON.stringify([X.gray,X.sc,X.tec]));
 t('(d) giro del cíngulo posteroventral (n2962) es de la cerebral anterior y el esplenio mezcla anterior y posterior',X.cing==='A'&&X.esp.A>0&&X.esp.P>0,`n2962 ${X.cing} · esplenio ${JSON.stringify(X.esp)}`);
 t('(d) la oclusión dice que el polígono compensa en muchos casos y el déficit va aparte, arriba; variantes con su frecuencia',X.col&&X.def&&X.var,JSON.stringify(X));
 // vista basal y detalle: aislado y rótulos dentro de la zona libre
 const V=JSON.parse(await ev(`JSON.stringify((()=>{WIL.ter=false;WIL.occ=null;wilVista('bas');return {m2:byId.n2290.visible,m1:byId.n2309.visible,lent:byId.n2278.visible,vert:byId.n2336.visible,cor:byId.n2924.visible};})())`));
 t('(vista basal) el polígono sin las ramas distales de la cerebral media (M1 y M2 proximal sí)',V.m2===false&&V.lent===false&&V.m1===true&&V.cor===true,JSON.stringify(V));
 await w(900);
 const Lb=JSON.parse(await ev(`JSON.stringify((()=>{const st=stage.getBoundingClientRect(),pn=document.getElementById('wilPanel').getBoundingClientRect(),B=[...document.querySelectorAll('.lbl.wlx:not([hidden]) .wt')].map(e=>{const q=e.getBoundingClientRect();return [e.textContent,q.left,q.top,q.right,q.bottom];});let sol=0,fuera=0;const nom2=[];for(let i=0;i<B.length;i++){if(B[i][1]<st.left||B[i][3]>pn.left||B[i][2]<st.top||B[i][4]>st.bottom)fuera++;for(let j=i+1;j<B.length;j++)if(B[i][1]<B[j][3]&&B[i][3]>B[j][1]&&B[i][2]<B[j][4]&&B[i][4]>B[j][2]){sol++;nom2.push(B[i][0]+'/'+B[j][0]);}}return {n:B.length,sol,fuera,solap:nom2};})())`));
 t('(vista basal) los rótulos con línea guía están dentro de la zona libre (ni bajo el panel ni fuera) y no se solapan entre sí',Lb.n>=8&&Lb.fuera===0&&Lb.sol===0,JSON.stringify(Lb));
 const Dt=JSON.parse(await ev(`JSON.stringify((()=>{wilVista('det');return {cor:byId.n2924.visible,vert:byId.n2336.visible,bas:byId.n2333.visible,acoa:byId.n2314.visible,min:WIL.min};})())`));
 t('(detalle) solo el polígono: sin encéfalo ni vertebrales, con la basilar, la comunicante anterior y el panel plegado',Dt.cor===false&&Dt.vert===false&&Dt.bas===true&&Dt.acoa===true&&Dt.min===true,JSON.stringify(Dt));
 await ev("wilVista('bas')");
 // (e) ventana 2D
 const G=JSON.parse(await ev(`JSON.stringify((()=>{wilCorte('tra');wilOcluir('M1','izq');wilDraw();const cv=WIL.cv,g=cv.getContext('2d'),W=cv.width,H=cv.height,D=g.getImageData(0,0,W,H).data;let gi=0,gd=0,col=0;
   for(let y=0;y<H;y++)for(let x=0;x<W;x++){const o=(y*W+x)*4;const r=D[o],gg=D[o+1],b=D[o+2];if(Math.abs(r-107)<3&&Math.abs(gg-114)<3&&Math.abs(b-128)<3){if(x>W/2)gi++;else gd++;}if(r>180&&gg<120&&b>120)col++;}
   const lim=WIL.cutv;WIL.cutv=-.01;wilCorte('sag');WIL.cut='';wilOcluir('');return {gi,gd,col,y:lim,loc:!!sectLocalOn()};})())`));
 t('(e) ventana 2D axial: el gris del hemisferio izquierdo ocluido y nada en el derecho',G.gi>2000&&G.gd<30,`gris izquierdo ${G.gi} px · derecho ${G.gd} px · rosa ${G.col} px`);
 t('(e) el corte 3D (sectLocal) está activo mientras hay un corte',G.loc===true);
 // (f) cierre
 await ev("wilCorte('fro');wilOcluir('ACP','der');wilFlujo(true)");await w(1200);
 await ev("wilClose()");await w(800);
 const despues=JSON.parse(await ev("JSON.stringify({sys:Object.fromEntries(Object.keys(SYS).map(k=>[k,SYS[k].on])),iso:[isoOnly,isoSet?[...isoSet].length:-1],hid:[...hiddenIds].length,loc:sectLocalOn(),gris:wilCuenta('n2944')&&wilCuenta('n2944').gris,paneles:!!document.getElementById('wilPanel'),med:byId.n2944.userData.medp,flujo:WIL.fl})"));
 t('(f) cerrar restaura capas, aislamiento y ocultos y quita corte, panel y pulso',JSON.stringify(antes.sys)===JSON.stringify(despues.sys)&&JSON.stringify(antes.iso)===JSON.stringify(despues.iso)&&antes.hid===despues.hid&&!despues.loc&&!despues.paneles&&!despues.med&&despues.flujo===0,JSON.stringify(despues));
 // mujer
 await ev("setBody('f')");await w(5000);await ev("wilOpen()");await p.waitForFunction(()=>__qa.ev('WIL.on&&WIL.R&&!!WIL.sup'),null,{timeout:120000});await w(2500);
 const F=JSON.parse(await ev("JSON.stringify({n:WIL.sup.size,a:WIL.arts.size,cerrada:!!byId.n2314})"));await ev("wilCorte('tra');wilOcluir('M1','der');wilDraw();wilClose()");await w(500);
 t('(f) mujer: abre, corta, ocluye y cierra sin errores',F.n>100&&F.a>40&&F.cerrada,JSON.stringify(F));
 t('sin errores de página',errs.length===0,errs.join(' | '));
 if(process.argv[3])fs.writeFileSync(process.argv[3],JSON.stringify({fecha:new Date().toISOString(),resultados:ok},null,1));
 await b.close();process.exit(ok.every(x=>x[0])?0:1);})().catch(e=>{console.error(e);process.exit(1)});
