# Ayudas de tools/disecar/pulmones.py: las mismas funciones de malla que rinon.py (campos de distancia, corte de tubos con tapas que casan), en un módulo que se puede importar.
import os, math, numpy as np, bpy
from sinapsis_util import *
RAIZ = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')); mx, mn = np.maximum, np.minimum; PZ = {}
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
def trozo_mayor(V, T):
    """número de triángulos del trozo más grande"""
    p = np.arange(len(V))
    while True:
        q = p.copy(); np.minimum.at(q, T.ravel(), np.repeat(p[T].min(1), 3)); q = q[q]
        if (q == p).all(): break
        p = q
    return int(np.bincount(p[T[:, 0]]).max())
def rejilla(lo, hi, h): return Rejilla(np.floor(np.array(lo) / h) * h, np.array(hi), h)
def asienta(V, T, F, G, it=14):
    """tras reducir la malla: reparte los vértices por la superficie y los devuelve a F = 0, para que no queden triángulos doblados (picaduras); las aristas vivas no se mueven"""
    if not len(T): return V, T
    E_ = np.unique(np.sort(np.concatenate([T[:, [0, 1]], T[:, [1, 2]], T[:, [2, 0]]]), 1), axis=0); a, b = E_.T; n = np.bincount(E_.ravel(), minlength=len(V))[:, None] + 1e-9; V = V.copy(); viva = np.zeros(len(V), bool); g = grad(F, G, V, G.h); k = (g[a] * g[b]).sum(1) < .75; viva[a[k]] = viva[b[k]] = True
    for i in range(it):
        m = np.zeros_like(V); np.add.at(m, a, V[b]); np.add.at(m, b, V[a]); d = m / n - V; d -= g * (d * g).sum(1, keepdims=True); L = np.linalg.norm(d, axis=1, keepdims=True); d *= np.minimum(1, G.h * .5 / (L + 1e-9)) * .5; d[viva] = 0; V += d
        g = grad(F, G, V, G.h * .8); f = muestra(F, G, V); e = G.h * .8; h1, h0 = muestra(F, G, V + g * e), muestra(F, G, V - g * e); s_ = np.maximum((h1 - h0) / (2 * e), .35); q = np.clip(f / s_, -.3 * G.h, .3 * G.h)[:, None]; q[viva] = 0; V -= q * g
    return V, T
def reduce_(V, T, t):
    """reduce una malla abierta a unos t triángulos"""
    i, q = np.unique(T, return_inverse=True); me = bpy.data.meshes.new('t'); me.from_pydata(V[i].tolist(), [], q.reshape(-1, 3).tolist()); me.update(); ob = bpy.data.objects.new('t', me); bpy.context.scene.collection.objects.link(ob); m = ob.modifiers.new('d', 'DECIMATE'); m.ratio = min(1., t / len(T))
    ev = ob.evaluated_get(bpy.context.evaluated_depsgraph_get()); mm = ev.to_mesh(); mm.calc_loop_triangles(); P = np.zeros(len(mm.vertices) * 3); mm.vertices.foreach_get('co', P); q = np.zeros(len(mm.loop_triangles) * 3, np.int32); mm.loop_triangles.foreach_get('vertices', q); ev.to_mesh_clear()
    bpy.data.objects.remove(ob); bpy.data.meshes.remove(me); return P.reshape(-1, 3), q.reshape(-1, 3)
