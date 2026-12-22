#!/usr/bin/env python3
"""Médula espinal por niveles (B11.7): construye data/medula.glb y data/medula.json con Blender, sin primitivas.

Uso (desde la raíz del repositorio):
  "X:/software/Blender 5.2/blender.exe" -b -P tools/medula/construir.py -- data

Entradas (en tools/medula/):
  plantilla.json  contornos del corte de Z-Anatomy (n3420–n3447, lámina de 5 mm hacia T4-T5) en mm: lo escribe plantilla.py
  eje.json        eje del conducto (centro de la duramadre n2901 cada 5 mm): lo escribe eje.py
  niveles.json    tabla por segmentos: alturas ancladas a PRO p. 395, dimensiones, múltiplo de gris y factor de cada tracto

Forma: la lámina de Z-Anatomy mide 24,6 × 16,8 mm (el doble de una médula real) y solo existe en un nivel. Aquí cada contorno
(blanca, gris, tractos, canal) se lleva a la dimensión de cada nivel y se «carga» a lo largo del eje del conducto: cada pieza es un
sólido cerrado cuyos cortes son los contornos de la lámina, perpendiculares al eje. Donde se solapan (el tracto dentro de la
blanca, la gris dentro de la blanca), el corte de la app dibuja la más pequeña por encima.
Sistema de coordenadas: Blender (X, Y, Z) = (x, −z, y) del atlas; el exportador glTF (Y arriba) devuelve (x, y, z) del atlas."""
import json, math, os, sys
import bpy

RAIZ = os.path.dirname(os.path.abspath(__file__))
SAL = (sys.argv[sys.argv.index('--') + 1] if '--' in sys.argv else 'data')
tpl = json.load(open(os.path.join(RAIZ, 'plantilla.json')))
niv = json.load(open(os.path.join(RAIZ, 'niveles.json')))
EJE = json.load(open(os.path.join(RAIZ, 'eje.json')))['y_x_z_ancho_ap']
Z0 = -45.9  # centro (z, mm) de la lámina de Z-Anatomy
W0, AP0 = 24.52, 16.83  # ancho y profundidad de la lámina
NSEG = 31
EPS = 0.00005  # 0,05 mm
SEG = [f'C{i}' for i in range(1, 9)] + [f'T{i}' for i in range(1, 13)] + [f'L{i}' for i in range(1, 6)] + [f'S{i}' for i in range(1, 6)] + ['Co1']


# ───────── geometría 2D ─────────
def area(P):
    return 0.5 * sum(P[i][0] * P[(i + 1) % len(P)][1] - P[(i + 1) % len(P)][0] * P[i][1] for i in range(len(P)))


def cen(P):
    return (sum(p[0] for p in P) / len(P), sum(p[1] for p in P) / len(P))


def dentro(P, x, z):
    c = False
    j = len(P) - 1
    for i in range(len(P)):
        if (P[i][1] > z) != (P[j][1] > z) and x < (P[j][0] - P[i][0]) * (z - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]:
            c = not c
        j = i
    return c


def casco(pts):
    pts = sorted(set(map(tuple, pts)))

    def cr(o, a, b):
        return (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0])
    lo, up = [], []
    for p in pts:
        while len(lo) >= 2 and cr(lo[-2], lo[-1], p) <= 0: lo.pop()
        lo.append(p)
    for p in reversed(pts):
        while len(up) >= 2 and cr(up[-2], up[-1], p) <= 0: up.pop()
        up.append(p)
    return lo[:-1] + up[:-1]


def blanca():
    """Contorno de la médula: casco de los puntos de n3420 (pierde la fisura mediana anterior, que se vuelve a abrir)."""
    pts = [(x, z - Z0) for l in tpl['n3420'] for x, z in l]
    H = casco(pts)
    if area(H) < 0: H = H[::-1]
    # fisura media anterior: entre los dos vértices del borde anterior (z mayor) más cercanos a la línea media
    ant = [i for i, p in enumerate(H) if p[1] > 7.0]
    ant.sort(key=lambda i: H[i][0])
    # el casco es antihorario: el borde anterior se recorre de x grande a x pequeño; se inserta el surco entre x=+2,66 y x=−2,12
    out = []
    for i, p in enumerate(H):
        out.append(p)
        q = H[(i + 1) % len(H)]
        if p[1] > 7.0 and q[1] > 7.0 and p[0] > 0 > q[0]:
            out += [(0.55, p[1] - 0.45), (0.3, p[1] - 3.5), (0.0, p[1] - 6.8), (-0.3, p[1] - 3.5), (-0.55, p[1] - 0.45)]
    return out


