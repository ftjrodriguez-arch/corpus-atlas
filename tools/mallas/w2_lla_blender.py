"""W2 (parte Blender): corrige el ligamento longitudinal anterior (n1008) donde el hueso asoma por la malla.
No cambia la topología ni el número de vértices: solo desplaza hacia delante, por su normal, los vértices
de los triángulos que dejan hueso a la vista, con una caída suave en los anillos vecinos.
Uso (lo lanza w2_lla.py):
  blender -b --python w2_lla_blender.py -- <ligamento.glb> <salida.glb> <informe.json> <holgura_mm> <hueso1.glb> [hueso2.glb ...]
Con salida = '-' solo mide."""
import bpy, bmesh, sys, json, math
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree

a = sys.argv[sys.argv.index('--') + 1:]
LIG, OUT, INFORME, CLEAR = a[0], a[1], a[2], float(a[3]) / 1000.0
HUESOS = a[4:]
SOLO_ID = lambda o: o.name.split('.')[0]
VERT = {f'n{i}' for i in list(range(43, 65)) + [156]}        # huesos: vértebras y sacro
DISCO = {f'n{i}' for i in range(1014, 1037)}                   # discos intervertebrales

def importar(glb):
    antes = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=glb)
    return [o for o in bpy.data.objects if o not in antes and o.type == 'MESH']

bpy.ops.wm.read_factory_settings(use_empty=True)
lig = [o for o in importar(LIG) if SOLO_ID(o) == 'n1008'][0]
conj = {}   # id -> objeto (los huesos de archivos posteriores sustituyen a los anteriores con el mismo id)
for g in HUESOS:
    for o in importar(g):
        if SOLO_ID(o) in VERT | DISCO:
            conj[SOLO_ID(o)] = o

def arbol(ids):
    vs, ps = [], []
    for i in ids:
        o = conj.get(i)
        if o is None: continue
        M = o.matrix_world
        base = len(vs)
        vs += [M @ v.co for v in o.data.vertices]
        ps += [tuple(base + k for k in p.vertices) for p in o.data.polygons]
    return BVHTree.FromPolygons(vs, ps)
T_TODO = arbol(VERT | DISCO)
T_HUESO = T_TODO     # el ligamento se aparta de vértebras, sacro y discos (los discos también asomaban, en azul)
T_SOLO_HUESO = arbol(VERT)

# ---- malla del ligamento
me = lig.data
V0 = np.array([v.co[:] for v in me.vertices], dtype=np.float64)
F = np.array([p.vertices[:] for p in me.polygons], dtype=np.int64)
nv = len(V0)

def normales_vertice(V):
    fn = np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]])
    vn = np.zeros_like(V)
    for k in range(3): np.add.at(vn, F[:, k], fn)
    n = np.linalg.norm(vn, axis=1, keepdims=True); n[n == 0] = 1
    return vn / n

# muestras sobre cada triángulo (cuadrícula baricéntrica de ~1 mm): se generan una vez como pesos
W_FID, W_BAR = [], []
for fi, t in enumerate(F):
    A, B, C = V0[t]
    m = max(np.linalg.norm(B - A), np.linalg.norm(C - B), np.linalg.norm(A - C))
    n = max(2, int(math.ceil(m / 0.001)))
    for i in range(n + 1):
        for j in range(n + 1 - i):
            W_FID.append(fi); W_BAR.append((1 - (i + j) / n, i / n, j / n))
W_FID = np.array(W_FID); W_BAR = np.array(W_BAR)
def puntos(V, idx=None):
    if idx is None: idx = np.arange(len(W_FID))
    T = F[W_FID[idx]]
    return (V[T[:, 0]] * W_BAR[idx, 0:1] + V[T[:, 1]] * W_BAR[idx, 1:2] + V[T[:, 2]] * W_BAR[idx, 2:3])

def holgura(tree, P):
    """Distancia con signo al hueso más cercano (negativa = dentro) usando la normal de la cara más cercana."""
    s = np.empty(len(P)); loc = np.empty((len(P), 3)); nor = np.zeros((len(P), 3))
    for k, p in enumerate(P):
        r = tree.find_nearest(Vector(p))
        if r[0] is None: s[k] = 1; loc[k] = p; continue
        q = np.array(r[0]); nn = np.array(r[1]); d = p - q
        s[k] = float(np.dot(d, nn)) if np.linalg.norm(d) > 1e-9 else -1e-9
        loc[k] = q; nor[k] = nn
    return s, loc, nor

