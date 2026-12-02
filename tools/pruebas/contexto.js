/* Pérdida y recuperación del contexto WebGL con las posturas en la GPU a la vista (marcha y sentadilla).
   Las claves subidas no guardan sus datos en la CPU: al perder el contexto se descartan y se calculan otra vez (kpLost). Comprueba que
   después se vuelve a dibujar con claves, sin errores de WebGL ni de three.js, y que la figura se ve (píxeles distintos del fondo).

     node contexto.js http://localhost:8765/index.html

   Sale con 0 si todo está bien, 1 si algo falla y 2 si no puede terminar. CORPUS_GPU=1 usa la tarjeta gráfica. */
const {abrir,preparar,espera}=require('./comun_mov.js');
const URL=process.argv[2];if(!URL){console.log('Uso: node contexto.js URL');process.exit(2);}
const figura=async p=>p.evaluate(async()=>{/* píxeles de la imagen (__qa.render) que no son del fondo */const u=__qa.render(),im=new Image();await new Promise(r=>{im.onload=r;im.src=u;});
  const c=document.createElement('canvas');c.width=im.width;c.height=im.height;const x=c.getContext('2d');x.drawImage(im,0,0);const d=x.getImageData(0,0,c.width,c.height).data;let n=0;
  for(let i=0;i<d.length;i+=4)if(Math.abs(d[i]-d[0])+Math.abs(d[i+1]-d[1])+Math.abs(d[i+2]-d[2])>40)n++;return n/(d.length/4);});
(async()=>{let mal=0;for(const MOV of ['setGait(true)','setSq(true)']){const P=await abrir(URL,{vista:{width:480,height:640}}),{ev,p}=P;
  try{await preparar(P,{cuerpo:'m'});const cons=[];p.on('console',m=>{if(m.type()==='error'||m.type()==='warning')cons.push(m.text().slice(0,160));});
    await ev(MOV+';0');let ok=false;for(let k=0;k<240&&!ok;k++){await espera(500);ok=await ev("!!(KP.trk&&KP.trk.done&&KP.show)");}
    if(!ok){console.log(`✘ ${MOV}: no llegó a dibujar con claves`);mal=1;continue;}const f0=await figura(p);
    await ev("window.__LC=renderer.getContext().getExtension('WEBGL_lose_context');__LC.loseContext();0");await espera(1500);await ev("__LC.restoreContext();0");
    let de=false;for(let k=0;k<240&&!de;k++){await espera(500);de=await ev("!!(KP.trk&&KP.trk.done&&KP.show)");}
    await espera(1500);const st=JSON.parse(await ev("JSON.stringify({ok:KP.ok,fail:KP.stats.fail,perdido:renderer.getContext().isContextLost(),err:renderer.getContext().getError()})"));const f1=await figura(p);
    await ev("gait.play=false;SQ.play=false;0");await espera(1500);const f2=await figura(p);const err2=await ev("renderer.getContext().getError()");
    const malos=cons.filter(t=>/Unsupported buffer|INVALID|bufferData/.test(t));
    const bien=de&&st.ok&&!st.fail&&!st.perdido&&!st.err&&!err2&&!malos.length&&!P.errores.length&&f0>0.005&&f1>f0*0.5&&f2>f0*0.5;
    console.log(`${bien?'✔':'✘'} ${MOV}: claves otra vez ${de} · figura antes ${(f0*100).toFixed(1)} %, después ${(f1*100).toFixed(1)} %, parada ${(f2*100).toFixed(1)} % · ${JSON.stringify(st)}${malos.length?' · consola: '+malos.slice(0,3).join(' | '):''}${P.errores.length?' · errores: '+P.errores.slice(0,3).join(' | '):''}`);
    if(!bien)mal=1;}finally{await P.b.close();}}process.exit(mal);})().catch(e=>{console.error(e);process.exit(2);});
