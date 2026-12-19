#!/bin/bash
# B3.2: ligamento poplíteo arqueado en Y (n1284 derecho, n1295 izquierdo) en m2/articular.txt (los dos cuerpos lo comparten) y hr/inferior_loc.txt.
# Parte de las mallas originales (git checkout BASE): se puede repetir. Uso: NM=<node_modules> T=CARPETA PY=python bash tools/b3/corregir_arqueado.sh
set -e
BASE=${BASE:-ed6e7d0}; PY=${PY:-python}; mkdir -p $T; : > $T/informe_arqueado.txt
git checkout $BASE -- m2/articular.txt hr/inferior_loc.txt
ex() { node tools/rinon_hra/malla_txt.js extraer $1 $2 $3 >/dev/null; }
# m2
ex m2/articular.txt n1276,n1287,n1282,n1293 $T/a_art.json; ex m2/oseo.txt n152,n154,n155,n267,n269,n270 $T/a_oseo.json; ex m2/muscular.txt n1877,n1881 $T/a_mus.json
$PY -I tools/b3/superficies.py $T/a_sR.json n1276 n1877 n155 n152 n154 n1282 $T/a_art.json $T/a_oseo.json $T/a_mus.json
$PY -I tools/b3/superficies.py $T/a_sL.json n1287 n1881 n270 n267 n269 n1293 $T/a_art.json $T/a_oseo.json $T/a_mus.json
echo "## m2 (paso 2,0 mm)" | tee -a $T/informe_arqueado.txt
$PY -I tools/b3/lig_arqueado.py $T/a_sR.json $T/a_R.json R 2.0 | tee -a $T/informe_arqueado.txt
$PY -I tools/b3/lig_arqueado.py $T/a_sL.json $T/a_L.json L 2.0 | tee -a $T/informe_arqueado.txt
$PY -I tools/b3/unir.py $T/a_out.json n1284=$T/a_R.json n1295=$T/a_L.json
node tools/rinon_hra/malla_txt.js aplicar m2/articular.txt $T/a_out.json
# hr
ex hr/inferior_loc.txt n152,n154,n155,n267,n269,n270,n1276,n1287,n1877,n1881,n1282,n1293 $T/h_s.json
$PY -I tools/b3/superficies.py $T/h_sR.json n1276 n1877 n155 n152 n154 n1282 $T/h_s.json
$PY -I tools/b3/superficies.py $T/h_sL.json n1287 n1881 n270 n267 n269 n1293 $T/h_s.json
echo "## hr (paso 1,2 mm)" | tee -a $T/informe_arqueado.txt
$PY -I tools/b3/lig_arqueado.py $T/h_sR.json $T/h_R.json R 1.2 | tee -a $T/informe_arqueado.txt
$PY -I tools/b3/lig_arqueado.py $T/h_sL.json $T/h_L.json L 1.2 | tee -a $T/informe_arqueado.txt
$PY -I tools/b3/unir.py $T/h_out.json n1284=$T/h_R.json n1295=$T/h_L.json
node tools/rinon_hra/malla_txt.js aplicar hr/inferior_loc.txt $T/h_out.json
