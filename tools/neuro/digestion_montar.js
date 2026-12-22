// B12.3 · Monta micro/digestion.html a partir de las partes de tools/neuro (cabecera, textos, motor, interfaz). Uso: node tools/neuro/digestion_montar.js
const fs=require('fs'),path=require('path');const d=__dirname,R=path.join(d,'..','..');
const p=n=>fs.readFileSync(path.join(d,n),'utf8').replace(/\r\n/g,'\n');
const html=p('digestion_cabeza.html')+p('digestion_textos.js')+'\n'+p('digestion_motor.js')+'\n'+p('digestion_ui.js')+'</script></body></html>\n';
fs.writeFileSync(path.join(R,'micro','digestion.html'),html);console.log('micro/digestion.html',html.length,'bytes');
