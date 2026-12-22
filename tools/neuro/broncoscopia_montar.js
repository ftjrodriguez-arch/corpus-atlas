// B10.2 · Monta micro/broncoscopia.html a partir de las partes de tools/neuro (cabecera, textos, motor, interfaz). Uso: node tools/neuro/broncoscopia_montar.js
const fs=require('fs'),path=require('path');const d=__dirname,R=path.join(d,'..','..');
const p=n=>fs.readFileSync(path.join(d,n),'utf8').replace(/\r\n/g,'\n');
const html=p('broncoscopia_cabeza.html')+p('broncoscopia_textos.js')+'\n'+p('broncoscopia_motor.js')+'\n'+p('broncoscopia_ui.js')+'</script></body></html>\n';
fs.writeFileSync(path.join(R,'micro','broncoscopia.html'),html);console.log('micro/broncoscopia.html',html.length,'bytes');
