/* ───────── Preparación guardada (pp) ─────────
   Lo que la preparación del movimiento calcula al empezar y solo depende de las mallas se guarda en data/prep_<cuerpo>.bin
   (tools/prep/generar.js). Así un equipo lento no espera ~20 s a los campos de distancia y a los pesos antes de la primera postura.
   No se guarda cada resultado, sino lo mínimo para repetirlo exacto y barato (comprobado byte a byte con tools/prep/comprobar.js):
   · campos de distancia (bsdf): el triángulo más cercano de cada celda y el signo; la distancia se mide otra vez (bsdfRec).
   · pesos (weightsFor): los valores tal cual (0 y 1 en dos bits, el resto en coma flotante de 32 bits) y las marcas que deja su
     cálculo en la pieza (lin, ach, arcm, shS, home), en el mismo orden en que las deja.
   · grafos de los músculos (gxBuildGen): todo menos la inversa de su matriz (gxInvGen) y las holguras (gxClear), que se repiten.
   · unión a la columna (spBind0): el tirón de los huesos en cada nodo (spNode), el nivel de los ligamentos que van por vcTri y vcAnchor, y qué
     piezas tocan los huesos del cuello o el hioides (spToca).
   · reparto de cada pieza en su grafo (gxBind): los 9 nodos más cercanos de cada punto y su fijación; los pesos se recalculan.
   Huella: el texto del código de la deformación (partes 20, 21 y 23) y rig.json; la geometría de reposo (posiciones e índices) de cada
   malla; los huesos (pesos) y las mallas de huesos, articulaciones y músculos cargadas (grafos y reparto). Si algo no coincide, esa
   parte se calcula como siempre. ?noprep lo desactiva.
   Formato: 'CPP1', longitud de la cabecera (u32), cabecera JSON {code,body,sec:[{n,o,l}]} y secciones comprimidas con gzip; cada
   sección es un paquete: longitud del JSON (u32), JSON y matrices tipadas alineadas a 8 bytes ({$a:tipo,o,n}). */
const PP={ok:false,wait:false,body:null,tok:null,fb:null,fp:null,sec:{},st:{campos:0,pesos:0,grafos:0,reparto:0,columna:0},gen:null,code:null,mh:new WeakMap(),kk:null,sk:null,bk:null,vk:null,v:null};
const PP_OFF=/[?&]noprep\b/.test(location.search),PP_W={espera:1};
const PP_M=['/* ───────── Rig y deformación de mallas reales ───────── */','/* ───────── Pruebas clínicas animadas ───────── */','/* ───────── Reglas cinemáticas y ajustes del modelo','/* ───────── Ciclo de la marcha ───────── */'];
/* huella de 64 bits (dos de 32) de textos y matrices tipadas */
function ppHash(list){let a=0x811c9dc5|0,b=0x01000193|0;const mix=x=>{a=Math.imul(a^x,0x01000193);b=Math.imul(b^x,0x5bd1e995);b^=b>>>15;};
  for(const x of list){if(x==null){mix(0x9e37);continue;}if(typeof x==='string'){mix(x.length);let A=a,B=b;const L=x.length;for(let i=0;i<L;i++){const v=x.charCodeAt(i);A=Math.imul(A^v,0x01000193);B=Math.imul(B^v,0x5bd1e995);B^=B>>>15;}a=A;b=B;continue;}
    /* el bucle de las palabras va sin llamada a función (mismo resultado): era una tarea larga al arrancar en un móvil lento */
    const n=x.byteLength,o=x.byteOffset;mix(n);const w=(o&3)===0?new Uint32Array(x.buffer,o,n>>2):null,u8=new Uint8Array(x.buffer,o,n);let i=0;
    if(w){let A=a,B=b;const L=w.length;for(;i<L;i++){const v=w[i];A=Math.imul(A^v,0x01000193);B=Math.imul(B^v,0x5bd1e995);B^=B>>>15;}a=A;b=B;i*=4;}for(;i<n;i++)mix(u8[i]);}
  return (a>>>0).toString(16).padStart(8,'0')+(b>>>0).toString(16).padStart(8,'0');}
