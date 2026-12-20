/* ◆ vías nerviosas por niveles (B11.3) */
/* ───── Vías nerviosas con cortes por niveles (data/vias.glb + data/vias.json; tools/vias). Piezas nuevas v1–v18 en «nervioso_central»: un haz (tubo barrido en Blender sobre los
   puntos medidos en las mallas del atlas) por vía y lado de origen, y la cápsula interna como lámina. El tramo medular de cada vía son los tractos m5–m36 de la médula por niveles (70b).
   El corte es el de siempre (sectLocal → clipArr + tapa); la ventana 2D se calcula de las mismas mallas. Cada vértice de un haz lleva en UV0 (parámetro en el sentido de la conducción, rama):
   con él se apaga «lo que queda más allá de la lesión» y se anima el pulso (velocidad didáctica, no fisiológica). Citas: PRO = Prometheus (página impresa). Todo el contenido clínico:
   pendiente de revisión profesional; «[sin confirmar]» = sin cita en los libros del usuario. ───── */
var VIA={on:false,p:null,d:null,geo:null,ids:[],g:'cs',lv:'cap',les:null,r:4,lado:'D',sw:0,saved:null,lab:[],cv:null,M:null,pulso:1,t0:0,ctx:null,preset:'',anim:0};
const VIA_GC=[107,114,128];
/* grupos: claves de vías de vias.json, color del grupo, sentido de la conducción y altura (mm) del nivel «corteza» */
const VIA_G={
 cs:{n:['Corticoespinal (piramidal)','Corticospinal (pyramidal)'],k:['cs'],cor:1676,dir:'desc'},
 dcml:{n:['Columna dorsal – lemnisco medial','Dorsal column – medial lemniscus'],k:['dcml'],cor:1670,dir:'asc'},
 stt:{n:['Espinotalámica','Spinothalamic'],k:['stt'],cor:1670,dir:'asc'},
 vis:{n:['Visual','Visual'],k:['vis'],cor:1621,dir:'asc'},
 aud:{n:['Auditiva','Auditory'],k:['aud'],cor:1633,dir:'asc'},
 cer:{n:['Cerebelosas (espino- y corticopontocerebelosas)','Cerebellar (spino- and corticopontocerebellar)'],k:['cer-eca','cer-ecp','cer-cpc'],cor:1596,dir:'asc'}};
/* niveles: [clave, [es,en], corto es, corto en, y (mm) | null = según la vía | segmento medular] */
const VIA_LV=[['cor',['Corteza','Cortex'],'Corteza','Cortex',null],['cr',['Corona radiada','Corona radiata'],'Corona','Corona',1655],['cap',['Cápsula interna','Internal capsule'],'Cápsula','Capsule',1630],
 ['gen',['Tálamo y cuerpos geniculados','Thalamus and geniculate bodies'],'Tálamo','Thalamus',1612],['mes',['Mesencéfalo','Midbrain'],'Mesenc.','Midbrain',1606],['pue',['Puente (medio)','Pons (middle)'],'Puente','Pons',1588],['puC',['Puente caudal (cuerpo trapezoide)','Caudal pons (trapezoid body)'],'Pte. caudal','Caudal pons',1582],
 ['bul',['Bulbo (oliva)','Medulla (olive)'],'Bulbo','Medulla',1569],['lem',['Bulbo bajo (decusación del lemnisco medial)','Lower medulla (decussation of the medial lemniscus)'],'Lemnisco','Lemniscus',1559.5],
 ['pir',['Unión bulbomedular (decusación piramidal)','Cervicomedullary junction (pyramidal decussation)'],'Pirámides','Pyramids',1548],
 ['C6',['Médula cervical C6','Cervical cord C6'],'C6','C6','C6'],['T6',['Médula torácica T6','Thoracic cord T6'],'T6','T6','T6'],['T10',['Médula torácica T10','Thoracic cord T10'],'T10','T10','T10'],['L3',['Médula lumbar L3','Lumbar cord L3'],'L3','L3','L3']];
/* vista 2D de cada nivel: [centro x, centro z, píxeles por mm] */
const VIA_VW={cor:[0,-10,3.3],cr:[0,-10,3.3],cap:[0,-6,3.6],gen:[0,-8,6.6],mes:[0,-8,10],pue:[0,-11,10.5],puC:[0,-13,10.5],bul:[0,-18,17],lem:[0,-26,19],pir:[0,-27,21]};
const VIA_COL_CTX={'White matter':'#2b3345'};
/* de qué piezas del atlas está hecho el contexto 2D/3D (fantasma) */
const VIA_CTX_RE=/^(Thalamus|Lentiform nucleus|Putamen|Globus pallidus|Caudate nucleus|Base of peduncle|Pons|Midbrain|Medulla oblongata|Pyramid of medulla|Olive|Lateral geniculate|Medial geniculate|Superior colliculus|Inferior colliculus|Red nucleus|Superior cerebellar peduncle|Optic chiasm|Optic tract|Aqueduct|Third ventricle|Fourth ventricle|Lateral ventricle|Corpus callosum|White matter of telencephalon|Precentral gyrus|Postcentral gyrus|Paracentral gyrus and sulcus|Transverse temporal gyri|Calcarine sulcus|Cuneus|Lingual gyrus|Anterior cochlear nucleus|Posterior cochlear nucleus|Vestibular nuclei|Culmen|Declive|Lingula|Central lobule|Wing of central lobule|Anterior quadrangular|Posterior quadrangular|Superior semilunar|Inferior semilunar|Gracile lobule|Biventral|Tonsil|Flocculus|Nodule|Uvula|Pyramis of vermis|Folium|Tuber)/;
const VIA_NOCTX=/^n\d{4}$/;
/* piezas de contexto que se ven (semitransparentes) en 3D para poder ver y cortar el tronco y los núcleos; el resto del encéfalo queda en fantasma: [expresión, color, 't' semitransparente | 'c' plano] */
const VIA_OP=[[/^Thalamus/,'#4b587b','t'],[/^(Lentiform nucleus|Putamen|Globus pallidus)/,'#3a5185','t'],[/^Caudate nucleus/,'#356a60','t'],[/^Base of peduncle/,'#7b6638','t'],[/^Pyramid of medulla/,'#8a6f3b','t'],[/^Olive/,'#6a5342','t'],[/^(Pons|Midbrain|Medulla oblongata)$/,'#454d63','t'],[/^(Lateral geniculate|Medial geniculate|Superior colliculus|Inferior colliculus|Red nucleus|Anterior cochlear|Posterior cochlear|Vestibular)/,'#5a4c78','c'],[/^Superior cerebellar peduncle/,'#2f6385','c'],[/^(Optic chiasm|Optic tract)/,'#2f7089','c']];
function viaNom(c){return LANG==='es'?c.es:c.en;}
function viaTxt(es,en){return LANG==='es'?es:en;}
/* ───── carga ───── */
function viaData(){if(VIA.p)return VIA.p;
  VIA.p=Promise.all([fetch('data/vias.json').then(r=>{if(!r.ok)throw 0;return r.json();}),fetch('data/vias.glb').then(r=>{if(!r.ok)throw 0;return r.arrayBuffer();}).then(b=>new Promise((res,rej)=>loader.parse(b,'',res,rej))),medData()])
   .then(([d,g])=>{VIA.d=d;const G={};g.scene.traverse(o=>{if(!o.isMesh||!o.geometry.index)return;const id=CAT[o.name]?o.name:(o.parent&&CAT[o.parent.name]?o.parent.name:null);if(!id)return;const geo=o.geometry;
      const uv=geo.attributes.uv;geo.userData.uv=uv?uv.array:null;geo.deleteAttribute('uv');setVattr(geo,null);geo.computeVertexNormals();geo.computeBoundingSphere();geo.userData.hr=true;G[id]=geo;});VIA.geo=G;VIA.ids=Object.keys(G);
      for(const p of d.piezas){const b=p.ramas.map(r=>{const P=r.puntos,L=[0];for(let i=1;i<P.length;i++)L.push(L[i-1]+Math.hypot(P[i][0]-P[i-1][0],P[i][1]-P[i-1][1],P[i][2]-P[i-1][2]));r.cum=L;r.tot=L[L.length-1];return r;});p.R=b;}
     }).catch(e=>{console.warn('VIA',e);VIA.p=null;});return VIA.p;}
function viaBuild(){const s=SYS.nervioso_central;if(!VIA.geo||!s||s.state!=='loaded'||!s.group)return false;let ch=false;
  for(const id of VIA.ids){if(byId[id])continue;const c=entry(id);if(!c)continue;const m=new THREE.Mesh(VIA.geo[id],matFor('nervioso_central',c.ins,''));m.userData={c,sys:'nervioso_central',state:'',nuevo:true,medp:true,via:true};s.group.add(m);byId[id]=m;meshes.push(m);ch=true;}
  if(ch){s.count=s.group.children.length;try{renderSysList();}catch(e){}}return true;}
/* ───── abrir y cerrar ───── */
function viaOpen(){if(VIA.on){viaFront();return;}
  try{if(typeof PCR!=='undefined'&&PCR.on)pcrClose();}catch(e){}try{if(typeof WIL!=='undefined'&&WIL.on)wilClose();}catch(e){}try{if(typeof MED!=='undefined'&&MED.on)medClose();}catch(e){}try{if(typeof amStop==='function')amStop();}catch(e){}
  VIA.on=true;document.body.classList.add('viaon');if(isPhone()){VIA.sheet0=sheetState;setSheet('mini');}
  VIA.saved={sys:Object.fromEntries(Object.keys(SYS).map(k=>[k,{on:SYS[k].on,op:SYS[k].op}])),iso:[isoSet,isoOnly],hid:new Set(hiddenIds),sel:selected&&selected.m};
  const p=viaData();SYS.nervioso_central.on=true;SYS.oseo.on=true;
  Promise.all([p,Promise.resolve(loadSys('nervioso_central')),Promise.resolve(loadSys('oseo'))]).then(()=>{if(!VIA.on)return;if(!VIA.d){toast(viaTxt('No se pudieron cargar las vías nerviosas','Could not load the nerve pathways'));viaClose();return;}
    VIA.mPre=!!byId.m1;medBuild();viaBuild();viaScene();viaUI();viaLevel(VIA.lv,true);try{viewOffset();}catch(e){}});}
function viaFront(){const el=document.getElementById('viaPanel');if(el)el.hidden=false;}
function viaClose(){if(!VIA.on)return;VIA.on=false;viaStop();const s=VIA.saved;VIA.saved=null;
  try{sectLocalOff();}catch(e){}removeLabels('via');VIA.lab=[];VIA.cutL=null;
  if(s){for(const k in s.sys)if(SYS[k]){SYS[k].on=s.sys[k].on;SYS[k].op=s.sys[k].op;}isoSet=s.iso[0];isoOnly=s.iso[1];hiddenIds.clear();s.hid.forEach(x=>hiddenIds.add(x));}
  for(const m of meshes){const u=m.userData;if(u.viaX){u.viaX=0;u.ex='';if(u.viaM0!==undefined){u.medp=u.viaM0;u.viaM0=undefined;}refreshState(m);}if(u.via||(u.c&&/^m\d+$/.test(u.c.id)&&u.medp)){viaTint(m,null);u.ex='';u.medG=false;refreshState(m);}}
  /* los haces y, si los creó esta escena, los tractos medulares m… se quitan del atlas al cerrar (no son parte de la vista normal) */
  {const s0=SYS.nervioso_central,ids=[...VIA.ids,...(VIA.mPre?[]:(MED&&MED.ids?MED.ids:[]))];for(const id of ids){const m=byId[id];if(!m)continue;if(s0&&s0.group)s0.group.remove(m);const i=meshes.indexOf(m);if(i>=0)meshes.splice(i,1);delete byId[id];}if(s0&&s0.group)s0.count=s0.group.children.length;}
  document.body.classList.remove('viaon');if(VIA.sheet0){setSheet(VIA.sheet0);VIA.sheet0=null;}
  const el=document.getElementById('viaPanel');if(el)el.remove();VIA.cv=null;VIA.les=null;VIA.M=null;applySystems();try{renderSysList();}catch(e){}try{setView('reset');}catch(e){}DRAW.force=true;}
