# Plan final de la web de Corpus Atlas (2026-12-19)

Pedido del usuario (2026-12-19): la edición Unreal queda en pausa; se termina la web con todos los modelos anatómicos.
Lista ordenada de todo lo que falta, sacada de `TAREAS.md` (X:\tmp\corpus-v173), `PENDIENTES_WEB.md`, `PENDIENTES.md`,
`docs/DECISIONES.md`, `TRASPASO.md` y los bloques de la mano, la rodilla y el tobillo.

Reglas:
- Rama de trabajo `web-final` en `X:\corpus-web-v173-int`, sin push. **No se publica nada sin la revisión del usuario.**
- Solo español e inglés en lo nuevo. Como mucho dos agentes, registrados en `X:\tmp\corpus-v173\AGENTES.md`, con el modelo más barato que sirva.
- Cada cambio, medido (pruebas.js, regresion.js, prep/comprobar, picos.js); lo visual pasa por auditor-imagen, lo muscular por
  validador-anatomia, lo clínico por director-clinico, la deformación por supervisor-movimiento.
- Lo que necesita la revisión clínica del usuario se anota en `REVISION_USUARIO.md` (en esta carpeta).
- Al cerrar cada bloque: resumen corto (hecho y lo que sigue) al final de este archivo.

Estados: ⬜ por hacer · 🔧 en curso · 🔎 en revisión · ✅ hecho · 👤 del usuario.

## B0. Consolidar la rama de trabajo
| N.º | Tarea | Estado |
|---|---|---|
| B0.1 | Rama `web-final` desde `modulo-rodilla-tobillo` (512b3dc: web-v173-int + mano + rodilla + tobillo) | ✅ |
| B0.2 | Integrar 1f51be0 (retira `dev/index.html`, decisión 6.2; declara la excepción NC de 6.1 hasta sustituir las piezas) | ✅ cherry-pick |
| B0.3 | No integrar: `tronco-pared` (puerta NO pasa, sigue en B5), `web-v173-musculos` (experimentos superados), `ccr-…` (Unreal y diccionario) | ✅ |
| B0.4 | Pruebas completas sobre `web-final` (pruebas, regresión, prep, picos, tráileres de los 14 módulos y los 3 explicativos) | ✅ `X:\tmp\corpus-v173\FINAL\B0_PRUEBAS.md` |

## B1. Inventario de modelos que faltan
| N.º | Tarea | Estado |
|---|---|---|
| B1.1 | Recorrer el catálogo por sistema frente a Terminologia Anatomica/Gray: qué estructuras faltan o son de mala calidad, y qué fuente libre podría darlas (HRA CC BY, BodyParts3D CC BY 4.0, NIH 3D CC BY, Brainder CC BY-SA, modelado propio). Sale `MODELOS_FALTAN.md` ordenado por importancia docente | 🔎 `X:\tmp\corpus-v173\FINAL\MODELOS_FALTAN.md` (búsqueda en `buscar.py`/`busqueda.txt`; 15 primeros) |
| B1.2 | Ya conocidos: aparato extensor y vínculos de los dedos, poleas del pulgar (x79–x82), retináculos extensores del tobillo, ligamento poplíteo arqueado (malla plana), segmentos broncopulmonares y carina de HRA (descartados en v169), corteza por regiones (Brainder), órganos internos del embrión | ⬜ |

## B2. Riñón y oído interno con modelos libres (6.1)
| N.º | Tarea | Estado |
|---|---|---|
| B2.1 | Identificar qué mallas vienen de los modelos no comerciales (cóclea n3285/n3286, riñones n3551/n3552 y vecinas) | ✅ candidatas: riñón n3551/n3552 + pelvis n3555/n3556; oído n3283–n3286 (`FINAL\B2\FUENTES_B2.md`) |
| B2.2 | Candidatos: riñón HRA v1.4 (CC BY 4.0) o BodyParts3D (CC BY 4.0); oído interno BodyParts3D o NIH 3D 3DPX-002432 (CC BY). Comprobar licencia en su página oficial y descargar de la fuente oficial | ✅ riñón HRA (CC BY 4.0, LICENSE del repositorio); oído NIH 3D 3DPX-002432 (CC BY), descargados |
| B2.3 | Ajustar al atlas (como `tools/hra14/construir.py`): vasos, uréteres, cortes, cuerpo de mujer; Draco; fichas; `ATTRIBUTION.md` y `LICENSE-DATA.md` sin la excepción | 🔎 riñón HRA hombre y mujer (2d94d2b, 85b74eb, 5de9d63, f4ccf46) y oído NIH con cóclea propia de 2,5 vueltas (35884f9, fc8a655, 98ca38f); sin piezas NC; auditor: aceptado con reservas (FINAL\B2\AUDITORIA_RINON.md, AUDITORIA_OIDO.md) |

