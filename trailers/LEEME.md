# Tráileres: cómo se hace uno
- `motor.js`: motor común (luz, tejidos, cámara, textos, sonido propio, grabación). La cabecera del archivo explica el formato. **No se toca desde un tráiler**: si falta algo, se pide.
- `movimiento.js` + `modelos/<id>.bin`: movimiento articular real sacado de la app con `tools/trailers/exportar_movimiento.js` (hombro y rodilla); la cabecera explica el formato.
- `mano_partes.js`: piezas de la mano hechas en el navegador sobre las mallas del atlas (bifurcación del flexor superficial, poleas, retináculo, tenares hasta la falange). Otros cortes y empalmes van en el propio tráiler: fémur cortado en `rodilla.js` (`corta`), venas tapadas, troncos unidos al cayado y barrera alveolocapilar (esquema, no a escala) en `pulmones.js`, capilares peritubulares en `rinones.js`.
- Mallas rehechas con Python (`tools/trailers/<id>.py`, piezas del propio atlas): `corazon_red.py` → `corazon_red.glb` (red de Purkinje, cuerdas, válvulas y troncos) y `encefalo_red.py` → `encefalo_red.glb` (círculo arterial cerrado, ramas corticales y capas del corte). Se empaquetan con `empaqueta.js`. `modelos/cerebro.glb` ya no lo usa ningún tráiler.
- `<id>.js`: un tráiler. `corazon.js` es el modelo a seguir. `guiones/<id>.json`: guion con fuentes. `modelos/`: solo los GLB que se usen.
- Fotos: `NODE_PATH=X:\tmp\corpus-v173\biomec\node_modules BASE=http://localhost:PUERTO SAL=carpeta node tools/trailer.js fotos <id> 1280 720` (y `720 1280` para vertical). Vídeo: `… video <id> 1920 1080 60 es`.

## Calidad exigida
1. Arranca con un detalle en movimiento, no con un rótulo. Cada plano enseña algo que se mueve o se abre, no solo un giro.
2. La cámara no para, sin tirones ni atravesar piezas. El sujeto ocupa 60 % o más del alto y no queda tapado por otra pieza ni por el texto.
3. Texto ≤ 8 palabras por plano, 1 o 2 rótulos, siempre sobre la pieza correcta y legibles. Texto a la izquierda en horizontal (`dx` negativo corre el sujeto a la derecha); abajo en vertical. Si un rótulo cae sobre una pieza clara, `placa:1` en el rótulo le pone una sombra detrás; `placa:1` en el plano hace lo mismo con el título de la parte.
4. Aspecto de disección con luz de estudio: rojo granate, marfil, humedad; nada de plástico, zonas quemadas ni brillos blancos grandes.
5. Al atravesar paredes, `TR.op(piezas,.15–.3)` deja una silueta de cristal. `TR.op(piezas,0)` las quita. Dos piezas con el mismo material comparten opacidad y brillo: `TR.propio` para separarlas.
6. Todo depende solo de `t`: nada de `Math.random`, relojes ni estado acumulado (se graba en 4 procesos a la vez).
7. Dato sin fuente, fuera. Español e inglés.
