# Atribución · Attribution

## Modelo masculino · Male model
- **Z-Anatomy** — *Models of human anatomy*, CC BY-SA 4.0. https://github.com/Z-Anatomy/Models-of-human-anatomy
- Derivado de **BodyParts3D**, © The Database Center for Life Science (DBCLS), licenciado por CC Atribución-CompartirIgual 2.1 Japón (versiones posteriores de BodyParts3D: CC BY 4.0). https://dbarchive.biosciencedbc.jp/en/bodyparts3d/
- Z-Anatomy declara además estos modelos «usados como referencia / incluidos y adaptados» (texto de su Readme, consultado el 2026-11-20): «Brainder» y «White matter» (University of Washington); «Cranial Nerves and Foramina», University of Dundee, CAHID, CC BY 4.0; «Anatomy of the Inner Ear», University of Dundee School of Medicine, **CC BY-NC-SA 4.0**; «Kidney», Lissie Cowley, CC BY-NC 4.0. Los dos modelos de licencia no comercial están sustituidos: Corpus ya no distribuye las mallas antiguas del riñón (ver el riñón HRA más abajo) ni las de la cóclea y el vestíbulo (ver el oído interno del NIH 3D más abajo). Z-Anatomy no indica qué mallas concretas procedían de cada uno.
- Nombres en español y latín: Terminologia Anatomica (FIPAT), vía la tabla TA2 incluida en Z-Anatomy.

## Modelo femenino · Female model
- **HuBMAP Human Reference Atlas — 3D Reference Object Library**, *Visible Human Female, VH_F_United v1.3*, CC BY 4.0.
- **HuBMAP Human Reference Atlas** — Browne K., Schlehlein H. (2024). *3D Reference Organ for Heart, Male v1.3* (doi:10.48539/HBM564.WKNG.249) y *3D Reference Organ for Blood Vasculature, Male v1.3* (doi:10.48539/HBM473.XTPP.725), CC BY 4.0, datos del Visible Human Project (NLM). Usados para el corazón y los grandes vasos del tórax (`data/heart_hra.glb`): extraídos, recortados, tapados y registrados al atlas.
  https://github.com/hubmapconsortium/ccf-3d-reference-object-library · https://humanatlas.io
  Basado en el conjunto de datos *Visible Human Project®* de la U.S. National Library of Medicine.
  Placenta y modelo de ganglio linfático de Yao excluidos.
- **HuBMAP Human Reference Atlas — 3D Reference Object Library**, *Visible Human Male v1.4*: 3D Reference Organs for Eye (left, right), Trachea and Palatine Tonsil (left, right), CC BY 4.0. Usados desde v169 para el ojo, los cartílagos traqueales y las tonsilas palatinas (`data/hra14.glb`).
- **HuBMAP Human Reference Atlas — 3D Reference Object Library**, *Visible Human Male, Kidney (left, right) v1.2*: cápsula, corteza externa, columnas renales, pirámides, papilas e hilio, CC BY 4.0, datos del Visible Human Project (NLM). *Visible Human Female, Kidney (left, right) v1.2*, ídem. Usados desde B2.3a para el riñón y la pelvis renal de los cuerpos de hombre y de mujer y para las piezas nuevas corteza, columnas, pirámides y papilas renales (`data/rinon_hra.glb`, `data/rinon_hra_f.glb` y las mallas de `m2/urinario*.txt`, generados con `tools/rinon_hra/`; también la forma exterior de los riñones de «Disecar», `disecar/modelos/rinon.glb`, con el interior modelado aparte en `tools/disecar/rinon.py`): recortados, simplificados, girados y escalados al cuerpo de Corpus. https://github.com/hubmapconsortium/ccf-3d-reference-object-library · https://humanatlas.io
- **NIH 3D**, *Cochlea and vestibular system* (entrada 3DPX-002432), autor **nevitdilmen**; licencia CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/). https://3d.nih.gov/entries/3DPX-002432. Usado desde B2.3b para el vestíbulo (n3283/n3284) y los tres canales semicirculares nuevos (h46–h51); la cóclea (n3285/n3286) ya no es del NIH (su resonancia la deja fundida en dos masas sin espiral): se modela con `tools/oido_nih/coclea.py` a partir de las medidas de los libros (2,5 vueltas, tubo de 1,5 a 2 mm) y solo toma del NIH su sitio y su eje, en los dos lados y los dos cuerpos (`data/oido_nih.glb` y las mallas ligeras de `m2/nervioso_central.txt`, generados con `tools/oido_nih/`). Cambios: el modelo, una sola pieza, se separa en cóclea, vestíbulo y tres canales; se simplifica y se alisa, se registra (escala, giro y traslación) a la posición del oído del atlas dentro del hueso temporal, se cierran las bocas de cada pieza (cúpula lisa en la boca de la cóclea) y el lado izquierdo es su espejo. Compresión Draco.

