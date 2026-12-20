#!/usr/bin/env python3
"""Mide los trazados de los haces (curvatura máxima, autoacercamiento, desvío a los puntos medidos): antes (spline antiguo) y después (trazo.suavizar).
Uso: python tools/vias/medir_trazos.py [antiguo]"""
import sys, math, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from rutas import RAMAS
import trazo

def catmull_viejo(P, paso=0.7):
    n = len(P); out = []
    for i in range(n - 1):
        p0, p1, p2, p3 = P[max(i - 1, 0)], P[i], P[i + 1], P[min(i + 2, n - 1)]
        L = math.dist(p1[:3], p2[:3]); k = max(2, int(L / paso))
        for j in range(k):
            t = j / k; t2, t3 = t * t, t * t * t
            q = [0.5 * ((2 * p1[m]) + (-p0[m] + p2[m]) * t + (2 * p0[m] - 5 * p1[m] + 4 * p2[m] - p3[m]) * t2 + (-p0[m] + 3 * p1[m] - 3 * p2[m] + p3[m]) * t3) for m in range(3)]
            q.append(p1[3] + (p2[3] - p1[3]) * t); out.append(q)
    out.append(list(P[-1])); return out

viejo = len(sys.argv) > 1 and sys.argv[1] == 'antiguo'
peor = 0
print('%-8s %-32s %6s %9s %9s %8s %6s' % ('vía', 'rama', 'largo', 'radGiro', 'rMin tubo', 'autodist', 'desvío'))
for k, ramas in RAMAS.items():
    for nm, P in ramas.items():
        S, m = (catmull_viejo(P), None) if viejo else trazo.trazar(P)[:2]
        if viejo: m = trazo.medidas(S, P)
        flag = ''
        if m['radio_giro'] < trazo.RATIO * m['r_local']: flag += ' CURVA'
        if m['autodist'] < 2.2 * m['rmax'] and m['autodist'] < 6: flag += ' CRUCE'
        if m['dev'] > trazo.DESV_MAX: flag += ' DESVÍO'
        print('%-8s %-32s %6.1f %9.2f %9.2f %8.2f %6.2f%s' % (k, nm[:32], m['largo'], m['radio_giro'], m['r_local'], m['autodist'], m['dev'], flag))
