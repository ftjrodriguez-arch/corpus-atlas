// Lee y reescribe mallas sueltas de un txt del atlas (GLB Draco en base64) SIN recodificar las demás (conserva su orden de vértices).
//   extraer:  node malla_txt.js extraer ARCHIVO.txt id1,id2 SALIDA.json     -> {id:{pos,idx,col}}
//   aplicar:  node malla_txt.js aplicar ARCHIVO.txt ENTRADA.json            -> sustituye esos ids (misma clave) por la malla nueva
// La malla nueva se codifica con Draco como un GLB aparte y su bufferView se trasplanta al archivo.
const {createRequire}=require('module');const fs=require('fs');const rq=createRequire(process.env.NM+'/x.js');
const {NodeIO,Document}=rq('@gltf-transform/core');const {KHRDracoMeshCompression}=rq('@gltf-transform/extensions');const draco3d=rq('draco3dgltf');
const unb64=f=>Buffer.from(fs.readFileSync(f,'utf8').trim(),'base64');
function glb(g){const jl=g.readUInt32LE(12);const J=JSON.parse(g.slice(20,20+jl).toString('utf8'));const bo=20+jl;const bl=g.readUInt32LE(bo);return {J,BIN:g.slice(bo+8,bo+8+bl)};}
(async()=>{
const io=new NodeIO().registerExtensions([KHRDracoMeshCompression]).registerDependencies({'draco3d.decoder':await draco3d.createDecoderModule(),'draco3d.encoder':await draco3d.createEncoderModule()});
const [,, modo, f, a, b]=process.argv;
if(modo==='extraer'){const d=await io.readBinary(new Uint8Array(unb64(f)));const want=new Set(a.split(','));const out={};
 for(const n of d.getRoot().listNodes()){if(!want.has(n.getName())||!n.getMesh())continue;const p=n.getMesh().listPrimitives()[0];
  out[n.getName()]={pos:Array.from(p.getAttribute('POSITION').getArray()),idx:Array.from(p.getIndices().getArray()),col:Array.from(p.getAttribute('COLOR_0').getArray())};}
 fs.writeFileSync(b,JSON.stringify(out));console.log(f,Object.keys(out).map(k=>k+':'+out[k].pos.length/3).join(' '));return;}
const N=JSON.parse(fs.readFileSync(a,'utf8'));const {J,BIN}=glb(unb64(f));
const bvNuevos=[];
for(const [id,m] of Object.entries(N)){
 // 1) codificar la malla nueva como GLB aparte
 const doc=new Document();const buf=doc.createBuffer();
 const P=doc.createAccessor().setType('VEC3').setArray(new Float32Array(m.pos)).setBuffer(buf),C=doc.createAccessor().setType('VEC3').setArray(new Uint8Array(m.col)).setNormalized(true).setBuffer(buf);
 const nv=m.pos.length/3;const I=doc.createAccessor().setType('SCALAR').setArray(nv<65536?new Uint16Array(m.idx):new Uint32Array(m.idx)).setBuffer(buf);
 const prim=doc.createPrimitive().setAttribute('POSITION',P).setAttribute('COLOR_0',C).setIndices(I);const mesh=doc.createMesh(id).addPrimitive(prim);
 doc.getRoot().listScenes()[0]||doc.createScene().addChild(doc.createNode(id).setMesh(mesh));
 if(!doc.getRoot().listScenes().length){const sc=doc.createScene();sc.addChild(doc.createNode(id).setMesh(mesh));}
 doc.createExtension(KHRDracoMeshCompression).setRequired(true).setEncoderOptions({method:KHRDracoMeshCompression.EncoderMethod.SEQUENTIAL,quantizePosition:16});
 const t=glb(Buffer.from(await io.writeBinary(doc)));const tp=t.J.meshes[0].primitives[0],td=tp.extensions.KHR_draco_mesh_compression;
 const tbv=t.J.bufferViews[td.bufferView];const bytes=t.BIN.slice(tbv.byteOffset||0,(tbv.byteOffset||0)+tbv.byteLength);
 // 2) parchear el primitivo del archivo
 const ni=J.nodes.findIndex(n=>n.name===id);if(ni<0)throw new Error('no está '+id);const pr=J.meshes[J.nodes[ni].mesh].primitives[0];
 for(const k of Object.keys(pr.attributes)){const ta=t.J.accessors[tp.attributes[k]];J.accessors[pr.attributes[k]]=Object.assign({},ta);}
 J.accessors[pr.indices]=Object.assign({},t.J.accessors[tp.indices]);
 const dx=pr.extensions.KHR_draco_mesh_compression;dx.attributes=td.attributes;
 const old=dx.bufferView;J.bufferViews.push({buffer:0,byteOffset:0,byteLength:bytes.length});dx.bufferView=J.bufferViews.length-1;bvNuevos.push([dx.bufferView,bytes,old]);}
// 3) reconstruir el BIN: se descartan los bufferViews viejos de los ids cambiados y se añaden los nuevos
const rm=new Set(bvNuevos.map(x=>x[2]));const nuevoBytes=new Map(bvNuevos.map(x=>[x[0],x[1]]));
const map=new Map();let k=0;J.bufferViews.forEach((_,i)=>{if(!rm.has(i))map.set(i,k++);});
for(const m of J.meshes)for(const p of m.primitives){const d=p.extensions&&p.extensions.KHR_draco_mesh_compression;if(d)d.bufferView=map.get(d.bufferView);}
for(const ac of J.accessors)if(ac.bufferView!==undefined)ac.bufferView=map.get(ac.bufferView);
const parts=[];let off=0;const nbv=[];J.bufferViews.forEach((bv,i)=>{if(rm.has(i))return;const s=nuevoBytes.has(i)?nuevoBytes.get(i):BIN.slice(bv.byteOffset||0,(bv.byteOffset||0)+bv.byteLength);
 const o=Object.assign({},bv,{byteOffset:off,byteLength:s.length,buffer:0});nbv.push(o);parts.push(s);off+=s.length;const pad=(4-off%4)%4;if(pad){parts.push(Buffer.alloc(pad));off+=pad;}});
J.bufferViews=nbv;J.buffers[0].byteLength=off;
const jb=Buffer.from(JSON.stringify(J),'utf8');const jp=Buffer.concat([jb,Buffer.alloc((4-jb.length%4)%4,0x20)]);const nb=Buffer.concat(parts);
const H=Buffer.alloc(12);H.write('glTF',0);H.writeUInt32LE(2,4);H.writeUInt32LE(12+8+jp.length+8+nb.length,8);
const c0=Buffer.alloc(8);c0.writeUInt32LE(jp.length,0);c0.write('JSON',4);const c1=Buffer.alloc(8);c1.writeUInt32LE(nb.length,0);c1.write('BIN\0',4);
fs.writeFileSync(f,Buffer.concat([H,c0,jp,c1,nb]).toString('base64'));console.log(f,'sustituidos',Object.keys(N).join(','));
})();
