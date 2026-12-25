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
def gruesa(P, n, F, G, tris, h=.34):
    """células: se mallan en una rejilla más gruesa; con la fina, al reducir los límites planos salen abanicos de triángulos"""
    H = rejilla(G.lo + .7, G.lo + (G.n - 4) * G.h, h); P(n, pasa(F.astype(F32), G, H), H, tris, 2)
giro = lambda a: np.array([math.cos(a), math.sin(a)])

# ───────────── el lobulillo ─────────────
# hexágono en el plano x-y, con la vena central en el eje z; la cara de delante (z = ZT) es un corte que abre los sinusoides de la primera fila
def lobulillo(PZ, LIN, P, h=.21):
    r = np.random.default_rng(3); ZT, ZB, A0, A1 = 4.3, -7.4, 37.5, 43.6; G = rejilla([-55, -55, ZB - 1.2], [55, 55, ZT + 1.6], h); X, Y, Z = G.X, G.Y, G.Z; hexa = lambda x, y: np.maximum.reduce([np.abs(x * math.cos(a) + y * math.sin(a)) for a in (math.pi / 6, math.pi / 2, 5 * math.pi / 6)])
    print('   rejilla', tuple(G.n)); tapa = np.maximum(Z - ZT, ZB - Z).astype(F32); HX = hexa(X, Y); ESQ = [np.array([*(47.6 * giro(k * math.pi / 3)), 0.]) for k in range(6)]
    # sinusoides: 6 cerca de la vena central que se abren en 12; dos filas (z = 4, abierta por el corte, y z = -3.6)
    SIN, CAN = [], []; rr = 1.62
    def radio(a): u = giro(a); return 40.4 / max(abs(u @ giro(q)) for q in (math.pi / 6, math.pi / 2, 5 * math.pi / 6))
    for fila, z in enumerate((4., -3.6)):
        for k in range(6):
            a = (k + .5 * fila) * math.pi / 3 + math.pi / 12; t = [np.array([*(giro(a + .05 * math.sin(q)) * q), z + .15 * math.sin(q * .5) * fila]) for q in np.linspace(4.5, 17, 7)]
            for s in (-1, 1):
                b = a + s * math.pi / 12; e = radio(b); L = [np.r_[p, rr] for p in t[:-1]]
                for q in np.linspace(20, e, 10): f = min(1, (q - 17) / 9); an = a + (b - a) * (f * f * (3 - 2 * f)) + .035 * math.sin(q * .55 + k * 2 + s); L.append(np.array([*(giro(an) * q), z + (0 if fila == 0 else .5 * math.sin(q * .3 + k)), rr]))
                SIN.append(remuestra(curva([tuple(q) for q in L], 8), .8))
    # venas de reparto por los lados del hexágono, con la sangre de la porta y de la arteria, y conductillo biliar por fuera
    POR, ART_, BIL_ = [], [], []
    for k in range(6):
        a, b = ESQ[k], ESQ[(k + 1) % 6]; ce = nrm(a + b); al = lambda f, d, z, ra: tuple(a * (1 - f) + b * f - ce * d + np.array([0, 0, z])) + (ra,)
        for i, j in ((0, 1), (1, 0)):
            f = lambda q: q if i == 0 else 1 - q
            POR.append(remuestra(curva([al(f(.03), .2, -1, 2.2), al(f(.16), .9, -.6, 1.9), al(f(.32), 1.1, -.4, 1.6), al(f(.49), 1.1, -.4, 1.3)], 8), .8))
            ART_.append(remuestra(curva([al(f(.05), -3., -4, 1.1), al(f(.16), -1.6, -4.6, .9), al(f(.32), -1.4, -4.7, .8), al(f(.47), -1.4, -4.7, .7)], 8), .8))
            BIL_.append(remuestra(curva([al(f(.05), -3.4, 2.4, 1.2), al(f(.16), -1.5, 2.9, 1.), al(f(.32), -1.2, 3., .9), al(f(.485), -1.2, 3., .8)], 8), .8))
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
    for f, z in enumerate((4., -3.6)):
        for i in range(12):
            A, B = n12[f][i], n12[f][(i + 1) % 12]; M = []; ra = np.linspace(11, 41.3, 24)
            for q in ra:
                p = A[np.abs(np.linalg.norm(A[:, :2], axis=1) - q).argmin(), :2]; s = B[np.abs(np.linalg.norm(B[:, :2], axis=1) - q).argmin(), :2]; m = p + s
                if np.linalg.norm(p - s) < 8.5: continue
                m = nrm(m) * q; t = nrm([-m[1], m[0]]); m = m + t * .55 * math.sin(q * 1.15 + i); M.append((*m, z - .1 + .25 * math.sin(q * .9), .42 + .25 * (q / 41) ** 2))
            if len(M) > 5: CAN.append((f, i, remuestra(curva(M, 6), .6)))
    RAM = []
    for f, i, L in CAN:
        for q in range(5, len(L) - 6, 11):
            t = nrm(L[q + 1, :3] - L[q - 1, :3]); s = 1 if (q // 11) % 2 else -1; n = np.array([-t[1], t[0], 0]) * s; RAM.append(np.array([(*L[q, :3], .42), (*(L[q, :3] + n * 1.2 + t * .3), .4), (*(L[q, :3] + n * 2.1), .32)]))
        e = L[-1, :3]; q = min((p for M in BIL_ for p in M[:, :3]), key=lambda p: np.linalg.norm(p - e)); RAM.append(remuestra(curva([tuple(e) + (.65,), tuple((e + q) / 2 + np.array([0, 0, .4])) + (.65,), tuple(q) + (.6,)], 6), .5))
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
            for an in (r.uniform(3.3, 4.2), r.uniform(4.3, 5.2), r.uniform(5.3, 6.1)) if i < 12 else (r.uniform(0, 6.28),):
                sgn = 1 if b[2] > 0 else -1
                for g in range(7):
                    q = an + (0 if g == 0 else .46 * math.cos(g * 1.047)); u = 0 if g == 0 else .92 * math.sin(g * 1.047); d = n * math.cos(q) + b * sgn * math.sin(q); bola(por, G, L[j, :3] + t * u + d * (rr + .28), .31, 0, .5); npo += 1
    print('   poros', npo); tejido = np.maximum(HX - A0, tapa)
    end = np.maximum(mx(mx(ej - .52, -ej), -por), np.maximum(HX - A0 - .4, tapa)); end = mx(end, .1 - (vc - .9)); end = mx(end, .12 - ku)
    cv = np.maximum(mx(vc - .9, -vc), tapa); cv = mx(cv, .05 - ej)
    fuera = np.minimum.reduce([ej - 1.05, vc - 1.05, can - .12, es - .16])   # lo que el hepatocito deja libre
    # hepatocitos: dos hileras entre sinusoides, cada célula toca un sinusoide y un canalículo
    S = []; de = lambda p: muestra(ej, G, np.asarray(p)[None])[0]
    for z in (.9, -5.6):
        for _ in range(9000):
            a, q = r.uniform(0, 6.283), 7 + 34 * math.sqrt(r.uniform()); p = np.array([*(giro(a) * q), z + r.uniform(-.7, .7)])
            if hexa(p[0], p[1]) < A0 - 1.5 and muestra(can, G, p[None])[0] > 1.9 and de(p) > 1.6 and all(np.linalg.norm(p - s) > 5.7 for s in S): S.append(p)
    S = np.array(S); print('   hepatocitos', len(S)); e, ic = vor(G, S, 11.5); cel = sX(sX(np.maximum(e + .24 + .16 * ru(X * .55, Y * .55, Z * .55, 2), tejido), -fuera, .35), tejido, .25).astype(F32); rad = np.array([hexa(p[0], p[1]) for p in S]); zo = np.digitize(rad, [17.5, 27.5])[np.maximum(ic, 0)]; aj = np.where(ic < 0, 9., 0).astype(F32)
    nuc = G.lleno(); nul = G.lleno(); N_ = []
    for k, p in enumerate(S):
        if p[2] < -2: continue
        Q_ = np.vstack([[0, 0], r.uniform(-2.6, 2.6, (60, 2))]); Q_ = np.c_[p[0] + Q_[:, 0], p[1] + Q_[:, 1], np.full(61, 3.1)]; v_ = np.minimum(np.minimum(muestra(fuera, G, Q_), -muestra(e, G, Q_)), A0 - .1 - np.array([hexa(q[0], q[1]) for q in Q_])); v_[ic[tuple(np.round((Q_ - G.lo) / G.h).astype(int).T)] != k] = -9; c = Q_[v_.argmax()]; f = min(1., v_.max() / 1.95)   # el sitio más holgado de la célula
        if f < .52: continue
        B_ = base(nrm(r.normal(size=3))); huevo(nuc, G, c, (1.75 * f, 1.6 * f, 1.68 * f), B_, .7, .1, k); bola(nul, G, c + np.array([.45, .3, 1.05]) * f, .42 * f); N_.append(c)
    # pegadas dos piezas vecinas no se tocan: el núcleo lleva su hueco en la célula
    nucz = mx(nuc, Z - (ZT - .02)); hueco = mx(cel, .1 - nuc)
    for k, n in ((2, 'l_h1'), (1, 'l_h2'), (0, 'l_h3')): gruesa(P, n, np.maximum(hueco, np.where(zo == k, -9., .5)) + aj, G, (90000, 56000, 30000)[2 - k])
    P('l_nuc', mx(nucz, .06 - nul).astype(F32), G, 22000, 1); P('l_end', end.astype(F32), G, 110000, 0); P('l_vc', cv.astype(F32), G, 16000, 1)
    P('l_kup', mx(mx(ku, .06 - kn), ej + .06).astype(F32), G, 14000, 1); P('l_kun', mx(kn, ej + .06).astype(F32), G, 2400, 1); esz = np.maximum(es, .62 - ej); P('l_est', mx(esz, .05 - gv).astype(F32), G, 22000, 1); P('l_vit', np.maximum(gv, .62 - ej).astype(F32), G, 5000, 1)
    P('l_can', np.maximum(mx(can, tapa), .1 - vc).astype(F32), G, 34000, 1)
    # espacio porta: tejido conjuntivo con la tríada y los vasos de reparto
    pv = np.minimum(tubos(G, sg(POR), .4, margen=1.8), tubos(G, [ver(*T[0]) for T in TRI], .3, margen=1.8)); pv = sU(pv, bo, .4); pa = np.minimum(tubos(G, sg(ART_), .3, margen=1.6), tubos(G, [ver(*T[1]) for T in TRI], .3, margen=1.6)); pb = np.minimum(tubos(G, sg(BIL_), .3, margen=1.6), tubos(G, [ver(*T[2]) for T in TRI], .3, margen=1.6))
    ens = np.minimum.reduce([np.sqrt((X - q[0]) ** 2 + (Y - q[1]) ** 2) for q in ESQ]) - 8.6; con = sU((HX - A1).astype(F32), ens.astype(F32), 2.); con = mx(mx(con, A0 + .25 - HX), tapa)
    grv = (.55, .62, .6); dentro = [pv - grv[0], pa - grv[1], pb - grv[2]]; con = mx(con, .12 - np.minimum.reduce(dentro)); con = mx(con, .12 - np.minimum(can, ej - .55)); fib = .16 * np.sin(X * 1.7 + 2 * np.sin(Y * .6)) * np.sin(Y * 1.5 + Z * .9)
    P('l_con', (con + np.where(con > -1.5, fib * .5, 0)).astype(F32), G, 40000, 1)
    lim = np.maximum(tapa, A0 - 1.8 - HX); wall = lambda T, l_: mx(mx(T, -l_), lim)
    vp = mx(wall(dentro[0], pv), .1 - can); vp = mx(vp, -(ej - .55)); va = mx(wall(dentro[1], pa), .1 - dentro[0]); vb = mx(mx(wall(dentro[2], pb), .1 - dentro[0]), .1 - dentro[1]); vb = mx(vb, -(can - .02))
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
    LIN.update(sin=[v3(np.vstack([L[::2], L[-1:]]))[::-1] for L in SIN], can=[v3(np.vstack([M[::2], M[-1:]])) for f, i, M in CAN if f == 0], por=[v3(M[::2]) for M in POR], art=[v3(M[::2]) for M in ART_], bil=[v3(M[::2])[::-1] for M in BIL_], tri=[[c_.round(2).tolist() for c_, _ in T] for T in TRI], kup=v3(KUP), est=v3(EST), nuc=v3(N_), ref=dict(s=m[:3].round(2).tolist(), h=c.round(2).tolist(), c=q.round(2).tolist()))

# ───────────── páncreas: acinos e islote ─────────────
def acino(PZ, LIN, P, h=.24):
    r = np.random.default_rng(8); G = rejilla([-47, -30, -17], [47, 32, 15], h); X, Y, Z = G.X, G.Y, G.Z; print('   rejilla', tuple(G.n))
    # acinos (izquierda) colgados de conductillos que se unen en un conducto; islote (derecha)
    AC = [(np.array(c, float), R_) for c, R_ in (((-33, 9, 1), 9.6), ((-17.5, 17.5, -1), 9.4), ((-29.5, -11.5, 0), 9.8), ((-9.5, -13.5, 1), 9.2))]; NU = np.array([-15., 1.5, -1.5]); SAL_ = np.array([-1.5, 3.5, -9.])
    DU = []
    for c, R_ in AC: d = nrm(NU - c); DU.append(remuestra(curva([(*(c - d * 1.5), 1.25), (*(c + d * 4), 1.05), (*(c + d * R_), 1.05), (*((c + d * R_) * .45 + NU * .55), 1.15), (*NU, 1.5)], 8), .6))
    CO = remuestra(curva([(*NU, 1.6), (-9, 3.5, -5), (*SAL_, 2.), (8, 8, -12.5, 2.2)] if 0 else [(*NU, 1.6), (-9, 4.5, -4.5, 1.8), (*SAL_, 2.), (4., 20., -9.5, 2.2), (3., 33., -9., 2.3)], 8), .7)
    sg = lambda Ls, d=0.: [tuple(np.r_[a[:3], a[3] + d, b[:3], b[3] + d]) for L in Ls for a, b in zip(L[:-1], L[1:])]
    luz = tubos(G, sg(DU + [CO]), .5, margen=2.6); par = np.minimum(tubos(G, sg(DU, 1.25), .5, margen=2.4), tubos(G, sg([CO], 1.7), .5, margen=2.4))
    zim = G.lleno(); nuc = G.lleno(); cuerpo = G.lleno(); S = []; due = []; CEN = []
    for k, (c, R_) in enumerate(AC):
        d = nrm(NU - c); n = 0; dirs = []
        for q in range(4000):
            v = nrm(r.normal(size=3))
            if v @ d < .86 and all(v @ w < .80 for w in dirs): dirs.append(v)
        rho = np.sqrt((X - c[0]) ** 2 + (Y - c[1]) ** 2 + (Z - c[2]) ** 2); ab = ru(X * .32 + k, Y * .32, Z * .32, 2) * .9; cuerpo = np.minimum(cuerpo, (rho - R_ + ab).astype(F32))
        for v in dirs:
            S.append(c + v * R_ * .74); due.append(k); M = base(v); pn = c + v * R_ * .67; huevo(nuc, G, pn, (1.75, 1.6, 1.5), M, .7, .1, len(S))
            for q in range(260):   # gránulos de cimógeno: hacia la luz (polo apical)
                u = c + v * r.uniform(2.9, 4.7) + M @ np.array([*r.normal(size=2) * 1.15, 0]) if q else c + v * 4.2; S_ = u
                if (u - c) @ v > 2.6 and all(np.linalg.norm(u - g) > .98 for g in CEN[-60:]) and nrm(u - c) @ v > .915 and np.linalg.norm(u - pn) > 2.3: CEN.append(u); bola(zim, G, u, .4 + .06 * (q % 3), 0, .6)
        S.append(c - d * .3 + d * 0); due.append(-1)
    print('   células acinares', sum(q >= 0 for q in due), 'gránulos', len(CEN)); e, ic = vor(G, np.array(S), 13.); du = np.array(due)[np.maximum(ic, 0)]
    # centroacinares: el comienzo del conductillo, dentro del acino
    pc = np.stack([np.sqrt((X - c[0]) ** 2 + (Y - c[1]) ** 2 + (Z - c[2]) ** 2) for c, _ in AC]).min(0); cen = tubos(G, sg([D[:12] for D in DU], 1.15), .4, margen=2.2); CS_ = []; cn = G.lleno()
    for D in DU:
        for q in range(0, 11, 4):
            t = nrm(D[q + 1, :3] - D[q, :3]); B_ = base(t); a = q * 1.1; v = B_ @ np.array([math.cos(a), math.sin(a), 0]) if abs((B_[:, 2]) @ t) > .9 else nrm(np.cross(t, r.normal(size=3))); o = D[q, :3] + v * 1.75; CS_.append(o); huevo(cen, G, o, (1.35, .95, 1.1), np.stack([t, v, np.cross(t, v)], 1), .8, .08, q); huevo(cn, G, o + v * .1, (.8, .5, .62), np.stack([t, v, np.cross(t, v)], 1), .8, .03, q)
    ctodo = cen.copy(); nuc = mx(nuc, .1 - ctodo); zim = mx(zim, .1 - nuc); cen = mx(mx(cen, -luz), .1 - cn)
    cel = sX(np.maximum(e + .24 + .14 * ru(X * .55, Y * .55, Z * .55, 2), cuerpo), .16 - np.minimum(par, ctodo), .3); cel = mx(cel, .1 - np.minimum(nuc, zim)); cel = np.maximum(cel, np.where((du < 0) | (ic < 0), .5, -9)).astype(F32)
    gruesa(P, 'a_cel', cel, G, 130000); P('a_nuc', nuc.astype(F32), G, 24000, 1); P('a_zim', mx(zim, .1 - np.minimum(par, ctodo)).astype(F32), G, 70000, 0); P('a_cen', cen.astype(F32), G, 20000, 1); P('a_cno', cn.astype(F32), G, 6000, 1)
    # conductillos y conducto: epitelio de células cúbicas con su surco
    con = mx(mx(par, -luz), .1 - ctodo); u = np.sin(X * 1.5) * np.sin(Y * 1.5) * np.sin(Z * 1.5); con = np.maximum(con, -(Y * -1 + 31.2)); con = con + np.where((luz > .5) & (con > -1.6), np.maximum(.16 - np.abs(np.sin((X + Y * .7 + Z * .4) * 1.15)) * .55, 0), 0); P('a_con', con.astype(F32), G, 40000, 1)
    # ── islote ──
    I = np.array([25., 1., 0]); q3 = [(X - I[0]) / 18.3, (Y - I[1]) / 16.4, (Z - I[2]) / 12.6]; isl = ((np.sqrt(q3[0] ** 2 + q3[1] ** 2 + q3[2] ** 2) - 1) * 14 + ru(X * .2, Y * .2, Z * .2, 2) * 1.3).astype(F32); val = lambda F, p: muestra(F, G, np.asarray(p)[None])[0]
    CAP = [remuestra(curva([(*np.array(p[:3], float), 1.25) for p in L], 8), .7) for L in ([(3.5, -13, 3), (11, -7, 4), (18, -4, 2), (25, 0, 4.5), (32, 4, 1.5), (39, 9, 3), (45.5, 14, 3)], [(11, -7, 4), (14, 1, -2), (19, 7, 1), (26, 8.5, 3), (32, 4, 1.5)], [(18, -4, 2), (23, -9, -1), (30, -9, 3), (36, -4, 1), (39, 9, 3)], [(14, 1, -2), (21, 2, -6.5), (29, -2, -6), (36, -4, 1)])]
    cap_ = tubos(G, sg(CAP), .4, margen=2.); W = []
    for q in range(60000):
        p = I + r.uniform(-1, 1, 3) * [18, 16, 12.5]
        if val(isl, p) < -2.1 and val(cap_, p) > 1.75 and all(np.linalg.norm(p - w) > 4.35 for w in W): W.append(p)
    W = np.array(W); n = len(W); e, ic = vor(G, W, 9.); nb, na, nd = round(n * .55), round(n * .36), 0; nd = n - nb - na; tipo = r.permutation(np.r_[np.zeros(nb, int), np.ones(na, int), np.full(nd, 2)]); print('   islote', n, 'células: beta', nb, 'alfa', na, 'delta', nd)
    inu = G.lleno()
    for k, p in enumerate(W):
        B_ = base(nrm(r.normal(size=3))); huevo(inu, G, p, (1.05, .92, .98), B_, .9, .07, k)
    cu = sX(np.maximum(e + .22 + .12 * ru(X * .6, Y * .6, Z * .6, 2), isl), .22 - (cap_ - .42), .3); cu = mx(cu, .1 - inu); ti = np.where(ic >= 0, tipo[np.maximum(ic, 0)], -1)
    for k, n_ in enumerate(('i_bet', 'i_alf', 'i_del')): gruesa(P, n_, np.maximum(cu, np.where(ti == k, -9., .5)), G, (60000, 40000, 12000)[k])
    P('i_nuc', inu.astype(F32), G, 26000, 1)
    lim = np.maximum(3.7 - X, X - 45.2); P('i_cap', np.maximum(mx(cap_ - .42, -cap_), lim).astype(F32), G, 34000, 1)
    # nada del islote toca los acinos
    v3 = lambda A: np.asarray(A)[:, :3].round(2).tolist(); gm = lambda t: [p.round(2).tolist() for k, p in enumerate(W) if tipo[k] == t]
    LIN.update(duc=[v3(np.vstack([D, CO])[::2]) for D in DU], cen=v3(CS_), acs=[c.tolist() for c, _ in AC], cap=[v3(L[::2]) for L in CAP], bet=gm(0), alf=gm(1), dell=gm(2))
