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
NL, H0, TZ, XT = 5, 22.0, 8.5, 10.0                                                                          # laminillas por osteona, cota de la superficie, plano de la zanja y su borde
VOLK = [((-18., -16.), (6., -17.)), ((6., -17.), (9., -38.))]                                                 # conductos de Volkmann abiertos en la superficie de corte
COL = dict(c0=LIN('#ecdfc0'), c1=LIN('#cdb98f'), mat=LIN('#b3a283'), ghost0=LIN('#a79a80'), ghost1=LIN('#948871'), canal=LIN('#6a2a2a'), circ0=LIN('#efe4c8'), circ1=LIN('#d3c19a'), volk=LIN('#8d3434'))

def terreno(X, Z):
    """Altura y capa de cada punto: matriz con embudos escalonados (una laminilla por escalón) alrededor de cada conducto, laminillas circunferenciales en el borde posterior,
    laminillas intersticiales (restos de osteonas viejas) y surcos de Volkmann. Devuelve H, color (n,3)."""
    H = np.full(X.shape, H0); C = np.tile(COL['mat'], X.shape + (1,)); w = .035
    for (cx, cz, R) in OS:
        dx, dz = X - cx, Z - cz; r = np.hypot(dx, dz); th = np.arctan2(dx, dz)
        Rt = R * (1 + .07 * np.sin(2 * th + cx) + .05 * np.sin(3 * th + 2 * cz + 1)); u = r / Rt
        b = .2 + .8 * np.arange(1, NL) / NL
        drop = 1.2 * (1 - sm(1 - w, 1 + w, u)) + 1.3 * sum(1 - sm(bi - w, bi + w, u) for bi in b)
        h = H0 - drop; h = h * sm(.17, .23, u) + (-12.0) * (1 - sm(.17, .23, u))
        kk = np.clip(np.floor((u - .2) / .8 * NL), 0, NL - 1)
        col = np.where((kk % 2 == 0)[..., None], COL['c0'], COL['c1']); col = np.where((u < .2)[..., None], COL['canal'], col)
        ins = u < 1 + w; H = np.where(ins, np.minimum(H, h), H); C = np.where(ins[..., None], col, C)
    for (cx, cz, R, ph, a1) in GH:                                                    # restos de osteonas viejas: solo un arco, dos escalones, gris
        dx, dz = X - cx, Z - cz; r = np.hypot(dx, dz); th = (np.arctan2(dx, dz) - ph) % TAU; u = r / R
        near = np.zeros(X.shape, bool)
        for (ox, oz, oR) in OS: near |= np.hypot(X - ox, Z - oz) < oR * 1.08
        ins = (u < 1) & (th < a1) & (u > .25) & ~near
        h = H0 - .9 * (1 - sm(.55, .62, u)) - .9 * (1 - sm(.85, .92, u)) - .9
        H = np.where(ins, np.minimum(H, h), H); C = np.where(ins[..., None], np.where((u < .6)[..., None], COL['ghost0'], COL['ghost1']), C)
    # laminillas circunferenciales: bandas paralelas a la superficie del hueso (borde posterior), cada una un escalón hacia fuera
    zb = -26.0; k = np.clip(np.floor((zb - Z) / 2.5), 0, 4); band = Z < zb
    H = np.where(band, H + .75 * (k + sm(0, 1, ((zb - Z) / 2.5) % 1)), H); C = np.where(band[..., None], np.where((k % 2 == 0)[..., None], COL['circ0'], COL['circ1']), C)
    # conductos de Volkmann abiertos en la superficie de corte (surcos que unen conductos de Havers y llegan a la superficie del hueso)
    for (a, b_) in VOLK:
        a = np.array(a); d = np.array(b_) - a; L2 = (d ** 2).sum(); t = np.clip(((X - a[0]) * d[0] + (Z - a[1]) * d[1]) / L2, 0, 1)
        dist = np.hypot(X - (a[0] + t * d[0]), Z - (a[1] + t * d[1])); g = np.exp(-(dist / 1.0) ** 2)
        H = H - 2.6 * g; C = C * (1 - .85 * g[..., None]) + COL['volk'] * (.85 * g[..., None])
    # zanja delantera: un corte vertical que atraviesa por el centro dos osteonas y deja ver los escalones de las laminillas de perfil
    tr = (1 - sm(XT - .6, XT + .6, X)) * sm(TZ - .3, TZ + .3, Z)
    H = H * (1 - tr) + (-10.0) * tr
    return H, C

