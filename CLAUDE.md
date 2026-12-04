# Corpus Atlas — guía para Claude Code

Atlas anatómico 3D libre (three.js r147, una sola página `index.html`). Web pública: https://ftjrodriguez-arch.github.io/corpus-atlas/
(GitHub Pages desde `main`). Versión actual: **v173**.

Lee primero `CEREBRO.md` (visión, arquitectura del movimiento, criterios, decisiones) y `README.md` (historial por versión).

## Idiomas: solo español e inglés (regla del usuario, 2026-11-29)
Esta regla **prevalece** sobre cualquier otra instrucción de este archivo, de `CEREBRO.md` o de las guías que pida más idiomas.
- Todo texto nuevo o cambiado (interfaz, fichas, módulos, lecciones, pruebas, glosario…) se escribe **solo en español e inglés**. No se traduce, revisa ni corrige el portugués, el francés ni el alemán, y no se encargan a agentes.
- Esos tres idiomas **se conservan tal como están**: no se borran ni se ocultan. Se actualizarán cuando haya una versión avanzada y **el usuario lo pida**. Si a un texto le falta uno de ellos, la app lo muestra en inglés.
- Si cambia el **significado** de un texto (sobre todo si es clínico), no se deja una traducción antigua que lo contradiga: se vacía o se quita en los otros tres idiomas para que se vea en inglés. En `content_*.json` e `i18n_*.json`, basta con cambiar la clave en español. Si solo cambia la redacción, se deja igual.
- **No vuelvas a sacar el tema:** no preguntes por los otros idiomas, no los propongas ni los pongas como pendientes en los resúmenes. El usuario decidirá al final si se añaden (repetido el 2026-11-29).
- **Excepción:** un fallo que impida usar la app en cualquier idioma se arregla siempre. La batería sigue comprobando que carga en francés y alemán.

## Fuente de verdad
- Desde el 2026-11-04 se trabaja **directamente en este repositorio**. El artefacto de claude.ai (versión 217) era una copia
  con three.js desde CDN; no hace falta mantenerlo salvo que el usuario lo pida.
- La web usa `lib/` (three.js local), `sw.js` (PWA sin conexión) y un bloque propio al final de `index.html`
  (botón Instalar, descarga completa y aviso «Hay una versión nueva»). Conserva esos bloques.

## Publicar una versión (vNNN)
1. Sube `const V='corpus-vNNN'` en `sw.js` **y** `const APP_V='corpus-vNNN'` en `index.html` (deben coincidir: el aviso de actualización los compara).
   `MV` solo cambia si cambian las mallas (m2/, hr/, draco/).
2. Añade un párrafo «En vNNN …» al README.
3. Pruebas: `python -m http.server 8765` y `node tools/pruebas/pruebas.js http://localhost:8765/index.html` (todas en ✔). Comprueba también `node tools/fuente.js comprobar` y `node tools/artic/validar.js data/artic.json`; si cambia el movimiento, ejecuta las pruebas de `tools/pruebas/LEEME.md`.
4. Verificación visual de cualquier cambio de movimiento: `qa/visual/` (`?qa` activa `window.__qa` con `ev` y `render`).
5. Commit en español («vNNN: …»), push a `main`, comprueba en la web que `sw.js` sirve la versión nueva, y actualiza Graphify.

## Datos y modelos
- `data/catalog.json` (ids, nombres en/es/la, sistema, lado), `data/nuevos.json` (piezas modeladas en Blender, formato v3:
  {id,o,p,i,w,f?}, ids impares izquierda / pares derecha), `data/fem.json` (cuerpo de mujer: cat, info, ovr, fonly).
- El cuerpo de mujer es el esqueleto masculino con la pelvis deformada (tools/pelvis_warp.py) más órganos del Visible Human Female.
  `MALE_NEW` oculta en la mujer las piezas solo masculinas (x29–x34, x37, x38).
