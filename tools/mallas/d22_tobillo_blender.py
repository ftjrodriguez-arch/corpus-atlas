"""D22 tobillo (parte Blender): retináculo extensor inferior en Y, tensado sobre huesos y tendones. Lo lanza d22_tobillo.py (ahí, la anatomía y las
fuentes). Entrada: mallas en mm desde el centro talocrural (x medial, y arriba, z delante). Cada rama es una cinta de filas: cada fila es una
cuerda con los extremos fijos en su inserción que se acorta (alisado) y sale de los obstáculos (distancia con signo); después se le da grosor y
las puntas entran 0,4 mm en el hueso o en la aponeurosis para que no quede hueco. La rama del pie nace del borde de la otra: una sola malla cerrada."""
import bpy, bmesh, sys, json
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
ENT, SAL, K = sys.argv[sys.argv.index('--') + 1:][:3]; K = json.loads(K); Z = np.load(ENT)
CEN = np.array([2., 5, 5]); G, T = 0.5, 1.0   # holgura y grosor (mm), los de B3.5b
nrm = lambda v: v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-9)
def arbol(n):
    """árbol de la malla con las caras hacia fuera (cada parte conexa, por su volumen con signo)"""
    P, I = Z[n + '_P'], Z[n + '_I'].copy(); u, inv = np.unique(P.round(3), axis=0, return_inverse=True); J = inv.ravel()[I]; et = np.arange(len(u))
    while True:
        m = et[J].min(1); e2 = et.copy(); np.minimum.at(e2, J.ravel(), np.repeat(m, 3)); e2 = e2[e2]
        if (e2 == et).all(): break
        et = e2
    vol = np.einsum('ij,ij->i', P[I[:, 0]], np.cross(P[I[:, 1]], P[I[:, 2]])); c = et[J[:, 0]]
    for k in np.unique(c):
        if vol[c == k].sum() < 0: I[c == k] = I[c == k][:, ::-1]
    return BVHTree.FromPolygons([Vector(p) for p in P], [tuple(map(int, f)) for f in I])
OB = {n: arbol(n) for n in K['obst'] if n + '_P' in Z}
def sale(p, h, solo=None):
    """saca p hasta la distancia h de todos los obstáculos; devuelve el punto y la normal del último contacto"""
    p = Vector(p); nn = None
    for _ in range(4):
        peor = 0
        for n, t in OB.items():
            if solo and n not in solo: continue
            q, no, _, d = t.find_nearest(p, 12)
            if q is None: continue
            s = (p - q).dot(no); s = d if s > 0 else -d
            if h - s > peor + 1e-3: peor = h - s; mej = (q, no, s, d)
        if peor < 1e-2: break
        q, no, s, d = mej; dr = (p - q).normalized() * (1 if s > 0 else -1) if d > 0.3 else no; p = p + dr * peor; nn = np.array(no)
    return np.array(p), nn
def remuestrea(C, n):
    L = np.r_[0, np.linalg.norm(np.diff(C, axis=0), axis=1).cumsum()]; t = np.linspace(0, L[-1], n); return np.stack([np.interp(t, L, C[:, k]) for k in range(3)], 1)
H = G   # la cara interior queda a la holgura G de lo que tapa
def cinta(paso, cen, ancho, ns, nu, insA, insB, it=400, ini=None):
    """paso: puntos de paso del eje (los extremos, fijos; por fuera de los tendones); cen: centro del tarso (define «hacia fuera»); ancho (mm); insA/insB: malla en la que se apoya cada extremo"""
    C = remuestrea(np.array(paso, float), ns)
    for _ in range(it):
        C[1:-1] = .5 * C[1:-1] + .25 * (C[:-2] + C[2:]); C[1:-1] = [sale(p, H)[0] for p in C[1:-1]]
    C = remuestrea(C, ns); t = nrm(np.gradient(C, axis=0)); N = nrm(C - np.array(cen, float))   # hacia fuera: desde el centro del tarso
    N = nrm(N - (N * t).sum(1)[:, None] * t); w = nrm(np.cross(N, t)); us = np.linspace(-ancho / 2, ancho / 2, nu)
    if ini is not None and (ini[-1] - ini[0]) @ w[0] < 0: w = -w
    B = C[None] + us[:, None, None] * w[None]; B[:, 1:-1] += 5 * N[None, 1:-1]   # las filas parten de fuera y bajan
    def apoya(p, n):   # extremo: sobre la superficie de su inserción
        return np.array(arbol_ins[n].find_nearest(Vector(p))[0]) if n else p
    if ini is not None: B[:, 0] = ini
    for e, n in ((0, insA), (-1, insB)):
        for i in range(nu): B[i, e] = apoya(B[i, e], n)
    u = us[:, None, None]; q = np.arange(ns); fr = np.clip(np.minimum(q if ini is not None else ns, ns - 1 - q) / 5, 0, 1)[:, None]
    for k in range(260):
        lap = np.zeros_like(B); lap[:, 1:-1] = .5 * (B[:, :-2] + B[:, 2:]) - B[:, 1:-1]; lat = np.zeros_like(B); lat[1:-1] = .5 * (B[:-2] + B[2:]) - B[1:-1]; B[:, 1:-1] += (.4 * lap + .3 * lat)[:, 1:-1]
        # anchura: cada columna tiende a la recta transversal al eje (w), con la separación de partida (al final menos: manda el alisado); junto a los extremos, libre
        c = B.mean(0); t = nrm(np.gradient(c, axis=0)); d = nrm(np.cross(nrm(c - np.array(cen, float)), t)); d *= np.sign((d * w).sum(1))[:, None]; B[:, 1:-1] += ((.6 if k < 220 else .15) * fr * (c + u * d - B))[:, 1:-1]
        for i in range(nu):
            for j in range(1, ns - 1): B[i, j] = sale(B[i, j], H)[0]
    return B
