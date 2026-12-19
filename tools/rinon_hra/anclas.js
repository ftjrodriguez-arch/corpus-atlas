// Vuelca a JSON las mallas del atlas (m2/*.txt, GLB Draco en base64) de los ids pedidos, para usarlas de anclas.
// Uso: NM=<carpeta node_modules con @gltf-transform y draco3dgltf> node tools/rinon_hra/anclas.js SALIDA.json id1,id2 archivo1,archivo2
const {createRequire}=require('module');const fs=require('fs');
const rq=createRequire(process.env.NM+'/x.js');
const {NodeIO}=rq('@gltf-transform/core');const {KHRDracoMeshCompression}=rq('@gltf-transform/extensions');const draco3d=rq('draco3dgltf');
(async()=>{
const io=new NodeIO().registerExtensions([KHRDracoMeshCompression]).registerDependencies({'draco3d.decoder':await draco3d.createDecoderModule()});
const want=new Set(process.argv[3].split(','));const out={};
for(const f of process.argv[4].split(',')){
 const buf=Buffer.from(fs.readFileSync(f,'utf8').trim(),'base64');const doc=await io.readBinary(new Uint8Array(buf));
 for(const n of doc.getRoot().listNodes()){const m=n.getMesh();if(!m||!want.has(n.getName()))continue;
  const P=[],I=[];let off=0;for(const p of m.listPrimitives()){const a=p.getAttribute('POSITION');const A=a.getArray();for(let i=0;i<A.length;i++)P.push(A[i]);
   const ix=p.getIndices().getArray();for(let i=0;i<ix.length;i++)I.push(ix[i]+off);off+=a.getCount();}
  out[n.getName()]={f,pos:P,idx:I};}}
fs.writeFileSync(process.argv[2],JSON.stringify(out));console.log(Object.keys(out).map(k=>k+':'+out[k].pos.length/3).join(' '));
})();
