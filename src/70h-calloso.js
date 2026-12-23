/* ◆ cuerpo calloso y comisuras (B11.2) */
/* ───── Cuerpo calloso y comisuras: fibras en cortes sagital y coronal, comisuras anterior, posterior y del fórnix, y desconexión callosa ─────
   Piezas del atlas: cuerpo calloso n2976, comisura anterior n2977, comisura del fórnix n2978, comisura posterior n2999, fórnix n2979/80, sustancia blanca n2983/n3369 y la corteza de los lóbulos (en fantasma).
   Fibras: data/calloso.glb + data/calloso.json (tools/calloso/construir.py con Blender, ids q1–q9): una fibra por tubo, de la corteza de un hemisferio a la del otro por dentro de la sustancia blanca del atlas;
   el haz es esquemático (no es tractografía). Cada vértice lleva en UV0 (parámetro de derecha a izquierda, índice de fibra): el flujo didáctico y el corte usan ese parámetro.
   Corte de las fibras: «callosotomía» (todas las fibras del cuerpo calloso) y «comisurotomía» (cuerpo calloso y comisura anterior, PRO p. 496 A); el déficit sale de estas dos listas y se dibuja en un esquema axial.
   Como referencia de fibra de proyección se puede añadir el haz corticoespinal de la escena «Vías nerviosas» (v1, v2): no cambia con la sección.
   Citas: PRO = Prometheus, Cabeza, cuello y neuroanatomía (página impresa = archivo − 17). Contenido clínico: pendiente de revisión profesional; «[sin confirmar]» = sin cita en los libros consultados. ───── */
var CAL={on:false,mode:'calloso',p:null,d:null,geo:null,ids:[],vw:'sag',cut:'sag',cutv:0,on1:{q1:1,q2:1,q3:1,q4:1,q5:0,q6:1,q7:1,q8:1,q9:1,cc:1,cor:1,wm:0,fx:1,proy:0},sel:null,les:'',pulso:1,lab:[],cv:null,cd:null,saved:null,min:false,touch:new Map(),ok:0,sheet0:null,cor:[],tauT:0};
const CLT=(es,en)=>LANG==='es'?es:en;
const CAL_C={q1:'f59e0b',q2:'3b82f6',q3:'22c55e',q4:'a855f7',q5:'ec4899',q6:'fbbf24',q7:'f97316',q8:'22d3ee',q9:'14b8a6'};
const CAL_BAND=[248,250,252,255],CAL_BS='#f8fafc',CAL_FX='e9d8a6';/* banda del corte: blanca (no rojo, que se confunde con el músculo); fórnix: arena, distinto del verde del tronco */
const CAL_G={calloso:['q1','q2','q3','q4','q5'],comisuras:['q6','q7','q8','q9']};
const CAL_N={q1:['Pico','Rostrum'],q2:['Rodilla (fórceps menor)','Genu (forceps minor)'],q3:['Tronco','Body'],q4:['Esplenio (fórceps mayor)','Splenium (forceps major)'],q5:['Tapetum','Tapetum'],q6:['Comisura anterior, parte anterior','Anterior commissure, anterior part'],q7:['Comisura anterior, parte posterior','Anterior commissure, posterior part'],q8:['Comisura posterior','Posterior commissure'],q9:['Comisura del fórnix','Fornical commissure']};
const CAL_ROT={q1:['Pico','Rostrum'],q2:['Rodilla','Genu'],q3:['Tronco','Body'],q4:['Esplenio','Splenium'],q5:['Tapetum','Tapetum'],q6:['Com. anterior (olfatoria)','Ant. comm. (olfactory)'],q7:['Com. anterior (temporal)','Ant. comm. (temporal)'],q8:['Com. posterior','Post. commissure'],q9:['Com. del fórnix','Fornical commissure']};
/* lesiones: [clave, es, en, cita, piezas de fibras cortadas, pieza del atlas que se apaga] */
const CAL_LES=[['','Sin lesión','No lesion','',[]],
 ['total','Callosotomía: sección de todo el cuerpo calloso','Callosotomy: section of the whole corpus callosum','PRO pp. 335 D, 496 A',['q1','q2','q3','q4','q5']],
 ['comi','Comisurotomía (PRO: comisurectomía) por epilepsia: cuerpo calloso y comisura anterior','Commissurotomy (PRO: "comisurectomía") for epilepsy: corpus callosum and anterior commissure','PRO p. 496 A',['q1','q2','q3','q4','q5','q6','q7']],
 ['fornix','Lesión de la comisura del fórnix (comisura hipocámpica)','Lesion of the fornical commissure (hippocampal commissure)','PRO pp. 332, 492, 540; efecto [sin confirmar]',['q9']]];
const calLes=()=>CAL_LES.find(l=>l[0]===CAL.les)||CAL_LES[0];
const calCut=(id,k)=>calLes()[4].includes(id);
const CAL_CC=['n2976','n2977','n2978','n2999','n2979','n2980','n2983','n3369'];
const CAL_PRO=['v1','v2'];
/* ───── datos ───── */
function calData(){if(CAL.p)return CAL.p;
  CAL.p=Promise.all([fetch('data/calloso.json').then(r=>{if(!r.ok)throw 0;return r.json();}),fetch('data/calloso.glb').then(r=>{if(!r.ok)throw 0;return r.arrayBuffer();}).then(b=>new Promise((res,rej)=>loader.parse(b,'',res,rej))),loadSys('nervioso_central')]).then(([d,g])=>{
    CAL.d=d;const G={};g.scene.traverse(o=>{if(!o.isMesh||!o.geometry.index)return;const id=CAT[o.name]?o.name:(o.parent&&CAT[o.parent.name]?o.parent.name:null);if(!id)return;const geo=o.geometry,uv=geo.attributes.uv;geo.userData.uv=uv?uv.array:null;geo.deleteAttribute('uv');setVattr(geo,null);geo.computeVertexNormals();geo.computeBoundingSphere();geo.userData.hr=true;G[id]=geo;});CAL.geo=G;CAL.ids=Object.keys(G);
    for(const p of d.piezas){p.cruce=p.fibras.map(S=>{for(let i=0;i<S.length-1;i++)if((S[i][0]>0)!==(S[i+1][0]>0)){const f=S[i][0]/(S[i][0]-S[i+1][0]);return [0,S[i][1]+(S[i+1][1]-S[i][1])*f,S[i][2]+(S[i+1][2]-S[i][2])*f];}return null;});
      const c=p.cruce.filter(Boolean);p.centro=c.length?[0,c.reduce((s,q)=>s+q[1],0)/c.length,c.reduce((s,q)=>s+q[2],0)/c.length]:[0,0,0];}
  }).catch(e=>{console.warn('CAL',e);CAL.p=null;});return CAL.p;}
function calBuild(){const s=SYS.nervioso_central;if(!CAL.geo||!s||s.state!=='loaded'||!s.group)return false;let ch=false;
  for(const id of CAL.ids){if(byId[id])continue;const c=entry(id);if(!c)continue;const m=new THREE.Mesh(CAL.geo[id],matFor('nervioso_central',c.ins,''));m.userData={c,sys:'nervioso_central',state:'',nuevo:true,medp:true,cal:true};s.group.add(m);byId[id]=m;meshes.push(m);ch=true;}
  if(ch){s.count=s.group.children.length;try{renderSysList();}catch(e){}}return true;}
/* corteza de los lóbulos del atlas (la misma clasificación de «Partes del encéfalo») */
function calCortex(){if(CAL.cor.length)return CAL.cor;const o=[];for(const id in CAT){const r=CAT[id];if(r[4]!=='nervioso_central'||!/^[nk]\d+$/.test(id)||!byId[id])continue;const c=encCls(r[1]);if(c.length&&c[0][0]==='lob'&&!encSulco(r[1]))o.push(id);}CAL.cor=o;return o;}
/* fantasma 3D de la corteza: giros y surcos (con los surcos el contorno queda completo y ningún extremo de fibra asoma fuera; las fibras se comprueban contra esa misma lista en tools/calloso/construir.py) */
function calCortexG(){if(CAL.corG&&CAL.corG.length)return CAL.corG;const o=[];for(const id in CAT){const r=CAT[id];if(r[4]!=='nervioso_central'||!/^[nk]\d+$/.test(id)||!byId[id])continue;const c=encCls(r[1]);if(c.length&&c[0][0]==='lob')o.push(id);}CAL.corG=o;return o;}
/* ───── abrir y cerrar ───── */
function calFront(){const el=document.getElementById('calPanel');if(el)el.hidden=false;}
function calOpen(){if(CAL.on){calFront();return;}
  if(BODY==='vh'){toast(CLT('La escena del cuerpo calloso usa el cuerpo del hombre: cambia a «Hombre».','The corpus callosum scene uses the male body: switch to "Man".'));return;}
  try{if(typeof VIA!=='undefined'&&VIA.on)viaClose();}catch(e){}try{if(typeof PCR!=='undefined'&&PCR.on)pcrClose();}catch(e){}try{if(typeof WIL!=='undefined'&&WIL.on)wilClose();}catch(e){}try{if(typeof MED!=='undefined'&&MED.on)medClose();}catch(e){}try{if(typeof ENC!=='undefined'&&ENC.on)encClose();}catch(e){}try{if(typeof VIS!=='undefined'&&VIS.on)visClose();}catch(e){}
  try{if(typeof amStop==='function')amStop();}catch(e){}
  CAL.on=true;document.body.classList.add('calon');if(isPhone()){CAL.sheet0=sheetState;setSheet('mini');}
  CAL.saved={sys:Object.fromEntries(Object.keys(SYS).map(k=>[k,{on:SYS[k].on,op:SYS[k].op}])),iso:[isoSet,isoOnly],hid:new Set(hiddenIds),sel:selected&&selected.m};
  SYS.nervioso_central.on=true;
  calData().then(()=>{if(!CAL.on)return;if(!CAL.d){toast(CLT('No se pudo cargar la escena del cuerpo calloso','Could not load the corpus callosum scene'));calClose();return;}
    calBuild();CAL.mode='calloso';CAL.vw='sag';CAL.cut='sag';CAL.cutv=-2;CAL.sel=null;CAL.les='';calUI();calMode('calloso');try{viewOffset();}catch(e){}});}