## Embriones · Embryos
- **NIH 3D**, *Carnegie Human Embryo Stage 12, 14, 16, 18, 20 y 23* (entradas 3DPX-016955, 016954, 016953, 016952, 016951 y 016950), Kristen Browne, a partir de la segmentación de los embriones del *Virtual Human Embryo Project*; licencia CC BY. https://3d.nih.gov
  Cambios: reducción de triángulos, orientación común de perfil, tamaño normalizado (la app los escala a la longitud máxima media de cada estadio) y compresión Draco (`micro/embrion.glb`).

## Adaptaciones realizadas por Corpus · Adaptations
- Extracción de las mallas del archivo `Startup.blend` de Z-Anatomy con un lector propio (sin Blender), aplicación de modificadores espejo y gancho.
- Subdivisión de Loop en las estructuras que el atlas define con superficie de subdivisión y en los huesos.
- Reducción de mallas por agrupamiento de vértices para la versión ligera; mallas originales en `hr/`.
- Atributos por vértice calculados para Corpus: oclusión ambiental, tendón/aponeurosis y cartílago articular.
- Compresión Draco (KHR_draco_mesh_compression) y codificación base64.
- Modelo femenino: realineado al sistema de coordenadas del atlas masculino (traslación), reducido y comprimido; pelvis ósea masculina deformada (thin-plate spline) con las medidas de la pelvis del Visible Human Female.
- Piezas de HRA v1.4 (v169): reducidas, y ajustadas al cuerpo de Corpus con una semejanza por ojo (esclera sobre esclera), una deformación de tubo sobre la tráquea para los cartílagos (desde v171, separados además hasta 1,6 mm por delante al cargarlos) y una semejanza centrada para las tonsilas; detalle por pieza en `tools/hra14/registro.json`.
- Músculos modelados en Blender para Corpus (v140, v141 y v143: músculos de la lengua y del paladar, del oído medio, del periné, auriculares, subcostales, escaleno mínimo y otros), CC BY-SA 4.0.
- Tráileres (`trailers/modelos/`): copias reducidas, recortadas o recoloreadas de las mismas piezas del atlas (Z-Anatomy, HuBMAP HRA y piezas de Corpus), con la licencia de cada original; los `.bin` guardan esas piezas en varias posturas calculadas por la app. Las escenas microscópicas son esquemas propios. Sonido generado por el propio programa.
- Piezas modeladas o rehechas por Corpus con los guiones de `tools/piezas`, a partir de los huesos, tendones y piel del atlas (pendientes de revisión profesional), CC BY-SA 4.0: palmar corto e interóseos palmares 1.º y 2.º (el 3.º es de Z-Anatomy) , retináculo fibular superior, poleas de los flexores de la mano, placas palmares metacarpofalángicas, ligamento anterolateral de la rodilla y ligamento femoropatelar medial.
- Ligamentos craneocervicales (B7.1: transverso del atlas y fascículos del cruciforme, alares, apical, membrana tectoria y membranas atlantooccipitales), modelados en Blender con `tools/mallas/b71_craneocervicales*.py` sobre el occipital, el atlas y el axis del atlas; disposición según los libros del usuario, medidas sin confirmar y pendientes de revisión profesional, CC BY-SA 4.0.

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

## Privacidad · Privacy
- Sin cuentas ni servidor propio: el progreso se guarda solo en el dispositivo de cada persona.
- Recuento anónimo de visitas con GoatCounter (sin cookies ni datos personales), solo en el sitio público.
- **Marcha normal (v163)**: curvas por % del ciclo calculadas a partir de Fukuchi C.A., Fukuchi R.K., Duarte M. (2018), *A public dataset of overground and treadmill walking kinematics and kinetics in healthy individuals*, PeerJ 6:e4640 (CC BY 4.0); Schreiber C., Moissenet F. (2019), *A multimodal dataset of human gait at different walking speeds established on injury-free adult participants*, Scientific Data 6:111 (CC BY 4.0); Lencioni T. et al. (2019), *Human kinematic, kinetic and EMG data during different walking and stair ascending and descending tasks*, Scientific Data 6:309 (CC0). Se usan las medias de los ángulos, la fuerza de reacción del suelo, el centro de masas, el balanceo de los brazos y los intervalos de EMG.
- **Acino pulmonar 3D (v164)**: modelo generado por código para Corpus (sin mallas de terceros), con medidas tomadas de Weibel E.R. (*Morphometry of the Human Lung*, 1963; *The Pathway for Oxygen*, 1984), Haefeli-Bleuer B., Weibel E.R. (1988) *Anat Rec* 220:401–414, Ochs M. et al. (2004) *Am J Respir Crit Care Med* 169:120–124 y Gehr P. et al. (1978) *Respir Physiol* 32:121–140.
