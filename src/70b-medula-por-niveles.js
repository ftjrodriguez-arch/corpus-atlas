/* ◆ médula espinal por niveles (B11.7) */
/* ───── Médula espinal por niveles (data/medula.glb + data/medula.json; tools/medula). Piezas nuevas m1–m36 en la capa «nervioso_central»:
   blanca, gris, conducto, asta lateral y 16 tractos por lado, cada uno un sólido a lo largo del eje del conducto con el contorno de la lámina
   de Z-Anatomy (n3420–n3447) llevado a cada nivel. El corte es el de siempre (sectLocal → clipArr + tapa); la ventana 2D se calcula de las mismas
   mallas (corte del plano horizontal), así que lo que se ve ahí es lo que se corta en 3D. Citas: PRO = Prometheus (p. impresa), LAT = Latarjet
   (pág. PDF). Todo el contenido clínico: pendiente de revisión profesional; «[sin confirmar]» = sin cita en los libros consultados. ───── */
var MED={on:false,p:null,d:null,geo:null,ids:[],lv:14,les:'',lado:'der',sw:0,saved:null,vert:null,lab:[],cv:null,hit:null};
const MT=(es,en)=>LANG==='es'?es:en;
const MED_GC=lin('#6b7280');/* gris de las vías interrumpidas (también en la tapa del corte: capRow) */
const MED_VERT=/^(Vertebra [CTL]\d+|Atlas \(C1\)|Axis \(C2\)|Sacrum|Coccyx)$/;
/* PRO p. 395 (tabla C): segmento → cuerpo vertebral / apófisis espinosa. LAT pág. PDF 149: L1 ↔ espinosa de T10, S1 ↔ T12 */
const MED_PRO={8:['borde inferior de C6 / superior de C7','C6'],14:['T5','T4'],20:['T10','T9'],25:['T11','T10'],26:['T12','T12'],31:['L1','']};
const MED_ASC=['n3421','n3422','n3435','n3436','n3437','n3438','n3439','n3447'],MED_DES=['n3429','n3434','n3430','n3431','n3433','n3432','n3424','n3440'];
/* tracto → [signo si se corta, lado del signo: 'ip' = mismo lado del tracto, 'co' = lado contrario, cita] */
const MED_SIG={
 n3421:[['Pérdida de propiocepción consciente, vibración y discriminación de dos puntos (pierna)','Loss of conscious proprioception, vibration and two-point discrimination (leg)'],'ip','PRO pp. 404–405, 471'],
 n3422:[['Pérdida de propiocepción consciente y vibración (brazo)','Loss of conscious proprioception and vibration (arm)'],'ip','PRO pp. 404–405'],
 n3429:[['Parálisis espástica por debajo de la lesión','Spastic paralysis below the lesion'],'ip','PRO pp. 408, 473'],
 n3434:[['Sin signo propio: se lesiona junto con el lateral','No sign of its own: it is damaged together with the lateral tract'],'ip','PRO p. 410'],
 n3435:[['Pérdida de tacto grueso (no se detecta por separado)','Loss of crude touch (not detected on its own)'],'co','PRO pp. 403, 473'],
 n3436:[['Pérdida de dolor y temperatura desde el nivel de la lesión','Loss of pain and temperature starting at the level of the lesion'],'co','PRO pp. 403, 473'],
 asta:[['Disfunción simpática ipsilateral (sudoración y vasomotora)','Ipsilateral sympathetic dysfunction (sweating and vasomotor)'],'ip','PRO pp. 397, 472'],
 n3438:[['Ataxia (espinocerebeloso posterior: propiocepción inconsciente)','Ataxia (posterior spinocerebellar: unconscious proprioception)'],'ip','PRO pp. 406, 473'],
 n3439:[['Ataxia (espinocerebeloso anterior, solo parcialmente ipsilateral)','Ataxia (anterior spinocerebellar, only partly ipsilateral)'],'ip','PRO pp. 406–407, 473']};
/* signos que no se listan en cada lesión (síndrome medular anterior: cuadro «sin confirmar»; centromedular: solo dolor y temperatura) */
const MED_SKIP={ant:['n3435','n3438','n3439'],cen:['n3435']};
/* nombres cortos para la ventana 2D [es, en] */
const MED_CORTO={n3421:['Fascículo grácil','Gracile fasciculus'],n3422:['Fascículo cuneiforme','Cuneate fasciculus'],n3429:['Corticoespinal lateral','Lateral corticospinal'],n3434:['Corticoespinal anterior','Anterior corticospinal'],n3430:['Rubroespinal','Rubrospinal'],n3431:['Reticuloespinal lateral','Lateral reticulospinal'],n3433:['Reticuloespinal medial','Medial reticulospinal'],n3432:['Vestibuloespinal lateral','Lateral vestibulospinal'],n3424:['Vestibuloespinal medial','Medial vestibulospinal'],n3440:['Tectoespinal','Tectospinal'],n3447:['Espinotectal','Spinotectal'],n3435:['Espinotalámico anterior','Anterior spinothalamic'],n3436:['Espinotalámico lateral','Lateral spinothalamic'],n3437:['Posterolateral (Lissauer)','Posterolateral (Lissauer)'],n3438:['Espinocerebeloso posterior','Posterior spinocerebellar'],n3439:['Espinocerebeloso anterior','Anterior spinocerebellar']};
const MED_LES={
 bs:['Hemisección (Brown-Séquard)','Hemisection (Brown-Séquard)','PRO p. 473 (E)'],
 ant:['Síndrome medular anterior (arteria espinal anterior)','Anterior cord syndrome (anterior spinal artery)','PRO p. 415 (territorio); cuadro clínico [sin confirmar]'],
 cen:['Síndrome centromedular / siringomielia','Central cord syndrome / syringomyelia','PRO pp. 470–471 (E)'],
 post:['Síndrome de los cordones posteriores','Posterior column syndrome','PRO pp. 471, 473 (D)']};
