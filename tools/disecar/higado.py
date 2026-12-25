# Hígado y páncreas de «Disecar»: escenas «El hígado» y «El páncreas» (disecar/modelos/higado.glb). Lo microscópico está en higado_micro.py.
#   "X:/software/Blender 5.2/blender.exe" -b --factory-startup -P tools/disecar/higado.py -- <carpeta de trabajo> <etapa>…
# Etapas, por orden: ejes (vasos y vías: solo líneas), vasos (mallas de los vasos y la vesícula), higado (segmentos, lóbulos y ligamentos, con el hueco de esos vasos), pancreas, lobulillo, acino, glb.
# Del atlas (Z-Anatomy, CC BY-SA 4.0; tools/disecar/higado_piezas/atlas.npz) salen la forma del hígado, el reparto de los ocho segmentos, la vesícula, el páncreas, el estómago y el bazo.
# MODELADO PROPIO: los límites V-VIII / VI-VII, V / VIII, VI / VII y II / III, que se recolocan para que cada vena hepática corra entre dos segmentos; los árboles de la porta, la arteria, la vía biliar
# y las venas hepáticas; la cava, los ligamentos, los conductos y el duodeno. Todo sale de un mismo reparto del espacio: cada pieza lleva tallado el hueco de las que pasan por dentro.
import sys, os, json, math, time, numpy as np, bpy
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
if '--' not in sys.argv: sys.argv += ['--', '.']
from pulmones_util import *
import pulmones_util as U_
ARG = sys.argv[sys.argv.index('--') + 1:]; TR = ARG[0]; ET = ARG[1:]
g_ = lambda n: os.path.join(TR, n); LIN = {}
AT_ = np.load(os.path.join(RAIZ, 'tools/disecar/higado_piezas/atlas.npz'))
def atlas(k): return AT_[k + '.V'].astype(float), AT_[k + '.T'].astype(int)
def cierra(V, T):
    """tapa los agujeros de una malla abierta"""
    import bmesh
    bm = bmesh.new(); vs = [bm.verts.new(v) for v in V.tolist()]
    for t in T.tolist():
        try: bm.faces.new([vs[q] for q in t])
        except ValueError: pass
    bmesh.ops.holes_fill(bm, edges=[e for e in bm.edges if e.is_boundary], sides=0); bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:]); bmesh.ops.triangulate(bm, faces=bm.faces[:]); bm.verts.index_update(); V = np.array([v.co[:] for v in bm.verts]); T = np.array([[v.index for v in f.verts] for f in bm.faces]); bm.free(); return V, T
def guarda(e):
    np.savez(g_(e + '.npz'), filo_=np.array(sorted(U_.FILO), dtype='U20'), **{k + '.V': v.astype(f32) for k, (v, t) in PZ.items()}, **{k + '.T': t.astype(np.int32) for k, (v, t) in PZ.items()}); json.dump(LIN, open(g_(e + '.json'), 'w'), default=lambda o: o.tolist() if hasattr(o, 'tolist') else float(o)); PZ.clear(); U_.FILO.clear(); LIN.clear()
def pon_m(n, V, T, filo=False): PZ[n] = (np.asarray(V, float), np.asarray(T)); filo and U_.FILO.add(n); print('   ', n, len(T), flush=True)
def P(n, F, G, tris, suave=2): PZ[n] = M_(F, G, tris, suave); print('   ', n, len(PZ[n][1]), flush=True)
def suaviza(F, n):
    for _ in range(n):
        for q in range(3): a = np.moveaxis(F, q, 0); b = a.copy(); b[1:-1] = (a[:-2] + 2 * a[1:-1] + a[2:]) / 4; F = np.moveaxis(b, 0, q)
    return np.ascontiguousarray(F, f32)
def cur(P, paso=1.5, n=12): return remuestra(curva(P, n), paso)
Gh = rejilla([-122, 1084, -62], [100, 1266, 108], .8)
# ── ejes de los grandes vasos y de la vía biliar, en mm del atlas (x izquierda del cuerpo, y arriba, z delante); los comparten las dos escenas ──
CAVA = [(-10, 1040, 17, 9.5), (-10, 1080, 17, 9.8), (-10.5, 1120, 15.5, 10), (-11.5, 1150, 13.5, 10.2), (-12.5, 1172, 11, 10.4), (-13.5, 1200, 7.5, 10.5), (-13.5, 1228, 8, 10.5), (-13, 1248, 12, 10.5), (-13, 1266, 16, 10.5)]
PORTA = [(-3, 1112, 35, 6.6), (-5.5, 1124, 36.5, 6.5), (-11, 1140, 38.5, 6.4), (-17.5, 1156, 40.5, 6.2), (-23, 1168, 42, 6.)]
P_DER = [(-23, 1168, 42, 5.4), (-33, 1174.5, 41, 5.1), (-45, 1179, 38, 4.8)]
P_IZQ = [(-23, 1168, 42, 5.), (-12.5, 1174, 46, 4.7), (-2.5, 1178.5, 53, 4.5), (3.5, 1184, 62, 4.3), (4, 1189.5, 70, 3.6)]
VHD = [(-20, 1238, 12, 5.4), (-33, 1234, 10, 5.1), (-52, 1222, 14, 4.6), (-70, 1204, 22, 3.8), (-84, 1183, 32, 2.9), (-92, 1162, 42, 2.)]
VHT = [(-13, 1240, 14, 5.6), (-11.5, 1240.5, 25, 5.4), (-12, 1240.5, 33, 5.2)]
VHM = [(-12, 1240.5, 33, 4.7), (-21, 1237, 41, 4.4), (-30, 1225, 52, 4.), (-38, 1206, 61, 3.4), (-43, 1185, 66, 2.7), (-45, 1166, 69, 1.9)]
VHI = [(-12, 1240.5, 33, 4.5), (-1, 1239.5, 37, 4.2), (13, 1230, 44, 3.8), (28, 1217, 58, 3.1), (41, 1208, 71, 2.2)]
# arteria: propia, derecha (pasa entre la porta y el conducto hepático común) e izquierda; vía biliar: hepático común, derecho e izquierdo, por delante de la porta
A_PRO = [(-3, 1138, 47, 2.5), (-7, 1147, 48.5, 2.4), (-13, 1157, 50.5, 2.3)]
A_DER = [(-13, 1157, 50.5, 1.9), (-21, 1162, 51.5, 1.8), (-30, 1167.5, 50, 1.7), (-38, 1171, 47.5, 1.6), (-47, 1173, 44, 1.5)]
A_IZQ = [(-13, 1157, 50.5, 1.8), (-9, 1165, 54, 1.7), (-2, 1171.5, 59, 1.6), (6.5, 1178, 66.5, 1.5), (7.5, 1185, 74, 1.3)]
B_COL = [(-39.5, 1086, 24, 2.4), (-36, 1091, 24, 2.7), (-31, 1100, 23.5, 3.), (-27, 1112, 27, 3.1), (-24.5, 1124, 36, 3.2), (-24, 1134, 43.5, 3.2)]
B_HCO = [(-24, 1134, 43.5, 3.), (-26, 1146, 48.5, 2.9), (-28, 1158, 54.5, 2.8), (-28.5, 1170, 58.6, 2.6)]
B_DER = [(-28.5, 1170, 58.6, 2.1), (-34, 1178, 53, 2.), (-41, 1184.5, 47.5, 1.9), (-47, 1186.5, 43, 1.8)]
B_IZQ = [(-28.5, 1170, 58.6, 2.1), (-20, 1178.5, 57, 2.), (-9, 1184, 57.5, 1.9), (0, 1189.5, 65, 1.7), (3, 1195, 71, 1.5)]
# plano entre los sectores anterior y posterior derechos: pasa por la boca de la vena hepática derecha
PR0 = np.array([-23., 1235, 7]); PRn = nrm(np.cross(np.array([-27., 1180, 12]) - PR0, np.array([-112., 1195, 26]) - PR0)); PRn = PRn if PRn[2] < 0 else -PRn   # hacia el sector posterior
yH = lambda x, z: 1181 + .1 * (x + 30) + .05 * (z - 30)   # altura de la rama derecha de la porta
yS = lambda x, z: 1226.5 - .55 * (x - 8) - .4 * np.maximum(30 - z, 0)   # entre II y III
def campos():
    """forma del hígado, límites entre segmentos y vesícula, en la rejilla Gh; se guardan para no repetirlos"""
    f = g_('campos.npz')
    if os.path.exists(f): D = np.load(f); return {k: D[k] for k in D.files}
    G = Gh; o = {}; S = [suaviza(sdf(*cierra(*atlas('n%d' % k)), G, 24.), 2) for k in range(3507, 3515)]; L = sdf(*cierra(*atlas('n3515')), G, 26.); ves = sdf(*atlas('n3516'), G, 20.)
    X, Y, Z = G.X, G.Y, G.Z; der = np.minimum.reduce([S[3], S[4], S[5], S[7]]); izq = mn(S[0], S[1]); IV, I = S[2], S[6]
    q = lambda a, *b: suaviza((a - np.minimum.reduce(b)) * .5, 3); fI, fIV, fL, fR = q(I, der, izq, IV), q(IV, der, izq, I), q(izq, der, IV, I), q(der, izq, IV, I); bIL = suaviza((izq - IV) * .5, 3); bCL = suaviza((I - izq) * .5, 3)
    # la cava va por fuera, en su surco; el lóbulo caudado acaba por debajo de la boca de las venas hepáticas
    cav = tubos(G, segs(cur(CAVA)), 0, margen=14.); L = sX(L, .45 - cav, 1.2); L = sX(L, -(np.where(fI < 0, 1233 - Y, 9.) + 0.), .8)
    L_ini = L.copy()
    # hilio: surco transversal en el que se alojan la porta y sus dos ramas; se abre hacia abajo
    tr = [segs(cur([(x + dx, y + dy, z + dz, r + e) for x, y, z, r in H_])) for H_, e in ((P_DER[:2], 2.6), (P_IZQ[:4], 2.4)) for dx, dy, dz in ((0, 0, 0), (0, -5, -1.5), (0, -10, -3))]; hil = tubos(G, sum(tr, []), 3., margen=10.); L = sX(L, -hil, 2.5)
    # fisuras del ligamento redondo (entre III y IV) y del ligamento venoso (entre I y III), y fosa de la vesícula
    yl = np.interp(G.e[2], [54, 62, 70, 84, 95, 106], [1184, 1188, 1191, 1178, 1166, 1156])[None, None, :].astype(f32); red_ = sX(sX(np.abs(bIL) - 1.9, Y - yl - 1.5, 2.), mx(56 - Z, -14 - X), 2.); L = sX(L, -red_, 1.6)
    ven = sX(sX(np.abs(bCL) - 1.3, Z - 41, 2.), mx(Y - 1236, -14 - X), 2.); L = sX(L, -ven, 1.4); L = sX(L, .5 - ves, 1.).astype(f32)
    r_ = lambda a, *b: np.maximum.reduce([a, *b]).astype(f32); pr = (X - PR0[0]) * PRn[0] + (Y - PR0[1]) * PRn[1] + (Z - PR0[2]) * PRn[2]; h = Y - yH(X, Z); s_ = (Y - yS(X, Z)) / math.hypot(1, .55)
    seg = {'s1': fI, 's2': r_(fL, -s_), 's3': r_(fL, s_), 's4a': r_(fIV, 1196 - Y), 's4b': r_(fIV, Y - 1196), 's5': r_(fR, pr, h), 's8': r_(fR, pr, -h), 's6': r_(fR, -pr, h), 's7': r_(fR, -pr, -h)}
    
    # lóbulo cuadrado: la parte del segmento IV que da a la cara visceral. El corte con el lóbulo derecho nace en el mismo borde inferior, así por delante no asoma (Netter, lám. 277; Gray, p. 331)
    from mathutils.kdtree import KDTree
    q = np.argwhere((np.abs(L_ini) < .7) & (fIV < 7)); p_ = G.lo + q * G.h; n_ = grad(L_ini, G, p_, 2.4); H = rejilla([-54, 1120, 14], [24, 1216, 106], 2.); W = np.stack([H.X, H.Y, H.Z], -1).reshape(-1, 3).tolist(); vis_ = ((n_[:, 2] < -.12) | (n_[:, 1] < -.80)) & (p_[:, 1] < 1198); D_ = []   # lo que mira atrás por encima de 1198 es el surco de la cava, no la cara visceral
    for m in (vis_, ~vis_): a = p_[m][::2]; kd = KDTree(len(a)); [kd.insert(v, i) for i, v in enumerate(a.tolist())]; kd.balance(); D_.append(suaviza(np.array([kd.find(v)[2] for v in W], f32).reshape(tuple(H.n)), 2))
    cu = pasa(sX((D_[0] - D_[1]) * .6 + .6, D_[0] - 20., 5.).astype(f32), H, G); zl = np.interp(G.e[0], [-48, -23, -12.5, -2.5, 3.5, 8], [32, 36, 40, 47, 56, 60])[:, None, None]; cu = sX(sX(cu, G.Y - 1201, 8.), zl - G.Z, 3.).astype(f32); v_, q_ = red(cu, G); cu = sdf(v_, np.concatenate([q_[:, [0, 1, 2]], q_[:, [0, 2, 3]]]), G, 9.)   # con techo por debajo de la cara diafragmática, por detrás acaba en el porta hepatis, y en mm de verdad: si no, la holgura de la junta se abría en grieta
    lob = {'l_cau': fI, 'l_izq': fL, 'l_cua': r_(fIV, cu), 'l_der': mn(fR, r_(fIV, -cu))}
    o = {'L': L, 'ves': ves, 'cav': cav, 'bIL': bIL, 'bCL': bCL, 'pr': pr.astype(f32), **seg, **lob}; np.savez(f, **{k: v.astype(f32) for k, v in o.items()})
    for k in seg: print('   ', k, 'cm3', round(float(((L < 0) & (seg[k] < 0)).sum()) * G.h ** 3 / 1000, 1))
    print('    hígado cm3', round(float((L < 0).sum()) * G.h ** 3 / 1000, 1)); return o
