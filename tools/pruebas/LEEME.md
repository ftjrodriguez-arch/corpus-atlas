# Pruebas de Corpus Atlas

Antes de publicar una versión, ejecuta:

    npx playwright install chromium   # solo la primera vez
    python -m http.server 8765        # en la carpeta de la app
    node pruebas.js http://localhost:8765/index.html

Comprueba: carga de modelos, las 51 piezas nuevas, búsqueda (la estructura sale primero),
ficha con secciones, barra «⋯», contracción en el sitio y vuelta a la forma, «Aislar» orienta la cámara,
cabecera sin desbordar, traducción al inglés, cuerpo de mujer (piezas ocultas y visibles),
teléfono (hoja inferior, sin desplazamiento horizontal, zonas táctiles ≥ 24 px) y ausencia de errores.
Sale con código 1 si algo falla.

## Pruebas del movimiento (aparte de la batería)

Tardan varios minutos y no las ejecuta `pruebas.js`. Úsalas si cambias algo del movimiento (`deform`, pesos, grafo elástico,
contacto con los huesos, carga de mallas o posturas de `CTESTS`). Con el servidor en marcha, desde esta carpeta:

    node regresion.js http://localhost:8765/index.html
    node hrorden.js http://localhost:8765/index.html
    node preparacion.js http://localhost:8765/index.html
    node picos.js http://localhost:8765/index.html

- `regresion.js`: la forma depende solo de la postura. Compara vértice a vértice varias pruebas clínicas (en orden directo e
  inverso) y posturas del lado izquierdo con páginas recién abiertas, y comprueba la vuelta exacta al reposo.
  Segundo argumento opcional: ids de `CTESTS` separados por comas.
- `hrorden.js`: si la alta resolución llega con una postura ya puesta, el resultado es el mismo que si se carga antes.
- `preparacion.js`: la preparación por partes no cambia el resultado. Compara los bytes de posiciones y normales, sin redondear, con
  páginas donde se ha esperado: campos de distancia y grafos con las piezas movidas a medias; estado de la sentadilla y la marcha al preparar su
  ciclo; posturas, sentadilla y marcha pedidas antes de tiempo (hombre y mujer); y salir, cambiar de actividad, de lado o de cuerpo
  o cargar la alta resolución a mitad. Tarda unos 6 minutos. Se puede acotar: `node preparacion.js URL m campos,posturas,casos`.
- `picos.js`: busca picos aislados y valores NaN o Infinity al 80, 90 y 100 % de cada movimiento con lado: hombre y mujer, malla
  normal y alta resolución, derecha e izquierda. Se puede acotar: `node picos.js URL m normal R 1 codo,rodilla`.
  `PICO_MM` (6) y `PICO_VEC` (4) son los límites, y `PICO_TOP=n` enseña los puntos más apartados. Quedan picos pequeños
  conocidos (menos de 1 cm), sobre todo en el retináculo rotuliano medial (malla de 31 vértices), así que sale con código 1:
  compara la lista de posturas con la de la versión anterior.

## Posturas en la GPU (rendimiento del movimiento)

Mientras un movimiento avanza, la app no deforma en la CPU: interpola en el sombreador entre posturas clave (`src/25-posturas-gpu.js`,
`?cpu` lo desactiva). Dos pruebas lo vigilan. Úsalas si cambias `deform`, las claves, los materiales o `lib/three.min.js`:

    node posturas.js http://localhost:8765/index.html m "marcha,sentadilla,rango:hombro|Flexión:R,rango:rodilla|Flexión:L"
    node rendimiento.js http://localhost:8765/index.html 6 m marcha,sentadilla,rango 3

- `posturas.js`: lo que se dibuja, comparado con el cálculo directo. Espera a que terminen las claves y, en posturas intermedias que no
  son claves, repite en la CPU la operación del sombreador con los mismos datos de 16 bits y la misma matriz de cada pieza, y la compara
  vértice a vértice con `deform` en modo completo. Límites: partes blandas p99 ≤ 1 mm y máximo ≤ 3 mm; huesos y áreas de inserción
  ≤ 0,1 mm; normales: máximo ≤ 30° (`NORMAL_MAX`); valores no finitos. Si una postura se pasa, recorre ese tramo con `deform` en pasos pequeños: si el propio cálculo
  directo salta ahí (cada postura se aparta de la media de sus vecinas), lo lista como «excepción» con sus cifras y no cuenta como fallo.
  Movimientos: `marcha`, `sentadilla`, `rango:<id de ROM>|<movimiento>:<lado>` (por ejemplo, `rango:tobillo|Inversión:R`) y
  `prueba:<id de CTESTS>` (pruebas clínicas y ejercicios: `prueba:bridge`, `prueba:lachman`…).
  Segundo argumento: `m` o `f`. Cuarto: número de posturas intermedias (23). `VER=1` imprime el error de cada postura.
