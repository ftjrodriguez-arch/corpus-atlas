// vuelca geometría (mm, mundo) de las piezas del encéfalo de hombre y mujer
const {chromium}=require('playwright');const fs=require('fs');
const url='http://localhost:8987/index.html?qa';
(async()=>{const b=await chromium.launch({args:['--use-angle=d3d11','--ignore-gpu-blocklist','--enable-gpu']});const p=await b.newPage({viewport:{width:1000,height:700}});
 await p.goto(url);await p.waitForFunction(()=>window.__qa&&__qa.ready&&__corpus.meshes.length>500,null,{timeout:180000});
 const w=ms=>new Promise(r=>setTimeout(r,ms));
 const dump=async(pref)=>p.evaluate(pref=>__qa.ev(`JSON.stringify((()=>{const o={};for(const id in CAT){const r=CAT[id];if(!/^(nervioso_central|f_nervioso)$/.test(r[4]))continue;const m=byId[id];if(!m||!m.geometry||!m.geometry.attributes.position)continue;m.updateMatrixWorld(true);const P=m.geometry.attributes.position.array,e=m.matrixWorld.elements,V=[];for(let i=0;i<P.length;i+=3){const x=P[i],y=P[i+1],z=P[i+2];V.push(+((e[0]*x+e[4]*y+e[8]*z+e[12])*1000).toFixed(2),+((e[1]*x+e[5]*y+e[9]*z+e[13])*1000).toFixed(2),+((e[2]*x+e[6]*y+e[10]*z+e[14])*1000).toFixed(2));}
   o[id]={n:r[1],e:r[2],s:r[5],v:V,i:m.geometry.index?Array.from(m.geometry.index.array):null,hid:hiddenIds.has(id)};}return o;})())`),pref);
 // asegurar carga del sistema nervioso_central
 await p.evaluate(()=>__qa.ev("loadSys('nervioso_central')"));await w(5000);await p.evaluate(()=>__qa.ev("loadHR('cabeza')"));await p.waitForFunction(()=>__qa.ev("HR.cabeza.state")==='loaded',null,{timeout:180000});await w(3000);
 const M=JSON.parse(await dump('n'));fs.writeFileSync(process.argv[2]+'/hombre.json',JSON.stringify(M));console.log('hombre',Object.keys(M).length);
 await p.evaluate(()=>__qa.ev("setBody('vh')"));await w(5000);await p.evaluate(()=>__qa.ev("SYS.f_nervioso.on=true;loadSys('f_nervioso')"));await p.waitForFunction(()=>__qa.ev("SYS.f_nervioso.state")==='loaded',null,{timeout:180000});await w(3000);
 const F=JSON.parse(await dump('f'));fs.writeFileSync(process.argv[2]+'/mujer.json',JSON.stringify(F));console.log('mujer',Object.keys(F).length);
 await b.close();})();
