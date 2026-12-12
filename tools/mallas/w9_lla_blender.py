"""W9 (parte Blender): subdivide el ligamento longitudinal anterior (n1008) a la altura de cada disco para que ningún triángulo
vaya de un disco a otro por encima del cuerpo vertebral (ESPEC_W9 §5.1.2). Parte del resultado de W2 (la malla ya corregida).
Para cada disco: eje del disco (dirección de menor extensión de sus vértices), y alturas de su borde anterior (vértices del 25 %
más anterior) a lo largo de ese eje. Se corta el ligamento con planos perpendiculares al eje en el borde inferior, el superior y
en VC_CORTES intermedios, solo en las caras a menos de RADIO del centro del disco. Los vértices nuevos quedan sobre las caras
antiguas: la superficie (y su holgura con el hueso) no cambia. Después se triangula.
Uso (lo lanza w9_lla.py):
  blender -b --python w9_lla_blender.py -- <ligamento.glb> <salida.glb> <informe.json> <hueso_o_disco1.glb> [...]"""
import bpy, bmesh, sys, json
import numpy as np
from mathutils import Vector

a = sys.argv[sys.argv.index('--') + 1:]
LIG, OUT, INFORME = a[0], a[1], a[2]
PIEZAS = a[3:]
CORTES = [0.0, 1 / 3, 2 / 3, 1.0]     # fracciones de la altura anterior del disco donde se corta
RADIO = 0.04                          # m: caras del ligamento que puede cortar el plano de un disco
SOLO_ID = lambda o: o.name.split('.')[0]
DISCO = {f'n{i}' for i in range(1014, 1037)}

def importar(glb):
    antes = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=glb)
    return [o for o in bpy.data.objects if o not in antes and o.type == 'MESH']

bpy.ops.wm.read_factory_settings(use_empty=True)
lig = [o for o in importar(LIG) if SOLO_ID(o) == 'n1008'][0]
discos = {}
for g in PIEZAS:
    for o in importar(g):
        if SOLO_ID(o) in DISCO: discos[SOLO_ID(o)] = o

M = lig.matrix_world; Mi = M.inverted()
me = lig.data
bm = bmesh.new(); bm.from_mesh(me)
res = {'ligamento': LIG, 'vertices_antes': len(bm.verts), 'caras_antes': len(bm.faces), 'discos': {}}
# centro de la banda (para saber qué lado es anterior): el ligamento va por delante de los discos
for did in sorted(discos):
    o = discos[did]
    P = np.array([(o.matrix_world @ v.co)[:] for v in o.data.vertices])
    c = P.mean(axis=0)
    U, S, Vt = np.linalg.svd(P - c, full_matrices=False)
    ax = Vt[2]                                     # eje del disco: la dirección más corta
    if ax[2] < 0: ax = -ax                         # hacia arriba (z de Blender = y del atlas)
    # sentido anterior: hacia el ligamento (vértices del ligamento a menos de 4 cm)
    L = np.array([(M @ v.co)[:] for v in bm.verts])
    cerca = L[np.linalg.norm(L - c, axis=1) < RADIO]
    if len(cerca) < 3:
        res['discos'][did] = 'sin ligamento cerca'; continue
    ant = cerca.mean(axis=0) - c; ant -= ax * np.dot(ant, ax); ant /= (np.linalg.norm(ant) + 1e-12)
    pa = (P - c) @ ant; sel = pa >= np.quantile(pa, 0.75)       # borde anterior del disco
    h = (P[sel] - c) @ ax; h0, h1 = float(h.min()), float(h.max())
    hechos = 0
    for f in CORTES:
        co = c + ax * (h0 + (h1 - h0) * f)
        # caras del ligamento cerca del disco (en coordenadas locales del objeto)
        caras = [fa for fa in bm.faces if np.linalg.norm(np.array((M @ fa.calc_center_median())[:]) - c) < RADIO]
        if not caras: continue
        geom = list({e for fa in caras for e in fa.edges}) + caras + list({v for fa in caras for v in fa.verts})
        coL = Mi @ Vector(co); noL = (Mi.to_3x3() @ Vector(ax)).normalized()
        bmesh.ops.bisect_plane(bm, geom=geom, plane_co=coL, plane_no=noL, dist=1e-5)
        hechos += 1
    res['discos'][did] = {'altura_anterior_mm': round((h1 - h0) * 1000, 2), 'cortes': hechos}
bmesh.ops.triangulate(bm, faces=bm.faces[:])
res['vertices_despues'] = len(bm.verts); res['caras_despues'] = len(bm.faces)
# calidad: triángulos muy pequeños o casi degenerados
ar = np.array([f.calc_area() for f in bm.faces]) * 1e6
res['area_min_mm2'] = round(float(ar.min()), 4); res['caras_menores_0_01_mm2'] = int((ar < 0.01).sum())
bm.to_mesh(me); bm.free(); me.update()
bpy.ops.object.select_all(action='DESELECT'); lig.select_set(True); bpy.context.view_layer.objects.active = lig
bpy.ops.export_scene.gltf(filepath=OUT, export_format='GLB', use_selection=True,
    export_draco_mesh_compression_enable=True, export_draco_mesh_compression_level=7,
    export_draco_position_quantization=13, export_draco_color_quantization=8,
    export_draco_normal_quantization=8, export_draco_texcoord_quantization=8, export_draco_generic_quantization=8,
    export_normals=False, export_texcoords=False, export_materials='NONE', export_yup=True,
    export_vertex_color='ACTIVE', export_active_vertex_color_when_no_material=True, export_apply=False,
    export_tangents=False, export_cameras=False, export_lights=False, export_extras=False)
json.dump(res, open(INFORME, 'w'), ensure_ascii=False, indent=1)
print('W9_OK', INFORME)
