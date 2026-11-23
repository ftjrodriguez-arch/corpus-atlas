# Corpus Atlas · manual de pendientes (edición Unreal)

Manual de trabajo para cerrar todo lo que falta. Cada pendiente dice **qué** es, **dónde** se toca, **cómo** se hace paso a
paso y **cuándo está terminado**. El estado al día (casillas) está en `PENDIENTES.md`; el detalle técnico, en
`unreal/LEEME.md`. Actualizado el 2026-11-23.

---

## 1. Reglas que no se discuten
- Todo en `X:\corpus atlas`, rama `ccr-2f1bf474-vuby5r`. No cambiar de rama, no fusionar a `main`, no tocar la web.
- No subir `unreal/CorpusAtlas/Config/DefaultEngine.ini` (lleva una clave), el ZIP ni la carpeta duplicada.
- Confirmar con el usuario antes de borrar, instalar software, descargar o publicar fuera de la rama.
- Datos, no código: orígenes, inserciones, vecinos, rangos y textos van en JSON (`data/`, `tools/unreal/*.json`).
- Anti-juguete: solo mallas anatómicas reales; lo que falte se modela (Blender o generador propio), nunca primitivas.
- Nada se da por bueno sin compilar, capturar y **mirar** las capturas (frente, lado, detalle y tira de movimiento).
- Contenido clínico nuevo: pasa por el agente `director-clinico` y queda «pendiente de revisión profesional».
- Commits en español, terminados en `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`; mensaje escrito sin BOM.

## 2. Cadena de datos (orden de los comandos)
Desde `X:\corpus atlas` en PowerShell. Lo que no se toca no hace falta repetirlo.

| Paso | Comando | Cuándo |
|---|---|---|
| Exportar capas | `node tools/unreal/exportar.js` | mallas nuevas de la web |
| Pesos y posturas | `node tools/unreal/movimiento.js` (`--solo-ejercicios` para los ejercicios; servidor `py -m http.server 8765`) | cambios de movimiento |
| Separar agrupados | `node tools/unreal/separar.js` | tras exportar |
| Aponeurosis palmar | `node tools/unreal/aponeurosis_palmar.js hombre` y `mujer` | tras exportar o separar |
| Aponeurosis plantar | `node --max-old-space-size=8000 tools/unreal/aponeurosis_plantar.js hombre` (la mujer usa la del hombre) | tras exportar o separar |
| Oído interno de NIH 3D | `node --max-old-space-size=8000 tools/unreal/oido_nih.js hombre` y luego importar `hombre/nervioso_central` | tras exportar |
| Tendones | `node --max-old-space-size=12000 tools/unreal/tendones.js <cuerpo> --restaurar` y `--aplicar` | tras cualquiera de los anteriores o al cambiar `tendones_reglas.json` |
| Correctivos hombro | `node --max-old-space-size=14000 tools/unreal/correctivos.js hornear` (~6 min) | cambios de pesos, capas o ejercicios |
| Correctivos cadera | `node --max-old-space-size=12000 tools/unreal/correctivos_cadera.js hornear hombre,mujer` (~1 min) | idem |
| Validar | `node tools/unreal/validar.js` → 0 errores | siempre |
| Llevar a Unreal | `.\unreal\py.ps1 'ci.copiar_datos(); ci.importar_mallas(["hombre/muscular","mujer/muscular"])' -Limite 3000` (~12 min) | si cambió un GLB; si solo cambian datos, `ci.copiar_datos()` |
| Materiales | `.\unreal\py.ps1 'ci.crear_materiales()'` | cambios de `corpus_importar.py` |
| Compilar | `Build.bat CorpusAtlasEditor Win64 Development -Project=…\CorpusAtlas.uproject -WaitMutex` | cambios de C++ |
| Capturas | `.\unreal\captura.ps1 -Pasos "…"` y `.\unreal\hoja.ps1 -Imagenes … -Salida …` (rutas absolutas) | siempre |

Sondas de medida: `tools/unreal/sonda_capas.js` (músculos que asoman, pliegues), `correctivos_cadera.js medir`
(volumen, hueso atravesado), `correctivos.js medir R`.

## 3. Pendientes por módulo

### M1 · Anatomía por capas y tejidos
| # | Pendiente | Dónde | Cómo | Terminado cuando |
|---|---|---|---|---|
| 1.1 | Aponeurosis plantar con el criterio de la palmar | nuevo `tools/unreal/aponeurosis_plantar.js` (modelo: `aponeurosis_palmar.js`) | 1) captura desde abajo; 2) plantilla desde los huesos del pie: origen en la apófisis medial del calcáneo (1,5–2 cm), cinco bandas desde la mitad de los metatarsianos (el dedo gordo sí tiene), fascículos transversos sobre las cabezas, nada distal al 25–30 % de la falange proximal, banda lateral calcaneometatarsiana, parte medial fina; 3) proyectar sobre la malla original; 4) tendones, reimportar | captura plantar y lateral revisadas; director sin errores altos |
| 1.2 | Material translúcido `M_CorpusTranslucido` no compila en SM6 | `corpus_importar.py` (rama `translucido`) | leer el error del compilador de materiales, corregir el nodo que falla, `ci.crear_materiales()` | sin aviso en el registro; capa translúcida con su material |
| 1.3 | Interóseos palmares y lumbricales del pie | modelado propio (generador o Blender) | la malla de la web no los trae: modelarlos entre los metacarpianos / sobre los tendones del flexor largo, con anclajes a sus áreas | piezas en el catálogo y en la capa muscular, capturas |
| 1.4 | Piel del Visible Human algo anaranjada | materiales de la capa `piel` del VH | ajustar color y dispersión con capturas comparadas | captura de frente con luz de estudio |
| 1.5 | Sustituir riñón y oído interno no comerciales | oído: **hecho** (NIH 3D, `oido_nih.js`); riñón: su superficie ya es de BodyParts3D | quedan pelvis renal y vasos intrarrenales (posible origen Cowley): no hay fuente libre; modelarlos o dejarlos declarados (decisión del usuario) | `ATTRIBUTION.md` al día |

