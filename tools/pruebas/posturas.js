/* Lo que se ve con las posturas en la GPU, comparado con el cálculo directo (deform completo) en posturas intermedias que no son claves.
   Reproduce en la CPU la operación del sombreador con los mismos datos que tiene la tarjeta (16 bits) y la misma matriz de cada pieza, y la
   compara vértice a vértice con deform. También compara las normales, cuenta valores no finitos y mide el error de los huesos.

     node posturas.js URL [m|f] [marcha,sentadilla,rango:<id>|<movimiento>:<lado>,prueba:<id de CTESTS>,...] [n]

   n = posturas intermedias por movimiento (23 por defecto). Límites: partes blandas p99 ≤ 1 mm y máximo ≤ 3 mm; huesos ≤ 0,1 mm;
   huesos que deform dobla (no rígidos: costillas bajas) p99 ≤ 0,5 mm y máximo ≤ 1 mm. Las vértebras cuentan siempre como hueso (W9;
   la inclinación lateral y la rotación del tronco aún las doblan hasta la fase 2 de W9).
   Los puntos que pasan de 3 mm se listan por pieza: hay que comprobar que el cálculo directo ya salta ahí (ver LEEME.md).
   Sale con 0 si todo está dentro, 1 si algo se pasa y 2 si no puede terminar. */
