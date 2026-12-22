#!/usr/bin/env python3
"""B11.2 · Fibras del cuerpo calloso y de las comisuras (data/calloso.glb y data/calloso.json), hechas con Blender sin primitivas.

Uso (desde la raíz del repositorio):
  "X:/software/Blender 5.2/blender.exe" -b -P tools/calloso/construir.py -- data <hombre.json>

<hombre.json> lo escribe tools/neuro/volcar.js (mallas del encéfalo del hombre en mm del atlas, coordenadas del mundo).
Cada fibra es un tubo (sección de 5 lados, radio 0,45 mm, tapas en cúpula) que sigue una curva de Bézier cúbica desde la corteza de un hemisferio hasta
el plano medio y desde allí hasta la corteza del otro. Cómo se traza:
  · El punto de cruce del plano medio se toma DENTRO de la sección sagital del cuerpo calloso del atlas (n2976), por partes: pico, rodilla, tronco, esplenio y tapetum.
  · El extremo cortical es el último punto de salida de un rayo desde el cruce hasta la superficie de la sustancia blanca del telencéfalo (n3369 derecha, n2983 izquierda),
    con el abanico de direcciones propio de cada parte (PRO p. 335 D y p. 540: fórceps menor en el lóbulo frontal, fórceps mayor en el occipital y parietal, tapetum al temporal).
  · La curva sale del plano medio en horizontal (tangente ±x) y llega a la corteza siguiendo el rayo. Después se comprueba cada punto con paridad de rayos en tres ejes
    contra la unión de la sustancia blanca y el cuerpo calloso; los puntos fuera se empujan hacia dentro por la normal de la superficie más cercana y la curva se suaviza (4 pasadas).
  · Comisura anterior (n2977), comisura posterior (n2999) y comisura del fórnix (n2978): las fibras cruzan por dentro de su malla y se prolongan hacia sus destinos (PRO p. 540).
Prueba (a) de la especificación: se mide, para cada vértice de cada fibra, la distancia a la unión de las mallas que la contienen (0 si está dentro) y se escribe en
data/calloso.json (verif). Cada vértice lleva en UV0 (parámetro a lo largo de la fibra de derecha a izquierda, índice de fibra) para la animación del flujo y el corte.
Sistema: atlas (x, y, z) en mm; x < 0 = lado derecho del paciente. Blender (X, Y, Z) = (x, −z, y) en metros; el exportador glTF devuelve el atlas."""
import json, math, os, random, sys
import bpy
from mathutils import Vector, Matrix
from mathutils.bvhtree import BVHTree

A = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
SAL = A[0] if A else 'data'
MALLAS = A[1] if len(A) > 1 else 'X:/tmp/corpus-v173/FINAL/B11/encefalo/trab/hombre.json'
M = json.load(open(MALLAS, encoding='utf-8'))
RND = random.Random(1712)
NL = 5            # lados del tubo
RAD = 0.45        # mm
PASO = 2.4        # mm entre anillos


# ───────── mallas de referencia ─────────
def bvh(ids, espejo=False):
    V, T = [], []
    for i in ids:
        m = M[i]; v = m['v']; o = len(V)
        for k in range(0, len(v), 3): V.append(Vector((-v[k] if espejo else v[k], v[k + 1], v[k + 2])))
        ix = m['i']
        for k in range(0, len(ix), 3):
            a, b, c = ix[k] + o, ix[k + 1] + o, ix[k + 2] + o
            T.append((a, c, b) if espejo else (a, b, c))
    return BVHTree.FromPolygons(V, T, epsilon=0.0)


def verts(i, espejo=False):
    v = M[i]['v']; return [Vector((-v[k] if espejo else v[k], v[k + 1], v[k + 2])) for k in range(0, len(v), 3)]


WR, WL, CC = bvh(['n3369']), bvh(['n2983']), bvh(['n2976'])
_CZ = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'corteza_ids.json'), encoding='utf-8'))
CORTEZA = bvh([i for i in _CZ['lobes'] + _CZ['sulci'] if i in M])   # giros y surcos del atlas: el fantasma de la corteza de la escena   # la izquierda del paciente es x > 0
EJES = (Vector((1, .013, .007)), Vector((.011, 1, .017)), Vector((.009, .014, 1)))


def dentro(t, p):
    """paridad de rayos en tres ejes (mayoría)"""
    votos = 0
    for d in EJES:
        n = 0; o = p.copy()
        while n < 60:
            h = t.ray_cast(o, d)
            if h[0] is None: break
            n += 1; o = h[0] + d * 1e-3
        votos += n % 2
    return votos >= 2