function viaOff(r){if(!VIA||!VIA.on||!isPhone())return 0;const el=document.getElementById('viaPanel');if(!el)return 0;const q=el.getBoundingClientRect();return Math.max(0,(r.bottom-q.top)/2);}
/* ───── qué piezas hay en cada grupo ───── */
function viaPiezas(g){const ks=VIA_G[g].k;return VIA.d.piezas.filter(p=>ks.includes(p.via));}
const VIA_CAPS=()=>['cs','dcml','stt','cer'].includes(VIA.g)?VIA.d.piezas.filter(p=>p.via==='capsula'):[];
/* tractos medulares que continúan un grupo: [{id,clave,lado:'D'|'I',key,orig}] (lado = lado de la médula) */
function viaEspinal(g){const out=[];for(const k of VIA_G[g].k){const e=VIA.d.espinal[k];if(!e||!e.claves.length)continue;for(const orig of ['D','I'])for(const cl of e.claves){const [cv,ld]=cl.split(':');const lado=orig==='D'?ld:(ld==='i'?'d':'i');
    const p=MED.d.piezas.find(q=>q.clave===cv&&(q.lado||'')[0]===lado);if(p)out.push({id:p.id,clave:cv,lado:lado==='d'?'D':'I',key:k,orig,orden:e.orden});}}return out;}
function viaCtxIds(){if(VIA.ctx)return VIA.ctx;const ids=[];for(const m of meshes){const c=m.userData.c;if(!c||m.userData.sys!=='nervioso_central')continue;if(!VIA_NOCTX.test(c.id))continue;const n=+c.id.slice(1);if(n<2899||n>3420)continue;if(VIA_CTX_RE.test(c.en))ids.push(c.id);}VIA.ctx=ids;return ids;}
/* ───── escena ───── */
function viaScene(){select&&select(null);const ctx=viaCtxIds(),pz=viaPiezas(VIA.g),esp=viaEspinal(VIA.g),ids=new Set(ctx);
  for(const p of pz)ids.add(p.id);for(const p of VIA_CAPS())ids.add(p.id);for(const e of esp)ids.add(e.id);ids.add('m1');
  for(const k in SYS){SYS[k].on=(k==='nervioso_central');SYS[k].op=1;}SYS.oseo.on=false;
  isoOnly=true;isoSet=ids;hiddenIds.clear();
  for(const m of meshes){const c=m.userData.c;if(c&&/^n34(2\d|3\d|4[0-7])$/.test(c.id))hiddenIds.add(c.id);if(c&&/^f3(5\d|6\d|7[0-8])$/.test(c.id))hiddenIds.add(c.id);}
  /* contexto: tronco y núcleos semitransparentes u opacos (para poder cortarlos); el resto del encéfalo, en fantasma (estado «exf»); el corte pinta cada tapa con el color de la pieza (medp) */
  for(const id of ctx){const m=byId[id];if(!m)continue;const u=m.userData,o=VIA_OP.find(q=>q[0].test(u.c.en));u.viaX=1;const st=o?'p'+o[2]+o[1].slice(1):'exf';if(o){if(u.viaM0===undefined)u.viaM0=!!u.medp;u.medp=true;}if(u.ex!==st){u.ex=st;refreshState(m);}}
  viaPaint();applySystems();try{renderSysList();}catch(e){}viaLabels();}
function viaHex(p){return p.color;}
function viaPaint(){/* color de cada pieza del grupo: el de la vía; cápsula y m1 en gris azulado; el resto de tractos medulares, ocultos */
  const esp=new Set(viaEspinal(VIA.g).map(e=>e.id));
  for(const m of meshes){const u=m.userData,c=u.c;if(!c)continue;let st=null;
    if(u.via){const p=VIA.d.piezas.find(q=>q.id===c.id);if(p){const act=p.via==='capsula'||VIA_G[VIA.g].k.includes(p.via);st=act?(p.via==='capsula'?'pt':'mc')+viaHex(p).slice(1):null;}}
    else if(/^m\d+$/.test(c.id)&&u.medp){if(c.id==='m1')st='exf';else if(esp.has(c.id)){const e=viaEspinal(VIA.g).find(q=>q.id===c.id),p=VIA.d.piezas.find(q=>q.via===e.key&&q.lado===e.orig);st='mc'+(p?viaHex(p):'f59e0b').slice(1);}}
    if(st!==null&&u.ex!==st){u.ex=st;refreshState(m);}}}
/* ───── tinte por vértice: gris más allá de la lesión, pulso ───── */
function viaTint(m,fn){const t=m.geometry.attributes.vtint;if(!t)return;const a=t.array,n=a.length/4;if(!fn){if(m.userData.viaT){a.fill(0);t.needsUpdate=true;m.userData.viaT=false;}return;}
  const uv=m.geometry.userData.uv;let any=false;for(let i=0;i<n;i++){const r=fn(i,uv?uv[i*2]:0,uv?Math.round((.95-uv[i*2+1])*10):0);if(r){a[i*4]=r[0];a[i*4+1]=r[1];a[i*4+2]=r[2];a[i*4+3]=r[3];any=true;}else{a[i*4]=a[i*4+1]=a[i*4+2]=a[i*4+3]=0;}}
  t.needsUpdate=true;m.userData.viaT=any;}
/* ───── cortes: planos horizontales ───── */
function viaY(k){if(VIA.yo!=null)return VIA.yo;const l=VIA_LV.find(x=>x[0]===k);if(!l)return 1630;if(l[0]==='cor')return VIA_G[VIA.g].cor;if(typeof l[4]==='number')return l[4];const s=MED.d.seg.find(x=>x.n===l[4]);return s.yc*1000;}
function viaSpinal(k){const l=VIA_LV.find(x=>x[0]===k);return !!l&&typeof l[4]==='string';}
/* mallas cortadas por el plano y = Y (m): lazos por pieza (mismo algoritmo que la médula) */
function viaSlice(ids,Y){const out={};Y+=1e-6;for(const id of ids){const m=byId[id];if(!m)continue;const g=m.geometry,P=g.attributes.position.array,I=g.index.array;m.updateMatrixWorld(true);
    const W=m.userData.mw||(m.userData.mw=(()=>{const e=m.matrixWorld.elements,a=new Float32Array(P.length);for(let i=0;i<P.length;i+=3){const x=P[i],y=P[i+1],z=P[i+2];a[i]=e[0]*x+e[4]*y+e[8]*z+e[12];a[i+1]=e[1]*x+e[5]*y+e[9]*z+e[13];a[i+2]=e[2]*x+e[6]*y+e[10]*z+e[14];}return a;})());
    const segs=[];for(let t=0;t<I.length;t+=3){const a=I[t]*3,b=I[t+1]*3,c=I[t+2]*3,ya=W[a+1]-Y,yb=W[b+1]-Y,yc=W[c+1]-Y;if(ya>0===yb>0&&yb>0===yc>0)continue;const q=[];
      for(const [u,v,yu,yv] of [[a,b,ya,yb],[b,c,yb,yc],[c,a,yc,ya]])if(yu>0!==yv>0){const f=yu/(yu-yv);q.push([W[u]+(W[v]-W[u])*f,W[u+2]+(W[v+2]-W[u+2])*f]);}
      if(q.length===2){/* orientación: la normal exterior del triángulo a la derecha del sentido del segmento (regla de enrollamiento no nulo en el relleno) */
        const ux=W[b]-W[a],uy=W[b+1]-W[a+1],uz=W[b+2]-W[a+2],vx=W[c]-W[a],vy=W[c+1]-W[a+1],vz=W[c+2]-W[a+2],nx=uy*vz-uz*vy,nz=ux*vy-uy*vx,tx=-nz,tz=nx;if((q[1][0]-q[0][0])*tx+(q[1][1]-q[0][1])*tz<0)q.reverse();segs.push(q);}}
    if(!segs.length)continue;out['#'+id]=segs;const K=p=>Math.round(p[0]*2e5)+','+Math.round(p[1]*2e5),M=new Map();segs.forEach((s,i)=>{for(const e of s){const k=K(e);(M.get(k)||M.set(k,[]).get(k)).push(i);}});
    const used=new Uint8Array(segs.length),loops=[];for(let i=0;i<segs.length;i++){if(used[i])continue;used[i]=1;const L=[segs[i][0],segs[i][1]];let end=segs[i][1],g2=0;
      while(g2++<8000){const nx=(M.get(K(end))||[]).find(j=>!used[j]);if(nx==null)break;used[nx]=1;const s=segs[nx],o=K(s[0])===K(end)?s[1]:s[0];L.push(o);end=o;}
      if(L.length>=4)loops.push(L);}
    out[id]=loops;}
  return out;}
const viaArea=L=>{let s=0;for(let i=0;i<L.length;i++){const a=L[i],b=L[(i+1)%L.length];s+=a[0]*b[1]-b[0]*a[1];}return s/2;};
const viaCen=L=>{let x=0,z=0;for(const p of L){x+=p[0];z+=p[1];}return [x/L.length,z/L.length];};
function viaIn(L,x,z){let c=false;for(let i=0,j=L.length-1;i<L.length;j=i++)if((L[i][1]>z)!==(L[j][1]>z)&&x<(L[j][0]-L[i][0])*(z-L[i][1])/(L[j][1]-L[i][1])+L[i][0])c=!c;return c;}
/* puntos en que el recorrido de cada rama atraviesa el plano y (mm): [{p (pieza), b (rama), x, z, s (parámetro 0–1)}] */
function viaCruces(g,y){const out=[];for(const p of viaPiezas(g)){p.R.forEach((r,bi)=>{const P=r.puntos;for(let i=0;i<P.length-1;i++){const a=P[i],b=P[i+1];if((a[1]-y>0)!==(b[1]-y>0)){const f=(y-a[1])/(b[1]-a[1]);out.push({p,b:bi,x:a[0]+(b[0]-a[0])*f,z:a[2]+(b[2]-a[2])*f,s:(r.cum[i]+(r.cum[i+1]-r.cum[i])*f)/r.tot});}}});}return out;}
/* ───── nivel ───── */
function viaLevel(k,cam,yo){if(!VIA.on||!VIA.d)return;const l=VIA_LV.find(x=>x[0]===k);if(!l)return;VIA.lv=k;VIA.yo=yo==null?null:yo;const y=viaY(k),sp=viaSpinal(k)&&VIA.yo==null;VIA.y=y;
  VIA.over=false;{const b=document.getElementById('viaOv');if(b)b.setAttribute('aria-pressed','false');}try{sectLocal('tra',new V3(0,y/1000,0),0);}catch(e){}
  if(cam!==false){let c=[0,y/1000,-.01];if(sp){const e=medEje(y/1000);c=[e[0],y/1000,e[1]];}else{const v=VIA_VW[k]||[0,-8,4];c=[0,y/1000,v[1]/1000];}
    const rr=sp?(isPhone()?.1:.08):({cor:.42,cr:.42,cap:.42,gen:.17,mes:.16,pue:.14,puC:.14,bul:.1,lem:.1,pir:.1})[k]||.2,sh=matchMedia('(min-width:880px)').matches?.14*rr:0;orb.T.tgt.set(c[0]+sh,c[1],c[2]);orb.tgt.set(c[0]+sh,c[1],c[2]);orb.T.r=orb.r=rr;orb.T.th=orb.th=0;orb.T.ph=orb.ph=.45;}
  viaRefresh();viaMarcar();}
