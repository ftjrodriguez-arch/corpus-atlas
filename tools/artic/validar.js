// node validar.js archivo.json [-k]  → comprueba formato, idiomas y que toda estructura y movimiento existan
const fs = require('fs');
const R = process.env.CORPUS || require('path').join(__dirname, '../../');
const cat = JSON.parse(fs.readFileSync(R + 'data/catalog.json', 'utf8'));
const E = {};
for (const c of cat) (E[c[4]] = E[c[4]] || new Set()).add(c[1]);
// claves de movimiento: se leen de las tablas ROM, ROM_ADD y ROM_NEW de index.html
const L = fs.readFileSync(R + 'index.html', 'utf8').split('\n');
const a = L.findIndex(x => x.startsWith('const ROM=[')), z = L.findIndex(x => x.startsWith('const ROM_LIG='));
const K = new Set();
{
  let id = '';
  for (const m of L.slice(a, z).join('\n').matchAll(/\{id:'(\w+)',n:|^ ?(\w+):\[|n:'([^']+)',ax:/gm)) {
    if (m[1] || m[2]) id = m[1] || m[2]; else K.add(id + '|' + m[3]);
  }
}
const D = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
let n = 0;
const bad = (p, m) => { n++; console.log('✘', p, m); };
// español e inglés obligatorios; portugués, francés y alemán, opcionales (si faltan o van vacíos, la app usa el inglés)
const t5 = (x, p) => { if (!Array.isArray(x) || x.length < 2 || x.length > 5 || x.some(s => typeof s !== 'string') || !x[0].trim() || !x[1].trim()) bad(p, 'faltan el español o el inglés, o no es un texto válido'); };
const en = (s, k, p) => { if (!E[k].has(s)) bad(p, `no existe en ${k}: ${s}`); };
const mv = (k, p) => { if (!K.has(k)) bad(p, 'movimiento desconocido: ' + k); };
const CL = /^(troclear|trocoide|esferoidea|condilea|silla|plana|bicondilea|sindesmosis|compuesta|funcional|sinfisis)$/;
for (const m of D.mods) {
  const p = m.id;
  for (const k of ['n', 'lead', 'clin']) t5(m[k], p + '.' + k);
  if (m.aviso !== undefined) t5(m.aviso, p + '.aviso');
  (m.bio || []).forEach((b, i) => t5(b, p + '.bio' + i));
  if ((m.bio || []).length < 2) bad(p, 'faltan ideas de biomecánica');
  m.arts.forEach((x, i) => {
    const q = p + '.arts' + i;
    for (const k of ['n', 'tipo', 'ejes', 'sup']) t5(x[k], q + '.' + k);
    if (!CL.test(x.clase)) bad(q, 'clase'); if (!Number.isInteger(x.gl)) bad(q, 'gl');
    x.mv.forEach(k => mv(k, q)); x.huesos.forEach(h => en(h, 'oseo', q));
  });
  m.huesos.forEach(x => { en(x.en, 'oseo', p + '.huesos'); t5(x.t, p + '.huesos ' + x.en); });
  m.lig.forEach(x => { en(x.en, 'articular', p + '.lig'); t5(x.f, p + '.lig ' + x.en); });
  const s = new Set();
  for (const k of ['prof', 'sup']) m.capas[k].forEach(x => { en(x, 'muscular', p + '.capas'); if (s.has(x)) bad(p, 'músculo repetido en capas: ' + x); s.add(x); });
  m.grupos.forEach((g, i) => {
    const q = p + '.grupos' + i; t5(g.n, q); t5(g.t, q + '.t'); if (m.rom.length) mv(g.mv, q); else if (g.mv) bad(q, 'un módulo sin movimiento lleva mv vacío');
    [...g.prim, ...g.sec].forEach(x => { en(x, 'muscular', q); if (!s.has(x)) bad(q, 'no está en capas: ' + x); });
    for (const [x, l] of Object.entries(g.lados || {})) { if (!m.central) bad(q, 'lados solo en módulos centrales'); if (![...g.prim, ...g.sec].includes(x)) bad(q, 'lados: no está en el grupo: ' + x); if (!/^(ipsi|contra)$/.test(l)) bad(q, 'lados: ' + l); }
    if (m.central && /Rotación|Inclinación|Lateralidad/.test(g.mv) && !g.lados) bad(q, 'falta lados (ipsi/contra) en un movimiento hacia un lado');
  });
  if (!m.cortes.length) bad(p, 'sin cortes');
  m.cortes.forEach((c, i) => { if (!['sag', 'fro', 'tra'].includes(c.pl) || typeof c.d !== 'number' || Math.abs(c.d) > 0.08) bad(p + '.cortes' + i, 'pl/d'); t5(c.ver, p + '.cortes' + i); });
  const T = m.trailer;
  if (T.length < 7 || T.length > 9 || T[T.length - 1].e !== 'fin' || (m.rom.length && T.filter(x => x.e === 'mov').length < 2) || (!m.rom.length && T.some(x => x.e === 'mov'))) bad(p, 'tráiler: 7-9 escenas, 2 de movimiento y final');
  T.forEach((x, i) => {
    const q = p + '.trailer' + i; t5(x.t, q);
    if (!/^(tipo|huesos|lig|musculos|mov|corte|fin)$/.test(x.e)) bad(q, 'e');
    if (x.e === 'mov') mv(x.mv, q);
    if (x.t[0].length > 130) bad(q, 'texto largo: ' + x.t[0].length);
  });
  if (m.preg.length !== 3) bad(p, 'deben ser 3 preguntas');
  m.preg.forEach((x, i) => { const q = p + '.preg' + i; t5(x.q, q); t5(x.x, q + '.x'); if (x.o.length !== 4 || !(x.ok >= 0 && x.ok < 4)) bad(q, 'opciones'); x.o.forEach(o => t5(o, q + '.o')); });
  if (!m.fuentes || !m.fuentes.length) bad(p, 'faltan fuentes');
}
if (process.argv[3] === '-k') console.log([...K].join('\n'));
console.log(n ? n + ' fallos' : '✔ correcto: ' + D.mods.map(m => m.id).join(', '));
process.exit(n ? 1 : 0);
