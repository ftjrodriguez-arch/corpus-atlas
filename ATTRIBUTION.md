# Atribución · Attribution

## Modelo masculino · Male model
- **Z-Anatomy** — *Models of human anatomy*, CC BY-SA 4.0. https://github.com/Z-Anatomy/Models-of-human-anatomy
- Derivado de **BodyParts3D**, © The Database Center for Life Science (DBCLS), licenciado por CC Atribución-CompartirIgual 2.1 Japón (versiones posteriores de BodyParts3D: CC BY 4.0). https://dbarchive.biosciencedbc.jp/en/bodyparts3d/
- Z-Anatomy declara además estos modelos «usados como referencia / incluidos y adaptados» (texto de su Readme, consultado el 2026-11-20): «Brainder» y «White matter» (University of Washington); «Cranial Nerves and Foramina», University of Dundee, CAHID, CC BY 4.0; «Anatomy of the Inner Ear», University of Dundee School of Medicine, **CC BY-NC-SA 4.0**; «Kidney», Lissie Cowley, **CC BY-NC 4.0**. Z-Anatomy no indica qué mallas concretas proceden de cada uno. Corpus es gratuito y sin publicidad; quien reutilice las piezas del oído interno o del riñón con fines comerciales debe comprobar antes su origen.
- Nombres en español y latín: Terminologia Anatomica (FIPAT), vía la tabla TA2 incluida en Z-Anatomy.

## Modelo femenino · Female model
- **HuBMAP Human Reference Atlas — 3D Reference Object Library**, *Visible Human Female, VH_F_United v1.3*, CC BY 4.0.
- **HuBMAP Human Reference Atlas** — Browne K., Schlehlein H. (2024). *3D Reference Organ for Heart, Male v1.3* (doi:10.48539/HBM564.WKNG.249) y *3D Reference Organ for Blood Vasculature, Male v1.3* (doi:10.48539/HBM473.XTPP.725), CC BY 4.0, datos del Visible Human Project (NLM). Usados para el corazón y los grandes vasos del tórax (`data/heart_hra.glb`): extraídos, recortados, tapados y registrados al atlas.
  https://github.com/hubmapconsortium/ccf-3d-reference-object-library · https://humanatlas.io
  Basado en el conjunto de datos *Visible Human Project®* de la U.S. National Library of Medicine.
  Placenta y modelo de ganglio linfático de Yao excluidos.
- **HuBMAP Human Reference Atlas — 3D Reference Object Library**, *Visible Human Male v1.4*: 3D Reference Organs for Eye (left, right), Trachea and Palatine Tonsil (left, right), CC BY 4.0. Usados desde v169 para el ojo, los cartílagos traqueales y las tonsilas palatinas (`data/hra14.glb`).

## Edición Unreal: piezas sustituidas · Unreal edition: replaced parts
- **Oído interno** (vestíbulo con los conductos semicirculares y cóclea, ambos lados): **NIH 3D**, *Cochlea and vestibular system from MRI data* (entrada 3DPX-002432, autor nevitdilmen, archivo «Cochlea and semicircular canals.stl»), licencia CC BY 4.0. https://3d.nih.gov/entries/3DPX-002432 — Sustituye en la edición Unreal a las mallas de Z-Anatomy, que Z-Anatomy declara procedentes del «Anatomy of the Inner Ear» de Dundee (CC BY-NC-SA). Adaptación: encaje por semejanza (escala uniforme e ICP) sobre el oído de Z-Anatomy, reparto en cóclea y vestíbulo, y espejo para el lado izquierdo (`tools/unreal/oido_nih.js`).
- **Riñón**: comprobado el 2026-11-23 que la superficie del riñón de Z-Anatomy es la de **BodyParts3D** (FMA7204 y FMA7205; encaje exacto, 0,0 mm), con licencia libre; no procede del modelo de Cowley. Las piezas renales internas (pelvis renal, arterias y venas intrarrenales) no existen en BodyParts3D ni en HuBMAP HRA: son las candidatas a proceder del «Kidney» de Lissie Cowley (CC BY-NC 4.0), y siguen declaradas. Los OBJ de BodyParts3D usados en la comprobación están en `tools/unreal/bp3d/` («BodyParts3D, © The Database Center for Life Science licensed under CC Attribution 4.0 International»; el encabezado de los OBJ cita aún la licencia anterior, CC BY-SA 2.1 Japón).

## Embriones · Embryos
- **NIH 3D**, *Carnegie Human Embryo Stage 12, 14, 16, 18, 20 y 23* (entradas 3DPX-016955, 016954, 016953, 016952, 016951 y 016950), Kristen Browne, a partir de la segmentación de los embriones del *Virtual Human Embryo Project*; licencia CC BY. https://3d.nih.gov
  Cambios: reducción de triángulos, orientación común de perfil, tamaño normalizado (la app los escala a la longitud vértex-cóccix media de cada estadio) y compresión Draco (`micro/embrion.glb`).