/* a partir del nivel y de la lesión: dibuja, calcula el déficit y tiñe */
function viaRefresh(){if(!VIA.on||!VIA.d)return;const k=VIA.lv,y=VIA.y,g=VIA.g,sp=viaSpinal(k);
  const pz=viaPiezas(g),esp=viaEspinal(g);const ids=[...pz.map(p=>p.id),...VIA_CAPS().map(p=>p.id),...esp.map(e=>e.id),'m1',...(sp?[]:viaCtxIds())];
  const S=viaSlice(sp?[...pz.map(p=>p.id),...esp.map(e=>e.id),'m1','m2']:ids,y/1000);VIA.S=S;
  const les=viaLesion(S);VIA.res=les;viaTinte(les);viaDraw(S,les);viaCutLabel();viaInfo(les);}
/* ───── texto por vía y nivel: [dónde está la vía en ese corte, cita] (PRO = Prometheus, página impresa) ───── */
const VIA_TX={
 cs:{cor:['Células piramidales de la lámina V del giro precentral y paracentral: la pierna está en la superficie medial, bajo el borde del manto, y la mano y la cabeza ocupan áreas corticales muy grandes. Una parte de los axones procede de células gigantes de Betz.','Pyramidal cells of layer V of the precentral and paracentral gyri: the leg is on the medial surface under the edge of the mantle, and the hand and head occupy very large cortical areas. Part of the axons come from giant Betz cells.','PRO pp. 457, 456'],
  cr:['Las fibras convergen en abanico desde el córtex hacia la cápsula interna (corona radiada). Dibujo esquemático de su recorrido.','Fibres converge in a fan from the cortex towards the internal capsule (corona radiata). Schematic drawing of the course.','PRO p. 457 (trayecto); forma [sin confirmar]'],
  cap:['Brazo posterior de la cápsula interna, entre el tálamo (medial) y el núcleo lenticular (lateral). Los axones atraviesan la cápsula principalmente por el brazo posterior.','Posterior limb of the internal capsule, between the thalamus (medial) and the lentiform nucleus (lateral). The axons cross the capsule mainly through the posterior limb.','PRO p. 457; cortes PRO pp. 433–434'],
  gen:['La vía deja la cápsula y entra en el pie del pedúnculo cerebral, por debajo y lateral al tálamo.','The tract leaves the capsule and enters the cerebral peduncle base, below and lateral to the thalamus.','PRO p. 456'],
  mes:['Pie del pedúnculo cerebral (porción anterior del mesencéfalo): tracto piramidal con las fibras corticonucleares y corticoespinales.','Cerebral peduncle base (anterior midbrain): pyramidal tract with corticonuclear and corticospinal fibres.','PRO p. 362 (corte del mesencéfalo), p. 461 (3)'],
  pue:['Base del puente: las fibras de la vía piramidal están más separadas por los núcleos del puente que en la cápsula interna.','Basis pontis: pyramidal-tract fibres are more separated by the pontine nuclei than in the internal capsule.','PRO p. 461 (4); p. 363'],
  puC:['Base del puente, por delante del tegmento; la vía sigue hacia el bulbo.','Basis pontis, in front of the tegmentum; the tract continues towards the medulla.','PRO p. 363'],
  bul:['Pirámide bulbar, por delante de la oliva inferior y del lemnisco medial.','Medullary pyramid, in front of the inferior olive and the medial lemniscus.','PRO p. 364'],
  lem:['Pirámide bulbar inferior; las fibras empiezan a desplazarse hacia atrás para cruzar.','Lower medullary pyramid; the fibres begin to move backwards to cross.','PRO p. 365'],
  pir:['DECUSACIÓN PIRAMIDAL: cerca del 80 % de las fibras cruza al lado contrario en la parte inferior del bulbo y forma el tracto corticoespinal lateral; el resto sigue sin cruzar (tracto anterior).','PYRAMIDAL DECUSSATION: about 80 % of the fibres cross to the opposite side in the lower medulla and form the lateral corticospinal tract; the rest continue uncrossed (anterior tract).','PRO pp. 365, 409, 456'],
  med:['Tracto corticoespinal lateral en el cordón lateral del lado contrario al hemisferio de origen (las fibras sacras son las más laterales y las cervicales las más mediales); el tracto anterior, junto a la fisura media anterior, es ipsilateral.','Lateral corticospinal tract in the lateral funiculus on the side opposite the hemisphere of origin (sacral fibres most lateral, cervical most medial); the anterior tract, next to the anterior median fissure, is ipsilateral.','PRO p. 409']},
 dcml:{cor:['Giro poscentral (homúnculo sensitivo): las terceras neuronas del tálamo terminan aquí y la sensación se hace consciente.','Postcentral gyrus (sensory homunculus): third-neuron axons from the thalamus end here and the sensation becomes conscious.','PRO p. 405'],
  cr:['Las radiaciones talamocorticales suben en abanico hacia el giro poscentral. Dibujo esquemático.','Thalamocortical radiations fan out towards the postcentral gyrus. Schematic drawing.','PRO p. 405 (destino); forma [sin confirmar]'],
  cap:['Los axones de la 3.ª neurona (VPL del tálamo) llegan al giro poscentral a través de la cápsula interna (brazo posterior).','Third-neuron axons (thalamic VPL) reach the postcentral gyrus through the internal capsule (posterior limb).','PRO pp. 403, 405'],
  gen:['Núcleo ventral posterolateral (VPL) del tálamo: sinapsis de la 3.ª neurona; allí termina el lemnisco medial.','Ventral posterolateral nucleus (VPL) of the thalamus: synapse of the third neuron; the medial lemniscus ends here.','PRO p. 346'],
  mes:['Lemnisco medial, lateral al núcleo rojo y por detrás del pie del pedúnculo.','Medial lemniscus, lateral to the red nucleus and behind the peduncle base.','PRO p. 362'],
  pue:['Lemnisco medial en el tegmento del puente, aplanado y por detrás de la base.','Medial lemniscus in the pontine tegmentum, flattened and behind the basis.','PRO p. 363'],
  puC:['Lemnisco medial en el tegmento del puente caudal, cerca de la línea media.','Medial lemniscus in the caudal pontine tegmentum, near the midline.','PRO p. 363'],
  bul:['Lemnisco medial, cerca de la línea media y por detrás de la pirámide; aquí ya ha cruzado y contiene también los axones de la 2.ª neurona del espinotalámico anterior.','Medial lemniscus, near the midline and behind the pyramid; it has already crossed here and also contains second-neuron axons of the anterior spinothalamic tract.','PRO pp. 364, 448 (6)'],
  lem:['DECUSACIÓN DEL LEMNISCO MEDIAL: los axones de la 2.ª neurona (núcleos grácil y cuneiforme) cruzan por delante del conducto central y siguen como lemnisco medial contrario.','DECUSSATION OF THE MEDIAL LEMNISCUS: second-neuron axons (gracile and cuneate nuclei) cross in front of the central canal and continue as the opposite medial lemniscus.','PRO pp. 365, 405'],
  pir:['Núcleos grácil (medial) y cuneiforme (lateral) en la parte posterior del bulbo inferior: 2.ª neurona, donde terminan los fascículos grácil y cuneiforme.','Gracile (medial) and cuneate (lateral) nuclei at the back of the lower medulla: second neuron, where the gracile and cuneate fasciculi end.','PRO pp. 404–405, 365'],
  med:['Cordón posterior (fascículos grácil, medial, y cuneiforme, lateral) del mismo lado que el receptor: la vía aún no ha cruzado. El cuneiforme desaparece por debajo de T3.','Posterior column (gracile, medial, and cuneate, lateral) on the same side as the receptor: the tract has not yet crossed. The cuneate fasciculus disappears below T3.','PRO pp. 404–405']},
 stt:{cor:['Giro poscentral: aquí terminan los axones de la 3.ª (y 4.ª) neurona del espinotalámico.','Postcentral gyrus: the third (and fourth) neuron axons of the spinothalamic tract end here.','PRO p. 403'],
  cr:['Radiaciones talamocorticales hacia el giro poscentral. Dibujo esquemático.','Thalamocortical radiations to the postcentral gyrus. Schematic drawing.','PRO p. 403 (destino); forma [sin confirmar]'],
  cap:['Los axones de la 3.ª neurona llegan al giro poscentral por la cápsula interna.','Third-neuron axons reach the postcentral gyrus through the internal capsule.','PRO p. 403'],
  gen:['Núcleo ventral posterolateral del tálamo: sinapsis de la 3.ª neurona.','Ventral posterolateral thalamic nucleus: synapse of the third neuron.','PRO pp. 403, 346'],
  mes:['Lemnisco espinal (espinotalámico lateral) en la parte lateral del tegmento del mesencéfalo.','Spinal lemniscus (lateral spinothalamic) in the lateral tegmentum of the midbrain.','PRO p. 362'],
  pue:['Lemnisco espinal en la parte lateral del tegmento del puente.','Spinal lemniscus in the lateral pontine tegmentum.','PRO p. 363'],
  puC:['Lemnisco espinal en el tegmento lateral del puente caudal.','Spinal lemniscus in the lateral tegmentum of the caudal pons.','PRO p. 363'],
  bul:['Espinotalámico lateral en la parte lateral del bulbo, entre la oliva y el núcleo espinal del trigémino.','Lateral spinothalamic tract in the lateral medulla, between the olive and the spinal trigeminal nucleus.','PRO p. 364'],
  lem:['Espinotalámico lateral en el bulbo inferior (ya contralateral al lado del receptor).','Lateral spinothalamic tract in the lower medulla (already contralateral to the receptor side).','PRO pp. 365, 403'],
  pir:['Espinotalámico lateral en el límite entre el bulbo y la médula.','Lateral spinothalamic tract at the medulla–cord boundary.','PRO p. 365'],
  med:['DECUSACIÓN EN LA MÉDULA SEGMENTARIA: la 2.ª neurona cruza por la comisura blanca anterior (el lateral, a la altura del segmento; el anterior, tras subir 2–15 segmentos) y sube por el cordón anterolateral del lado contrario. El corte muestra el tracto ya cruzado.','DECUSSATION IN THE SEGMENTAL CORD: the second neuron crosses in the anterior white commissure (the lateral tract at the segment level; the anterior tract after rising 2–15 segments) and ascends in the contralateral anterolateral funiculus. The section shows the already crossed tract.','PRO pp. 402–403']},
 vis:{cor:['Corteza visual primaria (área estriada) en el surco calcarino; la fóvea ocupa un área proporcionalmente muy grande.','Primary visual cortex (striate area) in the calcarine sulcus; the fovea occupies a proportionally very large area.','PRO pp. 476–477'],
  cr:['La radiación óptica va por la sustancia blanca del lóbulo occipital; no está delimitada de forma clara en los cortes (recorrido esquemático).','The optic radiation runs in the white matter of the occipital lobe; it is not clearly delimited in sections (schematic course).','PRO p. 433; forma [sin confirmar]'],
  cap:['La radiación óptica va por la sustancia blanca, lateral al ventrículo lateral y detrás del tálamo, hacia el lóbulo occipital. Recorrido esquemático.','The optic radiation runs in the white matter, lateral to the lateral ventricle and behind the thalamus, towards the occipital lobe. Schematic course.','PRO p. 433; forma [sin confirmar]'],
  gen:['QUIASMA: las fibras de la retina nasal cruzan (rama «nasal»); las de la retina temporal siguen del mismo lado. Cintilla óptica y cuerpo geniculado lateral, donde hace sinapsis la 3.ª neurona.','CHIASM: nasal-retina fibres cross (the "nasal" branch); temporal-retina fibres stay on the same side. Optic tract and lateral geniculate body, where the third neuron synapses.','PRO pp. 476–477'],
  mes:['El bucle de Meyer pasa por el lóbulo temporal anterior, junto al asta inferior del ventrículo lateral (fibras del campo visual superior).','Meyer\'s loop passes through the anterior temporal lobe, next to the inferior horn of the lateral ventricle (fibres of the upper visual field).','PRO p. 478 (4)'],
  med:[ '','','']},
 aud:{cor:['Córtex auditivo primario en los giros temporales transversos (Heschl, área 41), dentro del surco lateral; organización tonotópica.','Primary auditory cortex in the transverse temporal gyri (Heschl, area 41), inside the lateral sulcus; tonotopic organisation.','PRO p. 484'],
  cr:['La radiación acústica sube desde el cuerpo geniculado medial hacia el giro de Heschl (recorrido esquemático).','The acoustic radiation rises from the medial geniculate body to Heschl\'s gyrus (schematic course).','PRO p. 484; forma [sin confirmar]'],
  gen:['Cuerpo geniculado medial: estación talámica de la vía auditiva; de ahí sale la radiación acústica.','Medial geniculate body: thalamic station of the auditory pathway; the acoustic radiation leaves from here.','PRO p. 484'],
  mes:['Colículo inferior (y su brazo): estación mesencefálica; recibe el lemnisco lateral de los dos lados.','Inferior colliculus (and its brachium): midbrain station; it receives the lateral lemniscus from both sides.','PRO p. 484'],
  pue:['Lemnisco lateral, lateral en el tegmento del puente, con los núcleos del lemnisco lateral.','Lateral lemniscus, lateral in the pontine tegmentum, with the nuclei of the lateral lemniscus.','PRO p. 484, p. 363'],
  puC:['CUERPO TRAPEZOIDE: los axones de los núcleos cocleares anteriores cruzan la línea media por el tegmento del puente caudal (rama cruzada); la otra rama sigue del mismo lado. Primer procesamiento binaural: oliva superior.','TRAPEZOID BODY: axons of the anterior cochlear nuclei cross the midline through the caudal pontine tegmentum (crossed branch); the other branch stays on the same side. First binaural processing: superior olive.','PRO pp. 363, 484']},
 cer:{cor:['Corteza cerebelosa: el vermis (zona espinocerebelosa) recibe los tractos espinocerebelosos; los hemisferios, las fibras pontocerebelosas.','Cerebellar cortex: the vermis (spinocerebellar zone) receives the spinocerebellar tracts; the hemispheres receive the pontocerebellar fibres.','PRO pp. 406–407, 371'],
  cr:['La vía corticopontina desciende por la corona radiada desde el lóbulo frontal (haz frontopontino de Arnold). Dibujo esquemático.','The corticopontine pathway descends through the corona radiata from the frontal lobe (Arnold\'s frontopontine bundle). Schematic drawing.','PRO p. 371; forma [sin confirmar]'],
  cap:['Las fibras corticopontinas atraviesan la cápsula interna (rama anterior en el dibujo).','Corticopontine fibres cross the internal capsule (anterior limb in the drawing).','PRO p. 361; posición exacta [sin confirmar]'],
  mes:['Las fibras corticopontinas van en el pie del pedúnculo cerebral; el espinocerebeloso anterior sube cerca del pedúnculo cerebeloso superior.','Corticopontine fibres run in the cerebral peduncle base; the anterior spinocerebellar tract rises near the superior cerebellar peduncle.','PRO pp. 361, 362'],
  pue:['PUENTE: núcleos del puente (2.ª neurona corticopontocerebelosa), cuyos axones cruzan al lado contrario y salen por el pedúnculo cerebeloso medio; el espinocerebeloso anterior sube y entra por el pedúnculo cerebeloso superior.','PONS: pontine nuclei (second corticopontocerebellar neuron) whose axons cross to the opposite side and leave through the middle cerebellar peduncle; the anterior spinocerebellar tract rises and enters through the superior cerebellar peduncle.','PRO pp. 361, 371'],
  puC:['El espinocerebeloso posterior entra en el cerebelo por el pedúnculo cerebeloso inferior.','The posterior spinocerebellar tract enters the cerebellum through the inferior cerebellar peduncle.','PRO pp. 361, 371'],
  bul:['Pedúnculo cerebeloso inferior (dorsolateral): contiene el espinocerebeloso posterior, sin cruzar; el anterior sube por la parte lateral.','Inferior cerebellar peduncle (dorsolateral): it contains the posterior spinocerebellar tract, uncrossed; the anterior tract ascends laterally.','PRO pp. 361, 364, 406–407'],
  med:['Espinocerebeloso posterior (cordón lateral, posterior, ipsilateral) y anterior (cordón lateral, anterior, parcialmente ipsilateral): ambos con distribución somatotópica T, L, S.','Posterior (lateral funiculus, posterior, ipsilateral) and anterior (lateral funiculus, anterior, partly ipsilateral) spinocerebellar tracts: both with T, L, S somatotopy.','PRO pp. 406–407']}};
