// Fotos del riñón HRA: frente, detrás y corte, urinario solo y con vasos.
// Uso: NODE_PATH=<node_modules con playwright> node tools/rinon_hra/fotos.js http://localhost:PUERTO/index.html CARPETA [cuerpo]
const {abrir,espera}=require(__dirname+'/../pruebas/comun_mov.js');
const [url,dir,cuerpo]=[process.argv[2],process.argv[3],process.argv[4]||'m'];
(async()=>{const S=await abrir(url,{vista:{width:1000,height:800}});const {p,ev,errores}=S;
await ev(`(async()=>{if(BODY!=='${cuerpo}')setBody('${cuerpo}');for(const k of ['urinario','arterial','venoso','oseo'])await loadSys(k);})()`);
for(let i=0;i<120&&!(await ev(`!!byId['${cuerpo==='f'?'h44':'h28'}']`));i++)await espera(1000);await espera(4000);
const cfg=async(vasos,extra='')=>{await ev(`for(const k in SYS){SYS[k].on=${vasos}?['urinario','arterial','venoso'].includes(k):k==='urinario';SYS[k].op=1;}
 if(SYS.arterial)SYS.arterial.op=1;renderSysList();applySystems();${extra}DRAW.force=true;`);};
const mira=async(th,ph,r,ty,tx)=>{await ev(`orb.T.tgt.set(${tx},${ty},-0.015);orb.T.r=${r};orb.T.th=${th};orb.T.ph=${ph};DRAW.force=true;`);await espera(3500);};
const limpia=()=>p.evaluate(()=>{for(const e of document.querySelectorAll('body *')){const t=(e.textContent||'').trim();if(e.children.length===0&&/^(Listo:|Activé el modo ligero|Cargando)/.test(t)){let x=e;while(x.parentElement&&x.parentElement.id!=='stage'&&x.parentElement!==document.body&&(x.parentElement.textContent||'').trim()===t)x=x.parentElement;x.style.display='none';}}const l=document.querySelector('#loader');if(l)l.hidden=true;});
const foto=async n=>{await limpia();await p.screenshot({path:dir+'/'+(cuerpo==='f'?'f_':'')+n+'.png',clip:await p.evaluate(()=>{const r=document.querySelector('#stage').getBoundingClientRect();return {x:r.x,y:r.y,width:r.width,height:r.height};})});console.log(n);};
const info=await ev("({kid:meshes.filter(m=>/^Renal (cortex|columns|pyramids|papillae)$/.test(m.userData.c.en)).length,k:meshes.filter(m=>m.userData.c.id==='n3551'||m.userData.c.id==='n3552').map(m=>m.geometry.attributes.position.count+(m.geometry.userData.hra?'H':'')) })");console.log(JSON.stringify(info));
await cfg(false);await mira(0,1.5,0.5,1.10,0);await foto('1_frente_urinario');
await mira(Math.PI,1.5,0.5,1.10,0);await foto('2_detras_urinario');
await mira(0.5,1.5,0.22,1.11,0.06);await foto('2b_riñon_izq_detalle');
await cfg(true);await mira(0,1.5,0.5,1.10,0);await foto('3_frente_vasos');
await mira(Math.PI,1.5,0.5,1.10,0);await foto('4_detras_vasos');
// corte coronal por los riñones, vista desde delante (se quita la mitad anterior)
await cfg(false,"PLANES.fro.cut=true;PLANES.fro.pos=(()=>{const z=['n3551','n3552'].map(i=>{const b=new THREE.Box3().setFromObject(byId[i]);return (b.min.z+b.max.z)/2;});return (z[0]+z[1])/2;})();PLANES.fro.inv=false;updatePlanes();");await mira(0,1.5,0.4,1.10,0);await foto('5_corte_urinario');
await cfg(true,"PLANES.fro.cut=true;PLANES.fro.pos=(()=>{const z=['n3551','n3552'].map(i=>{const b=new THREE.Box3().setFromObject(byId[i]);return (b.min.z+b.max.z)/2;});return (z[0]+z[1])/2;})();PLANES.fro.inv=false;updatePlanes();");await mira(0,1.5,0.4,1.10,0);await foto('6_corte_vasos');
await mira(0,1.5,0.2,1.11,0.06);await foto('7_corte_detalle_izq');
if(process.argv[5]==='esqueleto'){
 // esqueleto del tronco, psoas, suprarrenales, riñones, uréteres y (con 'v') vasos: de frente, de perfil, por detrás y corte
 await ev(`(async()=>{for(const k of ['oseo','muscular','endocrino'])await loadSys(k);})()`);await espera(12000);
 const esq=async(vasos,corte)=>{await ev(`hiddenIds.clear();for(const k in SYS){SYS[k].on=['urinario','oseo','muscular','endocrino'${vasos?",'arterial','venoso'":''}].includes(k);SYS[k].op=1;}SYS.oseo.op=0.55;
  for(const m of meshes){const c=m.userData.c,k=BS(m.userData.sys);let h=false;
   if(k==='muscular'&&!/Psoas major/i.test(c.en))h=true;if(k==='endocrino'&&!/Suprarenal gland/i.test(c.en))h=true;
   if(k==='oseo'){m.geometry.computeBoundingBox();const b=m.geometry.boundingBox,cy=(b.min.y+b.max.y)/2,cx=(b.min.x+b.max.x)/2;if(cy<0.78||cy>1.45||Math.abs(cx)>0.25)h=true;}
   if(h)hiddenIds.add(c.id);}
  PLANES.fro.cut=${corte};if(${corte}){PLANES.fro.pos=(()=>{const z=['n3551','n3552'].map(i=>{const b=new THREE.Box3().setFromObject(byId[i]);return (b.min.z+b.max.z)/2;});return (z[0]+z[1])/2;})();PLANES.fro.inv=false;}updatePlanes();applySystems();`);};
 await esq(false,false);
 await mira(0,1.5,0.7,1.12,0);await foto('8_esq_frente');await mira(Math.PI/2,1.5,0.7,1.12,0);await foto('9_esq_perfil');await mira(Math.PI,1.5,0.7,1.12,0);await foto('10_esq_detras');
 await esq(false,true);await mira(0,1.5,0.5,1.10,0);await foto('11_esq_corte');
 await esq(true,false);await mira(0,1.5,0.7,1.12,0);await foto('12_esq_vasos_frente');}
console.log('ERRORES',JSON.stringify(errores));await S.b.close();})().catch(e=>{console.log('FALLO',e.message);process.exit(1)});
