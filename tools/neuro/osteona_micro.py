#!/usr/bin/env python3
"""B10.1 · Osteona: pasos 3, 4 y 5 (osteonas en el hueso compacto, una osteona con sus laminillas, el osteocito en su laguna). Esquema NO a escala. Sin primitivas:
laminillas irregulares escalonadas, lagunas y osteocitos ovoides con prolongaciones que corren por los canalículos."""
import math
import numpy as np
from osteona_base import *
from osteona_hueso import mott

# ───────────────────────── paso 3: bloque de hueso compacto con osteonas ─────────────────────────
OS = [(-24., 8., 8.6), (-6., 9., 8.0), (14., 0., 8.8), (-18., -16., 7.6), (6., -17., 8.0), (26., 15., 7.8)]   # (x, z, radio): centros de las osteonas
GH = [(-1., -4., 7.2, .2, 4.2), (31., -9., 7.0, 1.0, 5.2)]                                                   # osteonas viejas, incompletas (laminillas intersticiales)
NL, H0, TZ, XT = 6, 22.0, 8.5, 10.0                                                                          # laminillas por osteona, cota de la superficie, plano de la zanja y su borde
VOLK = [((-18., -16.), (6., -17.)), ((6., -17.), (9., -38.))]                                                 # conductos de Volkmann abiertos en la superficie de corte
COL = dict(c0=LIN('#ecdfc0'), c1=LIN('#cdb98f'), mat=LIN('#b3a283'), ghost0=LIN('#a79a80'), ghost1=LIN('#948871'), canal=LIN('#6a2a2a'), circ0=LIN('#efe4c8'), circ1=LIN('#d3c19a'), volk=LIN('#8d3434'))

def terreno(X, Z):
    """Altura y capa de cada punto: matriz plana con las osteonas como cilindros de laminillas concéntricas (líneas de cemento finas entre laminillas, conducto de Havers hueco con borde irregular y lagunas de
    osteocitos entre laminillas), laminillas circunferenciales en el borde posterior, laminillas intersticiales (restos de osteonas viejas) y surcos de Volkmann. Devuelve H, color (n,3)."""
    H = np.full(X.shape, H0); C = np.tile(COL['mat'], X.shape + (1,)); w = .02
    C = C * (1 + .05 * np.sin(X * .9 + np.sin(Z * .7) * 2) * np.sin(Z * 1.3 + X * .3))[..., None]                                          # moteado de la matriz
    for q, (cx, cz, R) in enumerate(OS):
        dx, dz = X - cx, Z - cz; r = np.hypot(dx, dz); th = np.arctan2(dx, dz)
        Rt = R * (1 + .07 * np.sin(2 * th + cx) + .05 * np.sin(3 * th + 2 * cz + 1)); u = r / Rt
        b = .2 + .8 * np.arange(1, NL + 1) / NL                                                                                     # límites de las laminillas (el último es el borde de la osteona)
        h = H0 - .55 * np.exp(-((u - 1) / .022) ** 2) - sum(.3 * np.exp(-((u - bi) / .016) ** 2) for bi in b[:-1])
        uc = .17 + .018 * np.sin(5 * th + q) + .012 * np.sin(9 * th + 2 * q)
        lip = np.exp(-((u - uc - .01) / .03) ** 2); h = h - .25 * lip
        h = h * sm(uc - .015, uc + .015, u) + (-12.0) * (1 - sm(uc - .015, uc + .015, u))
        kk = np.clip(np.floor((u - .2) / .8 * NL), 0, NL - 1)
        col = np.where((kk % 2 == 0)[..., None], COL['c0'], COL['c1']) * (1 + .06 * np.sin(th * 11 + kk * 2.1 + q))[..., None]
        col = np.where((u < uc + .02)[..., None], COL['canal'], col)
        rg = np.random.default_rng(100 + q)                                                                                          # lagunas: entre laminillas, alargadas en el sentido de la laminilla
        for i in range(1, NL):
            for a0 in rg.uniform(0, TAU, 3 + (i % 2)):
                dth = ((th - a0 + math.pi) % TAU) - math.pi; sa = r * dth; sr = r - b[i - 1] * Rt
                sp = np.exp(-(sa / .62) ** 2 - (sr / .26) ** 2); col = col * (1 - .8 * sp[..., None]) + np.array(LIN('#2b1d14')) * (.8 * sp[..., None]); h = h - .32 * sp
        ins = u < 1 + w; H = np.where(ins, np.minimum(H, h), H); C = np.where(ins[..., None], col, C)
    for (cx, cz, R, ph, a1) in GH:                                                    # restos de osteonas viejas: solo un arco, grises
        dx, dz = X - cx, Z - cz; r = np.hypot(dx, dz); th = (np.arctan2(dx, dz) - ph) % TAU; u = r / R
        near = np.zeros(X.shape, bool)
        for (ox, oz, oR) in OS: near |= np.hypot(X - ox, Z - oz) < oR * 1.08
        ins = (u < 1) & (th < a1) & (u > .25) & ~near
        h = H0 - .45 * np.exp(-((u - .6) / .02) ** 2) - .45 * np.exp(-((u - .9) / .02) ** 2) - .3 * np.exp(-((u - .3) / .02) ** 2)
        H = np.where(ins, np.minimum(H, h), H); C = np.where(ins[..., None], np.where((u < .6)[..., None], COL['ghost0'], COL['ghost1']) * (1 + .05 * np.sin(th * 9))[..., None], C)
    # laminillas circunferenciales: bandas paralelas a la superficie del hueso (borde posterior), separadas por líneas de cemento
    zb = -26.0; k = np.clip(np.floor((zb - Z) / 2.5), 0, 4); band = Z < zb; fz = ((zb - Z) / 2.5) % 1
    H = np.where(band, H - .3 * np.exp(-(fz / .06) ** 2) - .3 * np.exp(-((1 - fz) / .06) ** 2), H); C = np.where(band[..., None], np.where((k % 2 == 0)[..., None], COL['circ0'], COL['circ1']), C)
    # conductos de Volkmann abiertos en la superficie de corte (surcos que unen conductos de Havers y llegan a la superficie del hueso)
    for (a, b_) in VOLK:
        a = np.array(a); d = np.array(b_) - a; L2 = (d ** 2).sum(); t = np.clip(((X - a[0]) * d[0] + (Z - a[1]) * d[1]) / L2, 0, 1)
        dist = np.hypot(X - (a[0] + t * d[0]), Z - (a[1] + t * d[1])); g = np.exp(-(dist / 1.0) ** 2)
        H = H - 2.6 * g; C = C * (1 - .85 * g[..., None]) + COL['volk'] * (.85 * g[..., None])
    # zanja delantera: un corte vertical que atraviesa por el centro dos osteonas y deja ver las laminillas de perfil
    tr = (1 - sm(XT - .6, XT + .6, X)) * sm(TZ - .3, TZ + .3, Z)
    H = H * (1 - tr) + (-10.0) * tr
    return H, C

