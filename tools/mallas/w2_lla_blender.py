"""W2 (parte Blender): corrige el ligamento longitudinal anterior (n1008) donde el hueso asoma por la malla.
No cambia la topología ni el número de vértices: solo desplaza hacia delante, por su normal, los vértices
de los triángulos que dejan hueso a la vista, con una caída suave en los anillos vecinos.
Uso (lo lanza w2_lla.py):
  blender -b --python w2_lla_blender.py -- <ligamento.glb> <salida.glb> <informe.json> <holgura_mm> <hueso1.glb> [hueso2.glb ...]
Con salida = '-' solo mide."""
import bpy, bmesh, sys, json, os, math
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree

a = sys.argv[sys.argv.index('--') + 1:]
LIG, OUT, INFORME, CLEAR = a[0], a[1], a[2], float(a[3]) / 1000.0
HUESOS = a[4:]
# Holgura local (auditoría 2): en estos tramos (altura z de Blender = y del atlas, en m) la deformación de la app mueve el ligamento
# ~1 mm respecto al hueso y 0,1 mm no basta (raya de hueso en T12-L1 con 25 grados de extensión): holgura mayor, en mm.
ZONAS = [(1.04, 1.06, 0.35), (1.09, 1.15, 0.35)]
if os.environ.get('W2_ZONAS') is not None:
    ZONAS = [tuple(float(x) for x in z.split(':')) for z in os.environ['W2_ZONAS'].split(',') if z]
def clr(z):
    c = CLEAR
    for z0, z1, mm in ZONAS:
        if z0 <= z <= z1: c = max(c, mm / 1000.0)
    return c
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

def normales_muestras(V, idx):
    nV = normales_vertice(V) * sg
    T = F[W_FID[idx]]
    vn = nV[T[:, 0]] * W_BAR[idx, 0:1] + nV[T[:, 1]] * W_BAR[idx, 1:2] + nV[T[:, 2]] * W_BAR[idx, 2:3]
    return vn / (np.linalg.norm(vn, axis=1, keepdims=True) + 1e-12)

def confirmado(tree, P, vn):
    """Muestra dentro confirmada: su normal hacia fuera sale del hueso (golpea una cara por dentro) a menos de 30 mm.
    No exige que la malla ósea sea cerrada: los huesos de la mujer tienen agujeros pequeños y la paridad se equivoca."""
    out = np.zeros(len(P), bool)
    for k in range(len(P)):
        d_ = Vector(vn[k]); h = tree.ray_cast(Vector(P[k]), d_, 0.03)
        out[k] = h[0] is not None and h[1].dot(d_) > 0
    return out

def estadisticas(V, etiqueta):
    d = {}
    idx = candidatas(T_TODO, 'hueso+disco'); P = puntos(V, idx)
    ins = dentro_paridad(T_SOLO_HUESO, P)
    ins_d = dentro_paridad(T_TODO, P)
    fs = np.unique(W_FID[idx][ins])
    d['paridad_hueso'] = {'muestras_dentro': int(ins.sum()), 'caras_dentro': int(len(fs)), 'regiones': regiones(fs, V)}
    fd = np.unique(W_FID[idx][ins_d])
    vn_ = normales_muestras(V, idx)
    for nombre_, arb_ in (('confirmado_hueso', T_SOLO_HUESO), ('confirmado_hueso_y_disco', T_TODO)):
        c_ = confirmado(arb_, P, vn_); fc_ = np.unique(W_FID[idx][c_])
        d[nombre_] = {'muestras_dentro': int(c_.sum()), 'caras_dentro': int(len(fc_)), 'regiones': regiones(fc_, V)}
    d['paridad_hueso_y_disco'] = {'muestras_dentro': int(ins_d.sum()), 'caras_dentro': int(len(fd)), 'regiones': regiones(fd, V)}
    for nombre, tree in (('hueso', T_SOLO_HUESO), ('hueso+disco', T_TODO)):
        prof, bad, nm, npt, smin = agrupar(V, tree, 0.0, nombre)       # penetración real (< 0)
        profc, badc, nmc, _, _ = agrupar(V, tree, CLEAR, nombre)       # < holgura
        d[nombre] = {'muestras': npt, 'muestras_dentro': nm, 'prof_max_mm': round(float(prof.max() * 1000), 2),
                     'caras_dentro': int(len(bad)), 'regiones_dentro': regiones(bad, V),
                     'muestras_bajo_holgura': nmc, 'caras_bajo_holgura': int(len(badc)), 'dist_min_mm': round(smin * 1000, 2)}
    return d

