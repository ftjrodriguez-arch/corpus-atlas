// B3: mosaico rotulado de las dos zonas (triángulo femoral y ángulo posterolateral de la rodilla), rótulos en español sobre el motor real (GPU).
// Uso: NODE_PATH=<node_modules con playwright> CORPUS_GPU=1 node tools/b3/mosaico.js URL SALIDA.png [alta]   (alta = también alta resolución)
const {abrir,espera}=require(__dirname+'/../pruebas/comun_mov.js');const {execFileSync}=require('child_process');const fs=require('fs');
const [url,salida,alta]=[process.argv[2],process.argv[3],process.argv[4]];const TMP=salida.replace(/\.png$/,'_p');fs.mkdirSync(TMP,{recursive:true});
const C=execFileSync('git',['-C',__dirname+'/../..','rev-parse','--short','HEAD']).toString().trim();
const V=alta==='alta'?'alta resolución':'malla estándar (m2)';
const FE=['n3215','n2479','n2652','n1649','n2427','n2623'],FM=FE.concat(['n1795','n1796','n1828','n1832']);
const PO=['n1284','n1281','n1282','n1276','n1275','n1877'],PS=['n1284','n1281','n1282','n1276','n1275'];
const PAN=[
 {n:'1 · Triángulo femoral, vista anterior, con músculos',ids:FM,op:0.22,mop:0.55,cam:[0,1.5,0.24,-0.06,0.84,0.04],
  L:[['n3215','Nervio femoral (lateral)',[-0.072,0.9,0.04],-210,-40],['n2479','Arteria femoral',[-0.052,0.86,0.046],90,-90],['n2652','Vena femoral (medial)',[-0.042,0.86,0.046],100,0],['n1649','Ligamento inguinal',[-0.1,0.9,0.052],-200,-110],['n1795','Iliaco (iliopsoas)',[-0.085,0.88,0.028],-230,60],['n1828','Sartorio',[-0.083,0.82,0.042],-230,150],['n1832','Pectíneo',[-0.05,0.8,0.02],130,100]]},
 {n:'2 · Triángulo femoral, vista lateral derecha, con músculos',ids:FM,op:0.22,mop:0.55,cam:[-1.5708,1.5,0.24,-0.06,0.84,0.04],
  L:[['n3215','Nervio femoral, sobre el iliopsoas',[-0.07,0.84,0.03],-230,-90],['n2479','Arteria femoral',[-0.06,0.84,0.044],-200,60],['n1828','Sartorio (el nervio pasa por detrás)',[-0.08,0.82,0.042],180,-100],['n1795','Iliaco',[-0.085,0.88,0.025],160,60]]},
 {n:'3 · Triángulo femoral, vista anterior, sin músculos',ids:FE,op:0.2,mop:1,cam:[0,1.5,0.2,-0.06,0.85,0.04],
  L:[['n3215','Nervio femoral: lateral a la arteria',[-0.072,0.85,0.04],-220,-30],['n2479','Arteria femoral',[-0.055,0.86,0.046],110,-70],['n2652','Vena femoral',[-0.044,0.85,0.046],120,30],['n1649','Ligamento inguinal',[-0.1,0.9,0.052],-220,-120],['n2427','Arteria femoral profunda',[-0.07,0.78,0.03],-230,90]]},
 {n:'4 · Rodilla derecha, vista posterior, con poplíteo',ids:PO,op:0.3,mop:1,cam:[Math.PI,1.5,0.16,-0.095,0.44,-0.05],
  L:[['n1284','Lig. poplíteo arqueado: tronco',[-0.109,0.418,-0.058],-230,60],['n1284','Rama lateral (al cóndilo femoral lateral)',[-0.111,0.458,-0.058],-230,-90],['n1284','Rama medial (cápsula posterior)',[-0.085,0.449,-0.056],150,-100],['n1877','Poplíteo',[-0.09,0.41,-0.058],150,120],['n1282','Lig. poplíteo oblicuo',[-0.075,0.47,-0.05],-60,-160],['n1281','Lig. colateral peroneo',[-0.115,0.43,-0.04],-230,-10]]},
 {n:'5 · Rodilla derecha, vista posterior, sin músculo',ids:PS,op:0.3,mop:1,cam:[Math.PI,1.5,0.14,-0.095,0.44,-0.05],
  L:[['n1284','Lig. poplíteo arqueado (en Y)',[-0.1045,0.4365,-0.058],-230,60],['n1284','Tronco, desde la cabeza del peroné',[-0.109,0.412,-0.057],-230,120],['n1284','Rama lateral',[-0.111,0.458,-0.058],-230,-90],['n1284','Rama medial hasta el oblicuo',[-0.075,0.45,-0.055],150,-100],['n1282','Lig. poplíteo oblicuo',[-0.075,0.47,-0.05],-60,-170]]},
 {n:'6 · Rodilla derecha, vista lateral, con poplíteo',ids:PO,op:0.3,mop:1,cam:[Math.PI*1.5,1.5,0.14,-0.095,0.44,-0.05],
  L:[['n1284','Lig. poplíteo arqueado, por detrás del poplíteo',[-0.108,0.43,-0.058],-230,100],['n1877','Poplíteo',[-0.09,0.41,-0.058],-220,-80],['n1281','Lig. colateral peroneo',[-0.117,0.43,-0.04],180,-120],['n155','Cabeza del peroné',[-0.112,0.4,-0.045],180,100]]}];
