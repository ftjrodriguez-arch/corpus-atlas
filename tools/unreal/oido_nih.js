// Corpus Atlas (edición Unreal) — oído interno con licencia libre: sustituye el vestíbulo (con los conductos semicirculares)
// y la cóclea de Z-Anatomy, que Z-Anatomy declara tomados del «Anatomy of the Inner Ear» de la Universidad de Dundee
// (CC BY-NC-SA 4.0), por el modelo de NIH 3D 3DPX-002432 «Cochlea and vestibular system from MRI data» (autor nevitdilmen,
// CC BY 4.0; archivo «Cochlea and semicircular canals.stl», fileId 857620).
//
//   node tools/unreal/oido_nih.js [hombre|mujer]            → pone el oído de NIH 3D (n3283/n3284 vestíbulo, n3285/n3286 cóclea)
//   node tools/unreal/oido_nih.js [hombre|mujer] --deshacer → vuelve a las mallas originales
//   Después: .\unreal\py.ps1 'ci.copiar_datos(); ci.importar_mallas(["<cuerpo>/nervioso_central"])'
//
// El STL es un solo oído en una sola malla. Encaje sobre la unión vestíbulo + cóclea de Z-Anatomy de cada lado: centro, ejes
// principales (se prueban las 8 combinaciones de signo, espejo incluido, y gana la de menor distancia tras el ICP) y escala
// uniforme con ICP (Kabsch). Después cada triángulo va a la pieza de Corpus más cercana (cóclea o vestíbulo). Pesos de
// movimiento (UV), oclusión y alfa: del vértice original más cercano. PENDIENTE DE REVISIÓN DEL DIRECTOR CLÍNICO.
'use strict';
const fs = require('fs'), path = require('path');
const PO = require('./postura.js');
const CUERPO = process.argv.slice(2).find(a => !a.startsWith('--')) || 'hombre', DESHACER = process.argv.includes('--deshacer');
const F = path.join(PO.IMP, CUERPO, 'nervioso_central.glb'), DIR = path.join(PO.IMP, 'recortes'), COPIA = path.join(DIR, `${CUERPO}_oido_original.json`);
const STL = path.join(__dirname, 'nih3d', 'cochlea_semicircular.stl');
const FUENTE = 'NIH 3D 3DPX-002432 (nevitdilmen), CC BY 4.0';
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

/* ── STL binario → vértices soldados ── */
function leeStl(f) {
  const b = fs.readFileSync(f), nt = b.readUInt32LE(80), mapa = new Map(), V = [], I = new Uint32Array(nt * 3);
  for (let t = 0; t < nt; t++) for (let k = 0; k < 3; k++) {
    const o = 84 + t * 50 + 12 + k * 12, x = b.readFloatLE(o), y = b.readFloatLE(o + 4), z = b.readFloatLE(o + 8), clave = `${x},${y},${z}`;
    let i = mapa.get(clave); if (i === undefined) { i = V.length / 3; mapa.set(clave, i); V.push(x, y, z); } I[t * 3 + k] = i; }
  return { P: Float64Array.from(V), I };
}