- Modelado en Blender: scripts en `C:\claude_vision\cw\` (modelar_*.py, importar_za.py, cw_util.py, escenas Corpus_*.blend,
  export_*.json). Coordenadas: atlas (x,y,z) = Z-Anatomy (x,z,−y).
- Idiomas: es, en, pt, fr y de completos (fichas largas FR/DE desde v166 en `data/info_fr.json` / `info_de.json`, mismas claves que `info_en.json`; flujo de traducción en /home/claude/trad_info con validar.py). Los recorridos también están en FR/DE desde v168 (`pTx` busca el texto español en `content_fr/de` con `TLX`; si falta, inglés). Flujo de traducción de recorridos en /home/claude/trad_tours (lotes, validar.py, meta_es.json).

## Movimiento (resumen; detalle en CEREBRO.md)
- `deform(active)` deforma las mallas reales; `applyPose()` decide marcha, sentadilla (`SQ`, cadena cerrada) o rango articular.
- Ejercicios funcionales: entradas `fx:1` en `CTESTS` (pose, tg, ex/how/pos en es/en/pt). Con `anchor` los pies quedan fijos
  moviendo el grupo `body` entero (CT.root), igual que la sentadilla.
- Músculos que trabajan en ejercicios: estado `sq` (magenta #e23fbf). Agonistas del rango articular: naranja.
- Post-procesos: `kneePush` (gemelos/isquios fuera del hueso en flexión profunda de rodilla) y `latHug`
  (dorsal ancho y redondo mayor pegados al tórax al elevar el brazo).

## Contenido educativo (v149)
- Lecciones en `data/lessons*.json` (es/en/pt, mismos ids y pasos): `{id,t,r,a,obj,steps[{t,x,show,view}],q:[5 preguntas]}`; `a` = asignatura.
  Los nombres de `show` y `en` deben existir en el catálogo del modelo. Fallar una pregunta con `en` la manda al repaso espaciado.
- Kinesiología y biomecánica (`renderBio`, `bioShow`, `bioMove`, `bioExam`): banco en `data/bio.json` `{id,r,q,a,x,tg,d?,nota?,mv?,view?,nuevo?}`.
  `d` = 3 distractores [es,en,pt]; `mv` = `{ct:'<id de CTESTS>'}` o `{pose,anchor}` (mismos signos que CTESTS). Si cambia el tamaño de bio.json,
  actualiza su entrada en `BG_FILES`.
- Variantes anatómicas en `data/variants.json` (incluido en el CORE de `sw.js`).
- Textos de técnica de ejercicios en `EJ_TXT` (errores, progresiones, precauciones) y escenas de ergonomía en `CTESTS` con `r:'ergonomia'`.

## Valoración clínica y sin internet (v152)
- Goniómetro manipulable (`GONI`, `setGoni`, `renderGoniCard`): lo coloca el usuario; nunca colocarlo automáticamente (decisión del usuario).
- ASIA (`ASIA_PTS`, `asiaCompute`, `renderAsia`): puntos calculados sobre los huesos y proyectados a la piel con rayos cortos.
- Lecciones FR/DE en `data/lessons_fr.json` y `lessons_de.json` (validar con lec/validar_trad.py del flujo de Claude).
- Tipografías locales en `fonts/`; `fusion_web.py` debe sustituir el enlace de Google Fonts por `fonts/fonts.css`.
- Sin internet: `ABRIR CORPUS - Windows.bat` → `tools/servidor_local.ps1`; Mac `.command`; Linux `abrir-corpus-linux.sh`. El .zip es el de GitHub (main).

## v153
- ECOE (`ECOE`, `ecoeMk`, `ecoeShow`, `renderEcoe`): estaciones generadas a partir de los datos existentes; guarda y restaura las capas.
- `printLesson(L)`: vista imprimible (`#printArea`, `body.printing`).
- Protocolos en `data/protocols.json` (`renderProt`), casos en `data/rc.json` agrupados por `r` (deporte, neuro, pediatria, geriatria…).