/* ───── signo de cada lesión: [es, en, cita]. Lado del cuerpo: el que pierde la función (ver viaDeficit) ───── */
const VIA_SG={
 cs:{cor:['Paresia flácida e incompleta contralateral, sobre todo braquiofacial (las fibras extrapiramidales quedan indemnes)','Flaccid, incomplete contralateral paresis, mainly brachiofacial (extrapyramidal fibres spared)','PRO p. 461 (1); corona radiada [sin confirmar]'],
  cap:['Hemiplejia espástica completa contralateral (se lesionan también las fibras extrapiramidales)','Complete spastic contralateral hemiplegia (extrapyramidal fibres are also damaged)','PRO p. 461 (2)'],
  mes:['Hemiparesia espástica contralateral (pie del pedúnculo)','Spastic contralateral hemiparesis (peduncle base)','PRO p. 461 (3)'],
  pon:['Hemiparesia contralateral o paresia bilateral, según el tamaño de la lesión','Contralateral hemiparesis or bilateral paresis, depending on the lesion size','PRO p. 461 (4)'],
  bul:['Paresia flácida contralateral (las vías extrapiramidales, más dorsales, no se lesionan)','Flaccid contralateral paresis (the more dorsal extrapyramidal tracts are spared)','PRO p. 461 (5)'],
  medC:['Hemiplejia espástica ipsilateral','Spastic ipsilateral hemiplegia','PRO p. 461 (6)'],medT:['Parálisis espástica ipsilateral de las piernas','Spastic ipsilateral paralysis of the legs','PRO p. 461 (7)']},
 dcml:{cor:['Parestesias y entumecimiento del hemicuerpo contralateral, más marcados distalmente','Paraesthesia and numbness of the contralateral half of the body, more marked distally','PRO p. 448 (1, 2)'],
  tal:['Pérdida de todas las percepciones sensoriales del hemicuerpo contralateral','Loss of all sensory perception of the contralateral half of the body','PRO p. 448 (3)'],
  tro:['Pérdida de todas las cualidades sensitivas del hemicuerpo contralateral, salvo dolor y temperatura','Loss of all sensory qualities of the contralateral half of the body except pain and temperature','PRO p. 448 (6)'],
  pre:['Pérdida ipsilateral del sentido postural, la vibración y la discriminación de dos puntos, con ataxia sensitiva ipsilateral','Ipsilateral loss of position sense, vibration and two-point discrimination, with ipsilateral sensory ataxia','PRO p. 448 (8)']},
 stt:{cor:['Parestesias y entumecimiento del hemicuerpo contralateral, más marcados distalmente','Paraesthesia and numbness of the contralateral half of the body, more marked distally','PRO p. 448 (1, 2)'],
  tal:['Pérdida de todas las percepciones sensoriales del hemicuerpo contralateral','Loss of all sensory perception of the contralateral half of the body','PRO p. 448 (3)'],
  tro:['Pérdida de dolor y temperatura en el hemicuerpo contralateral (y en la cara por el lemnisco trigeminal)','Loss of pain and temperature in the contralateral half of the body (and in the face through the trigeminal lemniscus)','PRO p. 448 (5)'],
  med:['Pérdida de dolor y temperatura del lado contrario a la lesión, desde uno o dos segmentos por debajo del nivel','Loss of pain and temperature on the side opposite the lesion, from one or two segments below the level','PRO p. 473 (E); p. 403']}};
const VIA_SG_CER=['Ataxia (incoordinación) del mismo lado del cuerpo que el origen de la vía [sin confirmar en detalle; PRO p. 371: la representación corporal del cerebelo es ipsilateral]','Ataxia (incoordination) on the same side of the body as the origin of the pathway [details unconfirmed; PRO p. 371: the body representation in the cerebellum is ipsilateral]','PRO p. 371'];
/* ───── lesiones predefinidas: [clave, nombre es, en, vías, nivel, y (mm) | null, forma, cita] ───── */
const VIA_PRE=[
 ['cap','Cápsula interna, brazo posterior','Internal capsule, posterior limb',['cs','dcml','stt'],'cap',1630,['c',-20,-7,6],'PRO p. 461 (2); PRO p. 448 (1, 2)'],
 ['ped','Pie del pedúnculo cerebral','Cerebral peduncle base',['cs','cer'],'mes',1606,['c',-12.5,0.5,5],'PRO p. 461 (3)'],
 ['pon','Base del puente','Basis pontis',['cs','cer'],'pue',1588,['c',-8.5,0,5],'PRO p. 461 (4)'],
 ['pir','Pirámide bulbar','Medullary pyramid',['cs'],'bul',1569,['c',-3.8,-10.7,3.5],'PRO p. 461 (5)'],
 ['lm','Lemnisco medial (bulbo)','Medial lemniscus (medulla)',['dcml','stt'],'bul',1569,['c',2.6,-17,3.2],'PRO p. 448 (6)'],
 ['bl','Bulbo lateral','Lateral medulla',['stt','cer'],'bul',1569,['c',10.5,-22,5],'PRO p. 448 (7)'],
 ['bs','Hemisección medular T10 (Brown-Séquard)','Cord hemisection T10 (Brown-Séquard)',['cs','dcml','stt','cer'],'T10',null,['h'],'PRO p. 473 (E); p. 403'],
 ['cen','Siringomielia: lesión central C6','Syringomyelia: central lesion C6',['stt'],'C6',null,['cen'],'PRO pp. 470–471'],
 ['pos','Cordones posteriores T6','Posterior columns T6',['dcml'],'T6',null,['post'],'PRO p. 448 (8); pp. 471, 473'],
 ['nop','Nervio óptico','Optic nerve',['vis'],'gen',1600.5,['c',-16,37,4],'PRO p. 478 (1)'],
 ['qui','Quiasma óptico (fibras nasales)','Optic chiasm (nasal fibres)',['vis'],'gen',1612,['c',0,16.5,2.8],'PRO p. 478 (2)'],
 ['cin','Cintilla óptica','Optic tract',['vis'],'gen',1612.4,['c',-22,-2.5,3.5],'PRO p. 478 (3)'],
 ['mey','Bucle de Meyer (lóbulo temporal)','Meyer\'s loop (temporal lobe)',['vis'],'mes',1608,['c',-37,-6,6],'PRO p. 478 (4)'],
 ['par','Radiación óptica parietal','Parietal optic radiation',['vis'],'cap',1622,['c',-32,-48,6],'PRO p. 478 (5)'],
 ['occ','Lóbulo occipital','Occipital lobe',['vis'],'cor',1622,['c',-17,-66,7],'PRO p. 478 (6)'],
 ['coc','Nervio coclear','Cochlear nerve',['aud'],'puC',1580,['c',-36.3,-0.6,3],'PRO p. 484 (inferencia; sin confirmar)'],
 ['ll','Lemnisco lateral','Lateral lemniscus',['aud'],'pue',1598,['c',8.5,-17.5,4],'PRO p. 484 (cruces); sin confirmar'],
 ['pci','Pedúnculo cerebeloso inferior','Inferior cerebellar peduncle',['cer'],'puC',1577,['c',-14.5,-30,4],'PRO p. 371; sin confirmar'],
 ['pcs','Pedúnculo cerebeloso superior','Superior cerebellar peduncle',['cer'],'pue',1592,['c',6.5,-23,4],'PRO p. 371; sin confirmar']];
