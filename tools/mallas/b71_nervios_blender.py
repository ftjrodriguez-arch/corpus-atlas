"""B7.1 n.º 5 (Blender, modo fondo): tubos orgánicos de nervio sobre las mallas del hombre.

  blender -b --factory-startup --python tools/mallas/b71_nervios_blender.py -- entrada.json salida.json [vistas.json]

entrada.json = {mallas: carpeta de m_lr.*, tubos: [{id, pts:[[x,y,z]…] (puntos de paso en metros), r:[radio en cada punto de paso],
                fijos:[índices de puntos de paso que no se mueven], ignorar:[ids de mallas que este nervio puede tocar],
                lados:10, paso:0.002}], excluir:[ids que nunca son obstáculo], sistemas:[sistemas que son obstáculo]}
Hace tres cosas, en este orden:
  1. Traza una curva suave (Catmull-Rom centrípeta) por los puntos de paso y la muestrea cada «paso» metros.
  2. La relaja: cada muestra que queda a menos de radio + margen de una superficie (o dentro de ella, por la normal) se empuja a lo largo de la
     normal; un muelle la une a la curva original y un suavizado laplaciano quita los quiebros. Así el recorrido sigue las superficies por el hueco que haya
     sin atravesar nada.
  3. Construye el tubo (radio variable, marcos por transporte paralelo, extremos redondeados) y mide: profundidad máxima dentro de cada malla
     (paridad de rayos, una malla cada vez) y distancia mínima del eje a las mallas vecinas pedidas.
Con vistas.json (lista de {nombre, centro, tam, dir, ancho, alto, ids?}) además dibuja imágenes de control en Workbench."""
import bpy, bmesh, json, os, sys, math
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree

argv = sys.argv[sys.argv.index('--') + 1:]
ENT, SAL = argv[0], argv[1]
VISTAS = argv[2] if len(argv) > 2 else None
E = json.load(open(ENT, encoding='utf-8'))
MALLAS = E['mallas']
IDX = json.load(open(os.path.join(MALLAS, 'm_lr.json'), encoding='utf-8'))
BIN = np.fromfile(os.path.join(MALLAS, 'm_lr.bin'), dtype=np.uint8)
POR = {d['id']: d for d in IDX}
SIS = set(E.get('sistemas', ['oseo', 'muscular', 'arterial', 'venoso', 'respiratorio', 'digestivo', 'urinario', 'reproductor', 'endocrino']))
EXC = set(E.get('excluir', []))
BLANDOS = set(E.get('blandos', ['n3546', 'n3547', 'n3548', 'n3549', 'n3550']))   # pulmones: mallas gruesas que ya se solapan con corazón y vasos; holgura 0,2 mm
CB = 0.0002


ORI = {}


def malla(i):
    d = POR[i]; o = d['o']
    V = np.frombuffer(BIN[o:o + d['n'] * 12].tobytes(), dtype=np.float32).reshape(-1, 3).astype(float)
    F = np.frombuffer(BIN[o + d['n'] * 12:o + d['n'] * 12 + d['t'] * 12].tobytes(), dtype=np.uint32).reshape(-1, 3).astype(int)
    # Unas 440 mallas del atlas vienen con las caras al revés y varias están abiertas (corazón, tiroides): la normal no sirve para saber qué es «dentro».
    # Por eso los obstáculos se tratan por distancia SIN signo (una pared de 2·c de grosor que el camino no cruza) y solo los pulmones, cerrados, usan la normal.
    return V, F


def caja(i):
    V, _ = malla(i); return V.min(0), V.max(0)


CAJ = {}


def caja_c(i):
    if i not in CAJ: CAJ[i] = caja(i)
    return CAJ[i]


