"""B7.1 (dentro de Blender): ligamentos craneocervicales que faltaban en el atlas, modelados sobre el occipital, el atlas y el axis.
Lo lanza b71_craneocervicales.py:

    blender -b --factory-startup --python b71_craneocervicales_blender.py -- <salida.json> <informe.json>

Lee las mallas en reposo exportadas por tools/piezas/exportar_mallas.js (CORPUS_MALLAS, juego m_lr). Los huesos del cráneo y de las dos
primeras vértebras cervicales solo existen en normal resolución (no tienen versión de alta) y son los mismos en el hombre y en la mujer.
Trabaja en milímetros y escribe metros.

Piezas (ids x224–x232):
  x224 ligamento transverso del atlas (brazo transversal del cruciforme)  · x225 fascículo longitudinal superior · x226 inferior
  x227 / x228 ligamento alar izquierdo / derecho                          · x229 ligamento apical del diente
  x230 membrana tectoria                                                  · x231 membrana atlantooccipital anterior · x232 posterior

Disposición (libros del usuario, X:\\referencias-corpus\\texto):
- Kapandji III (pp. 214–216 del PDF): el cruciforme se compone del transverso, el occipitotransverso (fascículo superior) y el
  transversoaxoideo (fascículo inferior); los alares y el ligamento del ápex están en el plano profundo; la membrana atlantooccipital
  anterior va de la apófisis basilar al arco anterior del atlas y la posterior, del borde posterior del agujero occipital al arco posterior.
- Latarjet (pp. 124–125 del PDF): el transverso va de una masa lateral a otra, ligeramente cóncavo hacia delante, con un haz ascendente
  al borde anterior del agujero magno y uno descendente al cuerpo del axis; el ligamento del ápex es un cordón corto del borde anterior del
  agujero magno al vértice del diente; los alares nacen en la cara medial de los cóndilos y acaban a los lados de la parte superior del
  diente; la membrana tectoria sube desde la cara posterior del cuerpo del axis (por detrás del diente y del transverso) a los bordes del
  agujero magno.
- Gray (pp. 96–97 del PDF): el transverso cubre la distancia entre las facetas ovales de las caras mediales de las masas laterales; los alares
  parten de impresiones en las caras superolaterales del diente. Neumann (p. 293): alares «cordones fibrosos robustos» oblicuos hacia arriba
  y lateral desde el vértice del diente hasta las caras mediales de los cóndilos; membrana tectoria «hoja firme y ancha» justo posterior al
  transverso. Prometheus (pp. 91–92) y Netter (p. 42): mismas relaciones en las láminas.
Los libros NO dan medidas. Las longitudes salen de los huesos del modelo (las inserciones están en la malla ósea); los grosores y anchuras
(transverso 2 mm, fascículos 1,3 mm, alares 4,4 × 2,8 mm, ápex 2,4 mm, tectoria 1,2 mm, membranas 0,9 y 0,8 mm) son didácticos y están
SIN CONFIRMAR. Pendiente de revisión profesional."""
import sys, os, json
sys.dont_write_bytecode = True
AQUI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(AQUI, '..', 'piezas'))
from forma import *                      # numpy, bpy, BVH, arbol, rayo, dentro, lamina, tubo, unir, guardar, Juego, componentes, cerrada, secciones, curva

args = sys.argv[sys.argv.index('--') + 1:]
SALIDA, INFORME = args[0], args[1]
J = Juego('m_lr')
MM = 1e3


def hueso(n):
    V, F, _ = J.pieza(n, '')
    return V * MM, F


OC, AT, AX = hueso('Occipital bone'), hueso('Atlas (C1)'), hueso('Axis (C2)')
T_OC, T_AT, T_AX, T_ALL = arbol(OC), arbol(AT), arbol(AX), arbol(OC, AT, AX)
# los mismos huesos en metros: dentro(), separar() y dist() de forma.py suponen metros
OCm, ATm, AXm = (OC[0] * 1e-3, OC[1]), (AT[0] * 1e-3, AT[1]), (AX[0] * 1e-3, AX[1])
M_OC, M_AT, M_AX = arbol(OCm), arbol(ATm), arbol(AXm)
ZP = np.array([0., 0, 1])
GAP = .9                                    # holgura entre el diente y la cara anterior del transverso: cartílago de las dos caras y cavidad sinovial (Latarjet p. 124); sin confirmar
ss = lambda v: 0 if v <= 0 else 1 if v >= 1 else v * v * (3 - 2 * v)


