"""Escenas microscópicas de «Esófago y estómago» (disecar/estomago.js): la pared por capas del cuerpo gástrico y la glándula gástrica.
Se lanza desde estomago.py: blender -b --factory-startup -P tools/disecar/estomago.py -- <carpeta> pared glandula glb
Todo es modelado propio, a escala relativa declarada en pantalla. Las medidas van en mm de la escena, no en las reales. El epitelio continuo sale de la clase Epitelio de intestinos_micro.py."""
import math, sys, numpy as np
import intestinos_micro as M
from intestinos_micro import I, pon, guarda, alisa, cinta, orienta, junta, vaso, LIN, rejilla, campo_tubos, sU, sX, elip, M_, ru, curva, segs, mx, mn, f32, remuestra, uni, ss, dedo, nucleo, echa, dentro_, puntas, PI2, Epitelio
P3 = lambda V, T: (V, orienta(V, T))
# ════════ la pared: bloque del cuerpo gástrico, con las capas en escalera ════════
WX, WZ0, WZ1 = 58., -30., 4.   # medio ancho, fondo y frente de la mucosa; cada capa de debajo asoma ESC más
ESC = 8.5
def plie(x, z=0.):
    """altura de los dos pliegues gástricos: los levanta la submucosa"""
    q = x + 2.2 * np.sin(z * .09); return 11.5 * (np.exp(-((q + 26) / 9.5) ** 4) + .92 * np.exp(-((q - 25) / 9.) ** 4))
