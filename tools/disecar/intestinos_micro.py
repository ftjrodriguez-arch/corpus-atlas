"""Escenas microscópicas de «Intestinos» (disecar/intestinos.js): la pared por capas, la vellosidad y la microbiota.
Se lanza desde intestinos.py: blender -b --factory-startup -P tools/disecar/intestinos.py -- <carpeta> pared vello biota glb
Todo es modelado propio, a escala relativa declarada en pantalla. Las medidas van en mm de la escena, no en las reales."""
import math, sys, numpy as np
I = sys.modules['__main__']
pon, guarda, alisa, cinta, orienta, junta, vaso, LIN = I.pon, I.guarda, I.alisa, I.cinta, I.orienta, I.junta, I.vaso, I.LIN
rejilla, campo_tubos, sU, elip, M_, ru, curva, segs, mx, mn, f32 = I.rejilla, I.campo_tubos, I.sU, I.elip, I.M_, I.ru, I.curva, I.segs, I.mx, I.mn, I.f32
sX, remuestra = I.sX, I.remuestra
uni = lambda v: v / (np.linalg.norm(v, axis=-1, keepdims=True) + 1e-12)
ss = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
PI2 = 2 * math.pi
# ════════ la pared: tres muestras de tubo, cada capa más corta por arriba que la de dentro ════════
def manga(n, cx, ro, ri, y0, y1, m, k, ko=0):
    """capa cerrada entre dos radios ro(y, θ) y ri(y, θ), de y0 a y1; m puntos por vuelta, k a lo alto (ko en la cara de fuera)"""
    ko = ko or k; th = np.arange(m) / m * PI2
    def f(r, k_): Y, H = np.meshgrid(np.linspace(y0, y1, k_), th, indexing='ij'); q = r(Y, H); return np.stack([cx + q * np.sin(H), Y, q * np.cos(H)], -1)
    O, D = f(ro, ko), f(ri, k); V = np.concatenate([O.reshape(-1, 3), D.reshape(-1, 3), O[0], D[0], O[-1], D[-1]]); qi = ko * m; q = (ko + k) * m; j = np.arange(m); jj = (j + 1) % m
    c = lambda a, b: np.concatenate([np.stack([a + j, a + jj, b + jj], 1), np.stack([a + j, b + jj, b + j], 1)]); T = np.concatenate([cinta(ko, m, 1), cinta(k, m, -1, qi), c(q, q + m)[:, ::-1], c(q + 2 * m, q + 3 * m)]); pon(n, V, orienta(V, T), True)
def dedos(cx, f, y0, y1, sep, alto, r0, libre, r):
    """vellosidades: dedos cerrados y algo desiguales, repartidos sin rejilla sobre la cara interna r = f(y, θ)"""
    n = int((y1 - y0) * PI2 * 30 / sep ** 2 * 30); Y, H = r.uniform(y0 + 1.2, y1 - 1.2, n), r.uniform(0, PI2, n); e = .05; pt = lambda y, h: (lambda q: np.stack([cx + q * np.sin(h), y, q * np.cos(h)], -1))(f(y, h)); P = pt(Y, H); a, b = (pt(Y + e, H) - P) / e, (pt(Y, H + e / 30) - P) / e * 30; N = np.cross(a, b); ar = np.linalg.norm(N, axis=1); N = uni(N); N *= np.sign(-(N[:, 0] * np.sin(H) + N[:, 2] * np.cos(H)))[:, None]
    ok = (r.random(n) < ar / np.quantile(ar, .995)) & (libre(Y, H) < .35); P, N = P[ok], N[ok]; H = H[ok]; g = {}; L = []; k = 7
    for p, u, h in zip(P, N, H):
        c = tuple(np.floor(p / sep).astype(int)); d = sep * r.uniform(.86, 1.06)
        if any(((p - q) ** 2).sum() < d * d for i in (-1, 0, 1) for j in (-1, 0, 1) for m in (-1, 0, 1) for q in g.get((c[0] + i, c[1] + j, c[2] + m), ())): continue
        g.setdefault(c, []).append(p); eje = np.array([-math.sin(h), 0, -math.cos(h)]); u = uni(u + .35 * eje + r.normal(0, .10, 3)); t = uni(np.cross(u, [.31, .8, .52])); w = np.cross(u, t); l = alto * r.uniform(.78, 1.15); q = r0 * r.uniform(.88, 1.1); w0 = r.uniform(0, 6); an = np.arange(k) / k * PI2 + w0; co = (np.cos(an)[:, None] * t + np.sin(an)[:, None] * w * .82); cu = r.normal(0, .12, 3) * l
        A = [p + u * (l * z) + cu * z * z + co * q * e_ for z, e_ in ((-.2, 1.1), (.5, 1.), (.84, .86), (.97, .5))] + [[p + u * l * 1.02 + cu]]; j = np.arange(k); jj = (j + 1) % k; T = np.concatenate([cinta(4, k, 1), np.stack([0 * j + 4 * k, 3 * k + j, 3 * k + jj], 1), np.stack([0 * j[1:-1], j[2:], j[1:-1]], 1)]); V = np.concatenate(A); L.append((V, orienta(V - p, T)))
    print('   vellosidades', len(L)); return L
def tiras(cx, R, cs, an, gr, y0, y1, m, k):
    """tres bandas de músculo (tenias): cerradas, de borde fino, sobre el radio R(y, θ)"""
    L = []
    for c in cs:
        h = np.linspace(-1, 1, m); q = np.r_[h, h[::-1][1:-1]]; g = np.r_[gr * np.sqrt(mx(1 - np.abs(h) ** 3, 0)), 0 * h[1:-1]]; n = len(q); y = np.linspace(y0, y1, k); Y, Q = np.meshgrid(y, c + q * an, indexing='ij'); r_ = R(Y, Q) + g; V = np.stack([cx + r_ * np.sin(Q), Y, r_ * np.cos(Q)], -1).reshape(-1, 3); C = lambda o, s_: [(o + a, o + b, o + d)[::s_] for i in range(m - 1) for a, b, d in ((i, i + 1, (n - i) % n if i else 0), (i + 1, (n - i - 1) % n if i + 1 < m - 1 else m - 1, (n - i) % n if i else 0)) if len({a, b, d}) == 3]
        T = np.concatenate([cinta(k, n, 1), C(0, -1), C((k - 1) * n, 1)]); L.append((V, T))
    return L
