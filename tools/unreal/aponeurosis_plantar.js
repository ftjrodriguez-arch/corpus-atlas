// Corpus Atlas (edición Unreal) — aponeurosis plantar modelada: sustituye la malla de Z-Anatomy por una propia.
//
//   node tools/unreal/aponeurosis_plantar.js [hombre|mujer]            → genera y pone la pieza nueva
//   node tools/unreal/aponeurosis_plantar.js [hombre|mujer] --deshacer → vuelve a la malla original
//   Después: tendones.js <cuerpo> --restaurar y --aplicar, y .\unreal\py.ps1 'ci.copiar_datos(); ci.importar_mallas(["<cuerpo>/muscular"])'
//
// La pieza de Z-Anatomy (240 vértices) era una lámina oscura sin bandas que terminaba antes de las cabezas de los
// metatarsianos (capturas pl_sola, pl_abajo). Se construye de nuevo con el mismo criterio que la palmar
// (aponeurosis_palmar.js) y la especificación del director clínico (2026-11-23; Gray 42.ª, Moore 8.ª, Netter 7.ª):
//   · parte central: vértice de ~18 mm en la apófisis medial de la tuberosidad del calcáneo; se ensancha hacia delante y
//     a la mitad de los metatarsianos se divide en cinco bandas (también la del dedo gordo);
//   · cada banda, a la altura de la cabeza del metatarsiano, se parte en dos lengüetas a los lados de la vaina flexora
//     que terminan en el 25–30 % proximal de la falange proximal (nada más distal);
//   · banda lateral (calcaneometatarsiana): de la apófisis lateral del calcáneo a la tuberosidad del 5.º metatarsiano;
//   · la parte medial (sobre el abductor del dedo gordo) es fina: no se dibuja, deja ver el músculo;
//   · los fascículos transversos sobre las cabezas son la pieza «Superficial transverse metatarsal ligament», que ya existe.
// La superficie sale de la cara inferior de la malla original; donde esta no llega (bajo las cabezas y las falanges), del
// fondo de los huesos menos el espesor de las partes blandas. Pesos de movimiento (UV), oclusión y alfa: del vértice
// original más cercano. Canal G = 255 (aponeurosis). PENDIENTE DE REVISIÓN PROFESIONAL.
'use strict';
const fs = require('fs'), path = require('path');
const PO = require('./postura.js');
const CUERPO = process.argv.slice(2).find(a => !a.startsWith('--')) || 'hombre', DESHACER = process.argv.includes('--deshacer');
const F = path.join(PO.IMP, CUERPO, 'muscular.glb'), DIR = path.join(PO.IMP, 'recortes'), COPIA = path.join(DIR, `${CUERPO}_aponeurosis_plantar_original.json`);
const M = {   // medidas (m) y proporciones; revisar con el director clínico
  vertice_ancho: 0.018, vertice_tras_calcaneo: 0.016, vertice_medial: 0.30,
  banda_ancho: 0.010, lengueta_ancho: 0.0035, lengueta_sep: 0.0042, lengueta_sep_menor: 0.0029, banda_hasta_falange: 0.28,
  bajo_hueso_punta: 0.0025,   // las lengüetas terminan en profundidad, junto a la vaina y la base de la falange
  lateral_ancho: 0.011, lateral_desde: 0.022,
  cuerda: 0.008,           // altura máxima sobre el fondo de la malla original en la misma franja (arco medial)
  bajo_hueso: 0.006,       // espesor de partes blandas entre el fondo del hueso y la aponeurosis donde no hay malla original
  estria_long: 22, estria_trans_paso: 0.0035, estria_fuerza: 0.22, distal: 0.72,
  oclusion: 238, separacion: 0.001,
};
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

/* ── huesos del pie (capa ósea del hombre: la mujer comparte el esqueleto; el pie no cambia con la pelvis) ──
   Coordenadas glTF: y arriba, z hacia los dedos, x hacia fuera del lado (derecho negativo). */
