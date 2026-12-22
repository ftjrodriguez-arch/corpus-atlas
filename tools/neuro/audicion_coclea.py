#!/usr/bin/env python3
"""B12.6 · Cóclea ampliada (esquema NO a escala), sin primitivas.
 u_  cóclea desenrollada: rampas vestibular, media y timpánica, membrana basilar que se ensancha de la base al vértice (PRO p. 152), helicotrema, ventanas oval y redonda, estribo,
     lámina espiral, ganglio espiral y fibras del nervio coclear.
 c_  corte transversal de una vuelta: modiolo, lámina espiral, limbo, membrana de Reissner, membrana basilar, estría vascular, ligamento espiral, ganglio y fibras.
 k_  órgano de Corti: células ciliadas internas (1 hilera) y externas (3 hileras), pilares con el túnel, células de Deiters y de Hensen, lámina reticular, membrana tectoria,
     estereocilios (haces con tres alturas), fibras aferentes (azul) y eferentes (naranja); variante dañada (kd_).
Coordenadas de u_: x = largo (base 0 → vértice 34), y arriba, z = ancho. Coordenadas de c_ y k_: x = radial (modiolo a la izquierda), y arriba, z = a lo largo del conducto."""
import math
import numpy as np
from audicion_base import *

LONG = 34.0
BMA, BMB, BME = 1.8, 10.5, 1.0
def bm_ancho(x): return BMA + BMB * (x / LONG) ** BME          # esquema: ~4 veces más ancha en el vértice (PRO p. 152: «se ensancha de forma progresiva desde la base hasta el vértice»)

def cinta_x(x0, x1, n, ancho_fn, y_fn, nz=9):
    xs = np.linspace(x0, x1, n); G = []
    for x in xs:
        w = ancho_fn(x); zs = np.linspace(-w / 2, w / 2, nz); G.append(np.column_stack([np.full(nz, x), y_fn(x, zs / max(w, 1e-6) * 2), zs]))
    return np.array(G)

def hex_col(a, b, t):
    A, B = np.array(lin(a)), np.array(lin(b)); return A * (1 - t) + B * t

