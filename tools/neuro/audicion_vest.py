#!/usr/bin/env python3
"""B12.6 · Laberinto vestibular ampliado (esquema NO a escala), sin primitivas.
 l_  laberinto membranoso del lado derecho: utrículo, sáculo, tres conductos semicirculares con su ampolla, crestas y cúpulas, máculas con la membrana otolítica y sus otoconias,
     conducto y saco endolinfáticos, conducto utriculosacular y reuniens, trozo del conducto coclear, nervio vestibular con sus ganglios. Los tres conductos salen del ajuste (círculo en su plano)
     de los conductos del atlas (oído NIH 3D 3DPX-002432), por tanto conservan su orientación medida; escala ×S alrededor del centro del vestíbulo.
 s_  detalle sensorial: cresta ampular (células tipo I y II con cálices, haces de estereocilios con un cinocilio largo, cúpula) y mácula (epitelio, haces, capa gelatinosa y otoconias).
 t_  clínica: neurinoma (schwannoma vestibular) sobre el nervio y nervio facial vecino.
Sistema del laberinto: el del atlas (x lateral = −x en el lado derecho, y arriba, z hacia delante), origen en el centro del vestíbulo."""
import math
import numpy as np
from audicion_base import *

S = 3.5
CAN = {'a': ('h46', 'Conducto semicircular anterior', 'Anterior semicircular canal'), 'p': ('h48', 'Conducto semicircular posterior', 'Posterior semicircular canal'),
       'l': ('h50', 'Conducto semicircular lateral', 'Lateral semicircular canal')}

def ajuste_circulo(V):
    c = V.mean(0); U, Sg, Vt = np.linalg.svd(V - c, full_matrices=False); n = Vt[2]; e1, e2 = Vt[0], Vt[1]
    q = np.column_stack([(V - c) @ e1, (V - c) @ e2]); A = np.column_stack([2 * q[:, 0], 2 * q[:, 1], np.ones(len(q))]); b = (q ** 2).sum(1)
    sol = np.linalg.lstsq(A, b, rcond=None)[0]; c2 = c + sol[0] * e1 + sol[1] * e2; R = math.sqrt(max(sol[2] + sol[0] ** 2 + sol[1] ** 2, 1))
    return c2, n, R

def bump(s, a, b, ancho): return np.exp(-((s - (a + b) / 2) / ((b - a) / 2 + ancho)) ** 6)

