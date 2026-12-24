"""Escenas microscópicas de «Intestinos» (disecar/intestinos.js): la pared por capas, la vellosidad y la microbiota.
Se lanza desde intestinos.py: blender -b --factory-startup -P tools/disecar/intestinos.py -- <carpeta> pared vello biota glb
Todo es modelado propio, a escala relativa declarada en pantalla. Las medidas van en mm de la escena, no en las reales."""
import math, sys, numpy as np
I = sys.modules['__main__']
pon, guarda, alisa, cinta, orienta, junta, vaso, LIN = I.pon, I.guarda, I.alisa, I.cinta, I.orienta, I.junta, I.vaso, I.LIN
rejilla, campo_tubos, sU, elip, M_, ru, curva, segs, mx, mn, f32 = I.rejilla, I.campo_tubos, I.sU, I.elip, I.M_, I.ru, I.curva, I.segs, I.mx, I.mn, I.f32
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
    def fino(pre, cx, plie, altv, esp, peyer):
        """delgado: pliegues circulares con eje de submucosa, vellosidades y, en el íleon, una placa de Peyer"""
        pl = np.array(plie); pt = r.uniform(0, PI2, len(pl)); am, an = (7.5, 1.5) if pre == 'j' else (3.6, 1.4)
        P = lambda Y, H: sum(am * np.exp(-((Y - y_ - 1.6 * np.sin(H + p_)) / an) ** 2) * (.30 + .70 * np.clip(.62 + .8 * np.cos(H - p_), 0, 1)) for y_, p_ in zip(pl, pt)) * (1 - peyer(Y, H))
        S = lambda a, b=0: (lambda Y, H: a + b * np.sin(7 * H + Y * .2)); w = esp; top = lambda k: 26 + 5.2 * k
        manga(pre + '_ser', cx, S(38.2), S(37.6), Y0, top(0), 72, 24); lo = lambda Y, H: 37.4 + .10 * np.sin(46 * H); manga(pre + '_lon', cx, lo, S(35.8), Y0, top(1), 184, 8); red_(pre + '_mie', cx, 35.15, Y0 + 2, top(1.7), 15, 9, .26, .38, 7 + ord(pre)); ci = lambda Y, H: 34.5 + .12 * np.sin(Y * 2.1); manga(pre + '_cir', cx, ci, S(34.5 - 3.0 * w), Y0, top(2.4), 60, 24, 150); a = 34.5 - 3.0 * w - .1
        red_(pre + '_sup', cx, a - .75, Y0 + 2, top(3.2), 13, 8, .2, .28, 31 + ord(pre)); b = a - 1.5; c = b - 3.4; manga(pre + '_sub', cx, S(b), lambda Y, H: c - P(Y, H) + 0 * Y, Y0, top(4), 80, 130, 12); manga(pre + '_mmu', cx, lambda Y, H: c - .12 - P(Y, H), lambda Y, H: c - .75 - P(Y, H), Y0, top(4.8), 80, 130)
        # vellosidades: dedos en tresbolillo sobre la cara de dentro
        d = c - .9; m, k = 240, 214; y1 = top(5.8); e = 3.3; nv = int(round(PI2 * (d - 3) / e)); paso = e * .87
        def den(Y, H):
            f = np.floor((Y - Y0) / paso); o = 0
            for q in (0, 1):
                g = f + q; yc = Y0 + g * paso; u = H / PI2 * nv + (g % 2) * .5; du = (u - np.round(u)) * e; o = mx(o, np.clip(1.12 - np.hypot(du, (Y - yc)) / 1.35, 0, 1))
            return o ** .55
        manga(pre + '_muc', cx, lambda Y, H: d - P(Y, H), lambda Y, H: mx(d - 1.0 - P(Y, H) - altv * den(Y, H) * (1 - peyer(Y, H)) - .5 * peyer(Y, H) * (1 + .9 * np.sin(H * 11) * np.sin(Y * .62)), 5), Y0, y1, m, k, 70); return a, b, c
    no = lambda Y, H: 0 * Y; hoy = lambda Y, H: 1 - ss(.75, 1.0, np.hypot((Y + 14) / 20, (np.mod(H, PI2) - math.pi) / .62))
    fino('j', -92., [-44, -32.5, -21, -9.5, 2, 13.5, 25, 36, 47], 2.3, 1.15, no); a, b, c = fino('i', 0., [-38, -16, 8, 34], 1.5, .85, hoy)
    # folículos linfoides de la placa: van de la lámina propia a la submucosa e interrumpen la muscular de la mucosa; asoman a la luz como cúpulas donde no hay vellosidades
    L = []; G = rejilla([-3.4, -3.4, -3.0], [3.4, 3.4, 3.0], .22)
    for q in range(4): F = elip(G.X, G.Y, G.Z, 2.5, 2.7, 1.5) + ru(G.X * .8, G.Y * .8, G.Z * .8, q) * .25; L.append(M_(F.astype(f32), G, 420, 2))
    O = []; f = 0
    for y in np.arange(-30, 5, 5.8):
        for h in np.arange(-.56, .57, .205):
            hh = math.pi + h + (f % 2) * .1
            if hoy(np.array(y), np.array(hh)) < .8: continue
            V, T = L[(f * 7 + len(O)) % 4]; u, t = np.array([math.sin(hh), 0, math.cos(hh)]), np.array([math.cos(hh), 0, -math.sin(hh)]); O.append((np.array([0, y, 0]) + u * (c - 1.35) + V[:, :1] * t + V[:, 1:2] * np.array([0, 1, 0]) + V[:, 2:] * u, T))
        f += 1
    V, T = junta(O); pon('i_pey', V, orienta(V, T)); print('   folículos', len(O))
    # ── grueso: sin vellosidades; criptas como pozos, tenias y haustras ──
    cx = 100.; hs = lambda Y, H: 3.4 * np.abs(np.cos((Y + 6) / 27. * math.pi)) ** .8 * (.35 + .65 * np.abs(np.sin(1.5 * H)) ** .7); W = lambda q: (lambda Y, H: q + hs(Y, H)); top = lambda k: 26 + 5.2 * k; dt = lambda H: np.abs(np.mod(H + math.pi / 3, PI2 / 3) - math.pi / 3)
    ten = lambda Y, H: 38.2 + hs(Y, H) + 2.4 * (1 - ss(.10, .19, dt(H))) + .08 * np.sin(60 * H); manga('c_ser', cx, lambda Y, H: ten(Y, H) + .85, lambda Y, H: ten(Y, H) + .25, Y0, top(0), 144, 44); manga('c_lon', cx, ten, W(37.5), Y0, top(1), 180, 44); red_('c_mie', cx, 36.85, Y0 + 2, top(1.7), 16, 9, .26, .38, 90, hs); manga('c_cir', cx, lambda Y, H: 36.2 + hs(Y, H) + .1 * np.sin(Y * 2.1), W(33.6), Y0, top(2.4), 72, 44, 150)
    red_('c_sup', cx, 32.8, Y0 + 2, top(3.2), 13, 8, .2, .28, 95, hs); manga('c_sub', cx, W(32.0), W(28.6), Y0, top(4), 72, 50); manga('c_mmu', cx, W(28.45), W(27.8), Y0, top(4.8), 72, 50)
    e = 3.1; nv = int(round(PI2 * 26 / e)); paso = e * .87
    def pozo(Y, H):
        f = np.floor((Y - Y0) / paso); o = 0
        for q in (0, 1): g = f + q; yc = Y0 + (g + .5) * paso; u = H / PI2 * nv + (g % 2) * .5; o = mx(o, 1 - ss(.30, .85, np.hypot((u - np.round(u)) * e, Y - yc)))
        return o
    manga('c_muc', cx, W(27.65), lambda Y, H: 25.0 + hs(Y, H) + 1.9 * pozo(Y, H), Y0, top(5.8), 250, 220, 44); guarda('pared')
