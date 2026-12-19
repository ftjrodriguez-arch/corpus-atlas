#!/usr/bin/env python3
"""Une mallas generadas en un solo JSON para malla_txt.js aplicar. Uso: python unir.py SALIDA.json ID1=ARCHIVO1.json ID2=ARCHIVO2.json ..."""
import json, sys
json.dump({a.split('=')[0]: {k: v for k, v in json.load(open(a.split('=')[1])).items() if k in ('pos', 'idx', 'col')} for a in sys.argv[2:]}, open(sys.argv[1], 'w'))