def golpe(t, o, d, lim=80.):
    r = rayo(t, o, d, lim)
    return None if r is None else r[0]


def zdiente(x, y):
    """z de la cara posterior del diente (por detrás) en (x, y)"""
    p = golpe(T_AX, (x, y, -30.), ZP, 40)
    return None if p is None else p[2]


def borde(P, Q):
    """marca el contorno de una rejilla (no se usa en el modelo, solo para depurar)"""
    return None


# ───────────────────────── transverso del atlas (x224) ─────────────────────────
def transverso():
    NU, NV = 29, 9
    X0 = 7.9
    yc, hm, he = 1542.6, 7.4, 5.2                          # altura media y en los extremos
    F = np.zeros((NU, NV, 3))
    TH = np.zeros((NU, NV))
    for i, x in enumerate(np.linspace(-X0, X0, NU)):
        a = abs(x) / X0
        h = hm - (hm - he) * a ** 2
        for j, v in enumerate(np.linspace(-1, 1, NV)):
            y = yc + v * h / 2
            def zE(yy):
                z = zdiente(4.0, yy)
                return (zdiente(0.0, yy) + 1.8 if z is None else z) - GAP
            if abs(x) <= 4.0:
                z = zdiente(x, y)
                z = (zdiente(0.0, y) if z is None else z) - GAP
            else:                                          # de la cara posterior del diente a la inserción del tubérculo medial
                z = zE(y) + (-7.3 - zE(y)) * ss((abs(x) - 4.0) / (X0 + .3 - 4.0))
            F[i, j] = (x, y, z)
            TH[i, j] = (2.0 - .6 * a ** 2) * (1 - .45 * abs(v) ** 3)
    Tp = F + np.stack([np.zeros_like(TH), np.zeros_like(TH), -TH], -1)
    for i, sg in ((0, -1), (NU - 1, 1)):                   # los extremos se llevan hasta la cara medial de la masa lateral
        for j in range(NV):
            for M in (F, Tp):
                q = M[i, j]
                h = golpe(T_AT, (sg * 5.0, q[1], q[2]), (sg, 0, 0), 12)
                if h is not None:
                    M[i, j, 0] = h[0] - sg * .02
    return lamina(Tp, F)


# ───────────────────────── fascículo longitudinal superior (x225) ─────────────────────────
def banda_vertical(P0, P1, Pm_off, w0, w1, th, NU=15, NV=7, snap0=None, snap1=None, edge=.5):
    """Banda que sube de P0 a P1 por la línea media (cara anterior = trayecto), de ancho w y grosor th hacia atrás.
    Pm_off: desvío del punto medio hacia atrás (mm). snap0/snap1: árbol sobre el que se apoyan los extremos."""
    P0, P1 = np.asarray(P0, float), np.asarray(P1, float)
    M = (P0 + P1) / 2 + np.array([0, 0, -Pm_off])
    C = curva(np.array([P0, M, P1]), NU)
    t = np.gradient(C, axis=0)
    t /= np.linalg.norm(t, axis=1, keepdims=True)
    e = np.array([1., 0, 0])
    n = -np.cross(e, t)                                    # hacia detrás
    n /= np.linalg.norm(n, axis=1, keepdims=True)
    S = np.linspace(0, 1, NU)
    Wd = w0 + (w1 - w0) * S
    F = np.zeros((NU, NV, 3))
    Tp = np.zeros((NU, NV, 3))
    for i in range(NU):
        for j, v in enumerate(np.linspace(-1, 1, NV)):
            F[i, j] = C[i] + e * (Wd[i] / 2) * v
            Tp[i, j] = F[i, j] + n[i] * th * (1 - (1 - edge) * abs(v) ** 3)
    for fila, tr, d in ((0, snap0, -t[0]), (NU - 1, snap1, t[-1])):
        if tr is None:
            continue
        for j in range(NV):
            for M_ in (F, Tp):
                q = M_[fila, j]
                h = golpe(tr, q - d * 6.0, d, 20)
                if h is not None:
                    M_[fila, j] = h - d * .03
    return lamina(Tp, F), C, n