# ════════ células: losas con bordes redondeados que encajan sin hueco ════════
def losa(P0, N, h, enc=.012, cupula=.10, base=0.):
    """célula: contorno P0 (k × 3) sobre la base, normales N, altura h; encoge un poco y se redondea arriba"""
    c = P0.mean(0); n = uni(N.mean(0)); A = []; k = len(P0)
    for z, e in ((0, .95), (.06, .995), (.5, 1.), (.93, .995), (1., .945)): A.append(c + N.mean(0) * h * z * 0 + (P0 - c) * (1 - enc) * e + N * (base + h * z)[..., None] if np.ndim(h) else c + (P0 - c) * (1 - enc) * e + N * (base + h * z))
    V = np.concatenate([*A, [c + n * base], [c + n * (base + h * (1 + cupula * .35))]]); j = np.arange(k); jj = (j + 1) % k; T = [cinta(5, k, 1), np.stack([0 * j + 5 * k, jj, j], 1), np.stack([0 * j + 5 * k + 1, 4 * k + j, 4 * k + jj], 1)]; T = np.concatenate(T); return V, orienta(V, T)
class Perfil:
    """superficie de revolución dada por su perfil (radio, altura); la normal mira al lado de la luz"""
    def __init__(s, pts, c, lado):
        p = np.asarray(curva([(a, b, 0, 1) for a, b in pts], 14))[:, :2]; s.p = p; s.s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(p, axis=0), axis=1))]; s.L = s.s[-1]; t = np.gradient(p, s.s, axis=0); t /= np.linalg.norm(t, axis=1, keepdims=True); s.n = np.stack([-t[:, 1], t[:, 0]], 1) * lado; s.c = np.asarray(c, float)
    def en(s, u, h):
        i = lambda a: np.interp(u, s.s, a); r, y, nr, ny = i(s.p[:, 0]), i(s.p[:, 1]), i(s.n[:, 0]), i(s.n[:, 1]); P = s.c + np.stack([r * np.sin(h), y, r * np.cos(h)], -1); return P, uni(np.stack([nr * np.sin(h), ny, nr * np.cos(h)], -1))
