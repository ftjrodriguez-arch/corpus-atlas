/* Comprueba que la preparación guardada (data/prep_<cuerpo>.bin) da exactamente lo mismo que el cálculo directo: en la misma página,
   calcula los campos de distancia, los grafos y el reparto de cada pieza y los pesos de todas las piezas cargadas (huesos y músculos, como
   en un teléfono) primero con lo guardado y después sin ello, y compara byte a byte (también las marcas que dejan los pesos).

     node tools/prep/comprobar.js http://localhost:8765/index.html [m,f]

   Sale con 0 si todo coincide y lo guardado se ha usado, 1 si algo difiere y 2 si no puede terminar. CORPUS_GPU=1 usa la tarjeta gráfica. */
const {chromium}=require('playwright');
const URL=process.argv[2],CUERPOS=(process.argv[3]||'m,f').split(',');
if(!URL){console.log('Uso: node tools/prep/comprobar.js URL [m,f]');process.exit(2);}
const PAG=`(async()=>{ppOpen();for(let i=0;i<200&&PP.wait;i++)await new Promise(r=>setTimeout(r,100));await skinFetch();if(!PP.ok)return JSON.stringify({error:'sin preparación guardada (¿huella distinta?)'});
  const ord=['trunk','lumb','thor'];for(const j of ['hip','knee','ankle','subt','mdt','shoulder','elbow','fore','mtp1','mtp2','mtp3','mtp4','mtp5'])for(const S of ['R','L']){const k=j+'_'+S;if(JOINTS[k]||/^(subt|mdt)_/.test(k))ord.push(k);}
  for(const k of Object.keys(JOINTS))if(!ord.includes(k))ord.push(k);
  const HU=['Femur','Radius','Ulna','Talus','Calcaneus','Navicular bone','Tibia','Fibula','Patella','Humerus','Scapula','Clavicle'];
  const bytes=a=>a==null?'null':ArrayBuffer.isView(a)?Array.from(new Uint8Array(a.buffer,a.byteOffset,a.byteLength)).join(','):JSON.stringify(a);
  const foto=()=>{boneReset();PP.kk=PP.vk=PP.v=null;const F={};for(const b of HU)for(const S of ['R','L']){const f=bsdf(b,S);F['campo '+b+S]=f?bytes(f.D)+'|'+[f.x0,f.y0,f.z0,f.h,f.NX,f.NY,f.NZ].join():'null';}
    const P=gxParts();for(const t in P){const S=t.slice(-1);for(const [m,T] of P[t]){const G=gxGroup(T,S);if(!G)continue;const bd=gxBind(m,G,T,S);
      F['grafo '+T[0]+S]=['n','fa','ew','X0','B','t','fr','nf','K','e','sp','f','I','top'].map(k=>bytes(G[k])).join('|')+Object.keys(G.tau).map(k=>k+bytes(G.tau[k])).join()+G.cl.o.map(bytes).join();
      F['reparto '+ppKey(m)+' '+T[0]]=[bd.J,bd.W,bd.pin].map(bytes).join('|')+bd.cl.o.map(bytes).join();}}
    for(const m of meshes){const u=m.userData;if(!u.c||!sexOk(u.sys))continue;for(const jn of ord){weightsFor(m,jn);F['pesos '+ppKey(m)+' '+jn]=bytes(u.W&&u.W[jn])+'|'+!!(u.lin&&u.lin[jn])+!!u.ach+!!u.arcm;}
      F['marcas '+ppKey(m)]=[u.home,u.homeSeg,u.shS?bytes(u.shS.s)+u.shS.S+u.shS.pin+bytes(u.shS.bi):''].join('|');}
    /* unión a la columna: como al empezar, con los huesos y las piezas sin calcular */SPB=null;for(const m of meshes)delete m.userData.sp;
    for(const m of meshes){const u=m.userData;if(!u.c||!sexOk(u.sys))continue;const b=spBind(m);F['columna '+ppKey(m)]=b?[b.r,b.e,b.mx].join()+[b.l,b.o,b.J,b.c,b.ws].map(x=>x?bytes(x):'').join('|'):'null';}
    return F;};
  const st0={...PP.st};const A=foto(),st={};for(const k in PP.st)st[k]=PP.st[k]-st0[k];PP.ok=false;const B=foto();PP.ok=true;boneReset();
  const mal=[];for(const k in B)if(A[k]!==B[k])mal.push(k);for(const k in A)if(!(k in B))mal.push(k);
  return JSON.stringify({n:Object.keys(B).length,mal:mal.slice(0,30),nmal:mal.length,usado:st});})()`;
(async()=>{let fallo=0;for(const cu of CUERPOS){const b=await chromium.launch({args:process.env.CORPUS_GPU?['--use-angle=d3d11','--ignore-gpu-blocklist','--enable-gpu']:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  try{const cx=await b.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,locale:'es-ES',serviceWorkers:'block'}),p=await cx.newPage();p.setDefaultTimeout(0);
    await p.goto(URL+(URL.includes('?')?'&':'?')+'qa');await p.waitForFunction(()=>window.__qa&&__qa.ready&&__corpus.SYS.muscular.state==='loaded',null,{timeout:300000,polling:500});
    const ev=s=>p.evaluate(s=>__qa.ev(s),s);
    if(cu!=='m'){await ev(`setBody('${cu}');0`);await p.waitForFunction(c=>__qa.ev(`BODY==='${c}'&&SYS.muscular.state==='loaded'&&SYS.oseo.state==='loaded'`),cu,{timeout:300000,polling:500});await new Promise(r=>setTimeout(r,8000));}
    const r=JSON.parse(await ev(PAG));
    if(r.error){console.log(`✘ ${cu}: ${r.error}`);fallo=Math.max(fallo,2);continue;}
    const usado=r.usado.campos>0&&r.usado.pesos>0&&r.usado.grafos>0&&r.usado.reparto>0&&r.usado.columna>0;
    console.log(`${r.nmal||!usado?'✘':'✔'} ${cu}: ${r.n} comparaciones, ${r.nmal} distintas · usado: campos ${r.usado.campos}, pesos ${r.usado.pesos}, grafos ${r.usado.grafos}, reparto ${r.usado.reparto}, columna ${r.usado.columna}`);
    if(r.nmal){console.log('  '+r.mal.join('\n  '));fallo=1;}if(!usado)fallo=1;
  }finally{await b.close();}}process.exit(fallo);})().catch(e=>{console.error(e);process.exit(2);});
