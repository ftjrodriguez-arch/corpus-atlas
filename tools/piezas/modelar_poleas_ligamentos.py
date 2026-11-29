"""2.5 Poleas de los flexores, placas palmares metacarpofalángicas, ligamento anterolateral y ligamento femoropatelar medial.
Modelado propio a partir de los huesos y tendones del atlas, pendiente de revisión profesional. Uso: ver bl.py; escribe
<salida>_bolsas.json (poleas) y <salida>_articular.json (ligamentos).

Disposición (los tamaños son APROXIMADOS y proporcionales a los huesos de este modelo):
- Poleas A1–A5: A1, A3 y A5 sobre las articulaciones MCF, IFP e IFD; A2 sobre la mitad proximal de la falange proximal y A4
  sobre el centro de la falange media. Doyle JR, «Anatomy of the finger flexor tendon sheath and pulley system», J Hand Surg Am, 1988.
- Pulgar: A1 (MCF), oblicua (de proximal y cubital a distal y radial) y A2 (cerca de la IF). Doyle JR, Blythe WF, «Anatomy of
  the flexor tendon sheath and pulleys of the thumb», J Hand Surg Am, 1977.
- Placas palmares: del cuello del metacarpiano (parte fina) a la base de la falange proximal (parte firme). Gray's Anatomy.
- Anterolateral. Origen discutido: Claes et al. (2013) lo describen ligeramente anterior al origen del colateral peroneo;
  Kennedy et al. (2015), proximal y posterior. Se representa la segunda descripción. Inserción en la tibia entre el tubérculo
  de Gerdy y la cabeza del peroné. Claes S et al., «Anatomy of the anterolateral ligament of the knee», J Anat, 2013.
  Kennedy MI et al., «The anterolateral ligament: an anatomic, radiographic, and biomechanical analysis», Am J Sports Med, 2015.
- Femoropatelar medial: de la zona entre el epicóndilo medial y el tubérculo del aductor a la parte superior del borde medial
  de la rótula. LaPrade RF et al., «The anatomy of the medial part of the knee», J Bone Joint Surg Am, 2007."""
import sys, os
sys.dont_write_bytecode = True
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from forma import *

J = Juego('m_lr')
ORD = ['', 'First', 'Second', 'Third', 'Fourth', 'Fifth']
TEND = ['Flexor digitorum profundus', 'Humero-ulnar head of flexor digitorum superficialis',
        'Radial head of flexor digitorum superficialis', 'Flexor pollicis longus', 'Synovial sheaths of digits of hand']


def recorte(P, x, r):
    V, F = P
    k = (np.linalg.norm(V[F].mean(1) - x, axis=1) < r)
    return V, F[k]


class Dedo:
    def __init__(self, lado, f):
        self.lado, self.f = lado, f
        P = lambda n: J.pieza(n, lado)[:2]
        q = ORD[f].lower()
        n = [f'{ORD[f]} metacarpal bone'] + [f'{k} phalanx of {q} finger of hand' for k in (('Proximal', 'Distal') if f == 1 else ('Proximal', 'Middle', 'Distal'))]
        self.h = [P(k) for k in n]
        c = [h[0].mean(0) for h in self.h]
        self.m = []
        for i, h in enumerate(self.h):
            dis = c[i + 1] - c[i] if i + 1 < len(c) else c[i] - c[i - 1]
            self.m.append(marco_hueso(h[0], dis))
        self.tend = [P(k) for k in TEND]
        self.otros = [P(k) for k in ('Articular capsules of metacarpophalangeal joints', 'Articular capsules of proximal interphalangeal joints',
                                     'Articular capsules of distal interphalangeal joints', 'Palmar interphalangeal ligaments',
                                     'Cruciform part of fibrous sheath of digit of hand')]

    def hueso(self, i, s):
        c, a, t0, t1 = self.m[i]
        return c + a * (t0 + (t1 - t0) * s), a, t1 - t0

    def artic(self, i):
        a, b = self.hueso(i, 1), self.hueso(i + 1, 0)
        return (a[0] + b[0]) / 2, unit(a[1] + b[1])

    def marco(self, x, e, tendones=True):
        """Centro del tendón y direcciones palmar y lateral en el punto x del eje del dedo."""
        Q = []
        for V, F in (self.tend[:4] if tendones else []):
            k = (np.abs((V - x) @ e) < .006) & (np.linalg.norm(V - x, axis=1) < .014)
            Q.append(V[k])
        Q = np.vstack(Q)
        pal = Q.mean(0) - x
        pal = unit(pal - pal @ e * e)
        lat = np.cross(e, pal)
        tw = np.abs((Q - x) @ lat).max()
        Hv = np.vstack([h[0] for h in self.h])
        k = (np.abs((Hv - x) @ e) < .005) & (np.linalg.norm(Hv - x, axis=1) < .02)
        bw = np.abs((Hv[k] - x) @ lat).max()
        return pal, lat, tw, bw

    def polea(self, x, e, largo, NV, inclina=0.0, grosor=.0006):
        pal, lat, tw, bw = self.marco(x, e)
        hw = min(bw * .76, max(tw + .0014, .0034))
        t = arbol(*[recorte(P, x, .03) for P in self.h + self.tend + self.otros if len(recorte(P, x, .03)[1])])
        return banda(t, x - lat * hw, x + lat * hw, pal, largo, largo, 13, NV, grosor, hueco=.0002, lejos=.013, filos=.45, medio=.86, inclina=inclina)

    def placa(self):
        x, e = self.artic(0)
        pal, lat, tw, bw = self.marco(x, e)
        lmc = self.m[0][3] - self.m[0][2]
        a = self.hueso(0, 1 - .0105 / lmc)[0]
        b = self.hueso(1, .0035 / (self.m[1][3] - self.m[1][2]))[0]
        cerca = lambda L: arbol(*[recorte(P, x, .022) for P in L if len(recorte(P, x, .022)[1])])
        return banda(cerca(self.h + self.otros[:1]), a, b, pal, bw * 1.05, bw * 1.35, 11, 9, .0014, hueco=.0001, lejos=.013, filos=.4,
                     techo=cerca(self.tend + self.otros[4:]))


