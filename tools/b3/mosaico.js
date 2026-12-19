// B3: mosaicos rotulados en español (motor real, GPU). Cada punto de rótulo se ancla en un vértice visible de su propia pieza (rayo desde la cámara; los músculos translúcidos no tapan).
//  modo 'zonas': triángulo femoral y ángulo posterolateral de la rodilla. modo 'demo': ligamento inguinal opaco, sartorio opaco, cortes transversales a 6 y 10 cm y cruce por delante de la arteria.
// Uso: NODE_PATH=<node_modules con playwright> CORPUS_GPU=1 node tools/b3/mosaico.js URL SALIDA.png [modo zonas|demo] [cuerpo m|f] [lado R|L] [alta]
const {abrir,espera}=require(__dirname+'/../pruebas/comun_mov.js');const {execFileSync}=require('child_process');const fs=require('fs');
const [url,salida,modo,cuerpo,lado,alta]=[process.argv[2],process.argv[3],process.argv[4]||'zonas',process.argv[5]||'m',process.argv[6]||'R',process.argv[7]];
const TMP=salida.replace(/\.png$/,'_p');fs.mkdirSync(TMP,{recursive:true});
const C=execFileSync('git',['-C',__dirname+'/../..','rev-parse','--short','HEAD']).toString().trim();
const V=(alta==='alta'?'alta resolución':'malla estándar (m2)')+' · '+(cuerpo==='f'?'mujer':'hombre')+', lado '+(lado==='L'?'izquierdo':'derecho');
const LR={n3215:'n3217',n2479:'n2481',n2652:'n2655',n1649:'n1648',n1795:'n1797',n1796:'n1798',n1828:'n1829',n1832:'n1839',n2427:'n2428',n2623:'n2625',n1284:'n1295',n1281:'n1292',n1282:'n1293',n1276:'n1287',n1275:'n1286',n1877:'n1881',n155:'n270'};
const I=id=>lado==='L'?(LR[id]||id):id,SX=lado==='L'?-1:1;   // las coordenadas están escritas para el lado derecho (x<0)
const VAS=['n3215','n2479','n2652'],FE=VAS.concat(['n1649','n2427','n2623']),FM=FE.concat(['n1795','n1796','n1828','n1832']),PO=['n1284','n1281','n1282','n1276','n1275','n1877'],PS=['n1284','n1281','n1282','n1276','n1275'];
const ZON=[
 {n:'1 · Triángulo femoral, vista anterior, con músculos',ids:FM,op:0.22,mop:0.55,cam:[0,1.5,0.24,-0.06,0.84,0.04],
  L:[['n3215','Nervio femoral (lateral)',[-0.075,0.84,0.04],-1],['n2479','Arteria femoral',[-0.052,0.86,0.046],1],['n2652','Vena femoral (medial)',[-0.042,0.86,0.046],1],['n1649','Ligamento inguinal',[-0.1,0.9,0.052],-1],['n1795','Iliaco (iliopsoas)',[-0.085,0.88,0.028],-1],['n1828','Sartorio',[-0.095,0.78,0.05],-1],['n1832','Pectíneo',[-0.05,0.8,0.02],1]]},
 {n:'2 · Triángulo femoral, vista lateral, con músculos',ids:FM,op:0.22,mop:0.55,cam:[-1.5708,1.5,0.24,-0.06,0.84,0.04],
  L:[['n3215','Nervio femoral, sobre el iliopsoas',[-0.075,0.88,0.035],-1],['n2479','Arteria femoral',[-0.06,0.84,0.044],-1],['n1828','Sartorio (el nervio pasa por detrás)',[-0.08,0.82,0.045],1],['n1795','Iliaco',[-0.085,0.88,0.025],1]]},
 {n:'3 · Triángulo femoral, vista anterior, sin músculos',ids:FE,op:0.2,mop:1,cam:[0,1.5,0.2,-0.06,0.85,0.04],
  L:[['n3215','Nervio femoral: lateral a la arteria',[-0.075,0.84,0.04],-1],['n2479','Arteria femoral',[-0.055,0.86,0.046],1],['n2652','Vena femoral',[-0.044,0.85,0.046],1],['n1649','Ligamento inguinal',[-0.1,0.9,0.052],-1],['n2427','Arteria femoral profunda',[-0.07,0.76,0.03],-1]]},
 {n:'4 · Rodilla, vista posterior, con poplíteo',ids:PO,op:0.3,mop:1,cam:[Math.PI,1.5,0.16,-0.095,0.44,-0.05],
  L:[['n1284','Lig. poplíteo arqueado: tronco',[-0.109,0.418,-0.058],-1],['n1284','Rama lateral (al cóndilo femoral lateral)',[-0.111,0.458,-0.058],-1],['n1284','Rama medial (cápsula posterior)',[-0.085,0.449,-0.056],1],['n1877','Poplíteo',[-0.09,0.41,-0.058],1],['n1282','Lig. poplíteo oblicuo',[-0.075,0.47,-0.05],-1],['n1281','Lig. colateral peroneo',[-0.116,0.43,-0.04],-1]]},
 {n:'5 · Rodilla, vista posterior, sin músculo',ids:PS,op:0.3,mop:1,cam:[Math.PI,1.5,0.14,-0.095,0.44,-0.05],
  L:[['n1284','Lig. poplíteo arqueado (en Y)',[-0.1045,0.4365,-0.058],-1],['n1284','Tronco, desde la cabeza del peroné',[-0.109,0.412,-0.057],-1],['n1284','Rama lateral',[-0.111,0.458,-0.058],-1],['n1284','Rama medial hasta el oblicuo',[-0.08,0.45,-0.055],1],['n1282','Lig. poplíteo oblicuo',[-0.075,0.47,-0.05],-1]]},
 {n:'6 · Rodilla, vista lateral, con poplíteo',ids:PO.concat(['n155']),op:0.3,mop:1,cam:[Math.PI*1.5,1.5,0.14,-0.095,0.44,-0.05],
  L:[['n1284','Lig. poplíteo arqueado, por detrás del poplíteo',[-0.108,0.43,-0.058],-1],['n1877','Poplíteo',[-0.09,0.4,-0.058],-1],['n1281','Lig. colateral peroneo',[-0.117,0.43,-0.04],1],['n155','Cabeza del peroné',[-0.112,0.4,-0.045],1]]}];