function calClose(){if(!CAL.on)return;CAL.on=false;cancelAnimationFrame(CAL.pa);const s=CAL.saved;CAL.saved=null;
  try{sectLocalOff();}catch(e){}removeLabels('cal');CAL.lab=[];
  for(const [id,o] of CAL.touch){const m=byId[id];if(!m)continue;const u=m.userData;u.ex=o.ex;u.medp=o.medp;refreshState(m);}CAL.touch.clear();
  for(const id of [...CAL.ids,...CAL_PRO]){const m=byId[id];if(m)calTintOff(m);}
  {const s0=SYS.nervioso_central,ids=[...(CAL.ids||[]),...(CAL.proyOwn||[])];for(const id of ids){const m=byId[id];if(!m)continue;if(s0&&s0.group)s0.group.remove(m);const i=meshes.indexOf(m);if(i>=0)meshes.splice(i,1);delete byId[id];}if(s0&&s0.group)s0.count=s0.group.children.length;}
  if(s){for(const k in s.sys)if(SYS[k]){SYS[k].on=s.sys[k].on;SYS[k].op=s.sys[k].op;}isoSet=s.iso[0];isoOnly=s.iso[1];hiddenIds.clear();s.hid.forEach(x=>hiddenIds.add(x));}
  document.body.classList.remove('calon');if(CAL.sheet0){setSheet(CAL.sheet0);CAL.sheet0=null;}
  const el=document.getElementById('calPanel');if(el)el.remove();CAL.cv=null;CAL.cd=null;CAL.les='';applySystems();try{renderSysList();}catch(e){}try{setView('reset');}catch(e){}try{camera.clearViewOffset();}catch(e){}DRAW.force=true;}
function calOffs(r){if(!CAL||!CAL.on||!isPhone())return 0;const el=document.getElementById('calPanel');if(!el)return 0;const q=el.getBoundingClientRect();return Math.max(0,(r.bottom-q.top)/2-40);}
function calOffX(r){if(!CAL||!CAL.on||isPhone())return 0;const el=document.getElementById('calPanel');if(!el||el.hidden)return 0;const q=el.getBoundingClientRect();return Math.max(0,(r.right-q.left+8)/2);}
/* ───── estados de las piezas ───── */
function calSet(id,st,medp){const m=byId[id];if(!m)return;const u=m.userData;if(!CAL.touch.has(id))CAL.touch.set(id,{ex:u.ex||'',medp:!!u.medp});if(medp!==undefined)u.medp=medp;if(u.ex!==st){u.ex=st;refreshState(m);}}
function calProyLoad(){if(!CAL.on1.proy)return Promise.resolve();return viaData().then(()=>{if(!CAL.on)return;const s=SYS.nervioso_central;if(!VIA.geo||!s||!s.group)return;CAL.proyOwn=CAL.proyOwn||[];for(const id of CAL_PRO){if(byId[id]||!VIA.geo[id])continue;const c=entry(id);if(!c)continue;const m=new THREE.Mesh(VIA.geo[id],matFor('nervioso_central',c.ins,''));m.userData={c,sys:'nervioso_central',state:'',nuevo:true,medp:true,via:true,calP:true};s.group.add(m);byId[id]=m;meshes.push(m);CAL.proyOwn.push(id);}s.count=s.group.children.length;});}
function calPieceIds(){const m=CAL.mode,o=[],fx=m==='clinica'&&CAL.les==='fornix',fib=m==='calloso'?CAL_G.calloso:m==='comisuras'?CAL_G.comisuras:fx?['q9']:[...CAL_G.calloso,...CAL_G.comisuras];/* con la lesión del fórnix solo se dibuja la comisura del fórnix: así se ve en gris lo cortado, sin las fibras callosales encima */
  for(const id of fib)if(CAL.on1[id])o.push(id);
  if(CAL.on1.cc&&!fx)o.push('n2976');if(m!=='calloso'){if(fx)o.push('n2978');else o.push('n2977','n2999','n2978');}if(CAL.on1.fx)o.push('n2979','n2980');if(CAL.on1.wm)o.push('n2983','n3369');if(CAL.on1.cor)o.push(...calCortexG());if(CAL.on1.proy)o.push(...CAL_PRO.filter(i=>byId[i]));return o;}
function calScene(){const ids=new Set(calPieceIds());
  for(const k in SYS){SYS[k].on=(k==='nervioso_central');SYS[k].op=1;}SYS.oseo.on=false;isoOnly=true;isoSet=ids;hiddenIds.clear();
  for(const [id,o] of CAL.touch){const m=byId[id];if(!m)continue;m.userData.ex=o.ex;m.userData.medp=o.medp;refreshState(m);}CAL.touch.clear();
  for(const p of CAL.d.piezas)if(ids.has(p.id))calSet(p.id,'mc'+CAL_C[p.id],true);
  const cc=CAL.mode==='calloso'||CAL.mode==='clinica';
  if(ids.has('n2976'))calSet('n2976','pt94a3b8',true);
  if(ids.has('n2977'))calSet('n2977','pc'+CAL_C.q6,true);if(ids.has('n2999'))calSet('n2999','pc'+CAL_C.q8,true);if(ids.has('n2978')){if(CAL.mode==='clinica'&&CAL.les==='fornix')calSet('n2978','exf',false);else calSet('n2978','pt'+CAL_C.q9,true);}/* con la lesión del fórnix la malla del atlas queda en fantasma para que se vea el gris de las fibras */
  for(const f of ['n2979','n2980'])if(ids.has(f))calSet(f,'pt'+CAL_FX,true);
  for(const f of ['n2983','n3369'])if(ids.has(f))calSet(f,'exf',false);
  for(const id of calCortexG())if(ids.has(id))calSet(id,'exf',false);
  for(const id of CAL_PRO)if(ids.has(id))calSet(id,'mcfbbf24',true);
  applySystems();calTint();try{renderSysList();}catch(e){}calLabels();DRAW.force=true;}
/* ───── flujo didáctico y corte de las fibras ───── */
function calTintOff(m){const t=m.geometry.attributes.vtint;if(!t)return;if(m.userData.calT){t.array.fill(0);t.needsUpdate=true;m.userData.calT=false;}}
function calVerts(m){if(!m.userData.calV||m.userData.calVg!==m.geometry){m.userData.calV=viaVerts(m);m.userData.calVg=m.geometry;}return m.userData.calV;}
function calTintM(m,fn){const t=m.geometry.attributes.vtint;if(!t)return;const a=t.array,n=a.length/4,uv=m.geometry.userData.uv;if(!uv){return;}let any=false;
  for(let i=0;i<n;i++){const r=fn(i,uv[i*2],uv[i*2+1]);if(r){a[i*4]=r[0];a[i*4+1]=r[1];a[i*4+2]=r[2];a[i*4+3]=r[3];any=true;}else{a[i*4]=a[i*4+1]=a[i*4+2]=a[i*4+3]=0;}}
  t.needsUpdate=true;m.userData.calT=any;}
/* estado de cada fibra: 'cut' si la lesión la corta */
function calFibState(id,k){return calCut(id,k)?'cut':'';}
function calTint(tau){if(!CAL.d)return;const ph=k=>(k*0.61803)%1,W=.07;
  for(const p of CAL.d.piezas){const m=byId[p.id];if(!m)continue;const cut=calCut(p.id),nk=p.n,V=calVerts(m);
    calTintM(m,(i,s,vk)=>{const k=Math.floor(vk*nk),x=V[i*3]*1000;
      if(cut){if(Math.abs(x)<1.3)return CAL_BAND;if(x>0)return [107,114,128,255];}
      if(tau!=null&&CAL.pulso&&CAL.on1[p.id]){const t=(tau+ph(k))%1;let d=Math.abs(s-t);if(d<W){if(cut&&x>0)return null;return [255,248,170,Math.round(255*(1-d/W))];}}
      return null;});}
  const lesPro=0;for(const id of CAL_PRO){const m=byId[id];if(m)calTintOff(m);}
  DRAW.force=true;}
function calPulse(){cancelAnimationFrame(CAL.pa);if(!CAL.on)return;if(!CAL.pulso){calTint(null);return;}const t0=performance.now();CAL.lastT=0;
  const tick=now=>{if(!CAL.on||!CAL.pulso)return;CAL.tau=((now-t0)/2000)%1;if(now-CAL.lastT>80){CAL.lastT=now;calTint(CAL.tau);}CAL.pa=requestAnimationFrame(tick);};CAL.pa=requestAnimationFrame(tick);}
