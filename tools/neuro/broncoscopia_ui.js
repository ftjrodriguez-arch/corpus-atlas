/* Rótulos, interfaz y bucle de micro/broncoscopia.html (B10.2). */
/* ───── rótulos: un vértice visible de su propia pieza, sin pisarse ───── */
let lbDirty=true,LB=[];const svg=document.querySelector('#lbs svg');
let ROT=[];
const visM=m=>{for(let o=m;o;o=o.parent){if(!o.visible)return false;}return true;};
function inRot(q){if(!q.v.includes(VIEW))return false;if(q.s&&!q.s.includes(STEP))return false;if(q.i&&!q.i.includes(INT))return false;if(q.w&&VIEW===2&&(ST.w<q.w[0]||ST.w>q.w[1]))return false;return true;}
const ESS={'1.1':['tra','cart','cri'],'1.2':['car','bpd','bpi'],'1.3':['bpd','lsd','int','lid'],'1.4':['bpi','lsi','lii'],'2.1':['anillos','membrana','luz'],'2.2':['car','obd','obi','tumor'],'2.3':['obd3','lobsup','cuerpo'],'2.4':['obi4','lobsupi','lobinfi']};
function layoutLabels(){lbDirty=false;LB.forEach(l=>l.el.remove());LB=[];svg.innerHTML='';
  const W=cv.clientWidth,H=cv.clientHeight,topM=$('top').offsetHeight+10,botM=$('esc').offsetHeight+16+($('nota').hidden?0:$('nota').offsetHeight+4),items=[];
  cam.updateMatrixWorld();scene.updateMatrixWorld(true);const cp=cam.position;RC.layers.enableAll();
  const blk=Object.values(M).filter(o=>visM(o)&&!(o.material&&o.material.transparent)&&(VIEW!==2||o.layers.test(cam.layers)));
  const ess=isPh()?(ESS[VIEW+'.'+STEP]||null):null;const lim0=VIEW===2?W-Math.min(W*.36,300)-12:W;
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
  const nm=k=>L().fi[k][0],mid=W/2,lo=topM+10,hi=H-botM-4,$l=$('lbs');
  const lim=VIEW===2?Math.min(W*.62,W-Math.min(W*.4,300)-18):W;
  for(const a of items){const el=document.createElement('div');el.className='lb'+(selK===a.key?' sel':'');el.textContent=nm(a.key);el.dataset.k=a.key;el.style.visibility='hidden';$l.appendChild(el);a.el=el;a.w=el.offsetWidth;a.left=a.sx<mid;}
  const paso=Math.min(24,Math.max(18,(hi-lo)/Math.max(1,items.length/2+1)));
  const placeSide=left=>{const arr=items.filter(a=>a.left===left).sort((a,b)=>a.sy-b.sy);const sM=Math.min(W*(isPh()?.36:.34),300),hh=(!left&&VIEW===2)?(isPh()?hi-sM-10:Math.min(hi,H-sM-18)):hi;let last=lo-paso;for(const a of arr){a.ly=Math.max(a.sy,last+paso);last=a.ly;}
    for(let i=arr.length-1;i>=0;i--){const lm=i===arr.length-1?hh:arr[i+1].ly-paso;if(arr[i].ly>lm)arr[i].ly=lm;}};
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
  const ms=Object.values(M).filter(o=>visM(o)&&(VIEW!==2||o.layers.test(cam.layers)));RC.far=1e4;const h=RC.intersectObjects(ms,false);if(!h.length)return;
  const nomb=h[0].object.name;const q=ROT.find(q=>q.p===nomb&&inRot(q));if(q)select(q.k);}