/* ── álgebra ── */
const centro = P => { const c = [0, 0, 0], n = P.length / 3; for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) c[k] += P[i * 3 + k]; return c.map(v => v / n); };
function ejes(P, c) {   // ejes principales (Jacobi sobre la covarianza), ordenados de mayor a menor varianza
  const n = P.length / 3, C = [[0, 0, 0], [0, 0, 0], [0, 0, 0]];
  for (let i = 0; i < n; i++) { const d = [P[i * 3] - c[0], P[i * 3 + 1] - c[1], P[i * 3 + 2] - c[2]]; for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) C[a][b] += d[a] * d[b] / n; }
  let A = C.map(r => r.slice()), V = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
  for (let it = 0; it < 50; it++) for (const [p, q] of [[0, 1], [0, 2], [1, 2]]) {
    if (Math.abs(A[p][q]) < 1e-18) continue;
    const th = 0.5 * Math.atan2(2 * A[p][q], A[q][q] - A[p][p]), c1 = Math.cos(th), s1 = Math.sin(th);
    for (let k = 0; k < 3; k++) { const akp = A[k][p], akq = A[k][q]; A[k][p] = c1 * akp - s1 * akq; A[k][q] = s1 * akp + c1 * akq; }
    for (let k = 0; k < 3; k++) { const apk = A[p][k], aqk = A[q][k]; A[p][k] = c1 * apk - s1 * aqk; A[q][k] = s1 * apk + c1 * aqk; }
    for (let k = 0; k < 3; k++) { const vkp = V[k][p], vkq = V[k][q]; V[k][p] = c1 * vkp - s1 * vkq; V[k][q] = s1 * vkp + c1 * vkq; } }
  const ord = [0, 1, 2].sort((a, b) => A[b][b] - A[a][a]);
  return { ejes: ord.map(j => [V[0][j], V[1][j], V[2][j]]), var: ord.map(j => A[j][j]) };
}
const det3 = M => M[0][0] * (M[1][1] * M[2][2] - M[1][2] * M[2][1]) - M[0][1] * (M[1][0] * M[2][2] - M[1][2] * M[2][0]) + M[0][2] * (M[1][0] * M[2][1] - M[1][1] * M[2][0]);
function polar(H, espejo) {   // matriz ortogonal más cercana a Hᵀ (Newton); con espejo = false, sin reflexión
  let X = [[H[0][0], H[1][0], H[2][0]], [H[0][1], H[1][1], H[2][1]], [H[0][2], H[1][2], H[2][2]]];
  const inv = M => { const d = det3(M), C = [[0, 0, 0], [0, 0, 0], [0, 0, 0]];
    for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) C[i][j] = (M[(j + 1) % 3][(i + 1) % 3] * M[(j + 2) % 3][(i + 2) % 3] - M[(j + 1) % 3][(i + 2) % 3] * M[(j + 2) % 3][(i + 1) % 3]) / d; return C; };
  for (let it = 0; it < 60; it++) { const Y = inv(X), T = [[0, 0, 0], [0, 0, 0], [0, 0, 0]]; for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) T[i][j] = 0.5 * (X[i][j] + Y[j][i]); X = T; }
  if ((det3(X) < 0) !== espejo) for (let i = 0; i < 3; i++) X[i][2] *= -1;
  return X;
}
/* rejilla para buscar el vecino más cercano deprisa */
function rejilla(P, celda) {
  const m = new Map(), k = (x, y, z) => `${Math.floor(x / celda)},${Math.floor(y / celda)},${Math.floor(z / celda)}`;
  for (let i = 0; i < P.length / 3; i++) { const c = k(P[i * 3], P[i * 3 + 1], P[i * 3 + 2]); if (!m.has(c)) m.set(c, []); m.get(c).push(i); }
  return q => { const cx = Math.floor(q[0] / celda), cy = Math.floor(q[1] / celda), cz = Math.floor(q[2] / celda); let bd = 1e18, b = 0;
    for (let r = 1; r < 6; r++) { for (let dx = -r; dx <= r; dx++) for (let dy = -r; dy <= r; dy++) for (let dz = -r; dz <= r; dz++) { const l = m.get(`${cx + dx},${cy + dy},${cz + dz}`); if (!l) continue;
        for (const j of l) { const d = (P[j * 3] - q[0]) ** 2 + (P[j * 3 + 1] - q[1]) ** 2 + (P[j * 3 + 2] - q[2]) ** 2; if (d < bd) { bd = d; b = j; } } }
      if (bd < (r * celda) ** 2) break; }
    if (bd > 1e17) for (let j = 0; j < P.length / 3; j++) { const d = (P[j * 3] - q[0]) ** 2 + (P[j * 3 + 1] - q[1]) ** 2 + (P[j * 3 + 2] - q[2]) ** 2; if (d < bd) { bd = d; b = j; } }
    return [b, bd]; };
}