/* ───── cámara y cortes ───── */
const CAL_CT=[0,1.6335,-.0035];
function calCam(){const ph=isPhone();let t,r,th,pl;
  if(CAL.vw==='sag'){t=[0,CAL_CT[1],CAL_CT[2]];r=ph?.62:.46;th=Math.PI/2;pl=Math.PI/2;}
  else if(CAL.vw==='fro'){t=[0,CAL_CT[1],CAL.cutv/1000];r=ph?.7:.52;th=0;pl=Math.PI/2;}
  else if(CAL.vw==='sup'){t=[0,CAL_CT[1]-.005,CAL_CT[2]];r=ph?.8:.6;th=Math.PI;pl=.15;}
  else{t=[0,CAL_CT[1],CAL_CT[2]];r=ph?.8:.62;th=2.35;pl=1.05;}
  if(!ph){/* escritorio: el encéfalo entero cabe en el hueco libre a la izquierda del panel (88 %) */const st=stage.getBoundingClientRect(),el=document.getElementById('calPanel');let fw=st.width;if(el&&!el.hidden){const q=el.getBoundingClientRect();if(q.width>.12*st.width)fw=q.left-st.left-8;}
    const ext={sag:185,fro:140,sup:140,obl:200}[CAL.vw]||185,need=ext/1000*(st.height/2)/(.88*Math.max(200,fw)*Math.tan(Math.PI/12));r=Math.max(r,need);}
  CAL.cp=new V3(...t);orb.T.tgt.set(...t);orb.tgt.set(...t);orb.T.r=orb.r=r;orb.T.th=orb.th=th;orb.T.ph=orb.ph=pl;FIT_USER=true;
  if(CAL.vw==='sag')sectLocal('sag',new V3(CAL.cutv/1000,0,0),0);else if(CAL.vw==='fro')sectLocal('fro',new V3(0,0,CAL.cutv/1000),0);else sectLocalOff();DRAW.force=true;}
function calView(v){if(!CAL.on||!CAL.p)return;CAL.vw=v;CAL.cut=v==='sag'||v==='fro'?v:'';if(v==='sag')CAL.cutv=-2;if(v==='fro')CAL.cutv=CAL.mode==='comisuras'?14:-5;CAL.sel=null;calCam();calScene();calRefresh();try{viewOffset();}catch(e){}}
function calCutMove(mm){if(!CAL.on||!CAL.cut)return;CAL.cutv=mm;try{calPanelAct();}catch(e){}const t=mm/1000;if(CAL.cut==='sag')sectLocal('sag',new V3(t,0,0),0);else{sectLocal('fro',new V3(0,0,t),0);const q=CAL.cp;if(q){q.z=t;orb.T.tgt.set(q.x,q.y,t);orb.tgt.set(q.x,q.y,t);}}CAL.lk=null;calDraw();calLabels();DRAW.force=true;}
const calClip=(x,y,z)=>CAL.cut==='sag'?x>CAL.cutv/1000+.0002:CAL.cut==='fro'?z>CAL.cutv/1000+.0002:false;
/* ───── rótulos 3D: un punto en un vértice visible de su pieza, caja al margen con línea guía ───── */
const CAL_RC=new THREE.Raycaster();
function calOccl(id,p,cp){const d=p.clone().sub(cp),L=d.length();d.normalize();CAL_RC.set(cp,d);CAL_RC.far=L-.0008;const ms=[];for(const q of isoSet){const m=byId[q];if(!m||q===id||!m.visible||hiddenIds.has(q))continue;const ex=m.userData.ex||'';if(/^(pt|exf|mc)/.test(ex))continue;ms.push(m);}
  for(const h of CAL_RC.intersectObjects(ms,false))if(!calClip(h.point.x,h.point.y,h.point.z))return true;return false;}
function calAnc(L,cp){for(const id of L.ids){const m=byId[id];if(!m||!m.geometry||!m.geometry.attributes.position||hiddenIds.has(id))continue;m.updateMatrixWorld(true);const V=calVerts(m),N=m.geometry.attributes.normal?m.geometry.attributes.normal.array:null,cand=[];
    for(let i=0;i<V.length;i+=3){if(calClip(V[i],V[i+1],V[i+2]))continue;if(N&&N[i]*(cp.x-V[i])+N[i+1]*(cp.y-V[i+1])+N[i+2]*(cp.z-V[i+2])<=0)continue;
      if(L.q&&Math.hypot(V[i]*1000-L.q[0],V[i+1]*1000-L.q[1],V[i+2]*1000-L.q[2])>(L.qr||3))continue;cand.push(i);}
    if(!cand.length)continue;const tx=L.q?L.q[0]/1000:V[cand[0]],ty=L.q?L.q[1]/1000:V[cand[0]+1],tz=L.q?L.q[2]/1000:V[cand[0]+2];
    cand.sort((a,b)=>((V[a]-tx)**2+(V[a+1]-ty)**2+(V[a+2]-tz)**2)-((V[b]-tx)**2+(V[b+1]-ty)**2+(V[b+2]-tz)**2));
    for(let k=0;k<Math.min(cand.length,22);k++){const i=cand[k],p=new V3(V[i],V[i+1],V[i+2]);if(!calOccl(id,p,cp)){L.id=id;return p;}}}
  return null;}
function calSafe(r){const ph=isPhone();let x0=6,x1=r.width-6,y0=8,y1=r.height-8;
  if(ph){for(const e of document.querySelectorAll('#qbar,.tools,#mbar,#topbar,header')){const q=e.getBoundingClientRect();if(q.width&&q.height&&q.bottom>r.top&&q.top<r.top+130&&q.bottom-r.top<170)y0=Math.max(y0,q.bottom-r.top+6);}const el=document.getElementById('calPanel');if(el){const q=el.getBoundingClientRect();y1=Math.min(y1,q.top-r.top-6);}}
  else{const el=document.getElementById('calPanel');if(el&&!el.hidden){const q=el.getBoundingClientRect();if(q.width>0.12*r.width){if(el.classList.contains('wmin'))y0=Math.max(y0,q.bottom-r.top+8);else x1=Math.min(x1,q.left-r.left-8);}}}
  return {x0,x1,y0,y1};}
function calKey(r){const e=camera.matrixWorldInverse.elements,c=camera.projectionMatrix.elements;return [e[0],e[1],e[2],e[4],e[5],e[6],e[8],e[9],e[10],e[12],e[13],e[14],c[0],c[5],c[8],c[9],r.width,r.height,camera.view?camera.view.offsetY:0,camera.view?camera.view.offsetX:0,CAL.lab.length,CAL.mode,CAL.vw,CAL.cutv,CAL.min,(document.getElementById('calPanel')||{}).offsetHeight].join();}
function calWH(L){const t=L.el.querySelector('.wt');if(!t)return [80,16];const h=L.el.hidden;if(h){L.el.hidden=false;L.el.style.visibility='hidden';}const w=t.offsetWidth||80,hh=t.offsetHeight||16;if(h){L.el.hidden=true;L.el.style.visibility='';}return [w,hh];}
function calLay(r){const sa=calSafe(r),vis=[],cp=camera.position;
  for(const L of CAL.lab){L.ok=false;let p=null;if(L.pt)p=new V3(L.pt[0]/1000,L.pt[1]/1000,L.pt[2]/1000);else p=calAnc(L,cp);if(!p)continue;const v=p.clone().project(camera);if(v.z>1)continue;L.X=(v.x+1)/2*r.width;L.Y=(1-v.y)/2*r.height;L.P=p;L.ok=L.X>=sa.x0&&L.X<=sa.x1&&L.Y>=sa.y0&&L.Y<=sa.y1;if(L.ok)vis.push(L);}
  /* colocación: cada caja junto a un margen, sin tapar ningún punto de anclaje ni cruzar otras cajas ni las líneas guía de los demás; si no cabe, se prueba el otro margen y desplazamientos verticales */
  const cx0=(sa.x0+sa.x1)/2,hv=isPhone()?Math.max(15,Math.min(22,Math.floor((sa.y1-sa.y0-8)/Math.max(1,vis.length)))):22;
  for(const L of vis)L.w=calWH(L)[0];
  const boxes=[],guias=[],hit=(a,b)=>a[0]<b[2]&&b[0]<a[2]&&a[1]<b[3]&&b[1]<a[3];
  const corta=(g,b)=>{for(let k=0;k<=16;k++){const x=g[0]+(g[2]-g[0])*k/16,y=g[1]+(g[3]-g[1])*k/16;if(x>b[0]&&x<b[2]&&y>b[1]&&y<b[3])return true;}return false;};
  const guia=(L,cx,cy)=>{const dx=cx-L.X;return [L.X,L.Y,dx>0?cx-L.w/2-2:cx+L.w/2+2,cy];};
  for(const L of vis.slice().sort((a,b)=>a.Y-b.Y)){const pref=L.X<cx0?'l':'r';let best=null;
    for(const k of [pref,pref==='l'?'r':'l']){const cx=k==='l'?sa.x0+L.w/2+2:sa.x1-L.w/2-14;
      for(let s=0;s<=16&&!best;s++)for(const dy of s?[s*hv,-s*hv]:[0]){const cy=L.Y+dy,b=[cx-L.w/2-2,cy-hv/2+1,cx+L.w/2+2,cy+hv/2-1],g=guia(L,cx,cy);
        if(cy-hv/2<sa.y0-2||cy+hv/2>sa.y1+2)continue;
        if(boxes.some(q=>hit(b,q))||guias.some(q=>corta(q,b))||boxes.some(q=>corta(g,q)))continue;
        if(vis.some(M=>M.X>b[0]-7&&M.X<b[2]+7&&M.Y>b[1]-7&&M.Y<b[3]+7))continue;
        best={cx,cy,b,g};break;}
      if(best)break;}
    if(!best){const cx=pref==='l'?sa.x0+L.w/2+2:sa.x1-L.w/2-14,cy=Math.min(sa.y1-hv/2,Math.max(sa.y0+hv/2,L.Y));best={cx,cy,b:[cx-L.w/2-2,cy-hv/2+1,cx+L.w/2+2,cy+hv/2-1],g:guia(L,cx,cy)};}
    L.cx=best.cx;L.cy=best.cy;boxes.push(best.b);guias.push(best.g);}}