def todos_los_golpes(t, o, d, lejos=200.0):
    """lista de puntos de corte del rayo con la malla, de más cerca a más lejos"""
    out, p = [], o.copy()
    for _ in range(80):
        h = t.ray_cast(p, d, lejos)
        if h[0] is None: break
        out.append(h[0].copy()); p = h[0] + d * 1e-3
    return out


def en_union(p, mallas):
    return any(dentro(t, p) for t in mallas)


def fuera_mm(p, mallas):
    """0 si el punto está dentro de alguna malla; si no, la distancia (mm) a la superficie más cercana"""
    if en_union(p, mallas): return 0.0
    return min((t.find_nearest(p)[3] for t in mallas), default=0.0)


def empujar(p, mallas, k=1.2):
    """lleva un punto de fuera hacia dentro: mallas = lista; usa la superficie más cercana"""
    best = None
    for t in mallas:
        h = t.find_nearest(p)
        if h[0] is None: continue
        if best is None or h[3] < best[3]: best = h
    if best is None: return p
    loc, nor = best[0], best[1]
    return loc - nor * k


# ───────── curva ─────────
def bezier(P0, P1, P2, P3, n):
    out = []
    for i in range(n + 1):
        t = i / n; u = 1 - t
        out.append(P0 * (u ** 3) + P1 * (3 * u * u * t) + P2 * (3 * u * t * t) + P3 * (t ** 3))
    return out


def longitud(S): return sum((S[i] - S[i - 1]).length for i in range(1, len(S)))


def remuestrear(S, paso):
    L = [0.0]
    for i in range(1, len(S)): L.append(L[-1] + (S[i] - S[i - 1]).length)
    tot = L[-1]; n = max(3, int(round(tot / paso))); out = []; j = 0
    for i in range(n + 1):
        s = tot * i / n
        while j < len(L) - 2 and L[j + 1] < s: j += 1
        f = (s - L[j]) / ((L[j + 1] - L[j]) or 1)
        out.append(S[j] + (S[j + 1] - S[j]) * f)
    return out


def suavizar(S, sigma, fijos=2):
    """filtro gaussiano en longitud de arco; los extremos se conservan"""
    S = remuestrear(S, 1.2); n = len(S); k = int(math.ceil(3 * sigma / 1.2))
    w = [math.exp(-.5 * (i * 1.2 / sigma) ** 2) for i in range(-k, k + 1)]
    pre = [2 * S[0] - S[min(i, n - 1)] for i in range(k, 0, -1)]; post = [2 * S[-1] - S[max(n - 1 - i, 0)] for i in range(1, k + 1)]
    E = pre + S + post; out = []
    for i in range(n):
        a = Vector((0, 0, 0)); ws = 0.0
        for j, ww in enumerate(w): a += E[i + j] * ww; ws += ww
        out.append(a / ws)
    out[0] = S[0].copy(); out[-1] = S[-1].copy()
    return out


def corregir(S, mallas):
    """empuja hacia dentro los puntos que quedan fuera y suaviza poco; hasta 12 pasadas"""
    S = remuestrear(S, 1.2)
    for it in range(12):
        cam = False
        for i in range(len(S)):
            if not en_union(S[i], mallas):
                S[i] = empujar(S[i], mallas, 1.6); cam = True
        if not cam: break
        S = suavizar(S, 1.3)
    return S


def afinar(S, mallas):
    """última pasada sobre la fibra ya unida: lo que siga fuera se lleva hacia dentro (sin suavizar, para no volver a salir)"""
    S = list(S)
    for it in range(8):
        cam = False
        for i in range(len(S)):
            if fuera_mm(S[i], mallas) > .25:
                S[i] = empujar(S[i], mallas, 1.4); cam = True
        if not cam: break
    return S


# ───────── puntos de cruce en el cuerpo calloso (sección sagital x = 0) ─────────
def seccion_cc():
    pts = []
    for y10 in range(16150, 16560, 6):
        for z10 in range(-480, 430, 6):
            y, z = y10 / 10.0, z10 / 10.0
            p = Vector((0.0, y, z))
            if dentro(CC, p): pts.append((y, z))
    return pts


SEC = seccion_cc()
print('sección sagital del calloso:', len(SEC), 'puntos de rejilla')


def parte(y, z):
    if z <= -30: return 'esplenio'
    if z < 10: return 'tronco'
    return 'rodilla' if y >= 1629.5 else 'pico'


