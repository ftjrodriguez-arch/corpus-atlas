/* ───── Guardar y cargar el progreso en un archivo (sin cuentas ni servidor) ───── */
(()=>{const ex=$('#progExp'),ib=$('#progImpB'),inp=$('#progImp');if(!ex||!inp)return;
  ex.onclick=()=>{const data={};try{for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(/^corpus/.test(k))data[k]=localStorage.getItem(k);}}catch(e){}
    const blob=new Blob([JSON.stringify({app:'corpus-atlas',v:1,fecha:new Date().toISOString(),data},null,1)],{type:'application/json'});
    const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='corpus-progreso-'+new Date().toISOString().slice(0,10)+'.json';document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove();},1500);
    try{toast(TL('Progreso guardado en tu carpeta de descargas.','Progress saved to your downloads folder.','Progresso salvo na sua pasta de downloads.'));}catch(e){}};
  ib.onclick=()=>inp.click();
  inp.onchange=()=>{const f=inp.files&&inp.files[0];inp.value='';if(!f)return;const r=new FileReader();r.onload=()=>{let o=null;try{o=JSON.parse(r.result);}catch(e){}
    if(!o||o.app!=='corpus-atlas'||!o.data||typeof o.data!=='object'){try{toast(TL('Ese archivo no es un progreso de Corpus.','That file is not a Corpus progress file.','Esse arquivo não é um progresso do Corpus.'));}catch(e){}return;}
    if(!confirm(TL('¿Reemplazar el progreso de este dispositivo por el del archivo?','Replace this device’s progress with the one in the file?','Substituir o progresso deste dispositivo pelo do arquivo?')))return;
    try{const del=[];for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(/^corpus/.test(k))del.push(k);}del.forEach(k=>localStorage.removeItem(k));
      for(const k in o.data)if(/^corpus/.test(k)&&typeof o.data[k]==='string')localStorage.setItem(k,o.data[k]);}catch(e){}
    location.reload();};r.readAsText(f);};})();
/* ───── Práctica ECOE (examen clínico objetivo estructurado): circuito de estaciones cronometradas, sin conexión ─────
   Estaciones: identificar una estructura, medir con el goniómetro, dermatoma, músculo clave, caso clínico y kinesiología. */
/* ───── Qué tapa a una pieza desde un punto de vista ─────
   Se proyectan los puntos de la pieza en una cuadrícula y se mira qué otras piezas visibles quedan delante en esas casillas.
   tapaMira: {f: parte tapada (0–1), L: piezas que tapan}; tapaLado: el giro de cámara desde el que menos se tapa; tapaPon: las vuelve translúcidas */