def vasos_(quita=()):
    """la piel de los vasos ya mallados, sin las tapas por las que se unen sus trozos: (BVH, normales)"""
    from mathutils.bvhtree import BVHTree
    D = np.load(g_('vasos.npz')); M = {k[:-2]: (D[k].astype(float), D[k[:-2] + '.T'].astype(int)) for k in D.files if k.endswith('.V') and k[:-2] not in quita}
    for k, (V, T) in M.items():   # caras hacia fuera
        if np.einsum('ij,ij->i', V[T[:, 0]], np.cross(V[T[:, 1]], V[T[:, 2]])).sum() < 0: M[k] = (V, T[:, ::-1])
    return piel_(M)
def piel_(M):
    from mathutils.bvhtree import BVHTree
    B = {k: BVHTree.FromPolygons(V.tolist(), T.tolist()) for k, (V, T) in M.items()}; Vs, Ts, n = [], [], 0
    for k, (V, T) in M.items():
        c = V[T].mean(1); ok = np.ones(len(T), bool); fn = np.cross(V[T[:, 1]] - V[T[:, 0]], V[T[:, 2]] - V[T[:, 0]]); fn /= np.linalg.norm(fn, axis=1, keepdims=True) + 1e-12
        for j, (W, _) in M.items():
            if j == k: continue
            for i in np.where(((c > W.min(0) - .3) & (c < W.max(0) + .3)).all(1))[0]:
                h = B[j].find_nearest(c[i].tolist(), .3)
                if h[0] is not None and np.dot(h[1], fn[i]) < -.6: ok[i] = False
        Vs.append(V); Ts.append(T[ok] + n); n += len(V)
    return BVHTree.FromPolygons(np.vstack(Vs).tolist(), np.vstack(Ts).tolist())
def despega(V, T, B, hol=.12, it=12, tope=1.2):
    """aparta la malla de la piel B: ni vértices, ni aristas, ni centros a menos de «hol» mm ni por dentro. Al reducir, las cuerdas de la pared del hueco se metían en el vaso y el corte lo pintaba a jirones"""
    V = np.asarray(V, float).copy(); T = np.asarray(T); W = np.array([[1, 0, 0], [0, 1, 0], [0, 0, 1], [.5, .5, 0], [0, .5, .5], [.5, 0, .5], [1 / 3, 1 / 3, 1 / 3]]); act = np.arange(len(T)); n0 = None
    for _ in range(it):
        mv = np.zeros_like(V); mx_ = np.zeros(len(V)); mal = []
        for f in act:
            q = V[T[f]]; m = False
            for w in W:
                p = w @ q; h = B.find_nearest(p.tolist(), tope)
                if h[0] is None: continue
                d = p - np.array(h[0]); n = np.array(h[1]); s = d @ n; e = h[3]
                if abs(s) < .5 * e: continue   # el punto más cercano es una arista: signo dudoso
                d_ = e if s > 0 else -e
                if d_ >= hol: continue
                m = True; u = n * (hol + .02 - d_)
                for a, k in zip(T[f], w):
                    if k > 0:
                        g = u * min(1, k * 1.6); l = np.linalg.norm(g)
                        if l > mx_[a]: mx_[a] = l; mv[a] = g
            if m: mal.append(f)
        n0 = len(mal) if n0 is None else n0
        if not mal: break
        V += mv; v_ = np.zeros(len(V), bool); v_[mx_ > 0] = True; act = np.where(v_[T].any(1))[0]
    print('       despega: caras pegadas a un vaso', n0, '->', len(mal), flush=True); return V
def ladea(R, F, hol):
    """corre las ramas que rozan F (campo en Gh) hasta dejarlas a «hol» mm, sin soltarlas de su rama madre; R = [(nombre, línea, madre, nivel)]"""
    o = []
    for n, L, ma, *z in R:
        L = np.array(L, float)
        if ma is not None: M = o[ma][1]; b = M[np.linalg.norm(M[:, :3] - L[0, :3], axis=1).argmin(), :3]; k = min(6, len(L) - 1); L[:k + 1, :3] += (b - L[0, :3]) * np.linspace(1, 0, k + 1)[:, None]
        for _ in range(25):
            d = muestra(F, Gh, L[:, :3]) - L[:, 3] - hol; q = np.where(d < 0, d, 0); q[0] = 0
            if q.min() > -.03: break
            m = grad(F, Gh, L[:, :3]) * q[:, None] * .6; m[1:-1] = m[1:-1] * .5 + (m[:-2] + m[2:]) * .25; m[0] = 0; L[:, :3] -= m
        o.append((n, L, ma, *z))
    return o
def campo_(pre):
    w = Gh.lleno()
    for k, (v, t) in PZ.items():
        if k.startswith(pre): w = mn(w, sdf(v, t, Gh, 6.))
    return w
def sobre(L_, F, it=40):
    """lleva una cadena a la superficie F = 0"""
    L_ = L_.copy()
    for _ in range(it): d = muestra(F, Gh, L_[:, :3]); L_[1:-1, :3] -= (grad(F, Gh, L_[:, :3]) * d[:, None] * .6)[1:-1]; L_[1:-1, :3] = L_[1:-1, :3] * .7 + (L_[:-2, :3] + L_[2:, :3]) * .15
    return L_
class Arbol:
    """ramas = [(nombre, puntos (x, y, z, r), madre, nivel)]"""
    def __init__(s): s.R = []
    def mas(s, nom, L, madre=None, niv=0): s.R.append((nom, L, madre, niv)); return len(s.R) - 1
    def segs(s): return sum([segs(q[1]) for q in s.R], [])
def aparta(L, con, fijo=(1, 0), it=40, paso=1.2):
    """empuja dos veces, repartiendo de nuevo los puntos: si la línea salta por encima de un vaso, el hueco lo delata"""
    for _ in range(3): L = remuestra(empuja(L, con, Gh, fijo, None, it), paso)
    return L
def cabe(L, con, hol=.12, r0=.65):
    """adelgaza la rama donde no cabe entre sus vecinas"""
    m = np.minimum.reduce([muestra(F, Gh, L[:, :3]) - hol for F, h in con]); L = L.copy(); L[1:, 3] = np.clip(m, r0, L[:, 3])[1:]; L[1:-1, 3] = np.minimum(L[1:-1, 3], (L[:-2, 3] + L[1:-1, 3] + L[2:, 3]) / 3); return L
def esparce(p, sep, ya=None, n=99999):
    """puntos de p separados al menos «sep», por orden"""
    o = [] if ya is None else [*ya]; m = len(o)
    for q in p:
        if len(o) - m >= n: break
        if not o or (((np.array(o) - q) ** 2).sum(1) > sep * sep).all(): o.append(q)
    return np.array(o[m:]).reshape(-1, 3)
RT, MU = 1., 2.55   # radio de las puntas (mm) y exponente de Murray: el radio de una rama elevado a MU es la suma de los de sus hijas
def lejanos(p, sep, d0, n=999):
    """puntos de p de más lejos a más cerca de los ya puestos (d0 = distancia a la línea madre), hasta que quedan a menos de «sep»: primero las ramas largas y después las que rellenan"""
    d = d0.copy(); o = []
    while len(o) < n:
        i = int(d.argmax())
        if d[i] < sep: break
        o.append(p[i]); d = np.minimum(d, np.linalg.norm(p - p[i], axis=1))
    return np.array(o).reshape(-1, 3)
