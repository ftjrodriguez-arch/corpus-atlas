"""B3.5b (parte Blender): retináculos extensores del tobillo como bandas con grosor que pasan por encima de los tendones.

Anatomía (pendiente de revisión profesional):
- Gray, Anatomía para estudiantes (PDF 673, pág. 647, fig. 6.106): el retináculo extensor superior es un engrosamiento de la fascia
  profunda justo por encima del tobillo, insertado en los bordes anteriores del peroné y de la tibia. El inferior tiene forma de Y: su
  base se inserta en la cara lateral de la superficie superior del calcáneo, cruza en sentido medial sobre el pie y un brazo va al
  maléolo medial y el otro rodea el borde medial del pie hasta la aponeurosis plantar. Sujetan los tendones extensores al tobillo y
  evitan que se arqueen. Por debajo pasan el extensor largo de los dedos y el peroneo tercero (compartimento lateral), la arteria
  dorsal del pie, el extensor largo del dedo gordo y el tibial anterior.
- Latarjet (PDF 845-846): el tibial anterior y el extensor largo del dedo gordo pasan por debajo de los retináculos superior e
  inferior; el extensor largo de los dedos, por debajo del retináculo anterior del tarso.
- Netter (PDF 566-567): retináculos extensores superior e inferior sobre las vainas del tibial anterior y del extensor largo de los
  dedos y tercer peroneo.
- Grosor (1,0 mm) y anchura (superior 26 mm; brazos del inferior 12-14 mm): no están en esos libros. NO CONFIRMADO; rango plausible
  0,5-1,5 mm de grosor. La posición y los extremos salen de la malla original de Z-Anatomy.

Método (por cada banda y lado): la banda va de un extremo lateral A a uno medial B. Se corta el tobillo con planos perpendiculares a
la dirección de los tendones d (cada 1,5 mm a lo ancho de la banda); en cada corte se toman los puntos de tendones, vainas, nervio
peroneo profundo y huesos cercanos al segmento AB, se calcula la envolvente convexa superior (la banda tensa por encima de todo) entre
A y B, se aparta 0,5 mm (holgura) y se le da 1,0 mm de grosor. Las filas forman un sólido cerrado. El inferior en Y es la unión
(booleana exacta) de dos brazos que comparten la base del calcáneo: base -> maléolo medial y base -> borde medial del pie.
Uso (lo lanza b35b_retinaculos.py):
  blender -b --python b35b_retinaculos_blender.py -- <salida.glb|-> <informe.json> <paquete_a_sustituir.glb> [otros.glb ...]"""
import bpy, bmesh, sys, json, math
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree

a = sys.argv[sys.argv.index('--') + 1:]
OUT, INF, GLBS = a[0], a[1], a[2:]
G, T = 0.5, 1.0                 # holgura y grosor (mm)
PASO_U, NS = 1.5, 48            # separación entre cortes (mm) y puntos por corte
ALISA = 30                      # pasadas del alisado que solo sube
RAD = 50.0                      # radio alrededor del segmento AB en el que cuenta la geometría (mm)
LADOS = {
 'R': dict(sup='n1925', inf='n1927', ten=['n1856', 'n1858', 'n1852', 'n1853', 'n1857'], extra=['n3241', 'n2048', 'n2049'],
           hueso=['n154', 'n155', 'n94', 'n95', 'n96', 'n97', 'n98', 'n99', 'n100', 'n101', 'n102', 'n103', 'n104', 'n105'], sg=1),
 'L': dict(sup='n1940', inf='n1942', ten=['n1859', 'n1861', 'n1854', 'n1855', 'n1860'], extra=['n3244', 'n2050', 'n2051'],
           hueso=['n269', 'n270', 'n210', 'n211', 'n212', 'n213', 'n214', 'n215', 'n216', 'n217', 'n218', 'n219', 'n220', 'n221'], sg=-1)}
