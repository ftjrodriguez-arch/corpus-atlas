// Fotos del oído interno: aislado, dentro del hueso temporal y en un corte axial. Uso:
//   NODE_PATH=<node_modules con playwright> node tools/oido_nih/fotos.js http://localhost:PUERTO/index.html CARPETA [cuerpo m|f] [oido_reg.json]
// Con oido_reg.json (lo escribe construir.py) añade la foto 8 (plano horizontal del atlas y plano del canal lateral, vistos de canto) y la 9 (corte axial por el canal lateral).
const {abrir,espera}=require(__dirname+'/../pruebas/comun_mov.js');
const [url,dir,cuerpo]=[process.argv[2],process.argv[3],process.argv[4]||'m'];const REG=process.argv[5]?JSON.parse(require('fs').readFileSync(process.argv[5],'utf8')):null;
const pre=cuerpo==='f'?'f_':'';
(async()=>{const S=await abrir(url,{vista:{width:1000,height:800}});const {p,ev,errores}=S;
await ev(`(async()=>{if(BODY!=='${cuerpo}')setBody('${cuerpo}');for(const k of ['oseo','nervioso_central'])await loadSys(k);})()`);
for(let i=0;i<150&&!(await ev(`!!byId['h46']&&!!byId['h51']`));i++)await espera(1000);await espera(5000);
const limpia=()=>p.evaluate(()=>{for(const e of document.querySelectorAll('body *')){const t=(e.textContent||'').trim();if(e.children.length===0&&/^(Listo:|Activé el modo ligero|Cargando)/.test(t)){let x=e;while(x.parentElement&&x.parentElement.id!=='stage'&&x.parentElement!==document.body&&(x.parentElement.textContent||'').trim()===t)x=x.parentElement;x.style.display='none';}}const l=document.querySelector('#loader');if(l)l.hidden=true;});
const foto=async n=>{await limpia();await p.screenshot({path:dir+'/'+pre+n+'.png',clip:await p.evaluate(()=>{const r=document.querySelector('#stage').getBoundingClientRect();return {x:r.x,y:r.y,width:r.width,height:r.height};})});console.log(n);};
// solo el oído (cóclea, vestíbulo y canales) y, si se pide, los huesos temporales; lado 'R' (x<0 del atlas) o 'L'
const ver=async(huesos,opHueso,lado,extra='')=>{await ev(`hiddenIds.clear();for(const k in SYS){SYS[k].on=['nervioso_central'${huesos?",'oseo'":''}].includes(k);SYS[k].op=1;}
 ${huesos?`SYS.oseo.op=${opHueso};`:''}
 const ids=${lado==='R'?"['n3283','n3285','h46','h48','h50']":lado==='L'?"['n3284','n3286','h47','h49','h51']":"['n3283','n3285','h46','h48','h50','n3284','n3286','h47','h49','h51']"};
 for(const m of meshes){const c=m.userData.c,k=BS(m.userData.sys);if(k==='nervioso_central'&&!ids.includes(c.id))hiddenIds.add(c.id);if(k==='oseo'&&!(c.id==='n8'||c.id==='n157'))hiddenIds.add(c.id);}
 PLANES.fro.cut=false;PLANES.tra.cut=false;${extra}updatePlanes();applySystems();${huesos?`for(const i of ['n8','n157']){const q=byId[i];if(q&&q.visible){q.material.transparent=${opHueso}<1;q.material.opacity=${opHueso};q.material.depthWrite=${opHueso}>=1;q.material.needsUpdate=true;}}`:''}DRAW.force=true;`);};
const mira=async(lado,th,ph,r,fov,tg)=>{await ev(`camera.fov=${fov||30};camera.updateProjectionMatrix();{const b=new THREE.Box3();for(const i of ${lado==='R'?"['n3283','n3285']":"['n3284','n3286']"})b.expandByObject(byId[i]);const c=${tg?`new THREE.Vector3(${tg[0]},${tg[1]},${tg[2]})`:'b.getCenter(new THREE.Vector3())'};orb.T.tgt.copy(c);orb.T.r=${r};orb.T.th=${th};orb.T.ph=${ph};DRAW.force=true;}`);await espera(2500);for(let i=0;i<90&&(await ev(`Object.values(HR).some(h=>h.state==='loading')`));i++)await espera(1000);await espera(3500);};
console.log(await ev(`JSON.stringify(['n3283','n3285','h46','h48','h50','n8'].map(i=>{const b=new THREE.Box3().setFromObject(byId[i]);return [i,[b.min.x,b.min.y,b.min.z].map(v=>+(v*1000).toFixed(1)),[b.max.x,b.max.y,b.max.z].map(v=>+(v*1000).toFixed(1))]}))`));
for(const lado of ['R','L']){
 await ver(false,1,lado);
 await mira(lado,lado==='R'?-1.2:1.2,1.3,0.6,3);await foto('1_aislado_'+lado+'_lateral');
 await mira(lado,0,1.3,0.6,3);await foto('2_aislado_'+lado+'_frente');
 await mira(lado,0,0.25,0.6,3);await foto('3_aislado_'+lado+'_arriba');
 await ver(true,0.12,lado);
 await mira(lado,lado==='R'?-1.2:1.2,1.3,0.6,6);await foto('4_en_temporal_'+lado+'_lateral');
 await mira(lado,0,0.25,0.6,6);await foto('5_en_temporal_'+lado+'_arriba');
 // corte axial (horizontal) por el centro del oído, visto desde arriba
 await ver(true,0.35,lado,"PLANES.tra.cut=true;PLANES.tra.inv=false;PLANES.tra.pos=(()=>{const b=new THREE.Box3();for(const i of "+(lado==='R'?"['n3283','n3285']":"['n3284','n3286']")+")b.expandByObject(byId[i]);return (b.min.y+b.max.y)/2;})();");
 await mira(lado,0,0.25,0.6,6);await foto('6_corte_axial_'+lado);
 await mira(lado,0,0.25,0.6,3);await foto('7_corte_axial_'+lado+'_detalle');
 if(REG){const O=REG.orientacion,sg=lado==='R'?1:-1,n=O.normales_plano.lateral,c=O.centros_mm.lateral,t=O.eje_inclinacion_lateral;
  const N=[sg*n[0],n[1],n[2]],C=[sg*c[0]*1e-3,c[1]*1e-3,c[2]*1e-3],T=[sg*t[0],t[1],t[2]],ang=O.lateral_sobre_horizontal_grados.toFixed(1).replace('.',',');
  // 8: vista a lo largo del eje de inclinación: el plano del canal lateral se ve de canto, con el plano horizontal del atlas marcado
  await ver(false,1,lado);
  await ev(`for(const i of ${lado==='R'?"['n3285','h46','h48']":"['n3286','h47','h49']"})hiddenIds.add(i);applySystems();DRAW.force=true;`);   // solo vestíbulo y canal lateral
  await ev(`(()=>{const g=new THREE.Group();g.name='oidoMarca';const C=new THREE.Vector3(${C}),N=new THREE.Vector3(${N}).normalize();
   const mk=(col,q)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(0.018,0.00022,0.018),new THREE.MeshBasicMaterial({color:col,transparent:true,opacity:0.55,depthTest:false,depthWrite:false}));m.renderOrder=999;m.position.copy(C);if(q)m.quaternion.copy(q);g.add(m);};
   mk(0xffe14a);mk(0x39e6ff,new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),N));scene.add(g);
   const d=document.createElement('div');d.id='oidoCap';d.style.cssText='position:absolute;left:12px;top:12px;z-index:50;font:600 14px sans-serif;color:#fff;background:#000a;padding:6px 10px;border-radius:6px;line-height:1.5';
   d.innerHTML='<span style="color:#ffe14a">&#9632;</span> Plano horizontal del atlas<br><span style="color:#39e6ff">&#9632;</span> Plano del canal lateral: ${ang}&deg; sobre la horizontal';document.querySelector('#stage').appendChild(d);DRAW.force=true;})();`);
  const V=O.centros_mm.vestibule,dC=[sg*(c[0]-V[0]),c[2]-V[2]],th0=Math.atan2(T[0],T[2]),th8=(Math.sin(th0)*dC[0]+Math.cos(th0)*dC[1])>=0?th0:th0+Math.PI;
  await mira(lado,th8,1.5707,0.6,3,C);await foto('8_plano_horizontal_'+lado+'_de_perfil');
  await ev(`{const g=scene.getObjectByName('oidoMarca');if(g)scene.remove(g);const d=document.querySelector('#oidoCap');if(d)d.remove();DRAW.force=true;}`);
  // 10: desde arriba, con el plano sagital y el eje de la parte petrosa marcados
  await ver(false,1,lado);
  {const P=O.eje_petroso,VC=[sg*V[0]*1e-3,V[1]*1e-3,V[2]*1e-3],pa=[sg*P[0],0,P[2]];
   await ev(`(()=>{const g=new THREE.Group();g.name='oidoMarca';const C=new THREE.Vector3(${VC});
    const mk=(col,w,h,l,ang)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,l),new THREE.MeshBasicMaterial({color:col,transparent:true,opacity:0.7,depthTest:false,depthWrite:false}));m.renderOrder=999;m.position.copy(C);m.rotation.y=ang;g.add(m);};
    mk(0xffe14a,0.0003,0.0003,0.03,0);mk(0x6dff7a,0.0003,0.0003,0.03,Math.atan2(${pa[0]},${pa[2]}));scene.add(g);
    const d=document.createElement('div');d.id='oidoCap';d.style.cssText='position:absolute;left:12px;top:12px;z-index:50;font:600 14px sans-serif;color:#fff;background:#000a;padding:6px 10px;border-radius:6px;line-height:1.5';
    d.innerHTML='<span style="color:#ffe14a">&#9632;</span> Plano sagital del atlas<br><span style="color:#6dff7a">&#9632;</span> Eje de la parte petrosa (${O.petroso_con_sagital_grados}&deg; con el sagital, sin confirmar)';document.querySelector('#stage').appendChild(d);DRAW.force=true;})();`);
   await mira(lado,0,0.12,0.6,3,VC);await foto('10_desde_arriba_'+lado+'_sagital_y_eje_petroso');
   await ev(`{const g=scene.getObjectByName('oidoMarca');if(g)scene.remove(g);const d=document.querySelector('#oidoCap');if(d)d.remove();DRAW.force=true;}`);}
  // 9: corte axial (horizontal) a la altura del centro del canal lateral, visto desde arriba
  await ver(true,0.35,lado,"PLANES.tra.cut=true;PLANES.tra.inv=false;PLANES.tra.pos="+C[1]+";");
  await mira(lado,0,0.25,0.6,3,C);await foto('9_corte_axial_canal_lateral_'+lado);}}
console.log('ERRORES',JSON.stringify(errores));await S.b.close();})().catch(e=>{console.log('FALLO',e.message);process.exit(1)});
