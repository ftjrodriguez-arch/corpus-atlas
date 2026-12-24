# Ayudas de tools/disecar/sinapsis.py: campos de distancia con numpy, malla por «surface nets» y paso a Blender. Ninguna primitiva de Blender.
import math, numpy as np, bpy
f32 = np.float32
class Rejilla:
    """caja [lo, hi] con paso h; X, Y, Z son las coordenadas de cada punto"""
    def __init__(s, lo, hi, h):
        s.lo = np.array(lo, float); s.h = h; s.n = np.ceil((np.array(hi, float) - s.lo) / h).astype(int) + 1
        e = [(s.lo[q] + np.arange(s.n[q]) * h).astype(f32) for q in range(3)]
        s.e = e; s.X, s.Y, s.Z = np.meshgrid(*e, indexing='ij')
    def lleno(s, v=9.): return np.full(tuple(s.n), v, f32)
    def ventana(s, a, b):
        i = np.clip(np.floor((np.array(a) - s.lo) / s.h).astype(int), 0, s.n); j = np.clip(np.ceil((np.array(b) - s.lo) / s.h).astype(int) + 1, 0, s.n)
        return tuple(slice(i[q], j[q]) for q in range(3)) if (j > i).all() else None
def ru(x, y, z, sem=0):
    """ondulación suave y aperiódica en [-1, 1]"""
    r = np.random.default_rng(100 + sem); o = 0.
    for _ in range(4):
        d = r.normal(size=3); d /= np.linalg.norm(d); o = o + np.sin((d[0] * x + d[1] * y + d[2] * z) * r.uniform(.8, 1.7) * 2.4 + r.uniform(0, 6.28))
    return o * .25 * 1.5
def sU(a, b, k):
    h = np.maximum(k - np.abs(a - b), 0) / k; return np.minimum(a, b) - h * h * k * .25
def sX(a, b, k): return -sU(-a, -b, k)
def elip(x, y, z, a, b, c):
    k0 = np.sqrt((x / a) ** 2 + (y / b) ** 2 + (z / c) ** 2); k1 = np.sqrt((x / a / a) ** 2 + (y / b / b) ** 2 + (z / c / c) ** 2)
    return np.where(k1 < 1e-6, -min(a, b, c), k0 * (k0 - 1) / np.maximum(k1, 1e-6))
def cap(x, y, z, s):
    ax, ay, az, ra, bx, by, bz, rb = s; dx, dy, dz = bx - ax, by - ay, bz - az; px, py, pz = x - ax, y - ay, z - az
    t = np.clip((px * dx + py * dy + pz * dz) / (dx * dx + dy * dy + dz * dz + 1e-12), 0, 1)
    return np.sqrt((px - dx * t) ** 2 + (py - dy * t) ** 2 + (pz - dz * t) ** 2) - (ra + (rb - ra) * t)
def tubos(G, segs, k=.03, F=None, ond=0., fr=6., margen=None):
    """unión suave de conos redondeados, cada uno calculado solo en su ventana"""
    F = G.lleno() if F is None else F; m = margen or max(.12, k * 2, G.h * 5)
    for s in segs:
        r = max(s[3], s[7]) + m; w = G.ventana([min(s[q], s[q + 4]) - r for q in range(3)], [max(s[q], s[q + 4]) + r for q in range(3)])
        if w is None: continue
        d = cap(G.X[w], G.Y[w], G.Z[w], s)
        if ond: d = d + ru(G.X[w] * fr, G.Y[w] * fr, G.Z[w] * fr, 3) * ond
        F[w] = sU(F[w], d, k) if k > 0 else np.minimum(F[w], d)
    return F