function calLblOk(L,X,Y,r){const key=calKey(r),now=performance.now();if(key!==CAL.lk&&now-(CAL.lt||0)>140){CAL.lk=key;CAL.lt=now;calLay(r);}
  if(!L.ok||L.cx===undefined||!L.P)return false;const el=L.el,t=el.querySelector('.wt'),ln=el.querySelector('.wl');if(!t||!ln)return true;
  const v=L.P.clone().project(camera);if(v.z>1)return false;const px=(v.x+1)/2*r.width,py=(1-v.y)/2*r.height;L.el.style.left=px+'px';L.el.style.top=py+'px';
  const wn=t.offsetWidth;if(wn&&Math.abs(wn-(L.w||0))>1)CAL.lk=null;const dx=L.cx-px,dy=L.cy-py;t.style.left=dx+'px';t.style.top=dy+'px';const w=t.offsetWidth||60,ex=dx>0?dx-w/2:dx+w/2,len=Math.hypot(ex,dy);ln.style.width=Math.max(0,len-2)+'px';ln.style.transform='rotate('+Math.atan2(dy,ex)+'rad)';return true;}
function calLabels(){removeLabels('cal');CAL.lab=[];CAL.lk=null;if(!CAL.on||!CAL.p||!CAL.d)return;
  const mk=(txt,ids,o)=>{o=o||{};const L=addLabel(txt,()=>null,'will wlx wcal','cal');L.el.innerHTML='<i class="wd"></i><u class="wl"></u><b class="wt"></b>';const t=L.el.querySelector('.wt');t.textContent=txt;if(o.col)t.style.borderColor=o.col;L.wd=1;L.wx=0;L.wy=0;L.ids=ids;L.q=o.q||null;L.qr=o.qr;L.pt=o.pt;CAL.lab.push(L);};
  const ids=new Set(calPieceIds());
  for(const p of CAL.d.piezas){if(!ids.has(p.id))continue;if(CAL.mode==='clinica'&&['q5','q6','q8','q9'].includes(p.id)&&!(CAL.les==='fornix'&&p.id==='q9'))continue;
    const c=p.centro;let q=c;if(CAL.vw==='fro'){/* el centro de las fibras que cruza el plano coronal */const w=p.fibras.map(S=>{for(let i=0;i<S.length-1;i++)if((S[i][2]>CAL.cutv)!==(S[i+1][2]>CAL.cutv)){const f=(CAL.cutv-S[i][2])/(S[i+1][2]-S[i][2]);return [S[i][0]+(S[i+1][0]-S[i][0])*f,S[i][1]+(S[i+1][1]-S[i][1])*f,CAL.cutv];}return null;}).filter(Boolean).filter(a=>a[0]<0);if(!w.length)continue;q=[0,0,0].map((_,k)=>w.reduce((s,a)=>s+a[k],0)/w.length);}
    if(CAL.vw==='sag'||CAL.vw==='fro')mk(CLT(...CAL_ROT[p.id]),[p.id],{col:'#'+CAL_C[p.id],q,qr:CAL.vw==='fro'?9:5});else mk(CLT(...CAL_ROT[p.id]),[p.id],{col:'#'+CAL_C[p.id],q:q,qr:30});}
  if(CAL.on1.proy&&byId.v1)mk(CLT('Corticoespinal (proyección)','Corticospinal (projection)'),['v1'],{col:'#fbbf24'});
  if(CAL.vw==='sag'){mk(CLT('Anterior','Anterior'),[],{pt:[0,1700,78],col:'#94a3b8'});if(!isPhone())mk(CLT('Posterior','Posterior'),[],{pt:[0,1700,-98],col:'#94a3b8'});}
  if(CAL.les&&CAL.les!=='fornix'&&CAL.vw!=='fro')mk(CLT('Plano de sección','Section plane'),[],{pt:[0,1654,CAL_CT[2]*1000+28],col:CAL_BS});}
/* ───── esquema 2D con la misma orientación que el 3D ───── */
function calCv(cv){const w=Math.round(cv.getBoundingClientRect().width)||440;const h=Math.round(w*(cv.dataset.asp||.62));if(cv.width!==w)cv.width=w;if(cv.height!==h)cv.height=h;return [cv.getContext('2d'),w,h];}
/* la geometría de una pieza puede cambiar por otra de más resolución (HR) después de que wilSlice guardara sus vértices: se invalida la caché */
function calFresh(ids){for(const id of ids){const m=byId[id];if(!m||!m.geometry||!m.geometry.attributes.position)continue;const n=m.geometry.attributes.position.count;if(m.userData.wilWn!==n){m.userData.wilW=null;m.userData.wilWn=n;}}}
function calSlice(ax,val,ids){calFresh(ids);return wilSlice(ax,val,ids);}
/* silueta sagital del hemisferio derecho: vértices de la corteza y la sustancia blanca (x < 0) proyectados en celdas de 3 mm (se rehace si cambia la geometría) */
function calSil(){const ids=[...calCortex(),'n2983','n3369'];let key='';for(const id of ids){const m=byId[id];key+=m&&m.geometry?m.geometry.attributes.position.count+',':'0,';}
  if(CAL.sil&&CAL.silK===key)return CAL.sil;const cs=3,set=new Map();let z0=1e9,z1=-1e9,y0=1e9,y1=-1e9;
  for(const id of ids){const m=byId[id];if(!m||!m.geometry||!m.geometry.attributes.position)continue;const V=calVerts(m);for(let i=0;i<V.length;i+=3){if(V[i]>0)continue;const z=V[i+2]*1000,y=V[i+1]*1000;set.set(Math.round(z/cs)+','+Math.round(y/cs),[Math.round(z/cs),Math.round(y/cs)]);z0=Math.min(z0,z);z1=Math.max(z1,z);y0=Math.min(y0,y);y1=Math.max(y1,y);}}
  /* cierre: una celda vacía con vecinos ocupados a los dos lados se rellena */
  const add=[];for(const [k,[a,b]] of set)for(const [da,db] of [[1,0],[0,1],[1,1],[1,-1]]){if(set.has((a+2*da)+','+(b+2*db))&&!set.has((a+da)+','+(b+db)))add.push([a+da,b+db]);}
  for(const [a,b] of add)set.set(a+','+b,[a,b]);CAL.sil={cs,cells:[...set.values()],z0,z1,y0,y1};CAL.silK=key;return CAL.sil;}