def parte(V, T, L):
    """parte en dos las aristas de más de L mm, sin abrir grietas: los triángulos largos cortan la curva y se meten en la hoja de al lado"""
    for _ in range(6):
        E = np.sort(np.concatenate([T[:, [0, 1]], T[:, [1, 2]], T[:, [2, 0]]]), 1); u, k = np.unique(E, axis=0, return_inverse=True); k = k.reshape(3, -1).T; g = np.linalg.norm(V[u[:, 0]] - V[u[:, 1]], axis=1) > L
        if not g.any(): break
        m = np.where(g, len(V) + np.cumsum(g) - 1, -1); V = np.concatenate([V, (V[u[g, 0]] + V[u[g, 1]]) / 2]); M = m[k]; n = (M >= 0).sum(1); o = [T[n == 0]]
        t, q = T[n == 3], M[n == 3]; o += [np.stack([t[:, 0], q[:, 0], q[:, 2]], 1), np.stack([t[:, 1], q[:, 1], q[:, 0]], 1), np.stack([t[:, 2], q[:, 2], q[:, 1]], 1), q]
        for c, a in ((1, 0), (2, 1)):   # se gira el triángulo para que la arista partida (o la entera) sea la primera
            t, q = T[n == c], M[n == c]; j = np.argmax((q >= 0) if c == 1 else (q < 0), 1); f = np.arange(len(t)); A, B_, C = t[f, j], t[f, (j + 1) % 3], t[f, (j + 2) % 3]; x, y, z = q[f, j], q[f, (j + 1) % 3], q[f, (j + 2) % 3]
            o += [np.stack([A, x, C], 1), np.stack([x, B_, C], 1)] if c == 1 else [np.stack([C, z, y], 1), np.stack([A, B_, y], 1), np.stack([A, y, z], 1)]
        T = np.concatenate(o)
    return V, T
def lamina(F, G, t, esp, hoyo=None, suave=2, trozo=False, base=None):
    """hoja de grosor constante sobre F = 0: se malla solo la cara de fuera, se le abren los agujeros (hoyo > 0) y la de dentro es la misma a «esp» mm (número o función de los puntos), cosidas por el borde"""
    if base is not None:   # la misma malla de otra hoja, corrida hacia fuera: triángulo a triángulo, así no pueden cruzarse
        V, T = base; n = np.zeros_like(V); q = np.cross(V[T[:, 1]] - V[T[:, 0]], V[T[:, 2]] - V[T[:, 0]])
        for a in range(3): np.add.at(n, T[:, a], q)
        n /= np.linalg.norm(n, axis=1, keepdims=True) + 1e-9; n = n if (n * grad(F, G, V, G.h)).sum() > 0 else -n
        return grosor(V + n * esp[1](V)[:, None], T, F, G, 0, V + n * esp[0](V)[:, None])   # «esp»: a cuántos mm de la otra hoja empieza y acaba
    F = F.astype(f32); V, T = malla(F, G, 0 if trozo else t, suave)
    if trozo: T = T[(muestra(hoyo, G, V)[T] <= 0).all(1)]; V, T = sinmigas(V, T, max(60, trozo_mayor(V, T))); V, T = reduce_(V, T, t)   # la hoja ocupa una parte pequeña del campo: primero se recorta y luego se reduce
    if not trozo: V, T = parte(V, T, 5.)
    V, T = asienta(V, T, F, G, 8)
    if hoyo is not None: T = T[(muestra(hoyo, G, V)[T] <= 0).all(1)]
    V, T = sinmigas(V, T, max(60, trozo_mayor(V, T)))
    def borde(T): E = np.concatenate([T[:, [0, 1]], T[:, [1, 2]], T[:, [2, 0]]]); _, i, n = np.unique(np.sort(E, 1), axis=0, return_index=True, return_counts=True); return E[i[n == 1]]
    for _ in range(6):   # sin puntas: fuera los triángulos con dos lados en el borde y los vértices por donde el borde pasa dos veces
        b = borde(T); n = np.bincount(b.ravel(), minlength=len(V)); c = {tuple(sorted(e)) for e in b.tolist()}
        k = np.array([sum(tuple(sorted((q[a], q[(a + 1) % 3]))) in c for a in range(3)) for q in T.tolist()]) < 2 if len(c) else np.ones(len(T), bool); k &= ~(n > 2)[T].any(1)
        if k.all(): break
        T = T[k]
    V, T = sinmigas(V, T, max(60, trozo_mayor(V, T))); b = borde(T); i = np.unique(b)
    if len(i) and hoyo is not None:   # el borde, liso
        for _ in range(12):
            m = np.zeros_like(V); np.add.at(m, b[:, 0], V[b[:, 1]]); np.add.at(m, b[:, 1], V[b[:, 0]]); V[i] = V[i] * .5 + m[i] / np.bincount(b.ravel(), minlength=len(V))[i][:, None] * .5; g = grad(F, G, V[i]); V[i] -= g * np.clip(muestra(F, G, V[i]), -.5, .5)[:, None]; V[i] -= grad(hoyo, G, V[i]) * np.clip(muestra(hoyo, G, V[i]) + .1, 0, .6)[:, None]
    return grosor(V, T, F, G, esp)