def catmull(P, paso):
    """Catmull-Rom centrípeta por los puntos P; devuelve muestras y, para cada una, su posición fraccionaria entre puntos de paso."""
    P = np.array(P, float)
    n = len(P)
    if n == 2:
        L = np.linalg.norm(P[1] - P[0]); k = max(2, int(round(L / paso)) + 1)
        t = np.linspace(0, 1, k)
        return P[0] + np.outer(t, P[1] - P[0]), t * 1.0
    Q = np.vstack([2 * P[0] - P[1], P, 2 * P[-1] - P[-2]])
    S, T = [], []
    for k in range(n - 1):
        p0, p1, p2, p3 = Q[k], Q[k + 1], Q[k + 2], Q[k + 3]
        t0 = 0.0
        t1 = t0 + max(np.linalg.norm(p1 - p0), 1e-9) ** 0.5
        t2 = t1 + max(np.linalg.norm(p2 - p1), 1e-9) ** 0.5
        t3 = t2 + max(np.linalg.norm(p3 - p2), 1e-9) ** 0.5
        L = np.linalg.norm(p2 - p1); m = max(2, int(round(L / paso)) + 1)
        for u in np.linspace(t1, t2, m, endpoint=(k == n - 2)):
            A1 = (t1 - u) / (t1 - t0) * p0 + (u - t0) / (t1 - t0) * p1
            A2 = (t2 - u) / (t2 - t1) * p1 + (u - t1) / (t2 - t1) * p2
            A3 = (t3 - u) / (t3 - t2) * p2 + (u - t2) / (t3 - t2) * p3
            B1 = (t2 - u) / (t2 - t0) * A1 + (u - t0) / (t2 - t0) * A2
            B2 = (t3 - u) / (t3 - t1) * A2 + (u - t1) / (t3 - t1) * A3
            S.append((t2 - u) / (t2 - t1) * B1 + (u - t1) / (t2 - t1) * B2)
            T.append(k + (u - t1) / (t2 - t1))
    return np.array(S), np.array(T)


def construir_bvh(ids):
    if not ids: return None, []
    """Un BVH con la unión de las mallas dadas; devuelve (bvh, dueño de cada triángulo)."""
    Vs, Fs, due, off = [], [], [], 0
    for i in ids:
        V, F = malla(i)
        Vs.append(V); Fs.append(F + off); due += [i] * len(F); off += len(V)
    V = np.vstack(Vs); F = np.vstack(Fs)
    return BVHTree.FromPolygons([Vector(v) for v in V.tolist()], F.tolist(), epsilon=0.0), due


def obstaculos(caja_min, caja_max, ignorar, blando=False):
    r = []
    for d in IDX:
        i = d['id']
        if d['sys'] not in SIS or i in EXC or i in ignorar: continue
        if (i in BLANDOS) != blando: continue
        a, b = caja_c(i)
        if np.any(b < caja_min) or np.any(a > caja_max): continue
        r.append(i)
    return r


class Obst:
    """Obstáculos de una zona. Cada malla tiene su propio BVH: así «dentro» se decide con la normal de la propia malla y no con la de la malla más cercana
    (el BVH de la unión se equivocaba donde dos mallas se solapan). Los blandos (pulmones) piden solo CB de holgura."""
    def __init__(self, ids, blandos):
        self.ids = list(ids) + list(blandos)
        self.blando = [False] * len(ids) + [True] * len(blandos)
        self.bv = [None] * len(self.ids)
        cj = [caja_c(i) for i in self.ids]
        self.lo = np.array([c[0] for c in cj]) if cj else np.zeros((0, 3))
        self.hi = np.array([c[1] for c in cj]) if cj else np.zeros((0, 3))

    def _bvh(self, k):
        if self.bv[k] is None:
            V, F = malla(self.ids[k])
            self.bv[k] = BVHTree.FromPolygons([Vector(v) for v in V.tolist()], F.tolist(), epsilon=0.0)
        return self.bv[k]

    def eval(self, p, c):
        """Para el punto p y la holgura c: lista (falta, k, loc, nor, sd) de las mallas que lo violan. Estrictas: distancia sin signo < c (sd = distancia).
        Blandas (pulmones, cerrados): con signo por su normal; violan si sd < CB."""
        pa = np.array(p)
        m = np.where(np.all(pa > self.lo - c - 0.001, axis=1) & np.all(pa < self.hi + c + 0.001, axis=1))[0]
        r = []
        for k in m:
            h = self._bvh(k).find_nearest(p)
            if h[0] is None: continue
            if self.blando[k]:
                sd = h[3] if (p - h[0]).dot(h[1]) >= 0 else -h[3]
                if sd < CB: r.append((CB - sd, k, h[0], h[1], sd))
            elif h[3] < c:
                r.append((c - h[3], k, h[0], h[1], h[3]))
        return r

    def peor(self, p):
        """(distancia sin signo, id) de la malla más cercana entre las vecinas."""
        pa = np.array(p)
        m = np.where(np.all(pa > self.lo - 0.004, axis=1) & np.all(pa < self.hi + 0.004, axis=1))[0]
        b = (1e9, None)
        for k in m:
            if self.blando[k]: continue
            h = self._bvh(k).find_nearest(p)
            if h[0] is not None and h[3] < b[0]: b = (h[3], self.ids[k])
        return b


