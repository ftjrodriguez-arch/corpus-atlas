#!/usr/bin/env python3
"""B12.3 · Digestión, vista 3: pared intestinal y viaje de escala (esquema NO a escala; numpy → from_pydata, color por vértice, sin primitivas de Blender).
Pasos: 1 capas de la pared (bloque con mucosa, muscular de la mucosa, submucosa, muscular circular y longitudinal, serosa, plexos y vasos, vellosidades) · 2 pliegues circulares con vellosidades
(y la variante de celiaquía: vellosidades atróficas) · 3 una vellosidad (epitelio con ventana, lámina propia, capilares, quilífero, células caliciformes, criptas; variante atrófica) ·
4 el enterocito (células con núcleo, mitocondrias, unión apical, célula caliciforme, lámina basal y microvellosidades) · 5 el borde en cepillo (microvellosidades, glicocálix y enzimas).
Las vellosidades son dedos irregulares (sección elíptica que cambia, flexión, rugosidad) y las microvellosidades un cepillo denso de dedos finos: ninguna pieza es un cilindro liso.
Las formas y proporciones son ilustrativas: los libros del usuario solo dan que el intestino delgado tiene pliegues circulares y vellosidades (SNE p. 633) y quilíferos en ellas (SNE p. 77)."""
import math
import numpy as np
from audicion_base import *
import digestion_forma as FO
from digestion_forma import sst

def _c(h, j=0.0, rr=None):
    c = np.asarray(lin(h), float)
    if rr is not None and j: c = np.clip(c * (1 + j * (rr.random() * 2 - 1)), 0, 1)
    return tuple(c)

def ond(x, z, semilla, k=4, esc=(.08, .12)):
    """Ondulación suave 2D (suma de senos con fase al azar), valores en torno a ±1."""
    r = np.random.default_rng(semilla); s = 0
    for q in range(k): s = s + r.uniform(.5, 1) * np.sin(x * r.uniform(*esc) * r.choice([-1, 1]) + z * r.uniform(*esc) * r.choice([-1, 1]) + r.uniform(0, 6.28))
    return s / k * 1.6

def losa(m, X, Z, yb, yt, col_top, col_side):
    """Sólido entre dos superficies yb(x,z) < yt(x,z) sobre la rejilla (X, Z): cara superior, inferior y cuatro paredes de corte."""
    top = np.stack([X, yt, Z], -1); bot = np.stack([X, yb, Z], -1)
    m.cur = col_top; malla_rejilla(m, top)
    m.cur = col_side; malla_rejilla(m, bot, volteo=True)
    for idx in (0, -1):
        malla_rejilla(m, np.stack([top[idx, :], bot[idx, :]], 0), volteo=(idx == 0))
        malla_rejilla(m, np.stack([top[:, idx], bot[:, idx]], 0), volteo=(idx == -1))

def pinta(m, fn):
    """Multiplica el color de toda la pieza por fn(V) (n,) o (n,3)."""
    V = m.arr(); C = m.col(); f = np.asarray(fn(V), float); f = f[:, None] if f.ndim == 1 else f; m.C = [np.clip(C * f, 0, 1)]

def dedo(m, base, eje, H, W, seed, ring=8, n=9, aplana=.65, rug=.12, curva=.18, punta=.55):
    """Un dedo irregular: sección elíptica (aplanada, orientada al azar) que se ensancha a media altura y se estrecha en la punta, con flexión y rugosidad."""
    rr = np.random.default_rng(seed); a_ = nrm(np.asarray(eje, float)); u = nrm(np.cross(a_, [0.31, .83, .46] if abs(a_[1]) < .9 else [1, 0, 0])); v = np.cross(a_, u)
    t = np.linspace(0, 1, n); f1, f2 = rr.uniform(0, 6.28, 2)
    P = base + a_[None] * (H * t)[:, None] + u[None] * (curva * H * np.sin(t * 2.2 + f1) * t)[:, None] + v[None] * (curva * .6 * H * np.sin(t * 3.1 + f2) * t)[:, None]
    pr = (.72 + .38 * np.sin(math.pi * np.clip(t * .95, 0, 1))) * (1 - punta * t ** 3) * (1 - .2 * np.exp(-(t / .08) ** 2))
    A = W / 2 * pr * rr.uniform(.85, 1.15); B = A * aplana * rr.uniform(.8, 1.2)
    barrido_el(m, P, A, B, ring=ring, cap0=False, cap1=True, rug=rug, ph=rr.uniform(0, 6.28), ejeb=v)

