// Corpus Atlas (edición Unreal) — riñón con licencia libre: sustituye la superficie del riñón de Z-Anatomy (posible origen en
// el «Kidney» de Lissie Cowley, CC BY-NC 4.0, que Z-Anatomy declara sin decir qué mallas) por la de BodyParts3D 4.0.
//
//   node tools/unreal/rinon_bp3d.js [hombre|mujer]            → pone el riñón de BodyParts3D (n3551 izquierdo, n3552 derecho)
//   node tools/unreal/rinon_bp3d.js [hombre|mujer] --deshacer → vuelve a la malla original
//   Después: .\unreal\py.ps1 'ci.copiar_datos(); ci.importar_mallas(["<cuerpo>/urinario"])'
//
// Fuente: BodyParts3D 4.0, © The Database Center for Life Science (DBCLS), FMA7204 riñón derecho (FJ3147) y FMA7205
// izquierdo (FJ3145), árbol part_of. Licencia de la base de datos: CC BY 4.0 (página de licencia, 2025-02-27; el encabezado
// de los OBJ aún cita la anterior, CC BY-SA 2.1 Japón). Ver ATTRIBUTION.md. Los OBJ van en tools/unreal/bp3d/.
// Encaje: BodyParts3D está en mm con z arriba e y hacia atrás → atlas (x, z, −y) / 1000; después centro, escala uniforme y
// giro por ICP (Kabsch) contra la superficie del riñón de Z-Anatomy, para que el hilio quede donde llegan la pelvis renal,
// la arteria y la vena. Pesos de movimiento (UV), oclusión y alfa: del vértice original más cercano.
'use strict';
const fs = require('fs'), path = require('path');
const PO = require('./postura.js');
const CUERPO = process.argv.slice(2).find(a => !a.startsWith('--')) || 'hombre', DESHACER = process.argv.includes('--deshacer');
const F = path.join(PO.IMP, CUERPO, 'urinario.glb'), DIR = path.join(PO.IMP, 'recortes'), COPIA = path.join(DIR, `${CUERPO}_rinon_original.json`);
const OBJ = { derecho: 'FJ3147.obj', izquierdo: 'FJ3145.obj' };
const NC = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }, CT = { 5121: Uint8Array, 5123: Uint16Array, 5125: Uint32Array, 5126: Float32Array };

/* ── GLB ── */
const buf = fs.readFileSync(F), lj = buf.readUInt32LE(12), js = JSON.parse(buf.slice(20, 20 + lj).toString('utf8'));
let bin = Buffer.from(buf.slice(20 + lj + 8));
function leeAcc(i) { const a = js.accessors[i], v = js.bufferViews[a.bufferView], T = CT[a.componentType], nc = NC[a.type], off = (v.byteOffset || 0) + (a.byteOffset || 0);
  const paso = v.byteStride || nc * T.BYTES_PER_ELEMENT, out = new T(a.count * nc);
  for (let k = 0; k < a.count; k++) for (let c = 0; c < nc; c++) { const p = off + k * paso + c * T.BYTES_PER_ELEMENT;
    out[k * nc + c] = T === Float32Array ? bin.readFloatLE(p) : T === Uint8Array ? bin[p] : T === Uint16Array ? bin.readUInt16LE(p) : bin.readUInt32LE(p); }
  return out; }
const extra = [];
function ponAcc(arr, plantilla, minmax) {
  let off = bin.length + extra.reduce((s, b) => s + b.length, 0); const pad = (4 - off % 4) % 4; if (pad) { extra.push(Buffer.alloc(pad)); off += pad; }
  const b = Buffer.from(arr.buffer, arr.byteOffset, arr.byteLength); extra.push(Buffer.from(b));
  js.bufferViews.push({ buffer: 0, byteOffset: off, byteLength: b.length }); const a = { bufferView: js.bufferViews.length - 1, componentType: plantilla.componentType, count: arr.length / NC[plantilla.type], type: plantilla.type };
  if (plantilla.normalized) a.normalized = true; if (minmax) Object.assign(a, minmax); js.accessors.push(a); return js.accessors.length - 1; }