def adherir(S, rad, ad, fijos_t, T):
    """Acerca el eje a la superficie de las mallas ad['ids'] (corazón) hasta dejar una holgura ad['gap'] m entre la pared del tubo y la superficie,
    en las muestras que ya están a menos de ad['alcance'] m (con un fundido en el borde); después se relaja contra todo y se suaviza."""
    bv = [BVHTree.FromPolygons([Vector(v) for v in malla(i)[0].tolist()], malla(i)[1].tolist(), epsilon=0.0) for i in ad['ids']]
    S = S.copy(); gap = ad['gap']; al = ad['alcance']
    libre = np.ones(len(S), bool); libre[0] = libre[-1] = False
    for ft in fijos_t: libre[np.argmin(np.abs(T - ft))] = False
    for j in range(len(S)):
        if not libre[j]: continue
        p = Vector(S[j]); best = None
        for b in bv:
            h = b.find_nearest(p)
            if h[0] is not None and (best is None or h[3] < best[3]): best = h
        if best is None: continue
        d = best[3]; want = rad[j] + gap
        if d <= want or d > al: continue
        w = min(1.0, (al - d) / (0.5 * al))
        S[j] = np.array(p + (best[0] - p).normalized() * (d - want) * w)
    return S


def relajar(S, T, rad, fijos_t, ob, margen=0.0003, it=240, muelle=0.06, lam=0.35, maxdev=0.012, paso=0.002):
    S0 = S.copy(); S = S.copy(); n = len(S)
    libre = np.ones(n, bool)
    libre[0] = libre[-1] = False
    for ft in fijos_t:
        libre[np.argmin(np.abs(T - ft))] = False
    peor = 0
    for k in range(it):
        mov = 0.0
        for j in range(n):
            if not libre[j]: continue
            p = Vector(S[j])
            v = ob.eval(p, rad[j] + margen)
            if not v: continue
            f, kk, loc, nor, sd = max(v, key=lambda a: a[0])
            if ob.blando[kk] and sd < 0:
                S[j] = np.array(loc + nor * CB); mov = max(mov, f)
            else:
                dv = p - loc
                dv = dv.normalized() if dv.length > 1e-7 else nor
                S[j] = np.array(p + dv * f * 0.8); mov = max(mov, f)
        L = S.copy()
        L[1:-1] = (S[:-2] + S[2:]) / 2
        S = np.where(libre[:, None], S + lam * (L - S) + muelle * (S0 - S), S)
        dv = S - S0; nd = np.linalg.norm(dv, axis=1)
        sob = (nd > maxdev) & libre
        S[sob] = S0[sob] + dv[sob] / nd[sob, None] * maxdev
        peor = mov
        if k > 30 and mov < 0.00005: break
    return S, peor


import heapq