function calLoopsPts(S){const o=[];for(const id in S)for(const l of S[id])for(const p of l)o.push(p);return o;}
/* corte sagital (anterior a la izquierda) o coronal (la derecha del paciente D a la izquierda de la imagen): secciones del atlas y las fibras que cruza el plano */
function calDraw(){const cv=CAL.cv;if(!cv||!CAL.on||!CAL.d)return;const m=CAL.mode,ax=CAL.cut==='fro'?'z':'x',val=CAL.cut?CAL.cutv/1000:-.002;cv.dataset.asp=ax==='z'?'.72':'.58';const [g,W,H]=calCv(cv);g.clearRect(0,0,W,H);g.fillStyle='#0d1320';g.fillRect(0,0,W,H);
  const ids=['n2976','n2977','n2978','n2999','n2979','n2980','n2983','n3369',...calCortex()];const S=calSlice(ax,val,ids);
  const wmS=calSlice(ax,val,['n2983','n3369']);
  let a0=1e9,a1=-1e9,b0=1e9,b1=-1e9;const SL=ax==='x'?calSil():null;if(SL){a0=SL.z0;a1=SL.z1;b0=SL.y0;b1=SL.y1;}else for(const p of calLoopsPts(wmS)){a0=Math.min(a0,p[0]);a1=Math.max(a1,p[0]);b0=Math.min(b0,p[1]);b1=Math.max(b1,p[1]);}
  if(a0>a1){g.fillStyle='#9fb0c8';g.font='12px system-ui,sans-serif';g.textAlign='center';g.fillText(CLT('El plano no corta el encéfalo','The plane does not cut the brain'),W/2,H/2);return;}
  const pad=ax==='z'?10:8,sc=Math.min((W-2*pad)/(a1-a0),(H-34)/(b1-b0)),ca=(a0+a1)/2,cb=(b0+b1)/2,sg=ax==='z'?1:-1,X=a=>W/2+sg*(a-ca)*sc,Y=b=>(H-8)/2+7-(b-cb)*sc;CAL.v2={ax,val,sc,ca,cb,sg,W,H,X,Y};
  const fill=(L,col,st)=>{g.fillStyle=col;if(st){g.strokeStyle=st;g.lineWidth=.8;}g.beginPath();L.forEach((p,i)=>i?g.lineTo(X(p[0]),Y(p[1])):g.moveTo(X(p[0]),Y(p[1])));g.closePath();g.fill();if(st)g.stroke();};
  if(SL){/* silueta: celdas interiores (rodeadas por dos filas de vecinas) pintadas como discos que las cubren; el borde sale liso y del mismo tamaño, sin escalones */const k=cv.nitK||1,o=document.createElement('canvas');o.width=W*k;o.height=H*k;const og=o.getContext('2d');og.scale(k,k);og.fillStyle='#94a3b8';const cc=SL.cells,hs=new Set(cc.map(c=>c[0]+','+c[1])),r=SL.cs*sc*2.75;og.beginPath();for(const [a,b] of cc){let n=0;for(let x=-2;x<3;x++)for(let y=-2;y<3;y++)if(hs.has((a+x)+','+(b+y)))n++;if(n<25)continue;const x=X(a*SL.cs),y=Y(b*SL.cs);og.moveTo(x+r,y);og.arc(x,y,r,0,7);}og.fill();g.globalAlpha=.14;g.drawImage(o,0,0,W,H);g.globalAlpha=1;}
  if(CAL.on1.cor)for(const id of calCortex())for(const l of (S[id]||[]))fill(l,'rgba(148,163,184,.16)','rgba(148,163,184,.35)');
  for(const id of ['n2983','n3369'])for(const l of (wmS[id]||[]))fill(l,'rgba(226,232,240,.10)','rgba(226,232,240,.3)');
  for(const id of ['n2979','n2980'])if(CAL.on1.fx)for(const l of (S[id]||[]))fill(l,'rgba(233,216,166,.6)','rgba(240,226,184,.9)');
  if(CAL.on1.cc)for(const l of (S.n2976||[]))fill(l,'rgba(148,163,184,.35)','rgba(203,213,225,.8)');
  for(const [id,c] of [['n2977',CAL_C.q6],['n2999',CAL_C.q8],['n2978',CAL_C.q9]])if(m!=='calloso'||ax==='x')for(const l of (S[id]||[]))fill(l,'#'+c+'88','#'+c);
  /* fibras */
  const show=calPieceIds();for(const p of CAL.d.piezas){if(!show.includes(p.id))continue;const cut=calCut(p.id);g.fillStyle=g.strokeStyle='#'+CAL_C[p.id];
    if(ax==='x'){/* puntos donde cada fibra cruza el plano sagital */for(let k=0;k<p.fibras.length;k++){const F=p.fibras[k];for(let i=0;i<F.length-1;i++)if((F[i][0]>val*1000)!==(F[i+1][0]>val*1000)){const f=(val*1000-F[i][0])/(F[i+1][0]-F[i][0]),z=F[i][2]+(F[i+1][2]-F[i][2])*f,y=F[i][1]+(F[i+1][1]-F[i][1])*f;g.globalAlpha=cut?.55:.95;g.fillStyle=cut?CAL_BS:'#'+CAL_C[p.id];g.beginPath();g.arc(X(z),Y(y),1.5,0,7);g.fill();break;}}g.globalAlpha=1;}
    else{g.lineWidth=1;g.globalAlpha=.55;for(const F of p.fibras){g.beginPath();let on=false;for(let i=0;i<F.length-1;i++){const za=F[i][2]-val*1000,zb=F[i+1][2]-val*1000;if(Math.abs(za)<2.6||Math.abs(zb)<2.6||(za>0)!==(zb>0)){const q=[F[i][0],F[i][1]],r2=[F[i+1][0],F[i+1][1]];if(!on){g.moveTo(X(q[0]),Y(q[1]));on=true;}g.lineTo(X(r2[0]),Y(r2[1]));}else on=false;}g.stroke();}g.globalAlpha=1;}}
  if(CAL.les){g.strokeStyle=CAL_BS;g.lineWidth=2;g.setLineDash([4,3]);if(ax==='z'){g.beginPath();g.moveTo(X(0),Y(1640));g.lineTo(X(0),Y(1655));g.stroke();}g.setLineDash([]);}
  /* orientación, igual que el 3D */
  g.fillStyle='#e5ecf6';g.font='11px system-ui,sans-serif';g.textAlign='center';g.fillText(CLT('Superior','Superior'),W/2,10);g.fillText(CLT('Inferior','Inferior'),W/2,H-3);
  g.textAlign='left';g.fillText(ax==='x'?CLT('Anterior','Anterior'):CLT('D (derecha)','R (right)'),4,H-3);g.textAlign='right';g.fillText(ax==='x'?CLT('Posterior','Posterior'):CLT('I (izquierda)','L (left)'),W-4,H-3);
  /* nombres de las partes en el corte sagital */
  CAL.l2=[];if(ax==='x')for(const id of CAL_G.calloso){if(!show.includes(id))continue;const p=CAL.d.piezas.find(q=>q.id===id);if(id==='q5')continue;const c=p.centro,px=X(c[2]),py=Y(c[1]);const up=id==='q3'||id==='q2';const ty=up?Math.max(24,py-26):Math.min(H-14,py+30);g.strokeStyle='#'+CAL_C[id];g.lineWidth=1;g.beginPath();g.moveTo(px,py);g.lineTo(px,up?ty+3:ty-10);g.stroke();g.fillStyle='#'+CAL_C[id];g.beginPath();g.arc(px,py,2.6,0,7);g.fill();g.font='600 11px system-ui,sans-serif';g.fillStyle='#e5ecf6';g.textAlign='center';g.fillText(CLT(...CAL_ROT[id]),Math.max(30,Math.min(W-30,px)),ty);CAL.l2.push({id,t:CLT(...CAL_ROT[id]),px,py});}
  g.textAlign='left';}
