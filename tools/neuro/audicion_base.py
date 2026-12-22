#!/usr/bin/env python3
"""B12.6 · Audición y equilibrio: utilidades comunes de tools/neuro/audicion*.py (Blender, sin primitivas).
Todo se calcula con numpy y se pasa a Blender con from_pydata; color por vértice (m.cur es el color de lo siguiente que se añade).
Sistema: (x, y, z) del esquema; Blender (X, Y, Z) = (x, −z, y), el exportador glTF (y arriba) devuelve el esquema."""
import json, math, os, sys, importlib.util
import numpy as np

AQUI = os.path.dirname(os.path.abspath(__file__))
def _carga(nom, f):
    sp = importlib.util.spec_from_file_location(nom, os.path.join(AQUI, f)); m = importlib.util.module_from_spec(sp); sp.loader.exec_module(m); return m
SC = _carga('sarcomero_ayudas', 'sarcomero.py'); NE = SC.NE
nrm, smooth_path, frames, Malla, tubo, ruido, cuerpo = NE.nrm, NE.smooth_path, NE.frames, NE.Malla, NE.tubo, NE.ruido, NE.cuerpo
MC, lin, lobulo = SC.MC, SC.lin, SC.lobulo

PZ = {}; LAB = []; EXTRA = {}

def pz(nombre, vistas, es, en, color, rol='', s=None, i=None, op=1.0, vc=True, o=(0., 0., 0.)):
    """Registra una pieza. vistas = vistas donde existe; s = pasos (None: todos); i = variantes (None: todas); o = pivote (la pieza se exporta con su origen ahí)."""
    m = MC(); PZ[nombre] = dict(m=m, meta=dict(v=list(vistas), s=s, i=i, es=es, en=en, c=color, op=op, rol=rol, vc=int(vc), o=[float(x) for x in o]), morph={})
    return m

def rot(vs, steps, k, p, q, i=None, zb=None):
    LAB.append(dict(v=list(vs), s=steps, k=k, p=p, q=[round(float(x), 2) for x in q], i=i, zb=zb))

def unit(*a): return nrm(np.array(a, float))

def cerrada(ctrl, n):
    """Spline cerrada (Catmull-Rom periódica) por puntos de control 2D/3D: n puntos."""
    P = np.asarray(ctrl, float); k = len(P); out = []
    for i in range(n):
        u = i / n * k; a = int(u) % k; t = u - int(u)
        p0, p1, p2, p3 = P[(a - 1) % k], P[a], P[(a + 1) % k], P[(a + 2) % k]
        out.append(.5 * ((2 * p1) + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t + (-p0 + 3 * p1 - 3 * p2 + p3) * t ** 3))
    return np.array(out)

def onda1(n, amp, k, seed):
    r = np.random.default_rng(seed); t = np.linspace(0, 1, n); s = 0
    for q in range(3): s = s + r.uniform(.5, 1) * np.sin(t * k * r.uniform(.7, 1.6) * 2 * math.pi + r.uniform(0, 6.28))
    return 1 + amp * s / 3

def malla_rejilla(m, G, cerrado_j=False, cerrado_i=False, volteo=False):
    """Superficie por una rejilla G (ni, nj, 3): caras entre filas i e i+1, columnas j y j+1 (cerrada en j o en i si se pide)."""
    G = np.asarray(G, float); ni, nj = G.shape[:2]; V = G.reshape(-1, 3); F = []
    ri = ni if cerrado_i else ni - 1; rj = nj if cerrado_j else nj - 1
    for i in range(ri):
        for j in range(rj):
            a = i * nj + j; b = i * nj + (j + 1) % nj; c = ((i + 1) % ni) * nj + (j + 1) % nj; d = ((i + 1) % ni) * nj + j
            F += [(a, c, b), (a, d, c)] if volteo else [(a, b, c), (a, c, d)]
    m.add(V, F)

def tapa_abanico(m, ring_pts, centro, invertir=False):
    """Tapa un anillo de puntos (k,3) con un abanico al centro."""
    k = len(ring_pts); V = np.vstack([ring_pts, np.asarray(centro, float)[None]]); F = [((j + 1) % k, j, k) if invertir else (j, (j + 1) % k, k) for j in range(k)]
    m.add(V, F)

