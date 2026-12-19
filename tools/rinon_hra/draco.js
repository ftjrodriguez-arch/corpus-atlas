// Comprime con Draco un GLB plano. Uso: NM=<node_modules> node tools/rinon_hra/draco.js ENTRADA.glb SALIDA.glb [solo-nuevas]
const {createRequire}=require('module');const rq=createRequire(process.env.NM+'/x.js');
const {NodeIO}=rq('@gltf-transform/core');const {KHRDracoMeshCompression}=rq('@gltf-transform/extensions');const draco3d=rq('draco3dgltf');
(async()=>{
const io=new NodeIO().registerExtensions([KHRDracoMeshCompression]).registerDependencies({'draco3d.decoder':await draco3d.createDecoderModule(),'draco3d.encoder':await draco3d.createEncoderModule()});
const doc=await io.read(process.argv[2]);
if(process.argv[4]==='solo-nuevas')for(const n of doc.getRoot().listNodes())if(!/^h\d+$/.test(n.getName())){const m=n.getMesh();doc.getRoot().listScenes()[0].removeChild(n);n.dispose();if(m)m.dispose();}  // solo las piezas nuevas (h…)
doc.getRoot().listAccessors().forEach(a=>{if(a.listParents().filter(x=>x.propertyType!=='Root').length===0)a.dispose();});
// sin normales ni colores (la web las recalcula): menos peso
for(const m of doc.getRoot().listMeshes())for(const p of m.listPrimitives())for(const s of ['NORMAL','COLOR_0','TEXCOORD_0'])if(p.getAttribute(s))p.setAttribute(s,null);
doc.createExtension(KHRDracoMeshCompression).setRequired(true).setEncoderOptions({method:KHRDracoMeshCompression.EncoderMethod.EDGEBREAKER,quantizePosition:14});
await io.write(process.argv[3],doc);console.log('ok');
})();
