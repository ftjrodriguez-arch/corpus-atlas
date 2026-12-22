#!/usr/bin/env python3
"""B10.2 · Broncoscopia: construye micro/broncoscopia.glb (Draco) y micro/broncoscopia.json con Blender (sin primitivas). Esquema NO a escala en lo fino (relieve y color de la mucosa).

Uso (desde la raíz del repositorio):
  1) servidor en un puerto y  NODE_PATH=<node_modules con playwright> node tools/neuro/volcar_ids.js <puerto> <atlas_aire.json> <ids> '["respiratorio","oseo"]'   (ids: ver IDS_AIRE)
  2) "X:/software/Blender 5.2/blender.exe" -b -P tools/neuro/broncoscopia.py -- micro <atlas_aire.json>
Vista 1 (conjunto): las mallas del atlas (tráquea, anillos traqueales de HRA v1.4 = h27, bronquios principales y lobares, segmentarios, lóbulos pulmonares, cricoides y tiroides).
Vista 2 (broncoscopia): la luz de las vías aéreas, con la cámara dentro. La luz es una malla nueva: el árbol (tráquea, carina, principales, lobares) se construye con el modificador Skin de Blender sobre los ejes
medidos en las mallas del atlas (cortes en y de la tráquea y componentes principales de cada bronquio; radios de la malla del atlas menos el grosor de la pared), subdividido; sobre esa superficie se añaden,
con numpy, los resaltes de los anillos de cartílago (cara anterior y lados), la pared membranosa posterior aplanada (músculo traqueal), los pliegues longitudinales, el color de la mucosa con vasos y el oscurecimiento
hacia el fondo. Variantes: cuerpo extraño (bronquio principal derecho) y tumor de la carina. Sin primitivas: formas orgánicas irregulares.
Coordenadas: atlas en mm menos E0 = (0, 1400, 0); Blender (X, Y, Z) = (x, −z, y) y el exportador glTF (y arriba) devuelve el esquema."""
import json, math, os, sys
import numpy as np
import bpy
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from audicion_base import *

a_ = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
SAL = a_[0] if a_ else 'micro'; ATL = a_[1] if len(a_) > 1 else 'X:/tmp/corpus-v173/FINAL/B10/trabajo/atlas_aire.json'
E0 = np.array([0., 1400., 0.])
R = lambda x, n=1: np.round(np.asarray(x, float), n).tolist()
sm = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((np.asarray(x, float) - a) / (b - a), 0, 1))
V3 = {}
IDS_AIRE = ["n3522", "n3545", "n3540", "n3544", "n3588", "n3587", "n3525", "n3530", "n3538", "h27", "n3546", "n3547", "n3548", "n3549", "n3550", "n3523", "n3524", "n3526", "n3527", "n3528", "n3529", "n3531", "n3532", "n3533",
            "n3534", "n3535", "n3536", "n3537", "n3539", "n3541", "n3542", "n3543", "n3589", "n3590", "n3591", "n39", "n38"]
CAT = {r[0]: r for r in json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'data', 'catalog.json'), encoding='utf-8'))}

def pz_(nombre, vistas, es, en, color, pasos, i=None, op=1.0):
    """pasos = {vista: [pasos]}."""
    m = pz(nombre, list(vistas), es, en, color, '', op=op); V3[nombre] = dict(pasos); PZ[nombre]['meta']['i'] = i; return m

def carga():
    o = json.load(open(ATL)); A = {}
    for k, v in o.items():
        if not v: continue
        A[k] = (np.array(v['v'], float).reshape(-1, 3) - E0, np.array(v['i'], int).reshape(-1, 3) if v['i'] else np.zeros((0, 3), int))
    return A