def red_(n, cx, R, y0, y1, nt, ny, r, ganglio, sem, haus=None):
    """plexo: malla de cordones sobre un cilindro con ganglios en los nudos"""
    g = np.random.default_rng(sem); N = np.stack(np.meshgrid(np.arange(ny), np.arange(nt), indexing='ij'), -1).astype(float); N[..., 0] = y0 + (N[..., 0] + .5) / ny * (y1 - y0) + g.uniform(-.28, .28, (ny, nt)) * (y1 - y0) / ny; N[..., 1] = (N[..., 1] + (np.arange(ny)[:, None] % 2) * .5 + g.uniform(-.22, .22, (ny, nt))) / nt * PI2; L = []
    def tira(a, b):
        t = np.linspace(0, 1, 13)[:, None]; b = b.copy(); b[1] += PI2 * np.round((a[1] - b[1]) / PI2); q = a * (1 - t) + b * t; q[:, 1] += .035 * np.sin(t[:, 0] * math.pi * 2 + a[0]) * np.sin(t[:, 0] * math.pi); q[:, 0] += .5 * np.sin(t[:, 0] * math.pi); e = r + ganglio * (np.exp(-(t[:, 0] / .13) ** 2) + np.exp(-((1 - t[:, 0]) / .13) ** 2)); R_ = R if haus is None else R + haus(q[:, 0], q[:, 1]); L.append(np.stack([cx + R_ * np.sin(q[:, 1]), q[:, 0], R_ * np.cos(q[:, 1]), e], 1))
    for i in range(ny):
        for j in range(nt):
            tira(N[i, j], N[i, (j + 1) % nt])
            if i < ny - 1: tira(N[i, j], N[i + 1, (j + i % 2) % nt]); g.random() < .55 and tira(N[i, j], N[i + 1, (j + i % 2 - 1) % nt])
    V, T = junta([vaso(q, 1.7, 5) for q in L]); pon(n, V, orienta(V, T))
def v_pared():
    r = np.random.default_rng(4); Y0 = -52.
    def fino(pre, cx, plie, altv, esp, esp2, peyer):
        """delgado: pliegues circulares con eje de submucosa, vellosidades y, en el íleon, una placa de Peyer"""
        pl = np.array(plie); pt = r.uniform(0, PI2, len(pl)); am, an = (7.5, 1.5) if pre == 'j' else (3.6, 1.4)
        lla = lambda H: (lambda q: q + np.round((H - math.pi / 2) / math.pi) * math.pi + math.pi / 2)((lambda d: np.sign(d) * mx(np.abs(d) - .32, 0) * (math.pi / 2) / (math.pi / 2 - .32))(H - math.pi / 2 - np.round((H - math.pi / 2) / math.pi) * math.pi))
        P = lambda Y, H_: (lambda H: sum(am * np.exp(-((Y - y_ - 1.6 * np.sin(H + p_)) / an) ** 2) * (.30 + .70 * np.clip(.62 + .8 * np.cos(H - p_), 0, 1)) for y_, p_ in zip(pl, pt)) * (1 - peyer(Y, H_)))(lla(H_))
        S = lambda a, b=0: (lambda Y, H: a + b * np.sin(7 * H + Y * .2)); w = esp; top = lambda k: 26 + 5.2 * k
        manga(pre + '_ser', cx, S(38.2), S(37.6), Y0, top(0), 72, 24); lo = lambda Y, H: 37.3 + .20 * np.sin(46 * H); manga(pre + '_lon', cx, lo, S(35.8), Y0, top(1), 184, 8); red_(pre + '_mie', cx, 35.15, Y0 + 2, top(1.7), 15, 9, .26, .38, 7 + ord(pre)); ci = lambda Y, H: 34.42 + .22 * np.sin(Y * 2.1); manga(pre + '_cir', cx, ci, S(34.5 - 3.0 * w), Y0, top(2.4), 60, 24, 150); a = 34.5 - 3.0 * w - .1
        red_(pre + '_sup', cx, a - .75, Y0 + 2, top(3.2), 13, 8, .2, .28, 31 + ord(pre)); b = a - 1.5; c = b - 3.4; manga(pre + '_sub', cx, S(b), lambda Y, H: c - P(Y, H) + 0 * Y, Y0, top(4), 80, 130, 12); manga(pre + '_mmu', cx, lambda Y, H: c - .12 - P(Y, H), lambda Y, H: c - .75 - P(Y, H), Y0, top(4.8), 80, 130)
        # mucosa: lámina lisa que sigue los pliegues y, encima, las vellosidades una a una
        d = c - .9; y1 = top(5.8); f = lambda Y, H: d - 1.0 - P(Y, H) - .35 * peyer(Y, H); manga(pre + '_muc', cx, lambda Y, H: d - P(Y, H), f, Y0, y1, 90, 170, 130); V, T = I.PZ[pre + '_muc']; V, T = junta([(V, T), *dedos(cx, f, Y0, y1, esp2, altv, .92, peyer, r)]); pon(pre + '_muc', V, T, True); return a, b, c
    no = lambda Y, H: 0 * Y; hoy = lambda Y, H: 1 - ss(.75, 1.0, np.hypot((Y + 14) / 20, (np.mod(H, PI2) - math.pi) / .62))
    fino('j', -92., [-44, -32.5, -21, -9.5, 2, 13.5, 25, 36, 47], 2.9, 1.15, 2.12, no); a, b, c = fino('i', 0., [-38, -16, 8, 34], 2.1, .85, 2.15, hoy)
    # folículos linfoides de la placa: van de la lámina propia a la submucosa e interrumpen la muscular de la mucosa; asoman a la luz como cúpulas donde no hay vellosidades
    L = []; G = rejilla([-3.4, -3.4, -3.0], [3.4, 3.4, 3.0], .18)
    for q in range(4): F = elip(G.X, G.Y, G.Z, 2.5, 2.7, 1.5) + ru(G.X * .8, G.Y * .8, G.Z * .8, q) * .12; L.append(M_(F.astype(f32), G, 1100, 4))
    O = []; f = 0
    for y in np.arange(-30, 5, 5.8):
        for h in np.arange(-.56, .57, .205):
            hh = math.pi + h + (f % 2) * .1
            if hoy(np.array(y), np.array(hh)) < .8: continue
            V, T = L[(f * 7 + len(O)) % 4]; u, t = np.array([math.sin(hh), 0, math.cos(hh)]), np.array([math.cos(hh), 0, -math.sin(hh)]); O.append((np.array([0, y, 0]) + u * (c - 1.35) + V[:, :1] * t + V[:, 1:2] * np.array([0, 1, 0]) + V[:, 2:] * u, T))
        f += 1
    V, T = junta(O); pon('i_pey', V, orienta(V, T)); print('   folículos', len(O))
    # ── grueso: sin vellosidades; criptas como pozos, tenias y haustras ──
    cx = 100.; hs = lambda Y, H: 3.4 * np.abs(np.cos((Y + 6) / 27. * math.pi)) ** .8 * (.35 + .65 * np.abs(np.sin(1.5 * H)) ** .7); W = lambda q: (lambda Y, H: q + hs(Y, H)); top = lambda k: 26 + 5.2 * k; dt = lambda H: np.abs(np.mod(H - math.pi / 2 + math.pi / 3, PI2 / 3) - math.pi / 3)
    ten = lambda Y, H: 37.55 + hs(Y, H) + 2.6 * (1 - ss(.12, .27, dt(H))); manga('c_ser', cx, lambda Y, H: ten(Y, H) + .85, lambda Y, H: ten(Y, H) + .25, Y0, top(0), 144, 44); V, T = junta(tiras(cx, W(37.5), (math.pi / 2, math.pi * 7 / 6, -math.pi / 6), .19, 2.5, Y0, top(1), 15, 60)); pon('c_lon', V, orienta(V, T), True); red_('c_mie', cx, 36.85, Y0 + 2, top(1.7), 16, 9, .26, .38, 90, hs); manga('c_cir', cx, lambda Y, H: 36.1 + hs(Y, H) + .22 * np.sin(Y * 2.1), W(33.6), Y0, top(2.4), 72, 44, 150)
    red_('c_sup', cx, 32.8, Y0 + 2, top(3.2), 13, 8, .2, .28, 95, hs); manga('c_sub', cx, W(32.0), W(28.6), Y0, top(4), 72, 50); manga('c_mmu', cx, W(28.45), W(27.8), Y0, top(4.8), 72, 50)
    e = 3.1; nv = int(round(PI2 * 26 / e)); paso = e * .87
    def pozo(Y, H):
        f = np.floor((Y - Y0) / paso); o = 0
        for q in (0, 1): g = f + q; yc = Y0 + (g + .5) * paso; u = H / PI2 * nv + (g % 2) * .5; o = mx(o, 1 - ss(.30, .85, np.hypot((u - np.round(u)) * e, Y - yc)))
        return o
    manga('c_muc', cx, W(27.65), lambda Y, H: 25.0 + hs(Y, H) + 1.9 * pozo(Y, H), Y0, top(5.8), 250, 220, 44); guarda('pared')
