// Fotos del riñón HRA: frente, detrás y corte, urinario solo y con vasos.
// Uso: NODE_PATH=<node_modules con playwright> node tools/rinon_hra/fotos.js http://localhost:PUERTO/index.html CARPETA [cuerpo]
const {abrir,espera}=require(__dirname+'/../pruebas/comun_mov.js');
const [url,dir,cuerpo]=[process.argv[2],process.argv[3],process.argv[4]||'m'];
(async()=>{const S=await abrir(url,{vista:{width:1000,height:800}});const {p,ev,errores}=S;
await ev(`(async()=>{if(BODY!=='${cuerpo}')setBody('${cuerpo}');for(const k of ['urinario','arterial','venoso','oseo'])await loadSys(k);})()`);
await espera(9000);
const cfg=async(vasos,extra='')=>{await ev(`for(const k in SYS){SYS[k].on=${vasos}?['urinario','arterial','venoso'].includes(k):k==='urinario';SYS[k].op=1;}
 if(SYS.arterial)SYS.arterial.op=1;renderSysList();applySystems();${extra}DRAW.force=true;`);};
const mira=async(th,ph,r,ty,tx)=>{await ev(`orb.T.tgt.set(${tx},${ty},-0.015);orb.T.r=${r};orb.T.th=${th};orb.T.ph=${ph};DRAW.force=true;`);await espera(3500);};
const foto=async n=>{await p.screenshot({path:dir+'/'+n+'.png',clip:await p.evaluate(()=>{const r=document.querySelector('#stage').getBoundingClientRect();return {x:r.x,y:r.y,width:r.width,height:r.height};})});console.log(n);};
const info=await ev("({kid:meshes.filter(m=>/^Renal (cortex|columns|pyramids|papillae)$/.test(m.userData.c.en)).length,k:meshes.filter(m=>m.userData.c.id==='n3551'||m.userData.c.id==='n3552').map(m=>m.geometry.attributes.position.count+(m.geometry.userData.hra?'H':'')) })");console.log(JSON.stringify(info));
await cfg(false);await mira(0,1.5,0.5,1.10,0);await foto('1_frente_urinario');
await mira(Math.PI,1.5,0.5,1.10,0);await foto('2_detras_urinario');
await mira(0.5,1.5,0.22,1.11,0.06);await foto('2b_riñon_izq_detalle');
await cfg(true);await mira(0,1.5,0.5,1.10,0);await foto('3_frente_vasos');
await mira(Math.PI,1.5,0.5,1.10,0);await foto('4_detras_vasos');
// corte coronal por los riñones, vista desde delante (se quita la mitad anterior)
await cfg(false,"PLANES.fro.cut=true;PLANES.fro.pos=-0.012;PLANES.fro.inv=false;updatePlanes();");await mira(0,1.5,0.4,1.10,0);await foto('5_corte_urinario');
await cfg(true,"PLANES.fro.cut=true;PLANES.fro.pos=-0.012;PLANES.fro.inv=false;updatePlanes();");await mira(0,1.5,0.4,1.10,0);await foto('6_corte_vasos');
await mira(0,1.5,0.2,1.11,0.06);await foto('7_corte_detalle_izq');
console.log('ERRORES',JSON.stringify(errores));await S.b.close();})().catch(e=>{console.log('FALLO',e.message);process.exit(1)});
