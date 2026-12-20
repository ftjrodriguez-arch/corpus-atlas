"""B3.8 (parte Blender): la deformación de la pelvis de la mujer deja de tocar el miembro superior y la articulación de la cadera.

Uso (lo lanza b38_warp_mujer.py):
  blender -b --python b38_warp_mujer_blender.py -- <hombre.glb> <mujer.glb> <salida.glb|-> <informe.json> <hx> <hy> <hz> <R0> <R1> <xbrazo> [<oseo_v25.glb> <oseo_f_v25.glb>]

hx, hy, hz: centro de la cadera derecha en coordenadas del atlas (data/rig.json, hip_R; la izquierda es su simétrica).
Para cada pieza de la mujer (m2/<capa>__f.txt):
- Miembro superior (ver brazo()): se marca para QUITARLA del archivo de la mujer; la app usa entonces la del hombre
  (la deformación de la pelvis no debe llegar al brazo: antes bajaba el cúbito hasta 3,6 mm y el húmero 2,65 mm junto al codo).
- Cerca de la cadera (algún vértice a menos de R1 del centro): mujer_nueva = hombre + (mujer - hombre) * k(r), r medido en la pieza
  del hombre (el mismo campo para huesos y partes blandas), con k = 0 hasta R0
  y subida suave (smoothstep) hasta 1 en R1. La cabeza femoral, el acetábulo, el rodete y la cápsula quedan como en el hombre
  (rígidos respecto al centro de giro); la forma femenina de la pelvis, más lejos, no cambia. La correspondencia hombre/mujer es por
  índice de vértice (se comprueba: mismo número de vértices y ninguno a más de 3 cm). Los huesos rehechos en B3.6 (fémur y coxal) no
  conservan el orden: para ellos el desplazamiento mujer - hombre se vuelve a sacar del par v25 como en b36_femur_mujer_blender.py
  (8 vecinos, 1/d²) y se comprueba que, sin máscara, reproduce la pieza actual de la mujer.
- El resto no se toca."""
import bpy, sys, json
import numpy as np

a = sys.argv[sys.argv.index('--') + 1:]
GM, GF, OUT, INF = a[:4]
HC = np.array([float(a[4]), -float(a[6]), float(a[5])])  # atlas (x, y, z) -> Blender (x, -z, y)
R0, R1, XB = float(a[7]), float(a[8]), float(a[9])
CEN = [HC, HC * np.array([-1, 1, 1])]
def brazo(V):
    """Pieza del miembro superior: más de la mitad de sus vértices en el brazo (|x| > XB, o |x| > 0,16 por encima de y = 1,05 m:
    junto al codo el lado medial del brazo y la cintura quedan cerca). Entre y 0,75 y 1,0 el tronco y la cadera no pasan de |x| 0,185."""
    ax = np.abs(V[:, 0]); y = V[:, 2]
    return float(np.mean((ax > XB) | ((ax > 0.16) & (y > 1.05)))) > 0.5
ID = lambda o: o.name.split('.')[0]
bpy.ops.wm.read_factory_settings(use_empty=True)
def imp(g):
    antes = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=g)
    return {ID(o): o for o in bpy.data.objects if o not in antes and o.type == 'MESH'}
def arr(o):
    assert o.matrix_world == o.matrix_world.Identity(4), 'se esperaba transformación identidad'
    return np.array([v.co[:] for v in o.data.vertices])
M = imp(GM); F = imp(GF)
V25 = None
if len(a) > 11:
    from mathutils.kdtree import KDTree
    from mathutils.bvhtree import BVHTree
    from mathutils import Vector
    m25 = imp(a[10]); f25 = imp(a[11]); V25 = {k: (arr(m25[k]), arr(f25[k])) for k in m25 if k in f25}
