/* W9 paso 2c: centro de giro de cada segmento de la columna (VC_C) medido en su disco: a media altura del disco y a una fracción de su
   profundidad desde el borde posterior (en el plano medio, |x| < 6 mm). Fracciones en data/rom_ajustes.json → columna (lumbar 0,40,
   Kapandji III p. 32: el eje pasa por el centro del núcleo; torácica 0,55, sin cita: «por delante del núcleo»; cervical (C2-C3 … C7-T1) 0,50, sin cita). Escribe columna.centros
   ({m,f}: segmento → [y, z] en mm) en data/rom_ajustes.json.
     python -m http.server 8935      (en la carpeta de la app)
     node tools/columna/centros.js http://localhost:8935/index.html [--comprobar 0.2]
   --comprobar f: solo mide con la fracción f y lo compara con lo guardado (sin escribir). */
const {chromium}=require('playwright'),fs=require('fs'),path=require('path');
const URL=process.argv[2],CF=process.argv.indexOf('--comprobar')>0?+process.argv[process.argv.indexOf('--comprobar')+1]:null;
const RA=path.join(__dirname,'..','..','data','rom_ajustes.json'),J=JSON.parse(fs.readFileSync(RA,'utf8'));
const C=J.columna||{};const FL=CF!=null?CF:C.fraccion_lumbar,FT=CF!=null?CF:C.fraccion_toracica,FC=CF!=null?CF:C.fraccion_cervical;
const LUMB=['L5-S1','L4-L5','L3-L4','L2-L3','L1-L2','T12-L1'];
(async()=>{const b=await chromium.launch({args:['--use-angle=d3d11','--ignore-gpu-blocklist','--enable-gpu']}),out={};
 for(const cu of ['m','f']){const p=await (await b.newContext({viewport:{width:900,height:900},serviceWorkers:'block'})).newPage();
  await p.goto(URL+'?qa');await p.waitForFunction(()=>window.__qa&&__qa.ready,null,{timeout:180000,polling:500});const ev=s=>p.evaluate(s=>__qa.ev(s),s);
  await ev(`autoHR=false;setBody('${cu}');(async()=>{for(const k of ['oseo','articular'])await loadSys(k);if('${cu}'==='f')for(const k of ['oseo','articular'])await loadFemOvr(k);0})()`);await new Promise(r=>setTimeout(r,6000));
  out[cu]=JSON.parse(await ev(`(()=>{const o={};for(const m of meshes){const c=m.userData.c;if(!c||!sexOk(m.userData.sys))continue;const r=/^Intervertebral disc ([CTL]\\d+-[CTLS]\\d+)$/.exec(c.en);if(!r)continue;
    const A=m.userData.rest||m.geometry.attributes.position.array;let y0=1e9,y1=-1e9;const S=[];for(let i=0;i<A.length;i+=3){if(Math.abs(A[i])<0.006)S.push([A[i+1],A[i+2]]);}
    /* a media altura: la cuerda del disco en el plano medio; altura media de los puntos y extremos en z de los que están a ±2 mm de ella */
    let ym=0;for(const s of S)ym+=s[0];ym/=S.length;const B=S.filter(s=>Math.abs(s[0]-ym)<0.002);let zp=1e9,za=-1e9;for(const s of B){if(s[1]<zp)zp=s[1];if(s[1]>za)za=s[1];}
    o[r[1]]={y:ym*1000,zp:zp*1000,za:za*1000};}return JSON.stringify(o);})()`));}
 await b.close();
 const res={m:{},f:{}};for(const cu of ['m','f'])for(const k in out[cu]){const d=out[cu][k],f=LUMB.includes(k)?FL:k[0]==='C'?FC:FT;res[cu][k]=[+d.y.toFixed(1),+(d.zp+(d.za-d.zp)*f).toFixed(1)];}
 if(CF!=null){const V=C.centros_20||null;console.log(JSON.stringify({fraccion:CF,medido:res,profundidad:out},null,0));return;}
 /* --cervical: escribe solo los discos cervicales y conserva los demás centros */
 if(process.argv.includes('--cervical'))for(const cu of ['m','f'])for(const k in res[cu])if(k[0]!=='C')res[cu][k]=C.centros[cu][k];
 C.centros=res;J.columna=C;fs.writeFileSync(RA,JSON.stringify(J,null,1)+'\n');console.log('escrito columna.centros',JSON.stringify(res));})().catch(e=>{console.error(e);process.exit(1);});
