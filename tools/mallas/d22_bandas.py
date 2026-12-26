"""D22 tobillo: bandas (retináculos) tensadas por fuera de lo que sujetan. Lo usa d22_tobillo.py (ahí, la anatomía y las fuentes).
Los obstáculos se pasan a una rejilla y se «cierran» con una esfera de radio RB que rueda por fuera: la superficie que queda es la de un tejido
tenso (puentea los huecos entre tendones y nunca pasa por dentro de uno). La banda se dibuja sobre esa superficie, a la holgura G, y se le da
grosor: fino en los bordes y nulo en las inserciones. Unidades: mm, marco del tobillo derecho (x medial, y arriba, z delante)."""
import numpy as np
from scipy import ndimage as nd
from scipy.sparse import coo_matrix
nrm = lambda v: v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-9)
suave = lambda t: (lambda t: t * t * (3 - 2 * t))(np.clip(t, 0, 1))

class Nivel:
    """distancia con signo a los obstáculos cerrados con la esfera de radio rb (positiva fuera)"""
    def __init__(s, mallas, lo, hi, rb, h=.4):
        s.lo, s.h = np.array(lo, float) + .0137, h; n = np.ceil((np.array(hi) - lo) / h).astype(int); m = np.zeros(n, bool)
        for P, I in mallas: s.rellena(m, P, I)
        fuera = nd.distance_transform_edt(~m) * h; dil = fuera < rb
        s.F = nd.gaussian_filter(np.where(dil, rb - nd.distance_transform_edt(dil) * h, rb + nd.distance_transform_edt(~dil) * h), .4 / h * 1.2); s.G = np.stack(np.gradient(s.F, h))
    def rellena(s, m, P, I):
        """interior por paridad de cruces a lo largo de x; además, la propia superficie (láminas abiertas)"""
        Q = (P - s.lo) / s.h; T = Q[I]; cr = np.zeros((m.shape[0] + 1,) + m.shape[1:], np.int16)
        for t in T:
            a, b = np.ceil(t[:, 1:].min(0)).astype(int), np.floor(t[:, 1:].max(0)).astype(int); a = np.maximum(a, 0); b = np.minimum(b, np.array(m.shape[1:]) - 1)
            if (b < a).any(): continue
            Y, Z = np.meshgrid(np.arange(a[0], b[0] + 1), np.arange(a[1], b[1] + 1), indexing='ij'); d1, d2 = t[1] - t[0], t[2] - t[0]; D = d1[1] * d2[2] - d1[2] * d2[1]
            if abs(D) < 1e-9: continue
            y, z = Y - t[0, 1], Z - t[0, 2]; u = (y * d2[2] - z * d2[1]) / D; v = (d1[1] * z - d1[2] * y) / D; k = (u >= 0) & (v >= 0) & (u + v <= 1)
            np.add.at(cr, (np.clip(np.ceil(t[0, 0] + u * d1[0] + v * d2[0])[k].astype(int), 0, m.shape[0]), Y[k], Z[k]), 1)
        m |= (np.cumsum(cr, axis=0)[:-1] % 2).astype(bool)
        rng = np.random.default_rng(0); A = np.linalg.norm(np.cross(T[:, 1] - T[:, 0], T[:, 2] - T[:, 0]), axis=1) / 2; k = rng.choice(len(T), int(A.sum() * 3) + 1, p=A / A.sum()); r = rng.random((len(k), 2)); f = r.sum(1) > 1; r[f] = 1 - r[f]
        q = np.round(T[k, 0] + (T[k, 1] - T[k, 0]) * r[:, :1] + (T[k, 2] - T[k, 0]) * r[:, 1:]).astype(int); q = q[((q >= 0) & (q < m.shape)).all(1)]; m[tuple(q.T)] = True
    def f(s, P): return nd.map_coordinates(s.F, ((P - s.lo) / s.h).T, order=1, mode='nearest')
    def n(s, P): c = ((P - s.lo) / s.h).T; return nrm(np.stack([nd.map_coordinates(g, c, order=1, mode='nearest') for g in s.G], 1))
    def pon(s, P, g):
        """lleva P al nivel g por la línea de máxima pendiente"""
        for _ in range(12): P = P + (np.clip(g - s.f(P), -2, 2))[:, None] * s.n(P)
        return P

def remuestrea(C, n):
    L = np.r_[0, np.linalg.norm(np.diff(C, axis=0), axis=1).cumsum()]; t = np.linspace(0, L[-1], n); return np.stack([np.interp(t, L, C[:, k]) for k in range(3)], 1)
def cinta(N, g, paso, ancho, ns, nu, it):
    """rejilla (nu, ns, 3) sobre el nivel g: eje por los puntos de paso, tensado it pasadas, y anchura (mm) interpolada a lo largo"""
    C = remuestrea(np.array(paso, float), ns); C = N.pon(C, g); C0 = C[[0, -1]]
    for _ in range(it): C[1:-1] = .5 * C[1:-1] + .25 * (C[:-2] + C[2:]); C = N.pon(C, g); C[[0, -1]] = C0
    C = N.pon(remuestrea(C, ns), g); W = np.interp(np.linspace(0, 1, ns), np.linspace(0, 1, len(ancho)), ancho); t = nrm(np.gradient(C, axis=0)); B = np.zeros((nu, ns, 3)); m = nu // 2; B[m] = C
    for sg in (1, -1):
        P = C; w = sg * nrm(np.cross(N.n(C), t))
        for k in range(1, m + 1): P = N.pon(P + w * (W / (nu - 1))[:, None], g); w = nrm(w - (w * N.n(P)).sum(1)[:, None] * N.n(P)); B[m + sg * k] = P
    return B
