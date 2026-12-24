// Prueba: en cada vista cortada, la pieza que responde el toque en un píxel es la que pinta ese píxel (se enciende cada pieza y se mira qué píxeles cambian), y su color casa con el nombre.
// (d.js: utilidad de Playwright, en X:/tmp/corpus-v173/DISECAR/corr2; ejecutar desde esa carpeta)
const d=require('./d.js'),fs=require('fs');const VI=[['medial'],['hipotalamo'],['cerebelo'],['arterias'],...[.43,.5,.54].map(k=>['corte1_'+k,1,k]),...[0,1,2].flatMap(e=>[.3,.45,.62].map(k=>['corte'+e+'_'+k,e,k]))];
d.va(async b=>{const p=await d.abre(b,process.env.TEL?'tel':'esc','&qa'),mal=[];let TOT=0,BIEN=0;const solo=process.argv[2];
for(const [n,e,k] of VI){if(solo&&!n.startsWith(solo))continue;
 await p.evaluate(([n,e])=>{if(e===undefined){if(DIS.E.corte)document.querySelector('#cor [data-q]')?.click();DIS.abre(n);}else DIS.abre(null);},[n,e]);await d.z(2500);
 if(e!==undefined){if(await p.evaluate(()=>document.querySelector('#cor').hidden)){await p.click('#bCor');await d.z(600);}await p.click(`#cor [data-e="${e}"]`);await d.z(1300);await p.evaluate(k=>{const r=document.querySelector('#rCor');r.value=k*1000;r.dispatchEvent(new Event('input'));},k);await d.z(1500);}
 const r=await p.evaluate(async()=>{const D=DIS,cv=document.querySelector('#c'),W=innerWidth,H=innerHeight,q=document.createElement('canvas');q.width=W;q.height=H;const x=q.getContext('2d',{willReadFrequently:true});
  const rd=()=>new Promise(o=>{D.pide();requestAnimationFrame(()=>{D.pide();requestAnimationFrame(()=>requestAnimationFrame(()=>{x.clearRect(0,0,W,H);x.drawImage(cv,0,0,W,H);o(x.getImageData(0,0,W,H).data);}));});});
  D.E.hov=null;await rd();await new Promise(o=>setTimeout(o,500));const B=await rd(),P=[],ids=new Set();let s=7;const az=()=>(s=(s*16807)%2147483647)/2147483647;
  for(let t=0;t<9000&&P.length<700;t++){const X=az()*W|0,Y=az()*H|0,i=(Y*W+X)*4;if(B[i+3]<250)continue;const z=D.toca(X,Y,0);if(!z){P.push({X,Y,id:null,c:[B[i],B[i+1],B[i+2]]});continue;}ids.add(z.id);
   const ig=[[2,0],[-2,0],[0,2],[0,-2]].every(([a,b])=>{const w=D.toca(X+a,Y+b,0);return w&&w.id===z.id;});P.push({X,Y,id:z.id,n:z.t[0],ig,c:[B[i],B[i+1],B[i+2]],ca:[]});}
  for(const id of ids){D.luz(id,.9,'#00ff40');const N=await rd();D.luz(id,0,D.CLARO?'#ff9350':'#ffb27a');for(const o of P){const i=(o.Y*W+o.X)*4;if(o.id&&Math.abs(N[i]-B[i])+Math.abs(N[i+1]-B[i+1])+Math.abs(N[i+2]-B[i+2])>14)o.ca.push(id);}}
  return {P,ids:ids.size};});
 // dentro: rodeado de la misma pieza (en el borde manda el suavizado)
 const D_=r.P.filter(o=>o.ig),m=D_.filter(o=>!o.ca.includes(o.id)),mz=D_.filter(o=>o.ca.length>1&&o.ca.includes(o.id)).length,nada=r.P.filter(o=>!o.id).length;
 // color frente a nombre en el corte: lo que se llama blanco es claro y poco rojo
 const bl=D_.filter(o=>/^(cbl_sustancia|wm_)/.test(o.id)&&(o.c[0]-o.c[2]>70)),bo=r.P.filter(o=>o.id&&!o.ig).length;
 TOT+=D_.length;BIEN+=D_.length-m.length;console.log(m.length?'✘':'✔',n,'puntos',D_.length,'mal',m.length,'| mezcla con la vecina (suavizado)',mz,'| borde',bo,'| pintado sin nombre',nada,'| «blanca» de color rojizo',bl.length,'| piezas',r.ids);
 for(const o of m.slice(0,6))console.log('   ',o.X,o.Y,'dice',o.id,'pinta',o.ca.join('+')||'nada',o.c.join());for(const o of r.P.filter(o=>!o.id).slice(0,3))console.log('    sin nombre',o.X,o.Y,o.c.join());await p.f('tq_'+n);}
console.log('TOTAL',BIEN+'/'+TOT,p.errs.join('\n')||'consola limpia');});
