# CEREBRO — Corpus · Atlas anatómico 3D libre

Archivo de memoria del proyecto. Se lee completo antes de cada tarea y se actualiza al terminarla.
Si algo de aquí cambia, se escribe una decisión nueva en lugar de borrar la anterior.

## Visión
Atlas del cuerpo humano en 3D, gratuito, abierto y en español (también inglés y portugués), para estudiantes y
profesionales de la salud. Funciona en el navegador y sin conexión, sin cuenta. Objetivo: que el movimiento
(rangos articulares, marcha, ejercicio) se vea con realismo y con base científica.

## Usuarios y casos de uso
- Estudiantes de medicina, fisioterapia y ciencias del deporte: explorar, disecar por capas, estudiar, examinarse.
- Fisioterapeutas y entrenadores: rangos articulares, goniometría, marcha normal y patológica, ejercicio funcional, registro de mediciones por paciente.
- Docentes: modo clase, enlaces que abren una vista exacta, exámenes compartidos.

## Stack decidido
- Una sola página `index.html` (≈2,8 MB) con three.js r147 (`lib/`), GLTFLoader y decodificador Draco. Sin compilación.
- Modelos por sistema en `m2/*.txt` (glTF + Draco en base64); mallas de alta resolución por región en `hr/`.
- PWA: `sw.js` (versión `V` de la app y `MV` de los modelos) y `manifest.webmanifest`.
- Publicación: GitHub Pages desde `main` (`.github/workflows/pages.yml`) → https://ftjrodriguez-arch.github.io/corpus-atlas/
- `dev/index.html` (copia antigua de pruebas) se retiró en la v173; está en el historial de git (823369f). `dev/musq.js` se conserva.
- Datos generados por scripts Python/Node en `tools/` (ver `tools/README.md`), sin Blender.

## Design system
- Tokens en CSS variables (`--bg`, `--panel`, `--panel2`, `--ink`, `--muted`, `--line`, `--accent`, `--ok`, `--warn`, `--bad`, colores de planos `--sag`, `--fro`, `--tra`).
- Componentes: `.card`, `.btn`, `.chips`, `.patchips` (selector en píldoras), `.seg`, `.tbl`, `.gaitBar` (barra de fases), `.gm` + `.ty.exc|con|iso` (músculo y tipo de contracción), `.refs` (fuentes).
- Estilo «Atlas» (predeterminado en equipos capaces): fondo negro, piel fantasma, músculo rojo con fibras, tendones nacarados, hueso marfil.
- Tipos de contracción: excéntrica naranja `#f0a040`, concéntrica `--ok`, isométrica `--accent`.

## Modelo de datos
- `data/catalog.json`: lista `[id, en, es, la, sistema, lado, …]` de 4.715 estructuras.
- `data/rig.json`: puntos articulares y marcas (hombro, codo, muñeca, cadera, rodilla, tobillo, talón, punta del pie, escápula, columna, ATM…).
- `data/info*.json` fichas (es/en/pt), `lessons*.json`, `cases*.json`, `glossary.json`, `extras.json` (relieves, profundidad, regiones), `fem.json` (modelo femenino).
- Almacenamiento local (`store`): preferencias, registro de mediciones por paciente (`log`), perfil de movilidad de la sentadilla (`sqProf`).

## Arquitectura del movimiento
- `buildRig()` crea `JOINTS[nombre]` con pivote y ejes (ISB en hombro; rodilla en los cóndilos; tobillo de Inman y subastragalina).
- `qOf(joint,{x,y,z,w})`: orden clínico flexión → abducción → rotación sobre el eje largo ya colocado.
- `deform(active)`: deforma las mallas reales alrededor de cada pivote; huesos rígidos; músculos que cruzan la articulación se curvan y no atraviesan el hueso (hombro v134).
- `applyPose()` decide quién manda: marcha (`gaitActive`), sentadilla (`sqActive`) o el simulador de rango (`comps(angle)`).
- La pelvis es la raíz del rig. En la sentadilla la anteversión pélvica se aplica girando el grupo `body` entero y desplazándolo para que los pies no se muevan (`sqRoot`).
- Posturas en la GPU (v173, `kp`): mientras el parámetro de un movimiento cambia, `applyPose` no llama a `deform`; coloca la matriz portadora de cada pieza (exacta) y el sombreador interpola entre dos claves por pieza. Las claves salen del mismo `deform`, en modo completo y por trozos. Al parar se vuelve a la postura exacta de la CPU. Detalle en CLAUDE.md («Posturas en la GPU»).
- Módulos de movimiento: Rango articular (ROM, ROM_ADD, ROM_NEW, ROM_LIG), Ciclo de la marcha (GAIT_K/PH/M + patrones), Sentadilla (SQ_*), Pruebas clínicas (CT), Fisiología animada (PHY).