def muestras(clave, n, filtro=None):
    """n puntos estratificados de la sección dentro de la parte"""
    c = [q for q in SEC if parte(*q) == clave and (filtro is None or filtro(*q))]
    if not c: raise SystemExit('sin puntos para ' + clave)
    c.sort(key=lambda q: (q[1], q[0])); out = []
    for i in range(n):
        a = int(len(c) * i / n); b = max(a + 1, int(len(c) * (i + 1) / n)); out.append(RND.choice(c[a:b]))
    RND.shuffle(out); return out


def dir_(az, el, sgn_z):
    """dirección lateral (x < 0) con azimut respecto del eje z y elevación"""
    a, e = math.radians(az), math.radians(el)
    return Vector((-math.sin(a) * math.cos(e), math.sin(e), sgn_z * math.cos(a) * math.cos(e))).normalized()


# ───────── una mitad de fibra: del cruce a la corteza del lado dado (-1 derecha / +1 izquierda) ─────────
def media(C, d, lado, wm, mallas, l1max=22.0, via=None):
    """d: dirección con x < 0 (hemisferio derecho). Devuelve los puntos desde el cruce hasta la corteza del lado derecho, o None.
    via: lista de puntos de paso (lado derecho) entre el cruce y la corteza; con ella la curva es una polilínea suavizada por esos puntos"""
    o = Vector((C.x, C.y, C.z))
    if via:
        W = [Vector(v) for v in via]
        gol = [g for g in todos_los_golpes(wm, W[-1] + d * 0.5, d) if (g - W[-1]).length > 3]
        if not gol: return None
        Tin = gol[-1] - d * 1.1
        P = [o] + W + [Tin]
        return corregir(suavizar(remuestrear(P, 1.2), 3.0), mallas)
    gol = [g for g in todos_los_golpes(wm, o + d * 0.5, d) if (g - o).length > 12]
    if not gol: return None
    T = gol[-1]; Tin = T - d * 1.1
    R = (Tin - o).length
    l1 = min(.42 * R, l1max); l2 = .36 * R
    P1 = o + Vector((-1.0, 0, 0)) * l1
    P2 = Tin - d * l2
    return corregir(bezier(o, P1, P2, Tin, 40), mallas)


def espejar(R, mallas, amp=1.1, rnd=None):
    """mitad izquierda: el espejo (x → −x) de la derecha con una pequeña ondulación (≤ amp mm, nula en el cruce) y la comprobación de contención"""
    rnd = rnd or RND
    n = len(R); ax = Vector((rnd.uniform(-1, 1), rnd.uniform(-1, 1), rnd.uniform(-1, 1))); ax = ax.normalized() * rnd.uniform(0, amp)
    L = [Vector((-q.x, q.y, q.z)) + ax * math.sin(math.pi * i / (n - 1)) * (i / (n - 1)) for i, q in enumerate(R)]
    L[0] = Vector((0, R[0].y, R[0].z))
    return corregir(L, mallas)


def fibra(C, d, mallas, tort=1.5, via=None, cruce=None):
    """fibra completa (de la corteza derecha a la izquierda) o None (si no es suave: longitud / cuerda > tort)"""
    R = media(C, d, -1, WR, mallas, via=via)
    if not R: return None
    L = espejar(R, mallas)
    S = afinar(remuestrear(suavizar(list(reversed(R)) + L[1:], 1.6), PASO), mallas)
    m = min(range(len(S)), key=lambda i: abs(S[i].x))      # cruce del plano medio
    for H in (S[:m + 1], S[m:]):
        ch = (H[0] - H[-1]).length
        if ch < 8 or longitud(H) / ch > tort: return None  # cada mitad no puede ser más de `tort` veces más larga que su cuerda
    if cruce is not None:                                  # el cruce real del plano medio (tras suavizar) debe seguir dentro de la malla del cuerpo calloso
        a, b = S[m - 1] if S[m].x > 0 else S[m], S[m] if S[m].x > 0 else S[m + 1]
        f = (0 - a.x) / ((b.x - a.x) or 1e-9); q = a + (b - a) * f
        if not dentro(cruce, q): return None
    return S


# ───────── tubos ─────────
def sub(a, b): return [a[i] - b[i] for i in range(3)]
def cross(a, b): return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
def nrm(a):
    n = math.sqrt(sum(x * x for x in a)) or 1; return [x / n for x in a]