/* esquema de la desconexión: corte axial visto desde arriba (anterior arriba, la izquierda del paciente a la izquierda de la imagen), calculado de las mismas piezas */
function calDrawDes(){const cv=CAL.cd;if(!cv||!CAL.on||CAL.mode!=='clinica')return;cv.dataset.asp='1';const [g,W,H]=calCv(cv);g.clearRect(0,0,W,H);g.fillStyle='#0d1320';g.fillRect(0,0,W,H);
  const Y0=1.6535,ids=[...calCortex(),'n2983','n3369'],S=calSlice('y',Y0,ids);let a0=1e9,a1=-1e9,b0=1e9,b1=-1e9;for(const p of calLoopsPts(S)){a0=Math.min(a0,p[0]);a1=Math.max(a1,p[0]);b0=Math.min(b0,p[1]);b1=Math.max(b1,p[1]);}
  if(a0>a1){g.fillStyle='#9fb0c8';g.font='12px system-ui,sans-serif';g.fillText(CLT('El plano no corta el encéfalo','The plane does not cut the brain'),20,20);return;}
  /* pie: leyenda partida en líneas que caben en el ancho (teléfono), fila con I / D y título */
  g.font='10.5px system-ui,sans-serif';const legT=CLT('amarillo: campo visual izquierdo · azul: campo visual derecho · verde: mano izquierda','yellow: left visual field · blue: right visual field · green: left hand'),legL=[];{let cur='';for(const q of legT.split(' · ')){const c=cur?cur+' · '+q:q;if(!cur||g.measureText(c).width<=W-10)cur=c;else{legL.push(cur);cur=q;}}if(cur)legL.push(cur);}
  const top=40,bot=14*(2+legL.length)+6,sc=Math.min((W-20)/(a1-a0),(H-top-bot)/(b1-b0)),xc=(a0+a1)/2,zc=(b0+b1)/2;
  /* wilSlice('y') da [x, z] en mm; anterior arriba y la izquierda del paciente (x > 0) a la izquierda de la imagen, como el 3D desde arriba */
  const px=x=>W/2-(x-xc)*sc,pz=z=>top+(H-top-bot)/2-(z-zc)*sc;CAL.v3={px,pz,W,H};
  const draw=(S2,fillc,strokec)=>{g.fillStyle=fillc;if(strokec)g.strokeStyle=strokec;for(const id in S2)for(const l of S2[id]){g.beginPath();l.forEach((p,i)=>i?g.lineTo(px(p[0]),pz(p[1])):g.moveTo(px(p[0]),pz(p[1])));g.closePath();g.fill();if(strokec)g.stroke();}};
  draw(calSlice('y',Y0,calCortex()),'rgba(148,163,184,.16)','rgba(148,163,184,.4)');draw(calSlice('y',Y0,['n2983','n3369']),'rgba(226,232,240,.10)');
  const les=!!CAL.les&&calLes()[4].includes('q3'),ZC=-38;/* el cruce de las fibras occipitales es el esplenio */
  g.font='600 10.5px system-ui,sans-serif';
  const dot=(x,z,c,t,al)=>{g.fillStyle=c;g.beginPath();g.arc(px(x),pz(z),6,0,7);g.fill();g.strokeStyle='#0b1120';g.lineWidth=1;g.stroke();const tw=g.measureText(t).width;if(al==='left'&&px(x)+10+tw>W-3)al='right';else if(al==='right'&&px(x)-10-tw<3)al='left';g.fillStyle='#e5ecf6';g.textAlign=al;g.fillText(t,px(x)+(al==='left'?10:-10),pz(z)+4);};
  const OL=[26,-84],OR=[-26,-84],LG=[48,-30],MR=[-42,8],QU=[0,62];
  dot(OL[0],OL[1],'#a855f7',CLT('Visual I','Visual L'),'right');dot(OR[0],OR[1],'#a855f7',CLT('Visual D','Visual R'),'left');
  dot(LG[0],LG[1],'#3b82f6',CLT('Lenguaje (97 %)','Language (97 %)'),'left');dot(MR[0],MR[1],'#22c55e',CLT('Mano izq. (córtex D)','Left hand (cortex R)'),'left');
  /* el cuerpo calloso en el plano medio: de la rodilla al esplenio */
  g.lineCap='round';g.strokeStyle=les?CAL_BS:'#cbd5e1';g.lineWidth=les?5:4;g.beginPath();g.moveTo(px(0),pz(40));g.lineTo(px(0),pz(-47));g.stroke();
  if(les){g.strokeStyle=CAL_BS;g.lineWidth=3;const cx=px(0),cy=pz(ZC);g.beginPath();g.moveTo(cx-10,cy-10);g.lineTo(cx+10,cy+10);g.moveTo(cx+10,cy-10);g.lineTo(cx-10,cy+10);g.stroke();}
  g.fillStyle=les?'#e2e8f0':'#cbd5e1';g.textAlign='left';g.fillText(les?CLT('cuerpo calloso seccionado','corpus callosum cut'):CLT('cuerpo calloso','corpus callosum'),px(0)+9,pz(30));
  const box=(x0,x1,t,c)=>{g.fillStyle=c;g.fillRect(x0,5,x1-x0,22);g.fillStyle='#0b1120';g.font='600 11px system-ui,sans-serif';g.textAlign='center';g.fillText(t,(x0+x1)/2,20);};
  CAL.m2={campoI:[W*.04,W*.46],campoD:[W*.54,W*.96],mano:[px(MR[0]),pz(MR[1])],lenguaje:[px(LG[0]),pz(LG[1])],corteD:[px(OR[0]),pz(OR[1])],corteI:[px(OL[0]),pz(OL[1])],corte:[px(0),pz(ZC)],les,W,H};
  box(W*.04,W*.46,CLT('Campo visual izquierdo','Left visual field'),'#fbbf24');box(W*.54,W*.96,CLT('Campo visual derecho','Right visual field'),'#38bdf8');
  const arrow=(x0,y0,x1,y1,c,dash,head)=>{g.strokeStyle=c;g.fillStyle=c;g.lineWidth=2;g.setLineDash(dash?[5,4]:[]);g.beginPath();g.moveTo(x0,y0);g.lineTo(x1,y1);g.stroke();g.setLineDash([]);if(head===false)return;const an=Math.atan2(y1-y0,x1-x0);g.beginPath();g.moveTo(x1,y1);g.lineTo(x1-8*Math.cos(an-.4),y1-8*Math.sin(an-.4));g.lineTo(x1-8*Math.cos(an+.4),y1-8*Math.sin(an+.4));g.closePath();g.fill();};
  /* cada campo visual baja al quiasma, cruza y lo recibe el córtex visual del lado CONTRARIO: el izquierdo, el córtex derecho */
  const Q=[px(QU[0]),pz(QU[1])];g.fillStyle='#e5ecf6';g.beginPath();g.arc(Q[0],Q[1],3.5,0,7);g.fill();g.textAlign='center';g.fillText(CLT('quiasma','chiasm'),Q[0],Q[1]+15);
  arrow(W*.25,28,Q[0],Q[1],'#fbbf24',false,false);arrow(Q[0],Q[1],px(OR[0])+3,pz(OR[1])-8,'#fbbf24');
  arrow(W*.75,28,Q[0],Q[1],'#38bdf8',false,false);arrow(Q[0],Q[1],px(OL[0])-3,pz(OL[1])-8,'#38bdf8');
  /* del córtex visual derecho al lenguaje del hemisferio izquierdo, por el cuerpo calloso (se corta si hay lesión) */
  arrow(px(OR[0])+3,pz(OR[1])-14,px(0)-(les?8:0),pz(ZC)+(les?8:0),'#fbbf24',les);if(!les)arrow(px(0),pz(ZC),px(LG[0])-7,pz(LG[1])+6,'#fbbf24');
  arrow(px(OL[0])-2,pz(OL[1])-14,px(LG[0])-3,pz(LG[1])+10,'#38bdf8');
  /* el córtex visual derecho sí llega a la mano izquierda (córtex motor derecho): puede señalar el objeto */
  arrow(px(OR[0])+9,pz(OR[1])-12,px(MR[0])-1,pz(MR[1])-8,'#22c55e');
  g.fillStyle='#9fb0c8';g.font='10.5px system-ui,sans-serif';g.textAlign='center';g.fillText(CLT('Esquema axial desde arriba · Anterior ↑','Axial scheme from above · Anterior ↑'),W/2,H-4);
  g.textAlign='left';g.fillText(CLT('I (izquierda)','L (left)'),4,H-18);g.textAlign='right';g.fillText(CLT('D (derecha)','R (right)'),W-4,H-18);g.textAlign='center';legL.forEach((l,i)=>g.fillText(l,W/2,H-32-14*(legL.length-1-i)));g.textAlign='left';}
/* ───── texto clínico (PRO p. 496 A y p. 335 D; lo demás sin confirmar) ───── */
function calDefHtml(){if(CAL.mode!=='clinica'||!CAL.les)return '';const L=calLes();const rows=[];
  if(CAL.les==='total'||CAL.les==='comi'){
    rows.push({lado:CLT('campo visual izquierdo / mano izquierda','left visual field / left hand'),es:'Una palabra proyectada en el campo visual izquierdo la percibe el córtex visual derecho; como el lenguaje está en el hemisferio izquierdo en el 97 % de las personas, el paciente no puede decirla (PRO p. 496 A), pero sí escoger el objeto correspondiente entre otros, según la figura A de PRO p. 496 A.',en:'A word projected in the left visual field is perceived by the right visual cortex; because language is in the left hemisphere in 97 % of people, the patient cannot say it (PRO p. 496 A) but can pick the matching object among others, as in figure A of PRO p. 496 A.'});
    rows.push({lado:CLT('campo visual derecho','right visual field'),es:'Sin déficit: la palabra proyectada en el campo visual derecho llega al hemisferio izquierdo, donde está el lenguaje, y se puede decir [consecuencia de PRO p. 496 A; sin cita directa].',en:'No deficit: a word projected in the right visual field reaches the left hemisphere, where language lives, and can be said [consequence of PRO p. 496 A; no direct citation].'});
    rows.push({lado:CLT('conjunto','overall'),es:'A nivel de clínica general no se ven aspectos especialmente remarcables; la exploración neuropsicológica demuestra los defectos (PRO p. 496 A). La comunicación en la profundidad del diencéfalo, con el tracto óptico, no queda interrumpida (PRO p. 496 A).',en:'In general clinical terms nothing especially remarkable is seen; differentiated neuropsychological testing shows the deficits (PRO p. 496 A). Communication deep in the diencephalon, with the optic tract, is not interrupted (PRO p. 496 A).'});
    rows.push({lado:CLT('otros signos','other signs'),es:'No poder decir la palabra presentada en el campo visual izquierdo (PRO p. 496 A); el nombre «alexia del hemicampo izquierdo» [sin confirmar]. Anomia táctil de la mano izquierda, apraxia izquierda a la orden verbal y «mano ajena» [sin confirmar en los libros consultados].',en:'Being unable to say the word shown in the left visual field (PRO p. 496 A); the name "alexia of the left hemifield" [unconfirmed]. Tactile anomia of the left hand, left apraxia to verbal command and "alien hand" [unconfirmed in the reference books consulted].'});
    rows.push({lado:CLT('causas','causes'),es:'Infarto de la arteria cerebral anterior y enfermedad de Marchiafava-Bignami [sin confirmar]. En el libro la sección es quirúrgica, en pacientes epilépticos (PRO p. 496 A).',en:'Anterior cerebral artery infarction and Marchiafava-Bignami disease [unconfirmed]. In the book the section is surgical, in epileptic patients (PRO p. 496 A).'});}
  else if(CAL.les==='fornix'){rows.push({lado:CLT('memoria','memory'),es:'Lesión de la comisura del fórnix (comisura hipocámpica): amnesia anterógrada [sin confirmar]. PRO p. 332: el hipocampo es el organizador de la memoria; PRO p. 492: el sistema límbico es decisivo para el aprendizaje y la memoria.',en:'Lesion of the fornical commissure (hippocampal commissure): anterograde amnesia [unconfirmed]. PRO p. 332: the hippocampus is the organiser of memory; PRO p. 492: the limbic system is decisive for learning and memory.'});}
  const sec=CAL.les!=='fornix'?CLT('Se cortan en el plano medio ','Cut at the midline ')+(CAL.les==='comi'?CLT('el cuerpo calloso y la comisura anterior','the corpus callosum and the anterior commissure'):CLT('todas las fibras del cuerpo calloso','all the fibres of the corpus callosum')):CLT('Se corta la comisura del fórnix','The fornical commissure is cut');
  return `<div class="vdef"><p><b>${esc(CLT(L[1],L[2]))}</b> <em>(${esc(L[3])})</em></p><p><b>${CLT('Lado de la lesión','Side of the lesion')}</b>: ${CLT('plano medio (afecta a los dos hemisferios)','midline (affects both hemispheres)')}. ${esc(sec)}.</p><p><b>${CLT('Lado del déficit','Side of the deficit')}</b>:</p><ul>${rows.map(r=>`<li><b>${esc(r.lado)}</b>: ${esc(CLT(r.es,r.en))}</li>`).join('')}</ul></div>`;}
