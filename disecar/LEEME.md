# Disecar: explorar un órgano pieza a pieza

`disecar/index.html?o=<id>&lang=es|en&tema=oscuro|claro[&embed=1]`. Lo común está en `motor.js`; cada órgano es solo datos:

| Archivo | Qué lleva |
|---|---|
| `<id>.js` | Llamada a `DIS.organo({…})`: piezas, grupos, separación, aberturas, animaciones. La lista de campos está en la cabecera de `motor.js`; el ejemplo es `corazon.js` |
| `<id>.json` | Fichas con cita, generadas con `node tools/disecar/fichas.js <fichas> <mapa> <salida>` |
| `modelos/` | Mallas propias (GLB con Draco). Si ya hay un modelo en `data/` o `trailers/modelos/`, se usa ese |

## Añadir un órgano
1. **Mallas:** una por pieza, en metros y en las coordenadas del atlas. Las macizas (`solido:1`) tienen que ser cerradas y con las caras hacia fuera, o el corte se verá hueco. Si hay que separar algo, se hace con un guion como `tools/disecar/corazon.py`.
2. **Datos:** copiar `corazon.js`, cambiar piezas y grupos y dar a cada pieza su `sep` (metros con «Separar» al máximo). `aberturas`, `funciona` y `enlaces` son opcionales.
3. **Fichas:** escribir el mapa pieza → ficha (`tools/disecar/mapa_<id>.json`) y generar el JSON.
4. **En la app:** una tarjeta en `src/70w-disecar.js` (y en `DSC_IR` las escenas a las que enlace), la miniatura `img/explorar/disecar_<id>.webp` (320×200) en `sw.js`, los archivos nuevos en `BG_FILES` (`src/51…`) y, si tiene tráiler, su línea en la tabla `dsc` de `trailers/motor.js`.
5. Montar con `node tools/fuente.js montar`.

Al elegir una pieza en la lista, `D.ensena` la deja siempre a la vista: quita el corte o la abertura que la esconden, lleva la cámara a su `exCam` y deja casi transparentes las que la tapan (`p.auto`, hasta la siguiente elección).
Lo que se cierra o se mueve de sitio (valvas, cuerdas) lleva su segunda posición en el atributo `_b` del GLB. Para rehacer el corazón: órdenes en la cabecera de `tools/disecar/corazon.py`.

## Neurona y sinapsis
`sinapsis.js` tiene varias escenas (`variantes`; se abre una con `?v=<id>`). Las mallas salen de `tools/disecar/sinapsis.py` (campos de distancia y Blender; orden en su cabecera, con el nombre de una escena se rehace solo esa). Las piezas repetidas van una vez en el GLB y su lista de sitios en `modelos/sinapsis_rep.json`. Fichas: `tools/disecar/fichas_sinapsis.json` y `mapa_sinapsis.json`.

«Funciona» de la sinapsis: `senal`, `potencial` (modelo de Hodgkin y Huxley; compuertas y gráfica leen la misma curva), `conduccion`, `ciclo` y `transmisores` (datos y citas en `TR`). Los iones y moléculas son puntos que se recalculan en cada fotograma (`PU`); las copias de una pieza repetida se mueven con `mueve`. En un modo, `repite:1` repite el paso elegido y `tras(D,el,paso)` completa el panel. Los nombres van fuera del dibujo: `fueraTel` (teléfono, dos columnas arriba y dos abajo) y `fueraCa` (canales de la membrana); en los demás pasos, `tl:[lado, píxeles]` en un rótulo elige su sitio en el teléfono.

Con `?qa` el lienzo se puede copiar (para hacer miniaturas). Desde la consola: `DIS.abre('id')`, `DIS.separa(0–1)`, `DIS.vista(giro, altura)`, `DIS.elige(['id'])`, `DIS.fun(n)`.

## Riñón
`rinon.js` tiene tres escenas: `ri` (el riñón), `si` (los dos en su sitio) y `ne` (la nefrona). Las mallas salen de `tools/disecar/rinon.py` (orden en su cabecera; `r`, `s` o `n` rehacen una sola escena, menos de un minuto cada una): forma exterior del HRA e interior propio repartido con campos de distancia, sin usar el riñón de Z-Anatomy. `modelos/rinon_lin.json` guarda los recorridos que siguen las bolitas de «Funciona». Los vecinos vienen de `trailers/modelos/rinones_cuerpo.glb`. Fichas: `fichas_rinon.json` y `mapa_rinon.json`.