/* ── encaje de la malla de NIH sobre un conjunto de puntos de Corpus ── */
function encajar(S, T, quiero) {   // S: puntos fuente, T: destino, quiero: true = solo espejo, false = solo giro → { R, s, t, cs, err, p95, max, espejo }
  const cs = centro(S), ct = centro(T), es = ejes(S, cs), et = ejes(T, ct);
  const escala0 = Math.sqrt(et.var.reduce((a, b) => a + b) / es.var.reduce((a, b) => a + b));
  const tam = Math.sqrt(et.var[0]), busca = rejilla(T, tam / 6);
  const paso = Math.max(1, Math.floor(S.length / 3 / 1500)), muestra = []; for (let i = 0; i < S.length / 3; i += paso) muestra.push(i);
  let mejor = null;
  for (let sg = 0; sg < 8; sg++) {
    const sig = [sg & 1 ? -1 : 1, sg & 2 ? -1 : 1, sg & 4 ? -1 : 1];
    // R0 = Σ etᵢ · (sigᵢ esᵢ)ᵀ
    let R = [[0, 0, 0], [0, 0, 0], [0, 0, 0]];
    for (let a = 0; a < 3; a++) for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) R[r][c] += et.ejes[a][r] * sig[a] * es.ejes[a][c];
    const espejo = det3(R) < 0;
    if (quiero !== undefined && espejo !== quiero) continue;
    let s = escala0, t = ct.slice(), err = 0;
    const mueve = i => { const p = [S[i * 3] - cs[0], S[i * 3 + 1] - cs[1], S[i * 3 + 2] - cs[2]]; return [0, 1, 2].map(r => s * (R[r][0] * p[0] + R[r][1] * p[1] + R[r][2] * p[2]) + t[r]); };
    for (let it = 0; it < 30; it++) {
      const pares = muestra.map(i => { const [j, d] = busca(mueve(i)); return { i, j, d }; }).sort((a, b) => a.d - b.d).slice(0, Math.floor(muestra.length * 0.9));
      err = Math.sqrt(pares.reduce((a, p) => a + p.d, 0) / pares.length);
      const ca = [0, 0, 0], cq = [0, 0, 0];
      for (const p of pares) for (let k = 0; k < 3; k++) { ca[k] += S[p.i * 3 + k] - cs[k]; cq[k] += T[p.j * 3 + k]; }
      for (let k = 0; k < 3; k++) { ca[k] /= pares.length; cq[k] /= pares.length; }
      const Aa = pares.map(p => [0, 1, 2].map(k => S[p.i * 3 + k] - cs[k] - ca[k])), Bb = pares.map(p => [0, 1, 2].map(k => T[p.j * 3 + k] - cq[k]));
      const H = [[0, 0, 0], [0, 0, 0], [0, 0, 0]]; for (let n = 0; n < Aa.length; n++) for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) H[i][j] += Aa[n][i] * Bb[n][j];
      R = polar(H, espejo);
      const ra = Aa.map(a => [0, 1, 2].map(r => R[r][0] * a[0] + R[r][1] * a[1] + R[r][2] * a[2]));
      s = ra.reduce((acc, a, k) => acc + a[0] * Bb[k][0] + a[1] * Bb[k][1] + a[2] * Bb[k][2], 0) / ra.reduce((acc, a) => acc + a[0] ** 2 + a[1] ** 2 + a[2] ** 2, 0);
      const rc = [0, 1, 2].map(r => R[r][0] * ca[0] + R[r][1] * ca[1] + R[r][2] * ca[2]); t = [0, 1, 2].map(k => cq[k] - s * rc[k]);
    }
    if (!mejor || err < mejor.err) mejor = { R, s, t, cs, err, espejo, sg, mueve };
  }
  // error de todos los vértices (sin descartar el 10 % peor): percentil 95 y máximo
  const ds = []; for (let i = 0; i < S.length / 3; i++) ds.push(Math.sqrt(busca(mejor.mueve(i))[1]));
  ds.sort((a, b) => a - b); mejor.p95 = ds[Math.floor(ds.length * 0.95)]; mejor.max = ds[ds.length - 1];
  return mejor;
}