def sup_fasciculo(Vtr):
    T_tr = arbol(Vtr)
    h0 = golpe(T_tr, (0, 1545.2, -40.), ZP, 60)
    P0 = np.array([0, 1545.2, h0[2] + .35])
    hc = golpe(T_OC, (0, 1563.2, -22.), ZP, 40)
    P1 = np.array([0, 1563.2, hc[2] - .03])
    return banda_vertical(P0, P1, 0.9, 6.0, 7.0, 1.3, NU=17, snap1=T_OC)[0]


# ───────────────────────── fascículo longitudinal inferior (x226) ─────────────────────────
def inf_fasciculo(Vtr):
    NU, NV = 12, 7
    F = np.zeros((NU, NV, 3))
    for i, y in enumerate(np.linspace(1540.6, 1531.2, NU)):
        for j, x in enumerate(np.linspace(-3.3, 3.3, NV)):
            z = zdiente(x, y)
            if z is None:
                z = zdiente(0, y)
            F[i, j] = (x, y, z - .04)
    # alisado a lo largo (la cara posterior del cuerpo y del cuello tiene un escalón)
    for _ in range(3):
        A = F.copy()
        A[1:-1, :, 2] = .25 * F[:-2, :, 2] + .5 * F[1:-1, :, 2] + .25 * F[2:, :, 2]
        F = np.where(np.arange(NU)[:, None, None] == 0, F, A)
    # la fila superior baja al cuello; se mantiene por detrás del hueso con una pequeña holgura
    for i in range(NU):
        for j in range(NV):
            z = zdiente(F[i, j, 0], F[i, j, 1])
            if z is not None:
                F[i, j, 2] = min(F[i, j, 2], z - .04)
    th = np.array([[1.3 * (1 - .5 * abs(v) ** 3) * (.7 + .3 * np.sin(np.pi * i / (NU - 1))) for v in np.linspace(-1, 1, NV)] for i in range(NU)])
    Tp = F + np.stack([np.zeros_like(th), np.zeros_like(th), -th], -1)
    return lamina(Tp, F)


# ───────────────────────── alares (x227 y x228) y apical ─────────────────────────
def cordon(A, B, W, T, NU=15, bomba=0.0, abul=(1.0, 1.0), flare=.5, k=14, D=None):
    """Cordón elíptico de A a B (puntos sobre el hueso). W: ancho (AP), T: grosor en el plano coronal."""
    A, B = np.asarray(A, float), np.asarray(B, float)
    M = (A + B) / 2 + np.array([0, bomba, 0])
    C = curva(np.array([A, M, B]), NU)
    tan = np.gradient(C, axis=0)
    tan /= np.linalg.norm(tan, axis=1, keepdims=True)
    Dd = np.cross(tan, ZP) if D is None else np.tile(np.asarray(D, float), (NU, 1))
    s = np.linspace(0, 1, NU)
    f = 1 + flare * (np.exp(-(s / .2) ** 2) + np.exp(-((1 - s) / .2) ** 2))
    f[0] = f[-1] = 1.0
    f[1] = max(f[1], 1.0)
    Wd = W * f * (abul[0] + (abul[1] - abul[0]) * s)
    Td = T * f * (abul[0] + (abul[1] - abul[0]) * s)
    tan2, Sec = secciones(C, Dd, Wd, Td, k, exp=.9)
    return tubo(C, Sec)


def alar(sg):
    """sg = +1 izquierdo (x positiva), −1 derecho. Del lado superolateral del diente a la cara medial del cóndilo occipital."""
    a = golpe(T_AX, (0., 1549.6, -9.6), (sg, 0, 0), 12)
    b = golpe(T_OC, (0., 1555.0, -9.8), (sg, 0, 0), 20)
    A, B = a - np.array([sg * .02, 0, 0]), b - np.array([sg * .02, 0, 0])
    return cordon(A, B, 4.4, 2.8, NU=15, bomba=.35, flare=.45), (A, B)


def apical():
    a = golpe(T_AX, (-.6, 1548.0, -9.3), (0, 1, 0), 10)        # ápice del diente
    A = np.array([a[0], a[1] + .02, a[2]])
    b = golpe(T_OC, A, (0, .97, .24), 20)
    B = b - np.array([0, .02, 0])
    return cordon(A, B, 2.4, 2.4, NU=13, bomba=0, flare=.55, k=12, D=(1., 0, 0)), (A, B)