/* ───── interfaz ───── */
function select(k){selK=k;ui(false);lbDirty=true;}
const NPV=()=>T.es.pasos[VIEW].length;
function ui(full=true){document.documentElement.lang=LANG;const t=L();$('ttl').textContent=t.ttl;$('esc').textContent=innerWidth<=700?t.esc2:t.esc;$('load').textContent=DATA?'':t.carga;
  const nt=$('nota');nt.hidden=false;nt.textContent=t.notas[VIEW];
  const vw=$('vw');vw.innerHTML='';t.views.forEach((n,i)=>{const b=document.createElement('button');b.type='button';b.textContent=n;b.setAttribute('aria-pressed',i+1===VIEW);if(i+1===VIEW)b.className='on';b.onclick=()=>setView(i+1);vw.append(b);});
  const np=NPV(),k=STEP,ps=t.pasos[VIEW][k-1];
  let s='<h2>'+t.views[VIEW-1]+'</h2><div class="sub">'+ps[0]+'</div>';
  s+='<div id="tl"><button id="bAt" type="button">'+t.atras+'</button><button id="bPa" type="button">'+t.paso+'</button><button id="bPl" type="button" class="'+(ST.mov?'on':'')+'">'+(ST.mov?t.pausa:(VIEW===2?t.avanza:t.play))+'</button><button id="bLe" type="button" class="'+(ST.slow?'on':'')+'" aria-pressed="'+ST.slow+'">'+t.lento+'</button><button id="bAu" type="button" class="'+(ST.auto?'on':'')+'" aria-pressed="'+ST.auto+'">'+t.auto+'</button></div>';
  if(VIEW===2)s+='<div id="pos"><label>'+t.pos+' <input id="rng" type="range" min="0" max="1000" value="'+Math.round(ST.w*1000)+'"></label><button id="bMi" type="button">'+t.mirar+'</button></div>';
  s+='<div id="tl2">'+Array.from({length:np},(_,i)=>'<button type="button" class="chip'+(i+1===k?' on':'')+'" data-k="'+(i+1)+'" aria-label="'+t.pasos[VIEW][i][0]+'">'+(i+1)+'</button>').join('')+'</div>';
  
  let sp='<div id="paso"><b>'+k+'/'+np+' · '+ps[0]+'</b><br>'+ps[1]+'<span class="ci">'+ps[2]+'</span></div>';
  if(INTS[VIEW].length>1)sp+='<div id="ints"><span class="lab">'+t.intl+':</span>'+INTS[VIEW].map(i=>'<button type="button" data-i="'+i+'" class="'+(INT===i?'on':'')+'">'+t.ints[i]+'</button>').join('')+'</div>';
  const leg=t.leg[VIEW];
  const sc=leg?'<div id="leg">'+leg.map(x=>'<span class="lg"><i style="background:'+x[0]+'"></i>'+x[1]+'</span>').join('')+'</div>':'';
  s+=isPh()?sc+sp:sp+sc;
  if(DATA&&isPh()){const ls=ROT.filter(q=>inRot(q)&&M[q.p]&&visM(M[q.p]));const seen=new Set();s+='<div id="lista"><span class="lab">'+t.lista+':</span> '+ls.filter(q=>!seen.has(q.k)&&seen.add(q.k)).map(q=>'<button type="button" data-k="'+q.k+'" class="chip'+(selK===q.k?' on':'')+'">'+t.fi[q.k][0]+'</button>').join(' ')+'</div>';}
  if(selK&&t.fi[selK]){const f=t.fi[selK];s+='<div class="ficha"><b>'+f[0]+'</b><br>'+f[1]+'</div>';}else s+='<div class="cita">'+t.nolab+'</div>';
  const c=INT!=='nor'&&t.int[INT]?t.int[INT]:t.clin[VIEW];s+='<div class="clin" id="clin"><b>'+t.cl+' · '+c[0]+'</b><br>'+c[1]+'</div><div class="pend">'+t.pend+'</div><div class="src">'+t.esc+' '+t.src+'</div>';
  $('side').innerHTML=s;
  $('bAt').onclick=()=>goStep(k-1);$('bPa').onclick=()=>goStep(k+1);$('bPl').onclick=()=>{ST.mov=!ST.mov;ui(false);};
  $('bLe').onclick=()=>{ST.slow=!ST.slow;ui(false);};$('bAu').onclick=()=>{ST.auto=!ST.auto;ST.next=performance.now()+7000;ui(false);};
  if($('rng'))$('rng').oninput=e=>{ST.w=+e.target.value/1000;ST.mov=false;dirty=true;lbDirty=true;};if($('bMi'))$('bMi').onclick=()=>{eye.yaw=Math.abs(eye.yaw)>1.5?0:Math.PI;eye.pit=0;dirty=true;lbDirty=true;};
  document.querySelectorAll('#tl2 .chip').forEach(b=>b.onclick=()=>goStep(+b.dataset.k));document.querySelectorAll('#lista .chip').forEach(b=>b.onclick=()=>select(b.dataset.k));
  document.querySelectorAll('#ints [data-i]').forEach(b=>b.onclick=()=>setInt(b.dataset.i));document.querySelectorAll('#viaje .vj').forEach(b=>b.onclick=()=>goStep(+b.dataset.k));
  $('bAt').disabled=k<=1;$('bPa').disabled=k>=np;dirty=true;}
