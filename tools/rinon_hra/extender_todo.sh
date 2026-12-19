#!/bin/bash
# Pone el riñón HRA en las mallas del atlas (quita el antiguo) y alarga hasta el hilio nuevo los troncos renales y el uréter en todos
# los txt que los llevan. Parte siempre de los archivos originales (git checkout), así que se puede repetir. Uso: NM=... T=TRABAJO bash tools/rinon_hra/extender_todo.sh
set -e
# SOLO=f rehace solo los txt del cuerpo de mujer (el ajuste es determinista con semilla; el del hombre no se toca). BASE = commit anterior al riñón HRA.
BASE=${BASE:-780aa92}
if [ "$SOLO" = f ]; then
  git checkout $BASE -- m2/arterial__f.txt m2/venoso__f.txt m2/urinario__f.txt
  node tools/rinon_hra/reserva.js m2/urinario__f.txt $T/rinon_plano_f.glb
else
  git checkout $BASE -- m2/arterial.txt m2/venoso.txt m2/arterial__f.txt m2/venoso__f.txt m2/urinario.txt m2/urinario__f.txt hr/tronco_nv.txt
  node tools/rinon_hra/quitar_glb.js hr/tronco_nv.txt
  node tools/rinon_hra/reserva.js m2/urinario.txt $T/rinon_reserva.glb; node tools/rinon_hra/reserva.js m2/urinario__f.txt $T/rinon_plano_f.glb
fi
PY=${PY:-python}
un() { # archivo ids plano
  node tools/rinon_hra/malla_txt.js extraer $1 $2 $T/x_in.json >/dev/null
  $PY -I tools/rinon_hra/estender.py $T/x_in.json $T/x_out.json $3
  node tools/rinon_hra/malla_txt.js aplicar $1 $T/x_out.json >/dev/null
}
H=$T/rinon_plano.glb; M=$T/rinon_plano_f.glb
if [ "$SOLO" != f ]; then
echo "# arterial (hombre)"; un m2/arterial.txt n2171,n2172 $H
echo "# venoso (hombre)"; un m2/venoso.txt n2591,n2593 $H
echo "# uréteres (hombre)"; un m2/urinario.txt n3557,n3558 $H
echo "# alta resolución del tronco (hombre)"; un hr/tronco_nv.txt n2171,n2172,n2591,n2593,n3557,n3558 $H
fi
echo "# arterial (mujer)"; un m2/arterial__f.txt n2171 $M
echo "# venoso (mujer)"; un m2/venoso__f.txt n2591,n2593 $M
echo "# uréteres (mujer)"; un m2/urinario__f.txt n3557,n3558 $M
