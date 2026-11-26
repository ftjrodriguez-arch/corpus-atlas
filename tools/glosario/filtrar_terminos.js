// Corpus Atlas — filtra términos candidatos del diccionario médico: devuelve solo los que aún no existen.
//
//   node tools/glosario/filtrar_terminos.js <<'EOF'
//   ["Encéfalo", "Reflejo de Moro", {"es": "Sumación temporal", "en": "Temporal summation"}]
//   EOF
//
// Compara (sin mayúsculas ni tildes) con los títulos y sinónimos de data/glossary.json y de data/glosario/*.json, que lee
// del disco en cada llamada: así los agentes que proponen términos no tienen que leer la lista entera (más de 16 000
// títulos) y no se redacta ninguna entrada repetida. Imprime el JSON de los candidatos nuevos, en el mismo formato.
'use strict';
const fs = require('fs'), path = require('path');
const RAIZ = path.resolve(__dirname, '..', '..');
const norm = s => String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/\s+/g, ' ').trim();
const ya = new Set();
const mete = e => { ya.add(norm(e.t)); for (const s of e.sin || []) ya.add(norm(s)); };
JSON.parse(fs.readFileSync(path.join(RAIZ, 'data', 'glossary.json'), 'utf8')).forEach(mete);
const DIR = path.join(RAIZ, 'data', 'glosario');
for (const f of fs.readdirSync(DIR).filter(x => x.endsWith('.json'))) JSON.parse(fs.readFileSync(path.join(DIR, f), 'utf8')).entradas.forEach(mete);
const entrada = fs.readFileSync(0, 'utf8').trim();
const lista = JSON.parse(entrada || '[]');
const vistos = new Set();
const nuevos = lista.filter(x => { const k = norm(typeof x === 'string' ? x : x.es); if (!k || ya.has(k) || vistos.has(k)) return false; vistos.add(k); return true; });
process.stdout.write(JSON.stringify(nuevos));
process.stderr.write(`\n${nuevos.length} nuevos de ${lista.length} (${ya.size} títulos y sinónimos en el diccionario)\n`);