def laberinto(A, E0):
    """Devuelve la geometría del laberinto y la deja registrada en las piezas."""
    V0 = A['n3283'][0].mean(0)
    cal = {}
    for k, (id_, es, en) in CAN.items():
        c, n, R = ajuste_circulo(A[id_][0]); cal[k] = dict(c=(c - V0) * S, n=n, R=R * S)
    U0 = np.array([0.0, 2.2, -1.0])                                       # centro del utrículo (esquema)
    ut = pz('l_utriculo', [3], 'Utrículo', 'Utricle', '#c4b5fd', 'utr', s=[2, 3, 4], op=.34); ut.cur = lin('#c4b5fd')
    cuerpo(ut, U0, 1.0, (3.6, 3.0, 6.6), nu=36, nv=24, rug=.04, semilla=11)
    sa = pz('l_saculo', [3], 'Sáculo', 'Saccule', '#a5b4fc', 'sac', s=[2, 3, 4], op=.34); sa.cur = lin('#a5b4fc')
    SC_ = U0 + np.array([3.4, -6.6, 5.2]); cuerpo(sa, SC_, 1.0, (2.5, 4.4, 3.3), nu=30, nv=20, rug=.05, semilla=12)
    out = dict(canales={}, U0=U0, S=SC_)
    for k, (id_, es, en) in CAN.items():
        d = cal[k]; c, n, R = d['c'], d['n'], d['R']
        # base del plano: e1 hacia el punto del círculo más próximo al utrículo
        r0 = U0 - c; r0 = r0 - n * (r0 @ n); e1 = nrm(r0); e2 = np.cross(n, e1)
        Jr = c + e1 * R; delta = .30
        ph = np.linspace(delta, 2 * math.pi - delta, 74)
        P = c + R * (np.outer(np.cos(ph), e1) + np.outer(np.sin(ph), e2))
        # extremo ampular: anterior (z+) en el anterior y el lateral; inferior (y−) en el posterior
        sc = (P[0, 2] - P[-1, 2]) if k in 'al' else (P[-1, 1] - P[0, 1])
        if sc < 0: P = P[::-1]; ph = ph[::-1]
        # tramos que entran en el utrículo
        a0 = U0 + (P[0] - U0) * .45; a1 = U0 + (P[-1] - U0) * .45
        path = np.vstack([a0, (a0 + P[0]) / 2, P, (a1 + P[-1]) / 2, a1]); path = smooth_path(path, 110)
        s = np.linspace(0, 1, len(path)); rt = 1.05 + .0 * s; ra = 1.05 + 1.35 * bump(s, .06, .20, .03)          # ampolla (ensanchamiento) en el extremo ampular
        m = pz('l_canal_' + k, [3], es, en, '#93c5fd', 'can_' + k, s=[2, 3, 4], op=.38); m.cur = lin('#93c5fd')
        barrido_el(m, path, ra, ra, ring=18, cap0=True, cap1=True, rug=.025, ph=ord(k), ejeb=n)
        # cresta y cúpula: en la ampolla, sobre la pared externa del círculo
        ia = int(len(path) * .13); Pa = path[ia]; T = nrm(path[ia + 2] - path[ia - 2]); rad = nrm(Pa - c); rad = nrm(rad - T * (rad @ T))
        fl = rad; piv = Pa + fl * ra[ia] * .86; ha = ra[ia] * 1.55
        cr = pz('l_cresta_' + k, [3], 'Cresta ampular', 'Ampullary crista', '#d8b4fe', 'cr_' + k, s=[2, 3, 4], o=piv); cr.cur = lin('#d8b4fe')
        cuerpo(cr, piv - fl * .1, 1.0, (.9, 1.3, .7), nu=16, nv=10, rug=.06, semilla=60 + ord(k), rot=np.column_stack([T, n, -fl]))
        cu = pz('l_cupula_' + k, [3], 'Cúpula', 'Cupula', '#fef3c7', 'cu_' + k, s=[2, 3, 4], op=.78, o=piv); cu.cur = lin('#fef3c7')
        cuerpo(cu, piv - fl * ha * .5, 1.0, (.55, ra[ia] * .95, ha * .5), nu=22, nv=14, rug=.03, semilla=70 + ord(k), rot=np.column_stack([T, n, -fl]))
        mid = len(path) // 2; sdir = 1 if (path[mid + 2] - path[mid - 2]) @ np.cross(n, path[mid] - c) >= 0 else -1
        out['canales'][k] = dict(dir=sdir, path=path, n=n, c=c, R=R, ia=ia, piv=piv, T=T, f=fl, ha=ha, ra=float(ra[ia]))
    # conductos que unen: utriculosacular, reuniens, endolinfático
    for nm, es, en, pts, r in (('l_ducto_us', 'Conducto utriculosacular', 'Utriculosaccular duct', [U0 + [1.5, -2.2, 2.4], SC_ + [-.8, 2.8, -1.4]], .55),
                               ('l_ducto_endo', 'Conducto endolinfático', 'Endolymphatic duct', [U0 + [1.4, -1.8, 2.8], U0 + [5.0, 1.0, -8.0], U0 + [8.5, 4.2, -17.0]], .5)):
        m = pz(nm, [3], es, en, '#fcd34d', 'duc', s=[2, 3, 4], op=.5); m.cur = lin('#fcd34d'); P = smooth_path(pts, 14); tubo(m, P, r, 8, cap0=False, cap1=False, rug=.05)
    sc_ = pz('l_saco_endo', [3], 'Saco endolinfático', 'Endolymphatic sac', '#fcd34d', 'saco', s=[2, 3, 4], op=.55); sc_.cur = lin('#fcd34d')
    cuerpo(sc_, U0 + [9.2, 5.0, -19.5], 1.0, (1.4, 2.6, 3.4), nu=20, nv=14, rug=.1, semilla=14, rot=np.column_stack(nrm(np.array([[.3, .2, -1.], [0, 1, 0.], [1, 0, .3]])).T))
    # conducto coclear (trozo de espiral, 2 vueltas y media recogidas) desde el sáculo (ductus reuniens)
    ncc = 90; t = np.linspace(0, 2.5 * 2 * math.pi, ncc); rr = 6.4 * (1 - .55 * t / t[-1]); base = SC_ + np.array([6.0, -4.2, 6.0])
    ax = nrm(np.array([-.33, -.05, .94])); u = nrm(np.cross(ax, [0, 1, 0])); w = np.cross(ax, u)
    Pc = base + np.outer(np.cos(t) * rr, u) + np.outer(np.sin(t) * rr, w) + np.outer(t / t[-1] * 8.0, ax)
    Pc = np.vstack([SC_ + [1.8, -3.0, 2.4], smooth_path([SC_ + [2.6, -4.2, 3.4], base + u * rr[0]], 6), Pc])
    cc = pz('l_conducto_coclear', [3], 'Conducto coclear (continúa en la cóclea)', 'Cochlear duct (continues in the cochlea)', '#fbbf24', 'ccoc', s=[2, 3, 4], op=.5); cc.cur = lin('#fbbf24')
    Rr = np.concatenate([[.5] * 7, np.linspace(1.1, .6, len(Pc) - 7)]); tubo(cc, Pc, Rr, 12, cap0=False, cap1=True, rug=.04)
    out['coc_axis'] = ax
    # máculas con membrana otolítica y otoconias
    rr_ = np.random.default_rng(9)
    for nm, es, en, cen, nor, ax1, rad, key in (('u', 'Mácula del utrículo', 'Utricular macula', U0 + [-.3, -2.45, 1.2], np.array([0., 1, 0]), np.array([1., 0, 0]), (3.0, 4.6), 'mu'),
                                                ('s', 'Mácula del sáculo', 'Saccular macula', SC_ + [-2.3, -.3, .2], np.array([-1., 0, 0]), np.array([0., 0, 1]), (3.4, 2.4), 'ms')):
        nor = nrm(nor); a1 = nrm(ax1 - nor * (ax1 @ nor)); a2 = np.cross(nor, a1)
        ma = pz('l_mac_' + nm, [3], es, en, '#d8b4fe', key, s=[3, 4], o=cen); ma.cur = lin('#d8b4fe')
        def disco(h0, h1, esc=1.0, nn=15):
            G = np.zeros((nn, nn, 3))
            for i_, u_ in enumerate(np.linspace(-1, 1, nn)):
                for j_, v_ in enumerate(np.linspace(-1, 1, nn)):
                    r_ = math.hypot(u_, v_); k_ = 1.0 / r_ if r_ > 1 else 1.0; uu, vv = u_ * k_, v_ * k_; rc = min(r_, 1.0)
                    G[i_, j_] = cen + nor * (h0 + h1 * max(0.0, 1 - rc ** 2) ** .6) + a1 * uu * rad[0] * esc + a2 * vv * rad[1] * esc
            return G
        malla_rejilla(ma, disco(.0, .35))
        ge = pz('l_gel_' + nm, [3], 'Membrana otolítica', 'Otolithic membrane', '#fde68a', 'gel_' + nm, s=[3, 4], op=.42, o=cen); ge.cur = lin('#fde68a')
        malla_rejilla(ge, disco(.55, .9, .98))
        ot = pz('l_otoconias_' + nm, [3], 'Otoconias (estatolitos)', 'Otoconia (statoliths)', '#f8fafc', 'oto_' + nm, s=[3, 4], o=cen); ot.cur = lin('#f1f5f9')
        for k_ in range(320):
            r_ = math.sqrt(rr_.uniform(0, 1)) * .97; a_ = rr_.uniform(0, 6.283); u_, v_ = r_ * math.cos(a_), r_ * math.sin(a_)
            h = .55 + .9 * max(0, 1 - r_ ** 2) ** .6
            cristal(ot, cen + nor * (h + .12) + a1 * u_ * rad[0] + a2 * v_ * rad[1], .24 + .1 * rr_.uniform(), 1000 + k_ + (0 if nm == 'u' else 400))
        out['mac_' + nm] = dict(c=cen, n=nor, a1=a1, a2=a2, rad=rad)
    # nervio vestibular con sus ganglios
    gs = U0 + [8.5, 4.5, 4.0]; gi = U0 + [10.5, -3.0, 2.0]; tr = U0 + [19.0, 0.0, 1.0]
    nv = pz('l_nervio_vest', [3], 'Nervio vestibular', 'Vestibular nerve', '#facc15', 'nve', s=[2, 3, 4]); nv.cur = lin('#facc15')
    fin = {}
    for k in 'alp':
        cd = out['canales'][k]; fin[k] = cd['piv'] - cd['f'] * .2
    ends = [('a', fin['a'], gs), ('l', fin['l'], gs), ('p', fin['p'], gi), ('u', out['mac_u']['c'] + [0, -.8, 0], gs), ('s', out['mac_s']['c'] + [1.0, 0, 0], gi)]
    rr2 = np.random.default_rng(15)
    for nm, a_, g_ in ends:
        for q in range(4):
            off = rr2.normal(0, .25, 3); P = smooth_path([a_, a_ + (g_ - a_) * .45 + off + np.array([0, 1.2, 0.]) * (1 if nm in 'al' else 0), g_ + off * .6], 14)
            tubo(nv, P, .17 + .02 * q, 6, cap0=False, cap1=False, rug=.08, ph=q + ord(nm))
    for g_, nm in ((gs, 'sup'), (gi, 'inf')):
        pg = pz('l_ganglio_' + nm, [3], 'Ganglio vestibular (porción %s)' % ('superior' if nm == 'sup' else 'inferior'), 'Vestibular ganglion (%s part)' % ('superior' if nm == 'sup' else 'inferior'), '#fde047', 'gv_' + nm, s=[2, 3, 4]); pg.cur = lin('#fde047')
        cuerpo(pg, g_, 1.4, (1.3, 1.0, 1.9), nu=22, nv=14, rug=.1, semilla=80 + (nm == 'inf'))
        for q in range(4):
            P = smooth_path([g_, (g_ + tr) / 2 + rr2.normal(0, .3, 3), tr], 10); tubo(nv, P, .22, 6, cap0=False, cap1=(q == 0), rug=.08, ph=q)
    tronco = pz('l_vest_tronco', [3], 'Nervio vestibular (tronco)', 'Vestibular nerve (trunk)', '#facc15', 'nve', s=[2, 3, 4]); tronco.cur = lin('#facc15')
    tubo(tronco, smooth_path([tr, tr + [6, 0, -.5], tr + [13, .5, -1.8]], 12), 1.05, 10, cap0=False, cap1=True, rug=.06)
    out['gs'], out['gi'], out['tr'] = gs, gi, tr
    return out