const {abrir,preparar,espera}=require('./comun_mov.js');
const NMAX=+(process.env.NORMAL_MAX||30)/* máximo error de la normal (grados) */,URL=process.argv[2],CUERPO=process.argv[3]||'m',QUE=(process.argv[4]||'marcha,sentadilla').split(','),N=+(process.argv[5]||23);
if(!URL&&require.main===module){console.log('Uso: node posturas.js URL [m|f] [marcha,sentadilla,rango:shoulder|Flexión:R] [n]');process.exit(2);}
const EN_PAGINA=`window.__kpCmp=function(s,excl){excl=new Set(excl||[]);const T=KP.trk;if(!T||!kpReady(T,s))return null;const R={};const cl=m=>{const b=BS(m.userData.sys);if(b!=='oseo'&&m.userData.sys!=='insercion')return excl.has(m.userData.c.id)?'salto':'blando';/* huesos que el propio deform dobla (costillas bajas y vértebras al girar el tronco): no son rígidos y van con claves, como las partes blandas */const e=T.em.get(m);/* W9: las vértebras ya no se doblan con la flexión y la extensión del tronco: siempre «hueso» */if(/^(Vertebra |Sacrum$)/.test(m.userData.c.en))return 'hueso';return e&&!e.rig&&e.K.length>1?'hueso no rígido':'hueso';};
  const add=(k,d,m,nd)=>{const r=R[k]||(R[k]={d:[],n:[],w:new Map(),bad:0});if(!(d>=0)){r.bad++;return;}r.d.push(d);if(nd!=null){r.n.push(nd);if(!r.wn||nd>r.wn[1])r.wn=[m,nd];}if(d>(r.w.get(m)||0))r.w.set(m,d);};
  kpPoseCPU(T,s,(A,E)=>{const cache=new Map(),seen=new Set();
    for(const e of T.es){const m=e.m;seen.add(m);const br=kpBr(T,e,s,true),rg=e.rig&&!br.a.a,a=rg?null:br.a.a.array,b=rg?null:br.b.a.array,t=br.t,C=kpCar(E,e.set,cache).elements,P=m.geometry.attributes.position.array,Nn=m.geometry.attributes.normal.array,k=cl(m),q=e.q;
      const oct=w=>{const aa=Math.floor(w/256);let x=(aa+128)/127.5-1,y=(w-aa*256)/127.5-1,z=1-Math.abs(x)-Math.abs(y);const tt=Math.max(-z,0);x+=x>=0?-tt:tt;y+=y>=0?-tt:tt;const l=Math.hypot(x,y,z)||1;return [x/l,y/l,z/l];};
      if(rg){/* pieza rígida: su malla de reposo con la portadora */const R=m.userData.rest;for(let v=0;v<R.length;v+=3){const x=C[0]*R[v]+C[4]*R[v+1]+C[8]*R[v+2]+C[12],y=C[1]*R[v]+C[5]*R[v+1]+C[9]*R[v+2]+C[13],z=C[2]*R[v]+C[6]*R[v+1]+C[10]*R[v+2]+C[14];add(k,Math.hypot(x-P[v],y-P[v+1],z-P[v+2]),m,null);}continue;}
      for(let i=0,j=0,v=0;i<e.n;i++,j+=4,v+=3){const lx=e.cx+q*(a[j]+(b[j]-a[j])*t),ly=e.cy+q*(a[j+1]+(b[j+1]-a[j+1])*t),lz=e.cz+q*(a[j+2]+(b[j+2]-a[j+2])*t);
        const x=C[0]*lx+C[4]*ly+C[8]*lz+C[12],y=C[1]*lx+C[5]*ly+C[9]*lz+C[13],z=C[2]*lx+C[6]*ly+C[10]*lz+C[14];
        let nd=null;if(i%4===0){const na=oct(a[j+3]),nb=oct(b[j+3]);let nx=na[0]+(nb[0]-na[0])*t,ny=na[1]+(nb[1]-na[1])*t,nz=na[2]+(nb[2]-na[2])*t;const wx=C[0]*nx+C[4]*ny+C[8]*nz,wy=C[1]*nx+C[5]*ny+C[9]*nz,wz=C[2]*nx+C[6]*ny+C[10]*nz,l=Math.hypot(wx,wy,wz)||1,l2=Math.hypot(Nn[v],Nn[v+1],Nn[v+2])||1;nd=Math.acos(Math.max(-1,Math.min(1,(wx*Nn[v]+wy*Nn[v+1]+wz*Nn[v+2])/l/l2)))*180/Math.PI;}
        add(k,Math.hypot(x-P[v],y-P[v+1],z-P[v+2]),m,nd);}}
    /* piezas que deform mueve y que la pista no conoce: se verían en reposo (las que siguen en la CPU son exactas) */
    for(const m of deformed)if(!seen.has(m)&&!T.cpu.has(m)){const P=m.geometry.attributes.position.array,r=m.userData.rest,k=cl(m);for(let v=0;v<P.length;v+=3)add(k,Math.hypot(P[v]-r[v],P[v+1]-r[v+1],P[v+2]-r[v+2]),m,null);}});
  const o={};for(const k in R){const r=R[k],d=Float32Array.from(r.d).sort(),n=Float32Array.from(r.n).sort(),w=[...r.w].sort((x,y)=>y[1]-x[1]).slice(0,6).filter(x=>x[1]>0.00008).map(([m,x])=>m.userData.c.id+' '+m.userData.c.en+' '+(m.userData.c.side||'-')[0]+' '+(x*1000).toFixed(1));
    let m3=0;for(let i=d.length-1;i>=0&&d[i]>0.003;i--)m3++;
    o[k]={v:d.length,p50:d[d.length>>1]*1000,p99:d[Math.floor(d.length*0.99)]*1000,p999:d[Math.floor(d.length*0.999)]*1000,max:d[d.length-1]*1000,mas3:m3,nP99:n[Math.floor(n.length*0.99)],nMax:n[n.length-1],peorN:r.wn?r.wn[0].userData.c.id+' '+r.wn[0].userData.c.en+' '+(r.wn[0].userData.c.side||'-')[0]+' '+r.wn[1].toFixed(1)+'° en s='+s.toFixed(3):'',noFinitos:r.bad,peores:w};}
  return o;};
/* ¿salta el cálculo directo cerca de s? Recorre el tramo entre las dos posturas calculadas que rodean a s en pasos h y mide, en cada pieza
   blanda, cuánto se aparta cada postura de la media de sus vecinas. En un movimiento suave eso baja con h² (con h/4, unas 16 veces menos);
   si en una pieza no baja ni a la mitad al pasar de h a h/4, ahí salta el propio deform. Devuelve solo esas piezas: las demás se siguen midiendo */
window.__kpSalto=function(s){const T=KP.trk,P=T.P.map(p=>p.s).sort((a,b)=>a-b);let a=T.lo,b=T.hi;for(const x of P){if(x<=s)a=x;else{b=x;break;}}const n=Math.max(4,Math.min(24,Math.round((b-a)/((T.hi-T.lo)/300)))),d=(b-a)/n;
  const grab=f=>kpPoseCPU(T,f,()=>{const M=new Map();for(const m of deformed){const k=BS(m.userData.sys);if(k!=='oseo'&&m.userData.sys!=='insercion')M.set(m,m.geometry.attributes.position.array.slice());}return M;});
  const dev=(A,B,C)=>{const o=new Map();for(const [k,Pm] of B){const X=A.get(k),Z=C.get(k);if(!X||!Z)continue;let mx=0;for(let j=0;j<Pm.length;j+=3){const e=Math.hypot((X[j]+Z[j])/2-Pm[j],(X[j+1]+Z[j+1])/2-Pm[j+1],(X[j+2]+Z[j+2])/2-Pm[j+2]);if(e>mx)mx=e;}o.set(k,mx*1000);}return o;};
  const W=new Map();let prev=grab(a),cur=grab(a+d);for(let i=1;i<n;i++){const nx=grab(a+d*(i+1)),x=a+d*i;for(const [m,v] of dev(prev,cur,nx))if(v>0.25&&v>((W.get(m)||[0])[0]))W.set(m,[v,x]);prev=cur;cur=nx;}
  const L=new Map();for(const [m,[v,x]] of W){const k=x.toFixed(6);if(!L.has(k))L.set(k,[x,[]]);L.get(k)[1].push([m,v]);}
  const ids=[],det=[];for(const [,[x,ms]] of L){const h=d/4,q=dev(grab(x-h),grab(x),grab(x+h));for(const [m,v] of ms){const v4=q.get(m)||0;if(v4>=0.5*v){ids.push(m.userData.c.id);det.push(m.userData.c.en+' '+(m.userData.c.side||'-')[0]+' '+v.toFixed(2)+'→'+v4.toFixed(2)+' mm en s='+x.toFixed(3));}}}
  return {a,b,paso:d,ids,det};};
/* lo mismo con la normal de una pieza: ángulo entre n(s) y la media de n(s±h), con h y h/4. Si no baja, la normal del propio cálculo
   directo da un salto ahí (se voltea en un triángulo casi degenerado) */
window.__kpSaltoN=function(s,id){const T=KP.trk,P=T.P.map(p=>p.s).sort((a,b)=>a-b);let a=T.lo,b=T.hi;for(const x of P){if(x<=s)a=x;else{b=x;break;}}const d=(b-a)/2;
  const g=f=>kpPoseCPU(T,f,()=>{for(const m of deformed)if(m.userData.c.id===id)return m.geometry.attributes.normal.array.slice();return null;});
  const dev=h=>{const A=g(s-h),B=g(s),C=g(s+h);if(!A||!B||!C)return 0;let mx=0;for(let j=0;j<B.length;j+=3){const x=A[j]+C[j],y=A[j+1]+C[j+1],z=A[j+2]+C[j+2],l=Math.hypot(x,y,z)||1,lb=Math.hypot(B[j],B[j+1],B[j+2])||1;mx=Math.max(mx,Math.acos(Math.max(-1,Math.min(1,(x*B[j]+y*B[j+1]+z*B[j+2])/l/lb)))*180/Math.PI);}return mx;};
  return [dev(d),dev(d/4)];};`;
