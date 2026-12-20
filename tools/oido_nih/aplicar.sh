#!/bin/bash
# Pone el oído interno del NIH en el atlas y quita las mallas antiguas (Dundee, licencia no comercial) de m2/ y hr/.
# Parte de los archivos originales (BASE = commit anterior al cambio), así que se puede repetir.
# Uso: NM=<node_modules> T=TRABAJO bash tools/oido_nih/aplicar.sh    (antes: construir.py)
set -e
BASE=${BASE:-f4ccf46}
git checkout $BASE -- m2/nervioso_central.txt hr/cabeza_nv.txt
node tools/rinon_hra/draco.js $T/oido_plano.glb data/oido_nih.glb
node tools/rinon_hra/reserva.js m2/nervioso_central.txt $T/oido_reserva.glb n3283,n3284,n3285,n3286
node tools/rinon_hra/quitar_glb.js hr/cabeza_nv.txt n3283,n3284,n3285,n3286
