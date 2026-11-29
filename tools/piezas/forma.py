"""Herramientas de forma para modelar_*.py (dentro de Blender): curvas, marcos de los huesos y separación de los vecinos."""
from bl import *

unit = lambda v: np.asarray(v, float) / np.linalg.norm(v)


def vecinos(V, F):
    N = [set() for _ in V]
    for a, b, c in F:
        N[a] |= {b, c}
        N[b] |= {a, c}
        N[c] |= {a, b}
    return [np.array(sorted(n), int) for n in N]


def partes(P):
    """Componentes de una malla como mallas independientes (para probar si un punto está dentro de cada una)."""
    V, F = P
    c, k = componentes(V, F)
    return [(V, F[c[F[:, 0]] == i]) for i in range(k)]


def separar(V, F, obst, hueco=0.00015, it=30, fijo=None, suave=2, margen=0.004):
    """Aparta la malla de los obstáculos (lista de (V, F) cerrados): cada vértice que entra en uno o queda a menos de
    «hueco» se desplaza hacia fuera, y el desplazamiento se reparte entre sus vecinos."""
    lo, hi = V.min(0) - margen, V.max(0) + margen
    T = [arbol(o) for o in obst if len(o[1]) and not ((o[0][o[1].ravel()].max(0) < lo).any() or (o[0][o[1].ravel()].min(0) > hi).any())]
    N = vecinos(V, F)
    V = V.copy()
    mal = 0
    for _ in range(it):
        D = np.zeros_like(V)
        mal = 0
        for i, p in enumerate(V):
            for t in T:
                co, no, _k, d = t.find_nearest(Vector(p))
                if d > hueco + 0.004:
                    continue
                den = dentro(t, p)
                if den or d < hueco * .98:
                    u = (np.array(co) - p) if den else (p - np.array(co))
                    L = np.linalg.norm(u)
                    u = u / L if L > 1e-9 else np.array(no)
                    D[i] += u * ((d + hueco) if den else (hueco - d))
                    mal += 1
        if not mal:
            break
        if fijo is not None:
            D[fijo] = 0
        S = D.copy()
        for _k in range(suave):
            S = np.array([0.5 * S[i] + 0.5 * S[n].mean(0) for i, n in enumerate(N)])
        V += np.where(np.linalg.norm(D, axis=1, keepdims=True) > 0, D, S)
    print('separar: contactos en la última pasada', mal)
    return V


def marco_hueso(V, distal=(0, -1, 0)):
    """Centro, eje hacia distal y extremos (mínimo y máximo a lo largo del eje) de un hueso largo."""
    c = V.mean(0)
    ax = np.linalg.svd(V - c, full_matrices=False)[2][0]
    ax = ax * np.sign(ax @ np.array(distal, float))
    t = (V - c) @ ax
    return c, ax, t.min(), t.max()


def curva(P, n):
    """Remuestrea a n puntos una polilínea con Catmull-Rom, con paso uniforme en longitud (las columnas extra se interpolan igual)."""
    P = np.asarray(P, float)
    Q = np.vstack([2 * P[0] - P[1], P, 2 * P[-1] - P[-2]])
    out = []
    for k in range(1, len(Q) - 2):
        a, b, c, d = Q[k - 1:k + 3]
        for u in np.linspace(0, 1, 24, endpoint=False):
            out.append(0.5 * ((2 * b) + (c - a) * u + (2 * a - 5 * b + 4 * c - d) * u * u + (3 * b - 3 * c + d - a) * u ** 3))
    out = np.array(out + [P[-1]])
    L = np.r_[0, np.cumsum(np.linalg.norm(np.diff(out[:, :3], axis=0), axis=1))]
    x = np.linspace(0, L[-1], n)
    return np.stack([np.interp(x, L, out[:, j]) for j in range(out.shape[1])], 1)


