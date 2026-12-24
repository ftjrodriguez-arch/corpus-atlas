# Pulmones de «Disecar»: escenas «Los pulmones», «El acino» y «La membrana respiratoria» (disecar/modelos/pulmones.glb y pulmones_lin.json).
#   "X:/software/Blender 5.2/blender.exe" -b --factory-startup -P tools/disecar/pulmones.py -- <carpeta de trabajo> [ejes] [mete] [aire] [vasos] [lobulos] [pleura] [acino] [membrana] [glb]
# Cada etapa guarda <carpeta>/<etapa>.npz; «glb» junta lo que haya. Orden: ejes → mete → aire, vasos, lobulos; pleura no depende de ellas.
# Lóbulos, bronquios y vasos hasta la rama subsegmentaria: Z-Anatomy (trailers/modelos/torax.glb, CC BY-SA 4.0). De cada tubo del atlas se saca su eje con su radio; con los ejes se
# rehace un árbol continuo (bronquios huecos), se apartan los vasos que se cruzaban y se añaden ramas finas propias que llenan cada lóbulo (las arterias, junto a su bronquio; las venas, entre medias).
# Los segmentos son el reparto de cada lóbulo por el árbol bronquial más próximo: sus límites son aproximados. Pleura, acino y membrana: modelado propio.
import sys, os, json, math, time, numpy as np, bpy
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from pulmones_util import *
A = sys.argv[sys.argv.index('--') + 1:]; TR = A[0]; ET = A[1:]
LOB = dict(n3546='R1', n3547='R2', n3548='R3', n3549='L1', n3550='L3')
# segmento → (lóbulo, mallas del atlas de su bronquio); los códigos son los de VQSEG en la app
SEG = dict(R_S1=('R1', 'n3542'), R_S2=('R1', 'n3543'), R_S3=('R1', 'n3541'), R_S4=('R2', 'n3524'), R_S5=('R2', 'n3589'), R_S6=('R3', 'n3523'), R_S7=('R3', 'n3527'), R_S8=('R3', 'n3529'), R_S9=('R3', 'n3528'), R_S10=('R3', 'n3526'),
           L_S12=('L1', 'n3531'), L_S3=('L1', 'n3532'), L_S4=('L1', 'n3533'), L_S5=('L1', 'n3534'), L_S6=('L3', 'n3535'), L_S78=('L3', 'n3591 n3536 n3537'), L_S9=('L3', 'n3539'), L_S10=('L3', 'n3590'))
BRO = dict(b_priD='n3545', b_priI='n3540', b_supD='n3544', b_int='n3588', b_med='n3587', b_infD='n3525', b_supI='n3530', b_infI='n3538', **{'b_' + k: v[1] for k, v in SEG.items()})
ART = dict(a_pulD='n2716 n2082 n2086 n2088', a_pulI='n2105', a_R1='n2083 n2085 n2084', a_R2='n2092 n2093', a_R3='n2094 n2087 n2089 n2090 n2091', a_L1='n2095 n2096 n2097 n2098 n2099', a_L3='n2100 n2101 n2102 n2103 n2104')
VEN = dict(v_supD='n2106 n2107 n2108 n2109 n2110 n2111', v_infD='n2718 n2112 n2113 n2114', v_supI='n2720 n2115 n2116 n2117 n2118 n2721', v_infI='n2719 n2119 n2120 n2121')

# ───────────────────────── ejes ─────────────────────────
def anillos(V, T):
    """los bronquios y vasos del atlas son tubos: cada trozo es una fila de anillos. Devuelve [(x, y, z, r)] por trozo, desde el extremo grueso"""
    _, i, q = np.unique(V.round(4), axis=0, return_index=True, return_inverse=True); V = V[i]; T = q.ravel()[T]; T = T[(T[:, 0] != T[:, 1]) & (T[:, 1] != T[:, 2]) & (T[:, 0] != T[:, 2])]; p = np.arange(len(V)); C = []
    while True:
        r = p.copy(); np.minimum.at(r, T.ravel(), np.repeat(p[T].min(1), 3)); r = r[r]
        if (r == p).all(): break
        p = r
    for u in np.unique(p[T[:, 0]]):
        t = T[p[T[:, 0]] == u]; e, c = np.unique(np.sort(np.concatenate([t[:, [0, 1]], t[:, [1, 2]], t[:, [2, 0]]]), 1), axis=0, return_counts=True); b = e[c == 1]
        if not len(b): continue
        ad, bd = {}, {}
        for x, y in e: ad.setdefault(x, []).append(y); ad.setdefault(y, []).append(x)
        for x, y in b: bd.setdefault(x, []).append(y); bd.setdefault(y, []).append(x)
        g = {b[0][0]}; pil = [b[0][0]]
        while pil:
            for y in bd[pil.pop()]:
                if y not in g: g.add(y); pil.append(y)
        vis = set(g); L = [g]
        while True:
            n = {y for x in L[-1] for y in ad[x]} - vis
            if not n: break
            vis |= n; L.append(n)
        P = np.array([[*V[list(a)].mean(0), np.linalg.norm(V[list(a)] - V[list(a)].mean(0), axis=1).mean()] for a in L]); C.append(P if P[0, 3] >= P[-1, 3] else P[::-1])
    return C
