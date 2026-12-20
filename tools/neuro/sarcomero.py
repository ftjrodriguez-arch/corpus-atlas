#!/usr/bin/env python3
"""B12.4 · Contracción muscular (esquema ampliado, NO a escala) con Blender: construye micro/contraccion.glb y micro/contraccion.json. Sin primitivas.

Uso (desde la raíz del repositorio):
  "X:/software/Blender 5.2/blender.exe" -b -P tools/neuro/sarcomero.py -- micro

Método (el de tools/neuro/neurona.py y sinapsis.py, de donde se importan los ayudantes): ninguna pieza sale de un cubo, una esfera o un cilindro de Blender. Todo se calcula con numpy y se pasa
a Blender con from_pydata, con color por vértice (las plantillas llevan varios colores):
  · filamento grueso: haz de seis cadenas enrolladas en hélice (las colas de miosina) con una zona central sin cabezas; la cabeza de miosina (bisagra S2, palanca con dos cadenas ligeras,
    convertidor y dominio catalítico con hendidura) es una malla con TRES estados de la misma topología (rigor, suelta, armada) para animar el ciclo;
  · filamento fino: dos hileras de monómeros de actina en doble hélice (cuentas lobuladas, no un tubo liso), tropomiosina enrollada en el surco y troponina (tres lóbulos) cada media vuelta;
  · disco Z y línea M: redes de eslabones en zigzag y placas de anclaje; titina: resorte helicoidal;
  · niveles: músculo (epimisio abierto, fascículos como cuerdas de hebras, tendones con hebras onduladas), fascículo (perimisio, 19 fibras, endomisio, núcleos), fibra (sarcolema abierto,
    siete miofibrillas bandeadas por color de vértice, núcleos, mitocondrias, retículo y túbulos T) y su variante distrófica (sarcolema roto, miofibrillas irregulares, restos);
  · acoplamiento excitación-contracción: sarcolema con bocas de túbulos T, tríadas (túbulo T entre dos cisternas terminales con pies), retículo, bombas y calsecuestrina;
  · plantillas pequeñas: ion de calcio facetado, ATP / ADP / fosfato inorgánico, placa curvada para las bandas.
Semilla fija. Unidades de esquema: 96 unidades ≈ 1 µm en las longitudes del sarcómero (los grosores están exagerados): el tamaño relativo NO es el real y la escena lo dice.
Sistema: (x, y, z) del esquema; Blender (X, Y, Z) = (x, −z, y), el exportador glTF (y arriba) devuelve el esquema. Eje de los filamentos = x.
Prefijos: tpl_ plantillas · n1_…n4_ niveles de la vista 1 · d3_ distrofia · c3_ ciclo · e4_ acoplamiento.
"""
import json, math, os, sys, importlib.util
import numpy as np
import bpy

AQUI = os.path.dirname(os.path.abspath(__file__))
_sp = importlib.util.spec_from_file_location('neurona_ayudas', os.path.join(AQUI, 'neurona.py'))
NE = importlib.util.module_from_spec(_sp); _sp.loader.exec_module(NE)
nrm, smooth_path, frames, Malla, tubo, ruido, cuerpo = NE.nrm, NE.smooth_path, NE.frames, NE.Malla, NE.tubo, NE.ruido, NE.cuerpo
SAL = sys.argv[sys.argv.index('--') + 1] if '--' in sys.argv else 'micro'

# ───────────────────────── constantes del sarcómero (unidades de esquema) ─────────────────────────
HT = 77.0          # mitad del filamento grueso (1,6 µm = 154 u)
BARE = 12.0        # zona central sin cabezas
THIN = 112.0       # filamento fino (esquema: el máximo solapamiento cae en el intervalo de reposo que da el libro)
RT = 2.6           # radio del filamento grueso (exagerado)
DT = 17.0          # distancia entre filamentos gruesos (exagerada para que quepa la cabeza)
RTH = DT / math.sqrt(3)   # distancia del eje de un grueso al de un fino vecino
SW = 2.75          # medio golpe de la cabeza (un monómero de actina)
PM = 2.75          # paso entre monómeros de actina a lo largo de una hilera
PITCH = 77.0       # paso de la doble hélice de actina (esquema)

def lin(h):
    h = h.lstrip('#'); c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple(((x + .055) / 1.055) ** 2.4 if x > .04045 else x / 12.92 for x in c)

class MC(Malla):
    """Malla con color por vértice: m.cur es el color de lo que se añade a continuación."""
    def __init__(s): super().__init__(); s.C = []; s.cur = lin('#ffffff')
    def add(s, V, F):
        n = len(V); super().add(V, F); s.C.append(np.tile(np.array(s.cur, float), (n, 1)))
    def col(s): return np.vstack(s.C) if s.C else np.zeros((0, 3))
    def recolor(s, fn):
        V = s.arr(); s.C = [np.array([fn(p) for p in V], float)]

PZ = {}; LAB = []; SIT = {}
def pieza(nombre, vista, es, en, color, op=1.0, rol='', piv=(0., 0., 0.), lv=0, vc=False):
    m = MC(); PZ[nombre] = dict(m=m, meta=dict(v=vista, lv=lv, es=es, en=en, c=color, op=op, rol=rol, vc=int(vc), o=[float(x) for x in piv]), morph={})
    return m
def lab(v, lv, k, p, q): LAB.append(dict(v=v, s=lv, k=k, p=p, q=[round(float(x), 2) for x in q]))

def hel(x0, x1, n, rho, ph, pitch):
    xs = np.linspace(x0, x1, n); a = ph + 2 * math.pi * xs / pitch
    return np.stack([xs, rho * np.cos(a), rho * np.sin(a)], 1)

def sstep(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)

def lobulo(m, c, R, esc=(1, 1, 1), seed=0, nu=10, nv=7, rug=.14, abult=(), rot=None):
    cuerpo(m, c, R, esc, abult, nu=nu, nv=nv, rug=rug, semilla=seed, rot=rot)

# ───────────────────────── filamento grueso ─────────────────────────
def grueso(m, lo=-HT, hi=HT):
    m.cur = lin('#7c5cd6')
    n = int((hi - lo) / 2.4) + 1; xs = np.linspace(lo, hi, n)
    for s in range(6):
        ph = s * math.pi / 3; P = []; R = []
        for x in xs:
            e = sstep(HT * .86, HT, abs(x))                       # los extremos se afinan
            rho = 1.45 * (1 - .45 * e) * (0.78 if abs(x) < BARE else 1.0)
            a = ph + 2 * math.pi * x / 58.0
            P.append((x, rho * math.cos(a), rho * math.sin(a))); R.append(1.12 * (1 - .5 * e))
        tubo(m, np.array(P), np.array(R), 7, cap0=True, cap1=True, rug=.13, ph=s * 1.3)
    m.cur = lin('#6347b8')
    tubo(m, np.stack([xs, 0 * xs, 0 * xs], 1), 1.0 * (1 - .4 * sstep(HT * .86, HT, np.abs(xs))), 7, cap0=True, cap1=True, rug=.08)