# ─────────────── detalle sensorial: cresta ampular y mácula (corte) ───────────────
def hbundle(m, base, up, tang, n, ht, rr, kin=True, seed=0, col=None):
    """Haz de estereocilios graduados (n filas × 3) y un cinocilio más largo con punta abultada: el haz mira a `tang` (hacia el cinocilio)."""
    rg = np.random.default_rng(seed); up = nrm(up); tg = nrm(tang - up * (tang @ up)); zz = np.cross(up, tg)
    for f in range(n):
        for q in range(3):
            h = ht * (.45 + .17 * f) * (1 + .05 * rg.normal()); off = tg * (f - (n - 1) / 2) * .26 * -1 + zz * (q - 1) * .26
            P = np.array([base + off, base + off + up * h * .5 + tg * .02 * f, base + off + up * h + tg * .05 * f]); tubo(m, P, [rr, rr * .9, rr * .75], 5, cap0=False, cap1=True, rug=.0)
    if kin:
        off = tg * (n / 2) * .26 * .75
        P = smooth_path([base + off, base + off + up * ht * 1.1 + tg * .15, base + off + up * ht * 1.9 + tg * .12], 8); tubo(m, P, rr * 1.6, 6, cap0=False, cap1=True, rug=.0)
        cuerpo(m, P[-1], rr * 2.6, (1, 1, 1), nu=7, nv=5, rug=.05, semilla=seed)