# ───────────────────────── árbol de las vías aéreas (ejes y radios medidos en las mallas del atlas, en mm de la escena) ─────────────────────────
def ejes(A):
    V = A['n3522'][0]; ys = np.arange(1458., 1369., -6.0) - E0[1]; P = []
    zs = np.array([V[np.abs(V[:, 1] - y) < 3][:, 2].mean() for y in ys]); xs = np.array([V[np.abs(V[:, 1] - y) < 3][:, 0].mean() for y in ys])
    zs = np.convolve(np.r_[zs[0], zs, zs[-1]], np.ones(3) / 3, 'valid')
    tr = np.column_stack([xs * 0, ys, zs]); C = np.array([-0.5, 1364. - E0[1], zs[-1] - 1.5])
    pt = lambda x, y, z: np.array([x, y - E0[1], z], float)
    R1 = pt(-14, 1348, -17); L1 = pt(44, 1328, -23)
    B = dict(
        tra=(np.vstack([tr, C]), 9.3, 8.6, 'tra'),
        bpd=(np.vstack([C, .5 * (C + R1), R1]), 8.3, 7.7, 'bp'),
        bpi=(np.vstack([C, .35 * C + .65 * L1, .6 * C + .4 * L1 * 0 + .4 * L1 + 0 * C, L1]) if False else np.vstack([C, C + .33 * (L1 - C), C + .66 * (L1 - C), L1]), 6.4, 5.7, 'bp'),
        lsd=(np.vstack([R1, pt(-22, 1351, -16), pt(-31, 1354, -15)]), 5.4, 4.6, 'lob'),
        int=(np.vstack([R1, pt(-22, 1334, -18.5), pt(-32, 1317, -20)]), 6.6, 6.0, 'bp'),
        lmd=(np.vstack([pt(-32, 1317, -20), pt(-38, 1309, -9), pt(-44, 1302, 2)]), 5.0, 4.4, 'lob'),
        lid=(np.vstack([pt(-32, 1317, -20), pt(-43, 1290, -31), pt(-55, 1257, -43)]), 5.5, 4.8, 'lob'),
        lsi=(np.vstack([L1, pt(66, 1325, -10), pt(87, 1317, 3)]), 5.8, 5.0, 'lob'),
        lii=(np.vstack([L1, pt(60, 1306, -20), pt(78, 1288, -17)]), 5.4, 4.7, 'lob'))
    return B, C, R1, L1

def arbol(B):
    """Skin de Blender: un vértice por punto de cada eje (los puntos compartidos se funden), radio por vértice; devuelve V, F (triángulos) de la superficie subdividida."""
    nodos = []; idx = lambda p: next((i for i, q in enumerate(nodos) if np.linalg.norm(q - p) < .5), None)
    ed = []; rad = {}
    for nom, (P, r0, r1, tp) in B.items():
        prev = None
        for k, p in enumerate(P):
            i = idx(p)
            if i is None: nodos.append(np.array(p, float)); i = len(nodos) - 1
            rr = r0 + (r1 - r0) * k / max(1, len(P) - 1); rad[i] = max(rad.get(i, 0), rr) if i in rad else rr
            if prev is not None and prev != i: ed.append((prev, i))
            prev = i
    bpy.ops.wm.read_factory_settings(use_empty=True)
    me = bpy.data.meshes.new('skin'); me.from_pydata([tuple(p) for p in nodos], ed, []); ob = bpy.data.objects.new('skin', me); bpy.context.collection.objects.link(ob)
    bpy.context.view_layer.objects.active = ob; ob.select_set(True); bpy.ops.mesh.customdata_skin_add()
    for i, v in enumerate(me.skin_vertices[0].data): v.radius = (rad[i], rad[i])
    me.skin_vertices[0].data[0].use_root = True
    md = ob.modifiers.new('sk', 'SKIN'); md.use_x_symmetry = False; md.use_y_symmetry = False; md.use_z_symmetry = False; md.branch_smoothing = 1.0
    sb = ob.modifiers.new('sub', 'SUBSURF'); sb.levels = 4; sb.render_levels = 4
    dg = bpy.context.evaluated_depsgraph_get(); ev = ob.evaluated_get(dg); m2 = ev.to_mesh(); m2.calc_loop_triangles()
    X = np.array([v.co[:] for v in m2.vertices], float); F = np.array([t.vertices[:] for t in m2.loop_triangles], int)
    ev.to_mesh_clear(); return X, F