/* la clave lleva el nombre y el lado del catálogo: los pesos dependen de ellos (c.en, c.side), y así la huella cambia si cambia el catálogo */
const ppKey=m=>{const c=m.userData.c;return c.id+'|'+m.userData.sys+'|'+c.en+'|'+(c.side||'');};
/* geometría de reposo de la malla: posiciones (las de reposo si ya se ha movido) e índices */
function ppMH(m){const g=m.geometry;let h=PP.mh.get(g);if(!h){h=ppHash([m.userData.rest||g.attributes.position.array,g.index?g.index.array:null]);PP.mh.set(g,h);}return h;}
function ppCode(){if(PP.code!==null)return PP.code;let t='';for(const s of document.scripts){const x=s.text;if(x&&x.includes(PP_M[0])){t=x;break;}}
  const cut=(a,b)=>{const i=t.indexOf(a),j=i<0?-1:t.indexOf(b,i);return j<0?'':t.slice(i,j);},s=cut(PP_M[0],PP_M[1]),r=cut(PP_M[2],PP_M[3]);
  return PP.code=s&&r?ppHash([(s+r).replace(/\r/g,''),JSON.stringify(RIG),JSON.stringify(typeof ROM_AJ!=='undefined'&&ROM_AJ&&ROM_AJ.columna||null)]):'';}
/* mallas de las que dependen los grafos (huesos, articulaciones y músculos cargados) y los pesos (huesos) */
function ppSets(){const k=GEOV+':'+meshes.length+BODY;if(PP.kk===k)return;PP.kk=k;const S=[],B=[];
  for(const m of meshes){const u=m.userData;if(!u.c||!sexOk(u.sys))continue;const b=BS(u.sys);if(!/^(oseo|articular|muscular)$/.test(b))continue;const e=ppKey(m)+':'+ppMH(m);S.push(e);if(b==='oseo')B.push(e);}
  S.sort();B.sort();PP.sk=ppHash([S.join()]);PP.bk=ppHash([B.join()]);}
function ppSysKey(){ppSets();return PP.sk;}
/* pesos de la piel (skinvox.json): los pesos dependen de ellos */
function ppSkinKey(){if(!SKIN)return '';if(PP.skin&&PP.skin[0]===SKIN)return PP.skin[1];const L=[];for(const F of SKIN.f){const o={};for(const k in F)if(k!=='jj')o[k]=F[k];L.push(JSON.stringify(o));for(const k of Object.keys(F.jj).sort())L.push(k,F.jj[k]);}const h=ppHash(L);PP.skin=[SKIN,h];return h;}
function ppBoneKey(){ppSets();return PP.bk;}
function ppUnpack(ab){const dv=new DataView(ab),jl=dv.getUint32(0,true),js=new TextDecoder().decode(new Uint8Array(ab,4,jl)),b0=(4+jl+7)&~7,
  TY={F32:Float32Array,F64:Float64Array,I32:Int32Array,U32:Uint32Array,I16:Int16Array,U16:Uint16Array,U8:Uint8Array,I8:Int8Array};
  return JSON.parse(js,(k,v)=>{if(v&&typeof v==='object'&&!Array.isArray(v)){if(v.$a)return new TY[v.$a](ab,b0+v.o,v.n);if(v.$n)return v.$n==='NaN'?NaN:v.$n==='-0'?-0:v.$n==='Inf'?Infinity:-Infinity;}return v;});}
/* descarga (en segundo plano, cuando ya están los músculos) y apertura al empezar el primer movimiento */
function ppFetch(){if(PP_OFF||typeof DecompressionStream!=='function'||typeof fetch!=='function')return null;const b=BODY;if(PP.fb===b&&PP.fp)return PP.fp;PP.fb=b;
  return PP.fp=fetch('data/prep_'+b+'.bin').then(r=>r.ok?r.arrayBuffer():null).catch(()=>null);}