## v154 (rendimiento)
- Dibujo agrupado `BATCH` (junto a `needDraw`/`frame0`): `batchBegin` antes de `renderer.render` y `batchEnd` después de `aoRender` (siempre en `finally`). No agrupa transparentes ni piezas con transformación distinta de la identidad, renderOrder, grupos o morph. `?nobatch` lo desactiva; con `?qa`, `window.__batch` (on, stats).
- Al comparar capturas, hazlo en la misma sesión (`__batch.on=false`): la aparición de capas y otras transiciones avanzan por fotograma y dos sesiones casi nunca coinciden.
- `loadSys` y `loadHR` preparan las piezas por tandas de ~12 ms; `fetchB64` usa `Uint8Array.fromBase64` o `fetch(data:)` antes del bucle con `atob`.
- Los observadores de emojis y de traducción solo recorren los nodos que cambiaron.
- v155: sombras en caché `SHC` (`shcBegin`/`shcEnd` alrededor del dibujo principal; firma en `shcSig`). Si añades algo que cambie las sombras sin pasar por geometría, material, matriz, visibilidad, luces o `clipArr`, inclúyelo en `shcSig`. Etiquetas a ~8 Hz en reposo (`frame0.lt`).
- Portugués: siempre de Brasil (patela, quadril, controle, esporte, celular, tela, muletas). Al corregir textos, cambia solo cadenas en portugués: «rótula», «fémur», «crónica» son correctas en español. Ojo con el género al cambiar sustantivos (anca f. → quadril m.). Script de apoyo del flujo de Claude: detecta portugués antes de reemplazar.
- v158: encuadre en `fitNow` (kf 0,32 teléfono / 0,34 escritorio, distancia mínima 0,25) y `fitUsable` descuenta `#qbar` arriba y `#actbar` abajo. Recorridos en Estudiar: `details.toursec` (primero, abierto; título con `toursSum`). Estilos nuevos en `<style id="v158">` antes de `<header>` (v159 añade ahí lo del teléfono, con selectores fuertes `html body.mnav #stage #qbar.qbar …` porque hay reglas posteriores con !important). `focusMesh` usa `fitMeshes`. Contadores de la bienvenida en `fixCounts` (la app arranca después de «load»).
- Con dibujo por software (swiftshader) la prueba «Inglés: sistema traducido» puede fallar por tiempo: la traducción va en el siguiente fotograma y cada uno tarda segundos.

## v160 (francés y alemán)
- `data/content_fr.json` / `content_de.json`: texto en español → traducción; `setLang` los mezcla en `I18N.ui[l]` (no pisa la interfaz). `TL` busca primero el texto y, si lleva cifras, la plantilla `#…{n}…` (`TLX`). Casos clínicos en `cases_fr.json` / `cases_de.json` (si falta, inglés). Variantes y distractores del ECOE pasan por `TL`.
- Textos nuevos de bio/rc/protocols/variants/cases: solo español e inglés (ver «Idiomas»); en los demás idiomas se ven en inglés.

## v161 (serie narrada más real)
- Corazón HRA: `data/heart_hra.glb` (Draco, 32 mallas con el nombre exacto de la pieza del atlas) + `data/heart_hra_hide.json` (piezas que quedan sin dibujar). `hraLoad()` se lanza al cargar arterial/venoso, pone la geometría en `HRGEO[id]` (la alta resolución no la pisa: `HRA.ids`) y oculta con `drawRange 0` (`hraHideGeo`). GLTFLoader cambia espacios por «_» en los nombres. Fuente y registro en el flujo de Claude (/home/claude/heart_build: reg.json, v2.py).
- Deformación por vértices `VD` (`vdDeform`, `vdResetAll`; `userData.nobatch` saca la pieza del dibujo agrupado). Tórax: `thxPose(A,desc,{dia,lungs})` (costillas rígidas sobre el eje cabeza→tubérculo, esternón ajustado a las costillas 1–2 y 6–7, cartílagos e intercostales mezclados entre huesos). Corazón: `hfBuild`/`hfPose` (campo continuo base→punta). `phyResetPose` y `animReset` llaman a `thxReset`.
- Prueba en vivo con GPU real: rama `prueba-*` y página en iframe srcdoc desde raw.githubusercontent con el SHA del commit (la rama se cachea 5 min); `iframe.name='qa'` expone `__thx`; `window.__bFix` fija la fase de la respiración.

## v163 (marcha con datos abiertos)
- `GAIT_K` (cadera, rodilla, tobillo cada 2 %) y `GN` (pelvis obl/rot, tórax−pelvis, brazo, centro de masas, GRF) salen de /home/claude/gait_src/normativa.json (Fukuchi 2018, Schreiber 2019, Lencioni 2019). `gN(tabla,p)` interpola. `gaitRoot(p)` mueve el grupo `body` (pelvis + centro de masas) y `gaitRootOff()` lo devuelve; no actúa con la sentadilla. El tórax contrarrota con la articulación `trunk` (eje y).

## v164 (pulmones por dentro)
- `micro/acino.html` + `micro/acino.bin` (generador en el flujo de Claude: /home/claude/lung_build/acino_gen.py y /home/claude/acino_prod/tools/acino_bin.py). Parámetros `v`, `lang`, `embed`, `lite`; postMessage `{acino:'view'|'lang'}`. En la app: `acinoShow(v)` / `acinoHide()` (llamado desde `phyResetPose`), capa `#acinoFrame` sobre `#stage`.
- Paso `gas` de `resp`: arterias segmentarias teñidas de azul y venas de rojo; `phyPulmRoutes()` añade rutas de partículas por cada vaso segmentario.
- `PHY.ready`/`PHY.pend`: `phyGo` espera a que termine la carga del recorrido.