# ───────────────────────── cabeza de miosina (tres estados con la misma topología) ─────────────────────────
def cabeza(s, lift):
    """Cabeza con origen en el eje del filamento grueso y la dirección radial +y; +x apunta hacia el disco Z.
    s = +1 armada (la punta mira hacia Z), s = −1 rigor / tras el golpe (mira hacia la línea M); lift < 0 separa la punta de la actina (hacia el filamento grueso)."""
    m = MC(); H = np.array([0., 2.4, 0.]); Ky = 5.4 + lift; K = np.array([SW * s, Ky, 0.]); C = np.array([0.55 * K[0], Ky - 1.2, 0.])
    m.cur = lin('#9f7aea')
    tubo(m, smooth_path([(0, 1.9, 0), (0.1 * s, 2.15, 0), tuple(H)], 4), .62, 6, rug=.06)                  # bisagra S2
    P = np.array([H + (C - H) * t + np.array([0, 0, .3 * math.sin(math.pi * t)]) for t in np.linspace(0, 1, 6)])
    tubo(m, P, np.linspace(.85, .7, 6), 6, rug=.10, ph=1.0)                                              # palanca
    m.cur = lin('#c4b5fd')
    for k, u in enumerate((.38, .72)):
        lobulo(m, H + (C - H) * u + np.array([0, 0, .55 * (1 if k else -1)]), .62, (1, 1.15, 1), 710 + k, nu=8, nv=6, rug=.12)   # cadenas ligeras
    m.cur = lin('#6d28d9'); lobulo(m, C, 1.05, (1, 1, 1), 712, nu=9, nv=6, rug=.12)                      # convertidor
    m.cur = lin('#8b5cf6'); lobulo(m, K, 1.5, (1.25, 1.0, .9), 713, nu=14, nv=9, rug=.14, abult=[((-s, .55, 0), -.22, .25)])   # dominio catalítico con hendidura
    m.cur = lin('#a78bfa'); lobulo(m, K + np.array([-.6 * s, 1.05, .35]), 1.0, (1.1, 1, 1), 714, nu=10, nv=7, rug=.18)        # lóbulo que mira a la actina
    m.cur = lin('#7c3aed'); lobulo(m, K + np.array([.5 * s, -1.0, -.4]), 1.05, (1, 1, 1), 715, nu=10, nv=7, rug=.18)         # lóbulo inferior
    m.cur = lin('#c4b5fd'); lobulo(m, K + np.array([1.55 * s, .15, .1]), .72, (1, 1, 1), 716, nu=8, nv=6, rug=.18)           # punta
    return m

# ───────────────────────── filamento fino ─────────────────────────
def actina(m):
    m.cur = lin('#e0525a')
    for sidx in range(2):
        for k in range(int(THIN / PM) - 1):
            x = 2.0 + k * PM + sidx * PM / 2; a = math.pi * sidx + 2 * math.pi * x / PITCH
            lobulo(m, (x, 1.25 * math.cos(a), 1.25 * math.sin(a)), 1.38, (1.12, 1, 1), 800 + k * 2 + sidx, nu=9, nv=6, rug=.15)

def regulador(m, off=0.0):
    """Tropomiosina (cuerda en el surco) y troponina (tres lóbulos cada media vuelta). Con 'off' queda girada alrededor del eje (estado abierto)."""
    m.cur = lin('#d9b36a')
    P = hel(1.0, THIN - 1.0, 70, 2.05, math.pi / 2 + off, PITCH)
    tubo(m, P, .5 * (1 - .35 * sstep(THIN - 8, THIN, P[:, 0])), 6, cap0=True, cap1=True, rug=.12)
    for j in range(6):
        x = 8 + j * 19.0; a = math.pi / 2 + off + 2 * math.pi * x / PITCH; rr = 2.05
        c0 = np.array([x, rr * math.cos(a), rr * math.sin(a)]); rad = nrm(np.array([0, math.cos(a), math.sin(a)]))
        m.cur = lin('#34d399'); lobulo(m, c0 + rad * 1.2, 1.0, (1, 1, 1), 830 + j, nu=9, nv=6, rug=.14)               # troponina C (se une al calcio)
        m.cur = lin('#22c55e'); lobulo(m, c0 + rad * .9 + np.array([2.2, 0, 0]), .8, (1.2, 1, 1), 840 + j, nu=8, nv=6, rug=.14)   # troponina I
        m.cur = lin('#86efac'); tubo(m, np.array([c0 + np.array([-.5, 0, 0]), c0 + np.array([2.5, 0, 0]) + rad * .3, c0 + np.array([6.0, 0, 0])]), .5, 5, rug=.1)   # troponina T

# ───────────────────────── disco Z, línea M, titina ─────────────────────────
def lat_full():
    th = [(0., 0.)] + [(DT * math.cos(math.radians(60 * k)), DT * math.sin(math.radians(60 * k))) for k in range(6)]
    fi = [(RTH * math.cos(math.radians(30 + 60 * k)), RTH * math.sin(math.radians(30 + 60 * k))) for k in range(6)] + [(2 * RTH * math.cos(math.radians(30 + 60 * k)), 2 * RTH * math.sin(math.radians(30 + 60 * k))) for k in range(6)]
    return th, fi
def lat_plano():
    return [(RTH, 0.), (-RTH, 0.)], [(0., 0.), (2 * RTH, 0.), (-2 * RTH, 0.)]

def disco_z(m, fi):
    m.cur = lin('#94a3b8')
    for k, (y, z) in enumerate(fi): lobulo(m, (0, y, z), 3.3, (.45, 1, 1), 900 + k, nu=12, nv=8, rug=.08)       # placa de anclaje de cada filamento fino
    for i, (y, z) in enumerate(fi):
        d = sorted(range(len(fi)), key=lambda j: (fi[j][0] - y) ** 2 + (fi[j][1] - z) ** 2)[1:4]
        for j in d:
            if j < i: continue
            y2, z2 = fi[j]
            if math.hypot(y2 - y, z2 - z) > RTH * 1.2: continue
            mid = ((y + y2) / 2, (z + z2) / 2); off = ((z2 - z) * .09, -(y2 - y) * .09)
            tubo(m, np.array([(-.8, y, z), (.9, mid[0] + off[0], mid[1] + off[1]), (-.9, y2, z2)]), .55, 5, rug=.12, ph=i + j)   # eslabones en zigzag