def planear(P, c, ob, h=0.0012, pad=0.012, corr=0.010, peso_desv=0.08, cseg=None):
    """Busca por Dijkstra (26 vecinos) un camino por el hueco libre entre los puntos de paso P (n,3): cada vóxel de 1,2 mm cuesta más cuanto más cerca está
    de una superficie (o más dentro de ella, según su normal) que c, el radio del tubo más el margen. Solo se mira un pasillo de «corr» metros alrededor de
    la poligonal de partida. Devuelve la poligonal (un punto por vóxel) o None si no hay camino."""
    P = np.array(P, float)
    lo = P.min(0) - pad; hi = P.max(0) + pad
    dims = np.ceil((hi - lo) / h).astype(int) + 1
    nx, ny, nz = dims
    # pasillo: vóxeles a menos de «corr» de la poligonal (muestreada cada mm)
    q = [P[0]]
    for a, b in zip(P[:-1], P[1:]):
        k = max(2, int(np.linalg.norm(b - a) / 0.001))
        q += [a + (b - a) * t for t in np.linspace(0, 1, k)[1:]]
    q = np.array(q)
    cos = {}
    d_pol = {}
    rr = int(np.ceil(corr / h))
    nodos = {}
    for pt in q:
        ci = np.round((pt - lo) / h).astype(int)
        for dx in range(-rr, rr + 1):
            for dy in range(-rr, rr + 1):
                for dz in range(-rr, rr + 1):
                    if dx * dx + dy * dy + dz * dz > rr * rr: continue
                    k = (ci[0] + dx, ci[1] + dy, ci[2] + dz)
                    if 0 <= k[0] < nx and 0 <= k[1] < ny and 0 <= k[2] < nz:
                        dd = (dx * dx + dy * dy + dz * dz) ** 0.5 * h
                        if k not in d_pol or dd < d_pol[k]: d_pol[k] = dd
    cseg = cseg or {}
    cur = [c]
    def costo(k):
        cc_ = cur[0]
        if (cc_, k) in cos: return cos[(cc_, k)]
        p = Vector(lo + np.array(k) * h)
        w = 1.0
        for (falta, kk, loc, nor, sd) in ob.eval(p, cc_):
            if ob.blando[kk]: w = max(w, 1.0 + 6.0 * falta / 0.001)
            else: w = max(w, 1.0 + 300.0 * (falta / cc_) ** 2)
        w += peso_desv * d_pol[k] / 0.001
        cos[(cc_, k)] = w
        return w
    vec = [(i, j, k, (i * i + j * j + k * k) ** 0.5) for i in (-1, 0, 1) for j in (-1, 0, 1) for k in (-1, 0, 1) if (i, j, k) != (0, 0, 0)]
    def idx(pt):
        k = tuple(np.round((pt - lo) / h).astype(int))
        return k
    camino = []
    for si, (a, b) in enumerate(zip(P[:-1], P[1:])):
        cur[0] = cseg.get(si, c)
        s0, t0 = idx(a), idx(b)
        dist = {s0: 0.0}; prev = {}; cola = [(0.0, s0)]; hecho = set(); hallado = False
        while cola:
            dcur, u = heapq.heappop(cola)
            if u in hecho: continue
            hecho.add(u)
            if u == t0: hallado = True; break
            for (i, j, k, L) in vec:
                v = (u[0] + i, u[1] + j, u[2] + k)
                if v not in d_pol or v in hecho: continue
                nd = dcur + L * 0.5 * (costo(u) + costo(v)) + 0.0
                if nd < dist.get(v, 1e18):
                    dist[v] = nd; prev[v] = u; heapq.heappush(cola, (nd, v))
        if not hallado: return None
        seg = []; u = t0
        while u != s0:
            seg.append(u); u = prev[u]
        seg.append(s0); seg.reverse()
        camino += seg if not camino else seg[1:]
    pts = np.array([lo + np.array(k) * h for k in camino])
    pts[0] = P[0]; pts[-1] = P[-1]
    return pts


def remuestrear(S, paso):
    """Poligonal -> puntos equidistantes cada «paso» m (por longitud de arco)."""
    d = np.r_[0, np.cumsum(np.linalg.norm(np.diff(S, axis=0), axis=1))]
    n = max(2, int(round(d[-1] / paso)) + 1)
    t = np.linspace(0, d[-1], n)
    return np.c_[[np.interp(t, d, S[:, k]) for k in range(3)]].T


def suavizar(S, veces=6, fijos_idx=()):
    S = S.copy()
    for _ in range(veces):
        L = S.copy(); L[1:-1] = 0.25 * S[:-2] + 0.5 * S[1:-1] + 0.25 * S[2:]
        for f in fijos_idx: L[f] = S[f]
        L[0] = S[0]; L[-1] = S[-1]
        S = L
    return S