def tejido(X, B, C):
    """Relieve y color de la mucosa sobre la superficie del árbol. Devuelve vértices nuevos, colores, parámetros por vértice (rama, s, φ)."""
    segs = []; info = []
    for bi, (nom, (P, r0, r1, tp)) in enumerate(B.items()):
        L = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]
        for k in range(len(P) - 1): segs.append((P[k], P[k + 1])); info.append((bi, nom, tp, L[k], L[-1], np.linalg.norm(P[k + 1] - P[k]), r0 + (r1 - r0) * k / max(1, len(P) - 1)))
    A = np.array([s[0] for s in segs]); Bp = np.array([s[1] for s in segs]); D = Bp - A; L2 = (D ** 2).sum(1)
    n = len(X); best = np.full(n, 1e9); bk = np.zeros(n, int); bt = np.zeros(n)
    for k in range(len(segs)):
        t = np.clip(((X - A[k]) * D[k]).sum(1) / L2[k], 0, 1); d = np.linalg.norm(X - (A[k] + t[:, None] * D[k]), axis=1) / max(info[k][6], 1.0)
        m = d < best; best[m] = d[m]; bk[m] = k; bt[m] = t[m]
    Pa = A[bk] + bt[:, None] * D[bk]; T = D[bk] / np.linalg.norm(D[bk], axis=1, keepdims=True); u = X - Pa
    u = u - (u * T).sum(1)[:, None] * T                                              # radial puro
    zh = np.array([0., 0., 1.]); An = zh[None, :] - (T @ zh)[:, None] * T; An /= np.maximum(np.linalg.norm(An, axis=1, keepdims=True), 1e-6); Lr = np.cross(T, An)
    ua, ub = (u * An).sum(1), (u * Lr).sum(1); ph = np.arctan2(ub, ua)                    # φ = 0 hacia delante (anterior), ±π hacia atrás
    br = np.array([info[k][0] for k in bk]); tp = np.array([info[k][2] for k in bk]); s = np.array([info[k][3] + bt[i] * info[k][5] for i, k in enumerate(bk)]); Ltot = np.array([info[k][4] for k in bk]); sr = np.array([info[k][6] for k in bk])
    istr = (tp == 'tra'); isbp = (tp == 'bp'); islob = (tp == 'lob')
    # tráquea: sección elíptica (más ancha que profunda) y pared posterior casi plana (músculo traqueal)
    sa = np.where(istr, .9, 1.0); sb = np.where(istr, 1.12, 1.0); ua2, ub2 = ua * sa, ub * sb
    flat = -0.74 * sr * sa; post = istr & (ua2 < flat); ua2 = np.where(post, flat + (ua2 - flat) * .22, ua2)
    # resaltes de los anillos de cartílago: franjas transversales sobre la cara anterior y los lados (cesan en la pared membranosa)
    rr = np.random.default_rng(5); sp = np.where(istr, 4.7, np.where(isbp, 4.2, 5.5)); jit = .2 * np.sin(s * .13) + .1 * np.sin(s * .37)
    f = (.5 + .5 * np.cos(TAU_ * s / sp + jit)) ** 3.0
    wA = .3 + .7 * (1 - sm(1.85, 2.55, np.abs(ph))); amp = np.where(istr, .95, np.where(isbp, .62, .30)); amp = amp * (1 - .5 * np.where(islob, 1, 0))
    nearj = np.where(istr, sm(Ltot - 4, Ltot - 14, s), 1.0); nearb = np.where(istr, 1.0, sm(.0, 7.0, s - np.where(isbp, 0, 0)))
    rid = f * wA * sm(3, 12, s) * np.where(istr, sm(Ltot - 2, Ltot - 14, s), 1.0)
    # pliegues longitudinales de la pared membranosa y pequeñas irregularidades
    mem = 1 - wA; fold = (.5 + .5 * np.cos(11 * ph + .4 * np.sin(s * .07))) * mem
    irr = .12 * np.sin(s * .9 + 3 * ph) + .08 * np.sin(2.7 * s + 5 * ph)
    shrink = amp * rid + 1.5 * fold * .5 + .06 * irr
    uu = ua2[:, None] * An + ub2[:, None] * Lr; rl = np.linalg.norm(uu, axis=1, keepdims=True); uh = uu / np.maximum(rl, 1e-6)
    Xn = Pa + uh * np.maximum(rl - shrink[:, None], rl * .55)
    # carina: espolón (cresta de mucosa entre las aberturas de los dos bronquios principales). Se levanta el suelo de la bifurcación en una banda estrecha en x (el tabique) y larga en z (de delante atrás)
    wx = np.exp(-((Xn[:, 0] - (C[0] + .4)) / 1.5) ** 2); wz = np.exp(-((Xn[:, 2] - C[2]) / 8.5) ** 2); wy = 1 - sm(C[1] - 9.0, C[1] - 5.0, Xn[:, 1])
    spur = wx * wz * wy; Xn[:, 1] = Xn[:, 1] + 9.0 * spur
    # color de la mucosa: rosada con vasos, anillos más pálidos, pared posterior más roja con pliegues; el fondo de cada rama terminal se oscurece
    c0, c1, c2, c3, cd = lin('#b9675f'), lin('#dcb2a4'), lin('#a84c4a'), lin('#7a1f20'), lin('#1f0808')
    col = np.tile(np.array(c0), (n, 1)); ridc = np.clip(rid * 1.3, 0, 1)[:, None]; col = col * (1 - ridc) + np.array(c1) * ridc
    mm = np.clip(mem * (.55 + .45 * fold), 0, 1)[:, None]; col = col * (1 - .6 * mm) + np.array(c2) * (.6 * mm)
    ves = (np.abs(np.sin(7.5 * ph + .35 * np.sin(s * .11) + s * .015)) ** 28) * (.8 + .2 * wA) * (1 - ridc[:, 0] * .8)           # vasos finos de la mucosa
    vv = np.clip(ves * 1.6, 0, 1)[:, None]; col = col * (1 - .75 * vv) + np.array(c3) * (.75 * vv)
    col *= (1 + .07 * np.sin(s * .45 + ph * 6) + .05 * np.sin(s * 1.3 - ph * 3))[:, None]
    sp_ = np.clip(spur * 1.5, 0, 1)[:, None]; col = col * (1 - .75 * sp_) + np.array(lin('#e6c4b8')) * (.75 * sp_)               # la cresta de la carina, más pálida
    term = (Ltot - s)                                                                    # distancia hasta el final de la rama
    esterm = np.isin(np.array([list(B.keys())[b] for b in br]), ['lsd', 'lmd', 'lid', 'lsi', 'lii'])
    dark = np.where(esterm, 1 - .92 * sm(10, 0.5, term), 1.0)[:, None]; col = col * dark + np.array(cd) * (1 - dark)
    return Xn, col, dict(br=br, s=s, ph=ph, Pa=Pa)

