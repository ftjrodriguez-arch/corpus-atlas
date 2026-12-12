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
# superficie lisa (corrección de AUDITORIA_W9): los vértices nuevos caen sobre las aristas de la malla de W2, que es facetada; con la normal
# de la cara plana se veían costuras rectangulares de sombreado. Se guardan las normales suaves de los vértices originales (las mismas que
# calcula la app: media de las caras ponderada por área) para llevar después cada vértice nuevo a la curva de su arista (triángulos PN,
# Vlachos 2001: Bézier cúbica que pasa por los dos extremos y es tangente a su plano)
V_ORIG = np.array([v.co[:] for v in bm.verts]); bm.normal_update()
F_ORIG = [[v.index for v in f.verts] for f in bm.faces]
N_ORIG = np.zeros_like(V_ORIG)
for fv in F_ORIG:
    for k in range(1, len(fv) - 1):
        a_, b_, c_ = V_ORIG[fv[0]], V_ORIG[fv[k]], V_ORIG[fv[k + 1]]
        n_ = np.cross(b_ - a_, c_ - a_)
        for i_ in (fv[0], fv[k], fv[k + 1]): N_ORIG[i_] += n_
N_ORIG /= (np.linalg.norm(N_ORIG, axis=1, keepdims=True) + 1e-30)
E_ORIG = sorted({tuple(sorted((fv[k], fv[(k + 1) % len(fv)]))) for fv in F_ORIG for k in range(len(fv))})
ORIG = set(range(len(V_ORIG)))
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
# vértices nuevos a la curva PN de su arista original
bm.verts.ensure_lookup_table()
EA = np.array([V_ORIG[a_] for a_, b_ in E_ORIG]); EB = np.array([V_ORIG[b_] for a_, b_ in E_ORIG])
mov = []
for v in bm.verts:
    if v.index < len(V_ORIG) and np.allclose(v.co[:], V_ORIG[v.index], atol=1e-9): continue
    p = np.array(v.co[:]); d = EB - EA; L2 = (d * d).sum(axis=1); t = np.clip(((p - EA) * d).sum(axis=1) / L2, 0, 1)
    q = EA + d * t[:, None]; e = np.linalg.norm(q - p, axis=1); j = int(np.argmin(e))
    if e[j] > 1e-6: continue                                   # no está sobre una arista original
    i1, i2 = E_ORIG[j]; P1, P2, N1, N2, u = V_ORIG[i1], V_ORIG[i2], N_ORIG[i1], N_ORIG[i2], float(t[j])
    b1 = (2 * P1 + P2 - np.dot(P2 - P1, N1) * N1) / 3; b2 = (2 * P2 + P1 - np.dot(P1 - P2, N2) * N2) / 3
    x = (1 - u) ** 3 * P1 + 3 * (1 - u) ** 2 * u * b1 + 3 * (1 - u) * u * u * b2 + u ** 3 * P2
    mov.append(float(np.linalg.norm(x - p))); v.co = Vector(x)
res['lisa_vertices_movidos'] = len(mov); res['lisa_desp_max_mm'] = round(max(mov) * 1000, 3) if mov else 0
res['lisa_desp_medio_mm'] = round(float(np.mean(mov)) * 1000, 3) if mov else 0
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
