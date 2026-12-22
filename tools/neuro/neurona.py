#!/usr/bin/env python3
"""B11.6 · Neurona y glía (esquema ampliado, NO a escala) con Blender: construye micro/neurona.glb y micro/neurona.json. Sin primitivas.

Uso (desde la raíz del repositorio):
  "X:/software/Blender 5.2/blender.exe" -b -P tools/neuro/neurona.py -- micro

Método (como tools/vision/retina.py y data/vias.glb): ninguna pieza sale de un cubo, una esfera o un cilindro de Blender. Todo se calcula aquí con numpy y se pasa a
Blender con from_pydata:
  · tubos barridos con radio variable (dendritas, axón, procesos gliales, cilios, espinas con cuello y cabeza); el cuerpo celular de una célula es un engrosamiento del tubo;
  · cuerpos celulares como superficies cerradas de radio variable por dirección (armónicos al azar + abultamientos hacia cada prolongación), no una esfera deformada a mano;
  · vainas de mielina como cinta enrollada en espiral alrededor del axón (el oligodendrocito y la célula de Schwann «envuelven» el axón, PRO p. 295 C-D) o como manguito con
    extremos que se adelgazan (paranodos);
  · pies perivasculares como láminas finas curvadas sobre la pared del capilar.
Las semillas fijas hacen el resultado reproducible. Unidades arbitrarias (≈ µm de esquema): el tamaño relativo NO es el real y la escena lo dice.
Sistema: (x, y, z) del esquema; Blender (X, Y, Z) = (x, −z, y), el exportador glTF (y arriba) devuelve el esquema.

Contenido por vista (prefijo de cada pieza):
  n1_  neurona: soma, dendritas, espinas, cono axónico, axón (curvo), vaina de mielina, nodos de Ranvier, ramas y botones terminales
  c2_  conducción: axón mielínico (rectilíneo, 5 internodos y 4 nodos) frente a axón amielínico, mismo calibre
  m3_  mielina: oligodendrocito con 4 axones (SNC); célula de Schwann con un axón y célula de Schwann con varios axones sin mielina (SNP)
  a4_  astrocito protoplasmático con pies perivasculares sobre un capilar, y astrocito fibroso entre axones
  g5_  microglía ramificada y células ependimarias con cilios
"""
import json, math, os, sys
import numpy as np
import bpy

SAL = sys.argv[sys.argv.index('--') + 1] if '--' in sys.argv else 'micro'
RNG = np.random.default_rng(1106)

# ───────────────────────── utilidades geométricas ─────────────────────────
def nrm(v):
    n = np.linalg.norm(v, axis=-1, keepdims=True)
    return v / np.where(n == 0, 1, n)

def smooth_path(ctrl, n):
    """Catmull-Rom por los puntos de control, n puntos."""
    P = np.asarray(ctrl, float)
    if len(P) < 3:
        t = np.linspace(0, 1, n)[:, None]
        return P[0] * (1 - t) + P[-1] * t
    Q = np.vstack([2 * P[0] - P[1], P, 2 * P[-1] - P[-2]])
    out = []
    seg = len(P) - 1
    for i in range(n):
        u = i / (n - 1) * seg
        k = min(int(u), seg - 1); t = u - k
        p0, p1, p2, p3 = Q[k], Q[k + 1], Q[k + 2], Q[k + 3]
        out.append(.5 * ((2 * p1) + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t + (-p0 + 3 * p1 - 3 * p2 + p3) * t ** 3))
    return np.array(out)

def frames(P):
    T = nrm(np.gradient(P, axis=0))
    a = np.array([0., 0., 1.]) if abs(T[0][2]) < .9 else np.array([0., 1., 0.])
    N = [nrm(np.cross(T[0], a))]
    for i in range(1, len(P)):
        n = N[-1] - T[i] * np.dot(N[-1], T[i])
        N.append(nrm(n) if np.linalg.norm(n) > 1e-9 else N[-1])
    N = np.array(N); B = np.cross(T, N)
    return T, N, B

class Malla:
    """Acumula vértices y triángulos de una pieza."""
    def __init__(self): self.V = []; self.F = []
    def n(self): return sum(len(v) for v in self.V)
    def add(self, V, F):
        o = self.n(); self.V.append(np.asarray(V, float)); self.F.extend([[a + o for a in f] for f in F])
    def arr(self): return np.vstack(self.V) if self.V else np.zeros((0, 3))

def tubo(m, P, R, ring=10, cap0=True, cap1=True, twist=0.0, rug=0.0, ph=0.0):
    """Tubo barrido por P (n,3) con radios R (n,) (o escalar). Tapas abovedadas."""
    P = np.asarray(P, float); n = len(P); R = np.broadcast_to(np.asarray(R, float), (n,)).copy()
    T, N, B = frames(P)
    th = np.linspace(0, 2 * math.pi, ring, endpoint=False)
    V = []; F = []
    for i in range(n):
        for j, t in enumerate(th):
            k = 1 + rug * (.6 * math.sin(2 * t + ph + .31 * i) + .4 * math.sin(3 * t - 1.3 * ph + .17 * i + 1.0)) if rug else 1.0
            V.append(P[i] + R[i] * k * (math.cos(t + twist * i) * N[i] + math.sin(t + twist * i) * B[i]))
    for i in range(n - 1):
        for j in range(ring):
            a, b, c, d = i * ring + j, i * ring + (j + 1) % ring, (i + 1) * ring + (j + 1) % ring, (i + 1) * ring + j
            F += [(a, b, c), (a, c, d)]
    if cap0:
        V.append(P[0] - T[0] * max(R[0], 1e-3) * .7); c0 = len(V) - 1
        F += [(c0, (j + 1) % ring, j) for j in range(ring)]
    if cap1:
        V.append(P[-1] + T[-1] * max(R[-1], 1e-3) * .7); c1 = len(V) - 1; o = (n - 1) * ring
        F += [(c1, o + j, o + (j + 1) % ring) for j in range(ring)]
    m.add(V, F)

def ruido(d, k=5, amp=1.0, semilla=0):
    """Ruido suave sobre direcciones unitarias d (...,3): suma de ondas con fase al azar."""
    r = np.random.default_rng(semilla)
    s = 0
    for q in range(k):
        f = r.normal(size=3); f = f / np.linalg.norm(f) * r.uniform(1.2, 3.2)
        s = s + r.uniform(.4, 1) * np.sin(d @ f + r.uniform(0, 6.28))
    return amp * s / k

