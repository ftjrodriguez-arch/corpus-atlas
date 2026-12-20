#!/usr/bin/env python3
"""Vías nerviosas con cortes por niveles (B11.3): construye data/vias.glb y data/vias.json con Blender, sin primitivas.

Uso (desde la raíz del repositorio):
  "X:/software/Blender 5.2/blender.exe" -b -P tools/vias/construir.py -- data

Entradas (en tools/vias/, las escribe medir.js midiendo las mallas del atlas):
  anclas.json               centros, puntos de la corteza, centro-líneas de nervios y tractos, y posición de los tractos medulares en C1 (mm)
  cortes_capsula_bruto.json por cada altura (cada 2 mm) y cada 2 mm hacia delante: borde lateral del tálamo/caudado y borde medial del lenticular

Forma: cada haz es un tubo barrido (spline de Catmull-Rom, sección de 14 lados, marcos transportados en paralelo, tapas) cuyo recorrido pasa por
los puntos medidos en las mallas reales (pirámides, base del pedúnculo, lemnisco, cintilla óptica, etc.). El grosor de un núcleo de relevo es un
engrosamiento del propio tubo. La cápsula interna es una lámina (rama anterior, rodilla, rama posterior) hecha con la frontera medida entre el
tálamo/caudado y el lenticular. Los tractos de la médula NO se rehacen: se usan los m5–m36 de data/medula.glb.
Cada vértice de un tubo lleva en UV0 (parámetro a lo largo de su rama en el sentido de la conducción, índice de rama): el programa los usa para
apagar «lo que queda más allá de la lesión» y para la partícula animada.
Sistema: atlas (x, y, z) en mm; x < 0 = lado derecho del paciente. Blender (X, Y, Z) = (x, −z, y) en metros; el exportador glTF devuelve el atlas."""
import json, math, os, sys
import bpy

RAIZ = os.path.dirname(os.path.abspath(__file__))
SAL = (sys.argv[sys.argv.index('--') + 1] if '--' in sys.argv else 'data')
A = json.load(open(os.path.join(RAIZ, 'anclas.json')))
CAPB = json.load(open(os.path.join(RAIZ, 'cortes_capsula_bruto.json')))
C, NEAR = A['cen'], A['near']


def c(id_): return tuple(C[id_]['c'])
def mir(p): return (-p[0], p[1], p[2], *p[3:])
def lado(L, d): return L if d == 'D' else [mir(p) for p in L]


# ───────── cápsula interna: línea media entre el tálamo/caudado y el lenticular ─────────
CAPY = sorted(int(k) for k in CAPB if len(CAPB[k]) > 3)
def capx(y, z):
    def fila(yy):
        R = CAPB[str(yy)]
        zs = [r[0] for r in R]
        z2 = min(max(z, zs[0]), zs[-1])
        for a, b in zip(R, R[1:]):
            if a[0] <= z2 <= b[0]:
                f = (z2 - a[0]) / (b[0] - a[0]) if b[0] != a[0] else 0
                return ((a[1] + a[2]) / 2) * (1 - f) + ((b[1] + b[2]) / 2) * f
        return (R[-1][1] + R[-1][2]) / 2
    y2 = min(max(y, CAPY[0]), CAPY[-1]); y0 = max(a for a in CAPY if a <= y2); y1 = min(a for a in CAPY if a >= y2)
    if y0 == y1: return fila(y0)
    f = (y2 - y0) / (y1 - y0)
    return fila(y0) * (1 - f) + fila(y1) * f
def cp(y, z, r): return (round(capx(y, z), 2), y, z, r)  # punto del recorrido DENTRO de la cápsula (lado derecho)
def inw(p, d=2.0):  # empuja un punto de la corteza hacia dentro del encéfalo
    o = (-10.0, 1645.0, -8.0); v = [o[i] - p[i] for i in range(3)]; n = math.sqrt(sum(a * a for a in v)); return tuple(p[i] + d * v[i] / n for i in range(3))
def corteza(k, r=0.7, d=2.0):
    q = inw(NEAR[k], d); return (round(q[0], 2), round(q[1], 2), round(q[2], 2), r)


