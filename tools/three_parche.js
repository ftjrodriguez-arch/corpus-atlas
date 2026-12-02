/* Cambio local en lib/three.min.js (three.js r147, licencia MIT: lib/LICENSE-three.txt).

   Qué cambia: una sola instrucción en WebGLRenderer (función setProgram). Junto a los uniformes que three.js envía por cada
   objeto (modelViewMatrix, normalMatrix y modelMatrix) se añade uno opcional:

       p_uniforms.setValue(gl,'modelMatrix',object.matrixWorld)
     → p_uniforms.setValue(gl,'modelMatrix',object.matrixWorld), p_uniforms.setOptional(gl,object,'kpU')

   Por qué: las posturas en la GPU (src/25-posturas-gpu.js) necesitan un dato distinto para cada pieza en cada fotograma (la
   fracción entre sus dos claves) y los materiales se comparten entre cientos de piezas. three.js r147 no tiene otra vía para
   un uniforme por objeto que valga también en las sombras. Si el objeto no tiene la propiedad kpU, o el programa no usa ese
   uniforme, no se hace nada: el resto de three.js no cambia.

   La página comprueba al arrancar que la biblioteca cargada lleva el cambio (busca "kpU" en el código de WebGLRenderer). Si
   no lo lleva (por ejemplo, una copia antigua en la caché), usa el método anterior, en la CPU.

     node tools/three_parche.js            aplica el cambio si falta (repetible: si ya está, no hace nada)
     node tools/three_parche.js comprobar  devuelve 1 si lib/three.min.js no lleva el cambio

   Si se actualiza three.js, hay que volver a localizar la instrucción: el nombre de las variables minificadas cambia. */
'use strict';
const fs=require('fs'),path=require('path'),crypto=require('crypto');
const F=path.join(process.env.CORPUS||path.join(__dirname,'..'),'lib','three.min.js');
const ORIGINAL='f34446bf875b5fb0dcd93819ffe1d9e182d46634ee855f5d904c6c4ac7cdbc95';/* SHA-256 de three.min.js r147 sin cambios, con finales de línea LF */
const A='L.setValue(xt,"modelMatrix",r.matrixWorld),',B='L.setValue(xt,"modelMatrix",r.matrixWorld),L.setOptional(xt,r,"kpU"),';
const sha=t=>crypto.createHash('sha256').update(t.replace(/\r\n/g,'\n')).digest('hex');
let t=fs.readFileSync(F,'utf8');const puesto=t.includes(B);
if(process.argv[2]==='comprobar'){console.log(puesto?'✔ lib/three.min.js lleva el cambio':'✘ lib/three.min.js no lleva el cambio');process.exit(puesto?0:1);}
if(puesto){console.log('✔ ya estaba aplicado ('+sha(t).slice(0,16)+')');process.exit(0);}
if(sha(t)!==ORIGINAL){console.error('✘ lib/three.min.js no es la r147 original: revisa el cambio a mano');process.exit(1);}
if(t.split(A).length!==2){console.error('✘ la instrucción no aparece una sola vez');process.exit(1);}
if(!/setOptional\(t,e,i\)\{const n=e\[i\];void 0!==n&&this\.setValue\(t,i,n\)\}/.test(t)){console.error('✘ setOptional no es el esperado');process.exit(1);}
t=t.replace(A,B);fs.writeFileSync(F,t);console.log('✔ aplicado: '+sha(t).slice(0,16));