TIBIA, PERONE, PIE = 0, 1, slice(2, None)
ID = lambda o: o.name.split('.')[0]
bpy.ops.wm.read_factory_settings(use_empty=True)
OB = {}
for g in GLBS:   # la primera aparición de cada id manda (los retináculos salen del primer paquete)
    antes = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=g)
    for o in [o for o in bpy.data.objects if o not in antes]:
        if o.type != 'MESH' or ID(o) in OB: bpy.data.objects.remove(o); continue
        assert o.matrix_world == o.matrix_world.Identity(4), 'se esperaba transformación identidad'
        OB[ID(o)] = o
# atlas (x,y,z) en mm  <->  Blender (x, -z, y) en m
def at(o):
    v = np.array([vv.co[:] for vv in o.data.vertices], float); return np.stack([v[:, 0], v[:, 2], -v[:, 1]], 1) * 1000
def bl(P): P = np.asarray(P) / 1000; return np.stack([P[:, 0], -P[:, 2], P[:, 1]], 1)
def caras(o): return np.array([tuple(p.vertices) for p in o.data.polygons if len(p.vertices) == 3], int)
def nrm(v): return v / (np.linalg.norm(v) or 1)

def corte(V, F, p0, n):
    """puntos donde los triángulos cortan el plano (p0, n)"""
    d = (V - p0) @ n; out = []
    for i, j in ((0, 1), (1, 2), (2, 0)):
        a_, b_ = F[:, i], F[:, j]; s = (d[a_] > 0) != (d[b_] > 0)
        if s.any():
            t = (d[a_[s]] / (d[a_[s]] - d[b_[s]]))[:, None]; out.append(V[a_[s]] + t * (V[b_[s]] - V[a_[s]]))
    return np.concatenate(out) if out else np.zeros((0, 3))

def envolvente_sup(P):
    """envolvente convexa superior de puntos 2D (s,h) ordenados por s"""
    P = P[np.lexsort((P[:, 1], P[:, 0]))]; H = []
    for p in P:
        while len(H) >= 2 and (H[-1][0] - H[-2][0]) * (p[1] - H[-2][1]) - (H[-1][1] - H[-2][1]) * (p[0] - H[-2][0]) >= 0: H.pop()
        H.append(p)
    return np.array(H)

def remuestrea(C, n):
    L = np.r_[0, np.cumsum(np.linalg.norm(np.diff(C, axis=0), axis=1))]
    t = np.linspace(0, L[-1], n); return np.stack([np.interp(t, L, C[:, 0]), np.interp(t, L, C[:, 1])], 1)