# ───────── recorridos (lado derecho = origen D; el izquierdo se obtiene espejando x) ─────────
# Cada rama: lista de puntos (x, y, z, radio) en el sentido de la conducción. Un radio mayor en un punto = núcleo de relevo.
R = A['spin']['1.535']
def esp(k): return R[k]  # [x, y, z, tamaño] del tracto medular en C1


TRONCO_CS = [(-12.6, 1610, 0.3, 1.9), (-11.0, 1604, 0, 1.9), (-9.4, 1596, 0.5, 1.7), (-8.0, 1588, -1, 1.7), (-6.3, 1581, -4, 1.7), (-3.8, 1575, -8.6, 1.7), (-3.8, 1570, -10.7, 1.7),
             (-3.2, 1565, -13.4, 1.7), (-2.6, 1560, -16, 1.7), (-1.6, 1555, -20, 1.5), (0.0, 1550, -24, 1.3), (2.3, 1545, -28, 1.0), (3.7, 1540, -29.5, 0.8), (4.0, 1538.8, -29.5, 0.7)]
CS = {
    'brazo': [corteza('mano', .7), (-37, 1668, -3, .9), (-33, 1658, -4, 1.1), cp(1648, -3, 1.3), cp(1640, -4, 1.4), cp(1630, -5, 1.5), cp(1622, -3, 1.6), (-14.2, 1616, 0.5, 1.9)] + TRONCO_CS,
    'pierna': [corteza('pierna', .7), (-9.5, 1686, -27, .8), (-16, 1672, -19, 1.0), (-22, 1660, -14, 1.2), cp(1648, -11, 1.3), cp(1640, -10, 1.4), cp(1630, -9, 1.5), cp(1622, -6, 1.6), (-14.2, 1616, 0.5, 1.9)] + TRONCO_CS,
}

ML = [(2.0, 1561, -18.5, .9), (2.4, 1566, -17.5, 1.3), (2.6, 1572, -16.8, 1.5), (2.8, 1578, -16, 1.6), (3.0, 1584, -14, 1.6), (4.5, 1592, -12.5, 1.5), (6.5, 1599, -11, 1.4), (8.0, 1604, -8, 1.3), (9.0, 1608, -6, 1.2), (10.5, 1612, -5, 1.2), (14, 1618, -7, 1.3)]
def talamocortical(dest, spf):  # desde el VPL izquierdo (hemisferio contralateral), por el brazo posterior de la cápsula hasta el giro poscentral
    z = -8 if dest == 'mano' else -10
    s = [mir(p) for p in [cp(1630, z, 1.1), cp(1640, z + 1, 1.0), cp(1648, z + 1, .9)]]
    ex = {'mano': [(33, 1660, -10, .8), (38, 1667, -13, .8)], 'pierna': [(24, 1664, -22, .8), (17, 1676, -30, .8)], 'tronco': [(28, 1662, -16, .8), (26, 1672, -26, .8)]}[dest]
    return [(17.5, 1623, -8, 1.9), (19.5, 1625, -8, 1.2)] + s + ex + [mir(corteza(spf, .7))]
DC = {
    'grácil': [(-0.9, 1538.8, -30.8, .7), (-1.6, 1545, -31.5, .8), (-2.6, 1551, -31.5, 1.7), (-2.8, 1553.5, -30.5, 1.0), (-3.2, 1556, -27, .9), (-2.0, 1558, -23, .9), (0, 1559.5, -20.5, .9)] + ML + talamocortical('pierna', 'sPierna'),
    'cuneiforme': [(-1.7, 1538.8, -30.3, .7), (-3.4, 1548, -30.5, .8), (-5.0, 1557, -30, 1.6), (-4.0, 1558.5, -26, 1.0), (-2.0, 1559, -22, .9), (0, 1559.5, -20.5, .9)] + ML + talamocortical('mano', 'sMano'),
}
ST = {'lateral': [(3.7, 1538.8, -26.3, .7), (6.0, 1548, -23, .8), (8.8, 1558, -22, .9), (10.5, 1570, -21, .9), (11.5, 1585, -18, .9), (12.0, 1596, -13, .9), (11.0, 1606, -10, 1.0), (13.5, 1614, -9, 1.1)]
      + talamocortical('tronco', 'sPierna')[:-1] + [mir(tuple(inw(tuple((x + y) / 2 for x, y in zip(NEAR['sMano'], NEAR['sPierna'])), 2.0)) + (.7,))]}