const DEM=[
 {n:'1 · Ligamento inguinal opaco, vista lateral: el nervio pasa por detrás',ids:VAS.concat(['n1649']),op:0.2,mop:1,cam:[-1.5708,1.5,0.22,-0.065,0.88,0.04],
  L:[['n3215','Nervio femoral (detrás del ligamento)',[-0.07,0.88,0.035],-1],['n2479','Arteria femoral',[-0.055,0.86,0.046],1],['n2652','Vena femoral',[-0.045,0.86,0.046],1],['n1649','Ligamento inguinal (de canto)',[-0.075,0.92,0.053],1]]},
 {n:'2 · Ligamento inguinal opaco, vista oblicua',ids:VAS.concat(['n1649']),op:0.2,mop:1,cam:[-0.7854,1.35,0.22,-0.065,0.9,0.04],
  L:[['n3215','Nervio femoral',[-0.07,0.86,0.04],-1],['n2479','Arteria femoral',[-0.055,0.86,0.046],1],['n2652','Vena femoral',[-0.045,0.86,0.046],1],['n1649','Ligamento inguinal',[-0.1,0.91,0.052],-1]]},
 {n:'3 · Sartorio opaco, vista anterior: el nervio queda fuera',ids:VAS.concat(['n1828','n1649']),op:0.18,mop:1,cam:[0,1.5,0.3,-0.065,0.8,0.04],
  L:[['n3215','Nervio femoral (lateral y profundo)',[-0.08,0.85,0.04],-1],['n1828','Sartorio',[-0.07,0.78,0.045],1],['n2479','Arteria femoral',[-0.055,0.86,0.046],1],['n1649','Ligamento inguinal',[-0.1,0.9,0.052],-1]]},
 {n:'4 · Corte transversal a 6 cm del ligamento inguinal',ids:VAS.concat(['n1828','n1795','n1796','n1832']),op:0.35,mop:1,corte:0.81,cam:[0,0.35,0.2,-0.065,0.79,0.04],
  L:[['n3215','Nervio femoral',null,-1],['n2479','Arteria femoral',null,1],['n2652','Vena femoral',null,1],['n1828','Sartorio',null,1],['n1795','Iliaco',null,-1],['n1832','Pectíneo',null,1]]},
 {n:'5 · Corte transversal a 10 cm del ligamento inguinal',ids:VAS.concat(['n1828','n1795','n1796','n1832']),op:0.35,mop:1,corte:0.77,cam:[0,0.35,0.2,-0.065,0.75,0.04],
  L:[['n3215','Nervio femoral',null,-1],['n2479','Arteria femoral',null,1],['n2652','Vena femoral',null,1],['n1828','Sartorio',null,1],['n1832','Pectíneo',null,1]]},
 {n:'6 · Más abajo (15 cm): el nervio cruza por delante de la arteria',ids:VAS,op:0.12,mop:1,cam:[0,1.5,0.2,-0.065,0.72,0.04],
  L:[['n3215','Nervio (por delante de la arteria)',[-0.062,0.72,0.045],-1],['n2479','Arteria femoral',[-0.066,0.72,0.036],1],['n2652','Vena femoral',[-0.064,0.72,0.03],1]]}];