CAND = {}   # candidatas por árbol: muestras a menos de 8 mm del hueso en reposo (los desplazamientos son menores)
def candidatas(tree, nombre):
    if nombre not in CAND:
        P = puntos(V0); idx = []
        for k, p in enumerate(P):
            r = tree.find_nearest(Vector(p))
            if r[0] is not None and r[3] < 0.008: idx.append(k)
        CAND[nombre] = np.array(idx, dtype=np.int64)
    return CAND[nombre]

def malos(V, tree, clear, nombre):
    idx = candidatas(tree, nombre)
    P = puntos(V, idx)
    s, _, _ = holgura(tree, P)
    mal = s < clear
    prof = np.zeros(len(F))
    np.maximum.at(prof, W_FID[idx][mal], clear - s[mal])
    return prof, int(mal.sum()), len(W_FID), float(s.min())

DIRS = [Vector((0.267, 0.534, 0.802)).normalized(), Vector((-0.6, 0.3, -0.74)).normalized(), Vector((0.1, -0.9, 0.42)).normalized()]
def dentro_paridad(tree, P):
    """Muestra dentro del hueso por paridad de cruces con 3 rayos de direcciones distintas (mayoría 2 de 3).
    No depende de las normales de las caras; es la medida independiente del resultado."""
    r = np.zeros(len(P), bool)
    for k, p_ in enumerate(P):
        votos = 0
        for d_ in DIRS:
            o = Vector(p_); n = 0
            for _ in range(12):
                h = tree.ray_cast(o, d_, 0.5)
                if h[0] is None: break
                n += 1; o = h[0] + d_ * 1e-6
            votos += n % 2
        r[k] = votos >= 2
    return r

def agrupar(V, tree, clear, nombre):
    """Cuenta regiones (componentes por triángulos adyacentes) con muestras bajo la holgura y su tamaño en mm."""
    prof, nm, npt, smin = malos(V, tree, clear, nombre)
    bad = np.where(prof > 0)[0]
    return prof, bad, nm, npt, smin

def regiones(bad, V):
    arist = {}
    for fi in bad:
        t = F[fi]
        for k in range(3):
            e = (min(t[k], t[(k + 1) % 3]), max(t[k], t[(k + 1) % 3]))
            arist.setdefault(e, []).append(fi)
    par = {int(f): int(f) for f in bad}
    def raiz(x):
        while par[x] != x: par[x] = par[par[x]]; x = par[x]
        return x
    for fs in arist.values():
        for f2 in fs[1:]: par[raiz(int(f2))] = raiz(int(fs[0]))
    gr = {}
    for f in bad: gr.setdefault(raiz(int(f)), []).append(int(f))
    out = []
    for fs in gr.values():
        vs = np.unique(F[fs].ravel()); c = V[vs].mean(axis=0)
        out.append({'caras': len(fs), 'centro_mm_blender': (c * 1000).round(1).tolist(), 'z_atlas_mm': round(float(c[2] * 1000), 1)})
    return sorted(out, key=lambda r: r['z_atlas_mm'])

def estadisticas(V, etiqueta):
    d = {}
    idx = candidatas(T_TODO, 'hueso+disco'); P = puntos(V, idx)
    ins = dentro_paridad(T_SOLO_HUESO, P)
    ins_d = dentro_paridad(T_TODO, P)
    fs = np.unique(W_FID[idx][ins])
    d['paridad_hueso'] = {'muestras_dentro': int(ins.sum()), 'caras_dentro': int(len(fs)), 'regiones': regiones(fs, V)}
    fd = np.unique(W_FID[idx][ins_d])
    d['paridad_hueso_y_disco'] = {'muestras_dentro': int(ins_d.sum()), 'caras_dentro': int(len(fd)), 'regiones': regiones(fd, V)}
    for nombre, tree in (('hueso', T_SOLO_HUESO), ('hueso+disco', T_TODO)):
        prof, bad, nm, npt, smin = agrupar(V, tree, 0.0, nombre)       # penetración real (< 0)
        profc, badc, nmc, _, _ = agrupar(V, tree, CLEAR, nombre)       # < holgura
        d[nombre] = {'muestras': npt, 'muestras_dentro': nm, 'prof_max_mm': round(float(prof.max() * 1000), 2),
                     'caras_dentro': int(len(bad)), 'regiones_dentro': regiones(bad, V),
                     'muestras_bajo_holgura': nmc, 'caras_bajo_holgura': int(len(badc)), 'dist_min_mm': round(smin * 1000, 2)}
    return d