def brota(A, nom, raices, obj, con, niv=1, bf=.22, ka=.75, suelto=None, sem=1):
    """árbol vascular: cada punta de «obj» se une a la rama ya hecha que menos cuesta (largo de la rama nueva + bf · recorrido hasta la raíz + castigo del giro), así las ramas salen en ángulo agudo a favor de la corriente y unas de otras.
    El grosor sale de la ley de Murray (r^MU = suma de los de las hijas). «con» = [(campo, holgura)] lo que no se puede tocar; raices = [(nombre, rama madre, línea, desde qué punto se ramifica)]"""
    rg = np.random.default_rng(sem); K = []; tan = lambda L: (lambda t: t / (np.linalg.norm(t, axis=1, keepdims=True) + 1e-9))(np.gradient(L[:, :3], axis=0))
    lar = lambda L: np.r_[0, np.cumsum(np.linalg.norm(np.diff(L[:, :3], axis=0), axis=1))]
    for n_, ma, L, i0 in raices: K.append(dict(n=n_, L=L, t=tan(L), s=lar(L), i0=i0, ma=None, raiz=ma, g=0))
    hol = lambda L, C_: min(float((muestra(F, Gh, L[:, :3]) - L[:, 3] - h).min()) for F, h in C_); sin_ = 0
    for q in obj:
        P = np.vstack([k['L'][k['i0']:, :3] for k in K]); T = np.vstack([k['t'][k['i0']:] for k in K]); S = np.concatenate([k['s'][k['i0']:] for k in K]); I = np.concatenate([np.full(len(k['L']) - k['i0'], i) for i, k in enumerate(K)]); J = np.concatenate([np.arange(k['i0'], len(k['L'])) for k in K])
        v = q - P; d = np.linalg.norm(v, axis=1) + 1e-6; c = (v * T).sum(1) / d; co = d * (1 + ka * (1 - c)) + bf * (S + d) + np.where(c < .2, 40 * (.2 - c) + 6, 0); mj = None; vis = []
        for w in np.argsort(co)[:160]:
            if len(vis) >= 9: break
            if any(np.linalg.norm(P[w] - x) < 3.5 for x in vis): continue
            vis.append(P[w]); l = d[w]; b = P[w]; x = rg.normal(size=3); u = nrm(q - b); x = nrm(x - u * x.dot(u)) * l * .07; rn = .95
            L = remuestra(curva([(*b, rn), (*(b + nrm(u + T[w] * .8) * l * .3 + x * .4), rn), (*(b + u * l * .68 + T[w] * l * .07 + x), rn), (*q, rn)], 10), 1.2); L = aparta(L, con, it=14); e = L[min(4, len(L) - 2):]
            if I[w] < len(raices) and suelto is not None: h = min(hol(e, suelto), hol(L[int(len(L) * .55):], con))
            else: h = hol(e, con)
            rod = lar(L)[-1] / max(np.linalg.norm(q - b), 3); h = min(h, .3) - 2 * max(0, rod - 1.35)
            if mj is None or h > mj[0]: mj = (h, L, int(I[w]), int(J[w]))
            if h > .05: break
        if mj[0] < -.45: sin_ += 1; continue
        L = mj[1]; k = K[mj[2]]; K.append(dict(n=k['n'], L=L, t=tan(L), s=lar(L) + k['s'][mj[3]], i0=min(3, len(L) - 1), ma=mj[2], en=mj[3], raiz=None, g=k['g'] + 1))
    m = len(raices); cu = [np.ones(len(k['L'])) for k in K]
    for i in range(len(K) - 1, m - 1, -1): k = K[i]; cu[k['ma']][:k['en'] + 1] += cu[i][0]
    for i in range(m):   # la línea madre también se afina según lo que le queda por recoger
        L = K[i]['L']; t = RT * np.maximum(cu[i] - 1, 1) ** (1 / MU) * 1.2; w = np.clip(np.linspace(-.5, 1.4, len(L)), 0, 1); q = np.minimum(L[:, 3], L[:, 3] * (1 - w) + t * w)
        for _ in range(20): q[1:-1] = q[1:-1] * .5 + (q[:-2] + q[2:]) * .25
        L[:, 3] = np.minimum(L[:, 3], q)
    id_ = {i: K[i]['raiz'] for i in range(m)}
    for i in range(m, len(K)):
        k = K[i]; M = K[k['ma']]['L']; L = k['L']; b = M[min(k['en'], len(M) - 1)]; fin = k['en'] >= len(M) - 2; L[:, 3] = cu[i] ** (1 / MU) * RT
        w = np.clip(1 - np.arange(len(L)) / 9, 0, 1)[:, None]; L[:, :3] += (b[:3] - L[0, :3]) * w * w * (3 - 2 * w); L[:, 3] = np.minimum(L[:, 3], b[3] * (.98 if fin else .82))
        for _ in range(16): L[1:-1, 3] = L[1:-1, 3] * .5 + (L[:-2, 3] + L[2:, 3]) * .25
        n0 = len(L); L = empuja(L, con if k['ma'] >= m or suelto is None else suelto, Gh, (1, 0), None, 10); L = cabe(L, con if k['ma'] >= m or suelto is None else suelto, r0=.6); u = np.linspace(0, 1, len(L)); L[:, 3] = np.maximum(L[:, 3] * (1 - .3 * np.clip((u - .5) / .5, 0, 1)), .55); k['L'] = L; id_[i] = A.mas(k['n'], L, id_[k['ma']], niv + k['g'] - 1)
    print('     ', nom, 'puntas', len(K) - m, 'sin sitio', sin_, 'mayor nivel', max(k['g'] for k in K)); return A
def lado(L, V0, sep):
    """línea paralela a L, a «sep» mm de su pared por el lado que mira hacia V0"""
    t = np.gradient(L[:, :3], axis=0); t /= np.linalg.norm(t, axis=1, keepdims=True) + 1e-9; n = V0 - t * (t @ V0)[:, None]
    for _ in range(6): n[1:-1] = n[1:-1] * .5 + (n[:-2] + n[2:]) * .25
    n -= t * (n * t).sum(1, keepdims=True); n /= np.linalg.norm(n, axis=1, keepdims=True) + 1e-9; return L[:, :3] + n * (L[:, 3] + sep)[:, None]
VA_, VB_ = nrm([.5, -.5, .75]), nrm([-.55, .5, .7])   # la arteria va por delante y a la izquierda de la porta; el conducto, por delante y a la derecha (Gray, p. 337)
def acompana(Pt, con, V0, kr, r0, r1, hasta, nom, fijos={}, rcor=1.02):
    """árbol que sigue al de la porta (Pt) por un lado, hasta el nivel «hasta»"""
    A = Arbol(); eq = {}
    for i, (n, L, ma, niv) in enumerate(Pt.R):
        if niv > hasta or (ma is not None and ma not in eq): continue
        if i not in fijos and ma is not None:
            k = int((L[:, 3] > rcor).sum())
            if k < 7: continue
            L = L[:k]
        if i in fijos: eq[i] = A.mas(nom(n), aparta(cur(fijos[i]), con[:1] + con[2:], (1, 0)), eq.get(ma), niv); continue
        r = np.clip(L[:, 3] * kr, r0, r1); mj = None; t = nrm(L[-1, :3] - L[0, :3])
        for g in (0, 35, -35, 70, -70, 110, -110, 150):   # si por ese lado no cabe, se busca otro alrededor de la porta
            g = math.radians(g); V1 = V0 * math.cos(g) + np.cross(t, V0) * math.sin(g) + t * t.dot(V0) * (1 - math.cos(g)); Q = np.c_[lado(L, V1, r + .35), r]
            if ma is not None: e = A.R[eq[ma]][1]; e = e[np.linalg.norm(e[:, :3] - Q[0, :3], axis=1).argmin()]; Q[0, :3] = e[:3]; k = min(6, len(Q) - 1); w = np.linspace(1, 0, k + 1)[:, None]; Q[:k + 1, :3] = Q[:k + 1, :3] * (1 - w) + e[:3] * w; Q[0, 3] = min(e[3], Q[0, 3] * 1.1)
            Q = aparta(Q, con); q = min(float((muestra(F, Gh, Q[1:, :3]) - Q[1:, 3]).min()) for F, h in con)
            q = min(q, .3) - 2.5 * max(0, np.linalg.norm(np.diff(Q[:, :3], axis=0), axis=1).sum() / max(np.linalg.norm(Q[-1, :3] - Q[0, :3]), 4.) - 1.3)   # ni dar rodeos
            if mj is None or q > mj[0]: mj = (q, Q)
            if q > .1: break
        if mj[0] < -.6 and niv > 1 or ma is not None and i not in fijos and float(muestra(con[1][0], Gh, mj[1][8:, :3]).min(initial=9)) < .8: continue   # antes no se dibuja que asomar fuera del hígado
        Q = cabe(mj[1], con, .28, .5); eq[i] = A.mas(nom(n), Q, eq.get(ma), niv)
    return A
def afina(A):
    """las ramas que acaban se adelgazan hacia la punta"""
    ma = {q[2] for q in A.R}
    for i, q in enumerate(A.R):
        if i not in ma and q[3] > 0: u = np.linspace(0, 1, len(q[1])); q[1][:, 3] *= 1 - .25 * np.clip((u - .5) / .5, 0, 1); q[1][:, 3] = np.maximum(q[1][:, 3], .45)
def guarda_arbol(f, D): json.dump({k: [[n, np.asarray(L).round(3).tolist(), m, v] for n, L, m, v in A.R] for k, A in D.items()}, open(g_(f), 'w'))
def lee_arbol(f):
    o = {}
    for k, R in json.load(open(g_(f))).items(): A = Arbol(); A.R = [(n, np.array(L), m, v) for n, L, m, v in R]; o[k] = A
    return o