def banda(A, B, d, ancho, mallas, centro_hueso, ext_b=0.0, fijo_a=False):
    """sólido de la banda: devuelve (vértices atlas mm, caras) y datos de control"""
    e1 = nrm(B - A); d = nrm(d - (d @ e1) * e1); o = np.cross(d, e1)
    M = (A + B) / 2
    if o @ np.array([0, 0.3, 1.0]) < 0: o = -o          # hacia fuera = hacia delante y arriba (cara anterior del tobillo y dorso del pie)
    L = np.linalg.norm(B - A); sA, sB = -L / 2, L / 2 + ext_b
    us = np.arange(-ancho / 2, ancho / 2 + 1e-6, PASO_U); us = us - us.mean()
    sk = np.linspace(sA, sB, NS); Hg = []
    for u in us:
        p0 = M + u * d; pts = []
        for V, F in mallas:
            Q = corte(V, F, p0, d)
            if len(Q): pts.append(Q)
        Q = np.concatenate(pts) if pts else np.zeros((0, 3))
        s = (Q - p0) @ e1; h = (Q - p0) @ o
        # cerca del segmento: dentro de [sA, sB] y a menos de RAD de la recta
        k = (s >= sA) & (s <= sB) & (np.abs(h) < RAD)
        S2 = np.stack([s[k], h[k]], 1)
        for se in (sA, sB):   # extremo sin geometría: se usa el propio punto de inserción (en la bifurcación, siempre)
            if not len(S2) or np.abs(S2[:, 0] - se).min() > 1.5 or (fijo_a and se == sA): S2 = np.vstack([S2, [[se, 0.0]]])
        # en cada extremo solo cuenta el punto más alto (si no, la envolvente baja en vertical por dentro del hueso)
        for lo, hi in ((sA - 1, sA + 1.5), (sB - 1.5, sB + 1)):
            k = (S2[:, 0] >= lo) & (S2[:, 0] <= hi)
            if k.sum() > 1: top = S2[k][np.argmax(S2[k][:, 1])]; S2 = np.vstack([S2[~k], top[None]])
        Hh = envolvente_sup(S2); Hg.append(np.interp(sk, Hh[:, 0], Hh[:, 1]))
    # banda tensa: alisado que solo sube (rellena los valles entre cortes vecinos sin bajar de la envolvente)
    H = np.array(Hg)
    for _ in range(ALISA):
        H[1:-1] = np.maximum(H[1:-1], (H[:-2] + H[2:]) / 2)
        H[:, 1:-1] = np.maximum(H[:, 1:-1], (H[:, :-2] + H[:, 2:]) / 2)
    P = M + us[:, None, None] * d + sk[None, :, None] * e1 + H[:, :, None] * o
    ds = np.gradient(P, axis=1); du = np.gradient(P, axis=0) if len(us) > 1 else np.broadcast_to(d, P.shape)
    N3 = np.cross(du, ds); N3 /= np.linalg.norm(N3, axis=2)[:, :, None]
    N3[(N3 @ o) < 0] *= -1
    capas = [(P[i] + G * N3[i], P[i] + (G + T) * N3[i], P[i] + (G + T / 2) * N3[i]) for i in range(len(us))]
    nu, ns = len(capas), NS
    V = np.concatenate([np.concatenate([c[0] for c in capas]), np.concatenate([c[1] for c in capas])])
    I = lambda iu, js, lay: lay * nu * ns + iu * ns + js
    F = []
    for iu in range(nu - 1):
        for js in range(ns - 1):
            F.append((I(iu, js, 0), I(iu, js + 1, 0), I(iu + 1, js + 1, 0), I(iu + 1, js, 0)))
            F.append((I(iu, js, 1), I(iu + 1, js, 1), I(iu + 1, js + 1, 1), I(iu, js + 1, 1)))
    for js in range(ns - 1):
        F.append((I(0, js, 0), I(0, js, 1), I(0, js + 1, 1), I(0, js + 1, 0)))
        F.append((I(nu - 1, js, 0), I(nu - 1, js + 1, 0), I(nu - 1, js + 1, 1), I(nu - 1, js, 1)))
    for iu in range(nu - 1):
        F.append((I(iu, 0, 0), I(iu + 1, 0, 0), I(iu + 1, 0, 1), I(iu, 0, 1)))
        F.append((I(iu, ns - 1, 0), I(iu, ns - 1, 1), I(iu + 1, ns - 1, 1), I(iu + 1, ns - 1, 0)))
    return V, F, capas[len(capas) // 2][2], dict(A=A.round(1).tolist(), B=B.round(1).tolist(), d=d.round(3).tolist(), o=o.round(3).tolist(), L=round(float(L), 1), cortes=nu)

def objeto(nombre, V, F):
    me = bpy.data.meshes.new(nombre); bm = bmesh.new()
    vs = [bm.verts.new(p) for p in bl(V)]
    for f in F: bm.faces.new([vs[i] for i in f])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(me); bm.free()
    ob = bpy.data.objects.new(nombre, me); bpy.context.scene.collection.objects.link(ob); return ob

def union(o1, o2):
    for solver in ('EXACT', 'FLOAT'):
        m = o1.modifiers.new('u', 'BOOLEAN'); m.object = o2; m.operation = 'UNION'; m.solver = solver
        bpy.context.view_layer.objects.active = o1
        dg = bpy.context.evaluated_depsgraph_get(); n = len(o1.evaluated_get(dg).data.vertices)
        if n > 0: bpy.ops.object.modifier_apply(modifier='u'); bpy.data.objects.remove(o2); return solver
        o1.modifiers.remove(m)
    raise RuntimeError('la unión booleana ha fallado')

def dir_tendones(Ts, A, B):
    """dirección media de los tendones cerca del segmento AB (componente principal, hacia abajo)"""
    acc = np.zeros(3)
    for V in Ts:
        ab = B - A; t = np.clip(((V - A) @ ab) / (ab @ ab), 0, 1); dd = np.linalg.norm(V - (A + t[:, None] * ab), axis=1)
        P = V[dd < 35]
        if len(P) < 20: continue
        w, U = np.linalg.eigh(np.cov((P - P.mean(0)).T)); v = U[:, -1]
        acc += v if v[1] < 0 else -v
    return nrm(acc)

rep = {}
DBG = []
for S, C in LADOS.items():
    if C['sup'] not in OB: continue
    sg = C['sg']; xm = lambda P: P[:, 0] * sg          # coordenada medial (mayor = más medial)
    Hs = [(at(OB[h]), caras(OB[h])) for h in C['hueso'] if h in OB]
    Ts = [(at(OB[t]), caras(OB[t])) for t in C['ten'] + C['extra'] if t in OB]
    Ten = [at(OB[t]) for t in C['ten'] if t in OB]
    R0s, R0i = at(OB[C['sup']]), at(OB[C['inf']])
    r = rep.setdefault(S, {'faltan': [x for x in C['hueso'] + C['ten'] + C['extra'] if x not in OB]})
    # ---- superior: de peroné a tibia, plano horizontal (tendones verticales); anchura 26 mm centrada en la original
    A = R0s[xm(R0s) <= xm(R0s).min() + 4].mean(0); B = R0s[xm(R0s) >= xm(R0s).max() - 4].mean(0)
    yc = (R0s[:, 1].min() + R0s[:, 1].max()) / 2 - 2; A[1] = B[1] = yc
    cen = np.concatenate([Hs[TIBIA][0], Hs[PERONE][0]]); cen = cen[np.abs(cen[:, 1] - yc) < 15].mean(0)
    Vs, Fs, _, inf_s = banda(A, B, np.array([0, 1.0, 0]), 26, Ts + Hs[:2], cen)
    # ---- inferior en Y: base en el calcáneo (lo más bajo de la original), brazo al maléolo medial y brazo al borde medial del pie
    S0 = R0i[R0i[:, 1] <= R0i[:, 1].min() + 8].mean(0)
    P = R0i[np.argmax(xm(R0i) + R0i[:, 1])] + np.array([0, -10.0, 0])   # borde anterior del maléolo medial, a media altura (el extremo
    # alto de la original dejaba el brazo sobre el tibial anterior a 4 mm del superior: sin sitio para que el tendón pase de la tibia al pie)
    D0 = R0i[np.argmax(xm(R0i) - R0i[:, 1])]                    # extremo medial bajo (borde medial del pie)
    D = D0 + np.array([4.0 * sg, -10.0, -2.0])                  # rodea el borde medial hacia la planta (Gray: aponeurosis plantar)
    talo = Hs[2][0]; cen_i = talo.mean(0)
    pie = Ts + [Hs[0]] + Hs[2:]                                  # sin peroné: la base pasa por delante del maléolo lateral
    dP = dir_tendones(Ten, S0, P)
    V1, F1, mid1, inf_p = banda(S0, P, dP, 14, pie, cen_i)
    # bifurcación: sobre el brazo del maléolo, al 40 % de su recorrido desde la base (medial al extensor largo de los dedos)
    Lm = np.r_[0, np.cumsum(np.linalg.norm(np.diff(mid1, axis=0), axis=1))]; J = mid1[np.searchsorted(Lm, 0.40 * Lm[-1])]
    dD = dir_tendones(Ten, J, D)
    V2, F2, _, inf_d = banda(J, D, dD, 12, Ts + Hs[2:], cen_i, fijo_a=True)
    inf_d['bifurcacion'] = J.round(1).tolist()
    r['superior'] = inf_s; r['brazo_maleolo'] = inf_p; r['brazo_pie'] = inf_d
    # colores: los del vértice original más cercano
    def color_orig(o):
        me = o.data; ca = me.color_attributes.active_color
        if ca is None: return None, None
        col = np.zeros((len(me.vertices), 4)); cnt = np.zeros(len(me.vertices))
        if ca.domain == 'CORNER':
            for lo in me.loops: col[lo.vertex_index] += ca.data[lo.index].color; cnt[lo.vertex_index] += 1
        else:
            for i, c in enumerate(ca.data): col[i] = c.color; cnt[i] = 1
        return col / np.maximum(cnt, 1)[:, None], (ca.name, ca.domain, ca.data_type)
    for nombre, R0, partes in ((C['sup'], R0s, [(Vs, Fs)]), (C['inf'], R0i, [(V1, F1), (V2, F2)])):
        o0 = OB[nombre]; col0, tipo = color_orig(o0)
        obs = [objeto(f'{nombre}_t{k}', V, F) for k, (V, F) in enumerate(partes)]
        for x in obs[1:]: union(obs[0], x)
        nuevo = obs[0]; me = nuevo.data
        bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.triangulate(bm, faces=bm.faces); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-6)
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(me); bm.free()
        if col0 is not None:
            Vn = at(nuevo); idx = np.argmin(((Vn[:, None, :] - R0[None]) ** 2).sum(2), 1)
            ca = me.color_attributes.new(tipo[0], tipo[2], 'CORNER')
            for lo in me.loops: ca.data[lo.index].color = tuple(col0[idx[lo.vertex_index]])
            me.color_attributes.active_color = ca
        # sustituye la geometría del original (mismo nombre de nodo)
        viejo = o0.data; o0.data = me; bpy.data.objects.remove(nuevo); bpy.data.meshes.remove(viejo)
        # control: cerrado, tendones dentro del sólido, holgura mínima tendón-banda y banda dentro del hueso
        bm = bmesh.new(); bm.from_mesh(me)
        borde = sum(1 for e in bm.edges if len(e.link_faces) != 2)
        arbol = BVHTree.FromBMesh(bm); bm.free()
        def dentro(Pts, arbol, tol=0.0, maxp=1.0):
            n = 0; prof = 0.0
            for p in bl(Pts):
                h = arbol.find_nearest(Vector(p), 0.01)
                if h[0] is None: continue
                dd = (Vector(p) - h[0]).dot(h[1])
                if -maxp * 1e-3 <= dd < -tol: n += 1; prof = max(prof, -dd)
            return n, round(prof * 1000, 2)
        tens = np.concatenate([at(OB[t]) for t in C['ten'] if t in OB])
        bmh = bmesh.new()
        for h in C['hueso']:
            if h in OB: bmh.from_mesh(OB[h].data)
        ah = BVHTree.FromBMesh(bmh); bmh.free()
        r[nombre] = {'vertices': len(me.vertices), 'triangulos': len(me.polygons), 'aristas_borde': borde,
                     'tendon_dentro_banda': dentro(tens, arbol), 'banda_dentro_hueso': dentro(at(o0), ah, 2e-5, 10.0)}
json.dump(rep, open(INF, 'w'), ensure_ascii=False, indent=1)
if OUT != '-':
    bpy.ops.object.select_all(action='DESELECT')
    for S, C in LADOS.items():
        for k in ('sup', 'inf'):
            if C[k] in OB: OB[C[k]].name = C[k]; OB[C[k]].select_set(True); bpy.context.view_layer.objects.active = OB[C[k]]
    bpy.ops.export_scene.gltf(filepath=OUT, export_format='GLB', use_selection=True,
        export_draco_mesh_compression_enable=True, export_draco_mesh_compression_level=7,
        export_draco_position_quantization=13, export_draco_color_quantization=8,
        export_draco_normal_quantization=8, export_draco_texcoord_quantization=8, export_draco_generic_quantization=8,
        export_normals=False, export_texcoords=False, export_materials='NONE', export_yup=True,
        export_vertex_color='ACTIVE', export_active_vertex_color_when_no_material=True, export_apply=False,
        export_tangents=False, export_cameras=False, export_lights=False, export_extras=False)
print('B35B_OK', INF)
