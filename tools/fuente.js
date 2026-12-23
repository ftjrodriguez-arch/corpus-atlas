/* Código fuente de index.html dividido en partes (src/).

   La web sigue publicando UN SOLO index.html. Así, una actualización no puede mezclar una página nueva con
   código antiguo de la caché, y la app funciona sin conexión igual que antes. src/ solo sirve para leer y
   editar el código por partes: las partes unidas, en orden y sin añadir nada, son index.html.

   node tools/fuente.js montar      src/ → index.html     (después de editar una parte)
   node tools/fuente.js dividir     index.html → src/     (después de editar o unir ramas en index.html)
   node tools/fuente.js comprobar   avisa, y devuelve 1, si no coinciden (no escribe nada)

   Las dos primeras no escriben si el destino también ha cambiado desde la última vez (src/huella.json):
   así no se pierden cambios. Con --forzar se sobrescribe el destino: revisar antes la diferencia.
   Cada parte empieza en la primera línea que comienza por su marca. Las marcas deben ser únicas y estar en
   orden; si falta una o está repetida, no se escribe nada. Los saltos de línea se comparan como LF. */
'use strict';
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const R = process.env.CORPUS || path.join(__dirname, '..');
const HTML = path.join(R, 'index.html'), SRC = path.join(R, 'src'), HUELLA = path.join(SRC, 'huella.json');

