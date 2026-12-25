// Partes comunes de las pruebas de módulos.
// base(arg, defecto): dirección sin «/index.html» ni barra final; así cada prueba acepta las dos formas.
// entrar(p): sale de la portada del diseño «Sala» y entra en «Explorar», como hace el usuario. En la portada el modelo
//   gira solo y el primer toque la cierra (y con ella la escena abierta), así que medir ahí da fallos falsos.
const base=(arg,def)=>(arg||def).replace(/\/index\.html$/,'').replace(/\/$/,'');
async function entrar(p){
  if(!await p.evaluate(()=>document.documentElement.classList.contains('da')))return;/* aspecto anterior: no hay portada */
  await p.waitForFunction(()=>window.__da&&__da.DA.listo,null,{timeout:60000});
  await p.evaluate(()=>__da.ir('exp'));
  await p.waitForFunction(()=>document.body.dataset.da==='exp',null,{timeout:10000});
  await p.waitForTimeout(1200);/* fin del paso de la cámara */
}
module.exports={base,entrar};
