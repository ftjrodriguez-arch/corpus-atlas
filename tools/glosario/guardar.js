// Corpus Atlas — guarda una tanda del diccionario médico (salida del flujo de agentes «diccionario-tanda») en
// data/glosario/<slug>.json, una por rama de tools/glosario/ramas.json.
//
//   node tools/glosario/guardar.js <salida del flujo (.output o .json)>
//
// · quita duplicados contra data/glossary.json y todas las ramas ya guardadas (por título, sin mayúsculas);
// · comprueba que cada entrada traiga sus campos (español e inglés) y descarta las incompletas;
// · las estructuras del atlas (campo «s», nombre inglés del catálogo) pasan a ej: [{txt, s}] → «Ver en el modelo»;
// · marca revision: 'pendiente' (contenido original, pendiente de revisión profesional).
'use strict';
const fs = require('fs'), path = require('path');
const RAIZ = path.resolve(__dirname, '..', '..');
const DIR = path.join(RAIZ, 'data', 'glosario');
const RAMAS = JSON.parse(fs.readFileSync(path.join(__dirname, 'ramas.json'), 'utf8')).ramas;
const NOMBRES = JSON.parse(fs.readFileSync(path.join(__dirname, 'nombres_ramas.json'), 'utf8'));
// el diccionario se redacta en español e inglés (decisión del usuario, 2026-11-23); el portugués de las primeras tandas se conserva
const CAMPOS = ['t', 'cat', 'rama', 'sub', 'def', 'etim', 'en', 'def_en'];

const f = process.argv[2];
if (!f) { console.log('uso: node tools/glosario/guardar.js <salida del flujo>'); process.exit(1); }
const W = JSON.parse(fs.readFileSync(f, 'utf8'));
const R = W.result ? (typeof W.result === 'string' ? JSON.parse(W.result) : W.result) : W;

const CAT = new Set(JSON.parse(fs.readFileSync(path.join(RAIZ, 'data', 'catalog.json'), 'utf8')).map(r => r[1]));
const ya = new Set(JSON.parse(fs.readFileSync(path.join(RAIZ, 'data', 'glossary.json'), 'utf8')).map(e => e.t.toLowerCase()));
fs.mkdirSync(DIR, { recursive: true });
const archivos = {};
for (const a of fs.readdirSync(DIR).filter(x => x.endsWith('.json'))) {
  const s = JSON.parse(fs.readFileSync(path.join(DIR, a), 'utf8')); archivos[a.replace('.json', '')] = s;
  for (const e of s.entradas) ya.add(e.t.toLowerCase());
}
const slugDe = rama => (RAMAS.find(r => r.rama === rama) || {}).slug;
let nuevas = 0, dup = 0, incompletas = 0, sinRama = 0, enlazadas = 0;
for (const e0 of R.entradas || []) {
  const e = Object.assign({}, e0);
  if (CAMPOS.some(k => typeof e[k] !== 'string' || !e[k].trim())) { incompletas++; continue; }
  const k = e.t.toLowerCase().trim();
  if (ya.has(k)) { dup++; continue; }
  const slug = slugDe(e.rama);
  if (!slug) { sinRama++; console.log('  sin rama conocida:', e.rama, '—', e.t); continue; }
  if (e.s) { if (CAT.has(e.s)) { e.ej = [{ txt: e.t, s: e.s }]; enlazadas++; } delete e.s; }
  e.revision = 'pendiente';
  ya.add(k);
  const A = archivos[slug] || (archivos[slug] = { rama: NOMBRES[slug] || { es: e.rama }, entradas: [] });
  A.entradas.push(e); nuevas++;
}
for (const [slug, A] of Object.entries(archivos)) {
  A.entradas.sort((a, b) => a.t.localeCompare(b.t, 'es'));
  fs.writeFileSync(path.join(DIR, slug + '.json'), JSON.stringify(A));
}
const total = Object.values(archivos).reduce((s, A) => s + A.entradas.length, 0);
console.log(`nuevas ${nuevas} · duplicadas ${dup} · incompletas ${incompletas} · sin rama ${sinRama} · enlazadas al modelo ${enlazadas}`);
console.log(`corregidas por el verificador ${R.ncorregidas ?? (R.corregidas || []).length} · descartadas ${(R.descartadas || []).length}`);
console.log(`diccionario ampliado: ${total} entradas en ${Object.keys(archivos).length} ramas (más ${JSON.parse(fs.readFileSync(path.join(RAIZ, 'data', 'glossary.json'), 'utf8')).length} del glosario original)`);
for (const [slug, A] of Object.entries(archivos)) console.log(`  ${slug}: ${A.entradas.length}`);
