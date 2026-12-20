"""B3.8 (parte Blender): piel de la mujer (m2/piel_f.txt) sin la deformación de la pelvis en el miembro superior.

Uso (lo lanza b38_warp_mujer.py):  blender -b --python b38_piel_mujer_blender.py -- <piel.glb> <piel_f.glb> <salida.glb|-> <informe.json> <xbrazo>
La piel de la mujer es otra malla (ids F<n>), pero en el brazo cada pieza corresponde vértice a vértice con la del hombre (n<n>).
pelvis_warp.py solo actúa a menos de 9 cm de su caja pélvica (lo = -0,16 0,76 -0,12; hi = 0,16 1,04 0,10, coordenadas del atlas);
en las piezas del miembro superior (ver brazo()) los vértices dentro de ese alcance vuelven a la posición del hombre
y el resto (otros retoques de la piel de la mujer, p. ej. en la mano) no cambia."""
import bpy, sys, json
import numpy as np
a = sys.argv[sys.argv.index('--') + 1:]
GM, GF, OUT, INF, XB = a[0], a[1], a[2], a[3], float(a[4])
LO = np.array([-0.16, 0.76, -0.12]); HI = np.array([0.16, 1.04, 0.10]); ALC = 0.09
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
M = imp(GM); F = imp(GF); rep = {}; mod = []
for k, o in sorted(F.items()):
    V = arr(o)
    if not brazo(V): continue
    X = np.c_[V[:, 0], V[:, 2], -V[:, 1]]  # Blender -> atlas
    d = np.linalg.norm(np.maximum(np.maximum(LO - X, X - HI), 0), axis=1); dentro = d < ALC
    if not dentro.any(): continue  # fuera del alcance de la deformación (mano, uñas)
    km = 'n' + k[1:]; assert k[0] == 'F' and km in M, f'{k}: sin pieza del hombre'
    Wm = arr(M[km])
    if len(Wm) != len(V):  # pieza retocada solo en la mujer (uñas): sin correspondencia; se anota y se deja
        rep[k] = {'sin_correspondencia': True, 'en_alcance': int(dentro.sum()), 'dist_caja_min_mm': round(float(d.min() * 1000), 1)}; continue
    D = V - Wm; assert np.linalg.norm(D, axis=1).max() < 0.03, f'{k}: la correspondencia por índice no vale'
    if not (dentro & (np.linalg.norm(D, axis=1) > 1e-7)).any(): continue
    N = V.copy(); N[dentro] = Wm[dentro]
    for i, v in enumerate(o.data.vertices): v.co = N[i].tolist()
    o.data.update(); mod.append(k)
    ch = np.linalg.norm(N - V, axis=1) * 1000
    rep[k] = {'hombre': km, 'vertices': int(len(V)), 'en_alcance': int(dentro.sum()), 'cambio_max_mm': round(float(ch.max()), 2),
              'dif_fuera_del_alcance_max_mm': round(float(np.linalg.norm(D[~dentro], axis=1).max() * 1000) if (~dentro).any() else 0.0, 2)}
if OUT != '-' and mod:
    bpy.ops.object.select_all(action='DESELECT')
    for k in mod: F[k].name = k; F[k].select_set(True)
    bpy.context.view_layer.objects.active = F[mod[0]]
    bpy.ops.export_scene.gltf(filepath=OUT, export_format='GLB', use_selection=True,
        export_draco_mesh_compression_enable=True, export_draco_mesh_compression_level=7,
        export_draco_position_quantization=13, export_draco_color_quantization=8,
        export_draco_normal_quantization=8, export_draco_texcoord_quantization=8, export_draco_generic_quantization=8,
        export_normals=False, export_texcoords=False, export_materials='NONE', export_yup=True,
        export_vertex_color='ACTIVE', export_active_vertex_color_when_no_material=True, export_apply=False,
        export_tangents=False, export_cameras=False, export_lights=False, export_extras=False)
json.dump({'modificadas': mod, 'piezas': rep}, open(INF, 'w'), ensure_ascii=False, indent=1)
print('B38_OK', INF)
