# Riñón de «Disecar»: escena «El riñón» (disecar/modelos/rinon.glb).
#   "X:/software/Blender 5.2/blender.exe" -b --factory-startup -P tools/disecar/rinon.py -- <carpeta de trabajo> [r] [s] [n]
# r = el riñón, s = los dos riñones en su sitio, n = la nefrona; cada escena se guarda en <carpeta>/<escena>.npz y al final se escribe el GLB con las que haya.
# Forma exterior: riñón izquierdo del HuBMAP HRA (data/rinon_hra.glb, CC BY 4.0). El interior es MODELADO PROPIO: se reparte el volumen con campos de distancia, así que
# las piezas vecinas comparten límite y no se atraviesan. Disposición según Gray para estudiantes (cap. 4, riñones): corteza, columnas entre las pirámides, papila dentro del cáliz
# menor, 2-3 cálices mayores, pelvis y uréter; arteria → segmentarias → interlobulares (por las columnas) → arqueadas (por la base de la pirámide) → corticales radiadas.
# El número de pirámides (9) y el trazado de los vasos son un ejemplo: varían de una persona a otra.
import sys, os, json, math, time, numpy as np, bpy
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from sinapsis_util import *
A = sys.argv[sys.argv.index('--') + 1:]; TR = A[0]; VIS = A[1:]; RAIZ = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
mx, mn = np.maximum, np.minimum; PZ = {}; LIN = {}
def lee(glb, noms):
    """mallas de un GLB en coordenadas del atlas, en mm"""
    bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=os.path.join(RAIZ, glb)); o = {}
    for ob in bpy.data.objects:
        if ob.type != 'MESH' or ob.name not in noms: continue
        me = ob.data; me.calc_loop_triangles(); P = np.zeros(len(me.vertices) * 3); me.vertices.foreach_get('co', P); P = P.reshape(-1, 3) @ np.array(ob.matrix_world)[:3, :3].T + np.array(ob.matrix_world)[:3, 3]
        T = np.zeros(len(me.loop_triangles) * 3, np.int32); me.loop_triangles.foreach_get('vertices', T); o[ob.name] = (np.stack([P[:, 0], P[:, 2], -P[:, 1]], 1) * 1000, T.reshape(-1, 3))
    return o
def sdf(V, T, G, banda):
    """distancia con signo a una malla cerrada (OpenVDB, que viene con Blender)"""
    import openvdb as vdb
    g = vdb.FloatGrid.createLevelSetFromPolygons((V / G.h).astype(np.float64), triangles=T.astype(np.uint32), transform=vdb.createLinearTransform(1.), halfWidth=banda / G.h); a = np.zeros(tuple(G.n), f32)
    # la rejilla G empieza en un múltiplo entero de h
    g.copyToArray(a, ijk=tuple(int(round(q / G.h)) for q in G.lo)); return a * G.h
def alcanza(rea, libre):
    """crece rea por dentro de libre hasta llenarlo"""
    while True:
        n0 = rea.sum()
        for q in range(3):
            a, b = np.moveaxis(rea, q, 0), np.moveaxis(libre, q, 0)
            for R in (range(1, len(a)), range(len(a) - 2, -1, -1)):
                k = 1 if R.step > 0 else -1
                for i in R: a[i] |= a[i - k] & b[i]
        if rea.sum() == n0: return rea
def unida(U, G, p):
    """quita los trozos sueltos: solo queda lo que está unido al punto p"""
    d = U < 0; r = np.zeros_like(d); i = np.round((np.asarray(p) - G.lo) / G.h).astype(int); r[tuple(slice(max(q - 2, 0), q + 3) for q in i)] = True; r &= d; r = alcanza(r, d); print('    suelto, %', round(100 * (1 - r.sum() / d.sum()), 2)); return np.where(d & ~r, .3, U).astype(f32)
def maciza(V, T, G, r):
    """distancia a la forma maciza de una cáscara: se cierran sus aberturas de menos de 2r y se rellena lo que no alcanza el exterior"""
    F = sdf(V, T, G, 40.); libre = F > r; rea = np.zeros_like(libre)
    for q in range(3):
        for i in (0, -1): sl = [slice(None)] * 3; sl[q] = i; rea[tuple(sl)] = libre[tuple(sl)]
    alcanza(rea, libre)
    H = np.where(rea, F - r, -np.abs(F - r) - .05).astype(f32); print('relleno, cm3', round((~rea).sum() * G.h ** 3 / 1000, 1)); v, q = red(H, G); t = np.concatenate([q[:, [0, 1, 2]], q[:, [0, 2, 3]]]); return sdf(v, t, G, 40.) + r
def muestra(F, G, p):
    """valor de un campo en los puntos p (interpolación trilineal)"""
    q = np.clip((np.atleast_2d(p) - G.lo) / G.h, 0, G.n - 1.001); i = q.astype(int); t = q - i; o = 0.
    for a in (0, 1):
        for b in (0, 1):
            for c in (0, 1): o = o + F[i[:, 0] + a, i[:, 1] + b, i[:, 2] + c] * np.where(a, t[:, 0], 1 - t[:, 0]) * np.where(b, t[:, 1], 1 - t[:, 1]) * np.where(c, t[:, 2], 1 - t[:, 2])
    return o
def grad(F, G, p, e=.8):
    g = np.stack([muestra(F, G, p + np.eye(3)[q] * e) - muestra(F, G, p - np.eye(3)[q] * e) for q in range(3)], 1); return g / (np.linalg.norm(g, axis=1, keepdims=True) + 1e-9)
def empuja(L, C, G, fijo=(0, 0), plano=None, it=90):
    """aparta los puntos (x, y, z, r) de los campos C = [(F, holgura)] sin mover los extremos, y suaviza; plano = (máscara, normal, valor) deja esos puntos en un plano"""
    L = L.copy(); n = len(L); w = np.ones(n)
    if fijo[0]: w[0] = 0
    if fijo[1]: w[-1] = 0
    for v_ in range(it + 12):
        for F, h in C:
            d = muestra(F, G, L[:, :3]) - L[:, 3] - h; k = d < 0
            if k.any(): L[k, :3] -= (grad(F, G, L[k, :3]) * d[k, None] * .7) * w[k, None]
        if v_ < it: L[1:-1, :3] = L[1:-1, :3] * .6 + (L[:-2, :3] + L[2:, :3]) * .2
        if plano: k = plano[0]; L[k, :3] += (plano[2] - L[k, :3] @ plano[1])[:, None] * plano[1]
    return L
def lisa(F, h):
    """quita el dentado de las aristas: promedio 1-2-1 del campo, recortado cerca de la superficie"""
    F = np.clip(F, -3 * h, 3 * h).astype(f32)
    for q in range(3): a = np.moveaxis(F, q, 0); b = a.copy(); b[1:-1] = (a[:-2] + 2 * a[1:-1] + a[2:]) / 4; F = np.moveaxis(b, 0, q)
    return F
def sinmigas(V, T, minimo=60):
    """quita los trozos de menos de «minimo» triángulos"""
    p = np.arange(len(V))
    while True:
        q = p.copy(); np.minimum.at(q, T.ravel(), np.repeat(p[T].min(1), 3)); q = q[q]
        if (q == p).all(): break
        p = q
    u, i, m = np.unique(p[T[:, 0]], return_inverse=True, return_counts=True); T = T[m[i] >= minimo]; k = np.unique(T); r = np.zeros(len(V), int); r[k] = np.arange(len(k)); return V[k], r[T]
def P(n, F, G, tris, suave=2): PZ[n] = M_(F, G, tris, suave); print('   ', n, len(PZ[n][1]), flush=True)
def rejilla(lo, hi, h): return Rejilla(np.floor(np.array(lo) / h) * h, np.array(hi), h)
def asienta(V, T, F, G, it=14):
    """tras reducir la malla: reparte los vértices por la superficie y los devuelve a F = 0, para que no queden triángulos doblados (picaduras); las aristas vivas no se mueven"""
    if not len(T): return V, T
    E_ = np.unique(np.sort(np.concatenate([T[:, [0, 1]], T[:, [1, 2]], T[:, [2, 0]]]), 1), axis=0); a, b = E_.T; n = np.bincount(E_.ravel(), minlength=len(V))[:, None] + 1e-9; V = V.copy(); viva = np.zeros(len(V), bool); g = grad(F, G, V, G.h); k = (g[a] * g[b]).sum(1) < .75; viva[a[k]] = viva[b[k]] = True
    for i in range(it):
        m = np.zeros_like(V); np.add.at(m, a, V[b]); np.add.at(m, b, V[a]); d = m / n - V; d -= g * (d * g).sum(1, keepdims=True); L = np.linalg.norm(d, axis=1, keepdims=True); d *= np.minimum(1, G.h * .5 / (L + 1e-9)) * .5; d[viva] = 0; V += d
        g = grad(F, G, V, G.h * .8); f = muestra(F, G, V); e = G.h * .8; h1, h0 = muestra(F, G, V + g * e), muestra(F, G, V - g * e); s_ = np.maximum((h1 - h0) / (2 * e), .35); q = np.clip(f / s_, -.3 * G.h, .3 * G.h)[:, None]; q[viva] = 0; V -= q * g
    return V, T