const ORD = ['first', 'second', 'third', 'fourth', 'fifth'];
function huesos(lado) {
  const C = PO.capa('hombre/oseo'), H = { pts: [] };
  for (const n of C.g.nodes) { const ex = n.extras || {}; if (n.mesh === undefined || ex.lado !== lado) continue;
    let k = null;
    if (ex.en === 'Calcaneus') k = 'calc';
    else { const m = /^(First|Second|Third|Fourth|Fifth) metatarsal bone$/.exec(ex.en) || /^Proximal phalanx of (first|second|third|fourth|fifth) finger of foot$/.exec(ex.en);
      if (m) k = (/metatarsal/.test(ex.en) ? 'mt' : 'fp') + (ORD.indexOf(m[1].toLowerCase()) + 1); }
    if (!k) continue;
    const b = PO.pieza('hombre/oseo', n.name), lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
    for (let i = 0; i < b.nv; i++) for (let c = 0; c < 3; c++) { lo[c] = Math.min(lo[c], b.P[i * 3 + c]); hi[c] = Math.max(hi[c], b.P[i * 3 + c]); }
    // centro (x) de la rebanada del hueso a una fracción t de su largo en z: sigue la oblicuidad de los metatarsianos
    const enZ = t => { const z0 = lo[2] + (hi[2] - lo[2]) * t, h = 0.004; let sx = 0, n2 = 0;
      for (let i = 0; i < b.nv; i++) if (Math.abs(b.P[i * 3 + 2] - z0) < h) { sx += b.P[i * 3]; n2++; } return [n2 ? sx / n2 : (lo[0] + hi[0]) / 2, z0]; };
    H[k] = { lo, hi, enZ };
    if (k === 'calc') {   // anchura de la tuberosidad (tercio posterior y plantar; sin el sustentáculo, que sobresale a media altura)
      let a = 1e9, z = -1e9;
      for (let i = 0; i < b.nv; i++) if (b.P[i * 3 + 2] < lo[2] + 0.025 && b.P[i * 3 + 1] < lo[1] + 0.010) { a = Math.min(a, b.P[i * 3]); z = Math.max(z, b.P[i * 3]); }
      H[k].tub = a < 1e8 ? [a, z] : [lo[0], hi[0]];
    }
    for (let i = 0; i < b.nv; i += 2) H.pts.push(b.P[i * 3], b.P[i * 3 + 1], b.P[i * 3 + 2]);
  }
  for (const k of ['calc', 'mt1', 'mt2', 'mt3', 'mt4', 'mt5', 'fp1', 'fp2', 'fp3', 'fp4', 'fp5']) if (!H[k]) throw new Error(`falta el hueso ${k} (${lado})`);
  return H;
}

/* ── plantilla 2D en el plano (x, z) ── */
function plantilla(H) {
  const V = [], T = [], info = [];
  const rejilla = (nu, nv, f, parte, eje) => { const b = V.length;
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const u = i / nu, v = j / nv; V.push(f(u, v)); info.push({ parte, u, v, eje }); }
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = b + j * (nu + 1) + i; T.push([a, a + 1, a + nu + 2], [a, a + nu + 2, a + nu + 1]); } };
  const lerp = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
  const c = H.calc, fuera = Math.sign(c.lo[0] + c.hi[0]) || 1;          // hacia fuera del lado (lateral)
  const lat = fuera > 0 ? c.hi[0] : c.lo[0];
  // vértice en la apófisis medial de la tuberosidad: 30 % de la anchura de la TUBEROSIDAD desde medial (director, 2026-11-23:
  // la caja del calcáneo entero incluye el sustentáculo y desplazaba el vértice), por delante de su borde posterior
  const latT = fuera > 0 ? c.tub[1] : c.tub[0], medT = fuera > 0 ? c.tub[0] : c.tub[1];
  const A = [medT + (latT - medT) * M.vertice_medial, c.lo[2] + M.vertice_tras_calcaneo];
  const A1 = [A[0] - fuera * M.vertice_ancho / 2, A[1]], A2 = [A[0] + fuera * M.vertice_ancho / 2, A[1]];
  // base: mitad de los metatarsianos (1.º medial, 5.º lateral)
  const mid = k => H['mt' + k].enZ(0.5);
  const B = mid(1), C = mid(5);
  rejilla(60, 70, (u, v) => lerp(lerp(A1, B, v), lerp(A2, C, v), u), 'central', null);
  const baseZ = x => B[1] + (C[1] - B[1]) * (x - B[0]) / (C[0] - B[0]);
  // cinco bandas: de la base (mitad del metatarsiano) a la cabeza, y dos lengüetas hasta el 28 % de la falange proximal
  for (const k of [1, 2, 3, 4, 5]) {
    const mt = H['mt' + k], fp = H['fp' + k], p0 = mt.enZ(0.5), x0 = p0[0], z0 = baseZ(x0) - 0.003;
    const cab = mt.enZ(0.9), fin = fp.enZ(M.banda_hasta_falange), f1 = k === 1 ? 1.3 : 1, anchoK = M.banda_ancho * (k === 1 ? 1.35 : k === 5 ? 0.8 : 1);
    rejilla(8, 20, (u, v) => { const q = lerp([x0, z0], cab, v); return [q[0] + (u - 0.5) * anchoK * (1 - 0.15 * v), q[1]]; }, 'banda', [cab[0] - x0, cab[1] - z0]);
    // lengüetas casi paralelas a los lados de la vaina flexora (no en «V»; director 2026-11-23, Bojsen-Møller 1976); la del dedo
    // gordo flanquea el flexor largo hasta el complejo sesamoideo y conserva su separación
    const sep = k === 1 ? M.lengueta_sep * f1 : M.lengueta_sep_menor * (k === 5 ? 0.8 : 1), abre = k === 1 ? [0.6, 0.4] : [0.85, 0.15];
    for (const s of [-1, 1]) rejilla(3, 10, (u, v) => { const q = lerp([cab[0], cab[1] - 0.001], fin, v), w = M.lengueta_ancho * f1 * (1 - 0.4 * v);
      return [q[0] + s * sep * (abre[0] + abre[1] * v) + (u - 0.5) * w, q[1]]; }, 'lengueta', [fin[0] - cab[0], fin[1] - cab[1]]);
  }
  // banda lateral: apófisis lateral del calcáneo → tuberosidad del 5.º metatarsiano (extremo proximal y lateral)
  const L0 = [lat - fuera * 0.006, c.lo[2] + M.lateral_desde], t5 = H.mt5.enZ(0.06), L1 = [t5[0] + fuera * 0.004, t5[1]];
  rejilla(5, 30, (u, v) => { const q = lerp(L0, L1, v); return [q[0] + (u - 0.5) * M.lateral_ancho * (1 - 0.3 * v), q[1]]; }, 'lateral', [L1[0] - L0[0], L1[1] - L0[1]]);
  return { V, T, info, A, B, C };
}