## v165
- Suelo de la marcha: `gaitFloor()` (después de `deform` en `applyPose` y en los recorridos de marcha) sube o baja `body` para que el punto más bajo de los huesos del pie quede en `GF.floor`; `gaitGrid` dibuja la cinta (`GF.v` = velocidad medida del pie de apoyo). En `applyPose` no se llama a `sqApplyRoot` mientras hay marcha (antes deshacía la raíz). Extensión de las MTF en `gaitActive`. `window.__gaitFix` fija la fase en el recorrido para pruebas.
- Paso `vq` en `resp`: `vqQ`/`vqV`/`vqAt` (West 1962), `vqCol`, `phyTintFn` (tinte por vértice) y el gráfico `phyDrawVQ`.

## v166
- `loadInfoTr` carga `info_fr`/`info_de` (si falta, inglés). Botón `#vqPos` (de pie / tumbado) en el paso `vq`; `PHY.vqSup`.

## v167
- Segmentos broncopulmonares: `VQSEG` (lóbulo, bronquio, código S1–S10), `vqSegBuild` (asignación angular desde el hilio de cada lóbulo; caché en `userData.vqSeg`, se rehace si cambia la geometría) y `vqSegPaint`. Botón `#vqSegB` en el paso `vq` (`PHY.vqSegOn`); oculta las costillas con `hiddenIds`.

## v168
- Estados de color continuos `lv1`–`lv5` (`u.lv` 0–1, en `refreshState` después de `hint`): amarillo → naranja → magenta (no usar rojo: se confunde con el músculo).
- Marcha: `GAIT_LV` (curvas por grupo de `GAIT_M`, Perry/Winter aproximado), `lvAt`; sentadilla: `SQ_LVB`/`sqLevel`. Interruptor `ACT_LV` (`store 'actLv'`), leyenda `actLegend` en `#gaitLeg` y `#sqLeg`.
- Perfil de movilidad: `MOB`, `renderMob` (`#mobCard`), datos en `store 'mob'` ({cur,list:[{id,name,date,v:{'joint|move|S':grados}}]}), `mobPaint` colorea agonistas de los movimientos <80 %. `window.goniReading`.
- Puente de glúteo: `CTESTS` id `bridge` con `lie:1` (el encuadre usa la caja en coordenadas del mundo).
- Contador: las URL con `?qa`, `?prueba` o `?v=` no cuentan. Informe semanal de GoatCounter activado (cuenta ft.jrodriguez@gmail.com, panel en español).

## v169 (HuBMAP HRA v1.4)
- `data/hra14.glb` (Draco, mallas con el id del catálogo): ojo completo, cartílagos traqueales y tonsilas palatinas. `hra14Load()` se lanza al cargar `nervioso_central`, `respiratorio` o `linfatico`; `hra14Apply()` cambia la geometría de las piezas que existen (`HRGEO`, `HRA.ids`) y crea las nuevas (ids `h1`–`h27`).
- Se regenera con `tools/hra14/construir.py` (necesita numpy, trimesh, fast-simplification y las mallas de `tools/unreal/exportar.js` como anclas) y `npx @gltf-transform/cli draco`; piezas en `piezas.json`, nombres y fichas en `fichas.py`, registro del ajuste en `registro.json`.
- Descartado por ahora: carina, cartílagos bronquiales y segmentos pulmonares de HRA (el árbol bronquial de Corpus tiene otra forma y sus arterias segmentarias lo siguen), laringe (la de Corpus tiene más detalle).
- Z-Anatomy declara dos modelos de origen con licencia no comercial (oído interno de Dundee, CC BY-NC-SA; riñón de L. Cowley, CC BY-NC); `ATTRIBUTION.md` lo recoge desde v169. Pendiente de decisión del usuario: sustituir esas piezas (HRA tiene riñón CC BY) o dejarlas declaradas.

