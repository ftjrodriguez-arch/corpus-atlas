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

Salen con código 0 si todo está bien, 1 si encuentran algo y 2 si no pueden terminar. Imprimen el principio del SHA-256 del
`index.html` que han cargado. Variables de entorno: `CORPUS_GPU=1` usa la tarjeta gráfica (mucho más rápido en Windows; sin ella
dibujan por software) y `CORPUS_BASE=ruta` sirve otro `index.html` con los mismos datos, para comparar dos versiones.