module.exports={EN_PAGINA};/* también lo usan otros guiones de análisis */
if(require.main===module)(async()=>{const P=await abrir(URL,{vista:{width:480,height:640}}),{ev}=P;let mal=0;
  await ev('KP.keep=true;'+(process.env.KP_MB?'KP.maxBytes='+(+process.env.KP_MB*1048576)+';':'')+(process.env.KP_POSES?'KP.maxPoses='+(+process.env.KP_POSES)+';':'')+'0');/* KP_MB: tope de memoria de las claves (MB), para probar *//* antes de que se calcule ninguna clave */await preparar(P,{cuerpo:CUERPO});await ev(EN_PAGINA+';0');
  console.log('index.html',P.hash(),'· cuerpo',CUERPO,'· kp',await ev('KP.ok&&KP.on'));
  for(const q of QUE){let ini,par;
    if(q==='marcha'){ini="setGait(true)";par='gait.p';}else if(q==='sentadilla'){ini="setSq(true)";par='SQ.p';}
    else if(q.startsWith('prueba:')){ini=`(()=>{if(gait.on)setGait(false);if(SQ.on)setSq(false);ctStart(CTESTS.find(t=>t.id==='${q.slice(7)}'));})()`;par='CT.k';}
    else{const [,id,mv,lado]=/^rango:([^|]+)\|([^:]+):?([RL])?$/.exec(q)||[];if(!id){console.log('✘ no entiendo',q);mal++;continue;}
      ini=`(()=>{if(gait.on)setGait(false);if(SQ.on)setSq(false);setSide('${lado||'R'}');const j=ROM.find(x=>x.id==='${id}');curJ=j;curM=j.moves.find(x=>x.n==='${mv}')||j.moves[0];angle=0;applyPose();})()`;par='angle';}
    await ev(ini+';0');
    /* el parámetro tiene que moverse para que se calculen las claves (en el rango articular lo mueve la prueba) */
    if(par==='angle')await ev("window.__iv=setInterval(()=>{angle=(angle+curM.max/40)%curM.max;applyPose();},60);0");
    let listo=false;for(let k=0;k<400;k++){await espera(500);const s=JSON.parse(await ev("JSON.stringify({d:!!(KP.trk&&KP.trk.done),ok:KP.ok,f:KP.stats.fail})"));if(!s.ok){console.log('✘ desactivado:',s.f);mal++;break;}if(s.d){listo=true;break;}}
    if(par==='angle')await ev("clearInterval(window.__iv);0");else if(par!=='CT.k')await ev(q==='marcha'?'gait.play=false;0':'SQ.play=false;0');
    if(!listo){console.log('✘',q,': las claves no han terminado');mal++;continue;}
    await ev("kpSync();0");/* al parar entran las claves que esperaban a que el cursor saliera de su tramo */
    const T=JSON.parse(await ev("JSON.stringify({k:KP.trk.P.length,nk:KP.trk.attrs.length,MB:+(KP.trk.bytes/1048576).toFixed(1),lo:KP.trk.lo,hi:KP.trk.hi,ks:KP.trk.P.map(k=>+k.s.toFixed(3)),es:KP.trk.es.length,clamp:KP.stats.clamp,ms:Math.round(KP.stats.ms)})"));
    const tot={},exc=[];
    for(let i=0;i<N;i++){const s=T.lo+(T.hi-T.lo)*((i+0.37)/N);if(T.ks.some(k=>Math.abs(k-s)<1e-6))continue;let r=JSON.parse(await ev(`JSON.stringify(__kpCmp(${s}))`));if(!r){console.log('✘ sin claves en',s);mal++;continue;}
      if(process.env.VER)console.log('   s='+s.toFixed(3),Object.entries(r).map(([k,x])=>k+' p99 '+x.p99.toFixed(2)+' máx '+x.max.toFixed(2)).join(' · '));
      /* fuera de límite en las partes blandas: ¿es un salto del propio cálculo directo? Entonces es una excepción documentada, no un fallo */
      if(r.blando&&(r.blando.p99>1||r.blando.max>3)){const j=JSON.parse(await ev(`JSON.stringify(__kpSalto(${s}))`));if(j.ids.length){r=JSON.parse(await ev(`JSON.stringify(__kpCmp(${s},${JSON.stringify(j.ids)}))`));
          exc.push(`s=${s.toFixed(3)} (tramo ${j.a.toFixed(3)}–${j.b.toFixed(3)}, paso ${j.paso.toPrecision(2)}): el cálculo directo salta en ${j.ids.length} piezas (desviación con h → con h/4): ${j.det.slice(0,4).join(' · ')}`+(r.salto?` · en ellas, con las claves, p99 ${r.salto.p99.toFixed(2)} y máx. ${r.salto.max.toFixed(2)} mm`:''));delete r.salto;}}
      if(r.blando&&r.blando.nMax>NMAX&&r.blando.peorN){const id=r.blando.peorN.split(' ')[0],j=JSON.parse(await ev(`JSON.stringify(__kpSaltoN(${s},'${id}'))`));
        if(j[1]>=0.5*j[0]&&j[0]>10){exc.push(`s=${s.toFixed(3)}: la normal del cálculo directo salta en ${r.blando.peorN.split(' ').slice(0,-3).join(' ')} (con h y h/4 se aparta ${j[0].toFixed(1)}° y ${j[1].toFixed(1)}° de la media de sus vecinas); con las claves, ${r.blando.nMax.toFixed(1)}°`);r.blando.nMax=r.blando.nP99;r.blando.peorN='';}}
      for(const k in r){const a=tot[k]||(tot[k]={p99:0,max:0,p999:0,mas3:0,v:0,nP99:0,nMax:0,nf:0,peores:new Map()});a.p99=Math.max(a.p99,r[k].p99);a.p999=Math.max(a.p999,r[k].p999);a.max=Math.max(a.max,r[k].max);a.mas3+=r[k].mas3;a.v+=r[k].v;a.nP99=Math.max(a.nP99,r[k].nP99||0);if((r[k].nMax||0)>a.nMax){a.nMax=r[k].nMax;a.peorN=r[k].peorN;}a.nf+=r[k].noFinitos;for(const w of r[k].peores){const m=/^(.*) ([\d.]+)$/.exec(w);if(+m[2]>(a.peores.get(m[1])||0))a.peores.set(m[1],+m[2]);}}}
    await ev(par==='CT.k'?"ctStop();0":"kpSync();0");
    console.log(`\n${q}: ${T.k} posturas calculadas (${T.ms} ms), ${T.nk} claves guardadas entre ${T.es} piezas, ${T.MB} MB, recortes ${T.clamp}`);
    for(const k in tot){const a=tot[k],lim=k==='hueso'?[0.1,0.1]:k==='hueso no rígido'?[0.5,1]:[1,3],ok=a.p99<=lim[0]&&a.max<=lim[1]&&!a.nf&&a.nMax<=NMAX;if(!ok)mal++;
      console.log(`  ${ok?'✔':'✘'} ${k}: p99 ${a.p99.toFixed(3)} mm · p99,9 ${a.p999.toFixed(3)} · máx. ${a.max.toFixed(2)} mm · vértices por encima de 3 mm: ${a.mas3} de ${a.v} · normal p99 ${a.nP99.toFixed(2)}° máx. ${a.nMax.toFixed(1)}° · no finitos ${a.nf}`);
      const w=[...a.peores].sort((x,y)=>y[1]-x[1]).slice(0,8);if(w.length&&!ok)console.log('     peores (mm):',w.map(x=>x[0]+' '+x[1]).join(' · '));if(!ok&&a.nMax>NMAX)console.log('     peor normal:',a.peorN);}
    for(const x of exc)console.log('  ⚠ excepción (el cálculo directo salta ahí): '+x);}
  if(P.errores.length)console.log('errores de página:',P.errores.slice(0,5));
  await P.b.close();console.log(mal?`\n✘ ${mal} comprobaciones fuera de límite`:'\n✔ todo dentro de los límites');process.exit(mal?1:0);
})().catch(e=>{console.error(e);process.exit(2);});
