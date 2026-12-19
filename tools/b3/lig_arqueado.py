#!/usr/bin/env python3
"""B3.2: ligamento poplíteo arqueado (n1284 derecho, n1295 izquierdo) con su forma: banda en Y que sale del vértice de la cabeza del peroné, sube
por detrás del tendón del poplíteo (se arquea sobre él) y se abre en dos ramas: la lateral va al cóndilo femoral lateral (detrás del origen del poplíteo,
fibras fabelo-peroneas) y la medial se arquea hacia medial y se une a la cápsula posterior y al ligamento poplíteo oblicuo (Latarjet PDF 795-796 y 853; Gray PDF 650).
La malla de Z-Anatomy era un triángulo plano de 1188 mm2 en la fosa intercondílea (110 vértices).
Método: contorno en Y en el plano (lateral, altura) -> triangulación de Delaunay recortada -> cada vértice se proyecta con un rayo desde detrás sobre la
superficie más posterior de cápsula + poplíteo + peroné + fémur + tibia, se toma lo más posterior de la vecindad, se suaviza y se deja 0,4 mm por fuera; grosor 1,2 mm con cara anterior (hacia el hueso),
posterior y paredes: malla cerrada, con volumen positivo. AO en el canal R (como el resto de piezas), G=B=0.
Fuentes de la forma: Latarjet PDF 795-796 y 853 (arcada cóncava hacia abajo bajo la que el poplíteo se hace intracapsular; el tendón se adhiere al fascículo lateral; Latarjet lleva el fascículo medial a la tibia)
y Netter PDF 548 y 545-547 (borde de la cápsula que se arquea sobre el poplíteo junto a la cabeza del peroné; relación con el poplíteo oblicuo y el colateral peroneo). El modelo sigue a Netter
en la rama medial (cápsula posterior y ligamento poplíteo oblicuo), no a Latarjet (tibia). Gray PDF 650 solo trata del músculo poplíteo y no es fuente de esta forma.
Uso: python lig_arqueado.py SUPERF.json SALIDA.json R|L [h_mm]   (SUPERF: {cap,pop,fib,fem,tib:{pos,idx}} de la misma resolución; h = paso de la malla)"""
import json, sys
import numpy as np
from scipy.interpolate import CubicSpline
from scipy.spatial import Delaunay, cKDTree
R_ = sys.argv[3] == 'R'; SG = -1.0 if R_ else 1.0     # x = SG * u (u = distancia lateral, > 0)
H = float(sys.argv[4]) / 1000 if len(sys.argv) > 4 else 0.0012
GROSOR = 0.0012; FUERA = 0.0004
# ---- ramas (u, y) en m. Vértice del peroné ~ (0,110, 0,418); tendón del poplíteo (0,114, 0,455) -> (0,089, 0,409). La rama medial acaba sobre el ligamento poplíteo oblicuo (u 0,054-0,097)
RAMAS = {
  'tronco': ([(0.1100, 0.4065), (0.1075, 0.4180), (0.1070, 0.4250), (0.1045, 0.4365)], 0.0070),
  'lateral': ([(0.1045, 0.4365), (0.1075, 0.4500), (0.1120, 0.4625)], 0.0055),
  'medial': ([(0.1045, 0.4365), (0.0980, 0.4425), (0.0900, 0.4475), (0.0820, 0.4500), (0.0755, 0.4505), (0.0685, 0.4500)], 0.0055),
}
def curva(pts, paso=0.0002):
    p = np.array(pts); s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(p, axis=0), axis=1))]
    cs = CubicSpline(s, p, bc_type='natural'); t = np.arange(0, s[-1], paso); t = np.r_[t, s[-1]]
    return cs(t), cs(t, 1)
C = {k: curva(v[0]) for k, v in RAMAS.items()}; ARB = {k: cKDTree(C[k][0]) for k in C}
def sdf(P):  # <= 0 dentro de la unión de las bandas
    return np.min([ARB[k].query(P)[0] - RAMAS[k][1] / 2 for k in C], axis=0)
# ---- puntos: contorno (desplazando cada curva +-w/2, sin lo que cae dentro de otra rama, con tapas redondas) + interior en retícula
pts = []
for k, (c, d) in C.items():
    w = RAMAS[k][1]; n = np.stack([-d[:, 1], d[:, 0]], 1); n /= np.linalg.norm(n, axis=1)[:, None]
    for sgn in (1, -1):
        q = c + sgn * n * w / 2; sel = np.arange(len(q))[:: max(1, int(H / 0.0002))]
        pts.append(q[sel])
    for e, dd in ((c[0], -d[0]), (c[-1], d[-1])):   # tapas: semicircunferencias
        a0 = np.arctan2(dd[1], dd[0]); an = a0 + np.linspace(-np.pi / 2, np.pi / 2, max(5, int(np.pi * w / 2 / H)))
        pts.append(e + (w / 2) * np.stack([np.cos(an), np.sin(an)], 1))
