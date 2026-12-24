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
def empuja(L, C, G, fijo=(0, 0)):
    """aparta los puntos (x, y, z, r) de los campos C = [(F, holgura)] sin mover los extremos, y suaviza"""
    L = L.copy(); n = len(L); w = np.ones(n)
    if fijo[0]: w[0] = 0
    if fijo[1]: w[-1] = 0
    for _ in range(90):
        for F, h in C:
            d = muestra(F, G, L[:, :3]) - L[:, 3] - h; k = d < 0
            if k.any(): L[k, :3] -= (grad(F, G, L[k, :3]) * d[k, None] * .7) * w[k, None]
        L[1:-1, :3] = L[1:-1, :3] * .6 + (L[:-2, :3] + L[2:, :3]) * .2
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
def P(n, F, G, tris, suave=2): PZ[n] = sinmigas(*malla(lisa(F, G.h), G, tris, suave)); print('   ', n, len(PZ[n][1]), flush=True)
def rejilla(lo, hi, h): return Rejilla(np.floor(np.array(lo) / h) * h, np.array(hi), h)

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
        otro = np.delete(LL, i, 0).min(0); xx = np.clip(x + 4.2, 0, 30); F = sX(r - (2.3 + .5 * xx + .03 * xx * xx), (r - otro) * .5 + 1.55, 2.); F = sX(F, cort, 1.2); F = sX(F, -(x + 4.2), 2.4); F = mx(F, 1.6 - D); PYI.append(F.astype(f32)); PY = mn(PY, F)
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
    frac = frac.astype(f32); CAL = VU.astype(f32); PAR = []
    for i in range(9):
        for j in range(i):
            di, dj = AX[i], AX[j]; co = float(np.dot(di[1], dj[1]))
            if co > .28: PAR.append((i, j))
    r = np.random.default_rng(7); SEGA = [(l0 - 1, 19, f0 + 4.5), (l0 + 1, 8, f0 + 7.2), (l0 + 1, -8, f0 + 7.2), (l0 - 1, -20, f0 + 4.5), (l0 + 0, 0, f0 - 8.3)]; HA = np.array([l0 - 11, 3, f0 + 4.]); HB = np.array([l0 - 31, 7, f0 + 4.]); HV = np.array([l0 - 12, 0, f0 + 10.]); SEGV = [(l0 - 2, 16, f0 + 6.8), (l0 - 1, 0, f0 + 8.6), (l0 - 2, -16, f0 + 6.8)]
    TA = {'aren': [], 'aseg': [], 'aint': [], 'aarq': [], 'arad': []}; TV = {'vren': [], 'vint': [], 'varq': [], 'vrad': []}; q4 = lambda q, rr: (*W(q), rr)
    con = [(CAL, .35), (PY, .1)]; TA['aren'] += segs(curva([q4(HB, 2.9), q4((HA + HB) / 2 + [0, .6, .4], 2.8), q4(HA, 2.6)], 8))
    for k, s in enumerate(SEGA): md = (HA + np.array(s)) / 2 + ([-2, 5.5, -6] if k == 4 else [0, s[1] * .14, 1.2]); TA['aseg'] += segs(empuja(curva([q4(HA, 2.2), q4(md, 1.8), q4(s, 1.45)], 14), con, G, (1, 0)))
    fa = tubos(G, TA['aren'] + TA['aseg'], .8); conV = con + [(fa, .3)]; TV['vren'] += segs(curva([q4(HV + [-19, 5, -3], 4.2), q4(HV + [-9, 2, -.5], 4.), q4(HV, 3.6)], 8))
    for s in SEGV: TV['vren'] += segs(empuja(curva([q4(HV, 3.0), q4((HV + np.array(s)) / 2 + [0, s[1] * .1, .6], 2.6), q4(s, 2.)], 14), conV, G, (1, 0)))
    finA = [np.array(s[4:7]) for s in TA['aseg'] if s[7] < 1.46]; finV = [np.array(s[4:7]) for s in TV['vren'] if s[7] < 2.01]
    for i, j in PAR:
        oi, di = AX[i][:2]; oj, dj = AX[j][:2]; o = (oi + oj) / 2; d = nrm(di + dj); tg = nrm(np.cross(d, dj - di)); arr = {}
        for v, (seg_, FI, r0, des, TT) in enumerate(((None, finA, .85, 1.05, TA), (None, finV, 1.15, -1.15, TV))):
            p0, p1 = adentro(o, d, .06), adentro(o, d, FC - .03); ini = W(p0 + tg * des); e = FI[int(np.argmin([np.linalg.norm(ini - q) for q in FI]))]; a0 = nrm(ini - e); C_ = con if v == 0 else conV
            P0 = np.array([(*e, r0 * 1.15), (*(e * .55 + ini * .45 + nrm(W(p0) - W(o)) * -1.), r0 * 1.1), (*ini, r0), (*W((p0 + p1) / 2 + tg * des), r0 * .92), (*W(p1 + tg * des), r0 * .85)]); c1 = empuja(curva(P0, 12), C_, G, (1, 0)); TT['aint' if v == 0 else 'vint'] += segs(c1); fin = c1[-1]
            for (oo, dd) in ((oi, di), (oj, dj)):
                ps = [tuple(fin)]
                for u in np.linspace(.2, .82 if v == 0 else 1., 6): dq = nrm(d * (1 - u) + dd * u); oq = o * (1 - u) + oo * u; q = adentro(oq, dq, FC + (.035 if v == 0 else .055)) + tg * des * (1 - u * .8); ps.append((*W(q), r0 * (.78 - .3 * u)))
                cu = curva(ps, 5); TT['aarq' if v == 0 else 'varq'] += segs(cu)
                for k in ((7, 14, 21, 28) if v == 0 else (11, 19, 26)):
                    q = cu[min(k, len(cu) - 1), :3]; g = -grad(-SK, G, q[None])[0]; g = nrm(g + r.normal(size=3) * .16); dep = float(muestra(D, G, q)[0]); L_ = max(dep - r.uniform(1.8, 3.2), 0)
                    if L_ < 2: continue
                    b = nrm(r.normal(size=3)) * .5; TT['arad' if v == 0 else 'vrad'] += segs(curva([(*q, .46), (*(q + g * L_ * .5 + b), .42), (*(q + g * L_), .32)], 4))
    CA = {k: tubos(G, s, 0).astype(f32) for k, s in TA.items()}; CV = {k: tubos(G, s, 0).astype(f32) for k, s in TV.items()}; lib = lambda F: mx(F, .08 - CAL)
    ta = CA['aren'];
    for k in list(CA)[1:]: ta = sU(ta, CA[k], .5)
    tv = CV['vren']
    for k in list(CV)[1:]: tv = sU(tv, CV[k], .5)
    borde = np.where((SS > 0) & (l_ > l0 + 5), SK + 1.4, l0 - 29 - l_); ta = lib(mx(ta, borde)); ta = unida(ta, G, TA['aren'][10][:3]); tv = unida(lib(mx(mx(tv, borde), .1 - ta)), G, TV['vren'][10][:3])
    def reparte(U, C_, tris):
        for k in C_: o = np.minimum.reduce([C_[q] for q in C_ if q != k]); P(k, mx(U, (C_[k] - o) * .5 - .12), G, tris[k], 1)
    print('campos', SK.min(), SK.max(), SS.min(), SS.max(), frac.min(), frac.max(), cort.min(), cort.max(), G.n);
    caps = mx(mx(SK, -(SK + .85)), .1 - SS); par = mx(mx(SK + .9, .1 - SS), -99); fm = f_ - f0
    P('capA', mx(caps, -fm + .02), G, 12000); P('capP', mx(caps, fm + .02), G, 12000); cx = mx(par, -cort + .03); P('corA', mx(cx, -fm + .02), G, 16000); P('corP', mx(cx, fm + .02), G, 16000)
    P('colum', mx(mx(par, cort + .03), .05 - PY), G, 26000); ap = np.minimum.reduce([np.where(PYI[i] < 1.5, L[i][1], 99) for i in range(9)]); P('piram', mx(PY, 1.2 - ap), G, 26000); P('papil', mx(PY, ap - 1.15), G, 9000)
    LIN['f'] = [*map(float, f), float(W([0, 0, f0]) @ f)]; LIN['via'] = [[*W(o + d * (t0 - 5))] for o, d, t0, t1 in AX], [[*W(NM[k])] for k in HM], [[*W(q[:3])] for q in PEL] + [list(map(float, q[:3])) for q in ur[1:]]
    LIN['art'] = [TA['aren'], TA['aseg'], TA['aint'], TA['aarq'], TA['arad']]; LIN['ven'] = [TV['vren'], TV['vint'], TV['varq'], TV['vrad']]
    reparte(VUs, CO, {'calmen': 20000, 'calmay': 7000, 'pelvis': 5000, 'ureter': 4000}); reparte(ta, CA, {'aren': 1800, 'aseg': 6000, 'aint': 9000, 'aarq': 12000, 'arad': 22000}); reparte(tv, CV, {'vren': 6000, 'vint': 9000, 'varq': 13000, 'vrad': 17000})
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
    lee_ = lambda v: json.load(open(os.path.join(TR, v + '.json'))); LR, LS, LN = lee_('r'), lee_('s'), lee_('n')['n']; red2 = lambda L, m=1: [[round(x, 1) for x in q[:3]] for q in L[::m]]; pts = lambda S: [q[:3] for q in S] + [S[-1][4:7]]; dist = lambda a, b: math.dist(a[:3], b[:3])
    vi = LR['via']; ori = [[vi[0][i], vi[1][i], *vi[2]] for i in range(len(vi[0]))]
    def cadenas(X, ns, tr):
        tr_ = pts(X[0]); sg = X[1] if ns else X[0][16:]; tr_ = tr_ if ns else pts(X[0][:16]); SG = [pts(sg[i:i + 28]) for i in range(0, len(sg), 28)]; it = X[2 if ns else 1]; ar = X[3 if ns else 2]; o = []
        for i in range(len(it) // 48): a = pts(it[i * 48:i * 48 + 48]); g = min(SG, key=lambda q: dist(q[-1], a[0])); o += [[red2(tr_, 4), red2(g, 3), red2(a, 4), red2(pts(ar[(2 * i + j) * 30:(2 * i + j) * 30 + 30]), 3)] for j in (0, 1)]
        return o
    json.dump({'f': [round(q, 4) for q in LR['f']], 'orina': [red2(q) for q in ori], 'art': cadenas(LR['art'], 1, 0), 'ven': cadenas(LR['ven'], 0, 0), 'ure': {k: red2(v, 3) for k, v in LS['s'].items()}, 'n': {k: ([red2(q) for q in v] if k in ('vr', 'asa') else red2(v)) for k, v in LN.items()}}, open(SAL[:-4] + '_lin.json', 'w', newline=''), separators=(',', ':'))
    print('TOTAL', n, os.path.getsize(SAL))