def desenrollada():
    # ── membrana basilar (rejilla densa: la anima el visor) con color de frecuencia y bandas de fibras
    n = 280; nz = 11
    bm = pz('u_basilar', [2], 'Membrana basilar', 'Basilar membrane', '#a78bfa', 'bm', s=[2, 3], op=1.0)
    G = cinta_x(0.2, 33.2, n, lambda x: bm_ancho(x), lambda x, q: .0 * q + .12 * (1 - q ** 2) * .5, nz)
    malla_rejilla(bm, G)
    C = []
    for i in range(n):
        t = i / (n - 1)
        for j in range(nz):
            c = hex_col('#f472b6', '#22d3ee', t ** .9) * (.86 + .16 * math.sin(i * .9 + j * 1.7) * math.sin(i * .21))
            C.append(c)
    bm.C = [np.array(C)]
    # marcas de frecuencia (peines cada 1/8 de la longitud): trazos finos sobre la membrana
    mk = pz('u_marcas', [2], 'Marcas de la tonotopía', 'Tonotopy marks', '#e2e8f0', 'marca', s=[3], op=1.0)
    for k in range(1, 8):
        x = LONG * k / 8; w = bm_ancho(x); P = np.array([[x, .22, -w / 2 - .5], [x, .22, 0], [x, .22, w / 2 + .5]])
        mk.cur = lin('#f8fafc'); tubo(mk, P, .09, 5, rug=.1)
    # ── rampas (cáscaras translúcidas de sección elíptica que se estrecha hacia el vértice)
    xs = np.linspace(0, LONG - 1.0, 60)
    def hv(x): return 2.3 - 1.25 * (x / LONG)                       # semialtura rampa vestibular / timpánica
    def wz(x): return bm_ancho(x) / 2 + .75
    rv = pz('u_rampa_vest', [2], 'Rampa vestibular', 'Scala vestibuli', '#60a5fa', 'rv', s=[1, 2, 3], op=.14)
    P = np.column_stack([xs, np.array([.55 + hv(x) for x in xs]), 0 * xs]); rv.cur = lin('#60a5fa')
    barrido_el(rv, P, wz(xs), hv(xs), ring=20, cap0=False, cap1=False, rug=.02, ejeb=[0, 1, 0])
    rt = pz('u_rampa_timp', [2], 'Rampa timpánica', 'Scala tympani', '#34d399', 'rt', s=[1, 2, 3], op=.14)
    P = np.column_stack([xs, np.array([-hv(x) - .1 for x in xs]), 0 * xs]); rt.cur = lin('#34d399')
    barrido_el(rt, P, wz(xs), hv(xs), ring=20, cap0=False, cap1=False, rug=.02, ejeb=[0, 1, 0])
    rm = pz('u_rampa_media', [2], 'Conducto coclear (rampa media)', 'Cochlear duct (scala media)', '#fbbf24', 'rm', s=[1, 2, 3], op=.16)
    P = np.column_stack([xs[:-3], np.array([.34 for x in xs[:-3]]), 0 * xs[:-3]]); rm.cur = lin('#fbbf24')
    barrido_el(rm, P, np.array([bm_ancho(x) / 2 + .35 for x in xs[:-3]]), np.full(len(P), .34), ring=16, cap0=True, cap1=True, rug=.03, ejeb=[0, 1, 0])
    # anillos finos de las paredes de las rampas: el tubo se lee como tal desde lejos
    ar = pz('u_aros', [2], 'Paredes de las rampas', 'Scalae walls', '#e2e8f0', 'aro', s=[2, 3], op=.6); ar.cur = lin('#e2e8f0')
    aa = np.linspace(0, 2 * math.pi, 28)
    for x in np.arange(2.0, LONG - 1.4, 2.7):
        for yc in (.55 + hv(x), -hv(x) - .1):
            Q = np.column_stack([np.full(len(aa), x), yc + hv(x) * np.sin(aa), wz(x) * np.cos(aa)]); tubo(ar, np.vstack([Q, Q[:1]]), .06, 5, cap0=False, cap1=False)
    # helicotrema: el codo que une las dos rampas en el vértice (la rampa media acaba en fondo de saco)
    hl = pz('u_helicotrema', [2], 'Helicotrema', 'Helicotrema', '#c4b5fd', 'hel', s=[1, 2, 3], op=.35)
    yv, yt, xe = .55 + hv(xs[-1]), -hv(xs[-1]) - .1, xs[-1]
    ang = np.linspace(math.pi / 2, -math.pi / 2, 22); cy = (yv + yt) / 2; Rr = (yv - yt) / 2
    P = np.column_stack([xe + Rr * .55 * np.cos(ang), cy + Rr * np.sin(ang), 0 * ang]); hl.cur = lin('#c4b5fd')
    barrido_el(hl, P, np.full(22, hv(xe)), np.full(22, wz(xe)), ring=18, cap0=False, cap1=False, rug=.02, ejeb=[0, 0, 1])
    # ── ventana oval, platina del estribo y arco; ventana redonda
    yv0 = .55 + hv(0)
    vo = pz('u_ventana_oval', [2], 'Ventana oval', 'Oval window', '#e5e7eb', 'vo', s=[1, 2, 3]); vo.cur = lin('#e5e7eb')
    a = np.linspace(0, 2 * math.pi, 40, endpoint=False); wr = np.column_stack([-.1 + .0 * a, yv0 + (hv(0) + .75) * np.sin(a) * 1.0, (wz(0) + .55) * np.cos(a)])
    tubo(vo, np.vstack([wr, wr[:1]]), .22, 8, cap0=False, cap1=False, rug=.2, ph=2.2)        # ligamento anular
    # estribo: platina que cierra la ventana (se mueve), crura y cabeza
    plat = pz('u_estribo', [2], 'Estribo', 'Stapes', '#e8dcc0', 'est', s=[1, 2, 3], o=(-0.4, yv0, 0.0)); plat.cur = lin('#e8dcc0')
    cuerpo(plat, (0.0, 0.0, 0.0), 1.0, (.34, hv(0) * .98 + .35, wz(0) * .98), nu=26, nv=14, rug=.05, semilla=3)
    for sg in (-1, 1):
        P = smooth_path([(-.2, 0, sg * .9), (-1.4, 0, sg * 1.3), (-2.8, 0, sg * .8), (-3.9, 0, 0)], 14)
        tubo(plat, P, np.linspace(.32, .24, 14), 7, cap0=False, cap1=False, rug=.12, ph=sg)
    cuerpo(plat, (-4.1, 0, 0), .55, (1.1, .8, .9), nu=14, nv=9, rug=.1, semilla=4)
    rw = pz('u_ventana_redonda', [2], 'Ventana redonda', 'Round window', '#fda4af', 'vr', s=[1, 2, 3], op=.8, o=(0.0, -hv(0) - .1, 0.0)); rw.cur = lin('#fda4af')
    cuerpo(rw, (-0.55, 0, 0), 1.0, (.55, hv(0) * .95, wz(0) * .92), nu=24, nv=12, rug=.05, semilla=5)
    # ── lámina espiral ósea, estría vascular, ganglio y fibras
    lm = pz('u_lamina', [2], 'Lámina espiral ósea', 'Osseous spiral lamina', '#e9dfc5', 'lam', s=[2, 3], op=1.0); lm.cur = lin('#e9dfc5')
    xs2 = np.linspace(.5, 29.0, 70); wl = np.array([bm_ancho(x) / 2 + .1 for x in xs2]); G = []
    for x, w in zip(xs2, wl):
        q = np.linspace(0, 1, 5); G.append(np.column_stack([np.full(5, x), .1 - .3 * q + .08 * np.sin(x * 2.2 + q * 4), -(w + q * (2.3 - 1.5 * x / LONG))]))
    malla_rejilla(lm, np.array(G))
    st = pz('u_estria', [2], 'Estría vascular', 'Stria vascularis', '#c2410c', 'est_v', s=[2, 3], op=1.0); st.cur = lin('#c2410c')
    G = []
    for x in np.linspace(.8, 31.5, 70):
        w = bm_ancho(x) / 2; q = np.linspace(0, 1, 5); G.append(np.column_stack([np.full(5, x), .55 + q * .5 + .1 * np.sin(x * 1.7 + q * 5), np.full(5, w + .32)]))
    malla_rejilla(st, np.array(G))
    gg = pz('u_ganglio', [2], 'Ganglio espiral', 'Spiral ganglion', '#93c5fd', 'gan', s=[2, 3], op=1.0); gg.cur = lin('#93c5fd')
    rr = np.random.default_rng(31)
    for k in range(34):
        x = 1.5 + k * .9 + rr.normal(0, .12); w = bm_ancho(x) / 2 + 2.6 + (.0 if k % 2 else .45)
        cuerpo(gg, (x, -.35 + rr.normal(0, .12), -(w + 0.2 * rr.normal())), .5, (1.1, .9, 1.0), nu=10, nv=7, rug=.1, semilla=40 + k)
    nv = pz('u_nervio', [2], 'Fibras del nervio coclear', 'Cochlear nerve fibres', '#60a5fa', 'nco', s=[2, 3], op=1.0); nv.cur = lin('#60a5fa')
    for k in range(24):
        x0 = 1.0 + k * 1.3; w0 = bm_ancho(x0) / 2 + .5; wg = bm_ancho(x0) / 2 + 2.7
        zlane = -(wg + 1.0 + .22 * (k % 6) + rr.normal(0, .04)); ylane = -.35 + .22 * ((k // 6) % 3) - .2
        P = smooth_path([(x0, .0, -w0), (x0 - .3, -.2, -(w0 + wg) / 2), (x0 - .8, ylane, zlane), (x0 - 2.5 - k * .25, ylane, zlane * .75), (-6.5, ylane * .6 - 1.2 + k * .01, zlane * .35 - 1.0)], 22)
        tubo(nv, P, .16 + .02 * (k % 3), 6, cap0=False, cap1=True, rug=.1, ph=k)
    return dict(hv=hv, wz=wz)

# ──────────────────── corte transversal y órgano de Corti ────────────────────
ZL = 8.0     # medio largo (z) de la rebanada
def contorno(pts, n=64): return cerrada(pts, n)

def hairy(m, base, tip, n, r0, r1, rings=6, sep=.0):
    P = np.linspace(base, tip, rings); R = np.linspace(r0, r1, rings); tubo(m, P, R, 5, cap0=False, cap1=True, rug=.0)

def seccion():
    V = [3]                                   # la vista 2 la usa para el corte; el órgano de Corti usa los mismos ejes
    def PZ_(n, es, en, col, rol, s=None, op=1.0, o=(0., 0., 0.), i=None): return pz(n, [2], es, en, col, rol, s=s, op=op, o=o, i=i)
    # hueso: modiolo y pared lateral (con ligamento espiral)
    c = PZ_('c_hueso', 'Modiolo y pared ósea', 'Modiolus and bony wall', '#e9dfc5', 'hue', s=[4, 5], op=.55); c.cur = lin('#e9dfc5')
    prisma(c, contorno([(-34, -14), (-24, -17), (-11, -9), (-10, 9), (-26, 26), (-36, 8)], 70), -ZL, ZL, 7, rug=.01, ease=.04)
    c2 = PZ_('c_pared', 'Ligamento espiral y pared lateral', 'Spiral ligament and lateral wall', '#d6a7a0', 'lig', s=[4, 5], op=.9); c2.cur = lin('#d6a7a0')
    prisma(c2, contorno([(23.2, -1.2), (26, -2.6), (32, 4), (32, 25), (26, 27.5), (23.4, 17.5), (24.4, 7), (24.5, 1.2)], 60), -ZL, ZL, 7, rug=.01, ease=.04)
    es = PZ_('c_estria', 'Estría vascular', 'Stria vascularis', '#c2410c', 'est_v', s=[4, 5]); es.cur = lin('#c2410c')
    prisma(es, contorno([(22.5, 3.5), (23.4, 3.0), (23.6, 11), (22.7, 12.3), (22.2, 8)], 28), -ZL, ZL, 7, rug=.05, ease=.04)
    # lámina espiral ósea y limbo
    la = PZ_('c_lamina', 'Lámina espiral ósea', 'Osseous spiral lamina', '#f3ead2', 'lam', s=[4, 5]); la.cur = lin('#f3ead2')
    prisma(la, contorno([(-13, -1.1), (-6, -1.0), (-3.0, -.55), (-3.0, .55), (-6, .8), (-13, 1.1)], 40), -ZL, ZL, 7, rug=.01, ease=.04)
    lb = PZ_('c_limbo', 'Limbo espiral', 'Spiral limbus', '#e8c8b8', 'limbo', s=[4, 5]); lb.cur = lin('#e8c8b8')
    prisma(lb, contorno([(-8, .5), (-3.2, .5), (-.8, 1.5), (.3, 3.6), (.3, 5.2), (-.6, 6.6), (-3.5, 7.0), (-8, 6.2)], 60), -ZL, ZL, 8, rug=.04, ease=.04)
    # membranas: Reissner y basilar (láminas finas, la basilar la anima el visor)
    re = PZ_('c_reissner', 'Membrana de Reissner (vestibular)', 'Reissner (vestibular) membrane', '#fde68a', 'reis', s=[4, 5], op=.7); re.cur = lin('#fde68a')
    malla_rejilla(re, np.array([[(x, 6.9 + (x + .5) * .43 + .12 * math.sin(x * .8), z) for z in np.linspace(-ZL, ZL, 9)] for x in np.linspace(-.5, 23.0, 30)]))
    bm = PZ_('c_basilar', 'Membrana basilar', 'Basilar membrane', '#a78bfa', 'bm', s=[4, 5], o=(-3.0, 0.0, 0.0)); bm.cur = lin('#a78bfa')
    G = np.array([[(x, .1 * math.sin(x * .3) - .25 * (1 - ((x - 10) / 14) ** 2) * 0 + .0, z) for z in np.linspace(-ZL, ZL, 17)] for x in np.linspace(-3.0, 23.4, 90)])
    malla_rejilla(bm, G); bm.recolor(lambda p: tuple(np.array(lin('#a78bfa')) * (.85 + .2 * math.sin(p[0] * 2.3) * math.sin(p[2] * .7 + 1))))
    gb = pz('c_basilar_g', [2], 'Membrana basilar (espesor)', 'Basilar membrane (thickness)', '#8b5cf6', 'bm', s=[4, 5], o=(-3.0, 0.0, 0.0)); gb.cur = lin('#8b5cf6')
    malla_rejilla(gb, G + np.array([0, -.35, 0]));
    # luces de las rampas (translúcidas)
    rv = PZ_('c_rampa_vest', 'Rampa vestibular (perilinfa)', 'Scala vestibuli (perilymph)', '#60a5fa', 'rv', s=[4], op=.16); rv.cur = lin('#60a5fa')
    prisma(rv, contorno([(-8, 7.2), (-.3, 7.1), (23.0, 17.3), (22.6, 24.5), (12, 26.5), (-4, 24.6), (-9, 17)], 70), -ZL + .4, ZL - .4, 6, rug=.0, ease=.05)
    rt = PZ_('c_rampa_timp', 'Rampa timpánica (perilinfa)', 'Scala tympani (perilymph)', '#34d399', 'rt', s=[4], op=.16); rt.cur = lin('#34d399')
    prisma(rt, contorno([(-10, -1.4), (-3.5, -.9), (23.0, -.5), (24.2, -2.2), (20, -10), (8, -16), (-6, -14)], 60), -ZL + .4, ZL - .4, 6, rug=.0, ease=.05)
    rm = PZ_('c_media', 'Conducto coclear (endolinfa)', 'Cochlear duct (endolymph)', '#fbbf24', 'rm', s=[4], op=.20); rm.cur = lin('#fbbf24')
    prisma(rm, contorno([(-3.0, .7), (.3, 5.2), (.3, 6.8), (22.8, 16.8), (22.8, 3.0), (23.2, .7)], 50), -ZL + .4, ZL - .4, 6, rug=.0, ease=.05)
    # ganglio espiral y nervio (en el modiolo)
    rr = np.random.default_rng(77)
    gg = PZ_('c_ganglio', 'Ganglio espiral', 'Spiral ganglion', '#93c5fd', 'gan', s=[4, 5]); gg.cur = lin('#93c5fd')
    for k in range(30):
        z = -ZL + .9 + (k % 10) * 1.6 + rr.normal(0, .15); x = -19.5 + (k // 10) * 2.4 + rr.normal(0, .3); y = .4 + rr.normal(0, .8) + (k % 3 - 1) * 1.1
        cuerpo(gg, (x, y, z), .95, (1.1, 1.0, .9), nu=12, nv=8, rug=.1, semilla=100 + k)
    nv = PZ_('c_nervio', 'Fibras del nervio coclear', 'Cochlear nerve fibres', '#60a5fa', 'nco', s=[4, 5]); nv.cur = lin('#60a5fa')
    for k in range(18):
        z0 = -ZL + .8 + (k % 9) * 1.8; P = smooth_path([(-22 - 3 * (k // 9), .4 + (k % 3) * .6, z0), (-27, .4 + (k % 4) * .8, z0 * .6), (-31, 1 + (k % 5) * .5, z0 * .22)], 10)
        tubo(nv, P, .42, 6, cap0=False, cap1=True, rug=.1, ph=k)
    return {}

def corti():
    def K(n, es, en, col, rol, s=(5,), op=1.0, o=(0., 0., 0.), i=None): return pz(n, [2], es, en, col, rol, s=list(s), op=op, o=o, i=i)
    S = [4, 5]
    Z_ihc = np.linspace(-6.0, 6.0, 5); Z_ohc = np.linspace(-6.3, 6.3, 6); rr = np.random.default_rng(5)
    XI = 1.9; XO = [10.1, 12.9, 15.7]; YB = .6; YT = 7.7           # base y lámina reticular
    # lámina reticular (techo de las células) y cuerpo de células de sostén
    rl = K('k_reticular', 'Lámina reticular', 'Reticular lamina', '#d8b4fe', 'ret', s=S, o=(-3.0, YT, 0.0)); rl.cur = lin('#d8b4fe')
    malla_rejilla(rl, np.array([[(x, YT + .1 * math.sin(x * .9) + (.0 if x < 6.9 or x > 8.7 else .15), z) for z in np.linspace(-ZL, ZL, 17)] for x in np.linspace(.7, 17.4, 40)]))
    # base del órgano: células de sostén (Deiters, Hensen, bordes), todos van con la membrana basilar
    dei = K('k_deiters', 'Células de Deiters (sostén de las externas)', 'Deiters\' cells (support of the outer cells)', '#e9d5ff', 'dei', s=S, o=(-3.0, 0.0, 0.0)); dei.cur = lin('#e9d5ff')
    for r_, X in enumerate(XO):
        for k, z in enumerate(Z_ohc):
            zz = z + (1.35 if r_ % 2 else 0) * .0
            cuerpo(dei, (X, YB + .75, zz), .85, (1.1, 1.35, 1.0), nu=12, nv=8, rug=.08, semilla=200 + r_ * 10 + k)
    hen = K('k_hensen', 'Células de Hensen y de Claudius', 'Hensen\'s and Claudius\' cells', '#f5d0fe', 'hen', s=S, o=(-3.0, 0.0, 0.0)); hen.cur = lin('#f5d0fe')
    for k, z in enumerate(np.linspace(-6.8, 6.8, 8)):
        for q, X in enumerate((18.2, 20.0, 21.8)):
            h = [5.2, 3.4, 1.9][q]
            P = np.array([[X, YB, z], [X + .05, YB + h * .5, z], [X - .05, YB + h, z]]); tubo(hen, P, [.85, .95, .75], 8, cap0=False, cap1=True, rug=.08, ph=k + q)
    pi = K('k_pilares', 'Pilares interno y externo (túnel de Corti)', 'Inner and outer pillars (tunnel of Corti)', '#f0abfc', 'pil', s=S, o=(-3.0, 0.0, 0.0)); pi.cur = lin('#f0abfc')
    for k, z in enumerate(np.linspace(-6.4, 6.4, 9)):
        tubo(pi, smooth_path([(3.5, YB, z), (4.2, 3.3, z + .1), (5.5, 7.5, z)], 12), np.array([.75, .52, .62]).repeat(4), 8, cap0=True, cap1=True, rug=.08, ph=k)
        tubo(pi, smooth_path([(9.0, YB, z + .35), (7.8, 3.7, z + .25), (6.3, 7.5, z + .3)], 12), np.array([.85, .5, .6]).repeat(4), 8, cap0=True, cap1=True, rug=.08, ph=k + 3)
    # células ciliadas internas (flask) y externas (cilíndricas con núcleo)
    ih = K('k_ihc', 'Células ciliadas internas', 'Inner hair cells', '#fb7185', 'ihc', s=S, o=(-3.0, 0.0, 0.0)); ih.cur = lin('#fb7185')
    for k, z in enumerate(Z_ihc):
        P = np.array([[XI + .2, YB + .6, z], [XI + .1, 2.7, z], [XI, 5.0, z], [XI, YT - .3, z]]); P = smooth_path(P, 12)
        barrido_el(ih, P, np.interp(np.linspace(0, 1, 12), [0, .35, .7, 1], [.5, 1.25, .85, .75]), np.interp(np.linspace(0, 1, 12), [0, .35, .7, 1], [.55, 1.15, .9, .8]), ring=14, rug=.05, ph=k, cap0=True, cap1=True)
    nu = K('k_nucleos', 'Núcleos celulares', 'Cell nuclei', '#4c1d95', 'nuc', s=S, o=(-3.0, 0.0, 0.0)); nu.cur = lin('#4c1d95')
    for k, z in enumerate(Z_ihc): cuerpo(nu, (XI + .1, 2.6, z), .78, (.9, 1.1, .9), nu=10, nv=7, rug=.06, semilla=300 + k)
    oh = {}
    for r_, X in enumerate(XO):
        oh[r_] = K('k_ohc%d' % (r_ + 1), 'Células ciliadas externas (hilera %d)' % (r_ + 1), 'Outer hair cells (row %d)' % (r_ + 1), '#f43f5e', 'ohc', s=S, o=(-3.0, 0.0, 0.0)); oh[r_].cur = lin('#f43f5e')
        yb = YB + 1.5; ln = [5.4, 5.9, 6.4][r_]
        for k, z in enumerate(Z_ohc):
            zz = z
            P = np.array([[X, yb, zz], [X, yb + ln * .5, zz], [X, YT - .1 + [0, 0, .0][r_], zz]]); P = smooth_path(P, 10)
            rr_ = np.interp(np.linspace(0, 1, 10), [0, .15, .3, .6, 1], [.46, .6, .66, .6, .54]); barrido_el(oh[r_], P, rr_, rr_, ring=12, rug=.07, ph=k + r_, cap0=True, cap1=True)
            oh[r_].cur = lin('#4c1d95'); cuerpo(oh[r_], (X, yb + ln * .24, zz), .7, (.95, 1.5, .95), nu=10, nv=7, rug=.05, semilla=400 + r_ * 10 + k); oh[r_].cur = lin('#f43f5e')
    # estereocilios: tres filas por célula (alturas decrecientes), recta en las internas y en V en las externas
    ci = K('k_cilios_ihc', 'Estereocilios de las internas', 'Stereocilia of the inner cells', '#fda4af', 'cil', s=S, o=(XI, YT, 0.0)); ci.cur = lin('#fda4af')
    for k, z in enumerate(Z_ihc):
        for fila, (dx, h) in enumerate(((.55, 2.6), (.0, 2.0), (-.55, 1.5))):
            for q in range(5):
                zz = z + (q - 2) * .26; hairy(ci, (XI + dx, YT, zz), (XI + dx + .05 * (fila - 1), YT + h, zz), 5, .09, .07, 5)
    co = []
    for r_, X in enumerate(XO):
        c = K('k_cilios_ohc%d' % (r_ + 1), 'Estereocilios de las externas (hilera %d)' % (r_ + 1), 'Stereocilia of the outer cells (row %d)' % (r_ + 1), '#fda4af', 'cil', s=S, o=(X, YT, 0.0)); c.cur = lin('#fda4af'); co.append(c)
        for k, z in enumerate(Z_ohc):
            for fila, h in enumerate((2.5, 1.9, 1.3)):
                for q in range(6):
                    a = -.9 + q * .36; dx = fila * .3 * .0 + .0
                    px = -.5 * abs(math.sin(a)) * (fila + 1) * .4
                    hairy(c, (X + px, YT, z + math.sin(a) * .5), (X + px, YT + h, z + math.sin(a) * .5), 5, .08, .06, 5)
    # membrana tectoria
    te = K('k_tectoria', 'Membrana tectoria', 'Tectorial membrane', '#e2e8f0', 'tec', s=S, op=.62, o=(-2.0, 5.0, 0.0)); te.cur = lin('#e2e8f0')
    prisma(te, contorno([(-2.4, 5.2), (-.2, 8.6), (3.0, 11.2), (9.0, 11.6), (15.5, 10.9), (19.0, 9.3), (19.3, 8.6), (14.5, 9.2), (6.0, 9.2), (2.6, 8.4), (.5, 6.1)], 80), -ZL, ZL, 8, rug=.025, ease=.03)
    te.recolor(lambda p: tuple(np.array(lin('#e2e8f0')) * (.82 + .2 * math.sin(p[0] * 1.1 + p[2] * 3.0) * math.sin(p[1] * 2.4))))
    # fibras: aferentes tipo I (a las internas), tipo II (a las externas) y eferentes
    fa = K('k_aferentes', 'Fibras aferentes (hacia el ganglio)', 'Afferent fibres (to the ganglion)', '#3b82f6', 'af', s=S, o=(0., 0., 0.)); fa.cur = lin('#3b82f6')
    for k, z in enumerate(Z_ihc):
        for q in (-.35, .35):
            tubo(fa, smooth_path([(-12.5, .1, z + q * 2), (-7.5, .3, z + q), (-3.2, .2, z + q * .5), (XI - .3, 1.0, z + q * .3), (XI, 1.9, z + q * .2)], 16), .11, 6, cap0=False, cap1=True, rug=.1, ph=k)
    for r_, X in enumerate(XO[:3]):
        for k, z in enumerate(Z_ohc):
            if (k + r_) % 2: continue
            tubo(fa, smooth_path([(-12.5, -.2, z), (-4.0, -.4, z), (4.0, .2, z - .2), (X - 1.2, .9, z), (X, YB + 1.4, z)], 22), .08, 5, cap0=False, cap1=True, rug=.1, ph=k + 7)
    fe = K('k_eferentes', 'Fibras eferentes (desde la oliva superior)', 'Efferent fibres (from the superior olive)', '#f59e0b', 'ef', s=S, o=(0., 0., 0.)); fe.cur = lin('#f59e0b')
    for r_, X in enumerate(XO[:3]):
        for k, z in enumerate(Z_ohc):
            if (k + r_) % 2 == 0: continue
            tubo(fe, smooth_path([(-12.5, .6, z + .3), (-4.0, .7, z + .3), (6.0, 1.9, z + .1), (X - .9, 1.2, z + .1), (X - .1, YB + 1.6, z)], 22), .09, 5, cap0=False, cap1=True, rug=.1, ph=k + 11)
    # variante dañada (neurosensorial): faltan células externas y los haces están aplanados y fusionados
    d1 = K('kd_ohc', 'Células ciliadas externas (dañadas: faltan)', 'Outer hair cells (damaged: missing)', '#fb7185', 'ohc', s=[2], op=1.0, o=(-3.0, 0.0, 0.0), i=['dano']); d1.cur = lin('#9ca3af')
    for r_, X in enumerate(XO):
        for k, z in enumerate(Z_ohc):
            if (k + r_) % 3 != 0:
                continue
            P = smooth_path(np.array([[X, YB + 1.5, z], [X, YB + 2.6, z], [X + .05, YB + 3.4, z]]), 8)
            barrido_el(d1, P, np.linspace(.62, .5, 8), np.linspace(.62, .5, 8), ring=10, rug=.14, ph=k + r_, cap0=True, cap1=True)
    d2 = K('kd_cilios', 'Estereocilios fusionados y aplanados', 'Fused, flattened stereocilia', '#6b7280', 'cil', s=[2], o=(XO[1], YT, 0.0), i=['dano']); d2.cur = lin('#6b7280')
    for r_, X in enumerate(XO):
        for k, z in enumerate(Z_ohc):
            if (k + r_) % 3 != 0: continue
            tubo(d2, np.array([[X, YT, z], [X + .55, YT + .35, z], [X + 1.2, YT + .45, z]]), np.array([.28, .24, .14]), 6, cap0=False, cap1=True, rug=.2, ph=k)
    return dict(XI=XI, XO=XO, YB=YB, YT=YT)