## v170 (embriología)
- `micro/embrion.html` + `micro/embrion.glb` (Draco, mallas `cs12`…`cs23` normalizadas a longitud 1): seis embriones Carnegie de NIH 3D (CC BY). Parámetros `lang`, `s`, `embed`; postMessage `{embrion:'lang'|'stage'}`. Días, medidas y rasgos de cada estadio en la tabla `ST` y en `T` (5 idiomas) de la propia página.
- En la app: `embrionShow()` (capa `#embFrame` sobre `#stage`, mismo estilo que `#acinoFrame`) y botón `.emblink` en Estudiar (`embLinkTxt`, se retitula en `retitleFolds`). Textos FR/DE en `content_fr/de.json`.
- Los originales se bajan con `https://3d.nih.gov/api/files/<fileId>` (el enlace directo a S3 da 403). Solo forma externa; para órganos internos haría falta permiso del atlas de Ámsterdam (NC-ND) o modelado propio.

## v171 (datos y textos clínicos)
- Reúne v169, v170, las correcciones de `web-correcciones-texto` y las de datos de la rama `ccr-2f1bf474-vuby5r`, sin la edición Unreal ni el diccionario médico.
- El traductor de la web busca **cada nodo de texto**: en `GAIT_P`, los fragmentos a ambos lados de `<b>` son claves separadas. Al cambiar uno, hay que cambiar la misma clave en `i18n.json` (en, pt) y en `i18n_fr/de.json`. Los textos de los recorridos van en `content_fr/de.json`.
- El glosario enlaza los relieves óseos por su nombre en inglés (`ej[].lm` = `extras.json` → `lm[id][n][1]`): si se renombra uno, hay que cambiar los dos archivos.
- `trqAdj` separa los cartílagos traqueales (h27) de la pared al cargar `hra14.glb` (1,6 mm delante, 0 a los lados; en el ensayo, lo hundido en el frente, 0–20°, bajó del 36 % al 0 %).
- Pendiente: volver a marcar la incisura acetabular en el coxal (retirada: su punto estaba a 24 mm del hueso) y revisar el papel y el lado de las áreas del serrato anterior, pectoral menor, pectoral mayor y escalenos; el serrato posterior solo tiene áreas en el lado derecho.

## v172 (módulos de articulaciones, cortes y movimiento)
- **Módulos (`AM`)**: datos en `data/artic.json` (`{mods:[…]}`; cada texto es `[es, en, pt, fr, de]` y se lee con `A5`). El código está entre las marcas `◆ módulos de articulaciones`, y los estilos, en `<style id="v158">`. Formato y validador: `tools/artic/FORMATO.md` y `node tools/artic/validar.js data/artic.json` (comprueba nombres del catálogo, claves `idROM|Movimiento` e idiomas). Ejecutarlo siempre al cambiar los datos o las tablas ROM.
- Usan el simulador (`curJ`, `curM`, `angle`): `amMove` crea una copia del movimiento con los músculos del grupo. Con `rev`, la extensión del codo y de la rodilla va de la flexión máxima a 0°. Si un texto describe un grupo, tiene que corresponder a la postura del simulador (por ejemplo, las rotaciones de cadera están a 90° de flexión).
- `AM.saved` guarda el estado y `amStop()` lo devuelve. Toda actividad nueva que mueva o aísle el cuerpo debe llamar a `amStop()` al empezar.
- `AM_CAM` es la cámara de cada movimiento (miembro derecho; el izquierdo se refleja). Los cortes usan el **centro de `rig.json`** (`AM_C`, `amCutC`), no el pivote de giro: en la rodilla hay 23,5 mm de diferencia. En los cortes se muestran también nervios, vasos y bolsas, sin fascias ni vainas (rellenas, tapan los tendones).
- **Tráiler** (`amTrailer`, `amTrScene`, `amTrTick`): escenas `tipo|huesos|lig|musculos|mov|corte|fin`. Respeta `prefers-reduced-motion`.
- **Colores**: el grupo opuesto (`an`) tiene su propia variante del sombreado (`noTint==='a'`), porque el estilo Atlas sustituye el color del músculo. `FIBRO` da color de tendón a las piezas fibrosas del sistema muscular; al añadir una pieza de ese tipo, revisar que la expresión la incluya.
- **Cortes**: `capUpdate` calcula con esténcil, en una imagen aparte, qué pieza ocupa cada punto; se ejecuta en `scene.onBeforeRender` (no asignar otro). `capInfo`/`capClose` separan las piezas cerradas de las láminas. `capShaft` y `CAP_SHAFT` dibujan el canal medular (fracciones didácticas, pendientes de revisión). `?nocap` vuelve a la tapa anterior; la vuelta automática tras un fallo no está probada. Quien cambie posiciones debe poner `needsUpdate=true`. `sectLocal(pl,centro,d,{inv})`, `sectLocalOff()` y `sectLocalOn()` cortan sin tocar las preferencias.
- **Movimiento**: los pesos se calculan con la postura de reposo (`restSph`; nunca con `geometry.boundingSphere`, que cambia al deformar) y se descartan al cargar los huesos. `digF` mantiene rígidas las falanges y `DIG_C` fija sus centros; `FIBR`/`fibW` reparten las partes blandas entre dos huesos; `foreW`/`forePush` se ocupan de la pronación, y `PAT_K`/`kxInit`/`kxMap`, de la rótula y el cuádriceps. La tabla de la rótula y los ejes nuevos necesitan revisión profesional.
- **Lista de trabajo con el estado de cada punto: `PENDIENTES_WEB.md`.** Se actualiza al cerrar cada uno.
- Pendiente en v172 (estado actual en `PENDIENTES_WEB.md`): axila rota con el hombro cerca de 180° (ya estaba en v171); jirones en pronación del flexor largo del pulgar (n1719) y de la cabeza radial del flexor superficial (n1717) (probar foreRelax vigilando que no entren más en el hueso: en n1718 aumentaba); x22 (palmar corto) tiene forma de losa en la malla de origen; penetraciones en la inversión y la eversión del tobillo; el tríceps debería deslizarse como el cuádriceps; algunas mallas reúnen los ligamentos de varios dedos y se colorean todos a la vez; comprobar las fuentes citadas en `artic.json` y revisar las traducciones con hablantes nativos; contrastar cada texto de corte con lo que se ve; probar en un móvil real.

