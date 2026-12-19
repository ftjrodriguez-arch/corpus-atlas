#!/usr/bin/env python3
"""Eje del conducto: centro (x, z) de la duramadre espinal n2901 cada 5 mm de altura, suavizado.
Uso: python tools/medula/eje.py <malla_corte.json> [salida eje.json]   (m, coordenadas del atlas)"""
import json, sys, numpy as np
d = json.load(open(sys.argv[1]))
P = np.array(d['n2901']['pos']).reshape(-1, 3)
ys = np.arange(1.0547, 1.5443, 0.005)
fila = []
for y in ys:
    m = (P[:, 1] >= y - 0.0035) & (P[:, 1] < y + 0.0035)
    if m.sum() < 4: continue
    q = P[m]; fila.append([y, (q[:, 0].min() + q[:, 0].max()) / 2, (q[:, 2].min() + q[:, 2].max()) / 2, q[:, 0].max() - q[:, 0].min(), q[:, 2].max() - q[:, 2].min()])
F = np.array(fila)
k = np.ones(5) / 5
z = np.convolve(np.pad(F[:, 2], 2, mode='edge'), k, mode='valid')
x = np.convolve(np.pad(F[:, 1], 2, mode='edge'), k, mode='valid')
out = [[round(float(a), 4), round(float(b), 5), round(float(c), 5), round(float(w), 5), round(float(h), 5)] for a, b, c, w, h in zip(F[:, 0], x, z, F[:, 3], F[:, 4])]
json.dump({'y_x_z_ancho_ap': out}, open(sys.argv[2] if len(sys.argv) > 2 else 'eje.json', 'w'), separators=(',', ':'))
for r in out[::6]: print(r)