def cuerpo(m, c, R, esc=(1, 1, 1), abult=(), nu=40, nv=28, rug=.10, semilla=0, rot=None):
    """Superficie cerrada de radio variable por dirección: R·(1+ruido) + abultamientos [(dir, amplitud, apertura)] hacia las prolongaciones."""
    c = np.asarray(c, float)
    V = []; F = []
    top = np.array([0., 0., 1.])
    rows = []
    for i in range(1, nv):
        ph = math.pi * i / nv
        rows.append([(math.sin(ph) * math.cos(2 * math.pi * j / nu), math.sin(ph) * math.sin(2 * math.pi * j / nu), math.cos(ph)) for j in range(nu)])
    D = np.array([top] + [p for r in rows for p in r] + [-top])
    r = R * (1 + ruido(D, 5, rug, semilla))
    for (dr, amp, ap) in abult:
        dr = nrm(np.asarray(dr, float)); r = r + R * amp * np.exp(-(1 - D @ dr) / ap)
    P = D * r[:, None] * np.asarray(esc)
    if rot is not None: P = P @ np.asarray(rot).T
    P = P + c
    V = P
    F = []
    n0 = len(D) - 1
    F += [(0, 1 + (j + 1) % nu, 1 + j) for j in range(nu)]
    for i in range(nv - 2):
        for j in range(nu):
            a = 1 + i * nu + j; b = 1 + i * nu + (j + 1) % nu; cc = 1 + (i + 1) * nu + (j + 1) % nu; d = 1 + (i + 1) * nu + j
            F += [(a, b, cc), (a, cc, d)]
    o = 1 + (nv - 2) * nu
    F += [(n0, o + j, o + (j + 1) % nu) for j in range(nu)]
    m.add(V, F)
    return c + 0 * R

def punto_sup(c, R, d, esc=(1, 1, 1)):
    """Punto de la superficie aproximada (cuerpo) en la dirección d."""
    return np.asarray(c, float) + nrm(np.asarray(d, float)) * R * np.asarray(esc)

def cinta(m, x0, x1, r0, vueltas, grosor, na_por_vuelta=22, nx=6, cono=.0, y0=0., z0=0., fase=0.):
    """Cinta enrollada en espiral alrededor de un eje paralelo a x que pasa por (·, y0, z0): la mielina compacta vista como lamelas (radio crece con la vuelta)."""
    na = max(8, int(vueltas * na_por_vuelta)); V = []; F = []
    for i in range(nx):
        for j in range(na):
            a = j / (na - 1) * vueltas * 2 * math.pi
            u = a / (vueltas * 2 * math.pi)
            xa = x0 + cono * u; xb = x1 - cono * u
            x = xa + (xb - xa) * i / (nx - 1)
            r = r0 + grosor * (a / (2 * math.pi))
            V.append((x, y0 + r * math.cos(a + fase), z0 + r * math.sin(a + fase)))
    for i in range(nx - 1):
        for j in range(na - 1):
            a, b, c, d = i * na + j, i * na + j + 1, (i + 1) * na + j + 1, (i + 1) * na + j
            F += [(a, b, c), (a, c, d)]
    m.add(V, F)

def manguito(m, x0, x1, ra, rm, ring=14, n=22, y0=0., z0=0., paran=.14):
    """Manguito de mielina compacta (internodo) con extremos que se adelgazan hasta el axón (paranodos). Eje paralelo a x."""
    xs = np.linspace(x0, x1, n)
    t = (xs - x0) / (x1 - x0)
    e = np.minimum(t, 1 - t) / paran
    s = np.clip(e, 0, 1); s = s * s * (3 - 2 * s)
    R = ra * 1.03 + (rm - ra * 1.03) * s
    P = np.stack([xs, np.full(n, y0), np.full(n, z0)], 1)
    tubo(m, P, R, ring, cap0=False, cap1=False)

def pata(m, c0, x0, x1, a0, a1, r0, r1, nx=8, na=8, sem=0, bulto=0.0, expo=.6, borde=.55):
    """Lámina fina curvada sobre un tubo de eje x que pasa por c0=(y,z): pie perivascular de un astrocito. Borde ondulado, dos superficies unidas por los bordes."""
    rr = np.random.default_rng(sem)
    ph = rr.uniform(0, 6.28, 3)
    V = []; F = []
    for cara, r in enumerate((r0, r1)):
        for i in range(nx):
            for j in range(na):
                u = i / (nx - 1); v = j / (na - 1)
                # contorno de hoja: ancho en x y en ángulo se estrechan en los extremos
                ax = (u - .5) * 2; av = (v - .5) * 2
                w = max(0.0, 1 - (ax * ax + av * av) ** (1.0) * borde) ** expo * (1 + .12 * math.sin(3 * math.atan2(av, ax) + ph[0]))
                xc = (x0 + x1) / 2 + (x1 - x0) / 2 * ax * (w if cara == 0 else w)
                ac = (a0 + a1) / 2 + (a1 - a0) / 2 * av * w
                rad = r + (bulto * math.exp(-(ax * ax * 2 + av * av * 2.5)) * w if cara == 1 else 0)
                V.append((xc, c0[0] + rad * math.cos(ac), c0[1] + rad * math.sin(ac)))
    n = nx * na
    for cara in (0, 1):
        for i in range(nx - 1):
            for j in range(na - 1):
                a, b, c, d = cara * n + i * na + j, cara * n + i * na + j + 1, cara * n + (i + 1) * na + j + 1, cara * n + (i + 1) * na + j
                F += [(a, b, c), (a, c, d)] if cara == 0 else [(a, c, b), (a, d, c)]
    def borde(i0, j0, i1, j1):
        a, b = i0 * na + j0, i1 * na + j1
        F.extend([(a, b, n + b), (a, n + b, n + a)])
    for i in range(nx - 1): borde(i, 0, i + 1, 0); borde(i, na - 1, i + 1, na - 1)
    for j in range(na - 1): borde(0, j, 0, j + 1); borde(nx - 1, j, nx - 1, j + 1)
    m.add(V, F)

def lamina(m, x0, x1, z0, z1, y, amp, nx=24, nz=10, sem=0):
    """Superficie ondulada de borde irregular (el techo de la cavidad con el líquido): no es un plano ni una caja."""
    rr = np.random.default_rng(sem); f = rr.uniform(0, 6.28, 4); V = []; F = []
    for i in range(nx):
        for j in range(nz):
            u = i / (nx - 1); v = j / (nz - 1)
            xe = x0 + (x1 - x0) * u + 4 * math.sin(2.7 * v + f[0]) * (1 - abs(2 * u - 1) ** 2)
            ze = z0 + (z1 - z0) * v + 3 * math.sin(3.1 * u + f[1])
            V.append((xe, y + amp * math.sin(.09 * xe + .22 * ze + f[2]) + amp * .6 * math.cos(.05 * xe - .3 * ze + f[3]), ze))
    for i in range(nx - 1):
        for j in range(nz - 1):
            a, b, c, d = i * nz + j, i * nz + j + 1, (i + 1) * nz + j + 1, (i + 1) * nz + j
            F += [(a, b, c), (a, c, d)]
    m.add(V, F)