/* ───── lesión: región en el plano del corte ───── */
function viaRegion(L,M){if(!L)return null;if(L.f==='c'){const lx=VIA.lado==='D'?1:-1;const cx=L.cx*(L.espejo?-1:1),cz=L.cz,r=L.r;return (x,z,t)=>Math.hypot(x-cx,z-cz)<=r+(t||0);}
  if(L.f==='h'){return (x,z)=>VIA.lado==='D'?x<M.cx:x>M.cx;}
  if(L.f==='cen')return null;
  if(L.f==='post'){return (x,z)=>(z-M.cz)<-.3*M.ap/2&&Math.abs(x-M.cx)<.6*M.ancho/2;}
  return null;}
function viaMed(S){const bl=(S.m1||[])[0];if(!bl)return {cx:0,cz:0,ancho:10,ap:8};let x0=1e9,x1=-1e9,z0=1e9,z1=-1e9;for(const p of bl){x0=Math.min(x0,p[0]);x1=Math.max(x1,p[0]);z0=Math.min(z0,p[1]);z1=Math.max(z1,p[1]);}return {cx:(x0+x1)/2,cz:(z0+z1)/2,ancho:(x1-x0),ap:(z1-z0)};}
/* qué se interrumpe: ramas de haz (con su parámetro de corte) y tractos medulares; devuelve null sin lesión */
function viaLesion(S){const L=VIA.les;if(!L||!VIA.on)return null;const y=VIA.y,sp=viaSpinal(VIA.lv)&&VIA.yo==null;const g=VIA.g,out={L,tub:[],esp:[],y,sp};
  const M=viaMed(S);const sc=1000;/* S en m → mm */
  const mm=(x,z)=>[x*sc,z*sc];
  if(sp){const f=L.f==='cen'?null:viaRegion(L,{cx:M.cx*sc,cz:M.cz*sc,ancho:M.ancho*sc,ap:M.ap*sc});
    for(const e of viaEspinal(g)){const lz=S[e.id];if(!lz||!lz.length)continue;if(e.clave==='n3434')continue;/* corticoespinal anterior: sin signo propio, se lesiona junto con el lateral (PRO p. 410) */const c=viaCen(lz[0]);let hit=false;
      if(L.f==='cen')hit=(e.clave==='n3435'||e.clave==='n3436');else if(f)hit=f(c[0]*sc,c[1]*sc);
      if(hit)out.esp.push(e);}
    return out;}
  const f=viaRegion(L,{cx:0,cz:0,ancho:0,ap:0});if(!f)return out;
  for(const c of viaCruces(g,VIA.yo!=null?VIA.yo:y)){if(f(c.x,c.z,.6)){const a=out.tub.find(t=>t.p===c.p&&t.b===c.b);if(a)a.s=Math.min(a.s,c.s);else out.tub.push({p:c.p,b:c.b,s:c.s,x:c.x,z:c.z});}}
  return out;}
/* ───── tinte: gris «sin señal» más allá de la lesión y pulso animado ───── */
function viaTinte(les,tau){const g=VIA.g,pz=viaPiezas(g),esp=viaEspinal(g),asc=VIA_G[g].dir==='asc';VIA.grey={tub:{},esp:{}};
  if(les&&les.tub.length)for(const t of les.tub){const q=VIA.grey.tub[t.p.id]||(VIA.grey.tub[t.p.id]={});q[t.b]=Math.min(q[t.b]===undefined?9:q[t.b],t.s);
    for(const e of esp)if(e.key===t.p.via&&e.orig===t.p.lado&&e.orden==='despues')VIA.grey.esp[e.id]={m:'all'};}
  if(les&&les.esp.length)for(const e of les.esp){VIA.grey.esp[e.id]={m:e.orden==='antes'?'above':'below',y:les.y/1000};
    for(const p of pz)if(p.via===e.key&&p.lado===e.orig&&e.orden==='antes'){const q=VIA.grey.tub[p.id]||(VIA.grey.tub[p.id]={});p.R.forEach((r,bi)=>q[bi]=-1);}}
  const sh=esp.length?.3:0,T=tau==null?null:tau;
  for(const p of pz){const m=byId[p.id];if(!m)continue;const gr=VIA.grey.tub[p.id]||{};let hd=null;
    if(T!=null){hd=asc?(T<sh?-1:(T-sh)/(1-sh)):(T>1-sh?9:T/(1-sh));}
    viaTint(m,(i,s,b)=>{const lim=gr[b];if(lim!==undefined&&s>lim)return [VIA_GC[0],VIA_GC[1],VIA_GC[2],255];if(hd!=null&&hd>=0&&hd<=1){const d=Math.abs(s-hd);if(d<.05)return [255,248,170,Math.round(255*(1-d/.05))];}return null;});
    const u=m.userData;const all=p.R.length&&p.R.every((r,bi)=>gr[bi]!==undefined&&gr[bi]<=0.0001);u.medG=!!all;}
  const yz=MED&&MED.d?MED.d.seg.find(s=>s.n==='L3').yc:1.19;
  for(const e of esp){const m=byId[e.id];if(!m)continue;const gg=VIA.grey.esp[e.id];let ys=null;
    if(T!=null){if(asc&&T<sh)ys=yz+(1.5388-yz)*(T/sh);else if(!asc&&T>1-sh)ys=1.5388-(1.5388-yz)*((T-(1-sh))/sh);}
    const yr=medYr(m);viaTint(m,(i)=>{const y0=yr[i];if(gg){if(gg.m==='all')return [VIA_GC[0],VIA_GC[1],VIA_GC[2],255];if(gg.m==='above'&&y0>gg.y)return [VIA_GC[0],VIA_GC[1],VIA_GC[2],255];if(gg.m==='below'&&y0<gg.y)return [VIA_GC[0],VIA_GC[1],VIA_GC[2],255];}
      if(ys!=null&&Math.abs(y0-ys)<.008)return [255,248,170,Math.round(255*(1-Math.abs(y0-ys)/.008))];return null;});
    const yy=(VIA.y||0)/1000;m.userData.medG=!!(gg&&(gg.m==='all'||(gg.m==='above'&&yy>=gg.y-1e-7)||(gg.m==='below'&&yy<=gg.y+1e-7)));}
  DRAW.force=true;}
/* ───── déficit ───── */
function viaZona(y,c){if(y>=1650)return 'cor';if(y>=1618)return 'cap';if(y>=1603)return 'mes';if(y>=1577)return 'pon';return 'bul';}
function viaSegAlt(){const l=VIA_LV.find(x=>x[0]===VIA.lv);return l&&typeof l[4]==='string'?l[4]:'';}
/* lista de [lado del cuerpo 'D'|'I', texto es, texto en, cita, desde] */
function viaDeficit(les){const rows=[];if(!les||(!les.tub.length&&!les.esp.length))return rows;const g=VIA.g,seg=viaSegAlt();const opp=s=>s==='D'?'I':'D';const y=les.y;let zona=viaZona(y);
  const add=(lado,t,desde)=>rows.push({lado,es:t[0],en:t[1],cita:t[2],desde:desde||''});
  const keys=new Set([...les.tub.map(t=>t.p.via+'|'+t.p.lado),...les.esp.map(e=>e.key+'|'+e.orig)]);
  /* ojos y oídos se agrupan aparte */
  if(g==='vis'){const lost=[];for(const t of les.tub){const nm=t.p.R[t.b].nombre;lost.push({ojo:t.p.lado,ret:nm.startsWith('nasal')?'nas':'tem',vert:nm.includes('Meyer')?'sup':'inf'});}
    return viaVisual(lost,rows);}
  if(g==='aud'){const por={};for(const t of les.tub){const nm=t.p.R[t.b].nombre;(por[t.p.lado]=por[t.p.lado]||new Set()).add(nm.startsWith('cruz')?'x':'d');}
    for(const o in por){if(por[o].size>=2)add(o,['Pérdida de audición del oído '+(o==='D'?'derecho':'izquierdo')+': se interrumpen sus dos caminos (inferencia anatómica de la vía; sin confirmar como enunciado)','Hearing loss of the '+(o==='D'?'right':'left')+' ear: both of its routes are interrupted (anatomical inference from the pathway; unconfirmed as a statement)','PRO p. 484 (vía); sin confirmar']);
      else add(o,['Sin sordera de un oído: el otro camino conserva la información del oído '+(o==='D'?'derecho':'izquierdo')+' (proyección bilateral)','No one-ear deafness: the other route keeps the information from the '+(o==='D'?'right':'left')+' ear (bilateral projection)','PRO p. 484 (cruces); enunciado sin confirmar']);}
    return rows;}
  if(g==='cer'){for(const k of keys){const [via,orig]=k.split('|');const lado=via==='cer-cpc'?opp(orig):orig;add(lado,VIA_SG_CER);}return rows;}
  for(const k of keys){const [via,orig]=k.split('|');const SG=VIA_SG[via];if(!SG)continue;const enTub=les.tub.some(t=>t.p.via===via&&t.p.lado===orig);
    const lado=via==='cs'?opp(orig):orig;
    if(via==='cs'){let key=les.sp||!enTub?(seg==='C6'?'medC':'medT'):zona;if(!les.sp&&enTub)key=zona;add(lado,SG[key]||SG.cor,les.sp?seg:'');continue;}
    if(les.sp||!enTub){add(lado,via==='stt'?SG.med:SG.pre,les.sp?(via==='stt'?viaSigSeg(seg):seg):'');continue;}
    let inTal=false;const tt=les.tub.find(t=>t.p.via===via&&t.p.lado===orig);if(tt){const S=VIA.S||{};for(const id of ['n2994','n2995']){const lz=S[id];if(lz&&lz.some(l=>viaIn(l,tt.x/1000,tt.z/1000)))inTal=true;}}
    let key=zona==='cor'||zona==='cap'?'cor':'tro';if(inTal||(zona==='cap'&&tt&&tt.x*(orig==='D'?-1:1)>0&&y<1626&&Math.abs(tt.x)>14&&Math.abs(tt.z+8)<5&&false))key='tal';
    if(via==='dcml'&&key==='tro'&&y<1559.6)key='pre';
    add(lado,SG[key]||SG.tro);}
  return rows;}