function calInfoHtml(){const id=CAL.sel;
  if(id){const c=entry(id);if(c){const p=CAL.d&&CAL.d.piezas.find(q=>q.id===id),r=infoFor(c),d=r&&r.d||{};return `<div class="ecard"><p><b>${esc(p?CLT(...CAL_N[id]):c.es)}</b> <span class="mm">(${esc(c.en)})</span></p>${d.descripcion?`<p>${esc(d.descripcion)}</p>`:''}${d.funcion?`<p class="mm"><b>${CLT('Función','Function')}</b>: ${esc(d.funcion)}</p>`:''}${d.clinica?`<p class="mm"><b>${CLT('Clínica','Clinical')}</b>: ${esc(d.clinica)}</p>`:''}<button type="button" data-ficha="${id}">${CLT('Ficha del atlas','Atlas entry')}</button></div>`;}}
  const m=CAL.mode;
  if(m==='calloso')return `<p>${CLT('Toca una parte del cuerpo calloso (en el 3D o en el esquema) para ver su ficha. Cada fibra une regiones corticales iguales de los dos hemisferios (PRO p. 334 A): el pico, la rodilla (fórceps menor, frontal), el tronco (radiación del cuerpo calloso) y el esplenio (fórceps mayor, parietal y occipital) (PRO pp. 335 D, 540). En el corte sagital las fibras cruzan el plano medio dentro del cuerpo calloso; en el coronal se abren en abanico hacia la corteza.','Tap a part of the corpus callosum (in the 3D or in the scheme) to see its entry. Each fibre joins equivalent cortical regions of the two hemispheres (PRO p. 334 A): the rostrum, the genu (forceps minor, frontal), the body (callosal radiation) and the splenium (forceps major, parietal and occipital) (PRO pp. 335 D, 540). In the sagittal section the fibres cross the midline inside the corpus callosum; in the coronal section they fan out towards the cortex.')}</p><p class="mm">${CLT('El haz es esquemático (modelado con Blender, no es tractografía): el número y el trazado exacto de las fibras son didácticos. Los lóbulos temporales se comunican sobre todo por la comisura anterior (PRO p. 540); algunas fibras del cuerpo calloso llegan al lóbulo temporal por el tapetum (Latarjet, latarjet1\\p0190). El trayecto dibujado del tapetum [sin confirmar] está oculto por defecto.','The bundle is schematic (modelled with Blender, not tractography): the number and exact course of the fibres are didactic. The temporal lobes communicate mainly through the anterior commissure (PRO p. 540); some fibres of the corpus callosum reach the temporal lobe through the tapetum (Latarjet, latarjet1\\p0190). The drawn course of the tapetum [unconfirmed] is hidden by default.')}</p>`;
  if(m==='comisuras')return `<p>${CLT('Otras comisuras del telencéfalo y el diencéfalo (PRO p. 540): la comisura anterior (parte anterior: núcleos olfatorios; parte posterior: giros temporales medio e inferior), la comisura del fórnix o hipocámpica (une los dos hipocampos por la fimbria) y la comisura posterior o epitalámica (une el epitálamo de los dos lados). Una comisura conduce siempre en los dos sentidos (PRO p. 505).','Other commissures of the telencephalon and diencephalon (PRO p. 540): the anterior commissure (anterior part: olfactory nuclei; posterior part: middle and inferior temporal gyri), the fornical or hippocampal commissure (it joins the two hippocampi through the fimbria) and the posterior or epithalamic commissure (it joins the epithalamus of both sides). A commissure always conducts in both directions (PRO p. 505).')}</p><p class="mm">${CLT('Toca una comisura para ver su ficha. La comisura posterior es muy pequeña (14 mm): las fibras ocupan solo su malla. Nota: la comisura anterior se sitúa a la altura del globo pálido (PRO p. 422; figura de PRO p. 441). Que en el modelo atraviese la región del núcleo lentiforme es una observación del atlas [sin confirmar].','Tap a commissure to see its entry. The posterior commissure is very small (14 mm): the fibres occupy only its mesh. Note: the anterior commissure lies at the level of the globus pallidus (PRO p. 422; figure in PRO p. 441). That in the model it passes through the region of the lentiform nucleus is an observation of the atlas [not confirmed].')}</p>`;
  return `<p>${CLT('Elige una lesión en el plano medio: las fibras que corta se ven en gris desde el corte hacia el hemisferio izquierdo, con una banda blanca en el plano de sección. El flujo (amarillo) va del hemisferio derecho al izquierdo a velocidad didáctica, no fisiológica, y se detiene en el corte. «Proyección» añade, como referencia, el haz corticoespinal: no cambia con la sección.','Choose a midline lesion: the fibres it cuts turn grey from the section towards the left hemisphere, with a white band at the section plane. The flow (yellow) runs from the right to the left hemisphere at a didactic, not physiological, speed and stops at the cut. "Projection" adds the corticospinal bundle as a reference: it does not change with the section.')}</p>`;}
