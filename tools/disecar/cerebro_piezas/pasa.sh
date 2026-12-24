# piezas → GLB de piezas → volcado → disecar/modelos/cerebro.glb (todo con copias en corr2)
cd /x/tmp/corpus-v173/DISECAR/corr2/mc; export PYTHONIOENCODING=utf8; M=X:/tmp/corpus-v173/DISECAR/corr2; PY=/x/tmp/venv_b23/Scripts/python.exe
$PY exporta.py </dev/null && node /x/corpus-web-tr-a/tools/trailers/empaqueta.js $M/mc/cerebro_piezas.glb $M/mc/trab/piezas && node /x/corpus-web-tr-a/tools/trailers/vuelca.js $M/mc/cerebro_piezas.glb $M/cer/pz
cd /x/corpus-web-tr-a && $PY tools/disecar/cerebro.py resto 2>&1 | grep -a "mallas\|rror\|line"; node tools/trailers/empaqueta.js X:/corpus-web-tr-a/disecar/modelos/cerebro.glb $M/cer/cer