def tubo(S, rad, lados=10):
    n = len(S)
    Tg = np.zeros_like(S)
    Tg[1:-1] = S[2:] - S[:-2]; Tg[0] = S[1] - S[0]; Tg[-1] = S[-1] - S[-2]
    Tg /= np.linalg.norm(Tg, axis=1)[:, None]
    a = np.array([0, 0, 1.0]) if abs(Tg[0, 2]) < 0.9 else np.array([1.0, 0, 0])
    N = np.cross(Tg[0], a); N /= np.linalg.norm(N)
    V, F = [], []
    ang = np.linspace(0, 2 * math.pi, lados, endpoint=False)
    for j in range(n):
        if j:
            N = N - Tg[j] * N.dot(Tg[j])
            if np.linalg.norm(N) < 1e-6: N = np.cross(Tg[j], [0, 0, 1.0])
            N /= np.linalg.norm(N)
        B = np.cross(Tg[j], N)
        r = rad[j]
        if j == 0 or j == n - 1: r = r * 0.55
        for t in ang: V.append(S[j] + r * (math.cos(t) * N + math.sin(t) * B))
    for j in range(n - 1):
        for k in range(lados):
            a = j * lados + k; b = j * lados + (k + 1) % lados
            c = (j + 1) * lados + k; d = (j + 1) * lados + (k + 1) % lados
            F += [(a, b, d), (a, d, c)]
    c0 = len(V); V.append(S[0] - Tg[0] * rad[0] * 0.45)
    c1 = len(V); V.append(S[-1] + Tg[-1] * rad[-1] * 0.45)
    for k in range(lados):
        F.append((c0, (k + 1) % lados, k))
        F.append((c1, (n - 1) * lados + k, (n - 1) * lados + (k + 1) % lados))
    return np.array(V), np.array(F)


def cerrada(F):
    """True si la malla es (casi) cerrada: menos del 3 % de sus aristas están en una sola cara."""
    from collections import Counter
    c = Counter()
    for f in F.tolist():
        for u, w in ((f[0], f[1]), (f[1], f[2]), (f[2], f[0])): c[(min(u, w), max(u, w))] += 1
    n1 = sum(1 for v in c.values() if v == 1)
    return n1 < 0.03 * max(1, len(c))


def medir(V, F, S, rad, tub, vec_ids):
    """Penetración y vecinos. Para cada malla que roza el recorrido: solape = máx(radio − distancia del eje a la superficie) (cuánto asoma el tubo a la
    pared, si el eje queda fuera) y, en las mallas cerradas, si el eje cae dentro (paridad de rayos) la profundidad = radio + distancia. Pulmones: con signo."""
    out = {}
    cmin, cmax = S.min(0) - 0.006, S.max(0) + 0.006
    prof = {}
    ign = set(tub.get('ignorar', []))
    for d in IDX:
        i = d['id']
        if d['sys'] not in SIS or i in EXC or i in ign: continue
        a, b = caja_c(i)
        if np.any(b < cmin) or np.any(a > cmax): continue
        Vo, Fo = malla(i)
        bv = BVHTree.FromPolygons([Vector(v) for v in Vo.tolist()], Fo.tolist(), epsilon=0.0)
        cer = cerrada(Fo)
        dm = 0.0; cnt = 0; pw = None; kw = 0
        for j, pj in enumerate(S):
            p = Vector(pj)
            h = bv.find_nearest(p)
            if h[0] is None or h[3] > rad[j] + 0.001: continue
            dep = rad[j] - h[3]
            if i in BLANDOS:
                sg = (p - h[0]).dot(h[1])
                dep = rad[j] - sg      # con signo (pulmones cerrados, normal hacia fuera): dentro => radio + distancia
            elif cer:
                c = 0; o = p.copy(); dire = Vector((1, 0.0001, 0.0002))
                for _ in range(60):
                    r = bv.ray_cast(o, dire)
                    if r[0] is None: break
                    c += 1; o = r[0] + dire * 1e-6
                if c % 2 == 1: dep = rad[j] + h[3]
            if dep > 0.00005: cnt += 1
            if dep > dm: dm = dep; pw = pj; kw = j
        if cnt and dm > 0.0001:
            prof[i] = (round(dm * 1000, 3), cnt, round(kw / max(1, len(S) - 1), 2), [round(float(c), 4) for c in pw])
    out['dentro'] = {i: v for i, v in sorted(prof.items(), key=lambda kv: -kv[1][0])[:8]}
    out['prof_max_mm'] = max([v[0] for k, v in prof.items() if k not in BLANDOS] + [0])
    out['prof_blandos_mm'] = max([v[0] for k, v in prof.items() if k in BLANDOS] + [0])
    vec = {}
    for i in vec_ids:
        if i not in POR: continue
        Vo, Fo = malla(i)
        bv = BVHTree.FromPolygons([Vector(v) for v in Vo.tolist()], Fo.tolist(), epsilon=0.0)
        dmin = 1e9
        for p in S:
            h = bv.find_nearest(Vector(p))
            if h[0] is not None: dmin = min(dmin, h[3])
        vec[i] = round(dmin * 1000, 2)       # distancia eje-superficie en mm
    out['vecinos_mm'] = vec
    return out