## Adaptaciones realizadas por Corpus · Adaptations
- Extracción de las mallas del archivo `Startup.blend` de Z-Anatomy con un lector propio (sin Blender), aplicación de modificadores espejo y gancho.
- Subdivisión de Loop en las estructuras que el atlas define con superficie de subdivisión y en los huesos.
- Reducción de mallas por agrupamiento de vértices para la versión ligera; mallas originales en `hr/`.
- Atributos por vértice calculados para Corpus: oclusión ambiental, tendón/aponeurosis y cartílago articular.
- Compresión Draco (KHR_draco_mesh_compression) y codificación base64.
- Modelo femenino: realineado al sistema de coordenadas del atlas masculino (traslación), reducido y comprimido; pelvis ósea masculina deformada (thin-plate spline) con las medidas de la pelvis del Visible Human Female.
- Piezas de HRA v1.4 (v169): reducidas, y ajustadas al cuerpo de Corpus con una semejanza por ojo (esclera sobre esclera), una deformación de tubo sobre la tráquea para los cartílagos y una semejanza centrada para las tonsilas; detalle por pieza en `tools/hra14/registro.json`.
- Músculos modelados en Blender para Corpus (v140, v141 y v143: músculos de la lengua y del paladar, del oído medio, del periné, auriculares, subcostales, escaleno mínimo y otros), CC BY-SA 4.0.

## Contenido redactado para Corpus · Original content (CC BY-SA 4.0)
- Fichas clínicas, glosario, lecciones guiadas con objetivos y exámenes, casos y razonamiento clínico, kinesiología y biomecánica
  (preguntas, explicaciones y distractores), biblioteca de ejercicios, variantes anatómicas, escenas de ergonomía y nombres en español,
  inglés, portugués, francés y alemán.
- Las cifras citadas en esos textos proceden de la literatura científica indicada en cada uno (p. ej. Bergman's Encyclopedia of Human
  Anatomic Variation para las variantes; Nachemson y Wilke para la presión intradiscal); los hechos no tienen derechos de autor y los textos son propios.

## Datos · Data
- **CDC Normal Joint Range of Motion Study** (Soucie JM et al., *Haemophilia* 2011;17:500-7): rangos articulares por edad y sexo. Obra del Gobierno de EE. UU., dominio público. https://www.cdc.gov/ncbddd/jointrom/

## Software y tipografías · Software and fonts
- three.js r147 (MIT), decodificador Draco de Google (Apache 2.0) y tipografías Spectral, Public Sans y JetBrains Mono (SIL OFL 1.1), incluidos en la app: ver `THIRD_PARTY_LICENSES.md`.
- Edición Unreal: tipografía **Inter** de Rasmus Andersson (https://github.com/rsms/inter, SIL Open Font License 1.1), pesos Regular, SemiBold y Bold sin modificar, en `unreal/CorpusAtlas/Content/Slate/Fuentes/` junto con su archivo de licencia. Si faltan los TTF, la interfaz usa la fuente por defecto de Unreal.

## Privacidad · Privacy
- Sin cuentas ni servidor propio: el progreso se guarda solo en el dispositivo de cada persona.
- Recuento anónimo de visitas con GoatCounter (sin cookies ni datos personales), solo en el sitio público.
- **Marcha normal (v163)**: curvas por % del ciclo calculadas a partir de Fukuchi C.A., Fukuchi R.K., Duarte M. (2018), *A public dataset of overground and treadmill walking kinematics and kinetics in healthy individuals*, PeerJ 6:e4640 (CC BY 4.0); Schreiber C., Moissenet F. (2019), *A multimodal dataset of human gait at different walking speeds established on injury-free adult participants*, Scientific Data 6:111 (CC BY 4.0); Lencioni T. et al. (2019), *Human kinematic, kinetic and EMG data during different walking and stair ascending and descending tasks*, Scientific Data 6:309 (CC0). Se usan las medias de los ángulos, la fuerza de reacción del suelo, el centro de masas, el balanceo de los brazos y los intervalos de EMG.
- **Acino pulmonar 3D (v164)**: modelo generado por código para Corpus (sin mallas de terceros), con medidas tomadas de Weibel E.R. (*Morphometry of the Human Lung*, 1963; *The Pathway for Oxygen*, 1984), Haefeli-Bleuer B., Weibel E.R. (1988) *Anat Rec* 220:401–414, Ochs M. et al. (2004) *Am J Respir Crit Care Med* 169:120–124 y Gehr P. et al. (1978) *Respir Physiol* 32:121–140.