def secciones(X, D, W, T, k, exp=.8):
    """Contornos ovalados: X centros, D dirección del grosor, W ancho y T grosor por sección. Devuelve tangentes y contornos."""
    tan = np.gradient(X, axis=0)
    tan /= np.linalg.norm(tan, axis=1, keepdims=True)
    D = D - (D * tan).sum(1, keepdims=True) * tan
    D /= np.linalg.norm(D, axis=1, keepdims=True)
    B = np.cross(tan, D)
    an = np.linspace(0, 2 * np.pi, k, endpoint=False)
    q = lambda v: np.sign(v) * np.abs(v) ** exp
    return tan, (X[:, None] + B[:, None] * (W / 2)[:, None, None] * q(np.cos(an))[None, :, None]
                 + D[:, None] * (T / 2)[:, None, None] * q(np.sin(an))[None, :, None])


def majorante(x, h):
    """Menor función cóncava que queda por encima de h(x): el perfil de una banda tensa apoyada en los relieves."""
    k = [i for i in range(len(x)) if np.isfinite(h[i])]
    P = []
    for i in k:
        while len(P) >= 2 and (h[P[-1]] - h[P[-2]]) * (x[i] - x[P[-2]]) <= (h[i] - h[P[-2]]) * (x[P[-1]] - x[P[-2]]):
            P.pop()
        P.append(i)
    return np.interp(x, x[P], h[P])


def banda(t, P0, P1, d, w0, w1, NU, NV, grosor, hueco=.0001, medio=1.0, lejos=.04, filos=.35, ondas=0.0, techo=None, inclina=0.0, pasadas=12):
    """Banda tensa de P0 a P1 apoyada por fuera (dirección d) sobre lo que contiene el árbol t. w0, w1: anchos en los extremos;
    medio: factor del ancho en el centro; techo: árbol que limita el grosor por fuera; inclina: desvío oblicuo de la banda (m).
    Devuelve una malla cerrada con los bordes más finos."""
    P0, P1, d = np.asarray(P0, float), np.asarray(P1, float), unit(d)
    e = P1 - P0
    L = np.linalg.norm(e - e @ d * d)
    e1 = unit(e - e @ d * d)
    e2 = np.cross(d, e1)
    U = np.linspace(0, 1, NU)
    Vv = np.linspace(-.5, .5, NV)
    H = np.full((NU, NV), np.nan)
    Q = np.zeros((NU, NV, 3))
    base = P0 - P0 @ d * d
    for i, u in enumerate(U):
        w = (w0 + (w1 - w0) * u) * (1 + (medio - 1) * 4 * u * (1 - u))
        for j, v in enumerate(Vv):
            q = base + e1 * (L * u) + e2 * (w * v + inclina * (u - .5)) + e1 * (ondas * np.sin(7 * v + 2) * (1 if u > .5 else -1) * abs(2 * u - 1) ** 2)
            Q[i, j] = q
            top = q + d * (max(P0 @ d, P1 @ d) + lejos)
            h = rayo(t, top, -d, 2 * lejos)
            if h:
                H[i, j] = h[0] @ d
    S = np.stack([majorante(U, H[:, j]) for j in range(NV)], 1)
    for _ in range(pasadas):
        A = suavizar_rejilla(S[..., None], 1)[..., 0]
        S = np.where(np.isfinite(H), np.maximum(A, H), A)
    if techo is not None:                                  # la banda tensa baja donde tocaría lo que pasa por encima
        for i in range(NU):
            for j in range(NV):
                if np.isfinite(H[i, j]):
                    h = rayo(techo, Q[i, j] + d * (H[i, j] + .00005), d, .006)
                    if h:
                        S[i, j] = max(H[i, j], min(S[i, j], h[0] @ d - hueco - .0004))
    g = grosor * (filos + (1 - filos) * np.minimum(1, (0.5 - np.abs(Vv)) * 6))[None, :] * np.ones((NU, 1))
    g = g * (1 - .45 * np.abs(2 * U - 1) ** 6)[:, None]
    B = Q + d * (S + hueco)[..., None]
    if techo is not None:                                  # no toca lo que pasa por encima (tendones, retináculo)
        for i in range(NU):
            for j in range(NV):
                h = rayo(techo, B[i, j] - d * .0005, d, .006)
                if h:
                    g[i, j] = max(.00012, min(g[i, j], (h[1] - .0005) * .8))
        g = suavizar_rejilla(g[..., None], 2)[..., 0]
    T = Q + d * (S + hueco + g)[..., None]
    return lamina(T, B)