def micro3(pz_, V3):
    n = 134; X, Z = np.meshgrid(np.linspace(-38, 38, n), np.linspace(-39, 31, 118), indexing='ij'); H, C = terreno(X, Z)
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
        P = ondula((cx, -11.5, cz), (cx, 12.5, cz), 22, .35, q + 3, 1.6); tubo(mv, P, 1.05, ring=8, cap0=True, cap1=True, rug=.1, ph=q)
    for q, ((x0, z0), (x1, z1)) in enumerate(VOLK):
        yy = H0 - 2.6 * .92 - .6; P = ondula((x0, yy, z0), (x1, yy, z1), 22, .25, 70 + q, 1.2); tubo(mv, P, .62, ring=7, cap0=True, cap1=True, rug=.1, ph=q + 4)
    ax, az = OS[0][0], OS[0][1]; bx, bz = OS[1][0], OS[1][1]
    P = ondula((ax, -3.0, az + .5), (bx, 1.5, bz + .5), 24, .5, 90, 1.2); tubo(mv, P, .7, ring=7, rug=.1, ph=9)          # Volkmann que une dos Havers, visto en la pared de la zanja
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

# ───────────────────────── paso 4: una osteona con sus laminillas, osteocitos y canalículos ─────────────────────────
W4 = 1.0; N4 = 7; B4 = np.linspace(2.5, 17.5, N4 + 1); YB, YT = -22.0, 20.0

def rad4(j, seed):
    return lambda y, th: B4[j + 1] * (1 + .035 * np.sin(2 * th + seed) + .025 * np.sin(3 * th + 1.7 * seed + .15 * y))