def forro(S, ancho, alto, r, u0=0., filas=None):
    """cubre un perfil de células por anillos; devuelve [(fila, columna, u, h, contorno, normales)]"""
    n = filas or max(1, int(round((S.L - u0) / ancho))); us = np.linspace(u0, S.L, n + 1); O = []
    for i in range(n):
        a, b = us[i], us[i + 1]; m_ = (a + b) / 2; R = np.interp(m_, S.s, S.p[:, 0]); nR = np.interp(m_, S.s, S.n[:, 0]); k = max(3, int(round(PI2 * max(R + nR * alto * .5, .8) / ancho))); f0 = r.uniform(0, 1)
        for j in range(k):
            h0, h1 = (j + f0) / k * PI2, (j + 1 + f0) / k * PI2; q = .16; U = np.array([a, a, a, a + (b - a) * .5, b, b, b, b - (b - a) * .5]); H = np.array([h0 + q * (h1 - h0), (h0 + h1) / 2, h1 - q * (h1 - h0), h1, h1 - q * (h1 - h0), (h0 + h1) / 2, h0 + q * (h1 - h0), h0]); P, N = S.en(U, H); O.append((i, j, m_ / S.L, (h0 + h1) / 2, P, N))
    return O
def recorta(pol, p, n):
    """corta un polígono convexo 2D por la recta que pasa por p con normal n (se queda n·(x−p) ≤ 0)"""
    d = (pol - p) @ n; O = []
    for i in range(len(pol)):
        j = (i + 1) % len(pol)
        if d[i] <= 0: O.append(pol[i])
        if d[i] * d[j] < 0: O.append(pol[i] + (pol[j] - pol[i]) * d[i] / (d[i] - d[j]))
    return np.array(O)
def suelo(X, Z, agujeros, ancho, r):
    """células de un suelo plano con agujeros circulares: Voronoi recortado"""
    P = []; f = 0
    for z in np.arange(-Z, Z + 1, ancho * .87):
        for x in np.arange(-X - ancho, X + ancho, ancho): P.append((x + (f % 2) * ancho / 2 + r.uniform(-.6, .6), z + r.uniform(-.6, .6)))
        f += 1
    P = np.array(P); fu = np.ones(len(P), bool)
    for (cx, cz, R) in agujeros: fu &= np.hypot(P[:, 0] - cx, P[:, 1] - cz) > R + ancho * .35
    fu &= (np.abs(P[:, 0]) < X) & (np.abs(P[:, 1]) < Z); P = P[fu]; O = []
    for i, p in enumerate(P):
        pol = np.array([(-X, -Z), (X, -Z), (X, Z), (-X, Z)], float); d = np.linalg.norm(P - p, axis=1)
        for j in np.argsort(d)[1:14]:
            pol = recorta(pol, (P[j] + p) / 2, P[j] - p)
            if len(pol) < 3: break
        for (cx, cz, R) in agujeros:
            v = p - (cx, cz); l = np.linalg.norm(v)
            if l < R + ancho * 2.2: v /= l; pol = recorta(pol, np.array([cx, cz]) + v * R, -v)
        if len(pol) < 3: continue
        # bordes redondeados: dos puntos por lado
        q = np.concatenate([[pol[k] * .8 + pol[(k + 1) % len(pol)] * .2, pol[k] * .2 + pol[(k + 1) % len(pol)] * .8] for k in range(len(pol))]); O.append((p, q))
    return O
