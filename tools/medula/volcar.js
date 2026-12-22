const { abrir, w } = require('X:/tmp/corpus-v173/comun.js');
(async()=>{
 const {b,p,errs}=await abrir('http://127.0.0.1:8972/index.html?qa',{vp:{width:1100,height:900}});
 const ev=s=>p.evaluate(s=>__qa.ev(s),s);
 await w(2000);
 await ev("['nervioso_central','nervioso_periferico','oseo'].forEach(k=>setOn(k,true))");await w(15000);
 const ids=[];for(let i=3420;i<=3447;i++)ids.push('n'+i);ids.push('n3045','n3418','n3038','n2901');
 const r=await ev(`JSON.stringify(Object.fromEntries(${JSON.stringify(ids)}.map(id=>{const m=meshes.find(m=>m.userData.c&&m.userData.c.id===id);if(!m)return [id,null];m.updateMatrixWorld(true);const g=m.geometry;const pos=Array.from(g.attributes.position.array,v=>+v.toFixed(5));const idx=g.index?Array.from(g.index.array):null;return [id,{pos,idx,mw:Array.from(m.matrixWorld.elements,v=>+v.toFixed(5)),sys:m.userData.sys}]})))`);
 require('fs').writeFileSync('malla_corte.json',r);console.log(r.length,errs);
 // posiciones del bulbo y vértebras ya medidas
 await b.close();
})().catch(e=>{console.error(e);process.exit(1)});
