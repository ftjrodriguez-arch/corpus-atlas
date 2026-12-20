"""B3.8 (parte Blender): piel de la mujer (m2/piel_f.txt) sin la deformación de la pelvis en el miembro superior.

Uso (lo lanza b38_warp_mujer.py):  blender -b --python b38_piel_mujer_blender.py -- <piel.glb> <piel_f.glb> <salida.glb|-> <informe.json> <xbrazo>
La piel de la mujer es otra malla (ids F<n>), pero en el brazo cada pieza corresponde vértice a vértice con la del hombre (n<n>).
pelvis_warp.py solo actúa a menos de 9 cm de su caja pélvica (lo = -0,16 0,76 -0,12; hi = 0,16 1,04 0,10, coordenadas del atlas);
en las piezas del miembro superior (ver brazo()) los vértices dentro de ese alcance vuelven a la posición del hombre,
PERO con una franja de transición suave (LT) desde las costuras con piezas que no cambian (tronco): allí la piel conserva la posición de la
mujer y así los bordes cosidos siguen cosidos. El resto (otros retoques de la piel de la mujer, p. ej. en la mano) no cambia."""
import bpy, sys, json
import numpy as np
a = sys.argv[sys.argv.index('--') + 1:]
GM, GF, OUT, INF, XB = a[0], a[1], a[2], a[3], float(a[4])  # a[5] opcional: franja de transición LT (m)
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
from mathutils.kdtree import KDTree
LT = float(a[5]) if len(a) > 5 else 0.05  # longitud de la franja de transición (m) desde las costuras con piezas que no cambian
ALC2 = 0.12  # más allá de ALC la diferencia mujer-hombre ya es < 0,05 mm: la máscara no deja escalón
# 1) qué piezas vuelven al hombre (las demás quedan tal cual y mantienen su costura con las vecinas)
cand = {}
for k, o in sorted(F.items()):
    V = arr(o)
    if not brazo(V): continue
    X = np.c_[V[:, 0], V[:, 2], -V[:, 1]]  # Blender -> atlas
    d = np.linalg.norm(np.maximum(np.maximum(LO - X, X - HI), 0), axis=1)
    if not (d < ALC).any(): continue  # fuera del alcance de la deformación (mano, uñas)
    km = 'n' + k[1:]; assert k[0] == 'F' and km in M, f'{k}: sin pieza del hombre'
    Wm = arr(M[km])
    if len(Wm) != len(V):  # pieza retocada solo en la mujer (uñas): sin correspondencia; se anota y se deja
        rep[k] = {'sin_correspondencia': True, 'en_alcance': int((d < ALC).sum()), 'dist_caja_min_mm': round(float(d.min() * 1000), 1)}; continue
    D = V - Wm; assert np.linalg.norm(D, axis=1).max() < 0.03, f'{k}: la correspondencia por índice no vale'
    if not ((d < ALC) & (np.linalg.norm(D, axis=1) > 1e-7)).any(): continue
    cand[k] = (V, Wm, d, km)
# 2) costuras. En la base la piel de la mujer está cosida (vértices de dos piezas en la misma posición). Si dos piezas pasan al hombre y
#    el hombre tiene esa costura abierta, ambos vértices van a la media de sus posiciones en el hombre (costura cerrada, a <= la mitad del hueco).
#    Si el vecino NO cambia (tronco), el vértice es ancla: conserva la posición de la mujer y la mezcla sube desde 0 con la distancia.
pos = []; own = []; MP = []  # posición de la mujer, pieza y posición que tendría en el hombre (la misma si la pieza no cambia)
for k, o in F.items():
    V = arr(o); Q = cand[k][1] if k in cand else V
    for p, q in zip(V.tolist(), Q.tolist()): pos.append(p); own.append(k); MP.append(q)
MP = np.array(MP); kd = KDTree(len(pos))
for i, p in enumerate(pos): kd.insert(p, i)
kd.balance()
anc = []; TG = {}
for k, (V, Wm, d, km) in cand.items():
    T = Wm.copy()
    for i, p in enumerate(V.tolist()):
        cl = [j for (_, j, _) in kd.find_range(p, 5e-5)]
        if any(own[j] not in cand for j in cl): anc.append(p)
        elif len(cl) > 1: T[i] = MP[cl].mean(axis=0)
    TG[k] = T
kda = KDTree(len(anc))
for i, p in enumerate(anc): kda.insert(p, i)
kda.balance()
def suave(t):
    t = min(max(t, 0.0), 1.0); return t * t * (3 - 2 * t)
# 3) mezcla: s = 0 en la costura, 1 a LT de ella (función de la posición: las piezas que comparten borde reciben el mismo valor)
for k, (V, Wm, d, km) in cand.items():
    o = F[k]
    s = np.array([suave(kda.find(p)[2] / LT) if anc else 1.0 for p in V]); s[d >= ALC2] = 0.0
    N = V + (TG[k] - V) * s[:, None]
    for i, v in enumerate(o.data.vertices): v.co = N[i].tolist()
    o.data.update(); mod.append(k)
    ch = np.linalg.norm(N - V, axis=1) * 1000; D = V - Wm
    rep[k] = {'hombre': km, 'vertices': int(len(V)), 'en_alcance': int((d < ALC).sum()), 'cambio_max_mm': round(float(ch.max()), 2),
              'vertices_con_mezcla_parcial': int(((s > 0) & (s < 1)).sum()), 'dif_residual_max_mm': round(float(np.linalg.norm(N - Wm, axis=1).max() * 1000), 2),
              'cierre_costura_max_mm': round(float(np.linalg.norm(TG[k] - Wm, axis=1).max() * 1000), 2)}
# 4) medida: bordes abiertos (aristas de una sola cara) cuya distancia al borde de otra pieza pasa de <= 0,5 mm a > 0,5 mm (por índice de vértice)
def bordes_gap(P):
    pts = []; own_ = []
    for k, o in F.items():
        V = P[k]; key = {}; rp = np.arange(len(V))
        for i, p in enumerate(np.round(V * 1e5).astype(np.int64)): rp[i] = key.setdefault(tuple(p), i)
        cnt = {}
        for pl in o.data.polygons:
            vs = [rp[x] for x in pl.vertices]
            for i in range(len(vs)):
                e = tuple(sorted((vs[i], vs[(i + 1) % len(vs)])))
                if e[0] != e[1]: cnt[e] = cnt.get(e, 0) + 1
        for x in sorted({x for e, c in cnt.items() if c == 1 for x in e}): pts.append((k, x, V[x]))
    kdb = KDTree(len(pts))
    for i, (_, _, p) in enumerate(pts): kdb.insert(p.tolist(), i)
    kdb.balance(); g = {}
    for i, (k, x, p) in enumerate(pts):
        best = 9.0
        for (_, j, dd) in kdb.find_n(p.tolist(), 12):
            if pts[j][0] != k: best = dd; break
        g[(k, x)] = best
    return g
PA = {k: arr(o) for k, o in F.items()}  # ya con la mezcla aplicada
PB = {k: (cand[k][0] if k in cand else PA[k]) for k in F}
gB = bordes_gap(PB); gA = bordes_gap(PA)
nuevos = sorted(((round(gA[kk] * 1000, 3), kk[0], round(gB[kk] * 1000, 3)) for kk in gA if gA[kk] > 0.0005 and gB[kk] <= 0.0005), reverse=True)
rep['_bordes_nuevos_abiertos_mas_de_0_5mm'] = {'n': len(nuevos), 'peores_(mm,pieza,antes_mm)': nuevos[:10]}
print('B38_BORDES nuevos', len(nuevos), nuevos[:10])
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
