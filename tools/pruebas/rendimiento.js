/* Rendimiento del movimiento en un móvil lento simulado: CPU frenada (6× por defecto), pantalla de 390×844 a 2× y la tarjeta gráfica real.
   Cada medida abre la app de cero, espera a que cargue, frena la CPU y abre un movimiento. Mide:
     · primera imagen: desde la orden hasta el primer fotograma con el cuerpo movido;
     · forma definitiva: desde la primera imagen hasta que no queda nada provisional ni claves por calcular;
     · tarea más larga del hilo principal (durante el arranque y, aparte, con todo listo);
     · fotogramas por segundo y posturas distintas por segundo (un fotograma que repite la postura no cuenta), con todo listo;
     · respuesta a toques reales en el lienzo durante los cálculos (Event Timing: del toque al siguiente pintado), p95;
     · memoria de JavaScript y ArrayBuffer tras recoger basura, y una estimación de la memoria de vídeo de las geometrías;
     · llamadas de dibujo, triángulos y vértices por fotograma.

     node rendimiento.js URL [freno=6] [m|f] [marcha,sentadilla,rango] [repeticiones=3] [opciones de la URL, p. ej. cpu]

   Imprime la mediana y el peor valor de cada medida y las compara con los objetivos. Sale con 0 si se cumplen todos, 1 si no y 2 si
   no puede terminar. CORPUS_SOFT=1 dibuja por software (solo para comprobar que funciona: los tiempos no valen). */
