"""W2: comprobación posterior (Blender). Compara n1008 antes/después: topología, vértices movidos, colores, bucles abiertos.
blender -b --python w2_verifica.py -- <original.glb> <final.glb> <salida.json>"""
import bpy, bmesh, sys, json
import numpy as np
from mathutils.kdtree import KDTree
from collections import defaultdict
a = sys.argv[sys.argv.index('--') + 1:]
def cargar(glb):
    bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=glb)
    o = [o for o in bpy.data.objects if o.type == 'MESH' and o.name.split('.')[0] == 'n1008'][0]
    m = o.data
    V = np.array([v.co[:] for v in m.vertices]); F = np.array([p.vertices[:] for p in m.polygons])
    C = np.array([c.color[:] for c in m.color_attributes[0].data]) if m.color_attributes else None
    L = np.zeros(len(V), dtype=np.int64)
    if C is not None:
        # color por vértice (los de esquina de Draco repiten el valor del vértice)
        cv = np.zeros((len(V), 4)); li = np.array([l.vertex_index for l in m.loops]); cv[li] = C[:len(li)]
        C = cv
    return V, F, C
def bucles(V, F):
    ec = defaultdict(int)
    for t in F:
        for k in range(3):
            e = (min(t[k], t[(k + 1) % 3]), max(t[k], t[(k + 1) % 3])); ec[e] += 1
    B = [e for e, c in ec.items() if c == 1]
    adj = defaultdict(list)
    for x, y in B: adj[x].append(y); adj[y].append(x)
    vis = set(); n = 0
    for s in adj:
        if s in vis: continue
        n += 1; st = [s]; vis.add(s)
        while st:
            v = st.pop()
            for w in adj[v]:
                if w not in vis: vis.add(w); st.append(w)
    return len(B), n, sum(1 for c in ec.values() if c > 2)
V0, F0, C0 = cargar(a[0]); V1, F1, C1 = cargar(a[1])
kd = KDTree(len(V1))
for i, p in enumerate(V1): kd.insert(p, i)
kd.balance()
corr = []; dist = []
for p in V0:
    _, i, d = kd.find(p); corr.append(i); dist.append(d)
corr = np.array(corr); dist = np.array(dist)
res = {'vertices': [len(V0), len(V1)], 'caras': [len(F0), len(F1)],
       'aristas_borde_bucles_noManifold_antes': bucles(V0, F0), 'aristas_borde_bucles_noManifold_despues': bucles(V1, F1),
       'correspondencia_unica': bool(len(set(corr.tolist())) == len(V0)),
       'movidos_mas_de_0.1mm': int((dist > 1e-4).sum()), 'movidos_mas_de_0.2mm': int((dist > 2e-4).sum()),
       'desp_max_mm': round(float(dist.max() * 1000), 3), 'desp_medio_movidos_mm': round(float(dist[dist > 1e-4].mean() * 1000), 3) if (dist > 1e-4).any() else 0}
# caras: mismo conjunto de triángulos (por vértices correspondidos)
T0 = {tuple(sorted(corr[t])) for t in F0}; T1 = {tuple(sorted(t)) for t in F1}
res['triangulos_identicos_por_correspondencia'] = bool(T0 == T1)
# normales de cara: coherencia
def fnorm(V, F): 
    n = np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]]); return n / np.linalg.norm(n, axis=1, keepdims=True)
Fm = np.array([[corr[x] for x in t] for t in F0])
cos = np.einsum('ij,ij->i', fnorm(V0, F0), fnorm(V1, Fm))
res['normales_invertidas'] = int((cos <= 0).sum()); res['giro_max_cara_grados'] = round(float(np.degrees(np.arccos(np.clip(cos.min(), -1, 1)))), 2)
Af = 0.5 * np.linalg.norm(np.cross(V0[F0[:, 1]] - V0[F0[:, 0]], V0[F0[:, 2]] - V0[F0[:, 0]]), axis=1) * 1e6
gr = np.degrees(np.arccos(np.clip(cos, -1, 1)))
res['giro_max_caras_mayores_5mm2_grados'] = round(float(gr[Af > 5].max()), 2); res['caras_giro_mayor_25'] = int((gr > 25).sum()); res['caras_giro_mayor_25_con_area_mayor_5mm2'] = int(((gr > 25) & (Af > 5)).sum())
res['area_antes_mm2'] = round(float(0.5 * np.linalg.norm(np.cross(V0[F0[:, 1]] - V0[F0[:, 0]], V0[F0[:, 2]] - V0[F0[:, 0]]), axis=1).sum() * 1e6), 1)
res['area_despues_mm2'] = round(float(0.5 * np.linalg.norm(np.cross(V1[F1[:, 1]] - V1[F1[:, 0]], V1[F1[:, 2]] - V1[F1[:, 0]]), axis=1).sum() * 1e6), 1)
if C0 is not None and C1 is not None:
    dc = np.abs(C0[:, :3] - C1[corr][:, :3])
    res['color_dif_max_RGB'] = [round(float(dc[:, k].max()), 4) for k in range(3)]; res['color_dif_media_RGB'] = [round(float(dc[:, k].mean()), 4) for k in range(3)]
json.dump(res, open(a[2], 'w'), ensure_ascii=False, indent=1); print('W2_OK', json.dumps(res))