## v173 (módulos centrales, movimiento con grafo elástico, cartílago e idiomas)
- **Código por partes:** `index.html` sigue siendo el único archivo que se publica, para no mezclar versiones en la caché. `src/` contiene el mismo código en partes y `tools/fuente.js` lo gestiona: `montar` (src → index.html), `dividir` (index.html → src) y `comprobar`. Después de unir ramas o cambiar `index.html`, ejecuta `node tools/fuente.js dividir`. Las secciones que sirven de marca no se pueden renombrar sin cambiar la lista `PARTES`. **No uses `--forzar` sin comparar antes los dos lados.**
- **Módulos centrales** (`cervical`, `torax`, `lumbar`, `pelvis`, `atm`): `central:true`, `amCen`, `amOwn`, `amLado`, `AM_CEN` (encuadre), `AM_CENC` (centro de los cortes), `AM_CENX` (huesos de inserción; no se usan en los cortes) y `grupos[].lados` (`ipsi` o `contra`). El campo opcional `aviso` se muestra en Movimiento.
- **Vídeo del tráiler:** `amRecStart`, `amRecStop` y `amRecFrame` (`MediaRecorder`). No sale nada del dispositivo. La voz no se puede grabar.
- **Movimiento:** `GX_REG` y `GX_T` definen los grafos; `gxBuild`, `gxSolve`, `gxBind` y `gxSkin` los calculan, y `gxKnots`/`gxBlend` guardan posturas fijas (no en el rango articular del hombro). `boneContact` es el contacto con los huesos. Son ajustes geométricos: **no los presentes como fisiología** (`avisoMov`). Al cambiar una malla, `softReset` y `boneReset` borran sus datos guardados: cualquier carga de mallas nueva debe pasar por `geoChanged`. El cálculo de `bsdf` en tandas usa una copia de las posiciones del hueso, nunca las actuales.
- **Rendimiento:** al empezar a mover, los datos se preparan por partes y mientras tanto se ve una forma provisional; al terminar, la forma es idéntica a la calculada sin prisa (`preparacion.js`). Ninguna preparación por partes puede leer las posiciones actuales de una malla ni dejar estado que cambie la postura: usa una copia en reposo. Memoria: evita crear una matriz tipada por cada punto (en `frxTopo` ocupaban 76 MB).
- **Valores sin fuente, pendientes de revisión:** rotación interna del húmero por encima de 90° de flexión (`physio`), `ankleSplit` (0,36), `kxDx` (rótula, 40 %) y `cmcTr` (1 mm). No los cambies sin una revisión clínica. Si cambian los huesos, regenera el cartílago.
- **Codo:** el valor de las posturas no es el ángulo clínico: `13` es la extensión completa, `3` son unos 10° de flexión, `-82` son 90° y `-133` son 140°. En los ejercicios no sumes `sc z` a la elevación del brazo, porque `physio` ya mueve la clavícula. El lado izquierdo lleva el signo contrario.
- **Cartílago:** `data/cartilago.json` sale de `tools/cartilago/generar.js` (repetible). `cartFix` lo pasa a cada malla: de ahí salen el color (`vattr.b`) y el volumen del corte (`CAP_CART`, grosor didáctico). **Tendones:** `data/tendones.json`, de `tools/tendones/generar.js`, con `tenFix`. Repítelo si cambian las mallas de los músculos.
- **Piezas retiradas:** `OCULTAS`. `sinId` deja las piezas sin identificar fuera de las preguntas. `sumGeo` une los interóseos palmares.
- **Idiomas:** al arrancar, `I18N` todavía es `null`: compruébalo antes de usarlo (por no hacerlo, la app no cargaba en francés ni en alemán). Una palabra corta puede significar cosas distintas («VI», «Frontal», «Piramidal»): usa un texto español más preciso en vez de cambiar su traducción. El registro de mediciones guarda siempre `Activo` o `Pasivo`.
- **Unir JSON** en mitad de un `git merge` con conflictos: `py -X utf8 tools/unir_json.py`. Antes de guardar una unión, comprueba que no queden conflictos (`git diff --name-only --diff-filter=U`) ni marcas.
- **Pruebas del movimiento** (aparte de la batería): `regresion.js`, `hrorden.js`, `preparacion.js` y `picos.js`, en `tools/pruebas/` (ver `LEEME.md`).
- **No vuelvas a ejecutar `tools/extras.py`:** borraría los nombres en francés y alemán y las correcciones de `extras.json`.
- **Guías:** `docs/REVISION_PROFESIONAL.md`, `docs/PRUEBA_MOVIL.md` y `docs/DECISIONES.md`.