# ───────────────────────── paso 1: bloque de la pared ─────────────────────────
XL, ZL = 46.0, 42.0
def bloque():
    nx, nz = 64, 58; xs = np.linspace(-XL, XL, nx); zs = np.linspace(-ZL, ZL, nz); X, Z = np.meshgrid(xs, zs, indexing='ij'); curv = -.0011 * X ** 2
    lim = lambda y0, a, sem: y0 + curv + a * ond(X, Z, sem, 4, (.05, .11))
    fold = np.exp(-((Z + 8) / 8.5) ** 2) * (1 - .3 * np.sin(X * .05)) + .75 * np.exp(-((Z - 27) / 7.0) ** 2)
    b = [lim(0.0, .35, 1), lim(1.7, .5, 2), lim(8.5, .7, 3), lim(18.5, .8, 4), lim(27.5, .3, 5), lim(29.0, .3, 6)]
    muc_top = lim(38.0, .9, 7) + 4.2 * fold
    capas = [('w_serosa', b[0], b[1], '#e6d8a8', 'ser', .55, 'Serosa (peritoneo)', 'Serosa (peritoneum)'), ('w_long', b[1], b[2], '#a8403a', 'lon', 1.0, 'Capa muscular longitudinal', 'Longitudinal muscle layer'),
             ('w_circ', b[2], b[3], '#c25a4d', 'cir', 1.0, 'Capa muscular circular', 'Circular muscle layer'), ('w_sub', b[3], b[4], '#e8cfa0', 'sub', 1.0, 'Submucosa', 'Submucosa'),
             ('w_mm', b[4], b[5], '#b8626d', 'mm', 1.0, 'Muscular de la mucosa', 'Muscularis mucosae'), ('w_mucosa', b[5], muc_top, '#e9a9a0', 'muc', 1.0, 'Mucosa', 'Mucosa')]
    for n_, yb, yt, col, rol, op, es, en in capas:
        m = pz(n_, [3], es, en, col, rol, s={'3': [1]}, op=op); losa(m, X, Z, yb, yt, lin(col), lin(col))
        if n_ in ('w_long', 'w_circ'): pinta(m, lambda V: 1 - .16 * (np.sin(V[:, 0] * 1.9 + V[:, 2] * .35) * .5 + .5))      # estrías de las fibras
    return X, Z, muc_top

def vellosidades_bloque(X, Z, top):
    rr = np.random.default_rng(100); m = pz('w_villi', [3], 'Vellosidades intestinales', 'Intestinal villi', '#f0a898', 'velos', s={'3': [1]}); esp = (4.3, 3.9)
    xs = np.arange(-XL + 3, XL - 2, esp[0]); zs = np.arange(-ZL + 3, ZL - 2, esp[1])
    xi = lambda x: int(np.clip(round((x + XL) / (2 * XL) * (X.shape[0] - 1)), 0, X.shape[0] - 1)); zi = lambda z: int(np.clip(round((z + ZL) / (2 * ZL) * (X.shape[1] - 1)), 0, X.shape[1] - 1))
    for j, z in enumerate(zs):
        for x in xs:
            xx = x + (esp[0] / 2 if j % 2 else 0) + rr.uniform(-.9, .9); zz = z + rr.uniform(-.8, .8)
            if abs(xx) > XL - 2.5: continue
            m.cur = _c('#f2b0a2', .05, rr)
            dedo(m, np.array([xx, top[xi(xx), zi(zz)] - .8, zz]), [rr.uniform(-.14, .14), 1, rr.uniform(-.14, .14)], rr.uniform(7.5, 10.5), rr.uniform(2.6, 3.6), int(rr.integers(1, 1e6)), ring=8, n=9)