B = np.vstack(pts)
# se quita lo que queda dentro de la banda de otra rama (zona del cruce) y se deduplica
B = B[sdf(B) > -1e-4 - 0] if False else B
keep = []
for q in B:
    d_all = [ARB[k].query(q)[0] - RAMAS[k][1] / 2 for k in C]
    keep.append(min(d_all) > -0.0001)   # en el contorno de la unión ningún otro eje queda más cerca que su semiancho
B = B[np.array(keep)]
gx = np.arange(B[:, 0].min(), B[:, 0].max(), H * 1.15); gy = np.arange(B[:, 1].min(), B[:, 1].max(), H * 1.15)
G = np.array([(x + (j % 2) * H * 0.57, y) for j, y in enumerate(gy) for x in gx])
G = G[sdf(G) < -H * 0.55]
P2 = np.vstack([B, G]); t = cKDTree(P2); ok = np.ones(len(P2), bool)
for i, q in enumerate(P2):   # quita casi-duplicados
    if ok[i]:
        for j in t.query_ball_point(q, H * 0.45):
            if j > i: ok[j] = False
P2 = P2[ok]
tri = Delaunay(P2).simplices
cen = P2[tri].mean(1); ar = np.linalg.norm(np.diff(P2[tri][:, [0, 1, 2, 0]], axis=1), axis=2).max(1)
tri = tri[(sdf(cen) < 0.0001) & (ar < H * 3.2)]
# ---- proyección sobre la superficie posterior
S = json.load(open(sys.argv[1]))
V, F = [], []
for k in [k for k in ('cap', 'pop', 'fib', 'fem', 'tib', 'obl') if k in S]:
    p = np.array(S[k]['pos']).reshape(-1, 3); f = np.array(S[k]['idx']).reshape(-1, 3); F.append(f + sum(len(x) for x in V)); V.append(p)
V = np.vstack(V); F = np.vstack(F); T = V[F]
def zpost(xy):   # z más posterior de la superficie bajo (x, y), rayos en +z (Möller-Trumbore, caso particular)
    out = np.full(len(xy), np.nan)
    a, b, c = T[:, 0], T[:, 1], T[:, 2]
    for i, (x, y) in enumerate(xy):
        # coordenadas baricéntricas de (x, y) en cada triángulo proyectado en el plano xy
        d = (b[:, 1] - c[:, 1]) * (a[:, 0] - c[:, 0]) + (c[:, 0] - b[:, 0]) * (a[:, 1] - c[:, 1])
        ok = abs(d) > 1e-12
        l1 = np.where(ok, ((b[:, 1] - c[:, 1]) * (x - c[:, 0]) + (c[:, 0] - b[:, 0]) * (y - c[:, 1])) / np.where(ok, d, 1), -1)
        l2 = np.where(ok, ((c[:, 1] - a[:, 1]) * (x - c[:, 0]) + (a[:, 0] - c[:, 0]) * (y - c[:, 1])) / np.where(ok, d, 1), -1)
        l3 = 1 - l1 - l2; m = ok & (l1 >= -1e-9) & (l2 >= -1e-9) & (l3 >= -1e-9)
        if m.any(): out[i] = (l1[m] * a[m, 2] + l2[m] * b[m, 2] + l3[m] * c[m, 2]).min()
    return out
X = SG * P2[:, 0]; Y = P2[:, 1]; Zs = zpost(np.stack([X, Y], 1))
falta = np.isnan(Zs)
if falta.any():   # sin superficie bajo el vértice: se toma la del más cercano
    t2 = cKDTree(np.stack([X[~falta], Y[~falta]], 1)); Zs[falta] = Zs[~falta][t2.query(np.stack([X[falta], Y[falta]], 1))[1]]
nb = [set() for _ in P2]
for a, b, c in tri:
    nb[a] |= {b, c}; nb[b] |= {a, c}; nb[c] |= {a, b}
Zs0 = Zs.copy(); Zs = np.array([min(Zs0[i], *[Zs0[j] for j in nb[i]]) if nb[i] else Zs0[i] for i in range(len(Zs0))])   # lo más posterior de la vecindad: así no asoma la superficie entre vértices
Zl = Zs.copy()
for _ in range(12):
    Zl = np.array([0.5 * Zl[i] + 0.5 * np.mean([Zl[j] for j in nb[i]]) if nb[i] else Zl[i] for i in range(len(Zl))])