- `rendimiento.js`: los objetivos de un móvil lento simulado (CPU frenada 6×, 390×844 a 2×, tarjeta gráfica real). Abre la app de cero
  en cada medida y da la mediana y el peor valor de: primera imagen (≤ 3 s), forma definitiva (≤ 10 s después), tarea más larga
  (≤ 200 ms), fotogramas y posturas distintas por segundo (≥ 30; un fotograma que repite la postura no cuenta), respuesta a toques reales
  (p95 ≤ 100 ms), memoria de JavaScript y de vídeo, y llamadas de dibujo. Argumentos: freno de CPU, cuerpo, movimientos, repeticiones y
  opciones de la URL (`cpu` mide el método anterior). `CORPUS_SOFT=1` dibuja por software, solo para comprobar que funciona.
  Sale con 1 si no se cumple algún objetivo: hoy no se cumplen todos (ver el informe de la v173 y `CLAUDE.md`).

Salen con código 0 si todo está bien, 1 si encuentran algo y 2 si no pueden terminar. Imprimen el principio del SHA-256 del
`index.html` que han cargado. Variables de entorno: `CORPUS_GPU=1` usa la tarjeta gráfica (mucho más rápido en Windows; sin ella
dibujan por software) y `CORPUS_BASE=ruta` sirve otro `index.html` con los mismos datos, para comparar dos versiones.

- Saltos del cálculo directo (`posturas.js`): solo cuentan como excepción las piezas en las que la desviación de cada postura respecto a
  la media de sus vecinas no baja ni a la mitad al pasar de un paso h a h/4 (en un movimiento suave baja con h²). Esas piezas se miden
  aparte; las demás siguen contando. `KP_MB` cambia el tope de memoria de las claves.
- Dónde se ponen las claves (`src/25-posturas-gpu.js`), por si `posturas.js` falla en un movimiento nuevo:
  · Marcha: los ángulos de `GAIT_K` pasan de un nudo a otro cada 2 % con una curva en S (`gInterp`), quietos en cada nudo. Las claves
    se ponen en u (`kpGU`/`kpGUi`), donde esa curva es una recta, y hay una en cada nudo (`cx.kn`). Antes, interpolando en la fase,
    quedaban 3,5 mm en el flexor largo de los dedos y 64 posturas no lo arreglaban.
  · Antes de calcular, `kpScanStep` recorre el parámetro pidiendo solo los giros (`cx.at`, sin deform): en cada salto de un giro pone
    una clave a cada lado (acotado por bisección; la cadera de la sentadilla salta 2,9° en f ≈ 0,031) y en los codos mayores, una
    (`KP.trk.jumps`, `KP.trk.kinks`). Los saltos de la deformación que no vienen de los giros los sigue señalando `__kpSalto`.
  · Las muestras de cada pieza (`e.si`) se eligen al acabar las primeras posturas con todas ellas (`kpHotAll`): las de más
    desplazamiento y las de más curvatura.
  · Al partir un tramo se espera que el error baje a la mitad (`KP.split=2`), no a la cuarta parte: así no se escapan los codos de la
    deformación (gemelo de la mujer en la sentadilla, f ≈ 0,53).
  · Coste: la marcha pasa de 48 a unas 90–98 posturas y de ~82 a ~93 MB de claves en la tarjeta; la sentadilla, de ~40 a ~60. La forma
    definitiva tarda más (ver `rendimiento.js`). En teléfonos con poca memoria (`kpBudget`: 64 o 40 MB) la marcha se queda en el tope de
    memoria antes de tener una clave en cada nudo (precisión con ese tope sin medir).
  · Tope: 96 posturas (`KP.maxPoses`); en la marcha, 48 más una por nudo. La memoria de las claves sigue limitada por `kpBudget`.
- Hombro (flexión y abducción): aún fuera de límite (p99 1,1–1,6 mm, máx. hasta 3,8 mm). Su cálculo directo tiene saltos de giros
  (6 en la flexión derecha), 14 codos (ritmo escapulohumeral por tramos) y saltos de la deformación; en la cápsula la segunda
  diferencia no baja con el paso (2,2/0,38/0,76/0,69 mm con h…h/8), igual en 466e8f1. Ver el informe de la v173.
- `contexto.js`: pérdida y recuperación del contexto WebGL con las claves a la vista (marcha y sentadilla).
- `preparacion.js … claves`: anima hasta dibujar con las claves y comprueba que, al parar, la postura de la CPU es la misma que sin ellas.

## Preparación guardada

`data/prep_m.bin` y `prep_f.bin` guardan lo que la preparación del movimiento solo calcula a partir de las mallas (campos de distancia,
pesos caros, grafos y reparto). Si cambian las mallas, `rig.json`, `skinvox.json`, el código de la deformación (partes 20, 21 y 23)
o el nombre o el lado de una pieza en el catálogo (`ppKey` lleva id, sistema, `c.en` y `c.side`: los pesos dependen de ellos), la app
deja de usarlos (huella) y calcula como antes: regenéralos y compruébalos. Si el archivo tarda en llegar, la app lo espera como mucho
4 s por sesión en total (`ppWaitGen`); después calcula sin él.

    node ../prep/generar.js http://localhost:8765/index.html m,f
    node ../prep/comprobar.js http://localhost:8765/index.html m,f     (byte a byte con el cálculo directo)