def e_ejes():
    C = campos(); G = Gh; L = C['L']; den = (-L).astype(f32); r = np.random.default_rng(4); idx = np.argwhere(L[::4, ::4, ::4] < -3.4) * 4; W = G.lo + idx * G.h + r.normal(size=(len(idx), 3)) * .8; val = lambda F: F[tuple(idx.T)]
    enS = {k: W[val(C[k]) < 0] for k in ('s1', 's2', 's3', 's4a', 's4b', 's5', 's6', 's7', 's8')}; print('   puntos', {k: len(v) for k, v in enS.items()})
    # venas hepáticas principales, sobre su límite
    lim = {'d': C['pr'], 'm': None}; fIV = mn(C['s4a'], C['s4b']); bm_ = suaviza((fIV - np.minimum.reduce([C[k] for k in ('s5', 's6', 's7', 's8')])) * .5, 2); y2 = ((G.Y - yS(G.X, G.Z)) / math.hypot(1, .55)).astype(f32)
    vhd, vhm, vhi, vht = cur(VHD), cur(VHM), cur(VHI), cur(VHT)
    for V_, F, i0 in ((vhd, C['pr'], 6), (vhm, bm_, 8), (vhi, y2, 14)):
        for _ in range(30): d = muestra(F, G, V_[:, :3]); w = np.clip((np.arange(len(V_)) - 2) / i0, 0, 1); V_[:, :3] -= grad(F, G, V_[:, :3]) * (d * w * .5)[:, None]; V_[1:-1, :3] = V_[1:-1, :3] * .7 + (V_[:-2, :3] + V_[2:, :3]) * .15
        print('   vena hepática: distancia máxima a su límite', round(float(np.abs(muestra(F, G, V_[i0 + 2:, :3])).max()), 2), 'dentro del hígado', round(float(muestra(den, G, V_[i0:, :3]).min()), 1))
    HV = Arbol(); it = HV.mas('vh_med', vht); im = HV.mas('vh_med', vhm, it); ii = HV.mas('vh_izq', vhi, it); id_ = HV.mas('vh_der', vhd); fH = tubos(G, HV.segs(), 0)
    # porta: un tronco por segmento, que se ramifica solo dentro de él
    PO = Arbol(); t0 = PO.mas('p_tro', cur(PORTA)); td = PO.mas('p_der', cur(P_DER), t0); ti = PO.mas('p_izq', cur(P_IZQ), t0); LD, LI_ = PO.R[td][1], PO.R[ti][1]; con = [(fH, 2.6), (den, 2.2), (C['cav'], 1.5), (C['ves'], 2.)]
    en = lambda L_, p: int(np.linalg.norm(L_[:, :3] - np.array(p, float), axis=1).argmin()); hondo = lambda q: muestra(den, G, q)
    def metas(q, sep, F, L_):   # puntas: a 3-9 mm de la superficie del hígado o cerca del límite del territorio
        q = q[r.permutation(len(q))[:9000]]; return lejanos(q, sep, np.linalg.norm(q[:, None] - L_[None, ::2, :3], axis=2).min(1))
    def rama(nom, ma, p0, d0, r0, pts, sg, k=.6, sep=18.5):   # tronco de la rama: del padre hacia el centro de su territorio
        c = pts.mean(0); L_ = remuestra(curva([(*p0, r0), (*(p0 + nrm(d0) * np.linalg.norm(c - p0) * .22), r0 * .97), (*(p0 + (c - p0) * k), r0 * .9)], 12), 1.2); L_ = cabe(aparta(L_, [con[0], (den, 5.2), *con[2:]]), [con[0], *con[2:]]);   # el tronco, más hondo: a su lado van la arteria y el conducto
        i = PO.mas(nom, L_, ma, 1); F = np.maximum.reduce([C[q] for q in sg]) if len(sg) == 1 else mn(C[sg[0]], C[sg[1]])
        q = pts[r.permutation(len(pts))[:9000]]; q = q[(muestra(fH, G, q) > 4) & (muestra(F, G, q) < -3)]; brota(PO, nom + ' ' + '/'.join(sg), [(nom, i, L_, int(len(L_) * .3))], metas(q, sep, F, L_), con + [((-F).astype(f32), 1.2)], 2, suelto=con, sem=len(PO.R)); return i
    e = LD[-1, :3]; an = PO.mas('p_der', empuja(cur([(*e, 4.2), (-53, 1181.5, 43, 4.), (-60, 1183.5, 49, 3.8)]), con, G, (1, 0)), td, 1); po = PO.mas('p_der', empuja(cur([(*e, 4.2), (-55, 1178, 30, 4.), (-65, 1177.5, 20, 3.8)]), con, G, (1, 0)), td, 1); ea, ep = PO.R[an][1][-1, :3], PO.R[po][1][-1, :3]
    rama('p_s8', an, ea, [-.5, .8, .2], 3.4, enS['s8'], ['s8']); rama('p_s5', an, ea, [-.4, -.7, .5], 3., enS['s5'], ['s5']); rama('p_s7', po, ep, [-.5, .6, -.5], 3.4, enS['s7'], ['s7']); rama('p_s6', po, ep, [-.6, -.7, -.1], 3.2, enS['s6'], ['s6'])
    q = LI_[en(LI_, (2, 1182, 59)), :3]; rama('p_s2', ti, q, [.8, .4, -.5], 2.7, enS['s2'], ['s2'], .6); q = LI_[-1, :3]; rama('p_s3', ti, q, [.8, .1, .5], 2.8, enS['s3'], ['s3']); q = LI_[en(LI_, (4, 1188, 68)), :3]; rama('p_s4', ti, q, [-.6, .7, .2], 2.5, enS['s4a'], ['s4a']); rama('p_s4', ti, q, [-.8, .1, .4], 2.5, enS['s4b'], ['s4b'], .5, 15.); q = LI_[en(LI_, (-12, 1174, 46)), :3]; rama('p_s1', ti, q, [0, .5, -.9], 1.7, enS['s1'], ['s1'], .5, 11.)
    fP = tubos(G, PO.segs(), 0); AR = Arbol()
    # arteria: tronco propio, por delante y a la izquierda de la porta; después acompaña a cada rama
    def fuera(PT, V0, kr, r0, r1, obst, nom, fij):
        A = acompana(PT, [(fP, .42), (den, .9), (C['ves'], .6), *obst], V0, kr, r0, r1, 3, nom, fij); return A
    v = np.array([.15, -.75, .65]); t = np.gradient(LI_[:, :3], axis=0); t /= np.linalg.norm(t, axis=1, keepdims=True); n = v - t * (t @ v)[:, None]; n /= np.linalg.norm(n, axis=1, keepdims=True); q = LI_[:, :3] + n * (LI_[:, 3] + 2.1)[:, None]; m = len(q) - 1
    AI = [A_PRO[-1][:3] + (1.8,)] + [(*q[int(u * m)], r_) for u, r_ in ((.36, 1.7), (.52, 1.6), (.68, 1.5), (.84, 1.4), (1., 1.3))]   # la izquierda, por delante y por debajo de la porta izquierda
    AR = fuera(PO, VA_, .42, .75, 2., [(fH, .55), (C['cav'], .8)], lambda n: {'p_tro': 'a_pro', 'p_der': 'a_der', 'p_izq': 'a_izq', **{'p_s%d' % k: 'a_der' for k in (5, 6, 7, 8)}, **{'p_s%d' % k: 'a_izq' for k in (1, 2, 3, 4)}}[n], {t0: A_PRO, td: A_DER, ti: AI})
    fA = tubos(G, AR.segs(), 0); VB = fuera(PO, VB_, .40, .7, 1.9, [(fH, .55), (fA, .42), (C['cav'], .8)], lambda n: {'p_tro': 'b_hco', 'p_der': 'b_der', 'p_izq': 'b_izq', **{'p_s%d' % k: 'b_der' for k in (5, 6, 7, 8)}, **{'p_s%d' % k: 'b_izq' for k in (1, 2, 3, 4)}}[n], {t0: B_HCO, td: B_DER, ti: B_IZQ})
    fB = tubos(G, VB.segs(), 0); conH = [(np.minimum.reduce([fP, fA, fB]), .7), (den, 2.), (C['cav'], 1.5), (C['ves'], 2.)]
    # ramas de las venas hepáticas: entre las de la porta, cada vena recoge lo que tiene más cerca a los dos lados de su límite
    vP = val(fP); libre = W[(vP > 2.6) & (val(C['s1']) > 0)]; mai = [('vh_der', id_, HV.R[id_][1], 7), ('vh_med', im, HV.R[im][1], 7), ('vh_izq', ii, HV.R[ii][1], 9)]
    d = np.stack([np.linalg.norm(libre[:, None] - m[2][None, ::3, :3], axis=2).min(1) for m in mai]); du = d.argmin(0); lab = lambda F: muestra(F, G, libre); izq_ = lab(C['bIL']) < 0; der_ = lab(bm_) > 0; du = np.where(izq_, 2, du); du = np.where(der_ & (du == 2), 1, du); du = np.where((lab(C['pr']) > 2) & der_, 0, du)
    for k, (nom, ma, M, i0) in enumerate(mai):
        g = libre[du == k]; g = g[muestra(fP, G, g) > 3.6]; brota(HV, nom, [(nom, ma, M, i0)], metas(g, 19., None, M), conH, 1, sem=k + 5)
    for A in (AR, VB): afina(A)
    print('   ramas: porta', len(PO.R), 'arteria', len(AR.R), 'bilis', len(VB.R), 'hepáticas', len(HV.R)); guarda_arbol('arboles.json', dict(po=PO, ar=AR, bi=VB, hv=HV))
    fV = tubos(G, HV.segs(), 0)
    for a, b, A_, F in (('porta', 'hepáticas', PO, fV), ('arteria', 'porta', AR, fP), ('arteria', 'hepáticas', AR, fV), ('bilis', 'porta', VB, fP), ('bilis', 'arteria', VB, fA), ('bilis', 'hepáticas', VB, fV)):
        q = np.vstack([x[1] for x in A_.R]); m = muestra(F, G, q[:, :3]) - q[:, 3]; print('   hueco', a, '-', b, 'mín', round(float(m.min()), 2), 'cruzan %', round(100 * float((m < -.05).mean()), 2), q[m.argmin(), :3].round().tolist())
    for k in range(1, 9):   # la porta, en su segmento
        q = [x[1] for x in PO.R if x[0] == 'p_s%d' % k]; q = np.vstack(q)[:, :3]; F = mn(C['s4a'], C['s4b']) if k == 4 else C['s%d' % k]; print('   porta del segmento', k, '% dentro', round(100 * float((muestra(F, G, q) < 0).mean()), 1))
CIST = [(-38.5, 1151.6, 37.5, 4.2), (-35.6, 1154, 37.3, 3.2), (-32.6, 1156.4, 37.3, 2.5), (-29.6, 1157.8, 38.2, 2.1), (-27.2, 1156.6, 40, 1.9), (-26.6, 1152.6, 42, 1.8), (-27.8, 1148, 43.6, 1.8), (-28.6, 1142, 45.3, 1.8), (-25.2, 1137.6, 45.4, 1.9)]
A_CIS = [(-31, 1168, 49.8, 1.), (-35, 1162.5, 48.5, .95), (-38, 1157, 47.5, .9), (-41, 1152.5, 50, .85), (-43, 1149, 55, .8)]
A_COM = [(17, 1144.5, 31, 2.8), (9, 1138.5, 38.5, 2.75), (2, 1135, 45, 2.65), (-3, 1138, 47, 2.5)]
L_RED = [(4.5, 1190, 71.5, 1.3), (5, 1186, 77, 1.6), (5, 1177, 85, 1.8), (4.4, 1166, 93, 1.9), (4.2, 1155, 98.5, 1.85), (4.6, 1143, 102, 1.6)]
L_VEN = [(-1, 1183.5, 46, 1.3), (5, 1189, 41, 1.5), (8, 1199, 34, 1.5), (8.5, 1212, 29, 1.5), (7, 1226, 26, 1.4), (1, 1236.5, 27, 1.3)]
def extras():
    """vasos y conductos sueltos que también horadan el hígado o pasan junto a él"""
    f = g_('extras.json')
    if os.path.exists(f): return {k: np.array(v) for k, v in json.load(open(f)).items()}
    C = campos(); D = lee_arbol('arboles.json'); fuera = (C['L']).astype(f32); fP = tubos(Gh, D['po'].segs(), 0); fA = tubos(Gh, D['ar'].segs(), 0); fB = tubos(Gh, D['bi'].segs(), 0)
    o = {'b_cis': cabe(aparta(cur(CIST, 1.), [(fP, .4), (fuera, .3), (fA, .3)], (1, 1), 40, 1.), [(fP, .1), (fA, .1)], r0=1.2)}; fC = tubos(Gh, segs(o['b_cis']), 0)
    d_ = D['ar'].R[1][1]; A_CIS[0] = (*d_[np.linalg.norm(d_[:, :3] - np.array(A_CIS[0][:3]), axis=1).argmin(), :3], 1.); o['a_cis'] = aparta(cur(A_CIS, .8), [(fP, .3), (fB, .3), (fC, .3), (fuera, .4), (C['ves'], .6)], (1, 0), 40, .8); o['a_com'] = aparta(cur(A_COM), [(fP, .4)], (1, 1)); o['a_com'][-1, :3] = D['ar'].R[0][1][0, :3]
    o['b_col'] = cur(B_COL); o['l_red'] = cur(L_RED); o['l_ven'] = cur(L_VEN); o['cava'] = cur(CAVA)
    for k in ('b_cis', 'a_cis', 'a_com'): print('   ', k, {n: round(float((muestra(F, Gh, o[k][2:-2, :3]) - o[k][2:-2, 3]).min()), 2) for n, F in (('porta', fP), ('arteria', fA), ('bilis', fB), ('hígado', fuera))})
    json.dump({k: v.round(3).tolist() for k, v in o.items()}, open(f, 'w')); return o