function tapaEje(a,e,o){const q=[a.x*e[0]+a.y*e[1]+a.z*e[2],a.x*e[4]+a.y*e[5]+a.z*e[6],a.x*e[8]+a.y*e[9]+a.z*e[10],a.x*e[12]+a.y*e[13]+a.z*e[14]-a.dot(o)];return q;}
function tapaMira(t,th,ph,R,pocos){const G=t.geometry;if(!G.boundingSphere)G.computeBoundingSphere();t.updateMatrixWorld(true);const C=G.boundingSphere.center.clone().applyMatrix4(t.matrixWorld),rt=G.boundingSphere.radius;
  const D=new V3(Math.sin(ph)*Math.sin(th),Math.cos(ph),Math.sin(ph)*Math.cos(th)),eye=C.clone().addScaledVector(D,R),fw=D.clone().negate(),ri=new V3().crossVectors(fw,new V3(0,1,0)).normalize(),up=new V3().crossVectors(ri,fw);
  const rows=m=>{const e=m.matrixWorld.elements;return [tapaEje(ri,e,eye),tapaEje(up,e,eye),tapaEje(fw,e,eye)];},A=t.geometry.attributes.position.array,n=A.length/3,[u,v,w]=rows(t),N=36;
  let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9;const st=Math.max(1,Math.floor(n/12000)),P=[];for(let i=0;i<n;i+=st){const x=A[i*3],y=A[i*3+1],z=A[i*3+2],d=w[0]*x+w[1]*y+w[2]*z+w[3];if(d<.01)continue;const a=(u[0]*x+u[1]*y+u[2]*z+u[3])/d,b=(v[0]*x+v[1]*y+v[2]*z+v[3])/d;P.push(a,b,d);if(a<x0)x0=a;if(a>x1)x1=a;if(b<y0)y0=b;if(b>y1)y1=b;}
  const c=Math.max(x1-x0,y1-y0,1e-5)/N,W=Math.floor((x1-x0)/c)+1,H=Math.floor((y1-y0)/c)+1,Z=new Float32Array(W*H).fill(1e9),K=new Uint8Array(W*H);let nT=0;
  for(let i=0;i<P.length;i+=3){const k=Math.floor((P[i]-x0)/c)+W*Math.floor((P[i+1]-y0)/c);if(Z[k]===1e9)nT++;if(P[i+2]<Z[k])Z[k]=P[i+2];}
  const L=[],s=new V3(),vis=new Int32Array(W*H);let id=0;
  for(const m of meshes){if(m===t||!m.visible||!m.parent||!m.parent.visible||m.material.opacity<.35)continue;const g=m.geometry;if(!g.attributes.position)continue;if(!g.boundingSphere)g.computeBoundingSphere();s.copy(g.boundingSphere.center).applyMatrix4(m.matrixWorld);const rm=g.boundingSphere.radius;
    /* fuera del cono de la pieza o por detrás */const q=s.clone().sub(eye),dz=q.dot(fw);if(dz-rm>R+rt||dz+rm<.02)continue;const lat=Math.sqrt(Math.max(0,q.lengthSq()-dz*dz));if(lat-rm>rt*Math.max(.05,(dz+rm)/R)*1.05)continue;
    /* se recorren los triángulos (los grandes, en varios puntos): con solo los vértices, una lámina de pocos puntos parecía no tapar */
    const B=g.attributes.position.array,I=g.index?g.index.array:null,nt=(I?I.length:B.length/3)/3,sb=Math.max(1,Math.floor(nt/(pocos?2500:20000))),[a,b,d]=rows(m);id++;let k=0,gp=0;
    const X=[0,0,0],Y=[0,0,0],Q=[0,0,0];
    for(let i=0;i<nt;i+=sb){let ok=true;for(let e=0;e<3;e++){const o=(I?I[i*3+e]:i*3+e)*3,x=B[o],y=B[o+1],z=B[o+2],h=d[0]*x+d[1]*y+d[2]*z+d[3];if(h<.01){ok=false;break;}Q[e]=h;X[e]=((a[0]*x+a[1]*y+a[2]*z+a[3])/h-x0)/c;Y[e]=((b[0]*x+b[1]*y+b[2]*z+b[3])/h-y0)/c;}
      if(!ok)continue;const ax=Math.min(X[0],X[1],X[2]),bx=Math.max(X[0],X[1],X[2]),ay=Math.min(Y[0],Y[1],Y[2]),by=Math.max(Y[0],Y[1],Y[2]);if(bx<0||by<0||ax>=W||ay>=H)continue;const M=Math.min(24,Math.ceil(Math.max(bx-ax,by-ay)));
      for(let p=0;p<=M;p++)for(let q=0;q<=M-p;q++){const u1=M?p/M:0,u2=M?q/M:0,u0=1-u1-u2,cx=Math.floor(u0*X[0]+u1*X[1]+u2*X[2]),cy=Math.floor(u0*Y[0]+u1*Y[1]+u2*Y[2]);if(cx<0||cy<0||cx>=W||cy>=H)continue;const j=cx+W*cy,h=u0*Q[0]+u1*Q[1]+u2*Q[2];if(Z[j]===1e9||h>Z[j]-.0015||vis[j]===id)continue;vis[j]=id;K[j]=1;k++;gp+=Z[j]-h;}}
    if(k>=Math.max(2,nT*.012)){L.push(m);m.userData.tapG=gp/k;}}
  /* de más cerca a más lejos de la pieza */L.sort((p,q)=>p.userData.tapG-q.userData.tapG);
  let f=0;for(let i=0;i<K.length;i++)if(K[i]&&Z[i]!==1e9)f++;return {f:nT?f/nT:0,L};}
function tapaLado(t,ph=1.45){const c=new THREE.Box3().setFromObject(t).getCenter(new V3()),fu=Math.atan2(c.x*1.15,c.z+.02+(Math.abs(c.z)<.03?.06:0)),R=Math.max(.5,t.geometry.boundingSphere?t.geometry.boundingSphere.radius*5:1);let me=null;
  for(let i=0;i<8;i++){const th=fu+i*Math.PI/4,k=Math.min(i,8-i),p=tapaMira(t,th,ph,R,true).f+k*.06;if(!me||p<me[0])me=[p,th];}return me[1];}
