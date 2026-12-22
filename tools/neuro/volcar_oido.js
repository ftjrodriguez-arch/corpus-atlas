// B12.6 · vuelca (mm, mundo) las piezas del oído derecho del atlas que usa la escena de audición. Uso: servidor en el puerto dado y
//   NODE_PATH=<node_modules con playwright> node tools/neuro/volcar_oido.js <puerto> <salida.json>
const {chromium}=require('playwright');const fs=require('fs');
const IDS=['n18','n19','n20','n3281','n3288','x28','x26','n3083','n3084','n3087','n3080','n3283','n3285','h46','h48','h50','n8','n3615','n3619','n3620','n3621','n3624','n3629','n3631','n3633','n3618','n3408','n3411','n3354','n3002','n3020'];
(async()=>{const b=await chromium.launch({args:['--use-angle=d3d11','--ignore-gpu-blocklist','--enable-gpu']});const p=await b.newPage({viewport:{width:1000,height:700}});
 await p.goto(`http://localhost:${process.argv[2]||9010}/index.html?qa`);await p.waitForFunction(()=>window.__qa&&__qa.ready&&__corpus.meshes.length>500,null,{timeout:180000});
 const w=ms=>new Promise(r=>setTimeout(r,ms));const ev=s=>p.evaluate(s=>__qa.ev(s),s);
 for(const k of ['oseo','nervioso_central','nervioso_periferico','piel','muscular'])await ev(`loadSys('${k}')`);await w(9000);
 await ev("hra14Load()");await w(5000);await ev("loadHR('cabeza')");try{await p.waitForFunction(()=>__qa.ev("HR.cabeza.state")==='loaded',null,{timeout:120000});}catch(e){}await w(3000);await ev("hra14Apply()");await w(2000);
 const r=await ev(`JSON.stringify((()=>{const o={};for(const id of ${JSON.stringify(IDS)}){const m=byId[id];if(!m||!m.geometry||!m.geometry.attributes.position){o[id]=null;continue;}m.updateMatrixWorld(true);const P=m.geometry.attributes.position.array,e=m.matrixWorld.elements,V=[];for(let i=0;i<P.length;i+=3){const x=P[i],y=P[i+1],z=P[i+2];V.push(+((e[0]*x+e[4]*y+e[8]*z+e[12])*1000).toFixed(2),+((e[1]*x+e[5]*y+e[9]*z+e[13])*1000).toFixed(2),+((e[2]*x+e[6]*y+e[10]*z+e[14])*1000).toFixed(2));}
  o[id]={n:CAT[id][1],s:CAT[id][5],v:V,i:m.geometry.index?Array.from(m.geometry.index.array):null};}return o;})())`);
 const o=JSON.parse(r);fs.writeFileSync(process.argv[3],r);console.log(Object.entries(o).map(([k,v])=>k+':'+(v?v.v.length/3:'NO')).join(' '));await b.close();})();