## B3. Rodilla, tobillo y mano (lo que quedó de N0–N2)
| N.º | Tarea | Estado |
|---|---|---|
| B3.1 | Nervio femoral lateral a la arteria en el triángulo femoral (Blender) | 🔎 ae59d79→05821d3; validador y auditor aceptan con reservas (FINAL\B3) |
| B3.2 | Ligamento poplíteo arqueado con forma real (Y desde la cabeza del peroné) | 🔎 igual que B3.1; sigue a Netter (Latarjet añade fascículo a la tibia) |
| B3.3 | Pata de ganso: inserción sin abanico desflecado (enlaza con M4c C2) | ⬜ |
| B3.4 | Flexor largo de los dedos dentro del hueso a 50° de flexión plantar; planos a 50° | 🔎 era artefacto de la medida, sin cambio de malla; planos 5 y 6 a 50° (FINAL\B3\ESTADO_B34.md) |
| B3.5 | Retináculos extensores del tobillo y puntillas en cadena cerrada en el motor ex* (pies fijos) | 🔎 0df186e (puntillas, plano 9), 649d55d/f5cb619 (retináculos en Blender + polea), 852c892 (inferior sin arco a 50°); auditor y supervisor aceptan con reservas. Textos clínicos corregidos (997f66f, vídeo n2g) |
| B3.6 | Bíceps femoral de la mujer 13–20 mm dentro del fémur a 120–140° (N1m) | 🔎 4c6c59f: causa = fémur y coxal de la mujer de v25; rehechos desde los del hombre + desplazamiento femenino; ahora 2–5 mm como el hombre. B3.6b (2d55b30, 04f4532): 30 huesos más. Supervisor y auditor aceptan con condiciones; pelvis femenina comprobada (subpúbico 107° frente a 66°) |
| B3.8 | Deformación de la pelvis de la mujer (`pelvis_warp.py`) llega hasta el codo: húmero y cúbito a 2,4 mm en el codo a 82°. Que no toque el miembro superior (SUPERVISION_B36). Además, cadera de la mujer: la cabeza entra 4,1 mm en el acetábulo a 90° (hombre 0,1; antes de B3.6, 11,7): centro de giro de la cadera de la mujer (FINAL\B3\pelvis\PELVIS.md) | 🔎 codo hecho (f7e0a35: el miembro superior de la mujer usa el del hombre; 2,4 → 0–0,8 mm). Cadera → B3.8b. Piel sin escalón (1140eca); supervisor acepta |
| B3.8b | Cadera de la mujer: la deformación comprime la cabeza y mete la pared posteromedial del acetábulo (4,1 mm a 90°). Prueba lista (33fe134) que la deja como el hombre; falta conservar costuras y tendones al recodificar (draco_puente.py) y revisión clínica de la zona de transición (suelo pélvico y vejiga). Plan en FINAL\B3\ESTADO_B38.md | 🔎 9e82c89, 8cc273a, 6ce93e2: cabeza sin entrar en el acetábulo (4,0→0 mm a 90°), costuras y tendones conservados; supervisor acepta; revisión del usuario (cabeza de 47 mm) |
| B3.7 | Mano: poleas del pulgar, vínculos, aparato extensor, lengüetas del quiasma ≤1,3 mm en la IFP | 🔎 ade168c…2c0d1e8: poleas del pulgar en Blender (sin fantasma), quiasma 145→5 vértices dentro; validado con correcciones (mosaico_b37). Faltan: foto del puño con los rótulos A2/A4, A2 del pulgar a 1–3 mm de la IF, vínculos, aparato extensor, FDP dentro del hueso |

