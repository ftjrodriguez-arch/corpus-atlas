#!/usr/bin/env python3
"""B12.6 · Oído real (milímetros del atlas, restando E0): piezas del atlas importadas (volcado de tools/neuro/volcar_oido.js) y piezas nuevas modeladas aquí:
pabellón (lámina de cartílago y piel con hélix, antihélix y sus ramas, concha, trago, antitrago y lóbulo), conducto auditivo externo (tramo cartilaginoso y óseo, cortado a lo largo),
tapón de cerumen, membrana timpánica con perforación (a partir de la malla del atlas) y frentes de onda. Sin primitivas de Blender."""
import json, math, os
import numpy as np
from audicion_base import *

E0 = np.array([-45., 1580., -4.])
def sstep(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)

def carga_atlas(f):
    D = json.load(open(f)); out = {}
    for k, v in D.items():
        if not v: continue
        V = np.array(v['v'], float).reshape(-1, 3) - E0; F = np.array(v['i'], int).reshape(-1, 3); out[k] = (V, F, v['n'])
    return out

def dist_polilinea(P, pts):
    """Distancia (z,y) de los puntos P (n,2) a la polilínea pts."""
    pts = np.asarray(pts, float); d = np.full(len(P), 1e9)
    for a, b in zip(pts[:-1], pts[1:]):
        ab = b - a; t = np.clip(((P - a) @ ab) / (ab @ ab), 0, 1); q = a + t[:, None] * ab; d = np.minimum(d, np.linalg.norm(P - q, axis=1))
    return d

