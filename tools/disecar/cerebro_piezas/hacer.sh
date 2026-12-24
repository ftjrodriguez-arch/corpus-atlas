# Rehace todas las piezas del cerebro (≈3 min de CPU). Antes: volcar encefalo.glb, neuro_k.glb, m2/nervioso_central y m2/endocrino a trab/ (ver ESTADO.md)
cd /x/tmp/corpus-v173/DISECAR/mallas_cerebro; PY=/x/tmp/venv_b23/Scripts/python.exe
case "$1" in
 1) $PY hipotalamo.py && $PY hipofisis_vias.py && $PY calloso.py;;
 2) $PY cerebelo.py lob;;
 3) $PY cerebelo.py dentro;;
 4) $PY exporta.py && node /x/corpus-web-tr-a/tools/trailers/empaqueta.js X:/tmp/corpus-v173/DISECAR/mallas_cerebro/cerebro_piezas.glb X:/tmp/corpus-v173/DISECAR/mallas_cerebro/trab/piezas;;
 5) node /x/corpus-web-tr-a/tools/trailers/vuelca.js X:/tmp/corpus-v173/DISECAR/mallas_cerebro/cerebro_piezas.glb X:/tmp/corpus-v173/DISECAR/mallas_cerebro/trab/final && $PY medidas.py;;
esac