def M_(F, G, tris, suave=2): F = lisa(F, G.h); return asienta(*sinmigas(*malla(F, G, tris, suave)), F, G)
def pasa(F, G, H):
    """lleva un campo de la rejilla G a la H (interpolación trilineal por ejes)"""
    for q in range(3):
        u = np.clip((H.e[q] - G.lo[q]) / G.h, 0, G.n[q] - 1.001); i = u.astype(int); t = (u - i).astype(f32)[:, None, None]; A = np.moveaxis(F, q, 0); F = np.moveaxis(A[i] * (1 - t) + A[i + 1] * t, 0, q)
    return np.ascontiguousarray(F, f32)
def separa(V, T, cortes, hol=.02):
    """corta una malla cerrada por planos locales [(punto, normal, radio)] y tapa los dos lados con la misma arista: los trozos casan sin rendija. Devuelve [(V, T)]"""
    import bmesh; from mathutils import Vector
    V, T = np.asarray(V, float), np.asarray(T); T = T if np.einsum('ij,ij->i', V[T[:, 0]], np.cross(V[T[:, 1]], V[T[:, 2]])).sum() > 0 else T[:, ::-1]   # caras hacia fuera
    bm = bmesh.new(); vs = [bm.verts.new(v) for v in np.asarray(V, float).tolist()]; LZ = []
    for t in np.asarray(T).tolist():
        try: bm.faces.new([vs[q] for q in t])
        except ValueError: pass
    for p, n, r in cortes:
        p, n = Vector([float(q) for q in p]), Vector([float(q) for q in nrm(n)]); fs = [f for f in bm.faces if (f.calc_center_median() - p).length < r + 1.5]; ge = list({*fs, *(e for f in fs for e in f.edges), *(v for f in fs for v in f.verts)})
        ce = {e for e in bmesh.ops.bisect_plane(bm, geom=ge, dist=1e-6, plane_co=p, plane_no=n)['geom_cut'] if isinstance(e, bmesh.types.BMEdge)}; L = []
        while ce:
            e = ce.pop(); g, pila = [e], [*e.verts]
            while pila:
                for x in pila.pop().link_edges:
                    if x in ce: ce.discard(x); g.append(x); pila += x.verts
            W = {v for x in g for v in x.verts}
            gr = {}
            for x in g:
                for v in x.verts: gr[v] = gr.get(v, 0) + 1
            if len(g) > 4 and all(q % 2 == 0 for q in gr.values()) and all((v.co - p).length < r for v in W): L += g
        if not L: print('    ! corte sin lazo en', [round(q, 1) for q in p]); continue
        LZ.append((np.array(p), np.array(n), [(tuple(x.verts[0].co), tuple(x.verts[1].co)) for x in L])); bmesh.ops.split_edges(bm, edges=L)
    bm.verts.index_update(); V = np.array([v.co[:] for v in bm.verts]); bmesh.ops.triangulate(bm, faces=bm.faces[:]); T = np.array([[v.index for v in f.verts] for f in bm.faces]); bm.free(); k = np.unique(T); r_ = np.zeros(len(V), int); r_[k] = np.arange(len(k)); V, T = V[k], r_[T]
    p = np.arange(len(V))
    while True:
        q = p.copy(); np.minimum.at(q, T.ravel(), np.repeat(p[T].min(1), 3)); q = q[q]
        if (q == p).all(): break
        p = q
    S = []
    for u in np.unique(p[T[:, 0]]): t = T[p[T[:, 0]] == u]; k = np.unique(t); r_ = np.zeros(len(V), int); r_[k] = np.arange(len(k)); S.append([V[k], r_[t]])
    from mathutils.geometry import delaunay_2d_cdt
    for p, n, ar in LZ:   # tapa: triangulación que respeta los bordes; dentro = número impar de cruces
        ar = np.array(ar); cv, q = np.unique(ar.reshape(-1, 3).round(5), axis=0, return_inverse=True); q = q.ravel().reshape(-1, 2); q = q[q[:, 0] != q[:, 1]]; e1 = nrm(np.cross(n, [.3, .9, .2])); e2 = np.cross(n, e1); uv = np.stack([(cv - p) @ e1, (cv - p) @ e2], 1)
        r2 = delaunay_2d_cdt([Vector(x) for x in uv.tolist()], q.tolist(), [], 0, 1e-7); uv2 = np.array([x[:] for x in r2[0]]); ct = np.array([list(x) for x in r2[2]]); cv = p + uv2[:, :1] * e1 + uv2[:, 1:] * e2; o0 = [x[0] if x else -1 for x in r2[3]]; ok = np.array(o0) >= 0; cv0 = np.unique(ar.reshape(-1, 3).round(5), axis=0); cv[ok] = cv0[np.array(o0)[ok]]
        g = uv2[ct].mean(1); a_, b_ = uv[q[:, 0]], uv[q[:, 1]]; cr = (a_[None, :, 1] > g[:, None, 1]) != (b_[None, :, 1] > g[:, None, 1]); xx = a_[None, :, 0] + (g[:, None, 1] - a_[None, :, 1]) * (b_ - a_)[None, :, 0] / np.where((b_ - a_)[None, :, 1] == 0, 1e-12, (b_ - a_)[None, :, 1]); ct = ct[((cr & (xx > g[:, None, 0])).sum(1) % 2) == 1]
        if not len(ct): print('    ! tapa vacía en', p.round(1)); continue
        m = np.einsum('ij,j->i', np.cross(cv[ct[:, 1]] - cv[ct[:, 0]], cv[ct[:, 2]] - cv[ct[:, 0]]), n) < 0; ct[m] = ct[m][:, ::-1]; cl_ = {tuple(q) for q in cv.round(4).tolist()}
        for s_ in S:
            t = np.array([tuple(q) in cl_ for q in s_[0].round(4).tolist()]) if len(s_[0]) else np.zeros(0, bool)
            if t.sum() < 5: continue
            f = t[s_[1]].any(1); la = np.einsum('ij,j->i', s_[0][s_[1][f]].mean(1) - p, n)
            for sg in (1, -1):
                if (la * sg > 1e-5).sum() > 4: s_[1] = np.concatenate([s_[1], (ct[:, ::-1] if sg > 0 else ct) + len(s_[0])]); s_[0] = np.concatenate([s_[0], cv])
    for v, t in S:   # cada cara del corte se retira hol hacia su lado: dos tapas en el mismo sitio parpadean
        for p, n, ar in LZ:
            k = np.isin(np.arange(len(v)), t); cl_ = {tuple(q) for q in np.array(ar).reshape(-1, 3).round(4).tolist()}; m = np.array([tuple(q) in cl_ for q in v.round(4).tolist()]) | ((np.abs((v - p) @ n) < 2e-5) & (np.linalg.norm(v - p, axis=1) < 500)); m &= k
            if m.any(): f = m[t].any(1) & ~m[t].all(1); sg = np.sign(np.median((v[t[f]].mean(1) - p) @ n)) if f.any() else 0; v[m] += n * sg * hol
    o = []
    for v, t in S: _, i, q = np.unique(v.round(4), axis=0, return_index=True, return_inverse=True); t = q.ravel()[t]; t = t[(t[:, 0] != t[:, 1]) & (t[:, 1] != t[:, 2]) & (t[:, 0] != t[:, 2])]; o.append((v[i], t))
    return o
FILO = set()
def pon_(n, L):
    """guarda como pieza n los trozos L, con las aristas del corte vivas"""
    PZ[n] = junta(L); FILO.add(n); print('   ', n, len(PZ[n][1]), 'trozos', len(L), flush=True)
