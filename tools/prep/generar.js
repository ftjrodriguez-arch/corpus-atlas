/* Genera data/prep_m.bin y data/prep_f.bin: la preparación del movimiento que solo depende de las mallas, guardada para que la app no
   la calcule al empezar (ver la parte «Preparación guardada (pp)» de index.html). Repetir siempre que cambien las mallas, rig.json o el
   código de la deformación (partes 20, 21 y 23): si no, la app lo detecta por la huella y vuelve a calcularlo todo (más lento, igual de exacto).

     python -m http.server 8765        (en la carpeta de la app)
     node tools/prep/generar.js http://localhost:8765/index.html [m,f]

   Después, node tools/prep/comprobar.js URL compara lo guardado con el cálculo directo. CORPUS_GPU=1 usa la tarjeta gráfica. */
const {chromium}=require('playwright'),fs=require('fs'),path=require('path'),zlib=require('zlib');
const URL=process.argv[2],CUERPOS=(process.argv[3]||'m,f').split(','),DATA=path.join(__dirname,'..','..','data');
if(!URL){console.log('Uso: node tools/prep/generar.js URL [m,f]');process.exit(2);}
(async()=>{for(const cu of CUERPOS){const b=await chromium.launch({args:process.env.CORPUS_GPU?['--use-angle=d3d11','--ignore-gpu-blocklist','--enable-gpu']:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  try{/* teléfono: sin alta resolución y con las capas que carga al abrir */
    const cx=await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:1,isMobile:true,hasTouch:true,locale:'es-ES',serviceWorkers:'block'}),p=await cx.newPage();p.setDefaultTimeout(0);
    p.on('pageerror',e=>console.log('error de página:',e.message));
    await p.goto(URL+(URL.includes('?')?'&':'?')+'qa&noprep');await p.waitForFunction(()=>window.__qa&&__qa.ready&&__corpus.SYS.muscular.state==='loaded',null,{timeout:300000,polling:500});
    const ev=s=>p.evaluate(s=>__qa.ev(s),s);
    if(cu!=='m'){await ev(`setBody('${cu}');0`);await p.waitForFunction(c=>__qa.ev(`BODY==='${c}'&&SYS.muscular.state==='loaded'&&SYS.oseo.state==='loaded'`),cu,{timeout:300000,polling:500});await new Promise(r=>setTimeout(r,8000));}
    console.log(cu,'capas al empezar:',await ev(`Object.keys(SYS).filter(k=>SYS[k].state==='loaded').join(',')`));
    const r=JSON.parse(await ev(fs.readFileSync(path.join(__dirname,'pagina.js'),'utf8')+'\n;ppGenerar()'));
    console.log(r.log.join('\n'));
    const sec=[],partes=[];let o=0,crudo=0;
    for(const n of Object.keys(r.out).sort()){const raw=Buffer.from(r.out[n],'base64');crudo+=raw.length;const gz=zlib.gzipSync(raw,{level:9});sec.push({n,o,l:gz.length});partes.push(gz);o+=gz.length;}
    const H=Buffer.from(JSON.stringify({v:1,body:r.body,code:r.code,sec})),cab=Buffer.alloc(8);cab.write('CPP1',0,'latin1');cab.writeUInt32LE(H.length,4);
    const f=path.join(DATA,'prep_'+cu+'.bin'),buf=Buffer.concat([cab,H,...partes]);fs.writeFileSync(f,buf);
    const por={};for(const s of sec){const k=s.n.split(':')[0];por[k]=(por[k]||0)+s.l;}
    console.log(`${path.basename(f)}: ${(buf.length/1048576).toFixed(2)} MB (sin comprimir ${(crudo/1048576).toFixed(1)} MB) · `+Object.entries(por).map(([k,v])=>k+' '+(v/1048576).toFixed(2)+' MB').join(' · '));
  }finally{await b.close();}}})().catch(e=>{console.error(e);process.exit(2);});