BLANCA = blanca()
# (sentido) todos los contornos antihorarios en (u, a)
def ccw(P):
    P = [tuple(p) for p in P]
    return P if area(P) > 0 else P[::-1]


def lazos(id_, mov=True):
    return [ccw([(x, z - Z0) for x, z in l]) for l in tpl[id_]]


GRIS0 = lazos('n3446') + lazos('n3441') + lazos('n3444')
A_GRIS0 = sum(area(l) for l in GRIS0)
A_BL0 = area(BLANCA)


def escala(P, sx, sz):
    return [(x * sx, z * sz) for x, z in P]


def centrar(P, f):
    c = cen(P)
    return [(c[0] + (x - c[0]) * f, c[1] + (z - c[1]) * f) for x, z in P]


def inflar(P, d):
    n = len(P); o = []
    for i in range(n):
        a, b, c = P[i - 1], P[i], P[(i + 1) % n]
        t = (c[0] - a[0], c[1] - a[1]); L = math.hypot(*t) or 1
        nx, nz = t[1] / L, -t[0] / L  # normal exterior de un contorno antihorario
        o.append((b[0] + nx * d, b[1] + nz * d))
    return o


def meter(P, W, sx=1.0, sz=1.0):
    """Devuelve el contorno P tirando de cada vértice hacia el centro hasta que cae dentro de W (la blanca encogida)."""
    o = []
    for x, z in P:
        if dentro(W, x, z):
            o.append((x, z)); continue
        lo, hi = 0.0, 1.0
        for _ in range(18):
            m = (lo + hi) / 2
            if dentro(W, x * m, z * m): lo = m
            else: hi = m
        o.append((x * lo, z * lo))
    return o


# ───────── tabla de niveles ─────────
AN = {int(k): v for k, v in niv['anclas_y'].items()}
PASO = niv['paso_sacro_m']


def yc(i):
    """Altura (m) del centro del segmento i (1..31)."""
    ks = sorted(AN)
    if i <= ks[0]: return AN[ks[0]] + (ks[0] - i) * (AN[ks[1]] - AN[ks[0]]) / (ks[1] - ks[0])
    if i >= ks[-1]: return AN[ks[-1]] - (i - ks[-1]) * PASO
    for a, b in zip(ks, ks[1:]):
        if a <= i <= b: return AN[a] + (AN[b] - AN[a]) * (i - a) / (b - a)


YC = [None] + [yc(i) for i in range(1, NSEG + 1)]
LIM = [niv['techo_medula_y']] + [(YC[i] + YC[i + 1]) / 2 for i in range(1, NSEG)] + [YC[NSEG] - PASO / 2]  # LIM[i-1]..LIM[i] = segmento i


def idx(y):
    """Índice continuo de segmento de una altura (1 = centro de C1, 31 = centro de Co1)."""
    if y >= YC[1]: return 1.0
    if y <= YC[NSEG]: return float(NSEG)
    for i in range(1, NSEG):
        if YC[i] >= y >= YC[i + 1]:
            return i + (YC[i] - y) / (YC[i] - YC[i + 1])


def tabla(d, i):
    ks = sorted(int(k) for k in d)
    if i <= ks[0]: return d[str(ks[0])]
    if i >= ks[-1]: return d[str(ks[-1])]
    for a, b in zip(ks, ks[1:]):
        if a <= i <= b:
            va, vb = d[str(a)], d[str(b)]
            t = (i - a) / (b - a)
            return [va[j] + (vb[j] - va[j]) * t for j in range(len(va))] if isinstance(va, list) else va + (vb - va) * t


def eje(y):
    E = EJE
    if y <= E[0][0]: a, b = E[0], E[1]
    elif y >= E[-1][0]: a, b = E[-2], E[-1]
    else:
        k = next(k for k in range(len(E) - 1) if E[k][0] <= y <= E[k + 1][0]); a, b = E[k], E[k + 1]
    t = (y - a[0]) / (b[0] - a[0])
    return a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t, (b[2] - a[2]) / (b[0] - a[0])


