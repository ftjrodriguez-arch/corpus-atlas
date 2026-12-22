/* Tráiler del músculo: del bíceps a las cabezas de miosina y vuelta al brazo. Guion y fuentes: trailers/guiones/musculo.json.
   Brazo y flexión del codo: los de la app, sin retocar (modelos/brazo.bin; ver movimiento.js). Lo microscópico: micro/contraccion.glb, con la misma
   colocación de filamentos y el mismo ciclo que micro/contraccion.html (músculo genérico y esquema no a escala: no se rotula como bíceps). */
for(const f of ['movimiento','micro3d'])if(f==='movimiento'?typeof MOV==='undefined':typeof M3==='undefined')document.write(`<script src="${f}.js"><\/script>`);
(()=>{const {V,ss,cl,mix}=TR,PI=Math.PI,E=.001;let G={},pt={},todo=[],K;const B={},U={};const M4=new THREE.Matrix4(),Q=new THREE.Quaternion(),Eu=new THREE.Euler(),P3=V(0,0,0),S3=V(1,1,1),h1=(i,k)=>M3.h1(i,k);
const ver=o=>{const a=new Map();for(const k in o)for(const id of G[k])a.set(id,o[k]);for(const id of todo)TR.op([id],a.get(id)||0);};
const luz=(k=.95,r1=.8,r2=.7,env=.3)=>{TR.luz.k=k;TR.luz.r1=r1;TR.luz.r2=r2;TR.luz.env=env;};
/* grupos microscópicos: unidades del modelo × 0,001 */
const gr=n=>{const g=new THREE.Group();g.scale.setScalar(E);TR.S.add(g);return B[n]=g;};
const solo=n=>{for(const k in B)B[k].visible=k===n;};
const pon=(g,id,m)=>{const x=TR.p[id];TR.pinta(id,m);x.material=m;g.add(x);return x;};
/* algunas partes de las plantillas traen las caras hacia dentro: cada trozo suelto se orienta por el signo de su volumen y se recalculan las normales */
const orienta=g=>{const a=g.attributes.position,I=g.index.array,K=new Map(),w=new Uint32Array(a.count);for(let i=0;i<a.count;i++){const h=[a.getX(i),a.getY(i),a.getZ(i)].map(v=>Math.round(v*500)).join();if(!K.has(h))K.set(h,i);w[i]=K.get(h);}
 const F=w.slice(),f=i=>{while(F[i]!==i)i=F[i]=F[F[i]];return i;};for(let t=0;t<I.length;t+=3){F[f(w[I[t]])]=f(w[I[t+1]]);F[f(w[I[t+1]])]=f(w[I[t+2]]);}
 const v=new Map(),A=V(0,0,0),B=V(0,0,0),D=V(0,0,0);for(let t=0;t<I.length;t+=3){A.fromBufferAttribute(a,I[t]);B.fromBufferAttribute(a,I[t+1]);D.fromBufferAttribute(a,I[t+2]);const k=f(w[I[t]]);v.set(k,(v.get(k)||0)+A.dot(B.cross(D)));}
 const N=new Float32Array(a.count*3);for(let t=0;t<I.length;t+=3){if(v.get(f(w[I[t]]))<0){const x=I[t+1];I[t+1]=I[t+2];I[t+2]=x;}A.fromBufferAttribute(a,I[t]);B.fromBufferAttribute(a,I[t+1]).sub(A);D.fromBufferAttribute(a,I[t+2]).sub(A);B.cross(D);for(let k=0;k<3;k++){const q=w[I[t+k]]*3;N[q]+=B.x;N[q+1]+=B.y;N[q+2]+=B.z;}}
 const O=new Float32Array(a.count*3);for(let i=0;i<a.count;i++){const q=w[i]*3,l=Math.hypot(N[q],N[q+1],N[q+2])||1;for(let k=0;k<3;k++)O[i*3+k]=N[q+k]/l;}g.setAttribute('normal',new THREE.BufferAttribute(O,3));g.index.needsUpdate=true;};
const inst=(g,geo,m,n)=>{const I=M3.inst(geo,m,n,{});g.add(I);return I;};
const W=(x,y,z)=>V(x*E,y*E,z*E);
/* carne: hebras a lo largo de x; con uX la pieza se retira a partir de ese punto */
const hebra=(k=1)=>`{vec3 q=vPo*vec3(.05,1.,1.)*${k.toFixed(2)};float s=fb(q)*.6+fb(q*3.1+4.)*.4;diffuseColor.rgb*=mix(.45,1.5,s);}`;
const corta=n=>({fdef:'uniform float uX;',frag:'if(vPo.x>uX+(fb(vPo*.12)-.5)*16.)discard;',u:{uX:U[n]={value:999}}});
/* proteínas: color propio, relieve de grumos y borde iluminado */
const prot=(c,b,o={})=>M3.piel({color:c,borde:b||c,kb:o.kb??.35,esc:.9,rel:.7,rug:.5,humedo:.3,...o});
/* ── sarcómeros en cadena: copias = desplazamientos de miofibrillas vecinas; L = distancia de Z a Z ── */
function sarco(g,copias,n,cab,o={}){const RT=K.DT/Math.sqrt(3),th=[[0,0]],fi=[],T={gru:[],act:[],reg:[],tit:[],z:[],m:[],cab:[]};
 for(let k=0;k<6;k++)th.push([K.DT*Math.cos(k*PI/3),K.DT*Math.sin(k*PI/3)]);for(let r=1;r<3;r++)for(let k=0;k<6;k++)fi.push([r*RT*Math.cos((30+60*k)*PI/180),r*RT*Math.sin((30+60*k)*PI/180)]);
 const qe=(x,y,z,or)=>new THREE.Quaternion().setFromEuler(new THREE.Euler(x,y,z,or||'XYZ'));
 copias.forEach(([dy,dz],c)=>{for(let j=0;j<=n;j++)T.z.push({j:j-.5,x:0,y:dy,z:dz,q:qe(0,0,0)});for(let j=0;j<n;j++){T.m.push({j,x:0,y:dy,z:dz,q:qe(0,0,0)});
  th.forEach(([y,z],q)=>{T.gru.push({j,x:0,y:y+dy,z:z+dz,q:qe(q*.9,0,0)});for(const s of [-1,1])T.tit.push({j:j+s*.5,x:0,y:y+dy,z:z+dz,q:qe(0,s>0?PI:0,0),t:1});
   if(cab(c,j))for(const s of [-1,1])for(let i=0;i<15;i+=c?2:1)for(let k=0;k<3;k++)T.cab.push({j,x:s*(K.BARE+3+i*4.3),y:y+dy,z:z+dz,q:qe(i*40*PI/180+k*2*PI/3+q*.4,s<0?PI:0,0,'YXZ')});});
  for(const s of [-1,1])fi.forEach(([y,z],q)=>{const a={j:j+s*.5,x:0,y:y+dy,z:z+dz,q:qe(s>0?1.3+q:q*.7,s>0?PI:0,0)};T.act.push(a);T.reg.push({...a,q:a.q.clone().multiply(qe(.5,0,0))});});}});
 const N={gru:'tpl_grueso',act:'tpl_actina',reg:'tpl_regulador',tit:'tpl_titina',z:'tpl_z',m:'tpl_m',cab:'tpl_cabeza'},I={};for(const k in N)I[k]=inst(g,TR.p[N[k]].geometry,o.mat[k],T[k].length);
 let ult=-1;return {I,pon(L,c0=(n-1)/2){if(L===ult)return;ult=L;for(const k in N){T[k].forEach((a,i)=>{P3.set((a.j-c0)*L+a.x,a.y,a.z);S3.set(a.t?Math.max(.12,(L/2-K.HT)/43):1,1,1);I[k].setMatrixAt(i,M4.compose(P3,a.q,S3));});I[k].instanceMatrix.needsUpdate=true;}}};}
let S4,S6,C={};const kx0=(s,a,g)=>-2.75+s*1.85+a*5.5+g*1.75;
const e=(t,a,b)=>ss(a,a+b,t);
/* ciclo de puentes cruzados: t de 0 a 5 = una vuelta (igual que en micro/contraccion.html); cada vuelta corre la actina 5,5 nm del esquema */
function ciclo(t){const v=Math.floor(t/5);t-=v*5;const sU=e(t,1.3,.5)-e(t,2,.6),aU=e(t,2,.6)-e(t,3.1,.6),gU=e(t,3.1,.6)-e(t,4.15,.7),dx=-3.75*e(t,3.1,.6)-1.75*e(t,4.15,.7)-5.5*v;
 for(const h of C.cab){const m=h.morphTargetInfluences;m[0]=sU;m[1]=aU;m[2]=gU;}
 C.ga.position.x=K.GRX+dx+11;C.gb.position.x=K.GRX+dx+11;
 const KR=[-2.75,0],KS=[-.9,-2.9],KA=[2.75,-1.7],KG=[-1,-.1];
 C.nuc.forEach((n,i)=>{const x=K.HX[i],ky=K.KY[i],kx=KR[0]+sU*(KS[0]-KR[0])+aU*(KA[0]-KR[0])+gU*(KG[0]-KR[0]),yy=ky+sU*KS[1]+aU*KA[1]+gU*KG[1],s=V(x+kx+.5,yy-.4,3.4),lejos=V(x+13,ky-3,14);
  const at=t<1?0:t<2?1:1-e(t,2,.35);n.atp.visible=at>.01;n.atp.position.copy(lejos).lerp(s,e(t,1,.45));n.atp.scale.setScalar(Math.max(.01,at*e(t,1,.15))*.95);
  const d=e(t,2.35,.2),po=e(t,3.1,.55),ao=e(t,4.15,.7);n.adp.visible=d>.01&&ao<.98;n.adp.position.copy(s).add(V(-1.3,.1,.4)).lerp(V(x-9,ky-4,11),ao);n.adp.scale.setScalar(Math.max(.01,d*(1-ao))*.95);
  n.pi.visible=d>.01&&po<.98;n.pi.position.copy(s).add(V(1.7,.6,.6)).lerp(V(x+11,ky+6,10),po);n.pi.scale.setScalar(Math.max(.01,d*(1-po))*.95);});
 C.kx=kx0(sU,aU,gU);}
TR.def({titulo:['Músculo','Muscle'],fondo:['#4a3a3c','#0e0b0c'],tono:50,modelos:['../micro/contraccion.glb'],
async prepara(){K=(await(await fetch('../micro/contraccion.json')).json()).k;
 await MOV.carga('brazo',{fino:['n1689','n1690','n1693','n1731','n1697','n1698','n1699','n1673','n1674','n1675','n1732']});todo=Object.keys(MOV.P);const id=MOV.id;
 G={bic:id(/head of biceps brachii$/),bra:id(/^Brachialis muscle$/),tri:id(/head of triceps/),del:id(/of deltoid/),hue:id(/^(Humerus|Scapula|Clavicle|Ulna|Radius)$|of hand$|metacarpal bone$|^(Scaphoid|Lunate|Triquetrum|Pisiform|Trapezium|Trapezoid|Capitate|Hamate) bone$/),ctx:['ctx']};
 {const d=new Set(Object.values(G).flat());G.ant=todo.filter(i=>!d.has(i)&&MOV.P[i].sis==='muscular');G.lig=todo.filter(i=>!d.has(i)&&MOV.P[i].sis!=='muscular');}
 const tono=['#7a2a22','#702620','#812f25','#76291f','#7d2d27'];let n=0;
 for(const p of Object.values(MOV.P))p.m.material=p.sis==='oseo'?MOV.mat('hueso',{color:p.id==='ctx'?'#a19479':'#b8aa8d',rug:.66,humedo:.08}):p.sis==='muscular'?MOV.mat('musculo',{color:tono[n++%5],humedo:.26,rug:.56,rel:.3,esc:120}):MOV.mat('liga',{color:'#b9ad93',humedo:.3});
 MOV.pon('flex',0);{const a=MOV.P.n1689.R,c=MOV.P.n1689.ctr;let mn=9,mx=-9;for(let i=1;i<a.length;i+=3){mn=Math.min(mn,a[i]+c[1]);mx=Math.max(mx,a[i]+c[1]);}pt.bic=MOV.punto('n1690',[c[0]-.01,mix(mn,mx,.42),.2]);console.log('biceps',c.map(x=>x.toFixed(3)).join(),mn.toFixed(3),mx.toFixed(3));}
 for(const k in TR.p)if(/^(tpl_|c3_cab)/.test(k))orienta(TR.p[k].geometry);
 const g1=gr('m1'),g2=gr('m2'),g3=gr('m3'),g4=gr('m4'),g5=gr('m5'),g6=gr('m6');
 /* 1 músculo cortado */
 pon(g1,'n1_epimisio',TR.mat('membrana',{color:'#a8877a',esc:.5,rel:.35,rug:.5,humedo:.5,...(()=>{const c=corta('epi');c.frag+=hebra(.3);return c;})()}));
 pon(g1,'n1_fasciculos',TR.mat('musculo',{color:'#8a2f26',esc:.5,rel:.35,humedo:.3,rug:.52,frag:hebra(.9)}));
 pon(g1,'n1_perimisio',TR.mat('membrana',{color:'#b99a80',esc:.6,rel:.4,...(()=>{const c=corta('per');c.frag+=hebra(.5);return c;})()}));
 pon(g1,'n1_tendon_i',TR.mat('cuerda',{color:'#b9ab8d',esc:.5,rel:.3,frag:hebra(1.2)}));
 const deCol=(o,c,k)=>`{float l=dot(vColor.rgb,vec3(.33));diffuseColor.rgb=mix(vec3(${o}),vec3(${c}),smoothstep(.0,${k},l))*mix(.7,1.25,fb(vPo*1.3));}`;
 pon(g1,'n1_corte',TR.mat('musculo',{vc:1,color:'#ffffff',esc:1.2,rel:.5,humedo:.5,rug:.45,fdef:'uniform float uX;',u:{uX:U.epi},frag:'if(uX<82.&&length(vPo.yz)>27.)discard;'+deCol('.10,.012,.01','.42,.10,.07','.35')}));
 /* 2 fascículo */
 pon(g2,'n2_fibras',TR.mat('musculo',{color:'#93342a',esc:.6,rel:.35,humedo:.35,rug:.5,frag:hebra(1.3)+'diffuseColor.rgb*=.86+.14*sin(vPo.x*3.2);'}));
 pon(g2,'n2_perimisio',TR.mat('membrana',{color:'#b08f7c',esc:.6,rel:.4,...(()=>{const c=corta('pe2');c.frag+=hebra(.5);return c;})()}));
 pon(g2,'n2_endomisio',TR.mat('membrana',{color:'#c2a184',esc:.8,rel:.3,...corta('en2')}));
 pon(g2,'n2_nucleos',TR.mat('organo',{color:'#4b3a78',esc:1.5,rel:.4,humedo:.5}));
 /* fibra multinucleada (Gray p0051): el núcleo del modelo se repite bajo la membrana de cada fibra, siguiendo su superficie real */
 {const nu=TR.p.n2_nucleos.geometry,na=nu.attributes.position,ix=[],mp=new Map(),ps=[];for(let i=0;i<na.count;i++)if(na.getX(i)>24.4&&na.getY(i)>20){mp.set(i,ps.length/3);ps.push(na.getX(i)-33.1,na.getY(i)-27,na.getZ(i)-15.3);}
  const I=nu.index.array;for(let t=0;t<I.length;t+=3)if([0,1,2].every(k=>mp.has(I[t+k])))ix.push(mp.get(I[t]),mp.get(I[t+1]),mp.get(I[t+2]));
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(ps,3));g.setIndex(ix);g.computeVertexNormals();
  const fa=TR.p.n2_fibras.geometry.attributes.position,L=[],nf=Math.round(fa.count/19);for(let f=0;f<19;f++)for(let j=0;j<5;j++){const x=-72+j*36+(h1(f,j)-.5)*22,A=h1(f*7+j,3)*2*PI,q=[];if(x>88)continue;
   for(let i=f*nf;i<(f+1)*nf;i++)if(Math.abs(fa.getX(i)-x)<2.2)q.push([fa.getY(i),fa.getZ(i)]);if(q.length<8)continue;const cy=q.reduce((a,b)=>a+b[0],0)/q.length,cz=q.reduce((a,b)=>a+b[1],0)/q.length;
   let r=0,m=9;for(const [y,z] of q){const d=Math.abs(Math.atan2(Math.sin(Math.atan2(z-cz,y-cy)-A),Math.cos(Math.atan2(z-cz,y-cy)-A)));if(d<m){m=d;r=Math.hypot(y-cy,z-cz);}}L.push([x,cy+(r-1.2)*Math.cos(A),cz+(r-1.2)*Math.sin(A),A]);}
  const N=inst(g2,g,TR.p.n2_nucleos.material,L.length);L.forEach(([x,y,z,a],i)=>N.pon(i,V(x,y,z),1,Q.setFromEuler(Eu.set(a,0,0))));N.ya();}
 pon(g2,'n2_cortes',TR.mat('musculo',{vc:1,color:'#ffffff',esc:1.5,rel:.5,humedo:.4,frag:deCol('.12,.015,.012','.50,.15,.10','.5')}));
 /* 3 fibra */
 pon(g3,'n3_sarcolema',TR.mat('membrana',{color:'#9c5a48',esc:.5,rel:.35,humedo:.5,...(()=>{const c=corta('sar');c.frag=c.frag.replace('if(','if(vPo.z>2.+(fb(vPo*.12+7.)-.5)*10.&&');return c;})()/* se retira solo por delante: los núcleos siguen pegados a la membrana */}));
 pon(g3,'n3_miofibrillas',TR.mat('musculo',{vc:1,color:'#ffffff',esc:.8,rel:.35,humedo:.35,frag:deCol('.075,.012,.012','.50,.17,.115','.55')}));
 pon(g3,'n3_nucleos',TR.mat('organo',{color:'#4b3a78',esc:1.2,rel:.4,humedo:.5}));
 pon(g3,'n3_mitocondrias',TR.mat('organo',{color:'#9a6a3c',esc:1,rel:.5,humedo:.5}));
 pon(g3,'n3_reticulo',TR.mat('organo',{color:'#b98a4e',esc:1,rel:.4,humedo:.5}));
 pon(g3,'n3_tubulos_t',TR.mat('organo',{color:'#4f8f98',esc:1,rel:.3,humedo:.5}));
 /* proteínas */
 const mat=()=>({gru:prot('#7a3a4e','#a45a70'),act:prot('#b8955c','#d8b87c'),reg:prot('#3f7f80','#6fb0ae'),tit:prot('#6d6a44','#8a8658',{kb:.2}),z:prot('#8fa3ae','#c4d4de'),m:prot('#6a5a72','#94829c'),
  cab:prot('#b0695f','#e8a898',{rel:.9,vert:'\n#ifdef USE_INSTANCING\n{float ph=instanceMatrix[3].x*.9+instanceMatrix[3].y*1.7+instanceMatrix[3].z;transformed.x+=uBa*sin(uT*4.+ph)*smoothstep(1.6,7.,position.y);}\n#endif\n',vdef:'uniform float uBa;',u:{uBa:U.ba=U.ba||{value:.7}}})});
 /* 4 acoplamiento */
 const on=(o)=>TR.mat(o.t||'organo',{esc:.7,rel:.35,humedo:.5,...o,fdef:'uniform float uS;',luz:o.luz,u:{uS:U.s=U.s||{value:-999}}});
 const fre=d=>`{float d=${d}-uS;outgoingLight+=vec3(1.,.70,.22)*(d<0.?exp(d/22.):exp(-d/4.))*(.6+1.2*fb(vPo*.5));}`;
 pon(g4,'e4_sarcolema',on({t:'membrana',color:'#8c4d3e',luz:fre('abs(vPo.x+128.)')}));pon(g4,'e4_nervio',on({t:'nervio',color:'#c2a257',luz:fre('(-128.+(vPo.y-62.)*-1.)')}));
 pon(g4,'e4_tubulo_i',on({color:'#4c8792',luz:fre('(45.+(60.-vPo.y))')}));pon(g4,'e4_tubulo_d',on({color:'#4c8792',luz:fre('(212.+(60.-vPo.y))')}));
 /* rama corta del túbulo que atravesaba la cisterna: se quita */
 for(const k of ['e4_tubulo_i','e4_tubulo_d']){const g=TR.p[k].geometry,a=g.attributes.position,I=g.index.array,F=[...Array(a.count).keys()],f=i=>{while(F[i]!==i)i=F[i]=F[F[i]];return i;},H=new Map();for(let i=0;i<a.count;i++){const h=[a.getX(i),a.getY(i),a.getZ(i)].map(v=>Math.round(v*200)).join();if(H.has(h))F[f(i)]=f(H.get(h));else H.set(h,i);}for(let t=0;t<I.length;t+=3){F[f(I[t])]=f(I[t+1]);F[f(I[t+1])]=f(I[t+2]);}
  const b={};for(let i=0;i<a.count;i++){const q=b[f(i)]??=[9e9,-9e9];q[0]=Math.min(q[0],a.getY(i));q[1]=Math.max(q[1],a.getY(i));}g.setIndex([...I].filter((_,n)=>{const q=b[f(I[n-n%3])];return !(q[0]>24&&q[1]<40);}));}
 pon(g4,'e4_cisternas',on({color:'#b0803f'}));pon(g4,'e4_reticulo',on({color:'#b78d55'}));pon(g4,'e4_ryr',on({color:'#a5512c'}));pon(g4,'e4_dhpr',on({color:'#8f3a48'}));pon(g4,'e4_bombas',on({color:'#54808a'}));g4.remove(TR.p.e4_mitocondria);TR.p.e4_mitocondria.visible=false;g4.remove(TR.p.e4_calseq);TR.p.e4_calseq.visible=false;
 S4=sarco(g4,[[0,0]],3,()=>true,{mat:mat()});S4.pon(259.2);
 const ion=new THREE.IcosahedronGeometry(1,4);C.ca=inst(g4,ion,M3.piel({color:'#e8c463',borde:'#ffe7a0',kb:.8,v:{uPs:.8,uTi:'#ffcf66'}}),320);
 /* 5 puentes cruzados */
 const m5=mat();const RT=K.DT/Math.sqrt(3);const pz=(geo,m,g)=>{const x=M3.pieza(TR.p[geo].geometry,m);(g||g5).add(x);return x;};
 pz('tpl_grueso',m5.gru);C.cab=[1,2,3].map((k,i)=>{const h=pon(g5,'c3_cab_'+k,prot('#c06a5c','#f2b09c',{rel:.9}));h.position.set(K.HX[i],0,0);h.visible=true;return h;});
 C.ga=new THREE.Group();C.ga.position.set(K.GRX,RT,0);C.ga.rotation.y=PI;g5.add(C.ga);pz('tpl_actina',m5.act,C.ga);const rg=pz('tpl_regulador',m5.reg,C.ga);rg.rotation.x=.5;
 {const x=pz('tpl_grueso',m5.gru);x.position.set(0,2*RT,-2);x.rotation.x=1;const y=pz('tpl_grueso',m5.gru);y.position.set(0,RT,-K.DT);y.rotation.x=2;C.gb=new THREE.Group();C.gb.rotation.y=PI;C.gb.position.set(K.GRX,-RT,-2);g5.add(C.gb);pz('tpl_actina',m5.act,C.gb);pz('tpl_regulador',m5.reg,C.gb);
  const hs=[];const co=(y,z,no)=>{for(let i=0;i<14;i++)for(let k=0;k<3;k++){const a=((i*40+k*120+no.g)%360+360)%360;if(no.f(a,14.5+i*4.3))continue;hs.push([14.5+i*4.3,y,z,a*PI/180]);}};
  co(0,0,{g:130,f:(a,x)=>a<75||a>285||K.HX.some(q=>Math.abs(q-x)<2)});co(2*RT,-2,{g:20,f:a=>a>110&&a<250});co(RT,-K.DT,{g:70,f:a=>a>40&&a<140});
  const I=inst(g5,TR.p.tpl_cabeza.geometry,m5.cab,hs.length);hs.forEach(([x,y,z,a],i)=>I.pon(i,V(x,y,z),1,Q.setFromEuler(Eu.set(a,0,0))));I.ya();}
 C.nuc=[0,1,2].map(()=>({atp:pz('tpl_atp',prot('#d8a53a','#ffe08a')),adp:pz('tpl_adp',prot('#c78f3a','#f0c070')),pi:pz('tpl_pi',prot('#d0602a','#ff9a5a'))}));
 C.c5=[0,1,2,3].map(j=>{const c=M3.pieza(ion,C.ca.material);C.ga.add(c);const x=8+j*19,a=PI/2+.5+2*PI*x/K.PITCH;c.position.set(x,3.55*Math.cos(a),3.55*Math.sin(a));c.scale.setScalar(1.5);return c;});
 /* 6 sarcómero */
 S6=sarco(g6,[[0,0],[52,-14],[-52,-14],[26,-58],[-26,-58]],3,(c,j)=>c<3,{mat:mat()});S6.pon(262);
 for(const k in TR.p)if(/^(tpl_|d3_|n4_)/.test(k))TR.S.remove(TR.p[k]);
 for(const k of ['n1_epimisio','n1_perimisio','n2_perimisio','n2_endomisio','n3_sarcolema'])TR.p[k].castShadow=false;/* se retiran con el sombreador: su sombra quedaría en el aire */
 solo('');},
cada(){luz();for(const id of todo)MOV.activa([id],0);ver({});solo('');M3.nie.k.value=0;},
planos:[
 {d:4.6,cam:[{k:0,p:[-.70,1.22,.62],m:[-.21,1.235,.03],f:25},{k:.45,p:[-.85,1.26,.50],m:[-.21,1.205,.115],f:32},{k:1,p:[-.98,1.30,.36],m:[-.21,1.215,.115],f:31}],bk:.6,dx:-.08,texto:['El bíceps dobla el codo','Biceps bends the elbow'],rot:[{t:['Bíceps braquial','Biceps brachii'],en:()=>pt.bic(),lado:1,l:200,alto:-120,de:.9}],al(u,s){MOV.pon('flex',mix(38,104,ss(-.3,4.6,s)));ver({hue:1,bic:1,bra:1,tri:1,del:1,ant:1,lig:1});MOV.activa(G.bic,.6*ss(.3,1.4,s));}},
 {d:5,cam:[{k:0,p:[.20,.09,.19],m:[-.01,.0,0],f:30},{k:1,p:[.215,.035,.10],m:[.045,.0,.0],f:27}],bk:.6,vert:1.12,dx:-.08,texto:['Por dentro son paquetes de fibras','Inside: bundles of fibres'],rot:[{t:['Epimisio','Epimysium'],en:()=>W(-40,40,28),lado:-1,de:1.2,hasta:4.6},{t:['Fascículo','Fascicle'],en:()=>W(40,17,14),lado:1,alto:-120,de:1.8}],al(u,s){solo('m1');U.epi.value=mix(90,-20,ss(.2,3,s));U.per.value=mix(80,20,ss(1.6,4,s));}},
 {d:4.4,cam:[{k:0,p:[.215,.05,.12],m:[.05,0,0],f:27},{k:1,p:[.15,.035,.10],m:[.055,.004,.01],f:27}],bk:.7,dx:-.08,texto:['Cada fibra es una célula multinucleada','Each fibre is one multinucleated cell'],rot:[{t:['Fibra muscular','Muscle fibre'],en:()=>W(60,2,34),lado:1,alto:-150,de:1.6}],al(u,s){solo('m2');U.pe2.value=mix(70,-70,ss(-.4,2.2,s));U.en2.value=mix(95,-45,ss(.1,3,s));}},
 {d:5,cam:[{k:0,p:[.21,.05,.15],m:[.04,0,0],f:27},{k:1,p:[.03,.05,.15],m:[-.005,.004,.0],f:26}],bk:.6,dx:-.06,texto:['Dentro hay más de mil miofibrillas','Inside: over a thousand myofibrils'],rot:[{t:['Miofibrilla','Myofibril'],en:()=>W(-3,3,30),lado:-1,alto:-60,l:90,placa:1,de:2}],al(u,s){solo('m3');U.sar.value=mix(140,-70,ss(.2,3.4,s));}},
 {d:6.4,cam:[{k:0,p:[-.12,.10,.25],m:[-.09,.035,.02],f:28},{k:.45,p:[-.07,.05,.24],m:[-.075,.022,.02],f:28},{k:1,p:[-.02,.012,.21],m:[-.055,.014,.01],f:28}],bk:.6,vert:1.08,dyv:.03,dx:-.06,texto:['El impulso libera calcio dentro','The impulse releases calcium inside'],rot:[{t:['Túbulo T','T tubule'],en:()=>W(-83,34,38),lado:-1,de:1.1,hasta:4},{t:['Retículo sarcoplásmico','Sarcoplasmic reticulum'],en:()=>W(-74,18,33),lado:1,alto:-190,l:240,de:2.6}],al(u,s,t){solo('m4');U.s.value=mix(-170,330,cl(s/4.4));U.ba.value=.9*ss(4,5.4,s);
   for(let i=0;i<320;i++){const c=i%4,x0=[-88.6,-79.4,79.4,88.6][c],d=c%2?1:-1,r=k=>h1(i,k),t0=(c<2?2.1:4.1)+r(1)*1.3,k=cl((s-t0)/(1.5+r(2)*1.2)),q=1-(1-k)*(1-k),y0=2+r(3)*22;P3.set(x0+d*q*(8+r(4)*(c===0||c===3?40:66)),mix(y0,(r(5)-.5)*34,q)+Math.sin(t*2+i)*.8,mix(27,(r(6)-.3)*24,q)+Math.cos(t*1.7+i)*.8);C.ca.pon(i,P3,k>0?.95*ss(0,.08,k):0);}C.ca.ya();}},
 {d:6,cam:[{k:0,p:[.062,.016,.075],m:[.040,.0075,0],f:26},{k:1,p:[.026,.012,.068],m:[.036,.0075,0],f:25}],bk:.5,dx:-.04,texto:['Las cabezas de miosina tiran y sueltan','Myosin heads pull and let go'],rot:[{t:['Cabeza de miosina','Myosin head'],en:()=>W(K.HX[1]+(C.kx||0)*.45,4.4,1.2),lado:-1,alto:60,de:.7},{t:['Actina','Actin'],en:()=>W(47,10,3),lado:1,alto:-90,de:1.2}],al(u,s){solo('m5');U.ba.value=.35;ciclo(.6+s*1.6);}},
 {d:5,cam:[{k:0,p:[.05,.03,.20],m:[.01,.0,0],f:30},{k:1,p:[-.02,.045,.32],m:[.026,.0,0],f:31}],bk:.6,vert:1.85,dx:-.05,texto:['Los filamentos se deslizan sin acortarse','Filaments slide without shortening'],rot:[{t:['Línea M','M line'],en:()=>W(0,17,8),lado:1,alto:-150,de:1.6},{t:['Línea Z','Z line'],en:()=>W(C.L/2,14,12),lado:-1,alto:150,de:3}],al(u,s){solo('m6');U.ba.value=1.2;S6.pon(C.L=mix(264,230,ss(.6,4.4,s)));}},
 {d:4.4,cam:[{k:0,p:[-.44,1.24,.42],m:[-.205,1.25,.03],f:20},{k:1,p:[-.90,1.28,.66],m:[-.21,1.235,.06],f:27}],bk:.4,dx:-.15,texto:['Muchos tirones diminutos doblan el codo','Many tiny pulls bend the elbow'],al(u,s){MOV.pon('flex',mix(55,112,ss(-.2,4.4,s)));ver({hue:1,bic:1,bra:1,tri:1,del:1,ant:1,lig:1});MOV.activa([...G.bic,...G.bra],.6*ss(0,1,s));}},
 {d:4.4,cierre:true,cam:[{k:0,p:[-.96,1.28,.50],m:[-.21,1.245,.05],f:28},{k:1,p:[-.92,1.30,.66],m:[-.20,1.24,.07],f:27}],bk:.3,dx:-.14,al(u,s){MOV.pon('flex',mix(112,84,ss(0,4.4,s)));ver({hue:1,bic:1,bra:1,tri:1,del:1,ant:1,lig:1});MOV.activa(G.bic,.6);}}
],
sonido:[{t:.4,s:'aire',v:.6,d:2.4},{t:2,s:'golpe',f:90,v:.4},{t:5,s:'aire',v:.7,d:2.4},{t:7.4,s:'brillo',f:520,v:.5},{t:9.8,s:'aire',v:.6,d:2},{t:14.4,s:'aire',v:.7,d:2.6},{t:16.6,s:'brillo',f:620,v:.5},{t:19.4,s:'brillo',f:880,v:.8},{t:21.2,s:'gota',f:980},{t:21.9,s:'gota',f:760},{t:22.7,s:'gota',f:1080},{t:23.6,s:'gota',f:860},{t:26.9,s:'golpe',f:110,v:.6},{t:30,s:'golpe',f:110,v:.6},{t:32,s:'aire',v:.8,d:3},{t:36.6,s:'aire',v:.6,d:2.4},{t:37,s:'golpe',f:80,v:.5},{t:41,s:'brillo',f:440,v:.9}]});})();