def plexos_y_vasos(rr):
    """Plexos y vasos: salen unos 3 por la cara de corte anterior para verse (esquema)."""
    pm = pz('w_plexo_m', [3], 'Plexo mientérico', 'Myenteric plexus', '#facc15', 'mie', s={'3': [1]}); pm.cur = lin('#facc15')
    ps = pz('w_plexo_s', [3], 'Plexo submucoso', 'Submucosal plexus', '#fde047', 'psub', s={'3': [1]}); ps.cur = lin('#fde047')
    for k_, (plx, yy) in enumerate(((pm, 8.6), (ps, 18.6))):
        for q in range(8):
            x0 = -XL + 8 + q * (2 * XL - 16) / 7 + rr.uniform(-2, 2); pts = [(x0 + 5 * math.sin(u * 4 + q), yy + .5 * math.sin(u * 3 + q), ZL + 3.5 - u * 2 * ZL * .9) for u in np.linspace(0, 1, 6)]
            tubo(plx, smooth_path(pts, 22), np.full(22, .55 if k_ == 0 else .45), 6, cap0=False, cap1=True, rug=.12, ph=q)
        for q in range(14):
            c = (rr.uniform(-XL + 5, XL - 5), yy + rr.uniform(-.2, .7), rr.uniform(ZL - 28, ZL + 2.5)); lobulo(plx, c, rr.uniform(1.0, 1.5), (1.2, .8, 1), 3000 + q + k_ * 40, nu=8, nv=6, rug=.18)
    va = pz('w_arteria', [3], 'Arteria de la submucosa', 'Submucosal artery', '#e5484d', 'art1', s={'3': [1]}); va.cur = lin('#e5484d')
    ve = pz('w_vena', [3], 'Vena de la submucosa', 'Submucosal vein', '#6479e0', 'ven1', s={'3': [1]}); ve.cur = lin('#6479e0')
    for vv, x0, rad in ((va, -24, 1.5), (ve, 8, 1.9)):
        pts = [(x0 + 4 * math.sin(u * 2.4 + rad) - 14 * u ** 2 * (1 if rad < 1.7 else -1), 22.5 + .9 * math.sin(u * 5) - 22 * u ** 2, ZL + 22 - u * (2 * ZL + 20)) for u in np.linspace(0, 1, 11)]; tubo(vv, smooth_path(pts, 60), rad * (1 - .35 * np.linspace(0, 1, 60) ** 2) * (1 + .12 * np.sin(np.linspace(0, 30, 60))), 10, cap0=False, cap1=True, rug=.08)

# ───────────────────────── paso 2: segmento abierto con pliegues circulares ─────────────────────────
XP, ZP = 60.0, 56.0
def segmento():
    nx, nz = 70, 90; xs = np.linspace(-XP, XP, nx); zs = np.linspace(-ZP, ZP, nz); X, Z = np.meshgrid(xs, zs, indexing='ij'); curv = -.0042 * X ** 2
    ph = (Z + ZP) / 22.0; fr = ph - np.floor(ph); k = np.floor(ph).astype(int)
    ext = np.clip(1.15 - (np.abs(X - np.sin(k * 2.3) * 18) / (40 + 8 * np.cos(k * 1.7))) ** 4, 0, 1)      # los pliegues no dan la vuelta completa
    pl = np.exp(-((fr - .5) / .2) ** 2) * ext; tope = curv + 9.0 + 17.0 * pl + .5 * ond(X, Z, 11, 4, (.08, .2))
    mp = pz('p_pared', [3], 'Pared del intestino (muscular y serosa)', 'Intestinal wall (muscle and serosa)', '#c25a4d', 'pared', s={'3': [2]}, op=.6); losa(mp, X, Z, curv - 9.0, curv + 2.0, lin('#c98a74'), lin('#c25a4d'))
    mm = pz('p_mucosa', [3], 'Mucosa con pliegues circulares', 'Mucosa with circular folds', '#e9a9a0', 'pliegue', s={'3': [2]}); losa(mm, X, Z, curv + 2.0, tope, lin('#eaa99f'), lin('#d98c86'))
    pinta(mm, lambda V: 1 - .30 * (1 - np.clip((V[:, 1] + .0042 * V[:, 0] ** 2 - 9) / 17, 0, 1)))
    return X, Z, tope

def villi_segmento(X, Z, top, atrofia):
    rr = np.random.default_rng(78 if atrofia else 77)
    m = pz('p_villi_atr' if atrofia else 'p_villi', [3], 'Vellosidades atróficas (celiaquía, sin confirmar)' if atrofia else 'Vellosidades', 'Atrophic villi (coeliac disease, unconfirmed)' if atrofia else 'Villi',
           '#e9a9a0' if atrofia else '#f2b0a2', 'velos_atr' if atrofia else 'velos', s={'3': [2]}, i=['celiaquia'] if atrofia else ['nor', 'acalasia', 'reflujo', 'ileo'])
    esp = (5.0, 4.6); xs = np.arange(-XP + 4, XP - 3, esp[0]); zs = np.arange(-ZP + 3, ZP - 2, esp[1])
    xi = lambda x: int(np.clip(round((x + XP) / (2 * XP) * (X.shape[0] - 1)), 0, X.shape[0] - 1)); zi = lambda z: int(np.clip(round((z + ZP) / (2 * ZP) * (X.shape[1] - 1)), 0, X.shape[1] - 1))
    for j, z in enumerate(zs):
        for x in xs:
            xx = x + (esp[0] / 2 if j % 2 else 0) + rr.uniform(-1, 1); zz = z + rr.uniform(-.9, .9)
            if abs(xx) > XP - 3: continue
            nrm_ = nrm(np.array([.0084 * xx, 1, 0])); m.cur = _c('#e9a9a0' if atrofia else '#f2b0a2', .05, rr)
            dedo(m, np.array([xx, top[xi(xx), zi(zz)] - .8, zz]), nrm_ + rr.uniform(-.12, .12, 3) * [1, 0, 1], rr.uniform(1.2, 2.0) if atrofia else rr.uniform(4.5, 6.5), rr.uniform(4.6, 5.8) if atrofia else rr.uniform(2.6, 3.4),
                 int(rr.integers(1, 1e6)), ring=8 if atrofia else 7, n=5 if atrofia else 8, punta=.1 if atrofia else .5, aplana=.9 if atrofia else .65)