def micro4(pz_, V3):
    anc = {}
    m = pz_('d_laminillas', 'Laminillas concéntricas de la osteona', 'Concentric lamellae of the osteon', '#e6d7b2', [4])
    def cfj(j):
        c0 = LIN('#ecdfc0') if j % 2 == 0 else LIN('#cdb68a'); al = (1 if j % 2 == 0 else -1) * math.radians(38)
        def cf(kind, P):
            th = np.arctan2(P[:, 0], P[:, 2]); r = np.hypot(P[:, 0], P[:, 2]); s = r * th; u = s * math.cos(al) - P[:, 1] * math.sin(al)
            k = 1 + (.10 if kind in ('o', 'i') else .06) * np.sin(u * 3.1)
            c = np.tile(c0, (len(P), 1)) * k[:, None]
            if kind == 'i' and j == 0: c = np.tile(LIN('#8a4a3a'), (len(P), 1)) * k[:, None]
            return c
        return cf
    for j in range(N4):
        top = YT - 1.5 * (N4 - 1 - j) * (1 if True else 0)
        rin = (lambda y, th: np.full_like(y, B4[0])) if j == 0 else rad4(j - 1, (j - 1) * 1.3 + 1)
        casco(m, 0, 0, rad4(j, j * 1.3 + 1), rin, YB, top, W4, TAU - W4, ny=14, nth=44, cf=cfj(j), rim=(1, 1), nr=3)
    mv = pz_('d_vaso', 'Vaso del conducto de Havers', 'Vessel of the Haversian canal', '#d9433f', [4]); mv.cur = lin('#d9433f')
    tubo(mv, ondula((0, YB + 1, 0), (0, YT - 3.5, 0), 26, .45, 4, 1.5), 1.35, ring=9, rug=.1, ph=2)
    r = np.random.default_rng(12); ml = pz_('d_lagunas', 'Lagunas (cavidades de los osteocitos)', 'Lacunae (osteocyte cavities)', '#3b2a20', [4]); ml.cur = lin('#3b2a20')
    mo = pz_('d_osteocitos', 'Osteocitos', 'Osteocytes', '#d9a0c8', [4]); mo.cur = lin('#d9a0c8'); mc = pz_('d_canaliculos', 'Canalículos', 'Canaliculi', '#6b4f3a', [4]); mc.cur = lin('#6b4f3a')
    mpr = pz_('d_prolong', 'Prolongaciones de los osteocitos', 'Osteocyte processes', '#c08ab0', [4]); mpr.cur = lin('#c08ab0')
    LAC = []
    for side, th in ((0, W4), (1, TAU - W4)):
        for j in range(N4):
            rj = (B4[j] + B4[j + 1]) / 2; topj = YT - 1.5 * (N4 - 1 - j)
            for q in range(3):
                y = -16.0 + q * 10.2 + r.uniform(-1.2, 1.2) + (4.6 if (j + side) % 2 else 0)
                if y > topj - 2.0 or y < YB + 2.0: continue
                LAC.append((j, th, rj + r.uniform(-.7, .7), y))
    for q, (j, th, rj, y) in enumerate(LAC):
        rad = np.array([math.sin(th), 0, math.cos(th)]); up = np.array([0., 1, 0]); tg = np.cross(up, rad); Rm = np.column_stack([rad, up, tg]); c = rad * rj + up * y
        ml.cur = lin('#3b2a20'); cuerpo(ml, c - rad * .38, 1.0, (.85, 1.9, 1.15), (), nu=12, nv=8, rug=.08, semilla=q, rot=Rm)
        cuerpo(mo, c, .70, (.85, 1.9, 1.15), (), nu=12, nv=8, rug=.08, semilla=q + 40, rot=Rm)
        for kq in range(4):                                                                        # prolongaciones del osteocito hacia el exterior de la laguna
            ang = kq * 1.57 + r.uniform(-.4, .4); d = nrm(up * math.sin(ang) * 1.5 + tg * math.cos(ang) * .5 + rad * (kq - 1.5) * .35)
            P = ondula(c + d * .9, c + d * 2.7, 6, .1, q * 5 + kq, 1.0); tubo(mpr, P, np.linspace(.13, .06, 6), ring=5, cap0=False, cap1=True, rug=.1)
    # canalículos: cada laguna se une con la más cercana de la laminilla interior (y la primera, con el conducto de Havers)
    byside = {0: [], 1: []}
    for q, (j, th, rj, y) in enumerate(LAC): byside[0 if th < 3 else 1].append((q, j, th, rj, y))
    for side, L in byside.items():
        for (q, j, th, rj, y) in L:
            cand = [(abs(y - yy) + abs(rj - rr), qq, jj, rr, yy) for (qq, jj, _, rr, yy) in L if jj == j - 1]
            if j == 0: tgt = (0, B4[0] + .2, y + r.uniform(-1, 1))
            elif cand: c0 = min(cand); tgt = (0, c0[3], c0[4])
            else: continue
            a = np.array([rj * math.sin(th), y, rj * math.cos(th)]); b = np.array([tgt[1] * math.sin(th), tgt[2], tgt[1] * math.cos(th)])
            tubo(mc, ondula(a, b, 8, .3, q, 1.1), .12, ring=5, cap0=False, cap1=False, rug=.08)
    # conducto de Volkmann: llega a la osteona en sentido transversal y atraviesa las laminillas hasta el conducto de Havers
    mk = pz_('d_volkmann', 'Conducto de Volkmann', 'Volkmann canal', '#c4565a', [4]); mk.cur = lin('#c4565a')
    th = TAU - W4 + .03; rr = np.array([math.sin(th), 0, math.cos(th)])
    tubo(mk, ondula(rr * (B4[0] + 1) + [0, -17.4, 0], rr * (B4[-1] + 4) + [0, -17.4, 0], 14, .25, 55, 1.0), np.full(14, 1.0), ring=8, cap0=False, cap1=True, rug=.08)
    lj = [x for x in LAC if x[0] == 4 and x[1] == W4][0]
    P3 = lambda th, r_, y: (r_ * math.sin(th), y, r_ * math.cos(th))
    anc.update(canal=tuple(((np.array(P3(lj[1], lj[2], lj[3])) + np.array(P3(lj[1], B4[lj[0]] + .2, lj[3] + 1.0))) / 2).tolist()), lam=P3(W4, (B4[5] + B4[6]) / 2, -9.0 + 0), havers=P3(W4 + .02, B4[0] + .15, 6.0), vaso=(0., 6.0, 1.3), lag=(lambda c: tuple(c))(np.array(P3(lj[1], lj[2], lj[3]))), vol=P3(TAU - W4 + .03, B4[2] + 1.5, -17.4))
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
    for (cx, cy), (a, b, c), _ in CELL:
        q = 1 - ((X - cx) / a) ** 2 - ((Y - cy) / b) ** 2; D = np.maximum(D, c * np.sqrt(np.maximum(q, 0)))
    for (p0, p1) in ramas5():
        p0 = np.array(p0); d = np.array(p1) - p0; L2 = (d ** 2).sum(); t = np.clip(((X - p0[0]) * d[0] + (Y - p0[1]) * d[1]) / L2, 0, 1)
        dist = np.hypot(X - (p0[0] + t * d[0]), Y - (p0[1] + t * d[1])); rg = .95 * (1 - .35 * t); D = np.maximum(D, np.sqrt(np.maximum(rg * rg - dist * dist, 0)) * 1.0)
    return D