# ───────────────────────── pabellón ─────────────────────────
def pabellon(m):
    """Lámina de piel sobre cartílago elástico (PRO p. 143, 144). Plano (z anterior, y arriba); relieve hacia fuera (−x). Referencias del atlas: concha (−9, 1579), antihélix (−10, 1577), hélix (−11, 1591), ápice (−8, 1605), lóbulo (0, 1555), trago (4, 1577)."""
    nt, nr = 132, 40; zc, yc = -10.5, 1577.0
    th = np.linspace(0, 2 * math.pi, nt, endpoint=False); ct, st = np.cos(th), np.sin(th)
    a = 15.8 * (1 - .30 * np.clip(-st, 0, 1) ** 2.2); b = np.where(st > 0, 30.0, 29.5)
    notch = 1 - .16 * np.exp(-((th - .55) / .25) ** 2) - .08 * np.exp(-((th - 2 * math.pi + .35) / .3) ** 2)
    cz = zc + a * ct * (1 + .06 * st); cy = yc + b * st * (1 + .05 * ct) * notch; cz = zc + (cz - zc) * notch
    rho = np.linspace(0, 1, nr)
    Z = zc + np.outer(rho, cz - zc); Y = yc + np.outer(rho, cy - yc); R = np.broadcast_to(rho[:, None], Z.shape)
    P = np.stack([Z.ravel(), Y.ravel()], 1)
    w = np.clip(.16 * (P[:, 1] - 1552), 0, None)
    # hélix: reborde enrollado (no hay en el lóbulo ni en el borde anterior bajo)
    mh = sstep(1560, 1569, P[:, 1]) * (1 - .85 * sstep(-4, 3, P[:, 0]) * (1 - sstep(1578, 1588, P[:, 1])))
    r = R.ravel(); w += mh * 7.5 * np.exp(-((r - .90) / .075) ** 2) - mh * 2.6 * np.exp(-((r - .66) / .1) ** 2) * sstep(1568, 1580, P[:, 1])
    # antihélix y sus ramas
    d = np.minimum.reduce([dist_polilinea(P, [(-6, 1563), (-8, 1570), (-10.5, 1580), (-11.5, 1588), (-10, 1593)]),
                           dist_polilinea(P, [(-10, 1593), (-13, 1597.5), (-16, 1601)]), dist_polilinea(P, [(-10, 1593), (-7, 1598), (-5.5, 1601)])])
    w += 7.5 * np.exp(-(d / 2.3) ** 2)
    # fosa triangular (entre las dos ramas del antihélix) y escafa (canal entre el hélix y el antihélix)
    w -= 3.2 * np.exp(-(((P[:, 0] + 10.2) / 2.8) ** 2 + ((P[:, 1] - 1597) / 2.6) ** 2))
    w -= 2.4 * np.exp(-((r - .735) / .075) ** 2) * sstep(1566, 1580, P[:, 1]) * (1 - sstep(1600, 1606, P[:, 1]))
    # concha (hundida) y entrada del conducto
    dc = np.hypot(P[:, 0] + 5.5, P[:, 1] - 1577) ; w -= 5.8 * np.exp(-(dc / 7.2) ** 2)
    # trago y antitrago
    w += 5.5 * np.exp(-(((P[:, 0] - 4.5) / 2.6) ** 2 + ((P[:, 1] - 1577.5) / 4.5) ** 2)); w += 4.0 * np.exp(-(((P[:, 0] + 3.5) / 2.8) ** 2 + ((P[:, 1] - 1565) / 3.0) ** 2))
    w -= 2.8 * sstep(.955, 1.0, r)                                              # el borde se enrolla hacia atrás
    th_ = .5 * (np.sin(P[:, 1] * .31 + P[:, 0] * .4) + np.sin(P[:, 1] * .13 - P[:, 0] * .27 + 1.7)) * .12
    w = (w + th_).reshape(Z.shape)
    gf = np.stack([-70 - w, Y, Z], -1) - E0                                     # cara externa (x lateral = −), en el sistema del esquema
    esp = (1.5 + 1.6 * sstep(1562, 1553, Y) + 0 * w)                            # grosor: cartílago + piel; el lóbulo es más grueso
    gb = np.stack([-70 - w + esp * (1 - .8 * sstep(.9, 1.0, R)), Y, Z], -1) - E0  # cara medial (hacia la cabeza)
    m.cur = lin('#e3b39c'); malla_rejilla(m, gf, cerrado_j=True)
    n0 = m.n(); m.cur = lin('#c9917c'); malla_rejilla(m, gb[:, ::-1], cerrado_j=True)
    # color: las crestas (hélix, antihélix, trago) más claras; la concha, la escafa y la fosa, más oscuras y rosadas; el lóbulo, más rojo
    ww = w.ravel(); piel = np.array(lin('#e6b9a2')); hond = np.array(lin('#b5675a')); lob = np.array(lin('#e49a88')); cresta = np.array(lin('#f3d2bd'))
    th_ = sstep(-1.5, 4.5, ww)[:, None]; hh = sstep(2.0, 6.0, ww)[:, None]
    Cf = (hond * (1 - th_) + piel * th_) * (1 - hh) + cresta * hh
    Cf = Cf * (1 - sstep(1561, 1550, P[:, 1])[:, None]) + lob * sstep(1561, 1550, P[:, 1])[:, None]
    # canto: une los dos anillos del borde
    ring_f = gf[-1]; ring_b = gb[-1]; V = np.vstack([ring_f, ring_b]); F = []
    for j in range(nt):
        j2 = (j + 1) % nt; F += [(j, j2, nt + j2), (j, nt + j2, nt + j)]
    m.cur = lin('#d9a58f'); m.add(V, F)
    m.C = [Cf, np.tile(np.array(lin('#c9917c')), (len(Cf), 1)), np.tile(np.array(lin('#d9a58f')), (2 * nt, 1))]
    # tinte: el cartílago se ve más claro en las crestas
    return dict(c0=[zc, yc])