/* [archivo, comienzo de su primera línea]; la primera parte empieza al principio del archivo */
const PARTES = [
  ['01-cabecera.html', null],
  ['02-estilos.html', '/* Layout: visor anatómico'],
  ['03-estilos-modulos.html', '/* ◆ estilos de los módulos de articulaciones */'],
  ['03b-estilos-diseno-sala.html', '<script>/* ◆ diseño «Sala»'],
  ['03c-estilos-diseno-lamina.html', '<style id="disLamina">'],
  ['04-pagina.html', '<header'],
  ['10-escena.js', "(function(){\n'use strict';\nif(!window.THREE"],
  ['11-datos-y-carga.js', '/* ───────── Datos ───────── */'],
  ['12-alta-resolucion.js', '/* ───────── Alta resolución por región'],
  ['13-materiales.js', '/* ───────── Materiales realistas'],
  ['14-visibilidad-y-diseccion.js', '/* ───────── Visibilidad ───────── */'],
  ['15-camara-y-seleccion.js', '/* ───────── Cámara orbital ───────── */'],
  ['16-busqueda.js', '/* ───────── Búsqueda ───────── */'],
  ['17-planos-y-cortes.js', '/* ───────── Planos, ejes, etiquetas ───────── */'],
  ['20-deformacion.js', '/* ───────── Rig y deformación de mallas reales ───────── */'],
  ['20b-columna.js', '/* ───────── Columna por vértebras y caja torácica (sp) ─────────'],
  ['21-rango-articular.js', '/* ───────── Rango articular ───────── */'],
  ['22-pruebas-clinicas.js', '/* ───────── Pruebas clínicas animadas ───────── */'],
  ['23-reglas-del-movimiento.js', '/* ───────── Reglas cinemáticas y ajustes del modelo'],
  ['24-marcha.js', '/* ───────── Ciclo de la marcha ───────── */'],
  ['25-posturas-gpu.js', '/* ───────── Posturas en la GPU (kp)'],
  ['26-preparacion-guardada.js', '/* ───────── Preparación guardada (pp)'],
  ['30-practica-y-examen.js', '/* ───────── Registro de mediciones ───────── */'],
  ['31-idiomas-e-interfaz.js', '/* ───────── Idiomas'],
  ['32-casos-y-herramientas.js', '/* ───────── Casos clínicos ───────── */'],
  ['33-lecciones.js', '/* ───────── Mi progreso'],
  ['34-importar-asistente-glosario.js', '/* ───────── Importar .glb ───────── */'],
  ['40-recorridos-motor-y-corazon.js', '/* ───────── Fisiología en acción'],
  ['41-recorridos-organos.js', '/* ───── Más órganos: respiración'],
  ['42-recorridos-regiones.js', '/* ───── El cerebro y sus áreas ───── */'],
  ['43-recorridos-sistemas.js', '/* ───── Pared abdominal, circulación cerebral'],
  ['44-recorridos-neuro-y-marcha.js', '/* ───── Sinapsis e impulso nervioso'],
  ['45-recorridos-respiracion-y-mano.js', '/* ───── Mecánica respiratoria'],
  ['46-recorridos-clinicos.js', '/* ───── Motoneuronas · Cicatrización'],
  ['47-recorridos-atlas.js', '/* ───── Atlas por partes: el encéfalo'],
  ['48-recorridos-fundamentos-y-vasos.js', '/* ───── Fundamentos: planos y ejes'],
  ['49-microscopio-y-rutas.js', '/* ───── Por dentro: tejidos al microscopio'],
  ['50-bucle-y-dibujo.js', '/* ───────── Accidentes óseos ───────── */'],
  ['51-interfaz-barras-y-descarga.js', '/* ───────── Interfaz limpia'],
  ['52-movil.js', '/* ───── Móvil simplificado: menú'],
  ['53-microscopio-mas-tejidos.js', '/* ───── Más tejidos al microscopio'],
  ['54-sombras-y-oclusion.js', '/* ───── Sombras suaves de la luz principal'],
  ['55-microscopio-neurona-y-ruta.js', '/* ───── Al microscopio: neurona y sinapsis'],
  ['60-miotomas-y-sentadilla.js', '/* ───────── Miotomas'],
  ['61-inicio.js', '/* ───────── Inicio ───────── */'],
  ['62-valoracion.js', '/* ───── Goniómetro manipulable'],
  ['63-progreso-ecoe-protocolos.js', '/* ───── Guardar y cargar el progreso en un archivo'],
  ['70-modulos-de-articulaciones.js', '/* ◆ módulos de articulaciones */'],
  ['70b-medula-por-niveles.js', '/* ◆ médula espinal por niveles'],
  ['70c-willis-y-territorios.js', '/* ◆ polígono de Willis y territorios'],
  ['70d-pares-craneales.js', '/* ◆ pares craneales'],
  ['70e-vias-nerviosas.js', '/* ◆ vías nerviosas por niveles'],
  ['70f-partes-del-encefalo.js', '/* ◆ partes del encéfalo'],
  ['70g-vision.js', '/* ◆ visión: del ojo a la corteza'],
  ['70h-calloso.js', '/* ◆ cuerpo calloso y comisuras'],
  ['70i-neurona-glia.js', '/* ◆ neurona y glía'],
  ['70j-sinapsis.js', '/* ◆ sinapsis (B11.4)'],
  ['70k-contraccion.js', '/* ◆ contracción muscular (B12.4)'],
  ['70l-nefrona.js', '/* ◆ nefrona y filtración (B12.2)'],
  ['70m-corazon.js', '/* ◆ corazón: cámaras y válvulas'],
  ['70n-audicion.js', '/* ◆ audición y equilibrio (B12.6)'],
  ['70o-digestion.js', '/* ◆ digestión (B12.3)'],
  ['70p-osteona.js', '/* ◆ osteona (B10.1)'],
  ['70q-broncoscopia.js', '/* ◆ broncoscopia (B10.2)'],
  ['70r-galeria-explorar.js', '/* ◆ galería Explorar (B10.4)'],
  ['70s-trailers.js', '/* ◆ pantalla «Tráileres»'],
  ['70t-arreglos-telefono.js', '/* ◆ arreglos del repaso de módulos'],
  ['70u-constantes.js', '/* ◆ constantes y valores normales'],
  ['70v-diseno-sala.js', '/* ◆ diseño «Sala» (propuesta A'],
  ['70w-disecar.js', '/* ◆ pantalla «Disecar»'],
  ['71-tras-los-modulos.js', '/* ◆ fin de los módulos de articulaciones */'],
  ['80-app-instalable.html', '</script>\n\n<style>'],
];

const lf = t => t.replace(/\r\n/g, '\n');
const hash = t => crypto.createHash('sha256').update(t).digest('hex').slice(0, 16);
const lee = f => lf(fs.readFileSync(f, 'utf8'));
const fin = t => { console.error('✘ ' + t); process.exit(1); };

