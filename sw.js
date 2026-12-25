/* Corpus — service worker: app instalable que funciona sin conexión.
   V  = versión de la aplicación (página, librerías y datos JSON): cambia en cada publicación.
   MV = versión de los modelos 3D (m2/, hr/, draco/): cambiarla solo cuando cambien las mallas,
        así una actualización de la app no obliga a volver a descargar ~50 MB. */
const V='corpus-v180';
const MV='4';
const SHELL='corpus-shell-'+V, MODELS='corpus-models-'+MV;
const CORE=['./','index.html','manifest.webmanifest','icons/icon.svg','icons/icon-192.png','icons/icon-512.png','icons/maskable-512.png',
 'lib/three.min.js','lib/GLTFLoader.js','lib/RoomEnvironment.js','lib/DRACOLoader.js',
 'data/catalog.json','data/info.json','data/rig.json','data/lessons.json','data/extras.json','data/fem.json','data/cases.json','data/glossary.json','data/organs.json','data/i18n.json','data/skinvox.json',
 'data/info_en.json','data/lessons_en.json','data/cases_en.json','data/nuevos.json','data/seam.json','data/bio.json','data/rc.json','data/variants.json','data/rom_ajustes.json','data/protocols.json','data/constantes.json','data/artic.json','data/explica.json','data/cartilago.json','data/tendones.json','data/prep_m.bin','data/prep_f.bin','data/heart_hra.glb','data/hra14.glb','data/rinon_hra.glb','data/rinon_hra_f.glb','data/oido_nih.glb','data/ileon.glb','data/ileon_hr.glb','data/heart_hra_hide.json','micro/acino.html','micro/acino.bin','micro/embrion.html','micro/embrion.glb','fonts/fonts.css','fonts/jetbrains-mono-latin-500-normal.woff2','fonts/jetbrains-mono-latin-600-normal.woff2','fonts/jetbrains-mono-latin-ext-500-normal.woff2','fonts/jetbrains-mono-latin-ext-600-normal.woff2','fonts/public-sans-latin-400-normal.woff2','fonts/public-sans-latin-500-normal.woff2','fonts/public-sans-latin-600-normal.woff2','fonts/public-sans-latin-700-normal.woff2','fonts/public-sans-latin-ext-400-normal.woff2','fonts/public-sans-latin-ext-500-normal.woff2','fonts/public-sans-latin-ext-600-normal.woff2','fonts/public-sans-latin-ext-700-normal.woff2','fonts/spectral-latin-400-italic.woff2','fonts/spectral-latin-500-italic.woff2','fonts/spectral-latin-500-normal.woff2','fonts/spectral-latin-600-normal.woff2','fonts/spectral-latin-ext-400-italic.woff2','fonts/spectral-latin-ext-500-italic.woff2','fonts/spectral-latin-ext-500-normal.woff2','fonts/spectral-latin-ext-600-normal.woff2','data/medula.glb','data/vias.glb','data/vias.json','data/retina.glb','data/retina.json','data/calloso.glb','data/calloso.json','data/medula.json','data/willis.glb','data/neuro_k.glb','micro/neurona.html','micro/neurona.glb','micro/neurona.json','micro/sinapsis.html','micro/sinapsis.glb','micro/sinapsis.json','micro/contraccion.html','micro/contraccion.glb','micro/contraccion.json','micro/nefrona.html','micro/nefrona.glb','micro/nefrona.json','micro/audicion.html','micro/audicion.glb','micro/audicion.json','micro/digestion.glb','micro/digestion.html','micro/digestion.json','micro/osteona.html','micro/osteona.glb','micro/osteona.json','micro/broncoscopia.html','micro/broncoscopia.glb','micro/broncoscopia.json','img/explorar/neurona.webp','img/explorar/sinapsis.webp','img/explorar/medula.webp','img/explorar/willis.webp','img/explorar/pares.webp','img/explorar/vias.webp','img/explorar/encefalo.webp','img/explorar/calloso.webp','img/explorar/vision.webp','img/explorar/audicion.webp','img/explorar/disecar_corazon.webp','img/explorar/disecar_cerebro.webp','img/explorar/disecar_sinapsis.webp','img/explorar/disecar_rinon.webp','img/explorar/disecar_pulmones.webp','img/explorar/disecar_higado.webp','img/explorar/corazon.webp','img/explorar/nefrona.webp','img/explorar/digestion.webp','img/explorar/broncoscopia.webp','img/explorar/acino.webp','img/explorar/contraccion.webp','img/explorar/osteona.webp','img/explorar/embrion.webp','img/explorar/art_hombro.webp','img/explorar/art_codo.webp','img/explorar/art_muneca.webp','img/explorar/art_dedos.webp','img/explorar/art_pulgar.webp','img/explorar/art_cadera.webp','img/explorar/art_rodilla.webp','img/explorar/art_tobillo.webp','img/explorar/art_dedospie.webp','img/explorar/art_cervical.webp','img/explorar/art_torax.webp','img/explorar/art_lumbar.webp','img/explorar/art_pelvis.webp','img/explorar/art_atm.webp','img/explorar/ex_mano_flexores.webp','img/explorar/ex_rodilla_flexoext.webp','img/explorar/ex_tobillo_plantar.webp','data/corazon.glb','data/corazon.json','img/explorar/disecar_columna.webp'];