def tubo(S, V, T, U, k, nk, r=RAD):
    """un tubo por la polilínea S (vectores) con tapas en cúpula; UV0 = (parámetro 0..1 de derecha a izquierda, (k + .5)/nk)"""
    S = [[q.x, q.y, q.z] for q in S]; n = len(S)
    L = [0.0]
    for i in range(1, n): L.append(L[-1] + math.dist(S[i], S[i - 1]))
    tot = L[-1] or 1
    t0 = nrm(sub(S[1], S[0])); ref = [0, 0, 1] if abs(t0[2]) < .9 else [1, 0, 0]
    u = nrm(cross(t0, ref)); v = cross(t0, u); base = len(V); vk = (k + .5) / nk
    for i in range(n):
        tg = nrm(sub(S[min(i + 1, n - 1)], S[max(i - 1, 0)]))
        u = nrm(cross(v, tg)); v = cross(tg, u)
        for j in range(NL):
            a = 2 * math.pi * j / NL
            V.append([S[i][m] + r * (math.cos(a) * u[m] + math.sin(a) * v[m]) for m in range(3)]); U.append((L[i] / tot, vk))
    for i in range(n - 1):
        for j in range(NL):
            a, b = base + i * NL + j, base + i * NL + (j + 1) % NL
            T.append((a, b, b + NL)); T.append((a, b + NL, a + NL))
    for end in (0, n - 1):
        fw = end == n - 1; ctr = S[end]
        tg = nrm(sub(S[min(end + 1, n - 1)], S[max(end - 1, 0)])); sal = tg if fw else [-x for x in tg]
        prev = [base + end * NL + j for j in range(NL)]
        for f, h in ((0.7, 0.55),):
            cur = []
            for j in range(NL):
                q = V[base + end * NL + j]
                V.append([ctr[m] + (q[m] - ctr[m]) * f + sal[m] * r * h for m in range(3)]); U.append((end / max(n - 1, 1), vk)); cur.append(len(V) - 1)
            for j in range(NL):
                a, b2, a2, b3 = prev[j], prev[(j + 1) % NL], cur[j], cur[(j + 1) % NL]
                if fw: T.append((a, b2, b3)); T.append((a, b3, a2))
                else: T.append((a, b3, b2)); T.append((a, a2, b3))
            prev = cur
        ci = len(V); V.append([ctr[m] + sal[m] * r for m in range(3)]); U.append((end / max(n - 1, 1), vk))
        for j in range(NL):
            T.append((ci, prev[j], prev[(j + 1) % NL]) if fw else (ci, prev[(j + 1) % NL], prev[j]))


# ───────── bundles ─────────
PIEZAS = []        # metadatos
FIB = {}           # id → lista de polilíneas
VERIF = {}


def registrar(id_, clave, es, en, la, col, parte_es, parte_en, fibras, mallas):
    if not fibras: raise SystemExit('sin fibras en ' + id_)
    n = len(fibras); fuera = []; largos = []
    for S in fibras:
        largos.append(longitud(S))
        for p in S: fuera.append(fuera_mm(p, mallas))
    VERIF[id_] = {'fibras': n, 'vertices': len(fuera), 'fuera_max_mm': round(max(fuera), 3), 'fuera_mas_1mm': sum(1 for f in fuera if f > 1.0), 'fuera_mas_0': sum(1 for f in fuera if f > .0)}
    FIB[id_] = fibras
    PIEZAS.append({'id': id_, 'clave': clave, 'es': es, 'en': en, 'la': la, 'color': col, 'parte': [parte_es, parte_en], 'n': n, 'largo_mm': [round(min(largos), 1), round(max(largos), 1)]})
    print(id_, clave, n, 'fibras; largo', round(min(largos)), '–', round(max(largos)), 'mm; fuera máx', VERIF[id_]['fuera_max_mm'], 'mm; >1 mm:', VERIF[id_]['fuera_mas_1mm'])


MALL_CC = [WR, WL, CC]


def reducida(S):
    """recorrido que se guarda en calloso.json: 1 de cada 2 puntos y siempre el último"""
    return S[::2] + ([S[-1]] if (len(S) - 1) % 2 else [])


def cubierta(S, lejos=30.0):
    """los dos extremos de la fibra tienen corteza del atlas más allá (rayo en la dirección de la fibra): ninguno asoma fuera del fantasma de la corteza"""
    S = reducida(S)       # se comprueba el mismo recorrido que usa la prueba de la página
    for a, b in ((S[0], S[min(3, len(S) - 1)]), (S[-1], S[max(len(S) - 4, 0)])):
        d = (a - b)
        if d.length < 1e-6: return False
        if CORTEZA.ray_cast(a, d.normalized(), lejos)[0] is None: return False
    return True