/* texto → [[archivo, contenido]…]; se detiene si una marca falta, se repite o está fuera de orden */
function cortar(t) {
  const ini = [0];
  for (const [f, m] of PARTES.slice(1)) {
    const sitios = [];
    for (let k = t.startsWith(m) ? 0 : t.indexOf('\n' + m) + 1 || -1; k >= 0; k = t.indexOf('\n' + m, k) + 1 || -1) sitios.push(k);
    if (sitios.length !== 1) fin(`${f}: la marca «${m.replace(/\n/g, '⏎')}» aparece ${sitios.length} veces`);
    if (sitios[0] <= ini[ini.length - 1]) fin(`${f}: la marca «${m.replace(/\n/g, '⏎')}» está fuera de orden`);
    ini.push(sitios[0]);
  }
  return PARTES.map(([f], i) => [f, t.slice(ini[i], ini[i + 1])]);
}
function unir() {
  if (!fs.existsSync(SRC)) fin('no existe src/: ejecuta antes «node tools/fuente.js dividir»');
  const hay = fs.readdirSync(SRC).filter(f => /\.(js|html)$/.test(f)), falta = PARTES.filter(([f]) => !hay.includes(f)).map(p => p[0]);
  const sobra = hay.filter(f => !PARTES.some(p => p[0] === f));
  if (falta.length) fin('faltan partes en src/: ' + falta.join(', '));
  if (sobra.length) fin('hay partes en src/ que no están en la lista PARTES: ' + sobra.join(', '));
  const P = PARTES.map(([f]) => [f, lee(path.join(SRC, f))]);
  P.forEach(([f, t], i) => { if (!t.endsWith('\n') && i < P.length - 1) fin(f + ' debe terminar con un salto de línea'); });
  const t = P.map(p => p[1]).join('');
  /* al volver a dividir deben salir las mismas partes: así no se mueve código de una a otra sin querer */
  cortar(t).forEach(([f, x], i) => { if (x !== P[i][1]) fin(`${f}: no empieza donde indica su marca`); });
  return t;
}
const huella = () => { try { return JSON.parse(fs.readFileSync(HUELLA, 'utf8')).sha; } catch (e) { return null; } };
const anota = t => fs.writeFileSync(HUELLA, JSON.stringify({ nota: 'Lo escribe tools/fuente.js. No editar a mano.', sha: hash(t) }) + '\n');

const orden = process.argv[2], forzar = process.argv.includes('--forzar');
if (orden === 'dividir') {
  const t = lee(HTML), P = cortar(t);
  if (P.map(p => p[1]).join('') !== t) fin('las partes unidas no dan index.html');
  if (fs.existsSync(SRC) && !forzar) {
    /* aquí no se exigen las marcas: si han cambiado, las partes antiguas aún siguen las anteriores */
    const s = fs.readdirSync(SRC).filter(f => /\.(js|html)$/.test(f)).sort().map(f => lee(path.join(SRC, f))).join('');
    if (s !== t && hash(s) !== huella()) fin('src/ también ha cambiado: compara los dos y usa --forzar solo si quieres perder los cambios de src/');
  }
  fs.mkdirSync(SRC, { recursive: true });
  /* partes que ya no están en la lista: su contenido ha pasado a otras, así que se retiran */
  for (const f of fs.readdirSync(SRC)) if (/\.(js|html)$/.test(f) && !PARTES.some(p => p[0] === f)) { fs.unlinkSync(path.join(SRC, f)); console.log('retirada de src/:', f); }
  for (const [f, x] of P) fs.writeFileSync(path.join(SRC, f), x);
  anota(t);
  console.log(`✔ ${P.length} partes en src/ (la mayor, ${Math.round(Math.max(...P.map(p => Buffer.byteLength(p[1]))) / 1024)} KB)`);
} else if (orden === 'montar') {
  const t = unir(), h = fs.existsSync(HTML) ? lee(HTML) : '';
  if (h !== t && h && hash(h) !== huella() && !forzar) fin('index.html también ha cambiado: compara los dos y usa --forzar solo si quieres perder los cambios de index.html');
  if (h !== t) fs.writeFileSync(HTML, t);
  anota(t);
  console.log(h === t ? '✔ index.html ya estaba al día' : '✔ index.html montado');
} else if (orden === 'comprobar') {
  const s = unir(), t = lee(HTML);
  if (s !== t) {
    const a = s.split('\n'), b = t.split('\n'), k = a.findIndex((x, i) => x !== b[i]), i = k < 0 ? a.length : k;
    fin(`src/ e index.html no coinciden (primera diferencia, en la línea ${i + 1} de index.html)`);
  }
  if (huella() !== hash(t)) fin('src/huella.json no está al día: ejecuta «node tools/fuente.js montar»');
  console.log('✔ src/ e index.html coinciden');
} else {
  console.log('Uso: node tools/fuente.js montar | dividir | comprobar  [--forzar]');
  process.exit(orden ? 1 : 0);
}