def vaso(m, P0, P1, R, seed, n=30, amp=.3, ramas=0, ring=12):
    """Vaso irregular: recorrido ondulado, calibre que cambia a lo largo (estrechamientos y dilataciones), pared rugosa y, si ramas > 0, capilares laterales cortos."""
    rg = np.random.default_rng(seed); P = ondula(P0, P1, n, amp, seed, 2.6); t = np.linspace(0, 1, n)
    Rr = R * (1 + .30 * np.sin(TAU * (t * 3.1 + rg.uniform())) + .16 * np.sin(TAU * (t * 7.3 + rg.uniform())))
    tubo(m, P, Rr, ring=ring, cap0=True, cap1=True, rug=.2, ph=seed)
    ax = nrm(np.asarray(P1, float) - np.asarray(P0, float))
    for k in range(ramas):
        i = int(rg.integers(5, n - 5)); d = rg.normal(size=3); d = nrm(d - ax * (d @ ax)); Q = ondula(P[i], P[i] + d * rg.uniform(1.6, 2.4), 8, .15, seed + 7 * k, 1.0)
        tubo(m, Q, np.linspace(.42 * R, .2 * R, 8), ring=8, cap0=False, cap1=True, rug=.15, ph=k)

def micro3(pz_, V3):
    n = 210; X, Z = np.meshgrid(np.linspace(-38, 38, n), np.linspace(-39, 31, 184), indexing='ij'); H, C = terreno(X, Z)
    def cf(kind, P):
        if kind == 'w': return np.tile(LIN('#cbb98f'), (len(P), 1)) * (1 + .06 * np.sin(P[:, 1] * 1.6))[:, None]
        h, c = terreno(P[:, 0], P[:, 2]); gx = np.hypot(*np.gradient(h.reshape(1, -1), axis=1)) if False else 0; return c
    m = pz_('o_matriz', 'Hueso compacto: osteonas, laminillas y conductos', 'Compact bone: osteons, lamellae and canals', '#d8c8a2', [3])
    G = relieve(m, X, Z, H, cf=cf, base=-14.0)
    # color de los escalones muy inclinados (contrahuellas): algo más oscuro
    col = m.C[0]; P = m.arr(); gx = np.zeros(len(P))
    # vasos de los conductos de Havers (arteriolas pequeñas) y vasos que recorren los conductos de Volkmann
    mv = pz_('o_vasos', 'Vasos de los conductos de Havers y de Volkmann', 'Vessels of the Haversian and Volkmann canals', '#d9433f', [3]); mv.cur = lin('#d9433f')
    for q, (cx, cz, R) in enumerate(OS):
        vaso(mv, (cx, -11.5, cz), (cx, 12.5, cz), .78, q + 3, n=30, amp=.2)
    for q, ((x0, z0), (x1, z1)) in enumerate(VOLK):
        yy = H0 - 2.6 * .92 - .6; vaso(mv, (x0, yy, z0), (x1, yy, z1), .55, 70 + q, n=26, amp=.2, ring=9)
    ax, az = OS[0][0], OS[0][1]; bx, bz = OS[1][0], OS[1][1]
    vaso(mv, (ax, -3.0, az + .5), (bx, 1.5, bz + .5), .6, 90, n=26, amp=.45, ring=9)          # Volkmann que une dos Havers, visto en la pared de la zanja
    # periostio: vaina fibrosa delgada sobre la cara posterior, con un colgajo que cubre el borde de las laminillas circunferenciales
    mp = pz_('o_periostio', 'Periostio', 'Periosteum', '#c0765e', [3], op=.55)
    xs = np.linspace(-38, 38, 60); ts = np.linspace(0, 1, 14)
    G = np.stack([np.stack([xs, np.full_like(xs, y0 + (y1 - y0) * t), np.full_like(xs, z0 + (z1 - z0) * t) + .5 * np.sin(xs * .4 + t * 3)], -1) for t in ts for (y0, z0, y1, z1) in [(-14., -39.4, 28.5, -39.4)]], 0)
    malla_rejilla(mp, G); mp.C[-1] = np.tile(LIN('#c0765e'), (G.size // 3, 1)) * (1 + .1 * np.sin(G.reshape(-1, 3)[:, 0] * 1.3))[:, None]
    zf = np.linspace(-39.4, -33.5, 8); G = np.stack([np.stack([xs, np.full_like(xs, 28.5 + 1.3 * np.sin(np.pi * (z - -39.4) / 6.0) * 0), np.full_like(xs, z) + 0] , -1) for z in zf], 0)
    G[:, :, 1] = 28.5 + 0 * G[:, :, 1] + .4 * np.sin(G[:, :, 0] * .5 + G[:, :, 2]); G[:, :, 2] += (np.sin(G[:, :, 0] * .27) * 1.5) * (np.linspace(0, 1, 8)[:, None])
    malla_rejilla(mp, G); mp.C[-1] = np.tile(LIN('#c0765e'), (G.size // 3, 1))
    f = lambda x, z: terreno(np.array([[x]]), np.array([[z]]))[0][0, 0]
    return dict(osteona=(OS[2][0] + 6.2, f(OS[2][0] + 6.2, OS[2][1]), OS[2][1]), havers=(OS[3][0], -11.0, OS[3][1]), volk=(-6.0, f(-6, -16.7) + .3, -16.8), inter=(GH[0][0] + 2.4, f(GH[0][0] + 2.4, GH[0][1] + 5.0), GH[0][1] + 5.0),
                circ=(0., f(0, -33.5), -33.5), peri=(-8.0, 12.0, -39.4), lam=(OS[0][0] - 6.4, f(OS[0][0] - 6.4, OS[0][1] - .8), OS[0][1] - .8), vaso=(OS[0][0], 6.0, OS[0][1]))

# ───────────────────────── paso 4: una osteona con sus laminillas, osteocitos en lagunas y canalículos ─────────────────────────
W4 = 1.0; N4 = 7; B4 = np.linspace(2.5, 17.5, N4 + 1); YB, YT = -22.0, 20.0
TOPF = lambda th: YT + .35 * math.sin(2.1 * th + .8) + .18 * math.sin(5 * th)                                  # borde superior irregular (hueso cortado, no escalones)

def rad4(j, seed):
    return lambda y, th: B4[j + 1] * (1 + .035 * np.sin(2 * th + seed) + .025 * np.sin(3 * th + 1.7 * seed + .15 * y))

def rb4(k, y, th):
    """Radio del límite k de las laminillas (0 = conducto de Havers, N4 = superficie exterior de la osteona) a la altura y y el ángulo th."""
    y = np.asarray(y, float)
    return np.full_like(y, B4[0]) if k == 0 else rad4(k - 1, (k - 1) * 1.3 + 1)(y, th)

def prof4(r, y, lacs, segs):
    """Profundidad (hacia dentro de la matriz) de lagunas (lentejas) y canalículos (surcos) en la cara de corte; (r, y) = coordenadas en la cara."""
    D = np.zeros(np.shape(r))
    for (rk, yk, ar, ay, psi, cz) in lacs:
        dr, dy = r - rk, y - yk; a = (dr * math.cos(psi) + dy * math.sin(psi)) / ar; b = (-dr * math.sin(psi) + dy * math.cos(psi)) / ay
        D = np.maximum(D, cz * np.sqrt(np.maximum(1 - a * a - b * b, 0)))
    for (p0, p1, rd, dp) in segs:
        d = np.array(p1) - np.array(p0); L2 = (d ** 2).sum(); t = np.clip(((r - p0[0]) * d[0] + (y - p0[1]) * d[1]) / L2, 0, 1)
        di = np.hypot(r - (p0[0] + t * d[0]), y - (p0[1] + t * d[1])); D = np.maximum(D, dp * np.sqrt(np.maximum(1 - (di / rd) ** 2, 0)))
    return D

def lacunas4(lado, rg):
    """Lagunas de una cara de corte: sobre los límites entre laminillas o entre ellos, alargadas en el sentido de la laminilla y con tamaños y giros distintos."""
    th = W4 if lado == 0 else TAU - W4; L = []
    for k in range(1, N4):
        y = YB + 2.0 + rg.uniform(0, 12)
        while y < TOPF(th) - 3.0:
            ay = rg.uniform(1.3, 2.5); rk = float(rb4(k, y, th)) + rg.uniform(-.55, .55)
            L.append(dict(k=k, rk=rk, yk=y, ar=rg.uniform(.6, .95), ay=ay, psi=rg.uniform(-.45, .45), cz=rg.uniform(.95, 1.35))); y += ay * 2 + rg.uniform(10.0, 17.0)
    return L

def micro4(pz_, V3):
    anc = {}; rg = np.random.default_rng(12)
    m = pz_('d_laminillas', 'Laminillas concéntricas de la osteona', 'Concentric lamellae of the osteon', '#e6d7b2', [4])
    cmat = lambda j: LIN('#ecdfc0') if j % 2 == 0 else LIN('#cdb68a')
    def cfj(j):
        c0 = cmat(j); al = (1 if j % 2 == 0 else -1) * math.radians(38)
        def cf(kind, P):
            th = np.arctan2(P[:, 0], P[:, 2]); r = np.hypot(P[:, 0], P[:, 2]); s = r * th; u = s * math.cos(al) - P[:, 1] * math.sin(al)
            k = 1 + (.10 if kind in ('o', 'i') else .06) * np.sin(u * 3.1) + .03 * np.sin(P[:, 1] * 1.9 + j)
            c = np.tile(c0, (len(P), 1)) * k[:, None]
            if kind == 'i' and j == 0: c = np.tile(LIN('#8a4a3a'), (len(P), 1)) * k[:, None]
            return c
        return cf
    for j in range(N4):
        rin = (lambda y, th: np.full_like(y, B4[0])) if j == 0 else rad4(j - 1, (j - 1) * 1.3 + 1)
        casco(m, 0, 0, rad4(j, j * 1.3 + 1), rin, YB, TOPF, W4, TAU - W4, ny=14, nth=44, cf=cfj(j), rim=(1, 1), nr=3, cuts=False)
    LAC = {0: lacunas4(0, rg), 1: lacunas4(1, rg)}
    # canalículos: cada laguna se une con la más cercana del límite interior (las del primero, con el conducto de Havers); además, ramas cortas hacia fuera y a lo largo de la laminilla
    SEG = {0: [], 1: []}; PATH = {0: [], 1: []}
    for lado in (0, 1):
        L = LAC[lado]
        for q, a in enumerate(L):
            ends = [(a['rk'], a['yk'] + a['ay'] * .8 * s_) for s_ in (-1, 1)]
            if a['k'] == 1: tg_ = [(B4[0] + .15, a['yk'] + rg.uniform(-2, 2))]
            else:
                c_ = [b for b in L if b['k'] == a['k'] - 1]
                tg_ = [(b['rk'] + b['ar'] * .6, b['yk']) for b in sorted(c_, key=lambda b: abs(b['yk'] - a['yk']) + abs(b['rk'] - a['rk']))[:1] if abs(b['yk'] - a['yk']) < 7.5]
            pts = []
            for t_ in tg_: pts.append([(a['rk'] - a['ar'] * .7, a['yk']), t_])
            pts.append([ends[rg.integers(0, 2)], (ends[0][0] + rg.uniform(1.4, 2.4), ends[0][1] - 2.6)] if rg.uniform() < .5 else [ends[1], (ends[1][0] + rg.uniform(1.0, 2.2), ends[1][1] + 2.8)])
            if a['k'] < N4 - 1 and rg.uniform() < .8: pts.append([(a['rk'] + a['ar'] * .7, a['yk'] + rg.uniform(-.6, .6)), (a['rk'] + rg.uniform(2.6, 3.8), a['yk'] + rg.uniform(-2.5, 2.5))])
            a['seg'] = pts
            for p0, p1 in pts:
                mid = ((p0[0] + p1[0]) / 2 + rg.uniform(-.4, .4), (p0[1] + p1[1]) / 2 + rg.uniform(-.5, .5)); SEG[lado] += [(p0, mid, .27, .27), (mid, p1, .27, .27)]; PATH[lado].append((p0, mid, p1))
    VOL = ((B4[0] + .1, -17.4), (B4[-1] + .6, -17.4))                                      # conducto de Volkmann: canal que atraviesa las laminillas hasta el conducto de Havers (cara 1)
    SEG[1].append((VOL[0], VOL[1], 1.1, 1.05))
    # caras de corte con relieve: lagunas y canalículos excavados
    def cara(lado):
        th = W4 if lado == 0 else TAU - W4; sg = 1 if lado == 0 else -1; tg = np.array([math.cos(th), 0, -math.sin(th)]) * sg; er = np.array([math.sin(th), 0, math.cos(th)])
        lacs = [(a['rk'], a['yk'], a['ar'], a['ay'], a['psi'], a['cz']) for a in LAC[lado]]
        ny = 210; y = np.linspace(YB, TOPF(th), ny)
        for j in range(N4):
            s_ = np.linspace(0, 1, 10)[:, None]; Y = np.broadcast_to(y[None, :], (10, ny)); r0, r1 = rb4(j, y, th), rb4(j + 1, y, th); Rr = r0[None, :] + (r1 - r0)[None, :] * s_
            Dp = prof4(Rr, Y, lacs, SEG[lado]); G = Rr[..., None] * er + Y[..., None] * np.array([0, 1., 0]) + Dp[..., None] * tg
            malla_rejilla(m, G); base = cmat(j)[None, :] * (1 + .06 * np.sin(Rr.reshape(-1, 1) * 3.1 + Y.reshape(-1, 1) * .3)); w_ = sm(.03, .4, Dp.reshape(-1, 1))
            m.C[-1] = base * (1 - .85 * w_) + np.array(LIN('#34241a'))[None, :] * (.85 * w_ * (1 - .3 * np.clip(Dp.reshape(-1, 1) / 1.3, 0, 1)))
        return th, sg, tg, er
    F0 = cara(0); F1 = cara(1); FR = {0: F0, 1: F1}
    P3 = lambda lado, r_, y_, d_=0.0: (lambda f: r_ * f[3] + np.array([0, y_, 0.]) + d_ * f[2])(FR[lado])
    mv = pz_('d_vaso', 'Vaso del conducto de Havers', 'Vessel of the Haversian canal', '#d9433f', [4]); mv.cur = lin('#d9433f')
    vaso(mv, (0, YB + 1, 0), (0, TOPF(0.) - 3.5, 0), 1.2, 4, n=44, amp=.3, ramas=4, ring=12)
    ml = pz_('d_lagunas', 'Lagunas (cavidades de los osteocitos)', 'Lacunae (osteocyte cavities)', '#3b2a20', [4]); ml.cur = lin('#3b2a20')
    mo = pz_('d_osteocitos', 'Osteocitos', 'Osteocytes', '#d9a0c8', [4]); mo.cur = lin('#d9a0c8'); mc = pz_('d_canaliculos', 'Canalículos', 'Canaliculi', '#6b4f3a', [4]); mc.cur = lin('#6b4f3a')
    mpr = pz_('d_prolong', 'Prolongaciones de los osteocitos', 'Osteocyte processes', '#c08ab0', [4]); mpr.cur = lin('#c08ab0')
    for lado in (0, 1):
        th, sg, tg, er = FR[lado]; up = np.array([0., 1, 0])
        for q, a in enumerate(LAC[lado]):
            c = P3(lado, a['rk'], a['yk']); ER = math.cos(a['psi']) * er + math.sin(a['psi']) * up; EY = -math.sin(a['psi']) * er + math.cos(a['psi']) * up; Rm = np.column_stack([ER, EY, tg])
            # revestimiento oscuro de la laguna (lenteja pegada a la cara, algo por delante)
            rr_ = np.linspace(0, 1, 6)[:, None]; aa = np.linspace(0, TAU, 28, endpoint=False)[None, :]
            lr = a['rk'] + (a['ar'] * rr_ * np.cos(aa)) * math.cos(a['psi']) - (a['ay'] * rr_ * np.sin(aa)) * math.sin(a['psi']); ly = a['yk'] + (a['ar'] * rr_ * np.cos(aa)) * math.sin(a['psi']) + (a['ay'] * rr_ * np.sin(aa)) * math.cos(a['psi'])
            dp = prof4(lr, ly, [(a['rk'], a['yk'], a['ar'], a['ay'], a['psi'], a['cz'])], []); Gl = lr[..., None] * er + ly[..., None] * up + (dp[..., None] - .02) * tg
            ml.cur = lin('#3b2a20'); malla_rejilla(ml, Gl, cerrado_j=True); ml.C[-1] = np.tile(LIN('#34241a'), (Gl.size // 3, 1)) * (1 - .35 * np.clip(dp.reshape(-1, 1) / 1.3, 0, 1))
            # el osteocito: cuerpo lobulado dentro de la laguna; cada uno distinto (forma, giro y lóbulos)
            nl = int(rg.integers(4, 8)); lob = []
            for i in range(nl):
                ang = TAU * (i + rg.uniform(-.25, .25)) / nl; lob.append(((math.cos(ang), math.sin(ang) * 1.0, rg.uniform(-.1, .35)), rg.uniform(.5, 1.1) * (1.2 if abs(math.sin(ang)) > .6 else .8), rg.uniform(.07, .16)))
            lob.append(((0, 0, -1), .3, .5))
            esc = (a['ar'] * rg.uniform(.66, .8), a['ay'] * rg.uniform(.5, .66), a['cz'] * rg.uniform(.5, .62)); cc = c + tg * (a['cz'] * .42)
            cuerpo(mo, cc, 1.0, esc, lob, nu=22, nv=16, rug=.09, semilla=q + 40 * lado + 7, rot=Rm)
            for pts in a['seg']:
                p0, p1 = pts; mid = ((p0[0] + p1[0]) / 2, (p0[1] + p1[1]) / 2)
                Pk = [P3(lado, p[0], p[1], .2) for p in (p0, mid, p1)]
                Q = np.vstack([ondula(Pk[0], Pk[1], 6, 0, q, 1.0)[:-1], ondula(Pk[1], Pk[2], 6, 0, q + 1, 1.0)])
                tubo(mc, Q, .22, ring=7, cap0=False, cap1=True, rug=.05)
                Q2 = np.vstack([ondula(P3(lado, p0[0], p0[1], .0), P3(lado, mid[0], mid[1], .0), 6, 0, q, 1.0)[:-1], ondula(P3(lado, mid[0], mid[1], .0), P3(lado, p1[0], p1[1], .0), 6, 0, q + 1, 1.0)])
                n_ = len(Q2); Rv = np.linspace(.16, .08, n_) * (1 + .3 * np.sin(np.linspace(0, 9, n_) + q))
                tubo(mpr, Q2, Rv, ring=6, cap0=False, cap1=True, rug=.1, ph=q)
    # conducto de Volkmann: canal con su vaso, desde el conducto de Havers hasta la superficie de la osteona
    mk = pz_('d_volkmann', 'Conducto de Volkmann', 'Volkmann canal', '#c4565a', [4]); mk.cur = lin('#c4565a')
    vaso(mk, P3(1, B4[0] + .3, -17.4, .45), P3(1, B4[-1] + .4, -17.4, .45), .72, 55, n=22, amp=.15, ring=10)
    ref = [a for a in LAC[0] if a['k'] == 4][0]; cl_ = P3(0, ref['rk'], ref['yk'], 0)
    anc.update(canal=tuple(P3(0, *ref['seg'][0][0], .2).tolist()), lam=tuple(P3(0, (B4[5] + B4[6]) / 2, -9.0, 0).tolist()), havers=tuple(P3(0, B4[0] + .15, 6.0).tolist()), vaso=(0., 6.0, 1.3), lag=tuple(cl_.tolist()), vol=tuple(P3(1, B4[2] + 1.5, -17.4, .45).tolist()))
    return anc

# ───────────────────────── paso 5: osteocito en su laguna (corte), con sus prolongaciones en los canalículos ─────────────────────────
CELL = [((0., 0.), (11., 6.6, 5.2), 1.0), ((-33., 13.), (6.2, 4.0, 3.2), 2.0), ((32., -13.), (6.4, 4.1, 3.2), 3.0)]
def ramas5():
    """Canalículos del osteocito central: (inicio, fin) en el plano. Salen por los extremos de la laguna y se bifurcan; los de los vecinos llegan hasta ellos."""
    R = [((-11., .8), (-24., 5.5)), ((-24., 5.5), (-30., 10.5)), ((-24., 5.5), (-28., -3.))]               # hacia el vecino izquierdo (se tocan en una unión)
    R += [((11., -.6), (22., -4.5)), ((22., -4.5), (29.5, -9.5)), ((22., -4.5), (27., 1.))]                  # hacia el vecino derecho
    R += [((-3., 6.4), (-5., 14.)), ((-5., 14.), (-9., 20.)), ((-5., 14.), (1., 20.5)), ((4., -6.4), (6., -14.)), ((6., -14.), (2., -21.)), ((6., -14.), (11., -20.))]   # arriba y abajo, hacia otros osteocitos
    R += [((-33. + 6.1, 13. - 1.0), (-26., 9.0)), ((32. - 6.2, -13. + 1.2), (27., -10.5))]
    return R

def depth5(X, Y):
    D = np.zeros(X.shape)
    for (cx, cy), (a, b, c), sd in CELL:
        th = np.arctan2(Y - cy, X - cx); md = 1 + .10 * np.sin(3 * th + sd) + .07 * np.sin(5 * th + 2 * sd + 1)                      # contorno irregular de la laguna
        q = (((X - cx) / a) ** 2 + ((Y - cy) / b) ** 2) / md ** 2; q = 1 - q; D = np.maximum(D, c * np.sqrt(np.maximum(q, 0)))
    for (p0, p1) in ramas5():
        p0 = np.array(p0); d = np.array(p1) - p0; L2 = (d ** 2).sum(); t = np.clip(((X - p0[0]) * d[0] + (Y - p0[1]) * d[1]) / L2, 0, 1)
        dist = np.hypot(X - (p0[0] + t * d[0]), Y - (p0[1] + t * d[1])); rg = .95 * (1 - .35 * t); D = np.maximum(D, np.sqrt(np.maximum(rg * rg - dist * dist, 0)) * 1.0)
    return D

def lam5(X, Y):
    """Laminillas de la matriz en el corte del paso 5: arcos casi horizontales (trozos de anillos concéntricos de una osteona lejana), alternando claro y oscuro. Devuelve (índice de banda, fracción dentro de la banda)."""
    u = np.hypot(X - 6.0, Y + 78.0) + 1.1 * np.sin(.11 * X + .4) + .7 * np.sin(.23 * X - 1.3 + .05 * Y); w = 7.4; k = np.floor(u / w); return k, (u / w) % 1

def micro5(pz_, V3):
    xs = np.linspace(-46, 46, 230); ys = np.linspace(-30, 30, 150); X, Y = np.meshgrid(xs, ys, indexing='ij'); D = depth5(X, Y)
    def cf(kind, P):
        if kind == 'w': return np.tile(LIN('#cbb98f'), (len(P), 1))
        d = depth5(P[:, [0]], P[:, [1]])[:, 0]; k, fr = lam5(P[:, 0], P[:, 1])
        base = np.where((k % 2 == 0)[:, None], LIN('#ecdfc0')[None, :], LIN('#cdb68a')[None, :]) * (.95 + .05 * np.sin(P[:, 1] * 1.7 + np.sin(P[:, 0] * .3) * 1.5))[:, None]
        base = base * (1 - .35 * np.exp(-(np.minimum(fr, 1 - fr) / .035) ** 2))[:, None]                                    # línea de cemento entre laminillas
        pit = LIN('#3b2a20')[None, :] * (1 - .35 * np.clip(d / 4, 0, 1))[:, None]; w = sm(.02, .3, d)[:, None]; return base * (1 - w) + pit * w
    m = pz_('c_matriz', 'Matriz ósea con lagunas y canalículos (corte)', 'Bone matrix with lacunae and canaliculi (section)', '#e7dcc0', [5])
    k_, fr_ = lam5(X, Y); Zs = -D - .22 * np.exp(-(np.minimum(fr_, 1 - fr_) / .035) ** 2)
    G = np.stack([X, Y, Zs], -1); malla_rejilla(m, G); m.C[-1] = cf('top', G.reshape(-1, 3))
    for sl in (G[0], G[-1], G[:, 0], G[:, -1]):
        P = np.stack([sl, np.column_stack([sl[:, 0], sl[:, 1], np.full(len(sl), -14.0)])], 0); malla_rejilla(m, P); m.C[-1] = cf('w', P.reshape(-1, 3))
    cells = pz_('c_cuerpo', 'Osteocito (cuerpo celular)', 'Osteocyte (cell body)', '#d58fb0', [5]); cells.cur = lin('#d58fb0')
    nuc = pz_('c_nucleo', 'Núcleo del osteocito', 'Osteocyte nucleus', '#5b3a8c', [5]); nuc.cur = lin('#5b3a8c')
    vec = pz_('c_vecinos', 'Osteocitos vecinos', 'Neighbouring osteocytes', '#c47a9e', [5]); vec.cur = lin('#c47a9e')
    rg = np.random.default_rng(31)
    def lobulos(n, base=.42):
        out = []
        for i in range(n):
            ang = TAU * (i + rg.uniform(-.2, .2)) / n; out.append(((math.cos(ang), math.sin(ang), rg.uniform(-.05, .25)), rg.uniform(.8, 1.25) * (1.25 if abs(math.cos(ang)) > .7 else 1.0) * base, rg.uniform(.09, .18)))
        return out
    (cx, cy), (a, b, c), _ = CELL[0]
    cuerpo(cells, (cx, cy, -c * .30), 1.0, (a * .60, b * .58, c * .26), lobulos(9, .6), nu=44, nv=30, rug=.07, semilla=3)                   # cuerpo celular lobulado, metido en la laguna (su cara superior casi enrasada con la matriz)
    cuerpo(nuc, (-1.8, .6, -c * .30 + .35), 1.0, (4.0, 3.0, 1.25), (), nu=22, nv=16, rug=.07, semilla=8)
    for (c2, ab, s_) in CELL[1:]:
        cuerpo(vec, (c2[0], c2[1], -ab[2] * .30), 1.0, (ab[0] * .60, ab[1] * .58, ab[2] * .26), lobulos(7, .55), nu=28, nv=20, rug=.08, semilla=int(s_) + 20)
    mp = pz_('c_prolongaciones', 'Prolongaciones del osteocito (en los canalículos)', 'Osteocyte processes (inside the canaliculi)', '#d58fb0', [5]); mp.cur = lin('#d58fb0')
    for q, (p0, p1) in enumerate(ramas5()):
        a_ = np.array([p0[0], p0[1], -.45]); b_ = np.array([p1[0], p1[1], -.45]); n_ = 12; t_ = np.linspace(0, 1, n_)
        Rv = np.linspace(.58, .34, n_) * (1 + .28 * np.sin(t_ * 17 + q) * np.sin(np.pi * t_) + .12 * np.sin(t_ * 5 - q)); P_ = ondula(a_, b_, n_, .12, q, 1.0)
        for (cc, ab, _s) in CELL:                                                                    # las prolongaciones que salen de un cuerpo celular arrancan dentro de él
            qq = ((p0[0] - cc[0]) / ab[0]) ** 2 + ((p0[1] - cc[1]) / ab[1]) ** 2
            if .55 < qq < 1.45:
                ini = np.array([cc[0] + (p0[0] - cc[0]) * .5, cc[1] + (p0[1] - cc[1]) * .5, -ab[2] * .34]); mid_ = np.array([cc[0] + (p0[0] - cc[0]) * .82, cc[1] + (p0[1] - cc[1]) * .82, -ab[2] * .3 - .1])
                P_ = np.vstack([ini, mid_, P_]); Rv = np.r_[.72, .66, Rv]; break
        tubo(mp, P_, Rv, ring=8, cap0=False, cap1=True, rug=.1, ph=q)
    mu = pz_('c_uniones', 'Uniones comunicantes entre prolongaciones', 'Gap junctions between processes', '#7dd3fc', [5]); mu.cur = lin('#7dd3fc')
    for q, (x, y) in enumerate(((-30., 10.5), (29.5, -9.5), (-28., -3.), (27., 1.))):
        cuerpo(mu, (x, y, -.2), 1.0, (1.15, .9, .85), (), nu=12, nv=8, rug=.1, semilla=90 + q)
    zl = -float(depth5(np.array([[a * .9]]), np.array([[b * .35]]))[0, 0])
    return dict(laguna=(a * .9, b * .35, zl), osteocito=(cx + 3.5, cy - 2.0, .0), nucleo=(-1.8 - 1.5, 3.0, .5), procesos=(-17.5, 3.15, -.1), canalic=(22., -4.5, -.1), vecino=(-33 + 2.5, 13 + 2.0, .0), union=(-30., 10.5, .4))