def mano(lado):
    D = {f: Dedo(lado, f) for f in range(1, 6)}
    r = {k: [] for k in ('A1', 'A2', 'A3', 'A4', 'A5', 'T1', 'TO', 'T2', 'PL')}
    for f in range(2, 6):
        d, k = D[f], (.82 if f == 5 else 1)
        x, e = d.artic(0)
        r['A1'].append(d.polea(x + e * .001, e, .008 * k, 5))
        x, e, L = d.hueso(1, .34)
        r['A2'].append(d.polea(x, e, L * .40, 8))
        x, e = d.artic(1)
        r['A3'].append(d.polea(x - e * .0005, e, .003 * k, 4, grosor=.0005))
        x, e, L = d.hueso(2, .50)
        r['A4'].append(d.polea(x, e, L * .30, 5))
        x, e = d.artic(2)
        r['A5'].append(d.polea(x - e * .0005, e, .0026 * k, 4, grosor=.0004))
        r['PL'].append(d.placa())
    d = D[1]
    x, e = d.artic(0)
    r['T1'].append(d.polea(x + e * .001, e, .007, 5))
    x, e, L = d.hueso(1, .52)
    pal, lat, _, _ = d.marco(x, e)
    cub = np.sign(lat @ (D[3].h[0][0].mean(0) - x))        # +1 si el costado cubital es el final de la banda
    ancho2 = np.sign(np.cross(pal, lat) @ e)               # sentido distal del ancho en «banda»
    r['TO'].append(d.polea(x, e, .0055, 6, inclina=-cub * ancho2 * .0075))
    x, e = d.artic(1)
    r['T2'].append(d.polea(x - e * .0035, e, .005, 4))
    r['PL'].append(d.placa())
    return {k: unir(*v) for k, v in r.items()}


def rodilla(lado):
    s = -LADOS[lado]                                       # coordenadas de referencia: lado derecho (x negativa), en mm
    P = lambda n: J.pieza(n, lado)[:2]
    m = lambda x, y, z: np.array([x * s, y, z]) * .001
    base = arbol(*[P(n) for n in ('Femur', 'Tibia', 'Lateral meniscus', 'Articular capsule of knee joint', 'Fibular collateral ligament', 'Popliteus muscle')])
    lal = banda(base, m(-112.5, 460, -44), m(-108, 415.5, -23), m(-1, 0, .25), .0055, .010, 21, 8, .0010, lejos=.02, medio=.95, ondas=.0006,
                techo=arbol(P('Iliotibial tract'), P('Lateral head of gastrocnemius')))
    base = arbol(*[P(n) for n in ('Femur', 'Patella', 'Articular capsule of knee joint', 'Superficial part of tibial collateral ligament')])
    lfpm = banda(base, m(-32.6, 461, -31), m(-64.5, 452.5, 8), m(.85, 0, .53), .009, .016, 19, 10, .0007, lejos=.02, medio=.95, ondas=.0008, pasadas=60)
    return lal, lfpm


B, A = {}, {}
for lado, q in (('izquierdo', 0), ('derecho', 1)):
    r = mano(lado)
    for i, k in enumerate(('A1', 'A2', 'A3', 'A4', 'A5', 'T1', 'TO', 'T2')):
        B[f'x{67 + 2 * i + q}'] = r[k]
    A[f'x{83 + q}'] = r['PL']
    A[f'x{85 + q}'], A[f'x{87 + q}'] = rodilla(lado)
o = salida(r'X:\tmp\corpus-v173\piezas\sal_25')
guardar(o + '_bolsas.json', B)
guardar(o + '_articular.json', A)