function viaSigSeg(seg){const N={C6:'C7–C8',T6:'T7–T8',T10:'T11–T12',L3:'L4–L5'};return N[seg]||seg;}
function viaVisual(lost,rows){const por={D:[],I:[]};for(const l of lost)por[l.ojo].push(l);const add=(lado,t,c)=>rows.push({lado,es:t[0],en:t[1],cita:c,desde:''});
  const campo=(ojo,ret)=>({D:{tem:['nasal','nasal'],nas:['temporal','temporal']},I:{tem:['nasal','nasal'],nas:['temporal','temporal']}})[ojo][ret];
  const field={};for(const o of ['D','I']){const L=por[o];if(!L.length)continue;
    if(L.length===4||(L.some(l=>l.ret==='tem'&&l.vert==='inf')&&L.some(l=>l.ret==='tem'&&l.vert==='sup')&&L.some(l=>l.ret==='nas'&&l.vert==='inf')&&L.some(l=>l.ret==='nas'&&l.vert==='sup'))){add(o,['Ceguera del ojo '+(o==='D'?'derecho':'izquierdo')+' (amaurosis)','Blindness of the '+(o==='D'?'right':'left')+' eye (amaurosis)'],'PRO p. 478 (1)');continue;}
    for(const ret of ['tem','nas']){const v=L.filter(l=>l.ret===ret).map(l=>l.vert);if(!v.length)continue;const cp=campo(o,ret);const ES=cp[0]==='nasal'?'nasal':'temporal',EN=cp[1];
      field[o+ret]=v.length===2?'full':v[0];
      const ojoE=o==='D'?'derecho':'izquierdo',ojoN=o==='D'?'right':'left';
      if(v.length===2)add(o,['Pérdida del campo visual '+ES+' completo del ojo '+ojoE,'Loss of the entire '+EN+' visual field of the '+ojoN+' eye'],'PRO p. 478');
      else add(o,['Pérdida del cuadrante '+(v[0]==='sup'?'superior':'inferior')+' del campo '+ES+' del ojo '+ojoE,'Loss of the '+(v[0]==='sup'?'upper':'lower')+' quadrant of the '+EN+' field of the '+ojoN+' eye'],'PRO p. 478');}}
  /* patrón: bitemporal, homónima derecha/izquierda */
  const F=(o,r)=>field[o+r];
  if(F('D','nas')==='full'&&F('I','nas')==='full'&&!F('D','tem')&&!F('I','tem'))rows.push({lado:'*',es:'Patrón: hemianopsia bitemporal (lesión del quiasma)',en:'Pattern: bitemporal hemianopia (chiasm lesion)',cita:'PRO p. 478 (2)',desde:''});
  else if(F('D','nas')&&F('I','tem')&&!F('D','tem')&&!F('I','nas'))rows.push({lado:'*',es:'Patrón: '+(F('D','nas')==='full'&&F('I','tem')==='full'?'hemianopsia homónima derecha':'cuadrantanopsia homónima derecha')+' (lesión retroquiasmática del hemisferio izquierdo)',en:'Pattern: right '+(F('D','nas')==='full'&&F('I','tem')==='full'?'homonymous hemianopia':'homonymous quadrantanopia')+' (retrochiasmatic lesion of the left hemisphere)',cita:'PRO p. 478 (3, 4, 5, 6)',desde:''});
  else if(F('I','nas')&&F('D','tem')&&!F('I','tem')&&!F('D','nas'))rows.push({lado:'*',es:'Patrón: '+(F('I','nas')==='full'&&F('D','tem')==='full'?'hemianopsia homónima izquierda':'cuadrantanopsia homónima izquierda')+' (lesión retroquiasmática del hemisferio derecho)',en:'Pattern: left '+(F('I','nas')==='full'&&F('D','tem')==='full'?'homonymous hemianopia':'homonymous quadrantanopia')+' (retrochiasmatic lesion of the right hemisphere)',cita:'PRO p. 478 (3, 4, 5, 6)',desde:''});
  return rows;}
/* ───── dibujo del corte (2D) ───── */
const VIA_FILL=[[/White matter/,'#262e41'],[/Thalamus/,'#3d4a6b'],[/Lentiform|Putamen|Globus/,'#31456e'],[/Caudate/,'#2f5a52'],[/Base of peduncle/,'#6b5833'],[/Pyramid of medulla/,'#7a6234'],[/Olive/,'#5a4637'],[/Pons|Midbrain|Medulla oblongata/,'#4b5470'],[/ventricle|Aqueduct/,'#0d3b47'],[/geniculate|colliculus|Red nucleus|cochlear|Vestibular/,'#4a3f63'],[/peduncle/,'#27506b'],[/gyr|Cuneus|sulcus|Corpus/,'#2a3041'],[/lobule|Culmen|Declive|Lingula|Flocculus|Tonsil|Nodule|Uvula|Pyramis|Folium|Tuber|Central lobule|Wing/,'#2f3b30'],[/Optic/,'#305a6e']];
const VIA_FILLOK=/^(Thalamus|Lentiform nucleus|Putamen|Globus pallidus|Caudate nucleus|Base of peduncle|Pons|Midbrain|Medulla oblongata|Pyramid of medulla|Olive|Lateral geniculate|Medial geniculate|Superior colliculus|Inferior colliculus|Red nucleus)/;
function viaFill(en){for(const [re,c] of VIA_FILL)if(re.test(en))return c;return '#2a3041';}
/* relleno por líneas de barrido con regla par-impar sobre los segmentos del corte (robusto con mallas que no son una superficie cerrada) */
function viaFillSegs(g,sg,color,X,Z,H,hull){const E=[];for(const [a,b] of sg){const x0=X(a[0]),y0=Z(a[1]),x1=X(b[0]),y1=Z(b[1]);if(y0===y1)continue;E.push(y0<y1?[x0,y0,x1,y1,1]:[x1,y1,x0,y0,-1]);}g.fillStyle=color;
  for(let y=0;y<H;y++){const yy=y+.5,xs=[];for(const e of E)if(yy>=e[1]&&yy<e[3])xs.push([e[0]+(e[2]-e[0])*(yy-e[1])/(e[3]-e[1]),e[4]]);xs.sort((p,q)=>p[0]-q[0]);if(hull){if(xs.length>=2)g.fillRect(xs[0][0],y,xs[xs.length-1][0]-xs[0][0],1);continue;}let w=0;for(let i=0;i+1<xs.length;i++){w+=xs[i][1];if(w!==0)g.fillRect(xs[i][0],y,xs[i+1][0]-xs[i][0],1);}}}
function viaDraw(S,les){const cv=VIA.cv;if(!cv)return;const g=cv.getContext('2d'),W=cv.width,H=cv.height;g.clearRect(0,0,W,H);g.fillStyle='#0d1320';g.fillRect(0,0,W,H);
  if(VIA.over){g.fillStyle='#9fb0c8';g.textAlign='center';g.font='13px system-ui,sans-serif';g.fillText(MT('Vista general: elija un nivel de la barra para ver su corte','Overview: choose a level in the bar to see its section'),W/2,H/2);g.textAlign='left';return;}
  const k=VIA.lv,sp=viaSpinal(k)&&VIA.yo==null;let cx0=0,cz0=-10,sc=3.3;
  if(sp){const M=viaMed(S);cx0=M.cx*1000;cz0=M.cz*1000;sc=19;}else{const v=VIA_VW[k]||VIA_VW[VIA.yo>1625?'cap':(VIA.yo>1605?'gen':(VIA.yo>1585?'pue':'puC'))]||[0,-8,6];cx0=v[0];cz0=v[1];sc=v[2];if(VIA.yo!=null&&VIA.yo!==VIA_LV.find(x=>x[0]===k)[4]){const v2=VIA.yo>1650?[0,-10,3.3]:VIA.yo>1618?[0,-6,3.6]:VIA.yo>1600?[-3,-8,7]:[0,-12,10];cx0=v2[0];cz0=v2[1];sc=v2[2];}}
  const cx=W/2,cy=H/2+4,X=x=>cx+(x*1000-cx0)*sc,Z=z=>cy-(z*1000-cz0)*sc;VIA.vw={cx0,cz0,sc,cx,cy};
  const ctx=sp?[]:viaCtxIds();const lines=[];
  const draw=(L,fill,stroke,lw)=>{g.beginPath();L.forEach((q,i)=>i?g.lineTo(X(q[0]),Z(q[1])):g.moveTo(X(q[0]),Z(q[1])));g.closePath();if(fill){g.fillStyle=fill;g.fill();}if(stroke){g.strokeStyle=stroke;g.lineWidth=lw||1;g.stroke();}};
  const cand=ctx.filter(id=>S[id]||S['#'+id]).map(id=>({id,c:CAT[id],A:(S[id]||[]).reduce((s,l)=>s+Math.abs(viaArea(l)),0)})).sort((a,b)=>b.A-a.A);
  for(const o of cand){const en=o.c[1];const wm=/White matter/.test(en),cb=/lobule|Culmen|Declive|Lingula|Flocculus|Tonsil|Nodule|Uvula|Pyramis|Folium|Tuber|Central lobule|Wing/.test(en);
    if(cb){const sg=S['#'+o.id]||[];g.strokeStyle='rgba(120,160,120,.5)';g.lineWidth=.8;g.beginPath();for(const q of sg){g.moveTo(X(q[0][0]),Z(q[0][1]));g.lineTo(X(q[1][0]),Z(q[1][1]));}g.stroke();continue;}
    if(!VIA_FILLOK.test(en)){if(VIA.y<(wm?1618:1600))continue;const sg=S['#'+o.id]||[];g.strokeStyle=wm?'rgba(110,125,160,.55)':'rgba(150,165,195,.28)';g.lineWidth=wm?1:.7;g.beginPath();for(const q of sg){g.moveTo(X(q[0][0]),Z(q[0][1]));g.lineTo(X(q[1][0]),Z(q[1][1]));}g.stroke();continue;}
    {const sg=S['#'+o.id]||[],hull=/^(Pons|Midbrain|Base of peduncle|Medulla oblongata)/.test(en);viaFillSegs(g,sg,viaFill(en),X,Z,H,hull);if(hull)continue;g.strokeStyle='rgba(170,185,215,.45)';g.lineWidth=.7;g.beginPath();for(const q of sg){g.moveTo(X(q[0][0]),Z(q[0][1]));g.lineTo(X(q[1][0]),Z(q[1][1]));}g.stroke();}}
  for(const p of VIA_CAPS()){const L=S[p.id];if(L)for(const l of L)draw(l,'rgba(148,163,184,.55)','#cbd5e1',1);}
  if(sp){for(const id of ['m1','m2']){const L=S[id];if(!L)continue;for(const l of L)draw(l,id==='m1'?'#d9d2bd':'#7d8594','#fff',id==='m1'?1.6:.8);}}
  const gr=VIA.grey||{tub:{},esp:{}};const lbl=[];
  /* tractos medulares de la vía */
  for(const e of viaEspinal(VIA.g)){const L=S[e.id];if(!L)continue;const gg=gr.esp[e.id],yy=VIA.y/1000;const apag=gg&&(gg.m==='all'||(gg.m==='above'&&yy>=gg.y-1e-7)||(gg.m==='below'&&yy<=gg.y+1e-7));const p=VIA.d.piezas.find(q=>q.via===e.key&&q.lado===e.orig);
    for(const l of L){draw(l,apag?'#6b7280':(p?p.color:'#f59e0b'),'rgba(10,14,24,.9)',.8);const c=viaCen(l);lbl.push({px:X(c[0]),py:Z(c[1]),t:viaEspNom(e),col:apag?'#9ca3af':(p?p.color:'#f59e0b'),izq:c[0]*1000<cx0});}}
  /* haces del encéfalo */
  if(!sp){for(const p of viaPiezas(VIA.g)){const L=S[p.id];if(!L)continue;const gp=gr.tub[p.id]||{};
    const cr=viaCruces(VIA.g,VIA.y).filter(c=>c.p===p);
    let first=true;for(const l of L){const c=viaCen(l);let bi=-1,bd=1e9;for(const q of cr){const d=Math.hypot(q.x/1000-c[0],q.z/1000-c[1]);if(d<bd){bd=d;bi=q.b;}}const lim=gp[bi],qq=cr.find(q=>q.b===bi);const apag=lim!==undefined&&!!qq&&(lim<0||qq.s>=lim-1e-9);
      draw(l,apag?'#6b7280':p.color,'rgba(10,14,24,.9)',.8);if(apag){g.save();g.clip();g.strokeStyle='rgba(255,255,255,.5)';g.lineWidth=1;for(let k2=-300;k2<700;k2+=5){g.beginPath();g.moveTo(k2,0);g.lineTo(k2-200,H);g.stroke();}g.restore();}
      if(first){first=false;lbl.push({px:X(c[0]),py:Z(c[1]),t:viaPiezaNom(p),col:apag?'#9ca3af':p.color,izq:c[0]*1000<cx0});}}}}
  /* región de la lesión */
  if(les){const L=VIA.les;g.save();g.strokeStyle='#fff';g.setLineDash([5,4]);g.lineWidth=1.6;g.fillStyle='rgba(255,255,255,.10)';
    if(L.f==='c'){g.beginPath();g.arc(X(L.cx*(L.espejo?-1:1)/1000),Z(L.cz/1000),L.r*sc,0,7);g.fill();g.stroke();}
    else if(L.f==='h'){const M=viaMed(S);const x=X(M.cx);g.beginPath();g.moveTo(x,Z(M.cz)-M.ap*500*sc-8);g.lineTo(x,Z(M.cz)+M.ap*500*sc+8);g.stroke();const w=M.ancho*500*sc+6,lx=VIA.lado==='D'?x-w:x;g.fillRect(lx,Z(M.cz)-M.ap*500*sc-6,w,M.ap*1000*sc+12);}
    else if(L.f==='cen'){const M=viaMed(S);g.beginPath();g.ellipse(X(M.cx),Z(M.cz),.3*M.ancho*1000*sc,.3*M.ap*1000*sc,0,0,7);g.stroke();}
    else if(L.f==='post'){const M=viaMed(S);g.strokeRect(X(M.cx)-.6*M.ancho*500*sc,Z(M.cz)+.3*M.ap*500*sc,1.2*M.ancho*500*sc,.7*M.ap*500*sc+6);}
    g.restore();}
  /* rótulos: derecha del paciente (x<0) a la izquierda de la imagen */
  const colW=Math.floor(W/2)-26;
  const col=(izq)=>{const it=lbl.filter(o=>o.izq===izq).sort((a,b)=>a.py-b.py);let last=-9;for(const o of it){o.ty=Math.max(o.py,last+15);last=o.ty;}const sh=Math.max(0,last-(H-24));for(const o of it)o.ty-=sh;
    for(const o of it){const tx=izq?5:W-5,ex=izq?5+Math.min(colW,148):W-5-Math.min(colW,148);g.strokeStyle=o.col;g.lineWidth=1;g.beginPath();g.moveTo(o.px,o.py);g.lineTo(ex,o.ty);g.stroke();
      g.fillStyle=o.col;g.beginPath();g.arc(o.px,o.py,2.5,0,7);g.fill();let fs=11.5;g.font=fs+'px system-ui,sans-serif';while(fs>8.5&&g.measureText(o.t).width>colW){fs-=.5;g.font=fs+'px system-ui,sans-serif';}
      g.fillStyle='#e5ecf6';g.textAlign=izq?'left':'right';g.fillText(o.t,tx,o.ty+4);}g.font='12px system-ui,sans-serif';};
  col(true);col(false);
  g.fillStyle='#9fb0c8';g.textAlign='center';g.font='11px system-ui,sans-serif';g.fillText(MT('Anterior','Anterior'),cx,10);g.fillText(MT('Posterior','Posterior'),cx,H-6);g.textAlign='left';g.fillText(MT('D (derecha del paciente)','R (patient\'s right)'),6,H-6);
  g.textAlign='right';g.fillStyle='#8fa0ba';g.fillText((VIA.y).toFixed(1)+' mm',W-6,H-6);g.textAlign='left';
  if(!lbl.length){g.fillStyle='#8fa0ba';g.textAlign='center';g.font='12px system-ui,sans-serif';g.fillText(MT('Esta vía no atraviesa este plano','This pathway does not cross this plane'),cx,cy);g.textAlign='left';}}