def curva(P, n):
    """Catmull-Rom por los puntos P (con radio en la 4.ª columna) → segmentos"""
    P = np.array(P, float); Q = np.vstack([2 * P[0] - P[1], P, 2 * P[-1] - P[-2]]); L = []
    for i in range(1, len(Q) - 2):
        for j in range(n):
            t = j / n; a, b, c, d = Q[i - 1:i + 3]; L.append(.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
    L.append(P[-1]); return np.array(L)
def segs(L): return [tuple(a) + tuple(b) for a, b in zip(L[:-1], L[1:])]
def red(F, G):
    """superficie F = 0 (dentro, F < 0); el borde de la caja se cierra"""
    F = F.copy(); e = G.h * .5
    for q in range(3):
        for i in (0, -1):
            sl = [slice(None)] * 3; sl[q] = i; F[tuple(sl)] = np.maximum(F[tuple(sl)], e)
    S = F < 0; n = np.array(F.shape); C = [(i, j, k) for i in (0, 1) for j in (0, 1) for k in (0, 1)]; sl = lambda c: tuple(slice(c[q], n[q] - 1 + c[q]) for q in range(3))
    cnt = np.zeros(tuple(n - 1), np.int8)
    for c in C: cnt += S[sl(c)]
    act = (cnt > 0) & (cnt < 8); A = np.argwhere(act)
    if not len(A): raise ValueError('superficie vacía')
    id = -np.ones(act.shape, np.int64); id[act] = np.arange(len(A)); s = np.zeros((len(A), 3)); m = np.zeros(len(A)); val = {c: F[sl(c)][act].astype(float) for c in C}
    for a in C:
        for q in range(3):
            if a[q]: continue
            b = list(a); b[q] = 1; b = tuple(b); x, y = val[a], val[b]; k = (x < 0) != (y < 0); t = np.where(k, x / np.where(k, x - y, 1), 0)
            p = np.array(a, float)[None] + np.eye(3)[q][None] * t[:, None]; s[k] += p[k]; m[k] += 1
    V = G.lo + (A + s / m[:, None]) * G.h; T = []
    for q in range(3):
        u, v = (q + 1) % 3, (q + 2) % 3; a = [slice(1, -1)] * 3; a[q] = slice(0, -1); b = list(a); b[q] = slice(1, None); x, y = S[tuple(a)], S[tuple(b)]
        for si, k in ((1, x & ~y), (0, ~x & y)):
            e = np.argwhere(k) + 1; e[:, q] -= 1; du = np.eye(3, dtype=int)[u]; dv = np.eye(3, dtype=int)[v]; g = lambda d: id[tuple((e + d).T)]
            Q = [g(-du - dv), g(-dv), g(0 * du), g(-du)]; Q = Q if si else Q[::-1]; T.append(np.stack(Q, 1))
    return V, np.concatenate(T)
def malla(F, G, tris, suave=2):
    """de campo a malla de Blender: suavizado y reducción con modificadores; devuelve (V, T)"""
    V, Q = red(F, G); me = bpy.data.meshes.new('t'); me.from_pydata(V.tolist(), [], Q.tolist()); me.update(); ob = bpy.data.objects.new('t', me); bpy.context.scene.collection.objects.link(ob)
    if suave: m = ob.modifiers.new('s', 'SMOOTH'); m.factor = .5; m.iterations = suave
    n = len(Q) * 2
    if tris and n > tris: m = ob.modifiers.new('t', 'TRIANGULATE'); m = ob.modifiers.new('d', 'DECIMATE'); m.ratio = tris / n
    dg = bpy.context.evaluated_depsgraph_get(); ev = ob.evaluated_get(dg); mm = ev.to_mesh(); mm.calc_loop_triangles()
    P = np.zeros(len(mm.vertices) * 3); mm.vertices.foreach_get('co', P); T = np.zeros(len(mm.loop_triangles) * 3, np.int32); mm.loop_triangles.foreach_get('vertices', T); ev.to_mesh_clear()
    bpy.data.objects.remove(ob); bpy.data.meshes.remove(me); return P.reshape(-1, 3), T.reshape(-1, 3)
def junta(L):
    V, T, n = [], [], 0
    for q in L: v, t = q[:2]; V.append(v); T.append(t + n); n += len(v)
    return np.concatenate(V), np.concatenate(T)
def nrm(v): v = np.asarray(v, float); return v / (np.linalg.norm(v) + 1e-12)
def base(n, g=0.):
    """matriz que lleva +Y a n y gira g alrededor"""
    y = nrm(n); a = np.array([1., 0, 0]) if abs(y[0]) < .9 else np.array([0, 0, 1.]); x = nrm(a - y * a.dot(y)); z = np.cross(x, y); c, s = math.cos(g), math.sin(g)
    return np.stack([x * c + z * s, y, -x * s + z * c], 1)
def pon(M, p, n=(0, 1, 0), g=0., e=1.):
    """copia del molde M en p, con +Y hacia n, giro g y tamaño e; guarda la colocación para no repetir la malla en el GLB"""
    V, T = M; return (V * e) @ base(n, g).T + np.asarray(p, float), T, (id(V), [*map(float, p), *map(float, nrm(n)), float(g), float(e)], M)