def solido(A, C, j0):
    """malla cerrada de la Y: A (nu, ns) es la base con la rama del maléolo y C (n2, m2) la del pie, que nace del borde distal de A (columnas j0…)"""
    (nu, ns), (n2, m2) = A.shape[:2], C.shape[:2]; V = np.vstack([A.reshape(-1, 3), C[:, 1:].reshape(-1, 3)]); ia = np.arange(nu * ns).reshape(nu, ns)
    ic = np.hstack([ia[EB, j0:j0 + n2][:, None], nu * ns + np.arange(n2 * (m2 - 1)).reshape(n2, m2 - 1)]); Q = []
    for g in (ia, ic):
        for i in range(g.shape[0] - 1):
            for j in range(g.shape[1] - 1): Q.append((g[i, j], g[i, j + 1], g[i + 1, j + 1], g[i + 1, j]))
    bm = bmesh.new(); vs = [bm.verts.new(v) for v in V]
    for q in Q: bm.faces.new([vs[k] for k in q])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.normal_update()
    n = np.array([v.normal[:] for v in vs])
    if n[ia[nu // 2, ns // 2]] @ (A[nu // 2, ns // 2] - CEN) < 0: n = -n
    f = np.ones(len(V)); x = lambda j: min(j / 3, 1)   # las tres últimas columnas de cada inserción bajan a ella
    for j in range(ns): f[ia[:, j]] = x(min(j, ns - 1 - j))
    for j in range(1, m2): f[ic[:, j]] = x(m2 - 1 - j)
    bm.verts.index_update(); borde = [tuple(v.index for v in e.verts) for e in bm.edges if len(e.link_faces) == 1]; bm.free(); N = len(V)
    P = np.vstack([V - n * (.4 * (1 - f))[:, None], V + n * (T * (.6 + .4 * f))[:, None]]); F = [q[::-1] for q in Q] + [tuple(k + N for k in q) for q in Q] + [(a, b, b + N, a + N) for a, b in borde]
    bm = bmesh.new(); vs = [bm.verts.new(p) for p in P]
    for q in F: bm.faces.new([vs[k] for k in q])
    bmesh.ops.triangulate(bm, faces=bm.faces); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.verts.index_update()
    assert all(len(e.link_faces) == 2 for e in bm.edges), 'malla abierta'
    I = np.array([[v.index for v in f.verts] for f in bm.faces]); bm.free()
    if np.einsum('ij,ij->i', P[I[:, 0]], np.cross(P[I[:, 1]], P[I[:, 2]])).sum() < 0: I = I[:, ::-1]
    return P, I
arbol_ins = {K['cal']: OB[K['cal']], K['tib']: OB[K['tib']], K['apo']: arbol(K['apo'])}
# puntos de paso (mm): inserciones de Gray p. 647 y Latarjet p. 876; las alturas exactas son del modelo, POR REVISAR
A1 = cinta([[-21, -13, 6], [-28, 8, 28], [-22, 30, 42], [-2, 40, 46], [14, 36, 44], [24, 28, 32], [27, 14, 12]], [2, 5, 5], 14, 46, 9, K['cal'], K['tib'])
# la rama del pie nace del borde distal de la otra, medial al extensor largo de los dedos
EB = 0 if A1[0, 20, 1] < A1[-1, 20, 1] else -1; j0 = int(np.argmax(A1[EB, :, 0] > -8)); ini = A1[EB, j0:j0 + 12]
A2 = cinta([ini.mean(0), [17, 20, 50], [30, 4, 52], [32, -20, 47], [27, -36, 47], [14, -36, 45]], [0, -14, 42], 12, 40, 12, None, K['apo'], ini=ini)
P, I = solido(A1, A2, j0); np.savez(SAL, P=P, I=I, A1=A1, A2=A2)
print('D22 vértices', len(P), 'triángulos', len(I), 'extremos', A1[4, 0].round(1), A1[4, -1].round(1), A2[6, -1].round(1), 'bifurcación', ini.mean(0).round(1))
print('D22_OK')