def detalle():
    rr = np.random.default_rng(21)
    ZZ = np.linspace(-6.4, 6.4, 6)
    # ── cresta ampular (izquierda, x ∈ [-30,-6])
    cx = -18.0
    ep = pz('s_cresta', [3], 'Cresta ampular (epitelio sensorial)', 'Ampullary crista (sensory epithelium)', '#d8b4fe', 'epc', s=[4], o=(cx, 0., 0.)); ep.cur = lin('#d8b4fe')
    prisma(ep, cerrada([(cx - 13, -5.5), (cx - 9, -2.4), (cx - 5, -.2), (cx, .5), (cx + 5, -.2), (cx + 9, -2.4), (cx + 13, -5.5), (cx, -9)], 60), -7.5, 7.5, 8, rug=.03, ease=.05)
    ce = pz('s_celulas_c', [3], 'Células sensoriales tipo I y tipo II', 'Type I and type II hair cells', '#fb7185', 'cel', s=[4], o=(cx, 0., 0.)); ce.cur = lin('#fb7185')
    for k, z in enumerate(ZZ):
        for q, x in enumerate((cx - 4.2, cx - 1.4, cx + 1.4, cx + 4.2)):
            tipo = (k + q) % 2
            a = np.interp(np.linspace(0, 1, 10), [0, .5, 1], [.95, .8, .38] if not tipo else [.85, .85, .75]); y0 = .35 - .045 * (x - cx) ** 2 * .22
            P = smooth_path([(x, y0 - 1.0, z), (x, y0 + .8, z), (x, y0 + 3.2, z)], 10); barrido_el(ce, P, a, a, ring=10, rug=.05, ph=k + q, cap0=True, cap1=True)
    ci = pz('s_cilios_c', [3], 'Estereocilios y cinocilio', 'Stereocilia and kinocilium', '#fda4af', 'cilc', s=[4], o=(cx, 3.0, 0.)); ci.cur = lin('#fda4af')
    for k, z in enumerate(ZZ):
        for q, x in enumerate((cx - 4.2, cx - 1.4, cx + 1.4, cx + 4.2)):
            y0 = .35 - .045 * (x - cx) ** 2 * .22 + 3.2; hbundle(ci, np.array([x, y0, z]), [0, 1, 0], [1, 0, 0], 4, 3.4, .09, True, k * 7 + q)
    cp = pz('s_cupula', [3], 'Cúpula', 'Cupula', '#fef3c7', 'cup', s=[4], op=.55, o=(cx, 3.6, 0.)); cp.cur = lin('#fef3c7')
    prisma(cp, cerrada([(cx - 11.5, 3.6), (cx - 9, 11), (cx - 3, 17), (cx + 4, 17.5), (cx + 9.5, 11.5), (cx + 11.5, 3.6), (cx, 3.1)], 60), -7.8, 7.8, 8, rug=.02, ease=.05)
    ne = pz('s_nervio_c', [3], 'Fibras del nervio ampular y cálices', 'Ampullary nerve fibres and calyces', '#facc15', 'nec', s=[4], o=(cx, 0., 0.)); ne.cur = lin('#facc15')
    for k, z in enumerate(ZZ):
        for q, x in enumerate((cx - 4.2, cx + 1.4)):
            tubo(ne, smooth_path([(x - 3 + q * 4, -9.2, z), (x - 1, -4.5, z + .2), (x, -1.0, z)], 12), .2, 6, cap0=False, cap1=False, rug=.1, ph=k)
            P = smooth_path([(x, -1.3, z), (x, -.3, z), (x, .9, z)], 6); tubo(ne, P, np.array([.2, .95, 1.05, 1.0, .95, .9][:6]) * .0 + np.array([1.0, 1.15, 1.2, 1.2, 1.1, .95]), 10, cap0=False, cap1=False, rug=.05, ph=q)
    # ── mácula (derecha, x ∈ [6,30])
    mx = 18.0
    em = pz('s_macula', [3], 'Mácula (epitelio sensorial)', 'Macula (sensory epithelium)', '#d8b4fe', 'epm', s=[4], o=(mx, 0., 0.)); em.cur = lin('#d8b4fe')
    prisma(em, cerrada([(mx - 13, -6), (mx - 13, -.4), (mx, .35), (mx + 13, -.4), (mx + 13, -6)], 40), -7.5, 7.5, 8, rug=.03, ease=.05)
    cm = pz('s_celulas_m', [3], 'Células sensoriales de la mácula', 'Macular hair cells', '#fb7185', 'celm', s=[4], o=(mx, 0., 0.)); cm.cur = lin('#fb7185')
    cim = pz('s_cilios_m', [3], 'Estereocilios y cinocilio de la mácula', 'Macular stereocilia and kinocilium', '#fda4af', 'cilm', s=[4], o=(mx, 3.0, 0.)); cim.cur = lin('#fda4af')
    XS = np.linspace(mx - 10.5, mx + 10.5, 8)
    for k, z in enumerate(ZZ):
        for q, x in enumerate(XS):
            tipo = (k + q) % 2; a = np.interp(np.linspace(0, 1, 10), [0, .5, 1], [.9, .8, .4] if not tipo else [.8, .8, .7])
            P = smooth_path([(x, -1.0, z), (x, .8, z), (x, 3.0, z)], 10); barrido_el(cm, P, a, a, ring=10, rug=.05, ph=k + q, cap0=True, cap1=True)
            dirx = 1.0 if x > mx else -1.0                                   # la polaridad se invierte a ambos lados de la estriola
            hbundle(cim, np.array([x, 3.0, z]), [0, 1, 0], [dirx, 0, 0], 4, 3.0, .09, True, k * 11 + q)
    ge = pz('s_gel', [3], 'Membrana otolítica (capa gelatinosa)', 'Otolithic membrane (gel layer)', '#fde68a', 'gelm', s=[4], op=.5, o=(mx, 3.0, 0.)); ge.cur = lin('#fde68a')
    prisma(ge, cerrada([(mx - 12.5, 2.9), (mx - 12.0, 8.4), (mx, 9.4), (mx + 12.0, 8.4), (mx + 12.5, 2.9), (mx, 2.6)], 50), -7.5, 7.5, 8, rug=.03, ease=.05)
    ot = pz('s_otoconias', [3], 'Otoconias (cristales de carbonato cálcico)', 'Otoconia (calcium carbonate crystals)', '#f8fafc', 'otom', s=[4], o=(mx, 3.0, 0.)); ot.cur = lin('#f1f5f9')
    for k_ in range(240):
        x = mx + rr.uniform(-12, 12); z = rr.uniform(-7.2, 7.2); y = 9.6 + .4 * (1 - abs(x - mx) / 12) + rr.uniform(-.2, .8)
        cristal(ot, (x, y, z), .42 + .22 * rr.uniform(), 3000 + k_)
    nm_ = pz('s_nervio_m', [3], 'Fibras del nervio utricular o sacular', 'Utricular or saccular nerve fibres', '#facc15', 'nem', s=[4], o=(mx, 0., 0.)); nm_.cur = lin('#facc15')
    for k, z in enumerate(ZZ):
        for q, x in enumerate(XS[::2]):
            tubo(nm_, smooth_path([(x - 2.5, -8.5, z), (x - .5, -4.5, z + .2), (x, -1.2, z)], 12), .18, 6, cap0=False, cap1=False, rug=.1, ph=k)
    return dict(cx=cx, mx=mx)

