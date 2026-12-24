/* Convierte las fichas con cita (una lista escrita por el redactor clínico) al formato que lee disecar/motor.js, repartidas por pieza.
     node tools/disecar/fichas.js <fichas.json[,otras.json]> <mapa.json> <salida.json>
   mapa.json: {piezas:{idDeDisecar:'id de malla o nombre en español de la ficha'},dentro:{idDeDisecar:['nombre en español',…]}}
   «dentro» son estructuras sin pieza propia (la fosa oval, las orejuelas…): salen plegadas en la ficha de la pieza que las contiene. Avisa de lo que falta o sobra. */
const fs=require('fs'),[,,F,M,S]=process.argv,f={piezas:F.split(',').flatMap(x=>JSON.parse(fs.readFileSync(x,'utf8')).piezas)},m=JSON.parse(fs.readFileSync(M,'utf8')),usadas=new Set();
const busca=q=>{const x=f.piezas.find(p=>p.id===q)||f.piezas.find(p=>(p.ids||[]).includes(q))||f.piezas.find(p=>p.es===q);if(!x)console.log('falta la ficha',q);else usadas.add(x);return x;};
const lim=(x,n)=>x&&Object.fromEntries([...(n?['es','en']:[]),'la','que','funcion','rel','clinica','cita','rev'].filter(k=>x[k]).map(k=>[k,k==='cita'&&typeof x[k]==='string'?x[k].replaceAll(' (PDF = impresa)',''):x[k]]));
const o={fichas:{},dentro:{}};for(const k in m.piezas){const x=lim(busca(m.piezas[k]));if(x)o.fichas[k]=x;}for(const k in m.dentro)o.dentro[k]=m.dentro[k].map(q=>lim(busca(q),1)).filter(Boolean);
for(const p of f.piezas)if(!usadas.has(p))console.log('sin usar:',p.es);fs.writeFileSync(S,JSON.stringify(o));console.log(S,Object.keys(o.fichas).length,'fichas,',fs.statSync(S).size,'bytes');
