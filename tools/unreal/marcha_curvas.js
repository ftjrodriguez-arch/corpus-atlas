// Corpus Atlas (edición Unreal) — curvas de la marcha para las gráficas del panel: ángulos sagitales de cadera, rodilla y
// tobillo del lado derecho y oblicuidad de la pelvis, cada 2 % del ciclo, sacados de los fotogramas horneados por
// movimiento.js (los mismos ángulos que applyPose() de la web: Fukuchi 2018, Schreiber 2019, Lencioni 2019, y los patrones
// patológicos de GAIT_P). Datos, no código: el C++ solo dibuja `marcha.patrones[i].curvas`.
//
//   node tools/unreal/marcha_curvas.js      → añade las curvas a unreal/CorpusAtlas/Importar/datos/movimiento.json
//   (movimiento.js lo llama también al hornear)
//
// Convenciones (grados): cadera flexión +, extensión −; rodilla flexión +; tobillo dorsiflexión +, flexión plantar −;
// pelvis: oblicuidad en el plano frontal, + cuando sube el lado derecho. Comprobado con el ciclo normal: cadera +31° en el
// contacto y −9° al final del apoyo; rodilla 62° en el balanceo; tobillo de +13° a −12°.
'use strict';
const fs = require('fs'), path = require('path');

// articulación del rig → [clave de la curva, signo que convierte eje·ángulo (eje ±x del rig) a la convención clínica]
const SAGITAL = { hip_R: ['cadera', -1], knee_R: ['rodilla', 1], ankle_tc_R: ['tobillo', -1] };

// plano frontal (componente del giro alrededor de z, hacia delante): el Trendelenburg de la web es aducción de la cadera de
// apoyo e inclinación del tronco, no un giro de la raíz. Cadera derecha: + = aducción (el pie va hacia +x, la línea media);
// tronco: + = inclinación hacia la derecha (la cabeza va hacia −x).
const FRONTAL = { hip_R: ['cadera_frontal', 1], trunk: ['tronco', 1] };

function curvasDe(pt, articulaciones) {
  const idx = {}; articulaciones.forEach((a, i) => { idx[a.id] = i; });
  const c = { cadera: [], rodilla: [], tobillo: [], pelvis: [], cadera_frontal: [], tronco: [] };
  for (let f = 0; f < pt.frames.length; f++) {
    const fr = pt.frames[f];
    for (const [tabla, comp] of [[SAGITAL, 1], [FRONTAL, 3]])
      for (const [art, [clave, signo]] of Object.entries(tabla)) {
        let v = 0;
        for (let i = 0; i < fr.length; i += 8) if (fr[i] === idx[art]) { v = fr[i + comp] * fr[i + 4] * 180 / Math.PI * signo; break; }
        c[clave].push(Math.round(v * 10) / 10);
      }
    // raíz [qx, qy, qz, qw, px, py, pz]: giro alrededor de z (adelante) en grados; + sube el lado izquierdo (+x), así que se cambia el signo
    const r = pt.raiz && pt.raiz[f];
    const obl = r ? -2 * Math.atan2(r[2], r[3]) * 180 / Math.PI : 0;
    c.pelvis.push(Math.round(obl * 10) / 10);
  }
  return c;
}

function añadir(salida) {
  if (!salida.marcha || !salida.marcha.patrones) return 0;
  for (const pt of salida.marcha.patrones) pt.curvas = curvasDe(pt, salida.articulaciones);
  return salida.marcha.patrones.length;
}

module.exports = { añadir, curvasDe };

if (require.main === module) {
  const f = path.resolve(__dirname, '..', '..', 'unreal', 'CorpusAtlas', 'Importar', 'datos', 'movimiento.json');
  const M = JSON.parse(fs.readFileSync(f, 'utf8'));
  const n = añadir(M);
  fs.writeFileSync(f, JSON.stringify(M));
  for (const pt of M.marcha.patrones) {
    const r = k => `${Math.min(...pt.curvas[k]).toFixed(0)}…${Math.max(...pt.curvas[k]).toFixed(0)}`;
    console.log(`${pt.id.padEnd(12)} cadera ${r('cadera')}  rodilla ${r('rodilla')}  tobillo ${r('tobillo')}  pelvis ${r('pelvis')}  aducción ${r('cadera_frontal')}  tronco ${r('tronco')}`);
  }
  console.log(`curvas de ${n} patrones en ${f}`);
}