def reparte_(S, EJ):
    """da a cada trozo el nombre del eje más próximo: EJ = {pieza: puntos (x, y, z, r)}"""
    o = {k: [] for k in EJ}; K = list(EJ)
    for v, t in S: w = v[::max(1, len(v) // 300)]; d = np.stack([(np.linalg.norm(w[:, None] - np.asarray(EJ[k])[None, :, :3], axis=2) - np.asarray(EJ[k])[None, :, 3]).min(1) for k in K]); o[K[int(np.bincount(d.argmin(0), minlength=len(K)).argmax())]].append((v, t))
    for k in K:
        if o[k]: pon_(k, o[k])
        else: print('    ! sin malla:', k)
def camino(libre, coste, fuente, meta):
    """el camino más barato (Dijkstra, 26 vecinas) por las casillas libres, desde la casilla de «fuente» que antes se alcance hasta la meta"""
    import heapq
    N6 = [(a, b, c, math.sqrt(a * a + b * b + c * c)) for a in (-1, 0, 1) for b in (-1, 0, 1) for c in (-1, 0, 1) if a or b or c]; m = tuple(int(q) for q in meta); D_ = {m: 0.}; de = {m: None}; H = [(0., m)]; S = libre.shape; ya = set()
    while H:
        d, x = heapq.heappop(H)
        if x in ya: continue
        ya.add(x)
        if fuente[x]:
            o = []
            while x is not None: o.append(x); x = de[x]
            return np.array(o)
        for a, b, c, l in N6:
            y = (x[0] + a, x[1] + b, x[2] + c)
            if y in ya or min(y) < 0 or y[0] >= S[0] or y[1] >= S[1] or y[2] >= S[2] or not libre[y]: continue
            e = d + l * float(coste[y])
            if e < D_.get(y, 1e9): D_[y] = e; de[y] = x; heapq.heappush(H, (e, y))
    return None
def remuestra(L, paso):
    s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(L[:, :3], axis=0), axis=1))]; u = np.linspace(0, s[-1], max(4, int(s[-1] / paso) + 1)); return np.stack([np.interp(u, s, L[:, q]) for q in range(L.shape[1])], 1)
def roce(A, B):
    """hueco mínimo entre las paredes de dos cadenas de puntos (x, y, z, r)"""
    return float((np.linalg.norm(A[:, None, :3] - B[None, :, :3], axis=2) - A[:, None, 3] - B[None, :, 3]).min())

