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

Con `?qa` el lienzo se puede copiar (para hacer miniaturas). Desde la consola: `DIS.abre('id')`, `DIS.separa(0–1)`, `DIS.vista(giro, altura)`, `DIS.elige(['id'])`, `DIS.fun(n)`.

## El cerebro
`tools/disecar/cerebro.py` (`giros`, de 3 a 5 minutos, y `resto`) genera `modelos/cerebro.glb` a partir de los modelos de los tráileres y de `tools/disecar/cerebro_piezas/`. La corteza se reparte en 24 giros por lado; el hemisferio izquierdo es el derecho reflejado. Los límites entre giros son aproximados. Las piezas dobles comparten ficha con `f`. Para un órgano con muchas piezas sirven `muestra`, `fan` y `mueve` en las aberturas, `colores` (botón y leyenda) y `cerca` (distancia mínima al acercarse).
