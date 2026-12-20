/* Rótulos, interfaz y bucle de micro/osteona.html (B10.1). */
/* ───── rótulos: un vértice visible de su propia pieza, sin pisarse ───── */
let lbDirty=true,LB=[];const svg=document.querySelector('#lbs svg');
let ROT=[];
const visM=m=>{for(let o=m;o;o=o.parent){if(!o.visible)return false;}return true;};
function inRot(q){if(q.s&&!q.s.includes(STEP))return false;if(q.i&&!q.i.includes(INT))return false;if(INT==='callo'&&STEP===2&&(q.k==='hematoma'||q.k==='blando'||q.k==='duro')&&M[q.p]&&!M[q.p].visible)return false;return true;}
const ESS={'1.1':['femur','plano'],'1.2':['periostio','compacto','medula','esponjoso','cartilago','endostio'],'1.3':['osteona','havers','volkmann','circunf','periostio'],'1.4':['laminilla','havers','lacuna','vaso'],'1.5':['osteocito','nucleo'],'1.6':['trabecula','cortical','areolas']};
function layoutLabels(){lbDirty=false;LB.forEach(l=>l.el.remove());LB=[];svg.innerHTML='';
  const W=cv.clientWidth,H=cv.clientHeight,topM=$('top').offsetHeight+10,botM=$('esc').offsetHeight+16+($('nota').hidden?0:$('nota').offsetHeight+4),items=[];
  cam.updateMatrixWorld();scene.updateMatrixWorld(true);const cp=cam.position;RC.layers.enableAll();
  const blk=Object.values(M).filter(o=>visM(o)&&!(o.material&&o.material.transparent)&&true);
  const ess=isPh()?(ESS[VIEW+'.'+STEP]||null):null;const lim0=W;
  for(const q of ROT){if(!inRot(q)||q.ocu)continue;if(ess&&!ess.includes(q.k))continue;const m=M[q.p];if(!m||!visM(m))continue;
    if(q.tg){const pt=new THREE.Vector3(...q.tg),dv=pt.clone().sub(cp),dl=dv.length(),fw=new THREE.Vector3();cam.getWorldDirection(fw);if(dl<6||dv.normalize().dot(fw)<.6)continue;
      const pr=pt.clone().project(cam),sx=(pr.x+1)/2*W,sy=(1-pr.y)/2*H;if(pr.z>1||sy<topM||sy>H-botM||sx>lim0||sx<10)continue;if(!items.some(x=>x.key===q.k))items.push({sx,sy,key:q.k,piece:q.p,wx:pt.x,wy:pt.y,wz:pt.z});continue;}
    if(q.scr){RC.layers.enableAll();RC.setFromCamera(new THREE.Vector2(q.scr[0]*2-1,-(q.scr[1]*2-1)),cam);RC.far=1e4;const h=RC.intersectObject(m,false);if(!h.length)continue;const pt=h[0].point,pr=pt.clone().project(cam),sx=(pr.x+1)/2*W,sy=(1-pr.y)/2*H;
      if(sy<topM||sy>H-botM||sx>lim0)continue;if(!items.some(x=>x.key===q.k))items.push({sx,sy,key:q.k,piece:q.p,wx:pt.x,wy:pt.y,wz:pt.z});continue;}
    const pos=m.geometry.attributes.position,n=pos.count,t=new THREE.Vector3(...q.q);m.updateWorldMatrix(true,false);
    const sc=[],mw=m.matrixWorld;for(let i=0;i<n;i++){V.fromBufferAttribute(pos,i).applyMatrix4(mw);sc.push([V.distanceToSquared(t),i]);}
    sc.sort((a,b)=>a[0]-b[0]);let best=null;
    for(let c=0;c<Math.min(500,sc.length)&&!best;c++){const i=sc[c][1];V.fromBufferAttribute(pos,i).applyMatrix4(mw);const d=V.distanceTo(cp);
      const pr=V.clone().project(cam);if(pr.z>1||Math.abs(pr.x)>.97)continue;const sx=(pr.x+1)/2*W,sy=(1-pr.y)/2*H;if(sy<topM||sy>H-botM)continue;
      RC.set(cp,V.clone().sub(cp).normalize());RC.far=d+.01;const h=RC.intersectObjects(blk.filter(o=>o!==m),false);if(h.length&&h[0].distance<d-.35)continue;
      best={sx,sy,key:q.k,piece:q.p,wx:V.x,wy:V.y,wz:V.z};}
    if(best&&!items.some(x=>x.key===best.key))items.push(best);}
  const PSH={es:{vaso:'Vaso',havers:'C. de Havers',laminilla:'Laminilla'},en:{vaso:'Vessel',havers:'Haversian canal',laminilla:'Lamella'}};const nm=k=>(isPh()&&PSH[LANG]&&PSH[LANG][k])||L().fi[k][0],mid=W/2,lo=topM+10,hi=H-botM-4,$l=$('lbs');

  for(const a of items){const el=document.createElement('div');el.className='lb'+(selK===a.key?' sel':'');el.textContent=nm(a.key);el.dataset.k=a.key;el.style.visibility='hidden';$l.appendChild(el);a.el=el;a.w=el.offsetWidth;a.left=a.sx<mid;}
  const paso=Math.min(24,Math.max(18,(hi-lo)/Math.max(1,items.length/2+1)));
  const placeSide=left=>{const arr=items.filter(a=>a.left===left).sort((a,b)=>a.sy-b.sy);let last=lo-paso;for(const a of arr){a.ly=Math.max(a.sy,last+paso);last=a.ly;}
    for(let i=arr.length-1;i>=0;i--){const lm=i===arr.length-1?hi:arr[i+1].ly-paso;if(arr[i].ly>lm)arr[i].ly=lm;}};
  const ex_=a=>a.left?6+a.w:W-6-a.w;
  const sg=(p,q,r)=>(q[0]-p[0])*(r[1]-p[1])-(q[1]-p[1])*(r[0]-p[0]);
  const cruza=(a,b)=>{if(a.left!==b.left)return 0;const A1=[a.sx,a.sy],A2=[ex_(a),a.ly],B1=[b.sx,b.sy],B2=[ex_(b),b.ly];return sg(A1,A2,B1)*sg(A1,A2,B2)<0&&sg(B1,B2,A1)*sg(B1,B2,A2)<0?1:0;};
  const total=()=>{let n=0;for(let i=0;i<items.length;i++)for(let j=i+1;j<items.length;j++)n+=cruza(items[i],items[j]);return n;};
  const swapOpt=()=>{let tot=total();for(let it=0;it<20&&tot>0;it++){let imp=false;for(let i=0;i<items.length;i++)for(let j=i+1;j<items.length;j++){if(items[i].left!==items[j].left)continue;const a=items[i],b=items[j],t=a.ly;a.ly=b.ly;b.ly=t;const n=total();if(n<tot){tot=n;imp=true;}else{b.ly=a.ly;a.ly=t;}}if(!imp)break;}return tot;};
  const evalCfg=()=>{placeSide(true);placeSide(false);return swapOpt();};
  let best0=evalCfg();
  for(let it=0;it<4&&best0>0;it++){let imp=false;for(const a of items){const lefts=items.map(x=>x.left);a.left=!a.left;const n=evalCfg();if(n<best0){best0=n;imp=true;}else{items.forEach((x,i)=>x.left=lefts[i]);evalCfg();}}if(!imp)break;}
  window.__cruces=best0;
  for(const a of items){const el=a.el,x=a.left?6:W-6-a.w;el.style.visibility='';el.style.top=a.ly+'px';el.style.left=x+'px';
    el.onclick=()=>select(a.key);LB.push({el,a});
    const e2=a.left?x+a.w:x,ln=document.createElementNS('http://www.w3.org/2000/svg','line');ln.setAttribute('x1',a.sx);ln.setAttribute('y1',a.sy);ln.setAttribute('x2',e2);ln.setAttribute('y2',a.ly);svg.appendChild(ln);
    const ci=document.createElementNS('http://www.w3.org/2000/svg','circle');ci.setAttribute('cx',a.sx);ci.setAttribute('cy',a.sy);ci.setAttribute('r',3);ci.setAttribute('class','pt');svg.appendChild(ci);}
  window.__lb=LB.map(l=>({k:l.a.key,pieza:l.a.piece,sx:l.a.sx,sy:l.a.sy,wx:l.a.wx,wy:l.a.wy,wz:l.a.wz,x:l.el.offsetLeft,y:l.el.offsetTop,w:l.el.offsetWidth,h:l.el.offsetHeight}));}