def neurinoma(A, E0):
    """Schwannoma vestibular (PRO p. 128, 151): masa lobulada con cápsula que nace del nervio vestibular en el conducto auditivo interno y crece hacia el ángulo pontocerebeloso. El nervio entra por el polo lateral
    (cuello pálido que se ensancha en el tumor) y el nervio facial y las fibras cocleares quedan aplanados y extendidos sobre su superficie (los comprime: PRO p. 128)."""
    V = A['n3087'][0]; c = V.mean(0); U, Sg, Vt = np.linalg.svd(V - c, full_matrices=False); ax = Vt[0] if Vt[0][0] > 0 else -Vt[0]
    t = (V - c) @ ax; p0 = c + ax * t.min(); p1 = c + ax * t.max()      # p0 lateral (conducto auditivo interno), p1 medial (tronco del encéfalo)
    cent = p0 + (p1 - p0) * .52 + np.array([0, -.3, 0])
    n2 = nrm(np.cross(ax, [0, 1, 0])); n3 = nrm(np.cross(ax, n2)); rot = np.column_stack([ax, n2, n3])
    ab = [((0, -1, .2), .52, .42), ((.3, 1, -.4), .40, .42), ((-1, .1, .6), .30, .5), ((.7, -.3, -.9), .48, .38), ((-.3, -.5, -.8), .36, .42), ((.2, .6, .9), .34, .42), ((1, .2, .3), .30, .5)]
    tu = pz('t_neurinoma', [4], 'Neurinoma del acústico (schwannoma vestibular)', 'Acoustic neuroma (vestibular schwannoma)', '#b45309', 'neu', s=[3], op=1.0); tu.cur = lin('#b45309')
    cuerpo(tu, cent, 3.3, (1.45, 1.0, 1.0), abult=ab, nu=56, nv=38, rug=.22, semilla=91, rot=rot)
    tu.recolor(lambda p: tuple(np.array(lin('#c2570c')) * (.90 + .10 * math.sin(p[0] * 2.9 + p[1] * 3.7 + p[2] * 1.3) * math.cos(p[2] * 4.1 - p[0] * 1.7)) + np.array(lin('#eab308')) * .10 * max(0, math.sin(p[1] * 1.3 - p[2] * 1.1 + p[0] * .7))))
    cap = pz('t_capsula', [4], 'Cápsula del tumor', 'Tumour capsule', '#fde68a', 'cap', s=[3], op=.30); cap.cur = lin('#fde68a')
    cuerpo(cap, cent, 3.3 * 1.07, (1.45, 1.0, 1.0), abult=ab, nu=44, nv=30, rug=.12, semilla=91, rot=rot)
    # cuello del nervio vestibular: entra por el polo lateral y se ensancha dentro del tumor
    cu = pz('t_nervio_tumor', [4], 'Nervio vestibular que origina el tumor', 'Vestibular nerve that gives rise to the tumour', '#e8d28a', 'nvt', s=[3]); cu.cur = lin('#e8d28a')
    q0 = p0 + (p1 - p0) * .02 + np.array([0, .1, 0]); q1 = cent - ax * 3.3 * 1.45 * .9
    tubo(cu, smooth_path([q0, (q0 + q1) / 2 + [0, .15, 0], q1, q1 + ax * 1.5], 16), np.interp(np.linspace(0, 1, 16), [0, .6, 1], [.62, .78, 1.15]), 10, cap0=True, cap1=True, rug=.08, ph=2)
    def sobre(off, s0, s1, k=20):
        """Camino por la superficie del tumor, desplazado hacia off (vector unitario)."""
        W = tu.arr(); ss = np.linspace(s0, s1, k); pts = []
        for s in ss:
            q = p0 + (p1 - p0) * s; w = np.abs((W - q) @ ax) < .5; Q = W[w] if w.any() else W
            pts.append(Q[np.argmax((Q - cent) @ off)] + off * .16)
        return smooth_path(pts, k)
    nz = n2 if n2[2] > 0 else -n2
    nf = pz('t_facial', [4], 'Nervio facial (VII) en el conducto auditivo interno', 'Facial nerve (VII) in the internal acoustic meatus', '#fbbf24', 'fac', s=[3]); nf.cur = lin('#fbbf24')
    Pf = sobre(nz, .1, .92); Pf[0] = p0 + [0, 1.1, 0] + nz * 1.2; Pf = smooth_path(Pf, 26)
    barrido_el(nf, Pf, np.linspace(.62, .52, 26), np.linspace(.22, .18, 26), ring=10, cap0=False, cap1=True, rug=.06, ph=3, ejeb=nz)
    cc = pz('t_coclear', [4], 'Nervio coclear estirado sobre el tumor', 'Cochlear nerve stretched over the tumour', '#22d3ee', 'tcoc', s=[3]); cc.cur = lin('#22d3ee')
    Pc = sobre(-n3, .12, .9); barrido_el(cc, Pc, np.linspace(.55, .42, 20), np.linspace(.18, .15, 20), ring=10, cap0=False, cap1=True, rug=.06, ph=5, ejeb=-n3)
    return dict(c=cent, p0=p0, p1=p1, ax=ax)