# anclaje al peroné: en los 10 mm de abajo del tronco la cara anterior se hunde 0,8 mm en el hueso (inserción), subiendo a la holgura normal
fu = np.interp(P2[:, 1], [0.4045, 0.4165], [-0.0016, FUERA])
# extremos de las ramas lateral y medial: el grosor baja a 0,25 mm y la cara anterior se apoya en la superficie en los últimos 8 mm (sin bloque plano ni escalón sobre el oblicuo)
EXT = np.array([RAMAS['medial'][0][-1], RAMAS['lateral'][0][-1]]); de = np.min([np.linalg.norm(P2 - e_, axis=1) for e_ in EXT], axis=0)
e1 = np.clip(1 - de / 0.008, 0, 1); e1 = e1 * e1 * (3 - 2 * e1)
fu = fu * (1 - e1); gro = GROSOR - (GROSOR - 0.00025) * e1
Zf = np.minimum(Zl, Zs) - fu; Zb = Zf - gro
n = len(P2)
Pos = np.vstack([np.stack([X, Y, Zf], 1), np.stack([X, Y, Zb], 1)])
# la cara anterior (hacia el hueso, normal +z) es antihoraria vista desde +z; la posterior (normal -z), horaria
d1 = Pos[tri[:, 1], :2] - Pos[tri[:, 0], :2]; d2 = Pos[tri[:, 2], :2] - Pos[tri[:, 0], :2]
tri_f = np.where((d1[:, 0] * d2[:, 1] - d1[:, 1] * d2[:, 0] < 0)[:, None], tri[:, [0, 2, 1]], tri); tri_b = tri_f[:, [0, 2, 1]] + n
ec = {}
for a, b, c in tri_f:
    for u, v in ((a, b), (b, c), (c, a)): ec[(u, v)] = 1
borde = [(u, v) for (u, v) in ec if (v, u) not in ec]
paredes = np.array([w for u, v in borde for w in ([u, v + n, v], [u, u + n, v + n])])
Fa = np.vstack([tri_f, tri_b, paredes])
# orientar todas las caras hacia fuera (volumen positivo)
a, b, c = Pos[Fa[:, 0]], Pos[Fa[:, 1]], Pos[Fa[:, 2]]
vol = np.einsum('ij,ij->', a, np.cross(b, c)) / 6
if vol < 0: Fa = Fa[:, [0, 2, 1]]; vol = -vol
# AO simple en R: cara anterior más oscura, posterior clara, paredes intermedias
col = np.zeros((2 * n, 3), np.uint8); col[:n, 0] = 190; col[n:, 0] = 235
inf = 'rama: %d vértices, %d triángulos, área %.0f mm2 (una cara), volumen %.0f mm3, h %.1f mm' % (2 * n, len(Fa), 1e6 * 0.5 * abs(d1[:, 0] * d2[:, 1] - d1[:, 1] * d2[:, 0]).sum(), 1e9 * vol, 1000 * H)
# distancia mínima en 3D de los vértices de la cara anterior al peroné (tronco, los de y < 0,417) y al ligamento poplíteo oblicuo (extremo de la rama medial, u < 0,0735),
# sobre 40 000 puntos de cada superficie (muestreo por área, semilla fija)
import trimesh
def dmin(sup, sel):
    if sup not in S: return float('nan')
    m = trimesh.Trimesh(np.array(S[sup]['pos']).reshape(-1, 3), np.array(S[sup]['idx']).reshape(-1, 3), process=False)
    pt = trimesh.sample.sample_surface(m, 40000, seed=1)[0]
    return float(cKDTree(pt).query(Pos[:n][sel])[0].min())
dp = dmin('fib', Y < 0.4170); do = dmin('obl', P2[:, 0] < 0.0735)
inf += ' | distancia mínima 3D al peroné (tronco): %.1f mm; al lig. poplíteo oblicuo (extremo de la rama medial): %.1f mm' % (1000 * dp, 1000 * do)
# estanqueidad
ed = {}
for f in Fa:
    for u, v in ((f[0], f[1]), (f[1], f[2]), (f[2], f[0])): ed[(u, v)] = ed.get((u, v), 0) + 1
inf += ' | aristas abiertas %d, no orientables %d' % (sum(1 for (u, v) in ed if (v, u) not in ed), sum(1 for k2 in ed.values() if k2 > 1))
print(inf)
json.dump({'pos': Pos.ravel().tolist(), 'idx': Fa.ravel().tolist(), 'col': col.ravel().tolist(), 'info': inf}, open(sys.argv[2], 'w'))