## B4. Interfaz móvil y rótulos
| N.º | Tarea | Estado |
|---|---|---|
| B4.1 | Interfaz móvil (barra inferior, capas en fila, hoja de estructura): repaso completo en móvil simulado (375×812 y 768×1024), lista de defectos y arreglos | ⬜ |
| B4.2 | W1 sin resolver: cadera de lado en escritorio, caja del ATFL de lado, «Vértebra L5» tras el ala ilíaca; hombro y rodilla con cámara quieta | ⬜ |
| B4.3 | Rendimiento en móvil lento (5.1): primera imagen 21 s con CPU ×6 | ⬜ |
| B4.6 | Esquirlas blancas sueltas sobre el acetábulo en los cuerpos izquierdos (visto en la auditoría de B3) | ✅ sin piezas sueltas: era el coxal del otro lado visto a través. Queda una cresta fina y afilada en el reborde anterior del coxal de la mujer (n268, caras 3254/3385/3386): medido, es la forma real del hueso (también en el hombre); B3.6 incluso quitó un pliegue de 176° → cerrado |
| B4.7 | Huecos antiguos de la piel en el codo y la muñeca (vistos en SUPERVISION_B36, sección B3.8) | ⬜ |
| B4.8 | picos.js: artefacto intermitente (estado de la postura anterior) que suma picos del retináculo a posturas del brazo; vigilar o aislar cada postura | ⬜ |
| B4.9 | Error de página «reading 'mode'» en posturas.js (también en la base) y vértices sueltos de 3,1–3,2 mm del bíceps femoral (sitstand) y gemelo (marcha de la mujer) | ⬜ |
| B4.5 | Petición 404 de `m2/importado.txt` (sistema «importado», sin archivo) en los cinco idiomas: crear el archivo vacío o no pedirlo | ✅ ba82c8b (loadSys no lo pide; 0 errores) |
| B4.4 | Prueba en un móvil real (5.5) y voz real de los tráileres (5.2) | 👤 |

## B5. Pendientes técnicos del movimiento
| N.º | Tarea | Estado |
|---|---|---|
| B5.1 | W4: mezcla del hombro (3 fallos de regresion.js) y 1.1 axila a 180° | ⬜ |
| B5.2 | W9b tronco (rama `tronco-pared`): reparto por fibra, ECM en la clavícula, T5; integrar solo si pasa la puerta | ⬜ |
| B5.3 | W9 fase 2: inclinación y rotación del tronco, 11 CTESTS y 13 recorridos | ⬜ |
| B5.4 | 1.2–1.6 (pronación, codo, tobillo, rodilla, roces respecto a la v171) | ⬜ |
| B5.5 | Músculos del muslo (M4c C2 decisión del jefe, M4b, M5–M8) e integración en la web (M8 D3) | ⬜ |
| B5.6 | Post-procesos sin pasar (`musPost`, `latHug`, `kneePush`), retináculo patelar medial (picos de la rodilla) | ⬜ |

## B6. Módulos explicativos nuevos
| N.º | Tarea | Estado |
|---|---|---|
| B6.1 | N3 aducción de cadera (espec en `MANO\ESPEC_MANO.md` §7) | ⬜ |
| B6.2 | N4 aducción glenohumeral | ⬜ |

## B7. Modelos nuevos (según B1)
| N.º | Tarea | Estado |
|---|---|---|
| B7.1 | Integrar por orden de importancia los modelos de `MODELOS_FALTAN.md` | 🔧 n.º 1 ligamentos craneocervicales hecho (630578c, 0294e18; validado con correcciones; +2 ms en cervical alta a decidir). n.º 4 íleon/ciego/válvula del hombre hecho (9fad9ca→234dfa9; corte de sus propias mallas, válvula de la mujer, roces corregidos; validado con correcciones). Siguen: n.º 5 frénico y plexos, n.º 7 conducto torácico… |

## B8. Fuentes y datos
| N.º | Tarea | Estado |
|---|---|---|
| B8.1 | 4.1: 104 datos de `artic.json` por contrastar con los libros | ⬜ |
| B8.2 | W5: fuente libre del reparto torácico | ⬜ |

