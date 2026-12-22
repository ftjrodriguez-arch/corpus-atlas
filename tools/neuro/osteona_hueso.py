#!/usr/bin/env python3
"""B10.1 · Osteona: pasos 1, 2 y 6 (fémur del atlas, corte del hueso largo, hueso esponjoso) y las variantes osteoporosis y fractura con callo. Sin primitivas."""
import math
import numpy as np
from osteona_base import *

W0 = .9                                    # semiapertura de la cuña quitada (rad): se ve el interior desde +z
Y0, Y1 = -40., 51.9                        # extremos del hueso largo esquemático (diáfisis abajo, epífisis arriba)

def RO(y):
    y = np.asarray(y, float); base = 14 + 12 * sm(6, 34, y); d = np.clip((y - 34) / 18, 0, 1)
    return np.where(y > 34, base * np.sqrt(np.maximum(0, 1 - d * d)), base)
def TH(y, f=1.0): return f * (6.0 - 5.0 * sm(-2, 30, y))
def ro_n(y, th): return RO(y) * (1 + .022 * np.sin(3 * th + .8) + .016 * np.sin(.33 * y + 2 * th))
def ri_n(y, th, f=1.0): return np.maximum(ro_n(y, th) - TH(y, f) * (1 + .12 * np.sin(5 * th + .2 * y)), 0)

def mott(h, amp=.07, seed=0, dens=1.0):
    base = LIN(h); r = np.random.default_rng(seed); k = r.uniform(.6, 1.4, (3, 3)) * dens; ph = r.uniform(0, 6.28, 3)
    def cf(kind, P):
        v = np.sin(P @ k[0] + ph[0]) + np.sin(P @ k[1] + ph[1]) * .6 + np.sin(P @ k[2] + ph[2]) * .4
        return base[None, :] * (1 + amp * v / 2)[:, None]
    return cf

def dotted(h_base, h_ring, h_canal, centros, rad):
    """Disco de corte con las osteonas como anillos: cada centro con un punto oscuro (conducto) rodeado de un anillo de laminillas."""
    b, rg, cn = LIN(h_base), LIN(h_ring), LIN(h_canal); C = np.asarray(centros, float)
    def cf(kind, P):
        d = np.sqrt(((P[:, None, [0, 2]] - C[None, :, :]) ** 2).sum(-1)).min(1); out = np.tile(b, (len(P), 1))
        out[(d < rad)] = rg; out[(d < rad * .72) & (d >= rad * .45)] = rg * 1.08; out[d < rad * .28] = cn
        return out
    return cf

def tint_cut(h, h2):
    a, b = LIN(h), LIN(h2)
    def cf(kind, P):
        s = (.5 + .5 * np.sin(P[:, 1] * 2.3 + P[:, 0] * 1.7 + P[:, 2] * 1.9))[:, None] * (.35 if kind == 'cut' else .1)
        return a[None, :] * (1 - s) + b[None, :] * s
    return cf