function pick(e){const r=cv.getBoundingClientRect();RC.layers.enableAll();RC.setFromCamera(new THREE.Vector2((e.clientX-r.left)/r.width*2-1,-((e.clientY-r.top)/r.height)*2+1),cam);
  const ms=Object.values(M).filter(o=>visM(o)&&true);RC.far=1e4;const h=RC.intersectObjects(ms,false);if(!h.length)return;
  const nomb=h[0].object.name;const q=ROT.find(q=>q.p===nomb&&inRot(q));if(q)select(q.k);}
/* ───── interfaz ───── */
function select(k){selK=k;ui(false);lbDirty=true;}
const NPV=()=>T.es.pasos[1].length;
function ui(full=true){document.documentElement.lang=LANG;const t=L();$('ttl').textContent=t.ttl;$('esc').textContent=innerWidth<=700?t.esc2:t.esc;$('load').textContent=DATA?'':t.carga;
  const nt=$('nota');nt.hidden=false;nt.textContent=t.notas[VIEW];
  const vw=$('vw');vw.innerHTML='';t.views.forEach((n,i)=>{const b=document.createElement('button');b.type='button';b.textContent=n;b.setAttribute('aria-pressed',i+1===VIEW);if(i+1===VIEW)b.className='on';b.onclick=()=>setView(i+1);vw.append(b);});
  const np=NPV(),k=STEP,ps=t.pasos[VIEW][k-1];
  let s='<h2>'+t.views[VIEW-1]+'</h2><div class="sub">'+ps[0]+'</div>';
  s+='<div id="tl"><button id="bAt" type="button">'+t.atras+'</button><button id="bPa" type="button">'+t.paso+'</button><button id="bPl" type="button" class="'+(ST.mov?'on':'')+'">'+(ST.mov?t.pausa:(INT==='callo'&&STEP===2?t.avanza:t.play))+'</button><button id="bLe" type="button" class="'+(ST.slow?'on':'')+'" aria-pressed="'+ST.slow+'">'+t.lento+'</button><button id="bAu" type="button" class="'+(ST.auto?'on':'')+'" aria-pressed="'+ST.auto+'">'+t.auto+'</button></div>';
  if(INT==='callo'&&STEP===2)s+='<div id="pos"><label>'+t.faseT+': <b>'+t.fase[stage()]+'</b> <input id="rng" type="range" min="0" max="1000" value="'+Math.round(ST.w*1000)+'"></label></div>';
  s+='<div id="tl2">'+Array.from({length:np},(_,i)=>'<button type="button" class="chip'+(i+1===k?' on':'')+'" data-k="'+(i+1)+'" aria-label="'+t.pasos[VIEW][i][0]+'">'+(i+1)+'</button>').join('')+'</div>';
  s+='<div id="viaje"><b>'+t.viajeT+'</b> '+t.viaje.map((x,i)=>'<span class="vj'+(i+1===k?' on':'')+(i+1<k?' ya':'')+'" data-k="'+(i+1)+'">'+x+'</span>').join('<i>›</i>')+'</div>';
  let sp='<div id="paso"><b>'+k+'/'+np+' · '+ps[0]+'</b><br>'+ps[1]+'<span class="ci">'+ps[2]+'</span></div>';
  if(INTS[VIEW].length>1)sp+='<div id="ints"><span class="lab">'+t.intl+':</span>'+INTS[VIEW].map(i=>'<button type="button" data-i="'+i+'" class="'+(INT===i?'on':'')+'">'+t.ints[i]+'</button>').join('')+'</div>';
  const leg=t.leg[1];
  const sc=leg?'<div id="leg">'+leg.map(x=>'<span class="lg"><i style="background:'+x[0]+'"></i>'+x[1]+'</span>').join('')+'</div>':'';
  s+=isPh()?sc+sp:sp+sc;
  if(DATA&&isPh()){const ls=ROT.filter(q=>inRot(q)&&M[q.p]&&visM(M[q.p]));const seen=new Set();s+='<div id="lista"><span class="lab">'+t.lista+':</span> '+ls.filter(q=>!seen.has(q.k)&&seen.add(q.k)).map(q=>'<button type="button" data-k="'+q.k+'" class="chip'+(selK===q.k?' on':'')+'">'+t.fi[q.k][0]+'</button>').join(' ')+'</div>';}
  if(selK&&t.fi[selK]){const f=t.fi[selK];s+='<div class="ficha"><b>'+f[0]+'</b><br>'+f[1]+'</div>';}else s+='<div class="cita">'+t.nolab+'</div>';
  const c=INT!=='nor'&&t.int[INT]?t.int[INT]:t.clin[VIEW];s+='<div class="clin" id="clin"><b>'+t.cl+' · '+c[0]+'</b><br>'+c[1]+'</div><div class="pend">'+t.pend+'</div><div class="src">'+t.esc+' '+t.src+'</div>';
  $('side').innerHTML=s;
  $('bAt').onclick=()=>goStep(k-1);$('bPa').onclick=()=>goStep(k+1);$('bPl').onclick=()=>{ST.mov=!ST.mov;ui(false);};
  $('bLe').onclick=()=>{ST.slow=!ST.slow;ui(false);};$('bAu').onclick=()=>{ST.auto=!ST.auto;ST.next=performance.now()+7000;ui(false);};
  if($('rng'))$('rng').oninput=e=>{const a=stage();ST.w=+e.target.value/1000;ST.mov=false;if(stage()!==a){aplica();lbDirty=true;ui(false);}else dirty=true;};
  document.querySelectorAll('#tl2 .chip').forEach(b=>b.onclick=()=>goStep(+b.dataset.k));document.querySelectorAll('#lista .chip').forEach(b=>b.onclick=()=>select(b.dataset.k));
  document.querySelectorAll('#ints [data-i]').forEach(b=>b.onclick=()=>setInt(b.dataset.i));document.querySelectorAll('#viaje .vj').forEach(b=>b.onclick=()=>goStep(+b.dataset.k));
  $('bAt').disabled=k<=1;$('bPa').disabled=k>=np;dirty=true;}
