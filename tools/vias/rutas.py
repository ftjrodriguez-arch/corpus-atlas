"""Datos de las vías nerviosas (B11.3): puntos de paso medidos en las mallas del atlas. Sin Blender: lo usan construir.py y medir_trazos.py."""
import json, math, os, sys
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
def capxs(y, z):  # frontera medida suavizada (media de ±4 mm en z y ±2 mm en y): la lámina de la cápsula y los haces que la atraviesan no tienen dientes
    v = [capx(yy, z + dz) for yy in (y - 2, y, y + 2) for dz in (-4, -3, -2, -1, 0, 1, 2, 3, 4)]
    return sum(v) / len(v)
def cp(y, z, r): return (round(capxs(y, z), 2), y, z, r)  # punto del recorrido DENTRO de la cápsula (lado derecho)
def inw(p, d=2.0):  # empuja un punto de la corteza hacia dentro del encéfalo
    o = (-10.0, 1645.0, -8.0); v = [o[i] - p[i] for i in range(3)]; n = math.sqrt(sum(a * a for a in v)); return tuple(p[i] + d * v[i] / n for i in range(3))
def corteza(k, r=0.7, d=2.0):
    q = inw(NEAR[k], d); return (round(q[0], 2), round(q[1], 2), round(q[2], 2), r)


# ───────── recorridos (lado derecho = origen D; el izquierdo se obtiene espejando x) ─────────
# Cada rama: lista de puntos (x, y, z, radio) en el sentido de la conducción. Un radio mayor en un punto = núcleo de relevo.
R = A['spin']['1.535']
def esp(k): return R[k]  # [x, y, z, tamaño] del tracto medular en C1


TRONCO_CS = [(-12.6, 1610, 0.3, 1.9), (-11.0, 1604, 0, 1.9), (-9.4, 1596, 0.5, 1.7), (-8.0, 1588, -1, 1.7), (-6.3, 1581, -4, 1.7), (-3.8, 1575, -8.6, 1.7), (-3.8, 1570, -10.7, 1.7),
             (-3.2, 1565, -13.4, 1.7), (-2.6, 1560, -16, 1.7), (-1.6, 1555, -21, 1.5), (0.0, 1550, -25, 1.3), (2.3, 1545, -28.5, 1.0), (3.7, 1540, -29.5, 0.8), (4.0, 1538.8, -29.5, 0.7)]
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
ECP = {'posterior': [(-4.5, 1538.8, -29.9, .6), (-6.8, 1546, -28.8, .7), (-7.8, 1556, -26.8, .8), (-8.4, 1562, -25.8, .85), (-10, 1569, -25.6, .9), (-11, 1575, -26.5, 1.0), (-12, 1581, -33.5, 1.05), (-11.4, 1585, -36.5, 1.1),
                 (-9.8, 1589, -38.7, 1.0), (-5.5, 1594, -38.3, .9), (-3.5, 1598, -37.5, .8)]}
ECA = {'anterior': [(4.5, 1538.8, -26.8, .6), (7.0, 1548, -24.5, .7), (8.6, 1560, -23, .8), (10.8, 1572, -23, .8), (10.3, 1580, -24, .8), (9.3, 1585.5, -26.5, .85), (7.6, 1590, -28.5, .9),
                (4.5, 1591.5, -31.5, .9), (0, 1592, -31, .8), (-3.0, 1593, -29, .8), (-3.5, 1594, -27, .8)]}
CPC = {'frontopontina': [(-27, 1662, 45, .7), (-24, 1650, 38, .9), cp(1640, 22, 1.1), cp(1630, 19, 1.2), (-9.5, 1619, 8, 1.2), (-6.5, 1612, 5, 1.1), (-6, 1604, 3, 1.1), (-6, 1596, 3, 1.5),
                       (-5.5, 1590, 1, 1.2), (-2, 1588.5, 2, 1.1), (0, 1588, 2, 1.1), (3, 1587.5, 0.5, 1.1), (12, 1587, -6, 1.4), (20, 1586, -14, 1.5), (24.8, 1587.5, -21, 1.4), (25.8, 1592, -29, 1.1), (22, 1596, -30, .9)]}