## B10. Ideas del vídeo de Instagram (2026-12-19, reel de drcarlosandresgarcia sobre un atlas con IA)
Visto sin audio, solo fotogramas: silueta del cuerpo con órganos → acercamiento continuo al intestino → vuelo por la luz →
borde en cepillo del duodeno (rótulo en inglés), iris en primer plano, válvula con cuerdas tendinosas, fibras musculares;
galería de escenas en cuadrícula. Parece vídeo generado, no un modelo interactivo: Corpus lo haría con mallas reales y rigor.
| N.º | Tarea | Estado |
|---|---|---|
| B10.1 | «Viaje de escala»: del órgano del atlas a su tejido y su célula, como `micro/acino.html`. Primeros: vellosidad intestinal y borde en cepillo, nefrona (con el riñón de B2), sarcómero (fascículo → fibra → miofibrilla), osteona. Modelado en Blender, nada de primitivas | 🔎 vellosidad (B12.3), nefrona (B12.4), sarcómero (B12.1) y osteona (2bf47b0→392ecfa, micro/osteona.html) en `neuro`; auditor y clínico aceptan con reservas |
| B10.2 | Vista endoscópica: cámara dentro de la luz (tráquea y bronquios, esófago, colon) con las mallas existentes y rótulos | 🔎 esófago, estómago y colon en B12.3; broncoscopia (micro/broncoscopia.html, 392ecfa) en `neuro`; aceptada con reservas |
| B10.3 | Válvulas cardíacas con cuerdas tendinosas y músculos papilares (enlaza con B1: faltan las cuerdas) | 🔎 hecho dentro de B12.5 corazón (neuro) |
| B10.4 | Galería «Explorar»: cuadrícula de escenas con miniatura (módulos, tráileres, micro, cortes) como puerta de entrada | ⬜ |
| B10.5 | Ojo en primer plano (iris, pupila, capas de la retina) sobre el ojo HRA de v169 | 🔎 dentro de B12.5 |

## B11. Cerebro y neurociencia interactivos (pedido del usuario, 2026-12-19)
«Un regalo para estudiantes de medicina, fisioterapia y salud»: buenas referencias, análisis e interpretación, fuentes citadas.
Fuentes libres: OpenStax Anatomy & Physiology 2e (CC BY 4.0), Gray 1918 (dominio público), Brainder (CC BY-SA 3.0), HRA (CC BY 4.0),
Protein Data Bank (datos CC0, cita del artículo de cada estructura), artículos de acceso abierto en PubMed Central; libros del usuario para datos.
| N.º | Tarea | Estado |
|---|---|---|
| B11.0 | Especificación (contenido, fuentes con cita, piezas que existen y faltan, diseño de cada escena) → `X:\tmp\corpus-v173\FINAL\B11\ESPEC_NEURO.md` | ✅ orden §3: médula, Willis, pares, vías, partes, visión, calloso, neurona/glía, sinapsis, proteínas |
| B11.1 | Partes del cerebro: lóbulos, giros y surcos, núcleos basales, tálamo por núcleos, tronco del encéfalo, cerebelo, ventrículos; hombre igual que la mujer | 🔎 rama `neuro` e1abdc7→77946ec: 46 piezas transferidas al hombre (k1–k46), claustro rehecho, cortes, Pregunta; auditor y clínico aceptan |
| B11.2 | Cuerpo calloso y comisuras (anterior, posterior, fórnix) con sus fibras en cortes sagital y coronal | 🔎 rama `neuro` 3a97f34→585aea3 y nota final: 629 fibras en Blender, tapetum, 3 lesiones; auditor y clínico aceptan con reservas |
| B11.3 | Vías con cortes: corticoespinal (piramidal), columna dorsal–lemnisco medial, espinotalámica, visual, auditiva, cerebelosas; recorrido animado con cortes a cada nivel (corteza, cápsula interna, mesencéfalo, puente, bulbo, médula) | 🔎 rama `neuro` 9080edf→5c2f33f: 18 haces modelados, 14 niveles, 19 lesiones + libre; auditor y clínico aceptan (reservas menores) |
| B11.4 | Sinapsis (`micro/sinapsis.html`, como el acino): potencial de acción, vesículas, fusión por SNARE, liberación, receptor, recaptación; química y eléctrica | 🔎 rama `neuro` f7cb39e→28c6aa3: 3 vistas, 6 intervenciones visibles; auditor y clínico aceptan con reservas |
| B11.5 | 👤 Espera el permiso del usuario para bajar estructuras de rcsb.org. Proteínas que se unen: receptor de acetilcolina con su ligando, complejo SNARE, canal de sodio (estructuras PDB citadas), animación del acoplamiento | ⬜ |
| B11.6 | Neurona y glía: soma, dendritas, axón, mielina y nodos de Ranvier, astrocitos, oligodendrocitos, microglía | 🔎 rama `neuro` 7c959be→18e1c89: micro/neurona.html, modelado en Blender sin primitivas (sustituye microNeuron); auditor y clínico aceptan con reservas |
| B11.7 | Médula espinal en cortes por niveles (cervical, torácica, lumbar, sacra) con astas y cordones | 🔎 rama `neuro` 366cf2a→37bb61a: 36 sólidos de Blender, escena 70b, 4 lesiones; auditor SE ACEPTA, clínico 11/14 + retoques; reserva: en el medular anterior la lista incluye la línea «Sin signo propio» del corticoespinal anterior (quitar) |
| B11.8 | Pares craneales: origen aparente, recorrido y territorio | 🔎 rama `neuro` 20c5f0b→229af12; auditor y clínico aceptan (reservas en el teléfono) |
| B11.9 | Irrigación cerebral: polígono de Willis y territorios de las arterias cerebrales en cortes | 🔎 rama `neuro` 3f13fe8→094903a: polígono cerrado en Blender, territorios, cortes, oclusiones con déficit y cita; auditor y clínico aceptan |