function goStep(k){k=cl(k,1,NPV());STEP=k;if(!(INT==='callo'&&k===2))ST.w=0;aplica();fit();ui(false);lbDirty=true;}
function setInt(i){INT=i;if((i==='osteoporosis'||i==='callo')&&STEP!==2&&!(i==='osteoporosis'&&STEP===6))STEP=2;ST.w=i==='callo'?.5:0;aplica();fit();ui(false);lbDirty=true;}
function setView(v){STEP=1;selK=null;INT='nor';ST.w=0;aplica();fit(true);ui();lbDirty=true;}
function size(){const w=cv.clientWidth,h=cv.clientHeight;if(!w||!h)return;R.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix();if(DATA)fit(true);lbDirty=true;dirty=true;}
addEventListener('resize',size);
/* ───── bucle ───── */
let last=performance.now(),lt=0;
function frame(now){requestAnimationFrame(frame);const dt=Math.min(.1,(now-last)/1000);last=now;
  if(window.__ostFix!==undefined){const a0=stage();ST.w=window.__ostFix;ST.mov=false;if(stage()!==a0){aplica();lbDirty=true;ui(false);}}
  if(DATA&&ST.mov){if(INT==='callo'&&STEP===2){const a=stage();ST.w+=dt/(ST.slow?24:9);if(ST.w>1)ST.w=0;if(stage()!==a){aplica();lbDirty=true;ui(false);}}else{orb.th+=dt*(ST.slow?.12:.3);lbDirty=true;}dirty=true;}
  if(ST.auto&&DATA&&now>(ST.next||0)){if(STEP>=NPV())ST.auto=false;else goStep(STEP+1);ST.next=now+7000;ui(false);}
  stepTw(now);camUp();
  if(lbDirty&&DATA&&now-lt>120&&!P.size){lt=now;layoutLabels();dirty=true;}
  if(!dirty)return;dirty=false;
  key.position.copy(cam.position).add(V.set(orb.r*.4,orb.r*.7,orb.r*.2));rim.position.set(-cam.position.x*.6,cam.position.y*.3,-cam.position.z);
  cam.layers.set(0);R.setViewport(0,0,cv.clientWidth,cv.clientHeight);R.clear();R.render(scene,cam);}
