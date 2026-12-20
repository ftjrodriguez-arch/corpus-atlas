// B10.1 · Monta micro/osteona.html a partir de las partes de tools/neuro (cabecera, textos, motor, interfaz). Uso: node tools/neuro/osteona_montar.js
const fs=require('fs'),path=require('path');const d=__dirname,R=path.join(d,'..','..');
const p=n=>fs.readFileSync(path.join(d,n),'utf8').replace(/\r\n/g,'\n');
const html=p('osteona_cabeza.html')+p('osteona_textos.js')+'\n'+p('osteona_motor.js')+'\n'+p('osteona_ui.js')+'</script></body></html>\n';
fs.writeFileSync(path.join(R,'micro','osteona.html'),html);console.log('micro/osteona.html',html.length,'bytes');