# ───────── contornos de una pieza a la altura y ─────────
def nivel(y):
    i = idx(y)
    W, AP, G = tabla(niv['dim'], i)
    sx, sz = W / W0, AP / AP0
    bl = escala(BLANCA, sx, sz)
    ent = escala(BLANCA, sx * .9, sz * .9)  # donde tiene que caber todo lo demás
    return i, sx, sz, bl, ent, G


def gris(y):
    i, sx, sz, bl, ent, G = nivel(y)
    base = [escala(l, sx, sz) for l in GRIS0]
    objetivo = G * A_GRIS0 * sx * sz
    lo, hi = -0.5, 5.0
    for _ in range(26):
        d = (lo + hi) / 2
        a = sum(area(meter(inflar(l, d), ent)) for l in base)
        if a < objetivo: lo = d
        else: hi = d
    d = (lo + hi) / 2
    return [meter(inflar(l, d), ent) for l in base]


def asta_lateral(y):
    i, sx, sz, bl, ent, G = nivel(y)
    return [escala(centrar(l, 2.4), sx, sz) for l in lazos('n3427')]


def canal(y):
    i, sx, sz, bl, ent, G = nivel(y)
    return [escala(centrar(l, 1.7), sx, sz) for l in lazos('n3423')]


def dist_borde(P, x, z):
    """Distancia mínima (mm) de un punto a las aristas del contorno P."""
    d = 1e9
    for i in range(len(P)):
        ax, az = P[i]; bx, bz = P[(i + 1) % len(P)]
        vx, vz = bx - ax, bz - az
        L2 = vx * vx + vz * vz or 1e-12
        t = max(0.0, min(1.0, ((x - ax) * vx + (z - az) * vz) / L2))
        d = min(d, math.hypot(x - ax - t * vx, z - az - t * vz))
    return d


FUERA = [0]
FUERA_ID = {}
MARGEN = 0.30  # mm que queda entre cada tracto y la pared de la blanca (antes asomaban por la superficie y por la fisura anterior)


def en_blanca(W, x, z, margen=MARGEN):
    return dentro(W, x, z) and dist_borde(W, x, z) >= margen


def punto_cercano(P, x, z):
    """(distancia, punto más cercano del contorno P)."""
    mejor = (1e9, x, z)
    for i in range(len(P)):
        ax, az = P[i]; bx, bz = P[(i + 1) % len(P)]
        vx, vz = bx - ax, bz - az
        L2 = vx * vx + vz * vz or 1e-12
        t = max(0.0, min(1.0, ((x - ax) * vx + (z - az) * vz) / L2))
        px, pz = ax + t * vx, az + t * vz
        d = math.hypot(x - px, z - pz)
        if d < mejor[0]: mejor = (d, px, pz)
    return mejor


def hundir(L, W, margen=MARGEN):
    """Empuja cada vértice del lazo L hacia dentro de la blanca W hasta dejar `margen` mm de pared (los tractos de la lámina
    llegan hasta la superficie y la fisura anterior: sin esto asoman por la pared)."""
    o = [tuple(p) for p in L]
    for _ in range(6):
        cambio = False
        for k, (x, z) in enumerate(o):
            ins = dentro(W, x, z)
            d, px, pz = punto_cercano(W, x, z)
            if ins and d >= margen: continue
            cambio = True
            if d < 1e-9:  # justo sobre la pared: hacia el centro del lazo
                c = cen(L); vx, vz = c[0] - x, c[1] - z; n = math.hypot(vx, vz) or 1
                o[k] = (x + vx / n * margen, z + vz / n * margen); continue
            ux, uz = (x - px) / d, (z - pz) / d  # de la pared hacia el punto
            if ins: o[k] = (px + ux * margen, pz + uz * margen)
            else: o[k] = (px - ux * margen, pz - uz * margen)
        if not cambio: break
    return o


ESPEJO = ('n3422',)