function goStep(k){k=cl(k,1,NPV());STEP=k;ST.w=VIEW===2?(k===1?.02:k===2?.35:.02):0;eye.yaw=0;eye.pit=0;PKEY='';aplica();fit();ui(false);lbDirty=true;}
function setInt(i){INT=i;if(i==='cuerpo'){VIEW=2;STEP=3;ST.w=.02;}if(i==='tumor'){VIEW=2;STEP=2;ST.w=.35;}if(i==='nor'&&false){}PKEY='';aplica();fit(true);ui();lbDirty=true;}
function setView(v){VIEW=v;STEP=1;selK=null;INT='nor';ST.w=v===2?.02:0;ST.mov=v===2;ST.auto=false;eye.yaw=0;eye.pit=0;PKEY='';hemi.intensity=v===2?.32:.8;head.intensity=v===2?.95:0;scene.fog=v===2?new THREE.FogExp2(0x1f0808,.018):null;aplica();fit(true);ui();lbDirty=true;}
function size(){const w=cv.clientWidth,h=cv.clientHeight;if(!w||!h)return;R.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix();if(DATA)fit(true);lbDirty=true;dirty=true;}
addEventListener('resize',size);
/* ───── mapa (vista 2): el órgano del atlas con la posición del endoscopio ───── */
const MAPB={1:[-80,95,-150,72,-70,40],2:[-80,95,-150,72,-70,40],3:[-80,95,-150,72,-70,40],4:[-80,95,-150,72,-70,40]};
let mapLine=null,mapDot=null;
function mapObj(){if(mapLine)return;const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(300),3));mapLine=new THREE.Line(g,new THREE.LineBasicMaterial({color:0xfde047}));mapLine.frustumCulled=false;mapLine.layers.set(2);scene.add(mapLine);
  const g2=new THREE.BufferGeometry();g2.setAttribute('position',new THREE.BufferAttribute(new Float32Array(3),3));mapDot=new THREE.Points(g2,new THREE.PointsMaterial({color:0xef4444,size:9,sizeAttenuation:false}));mapDot.frustumCulled=false;mapDot.layers.set(2);scene.add(mapDot);}
function mapUpdate(){mapObj();const rt=RT['e'+STEP];const on=VIEW===2&&rt;mapLine.visible=!!on;mapDot.visible=!!on;if(!on)return;const a=mapLine.geometry.attributes.position;let n=0;for(let i=0;i<rt.length&&n<100;i+=Math.max(1,Math.floor(rt.length/90))){a.setXYZ(n++,rt[i].x,rt[i].y,rt[i].z);}
  while(n<100)a.setXYZ(n++,rt[rt.length-1].x,rt[rt.length-1].y,rt[rt.length-1].z);a.needsUpdate=true;mapLine.geometry.setDrawRange(0,n);const p=samp(rt,ST.w,V4);mapDot.geometry.attributes.position.setXYZ(0,p.x,p.y,p.z);mapDot.geometry.attributes.position.needsUpdate=true;}
function drawMap(){const W=cv.clientWidth,H=cv.clientHeight,s=Math.round(Math.min(W*(isPh()?.36:.34),300));const x=W-s-8,y=isPh()?$('esc').offsetHeight+($('nota').hidden?0:$('nota').offsetHeight+4)+16:8;
  window.__mapa={x,y:H-y-s,w:s,h:s};const b=MAPB[STEP],cx=(b[0]+b[1])/2,cy=(b[2]+b[3])/2,cz=(b[4]+b[5])/2,r=Math.max(b[3]-b[2],b[1]-b[0])/(2*Math.tan(THREE.MathUtils.degToRad(15)))*1.15+(b[5]-b[4])*.3;
  cam2.aspect=1;cam2.position.set(cx,cy,cz+r);cam2.up.set(0,1,0);cam2.lookAt(cx,cy,cz);cam2.updateProjectionMatrix();cam2.layers.set(2);
  R.setScissorTest(true);R.setViewport(x,y,s,s);R.setScissor(x,y,s,s);R.clearDepth();const old=scene.fog;scene.fog=null;R.setClearColor(0x0b1120,.88);R.clear(true,true,false);R.setClearColor(0x000000,0);R.render(scene,cam2);scene.fog=old;R.setScissorTest(false);R.setViewport(0,0,W,H);}