# orientación hacia fuera: voto de todas las caras (normal de cara frente al vector desde el centro de la banda
# a esa altura hasta la cara). Se comprueba además que el sentido de giro de las caras es coherente.
fc = V0[F].mean(axis=1); fnn = np.cross(V0[F[:, 1]] - V0[F[:, 0]], V0[F[:, 2]] - V0[F[:, 0]])
fnn /= np.linalg.norm(fnn, axis=1, keepdims=True)
voto = 0
for fi in range(len(F)):
    sel = np.abs(V0[:, 2] - fc[fi, 2]) < 0.010
    voto += np.sign(np.dot(fnn[fi], fc[fi] - V0[sel].mean(axis=0)))
sg = 1.0 if voto >= 0 else -1.0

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
    n0 = normales_vertice(V0) * sg
    ec = {}
    for t in F:
        for k in range(3):
            ec[(int(t[k]), int(t[(k + 1) % 3]))] = ec.get((int(t[k]), int(t[(k + 1) % 3])), 0) + 1
    res['aristas_orientadas_igual'] = sum(1 for (a_, b_), c_ in ec.items() if c_ > 1)   # 0 = orientación coherente
    res['voto_normal_hacia_fuera'] = float(voto) / len(F)
    TOPE = 0.012                               # un vértice no se aleja más de 6 mm de su sitio original
    V = V0.copy(); zona = np.zeros(nv, bool); idx_c = candidatas(T_TODO, 'hueso+disco')
    def elevacion(P, vn):
        """Elevación (m) que necesita cada muestra, medida sobre su normal: si la normal, hacia fuera, sale del hueso
        (golpea una cara por dentro) la muestra está dentro y hay que subir hasta esa cara + holgura; si por detrás
        hay hueso a menos de la holgura, se sube la diferencia."""
        out = np.zeros(len(P))
        for k in range(len(P)):
            p_ = Vector(P[k]); d_ = Vector(vn[k])
            h = T_HUESO.ray_cast(p_, d_, 0.03)
            if h[0] is not None and h[1].dot(d_) > 0:
                out[k] = h[3] + clr(P[k][2]); continue
            ck = clr(P[k][2])
            g = T_HUESO.ray_cast(p_ - d_ * 0.0001, -d_, ck + 0.0001)
            if g[0] is not None and g[1].dot(d_) > 0:
                out[k] = max(0.0, ck - (g[3] - 0.0001))
        return out
    # --- Corrección por campo suave: s[v] (m) es el desplazamiento de cada vértice a lo largo de su normal fija n0.
    # Cada muestra con hueso por dentro impone  sum_c w_c * s[v_c] * (n0_c . vn) >= elevación necesaria  (restricción lineal).
    # Se busca un campo s >= 0 que cumpla todas las restricciones y sea lo más liso posible alternando suavizado entre vecinos
    # y proyección sobre las restricciones. Así el empuje se reparte entre vértices vecinos y las caras casi no giran.
    def muestras_normal(Vc):
        nVc = normales_vertice(Vc) * sg
        Pc = puntos(Vc, idx_c); Tc = F[W_FID[idx_c]]
        vnc = nVc[Tc[:, 0]] * W_BAR[idx_c, 0:1] + nVc[Tc[:, 1]] * W_BAR[idx_c, 1:2] + nVc[Tc[:, 2]] * W_BAR[idx_c, 2:3]
        vnc /= (np.linalg.norm(vnc, axis=1, keepdims=True) + 1e-12)
        return Pc, vnc
    def elevacion_total(Vc):
        Pc, vnc = muestras_normal(Vc)
        lf = elevacion(Pc, vnc)
        ins_ = dentro_paridad(T_HUESO, Pc)
        for k in np.where((lf == 0) & ins_)[0]:
            r_ = T_HUESO.find_nearest(Vector(Pc[k]))
            if r_[0] is not None:
                dv = np.array(r_[0]) - Pc[k]; dl = np.linalg.norm(dv)
                if dl > 1e-9 and np.dot(dv / dl, vnc[k]) > 0.3: vnc[k] = dv / dl; lf[k] = dl + clr(Pc[k][2])
        return Pc, vnc, lf
    vec = [set() for _ in range(nv)]
    for t in F:
        for k in range(3):
            vec[int(t[k])].add(int(t[(k + 1) % 3])); vec[int(t[k])].add(int(t[(k + 2) % 3]))
    A = np.zeros((nv, nv))
    for v in range(nv):
        for u in vec[v]: A[v, u] = 1.0 / len(vec[v])
    SUAV = float(os.environ.get('W2_SUAV', '0.6'))
    res['suavizado'] = SUAV
    Pc, vnc, lf = elevacion_total(V0)
    mal = np.where(lf > 0)[0]
    fid_k = W_FID[idx_c[mal]]; w_k = W_BAR[idx_c[mal]]
    coef = np.stack([w_k[:, c] * np.einsum('ij,ij->i', n0[F[fid_k][:, c]], vnc[mal]) for c in range(3)], axis=1)
    base = lf[mal]
    nucleo = np.unique(F[fid_k].ravel()); zona = np.zeros(nv, bool); zona[nucleo] = True
    fr = set(nucleo.tolist())
    for _ in range(int(os.environ.get('W2_ANILLOS', '1'))):
        nf = set()
        for u in fr: nf |= vec[u]
        for u in nf: zona[u] = True
        fr = nf
    margen = np.zeros(len(mal)); V = V0.copy(); s = np.zeros(nv)
    mejor = (1e9, V0.copy(), s.copy(), 0, 0)
    for outer in range(14):
        L = base + margen + 0.00002
        s = np.zeros(nv)
        for it in range(600):
            s = (1 - SUAV) * s + SUAV * (A @ s); s[~zona] = 0
            val = (coef * s[F[fid_k]]).sum(axis=1)
            viol = L - val
            q = np.where(viol > 1e-7)[0]
            if len(q) == 0 and it > 30: break
            inc = np.zeros(nv)
            for k in q:
                den = (coef[k] ** 2).sum()
                for c in range(3):
                    vi = F[fid_k[k]][c]; d_ = viol[k] * coef[k, c] / den
                    if coef[k, c] > 0 and d_ > inc[vi]: inc[vi] = d_
            s = s + inc; s = np.minimum(s, TOPE)
        V = V0 + s[:, None] * n0
        Pv, vv, lv = elevacion_total(V)
        malv = lv > 0
        res.setdefault('traza', []).append([int(malv.sum()), round(float(lv.max()) * 1000, 3), outer])
        pun = float(lv.sum())
        if pun < mejor[0]: mejor = (pun, V.copy(), s.copy(), outer, int(malv.sum()))
        res['restantes'] = [[round(float(c) * 1000, 1) for c in Pv[k]] + [round(float(lv[k]) * 1000, 2)] + [round(float(np.dot(vv[k], n0[F[W_FID[idx_c[k]]]].mean(axis=0))), 2)] for k in np.where(malv)[0]]
        dbg = []
        for k in np.where(malv)[0][:5]:
            pk = Vector(Pv[k]); nk = Vector(n0[F[W_FID[idx_c[k]]]].mean(axis=0)).normalized()
            hh = T_HUESO.ray_cast(pk, nk, 0.03); hb = T_HUESO.ray_cast(pk, -nk, 0.03); nn = T_HUESO.find_nearest(pk)
            dbg.append({'p': [round(c * 1000, 1) for c in Pv[k]], 'hit_fuera': None if hh[0] is None else [round(hh[3] * 1000, 2), round(hh[1].dot(nk), 2)],
                        'hit_dentro': None if hb[0] is None else [round(hb[3] * 1000, 2), round(hb[1].dot(nk), 2)], 'cercano_mm': round(nn[3] * 1000, 2), 'par': [bool(x) for x in [dentro_paridad(T_HUESO, [Pv[k]])[0]]]})
        res['depuracion'] = dbg
        if not malv.any(): break
        # las muestras que siguen mal (medidas en la malla ya movida) endurecen la restricción de la muestra original más cercana
        resid = np.zeros(len(mal))
        Pm = puntos(V0, idx_c[mal])
        for k in np.where(malv)[0]:
            d2 = np.linalg.norm(Pm - Pv[k], axis=1); j = int(np.argmin(d2)); resid[j] = max(resid[j], lv[k])
        margen += resid * 1.2 + 0.00005 * (resid > 0)
    res['iteraciones'] = outer
    _, V, s, res['mejor_iteracion'], res['muestras_mal_final'] = mejor
    zona = zona | (s > 0)
    mov = np.linalg.norm(V - V0, axis=1)
    res['vertices_movidos'] = int((mov > 1e-9).sum())
    res['desp_max_mm'] = round(float(mov.max() * 1000), 3)
    res['desp_medio_mm_movidos'] = round(float(mov[mov > 1e-9].mean() * 1000), 3)
    res['movidos_fuera_de_zona'] = int(((mov > 1e-9) & ~zona).sum())
    res['vertices_sin_mover'] = int((mov <= 1e-9).sum())
    fn0 = np.cross(V0[F[:, 1]] - V0[F[:, 0]], V0[F[:, 2]] - V0[F[:, 0]]); fn1 = np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]])
    cos = np.einsum('ij,ij->i', fn0, fn1) / (np.linalg.norm(fn0, axis=1) * np.linalg.norm(fn1, axis=1) + 1e-30)
    Af = 0.5 * np.linalg.norm(fn0, axis=1) * 1e6
    gr = np.degrees(np.arccos(np.clip(cos, -1, 1)))
    res['giro_max_caras_mayores_5mm2_grados'] = round(float(gr[Af > 5].max()), 2); res['caras_giro_mayor_25'] = int((gr > 25).sum()); res['caras_giro_mayor_25_mayores_5mm2'] = int(((gr > 25) & (Af > 5)).sum())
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
