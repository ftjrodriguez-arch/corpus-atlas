// B3.1 y B3.2: fotos de cerca del triángulo femoral (nervio, arteria y vena femorales) y de la fosa poplítea (ligamento poplíteo arqueado).
// Uso: NODE_PATH=<node_modules con playwright> CORPUS_GPU=1 node tools/b3/fotos.js http://localhost:PUERTO/index.html CARPETA PREFIJO [cuerpo]
const {abrir,espera}=require(__dirname+'/../pruebas/comun_mov.js');
const [url,dir,pre,cuerpo,hr]=[process.argv[2],process.argv[3],process.argv[4]||'',process.argv[5]||'m',process.argv[6]];   // hr='hr': también la alta resolución (inferior y tronco)
(async()=>{const S=await abrir(url,{vista:{width:1000,height:800}});const {p,ev,errores}=S;
await ev(`autoHR=false;(async()=>{if(BODY!=='${cuerpo}')setBody('${cuerpo}');for(const k of ['oseo','articular','muscular','arterial','venoso','nervioso_periferico'])await loadSys(k);})()`);
await espera(cuerpo==='f'?15000:8000);
if(hr==='hr'){await ev("loadHR('tronco').then(()=>loadHR('inferior'))");await espera(12000);console.log('HR',await ev("JSON.stringify(['n1284','n3215'].map(i=>{const m=byId[i];return m&&m.geometry.attributes.position.count+(m.geometry.userData.hra?'H':'')}))"));}
const solo=async(ids,oseoOp)=>{await ev(`hiddenIds.clear();for(const k in SYS){SYS[k].on=['oseo','articular','muscular','arterial','venoso','nervioso_periferico'].includes(k);SYS[k].op=1;}SYS.oseo.op=${oseoOp};
 const keep=new Set(${JSON.stringify(ids)});for(const m of meshes){const c=m.userData.c;if(!keep.has(c.id)&&!(BS(m.userData.sys)==='oseo'&&${oseoOp}>0&&/^(Femur|Tibia|Fibula|Hip bone|Patella)$/.test(c.en)))hiddenIds.add(c.id);}
 renderSysList();applySystems();DRAW.force=true;`);};
const mira=async(th,ph,r,tx,ty,tz)=>{await ev(`orb.T.tgt.set(${tx},${ty},${tz});orb.T.r=${r};orb.T.th=${th};orb.T.ph=${ph};DRAW.force=true;`);await espera(3500);};
const limpia=()=>p.evaluate(()=>{for(const e of document.querySelectorAll('body *')){const t=(e.textContent||'').trim();if(e.children.length===0&&/^(Listo:|Activé el modo ligero|Cargando)/.test(t)){let x=e;while(x.parentElement&&x.parentElement.id!=='stage'&&x.parentElement!==document.body&&(x.parentElement.textContent||'').trim()===t)x=x.parentElement;x.style.display='none';}}});
const foto=async n=>{await limpia();await p.screenshot({path:dir+'/'+pre+n+'.png',clip:await p.evaluate(()=>{const r=document.querySelector('#stage').getBoundingClientRect();return {x:r.x,y:r.y,width:r.width,height:r.height};})});console.log(n);};
// ---- triángulo femoral (lado derecho: x negativo)
const FEM=['n3215','n2479','n2652','n1649','n2427','n2623'];
await solo(FEM,0.25);
await mira(0,1.5,0.24,-0.06,0.84,0.04);await foto('fem_1_frente');
await mira(Math.PI/2*-1,1.5,0.24,-0.06,0.84,0.04);await foto('fem_2_perfil');
await mira(0,0.9,0.26,-0.06,0.84,0.04);await foto('fem_3_arriba');
await mira(0.6,1.4,0.2,-0.06,0.85,0.04);await foto('fem_4_oblicua');
// ---- fosa poplítea: ligamento poplíteo arqueado (n1284)
const POP=['n1284','n1281','n1282','n1276','n1275','n1877'];
await solo(POP,0.3);
await mira(Math.PI,1.5,0.16,-0.095,0.44,-0.05);await foto('pop_1_detras');
await mira(Math.PI*1.25,1.5,0.14,-0.095,0.44,-0.05);await foto('pop_2_oblicua');
await mira(Math.PI*1.5,1.5,0.14,-0.095,0.44,-0.05);await foto('pop_3_lateral');
await mira(Math.PI,1.1,0.14,-0.095,0.44,-0.05);await foto('pop_4_arriba');
await solo(['n1284','n1281','n1282','n1276','n1275'],0.3);
await mira(Math.PI,1.5,0.14,-0.095,0.44,-0.05);await foto('pop_5_detras_sin_musculo');
console.log('ERRORES',JSON.stringify(errores));await S.b.close();})().catch(e=>{console.log('FALLO',e.message);process.exit(1)});
