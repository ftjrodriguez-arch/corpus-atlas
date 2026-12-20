#!/usr/bin/env python3
"""B10.1 · Osteona: utilidades de tools/neuro/osteona*.py (Blender, sin primitivas). Todo con numpy y from_pydata, color por vértice.
casco() = superficie de revolución irregular alrededor de un eje vertical (y), con pared exterior, pared interior, bordes y caras de corte (cuña quitada);
relieve() = malla de una función de altura (laminillas escalonadas, laguna del osteocito); red_trab() = red de trabéculas (tubos finos, nudos engrosados)."""
import math
import numpy as np
from audicion_base import *

TAU = 2 * math.pi
sm = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((np.asarray(x, float) - a) / (b - a), 0, 1))
LIN = lambda h: np.array(lin(h), float)

def pone_color(m, cf, kind, P):
    """Color por vértice de lo último añadido: cf(kind, P) → (n,3) lineal, o un color fijo."""
    n = len(P)
    m.C[-1] = np.tile(np.array(cf, float), (n, 1)) if cf is not None and not callable(cf) else (np.asarray(cf(kind, P), float).reshape(n, 3) if callable(cf) else m.C[-1])

def _rej(m, G, cf, kind, cerrado_j=False):
    ni, nj = G.shape[:2]; malla_rejilla(m, G, cerrado_j=cerrado_j); pone_color(m, cf, kind, G.reshape(-1, 3))

def casco(m, cx, cz, fro, fri, ylo, yhi, th0=0., th1=TAU, ny=12, nth=48, cf=None, rim=(1, 1), nr=3, cuts=True):
    """Pared de espesor variable alrededor del eje vertical (cx, cz). fro(y, th) y fri(y, th) = radios; ylo, yhi = alturas (número o función de th).
    th0..th1 (th = 0 mira a +z): si no es la vuelta entera se añaden las dos caras de corte. cf(kind, P) da el color de 'o' (exterior), 'i' (interior), 'cut' (corte) y 'rim' (borde)."""
    full = abs((th1 - th0) - TAU) < 1e-6; nj = nth if full else nth + 1
    th = np.linspace(th0, th1, nj, endpoint=not full)
    lo = np.array([ylo(a) if callable(ylo) else ylo for a in th], float); hi = np.array([yhi(a) if callable(yhi) else yhi for a in th], float)
    t = np.linspace(0, 1, ny)[:, None]; Y = lo[None, :] + (hi - lo)[None, :] * t; TH = np.broadcast_to(th[None, :], Y.shape)
    def sup(f):
        r = f(Y, TH); return np.stack([cx + r * np.sin(TH), Y, cz + r * np.cos(TH)], -1)
    Go, Gi = sup(fro), sup(fri)
    _rej(m, Go, cf, 'o', full); _rej(m, Gi, cf, 'i', full)
    for k, on in enumerate(rim):
        if on:
            r0 = 0 if k == 0 else ny - 1; G = np.stack([Gi[r0], .5 * (Gi[r0] + Go[r0]), Go[r0]], 1); _rej(m, G, cf, 'rim', full)
    if not full and cuts:
        for j in (0, nj - 1):
            s = np.linspace(0, 1, nr)[None, :, None]; G = Gi[:, j][:, None, :] + (Go[:, j] - Gi[:, j])[:, None, :] * s; _rej(m, G, cf, 'cut', False)
    return Go, Gi

def relieve(m, X, Z, H, cf=None, base=None, ancho=None):
    """Malla de una función de altura H(x, z) sobre la rejilla X, Z (ni, nj); base = altura del fondo: añade las cuatro paredes laterales."""
    G = np.stack([X, H, Z], -1); _rej(m, G, cf, 'top', False)
    if base is not None:
        for sl, tag in ((G[0, :], 'w'), (G[-1, :], 'w'), (G[:, 0], 'w'), (G[:, -1], 'w')):
            P = np.stack([sl, np.column_stack([sl[:, 0], np.full(len(sl), base), sl[:, 2]])], 0); _rej(m, P, cf, tag, False)
    return G