/* PRO p. 474 (tabla de Rohkamm): déficit según el nivel */
const MED_ALT=[[1,3,'Tetraplejía; parálisis respiratoria (el frénico sale de C4); pérdida sensitiva desde el occipital y la mandíbula','Tetraplegia; respiratory paralysis (the phrenic nerve exits at C4); sensory loss from the occiput and jaw border'],
 [4,5,'Tetraplejía; respiración solo diafragmática; pérdida sensitiva desde la clavícula y los hombros','Tetraplegia; diaphragmatic breathing only; sensory loss from the clavicle and shoulders'],
 [6,8,'Tetraplejía; respiración diafragmática; espasticidad; pérdida sensitiva en los brazos salvo los hombros','Tetraplegia; diaphragmatic breathing; spasticity; sensory loss in the arms except the shoulders'],
 [9,13,'Paraplejía; menos volumen respiratorio; vejiga e intestino solo reflejos','Paraplegia; reduced respiratory volume; bladder and bowel reflex only'],
 [14,18,'Paraplejía con espasticidad; pérdida sensitiva desde la altura del dermatoma','Paraplegia with spasticity; sensory loss from the level of the dermatome'],
 [19,23,'Paraplejía; pérdida desde la ingle o la cara anterior del muslo (T11–L3)','Paraplegia; loss from the groin or anterior thigh (T11–L3)'],
 [24,27,'Paraplejía distal, parálisis flácida de vejiga e intestino, sin erección: síndrome del epicono (L4–S2)','Distal paraplegia, flaccid bladder and bowel, no erection: epiconus syndrome (L4–S2)'],
 [28,31,'Cono medular (S3 y por debajo): sin pérdidas motoras en las piernas; pérdida perianal y de la cara medial del muslo; trastorno vegetativo','Conus medullaris (S3 and below): no leg motor loss; perianal and medial-thigh sensory loss; autonomic disorder']];
function medNom(c){return (LANG==='es'?c.es:c.en).replace(/ \((por niveles|by level)\)$/,'').replace(/ \(([^()]*)(, by level|, por niveles)\)$/,' ($1)');}
function medY(lv){const S=MED.d.seg,i=Math.max(1,Math.min(31,lv)),a=Math.floor(i),b=Math.min(31,a+1);return S[a-1].yc+(S[b-1].yc-S[a-1].yc)*(i-a);}
function medEje(y){const E=MED.d.eje;let k=0;while(k<E.length-2&&E[k+1][0]<y)k++;const a=E[k],b=E[k+1],t=Math.max(0,Math.min(1,(y-a[0])/(b[0]-a[0])));return [a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t];}
/* pendiente dz/dy del eje del conducto a la altura y (las filas de corte de cada pieza son perpendiculares al eje) */
function medEjeD(y){const E=MED.d.eje;let k=0;while(k<E.length-2&&E[k+1][0]<y)k++;return (E[k+1][2]-E[k][2])/(E[k+1][0]-E[k][0]);}
/* altura de la fila de corte de cada vértice (caché por pieza): la fila es perpendicular al eje, así que y = yfila − (dz)(a) y z = zc + a */
function medYr(m){const u=m.userData;if(u.medYr)return u.medYr;const g=m.geometry,P=g.attributes.position.array,n=P.length/3,a=new Float32Array(n);m.updateMatrixWorld(true);const E=m.matrixWorld.elements;
  for(let i=0;i<n;i++){const x=P[i*3],y=P[i*3+1],z=P[i*3+2],wy=E[1]*x+E[5]*y+E[9]*z+E[13],wz=E[2]*x+E[6]*y+E[10]*z+E[14];let yr=wy;for(let k=0;k<4;k++){const e=medEje(yr);yr=wy+medEjeD(yr)*(wz-e[1]);}a[i]=yr;}
  u.medYr=a;return a;}
/* pinta de gris solo el tramo (segmento del corte) de una pieza: las filas de cada frontera de segmento están duplicadas a 0,05 mm (tools/medula/construir.py), así que el borde es nítido */
function medTramo(m,seg,on){const u=m.userData,t=m.geometry.attributes.vtint;if(!t)return;if(!on&&!u.medG)return;const a=t.array,n=a.length/4;
  if(on){const yr=medYr(m),y0=seg.i===1?seg.y0+1e-4:seg.y0-2.5e-5,y1=seg.y1-5e-6;for(let i=0;i<n;i++){const d=yr[i]<=y0&&yr[i]>=y1;a[i*4]=d?107:0;a[i*4+1]=d?114:0;a[i*4+2]=d?128:0;a[i*4+3]=d?255:0;}}
  else a.fill(0);
  t.needsUpdate=true;u.medG=!!on;}
function medData(){if(MED.p)return MED.p;
  MED.p=Promise.all([fetch('data/medula.json').then(r=>{if(!r.ok)throw 0;return r.json();}),fetch('data/medula.glb').then(r=>{if(!r.ok)throw 0;return r.arrayBuffer();}).then(b=>new Promise((res,rej)=>loader.parse(b,'',res,rej)))])
   .then(([d,g])=>{MED.d=d;const G={};g.scene.traverse(o=>{if(!o.isMesh||!o.geometry.index)return;const id=CAT[o.name]?o.name:(o.parent&&CAT[o.parent.name]?o.parent.name:null);if(!id)return;const geo=o.geometry;
      setVattr(geo,null);geo.computeVertexNormals();geo.computeBoundingSphere();geo.userData.hr=true;G[id]=geo;});MED.geo=G;MED.ids=Object.keys(G);}).catch(e=>{console.warn('MED',e);MED.p=null;});return MED.p;}