# espinocerebelosas (lado del cuerpo D)
ECP = {'posterior': [(-4.5, 1538.8, -29.9, .6), (-7, 1546, -29, .7), (-10, 1556, -28, .8), (-11.5, 1568, -27, .9), (-12.5, 1574, -28.5, 1.0), (-14.5, 1577, -30, 1.1), (-13, 1583, -37, 1.1), (-9, 1589, -40, 1.0), (-5, 1594, -39, .9), (-3.5, 1598, -37.5, .8)]}
ECA = {'anterior': [(4.5, 1538.8, -26.8, .6), (8.5, 1548, -23, .7), (10.5, 1560, -22, .8), (11.5, 1572, -23, .8), (11, 1580, -24, .8), (11, 1588, -20, .8), (9, 1595, -17.5, .9), (6.2, 1597, -17, 1.0),
                (6.5, 1592, -23, 1.0), (7.5, 1588, -30, 1.0), (4, 1590, -32, .9), (0, 1591, -31, .8), (-3.0, 1593, -29, .8), (-3.5, 1594, -27, .8)]}
CPC = {'frontopontina': [(-27, 1662, 45, .7), (-24, 1650, 38, .9), cp(1640, 22, 1.1), cp(1630, 19, 1.2), (-9.5, 1619, 8, 1.2), (-6.5, 1612, 5, 1.1), (-6, 1604, 3, 1.1), (-6, 1596, 3, 1.5),
                       (-5.5, 1590, 1, 1.2), (-2, 1588.5, 2, 1.1), (0, 1588, 2, 1.1), (3, 1587.5, 0.5, 1.1), (12, 1587, -6, 1.4), (20, 1586, -14, 1.5), (26, 1587.5, -22, 1.4), (27, 1592, -30, 1.1), (22, 1596, -30, .9)]}

# visual: ojo D. La retina temporal sigue ipsilateral; la nasal cruza en el quiasma
NERVIO = [(p[0], p[1], p[2]) for p in sorted(A['lin']['n3048'], key=lambda p: -p[2])]  # z de 60 a 21: del ojo al quiasma
TRACTO = [(p[0], p[1], p[2]) for p in sorted(A['lin']['n2992'], key=lambda p: -p[2])]   # z de 15 a −15: del quiasma al geniculado
def con_r(L, r): return [(p[0], p[1], p[2], r) for p in L]
def radiacion(meyer, off):
    if not meyer:
        L = [(-19.5, 1612, -13.5, 1.0), (-24, 1616, -20, .9), (-31, 1620, -32, .9), (-32, 1622, -48, .9), (-26, 1622, -62, .9), (-17, 1623, -66, .8)]
        e = inw(NEAR['calcUp'], 1.8)
    else:
        L = [(-19.5, 1612, -13.5, 1.0), (-25, 1610, -9, .9), (-33, 1607, -2, .9), (-39, 1609, -10, .9), (-40, 1614, -30, .9), (-33, 1618, -50, .9), (-24, 1618, -64, .8)]
        e = inw(NEAR['calcLo'], 1.8)
    return [(p[0] - off, p[1], p[2], p[3]) for p in L] + [(e[0], e[1], e[2], .7)]