## Assets 3D
| Fuente | Uso | Licencia | Estado |
|---|---|---|---|
| Z-Anatomy (`Startup.blend`) | Modelo masculino completo, 3.849 estructuras | CC BY-SA 4.0 | Integrado (extracción propia, sin Blender) |
| HuBMAP VH_F_United v1.3 | Modelo femenino, 866 estructuras | CC BY 4.0 (redistribuido CC BY-SA) | Integrado; sin esqueleto articulado |
| BodyParts3D | Origen del anterior | CC BY-SA 2.1 JP / CC BY 4.0 | Vía Z-Anatomy |
| Mixamo | No se usa | — | Descartado por ahora: el rig propio ya mueve las mallas reales |

## Criterios de movimiento

### Rangos de referencia por edad y sexo (CDC Normal Joint ROM Study, Soucie et al. 2011; media de grupo, grados)
| Movimiento | M 20–44 | F 20–44 | M 45–69 | F 45–69 |
|---|---|---|---|---|
| Flexión de cadera | 130,4 | 133,8 | 127,2 | 130,8 |
| Extensión de cadera | 17,4 | 18,1 | 13,5 | 16,7 |
| Flexión de rodilla | 137,7 | 141,9 | 132,9 | 137,8 |
| Dorsiflexión (pasiva, sin carga) | 12,7 | 13,8 | 11,9 | 11,6 |
| Flexión plantar | 54,6 | 62,1 | 49,4 | 56,5 |
| Flexión de hombro | 168,8 | 172,0 | 164,0 | 168,1 |
| Flexión de codo | 144,6 | 150,0 | 143,5 | 148,3 |
| Pronación | 76,9 | 82,0 | 77,7 | 80,8 |
| Supinación | 85,0 | 90,6 | 82,4 | 87,2 |
Grupos 2–8 y 9–19 también en el código (`SQ_CDC`). Los máximos del simulador siguen la AAOS (tabla `ROM`).

### Sentadilla con peso corporal (bilateral, talones apoyados, pies a la anchura de hombros)
Modelo: tobillo = 27 % de la flexión de rodilla hasta el tope en carga de la persona; muslo θ = K − A; cadera tal que el
centro de masas (Winter) quede sobre el centro del pie; pelvis T = H − θ; si la cadera llega a su tope, la columna lumbar aporta el resto.
| Criterio | Objetivo | Cómo se mide |
|---|---|---|
| Pies quietos | deslizamiento < 5 mm, despegue < 5 mm en talón y punta | marcas `heel_*`, `toe_*` en coordenadas de mundo |
| Profundidad «paralela» | muslo ≈ horizontal (θ ≈ 90°) | ángulo cadera–rodilla respecto a la horizontal |
| Rodilla (paralela) | 110–125° | solver |
| Dorsiflexión en el fondo | 25–38° (tope personal) | solver |
| Inclinación del tronco | 30–50° respecto a la vertical | solver (T + flexión lumbar) |
| Columna | neutra salvo tope de cadera (aviso) | flexión lumbar L |
| Rodillas | sobre la línea del pie (sin valgo) | distancia lateral rodilla–línea talón→punta |
| Equilibrio | centro de masas sobre el centro del pie ±20 mm | `sqCOM` |
| Malla | sin NaN; músculos del muslo y pierna < 3 % de vértices dentro del hueso | prueba de `dev/musq.js` adaptada |
Pendiente de revisión clínica: el 27 %, el 38° de dorsiflexión en carga y las tolerancias. Algunas fuentes de cinemática de la sentadilla no se pudieron leer completas (PMC bloquea lectores automáticos).

## Convenciones
- Idioma de la interfaz y del código comentado: español; textos visibles con `TL(es,en,pt)`.
- Nombres de estructuras: los del atlas en inglés (`c.en`) como clave; nombres TA en español/latín para mostrar.
- Versiones: cada publicación sube `vNNN` en el commit, en `const V` de `sw.js` y en el README.
- Commits pequeños y descriptivos en español («v140: …»).
- Verificación visual obligatoria antes de publicar cualquier cambio de movimiento (`qa/visual/`).

