"""B4 (parte Blender): quiasma de Camper en la malla del flexor superficial (FDS, cabeza humerocubital n1711/n1712).

Anatomía (Gray PDF 805; Latarjet PDF 601-602; Snell PDF 242; Kapandji I PDF 240): en la base de la falange proximal cada tendón
del FDS se divide en dos lengüetas que rodean por los lados al tendón del profundo (FDP), se reúnen por detrás de él (cara dorsal,
entre el FDP y el hueso) en la mitad distal de la falange proximal (quiasma) y se insertan en los bordes de la cara palmar de la
falange media. El FDP pasa por el ojal que dejan.

Qué hace, en cada dedo largo (2.º-5.º) y en cada lado:
1. Marco de la falange proximal (P1): eje proximal->distal (centro de P1 -> centro de P2), palmar (hacia el FDP) y lateral.
2. Mide con rayos el FDP (centro, anchura y grosor) y la cara palmar del hueso a lo largo del dedo.
3. Borra el tendón del FDS desde el 22 % de P1 hasta su punta (en ese dedo) y cierra el corte.
4. Construye dos lengüetas (tubos de 6 vértices por anillo, cada ~2,4 mm): salen dentro del muñón, rodean al FDP por los lados,
   se cruzan por detrás del FDP entre el 64 % y el 78 % de P1 y terminan aplanadas sobre los bordes palmares de la falange media.
   Holgura de 0,12 mm con el FDP y con el hueso; si detrás del FDP no cabe la lengüeta se adelgaza (mínimo 0,25 mm de semigrosor)
   y, si aun así no cabe, se separa el FDP hacia palmar lo justo (como mucho 0,6 mm, con caída suave).
5. Colores (vattr) copiados del vértice de tendón más cercano que se borró. Mide en reposo: vértices del FDS dentro del hueso y
   dentro del FDP (signo con la normal de la cara más cercana) y exporta n1711, n1712, n1718 y n1722.
Uso (lo lanza b4_quiasma.py):
  blender -b --python b4_quiasma_blender.py -- <musculos.glb> <salida.glb|-> <informe.json> <huesos1.glb> [huesos2.glb ...]"""
import bpy, bmesh, sys, json, math
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree

a = sys.argv[sys.argv.index('--') + 1:]
MUS, OUT, INF = a[0], a[1], a[2]
HUESOS = a[3:]
G = 0.12e-3          # holgura (m)
NR = 6               # vértices por anillo
PASO = 2.4e-3        # separación entre anillos
import os
EXTRA_IFP = float(os.environ.get('B4_EXTRA_IFP', '0')) * 1e-3   # holgura añadida sobre la IFP
DED = {'R': [('n131', 'n126'), ('n132', 'n127'), ('n133', 'n128'), ('n134', 'n129')],
       'L': [('n247', 'n242'), ('n248', 'n243'), ('n249', 'n244'), ('n250', 'n245')]}
FDS = {'R': 'n1711', 'L': 'n1712'}; FDP = {'R': 'n1718', 'L': 'n1722'}
ID = lambda o: o.name.split('.')[0]

bpy.ops.wm.read_factory_settings(use_empty=True)
def imp(g):
    antes = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=g)
    return [o for o in bpy.data.objects if o not in antes and o.type == 'MESH']
MU = {ID(o): o for o in imp(MUS)}
BO = {}
for g in HUESOS:
    for o in imp(g):
        if ID(o) in {x for d in DED.values() for p in d for x in p}:
            BO[ID(o)] = o
for o in list(MU.values()) + list(BO.values()):
    assert o.matrix_world == o.matrix_world.Identity(4), 'se esperaba transformación identidad'

def bvh_obj(o):
    return BVHTree.FromPolygons([v.co.copy() for v in o.data.vertices], [tuple(p.vertices) for p in o.data.polygons])
def arr(o): return np.array([v.co[:] for v in o.data.vertices])

rep = {}
def dentro(tree, P):
    """vértices dentro de la malla del árbol: signo con la normal de la cara más cercana (y a menos de 3 mm)"""
    n = 0; prof = 0.0
    for p in P:
        h = tree.find_nearest(Vector(p), 0.003)
        if h[0] is None: continue
        d = (Vector(p) - h[0]).dot(h[1])
        if d < -2e-5: n += 1; prof = max(prof, -d)
    return n, round(prof * 1000, 2)