function ppOpen(){if(PP.body===BODY||PP_OFF)return;PP.ok=false;PP.sec={};PP.kk=PP.vk=PP.v=null;PP.body=BODY;const fp=ppFetch();if(!fp)return;const tok=PP.tok={},b=BODY;PP.wait=true;
  fp.then(async ab=>{if(!ab||PP.tok!==tok)return;const dv=new DataView(ab);if(ab.byteLength<8||dv.getUint32(0,true)!==0x31505043)return;const hl=dv.getUint32(4,true),H=JSON.parse(new TextDecoder().decode(new Uint8Array(ab,8,hl)));
      if(H.body!==b||H.code!==ppCode())return;const base=8+hl,sec={};
      await Promise.all(H.sec.map(async s=>{const st=new Blob([new Uint8Array(ab,base+s.o,s.l)]).stream().pipeThrough(new DecompressionStream('gzip'));sec[s.n]=ppUnpack(await new Response(st).arrayBuffer());}));
      if(PP.tok!==tok||BODY!==b)return;PP.sec=sec;PP.ok=true;})
    .catch(e=>console.warn('preparación guardada',e)).finally(()=>{if(PP.tok===tok)PP.wait=false;});}
/* espera corta en la preparación por partes (gxHoldGen): PP_W acaba la tanda sin ocupar el hilo; si tarda más de 4 s, se calcula */
/* un único plazo de 4 s por sesión, desde la primera espera: antes volvía a empezar en cada tarea (con red lenta, la marcha no quedaba libre
   hasta los 44 s). Vencido, ya no se espera más: se calcula como sin preparación guardada */
let PP_T0=0;function* ppWaitGen(){if(!PP_T0)PP_T0=performance.now();while(PP.wait&&performance.now()-PP_T0<4000)yield PP_W;}
function ppCampo(key,m){const C=PP.sec['c:'+key];if(!C||C.mk!==ppKey(m)||C.mh!==ppMH(m))return null;delete PP.sec['c:'+key];return C;}
/* pesos de la pieza m para la articulación jn, con las marcas que dejó su cálculo */
function ppPesos(m,jn){const u=m.userData,S=PP.sec['w:'+u.sys];if(!S||!u.c||!SKIN)return;/* las comprobaciones se repiten si cambian los huesos o la malla (alta resolución, cuerpo de mujer) */const bk=ppBoneKey()+ppSkinKey();if(S.okk!==bk){S.okk=bk;S.ok=S.bk===bk;}if(!S.ok)return;const E=S.m[ppKey(m)];if(!E)return;
  if(E.g!==m.geometry){E.g=m.geometry;E.ok=E.h===ppMH(m);}if(!E.ok)return;const e=E.j[jn];if(!e)return;const [n,co,fo,fl]=e;if(n>=0&&n*3!==(u.rest||m.geometry.attributes.position.array).length)return;/* por si acaso: nunca unos pesos de otra malla */
  if(u.home===undefined&&E.home!==undefined){u.home=E.home;u.homeSeg=E.hs;}
  let W=null;if(n>=0){const C=S.C,F=S.F;W=new Float32Array(n);for(let i=0,p=co,q=fo;i<n;i++,p++){const c=(C[p>>2]>>((p&3)<<1))&3;W[i]=c===0?0:c===1?1:F[q++];}}
  if(fl&8&&E.shS){const s=E.shS;u.shS={S:s.S,s:s.s.slice(),bi:ArrayBuffer.isView(s.bi)?s.bi.slice():s.bi,pin:s.pin};}
  if(fl&1)(u.lin=u.lin||{})[jn]=true;if(fl&2)u.ach=true;if(fl&4)u.arcm=true;(u.W=u.W||{})[jn]=W;PP.st.pesos++;}