# ════════ epitelio: una lámina continua, repartida en células que comparten el límite ════════
from mathutils import kdtree, Vector
def dedo(G, P, k=2.):
    """dedo de sección suave por los puntos (x, y, z, r); distancia con signo sin recorte"""
    F = np.full(G.X.shape, 1e3, f32); P = np.asarray(P, float)
    for a, b in zip(P[:-1], P[1:]):
        d = b[:3] - a[:3]; q = [G.X - a[0], G.Y - a[1], G.Z - a[2]]; t = np.clip((q[0] * d[0] + q[1] * d[1] + q[2] * d[2]) / d.dot(d), 0, 1); F = mn(F, np.sqrt((q[0] - t * d[0]) ** 2 + (q[1] - t * d[1]) ** 2 + (q[2] - t * d[2]) ** 2) - (a[3] + (b[3] - a[3]) * t))
    return F.astype(f32)
def arbolkd(P):
    k = kdtree.KDTree(len(P))
    for i, p in enumerate(P): k.insert(p, i)
    k.balance(); return k
def medio_(pol, a, b):
    """recorta un polígono de puntos (posición y normal) por a·p ≤ b"""
    d = [a[0] * q[0] + a[1] * q[1] + a[2] * q[2] - b for q in pol]; O = []; n = len(pol)
    for i in range(n):
        j = (i + 1) % n
        if d[i] <= 0: O.append(pol[i])
        if (d[i] < 0 < d[j]) or (d[j] < 0 < d[i]): t = d[i] / (d[i] - d[j]); O.append(pol[i] + (pol[j] - pol[i]) * t)
    return O