RETINA_T = [(-36, 1591, 58, .5), (-31, 1591.5, 54, .6), (-27.5, 1593, 52, .7)]
RETINA_N = [(-21, 1591, 57, .5), (-25.5, 1592, 53, .6), (-27.5, 1593, 52, .7)]
def tubo_nervio(r): return con_r(NERVIO, r)
VIS = {
    'temporal directa': RETINA_T + tubo_nervio(.8) + [(-5.8, 1611.5, 17.5, .8), (-6.2, 1612, 16.5, .8)] + con_r(TRACTO, .8) + radiacion(False, 0),
    'temporal por el bucle de Meyer': RETINA_T + tubo_nervio(.8) + [(-5.8, 1611.5, 17.5, .8), (-6.2, 1612, 16.5, .8)] + con_r(TRACTO, .8) + radiacion(True, 0),
    'nasal directa': RETINA_N + tubo_nervio(.7) + [(-2, 1611, 19, .7), (0, 1612, 17, .7), (2.5, 1612.3, 15.5, .7)] + [mir(p) for p in con_r(TRACTO, .7)] + [mir(p) for p in radiacion(False, -.9)],
    'nasal por el bucle de Meyer': RETINA_N + tubo_nervio(.7) + [(-2, 1611, 19, .7), (0, 1612, 17, .7), (2.5, 1612.3, 15.5, .7)] + [mir(p) for p in con_r(TRACTO, .7)] + [mir(p) for p in radiacion(True, -.9)],
}
# auditiva: oído D. Cruzada (cuerpo trapezoide) y directa
COCLEA = [(-39.5, 1580, 0.9, .5)] + con_r([tuple(p) for p in sorted(A['lin']['n3083'], key=lambda p: p[0])], .6) + con_r([tuple(p) for p in sorted(A['lin']['n3087'], key=lambda p: p[0])], .7)
def aud_post(signo, base):  # desde el núcleo coclear: oliva superior, lemnisco lateral, colículo inferior, geniculado medial, radiación acústica, giro de Heschl
    s = signo
    L = [(s * 6, 1584, -13, .9), (s * 8, 1590, -17, 1.0), (s * 8.5, 1598, -17.5, 1.1), (s * 6.5, 1607.7, -16.2, 1.7), (s * 9, 1610, -14.5, 1.0), (s * 12, 1612, -13.8, 1.0), (s * 14.3, 1612.2, -13.3, 1.5),
         (s * 18, 1614, -11, 1.0), (s * 27, 1620, -8, 1.0), (s * 37, 1628, -10, .9)]
    e = inw(NEAR['heschl'], 1.8); return L + [(s * -e[0], e[1], e[2], .7)]
AUD = {
    'cruzada (cuerpo trapezoide)': COCLEA + [(-7.3, 1580.5, -10.6, 1.5), (-4, 1581.5, -10.5, .9), (0, 1582, -10, .9), (4, 1582, -10.5, .9)] + aud_post(1, 0),
    'directa (mismo lado)': COCLEA + [(-7.3, 1580.5, -10.6, 1.5), (-6.8, 1582, -12, .9)] + aud_post(-1, 0),
}

# núcleos y puntos con rótulo [es, en, (x, y, z)] (lado derecho; se espejan)
RUT = {
    'cs': [('Cortex motor primario (giro precentral)', 'Primary motor cortex (precentral gyrus)', NEAR['mano']), ('Pirámide bulbar', 'Medullary pyramid', (-3.8, 1570, -10.7)), ('Decusación piramidal', 'Pyramidal decussation', (0.0, 1550, -24))],
    'dcml': [('Núcleo grácil', 'Gracile nucleus', (-2.6, 1551, -31.5)), ('Núcleo cuneiforme', 'Cuneate nucleus', (-5.0, 1557, -30)), ('Decusación del lemnisco medial', 'Decussation of the medial lemniscus', (0, 1559.5, -20.5)), ('VPL del tálamo', 'Thalamic VPL', (17.5, 1623, -8))],
    'stt': [('Lemnisco espinal', 'Spinal lemniscus', (11.5, 1585, -18)), ('VPL del tálamo', 'Thalamic VPL', (17.5, 1623, -8))],
    'vis': [('Quiasma óptico (cruzan las fibras nasales)', 'Optic chiasm (nasal fibres cross)', (0, 1612, 17)), ('Cuerpo geniculado lateral', 'Lateral geniculate body', (-19.5, 1612, -13.5)), ('Corteza visual (surco calcarino)', 'Visual cortex (calcarine sulcus)', tuple(inw(NEAR['calcUp'], 1.8)))],
    'aud': [('Núcleos cocleares', 'Cochlear nuclei', (-7.3, 1580.5, -10.6)), ('Cuerpo trapezoide', 'Trapezoid body', (0, 1582, -10)), ('Colículo inferior', 'Inferior colliculus', (-6.5, 1607.7, -16.2)), ('Cuerpo geniculado medial', 'Medial geniculate body', (-14.3, 1612.2, -13.3)), ('Corteza auditiva (giro de Heschl)', 'Auditory cortex (Heschl gyrus)', tuple(inw(NEAR['heschl'], 1.8)))],
    'cer': [('Pedúnculo cerebeloso inferior', 'Inferior cerebellar peduncle', (-13, 1577, -30)), ('Pedúnculo cerebeloso superior', 'Superior cerebellar peduncle', (7.1, 1590, -28)), ('Pedúnculo cerebeloso medio', 'Middle cerebellar peduncle', (20, 1586, -14)), ('Núcleos del puente', 'Pontine nuclei', (-6, 1596, 3))],
}

