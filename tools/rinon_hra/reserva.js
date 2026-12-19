// Sustituye en un txt del atlas (GLB Draco en base64) las mallas de los ids n3551/n3552/n3555/n3556 por las del riñón HRA
// (respaldo ligero), o las quita. Así la app no distribuye las mallas antiguas.
// Uso: NM=<node_modules> node tools/rinon_hra/reserva.js ARCHIVO.txt (REEMPLAZO.glb | quitar) [id1,id2,...]   (B2.3b lo usa también para el oído interno)
const {createRequire}=require('module');const fs=require('fs');const rq=createRequire(process.env.NM+'/x.js');
const {NodeIO}=rq('@gltf-transform/core');const {KHRDracoMeshCompression}=rq('@gltf-transform/extensions');const draco3d=rq('draco3dgltf');
(async()=>{
const io=new NodeIO().registerExtensions([KHRDracoMeshCompression]).registerDependencies({'draco3d.decoder':await draco3d.createDecoderModule(),'draco3d.encoder':await draco3d.createEncoderModule()});
const f=process.argv[2],rep=process.argv[3];const ids=new Set((process.argv[4]||'n3551,n3552,n3555,n3556').split(','));   // 4.º argumento: ids a sustituir (por defecto los del riñón)
const d=await io.readBinary(new Uint8Array(Buffer.from(fs.readFileSync(f,'utf8').trim(),'base64')));
const nuevo=rep==='quitar'?null:await io.read(rep);const N={};if(nuevo)for(const n of nuevo.getRoot().listNodes())if(n.getMesh())N[n.getName()]=n.getMesh().listPrimitives()[0];
for(const n of d.getRoot().listNodes()){if(!ids.has(n.getName()))continue;const m=n.getMesh();
 if(!nuevo){const sc=d.getRoot().listScenes()[0];sc.removeChild(n);n.dispose();m.dispose();continue;}
 const src=N[n.getName()];if(!src)throw new Error('falta '+n.getName());const p=m.listPrimitives()[0];
 const P=src.getAttribute('POSITION').getArray(),I=src.getIndices().getArray(),nv=P.length/3;
 const col=p.getAttribute('COLOR_0'),c0=col.getArray().slice(0,3);const C=new Uint8Array(nv*3);for(let i=0;i<nv;i++)C.set(c0,i*3);
 p.getAttribute('POSITION').setArray(new Float32Array(P));col.setArray(C);
 for(const s of p.listSemantics())if(!['POSITION','COLOR_0'].includes(s))p.setAttribute(s,null);
 p.getIndices().setArray(nv<65536?new Uint16Array(I):new Uint32Array(I));}
// los accesores que quedaron sin usar se limpian al escribir
d.getRoot().listAccessors().forEach(a=>{if(a.listParents().filter(x=>x.propertyType!=='Root').length===0)a.dispose();});
d.createExtension(KHRDracoMeshCompression).setRequired(true).setEncoderOptions({method:KHRDracoMeshCompression.EncoderMethod.SEQUENTIAL,quantizePosition:16,quantizeColor:8});
const out=await io.writeBinary(d);fs.writeFileSync(f,Buffer.from(out).toString('base64'));console.log(f,'ok',out.length);
})();