const MODEL_CORE=['draco/draco_wasm_wrapper.js','draco/draco_decoder.wasm','draco/draco_decoder.js','m2/oseo.txt','m2/muscular.txt'];
self.addEventListener('install',e=>{e.waitUntil(Promise.all([
  /* cache:'reload' salta la caché HTTP del navegador: cada versión guarda las librerías y los datos recién descargados */
  /* si falta algún archivo del núcleo (descarga interrumpida), la instalación falla y sigue mandando la versión anterior completa:
     antes se activaba igualmente, borraba la caché antigua y la app podía quedarse sin una librería hasta volver a tener red */
  caches.open(SHELL).then(c=>Promise.all(CORE.map(u=>c.add(new Request(u,{cache:'reload'})).then(()=>0,()=>1))).then(f=>{if(f.some(x=>x))throw new Error('descarga incompleta');})),
  caches.open(MODELS).then(c=>Promise.all(MODEL_CORE.map(u=>c.match(u).then(h=>h||c.add(u).catch(()=>{})))))
 ]).then(()=>self.skipWaiting()));});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==SHELL&&k!==MODELS&&(k.startsWith('corpus-shell-')||k.startsWith('corpus-models-'))).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));});
const isModel=p=>/\/(m2|hr|draco)\//.test(p);
self.addEventListener('fetch',e=>{
  const r=e.request;if(r.method!=='GET')return;
  const u=new URL(r.url);
  if(/(^|\.)goatcounter\.com$|(^|\.)zgo\.at$/.test(u.hostname))return; /* estadísticas: siempre a la red, nunca a la caché */
  if(/\/sw\.js$/.test(u.pathname))return; /* la comprobación de versión nueva va siempre a la red */
  if(r.mode==='navigate'){const isApp=/^(index\.html)?$/.test(u.pathname.slice(new URL(self.registration.scope).pathname.length));/* solo la página de la app: trailers/index.html también acaba en index.html y ocupaba su sitio en la caché */e.respondWith(fetch(r).then(res=>{if(isApp&&res.ok){const cp=res.clone();caches.open(SHELL).then(c=>c.put('index.html',cp));}else if(res.ok){const cp=res.clone();caches.open(SHELL).then(c=>c.put(r,cp));}return res;}).catch(()=>isApp?caches.match('index.html',{ignoreSearch:true}):caches.match(r,{ignoreSearch:true}).then(h=>h||caches.match('index.html',{ignoreSearch:true}))));return;}
  const store=isModel(u.pathname)?MODELS:SHELL;
  e.respondWith(caches.match(r,{ignoreSearch:u.origin===location.origin}).then(hit=>hit||fetch(r).then(res=>{
    if(res&&(res.ok||res.type==='opaque')){const cp=res.clone();caches.open(store).then(c=>c.put(r,cp));}
    return res;})));
});
/* Descarga completa en segundo plano: la página envía la lista y el SW la guarda informando del progreso */
self.addEventListener('message',e=>{const d=e.data||{};if(d.type!=='download')return;
  const post=m=>self.clients.matchAll().then(cs=>cs.forEach(c=>c.postMessage(m)));
  e.waitUntil((async()=>{const c=await caches.open(MODELS);const q=d.files.slice();let n=0,fail=0;const tot=q.length;
    const work=async()=>{while(q.length){const f=q.shift();try{if(!(await c.match(f))){const r=await fetch(f,{cache:'reload'});if(r.ok)await c.put(f,r);else fail++;}}catch(err){fail++;}n++;post({type:'dl-progress',n,tot});}};
    await Promise.all([work(),work(),work(),work()]);post({type:'dl-done',n,tot,fail});})());});
