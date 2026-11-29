/* Lleva a data/nuevos.json las piezas modeladas (formato v3, ver nuevosGeo en index.html).
   Uso: node empaquetar.js <salida.json> <sistema> [data/nuevos.json]
   Cada pieza {id:{p:[x,y,z…] en metros, i:[…]}} se guarda como {id,o,p,i,w}: posiciones en pasos de q·1e-5 m, el primer vértice
   en «o» y los demás como diferencias Int16 en «p»; los índices, también como diferencias, en «i» (w = bytes por índice).
   Si el id ya existe en el sistema, sustituye su malla en el mismo lugar; si no, la añade al final. */
const fs=require('fs');const [,,src,sys,dst='data/nuevos.json']=process.argv;
const N=JSON.parse(fs.readFileSync(dst,'utf8')),S=JSON.parse(fs.readFileSync(src,'utf8')),sc=N.q*1e-5;
const b64=a=>Buffer.from(a.buffer,a.byteOffset,a.byteLength).toString('base64');
N[sys]=N[sys]||[];
for(const id in S){const P=S[id].p.map(v=>Math.round(v/sc)),I=S[id].i,n=P.length/3;
  const d=new Int16Array(n*3);for(let v=1;v<n;v++)for(let k=0;k<3;k++){const x=P[v*3+k]-P[v*3-3+k];if(Math.abs(x)>32767)throw new Error(id+': salto demasiado grande');d[v*3+k]=x;}
  let w=2;const di=I.map((x,k)=>x-(k?I[k-1]:0));if(di.some(x=>Math.abs(x)>32767))w=4;
  const q={id,o:P.slice(0,3),p:b64(d),i:b64(w===4?Int32Array.from(di):Int16Array.from(di)),w};
  for(const k in N)if(Array.isArray(N[k])&&k!==sys&&N[k].some(x=>x.id===id))throw new Error(id+' ya está en '+k);
  const j=N[sys].findIndex(x=>x.id===id);if(j>=0){if(N[sys][j].f)q.f=N[sys][j].f;N[sys][j]=q;}else N[sys].push(q);
  console.log(id,j>=0?'sustituida':'añadida',n,'vértices',I.length/3,'triángulos');}
fs.writeFileSync(dst,JSON.stringify(N));console.log(dst,fs.statSync(dst).size,'bytes (actualizar BG_FILES en index.html)');