def linea_m(m, th):
    m.cur = lin('#c4b5fd')
    for k, (y, z) in enumerate(th): lobulo(m, (0, y, z), 3.0, (.4, 1, 1), 950 + k, nu=12, nv=8, rug=.08)
    for i, (y, z) in enumerate(th):
        for j, (y2, z2) in enumerate(th):
            if j <= i or math.hypot(y2 - y, z2 - z) > DT * 1.05: continue
            tubo(m, np.array([(0, y, z), (0.4, (y + y2) / 2, (z + z2) / 2 + .3), (0, y2, z2)]), .6, 5, rug=.12, ph=i * 3 + j)

def titina(m, largo=43.0):
    m.cur = lin('#fbbf24')
    n = 80; xs = np.linspace(0, largo, n); a = 2 * math.pi * 7 * xs / largo
    tubo(m, np.stack([xs, 1.05 * np.cos(a), 1.05 * np.sin(a)], 1), .3, 5, rug=.08, cap0=True, cap1=True)

# ───────────────────────── moléculas pequeñas ─────────────────────────
def ion(m):
    m.cur = lin('#fde68a'); lobulo(m, (0, 0, 0), .95, (1, 1.05, .95), 981, nu=7, nv=5, rug=.28)
def atp(m, nfos):
    m.cur = lin('#fb923c'); lobulo(m, (0, 0, 0), 1.1, (1, .35, 1), 982, nu=6, nv=4, rug=.06)                       # adenina (placa hexagonal)
    lobulo(m, (1.25, .1, .3), .7, (1, 1, 1), 983, nu=7, nv=5, rug=.15)                                          # ribosa
    m.cur = lin('#facc15')
    for k in range(nfos): lobulo(m, (2.7 + 1.35 * k, .2 + .15 * k, .3 - .2 * k), .75, (1.1, 1, 1), 984 + k, nu=7, nv=5, rug=.18)
def pi_(m):
    m.cur = lin('#f97316'); lobulo(m, (0, 0, 0), .9, (1, 1, 1), 990, nu=7, nv=5, rug=.2)
    for k in range(3): lobulo(m, (math.cos(k * 2.1) * .9, .3, math.sin(k * 2.1) * .9), .38, (1, 1, 1), 991 + k, nu=6, nv=4, rug=.1)

def placa(m):
    """Placa curvada de borde ondulado (para las bandas): x −50…50, y −30…30, fina."""
    m.cur = lin('#ffffff'); nx, ny = 26, 12; V = []; F = []
    for i in range(nx):
        for j in range(ny):
            u = i / (nx - 1); v = j / (ny - 1)
            e = 1 + .05 * math.sin(7 * v + 1.3) + .04 * math.sin(11 * u)
            V.append(((u - .5) * 100 * e, (v - .5) * 60 * (1 + .03 * math.sin(5 * u)), 1.2 * math.sin(3 * u + 2 * v)))
    for i in range(nx - 1):
        for j in range(ny - 1):
            a, b, c, d = i * ny + j, i * ny + j + 1, (i + 1) * ny + j + 1, (i + 1) * ny + j
            F += [(a, b, c), (a, c, d)]
    m.add(V, F)

def plantillas():
    m = pieza('tpl_grueso', 0, 'Filamento grueso (miosina)', 'Thick filament (myosin)', '#7c5cd6', 1.0, 'grueso', vc=True); grueso(m)
    h = cabeza(1, 0.0); m2 = pieza('tpl_cabeza', 0, 'Cabeza de miosina', 'Myosin head', '#8b5cf6', 1.0, 'cabeza', vc=True); m2.add(h.arr(), h.F); m2.C = h.C
    m3 = pieza('tpl_actina', 0, 'Actina F (filamento fino)', 'F-actin (thin filament)', '#e0525a', 1.0, 'actina', vc=True); actina(m3)
    m4 = pieza('tpl_regulador', 0, 'Tropomiosina y troponina', 'Tropomyosin and troponin', '#d9b36a', 1.0, 'reg', vc=True); regulador(m4)
    th, fi = lat_full()
    m5 = pieza('tpl_z', 0, 'Disco Z', 'Z disc', '#94a3b8', 1.0, 'z', vc=True); disco_z(m5, fi)
    m6 = pieza('tpl_z_plano', 0, 'Disco Z', 'Z disc', '#94a3b8', 1.0, 'z', vc=True); disco_z(m6, lat_plano()[1])
    m7 = pieza('tpl_m', 0, 'Línea M', 'M line', '#c4b5fd', 1.0, 'm', vc=True); linea_m(m7, th)
    m8 = pieza('tpl_m_plano', 0, 'Línea M', 'M line', '#c4b5fd', 1.0, 'm', vc=True); linea_m(m8, lat_plano()[0])
    m9 = pieza('tpl_titina', 0, 'Titina', 'Titin', '#fbbf24', 1.0, 'titina', vc=True); titina(m9)
    m10 = pieza('tpl_ion', 0, 'Ion calcio', 'Calcium ion', '#fde68a', 1.0, 'ion', vc=True); ion(m10)
    m11 = pieza('tpl_atp', 0, 'ATP', 'ATP', '#facc15', 1.0, 'atp', vc=True); atp(m11, 3)
    m12 = pieza('tpl_adp', 0, 'ADP', 'ADP', '#facc15', 1.0, 'adp', vc=True); atp(m12, 2)
    m13 = pieza('tpl_pi', 0, 'Fosfato inorgánico (Pi)', 'Inorganic phosphate (Pi)', '#f97316', 1.0, 'pi', vc=True); pi_(m13)
    m14 = pieza('tpl_placa', 0, 'Banda', 'Band', '#ffffff', 1.0, 'placa', vc=True); placa(m14)
    # cabezas de la vista 3: base = rigor, objetivos suelta y armada
    for k in range(3):
        hr = cabeza(-1, 0.0); hs = cabeza(-1, -1.5); ha = cabeza(1, -0.3)
        mm = pieza('c3_cab_%d' % (k + 1), 3, 'Cabeza de miosina', 'Myosin head', '#8b5cf6', 1.0, 'cab', vc=True); mm.add(hr.arr(), hr.F); mm.C = hr.C
        assert len(hr.arr()) == len(hs.arr()) == len(ha.arr())
        PZ['c3_cab_%d' % (k + 1)]['morph'] = {'suelta': hs.arr(), 'armada': ha.arr()}

