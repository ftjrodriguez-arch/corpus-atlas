/* Pone al día los archivos de los tráileres en la descarga para usar la app sin conexión (BG_FILES, src/51-interfaz-barras-y-descarga.js).
   Uso, cada vez que se añada o cambie un tráiler: node tools/trailers/descarga.js && node tools/fuente.js montar */
const fs=require('fs'),path=require('path'),R=path.join(__dirname,'../..'),S=path.join(R,'src/51-interfaz-barras-y-descarga.js');
const L=[];(function ver(d){for(const f of fs.readdirSync(path.join(R,d),{withFileTypes:true})){const p=d+'/'+f.name;if(f.isDirectory()){if(f.name!=='guiones')ver(p);}else if(!/\.md$/.test(f.name))L.push([p,fs.statSync(path.join(R,p)).size]);}})('trailers');
let s=fs.readFileSync(S,'utf8');const M=/const BG_FILES=\[([^\n]*?)\];/.exec(s);if(!M)throw new Error('no encuentro BG_FILES');
const o=JSON.parse('['+M[1]+']').filter(f=>!f[0].startsWith('trailers/'));
s=s.replace(M[0],()=>'const BG_FILES='+JSON.stringify([...o,...L])+';');fs.writeFileSync(S,s);
console.log(L.length+' archivos de tráileres, '+(L.reduce((a,f)=>a+f[1],0)/1e6).toFixed(1)+' MB');