## Decisiones
- 2026-11-03 · Sentadilla en cadena cerrada dentro de Movimiento, con la pelvis como raíz que gira y se desplaza · Motivo: pies fijos, que es lo que define el ejercicio · Descartado: animación de marcha in situ (los pies se deslizarían).
- 2026-11-03 · Postura resuelta por equilibrio del centro de masas y topes personales, no por fotogramas fijos · Motivo: que cada persona vea su propia sentadilla (tobillo rígido → más inclinación; cadera limitada → flexión lumbar) · Descartado: curvas promedio de un estudio.
- 2026-11-03 · Rangos por edad y sexo del CDC (Soucie 2011) · Motivo: datos abiertos de >600 personas sanas, por grupo de edad y sexo · Descartado: solo AAOS (no distingue edad ni sexo).
- 2026-11-03 · Gancho `window.__qa` solo con `?qa` en la URL · Motivo: medir y capturar sin exponer nada al usuario normal.
- 2026-11-14 · Dibujo agrupado (`BATCH`, v154): las piezas opacas con el mismo material, los mismos atributos y transformación identidad se dibujan juntas en geometrías combinadas que solo existen durante el dibujo; una pieza que cambia vuelve a dibujarse sola hasta que su grupo se queda quieto 300 ms · Motivo: la app hacía 3–4 llamadas de dibujo por pieza (imagen, sombras, oclusión) y con todas las capas pasaba de 5.800 por fotograma; el freno automático acababa bajando la calidad · Descartado: apagar sombras u oclusión con muchas piezas (pierde calidad), unir también las transparentes (cambia el orden de mezcla) y mover coordenadas al espacio del mundo (cambiaría las texturas procedurales, que usan la posición propia de cada pieza). `?nobatch` lo desactiva; con `?qa`, `window.__batch` permite compararlo.
- 2026-11-14 · Sombras en caché (`SHC`, v155): en el dibujo principal el mapa de sombras se rehace solo si cambia su firma (luces con sombra y su cámara, piezas que proyectan sombra: id, geometría y versiones, material, lado, matriz, visibilidad; planos de corte) · Motivo: la luz sigue al punto mirado y no al ángulo, así que al girar se recalculaba igual · Descartado: bajar la resolución o la frecuencia de la sombra (pierde calidad). Otras llamadas a `render` (fotos, miniaturas) siguen recalculándola. `?noshcache` la desactiva; con `?qa`, `window.__shc`.
- 2026-11-14 · Etiquetas en reposo cada 120 ms (v155): cuando no se dibuja, `frame0` recoloca etiquetas y pines a ~8 Hz; cuando se dibuja, en cada fotograma.
- 2026-11-28 · Módulos de articulaciones sobre el simulador existente (v172) · Motivo: una sola biomecánica para el rango articular, los módulos y el tráiler · Descartado: animaciones o vídeos grabados aparte (no se pueden girar, pesan y envejecen).
- 2026-11-28 · Superficie del corte calculada por píxel con esténcil (v172) · Motivo: la tapa por caras traseras enseñaba la pared lejana y mezclaba las piezas que se solapan · Descartado: cortar la geometría con operaciones booleanas en cada fotograma (muy costoso, y muchas mallas son láminas abiertas).
- 2026-11-29 · Músculos con grafo elástico (v173) · Motivo: los pesos por cercanía desgarraban el hombro y dependían del orden de carga; con unas decenas de nodos por músculo, los extremos van fijos a su hueso y el resto busca la forma menos deformada, en contacto con el hueso. Son ajustes geométricos, no una simulación fisiológica · Descartado: más correcciones por pieza, y el grafo en flexores del codo e isquiotibiales (abría huecos u ondulaba los tendones).
- 2026-11-29 · Cartílago de la superficie y del corte con los mismos datos (v173) · Motivo: `vattr.b` marcaba alvéolos y la sindesmosis y casi no marcaba los cóndilos · Descartado: pintar cartílago donde el modelo no permite delimitarlo.
- 2026-12-02 · Posturas clave por pieza interpoladas en la GPU, con matriz portadora exacta (v173) · Motivo: deformar un millón de vértices en la CPU costaba 250–390 ms por postura en un móvil lento simulado (3 posturas por segundo) · Descartado: repetir `deform` en un Web Worker (seguiría a 3 posturas por segundo y duplicaría mallas, pesos y campos), pasar la deformación al sombreador (`deform` no es un skinning lineal: grafo elástico, contacto con el hueso, rótula, antebrazo), interpolar posiciones sin portadora (3 mm de error con 25 claves) y claves precalculadas en archivos (más de 80 MB por movimiento y cuerpo).
- 2026-12-02 · Una instrucción añadida a `lib/three.min.js` para un uniforme por pieza (`kpU`) · Motivo: los materiales se comparten entre cientos de piezas y three.js r147 no tiene otra vía que valga también en las sombras; sin él, todas las piezas tendrían que guardar las mismas claves (65–110 MB) · Descartado: un material por pieza (cientos de programas) y `onBeforeRender` (no se llama en el paso de sombras). Parche repetible en `tools/three_parche.js`; si la biblioteca cargada no lo lleva, se usa el método anterior.
- 2026-11-29 · Código en partes (`src/`), pero un único `index.html` publicado (v173) · Motivo: con varios archivos, el service worker podría mezclar una página nueva con código antiguo, y todo el código comparte un ámbito que depende del orden · Descartado: módulos ES cargados por separado.