# ───────────────────────── paso 3: una vellosidad ─────────────────────────
def vellosidad(pre, H, W, atrof):
    """Vellosidad ampliada y cortada (ventana): epitelio, lámina propia, quilífero, arteriola, capilares, vénula, células caliciformes."""
    n = 44; t = np.linspace(0, 1, n); P = np.column_stack([H * .09 * np.sin(t * 2.4 + .4) * t, H * t, H * .05 * np.sin(t * 3.3 + 1.1) * t]); rr = np.random.default_rng(10 if atrof else 9)
    if atrof: pr = (1.0 + .10 * np.sin(math.pi * t)) * (1 - .22 * t ** 2.4)      # vellosidad atrófica: ancha, aplanada y roma (no solo más corta)
    else: pr = (.75 + .35 * np.sin(math.pi * np.clip(t * .95, 0, 1))) * (1 - .5 * t ** 3) * (1 - .15 * np.exp(-(t / .06) ** 2))
    A = W / 2 * pr; B = A * .78; T, N, Bn = frames(P); ring = 34; th = np.linspace(0, 2 * math.pi, ring, endpoint=False); var = ['celiaquia'] if atrof else ['nor', 'acalasia', 'reflujo', 'ileo']
    ru = 1 + .05 * np.sin(th * 3 + 1.1)[None, :] + .035 * np.sin(t[:, None] * 17 + th[None, :] * 2)
    G = P[:, None, :] + (A[:, None, None] * np.cos(th)[None, :, None] * N[:, None, :] + B[:, None, None] * np.sin(th)[None, :, None] * Bn[:, None, :]) * ru[:, :, None]
    ne = pz(pre + 'epitelio', [3], 'Epitelio de la vellosidad (con ventana)', 'Villus epithelium (with a window)', '#f0b4a8', 'epi3', s={'3': [3]}, op=.42, i=var); ne.cur = lin('#f0b4a8')
    jv = [j % ring for j in range(13, 13 + ring - 9)]; malla_rejilla(ne, G[:, jv], cerrado_j=False)
    tp = P[-1] + T[-1] * A[-1] * (.28 if atrof else .7); ne.add(np.vstack([G[-1, jv], tp[None]]), [(i, i + 1, len(jv)) for i in range(len(jv) - 1)])
    nl = pz(pre + 'lamina', [3], 'Lámina propia (centro de la vellosidad)', 'Lamina propria (core of the villus)', '#f6d3c8', 'nucleo3', s={'3': [3]}, op=.3, i=var); nl.cur = lin('#f6d3c8')
    barrido_el(nl, P[1:], A[1:] * .84, B[1:] * .84, ring=18, cap0=False, cap1=True, rug=.05, ph=2.0)
    tend = .62 if atrof else .88; lt = np.linspace(-.22, tend, 40)
    Pl = np.array([P[0] + np.array([0, x * H, 0]) if x < 0 else np.array([np.interp(x, t, P[:, c]) for c in range(3)]) for x in lt])
    lq = pz(pre + 'quilifero', [3], 'Quilífero (capilar linfático central)', 'Lacteal (central lymphatic capillary)', '#fff0b8', 'lac', s={'3': [3]}, i=var); lq.cur = lin('#fff0b8')
    rlac = np.interp(lt, [-.22, 0, .5, .88], [W * .13, W * .13, W * .11, W * .08]); barrido_el(lq, Pl, rlac, rlac * .85, ring=14, cap0=False, cap1=True, rug=.08, ph=1.0)
    pa = pz(pre + 'arteriola', [3], 'Arteriola', 'Arteriole', '#e5484d', 'art', s={'3': [3]}, i=var); pa.cur = lin('#e5484d')
    pv = pz(pre + 'venula', [3], 'Vénula', 'Venule', '#6479e0', 'ven', s={'3': [3]}, i=var); pv.cur = lin('#6479e0')
    pc = pz(pre + 'capilares', [3], 'Capilares sanguíneos', 'Blood capillaries', '#c93a52', 'cap', s={'3': [3]}, i=var); pc.cur = lin('#c93a52')
    ta = np.linspace(-.22, .56 if atrof else .8, 34)
    def lado(tt, s, k):
        i = int(np.clip(np.searchsorted(t, np.clip(tt, 0, 1)), 0, n - 1)); return P[i] + N[i] * A[i] * s * k
    Pa = np.array([lado(x, .55, 1) if x >= 0 else np.array([P[0][0] + W * .17, x * H, P[0][2]]) for x in ta]); Pv = np.array([lado(x, .55, -1) if x >= 0 else np.array([P[0][0] - W * .17, x * H, P[0][2]]) for x in ta])
    tubo(pa, Pa, np.full(len(Pa), W * .055), 10, cap0=False, cap1=False, rug=.05); tubo(pv, Pv, np.full(len(Pv), W * .075), 10, cap0=False, cap1=False, rug=.05)
    nl_ = 3 if atrof else 9
    for q in range(nl_):
        tt = (.08 + .8 * q / max(1, nl_ - 1)) * (.6 if atrof else 1); i = int(np.clip(np.searchsorted(t, tt), 0, n - 1)); ang = rr.uniform(-1.3, 1.3) + (math.pi / 2 if q % 2 else -math.pi / 2)
        mid = P[i] + (N[i] * math.cos(ang) + Bn[i] * math.sin(ang)) * A[i] * .72 + T[i] * H * .025; mid2 = P[i] + (N[i] * math.cos(ang + .35) + Bn[i] * math.sin(ang + .35)) * A[i] * .74 + T[i] * H * .06
        path = smooth_path([lado(tt, .55, 1), P[i] + N[i] * A[i] * .55 + Bn[i] * B[i] * .3, mid, mid2, lado(tt + .05, .55, -1)], 22); tubo(pc, path, np.full(22, W * .04), 8, cap0=False, cap1=False, rug=.06, ph=q)
    cg = pz(pre + 'caliciformes', [3], 'Células caliciformes (esquema)', 'Goblet cells (schematic)', '#8ec5ea', 'cal', s={'3': [3]}, i=var); cg.cur = lin('#8ec5ea')
    for q in range(3 if atrof else 7):
        tt = .15 + .62 * q / 6 * (.6 if atrof else 1); i = int(np.clip(np.searchsorted(t, tt), 0, n - 1)); ang = math.pi * (.8 + .25 * math.sin(q * 2.1)) + (q % 3 - 1) * .3
        d = N[i] * math.cos(ang) + Bn[i] * math.sin(ang); c = P[i] + d * A[i] * .98
        cg.cur = lin('#8ec5ea'); Hc = W * .30; bs = c - d * (Hc * .55); FO.copa(cg, bs, d, Hc, W * .085, W * .028, 500 + q, ring=18, n=20, rug=.1)
        cg.cur = lin('#e6f5ff'); lobulo(cg, bs + d * Hc * .86, W * .045, (1, 1, 1), 600 + q, nu=8, nv=6, rug=.2)
    return P, A