def tomar(n, pts, fn):
    """recorre los puntos de cruce hasta reunir n fibras válidas (las que salen demasiado sinuosas se descartan)"""
    out = []
    for (y, z) in pts:
        f = fn(y, z)
        if f: out.append(f)
        if len(out) >= n: break
    return out


def generar_calloso():
    d_pico = lambda y, z: fibra(Vector((0, y, z)), dir_(RND.uniform(22, 48), RND.uniform(-48, -12), 1), MALL_CC, cruce=CC)
    fb = tomar(26, muestras('pico', 90), d_pico)
    fb = [S for S in fb if cubierta(S)]
    registrar('q1', 'pico', 'Cuerpo calloso: pico', 'Corpus callosum: rostrum', 'Rostrum corporis callosi', '#f59e0b', 'Pico', 'Rostrum', fb, MALL_CC)
    # rodilla: fórceps menor al lóbulo frontal (abanico hacia delante)
    def d_rod(y, z):
        k = (y - 1629.5) / 16.0
        return fibra(Vector((0, y, z)), dir_(RND.uniform(8, 55), -16 + 62 * min(1, max(0, k)) + RND.uniform(-14, 14), 1), MALL_CC, cruce=CC)
    fb = tomar(120, muestras('rodilla', 360), d_rod)
    fb = [S for S in fb if cubierta(S)]
    registrar('q2', 'rodilla', 'Cuerpo calloso: rodilla y fórceps menor', 'Corpus callosum: genu and forceps minor', 'Genu corporis callosi', '#3b82f6', 'Rodilla (fórceps menor)', 'Genu (forceps minor)', fb, MALL_CC)
    # tronco: radiación del cuerpo calloso, abanico coronal
    def d_tro(y, z):
        th = RND.uniform(-28, 78)
        dz = max(-.35, min(.35, (z + 10) / 55.0)) + RND.uniform(-.06, .06)
        return fibra(Vector((0, y, z)), Vector((-math.cos(math.radians(th)), math.sin(math.radians(th)), dz)).normalized(), MALL_CC, cruce=CC)
    fb = tomar(180, muestras('tronco', 540), d_tro)
    fb = [S for S in fb if cubierta(S)]
    registrar('q3', 'tronco', 'Cuerpo calloso: tronco (radiación del cuerpo calloso)', 'Corpus callosum: body (callosal radiation)', 'Truncus corporis callosi', '#22c55e', 'Tronco', 'Body', fb, MALL_CC)
    # esplenio: fórceps mayor (parietal y occipital)
    def d_esp(y, z):
        k = (y - 1631) / 12.0
        return fibra(Vector((0, y, z)), dir_(RND.uniform(6, 52), -22 + 62 * min(1, max(0, k)) + RND.uniform(-14, 14), -1), MALL_CC, cruce=CC)
    fb = tomar(90, muestras('esplenio', 270, lambda y, z: y >= 1631), d_esp)
    fb = [S for S in fb if cubierta(S)]
    registrar('q4', 'esplenio', 'Cuerpo calloso: esplenio (rodete) y fórceps mayor', 'Corpus callosum: splenium and forceps major', 'Splenium corporis callosi', '#a855f7', 'Esplenio (fórceps mayor)', 'Splenium (forceps major)', fb, MALL_CC)
    # tapetum (Latarjet p0190): fibras de la parte inferior del esplenio que forman el techo de la prolongación temporal (asta inferior) y la pared lateral de la occipital (atrio y asta posterior).
    # Se avanza el generador aleatorio igual que antes (para que las demás fibras no cambien) y se descarta ese resultado; las fibras nuevas usan su propio generador.
    d_tap = lambda y, z: fibra(Vector((0, y, z)), Vector((-RND.uniform(.74, .92), -RND.uniform(.28, .5), RND.uniform(-.1, .26))).normalized(), MALL_CC, cruce=CC)
    tomar(46, muestras('esplenio', 150, lambda y, z: y < 1631), d_tap)
    fb = tapetum()
    registrar('q5', 'tapetum', 'Cuerpo calloso: tapetum', 'Corpus callosum: tapetum', 'Tapetum', '#ec4899', 'Tapetum (hacia el lóbulo temporal)', 'Tapetum (to the temporal lobe)', fb, MALL_CC)


VENT = None
SIG_TAP = float(os.environ.get('SIG_TAP', 7.0))
JIT = float(os.environ.get('JIT_TAP', 1.0))


def fuera_de_ventriculo(p):
    return not any(dentro(t, p) for t in VENT)