function viaEspNom(e){const N={n3421:['Fascículo grácil','Gracile fasciculus'],n3422:['Fascículo cuneiforme','Cuneate fasciculus'],n3429:['Corticoespinal lateral','Lateral corticospinal'],n3434:['Corticoespinal anterior','Anterior corticospinal'],n3435:['Espinotalámico anterior','Anterior spinothalamic'],n3436:['Espinotalámico lateral','Lateral spinothalamic'],n3438:['Espinocerebeloso posterior','Posterior spinocerebellar'],n3439:['Espinocerebeloso anterior','Anterior spinocerebellar']};const n=N[e.clave];return n?MT(n[0],n[1]):e.clave;}
const VIA_RN={'brazo':['brazo','arm'],'pierna':['pierna','leg'],'grácil':['grácil','gracile'],'cuneiforme':['cuneiforme','cuneate'],'lateral':['lateral','lateral'],'posterior':['posterior','posterior'],'anterior':['anterior','anterior'],'frontopontina':['frontopontina','frontopontine'],
 'temporal directa':['temporal directa','temporal, direct'],'temporal por el bucle de Meyer':['temporal, Meyer','temporal, Meyer'],'nasal directa':['nasal directa','nasal, direct'],'nasal por el bucle de Meyer':['nasal, Meyer','nasal, Meyer'],'cruzada (cuerpo trapezoide)':['cruzada','crossed'],'directa (mismo lado)':['directa','direct']};
function viaPiezaNom(p){const base={cs:['Corticoespinal','Corticospinal'],dcml:['Col. dorsal–lemnisco','Dorsal col.–lemniscus'],stt:['Espinotalámica','Spinothalamic'],vis:['Visual · ojo','Visual · eye'],aud:['Auditiva · oído','Auditory · ear'],'cer-eca':['Esp.cerebelosa ant.','Ant. spinocerebellar'],'cer-ecp':['Esp.cerebelosa post.','Post. spinocerebellar'],'cer-cpc':['Corticopontocerebelosa','Corticopontocerebellar']}[p.via];return MT(base[0],base[1])+' '+p.lado;}
function viaRamaNom(p,bi){const r=p.R[bi];const n=VIA_RN[r&&r.nombre];const base={cs:['Cortico-espinal','Cortico-spinal'],dcml:['Col. dorsal–lemnisco','Dorsal col.–lemniscus'],stt:['Espinotalámica','Spinothalamic'],vis:['Visual','Visual'],aud:['Auditiva','Auditory'],'cer-eca':['Esp.cerebelosa ant.','Ant. spinocerebellar'],'cer-ecp':['Esp.cerebelosa post.','Post. spinocerebellar'],'cer-cpc':['Corticopontocerebelosa','Corticopontocerebellar']}[p.via];
  return MT(base[0],base[1])+(n?' · '+MT(n[0],n[1]):'')+' '+p.lado;}
/* ───── texto del panel ───── */
function viaCutLabel(){if(!VIA.cutL)return;const l=VIA_LV.find(x=>x[0]===VIA.lv);VIA.cutL.el.textContent=(l?MT(l[1][0],l[1][1]):'')+' · '+VIA.y.toFixed(0)+' mm';}
function viaInfo(les){const el=document.getElementById('viaPanel');if(!el)return;const g=VIA.g,k=VIA.lv,l=VIA_LV.find(x=>x[0]===k);const sp=viaSpinal(k)&&VIA.yo==null;
  if(VIA.over){const R=VIA.d.rotulos[g]||[];el.querySelector('#viaInfo').innerHTML=`<p><b>${esc(MT(VIA_G[g].n[0],VIA_G[g].n[1]))}</b> · ${esc(MT('vista general','overview'))}</p><p>${esc(MT('Estaciones','Stations'))}: ${esc(R.map(r=>MT(r[0],r[1])).join(' → '))}.</p><p class="mm">${esc(MT('El pulso recorre la vía en el sentido de la conducción (velocidad didáctica, no fisiológica). Elija un nivel para ver su corte y una lesión para ver el déficit.','The pulse runs along the pathway in the direction of conduction (didactic speed, not physiological). Choose a level to see its section and a lesion to see the deficit.'))}</p>`;el.querySelector('#viaDef').hidden=true;return;}
  const T=(VIA_TX[g]||{})[sp?'med':k],cr=viaCruces(g,VIA.y);const hay=sp?viaEspinal(g).some(e=>VIA.S&&VIA.S[e.id]&&VIA.S[e.id].length):cr.length>0;
  
  let h=`<p><b>${esc(MT(VIA_G[g].n[0],VIA_G[g].n[1]))}</b> · ${esc(MT(l[1][0],l[1][1]))} <span class="mm">(y = ${VIA.y.toFixed(0)} mm${VIA.yo!=null?MT(' · plano de la lesión',' · lesion plane'):''})</span></p>`;
  if(T&&T[0]&&(hay||sp))h+=`<p>${esc(MT(T[0],T[1]))} <i>(${esc(T[2])})</i></p>`;
  else h+=`<p class="mm">${esc(MT('Esta vía no atraviesa este plano; mire los niveles marcados en la barra.','This pathway does not cross this plane; see the levels highlighted in the bar.'))}</p>`;
  const crr=VIA.d.piezas.filter(p=>VIA_G[g].k.includes(p.via));
  h+=`<p class="mm">${esc(MT('Velocidad del pulso didáctica, no fisiológica. Modelo esquemático: el recorrido sigue las piezas del atlas, pero la posición exacta de cada haz dentro de ellas es aproximada.','Pulse speed is didactic, not physiological. Schematic model: the course follows the atlas pieces, but the exact position of each bundle within them is approximate.'))}</p>`;
  el.querySelector('#viaInfo').innerHTML=h;
  /* déficit */
  const rows=viaDeficit(les),box=el.querySelector('#viaDef');
  if(!les){box.hidden=true;box.innerHTML='';return;}box.hidden=false;
  const L=VIA_PRE.find(p=>p[0]===VIA.preset);
  const lado=VIA.les.f==='c'?'':'';let t=`<b>${esc(L?MT(L[1],L[2]):MT('Lesión libre','Free lesion'))}</b>${VIA.les.f==='h'||VIA.les.espejo!==undefined?` · ${MT('lado','side')} ${VIA.lado==='D'?MT('derecho','right'):MT('izquierdo','left')}`:''}`;
  if(L)t+=` <i>(${esc(L[7])})</i>`;
  if(!rows.length)t+=`<p class="mm">${esc(MT('Ninguna de las vías mostradas pasa por la zona marcada en este corte.','None of the pathways shown passes through the marked zone in this section.'))}</p>`;
  else{const por={D:[],I:[],'*':[]};for(const r of rows)por[r.lado].push(r);const fila=(tt,a)=>a.length?`<li><b>${tt}</b>: ${a.map(r=>esc(MT(r.es,r.en))+(r.desde?` (${esc(MT('desde ','from '))}${esc(r.desde)})`:'')+` <i>[${esc(r.cita)}]</i>`).join('; ')}</li>`:'';
    t+=`<ul>${fila(MT('Lado derecho del cuerpo','Right side of the body'),por.D)}${fila(MT('Lado izquierdo del cuerpo','Left side of the body'),por.I)}${fila(MT('Conjunto','Overall'),por['*'])}</ul>`;
    if(VIA.les.f==='h')t+=`<p class="mm">${esc(MT('Cada vía se apaga en gris donde deja de recibir señal. El espinotalámico de la mitad lesionada lleva el dolor y la temperatura del lado contrario del cuerpo (ya cruzado).','Each pathway turns grey where it no longer receives signal. The spinothalamic tract of the lesioned half carries the pain and temperature of the opposite side of the body (already crossed).'))}</p>`;}
  box.innerHTML=t;}