/* los huesos y las cuatro más cercanas, en gris translúcido (ayudan a situarla); las demás, sin dibujar: muchas capas translúcidas juntas formaban una niebla */
const TAPA_G='pt9aa5ad',TAPA_NO=new Set(),TAPA_H='pt9aa5ae',TAPA_N='ptf0a040',TAPA_T=[TAPA_G,TAPA_H,TAPA_N];/* TAPA_H: menos transparente, para no perder el hueso donde se inserta un músculo */
function tapaPon(L,S,G=TAPA_G){for(const m of S){S.delete(m);if(TAPA_NO.delete(m))m.visible=seVe(m);if(TAPA_T.includes(m.userData.ex)){m.userData.ex='';refreshState(m);}}
  L.forEach((m,i)=>{if(m.userData.ex)return;S.add(m);const g=typeof G==='function'?G(m):G;if(g===TAPA_G&&i>3&&BS(m.userData.sys)!=='oseo'){TAPA_NO.add(m);m.visible=false;return;}m.userData.ex=g;refreshState(m);const M=m.material;if(!M.userData.exf){M.userData.exf=true;if(g!==TAPA_G){M.userData.exo=.36;M.userData.semi2=false;}M.emissiveIntensity=.05;syncMat(M,m.userData.sys+'|'+(m.userData.c.ins||'')+'|'+g);}});DRAW.force=true;}
{const a0=applySystems;applySystems=function(){a0.apply(this,arguments);for(const m of TAPA_NO)m.visible=false;};}
/* zonas de origen e inserción: la cámara va al lado desde el que menos se tapan entre todas, y lo que quede delante se vuelve translúcido (se repasa al girar) */
function areasMs(){return AREAS?AREAS.ids.map(findMesh).filter(x=>x&&x.visible):[];}
function tapaGiro(P,th0,pen){let me=null;
  for(let i=0;i<8;i++){const th=th0+i*Math.PI/4;let s=Math.min(i,8-i)*pen;for(const t of P)s+=tapaMira(t,th,1.45,Math.max(.5,t.geometry.boundingSphere?t.geometry.boundingSphere.radius*5:1),true).f**2/P.length;if(!me||s<me[0]-1e-6)me=[s,th];}
  orb.T.th=orb.th+Math.atan2(Math.sin(me[1]-orb.th),Math.cos(me[1]-orb.th));orb.T.ph=1.45;}
function areasMira(){const P=areasMs(),m=AREAS&&AREAS.m;if(!m)return;if(P.length)tapaGiro(P,orb.th,.05);fitMeshes([m,...P]);}
function tapaRepasa(o,P,no,G){if(Math.abs(orb.th-orb.T.th)+Math.abs(orb.ph-orb.T.ph)>.03&&o.k)return;const k=[orb.T.th.toFixed(1),orb.T.ph.toFixed(1),orb.T.r.toFixed(1),meshes.length].join();if(k===o.k)return;o.k=k;tapaPon([],o.tap);
  const L=new Set();for(const t of P)for(const x of tapaMira(t,orb.T.th,orb.T.ph,Math.max(.3,orb.T.r)).L)if(x!==no&&!P.includes(x))L.add(x);tapaPon([...L],o.tap,G);}
/* caso clínico abierto: la estructura lesionada (turquesa) se ve a través de lo que tiene delante; lo afectado sigue en naranja, translúcido */
const casoMs=()=>caseOn&&caseOn.les?caseOn.les.map(findMesh).filter(x=>x&&visibleDeep(x)):[],casoTapa=m=>caseOn.afe.has(m.userData.c.id)?TAPA_N:TAPA_H,CASO_C='pc12b4cb';
/* un nervio o una arteria son tan finos que a esta distancia no se distinguen: se les da un contorno del mismo color, de grosor constante en pantalla */
const CASO_U={value:0},casoG=new THREE.Group();casoG.renderOrder=39;scene.add(casoG);let casoM=null;
function casoHalo(on){if(!on){casoG.clear();return;}if(!casoM){casoM=new THREE.MeshBasicMaterial({color:lin('#12b4cb'),transparent:true,side:THREE.DoubleSide,toneMapped:false});casoM.onBeforeCompile=s=>{s.uniforms.uG=CASO_U;s.vertexShader='uniform float uG;\n'+s.vertexShader.replace('#include <begin_vertex>','vec3 transformed=position+normalize(normal)*uG;');};}
  CASO_U.value=Math.min(.004,orb.r*.0016);const P=casoMs().filter(m=>/nervioso|arterial|venoso/.test(m.userData.sys));if(casoG.children.length===P.length&&casoG.children.every((h,i)=>h.geometry===P[i].geometry))return;
  casoG.clear();for(const m of P){if(!m.geometry.attributes.normal)continue;const h=new THREE.Mesh(m.geometry,casoM);h.matrixAutoUpdate=false;h.matrix.copy(m.matrixWorld);h.renderOrder=39;h.raycast=()=>{};casoG.add(h);}DRAW.force=true;}
function areasTick(){if(!AREAS){if(caseOn&&!isoSet){clearCase();return;}/* se ha elegido otra estructura */if(caseOn&&!caseOn.cut){tapaRepasa(caseOn,casoMs(),null,casoTapa);casoHalo(1);}return;}if(!patchFocus||selected&&selected.m!==AREAS.m){patchFocus=null;isoSet=null;applySystems();return;}
  tapaRepasa(AREAS,areasMs(),AREAS.m,TAPA_H);}
setInterval(areasTick,250);
/* al cambiar de herramienta se apagan */
{const fin=()=>{if(vecGroup.children.length)stopTools();if(AREAS){patchFocus=null;isoSet=null;applySystems();}caso();},caso=()=>{if(caseOn){clearCase();renderCases();}},r0=resetActivity,s0=showTab;resetActivity=function(){fin();return r0.apply(this,arguments);};showTab=function(t){if(t==='lec'){const c=caseOn;caseOn=null;fin();caseOn=c;}else if(t!=='estr')fin();else caso();return s0.apply(this,arguments);};
  const g0=setGait,q0=setSq,c0=ctStart;setGait=function(on){if(on)fin();return g0.apply(this,arguments);};setSq=function(on){if(on)fin();return q0.apply(this,arguments);};ctStart=function(t){if(t)fin();return c0.apply(this,arguments);};}