def tracto(id_, lado):
    cfg = niv['tractos'][id_]

    def f(y):
        i, sx, sz, bl, ent, G = nivel(y)
        k = min(1.0, math.sqrt(max(0.05, tabla(cfg['f'], i))))  # la lámina ya cabe en la blanca: solo se encoge
        sel = [l for l in lazos(id_) if (cen(l)[0] < 0) == (lado == 'der')]
        if id_ in ESPEJO:  # la lámina de Z-Anatomy tiene el fascículo cuneiforme derecho partido en dos trozos y mucho más pequeño que el izquierdo: se espeja el izquierdo
            izq = [l for l in lazos(id_) if cen(l)[0] >= 0]
            sel = izq if lado == 'izq' else [ccw([(-x, z) for x, z in l]) for l in izq]
        R = [hundir(escala(centrar(l, k), sx, sz), bl) for l in sel]
        for l in R:
            for x, z in l:
                if not en_blanca(bl, x, z, MARGEN * 0.9):
                    FUERA[0] += 1; FUERA_ID[id_] = FUERA_ID.get(id_, 0) + 1
        return R
    return f


# ───────── malla: carga de contornos a lo largo del eje ─────────
def rebanadas(r0, r1):
    """Alturas de los cortes de una pieza que ocupa los segmentos r0..r1: fronteras de segmento y una rejilla de 10 mm."""
    y0, y1 = LIM[r0 - 1], LIM[r1]
    ys = {round(y0, 5), round(y1, 5)}
    for i in range(r0, r1):
        ys.add(round(LIM[i], 5))
        ys.add(round(LIM[i] - EPS, 5))  # fila gemela 0,05 mm más abajo: el borde entre segmentos queda nítido al pintar un tramo
    g = math.floor(y0 * 100) / 100
    while g > y1:
        if y1 + 0.002 < g < y0 - 0.002: ys.add(round(g, 5))
        g -= 0.010
    return sorted(ys, reverse=True)


def a_mundo(y, u, a):
    """Punto (u, a) mm del plano del corte a la altura y → atlas (x, y, z) m. El plano es perpendicular al eje del conducto."""
    xc, zc, dz = eje(y)
    n = math.hypot(1, dz); ty, tz = 1 / n, dz / n
    return (xc + u / 1000.0, y + (-tz) * a / 1000.0, zc + ty * a / 1000.0)


def orejas(P):
    """Triangulación de un polígono simple antihorario (recorte de orejas)."""
    n = len(P); V = list(range(n)); T = []
    def conv(a, b, c):
        return (P[b][0] - P[a][0]) * (P[c][1] - P[a][1]) - (P[b][1] - P[a][1]) * (P[c][0] - P[a][0]) > 1e-9
    def en_tri(a, b, c, p):
        d1 = (P[b][0] - P[a][0]) * (P[p][1] - P[a][1]) - (P[b][1] - P[a][1]) * (P[p][0] - P[a][0])
        d2 = (P[c][0] - P[b][0]) * (P[p][1] - P[b][1]) - (P[c][1] - P[b][1]) * (P[p][0] - P[b][0])
        d3 = (P[a][0] - P[c][0]) * (P[p][1] - P[c][1]) - (P[a][1] - P[c][1]) * (P[p][0] - P[c][0])
        return d1 >= 0 and d2 >= 0 and d3 >= 0
    g = 0
    while len(V) > 3 and g < 10000:
        g += 1; hecho = False
        for k in range(len(V)):
            a, b, c = V[k - 1], V[k], V[(k + 1) % len(V)]
            if not conv(a, b, c): continue
            if any(p not in (a, b, c) and en_tri(a, b, c, p) for p in V): continue
            T.append((a, b, c)); V.pop(k); hecho = True; break
        if not hecho: break
    if len(V) == 3: T.append((V[0], V[1], V[2]))
    return T


def sellar(verts, tris, ys, cortes, k, arriba):
    """Tapa plana (vértices propios: arista viva) con la forma del corte k."""
    P = cortes[k]; y = ys[k]
    base = len(verts)
    for u, a in P: verts.append(a_mundo(y, u, a))
    for a, b, c in orejas(P):
        tris.append((base + a, base + c, base + b) if arriba else (base + a, base + b, base + c))


