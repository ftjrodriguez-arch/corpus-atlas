// B3.1 revisión 3: fotos que demuestran (a) que el nervio femoral pasa por detrás del ligamento inguinal (ligamento opaco, vistas lateral y oblicua),
// (b) que queda fuera del sartorio opaco y (c) un corte transversal a 6 y 10 cm del ligamento, y (d) el cruce por delante de la arteria más abajo.
// Uso: NODE_PATH=<node_modules con playwright> CORPUS_GPU=1 node tools/b3/fotos_b3.js URL CARPETA PREFIJO [cuerpo m|f] [lado R|L] [hr]
const {abrir,espera}=require(__dirname+'/../pruebas/comun_mov.js');
const [url,dir,pre,cuerpo,lado,hr]=[process.argv[2],process.argv[3],process.argv[4]||'',process.argv[5]||'m',process.argv[6]||'R',process.argv[7]];
const LR={n3215:'n3217',n2479:'n2481',n2652:'n2655',n1649:'n1648',n1795:'n1797',n1796:'n1798',n1828:'n1829',n1832:'n1839',n2427:'n2428',n2623:'n2625'};
const I=id=>lado==='L'?(LR[id]||id):id;const sx=lado==='L'?1:-1;   // x lateral: derecho negativo
(async()=>{const S=await abrir(url,{vista:{width:1100,height:820}});const {p,ev,errores}=S;
await ev(`autoHR=false;(async()=>{if(BODY!=='${cuerpo}')setBody('${cuerpo}');for(const k of ['oseo','articular','muscular','arterial','venoso','nervioso_periferico'])await loadSys(k);})()`);await espera(cuerpo==='f'?16000:9000);
if(hr==='hr'){await ev("loadHR('tronco').then(()=>loadHR('inferior'))");await espera(12000);}
const solo=async(ids,oseoOp,cortes)=>{await ev(`hiddenIds.clear();for(const k in SYS){SYS[k].on=['oseo','muscular','arterial','venoso','nervioso_periferico'].includes(k);SYS[k].op=1;}SYS.oseo.op=${oseoOp};
 const keep=new Set(${JSON.stringify(ids.map(I))});for(const m of meshes){const c=m.userData.c;if(!keep.has(c.id)&&!(BS(m.userData.sys)==='oseo'&&/^(Femur|Hip bone)$/.test(c.en)))hiddenIds.add(c.id);}
 for(const k in PLANES){PLANES[k].cut=false;PLANES[k].show=false;}${cortes||''}renderSysList();applySystems();updatePlanes();DRAW.force=true;`);};
const mira=async(th,ph,r,y,x=-0.065,z=0.04)=>{await ev(`orb.T.tgt.set(${sx*Math.abs(x)},${y},${z});orb.T.r=${r};orb.T.th=${lado==='L'?-th:th};orb.T.ph=${ph};DRAW.force=true;`);await espera(3500);};
const limpia=()=>p.evaluate(()=>{for(const e of document.querySelectorAll('body *')){const t=(e.textContent||'').trim();if(e.children.length===0&&/^(Listo:|Activé el modo ligero|Cargando)/.test(t)){let x=e;while(x.parentElement&&x.parentElement.id!=='stage'&&x.parentElement!==document.body&&(x.parentElement.textContent||'').trim()===t)x=x.parentElement;x.style.display='none';}}});
const foto=async n=>{await limpia();await p.screenshot({path:dir+'/'+pre+n+'.png',clip:await p.evaluate(()=>{const r=document.querySelector('#stage').getBoundingClientRect();return {x:r.x,y:r.y,width:r.width,height:r.height};})});console.log(n);};
const V=['n3215','n2479','n2652'];
// (a) ligamento inguinal opaco
await solo(V.concat(['n1649']),0.2);await mira(-Math.PI/2,1.5,0.22,0.88);await foto('lig_1_lateral');
await mira(-Math.PI/4,1.35,0.22,0.9);await foto('lig_2_oblicua');await mira(-Math.PI*0.7,1.3,0.22,0.9);await foto('lig_3_oblicua_posterior');
// (b) sartorio opaco
await solo(V.concat(['n1828','n1649']),0.18);await mira(0,1.5,0.3,0.80);await foto('sar_1_frente');await mira(-Math.PI/4,1.45,0.3,0.80);await foto('sar_2_oblicua');
// (c) cortes transversales a 6 y 10 cm del ligamento (y 0,81 y 0,77), vistos desde arriba
for(const [nm,y] of [['6cm',0.81],['10cm',0.77]]){await solo(V.concat(['n1828','n1795','n1796','n1832']),0.35,`PLANES.tra.cut=true;PLANES.tra.pos=${y};PLANES.tra.inv=false;`);await mira(0,0.35,0.2,y-0.02);await foto('corte_'+nm);}
// (d) cruce por delante de la arteria, más abajo (vista anterior baja y lateral)
await solo(V,0.12);await mira(0,1.5,0.2,0.72);await foto('cruce_1_frente');await mira(-Math.PI/2,1.5,0.2,0.72);await foto('cruce_2_lateral');
console.log('ERRORES',JSON.stringify(errores));await S.b.close();})().catch(e=>{console.log('FALLO',e.message);process.exit(1)});