## Pulmones
`pulmones.js` tiene tres escenas: `pu` (los pulmones), `ac` (el acino) y `me` (la membrana respiratoria). Mallas: `tools/disecar/pulmones.py` (orden y etapas en su cabecera; `pulmones_micro.py` lleva las dos escenas al microscopio). Lóbulos y ejes de bronquios y vasos, del atlas (`trailers/modelos/torax.glb`, de donde vienen también costillas y vértebras); las ramas finas, los segmentos, la pleura y lo microscópico son modelado propio.
Los vasos y bronquios van dentro de lóbulos y segmentos macizos, que llevan tallado el hueco de cada uno: así el corte solo enseña lo que atraviesa. La respiración es el campo `trDef` (la caja lleva el atributo `aC`). Fichas: `fichas_pulmones.json` y `mapa_pulmones.json`.

## Hígado y páncreas
`higado.js` tiene cuatro escenas: `hi` (el hígado), `pa` (el páncreas en el duodeno), `lo` (el lobulillo hepático) y `ac` (acinos e islote). Mallas: `tools/disecar/higado.py` por etapas (`ejes`, `vasos`, `higado`, `pancreas`, `glb`; orden en su cabecera) e `higado_micro.py` (`lobulillo`, `acino`). El contorno del hígado, la vesícula, el páncreas, el bazo y los ejes de los vasos grandes son del atlas (`higado_piezas/atlas.npz`, Z-Anatomy); los segmentos, las ramas finas, los conductos, las papilas y lo microscópico son modelado propio. Los árboles de vasos crecen solos (`brota`): puntas repartidas dentro de cada territorio y calibre según la ley de Murray; la arteria y la bilis acompañan a la porta (`acompana`). Al microscopio, la pieza elegida se tiñe de amarillo limón (`uGl` se cambia en `higado.js`; el motor no se toca).
Las venas hepáticas siguen los límites entre segmentos y la porta va por dentro de cada uno; lóbulos y segmentos llevan tallado el hueco de los vasos. Los ligamentos se apoyan en la piel sin meterse: si se hunden, asoman por la tapa de un corte. `modelos/higado_lin.json` guarda los recorridos de las bolitas. La vesícula se contrae con `trDef` (`uC`). Fichas: `fichas_higado.json` y `mapa_higado.json`.

## Intestinos
`intestinos.js` tiene cuatro escenas: `in` (los intestinos), `pa` (la pared), `vi` (la vellosidad) y `mi` (la microbiota). Las mallas salen de `tools/disecar/intestinos.py` (etapas `asas tubos vasos meso vecinos`) e `intestinos_micro.py` (`pared vello biota`); `glb` lo junta todo en `modelos/intestinos.glb` y `modelos/intestinos_lin.json` (recorridos y sitios de las piezas repetidas). El eje del colon y del duodeno es el del atlas, apartado de huesos, riñones y grandes vasos; las asas crecen desde el recorrido del atlas sin tocarse (2,6 m, declarado en pantalla). Cada punto de los tubos lleva `_ax` (vector al eje) y `_u` (sitio a lo largo; el colon suma 2): con eso `trDef` hace la segmentación, el peristaltismo y las haustras. Fichas: `fichas_intestinos.json` y `mapa_intestinos.json`.

## Esófago y estómago
`estomago.js` tiene cuatro escenas: `es` (esófago y estómago), `ca` (el estómago por capas), `pa` (la pared) y `gl` (la glándula gástrica, con una célula parietal ampliada). Mallas: `tools/disecar/estomago.py` por etapas (`organo capas vasos omentos vecinos pared glandula glb`; orden en su cabecera) y `estomago_micro.py` (la pared y la glándula) → `modelos/estomago.glb` y `estomago_lin.json` (ejes y sitios, en mm). El trayecto, el diafragma y los vecinos salen del atlas (`estomago_piezas/atlas.npz`, Z-Anatomy); la forma del estómago, sus capas y pliegues, los vasos, los nervios y lo microscópico son modelado propio.
Cada punto del tubo lleva `_ax` (vector al eje) y `_u` (estómago 0–1, esófago 2–3): `trDef` hace el bolo, las ondas, el píloro y la hernia. En las células de la glándula, `_ax` lleva al centro de la célula y `_u` = 10 + distancia a la erosión (mm/100): `uEr` las encoge. En `k_lon`, `k_cir` y `k_obl` el color del vértice guarda la dirección de las fibras y `FIB` las pinta. Fichas: `fichas_estomago.json` y `mapa_estomago.json`. Citas cotejadas el 2026-12-25 con OpenStax 23.1, 23.3 y 23.4 y el Manual MSD; lo que no tiene fuente lleva `rev:1` y «por revisar».
La hernia usa además `_h` (mm a lo largo de la curva `her` de `estomago_lin.json`); el diafragma lleva `_u` = 5 y se abre con ella, el moco `_u` = 7 (adelgaza con `uMo`) y `_p` es el alto de cada pliegue (se aplana con `uLl`). Si se cambia `trDef`, cambiar igual `hest`/`hdia` en `estomago.py`. La submucosa de la pared va tallada alrededor de vasos y plexo: un sólido con piezas dentro necesita su hueco o la tapa del corte se transparenta. El letrero de la glándula (`glosa`) se calcula según el lado desde el que se mira. En `motor.js`, `matSombra` redefine `clone`: three clona ese material y perdía la deformación.