def lamina_v(m, x0, x1, y0, y1, z, amp, nx=24, ny=8, sem=0):
    """Pared ondulada y de borde irregular (vista de frente de la cavidad)."""
    rr = np.random.default_rng(sem); f = rr.uniform(0, 6.28, 3); V = []; F = []
    for i in range(nx):
        for j in range(ny):
            u = i / (nx - 1); v = j / (ny - 1)
            V.append((x0 + (x1 - x0) * u + 3 * math.sin(2.3 * v + f[0]), y0 + (y1 - y0) * v + 2.5 * math.sin(3.3 * u + f[1]), z + amp * math.sin(.07 * (x0 + (x1 - x0) * u) + 1.9 * v + f[2])))
    for i in range(nx - 1):
        for j in range(ny - 1):
            a, b, c, d = i * ny + j, i * ny + j + 1, (i + 1) * ny + j + 1, (i + 1) * ny + j
            F += [(a, b, c), (a, c, d)]
    m.add(V, F)

# ───────────────────────── ramificación de árboles ─────────────────────────
def crece(rr, p, d, L, r0, r1, prof, ang=.55, ramas=2, plano=0.5, paso=7.0, salida=None, lim=None):
    """Crece un árbol: devuelve lista de segmentos (puntos, radios). d dirección inicial; cada segmento acaba bifurcándose."""
    n = max(3, int(L / paso)); pts = [np.array(p, float)]; d = nrm(np.asarray(d, float))
    for i in range(n):
        d = nrm(d + rr.normal(size=3) * np.array([.18, .18, .18 * plano]))
        pts.append(pts[-1] + d * L / n)
    ctrl = np.array(pts)
    R = np.linspace(r0, r1, len(ctrl))
    seg = [(ctrl, R)] if salida is None else salida
    if salida is not None: salida.append((ctrl, R))
    if prof > 0:
        for k in range(ramas):
            # eje de giro perpendicular a d, con componente en el plano
            e = nrm(np.cross(d, rr.normal(size=3) * np.array([1, 1, plano])) + 1e-9)
            s = (1 if k == 0 else -1) * (ang + rr.uniform(-.15, .2))
            d2 = nrm(d * math.cos(s) + e * math.sin(s))
            crece(rr, ctrl[-1], d2, L * rr.uniform(.72, .9), r1 * 1.05, r1 * .62, prof - 1, ang, ramas, plano, paso, salida)
    return salida if salida is not None else seg

def espinas(m, rr, segs, cada=5.0, long_=(2.0, 3.6), prob=.85, rad_max=1.4):
    """Espinas dendríticas: cuello fino y cabeza redondeada en los segmentos finos (radio ≤ rad_max)."""
    n = 0
    for (P, R) in segs:
        if R[-1] > rad_max: continue
        T, Nn, B = frames(P)
        k = 0
        for i in range(1, len(P) - 1):
            if R[i] > rad_max: continue
            k += 1
            if rr.uniform() > prob * min(1, 1.0): continue
            ang = rr.uniform(0, 6.28); dd = math.cos(ang) * Nn[i] + math.sin(ang) * B[i]
            L = rr.uniform(*long_); r = R[i]
            base = P[i] + dd * r * .8
            perp = nrm(np.cross(dd, T[i]))
            dd2 = nrm(dd + perp * rr.normal() * .35)
            ctrl = np.array([base, base + dd2 * L * .35, base + dd2 * L * .7, base + dd2 * L * .88, base + dd2 * L])
            ra = np.array([r * .42, r * .26, r * .28, r * .68, r * .30])
            tubo(m, smooth_path(ctrl, 9), np.interp(np.linspace(0, 4, 9), np.arange(5), ra), 6)
            n += 1
    return n

# ───────────────────────── ensamblado de piezas ─────────────────────────
PIEZAS = {}   # nombre → Malla
META = {}     # nombre → dict (vista, es, en, color, op, rol)
def pieza(nombre, vista, es, en, color, op=1.0, rol=''):
    PIEZAS[nombre] = Malla(); META[nombre] = dict(v=vista, es=es, en=en, c=color, op=op, rol=rol)
    return PIEZAS[nombre]

LAB = []   # (vista, id, pieza, punto preferido): la página elige un vértice VISIBLE de la pieza cercano a ese punto
def lab(v, id_, pz, p): LAB.append(dict(v=v, k=id_, p=pz, q=[round(float(x), 2) for x in p]))
def rot_z(a): c, s = math.cos(a), math.sin(a); return np.array([[c, -s, 0], [s, c, 0], [0, 0, 1.]])