const {chromium}=require('playwright'),fs=require('fs'),crypto=require('crypto');
const URL=process.argv[2],FRENO=+(process.argv[3]||6),CUERPO=process.argv[4]||'m',QUE=(process.argv[5]||'marcha,sentadilla,rango').split(','),REP=+(process.argv[6]||3),OPC=process.argv[7]||'';
if(!URL){console.log('Uso: node rendimiento.js URL [freno] [m|f] [marcha,sentadilla,rango] [repeticiones] [opciones]');process.exit(2);}
const espera=ms=>new Promise(r=>setTimeout(r,ms));
const OBJ={primera:3000,definitiva:10000,tarea:200,fps:30,toque:100};
const INI={marcha:"setGait(true)",sentadilla:"setSq(true)",rango:"$('#play').click()"};
const mediana=a=>{const s=a.slice().sort((x,y)=>x-y);return s[s.length>>1];};
async function una(que){
  const b=await chromium.launch({args:process.env.CORPUS_SOFT?['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']:['--use-angle=d3d11','--ignore-gpu-blocklist','--enable-gpu','--enable-precise-memory-info']});
  try{const cx=await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:2,isMobile:true,hasTouch:true,locale:'es-ES',serviceWorkers:'block'}),p=await cx.newPage(),c=await cx.newCDPSession(p);p.setDefaultTimeout(0);
    const errores=[];p.on('pageerror',e=>errores.push(e.message));let hash='';
    await p.route(/index\.html/,async r=>{const q=await r.fetch(),body=await q.body();hash=crypto.createHash('sha256').update(body).digest('hex').slice(0,12);await r.fulfill({body,contentType:'text/html; charset=utf-8'});});
    const t00=Date.now();await p.goto(URL+(URL.includes('?')?'&':'?')+'qa'+(OPC?'&'+OPC:''),{waitUntil:'commit'});
    await p.waitForFunction(()=>window.__qa&&__qa.ready&&__corpus.SYS.muscular.state==='loaded',null,{timeout:240000,polling:200});const carga=Date.now()-t00;
    await p.evaluate(()=>{const x=document.querySelector('#welcome');if(x)x.hidden=true;document.body.classList.remove('wopen');});
    const ev=s=>p.evaluate(s=>__qa.ev(s),s);
    if(CUERPO==='f'){await ev("setBody('f');0");await espera(9000);}
    await espera(2500);
    /* contadores dentro de la página: posturas colocadas (con deform o con las claves), fotogramas, tareas largas y toques */
    await ev(`(()=>{const R=window.__R={pc:0,first:0,t0:0,fr:[],lt:[],ev:[],fin:0};const od=deform;deform=function(a){const r=od(a);if(!KP.busy&&a&&a.length)R.pc++;return r;};const ok=kpDraw;kpDraw=function(T,s,a){const r=ok(T,s,a);R.pc++;return r;};
      new PerformanceObserver(l=>{for(const e of l.getEntries())R.lt.push([e.startTime,e.duration]);}).observe({entryTypes:['longtask']});
      try{new PerformanceObserver(l=>{for(const e of l.getEntries())if(/^(pointerdown|pointerup|touchstart|touchend|click)$/.test(e.name))R.ev.push([e.startTime,e.duration]);}).observe({type:'event',durationThreshold:16,buffered:false});}catch(e){}
      let lp=0,seen=false;const f=t=>{requestAnimationFrame(f);if(!R.t0)return;if(seen&&!R.first)R.first=t;if(R.pc>0)seen=true;R.fr.push([t,R.pc!==lp?1:0]);lp=R.pc;};requestAnimationFrame(f);})()`);
    if(FRENO>1)await c.send('Emulation.setCPUThrottlingRate',{rate:FRENO});await espera(500);
    await ev(`showTab('mov');__R.t0=performance.now();${INI[que]};0`);
    /* toques reales en una esquina vacía del lienzo mientras se prepara y se calculan las claves */
    const box=await p.evaluate(()=>{const r=document.querySelector('#stage canvas').getBoundingClientRect();return {x:r.left+18,y:r.top+r.height*0.42};});
    const listo=()=>ev("(()=>{const A=MUS_LAST||[];if(!A.length||GXH)return false;if(KP.ok&&KP.on)return !!(KP.trk&&KP.trk.done);return kpPrepOK(A)&&!GXLP;})()");
    let fin=0;const tIni=Date.now();
    for(let k=0;k<1500;k++){await p.touchscreen.tap(box.x,box.y);await espera(350);if(await listo()){fin=await p.evaluate(()=>performance.now());break;}if(Date.now()-tIni>240000)break;}
    const arr=await p.evaluate(()=>({t0:__R.t0,first:__R.first,lt:__R.lt.slice(),ev:__R.ev.slice()}));
    if(!fin){return {que,hash,fallo:'no terminó en 240 s',errores};}
    /* con todo listo: 6 s de animación sin tocar */
    await espera(800);const a0=await p.evaluate(()=>{__R.fr.length=0;__R.lt.length=0;return performance.now();});await espera(6000);
    const est=await p.evaluate(a0=>{const R=__R,fr=R.fr.filter(x=>x[0]>=a0),dur=(fr[fr.length-1][0]-fr[0][0])/1000;let gap=0;for(let i=1;i<fr.length;i++)gap=Math.max(gap,fr[i][0]-fr[i-1][0]);return {fps:(fr.length-1)/dur,pos:fr.reduce((s,x)=>s+x[1],0)/dur,gap,lt:R.lt.reduce((m,x)=>Math.max(m,x[1]),0)};},a0);
    const dib=JSON.parse(await ev(`(()=>{const I=renderer.info;I.autoReset=false;I.reset();return new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>{const o={llamadas:I.render.calls,triangulos:I.render.triangles};I.autoReset=true;let v=0,gpu=0;for(const m of meshes){if(!visibleDeep(m))continue;const g=m.geometry;v+=g.attributes.position.count;}
      const vistos=new Set();scene.traverse(x=>{const g=x.geometry;if(!g||vistos.has(g))return;vistos.add(g);for(const k in g.attributes){const a=g.attributes[k];gpu+=a.count*a.itemSize*((a.array&&a.array.BYTES_PER_ELEMENT)||2);}if(g.index)gpu+=g.index.count*(g.index.array?g.index.array.BYTES_PER_ELEMENT:4);});
      o.vertices=v;o.gpuMB=+((gpu+(KP.trk?KP.trk.bytes:0))/1048576).toFixed(1);o.kpMB=KP.trk?+(KP.trk.bytes/1048576).toFixed(1):0;o.calculadas=KP.trk?KP.trk.P.length:0;o.kp=!!KP.show;o.fallo=KP.stats.fail;r(JSON.stringify(o));})));})()`));
    await c.send('Emulation.setCPUThrottlingRate',{rate:1});await c.send('HeapProfiler.enable');await c.send('HeapProfiler.collectGarbage');await espera(400);const u=await c.send('Runtime.getHeapUsage');
    const ini=arr.lt.filter(x=>x[0]>=arr.t0),tq=arr.ev.filter(x=>x[0]>=arr.t0).map(x=>x[1]).sort((x,y)=>x-y);
    return {que,hash,carga,primera:arr.first-arr.t0,definitiva:fin-arr.first,tareaIni:ini.reduce((m,x)=>Math.max(m,x[1]),0),tareas200:ini.filter(x=>x[1]>200).length,tarea:est.lt,fps:est.fps,posturas:est.pos,hueco:est.gap,toqueP95:tq.length?tq[Math.min(tq.length-1,Math.floor(tq.length*0.95))]:0,toques:tq.length,
      memMB:(u.usedSize+(u.backingStorageSize||0))/1048576,...dib,errores};
  }finally{await b.close();}}