## El cerebro
`tools/disecar/cerebro.py` (`giros`, de 3 a 5 minutos, y `resto`) genera `modelos/cerebro.glb` a partir de los modelos de los tráileres y de `tools/disecar/cerebro_piezas/`. La corteza se reparte en 25 piezas por lado; el hemisferio izquierdo es el derecho reflejado. Los límites entre giros son aproximados. Las piezas dobles comparten ficha con `f`. Para un órgano con muchas piezas sirven `muestra`, `fan` y `mueve` en las aberturas, `colores` (botón y leyenda) y `cerca` (distancia mínima al acercarse).

El corte de lado pinta además el cerebelo con `modelos/cerebelo_volumen.png` (`cerebro_volumen/6_cerebelo.py`; sus medidas van en `CBV` de `cerebro.js`) y, a menos de 1,2 mm de la línea media, enseña lo mismo que «Cara medial» (`medio()`). La bifurcación carotídea y la cerebral anterior se funden y se reparten en `circulo()` de `cerebro.py`; la comunicante anterior es solo el puente, y en «Arterias» se retira el extremo posterior del giro recto (`parte()`) para que se vea.

La partición de la corteza sale de `tools/disecar/cerebro_volumen/` (1 a 5): el encéfalo se reparte en celdas de 0,5 mm con una etiqueta cada una, sin huecos, y de ahí salen los giros, la sustancia blanca (`giros2.npz`, que lee `cerebro.py resto`) y `modelos/cerebro_volumen.png` (0,6 mm). El corte libre se pinta con ese volumen y el toque responde con la misma cuenta; si se regenera, hay que copiar `volumen.json` en `VOL` de `cerebro.js`. Los dos cortes fijos del cerebelo usan `modelos/cerebelo_cortes.png` (`cerebro_piezas/secciones.py`): el árbol blanco es un dibujo esquemático dentro del contorno del atlas. `node tools/disecar/prueba_toque.js` comprueba en doce vistas cortadas que la pieza que responde es la que pinta el píxel.

Fichas: `node tools/disecar/fichas.js tools/disecar/fichas_giros.json,<las anteriores> tools/disecar/mapa_cerebro.json disecar/cerebro.json` (los giros, uno a uno, en `fichas_giros.json`). `NOMB` dice qué nombres salen en cada vista.

## La columna
`tools/disecar/columna.py mallas` → Blender con `columna_bl.py` (parte L4 por planos) → `columna.py junta` → `trailers/empaqueta.js` generan `modelos/columna.glb` y `columna_datos.json`. Los huesos son los del atlas, alisados. Discos, saco, raíces y hernia se construyen en `columna.js` con esos datos para poder deformarlos; el espesor de las plataformas, el número de láminas del anillo y las formas de la hernia son modelado propio, por revisar.
Hueso: `lum_X` (cortical), `lum_eX` (esponjosa) y `lum_tL4…` (tapas entre piezas); el color del corte lo ponen los materiales `ESP` y `TAP`. El conducto de S1 no existe en el sacro del atlas: lo abre `columna_bl.py` (`conducto`) siguiendo el recorrido de la raíz, por eso su ficha va por revisar. `lum_saco` es el saco con las vainas en una sola superficie.
`variantes` son las escenas (`lum`, `vert`, `disco`); cada pieza dice en `va` en cuáles sale. Pruebas: `DIS.columna.pon()`, `DIS.columna.hernia({niv,dir,tam,lado})` y `DIS.columna.cam(v)`. Para la cervical y la torácica se añade una entrada en `ESC` de `columna.py`.
Hernia: núcleo, material de la fisura y cabeza son **una sola malla** (`nucleo` → `dedo`); así el corte la pinta maciza. `corrige()` la mide una vez por combinación contra hueso, disco y raíz, saca lo que se solape y acerca la raíz hasta que se tocan; `alturas()/apoya()` apoyan encima ligamento, saco y cola. Las raíces y los ganglios vienen del GLB (`columna.py nervios`), y los ligamentos de detrás traen en `_q` cuánto siguen a cada vértebra. `vista0()` elige la vista al abrir y `foco()` encuadra hernia y raíz en la zona libre. Una variante puede llevar `centro:[piezas]`: por ahí empieza «Cortar».
Fichas: `node tools/disecar/fichas.js tools/disecar/fichas_columna.json tools/disecar/mapa_columna.json disecar/columna.json`.