# ─── Vista 1: neurona entera (no a escala: el axón está muy acortado y curvado) ───
def vista_neurona():
    rr = np.random.default_rng(11)
    soma = pieza('n1_soma', 1, 'Cuerpo celular (soma)', 'Cell body (soma)', '#8b5cf6')
    den = pieza('n1_dendritas', 1, 'Dendritas', 'Dendrites', '#a78bfa')
    esp = pieza('n1_espinas', 1, 'Espinas dendríticas', 'Dendritic spines', '#f5d0fe')
    cono = pieza('n1_cono', 1, 'Cono axónico', 'Axon hillock', '#38bdf8')
    ax = pieza('n1_axon', 1, 'Axón', 'Axon', '#60a5fa', rol='axon')
    mie = pieza('n1_mielina', 1, 'Vaina de mielina', 'Myelin sheath', '#e2e8f0', .55)
    nod = pieza('n1_nodos', 1, 'Nodos de Ranvier', 'Nodes of Ranvier', '#fde047')
    ter = pieza('n1_terminales', 1, 'Ramas terminales del axón', 'Axon terminal branches', '#60a5fa')
    bot = pieza('n1_botones', 1, 'Botones terminales', 'Terminal boutons', '#f472b6')
    C = np.array([0., 0., 0.]); R = 21.0
    dend_dirs = [(-1, .55, .2), (-.8, -.7, -.15), (-.25, 1, .1), (-.35, -1, .25), (-1, -.05, -.3)]
    abult = [(d, .55, .10) for d in dend_dirs] + [((1, -.35, 0), .55, .08)]
    cuerpo(soma, C, R, (1.2, 1.0, .85), abult, nu=44, nv=30, rug=.12, semilla=3)
    segs = []
    for k, d in enumerate(dend_dirs):
        d = nrm(np.array(d, float)); p0 = C + d * R * 1.05 * np.array([1.25, 1, .85])
        crece(rr, p0, d, 62, 4.6, 3.0, 2, ang=.62, plano=.5, paso=7, salida=segs)
    for (P, Rr) in segs:
        tubo(den, smooth_path(P, max(5, len(P) * 2)), np.interp(np.linspace(0, len(P) - 1, max(5, len(P) * 2)), np.arange(len(P)), Rr), 10)
    espinas(esp, np.random.default_rng(5), [(smooth_path(P, max(5, len(P) * 3)), np.interp(np.linspace(0, len(P) - 1, max(5, len(P) * 3)), np.arange(len(P)), Rr)) for (P, Rr) in segs], rad_max=3.2, prob=.9)
    # cono axónico y axón: trayecto curvo (S suave) acortado
    s0 = C + np.array([R * 1.18, -R * .3, 0])
    ctrl = np.array([s0, s0 + [14, -5, 0], s0 + [34, -12, 2], s0 + [64, -26, 4], s0 + [106, -44, 2], s0 + [150, -52, -2],
                     s0 + [196, -46, 0], s0 + [238, -34, 3], s0 + [276, -34, 2], s0 + [316, -48, 0], s0 + [346, -52, 0]])
    path = smooth_path(ctrl, 330)
    L = np.r_[0, np.cumsum(np.linalg.norm(np.diff(path, axis=0), axis=1))]
    nc = int(np.searchsorted(L, 26))
    tc = np.linspace(0, 1, nc + 1)
    Rc = 2.7 + (11.0 - 2.7) * (1 - tc) ** 2.2   # cono: ancho en la base y estrecho en el segmento inicial (cóncavo)
    # extiende un poco hacia dentro del soma para fundirse con él
    pre = path[0] - nrm(path[1] - path[0]) * 5
    tubo(cono, np.vstack([pre, path[:nc + 1]]), np.r_[13.0, Rc], 14, cap0=False, cap1=False)
    ra = 2.7
    # internodos: desde L=70, 4 internodos de 62 con nodos de 3
    estaciones = [L[nc]]
    ini = 70.0; lint = 50.0; gap = 4.0
    inter = []
    x = ini
    while x + lint < L[-1] - 36 and len(inter) < 4:
        inter.append((x, x + lint)); x += lint + gap
    fin_ax = inter[-1][1] + 46
    i_fin = int(np.searchsorted(L, fin_ax))
    tubo(ax, path[nc:i_fin + 1], ra, 10, cap0=False)
    def tramo(a, b):
        ia, ib = int(np.searchsorted(L, a)), int(np.searchsorted(L, b))
        return path[ia:ib + 1], L[ia:ib + 1]
    for (a, b) in inter:
        P, LL = tramo(a, b)
        t = (LL - a) / (b - a); e = np.clip(np.minimum(t, 1 - t) / .13, 0, 1); e = e * e * (3 - 2 * e)
        tubo(mie, P, ra * 1.04 + (5.6 - ra * 1.04) * e, 14, cap0=False, cap1=False)
    for k in range(len(inter) - 1):
        a, b = inter[k][1], inter[k + 1][0]
        P, LL = tramo(a - .6, b + .6)
        tubo(nod, P, ra * 1.12, 10, cap0=False, cap1=False)
    # ramas terminales: 3 ramas que se dividen en 2; cada punta acaba en un botón (engrosamiento con cuello)
    pe = path[i_fin]; dd = nrm(path[i_fin] - path[i_fin - 3])
    e0 = nrm(np.cross(dd, [0, 0, 1.]))
    bot_pts = []
    for k, sg in enumerate((-.75, 0.0, .8)):
        d2 = nrm(dd * math.cos(sg) + e0 * math.sin(sg) + np.array([0, 0, .15 * sg]))
        L2 = 22 + 6 * k
        Pc = smooth_path([pe, pe + d2 * L2 * .35 + [0, 0, 1.2 * k], pe + d2 * L2 * .7, pe + d2 * L2], 12)
        tubo(ter, Pc, np.linspace(ra * .9, ra * .6, 12), 8, cap0=False, cap1=False)
        pm = Pc[-1]
        for s2 in (-.55, .5):
            d3 = nrm(d2 * math.cos(s2) + nrm(np.cross(d2, [0, 0, 1.])) * math.sin(s2) + np.array([0, 0, .3 * s2]))
            Q = smooth_path([pm, pm + d3 * 7, pm + d3 * 13], 6)
            tubo(ter, Q, np.linspace(ra * .6, ra * .45, 6), 7, cap0=False, cap1=False)
            pb = Q[-1]
            tubo(bot, smooth_path([pb - d3 * .4, pb + d3 * 2.0, pb + d3 * 4.2, pb + d3 * 6.4, pb + d3 * 8.2], 14), np.interp(np.linspace(0, 4, 14), np.arange(5), [.9, 3.0, 4.4, 3.6, .8]), 14, rug=.05, ph=k + s2)
            bot_pts.append(pb + d3 * 4.2)
    Pc = [bot_pts[-1]] * 4
    # un par de ramas colaterales más cortas con botón, para que no parezca una sola salida
    for (fa, sg) in ((inter[1][0] + 30, 1), (inter[2][0] + 28, -1)):
        pass
    pt = lambda l: path[int(np.searchsorted(L, l))]
    lab(1, 'soma', 'n1_soma', C + [4, 12, 8]); lab(1, 'den', 'n1_dendritas', segs[0][0][3]); lab(1, 'esp', 'n1_espinas', segs[2][0][-2]); lab(1, 'cono', 'n1_cono', path[int(nc * .5)])
    lab(1, 'axon', 'n1_axon', pt(L[nc] + 22)); lab(1, 'mie', 'n1_mielina', pt((inter[0][0] + inter[0][1]) / 2)); lab(1, 'nodo', 'n1_nodos', pt(inter[1][0] - gap / 2))
    lab(1, 'boton', 'n1_botones', bot_pts[-1])
    return dict(soma_c=C, R=R, i_fin=i_fin, inter=inter, path=path, L=L)

