/* Código que generar.js ejecuta dentro de la app (con ?qa&noprep) para reunir la preparación guardada de un cuerpo.
   Devuelve {nombre de sección: paquete en base64}. Ver la parte «Preparación guardada (pp)» de index.html. */
async function ppGenerar(){
  const t0=performance.now(),log=[];
  /* paquete: longitud del JSON (u32), JSON, relleno hasta 8 y las matrices tipadas alineadas a 8 */
  const TN={Float32Array:'F32',Float64Array:'F64',Int32Array:'I32',Uint32Array:'U32',Int16Array:'I16',Uint16Array:'U16',Uint8Array:'U8',Int8Array:'I8'};
  const pack=obj=>{const bufs=[];let off=0;const js=JSON.stringify(obj,function(k,v){const x=this[k];
      if(ArrayBuffer.isView(x)){const pad=(8-off%8)%8;if(pad){bufs.push(new Uint8Array(pad));off+=pad;}const b=new Uint8Array(x.buffer,x.byteOffset,x.byteLength).slice();bufs.push(b);const r={$a:TN[x.constructor.name],o:off,n:x.length};off+=b.byteLength;return r;}
      if(typeof x==='number'&&(!isFinite(x)||Object.is(x,-0)))return {$n:x!==x?'NaN':Object.is(x,-0)?'-0':x>0?'Inf':'-Inf'};return v;});
    const jb=new TextEncoder().encode(js),b0=(4+jb.length+7)&~7,out=new Uint8Array(b0+off);new DataView(out.buffer).setUint32(0,jb.length,true);out.set(jb,4);let p=b0;for(const b of bufs){out.set(b,p);p+=b.byteLength;}return out;};
  const b64=u=>{let s='';for(let i=0;i<u.length;i+=0x8000)s+=String.fromCharCode.apply(null,u.subarray(i,i+0x8000));return btoa(s);};
  await skinFetch();if(!SKIN)throw new Error('sin skinvox');
  PP.ok=false;PP.sec={};PP.gen={campos:{},reparto:[]};
  const out={};
  /* grafos y reparto con las mallas cargadas ahora, desde cero */
  const grafos=(nombre,base,bn)=>{boneReset();PP.gen.reparto=[];PP.kk=null;const sk=ppSysKey(),P=gxParts();
    for(const t in P){const S=t.slice(-1);for(const [m,T] of P[t]){const G=gxGroup(T,S);if(G)gxBind(m,G,T,S);}}
    const V={sk,G:{},B:{}};
    for(const T of GX_T)for(const S of ['R','L']){const G=GX[T[0]+S];if(!G)continue;if(G._sk!==sk)throw new Error('grafo con otras mallas '+T[0]+S);const sd=S==='R'?'derecho':'izquierdo';
      const list=meshes.filter(x=>x.userData.c&&x.userData.c.side===sd&&sexOk(x.userData.sys)&&/^(muscular|articular)$/.test(BS(x.userData.sys))&&T[1].test(x.userData.c.en)).sort(gxOrd);
      if(list.map(x=>x.geometry.uuid).join()!==G.gs)throw new Error('lista distinta '+T[0]+S);
      V.G[T[0]+S]={l:list.map(m=>ppKey(m)).join(),n:G.n,fa:G.fa,tau:G.tau,top:G.top,ew:G.ew,X0:G.X0,B:G.B,t:G.t,fr:G.fr,nf:G.nf,K:G.K,e:G.e,sp:G.sp,rec:G.rec,f:G.f};}
    for(const [m,T0,G,J,pin] of PP.gen.reparto){const u=m.userData,bd=u.gb&&u.gb[T0];if(!bd||bd.G!==G||GX[T0+(u.c.side==='derecho'?'R':'L')]!==G)continue;
      /* los 9 nodos de cada punto, de menor a mayor índice (la app los ordena otra vez por distancia): se comprime mucho mejor */
      const K1=GX_K+1,Js=new Uint16Array(J.length);for(let q=0;q<J.length;q+=K1){const a=Array.from(J.subarray(q,q+K1)).sort((x,y)=>x-y);if(new Set(a).size!==K1)throw new Error('nodos repetidos');Js.set(a,q);}V.B[ppKey(m)+'|'+T0]={h:ppMH(m),J:Js,pin};}
    /* lo que es igual en la variante base se guarda como referencia */
    if(base){const eqA=(a,b)=>a&&b&&a.length===b.length&&a.every((v,i)=>Object.is(v,b[i]));
      for(const k in V.G){const x=V.G[k],y=base.G[k];if(y&&x.l===y.l&&['fa','ew','X0','B','t','e'].every(f=>eqA(x[f],y[f]))&&Object.keys(x.tau).every(j=>eqA(x.tau[j],y.tau[j]))&&x.K===y.K&&x.sp===y.sp)V.G[k]={same:1,k};}
      for(const k in V.B){const x=V.B[k],y=base.B[k];if(y&&x.h===y.h&&eqA(x.J,y.J)&&eqA(x.pin,y.pin))V.B[k]={same:1,k};}V.base='g:'+bn;}
    for(const k in V.G)delete V.G[k].f;/* se repite con gxDirF */out['g:'+nombre]=b64(pack(V));if(!base)VA=V;log.push(nombre+': '+Object.keys(V.G).length+' grafos, '+Object.keys(V.B).length+' repartos');};
  let VA=null;grafos('A');
  /* todas las capas del cuerpo: grafos otra vez (variante con articulaciones) y pesos de todas las piezas */
  for(const k of Object.keys(SYS))if(k!=='importado'&&sexOk(k)&&SYS[k].state!=='loaded'){try{await loadSys(k);}catch(e){log.push('no carga '+k);}}
  await new Promise(r=>setTimeout(r,1500));
  grafos('B',VA,'A');
  /* campos de distancia de todos los huesos que usa la deformación */
  const HU=new Set(['Femur','Radius','Ulna','Talus','Calcaneus','Navicular bone','Tibia','Fibula','Patella','Humerus','Scapula','Clavicle',...MUS_BONES]);
  for(const r in GX_REG)for(const b of GX_REG[r].b)HU.add(b[0]);for(const p of PXB)for(const b of p[2])HU.add(b);for(const x of BP_T)for(const b of x[1])HU.add(b[0]);
  for(const b of HU)for(const S of ['R','L'])bsdf(b,S);
  /* pesos: todas las piezas y todas las articulaciones, en el orden de gxIdleGen (el tobillo antes que subt y mdt) */
  const ord=['trunk','lumb','thor'];for(const j of ['hip','knee','ankle','subt','mdt','shoulder','elbow','fore','mtp1','mtp2','mtp3','mtp4','mtp5'])for(const S of ['R','L']){const k=j+'_'+S;if(JOINTS[k]||/^(subt|mdt)_/.test(k))ord.push(k);}
  for(const k of Object.keys(JOINTS))if(!ord.includes(k))ord.push(k);
  /* primero se calculan todos (con su tiempo) y después se guardan solo las familias (capa y articulación sin lado) que tardan bastante
     para lo que ocupan: PESO_MS milisegundos a 1× por kB sin comprimir. Las demás se calculan al vuelo, igual de exactas */
  const RT=+(window.PESO_MS||0.4),ent=[],agg={};
  for(const m of meshes){const u=m.userData;if(!u.c||!sexOk(u.sys))continue;const E={m,h:ppMH(m),j:{}};let shS=null;
    for(const jn of ord){const b={lin:!!(u.lin&&u.lin[jn]),ach:!!u.ach,arcm:!!u.arcm,shS:u.shS},t0=performance.now();weightsFor(m,jn);const dt=performance.now()-t0;if(!u.W||!(jn in u.W))continue;const W=u.W[jn];
      const fl=(!b.lin&&u.lin&&u.lin[jn]?1:0)|(!b.ach&&u.ach?2:0)|(!b.arcm&&u.arcm?4:0)|(u.shS&&u.shS!==b.shS?8:0);if(fl&8)shS=u.shS;
      let nf=0;if(W)for(let i=0;i<W.length;i++){const v=W[i];if(!(Object.is(v,0)||v===1))nf++;}
      const fam=u.sys+' '+jn.replace(/_[RL]$/,''),a=agg[fam]||(agg[fam]={t:0,b:0});a.t+=dt;a.b+=(W?W.length/4+nf*4:0)+12;E.j[jn]={W,fl,fam};}
    if(u.home!==undefined){E.home=u.home;E.hs=u.homeSeg;}if(shS)E.shS={S:shS.S,s:shS.s,bi:shS.bi,pin:shS.pin};ent.push(E);}
  const sel=new Set(Object.keys(agg).filter(k=>agg[k].t/(agg[k].b/1024)>=RT));
  const WS={};let nw=0,tg=0,tn=0;for(const k in agg){if(sel.has(k))tg+=agg[k].t;else tn+=agg[k].t;}
  for(const E of ent){const u=E.m.userData;const sec=WS[u.sys]||(WS[u.sys]={bk:ppBoneKey()+ppSkinKey(),m:{},c:[],f:[],nc:0});const O={h:E.h,j:{}};let any=false;
    for(const jn in E.j){const {W,fl,fam}=E.j[jn];if(!sel.has(fam))continue;any=true;
      if(!W){O.j[jn]=[-1,0,0,fl];continue;}const co=sec.nc,fo=sec.f.length;for(let i=0;i<W.length;i++){const v=W[i],c=Object.is(v,0)?0:v===1?1:2;if(c===2)sec.f.push(v);const p=sec.nc++;if(!(p&3))sec.c.push(0);sec.c[p>>2]|=c<<((p&3)<<1);}O.j[jn]=[W.length,co,fo,fl];nw++;}
    if(!any)continue;if(E.home!==undefined){O.home=E.home;O.hs=E.hs;}if(E.shS)O.shS=E.shS;sec.m[ppKey(E.m)]=O;}
  for(const s in WS){const x=WS[s];out['w:'+s]=b64(pack({bk:x.bk,m:x.m,C:Uint8Array.from(x.c),F:Float32Array.from(x.f)}));}
  log.push('pesos: '+sel.size+' de '+Object.keys(agg).length+' familias guardadas ('+Math.round(tg)+' ms a 1×; quedan '+Math.round(tn)+' ms al vuelo)');
  /* unión a la columna de las capas cargadas: nodos, niveles de los ligamentos y contactos */
  {const M={};for(const m of meshes)if(m.userData.c&&sexOk(m.userData.sys)&&/^(oseo|articular|muscular)$/.test(BS(m.userData.sys))){const u=m.userData,E={h:ppMH(m)};let hay=false;const b=spBind0(m,spBones());if(b&&b.l&&(VC_AN.tri.test(u.c.en)||VC_AN.re.test(u.c.en))){E.l=Float32Array.from(b.l);hay=true;}if(u.spLg&&u.spLg.g&&u.spLg.g.de!==u.spLg.g.a){E.g=Float32Array.from(u.spLg.g.t);hay=true;}for(const q in u.spT||{}){E[q]=u.spT[q]?1:0;hay=true;}if(hay)M[ppKey(m)]=E;}
   const nd=spBones().nd,K=[...nd.keys()].sort((a,b)=>a-b),N=[],e=[],f=[];for(const k of K){const r=nd.get(k);N.push(r.length/2);for(let i=0;i<r.length;i+=2){e.push(r[i]);f.push(r[i+1]);}}
   out['s:columna']=b64(pack({bk:ppBoneKey(),m:M,K:Uint32Array.from(K),N:Uint8Array.from(N),E:Uint8Array.from(e),F:Float32Array.from(f)}));log.push('columna: '+K.length+' nodos, '+Object.keys(M).length+' piezas');}
  log.push('  tronco y columna (ms, kB): '+Object.keys(agg).filter(k=>/ (lumb|thor|trunk|cervical)$/.test(k)).map(k=>k+' '+Math.round(agg[k].t)+' '+Math.round(agg[k].b/1024)+(sel.has(k)?' sí':' no')).join(' · '));log.push('  guardadas: '+[...sel].sort().join(', '));
  for(const k in PP.gen.campos){const C=PP.gen.campos[k];let mx=0;for(const v of C.near)if(v>mx)mx=v;const near=mx<65535?Uint16Array.from(C.near,v=>v<0?65535:v):C.near;out['c:'+k]=b64(pack({...C,near}));}
  log.push('campos: '+Object.keys(PP.gen.campos).length);
  PP.gen=null;log.push('tiempo '+Math.round(performance.now()-t0)+' ms');
  return JSON.stringify({code:ppCode(),body:BODY,log,out});}
