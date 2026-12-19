#!/usr/bin/env python3
"""B3.1 (mediciones de la validación): unión de las ramas al cordón del nervio femoral y penetración del cordón en músculos.
Uso: python medir_femoral.py ETIQUETA CORDON.json RAMAS.json MUSCULOS.json ARTERIA.json
  CORDON: n3215/n3217; RAMAS: n3213/n3214 (ramos cutáneos anteriores) y n3202/n3208 (safeno); MUSCULOS: iliaco n1795/n1797, psoas mayor n1796/n1798, sartorio n1828/n1829.
Salida: por lado, distancia mínima de cada rama al cordón y vértices del cordón dentro de cada músculo (paridad de rayos en +z) y distancia mínima a su superficie (vértices)."""
import json, sys
import numpy as np
from scipy.spatial import cKDTree
L = lambda f: {k: np.array(v['pos'], float).reshape(-1, 3) for k, v in json.load(open(f)).items()}
Mf = lambda f: {k: (np.array(v['pos'], float).reshape(-1, 3), np.array(v['idx']).reshape(-1, 3)) for k, v in json.load(open(f)).items()}
et, C, R, Mu, A = sys.argv[1], L(sys.argv[2]), L(sys.argv[3]), Mf(sys.argv[4]), L(sys.argv[5])
def dentro(pts, P, F):
    T = P[F]; a, b, c = T[:, 0], T[:, 1], T[:, 2]; n = 0
    cnt = np.zeros(len(pts), int)
    for i, p in enumerate(pts):
        d = (b[:, 1] - c[:, 1]) * (a[:, 0] - c[:, 0]) + (c[:, 0] - b[:, 0]) * (a[:, 1] - c[:, 1]); ok = abs(d) > 1e-14; dd = np.where(ok, d, 1)
        l1 = ((b[:, 1] - c[:, 1]) * (p[0] - c[:, 0]) + (c[:, 0] - b[:, 0]) * (p[1] - c[:, 1])) / dd; l2 = ((c[:, 1] - a[:, 1]) * (p[0] - c[:, 0]) + (a[:, 0] - c[:, 0]) * (p[1] - c[:, 1])) / dd
        l3 = 1 - l1 - l2; m = ok & (l1 >= 0) & (l2 >= 0) & (l3 >= 0); z = l1 * a[:, 2] + l2 * b[:, 2] + l3 * c[:, 2]
        cnt[i] = int((m & (z > p[2])).sum())
    return cnt % 2 == 1
LADOS = {'der.': ('n3215', ('n3213', 'n3202'), ('n1795', 'n1796', 'n1828'), 'n2479'), 'izq.': ('n3217', ('n3214', 'n3208'), ('n1797', 'n1798', 'n1829'), 'n2481')}
print('##', et)
for lado, (k, rs, ms, ka) in LADOS.items():
    cord = C[k]; t = cKDTree(cord); s = []
    for r in rs:
        if r in R:
            d = t.query(R[r])[0]; P = R[r]; ys = P[:, 1]; ext = (d[np.argmax(ys)], d[np.argmin(ys)])   # extremos superior e inferior de la rama
            s.append('%s al cordón: mín %.1f mm; extremo sup. (y %.3f) %.1f mm, inf. (y %.3f) %.1f mm' % (r, 1000 * d.min(), ys.max(), 1000 * ext[0], ys.min(), 1000 * ext[1]))
    print(lado, '| ' + ' | '.join(s))
    s = []
    for m in ms:
        if m in Mu:
            P, F = Mu[m]; ins = dentro(cord, P, F); dm = cKDTree(P).query(cord)[0]
            s.append('%s: %d de %d vértices dentro, mín a vértices %.1f mm' % (m, int(ins.sum()), len(cord), 1000 * dm.min()))
    print(lado, '| ' + ' | '.join(s))
