"""Trazado de los haces (B11.3, segunda pasada): curva suavizada y medidas. Sin Blender (lo usan construir.py y medir_trazos.py).

Un haz pasa por los puntos medidos en las mallas, pero un spline que interpola puntos poco regulares hace bucles, cruces y ganchos.
Aquí la curva (1) interpola con Catmull-Rom centrípeto (sin cúspides ni bucles dentro de un tramo), (2) se remuestrea cada ~0,5 mm y
(3) se suaviza con un filtro gaussiano en longitud de arco, con los extremos fijos y la tangente de entrada y salida conservada,
(4) y se comprueba: curvatura máxima, tramo que se acerca a sí mismo y desvío respecto a los puntos medidos."""
import math

SIGMA = 2.2      # mm: anchura del filtro gaussiano (longitud de arco)
PASO = 0.5       # mm entre muestras


def _d(a, b): return math.dist(a[:3], b[:3])


def centripeta(P, paso=PASO):
    """Catmull-Rom centrípeto (alfa = 0,5) por los puntos (x, y, z, r); devuelve muestras de ~paso mm."""
    n = len(P)
    if n == 2:
        k = max(2, int(_d(P[0], P[1]) / paso))
        return [[P[0][m] + (P[1][m] - P[0][m]) * j / k for m in range(4)] for j in range(k)] + [list(P[1])]
    Q = [list(p) for p in P]
    Q = [[2 * Q[0][m] - Q[1][m] for m in range(4)]] + Q + [[2 * Q[-1][m] - Q[-2][m] for m in range(4)]]
    out = []
    for i in range(1, len(Q) - 2):
        p0, p1, p2, p3 = Q[i - 1], Q[i], Q[i + 1], Q[i + 2]
        t0 = 0.0
        t1 = t0 + max(_d(p0, p1), 1e-6) ** 0.5
        t2 = t1 + max(_d(p1, p2), 1e-6) ** 0.5
        t3 = t2 + max(_d(p2, p3), 1e-6) ** 0.5
        k = max(2, int(_d(p1, p2) / paso))
        for j in range(k):
            t = t1 + (t2 - t1) * j / k
            q = []
            for m in range(3):
                a1 = [(t1 - t) / (t1 - t0) * p0[m] + (t - t0) / (t1 - t0) * p1[m]][0]
                a2 = (t2 - t) / (t2 - t1) * p1[m] + (t - t1) / (t2 - t1) * p2[m]
                a3 = (t3 - t) / (t3 - t2) * p2[m] + (t - t2) / (t3 - t2) * p3[m]
                b1 = (t2 - t) / (t2 - t0) * a1 + (t - t0) / (t2 - t0) * a2
                b2 = (t3 - t) / (t3 - t1) * a2 + (t - t1) / (t3 - t1) * a3
                q.append((t2 - t) / (t2 - t1) * b1 + (t - t1) / (t2 - t1) * b2)
            q.append(p1[3] + (p2[3] - p1[3]) * j / k)
            out.append(q)
    out.append(list(P[-1]))
    return out


def _uniforme(S, paso=PASO):
    """remuestrea a longitud de arco uniforme"""
    L = [0.0]
    for i in range(1, len(S)): L.append(L[-1] + _d(S[i], S[i - 1]))
    tot = L[-1]; n = max(3, int(round(tot / paso)))
    out, j = [], 0
    for i in range(n + 1):
        s = tot * i / n
        while j < len(L) - 2 and L[j + 1] < s: j += 1
        f = (s - L[j]) / ((L[j + 1] - L[j]) or 1)
        out.append([S[j][m] + (S[j + 1][m] - S[j][m]) * f for m in range(4)])
    return out


def suavizar(P, sigma=SIGMA, paso=PASO):
    """curva suavizada por los puntos P. Devuelve muestras [x, y, z, r] a ~paso mm, extremos conservados."""
    S = _uniforme(centripeta(P, paso), paso)
    n = len(S)
    k = int(math.ceil(3 * sigma / paso))
    w = [math.exp(-0.5 * (i * paso / sigma) ** 2) for i in range(-k, k + 1)]
    # relleno en los extremos por reflexión puntual (conserva posición y tangente del extremo)
    pre = [[2 * S[0][m] - S[min(i, n - 1)][m] for m in range(3)] for i in range(k, 0, -1)]
    post = [[2 * S[-1][m] - S[max(n - 1 - i, 0)][m] for m in range(3)] for i in range(1, k + 1)]
    E = pre + [s[:3] for s in S] + post
    out = []
    for i in range(n):
        acc = [0.0, 0.0, 0.0]; ws = 0.0
        for j, ww in enumerate(w):
            q = E[i + j]
            for m in range(3): acc[m] += ww * q[m]
            ws += ww
        out.append([acc[0] / ws, acc[1] / ws, acc[2] / ws, S[i][3]])
    out[0][:3] = S[0][:3]; out[-1][:3] = S[-1][:3]
    return out


def medidas(S, P=None, rmin=None):
    """curvatura máxima (1/mm) y su radio de giro, autoacercamiento (mm) y desvío a los puntos medidos (mm)"""
    n = len(S); paso = _d(S[0], S[1]) if n > 1 else 1
    kmax, kat = 0.0, 0
    for i in range(1, n - 1):
        a = [S[i][m] - S[i - 1][m] for m in range(3)]; b = [S[i + 1][m] - S[i][m] for m in range(3)]
        la = math.sqrt(sum(x * x for x in a)) or 1e-9; lb = math.sqrt(sum(x * x for x in b)) or 1e-9
        c = max(-1, min(1, sum(a[m] * b[m] for m in range(3)) / (la * lb)))
        k = math.acos(c) / ((la + lb) / 2)
        if k > kmax: kmax, kat = k, i
    # autoacercamiento: mínima distancia entre muestras separadas por más de 5 radios + 4 mm de arco
    L = [0.0]
    for i in range(1, n): L.append(L[-1] + _d(S[i], S[i - 1]))
    dmin, par = 1e9, None
    for i in range(0, n, 2):
        r = S[i][3]; lim = 5 * r + 4
        for j in range(i + 1, n, 2):
            if L[j] - L[i] < lim: continue
            d = _d(S[i], S[j])
            if d < dmin: dmin, par = d, (i, j)
    dev = 0.0
    if P:
        for p in P:
            dev = max(dev, min(_d(p, s) for s in S[::2]))
    return {'r_local': S[kat][3], 'kmax': kmax, 'radio_giro': (1 / kmax if kmax else 1e9), 'kat': kat, 'autodist': dmin, 'par': par, 'largo': L[-1], 'dev': dev,
            'rmin': min(s[3] for s in S), 'rmax': max(s[3] for s in S)}


RATIO = 1.6      # el radio de giro mínimo debe ser al menos RATIO veces el radio local del tubo (así no se pliega)
DESV_MAX = 1.4   # mm: lo más que la curva puede alejarse de un punto medido


def trazar(P):
    """curva final de una rama: el filtro más estrecho con el que el tubo no se pliega ni se desvía más de DESV_MAX de los puntos medidos"""
    mejor = None
    for sg in (2.2, 2.7, 3.2, 3.7, 4.2):
        S = suavizar(P, sg); m = medidas(S, P); m['sigma'] = sg
        ok = m['radio_giro'] >= RATIO * m['r_local'] and m['dev'] <= DESV_MAX
        if mejor is None or (ok and not mejor[2]): mejor = (S, m, ok)
        if ok: break
    return mejor