/* ───── bucle ───── */
let last=performance.now(),lt=0;
function frame(now){requestAnimationFrame(frame);const dt=Math.min(.1,(now-last)/1000);last=now;
  if(window.__broFix!==undefined){ST.w=window.__broFix;ST.mov=false;}
  if(DATA&&ST.mov){if(VIEW===2){ST.w+=dt/(ST.slow?36:14);if(ST.w>1){ST.w=0;if(ST.auto&&STEP<NPV())goStep(STEP+1);}lbDirty=true;}else orb.th+=dt*(ST.slow?.1:.25);dirty=true;lbDirty=true;}
  if(ST.auto&&!ST.mov&&DATA&&now>ST.next){if(STEP>=NPV())ST.auto=false;else goStep(STEP+1);ST.next=now+7000;ui(false);}
  stepTw(now);camUp();
  if(lbDirty&&DATA&&now-lt>(VIEW===2?260:120)&&!P.size){lt=now;layoutLabels();dirty=true;}
  
  if(DATA&&VIEW===2)dirty=true;
  if(!dirty)return;dirty=false;
  key.position.copy(cam.position).add(V.set(orb.r*.4,orb.r*.7,orb.r*.2));rim.position.set(-cam.position.x*.6,cam.position.y*.3,-cam.position.z);
  R.toneMappingExposure=VIEW===2?.78:1.0;cam.layers.set(0);cam.layers.enable(1);R.setViewport(0,0,cv.clientWidth,cv.clientHeight);R.clear();
  if(VIEW===2)mapUpdate();R.render(scene,cam);if(VIEW===2){drawMap();}}
addEventListener('message',e=>{const d=e.data||{};if(d.broncoscopia==='lang'){LANG=d.lang==='es'?'es':'en';ui();lbDirty=true;}if(d.broncoscopia==='view'&&d.v>=1&&d.v<=2)setView(+d.v);if(d.broncoscopia==='step'&&d.s>=1)goStep(+d.s);if(d.broncoscopia==='int')setInt(d.i);});
hemi.layers.enable(2);key.layers.enable(2);rim.layers.enable(2);
size();ui();requestAnimationFrame(frame);
const dl=new THREE.DRACOLoader();dl.setDecoderPath('../draco/');const gl=new THREE.GLTFLoader();gl.setDRACOLoader(dl);
fetch('broncoscopia.json').then(r=>r.json()).then(j=>{DATA=j;Object.assign(PM,j.piezas);ROT=j.rot;rutas();
 gl.load('broncoscopia.glb',g=>{
  g.scene.traverse(o=>{if(!o.isMesh)return;const p=PM[o.name];if(!p)return;
   o.geometry.computeVertexNormals();const mt=VCM();mt.roughness=/^l_/.test(o.name)?.34:.55;
   const m=new THREE.Mesh(o.geometry,mt);m.name=o.name;m.userData.p=p;
   if(p.op<1){mt.transparent=true;mt.opacity=p.op;mt.depthWrite=false;}M[o.name]=m;scene.add(m);});
  const vs=Q.get('s'),vi=Q.get('i');if(vi&&(vi==='cuerpo'||vi==='tumor')){INT=vi;VIEW=2;}if(vs)STEP=cl(+vs,1,NPV());if(VIEW===2)ST.w=.02;hemi.intensity=VIEW===2?.32:.8;head.intensity=VIEW===2?.95:0;if(VIEW===2)scene.fog=new THREE.FogExp2(0x1f0808,.018);
  aplica();fit(true);ui();lbDirty=true;window.__bro={M,PM,orb,eye,ST,cam,scene,R,RT,get STEP(){return STEP;},get VIEW(){return VIEW;},get INT(){return INT;},setView,goStep,setInt,select,fit(){fit(true);},redraw(){dirty=true;lbDirty=true;},get DATA(){return DATA;}};
 },undefined,e=>{console.error(e);$('load').textContent='Error';});});