addEventListener('message',e=>{const d=e.data||{};if(d.osteona==='lang'){LANG=d.lang==='es'?'es':'en';ui();lbDirty=true;}if(d.osteona==='step'&&d.s>=1)goStep(+d.s);if(d.osteona==='int')setInt(d.i);});
size();ui();requestAnimationFrame(frame);
const dl=new THREE.DRACOLoader();dl.setDecoderPath('../draco/');const gl=new THREE.GLTFLoader();gl.setDRACOLoader(dl);
fetch('osteona.json').then(r=>r.json()).then(j=>{DATA=j;Object.assign(PM,j.piezas);ROT=j.rot;
 gl.load('osteona.glb',g=>{
  g.scene.traverse(o=>{if(!o.isMesh)return;const p=PM[o.name];if(!p)return;
   o.geometry.computeVertexNormals();const mt=VCM();mt.roughness=.5;
   const m=new THREE.Mesh(o.geometry,mt);m.name=o.name;m.userData.p=p;
   if(p.op<1){mt.transparent=true;mt.opacity=p.op;mt.depthWrite=false;}M[o.name]=m;scene.add(m);});
  const vs=Q.get('s'),vi=Q.get('i');if(vi&&INTS[1].includes(vi))INT=vi;if(vs)STEP=cl(+vs,1,NPV());if(INT==='callo')ST.w=.5;
  aplica();fit(true);ui();lbDirty=true;window.__ost={M,PM,orb,ST,cam,scene,R,get STEP(){return STEP;},get INT(){return INT;},setView,goStep,setInt,select,pose(){},fit(){fit(true);},redraw(){dirty=true;lbDirty=true;},get DATA(){return DATA;},stage};
 },undefined,e=>{console.error(e);$('load').textContent='Error';});});
