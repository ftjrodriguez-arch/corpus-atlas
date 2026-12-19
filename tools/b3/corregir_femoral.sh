#!/bin/bash
# B3.1: nervio femoral lateral a la arteria en el triángulo femoral, en m2 (hombre y mujer) y hr. Parte de las mallas originales (git checkout BASE), así que se puede repetir.
# Uso: NM=<node_modules con @gltf-transform y draco3dgltf> T=CARPETA_DE_TRABAJO PY=python bash tools/b3/corregir_femoral.sh
set -e
BASE=${BASE:-ed6e7d0}; PY=${PY:-python}; mkdir -p $T; : > $T/informe_femoral.txt
git checkout $BASE -- m2/nervioso_periferico.txt m2/nervioso_periferico__f.txt hr/tronco_nv.txt
ex() { node tools/rinon_hra/malla_txt.js extraer $1 $2 $3 >/dev/null; }
un() { # etiqueta nervios.txt arterias.txt venas.txt músculos.txt (inguinal y sartorio, iliaco)
  echo "## $1" | tee -a $T/informe_femoral.txt
  ex $2 n3215,n3217 $T/f_n.json; ex $3 n2479,n2481 $T/f_a.json; ex $4 n2652,n2655 $T/f_v.json; ex $5 n1648,n1649 $T/f_g.json; ex $5 n1828,n1829,n1795,n1797 $T/f_m.json
  $PY -I tools/b3/nervio_femoral.py $T/f_n.json $T/f_a.json $T/f_v.json $T/f_g.json $T/f_m.json $T/f_out.json $T/informe_femoral.txt
  node tools/rinon_hra/malla_txt.js aplicar $2 $T/f_out.json
}
un "m2 hombre" m2/nervioso_periferico.txt m2/arterial.txt m2/venoso.txt m2/muscular.txt
un "m2 mujer" m2/nervioso_periferico__f.txt m2/arterial__f.txt m2/venoso__f.txt m2/muscular__f.txt
un "hr (alta resolución)" hr/tronco_nv.txt hr/inferior_nv.txt hr/inferior_nv.txt hr/inferior_loc.txt