res = {'ligamento': LIG, 'holgura_mm': CLEAR * 1000, 'vertices': nv, 'caras': len(F)}
# aristas de borde y bucles (topología)
bm = bmesh.new(); bm.from_mesh(me)
res['aristas_borde'] = sum(1 for e in bm.edges if e.is_boundary)
res['caras_total_bmesh'] = len(bm.faces); res['euler'] = len(bm.verts) - len(bm.edges) + len(bm.faces)
bm.free()
res['antes'] = estadisticas(V0, 'antes')

if OUT != '-':
    # ---- corrección: se empuja solo contra el hueso (T_HUESO)
    # Para cada muestra que queda bajo la holgura se calcula el empuje mínimo (norma mínima sobre los tres
    # vértices de su triángulo, según los pesos baricéntricos) en la dirección de la normal del hueso más
    # cercano. Solo se mueven vértices de triángulos con muestras malas; el resto no se toca.
    n0 = normales_vertice(V0)
    # orientación hacia fuera: voto de todas las caras (normal de cara frente al vector desde el centro de la banda
    # a esa altura hasta la cara). Se comprueba además que el sentido de giro de las caras es coherente.
    fc = V0[F].mean(axis=1); fnn = np.cross(V0[F[:, 1]] - V0[F[:, 0]], V0[F[:, 2]] - V0[F[:, 0]])
    fnn /= np.linalg.norm(fnn, axis=1, keepdims=True)
    voto = 0
    for fi in range(len(F)):
        sel = np.abs(V0[:, 2] - fc[fi, 2]) < 0.010
        voto += np.sign(np.dot(fnn[fi], fc[fi] - V0[sel].mean(axis=0)))
    sg = 1.0 if voto >= 0 else -1.0
    n0 = n0 * sg
    ec = {}
    for t in F:
        for k in range(3):
            ec[(int(t[k]), int(t[(k + 1) % 3]))] = ec.get((int(t[k]), int(t[(k + 1) % 3])), 0) + 1
    res['aristas_orientadas_igual'] = sum(1 for (a_, b_), c_ in ec.items() if c_ > 1)   # 0 = orientación coherente
    res['voto_normal_hacia_fuera'] = float(voto) / len(F)
    TOPE = 0.006                               # un vértice no se aleja más de 6 mm de su sitio original
    V = V0.copy(); zona = np.zeros(nv, bool); idx_c = candidatas(T_TODO, 'hueso+disco')
    def elevacion(P, vn):
        """Elevación (m) que necesita cada muestra, medida sobre su normal: si la normal, hacia fuera, sale del hueso
        (golpea una cara por dentro) la muestra está dentro y hay que subir hasta esa cara + holgura; si por detrás
        hay hueso a menos de la holgura, se sube la diferencia."""
        out = np.zeros(len(P))
        for k in range(len(P)):
            p_ = Vector(P[k]); d_ = Vector(vn[k])
            h = T_HUESO.ray_cast(p_, d_, 0.006)
            if h[0] is not None and h[1].dot(d_) > 0:
                out[k] = h[3] + CLEAR; continue
            g = T_HUESO.ray_cast(p_ - d_ * 0.0001, -d_, CLEAR + 0.0001)
            if g[0] is not None and g[1].dot(d_) > 0:
                out[k] = max(0.0, CLEAR - (g[3] - 0.0001))
        return out
    mejor = (1e9, V.copy(), zona.copy(), 0)
    for it in range(60):
        nV = normales_vertice(V) * sg
        P = puntos(V, idx_c); T = F[W_FID[idx_c]]
        vn = nV[T[:, 0]] * W_BAR[idx_c, 0:1] + nV[T[:, 1]] * W_BAR[idx_c, 1:2] + nV[T[:, 2]] * W_BAR[idx_c, 2:3]
        vn /= (np.linalg.norm(vn, axis=1, keepdims=True) + 1e-12)
        lift = elevacion(P, vn)
        # muestras que la paridad da por dentro y que la normal no resolvió: se sacan por el punto más cercano de la superficie
        ins_ = dentro_paridad(T_HUESO, P)
        for k in np.where((lift == 0) & ins_)[0]:
            if True:
                r_ = T_HUESO.find_nearest(Vector(P[k]))
                if r_[0] is not None:
                    dv = np.array(r_[0]) - P[k]; dl = np.linalg.norm(dv)
                    if dl > 1e-9: vn[k] = dv / dl; lift[k] = dl + CLEAR
        mal = np.where(lift > 0)[0]
        res['iteraciones'] = it
        res.setdefault('traza', []).append([int(len(mal)), round(float(lift.max()) * 1000, 2)])
        puntaje = float(lift.sum())
        if puntaje < mejor[0]: mejor = (puntaje, V.copy(), zona.copy(), it)
        if len(mal) == 0: break
        D = np.zeros((nv, 3))
        for k in mal:
            fid = W_FID[idx_c[k]]; w = W_BAR[idx_c[k]]
            paso = vn[k] * (lift[k] + 0.00002) / np.dot(w, w)   # +0,02 mm de margen
            for c in range(3):
                vi = F[fid][c]; cand = paso * w[c]
                if np.linalg.norm(cand) > np.linalg.norm(D[vi]): D[vi] = cand
        V = V + D
        dd = V - V0; nn_ = np.linalg.norm(dd, axis=1); ex = nn_ > TOPE
        V[ex] = V0[ex] + dd[ex] * (TOPE / nn_[ex])[:, None]
        zona[np.unique(D.nonzero()[0])] = True
    _, V, zona, res['mejor_iteracion'] = mejor
    mov = np.linalg.norm(V - V0, axis=1)
    res['vertices_movidos'] = int((mov > 1e-9).sum())
    res['desp_max_mm'] = round(float(mov.max() * 1000), 3)
    res['desp_medio_mm_movidos'] = round(float(mov[mov > 1e-9].mean() * 1000), 3)
    res['movidos_fuera_de_zona'] = int(((mov > 1e-9) & ~zona).sum())
    res['vertices_sin_mover'] = int((mov <= 1e-9).sum())
    fn0 = np.cross(V0[F[:, 1]] - V0[F[:, 0]], V0[F[:, 2]] - V0[F[:, 0]]); fn1 = np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]])
    cos = np.einsum('ij,ij->i', fn0, fn1) / (np.linalg.norm(fn0, axis=1) * np.linalg.norm(fn1, axis=1) + 1e-30)
    res['normales_invertidas'] = int((cos <= 0).sum()); res['giro_max_cara_grados'] = round(float(np.degrees(np.arccos(np.clip(cos.min(), -1, 1)))), 2)
    for v, p in zip(me.vertices, V): v.co = Vector(p)
    me.update()
    res['despues'] = estadisticas(V, 'despues')
    bpy.ops.object.select_all(action='DESELECT'); lig.select_set(True); bpy.context.view_layer.objects.active = lig
    # los objetos de hueso no se exportan: solo el ligamento
    bpy.ops.export_scene.gltf(filepath=OUT, export_format='GLB', use_selection=True,
        export_draco_mesh_compression_enable=True, export_draco_mesh_compression_level=7,
        export_draco_position_quantization=13, export_draco_color_quantization=8,
        export_draco_normal_quantization=8, export_draco_texcoord_quantization=8, export_draco_generic_quantization=8,
        export_normals=False, export_texcoords=False, export_materials='NONE', export_yup=True,
        export_vertex_color='ACTIVE', export_active_vertex_color_when_no_material=True, export_apply=False,
        export_tangents=False, export_cameras=False, export_lights=False, export_extras=False)
json.dump(res, open(INFORME, 'w'), ensure_ascii=False, indent=1)
print('W2_OK', INFORME)