for sd in 'RL':
    oS, oP = MU[FDS[sd]], MU[FDP[sd]]
    VS0 = arr(oS); VP = arr(oP)
    tP = bvh_obj(oP); tS0 = bvh_obj(oS)
    huesos_lado = [BO[x] for d in DED[sd] for x in d]
    bm_h = bmesh.new()
    for o in huesos_lado: bm_h.from_mesh(o.data)
    tB = BVHTree.FromBMesh(bm_h)
    rep_l = rep.setdefault(sd, {'antes': {}, 'dedos': {}})
    rep_l['antes']['fds_dentro_hueso'] = dentro(tB, VS0)
    rep_l['antes']['fds_dentro_fdp'] = dentro(tP, VS0)
    # ---------- marcos de los dedos
    marcos = []
    for k, (p1, p2) in enumerate(DED[sd]):
        B1 = arr(BO[p1]); B2 = arr(BO[p2]); c1 = B1.mean(0); c2 = B2.mean(0)
        ax = c2 - c1; ax /= np.linalg.norm(ax)
        s1 = (B1 - c1) @ ax; s0 = s1.min(); L1 = s1.max() - s0
        s2 = (B2 - c1) @ ax; L2 = s2.max() - s2.min(); s2a = s2.min() - s0
        d = VP - c1; sp = d @ ax; perp = d - np.outer(sp, ax); r = np.linalg.norm(perp, axis=1)
        sel = (np.abs(sp) < L1 * 0.3) & (r < 0.012)
        pal = perp[sel].mean(0); pal -= (pal @ ax) * ax; pal /= np.linalg.norm(pal); lat = np.cross(ax, pal)
        if sd == 'L': lat = -lat     # «lateral» positivo hacia el mismo lado anatómico en los dos lados (no importa para la forma)
        O = c1 + ax * s0
        bmd = bmesh.new(); bmd.from_mesh(BO[p1].data); bmd.from_mesh(BO[p2].data); tD = BVHTree.FromBMesh(bmd); bmd.free()
        marcos.append(dict(O=O, ax=ax, pal=pal, lat=lat, L1=L1, L2=L2, s2a=s2a, tD=tD, B2=B2))
    def loc(m, X):
        d = X - m['O']; return np.stack([d @ m['ax'], d @ m['lat'], d @ m['pal']], -1)
    def mundo(m, s, l, h): return m['O'] + m['ax'] * s + m['lat'] * l + m['pal'] * h
    def dist_eje(m, X):
        q = loc(m, X); s = np.clip(q[:, 0], 0, m['s2a'] + m['L2']); return np.sqrt((q[:, 0] - s) ** 2 + q[:, 1] ** 2 + q[:, 2] ** 2)
    DS = np.stack([dist_eje(m, VS0) for m in marcos], 1); dueño_S = DS.argmin(1)
    DP_ = np.stack([dist_eje(m, VP) for m in marcos], 1); dueño_P = DP_.argmin(1)
    def rayo(tree, m, s, l, h, dl, dh, lejos=0.03):
        o = mundo(m, s, l, h); dv = m['lat'] * dl + m['pal'] * dh; dv /= np.linalg.norm(dv)
        hit = tree.ray_cast(Vector(o), Vector(dv), lejos)
        return None if hit[0] is None else float(np.dot(np.array(hit[0]) - o, dv))
    FP = np.array([p.vertices[:] for p in oP.data.polygons], dtype=object)
    TPD = {}
    for k in range(len(marcos)):
        caras = [tuple(f) for f in FP if all(dueño_P[i] == k for i in f)]
        TPD[k] = BVHTree.FromPolygons([Vector(v) for v in VP], caras)
    def fdp_en(m, k, s):
        """centro (l,h), semianchura y semigrosor del FDP de ese dedo en s (con vértices y rayos)"""
        q = loc(m, VP[dueño_P == k]); w = np.abs(q[:, 0] - s) < 1.6e-3; w &= np.abs(q[:, 1]) < 6e-3
        if w.sum() < 3: return None
        lc = 0.5 * (q[w, 1].min() + q[w, 1].max()); hc = 0.5 * (q[w, 2].min() + q[w, 2].max())
        tq = TPD[k]
        up = rayo(tq, m, s, lc, hc + 0.02, 0, -1); dn = rayo(tq, m, s, lc, hc - 0.02, 0, 1)
        if up is None or dn is None: return None
        top = hc + 0.02 - up; bot = hc - 0.02 + dn
        if top <= bot: return None
        hc = 0.5 * (top + bot); th = 0.5 * (top - bot)
        lr = rayo(tq, m, s, lc + 0.008, hc, -1, 0); ll = rayo(tq, m, s, lc - 0.008, hc, 1, 0)
        if lr is None or ll is None: return None
        rgt = lc + 0.008 - lr; lft = lc - 0.008 + ll
        return [0.5 * (rgt + lft), hc, max(0.5 * (rgt - lft), 0.6e-3), th]
    def techo(m, s, l):
        """altura de la cara palmar del hueso en (s, l)"""
        d = rayo(m['tD'], m, s, l, 0.02, 0, -1)
        return None if d is None else 0.02 - d
    bm = bmesh.new(); bm.from_mesh(oS.data); bm.verts.ensure_lookup_table()
    OI = bm.verts.layers.int.new('oi'); cl = bm.loops.layers.color.active
    bm.verts.ensure_lookup_table(); VB = list(bm.verts)
    for v in VB: v[OI] = v.index
    col_v = {}
    for f in bm.faces:
        for lo in f.loops: col_v[lo.vert.index] = tuple(lo[cl])
    bmP = bmesh.new(); bmP.from_mesh(oP.data); bmP.verts.ensure_lookup_table()
    for k, m in enumerate(marcos):
        L1, L2, s2a = m['L1'], m['L2'], m['s2a']
        qS = loc(m, VS0)
        sa = 0.22 * L1
        # muñón del FDS en sa-1.5 mm
        w = (dueño_S == k) & (np.abs(qS[:, 0] - (sa - 1.5e-3)) < 1.5e-3) & (np.abs(qS[:, 1]) < 6e-3)
        lS = 0.5 * (qS[w, 1].min() + qS[w, 1].max()); hS = 0.5 * (qS[w, 2].min() + qS[w, 2].max())
        wS = 0.5 * (qS[w, 1].max() - qS[w, 1].min()); tS = 0.5 * (qS[w, 2].max() - qS[w, 2].min())
        # perfil del FDP (suavizado) a lo largo de P1 y P2
        sm = np.arange(sa - 3e-3, s2a + 0.6 * L2, 1e-3)
        pf = [fdp_en(m, k, s) for s in sm]
        ok = np.array([p is not None for p in pf])
        PF = np.array([p if p is not None else [np.nan] * 4 for p in pf])
        for j in range(4):
            y = PF[:, j]; y[~ok] = np.interp(sm[~ok], sm[ok], y[ok]); PF[:, j] = np.convolve(np.pad(y, 2, mode='edge'), np.ones(5) / 5, 'valid')
        fdp = lambda s: [float(np.interp(s, sm, PF[:, j])) for j in range(4)]
        # tendón original que se borra (vértices) y su color
        q_all = loc(m, VS0)
        borra = (dueño_S == k) & (q_all[:, 0] > sa) & (np.abs(q_all[:, 1]) < 8e-3) & (q_all[:, 2] > -4e-3)
        idx_b = np.nonzero(borra)[0]
        colores = np.array([col_v.get(int(i), (0, 0, 0, 1)) for i in idx_b])
        P_b = VS0[idx_b]
        # ---------- recorrido de cada lengüeta: (s, l, h, alfa, semianchura, semigrosor); alfa = orientación de la anchura
        ws0, ts0 = 1.05 * wS / 2 + 0.25e-3, max(min(0.8 * tS, 0.65e-3), 0.4e-3)
        def envuelve(s, th, ws, ts, lado):
            lc, hc, wp, tp = fdp(s)
            l = lc + lado * (wp + ts + G) * math.cos(th); h = hc + (tp + ts + G) * math.sin(th)
            return l, h
        K = []   # claves (s, th o None, l, h, alfa, ws, ts)
        rep_d = {'L1_mm': round(L1 * 1e3, 1), 'L2_mm': round(L2 * 1e3, 1), 'muñon_mm': [round(x * 1e3, 2) for x in (wS, tS)], 'fdp_delta_mm': 0}
        def lengueta(lado):
            pts = []
            ss = np.arange(sa - 1.5e-3, s2a + 0.47 * L2, PASO)
            # ángulo de envoltura (grados) en función de s
            S_ = [sa - 1.5e-3, sa + 1.5e-3, 0.42 * L1, 0.56 * L1, 0.64 * L1, 0.78 * L1]
            for s in ss:
                lc, hc, wp, tp = fdp(s)
                if s <= sa:
                    # dentro del muñón: mitad del tendón
                    t = (s - (sa - 1.5e-3)) / 1.5e-3
                    l = lS + lado * wS * 0.48; h = hS + 0.2e-3; al = 0.0; ws = wS * 0.5; ts = tS * 0.6
                    pts.append([s, l, h, al, ws, ts]); continue
                if s <= 0.78 * L1:
                    th = float(np.interp(s, S_, [90, 80, 0, -55, -90, -90]))
                    tsx = float(np.interp(s, [sa, 0.42 * L1, 0.56 * L1, 0.78 * L1], [ts0, ts0, 0.25e-3, 0.25e-3]))
                    wsx = float(np.interp(s, [sa, 0.42 * L1, 0.64 * L1, 0.78 * L1], [ws0, ws0 * 0.85, 1.25e-3, 1.25e-3]))
                    r_l = wp + tsx + 2 * G
                    if th <= -60:
                        # por detrás del FDP: las dos lengüetas se juntan en la línea media (quiasma)
                        dth = math.degrees(min(wsx / r_l, 0.9))
                        th = max(th, -90 + dth * 0.95)
                    thr = math.radians(th)
                    l = lc + lado * r_l * math.cos(thr); h = hc + (tp + tsx + 2 * G) * math.sin(thr)
                    al = (math.pi / 2 + thr) if lado > 0 else (math.pi / 2 - thr)
                    pts.append([s, l, h, al, wsx, tsx]); continue
                # del quiasma a la inserción en los bordes palmares de la falange media
                t = min(1.0, (s - 0.78 * L1) / (s2a + 0.47 * L2 - 0.78 * L1))
                t = t * t * (3 - 2 * t)
                l0 = lc + lado * (1.25e-3 * 0.95)
                # borde palmar de la falange media: 60 % de su semianchura (vértices de la falange media a esa altura)
                s_ins = min(max(s, s2a + 0.15 * L2), s2a + 0.47 * L2)
                q2 = loc(m, m['B2']); w2 = np.abs(q2[:, 0] - s_ins) < 2e-3
                lb = 0.5 * (q2[w2, 1].max() + q2[w2, 1].min()); wb = 0.5 * (q2[w2, 1].max() - q2[w2, 1].min())
                l1 = lb + lado * 0.6 * wb
                l = l0 + (l1 - l0) * t
                tsx = 0.25e-3 + (0.28e-3 - 0.25e-3) * t; wsx = 1.25e-3 + (1.45e-3 - 1.25e-3) * t
                al = 0.0
                tb = techo(m, s, l)
                # sobre la IFP la lengüeta pasa por la placa palmar, algo separada del hueso: al flexionar, la mezcla de pesos
                # entre P1 y P2 acerca al hueso lo que cruza la articulación
                ext = EXTRA_IFP * float(np.interp(s, [0.84 * L1, L1 - 1e-3, s2a + 2e-3, s2a + 0.2 * L2], [0, 1, 1, 0]))
                h = (tb if tb is not None else hc - tp - 1.0e-3) + tsx + G + ext
                pts.append([s, l, h, al, wsx, tsx])
            return pts
        def suaviza(pts):
            X = np.array(pts); n = len(X)
            for j in (1, 2):
                y = X[:, j].copy(); z = y.copy()
                for i in range(1, n - 1):
                    if X[i, 0] > sa: z[i] = 0.25 * y[i - 1] + 0.5 * y[i] + 0.25 * y[i + 1]
                X[:, j] = z
            return [list(r) for r in X]
        def ajusta(pts, lado):
            """holguras: fuera del hueso del dedo y fuera del FDP; anota cuánto hay que separar el FDP si detrás no cabe"""
            delta = []; hb_prev = None
            for p in pts:
                s, l, h, al, ws, ts = p
                if s <= sa: delta.append(0); continue
                lc, hc, wp, tp = fdp(s)
                el = ws * abs(math.cos(al)) + ts * abs(math.sin(al)); eh = ts * abs(math.cos(al)) + ws * abs(math.sin(al))
                hs = [x for x in (techo(m, s, l + dl) for dl in (-el, -el / 2, 0, el / 2, el)) if x is not None]
                hb = max(hs) if hs else (hb_prev if hb_prev is not None else -1)
                hb_prev = hb
                if h - eh < hb + G: h = hb + G + eh
                need = 0.0
                if abs(l - lc) < wp + el and h < hc and h + eh > hc - tp - G:
                    need = h + eh - (hc - tp - G)
                p[2] = h
                delta.append(need)
            return delta
        R_ = suaviza(lengueta(+1)); U_ = suaviza(lengueta(-1))
        dR = ajusta(R_, +1); dU = ajusta(U_, -1)
        need = np.maximum(dR, dU) if len(dR) == len(dU) else np.zeros(len(R_))
        ssR = np.array([p[0] for p in R_])
        dmax = float(min(need.max(), 1.0e-3)) if len(need) else 0.0
        if dmax > 0:
            # separa el FDP hacia palmar en ese tramo (caída suave de 3 mm), solo en este dedo
            prof = np.convolve(np.pad(np.minimum(need, 1.0e-3), 2, mode='edge'), np.ones(5) / 5, 'valid')
            prof = np.maximum(prof, np.minimum(need, 1.0e-3))
            qP = loc(m, VP)
            for i in np.nonzero(dueño_P == k)[0]:
                s, l, h = qP[i]
                if s < ssR[0] or s > ssR[-1] or abs(l) > 6e-3 or h < -2e-3: continue
                dd = float(np.interp(s, ssR, prof))
                if dd > 0: bmP.verts[i].co = Vector(VP[i] + m['pal'] * dd)
            rep_d['fdp_delta_mm'] = round(dmax * 1e3, 2)
        rep_d['camino_R'] = [[round(x * 1e3, 1) for x in (p[0], p[1], p[2], p[4], p[5])] for p in R_]
        rep_d['camino_U'] = [[round(x * 1e3, 1) for x in (p[0], p[1], p[2], p[4], p[5])] for p in U_]
        rep_d['semigrosor_min_mm'] = round(min(p[5] for p in R_ + U_) * 1e3, 2)
        # ---------- borrar el tendón original del dedo y cerrar el corte
        vb = [VB[int(i)] for i in idx_b]
        caras = list({f for v in vb for f in v.link_faces})
        bmesh.ops.delete(bm, geom=caras, context='FACES_ONLY')
        sueltos = [v for v in vb if v.is_valid and not v.link_faces]
        bmesh.ops.delete(bm, geom=sueltos, context='VERTS')
        borde = [e for e in bm.edges if e.is_boundary and all(abs(loc(m, np.array(v.co))[0] - sa) < 5e-3 for v in e.verts)
                 and all(v[OI] >= 0 and dueño_S[v[OI]] == k for v in e.verts)]
        if borde:
            r = bmesh.ops.holes_fill(bm, edges=borde, sides=0)
            bmesh.ops.triangulate(bm, faces=r['faces'])
        # ---------- construir las lengüetas
        tree_c = BVHTree.FromPolygons([Vector(p) for p in P_b], [(i, i, i) for i in range(len(P_b))]) if len(P_b) else None
        def color_de(p):
            if not len(P_b): return (0.5, 0.5, 0.5, 1)
            j = int(np.argmin(((P_b - p) ** 2).sum(1))); return tuple(colores[j])
        nuevas = []
        for pts, lado in ((R_, +1), (U_, -1)):
            anillos = []
            for (s, l, h, al, ws, ts) in pts:
                c = mundo(m, s, l, h)
                T = m['lat'] * math.cos(al) + m['pal'] * math.sin(al); N = -m['lat'] * math.sin(al) + m['pal'] * math.cos(al)
                anillo = []
                for j in range(NR):
                    ph = 2 * math.pi * j / NR
                    v = bm.verts.new(Vector(c + T * ws * math.cos(ph) + N * ts * math.sin(ph))); v[OI] = -1
                    anillo.append(v)
                anillos.append(anillo)
            for A_, B_ in zip(anillos[:-1], anillos[1:]):
                for j in range(NR):
                    nuevas.append(bm.faces.new((A_[j], A_[(j + 1) % NR], B_[(j + 1) % NR], B_[j])))
            for an, fin in ((anillos[0], 0), (anillos[-1], 1)):
                cen = bm.verts.new(sum((v.co for v in an), Vector()) / NR); cen[OI] = -1
                for j in range(NR):
                    nuevas.append(bm.faces.new((an[j], an[(j + 1) % NR], cen) if fin else (an[(j + 1) % NR], an[j], cen)))
        tri = bmesh.ops.triangulate(bm, faces=nuevas)['faces']
        bmesh.ops.recalc_face_normals(bm, faces=tri)
        for f in tri:
            for lo in f.loops: lo[cl] = color_de(np.array(lo.vert.co))
        rep_d['vertices_borrados'] = int(len(idx_b))
        rep_l['dedos'][f'{k + 2}'] = rep_d
    bm.to_mesh(oS.data); oS.data.update(); bm.free()
    bmP.to_mesh(oP.data); oP.data.update(); bmP.free()
    VS1 = arr(oS); tP1 = bvh_obj(oP)
    oi = np.array([d.value for d in oS.data.attributes['oi'].data]); nue = VS1[oi < 0]
    oS.data.attributes.remove(oS.data.attributes['oi'])
    malos = []
    for p in nue:
        h = tP1.find_nearest(Vector(p), 0.003)
        if h[0] is not None and (Vector(p) - h[0]).dot(h[1]) < -2e-5:
            dd = [float(dist_eje(m, p[None])[0]) for m in marcos]; k = int(np.argmin(dd)); q = loc(marcos[k], p[None])[0]
            malos.append([k + 2, round(q[0] / marcos[k]['L1'], 2), round(q[1] * 1e3, 1), round(q[2] * 1e3, 1)])
    rep_l['malos_fdp'] = malos
    rep_l['lenguetas'] = {'vertices': int(len(nue)), 'dentro_hueso': dentro(tB, nue), 'dentro_fdp': dentro(tP1, nue)}
    rep_l['despues'] = {'fds_dentro_hueso': dentro(tB, VS1), 'fds_dentro_fdp': dentro(tP1, VS1), 'fdp_dentro_hueso': dentro(tB, arr(oP)),
                        'vertices_fds': [len(VS0), len(VS1)]}
    rep_l['antes']['fdp_dentro_hueso'] = dentro(tB, VP)
    bm_h.free()

if OUT != '-':
    bpy.ops.object.select_all(action='DESELECT')
    for i in ('n1711', 'n1712', 'n1718', 'n1722'):
        MU[i].name = i; MU[i].select_set(True)
    bpy.context.view_layer.objects.active = MU['n1711']
    bpy.ops.export_scene.gltf(filepath=OUT, export_format='GLB', use_selection=True,
        export_draco_mesh_compression_enable=True, export_draco_mesh_compression_level=7,
        export_draco_position_quantization=13, export_draco_color_quantization=8,
        export_draco_normal_quantization=8, export_draco_texcoord_quantization=8, export_draco_generic_quantization=8,
        export_normals=False, export_texcoords=False, export_materials='NONE', export_yup=True,
        export_vertex_color='ACTIVE', export_active_vertex_color_when_no_material=True, export_apply=False,
        export_tangents=False, export_cameras=False, export_lights=False, export_extras=False)
json.dump(rep, open(INF, 'w'), ensure_ascii=False, indent=1)
print('B4_OK', INF)