# ───────────────────────── conducto auditivo externo ─────────────────────────
def conducto(m_cart, m_oseo, m_lum, TM):
    """S de 25–30 mm (SNE 2,5 cm; PRO 3 cm, 0,6 cm de diámetro): tercio externo cartilaginoso y dos tercios óseos (PRO p. 145). Se corta la mitad anterior para ver el interior. Termina en el borde de la membrana timpánica del atlas."""
    V, F, _ = TM
    cen = V.mean(0); U, S, Vt = np.linalg.svd(V - cen, full_matrices=False); nTM = Vt[2] * (1 if Vt[2][0] < 0 else -1)   # normal hacia fuera (x negativo)
    pl = Vt[:2]; q = (V - cen) @ pl.T; ang = np.arctan2(q[:, 1], q[:, 0]); rad = np.hypot(q[:, 0], q[:, 1])
    # borde = vértices más lejanos del centro por sector angular
    sec = np.floor((ang + math.pi) / (2 * math.pi) * 36).astype(int) % 36; borde = []
    for s in range(36):
        ii = np.where(sec == s)[0]
        if len(ii): borde.append(V[ii[np.argmax(rad[ii])]])
    borde = np.array(borde); cr = borde.mean(0)
    E = np.array([-72.5, 1577.0, -3.0]) - E0; Cr = cr
    ctrl = [E, E + (Cr - E) * .30 + [0, 1.4, -3.4], E + (Cr - E) * .62 + [0, 1.9, -1.2], Cr + (E - Cr) * .13 + [0, -.2, 1.0], Cr]
    P = smooth_path(ctrl, 46); n = len(P); s = np.linspace(0, 1, n)
    a = 3.5 + 0 * s; a = np.interp(s, [0, .25, .62, .88, 1], [4.0, 3.6, 2.9, 3.3, 5.0]); b = np.interp(s, [0, .25, .62, .88, 1], [3.1, 2.9, 2.5, 3.0, 4.1])
    T = nrm(np.gradient(P, axis=0)); eb = np.array([0., 1., 0.]); Nn = nrm(np.cross(eb, T)); Bn = nrm(np.cross(T, Nn))  # Nn horizontal, Bn ≈ vertical
    nang = 26; R = []; zax = np.array([0., 0., 1.])
    for i in range(n):
        phi0 = math.atan2(zax @ Bn[i], zax @ Nn[i]); w = 1.12; t = np.linspace(phi0 + w, phi0 + 2 * math.pi - w, nang)
        R.append(P[i] + np.outer(np.cos(t) * a[i], Nn[i]) + np.outer(np.sin(t) * b[i], Bn[i]))
    R = np.array(R)
    # último anillo: ajustado al borde de la membrana timpánica (mismo ángulo)
    th_end = np.linspace(math.atan2(zax @ Bn[-1], zax @ Nn[-1]) + 1.12, math.atan2(zax @ Bn[-1], zax @ Nn[-1]) + 2 * math.pi - 1.12, nang)
    bq = np.array([[(p - Cr) @ Nn[-1], (p - Cr) @ Bn[-1]] for p in borde]); ba = np.arctan2(bq[:, 1], bq[:, 0]); br = np.hypot(bq[:, 0], bq[:, 1])
    o = np.argsort(ba); ba, br = ba[o], br[o]; ba = np.concatenate([ba - 2 * math.pi, ba, ba + 2 * math.pi]); br = np.tile(br, 3)
    rr_ = np.interp(th_end, ba, br)
    R[-1] = Cr + np.outer(np.cos(th_end) * rr_, Nn[-1]) + np.outer(np.sin(th_end) * rr_, Bn[-1])
    # rugosidad suave (la piel del conducto no es lisa)
    rg = np.random.default_rng(8); R = R + (Nn[:, None, :] * rg.normal(0, .03, (n, nang, 1)))
    cut = int(n * .36)                                    # hasta aquí cartílago (tercio externo)
    G_in = R; G_out = P[:, None, :] + (R - P[:, None, :]) * ((np.linalg.norm(R - P[:, None, :], axis=2) + np.where(s < .36, 1.5, 1.1)[:, None]) / np.linalg.norm(R - P[:, None, :], axis=2))[:, :, None]
    m_lum.cur = lin('#e8a9a0'); malla_rejilla(m_lum, G_in)
    m_cart.cur = lin('#a9bdd0'); malla_rejilla(m_cart, G_out[:cut + 1]); m_cart.cur = lin('#d6e2ee')
    malla_rejilla(m_cart, np.stack([G_in[:cut + 1, 0], G_out[:cut + 1, 0]], 1)); malla_rejilla(m_cart, np.stack([G_in[:cut + 1, -1], G_out[:cut + 1, -1]], 1), volteo=True)
    m_oseo.cur = lin('#e9dfc5'); malla_rejilla(m_oseo, G_out[cut:]); m_oseo.cur = lin('#f6efdc')
    malla_rejilla(m_oseo, np.stack([G_in[cut:, 0], G_out[cut:, 0]], 1)); malla_rejilla(m_oseo, np.stack([G_in[cut:, -1], G_out[cut:, -1]], 1), volteo=True)
    return dict(P=P, a=a, b=b, N=Nn, B=Bn, T=T, cut=cut, nTM=nTM, cTM=cen, Cr=Cr, G_in=G_in)

def cerumen(m, C):
    P = C['P']; i0, i1 = int(len(P) * .16), int(len(P) * .40); Q = P[i0:i1 + 1]
    a = C['a'][i0:i1 + 1] * .86; b = C['b'][i0:i1 + 1] * .86; ease = np.sin(np.linspace(.12, math.pi - .12, len(Q))) ** .5
    m.cur = lin('#b8862b'); barrido_el(m, Q, a * ease, b * ease, ring=18, rug=.10, ph=2.0, ejeb=[0, 1, 0])
    m.recolor(lambda p: tuple(np.array(lin('#b8862b')) * (.78 + .3 * math.sin(p[0] * 1.9 + p[2] * 2.3) * math.sin(p[1] * 2.7))))

