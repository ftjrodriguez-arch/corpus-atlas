// Comprueba que la app no falla si data/rinon_hra*.glb no carga (sin conexión en la primera visita): se queda con el respaldo de los txt.
// Uso: NODE_PATH=<node_modules con playwright> node tools/rinon_hra/sin_glb.js URL
const {abrir,espera}=require(__dirname+'/../pruebas/comun_mov.js');
(async()=>{const S=await abrir(process.argv[2],{vista:{width:900,height:700}});const {p,ev,errores}=S;const cons=[];p.on('console',m=>{if(m.type()==='error')cons.push(m.text().slice(0,160));});
await p.route(/rinon_hra.*\.glb/,r=>r.abort());
for(const c of ['m','f']){await ev(`(async()=>{if(BODY!=='${c}')setBody('${c}');await loadSys('urinario');})()`);await espera(9000);
 console.log(c,await ev("JSON.stringify(['n3551','n3552','n3555','n3556'].map(i=>{const m=byId[i];return i+':'+(m?m.geometry.attributes.position.count+(m.visible?'v':'-'):'falta');}))"));}
console.log('pageerror',JSON.stringify(errores),'consola',JSON.stringify(cons));await S.b.close();})().catch(e=>{console.log('FALLO',e.message);process.exit(1)});