def nucleo(c, n, a, b, r):
    """núcleo ovalado, algo irregular"""
    m, k = 6, 9; t = uni(np.cross(n, [.3, .5, .81])); w = np.cross(n, t); f = np.linspace(0, math.pi, m)[1:-1]; h = np.arange(k) / k * PI2; e = 1 + .06 * np.sin(2 * h + r.uniform(0, 6)); V = np.concatenate([c + n * (b * math.cos(x)) + (np.cos(h) * e)[:, None] * t * a * math.sin(x) + (np.sin(h) * e)[:, None] * w * a * math.sin(x) for x in f] + [[c + n * b], [c - n * b]]); o = (m - 2) * k; j = np.arange(k); jj = (j + 1) % k; T = np.concatenate([cinta(m - 2, k, 1), np.stack([0 * j + o, jj, j], 1), np.stack([0 * j + o + 1, o - k + j, o - k + jj], 1)]); return V, orienta(V, T)
def echa(D, n):
    if D: V, T = junta(D); pon(n, V, T)
# ════════ la vellosidad ════════
def v_vello():
    r = np.random.default_rng(11); HV, RV = 104., 17.; h = 9.
    # cara de fuera del tejido conectivo: una vellosidad entera, dos criptas y dos vellosidades vecinas más bajas
    vp = lambda H, R: [(.01, H), (R * .45, H - 1.6), (R * .85, H - 8), (R, H - 20), (R * 1.03, H * .5), (R * 1.10, 22), (R * 1.25, 9), (R * 1.75, 1.2), (R * 2.05, 0)]; RB = RV * 2.05; cp = [(17.5, 0), (13.6, -2.6), (11.8, -9), (11.4, -24), (11.8, -42), (11.6, -50), (8., -57.5), (3.5, -60), (.01, -60.3)]
    Vi = [(0, 0, HV, RV), (-104, 0, 80., 15.5), (104, 0, 86., 15.5)]; Cr = [(-53, 0), (53, 0)]; X, Z = 118., 37.; por = {k: [] for k in ('ent', 'cal', 'cel', 'mad', 'pan', 'end', 'nuc', 'cep')}
    def mete(t, P, N, alto=h):
        V, T = losa(P, N, alto); por[t].append((V, T)); c = P.mean(0); n = uni(N.mean(0)); a = np.linalg.norm(P - c, axis=1).mean()
        if t == 'ent': por['cep'].append(losa(P + N * (h + .55), N, 1.7, .012, .05))   # borde en cepillo: las microvellosidades de cada célula, juntas
        if t in ('ent', 'cel', 'end', 'mad'): por['nuc'].append((*[nucleo(c + n * alto * (.30 if t != 'mad' else .45), n, min(a * .55, 2.1), alto * .19, r)],)[0])
    for k, (cx, cz, H, R) in enumerate(Vi):
        S = Perfil(vp(H, R), (cx, 0, cz), 1.)
        for (i, j, u, hh, P, N) in forro(S, 7.0, h, r):
            if abs(P[:, 0].mean()) > X: continue
            x = r.random(); t = 'cal' if x < .11 and i > 1 else 'end' if x > .985 else 'ent'; mete(t, P, N)
    for (cx, cz) in Cr:
        S = Perfil(cp, (cx, 0, cz), 1.); F = forro(S, 6.0, 6.5, r); nf = max(q[0] for q in F)
        for (i, j, u, hh, P, N) in F:
            b = nf - i; x = r.random()
            t = ('pan' if (j + b) % 2 == 0 else 'mad') if b < 3 else 'end' if x > .97 else 'cal' if x < .16 else 'cel'; mete(t, P, N, 6.5 if b > 0 else 6.)
    for p, q in suelo(X, Z, [(c[0], c[1], c[3] * 2.05) for c in Vi] + [(*c, 17.5) for c in Cr], 7.0, r): P = np.c_[q[:, 0], 0 * q[:, 0], q[:, 1]]; mete('cal' if r.random() < .1 else 'ent', P, np.tile([0, 1., 0], (len(P), 1)))
    for k in ('ent', 'cal', 'cel', 'mad', 'pan', 'end', 'nuc', 'cep'): echa(por[k], 'v_' + k); print('   células', k, len(por[k]))
    # tejido conectivo de la mucosa: vellosidades y suelo con los pozos de las criptas
    G = rejilla([-X - 3, -70, -Z - 3], [X + 3, HV + 3, Z + 3], 1.1); F = mx(mx(np.abs(G.X) - X, np.abs(G.Z) - Z), mx(G.Y + .0, -66.5 - G.Y)); 
    def rev(p, cx, cz, dentro):
        """distancia con signo a un perfil de revolución, medida en el plano radio-altura"""
        S = Perfil(p, (0, 0, 0), 1.); R = np.hypot(G.X - cx, G.Z - cz); Ry = np.broadcast_to(G.Y, R.shape); m = R < 60; q = np.stack([R[m], Ry[m]], 1); d = np.full(len(q), 1e9); sg = np.zeros(len(q)); pp, nn = S.p[::2], S.n[::2]
        for c in range(0, len(q), 60000): v = q[c:c + 60000, None] - pp[None]; l = np.einsum('ijk,ijk->ij', v, v); i = l.argmin(1); d[c:c + 60000] = np.sqrt(l[np.arange(len(i)), i]); sg[c:c + 60000] = np.sign((v[np.arange(len(i)), i] * nn[i]).sum(1))
        O = np.full(R.shape, 50., f32); O[m] = d * sg; return O
    for (cx, cz, H, R) in Vi: D = rev(vp(H, R), cx, cz, 1); D = mx(D, np.hypot(G.X - cx, G.Z - cz) - R * 2.05); D = mx(D, -G.Y - 3); F = mn(F, D)
    F = mx(F, np.abs(G.X) - X)
    for (cx, cz) in Cr: D = rev(cp, cx, cz, 1); F = np.where(np.hypot(G.X - cx, G.Z - cz) < 17.5, mx(F, np.where(G.Y > -63, D, -9)), F)
    F = F.astype(f32); FL = F.copy(); V, T = M_(mx(F, -65.5 - G.Y).astype(f32), G, 34000, 2); pon('v_lam', V, orienta(V, T), True)
    caja = lambda n, y0, y1, on, t: (lambda g: (lambda D: pon(n, *(lambda V, T: (V, orienta(V, T), True))(*M_(D.astype(f32), g, t, 2))))(mx(mx(np.abs(g.X) - X, np.abs(g.Z) - Z), mx(g.Y - y1 - on * np.sin(g.X * .09) * np.cos(g.Z * .1), y0 + on * np.sin(g.X * .09) * np.cos(g.Z * .1) - g.Y))))(rejilla([-X - 2, y0 - 3, -Z - 2], [X + 2, y1 + 3, Z + 2], 1.))
    caja('v_mmu', -74, -67.5, .6, 5000); caja('v_sub', -100, -75.6, .6, 7000)
    # vasos: arteriola que sube, red capilar bajo el epitelio, vénula que baja; quilífero en el centro
    A, C, Ve, Q = [], [], [], []
    for (cx, cz, H, R) in Vi:
        S = Perfil(vp(H, R), (cx, 0, cz), 1.); rr = lambda y, S=S: np.interp(y, S.p[::-1, 1], S.p[::-1, 0]) - 3.4; q = lambda h_, y, d=0., cx=cx, rr=rr: (cx + (rr(y) - d) * math.sin(h_), y, (rr(y) - d) * math.cos(h_)); hs = np.arange(8) / 8 * PI2 + .2; yt = H - 9
        A.append(curva([(cx - 8, -84, 6, 1.9), (cx - 9.5, -60, 5, 1.8), (cx - 9, -20, 5, 1.7), (cx - 8.5, 10, 5, 1.6), (cx - 8.2, H * .5, 5, 1.45), (*q(5.2, H * .72, 1.5), 1.3)], 9)); Ve.append(curva([(*q(1.9, H * .80, 1.5), 1.5), (cx + 8.2, H * .5, 5, 1.8), (cx + 8.6, 10, 5, 2.), (cx + 9.2, -20, 5, 2.2), (cx + 9.8, -60, 5, 2.4), (cx + 8, -84, 6, 2.5)], 9))
        for i, a in enumerate(hs):
            ys = np.linspace(12, yt, 15); C.append(np.array([(*q(a + .16 * math.sin(y / 9 + i * 2), y), .85) for y in ys] + [(cx + math.sin(a) * R * .35, H - 5.4, math.cos(a) * R * .35, .85)]))
            for y in np.arange(18 + (i % 2) * 7, yt - 4, 15): b = hs[(i + 1) % 8] + (PI2 if i == 7 else 0); C.append(np.array([(*q(a + (b - a) * t + .16 * math.sin(y / 9 + (i + (t > .5)) * 2) * (1 - t * 0), y + 3 * math.sin(t * math.pi)), .75) for t in np.linspace(0, 1, 9)]))
        C.append(np.array([(cx + R * .35 * math.sin(t), H - 5.4, R * .35 * math.cos(t), .85) for t in np.linspace(0, PI2, 25)])); Q.append([(cx, H - 16, -2, 3.4), (cx + .6, H * .6, -2.4, 3.6), (cx - .4, H * .3, -2, 3.5), (cx, 0, -2, 3.3), (cx, -40, -2, 3.1), (cx, -84, -2, 3.2)])
    xs = np.linspace(-X + 2, X - 2, 9); A.append(np.array([(x, -85.5 + math.sin(x * .05), 11, 2.7) for x in xs])); Ve.append(np.array([(x, -86 + math.sin(x * .04 + 1), 16 + 3, 3.5) for x in xs])); A += [curva([(cx - 8, -84, 6, 1.9), (cx - 8, -85.5, 10.5, 1.9)], 5) for cx, *_ in Vi]; Ve += [curva([(cx + 8, -84, 6, 2.4), (cx + 8, -86, 18, 2.4)], 6) for cx, *_ in Vi]
    for n, L, m in (('v_art', A, 12), ('v_cap', C, 8), ('v_ven', Ve, 12)): V, T = junta([vaso(q, 1.8, m) for q in L]); pon(n, V, orienta(V, T))
    G = rejilla([-X - 1, -92, -14], [X + 1, HV - 8, 10], .7); F = np.full((len(G.X.ravel()), 1, 1), 0.) if False else campo_tubos(G, [s for q in Q for s in segs(curva(q, 8))] + segs(np.array([(x, -86 + math.sin(x * .05), -6, 3.4) for x in xs])), 1.2); V, T = M_(F.astype(f32), G, 9000, 2); pon('v_qui', V, orienta(V, T))
    LIN['vello'] = dict(HV=HV, RV=RV, art=A[0][:, :3], ven=Ve[0][:, :3], qui=[q[:3] for q in Q[0]], cap=[c[:, :3] for c in C[:8]], cri=Cr, h=h)
    # ── un enterocito ampliado, a la derecha: orgánulos y microvellosidades ──
    ex, ey = 196., 2.; hx = np.arange(24) / 24 * PI2; Rh = 21 * (1 / np.maximum.reduce([np.abs(np.cos(hx - a)) for a in (0, math.pi / 3, 2 * math.pi / 3)])) ** .75
    def prisma(n, e, y0, y1, k=16, red=3.):
        y = np.linspace(y0, y1, k); f = lambda y_: 1 - .16 * np.exp(-((y_ - y0) / red) ** 1.) * 1. - .10 * np.exp(-((y1 - y_) / red) ** 1.); An = np.stack([np.stack([ex + Rh * e * f(q) * np.cos(hx), 0 * hx + q, Rh * e * f(q) * np.sin(hx)], 1) for q in y]); V = np.concatenate([An.reshape(-1, 3), [[ex, y0, 0]], [[ex, y1, 0]]]); j = np.arange(24); jj = (j + 1) % 24; o = k * 24; T = np.concatenate([cinta(k, 24, 1), np.stack([0 * j + o, jj, j], 1), np.stack([0 * j + o + 1, o - 24 + j, o - 24 + jj], 1)]); pon(n, V, orienta(V, T))
    prisma('e_cel', 1., ey - 40, ey + 40); V, T = nucleo(np.array([ex, ey - 14, 0]), np.array([0, 1., 0]), 10.5, 14., r); pon('e_nuc', V, T)
    M = []
    for x in np.arange(-24, 25, 4.0):
        for z in np.arange(-26, 27, 4.0 * .87):
            q = x + (int(round((z + 26) / (4 * .87))) % 2) * 2; an = math.atan2(z, q); lim = np.interp(an % PI2, np.r_[hx, PI2], np.r_[Rh, Rh[0]]) * .86
            if math.hypot(q, z) < lim: M.append(vaso(np.array([(ex + q, ey + 39.5, z, 1.45), (ex + q, ey + 48, z, 1.4), (ex + q + r.uniform(-.3, .3), ey + 57 + r.uniform(-.6, .6), z + r.uniform(-.3, .3), 1.3)]), 1.9, 8))
    V, T = junta(M); pon('e_mv', V, orienta(V, T)); print('   microvellosidades', len(M)); MI = []; G = rejilla([-4.4, -8.4, -4.4], [4.4, 8.4, 4.4], .4)
    for k in range(3): F = campo_tubos(G, segs(curva([(-.8 + k * .3, -5, 0, 2.3), (.9, -1, .3, 2.5), (-.5, 4.6, -.3, 2.2)], 6)), .8); MI.append(M_(F.astype(f32), G, 420, 2))
    O = []
    for k in range(40):
        a = k * 2.4; R = 12.8 + 1.8 * (k % 2); y = ey + (-30 + 60 * ((k * .618) % 1)); V, T = MI[k % 3]
        if any(np.linalg.norm(np.array([R * math.cos(a), y, R * math.sin(a)]) - o) < 7.4 for o in O): continue
        O.append(np.array([R * math.cos(a), y, R * math.sin(a)]))
    L = []
    for k, o in enumerate(O): V, T = MI[k % 3]; w = r.uniform(-.35, .35); c, s = math.cos(w), math.sin(w); L.append((V @ np.array([[c, s, 0], [-s, c, 0], [0, 0, 1]]) * .82 + o + [ex, 0, 0], T))
    V, T = junta(L); pon('e_mit', V, orienta(V, T)); LIN['ent'] = dict(x=ex, y=ey); guarda('vello')