/* ── por lado ── */
const copia = fs.existsSync(COPIA) ? JSON.parse(fs.readFileSync(COPIA, 'utf8')) : {};
const nodos = {}; for (const nodo of js.nodes) { const ex = nodo.extras || {}; if (nodo.mesh != null && (ex.en === 'Vestibule' || ex.en === 'Cochlea') && ex.lado) (nodos[ex.lado] = nodos[ex.lado] || {})[ex.en] = nodo; }
if (!Object.keys(nodos).length) { console.log('no hay oído interno en', F); process.exit(1); }
const stl = DESHACER ? null : leeStl(STL);
// Quiralidad: el STL es UN oído. Un lado se encaja con giro y el otro con espejo (director clínico, 2026-11-23: si no, la
// espiral coclear de un lado giraría al revés). Se mide cada lado de las dos maneras y gana el reparto de menor error total.
const elegido = {};
if (!DESHACER) {
  const ajustes = {};
  for (const lado of Object.keys(nodos)) {
    const T = [];
    for (const en of ['Cochlea', 'Vestibule']) { const nodo = nodos[lado][en]; if (!nodo) continue;
      const a = (copia[nodo.name] || js.meshes[nodo.mesh].primitives[0]).attributes; const p = leeAcc(a.POSITION); for (let i = 0; i < p.length; i++) T.push(p[i]); }
    ajustes[lado] = { giro: encajar(stl.P, Float64Array.from(T), false), espejo: encajar(stl.P, Float64Array.from(T), true) };
  }
  const L = Object.keys(ajustes);
  if (L.length === 2) {
    const [a, b] = L, opA = ajustes[a].giro.err + ajustes[b].espejo.err, opB = ajustes[a].espejo.err + ajustes[b].giro.err;
    elegido[a] = opA <= opB ? ajustes[a].giro : ajustes[a].espejo; elegido[b] = opA <= opB ? ajustes[b].espejo : ajustes[b].giro;
    console.log(`quiralidad: ${a} ${opA <= opB ? 'giro' : 'espejo'} / ${b} ${opA <= opB ? 'espejo' : 'giro'} (error total ${(Math.min(opA, opB) * 1000).toFixed(2)} mm frente a ${(Math.max(opA, opB) * 1000).toFixed(2)} mm del reparto contrario)`);
  } else for (const l of L) elegido[l] = ajustes[l].giro.err <= ajustes[l].espejo.err ? ajustes[l].giro : ajustes[l].espejo;
}
// componentes conexas de una lista de triángulos (para comprobar que cada pieza sale de una pieza, sin islas)
function componentes(lista) {
  const padre = new Map(), raiz = v => { while (padre.get(v) !== v) { padre.set(v, padre.get(padre.get(v))); v = padre.get(v); } return v; };
  for (const f of lista) for (const v of f) if (!padre.has(v)) padre.set(v, v);
  for (const [a, b, c] of lista) { const ra = raiz(a); padre.set(raiz(b), ra); padre.set(raiz(c), ra); }
  const r = new Set(); for (const v of padre.keys()) r.add(raiz(v)); return r.size;
}
for (const lado of Object.keys(nodos)) {
  const pares = [['Cochlea', nodos[lado].Cochlea], ['Vestibule', nodos[lado].Vestibule]].filter(p => p[1]);
  const orig = {};
  for (const [en, nodo] of pares) { const pr = js.meshes[nodo.mesh].primitives[0]; if (!copia[nodo.name]) copia[nodo.name] = { attributes: Object.assign({}, pr.attributes), indices: pr.indices }; orig[en] = copia[nodo.name]; }
  if (DESHACER) { for (const [en, nodo] of pares) { const pr = js.meshes[nodo.mesh].primitives[0], ex = nodo.extras; pr.attributes = Object.assign({}, orig[en].attributes); pr.indices = orig[en].indices; delete ex.modelado; delete ex.fuente; console.log(nodo.name, 'vuelve a la malla original'); } continue; }
  // puntos de Corpus (unión) con su pieza
  const P0 = {}, A0 = {}; let T = [], etiqueta = [];
  for (const [en] of pares) { P0[en] = leeAcc(orig[en].attributes.POSITION); A0[en] = {}; for (const k of Object.keys(orig[en].attributes)) if (k !== 'POSITION') A0[en][k] = leeAcc(orig[en].attributes[k]);
    for (let i = 0; i < P0[en].length; i++) T.push(P0[en][i]); for (let i = 0; i < P0[en].length / 3; i++) etiqueta.push(en); }
  T = Float64Array.from(T);
  const E = elegido[lado], nv = stl.P.length / 3;
  const P = new Float64Array(nv * 3);
  for (let i = 0; i < nv; i++) { const p = [stl.P[i * 3] - E.cs[0], stl.P[i * 3 + 1] - E.cs[1], stl.P[i * 3 + 2] - E.cs[2]]; for (let r = 0; r < 3; r++) P[i * 3 + r] = E.s * (E.R[r][0] * p[0] + E.R[r][1] * p[1] + E.R[r][2] * p[2]) + E.t[r]; }
  // cada triángulo, a la pieza de Corpus más cercana a su centro
  const buscaT = rejilla(T, 0.0008), nt = stl.I.length / 3, tri = { Cochlea: [], Vestibule: [] };
  for (let t = 0; t < nt; t++) { const [a, b, c] = [stl.I[t * 3], stl.I[t * 3 + 1], stl.I[t * 3 + 2]];
    const q = [0, 1, 2].map(k => (P[a * 3 + k] + P[b * 3 + k] + P[c * 3 + k]) / 3); const [j] = buscaT(q); tri[etiqueta[j]].push(E.espejo ? [a, c, b] : [a, b, c]); }
  // islas: los triángulos de una pieza que no están unidos a su componente mayor pasan a la otra pieza
  for (const [de, a] of [['Cochlea', 'Vestibule'], ['Vestibule', 'Cochlea']]) {
    const lista = tri[de], padre = new Map(), raiz = v => { while (padre.get(v) !== v) { padre.set(v, padre.get(padre.get(v))); v = padre.get(v); } return v; };
    for (const f of lista) for (const v of f) if (!padre.has(v)) padre.set(v, v);
    for (const [x, y, z] of lista) { const r = raiz(x); padre.set(raiz(y), r); padre.set(raiz(z), r); }
    const cuenta = new Map(); for (const f of lista) { const r = raiz(f[0]); cuenta.set(r, (cuenta.get(r) || 0) + 1); }
    let mayor = null, nm = -1; for (const [r, c] of cuenta) if (c > nm) { nm = c; mayor = r; }
    const quedan = [], pasan = []; for (const f of lista) (raiz(f[0]) === mayor ? quedan : pasan).push(f);
    if (pasan.length) { tri[de] = quedan; tri[a] = tri[a].concat(pasan); console.log(`  ${pasan.length} triángulos sueltos de ${de} pasan a ${a}`); }
  }
  console.log(`${lado}: encaje con ${E.espejo ? 'espejo' : 'giro'} (combinación ${E.sg}), escala ${E.s.toExponential(3)}, distancia media ${(E.err * 1000).toFixed(2)} mm, p95 ${(E.p95 * 1000).toFixed(2)} mm, máx ${(E.max * 1000).toFixed(2)} mm; triángulos → cóclea ${tri.Cochlea.length} (${componentes(tri.Cochlea)} componentes), vestíbulo ${tri.Vestibule.length} (${componentes(tri.Vestibule)} componentes)`);
  for (const [en, nodo] of pares) {
    const lista = tri[en]; if (!lista.length) { console.log('  sin triángulos para', en, '— se deja la original'); continue; }
    // vértices propios de la pieza
    const nuevoDe = new Map(), V = [], I = new Uint32Array(lista.length * 3);
    lista.forEach((f, t) => f.forEach((v, k) => { let w = nuevoDe.get(v); if (w === undefined) { w = V.length; nuevoDe.set(v, w); V.push(v); } I[t * 3 + k] = w; }));
    const n2 = V.length, Pn = new Float32Array(n2 * 3); V.forEach((v, i) => Pn.set([P[v * 3], P[v * 3 + 1], P[v * 3 + 2]], i * 3));
    const N = new Float32Array(n2 * 3);
    for (let k = 0; k < I.length; k += 3) { const [a, b, c] = [I[k], I[k + 1], I[k + 2]], u = [0, 1, 2].map(q => Pn[b * 3 + q] - Pn[a * 3 + q]), v = [0, 1, 2].map(q => Pn[c * 3 + q] - Pn[a * 3 + q]);
      const nn = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; for (const q of [a, b, c]) for (let r = 0; r < 3; r++) N[q * 3 + r] += nn[r]; }
    for (let i = 0; i < n2; i++) { const l = Math.hypot(N[i * 3], N[i * 3 + 1], N[i * 3 + 2]) || 1; for (let k = 0; k < 3; k++) N[i * 3 + k] /= l; }
    const Po = P0[en], nv0 = Po.length / 3, busca = rejilla(Po, 0.0008), atr = {};
    const vec = new Int32Array(n2); for (let i = 0; i < n2; i++) vec[i] = busca([Pn[i * 3], Pn[i * 3 + 1], Pn[i * 3 + 2]])[0];
    for (const k of Object.keys(A0[en])) { const src = A0[en][k], nc = src.length / nv0, out = new src.constructor(n2 * nc); for (let i = 0; i < n2; i++) for (let c = 0; c < nc; c++) out[i * nc + c] = src[vec[i] * nc + c]; atr[k] = out; }
    if (atr.NORMAL) atr.NORMAL = N;
    if (atr.TANGENT) for (let i = 0; i < n2; i++) { const nx = N[i * 3], nz = N[i * 3 + 2]; let tx = -nz, tz = nx; const l = Math.hypot(tx, tz); if (l < 1e-6) { tx = 1; tz = 0; } else { tx /= l; tz /= l; } atr.TANGENT.set([tx, 0, tz, 1], i * 4); }
    const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (let i = 0; i < n2; i++) for (let k = 0; k < 3; k++) { lo[k] = Math.min(lo[k], Pn[i * 3 + k]); hi[k] = Math.max(hi[k], Pn[i * 3 + k]); }
    const pr = js.meshes[nodo.mesh].primitives[0], nuevos = { POSITION: ponAcc(Pn, js.accessors[orig[en].attributes.POSITION], { min: lo, max: hi }) };
    for (const k of Object.keys(atr)) nuevos[k] = ponAcc(atr[k], js.accessors[orig[en].attributes[k]]);
    pr.attributes = nuevos; pr.indices = ponAcc(I, { componentType: 5125, type: 'SCALAR' });
    nodo.extras.modelado = 'oido_nih.js 2026-11-23'; nodo.extras.fuente = FUENTE;
    console.log(`  ${nodo.name} ${en}: ${nv0} vértices de Z-Anatomy → ${n2} de NIH 3D`);
  }
}
fs.mkdirSync(DIR, { recursive: true }); fs.writeFileSync(COPIA, JSON.stringify(copia));
bin = Buffer.concat([bin, ...extra]); const padB = (4 - bin.length % 4) % 4; if (padB) bin = Buffer.concat([bin, Buffer.alloc(padB)]);
js.buffers[0].byteLength = bin.length;
let J = Buffer.from(JSON.stringify(js), 'utf8'); J = Buffer.concat([J, Buffer.alloc((4 - J.length % 4) % 4, 0x20)]);
const cab = Buffer.alloc(12), cj = Buffer.alloc(8), cb2 = Buffer.alloc(8);
cj.writeUInt32LE(J.length, 0); cj.writeUInt32LE(0x4E4F534A, 4); cb2.writeUInt32LE(bin.length, 0); cb2.writeUInt32LE(0x004E4942, 4);
cab.writeUInt32LE(0x46546C67, 0); cab.writeUInt32LE(2, 4); cab.writeUInt32LE(12 + 8 + J.length + 8 + bin.length, 8);
fs.writeFileSync(F, Buffer.concat([cab, cj, J, cb2, bin]));
console.log(DESHACER ? 'mallas originales repuestas' : 'oído interno de NIH 3D puesto; accesores originales en ' + COPIA);