const ECOE={tap:new Set(),on:false,st:[],i:0,t:0,dur:90,n:6,timer:0,ans:null};
(()=>{const st=$('#stage');const box=document.createElement('div');box.id='ecoeBox';box.className='ecoebox';box.hidden=true;st.appendChild(box);ECOE.box=box;})();
const ecoeL=a=>TL(a[0],a[1],a[2]),shuf=a=>a.map(x=>[Math.random(),x]).sort((p,q)=>p[0]-q[0]).map(x=>x[1]);
function ecoeMk(kind){
  if(kind==='ident'){const ms=meshes.filter(m=>m.visible&&!sinId(m.userData.c)&&BS(m.userData.sys)==='muscular'&&sexOk(m.userData.sys)&&(!m.userData.c.side||m.userData.c.side==='derecho')&&Object.values(CAT).some(r=>r[1]===m.userData.c.en));
    const big=ms.filter(m=>{m.geometry.computeBoundingSphere();return m.geometry.boundingSphere.radius>0.06&&!/intercostal|subcostal|levator costarum|transversus thoracis/i.test(m.userData.c.en);});if(big.length<8)return null;
    const m=big[Math.floor(Math.random()*big.length)],c0=m.geometry.boundingSphere.center;const near=big.filter(x=>x!==m&&x.userData.c.en!==m.userData.c.en).sort((a,b)=>a.geometry.boundingSphere.center.distanceTo(c0)-b.geometry.boundingSphere.center.distanceTo(c0)).slice(0,8);
    const nm=x=>{const r=Object.values(CAT).find(r=>r[1]===x.userData.c.en);return r?nameL(r):x.userData.c.en;};const ds=[...new Set(shuf(near).map(nm))].filter(n=>n!==nm(m)).slice(0,3);if(ds.length<3)return null;
    const o=shuf([nm(m),...ds]);return {kind,q:TL('¿Qué músculo está resaltado?','Which muscle is highlighted?','Qual músculo está destacado?'),o,a:o.indexOf(nm(m)),m};}
  if(kind==='gonio'){const J=ROM.filter(j=>['hombro','muneca','cadera','rodilla','tobillo'].includes(j.id)&&j.moves.some(m=>m.gon&&m.gon[1]&&(m.u||'°')==='°'));const j=J[Math.floor(Math.random()*J.length)],mv=shuf(j.moves.filter(m=>m.gon&&m.gon[1]))[0];
    return {kind,j,mv,a:Math.round(mv.max*(0.3+Math.random()*0.6)),q:TL(`Mide con el goniómetro: ${j.n}, ${mv.n.toLowerCase()}. Colócalo tú y entrega tu lectura.`,`Measure with the goniometer: ${j.n}, ${mv.n.toLowerCase()}. Place it yourself and submit your reading.`,`Meça com o goniômetro: ${j.n}, ${mv.n.toLowerCase()}. Posicione-o você mesmo e entregue sua leitura.`)};}
  if(kind==='derm'){const P=shuf(ASIA_PTS.filter(p=>p[0]!=='S4-5'))[0],lv=P[0],all=ASIA_PTS.map(p=>p[0]);const k=all.indexOf(lv);const ds=shuf(all.filter((x,i)=>x!==lv&&Math.abs(i-k)<=4)).slice(0,3);const o=shuf([lv,...ds]);
    return {kind,lv,o,a:o.indexOf(lv),q:TL('¿Qué dermatoma explora el punto sensitivo clave marcado?','Which dermatome does the marked key sensory point test?','Qual dermátomo o ponto sensitivo-chave marcado avalia?')};}
  if(kind==='mio'){const M=shuf(ASIA_MUS)[0];const o=shuf([M[0],...shuf(ASIA_MUS.filter(x=>x!==M).map(x=>x[0])).slice(0,3)]);
    return {kind,M,o,a:o.indexOf(M[0]),q:TL('¿Qué nivel medular explora el grupo muscular resaltado (músculo clave de ASIA)?','Which spinal level does the highlighted muscle group (ASIA key muscle) test?','Qual nível medular o grupo muscular destacado (músculo-chave da ASIA) avalia?')};}
  if(kind==='caso'){if(typeof RC_CASES==='undefined'||!RC_CASES||!RC_CASES.length)return null;const c=RC_CASES[Math.floor(Math.random()*RC_CASES.length)];const idx=shuf([0,1,2,3]);
    return {kind,c,o:idx.map(i=>ecoeL(c.dx.o[i])),a:idx.indexOf(c.dx.a),q:ecoeL(c.h)+' '+TL('¿Cuál es el diagnóstico más probable?','What is the most likely diagnosis?','Qual é o diagnóstico mais provável?')};}
  if(kind==='kin'){if(typeof BIO_Q==='undefined'||!BIO_Q)return null;const L=BIO_Q.filter(q=>q.d);const q=L[Math.floor(Math.random()*L.length)];
    const o=shuf([ecoeL(q.a),...q.d[0].map((_,k)=>TL(q.d[0][k],q.d[1][k],q.d[2][k]))]);return {kind,bq:q,o,a:o.indexOf(ecoeL(q.a)),q:ecoeL(q.q)};}
  return null;}
