# lleva las piezas al modelo de la app: exporta → GLB de piezas → volcado → disecar/modelos/cerebro.glb
cd /x/tmp/corpus-v173/DISECAR/mallas_cerebro; export PYTHONIOENCODING=utf8; M=X:/tmp/corpus-v173/DISECAR
/x/tmp/venv_b23/Scripts/python.exe exporta.py </dev/null && node /x/corpus-web-tr-a/tools/trailers/empaqueta.js $M/mallas_cerebro/cerebro_piezas.glb $M/mallas_cerebro/trab/piezas && node /x/corpus-web-tr-a/tools/trailers/vuelca.js $M/mallas_cerebro/cerebro_piezas.glb $M/trab/cer/pz && bash ../guiones/hazc.sh