# ───────── geometría ─────────
def catmull(P, paso=0.7):
    n = len(P); out = []
    for i in range(n - 1):
        p0, p1, p2, p3 = P[max(i - 1, 0)], P[i], P[i + 1], P[min(i + 2, n - 1)]
        L = math.dist(p1[:3], p2[:3]); k = max(2, int(L / paso))
        for j in range(k):
            t = j / k; t2, t3 = t * t, t * t * t
            q = [0.5 * ((2 * p1[m]) + (-p0[m] + p2[m]) * t + (2 * p0[m] - 5 * p1[m] + 4 * p2[m] - p3[m]) * t2 + (-p0[m] + 3 * p1[m] - 3 * p2[m] + p3[m]) * t3) for m in range(3)]
            q.append(p1[3] + (p2[3] - p1[3]) * t); out.append(q)
    out.append(list(P[-1])); return out


def sub(a, b): return [a[i] - b[i] for i in range(3)]
def cross(a, b): return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
def nrm(a):
    n = math.sqrt(sum(x * x for x in a)) or 1; return [x / n for x in a]
NL = 14


def tubo(ramas, V, T, U):
    """añade los tubos de una pieza: ramas = lista de polilíneas; U[i] = (parámetro, índice de rama)"""
    info = []
    for bi, P in enumerate(ramas):
        S = catmull(P); n = len(S)
        L = [0.0]
        for i in range(1, n): L.append(L[-1] + math.dist(S[i][:3], S[i - 1][:3]))
        tot = L[-1]
        t0 = nrm(sub(S[1], S[0])); ref = [0, 0, 1] if abs(t0[2]) < .9 else [1, 0, 0]
        u = nrm(cross(t0, ref)); v = cross(t0, u)
        base = len(V)
        for i in range(n):
            tg = nrm(sub(S[min(i + 1, n - 1)], S[max(i - 1, 0)]))
            u = nrm(cross(v, tg)); v = nrm(cross(tg, u)) if False else cross(tg, u)
            for k in range(NL):
                a = 2 * math.pi * k / NL; r = S[i][3]
                V.append([S[i][0] + r * (math.cos(a) * u[0] + math.sin(a) * v[0]), S[i][1] + r * (math.cos(a) * u[1] + math.sin(a) * v[1]), S[i][2] + r * (math.cos(a) * u[2] + math.sin(a) * v[2])])
                U.append((L[i] / tot, bi))
        for i in range(n - 1):
            for k in range(NL):
                a, b = base + i * NL + k, base + i * NL + (k + 1) % NL
                T.append((a, b, b + NL)); T.append((a, b + NL, a + NL))
        for end, sgn in ((0, 1), (n - 1, -1)):
            ci = len(V); V.append(list(S[end][:3])); U.append((end / max(n - 1, 1), bi))
            for k in range(NL):
                a, b = base + end * NL + k, base + end * NL + (k + 1) % NL
                T.append((ci, b, a) if sgn == 1 else (ci, a, b))
        info.append({'puntos': [[round(q[0], 2), round(q[1], 2), round(q[2], 2)] for q in S[::2]] + ([[round(S[-1][0], 2), round(S[-1][1], 2), round(S[-1][2], 2)]] if (n - 1) % 2 else []), 'long': round(tot, 1)})
    return info