(async()=>{const S=await abrir(url,{vista:{width:1500,height:820}});const {p,ev,errores}=S;
await ev(`autoHR=false;(async()=>{for(const k of ['oseo','articular','muscular','arterial','venoso','nervioso_periferico'])await loadSys(k);})()`);await espera(9000);
if(alta==='alta'){await ev("loadHR('tronco').then(()=>loadHR('inferior'))");await espera(12000);}
const limpia=()=>p.evaluate(()=>{for(const e of document.querySelectorAll('body *')){const t=(e.textContent||'').trim();if(e.children.length===0&&/^(Listo:|Activé el modo ligero|Cargando)/.test(t)){let x=e;while(x.parentElement&&x.parentElement.id!=='stage'&&x.parentElement!==document.body&&(x.parentElement.textContent||'').trim()===t)x=x.parentElement;x.style.display='none';}}});
const fs2=[];
for(const [i,P] of PAN.entries()){
 await ev(`hiddenIds.clear();for(const k in SYS){SYS[k].on=['oseo','articular','muscular','arterial','venoso','nervioso_periferico'].includes(k);SYS[k].op=1;}SYS.oseo.op=${P.op};SYS.muscular.op=${P.mop};
  const keep=new Set(${JSON.stringify(P.ids)});for(const m of meshes){const c=m.userData.c;if(!keep.has(c.id)&&!(BS(m.userData.sys)==='oseo'&&/^(Femur|Tibia|Fibula|Hip bone|Patella)$/.test(c.en)))hiddenIds.add(c.id);}
  renderSysList();applySystems();DRAW.force=true;const c=${JSON.stringify(P.cam)};orb.T.th=c[0];orb.T.ph=c[1];orb.T.r=c[2];orb.T.tgt.set(c[3],c[4],c[5]);`);
 await espera(4000);await limpia();
 // rótulos: punto de la malla más cercano al punto de referencia, proyectado a pantalla; línea y texto
 await ev('('+(({L,titulo,pie})=>{const st=document.querySelector('#stage'),r=st.getBoundingClientRect();let sv=document.getElementById('rotB3');if(sv)sv.remove();
  sv=document.createElementNS('http://www.w3.org/2000/svg','svg');sv.id='rotB3';sv.setAttribute('style','position:fixed;left:'+r.x+'px;top:'+r.y+'px;width:'+r.width+'px;height:'+r.height+'px;pointer-events:none;z-index:99999');
  const T=(x,y,t,c,sz,w,a)=>{const e=document.createElementNS('http://www.w3.org/2000/svg','text');e.setAttribute('x',x);e.setAttribute('y',y);e.setAttribute('fill',c);e.setAttribute('font-size',sz);e.setAttribute('font-family','Segoe UI,Arial');e.setAttribute('font-weight',w||600);if(a)e.setAttribute('text-anchor',a);e.setAttribute('stroke','#000');e.setAttribute('stroke-width','3');e.setAttribute('paint-order','stroke');e.textContent=t;sv.appendChild(e);};
  for(const [id,txt,at,dx,dy] of L){const m=byId[id];if(!m||!m.geometry)continue;const pos=m.geometry.attributes.position;let best=1e9,bp=null;const v=new THREE.Vector3();for(let k=0;k<pos.count;k+=1){v.fromBufferAttribute(pos,k);m.localToWorld(v);const d=(v.x-at[0])**2+(v.y-at[1])**2+(v.z-at[2])**2;if(d<best){best=d;bp=v.clone();}}
   if(!bp)continue;bp.project(camera);const x=(bp.x*0.5+0.5)*r.width,y=(-bp.y*0.5+0.5)*r.height;const wt=txt.length*8.3+14;let tx=x+dx;if(dx<0)tx=Math.max(wt,tx);else tx=Math.min(r.width-wt-8,tx);const ty=Math.max(44,Math.min(r.height-28,y+dy));
   const ln=document.createElementNS('http://www.w3.org/2000/svg','line');ln.setAttribute('x1',x);ln.setAttribute('y1',y);ln.setAttribute('x2',tx);ln.setAttribute('y2',ty);ln.setAttribute('stroke','#ffe27a');ln.setAttribute('stroke-width','1.6');sv.appendChild(ln);
   const c=document.createElementNS('http://www.w3.org/2000/svg','circle');c.setAttribute('cx',x);c.setAttribute('cy',y);c.setAttribute('r',4);c.setAttribute('fill','#ffe27a');c.setAttribute('stroke','#000');sv.appendChild(c);
   T(tx+(dx<0?-6:6),ty+4,txt,'#fff',15,600,dx<0?'end':'start');}
  T(10,20,titulo,'#9ad1ff',16,700);T(10,r.height-10,pie,'#cfd8e3',13,500);document.body.appendChild(sv);}).toString()+')('+JSON.stringify({L:P.L,titulo:P.n,pie:'versión '+C+' · '+V+' · hombre, lado derecho · pendiente de revisión profesional'})+')');
 const f=TMP+'/panel'+(i+1)+'.png';await p.screenshot({path:f,clip:await p.evaluate(()=>{const r=document.querySelector('#stage').getBoundingClientRect();return {x:r.x,y:r.y,width:r.width,height:r.height};})});fs2.push(f);console.log(f);}
await S.b.close();
const args=[];fs2.forEach(f=>args.push('-i',f));
execFileSync('ffmpeg',['-loglevel','error','-y',...args,'-filter_complex',fs2.map((_,i)=>`[${i}:v]scale=800:620:force_original_aspect_ratio=decrease,pad=800:620:(ow-iw)/2:(oh-ih)/2[v${i}];`).join('')+fs2.map((_,i)=>`[v${i}]`).join('')+'xstack=inputs=6:layout=0_0|800_0|1600_0|0_620|800_620|1600_620[o]','-map','[o]','-frames:v','1',salida]);
console.log('ERRORES',JSON.stringify(errores));})().catch(e=>{console.error(e);process.exit(1)});
