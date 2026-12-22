// B12.3 · vuelca (mm, mundo) las piezas del aparato digestivo del atlas que usa la escena de digestión. Uso: servidor en el puerto dado y NODE_PATH=<node_modules con playwright> node tools/neuro/volcar_digestion.js <puerto> <salida.json>
//   NODE_PATH=<node_modules con playwright> node tools/neuro/volcar_oido.js <puerto> <salida.json>
const {chromium}=require('playwright');const fs=require('fs');
const IDS=["n16","n17","n38","n39","n3522","n13","n14","n3493","n3494","n3495","n3496","n3497","n3498","n3499","n3503","n3504","n3505","n3506","xRect","xAnal","n3521","n3597","n3593","n3594","n3520","n3515","n3516","n3517","n3518","n3573","n3575","n3500","n3501","n3502","n3480"];
(async()=>{const b=await chromium.launch({args:['--use-angle=d3d11','--ignore-gpu-blocklist','--enable-gpu']});const p=await b.newPage({viewport:{width:1000,height:700}});
 await p.goto(`http://localhost:${process.argv[2]||9010}/index.html?qa`);await p.waitForFunction(()=>window.__qa&&__qa.ready&&__corpus.meshes.length>500,null,{timeout:180000});
 const w=ms=>new Promise(r=>setTimeout(r,ms));const ev=s=>p.evaluate(s=>__qa.ev(s),s);
 for(const k of ["digestivo","oseo","respiratorio"])await ev(`loadSys('${k}')`);await w(9000);
 const r=await ev(`JSON.stringify((()=>{const o={};for(const id of ${JSON.stringify(IDS)}){const m=byId[id];if(!m||!m.geometry||!m.geometry.attributes.position){o[id]=null;continue;}m.updateMatrixWorld(true);const P=m.geometry.attributes.position.array,e=m.matrixWorld.elements,V=[];for(let i=0;i<P.length;i+=3){const x=P[i],y=P[i+1],z=P[i+2];V.push(+((e[0]*x+e[4]*y+e[8]*z+e[12])*1000).toFixed(2),+((e[1]*x+e[5]*y+e[9]*z+e[13])*1000).toFixed(2),+((e[2]*x+e[6]*y+e[10]*z+e[14])*1000).toFixed(2));}
  o[id]={n:CAT[id][1],s:CAT[id][5],v:V,i:m.geometry.index?Array.from(m.geometry.index.array):null};}return o;})())`);
 const o=JSON.parse(r);fs.writeFileSync(process.argv[3],r);console.log(Object.entries(o).map(([k,v])=>k+':'+(v?v.v.length/3:'NO')).join(' '));await b.close();})();