def prisma(m, contorno, z0, z1, n=8, tapas=True, rug=0.0, semilla=0, ease=0.0, esc=None):
    """Barrido de un contorno 2D cerrado (k,2) a lo largo de z (de z0 a z1). ease = redondeo de los extremos (fracción del largo). esc(z) opcional = escala del contorno.
    Las tapas son abanicos al centro (contornos estrellados). Devuelve el anillo central."""
    C = np.asarray(contorno, float); k = len(C); cen = C.mean(0); rr = np.random.default_rng(semilla); ph = rr.uniform(0, 6.28, 3)
    zs = np.linspace(z0, z1, n); G = []
    for i, z in enumerate(zs):
        t = (z - z0) / (z1 - z0); s = 1.0
        if ease > 0: s = math.sqrt(max(0, 1 - max(0, (ease - min(t, 1 - t)) / ease) ** 2)) * .93 + .07
        if esc: s *= esc(z)
        R = (C - cen) * s + cen
        if rug:
            a = np.arctan2(C[:, 1] - cen[1], C[:, 0] - cen[0])
            R = cen + (R - cen) * (1 + rug * (np.sin(2 * a + ph[0] + .7 * i) * .6 + np.sin(3 * a + ph[1] - .4 * i) * .4))[:, None]
        G.append(np.column_stack([R, np.full(k, z)]))
    G = np.array(G); malla_rejilla(m, G, cerrado_j=True)
    if tapas:
        tapa_abanico(m, G[0], (cen[0], cen[1], z0), invertir=True); tapa_abanico(m, G[-1], (cen[0], cen[1], z1))
    return G

def lamina_param(m, f, nu, nv, doble=False):
    """Hoja paramétrica f(u,v)→(x,y,z), u,v ∈ [0,1] (una cara; el visor dibuja las dos)."""
    G = np.array([[f(i / (nu - 1), j / (nv - 1)) for j in range(nv)] for i in range(nu)], float); malla_rejilla(m, G)
    return G

def barrido_el(m, P, a, b, ring=14, cap0=True, cap1=True, rug=0.0, ph=0.0, ejeb=None, torsion=None):
    """Tubo de sección elíptica: semieje a (en N) y b (en B), variables a lo largo de P. ejeb = vector fijo para orientar B (por ejemplo, la normal del plano)."""
    P = np.asarray(P, float); n = len(P); a = np.broadcast_to(np.asarray(a, float), (n,)); b = np.broadcast_to(np.asarray(b, float), (n,))
    T = nrm(np.gradient(P, axis=0))
    if ejeb is not None:
        eb = nrm(np.asarray(ejeb, float)); Nn = nrm(np.cross(T, eb)); Bn = nrm(np.cross(Nn, T)); Nn = nrm(np.cross(Bn, T))
    else: T, Nn, Bn = frames(P)
    th = np.linspace(0, 2 * math.pi, ring, endpoint=False); G = []
    for i in range(n):
        k = 1 + (rug * (.6 * np.sin(2 * th + ph + .31 * i) + .4 * np.sin(3 * th - 1.3 * ph + .17 * i + 1.0)) if rug else 0)
        G.append(P[i] + np.outer(np.cos(th) * a[i] * k, Nn[i]) + np.outer(np.sin(th) * b[i] * k, Bn[i]))
    G = np.array(G); malla_rejilla(m, G, cerrado_j=True)
    if cap0:
        c = P[0] - T[0] * max(a[0], b[0], 1e-3) * .55; tapa_abanico(m, G[0], c, invertir=True)
    if cap1:
        c = P[-1] + T[-1] * max(a[-1], b[-1], 1e-3) * .55; tapa_abanico(m, G[-1], c)
    return G, T, Nn, Bn

def ordena_cara(m):
    pass

def conv(V, piv):
    V = np.asarray(V, float) - np.asarray(piv, float)
    return [(float(p[0]), float(-p[2]), float(p[1])) for p in V]

def cristal(m, c, R, seed, col=None):
    """Cristal (otoconia): romboedro irregular y alargado, con las 6 caras desplazadas al azar (ni cubo ni esfera: ocho vértices calculados)."""
    rr = np.random.default_rng(seed)
    base = np.array([[-1, -1, -1], [1, -1, -1], [1, 1, -1], [-1, 1, -1], [-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1]], float)
    base[:, 2] *= 1.9; base[base[:, 2] > 0, 0] += .55; base[base[:, 2] < 0, 0] -= .55
    base *= rr.uniform(.8, 1.2, base.shape)
    # puntas de los extremos (el otolito es un cristal de calcita con extremos aguzados)
    pts = np.vstack([base, [[0, 0, -2.6]], [[0, 0, 2.6]]]) * R
    Q = np.linalg.qr(rr.normal(size=(3, 3)))[0]; pts = pts @ Q.T + np.asarray(c, float)
    F = [(0, 2, 1), (0, 3, 2), (4, 5, 6), (4, 6, 7), (0, 1, 5), (0, 5, 4), (1, 2, 6), (1, 6, 5), (2, 3, 7), (2, 7, 6), (3, 0, 4), (3, 4, 7)]
    # caras de los extremos reemplazadas por pirámides
    F = [(0, 1, 5), (0, 5, 4), (1, 2, 6), (1, 6, 5), (2, 3, 7), (2, 7, 6), (3, 0, 4), (3, 4, 7), (8, 1, 0), (8, 2, 1), (8, 3, 2), (8, 0, 3), (9, 4, 5), (9, 5, 6), (9, 6, 7), (9, 7, 4)]
    m.add(pts, F)