# ───────────────────────── membrana tectoria (x230) ─────────────────────────
def tectoria(obst):
    NU, NV = 26, 11
    ys = np.linspace(1527.9, 1566.0, NU)
    hw = lambda y: 7.6 - 0.8 * ss((y - 1530) / 8) + 3.9 * ss((y - 1556) / 8)       # estrecha al nivel del atlas (sus masas laterales giran junto a ella) y se abre sobre el clivus
    H = np.full((NU, NV), np.nan)
    X = np.zeros((NU, NV))
    for i, y in enumerate(ys):
        for j, v in enumerate(np.linspace(-1, 1, NV)):
            X[i, j] = v * hw(y)
            h = golpe(obst, (X[i, j], y, -26.), ZP, 30)
            if h is not None:
                H[i, j] = -h[2]                             # altura hacia detrás de la superficie que toca
    # lámina tensa: menor función cóncava a lo largo de y por encima de H en cada columna, suavizada
    S = np.stack([majorante(ys, H[:, j]) for j in range(NV)], 1)
    for _ in range(14):
        A = suavizar_rejilla(S[..., None], 1)[..., 0]
        S = np.where(np.isfinite(H), np.maximum(A, H), A)
    S = S + .25
    F = np.stack([X, np.repeat(ys[:, None], NV, 1), -S], -1)
    v = np.linspace(-1, 1, NV)
    th = 1.2 * (1 - .5 * np.abs(v) ** 3)[None, :] * np.ones((NU, 1))
    Tp = F + np.stack([np.zeros_like(th), np.zeros_like(th), -th], -1)
    # extremo superior sobre el clivus: apoyado en el hueso por delante; el inferior, a continuación del ligamento longitudinal posterior
    for j in range(NV):
        for M in (F, Tp):
            q = M[-1, j]
            h = golpe(T_OC, (q[0], q[1] - 5, q[2]), (0, .45, .12), 14)
            h2 = golpe(T_OC, (q[0], q[1], -22), ZP, 30)
            if h2 is not None and abs(h2[2] - q[2]) < 3.5:
                M[-1, j, 2] = h2[2] - (.03 if M is F else .03 + th[-1, j])
    return lamina(Tp, F), ys


# ───────────────────────── membranas atlantooccipitales (x231, x232) ─────────────────────────
def hoja(top, bot, th, NU=11, bulge=0.0, nsig=1, edge=.55, snap=True):
    """Lámina entre dos bordes sobre el hueso (top y bot: (NV,3), de izquierda a derecha). La cara de referencia pasa por la línea media del
    grosor; nsig = +1 si la cara «anterior» (T) es la de delante en z."""
    top, bot = np.asarray(top, float), np.asarray(bot, float)
    NV = len(top)
    S = np.linspace(0, 1, NU)
    P = np.zeros((NU, NV, 3))
    for i, s in enumerate(S):
        P[i] = top + (bot - top) * s
        P[i, :, 2] += bulge * 4 * s * (1 - s)
    # normal: del plano de la lámina (tangente en s × ancho)
    tg = np.gradient(P, axis=0)
    wd = np.gradient(P, axis=1)
    n = np.cross(tg, wd)
    n /= np.linalg.norm(n, axis=2, keepdims=True)
    n *= np.sign(n[..., 2:3] + 1e-9) * nsig                 # apunta hacia +z si nsig=1
    v = np.linspace(-1, 1, NV)
    t = th * (1 - (1 - edge) * np.abs(v) ** 3)[None, :, None]
    Ta = P + n * t / 2
    Tb = P - n * t / 2
    if snap:                                                # las dos filas extremas se apoyan en el hueso (la cara de dentro del borde)
        for fila, tr, d in ((0, T_OC, -(P[1] - P[0])), (NU - 1, T_AT, (P[-1] - P[-2]))):
            for j in range(NV):
                dd = d[j] / np.linalg.norm(d[j])
                for M in (Ta, Tb):
                    q = M[fila, j]
                    h = golpe(tr, q - dd * 4.0, dd, 12)
                    if h is not None:
                        M[fila, j] = h - dd * .03
    return lamina(Ta, Tb)


def suave_borde(xs, P, g=2):
    """Ajusta el borde (y, z en función de x) a un polinomio par en x (la pieza es simétrica): quita los dientes de sierra de las muestras."""
    P = np.asarray(P, float)
    B = np.stack([xs ** (2 * k) for k in range(g + 1)], 1)
    out = P.copy()
    for c in (1, 2):
        out[:, c] = B @ np.linalg.lstsq(B, P[:, c], rcond=None)[0]
    out[:, 0] = xs
    return out