## Posturas en la GPU (rendimiento del movimiento, v173)
- **Qué es:** mientras un movimiento avanza, `deform` no se ejecuta en cada fotograma. De cada movimiento con un parámetro (fase de la marcha, profundidad de la sentadilla, ángulo del rango articular y de los módulos, fracción `k` de las pruebas y ejercicios) se calculan unas pocas posturas con el `deform` completo, por trozos, y el sombreador interpola. Código en `src/25-posturas-gpu.js` (prefijo `kp`, estado en `KP`). `?cpu` lo desactiva; con `?qa`, `window.__kp`. Si algo falla, `KP.ok=false` y todo sigue con el método anterior. Diseño, alternativas y medidas: `X:	mprpus-v173endDISENO.md` (fuera del repositorio).
- **Cómo se dibuja:** cada pieza lleva una matriz «portadora» exacta (los giros de sus articulaciones, calculados en cada fotograma) y, si se deforma, dos claves (`kpA`, `kpB`: posición en 16 bits en el sistema de la portadora y normal en octaedro) con su fracción (`kpU.x`). Las piezas rígidas (huesos, áreas de inserción y las blandas que no cambian) no guardan claves: su malla de reposo con la portadora, y `BATCH` une las que comparten portadora y material. La rótula sigue en la CPU (`kpLive`).
- **three.js:** el sombreador se cambia al arrancar en `THREE.ShaderChunk` (`begin_vertex`, `beginnormal_vertex`, `morphtarget_pars_vertex`); no hay variantes de programa nuevas. El uniforme por pieza `kpU` necesita **una instrucción añadida a `lib/three.min.js`**: `node tools/three_parche.js` (repetible; `comprobar` la verifica). Si se actualiza three.js, hay que volver a aplicarla.
- **Reglas para quien toque el movimiento:**
  - `deform` debe seguir dependiendo solo de la postura (y de las mallas): las claves se calculan con `KP.only` (unas piezas cada vez) y el resultado tiene que ser el mismo que el de un `deform` entero. Si una pieza nueva lee las posiciones actuales de **otra** pieza (como `latHug` con las costillas), hay que meterlas en el mismo trozo (`kpJobNew`, lista `D`).
  - Un **movimiento nuevo** con un parámetro se añade en `kpCtx()`: firma (`id`), valor actual (`s`), intervalo, si es cíclico y una función `at(s)` que devuelva la postura de cualquier valor **sin cambiar nada de lo que se ve**. Si no se añade, sigue funcionando con `deform` en cada fotograma.
  - Quien lea posiciones de las mallas en la CPU (`geometry.attributes.position`) durante un movimiento llama antes a `kpSync()` (postura exacta en la CPU); el toque usa `kpPick`. Para pasar un punto de una pieza al mundo, `kpL2W(m,v)`; para su centro, `kpCenter(m,out)`.
  - Una **malla nueva** o un cambio de geometría pasa por `geoChanged` (como siempre): cambia `GEOV` y las claves se descartan solas. Lo mismo al mostrar u ocultar piezas.
  - Si un material nuevo usa un sombreador de vértices propio (no los trozos de three.js), las piezas que lo usen no se pueden dibujar con claves.
  - Con un plano de corte activo, con la contracción aislada de un músculo, en los recorridos guiados y en la fisiología no se usan las claves.