def grosor(V, T, F, G, esp, V2=None):
    """cose a una cara suelta otra igual a «esp» mm hacia dentro"""
    E = np.concatenate([T[:, [0, 1]], T[:, [1, 2]], T[:, [2, 0]]]); _, i, n = np.unique(np.sort(E, 1), axis=0, return_index=True, return_counts=True); b = E[i[n == 1]]; i = np.unique(T); q = np.zeros(len(V), int); q[i] = np.arange(len(i)); V2 = None if V2 is None else V2[i]; V, T, b = V[i], q[T], q[b]; grosor.cara = V, T
    n = grad(F, G, V, G.h * 1.2); fn = np.zeros_like(V); q = np.cross(V[T[:, 1]] - V[T[:, 0]], V[T[:, 2]] - V[T[:, 0]])
    for a in range(3): np.add.at(fn, T[:, a], q)
    if (fn * n).sum() < 0: T = T[:, ::-1]; b = b[:, ::-1]; fn = -fn
    V2, esp = (V, esp) if V2 is None else (V2, 0.)
    n = fn / (np.linalg.norm(fn, axis=1, keepdims=True) + 1e-9); e = esp(V) if callable(esp) else np.full(len(V), float(esp)); N = len(V)
    return np.concatenate([V, V2 - n * e[:, None]]), np.concatenate([T, T[:, ::-1] + N, np.stack([b[:, 1], b[:, 0], b[:, 0] + N], 1), np.stack([b[:, 1], b[:, 0] + N, b[:, 1] + N], 1)])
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
    bm.verts.index_update(); V = np.array([v.co[:] for v in bm.verts]).round(5); bmesh.ops.triangulate(bm, faces=bm.faces[:]); T = np.array([[v.index for v in f.verts] for f in bm.faces]); bm.free(); k = np.unique(T); r_ = np.zeros(len(V), int); r_[k] = np.arange(len(k)); V, T = V[k], r_[T]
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
        lados = {1: [], -1: []}
        for q, s_ in enumerate(S):
            t = np.array([tuple(q) in cl_ for q in s_[0].round(4).tolist()]) if len(s_[0]) else np.zeros(0, bool)
            if t.sum() < 5: continue
            f = t[s_[1]].any(1); la = np.einsum('ij,j->i', s_[0][s_[1][f]].mean(1) - p, n)
            for sg in (1, -1):
                if (la * sg > 1e-5).sum() > 4: lados[sg].append(q)
        dos = set(lados[1]) & set(lados[-1]); fuera_ = set()
        for sg in (1, -1):   # una tapa por lado; las paredes de fuera y de dentro de un tubo quedan en la misma pieza
            if not lados[sg]: continue
            g = lados[sg][:1] + [q for q in lados[sg][1:] if q not in dos]; b = S[g[0]]
            for q in g[1:]: b[1] = np.concatenate([b[1], S[q][1] + len(b[0])]); b[0] = np.concatenate([b[0], S[q][0]]); fuera_.add(q)
            b[1] = np.concatenate([b[1], (ct[:, ::-1] if sg > 0 else ct) + len(b[0])]); b[0] = np.concatenate([b[0], cv])
        S = [s_ for q, s_ in enumerate(S) if q not in fuera_]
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