/* ── altura (y) de la cara inferior de la malla original en (x, z); null si no la cubre ── */
function proyector(P, I) {
  const tris = []; for (let t = 0; t < I.length; t += 3) { const a = I[t] * 3, b = I[t + 1] * 3, c = I[t + 2] * 3; tris.push([P[a], P[a + 1], P[a + 2], P[b], P[b + 1], P[b + 2], P[c], P[c + 1], P[c + 2]]); }
  return (x, z) => { let y = 1e9;
    for (const [ax, ay, az, bx, by, bz, cx, cy, cz] of tris) { const d = (bz - cz) * (ax - cx) + (cx - bx) * (az - cz); if (Math.abs(d) < 1e-14) continue;
      const l1 = ((bz - cz) * (x - cx) + (cx - bx) * (z - cz)) / d, l2 = ((cz - az) * (x - cx) + (ax - cx) * (z - cz)) / d, l3 = 1 - l1 - l2;
      if (l1 < -1e-6 || l2 < -1e-6 || l3 < -1e-6) continue; const yy = l1 * ay + l2 * by + l3 * cy; if (yy < y) y = yy; }
    return y < 1e8 ? y : null; };
}
/* fondo de los huesos en (x, z): el punto más bajo cerca, menos el espesor de partes blandas */
function fondo(H) {
  const p = H.pts;
  return (x, z, bajo = M.bajo_hueso) => { let y = 1e9, r = 0.007;
    for (let tries = 0; tries < 4 && y > 1e8; tries++, r *= 1.6)
      for (let i = 0; i < p.length; i += 3) if ((p[i] - x) ** 2 + (p[i + 2] - z) ** 2 < r * r && p[i + 1] < y) y = p[i + 1];
    return y - bajo; };
}