# ════════ la microbiota ════════
def v_biota():
    r = np.random.default_rng(23); X, Z = 96., 40.; Cr = [(-46, 0), (42, 0)]; h = 11.; por = {k: [] for k in ('col', 'cal', 'mad', 'nuc')}; cp = [(15.5, 0), (12., -2.4), (10.4, -8), (10., -22), (10.4, -34), (10., -41), (6.6, -47), (2.8, -49), (.01, -49.2)]
    def mete(t, P, N, alto):
        V, T = losa(P, N, alto); por[t].append((V, T)); c = P.mean(0); n = uni(N.mean(0)); a = np.linalg.norm(P - c, axis=1).mean()
        if t != 'cal': por['nuc'].append(nucleo(c + n * alto * .3, n, min(a * .55, 2.2), alto * .19, r))
    for (cx, cz) in Cr:
        S = Perfil(cp, (cx, 0, cz), 1.); F = forro(S, 6.2, 6., r); nf = max(q[0] for q in F)
        for (i, j, u, hh, P, N) in F: b = nf - i; mete('mad' if b < 2 else 'cal' if r.random() < .42 else 'col', P, N, 6.)
    for p, q in suelo(X, Z, [(*c, 15.5) for c in Cr], 7.4, r): P = np.c_[q[:, 0], 0 * q[:, 0], q[:, 1]]; mete('cal' if r.random() < .2 else 'col', P, np.tile([0, 1., 0], (len(P), 1)), h)
    for k in por: echa(por[k], 'b_' + k); print('   células', k, len(por[k]))
    G = rejilla([-X - 2, -66, -Z - 2], [X + 2, 2, Z + 2], 1.); F = mx(mx(np.abs(G.X) - X, np.abs(G.Z) - Z), mx(G.Y, -62 - G.Y)); S = Perfil(cp, (0, 0, 0), 1.); pp, nn = S.p[::2], S.n[::2]
    for (cx, cz) in Cr:
        R = np.hypot(G.X - cx, G.Z - cz); m = np.broadcast_to(R < 15.5, F.shape); q = np.stack([np.broadcast_to(R, F.shape)[m], np.broadcast_to(G.Y, F.shape)[m]], 1); d = np.zeros(len(q))
        for c in range(0, len(q), 60000): v = q[c:c + 60000, None] - pp[None]; l = np.einsum('ijk,ijk->ij', v, v); i = l.argmin(1); k = np.arange(len(i)); d[c:c + 60000] = np.sqrt(l[k, i]) * np.sign((v[k, i] * nn[i]).sum(1))
        F[m] = mx(F[m], d)
    V, T = M_(F.astype(f32), G, 16000, 2); pon('b_lam', V, orienta(V, T), True); L = []
    # en el plano del corte, entre las criptas; detrás de ellas, dos capilares a lo largo
    for x in (-78, -4, 78): L.append(curva([(x, -7.5, 0, 1.7), (x + 1.5, -18, 0, 1.8), (x + 2, -36, 0, 2.), (x, -57, 0, 2.2)], 7))
    for a, b in ((-92, -65), (-27, 23), (61, 92)): L.append(curva([(x, -6.5 - 1.2 * math.sin((x - a) / (b - a) * math.pi), 0, 1.6) for x in np.linspace(a, b, 7)], 5))
    for z in (-24, 24): L.append(curva([(x, -7 - 1.5 * math.sin(x * .07 + z), z, 1.7) for x in np.linspace(-X + 3, X - 3, 15)], 6))
    V, T = junta([vaso(q, 1.8, 10) for q in L]); pon('b_cap', V, orienta(V, T)); LIN['bcap'] = [q[:, :3] for q in L]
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
        while k < cuantos and it < 6000:
            it += 1; V, T = moldes[k % len(moldes)]; V = V * e; q = R or np.linalg.norm(V, axis=1).max() * .9; c = np.array([r.uniform(-X + q, X - q), r.uniform(y0 + q, y1 - q), r.uniform(-Z + q, Z - q)])
            if not cabe(c, q): continue
            oc.append((*c, q)); L.append(((V @ gira().T) + c, T)); S.append(c); k += 1
        V, T = junta(L); pon(n, V, orienta(V, T)); LIN.setdefault('bac', {})[n] = np.array(S); print('   ', n, k)
    # fibra vegetal: haz de fibrillas enroscadas, en la luz
    fb = []
    for k in range(13): a = k * PI2 / 13; R = 3.4 if k < 9 else 1.3; t = np.linspace(-1, 1, 34); fb.append(vaso(np.stack([t * 46 + r.uniform(-4, 4), 100 + 5 * np.sin(t * 2) + R * np.cos(a + t * 3), 4 * np.cos(t * 2.4) + R * np.sin(a + t * 3), .9 + .15 * np.sin(t * 9 + k)], 1), 1.6, 7))
    V, T = junta(fb); pon('b_fib', V, orienta(V, T)); LIN['fib'] = np.stack([np.linspace(-46, 46, 16), 100 + 5 * np.sin(np.linspace(-1, 1, 16) * 2), 4 * np.cos(np.linspace(-1, 1, 16) * 2.4)], 1); oc += [(x, y, z, 6.5) for x, y, z in np.stack([np.linspace(-48, 48, 20), 100 + 5 * np.sin(np.linspace(-1, 1, 20) * 2), 4 * np.cos(np.linspace(-1, 1, 20) * 2.4)], 1)]
    y1, y2 = t1 + 3, t2 - 6; top = 132
    cad = lambda n: junta([(coco[0] + [i * 5.3 - (n - 1) * 2.65, .8 * math.sin(i * 1.3), .5 * math.cos(i * 2)], coco[1]) for i in range(n)])
    reparte('b_fil', [filam(34, 1), filam(28, 2)], 5, t2 + 4, top, R=13); reparte('b_coc', [cad(4), cad(3)], 9, y1, top); reparte('b_ent', [ente], 9, y2, top, R=7.5); reparte('b_clo', [clos], 7, y2, top); reparte('b_bif', bifi, 18, y1 + 8, top); reparte('b_bact', [baci[0], baci[2]], 46, y1 + 4, top); reparte('b_fae', [baci[1]], 40, y1, top); reparte('b_akk', [akk], 22, y1, y2)
    LIN['bio'] = dict(h=h, t0=t0, t1=t1, t2=t2, cri=Cr, X=X, Z=Z); guarda('biota')
