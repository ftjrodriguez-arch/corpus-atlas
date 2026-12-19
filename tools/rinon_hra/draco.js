// Comprime con Draco un GLB plano. Uso: NM=<node_modules> node tools/rinon_hra/draco.js ENTRADA.glb SALIDA.glb
const {createRequire}=require('module');const rq=createRequire(process.env.NM+'/x.js');
const {NodeIO}=rq('@gltf-transform/core');const {KHRDracoMeshCompression}=rq('@gltf-transform/extensions');const draco3d=rq('draco3dgltf');
(async()=>{
const io=new NodeIO().registerExtensions([KHRDracoMeshCompression]).registerDependencies({'draco3d.decoder':await draco3d.createDecoderModule(),'draco3d.encoder':await draco3d.createEncoderModule()});
const doc=await io.read(process.argv[2]);
// sin normales ni colores (la web las recalcula): menos peso
for(const m of doc.getRoot().listMeshes())for(const p of m.listPrimitives())for(const s of ['NORMAL','COLOR_0','TEXCOORD_0'])if(p.getAttribute(s))p.setAttribute(s,null);
doc.createExtension(KHRDracoMeshCompression).setRequired(true).setEncoderOptions({method:KHRDracoMeshCompression.EncoderMethod.EDGEBREAKER,quantizePosition:14});
await io.write(process.argv[3],doc);console.log('ok');
})();
