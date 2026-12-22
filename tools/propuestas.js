/* Fase 1 · monta propuestas.html: la app de siempre (index.html) + las tres propuestas de diseño dentro del mismo closure.
   index.html no se toca. No lleva el bloque de app instalable (sin service worker) y guarda sus ajustes aparte («corpusP:»).
   Uso: node tools/propuestas.js   →  propuestas.html?d=a | b | c   (sin ?d, portada para elegir) */
const fs=require('fs'),path=require('path'),R=path.join(__dirname,'..'),lee=f=>fs.readFileSync(path.join(R,f),'utf8').replace(/\r\n/g,'\n');
let t=lee('index.html');const inst=lee('src/80-app-instalable.html');
if(!t.includes(inst))throw new Error('no encuentro el bloque instalable');t=t.replace(inst,()=>'</script>\n</body></html>\n');
const fin=t.lastIndexOf('})();\n</script>');if(fin<0)throw new Error('no encuentro el final del closure');
t=t.slice(0,fin)+lee('propuestas/propuestas.js')+'\n'+t.slice(fin);
t=t.split("'corpus3:'").join("'corpusP:'").replace(/<title>[^<]*<\/title>/,'<title>Corpus Atlas · propuestas de diseño</title>');
t=t.replace('<header>',()=>'<style id="ppCss">\n'+lee('propuestas/propuestas.css')+'\n</style>\n<header>');
/* antes de pintar: marca la página para que la interfaz antigua no llegue a verse */
t=t.replace('<style id="ppCss">',()=>`<script>document.body.classList.add('pp','pp-'+((/[?&]d=([abc])/.exec(location.search)||[])[1]||'x'),'pp-carga')</script><style id="ppCss">`);
if(/serviceWorker\.register/.test(t))throw new Error('queda un registro de service worker');
fs.writeFileSync(path.join(R,'propuestas.html'),t);console.log('✔ propuestas.html',Math.round(t.length/1024),'KB');