def capsula(d):
    """lámina de 4 mm de espesor siguiendo la frontera tálamo/caudado–lenticular; filas = alturas, columnas = z"""
    V, T = [], []
    ys = [y for y in CAPY]; NZ = 25
    ZR = {y: (min(r[0] for r in CAPB[str(y)]), max(r[0] for r in CAPB[str(y)])) for y in ys}
    def zrow(y): return [ZR[y][0] + (ZR[y][1] - ZR[y][0]) * j / (NZ - 1) for j in range(NZ)]
    def pt(y, z, off):
        x = capx(y, z); x2, x1 = capx(y, z + 1.5), capx(y, z - 1.5); tz = 3.0; nx, nz = tz, -(x2 - x1); nl = math.hypot(nx, nz) or 1; nx, nz = nx / nl, nz / nl
        return [x + nx * off, y, z + nz * off]
    for off in (-2.0, 2.0):
        for y in ys:
            for z in zrow(y): V.append(pt(y, z, off))
    nz_, ny_ = NZ, len(ys); h = ny_ * nz_
    for s, flip in ((0, 1), (h, -1)):
        for i in range(ny_ - 1):
            for j in range(nz_ - 1):
                a, b, c2, e = s + i * nz_ + j, s + i * nz_ + j + 1, s + (i + 1) * nz_ + j + 1, s + (i + 1) * nz_ + j
                T += [(a, b, c2), (a, c2, e)] if flip == 1 else [(a, c2, b), (a, e, c2)]
    for i in range(ny_ - 1):  # bordes (z mínimo y máximo)
        for j in (0, nz_ - 1):
            a, b, a2, b2 = i * nz_ + j, (i + 1) * nz_ + j, h + i * nz_ + j, h + (i + 1) * nz_ + j
            T += [(a, b, b2), (a, b2, a2)] if j == 0 else [(a, b2, b), (a, a2, b2)]
    for j in range(nz_ - 1):  # tapas (y mínimo y máximo)
        for i in (0, ny_ - 1):
            a, b, a2, b2 = i * nz_ + j, i * nz_ + j + 1, h + i * nz_ + j, h + i * nz_ + j + 1
            T += [(a, a2, b2), (a, b2, b)] if i == 0 else [(a, b2, a2), (a, b, b2)]
    if d == 'I': V = [[-p[0], p[1], p[2]] for p in V]; T = [(a, c2, b) for a, b, c2 in T]
    return V, T


# ───────── escena ─────────
bpy.ops.wm.read_factory_settings(use_empty=True)
piezas, vias, n = [], {}, 0
def objeto(id_, V, T, U=None):
    me = bpy.data.meshes.new(id_)
    me.from_pydata([(p[0] / 1000, -p[2] / 1000, p[1] / 1000) for p in V], [], [tuple(f) for f in T])
    if U:
        uv = me.uv_layers.new(name='UVMap'); cal = [(U[l.vertex_index][0], U[l.vertex_index][1] / 10 + .05) for l in me.loops]
        for i, l in enumerate(me.loops): uv.data[i].uv = cal[i]
    me.update(); ob = bpy.data.objects.new(id_, me); bpy.context.collection.objects.link(ob); return ob