# ─── Vista 2: conducción continua frente a saltatoria (ejes rectos paralelos a x) ───
def vista_conduccion():
    ax1 = pieza('c2_axon_mielinico', 2, 'Axón mielínico', 'Myelinated axon', '#60a5fa', rol='axon_salt')
    mie = pieza('c2_mielina', 2, 'Vaina de mielina (internodos)', 'Myelin sheath (internodes)', '#e2e8f0', .5)
    nod = pieza('c2_nodos', 2, 'Nodos de Ranvier', 'Nodes of Ranvier', '#fde047', rol='nodos')
    ax2 = pieza('c2_axon_amielinico', 2, 'Axón amielínico', 'Unmyelinated axon', '#60a5fa', rol='axon_cont')
    x0 = -100.0; Lx = 200.0; ra = 4.2
    y1, y2 = 30.0, -30.0
    nint = 4; gap = 4.0; lint = (Lx - gap * (nint - 1)) / nint
    xs = np.linspace(x0, x0 + Lx, 120)
    P1 = np.stack([xs, np.full_like(xs, y1) + 0.9 * np.sin(xs / 31), np.zeros_like(xs)], 1)
    ex = np.clip(np.minimum(np.linspace(0, 1, len(xs)), 1 - np.linspace(0, 1, len(xs))) / .07, 0, 1); ex = ex * ex * (3 - 2 * ex)
    Rax = ra * (.5 + .5 * ex) * (1 + .04 * np.sin(xs / 9.0))
    tubo(ax1, P1, Rax, 12, cap0=True, cap1=True, rug=.04)
    nodos_x = []
    for k in range(nint):
        a = x0 + k * (lint + gap); b = a + lint
        cinta(mie, a, b, ra * 1.06, 2.4, 1.0, 24, 9, cono=3.0, y0=y1, z0=0, fase=.7 + k)
        # el manguito sigue el eje recto (la ondulación del axón es < 1 unidad, dentro del grosor de la vaina)
        if k < nint - 1:
            nodos_x.append(b + gap / 2)
            xs2 = np.linspace(b - .5, b + gap + .5, 8)
            tubo(nod, np.stack([xs2, np.full_like(xs2, y1) + 0.9 * np.sin(xs2 / 31), np.zeros_like(xs2)], 1), ra * 1.14, 12, cap0=False, cap1=False)
    P2 = np.stack([xs, np.full_like(xs, y2) + 0.9 * np.sin(xs / 29 + 1), np.zeros_like(xs)], 1)
    tubo(ax2, P2, Rax * (1 + .05 * np.sin(xs / 5.0 + 1)), 12, cap0=True, cap1=True, rug=.06, ph=2.0)
    lab(2, 'axs', 'c2_axon_mielinico', (x0 + 10, y1, 3)); lab(2, 'mie', 'c2_mielina', (x0 + 1.5 * (lint + gap), y1, 6)); lab(2, 'nodo', 'c2_nodos', (nodos_x[1], y1, 3.5)); lab(2, 'axa', 'c2_axon_amielinico', (x0 + 90, y2, 3))
    META['c2_axon_mielinico']['nx'] = [float(v) for v in nodos_x]
    META['c2_axon_mielinico']['x'] = [x0, x0 + Lx]
    META['c2_axon_amielinico']['x'] = [x0, x0 + Lx]
    return dict(nodos_x=nodos_x, y=(y1, y2))