### M2 · Biomecánica y correctivos
| # | Pendiente | Dónde | Cómo | Terminado cuando |
|---|---|---|---|---|
| 2.1 | Trapecio en el contacto entre músculos | `correctivos_capas.json` (`_capas_pendientes`), `correctivos.js` | empuje en la dirección de la normal de la superficie del tórax/cuello en vez del radio desde el eje; vecinos: romboides, elevador (solo su parte inferior), dorsal, supraespinoso, parte medial del infraespinoso | `sonda_capas.js escapula 0 40` sin más pliegues que sin capas |
| 2.2 | Reglas por zona (tendón bilaminar del pectoral; dorsal–redondo mayor junto al húmero) | `correctivos_capas.json` + `correctivos.js` | admitir en cada vecino una zona (`lejos_de` un hueso, distancia) donde la regla se invierte o no se aplica | sonda y capturas de abducción 90/150° |
| 2.3 | Pliegues del dorsal en el remo (348 → 374 con capas) | `correctivos.js` (empuje) | suavizar el empuje (vecindad, peso por distancia) | pliegues ≤ sin capas, sin músculos asomando |
| 2.4 | Glúteo a 120° más aplanado, borde inferior subido; choque con isquiotibiales, aductor mayor, piriforme, gemelos, vasto lateral | `correctivos_cadera.js/.json` | capas en la cadera (como `correctivos_capas.json`) y alargamiento a lo largo de la fibra | captura posteroinferior a 120°, director |
| 2.5 | Post-procesos de la web sin pasar: `musPost`, `latHug`, `kneePush` | `movimiento.js` / material | comparar con la web y llevar lo que falte | capturas de los mismos rangos en web y Unreal |
| 2.6 | Dedos de mano y pie con movimiento | rig (27 articulaciones, 5 bits por hueco) | ampliar el rig o un segundo juego de pesos para los dedos | flexión de dedos en captura, palma y tendones continuos |
| 2.7 | Comprobar la aponeurosis palmar con la muñeca y los dedos en movimiento | capturas | `rom muneca …`, y dedos cuando existan | sin roturas |

### M3 · Musculación, ejercicios y pruebas
| # | Pendiente | Dónde | Cómo | Terminado cuando |
|---|---|---|---|---|
| 3.1 | Pruebas ortopédicas con postura | `ejercicios.json` (fuente «ct»), `movimiento.js` | hornear las de `CTESTS` como ejercicios; las de paciente tumbado necesitan la raíz del cuerpo acostada (`lie:1` en la web) | cada prueba con captura de su postura |
| 3.2 | Texto español erróneo («restricciones de abducción» tras prótesis de cadera: es la aducción) | web (`index.html`, `EJ_TXT`) | **rama aparte con permiso**; después traducciones | texto corregido en los 5 idiomas |

### M4 · Fisiología (Sprint 3)
| # | Pendiente | Dónde | Cómo | Terminado cuando |
|---|---|---|---|---|
| 4.1 | Motor común de talleres (reproducir, línea de tiempo, paso a paso, velocidad, un parámetro) | C++ / Slate | módulo propio; Niagara activado (decisión del usuario) | un taller funcionando de punta a punta |
| 4.2 | Cinco talleres: conducción cardíaca + ECG, circulación con SatO₂, intercambio alveolocapilar, nefrona, sinapsis | Blender (escenas microscópicas), Niagara | como el acino de la web, sin primitivas | capturas de cada taller, director |

### M5 · Diccionario, examen y entrega (Sprints 4–5)
| # | Pendiente | Dónde | Cómo | Terminado cuando |
|---|---|---|---|---|
| 5.1 | Examen de identificación en 3D, repaso espaciado y progreso local | C++ / Slate | sin servidor ni cuentas (regla del usuario) | examen completo en captura |
| 5.2 | ECOE, ASIA y perfil de movilidad | C++ / Slate, datos de la web | migrar desde `index.html` | capturas |
| 5.3 | Cinta de suelo y gráficas de la marcha | C++ / Slate | `GAIT_K`, `GN` de la web | capturas de la marcha |
| 5.4 | Empaquetado e instalador para Windows | Unreal | medir rendimiento (`stat unit`, `stat gpu`) antes | instalador que arranca sin conexión |
| 5.5 | Llevar las correcciones de Unreal a la web | rama aparte | **con permiso** | — |

## 4. Necesita permiso del usuario
- Instalar `graphify` en Python 3.12 desde `X:\proyectos claude\_graphify\wheels` (hoy no se actualiza el grafo).
- Borrar copias: `data/hoja_rotulos.png`, `X:\tmp\corr_ref.*`, `X:\tmp\muscular_*_antes_*.glb`,
  `unreal/CorpusAtlas/Importar/antes_correctivos_cuadro0/`.
- Descargar riñón (BodyParts3D) y oído interno (NIH 3D).
- Corregir textos de la web en rama aparte.

## 5. Solo lo puede hacer el usuario
- Probar en su PC: ratón real (clic y doble clic con la cámara descentrada, menús, Tab) y si el filtro de visión de color
  tiñe también el modelo 3D.
- Revisión profesional (anatomista o fisioterapeuta) de todo lo marcado como pendiente de revisión.
- Borrar `C:\Claude_Vision_OLD`.
