"""2.2 Interóseos palmares 1.º y 2.º (la malla del atlas solo trae el 3.º, el del meñique). Modelado propio, pendiente de revisión.
Esquema de tres músculos unipeniformes: el 1.º nace en la cara cubital del 2.º metacarpiano y el 2.º, en la cara radial del
4.º, es decir, en la cara que mira al 3.er dedo. Cada uno pasa por el costado de la articulación metacarpofalángica, palmar
al eje de flexión, y termina en la base de la falange proximal de su mismo dedo, donde empieza la expansión extensora (que no tiene malla propia).
Los anchos y grosores son aproximados (vientre de unos 4 × 3 mm, limitado por el hueco que dejan los vecinos)."""
import sys, os
sys.dont_write_bytecode = True
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from forma import *

J = Juego('m_lr')
ORD = {2: 'Second', 3: 'Third', 4: 'Fourth'}
# Estaciones leídas en los cortes transversales: [posición (0 base del metacarpiano, 1 cabeza; más de 1, falange),
# mm hacia el 3.er dedo, mm hacia la palma, ángulo del ancho (0 hacia el 3.er dedo, 90 hacia la palma), ancho, grosor (mm)]
EST = {2: [(.19, 4.0, -1.6, 80, 1.6, 1.0), (.28, 4.1, -2.0, 80, 2.8, 1.9), (.38, 4.5, -2.2, 80, 3.8, 2.9), (.50, 4.9, -2.0, 80, 4.4, 3.4),
           (.62, 5.5, -1.1, 75, 4.4, 3.1), (.72, 5.6, .5, 75, 3.8, 2.6), (.82, 6.2, 2.0, 80, 3.0, 1.8), (.93, 8.3, 2.7, 88, 2.6, 1.1),
           (1.00, 8.1, 2.2, 90, 2.6, 1.0), (1.06, 6.9, 1.2, 95, 2.8, .9), (1.12, 6.2, .2, 95, 2.6, .6)],
       4: [(.20, 4.2, .4, 80, 1.4, .9), (.28, 4.2, -.2, 80, 2.6, 1.8), (.38, 4.0, -1.1, 80, 3.4, 2.7), (.50, 4.6, -1.7, 80, 4.1, 3.2),
           (.62, 5.0, -1.2, 75, 4.0, 3.0), (.72, 5.6, -.7, 70, 3.4, 2.4), (.82, 6.8, .1, 70, 2.6, 1.6), (.93, 9.0, 1.3, 70, 2.0, .9),
           (1.00, 8.7, .2, 75, 2.0, .9), (1.06, 7.7, -1.9, 70, 2.2, .8), (1.12, 5.9, -4.1, 50, 2.2, .6)]}
NS, K = 18, 12


def construir(lado, f):
    P = lambda n: J.pieza(n, lado)[:2]
    mc, pp = P(f'{ORD[f]} metacarpal bone'), P(f'Proximal phalanx of {ORD[f].lower()} finger of hand')
    tercero = P('Third metacarpal bone')[0]
    c, ax, t0, t1 = marco_hueso(mc[0])
    cab = c + ax * t1
    axp = unit(pp[0].mean(0) - cab)
    ctr = []
    for s, l, q, be, w, t in EST[f]:
        e = ax if s <= 1 else axp
        o = c + ax * (t0 + (t1 - t0) * s) if s <= 1 else cab + axp * (s - 1) * (t1 - t0)
        pal = np.array([0, 0, 1.])
        pal = unit(pal - pal @ e * e)
        lat = np.cross(e, pal)
        lat *= np.sign(lat @ (tercero.mean(0) - c))
        b_ = np.radians(be)
        ctr.append(np.r_[o + (lat * l + pal * q) * .001, -np.sin(b_) * lat + np.cos(b_) * pal, w * .001, t * .001])
    C = curva(ctr, NS)
    tan, sec = secciones(C[:, :3], C[:, 3:6], C[:, 6], C[:, 7], K)
    V, F = tubo(np.vstack([C[0, :3] - tan[0] * .0015, C[-1, :3] + tan[-1] * .0012]), sec)
    obst = [P(n) for n in ('Second metacarpal bone', 'Third metacarpal bone', 'Fourth metacarpal bone',
                           f'Proximal phalanx of {ORD[f].lower()} finger of hand', 'Proximal phalanx of third finger of hand',
                           'Transverse head of adductor pollicis', 'Oblique head of adductor pollicis')]
    for n in ('Lumbrical muscles of hand', 'Dorsal interossei muscles of hand', 'Flexor digitorum profundus', 'Extensor digitorum'):
        obst += partes(P(n))
    return orientar(separar(V, F, obst, .00012), F)


sal = {}
for lado, i in (('derecho', 'n1766'), ('izquierdo', 'n1774')):
    sal[i] = unir(construir(lado, 2), construir(lado, 4))
guardar(salida(r'X:\tmp\corpus-v173\piezas\sal_22.json'), sal)