NOMV = {  # clave: (es, en, la, color, sentido, espinal)
    'cs': ('Vía corticoespinal (piramidal)', 'Corticospinal (pyramidal) pathway', 'Tractus corticospinalis', '#f59e0b'),
    'dcml': ('Columna dorsal – lemnisco medial', 'Dorsal column – medial lemniscus', 'Lemniscus medialis', '#3b82f6'),
    'stt': ('Vía espinotalámica', 'Spinothalamic pathway', 'Tractus spinothalamicus', '#a855f7'),
    'vis': ('Vía visual', 'Visual pathway', 'Via optica', '#22d3ee'),
    'aud': ('Vía auditiva', 'Auditory pathway', 'Via auditoria', '#f472b6'),
    'cer-eca': ('Vía espinocerebelosa anterior', 'Anterior spinocerebellar pathway', 'Tractus spinocerebellaris anterior', '#4ade80'),
    'cer-ecp': ('Vía espinocerebelosa posterior', 'Posterior spinocerebellar pathway', 'Tractus spinocerebellaris posterior', '#22c55e'),
    'cer-cpc': ('Vía corticopontocerebelosa', 'Corticopontocerebellar pathway', 'Tractus corticopontocerebellaris', '#2dd4bf'),
}
RAMAS = {'cs': CS, 'dcml': DC, 'stt': ST, 'vis': VIS, 'aud': AUD, 'cer-eca': ECA, 'cer-ecp': ECP, 'cer-cpc': CPC}
# tractos medulares que continúan cada vía: clave de medula.json con su lado (i/d) para el origen D; el origen I los espeja
ESP = {'cs': (['n3429:i', 'n3434:d'], 'despues'), 'dcml': (['n3421:d', 'n3422:d'], 'antes'), 'stt': (['n3436:i', 'n3435:i'], 'antes'),
       'cer-eca': (['n3439:i', 'n3439:d'], 'antes'), 'cer-ecp': (['n3438:d'], 'antes'), 'vis': ([], None), 'aud': ([], None), 'cer-cpc': ([], None)}
for k, ramas in RAMAS.items():
    for d in ('D', 'I'):
        n += 1; id_ = f'v{n}'
        R2 = [lado(r, d) for r in ramas.values()]
        V, T, U = [], [], []
        info = tubo(R2, V, T, U)
        objeto(id_, V, T, U)
        e = NOMV[k]
        piezas.append({'id': id_, 'via': k, 'lado': d, 'es': e[0] + (' (origen derecho)' if d == 'D' else ' (origen izquierdo)'), 'en': e[1] + (' (right origin)' if d == 'D' else ' (left origin)'), 'la': e[2],
                       'color': e[3], 'ramas': [{'nombre': nm, **inf} for nm, inf in zip(ramas.keys(), info)]})
for d in ('D', 'I'):
    n += 1; V, T = capsula(d); objeto(f'v{n}', V, T)
    piezas.append({'id': f'v{n}', 'via': 'capsula', 'lado': d, 'es': 'Cápsula interna' + (' (derecha)' if d == 'D' else ' (izquierda)'), 'en': 'Internal capsule' + (' (right)' if d == 'D' else ' (left)'), 'la': 'Capsula interna', 'color': '#94a3b8', 'ramas': []})
datos = {'_doc': 'Vías nerviosas (tools/vias/construir.py). piezas: ids v… del catálogo; ramas: recorrido (mm) en el sentido de la conducción; rotulos por vía; espinal: tractos de data/medula.json que continúan la vía.',
         'piezas': piezas, 'espinal': {k: {'claves': v[0], 'orden': v[1]} for k, v in ESP.items()},
         'rotulos': {k: [[a, b, [round(q, 1) for q in p]] for a, b, p in v] for k, v in RUT.items()}}
os.makedirs(SAL, exist_ok=True)
bpy.ops.object.select_all(action='SELECT')
bpy.ops.export_scene.gltf(filepath=os.path.join(SAL, 'vias.glb'), export_format='GLB', export_yup=True, export_apply=False, export_materials='NONE', export_normals=False,
                          export_draco_mesh_compression_enable=True, export_draco_mesh_compression_level=6, export_draco_position_quantization=14, export_texcoords=True, export_draco_texcoord_quantization=12)
json.dump(datos, open(os.path.join(SAL, 'vias.json'), 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
print('listo', len(piezas), 'piezas', os.path.getsize(os.path.join(SAL, 'vias.glb')), 'bytes')