TAU_ = 2 * math.pi

def lumen(A, V3):
    B, C, R1, L1 = ejes(A)
    X, F = arbol(B)
    Xn, col, par = tejido(X, B, C)
    m = pz_('l_via', [2], 'Vías aéreas por dentro: luz de la tráquea, la carina y los bronquios', 'Airways from inside: lumen of the trachea, carina and bronchi', '#c47a72', {2: None})
    m.cur = lin('#c47a72'); m.add(Xn, F.tolist()); m.C[-1] = col
    EXTRA['rutas'] = dict(
        e1=R(B['tra'][0][1:-1], 1), e2=R(B['tra'][0][-7:-2], 1),
        e3=R(np.vstack([C + [0, 2, 0], B['bpd'][0][1], B['bpd'][0][2], B['int'][0][1]]), 1),
        e4=R(np.vstack([C + [0, 2, 0], B['bpi'][0][1], B['bpi'][0][2], B['bpi'][0][2] + .8 * (B['bpi'][0][3] - B['bpi'][0][2])]), 1))
    EXTRA['carina'] = R(C, 1); EXTRA['R1'] = R(R1, 1); EXTRA['L1'] = R(L1, 1); EXTRA['E0'] = R(E0)
    return B, C, R1, L1

def organico(m, c, R0, esc, semilla, rug=.3, nu=14, nv=10):
    cuerpo(m, c, R0, esc, (), nu=nu, nv=nv, rug=rug, semilla=semilla)