def sobre_ventriculo(t, a, d):
    """punto de la pared del ventrículo (BVH t) más cercano a a, desplazado d mm hacia fuera (hacia la sustancia blanca)"""
    h = t.find_nearest(a)
    loc, nor = h[0], h[1]
    q = loc + nor * d
    if dentro(t, q): q = loc - nor * d
    return q


def alejar_de_ventriculo(S, t, sig, dmin=2.2, it=8):
    """alterna suavizado y empuje hacia fuera de la pared del ventrículo (distancia mínima dmin mm): la curva queda lisa y fuera de la cavidad"""
    for _ in range(it):
        S = suavizar(S, sig)
        for i in range(1, len(S) - 1):
            p = S[i]
            if dentro(t, p) or t.find_nearest(p)[3] < dmin:
                S[i] = sobre_ventriculo(t, p, dmin + .4)
    return suavizar(S, sig * .5)


def quiebro_max(S, sal=3):
    """mayor ángulo (°) entre la tangente de un tramo y la del tramo `sal` pasos más allá"""
    m = 0.0
    for i in range(len(S) - 2 * sal - 1):
        a, b = (S[i + sal] - S[i]).normalized(), (S[i + 2 * sal] - S[i + sal]).normalized()
        m = max(m, math.degrees(math.acos(max(-1.0, min(1.0, a.dot(b))))))
    return m


