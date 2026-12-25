# Escenas al microscopio de tools/disecar/higado.py: el lobulillo hepático y el páncreas (acinos e islote). Modelado propio con campos de distancia, sin primitivas; esquemas, no a escala.
import math, numpy as np
from pulmones_util import *
F32 = np.float32
def bola(F, G, c, r, k=0, m=.8):
    """une a F una bola de radio r (solo se usa como fresa: poros, abombamientos)"""
    w = G.ventana([c[q] - r - m for q in range(3)], [c[q] + r + m for q in range(3)])
    if w is None: return
    d = np.sqrt((G.X[w] - c[0]) ** 2 + (G.Y[w] - c[1]) ** 2 + (G.Z[w] - c[2]) ** 2) - r; F[w] = sU(F[w], d, k) if k else np.minimum(F[w], d)
def huevo(F, G, c, ejes, M, fr=.5, am=.2, S=0., m=1.):
    """núcleo o cuerpo celular: elipsoide irregular, orientado con la base M (columnas), con abombamientos"""
    R = max(ejes) + m; w = G.ventana([c[q] - R for q in range(3)], [c[q] + R for q in range(3)])
    if w is None: return
    d = [G.X[w] - c[0], G.Y[w] - c[1], G.Z[w] - c[2]]; u = [sum(d[q] * M[q, j] for q in range(3)) / ejes[j] for j in range(3)]; n = np.sqrt(u[0] ** 2 + u[1] ** 2 + u[2] ** 2) + 1e-6
    F[w] = np.minimum(F[w], (n - 1) * min(ejes) + am * (np.sin(d[0] * fr * 3 + S) * np.cos(d[1] * fr * 2.6 + S * 2) + np.sin(d[2] * fr * 2.8 - S)) * .5)
def vor(G, S, R):
    """reparto en células: distancia al límite con la vecina (negativa dentro) y número de célula"""
    d1 = G.lleno().astype(F32); d1[:] = 1e6; d2 = d1.copy(); i1 = np.full(d1.shape, -1, np.int32); i2 = i1.copy()
    for k, c in enumerate(S):
        w = G.ventana([c[q] - R for q in range(3)], [c[q] + R for q in range(3)])
        if w is None: continue
        d = ((G.X[w] - c[0]) ** 2 + (G.Y[w] - c[1]) ** 2 + (G.Z[w] - c[2]) ** 2).astype(F32); a, b, ia, ib = d1[w], d2[w], i1[w], i2[w]; p = d < a; s = (~p) & (d < b)
        b[p] = a[p]; ib[p] = ia[p]; a[p] = d[p]; ia[p] = k; b[s] = d[s]; ib[s] = k; d1[w], d2[w], i1[w], i2[w] = a, b, ia, ib
    S = np.asarray(S, F32); L = np.linalg.norm(S[i1] - S[i2], axis=-1); return np.where((i1 >= 0) & (i2 >= 0), -(d2 - d1) / (2 * L + 1e-6), -9.).astype(F32), i1
def tandas(S, R):
    """reparte las células en tandas sin vecinas entre sí: cada tanda se malla aparte y las rendijas entre células salen limpias"""
    S = np.asarray(S, float); t = np.zeros(len(S), int)
    for i in range(len(S)): v = set(t[:i][np.linalg.norm(S[:i] - S[i], axis=1) < R]); t[i] = next(q for q in range(99) if q not in v)
    return t
def limpia(V, T, vmin=1.):
    """quita las migas sueltas: trozos cerrados de menos de vmin de volumen (los huecos de los núcleos, de volumen negativo, se quedan)"""
    T = T.astype(int); p = np.arange(len(V))
    while True:
        m = p[T].min(1); q = p.copy()
        for i in range(3): np.minimum.at(q, T[:, i], m)
        q = q[q]
        if (q == p).all(): break
        p = q
    c = p[T[:, 0]]; v = np.bincount(c, np.einsum('ij,ij->i', V[T[:, 0]], np.cross(V[T[:, 1]], V[T[:, 2]])) / 6, len(V)); T = T[(v[c] < 0) | (v[c] >= vmin)]; u, i = np.unique(T, return_inverse=True); return V[u], i.reshape(-1, 3)
def celulas(P, PZ, n, F, G, tris, ic, S, cua, R=10.5, h=.34, red_=2):
    """células de una misma pieza (las de la lista «cua»), cada una cerrada, con el borde redondeado"""
    H = rejilla(G.lo + .7, G.lo + (G.n - 4) * G.h, h); cua = np.asarray(cua, int); t = tandas(np.asarray(S)[cua], R); tj = np.full(len(S) + 1, -1); tj[cua] = t; K = tj[ic]; o = []; m = t.max() + 1
    for q in range(m):
        U = pasa(np.where(K == q, F, .6).astype(F32), G, H)
        for _ in range(red_):
            for a in range(3): b = np.moveaxis(U, a, 0); c = b.copy(); c[1:-1] = (b[:-2] + 2 * b[1:-1] + b[2:]) / 4; U = np.moveaxis(c, 0, a)
        o.append(M_(np.ascontiguousarray(U, F32), H, max(400, int(tris * (t == q).mean())), 1))
    PZ[n] = limpia(*junta(o)); print('   ', n, len(PZ[n][1]), 'células', len(cua), 'tandas', m, flush=True)