def tm_perforada(m, TM, C):
    V, F, _ = TM; cen = V.mean(0); umbo = V[np.argmax(V[:, 0])]
    pl = np.linalg.svd(V - cen, full_matrices=False)[2][:2]
    # punto de la perforación: cuadrante anteroinferior (z+, y−), lejos del ombligo
    sc = (V[:, 2] - cen[2]) * .6 - (V[:, 1] - cen[1]) * .8 - 9 * (np.linalg.norm(V - umbo, axis=1) < 2.2)
    rc0 = np.linalg.norm(V - cen, axis=1); sc = np.where((rc0 > 1.8) & (rc0 < 3.0), sc, -1e9)
    Pp = V[np.argmax(sc)]; q = (V - Pp) @ pl.T; ph = np.arctan2(q[:, 1], q[:, 0]); rd = np.hypot(q[:, 0], q[:, 1])
    r_p = 1.9 * (1 + .28 * np.sin(3 * ph + .8) + .12 * np.sin(5 * ph))
    cent = V[F].mean(1); qc = (cent - Pp) @ pl.T; phc = np.arctan2(qc[:, 1], qc[:, 0]); rc = np.hypot(qc[:, 0], qc[:, 1])
    keep = rc > 1.9 * (1 + .28 * np.sin(3 * phc + .8) + .12 * np.sin(5 * phc))
    m.cur = lin('#c9c6c0'); m.add(V, F[keep])
    return Pp

def frente_onda(m):
    """Frente de onda: casquete convexo y fino (eje +z), radio 1."""
    def f(u, v):
        r = u; ph = v * 2 * math.pi; z = .22 * (1 - r * r); return (r * math.cos(ph), r * math.sin(ph), z)
    G = np.array([[f(i / 14, j / 30) for j in range(30)] for i in range(15)])
    m.cur = lin('#67e8f9'); malla_rejilla(m, G, cerrado_j=True)
    G2 = G.copy(); G2[:, :, 2] += .035; malla_rejilla(m, G2[::-1], cerrado_j=True)
    m.add(np.array([[0, 0, .22 + 0.0], [0, 0, .255]]), [])

def ejes_osiculos(A):
    """Ejes de movimiento de la cadena (PRO p. 148 C d: eje por la apófisis anterior del martillo y la rama corta del yunque)."""
    Vm, Fm, _ = A['n18']; Vi, Fi, _ = A['n19']; Ve, Fe, _ = A['n20']; Vv = A['n3283'][0].mean(0)
    p0 = Vm[np.argmax(Vm[:, 2])]; p1 = Vi[np.argmin(Vi[:, 2])]               # anterior (z+) del martillo; posterior (z−) del yunque
    ax = nrm(p1 - p0); umbo = Vm[np.argmax(Vm[:, 0])]
    # signo: el giro positivo lleva el ombligo hacia dentro (x+)
    def rotv(Vq, th):
        k = ax; c = math.cos(th); s = math.sin(th); d = Vq - p0; return p0 + d * c + np.cross(k, d) * s + np.outer(d @ k, k) * (1 - c)
    sg = 1.0 if rotv(umbo[None], .05)[0, 0] > umbo[0] else -1.0
    # lenticular: punto del yunque más próximo al estribo
    dm = np.linalg.norm(Vi[:, None, :] - Ve[None, ::7, :], axis=2); i = np.unravel_index(np.argmin(dm), dm.shape); Lc = Vi[i[0]]
    # estribo: cabeza = punto más cercano al yunque; platina = punto más cercano al vestíbulo; pivote = borde posterior de la platina
    cab = Ve[np.argmin(np.linalg.norm(Ve - Lc, axis=1))]; pla = Ve[np.argmin(np.linalg.norm(Ve - Vv, axis=1))]
    base = Ve[np.linalg.norm(Ve - pla, axis=1) < 1.3]; piv = base[np.argmin(base[:, 2])]
    return dict(A0=p0, ax=ax, sg=sg, umbo=umbo, L=Lc, cab=cab, pla=pla, piv=piv, vest=Vv)