/* ───── panel ───── */
function viaUI(){let el=document.getElementById('viaPanel');if(el)el.remove();el=document.createElement('div');el.id='viaPanel';
  el.innerHTML=`<div class="mh"><b>${MT('Vías nerviosas por niveles','Nerve pathways by levels')}</b><button type="button" class="mx" aria-label="${MT('Cerrar','Close')}">×</button></div>
  <div class="mrow"><select id="viaSel" aria-label="${MT('Vía','Pathway')}">${Object.keys(VIA_G).map(k=>`<option value="${k}">${esc(MT(VIA_G[k].n[0],VIA_G[k].n[1]))}</option>`).join('')}</select><button type="button" id="viaPl" aria-pressed="true">${MT('Pausa','Pause')}</button><button type="button" id="viaSw">${MT('Recorrer niveles','Sweep levels')}</button><button type="button" id="viaOv">${MT('Vista general','Overview')}</button></div>
  <div class="mrow" id="viaLv">${VIA_LV.map(l=>`<button type="button" data-k="${l[0]}" title="${esc(MT(l[1][0],l[1][1]))}">${esc(MT(l[2],l[3]))}</button>`).join('')}</div>
  <div id="viaDef" class="vdef" hidden></div>
  <canvas id="viaCv" width="520" height="300"></canvas>
  <div id="viaInfo"></div>
  <div class="mrow"><label>${MT('Lesión','Lesion')}: <select id="viaLes"></select></label><label id="viaLadoL">${MT('Lado','Side')}: <select id="viaLado"><option value="D">${MT('derecho','right')}</option><option value="I">${MT('izquierdo','left')}</option></select></label>
   <label>${MT('Radio','Radius')}: <select id="viaR"><option>2</option><option selected>4</option><option>8</option></select> mm</label></div>
  <small class="mnote">${MT('Toque el corte para colocar una lesión libre. Contenido educativo, pendiente de revisión profesional. Modelo didáctico.','Tap the section to place a free lesion. Educational content, pending professional review. Teaching model.')}</small>`;
  stage.appendChild(el);el.scrollTop=0;VIA.cv=el.querySelector('#viaCv');
  el.querySelector('.mx').onclick=viaClose;viaFillSel();
  const sel=el.querySelector('#viaSel');sel.value=VIA.g;sel.onchange=()=>viaGroup(sel.value);
  el.querySelectorAll('#viaLv [data-k]').forEach(b=>b.onclick=()=>{viaStop();VIA.preset='';viaLevel(b.dataset.k,true);viaMarcar();});
  el.querySelector('#viaOv').onclick=()=>viaOver();el.querySelector('#viaPl').onclick=()=>{VIA.pulso=VIA.pulso?0:1;viaPulso();};el.querySelector('#viaSw').onclick=()=>{if(VIA.sw)viaStop();else viaSweep();};
  el.querySelector('#viaLes').onchange=e=>viaPreset(e.target.value);el.querySelector('#viaLado').onchange=e=>{VIA.lado=e.target.value;if(VIA.preset)viaPreset(VIA.preset,true);else{if(VIA.les)VIA.les.espejo=VIA.lado==='I';viaRefresh();}};
  el.querySelector('#viaR').onchange=e=>{VIA.r=+e.target.value;};
  VIA.cv.onclick=ev=>viaClick(ev);viaMarcar();viaPulso();}
function viaFillSel(){const el=document.getElementById('viaPanel');if(!el)return;const s=el.querySelector('#viaLes');s.innerHTML=`<option value="">${MT('ninguna','none')}</option>`+VIA_PRE.filter(p=>p[3].includes(VIA.g)).map(p=>`<option value="${p[0]}">${esc(MT(p[1],p[2]))}</option>`).join('');s.value=VIA.preset||'';}
function viaMarcar(){const el=document.getElementById('viaPanel');if(!el)return;el.querySelectorAll('#viaLv [data-k]').forEach(b=>{const k=b.dataset.k,l=VIA_LV.find(x=>x[0]===k);const y=l[4]===null?VIA_G[VIA.g].cor:(typeof l[4]==='number'?l[4]:null);b.setAttribute('aria-pressed',String(k===VIA.lv&&VIA.yo==null&&!VIA.over));
    const pasa=typeof l[4]==='string'?viaEspinal(VIA.g).length>0:viaCruces(VIA.g,y).length>0;b.style.opacity=pasa?1:.45;});}
/* vista general: el recorrido completo, sin corte, con los rótulos de los núcleos y las decusaciones */
function viaOver(){if(!VIA.on)return;viaStop();VIA.over=true;VIA.yo=null;try{sectLocalOff();}catch(e){}const top=VIA.g==='vis'||VIA.g==='aud',rr=top?.5:.55,sh=matchMedia('(min-width:880px)').matches?.14*rr:0;orb.T.tgt.set(sh,top?1.61:1.6,top?-.02:-.01);orb.tgt.set(sh,top?1.61:1.6,top?-.02:-.01);orb.T.r=orb.r=top?.5:.55;orb.T.th=orb.th=top?0:-Math.PI/2;orb.T.ph=orb.ph=top?.12:1.45;VIA.y=1700;viaRefresh();const b=document.getElementById('viaOv');if(b)b.setAttribute('aria-pressed','true');DRAW.force=true;}
function viaGroup(g){if(!VIA.d||!VIA_G[g])return;viaStop();VIA.g=g;VIA.les=null;VIA.preset='';VIA.yo=null;viaScene();viaFillSel();viaMarcar();viaLevel(VIA.lv==='cor'?'cor':VIA.lv,false);const sel=document.querySelector('#viaSel');if(sel)sel.value=g;viaPulso();}
/* lesión predefinida (o la repite con otro lado) */
function viaPreset(cl,keep){if(!cl){VIA.les=null;VIA.preset='';viaLevel(VIA.lv,false);return;}const P=VIA_PRE.find(p=>p[0]===cl);if(!P)return;VIA.preset=cl;{const q=document.querySelector('#viaLes');if(q)q.value=cl;}
  if(!keep&&P[6][0]==='h'||P[6][0]==='cen'||P[6][0]==='post'){}
  const f=P[6];VIA.les={f:f[0]==='c'?'c':f[0],cx:f[1],cz:f[2],r:f[3],espejo:VIA.lado==='I'};
  const lv=P[4],yo=P[5];viaLevel(lv,true,yo==null?null:yo);viaMarcar();}
function viaClick(ev){if(!VIA.vw)return;const r=VIA.cv.getBoundingClientRect(),X=(ev.clientX-r.left)/r.width*VIA.cv.width,Y=(ev.clientY-r.top)/r.height*VIA.cv.height;const v=VIA.vw;
  const x=(X-v.cx)/v.sc+v.cx0,z=-(Y-v.cy)/v.sc+v.cz0;VIA.preset='';VIA.les={f:'c',cx:x,cz:z,r:VIA.r,espejo:false};const s=document.querySelector('#viaLes');if(s)s.value='';viaRefresh();}
/* ───── rótulos 3D (sobre un vértice de su pieza, lo más cercano a la cámara; ocultos si quedan por encima del corte) ───── */
function viaLabels(){removeLabels('via');VIA.lab=[];const R=VIA.d.rotulos[VIA.g]||[];const piezas=viaPiezas(VIA.g);
  for(const [es,en,p] of R){for(const lado of [1,-1]){if(Math.abs(p[0])<1&&lado===-1)continue;const q=new V3(p[0]*lado/1000,p[1]/1000,p[2]/1000);let cand=null;
    const L=addLabel(MT(es,en),()=>{if(!VIA.on)return null;if(!VIA.over&&Math.abs(q.y*1000-VIA.y)>4)return null;if(!cand)cand=viaCand(q,piezas);return viaAncla(q,cand);},'vial','via');VIA.lab.push(L);}}
  VIA.cutL=addLabel('',()=>{if(!VIA.on||VIA.over)return null;const y=VIA.y/1000;if(viaSpinal(VIA.lv)&&VIA.yo==null){const e=medEje(y);return new V3(e[0],y,e[1]-.007);}return new V3(0,y,(VIA_VW[VIA.lv]||[0,-10])[1]/1000-.07);},'vial viac','via');VIA.cutOn=true;}
function viaVerts(m){m.updateMatrixWorld(true);const P=m.geometry.attributes.position.array,e=m.matrixWorld.elements,a=new Float32Array(P.length);for(let i=0;i<P.length;i+=3){const x=P[i],y=P[i+1],z=P[i+2];a[i]=e[0]*x+e[4]*y+e[8]*z+e[12];a[i+1]=e[1]*x+e[5]*y+e[9]*z+e[13];a[i+2]=e[2]*x+e[6]*y+e[10]*z+e[14];}return a;}
/* vértices de los haces a menos de 2,2 mm del punto del rótulo (se calcula una vez) */
function viaCand(q,piezas){const out=[];for(const p of piezas){const m=byId[p.id];if(!m)continue;if(!m.userData.viaV)m.userData.viaV=viaVerts(m);const V=m.userData.viaV;for(let i=0;i<V.length;i+=3)if((V[i]-q.x)**2+(V[i+1]-q.y)**2+(V[i+2]-q.z)**2<4.84e-6)out.push(V[i],V[i+1],V[i+2]);}return out;}
function viaAncla(q,C){if(!C.length)return q;const cam=camera.position;let bi=0,bd=1e9;for(let i=0;i<C.length;i+=3){const d=(C[i]-cam.x)**2+(C[i+1]-cam.y)**2+(C[i+2]-cam.z)**2;if(d<bd){bd=d;bi=i;}}return new V3(C[bi],C[bi+1],C[bi+2]);}
/* ───── pulso animado y recorrido de niveles ───── */
function viaPulso(){const b=document.getElementById('viaPl');if(b){b.setAttribute('aria-pressed',String(!!VIA.pulso));b.textContent=VIA.pulso?MT('Pausa','Pause'):MT('Pulso','Pulse');}
  cancelAnimationFrame(VIA.raf);if(!VIA.pulso){VIA.tau=null;if(VIA.on)viaTinte(VIA.res,null);return;}VIA.t0=performance.now();
  const tick=now=>{if(!VIA.on||!VIA.pulso)return;const dt=(now-VIA.t0)/9000,tau=dt%1.25;VIA.tau=tau>1?null:tau;if(now-(VIA.lastT||0)>45){VIA.lastT=now;viaTinte(VIA.res,VIA.tau);}VIA.raf=requestAnimationFrame(tick);};VIA.raf=requestAnimationFrame(tick);}
function viaSweep(){VIA.sw=1;const b=document.getElementById('viaSw');if(b){b.setAttribute('aria-pressed','true');b.textContent=MT('Parar','Stop');}
  const ord=VIA_LV.map(l=>l[0]);let i=0;VIA.preset='';VIA.les=null;const step=()=>{if(!VIA.sw||!VIA.on)return;if(i>=ord.length){viaStop();return;}viaLevel(ord[i],i===0);viaMarcar();i++;VIA.swT=setTimeout(step,1700);};step();}
function viaStop(){if(!VIA.sw)return;VIA.sw=0;clearTimeout(VIA.swT);const b=document.getElementById('viaSw');if(b){b.setAttribute('aria-pressed','false');b.textContent=MT('Recorrer niveles','Sweep levels');}}
function viaLinkTxt(){const b=document.querySelector('.vialink');if(b)b.innerHTML=`🧭 ${esc(MT('Vías nerviosas por niveles','Nerve pathways by levels'))}<span>${esc(MT('corticoespinal, sensitivas, visual, auditiva, cerebelosas','corticospinal, sensory, visual, auditory, cerebellar'))} →</span>`;}
/* ◆ fin de las vías nerviosas por niveles */
