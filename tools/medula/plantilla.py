#!/usr/bin/env python3
"""Contornos del corte medular de Z-Anatomy (piezas n3420–n3447, una lámina de 5 mm hacia T4-T5) como polígonos en mm.
Uso: python tools/medula/plantilla.py <malla_corte.json> [salida plantilla.json]
La entrada la escribe tools/medula/volcar.js (posiciones e índices de esas piezas tal como las ve la app).
Cada pieza es una lámina extruida: solo tiene paredes; el contorno son las aristas de la cara superior encadenadas en lazos."""
import json, sys, numpy as np
from collections import defaultdict

def lazos(P, I):
    ymax = P[:, 1].max()
    E = set()
    for t in I:
        for a, b in ((t[0], t[1]), (t[1], t[2]), (t[2], t[0])):
            if abs(P[a, 1] - ymax) < 1e-6 and abs(P[b, 1] - ymax) < 1e-6:
                E.add(tuple(sorted((a, b))))
    # los vértices repetidos (mismas coordenadas) se funden
    clave = {}
    for i in range(len(P)):
        clave.setdefault((round(P[i, 0], 5), round(P[i, 2], 5)), i)
    rep = {i: clave[(round(P[i, 0], 5), round(P[i, 2], 5))] for i in range(len(P))}
    G = defaultdict(set)
    for a, b in E:
        a, b = rep[a], rep[b]
        if a != b:
            G[a].add(b); G[b].add(a)
    vis = set(); out = []
    for s in list(G):
        if s in vis: continue
        cam = [s]; vis.add(s); prev = None; cur = s
        while True:
            sig = [n for n in G[cur] if n != prev and n not in vis]
            if not sig: break
            prev, cur = cur, sig[0]; cam.append(cur); vis.add(cur)
        if len(cam) >= 3:
            out.append([[P[i, 0] * 1000, P[i, 2] * 1000] for i in cam])
    return out

def area(L):
    L = np.array(L); x, z = L[:, 0], L[:, 1]
    return 0.5 * float(np.dot(x, np.roll(z, -1)) - np.dot(z, np.roll(x, -1)))

if __name__ == '__main__':
    d = json.load(open(sys.argv[1]))
    res = {}
    for k, v in d.items():
        if not v or not k.startswith('n34') or int(k[1:]) > 3447: continue
        P = np.array(v['pos']).reshape(-1, 3); I = np.array(v['idx']).reshape(-1, 3)
        L = [l for l in lazos(P, I) if abs(area(l)) > 0.05]
        res[k] = [[[round(a, 3), round(b, 3)] for a, b in l] for l in L]
        print(k, 'lazos', len(L), 'áreas mm²', [round(abs(area(l)), 2) for l in L], 'n', [len(l) for l in L])
    json.dump(res, open(sys.argv[2] if len(sys.argv) > 2 else 'plantilla.json', 'w'), separators=(',', ':'))