function medBuild(){const s=SYS.nervioso_central;if(!MED.geo||!s||s.state!=='loaded'||!s.group)return false;let ch=false;
  for(const id of MED.ids){if(byId[id])continue;const c=entry(id);if(!c)continue;const m=new THREE.Mesh(MED.geo[id],matFor('nervioso_central',c.ins,''));m.userData={c,sys:'nervioso_central',state:'',nuevo:true};m.userData.medp=true;/* sin applyTint: el tinte por tejido lavaba el color propio de cada tracto en la tapa del corte */s.group.add(m);meshes.push(m);byId[id]=m;ch=true;}
  if(ch){s.count=s.group.children.length;try{renderSysList();}catch(e){}}return true;}
function medOpen(){if(MED.on){medFront();return;}
  try{if(typeof VIA!=='undefined'&&VIA.on)viaClose();}catch(e){}
  try{if(typeof PCR!=='undefined'&&PCR.on)pcrClose();}catch(e){}
  try{if(typeof ENC!=='undefined'&&ENC.on)encClose();}catch(e){}try{if(typeof VIS!=='undefined'&&VIS.on)visClose();}catch(e){}try{if(typeof CAL!=='undefined'&&CAL.on)calClose();}catch(e){}try{if(typeof amStop==='function')amStop();}catch(e){}
  MED.on=true;document.body.classList.add('medon');if(isPhone()){MED.sheet0=sheetState;setSheet('mini');}/* teléfono: la hoja inferior baja a su barra para no tapar la ventana 2D ni el selector */
  MED.saved={sys:Object.fromEntries(Object.keys(SYS).map(k=>[k,{on:SYS[k].on,op:SYS[k].op}])),iso:[isoSet,isoOnly],hid:new Set(hiddenIds),sel:selected&&selected.m};
  const p=medData();SYS.nervioso_central.on=true;SYS.oseo.on=true;const l=loadSys('nervioso_central');
  Promise.all([p,Promise.resolve(l),Promise.resolve(loadSys('oseo'))]).then(()=>{if(!MED.on)return;if(!MED.d){toast(MT('No se pudo cargar la médula por niveles','Could not load the spinal cord by levels'));medClose();return;}
    medBuild();medScene();medUI();medLevel(MED.lv,true);try{viewOffset();}catch(e){}});}