def anterior_ao():
    xs = np.linspace(-9.5, 9.5, 13)
    top, bot = [], []
    for x in xs:
        zt = -5.4 + 0.012 * x * x
        t = golpe(T_OC, (x, 1548.0, zt), (0, 1, 0), 30)
        b = golpe(T_AT, (x, 1556.0, .6 + 0.01 * x * x), (0, -1, 0), 30)
        top.append(t if t is not None else (x, 1559.0, zt))
        bot.append(b if b is not None else (x, 1547.2, .6))
    top, bot = suave_borde(xs, top), suave_borde(xs, bot)
    return hoja(top, bot, .9, NU=11, nsig=1)


def posterior_ao():
    xs = np.linspace(-15.5, 15.5, 17)
    Vo = OC[0]
    top, bot = [], []
    for x in xs:
        s = (np.abs(Vo[:, 0] - x) < 1.2) & (Vo[:, 2] < -34) & (Vo[:, 2] > -54) & (Vo[:, 1] < 1565)
        k = np.argmin(np.where(s, Vo[:, 1], 1e9))
        top.append(Vo[k] if s.any() else (x, 1556., -47.))
        va = AT[0]
        sb = (np.abs(va[:, 0] - x) < 1.2) & (va[:, 2] < -30) & (va[:, 1] > 1536)
        kb = np.argmax(np.where(sb, va[:, 1], -1e9))
        bot.append(va[kb] if sb.any() else (x, 1544., -41.))
    top, bot = suave_borde(xs, top), suave_borde(xs, bot)
    return hoja(top, bot, .8, NU=11, nsig=-1, bulge=0)


# ───────────────────────── montaje y medidas ─────────────────────────
def medir(V, F):
    c, k = componentes(V, F)
    bo, nv, vol = cerrada(V, F)
    por, prof, dentro_n, mn = {}, 0.0, 0, 1e9
    adentro = np.zeros(len(V), bool)
    Vm = V * 1e-3
    for nombre, t in (('occipital', M_OC), ('atlas', M_AT), ('axis', M_AX)):    # como en la app: por hueso, paridad de cortes
        for i, v in enumerate(Vm):
            d = t.find_nearest(Vector(v))[3] * 1e3
            mn = min(mn, d)
            if d < 4 and dentro(t, v):
                adentro[i] = True
                por[nombre] = por.get(nombre, 0) + 1
                prof = max(prof, d)
    return {'vertices': int(len(V)), 'triangulos': int(len(F)), 'componentes': int(k), 'borde': bo, 'noVariedad': nv, 'vol_mm3': round(vol / 1e9, 2),
            'dentro_hueso': int(adentro.sum()), 'por_hueso': por, 'prof_max_mm': round(float(prof), 3),
            'min_hueso_mm': round(float(mn), 3), 'caja_mm': [round(float(x), 2) for x in (V.max(0) - V.min(0))]}


def pegado(V, F, fijo=None, hueco=.06):
    """aparta de los huesos los vértices que entran; los extremos (fijo) se quedan donde están"""
    return separar(V * 1e-3, F, [ATm, AXm, OCm], hueco=hueco * 1e-3, it=25, fijo=fijo, suave=2, margen=2e-3) * 1e3


P = {}
P['x224'] = transverso()
P['x225'] = sup_fasciculo(P['x224'])
P['x226'] = inf_fasciculo(P['x224'])
rl, ptsL = alar(1)
rr, ptsR = alar(-1)
P['x227'], P['x228'] = rl, rr
P['x229'], ptsA = apical()
obst = arbol(AX, OC, P['x224'], P['x225'], P['x226'])
P['x230'], ysT = tectoria(obst)
P['x231'] = anterior_ao()
P['x232'] = posterior_ao()

INF = {}
for k in list(P):
    V, F = P[k]
    V = pegado(V, F)
    P[k] = (V, F)
    INF[k] = medir(V, F)
    print(k, INF[k])

OUT = {k: (V * 1e-3, F) for k, (V, F) in P.items()}
guardar(SALIDA, OUT)
json.dump(INF, open(INFORME, 'w'), indent=1, ensure_ascii=False)
print('B71_OK')