def cacahuete(m, c, eje, L, Rr, semilla):
    """Cacahuete con cáscara (superficie de revolución con cintura, estrías reticuladas y abolladuras; sin primitivas), centro c, eje unitario, longitud L y radio máximo Rr."""
    e = nrm(np.asarray(eje, float)); a = np.array([0., 0., 1.]) if abs(e[2]) < .9 else np.array([1., 0., 0.]); u = nrm(np.cross(e, a)); v = np.cross(e, u)
    t = np.linspace(0, 1, 34)[:, None]; ph = np.linspace(0, TAU_, 26, endpoint=False)[None, :]
    rg = np.random.default_rng(semilla); f1, f2 = rg.uniform(0, 6.28, 2)
    pr = np.sin(np.pi * np.clip(t, 0, 1)) ** .62                                       # extremos redondeados
    pr = pr * (1 - .30 * np.exp(-((t - .5) / .11) ** 2)) * (1 + .12 * np.sin(np.pi * t * 2) * 0 + .07 * (1 - np.abs(2 * t - 1)))   # cintura en el centro y dos lóbulos
    ab = 1 + .07 * np.sin(3 * ph + f1 + 5 * t) + .05 * np.sin(2 * ph + f2 - 7 * t)       # abolladuras
    ri = Rr * pr * ab; ri = ri * (1 + .06 * np.sin(11 * ph + 9 * t) * np.sin(13 * t * 3))  # estrías
    x = (t - .5) * L
    G = c + x[..., None] * e + (ri * np.cos(ph))[..., None] * u + (ri * np.sin(ph) * .86)[..., None] * v
    malla_rejilla(m, G, cerrado_j=True)
    lat = np.abs(np.sin(8 * ph + 3 * t)) * np.abs(np.sin(10 * t * 3 + 1)); k = (1 - .62 * lat ** .6)
    m.C[-1] = (np.array(lin('#a97a3e'))[None, None, :] * k[..., None] * (1 + .08 * np.sin(t * 20 + ph))[..., None]).reshape(-1, 3)
    return G

def variantes(B, C, R1, L1):
    """Cuerpo extraño: un cacahuete con cáscara dentro de la luz del bronquio principal derecho (SNE 421; GRA 198), y tumor de la carina (racimo de lóbulos que crece sobre el espolón)."""
    P = B['bpd'][0]; d = nrm(P[2] - P[1]); pa = P[1] + (P[2] - P[1]) * .9
    lat = np.array([.35, 0., 1.]); lat = nrm(lat - d * (lat @ d)); pc = pa + lat * 3.4
    eje = nrm(d * .35 + nrm(np.cross(d, lat)) * .75 + lat * .25)
    mc = pz_('x_cuerpo', [2], 'Cuerpo extraño (un cacahuete) en el bronquio principal derecho', 'Foreign body (a peanut) in the right main bronchus', '#a97a3e', {2: [3]}, i=['cuerpo'])
    mc.cur = lin('#a97a3e'); cacahuete(mc, pc, eje, 6.6, 2.0, 11)
    mt = pz_('x_tumor', [2], 'Tumor en la carina', 'Tumour at the carina', '#c9807e', {2: [2]}, i=['tumor'])
    r = np.random.default_rng(3)
    for q in range(16):
        d = np.array([r.uniform(-2.6, 2.6), r.uniform(.4, 2.2), r.uniform(-2.2, 2.2)]) * np.array([1.0, 1.0, .8])
        mt.cur = lin(['#c9706c', '#a8484a', '#d98a84', '#b85a58'][q % 4]); organico(mt, C + [0, .8, 0] + d, r.uniform(.8, 1.6), (1, .85, 1), 20 + q, rug=.5, nu=10, nv=8)
    return dict(cuerpo=tuple(pc.tolist()), tumor=tuple((C + [0, 3.0, 0]).tolist()))

# ───────────────────────── mallas del atlas (vista 1 y mapa de la vista 2) ─────────────────────────
ATLAS = [('n3522', 'a_traquea', '#e8b4ae', .55, 'traquea'), ('h27', 'a_cart', '#a8cfe4', 1.0, 'cart'), ('n3545', 'a_bpd', '#e08f86', .9, 'bp'), ('n3540', 'a_bpi', '#e08f86', .9, 'bp'),
         ('n3544', 'a_lsd', '#d9a09a', .95, 'lob'), ('n3588', 'a_int', '#d9a09a', .95, 'lob'), ('n3587', 'a_lmd', '#d9a09a', .95, 'lob'), ('n3525', 'a_lid', '#d9a09a', .95, 'lob'),
         ('n3530', 'a_lsi', '#d9a09a', .95, 'lob'), ('n3538', 'a_lii', '#d9a09a', .95, 'lob'),
         ('n3546', 'a_pul_sd', '#e7b5b0', .18, 'pul'), ('n3547', 'a_pul_md', '#e7b5b0', .18, 'pul'), ('n3548', 'a_pul_id', '#e7b5b0', .18, 'pul'), ('n3549', 'a_pul_si', '#e7b5b0', .18, 'pul'), ('n3550', 'a_pul_ii', '#e7b5b0', .18, 'pul'),
         ('n39', 'a_cricoides', '#cfe0ec', 1.0, 'ctx'), ('n38', 'a_tiroides', '#cfe0ec', 1.0, 'ctx')]
