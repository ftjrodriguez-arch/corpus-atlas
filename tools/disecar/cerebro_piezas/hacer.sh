# Rehace todas las piezas del cerebro (≈6 min de CPU). Antes: volcar encefalo.glb, neuro_k.glb, m2/nervioso_central y m2/endocrino a trab/ (ver ESTADO.md)
cd /x/tmp/corpus-v173/DISECAR/mallas_cerebro; PY=/x/tmp/venv_b23/Scripts/python.exe; export PYTHONIOENCODING=utf8
case "$1" in
 1) $PY hipotalamo.py && $PY hipofisis_vias.py && $PY calloso.py;;
 2) $PY cbl_campo.py;;
 3) $PY cbl_arbol.py && $PY cerebelo.py dentro;;
 4) $PY cerebelo.py blanca && $PY cerebelo.py lob && $PY secciones.py X:/corpus-web-tr-a/disecar/modelos/cerebelo_cortes.png;;
 5) bash pasa.sh;;  # GLB de piezas y modelo de la app
 6) node /x/corpus-web-tr-a/tools/trailers/vuelca.js X:/tmp/corpus-v173/DISECAR/mallas_cerebro/cerebro_piezas.glb X:/tmp/corpus-v173/DISECAR/mallas_cerebro/trab/final && $PY medidas.py;;
esac