def cinta(p, n, h, esp=1.1, mete=.6):
    """lámina cerrada que sale de la superficie: p = borde pegado, n = dirección, h = altura en cada punto"""
    t = np.gradient(p, axis=0); t /= np.linalg.norm(t, axis=1, keepdims=True) + 1e-9; b = np.cross(t, n); b /= np.linalg.norm(b, axis=1, keepdims=True) + 1e-9; m = len(p); K = 9; V = []; e = esp / 2
    k = np.linspace(0, 1, K)
    for sg in (1, -1): V += [np.stack([p + n * (-mete + (h + mete) * q)[:, None] + b * (sg * e * math.sqrt(max(1 - (max(q - .8, 0) / .2) ** 2, .02))) for q in k], 1).reshape(-1, 3)]
    V = np.concatenate(V); T = []; N = m * K
    for i in range(m - 1):
        for j in range(K - 1): a, b_, c, d = i * K + j, i * K + j + 1, (i + 1) * K + j + 1, (i + 1) * K + j; T += [(a, b_, c), (a, c, d), (a + N, c + N, b_ + N), (a + N, d + N, c + N)]
        for j in (0, K - 1): a, d = i * K + j, (i + 1) * K + j; T += [(a, d, d + N), (a, d + N, a + N)] if j == 0 else [(a, d + N, d), (a, a + N, d + N)]
    for i in (0, m - 1):
        for j in range(K - 1): a, b_ = i * K + j, i * K + j + 1; T += [(a, a + N, b_ + N), (a, b_ + N, b_)] if i == 0 else [(a, b_ + N, a + N), (a, b_, b_ + N)]
    T = np.array(T); V = np.asarray(V); v = np.einsum('ij,ij->i', V[T[:, 0]], np.cross(V[T[:, 1]], V[T[:, 2]])).sum(); return V, T if v > 0 else T[:, ::-1]
def enpiel(pts, F, n=16, paso=2.):
    """camino sobre la superficie F = 0 que pasa cerca de los puntos dados, y su normal"""
    q = cur([(*x, 1.) for x in pts], paso)[:, :3]
    for _ in range(60): q -= grad(F, Gh, q, 1.6) * (np.clip(muestra(F, Gh, q), -4, 4) * .7)[:, None]; q[1:-1] = q[1:-1] * .8 + (q[:-2] + q[2:]) * .1
    for _ in range(6): q -= grad(F, Gh, q) * (muestra(F, Gh, q) * .8)[:, None]
    g = grad(F, Gh, q, 2.)
    for _ in range(12): g[1:-1] = g[1:-1] * .5 + (g[:-2] + g[2:]) * .25
    return q, g / np.linalg.norm(g, axis=1, keepdims=True)
# borde del área desnuda en la cara posterior (Netter, lám. 277): hoja superior y hoja inferior del ligamento coronario, que se juntan en el triangular derecho
COR_S = [(6, 1245, 36), (-4, 1247, 32), (-14, 1249, 27), (-26, 1252, 18), (-45, 1249, -10), (-66, 1236, -36), (-86, 1214, -40), (-98, 1192, -32)]
COR_I = [(-98, 1192, -32), (-86, 1181, -46), (-66, 1175, -52), (-47, 1174, -44), (-34, 1173, -20), (-26, 1172, 3)]
TRI_I = [(10, 1243, 36), (16, 1243, 28), (26, 1243, 20), (40, 1241, 14), (56, 1236, 14), (64, 1233, 17)]
def e_higado():
    C = campos(); X_ = extras(); D = lee_arbol('arboles.json'); L = C['L']; BV = vasos_(); DV = np.load(g_('vasos.npz')); MV = [(DV[k].astype(float), DV[k[:-2] + '.T'].astype(int)) for k in DV.files if k.endswith('.V')]; GRU = [(segs(X_['l_red']) + segs(X_['l_ven']), .1), (sum([segs(q[1] - np.array([0, 0, 0, .4])) for q in D['bi'].R if q[3] == 0], []) + segs(X_['b_cis'] - np.array([0, 0, 0, .4])), .5)]; HE = []   # los conductos grandes son huecos: el eje rellena su luz, que no es hígado
    def pieza(n, F, tris, h=.5, hol=.12):
        i = np.argwhere(mx(F, L) < 0); lo, hi = Gh.lo + i.min(0) * Gh.h - 3, Gh.lo + i.max(0) * Gh.h + 3; G = rejilla(lo, hi, h); U = mx(pasa(L, Gh, G), pasa(F, Gh, G) + hol); w = sdf(*FAL, G, 2.)
        for q, k_ in GRU: w = mn(w, tubos(G, q, k_, margen=1.5 + k_))
        for v, t in MV:   # el hueco de cada vaso, con la pared tal como quedó mallada
            if (v.max(0) > G.lo).all() and (v.min(0) < G.lo + G.n * G.h).all(): w = mn(w, sdf(v, t, G, 2.) - .15)
        U = sX(U, .3 - w, .3).astype(f32); P(n, U, G, tris)
        V, T = PZ[n]; vol = np.einsum('ij,ij->i', V[T[:, 0]], np.cross(V[T[:, 1]], V[T[:, 2]])).sum(); T = T if vol > 0 else T[:, ::-1]; V = despega(V, T, BV)
        if n == 'l_cua': V, T = sinmigas(V, T, trozo_mayor(V, T))   # sin la esquirla que queda junto a la fisura
        if n[:2] == 'l_':   # y tampoco se mete en los lóbulos ya hechos: comparten la superficie de unión
            from mathutils.bvhtree import BVHTree
            for v, t in HE:
                k = (v > V.min(0) - 1).all(1) & (v < V.max(0) + 1).all(1)
                if k.any(): V = despega(V, T, BVHTree.FromPolygons(v.tolist(), t.tolist()), .04, 14, 1.5)
            V = despega(V, T, BV, .06); HE.append((V, T))
        PZ[n] = (V, T); print('       cm3', round(float(np.einsum('ij,ij->i', V[T[:, 0]], np.cross(V[T[:, 1]], V[T[:, 2]])).sum() / 6000), 1))
    # ligamento falciforme: sigue el límite entre el lóbulo izquierdo y el segmento IV por delante y por arriba; su borde libre lleva el ligamento redondo
    c = np.array([5., 1205, 58]); pt = []
    for a in np.radians(np.arange(118, -36, -2.)):   # de atrás (arriba) hacia delante y abajo
        d = np.array([0, math.sin(a), math.cos(a)]); t = np.arange(4, 74, .4); q = c + d * t[:, None]
        for _ in range(6): q[:, 0] -= muestra(C['bIL'], Gh, q) * grad(C['bIL'], Gh, q)[:, 0]
        f = muestra(L, Gh, q); i = np.where(f < 0)[0]
        if len(i): pt.append(q[i[-1]])
    pt = np.array(pt)
    for _ in range(10): pt[1:-1] = pt[1:-1] * .5 + (pt[:-2] + pt[2:]) * .25
    lr = X_['l_red']; k = int(np.argmin(np.linalg.norm(pt[:, None] - lr[None, :, :3], axis=2).min(1))); j = int(np.linalg.norm(lr[:, :3] - pt[k], axis=1).argmin()); pt = pt[:k]
    # abajo, la inserción se acerca sin codo al ligamento redondo, que es el borde libre de la hoja (Netter, lám. 277; Gray, p. 331)
    c_ = np.r_[0, np.cumsum(np.linalg.norm(np.diff(pt, axis=0), axis=1))]; w = np.clip(1 - (c_[-1] - c_) / 42., 0, 1); w = w * w * (3 - 2 * w); pt[:, 0] = pt[:, 0] * (1 - w) + lr[j, 0] * w
    for _ in range(8): f = muestra(L, Gh, pt); g = grad(L, Gh, pt, 2.); g[:, 0] = 0; pt -= g * np.clip(f, -1.5, 1.5)[:, None] * .7; pt[1:-1] = pt[1:-1] * .5 + (pt[:-2] + pt[2:]) * .25
    fin = lr[j + 3:, :3] + np.array([0, .24, .97]) * 1.6; print('   falciforme: puntos', len(pt), pt[0].round(), pt[-1].round(), 'desemboca en', lr[j, :3].round())
    p = remuestra(np.vstack([np.c_[pt, np.ones(len(pt))], np.c_[fin, np.ones(len(fin))]]), 1.6)[:, :3]
    for _ in range(14): p[1:-1] = p[1:-1] * .5 + (p[:-2] + p[2:]) * .25
    m = len(p); g = grad(L, Gh, np.minimum(np.maximum(p, Gh.lo + 4), Gh.lo + (Gh.n - 6) * Gh.h), 2.); u = np.linspace(0, 1, m); nf = int(m * len(fin) * 1.2 / (len(fin) * 1.2 + len(pt) * 1.6)); g[-nf:] = nrm([0, .3, 1.])
    for _ in range(40): g[1:-1] = g[1:-1] * .5 + (g[:-2] + g[2:]) * .25
    g[:, 0] = 0; g /= np.linalg.norm(g, axis=1, keepdims=True); g[:, 0] = np.interp(u, [0, .15, .5, .8, 1], [0, -.2, -.55, -.45, -.1]) + .10 * np.sin(np.arange(m) * .19); g /= np.linalg.norm(g, axis=1, keepdims=True); al = np.interp(u, [0, .12, .35, .7, .9, 1], [4, 9, 16, 19, 12, 2.5]) + .7 * np.sin(np.arange(m) * .27); pon_m('g_fal', *cinta(p, g, al, .7, .3))
    G = rejilla([-4, 1118, 66], [14, 1196, 114], .35); P('g_red', mx(tubos(G, segs(lr), 0), .14 - tubos(G, sum([A.segs() for A in D.values()], []), 0)), G, 2600); G = rejilla([-6, 1178, 20], [14, 1242, 52], .35); P('g_ven', tubos(G, segs(X_['l_ven']), 0), G, 1800)
    FAL = PZ['g_fal']
    for k, t in (('s1', 12000), ('s2', 22000), ('s3', 22000), ('s4a', 24000), ('s4b', 18000), ('s5', 26000), ('s6', 26000), ('s7', 34000), ('s8', 34000)): pieza(k, C[k], t)
    pieza('l_cau', C['l_cau'], 9000); pieza('l_izq', C['l_izq'], 36000, .5, .06); pieza('l_cua', C['l_cua'], 14000, .5, .02)
    s_, n_ = enpiel(COR_S, L); i_, ni = enpiel(COR_I, L); a = np.vstack([s_, i_[1:]]); na = np.vstack([n_, ni[1:]]); ce = int(np.linalg.norm(a - a[len(s_) - 1], axis=1).argmin())
    for _ in range(10): a[1:-1] = a[1:-1] * .6 + (a[:-2] + a[2:]) * .2; na[1:-1] = na[1:-1] * .6 + (na[:-2] + na[2:]) * .2
    na /= np.linalg.norm(na, axis=1, keepdims=True); hh = np.full(len(a), 6.); hh += 5 * np.exp(-((np.arange(len(a)) - ce) / 5.) ** 2); w = 9; pon_m('g_corS', *cinta(a[:ce - w + 1], na[:ce - w + 1], hh[:ce - w + 1])); pon_m('g_triD', *cinta(a[ce - w:ce + w + 1], na[ce - w:ce + w + 1], hh[ce - w:ce + w + 1])); pon_m('g_corI', *cinta(a[ce + w:], na[ce + w:], hh[ce + w:]))
    t_, nt = enpiel(TRI_I, L); pon_m('g_triI', *cinta(t_, nt, np.interp(np.linspace(0, 1, len(t_)), [0, .5, .85, 1], [5, 7, 6, 1.2])))
    # área desnuda: la piel del hígado dentro de ese contorno, vista desde detrás
    lz = np.vstack([a[:, :2], [(-23, 1174), (-23, 1240), (-12, 1247)]]); G = rejilla([-106, 1166, -60], [2, 1258, 42], .6); x, y = [q[..., None] for q in np.meshgrid(G.e[0], G.e[1], indexing='ij')]; de = np.zeros(x.shape, bool); dm = np.full(x.shape, 99.)
    for q0, q1 in zip(lz, np.roll(lz, -1, 0)):
        cr = (q0[1] > y) != (q1[1] > y); de ^= cr & (x < (q1[0] - q0[0]) * (y - q0[1]) / (q1[1] - q0[1] + 1e-12) + q0[0]); e = q1 - q0; k = np.clip(((x - q0[0]) * e[0] + (y - q0[1]) * e[1]) / (e @ e + 1e-9), 0, 1); dm = mn(dm, np.hypot(x - q0[0] - e[0] * k, y - q0[1] - e[1] * k))
    dt = np.interp(G.Y, [1170, 1200, 1250], [20, 14, 34]); de = mx(mx(np.where(de, -dm, dm) + .8, G.Z - dt), 1.2 - pasa(C['cav'], Gh, G)).astype(f32)
    W = np.where((Gh.X > G.lo[0]) & (Gh.X < G.e[0][-1]) & (Gh.Y > G.lo[1]) & (Gh.Y < G.e[1][-1]) & (Gh.Z < G.e[2][-1]) & (Gh.Z > G.lo[2]), pasa(de, G, Gh), 9.).astype(f32)
    tapa = mx(W, -1.8 - L); pieza('g_des', mx(C['l_der'], tapa + .05), 10000, .5, .06); pieza('l_der', mx(C['l_der'], .05 - tapa), 110000, .5, .02)
    for k in [q for q in PZ if q in ('g_fal', 'g_corS', 'g_corI', 'g_triD', 'g_triI')]:   # las hojas se apoyan en la piel sin meterse: así no asoman por la tapa de un corte
        W, T = PZ[k]; W = W.copy()
        for _ in range(4): f = muestra(L, Gh, W); W += grad(L, Gh, W) * np.clip(.2 - f, 0, 2)[:, None]
        PZ[k] = (W, T)
    guarda('higado')