def disco(m, cx, cz, y, fr, fri=None, nth=48, nr=4, cf=None, kind='cut'):
    """Disco (o anillo) horizontal irregular a la altura y: fr(th) radio exterior, fri(th) interior (por defecto, el centro)."""
    th = np.linspace(0, TAU, nth, endpoint=False); ro = np.array([fr(a) for a in th]); ri = np.array([fri(a) if fri else 0. for a in th])
    s = np.linspace(0, 1, nr)[:, None]; r = ri[None, :] + (ro - ri)[None, :] * s
    G = np.stack([cx + r * np.sin(th)[None, :], np.full(r.shape, y), cz + r * np.cos(th)[None, :]], -1); _rej(m, G, cf, kind, True)
    return G

def ovoide(m, c, R, esc, seed, rug=.08, nu=14, nv=10, corte=None, rot=None):
    """Cuerpo orgánico (lóbulo irregular). corte = (eje, valor, signo): se queda con el lado indicado y se cierra con una cara plana (media laguna, media célula)."""
    cuerpo(m, c, R, esc, (), nu=nu, nv=nv, rug=rug, semilla=seed, rot=rot)

def tubo_ond(m, P, R, ring=8, rug=.1, ph=0.0, cap0=True, cap1=True):
    tubo(m, P, R, ring=ring, cap0=cap0, cap1=cap1, rug=rug, ph=ph)

def ondula(P0, P1, n, amp, seed, k=2.2):
    """Camino de P0 a P1 con ondulaciones suaves perpendiculares (vasos, canalículos, prolongaciones)."""
    P0 = np.asarray(P0, float); P1 = np.asarray(P1, float); t = np.linspace(0, 1, n)[:, None]; P = P0 + (P1 - P0) * t
    d = nrm(P1 - P0); a = np.array([0., 1., 0.]) if abs(d[1]) < .9 else np.array([1., 0., 0.]); u = nrm(np.cross(d, a)); v = np.cross(d, u); r = np.random.default_rng(seed)
    ph = r.uniform(0, 6.28, 2); w = np.sin(np.pi * t)
    return P + amp * w * (np.sin(k * 2 * np.pi * t + ph[0]) * u + np.sin(k * 1.3 * 2 * np.pi * t + ph[1]) * v)

def red_trab(m, caja, sp, p3, rad, seed, cf=None, jit=.38, quita=0., ring=6, ok=None):
    """Red de trabéculas: nudos en una rejilla con sacudida dentro de la caja [(x0,x1),(y0,y1),(z0,z1)] separados sp = (sx, sy, sz); se conectan los vecinos de cada eje con
    probabilidad p3 = (px, py, pz) (la vertical, que soporta la carga, es la más conectada). Cada barra es un tubo con nudos más gruesos. quita = fracción de barras perdidas (osteoporosis).
    Devuelve las barras (para anclar rótulos)."""
    r = np.random.default_rng(seed); ax = [np.arange(c[0], c[1] + 1e-6, s) for c, s in zip(caja, sp)]
    nx, ny, nz = len(ax[0]), len(ax[1]), len(ax[2]); N = np.zeros((nx, ny, nz, 3))
    for i in range(nx):
        for j in range(ny):
            for k in range(nz):
                N[i, j, k] = (ax[0][i], ax[1][j], ax[2][k]) + r.uniform(-jit, jit, 3) * np.array(sp)
    barras = []
    for i in range(nx):
        for j in range(ny):
            for k in range(nz):
                for d, p in enumerate(p3):
                    ii, jj, kk = (i + (d == 0), j + (d == 1), k + (d == 2))
                    if ii < nx and jj < ny and kk < nz and r.uniform() < p and r.uniform() >= quita and (ok is None or ok(N[i, j, k], N[ii, jj, kk])):
                        barras.append((N[i, j, k], N[ii, jj, kk], d))
    for q, (a, b, d) in enumerate(barras):
        P = ondula(a, b, 5, .09 * np.linalg.norm(b - a), seed * 31 + q, 1.0)
        R = rad * (1 + .25 * np.sin(np.pi * np.linspace(0, 1, 5) * 2 + q)) * np.array([1.35, 1, 1, 1, 1.35]) * (.8 + .4 * r.uniform())
        if cf is not None: m.cur = cf(P.mean(0))
        tubo(m, P, R, ring=ring, cap0=True, cap1=True, rug=.12, ph=q)
    return barras
