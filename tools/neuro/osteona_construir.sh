#!/bin/sh
# B10.1 · Reconstruye micro/osteona.glb, micro/osteona.json y micro/osteona.html (desde la raíz del repositorio; el volcado del fémur: ver osteona.py)
"X:/software/Blender 5.2/blender.exe" -b -P tools/neuro/osteona.py -- micro "${1:-X:/tmp/corpus-v173/FINAL/B10/trabajo/atlas_fem.json}" && node tools/neuro/osteona_montar.js