def base_criptas(pre, W, atrof):
    """Base de la vellosidad: losa de mucosa con dos orificios de cripta (esquema, sin confirmar)."""
    nx = 44; ext = W * 2.1; xs = np.linspace(-ext, ext, nx); X, Z = np.meshgrid(xs, xs, indexing='ij'); prof = 15; y = .5 * ond(X, Z, 21, 3, (.08, .16))
    for cx, cz in ((-W * 1.05, .25 * W), (W * 1.05, -.2 * W)):
        r = ((X - cx) ** 2 + (Z - cz) ** 2) ** .5; y = y - prof * np.exp(-(r / (W * (.36 if atrof else .22))) ** 2.2)
    m = pz(pre + 'base', [3], 'Base con criptas (sin confirmar)', 'Base with crypts (unconfirmed)', '#e6a499', 'crip', s={'3': [3]}, i=['celiaquia'] if atrof else ['nor', 'acalasia', 'reflujo', 'ileo'])
    losa(m, X, Z, np.full_like(y, -(prof + 6.0)), y, lin('#eaa99f'), lin('#d9958a')); pinta(m, lambda V: 1 - .62 * np.clip(-V[:, 1] / prof, 0, 1) * (V[:, 1] > -prof - .5))

# ───────────────────────── paso 4: el enterocito ─────────────────────────
def columna(m, cx, cz, H, Wc, seed, y0=0.0):
    """Cuerpo del enterocito: célula cilíndrica irregular. Contorno poligonal con tres armónicos que giran con la altura, base más estrecha con pies irregulares, ensanchamiento a la altura del núcleo,
    hombro apical algo más estrecho y cúpula; el eje se tuerce un poco (esquema; la forma exacta no consta en los libros)."""
    rr = np.random.default_rng(seed); k = 30; th = np.linspace(0, 2 * math.pi, k, endpoint=False); ph = rr.uniform(0, 6.28, 4); a2, a3, a4 = rr.uniform(.10, .15), rr.uniform(.07, .11), rr.uniform(.05, .08)
    ys = np.linspace(y0, y0 + H, 28); G = []
    for y in ys:
        tt = (y - y0) / H
        env = (.5 + .5 * math.sin(math.pi / 2 * min(1, tt / .30))) * (1 + .09 * math.exp(-((tt - .27) / .16) ** 2)) * (1 - .10 * sst3(.82, 1.0, tt)) * (1 + .09 * math.sin(tt * 7 + seed) + .05 * math.sin(tt * 17 + 2 * seed)) * (1 - .12 * math.exp(-((tt - .62) / .12) ** 2))
        irr = 1 + a2 * np.cos(2 * th + ph[0] + 2.1 * tt) + a3 * np.cos(3 * th + ph[1] - 1.7 * tt) + a4 * np.cos(4 * th + ph[2] + 1.2 * tt) + (.22 * math.exp(-(tt / .05) ** 2)) * np.cos(5 * th + ph[3])
        r = Wc / 2 * env * irr
        if tt > .965: r = r * (1 - .35 * sst3(.965, 1.0, tt))
        dx = 4.2 * math.sin(tt * 2.6 + seed) * tt; dz = 2.8 * math.sin(tt * 2.0 + seed * 1.3) * tt
        G.append(np.column_stack([cx + dx + r * np.cos(th), np.full(k, y), cz + dz + r * np.sin(th)]))
    G = np.array(G); malla_rejilla(m, G, cerrado_j=True); tapa_abanico(m, G[0], (cx, y0 - 1.5, cz), invertir=True); tapa_abanico(m, G[-1], (G[-1][:, 0].mean(), y0 + H + 1.2, G[-1][:, 2].mean()))
    return G[-1]

