"""B3.6 (parte Blender): fémur y coxal de la mujer rehechos desde los actuales del hombre.

Uso (lo lanza b36_femur_mujer.py):
  blender -b --python b36_femur_mujer_blender.py -- <oseo_v25.glb> <oseo_f_v25.glb> <oseo_actual.glb> <salida.glb|-> <informe.json>

1. Del par v25 (hombre y mujer, misma malla y mismo orden de vértices) saca el desplazamiento exacto que aplicó
   tools/pelvis_warp.py a cada vértice (fémur: 0 por debajo de ~0,66 m y hasta ~10 mm en el tercio proximal; coxal: hasta ~24 mm).
2. Al fémur (y al coxal) actual del hombre (mallas ligeras QEM de v27) le suma ese desplazamiento, interpolado con los 8 vértices v25
   más cercanos (pesos 1/d²). Así el fémur de la mujer es el del hombre (mismo hueso que usan los músculos) con la pelvis
   femenina, en lugar del fémur suavizado de v25 que quedó en m2/oseo__f.txt porque rebuild_lr_qem.py no rehízo 'oseo'.
3. Exporta n152, n267, n153 y n268 con Draco (cuantización 13, como el resto de m2)."""
import bpy, sys, json
import numpy as np
from mathutils.kdtree import KDTree
from mathutils.bvhtree import BVHTree
from mathutils import Vector

a = sys.argv[sys.argv.index('--') + 1:]
M25, F25, MACT, OUT, INF = a[:5]
# B3.6: fémures y coxales (n152, n267, n153, n268); B3.6b: el resto de piezas de v25 que quedaban en oseo__f.txt
IDS = a[5].split(',') if len(a) > 5 else ['n152', 'n267', 'n153', 'n268']
ID = lambda o: o.name.split('.')[0]
bpy.ops.wm.read_factory_settings(use_empty=True)
def imp(g):
    antes = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=g)
    return {ID(o): o for o in bpy.data.objects if o not in antes and o.type == 'MESH' and ID(o) in IDS}
def arr(o):
    assert o.matrix_world == o.matrix_world.Identity(4), 'se esperaba transformación identidad'
    return np.array([v.co[:] for v in o.data.vertices])
m25, f25 = imp(M25), imp(F25)
A25 = {k: arr(o) for k, o in m25.items()}; B25 = {k: arr(o) for k, o in f25.items()}
T25 = {k: BVHTree.FromPolygons([v.co.copy() for v in o.data.vertices], [tuple(p.vertices) for p in o.data.polygons]) for k, o in f25.items()}
for o in list(m25.values()) + list(f25.values()): bpy.data.objects.remove(o)
act = imp(MACT)
rep = {}
for k in IDS:
    A, B = A25[k], B25[k]
    assert A.shape == B.shape, (k, A.shape, B.shape)
    D = B - A
    # comprobación de la correspondencia: en Blender la altura es z; por debajo de 0,6 m la deformación es nula
    # el coxal no tiene zona sin deformar: basta con que el desplazamiento por índice no pase de 3 cm (si el orden no coincidiera, serían cm)
    bajo = A[:, 2] < 0.6
    err = float(np.abs(D[bajo]).max()) if bajo.any() else 0.0
    assert np.linalg.norm(D, axis=1).max() < 0.03, f'{k}: desplazamiento v25 mayor de 3 cm: el orden de vértices no coincide'
    assert err < 1e-4, f'{k}: el orden de vértices v25 no coincide ({err})'
    kd = KDTree(len(A))
    for i, p in enumerate(A): kd.insert(p, i)
    kd.balance()
    o = act[k]; V = arr(o); N = np.zeros_like(V); dmin = []
    for i, p in enumerate(V):
        r = kd.find_n(p, 8); w = np.array([1.0 / (d * d + 1e-8) for _, _, d in r]); idx = [j for _, j, _ in r]
        N[i] = (D[idx] * w[:, None]).sum(0) / w.sum(); dmin.append(r[0][2])
    for i, v in enumerate(o.data.vertices): v.co = (V[i] + N[i]).tolist()
    o.data.update()
    mag = np.linalg.norm(N, axis=1) * 1000
    # diferencia de superficie entre la pieza nueva y la vieja de la mujer (v25): lo que cambia de verdad para el usuario
    ds = np.array([(Vector(p) - T25[k].find_nearest(Vector(p))[0]).length for p in (V + N)]) * 1000
    rep[k] = {'vertices_v25': int(len(A)), 'vertices_nuevo': int(len(V)), 'error_orden_v25_mm': round(err * 1000, 4),
              'desplazamiento_max_mm': round(float(mag.max()), 2), 'desplazamiento_v25_max_mm': round(float(np.linalg.norm(D, axis=1).max() * 1000), 2),
              'dist_al_v25_mediana_mm': round(float(np.median(dmin)) * 1000, 2), 'dist_al_v25_max_mm': round(float(max(dmin)) * 1000, 2),
              'dif_con_v25_mujer_mm': [round(float(np.median(ds)), 2), round(float(np.percentile(ds, 95)), 2), round(float(ds.max()), 2)], 'vertices_movidos_mas_0_1mm': int((mag > 0.1).sum()), 'z_min_movido': round(float(V[mag > 0.1, 2].min()), 3) if (mag > 0.1).any() else None}
if OUT != '-':
    bpy.ops.object.select_all(action='DESELECT')
    for k in IDS: act[k].name = k; act[k].select_set(True)
    bpy.context.view_layer.objects.active = act[IDS[0]]
    bpy.ops.export_scene.gltf(filepath=OUT, export_format='GLB', use_selection=True,
        export_draco_mesh_compression_enable=True, export_draco_mesh_compression_level=7,
        export_draco_position_quantization=13, export_draco_color_quantization=8,
        export_draco_normal_quantization=8, export_draco_texcoord_quantization=8, export_draco_generic_quantization=8,
        export_normals=False, export_texcoords=False, export_materials='NONE', export_yup=True,
        export_vertex_color='ACTIVE', export_active_vertex_color_when_no_material=True, export_apply=False,
        export_tangents=False, export_cameras=False, export_lights=False, export_extras=False)
json.dump(rep, open(INF, 'w'), ensure_ascii=False, indent=1)
print('B36_OK', INF)
