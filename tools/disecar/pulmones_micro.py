# Escenas al microscopio de tools/disecar/pulmones.py: el acino y la membrana respiratoria. Modelado propio con campos de distancia, sin primitivas; esquemas, no a escala.
import math, numpy as np
from pulmones_util import *
def tangente(P): t = np.gradient(P[:, :3], axis=0); return t / (np.linalg.norm(t, axis=1, keepdims=True) + 1e-9)

# ───────────── el acino ─────────────
# vía aérea: bronquiolo terminal → bronquiolo respiratorio → conductos alveolares → sacos. Un alvéolo real mide unos 0,2 mm; aquí, unas 10 unidades
def acino(PZ, LIN):
    rng = np.random.default_rng(11); h = .42
    TE = curva([(-4, 92, 0, 7.2), (-3, 78, 1, 7), (-1, 64, 1, 6.6), (0, 53, 0, 6.2)], 8)
    RE = [curva([(0, 53, 0, 6), (-7, 42, 2, 5.6), (-17, 31, 4, 5.2), (-24, 21, 4, 5)], 8), curva([(0, 53, 0, 6), (8, 43, -2, 5.6), (18, 33, -3, 5.2), (26, 23, -2, 5)], 8)]
    CO = [curva([(-24, 21, 4, 5), (-34, 12, 7, 4.8), (-45, 2, 8, 4.6), (-52, -8, 6, 4.6)], 8), curva([(-24, 21, 4, 5), (-22, 7, 0, 4.8), (-19, -8, -3, 4.6), (-20, -22, -2, 4.6)], 8), curva([(26, 23, -2, 5), (24, 9, 4, 4.8), (20, -4, 7, 4.6), (20, -18, 5, 4.6)], 8), curva([(26, 23, -2, 5), (37, 14, -6, 4.8), (47, 4, -7, 4.6), (55, -6, -4, 4.6)], 8)]
    G = rejilla([-78, -50, -30], [80, 96, 32], h); X = np.stack([G.X, G.Y, G.Z], -1)
    # sitios de los alvéolos: anillos alrededor de los conductos y racimo al final; en el bronquiolo respiratorio, unos pocos
    S, due = [], []
    def pone(p, n, m=7.4):
        if all(np.linalg.norm(p - q) > m for q in S): S.append(p); due.append(n)
    for n, P in enumerate(CO):   # racimo del saco
        e = P[-1, :3]; t = tangente(P)[-1]
        for k in range(400):
            v = nrm(rng.normal(size=3)); r = 8.4 if v.dot(t) > -.35 else 0
            if r: pone(e + t * 1.5 + v * r, 4 + n, 6.9)
    for n, P in enumerate(CO):
        L = remuestra(P, 1.); t = tangente(L)
        for k in range(900):
            i = rng.integers(3, len(L) - 1); a = rng.uniform(0, 6.283); M = base(t[i], a); pone(L[i, :3] + M[:, 0] * 9.4, n, 8.)
    for n, P in enumerate(RE):
        L = remuestra(P, 1.); t = tangente(L)
        for k in range(60):
            i = rng.integers(7, len(L) - 3); a = rng.uniform(0, 6.283); M = base(t[i], a); p = L[i, :3] + M[:, 0] * 9.6
            if sum(d == 8 + n for d in due) < 5: pone(p, 8 + n, 11.)
    S = np.array(S); due = np.array(due); print('   alvéolos', len(S))
    lum = tubos(G, segs(TE) + sum([segs(P) for P in RE + CO], []), 1.6, margen=6.)
    d1 = G.lleno(1e3); d2 = G.lleno(1e3); quien = np.zeros(tuple(G.n), np.int16)
    for i, s in enumerate(S):
        w = G.ventana(s - 17, s + 17); d = np.linalg.norm(X[w] - s.astype(f32), axis=-1); a, b, q = d1[w], d2[w], quien[w]; m = d < a; b[...] = np.where(m, a, mn(b, d)); q[m] = i; a[...] = mn(a, d)
    R = 6.8; d1 = d1 + .8 * ru(G.X * .17, G.Y * .17, G.Z * .17, 21); cel = sX(d1 - R, (d1 - d2) * .5 + .42, 1.4)   # hueco de cada alvéolo: redondo, y plano contra el vecino (tabique compartido)
    aire = sU(cel, lum, 1.4); ext = sU(d1 - R - .85, lum - 1.05, 1.6)   # superficie de fuera, en racimo
    tapa = G.Y - (TE[0, 1] - 3); tej = mx(mx(ext, -aire), tapa).astype(f32); del cel
    # reparto del tejido: por tramos de la vía y, en los alvéolos, por el dueño del más próximo
    ejes = [TE] + RE + CO; tr = [np.min([np.linalg.norm(X[::3, ::3, ::3] - q[:3].astype(f32), axis=-1) for q in P[::2]], 0) for P in ejes]
    G3 = Rejilla(G.lo, G.lo + (np.array(tr[0].shape) - 1) * h * 3, h * 3); dv = [pasa(q.astype(f32), G3, G) for q in tr]
    DS = lambda ns: np.minimum.reduce([G.lleno(1e3)] + [np.linalg.norm(X - S[i].astype(f32), axis=-1) for i in range(len(S)) if due[i] in ns])
    camp = {'c_ter': dv[0] - 1, 'c_res': mn(mn(dv[1], dv[2]), DS((8, 9)) - 1.5)}
    for n in range(4): camp['c_con%d' % n] = mn(dv[3 + n], DS((n,)) - 1.5); camp['c_sac%d' % n] = DS((4 + n,)) - 1.5
    for n in range(4):   # el conducto acaba donde empieza el racimo
        e = CO[n][-1, :3]; t = tangente(CO[n])[-1]; camp['c_sac%d' % n] = mn(camp['c_sac%d' % n], np.linalg.norm(X - (e + t * 1.).astype(f32), axis=-1) - 1.)
    # un alvéolo suelto para enseñarlo: el del saco 2 que mira más hacia delante
    ks = [i for i in range(len(S)) if due[i] == 6]; uno = max(ks, key=lambda i: S[i][2]); LIN['alv'] = S[uno].tolist(); LIN['alvs'] = [[*map(float, s), int(d)] for s, d in zip(S, due)]
    camp['c_alv'] = np.linalg.norm(X - S[uno].astype(f32), axis=-1) - 2.2
    K = list(camp); A_ = np.stack([camp[k] for k in K]); del camp
    o1 = A_.min(0); ar = A_.argmin(0); A2 = A_.copy(); np.put_along_axis(A2, ar[None], 1e4, 0); o2 = A2.min(0); del A2
    for i, k in enumerate(K):
        f = mx(tej, (np.where(ar == i, o1 - o2, A_[i] - o1)) * .5 + .03).astype(f32); PZ[k] = asienta(*sinmigas(*malla(f, G, 9000 if k == 'c_alv' else 26000 if k in ('c_ter', 'c_res') else 21000, 1), 150), f, G, 6); print('   ', k, len(PZ[k][1]), flush=True)
    for n in ('c_con', 'c_sac'): PZ[n] = junta([PZ.pop(n + str(q)) for q in range(4)])
    del A_
    # músculo liso: haces en espiral que abrazan el bronquiolo terminal y el principio del respiratorio
    L = []
    for P, a0, a1 in ((TE, .5, .97), (RE[0], .08, .7), (RE[1], .08, .7)):
        Q = remuestra(P, .25); Q = Q[int(len(Q) * a0 * .15):int(len(Q) * a1)]; t = tangente(Q); M = [base(t[0])]
        for v in t[1:]: x = M[-1][:, 0]; x = nrm(x - v * x.dot(v)); M.append(np.stack([x, v, np.cross(x, v)], 1))
        l_ = len(Q) * .25
        for g in np.arange(1.5, l_ - 1.5, 4.2):
            for sg in (1, -1):
                pt = []
                for a in np.linspace(0, 6.283, 40): i = int(np.clip((g + sg * 1.5 * math.sin(a)) / .25, 0, len(Q) - 1)); pt.append([*(Q[i, :3] + M[i] @ np.array([math.cos(a), 0, math.sin(a)]) * (Q[i, 3] + 1.5)), .95])
                L += segs(pt)
    F = tubos(G, L, .35); F = mx(F, -(lum - .95)); F = mx(mx(F, -(d1 - R - .8)), tapa); PZ['c_mus'] = asienta(*sinmigas(*malla(F, G, 42000, 1), 80), F, G, 5); del F
    # vasos: la arteriola baja pegada a la vía por detrás; las vénulas recogen por fuera, lejos de ella
    def pegado(P, o, sale, r0, r1):
        L = remuestra(P, 2.); t = tangente(L); q = []
        for i in range(len(L)): v = np.array(o, float); v = nrm(v - t[i] * v.dot(t[i])); q.append([*(L[i, :3] + v * (L[i, 3] + sale)), r0 + (r1 - r0) * i / (len(L) - 1)])
        return np.array(q)
    def fuera_(P, m, it=60):
        P = P.copy()
        for _ in range(it):
            d = muestra(ext, G, P[:, :3]) - P[:, 3] - m; k = d < 0; k[0] = False
            if k.any(): P[k, :3] -= grad(ext, G, P[k, :3]) * d[k, None] * .7
            P[1:-1, :3] = P[1:-1, :3] * .6 + (P[:-2, :3] + P[2:, :3]) * .2
        return P
    ar_ = [fuera_(pegado(TE, (.5, 0, -1), 4.6, 3., 2.7), .5)]; ra = [fuera_(np.concatenate([ar_[0][-1:], pegado(P, (0, 0, -1), 5.4, 2.4, 2.1)[2:]]), .4) for P in RE]; rc = [fuera_(np.concatenate([ra[i // 2][-1:], pegado(P, (0, 0, -1), 9.5, 1.9, 1.2)[2:]]), .15) for i, P in enumerate(CO)]
    vt = [fuera_(curva([(-16, 92, 6, 3.2), (-15, 79, 8, 3.1), (-12, 67, 11, 3.), (-3, 55, 13, 2.8)], 6), .5)]
    vr = [fuera_(np.concatenate([vt[0][-1:], pegado(P, (0, .4, 1), 6.5, 2.4, 2.2)[2:]]), .4) for P in RE]; vc = [fuera_(np.concatenate([vr[i // 2][-1:], pegado(P, (0, .2, 1), 9.8, 2., 1.2)[2:]]), .15) for i, P in enumerate(CO)]
    recorta = lambda F: mx(F, tapa).astype(f32)
    for n, L in (('c_art', ar_ + ra + rc), ('c_ven', vt + vr + vc)): F = recorta(tubos(G, sum([segs(P) for P in L], []), .8)); PZ[n] = asienta(*sinmigas(*malla(F, G, 26000, 1), 80), F, G, 6)
    LIN['art'] = [np.concatenate([ar_[0], ra[i // 2][1:], rc[i][1:]]).tolist() for i in range(4)]; LIN['ven'] = [np.concatenate([vt[0], vr[i // 2][1:], vc[i][1:]])[::-1].tolist() for i in range(4)]
    LIN['aire'] = [np.concatenate([TE, RE[i // 2][1:], CO[i][1:]]).tolist() for i in range(4)]
    # capilares: malla continua de Voronoi sobre la superficie de los alvéolos (los lados de las celdas son los vasos)
    V, Q = red(ext, G); V = V[(muestra(d1, G, V) < R + 1.6)]; V = V[rng.permutation(len(V))]; C = []; H = {}; pas = 3.3
    for v in V:
        c = tuple(np.floor(v / pas).astype(int))
        if any(np.linalg.norm(v - q) < pas for a in (-1, 0, 1) for b in (-1, 0, 1) for e in (-1, 0, 1) for q in H.get((c[0] + a, c[1] + b, c[2] + e), ())): continue
        H.setdefault(c, []).append(v); C.append(v)
    C = np.array(C); print('    mallas de la red', len(C)); a1 = G.lleno(1e3); a2 = G.lleno(1e3)
    for s in C: w = G.ventana(s - 6, s + 6); d = np.linalg.norm(X[w] - s.astype(f32), axis=-1); a, b = a1[w], a2[w]; m = d < a; b[...] = np.where(m, a, mn(b, d)); a[...] = mn(a, d)
    F = np.sqrt(((a2 - a1) * .62) ** 2 + (ext - .28) ** 2) - .6; F = mx(F, d1 - R - 2.6); F = mx(F, a1 - 4).astype(f32); PZ['c_cap'] = sinmigas(*malla(F, G, 120000, 1), 400); print('    capilares', len(PZ['c_cap'][1]))

# ───────────── la membrana respiratoria ─────────────
# un trozo de tabique entre dos alvéolos. 1 µm ≈ 2,2 unidades en células y vasos; las capas de la barrera van muy engrosadas para que se vean
def membrana(PZ, LIN):
    h = .45; W = (46., 33., 32.); G = rejilla([-54, -36, -40], [54, 54, 40], h); X, Y, Z = G.X, G.Y, G.Z
    caja = lambda a=0.: mx(mx(np.abs(X) - (W[0] - a), np.abs(Z) - (W[2] - a)), Y * 0 - 99)
    ond = 1.6 * np.sin(X * .06 + Z * .03) + 1.2 * np.sin(Z * .08 - .6)
    c1 = curva([(-23, 0, -48, 8.6), (-22, .5, -20, 8.6), (-24, 0, 8, 8.6), (-22, 0, 48, 8.6)], 10); c2 = curva([(23, .5, -48, 8.4), (22, 0, -16, 8.4), (24, .5, 12, 8.4), (23, 0, 48, 8.4)], 10); c3 = curva([(-23, 0, -14, 7.6), (-9, -.5, -9, 7.4), (9, -.5, -5, 7.4), (23, 0, -2, 7.6)], 8)
    C = tubos(G, segs(c1) + segs(c2) + segs(c3), 4., margen=24.)
    M = sU(np.abs(Y - ond) - 4.6, C - 2.5, 9.)     # superficie donde se apoya el epitelio
    arriba = ond - Y
    end = [(-23, 1, 14, 1), (24, -1, -20, -1)]   # núcleos del endotelio: hacen relieve hacia la luz
    nuE = []; bul = C * 0 + 9
    for x, _, z, s in end: nuE.append(elip(X - x, Y - (ond * 0 + s * -8.0), Z - z, 4.6, 1.5, 8.)); bul = mn(bul, elip(X - x, Y + s * 8.2, Z - z, 6.2, 2.7, 10.5))
    luz = sX(C + 0., -bul, 1.6); endo = mx(mx(C - 1.25, -luz), caja()); PZ_ = lambda n, F, t: PZ.__setitem__(n, asienta(*sinmigas(*malla(np.asarray(F, f32), G, t, 1), 60), np.asarray(F, f32), G, 5)) or print('   ', n, len(PZ[n][1]), flush=True)
    basal = mx(mn(mx(C - 2.1, -(C - 1.3)), mx(M - .1, -(M + .85))), mx(-(C - 1.3), caja()))
    inter = mx(mx(M + .9, -(C - 2.15)), caja())
    # neumocitos II: dos células cúbicas en los rincones, entre los capilares
    P2 = [(-1.5, 1, 15.5), (2, -1, -23)]; n2 = X * 0 + 99; nu2 = n2.copy(); lam = n2.copy(); micro = n2.copy(); rng = np.random.default_rng(5)
    for x, s, z in P2:
        y0 = s * 9.2 + (1.5 if s > 0 else -1); q = ((np.abs((X - x) / 9.6) ** 3 + np.abs((Y - y0) / 7.6) ** 3 + np.abs((Z - z) / 9.4) ** 3) ** (1 / 3) - 1) * 7.8 + .35 * ru(X * .25, Y * .25, Z * .25, 4); n2 = mn(n2, q); nu2 = mn(nu2, elip(X - x, Y - y0 + s * 2.6, Z - z, 4.1, 2.9, 4.1))   # el núcleo, en la base; los cuerpos lamelares, hacia el alvéolo
        for k in range(11):
            for _ in range(60):
                v = nrm(rng.normal(size=3)); p = np.array([x, y0, z]) + v * [6.6, 4.9, 6.4]
                if elip(p[0] - x, p[1] - y0 + s * 2.6, p[2] - z, 4.1, 2.9, 4.1) > 2.1 and v[1] * s > -.35 and all(np.linalg.norm(p - o) > 3.4 for o in LIN.setdefault('lam', [])): LIN['lam'].append(p.tolist()); lam = mn(lam, elip(X - p[0], Y - p[1], Z - p[2], 1.75, 1.35, 1.75)); break
        for k in range(90):
            v = nrm(rng.normal(size=3) + [0, s * .9, 0])
            if v[1] * s < .25: continue
            e = [abs(v[0] / 9.6) ** 3 + abs(v[1] / 7.6) ** 3 + abs(v[2] / 9.4) ** 3]; p = np.array([x, y0, z]) + v * e[0] ** (-1 / 3); micro = tubos(G, [(*p, .5, *(p + v * 1.), .4)], 0, F=micro)
    n2 = sU(n2, micro, .5); n2c = mx(n2, -(M + .15))
    sup = mn(M, n2)
    # neumocitos I: láminas finas con el núcleo abultado; el límite entre dos células, por encima de los capilares
    nI = [(-34, 1, -20), (31, 1, 14), (6, 1, -24), (-12, -1, 16), (28, -1, 14)]; ab = X * 0 + 99; nu1 = ab.copy()
    for x, s, z in nI:
        i = np.round((np.array([x, 0, z]) - G.lo) / h).astype(int); col = M[i[0], :, i[2]]; ys = G.e[1]; k = np.where((col < 0))[0]; y0 = ys[k[-1]] if s > 0 else ys[k[0]]; ab = mn(ab, elip(X - x, Y - y0 - s * .6, Z - z, 8.2, 3.3, 6.6)); nu1 = mn(nu1, elip(X - x, Y - y0 - s * 1.5, Z - z, 4.7, 1.55, 3.7))
    e1 = mx(mx(sU(M - 1.5, ab, 3.), -(M - .15)), mx(-(n2 - .3), caja()))
    PZ_('m_end', mx(endo, -mn(nuE[0], nuE[1]) + .12), 34000); PZ_('m_bas', basal, 36000); PZ_('m_int', inter, 22000)
    PZ_('m_n1a', mx(mx(e1, -(nu1 - .12)), arriba), 22000); PZ_('m_n1b', mx(mx(e1, -(nu1 - .12)), -arriba), 22000)
    PZ_('m_n2', mx(mx(n2c, caja()), -(mn(nu2, lam) - .12)), 40000); PZ_('m_lam', lam, 26000); PZ_('m_nuc', mx(mn(mn(nu1, nu2), mn(nuE[0], nuE[1])), caja()), 12000)
    s0 = mn(sU(M - 1.5, ab, 3.), n2); PZ_('m_sur', mx(mx(mx(s0 - 2.3, -(s0 - .55)), caja()), arriba), 22000)
    # fibras elásticas y colágenas del intersticio
    fb = []
    for k in range(9): z0 = -30 + k * 7.3; fb += segs(curva([(x, float(1.3 * math.sin(x * .3 + k) + .5), z0 + 2.2 * math.sin(x * .16 + k * 2), .55) for x in range(-13, 14, 3)], 4))
    fi = mx(mx(tubos(G, fb, .2), M + 1.4), -(C - 2.6)); PZ_('m_fib', mx(fi, caja()), 16000)
    # eritrocitos: discos bicóncavos con el perfil de Evans y Fung (centro hundido, borde grueso), de unos 13,6 unidades en una luz de 17, ladeados y algo doblados al pasar
    R0 = 6.8; ro = np.linspace(0, 1, 160); H_ = R0 / 3.91 * .5 * np.sqrt(mx(1 - ro ** 2, 0)) * (.81 + 7.83 * ro ** 2 - 4.39 * ro ** 4); pr = np.stack([ro * R0, H_], 1); pr = np.concatenate([pr, np.stack([np.full(12, R0), np.linspace(H_[-1], 0, 12)], 1)])
    tr, ty = np.arange(0, 14, .1), np.arange(0, 12, .1); A, B = np.meshgrid(tr, ty, indexing='ij'); D = np.min(np.hypot(A[..., None] - pr[:, 0], B[..., None] - pr[:, 1]), -1); den = B < np.interp(A, ro * R0, H_, right=-1); D = np.where(den, -D, D)
    er = X * 0 + 99
    for P, us, g0 in ((c1, (.17, .32, .47, .62, .77), 0), (c2, (.2, .35, .5, .64, .785), 1), (c3, (.5,), 2)):
        L = remuestra(P, .5); t = tangente(L)
        for j, u in enumerate(us):
            i = int(u * (len(L) - 1)); p = L[i, :3]; a = 2.2 * j + 2.6 * g0 + .5; o = nrm(np.cross(t[i], [math.cos(a), math.sin(a), .1])); n = nrm(t[i] * .74 + o * .67); B_ = base(n, 0); w = G.ventana(p - 10, p + 10); q = np.stack([X[w] - p[0], Y[w] - p[1], Z[w] - p[2]], -1) @ B_
            r_ = np.sqrt(q[..., 0] ** 2 + q[..., 2] ** 2); y = np.abs(q[..., 1] - .022 * q[..., 0] ** 2 + .35); ir, iy = np.clip(r_ / .1, 0, 138.9), np.clip(y / .1, 0, 118.9); a0, b0 = ir.astype(int), iy.astype(int); fr, fy = ir - a0, iy - b0
            f = D[a0, b0] * (1 - fr) * (1 - fy) + D[a0 + 1, b0] * fr * (1 - fy) + D[a0, b0 + 1] * (1 - fr) * fy + D[a0 + 1, b0 + 1] * fr * fy; er[w] = mn(er[w], mx(f, luz[w] + .35)); LIN.setdefault('gr', []).append([*map(float, p)])
    PZ_('m_eri', mx(er, caja()), 44000)
    # macrófago: posado en el alvéolo, con prolongaciones y partículas dentro
    c = np.array([-26., 23.5, 12.]); br = []
    for k, (a, e_, l) in enumerate([(200, -38, 12), (250, -45, 12), (320, -36, 13), (20, -34, 13), (75, -42, 13), (130, -40, 12), (160, 12, 8), (290, 20, 7), (60, 28, 7)]):
        a, e_ = math.radians(a), math.radians(e_); v = np.array([math.cos(a) * math.cos(e_), math.sin(e_), math.sin(a) * math.cos(e_)]); br += segs(curva([[*(c + v * 4), 4.2], [*(c + v * (7 + l * .3)), 2.5], [*(c + v * (7 + l * .72) + [0, -1. if e_ < 0 else .6, 0]), 1.4], [*(c + v * (7 + l)), .7]], 5))
    ma = sU(elip(X - c[0], Y - c[1], Z - c[2], 10.4, 6.6, 9.2), tubos(G, br, 1.5, margen=6.), 3.) + .45 * ru(X * .3, Y * .3, Z * .3, 8); ma = mx(ma, -(s0 - 2.45)); nm = elip(X - c[0] - 2, Y - c[1] - 1, Z - c[2] + 1, 4.2, 3.1, 3.4) + .25 * ru(X * .4, Y * .4, Z * .4, 2)
    pa = X * 0 + 99
    for p in [(-6, -1, 3), (-4, 2.5, 4), (-5, -2, -3), (6, -2.5, 3.), (-1, -3.6, 5), (3, 1.5, 5.6)]: pa = mn(pa, elip(X - c[0] - p[0], Y - c[1] - p[1], Z - c[2] - p[2], 1.25, 1.05, 1.2) + .3 * ru(X, Y, Z, 6))
    PZ_('m_mac', mx(ma, -(mn(nm, pa) - .12)), 60000); PZ_('m_par', pa, 8000); PZ_('m_num', nm, 8000)
    LIN['cap'] = [c1[:, :3].tolist(), c2[:, :3].tolist()]; LIN['mac'] = c.tolist()