KDF = None
if V25:
    PF = []; DF = []
    for kk_ in ('n153', 'n268'):
        if kk_ in V25: A_, B_ = V25[kk_]; PF.append(B_); DF.append(B_ - A_)
    if PF:
        PF = np.vstack(PF); DF = np.vstack(DF); KDF = KDTree(len(PF))
        for i, q in enumerate(PF): KDF.insert(q, i)
        KDF.balance()
def d_v25(k, W):
    A, B = V25[k]; assert A.shape == B.shape and np.linalg.norm(B - A, axis=1).max() < 0.03, k
    D = B - A; kd = KDTree(len(A))
    for i, p in enumerate(A): kd.insert(p, i)
    kd.balance(); N = np.zeros_like(W)
    for i, p in enumerate(W):
        r = kd.find_n(p, 8); w = np.array([1.0 / (d * d + 1e-8) for _, _, d in r]); idx = [j for _, j, _ in r]
        N[i] = (D[idx] * w[:, None]).sum(0) / w.sum()
    return N
rep = {'quitar': [], 'cadera': {}, 'sin_cambio': 0}
mod = []
for k, o in sorted(F.items()):
    V = arr(o)
    if brazo(V):
        rep['quitar'].append(k); continue
    if k in M and len(M[k].data.vertices) == len(V) and np.abs(arr(M[k]) - V).max() < 1e-9:
        rep['sin_cambio'] += 1; continue
    r = np.min([np.linalg.norm(V - c, axis=1) for c in CEN], axis=0)
    if r.min() >= R1:
        rep['sin_cambio'] += 1; continue
    W = arr(M[k]) if k in M else None
    sin_par = W is None or ((len(W) != len(V) or np.linalg.norm(V - W, axis=1).max() >= 0.03) and k not in (V25 or {}))
    if sin_par:
        # pieza solo de la mujer (periné) o distinta de la del hombre: no hay hombre al que volver; se le quita la misma parte de la deformación que a sus vecinas,
        # (1 - k) * D, con D interpolado (8 vecinos, 1/d²) del desplazamiento v25 de los coxales en el espacio de la mujer
        assert KDF is not None, f'{k}: pieza solo de la mujer en la zona y sin par v25'
        t = np.clip((r - R0) / (R1 - R0), 0, 1); kk = t * t * (3 - 2 * t); Dq = np.zeros_like(V)
        for i, q in enumerate(V):
            if kk[i] >= 1: continue
            rr = KDF.find_n(q, 8); w = np.array([1.0 / (d * d + 1e-8) for _, _, d in rr]); Dq[i] = (DF[[j for _, j, _ in rr]] * w[:, None]).sum(0) / w.sum()
        N = V - Dq * (1 - kk)[:, None]
        for i, v in enumerate(o.data.vertices): v.co = N[i].tolist()
        o.data.update(); mod.append(k)
        rep.setdefault('solo_mujer', {})[k] = {'en_hombre': W is not None, 'r_min_mm': round(float(r.min() * 1000), 1), 'cambio_max_mm': round(float(np.linalg.norm(N - V, axis=1).max() * 1000), 2)}
        continue
    D = V - W if len(W) == len(V) else None
    if D is not None and np.linalg.norm(D, axis=1).max() < 0.03:
        via = 'indice'; r = np.min([np.linalg.norm(W - c, axis=1) for c in CEN], axis=0)  # la máscara se mide en el espacio del hombre, como en los huesos
        if r.min() >= R1: rep['sin_cambio'] += 1; continue
    else:
        assert V25 is not None and k in V25, f'{k}: sin correspondencia por índice ni par v25'
        D = d_v25(k, W); via = 'v25'
        T = BVHTree.FromPolygons([v.co.copy() for v in o.data.vertices], [tuple(p.vertices) for p in o.data.polygons])
        err = np.array([(Vector(p) - T.find_nearest(Vector(p))[0]).length for p in (W + D)]) * 1000
        assert np.percentile(err, 99) < 0.5, f'{k}: el par v25 no reproduce la pieza actual (p99 {np.percentile(err, 99):.2f} mm)'
        r = np.min([np.linalg.norm(W - c, axis=1) for c in CEN], axis=0)
        o = M[k]  # se exporta la malla del hombre (su topología) con el desplazamiento enmascarado
    dm = np.linalg.norm(D, axis=1)
    t = np.clip((r - R0) / (R1 - R0), 0, 1); kk = t * t * (3 - 2 * t)
    N = W + D * kk[:, None]
    for i, v in enumerate(o.data.vertices): v.co = N[i].tolist()
    o.data.update(); mod.append(k); F[k] = o
    ch = np.linalg.norm(N - (W + D), axis=1) * 1000
    E = np.array([e.vertices[:] for e in o.data.edges]); L0 = np.linalg.norm((W + D)[E[:, 0]] - (W + D)[E[:, 1]], axis=1); L1 = np.linalg.norm(N[E[:, 0]] - N[E[:, 1]], axis=1)
    LM = np.linalg.norm(W[E[:, 0]] - W[E[:, 1]], axis=1); ok = (L0 > 1e-6) & (LM > 1e-6)
    est = np.abs(L1[ok] / L0[ok] - 1) * 100; estm = np.abs(L0[ok] / LM[ok] - 1) * 100; estn = np.abs(L1[ok] / LM[ok] - 1) * 100
    zona = (r[E[:, 0]] < R1)[ok]
    rep.setdefault('aristas', {})[k] = {'cambio_long_pct_p99': round(float(np.percentile(est, 99)), 1), 'cambio_long_pct_max': round(float(est.max()), 1),
        'mujer_vs_hombre_pct_p99': round(float(np.percentile(estm, 99)), 1), 'mujer_vs_hombre_pct_max': round(float(estm.max()), 1),
        'zona_nuevo_vs_hombre_p99_max': [round(float(np.percentile(estn[zona], 99)), 1), round(float(estn[zona].max()), 1)] if zona.any() else None,
        'zona_mujer_vs_hombre_p99_max': [round(float(np.percentile(estm[zona], 99)), 1), round(float(estm[zona].max()), 1)] if zona.any() else None}
    rep['cadera'][k] = {'via': via, 'vertices': int(len(V)), 'en_zona_rigida': int((r < R0).sum()), 'en_transicion': int(((r >= R0) & (r < R1)).sum()),
                        'desp_mujer_hombre_en_zona_max_mm': round(float(dm[r < R1].max() * 1000), 2), 'cambio_max_mm': round(float(ch.max()), 2),
                        'cambio_mediana_en_zona_mm': round(float(np.median(ch[r < R1])), 2)}