(async()=>{let mal=0;console.log(`freno de CPU ×${FRENO} · cuerpo ${CUERPO} · ${REP} repeticiones${OPC?' · '+OPC:''}${process.env.CORPUS_SOFT?' · dibujo por software':''}`);
  for(const que of QUE){if(!INI[que]){console.log('✘ no conozco',que);mal++;continue;}const R=[];
    for(let i=0;i<REP;i++){const r=await una(que);if(r.fallo){console.log(`✘ ${que}: ${r.fallo}`);mal++;continue;}R.push(r);}
    if(!R.length)continue;const col=(k,peor)=>{const a=R.map(r=>r[k]);return [mediana(a),peor==='min'?Math.min(...a):Math.max(...a)];};
    console.log(`\n${que} · index.html ${R[0].hash} · ${R[0].kp?'con claves en la GPU':'con deform en la CPU'}${R[0].fallo?' ('+R[0].fallo+')':''} · ${R[0].calculadas} posturas calculadas`);
    const fila=(t,k,u,obj,peor,d=0)=>{const [m,w]=col(k,peor),ok=obj==null?null:peor==='min'?w>=obj:w<=obj;if(ok===false)mal++;console.log(`  ${ok==null?'·':ok?'✔':'✘'} ${t}: mediana ${m.toFixed(d)} ${u} · peor ${w.toFixed(d)} ${u}${obj!=null?' (objetivo '+(peor==='min'?'≥ ':'≤ ')+obj+')':''}`);};
    fila('primera imagen','primera','ms',OBJ.primera);fila('forma definitiva, después','definitiva','ms',OBJ.definitiva);fila('tarea más larga al arrancar','tareaIni','ms',OBJ.tarea);fila('tareas de más de 200 ms al arrancar','tareas200','',null);
    fila('tarea más larga con todo listo','tarea','ms',OBJ.tarea);fila('fotogramas por segundo','fps','',OBJ.fps,'min',1);fila('posturas distintas por segundo','posturas','',OBJ.fps,'min',1);fila('mayor hueco entre fotogramas','hueco','ms',null);
    fila('toque → pintado, p95','toqueP95','ms',OBJ.toque);fila('memoria JS + ArrayBuffer','memMB','MB',null);fila('memoria de vídeo estimada (geometrías)','gpuMB','MB',null);fila('de ella, claves','kpMB','MB',null);
    console.log(`  · por fotograma: ${R[0].llamadas} llamadas de dibujo, ${R[0].triangulos} triángulos, ${R[0].vertices} vértices visibles · carga de la app ${mediana(R.map(r=>r.carga))} ms · toques medidos ${R[0].toques}`);
    const e=[...new Set(R.flatMap(r=>r.errores))];if(e.length)console.log('  errores de página:',e.slice(0,4));}
  console.log(mal?`\n✘ ${mal} objetivos sin cumplir`:'\n✔ todos los objetivos cumplidos');process.exit(mal?1:0);
})().catch(e=>{console.error(e);process.exit(2);});