def tapetum(n=46):
    """curvas suaves: del cruce (parte inferior del esplenio) por encima y por la pared lateral del atrio y del asta posterior hasta el techo del asta inferior
    (prolongación temporal), siempre fuera de la cavidad ventricular y dentro de la sustancia blanca. Se descartan las que tengan un giro de más de 14° entre tramos de 2,4 mm (radio de curvatura < 10 mm: un gancho) o de más de 55° en 7 mm, o salgan de la sustancia blanca."""
    global VENT
    VR, VL = bvh(['n2984']), bvh(['n2985'])
    VENT = [VR, VL]
    RT = random.Random(2012)
    pts = [q for q in SEC if q[0] < 1631 and q[1] < -36]
    out = []; intentos = 0; mot = {'quiebro': 0, 'ventriculo': 0, 'cruce': 0, 'tortuosa': 0}; qs = []
    while len(out) < n and intentos < 900:
        intentos += 1
        y, z = RT.choice(pts); C = Vector((0, y, z))
        u = RT.uniform(0, 1)                   # reparte las fibras a lo ancho de la pared (y) y del techo (z)
        d = RT.uniform(2.6, 4.4)               # distancia a la pared del ventrículo (mm), dentro de la sustancia blanca
        A = sobre_ventriculo(VR, Vector((-17 + RT.uniform(-2 * JIT, 2 * JIT), 1633 + RT.uniform(-2 * JIT, 2 * JIT) - 5 * u, -43 + RT.uniform(-3 * JIT, 3 * JIT))), d)
        B = sobre_ventriculo(VR, Vector((-34 + RT.uniform(-1.5 * JIT, 1.5 * JIT), 1627 + RT.uniform(-3 * JIT, 3 * JIT) - 5 * u, -27 + RT.uniform(-3 * JIT, 3 * JIT))), d)
        Cc = sobre_ventriculo(VR, Vector((-37 + RT.uniform(-1.5 * JIT, 1.5 * JIT), 1616 + RT.uniform(-3 * JIT, 3 * JIT) - 3 * u, -10 + RT.uniform(-3 * JIT, 3 * JIT))), d)
        D = sobre_ventriculo(VR, Vector((-34 + RT.uniform(-1.5 * JIT, 1.5 * JIT), 1609 + RT.uniform(-2 * JIT, 2 * JIT) + 2 * u, 3 + RT.uniform(-2 * JIT, 3 * JIT))), d + 1.0)
        P = [C, Vector((-8, C.y + .5, C.z + 3)), A, B, Cc, D]
        R = alejar_de_ventriculo(remuestrear(P, 1.2), VR, SIG_TAP)
        R = afinar(R, MALL_CC)
        L = espejar(R, MALL_CC, amp=.6, rnd=RT)
        S = afinar(remuestrear(suavizar(list(reversed(R)) + L[1:], 2.2), PASO), MALL_CC)
        qm = quiebro_max(S); qs.append(qm)
        if os.environ.get('DBG_TAP') and len(qs) < 8: print('DBG', round(qm), len(S), [round(quiebro_max(S[i:i + 8]), 0) for i in range(0, len(S) - 8, 4)], [[round(c) for c in S[i]] for i in range(0, len(S), 8)])
        if qm > 55 or quiebro_max(S, 1) > 14: mot['quiebro'] += 1; continue
        if not all(fuera_de_ventriculo(p) for p in S): mot['ventriculo'] += 1; continue
        m = min(range(len(S)), key=lambda i: abs(S[i].x))
        a, b = S[m - 1] if S[m].x > 0 else S[m], S[m] if S[m].x > 0 else S[m + 1]
        q = a + (b - a) * ((0 - a.x) / ((b.x - a.x) or 1e-9))
        if not dentro(CC, q): mot['cruce'] += 1; continue
        ok = True
        for H in (S[:m + 1], S[m:]):
            ch = (H[0] - H[-1]).length
            if ch < 8 or longitud(H) / ch > 1.45: ok = False
        if ok: out.append(S)
        else: mot['tortuosa'] += 1
    print('motivos de descarte:', mot, 'quiebro mediano', round(sorted(qs)[len(qs) // 2], 1))
    print('tapetum:', len(out), 'fibras en', intentos, 'intentos; quiebro máximo', round(max(quiebro_max(S) for S in out), 1) if out else None, '°')
    return out


# ───────── comisuras ─────────
def seccion_malla(id_, n_aprox=2400):
    """puntos (y, z) del interior de la malla en x = 0 (rejilla de 0,25 mm)"""
    t = bvh([id_]); v = M[id_]['v']
    ys = [v[k + 1] for k in range(0, len(v), 3)]; zs = [v[k + 2] for k in range(0, len(v), 3)]
    pts = []
    y = min(ys)
    while y <= max(ys):
        z = min(zs)
        while z <= max(zs):
            if dentro(t, Vector((0.0, y, z))): pts.append((y, z))
            z += .25
        y += .25
    return pts


def generar_comisuras():
    AC, PC, HC = bvh(['n2977']), bvh(['n2999']), bvh(['n2978'])
    FRN = bvh(['n2979']), bvh(['n2980'])
    # ----- comisura anterior -----
    sec = seccion_malla('n2977')
    print('comisura anterior: sección', len(sec), 'puntos')
    mall = [WR, WL, AC, bvh(['n2974']), bvh(['n2975'])]   # en el atlas el haz cruza por la región del núcleo lentiforme (n2974/n2975), que no es sustancia blanca
    pts = [RND.choice(sec) for _ in range(300)]
    # porción anterior: hacia la base del lóbulo frontal (núcleos olfatorios, PRO p. 540)
    def d_a(y, z):
        via = [(-7, y - .8, z + 3.5), (-14 + RND.uniform(-1, 1), y - 3.5 + RND.uniform(-1, 1), z + 9 + RND.uniform(-1, 1))]
        return fibra(Vector((0, y, z)), Vector((-RND.uniform(.28, .5), -RND.uniform(.42, .64), RND.uniform(.62, .8))).normalized(), mall, tort=1.7, via=via)
    fa = tomar(34, pts, d_a)
    registrar('q6', 'ca_anterior', 'Comisura anterior: porción anterior (olfatoria)', 'Anterior commissure: anterior part (olfactory)', 'Commissura anterior, pars anterior', '#fbbf24', 'Comisura anterior (porción anterior)', 'Anterior commissure (anterior part)', fa, mall)
    # porción posterior: pasa lateral y por debajo del núcleo lentiforme y se abre hacia atrás y abajo por el lóbulo temporal (giros temporales medio e inferior, PRO p. 540); puntos de paso fijos + ondulación
    def d_p(y, z):
        u = RND.uniform(-1, .45)
        via = [(-10, y - .5, z - .5), (-20 + RND.uniform(-1, 1), y - 2 + RND.uniform(-.6, .6), z - 3.5 + RND.uniform(-1, 1)), (-30 + RND.uniform(-1, 1), y - 5.5 + RND.uniform(-.6, .6), z - 8 + RND.uniform(-1, 1)), (-40 + RND.uniform(-2, 2), 1613 + RND.uniform(-1.5, 1.5), 2 + 8 * u)]
        return fibra(Vector((0, y, z)), Vector((-.9, -.1, .42 * u)).normalized(), mall, tort=1.3, via=via)
    fp = tomar(70, pts, d_p)
    registrar('q7', 'ca_posterior', 'Comisura anterior: porción posterior (lóbulos temporales)', 'Anterior commissure: posterior part (temporal lobes)', 'Commissura anterior, pars posterior', '#f97316', 'Comisura anterior (porción posterior)', 'Anterior commissure (posterior part)', fp, mall)
    # ----- comisura posterior: cruza entre ±7 mm dentro de su malla -----
    sec = seccion_malla('n2999')
    print('comisura posterior: sección', len(sec), 'puntos')
    fb = []
    xs = [i / 2.0 for i in range(-12, 13)]
    for i in range(36):
        y, z = RND.choice(sec); h = RND.uniform(-.15, .25)
        S = [Vector((x, y + h * (1 - (x / 6.2) ** 2), z + .3 * math.sin(x / 6.2 * 2.0) * RND.uniform(.2, 1))) for x in xs]
        fb.append(afinar(remuestrear(suavizar(S, 1.4), 1.6), [PC]))
    registrar('q8', 'comisura_posterior', 'Comisura posterior (epitalámica)', 'Posterior commissure (epithalamic)', 'Commissura posterior', '#22d3ee', 'Comisura posterior', 'Posterior commissure', fb, [PC])
    # ----- comisura del fórnix (hipocámpica): láminas de la malla n2978 entre los pilares del fórnix -----
    v = M['n2978']['v']; P = [Vector((v[k], v[k + 1], v[k + 2])) for k in range(0, len(v), 3)]
    fb = []
    for i in range(60):
        zc = -30 + 13 * (i + RND.uniform(0, 1)) / 60.0
        s = [p for p in P if abs(p.z - zc) < 1.5]
        w = max(abs(p.x) for p in s) - 2.0
        if w < 4: continue
        yc = sum(p.y for p in s if abs(p.x) < 3) / max(1, sum(1 for p in s if abs(p.x) < 3))
        er = [p.y for p in s if p.x < -(w - 3)]; el = [p.y for p in s if p.x > (w - 3)]
        if not er or not el: continue
        y1, y2 = sum(er) / len(er), sum(el) / len(el)
        S = [Vector((x, yc + ((y1 if x < 0 else y2) - yc) * (abs(x) / w) ** 2, zc)) for x in [-w + 2 * w * j / 24.0 for j in range(25)]]
        fb.append(afinar(remuestrear(suavizar(S, 1.8), 1.8), [HC, FRN[0], FRN[1]]))
    registrar('q9', 'comisura_fornix', 'Comisura del fórnix (hipocámpica)', 'Fornical (hippocampal) commissure', 'Commissura fornicis', '#14b8a6', 'Comisura del fórnix', 'Fornical commissure', fb, [HC, FRN[0], FRN[1]])


generar_calloso()
generar_comisuras()

# ───────── escena y exportación ─────────
bpy.ops.wm.read_factory_settings(use_empty=True)
for p in PIEZAS:
    V, T, U = [], [], []
    for k, S in enumerate(FIB[p['id']]): tubo(S, V, T, U, k, len(FIB[p['id']]))
    me = bpy.data.meshes.new(p['id'])
    me.from_pydata([(q[0] / 1000, -q[2] / 1000, q[1] / 1000) for q in V], [], [tuple(f) for f in T])
    uv = me.uv_layers.new(name='UVMap')
    for i, l in enumerate(me.loops): uv.data[i].uv = U[l.vertex_index]
    me.update(); ob = bpy.data.objects.new(p['id'], me); bpy.context.collection.objects.link(ob)
    p['vertices'] = len(V); p['triangulos'] = len(T)
    # recorrido de cada fibra (para dibujos 2D y selección): ~1 de cada 4 puntos
    p['fibras'] = [[[round(q.x, 1), round(q.y, 1), round(q.z, 1)] for q in reducida(S)] for S in FIB[p['id']]]
datos = {'_doc': 'Fibras del cuerpo calloso y de las comisuras (tools/calloso/construir.py). piezas: ids q1… del catálogo; fibras: recorrido (mm del atlas) de derecha a izquierda; verif: prueba (a) de la especificación.',
         'piezas': PIEZAS, 'verif': VERIF, 'semilla': 1712, 'radio_mm': RAD, 'lados': NL}
os.makedirs(SAL, exist_ok=True)
bpy.ops.object.select_all(action='SELECT')
bpy.ops.export_scene.gltf(filepath=os.path.join(SAL, 'calloso.glb'), export_format='GLB', export_yup=True, export_apply=False, export_materials='NONE', export_normals=False,
                          export_draco_mesh_compression_enable=True, export_draco_mesh_compression_level=6, export_draco_position_quantization=14, export_texcoords=True, export_draco_texcoord_quantization=12)
json.dump(datos, open(os.path.join(SAL, 'calloso.json'), 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
print('FIN', {k: (v['fibras'], v['fuera_max_mm']) for k, v in VERIF.items()})