## B12. Más partes interactivas del cuerpo
| N.º | Tarea | Estado |
|---|---|---|
| B12.1 | Corazón: ciclo cardíaco con válvulas, cuerdas y sistema de conducción (enlaza B10.3) | 🔎 rama `neuro` 61f8a84→e37b151: sobre el corazón HRA; cuerdas, sigmoideas y conducción en Blender; 4 modos, 8 casos; auditor y clínico aceptan con reservas |
| B12.2 | Nefrona y filtración (enlaza B2 y B10.1) | 🔎 rama `neuro` 4d6bfdc→d70d92b y retoque: micro/nefrona.html (sustituye microNephron); auditor y clínico aceptan con reservas; sin histología renal en los libros (mucho sin confirmar; OpenStax a la espera del permiso) |
| B12.3 | Digestión: bolo, endoscopia, pared y vellosidad (con B10.1 y B10.2) | 🔎 rama `neuro` d9d98e4→878689a: micro/digestion.html; auditor y clínico aceptan con reservas; histología y celiaquía «sin confirmar» (los libros no la traen) |
| B12.4 | Contracción muscular: puentes cruzados actina-miosina (enlaza B10.1) | 🔎 rama `neuro` e658c8b→63a0a0b: micro/contraccion.html (sustituye microSarc), 5 vistas, rigor/tetania/distrofia; auditor y clínico aceptan con reservas |
| B12.5 | Visión: del ojo a la corteza occipital (enlaza B10.5 y B11.3) | 🔎 rama `neuro` 944b9cb→5717bc9: ojo, retina (Blender), vía con lesión libre y campos calculados, reflejos; auditor y clínico aceptan |
| B12.6 | Audición y equilibrio con el oído interno nuevo (enlaza B2.3b) | 🔎 rama `neuro` a79d2b5→825186f: micro/audicion.html, 19 pasos, clínica visible; auditor y clínico aceptan con reservas |

## B9. Preparar la publicación (sin publicar)
| N.º | Tarea | Estado |
|---|---|---|
| B9.1 | `APP_V`/`V` nuevos, `MV` 3→4 (mallas cambiadas), README «En v173…», `BG_FILES`, atribuciones | ⬜ |
| B9.0 | Antes de publicar: repetir `rendimiento.js 6 f marcha 5` en base y nueva (mujer: −0,8 fps y +36 llamadas de dibujo sin explicar); cabecera de `b36_femur_mujer.py` con las órdenes; comentario de `femHoleFill`; `BG_FILES` con los tamaños nuevos | ⬜ |
| B9.2 | Batería completa, actualización desde la v171-1, sin conexión, 5 idiomas cargan | ⬜ |
| B9.3 | Revisión del usuario (`REVISION_USUARIO.md`) y su sí para publicar | 👤 |

## Registro de bloques

- **2026-12-19 · B0 cerrado.** Rama `web-final` = mano + rodilla + tobillo + retirada de `dev/index.html`. Batería igual que la base:
  31 pruebas ✔, regresión solo los 3 del hombro, prep 0 distintas, picos 115/1128 idénticos, 14 tráileres y 3 explicativos sin errores,
  5 idiomas cargan. Nuevo menor: 404 de `m2/importado.txt` (B4.5). B1 en revisión (inventario rehecho tras comprobarlo).
  **Sigue:** B2 riñón y oído interno (fuentes y licencias en curso), luego B1.2/B3.
- **2026-12-19 · B11.0 hecho.** Decisiones tomadas dentro de las reglas del proyecto: se aceptan piezas CC BY-SA (ya se usa Z-Anatomy);
  se bajan las estructuras del PDB (datos libres) desde rcsb.org, comprobando cada código; NeuroMorpho no, por licencia sin confirmar;
  las escenas micro con primitivas (`microNeuron`, `microNephron`, `microSarc`) se sustituyen por mallas de Blender. El trabajo de
  neurociencia va en la rama `neuro` (worktree `X:\corpus-web-neuro`) para no cruzarse con el riñón. **Sigue:** B11.7 médula.