/* ── OBJ de BodyParts3D → atlas (m) ── */
function leeObj(f) {
  const V = [], I = [];
  for (const l of fs.readFileSync(path.join(__dirname, 'bp3d', f), 'utf8').split(/\r?\n/)) {
    if (l.startsWith('v ')) { const [x, y, z] = l.slice(2).trim().split(/\s+/).map(Number); V.push(x / 1000, z / 1000, -y / 1000); }
    else if (l.startsWith('f ')) { const q = l.slice(2).trim().split(/\s+/).map(s => parseInt(s, 10) - 1); for (let k = 1; k + 1 < q.length; k++) I.push(q[0], q[k], q[k + 1]); }
  }
  return { P: Float64Array.from(V), I: Uint32Array.from(I) };
}

/* ── álgebra mínima para el ICP ── */
const centro = (P, idx) => { const c = [0, 0, 0]; for (const i of idx) for (let k = 0; k < 3; k++) c[k] += P[i * 3 + k]; return c.map(v => v / idx.length); };
function kabsch(A, B) {   // rotación R (3×3) que lleva los puntos centrados A a B: factor polar de Hᵀ por iteración de Newton
  const H = [[0, 0, 0], [0, 0, 0], [0, 0, 0]];
  for (let n = 0; n < A.length; n++) for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) H[i][j] += A[n][i] * B[n][j];
  let X = [[H[0][0], H[1][0], H[2][0]], [H[0][1], H[1][1], H[2][1]], [H[0][2], H[1][2], H[2][2]]];
  const det = M => M[0][0] * (M[1][1] * M[2][2] - M[1][2] * M[2][1]) - M[0][1] * (M[1][0] * M[2][2] - M[1][2] * M[2][0]) + M[0][2] * (M[1][0] * M[2][1] - M[1][1] * M[2][0]);
  const inv = M => { const d = det(M), C = [[0, 0, 0], [0, 0, 0], [0, 0, 0]];
    for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) { const a = M[(j + 1) % 3][(i + 1) % 3] * M[(j + 2) % 3][(i + 2) % 3] - M[(j + 1) % 3][(i + 2) % 3] * M[(j + 2) % 3][(i + 1) % 3]; C[i][j] = a / d; } return C; };
  for (let it = 0; it < 60; it++) { const Y = inv(X), T = [[0, 0, 0], [0, 0, 0], [0, 0, 0]];
    for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) T[i][j] = 0.5 * (X[i][j] + Y[j][i]); X = T; }
  if (det(X) < 0) for (let i = 0; i < 3; i++) X[i][2] *= -1;   // sin espejo
  return X;
}
function cercano(Q, q) { let bd = 1e18, b = 0; for (let j = 0; j < Q.length; j += 3) { const d = (Q[j] - q[0]) ** 2 + (Q[j + 1] - q[1]) ** 2 + (Q[j + 2] - q[2]) ** 2; if (d < bd) { bd = d; b = j / 3; } } return [b, bd]; }

