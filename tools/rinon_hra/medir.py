#!/usr/bin/env python3
"""Mide (mm) si los vasos renales y el uréter llegan al hilio nuevo, y lo compara con el riñón y la pelvis antiguos.
Uso: python tools/rinon_hra/medir.py TRABAJO [M]   (necesita TRABAJO/anclas.json y TRABAJO/rinon_plano.glb)"""
import json, os, sys
import numpy as np, trimesh
from scipy.spatial import cKDTree
T = sys.argv[1]
SUF = '_f' if len(sys.argv) > 2 and sys.argv[2] == 'M' else ''  # M = cuerpo de mujer
A = json.load(open(os.path.join(T, 'anclas%s.json' % SUF)))
S = trimesh.load(os.path.join(T, 'rinon_plano%s.glb' % SUF), process=False)
N = {}
for nm in S.graph.nodes_geometry:
    Tm, g = S.graph[nm]; m = S.geometry[g].copy(); m.apply_transform(Tm); N[nm] = m
def anc(i): return np.array(A[i]['pos']).reshape(-1, 3)
def d(P, m):  # distancia de puntos a la superficie de la malla (mm)
    return np.abs(trimesh.proximity.signed_distance(m, P)) * 1000
lados = {'izquierdo': dict(k='n3551', p='n3555', u='n3557', ar='n2172', ve='n2593', iA='n2169', iV='n2592'),
         'derecho': dict(k='n3552', p='n3556', u='n3558', ar='n2171', ve='n2591', iA='n2170', iV='n2590')}
for l, q in lados.items():
    kn, pn = N[q['k']], N[q['p']]
    ko = trimesh.Trimesh(anc(q['k']), np.array(A[q['k']]['idx']).reshape(-1, 3), process=False)
    po = trimesh.Trimesh(anc(q['p']), np.array(A[q['p']]['idx']).reshape(-1, 3), process=False)
    print('==', l)
    # uréter: extremo superior (el 5 % más alto de sus vértices)
    U = anc(q['u']); top = U[U[:, 1] > np.percentile(U[:, 1], 95)]
    print(' uréter, extremo superior (%d vért.): a pelvis nueva %.1f mm (antigua %.1f); a riñón nuevo %.1f mm (antiguo %.1f)' % (
        len(top), d(top, pn).min(), d(top, po).min(), d(top, kn).min(), d(top, ko).min()))
    for nombre, i in (('arteria renal', q['ar']), ('vena renal', q['ve'])):
        P = anc(i)
        print(' %s: extremo más cercano al riñón: a pelvis nueva %.1f mm (antigua %.1f); a riñón nuevo %.1f mm (antiguo %.1f)' % (
            nombre, d(P, pn).min(), d(P, po).min(), d(P, kn).min(), d(P, ko).min()))
    from scipy.spatial import Delaunay
    for nombre, i in (('arterias intrarrenales', q['iA']), ('venas intrarrenales', q['iV'])):
        P = anc(i)  # la cápsula es una lámina hueca: «dentro» se mide con el casco convexo de la malla
        hn = Delaunay(kn.vertices).find_simplex(P) >= 0; ho = Delaunay(anc(q['k'])).find_simplex(P) >= 0
        dh = d(P, pn)
        print(' %s: %.0f %% de los vértices dentro del casco convexo del riñón nuevo (%.0f %% en el antiguo); distancia al hilio nuevo: mediana %.1f mm, mínima %.1f' % (
            nombre, hn.mean() * 100, ho.mean() * 100, np.median(dh), dh.min()))
# corteza frente a cápsula (¿dibujan la misma superficie?)
for l, (c, k) in {'izquierdo': ('h36' if SUF else 'h28', 'n3551'), 'derecho': ('h37' if SUF else 'h29', 'n3552')}.items():
    D = trimesh.proximity.closest_point(N[k], N[c].vertices)[1] * 1000
    print('corteza %s a cápsula: media %.2f mm, mínimo %.2f, p5 %.2f' % (l, D.mean(), D.min(), np.percentile(D, 5)))