class Epitelio:
    """V, T: superficie del tejido conectivo; caja: planos (a, b) con a·p ≤ b; ancho: distancia entre centros de célula; h(p): alto de la célula"""
    def __init__(s, V, T, caja, ancho, h, r, vueltas=26):
        s.caja = caja; s.lim = {}
        n = np.zeros_like(V); f = np.cross(V[T[:, 1]] - V[T[:, 0]], V[T[:, 2]] - V[T[:, 0]]); [np.add.at(n, T[:, q], f) for q in range(3)]; n = uni(n); e = np.concatenate([T[:, [0, 1]], T[:, [1, 2]], T[:, [2, 0]]]); g = np.bincount(e[:, 0], minlength=len(V))[:, None]
        for _ in range(5): m = n.copy(); np.add.at(m, e[:, 0], n[e[:, 1]] * .8); n = uni(m)
        ar = np.linalg.norm(f, axis=1) / 2; ok = np.ones(len(V), bool)
        for a, b in caja: ok &= V @ np.asarray(a) <= b + 2.5
        N = int(ar[ok[T].all(1)].sum() / (ancho ** 2 * .866)); c = V[T].mean(1); I_ = np.where(ok[T].all(1))[0]; M = c[r.choice(I_, 40 * N, p=ar[I_] / ar[I_].sum())]; S = M[:N].copy()
        kv, km = arbolkd(V), arbolkd(M)
        for _ in range(vueltas):   # centros repartidos por igual sobre la superficie
            k = arbolkd(S); l = np.array([k.find(p)[1] for p in M]); w = np.bincount(l, minlength=N); S2 = np.stack([np.bincount(l, M[:, q], N) for q in range(3)], 1) / mx(w, 1)[:, None]; S = np.array([M[km.find(p)[1]] if w[i] else M[r.integers(len(M))] for i, p in enumerate(S2)])
        k = arbolkd(S); L = np.array([k.find(p)[1] for p in V]); s.S = S; s.nS = np.array([n[kv.find(p)[1]] for p in S]); s.h = h; s.cel = [[] for _ in range(N)]; A = np.c_[V, n]; s.vec = [set() for _ in range(N)]
        for t in T:
            pol = [A[t[0]], A[t[1]], A[t[2]]]; fuera = False
            for a, b in caja:
                d = [a[0] * q[0] + a[1] * q[1] + a[2] * q[2] - b for q in pol]
                if max(d) > 0: pol = medio_(pol, a, b)
                if len(pol) < 3: fuera = True; break
            if fuera: continue
            l = set(L[t].tolist())
            if len(l) == 1: s.cel[l.pop()].append(pol); continue
            cand = [q[1] for q in k.find_n(V[t].mean(0), 7)]
            for i in cand:
                p2 = pol
                for j in cand:
                    if j == i: continue
                    d = S[j] - S[i]; p2 = medio_(p2, d * 2, S[j].dot(S[j]) - S[i].dot(S[i]))
                    if len(p2) < 3: break
                else: s.cel[i].append(p2)
        s.vec = [[q[1] for q in k.find_n(S[i], 13)][1:] for i in range(N)]
    def pieza(s, i, extra, surco=.75, ini=None):
        """célula i cerrada: base en la superficie (o a la altura ini), cara de arriba abombada con un surco fino en el límite"""
        d = {}; P = []; T = []
        for pol in s.cel[i]:
            q = []
            for v in pol:
                c = tuple(np.round(v[:3] * 400).astype(int))
                if c not in d: d[c] = len(P); P.append(v)
                q.append(d[c])
            q = [a for j, a in enumerate(q) if a != q[j - 1]]
            for j in range(1, len(q) - 1):
                if len({q[0], q[j], q[j + 1]}) == 3: T.append((q[0], q[j], q[j + 1]))
        if len(T) < 1: return None
        ck = list(d); P = np.array(P); p, n = P[:, :3], uni(P[:, 3:]); D = np.full(len(p), 9.)
        for j in s.vec[i]: e = s.S[j] - s.S[i]; D = mn(D, ((s.S[j].dot(s.S[j]) - s.S[i].dot(s.S[i])) / 2 - p @ e) / np.linalg.norm(e))
        p = p + uni(s.S[i] - p) * (.055 * np.exp(-(mx(D, 0) / .3) ** 2))[:, None]   # un pelo de holgura entre vecinas: sin él, en los cortes se pelean las dos paredes
        g = surco * np.exp(-(mx(D, 0) / .85) ** 2); H = s.h(p); alto = lambda x: p + n * (H + x(p) - g)[:, None]; up = alto(extra); ba = p if ini is None else alto(ini); T = np.array(T); b = {}
        for t in T.tolist():
            for x, y in ((t[0], t[1]), (t[1], t[2]), (t[2], t[0])): b[(x, y)] = b.get((x, y), 0) + 1
        B = [e for e in b if (e[1], e[0]) not in b]; m = len(p); W = [q for x, y in B for q in (((y, x, x + m), (y, x + m, y + m)) if ck[x] < ck[y] else ((y, x, y + m), (x, x + m, y + m)))]; s.lim.setdefault(i, [(ck[x], ck[y], p[x]) for x, y in B]); ini_ = [x for x, _ in B]
        if ini is None and len(set(ini_)) == len(ini_) and len(B) > 2 and s._lazo(B): V = np.concatenate([up, ba, [s.S[i] if all(np.dot(a, s.S[i]) < b for a, b in s.caja) else p[ini_].mean(0)]]); return V, np.concatenate([T, W, [(y + m, x + m, 2 * m) for x, y in B]])
        return np.concatenate([up, ba]), np.concatenate([T, W, T[:, ::-1] + m])
    def continuo(s, nom):
        """límites de célula sin vecina al otro lado (rendijas), sin contar el borde de la muestra"""
        E = {(a, b) for L in s.lim.values() for a, b, _ in L}; n = m = 0
        for L in s.lim.values():
            for a, b, p in L:
                if any(np.dot(c, p) > d - .05 for c, d in s.caja): continue
                n += 1; m += (b, a) not in E
        print('   RENDIJAS', nom, m, 'de', n, 'lados de célula')
    def centro(s, i): return s.S[i], s.nS[i]
def _lazo(s, B):
    d = dict(B); a = B[0][0]; q = d.get(a); k = 1
    while q is not None and q != a and k <= len(B): q = d.get(q); k += 1
    return q == a and k == len(B)
Epitelio._lazo = _lazo
def nucleo(c, n, a, b, r, m=9, k=12):
    """núcleo ovalado, algo irregular"""
    t = uni(np.cross(n, [.3, .5, .81])); w = np.cross(n, t); f = np.linspace(0, math.pi, m)[1:-1]; h = np.arange(k) / k * PI2; e = 1 + .05 * np.sin(2 * h + r.uniform(0, 6)); V = np.concatenate([c + n * (b * math.cos(x)) + (np.cos(h) * e)[:, None] * t * a * math.sin(x) + (np.sin(h) * e)[:, None] * w * a * math.sin(x) for x in f] + [[c + n * b], [c - n * b]]); o = (m - 2) * k; j = np.arange(k); jj = (j + 1) % k; T = np.concatenate([cinta(m - 2, k, 1), np.stack([0 * j + o, jj, j], 1), np.stack([0 * j + o + 1, o - k + j, o - k + jj], 1)]); return V, orienta(V, T)
def echa(D, n, **k):
    if D: V, T = junta(D); pon(n, V, T, True, **k)
def dentro_(p, caja, m): return all(np.dot(a, p) <= b - m for a, b in caja)
def cajon(G, X, Z, y0): return mx(mx(np.abs(G.X) - X, np.abs(G.Z) - Z), y0 - G.Y)
def pozo_(G, cx, cz, R, y0, r):
    """hueco de una cripta: dedo hacia abajo, algo irregular, con la boca abierta a la superficie"""
    a, b = r.uniform(-1.2, 1.2, 2); return dedo(G, [(cx, 13, cz, R + 6.5), (cx, 1, cz, R + 2.8), (cx, -9, cz, R + .6), (cx + a * .5, y0 * .45, cz + b * .4, R), (cx + a, y0 + R, cz + b, R + .5)])
