/* Lleva a data/ las zonas de zonas.json (nuevas, clave «insercion» de nuevos.json) y calcaneo.json (corregidas, clave «cam»), sus filas del
   catálogo y los enlaces a zonas comunes (extras.json, «oi»). Se puede repetir.   node tools/zonas/aplicar.js
   Si cambia el tamaño de nuevos.json lo pone en BG_FILES (src/51); después, node tools/fuente.js montar. */
const fs=require('fs'),path=require('path'),R=path.join(__dirname,'..','..'),J=f=>JSON.parse(fs.readFileSync(path.join(R,f),'utf8')),W=(f,t)=>fs.writeFileSync(path.join(R,f),t),aqui=f=>JSON.parse(fs.readFileSync(path.join(__dirname,f),'utf8'));
const Z=aqui('zonas.json'),C=aqui('calcaneo.json'),nu=J('data/nuevos.json'),cat=J('data/catalog.json'),ex=J('data/extras.json');
for(const z of Z){const i=nu.insercion.findIndex(x=>x.id===z.id);if(i<0)nu.insercion.push(z);else nu.insercion[i]=z;}nu.cam=C;
const o=cat.find(r=>r[0]==='n517');for(const z of Z){if(!cat.some(r=>r[0]===z.id))cat.splice(cat.map(r=>r[4]).lastIndexOf('insercion')+1,0,[z.id,o[1],o[2],o[3],'insercion',+z.id.slice(1)%2?'izquierdo':'derecho','origen']);ex.reg[z.id]=ex.reg.n517;}
/* zonas: músculo → zonas que comparte (nombre del conjunto o id). Flexor corto del hállux: las dos cabezas nacen de un vientre común (Gray, hoja 681),
   y sus orígenes están guardados con el nombre de la lateral. apoyo: lo que se enseña junto a las zonas */
ex.oi={zonas:{'Iliacus muscle':['Iliopsoas muscle'],'Psoas major':['Iliopsoas muscle'],'Soleus muscle':['Triceps surae muscle'],'Lateral head of gastrocnemius':['Triceps surae muscle'],'Medial head of gastrocnemius':['Triceps surae muscle'],'Medial head of flexor hallucis brevis':['n541','n601','n860','n909']},apoyo:{'Gluteus maximus muscle':['Sacrotuberous ligament']}};
for(const [m,l] of Object.entries(ex.oi.zonas))for(const n of [m,...l])if(!cat.some(r=>r[1]===n||r[0]===n))throw new Error('no existe '+n);
const t=JSON.stringify(nu),b=Buffer.byteLength(t);W('data/nuevos.json',t);W('data/catalog.json',JSON.stringify(cat));W('data/extras.json',JSON.stringify(ex));
const f='src/51-interfaz-barras-y-descarga.js',s=fs.readFileSync(path.join(R,f),'utf8'),n=s.replace(/\["data\/nuevos\.json",\d+\]/,'["data/nuevos.json",'+b+']');if(n!==s)W(f,n);console.log('nuevos.json',b,'bytes');