def malla_ref(I, n):
    """vecinos (matriz por filas que suman 1; en el borde, solo por el borde) y vértices del borde"""
    E = np.vstack([I[:, [0, 1]], I[:, [1, 2]], I[:, [2, 0]]]); k = np.sort(E, 1); u, c = np.unique(k, axis=0, return_counts=True); b = u[c == 1]; bor = np.zeros(n, bool); bor[b] = True
    s = u[~(bor[u].any(1))]; mix = u[bor[u].sum(1) == 1]; f = np.vstack([s, s[:, ::-1], np.array([[x, y] if not bor[x] else [y, x] for x, y in mix]).reshape(-1, 2), b, b[:, ::-1]])
    M = coo_matrix((np.ones(len(f)), (f[:, 0], f[:, 1])), shape=(n, n)).tocsr(); d = np.asarray(M.sum(1)).ravel(); return M.multiply(1 / np.maximum(d, 1)[:, None]).tocsr(), bor, b
def tensa(N, g, V, I, fijo, it, k=.5):
    M, _, _ = malla_ref(I, len(V)); V = V.copy()
    for _ in range(it): Q = N.pon(V + k * (M @ V - V), g); V = np.where(fijo[:, None], V, Q)
    return V
def grosor(N, V, I, ins, T, borde=2.5, hunde=.4):
    """cierra la lámina: cara interior V, exterior V + grosor. ins: distancia (mm) a la inserción de cada punto; en los 4 mm últimos baja al hueso y se afina"""
    from scipy.sparse.csgraph import dijkstra
    _, bor, b = malla_ref(I, len(V)); E = np.vstack([I[:, [0, 1]], I[:, [1, 2]], I[:, [2, 0]]]); L = np.linalg.norm(V[E[:, 0]] - V[E[:, 1]], axis=1)
    d = dijkstra(coo_matrix((L, (E[:, 0], E[:, 1])), shape=(len(V),) * 2).tocsr(), directed=False, indices=np.flatnonzero(bor), min_only=True); r = suave(ins / 4)
    n = N.n(V); t = T * (.3 + .7 * suave(d / borde)) * (.15 + .85 * r); A = V - n * (hunde * (1 - r))[:, None]; P = np.vstack([A, A + n * t[:, None]]); k = len(V)
    c = np.cross(V[I[:, 1]] - V[I[:, 0]], V[I[:, 2]] - V[I[:, 0]]); I = I if (c * n[I[:, 0]]).sum() > 0 else I[:, ::-1]                       # caras hacia fuera
    dirs = {(x, y) for t3 in I for x, y in ((t3[0], t3[1]), (t3[1], t3[2]), (t3[2], t3[0]))}; lat = []
    for x, y in b:
        if (x, y) not in dirs: x, y = y, x
        lat += [(x, y, y + k), (x, y + k, x + k)]
    F = np.vstack([I + k, I[:, ::-1], np.array(lat)])[:, [0, 1, 2]]
    e = np.sort(np.vstack([F[:, [0, 1]], F[:, [1, 2]], F[:, [2, 0]]]), 1); assert (np.unique(e, axis=0, return_counts=True)[1] == 2).all(), 'malla abierta'
    if np.einsum('ij,ij->i', P[F[:, 0]], np.cross(P[F[:, 1]], P[F[:, 2]])).sum() < 0: F = F[:, ::-1]
    return P, F
def tris(g):
    a, b, c, d = g[:-1, :-1].ravel(), g[:-1, 1:].ravel(), g[1:, 1:].ravel(), g[1:, :-1].ravel(); return np.vstack([np.stack([a, b, c], 1), np.stack([a, c, d], 1)])
def y_banda(N, g, A, C, j0, borde, T, it, redondea=14):
    """une la rama del pie C (n2, m2) al borde de la otra, A (nu, ns), en las columnas j0…; tensa el conjunto y le da grosor. redondea: columnas finales de C que se reparten por igual y se alisan, para que rodee la arista del abductor sin doblarse en ángulo"""
    (nu, ns), (n2, m2) = A.shape[:2], C.shape[:2]; ia = np.arange(nu * ns).reshape(nu, ns); ic = np.hstack([ia[borde, j0:j0 + n2][:, None], nu * ns + np.arange(n2 * (m2 - 1)).reshape(n2, m2 - 1)])
    V = np.vstack([A.reshape(-1, 3), C[:, 1:].reshape(-1, 3)]); t1, t2 = tris(ia), tris(ic) ; q = lambda t: np.cross(V[t[:, 1]] - V[t[:, 0]], V[t[:, 2]] - V[t[:, 0]]); nn = N.n(V)
    if (q(t1) * nn[t1[:, 0]]).sum() * (q(t2) * nn[t2[:, 0]]).sum() < 0: t2 = t2[:, ::-1]
    I = np.vstack([t1, t2]); fijo = np.zeros(len(V), bool); fijo[ia[:, [0, -1]]] = True; fijo[ic[:, -1]] = True; V = tensa(N, g, V, I, fijo, it); F = V[ic[:, -redondea:]]
    for _ in range(12):
        F = np.stack([remuestrea(r, redondea) for r in F])
        for _ in range(6): F[:, 1:-1] = .5 * F[:, 1:-1] + .25 * (F[:, :-2] + F[:, 2:])
        q = F[:, 1:-1].reshape(-1, 3); F[:, 1:-1] = (q + np.clip(.3 - N.f(q), 0, .5)[:, None] * N.n(q)).reshape(F[:, 1:-1].shape)
    V[ic[:, -redondea:]] = F
    ins = np.full(len(V), 99.); [ins.__setitem__(slice(None), np.minimum(ins, np.linalg.norm(V[:, None] - V[e][None], axis=2).min(1))) for e in (ia[:, 0], ia[:, -1], ic[:, -1])]
    return grosor(N, V, I, ins, T)
