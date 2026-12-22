/* Banco de ensayo de pesos: mide un músculo con sus pesos actuales y con variantes, sin tocar la app.
   Uso: node deformidad_prueba.js URL m|f R|L 'articulación:movimiento:fracción:ids;…'   (variantes: suavizado de los pesos en 3, 6, 12 y 20 mm) */
const {abrir,preparar}=require('./comun_mov.js'),fs=require('fs'),path=require('path');const [,,URL,CU='m',LA='R',CASOS]=process.argv;
const COD=eval(/const COD=(`[\s\S]*?__def=[\s\S]*?\}\)\(\);0`);/.exec(fs.readFileSync(path.join(__dirname,'deformidad.js'),'utf8'))[1]);
(async()=>{const S=await abrir(URL,{vista:{width:600,height:600}});await preparar(S,{cuerpo:CU,lado:LA});await S.ev(COD);
 for(const c of CASOS.split(';')){const [j,mv,f,ids]=c.split(':');console.log('## '+c);console.log(await S.ev(`(()=>{const ids='${ids}'.split(',');KP.on=false;const pon=()=>{curJ=ROM.find(x=>x.id==='${j}');curM=curJ.moves[${mv}];angle=curM.max*${f};MUS_HQ=true;MUS_PREV='#';try{applyPose();}finally{MUS_HQ=false;}clearTimeout(MUS_T);const r=__def();return ids.map(i=>r.find(x=>x.id===i));};
  const M=ids.map(i=>meshes.find(m=>m.userData.c&&m.userData.c.id===i&&m.userData.rest)),b=pon(),out=ids.map((i,k)=>b[k]?b[k].n+' '+i+'\\n   actual    '+['est','apl','vol','pli'].map(q=>q+' '+b[k][q]).join('  ')+'   pesos: '+Object.entries(M[k].userData.W).filter(e=>e[1]).map(e=>{let a=9,z=-9;for(const v of e[1]){if(v<a)a=v;if(v>z)z=v;}return e[0]+' '+a.toFixed(2)+'–'+z.toFixed(2);}).join(', '):i+' no está');
  const W0=M.map(m=>m&&{...m.userData.W});for(const L of [.003,.006,.012,.02]){M.forEach((m,k)=>{if(!m)return;for(const q in W0[k])if(W0[k][q])m.userData.W[q]=frxSmooth(m,W0[k][q],L)||m.userData.W[q];});const r=pon();ids.forEach((i,k)=>{if(r[k])out[k]+='\\n   suave '+(L*1000)+' mm  '+['est','apl','vol','pli'].map(q=>q+' '+r[k][q]).join('  ');});}
  M.forEach((m,k)=>{if(m)m.userData.W=W0[k];});return out.join('\\n');})()`));}
 await S.b.close();process.exit(0);})().catch(e=>{console.error(e);process.exit(2);});