# ───────────────────────── superficies y haces ─────────────────────────
def cascara(m, x0, x1, Rf, nx=44, nu=40, seed=1, rug=.05, ventana=0.0, forma=1.0):
    """Superficie de revolución alrededor de x con radio Rf(x) y ruido; una ventana angular alrededor de +z (φ = 0) la deja abierta."""
    xs = np.linspace(x0, x1, nx); phs = np.linspace(-math.pi, math.pi, nu, endpoint=False); V = []; F = []; ok = []
    for i, x in enumerate(xs):
        for j, ph in enumerate(phs):
            d = np.array([0, math.sin(ph), math.cos(ph)])
            r = Rf(x) * (1 + ruido(np.array([x / 60.0, d[1], d[2]]), 4, rug, seed))
            V.append((x, r * math.sin(ph), r * math.cos(ph)))
    for i in range(nx - 1):
        for j in range(nu):
            j2 = (j + 1) % nu; ph = (phs[j] + phs[j2]) / 2 if j2 else phs[j] + (math.pi * 2 / nu) / 2
            if ventana and abs(((ph + math.pi) % (2 * math.pi)) - math.pi) < ventana: continue
            a, b, c, d = i * nu + j, i * nu + j2, (i + 1) * nu + j2, (i + 1) * nu + j
            F += [(a, b, c), (a, c, d)]
    m.add(V, F)

def cuerda(m, P, r_rope, nstr=7, rstr=2.5, giro=.09, ring=7, rug=.1, seed=0):
    """Haz de hebras enrolladas a lo largo de la trayectoria P (una cuerda, no un tubo liso)."""
    T, N, B = frames(P); n = len(P); xs = np.arange(n) * 1.0
    for s in range(nstr):
        if s == 0 and nstr > 1: off = 0.0; a0 = 0
        else: off = r_rope * .62; a0 = 2 * math.pi * (s - 1) / max(1, nstr - 1)
        Q = np.array([P[i] + off * (math.cos(a0 + giro * xs[i] * 3) * N[i] + math.sin(a0 + giro * xs[i] * 3) * B[i]) for i in range(n)])
        tubo(m, Q, rstr * (1 + .08 * np.sin(.5 * xs + s)), ring, rug=rug, ph=s + seed)

def disco(m, c, R, n=16, seed=0, rug=.12, normal=1):
    """Corte plano de una fibra (abanico irregular) mirando hacia +x."""
    rr = np.random.default_rng(seed); ph = rr.uniform(0, 6.28, 3); V = [c]; F = []
    for j in range(n):
        a = 2 * math.pi * j / n; r = R * (1 + rug * (math.sin(2 * a + ph[0]) * .6 + math.sin(3 * a + ph[1]) * .4))
        V.append((c[0], c[1] + r * math.cos(a), c[2] + r * math.sin(a)))
    for j in range(n):
        F += [(0, 1 + j, 1 + (j + 1) % n)] if normal > 0 else [(0, 1 + (j + 1) % n, 1 + j)]
    m.add(V, F)

def hexpos(radio, anillos=2):
    pts = [(0., 0.)]
    for r in range(1, anillos + 1):
        for k in range(6 * r):
            a = 2 * math.pi * k / (6 * r); pts.append((radio * r * math.cos(a), radio * r * math.sin(a)))
    return pts

# ───────────────────────── vista 1 · nivel 1: el músculo ─────────────────────────
def nivel1():
    def Rb(x): return 4 + 44 * max(0, 1 - (x / 150.0) ** 2) ** .55
    m = pieza('n1_epimisio', 1, 'Epimisio (vaina del vientre muscular)', 'Epimysium (sheath of the muscle belly)', '#b45309', .30, 'epi', lv=1)
    cascara(m, -150, 150, Rb, 40, 44, 11, .045, ventana=1.0)
    pf = pieza('n1_fasciculos', 1, 'Fascículos', 'Fascicles', '#dc2626', 1.0, 'fasc', lv=1, vc=False)
    pos = [(0., 0.)] + [(19 * math.cos(2 * math.pi * k / 6 + .3), 19 * math.sin(2 * math.pi * k / 6 + .3)) for k in range(6)]
    xs = np.linspace(-152, 152, 46)
    for q, (y0, z0) in enumerate(pos):
        P = np.array([(x, y0 * Rb(x) / 46 * .86 + 1.5 * math.sin(.03 * x + q), z0 * Rb(x) / 46 * .86 + 1.2 * math.cos(.025 * x + q)) for x in xs])
        cuerda(pf, P, 6.6, 7, 2.35, .06, 7, .1, q)
    pp = pieza('n1_perimisio', 1, 'Perimisio (envoltura del fascículo)', 'Perimysium (fascicle sheath)', '#fde68a', .30, 'peri', lv=1)
    y0, z0 = pos[1]; P = np.array([(x, y0 * Rb(x) / 46 * .86 + 1.5 * math.sin(.03 * x + 1), z0 * Rb(x) / 46 * .86 + 1.2 * math.cos(.025 * x + 1)) for x in xs])
    tubo(pp, P, 9.6 * (1 + .1 * np.sin(.14 * np.arange(len(P)))), 14, cap0=False, cap1=False, rug=.10, twist=.05)
    for nom, sg in (('n1_tendon_i', -1), ('n1_tendon_d', 1)):
        mt = pieza(nom, 1, 'Tendón', 'Tendon', '#e7e5e4', 1.0, 'tend', lv=1); xs2 = np.linspace(150, 208, 26) * sg
        for s in range(11):
            a0 = 2 * math.pi * s / 11; wob = .18 * s
            P = np.array([(x, (1 - .55 * sstep(150, 208, abs(x))) * 9.5 * math.cos(a0 + .02 * abs(x)) + 1.4 * math.sin(.35 * abs(x) + wob), (1 - .55 * sstep(150, 208, abs(x))) * 9.5 * math.sin(a0 + .02 * abs(x)) + 1.4 * math.cos(.31 * abs(x) + wob)) for x in xs2])
            tubo(mt, P, 2.5 * (1 - .3 * sstep(180, 208, np.abs(xs2))), 7, rug=.12, ph=s, cap0=(s >= 0), cap1=True)
    lab(1, [1], 'epi', 'n1_epimisio', (20, 30, -26)); lab(1, [1], 'fasc', 'n1_fasciculos', (-50, 17, 10)); lab(1, [1], 'peri', 'n1_perimisio', (50, 18, 12))
    lab(1, [1], 'tend', 'n1_tendon_d', (180, 4, 6)); lab(1, [1], 'vien', 'n1_epimisio', (-90, 24, -20))