const PAN=modo==='demo'?DEM:ZON;
(async()=>{const S=await abrir(url,{vista:{width:1500,height:820}});const {p,ev,errores}=S;
await ev(`autoHR=false;(async()=>{if(BODY!=='${cuerpo}')setBody('${cuerpo}');for(const k of ['oseo','articular','muscular','arterial','venoso','nervioso_periferico'])await loadSys(k);})()`);await espera(cuerpo==='f'?16000:9000);
if(alta==='alta'){await ev("loadHR('tronco').then(()=>loadHR('inferior'))");await espera(12000);}
const limpia=()=>p.evaluate(()=>{for(const e of document.querySelectorAll('body *')){const t=(e.textContent||'').trim();if(e.children.length===0&&/^(Listo:|Activé el modo ligero|Cargando)/.test(t)){let x=e;while(x.parentElement&&x.parentElement.id!=='stage'&&x.parentElement!==document.body&&(x.parentElement.textContent||'').trim()===t)x=x.parentElement;x.style.display='none';}}});
const fs2=[];
for(const [i,P] of PAN.entries()){
 const ids=P.ids.map(I),c=P.cam;
 await ev(`hiddenIds.clear();for(const k in SYS){SYS[k].on=['oseo','articular','muscular','arterial','venoso','nervioso_periferico'].includes(k);SYS[k].op=1;}SYS.oseo.op=${P.op};SYS.muscular.op=${P.mop};
  const keep=new Set(${JSON.stringify(ids)});for(const m of meshes){const c=m.userData.c;if(!keep.has(c.id)&&!(BS(m.userData.sys)==='oseo'&&/^(Femur|Tibia|Fibula|Hip bone|Patella)$/.test(c.en)))hiddenIds.add(c.id);}
  for(const k in PLANES){PLANES[k].cut=false;PLANES[k].show=false;}${P.corte?`PLANES.tra.cut=true;PLANES.tra.pos=${P.corte};PLANES.tra.inv=false;`:''}
  renderSysList();applySystems();updatePlanes();DRAW.force=true;orb.T.th=${lado==='L'?-c[0]:c[0]};orb.T.ph=${c[1]};orb.T.r=${c[2]};orb.T.tgt.set(${SX*c[3]},${c[4]},${c[5]});`);
 await espera(4000);await limpia();
 const L=P.L.map(([id,txt,at,side])=>[I(id),txt,at?[SX*at[0],at[1],at[2]]:null,lado==='L'?-side:side]);
 await ev('('+(({L,titulo,pie,corte})=>{const st=document.querySelector('#stage'),r=st.getBoundingClientRect();let sv=document.getElementById('rotB3');if(sv)sv.remove();
  sv=document.createElementNS('http://www.w3.org/2000/svg','svg');sv.id='rotB3';sv.setAttribute('style','position:fixed;left:'+r.x+'px;top:'+r.y+'px;width:'+r.width+'px;height:'+r.height+'px;pointer-events:none;z-index:99999');
  const T=(x,y,t,c,sz,w,a)=>{const e=document.createElementNS('http://www.w3.org/2000/svg','text');e.setAttribute('x',x);e.setAttribute('y',y);e.setAttribute('fill',c);e.setAttribute('font-size',sz);e.setAttribute('font-family','Segoe UI,Arial');e.setAttribute('font-weight',w||600);if(a)e.setAttribute('text-anchor',a);e.setAttribute('stroke','#000');e.setAttribute('stroke-width','3');e.setAttribute('paint-order','stroke');e.textContent=t;sv.appendChild(e);};
  const rc=new THREE.Raycaster(),vis=meshes.filter(m=>m.visible&&m.geometry&&!hiddenIds.has(m.userData.c.id)),v=new THREE.Vector3(),pr=(pt)=>{const q=pt.clone().project(camera);return [(q.x*0.5+0.5)*r.width,(-q.y*0.5+0.5)*r.height,q];};
  const it=[];
  for(const [id,txt,at,side] of L){const m=byId[id];if(!m||!m.geometry)continue;const pos=m.geometry.attributes.position;let bp=null;
   if(corte){const s=new THREE.Vector3();let n=0;for(let k=0;k<pos.count;k++){v.fromBufferAttribute(pos,k);m.localToWorld(v);if(Math.abs(v.y-corte)<0.004){s.add(v);n++;}}if(n)bp=s.multiplyScalar(1/n);}
   else{const cand=[];for(let k=0;k<pos.count;k++){v.fromBufferAttribute(pos,k);m.localToWorld(v);cand.push([(v.x-at[0])**2+(v.y-at[1])**2+(v.z-at[2])**2,v.clone()]);}cand.sort((a,b)=>a[0]-b[0]);
    for(const [d,w] of cand.slice(0,500)){const [x,y,q]=pr(w);if(x<24||x>r.width-24||y<50||y>r.height-34||q.z>1)continue;rc.set(camera.position,w.clone().sub(camera.position).normalize());
     const h=rc.intersectObjects(vis,false);let ok=false;for(const k of h){if(k.object===m){ok=k.distance>=w.distanceTo(camera.position)-0.004;break;}const mt=k.object.material;if(mt&&!Array.isArray(mt)&&mt.opacity<0.99&&mt.transparent)continue;break;}
     if(ok){bp=w;break;}}
    if(!bp&&cand.length)bp=cand[0][1];}
   if(!bp)continue;const [x,y]=pr(bp);it.push({x,y,txt,side,tw:txt.length*8.4+14});}
  // texto a la izquierda o a la derecha del punto; se separan en vertical (20 px) dentro de cada lado y se pegan al borde si no caben
  for(const sd of [-1,1]){const g=it.filter(a=>a.side===sd).sort((a,b)=>a.y-b.y);let ty=52;for(const a of g){a.ty=Math.max(a.y-8,ty);ty=a.ty+21;}
   const exc=ty-(r.height-34);if(exc>0)for(let k=g.length-1;k>=0;k--){g[k].ty-=exc;exc>0&&(g[k].ty=Math.min(g[k].ty,r.height-34-21*(g.length-1-k)));}
   for(const a of g){a.tx=sd<0?Math.max(a.tw,Math.min(a.x-26,r.width-a.tw)):Math.min(r.width-a.tw-8,Math.max(a.x+26,8));}}
  for(const a of it){const ln=document.createElementNS('http://www.w3.org/2000/svg','line');ln.setAttribute('x1',a.x);ln.setAttribute('y1',a.y);ln.setAttribute('x2',a.tx);ln.setAttribute('y2',a.ty-5);ln.setAttribute('stroke','#ffe27a');ln.setAttribute('stroke-width','1.6');sv.appendChild(ln);
   const c=document.createElementNS('http://www.w3.org/2000/svg','circle');c.setAttribute('cx',a.x);c.setAttribute('cy',a.y);c.setAttribute('r',4);c.setAttribute('fill','#ffe27a');c.setAttribute('stroke','#000');sv.appendChild(c);
   T(a.tx+(a.side<0?-4:4),a.ty,a.txt,'#fff',15,600,a.side<0?'end':'start');}
  T(10,20,titulo,'#9ad1ff',16,700);T(10,r.height-10,pie,'#cfd8e3',13,500);document.body.appendChild(sv);}).toString()+')('+JSON.stringify({L,titulo:P.n,pie:'versión '+C+' · '+V+' · pendiente de revisión profesional',corte:P.corte||0})+')');
 const f=TMP+'/panel'+(i+1)+'.png';await p.screenshot({path:f,clip:await p.evaluate(()=>{const r=document.querySelector('#stage').getBoundingClientRect();return {x:r.x,y:r.y,width:r.width,height:r.height};})});fs2.push(f);console.log(f);}
await S.b.close();
const args=[];fs2.forEach(f=>args.push('-i',f));
execFileSync('ffmpeg',['-loglevel','error','-y',...args,'-filter_complex',fs2.map((_,i)=>`[${i}:v]scale=800:620:force_original_aspect_ratio=decrease,pad=800:620:(ow-iw)/2:(oh-ih)/2[v${i}];`).join('')+fs2.map((_,i)=>`[v${i}]`).join('')+'xstack=inputs=6:layout=0_0|800_0|1600_0|0_620|800_620|1600_620[o]','-map','[o]','-frames:v','1',salida]);
console.log('ERRORES',JSON.stringify(errores));})().catch(e=>{console.error(e);process.exit(1)});