def hueso_largo(var, pz_, V3, cal):
    """var: 'nor' · 'osp' (osteoporosis: cortical delgada, trabéculas finas y escasas) · 'fx' (fractura con hematoma y callo)."""
    sfx = {'nor': '', 'osp': '_osp', 'fx': '_fx'}[var]; ivar = {'nor': ['nor'], 'osp': ['osteoporosis'], 'fx': ['callo']}[var]
    f = .42 if var == 'osp' else 1.0
    ro = ro_n; ri = lambda y, th: ri_n(y, th, f)
    yb = lambda th: -19 + 4 * math.sin(th + .7) + 1.2 * math.sin(4 * th)
    gp = lambda th: 4.6 + 1.5 * math.sin(2 * th + .4)
    r0 = np.random.default_rng(7); cen = []
    it_ = 0
    while len(cen) < 20 and it_ < 4000:
        it_ += 1
        a = r0.uniform(0, TAU); rr = r0.uniform(ri_n(Y0, a, f) + 1.2, ro_n(Y0, a) - 1.2) if ro_n(Y0, a) - ri_n(Y0, a, f) > 2.6 else None
        if rr is None: continue
        p = np.array([rr * math.sin(a), rr * math.cos(a)])
        if (a > W0 and a < TAU - W0) and all(np.linalg.norm(p - c) > 2.3 for c in cen): cen.append(p)
    cfC = {'rim': dotted('#efe5c8', '#cbb98e', '#7a2f2f', cen, 1.05), 'cut': tint_cut('#f6edd2', '#e0d2ab'), 'o': mott('#e6d9b8', .05, 3), 'i': mott('#d8c9a0', .05, 4)}
    cfun = lambda kind, P: cfC.get(kind, cfC['o'])(kind, P)
    nm = lambda b: b + sfx
    def pieza_(nombre, es, en, col, op=1.0, i=ivar):
        m = pz_(nombre, es, en, col, [2], i=i, op=op); return m
    # ─ hueso compacto (corteza) con la cuña quitada; en la fractura, dos fragmentos con borde dentado
    m = pieza_(nm('h_compacto'), 'Hueso compacto (cortical)', 'Compact bone (cortex)', '#e6d9b8')
    if var != 'fx':
        casco(m, 0, 0, ro, ri, Y0, Y1, W0, TAU - W0, ny=44, nth=56, cf=cfun, rim=(1, 0))
    else:
        casco(m, 0, 0, ro, ri, Y0, lambda th: yb(th), W0, TAU - W0, ny=22, nth=56, cf=cfun, rim=(1, 1))
        casco(m, 0, 0, ro, ri, lambda th: yb(th) + gp(th), Y1, W0, TAU - W0, ny=26, nth=56, cf=cfun, rim=(1, 0))
    # ─ médula ósea y endostio
    ytop = lambda th: 17 + 3 * math.sin(3 * th + 1.0)
    cfm = mott('#f1c84a', .1, 11, 1.5)
    mm = pieza_(nm('h_medula'), 'Médula ósea (cavidad medular)', 'Bone marrow (medullary cavity)', '#f1c84a')
    rim_m = lambda y, th: np.maximum(ri(y, th) - .38, .2)
    if var != 'fx':
        casco(mm, 0, 0, rim_m, lambda y, th: np.full_like(y, .35), Y0, ytop, W0, TAU - W0, ny=26, nth=48, cf=cfm, rim=(1, 0), nr=4)
    else:
        casco(mm, 0, 0, rim_m, lambda y, th: np.full_like(y, .35), Y0, lambda th: yb(th) - .3, W0, TAU - W0, ny=14, nth=48, cf=cfm, rim=(1, 1), nr=4)
        casco(mm, 0, 0, rim_m, lambda y, th: np.full_like(y, .35), lambda th: yb(th) + gp(th) + .3, ytop, W0, TAU - W0, ny=14, nth=48, cf=cfm, rim=(1, 0), nr=4)
    me = pieza_(nm('h_endostio'), 'Endostio (revestimiento interno)', 'Endosteum (inner lining)', '#e9a5a5', op=.9)
    cfe = mott('#e9a5a5', .06, 5)
    if var != 'fx':
        casco(me, 0, 0, lambda y, th: ri(y, th) - .02, rim_m, Y0, lambda th: ytop(th) + 6, W0, TAU - W0, ny=28, nth=48, cf=cfe, rim=(0, 0))
    else:
        casco(me, 0, 0, lambda y, th: ri(y, th) - .02, rim_m, Y0, lambda th: yb(th) - .2, W0, TAU - W0, ny=14, nth=48, cf=cfe, rim=(0, 0))
        casco(me, 0, 0, lambda y, th: ri(y, th) - .02, rim_m, lambda th: yb(th) + gp(th) + .2, lambda th: ytop(th) + 6, W0, TAU - W0, ny=14, nth=48, cf=cfe, rim=(0, 0))
    # ─ hueso esponjoso de la epífisis: red de trabéculas dentro de la cortical delgada
    ok = lambda a, b: all((math.hypot(p[0], p[2]) < ri_n(p[1], math.atan2(p[0], p[2]), f) - .5 and 15 < p[1] < Y1 - 3.5) for p in (a, b)) and not (lambda q: q[2] > 1.5 and abs(math.atan2(q[0], q[2])) < W0 + .05)((a + b) / 2)
    mt = pieza_(nm('h_esponjoso'), 'Hueso esponjoso (trabéculas)', 'Spongy bone (trabeculae)', '#efe3c4')
    p3, rad, qt = ((.25, .55, .25), .5, .2) if var == 'osp' else ((.55, .92, .55), .95, 0.)
    bars = red_trab(mt, [(-26, 26), (14, 50), (-26, 26)], (5.0, 5.4, 5.0), p3, rad, 5, cf=lambda p: lin('#efe3c4'), quita=qt, ok=ok)
    # ─ periostio (vaina fibrosa; en la fractura está desgarrado) y cartílago articular
    if var == 'nor' or var == 'osp':
        mp = pz_('h_periostio', 'Periostio', 'Periosteum', '#c0765e', [2], i=['nor', 'osteoporosis'], op=.55)
        casco(mp, 0, 0, lambda y, th: ro(y, th) + .65, lambda y, th: ro(y, th) + .08, Y0, lambda th: 11 + 3 * math.sin(2 * th + 1), W0, TAU - W0, ny=20, nth=56, cf=mott('#c0765e', .1, 6), rim=(0, 1))
        mc = pz_('h_cartilago', 'Cartílago articular (hialino)', 'Articular cartilage (hyaline)', '#bfe3ee', [2], i=['nor', 'osteoporosis', 'callo'], op=.8)
        casco(mc, 0, 0, lambda y, th: ro(y, th) + .9, lambda y, th: ro(y, th) - .1, 38, Y1, W0, TAU - W0, ny=10, nth=48, cf=mott('#bfe3ee', .04, 8), rim=(1, 0))
    else:
        mp = pz_('h_periostio_fx', 'Periostio (desgarrado en la fractura)', 'Periosteum (torn at the fracture)', '#c0765e', [2], i=ivar, op=.55)
        cfp = mott('#c0765e', .1, 6)
        casco(mp, 0, 0, lambda y, th: ro(y, th) + .65, lambda y, th: ro(y, th) + .08, Y0, lambda th: yb(th) - 3.5 - 1.4 * math.sin(3 * th), W0, TAU - W0, ny=14, nth=56, cf=cfp, rim=(0, 1))
        casco(mp, 0, 0, lambda y, th: ro(y, th) + .65, lambda y, th: ro(y, th) + .08, lambda th: yb(th) + gp(th) + 3.5 + 1.2 * math.sin(2 * th), 11 + 3, W0, TAU - W0, ny=8, nth=56, cf=cfp, rim=(1, 0))
        # callo en tres fases (hematoma → callo blando → callo duro), según la secuencia de GRA pág. PDF 42
        ym = -17.0
        for nomc, es, en, col, A, w_ in (('f_hematoma', 'Hematoma de la fractura', 'Fracture haematoma', '#7a1c1c', 2.0, 0), ('f_blando', 'Callo blando (matriz gelatinosa)', 'Soft callus (gelatinous matrix)', '#a9c7c4', 5.2, 1),
                                         ('f_duro', 'Callo óseo (hueso nuevo)', 'Bony callus (new bone)', '#ddd0a8', 4.4, 2)):
            mcl = pz_(nomc, es, en, col, [2], i=ivar, op=1.0); mcl.cur = lin(col)
            ext = lambda y, th, A=A: ro(y, th) + A * np.exp(-((y - ym) / 8.5) ** 2) * (1 + .12 * np.sin(5 * th + 2 * y * .4))
            cfc = mott(col, .09 if w_ else .14, 20 + w_)
            casco(mcl, 0, 0, ext, lambda y, th: ro(y, th) - .35, ym - 17, ym + 15, W0, TAU - W0, ny=24, nth=56, cf=cfc, rim=(0, 0))
            casco(mcl, 0, 0, lambda y, th: ri(y, th) - .2, lambda y, th: np.full_like(y, .4), lambda th: yb(th) - .6, lambda th: yb(th) + gp(th) + .6, W0, TAU - W0, ny=6, nth=48, cf=cfc, rim=(1, 1), nr=4)
            PZ[nomc]['meta']['w'] = w_
    # puntos de anclaje de los rótulos
    P = lambda th, r, y: (r * math.sin(th), y, r * math.cos(th))
    anc = dict(compacto=P(W0, (ro_n(-24, W0) + ri_n(-24, W0, f)) / 2, -24), medula=P(W0, 6.0, -12), endostio=P(W0, ri_n(-6, W0, f) - .18, -6), periostio=P(1.45, ro_n(-26, 1.45) + .4, -26),
               cartilago=P(1.3, ro_n(47, 1.3) + .5, 47), esponjoso=None)
    if bars:
        b = max(bars, key=lambda bb: (bb[0][2] + bb[1][2]) * .3 + (bb[0][1] + bb[1][1]) * .1 - abs((bb[0][0] + bb[1][0]) / 2) * .05); anc['esponjoso'] = tuple(((b[0] + b[1]) / 2).tolist())
    else: anc['esponjoso'] = P(1.2, 10, 30)
    return anc