def v_pared():
    r = np.random.default_rng(6); caja = lambda G, zf: mx(np.abs(G.X) - WX, mx(WZ0 - G.Z, G.Z - zf)); zf = lambda k: WZ1 + ESC * k
    def losa(n, k, ar, ab, tris, h=.5, ext=(), suave=2):
        """losa entre las alturas ar(x, z) y ab(x, z); k: escalón"""
        ys = [np.max(ar(np.linspace(-WX, WX, 200), 0.)), np.min(ab(np.linspace(-WX, WX, 200), 0.))]; G = rejilla([-WX - 2, ys[1] - 3, WZ0 - 2], [WX + 2, ys[0] + 3, zf(k) + 2], h); X2, Z2 = G.X[:, :1], G.Z[:, :1]; F = mx(caja(G, zf(k)), mx((G.Y - ar(G.X, G.Z)) * .8, (ab(G.X, G.Z) - G.Y) * .8)); F = (F + .05 * np.sin(G.X * .61 + 1) * np.sin(G.Z * .53) * np.cos(G.Y * .4)).astype(f32)
        for e in ext: F = mx(F, e(G)).astype(f32)
        V, T = M_(F, G, tris, suave); pon(n, V, orienta(V, T), True)
    c = lambda v: (lambda x, z: v + 0 * x + 0 * z); pl = lambda v: (lambda x, z: v + plie(x, z))
    # fositas: reparto en hexágonos sobre toda la cara; las del borde siguen en glándulas, que el corte deja a la vista
    d = 4.3; L = []; gl = []; ND = []
    for j, z in enumerate(np.arange(WZ1, WZ0 - .1, -d * .866)):
        for x in np.arange(-WX, WX + .1, d) + (j % 2) * d / 2:
            if x > WX + .1: continue
            a, b = r.uniform(-.35, .35, 2) if 0 < j else (r.uniform(-.35, .35), 0.); q = np.array([x + a, z + b]); borde = j == 0 or abs(x) > WX - .3 or z < WZ0 + d * .8
            if abs(x) > WX - .3: q[0] = np.sign(x) * WX
            s = 1.2 * np.sin(q[0] * .7); L.append((q[0], q[1], borde))
    G = rejilla([-WX - 2, -3, WZ0 - 2], [WX + 2, 31, WZ1 + 2], .25); top = lambda x, z: 14.5 + plie(x, z) + .7 * np.sin(x * .33 + 1) * np.sin(z * .36); F = mx(caja(G, WZ1), mx((G.Y - top(G.X, G.Z)) * .8, (plie(G.X, G.Z) + .3 - G.Y) * .8)).astype(f32); Po, Gl, Lu = [], [], []
    for x, z, borde in L:
        y = float(top(x, z)); y0 = float(plie(x, z)); Po.append([(x, y + 1.5, z, 1.5), (x, y - .2, z, 1.1), (x, y - 1.6, z, .95), (x, y - 3.7, z, .85)])
        if borde:
            for s in (-1, 1):
                dx = (s * 1.08, 0) if abs(x) < WX - .3 else (0, s * 1.08); w = r.uniform(-.12, .12); e = [(x, y - 4.6, z, 1.2), (x + dx[0] * .7, y - 5.6, z + dx[1] * .7, 1.)] + [(x + dx[0] * (1 + w * math.sin(t * 9)), y - 5.8 - t * (y - 5.8 - y0 - 1.5), z + dx[1] * (1 + w * math.sin(t * 9)), .98 + .06 * t) for t in np.linspace(.12, 1, 7)]; Gl.append(e); Lu.append([(*q[:3], .37) for q in e])
    C = lambda L_, m: campo_tubos(G, [s for q in L_ for s in segs(np.array(q))], 0, margen=m); po = C(Po, 1.6); gg = C(Gl, 1.6); lu = C(Lu, 1.4); V, T = M_(mx(mx(F, -po), .06 - gg).astype(f32), G, 120000, 1); pon('w_muc', V, orienta(V, T), True)
    V, T = M_(mx(mx(mx(gg, -lu), -po), caja(G, WZ1 + .12)).astype(f32), G, 84000, 1); pon('w_gla', V, orienta(V, T), True); print('   fositas', len(L), 'glándulas a la vista', len(Gl))
    losa('w_mmu', 1, pl(-.2), pl(-2.4), 16000, .5, ()); fib = lambda f, a, p: (lambda x, z: a * np.abs(np.sin((x * f[0] + z * f[1]) * math.pi / p)) ** .7)
    al = lambda y, f, a, p, s: (lambda x, z: y + s * (fib(f, a, p)(x, z) - a))
    losa('w_obl', 3, al(-14.6, (.707, .707), .7, 3.2, 1), al(-20.4, (.707, .707), .4, 3.2, -1), 26000, .42, (), 1); losa('w_cir', 4, al(-21., (1., 0.), .8, 3.4, 1), al(-31., (1., 0.), .4, 3.4, -1), 26000, .42, (), 1); losa('w_lon', 5, al(-33.4, (0., 1.), .8, 3.3, 1), al(-40.6, (0., 1.), .4, 3.3, -1), 26000, .42, (), 1); losa('w_ser', 6, c(-41.2), c(-42.9), 6000, .6)
    # plexos: redes planas de cordones con ganglios en los nudos
    def red(n, y, z1, nx, nz, r0, ga, sem, sigue=False):
        g = np.random.default_rng(sem); X = np.linspace(-WX + 3, WX - 3, nx); Z = np.linspace(WZ0 + 2.5, z1 - 1.8, nz); N = np.stack(np.meshgrid(Z, X, indexing='ij'), -1); N[1:-1, 1:-1] += g.uniform(-.24, .24, (nz - 2, nx - 2, 2)) * [Z[1] - Z[0], X[1] - X[0]]; O = []
        def t_(a, b): t = np.linspace(0, 1, 13); q = a[None] * (1 - t[:, None]) + b[None] * t[:, None]; e = np.sin(t * math.pi) * np.sin(t * 6.3 + a[0]) * .5; q = q + np.array([e, e[::-1]]).T; ra = r0 + ga * (np.exp(-(t / .15) ** 2) + np.exp(-((1 - t) / .15) ** 2)); O.append(np.c_[q[:, 1], y + (plie(q[:, 1], q[:, 0]) if sigue else 0 * t), q[:, 0], ra])
        for i in range(nz):
            for j in range(nx):
                if j < nx - 1: t_(N[i, j], N[i, j + 1])
                if i < nz - 1: t_(N[i, j], N[i + 1, j]); j < nx - 1 and g.random() < .5 and t_(N[i, j], N[i + 1, j + 1])
        pon(n, *P3(*junta([vaso(q, 1.5, 5) for q in O]))); return O
    red('w_mie', -32.4, zf(5), 12, 8, .3, .42, 5); SU = red('w_sup', -13.7, zf(3) - .5, 13, 7, .22, .3, 8)
    # vasos de la submucosa: corren a lo ancho, asoman en su escalón y mandan ramas a la base de la mucosa
    zz = zf(2) - .4; A = [np.array([(x, -8.6 + plie(x, zz) * .35 + .5 * math.sin(x * .2), zz, 1.5) for x in np.linspace(-WX + 2.6, WX - 2.6, 50)])]; B = [np.array([(x, -11.4 + plie(x, zz) * .3 + .4 * math.sin(x * .17 + 1), zz - .2, 1.9) for x in np.linspace(-WX + 2.6, WX - 2.6, 50)])]
    for i, x in enumerate(np.linspace(-WX + 7, WX - 9, 9)):
        for K, dx, q, rr in ((A, 0., A[0], .72), (B, 2.6, B[0], .85)): k = int(np.abs(q[:, 0] - x - dx).argmin()); p = q[k, :3]; ye = float(plie(p[0] + 1, zf(1))) - 3.; K.append(curva([(*p, rr), (p[0] + .6, p[1] * .4 + ye * .6 - 1, zz - 1.2, rr * .9), (p[0] + 1, ye, zf(1) - 1.6, rr * .75), (p[0] + 1.1, ye + 1.5, zf(1) - 3.2, rr * .6)], 6))
    # la submucosa lleva tallado el hueco de cada vaso y cada nervio: así el corte sale macizo y solo enseña lo que cruza el plano
    hueco = [s for L_, m in ((A, .1), (B, .1), (SU, .22)) for q in L_ for s in segs(np.asarray(q) + [0, 0, 0, m])]; losa('w_sub', 2, pl(-2.8), c(-14.), 90000, .3, (lambda G: .24 - campo_tubos(G, hueco, 0, margen=1.6),), 1)
    pon('w_art', *P3(*junta([vaso(q, 1., 10) for q in A]))); pon('w_ven', *P3(*junta([vaso(q, 1., 10) for q in B]))); LIN['esc'] = dict(X=WX, z0=WZ0, z1=WZ1, e=ESC); guarda('pared')
