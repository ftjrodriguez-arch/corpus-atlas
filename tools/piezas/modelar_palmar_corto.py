"""2.1 Palmar corto (x21 izquierdo, x22 derecho). Modelado propio, pendiente de revisión profesional.
Lámina subcutánea de fascículos transversales: nace en el borde cubital de la parte central de la aponeurosis palmar y en
el retináculo flexor (extremo proximal), pasa por encima de la fascia y los músculos hipotenares y termina en la dermis
del borde cubital de la palma. Se calcula con rayos en torno a un eje paralelo al 5.º metacarpiano: cada punto queda entre
la capa de apoyo (músculos, aponeurosis, vasos y nervios) y la piel (la más profunda de las dos, hombre o mujer).
Aproximado: 23 mm de alto, unos 30 mm de largo y 0,9 mm de grosor máximo, con ocho fascículos desiguales."""
import sys, os
sys.dont_write_bytecode = True
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from bl import *

JM, JF = Juego('m_lr'), Juego('f_lr')
NV, NU = 49, 13                   # puntos a lo ancho (proximal-distal) y a lo largo de la fibra
# fascículos: [centro, semiancho, grosor relativo, retraso del origen, retraso del final (mm)]
FAS = np.array([[.045, .050, .55, 1.6, 3.4], [.15, .075, .85, .6, 1.2], [.29, .085, 1, 0, 0], [.43, .075, .9, .9, 1.7],
                [.555, .070, 1, .2, .5], [.69, .085, .95, 0, 1.4], [.83, .075, .8, .8, .4], [.95, .055, .55, 1.9, 3.0]])


def fasc(v):
    """Perfil de grosor (0 a 1), retraso del origen y del final a la altura v."""
    w = np.maximum(0, 1 - ((v - FAS[:, 0]) / (FAS[:, 1] * 1.25)) ** 2)
    g = np.exp(-((v - FAS[:, 0]) / FAS[:, 1]) ** 2)
    return float((np.sqrt(w) * FAS[:, 2]).max()), float((g * FAS[:, 3]).sum() / g.sum()), float((g * FAS[:, 4]).sum() / g.sum())



Y0, Y1 = 0.8362, 0.8135           # extremos proximal y distal
GR = 0.00045                      # medio grosor máximo (0,9 mm en total)
paso = lambda x: np.clip(x, 0, 1) ** 2 * (3 - 2 * np.clip(x, 0, 1))


def construir(lado):
    s = LADOS[lado]
    P = lambda J, *n: arbol(*[J.pieza(x, lado)[:2] for x in n])
    apoyo = P(JM, 'Abductor digiti minimi of hand', 'Flexor digiti minimi of hand', 'Opponens digiti minimi muscle of hand',
              'Fifth metacarpal bone', 'Pisiform bone', 'Hamate bone', 'Palmar aponeurosis', 'Flexor retinaculum of wrist',
              'Proper palmar digital branches of ulnar nerve', 'Proper palmar digital arteries', 'Superficial branch of ulnar nerve')
    piel = ['Palm', 'Dorsum of hand', 'Anterior region of wrist']
    pieles = [P(JM, *piel), P(JF, *piel)]
    ax, az = 0.2475 * s, 0.024     # eje de los rayos
    RS, RP, TH, YY, FS = (np.full((NV, NU), np.nan) for _ in range(5))
    for j in range(NV):
        v = j / (NV - 1)
        perfil, r0, r1 = fasc(v)
        FS[j] = perfil
        # el origen sigue el borde de la aponeurosis (arriba, el retináculo) y cada fascículo acaba a distinta altura
        ori = -0.0072 - 0.0012 * np.sin(np.pi * v) + 0.001 * r0
        fin = np.radians(53 - 5 * abs(2 * v - 1) ** 3 - 2.2 * r1)
        th0 = np.arcsin(np.clip(ori / 0.0185, -1, 1))
        for i in range(NU):
            u = i / (NU - 1)
            th = th0 + (fin - th0) * u
            y = Y0 + (Y1 - Y0) * v - 0.0030 * u * (1 - 0.3 * v) + 0.0006 * np.sin(3.1 * u + 7 * v)   # leve oblicuidad distal
            d = np.array([np.sin(th) * -s, 0, np.cos(th)])
            o = np.array([ax, y, az])
            far = o + d * 0.08
            h = rayo(apoyo, far, -d, 0.08)
            RS[j, i] = 0.08 - h[1] if h else np.nan
            RP[j, i] = min(0.08 - rayo(t, far, -d, 0.08)[1] for t in pieles if rayo(t, far, -d, 0.08))
            TH[j, i], YY[j, i] = th, y
    if np.isnan(RS).any():         # más allá del músculo no hay apoyo: se prolonga el último valor de la fila
        for r in RS:
            for i in range(1, NU):
                if np.isnan(r[i]):
                    r[i] = r[i - 1]
    # envolvente suave por encima del apoyo
    E = RS.copy()
    for _ in range(25):
        E = np.maximum(suavizar_rejilla(E[..., None], 2)[..., 0], RS)
    E = suavizar_rejilla(E[..., None], 3)[..., 0]
    E = np.maximum(E, RS + 0.00005)
    PI = suavizar_rejilla(RP[..., None], 3)[..., 0]
    PI = np.minimum(PI, RP)
    U = np.linspace(0, 1, NU)[None, :].repeat(NV, 0)
    Vv = np.linspace(0, 1, NV)[:, None].repeat(NU, 1)
    borde = np.minimum(1, np.minimum(Vv, 1 - Vv) * 14)
    g = GR * (0.16 + 0.84 * (0.35 + 0.65 * FS) * np.sin(np.pi * np.clip(0.06 + 0.88 * U, 0, 1)) ** 0.75 * (0.15 + 0.85 * borde))
    bajo = E + 0.00025 + g                                  # centro de la lámina pegado al apoyo
    alto = PI - 0.00080 - g                                 # centro de la lámina bajo la dermis
    R = bajo + (alto - bajo) * paso((U - 0.30) / 0.70) ** 1.15
    R = np.clip(suavizar_rejilla(R[..., None], 2)[..., 0], bajo, np.maximum(alto, bajo))
    dirs = np.stack([np.sin(TH) * -s, np.zeros_like(TH), np.cos(TH)], -1)
    C = np.stack([np.full_like(TH, ax), YY, np.full_like(TH, az)], -1) + dirs * R[..., None]
    # normal de la lámina y grosor a cada lado
    N = np.cross(np.gradient(C, axis=1), np.gradient(C, axis=0))
    N /= np.linalg.norm(N, axis=-1, keepdims=True)
    N *= np.sign((N * dirs).sum(-1, keepdims=True))
    return lamina(C + N * g[..., None], C - N * g[..., None])


guardar(salida(r'X:\tmp\corpus-v173\piezas\sal_21.json'), {'x21': construir('izquierdo'), 'x22': construir('derecho')})