# ───────────────────────── nivel 2: el fascículo ─────────────────────────
def nivel2():
    pos = hexpos(13.6, 2); nf = len(pos)
    sh = pieza('n2_perimisio', 1, 'Perimisio (envoltura del fascículo)', 'Perimysium (fascicle sheath)', '#fde68a', .26, 'peri', lv=2)
    cascara(sh, -100, 100, lambda x: 38.0 * (1 - .05 * (x / 100) ** 2), 24, 40, 21, .035, ventana=.9)
    mf = pieza('n2_fibras', 1, 'Fibras musculares', 'Muscle fibres', '#e11d48', 1.0, 'fibra', lv=2, vc=True)
    en = pieza('n2_endomisio', 1, 'Endomisio (red de fibras reticulares)', 'Endomysium (reticular fibre network)', '#fcd34d', .20, 'endo', lv=2)
    nu = pieza('n2_nucleos', 1, 'Núcleos (bajo la membrana)', 'Nuclei (beneath the membrane)', '#4c1d95', 1.0, 'nuc', lv=2)
    cs = pieza('n2_cortes', 1, 'Corte de las fibras (miofibrillas)', 'Cut ends of the fibres (myofibrils)', '#fb7185', 1.0, 'corte', lv=2, vc=True)
    rr = np.random.default_rng(2102); xs = np.linspace(-98, 98, 112)
    for k, (y0, z0) in enumerate(pos):
        R0 = 5.9 * rr.uniform(.9, 1.1); ph = rr.uniform(0, 6.28)
        P = np.array([(x, y0 + .9 * math.sin(.045 * x + ph), z0 + .9 * math.cos(.04 * x + ph)) for x in xs])
        Rv = R0 * (1 + .05 * np.sin(.05 * np.arange(len(xs)) + ph)) * (1 - .35 * sstep(74, 98, -xs)) * (1 + .028 * np.cos(2 * math.pi * xs / 7.0))   # estrías finas (sarcómeros)
        tf = Malla(); tubo(tf, P, Rv, 13, cap0=True, cap1=False, rug=.09, ph=ph); Vf = tf.arr(); mf.add(Vf, tf.F)
        mf.C[-1] = np.array([lin('#7f1230') if abs(((p_[0] + 3.5) % 7.0) - 3.5) < .45 else (lin('#f43f5e') if abs(((p_[0] + 3.5) % 7.0) - 3.5) < 1.6 else lin('#d61f48')) for p_ in Vf])
        tubo(en, P[:-1], Rv[:-1] + .75, 13, cap0=True, cap1=False, rug=.12, ph=ph + 1)
        cs.cur = lin('#e11d48'); disco(cs, (xs[-1], P[-1][1], P[-1][2]), R0 * .98, 16, k, .1)
        cs.cur = lin('#fda4af')
        for q in range(5):
            a = 2 * math.pi * q / 5 + ph; lobulo(cs, (xs[-1] + .3, P[-1][1] + 2.5 * math.cos(a), P[-1][2] + 2.5 * math.sin(a)), 1.25, (.5, 1, 1), 2200 + k * 5 + q, nu=8, nv=6, rug=.12)
        if k in (2, 5, 8, 11, 14, 17):
            xn = rr.uniform(-60, 60); i = int(np.argmin(np.abs(xs - xn)))
            dirv = nrm(np.array([0, P[i][1] - 0, P[i][2] - 0]) + 1e-6)
            lobulo(nu, P[i] + dirv * R0 * .55, 2.1, (3.6, 1, 1), 2250 + k, nu=14, nv=9, rug=.1)
    lab(1, [2], 'peri', 'n2_perimisio', (-70, -20, 33)); lab(1, [2], 'fibra', 'n2_fibras', (-30, 0, 30)); lab(1, [2], 'endo', 'n2_endomisio', (40, 9, 24)); lab(1, [2], 'nuc', 'n2_nucleos', (0, 0, 0)); lab(1, [2], 'corte', 'n2_cortes', (98, 0, 14))

# ───────────────────────── nivel 3: la fibra ─────────────────────────
PD = 60.0     # paso de los sarcómeros dibujados en la fibra (esquema)
def bandas_color(x):
    d = abs(((x + PD / 2) % PD) - PD / 2) / PD            # distancia al disco Z, 0…0,5
    if d < .022: return lin('#2a1a30')
    if d < .19: return lin('#f1b3bd')
    if d > .46: return lin('#c2415a')
    return lin('#8f1d3b')