# ════════ la vellosidad ════════
def v_vello():
    r = np.random.default_rng(11); HV, RV = 104., 17.; X, Z = 118., 46.; caja = [((1, 0, 0), X), ((-1, 0, 0), X), ((0, 0, 1), Z), ((0, 0, -1), Z), ((0, -1, 0), 64.)]
    # vellosidades: dedos algo torcidos, de grosor desigual; eje (x, y, z, r) del tejido conectivo
    def eje(cx, H, R, d, w): return np.array([(cx, -8, 0, R * 1.02), (cx + d * .1, H * .12, 0, R * .98), (cx + d * .5, H * .38, w * .4, R * .93), (cx + d * .75, H * .62, w * .8, R * 1.02), (cx + d * .4, H * .82, w, R * .93), (cx, H - R * .72, w * .8, R * .72)])
    Vi = [(0, HV, RV, 3., -1.5), (-88, 84., 15.5, -3.5, 1.5), (88, 90., 15.8, 3., 1.2)]; EJ = [np.asarray(curva([tuple(q) for q in eje(*v)], 5)) for v in Vi]; Cr = [(-44, 0), (44, 0), (-44, -30.5), (44, -30.5), (-44, 30.5), (44, 30.5)]
    G = rejilla([-X - 7, -72, -Z - 7], [X + 7, HV + 6, Z + 7], 1.25); F = mx(G.Y, -70 - G.Y)
    for E_ in EJ: F = sU(F, dedo(G, E_), 15.)
    F = F + .35 * ru(G.X * .045, G.Y * .045, G.Z * .045, 5) * ss(2, 14, G.Y)
    for (cx, cz) in Cr: F = sX(F, -pozo_(G, cx, cz, 12., -58, r), 6.)
    F = F.astype(f32); V, T = M_(F, G, 40000, 3); ro = lambda p, C: np.min([np.hypot(p[:, 0] - a, p[:, 2] - b) for a, b in C], axis=0); alto = lambda p: 6. + 4. * ss(15, 27, ro(p, Cr)) * ss(-9, -1, p[:, 1]); ex = lambda p: 1.5 * ss(-9, 1, p[:, 1]); E = Epitelio(V, T, caja, 6.3, alto, r); por = {k: [] for k in ('ent', 'cep', 'cal', 'cel', 'mad', 'pan', 'end', 'nuc', 'nuk')}; pg = 0
    for i in range(len(E.S)):
        (c, n), x = E.centro(i), r.random(); y = c[1]; t = ('cal' if x < .10 else 'end' if x > .99 else 'ent') if y > -5 else ('cal' if x < .16 else 'end' if x > .97 else 'cel') if y > -52 else None
        if t is None: pg += 1; t = 'pan' if pg % 2 else 'mad'
        q = E.pieza(i, (lambda p: 0 * p[:, 0]) if t == 'ent' else ex)
        if q is None: continue
        por[t].append(q)
        if t == 'ent': q = E.pieza(i, ex, .75, lambda p: 0 * p[:, 0] + .06); q and por['cep'].append(q)
        if t != 'cal' and dentro_(c, caja, 2.6): h = float(alto(c[None])[0]); por['nuc' if t == 'ent' else 'nuk'].append(nucleo(c + n * h * .31, n, 1.55, h * .20, r, 6, 9))
    E.continuo('vellosidad')
    for k in por: echa(por[k], 'v_' + k); print('   células', k, len(por[k]))
    # tejido conectivo: el mismo sólido, recortado a la muestra
    H_ = rejilla([-X - 2.5, -68, -Z - 2.5], [X + 2.5, HV + 6, Z + 2.5], 1.25); i0 = np.round((H_.lo - G.lo) / G.h).astype(int); F2 = F[tuple(slice(a, a + b) for a, b in zip(i0, H_.n))]; V, T = M_(mx(F2 + .22, cajon(H_, X - .15, Z - .15, -65.5)).astype(f32), H_, 44000, 2); pon('v_lam', V, orienta(V, T), True)
    caja_ = lambda n, y0, y1, on, t: (lambda g: (lambda D: pon(n, *(lambda V, T: (V, orienta(V, T), True))(*M_(D.astype(f32), g, t, 2))))(mx(mx(np.abs(g.X) - X, np.abs(g.Z) - Z), mx(g.Y - y1 - on * np.sin(g.X * .09) * np.cos(g.Z * .1), y0 + on * np.sin(g.X * .09) * np.cos(g.Z * .1) - g.Y))))(rejilla([-X - 2, y0 - 3, -Z - 2], [X + 2, y1 + 3, Z + 2], 1.))
    caja_('v_mmu', -74, -67.5, .6, 5000); caja_('v_sub', -100, -75.6, .6, 7000)
    # vasos: la arteriola sube hasta la punta y se abre en capilares; la red baja bajo el epitelio y se recoge abajo en la vénula
    A, C, Ve, Q = [], [], [], []
    for (cx, H, R, *_), E_ in zip(Vi, EJ):
        o = np.argsort(E_[:, 1]); en = lambda y, k: float(np.interp(y, E_[o, 1], E_[o, k])); rr = lambda y: en(y, 3) - 2.6
        q = lambda h_, y, f=1.: (en(y, 0) + rr(y) * f * math.sin(h_), y, en(y, 2) + rr(y) * f * math.cos(h_)); yt, yb = E_[-1, 1] + .5, 13.; n = 9; hs = np.arange(n) / n * PI2 + .2; on = lambda a, y, i: a + .15 * math.sin(y / 9 + i * 2)
        ta = (*q(5.0, yt + 1, .25), 1.35); A.append(curva([(cx - 7, -84, 7, 1.9), (cx - 7.5, -60, 6, 1.8), (cx - 7.5, -20, 6, 1.7), (*q(4.95, 14, .62), 1.65), (*q(4.95, H * .45, .6), 1.5), (*q(4.95, H * .66, .55), 1.4), ta], 9))
        ven = (*q(1.75, yb - 1, .66), 1.9); Ve.append(curva([ven, (cx + 8, -4, 6, 2.1), (cx + 8, -30, 6, 2.2), (cx + 8, -60, 6, 2.4), (cx + 7, -84, 7, 2.5)], 9))
        for i, a in enumerate(hs):
            ys = np.linspace(yb, yt - 3, 16); col = [(*q(on(a, y, i), y), .85) for y in ys]; top = q(on(a, yt - 3, i), yt - 3)
            C.append(np.asarray(curva([ta[:3] + (.95,), (*(np.array(ta[:3]) * .45 + np.array(top) * .55 + [0, 2.6, 0]), .9), col[-1], *col[-2::-1]], 3)))
            b = hs[(i + 1) % n] + (PI2 if i == n - 1 else 0)
            for y in [yb, *np.arange(20 + (i % 2) * 6, yt - 6, 13)]: C.append(np.array([(*q(on(a, y, i) * (1 - t) + (on(b, y, (i + 1) % n)) * t, y + (3 * math.sin(t * math.pi) if y > yb else 0)), .75 if y > yb else 1.) for t in np.linspace(0, 1, 9)]))
        for a in (.9, 1.75, 2.6): C.append(np.asarray(curva([(*q(a, yb), 1.), (*(np.array(q(a, yb)) * .5 + np.array(ven[:3]) * .5), 1.1), ven[:3] + (1.2,)], 5)))
        Q.append(curva([(en(yt - 9, 0), yt - 9, en(yt - 9, 2) - 1, 2.9), (en(H * .55, 0), H * .55, en(H * .55, 2) - 1, 3.3), (cx + .3, H * .25, -1, 3.2), (cx, -20, -2, 3.), (cx, -55, -2, 3.), (cx, -86, -5, 3.1)], 9))
    xs = np.linspace(-X + 3, X - 3, 13); A.append(np.array([(x, -84.6 + .5 * math.sin(x * .05), 9.5, 2.7) for x in xs])); Ve.append(np.array([(x, -85 + .5 * math.sin(x * .04 + 1), 17.5, 3.4) for x in xs])); Q.append(np.array([(x, -87 + .5 * math.sin(x * .05), -6, 3.3) for x in xs]))
    A += [curva([(cx - 7, -83, 7, 1.9), (cx - 7, -84.6, 9.5, 1.9)], 5) for cx, *_ in Vi]; Ve += [curva([(cx + 7, -83, 7, 2.4), (cx + 7.3, -85.5, 12, 2.4), (cx + 7.5, -85, 17, 2.4)], 6) for cx, *_ in Vi]
    for n, L, m in (('v_art', A, 12), ('v_cap', C, 8), ('v_ven', Ve, 12), ('v_qui', Q, 14)): V, T = junta([vaso(q, 1.8, m) for q in L]); pon(n, V, orienta(V, T))
    puntas('vellosidad', C, A[:3] + Ve[:3])
    LIN['vello'] = dict(HV=HV, RV=RV, art=np.asarray(A[0])[:, :3], ven=np.asarray(Ve[0])[:, :3], qui=np.asarray(Q[0])[:, :3], cap=[c[:, :3] for c in C[:8]], cri=Cr, h=10)
    # ── un enterocito ampliado, a la derecha: orgánulos y microvellosidades ──
    ex, ey = 186., 2.; k = 48; hx = np.arange(k) / k * PI2; Rh = 21 * (1 / np.maximum.reduce([np.abs(np.cos(hx - a)) for a in (0, math.pi / 3, 2 * math.pi / 3)])) ** .7
    y0, y1 = ey - 44, ey + 40; pr = [(.0, .74), (.8, .86), (2.4, .95), (6, .99), (20, .97), (45, .985), (68, 1.), (79, .99), (82.4, .95), (84, .86)]; An = np.stack([np.stack([ex + Rh * f * np.cos(hx), 0 * hx + y0 + d, Rh * f * np.sin(hx)], 1) for d, f in pr]); o = len(pr) * k; V = np.concatenate([An.reshape(-1, 3), [[ex, y0, 0], [ex, y1, 0]]]); j = np.arange(k); jj = (j + 1) % k; T = np.concatenate([cinta(len(pr), k, 1), np.stack([0 * j + o, jj, j], 1), np.stack([0 * j + o + 1, o - k + j, o - k + jj], 1)]); pon('e_cel', V, orienta(V, T))
    V, T = nucleo(np.array([ex, ey - 18, 0]), np.array([0, 1., 0]), 10.5, 14., r, 30, 44); pon('e_nuc', V, T)
    M = []
    for x in np.arange(-24, 25, 4.0):
        for z in np.arange(-26, 27, 4.0 * .87):
            q = x + (int(round((z + 26) / (4 * .87))) % 2) * 2; an = math.atan2(z, q); lim = np.interp(an % PI2, np.r_[hx, PI2], np.r_[Rh, Rh[0]]) * .84
            if math.hypot(q, z) < lim: M.append(vaso(np.array([(ex + q, ey + 39.5, z, 1.45), (ex + q, ey + 48, z, 1.4), (ex + q + r.uniform(-.3, .3), ey + 57 + r.uniform(-.6, .6), z + r.uniform(-.3, .3), 1.3)]), 1.9, 10))
    V, T = junta(M); pon('e_mv', V, orienta(V, T)); print('   microvellosidades', len(M)); MI = []; G = rejilla([-4.4, -8.4, -4.4], [4.4, 8.4, 4.4], .4)
    for k in range(3): F = campo_tubos(G, segs(curva([(-.8 + k * .3, -5, 0, 2.3), (.9, -1, .3, 2.5), (-.5, 4.6, -.3, 2.2)], 6)), .8); MI.append(M_(F.astype(f32), G, 900, 2))
    O = []
    for k in range(60):
        a = k * 2.4; R = 13.6 + 1.6 * (k % 2); y = ey + (-30 + 62 * ((k * .618) % 1)); q = np.array([R * math.cos(a), y, R * math.sin(a)])
        if any(np.linalg.norm((q - o) * [1, .55, 1]) < 5.6 for o in O) or math.hypot(R / 13.4, (y - ey + 18) / 21) < 1 or (q[2] > -6 and -8 < y - ey < 26 and abs(q[0]) < 12.5): continue
        O.append(q)
    L = []
    for k, o in enumerate(O): V, T = MI[k % 3]; w = r.uniform(-.35, .35); c, s_ = math.cos(w), math.sin(w); L.append((V @ np.array([[c, s_, 0], [-s_, c, 0], [0, 0, 1]]) * .82 + o + [ex, 0, 0], T))
    V, T = junta(L); pon('e_mit', V, orienta(V, T)); print('   mitocondrias', len(L)); LIN['ent'] = dict(x=ex, y=ey); guarda('vello')
