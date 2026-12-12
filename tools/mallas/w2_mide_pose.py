"""W2 (auditoría 2): mide en una pose deformada (volcado de la app con vuelca.js) cuántas muestras del ligamento n1008 quedan
dentro de vértebras o discos y compara con el reposo; también el movimiento relativo ligamento-hueso en la zona.
blender -b --python w2_mide_pose.py -- <volcado.json> <salida.json> <holgura_mm>"""
import sys, json
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
a = sys.argv[sys.argv.index('--') + 1:]
D = json.load(open(a[0])); CLEAR = float(a[2]) / 1000
poses = list(D)
HUESOS = [f'n{i}' for i in list(range(43, 65)) + [156]]; DISCOS = [f'n{i}' for i in range(1014, 1037)]
def arr(o): return np.array(o['p']).reshape(-1, 3), np.array(o['i']).reshape(-1, 3)
def arbol(pose, ids):
    vs, ps = [], []
    for i in ids:
        o = D[pose].get(i)
        if not o: continue
        P, I = arr(o); base = len(vs); vs += [Vector(p) for p in P]; ps += [tuple(base + int(k) for k in t) for t in I]
    return BVHTree.FromPolygons(vs, ps)
def vnormals(V, F):
    fn = np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]]); vn = np.zeros_like(V)
    for k in range(3): np.add.at(vn, F[:, k], fn)
    return vn / (np.linalg.norm(vn, axis=1, keepdims=True) + 1e-12)
V0, F = arr(D[poses[0]]['n1008']); sg = 1.0 if (vnormals(V0, F)[:, 2].sum() >= 0) else -1.0   # anterior = +z en la app
W_F, W_B = [], []
for fi, t in enumerate(F):
    A, B, C = V0[t]; m = max(np.linalg.norm(B - A), np.linalg.norm(C - B), np.linalg.norm(A - C)); n = max(2, int(np.ceil(m / 0.001)))
    for i in range(n + 1):
        for j in range(n + 1 - i): W_F.append(fi); W_B.append((1 - (i + j) / n, i / n, j / n))
W_F = np.array(W_F); W_B = np.array(W_B)
out = {}
for pose in poses:
    V, _ = arr(D[pose]['n1008']); nv = vnormals(V, F) * sg
    T = F[W_F]; P = V[T[:, 0]] * W_B[:, 0:1] + V[T[:, 1]] * W_B[:, 1:2] + V[T[:, 2]] * W_B[:, 2:3]
    N = nv[T[:, 0]] * W_B[:, 0:1] + nv[T[:, 1]] * W_B[:, 1:2] + nv[T[:, 2]] * W_B[:, 2:3]; N /= np.linalg.norm(N, axis=1, keepdims=True)
    res = {}
    for nombre, ids in (('hueso', HUESOS), ('hueso+disco', HUESOS + DISCOS)):
        tr = arbol(pose, ids); dent = []; hold = []
        for k in range(len(P)):
            p_ = Vector(P[k]); d_ = Vector(N[k]); h = tr.ray_cast(p_, d_, 0.03)
            if h[0] is not None and h[1].dot(d_) > 0: dent.append((k, h[3]))
            else:
                g = tr.ray_cast(p_ - d_ * 1e-4, -d_, CLEAR + 1e-4)
                if g[0] is not None and g[1].dot(d_) > 0 and g[3] - 1e-4 < CLEAR: hold.append((k, CLEAR - (g[3] - 1e-4)))
        regs = {}
        for k, d in dent:
            key = (round(P[k][1] * 100), round(P[k][0] * 100)); r = regs.setdefault(key, [0, 0.0, P[k]]); r[0] += 1; r[1] = max(r[1], d); r[2] = P[k]
        hr_ = {}
        for k, d in hold:
            key = (round(P[k][1] * 50), round(P[k][0] * 50)); r = hr_.setdefault(key, [0, 1.0, P[k]]); r[0] += 1; r[1] = min(r[1], CLEAR - d); r[2] = P[k]
        res[nombre] = {'huecos_bajo_holgura': [[v[0], round(v[1] * 1000, 3), [round(float(c) * 1000, 1) for c in v[2]]] for v in sorted(hr_.values(), key=lambda v: v[1])[:10]], 'dentro': len(dent), 'prof_max_mm': round(max([d for _, d in dent] + [0]) * 1000, 3), 'bajo_holgura': len(hold),
                       'regiones': [[v[0], round(v[1] * 1000, 2), [round(float(c) * 1000, 1) for c in v[2]]] for v in sorted(regs.values(), key=lambda v: -v[0])[:8]]}
    out[pose] = res
# movimiento relativo: desplazamiento medio del ligamento frente al del hueso más cercano en cada vértice del ligamento
Vr, _ = arr(D[poses[0]]['n1008'])
Pb0 = np.concatenate([arr(D[poses[0]][i])[0] for i in HUESOS + DISCOS if D[poses[0]].get(i)]); 
for pose in poses[1:]:
    V, _ = arr(D[pose]['n1008'])
    Pb = np.concatenate([arr(D[pose][i])[0] for i in HUESOS + DISCOS if D[pose].get(i)])
    rel = []
    for v in range(len(Vr)):
        j = np.argmin(np.linalg.norm(Pb0 - Vr[v], axis=1)); rel.append(np.linalg.norm((V[v] - Vr[v]) - (Pb[j] - Pb0[j])))
    rel = np.array(rel); out[pose]['mov_relativo_lig_vs_hueso_mm'] = {'max': round(float(rel.max()) * 1000, 3), 'media': round(float(rel.mean()) * 1000, 3), 'p95': round(float(np.percentile(rel, 95)) * 1000, 3)}
json.dump(out, open(a[1], 'w'), indent=1, ensure_ascii=False); print('W2_OK')