sst3 = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(min(1.0, max(0.0, (x - a) / (b - a))))

def enterocitos():
    H, Wc = 62.0, 22.0; cel = pz('c_celulas', [3], 'Enterocitos (cuerpos celulares)', 'Enterocytes (cell bodies)', '#e9b9a8', 'cel', s={'3': [4]}, op=.40); cel.cur = lin('#e9b9a8')
    pos = [(-23.0, 0.0), (0.0, 0.0), (46.0, 2.0)]; tops = [columna(cel, cx, cz, H * hh, Wc * ww, 40 + q) for q, ((cx, cz), hh, ww) in enumerate(zip(pos, (1.0, .95, 1.04), (1.0, 1.08, .94)))]
    nu = pz('c_nucleos', [3], 'Núcleos', 'Nuclei', '#8a7bd8', 'nuc', s={'3': [4]}); nu.cur = lin('#8a7bd8')
    mi = pz('c_mitocondrias', [3], 'Mitocondrias', 'Mitochondria', '#f0abfc', 'mit', s={'3': [4]})
    for q, (cx, cz) in enumerate(pos + [(23.0, 0.0)]):
        SC.nucleo(nu, (cx + .5, 14.0 if q < 3 else 8.0, cz), 5.6 if q < 3 else 3.4, (.8, 1.3, .8), 70 + q, bend=.6); rr = np.random.default_rng(80 + q)
        for w in range(7 if q < 3 else 0):
            ang = rr.uniform(0, 6.28); rad = rr.uniform(3.0, 7.0); SC.mitocondria(mi, (cx + rad * math.cos(ang), rr.uniform(24, 46), cz + rad * math.sin(ang)), 2.6, .95, 90 + q * 10 + w, lado=1.0)
    un = pz('c_union', [3], 'Unión apical entre células', 'Apical junction between cells', '#fde68a', 'junt', s={'3': [4]}); un.cur = lin('#fde68a')
    for q, top in enumerate(tops):
        c0 = np.array([pos[q][0], top[0][1], pos[q][1]]); P = np.vstack([top, top[:1]]); P = c0 + (P - c0) * .93 + np.array([0, -2.2, 0]); tubo(un, P, np.full(len(P), .75), 6, cap0=False, cap1=False, rug=.1, ph=q)
    cg = pz('c_caliciforme', [3], 'Célula caliciforme', 'Goblet cell', '#8ec5ea', 'cal4', s={'3': [4]}, op=.62); cg.cur = lin('#8ec5ea')
    FO.copa(cg, np.array([23.0, 0.0, 0.0]), (0, 1, 0), 60.0, 10.5, 2.9, 5, ring=24, n=30, rug=.08)
    mu = pz('c_moco', [3], 'Gránulos de moco', 'Mucus granules', '#d6efff', 'moco', s={'3': [4]}); mu.cur = lin('#d6efff'); rr = np.random.default_rng(6)
    for q in range(24): lobulo(mu, (23 + rr.uniform(-6.2, 6.2), 47 + rr.uniform(-5, 9), rr.uniform(-6.2, 6.2)), rr.uniform(1.3, 1.9), (1, 1, 1), 700 + q, nu=8, nv=6, rug=.2)
    lb = pz('c_lamina_basal', [3], 'Lámina basal', 'Basal lamina', '#b7a6f5', 'lb', s={'3': [4]}, op=.85)
    xs = np.linspace(-44, 66, 56); zs = np.linspace(-26, 30, 40); X, Z = np.meshgrid(xs, zs, indexing='ij'); Y = -3.6 + 1.1 * ond(X, Z, 31, 3, (.06, .2)); losa(lb, X, Z, Y - 1.6, Y, lin('#c8bcf8'), lin('#9d8de8'))
    cp = pz('c_capilar', [3], 'Capilar sanguíneo', 'Blood capillary', '#c93a52', 'cap4', s={'3': [4]}); cp.cur = lin('#c93a52')
    tubo(cp, smooth_path([(-52, -15, -4), (-26, -14.5, -6), (0, -15.5, -2), (26, -15, -5), (70, -14, -3)], 40), 6.5 * (1 + .14 * np.sin(np.linspace(0, 11, 40)) + .06 * np.sin(np.linspace(0, 29, 40))), 14, cap0=False, cap1=False, rug=.1, ph=2)
    return tops, pos