def dis(X, Y):
    """distancia entre puntos, en bloques"""
    return np.concatenate([np.linalg.norm(x[:, None, :3] - Y[None, :, :3], axis=2) for x in np.array_split(X, max(1, len(X) // 400))])
class Arbol:
    """ramas [nombre, puntos (x, y, z, r), rama madre, punto de la madre]"""
    def __init__(s): s.R = []
    def todo(s): return np.concatenate([r[1] for r in s.R])
    def dueno(s): return np.concatenate([[(i, k) for k in range(len(r[1]))] for i, r in enumerate(s.R)])
    def casa(s):
        for r in s.R:
            if r[2] is not None: r[1][0, :3] = s.R[r[2]][1][r[3], :3]
def monta(D, MAPA, raices):
    """une los trozos del atlas en un árbol; raices = [(nombre, puntos)] ya colocadas"""
    T = Arbol()
    for n, P in raices: T.R.append([n, np.array(P, float), None, 0])
    libres = [(k, P) for k, ms in MAPA.items() for m in ms.split() if m + '_V' in D for P in anillos(D[m + '_V'], D[m + '_T'])]; tol = .6
    while libres:
        Y, W = T.todo(), T.dueno(); q = []
        for k, P in libres:
            for r in (0, 1):
                Q = P[::-1] if r else P; d = np.linalg.norm(Y[:, :3] - Q[0, :3], axis=1); j = int(d.argmin()); q.append((d[j] + (6 if r else 0), k, P, Q, j, d[j]))
        d, k, P, Q, j, d0 = min(q, key=lambda x: x[0])
        if d0 > 15: print('   sin unir', [(a, len(b), b[0].round()) for a, b in libres]); break
        Q = Q.copy(); i, m = W[j]; paso = remuestra(np.stack([np.r_[Y[j, :3], Q[0, 3]], Q[0]]), 1.2)[:-1] if d0 > .6 else Y[j:j + 1, :].copy(); paso[:, 3] = min(Q[0, 3], Y[j, 3])
        if len(P) * .5 < 6 and d0 > 6: print('   suelto y corto', k)
        T.R.append([k, np.concatenate([paso, Q[1 if d0 <= .6 else 0:]]), int(i), int(m)]); libres = [x for x in libres if x[1] is not P]
    return T
def aparta(T, otros, hol, it=260):
    """separa las ramas de T de los puntos de los otros árboles, sin soltarlas de su madre"""
    Y = np.concatenate(otros)
    for v in range(it):
        n = 0
        for r in T.R:
            P = r[1]; d = dis(P, Y); j = d.argmin(1); d0 = d[np.arange(len(P)), j]
            # la pared más próxima no siempre es la del eje más próximo
            e = d - Y[None, :, 3]; j = e.argmin(1); f = e[np.arange(len(P)), j] - P[:, 3] - hol; k = f < 0; n += k.sum()
            if k.any(): u = P[k, :3] - Y[j[k], :3]; P[k, :3] += u / (np.linalg.norm(u, axis=1, keepdims=True) + 1e-6) * np.minimum(-f[k], 1.)[:, None] * .7
            if len(P) > 4: P[1:-1, :3] = P[1:-1, :3] * .7 + (P[:-2, :3] + P[2:, :3]) * .15
        T.casa()
        if not n: break
    print('   apartadas en', v + 1, 'pasadas; quedan', int(n))
def poda(T, S, G, lob, m=2.6):
    """acorta las puntas que se salían de su lóbulo"""
    for r in T.R:
        l = lob(r[0]);
        if l is None: continue
        P = r[1]; f = muestra(S[l], G, P[:, :3]) + P[:, 3]; k = len(P)
        while k > 5 and f[k - 1] > -m: k -= 1
        if k > 5: r[1] = P[:k]
        hij = [h for h in T.R if h[2] is not None and T.R[h[2]] is r and h[3] >= len(r[1])]
        for h in hij: h[3] = len(r[1]) - 1
    T.casa()
def rama(a, t, b, n):
    L = np.linalg.norm(b - a); c = a + t * L * .36; u = np.linspace(0, 1, n)[:, None]; return (1 - u) ** 2 * a + 2 * u * (1 - u) * c + u * u * b
def puebla(T, S, G, l, nombres, ajenos, hueco, maxn, rng, r0, lejos=None):
    """ramas finas nuevas en el lóbulo l: siempre hacia la zona más vacía, sin tocar los otros árboles ni salir del lóbulo"""
    F = S[l]; q = np.argwhere(F[::4, ::4, ::4] < -5.5) * 4 * G.h + G.lo; q = q + rng.uniform(-1.5, 1.5, q.shape); nue = 0; idx = [i for i, r in enumerate(T.R) if r[0] in nombres]
    X = np.concatenate([T.R[i][1] for i in idx]); W = np.concatenate([[(i, k) for k in range(len(T.R[i][1]))] for i in idx]); d = dis(q, X).min(1); vivo = np.ones(len(q), bool); Y = np.concatenate(ajenos)
    if lejos is not None: d = np.minimum(d, 60) ; vivo &= dis(q, lejos).min(1) > 3.5
    while nue < maxn and vivo.any():
        j = int(np.where(vivo, d, -1).argmax())
        if d[j] < hueco: break
        b = q[j]; D_ = np.linalg.norm(X[:, :3] - b, axis=1); ok = False
        for c in np.argsort(D_)[::3][:26]:
            i, k = W[c]; P = T.R[i][1]
            if k < 2 or (P[k, 3] > 4.2): continue
            t = nrm(P[min(k + 1, len(P) - 1), :3] - P[max(k - 1, 0), :3]); v = b - P[k, :3]; L = np.linalg.norm(v)
            if v.dot(t) / L < .3: continue
            fin = P[k, :3] + v / L * min(L, 24.); cr = rama(P[k, :3], nrm(t * .45 + v / L * .8 + rng.normal(size=3) * .15), fin, max(6, int(min(L, 24) / 1.3))); ra = np.linspace(min(P[k, 3] * .78, r0), .72, len(cr)); cr = np.column_stack([cr, ra])
            if (muestra(F, G, cr[:, :3])[2:] > -3.2).any() or (dis(cr, Y) - Y[None, :, 3]).min(1).__sub__(ra).min() < .55: continue
            e = dis(cr[5:], X); otra = (e - X[None, :, 3]).min(1) - ra[5:]
            if len(otra) and otra.min() < .8: continue
            T.R.append([T.R[i][0], cr, int(i), int(k)]); n0 = len(T.R) - 1; X = np.concatenate([X, cr]); W = np.concatenate([W, [(n0, a) for a in range(len(cr))]]); d = np.minimum(d, dis(q, cr).min(1)); nue += 1; ok = True; break
        if not ok: vivo[j] = False
    print('   ', l, 'ramas nuevas', nue, 'hueco mayor', round(float(np.where(vivo, d, 0).max()), 1)); return nue
def acompana(T, B, n0, S, G, lobB, mapa, ajenos, rng):
    """una arteria al lado de cada rama fina de bronquio (n0 = primera rama nueva de B)"""
    hechas = 0
    for r in B.R[n0:]:
        l = lobB(r[0]); nom = mapa[l]; idx = [i for i, q in enumerate(T.R) if q[0] == nom]; X = np.concatenate([T.R[i][1] for i in idx]); W = np.concatenate([[(i, k) for k in range(len(T.R[i][1]))] for i in idx]); P = r[1]; t = nrm(P[-1, :3] - P[0, :3]); ok = False; Y = np.concatenate([B.todo(), *ajenos])
        for a in rng.permutation(8):
            o = base(t, a * math.pi / 4)[:, 0]; Q = P[2:, :3] + o * 2.9; D_ = np.linalg.norm(X[:, :3] - Q[0], axis=1)
            for c in np.argsort(D_)[::2][:6]:
                i, k = W[c]
                if D_[c] > 15 or k < 2: continue
                p0 = X[c, :3]; un = rama(p0, nrm(Q[0] - p0 + t * 2), Q[0], max(4, int(D_[c] / 1.3)))[:-1]; cr = np.concatenate([un, Q]); cr[1:-1] = cr[1:-1] * .5 + (cr[:-2] + cr[2:]) * .25; ra = np.linspace(min(X[c, 3] * .8, 1.25), .72, len(cr)); cr = np.column_stack([cr, ra])
                if (muestra(S[l], G, cr[:, :3])[2:] > -2.6).any() or ((dis(cr, Y) - Y[None, :, 3]).min(1) - ra).min() < .45 or ((dis(cr[5:], X) - X[None, :, 3]).min(1) - ra[5:]).min() < .6: continue
                T.R.append([nom, cr, int(i), int(k)]); hechas += 1; ok = True; break
            if ok: break
    print('   arterias que acompañan:', hechas, 'de', len(B.R) - n0)
def lobulos_sd(h=1.):
    D = lee('trailers/modelos/torax.glb', list(LOB)); G = rejilla([-140, 1140, -105], [140, 1445, 120], h); return {LOB[k]: sdf(*D[k], G, 14.) for k in LOB}, G
def e_ejes():
    S, G = lobulos_sd(); at = lee('trailers/modelos/torax.glb', sum([v.split() for m in (BRO, ART, VEN) for v in m.values()], [])); D = {}; rng = np.random.default_rng(7)
    for k, (v, t) in at.items(): D[k + '_V'], D[k + '_T'] = v, t
    tq = curva([(-.2, 1464, 11.5, 8.6), (-.2, 1440, 8.5, 8.6), (-.3, 1412, 3, 8.6), (-.6, 1388, -4.5, 8.6), (-1, 1370.4, -11.3, 8.2)], 8)
    B = monta(D, BRO, [('traq', tq)])
    AR = monta(D, ART, [('a_tro', curva([(27, 1316, 37, 12.2), (27, 1331, 24, 12.4), (25, 1342, 9, 12.2), (22, 1345, 0, 11.4)], 7))])
    VE = monta(D, VEN, [(k, curva(P, 6)) for k, P in dict(v_supD=[(-3, 1303, -7, 6.6), (-14, 1308, -6, 6.4), (-27, 1317, -5, 5)], v_infD=[(1, 1301, -20, 6.4), (-8, 1299, -23, 6.2), (-18, 1295, -25, 5)], v_supI=[(27, 1306, -9, 6.6), (38, 1312, -8.5, 6.2), (49, 1319, -6.5, 5)], v_infI=[(22, 1302, -20, 6.4), (34, 1298, -26, 6.2), (47, 1291, -27, 5)]).items()])
    for n, T in (('bronquios', B), ('arterias', AR), ('venas', VE)): print(n, len(T.R), 'ramas')
    lb = lambda n: SEG[n[2:]][0] if n[2:] in SEG else None; la = lambda n: n[2:] if n[:4] in ('a_R1', 'a_R2', 'a_R3', 'a_L1', 'a_L3') else None
    poda(B, S, G, lb); aparta(AR, [B.todo()], .8); aparta(VE, [B.todo(), AR.todo()], .8)
    U = {'R': mn(mn(S['R1'], S['R2']), S['R3']), 'L': mn(S['L1'], S['L3'])}; S2 = {**S, **U}; poda(AR, S2, G, lambda n: la(n)); poda(VE, S2, G, lambda n: 'R' if n[-1] == 'D' else 'L')
    for T in (B, AR, VE):
        for r in T.R: r[1][:, 3] = mx(r[1][:, 3], .72)
    n0 = len(B.R); ln = {'R1': 'v_supD', 'R2': 'v_supD', 'R3': 'v_infD', 'L1': 'v_supI', 'L3': 'v_infI'}
    for l in LOB.values(): puebla(B, S, G, l, ['b_' + k for k, v in SEG.items() if v[0] == l], [AR.todo(), VE.todo()], 9., 70, rng, 1.35)
    acompana(AR, B, n0, S, G, lb, {l: 'a_' + l for l in LOB.values()}, [VE.todo()], rng)
    for l in LOB.values(): puebla(VE, S, G, l, [ln[l]], [B.todo(), AR.todo()], 10., 45, rng, 1.3)
    o = {}
    for s, T in (('b', B), ('a', AR), ('v', VE)):
        for i, r in enumerate(T.R): o['%s|%s|%d|%d|%d' % (s, r[0], i, -1 if r[2] is None else r[2], r[3])] = r[1].astype(np.float32)
    for x, y, a, b in (('b', 'a', B, AR), ('b', 'v', B, VE), ('a', 'v', AR, VE)): X, Y = a.todo(), b.todo(); f = np.concatenate([(dis(q, Y) - Y[None, :, 3]).min(1) - q[:, 3] for q in np.array_split(X, 20)]); print('hueco mínimo', x, y, f.min().round(2), 'dentro', int((f < 0).sum()))
    np.savez(TR + '/ejes2.npz', **o); print('ramas', len(B.R), len(AR.R), len(VE.R))
# ───────────────────────── vías: bronquios huecos, cartílagos y vasos ─────────────────────────
def leelin():
    E = np.load(TR + '/ejes2.npz'); T = {'b': Arbol(), 'a': Arbol(), 'v': Arbol()}
    for k in E.files: s, n, i, m, j = k.split('|'); T[s].R.append([n, E[k].astype(float), None if m == '-1' else int(m), int(j)])
    Y = np.concatenate([T['b'].todo(), T['a'].todo()])   # donde una vena pasa apretada entre arteria y bronquio, se estrecha
    for r in T['v'].R:   # y si ni estrechándose cabe, se aparta un poco
        P = r[1]
        for v in range(12):
            d = dis(P, Y); j = (d - Y[None, :, 3]).argmin(1); w = np.arange(len(P)); f = d[w, j] - Y[j, 3] - P[:, 3]; e = .4 - f - P[:, 3] * .4; q = e > 0
            if not q.any(): break
            u = P[q, :3] - Y[j[q], :3]; P[q, :3] += u / (np.linalg.norm(u, axis=1, keepdims=True) + 1e-6) * mn(e[q], .5)[:, None]
    for r in T['v'].R: P = r[1]; f = (dis(P, Y) - Y[None, :, 3]).min(1) - P[:, 3]; e = mx(.3 - f, 0); e = np.convolve(np.pad(np.maximum.reduce([np.roll(np.pad(e, 3), k) for k in (-2, -1, 0, 1, 2)])[3:-3], 2, mode='edge'), np.ones(5) / 5, 'valid'); P[:, 3] = mx(P[:, 3] * .55, P[:, 3] - e)
    return T['b'], T['a'], T['v']
def ejes_de(T):
    o = {}
    for r in T.R: o.setdefault(r[0], []).append(r[1])
    return {k: np.concatenate(v) for k, v in o.items()}
def segm(T, f=1., rmin=0., sube=0.):
    L = []
    for r in T.R:
        P = r[1].copy(); P[:, 3] *= f; P = P[P[:, 3] >= rmin] if rmin else P
        P[:, 3] += sube
        if len(P) > 1: L += segs(P)
    return L
def corta(T):
    """cada rama hija de otra pieza empieza donde ya se ha apartado de la madre: hasta ahí es de la madre. Devuelve {pieza: segmentos (x, y, z, r) × 2}"""
    hij = {}; o = {}; ini = {}
    for i, r in enumerate(T.R): hij.setdefault(r[2], []).append(i)
    def desc(i): return {i}.union(*[desc(h) for h in hij.get(i, [])])
    for i, r in enumerate(T.R):
        P = r[1]; k = 0
        if r[2] is not None and T.R[r[2]][0] != r[0]:
            m = desc(i); Y = np.concatenate([q[1] for a, q in enumerate(T.R) if a not in m]); e = (dis(P, Y) - Y[None, :, 3]).min(1) - P[:, 3]; ks = [a for a in range(1, len(P) - 2) if e[a] > .5]; k = min(ks[0] if ks else len(P) // 3, int(len(P) * .6)); o.setdefault(T.R[r[2]][0], []).extend(segs(P[:k + 1]))
        o.setdefault(r[0], []).extend(segs(P[k:])); ini[i] = k
    return o
def piezas(T, F, G, total, sube=.12):
    """reparte la malla del árbol F entre sus piezas: el límite entre dos piezas es el plano que corta el tubo, con tapa a los dos lados y sin rendija"""
    SG = corta(T); K = list(SG); b1 = G.lleno(40.); b2 = G.lleno(40.); q = np.full(tuple(G.n), -1, np.int8); V = {}; t_ = {}
    for i, k in enumerate(K):
        L = np.array(SG[k]); c = np.concatenate([L[:, :4], L[:, 4:]]); w = G.ventana((c[:, :3] - c[:, 3:]).min(0) - 4, (c[:, :3] + c[:, 3:]).max(0) + 4); g = Rejilla.__new__(Rejilla); g.h = G.h; g.lo = np.array([G.e[j][w[j].start] for j in range(3)], float); g.X, g.Y, g.Z = G.X[w], G.Y[w], G.Z[w]; g.e = [G.e[j][w[j]] for j in range(3)]; g.n = np.array(g.X.shape)
        t = tubos(g, [tuple(x) for x in SG[k]], 0, F=g.lleno(40.), margen=3.5); V[k] = (w, g); t_[k] = t; a, b, u = b1[w], b2[w], q[w]; m = t < a; b[...] = np.where(m, a, mn(b, t)); u[...] = np.where(m, i, u); a[...] = mn(a, t)
    A_ = {}; f_ = {}
    for i, k in enumerate(K): w, g = V[k]; t = t_.pop(k); f = mx(F[w], np.where(q[w] == i, b1[w] - b2[w], t - b1[w]) * .5 + .004).astype(f32); f_[k] = f; A_[k] = (np.abs(f) < G.h).sum()
    S_ = sum(A_.values())
    for k in K: g = V[k][1]; f = f_.pop(k); v, t = sinmigas(*malla(f, g, int(total * A_[k] / S_) + 600, 0), 60); PZ[k] = asienta(v, t, f, g, 5); print('    ', k, len(t), flush=True)
def e_aire():
    B, AR, VE = leelin(); X = B.todo(); G = rejilla(X[:, :3].min(0) - 11, X[:, :3].max(0) + [11, 5, 11], .5); fo = tubos(G, segm(B, sube=.12), .9, margen=2.); fi = tubos(G, segm(B, .74, .95), .7, margen=2.)
    F = mx(mx(fo, -fi), G.Y - 1461.5).astype(f32); del fo, fi; piezas(B, F, G, 170000); del F
    # cartílagos: herraduras abiertas por detrás, en la tráquea y los bronquios principales
    ej = [r[1] for r in B.R if r[0] in ('traq', 'b_priD', 'b_priI')]; C = []
    for P in ej:
        P = remuestra(P, .5); s = np.arange(len(P)) * .5; G2 = rejilla(P[:, :3].min(0) - 12, P[:, :3].max(0) + 12, .4); Q = np.stack([G2.X, G2.Y, G2.Z], -1).reshape(-1, 3); m = np.zeros(len(Q), int); d = np.full(len(Q), 1e9, f32)
        for k in range(0, len(P), 2): e = np.linalg.norm(Q - P[k, :3], axis=1); q = e < d; d[q] = e[q]; m[q] = k
        t = np.gradient(P[:, :3], axis=0); t /= np.linalg.norm(t, axis=1, keepdims=True); v = Q - P[m, :3]; al = (v * t[m]).sum(1); r = v - al[:, None] * t[m]; ro = np.linalg.norm(r, axis=1); z = np.array([0, 0, -1.]); de = z - t[m] * (t[m] @ z)[:, None]; de /= np.linalg.norm(de, axis=1, keepdims=True); co = (r * de).sum(1) / (ro + 1e-6)
        S_ = s[m] + al; fa = np.abs((S_ - 2.4) % 4.4 - 2.2) - 1.25; ini = 3.5; fuera = mx(ini - S_, S_ - (s[-1] - (1.5 if len(C) else 7.)))
        f = np.sqrt(mx(np.abs(ro - P[m, 3] - .3) - .25, 0) ** 2 + mx(fa, 0) ** 2) - .45; f = mx(mx(f, (co - .62) * 5), fuera); f = f.reshape(tuple(G2.n)).astype(f32); C.append(sinmigas(*malla(f, G2, 26000 if not C else 9000, 1), 120))
    PZ['cartil'] = junta(C); guarda('aire')
def e_vasos():
    B, AR, VE = leelin()
    for T, tr in ((AR, 130000), (VE, 130000)):
        X = T.todo(); G = rejilla(X[:, :3].min(0) - 14, X[:, :3].max(0) + 14, .5); F = tubos(G, segm(T, sube=.12), .9, margen=2.)
        for q in T.R:   # boca limpia donde el vaso se corta
            if q[2] is None: p, t = q[1][0, :3], nrm(q[1][3, :3] - q[1][0, :3]); w = G.ventana(p - 17, p + 17); F[w] = mx(F[w], (p[0] - G.X[w]) * t[0] + (p[1] - G.Y[w]) * t[1] + (p[2] - G.Z[w]) * t[2] + .6)
        piezas(T, F, G, tr); del F
    guarda('vasos')
def guarda(e): np.savez(TR + '/%s.npz' % e, **{n + s: v for n, q in PZ.items() for s, v in (('_V', q[0].astype(np.float32)), ('_T', q[1]))}); print('   guardado', e, sum(len(q[1]) for q in PZ.values()), 'triángulos'); PZ.clear()

HUE = ['n%d' % i for i in [*range(66, 78), *range(186, 197), 277, *range(78, 91), *range(197, 207), *range(48, 60)]]
# ───────────────────────── lóbulos y segmentos ─────────────────────────
def lobulos_limpios(h, zona):
    """lóbulos sin las marcas en escalera del atlas y sin solaparse: rendija de 0,5 mm en las cisuras"""
    D = lee('trailers/modelos/torax.glb', list(LOB) + HUE); G = rejilla(*zona, h); S = {}; H = sdf(*junta([D[k] for k in HUE if k in D]), G, 9.)
    for k, l in LOB.items():
        if (zona[1][0] < 20) != (l[0] == 'R'): continue
        F = sdf(*D[k], G, 7.)
        for _ in range(int(3 / h ** 2)):
            for q in range(3): a = np.moveaxis(F, q, 0); b = a.copy(); b[1:-1] = (a[:-2] + 2 * a[1:-1] + a[2:]) / 4; F = np.moveaxis(b, 0, q)
        S[l] = sX(np.ascontiguousarray(F, f32), 1. - H, 2.5).astype(f32)   # a 1 mm de vértebras y costillas
    o = {}
    for l in S: r = [S[k] for k in S if k != l]; o[l] = mx(S[l], (S[l] - np.minimum.reduce(r)) * .5 + .25)
    return o, G, H
ZR, ZL = ([-137, 1160, -90], [4, 1438, 110]), ([-2, 1158, -90], [136, 1438, 110])
def e_mete():
    """aparta de la superficie los bronquios y vasos que asomaban lejos del hilio; se pasa una vez, después de «ejes»"""
    E = np.load(TR + '/ejes2.npz'); o = {k: E[k].astype(float) for k in E.files}; n = 0
    aj = lambda k, c: np.min([(dis(c, Q) - Q[None, :, 3]).min(1) for h, Q in o.items() if h[0] != k[0]], 0) - c[:, 3]   # hueco con los otros dos árboles
    for z in (ZR, ZL):
        S, G, H = lobulos_limpios(.8, z); U = np.minimum.reduce(list(S.values())); hil = np.array([-32 if z is ZR else 36, 1318, -12.])
        for k, P in o.items():
            if (P[:, 0].mean() < 0) != (z is ZR): continue
            for v in range(30):
                f = muestra(U, G, P[:, :3]) + P[:, 3] + 1.4; q = (f > 0) & (f < 7) & (P[:, 3] < 2.6) & (np.linalg.norm(P[:, :3] - hil, axis=1) > 36)
                if not q.any(): break
                n += int(q.sum()) if v == 0 else 0; N = P[q].copy(); N[:, :3] -= grad(U, G, N[:, :3]) * mn(f[q], 1.2)[:, None]; b = aj(k, N) >= mn(aj(k, P[q]), .4); N[~b] = P[q][~b]; P[q] = N   # solo si no se acerca a otro tubo
        for k, P in o.items():   # lo que aún asoma se estrecha
            if (P[:, 0].mean() < 0) != (z is ZR): continue
            f = muestra(U, G, P[:, :3]) + P[:, 3] + .9; q = (f > 0) & (f < 7) & (P[:, 3] < 2.6) & (np.linalg.norm(P[:, :3] - hil, axis=1) > 36)
            if not q.any(): continue
            P[q, 3] = mx(P[q, 3] - f[q], .3)
            for v in range(20):   # ya más fino, cabe mejor hacia dentro
                N = P[q].copy(); e = muestra(U, G, N[:, :3]) + N[:, 3] + .9; N[:, :3] -= grad(U, G, N[:, :3]) * np.clip(e, 0, .5)[:, None]; b = aj(k, N) >= .12; N[~b] = P[q][~b]; P[q] = N
            g = muestra(U, G, P[q, :3]) + P[q, 3]; print('   sigue cerca', k, g.max().round(2))
    # cada hija vuelve a salir de su madre
    for k in o: s, nm, i, m, j = k.split('|'); r = [x for x in o if x.startswith(s + '|') and x.split('|')[2] == m]; (m != '-1') and o[k].__setitem__((0, slice(0, 3)), o[r[0]][int(j), :3])
    np.savez(TR + '/ejes2.npz', **{k: v.astype(np.float32) for k, v in o.items()}); print('   puntos metidos', n); T = leelin(); X, Y, Z = [t.todo() for t in T]
    for a, b, q in ((X, Y, 'b a'), (X, Z, 'b v'), (Y, Z, 'a v')): f = np.concatenate([(dis(c, b) - b[None, :, 3]).min(1) - c[:, 3] for c in np.array_split(a, 20)]); print('   hueco', q, f.min().round(2), 'dentro', int((f < 0).sum()))
def e_lobulos():
    TT = leelin(); B = TT[0]; EJ = ejes_de(B)
    for z in (ZR, ZL):
        S, G, H = lobulos_limpios(.6, z); del H; TB = G.lleno(6.)
        for T in TT: TB = tubos(G, segm(T, sube=.12), .9, F=TB, margen=2.)
        TG = G.lleno(6.)   # los gruesos tallan también la superficie (hilio); los finos se quedan a 1 mm de ella y no asoman
        for T in TT: TG = tubos(G, [q for q in segm(T, sube=.12) if q[3] > 2.6], .9, F=TG, margen=2.)
        # el hueco de cada bronquio y vaso: así el corte solo enseña lo que atraviesa
        G2 = rejilla(z[0], np.array(z[1]) + 3, 2.4)
        for l, F in S.items():
            TL = mx(mn(.3 - TB, -F - 1.), .3 - TG); Fc = mx(F, TL).astype(f32); PZ['l_' + l] = asienta(*sinmigas(*malla(Fc, G, 62000, 1), 30), Fc, G, 6); del Fc; print('   lóbulo', l, 'cm3', round(float((F < 0).sum() * G.h ** 3 / 1000)))
            ks = [k for k, v in SEG.items() if v[0] == l]; Q = np.stack([G2.X, G2.Y, G2.Z], -1).reshape(-1, 3); d = {}
            for k in ks:
                P = EJ['b_' + k][::2]; e = np.concatenate([np.linalg.norm(q[:, None] - P[None, :, :3], axis=2).min(1) for q in np.array_split(Q, 1 + len(Q) * len(P) // 20000000)]).reshape(tuple(G2.n)).astype(f32)
                for _ in range(14):
                    for q in range(3): a = np.moveaxis(e, q, 0); b = a.copy(); b[1:-1] = (a[:-2] + 2 * a[1:-1] + a[2:]) / 4; e = np.moveaxis(b, 0, q)
                d[k] = pasa(e, G2, G)
            for k in ks:
                f = mx(F, (d[k] - np.minimum.reduce([d[q] for q in ks if q != k])) * .5 + .12); f = mx(f, TL).astype(f32); PZ['s_' + k] = asienta(*sinmigas(*malla(f, G, 19000, 1), 30), f, G); print('      ', k, 'cm3', round(float((f < 0).sum() * G.h ** 3 / 1000)))
    guarda('lobulos')
# ───────────────────────── pleura y diafragma ─────────────────────────
def e_pleura():
    D = lee('trailers/modelos/torax.glb', ['n1645']); Vd, Td = D['n1645']; Vd = Vd.copy(); tot = []
    for sd, z in (('D', ZR), ('I', ZL)):
        z = ([z[0][0] - (4 if sd == 'D' else 0), 1085, z[0][2] - 4], [z[1][0] + (0 if sd == 'D' else 4), 1446, z[1][2] + 4]); S, G, H = lobulos_limpios(.8, z); U = np.minimum.reduce(list(S.values())); del S
        m = (Vd > G.lo + 3).all(1) & (Vd < G.lo + (np.array(G.n) - 4) * G.h).all(1); i = np.where(m)[0]   # el diafragma del atlas entraba 2 mm en la base del pulmón
        for _ in range(25):
            f = muestra(U, G, Vd[i]); k = f < 3.9
            if not k.any(): break
            q = Vd[i[k]] + [0, -1, 0]; Vd[i[k]] = q * [1, 1, 1] if _ < 6 else Vd[i[k]] + (grad(U, G, Vd[i[k]]) * .5 + [0, -.5, 0])
        tot.append((U, G, H, sd))
    E_ = np.unique(np.sort(np.concatenate([Td[:, [0, 1]], Td[:, [1, 2]], Td[:, [2, 0]]]), 1), axis=0)
    for (U, G, H, sd) in tot:
        d = np.abs(sdf(Vd, Td, G, 9.)); g = 2.4; nx, nz = [int((G.n[q] * G.h) / g) + 2 for q in (0, 2)]; top = np.full((nx, nz), -1e3); ci = np.floor((Vd[:, [0, 2]] - G.lo[[0, 2]]) / g).astype(int); ok = ((ci >= 0) & (ci < [nx, nz])).all(1); np.maximum.at(top, (ci[ok, 0], ci[ok, 1]), Vd[ok, 1])
        for _ in range(2): t = np.pad(top, 1, constant_values=-1e3); v = np.maximum.reduce([t[1 + a:nx + 1 + a, 1 + b:nz + 1 + b] for a in (-1, 0, 1) for b in (-1, 0, 1)]); top = np.where(top < 0, v, top)
        ix = np.clip(((G.e[0] - G.lo[0]) / g).astype(int), 0, nx - 1); iz = np.clip(((G.e[2] - G.lo[2]) / g).astype(int), 0, nz - 1); sK = np.where(G.Y > top[ix][:, iz][:, None, :], d, -d).astype(f32)
        lim = np.interp(G.e[2], [-80, 0, 55, 100], [1112, 1124, 1152, 1180])[None, None, :]; rec = mx(mx(np.abs(sK - 2.6) - 1.7, H - 9), mx(lim - G.Y, G.Y - 1215)); rec = mx(rec, 26 - np.abs(G.X)); rec = rec.astype(f32)
        for _ in range(12):
            for q in range(3): a = np.moveaxis(rec, q, 0); b = a.copy(); b[1:-1] = (a[:-2] + 2 * a[1:-1] + a[2:]) / 4; rec = np.moveaxis(b, 0, q)
        rec = rec - .8
        Wp = sU(U - 2.9, rec, 5.); Wp = mx(mx(Wp, .45 - H), np.where(U > 2.6, .5 - sK, -9)).astype(f32)
        for _ in range(2): Wp = lisa(Wp, G.h)
        def hoja(n, fu, de, t):
            L = [asienta(*sinmigas(*malla(f.astype(f32), G, t, 2), 500), f.astype(f32), G, 6) for f in (fu, de)]; PZ[n] = junta([L[0], (L[1][0], L[1][1][:, ::-1])]); print('   ', n, len(PZ[n][1]), flush=True)
        hoja('p_par' + sd, Wp, Wp + .9, 24000); hoja('p_vis' + sd, U - .95, U - .2, 26000); c = mx(Wp + .95, U - 1.75); hoja('p_cav' + sd, c, mx(c + .3, U - 1.), 20000)
        f = mx(Wp + 1., 1.9 - U); f = lisa(f.astype(f32), G.h); PZ['p_rec' + sd] = asienta(*sinmigas(*malla(f, G, 14000, 1), 900), f, G, 5); print('   rec', len(PZ['p_rec' + sd][1]))
    V, T = Vd, Td; n = np.bincount(E_.ravel(), minlength=len(V))[:, None]
    for _ in range(3): m = np.zeros_like(V); np.add.at(m, E_[:, 0], V[E_[:, 1]]); np.add.at(m, E_[:, 1], V[E_[:, 0]]); V = V * .6 + m / n * .4
    PZ['x_dia'] = (V, T); guarda('pleura')
def e_acino():
    import pulmones_micro as M; L = {}; M.acino(PZ, L); json.dump(L, open(TR + '/acino.json', 'w')); guarda('acino')
def e_membrana():
    import pulmones_micro as M; L = {}; M.membrana(PZ, L); json.dump(L, open(TR + '/membrana.json', 'w')); guarda('membrana')
def e_glb():
    bpy.ops.wm.read_factory_settings(use_empty=True); n = 0
    for e in ('lobulos', 'aire', 'vasos', 'pleura', 'acino', 'membrana'):
        f = TR + '/%s.npz' % e
        if not os.path.exists(f): print('   falta', e); continue
        D = np.load(f)
        for k in sorted({q[:-2] for q in D.files}):
            V = D[k + '_V'] * .001; T = D[k + '_T']; vol = np.einsum('ij,ij->i', V[T[:, 0]], np.cross(V[T[:, 1]], V[T[:, 2]])).sum(); T = T if vol > 0 else T[:, ::-1]; n += len(T)
            me = bpy.data.meshes.new(k); me.from_pydata(np.stack([V[:, 0], -V[:, 2], V[:, 1]], 1).tolist(), [], T.tolist()); me.polygons.foreach_set('use_smooth', [True] * len(T)); me.validate(); me.update()
            if k[:2] in ('b_', 'a_', 'v_') or k == 'traq': me.set_sharp_from_angle(angle=math.radians(55))
            bpy.context.scene.collection.objects.link(bpy.data.objects.new(k, me))
    SAL = os.path.join(RAIZ, 'disecar', 'modelos', 'pulmones.glb'); bpy.ops.export_scene.gltf(filepath=SAL, export_format='GLB', export_yup=True, export_apply=False, export_materials='NONE', export_draco_mesh_compression_enable=True, export_draco_mesh_compression_level=6, export_draco_position_quantization=14, export_draco_normal_quantization=8)
    # recorridos de «Funciona», en mm: del origen a cada punta gruesa del árbol
    r1 = lambda L, m=1: [[round(float(x), 1) for x in q[:3]] for q in [*L[:-1:m], L[-1]]]; o = {}
    for s, T in zip('bav', leelin()):
        L = []; mad = {r[2] for r in T.R}
        for i, r in enumerate(T.R):
            if i in mad: continue
            P = r[1]; j = i
            while T.R[j][2] is not None: k = T.R[j][3]; j = T.R[j][2]; P = np.concatenate([T.R[j][1][:k], P])
            L.append((r[0], P))
        o[s] = []; cu = {}
        for nm, P in sorted(L, key=lambda x: -len(x[1])):
            if cu.get(nm, 0) < (3 if s == 'b' else 9): cu[nm] = cu.get(nm, 0) + 1; o[s].append([nm, r1(remuestra(P, 4.))])
    for e in ('acino', 'membrana'):
        if os.path.exists(TR + '/%s.json' % e): J = json.load(open(TR + '/%s.json' % e)); o[e] = json.loads(json.dumps(J), parse_float=lambda x: round(float(x), 1))
    json.dump(o, open(SAL[:-4] + '_lin.json', 'w', newline=''), separators=(',', ':')); print('TOTAL', n, os.path.getsize(SAL), os.path.getsize(SAL[:-4] + '_lin.json'))
FN = dict(mete=e_mete, pleura=e_pleura, acino=e_acino, membrana=e_membrana, glb=e_glb, ejes=e_ejes, aire=e_aire, vasos=e_vasos, lobulos=e_lobulos)
if __name__ == '__main__':
    for e in ET: t = time.time(); print('==', e, flush=True); FN[e](); print('   ', e, round(time.time() - t), 's', flush=True)