/* ── por pieza ── */
const copia = fs.existsSync(COPIA) ? JSON.parse(fs.readFileSync(COPIA, 'utf8')) : {};
const ss = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
let n = 0;
for (const nodo of js.nodes) {
  if (nodo.mesh == null) continue; const ex = nodo.extras || {}; if (ex.en !== 'Plantar aponeurosis') continue;
  const pr = js.meshes[nodo.mesh].primitives[0];
  if (!copia[nodo.name]) copia[nodo.name] = { attributes: Object.assign({}, pr.attributes), indices: pr.indices };
  const orig = copia[nodo.name];
  if (DESHACER) { pr.attributes = Object.assign({}, orig.attributes); pr.indices = orig.indices; delete ex.modelado; nodo.extras = ex; console.log(nodo.name, 'vuelve a la malla original'); n++; continue; }
  const P0 = leeAcc(orig.attributes.POSITION), I0 = leeAcc(orig.indices), nv0 = P0.length / 3, A0 = {};
  for (const k of Object.keys(orig.attributes)) if (k !== 'POSITION') A0[k] = leeAcc(orig.attributes[k]);
  let zMax = -1e9; for (let i = 0; i < nv0; i++) zMax = Math.max(zMax, P0[i * 3 + 2]);
  const H = huesos(ex.lado), PL = plantilla(H), yo = proyector(P0, I0), yb = fondo(H), NV = PL.V.length;
  const P = new Float32Array(NV * 3);
  // la aponeurosis cruza el arco tensa (cuerda), no pegada a los huesos: bajo el arco medial no sube más de M.cuerda sobre
  // el punto más bajo de la malla original en esa franja de z (sin esto el borde medial trepaba al sustentáculo, 4 cm)
  const yFila = z => { let m = 1e9; for (let j = 0; j < nv0; j++) if (Math.abs(P0[j * 3 + 2] - z) < 0.006) m = Math.min(m, P0[j * 3 + 1]); return m; };
  PL.V.forEach(([x, z], i) => { const inf = PL.info[i], a = yo(x, z);
    const b = yb(x, z, inf.parte === 'lengueta' ? M.bajo_hueso + (M.bajo_hueso_punta - M.bajo_hueso) * inf.v : M.bajo_hueso);
    // hacia el borde distal de la malla original se pasa al fondo de los huesos (sin escalón)
    const t = ss(zMax - 0.015, zMax - 0.002, z);
    let y = a === null ? b : a + (b - a) * t;
    const f = yFila(z); if (f < 1e8) y = Math.min(y, f + M.cuerda);
    P[i * 3] = x; P[i * 3 + 1] = y - M.separacion; P[i * 3 + 2] = z; });
  // suavizado de la altura (la proyección por triángulos deja escalones donde la malla original era gruesa)
  const vec = Array.from({ length: NV }, () => new Set());
  for (const [a, b, c] of PL.T) { vec[a].add(b).add(c); vec[b].add(a).add(c); vec[c].add(a).add(b); }
  for (let it = 0; it < 6; it++) { const Y = new Float32Array(NV);
    for (let i = 0; i < NV; i++) { let s = P[i * 3 + 1], m = 1; for (const j of vec[i]) { s += P[j * 3 + 1]; m++; } Y[i] = s / m; }
    for (let i = 0; i < NV; i++) P[i * 3 + 1] = Y[i]; }
  // triángulos con la normal hacia abajo (la planta mira a −y)
  const I = new Uint32Array(PL.T.length * 3);
  PL.T.forEach(([a, b, c], t) => { const ux = P[b * 3] - P[a * 3], uz = P[b * 3 + 2] - P[a * 3 + 2], vx = P[c * 3] - P[a * 3], vz = P[c * 3 + 2] - P[a * 3 + 2];
    const ny = uz * vx - ux * vz; I.set(ny <= 0 ? [a, b, c] : [a, c, b], t * 3); });
  const N = new Float32Array(NV * 3);
  for (let t = 0; t < I.length; t += 3) { const [a, b, c] = [I[t], I[t + 1], I[t + 2]], u = [0, 1, 2].map(k => P[b * 3 + k] - P[a * 3 + k]), v = [0, 1, 2].map(k => P[c * 3 + k] - P[a * 3 + k]);
    const nn = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; for (const q of [a, b, c]) for (let k = 0; k < 3; k++) N[q * 3 + k] += nn[k]; }
  for (let i = 0; i < NV; i++) { const l = Math.hypot(N[i * 3], N[i * 3 + 1], N[i * 3 + 2]) || 1; for (let k = 0; k < 3; k++) N[i * 3 + k] /= l; if (N[i * 3 + 1] > 0) for (let k = 0; k < 3; k++) N[i * 3 + k] *= -1; }
  // vecino original más cercano (pesos de movimiento, oclusión, alfa)
  const vecino = new Int32Array(NV);
  for (let i = 0; i < NV; i++) { let bd = 1e9, b = 0; for (let j = 0; j < nv0; j++) { const d = (P0[j * 3] - P[i * 3]) ** 2 + (P0[j * 3 + 1] - P[i * 3 + 1]) ** 2 + (P0[j * 3 + 2] - P[i * 3 + 2]) ** 2; if (d < bd) { bd = d; b = j; } } vecino[i] = b; }
  const atr = {};
  for (const k of Object.keys(A0)) { const src = A0[k], nc = src.length / nv0, out = new src.constructor(NV * nc);
    for (let i = 0; i < NV; i++) for (let c = 0; c < nc; c++) out[i * nc + c] = src[vecino[i] * nc + c]; atr[k] = out; }
  // estrías: abanico desde el vértice y transversas en el tramo distal de la parte central; a lo largo en las bandas
  const ang = (x, z) => Math.atan2(x - PL.A[0], z - PL.A[1]), aB = ang(PL.B[0], PL.B[1]), aC = ang(PL.C[0], PL.C[1]), K = 2 * Math.PI * M.estria_long / Math.abs(aC - aB);
  const fino = c => Math.pow(0.5 + 0.5 * Math.cos(c), 6);
  const COL = atr.COLOR_0, TAN = atr.TANGENT;
  for (let i = 0; i < NV; i++) { const x = P[i * 3], z = P[i * 3 + 2], inf = PL.info[i];
    let s;
    if (inf.parte === 'central') { const lon = fino(ang(x, z) * K), tr = fino(2 * Math.PI * z / M.estria_trans_paso) * ss(M.distal - 0.05, M.distal + 0.1, inf.v); s = Math.max(lon * (1 - 0.6 * ss(0.65, 0.85, inf.v)), tr); }
    else s = fino(2 * Math.PI * inf.u * 3) * 0.8;
    if (COL) { COL[i * 4] = Math.round(M.oclusion * (1 - M.estria_fuerza * s)); COL[i * 4 + 1] = 255; COL[i * 4 + 2] = 0; }
    // tangente = dirección de la fibra: radial desde el vértice en la parte central; el eje de cada banda en las demás
    if (TAN) { const [dx, dz] = inf.eje || [x - PL.A[0], z - PL.A[1]]; const l = Math.hypot(dx, dz) || 1; TAN[i * 4] = dx / l; TAN[i * 4 + 1] = 0; TAN[i * 4 + 2] = dz / l; TAN[i * 4 + 3] = 1; } }
  if (atr.NORMAL) atr.NORMAL = N;
  const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (let i = 0; i < NV; i++) for (let k = 0; k < 3; k++) { lo[k] = Math.min(lo[k], P[i * 3 + k]); hi[k] = Math.max(hi[k], P[i * 3 + k]); }
  const nuevos = { POSITION: ponAcc(P, js.accessors[orig.attributes.POSITION], { min: lo, max: hi }) };
  for (const k of Object.keys(atr)) nuevos[k] = ponAcc(atr[k], js.accessors[orig.attributes[k]]);
  pr.attributes = nuevos; pr.indices = ponAcc(I, { componentType: 5125, type: 'SCALAR' });
  ex.modelado = 'aponeurosis_plantar.js 2026-11-23'; nodo.extras = ex;
  console.log(`${nodo.name} (${ex.lado}): ${nv0} vértices de Z-Anatomy → ${NV} vértices y ${I.length / 3} triángulos propios; y ${lo[1].toFixed(3)}…${hi[1].toFixed(3)}, z ${lo[2].toFixed(3)}…${hi[2].toFixed(3)}`); n++;
}
if (!n) { console.log('no hay aponeurosis plantar en', F); process.exit(1); }
fs.mkdirSync(DIR, { recursive: true }); fs.writeFileSync(COPIA, JSON.stringify(copia));
bin = Buffer.concat([bin, ...extra]); const padB = (4 - bin.length % 4) % 4; if (padB) bin = Buffer.concat([bin, Buffer.alloc(padB)]);
js.buffers[0].byteLength = bin.length;
let J = Buffer.from(JSON.stringify(js), 'utf8'); J = Buffer.concat([J, Buffer.alloc((4 - J.length % 4) % 4, 0x20)]);
const cab = Buffer.alloc(12), cj = Buffer.alloc(8), cb = Buffer.alloc(8);
cj.writeUInt32LE(J.length, 0); cj.writeUInt32LE(0x4E4F534A, 4); cb.writeUInt32LE(bin.length, 0); cb.writeUInt32LE(0x004E4942, 4);
cab.writeUInt32LE(0x46546C67, 0); cab.writeUInt32LE(2, 4); cab.writeUInt32LE(12 + 8 + J.length + 8 + bin.length, 8);
fs.writeFileSync(F, Buffer.concat([cab, cj, J, cb, bin]));
console.log(DESHACER ? 'malla original repuesta' : 'aponeurosis plantar modelada; accesores originales en ' + COPIA);