def microvellosidades(m, pos, tops, ncel=48, H=7.5, seed=5, Wm=.95):
    rr = np.random.default_rng(seed)
    for q, top in enumerate(tops):
        cx, cz = pos[q]; cen = top.mean(0); y = cen[1] + 1.0; rad = np.linalg.norm(top[:, [0, 2]] - cen[[0, 2]], axis=1).mean() * .88
        for i in range(ncel):
            a = rr.uniform(0, 6.28); r = rad * math.sqrt(rr.uniform(0, 1)); m.cur = _c('#f2c4b4', .06, rr)
            dedo(m, np.array([cx + r * math.cos(a), y, cz + r * math.sin(a)]), [rr.uniform(-.1, .1), 1, rr.uniform(-.1, .1)], H * rr.uniform(.85, 1.15), Wm * rr.uniform(.8, 1.15), int(rr.integers(1, 1e6)), ring=6, n=6, aplana=.95, rug=.05, curva=.05, punta=.15)

# ───────────────────────── paso 5: el borde en cepillo ─────────────────────────
def cepillo():
    xs = np.linspace(-26, 26, 56); X, Z = np.meshgrid(xs, xs, indexing='ij'); Y = .7 * ond(X, Z, 51, 3, (.1, .3))
    me = pz('b_membrana', [3], 'Membrana apical', 'Apical membrane', '#e9b8a6', 'memb', s={'3': [5]}); losa(me, X, Z, Y - 5.0, Y, lin('#eec0ae'), lin('#d9a392'))
    mv = pz('b_micro', [3], 'Microvellosidades (borde en cepillo)', 'Microvilli (brush border)', '#f2c4b4', 'mv', s={'3': [5]}); rr = np.random.default_rng(53); sp = 3.1
    for j, z in enumerate(np.arange(-24, 25, sp)):
        for x in np.arange(-24, 25, sp):
            xx = x + (sp / 2 if j % 2 else 0) + rr.uniform(-.55, .55); zz = z + rr.uniform(-.5, .5)
            if abs(xx) > 25 or abs(zz) > 25: continue
            mv.cur = _c('#f4c8b8', .06, rr); dedo(mv, np.array([xx, 0.0, zz]), [rr.uniform(-.2, .2), 1, rr.uniform(-.2, .2)], rr.uniform(24, 38), rr.uniform(1.7, 2.4), int(rr.integers(1, 1e6)), ring=8, n=10, aplana=.9, rug=.14, curva=.12, punta=.3)
    gl = pz('b_glicocalix', [3], 'Glicocálix', 'Glycocalyx', '#bfe3ff', 'glic', s={'3': [5]}, op=.8); gl.cur = lin('#bfe3ff')
    for q in range(240):
        x = rr.uniform(-24, 24); z = rr.uniform(-24, 24); y0 = rr.uniform(6, 30); L = rr.uniform(3, 6); a = rr.uniform(0, 6.28)
        P = smooth_path([[x, y0, z], [x + L * .4 * math.cos(a), y0 + L * .5, z + L * .4 * math.sin(a)], [x + L * math.cos(a), y0 + L * .9, z + L * math.sin(a)]], 6); tubo(gl, P, np.full(6, .17), 4, cap0=False, cap1=True)
    en = pz('b_enzimas', [3], 'Enzimas y transportadores del borde en cepillo (esquema)', 'Brush-border enzymes and transporters (schematic)', '#fb923c', 'enz', s={'3': [5]}); en.cur = lin('#fb923c')
    for q in range(46): lobulo(en, (rr.uniform(-24, 24), rr.uniform(.8, 3.0), rr.uniform(-24, 24)), rr.uniform(.9, 1.4), (1, 1.2, 1), 900 + q, nu=8, nv=6, rug=.2)
    for nm_, col, es, en_, sd in (('tpl_glu', '#fb923c', 'Glucosa', 'Glucose', 1), ('tpl_aa', '#22d3ee', 'Aminoácido', 'Amino acid', 2), ('tpl_grasa', '#fde047', 'Micela de grasa emulsionada', 'Emulsified fat micelle', 3), ('tpl_quilo', '#fffbeb', 'Quilomicrón', 'Chylomicron', 4)):
        q = pz(nm_, [0], es, en_, col, nm_[4:]); q.cur = lin(col); lobulo(q, (0, 0, 0), 1.0, (1, .9, 1), 30 + sd, nu=10, nv=7, rug=.2)