def monta(U, G, R, tris, mas=(), planos=()):
    """reparte un árbol entre sus piezas: cada punto es de la rama cuyo eje tiene más cerca (diferencia de campos), así los trozos casan en la unión y ninguno se mete en otro. mas = [(nombre, campo)]; planos = [(pieza de antes, pieza de después, punto, dirección, radio)]: ahí el corte es plano, a escuadra con el vaso; con solo dos nombres, la primera acaba en la superficie de la segunda"""
    E = {}
    for q in R: E.setdefault(q[0], []).extend(segs(q[1]))
    nom = list(E) + [n for n, _ in mas]; F = [tubos(G, E[n], 0) for n in E] + [f for _, f in mas]
    for a, b, *z in planos:
        if not z: i, j = nom.index(a), nom.index(b); F[i] = np.maximum(F[i], .1 - F[j]); continue   # la rama a acaba en la superficie del tubo b
        p, t, ra = z
        w = G.ventana(np.asarray(p) - ra, np.asarray(p) + ra); q = [G.X[w] - p[0], G.Y[w] - p[1], G.Z[w] - p[2]]; t = nrm(t); c = q[0] * t[0] + q[1] * t[1] + q[2] * t[2]; i, j = nom.index(a), nom.index(b); K = np.stack([f[w] for f in F]).argmin(0); m = ((K == i) | (K == j)) & (q[0] ** 2 + q[1] ** 2 + q[2] ** 2 < ra * ra); e = np.minimum(F[i][w], F[j][w]); F[i] = F[i].copy(); F[j] = F[j].copy(); F[i][w] = np.where(m, e + c, F[i][w]); F[j][w] = np.where(m, e - c, F[j][w])
    A = np.stack(F).argmin(0)
    for i, n in enumerate(nom):
        o = np.minimum.reduce([f for k, f in enumerate(F) if k != i]); w = np.argwhere((U < .5) & (A == i));
        if not len(w): print('    ! sin sitio', n); continue
        a = np.maximum(w.min(0) - 6, 0); b = np.minimum(w.max(0) + 7, G.n); z = tuple(slice(x, y) for x, y in zip(a, b)); H = rejilla(G.lo + a * G.h, G.lo + (b - 1) * G.h + G.h * .5, G.h); K = tuple(slice(0, min(x.stop - x.start, m)) for x, m in zip(z, H.n)); z = tuple(slice(x.start, x.start + k.stop) for x, k in zip(z, K))
        W = H.lleno(); W[K] = mx(U[z], (F[i][z] - o[z]) * .5 + .03); V, T = M_(W, H, 10 ** 9, 1); T_ = max(500, int(len(T) * tris)); PZ[n] = reduce_(V, T, T_) if len(T) > T_ else (V, T); print('   ', n, len(T), '->', len(PZ[n][1]), flush=True)