/* unión a la columna: nodos (con los mismos huesos) y, por pieza, el dato q: 'l' niveles, 'h' y 'c' contactos, 'g' reparto de los que van entre dos huesos (spLig) */
function ppCol(){const S=PP.ok&&PP.sec['s:columna'];if(!S)return null;const bk=ppBoneKey();if(S.okk!==bk){S.okk=bk;S.ok=S.bk===bk;}return S.ok?S:null;}
function ppNodos(){const S=ppCol();if(!S)return null;const M=new Map(),F=new Float32Array(S.E.length*2);let k=0;for(let i=0;i<S.E.length;i++){F[i*2]=S.E[i];F[i*2+1]=S.F[i];}for(let i=0;i<S.K.length;i++){const n=S.N[i]*2;M.set(S.K[i],F.subarray(k,k+n));k+=n;}PP.st.columna=(PP.st.columna||0)+S.K.length;return M;}
function ppColumna(m,q){const S=ppCol(),E=S&&S.m[ppKey(m)];return E&&q in E&&E.h===ppMH(m)?E[q]:undefined;}
/* grafos y reparto: la variante guardada con las mismas mallas cargadas */
function ppVar(){if(!PP.ok)return null;const sk=ppSysKey();if(PP.vk===sk)return PP.v;PP.vk=sk;PP.v=null;for(const n in PP.sec)if(n.startsWith('g:')&&PP.sec[n].sk===sk)PP.v=PP.sec[n];return PP.v;}
/* una variante guarda solo lo que cambia respecto a otra (base): lo igual va como {same:1} */
const ppRef=(V,k,E)=>E&&E.same&&V.base&&PP.sec[V.base]?PP.sec[V.base][k][E.k]:E;
function* ppGrafoGen(T,S,list){const V=ppVar(),E=V&&ppRef(V,'G',V.G[T[0]+S]);if(!E||E.l!==list.map(m=>ppKey(m)).join())return null;const c=a=>a.slice();
  const tau={};for(const k in E.tau)tau[k]=c(E.tau[k]);
  const G={n:E.n,fa:c(E.fa),g:gxReg(T),tau,top:E.top,ew:c(E.ew),X0:c(E.X0),B:c(E.B),t:c(E.t),fr:c(E.fr),nf:E.nf,I:null,K:E.K,e:c(E.e),sp:E.sp,cl:null};
  G.I=yield* gxInvGen(G.n,G.B,G.e,G.ew,G.K);G.f=gxDirF(G.n,G.fa,G.e,G.X0,G.t);G.rec=E.rec;G.cl=gxClear(S,G.X0,G.n,T,i=>G.fa[i],0.014);PP.st.grafos++;return G;}
function ppReparto(m,G,T,S){const V=ppVar();if(!V||G._sk!==V.sk)return null;const u=m.userData,E=ppRef(V,'B',V.B[ppKey(m)+'|'+T[0]]);if(!E||E.h!==ppMH(m))return null;
  const R=u.rest||m.geometry.attributes.position.array,n=R.length/3,K=GX_K,K1=K+1,tp=frxTopo(m),ids=tp.ids,L=E.J,P=E.pin,X=G.X0,dd=new Float64Array(K1),jj=new Int32Array(K1);if(L.length!==ids.length*K1)return null;
  const J=new Int16Array(n*K),W=new Float32Array(n*K),pin=new Uint8Array(n),fam=gxFam(T,u.c.en);
  for(let q=0;q<ids.length;q++){const i=ids[q],x=R[i*3],y=R[i*3+1],z=R[i*3+2];for(let k=0;k<K1;k++){const j=L[q*K1+k],o=j*3,dx=X[o]-x,dy=X[o+1]-y,dz=X[o+2]-z,d=dx*dx+dy*dy+dz*dz;let p=k;while(p>0&&dd[p-1]>d){dd[p]=dd[p-1];jj[p]=jj[p-1];p--;}dd[p]=d;jj[p]=j;}
    const dm=Math.sqrt(dd[K]);let s=0;for(let k=0;k<K;k++){const w=(1-Math.sqrt(dd[k])/dm)**2;J[i*K+k]=jj[k];W[i*K+k]=w;s+=w;}for(let k=0;k<K;k++)W[i*K+k]/=s;pin[i]=P[q];}
  for(let i=0;i<n;i++){const r=tp.rep[i];if(r===i)continue;for(let k=0;k<K;k++){J[i*K+k]=J[r*K+k];W[i*K+k]=W[r*K+k];}pin[i]=pin[r];}
  PP.st.reparto++;return {g:m.geometry,G,J,W,pin,cl:gxClear(S,R,n,T,()=>fam),tp};}
/* en cuanto están los músculos, se descarga (desde la caché del service worker, normalmente); se abre al empezar a mover */
{const t=setInterval(()=>{if(SYS.muscular&&SYS.muscular.state==='loaded'){clearInterval(t);ppFetch();}},2000);}
