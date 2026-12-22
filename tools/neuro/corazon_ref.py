#!/usr/bin/env python3
"""B12.1 · Reduce el volcado del corazón del atlas (tools/neuro/volcar_corazon.js → corazon_hra.json) a tools/neuro/corazon_ref.json,
la referencia geométrica que usa tools/neuro/corazon.py (Blender) para colocar cuerdas, válvulas sigmoideas y sistema de conducción.
Uso:  python tools/neuro/corazon_ref.py ENTRADA.json tools/neuro/corazon_ref.json
Solo numpy. Coordenadas del atlas (metros; x derecha del paciente negativa, y arriba, z hacia delante)."""
import json, sys, numpy as np

def cargar(ruta):
    return {o['id']: o for o in json.load(open(ruta, encoding='utf-8'))}

def malla(o):
    return np.array(o['p'], float).reshape(-1, 3), np.array(o['i'], int).reshape(-1, 3)

def normales(P, T):
    n = np.cross(P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]]); N = np.zeros_like(P)
    for k in range(3): np.add.at(N, T[:, k], n)
    l = np.linalg.norm(N, axis=1, keepdims=True); return N / np.where(l == 0, 1, l)

def r4(a): return np.round(np.asarray(a, float), 4).tolist()

def main(ent, sal):
    d = cargar(ent); R = {}
    for i, paso in [('xMVa', 2), ('xTVa', 2), ('n2068', 2), ('n2069', 3), ('xLVpa', 1), ('n2078', 1), ('n2073', 1), ('n2074', 1), ('n2075', 1), ('n2202', 2), ('n2081', 2), ('n2132', 3), ('n2503', 4)]:
        P, T = malla(d[i]); R[i] = {'p': r4(P[::paso])}
    for i, paso in [('n2079', 2), ('n2076', 2), ('n2072', 4), ('n2077', 4)]:
        P, T = malla(d[i]); N = normales(P, T); R[i] = {'p': r4(P[::paso]), 'n': r4(N[::paso])}
    json.dump(R, open(sal, 'w'), separators=(',', ':'))
    print('piezas', len(R), 'bytes', len(open(sal).read()))
if __name__ == '__main__': main(sys.argv[1], sys.argv[2])