/* ───── panel ───── */
function calPanelAct(){const el=document.getElementById('calPanel');if(!el)return;const m=CAL.mode;
  el.querySelectorAll('[data-mo]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.mo===m)));el.querySelectorAll('[data-r]').forEach(b=>b.hidden=b.dataset.r.split(' ').indexOf(m)<0);
  el.querySelectorAll('[data-vw]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.vw===CAL.vw)));
  el.querySelectorAll('[data-on1]').forEach(b=>b.setAttribute('aria-pressed',String(!!CAL.on1[b.dataset.on1])));
  const pl=el.querySelector('#calPl');if(pl){pl.setAttribute('aria-pressed',String(!!CAL.pulso));pl.textContent=CAL.pulso?CLT('Pausa','Pause'):CLT('Flujo','Flow');}
  const rg=el.querySelector('#calCut');if(rg){rg.hidden=!CAL.cut;const ct0=el.querySelector('#calCutT');if(ct0)ct0.hidden=!CAL.cut;if(document.activeElement!==rg){rg.min=CAL.cut==='sag'?-30:-60;rg.max=CAL.cut==='sag'?30:60;rg.value=CAL.cutv;}const t=el.querySelector('#calCutT');if(t)t.textContent=(CAL.cut==='sag'?CLT('Plano sagital: ','Sagittal plane: '):CLT('Plano coronal: ','Coronal plane: '))+Math.round(CAL.cutv)+' mm';}
  const ls=el.querySelector('#calLes');if(ls)ls.value=CAL.les||'';
  const cv=el.querySelector('#calCv');if(cv)cv.hidden=false;const cd=el.querySelector('#calCd');if(cd)cd.hidden=m!=='clinica'||CAL.les==='fornix';
  if(isPhone()&&cv&&cd&&m==='clinica'&&(cd.compareDocumentPosition(cv)&Node.DOCUMENT_POSITION_FOLLOWING)===0&&cv.parentNode===cd.parentNode&&false)cv.parentNode.insertBefore(cd,cv);
  el.classList.toggle('wmin',!!CAL.min);const mb=el.querySelector('.wmn');if(mb){mb.setAttribute('aria-pressed',String(!!CAL.min));mb.textContent=CAL.min?'▸':'▾';}
  if(isPhone())setTimeout(()=>{try{viewOffset();}catch(e){}},0);}
function calRefresh(){if(!CAL.on||!CAL.p)return;const el=document.getElementById('calPanel');if(!el)return;calTint(CAL.tau);calLabels();calPanelAct();calDraw();calDrawDes();
  const d=el.querySelector('#calDef');if(d){d.innerHTML=calDefHtml();d.hidden=!d.innerHTML;}
  const f=el.querySelector('#calInfo');if(f){f.innerHTML=calInfoHtml();const b=f.querySelector('[data-ficha]');if(b)b.onclick=()=>{CAL.pass=1;try{select(byId[b.dataset.ficha]);}finally{CAL.pass=0;}};}DRAW.force=true;}
function calMode(m){if(!CAL.on||!CAL.p)return;CAL.mode=m;CAL.sel=null;if(m!=='clinica')CAL.les='';
  if(m==='clinica'&&!CAL.les)CAL.les='total';if(m==='clinica'&&CAL.vw==='sag'&&!CAL.keepVw){CAL.vw='sup';CAL.cut='';}
  if(m==='calloso'||m==='clinica'){if(CAL.vw==='fro'&&false)CAL.vw='sag';}
  calScene();calCam();calPulse();calRefresh();try{viewOffset();}catch(e){}}
function calPick(m,point){if(!CAL.on||CAL.pass||!m||!m.userData.c)return false;const id=m.userData.c.id;
  if(CAL.d&&(CAL.d.piezas.some(p=>p.id===id)||CAL_CC.includes(id)||CAL_PRO.includes(id))){CAL.sel=id;calRefresh();return true;}return true;}
function calUI(){let el=document.getElementById('calPanel');if(el)el.remove();el=document.createElement('div');el.id='calPanel';
  const sw=(c,a,b,k,m)=>`<button type="button" class="eg" data-on1="${k}"${m?` data-r="${m}"`:''}><span class="ecol"><i style="background:#${c}"></i>${esc(CLT(a,b))}</span></button>`;
  el.innerHTML=`<div class="mh"><b>${CLT('Cuerpo calloso y comisuras','Corpus callosum and commissures')}</b><span><button type="button" class="wmn" aria-label="${CLT('Plegar o desplegar el panel','Fold or unfold the panel')}" aria-pressed="false">▾</button><button type="button" class="mx" aria-label="${CLT('Cerrar','Close')}">×</button></span></div>
  <div class="mrow wr1"><span class="mq">${[['calloso','Cuerpo calloso','Corpus callosum'],['comisuras','Comisuras','Commissures'],['clinica','Clínica','Clinical']].map(q=>`<button type="button" data-mo="${q[0]}">${CLT(q[1],q[2])}</button>`).join('')}</span></div>
  <div class="mrow"><span class="mq">${[['sag','Sagital medio','Midsagittal'],['fro','Coronal','Coronal'],['sup','Desde arriba','From above'],['obl','3D','3D']].map(q=>`<button type="button" data-vw="${q[0]}">${CLT(q[1],q[2])}</button>`).join('')}</span></div>
  <div class="mrow"><span id="calCutT" class="mm"></span><input type="range" id="calCut" min="-30" max="30" step="1" value="0" aria-label="${CLT('Posición del plano de corte (mm)','Cut plane position (mm)')}"></div>
  <div class="mrow" data-r="calloso">${CAL_G.calloso.map(i=>sw(CAL_C[i],...CAL_N[i],i)).join('')}</div>
  <div class="mrow" data-r="comisuras clinica">${CAL_G.comisuras.map(i=>sw(CAL_C[i],...CAL_N[i],i)).join('')}</div>
  <p class="mm mnote" data-r="comisuras" id="calNote">${CLT('Nota: la comisura anterior se sitúa a la altura del globo pálido (PRO p. 422; figura de PRO p. 441). Que en el modelo atraviese la región del núcleo lentiforme es una observación del atlas [sin confirmar].','Note: the anterior commissure lies at the level of the globus pallidus (PRO p. 422; figure in PRO p. 441). That in the model it passes through the region of the lentiform nucleus is an observation of the atlas [not confirmed].')}</p>
  <div class="mrow"><span class="mq">${sw('94a3b8','Cuerpo calloso del atlas','Atlas corpus callosum','cc')}${sw('94a3b8','Corteza','Cortex','cor')}${sw('e2e8f0','Sustancia blanca','White matter','wm')}${sw(CAL_FX,'Fórnix','Fornix','fx')}${sw('fbbf24','Proyección','Projection','proy')}</span><button type="button" id="calPl" aria-pressed="true">${CLT('Pausa','Pause')}</button></div>
  <div class="mrow" data-r="clinica"><label>${CLT('Lesión','Lesion')}: <select id="calLes">${CAL_LES.filter(l=>l[0]).map(l=>`<option value="${l[0]}">${esc(CLT(l[1],l[2]))}</option>`).join('')}</select></label></div>
  <canvas id="calCv" width="520" height="320"></canvas>
  <canvas id="calCd" width="520" height="400" hidden></canvas>
  <div id="calDef" hidden></div>
  <div id="calInfo"></div>
  <details class="wleg" ${isPhone()?'':'open'}><summary>${CLT('Leyenda','Legend')}</summary><div class="wlgs">${CAL_G.calloso.concat(CAL_G.comisuras).map(i=>`<span class="wlg"><i style="background:#${CAL_C[i]}"></i>${esc(CLT(...CAL_N[i]))}</span>`).join('')}<span class="wlg"><i style="background:#6b7280"></i>${CLT('Gris: sin señal tras el corte','Grey: no signal after the cut')}</span><span class="wlg"><i style="background:${CAL_BS}"></i>${CLT('Plano de sección','Section plane')}</span><span class="wlg"><i style="background:#fff8aa"></i>${CLT('Flujo (didáctico)','Flow (didactic)')}</span></div></details>
  <details class="wvar"><summary>${CLT('Origen de las piezas y avisos','Origin of the pieces and notes')}</summary><p class="mm">${CLT('Las piezas (cuerpo calloso, comisuras, fórnix, sustancia blanca y corteza) son las del atlas (Z-Anatomy, CC BY-SA 4.0). Las fibras son un modelo propio hecho con Blender (tools/calloso/construir.py): cada tubo (0,45 mm de radio) cruza el plano medio por dentro de la sección sagital del cuerpo calloso del atlas y llega a la corteza por dentro de la sustancia blanca (comprobado: ningún vértice a más de 1 mm). No es tractografía: el número de fibras (más de 600) y su trazado son didácticos. Los territorios corticales siguen PRO pp. 335 D y 540; el tapetum sigue a Latarjet (techo de la prolongación temporal y pared lateral de la occipital del ventrículo lateral; su trayecto dibujado es [sin confirmar]) y la desconexión callosa se cita en PRO p. 496 A, salvo lo marcado. Las fibras de la comisura posterior ocupan solo su malla. Solo el cuerpo del hombre.','The pieces (corpus callosum, commissures, fornix, white matter and cortex) are those of the atlas (Z-Anatomy, CC BY-SA 4.0). The fibres are an own model made with Blender (tools/calloso/construir.py): each tube (0.45 mm radius) crosses the midline inside the sagittal section of the atlas corpus callosum and reaches the cortex inside the white matter (checked: no vertex farther than 1 mm). It is not tractography: the number of fibres (over 600) and their course are didactic. The cortical territories follow PRO pp. 335 D and 540; the tapetum follows Latarjet (roof of the temporal extension and lateral wall of the occipital extension of the lateral ventricle; its drawn course is [unconfirmed]) and callosal disconnection is cited in PRO p. 496 A, except what is marked. The posterior commissure fibres occupy only its mesh. Male body only.')}</p></details>
  <p class="mm wdis">${CLT('Contenido educativo, pendiente de revisión profesional. «[sin confirmar]» = sin cita en los libros consultados.','Educational content, pending professional review. "[unconfirmed]" = no citation in the reference books consulted.')}</p>`;
  stage.appendChild(el);el.scrollTop=0;CAL.cv=nitido(el.querySelector('#calCv'));CAL.cd=nitido(el.querySelector('#calCd'));
  el.querySelector('.mx').onclick=calClose;el.querySelector('.wmn').onclick=()=>{CAL.min=!CAL.min;calPanelAct();setTimeout(()=>{try{viewOffset();}catch(e){}},0);};
  el.querySelectorAll('[data-mo]').forEach(x=>x.onclick=()=>calMode(x.dataset.mo));
  el.querySelectorAll('[data-vw]').forEach(x=>x.onclick=()=>calView(x.dataset.vw));
  el.querySelectorAll('[data-on1]').forEach(x=>x.onclick=()=>{const k=x.dataset.on1;CAL.on1[k]=CAL.on1[k]?0:1;if(k==='proy'&&CAL.on1.proy){calProyLoad().then(()=>{if(CAL.on){calScene();calRefresh();}});return;}calScene();calRefresh();});
  el.querySelector('#calCut').oninput=e=>{calCutMove(+e.target.value);calPanelAct();};
  el.querySelector('#calLes').onchange=e=>{CAL.les=e.target.value;calScene();calRefresh();};
  el.querySelector('#calPl').onclick=()=>{CAL.pulso=CAL.pulso?0:1;calPulse();calPanelAct();};
  CAL.cv.addEventListener('click',calClick);
  calPanelAct();}
/* tocar el esquema 2D: el punto de una fibra o de una pieza más cercano */
function calClick(ev){if(!CAL.v2||!CAL.d)return;const r=CAL.cv.getBoundingClientRect(),X=(ev.clientX-r.left)/r.width*CAL.cv.width,Y=(ev.clientY-r.top)/r.height*CAL.cv.height,v=CAL.v2;let best=null,bd=12;
  for(const p of CAL.d.piezas){if(!calPieceIds().includes(p.id))continue;for(const F of p.fibras)for(const q of F){const a=v.ax==='x'?q[2]:q[0];if(v.ax==='x'&&Math.abs(q[0]-v.val*1000)>3)continue;if(v.ax==='z'&&Math.abs(q[2]-v.val*1000)>3)continue;const d=Math.hypot(v.X(a)-X,v.Y(q[1])-Y);if(d<bd){bd=d;best=p.id;}}}
  if(best){CAL.sel=best;calRefresh();}}
function calLinkTxt(){const b=document.querySelector('.callink');if(b)b.innerHTML=`🧠 ${esc(CLT('Cuerpo calloso y comisuras','Corpus callosum and commissures'))}<span>${esc(CLT('fibras, cortes y desconexión →','fibres, sections and disconnection →'))}</span>`;}
/* ◆ fin del cuerpo calloso */