def esponjoso_bloque(var, pz_, cal):
    """Paso 6: bloque de hueso esponjoso (trabéculas con nudos engrosados, orientadas sobre todo en vertical, la dirección de la carga); osteoporosis: más finas y menos conectadas."""
    osp = var == 'osp'; sfx = '_osp' if osp else ''
    m = pz_('t_trab' + sfx, 'Trabéculas del hueso esponjoso' + (' (osteoporosis)' if osp else ''), 'Trabeculae of spongy bone' + (' (osteoporosis)' if osp else ''), '#efe3c4', [6], i=['osteoporosis'] if osp else ['nor', 'callo'])
    p3, rad, qt = ((.22, .5, .22), .5, .22) if osp else ((.6, .94, .6), 1.0, 0.)
    bars = red_trab(m, [(-30, 30), (-24, 24), (-22, 22)], (6.6, 7.0, 6.6), p3, rad, 9, cf=lambda p: lin('#efe3c4' if (p[0] + p[2]) % 8 > 3.4 else '#e4d4ae'), quita=qt, jit=.42)
    # cortical delgada que cubre el bloque por arriba (borde del hueso)
    n = 40; X, Z = np.meshgrid(np.linspace(-33, 33, n), np.linspace(-25, 25, 30), indexing='ij')
    mc = pz_('t_cortical', 'Cortical delgada', 'Thin cortex', '#e6d9b8', [6], i=None)
    H = 25.6 + .5 * np.sin(X * .21 + Z * .13) + .35 * np.sin(Z * .4)
    relieve(mc, X, Z, H, cf=LIN('#e6d9b8'), base=H.min() - 1.4)
    sel = max(bars, key=lambda b: (b[0][2] + b[1][2]) * .5 + (b[0][1] + b[1][1]) * .05 - abs(b[0][0] + b[1][0]) * .05)
    sel2 = min(bars, key=lambda b: abs((b[0][0] + b[1][0]) / 2 - 10) + abs((b[0][1] + b[1][1]) / 2) + abs((b[0][2] + b[1][2]) / 2 - 20) * 0)
    return dict(trab=tuple(((sel[0] + sel[1]) / 2).tolist()), nudo=tuple(sel2[0].tolist()), cort=(-20., 25.7 + .5 * math.sin(-20 * .21 + 18 * .13) + .35 * math.sin(18 * .4), 18.))
