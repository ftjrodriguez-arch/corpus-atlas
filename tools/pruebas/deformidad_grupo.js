/* Banco de ensayo de los grupos GX_T (músculos resueltos con nodos): mide cada variante sin tocar la app.
   Uso: node deformidad_grupo.js URL m|f R|L archivo.json
   archivo: [{g:'subc',ids:['n1634'],pos:['escapula:3:1',…],v:{nombre:'código que cambia T'}}]; T es la entrada de GX_T (T[2] nodos, T[3] fijaciones, T[4] opciones) */
const {abrir,preparar}=require('./comun_mov.js'),fs=require('fs'),path=require('path');const [,,URL,CU='m',LA='R',ARCH]=process.argv;
const COD=eval(/const COD=(`[\s\S]*?__def=[\s\S]*?\}\)\(\);0`);/.exec(fs.readFileSync(path.join(__dirname,'deformidad.js'),'utf8'))[1]);
(async()=>{const S=await abrir(URL,{vista:{width:600,height:600}});await preparar(S,{cuerpo:CU,lado:LA});await S.ev(COD);await S.ev('PP.ok=false;KP.on=false;0');
 for(const c of eval(fs.readFileSync(ARCH,'utf8'))){for(const [n,co] of [['actual',''],...Object.entries(c.v)]){console.log(`${c.g} [${n}]`);console.log(await S.ev(`(()=>{const k=GX_T.findIndex(t=>t[0]==='${c.g}'),T0=GX_T[k],T=[...T0];T[3]=T0[3].map(a=>[...a]);T[4]={...T0[4]};${co};GX_T[k]=T;const lim=()=>{delete GX['${c.g}${LA}'];for(const m of meshes)if(m.userData.gb)delete m.userData.gb['${c.g}'];};lim();const o=[];
  try{for(const p of ${JSON.stringify(c.pos)}){const [j,mv,f]=p.split(':');curJ=ROM.find(x=>x.id===j);curM=curJ.moves[mv];angle=curM.max*f;MUS_HQ=true;MUS_PREV='#';try{applyPose();}finally{MUS_HQ=false;}clearTimeout(MUS_T);const r=__def();for(const i of ${JSON.stringify(c.ids)}){const x=r.find(q=>q.id===i);if(x)o.push('  '+p.padEnd(16)+i+'  est '+x.est+'  apl '+x.apl+'  vol '+x.vol+'  pli '+x.pli+'  nota '+x.nota);}}
   const G=GX['${c.g}${LA}'];if(G&&!${n==='actual'?0:1})o.push('  nodos '+G.n+' fijos '+JSON.stringify([...G.B].reduce((a,b)=>(a[b]=(a[b]||0)+1,a),{}))+' sep '+(G.sp*1000).toFixed(1)+' mm');}finally{GX_T[k]=T0;lim();}return o.join('\\n');})()`));}}
 await S.b.close();process.exit(0);})().catch(e=>{console.error(e);process.exit(2);});