if OUT != '-' and mod:
    bpy.ops.object.select_all(action='DESELECT')
    sal_ = {F[k] for k in mod}
    for o in bpy.data.objects:  # libera los nombres: las piezas del hombre importadas se llaman igual que las de la mujer
        if o not in sal_: o.name = 'z_' + o.name
    for k in mod: F[k].name = k; F[k].select_set(True)
    assert all(F[k].name == k for k in mod), 'nombres de salida ocupados'
    bpy.context.view_layer.objects.active = F[mod[0]]
    bpy.ops.export_scene.gltf(filepath=OUT, export_format='GLB', use_selection=True,
        export_draco_mesh_compression_enable=True, export_draco_mesh_compression_level=10,
        export_draco_position_quantization=13, export_draco_color_quantization=8,
        export_draco_normal_quantization=8, export_draco_texcoord_quantization=8, export_draco_generic_quantization=8,
        export_normals=False, export_texcoords=False, export_materials='NONE', export_yup=True,
        export_vertex_color='ACTIVE', export_active_vertex_color_when_no_material=True, export_apply=False,
        export_tangents=False, export_cameras=False, export_lights=False, export_extras=False)
rep['modificadas'] = mod
json.dump(rep, open(INF, 'w'), ensure_ascii=False, indent=1)
print('B38_OK', INF)
