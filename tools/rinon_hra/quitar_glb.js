// Quita de un txt del atlas (GLB Draco en base64) los nodos pedidos (por defecto n3551/n3552/n3555/n3556) SIN recodificar las demás mallas
// (se conserva su orden de vértices): se reescribe el JSON y se copian solo los bufferViews que quedan.
// Uso: node tools/rinon_hra/quitar_glb.js ARCHIVO.txt [id1,id2,...]
const fs=require('fs');const f=process.argv[2];const ids=new Set((process.argv[3]||'n3551,n3552,n3555,n3556').split(','));   // 3.er argumento: ids a quitar (por defecto los del riñón)
const g=Buffer.from(fs.readFileSync(f,'utf8').trim(),'base64');
const jl=g.readUInt32LE(12);const J=JSON.parse(g.slice(20,20+jl).toString('utf8'));const bo=20+jl;const bl=g.readUInt32LE(bo);const BIN=g.slice(bo+8,bo+8+bl);
const rmN=new Set(),rmM=new Set(),rmA=new Set(),rmB=new Set();
J.nodes.forEach((n,i)=>{if(ids.has(n.name)){rmN.add(i);if(n.mesh!==undefined){rmM.add(n.mesh);for(const p of J.meshes[n.mesh].primitives){for(const a of Object.values(p.attributes))rmA.add(a);if(p.indices!==undefined)rmA.add(p.indices);const d=p.extensions&&p.extensions.KHR_draco_mesh_compression;if(d)rmB.add(d.bufferView);}}}});
const map=(n,rm)=>{const m=new Map();let k=0;for(let i=0;i<n;i++)if(!rm.has(i))m.set(i,k++);return m;};
const mN=map(J.nodes.length,rmN),mM=map(J.meshes.length,rmM),mA=map(J.accessors.length,rmA),mB=map(J.bufferViews.length,rmB);
J.nodes=J.nodes.filter((_,i)=>!rmN.has(i));J.nodes.forEach(n=>{if(n.mesh!==undefined)n.mesh=mM.get(n.mesh);if(n.children)n.children=n.children.filter(c=>mN.has(c)).map(c=>mN.get(c));});
J.meshes=J.meshes.filter((_,i)=>!rmM.has(i));for(const m of J.meshes)for(const p of m.primitives){for(const k in p.attributes)p.attributes[k]=mA.get(p.attributes[k]);if(p.indices!==undefined)p.indices=mA.get(p.indices);const d=p.extensions&&p.extensions.KHR_draco_mesh_compression;if(d){d.bufferView=mB.get(d.bufferView);for(const k in d.attributes)/* ids internos de Draco: no cambian */0;}}
J.accessors=J.accessors.filter((_,i)=>!rmA.has(i));J.accessors.forEach(a=>{if(a.bufferView!==undefined)a.bufferView=mB.get(a.bufferView);});
J.scenes.forEach(s=>{s.nodes=(s.nodes||[]).filter(c=>mN.has(c)).map(c=>mN.get(c));});
const parts=[];let off=0;const bvs=J.bufferViews.filter((_,i)=>!rmB.has(i));
for(const b of bvs){const s=BIN.slice(b.byteOffset||0,(b.byteOffset||0)+b.byteLength);b.byteOffset=off;b.buffer=0;parts.push(s);off+=s.length;const pad=(4-off%4)%4;if(pad){parts.push(Buffer.alloc(pad));off+=pad;}}
J.bufferViews=bvs;J.buffers[0].byteLength=off;
const jb=Buffer.from(JSON.stringify(J),'utf8');const jp=Buffer.concat([jb,Buffer.alloc((4-jb.length%4)%4,0x20)]);const nb=Buffer.concat(parts);
const H=Buffer.alloc(12);H.write('glTF',0);H.writeUInt32LE(2,4);H.writeUInt32LE(12+8+jp.length+8+nb.length,8);
const c0=Buffer.alloc(8);c0.writeUInt32LE(jp.length,0);c0.write('JSON',4);const c1=Buffer.alloc(8);c1.writeUInt32LE(nb.length,0);c1.write('BIN\0',4);
fs.writeFileSync(f,Buffer.concat([H,c0,jp,c1,nb]).toString('base64'));console.log(f,'quitados',[...rmN].length,'nodos;',g.length,'->',12+8+jp.length+8+nb.length,'bytes');