SEG = ["n3523", "n3524", "n3526", "n3527", "n3528", "n3529", "n3531", "n3532", "n3533", "n3534", "n3535", "n3536", "n3537", "n3539", "n3541", "n3542", "n3543", "n3589", "n3590", "n3591"]

def atlas(A, V3):
    for id_, nombre, col, op, grp in ATLAS:
        if id_ not in A: print('falta', id_); continue
        V, F = A[id_]; r = CAT.get(id_)
        es, en = (r[2], r[1]) if r else (nombre, nombre)
        if id_ == 'h27': es, en = 'Cartílagos traqueales (HRA v1.4)', 'Tracheal cartilages (HRA v1.4)'
        m = pz_(nombre, [1, 2], es, en, col, {1: None, 2: None} if grp != 'ctx' else {1: [1]}, op=op); PZ[nombre]['meta']['rol'] = grp
        m.cur = lin(col); m.add(V, F)
    ms = pz_('a_segmentarios', [1], 'Bronquios segmentarios (atlas)', 'Segmental bronchi (atlas)', '#c9908a', {1: [3, 4]}, op=.9); ms.cur = lin('#c9908a')
    for id_ in SEG:
        if id_ in A: ms.add(*A[id_])
    return {}

def construye():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    A = carga()
    B, C, R1, L1 = lumen(A, V3)
    an = variantes(B, C, R1, L1)
    atlas(A, V3)
    for nom_, vs in V3.items():
        if nom_ not in PZ: continue
        me = PZ[nom_]['meta']; me['v'] = list(vs.keys()); me['s'] = {str(k): v for k, v in vs.items() if v is not None} or None
    import broncoscopia_rot as BR
    BR.etiquetas(PZ, LAB, EXTRA, A, C, R1, L1, an)
    exporta()

def exporta():
    os.makedirs(SAL, exist_ok=True); inf = {}
    for nombre, d in PZ.items():
        m = d['m']; V = m.arr()
        if len(V) == 0: print('vacía', nombre); continue
        F = np.array(m.F, int); piv = d['meta']['o']
        me = bpy.data.meshes.new(nombre); me.from_pydata(conv(V, piv), [], [tuple(int(x) for x in f) for f in F]); me.update()
        Cc = np.hstack([m.col(), np.ones((len(V), 1))]); assert len(Cc) == len(V), (nombre, len(Cc), len(V))
        ca = me.color_attributes.new(name='Col', type='FLOAT_COLOR', domain='POINT'); ca.data.foreach_set('color', Cc.reshape(-1))
        ob = bpy.data.objects.new(nombre, me); bpy.context.collection.objects.link(ob)
        meta = dict(d['meta']); meta['nv'] = int(len(V)); meta['nt'] = int(len(F)); meta['bb'] = [R(V.min(0), 2), R(V.max(0), 2)]; inf[nombre] = meta
    kw = dict(export_format='GLB', export_yup=True, export_apply=False, export_materials='NONE', export_normals=False, export_vertex_color='ACTIVE', export_active_vertex_color_when_no_material=True,
              export_draco_mesh_compression_enable=True, export_draco_mesh_compression_level=6, export_draco_position_quantization=14, export_draco_color_quantization=10)
    bpy.ops.export_scene.gltf(filepath=os.path.join(SAL, 'broncoscopia.glb'), **kw)
    with open(os.path.join(SAL, 'broncoscopia.json'), 'w', encoding='utf-8') as f:
        json.dump({'piezas': inf, 'rot': LAB, 'extra': EXTRA, 'nota': 'Esquema no a escala. Generado por tools/neuro/broncoscopia.py (sin primitivas).'}, f, ensure_ascii=False, separators=(',', ':'))
    print('piezas', len(inf), 'vértices', sum(i['nv'] for i in inf.values()), 'triángulos', sum(i['nt'] for i in inf.values()))

if __name__ == '__main__':
    construye()