def sólido(ys, cortes):
    """cortes[k] = lista de lazos (cada uno antihorario) en la rebanada k: los lazos se cargan por separado (un sólido por lazo)."""
    verts, tris = [], []
    nl = len(cortes[0])
    for j in range(nl):
        L = [cortes[k][j] for k in range(len(ys))]
        n = len(L[0])
        b0 = len(verts)
        for k in range(len(ys)):
            for u, a in L[k]: verts.append(a_mundo(ys[k], u, a))
        for k in range(len(ys) - 1):  # ys desciende: la rebanada k+1 está por debajo
            for i in range(n):
                p0 = b0 + k * n + i; p1 = b0 + k * n + (i + 1) % n
                q0 = b0 + (k + 1) * n + i; q1 = b0 + (k + 1) * n + (i + 1) % n
                tris += [(p0, p1, q0), (p1, q1, q0)]  # (u, a) antihorario = horario visto desde arriba (+y): este orden mira hacia fuera
        sellar(verts, tris, ys, [c[j] for c in cortes], 0, True)
        sellar(verts, tris, ys, [c[j] for c in cortes], len(ys) - 1, False)
    return verts, tris


def volumen(v, t):
    """Volumen con signo (m³): positivo si los triángulos miran hacia fuera."""
    return sum((v[a][0] * (v[b][1] * v[c][2] - v[b][2] * v[c][1]) + v[a][1] * (v[b][2] * v[c][0] - v[b][0] * v[c][2]) + v[a][2] * (v[b][0] * v[c][1] - v[b][1] * v[c][0])) for a, b, c in t) / 6.0


def pieza(nombre, r0, r1, fn):
    ys = rebanadas(r0, r1)
    cortes = [fn(y) for y in ys]
    if not all(len(c) == len(cortes[0]) for c in cortes): raise SystemExit('lazos distintos en ' + nombre)
    v, t = sólido(ys, cortes)
    vol = volumen(v, t)
    if vol < 0: print(f'AVISO {nombre}: volumen negativo {vol*1e9:.2f} mm3')
    me = bpy.data.meshes.new(nombre)
    me.from_pydata([(x, -z, y) for x, y, z in v], [], [tuple(f) for f in t])
    me.update()
    for p in me.polygons: p.use_smooth = True
    ob = bpy.data.objects.new(nombre, me)
    bpy.context.collection.objects.link(ob)
    return ob, len(v), len(t), vol


# ───────── piezas ─────────
bpy.ops.wm.read_factory_settings(use_empty=True)
P = []  # (id, en, es, la, lado, fn, rango)
P.append(('m1', 'Spinal cord (by level)', 'Médula espinal (por niveles)', 'Medulla spinalis', '', lambda y: [nivel(y)[3]], (1, NSEG), 'blanca'))
P.append(('m2', 'Grey matter of spinal cord (by level)', 'Sustancia gris de la médula espinal (por niveles)', 'Substantia grisea medullae spinalis', '', gris, (1, NSEG), 'gris'))
P.append(('m3', 'Central canal (by level)', 'Conducto central (por niveles)', 'Canalis centralis', '', canal, (1, NSEG), 'canal'))
P.append(('m4', 'Lateral horn (intermediolateral nucleus, by level)', 'Asta lateral (núcleo intermediolateral, por niveles)', 'Cornu laterale', '', asta_lateral, tuple(niv['asta_lateral']['rango']), 'asta'))
NOM = {  # id n34xx → (en, es, la, color)
 'n3421': ('Gracile fasciculus', 'Fascículo grácil', 'Fasciculus gracilis', '#3b82f6'),
 'n3422': ('Cuneate fasciculus', 'Fascículo cuneiforme', 'Fasciculus cuneatus', '#60a5fa'),
 'n3429': ('Lateral corticospinal tract', 'Tracto corticoespinal lateral', 'Tractus corticospinalis lateralis', '#f59e0b'),
 'n3434': ('Anterior corticospinal tract', 'Tracto corticoespinal anterior', 'Tractus corticospinalis anterior', '#fbbf24'),
 'n3430': ('Rubrospinal tract', 'Tracto rubroespinal', 'Tractus rubrospinalis', '#ec4899'),
 'n3431': ('Lateral reticulospinal tract', 'Tracto reticuloespinal lateral', 'Tractus reticulospinalis lateralis', '#fb923c'),
 'n3433': ('Medial reticulospinal tract', 'Tracto reticuloespinal medial', 'Tractus reticulospinalis medialis', '#fdba74'),
 'n3432': ('Lateral vestibulospinal tract', 'Tracto vestibuloespinal lateral', 'Tractus vestibulospinalis lateralis', '#ea580c'),
 'n3424': ('Medial vestibulospinal tract', 'Tracto vestibuloespinal medial', 'Tractus vestibulospinalis medialis', '#c2410c'),
 'n3440': ('Tectospinal tract', 'Tracto tectoespinal', 'Tractus tectospinalis', '#d97706'),
 'n3447': ('Spinotectal tract', 'Tracto espinotectal', 'Tractus spinotectalis', '#a16207'),
 'n3435': ('Anterior spinothalamic tract', 'Tracto espinotalámico anterior', 'Tractus spinothalamicus anterior', '#c084fc'),
 'n3436': ('Lateral spinothalamic tract', 'Tracto espinotalámico lateral', 'Tractus spinothalamicus lateralis', '#a855f7'),
 'n3437': ('Posterolateral tract', 'Tracto posterolateral (de Lissauer)', 'Fasciculus posterolateralis', '#d8b4fe'),
 'n3438': ('Posterior spinocerebellar tract', 'Tracto espinocerebeloso posterior', 'Tractus spinocerebellaris posterior', '#22c55e'),
 'n3439': ('Anterior spinocerebellar tract', 'Tracto espinocerebeloso anterior', 'Tractus spinocerebellaris anterior', '#4ade80'),
}
n = 5
for t in niv['tractos']:
    for lado in ('izq', 'der'):  # ids impares izquierda, pares derecha (x positiva = izquierda en el atlas)
        r = tuple(niv['tractos'][t]['rango'])
        e = NOM[t]
        P.append((f'm{n + (0 if lado == "izq" else 1)}', e[0] + ' (by level)', e[1] + ' (por niveles)', e[2], 'izquierdo' if lado == 'izq' else 'derecho', tracto(t, 'izq' if lado == 'izq' else 'der'), r, t))
    n += 2