def pared(V3):
    rr = np.random.default_rng(12); X, Z, top = bloque(); vellosidades_bloque(X, Z, top); plexos_y_vasos(rr)
    X2, Z2, top2 = segmento(); villi_segmento(X2, Z2, top2, False); villi_segmento(X2, Z2, top2, True)
    H, W = 110.0, 40.0; P1, A1 = vellosidad('v_', H, W, False); base_criptas('v_', W, False); P2, A2 = vellosidad('va_', 34.0, 52.0, True); base_criptas('va_', 52.0, True)
    EXTRA['vil'] = dict(H=H, W=W, P=np.round(P1, 1).tolist(), A=np.round(A1, 2).tolist(), Ha=34.0, Wa=52.0, Pa=np.round(P2, 1).tolist(), Aa=np.round(A2, 2).tolist())
    tops, pos = enterocitos(); mv = pz('c_micro', [3], 'Microvellosidades', 'Microvilli', '#f2c4b4', 'mv4', s={'3': [4]}); microvellosidades(mv, pos + [], tops, ncel=84)
    EXTRA['cel'] = dict(pos=[list(p) for p in pos], H=62.0); cepillo()
    for k in ('w_serosa', 'w_long', 'w_circ', 'w_sub', 'w_mm', 'w_mucosa', 'w_villi', 'w_plexo_m', 'w_plexo_s', 'w_arteria', 'w_vena'): V3[k] = {3: [1]}
    for k in ('p_pared', 'p_mucosa', 'p_villi', 'p_villi_atr'): V3[k] = {3: [2]}
    for k in ('c_celulas', 'c_nucleos', 'c_mitocondrias', 'c_union', 'c_caliciforme', 'c_moco', 'c_lamina_basal', 'c_capilar', 'c_micro'): V3[k] = {3: [4]}
    for k in ('b_membrana', 'b_micro', 'b_glicocalix', 'b_enzimas'): V3[k] = {3: [5]}
    for k in ('tpl_glu', 'tpl_aa', 'tpl_grasa', 'tpl_quilo'): V3[k] = {0: None}
    for pre in ('v_', 'va_'):
        for k in ('epitelio', 'lamina', 'quilifero', 'arteriola', 'venula', 'capilares', 'caliciformes', 'base'): V3[pre + k] = {3: [3]}