- **2026-12-19 · Riñón (B2.3a) y médula (B11.7).** Riñón HRA en hombre y mujer, mallas NC retiradas, excepción del riñón quitada
  (web-final 2d94d2b→5de9d63; auditoría: hombre aceptado con reservas, mujer con 3 NO en curso). Médula por niveles en la rama `neuro`
  aceptada por imagen y clínica con reservas (37bb61a). Los tractos antiguos n3420–n3447 y f350–f378 están mal colocados: retirar o sustituir.
  Ojo al unir ramas: el agente del riñón editó `index.html` sin pasar por `src/`. **Sigue:** oído interno (B2.3b) y Willis (B11.9).
- **2026-12-19 · B2 cerrado (en revisión).** Ya no queda ninguna pieza de origen no comercial: riñón de HuBMAP HRA (CC BY 4.0) en los dos
  cuerpos y oído interno de NIH 3D (CC BY) separado en cóclea, vestíbulo y canales, con cóclea propia de 2,5 vueltas (Snell, Drake,
  Latarjet) y canales reorientados. Reservas en las fichas (cálices esquemáticos, pirámides en bloque, sin utrículo/sáculo, ángulos de
  30°/45° sin cita). Falta un corte por el canal posterior. **Sigue:** B3 (rodilla, tobillo, mano) y, en la rama `neuro`, Willis.
- **2026-12-19 · Neuro: médula, Willis y pares craneales hechos y revisados** (rama `neuro`, 37bb61a, 094903a, 229af12). Rodilla:
  nervio femoral y ligamento arqueado aceptados (05821d3); el pico del flexor largo de los dedos era un error de medida (0f4514d).
  **Sigue:** vías con cortes (B11.3) y bíceps femoral de la mujer (B3.6).
- **2026-12-19 · Neuro: cinco escenas hechas y revisadas** (médula, Willis, pares craneales, vías, partes del encéfalo; rama `neuro`).
  Rodilla/tobillo/mujer: nervio femoral, ligamento arqueado, FDL, esqueleto y codo de la mujer (web-final). **Sigue:** visión (B12.5) y puntillas (B3.5).
- **2026-12-20 00:25 · Bloque de 6 h pedido por el usuario** (hasta 06:25). En curso: visión (B12.5, rama neuro) y retináculos del tobillo (B3.5b, web-final). Después: cuerpo calloso (B11.2), neurona y glía (B11.6), sinapsis (B11.4), cadera de la mujer (B3.8b), mano (B3.7).
- **2026-12-20 ~06:00 · Cierre del bloque de 6 h.** Hecho y revisado (auditor + clínico, con reservas): visión, cuerpo calloso,
  neurona y glía (sustituye la escena de primitivas), sinapsis (rama `neuro`); retináculos del tobillo como poleas, plano de puntillas,
  textos clínicos del tráiler (web-final, vídeo n2g); 404 de importado.txt; esquirlas del acetábulo descartadas.
  Neuro: 10 escenas hechas. **Sigue:** proteínas (B11.5, PDB), B12 (corazón, nefrona, digestión, contracción, audición),
  mano (B3.7), cadera de la mujer (B3.8b), integrar `neuro` en `web-final`, B9 (preparar publicación).
- **2026-12-20 · Más escenas:** contracción muscular, nefrona y corazón (rama `neuro`, revisadas con reservas); mano (poleas del pulgar,
  quiasma) y cadera de la mujer (web-final, revisadas). Neuro y fisiología suman 13 escenas. Esperan permiso del usuario: PDB (proteínas)
  y OpenStax (histología renal). **Sigue:** ligamentos craneocervicales (B7.1, en curso), B12.3 digestión, B12.6 audición, B4 interfaz móvil.

### Resumen B12.3 (2026-12-20)
Digestión en `neuro` (d9d98e4→5e7f3a6): bolo con peristaltismo, acalasia, reflujo e íleo; endoscopia de esófago, estómago y colon; pared, vellosidad, enterocito y celiaquía. Auditor y clínico aceptan con reservas; histología y celiaquía «sin confirmar» (sin fuente en los libros; OpenStax pendiente de permiso). **Sigue:** íleon/ciego v3 (web-final), osteona (B10.1) y endoscopia de vías aéreas (B10.2) en `neuro`.
