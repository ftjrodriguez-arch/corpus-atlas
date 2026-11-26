// Corpus Atlas — fusiona casi-duplicados del diccionario médico (mismo concepto con distinto título).
//
//   node tools/glosario/fusionar.js <decisiones del flujo «diccionario-casi-duplicados»> <grupos (todos.json)>
//
// Regla: las entradas de data/glossary.json (glosario original, que usan la web, las patologías y las lecciones por su
// título) nunca se borran ni se renombran. Si un grupo tiene una entrada del glosario original, se queda ella; si tiene
// varias, el grupo no se toca. Si todas son de data/glosario/, se queda la elegida como «principal». Las demás se
// borran y su título pasa a sinónimo de la que se queda, junto con sus enlaces al modelo 3D (ej).
'use strict';
const fs = require('fs'), path = require('path');
const RAIZ = path.resolve(__dirname, '..', '..');
const [fDec, fGru] = process.argv.slice(2);
if (!fDec || !fGru) { console.log('uso: node tools/glosario/fusionar.js <decisiones> <grupos>'); process.exit(1); }
const W = JSON.parse(fs.readFileSync(fDec, 'utf8'));
const decisiones = (W.result || W).decisiones;
const grupos = new Map(JSON.parse(fs.readFileSync(fGru, 'utf8')).map(g => [g.g, g.entradas]));

const FG = path.join(RAIZ, 'data', 'glossary.json'), G = JSON.parse(fs.readFileSync(FG, 'utf8'));
const DIR = path.join(RAIZ, 'data', 'glosario'), ramas = {};
for (const f of fs.readdirSync(DIR).filter(x => x.endsWith('.json'))) ramas[f.replace('.json', '')] = JSON.parse(fs.readFileSync(path.join(DIR, f), 'utf8'));
const busca = (t, f) => f === 'glossary' ? G.find(e => e.t === t) : (ramas[f] ? ramas[f].entradas.find(e => e.t === t) : null);
const borrar = new Map();   // archivo → Set de títulos
let fusionados = 0, borradas = 0, saltados = 0, glosarioTocado = false;
for (const d of decisiones) {
  if (!d.mismo) continue;
  const es = grupos.get(d.g); if (!es || es.length < 2) continue;
  const orig = es.filter(e => e.f === 'glossary');
  if (orig.length > 1) { saltados++; continue; }
  const keeperRef = orig[0] || es.find(e => e.t === d.principal) || es[0];
  const keeper = busca(keeperRef.t, keeperRef.f); if (!keeper) { saltados++; continue; }
  const sin = new Set(keeper.sin || []), ej = keeper.ej ? keeper.ej.slice() : [];
  for (const o of es) {
    if (o === keeperRef) continue;
    const e = busca(o.t, o.f); if (!e) continue;
    if (o.t !== keeper.t) sin.add(o.t);
    for (const s of e.sin || []) if (s !== keeper.t) sin.add(s);
    for (const x of e.ej || []) if (!ej.some(y => (y.s && y.s === x.s) || (y.lm && y.lm === x.lm))) ej.push(x);
    (borrar.get(o.f) || borrar.set(o.f, new Set()).get(o.f)).add(o.t); borradas++;
  }
  keeper.sin = [...sin]; if (ej.length) keeper.ej = ej;
  if (keeperRef.f === 'glossary') glosarioTocado = true;
  fusionados++;
}
for (const [f, ts] of borrar) if (f !== 'glossary' && ramas[f]) ramas[f].entradas = ramas[f].entradas.filter(e => !ts.has(e.t));
for (const [f, A] of Object.entries(ramas)) fs.writeFileSync(path.join(DIR, f + '.json'), JSON.stringify(A));
if (glosarioTocado) fs.writeFileSync(FG, JSON.stringify(G));
console.log(`grupos fusionados ${fusionados} · entradas borradas ${borradas} · grupos con varias del glosario original (sin tocar) ${saltados}`);