# ════════ epitelio con células de tamaño distinto: las parietales ocupan el sitio de varias ════════
class Epi(Epitelio):
    def continuo(s, nom):
        """bordes de célula sin otra célula a menos de 0,1 mm (rendijas), sin contar el borde de la muestra"""
        P = [(i, p) for i, L in s.lim.items() for _, _, p in L if not any(np.dot(c, p) > d - .3 for c, d in s.caja)]; k = M.arbolkd([p for _, p in P]); n = sum(all(P[q[1]][0] == i for q in k.find_range(p, .1)) for i, p in P); print('   RENDIJAS', nom, n, 'de', len(P), 'puntos de borde')
    def une(s, i, L):
        for j in L: s.cel[i] = s.cel[i] + s.cel[j]; s.cel[j] = []
    def pieza(s, i, extra, surco=.75):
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
        ck = list(d); P = np.array(P); p, n = P[:, :3], uni(P[:, 3:]); b = {}; T = np.array(T)
        for t in T.tolist():
            for x, y in ((t[0], t[1]), (t[1], t[2]), (t[2], t[0])): b[(x, y)] = b.get((x, y), 0) + 1
        B = [e for e in b if (e[1], e[0]) not in b]
        if len(B) < 3: return None
        a_, b_ = p[[x for x, _ in B]], p[[y for _, y in B]]; e = b_ - a_; t = np.clip(((p[:, None] - a_) * e).sum(2) / ((e * e).sum(1) + 1e-9), 0, 1); D = np.linalg.norm(p[:, None] - a_ - t[..., None] * e, axis=2).min(1); ce = p.mean(0)
        p = p + uni(ce - p) * (.05 * np.exp(-(D / .3) ** 2))[:, None]; g = surco * np.exp(-(D / .85) ** 2); up = p + n * (s.h(p) + extra(p) - g)[:, None]; m = len(p); W = [q for x, y in B for q in (((y, x, x + m), (y, x + m, y + m)) if ck[x] < ck[y] else ((y, x, y + m), (x, x + m, y + m)))]; s.lim.setdefault(i, [(ck[x], ck[y], p[x]) for x, y in B])
        return np.concatenate([up, p]), np.concatenate([T, W, T[:, ::-1] + m])
