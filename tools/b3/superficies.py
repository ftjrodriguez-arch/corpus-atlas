#!/usr/bin/env python3
"""Reúne las superficies que sirven de apoyo al ligamento arqueado de un lado: cápsula, poplíteo, peroné, fémur y tibia.
Uso: python superficies.py SALIDA.json ID_CAPSULA ID_POPLITEO ID_PERONE ID_FEMUR ID_TIBIA ID_OBLICUO ENTRADA1.json [ENTRADA2.json ...]  (entradas de malla_txt.js extraer)"""
import json, sys
D = {}
for f in sys.argv[8:]: D.update(json.load(open(f)))
json.dump({k: {'pos': D[i]['pos'], 'idx': D[i]['idx']} for k, i in zip(('cap', 'pop', 'fib', 'fem', 'tib', 'obl'), sys.argv[2:8])}, open(sys.argv[1], 'w'))