giro = lambda a: np.array([math.cos(a), math.sin(a)])

# ───────────── el lobulillo ─────────────
# hexágono en el plano x-y, con la vena central en el eje z; la cara de delante (z = ZT) es un corte que abre los sinusoides de la primera fila
def lobulillo(PZ, LIN, P, h=.21):
    r = np.random.default_rng(3); ZT, ZB, A0, A1 = 4.3, -7.4, 37.5, 45.1; G = rejilla([-55, -55, ZB - 1.2], [55, 55, ZT + 1.6], h); X, Y, Z = G.X, G.Y, G.Z; hexa = lambda x, y: np.maximum.reduce([np.abs(x * math.cos(a) + y * math.sin(a)) for a in (math.pi / 6, math.pi / 2, 5 * math.pi / 6)])
    print('   rejilla', tuple(G.n)); tapa = np.maximum(Z - ZT, ZB - Z).astype(F32); HX = hexa(X, Y); ESQ = [np.array([*(47.6 * giro(k * math.pi / 3)), 0.]) for k in range(6)]
    # sinusoides: 6 cerca de la vena central que se abren en 12; dos filas (z = 4, abierta por el corte, y z = -3.6)
    SIN, CAN = [], []; rr = 1.62
    def radio(a): u = giro(a); return 40.4 / max(abs(u @ giro(q)) for q in (math.pi / 6, math.pi / 2, 5 * math.pi / 6))
    for fila, z in enumerate((4., -7.1)):   # la de detrás la abre el corte de detrás: el lobulillo se ve igual de completo por las dos caras
        for k in range(6):
            a = k * math.pi / 3 + math.pi / 12; t = [np.array([*(giro(a + .05 * math.sin(q)) * q), z]) for q in np.linspace(4.5, 17, 7)]
            for s in (-1, 1):
                b = a + s * math.pi / 12; e = radio(b); L = [np.r_[p, rr] for p in t[:-1]]
                for q in np.linspace(20, e, 10): f = min(1, (q - 17) / 9); an = a + (b - a) * (f * f * (3 - 2 * f)) + .035 * math.sin(q * .55 + k * 2 + s); L.append(np.array([*(giro(an) * q), z, rr]))
                SIN.append(remuestra(curva([tuple(q) for q in L], 8), .8))
    # venas de reparto por los lados del hexágono, con la sangre de la porta y de la arteria, y conductillo biliar por fuera
    POR, ART_, BIL_ = [], [], []
    for k in range(6):
        a, b = ESQ[k], ESQ[(k + 1) % 6]; ce = nrm(a + b); al = lambda f, d, z, ra: tuple(a * (1 - f) + b * f - ce * d + np.array([0, 0, z])) + (ra,)
        for i, j in ((0, 1), (1, 0)):
            f = lambda q: q if i == 0 else 1 - q
            POR.append(remuestra(curva([al(f(.03), .2, -1, 2.2), al(f(.16), .9, -.9, 1.9), al(f(.32), 1.1, -1.1, 1.6), al(f(.5), 1.1, -1.2, 1.4)], 8), .8))
        # la arteriola de cada lado sale de la tríada de una esquina y el conductillo desemboca en la de la otra: un solo tubo seguido, sin cortes
        ang = lambda q, g, d: ESQ[q % 6] + np.array([*(giro(q * math.pi / 3 + g) * d), 0]); a0, b1 = ang(k, .9, 3.6), ang(k + 1, -.9, 3.9)
        ART_.append(remuestra(curva([(*a0[:2], -3.4, 1.05), al(.13, -2.6, -4., .95), al(.24, -1.5, -4.5, .85), al(.45, -1.2, -4.6, .8), al(.68, -1.2, -4.6, .72), al(.87, -1.4, -4.6, .6)], 8), .8))
        BIL_.append(remuestra(curva([al(.1, -1.1, 2., .72), al(.25, -1.8, 2.05, .8), al(.5, -2.6, 2.05, .86), al(.75, -2.3, 2., .92), al(.87, -2.7, 1.6, 1.05), (*b1[:2], .6, 1.2)], 8), .8))
    TRI = [[(ESQ[k] + np.array([*(giro(k * math.pi / 3 + g) * d), 0]), R_) for g, d, R_ in ((math.pi, 1.6, 2.9), (.9, 3.6, 1.5), (-.9, 3.9, 1.7))] for k in range(6)]   # vena, arteriola, conductillo
    ver = lambda c, R_: (c[0], c[1], ZB - 3, R_, c[0], c[1], ZT + 3, R_)
    # cada sinusoide acaba en la vena de reparto: baja hasta ella
    BOCA = []
    for L in SIN:
        e = L[-1, :3]; q = min((p for M in POR for p in M[:, :3]), key=lambda p: np.linalg.norm(p - e)); BOCA.append(remuestra(curva([tuple(e) + (rr,), tuple((e + q) / 2 + np.array([0, 0, .3])) + (1.4,), tuple(q) + (1.2,)], 6), .6))
    sg = lambda Ls, d=0.: [tuple(np.r_[a[:3], a[3] + d, b[:3], b[3] + d]) for L in Ls for a, b in zip(L[:-1], L[1:])]
    ej = tubos(G, sg(SIN), .5, margen=2.6); bo = tubos(G, sg(BOCA), .4, margen=1.6); lum = np.minimum(ej, bo); vc = np.sqrt((X + .3 * np.sin(Z * .5)) ** 2 + Y ** 2) - 5.6 - .25 * np.sin(np.arctan2(Y, X) * 5)
    # canalículos: entre dos sinusoides vecinos, de la vena central hacia fuera, con ramitas entre las células
    n12 = [sorted([L for L in SIN[12 * f:12 * f + 12]], key=lambda L: math.atan2(L[-1, 1], L[-1, 0])) for f in (0, 1)]
    for f, z in enumerate((4., -7.)):
        for i in range(12):
            A, B = n12[f][i], n12[f][(i + 1) % 12]; M = []; ra = np.linspace(11, 41.3 if f == 0 else 34, 24)
            for q in ra:
                p = A[np.abs(np.linalg.norm(A[:, :2], axis=1) - q).argmin(), :2]; s = B[np.abs(np.linalg.norm(B[:, :2], axis=1) - q).argmin(), :2]; m = p + s
                if np.linalg.norm(p - s) < 8.5: continue
                m = nrm(m) * q; t = nrm([-m[1], m[0]]); m = m + t * .55 * math.sin(q * 1.15 + i); M.append((*m, z - .1 + .25 * math.sin(q * .9), .42 + .25 * (q / 41) ** 2))
            if len(M) > 5: CAN.append((f, i, remuestra(curva(M, 6), .6)))
    RAM = []
    for f, i, L in CAN:
        for q in range(5, len(L) - 6, 11):
            t = nrm(L[q + 1, :3] - L[q - 1, :3]); s = 1 if (q // 11) % 2 else -1; n = np.array([-t[1], t[0], 0]) * s; RAM.append(np.array([(*L[q, :3], .42), (*(L[q, :3] + n * 1.2 + t * .3), .4), (*(L[q, :3] + n * 2.1), .32)]))
        if f == 0: e = L[-1, :3]; q = min((p for M in BIL_ for p in M[:, :3]), key=lambda p: np.linalg.norm(p - e)); RAM.append(remuestra(curva([tuple(e) + (.65,), tuple((e + q) / 2 + np.array([0, 0, .4])) + (.65,), tuple(q) + (.6,)], 6), .5))
        else: M = next(M for f_, i_, M in CAN if f_ == 0 and i_ == i); e = L[-1, :3]; q = M[np.linalg.norm(M[:, :2] - e[:2], axis=1).argmin(), :3]; RAM.append(remuestra(curva([(*e, .5), (*(e + (q - e) * .35 + [.5, .3, 0]), .48), (*(e + (q - e) * .7 - [.4, .4, 0]), .48), (*q, .5)], 8), .5))   # la red de detrás se une a la de delante entre las células
    can = tubos(G, sg([L for _, _, L in CAN]) + sg(RAM), .25, margen=1.6)
    # células de Kupffer (dentro del sinusoide, pegadas a la pared) y estrelladas (en el espacio de Disse, con gotas de vitamina A)
    ku = G.lleno(); es = G.lleno(); gv = G.lleno(); kn = G.lleno(); KUP, EST = [], []
    fro = SIN[:12]
    for i, L in enumerate(fro):
        j = 15 + (i * 7) % 19 if i % 2 == 0 else None
        if j is not None and j < len(L) - 5:
            c = L[j, :3]; t = nrm(L[j + 1, :3] - L[j - 1, :3]); n = np.array([-t[1], t[0], 0]) * (1 if i % 4 else -1); o = c + n * .62 + np.array([0, 0, -.45]); KUP.append(o); B_ = np.stack([t, n, np.cross(t, n)], 1); huevo(ku, G, o, (1.45, .78, .8), B_, 1.1, .16, i); huevo(kn, G, o + np.array([0, 0, .28]), (.62, .4, .46), B_, 1, .05, i)
            pat = []
            for g in range(7): v = t * math.cos(g * .9 + i) + n * math.sin(g * .9 + i) * .55 + np.array([0, 0, -.35 + .22 * (g % 3)]); pat.append((*(o + v * .8), .42, *(o + v * 2.05 + t * .3 * (-1) ** g), .17))
            tubos(G, pat, .3, ku, margen=.9)
        j = 24 + (i * 5) % 14
        if i % 2 and j < len(L) - 6:
            c = L[j, :3]; t = nrm(L[j + 1, :3] - L[j - 1, :3]); s = 1 if i % 4 == 1 else -1; n = np.array([-t[1], t[0], 0]) * s; o = c + n * 2.95 + np.array([0, 0, -.35]); EST.append(o); B_ = np.stack([t, n, np.cross(t, n)], 1); huevo(es, G, o, (1.9, .85, .95), B_, .9, .12, i); br = []
            for g in (-1, 1):   # brazos que abrazan el sinusoide
                for d in (1.4, 3.6):
                    q = [c + t * g * d + (n * math.cos(w) + np.array([0, 0, -1.]) * math.sin(w)) * 2.52 for w in np.linspace(.15, 2.7, 9)]; q = [o + t * g * .9] + q; br += [(*a, .36, *b, .3) for a, b in zip(q[:-1], q[1:])]
            tubos(G, br, .3, es, margen=.9)
            for g in range(7): bola(gv, G, o + t * (g - 3) * .5 + n * (.32 * (-1) ** g) + np.array([0, 0, .55 + .1 * (g % 2)]), .36 + .05 * (g % 3))
    # endotelio con poros agrupados (placas cribosas) y sin lámina basal; por fuera, el espacio de Disse
    por = G.lleno(); npo = 0
    for i, L in enumerate(SIN):
        for j in range(4, len(L) - 5, 4):
            t = nrm(L[j + 1, :3] - L[j - 1, :3]); n = nrm(np.cross(t, [0, 0, 1.])); b = np.cross(t, n)
            for an in (r.uniform(3.3, 4.2), r.uniform(4.3, 5.2), r.uniform(5.3, 6.1)):
                sgn = (1 if b[2] > 0 else -1) * (1 if i < 12 else -1)
                for g in range(7):
                    q = an + (0 if g == 0 else .46 * math.cos(g * 1.047)); u = 0 if g == 0 else .92 * math.sin(g * 1.047); d = n * math.cos(q) + b * sgn * math.sin(q); bola(por, G, L[j, :3] + t * u + d * (rr + .28), .31, 0, .5); npo += 1
    print('   poros', npo); tejido = np.maximum(HX - A0, tapa)
    end = np.maximum(mx(mx(ej - .52, -ej), -por), np.maximum(HX - A0 - .4, tapa)); end = mx(end, .1 - (vc - .9)); end = mx(end, .12 - ku)
    cv = np.maximum(mx(vc - .9, -vc), tapa); cv = mx(cv, .05 - ej)
    fuera = np.minimum.reduce([ej - 1.05, vc - 1.05, can - .12, es - .16])   # lo que el hepatocito deja libre
    # hepatocitos: dos hileras entre sinusoides, cada célula toca un sinusoide y un canalículo
    S = []; de = lambda p: muestra(ej, G, np.asarray(p)[None])[0]
    for z in (1.2, -4.3):
        for _ in range(9000):
            a, q = r.uniform(0, 6.283), 7 + 34 * math.sqrt(r.uniform()); p = np.array([*(giro(a) * q), z + r.uniform(-.7, .7)])
            if hexa(p[0], p[1]) < A0 - 1.5 and muestra(can, G, p[None])[0] > 1.9 and de(p) > 1.6 and all(np.linalg.norm(p - s) > 5.7 for s in S): S.append(p)
    S = np.array(S); print('   hepatocitos', len(S)); e, ic = vor(G, S, 11.5); cel = sX(sX(np.maximum(e + .24 + .16 * ru(X * .55, Y * .55, Z * .55, 2), tejido), -fuera, .35), tejido, .25).astype(F32); rad = np.array([hexa(p[0], p[1]) for p in S]); zo = np.digitize(rad, [17.5, 27.5])[np.maximum(ic, 0)]; aj = np.where(ic < 0, 9., 0).astype(F32)
    nuc = G.lleno(); nul = G.lleno(); N_ = []
    for k, p in enumerate(S):
        det = p[2] < -1.55; sz = -1 if det else 1; Q_ = np.vstack([[0, 0], r.uniform(-2.6, 2.6, (60, 2))]); Q_ = np.c_[p[0] + Q_[:, 0], p[1] + Q_[:, 1], np.full(61, -6.2 if det else 3.1)]; v_ = np.minimum(np.minimum(muestra(fuera, G, Q_), -muestra(e, G, Q_)), A0 - .1 - np.array([hexa(q[0], q[1]) for q in Q_])); v_[ic[tuple(np.round((Q_ - G.lo) / G.h).astype(int).T)] != k] = -9; c = Q_[v_.argmax()]; f = min(1., v_.max() / 1.95)   # el sitio más holgado de la célula
        if f < .52: continue
        B_ = base(nrm(r.normal(size=3))); huevo(nuc, G, c, (1.75 * f, 1.6 * f, 1.68 * f), B_, .7, .1, k); bola(nul, G, c + np.array([.45, .3, 1.05 * sz]) * f, .42 * f)
        if not det: N_.append(c)
    # pegadas dos piezas vecinas no se tocan: el núcleo lleva su hueco en la célula
    nucz = mx(nuc, np.maximum(Z - (ZT - .02), ZB + .02 - Z)); hueco = mx(cel, .17 - nuc)
    zc = np.digitize(rad, [17.5, 27.5])
    for k, n in ((2, 'l_h1'), (1, 'l_h2'), (0, 'l_h3')): celulas(P, PZ, n, hueco + aj, G, (96000, 60000, 32000)[2 - k], ic, S, np.where(zc == k)[0], 11.)
    P('l_nuc', mx(nucz, .06 - nul).astype(F32), G, 40000, 1); P('l_end', end.astype(F32), G, 110000, 0); P('l_vc', cv.astype(F32), G, 16000, 1)
    P('l_kup', mx(mx(ku, .06 - kn), ej + .06).astype(F32), G, 14000, 1); P('l_kun', mx(kn, ej + .06).astype(F32), G, 2400, 1); esz = np.maximum(es, .62 - ej); P('l_est', mx(esz, .05 - gv).astype(F32), G, 22000, 1); P('l_vit', np.maximum(gv, .62 - ej).astype(F32), G, 5000, 1)
    P('l_can', np.maximum(mx(can, tapa), .1 - vc).astype(F32), G, 34000, 1)
    # espacio porta: tejido conjuntivo con la tríada y los vasos de reparto
    pv = np.minimum(tubos(G, sg(POR), .4, margen=1.8), tubos(G, [ver(*T[0]) for T in TRI], .3, margen=1.8)); pv = sU(pv, bo, .4); pa = np.minimum(tubos(G, sg(ART_), .3, margen=1.6), tubos(G, [ver(*T[1]) for T in TRI], .3, margen=1.6)); pb = np.minimum(tubos(G, sg(BIL_), .3, margen=1.6), tubos(G, [ver(*T[2]) for T in TRI], .3, margen=1.6))
    ens = np.minimum.reduce([np.sqrt((X - q[0]) ** 2 + (Y - q[1]) ** 2) for q in ESQ]) - 8.6; con = sU((HX - A1).astype(F32), ens.astype(F32), 2.); con = mx(mx(con, A0 + .25 - HX), tapa)
    tw = []
    for B_ in BOCA[12:]:   # ramitas de la arteriola a la boca de cada sinusoide de detrás: ahí se juntan las dos sangres
        q, e = min(((M[k_, :3], c_[:3]) for M in ART_ for k_ in range(len(M)) for c_ in B_[2:-1]), key=lambda x: np.linalg.norm(x[0] - x[1])); tw.append(np.array([(*q, .5), (*((q + e) / 2), .46), (*e, .46)]))
    twl = tubos(G, sg(tw, -.2), .1, margen=1.2); twp = tubos(G, sg(tw, .12), .1, margen=1.2)
    grv = (.55, .62, .6); dentro = [pv - grv[0], pa - grv[1], pb - grv[2]]; con = mx(con, .12 - np.minimum(np.minimum.reduce(dentro), twp)); con = mx(con, .12 - np.minimum(can, ej - .55)); fib = .16 * np.sin(X * 1.7 + 2 * np.sin(Y * .6)) * np.sin(Y * 1.5 + Z * .9)
    P('l_con', (con + np.where(con > -1.5, fib * .5, 0)).astype(F32), G, 40000, 1)
    lim = np.maximum(tapa, A0 - 1.8 - HX); wall = lambda T, l_: mx(mx(T, -l_), lim)
    vp = mx(wall(dentro[0], pv), .1 - can); vp = mx(vp, -(ej - .55)); vp = mx(vp, -twl); va = mx(mx(np.minimum(wall(dentro[1], pa), mx(mx(mx(twp, -twl), pa_ - dentro[1] if 0 else -dentro[1]), lim)), -twl), .1 - np.minimum(dentro[0], pv)); vb = mx(mx(wall(dentro[2], pb), .1 - pv), .1 - pa); vb = mx(vb, -(can - .02))
    P('l_por', vp.astype(F32), G, 34000, 1); P('l_art', va.astype(F32), G, 24000, 1); P('l_bil', vb.astype(F32), G, 26000, 1)
    # eritrocitos: discos bicóncavos en los sinusoides abiertos y en la vena central
    er = G.lleno(); ER = []
    for i, L in enumerate(fro):
        for j in range(6 + i % 3, len(L) - 3, 6):
            c = L[j, :3] + np.array([0, 0, -.15])
            if min([9] + [np.linalg.norm(c - q) for q in KUP]) < 3.2 or np.linalg.norm(c[:2]) < 6.8: continue
            ER.append((c, nrm(r.normal(size=3) + np.array([0, 0, .8]))))
    for k in range(16): a = r.uniform(0, 6.28); q = 4.1 * math.sqrt(r.uniform()); ER.append((np.array([*(giro(a) * q), 2.9 - (k % 6) * 1.7]), nrm(r.normal(size=3))))
    PU_ = []
    for c, n in ER:
        if any(np.linalg.norm(c - q) < 2.5 for q in PU_): continue
        PU_.append(c); w = G.ventana(c - 1.9, c + 1.9); d = [G.X[w] - c[0], G.Y[w] - c[1], G.Z[w] - c[2]]; v = sum(d[q] * n[q] for q in range(3)); rho = np.sqrt(np.maximum(d[0] ** 2 + d[1] ** 2 + d[2] ** 2 - v ** 2, 0)); u = np.clip(rho / 1.22, 0, 1); gr = (.19 + .5 * u ** 2 - .42 * u ** 4) * np.sqrt(np.maximum(1 - u ** 6, 0)) + .02; er[w] = np.minimum(er[w], np.maximum(np.abs(v) - gr, rho - 1.22))
    P('l_eri', mx(mx(er, np.minimum(ej, vc) + .05), Z - ZT - .9).astype(F32), G, 22000, 1)
    # puntos de referencia para las animaciones
    L = min((L for L in fro), key=lambda L: abs(math.atan2(L[-1, 1], L[-1, 0]) + .9)); m = L[int(len(L) * .62)]; c = min(N_, key=lambda p: np.linalg.norm(p - m[:3])); K_ = min((M for f, i, M in CAN if f == 0), key=lambda M: np.linalg.norm(M[:, :3] - c, axis=1).min()); q = K_[np.linalg.norm(K_[:, :3] - c, axis=1).argmin(), :3]
    v3 = lambda A: np.asarray(A)[:, :3].round(2).tolist()
    LIN.update(sin=[v3(np.vstack([L[::2], L[-1:]]))[::-1] for L in SIN], can=[v3(np.vstack([M[::2], M[-1:]])) for f, i, M in CAN if f == 0], por=[v3(M[::2]) for M in POR], art=[v3(M[::2]) for M in ART_], bil=[v3(np.vstack([M[::2], M[-1:]])) for M in BIL_], tri=[[c_.round(2).tolist() for c_, _ in T] for T in TRI], kup=v3(KUP), est=v3(EST), nuc=v3(N_), ref=dict(s=m[:3].round(2).tolist(), h=c.round(2).tolist(), c=q.round(2).tolist()))

# ───────────── páncreas: acinos e islote ─────────────
# Los cuatro acinos, sus conductillos y el conducto tienen la luz en un mismo plano (z = 0): el corte «Por dentro» la abre entera, del centro del acino al conducto
def acino(PZ, LIN, P, h=.24):
    r = np.random.default_rng(8); G = rejilla([-47, -30, -17], [47, 32, 15], h); X, Y, Z = G.X, G.Y, G.Z; print('   rejilla', tuple(G.n))
    AC = [(np.array(c, float), R_) for c, R_ in (((-33, 9, .3), 9.6), ((-18, 17.5, -.3), 9.4), ((-29.5, -11.5, .2), 9.8), ((-9.5, -13.5, 0.), 9.2))]; NU = np.array([-15., 1.5, 0.])
    DU = []
    for c, R_ in AC: d = nrm(NU - c); DU.append(remuestra(curva([(*(c - d * 1.), 1.2), (*(c + d * 4), 1.15), (*(c + d * R_), 1.15), (*((c + d * R_) * .45 + NU * .55), 1.3), (*NU, 1.6)], 8), .6))
    CO = remuestra(curva([(*NU, 1.7), (-8.5, 4., .1, 1.9), (-3., 9., 0, 2.), (0.5, 17., 0., 2.15), (1.2, 25., 0, 2.25), (.6, 33., 0, 2.3)], 8), .7)
    sg = lambda Ls, d=0.: [tuple(np.r_[a[:3], a[3] + d, b[:3], b[3] + d]) for L in Ls for a, b in zip(L[:-1], L[1:])]
    luz = tubos(G, sg(DU + [CO]), .9, margen=3.); par = sU(tubos(G, sg(DU, 1.35), .9, margen=3.), tubos(G, sg([CO], 1.75), .9, margen=3.), 1.2)
    cam = G.lleno(); nuc = G.lleno(); cuerpo = G.lleno(); S = []; due = []; EJ = []; NC = []
    for k, (c, R_) in enumerate(AC):
        d = nrm(NU - c); dirs = []; o = c - d * 1.5   # luz del acino: un hueco irregular en el centro, hacia el que miran los polos apicales
        bola(cam, G, o, 2.5, .8, 1.2); [bola(cam, G, o + v * 1.5, 1.35, .8, 1.2) for v in np.array([nrm(r.normal(size=3)) for _ in range(5)])]
        for q in range(4000):
            v = nrm(r.normal(size=3))
            if v @ d < .84 and all(v @ w < .78 for w in dirs): dirs.append(v)
        rho = np.sqrt((X - c[0]) ** 2 + (Y - c[1]) ** 2 + (Z - c[2]) ** 2); ab = ru(X * .32 + k, Y * .32, Z * .32, 2) * .9; cuerpo = np.minimum(cuerpo, (rho - R_ + ab).astype(F32))
        for v in dirs: S.append(c + v * R_ * .74); due.append(k); M = base(v); pn = c + v * R_ * .69; NC.append(pn); huevo(nuc, G, pn, (1.75, 1.6, 1.5), M, .7, .1, len(S)); EJ.append((c, v, pn))
    S = np.array(S); e, ic = vor(G, S, 13.)
    # centroacinares: seis células sueltas que forran el comienzo del conductillo dentro del acino; entre ellas y por la punta se abre la luz
    cen = G.lleno(); cn = G.lleno(); CS_ = []
    for D, (c, R_) in zip(DU, AC):
        d = nrm(NU - c); B_ = base(d); ax, e1, e2 = (d, *[B_[:, q] for q in range(3) if abs(B_[:, q] @ d) < .5]); w = G.ventana(c - 9, c + 9); q = [G.X[w] - c[0], G.Y[w] - c[1], G.Z[w] - c[2]]; u = sum(q[a] * ax[a] for a in range(3)); a1 = sum(q[a] * e1[a] for a in range(3)); a2 = sum(q[a] * e2[a] for a in range(3)); ro = np.sqrt(a1 ** 2 + a2 ** 2); an = np.arctan2(a2, a1); zf = math.atan2(ax @ [0, 0, 1.], 0)
        ez = math.atan2(e2[2], e1[2])   # ángulo que mira a la cámara: las células quedan a los lados, partidas por el corte
        for fila, (u0, u1, n, ab_) in enumerate(((1.5, 4.1, 3, .30), (4.45, 7.2, 3, .16))):
            for j in range(n):
                a0 = ez + math.pi / 2 + (j + .5 * fila) * 2 * math.pi / n; da = np.abs((an - a0 + math.pi) % (2 * math.pi) - math.pi); lat = (da - (math.pi / n - ab_)) * np.maximum(ro, .6); f = np.maximum.reduce([np.abs(ro - 1.95) - (.72 + .12 * np.cos(da * n / 2)), lat, u0 - u, u - u1]); f = f + .06 * np.sin(q[0] * 2.1) * np.sin(q[1] * 1.9 + j); cen[w] = np.minimum(cen[w], f.astype(F32)); o = c + ax * (u0 + u1) / 2 + (e1 * math.cos(a0) + e2 * math.sin(a0)) * 2.; CS_.append(o); v = nrm(o - c - ax * ((o - c) @ ax)); huevo(cn, G, o, (.85, .5, .72), np.stack([ax, v, np.cross(ax, v)], 1), .8, .03, j)
    for a in range(3): b = np.moveaxis(cen, a, 0); c_ = b.copy(); c_[1:-1] = (b[:-2] + 2 * b[1:-1] + b[2:]) / 4; cen = np.ascontiguousarray(np.moveaxis(c_, 0, a))
    dentro_ = np.stack([np.sqrt((X - c[0]) ** 2 + (Y - c[1]) ** 2 + (Z - c[2]) ** 2) for c, _ in AC]).min(0); ini_ = np.minimum.reduce([(X - c[0]) * d[0] + (Y - c[1]) * d[1] + (Z - c[2]) * d[2] + np.where(np.sqrt((X - c[0]) ** 2 + (Y - c[1]) ** 2 + (Z - c[2]) ** 2) > 13, 99, 0) for c, d in ((c, nrm(NU - c)) for c, _ in AC)]).astype(F32)   # cuánto se ha salido del centro del acino, a lo largo del conductillo
    zim = G.lleno(); CEN = []
    for k, (c, v, pn) in enumerate(EJ):   # gránulos de cimógeno: juntos en el polo apical, dentro de su célula
        M = base(v); mios = []
        for q in range(420):
            u = c + v * r.uniform(3.0, 5.6) + M @ np.array([*r.normal(size=2) * 1.0, 0]) if abs(M[:, 2] @ v) > .9 else c + v * r.uniform(3.0, 5.6) + np.cross(v, r.normal(size=3)) * 1.
            if len(mios) >= 26 or np.linalg.norm(u - pn) < 2.25 or any(np.linalg.norm(u - g) < .96 for g in mios): continue
            i = tuple(np.round((u - G.lo) / G.h).astype(int))
            if ic[i] != k or e[i] > -.75 or min(cam[i], cen[i], par[i] if ini_[i] > 1.4 else 9.) < .75: continue
            mios.append(u); CEN.append(u); bola(zim, G, u, .4 + .06 * (q % 3), 0, .6)
    print('   células acinares', len(S), 'gránulos', len(CEN)); ducto = np.where(ini_ > 1.4, np.minimum(par, luz), 9.).astype(F32); vac = np.minimum.reduce([cam, cen - .05, ducto]); cen = mx(cen, .1 - cn)
    cel = sX(np.maximum(e + .13 + .10 * ru(X * .55, Y * .55, Z * .55, 2), cuerpo), .14 - vac, .4); cel = mx(cel, .17 - np.minimum(nuc, zim)); cel = np.maximum(cel, np.where(ic < 0, .5, -9)).astype(F32)
    celulas(P, PZ, 'a_cel', cel, G, 150000, ic, S, range(len(S)), 13.); P('a_nuc', nuc.astype(F32), G, 24000, 1); P('a_zim', zim.astype(F32), G, 70000, 0); P('a_cen', cen.astype(F32), G, 30000, 1); P('a_cno', cn.astype(F32), G, 9000, 1)
    # conductillos y conducto: una sola pared con la luz seguida; por fuera se marcan las células cúbicas
    LD = np.vstack([D for D in DU] + [CO]); con = mx(par, -luz); con = np.maximum(con, 7.35 - ini_); con = np.maximum(con, Y - 31.2); con = con + np.where((luz > .6) & (con > -1.6), np.maximum(.16 - np.abs(np.sin((X + Y * .7 + Z * .4) * 1.15)) * .55, 0), 0); con = mx(con, .1 - np.minimum(cen, cel + 9.)); P('a_con', con.astype(F32), G, 44000, 1)
    # ── islote ──
    I = np.array([26., 0., 0]); q3 = [(X - I[0]) / 18.3, (Y - I[1]) / 16.4, (Z - I[2]) / 12.6]; isl = ((np.sqrt(q3[0] ** 2 + q3[1] ** 2 + q3[2] ** 2) - 1) * 14 + ru(X * .2, Y * .2, Z * .2, 2) * 1.3).astype(F32); val = lambda F, p: muestra(F, G, np.asarray(p)[None])[0]
    CAP = [remuestra(curva([(p[0] + 1., p[1] - 1., p[2], 1.45) for p in L], 8), .7) for L in ([(3.5, -13, 0), (11, -7, .5), (18, -4, 1), (25, 0, .5), (32, 4, .5), (39, 9, 0), (45.5, 14, 0)], [(11, -7, .5), (14, 1, -1), (19, 7, 0), (26, 8.5, 1), (32, 4, .5)], [(18, -4, 1), (23, -9, 0), (30, -9, .5), (36, -4, 0), (39, 9, 0)], [(14, 1, -1), (21, 2, -5.5), (29, -2, -5), (36, -4, 0)])]
    cap_ = tubos(G, sg(CAP), .5, margen=2.4); W = []
    for q in range(90000):
        p = I + r.uniform(-1, 1, 3) * [18, 16, 12.5]
        if val(isl, p) < -1.7 and val(cap_, p) > 1.75 and all(np.linalg.norm(p - w) > 3.75 for w in W): W.append(p)
    W = np.array(W)
    for _ in range(12):   # se reparten para que no queden huecos ni células aplastadas
        m = np.zeros_like(W)
        for i in range(len(W)): v = W[i] - W; d = np.linalg.norm(v, axis=1); k = (d < 5.2) & (d > 0); m[i] = (v[k] / d[k, None] * (5.2 - d[k, None])).sum(0) * .12
        W2 = W + m; ok = (muestra(isl, G, W2) < -1.7) & (muestra(cap_, G, W2) > 1.7); W[ok] = W2[ok]
    n = len(W); e, ic = vor(G, W, 9.); nb, na, nd = round(n * .55), round(n * .36), 0; nd = n - nb - na; tipo = r.permutation(np.r_[np.zeros(nb, int), np.ones(na, int), np.full(nd, 2)]); print('   islote', n, 'células: beta', nb, 'alfa', na, 'delta', nd)
    inu = G.lleno()
    for k, p in enumerate(W): B_ = base(nrm(r.normal(size=3))); huevo(inu, G, p, (1.05, .92, .98), B_, .9, .07, k)
    cu = sX(np.maximum(e + .10 + .08 * ru(X * .6, Y * .6, Z * .6, 2), isl), .1 - (cap_ - .58), .3); cu = mx(cu, .15 - inu); cu = np.maximum(cu, np.where(ic < 0, .5, -9)).astype(F32)
    for k, n_ in enumerate(('i_bet', 'i_alf', 'i_del')): celulas(P, PZ, n_, cu, G, (90000, 60000, 18000)[k], ic, W, np.where(tipo == k)[0], 9.5, .3, 1)
    P('i_nuc', inu.astype(F32), G, 26000, 1); lim = G.lleno(-99.)
    for L, i in ((CAP[0], 0), (CAP[0], -1)):   # extremos cortados a escuadra, con la luz a la vista
        a = L[2] if i == 0 else L[-3]; t = nrm(L[0, :3] - L[4, :3]) if i == 0 else nrm(L[-1, :3] - L[-5, :3]); f = (X - a[0]) * t[0] + (Y - a[1]) * t[1] + (Z - a[2]) * t[2]; lim = np.maximum(lim, np.where((X - a[0]) ** 2 + (Y - a[1]) ** 2 + (Z - a[2]) ** 2 < 36, f, -99))
    P('i_cap', np.maximum(mx(cap_ - .58, -cap_), lim).astype(F32), G, 44000, 1)
    v3 = lambda A: np.asarray(A)[:, :3].round(2).tolist(); gm = lambda t: [p.round(2).tolist() for k, p in enumerate(W) if tipo[k] == t]
    LIN.update(duc=[v3(np.vstack([D, CO])[::2]) for D in DU], cen=v3(CS_), acs=[(c - nrm(NU - c) * 1.5).round(2).tolist() for c, _ in AC], gra=v3([g for g in CEN if abs(g[2]) < 3][::3]), cap=[v3(L[::2]) for L in CAP], bet=gm(0), alf=gm(1), dell=gm(2))