# visual: ojo D. La retina temporal sigue ipsilateral; la nasal cruza en el quiasma
NERVIO = [(p[0], p[1], p[2]) for p in sorted(A['lin']['n3048'], key=lambda p: -p[2]) if p[2] < 50]  # z de 48 a 21: de la salida del globo al quiasma (los puntos dentro del globo no entran)
TRACTO = [(p[0], p[1], p[2]) for p in sorted(A['lin']['n2992'], key=lambda p: -p[2])][:-1]   # z de 15 a −10: del quiasma al geniculado (el último punto, más atrás que el geniculado, haría un gancho)
def con_r(L, r): return [(p[0], p[1], p[2], r) for p in L]
def radiacion(meyer, off):
    if not meyer:
        L = [(-19.5, 1612, -13.5, 1.0), (-24, 1616, -20, .9), (-31, 1620, -32, .9), (-32, 1622, -48, .9), (-26, 1622, -62, .9), (-17, 1623, -66, .8)]
        e = inw(NEAR['calcUp'], 1.8)
    else:
        L = [(-19.5, 1612, -13.5, 1.0), (-26, 1611, -12.5, .9), (-31, 1609, -8, .9), (-36.5, 1607.5, -5.5, .9), (-40.5, 1609, -11, .9), (-41, 1612, -19, .9), (-40, 1614, -30, .9), (-33, 1618, -50, .9), (-24, 1618, -64, .8)]
        e = inw(NEAR['calcLo'], 1.8)
    return [(p[0] - off, p[1], p[2], p[3]) for p in L] + [(e[0], e[1], e[2], .7)]
RETINA_T = [(-36, 1591, 58, .5), (-31, 1591.5, 54, .6), (-27.5, 1593, 52, .7)]
RETINA_N = [(-21, 1591, 57, .5), (-25.5, 1592, 53, .6), (-27.5, 1593, 52, .7)]
def tubo_nervio(r): return con_r(NERVIO, r)
VIS = {
    'temporal directa': RETINA_T + tubo_nervio(.8) + [(-5.4, 1611, 17.4, .8)] + con_r(TRACTO, .8) + radiacion(False, 0),
    'temporal por el bucle de Meyer': RETINA_T + tubo_nervio(.8) + [(-5.4, 1611, 17.4, .8)] + con_r(TRACTO, .8) + radiacion(True, 0),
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
    'cs': [('Cortex motor primario (giro precentral)', 'Primary motor cortex (precentral gyrus)', NEAR['mano']), ('Pirámide bulbar', 'Medullary pyramid', (-3.8, 1570, -10.7)), ('Decusación piramidal', 'Pyramidal decussation', (0.0, 1550, -25))],
    'dcml': [('Núcleo grácil', 'Gracile nucleus', (-2.6, 1551, -31.5)), ('Núcleo cuneiforme', 'Cuneate nucleus', (-5.0, 1557, -30)), ('Decusación del lemnisco medial', 'Decussation of the medial lemniscus', (0, 1559.5, -20.5)), ('VPL del tálamo', 'Thalamic VPL', (17.5, 1623, -8))],
    'stt': [('Lemnisco espinal', 'Spinal lemniscus', (11.5, 1585, -18)), ('VPL del tálamo', 'Thalamic VPL', (17.5, 1623, -8))],
    'vis': [('Quiasma óptico (cruzan las fibras nasales)', 'Optic chiasm (nasal fibres cross)', (0, 1612, 17)), ('Cuerpo geniculado lateral', 'Lateral geniculate body', (-19.5, 1612, -13.5)), ('Corteza visual (surco calcarino)', 'Visual cortex (calcarine sulcus)', tuple(inw(NEAR['calcUp'], 1.8)))],
    'aud': [('Núcleos cocleares', 'Cochlear nuclei', (-7.3, 1580.5, -10.6)), ('Cuerpo trapezoide', 'Trapezoid body', (0, 1582, -10)), ('Colículo inferior', 'Inferior colliculus', (-6.5, 1607.7, -16.2)), ('Cuerpo geniculado medial', 'Medial geniculate body', (-14.3, 1612.2, -13.3)), ('Corteza auditiva (giro de Heschl)', 'Auditory cortex (Heschl gyrus)', tuple(inw(NEAR['heschl'], 1.8)))],
    'cer': [('Pedúnculo cerebeloso inferior', 'Inferior cerebellar peduncle', (-13, 1577, -30)), ('Pedúnculo cerebeloso superior', 'Superior cerebellar peduncle', (7.1, 1590, -28)), ('Pedúnculo cerebeloso medio', 'Middle cerebellar peduncle', (20, 1586, -14)), ('Núcleos del puente', 'Pontine nuclei', (-6, 1596, 3))],
}


RAMAS = {'cs': CS, 'dcml': DC, 'stt': ST, 'vis': VIS, 'aud': AUD, 'cer-eca': ECA, 'cer-ecp': ECP, 'cer-cpc': CPC}