def principal():
    res, med = {}, {}
    for t in E['tubos']:
        P = np.array(t['pts'], float)
        r_p = np.array(t['r'], float)
        S, T = catmull(P, t.get('paso', 0.002))
        rad = np.interp(T, np.arange(len(P)), r_p)
        cmin = np.minimum(S.min(0), P.min(0)) - 0.03; cmax = np.maximum(S.max(0), P.max(0)) + 0.03
        ob = obstaculos(cmin, cmax, set(t.get('ignorar', [])))
        OB = Obst(ob, [] if t.get('sin_pulmon') else obstaculos(cmin, cmax, set(t.get('ignorar', [])), True))   # sin_pulmon: el pulmón no empuja (su malla ya se solapa con el corazón)
        # los extremos libres (no en «fijos») se sacan de las superficies antes de planear
        fj = set(t.get('fijos', []))
        for ie in (0, len(P) - 1):
            if ie in fj: continue
            q = Vector(P[ie])
            for _ in range(40):
                v = OB.eval(q, r_p[ie] + 0.0003)
                if not v: break
                f, kk, loc, nor, sd = max(v, key=lambda a: a[0])
                dv = q - loc
                q = q + (dv.normalized() if dv.length > 1e-7 else nor) * f
            P[ie] = np.array(q)
        if t.get('planear', True):
            cc = t.get('radio_plan', float(np.mean(r_p)) + 0.0004)   # radio de paso para el plan (más fino que el tubo donde el hueco es mínimo)
            pl = planear(P, cc, OB, corr=t.get('corr', 0.010), peso_desv=t.get('peso', 0.08), h=t.get('h', 0.0012), pad=t.get('pad', 0.012), cseg=t.get('cseg'))
            if pl is not None:
                pl = remuestrear(suavizar(remuestrear(pl, 0.0012), t.get('suav', 8), ()), t.get('paso', 0.002))
                # los puntos de paso fijos no se mueven: el plan ya parte y llega a ellos
                Tn = np.interp(np.linspace(0, 1, len(pl)), np.linspace(0, 1, len(S)), T)
                S, T = pl, Tn
                fz = []
                for f in t.get('forzar', []):   # la curva pasa exactamente por estos puntos de paso (hueco mínimo entre dos estructuras)
                    jf = int(np.argmin(((S - P[f]) ** 2).sum(1)))
                    S[jf] = P[f]; T[jf] = f; fz.append(jf)
                    for dj in (1, 2, 3):
                        w_ = 0.5 ** dj
                        for jj in (jf - dj, jf + dj):
                            if 0 < jj < len(S) - 1: S[jj] = S[jj] * (1 - w_) + (S[jf] + (S[jj] - S[jf]) * 0.5) * w_
                rad = np.interp(T, np.arange(len(P)), r_p)
            else:
                print(t['id'], 'SIN CAMINO LIBRE: se relaja la curva de partida', flush=True)
        if t.get('adherir'):
            S = suavizar(adherir(S, rad, t['adherir'], t.get('fijos', []), T), 4, [int(np.argmin(np.abs(T - f))) for f in t.get('forzar', [])])
        S2, peor = relajar(S, T, rad, t.get('fijos', []), OB, maxdev=t.get('maxdev', t.get('corr', 0.010) + 0.002), paso=t.get('paso', 0.002),
                           it=t.get('it', 240))
        # diagnóstico: holgura del eje (distancia con signo a la unión de obstáculos) menos el radio
        hol = []
        for j, pj in enumerate(S2):
            sd, oid = OB.peor(Vector(pj))
            if oid is not None: hol.append((sd - rad[j], j, oid))
        hol.sort()
        V, F = tubo(S2, rad, t.get('lados', 10))
        m = medir(V, F, S2, rad, t, t.get('vecinos', []))
        if t.get('cerca'):
            bvs = [(i, BVHTree.FromPolygons([Vector(v) for v in malla(i)[0].tolist()], malla(i)[1].tolist(), epsilon=0.0)) for i in t['cerca']['ids']]
            gs = []
            for j, pj in enumerate(S2):
                dd = min((b.find_nearest(Vector(pj))[3], i) for i, b in bvs)
                gs.append(((dd[0] - rad[j]) * 1000, j, dd[1]))
            # tramo de contacto: desde la primera muestra a menos de 3 mm de la superficie del corazón hasta el final del tronco
            j0 = next((g[1] for g in gs if g[0] <= 3.0), None)
            tr = [g for g in gs if j0 is not None and g[1] >= j0]
            m['cerca_corazon'] = {'desde': round(j0 / max(1, len(S2) - 1), 2) if j0 is not None else None, 'n': len(tr),
                                  'min_mm': round(min([g[0] for g in tr] + [99]), 2), 'max_mm': round(max([g[0] for g in tr] + [-99]), 2),
                                  'media_mm': round(float(np.mean([g[0] for g in tr])), 2) if tr else None,
                                  'perfil': [(round(g[1] / max(1, len(S2) - 1), 2), round(g[0], 1), g[2]) for g in gs[::10]]}
        if t.get('fin'):
            m['fin_mm'] = {}
            for i in t['fin']:
                bb = BVHTree.FromPolygons([Vector(v) for v in malla(i)[0].tolist()], malla(i)[1].tolist(), epsilon=0.0)
                m['fin_mm'][i] = round((bb.find_nearest(Vector(S2[-1]))[3] - rad[-1]) * 1000, 2)
        m['peor_holgura'] = [(round(a * 1000, 2), round(j / max(1, len(S2) - 1), 2), o) for a, j, o in hol[:5]]
        m['muestras'] = len(S2); m['vertices'] = len(V); m['empuje_final_mm'] = round(peor * 1000, 3)
        m['desvio_max_mm'] = round(float(np.linalg.norm(S2 - S, axis=1).max()) * 1000, 2)
        m['longitud_mm'] = round(float(np.linalg.norm(np.diff(S2, axis=0), axis=1).sum()) * 1000, 1)
        res[t['id']] = {'p': V.ravel().tolist(), 'i': F.ravel().tolist(), 'eje': S2.tolist(), 'rad': rad.tolist()}
        med[t['id']] = m
        print(t['id'], m['vertices'], 'vért.', 'prof_max', m['prof_max_mm'], 'mm (pulmón', m['prof_blandos_mm'], ')', 'desvío', m['desvio_max_mm'], 'long', m['longitud_mm'], flush=True)
    json.dump({'tubos': res, 'medidas': med}, open(SAL, 'w'))
    print('B71N_OK')