ERO = np.array([30., 0., -4.])   # centro de la erosión: la meseta entre dos fositas
GY = dict(fos=-52., cue=-98., base=-186.)   # finales de la fosita, del cuello y de la base, en la glándula del cuerpo
def v_glandula():
    r = np.random.default_rng(17); ZF, ZB = 0., -50.; h0 = 8.6; YB = -196.
    def bloque(pre, x0, x1, tubos, fosas, ancho, tipo, alto, tris):
        """trozo de mucosa cortado por delante (z = 0): conectivo, epitelio y núcleos. tubos: ejes (x, y, z, r); el corte pasa por los de delante"""
        cx = (x0 + x1) / 2; caja = [((1, 0, 0), x1), ((-1, 0, 0), -x0), ((0, 0, 1), ZF), ((0, 0, -1), -ZB), ((0, -1, 0), -YB)]; G = rejilla([x0 - 7, YB - 8, ZB - 7], [x1 + 7, 6, ZF + 7], 1.15); F = mx(G.Y - .8 * np.sin(G.X * .055) * np.cos(G.Z * .08), YB - 6 - G.Y)
        for t in tubos: F = sX(F, -dedo(G, t), 2.6)
        F = F.astype(f32); V, T = M_(F, G, tris, 3); E = Epi(V, T, caja, ancho, alto, r, 20); n = len(E.S); tp = [None] * n; por = {}
        for i in r.permutation(n):   # primero se eligen las parietales, que absorben a sus vecinas
            if tp[i] or not E.cel[i] or tipo(E.S[i], r) != 'par': continue
            q = [j for j in E.vec[i][:5] if not tp[j] and E.cel[j]][:2]
            if len(q) < 2: continue
            tp[i] = 'par'; E.une(i, q)
            for j in q: tp[j] = 'x'
        for i in range(n):
            if tp[i] == 'x' or not E.cel[i]: continue
            (c, u) = E.centro(i); t = tp[i]
            while t is None: t = tipo(c, r); t = None if t == 'par' else t
            tp[i] = t; q = E.pieza(i, (lambda p: 0 * p[:, 0] - 1.3) if t == 'par' else (lambda p: 0 * p[:, 0]))
            if q is None: continue
            por.setdefault(t, []).append((*q, c + u * 4.)); H = float(alto(c[None])[0]); a = (2.3, 2.5, .42) if t == 'par' else (1.55, 1.9, .27); w = c + u * H * a[2]
            if c[2] > -.4 * a[0] and c[2] <= .6: w[2] = -.25
            if all(np.dot(k, w) <= b - (a[0] + .4 if k[2] <= 0 else -.1) for k, b in caja) and (w[2] < -a[0] - .3 or w[2] > -.9): por.setdefault('nuc', []).append(nucleo(w, u, a[0], a[1], r, 6, 9) + (w,))
        E.continuo(pre)
        for k in por: print('   células', pre, k, len(por[k])); TO.setdefault(k, []).extend(por[k])
        Q = rejilla([x0 - 2.4, YB - 3, ZB - 2.4], [x1 + 2.4, 5, ZF + 2.4], 1.15); i0 = np.round((Q.lo - G.lo) / G.h).astype(int); F2 = F[tuple(slice(a, a + b) for a, b in zip(i0, Q.n))]; LA.append(M_(mx(F2 + .22, mx(mx(np.abs(Q.X - cx) - (x1 - x0) / 2 + .15, mx(Q.Z - ZF + .12, ZB + .15 - Q.Z)), YB + .5 - Q.Y)).astype(f32), Q, tris // 2, 2)); CEN.setdefault(pre, {}); [CEN[pre].setdefault(tp[i], []).append(E.S[i] + E.nS[i] * float(alto(E.S[i][None])[0]) * .5) for i in range(n) if tp[i] not in (None, 'x')]
    TO, LA, CEN, VA, VV, CA = {}, [], {}, [], [], []
    # ── glándula del cuerpo (oxíntica): fosita corta; dos glándulas largas por fosita ──
    def tubo(x, z, s, f, y0, rg, on=1.): w = r.uniform(0, 6); Y = np.linspace(f - 8, y0, 9); k = np.linspace(0, 1, 9); return [(x, f + 6, z, rg + .5), (x + s * 9.5, f - 2, z, rg + .2)] + [(x + s * 14.6 + on * 1.3 * math.sin(w + 7 * t) * (0 if q > f - 20 else 1), q, z, rg + .9 * max(0, t - .7) / .3) for q, t in zip(Y, k)]
    fosa = lambda x, z, f: [(x, 13, z, 22.), (x, 1.5, z, 17.6), (x, -9, z, 15.4), (x, f * .6, z, 14.8), (x, f + 2, z, 13.6)]
    fo = [(-60, ZF), (0, ZF), (60, ZF), (-30, -34.), (30, -34.)]; tu = [fosa(x, z, GY['fos']) for x, z in fo] + [np.array(tubo(x, z, s, GY['fos'], GY['base'] + 12, 11.1)) for x, z in fo for s in (-1, 1)]
    ro = lambda p, C: np.min([np.hypot(p[:, 0] - a, p[:, 2] - b) for a, b in C], axis=0)
    def tipo(c, r):
        y, q = c[1], r.random()
        if y > GY['fos'] + 2: return 'moc'
        if y > GY['fos'] - 12: return 'mad' if q < .35 else 'par' if q < .5 else 'cue'
        if y > GY['cue']: return 'par' if q < .30 else 'cue'
        return 'par' if q < .10 else 'ecl' if q < .135 else 'dd' if q < .15 else 'pri'
    bloque('c', -90., 90., tu, fo, 6.2, tipo, lambda p: h0 - .75 * ss(-40, -70, p[:, 1]), 46000)
    # ── glándula del antro (pilórica): fosita larga, glándulas cortas y enrolladas, con células G ──
    A0, A1 = 134., 252.; fa = [(163, ZF), (222, ZF), (192.5, -33.)]; ta = [fosa(x, z, -92.) for x, z in fa]
    for x, z in fa:
        for s in (-1, 1): Y = np.linspace(-90, -166, 11); w = r.uniform(0, 6); ta.append(np.array([(x, -86, z, 12.4)] + [(x + s * (14.4 * min(1, k / 2.) + 1.4 * math.sin(k * 1.35 + w) * min(1, k / 4)), y, z, 10.6) for k, y in enumerate(Y)])) if s > 0 or x < 160 or 1 else None
    def tipoa(c, r):
        y, q = c[1], r.random()
        if y > -88: return 'moc'
        return 'mad' if y > -98 and q < .3 else 'gg' if q < .17 else 'dd' if q < .24 else 'pil'
    bloque('a', A0, A1, ta, fa, 6.2, tipoa, lambda p: h0 - .7 * ss(-80, -100, p[:, 1]), 26000)
    for k in TO:   # cada célula lleva su centro (_ax) y su distancia a la zona que se erosiona en «Cómo funciona» (_u = 10 + mm / 100)
        V, T = junta([q[:2] for q in TO[k]]); ce = np.concatenate([np.repeat(q[2][None], len(q[0]), 0) for q in TO[k]]); pon('g_' + k, V, T, True, _ax=ce - V, _u=10 + mn(np.linalg.norm((ce - ERO) * [1, .8, 1], axis=1), 90) / 100)
    LIN['ero'] = ERO
    pon('g_lam', *P3(*junta(LA)), True)
    def losa(n, y0, y1, on, t):
        L = []
        for a, b in ((-90., 90.), (A0, A1)): g = rejilla([a - 2, y0 - 3, ZB - 2], [b + 2, y1 + 3, 2], 1.); o = on * np.sin(g.X * .09) * np.cos(g.Z * .1); L.append(M_(mx(mx(np.abs(g.X - (a + b) / 2) - (b - a) / 2, mx(g.Z, ZB - g.Z)), mx(g.Y - y1 - o, y0 + o - g.Y)) + .12 * np.sin(g.X * .31) * np.sin(g.Z * .37 + 1) * np.cos(g.Y * .4).astype(f32), g, t, 2))
        pon(n, *P3(*junta(L)), True)
    losa('g_mmu', YB - 8.5, YB - .4, .5, 5000); losa('g_sub', YB - 34, YB - 9.4, .5, 6000)
    # ── vasos: suben entre las glándulas, rodean las bocas de las fositas y vuelven por las vénulas ──
    yS = YB - 20
    for (a, b, xs, F_, R_) in ((-90., 90., (-30., 30., -88., 88.), fo, 18.5), (A0, A1, (192.5, 136.2, 249.8), fa, 18.5)):
        VA.append(np.array([(x, yS - 5 + .6 * math.sin(x * .05), -.6, 2.7) for x in np.linspace(a + 3, b - 3, 24)])); VV.append(np.array([(x, yS + 4 + .6 * math.sin(x * .04 + 1), -.8, 3.3) for x in np.linspace(a + 3, b - 3, 24)])); col = []
        for i, x in enumerate(xs):
            s = 1 if x < b - 8 else -1; z = -.35; up = [(x, YB - 3, z, 1.25), (x, YB * .7, z, 1.1), (x, YB * .4, z, 1.05), (x, -22, z, 1.05), (x, -14, z, 1.05)]; (VA if i % 2 == 0 else VV).append(curva([(x, yS - 5 if i % 2 == 0 else yS + 4, -.7, 1.7), (x, YB - 9, -.4, 1.6), (x, YB - 3, z, 1.3)], 6)); CA.append(np.asarray(curva(up, 7))); [CA.append(np.asarray(curva([(x, -14, z, 1.05), (x + d * .45, -9.4, z, 1.), (x + d, -7.5, -.5, 1.)], 7))) for d in (-9.1, 9.1) if a + 1 < x + d < b - 1 and any(abs(abs(x + d - fx) - R_ * 1.13) < 3.2 and fz == ZF for fx, fz in F_)]; col.append((x, z - 1.))
        for (fx, fz) in F_:   # anillo de capilares bajo la superficie, alrededor de cada boca
            H = np.linspace(0, PI2, 40); P = np.stack([fx + R_ * 1.13 * np.cos(H), 0 * H - 7.5, fz + R_ * 1.13 * np.sin(H), 0 * H + 1.], 1); ok = (P[:, 0] > a + 1.6) & (P[:, 0] < b - 1.6) & (P[:, 2] < -.4) & (P[:, 2] > ZB + 1.6)
            for q in np.split(np.arange(40), np.where(np.diff(ok.astype(int)) != 0)[0] + 1):
                if ok[q[0]] and len(q) > 3: CA.append(P[q])
    n0 = len(CA)
    for q in CA[:]:   # cada extremo libre se une al punto más cercano de otro capilar
        for p in (q[0], q[-1]):
            if p[1] < YB: continue
            o = np.concatenate([t for t in CA[:n0] if t is not q]); d = np.linalg.norm(o[:, :3] - p[:3], axis=1); k = d.argmin()
            if .6 < d[k] < 26: m = (p[:3] + o[k, :3]) / 2; m[1] = min(m[1], -7.5); CA.append(np.asarray(curva([(*p[:3], 1.), (*m, .95), (*o[k, :3], 1.)], 5)))
    for n, L, m in (('g_art', VA, 12), ('g_ven', VV, 12), ('g_cap', CA, 8)): pon(n, *P3(*junta([vaso(q, 1.7, m) for q in L])))
    puntas('glándula', CA, VA + VV)
    # ── moco: gel pegado al epitelio, interrumpido solo por el paso del jugo en las bocas ──
    t0, t1 = h0 + 1.4, h0 + 36.; L = []
    for a, b, F_ in ((-90., 90., fo), (A0, A1, fa)):
        g = rejilla([a - 2, t0 - 14, ZB - 2], [b + 2, t1 + 5, 2], 1.); o = 1.6 * np.sin(g.X * .07 + 1) * np.cos(g.Z * .08); ba = t0 + 0 * g.X; F = mx(mx(np.abs(g.X - (a + b) / 2) - (b - a) / 2, mx(g.Z, ZB - g.Z)), mx(t0 - g.Y, g.Y - t1 - o))
        for x, z in F_: F = sX(F, 4.2 + .8 * np.sin(g.Y * .2) - np.hypot(g.X - x - 1.2 * np.sin(g.Y * .12), g.Z - z), 3.)
        L.append(M_(F.astype(f32), g, 9000, 2))
    V, T = P3(*junta(L)); pon('g_mco', V, T, True, _ax=np.c_[0 * V[:, 0], -.66 * np.maximum(V[:, 1] - t0, 0), 0 * V[:, 0]], _u=0 * V[:, 0] + 7)   # _u = 7: el gel adelgaza en «La barrera»
    # ── Helicobacter pylori: bacilo en espiral con flagelos en un polo ──
    def heli(s): g = np.random.default_rng(s); t = np.linspace(0, 1, 30); w = g.uniform(0, 6); cu = np.stack([(t - .5) * 13, 1.25 * np.sin(t * 12.5 + w), 1.25 * np.cos(t * 12.5 + w), 1.25 - .5 * np.abs(2 * t - 1) ** 6], 1); L = [vaso(cu, .5, 10)]; [L.append(vaso(np.c_[-6.4 - u * 8, cu[0, 1] * (1 - u) + (1.6 * u) * math.sin(k * 1.6) + .7 * np.sin(u * 9 + k), cu[0, 2] * (1 - u) + 1.6 * u * math.cos(k * 1.6) + .7 * np.cos(u * 9 + k), 0 * u + .2], .6, 5)) for k in range(4) for u in [np.linspace(0, 1, 18)]]; return junta(L)
    L = []; HP = [(-34, 20, -9, .5), (-14, 15.5, -20, -.5), (22, 16, -8, 2.6), (37, 24, -22, .3), (-66, 17, -20, 2.9), (70, 17, -26, -.3), (164, 15.5, -20, .4), (212, 19, -24, 2.7)]
    for k, (x, y, z, a) in enumerate(HP): V, T = heli(k); b = [-.35, .2, -.3, .4][k % 4]; c, s = math.cos(a), math.sin(a); R1 = np.array([[c, 0, -s], [0, 1, 0], [s, 0, c]]); c, s = math.cos(b), math.sin(b); R2 = np.array([[c, s, 0], [-s, c, 0], [0, 0, 1]]); L.append((V * .82 @ R2 @ R1 + [x, y, z], T))
    pon('g_hp', *P3(*junta(L))); LIN['hp'] = HP
    LIN.update(cen={k: {t: np.array(v)[r.permutation(len(v))[:40]] for t, v in d.items()} for k, d in CEN.items()}, fo=fo, fa=fa, tub=[np.asarray(t)[:, :3] for t in tu[5:11]], tua=[np.asarray(t)[:, :3] for t in ta[3:7]], ya=yS, h=h0, t1=t1)
    # ── una célula parietal ampliada, abierta por la mitad ──
    ex, ey = -160., -84.; h = .5; G = rejilla([ex - 46, ey - 46, -40], [ex + 46, ey + 54, 4], h); X, Y, Z = G.X - ex, G.Y - ey, G.Z; cu = sU(elip(X, Y + 5, Z, 37, 33, 33), elip(X, Y - 22, Z, 19, 24, 17), 12.) + .5 * ru(X * .08, Y * .08, Z * .08, 3)
    can = [[(0, 52, 0, 4.4), (0, 38, 0, 3.4), (0, 27, 0, 3.4)], [(0, 27, 0, 3.4), (-9, 20, 0, 3.2), (-18, 9, 0, 3.1), (-23, -4, 0, 3.), (-20, -17, 0, 2.8)], [(0, 27, 0, 3.4), (9, 20, 0, 3.2), (18, 9, 0, 3.1), (23, -4, 0, 3.), (20, -17, 0, 2.8)], [(-13, 15, 0, 2.9), (-9, 12, -10, 2.8), (-10, 0, -20, 2.6)], [(13, 15, 0, 2.9), (9, 12, -10, 2.8), (10, 0, -20, 2.6)]]
    CN = campo_tubos(G, [s for q in can for s in segs(np.asarray(curva([(x + ex, y + ey, z, rr) for x, y, z, rr in q], 6)))], .8, margen=9.); mv = .75 * np.sin(X * 2.1) * np.sin(Y * 2.1) * np.sin(Z * 2.1 + .8); NU = np.array([0., -10., 0.]); nu = elip(X, Y + 10, Z, 10.6, 9.6, 10); lado = mx(cu, Z)
    MI = []; r2 = np.random.default_rng(4)
    for k in range(4000):
        if len(MI) > 58: break
        x, y = r2.uniform(-36, 36), r2.uniform(-37, 42); z = 0. if k < 2600 else r2.uniform(-28, -8); q = np.array([x, y, z]); i = tuple(np.round((q + [ex, ey, 0] - G.lo) / G.h).astype(int))
        if cu[i] > -5.4 or CN[i] < 6.6 or np.hypot(x, y + 10) < 16.2 or any(np.linalg.norm((q - m[0])) < 9.3 for m in MI): continue
        MI.append((q, r2.uniform(0, math.pi)))
    mi = np.full(X.shape, 50., f32)
    for q, a in MI: c, s = math.cos(a), math.sin(a); w = G.ventana(q + [ex, ey, 0] - 6, q + [ex, ey, 0] + 6) if hasattr(G, 'ventana') else tuple(slice(max(int((q[k] + [ex, ey, 0][k] - 6 - G.lo[k]) / G.h), 0), int((q[k] + [ex, ey, 0][k] + 6 - G.lo[k]) / G.h) + 1) for k in range(3)); U = lambda A: np.broadcast_to(A, tuple(G.n))[w]; xx, yy, zz = U(X) - q[0], U(Y) - q[1], U(Z) - q[2]; mi[w] = mn(mi[w], elip(xx * c + yy * s, -xx * s + yy * c, zz, 4.5, 2.5, 2.5))
    TV = []
    for k in range(6000):
        if len(TV) > 120: break
        q = np.array([r2.uniform(-34, 34), r2.uniform(-34, 40), 0.]); i = tuple(np.round((q + [ex, ey, 0] - G.lo) / G.h).astype(int))
        if cu[i] > -2.6 or not 2.4 < CN[i] < 6.5 or mi[i] < 1.7 or np.hypot(q[0], q[1] + 10) < 12.6 or any(np.linalg.norm(q - m) < 2.9 for m in TV): continue
        TV.append(q)
    tv = campo_tubos(G, [s for q in TV for a in [r2.uniform(0, 3.1)] for s in segs(np.array([(q[0] + ex - .8 * math.cos(a), q[1] + ey - .8 * math.sin(a), -.2, .95), (q[0] + ex + .8 * math.cos(a), q[1] + ey + .8 * math.sin(a), -.2, .95)]))], 0, margen=3.)
    pon('p_cel', *P3(*M_(np.maximum.reduce([lado, 1.05 - CN, .1 - nu * 9, .15 - mi, .12 - tv]).astype(f32), G, 30000, 1)), True); pon('p_can', *P3(*M_(np.maximum.reduce([CN - .95, -(CN + .35 + mv), Z - .35, cu - 1.2]).astype(f32), G, 30000, 1)), True)
    pon('p_nuc', *P3(*M_(mx(nu * 9, Z - .6).astype(f32), G, 5000, 2)), True); pon('p_mit', *P3(*M_(mx(mi * 1., Z - .9).astype(f32), G, 12000, 2)), True); pon('p_tub', *P3(*M_(tv.astype(f32), G, 9000, 1))); print('   mitocondrias', len(MI), 'tubulovesículas', len(TV)); LIN['par'] = dict(x=ex, y=ey, can=[np.asarray(curva(q, 6))[:, :3] + [ex, ey, 0] for q in can], mit=[q + [ex, ey, 0] for q, _ in MI[:30]]); guarda('glandula')