async function ecoeShow(){tapaPon([],ECOE.tap);const S=ECOE.st[ECOE.i];if(!S)return ecoeEnd();try{asiaClear();}catch(_){}if(ECOE.hl){ECOE.hl.userData.wk=false;refreshState(ECOE.hl);ECOE.hl=null;}if(GONI.on)setGoni(false);
  const sysOn=async(k,on)=>{const kk=Object.keys(SYS).find(x=>BS(x)===k&&sexOk(x));if(!kk)return;SYS[kk].on=on;if(on&&SYS[kk].state!=='loaded')await loadSys(kk);if(on)SYS[kk].op=1;};
  if(S.kind==='ident'||S.kind==='gonio'){await sysOn('piel',false);await sysOn('muscular',true);applySystems();renderSysList();}
  /* tras medir una articulación, el cuerpo vuelve a la postura de partida: quedaban la pierna girada, el eje y los agonistas en naranja */
  if(S.kind!=='gonio'){resetActivity();if(ECOE.mv0){[curJ,curM]=ECOE.mv0;ECOE.mv0=null;angle=0;renderROM();applyPose();}if(currentTab!=='sistemas')showTab('sistemas');}else if(!ECOE.mv0)ECOE.mv0=[curJ,curM];
  if(S.kind==='ident'){S.m.userData.wk=true;refreshState(S.m);ECOE.hl=S.m;/* turquesa: el color de acento (hint) es rojo en el tema claro y no se distingue del músculo *//* desde el lado en que se ve y sin lo que lo tapa */const a=tapaLado(S.m)-orb.th;orb.T.th=orb.th+Math.atan2(Math.sin(a),Math.cos(a));orb.T.ph=1.45;focusMesh(S.m);tapaPon(tapaMira(S.m,orb.T.th,1.45,Math.max(.4,orb.T.r)).L,ECOE.tap);}
  else if(S.kind==='gonio'){resetActivity();curJ=S.j;curM=S.mv;angle=S.a;GONI.quiz={a:S.a};if(currentTab!=='mov')showTab('mov');renderROM();try{applyPose();updateReadout();}catch(_){}
    try{setView(S.mv.pl==='sag'?(romSide==='L'?'lati':'latd'):S.mv.pl==='fro'?'ant':'sup');}catch(_){}setTimeout(()=>{/* si ya se ha pasado a otra estación, no se abre el goniómetro encima */if(!ECOE.on||ECOE.st[ECOE.i]!==S)return;try{$('#focusJ').click();}catch(_){}setGoni(true);},80);}
  else if(S.kind==='derm'){/* piel y huesos bastan para situar el punto; vasos y nervios lo tapaban */for(const k of ['arterial','venoso','nervioso_periferico','linfatico'])await sysOn(k,false);await asiaShowPts(S.lv,true);}
  else if(S.kind==='mio'){await asiaShowMus(S.M[2],/S1|C7/.test(S.M[0])?'post':'ant',true);/* el músculo clave puede ser profundo o verse mejor por otro lado */const t=ASIA.marks.slice().sort((p,q)=>q.geometry.boundingSphere.radius-p.geometry.boundingSphere.radius)[0];if(t){const a=tapaLado(t)-orb.th;orb.T.th=orb.th+Math.atan2(Math.sin(a),Math.cos(a));orb.T.ph=1.45;tapaPon([...new Set(ASIA.marks.flatMap(m=>tapaMira(m,orb.T.th,1.45,Math.max(.4,orb.T.r)).L))].filter(m=>!ASIA.marks.includes(m)),ECOE.tap);}}
  if(isPhone())setSheet('peek');ECOE.ans=null;ECOE.t=ECOE.dur;ecoeRender();clearInterval(ECOE.timer);
  /* en teléfono la caja del aspecto actual cae sobre el centro: el punto se baja a la zona libre, entre la caja y la hoja */
  if(S.kind==='derm'&&isPhone()&&!document.documentElement.classList.contains('da')){const R=stage.getBoundingClientRect(),y0=ECOE.box.getBoundingClientRect().bottom,y1=R.bottom-(parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--sheet'))||SHEET.peek),d=(y0+y1)/2-(R.top+R.height/2-Math.min(R.height*.36,(R.bottom-y1)/2));
    if(d>0){const k=2*orb.T.r*Math.tan(camera.fov*Math.PI/360)/R.height*d,p=orb.T.ph,t=orb.T.th;orb.T.tgt.add(new V3(-Math.cos(p)*Math.sin(t),Math.sin(p),-Math.cos(p)*Math.cos(t)).multiplyScalar(k));}}
  
  ECOE.timer=setInterval(()=>{ECOE.t--;const b=ECOE.box.querySelector('.ecoebar i');if(b)b.style.width=Math.max(0,ECOE.t/ECOE.dur*100)+'%';const tt=ECOE.box.querySelector('#ecoeT');if(tt)tt.textContent=Math.max(0,ECOE.t)+' s';
    if(ECOE.t<=0){clearInterval(ECOE.timer);if(ECOE.ans==null)ecoeAnswer(-1);}},1000);}
function ecoeAnswer(v){const S=ECOE.st[ECOE.i];if(ECOE.ans!=null)return;clearInterval(ECOE.timer);
  if(S.kind==='gonio'){const r=v<0?null:v,d=r==null?99:Math.abs(r-Math.round(romDeg(S.mv,S.a)));S.score=d<=5?1:d<=10?0.5:0;S.got=r;}else{S.score=v===S.a?1:0;S.got=v;}ECOE.ans=v;ecoeRender();}
function ecoeRender(){const b=ECOE.box,S=ECOE.st[ECOE.i];if(!ECOE.on){b.hidden=true;return;}b.hidden=false;
  const head=`<div class="row" style="justify-content:space-between;align-items:center"><b>ECOE · ${TL('estación','station','estação')} ${ECOE.i+1}/${ECOE.st.length}</b><span class="mono" id="ecoeT">${Math.max(0,ECOE.t)} s</span><button class="btn" id="ecoeX" aria-label="${TL('Salir','Exit','Sair')}">✕</button></div><div class="ecoebar"><i style="width:${Math.max(0,ECOE.t/ECOE.dur*100)}%"></i></div>`;
  let body=`<p class="small ecoeq">${esc(S.q)}</p>`;
  if(S.kind==='gonio'){body+=ECOE.ans==null?`<button class="btn pri" id="ecoeG">${TL('Entregar mi lectura','Submit my reading','Entregar minha leitura')} (<span id="ecoeGv">${GONI.on?'':'—'}</span>)</button>`
      :`<p class="small"><b>${S.got==null?TL('Sin respuesta','No answer','Sem resposta'):TL('Tu lectura','Your reading','Sua leitura')+': '+S.got+'°'}</b> · ${TL('ángulo real','true angle','ângulo real')}: <b>${Math.round(romDeg(S.mv,S.a))}°</b> · ${S.score===1?'✓':S.score?'±':'✗'}</p>`;}
  else body+=`<div class="bioopts">${S.o.map((o,j)=>`<button class="btn${ECOE.ans!=null?(j===S.a?' ok':j===ECOE.ans?' bad':''):''}" data-eo="${j}" ${ECOE.ans!=null?'disabled':''}>${esc(o)}</button>`).join('')}</div>`;
  if(ECOE.ans!=null)body+=`<button class="btn pri" id="ecoeN">${ECOE.i<ECOE.st.length-1?TL('Siguiente estación →','Next station →','Próxima estação →'):TL('Ver resultado','See result','Ver resultado')}</button>`;
  b.innerHTML=head+body;
  b.querySelector('#ecoeX').onclick=()=>ecoeStop();
  b.querySelectorAll('[data-eo]').forEach(x=>x.onclick=()=>ecoeAnswer(+x.dataset.eo));
  const g=b.querySelector('#ecoeG');if(g){const upd=()=>{const v=b.querySelector('#ecoeGv');if(v&&GONI.on)v.textContent=(document.getElementById('goniRead')||{}).textContent||'';};upd();clearInterval(ECOE.gt);ECOE.gt=setInterval(upd,400);
    g.onclick=()=>{clearInterval(ECOE.gt);const t=(document.getElementById('goniRead')||{}).textContent||'';const v=parseInt(t,10);ecoeAnswer(isNaN(v)?-1:v);};}
  const n=b.querySelector('#ecoeN');if(n)n.onclick=()=>{ECOE.i++;ecoeShow();};}
function ecoeEnd(){ecoeRestore();clearInterval(ECOE.timer);clearInterval(ECOE.gt);ECOE.on=false;ECOE.box.hidden=true;if(GONI.on)setGoni(false);GONI.quiz=null;try{asiaClear();}catch(_){}if(ECOE.hl){ECOE.hl.userData.wk=false;refreshState(ECOE.hl);ECOE.hl=null;}
  const tot=ECOE.st.reduce((a,s)=>a+(s.score||0),0);try{progMark('exam','ecoe',Math.round(tot),ECOE.st.length);}catch(_){}ECOE.last={tot,st:ECOE.st};showTab('lec');renderEcoe();const c=$('#ecoeCard');if(c)c.scrollIntoView({block:'start'});}
function ecoeStop(){ecoeRestore();clearInterval(ECOE.timer);clearInterval(ECOE.gt);ECOE.on=false;ECOE.box.hidden=true;if(GONI.on)setGoni(false);GONI.quiz=null;try{asiaClear();}catch(_){}if(ECOE.hl){ECOE.hl.userData.wk=false;refreshState(ECOE.hl);ECOE.hl=null;}}
async function ecoeStart(){if(AREAS){patchFocus=null;isoSet=null;applySystems();}try{if(typeof loadBanks==='function')await loadBanks();}catch(_){}const kinds=['ident','gonio','derm','mio','caso','kin'];const st=[];
  for(const k of shuf(kinds).concat(shuf(kinds)).slice(0,ECOE.n)){let s=null;for(let t=0;t<5&&!s;t++)s=ecoeMk(k);if(s)st.push(s);}
  ECOE.saved=Object.fromEntries(Object.keys(SYS).map(k=>[k,{on:SYS[k].on,op:SYS[k].op}]));ECOE.st=st;ECOE.i=0;ECOE.on=true;ECOE.last=null;ecoeShow();}
function ecoeRestore(){tapaPon([],ECOE.tap);if(!ECOE.saved)return;for(const k in ECOE.saved)if(SYS[k]){SYS[k].on=ECOE.saved[k].on;SYS[k].op=ECOE.saved[k].op;}ECOE.saved=null;try{syncAllMats();}catch(_){}applySystems();renderSysList();}
const ECOE_K={ident:['Identificación','Identification','Identificação'],gonio:['Goniometría','Goniometry','Goniometria'],derm:['Dermatoma','Dermatome','Dermátomo'],mio:['Miotoma','Myotome','Miótomo'],caso:['Caso clínico','Clinical case','Caso clínico'],kin:['Kinesiología','Kinesiology','Cinesiologia']};
function renderEcoe(){const el=$('#ecoeCard');if(!el)return;
  el.innerHTML=`<p class="muted small">${TL('Un circuito de estaciones cronometradas como en el examen práctico: identificar una estructura, medir con el goniómetro, localizar un dermatoma, reconocer un músculo clave, resolver un caso y una pregunta de kinesiología.','A circuit of timed stations as in the practical exam: identify a structure, measure with the goniometer, place a dermatome, recognise a key muscle, solve a case and a kinesiology question.','Um circuito de estações cronometradas como na prova prática: identificar uma estrutura, medir com o goniômetro, localizar um dermátomo, reconhecer um músculo-chave, resolver um caso e uma pergunta de cinesiologia.')}</p>
   <div class="row" style="gap:6px;flex-wrap:wrap"><span class="small">${TL('Estaciones','Stations','Estações')}</span><div class="seg">${[6,10].map(n=>`<button data-en="${n}" aria-pressed="${ECOE.n===n}">${n}</button>`).join('')}</div>
   <span class="small">${TL('Tiempo','Time','Tempo')}</span><div class="seg">${[60,90,120].map(n=>`<button data-ed="${n}" aria-pressed="${ECOE.dur===n}">${n} s</button>`).join('')}</div></div>
   <button class="btn pri" id="ecoeGo" style="margin-top:8px">${TL('Empezar el circuito','Start the circuit','Começar o circuito')}</button>
   ${ECOE.last?`<div class="card" style="margin-top:8px"><b>${TL('Resultado','Result','Resultado')}: ${ECOE.last.tot} / ${ECOE.last.st.length}</b>${ECOE.last.st.map((s,i)=>`<p class="small" style="margin:4px 0">${s.score===1?'✓':s.score?'±':'✗'} ${i+1}. ${esc(ecoeL(ECOE_K[s.kind]))}: ${s.kind==='gonio'?`${TL('real','true','real')} ${s.a}°${s.got!=null?`, ${TL('tú','you','você')} ${s.got}°`:''}`:esc(s.o[s.a])}</p>`).join('')}</div>`:''}`;
  el.querySelectorAll('[data-en]').forEach(b=>b.onclick=()=>{ECOE.n=+b.dataset.en;renderEcoe();});
  el.querySelectorAll('[data-ed]').forEach(b=>b.onclick=()=>{ECOE.dur=+b.dataset.ed;renderEcoe();});
  el.querySelector('#ecoeGo').onclick=()=>ecoeStart();}
renderEcoe();
/* ───── Imprimir una lección (o guardarla como PDF desde el diálogo de impresión) ───── */
function printLesson(L){if(!L)return;let pa=document.getElementById('printArea');if(!pa){pa=document.createElement('div');pa.id='printArea';document.body.appendChild(pa);}
  const nm=en=>{const r=Object.values(CAT).find(x=>x[1]===en&&x[4]!=='insercion')||Object.values(CAT).find(x=>x[1]===en);return r?nameL(r):en;};
  const QS=Array.isArray(L.q)?L.q:(L.q?[L.q]:[]);
  pa.innerHTML=`<h1>${esc(L.t)}</h1><p class="pmeta">${esc(L.a||'')} · ${esc(L.r||'')} · Corpus Atlas</p>
   ${L.obj?`<h2>${TL('Objetivos','Objectives','Objetivos')}</h2><ul>${L.obj.map(o=>`<li>${esc(o)}</li>`).join('')}</ul>`:''}
   ${L.steps.map((s,i)=>`<h2>${i+1}. ${esc(s.t)}</h2><p>${esc(s.x)}</p><p class="pmeta">${TL('En el modelo','On the model','No modelo')}: ${[...new Set(s.show)].map(en=>esc(nm(en))).join(', ')}</p>`).join('')}
   ${QS.length?`<h2>${TL('Examen','Quiz','Prova')}</h2><ol>${QS.map(q=>`<li><p>${esc(q.p)}</p><ol type="a">${q.o.map(o=>`<li>${esc(o)}</li>`).join('')}</ol></li>`).join('')}</ol>
   <p class="pkey">${TL('Respuestas','Answers','Respostas')}: ${QS.map((q,i)=>`${i+1}${'abcd'[q.a]}`).join(' · ')}</p>`:''}
   <p class="pmeta">Corpus Atlas · ${TL('atlas anatómico libre','free anatomy atlas','atlas anatômico livre')} · CC BY-SA 4.0 · ftjrodriguez-arch.github.io/corpus-atlas</p>`;
  document.body.classList.add('printing');const done=()=>{document.body.classList.remove('printing');removeEventListener('afterprint',done);};addEventListener('afterprint',done);setTimeout(()=>{window.print();setTimeout(done,60000);},50);}
/* ───── Ejercicio terapéutico por patología (data/protocols.json): fases, objetivos, ejercicios animados, criterios y precauciones ───── */
let PROT=null,PROT_I=-1;
function loadProt(){if(PROT)return Promise.resolve(PROT);return fetch('data/protocols.json').then(r=>r.ok?r.json():[]).then(v=>PROT=Array.isArray(v)?v:[]).catch(()=>PROT=[]);}
function renderProt(){const el=$('#protCard');if(!el)return;loadProt().then(P=>{if(!P.length){el.hidden=true;return;}el.hidden=false;const L=a=>TL(a[0],a[1],a[2]);
  let h=`<h3>${TL('Ejercicio terapéutico por patología','Therapeutic exercise by condition','Exercício terapêutico por patologia')}</h3><p class="muted small">${TL('Fases con objetivos, ejercicios (los animados se ven en el modelo), criterios para avanzar y precauciones. Material docente: no sustituye la valoración ni la prescripción individual.','Phases with goals, exercises (animated ones play on the model), criteria to progress and precautions. Teaching material: it does not replace individual assessment and prescription.','Fases com objetivos, exercícios (os animados aparecem no modelo), critérios para avançar e precauções. Material didático: não substitui a avaliação nem a prescrição individual.')}</p>
   <div class="chips">${P.map((x,i)=>`<button data-pi="${i}" aria-pressed="${i===PROT_I}">${esc(L(x.t))}</button>`).join('')}</div>`;
  const x=P[PROT_I];
  if(x){h+=`<p class="small" style="margin-top:8px">${esc(L(x.intro))}</p>`+x.phases.map((ph,k)=>`<div class="protph"><h4>${k+1}. ${esc(L(ph.n))}</h4><p class="small"><b>${TL('Objetivos','Goals','Objetivos')}:</b> ${esc(L(ph.obj))}</p>
      ${ph.ej.map((e,j)=>`<div class="protej"><span><b>${esc(L(e.n))}</b><br><span class="muted">${esc(L(e.dos))}</span></span>${e.ct&&CTESTS.some(c=>c.id===e.ct)?`<button class="btn" data-pe="${k}:${j}" style="flex:none">${TL('Ver','Watch','Ver')}</button>`:''}</div>`).join('')}
      <p class="small"><b>${TL('Para pasar de fase','To progress','Para avançar de fase')}:</b> ${esc(L(ph.crit))}</p><p class="small"><b>${TL('Precauciones','Precautions','Precauções')}:</b> ${esc(L(ph.prec))}</p></div>`).join('')+
     `<p class="small"><b>${TL('Cuándo derivar','When to refer','Quando encaminhar')}:</b> ${esc(L(x.red))}</p><p class="small muted">${TL('Basado en','Based on','Baseado em')}: ${esc(L(x.ref))}</p>`;}
  el.innerHTML=h;
  el.querySelectorAll('[data-pi]').forEach(b=>b.onclick=()=>{PROT_I=+b.dataset.pi===PROT_I?-1:+b.dataset.pi;renderProt();});
  el.querySelectorAll('[data-pe]').forEach(b=>b.onclick=()=>{const [k,j]=b.dataset.pe.split(':').map(Number);const t=CTESTS.find(c=>c.id===P[PROT_I].phases[k].ej[j].ct);if(!t)return;
    if(currentTab!=='mov')showTab('mov');if(isPhone())setSheet('peek');Promise.resolve(ctStart(t)).then(()=>{});});});}
renderProt();