# lado «izq» = x > 0; tracto(..., 'der') toma los lazos con x < 0
def lazo_lado(id_):
    return None

out = []; tot = 0
for id_, en, es, la, lado, fn, rng, clave in P:
    if clave in NOM:
        # tracto(): 'izq' elige los lazos con x > 0
        pass
    ob, nv, nt, vol = pieza(id_, rng[0], rng[1], fn)
    out.append({'id': id_, 'en': en, 'es': es, 'la': la, 'lado': lado, 'clave': clave, 'rango': list(rng), 'color': (NOM[clave][3] if clave in NOM else {'blanca': '#e8e2d0', 'gris': '#8a8f9a', 'canal': '#38bdf8', 'asta': '#7c8798'}[clave]), 'verts': nv, 'tris': nt, 'vol_mm3': round(vol * 1e9, 1)})
    tot += nt
print('piezas', len(out), 'triángulos', tot, '· vértices de tracto sin margen de pared:', FUERA[0], FUERA_ID)

# ───────── salida ─────────
os.makedirs(SAL, exist_ok=True)
bpy.ops.object.select_all(action='SELECT')
bpy.ops.export_scene.gltf(filepath=os.path.join(SAL, 'medula.glb'), export_format='GLB', export_yup=True, export_apply=False,
                          export_materials='NONE', export_normals=False, export_draco_mesh_compression_enable=True,
                          export_draco_mesh_compression_level=6, export_draco_position_quantization=14)
datos = {'_doc': 'Médula por niveles (tools/medula/construir.py). seg: segmento, y0..y1 (m, atlas), ancho/profundidad/razón de gris del modelo; piezas: ids m… del catálogo.',
         'seg': [{'n': SEG[i - 1], 'i': i, 'yc': round(YC[i], 5), 'y0': round(LIM[i - 1], 5), 'y1': round(LIM[i], 5),
                  'w': round(tabla(niv['dim'], i)[0], 2), 'ap': round(tabla(niv['dim'], i)[1], 2), 'g': round(tabla(niv['dim'], i)[2], 2)} for i in range(1, NSEG + 1)],
         'eje': [[round(a, 4), round(b, 5), round(c, 5)] for a, b, c, _, _ in EJE],
         'piezas': out}
json.dump(datos, open(os.path.join(SAL, 'medula.json'), 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
print('listo', os.path.getsize(os.path.join(SAL, 'medula.glb')), 'bytes')