# ─── Vista 3: mielina central (oligodendrocito) y periférica (Schwann) ───
def vista_mielina():
    rr = np.random.default_rng(31)
    oli = pieza('m3_oligodendrocito', 3, 'Oligodendrocito', 'Oligodendrocyte', '#2dd4bf')
    axc = pieza('m3_axones_snc', 3, 'Axones del SNC', 'CNS axons', '#60a5fa')
    mic = pieza('m3_mielina_snc', 3, 'Mielina central (lamelas)', 'Central myelin (lamellae)', '#e2e8f0', .62)
    sch = pieza('m3_schwann', 3, 'Célula de Schwann', 'Schwann cell', '#fb923c')
    axp = pieza('m3_axon_snp', 3, 'Axón mielínico del SNP', 'PNS myelinated axon', '#60a5fa')
    mip = pieza('m3_mielina_snp', 3, 'Mielina periférica (lamelas)', 'Peripheral myelin (lamellae)', '#e2e8f0', .62)
    sca = pieza('m3_schwann_amielinica', 3, 'Célula de Schwann con axones sin mielina', 'Schwann cell with unmyelinated axons', '#fdba74')
    aam = pieza('m3_axones_amielinicos', 3, 'Axones sin mielina', 'Unmyelinated axons', '#93c5fd')
    ra = 2.6
    # SNC (arriba): oligodendrocito a la izquierda; 4 axones paralelos a x; cada prolongación llega a un axón distinto y lo envuelve
    cy = 78.0
    yz = [(cy + 40, 6.0), (cy + 13, -6.0), (cy - 13, 6.0), (cy - 40, -6.0)]
    xs = np.linspace(-72, 140, 70)
    for (y, z) in yz:
        tubo(axc, np.stack([xs, np.full_like(xs, y), np.full_like(xs, z)], 1), ra * 1.2, 9, cap0=True, cap1=True)
    C = np.array([-118.0, cy, 6.0]); R = 14.0
    dirs = [(1, .95, .15), (1, .32, .25), (1, -.32, .25), (1, -.95, .15)]
    cuerpo(oli, C, R, (1.0, 1.15, .9), [(d, .55, .10) for d in dirs] + [((-1, 0, 0), .25, .3)], nu=40, nv=28, rug=.10, semilla=21)
    segs_x = [(-52, 4), (-34, 22), (-20, 36), (-44, 14)]   # tramo del axón que envuelve cada proceso
    for k, ((y, z), (xa, xb), d) in enumerate(zip(yz, segs_x, dirs)):
        xm = (xa + xb) / 2
        p0 = C + nrm(np.array(d, float)) * R * .95
        pe = np.array([xm, y, z + ra * 1.2 + 4.5])
        ctrl = [p0, p0 + [18, (y - C[1]) * .22, 14], (p0 + pe) / 2 + [8, (y - C[1]) * .1, 14], pe]
        pc = smooth_path(ctrl, 16)
        tubo(oli, pc, np.linspace(3.4, 1.5, 16), 8, cap0=False, cap1=False)
        cinta(mic, xa, xb, ra * 1.2 * 1.05, 3.0 + .3 * (k % 2), 1.0, 22, 7, cono=1.4, y0=y, z0=z, fase=math.pi / 2 + k * .5)
    # nodo de Ranvier del axón 2: la vaina siguiente es de una célula vecina (no dibujada)
    cinta(mic, 25.5, 92, ra * 1.2 * 1.05, 3.0, 1.0, 22, 7, cono=1.4, y0=yz[1][0], z0=yz[1][1], fase=1.0)
    META['m3_mielina_snc']['nodo'] = [24.0, yz[1][0], yz[1][1] + ra * 1.4]
    # SNP (abajo): Schwann mielinizante con 1 axón (izquierda) y Schwann con varios axones sin mielina (derecha)
    cy2 = -38.0; xA = -72.0
    xs = np.linspace(-130, 0, 50)
    tubo(axp, np.stack([xs, np.full_like(xs, cy2), np.zeros_like(xs)], 1), ra * 1.5, 10, cap0=True, cap1=True)
    cinta(mip, -118, -28, ra * 1.5 * 1.04, 4.0, .95, 22, 8, cono=1.5, y0=cy2, z0=0, fase=0.4)
    # una segunda Schwann deja el nodo en x≈-22
    cinta(mip, -16, 0, ra * 1.5 * 1.04, 3.0, .95, 22, 5, cono=1.2, y0=cy2, z0=0, fase=1.4)
    META['m3_mielina_snp']['nodo'] = [-22.0, cy2, ra * 1.5 * 1.3]
    # cuerpo de Schwann con núcleo: abultamiento pegado a la vaina por fuera, a lo largo del internodo
    # (la célula no es un elipsoide: es un manto citoplásmico que cubre el arco visible de la vaina, con el núcleo como abultamiento)
    rw = ra * 1.5 * 1.04 + .95 * 4.0
    pata(sch, (cy2, 0.0), -114, -32, math.pi / 2 - 1.25, math.pi / 2 + 1.25, rw + .15, rw + 1.4, 14, 14, 3, bulto=5.5, expo=.4, borde=.45)
    pata(sch, (cy2, 0.0), -116, -100, math.pi / 2 - .9, math.pi / 2 + .9, rw + .1, rw + 1.0, 6, 8, 5, bulto=.4, expo=.4)
    # SNP sin mielina: una célula con 4 axones en surcos
    cx2 = 78.0
    xs_s = np.linspace(cx2 - 54, cx2 + 54, 40)
    Ps = np.stack([xs_s, cy2 + 2.0 * np.sin(xs_s / 17.0), 1.5 * np.sin(xs_s / 11.0 + 1)], 1)
    tt = np.linspace(0, 1, 40); ee = np.clip(np.minimum(tt, 1 - tt) / .16, 0, 1); ee = ee * ee * (3 - 2 * ee)
    Rs = (5.0 + 5.5 * ee) * (1 + .22 * np.exp(-((tt - .42) ** 2) / .012)) * (1 + .06 * np.sin(tt * 19))
    tubo(sca, Ps, Rs, 20, cap0=True, cap1=True, rug=.10, ph=1.3)
    for k, (dy, dz) in enumerate([(-6, 8), (6.5, 7.8), (-5.5, -8.5), (6, -8.3)]):
        xs = np.linspace(cx2 - 50, cx2 + 50, 36)
        tubo(aam, np.stack([xs, np.full_like(xs, cy2 + dy * 1.3), np.full_like(xs, dz * 1.15)], 1), 1.9, 8, cap0=True, cap1=True)
    lab(3, 'oli', 'm3_oligodendrocito', C + [-8, 8, 10]); lab(3, 'axc', 'm3_axones_snc', (118, yz[0][0], yz[0][1] + 3)); lab(3, 'mic', 'm3_mielina_snc', (-24, yz[0][0], yz[0][1] + 6))
    lab(3, 'nodoc', 'm3_mielina_snc', (24.5, yz[1][0], yz[1][1] + 5)); lab(3, 'sch', 'm3_schwann', (-75, cy2, 24)); lab(3, 'axp', 'm3_axon_snp', (-6, cy2, 4)); lab(3, 'mip', 'm3_mielina_snp', (-105, cy2 + 2, 7))
    lab(3, 'nodop', 'm3_mielina_snp', (-22, cy2, 5)); lab(3, 'sca', 'm3_schwann_amielinica', (cx2, cy2, 14)); lab(3, 'aam', 'm3_axones_amielinicos', (cx2 + 40, cy2 + 6, 8))
    META['m3_axon_snp']['y'] = cy2
    return dict(yz=yz)