def v_r():
    HR = lee('data/rinon_hra.glb', ['n3551']); V, T = HR['n3551']; c = (V.max(0) + V.min(0)) / 2; h = .4; CIE = 11.
    w, E = np.linalg.eigh(np.cov((V - V.mean(0)).T)); a = E[:, 2] * np.sign(E[1, 2]); m = np.array([-1., 0, .22]); m = nrm(m - a * m.dot(a)); l = -m; f = np.cross(l, a); f *= np.sign(f[2]); M = np.stack([l, a, f])  # l lateral, a arriba, f delante
    Q = (V - c) @ M.T; print('medidas (lateral, largo, grosor)', Q.min(0).round(1), Q.max(0).round(1)); W = lambda q: c + np.asarray(q, float) @ M
    G = rejilla(V.min(0) - [17, 17, 16], V.max(0) + 16, h); X = [((G.X - c[0]) * M[i, 0] + (G.Y - c[1]) * M[i, 1] + (G.Z - c[2]) * M[i, 2]).astype(f32) for i in range(3)]; l_, a_, f_ = X
    SK = maciza(V, T, G, CIE); l0 = Q[np.abs(Q[:, 1]) < 6][:, 0].min(); f0 = Q[(np.abs(Q[:, 1]) < 6)][:, 2].mean(); print('fondo del hilio', round(l0, 1), 'grosor medio', round(f0, 1))
    SS = sU(elip(l_ - (l0 + 11), a_, f_ - f0, 14.5, 29, 10.), elip(l_ - (l0 - 4), a_ + 1, f_ - f0, 17, 15, 9.), 6).astype(f32)   # seno, abierto por el hilio
    D = -SK; frac = np.where(SS > 0, SS / mx(SS + mx(D, 0), .5), 0); FC = .60
    # ── pirámides: ángulo en el plano frontal (0 = lateral, 90 = arriba) y hacia delante o detrás ──
    DEF = [(84, 4), (44, -9), (6, 9), (-36, -9), (-82, 4), (28, 68), (-26, 68), (24, -68), (-28, -68)]; AX = []
    for ph, el in DEF:
        ph, el = math.radians(ph), math.radians(el); d = np.array([math.cos(ph) * math.cos(el), math.sin(ph) * math.cos(el), math.sin(el)]); o = np.array([l0 + 8, 20 * math.sin(ph) * (1 if abs(el) < 1 else 1.35), f0]); t = np.linspace(0, 50, 501)
        s = muestra(SS, G, W(o + d * t[:, None])); fr = muestra(frac.astype(f32), G, W(o + d * t[:, None])); i = int(np.argmax(s > 0)); j = int(np.argmax(fr > FC)); AX.append((o, d, t[i], t[j]))
    L = []
    for o, d, t0, t1 in AX: q = [X[i] - o[i] for i in range(3)]; t = q[0] * d[0] + q[1] * d[1] + q[2] * d[2]; r = np.sqrt(mx(q[0] ** 2 + q[1] ** 2 + q[2] ** 2 - t * t, 0)); L.append((np.where(t < 0, r + 30, r).astype(f32), (t - t0).astype(f32)))
    LL = np.stack([q[0] for q in L]); PY = G.lleno(); PYI = []; cort = (frac - FC) * mx(SS + D, .5)
    for i, (r, x) in enumerate(L):
        otro = np.delete(LL, i, 0).min(0); xx = np.clip(x + 4.2, 0, 30); F = sX(r - (2.3 + .5 * xx + .03 * xx * xx), (r - otro) * .5 + 2.3, 2.); F = sX(F, cort, 1.2); F = sX(F, -(x + 4.2), 2.4); F = mx(F, 1.6 - D); PYI.append(F.astype(f32)); PY = mn(PY, F)
    del LL; PY = PY.astype(f32)
    # ── vía urinaria: copa alrededor de cada papila → cáliz mayor → pelvis → uréter ──
    seg = lambda L4: segs(np.array([(*W(q[:3]), q[3]) for q in L4])); NM = [(l0 + 4, 14.5, f0 - 1), (l0 + 3, .5, f0 - 1), (l0 + 4, -13.5, f0 - 1)]; HM = [0, 0, 1, 2, 2, 0, 2, 1, 2]; me, MEc = [], G.lleno()
    for (o, d, t0, t1), k in zip(AX, HM):
        p = lambda x: o + d * (t0 + x); nd = np.array(NM[k]); q = p(-9.5); s = seg([(*p(1.5), 5.3), (*p(-4.), 5.0), (*p(-7), 3.2)]); w = tubos(G, s, 0); x = sum((X[i] - o[i]) * d[i] for i in range(3)) - t0; MEc = sU(MEc, mx(w, x - .6), 1.2)
        v = q * .5 + nd * .5; me += segs(curva([(*W(p(-6)), 3.2), (*W(q * .75 + nd * .25), 2.3), (*W(nd), 2.6)], 6))
    ME = sU(MEc, tubos(G, me, 0), 1.6); PEL = [(l0 - 4.5, -2, f0 - 2.5, 5.6), (l0 - 9.5, -6, f0 - 3, 4.6), (l0 - 13.5, -13, f0 - 3, 3.1)]
    MA = tubos(G, sum([segs(curva([(*W(n), 2.9), (*W((np.array(n) + PEL[0][:3]) / 2 + [0, n[1] * .12, 0]), 3.3), (*W(PEL[0][:3]), 4.4)], 6)) for n in NM], []), 0); PE = tubos(G, seg(PEL), 0)
    ur = [(*W(PEL[2][:3]), 3.0), (*W((l0 - 15.5, -21, f0 - 3)), 2.3), (*W((l0 - 16.5, -35, f0 - 2)), 2.2), (*W((l0 - 17, -60, f0)), 2.2)]; UR = tubos(G, segs(curva(ur, 8)), 0)
    VU = sU(sU(ME, MA, 2.), sU(PE, UR, 1.5), 2.5); INT = VU + .95; VU = mx(VU, .25 - PY); VUs = sX(VU, -INT, .35); VUs = mx(VUs, -56 - a_); CO = {'calmen': ME, 'calmay': MA, 'pelvis': PE, 'ureter': UR}
    # ── vasos ──
    def adentro(o, d, val):  # punto del rayo donde frac = val
        t = np.linspace(0, 55, 551); return o + d * t[int(np.argmax(muestra(frac, G, W(o + d * t[:, None])) > val))]
    L9 = L; frac = frac.astype(f32); CAL = VU.astype(f32); cort = cort.astype(f32); PAR = [(i, j) for i in range(9) for j in range(i) if float(np.dot(AX[i][1], AX[j][1])) > .28 and (i, j) not in ((6, 5), (8, 7))]   # entre las dos de delante y entre las dos de detrás no hay columna: ahí se abre el hilio
    # Cada arteria interlobular nace de una segmentaria, rodea los cálices por el seno (camino más corto que no los toca), sube por el centro de su columna y acaba en dos arqueadas sobre la
    # base de las pirámides vecinas; su vena va al lado. Las cuatro columnas del plano frontal llevan los vasos en el plano del corte coronal (FP), y ahí se ven abiertos a lo largo.
    r = np.random.default_rng(7); FP = f0 - .72; q4 = lambda q, rr: (*W(q), rr); LABIO = mx(SK - .85, -SS).astype(f32); con = [(CAL, .35), (PY, .1), (LABIO, .4)]; HA = np.array([l0 - 11, 3, f0 + 4.]); HB = np.array([l0 - 31, 7, f0 + 4.]); HV = np.array([l0 - 12, 0, f0 + 10.])
    SEGA = [(l0 + 2, 14, f0 + 4.), (l0 + 1, 8, f0 + 7.2), (l0 + 1, -8, f0 + 7.2), (l0 + 2, -16, f0 + 4.), (l0 + 0, 0, f0 - 8.3)]; SEGV = [(l0 - 2, 16, f0 + 6.8), (l0 - 1, 0, f0 + 8.6), (l0 - 2, -16, f0 + 6.8)]
    aren = curva([q4(HB, 2.9), q4((HA + HB) / 2 + [0, .6, .4], 2.8), q4(HA, 2.6)], 8); aseg = []
    for k, s in enumerate(SEGA): md = (HA + np.array(s)) / 2 + ([-2, 5.5, -6] if k == 4 else [0, s[1] * .14, 1.2]); aseg.append(empuja(curva([q4(HA, 2.3), q4(md, 1.8), q4(s, 1.3)], 14), con, G, (1, 0)))
    print('   segmentarias: hueco al borde del hilio', [round(float((muestra(LABIO, G, q[:, :3]) - q[:, 3]).min()), 2) for q in aseg]); fa = tubos(G, sum([segs(q) for q in [aren] + aseg], []), .8); vren = curva([q4(HV + [-19, 5, -3], 4.2), q4(HV + [-9, 2, -.5], 4.), q4(HV, 3.6)], 8); vseg = []
    for s in SEGV: vseg.append(empuja(curva([q4(HV, 3.2), q4((HV + np.array(s)) / 2 + [0, s[1] * .1, .6], 2.6), q4(s, 1.7)], 14), con + [(fa, .3)], G, (1, 0)))
    m_ = tuple((np.array(F_.shape) + 1) // 2 for F_ in (SS,))[0]; Gc = Rejilla(G.lo, G.lo + (m_ - 1) * .8 - .01, .8); c_ = lambda F: F[::2, ::2, ::2]; CALc, PYc, SSc, SKc, cortc = c_(CAL), c_(PY), c_(SS), c_(SK), c_(cort); UL = {}; ARR = {id(q): q[:0] for q in aseg + vseg}   # ARR = lo que hay entre el tronco y cada vaso
    aint, vint, aarq, varq, arad, vrad, CAD, ARC = [], [], [], [], [], [], [[], []], []
    def nivel(o, d, lev): t = np.linspace(4, 55, 1021); return o + d * t[int(np.argmax(muestra(cort, G, W(o + d * t[:, None])) > lev))]
    def sinus(o, d): t = np.linspace(0, 55, 551); return o + d * t[int(np.argmax(muestra(frac, G, W(o + d * t[:, None])) > .06))]
    INF = []; NIV = (2.6, .95); lleno_ = lambda q: np.array([q[0], q[1], 0.])
    for i, j in sorted(PAR, key=lambda q: (max(q) > 4, q)):
        cor = max(i, j) < 5; tras = max(i, j) > 6; oi, di = AX[i][:2]; oj, dj = AX[j][:2]
        if cor: oi, oj = [np.array([q[0], q[1], FP]) for q in (oi, oj)]; di, dj = nrm(lleno_(di)), nrm(lleno_(dj))
        o = (oi + oj) / 2; d = nrm(di + dj); av = dj - di; av = nrm(av - d * av.dot(d)); n = np.cross(d, av); n = n if n[2] > 0 else -n; INF.append((i, j, cor, tras, o, d, oi, di, oj, dj, av, n))
    for v in (0, 1):   # primero todas las arterias y después las venas
        r0 = (.78, .9)[v]
        for I_, (i, j, cor, tras, o, d, oi, di, oj, dj, av, n) in enumerate(INF if v == 0 else sorted(INF, key=lambda q: (q[3], q[2]))):
            des = av * (-.95, 1.0)[v]; q0, q1 = sinus(o, d), nivel(o, d, NIV[v]); u_ = np.linspace(0, .7, 71)[:, None]; z_ = W(q0 * (1 - u_) + q1 * u_ + des); q0 = q0 + (q1 - q0) * u_[int(np.argmax((muestra(CAL, G, z_) > r0 + .75) & (muestra(PY, G, z_) > r0 + .1)))]; col_ = np.array([(*W(q0 * (1 - u) + q1 * u + des), r0 * (.98 - .14 * u)) for u in np.linspace(0, 1, 12)])
            me_ = np.round((col_[0, :3] - Gc.lo) / .8).astype(int); ca = None
            for ext, hol in ((0, .45), (0, .25), (1, .45), (0, .1), (1, .25), (1, .1), (1, 0)):   # ext: una vena puede desembocar en otra interlobular ya trazada
                if ext and not v: continue
                PAD = (aseg[4:] if tras else aseg[:4]) if v == 0 else vseg + (vint if ext else []); otros = [q for L_ in ([aren], aseg, aint, [vren] if v else [], vseg if v else [], vint) for q in L_ if not any(q is p for p in PAD)]; so_ = sum([segs(q) for q in otros], [])
                OVc = tubos(Gc, so_, 0); PAc = tubos(Gc, sum([segs(q[len(q) // 2:]) for q in PAD], []), 0)
                cl_ = np.minimum.reduce([CALc - .3, PYc - .1, OVc - .2]) - r0 - hol; li = ((cl_ > 0) | (PAc < .4)) & ((SSc < -r0 - .2) | (mx(cortc + 1.5, SKc + 1.6 + r0) < 0)); li[tuple(slice(q - 1, q + 2) for q in me_)] = True; ca = camino(li, 1 + 3 * np.exp(-mx(cl_, 0) / .9) + np.clip(SSc, 0, 1.2) * 1.2, PAc < -.3, me_)
                if ca is not None: break
            if ca is None: print('   ! sin camino', 'av'[v], i, j); continue
            c0 = Gc.lo + ca * .8; ej = np.concatenate([q[len(q) // 2:] for q in PAD]); e = ej[np.argmin(np.linalg.norm(ej[:, :3] - c0[0], axis=1))]; pa = next(q for q in PAD if (np.abs(q - e).sum(1) < 1e-9).any()); ie = int(np.argmin(np.linalg.norm(pa[:, :3] - e[:3], axis=1)))
            c0 = c0[1:-1] if len(c0) > 4 else c0[1:2]; L = remuestra(np.vstack([[*e[:3], min(e[3], r0 * 1.3)], np.c_[c0, np.full(len(c0), r0 * 1.02)], col_]), .9); f_c = (L[:, :3] - c) @ M.T; dc = np.linalg.norm(L[:, None, :3] - col_[None, :, :3], axis=2).min(1) < .6
            OV = tubos(G, so_, 0); L = empuja(L, [(CAL, .3), (PY, .1), (OV, .15)], G, (1, 1), (np.where(dc)[0], f, float(W([0, 0, FP]) @ f)) if cor else None); (aint, vint)[v].append(L); pre = np.vstack([ARR[id(pa)], pa[:ie + 1]]); ARR[id(L)] = pre; UL[id(pa)] = max(UL.get(id(pa), 0), ie)
            hc, hp, ho = [float((muestra(F_, G, L[1:, :3]) - L[1:, 3]).min()) for F_ in (CAL, PY, OV)]; print('  ', 'av'[v], (i, j), 'plano' if cor else 'detrás' if tras else 'delante', 'largo', round(float(np.linalg.norm(np.diff(L[:, :3], axis=0), axis=1).sum())), 'hueco a cálices, pirámides y vasos', round(hc, 2), round(hp, 2), round(ho, 2), 'holgura', hol, 'ext', ext)
            for oo, dd, sg in ((oi, di, -1), (oj, dj, 1)):
                k_ = i if sg < 0 else j
                if v and k_ < 5: oo, dd = np.array([AX[k_][0][0], AX[k_][0][1], FP]), nrm(lleno_(AX[k_][1]))   # las venas arqueadas se unen en el centro de la base
                ps = [(*L[-1, :3], r0 * .84)]; US = np.linspace(.1, .82 if v == 0 else 1., 9)
                for u in US:
                    dq = nrm(d * (1 - u) + dd * u); oq = o * (1 - u) + oo * u; q = nivel(oq, dq, NIV[v]); x = float((q - q1).dot(av)); esq = 0. if not v or sg > 0 else 1.85 * float(np.clip((3.4 - abs(x + .95)) / 1.4, 0, 1)); ps.append((*W(q - n * esq), r0 * (.8 - (.42 if v == 0 else .25) * u)))
                cu = curva(ps, 5); (aarq, varq)[v].append(cu); ARC.append((v, cu, n, cor)); CAD[v].append([q.tolist() for q in ((aren, vren)[v], pre, L, cu)])
    def poda(R_, r1):
        """cada rama termina donde sale su última interlobular y se afina hasta ella: sin muñones"""
        o_ = []
        for q in R_:
            if id(q) not in UL: print('   ! rama sin interlobulares'); continue
            q = q[:UL[id(q)] + 1].copy(); u = np.linspace(0, 1, len(q)); q[:, 3] = np.minimum(q[:, 3], np.interp(u, [.45, 1], [q[0, 3], r1])); o_.append(q)
        return o_
    aseg, vseg = poda(aseg, .92), poda(vseg, 1.05)
    FA, FV = tubos(G, sum([segs(q) for q in aarq + aint], []), 0), tubos(G, sum([segs(q) for q in varq + vint], []), 0)
    for v, cu, n, cor in ARC:
        for k in ((.3, .44, .58, .72, .86, .99) if v == 0 else (.24, .4, .56, .72, .88)):
            q = cu[int(k * (len(cu) - 1)), :3]; g = grad(SK, G, q[None])[0]; n_ = (n @ M)
            if cor: g = nrm(g - f * g.dot(f))
            else: g = nrm(g + r.normal(size=3) * .14)
            L_ = max(float(muestra(D, G, q)[0]) - r.uniform(1.8, 3.2), 0)
            if L_ < 3: continue
            rr = (.46, .52)[v]; b = nrm(r.normal(size=3)) * .35; b = b - f * b.dot(f) if cor else b
            if v == 0: ps = [(*q, rr), (*(q + g * L_ * .5 + b), rr * .9), (*(q + g * L_), rr * .7)]
            else: ps = [(*q, rr), (*(q + g * .5 - n_ * .95), rr), (*(q + g * 1.7 - n_ * 1.35), rr), (*(q + g * L_ * .6 - n_ * 1.35 + b), rr * .9), (*(q + g * L_ - n_ * 1.35), rr * .7)]   # pasa por detrás de la arteria arqueada
            L = curva(ps, 4); (arad, vrad)[v].append(L)
    print('   vasos: interlobulares', len(aint), len(vint), 'arqueadas', len(aarq), len(varq), 'radiadas', len(arad), len(vrad), 'hueco mínimo arteria-vena (interlobulares)', round(min(roce(a_i, b_i) for a_i in aint for b_i in vint), 2))
    Gv = rejilla(G.lo, G.lo + (G.n - 1) * h, .28); pv_ = lambda F: pasa(F.astype(f32), G, Gv); TA = {'aren': [aren], 'aseg': aseg, 'aint': aint, 'aarq': aarq, 'arad': arad}; TV = {'vren': [vren] + vseg, 'vint': vint, 'varq': varq, 'vrad': vrad}
    campo_ = lambda T_: {k: tubos(Gv, sum([segs(q) for q in s], []), 0).astype(f32) for k, s in T_.items()}; CA, CV = campo_(TA), campo_(TV); CALv = pv_(CAL); borde = pv_(np.where((SS > 0) & (l_ > l0 + 5), SK + 1.4, l0 - 29 - l_))
    def une(C_, t0):
        t = None
        for q in C_.values(): t = q if t is None else sU(t, q, .5)
        n0 = (t < 0).sum(); t = mx(t, borde); n1 = (t < 0).sum(); t = mx(t, .06 - CALv); n2 = (t < 0).sum(); print('   recorte de los vasos, %: borde', round(100 * (1 - n1 / n0), 2), 'cálices', round(100 * (1 - n2 / n1), 2)); return unida(t, Gv, t0)
    ta = une(CA, aren[10, :3]); tv = une(CV, vren[10, :3]); n0 = (tv < 0).sum(); tv = mx(tv, .06 - ta); print('   vena quitada por la arteria, %', round(100 * (1 - (tv < 0).sum() / n0), 2)); tv = unida(tv, Gv, vren[10, :3])
    def reparte(U, C_, tris, G):
        """reparte U entre sus campos; en cada unión, la pieza que va después entra .15 mm bajo la anterior, algo más fina: no queda rendija"""
        K_ = list(C_)
        for m, k in enumerate(K_):
            q = mx(U, -99.)
            if m: a_ = np.minimum.reduce([C_[x] for x in K_[:m]]); q = mx(q + .06 * np.clip((C_[k] - a_) / .3 + 1, 0, 1), (C_[k] - a_) * .5 - .15)
            if m + 1 < len(K_): q = mx(q, (C_[k] - np.minimum.reduce([C_[x] for x in K_[m + 1:]])) * .5 - .01)
            P(k, q, G, tris[k], 1)
    reparte(ta, CA, {'aren': 1800, 'aseg': 6000, 'aint': 12000, 'aarq': 14000, 'arad': 26000}, Gv); reparte(tv, CV, {'vren': 7000, 'vint': 11000, 'varq': 14000, 'vrad': 19000}, Gv); del CA, CV; vac = lambda t: pasa(t, Gv, G)
    # el tejido lleva el hueco de cada vaso: así el corte lo enseña dentro del tejido y no a través de él
    hue = .1 - mn(ta, tv); ta, tv = vac(ta), vac(tv); fm = f_ - f0; caps = mx(mx(SK, -(SK + .85)), .1 - SS - 12 * np.clip((l_ - l0 - 10.5) / 2.5, 0, 1)); par = mx(pv_(mx(SK + .9, .1 - SS)), hue); cv_, pyv = pv_(cort), pv_(PY)
    def mitades(a, b, F, G, tris):
        """una sola malla cortada por delante de los vasos del plano medio: las dos mitades casan sin grieta"""
        V_, T_ = M_(F, G, tris, 2); S = separa(V_, T_, [(W([0, 0, f0 + 1.2]), f, 400.)]); lado = [float(((v[t].mean(1) - W([0, 0, f0 + 1.2])) @ f).mean()) for v, t in S]; pon_(a, [q for q, s in zip(S, lado) if s > 0]); pon_(b, [q for q, s in zip(S, lado) if s <= 0])
    mitades('capA', 'capP', caps, G, 24000); mitades('corA', 'corP', mx(par, .03 - cv_), Gv, 96000)
    P('colum', mx(mx(par, cv_ + .03), .05 - pyv), Gv, 44000); ap = np.minimum.reduce([np.where(PYI[i] < 1.5, L_q[1], 99) for i, L_q in enumerate(L9)]); P('piram', mx(PY, 1.2 - ap), G, 26000); P('papil', mx(PY, ap - 1.15), G, 9000)
    LIN['f'] = [*map(float, f), float(W([0, 0, f0]) @ f)]; LIN['via'] = [[*W(o + d * (t0 - 5))] for o, d, t0, t1 in AX], [[*W(NM[k])] for k in HM], [[*W(q[:3])] for q in PEL] + [list(map(float, q[:3])) for q in ur[1:]]
    LIN['art'], LIN['ven'] = CAD
    reparte(VUs, CO, {'calmen': 20000, 'calmay': 7000, 'pelvis': 5000, 'ureter': 4000}, G)
    P('grasa', mx(mx(mx(mx(mx(SS, SK + 1.2), .3 - ta), .3 - tv), .3 - mn(VU, INT)), .3 - PY), G, 22000)

def linea(V, eje, n):
    """eje de un tubo de la malla del atlas: centro y radio por tramos"""
    q = V[:, eje]; b = np.linspace(q.min(), q.max(), n + 1); L = []
    for i in range(n):
        k = (q >= b[i] - .5) & (q <= b[i + 1] + .5)
        if k.sum() > 3: c = V[k].mean(0); e = np.delete(np.arange(3), eje); L.append([*c, np.median(np.linalg.norm((V[k] - c)[:, e], axis=1))])
    return np.array(L)
def v_s():
    HR = lee('data/rinon_hra.glb', ['n3551', 'n3552', 'n3555', 'n3556']); B = lee('trailers/modelos/rinones_cuerpo.glb', ['n2179', 'n2615', 'n2172', 'n2171', 'n2591', 'n2593', 'n2200', 'n2201', 'n2610', 'n2611', 'n3557', 'n3558', 'n3553', 'n3584', 'n3585']); h = .6; K = {}
    for k in ('n3551', 'n3552'):
        V, T = HR[k]; G = rejilla(V.min(0) - 14, V.max(0) + 14, h); F = maciza(V, T, G, 11.); K[k] = (F, G); P('s_' + k, F, G, 9000)
    G = rejilla([-76, 975, -46], [80, 1216, 48], h)
    lle = lambda k: np.where(np.ones(tuple(G.n), bool), 40., 0).astype(f32)
    KF = lle(0)
    for F, g in K.values(): i = np.round((g.lo - G.lo) / h).astype(int); a = np.maximum(i, 0); b = np.minimum(i + g.n, G.n); w = tuple(slice(a[q], b[q]) for q in range(3)); KF[w] = mn(KF[w], F[tuple(slice(a[q] - i[q], b[q] - i[q]) for q in range(3))])
    ao = linea(B['n2179'][0], 1, 10); ca = linea(B['n2615'][0], 1, 8); suav = lambda L: np.vstack([L[:1], (L[:-2] + L[1:-1] * 2 + L[2:]) / 4, L[-1:]]); ao, ca = suav(ao), suav(ca); ao[:, 3] = np.linspace(8.2, 9.2, len(ao)); ca[:, 3] = 10.
    def ili(k, L, r): q = linea(B[k][0], 1, 6)[::-1]; q[:, 3] = r; return segs(curva(np.vstack([[*L[0, :3], r * 1.1], q[1:]]), 8))
    fA = tubos(G, segs(curva(ao, 8)), 0); fIa = tubos(G, ili('n2200', ao, 5.) + ili('n2201', ao, 5.), 1.); fA_ = sU(fA, fIa, 3).astype(f32)
    ca[:, 0] = mn(ca[:, 0], -11.5); fV = tubos(G, segs(curva(ca, 8)), 0); cv = [segs(empuja(np.array([*map(lambda s: s[:4], S), S[-1][4:]]), [(fA_, .4)], G, (0, 1))) for S in (ili('n2610', ca, 5.6), ili('n2611', ca, 5.6))]; fIv = tubos(G, cv[0] + cv[1], 1.); fV_ = sU(fV, fIv, 3).astype(f32)
    ra, rv, pe, LIN['s'] = [], [], [], {}
    for lado, art, ven, ur, pel, rk in ((1, 'n2172', 'n2593', 'n3557', 'n3555', 'n3551'), (-1, 'n2171', 'n2591', 'n3558', 'n3556', 'n3552')):
        H = HR[pel][0].mean(0); d = lambda L: L if (L[-1, 0] * lado > L[0, 0] * lado) else L[::-1]
        a = d(linea(B[art][0], 0, 6)); y0 = a[0, 1]; ini = [np.interp(y0, ao[:, 1], ao[:, q]) for q in range(3)]; a = np.array([[*ini, 2.9], *[[*q[:3], 2.7] for q in a[1:-1]], [H[0] + lado * 1, H[1] + 5, H[2] + 1.5, 2.4]]); a = empuja(curva(a, 8), [(fV_, .5)], G, (1, 1)); ra += segs(a)
        v = d(linea(B[ven][0], 0, 7)); ini = [np.interp(v[0, 1], ca[:, 1], ca[:, q]) for q in range(3)]; v = np.array([[*ini, 4.4], *[[*q[:3], 4.0] for q in v[1:-1]], [H[0] - lado * 2, H[1] + 1, H[2] + 8, 3.6]]); fa = tubos(G, segs(a), 0).astype(f32); v = empuja(curva(v, 8), [(fA_, .5), (fa, .4)], G, (1, 1)); rv += segs(v)
        u = linea(B[ur][0], 1, 26)[::-1]; u[:, 3] = 2.3; u = suav(suav(u)); u = np.vstack([[H[0] + lado * 2, H[1], H[2] - 3, 6.5], [H[0] - lado * 5, H[1] - 6, H[2] - 3, 5.], [H[0] - lado * 8.5, H[1] - 15, H[2] - 2, 3.], u[u[:, 1] < H[1] - 24]]); u = empuja(curva(u, 6), [(fIa.astype(f32), .6), (fIv.astype(f32), .6)], G, (1, 1)) if 1 else u; pe.append(u); LIN['s'][rk] = [list(map(float, q[:3])) for q in u]
    fRa = tubos(G, ra, 0); fRv = tubos(G, rv, 0); fA2 = sU(fA_, fRa, 2.); fV2 = mx(sU(fV_, fRv, 3.), .3 - fA2); ends = lambda F, L: mx(mx(F, G.Y - L[-1, 1] + 1), 980 - G.Y); fA2, fV2 = ends(fA2, ao), ends(fV2, ca)
    def parte(U, D_, t):
        for k in D_: P(k, mx(mx(U, .3 - KF), (D_[k] - np.minimum.reduce([D_[q] for q in D_ if q != k])) * .5 - .12), G, t[k])
    parte(fA2, {'s_aorta': fA, 's_iliA': fIa, 's_arenal': fRa}, {'s_aorta': 7000, 's_iliA': 4000, 's_arenal': 5000}); parte(fV2, {'s_cava': fV, 's_iliV': fIv, 's_vrenal': fRv}, {'s_cava': 7000, 's_iliV': 4000, 's_vrenal': 6000})
    G2 = rejilla([-80, 822, -50], [84, 1140, 48], h); vj = sdf(*B['n3553'], G2, 12.); KG = np.full(tuple(G2.n), 40., f32)
    for F, g in K.values(): i = np.round((g.lo - G2.lo) / h).astype(int); a = np.maximum(i, 0); b = np.minimum(i + g.n, G2.n); w = tuple(slice(a[q], b[q]) for q in range(3)); KG[w] = mn(KG[w], F[tuple(slice(a[q] - i[q], b[q] - i[q]) for q in range(3))])
    fu = tubos(G2, segs(pe[0]) + segs(pe[1]), 0); P('s_ureter', mx(mx(fu, .3 - KG), .15 - vj), G2, 12000); P('s_vejiga', vj, G2, 7000)
    for k in ('n3584', 'n3585'):
        V, T = B[k]; g = rejilla(V.min(0) - 3, V.max(0) + 3, h); F = sdf(V, T, g, 8.); kk = np.full(tuple(g.n), 40., f32)
        for Fk, gk in K.values(): i = np.round((gk.lo - g.lo) / h).astype(int); a = np.maximum(i, 0); b = np.minimum(i + gk.n, g.n)
        for Fk, gk in K.values():
            i = np.round((gk.lo - g.lo) / h).astype(int); a = np.maximum(i, 0); b = np.minimum(i + gk.n, g.n)
            if (b > a).all(): w = tuple(slice(a[q], b[q]) for q in range(3)); kk[w] = mn(kk[w], Fk[tuple(slice(a[q] - i[q], b[q] - i[q]) for q in range(3))])
        P('s_' + k, mx(F, .5 - kk), g, 5000)

def v_n():
    """la nefrona: ESQUEMA de una nefrona yuxtamedular (asa larga); grosores exagerados y longitudes acortadas. Corteza por encima de y = 15"""
    r = np.random.default_rng(11); C = np.array([-30., 62, 0]); R = 15.; pv = nrm([.8, .6, 0]); T = {}
    J = lambda L, s=.9: [(*(np.array(q[:3]) + r.normal(size=3) * s * (0 < i < len(L) - 1)), q[3]) for i, q in enumerate(L)]
    ur = C - pv * R; pct = [(*(ur + pv * 2), 3.4), (*(ur - pv * 4), 3.6)] + J([(-55, 46, 7, 3.7), (-63, 55, 11, 3.8), (-60, 72, 9, 3.8), (-62, 86, 4, 3.8), (-74, 92, -2, 3.8), (-86, 86, -4, 3.8), (-82, 77, 2, 3.8), (-68, 76, -2, 3.8), (-57, 70, -9, 3.8), (-64, 62, -11, 3.8), (-79, 66, -6, 3.8), (-88, 58, 1, 3.8), (-80, 50, 3, 3.8), (-68, 48, -5, 3.8), (-57, 40, -8, 3.8), (-63, 31, -5, 3.8), (-76, 36, 2, 3.8), (-80, 26, 3, 3.7), (-68, 19, 1, 3.7), (-58, 15, 0, 3.7)], .7) + [(-52, 5, 0, 3.7), (-50, -10, 0, 3.6), (-50, -26, 0, 3.4)]
    des = [(-50, -26, 0, 1.9), (-50, -60, 0, 1.8), (-49, -95, 0, 1.8), (-46, -114, 0, 1.8), (-36, -123, 0, 1.8)]; asc = [(-36, -123, 0, 1.8), (-26, -114, 0, 1.8), (-23, -95, 0, 1.8), (-22, -74, 0, 1.8)]
    tal = [(-22, -74, 0, 2.9), (-21, -45, 0, 2.9), (-17, -10, 0, 2.9), (-10, 25, 0, 2.9), (-7.5, 48, 0, 2.9), (-10, 62, 0, 2.9), (-11.4, 69, 0, 2.9)]; md = [(-11.4, 69, 0, 2.9), (-11.7, 73, 0, 2.9), (-10.4, 78, 0, 2.9)]
    dct = [(-10.4, 78, 0, 2.9), (-7, 85, 1, 3.)] + J([(-9, 94, 3, 3.1), (0, 101, 4, 3.1), (9, 95, 6, 3.1), (6, 86, 8, 3.1), (13, 80, 5, 3.1), (21, 87, 3, 3.1), (17, 98, 1, 3.1), (26, 104, 2, 3.1), (34, 97, 5, 3.1), (30, 86, 4, 3.1), (38, 79, 1, 3.1)], .5) + [(48, 76, 0, 3.2), (56, 68, 0, 3.4)]
    col = [(60, 104, 0, 4.2), (60, 60, 0, 4.5), (60, 0, 0, 4.8), (59, -70, 0, 5.2), (56, -135, 0, 5.8)]
    def campo(L4, n, G, cor=(1, 1)):
        c = curva(L4, n); F = tubos(G, segs(c), 0)
        for e, i, j in ((0, 0, 1), (1, -1, -2)):
            if cor[e]: t = nrm(c[i, :3] - c[j, :3]); q = [G.X - c[i, 0], G.Y - c[i, 1], G.Z - c[i, 2]]; F = mx(F, np.where(q[0] ** 2 + q[1] ** 2 + q[2] ** 2 < (c[i, 3] * 2.2) ** 2, q[0] * t[0] + q[1] * t[1] + q[2] * t[2], -9))
        return F.astype(f32), c
    def G_(L4, h, m=3): q = np.array(L4); return rejilla(q[:, :3].min(0) - q[:, 3].max() - m, q[:, :3].max(0) + q[:, 3].max() + m, h)
    CL = {}
    def tubo(k, L4, par, n, tris, h=.45, cor=(1, 1), men=None):
        G = G_(L4, h); F, c = campo(L4, n, G, cor); CL[k] = c; F = sX(F, -(F + par), .2)
        if men: F = men(F, G)
        P(k, F, G, tris, 1); T[k] = c
    sinC = lambda F, G: mx(F, R - .1 - np.sqrt((G.X - C[0]) ** 2 + (G.Y - C[1]) ** 2 + (G.Z - C[2]) ** 2))
    tubo('n_pct', pct, 1.55, 7, 30000, .45, (1, 1), sinC); lo = curva(des + asc[1:], 10); tubo('n_des', lo[:41].tolist(), .75, 1, 9000, .28); tubo('n_asc', lo[40:].tolist(), .75, 1, 7000, .28); tubo('n_tal', tal, 1.05, 10, 12000)
    dcb = [(48, 76, 0), (56, 68, 0)]; tubo('n_dct', dct, 1.1, 7, 20000, .45, (1, 1), lambda F, G: mx(F, 4.45 - np.sqrt((G.X - 60) ** 2 + G.Z ** 2))); tubo('n_col', col, 1.4, 10, 14000, .5)
    G = G_(md, .3); F, c = campo(md, 10, G); F = sX(F, -(F + 1.25), .2); s = (G.X + 11.2) * .8 + (G.Y - 73) * .1; P('n_md', mx(F, s + 1.0 + .02), G, 3000, 1); P('n_mdb', mx(F, -s - 1.0 + .02), G, 3000, 1); CL['n_md'] = c
    # corpúsculo: cápsula (hoja parietal) y ovillo de asas capilares
    PA = C + pv * (R - 1) + [0, 0, -3.3]; PE = C + pv * (R - 1) + [0, 0, 3.1]; G = rejilla(C - 21, C + 21, .4); X, Y, Z = G.X - C[0], G.Y - C[1], G.Z - C[2]; e = np.sqrt(X * X + Y * Y + Z * Z) + ru(X * .12, Y * .12, Z * .12, 21) * .35 - R
    aff = [(34, 66, -15, 3.), (20, 66, -14, 3.), (4, 72, -12, 3.), (-8, 74, -7.5, 2.9), (*PA, 2.6), (*(C + pv * 9 + [0, 0, -2.5]), 2.1)]; eff = [(*(C + pv * 9 + [0, 0, 2.5]), 1.7), (*PE, 1.9), (-9, 70, 8, 2.1), (-3, 60, 11, 2.1), (-3, 47, 10, 2.1), (-9, 36, 7, 2.0)]
    fa, ca = campo(aff, 10, G); fe, ce = campo(eff, 10, G); cu, _ = campo(pct[:3], 8, G, (0, 0)); lum = cu + 1.55; cap_ = sX(mx(e, -(e + .75)), -mn(fa, fe) + .1, .3); cap_ = mx(cap_, -mx(lum, -99)); P('n_cap', cap_, G, 14000, 1); asa = []; po = C + pv * 8.6
    for i in range(30):
        y = 1 - 2 * (i + .5) / 30; a = i * 2.39996; d = np.array([math.sqrt(1 - y * y) * math.cos(a), y, math.sqrt(1 - y * y) * math.sin(a)]);
        if d.dot(pv) > .72: continue
        t = nrm(np.cross(d, r.normal(size=3))); t2 = np.cross(d, t); s_ = 1 if i % 2 else -1; q0, q1 = po + [0, 0, -2.2], po + [0, 0, 2.2]; b = C + d * 9.6
        asa += segs(curva([(*q0, 1.3), (*(q0 * .45 + (C + d * 4) * .55 + t * 2.2), 1.1), (*(b + t * 3 - d * 1.5), 1.05), (*(b + t2 * 2.6 + d * 1.1), 1.05), (*(b - t * 3 - d * .6), 1.05), (*(C + d * 5 - t2 * 2.4), 1.05), (*(q1 * .5 + (C + d * 3) * .5 - t * 2), 1.1), (*q1, 1.3)], 7))
    gl = tubos(G, asa, .35); gl = mx(gl, e + 2.0); P('n_glo', mx(gl, .1 - mn(fa, fe)), G, 46000, 1); P('n_mes', mx(mx(elip(X - pv[0] * 5.5, Y - pv[1] * 5.5, Z, 5.2, 5.2, 4.) + ru(X * .5, Y * .5, Z * .5, 22) * .8, .15 - gl), .15 - mn(fa, fe)), G, 6000, 1)
    vis = lambda F, G: mx(F, -99)
    tubo('n_aff', aff, .8, 10, 9000, .4); tubo('n_eff', eff, .85, 10, 9000, .28)
    G = rejilla([-22, 60, -16], [2, 86, 4], .3); f0 = campo(aff, 10, G)[0]; c = CL['n_aff']; f = G.lleno(); w = [q for q in c if 1.0 < np.linalg.norm(q[:3] - PA) and q[0] < -7 and np.linalg.norm(q[:3] - C) > R + .8]
    for i, q in enumerate(w):
        for k in range(5): a = k * 1.2566 + i * .63; n1 = nrm(np.cross(pv, [0, 0, 1.])); d = n1 * math.cos(a) + np.cross(pv, n1) * math.sin(a); f = sU(f, elip(G.X - q[0] - d[0] * 2.9, G.Y - q[1] - d[1] * 2.9, G.Z - q[2] - d[2] * 2.9, 1.15, 1.15, 1.15), .5)
    fm, _ = campo(md, 10, G, (0, 0)); P('n_jg', mx(mx(mx(f, .05 - f0), .1 - fm), R + .2 - np.sqrt((G.X - C[0]) ** 2 + (G.Y - C[1]) ** 2 + (G.Z - C[2]) ** 2)), G, 5000, 1)
    # vasos vecinos: arteria y vena corticales radiadas, red peritubular y vasos rectos
    tubo('n_acr', [(36, 18, -16, 4.), (36, 60, -16, 3.8), (37, 112, -15, 3.2)], 1.3, 12, 7000, .4, (1, 1)); tubo('n_vcr', [(47, 18, -15, 4.8), (47, 60, -15, 4.6), (47, 112, -14, 3.8)], 1.1, 12, 7000, .4, (1, 1))
    obst = ['n_pct', 'n_des', 'n_asc', 'n_tal', 'n_md', 'n_dct', 'n_col', 'n_aff', 'n_eff']; G = rejilla([-98, -134, -24], [70, 114, 24], .7); OB = tubos(G, sum([segs(CL[k]) for k in obst], []) , 0); OB = mn(OB, np.sqrt((G.X - C[0]) ** 2 + (G.Y - C[1]) ** 2 + G.Z ** 2) - R).astype(f32); con = [(OB, .35)]
    def helice(c, paso, sep, rr, f0, n):
        L = []; s = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(c[:, :3], axis=0), axis=1))]); u = np.linspace(0, s[-1], n)
        for x in u: p = np.array([np.interp(x, s, c[:, q]) for q in range(4)]); q = np.array([np.interp(min(x + .5, s[-1]), s, c[:, k]) - np.interp(max(x - .5, 0), s, c[:, k]) for k in range(3)]); t = nrm(q); a = nrm(np.cross(t, [.1, .3, 1.])); b = np.cross(t, a); g = f0 + x / paso; L.append([*(p[:3] + (a * math.cos(g) + b * math.sin(g)) * (p[3] + sep)), rr])
        return np.array(L)
    fin = CL['n_eff'][-1]; pe = []
    A1 = empuja(np.vstack([curva([(*fin[:3], 1.5), (-22, 34, 8, 1.2), (-44, 34, 6, 1.1), (-56, 30, 4, 1.)], 8), helice(CL['n_pct'][12:][::-1][30:], 9., 1.6, .95, 0., 190)]), con, G, (1, 0)); A2 = empuja(np.vstack([curva([(*fin[:3], 1.4), (4, 44, 10, 1.1), (14, 62, 12, 1.), (20, 76, 11, 1.)], 8), helice(CL['n_dct'][14:], 8., 1.6, .95, 1., 110), curva([(50, 80, -6, 1.), (48, 82, -12, 1.2), (47, 83, -14, 1.4)], 5)]), con, G, (1, 1))
    A3 = empuja(np.vstack([helice(CL['n_pct'][30:], 11., 1.7, .85, 2.6, 150)[::-1], curva([(-40, 92, -14, 1.), (-10, 88, -16, 1.1), (20, 92, -20, 1.2), (36, 94, -23, 1.4), (43, 94, -21, 1.4), (46.5, 94, -15, 1.4)], 8)]), con, G, (0, 1)); fp = tubos(G, segs(A1) + segs(A2) + segs(A3), .5)
    vd, va = [], []; LV = []
    for i, (y, z, dx) in enumerate(((-62, 4.4, 5.5), (-88, -4.4, 6.5), (-112, 3.6, 8))):
        a = curva([(*fin[:3], 1.4), (-18, 24, z * 1.4, 1.2), (-38, 6, z * 1.6, 1.1), (-50 + dx, -20, z, 1.05), (-50 + dx, y + 12, z, 1.), (-45 + dx, y + 2, z * .8, 1.)], 14); b = curva([(-45 + dx, y + 2, z * .8, 1.), (-39 + dx * .4, y - 1.5, z * .6, 1.1), (-33, y + 5, z * .8, 1.25), (-31 + i, y + 24, z, 1.3), (-28 + i * 2, -10, z * 1.5, 1.35), (2 + i, 10, -9 - i * 2, 1.4), (33, 24, -24, 1.6), (43, 26 + i * 3, -23, 1.6), (46.5, 27 + i * 3, -16, 1.7)], 14); a, b = empuja(a, con, G, (1, 1)), empuja(b, con, G, (1, 1)); vd += segs(a); va += segs(b); LV.append(np.vstack([a, b[1:]]))
    fd = tubos(G, vd, .5); fv = tubos(G, va, .5); g2 = lambda F: mx(F, .2 - OB); av = tubos(G, segs(CL['n_acr']) + segs(CL['n_vcr']), 0); P('n_per', mx(g2(mx(fp, .15 - mn(fd, fv))), .2 - av), G, 26000, 1); P('n_vrd', g2(fd), G, 12000, 1); P('n_vra', mx(mx(g2(fv), .1 - fd), .2 - av), G, 14000, 1)
    o = lambda c, m=1: [[round(float(x), 2) for x in q] for q in c[::m]]; LIN['n'] = {k: o(CL[k], 2 if len(CL[k]) > 25 else 1) for k in CL}; LIN['n'].update(per=o(A1, 3), per2=o(A2, 3), vr=[o(q, 3) for q in LV], asa=[o(np.array([s[:4] for s in asa[i * 49:i * 49 + 49]]), 3) for i in range(len(asa) // 49)])

if __name__ == '__main__':
    os.makedirs(TR, exist_ok=True); F_ = {'r': v_r}
    if 'v_s' in globals(): F_['s'] = v_s
    if 'v_n' in globals(): F_['n'] = v_n
    for v in (VIS or list(F_)):
        if v == '-': continue
        t = time.time(); PZ.clear(); print('==', v, flush=True); F_[v](); np.savez(os.path.join(TR, v + '.npz'), **{k + s: a for k, (V, T) in PZ.items() for s, a in (('.V', V.astype(f32)), ('.T', T.astype(np.int32)))}); import json; LIN and json.dump(LIN, open(os.path.join(TR, v + '.json'), 'w'), default=float); LIN.clear(); print('   s', round(time.time() - t), flush=True)
    bpy.ops.wm.read_factory_settings(use_empty=True); n = 0
    for v in F_:
        f = os.path.join(TR, v + '.npz')
        if not os.path.exists(f): continue
        D = np.load(f)
        for k in sorted({q[:-2] for q in D.files}):
            V = D[k + '.V'] * .001; T = D[k + '.T']; vol = np.einsum('ij,ij->i', V[T[:, 0]], np.cross(V[T[:, 1]], V[T[:, 2]])).sum(); T = T if vol > 0 else T[:, ::-1]; n += len(T)
            me = bpy.data.meshes.new(k); me.from_pydata(np.stack([V[:, 0], -V[:, 2], V[:, 1]], 1).tolist(), [], T.tolist()); me.polygons.foreach_set('use_smooth', [True] * len(T)); me.validate(); me.update(); bpy.context.scene.collection.objects.link(bpy.data.objects.new(k, me))
    SAL = os.path.join(RAIZ, 'disecar', 'modelos', 'rinon.glb'); bpy.ops.export_scene.gltf(filepath=SAL, export_format='GLB', export_yup=True, export_apply=False, export_materials='NONE', export_draco_mesh_compression_enable=True, export_draco_mesh_compression_level=6, export_draco_position_quantization=15, export_draco_normal_quantization=9)
    # recorridos para «Funciona» (modelos/rinon_lin.json, en mm): los leen las bolitas de disecar/rinon.js
    lee_ = lambda v: json.load(open(os.path.join(TR, v + '.json'))); LR, LS, LN = lee_('r'), lee_('s'), lee_('n')['n']; red2 = lambda L, m=1: [[round(x, 1) for x in q[:3]] for q in [*L[:-1:m], L[-1]]]
    vi = LR['via']; ori = [[vi[0][i], vi[1][i], *vi[2]] for i in range(len(vi[0]))]
    cadenas = lambda X: [[red2(q, m) for q, m in zip(c, (4, 3, 2, 3))] for c in X]
    json.dump({'f': [round(q, 4) for q in LR['f']], 'orina': [red2(q) for q in ori], 'art': cadenas(LR['art']), 'ven': cadenas(LR['ven']), 'ure': {k: red2(v, 3) for k, v in LS['s'].items()}, 'n': {k: ([red2(q) for q in v] if k in ('vr', 'asa') else red2(v)) for k, v in LN.items()}}, open(SAL[:-4] + '_lin.json', 'w', newline=''), separators=(',', ':'))
    print('TOTAL', n, os.path.getsize(SAL))