COL = {'oseo': (0.85, 0.82, 0.7), 'muscular': (0.75, 0.25, 0.22), 'arterial': (0.9, 0.1, 0.1), 'venoso': (0.15, 0.25, 0.9),
       'respiratorio': (0.6, 0.8, 0.9), 'digestivo': (0.85, 0.6, 0.4), 'urinario': (0.6, 0.5, 0.2), 'endocrino': (0.9, 0.7, 0.2),
       'nervioso_periferico': (0.95, 0.9, 0.2), 'linfatico': (0.4, 0.8, 0.4), 'reproductor': (0.7, 0.4, 0.6), 'nervioso_central': (0.8, 0.8, 0.85)}


def vistas():
    S = json.load(open(SAL, encoding='utf-8'))['tubos']
    VV = json.load(open(VISTAS, encoding='utf-8'))
    sc = bpy.context.scene
    sc.render.engine = 'BLENDER_WORKBENCH'
    sc.display.shading.light = 'STUDIO'; sc.display.shading.color_type = 'OBJECT'
    sc.world = bpy.data.worlds.new('w'); sc.world.color = (0.12, 0.12, 0.14)
    cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); sc.collection.objects.link(cam); sc.camera = cam
    cam.data.type = 'ORTHO'
    bpy.context.scene.render.film_transparent = False
    for vw in VV:
        for o in list(bpy.data.objects):
            if o is not cam: bpy.data.objects.remove(o, do_unlink=True)
        c = np.array(vw['centro']); h = vw['tam'] / 2
        d = {'lat': (1, 0, 0), 'latI': (-1, 0, 0), 'ant': (0, 0, 1), 'post': (0, 0, -1), 'sup': (0, 1, 0)}[vw['dir']]
        up = (0, 1, 0) if vw['dir'] != 'sup' else (0, 0, -1)
        # sólo la mitad cercana: recorte opcional por plano
        for dd in IDX:
            i = dd['id']
            if dd['sys'] not in COL or dd['sys'] in ('linfatico',) or i in EXC: continue
            if vw.get('ids') is not None and i not in vw['ids'] and not (vw.get('sist') and dd['sys'] in vw['sist']): continue
            if vw.get('ids') is None and vw.get('sist') and dd['sys'] not in vw['sist']: continue
            a, b = caja_c(i)
            if np.any(b < c - h * 1.5) or np.any(a > c + h * 1.5): continue
            V, Fa = malla(i)
            if vw.get('cortar'):
                ax, val, lado = vw['cortar']
                keep = (V[Fa, ax].mean(1) * lado) < val * lado
                Fa = Fa[keep]
                if len(Fa) == 0: continue
            me = bpy.data.meshes.new(i); me.from_pydata(V.tolist(), [], Fa.tolist()); me.update()
            ob = bpy.data.objects.new(i, me); sc.collection.objects.link(ob)
            ob.color = (*COL[dd['sys']], 1) if not vw.get('mono') else (0.7, 0.7, 0.7, 1)
            for p in ob.data.polygons: p.use_smooth = False
        for nid, tb in S.items():
            if vw.get('nervios') and nid not in vw['nervios']: continue
            me = bpy.data.meshes.new(nid); me.from_pydata(np.array(tb['p']).reshape(-1, 3).tolist(), [], np.array(tb['i']).reshape(-1, 3).tolist()); me.update()
            ob = bpy.data.objects.new(nid, me); sc.collection.objects.link(ob); ob.color = (1, 1, 0.1, 1)
        cam.location = c + np.array(d) * 1.0
        f = -np.array(d, float); upw = np.array(up, float)
        rt = np.cross(f, upw); rt /= np.linalg.norm(rt); cu = np.cross(rt, f)
        from mathutils import Matrix
        M3 = Matrix(((rt[0], cu[0], -f[0]), (rt[1], cu[1], -f[1]), (rt[2], cu[2], -f[2])))
        cam.rotation_euler = M3.to_euler()
        cam.data.ortho_scale = vw['tam']
        cam.data.clip_start = 0.01; cam.data.clip_end = 5
        sc.render.resolution_x = vw.get('ancho', 1000); sc.render.resolution_y = vw.get('alto', 1000)
        sc.render.filepath = vw['salida']
        bpy.ops.render.render(write_still=True)
        print('vista', vw['nombre'])


if os.path.exists(ENT) and E.get('tubos') and not (VISTAS and E.get('solo_vistas')):
    principal()
if VISTAS:
    vistas()
