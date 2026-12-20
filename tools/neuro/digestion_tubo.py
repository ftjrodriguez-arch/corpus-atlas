#!/usr/bin/env python3
"""B12.3 · Digestión: análisis de las mallas del atlas como tubos (solo numpy; se importa desde digestion.py, dentro de Blender, y se puede probar fuera).
Las mallas del tubo digestivo del atlas guardan los vértices por anillos consecutivos: el promedio de una ventana de un anillo da un punto del eje.
Con el eje se saca el perfil polar de cada anillo (radio por ángulo) y de ahí se rehace una malla densa, con las dimensiones del atlas."""
import json, math
import numpy as np

E0 = np.array([0., 1000., 20.])   # origen de la escena (mm del atlas): el tronco queda cerca del (0, 0, 0)

def carga(ruta):
    o = json.load(open(ruta)); A = {}
    for k, v in o.items():
        if not v: continue
        V = np.array(v['v'], float).reshape(-1, 3) - E0; F = np.array(v['i'], int).reshape(-1, 3) if v['i'] else np.zeros((0, 3), int)
        A[k] = (V, F, v['n'])
    return A

def nrm(v):
    n = np.linalg.norm(v, axis=-1, keepdims=True); return v / np.where(n == 0, 1, n)

def centros(v, w, paso=None):
    """Eje por ventanas de w vértices consecutivos (un anillo)."""
    n = len(v); cs = np.vstack([np.zeros(3), np.cumsum(v, 0)]); C = []
    for i in range(0, n, paso or max(1, w // 2)):
        a = max(0, min(i - w // 2, n - w)); C.append((cs[a + w] - cs[a]) / w)
    return np.array(C)

def remuestrea(P, n):
    P = np.asarray(P, float); d = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]
    u = np.linspace(0, d[-1], n); return np.column_stack([np.interp(u, d, P[:, k]) for k in range(3)])

def suaviza(P, s):
    """Gaussiana sobre una polilínea (extremos fijos por reflexión)."""
    P = np.asarray(P, float); n = len(P); k = int(max(1, 3 * s)); x = np.arange(-k, k + 1); g = np.exp(-x * x / (2 * s * s)); g /= g.sum()
    Q = np.vstack([2 * P[0] - P[k:0:-1], P, 2 * P[-1] - P[-2:-k - 2:-1]]) if k > 0 else P
    out = np.column_stack([np.convolve(Q[:, c], g, mode='valid') for c in range(3)])
    out[0] = P[0]; out[-1] = P[-1]; return out[:n] if len(out) >= n else out

def curva_principal(V, guess, n=60, it=14, sig=2.0, ventana=None):
    """Curva principal: parte de unas esquinas aproximadas y las acerca a la nube (cada punto va a la media de sus vértices más cercanos)."""
    P = remuestrea(guess, n)
    for _ in range(it):
        d = np.linalg.norm(V[:, None, :] - P[None], axis=2); a = d.argmin(1); Q = P.copy()
        for i in range(1, n - 1):
            m = np.abs(a - i) <= 1
            if m.sum() >= 3: Q[i] = .5 * P[i] + .5 * V[m].mean(0)
        P = remuestrea(suaviza(Q, sig), n)
    return P

def marcos(P):
    T = nrm(np.gradient(P, axis=0)); a = np.array([0., 0., 1.]) if abs(T[0][2]) < .9 else np.array([0., 1., 0.])
    N = [nrm(np.cross(T[0], a))]
    for i in range(1, len(P)):
        q = N[-1] - T[i] * np.dot(N[-1], T[i]); N.append(nrm(q) if np.linalg.norm(q) > 1e-9 else N[-1])
    N = np.array(N); return T, N, np.cross(T, N)

def perfil_polar(V, P, nth=24, anch=3.0, r_min=2.0):
    """Radio de la malla por (anillo del eje, ángulo): media de los vértices cercanos en el eje, rellenando huecos."""
    n = len(P); T, N, B = marcos(P); R = np.full((n, nth), np.nan); W = np.zeros((n, nth))
    d = np.linalg.norm(V[:, None, :] - P[None], axis=2); idx = d.argmin(1)
    th = np.arctan2(((V - P[idx]) * B[idx]).sum(1), ((V - P[idx]) * N[idx]).sum(1)); rr = np.linalg.norm(V - P[idx] - T[idx] * ((V - P[idx]) * T[idx]).sum(1)[:, None], axis=1)
    A = np.zeros((n, nth)); S = np.zeros((n, nth))
    for v in range(len(V)):
        for di in range(-int(anch), int(anch) + 1):
            i = idx[v] + di
            if 0 <= i < n:
                w = math.exp(-di * di / (2 * (anch / 2) ** 2))
                for dj, wj in ((0, 1.), (-1, .5), (1, .5)):
                    j = (int(round((th[v] % (2 * math.pi)) / (2 * math.pi) * nth)) + dj) % nth
                    A[i, j] += w * wj * rr[v]; S[i, j] += w * wj
    R = np.where(S > 1e-3, A / np.maximum(S, 1e-9), np.nan)
    m = np.nanmean(R); R = np.where(np.isnan(R), np.nanmean(R, axis=1, keepdims=True), R); R = np.where(np.isnan(R), m, R)
    return np.maximum(R, r_min), (T, N, B)

def rejilla(P, R, marc, ruido=None):
    """Superficie G[i, j] del tubo: eje P y radio polar R (n, nth)."""
    T, N, B = marc; n, nth = R.shape; th = np.arange(nth) / nth * 2 * math.pi
    return P[:, None, :] + R[:, :, None] * (np.cos(th)[None, :, None] * N[:, None, :] + np.sin(th)[None, :, None] * B[:, None, :])

if __name__ == '__main__':
    import sys
    A = carga(sys.argv[1]); V = A['n3495'][0]; C = centros(V, 10); P = remuestrea(suaviza(C, 1.5), 80)
    R, mc = perfil_polar(V, P); print(P[0].round(1), P[-1].round(1), R.mean().round(2), R.min().round(2), R.max().round(2))

def refina(P, R, ni2, nth2):
    """Rehace el eje y el radio polar con más anillos y más ángulos (interpolación lineal; periódica en el ángulo)."""
    ni, nth = R.shape; P2 = remuestrea(P, ni2); u = np.linspace(0, ni - 1, ni2)
    i0 = np.clip(np.floor(u).astype(int), 0, ni - 2); fu = (u - i0)[:, None]; Ri = R[i0] * (1 - fu) + R[i0 + 1] * fu
    v = np.arange(nth2) / nth2 * nth; j0 = np.floor(v).astype(int) % nth; j1 = (j0 + 1) % nth; fv = (v - np.floor(v))[None, :]
    return P2, Ri[:, j0] * (1 - fv) + Ri[:, j1] * fv

def lazos_borde(F):
    """Lazos de aristas de borde de una malla de triángulos: lista de listas de índices ordenadas a lo largo del borde."""
    from collections import defaultdict
    e = defaultdict(int)
    for f in F:
        for a, b in ((f[0], f[1]), (f[1], f[2]), (f[2], f[0])): e[(min(a, b), max(a, b))] += 1
    adj = defaultdict(list)
    for (a, b), c in e.items():
        if c == 1: adj[a].append(b); adj[b].append(a)
    vis = set(); out = []
    for s in list(adj):
        if s in vis: continue
        lazo = [s]; vis.add(s); prev, cur = None, s
        while True:
            sig = [x for x in adj[cur] if x != prev and x not in vis]
            if not sig: break
            prev, cur = cur, sig[0]; lazo.append(cur); vis.add(cur)
        out.append(lazo)
    return out

def tapa_agujero(V, F, lazo, alto, nr=4):
    """Cierra un agujero de la malla con un casquete en anillos concéntricos que se encogen hacia el centro y suben `alto` hacia fuera (la normal media de la malla alrededor)."""
    V = np.asarray(V, float); L = np.array(lazo); P = V[L]; c = P.mean(0); n = len(L)
    # normal hacia fuera: del centro de la malla al centro del agujero
    nv = nrm(c - V.mean(0)); anillos = [L]; Vn = [V]; base = len(V); Fn = []
    for k in range(1, nr + 1):
        t = k / (nr + 1); Q = c + (P - c) * (1 - t) + nv * alto * math.sin(t * math.pi / 2) ** .8 * (1 if False else 1)
        Q = c + (P - c) * (1 - t) + nv * alto * (1 - (1 - t) ** 2); Vn.append(Q); anillos.append(np.arange(base, base + n)); base += n
    Vn.append((c + nv * alto)[None]); centro = base
    for k in range(nr):
        a, b = anillos[k], anillos[k + 1]
        for i in range(n):
            j = (i + 1) % n; Fn += [(a[i], a[j], b[j]), (a[i], b[j], b[i])]
    a = anillos[-1]; Fn += [(a[i], a[(i + 1) % n], centro) for i in range(n)]
    return np.vstack(Vn), np.vstack([np.asarray(F, int), np.array(Fn, int)])

def centraliza(V, P, rho=30.0, it=6, k=.6):
    """Acerca cada punto del eje al centro de los vértices de la malla que tiene a menos de rho (el eje de una bolsa queda en su luz, no pegado a la pared)."""
    P = np.array(P, float)
    for _ in range(it):
        Q = P.copy()
        for i in range(1, len(P) - 1):
            m = np.linalg.norm(V - P[i], axis=1) < rho
            if m.sum() > 8: Q[i] = (1 - k) * P[i] + k * V[m].mean(0)
        P = remuestrea(suaviza(Q, 2.0), len(P))
    return P

def engrosa(V, F, t, borde_fino=.35):
    """Da grosor a una lámina de la malla del atlas (epiglotis, paladar blando): cara externa e interna desplazadas ±t a lo largo de la normal de cada vértice,
    más gruesa en el centro y más fina hacia el borde (borde_fino = fracción del grosor en el borde), y paredes laterales cerradas en el borde. Solo numpy."""
    from collections import defaultdict, deque
    V = np.asarray(V, float); F = np.asarray(F, int); n = len(V)
    N = np.zeros_like(V); fn = np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]])
    for k in range(3): np.add.at(N, F[:, k], fn)
    N = nrm(N)
    e = defaultdict(int); adj = defaultdict(set)
    for f in F:
        for a, b in ((f[0], f[1]), (f[1], f[2]), (f[2], f[0])): e[(min(a, b), max(a, b))] += 1; adj[a].add(b); adj[b].add(a)
    borde = [(a, b) for (a, b), c in e.items() if c == 1]
    d = np.full(n, -1); q = deque()
    for a, b in borde:
        for x in (a, b):
            if d[x] < 0: d[x] = 0; q.append(x)
    while q:
        x = q.popleft()
        for y in adj[x]:
            if d[y] < 0: d[y] = d[x] + 1; q.append(y)
    d = np.where(d < 0, d.max() if d.max() > 0 else 1, d).astype(float); u = np.clip(d / max(1.0, np.percentile(d, 85)), 0, 1)
    th = t * (borde_fino + (1 - borde_fino) * (u * u * (3 - 2 * u)))
    Vo = V + N * th[:, None]; Vi = V - N * th[:, None]
    F2 = [tuple(f) for f in F] + [(f[0] + n, f[2] + n, f[1] + n) for f in F]
    for a, b in borde:
        F2 += [(a, b, b + n), (a, b + n, a + n)]
    return np.vstack([Vo, Vi]), F2

def suaviza_malla(V, F, it=10, lam=.5, fija_borde=False):
    """Suavizado laplaciano de una malla (quita la rugosidad de las láminas del atlas); los vértices del borde se suavizan solo a lo largo del borde para que la lámina no se encoja."""
    V = np.asarray(V, float).copy(); F = np.asarray(F, int); n = len(V)
    E = np.vstack([F[:, [0, 1]], F[:, [1, 2]], F[:, [2, 0]]]); E = np.vstack([E, E[:, ::-1]]); cnt = np.bincount(E[:, 0], minlength=n).astype(float)
    libre = np.ones(n, bool)
    if fija_borde:
        k_ = {}
        for a_, b_ in np.sort(np.vstack([F[:, [0, 1]], F[:, [1, 2]], F[:, [2, 0]]]), axis=1): k_[(a_, b_)] = k_.get((a_, b_), 0) + 1
        for (a_, b_), c_ in k_.items():
            if c_ == 1: libre[a_] = libre[b_] = False
    for _ in range(it):
        S = np.zeros_like(V); np.add.at(S, E[:, 0], V[E[:, 1]]); Vn = V + lam * (S / np.maximum(cnt, 1)[:, None] - V); V = np.where(libre[:, None], Vn, V)
    return V