def micro5(pz_, V3):
    xs = np.linspace(-46, 46, 154); ys = np.linspace(-30, 30, 100); X, Y = np.meshgrid(xs, ys, indexing='ij'); D = depth5(X, Y)
    def cf(kind, P):
        if kind == 'w': return np.tile(LIN('#cbb98f'), (len(P), 1))
        d = depth5(P[:, [0]], P[:, [1]])[:, 0]; base = LIN('#e7dcc0')[None, :] * (.93 + .07 * np.sin(P[:, 1] * 1.7 + np.sin(P[:, 0] * .3) * 1.5))[:, None]
        pit = LIN('#4a3629')[None, :] * (1 - .35 * np.clip(d / 4, 0, 1))[:, None]; w = sm(.02, .25, d)[:, None]; return base * (1 - w) + pit * w
    m = pz_('c_matriz', 'Matriz ósea con lagunas y canalículos (corte)', 'Bone matrix with lacunae and canaliculi (section)', '#e7dcc0', [5])
    G = np.stack([X, Y, -D], -1); malla_rejilla(m, G); m.C[-1] = cf('top', G.reshape(-1, 3))
    for sl in (G[0], G[-1], G[:, 0], G[:, -1]):
        P = np.stack([sl, np.column_stack([sl[:, 0], sl[:, 1], np.full(len(sl), -14.0)])], 0); malla_rejilla(m, P); m.C[-1] = cf('w', P.reshape(-1, 3))
    cells = pz_('c_cuerpo', 'Osteocito (cuerpo celular)', 'Osteocyte (cell body)', '#d58fb0', [5]); cells.cur = lin('#d58fb0')
    nuc = pz_('c_nucleo', 'Núcleo del osteocito', 'Osteocyte nucleus', '#5b3a8c', [5]); nuc.cur = lin('#5b3a8c')
    vec = pz_('c_vecinos', 'Osteocitos vecinos', 'Neighbouring osteocytes', '#c47a9e', [5]); vec.cur = lin('#c47a9e')
    (cx, cy), (a, b, c), _ = CELL[0]
    cuerpo(cells, (cx, cy, -.5), 1.0, (a * .86, b * .84, c * .86), (), nu=30, nv=20, rug=.06, semilla=3)
    cuerpo(nuc, (-1.6, .5, 1.1), 1.0, (4.4, 3.3, 3.0), (), nu=20, nv=14, rug=.07, semilla=8)
    for (c2, ab, s_) in CELL[1:]:
        cuerpo(vec, (c2[0], c2[1], -.4), 1.0, (ab[0] * .86, ab[1] * .84, ab[2] * .86), (), nu=22, nv=14, rug=.07, semilla=int(s_) + 20)
    mp = pz_('c_prolongaciones', 'Prolongaciones del osteocito (en los canalículos)', 'Osteocyte processes (inside the canaliculi)', '#d58fb0', [5]); mp.cur = lin('#d58fb0')
    for q, (p0, p1) in enumerate(ramas5()):
        a_ = np.array([p0[0], p0[1], -.35]); b_ = np.array([p1[0], p1[1], -.35]); L = np.linalg.norm(b_ - a_)
        tubo(mp, ondula(a_, b_, 8, .25, q, 1.0), np.linspace(.62, .36, 8), ring=7, cap0=False, cap1=True, rug=.08, ph=q)
    mu = pz_('c_uniones', 'Uniones comunicantes entre prolongaciones', 'Gap junctions between processes', '#7dd3fc', [5]); mu.cur = lin('#7dd3fc')
    for q, (x, y) in enumerate(((-30., 10.5), (29.5, -9.5), (-28., -3.), (27., 1.))):
        cuerpo(mu, (x, y, -.2), 1.0, (1.15, .9, .85), (), nu=12, nv=8, rug=.1, semilla=90 + q)
    return dict(laguna=(a + .2, 1.2, -.3), osteocito=(cx + 3.5, cy - 4.2, 2.2), nucleo=(-1.6 - 2.5, 3.1, 3.0), procesos=(-18.0, 3.0, -.3), canalic=(22., -4.5, -.1), vecino=(-33 + 2.5, 13 + 2.4, 2.0), union=(-30., 10.5, .4))