## Registro de verificación
(fecha · elemento · iteraciones · defectos corregidos · pendientes)
- 2026-11-14 · v154 rendimiento · 3 · Comparación inicial entre sesiones engañosa (la aparición de capas avanza por fotograma y en software no estaba terminada): se repitió en la misma sesión con y sin agrupado → 0 píxeles distintos de 145.600 con todas las capas · Llamadas de dibujo: 5.804 → 608 (todas las capas), 1.289 → 41 (inicio) · Bloqueo al encender todas las capas: ~700 → ~240 ms, alta resolución de la cabeza: máx. ~370 → ~100 ms · tools/pruebas: todas pasan · Pendiente: medir fps en el equipo del usuario con GPU real.
- 2026-11-14 · v155 sombras en caché y etiquetas · 1 · A/B en la misma sesión: girar la cámara 0 píxeles distintos; sentadilla (cuerpo desplazado) 0 píxeles distintos · tools/pruebas: todas salvo «Inglés: sistema traducido», que depende del tiempo con dibujo por software (v153 tarda lo mismo: 12–24 s aquí; espera 250 ms) · Carga de todas las capas: 139 ms bloqueados.

## Estado actual
- Hecho (v139): atlas completo, disección, fichas, glosario, lecciones, casos, pruebas clínicas, rangos articulares con goniómetro, marcha normal y patológica, fisiología animada, 3 idiomas, PWA.
- Hecho (v140–v145): 26 músculos nuevos modelados en Blender, tema claro, francés y alemán, sentadilla en cadena cerrada con músculos activos en magenta, seis ejercicios nuevos (curl, elevación lateral y frontal, zancada, peso muerto, abducción de cadera), gemelos y dorsal ancho sin atravesar ni despegarse, aviso de versión nueva.
- En curso: interfaz móvil nueva (ver CLAUDE.md).
- Siguiente: usar las mediciones guardadas del paciente para rellenar su perfil de movilidad; más ejercicios en cadena cerrada (zancada, peso muerto, puente); intensidad de activación muscular continua (no solo activo/inactivo).

## Deuda y riesgos
- El dibujo agrupado duplica en la GPU la geometría de las piezas agrupadas (la copia en memoria de JavaScript se libera al subirla). Por eso la alta resolución no se agrupa, hay un tope de vértices agrupados (8 M en ordenador; 1,2 M en teléfono, 3 M con ≥ 6 GB) y en teléfonos con < 3 GB se desactiva. Revisión independiente del 2026-11-14: corregidas la carrera capa ↔ alta resolución (prueba de carrera: 0 piezas mal) y los reintentos.
- `index.html` de 2,8 MB en un solo archivo: difícil de mantener; dividir en módulos cuando se pueda sin romper la app sin conexión.
- El modelo femenino no tiene rig: la sentadilla y la marcha solo funcionan en el masculino.
- Fichas en inglés y portugués con traducción automática pendiente de revisión.
- Las tolerancias de la sentadilla necesitan revisión de un fisioterapeuta.