def e_vasos():
    D = lee_arbol('arboles.json'); X_ = extras(); C = campos(); h = .45; mr = lambda L4: (np.vstack(L4)[:, :3].min(0) - 5, np.vstack(L4)[:, :3].max(0) + 5)
    def tapon(U, G, L_):   # extremo plano, perpendicular al vaso
        for p, t, r in L_: q = [G.X - p[0], G.Y - p[1], G.Z - p[2]]; U = np.where(q[0] ** 2 + q[1] ** 2 + q[2] ** 2 < (r * 2.2) ** 2, mx(U, q[0] * t[0] + q[1] * t[1] + q[2] * t[2]), U).astype(f32)
        return U
    def arbol(R, tris, k=.8, fin=(), sinunir=None):
        G = rejilla(*mr([q[1] for q in R]), h); U = tubos(G, sum([segs(q[1]) for q in R], []), k); U = tapon(U, G, fin); U = unida(U, G, R[0][1][len(R[0][1]) // 2, :3]); return U, G
    ini = lambda L: (L[0, :3], nrm(L[0, :3] - L[3, :3]), L[0, 3]); fi_ = lambda L: (L[-1, :3], nrm(L[-1, :3] - L[-4, :3]), L[-1, 3])
    R = D['po'].R; U, G = arbol(R, 0, .8, [ini(R[0][1])]); monta(U, G, R, .2)
    # cava y venas hepáticas, un solo hueco continuo
    R = [('v_cava', X_['cava'], None, 0)] + [(q[0], q[1], 0 if q[2] is None else q[2] + 1, q[3]) for q in D['hv'].R]; k = (X_['cava'][:, 1] > 1120); R[0] = ('v_cava', X_['cava'][k], None, 0); U, G = arbol(R, 0, 1.2, [ini(R[0][1]), fi_(R[0][1])]); monta(U, G, R, .13)
    # arterias: hepática común → propia → derecha e izquierda; la cística sale de la derecha
    R = [('a_com', X_['a_com'], None, 0)] + [(q[0], q[1], 0 if q[2] is None else q[2] + 1, q[3]) for q in D['ar'].R] + [('a_cis', X_['a_cis'], 2, 1)]; R[2:-1] = ladea(R, campo_(('p_', 'vh', 'v_')), .32)[2:-1]; U, G = arbol(R, 0, .5, [ini(R[0][1])]); monta(U, G, R, .3)
    # vía biliar: tubos con luz fuera del hígado; la vesícula se une al conducto cístico
    ve = atlas('n3516'); hB = .4; R = ladea([(q[0], q[1], q[2], q[3]) for q in D['bi'].R], campo_(('p_', 'vh', 'v_', 'a_')), .32); hc = R[0][1]; co = X_['b_col']; co[-1, :3] = hc[0, :3]; ci = X_['b_cis']; ci[-1, :3] = hc[3, :3]
    lo, hi = mr([q[1] for q in R] + [co, ci]); lo = np.minimum(lo, ve[0].min(0) - 3); G = rejilla(lo, hi, hB); fu = tubos(G, sum([segs(q[1]) for q in R], []) + segs(co) + segs(ci), .7); H = rejilla(ve[0].min(0) - 4, ve[0].max(0) + 4, hB); vF = suaviza(sdf(*ve, H, 9.), 9); a0 = nrm([-.26, -.6, .76]); c0 = ve[0].mean(0); s_ = (ve[0] - c0) @ a0; b_ = s_.min() + .32 * (s_.max() - s_.min()); m_ = ve[0][np.abs(s_ - b_) < 2].mean(0); em = np.array([-33.4, 1155.9, 37.3]); sH = (H.X - c0[0]) * a0[0] + (H.Y - c0[1]) * a0[1] + (H.Z - c0[2]) * a0[2]; vF = np.where(sH < b_ + 2, sX(vF, cap(H.X, H.Y, H.Z, (*em, 2.4, *m_, 13.)).astype(f32), 3.), vF).astype(f32)   # el cuello se afina hasta el conducto cístico (Netter, lám. 280)
    w = tuple(slice(int(round(a)), int(round(a)) + n) for a, n in zip((H.lo - G.lo) / hB, H.n))
    VE = G.lleno(); w = tuple(slice(max(q.start, 0), min(q.stop, n)) for q, n in zip(w, G.n)); VE[w] = vF[tuple(slice(0, q.stop - q.start) for q in w)]; fu = sU(fu, VE, .9)
    de = lambda L_, e: segs(np.c_[L_[:, :3], np.maximum(L_[:, 3] - e, .3)]); luz = tubos(G, sum([de(q[1], 1.) for q in R if q[3] == 0], []) + de(co, 1.) + de(ci, .95), .5); luz = sU(luz, mx(VE + 1.6, 4.5 - np.sqrt((G.X + 35) ** 2 + (G.Y - 1154.5) ** 2 + (G.Z - 37.4) ** 2)), .8); luz = np.where(VE < 2, luz, luz); U = sX(fu, -luz, .15).astype(f32); U = tapon(U, G, [ini(co)])
    U = unida(U, G, co[len(co) // 2, :3] + np.array([co[len(co) // 2, 3] - .4, 0, 0]))
    c0, a0 = ve[0].mean(0), nrm([-.26, -.6, .76]); s_ = (ve[0] - c0) @ a0; s0, s1 = s_.min(), s_.max(); X = (G.X - c0[0]) * a0[0] + (G.Y - c0[1]) * a0[1] + (G.Z - c0[2]) * a0[2]; X = (X - s0) / (s1 - s0); lar = s1 - s0
    # fondo, cuerpo, infundíbulo y cuello: tramos del eje de la vesícula
    tr = [('ve_cul', -.5, .13), ('ve_inf', .13, .28), ('ve_cue', .26, .72), ('ve_fon', .72, 1.5)]; R = [('b_col', co)] + [(q[0], q[1]) for q in R] + [('b_cis', ci[5:])]; base_ = np.minimum(VE - .35, 9); k0 = int(np.linalg.norm(ci[:, :3] - np.array([-31.6, 1157, 37.5]), axis=1).argmin()); tg = lambda k: nrm(ci[k + 1, :3] - ci[k - 1, :3])
    monta(U, G, R, .33, [(n, base_ + 2 * mx(mx(a - X, X - b) * lar, 0)) for n, a, b in tr], [('ve_cul', 'b_cis', ci[k0, :3], tg(k0), 5.2), ('b_cis', 'b_hco')])
    # la arteria y la vía biliar pasan junto a la porta y las venas hepáticas sin meterse en ellas
    q = {k: v for k, v in PZ.items() if k[:2] in ('p_', 'vh', 'v_')}; B = piel_(q)
    for k in [k for k in PZ if k[:2] == 'a_']: PZ[k] = (despega(*PZ[k], B, .06), PZ[k][1])
    B = piel_({**q, **{k: v for k, v in PZ.items() if k[:2] == 'a_'}})
    for k in [k for k in PZ if k[:2] == 'b_']: PZ[k] = (despega(*PZ[k], B, .06), PZ[k][1])
    guarda('vasos')
# ── el páncreas: ejes propios de esta escena (mm del atlas) ──
DUO = [(-13, 1133, 51, 10.5), (-24, 1133.5, 48.5, 11), (-35, 1132.5, 39, 11.2), (-45, 1128, 27.5, 11.3), (-52, 1119.5, 19.5, 11.3), (-54.8, 1109, 17.5, 11.3), (-55, 1097, 17.3, 11.3), (-54.5, 1086, 18, 11.3), (-52.5, 1075, 21, 11.3), (-47, 1065, 26.5, 11.3), (-38, 1058.5, 32, 11.2), (-27, 1056, 36, 11), (-16, 1056.5, 39, 11), (-6, 1060.5, 41, 10.8), (1, 1068.5, 42, 10.6), (6.5, 1078, 42, 10.5), (13, 1086.5, 42, 10.4), (21, 1090.5, 41.5, 10.3), (29, 1088, 42, 10.2), (35, 1082, 43, 10.2)]
AOR = [(6, 1036, 20, 9.2), (7, 1080, 18, 9.2), (7.5, 1120, 13.5, 9.2), (8.5, 1150, 8.5, 9.2), (9.5, 1180, 1.5, 9.2), (10, 1200, -4, 9.2)]
VMS = [(-12, 1036, 47, 4.4), (-12, 1052, 56.5, 4.5), (-11.5, 1070, 59, 4.6), (-10, 1084, 56, 4.7), (-7, 1094, 48.5, 4.7), (-4, 1101.5, 39, 4.8), (-3.8, 1108.5, 29.5, 4.9), (-6, 1117, 23.5, 5.), (-9, 1126, 22.5, 5.2)]
POR = [(-9, 1126, 22.5, 5.4), (-11, 1136, 25, 5.7), (-14, 1147, 31, 5.8), (-18, 1157, 37.5, 5.9), (-22, 1167, 41.5, 5.9)]
VES = [(82, 1161, -7, 2.4), (74, 1153, -9, 2.7), (62, 1147, -9.5, 2.9), (48, 1143, -6, 3.), (34, 1139, .5, 3.1), (22, 1136, 13, 3.2), (12, 1134, 23.5, 3.3), (2, 1131, 25.5, 3.4), (-9, 1126, 22.5, 3.8)]
AMS = [(7.3, 1120.5, 20, 3.4), (6.6, 1115.5, 26.5, 3.3), (5.4, 1108, 31, 3.2), (4, 1100.5, 40, 3.2), (1.6, 1093, 52, 3.2), (-.5, 1083, 58.5, 3.2), (-1.6, 1068, 59.5, 3.1), (-2.2, 1052, 57, 3.), (-2.6, 1036, 48, 3.)]
CEL = [(8.4, 1147, 15, 3.6), (8.2, 1149.5, 23, 3.5), (7.8, 1151, 28.5, 3.3)]
HEP = [(7.8, 1151, 28.5, 2.7), (1, 1152, 35.5, 2.6), (-6, 1150, 42, 2.5), (-12, 1149.5, 45, 2.4), (-15, 1156, 47.5, 2.3), (-15.5, 1167, 51, 2.2)]
GDU = [(-12, 1149.5, 45, 1.9), (-15.5, 1146, 39.5, 1.8), (-18.5, 1139, 36.5, 1.7), (-20.5, 1130, 36, 1.7), (-22, 1121, 41, 1.6), (-23.5, 1112, 45.5, 1.5), (-26, 1100, 46.5, 1.2)]
AES = [(7.8, 1151, 28.5, 2.7), (15, 1152, 27.5, 2.6), (22, 1149.8, 23, 2.6), (29, 1152.5, 17, 2.5), (36, 1151, 11.5, 2.5), (43, 1154, 8, 2.4), (50, 1152, 5, 2.4), (57, 1155.5, 2, 2.3), (64, 1153.5, 0, 2.3), (71, 1157, -.5, 2.2), (77, 1161, -1.5, 2.1), (83, 1166, -3, 1.9)]
COL = [(-22.5, 1167, 53.5, 3.2), (-23.5, 1156, 46, 3.2), (-25, 1147, 35.5, 3.2), (-26, 1139, 24.5, 3.1), (-28, 1130, 16.5, 3.), (-31, 1119, 14, 2.9), (-34.5, 1107, 15.5, 2.8), (-38, 1096.5, 18, 2.5), (-42, 1088.5, 19.5, 1.9)]
WIR = [(68, 1144, 1, .7), (58, 1141.5, 2.5, .95), (46, 1139, 6.5, 1.1), (34, 1135, 16, 1.25), (22, 1132, 27, 1.35), (12, 1129, 34.5, 1.45), (2, 1126, 37.5, 1.5), (-9, 1122, 35.5, 1.55), (-18, 1114, 32, 1.6), (-26, 1104, 28.5, 1.65), (-33.5, 1095.5, 25, 1.7), (-39, 1090, 22, 1.7), (-42, 1088.5, 19.5, 1.6)]
SAN = [(-9, 1122, 35.5, 1.1), (-19, 1121, 32.5, 1.05), (-29, 1117, 29, 1.), (-38, 1111, 25.5, .95), (-43.8, 1107.5, 23, .85), (-46.6, 1107, 22.2, .7), (-50.4, 1106.6, 21, .6)]
AMP = [(-42, 1088.5, 19.5, 2.3), (-44.5, 1087.3, 19.2, 2.2), (-47, 1086.2, 18.9, 1.6), (-49.2, 1085.4, 18.6, .8), (-51.6, 1084.6, 18.4, .7)]
def e_pancreas():
    c = {k: cur(v, 1.2) for k, v in dict(duo=DUO, aor=AOR, vms=VMS, por=POR, ves=VES, ams=AMS, cel=CEL, hep=HEP, gdu=GDU, aes=AES, col=COL, wir=WIR, san=SAN, amp=AMP).items()}; h = .5; G = rejilla([-72, 1036, -30], [92, 1172, 72], h)
    pa0 = suaviza(sdf(*cierra(*atlas('n3520')), G, 6.), 1); duo = tubos(G, segs(c['duo']), .5); t_ = lambda k: tubos(G, segs(c[k]), .2)
    # nada se cruza: se aparta cada vaso de los que ya están y el páncreas lleva el surco de todos ellos
    fijo = {'duo': duo, 'aor': t_('aor')}
    def pon2(k, hol, con, ends=(1, 1)):
        L = c[k]
        for _ in range(3): L = remuestra(empuja(L, [(fijo[q], hol) for q in con], G, ends, None, 6), 1.2)
        c[k] = L; fijo[k] = t_(k)
    pon2('por', .4, ['aor', 'duo']); pon2('vms', .4, ['duo', 'aor']); pon2('ams', .35, ['duo', 'vms', 'por']); pon2('ves', .3, ['aor', 'ams', 'duo']); pon2('col', .4, ['por', 'duo']); fijo['cel'] = t_('cel'); pon2('hep', .3, ['por', 'col', 'duo']); pon2('gdu', .3, ['por', 'col', 'duo']); pon2('aes', .3, ['ves', 'por', 'aor'])
    c['ves'][-1, :3] = c['por'][0, :3]; c['vms'][-1, :3] = c['por'][0, :3]; c['gdu'][0, :3] = c['hep'][np.linalg.norm(c['hep'][:, :3] - c['gdu'][0, :3], axis=1).argmin(), :3]
    # conductos del páncreas, con sus ramitas a los dos lados
    den = (-pa0).astype(f32); R = [('q_wir', c['wir'])]; R2 = [('q_san', c['san'])]; r = np.random.default_rng(7); W = c['wir']; T = np.gradient(W[:, :3], axis=0)
    i, s = 4, 1
    while i < len(W) - 14:
        t = nrm(T[i]); a = r.uniform(0, 1); n = nrm(np.cross(t, [0, 0, 1.]) * s + r.normal(size=3) * .45 + t * -r.uniform(.45, 1.1)); p = W[i, :3]; l = float(np.clip(muestra(den, G, (p + n * 4)[None])[0] + 3., 2., 9)) * r.uniform(.6, 1.); q = p + n * l; x = r.normal(size=3) * .07 * l; g0 = r.uniform(.6, .85)
        L = cur([(*p, g0), (*(p + n * l * .4 - t * l * .08 + x), g0 * .92), (*q, .5)], .8); R.append(('q_wir', L))
        if l > 3.6: b = L[len(L) // 2, :3]; m = nrm(n + np.cross(n, t) * r.choice([-1, 1]) * .8 - t * .3); R.append(('q_wir', cur([(*b, .55), (*(b + (n + m) * l * .13), .52), (*(b + m * l * .45), .45)], .7)))
        i += int(r.integers(2, 5)); s = -s if r.uniform() < .8 else s
    f1 = np.minimum(tubos(G, sum([segs(q[1]) for q in R], []), .3), tubos(G, segs(c['amp']), .2)); f2 = t_('san'); con = np.minimum(f1, f2); vasos = np.minimum.reduce([fijo[k] for k in ('por', 'vms', 'ams', 'ves', 'aor', 'hep', 'gdu', 'aes', 'cel')])
    w4 = c['wir'].copy(); w4 = w4[8:-3]; w4[:, 3] += 2.1; pa0 = sU(pa0, tubos(G, segs(w4), .6), 3.5).astype(f32)   # el conducto va por dentro de la glándula hasta unirse al colédoco (Gray, p. 335): lleva tejido por todos los lados
    pa = mx(mx(pa0, .3 - duo), .3 - np.minimum(vasos, fijo['col'])); pa = unida(mx(pa, .35 - con), G, np.array([-28, 1112, 36.])); X, Y, Z = G.X, G.Y, G.Z
    # reparto: cabeza | cuello (delante de los vasos mesentéricos) | cuerpo | cola; el proceso uncinado es la parte baja que pasa por detrás
    ccl = X + 9.5 + (Y - 1122) * .25; cco = X - 7 + (Y - 1126) * .3; cca = X - 47 + (Y - 1140) * .35; unc = np.maximum((Y - 1103.5) + (X + 22) * .12, -(X + 25) - (1103 - Y) * .15)
    for n, F, t in (('q_cab', np.maximum(ccl, -unc), 26000), ('q_unc', unc, 11000), ('q_cll', np.maximum(np.maximum(-ccl, cco), -unc), 12000), ('q_cue', np.maximum(np.maximum(-cco, cca), -unc), 22000), ('q_col', np.maximum(-cca, -unc), 11000)): P(n, mx(pa, F + .05).astype(f32), G, t, 1)
    # duodeno: pared de 2 mm con pliegues circulares a partir de la porción descendente, abierto en los dos extremos
    D = c['duo']; s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(D[:, :3], axis=0), axis=1))]; Lz = D.copy(); pl = np.clip((s - 46) / 12, 0, 1); Lz[:, 3] = D[:, 3] - 2.1; lz = tubos(G, segs(Lz), .5)
    q = np.argwhere(np.abs(lz) < 2.5); pp = G.lo + q * h; from mathutils.kdtree import KDTree; Df = remuestra(D, .3); sf = np.r_[0, np.cumsum(np.linalg.norm(np.diff(Df[:, :3], axis=0), axis=1))]; kd = KDTree(len(Df)); [kd.insert(v[:3], i) for i, v in enumerate(Df.tolist())]; kd.balance(); u = sf[np.array([kd.find(v)[1] for v in pp.tolist()])]
    ang = np.arctan2(pp[:, 2] - 18, pp[:, 0] + 55); al = np.clip((u - 40) / 10, 0, 1) * 1.25 * np.clip(np.cos(u * 1.45 + .9 * np.sin(ang + u * .05)), 0, 1) ** 2; libre = np.minimum(np.linalg.norm(pp - np.array([-46, 1087, 19]), axis=1), np.linalg.norm(pp - np.array([-46, 1107, 22.3]), axis=1)); al *= np.clip((libre - 5) / 3, 0, 1); lz[tuple(q.T)] += al.astype(f32)
    pma = tubos(G, [(-43, 1087.9, 19.3, 3.6, -46.6, 1086.4, 18.95, 3.2), (-46.6, 1086.4, 18.95, 3.2, -48.4, 1085.7, 18.7, 2.3), (-46, 1088.6, 19, 1.9, -44.6, 1091.6, 19.1, 1.3)], 1.6); pme = tubos(G, [(-44, 1107.5, 23, 2.5, -47.8, 1106.9, 21.8, 1.9)], .5); lum = sX(sX(lz, -pma, .8), -pme, .6)
    pared = mx(mx(duo, -lum), .16 - np.minimum(con, fijo['col'])); pared = mx(pared, .12 - vasos)
    for L_ in (D, D[::-1]): t = nrm(L_[0, :3] - L_[3, :3]); v = (X - L_[0, 0]) * t[0] + (Y - L_[0, 1]) * t[1] + (Z - L_[0, 2]) * t[2]; e = (X - L_[0, 0]) ** 2 + (Y - L_[0, 1]) ** 2 + (Z - L_[0, 2]) ** 2; pared = np.where(e < 400, mx(pared, v), pared)
    pared = pared.astype(f32); zm = (pma - .1).astype(f32); zn = (pme - .1).astype(f32); luz_ = duo + 1.9
    P('d_pma', mx(mx(pared, zm), luz_ + .2), G, 2600, 1); P('d_pme', mx(mx(pared, zn), luz_ + .2), G, 1400, 1); pared = mx(pared, .05 - np.minimum(mx(zm, luz_ + .2), mx(zn, luz_ + .2)))
    cs = lambda a: (X - a[0]) * a[3] + (Y - a[1]) * a[4] + (Z - a[2]) * a[5]
    def corte_(k): p = D[k, :3]; t = nrm(D[k + 2, :3] - D[k - 2, :3]); return np.r_[p, t]
    k1, k2, k3 = [int(np.linalg.norm(D[:, :3] - np.array(q), axis=1).argmin()) for q in ((-49.5, 1124, 22.5), (-49, 1068, 25), (0, 1067, 42))]; F1, F2, F3 = [cs(corte_(k)) for k in (k1, k2, k3)]; alto = Y > 1100; dcha = X < -30
    r1 = np.where(alto & (X < 0), F1, 99.); r2 = np.where(alto & (X < 0), -F1, np.where(dcha, F2, 99.)); r3 = np.where(alto & (X < 0), 99., np.where(dcha, -F2, np.where(X < 40, F3, 99.))); r4 = np.where((X > -14) & ~(alto & (X < 0)), -F3, 99.)
    for n, F, t in (('d_sup', r1, 16000), ('d_des', r2, 34000), ('d_inf', r3, 24000), ('d_asc', r4, 18000)): P(n, mx(pared, (F + .05).astype(f32)), G, t, 1)
    # vasos
    ini = lambda L: (L[0, :3], nrm(L[0, :3] - L[3, :3]), L[0, 3]); fin = lambda L: (L[-1, :3], nrm(L[-1, :3] - L[-4, :3]), L[-1, 3])
    def tapa(U, L_):
        for p, t, r_ in L_: q = [X - p[0], Y - p[1], Z - p[2]]; U = np.where(q[0] ** 2 + q[1] ** 2 + q[2] ** 2 < (r_ * 2.2) ** 2, mx(U, q[0] * t[0] + q[1] * t[1] + q[2] * t[2]), U).astype(f32)
        return U
    Rv = [('x_por', c['por']), ('x_vms', c['vms']), ('x_ves', c['ves'])]; U = tapa(tubos(G, sum([segs(q[1]) for q in Rv], []), .8), [fin(c['por']), ini(c['vms'])]); monta(U, G, Rv, .22)
    Ra = [('x_aor', c['aor']), ('x_ams', c['ams']), ('x_cel', c['cel']), ('x_hep', c['hep']), ('x_aes', c['aes']), ('x_gdu', c['gdu'])]; U = tapa(tubos(G, sum([segs(q[1]) for q in Ra], []), .5), [ini(c['aor']), fin(c['aor']), fin(c['ams']), fin(c['hep'])]); U = mx(U, .1 - tubos(G, sum([segs(q[1]) for q in Rv], []), .8)); monta(U, G, Ra, .22)
    U = tapa(fijo['col'], [ini(c['col'])]); luz2 = c['col'].copy(); luz2[:, 3] = np.maximum(luz2[:, 3] - .95, .6); col = mx(U, -tubos(G, segs(luz2), .2)); P('x_bil', mx(mx(col, .1 - con), .1 - np.minimum(vasos, 9)), G, 14000, 1)
    H = rejilla([-52, 1080, 12], [-6, 1126, 40], .28); monta(tubos(H, segs(c['wir']) + segs(c['amp']) + segs(c['san']), .3), H, [('q_wir', c['wir']), ('q_amp', c['amp']), ('q_san', c['san'])], .4) if 0 else None
    H = rejilla([-52, 1078, -8], [74, 1154, 48], .32); F1_ = tubos(H, sum([segs(q[1]) for q in R], []) + segs(c['amp']) + segs(c['san']), .25); F1_ = mx(F1_, (-49.6 - H.X).astype(f32));   # no asoman fuera de la papila
    monta(F1_, H, R + [('q_amp', c['amp']), ('q_san', c['san'])], .32)
    # bazo: el del atlas, alisado, con el hueco de los vasos en el hilio y sin tocar la cola del páncreas
    V, T = cierra(*atlas('n2802')); B = rejilla(V.min(0) - 4, V.max(0) + 4, .8); F = suaviza(sdf(V, T, B, 8.), 5); F = sX(F, 1.2 - tubos(B, segs(c['ves']) + segs(c['aes']), .5), 1.); pb = pasa(pa0, G, B); de = (B.X < 91) & (B.Y > 1037); F = np.where(de, mx(F, .8 - pb), F); P('x_baz', F.astype(f32), B, 22000)
    json.dump({k: np.asarray(v).round(2).tolist() for k, v in c.items()}, open(g_('pancreas_ejes.json'), 'w')); guarda('pancreas')
def e_micro(n):
    import higado_micro as M; M.__dict__[n](PZ, LIN, P); json.dump(LIN, open(g_(n + '_ejes.json'), 'w'), default=lambda o: o.tolist() if hasattr(o, 'tolist') else float(o)); guarda(n)
def e_lobulillo(): e_micro('lobulillo')
def e_acino(): e_micro('acino')
def e_glb():
    bpy.ops.wm.read_factory_settings(use_empty=True); n = 0
    for e in ('higado', 'vasos', 'pancreas', 'lobulillo', 'acino'):
        f = g_(e + '.npz')
        if not os.path.exists(f): print('   falta', e); continue
        D = np.load(f); m = 0
        for k in sorted({q[:-2] for q in D.files if q.endswith('.V')}):
            V = D[k + '.V'].astype(float) * .001; T = D[k + '.T'].astype(int); vol = np.einsum('ij,ij->i', V[T[:, 0]], np.cross(V[T[:, 1]], V[T[:, 2]])).sum(); T = T if vol > 0 else T[:, ::-1]; m += len(T)
            me = bpy.data.meshes.new(k); me.from_pydata(np.stack([V[:, 0], -V[:, 2], V[:, 1]], 1).tolist(), [], T.tolist()); me.polygons.foreach_set('use_smooth', [True] * len(T)); me.validate(); me.update()
            if 'filo_' + k in D.files or e in ('higado', 'vasos', 'pancreas'): me.set_sharp_from_angle(angle=math.radians(52))
            bpy.context.scene.collection.objects.link(bpy.data.objects.new(k, me))
        n += m; print('   ', e, m, 'triángulos')
    SAL = os.path.join(RAIZ, 'disecar', 'modelos', 'higado.glb'); bpy.ops.export_scene.gltf(filepath=SAL, export_format='GLB', export_yup=True, export_apply=False, export_materials='NONE', export_draco_mesh_compression_enable=True, export_draco_mesh_compression_level=6, export_draco_position_quantization=14, export_draco_normal_quantization=8)
    # recorridos de las bolitas de «Funciona», en mm: del origen a cada punta
    r1 = lambda L, m=1: [[round(float(x), 1) for x in q[:3]] for q in [*L[:-1:m], L[-1]]]; o = {}; D = lee_arbol('arboles.json')
    for k, A in D.items():
        ma = {q[2] for q in A.R}; L = []
        for i, q in enumerate(A.R):
            if i in ma: continue
            P_ = q[1]; j = i
            while A.R[j][2] is not None: M = A.R[A.R[j][2]][1]; P_ = np.vstack([M[:max(1, int(np.linalg.norm(M[:, :3] - P_[0, :3], axis=1).argmin()))], P_]); j = A.R[j][2]
            L.append((q[0], P_))
        L.sort(key=lambda x: -len(x[1])); L = L[::max(1, len(L) // 44)][:44]; o[k] = [[a, r1(b, 3)] for a, b in L]
    X_ = extras(); o['ex'] = {k: r1(X_[k], 2) for k in ('cava', 'b_col', 'b_cis', 'a_com', 'a_cis')}
    for e in ('pancreas', 'lobulillo', 'acino'):
        f = g_(e + '_ejes.json')
        if os.path.exists(f): J = json.load(open(f)); o[e] = {k: r1(np.array(v), 2) if e == 'pancreas' else v for k, v in J.items()}
    f = SAL[:-4] + '_lin.json'; json.dump(o, open(f, 'w'), separators=(',', ':')); print('   ', n, 'triángulos', os.path.getsize(SAL), 'bytes;', os.path.getsize(f), 'bytes')
FN = {k[2:]: v for k, v in list(globals().items()) if k.startswith('e_')}
if __name__ == '__main__':
    os.makedirs(TR, exist_ok=True)
    for e in ET: t = time.time(); print('==', e, flush=True); FN[e](); print('   ', e, round(time.time() - t), 's', flush=True)