function medFront(){const el=document.getElementById('medPanel');if(el)el.hidden=false;}
/* capa: columna en fantasma, médula opaca y de colores; se esconden la lámina antigua de Z-Anatomy (24,6 mm, solo un nivel), los segmentos de la mujer y el resto del sistema nervioso */
function medScene(){select&&select(null);
  const ids=new Set(MED.ids);for(const m of meshes){const c=m.userData.c;if(c&&m.userData.sys==='oseo'&&MED_VERT.test(c.en))ids.add(c.id);}
  MED.vert=meshes.filter(m=>m.userData.c&&m.userData.sys==='oseo'&&/^(Vertebra [CTL]\d+|Atlas \(C1\)|Axis \(C2\))$/.test(m.userData.c.en)).map(m=>{m.updateMatrixWorld(true);const b=new THREE.Box3().setFromObject(m);return {n:m.userData.c.en.replace(/^Vertebra |^Atlas \(|^Axis \(|\)$/g,''),y:(b.min.y+b.max.y)/2,y0:b.min.y,y1:b.max.y};});
  for(const k in SYS){SYS[k].on=(k==='nervioso_central'||k==='oseo');SYS[k].op=k==='oseo'?.3:1;}
  isoOnly=true;isoSet=ids;hiddenIds.clear();
  for(const m of meshes){const c=m.userData.c;if(c&&/^n34(2\d|3\d|4[0-7])$/.test(c.id))hiddenIds.add(c.id);if(c&&/^f3(5\d|6\d|7[0-8])$/.test(c.id))hiddenIds.add(c.id);}
  const col={m1:'#e8e2d0',m2:'#7d8594',m3:'#38bdf8',m4:'#4b5563'};
  for(const p of MED.d.piezas){const m=byId[p.id];if(!m)continue;const h=col[p.id]||p.color;m.userData.ex='mc'+h.slice(1);refreshState(m);}
  applySystems();try{renderSysList();}catch(e){}medLabels();}
/* rótulos 3D: junto a la médula, a su derecha (la del paciente), con el texto hacia fuera de la pieza (clase medl) para no tapar el corte.
   Vista general: un rótulo por nivel. Con el corte, mirando desde arriba, los rótulos de niveles lejanos caen encima de la médula: solo queda uno, a la altura del plano de corte y detrás de su borde posterior (fuera de la cara de corte),
   con el nivel y, si procede, la intumescencia o el cono. */
const MED_ZONAS=[[5,9,'Intumescencia cervical','Cervical enlargement'],[21,27,'Intumescencia lumbar','Lumbar enlargement'],[30,31,'Cono medular','Conus medullaris']];
function medZona(i){const z=MED_ZONAS.find(q=>i>=q[0]&&i<=q[1]);return z?MT(z[2],z[3]):'';}
function medLabels(){removeLabels('med');MED.lab=[];
  const pos=(y,dx)=>{const e=medEje(y),S=MED.d.seg,i=S.findIndex(s=>y<=s.y0&&y>=s.y1)+1||1,w=S[i-1].w/2000;return new V3(e[0]-(dx||1)*w-.0035,y,e[1]);};
  const add=(t,y)=>{const L=addLabel(t,()=>MED.on&&MED.over?pos(y):null,'medl','med');MED.lab.push(L);return L;};
  const S=MED.d.seg;for(const n of ['C1','C5','T1','T6','T12','L1','L4','S1','Co1']){const s=S.find(x=>x.n===n);if(s)add(n,s.yc);}
  add(MT('Intumescencia cervical','Cervical enlargement'),S[6].yc);add(MT('Intumescencia lumbar','Lumbar enlargement'),S[23].yc);add(MT('Cono medular','Conus medullaris'),S[30].y1+.002);
  MED.cutL=addLabel('',()=>{if(!MED.on||MED.over||!MED.d)return null;const y=medY(MED.lv),e=medEje(y),S=MED.d.seg,i=S.findIndex(s=>y<=s.y0&&y>=s.y1)+1||1;return new V3(e[0],y,e[1]-S[i-1].ap/2000-.004);},'medl medc','med');}
function medCutTxt(){if(!MED.cutL)return;const i=Math.round(MED.lv),s=MED.d.seg[i-1],z=medZona(i);MED.cutL.el.textContent=s.n+(z?' · '+z:'');}
function medClose(){if(!MED.on)return;MED.on=false;sw_stop();const s=MED.saved;MED.saved=null;
  try{sectLocalOff();}catch(e){}removeLabels('med');MED.lab=[];MED.cutL=null;
  if(s){for(const k in s.sys)if(SYS[k]){SYS[k].on=s.sys[k].on;SYS[k].op=s.sys[k].op;}isoSet=s.iso[0];isoOnly=s.iso[1];hiddenIds.clear();s.hid.forEach(x=>hiddenIds.add(x));}
  for(const id of MED.ids){const m=byId[id];if(m){medTramo(m,null,false);m.userData.ex='';refreshState(m);}}document.body.classList.remove('medon');if(MED.sheet0){setSheet(MED.sheet0);MED.sheet0=null;}
  const el=document.getElementById('medPanel');if(el)el.remove();MED.cv=null;MED.les='';applySystems();try{renderSysList();}catch(e){}try{setView('reset');}catch(e){}DRAW.force=true;}
/* teléfono: el panel ocupa la parte baja y la escena 3D se centra en el hueco de arriba (viewOffset, en 31-idiomas-e-interfaz.js) */
function medOff(r){if(!MED||!MED.on||!isPhone())return 0;const el=document.getElementById('medPanel');if(!el)return 0;const q=el.getBoundingClientRect();return Math.max(0,(r.bottom-q.top)/2);}
/* ───── corte en 2D: el plano horizontal a la altura Y cortado en las mallas (mismas que ve el 3D) ───── */
function medSlice(Y){const out={};Y+=1e-6;for(const id of MED.ids){const m=byId[id];if(!m)continue;const g=m.geometry,P=g.attributes.position.array,I=g.index.array;m.updateMatrixWorld(true);
    const W=m.userData.mw||(m.userData.mw=(()=>{const e=m.matrixWorld.elements,a=new Float32Array(P.length);for(let i=0;i<P.length;i+=3){const x=P[i],y=P[i+1],z=P[i+2];a[i]=e[0]*x+e[4]*y+e[8]*z+e[12];a[i+1]=e[1]*x+e[5]*y+e[9]*z+e[13];a[i+2]=e[2]*x+e[6]*y+e[10]*z+e[14];}return a;})());
    const segs=[];for(let t=0;t<I.length;t+=3){const a=I[t]*3,b=I[t+1]*3,c=I[t+2]*3,ya=W[a+1]-Y,yb=W[b+1]-Y,yc=W[c+1]-Y;if(ya>0===yb>0&&yb>0===yc>0)continue;const q=[];
      for(const [u,v,yu,yv] of [[a,b,ya,yb],[b,c,yb,yc],[c,a,yc,ya]])if(yu>0!==yv>0){const f=yu/(yu-yv);q.push([W[u]+(W[v]-W[u])*f,W[u+2]+(W[v+2]-W[u+2])*f]);}
      if(q.length===2)segs.push(q);}
    if(!segs.length)continue;const K=p=>Math.round(p[0]*2e5)+','+Math.round(p[1]*2e5),M=new Map();segs.forEach((s,i)=>{for(const e of s){const k=K(e);(M.get(k)||M.set(k,[]).get(k)).push(i);}});
    const used=new Uint8Array(segs.length),loops=[];for(let i=0;i<segs.length;i++){if(used[i])continue;used[i]=1;const L=[segs[i][0],segs[i][1]];let end=segs[i][1],g2=0;
      while(g2++<5000){const nx=(M.get(K(end))||[]).find(j=>!used[j]);if(nx==null)break;used[nx]=1;const s=segs[nx],o=K(s[0])===K(end)?s[1]:s[0];L.push(o);end=o;}
      if(L.length>=4)loops.push(L);}
    out[id]=loops;}
  return out;}
const medArea=L=>{let s=0;for(let i=0;i<L.length;i++){const a=L[i],b=L[(i+1)%L.length];s+=a[0]*b[1]-b[0]*a[1];}return s/2;};
const medCen=L=>{let x=0,z=0;for(const p of L){x+=p[0];z+=p[1];}return [x/L.length,z/L.length];};
function medIn(L,x,z){let c=false;for(let i=0,j=L.length-1;i<L.length;j=i++)if((L[i][1]>z)!==(L[j][1]>z)&&x<(L[j][0]-L[i][0])*(z-L[i][1])/(L[j][1]-L[i][1])+L[i][0])c=!c;return c;}
/* área de la unión de lazos por rejilla (0,05 mm): la gris está hecha de piezas que se tocan y se solapan un poco */
function medAreaU(loops,x0,z0,x1,z1){const h=1e-4;let n=0;for(let x=x0;x<x1;x+=h)for(let z=z0;z<z1;z+=h)for(const L of loops)if(medIn(L,x,z)){n++;break;}return n*h*h*1e6;}
function medMedidas(Y){const S=medSlice(Y),bl=(S.m1||[])[0];if(!bl)return null;let x0=1e9,x1=-1e9,z0=1e9,z1=-1e9;for(const p of bl){x0=Math.min(x0,p[0]);x1=Math.max(x1,p[0]);z0=Math.min(z0,p[1]);z1=Math.max(z1,p[1]);}
  const tot=Math.abs(medArea(bl))*1e6,gr=medAreaU(S.m2||[],x0,z0,x1,z1);const pres=MED.ids.filter(id=>S[id]&&S[id].length&&MED.d.piezas.find(p=>p.id===id).clave.startsWith('n')).map(id=>MED.d.piezas.find(p=>p.id===id).clave);
  return {S,total:tot,gris:gr,razon:gr/tot,ancho:(x1-x0)*1000,ap:(z1-z0)*1000,cx:(x0+x1)/2,cz:(z0+z1)/2,asta:!!(S.m4&&S.m4.length),tractos:[...new Set(pres)]};}
/* región de la lesión en mm del plano del corte (u a la izquierda del paciente, a hacia delante), con el ancho y la profundidad de la blanca */
function medRegion(k,W,A,lado){const hw=W/2,ha=A/2;
  if(k==='bs')return (u,a)=>lado==='der'?u<0:u>0;
  if(k==='ant')return (u,a)=>a>-ha/3;
  if(k==='cen')return (u,a)=>(u/(.3*W))**2+(a/(.3*A))**2<1;
  if(k==='post')return (u,a)=>a<-.3*ha&&Math.abs(u)<.6*hw;
  return null;}
function medLesion(M){if(!MED.les||!M)return null;const f=medRegion(MED.les,M.ancho,M.ap,MED.lado);if(!f)return null;
  const afect=[],lz=new Map();
  if(MED.les==='cen'){/* centromedular: solo los espinotalámicos (anterior y lateral), los que cruzan por delante del canal, en los dos lados */
    for(const p of MED.d.piezas)if((p.clave==='n3435'||p.clave==='n3436')&&M.S[p.id]&&M.S[p.id].length){afect.push(p.id);lz.set(p.id,M.S[p.id].map((l,k)=>[k,p.lado==='derecho'?'der':'izq']));}
    return {f,afect,lz};}
  for(const p of MED.d.piezas){const L=M.S[p.id];if(!L||!L.length||!(p.clave[0]==='n'||p.clave==='asta'))continue;
    L.forEach((l,k)=>{const n=l.length;let dentro=0;for(const q of l)if(f((q[0]-M.cx)*1000,(q[1]-M.cz)*1000))dentro++;if(dentro/n>=.6){if(!afect.includes(p.id))afect.push(p.id);(lz.get(p.id)||lz.set(p.id,[]).get(p.id)).push([k,medCen(l)[0]<M.cx?'der':'izq']);}});}
  return {f,afect,lz};}
/* signos por lado del cuerpo: lado = 'der' | 'izq' (lado del paciente; x < 0 es el derecho) */
function medSignos(les){const S={der:new Set(),izq:new Set()},cita=new Set();
  for(const id of les.afect){const p=MED.d.piezas.find(x=>x.id===id),sg=MED_SIG[p.clave];if(!sg)continue;
    if((MED_SKIP[MED.les]||[]).includes(p.clave))continue;
    for(const lt of (p.lado?[p.lado==='derecho'?'der':'izq']:[...new Set(les.lz.get(id).map(z=>z[1]))])){const cuerpo=sg[1]==='ip'?lt:(lt==='der'?'izq':'der');S[cuerpo].add(MT(sg[0][0],sg[0][1]));cita.add(sg[2]);}}
  const i=Math.round(MED.lv);if(MED.d.seg[i-1]){const lat=MED.d.seg[i-1].n;}
  return {S,cita:[...cita]};}
function medColor(M,id){return MED.d.piezas.find(p=>p.id===id).color;}
/* ───── dibujo del corte ───── */
function medDraw(M){const cv=MED.cv;if(!cv||!M)return;const g=cv.getContext('2d'),W=cv.width,H=cv.height,sc=13;g.clearRect(0,0,W,H);g.fillStyle='#0d1320';g.fillRect(0,0,W,H);
  const cx=W/2,cy=H/2+4,X=x=>cx+(x-M.cx)*1000*sc,Z=z=>cy-(z-M.cz)*1000*sc;
  const les=medLesion(M),af=new Set(les?les.afect:[]);
  const orden=['m1','m2','m3','m4'];const resto=MED.d.piezas.filter(p=>!orden.includes(p.id)&&M.S[p.id]&&M.S[p.id].length).sort((a,b)=>M.S[b.id].reduce((s,l)=>s+Math.abs(medArea(l)),0)-M.S[a.id].reduce((s,l)=>s+Math.abs(medArea(l)),0)).map(p=>p.id);
  for(const id of [...orden,...resto]){const Ls=M.S[id];if(!Ls)continue;const p=MED.d.piezas.find(x=>x.id===id),lzA=les&&les.lz.get(id);
    g.strokeStyle=id==='m1'?'#fff':'rgba(10,14,24,.9)';g.lineWidth=id==='m1'?1.6:.8;
    Ls.forEach((l,k)=>{const gris=!!(lzA&&lzA.some(z=>z[0]===k));g.fillStyle=gris?'#4b5563':(id==='m1'?'#d9d2bd':id==='m2'?'#7d8594':id==='m4'?'#4b5563':p.color);g.beginPath();l.forEach((q,i)=>i?g.lineTo(X(q[0]),Z(q[1])):g.moveTo(X(q[0]),Z(q[1])));g.closePath();g.fill();g.stroke();
      if(gris){g.save();g.clip();g.strokeStyle='rgba(255,255,255,.55)';g.lineWidth=1;for(let k=-300;k<300;k+=5){g.beginPath();g.moveTo(cx+k,0);g.lineTo(cx+k-200,H);g.stroke();}g.restore();}});}
  if(les){const hw=M.ancho/2,ha=M.ap/2;g.save();g.strokeStyle='#fff';g.setLineDash([5,4]);g.lineWidth=1.6;
    if(MED.les==='bs'){const x=X(M.cx);g.beginPath();g.moveTo(x,Z(M.cz)-ha*sc-8);g.lineTo(x,Z(M.cz)+ha*sc+8);g.stroke();g.fillStyle='rgba(255,255,255,.12)';const lx=MED.lado==='der'?X(M.cx)-hw*sc-6:X(M.cx);g.fillRect(lx,Z(M.cz)-ha*sc-6,hw*sc+6,M.ap*sc+12);}
    else if(MED.les==='ant'){const y=Z(M.cz)+ha/3*sc;g.beginPath();g.moveTo(X(M.cx)-hw*sc-8,y);g.lineTo(X(M.cx)+hw*sc+8,y);g.stroke();}
    else if(MED.les==='cen'){g.beginPath();g.ellipse(X(M.cx),Z(M.cz),.3*M.ancho*sc,.3*M.ap*sc,0,0,7);g.stroke();}
    else if(MED.les==='post'){g.strokeRect(X(M.cx)-.6*hw*sc,Z(M.cz)+.3*ha*sc,1.2*hw*sc,.7*ha*sc+6);}
    g.restore();}
  /* rótulos: ascendentes a la izquierda (instancia derecha del paciente), descendentes a la derecha; nombres cortos y, si aun así no caben en la columna, se reduce la letra (nunca se corta el texto) */
  const colW=Math.floor((W-M.ancho*sc)/2)-14;
  const lab=(lista,izq)=>{const it=[];for(const k of lista){const ps=MED.d.piezas.filter(p=>p.clave===k&&(izq?p.lado==='derecho':p.lado==='izquierdo')&&M.S[p.id]&&M.S[p.id].length);if(!ps.length)continue;const c=medCen(M.S[ps[0].id][0]);const nm=MED_CORTO[k];it.push({k,id:ps[0].id,px:X(c[0]),py:Z(c[1]),t:nm?MT(nm[0],nm[1]):medNom(entry(ps[0].id)),col:ps[0].color});}
    it.sort((a,b)=>a.py-b.py);let last=-9;for(const o of it){o.ty=Math.max(o.py,last+17);last=o.ty;}const sh=Math.max(0,last-(H-26));for(const o of it)o.ty-=sh;
    for(const o of it){const tx=izq?5:W-5,ex=izq?5+colW+4:W-5-colW-4;g.strokeStyle=o.col;g.lineWidth=1;g.beginPath();g.moveTo(o.px,o.py);g.lineTo(ex,o.ty);g.stroke();g.fillStyle=o.col;g.beginPath();g.arc(o.px,o.py,2.5,0,7);g.fill();
      let fs=12;g.font=fs+'px system-ui,sans-serif';while(fs>9&&g.measureText(o.t).width>colW){fs-=.5;g.font=fs+'px system-ui,sans-serif';}
      g.fillStyle='#e5ecf6';g.textAlign=izq?'left':'right';g.fillText(o.t,tx,o.ty);}g.font='12px system-ui,sans-serif';};
  lab(MED_ASC,true);lab(MED_DES,false);
  if(les&&MED.les==='bs'){g.font='italic 10.5px system-ui,sans-serif';g.fillStyle='#d8b4fe';g.textAlign='center';g.fillText(MT('Espinotalámico de la mitad lesionada = dolor y temperatura del lado contrario','Spinothalamic of the lesioned half = pain and temperature of the opposite side'),cx,H-24);g.font='12px system-ui,sans-serif';}
  g.fillStyle='#9fb0c8';g.textAlign='center';g.fillText(MT('Anterior','Anterior'),cx,10);g.fillText(MT('Posterior','Posterior'),cx,H-8);g.textAlign='left';g.fillText(MT('D (derecha del paciente)','R (patient\'s right)'),cx-W/2+6,H-8-14*0);}
/* ───── panel ───── */
function medSegTxt(i){const s=MED.d.seg[i-1];
  if(i<=4)return [`Parte alta de la médula cervical: corte ovalado, casi todo sustancia blanca. Ya llevan las fibras del miembro superior (fascículo cuneiforme); el frénico sale de C3–C5 (raíz principal C4). PRO pp. 397, 404, 474.`,`Upper cervical cord: oval section, almost all white matter. The upper-limb fibres (cuneate fasciculus) are already here; the phrenic nerve comes from C3–C5 (main root C4). PRO pp. 397, 404, 474.`];
  if(i<=9)return [`Intumescencia cervical (C5–T1 para el plexo braquial; LAT pág. PDF 148 la sitúa de C3 a T2 o T3: sin confirmar, la lectura del texto es dudosa): astas anteriores anchas para la inervación del miembro superior. La sustancia gris es mayor. PRO pp. 397–398.`,`Cervical enlargement (C5–T1 for the brachial plexus; LAT PDF p. 148 places it from C3 to T2 or T3: unconfirmed, the text reading is doubtful): wide anterior horns for the upper limb. The grey matter is larger. PRO pp. 397–398.`];
  if(i<=20)return [`Médula torácica: la sustancia gris es pequeña (no hay extremidades) y hay asta lateral simpática; el fascículo cuneiforme desaparece por debajo de T3. PRO pp. 397, 404.`,`Thoracic cord: the grey matter is small (no limbs) and there is a sympathetic lateral horn; the cuneate fasciculus disappears below T3. PRO pp. 397, 404.`];
  if(i<=25)return [`Intumescencia lumbar: más sustancia gris (inervación del miembro inferior); el asta lateral llega hasta L2. PRO p. 397. Sus segmentos están a la altura de T10–T12 (PRO p. 395).`,`Lumbar enlargement: more grey matter (lower-limb innervation); the lateral horn reaches L2. PRO p. 397. Its segments lie at T10–T12 (PRO p. 395).`];
  if(i<=30)return [`Médula sacra: tiene la mayor proporción de sustancia gris de la médula (valor didáctico del modelo). El cono medular termina a la altura de L1 en el adulto (PRO p. 419; Snell p. 158) o de L2 (LAT pág. PDF 148).`,`Sacral cord: it has the largest proportion of grey matter of the cord (teaching value of the model). The conus medullaris ends at L1 in the adult (PRO p. 419; Snell p. 158) or at L2 (LAT PDF p. 148).`];
  return [`Segmento coccígeo, el más bajo, a la altura del cuerpo de L1 (PRO p. 395). Más abajo siguen el filum terminal y la cola de caballo.`,`Coccygeal segment, the lowest, at the level of the L1 vertebral body (PRO p. 395). Below it come the filum terminale and the cauda equina.`];}
function medVert(yc){if(!MED.vert||!MED.vert.length)return '';let b=MED.vert[0];for(const v of MED.vert)if(Math.abs(v.y-yc)<Math.abs(b.y-yc))b=v;return b.n;}
function medUI(){let el=document.getElementById('medPanel');if(el)el.remove();el=document.createElement('div');el.id='medPanel';
  const S=MED.d.seg;
  el.innerHTML=`<div class="mh"><b>${MT('Médula espinal por niveles','Spinal cord by levels')}</b><button type="button" class="mx" aria-label="${MT('Cerrar','Close')}">×</button></div>
  <div class="mrow"><select id="medSel" aria-label="${MT('Segmento','Segment')}">${S.map(s=>`<option value="${s.i}">${s.n}</option>`).join('')}</select><span class="mq">${['C6','T6','L3','S2'].map(n=>`<button type="button" data-q="${n}">${n}</button>`).join('')}</span><button type="button" id="medSw" aria-pressed="false">${MT('Recorrer C1→Co1','Sweep C1→Co1')}</button><button type="button" id="medOv">${MT('Vista general','Overview')}</button></div>
  <input type="range" id="medRg" min="1" max="31" step="0.01" value="${MED.lv}" aria-label="${MT('Nivel','Level')}">
  <canvas id="medCv" width="520" height="280"></canvas>
  <div id="medInfo"></div>
  <div class="mrow"><label>${MT('Lesión','Lesion')}: <select id="medLes"><option value="">${MT('ninguna','none')}</option>${Object.entries(MED_LES).map(([k,v])=>`<option value="${k}">${v[LANG==='es'?0:1]}</option>`).join('')}</select></label><label id="medLadoL" hidden>${MT('Lado','Side')}: <select id="medLado"><option value="der">${MT('derecho','right')}</option><option value="izq">${MT('izquierdo','left')}</option></select></label></div>
  <div id="medLesTxt"></div><small class="mnote">${MT('Contenido educativo, pendiente de revisión profesional. Modelo didáctico: las dimensiones por nivel no son mediciones de un cuerpo real.','Educational content, pending professional review. Teaching model: the dimensions per level are not measurements of a real body.')}</small>`;
  stage.appendChild(el);el.scrollTop=0;MED.cv=nitido(el.querySelector('#medCv'));
  el.querySelector('.mx').onclick=medClose;
  const rg=el.querySelector('#medRg'),sel=el.querySelector('#medSel');rg.oninput=()=>{sw_stop();medLevel(+rg.value);};sel.onchange=()=>{sw_stop();medLevel(+sel.value);};
  el.querySelectorAll('[data-q]').forEach(b=>b.onclick=()=>{sw_stop();medLevel(S.find(s=>s.n===b.dataset.q).i,true);});
  el.querySelector('#medOv').onclick=()=>medOver();
  el.querySelector('#medSw').onclick=()=>{if(MED.sw)sw_stop();else sw_go();};
  el.querySelector('#medLes').onchange=e=>{MED.les=e.target.value;el.querySelector('#medLadoL').hidden=MED.les!=='bs';medLevel(MED.lv,false,true);};
  el.querySelector('#medLado').onchange=e=>{MED.lado=e.target.value;medLevel(MED.lv,false,true);};}
let MED_T=0;
/* vista general: la médula entera de lado, sin corte, con la columna en fantasma y los rótulos de nivel */
function medOver(){if(!MED.on)return;sw_stop();try{sectLocalOff();}catch(e){}const e=medEje(1.33),sh=matchMedia('(min-width:880px)').matches?.16:0;orb.T.tgt.set(0,1.33,e[1]+sh);orb.tgt.set(0,1.33,e[1]+sh);orb.T.r=orb.r=.78;orb.T.th=orb.th=-Math.PI/2;orb.T.ph=orb.ph=Math.PI/2;FIT_USER=false;MED.over=true;DRAW.force=true;}
function medLevel(lv,cam,force){if(!MED.on||!MED.d)return;MED.over=false;lv=Math.max(1,Math.min(31,lv));MED.lv=lv;const y=medY(lv),i=Math.round(lv),s=MED.d.seg[i-1],e=medEje(y);
  try{sectLocal('tra',new V3(0,y,0),0);}catch(x){}
  medCutTxt();
  if(cam!==false&&(cam||!FIT_USER)){const sh=matchMedia('(min-width:880px)').matches?.13*(cam?.06:orb.T.r):0;orb.T.tgt.set(e[0]+sh,y,e[1]);if(cam){orb.tgt.set(e[0]+sh,y,e[1]);orb.T.r=orb.r=isPhone()?.1:.06;orb.T.th=orb.th=0;orb.T.ph=orb.ph=.5;}else orb.tgt.copy(orb.T.tgt);FIT_USER=false;}
  const now=performance.now();if(!force&&MED.sw&&now-MED_T<66)return;MED_T=now;
  const el=document.getElementById('medPanel');if(!el)return;const rg=el.querySelector('#medRg'),sel=el.querySelector('#medSel');if(document.activeElement!==rg)rg.value=lv;sel.value=i;
  const M=medMedidas(y);MED.M=M;medDraw(M);
  const vv=medVert(s.yc),pro=MED_PRO[i],alt=MED_ALT.find(a=>i>=a[0]&&i<=a[1]),t=medSegTxt(i);
  el.querySelector('#medInfo').innerHTML=`<p><b>${s.n}</b> · ${MT('a la altura del cuerpo de','at the level of vertebral body')} <b>${vv}</b> (${MT('modelo','model')})${pro?` · PRO p. 395: ${MT('cuerpo','body')} ${esc(pro[0])}${pro[1]?`, ${MT('espinosa','spinous')} ${pro[1]}`:''}`:''}</p>
   ${M?`<p class="mm">${MT('Corte','Section')}: ${M.ancho.toFixed(1)} × ${M.ap.toFixed(1)} mm · ${MT('gris','grey')} ${(M.razon*100).toFixed(0)} % · ${MT('asta lateral','lateral horn')}: ${M.asta?MT('sí','yes'):MT('no','no')} · ${M.tractos.length} ${MT('tractos','tracts')}</p>`:''}
   <p>${esc(MT(t[0],t[1]))}</p>${alt?`<p class="mm"><b>${MT('Lesión a este nivel','Lesion at this level')}</b>: ${esc(MT(alt[2],alt[3]))} <i>(PRO p. 474)</i></p>`:''}`;
  /* lesión: pinta de gris en 3D solo el tramo afectado (el segmento del corte) de las piezas afectadas y escribe los signos */
  const sg=MED.d.seg.find(q=>y<=q.y0&&y>=q.y1)||s,les=medLesion(M),af=new Set(les?les.afect:[]);for(const p of MED.d.piezas){const m=byId[p.id];if(!m)continue;const st='mc'+(({m1:'#e8e2d0',m2:'#7d8594',m3:'#38bdf8',m4:'#4b5563'})[p.id]||p.color).slice(1);if(m.userData.ex!==st){m.userData.ex=st;refreshState(m);}
    medTramo(m,sg,af.has(p.id));}
  const lt=el.querySelector('#medLesTxt');if(!les){lt.innerHTML='';}else{const sg=medSignos(les),L=MED_LES[MED.les];const fila=(lado,tx)=>[...tx].length?`<li><b>${lado}</b>: ${[...tx].map(esc).join('; ')}</li>`:'';
    lt.innerHTML=`<p><b>${MT(L[0],L[1])}</b> <i>(${esc(L[2])})</i>${MED.les==='bs'?` · ${MT('lesión','lesion')} ${MED.lado==='der'?MT('derecha','right'):MT('izquierda','left')}`:''}</p><ul>${fila(MT('Lado derecho del cuerpo','Right side of the body'),sg.S.der)}${fila(MT('Lado izquierdo del cuerpo','Left side of the body'),sg.S.izq)}</ul>
     ${MED.les==='bs'?`<p class="mm">${MT('El espinotalámico de la mitad lesionada lleva el dolor y la temperatura del lado contrario del cuerpo, que ya cruzaron en la comisura blanca anterior al nivel de entrada; por eso faltan en el lado opuesto a la lesión. (PRO pp. 403 y 473)','The spinothalamic tract on the lesioned side carries pain and temperature from the opposite side of the body, which have already crossed in the anterior white commissure at the level of entry; so they are lost on the side opposite the lesion. (PRO pp. 403 and 473)')}</p><p class="mm">${MT('Por debajo de la lesión: parálisis espástica y pérdida de propiocepción en el lado de la lesión; pérdida de dolor y temperatura en el lado contrario. En el segmento lesionado: parálisis flácida ipsilateral (asta anterior). PRO p. 473.','Below the lesion: spastic paralysis and loss of proprioception on the side of the lesion; loss of pain and temperature on the opposite side. At the lesioned segment: ipsilateral flaccid paralysis (anterior horn). PRO p. 473.')}</p>`:''}
     ${MED.les==='cen'?`<p class="mm">${MT('Se interrumpen las fibras espinotalámicas que cruzan por delante del canal: pérdida bilateral de dolor y temperatura en los dermatomas del nivel, con propiocepción y tacto conservados (trastorno disociado). PRO pp. 470–471.','The spinothalamic fibres crossing in front of the canal are interrupted: bilateral loss of pain and temperature in the dermatomes of the level, with proprioception and touch preserved (dissociated loss). PRO pp. 470–471.')}</p>`:''}
     ${MED.les==='ant'?`<p class="mm">${MT('Con la columna dorsal conservada: pérdida motora y de dolor/temperatura por debajo, con propiocepción y vibración intactas. La arteria espinal anterior riega las astas anteriores y los cordones anterolaterales (PRO p. 415). [Cuadro clínico sin confirmar en los libros consultados]','With the dorsal column preserved: motor and pain/temperature loss below, with proprioception and vibration intact. The anterior spinal artery supplies the anterior horns and anterolateral columns (PRO p. 415). [Clinical picture unconfirmed in the reference books consulted]')}</p>`:''}
     ${MED.les==='post'?`<p class="mm">${MT('Pérdida de sentido postural, vibración y discriminación de dos puntos por debajo del nivel, con ataxia sensitiva que empeora con los ojos cerrados. PRO pp. 471, 473.','Loss of position sense, vibration and two-point discrimination below the level, with sensory ataxia that worsens with the eyes closed. PRO pp. 471, 473.')}</p>`:''}`;}
  DRAW.force=true;}
function sw_go(){MED.sw=1;const b=document.getElementById('medSw');if(b){b.setAttribute('aria-pressed','true');b.textContent=MT('Parar','Stop');}let t0=performance.now(),l0=MED.lv>=30.9?1:MED.lv;
  const tick=now=>{if(!MED.sw||!MED.on)return;const lv=l0+(now-t0)/1000*2.2;if(lv>=31){medLevel(31,false,true);sw_stop();return;}medLevel(lv,false);requestAnimationFrame(tick);};requestAnimationFrame(tick);}
function sw_stop(){if(!MED.sw)return;MED.sw=0;const b=document.getElementById('medSw');if(b){b.setAttribute('aria-pressed','false');b.textContent=MT('Recorrer C1→Co1','Sweep C1→Co1');}}
function medLinkTxt(){const b=document.querySelector('.medlink');if(b)b.innerHTML=`🧠 ${esc(MT('Médula espinal por niveles','Spinal cord by levels'))}<span>${esc(MT('cortes C, T, L y S','C, T, L and S sections'))} →</span>`;}
/* ◆ fin de la médula por niveles */