- **Sentadilla:** con las claves activas, el solucionador busca siempre la raíz de la rotación de la tibia (`sqLegSolve`), para que la postura dependa solo de la profundidad; con `?cpu` conserva la tolerancia anterior (1 mm).
- **Marcha y sentadilla ya no precalculan las posturas fijas de todo el ciclo** (`gxCyc()` devuelve `''` con las claves activas): cada clave pide las suyas.
- **Pruebas:** `tools/pruebas/posturas.js` (lo que se dibuja frente a `deform`; detecta los saltos del propio cálculo directo) y `tools/pruebas/rendimiento.js` (objetivos de un móvil lento simulado). Ver `tools/pruebas/LEEME.md`.
- **Previsto para la contracción muscular (sin implementar):** el final del trozo `begin_vertex` es el punto donde `transformed` ya es la posición interpolada en el sistema de la portadora; `kpU.zw` están libres para datos por pieza y fotograma (`kpU.y` = 1 marca hoy las piezas rígidas) y quedan atributos libres para datos por vértice.
- **Sin resolver (medido):** la preparación inicial (campos de distancia, pesos y grafos) sigue tardando lo mismo; en un móvil lento simulado (CPU a 6×) no se llega a 30 fotogramas por segundo porque las piezas deformables se dibujan una a una.

## Fuentes abiertas comprobadas (2026-11-20, leídas en su página)
- HuBMAP HRA 3D Reference Object Library: CC BY 4.0 (archivo LICENSE del repositorio). Usado en v161 y v169.
- Embriones Carnegie de NIH 3D, estadios 12, 14, 16, 18, 20 y 23 (entradas 3DPX-016950 a 016955): CC-BY, con GLB y STL. Solo forma externa. Integrados en v170.
- Brainder «Brain for Blender» (corteza por regiones y subcorticales en OBJ): CC BY-SA 3.0. Sin integrar.
- Z-Anatomy: CC BY-SA 4.0, con dos modelos de origen no comerciales (ver v169).
- Fab (licencia estándar): prohíbe redistribuir los modelos sueltos; no sirve para un repositorio público.
- Sin poder abrir desde la nube: anatomytool.org (Open3DModel), zenodo.org y la licencia de Unreal Engine en unrealengine.com.

## v173 · Taller de piezas (sección «Piezas» de los módulos de articulaciones)
- `src/70-modulos-de-articulaciones.js`, bloque `amPz*`: despiece con `userData.offT` (deslizador 0–100 %), lista de huesos + piezas de `lig`, ficha con el texto de `artic.json`, «Solo esta» / «Todas» (`isoSet`), rótulos y accidentes óseos (`EX.lm`, desplazados con el hueso). Tocar una pieza en 3D la elige (gancho en `pick`).
- Despiece a mano en `AM_PZT` (cm, `[lateral, arriba, delante]`, lado derecho) por módulo y grupo; solo cadera y hombro (`AM_PZG` divide el hombro en glenohumeral, acromioclavicular y esternoclavicular). El resto usa reparto radial genérico. Accidentes enlazados en `AM_PZA`.
- Mientras la sección está abierta `AM.sep` es true y `AM.seps` lleva las piezas: `amSep(false)` las devuelve a su sitio al salir, al cambiar de sección, de lado o de módulo.

## Pendiente
- Decisión del usuario: NUNCA servidor propio, cuentas ni base de datos. Todo debe funcionar en local y sin conexión (GitHub Pages solo sirve los archivos estáticos).
- Interfaz móvil nueva programada en v147–v148 (barra inferior, capas en fila, hoja de estructura tocada): recoger opiniones y pulir.
- Al fusionar el artefacto con la web, los bloques nuevos al principio o al final del archivo se pierden: ponerlos en mitad (p. ej. antes de `<header>`).
- Revisión por un fisioterapeuta de los parámetros de la sentadilla.
- Ideas: perfil de movilidad desde las mediciones del paciente; puente de glúteo; activación muscular continua.

## Atribución de commits
Termina los mensajes de commit con:
Co-Authored-By: Claude <noreply@anthropic.com>