# ─── Vista 4: astrocitos, capilar y barrera hematoencefálica ───
def vista_astrocito():
    rr = np.random.default_rng(41)
    cap = pieza('a4_capilar', 4, 'Capilar (endotelio)', 'Capillary (endothelium)', '#38bdf8', .42)
    pap = pieza('a4_astrocito_protoplasmatico', 4, 'Astrocito protoplasmático', 'Protoplasmic astrocyte', '#4ade80')
    pies = pieza('a4_pies_perivasculares', 4, 'Pies perivasculares', 'Perivascular end-feet', '#a3e635')
    neu = pieza('a4_neurona', 4, 'Neurona (soma y dendrita con espinas)', 'Neuron (soma and spiny dendrite)', '#8b5cf6')
    den = pieza('a4_dendrita', 4, 'Dendrita con espinas', 'Spiny dendrite', '#a78bfa')
    esp = pieza('a4_espinas', 4, 'Espinas dendríticas', 'Dendritic spines', '#f5d0fe')
    afi = pieza('a4_astrocito_fibroso', 4, 'Astrocito fibroso', 'Fibrous astrocyte', '#059669')
    axs = pieza('a4_axones', 4, 'Axones mielínicos (sustancia blanca)', 'Myelinated axons (white matter)', '#60a5fa')
    mis = pieza('a4_mielina', 4, 'Mielina', 'Myelin', '#e2e8f0', .5)
    # capilar horizontal en la parte baja, eje x, centro y=-70
    cyv = -72.0; rc = 10.0
    xs = np.linspace(-140, 150, 60)
    P = np.stack([xs, np.full_like(xs, cyv), np.zeros_like(xs)], 1)
    Rc = rc * (1 + .07 * np.sin(xs / 23.0) + .04 * np.sin(xs / 7.0 + 1))
    tubo(cap, P, Rc, 26, cap0=False, cap1=False, rug=.05, ph=.7)
    # núcleos de células endoteliales: abultamientos alargados de la pared, de distinto tamaño y posición
    for (nx_, na_, sz, sm) in ((-40., .9, 5.5, 4), (46., -.5, 4.6, 5), (112., .3, 5.0, 6), (-118., -1.1, 4.2, 7)):
        cuerpo(cap, np.array([nx_, cyv + (rc * 1.0) * math.cos(na_), rc * 1.0 * math.sin(na_)]), sz, (2.2, .6, .8), [], nu=32, nv=22, rug=.14, semilla=sm)
    # astrocito protoplasmático (sustancia gris), a la izquierda del centro
    Cs = np.array([-52., 20., 0.]); R = 9.5
    dirs = [(-1, .3, .1), (-.55, .85, .3), (.1, 1, -.1), (.8, .7, .2), (1, .1, .1), (-.9, -.35, -.2), (-.35, -1, .15), (.35, -1, -.12), (.85, -.55, .0)]
    cuerpo(pap, Cs, R, (1, 1, .9), [(d, .5, .09) for d in dirs], nu=40, nv=28, rug=.10, semilla=15)
    # tres procesos largos llegan al capilar: pies perivasculares sobre la pared
    destinos = [(-78, 0), (-52, 0), (-26, 0)]   # (x del pie, ángulo sobre la pared)
    for k, (d, (fx, fa)) in enumerate(zip([dirs[5], dirs[6], dirs[7]], destinos)):
        d = nrm(np.array(d, float)); p0 = Cs + d * R
        # el pie queda sobre la pared del capilar en el lado que mira al astrocito (+y), se reparte en z para que no se pisen
        fa = .95 + [.25, 0.0, -.2][k]
        pie_c = np.array([fx, cyv + (rc * 1.1 + 3.4) * math.cos(fa), (rc * 1.1 + 3.4) * math.sin(fa)])
        ctrl = [p0, p0 + d * 14 + [0, -8, 0], (p0 + pie_c) / 2 + [0, 6, 6 * (k - 1)], pie_c + [0, 7, 0]]
        pc = smooth_path(ctrl, 16)
        tubo(pap, pc, np.linspace(3.0, 1.6, 16), 8, cap0=False, cap1=False)
        pata(pies, (cyv, 0.0), fx - 17, fx + 17, fa - 1.15, fa + 1.15, rc * 1.1 + .5, rc * 1.1 + 2.7, 13, 14, k, bulto=.9, expo=.4, borde=.4)
    # el resto de procesos: ramificados, con extremos aplanados (láminas) cerca de las espinas
    segs = []
    for d in [dirs[i] for i in (0, 1, 2, 3, 4, 8)]:
        d = nrm(np.array(d, float)); crece(rr, Cs + d * R, d, 30, 2.6, 1.3, 2, ang=.55, plano=.7, paso=6, salida=segs)
    for (Pp, Rr) in segs:
        n = max(5, len(Pp) * 2)
        tubo(pap, smooth_path(Pp, n), np.interp(np.linspace(0, len(Pp) - 1, n), np.arange(len(Pp)), Rr), 8)
    # neurona a la derecha con una dendrita espinosa que se acerca a los procesos del astrocito
    Cn = np.array([112., 36., 0.])
    cuerpo(neu, Cn, 13.0, (1.2, 1.0, .9), [((-1, -.15, 0), .5, .1), ((-.5, 1, 0), .4, .1)], nu=40, nv=28, rug=.10, semilla=9)
    segn = []
    crece(rr, Cn + [-15, -3, 0], (-1, -.12, 0), 76, 2.6, 1.3, 1, ang=.5, plano=.4, paso=6, salida=segn)
    for (Pp, Rr) in segn:
        n = max(5, len(Pp) * 3); PP = smooth_path(Pp, n); RR = np.interp(np.linspace(0, len(Pp) - 1, n), np.arange(len(Pp)), Rr)
        tubo(den, PP, RR, 10); espinas(esp, np.random.default_rng(7), [(PP, RR)], rad_max=1.6, prob=.8)
    # astrocito fibroso (sustancia blanca), a la derecha-abajo, entre dos axones mielínicos
    Cf = np.array([60., -20., 0.]); Rf = 6.5
    dsf = [(1, .05, 0), (-1, -.05, 0), (.45, 1, .1), (-.4, 1, -.1), (.5, -1, .15), (-.55, -1, -.1)]
    cuerpo(afi, Cf, Rf, (1, 1, .9), [(d, .55, .10) for d in dsf], nu=40, nv=28, rug=.10, semilla=33)
    for d in dsf:
        d = nrm(np.array(d, float)); n = 14
        Pp = [Cf + d * Rf]
        for i in range(n):
            dd = nrm(d + np.array([0, 0, 0]) + rr.normal(size=3) * .05); Pp.append(Pp[-1] + dd * 4.2)
        Pp = np.array(Pp)
        tubo(afi, smooth_path(Pp, 20), np.linspace(1.9, .5, 20), 7)
    for (y, z) in ((-48.0, 0.0), (8.0, 0.0)):
        xs = np.linspace(10, 130, 50)
        tubo(axs, np.stack([xs, np.full_like(xs, y), np.full_like(xs, z)], 1), 2.4, 9)
        for (a, b) in ((14, 66), (72, 126)):
            manguito(mis, a, b, 2.4, 5.2, 14, 20, y0=y, z0=z, paran=.12)
    lab(4, 'cap', 'a4_capilar', (95, cyv - 8, 4)); lab(4, 'ast', 'a4_astrocito_protoplasmatico', Cs + [0, 12, 6]); lab(4, 'pie', 'a4_pies_perivasculares', (-52, cyv + 10, 4))
    lab(4, 'neu', 'a4_neurona', Cn + [4, 12, 6]); lab(4, 'esp', 'a4_espinas', segn[0][0][len(segn[0][0]) // 2]); lab(4, 'afi', 'a4_astrocito_fibroso', Cf + [0, 8, 4]); lab(4, 'axo', 'a4_axones', (118, 8, 2.4)); lab(4, 'mie', 'a4_mielina', (40, -48, 5))
    return {}

# ─── Vista 5: microglía y células ependimarias ───
def vista_microglia():
    rr = np.random.default_rng(51)
    mic = pieza('g5_microglia', 5, 'Microglía', 'Microglia', '#eab308')
    epe = pieza('g5_ependimocitos', 5, 'Células ependimarias', 'Ependymal cells', '#22d3ee')
    cil = pieza('g5_cilios', 5, 'Cilios', 'Cilia', '#a5f3fc')
    neu = pieza('g5_neurona', 5, 'Neurona vecina', 'Neighbouring neuron', '#8b5cf6')
    # microglía: soma pequeño alargado y procesos finos con ramitas
    Cm = np.array([-70., 0., 0.]); R = 6.2
    dirs = [(-1, .5, .2), (-.3, 1, -.2), (.7, .9, .1), (1, -.2, .3), (.5, -1, -.15), (-.6, -.9, .1), (-.2, .1, 1), (.0, -.2, -1)]
    cuerpo(mic, Cm, R, (1, 1.25, .9), [(d, .55, .08) for d in dirs], nu=40, nv=28, rug=.12, semilla=61)
    segs = []
    for d in dirs:
        d = nrm(np.array(d, float)); crece(rr, Cm + d * R * 1.1, d, 26, 1.7, 1.0, 2, ang=.7, plano=.9, paso=5, salida=segs)
    for (Pp, Rr) in segs:
        n = max(5, len(Pp) * 2); tubo(mic, smooth_path(Pp, n), np.interp(np.linspace(0, len(Pp) - 1, n), np.arange(len(Pp)), Rr) * (1 if Rr[0] > 1.0 else .6), 6)
    # neurona vecina (parte del soma) para dar contexto: soma liso con prolongaciones ramificadas que se afinan (sin conos truncados)
    Cv = np.array([-70., -70., -4.]); dv = [(0, 1, 0), (-1, .3, 0), (1, .3, 0), (-.5, -1, .3)]
    cuerpo(neu, Cv, 15.0, (1.2, 1, .9), [(d, .55, .12) for d in dv], nu=48, nv=34, rug=.05, semilla=71)
    sg = []
    for d in dv:
        d = nrm(np.array(d, float)); crece(rr, Cv + d * 15.5, d, 26, 4.6, 2.6, 1, ang=.5, plano=.5, paso=6, salida=sg)
    for (Pp, Rr) in sg:
        n = max(6, len(Pp) * 2); tubo(neu, smooth_path(Pp, n), np.interp(np.linspace(0, len(Pp) - 1, n), np.arange(len(Pp)), Rr), 10)
    # epéndimo: dos filas de células columnares (tubos de radio variable), cada una distinta (altura, grosor, inclinación, núcleo, cilios); ápice con cilios hacia la luz (+y)
    xs = np.linspace(-14, 118, 8)
    for fila, (z, dx) in enumerate(((0.0, 0.0), (-13.0, 8.0))):
        for k, x in enumerate(xs):
            xx = x + dx + rr.uniform(-1.5, 1.5)
            yb = 24.0 + rr.uniform(-5, 5); esc = rr.uniform(.82, 1.2); inc = rr.uniform(-3.5, 3.5); alt = rr.uniform(.9, 1.15)
            ctrl = [(xx + 3.5 + inc, yb - 52 * alt, z), (xx + 1.6 + inc * .6, yb - 36 * alt, z), (xx + inc * .3, yb - 20 * alt, z), (xx, yb - 6, z), (xx - inc * .1, yb + 8, z), (xx - inc * .15, yb + 18, z)]
            R = np.array([.8, 1.6, 4.2, 7.0, 6.4, 5.2]) * np.array([1, 1, esc, esc, esc * .95, esc * .9]); tq = np.linspace(0, 5, 26); R2 = np.interp(tq, np.arange(6), R)
            R2 = R2 + rr.uniform(1.0, 2.4) * np.exp(-((tq - rr.uniform(2.2, 3.4)) ** 2) / .35)   # núcleo a distinta altura
            tubo(epe, smooth_path(ctrl, 26), R2, 12, rug=.06, ph=k + fila)
            for c in range(int(rr.integers(4, 11)) if fila == 0 else int(rr.integers(2, 6))):
                ox = xx + rr.uniform(-3.8, 3.8); oz = z + rr.uniform(-3.8, 3.8); lc = rr.uniform(.7, 1.5)
                pc = smooth_path([(ox, yb + 18, oz), (ox + rr.uniform(-2, 2), yb + 18 + 7 * lc, oz), (ox + rr.uniform(-5, 5), yb + 18 + 14 * lc, oz + rr.uniform(-2, 2))], 7)
                tubo(cil, pc, np.linspace(.42, .2, 7), 5)
    # la cavidad que revisten: techo ondulado y translúcido sobre los cilios (el líquido de su interior no se dibuja: sin cita)
    cav = pieza('g5_cavidad', 5, 'Cavidad (luz) que revisten', 'Cavity (lumen) they line', '#93c5fd', .28)
    lamina(cav, -26, 140, -30, 8, 24.0 + 64, 2.2, 28, 10, 9)
    lamina_v(cav, -26, 140, 24.0 + 22, 24.0 + 64, 12.0, 2.0, 28, 8, 11)
    lab(5, 'cav', 'g5_cavidad', (60, 24.0 + 44, 12))
    lab(5, 'mic', 'g5_microglia', Cm + [0, 8, 5]); lab(5, 'epe', 'g5_ependimocitos', (50, 4, 6)); lab(5, 'cil', 'g5_cilios', (60, 54, 0)); lab(5, 'neu', 'g5_neurona', (-70, -78, 12))
    return {}

# ───────────────────────── exportación ─────────────────────────
def construye():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    vista_neurona(); vista_conduccion(); vista_mielina(); vista_astrocito(); vista_microglia()
    info = {}
    for nombre, m in PIEZAS.items():
        V = m.arr(); F = np.array(m.F, int)
        me = bpy.data.meshes.new(nombre)
        me.from_pydata([(float(p[0]), float(-p[2]), float(p[1])) for p in V], [], [tuple(int(a) for a in f) for f in F]); me.update()
        ob = bpy.data.objects.new(nombre, me); bpy.context.collection.objects.link(ob)
        info[nombre] = dict(META[nombre]); info[nombre]['nv'] = int(len(V)); info[nombre]['nt'] = int(len(F))
        info[nombre]['bb'] = [[round(float(x), 2) for x in V.min(0)], [round(float(x), 2) for x in V.max(0)]]
    os.makedirs(SAL, exist_ok=True)
    bpy.ops.export_scene.gltf(filepath=os.path.join(SAL, 'neurona.glb'), export_format='GLB', export_yup=True, export_apply=False, export_materials='NONE', export_normals=False,
                              export_draco_mesh_compression_enable=True, export_draco_mesh_compression_level=6, export_draco_position_quantization=16)
    # puntos de rótulo: un vértice real de la pieza, el más cercano al punto pedido (la página busca después uno visible)
    with open(os.path.join(SAL, 'neurona.json'), 'w', encoding='utf-8') as f:
        json.dump({'piezas': info, 'rot': LAB, 'nota': 'Esquema no a escala. Generado por tools/neuro/neurona.py (semilla 1106).'}, f, ensure_ascii=False, separators=(',', ':'))
    print('piezas', len(info), 'vértices', sum(i['nv'] for i in info.values()), 'triángulos', sum(i['nt'] for i in info.values()))
    return info

if __name__ == '__main__':
    construye()
