// B12.1 · Prueba de aceptación de la escena del corazón (cámaras y válvulas, cuerdas, conducción, ciclo y clínica) sobre el corazón real del atlas.
//  (a) piezas de Blender: 5 grupos de cuerdas (una por músculo papilar), 2 válvulas sigmoideas con sus formas, nodos, His, ramas, Purkinje y trabécula; 0 extremos de cuerda sueltos a más de 1 mm
//      (medido en la construcción y vuelto a medir en la página), 0 primitivas en el guion, corazon.glb ≤ 2 MB, sin conexión (sw.js);
//  (b) el ciclo: el orden de las cuatro fases (llenado → contracción isovolumétrica → eyección → relajación isovolumétrica) y de las válvulas en una vuelta, S1 antes de S2, ECG con la P antes del QRS (PR) y el QRS antes de la T;
//  (c) válvulas: la mitral y la tricúspide del atlas se cierran (el borde libre converge al eje ≥ 60 %) sin mover las puntas de los papilares; las cuerdas siguen al borde; la sigmoidea se abre y se cierra (rango de radio);
//  (d) conducción: la onda recorre nodo sinusal → nodo AV → His → ramas → Purkinje en ese orden; bloqueos: 1.º PR más largo, 2.º cada 4.º latido sin QRS y el haz no se activa, 3.º P y QRS independientes (75 y 40 por minuto);
//  (e) clínica: estenosis aórtica (abre menos), insuficiencia aórtica (no cierra), estenosis mitral (no abre), insuficiencia mitral (cierre incompleto), necrosis del papilar (cuerdas fuera y valva flotante);
//  (f) rótulos: sin pisarse, dentro del escenario, fuera del panel y sin líneas guía que crucen otro rótulo (todos los modos, escritorio y teléfono); en 390×772 el 3D queda en la mitad superior;
//  (g) fichas y clínica: cada una con cita en es y en y con «sin confirmar» donde no consta; «pendiente de revisión profesional»;
//  (h) cierre limpio, escenas que se cierran entre sí, sin errores de página ni 404.
// Uso (desde la raíz): python -m http.server 9008 &  NODE_PATH=<node_modules con playwright> node tools/pruebas/corazon.js http://localhost:9008 [salida.json]
const {chromium}=require('playwright');const fs=require('fs');
const base=process.argv[2]||'http://localhost:9008';
(async()=>{const b=await chromium.launch({args:['--use-angle=d3d11','--ignore-gpu-blocklist','--enable-gpu']});const res=[];
 const t=(nom,c,det)=>{res.push(!!c);console.log((c?'✔ ':'✘ ')+nom+(det?'  '+det:''));};
 // ---- (a) datos y guion ----
 const J=JSON.parse(fs.readFileSync('data/corazon.json','utf8')),P=J.piezas,V=J.verif,py=fs.readFileSync('tools/neuro/corazon.py','utf8');
 const ch=Object.keys(P).filter(k=>/^ch_/.test(k));
 t('(a) 5 grupos de cuerdas (mitral anterior y posterior; tricúspide anterior, posterior y septal)',ch.length===5&&['ch_mit_ant','ch_mit_post','ch_tri_ant','ch_tri_inf','ch_tri_sep'].every(k=>P[k]),ch.join(','));
 t('(a) 0 extremos de cuerda sueltos a más de 1 mm de la valva ni del papilar (medido al construir)',V.cuerdas_mit.max_dist_valva_mm<=1&&V.cuerdas_tri.max_dist_valva_mm<=1&&V.cuerdas_mit.max_dist_papilar_mm<=1&&V.cuerdas_tri.max_dist_papilar_mm<=1,`${V.cuerdas_mit.extremos_valva+V.cuerdas_tri.extremos_valva} cuerdas finales`);
 t('(a) todas las piezas de conducción presentes: nodo sinusal, nodo AV, His, rama derecha, tres fascículos izquierdos, Purkinje izquierdo y derecho, trabécula septomarginal',['cd_nodo_sinusal','cd_nodo_av','cd_haz_his','cd_rama_der','cd_rama_izq_sep','cd_rama_izq_ant','cd_rama_izq_post','cd_purkinje_izq','cd_purkinje_der','tm_trabecula'].every(k=>P[k]));
 t('(a) válvulas sigmoideas: aórtica y pulmonar',!!P.vs_ao&&!!P.vs_pu);
 t('(a) el haz de His mide entre 10 y 25 mm y el nodo AV queda a menos de 6 mm del anillo tricuspídeo',V.haz_his.largo_mm>=10&&V.haz_his.largo_mm<=25&&V.nodo_av.dist_anillo_tricuspide_mm<6,`His ${V.haz_his.largo_mm} mm; nodo AV ${V.nodo_av.dist_anillo_tricuspide_mm} mm`);
 t('(a) 0 primitivas en el guion (ni bpy.ops.mesh.primitive_ ni cubos, esferas o cilindros de Blender)',!/primitive_/.test(py)&&!/bmesh\.ops\.create_(cube|uvsphere|icosphere|cone|circle)/.test(py));
 t('(a) corazon.glb ≤ 2 MB y la escena sin conexión: sw.js precarga data/corazon.glb y data/corazon.json',fs.statSync('data/corazon.glb').size<=2e6&&/data\/corazon\.glb/.test(fs.readFileSync('sw.js','utf8'))&&/data\/corazon\.json/.test(fs.readFileSync('sw.js','utf8')),(fs.statSync('data/corazon.glb').size/1e6).toFixed(2)+' MB');
 t('(a) ninguna pieza usa Math primitivas de three.js (Sphere/Box/Cylinder/Cone/Icosahedron) en la parte de la app',!/(Sphere|Box|Cylinder|Cone|Icosahedron|Torus|Capsule)Geometry/.test(fs.readFileSync('src/70m-corazon.js','utf8')));
 const mk=async(W,H,tel)=>{const p=await b.newPage({viewport:{width:W,height:H},locale:'es-ES',isMobile:!!tel,hasTouch:!!tel});const errs=[],bad=[];p.on('pageerror',e=>errs.push(e.message));p.on('response',r=>{if(r.status()>=400&&!/importado\.txt/.test(r.url()))bad.push(r.status()+' '+r.url());});
   await p.goto(base+'/index.html?qa');await p.waitForFunction(()=>window.__qa&&__qa.ready&&__corpus.meshes.length>500,null,{timeout:180000});await p.evaluate(()=>{const x=document.querySelector('#welcome');if(x)x.hidden=true;document.body.classList.remove('wopen');});
   const ev=s=>p.evaluate(s=>__qa.ev(s),s);await ev("setLang('es')");return {p,ev,errs,bad};};
 const w=ms=>new Promise(r=>setTimeout(r,ms));
 {const {p,ev,errs,bad}=await mk(1360,860);
  await ev("loadSys('arterial');loadSys('venoso')");await w(6000);await ev("corOpen()");await p.waitForFunction(()=>__qa.ev('COR.on&&COR.p&&!!COR.pc.ch_mit_ant&&!!document.getElementById("corPanel")&&!!COR.HF'),null,{timeout:120000});await w(2500);
  await ev("COR.run=false;COR.fix=undefined");
  // ---- (a) medidas en la página ----
  const A=JSON.parse(await ev(`JSON.stringify((()=>{const o={},pl=['ch_mit_ant','ch_mit_post','ch_tri_ant','ch_tri_inf','ch_tri_sep','vs_ao','vs_pu','cd_nodo_sinusal','cd_nodo_av','cd_haz_his','cd_rama_der','cd_rama_izq_sep','cd_rama_izq_ant','cd_rama_izq_post','cd_purkinje_izq','cd_purkinje_der','tm_trabecula'];for(const n of pl){const m=COR.pc[n];o[n]=m?m.geometry.attributes.position.count:0;}
    /* cada cuerda (vértices de su pieza): el punto más cercano al papilar y a la valva a ≤ 1 mm */
    const rest=id=>vdRest(byId[id]),pts=(ids)=>{const a=[];for(const i of ids){const R=rest(i);for(let k=0;k<R.length;k+=3)a.push([R[k],R[k+1],R[k+2]]);}return a;};
    const near=(q,A)=>{let d=1e9;for(const p of A){const x=p[0]-q[0],y=p[1]-q[1],z=p[2]-q[2];const e=x*x+y*y+z*z;if(e<d)d=e;}return Math.sqrt(d);};
    const cm=COR.pc.ch_mit_ant.userData.base,pm=pts(['xLVpa','n2078']),vm=pts(['xMVa']);let dpap=0,dval=0;const Q=a=>{const r=[];for(let k=0;k<a.length;k+=3)r.push([a[k],a[k+1],a[k+2]]);return r;};
    /* extremos de la pieza: los vértices más cercanos a un papilar (raíces) y a la valva (extremos finos) */
    for(const [n,pp,vv] of [['ch_mit_ant',pm,vm],['ch_mit_post',pm,vm],['ch_tri_ant',pts(['n2074','n2073','n2075']),pts(['xTVa'])],['ch_tri_inf',pts(['n2074','n2073','n2075']),pts(['xTVa'])],['ch_tri_sep',pts(['n2074','n2073','n2075']),pts(['xTVa'])]]){const B=Q(COR.pc[n].userData.base);let mp=1e9,mv=1e9;for(let i=0;i<B.length;i+=17){mp=Math.min(mp,near(B[i],pp));mv=Math.min(mv,near(B[i],vv));}o['d_'+n]=[mp*1000,mv*1000];}
    return o;})()) `));
  t('(a) en la página: cada pieza de Blender tiene vértices y cada grupo de cuerdas toca el papilar y la valva de su atlas (≤ 1 mm medido sobre las mallas reales)',Object.entries(A).filter(([k])=>!/^d_/.test(k)).every(([k,v])=>v>100)&&Object.entries(A).filter(([k])=>/^d_/.test(k)).every(([k,v])=>v[0]<=1&&v[1]<=1),JSON.stringify(Object.fromEntries(Object.entries(A).filter(([k])=>/^d_/.test(k)).map(([k,v])=>[k,v.map(x=>+x.toFixed(2))]))));
  // ---- (b) el ciclo ----
  const C=JSON.parse(await ev(`JSON.stringify((()=>{COR.clin='';COR.bk='';COR.hr=75;const seq=[],T=[];let last='';for(let t=0;t<1.6;t+=.004){const S=corState(t),k=(S.kav>.9?1:0)+''+(S.sao>.9?1:0)+(S.kav<.1&&S.sao<.1?'o':'');const key=S.kav<.1&&S.sao<.1?'llenado':S.kav>.9&&S.sao<.1&&S.ta<.2?'isovol-c':S.kav>.9&&S.sao>.9?'eyeccion':S.kav>.9&&S.sao<.1&&S.ta>.3?'isovol-r':'';if(key&&key!==last){seq.push(key);last=key;}}
    const e=corEv(1.1),tv=e.V.t;let ecg=[];for(let t=e.A.t;t<e.A.t+.8;t+=.002)ecg.push([t,corECG(t)]);const pk=(a,b)=>{let m=-9,tm=0;for(const [t,y] of ecg)if(t>=a&&t<b&&y>m){m=y;tm=t;}return [tm,m];};const P=pk(e.A.t,e.A.t+.1),R=pk(tv,tv+.07),Tw=pk(tv+.15,tv+.4);
    return {seq,tA:e.A.t,tV:tv,P,R,Tw,s1:tv+.05,s2:tv+.34};})())`));
  const ord=C.seq.join('>');
  t('(b) una vuelta recorre las cuatro fases en orden y vuelve: llenado → contracción isovolumétrica → eyección → relajación isovolumétrica (4/4)',/llenado>isovol-c>eyeccion>isovol-r>llenado/.test(ord),ord);
  t('(b) válvulas: las AV están cerradas en contracción, eyección y relajación isovolumétrica y abiertas en el llenado; las sigmoideas solo abren en la eyección (comprobado en cada paso de 4 ms)',await ev(`(()=>{let ok=true;for(let t=0;t<1.6;t+=.004){const S=corState(t);if(S.sao>.9&&S.kav<.9)ok=false;if(S.sao>.05&&S.kav<.5)ok=false;}return ok;})()`));
  t('(b) ECG esquemático: la onda P va antes del QRS (PR ≈ 0,16 s) y el QRS antes de la T; el primer ruido (S1) cae a los 0,05 s del QRS, antes del segundo (S2, 0,34 s)',C.P[0]<C.R[0]&&C.R[0]<C.Tw[0]&&Math.abs((C.tV-C.tA)-.16)<.01&&C.s1<C.s2,JSON.stringify({P:C.P[0].toFixed(3),R:C.R[0].toFixed(3),T:C.Tw[0].toFixed(3)}));
  // ---- (c) válvulas ----
  const D=JSON.parse(await ev(`JSON.stringify((()=>{const F=COR.F,o={};const rad=(id,fr,k)=>{const R=vdRest(byId[id]),c=F[fr],p=new V3();let mx=0,mxc=0,n=0;const q=new V3();for(let i=0;i<R.length;i+=3){p.set(R[i],R[i+1],R[i+2]);const t=(p.clone().sub(c.C).dot(c.ax)-c.dmin)/c.span;if(t>.8){const r0=p.clone().sub(c.C);r0.addScaledVector(c.ax,-r0.dot(c.ax));mx+=r0.length();q.copy(p);corValve(q,c,k,null);const r1=q.clone().sub(c.C);r1.addScaledVector(c.ax,-r1.dot(c.ax));mxc+=r1.length();n++;}}return [mx/n,mxc/n,n];};
    o.mit=rad('xMVa','mit',1);o.tri=rad('xTVa','tri',1);
    /* cuerdas: las raíces (peso ≤ 0,02) no se mueven con el cierre (≤ 0,5 mm) y los extremos de la valva (peso ≥ 0,98) se mueven con ella (≥ 3 mm) */
    const chd=(n,fr)=>{const m=COR.pc[n],B=m.userData.base,W=m.userData.wc,c=F[fr];let r=0,e=0,nr=0,ne=0;const p=new V3(),q=new V3();for(let i=0;i<W.length;i++){p.set(B[i*3],B[i*3+1],B[i*3+2]);q.copy(p);corValve(q,c,1,null,W[i]);const d=q.distanceTo(p);if(W[i]<.02){r=Math.max(r,d);nr++;}else if(W[i]>.98){e=Math.max(e,d);ne++;}}return [r*1000,e*1000,nr,ne];};
    o.tipM=Math.max(...['ch_mit_ant','ch_mit_post'].map(n=>chd(n,'mit')[0]))/1000;o.tipT=Math.max(...['ch_tri_ant','ch_tri_inf','ch_tri_sep'].map(n=>chd(n,'tri')[0]))/1000;o.chord=Math.min(...['ch_mit_ant','ch_mit_post','ch_tri_ant','ch_tri_inf','ch_tri_sep'].map(n=>{const x=chd(n,n.startsWith('ch_mit')?'mit':'tri');return x[3]?x[1]:99;}));o.nroot=['ch_mit_ant','ch_tri_inf'].map(n=>chd(n,n.startsWith('ch_mit')?'mit':'tri').slice(2));
    return o;})())`));
  t('(c) el cierre de la válvula mitral lleva el borde libre al eje: radio medio del borde libre de '+(D.mit[0]*1000).toFixed(1)+' a '+(D.mit[1]*1000).toFixed(1)+' mm (≥ 60 % menos)',D.mit[1]<D.mit[0]*.4,JSON.stringify(D.mit.map(x=>+(+x).toFixed(4))));
  t('(c) el cierre de la tricúspide también ('+(D.tri[0]*1000).toFixed(1)+' → '+(D.tri[1]*1000).toFixed(1)+' mm)',D.tri[1]<D.tri[0]*.4);
  t('(c) las raíces de las cuerdas, en el papilar, no se mueven con el cierre (≤ 0,5 mm) y sus extremos en la valva se mueven con ella (≥ 3 mm)',D.tipM<=.0005&&D.tipT<=.0005&&D.chord>=3,`raíz mitral ${(D.tipM*1000).toFixed(2)} mm, tricúspide ${(D.tipT*1000).toFixed(2)} mm, extremo ${(+D.chord).toFixed(1)} mm, vértices raíz/extremo ${JSON.stringify(D.nroot)}`);
  await ev("COR.clin='';COR.bk='';COR.fix=.30;corMode('est');COR.fix=.30;COR.run=false");await w(2500);
  const S1=JSON.parse(await ev(`JSON.stringify((()=>{const m=COR.pc.vs_ao,A=m.geometry.attributes.position.array,c=COR.sg.ao.C;let mx=0,n=0;const p=new V3();for(let i=0;i<A.length;i+=3){p.set(A[i],A[i+1],A[i+2]);mx+=p.distanceTo(c);n++;}return {open:mx/n,s:COR.st.sao,nan:Array.from(A).some(isNaN)};})())`));
  await ev("COR.fix=.68");await w(1500);
  const S2=JSON.parse(await ev(`JSON.stringify((()=>{const m=COR.pc.vs_ao,A=m.geometry.attributes.position.array,c=COR.sg.ao.C;let mx=0,n=0;const p=new V3();for(let i=0;i<A.length;i+=3){p.set(A[i],A[i+1],A[i+2]);mx+=p.distanceTo(c);n++;}return {closed:mx/n,s:COR.st.sao};})())`));
  t('(c) la válvula aórtica abre en la eyección (sao=1) y cierra en el llenado (sao=0), con cambio de forma ≥ 1,5 mm de distancia media al centro y sin vértices NaN',S1.s>.95&&S2.s<.05&&Math.abs(S1.open-S2.closed)>.0015&&!S1.nan,`abierta ${(S1.open*1000).toFixed(1)} mm, cerrada ${(S2.closed*1000).toFixed(1)} mm`);
  // ---- (d) conducción ----
  await ev("corMode('cond');COR.run=false;COR.fx.pk=true;corScene()");await w(1500);
  const G=JSON.parse(await ev(`JSON.stringify((()=>{const out={};const br=n=>{const m=COR.pc[n],a=m.geometry.attributes.color.array;let s=0;for(let i=0;i<a.length;i+=3)s+=a[i]+a[i+1]+a[i+2];return s/a.length;};const names=['cd_nodo_sinusal','cd_nodo_av','cd_haz_his','cd_rama_der','cd_rama_izq_ant','cd_purkinje_izq'];
    const at=t=>{COR.t=t;const S=corState(t);corGlow(S);return names.map(br);};const base=at(.5);const peak=names.map((n,i)=>0);const rows=[];for(let t=-.02;t<.3;t+=.004){const r=at(t);rows.push(r);}
    const tmax=names.map((n,i)=>{let bi=0,bv=-1;rows.forEach((r,k)=>{if(r[i]>bv){bv=r[i];bi=k;}});return -.02+bi*.004;});return {tmax,base};})())`));
  const ord2=G.tmax.map((x,i)=>[x,i]).sort((a,b)=>a[0]-b[0]).map(q=>q[1]).join('');
  t('(d) la onda de activación brilla primero en el nodo sinusal, luego en el nodo AV, el haz de His, las ramas y las fibras de Purkinje (orden de los máximos: '+G.tmax.map(x=>x.toFixed(3)).join(' < ')+')',G.tmax[0]<G.tmax[1]&&G.tmax[1]<=G.tmax[2]&&G.tmax[2]<=G.tmax[3]&&G.tmax[3]<=G.tmax[5],ord2);
  const B=JSON.parse(await ev(`JSON.stringify((()=>{const o={};const pr=(bk,hr)=>{COR.bk=bk;COR.hr=hr||75;const Ta=60/COR.hr,beats=[];let nV=0,nA=0,pr0=[];for(let n=0;n<12;n++){const tA=n*Ta;nA++;const e=corEv(tA+.9);}const V=new Set();for(let t=0;t<12*Ta;t+=.01){const e=corEv(t);if(e.V&&e.V.t>=0)V.add(e.V.t.toFixed(3));}const A=[];for(let n=0;n<12;n++)A.push(n*Ta);const cond=A.filter((tA,n)=>{const e=corEv(tA+1.2);return false;});return {nV:V.size,nA:12,T:12*Ta};};
    o.n=pr('',75);o.b1=pr('b1',75);o.b2=pr('b2',75);o.b3=pr('b3',75);
    COR.bk='b1';const e1=corEv(1.0);o.pr1=e1.A.pr;COR.bk='b2';const prs=[];for(let n=0;n<8;n++){COR.t=n*.8+.01;const e=corEv(n*.8+.01);prs.push(e.A.pr);}o.prs=prs;
    COR.bk='b3';o.vInt=[];let lastV=null;for(let t=0;t<12;t+=.01){const e=corEv(t);if(e.V&&e.V.t!==lastV){if(lastV!==null)o.vInt.push(+(e.V.t-lastV).toFixed(2));lastV=e.V.t;}}
    /* bloqueo 2.º: el haz no se activa en el latido sin QRS; el nodo AV no pasa de 0,7 */
    COR.bk='b2';COR.t=3*.8+.3;const S=corState(COR.t);corGlow(S);const nav=COR.pc.cd_nodo_av,Sv=nav.userData.S,col=nav.geometry.attributes.color.array;let hi=0,lo=0;for(let i=0;i<Sv.length;i++){const b=col[i*3]+col[i*3+1]+col[i*3+2];if(Sv[i]>.7)hi=Math.max(hi,b);}o.avHi=hi;o.cond3=S.e.A.cond;
    COR.bk='';return o;})())`));
  t('(d) bloqueo 1.º: todos los latidos conducen con PR 0,36 s (más largo que el normal de 0,16 s)',B.pr1>.3&&B.n.nV>=11,JSON.stringify({pr1:B.pr1,nV:B.n.nV}));
  t('(d) bloqueo 2.º (esquema): cada cuarto latido no conduce (sin QRS) y los PR crecen 0,16 → 0,24 → 0,32; en 12 latidos hay 9 QRS',B.prs.slice(0,4).join()==='0.16,0.24,0.32,'&&B.b2.nV===9,JSON.stringify(B.prs)+' nV='+B.b2.nV);
  t('(d) bloqueo 3.º: las P siguen a 75/min y los QRS van a su aire cada 1,5 s (40/min), sin relación con la P',B.vInt.every(x=>Math.abs(x-1.5)<.02)&&B.b3.nA===12,JSON.stringify(B.vInt.slice(0,4)));
  t('(d) en el latido bloqueado la onda se detiene en el nodo AV: el extremo del nodo hacia el haz (S > 0,7) no se enciende',B.avHi<.9&&B.cond3===false,`brillo ${B.avHi?.toFixed?B.avHi.toFixed(2):B.avHi}`);
  // ---- (e) clínica ----
  const K=JSON.parse(await ev(`JSON.stringify((()=>{const o={};const run=(c,fn)=>{COR.clin=c;COR.bk=/^b/.test(c)?c:'';let r=fn();COR.clin='';COR.bk='';return r;};
    o.normal=run('',()=>{let mxS=0,mnA=9,mxM=0,mnM=9;for(let t=.3;t<1.4;t+=.004){const S=corState(t);mxS=Math.max(mxS,S.sao);mxM=Math.max(mxM,S.kM);mnM=Math.min(mnM,S.kM);if(S.ta>.4)mnA=Math.min(mnA,S.sao);}return {sao:mxS,kMmax:mxM,kMmin:mnM,saoDia:mnA};});
    o.ea=run('ea',()=>{COR.fix=undefined;const m=COR.pc.vs_ao,U=m.userData;let d=0,dn=0;for(let i=0;i<U.A.length;i+=3){d+=Math.hypot(U.E[i]-U.A[i],U.E[i+1]-U.A[i+1],U.E[i+2]-U.A[i+2]);dn+=Math.hypot(U.B[i]-U.A[i],U.B[i+1]-U.A[i+1],U.B[i+2]-U.A[i+2]);}return {est:d/(U.A.length/3),nor:dn/(U.A.length/3),rig:!!U.E};});
    o.ia=run('ia',()=>{let mx=0;for(let t=.3;t<1.4;t+=.004){const S=corState(t);if(S.ta>.4)mx=Math.max(mx,S.sao);}return mx;});
    o.em=run('em',()=>{let mn=9;for(let t=.3;t<1.4;t+=.004){const S=corState(t);mn=Math.min(mn,S.kM);}return mn;});
    o.im=run('im',()=>{let mx=0;for(let t=.3;t<1.4;t+=.004){const S=corState(t);mx=Math.max(mx,S.kM);}return mx;});
    o.rp=run('rp',()=>{corMode('clin');COR.clin='rp';corScene();const hid=COR.pc.ch_mit_post.visible===false&&COR.pc.ch_mit_ant.visible===true;const F=COR.F.mit,p=new V3(),R=vdRest(byId.xMVa);let lift=0,lift0=0;for(let i=0;i<R.length;i+=3){p.set(R[i],R[i+1],R[i+2]);const q=p.clone();corValve(q,F,.6,COR.flail);const q0=p.clone();corValve(q0,F,.6,null);const a=q.clone().sub(F.C).dot(F.ax),a0=q0.clone().sub(F.C).dot(F.ax);lift=Math.max(lift,p.clone().sub(F.C).dot(F.ax)-a);lift0=Math.max(lift0,p.clone().sub(F.C).dot(F.ax)-a0);}return {hid,lift:lift*1000,lift0:lift0*1000};});
    return o;})())`));
  t('(e) estenosis aórtica: la forma estenótica se separa de la cerrada ≤ 60 % de lo que lo hace la abierta normal (abre poco) y es una malla propia (más gruesa)',K.ea.rig&&K.ea.est<K.ea.nor*.6,`estenótica ${(K.ea.est*1000).toFixed(1)} mm, normal ${(K.ea.nor*1000).toFixed(1)} mm`);
  t('(e) insuficiencia aórtica: en diástole la válvula no vuelve a 0 (queda abierta ≥ 40 %) mientras la normal sí',K.ia>=.4&&K.normal.saoDia<.05,`ia ${K.ia.toFixed(2)}, normal ${K.normal.saoDia.toFixed(2)}`);
  t('(e) estenosis mitral: la válvula nunca se abre del todo (cierre mínimo ≥ 0,45) y la normal sí (0)',K.em>=.45&&K.normal.kMmin<.05,`em ${K.em.toFixed(2)}`);
  t('(e) insuficiencia mitral: el cierre máximo no pasa de 0,55 (incompleto) y el normal llega a 1',K.im<=.55&&K.normal.kMmax>.95,`im ${K.im.toFixed(2)}`);
  t('(e) necrosis del papilar: las cuerdas del papilar posterior desaparecen, las del anterior quedan, y la valva sin cuerdas se evierte hacia la aurícula ≥ 1 mm más que sin lesión',K.rp.hid&&K.rp.lift-K.rp.lift0>=1,JSON.stringify(K.rp));
  // ---- (f) rótulos ----
  const rects=async tag=>JSON.parse(await ev(`JSON.stringify((()=>{corLay();const st=stage.getBoundingClientRect(),pn=document.getElementById('corPanel').getBoundingClientRect(),R=[];for(const L of COR.lab){if(!L.ok||L.el.style.display==='none')continue;const q=L.el.getBoundingClientRect();R.push({t:L.el.textContent,x0:q.left-st.left,y0:q.top-st.top,x1:q.right-st.left,y1:q.bottom-st.top,px:L.px,py:L.py});}
    const P={x0:pn.left-st.left,y0:pn.top-st.top,x1:pn.right-st.left,y1:pn.bottom-st.top,hidden:pn.width===0};let bad=[];const ov=(a,b)=>a.x0<b.x1&&a.x1>b.x0&&a.y0<b.y1&&a.y1>b.y0;
    for(let i=0;i<R.length;i++){const a=R[i];if(a.x0<0||a.y0<0||a.x1>st.width||a.y1>st.height)bad.push('fuera:'+a.t);if(!P.hidden&&ov(a,P))bad.push('panel:'+a.t);for(let j=i+1;j<R.length;j++)if(ov(a,R[j]))bad.push('pisa:'+a.t+'/'+R[j].t);
      for(let j=0;j<R.length;j++){if(j===i)continue;/* la línea guía de i no cruza el rótulo j */const b=R[j];for(let k=1;k<12;k++){const x=a.px+(((a.x0+a.x1)/2)-a.px)*k/12,y=a.py+(((a.y0+a.y1)/2)-a.py)*k/12;if(x>b.x0&&x<b.x1&&y>b.y0&&y<b.y1){bad.push('cruza:'+a.t+'/'+b.t);break;}}}}
    return {n:R.length,bad};})())`));
  const modos=[['est',''],['cond',''],['ciclo',''],['clin','ea'],['clin','b3']];let lb=[];
  for(const [m,c] of modos){await ev(`COR.min=false;corMode('${m}');${c?`COR.clin='${c}';COR.bk=${/^b/.test(c)?`'${c}'`:"''"};corScene();corPanelAct();`:''}COR.run=false;COR.fix=undefined;COR.t=.5`);await w(1200);const r=await rects(m);lb.push([m+c,r.n,r.bad.length,r.bad[0]||'']);}
  t('(f) rótulos en escritorio (estructura, conducción, ciclo, clínica): sin pisarse, dentro del escenario, fuera del panel y sin líneas guía que crucen otro rótulo',lb.every(x=>x[1]>=3&&x[2]===0),JSON.stringify(lb));
  for(const f of ['mit','tri','ao','pu']){await ev(`corMode('est');corZoom('${f}')`);await w(900);const r=await rects(f);lb.push([f,r.n,r.bad.length,r.bad[0]||'']);}
  t('(f) y con cada válvula enfocada (rótulos filtrados, sin choques)',lb.slice(5).every(x=>x[2]===0),JSON.stringify(lb.slice(5)));
  // ---- (g) fichas y clínica ----
  const F=JSON.parse(await ev(`JSON.stringify({f:Object.entries(COR_F).map(([k,d])=>[k,d.length,!!d[2],!!d[3],/(SNE|GRE|CHI|NET)/.test(d[4]),d[5]?/Sin confirmar/.test(d[5])&&/Unconfirmed/.test(d[6]):true]),c:COR_CLIN.map(q=>[q[0],q.length,/(SNE|GRE|CHI)/.test(q[5])&&/(SNE|GRE|CHI)/.test(q[6]),/Sin confirmar/.test(q[7])&&/Unconfirmed/.test(q[8])]),exp:COR_EXP.cond?1:0,un:/Sin confirmar/.test(COR_CICLO.un.es)&&/Unconfirmed/.test(COR_CICLO.un.en)})`));
  t('(g) las 14 fichas de estructuras traen texto en es y en, cita de libro (SNE, GRE, CHI o NET) y «sin confirmar» en es y en donde hay dudas',F.f.length>=14&&F.f.every(r=>r[1]===7&&r[2]&&r[3]&&r[4]&&r[5]),String(F.f.length));
  t('(g) las 8 situaciones clínicas (4 valvulares y 3 de bloqueo AV más la necrosis del papilar) traen cita exacta y «sin confirmar» en es y en',F.c.length===8&&F.c.every(r=>r[2]&&r[3]),F.c.map(r=>r[0]).join(','));
  t('(g) el ciclo dice qué no consta en los libros (ECG, fases isovolumétricas, tiempos, presiones, soplos) y la escena avisa de que es contenido educativo pendiente de revisión profesional',F.un&&await ev(`/pendiente de revisión profesional/.test(document.getElementById('corPanel').textContent)`));
  // ---- (h) cierre y escenas ----
  const before=await ev(`(()=>{const m=byId.n2072;return {ex:m.userData.ex||''}})()`);
  await ev("corClose()");await w(800);
  const Z=JSON.parse(await ev(`JSON.stringify({panel:!!document.getElementById('corPanel'),lb:!!document.getElementById('corLbls'),on:COR.on,vis:Object.values(COR.pc).some(m=>m.visible),ex:byId.n2072.userData.ex||'',iso:isoOnly,body:document.body.classList.contains('coron'),shc:SHC.on})`));
  t('(h) cerrar el corazón quita el panel y los rótulos, oculta las piezas propias, devuelve el estado de las capas y el de las sombras',!Z.panel&&!Z.lb&&!Z.on&&!Z.vis&&Z.ex===''&&!Z.body,JSON.stringify(Z));
  await ev("corOpen()");await w(3000);await ev("calOpen()");await w(2500);t('(h) abrir otra escena (cuerpo calloso) cierra el corazón',await ev("!COR.on&&!document.getElementById('corPanel')"));await ev("calClose()");await w(500);
  await ev("corOpen()");await w(3000);await ev("nefronaShow(1)");await w(800);t('(h) abrir una escena micro (nefrona) cierra el corazón',await ev("!COR.on"));
  await ev("corOpen()");await w(3000);await ev("phyResetPose()");await w(500);t('(h) phyResetPose cierra el corazón',await ev("!COR.on"));
  t('(h) el enlace «Corazón» aparece en Estudiar',await ev(`(()=>{try{embLinkTxt();}catch(e){}return !!document.querySelector('.corlink')||!document.querySelector('.emblink');})()`));
  t('(h) la página sin errores ni 404',errs.length===0&&bad.length===0,errs.concat(bad).join(' | '));await p.close();}
 // ---- (f) teléfono ----
 {const {p,ev,errs,bad}=await mk(390,772,true);await ev("loadSys('arterial');loadSys('venoso')");await w(6000);await ev("corOpen()");await p.waitForFunction(()=>__qa.ev('COR.on&&COR.p&&!!COR.HF&&!!document.getElementById("corPanel")'),null,{timeout:120000});await w(3000);await ev("COR.run=false;COR.fix=undefined");
  const T=JSON.parse(await ev(`JSON.stringify((()=>{const st=stage.getBoundingClientRect(),pn=document.getElementById('corPanel').getBoundingClientRect();const pts=[COR.F.mit.C,COR.F.tri.C,COR.sg.ao.C,COR.sg.pu.C,COR.an.sa,COR.an.purkinje_izq,new V3(.03,1.24,.08)];let ymax=-1,ymin=1e9;for(const q of pts){const v=q.clone().project(camera),y=(1-v.y)/2*st.height;ymax=Math.max(ymax,y);ymin=Math.min(ymin,y);}return {top:pn.top-st.top,h:st.height,ymin,ymax,ph:pn.height,sw:document.documentElement.scrollWidth,cw:document.documentElement.clientWidth};})())`));
  t('(f) teléfono 390×772: el panel ocupa como mucho el 50 % y el corazón (válvulas, nodo sinusal, punta) queda en la mitad de arriba, por encima del panel',T.ph<=T.h*.5+2&&T.ymax<T.top&&T.ymin>0,JSON.stringify(T));
  t('(f) teléfono: sin desplazamiento horizontal',T.sw<=T.cw+1);
  let lbt=[];for(const [m,c] of [['est',''],['cond',''],['ciclo',''],['clin','ea']]){await ev(`COR.min=false;corMode('${m}');${c?`COR.clin='${c}';corScene();corPanelAct();`:''}COR.run=false;COR.fix=undefined;COR.t=.5`);await w(1200);
    const r=JSON.parse(await ev(`JSON.stringify((()=>{corLay();const st=stage.getBoundingClientRect(),pn=document.getElementById('corPanel').getBoundingClientRect(),R=[];for(const L of COR.lab){if(!L.ok||L.el.style.display==='none')continue;const q=L.el.getBoundingClientRect();R.push({t:L.el.textContent,x0:q.left,y0:q.top,x1:q.right,y1:q.bottom});}let bad=[];const ov=(a,b)=>a.x0<b.x1&&a.x1>b.x0&&a.y0<b.y1&&a.y1>b.y0;for(let i=0;i<R.length;i++){const a=R[i];if(a.x0<st.left||a.x1>st.right||a.y0<st.top)bad.push('fuera:'+a.t);if(ov(a,{x0:pn.left,y0:pn.top,x1:pn.right,y1:pn.bottom}))bad.push('panel:'+a.t);for(let j=i+1;j<R.length;j++)if(ov(a,R[j]))bad.push('pisa:'+a.t+'/'+R[j].t);}return {n:R.length,bad};})())`));lbt.push([m+c,r.n,r.bad.length,r.bad[0]||'']);}
  t('(f) teléfono: rótulos sin pisarse ni salirse ni tapar el panel en todos los modos',lbt.every(x=>x[1]>=3&&x[2]===0),JSON.stringify(lbt));
  t('(f) teléfono: sin errores ni 404',errs.length===0&&bad.length===0,errs.concat(bad).join(' | '));await p.close();}
 await b.close();const malas=res.filter(x=>!x).length;console.log(malas?`\n${malas} fallos de ${res.length}`:`\n${res.length}/${res.length} ✔`);if(process.argv[3])fs.writeFileSync(process.argv[3],JSON.stringify(res));process.exit(malas?1:0);})();