def puntas(nom, L, otros):
    """extremos de vaso que no tocan otro vaso de la red"""
    L = [np.asarray(q) for q in L]; T_ = L + [np.asarray(q) for q in otros]; n = 0
    for i, q in enumerate(L):
        for p in (q[0], q[-1]): n += not any(j != i and (np.linalg.norm(t[:, :3] - p[:3], axis=1) < t[:, 3] + p[3] + .6).any() for j, t in enumerate([remuestra(t, .8) for t in T_]))
    print('   PUNTAS SUELTAS', nom, n, 'de', 2 * len(L))

# ════════ la microbiota ════════
def v_biota():
    r = np.random.default_rng(23); X, Z = 96., 46.; h = 11.; Cr = [(-46, 0), (42, 0), (-46, -30.5), (42, -30.5), (-46, 30.5), (42, 30.5)]; caja = [((1, 0, 0), X), ((-1, 0, 0), X), ((0, 0, 1), Z), ((0, 0, -1), Z), ((0, -1, 0), 61.)]
    G = rejilla([-X - 7, -72, -Z - 7], [X + 7, 5, Z + 7], 1.2); F = mx(G.Y - .5 * np.sin(G.X * .07) * np.cos(G.Z * .09), -70 - G.Y)
    for (cx, cz) in Cr: F = sX(F, -pozo_(G, cx, cz, 11.8, -53, r), 6.)
    F = F.astype(f32); V, T = M_(F, G, 30000, 3); ro = lambda p, C: np.min([np.hypot(p[:, 0] - a, p[:, 2] - b) for a, b in C], axis=0); alto = lambda p: 6. + (h - 6.) * ss(15, 26, ro(p, Cr)) * ss(-9, -1, p[:, 1]); E = Epitelio(V, T, caja, 6.1, alto, r); por = {k: [] for k in ('col', 'cal', 'mad', 'nuc')}; no = lambda p: 0 * p[:, 0]
    for i in range(len(E.S)):
        c, n = E.centro(i); y = c[1]; t = 'mad' if y < -49 else 'cal' if r.random() < (.18 if y > -5 else .42) else 'col'; q = E.pieza(i, no)
        if q is None: continue
        por[t].append(q)
        if t != 'cal' and dentro_(c, caja, 2.6): q = float(alto(c[None])[0]); por['nuc'].append(nucleo(c + n * q * .31, n, 1.65, q * .19, r, 6, 9))
    E.continuo('colon')
    for k in por: echa(por[k], 'b_' + k); print('   células', k, len(por[k]))
    H_ = rejilla([-X - 2.4, -64.8, -Z - 2.4], [X + 2.4, 5, Z + 2.4], 1.2); i0 = np.round((H_.lo - G.lo) / G.h).astype(int); F2 = F[tuple(slice(a, a + b) for a, b in zip(i0, H_.n))]; V, T = M_(mx(F2 + .22, cajon(H_, X - .15, Z - .15, -62)).astype(f32), H_, 26000, 2); pon('b_lam', V, orienta(V, T), True); L = []
    # en el plano del corte, entre las criptas: suben de un vaso profundo y se abren en dos capilares que rodean las bocas por detrás y por delante
    for x in (-78, -4, 78): L.append(curva([(x, -7.5, 0, 1.7), (x + 1.5, -18, 0, 1.8), (x + 2, -36, 0, 2.), (x, -58.4, 0, 2.2)], 7))
    for a, b in ((-91, -65), (-26, 21), (62, 91)):
        for z in (-16, 16): L.append(curva([(a, -12.6, z, 1.6), (a + 1, -9, z * .5, 1.5), (a + 6, -7.2, 0, 1.6), ((a + b) / 2, -7.5, 0, 1.6), (b - 6, -7.2, 0, 1.6), (b - 1, -9, z * .5, 1.5), (b, -12.6, z, 1.6)], 6))
    for z in (-16, 16): L.append(np.array([(x, -12.6, z, 1.6) for x in np.linspace(-X + 2.5, X - 2.5, 15)]))
    L.append(np.array([(x, -58.4, 0, 2.2) for x in np.linspace(-X + 3, X - 3, 15)]))
    V, T = junta([vaso(q, 1.8, 10) for q in L]); pon('b_cap', V, orienta(V, T)); puntas('colon', L[:9], L[9:]); LIN['bcap'] = [q[:, :3] for q in L]
    # moco: capa interna, pegada y compacta; externa, más suelta y con el borde irregular
    t0, t1, t2 = h + 1.6, h + 27., h + 74.; on = lambda G: 1.2 * np.sin(G.X * .06) * np.cos(G.Z * .08)
    G = rejilla([-X - 2, t0 - 3, -Z - 2], [X + 2, t1 + 4, Z + 2], 1.); V, T = M_(mx(mx(np.abs(G.X) - X, np.abs(G.Z) - Z), mx(t0 - G.Y, G.Y - t1 - on(G))).astype(f32), G, 7000, 2); pon('b_moi', V, orienta(V, T), True)
    G = rejilla([-X - 2, t1 - 3, -Z - 2], [X + 2, t2 + 14, Z + 2], 1.2); V, T = M_(mx(mx(np.abs(G.X) - X, np.abs(G.Z) - Z), mx(t1 + .6 + on(G) - G.Y, G.Y - t2 - 5 * np.sin(G.X * .055 + 1) * np.cos(G.Z * .07) - 2.4 * np.sin(G.X * .13 + G.Z * .1))).astype(f32), G, 9000, 2); pon('b_moe', V, orienta(V, T), True)
    # ── bacterias: moldes con campos de distancia ──
    def molde(f, lo, hi, t, paso=.16): G = rejilla(lo, hi, paso); V, T = M_(f(G).astype(f32), G, t, 2); return V, orienta(V, T)
    tb = lambda G, P, k=.0: campo_tubos(G, segs(curva([tuple(p) for p in P], 6)), k)
    baci = [molde(lambda G, c=c, L=L, w=w: mx(tb(G, [(-L, 0, 0, w), (-L / 3, c, 0, w * 1.02), (L / 3, c, 0, w * 1.02), (L, 0, 0, w)]), .10 * w - .0 - np.abs(G.X) - .10 * w + 0 * G.X) + .16 * np.exp(-(G.X / .35) ** 2), [-L - w - 1, -w - 1, -w - 1], [L + w + 1, w + c + 1, w + 1], 420) for L, w, c in ((3.6, 1.5, .3), (2.8, 1.45, 0.), (4.2, 1.4, .5))]
    coco = molde(lambda G: sU(elip(G.X - 1.25, G.Y, G.Z, 1.45, 1.6, 1.6), elip(G.X + 1.25, G.Y, G.Z, 1.45, 1.6, 1.6), .25), [-3.4, -2.3, -2.3], [3.4, 2.3, 2.3], 380)
    bifi = [molde(lambda G, a=a: campo_tubos(G, segs(curva([(-4.6, 0, 0, 1.35), (-2, .2, 0, 1.1), (0, 0, 0, 1.15)], 5)) + segs(curva([(0, 0, 0, 1.15), (2, 1.5, a, 1.05), (4, 3.2, a, 1.45)], 5)) + segs(curva([(0, 0, 0, 1.15), (2, -1.4, -a, 1.05), (3.7, -3.2, -a, 1.4)], 5)), .5), [-6.6, -5.4, -2.6], [6.2, 5.4, 2.6], 560) for a in (.3, -.4)]
    akk = molde(lambda G: elip(G.X, G.Y, G.Z, 2.1, 1.45, 1.45) + .05 * np.sin(G.X * 2), [-3, -2.4, -2.4], [3, 2.4, 2.4], 300)
    def filam(L, s): t = np.linspace(0, 1, 40); g = np.random.default_rng(s); a, b = g.uniform(0, 6, 2); return vaso(np.stack([(t - .5) * L, 4 * np.sin(t * 5 + a), 3 * np.sin(t * 4 + b), .95 + 0 * t], 1), .9, 8)
    # flagelos de las enterobacterias: hélices finas alrededor del cuerpo
    fl = []
    for k in range(5): a = k * PI2 / 5; t = np.linspace(0, 1, 26); o = np.array([-2.2 + k * .9, 1.35 * math.cos(a), 1.35 * math.sin(a)]); d = uni(np.array([-1.2, math.cos(a), math.sin(a)])); e1 = uni(np.cross(d, [0, 0, 1.])); e2 = np.cross(d, e1); fl.append(vaso(np.c_[o + d * (t * 7.5)[:, None] + .55 * ss(0, .3, t)[:, None] * (np.sin(t * 15)[:, None] * e1 + np.cos(t * 15)[:, None] * e2), 0 * t + .2], .5, 5))
    ente = junta([baci[1], *fl]); clos = molde(lambda G: sU(tb(G, [(-3.8, 0, 0, 1.25), (0, .15, 0, 1.3), (2.6, 0, 0, 1.3)]), elip(G.X - 3.2, G.Y, G.Z, 1.9, 1.75, 1.75), .4), [-6, -2.6, -2.6], [6, 2.6, 2.6], 460)
    oc = []                                                      # esferas ocupadas: ninguna bacteria toca a otra
    def cabe(c, R): return all((c[0] - q[0]) ** 2 + (c[1] - q[1]) ** 2 + (c[2] - q[2]) ** 2 > (R + q[3]) ** 2 for q in oc)
    def gira(): q = uni(r.normal(size=4)); a, b, c, d = q; return np.array([[1 - 2 * (c * c + d * d), 2 * (b * c - a * d), 2 * (b * d + a * c)], [2 * (b * c + a * d), 1 - 2 * (b * b + d * d), 2 * (c * d - a * b)], [2 * (b * d - a * c), 2 * (c * d + a * b), 1 - 2 * (b * b + c * c)]])
    def reparte(n, moldes, cuantos, y0, y1, e=1., R=None):
        L, S = [], []; k = 0; it = 0
        while k < cuantos and it < 40000:
            it += 1; V, T = moldes[k % len(moldes)]; V = V * e; q = R or np.linalg.norm(V, axis=1).max() + .25; c = np.array([r.uniform(-X + q, X - q), r.uniform(y0 + q, y1 - q), r.uniform(-Z + q, Z - q)])
            if not cabe(c, q): continue
            oc.append((*c, q)); L.append(((V @ gira().T) + c, T)); S.append(c); k += 1
        V, T = junta(L); pon(n, V, orienta(V, T)); LIN.setdefault('bac', {})[n] = np.array(S); print('   ', n, k)
    # fibra vegetal: haz de fibrillas enroscadas, en la luz
    fb = []
    for k in range(13): a = k * PI2 / 13; R = 3.4 if k < 9 else 1.3; t = np.linspace(-1, 1, 34); fb.append(vaso(np.stack([t * 46 + r.uniform(-4, 4), 100 + 5 * np.sin(t * 2) + R * np.cos(a + t * 3), 4 * np.cos(t * 2.4) + R * np.sin(a + t * 3), .9 + .15 * np.sin(t * 9 + k)], 1), 1.6, 7))
    V, T = junta(fb); pon('b_fib', V, orienta(V, T)); LIN['fib'] = np.stack([np.linspace(-46, 46, 16), 100 + 5 * np.sin(np.linspace(-1, 1, 16) * 2), 4 * np.cos(np.linspace(-1, 1, 16) * 2.4)], 1); oc += [(x, y, z, 6.5) for x, y, z in np.stack([np.linspace(-48, 48, 20), 100 + 5 * np.sin(np.linspace(-1, 1, 20) * 2), 4 * np.cos(np.linspace(-1, 1, 20) * 2.4)], 1)]
    y1, y2 = t1 + 3, t2 - 6; top = 132
    cad = lambda n: junta([(coco[0] + [i * 5.3 - (n - 1) * 2.65, .8 * math.sin(i * 1.3), .5 * math.cos(i * 2)], coco[1]) for i in range(n)])
    reparte('b_fil', [filam(34, 1), filam(28, 2)], 5, t2 + 4, top, R=15.5); reparte('b_coc', [cad(4), cad(3)], 9, y1, top); reparte('b_ent', [ente], 9, y2, top); reparte('b_clo', [clos], 7, y2, top); reparte('b_bif', bifi, 18, y1 + 8, top); reparte('b_bact', [baci[0], baci[2]], 46, y1 + 4, top); reparte('b_fae', [baci[1]], 40, y1, top); reparte('b_akk', [akk], 22, y1, y2)
    LIN['bio'] = dict(h=h, t0=t0, t1=t1, t2=t2, cri=Cr, X=X, Z=Z); guarda('biota')