/* ── por pieza ── */
const copia = fs.existsSync(COPIA) ? JSON.parse(fs.readFileSync(COPIA, 'utf8')) : {};
let n = 0;
for (const nodo of js.nodes) {
  if (nodo.mesh == null) continue; const ex = nodo.extras || {}; if (ex.en !== 'Kidney' || !OBJ[ex.lado]) continue;
  const pr = js.meshes[nodo.mesh].primitives[0];
  if (!copia[nodo.name]) copia[nodo.name] = { attributes: Object.assign({}, pr.attributes), indices: pr.indices };
  const orig = copia[nodo.name];
  if (DESHACER) { pr.attributes = Object.assign({}, orig.attributes); pr.indices = orig.indices; delete ex.modelado; delete ex.fuente; nodo.extras = ex; console.log(nodo.name, 'vuelve a la malla original'); n++; continue; }
  const P0 = leeAcc(orig.attributes.POSITION), nv0 = P0.length / 3, A0 = {};
  for (const k of Object.keys(orig.attributes)) if (k !== 'POSITION') A0[k] = leeAcc(orig.attributes[k]);
  const B = leeObj(OBJ[ex.lado]), nv = B.P.length / 3;
  // escala y centro iniciales: el riñón de BodyParts3D es de otra persona; se lleva al tamaño del de Z-Anatomy (escala uniforme)
  const todos0 = [...Array(nv0).keys()], todos = [...Array(nv).keys()];
  const c0 = centro(P0, todos0), cb = centro(B.P, todos);
  const radio = (P, c, idx) => Math.sqrt(idx.reduce((s, i) => s + (P[i * 3] - c[0]) ** 2 + (P[i * 3 + 1] - c[1]) ** 2 + (P[i * 3 + 2] - c[2]) ** 2, 0) / idx.length);
  let s = radio(P0, c0, todos0) / radio(B.P, cb, todos);
  let R = [[1, 0, 0], [0, 1, 0], [0, 0, 1]], t = c0.slice();
  const mueve = (i) => { const p = [B.P[i * 3] - cb[0], B.P[i * 3 + 1] - cb[1], B.P[i * 3 + 2] - cb[2]]; return [0, 1, 2].map(r => s * (R[r][0] * p[0] + R[r][1] * p[1] + R[r][2] * p[2]) + t[r]); };
  const muestra = todos.filter((_, i) => i % Math.max(1, Math.floor(nv / 1500)) === 0);
  let err = 0;
  for (let it = 0; it < 40; it++) {
    const pares = muestra.map(i => { const q = mueve(i), [j, d] = cercano(P0, q); return { i, j, d }; });
    pares.sort((a, b) => a.d - b.d); const buenos = pares.slice(0, Math.floor(pares.length * 0.9));   // fuera el 10 % peor (hilio, bordes)
    err = Math.sqrt(buenos.reduce((a, p) => a + p.d, 0) / buenos.length);
    const ca = [0, 0, 0], cq = [0, 0, 0];
    for (const p of buenos) for (let k = 0; k < 3; k++) { ca[k] += B.P[p.i * 3 + k] - cb[k]; cq[k] += P0[p.j * 3 + k]; }
    for (let k = 0; k < 3; k++) { ca[k] /= buenos.length; cq[k] /= buenos.length; }
    const Aa = buenos.map(p => [0, 1, 2].map(k => B.P[p.i * 3 + k] - cb[k] - ca[k])), Bb = buenos.map(p => [0, 1, 2].map(k => P0[p.j * 3 + k] - cq[k]));
    R = kabsch(Aa, Bb);
    const ra = Aa.map(a => [0, 1, 2].map(r => R[r][0] * a[0] + R[r][1] * a[1] + R[r][2] * a[2]));
    s = ra.reduce((acc, a, k) => acc + a[0] * Bb[k][0] + a[1] * Bb[k][1] + a[2] * Bb[k][2], 0) / ra.reduce((acc, a) => acc + a[0] ** 2 + a[1] ** 2 + a[2] ** 2, 0);
    const rc = [0, 1, 2].map(r => R[r][0] * ca[0] + R[r][1] * ca[1] + R[r][2] * ca[2]);
    t = [0, 1, 2].map(k => cq[k] - s * rc[k]);
  }
  const P = new Float32Array(nv * 3); for (let i = 0; i < nv; i++) P.set(mueve(i), i * 3);
  // normales por vértice
  const I = B.I, N = new Float32Array(nv * 3);
  for (let k = 0; k < I.length; k += 3) { const [a, b, c] = [I[k], I[k + 1], I[k + 2]], u = [0, 1, 2].map(q => P[b * 3 + q] - P[a * 3 + q]), v = [0, 1, 2].map(q => P[c * 3 + q] - P[a * 3 + q]);
    const nn = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; for (const q of [a, b, c]) for (let r = 0; r < 3; r++) N[q * 3 + r] += nn[r]; }
  // si la mayoría de normales mira hacia dentro, se da la vuelta a las caras
  const cc = centro(P, todos); let fuera = 0;
  for (let i = 0; i < nv; i++) fuera += (P[i * 3] - cc[0]) * N[i * 3] + (P[i * 3 + 1] - cc[1]) * N[i * 3 + 1] + (P[i * 3 + 2] - cc[2]) * N[i * 3 + 2] > 0 ? 1 : -1;
  const Iout = Uint32Array.from(I); if (fuera < 0) { for (let k = 0; k < Iout.length; k += 3) { const x = Iout[k + 1]; Iout[k + 1] = Iout[k + 2]; Iout[k + 2] = x; } for (let i = 0; i < N.length; i++) N[i] = -N[i]; }
  for (let i = 0; i < nv; i++) { const l = Math.hypot(N[i * 3], N[i * 3 + 1], N[i * 3 + 2]) || 1; for (let k = 0; k < 3; k++) N[i * 3 + k] /= l; }
  const atr = {};
  const vecino = new Int32Array(nv); for (let i = 0; i < nv; i++) vecino[i] = cercano(P0, [P[i * 3], P[i * 3 + 1], P[i * 3 + 2]])[0];
  for (const k of Object.keys(A0)) { const src = A0[k], nc = src.length / nv0, out = new src.constructor(nv * nc);
    for (let i = 0; i < nv; i++) for (let c = 0; c < nc; c++) out[i * nc + c] = src[vecino[i] * nc + c]; atr[k] = out; }
  if (atr.NORMAL) atr.NORMAL = N;
  if (atr.TANGENT) for (let i = 0; i < nv; i++) {   // tangente perpendicular a la normal (el riñón no tiene fibras)
    const nx = N[i * 3], nz = N[i * 3 + 2]; let tx = -nz, tz = nx; const l = Math.hypot(tx, tz);
    if (l < 1e-6) { tx = 1; tz = 0; } else { tx /= l; tz /= l; } atr.TANGENT.set([tx, 0, tz, 1], i * 4); }
  const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (let i = 0; i < nv; i++) for (let k = 0; k < 3; k++) { lo[k] = Math.min(lo[k], P[i * 3 + k]); hi[k] = Math.max(hi[k], P[i * 3 + k]); }
  const nuevos = { POSITION: ponAcc(P, js.accessors[orig.attributes.POSITION], { min: lo, max: hi }) };
  for (const k of Object.keys(atr)) nuevos[k] = ponAcc(atr[k], js.accessors[orig.attributes[k]]);
  pr.attributes = nuevos; pr.indices = ponAcc(Iout, { componentType: 5125, type: 'SCALAR' });
  ex.modelado = 'rinon_bp3d.js 2026-11-23'; ex.fuente = 'BodyParts3D 4.0 (DBCLS), ' + OBJ[ex.lado].replace('.obj', '') + ', CC BY 4.0'; nodo.extras = ex;
  console.log(`${nodo.name} (${ex.lado}): ${nv0} vértices de Z-Anatomy → ${nv} de BodyParts3D; escala ${s.toFixed(3)}, distancia media tras el encaje ${(err * 1000).toFixed(1)} mm`); n++;
}
if (!n) { console.log('no hay riñón en', F); process.exit(1); }
fs.mkdirSync(DIR, { recursive: true }); fs.writeFileSync(COPIA, JSON.stringify(copia));
bin = Buffer.concat([bin, ...extra]); const padB = (4 - bin.length % 4) % 4; if (padB) bin = Buffer.concat([bin, Buffer.alloc(padB)]);
js.buffers[0].byteLength = bin.length;
let J = Buffer.from(JSON.stringify(js), 'utf8'); J = Buffer.concat([J, Buffer.alloc((4 - J.length % 4) % 4, 0x20)]);
const cab = Buffer.alloc(12), cj = Buffer.alloc(8), cb2 = Buffer.alloc(8);
cj.writeUInt32LE(J.length, 0); cj.writeUInt32LE(0x4E4F534A, 4); cb2.writeUInt32LE(bin.length, 0); cb2.writeUInt32LE(0x004E4942, 4);
cab.writeUInt32LE(0x46546C67, 0); cab.writeUInt32LE(2, 4); cab.writeUInt32LE(12 + 8 + J.length + 8 + bin.length, 8);
fs.writeFileSync(F, Buffer.concat([cab, cj, J, cb2, bin]));
console.log(DESHACER ? 'malla original repuesta' : 'riñón de BodyParts3D puesto; accesores originales en ' + COPIA);
