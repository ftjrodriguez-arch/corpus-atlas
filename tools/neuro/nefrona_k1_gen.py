#!/usr/bin/env python3
"""B12.2 · Trazado de la nefrona DENTRO del riñón del HRA (vista 1, paso 3). Genera tools/neuro/nefrona_k1.json que lee nefrona.py.

El trazado se define en el plano (x, y) del riñón del atlas (unidades de esquema); la profundidad z de cada punto se toma del propio modelo:
tools/neuro/nefrona_k1_z.json guarda, en una rejilla de 4 unidades, las intersecciones de un rayo en z con la envoltura de la corteza (k1_cortex) y con las pirámides (k1_piramides)
(se obtuvo con un rayo en la página). En la corteza z es el punto medio de la envoltura; dentro de una pirámide, el punto medio de su corte; así la nefrona queda hundida en el tejido y no flota delante.
Uso: python tools/neuro/nefrona_k1_gen.py
"""
import json, os, numpy as np
AQUI = os.path.dirname(os.path.abspath(__file__)); Z = json.load(open(os.path.join(AQUI, 'nefrona_k1_z.json')))

def cel(x, y):
    xi = int(round((x + 92) / 4.0)) * 4 - 92; yi = int(round((y - 40) / 4.0)) * 4 + 40; return Z.get('%d,%d' % (xi, yi))

def zmed(x, y):
    """Corteza (x <= -72): punto medio de la envoltura. Pirámide (x >= -56, franja y 56..72): punto medio de su primer corte (se limita x a -22, donde la pirámide se afina hacia la papila). Entre medias, rampa."""
    c = cel(x, y)
    zc = -13.0      # punto medio medido de la envoltura de la corteza en el borde (x -88…-72): -14 ± 2
    p = cel(min(x, -22), min(max(y, 56), 72)); zp = (p[1][0] + p[1][1]) / 2 if p and len(p[1]) >= 2 else 12.0
    w = float(np.clip((x + 72) / 16.0, 0, 1)); return zc * (1 - w) + zp * w

def tr(pts, r0, r1, col, n, zo=0.0, c0=False, c1=False):
    return {'p': [[x, y, round(zmed(x, y) + zo + dz, 1)] for (x, y, dz) in pts], 'n': n, 'r': [r0, r1], 'c': col, 'c0': c0, 'c1': c1}

C = (-72.0, 74.0)
T = [tr([(-74, 62, 0), (-82, 56, 2), (-79, 47, -2), (-69, 51, 3), (-72, 58, -2), (-64, 60, 2), (-60, 56, 0)], 4.4, 4.0, '#fbbf24', 34),
     tr([(-60, 56, 0), (-52, 60, 0), (-44, 64, 0)], 4.0, 3.6, '#f6d365', 14),
     tr([(-44, 64, 0), (-31, 65, 0), (-22, 67, 0), (-17, 70, 0)], 2.2, 1.9, '#7dd3fc', 14, -3),
     tr([(-17, 70, 0), (-13, 66, 0), (-18, 61, 0)], 1.9, 1.9, '#7dd3fc', 8, -3),
     tr([(-18, 61, 0), (-28, 58, 0), (-38, 57, 0)], 2.0, 2.3, '#bae6fd', 12, -3),
     tr([(-38, 57, 0), (-50, 56, 0), (-57, 63, 0), (-58, 74, 0), (-61, 84, 0), (-67, 88, 0)], 3.4, 3.6, '#fb923c', 22, -5),
     tr([(-67, 88, 0), (-60, 96, 3), (-68, 101, -3), (-58, 104, 2), (-52, 98, 0), (-53, 89, 0), (-55, 80, 0)], 3.4, 3.1, '#4ade80', 24, 6),
     tr([(-55, 80, 0), (-50, 72, 0), (-40, 69, 0), (-28, 67, 0), (-14, 65, 0)], 3.0, 5.8, '#a78bfa', 22, 7)]
zc = round(zmed(*C), 1)
json.dump({'tramos': T, 'corp': {'c': [C[0], C[1], zc], 'R': 11.9, 'vpd': [0.2, 0.98, 0.0]}}, open(os.path.join(AQUI, 'nefrona_k1.json'), 'w'), separators=(',', ':'))
print('z corpúsculo', zc, [[p[2] for p in t['p']] for t in T])