def miofibrillas(m, L, R0, pos, seed, irregular=False):
    n = int(2 * L / 2.2); xs = np.linspace(-L, L, n)
    for k, (y0, z0) in enumerate(pos):
        rr = np.random.default_rng(seed + k)
        P = np.array([(x, y0, z0) for x in xs]); R = R0 * (1 - .085 * np.cos(2 * math.pi * xs / PD))
        if irregular:
            R = R * (1 + .22 * np.sin(.07 * xs + k) * np.cos(.031 * xs)) * (1 - .55 * ((np.sin(.045 * xs + 2 * k) > .85)))
            P[:, 1] += 2.5 * np.sin(.05 * xs + k); P[:, 2] += 2.0 * np.cos(.044 * xs + k)
        t = Malla(); tubo(t, P, R, 12, cap0=False, cap1=False, rug=.05 if not irregular else .16, ph=k)
        V = t.arr(); m.add(V, t.F)
        m.C[-1] = np.array([bandas_color(p[0]) if not irregular else lin('#b45f78') if (int(p[0] // 7) + k) % 3 else bandas_color(p[0]) for p in V])
        if not irregular: m.cur = lin('#d9708a'); disco(m, (L, y0, z0), R0 * .97, 14, k, .06)

def nivel3():
    L = 130.0; Rf = lambda x: 40.0 * (1 + .015 * math.sin(.05 * x))
    sa = pieza('n3_sarcolema', 1, 'Sarcolema (membrana de la fibra)', 'Sarcolemma (fibre membrane)', '#c2410c', .28, 'sarc', lv=3)
    cascara(sa, -L, L, Rf, 64, 48, 31, .03, ventana=.92)
    pos = [(0., 0.)] + [(21 * math.cos(2 * math.pi * k / 6 + .5), 21 * math.sin(2 * math.pi * k / 6 + .5)) for k in range(6)]
    mf = pieza('n3_miofibrillas', 1, 'Miofibrillas', 'Myofibrils', '#be185d', 1.0, 'mf', lv=3, vc=True); miofibrillas(mf, L, 8.7, pos, 3100)
    nu = pieza('n3_nucleos', 1, 'Núcleos (bajo el sarcolema)', 'Nuclei (beneath the sarcolemma)', '#4c1d95', 1.0, 'nuc', lv=3)
    for k, (x, phi) in enumerate([(-85, -1.45), (-5, 1.5), (70, -1.5)]):
        c = np.array([x, 36.0 * math.sin(phi), 36.0 * math.cos(phi)]); lobulo(nu, c, 4.6, (3.2, .75, 1), 3300 + k, nu=18, nv=11, rug=.09, rot=None)
    mi = pieza('n3_mitocondrias', 1, 'Mitocondrias', 'Mitochondria', '#a78bfa', 1.0, 'mito', lv=3)
    rr = np.random.default_rng(3401)
    for k in range(8):
        x = (k - 3.5) * 31 + rr.uniform(-4, 4) + PD / 2; a = rr.uniform(0, 6.28); r = rr.uniform(26, 33)
        c = np.array([x, r * math.sin(a), r * math.cos(a)])
        ts = np.linspace(-1, 1, 12); P = np.array([c + np.array([8.0 * t, 0, 0]) + np.array([0, 2 * (1 - t * t), 0]) for t in ts]); R = 3.4 * (np.sqrt(np.clip(1 - ts ** 2, 0, 1)) * .85 + .25)
        tubo(mi, P, R, 10, rug=.07, ph=k)
    rs = pieza('n3_reticulo', 1, 'Retículo sarcoplásmico', 'Sarcoplasmic reticulum', '#a78bfa', .55, 'rs', lv=3)
    for q in (0, 1, 6):                                        # tres miofibrillas del frente envueltas por una red
        y0, z0 = pos[q]
        for kx in range(-2, 3):
            x = kx * PD
            for sgn in (-1, 1):
                xc = x + sgn * PD * .22
                th = np.linspace(0, 2 * math.pi, 22); P = np.stack([xc + 1.2 * np.sin(3 * th + kx), y0 + 10.6 * np.cos(th), z0 + 10.6 * np.sin(th)], 1)
                tubo(rs, P, 1.15 + .25 * np.sin(2 * th + kx), 6, cap0=False, cap1=False, rug=.12)
        for a in np.linspace(0, 2 * math.pi, 7)[:-1] + q:
            xs = np.linspace(-L, L, 70); P = np.stack([xs, y0 + 10.6 * np.cos(a + .28 * np.sin(.09 * xs)), z0 + 10.6 * np.sin(a + .28 * np.sin(.09 * xs))], 1)
            tubo(rs, P, .55 + .2 * np.sin(.4 * xs), 5, cap0=False, cap1=False, rug=.12)
    tt = pieza('n3_tubulos_t', 1, 'Túbulos T (invaginaciones del sarcolema)', 'T tubules (sarcolemma invaginations)', '#38bdf8', .9, 'tt', lv=3)
    for kx in range(-2, 3):
        for sgn in (-1, 1):
            xt = kx * PD + sgn * PD * .22
            if abs(xt) > L - 4: continue
            for q, phi in enumerate((-.55, -.2, .2, .55)):
                P = np.array([(xt, 41 * math.sin(phi), 41 * math.cos(phi)), (xt + .6, 31 * math.sin(phi), 31 * math.cos(phi)), (xt - .4, 23 * math.sin(phi * 1.4), 23 * math.cos(phi * 1.4))])
                tubo(tt, smooth_path(P, 6), np.linspace(1.5, .8, 6), 6, rug=.12, ph=q + kx)
    # variante distrófica (se muestra con la intervención «distrofia»)
    sd = pieza('d3_sarcolema', 1, 'Sarcolema roto (distrofia)', 'Torn sarcolemma (dystrophy)', '#92400e', .30, 'sarcd', lv=3)
    cascara(sd, -L, L, lambda x: 40.0 * (1 + .07 * math.sin(.04 * x) + .05 * math.cos(.11 * x)), 64, 48, 32, .12, ventana=.92)
    # se perforan caras al azar (roturas): se rehace la lista de caras
    Fs = np.array(sd.F); rr2 = np.random.default_rng(3601); V = sd.arr(); keep = []
    for f in Fs:
        c = V[f].mean(0); r = ruido(np.array([c[0] / 30.0, c[1] / 30, c[2] / 30]), 5, 1.0, 77)
        if r > .22 or (abs(c[0] - 40) < 14 and c[2] > -5) : continue
        keep.append(f.tolist())
    sd.F = keep
    md = pieza('d3_miofibrillas', 1, 'Miofibrillas desorganizadas (distrofia)', 'Disorganised myofibrils (dystrophy)', '#9d4b6a', 1.0, 'mfd', lv=3, vc=True); miofibrillas(md, L, 8.7, pos, 3100, irregular=True)
    rd = pieza('d3_restos', 1, 'Restos de fibra dañada', 'Debris of damaged fibre', '#7c2d12', 1.0, 'restos', lv=3)
    for k in range(7):
        a = rr2.uniform(0, 6.28); x = rr2.uniform(-110, 110); r = rr2.uniform(30, 42)
        lobulo(rd, (x, r * math.sin(a) * .2 + 42, r * math.cos(a) * .15 + 12), rr2.uniform(2.2, 4.2), (1.5, 1, 1.1), 3700 + k, nu=10, nv=7, rug=.3)
    lab(1, [3], 'sarc', 'n3_sarcolema', (-50, 24, 36)); lab(1, [3], 'mf', 'n3_miofibrillas', (20, 0, 29)); lab(1, [3], 'nuc', 'n3_nucleos', (-10, 36, 2)); lab(1, [3], 'mito', 'n3_mitocondrias', (-45, 28, 20))
    lab(1, [3], 'rs', 'n3_reticulo', (50, 11, 20)); lab(1, [3], 'tt', 'n3_tubulos_t', (-70, 36, 30)); lab(1, [3], 'sarcd', 'd3_sarcolema', (-50, 24, 36)); lab(1, [3], 'mfd', 'd3_miofibrillas', (20, 0, 29)); lab(1, [3], 'restos', 'd3_restos', (-30, 42, 14))

# ───────────────────────── nivel 4: el recipiente de la miofibrilla ─────────────────────────
def nivel4():
    Ls = 259.2
    m = pieza('n4_envoltura', 1, 'Miofibrilla (envoltura con retículo)', 'Myofibril (sleeve with reticulum)', '#a78bfa', .20, 'mfenv', lv=4)
    X0, X1 = -Ls * .5 - 20, Ls * 1.5 + 20
    def Rzz(x):
        k = round((x - Ls / 2) / Ls); d = abs(x - (Ls / 2 + k * Ls)); return 24.0 - 3.2 * math.exp(-(d / 14.0) ** 2)
    cascara(m, X0, X1, Rzz, 80, 30, 41, .03, ventana=0.0)
    # la sarcómera se dibuja en la página con las plantillas; aquí solo las llaves que acotan un sarcómero (Z–Z) y la banda
    lv = pieza('n4_llave', 1, 'Llave del sarcómero (de Z a Z)', 'Sarcomere brace (Z to Z)', '#fde047', 1.0, 'llave', lv=4)
    xs = np.linspace(-Ls / 2, Ls / 2, 60); u = (xs + Ls / 2) / Ls
    for sg in (1,):
        P = np.stack([xs, 38 + 0 * xs - 6 * np.exp(-((u - .5) / .03) ** 2), 0 * xs], 1)
        tubo(lv, P, .9 * (1 + .25 * np.exp(-((u - .5) / .06) ** 2)), 7, rug=.05)
        for ex in (-Ls / 2, Ls / 2):
            tubo(lv, np.array([(ex, 38, 0), (ex, 33.5, 0), (ex, 29, 0)]), .9, 6, rug=.05)
    lab(1, [4], 'mfib', 'n4_envoltura', (Ls * .5 + 5, 22, 8)); lab(1, [4], 'sarcm', 'n4_llave', (0, 31, 0))

# ───────────────────────── vista 3: soporte del ciclo (una cola de miosina en el filamento) ─────────────────────────
def vista_ciclo():
    pass

# ───────────────────────── vista 4: acoplamiento excitación-contracción ─────────────────────────
def vista_ec():
    XT = 84.0                                # A–I: justo fuera de la punta del filamento grueso
    sa = pieza('e4_sarcolema', 4, 'Sarcolema (membrana de la fibra)', 'Sarcolemma (fibre membrane)', '#c2410c', .45, 'sarc')
    nx, nz = 60, 22; V = []; F = []; X = np.linspace(-170, 170, nx); Z = np.linspace(-40, 54, nz)
    def boca(x, z):
        return sum(math.exp(-(((x - s * XT) / 8.0) ** 2 + ((z - 28.0) / 8.0) ** 2)) for s in (-1, 1))
    for i, x in enumerate(X):
        for j, z in enumerate(Z):
            y = 66 - 5.0 * boca(x, z) * 0 + 1.2 * math.sin(.07 * x + .3 * z) - 9.0 * boca(x, z) ** 1.0
            V.append((x, y, z))
    for i in range(nx - 1):
        for j in range(nz - 1):
            xm, zm = (X[i] + X[i + 1]) / 2, (Z[j] + Z[j + 1]) / 2
            if any(((xm - s * XT) / 4.6) ** 2 + ((zm - 28.0) / 4.6) ** 2 < 1 for s in (-1, 1)): continue
            a, b, c, d = i * nz + j, i * nz + j + 1, (i + 1) * nz + j + 1, (i + 1) * nz + j
            F += [(a, b, c), (a, c, d)]
    sa.add(V, F)
    for nom, s, txt in (('e4_tubulo_i', -1, 'Túbulo T'), ('e4_tubulo_d', 1, 'Túbulo T')):
        t = pieza(nom, 4, 'Túbulo T (invaginación del sarcolema)', 'T tubule (sarcolemma invagination)', '#38bdf8', .78, 'tt')
        ys = np.linspace(62, -34, 30); P = np.stack([s * XT + 0 * ys + .9 * np.sin(.2 * ys), ys, 28 + 1.2 * np.cos(.17 * ys)], 1)
        tubo(t, P, 3.0 * (1 + .06 * np.sin(.4 * ys)) * (1 + .7 * np.exp(-((ys - 62) / 7) ** 2)), 12, cap0=False, cap1=True, rug=.07)
    ci = pieza('e4_cisternas', 4, 'Cisternas terminales del retículo', 'Terminal cisternae of the reticulum', '#a78bfa', .62, 'cist')
    ry = pieza('e4_ryr', 4, 'Receptor de rianodina (pies del retículo)', 'Ryanodine receptor (reticulum feet)', '#fb923c', 1.0, 'ryr')
    dh = pieza('e4_dhpr', 4, 'Receptor de dihidropiridinas (sensor del túbulo T)', 'Dihydropyridine receptor (T-tubule sensor)', '#f43f5e', 1.0, 'dhpr')
    cq = pieza('e4_calseq', 4, 'Calsecuestrina (almacena calcio)', 'Calsequestrin (stores calcium)', '#e9d5ff', 1.0, 'calseq')
    SIT['cist'] = []; SIT['ryr'] = []
    for si, s in enumerate((-1, 1)):
        for ci_, sg in enumerate((-1, 1)):
            cx = s * XT + sg * 9.0; cy = 12.0; cz = 26.0
            lobulo(ci, (cx, cy, cz), 14.0, (.34, 1.45, .55), 4000 + si * 2 + ci_, nu=22, nv=14, rug=.07)
            for q in range(4):                                  # pies que miran al túbulo
                yy = cy - 11 + q * 7.3
                lobulo(ry, (s * XT + sg * 4.6, yy, 28.0), 1.5, (.9, 1, 1), 4100 + si * 8 + ci_ * 4 + q, nu=8, nv=6, rug=.15)
                lobulo(dh, (s * XT + sg * 3.1, yy + 1.5, 28.0), 1.1, (.9, 1, 1), 4200 + si * 8 + ci_ * 4 + q, nu=8, nv=6, rug=.15)
            for q in range(5):
                lobulo(cq, (cx + .5 * math.sin(q), cy - 8 + q * 4.2, cz + 1.4 * math.cos(q * 2.3)), 1.5, (1, 1, 1), 4300 + si * 20 + ci_ * 5 + q, nu=7, nv=5, rug=.25)
            SIT['cist'].append([cx, cy, cz])
            SIT['ryr'].append([s * XT + sg * 4.6, cy, 28.0])
    rs = pieza('e4_reticulo', 4, 'Retículo sarcoplásmico (red alrededor de la miofibrilla)', 'Sarcoplasmic reticulum (network around the myofibril)', '#a78bfa', .5, 'rs')
    for a in np.linspace(0, 2 * math.pi, 9)[:-1]:
        xs = np.linspace(-XT - 8, XT + 8, 80); P = np.stack([xs, 21 * np.cos(a + .12 * np.sin(.07 * xs)), 21 * np.sin(a + .12 * np.sin(.07 * xs)) + 0], 1)
        tubo(rs, P, .8 + .3 * np.sin(.37 * xs + a), 6, cap0=False, cap1=False, rug=.1)
    for x in np.linspace(-XT + 8, XT - 8, 7):
        th = np.linspace(0, 2 * math.pi, 26); P = np.stack([x + 1.4 * np.sin(3 * th), 21 * np.cos(th), 21 * np.sin(th)], 1)
        tubo(rs, P, .8 + .25 * np.sin(2 * th + x), 6, cap0=False, cap1=False, rug=.12)
    bo = pieza('e4_bombas', 4, 'Bomba de calcio (consume ATP)', 'Calcium pump (uses ATP)', '#22d3ee', 1.0, 'bomba'); SIT['bomba'] = []
    for k, x in enumerate((-50, -26, 0, 26, 50)):
        a = 1.2 + .5 * k; c = np.array([x, 21.6 * math.cos(a), 21.6 * math.sin(a)]); d = nrm(np.array([0, math.cos(a), math.sin(a)]))
        lobulo(bo, c + d * 1.4, 2.0, (1, 1, 1), 4400 + k, nu=10, nv=7, rug=.14); lobulo(bo, c + d * 4.0, 1.5, (1, 1, 1), 4450 + k, nu=9, nv=6, rug=.14)
        SIT['bomba'].append((c + d * 5.2).tolist())
    mt = pieza('e4_mitocondria', 4, 'Mitocondria (fuente de ATP)', 'Mitochondrion (ATP source)', '#a78bfa', 1.0, 'mito')
    ts = np.linspace(-1, 1, 14); P = np.array([(-122 + 15 * t, -26 + 2 * (1 - t * t), 24) for t in ts]); R = 6.0 * (np.sqrt(np.clip(1 - ts ** 2, 0, 1)) * .85 + .22)
    tubo(mt, P, R, 12, rug=.07, ph=2)
    lab(4, [1, 2, 3, 4, 5], 'sarc', 'e4_sarcolema', (-130, 64, 30)); lab(4, [1, 2, 3, 4, 5], 'tt', 'e4_tubulo_d', (XT, 40, 30)); lab(4, [1, 2, 3, 4, 5], 'cist', 'e4_cisternas', (XT + 9.0, 22, 26))
    lab(4, [1, 2, 3, 4, 5], 'ryr', 'e4_ryr', (XT + 4.6, 8, 28)); lab(4, [1, 2, 3, 4, 5], 'dhpr', 'e4_dhpr', (XT + 3.1, 9.5, 28)); lab(4, [1, 2, 3, 4, 5], 'calseq', 'e4_calseq', (XT + 9.0, 4, 26))
    lab(4, [1, 2, 3, 4, 5], 'rs', 'e4_reticulo', (-20, 21, 0)); lab(4, [1, 2, 3, 4, 5], 'bomba', 'e4_bombas', SIT['bomba'][3]); lab(4, [1, 2, 3, 4, 5], 'mitoe', 'e4_mitocondria', (-122, -26, 24))

# ───────────────────────── exportación ─────────────────────────
def conv(V, piv):
    V = np.asarray(V, float) - np.asarray(piv, float)
    return [(float(p[0]), float(-p[2]), float(p[1])) for p in V]

def construye():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    plantillas(); nivel1(); nivel2(); nivel3(); nivel4(); vista_ec()
    info = {}
    for nombre, d in PZ.items():
        if d is None: continue
        m = d['m']; V = m.arr(); F = np.array(m.F, int); piv = d['meta']['o']
        me = bpy.data.meshes.new(nombre); me.from_pydata(conv(V, piv), [], [tuple(int(a) for a in f) for f in F]); me.update()
        if d['meta']['vc']:
            C = m.col(); assert len(C) == len(V), (nombre, len(C), len(V))
            ca = me.color_attributes.new(name='Col', type='FLOAT_COLOR', domain='POINT')
            ca.data.foreach_set('color', np.hstack([C, np.ones((len(V), 1))]).reshape(-1))
        ob = bpy.data.objects.new(nombre, me); bpy.context.collection.objects.link(ob)
        ob.location = (piv[0], -piv[2], piv[1])
        if d['morph']:
            bpy.context.view_layer.objects.active = ob; ob.shape_key_add(name='Basis', from_mix=False)
            for k, Vk in d['morph'].items():
                assert len(Vk) == len(V), (nombre, k)
                sk = ob.shape_key_add(name=k, from_mix=False); sk.data.foreach_set('co', np.array(conv(Vk, piv), float).reshape(-1))
        meta = dict(d['meta']); meta['nv'] = int(len(V)); meta['nt'] = int(len(F)); meta['mo'] = list(d['morph'].keys())
        Vl = V - np.asarray(piv); meta['bb'] = [[round(float(x), 2) for x in Vl.min(0)], [round(float(x), 2) for x in Vl.max(0)]]
        info[nombre] = meta
    os.makedirs(SAL, exist_ok=True)
    bpy.ops.export_scene.gltf(filepath=os.path.join(SAL, 'contraccion.glb'), export_format='GLB', export_yup=True, export_apply=False, export_materials='NONE', export_normals=False,
                              export_vertex_color='ACTIVE', export_active_vertex_color_when_no_material=True,
                              export_morph=True, export_morph_normal=False, export_draco_mesh_compression_enable=True, export_draco_mesh_compression_level=6, export_draco_position_quantization=16)
    with open(os.path.join(SAL, 'contraccion.json'), 'w', encoding='utf-8') as f:
        json.dump({'piezas': info, 'rot': LAB, 'sit': SIT, 'k': dict(U=96, HT=HT, BARE=BARE, THIN=THIN, RT=RT, DT=DT, PM=PM, PITCH=PITCH, PD=PD), 'nota': 'Esquema no a escala. Generado por tools/neuro/sarcomero.py (sin primitivas).'},
                  f, ensure_ascii=False, separators=(',', ':'))
    print('piezas', len(info), 'vértices', sum(i['nv'] for i in info.values()), 'triángulos', sum(i['nt'] for i in info.values()))

if __name__ == '__main__':
    construye()
