# Intestinos de «Disecar»: escena «Los intestinos» (disecar/modelos/intestinos.glb). Las escenas al microscopio están en intestinos_micro.py.
#   "X:/software/Blender 5.2/blender.exe" -b --factory-startup -P tools/disecar/intestinos.py -- <carpeta de trabajo> <etapa>…
# Etapas, por orden: asas (asas y mesenterio), tubos (paredes, tenias, haustras), vasos, meso, vecinos, y las de intestinos_micro.py (pared, vello, biota); glb junta todo.
# Del atlas salen el recorrido general del colon y del duodeno, y los órganos vecinos (trailers/modelos/digestion_cuerpo.glb, disecar/modelos/rinon.glb). Las asas del delgado son MODELADO PROPIO:
# el recorrido del atlas engorda y crece dentro del abdomen apartándose de sí mismo. Son más cortas que las reales (unos 2,6 m en vez de 6-7).
import sys, os, json, math, time, numpy as np, bpy
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
if '--' not in sys.argv: sys.argv += ['--', '.']
from rinon import lee, sdf, muestra, grad, rejilla, remuestra, asienta, sinmigas, lisa, M_, alcanza, unida, segs, curva, tubos as campo_tubos, sU, sX, nrm, malla, red, junta, Rejilla, ru, elip, base, RAIZ, f32
TR = sys.argv[sys.argv.index('--') + 1]; mx, mn = np.maximum, np.minimum
DIG, RIN = 'trailers/modelos/digestion_cuerpo.glb', 'disecar/modelos/rinon.glb'
g_ = lambda n: os.path.join(TR, n)
# ── ejes (x, y, z, radio) en mm del atlas: izquierda del cuerpo = +x, arriba = +y, delante = +z ──
COL = [(-75, 916, 4, 18), (-79, 924, 7, 19), (-84, 935, 10.5, 20), (-87, 950, 13.5, 20.5), (-88, 970, 14, 20.5), (-88, 990, 14, 19.5), (-87, 1012, 14, 18.5), (-86, 1036, 14, 18), (-85, 1060, 13, 17.5), (-83, 1080, 15, 17), (-76, 1095, 25, 16.5), (-60, 1099, 41, 16.5), (-41, 1091, 54, 16.5), (-18, 1080, 61, 16.5), (6, 1075, 63, 16.5), (30, 1080, 59, 16), (50, 1093, 48, 15.5), (68, 1111, 33, 15), (83, 1124, 14, 14.5), (92, 1119, -6, 14.3), (95, 1100, -10, 14), (95, 1078, -4, 13.8), (94, 1050, 1, 13.6), (93, 1022, 4, 13.5), (91, 996, 8, 13.5), (86, 970, 14, 13.5), (76, 947, 20, 13.8), (59, 931, 24, 14), (39, 929, 23, 14), (22, 938, 16, 14), (6, 949, 4, 14), (-10, 951, -11, 14), (-20, 939, -26, 14), (-17, 922, -40, 14), (-7, 907, -51, 14.5), (2, 892, -57, 16), (4, 874, -59, 19), (1, 856, -56, 21), (-1, 842, -50, 18), (-1, 832, -44, 11.5), (-1, 822, -45, 9.5), (-1, 811, -49, 9.5), (-1, 803, -52, 10.5)]
DUO = [(-15, 1128, 55, 12), (-24, 1130, 45, 12.5), (-34, 1131, 34, 12.5), (-44, 1126, 24, 12.5), (-51, 1114, 19, 12.5), (-52, 1098, 17, 12.5), (-51, 1082, 18, 12.5), (-49, 1067, 21, 12.5), (-41, 1057, 27, 12.3), (-29, 1054, 33, 12.2), (-15, 1055, 38, 12), (-3, 1059, 40.5, 12), (7, 1068, 41, 12), (14, 1079, 40, 11.8), (21, 1086, 41, 11.6), (28, 1082, 46, 11.5), (31, 1072, 50, 11.3)]
RAIZ_M = [(30, 1069, 41), (20, 1060, 47), (4, 1046, 55), (-6, 1032, 51), (-16, 1016, 42), (-32, 996, 31), (-48, 978, 23), (-59, 972, 15)]   # raíz del mesenterio: del ángulo duodenoyeyunal a la unión ileocecal
def spl(P, paso, n=24): return remuestra(curva(P, n), paso)
def aparta(P, F, G, hol=.4, it=60, fijo=(0, 0), suave=14, sesgo=(0, 0, 0), tope=13.):
    """saca una cadena (x, y, z, r), con puntos a 1 mm, de lo que no puede atravesar; el corrimiento es suave a lo largo y se anula en los extremos fijos (mm)"""
    P = np.asarray(P, float).copy(); P0 = P[:, :3].copy(); n = len(P); k = np.arange(n); w = np.ones(n)
    if fijo[0]: w *= np.clip(k / fijo[0], 0, 1)
    if fijo[1]: w *= np.clip((n - 1 - k) / fijo[1], 0, 1)
    for _ in range(it):
        d = np.maximum(P[:, 3] + hol - muestra(F, G, P[:, :3]), 0)
        if d.max() < .15: break
        D = uni(grad(F, G, P[:, :3], 2.) + np.array(sesgo, float)) * (d * .7)[:, None]; q = min(suave, max(1, n // 6)); m = alisa(D, q) if n > 8 else D; P[:, :3] += m * w[:, None] * 1.5; c = P[:, :3] - P0; l = np.linalg.norm(c, axis=1, keepdims=True); P[:, :3] = P0 + c * np.minimum(1, tope / np.maximum(l, 1e-6))
    return P
_eje = {}
def campo_eje(G, P):
    """distancia a un tubo; el campo de rinon.py se corta a 9 mm, así que se engorda el tubo y se descuenta"""
    Q = np.array(P, float); Q[:, 3] += 22; return campo_tubos(G, segs(Q), 0, margen=30) + 22
def base_(que='F'):
    """F: todos los vecinos; duro: solo lo que queda por detrás del intestino (huesos, riñones y grandes vasos)"""
    if que not in _eje: _eje[que] = obstaculo(False, que)
    return _eje[que]
def duo_():
    if 'd' not in _eje: G, B = base_('duro'); _eje['d'] = aparta(spl(DUO, 1.), B, G, .2, fijo=(16, 14), sesgo=(0, 0, 1.2)); print('   duodeno apartado, mm', round(float(np.linalg.norm(_eje['d'][:, :3] - spl(DUO, 1.)[:, :3], axis=1).max()), 1))
    return _eje['d']
def colon_():
    """eje del colon fuera de los huesos, los riñones, el duodeno y los demás vecinos"""
    if 'c' not in _eje: G, B = base_('duro'); F = mn(B, campo_eje(G, duo_()[:-4:4])); C = aparta(spl(COL, 1.), F, G, .8, it=120, fijo=(0, 90), suave=16, sesgo=(0, 0, .9)); print('   colon apartado, mm', round(float(np.linalg.norm(C[:, :3] - spl(COL, 1.)[:, :3], axis=1).max()), 1), 'queda dentro', round(float((C[:, 3] - muestra(F, G, C[:, :3]))[:-90].max()), 1)); C[:, :3] = alisa(C[:, :3], 60); C[:, 3] = alisa(C[:, 3:4], 30)[:, 0]; _eje['c'] = C; q = C[:, 3] - muestra(F, G, C[:, :3]); q = [(i, round(float(q[i]), 1), C[i, :3].round().tolist()) for i in range(0, len(C), 40) if q[i] > 1]; print('   tramos aún dentro', q)
    return _eje['c']
def pared_delante(x, y):
    """z de la cara interna de la pared abdominal (músculos rectos y transversos del atlas), con holgura"""
    return np.interp(y, [860, 890, 920, 950, 980, 1010, 1040, 1070, 1100, 1160], [45, 53, 60, 70, 77, 81, 86, 87, 93, 98]) - 32 * (np.abs(x) / 100) ** 3 - 3
def obstaculo(con_colon=True, que='F'):
    """campo de distancia (mm) a lo que no se puede atravesar"""
    G = rejilla([-140, 790, -110], [140, 1200, 110], 2.); f = g_('obst.npz')
    if os.path.exists(f): B = np.load(f)[que]
    else:
        B = G.lleno(60.); H = G.lleno(60.); A = lee(DIG, ['n60', 'n61', 'n62', 'n63', 'n64', 'n57', 'n56', 'n156', 'n153', 'n268', 'n3515', 'n3496', 'n3520', 'n3516']); A.update(lee(RIN, ['s_n3551', 's_n3552', 's_vejiga', 's_aorta', 's_cava', 's_iliA', 's_iliV'])); A.update(lee('trailers/modelos/rinones_cuerpo.glb', ['n2802']))
        for k, (V, T) in A.items():
            d = sdf(V, T, G, 24.); print('  ', k, round(float(d.min()), 1)); B = mn(B, d); H = mn(H, d) if k not in ('n3515', 'n3496', 'n3520', 'n3516', 's_vejiga') else H
        np.savez_compressed(f, F=B.astype(f32), duro=H.astype(f32)); B = B if que == 'F' else H
    if con_colon: B = mn(B, campo_eje(G, colon_()[10::5])); B = mn(B, campo_eje(G, duo_()[:-16:4]))
    return G, B.astype(f32)
def ileo_():
    """entrada del íleon en el ciego: por dentro, entre la tenia libre y la mesocólica → centro, dirección hacia fuera, final del íleon, s, ángulo"""
    E = eje_colon(); s = E.cerca((-88, 964, 14)); C, T, a, b, _ = E.en([s]); t = max((math.pi / 3, -math.pi / 3), key=lambda t: (math.cos(t) * a[0] + math.sin(t) * b[0])[0]); d = math.cos(t) * a[0] + math.sin(t) * b[0]; R = float(r_colon(E, [s], np.array([t]))[0, 0]); return C[0], d, C[0] + d * (R - 1.4), s, t
def marg_():
    """arteria marginal: hilera por el borde mesentérico del colon → (s, puntos)"""
    if 'mg' not in _eje:
        E = eje_colon(); K = cortes_colon(E); um = np.linspace(48, K[7] - 46, 420); q = E.en(um); _eje['mg'] = (um, alisa(q[0] + q[2] * (np.interp(um, E.s, E.r) + 6.)[:, None], 14))
    return _eje['mg']
def retro_():
    """vasos del colon que van pegados a la pared de atrás. No dependen de las asas: son las asas las que se colocan por delante de ellos"""
    if 'rt' in _eje: return _eje['rt']
    E = eje_colon(); K = cortes_colon(E); M = lambda p: E.cerca(p); um, CM = marg_(); cm = lambda u: np.array([np.interp(u, um, CM[:, q]) for q in range(3)]); TR0 = spl([(5, 1121, 37, 1), (3, 1108, 47, 1), (1, 1092, 53, 1), (0, 1074, 57, 1), *[(*np.array(q) + [0, 0, 1.], 1) for q in RAIZ_M[2:]]], 1.)[:, :3]; T0 = lambda y: TR0[np.abs(TR0[:, 1] - y).argmin()]
    c = lambda *P: curva(P, 9); w4 = lambda p, r: (*fuera1(p), r); O = {}; G, F = todo_()
    def echa(n, L, m=10):
        S = []
        for q in L:
            q = remuestra(np.asarray(q, float), 1.); q[1:-1, :3] = alisa(q[:, :3], 40)[1:-1]; S.append(aparta(q, F, G, .5, fijo=(9, 9), suave=12, sesgo=(0, 0, .6)))
        O[n] = S
    d0 = T0(1064); db = np.array([-60., 1052, 22]); dU, dD = cm(M((-83, 1074, 15))), cm(M((-86, 1030, 14))); echa('a_cder', [c(w4(d0, 1.5), w4((-22, 1066, 53), 1.4), w4((-42, 1060, 42), 1.35), w4(db + [8, 2, 5], 1.3), w4(db, 1.25)), c(w4(db, 1.15), w4((db + dU) / 2 + [3, 2, 0], 1.1), w4(dU, 1.05)), c(w4(db, 1.15), w4((db + dD) / 2 + [2, -2, 0], 1.1), w4(dD, 1.05))], m=10)
    i0 = T0(1036); ib = np.array([-56., 990, 14.]); iU, iD = cm(M((-88, 1003, 14))), cm(48.5); echa('a_ilc', [c(w4(i0, 1.7), w4((-22, 1022, 40), 1.6), w4((-38, 1006, 25), 1.5), w4(ib, 1.45)), c(w4(ib, 1.2), w4((-64, 998, 9), 1.15), w4(iU, 1.05)), c(w4(ib, 1.2), w4((-62, 978, 6), 1.1), w4(iD, 1.05))], m=10)
    # arteria mesentérica inferior
    m0 = np.array([8., 1046, 21.]); I_ = curva([w4(m0 + [-1, 3, -4], 2.1), w4(m0 + [3, -4, 3], 2.1), w4((15, 1026, 27), 2.), w4((19, 1004, 26), 1.9), w4((19, 984, 18), 1.8), w4((16, 966, 4), 1.7), w4((11, 948, -16), 1.6), w4((7, 930, -40), 1.55)], 9); echa('ami', [I_], m=14); ei = lambda y: I_[np.abs(I_[:, 1] - y).argmin(), :3]
    lb = np.array([58., 1046, 6.]); lU, lD = cm(M((95, 1086, -7))), cm(M((93, 1014, 5))); echa('a_cizq', [c(w4(ei(1024), 1.5), w4((32, 1034, 22), 1.4), w4((46, 1043, 13), 1.35), w4(lb, 1.3)), c(w4(lb, 1.15), w4((72, 1064, -2), 1.1), w4(lU, 1.05)), c(w4(lb, 1.15), w4((74, 1030, 2), 1.1), w4(lD, 1.05))], m=10)
    sg = [];
    for y, p, md in ((1002, (87, 974, 12), (52, 996, 12)), (984, (60, 933, 23), (42, 968, 17)), (962, (24, 938, 17), (22, 956, 10))): e = cm(min(M(p), um[-1])); sg.append(c(w4(ei(y), 1.3), w4(md, 1.2), w4(e, 1.05)))
    echa('a_sig', sg, m=10)
    J = I_[::8]; vi = [(*(q[:3] + [5.5, 0, -1.5]), 1.8) for q in J[::-1] if 948 < q[1] < 1024]; echa('v_mi', [curva([*vi, (30, 1046, 14, 2.), (33, 1072, 10, 2.1), (31, 1098, 12, 2.2), (26, 1120, 16, 2.3), (22, 1129, 19, 2.3)], 6)], m=12)
    _eje['tr0'] = TR0; _eje['rt'] = O; return O
def v_asas():
    """asas: el recorrido del delgado del atlas (micro/digestion.json) engorda, crece y se aparta de sí mismo dentro del abdomen, en una capa que sigue la pared de delante; el mesenterio es la lámina que va de su raíz a cada punto"""
    G, F = obstaculo()
    # los vasos del colon van pegados a la pared de atrás: las asas quedan siempre por delante de ellos (el vaso y todo lo que hay detrás es terreno prohibido)
    RT = dict(retro_()); t0_ = _eje['tr0'][30:-14]; RT['tronco'] = [np.c_[t0_ + [0, 0, .5], np.full(len(t0_), 3.2)], np.c_[t0_ + [-6.5, -3, 0], np.full(len(t0_), 3.8)]]
    for n, L in RT.items():
        for P in L:
            for z in (0, -7, -14, -21): Q = np.asarray(P, float)[::3].copy(); Q[:, 2] += z; Q[:, 3] += .8; F = mn(F, campo_eje(G, Q))
    F = F.astype(f32); IC, Id, IF, _, _ = ileo_(); Id = nrm(Id + np.array([0, -.12, 0])); g = np.stack(np.gradient(F, G.h), -1).astype(f32); r = np.random.default_rng(5); LF = float(os.environ.get("LF", 2800)); N = 640
    def campo(P): i = np.clip(np.round((P - G.lo) / G.h).astype(int), 0, G.n - 1); i = tuple(i.T); return F[i], g[i]
    J = np.array(json.load(open(os.path.join(RAIZ, 'micro/digestion.json'), encoding='utf8'))['extra']['jej'], float) + [0, 1000, 20]; J = alisa(remuestra(np.c_[J, J[:, :1]], 3.)[:, :3], 6); ini = np.array(DUO[-1][:3], float); J = np.concatenate([[ini], [ini + [3, -9, 3]], J[8:-5], [IF + Id * 24]]); s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(J, axis=0), axis=1))]; q = np.linspace(0, s[-1], N); X = np.stack([np.interp(q, s, J[:, k]) for k in range(3)], 1); L0 = s[-1]
    u = np.linspace(0, 1, N); rad = 10.6 - 2.0 * u; ITE = 9000; W = np.ones((N, 1)); W[:3] = 0; W[-3:] = 0; t0 = time.time(); NF = 6; X[-NF:] = IF + Id * (np.arange(NF)[::-1, None] * LF / N); W[-NF:] = 0; X0 = X.copy(); ii, jj = np.triu_indices(N, 3)
    def curvas(X):   # curvatura a escala del tubo y cuánto hay que abrir las curvas más cerradas que el propio tubo
        P = np.pad(X, ((3, 3), (0, 0)), 'edge'); a, b = uni(P[3:-3] - P[:-6]), uni(P[6:] - P[3:-3]); k = np.arccos(np.clip((a * b).sum(1), -1, 1)) / (np.linalg.norm(P[6:] - P[:-6], axis=1) / 2 + 1e-9); return k, alisa(np.clip(k * rad * 1.3 - .95, 0, .45)[:, None], 3)
    for it in range(ITE):
        a = min(1, it / (ITE * .6)); LB = L0 + (LF - L0) * a; paso = LB / (N - 1); re = rad * (.55 + .45 * min(1, it / (ITE * .3))) + .45
        if it < ITE * .75: X += alisa(r.normal(size=X.shape), 6) * .12 * W
        if it % 8 == 0: d = np.linalg.norm(X[ii] - X[jj], axis=1); m = d < 32; i, j = ii[m], jj[m]; arc = (j - i) * LF / N; m = arc > 30; i, j = i[m], j[m]; sm = None
        for sub in range(4):
            for s0 in (0, 1): d = X[s0 + 1::2] - X[s0:N - 1:2]; l = np.linalg.norm(d, axis=1, keepdims=True) + 1e-9; wa, wb = W[s0:N - 1:2], W[s0 + 1::2]; c = d * (1 - paso / l) / (wa + wb + 1e-9); X[s0:N - 1:2] += c * wa; X[s0 + 1::2] -= c * wb
            for h_ in (3, 6, 9): dm = X[h_:] - X[:-h_]; l = np.linalg.norm(dm, axis=1, keepdims=True) + 1e-9; Rm = 13.8; me = 2 * Rm * math.sin(min(h_ * paso / 2 / Rm, 1.35)); c = dm * np.minimum(1 - me / l, 0) * (.22 if a < 1 else .34); X[:-h_] += c * W[:-h_]; X[h_:] -= c * W[h_:]
            d = X[j] - X[i]; l = np.linalg.norm(d, axis=1); pe = re[i] + re[j] - l; m = pe > 0
            if m.any(): i_, j_, pe = i[m], j[m], pe[m]; c = d[m] / (l[m] + 1e-9)[:, None] * (pe * pe * .6)[:, None]; n_ = np.bincount(i_, pe, N) + np.bincount(j_, pe, N); X += np.stack([np.bincount(j_, c[:, q], N) - np.bincount(i_, c[:, q], N) for q in range(3)], 1) / np.maximum(n_, .05)[:, None] * W
            f, gg = campo(X); f = f - re - .5; m = (f < 0) & (W[:, 0] > 0); X[m] -= gg[m] * np.maximum(f[m], -3)[:, None] * .6
            zf = pared_delante(X[:, 0], X[:, 1]) - re; m = (X[:, 2] > zf) & (W[:, 0] > 0); X[m, 2] = zf[m]
            X[:, 1] = np.where(W[:, 0] > 0, mn(X[:, 1], 1090 - .08 * np.abs(X[:, 0]) - re), X[:, 1]); X[:, 0] = np.where(W[:, 0] > 0, np.clip(X[:, 0], -74, np.interp(X[:, 1], [925, 950, 1000, 1070], [66, 60, 68, 76])), X[:, 0])
        X[1:-1] += ((X[2:] + X[:-2]) / 2 - X[1:-1]) * (.10 + (curvas(X)[1][1:-1] if a >= 1 else 0)) * W[1:-1]
        zs = pared_delante(X[:, 0], X[:, 1]) - re - 4 - 10 * np.clip((960 - X[:, 1]) / 60, 0, 1); X[:, 2] += (zs - X[:, 2]) * (.010 if it < ITE * .8 else .002) * W[:, 0]; X[:, 0] += (np.interp(u, [0, .4, .55, .7, .85, 1], [22, 12, -8, -44, -40, -12]) - X[:, 0]) * np.interp(u, [.5, .7, .9], [.0012, .004, .0012]) * W[:, 0]; X[:, 1] += (np.interp(u, [0, .4, .55, .7, .85, 1], [1040, 1010, 945, 1015, 985, 965]) - X[:, 1]) * .0012 * W[:, 0]
        X[:, 1] += (mx(np.interp(u, [0, .3, .42, .52], [1005, 985, 945, 865]) + re - X[:, 1], 0) - mx(X[:, 1] - np.interp(u, [.38, .6, 1], [1090, 1062, 1045]) + re, 0)) * .08 * W[:, 0]; X[:, 0] += mx(np.interp(u, [0, .3, .40, .5], [-8, -18, -34, -80]) + re - X[:, 0], 0) * .08 * W[:, 0]   # yeyuno arriba y a la izquierda; íleon abajo, a la derecha y en la pelvis
        if it % 1500 == 0 or it == ITE - 1: print('   it', it, 'largo', round(float(np.linalg.norm(np.diff(X, axis=0), axis=1).sum())), 'peor solape', round(float((re[i] + re[j] - np.linalg.norm(X[j] - X[i], axis=1)).max()), 2), 'dentro', round(float(f[W[:, 0] > 0].min()), 1), 'caja', X.min(0).round().tolist(), X.max(0).round().tolist(), 's', round(time.time() - t0), flush=True)
    k, _ = curvas(X)
    l = np.linalg.norm(X[j] - X[i], axis=1); z = (rad[i] + rad[j] - l); kk = (k * rad)[4:-4]; print('   radio de curva / radio del tubo, mínimo', round(float(1 / kk.max()), 2), 'en', X[4 + int(kk.argmax())].round().tolist(), int((kk > .9).sum()), 'puntos < 1,1 | solapes > 1 mm', int((z > 1).sum()), '> 2 mm', int((z > 2).sum()), 'peor', round(float(z.max()), 2))
    K = 11; R0 = spl([(*q, 1) for q in RAIZ_M], 1)[:, :3]; s = np.linspace(0, len(R0) - 1, N); R0 = np.stack([np.interp(s, np.arange(len(R0)), R0[:, q]) for q in range(3)], 1); k = np.linspace(0, 1, K)[None, :, None]; S = R0[:, None] * (1 - k) + X[:, None] * k
    np.savez(g_('asas.npz'), X=S, rad=rad)
PZ, AT, FILO, LIN = {}, {}, set(), {}
def pon(n, V, T, filo=False, **at):
    """pieza n: malla en mm y atributos por vértice (_ax = del punto al eje, _u = lugar a lo largo del tubo)"""
    V, T = np.asarray(V, float), np.asarray(T); m = (T[:, 0] != T[:, 1]) & (T[:, 1] != T[:, 2]) & (T[:, 0] != T[:, 2]); T = T[m]; PZ[n] = (V, T); AT[n] = at; filo and FILO.add(n); print('   ', n, len(T), flush=True)
def guarda(e): np.savez(g_(e + '.npz'), filo_=np.array(sorted(FILO), dtype='U20'), **{k + '.V': v.astype(f32) for k, (v, t) in PZ.items()}, **{k + '.T': t.astype(np.int32) for k, (v, t) in PZ.items()}, **{k + '.' + a: x.astype(f32) for k, d in AT.items() for a, x in d.items()}); json.dump(LIN, open(g_(e + '.json'), 'w'), default=lambda o: o.tolist() if hasattr(o, 'tolist') else float(o)); PZ.clear(); AT.clear(); FILO.clear(); LIN.clear()
uni = lambda v: v / (np.linalg.norm(v, axis=-1, keepdims=True) + 1e-12)
def alisa(A, n):
    A = A.copy()
    for _ in range(n): A[1:-1] = A[1:-1] * .5 + (A[:-2] + A[2:]) * .25
    return A
class Eje:
    """eje de un tubo: puntos, arco y marco (a = hacia el mesenterio, b = tangente × a)"""
    def __init__(s, C, ref, r=None):
        s.C = np.asarray(C, float); s.s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(s.C, axis=0), axis=1))]; s.L = s.s[-1]; s.T = uni(alisa(np.gradient(s.C, s.s, axis=0), 6)); s.k = alisa(np.gradient(s.T, s.s, axis=0), 8); a = np.asarray(ref, float); a = a - s.T * (a * s.T).sum(1, keepdims=True); s.a = uni(alisa(uni(a), 10)); s.r = r
    def en(s, u): i = lambda A: np.stack([np.interp(u, s.s, A[:, q]) for q in range(3)], 1); C, T, a, k = i(s.C), uni(i(s.T)), i(s.a), i(s.k); a = uni(a - T * (a * T).sum(1, keepdims=True)); return C, T, a, np.cross(T, a), k
    def cerca(s, p): return float(s.s[np.linalg.norm(s.C - np.asarray(p, float), axis=1).argmin()])
def anillos(E, u, R, th, mar=.9):
    """R (len(u) × len(th)) → puntos; por dentro de una curva cerrada el radio se recorta para que los anillos no se crucen"""
    C, T, a, b, k = E.en(u); d = np.cos(th)[None, :, None] * a[:, None] + np.sin(th)[None, :, None] * b[:, None]; kd = (k[:, None] * d).sum(2); lim = mar / np.maximum(kd, 1e-6); R = np.where(kd > 1e-3, lim * (1 - np.exp(-(R / lim) - .55 * (R / lim) ** 3)), R) if True else R; return C[:, None] + d * R[:, :, None], -d * R[:, :, None]
def cinta(n, m, giro=1, o=0, cerrada=True):
    i, j = np.meshgrid(np.arange(n - 1), np.arange(m if cerrada else m - 1), indexing='ij'); q = lambda i, j: o + i * m + j % m; T = np.stack([q(i, j), q(i, j + 1), q(i + 1, j + 1), q(i, j), q(i + 1, j + 1), q(i + 1, j)], -1).reshape(-1, 3); return T if giro > 0 else T[:, ::-1]
def carcasa(Vo, Vi, Ao, Ai, uo, ui, L):
    """tubo con pared: cara de fuera, cara de dentro y las dos rodajas de los extremos (con sus propios vértices, para que la arista quede viva)"""
    n, m = Vo.shape[:2]; n2 = Vi.shape[0]; V = [Vo.reshape(-1, 3), Vi.reshape(-1, 3)]; T = [cinta(n, m, 1), cinta(n2, m, -1, n * m)]; o = n * m + n2 * m; A = [Ao.reshape(-1, 3), Ai.reshape(-1, 3)]; U = [np.repeat(uo, m), np.repeat(ui, m)]
    for q, s in ((0, -1), (-1, 1)): V += [Vo[q], Vi[q]]; A += [Ao[q], Ai[q]]; U += [np.full(m, uo[q]), np.full(m, ui[q])]; T.append(cinta(2, m, s, o)); o += 2 * m
    return np.concatenate(V), np.concatenate(T), np.concatenate(A), np.concatenate(U) / L
def orienta(V, T): v = np.einsum('ij,ij->i', V[T[:, 0]], np.cross(V[T[:, 1]], V[T[:, 2]])).sum(); return T if v > 0 else T[:, ::-1]
dG = lambda x, s: np.exp(-(x / s) ** 2)
ang = lambda t, c: np.abs((t - c + math.pi) % (2 * math.pi) - math.pi)
TEN = {'t_mes': 0., 't_lib': -2 * math.pi / 3, 't_ome': 2 * math.pi / 3}
def eje_colon():
    P = colon_(); i = lambda p: int(np.linalg.norm(P[:, :3] - np.array(p, float), axis=1).argmin()); K = [(0, (.4, 0, -.9)), (i((-88, 964, 14)), (.4, 0, -.9)), (i((-86, 1036, 14)), (.6, 0, -.8)), (i((-76, 1095, 25)), (.6, -.3, -.7)), (i((-41, 1091, 54)), (.1, .3, -1)), (i((30, 1080, 59)), (0, .3, -1)), (i((68, 1111, 33)), (-.4, -.1, -.9)), (i((95, 1100, -10)), (-.7, -.2, -.6)), (i((93, 1022, 4)), (-.6, 0, -.8)), (i((86, 970, 14)), (-.7, .2, -.7)), (i((59, 931, 24)), (-.2, .8, -.6)), (i((22, 938, 16)), (0, .3, -1)), (i((-10, 951, -11)), (.5, -.2, -.8)), (i((-17, 922, -40)), (.7, .2, -.7)), (i((2, 892, -57)), (0, 0, -1)), (len(P) - 1, (0, 0, -1))]
    n = np.array([k[0] for k in K]); d = np.array([k[1] for k in K], float); ref = np.stack([np.interp(np.arange(len(P)), n, d[:, q]) for q in range(3)], 1); return Eje(P[:, :3], ref, P[:, 3])
def cortes_colon(E): c = E.cerca; return [0, c((-88, 978, 14)), c((-83, 1080, 15)), c((-58, 1098, 42)), c((68, 1111, 33)), c((95, 1092, -9)), c((89, 988, 10)), c((2, 892, -57)), c((-1, 832, -44)), E.L]
def r_colon(E, u, th, dentro=False):
    """radio de la pared del colon: tres filas de haustras entre las tenias, separadas por pliegues semilunares; el recto y el conducto anal son lisos"""
    K = cortes_colon(E); u = np.asarray(u); R = np.interp(u, E.s, E.r); s = u[:, None]; t = th[None]; sig = np.interp(u, [K[5], K[6], K[7] - 40, K[7] - 5], [1, .85, .6, 0])[:, None]; ini = np.interp(u, [0, 12], [0, 1])[:, None] * sig
    ten = sum(dG(ang(t, c), .30) for c in TEN.values()); o = np.zeros((len(u), len(th))); fil = [(-math.pi / 3, 0.), (math.pi / 3, .36), (math.pi, .68)]
    for c, f in fil:
        w = np.clip(1 - (ang(t, c) / (math.pi / 3)) ** 4, 0, 1); x = s / 25. + f + .16 * np.sin(s / 41 + 5 * f) + .05 * np.sin(s / 13 + 9 * f); q = np.abs(x - np.round(x)) * 2; bol = 1 - (1 - q) ** 3.2; am = .8 + .2 * np.sin(x * 2.4 + f * 9); o = np.maximum(o, 0) + w * (bol * .36 * am - .10)
    r = R[:, None] * (.90 - .10 * ten * ini + (o * (1 - ten * .8)) * ini)
    if dentro:
        pa = np.interp(u, [0, K[5], K[6], K[7], K[8], E.L], [1.5, 1.6, 1.9, 2.2, 3.4, 2.6])[:, None]; r = r - pa
        for y, c in (((-3, 905, -52), 1.6), ((3, 880, -59), -1.6), ((1, 860, -57), 1.6)): r = r - 6.5 * dG(s - E.cerca(y), 2.6) * np.clip(np.cos(t - c) * 1.1 + .25, 0, 1) * (s > K[7] - 12)   # pliegues transversos del recto
        r = r - 1.1 * np.clip((s - K[8]) / 5, 0, 1) * np.clip((E.L - 8 - s) / 5, 0, 1) * (.5 + .5 * np.cos(8 * t)) ** 2   # columnas anales
    x = np.clip(1 - s / 19., 0, 1); return np.maximum(r * np.sqrt(np.maximum(1 - x * x, 1e-4)), .15)
def agujero(V, T, F=None, d=None, ra=7.6, rb=7.2, l=9.):
    """abre en el ciego la boca del íleon; devuelve también de qué vértice hereda cada uno sus datos"""
    from mathutils.kdtree import KDTree
    
    if F is None: _, d, F, _, _ = ileo_()
    q = nrm(np.cross([0, 1, 0] if abs(d[1]) < .8 else [1, 0, 0], d)); y = np.cross(d, q); th = np.arange(40) / 40 * 2 * math.pi; c = np.cos(th)[:, None] * q * ra + np.sin(th)[:, None] * y * rb; P = np.concatenate([F - d * l + c, F + d * l + c, [F - d * l], [F + d * l]]); j = np.arange(40); k = (j + 1) % 40; Q = np.concatenate([cinta(2, 40, 1), np.stack([0 * j + 80, k, j], 1), np.stack([0 * j + 81, 40 + j, 40 + k], 1)]); Q = orienta(P - F, Q); O = []
    _, i, jj = np.unique(V.round(4), axis=0, return_index=True, return_inverse=True); W, S = V[i], jj.ravel()[T]; S = S[(S[:, 0] != S[:, 1]) & (S[:, 1] != S[:, 2]) & (S[:, 0] != S[:, 2])]
    for a, b in ((W, S), (P, Q)): me = bpy.data.meshes.new('t'); me.from_pydata(a.tolist(), [], b.tolist()); me.update(); ob = bpy.data.objects.new('t', me); bpy.context.scene.collection.objects.link(ob); O.append(ob)
    m = O[0].modifiers.new('b', 'BOOLEAN'); m.operation = 'DIFFERENCE'; m.object = O[1]; m.solver = 'EXACT'; ev = O[0].evaluated_get(bpy.context.evaluated_depsgraph_get()); mm = ev.to_mesh(); mm.calc_loop_triangles(); W2 = np.array([v.co[:] for v in mm.vertices]); S2 = np.array([t.vertices[:] for t in mm.loop_triangles]); ev.to_mesh_clear(); [bpy.data.objects.remove(o) for o in O]; print('   boca del íleon: triángulos', len(S), '→', len(S2))
    kd = KDTree(len(V)); [kd.insert(v, n) for n, v in enumerate(V)]; kd.balance(); return W2, S2, np.array([kd.find(v)[1] for v in W2])
lin_ = lambda h: np.array([((int(h[i:i + 2], 16) / 255 + .055) / 1.055) ** 2.4 for i in (1, 3, 5)])
TINTE_R = lin_('#b57a66') / lin_('#e6cbb2')
def v_tubos():
    E = eje_colon(); K = cortes_colon(E); N = ['ciego', 'casc', 'fhep', 'ctra', 'ctrb', 'fesp', 'cdes', 'sigma', 'recto', 'anal']; Kp = [*K[:4], K[3] + (K[4] - K[3]) * 2 / 3, *K[4:]]; m = 72; th = np.arange(m) / m * 2 * math.pi; print('   colon, largo', round(E.L), 'cortes', [round(q) for q in K])
    for n, a, b in zip(N, Kp[:-1], Kp[1:]):
        paso = 1.5; uo = np.linspace(a, b, int((b - a) / paso) + 2); ui = np.linspace(a, b, int((b - a) / 1.7) + 2)
        if n == 'ciego': uo = np.r_[np.linspace(0, 1, 10)[:-1] ** 2 * 10, np.linspace(10, b, int((b - 10) / paso) + 2)]; ui = 1.6 + uo * (b - 1.6) / b
        Vo, Ao = anillos(E, uo, r_colon(E, uo, th), th); Vi, Ai = anillos(E, ui, r_colon(E, ui, th, True), th)
        V, T, A, U = carcasa(Vo, Vi, Ao, Ai, uo, ui, E.L)
        if n == 'ciego': n1, n2 = len(uo), len(ui); T = np.concatenate([cinta(n1, m, 1), cinta(n2, m, -1, n1 * m), cinta(2, m, 1, (n1 + n2 + 2) * m)]); o = len(V); V = np.concatenate([V, [Vo[0].mean(0)], [Vi[0].mean(0)]]); A = np.concatenate([A, np.zeros((2, 3))]); U = np.r_[U, 0, 0]; j = np.arange(m); T = np.concatenate([T, np.stack([0 * j + o, (j + 1) % m, j], 1), np.stack([0 * j + o + 1, n1 * m + j, n1 * m + (j + 1) % m], 1)])
        T = orienta(V, T)
        if n == 'ciego':
            V, T, i = agujero(V, T); A, U = A[i], U[i]
            V, T, i = agujero(V, T, E.C[0], -E.T[0], 2.9, 2.9, 4.); A, U = A[i], U[i]   # orificio del apéndice
        pon(n, V, T, True, _ax=A, _u=U)
    # tenias: cintas de músculo longitudinal; en el recto se abren y forman una capa continua
    for n, c in TEN.items():
        L = {}; K7 = K[7] + 26; u = np.linspace(.6, K7, int(K7 / 1.6)); w = np.interp(u, [0, 25, K[6], K[7] - 60, K[7] - 25, K[7] + 2, K[7] + 12, K7], [3.0, 3.4, 3.6, 4.4, 8., 22., 30., 30.]); M = 13; x = np.linspace(-1, 1, M); R0 = np.interp(u, E.s, E.r); e = (.75 * (1 - x[None] ** 4) * np.interp(u, [0, 8, K7 - 62, K7 - 6, K7], [.5, 1, 1, .3, -.3])[:, None])
        for lado, de in (('o', e + .02), ('i', e * 0 - .5)):
            t = c + x[None] * np.minimum(w / R0, math.pi / 3 - .004)[:, None]; r = np.stack([r_colon(E, u[i:i + 1], t[i])[0] for i in range(len(u))]); C, T_, a, b, k = E.en(u); d = np.cos(t)[:, :, None] * a[:, None] + np.sin(t)[:, :, None] * b[:, None]; kd = (k[:, None] * d).sum(2); lim = .9 / np.maximum(kd, 1e-6); r = np.where(kd > 1e-3, lim * (1 - np.exp(-(r / lim) - .55 * (r / lim) ** 3)), r) + de; L[lado] = C[:, None] + d * r[:, :, None]
        ani = np.concatenate([L['o'], L['i'][:, ::-1]], 1); nn, mm = ani.shape[:2]; V = np.concatenate([ani.reshape(-1, 3), [ani[0].mean(0)], [ani[-1].mean(0)]]); T = cinta(nn, mm, 1); j = np.arange(mm); o = nn * mm; q = (nn - 1) * mm; T = np.concatenate([T, np.stack([0 * j + o, (j + 1) % mm, j], 1), np.stack([0 * j + o + 1, q + j, q + (j + 1) % mm], 1)]); A = E.en(np.repeat(u, mm))[0] - V[:-2]; 
        # color: del blanco de la tenia al del recto, en vetas a lo largo, para que se funda con la capa longitudinal
        f = np.clip((u - (K[7] - 34)) / 46, 0, 1)[:, None]; tt = c + np.r_[x, x[::-1]][None] * np.minimum(w / R0, math.pi / 3 - .004)[:, None]; f = np.clip(f + .8 * f * (1 - f) * (np.sin(tt * 17) * .6 + np.sin(tt * 41 + 1.3) * .4), 0, 1); f = (f * f * (3 - 2 * f)).ravel(); f = np.r_[f, f[0], f[-1]][:, None]; co = 1 - f + f * TINTE_R
        pon(n, V, orienta(V, T), True, co=co, _ax=np.concatenate([A, np.zeros((2, 3))]), _u=np.r_[np.repeat(u, mm), u[0], u[-1]] / E.L)
    # esfínter externo del ano: anillo por fuera del conducto anal
    ue = np.linspace(K[8] + 3, E.L - .5, 22); x = (ue - ue[0]) / (ue[-1] - ue[0]); ri = r_colon(E, ue, th) + .35; gr = 5.6 * np.sqrt(np.clip(1 - (2 * x - 1) ** 6, .02, 1))[:, None] * (1 - .12 * np.cos(2 * th)[None]) + .3 * np.sin(x * 19)[:, None]; Vo, Ao = anillos(E, ue, ri + gr, th, 9); Vi, Ai = anillos(E, ue, ri, th, 9); V, T, A, U = carcasa(Vo, Vi, Ao, Ai, ue, ue, E.L); pon('esfex', V, orienta(V, T), True)
    LIN['colon'] = E.C[::6]; LIN['k_colon'] = [k / E.L for k in K]
    # ── delgado: duodeno + asas ──
    Z = np.load(g_('asas.npz')); X, rad = Z['X'], Z['rad']; Cg = alisa(X[:, -1], 4); D = duo_(); u = np.linspace(0, 1, len(D)); des = np.abs(D[:, 2]) * 0
    Pd = np.array([-20., 1096, 26]); refd = uni(Pd - D[:, :3]); rg = uni(alisa(X[:, -2] - Cg, 3)); C = np.concatenate([D[:-6, :3], Cg[1:]]); ref = np.concatenate([refd[:-6], rg[1:]]); R = np.concatenate([D[:-6, 3], rad[1:]]); s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(C, axis=0), axis=1))]; n = int(s[-1] / 1.5); q = np.linspace(0, s[-1], n); I = lambda A: np.stack([np.interp(q, s, A[:, j]) for j in range(A.shape[1])], 1); C, ref, R = alisa(I(C), 8), uni(alisa(I(ref), 10)), alisa(I(R[:, None]), 20)[:, 0]
    # el final del íleon entra 2,5 mm más, hasta la base de la válvula: el ciego es curvo y si no queda una rendija por detrás
    di = -ileo_()[1]; C = np.concatenate([C, [C[-1] + di * 1.25, C[-1] + di * 2.5]]); ref = np.concatenate([ref, ref[-1:], ref[-1:]]); R = np.r_[R, R[-1], R[-1]]
    # el marco gira poco a poco: se mide el giro hacia el mesenterio sobre un marco sin torsión y se suaviza (si no, la pared sale retorcida como un trapo)
    E = Eje(C, ref, R); T_ = E.T; p = [nrm(np.cross(T_[0], [.31, .52, .79]))]
    for t in T_[1:]: v = p[-1] - t * p[-1].dot(t); p.append(nrm(v))
    p = np.array(p); q_ = np.cross(T_, p); rr = uni(ref - T_ * (ref * T_).sum(1, keepdims=True)); g_i = np.unwrap(np.arctan2((rr * q_).sum(1), (rr * p).sum(1))); g_s = np.stack([alisa(g_i[:, None], 9000)[:, 0]], 1); E.a = p * np.cos(g_s) + q_ * np.sin(g_s); ref = E.a; print('   giro máximo de la pared del delgado, °/mm', round(float(np.degrees(np.abs(np.diff(g_s[:, 0])).max()) / 1.5), 2))
    c = E.cerca; g0 = c(DUO[-1][:3]) + 6; Lg = E.L - g0; KD = [0, c((-46, 1124, 22)), c((-46, 1062, 24)), c((-2, 1059.5, 40.5)), c((20, 1086, 41)), g0, g0 + .4 * Lg, E.L - 160, E.L]; ND = ['d1', 'd2', 'd3', 'd4', 'adj', 'yey', 'ile', 'ilet']; print('   delgado, largo', round(E.L), 'cortes', [round(k) for k in KD]); r_ = np.random.default_rng(3); m = 28; th = np.arange(m) / m * 2 * math.pi
    plg = []; y = 22.
    while y < E.L - 30: f = (y - g0) / Lg; y += np.interp(f, [0, .4, .8, 1], [5.2, 6.4, 9.5, 13]) * r_.uniform(.8, 1.2); plg.append((y, np.interp(f, [-.1, 0, .35, .6, .85, 1], [2.6, 3.9, 3.3, 1.8, .9, 0]) * r_.uniform(.8, 1.1), r_.uniform(0, 6.28)))
    plg = np.array(plg)
    def r_del(u, th, dentro):
        s = u[:, None]; r = np.interp(u, E.s, E.r)[:, None] * (1 + .04 * np.sin(s / 31 + 1.5 * np.sin(s / 83)) + .045 * np.sin(s / 5.2 + 2 * np.sin(s / 37)) + .012 * np.sin(s / 3.1 + th[None] * 2)) * (1 - .05 * np.clip((s - E.L + 14) / 14, 0, 1)) * np.ones(len(th))[None]
        if not dentro: return r
        r = r - np.interp(u, [0, g0, g0 + .4 * Lg, E.L], [1.7, 1.6, 1.4, 1.2])[:, None]; j = np.searchsorted(plg[:, 0], u)
        for d in (-1, 0): k = np.clip(j + d, 0, len(plg) - 1); r = r - plg[k, 1][:, None] * dG(u - plg[k, 0], .95)[:, None] * (.18 + .82 * np.clip(.62 + .8 * np.cos(th[None] - plg[k, 2][:, None]), 0, 1))
        return np.maximum(r, 2.)
    for n, a, b in zip(ND, KD[:-1], KD[1:]):
        uo = np.linspace(a, b, int((b - a) / 2.3) + 2); p = plg[(plg[:, 0] > a + 2.4) & (plg[:, 0] < b - 2.4), 0]; ui = np.unique(np.r_[a, b, p, p - .75, p + .75, p - 1.9, p + 1.9].round(3)); ui = ui[(ui >= a) & (ui <= b)]
        Vo, Ao = anillos(E, uo, r_del(uo, th, False), th); Vi, Ai = anillos(E, ui, r_del(ui, th, True), th); V, T, A, U = carcasa(Vo, Vi, Ao, Ai, uo, ui, E.L); pon(n, V, orienta(V, T), True, _ax=A, _u=U)
    LIN['delgado'] = E.C[::4]; LIN['k_delgado'] = [k / E.L for k in KD]; np.savez(g_('ejes.npz'), dC=E.C, dr=E.r, da=E.a, dK=np.array(KD), cC=eje_colon().C, ca=eje_colon().a, cr=eje_colon().r, cK=np.array(K))
    # ── apéndice: sale del fondo del ciego, donde se juntan las tenias ──
    Ec = eje_colon(); p0 = Ec.C[0]; d0 = -Ec.T[0]; P = spl([(*(p0 + d0 * -1.6), 3.6), (*(p0 + d0 * 6), 3.4), (*(p0 + [5.7, -19.2, -2.7]), 3.2), (*(p0 + [17.5, -30.3, -5.4]), 3.2), (*(p0 + [27.4, -46.2, -2]), 3.3), (*(p0 + [38.8, -63.3, -10.9]), 3.4)], 1.); Ea = Eje(P[:, :3], np.tile([0., 1, .2], (len(P), 1)), P[:, 3]); m = 24; th = np.arange(m) / m * 2 * math.pi; ua = np.linspace(0, Ea.L, 90); cap_ = lambda u, r, f: r * np.sqrt(np.clip(1 - np.clip((u - (f - r)) / r, 0, 1) ** 2, 1e-3, 1)); ro = cap_(ua, np.interp(ua, Ea.s, Ea.r), Ea.L)[:, None] * (1 + .03 * np.sin(ua / 3)[:, None] + 0 * th[None]); Vo, _ = anillos(Ea, ua, ro, th); ub = np.linspace(0, Ea.L - 2.2, 80); Vi, _ = anillos(Ea, ub, cap_(ub, np.interp(ub, [0, 3, 10], [2.3, 1.9, 1.25]), Ea.L - 2.2)[:, None] * (1 + .1 * np.sin(3 * th)[None]), th)
    V, T, A, U = carcasa(Vo, Vi, Vo * 0, Vi * 0, ua, ub, Ea.L); n1, n2 = len(ua), len(ub); T = np.concatenate([cinta(n1, m, 1), cinta(n2, m, -1, n1 * m), cinta(2, m, -1, (n1 + n2) * m)]); o = len(V); j = np.arange(m); q = (n1 - 1) * m; q2 = (n1 + n2 - 1) * m; V = np.concatenate([V, [Vo[-1].mean(0)], [Vi[-1].mean(0)]]); T = np.concatenate([T, np.stack([0 * j + o, q + j, q + (j + 1) % m], 1), np.stack([0 * j + o + 1, q2 + (j + 1) % m, q2 + j], 1)]); pon('apen', V, orienta(V, T), True); LIN['apen'] = Ea.C[::4]; np.savez(g_('apen.npz'), C=Ea.C)
    guarda('tubos')
def vaso(P, paso=1.6, m=10):
    """tubo macizo y liso por los puntos (x, y, z, r), con las puntas redondeadas"""
    P = remuestra(np.asarray(P, float), paso); P[:, 3] = alisa(P[:, 3:4], 4)[:, 0]; C = alisa(P[:, :3], 3); n = len(C); s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(C, axis=0), axis=1))]; T = uni(np.gradient(C, s, axis=0)); a = nrm(np.cross(T[0], [.31, .52, .79])); A = [a]
    for t in T[1:]: a = nrm(a - t * a.dot(t)); A.append(a)
    A = np.array(A); B = np.cross(T, A); r = P[:, 3]; f = [(-.85, .5), (-.5, .85)]; C = np.concatenate([[C[0] + T[0] * r[0] * q for q, _ in f], C, [C[-1] - T[-1] * r[-1] * q for q, _ in f[::-1]]]); A = np.concatenate([A[:1]] * 2 + [A] + [A[-1:]] * 2); B = np.concatenate([B[:1]] * 2 + [B] + [B[-1:]] * 2); r = np.r_[r[0] * .5, r[0] * .85, r, r[-1] * .85, r[-1] * .5]
    th = np.arange(m) / m * 2 * math.pi; V = C[:, None] + r[:, None, None] * (np.cos(th)[None, :, None] * A[:, None] + np.sin(th)[None, :, None] * B[:, None]); n = len(C); o = n * m; j = np.arange(m); q = (n - 1) * m
    return np.concatenate([V.reshape(-1, 3), [C[0] - T[0] * 0], [C[-1]]]), np.concatenate([cinta(n, m, 1), np.stack([0 * j + o, (j + 1) % m, j], 1), np.stack([0 * j + o + 1, q + j, q + (j + 1) % m], 1)])
EN_HOJA = {'a_yi', 'a_arc', 'a_rec', 'a_rcol', 'v_yi', 'a_ape'}
def todo_():
    if 't' not in _eje: _eje['t'] = obstaculo(True, 'duro')
    return _eje['t']
def fuera1(p, h=2.2):
    """un punto suelto, fuera de los órganos"""
    G, F = todo_(); p = np.array(p, float)[:3][None]
    for _ in range(40):
        d = h - float(muestra(F, G, p)[0])
        if d < .05: break
        p = p + uni(grad(F, G, p, 2.) + np.array([0, 0, .6])) * d * .7
    return p[0]
def asas_():
    """lo de atrás más las asas ya colocadas: los vasos que pasan por detrás se terminan de apartar de ellas"""
    if 'as' not in _eje: G, F = todo_(); Z = np.load(g_('ejes.npz')); k = int(Z['dK'][4] / 1.5); _eje['as'] = (G, mn(F, campo_eje(G, np.c_[Z['dC'], Z['dr']][k::3])).astype(f32))
    return _eje['as']
def vasos_(n, L, **k):
    if n not in EN_HOJA: G, F = todo_(); f = (14, 0) if n in ('ams', 'ami') else (9, 9); L = [aparta(remuestra(np.asarray(q, float), 1.), F, G, .5, fijo=f, suave=9, sesgo=(0, 0, .6)) for q in L]
    elif n == 'a_rcol': G, F = base_('duro'); L = [aparta(q, F, G, .3, suave=2, tope=9, sesgo=(0, 0, .5)) for q in L]
    vasos0(n, L, **k)
def vasos0(n, L, **k): V, T = junta([vaso(q, **k) for q in L]); LIN.setdefault('vasos', {})[n] = [np.asarray(q)[:, :3].round(1).tolist() for q in L] if len(L) < 40 else [np.asarray(q)[:, :3].round(1).tolist() for q in L[::3]]; pon(n, V, orienta(V, T))
class Hoja:
    """el mesenterio como función: (u a lo largo, v de la raíz al intestino) → punto"""
    def __init__(s, X, rad):
        N, K = X.shape[:2]; s.X = X; s.N, s.K = N, K; s.rad = rad
    def en(s, u, v):
        u, v = np.broadcast_arrays(np.asarray(u, float), np.asarray(v, float)); a = np.clip(u, 0, 1) * (s.N - 1); b = np.clip(v, 0, 1) * (s.K - 1); i = np.minimum(a.astype(int), s.N - 2); j = np.minimum(b.astype(int), s.K - 2); p, q = (a - i)[..., None], (b - j)[..., None]; return s.X[i, j] * (1 - p) * (1 - q) + s.X[i + 1, j] * p * (1 - q) + s.X[i, j + 1] * (1 - p) * q + s.X[i + 1, j + 1] * p * q
def hoja_mes():
    """lámina de la raíz a la pared del intestino: se tensa como una tela y se aparta de las asas que no son la suya"""
    f = g_('hoja.npz')
    if os.path.exists(f) and os.path.getmtime(f) > os.path.getmtime(g_('asas.npz')): Z = np.load(f); return Hoja(Z['X'], Z['rad'])
    Z = np.load(g_('ejes.npz')); k0, k1 = Z['dK'][5], Z['dK'][-1]; C, R = Z['dC'], Z['dr']; s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(C, axis=0), axis=1))]; N, K = 900, 15; u = np.linspace(k0, k1 - 6.5, N); I = lambda A: np.stack([np.interp(u, s, A[:, q]) for q in range(3)], 1); P = I(C); r = np.interp(u, s, R); R0 = spl([(*q, 1) for q in RAIZ_M], 1)[:, :3]; w = np.linspace(0, len(R0) - 1, N); R0 = alisa(np.stack([np.interp(w, np.arange(len(R0)), R0[:, q]) for q in range(3)], 1), 5)
    a = uni(R0 - P); borde = P + a * (r - .9)[:, None]; k = np.linspace(0, 1, K)[None, :, None]; X = R0[:, None] * (1 - k) + borde[:, None] * k; paso = 2
    Cs, rs, us = P[::paso], r[::paso], np.arange(0, N, paso); L_ = u[1] - u[0]
    for it in range(1100):
        Y = X[1:-1, 1:-1]; Y += ((X[1:-1, 2:] + X[1:-1, :-2]) * .4 + (X[2:, 1:-1] + X[:-2, 1:-1]) * .1 - Y) * .35
        if it % 2 == 0:
            Q = X[:, 1:-1].reshape(-1, 3); iu = np.repeat(np.arange(N), K - 2); D = np.zeros_like(Q)
            for c in range(0, len(Q), 1500):
                q = Q[c:c + 1500]; d = np.linalg.norm(q[:, None] - Cs[None], axis=2) - rs[None] - 1.; d[np.abs(iu[c:c + 1500, None] - us[None]) * L_ < 26] = 9; j = d.argmin(1); m = d[np.arange(len(q)), j]; v = uni(q - Cs[j]); D[c:c + 1500] = v * np.maximum(-m, 0)[:, None]
            X[:, 1:-1] = (Q + D * 1.0).reshape(N, K - 2, 3)
            if it in (0, 1098): print('   hoja dentro de asas ajenas, puntos', int((np.linalg.norm(D, axis=1) > .5).sum()), 'de', len(Q), 'hondo', round(float(np.linalg.norm(D, axis=1).max()), 1), flush=True)
        # el borde gira alrededor del tubo hacia donde llega la tela
        a = uni(uni(X[:, -2] - P) + a * 1.5); a = uni(alisa(a, 2)); X[:, -1] = P + a * (r - .9)[:, None]
    np.savez(f, X=X, rad=r); return Hoja(X, r)
def lamina_(X, esp, cierre=True):
    """red de puntos (N × K) → lámina cerrada de grosor esp (número o N × K)"""
    N, K = X.shape[:2]; n = uni(np.cross(np.gradient(X, axis=0), np.gradient(X, axis=1))); 
    for _ in range(3): n[1:-1] = n[1:-1] * .5 + (n[2:] + n[:-2]) * .25; n = uni(n)
    e = (np.zeros((N, K)) + esp)[:, :, None] / 2; A, B = X + n * e, X - n * e; V = np.concatenate([A.reshape(-1, 3), B.reshape(-1, 3)]); T = [cinta(N, K, 1, 0, False), cinta(N, K, -1, N * K, False)]; q = lambda i, j: i * K + j; o = N * K
    def cose(l, g): g = not g; l = np.asarray(l); a, b = l[:-1], l[1:]; t = np.concatenate([np.stack([a, b, b + o], 1), np.stack([a, b + o, a + o], 1)]); T.append(t if g else t[:, ::-1])
    i, j = np.arange(N), np.arange(K); cose(q(i, 0), False); cose(q(i, K - 1), True); cose(q(0, j), True); cose(q(N - 1, j), False); T = np.concatenate(T); return V, T
def v_vasos():
    H = hoja_mes(); r_ = np.random.default_rng(8); N = H.N; Lm = 1.0
    # tronco de la arteria mesentérica superior: sale de la aorta, pasa por delante de la porción horizontal del duodeno y baja por la raíz del mesenterio
    ao = np.array([5., 1128, 30]); tr = np.concatenate([[(5.5, 1129, 27, 3.3), (5, 1121, 37, 3.3), (3, 1108, 47, 3.2), (1, 1092, 53, 3.1), (0, 1074, 57, 3.)], [(*(H.en(u, .012) + [0, 0, 1.]), np.interp(u, [.2, 1], [2.9, 1.3])) for u in np.linspace(.26, .97, 16)]]); TR_ = curva(tr, 8); G_, F_ = todo_(); TR_ = remuestra(TR_, 1.); TR_[:, :3] = alisa(TR_[:, :3], 60); TR_ = aparta(TR_, F_, G_, .5, fijo=(14, 0), suave=20, sesgo=(0, 0, .6)); TR_[:, :3] = alisa(TR_[:, :3], 20); TR_ = aparta(TR_, asas_()[1], G_, .3, fijo=(14, 0), suave=10, sesgo=(0, 0, -.3), tope=5); vasos_('ams', [TR_], m=16)
    en_tr = lambda p: TR_[np.linalg.norm(TR_[:, :3] - p, axis=1).argmin()]
    # ramas yeyunales e ileales con sus arcadas: 1-2 en el yeyuno y más hacia el íleon; de la última salen los vasos rectos, largos en el yeyuno y cortos en el íleon (Gray para estudiantes, p. 349-350)
    nr = 17; cu = np.linspace(.03, .985, nr); ram, arc, rec, vram = [], [], [], []
    P4 = lambda u, v, r, d=0.: [(*q, r) for q in H.en(u, v) + d]
    niv = lambda u: ([.60, .72] if u < .22 else [.58, .73] if u < .4 else [.52, .68, .81] if u < .7 else [.46, .62, .75, .86])
    for i, u in enumerate(cu):
        n = niv(u); o = en_tr(H.en(u, 0.)); k = np.linspace(.04, n[0], 14); ram.append([(*o[:3], 1.5), *P4(u + 0 * k, k, 1.15)])
        vk = np.linspace(.05, n[0], 14); vram.append(P4(np.clip(u + .0045, 0, 1) + 0 * vk, vk, 1.35, 0.))
    du = cu[1] - cu[0]; ult = []
    for i in range(nr - 1):
        a, b = cu[i], cu[i + 1]; n = niv((a + b) / 2); t = np.linspace(0, 1, 22); arc.append(P4(a + (b - a) * t, n[0] + (n[1] - n[0]) * .55 * np.sin(math.pi * t) ** .8, .95)); prev, k = n[0] + (n[1] - n[0]) * .5, 2
        for q, v in enumerate(n[1:], 1):
            c = 2 ** q; e = np.linspace(a, b, c + 1)
            for x, y in zip(e[:-1], e[1:]):
                t = np.linspace(0, 1, 14); arc.append(P4(x + (y - x) * t, v + .03 * np.sin(math.pi * t), .8 - .08 * q))
            for x in e[1:-1] if q > 0 else []: vv = np.linspace(prev - .04 * abs(math.sin(q)), v, 6); arc.append(P4(x + 0 * vv, vv, .8 - .06 * q))
            prev = v
    s = .012
    while s < .988:
        n = niv(s); v = np.linspace(n[-1] + .012, .995, 8); rec.append(P4(s + .002 * np.sin(np.linspace(0, 3, 8) + s * 99), v, np.interp(s, [0, 1], [.68, .6]))); s += np.interp(s, [0, 1], [.0052, .0066]) * r_.uniform(.85, 1.15)
    vasos_('a_yi', ram, m=10); vasos_('a_arc', arc, m=8); vasos_('a_rec', rec, m=6); print('   ramas', nr, 'arcos', len(arc), 'rectos', len(rec))
    # ── colon: arteria marginal a lo largo del borde mesentérico y arterias rectas ──
    E = eje_colon(); K = cortes_colon(E); R = lambda u: np.interp(u, E.s, E.r); mg = lambda u, x=5.5, g=0.: (lambda q: q[0] + (np.cos(g) * q[2] + np.sin(g) * q[3]) * (R(u) + x)[:, None])(E.en(np.atleast_1d(np.asarray(u, float)))); M = lambda p: E.cerca(p)
    um, CM = marg_(); marg = np.c_[CM, np.full(len(CM), 1.05)]; cm = lambda u: np.array([np.interp(u, um, CM[:, q]) for q in range(3)]); vasos_('a_mar', [marg[um < cortes_colon(eje_colon())[7] - 128]], m=10)
    rc = []; s = 50.; g = 1
    while s < K[7] - 130:
        p = cm(s); C, T, a, b, _ = E.en([s]); w = g * .62; q = [anillos(E, np.array([s]), r_colon(E, [s], np.array([x])) + e, np.array([x]))[0][0, 0] for x, e in ((w * .45, 1.4), (w * .8, .5), (w * 1.15, .35), (w * 1.6, .1))]; rc.append(curva([(*p, .6), *[(*x, .5 - .06 * i) for i, x in enumerate(q)]], 5)); s += r_.uniform(8, 11); g = -g
    vasos_('a_rcol', rc, m=6)
    c = lambda *P: curva(P, 9); w4 = lambda p, r: (*fuera1(p), r); T0 = lambda y: en_tr(np.array([0, y, 50.]))[:3]
    med0 = T0(1098); mb = (-4, 1093, 57 - 8); mR, mL = cm(M((-34, 1088, 56))), cm(M((38, 1085, 55))); bif = np.array([-3, 1099, 47.]); vasos_('a_med', [c(w4(med0, 1.6), w4((med0 + bif) / 2 + [-2, 1, 0], 1.5), w4(bif, 1.45)), c(w4(bif, 1.3), w4((bif + mR) / 2 + [0, 2, -1], 1.2), w4(mR, 1.05)), c(w4(bif, 1.3), w4((bif + mL) / 2 + [0, 3, -1], 1.2), w4(mL, 1.05))], m=10)
    ap = np.load(g_('apen.npz'))['C']
    for n, L in retro_().items():
        L = [q.copy() for q in L]
        if n in ('a_cder', 'a_ilc'): k = min(30, len(L[0]) // 2); d = en_tr(L[0][0, :3])[:3] - L[0][0, :3]; L[0][:k, :3] += d * (1 - np.arange(k) / k)[:, None] ** 2
        G, F = asas_(); L = [aparta(q, F, G, .4, it=90, fijo=(9, 9), suave=8, sesgo=(0, 0, -.5), tope=7) for q in L]
        if n == 'a_ilc': ILC = L
        vasos0(n, L, m={'ami': 14, 'v_mi': 12}.get(n, 10))
    I_ = retro_()['ami'][0]
    # apendicular: nace de la ileocólica, pasa por detrás del íleon y corre entera por el borde libre del mesoapéndice hasta la punta, con ramitas hacia el apéndice
    X, esp, nn, nap = mapen_(); N, Kt = X.shape[:2]; bl = X[:, -1] * .75 + X[:, -2] * .25; f = np.linspace(0, 1, N); q0 = ILC[2]; q0 = q0[np.linalg.norm(q0[:, :3] - bl[0], axis=1).argmin(), :3]; ini = curva([(*q0, 1.), (*(q0 * .5 + bl[0] * .5 + [0, 1.5, -1]), 1.), (*bl[2], 1.), (*bl[8], 1.)], 8)[:-1]; aa = [np.concatenate([ini, np.c_[bl[8:-1:2], np.interp(f[8:-1:2], [0, .5, 1], [1., .85, .55])]])]
    for i in np.linspace(nap + 4, N - 26, 7).astype(int): k = np.arange(Kt - 1, -1, -1); ii = np.clip(i + (Kt - 1 - k) * .5, 0, N - 1).astype(int); aa.append(np.c_[X[ii, k] + nn[ii, k] * (esp[ii, k] * .5 + .05)[:, None] * np.clip((Kt - 1 - k) / 3, 0, 1)[:, None], np.linspace(.5, .32, Kt)])
    vasos0('a_ape', aa, m=8)
    # rectal superior: se parte en dos y baja por la cara posterolateral del recto, pegada a la pared
    pr = lambda y, t, e: anillos(E, np.array([M((2, y, -57))]), r_colon(E, [M((2, y, -57))], np.array([t])) + e, np.array([t]))[0][0, 0]
    ra = []
    for g in (-1, 1): q = [pr(y, g * t, e) for y, t, e in ((900, .35, 1.3), (888, .75, .9), (874, 1.05, .7), (860, 1.25, .45), (846, 1.35, .1))]; ra.append(c((*I_[-1, :3], 1.4), *[(*p, r) for p, r in zip(q, (1.25, 1.1, .95, .75, .5))]))
    vasos0('a_rsup', ra, m=10)
    # ── venas: van al lado de las arterias; la mesentérica superior, a la derecha de la arteria; con la esplénica forma la porta ──
    Q = TR_[(TR_[:, 1] < 1112)][::9]; VMS = np.array([(*(q[:3] + [np.interp(q[1], [1020, 1080], [-5.4, -8.]), np.interp(q[1], [1020, 1080], [-4.5, -1.5]), -.5]), np.interp(q[1], [960, 1060, 1110], [1.8, 3.5, 4.2])) for q in Q]); VMS = np.concatenate([[(-6, 1122, 38, 4.6)], VMS]); vasos_('v_ms', [curva(VMS, 5)], m=16)
    conf = np.array([-6., 1122, 38]); vasos_('v_por', [c(w4(conf + [1, -2, 0], 4.8), w4((-9, 1136, 33), 4.9), w4((-13, 1152, 29), 4.8), w4((-17, 1166, 26), 4.4))], m=16); vasos_('v_esp', [c(w4(conf, 4.0), w4((10, 1126, 24), 3.6), w4((30, 1133, 14), 3.4), w4((52, 1142, 2), 3.1), w4((72, 1150, -14), 2.8))], m=14)
    vasos_('v_yi', [[(*(VMS[np.linalg.norm(VMS[:, :3] - np.array(q[0][:3]), axis=1).argmin(), :3]), 1.3), *q] for q in vram], m=10)
    LIN['tronco'] = TR_[::4, :3]; LIN['raiz'] = RAIZ_M; guarda('vasos')
def ruled(E, s0, s1, raiz, n, k=16, esp=1.3, cae=0., g=0.):
    """hoja de peritoneo entre una raíz y el borde del colon → red de puntos y grosor"""
    raiz = [tuple(fuera1(q, 1.6)) for q in raiz]; s = np.linspace(s0, s1, n); C, T_, a, b, _ = E.en(s); d = np.cos(g) * a + np.sin(g) * b; r = np.stack([r_colon(E, s[i:i + 1], np.array([g]))[0] for i in range(n)]); P = C + d * (r - .7); q = spl([(*x, 1) for x in raiz], .5)[:, :3]; w = np.linspace(0, len(q) - 1, n); q = np.stack([np.interp(w, np.arange(len(q)), q[:, j]) for j in range(3)], 1); t = np.linspace(0, 1, k)[None, :, None]; X = q[:, None] * (1 - t) + P[:, None] * t; X = X + np.array([0, cae, 0]) * np.sin(np.pi * t); G, F = base_('duro')
    for _ in range(30):
        Y = X[:, :-1].reshape(-1, 3); h = np.maximum(1.4 - muestra(F, G, Y), 0)[:, None]; X[:, :-1] = (Y + uni(grad(F, G, Y, 2.) + np.array([0, 0, .5])) * h * .6).reshape(n, k - 1, 3)
        for _ in range(3): X[1:-1, 1:-1] = X[1:-1, 1:-1] * .6 + (X[2:, 1:-1] + X[:-2, 1:-1] + X[1:-1, 2:] + X[1:-1, :-2]) * .1
    X[:, 0] = alisa(X[:, 0], 8)
    for _ in range(60): X[1:-1, 1:-1] = X[1:-1, 1:-1] * .4 + (X[2:, 1:-1] + X[:-2, 1:-1] + X[1:-1, 2:] + X[1:-1, :-2]) * .15
    return X, esp
def mcs_(): E = eje_colon(); return ruled(E, E.cerca((84, 966, 15)), E.cerca((-6, 906, -52)), [(66, 975, 0), (50, 985, -4), (36, 994, 4), (28, 984, 2), (20, 966, -12), (12, 944, -34), (5, 912, -70)], 170, 16, 1.5, 0.)
def borde_ap(A):
    """borde libre del mesoapéndice a lo largo del apéndice: a 8 mm del eje en la base y a 4,5 en la punta, por donde dejan sitio las asas (programación dinámica sobre el ángulo)"""
    G, F = asas_(); n = len(A); T = uni(alisa(np.gradient(A, axis=0), 6)); a = [nrm(np.cross(T[0], [.3, .5, .8]))]
    for t in T[1:]: a.append(nrm(a[-1] - t * a[-1].dot(t)))
    a = np.array(a); b = np.cross(T, a); th = np.arange(48) / 48 * 2 * math.pi; ro = np.interp(np.arange(n) / (n - 1), [0, .3, 1], [8, 6.2, 4.6]); P = A[:, None] + ro[:, None, None] * (np.cos(th)[None, :, None] * a[:, None] + np.sin(th)[None, :, None] * b[:, None]); c = np.maximum(1.2 - muestra(F, G, P.reshape(-1, 3)), 0).reshape(n, 48) ** 1.5 + .25 * (1 - uni(P - A[:, None]) @ nrm(np.array([.8, .5, .3]))); c = c + (.6 * np.linalg.norm(P - np.array([-65., 913, 5]), axis=2) * np.clip(1 - np.arange(n) / 14, 0, 1)[:, None])   # empieza donde acaba el tramo del ciego, sin retorcerse
    dt = np.abs((th[:, None] - th[None] + math.pi) % (2 * math.pi) - math.pi); pe = 14 * dt ** 2 * 3; J = c[0]; B = []
    for k in range(1, n): m = J[None] + pe; B.append(m.argmin(1)); J = m.min(1) + c[k]
    i = [int(J.argmin())]
    for q in B[::-1]: i.append(int(q[i[-1]]))
    i = i[::-1]; R = P[np.arange(n), i]; print('   borde del mesoapéndice, sitio mínimo', round(float(muestra(F, G, R).min()), 1)); return alisa(R, 6)
def mapen_():
    """mesoapéndice: pliegue que nace del final del mesenterio, por encima y por detrás del íleon terminal, sigue la cara posterointerna del ciego y el apéndice y se estrecha hasta la punta (Gray, fig. 4.78) → red (de arriba a la punta × del apéndice al borde libre)"""
    if 'map' in _eje: return _eje['map']
    ap = np.load(g_('apen.npz'))['C']; N, Kt = 190, 18; Ec = eje_colon(); s0 = Ec.cerca((-88, 950, 14)); c0, _, a0, b0, _ = Ec.en([s0]); v0 = np.array([-60., 950, -2]) - c0[0]; t0 = math.atan2(v0 @ b0[0], v0 @ a0[0]); um = np.linspace(s0, 3.5, 8); mer = np.array([anillos(Ec, np.array([x]), r_colon(Ec, [x], np.array([t0])) - .3, np.array([t0]))[0][0, 0] for x in um])   # meridiano del ciego hasta el fondo
    Lt = spl([(-62, 979.5, 8, 1), (-64, 971.5, -.5, 1), *[(*q, 1) for q in mer], *[(*q, 1) for q in ap[7:-3:6]], (*ap[-3], 1)], .5)[:, :3]; w = np.linspace(0, len(Lt) - 1, N); Lt = np.stack([np.interp(w, np.arange(len(Lt)), Lt[:, j]) for j in range(3)], 1); Lt = alisa(Lt, 6); f = np.linspace(0, 1, N); O = spl([(-45, 979.5, 8, 1), (-45, 967, -1.5, 1), (-48.5, 952, 0, 1), (-55.5, 938, 1, 1), (-61.5, 926, 2.8, 1), *[(*q, 1) for q in borde_ap(ap[9:-2])[5::6]], (*(ap[-3] + [.8, 1.5, 0]), 1)], .5)[:, :3]; O = alisa(O, 120); ic = np.maximum.accumulate(np.linalg.norm(Lt[:, None] - O[None], axis=2).argmin(1)).astype(float); ic[0] = 0; ic[-1] = len(O) - 1; ic = np.maximum.accumulate(alisa(ic[:, None], 150)[:, 0]); O = np.stack([np.interp(ic, np.arange(len(O)), O[:, j]) for j in range(3)], 1); t = np.linspace(0, 1, Kt); X = Lt[:, None] * (1 - t[None, :, None]) + O[:, None] * t[None, :, None]; W = np.linalg.norm(O - Lt, axis=1); G, F = asas_(); nap = int(np.argmin(np.linalg.norm(Lt - ap[9], axis=1))); ncg = int(np.argmin(np.linalg.norm(Lt - mer[0], axis=1)))
    for _ in range(80):
        Y = X.reshape(-1, 3); mar = np.full((N, Kt), 1.1); mar[:, 0] = .3; fijo = np.ones((N, Kt)); fijo[ncg:, 0] = 0; h = np.maximum(mar.ravel() - muestra(F, G, Y), 0) * fijo.ravel(); X = (Y + uni(grad(F, G, Y, 2.) + np.array([0, 0, -.35])) * h[:, None] * .6).reshape(N, Kt, 3)
        X[1:-1, 1:-1] = X[1:-1, 1:-1] * .5 + (X[2:, 1:-1] + X[:-2, 1:-1] + X[1:-1, 2:] + X[1:-1, :-2]) * .125; X[1:-1, -1] = X[1:-1, -1] * .6 + (X[2:, -1] + X[:-2, -1]) * .2; X[1:ncg, 0] = X[1:ncg, 0] * .6 + (X[2:ncg + 1, 0] + X[:ncg - 1, 0]) * .2
    for _ in range(60): X[1:-1, 1:-1] = X[1:-1, 1:-1] * .4 + (X[2:, 1:-1] + X[:-2, 1:-1] + X[1:-1, 2:] + X[1:-1, :-2]) * .15; X[1:-1, -1] = X[1:-1, -1] * .5 + (X[2:, -1] + X[:-2, -1]) * .25
    h0 = np.clip((ncg + 6 - np.arange(N)) / 12, 0, 1)[:, None]
    for _ in range(25): Y = X.reshape(-1, 3); X = X + (uni(grad(F, G, Y, 2.)) * np.maximum(2.4 - muestra(F, G, Y), 0)[:, None] * .5).reshape(N, Kt, 3) * h0[:, :, None]; X[1:-1, 1:-1] = X[1:-1, 1:-1] * .6 + (X[2:, 1:-1] + X[:-2, 1:-1] + X[1:-1, 2:] + X[1:-1, :-2]) * .1
    # el alisado puede rozar las asas: se aparta de ellas midiendo contra su eje y su radio (el borde libre, algo más, por la arteria)
    De = np.load(g_('ejes.npz')); gc, gr = De['dC'][::2], De['dr'][::2]; mar = np.linspace(.9, 1.7, Kt)[None] * np.ones((N, 1))
    for _ in range(40):
        d = X[ncg:, 1:, None] - gc; l = np.linalg.norm(d, axis=3); m = l - gr; k = m.argmin(2)[..., None]; g = np.take_along_axis(m, k, 2)[..., 0]; u = np.take_along_axis(d, k[..., None], 2)[:, :, 0] / np.take_along_axis(l, k, 2)
        X[ncg:, 1:] += u * np.maximum(mar[ncg:, 1:] - g, 0)[..., None] * .5; X[ncg + 1:-1, 1:-1] = X[ncg + 1:-1, 1:-1] * .92 + (X[ncg + 2:, 1:-1] + X[ncg:-2, 1:-1] + X[ncg + 1:-1, 2:] + X[ncg + 1:-1, :-2]) * .02; X[ncg + 1:-1, -1] = X[ncg + 1:-1, -1] * .94 + (X[ncg + 2:, -1] + X[ncg:-2, -1]) * .03
    # filas repartidas por igual del borde fijo al libre
    for i in range(N): l = np.r_[0, np.cumsum(np.linalg.norm(np.diff(X[i], axis=0), axis=1))]; X[i] = np.stack([np.interp(t * l[-1], l, X[i, :, j]) for j in range(3)], 1)
    # nace de la pared del apéndice, no de su eje: ningún punto entra en la luz
    u = uni(X[:, -1] - Lt)[:, None]; l = np.linalg.norm(X[:, :, None] - ap, axis=3); k = l.argmin(2); rm = 2.75 + .8 * np.clip(t * 6, 0, 1)[None]; g = l.min(2); d = X - ap[k]; d = uni(np.where((g < 1.)[..., None], u * np.ones_like(d), d)); X = X + d * np.where(g < rm, rm - g, 0)[..., None]
    n = uni(np.cross(np.gradient(X, axis=0), np.gradient(X, axis=1))); n *= np.sign(n[:, :, 2].mean()); y = f[:, None] * 130; x = t[None] * W[:, None]; on = np.sin(math.pi * np.clip(t * .9 + .05, 0, 1))[None] * np.clip(np.linalg.norm(X[:, -1] - X[:, 0], axis=1) / 9 - .3, 0, 1)[:, None] * (1 - np.exp(-((np.arange(N) - nap) / 22) ** 2))[:, None]
    X = X + n * (on * (.7 * np.sin(y / 5.3 + x / 3.1) + .45 * np.sin(y / 2.9 - x / 2.2 + 1)))[:, :, None]; esp = np.clip(1.9 + .45 * np.sin(y / 2.1 + x * .9) * np.sin(x / 1.4 + y / 6), 1, 3) * (.45 + .55 * on); esp = np.maximum(esp, .8); h = muestra(F, G, X.reshape(-1, 3)).reshape(N, Kt); print('   mesoapéndice dentro de lo que no toca', int((h[:, 1:] < 0).sum()), 'de', h.size, 'hondo', round(float(-h[:, 1:].min()), 1)); _eje['map'] = (X, esp, n, nap); return _eje['map']
def v_meso():
    H = hoja_mes(); X = H.X; N, K = X.shape[:2]; u = np.linspace(0, 1, N)[:, None]; v = np.linspace(0, 1, K)[None]; V, T = lamina_(X[:, :], .8 + .25 * u); pon('mes', V, orienta(V, T))
    E = eje_colon(); K_ = cortes_colon(E); Rc = lambda s: np.interp(s, E.s, E.r)
    # mesocolon transverso: de la cara anterior del páncreas a la tenia mesocólica; mesocolon sigmoide: raíz en V invertida sobre los vasos ilíacos izquierdos
    V, T = lamina_(*ruled(E, E.cerca((-56, 1098, 44)), E.cerca((82, 1124, 14)), [(-46, 1098, 34), (-28, 1098, 42), (-6, 1103, 45), (16, 1110, 40), (40, 1121, 28), (62, 1130, 14), (74, 1134, 4)], 150, 14, 1.5, 0.)); pon('mct', V, orienta(V, T))
    V, T = lamina_(*mcs_()); pon('mcs', V, orienta(V, T))
    X, esp, _, _ = mapen_(); V, T = lamina_(X, esp); pon('map', V, orienta(V, T))
    # apéndices epiploicos: bolsitas de grasa junto a las tenias libre y omental
    r = np.random.default_rng(21); MO = []
    for q in range(4):
        G = rejilla([-1.6, -.5, -1.2], [1.6, 2.9, 1.2], .07); F = campo_tubos(G, [(0, -.3, 0, .42, 0, .5, 0, .40)], 0); F = sU(F, elip(G.X - r.uniform(-.1, .1), G.Y - 1.25, G.Z, .85, .95, .62), .5)
        for _ in range(5): c = np.clip(r.normal(size=3), -1.3, 1.3) * [.42, .42, .16] + [0, 1.3, 0]; F = sU(F, elip(G.X - c[0], G.Y - c[1], G.Z - c[2], r.uniform(.45, .65), r.uniform(.5, .7), r.uniform(.4, .5)), .4)
        F = F + ru(G.X * 3, G.Y * 3, G.Z * 3, q) * .05; MO.append(M_(F.astype(f32), G, 620, 2))
    D = np.load(g_('ejes.npz')); gut, gr = D['dC'][::3], D['dr'][::3]; L = []; s = 30.
    while s < K_[7] - 25:
        for c in ('t_lib', 't_ome'):
            for lado in (-1, 1):
                if r.random() > .42: continue
                x = s + r.uniform(-7, 7); t = TEN[c] + lado * r.uniform(.30, .42); C, T_, a, b, _ = E.en([x]); d = math.cos(t) * a[0] + math.sin(t) * b[0]; R_ = r_colon(E, [x], np.array([t]))[0, 0]; p = anillos(E, np.array([x]), np.array([[R_ - .4]]), np.array([t]))[0][0, 0]; e = r.uniform(3.4, 5.4); n = nrm(d * .75 + np.array([0, -.75, .1]) + r.normal(size=3) * .2 + lado * .5 * (-math.sin(t) * a[0] + math.cos(t) * b[0])); V, T = MO[r.integers(4)]; Mx = np.stack([nrm(np.cross(n, d + 1e-3)), n, nrm(np.cross(nrm(np.cross(n, d + 1e-3)), n))], 1); V = (V * e) @ Mx.T + p
                if (np.linalg.norm(V[::9, None] - gut[None], axis=2) - gr[None]).min() < .3: continue
                L.append((V, T))
        s += 15
    V, T = junta(L); pon('epi', V, orienta(V, T)); print('   apéndices epiploicos', len(L))
    # válvula ileocecal: dos labios que sobresalen dentro del ciego, con la boca en hendidura
    C, n, o, _, _ = ileo_(); n = -n; o = o + n * .4; q = nrm(np.cross([0, 1, 0], n)); y = np.cross(n, q);  G = rejilla([-13, -11, -3], [13, 11, 11], .25); X, Y, Z_ = G.X, G.Y, G.Z; alt = np.clip((Z_ + 1) / 8.5, 0, 1); F = sU(elip(X, Y - 3.0, Z_, 11.5, 6.0, 8.6), elip(X, Y + 3.2, Z_, 11.2, 6.0, 8.0), 1.1); hy = 5.0 * (1 - alt) ** 1.5 + .95; hx = 6.7 - .5 * alt; can = np.sqrt((X / hx) ** 2 + (Y / hy) ** 2) - 1; F = mx(F, -can * np.minimum(hy, 2.)); F = mx(F, -1.2 - Z_)
    # la válvula termina en la cara de dentro del ciego (no la atraviesa)
    s0 = E.cerca(C); _, T0_, a0, b0, _ = E.en([s0]); W_ = o + X[..., None] * q + Y[..., None] * y + Z_[..., None] * n - C; us, ts = np.linspace(-18, 18, 73), np.linspace(-math.pi, math.pi, 121); tb = r_colon(E, s0 + us, ts, True); fs = np.clip((W_ @ T0_[0] + 18) / .5, 0, 71.99); ft = np.clip((np.arctan2(W_ @ b0[0], W_ @ a0[0]) + math.pi) / (2 * math.pi) * 120, 0, 119.99); i, j = fs.astype(int), ft.astype(int); p, g = fs - i, ft - j; rr = tb[i, j] * (1 - p) * (1 - g) + tb[i + 1, j] * p * (1 - g) + tb[i, j + 1] * (1 - p) * g + tb[i + 1, j + 1] * p * g
    F = mx(F, np.sqrt((W_ @ a0[0]) ** 2 + (W_ @ b0[0]) ** 2) - rr + .15) + ru(X * .7, Y * .7, Z_ * .7, 5) * .15; V, T = M_(F.astype(f32), G, 6000, 2); V = o + V[:, :1] * q + V[:, 1:2] * y + V[:, 2:] * n; pon('valv', V, orienta(V, T)); LIN['valv'] = {'o': o, 'n': n}
    guarda('meso')
def v_vecinos():
    """órganos y huesos vecinos, del atlas, para ver los intestinos en su sitio"""
    A = lee(DIG, ['n3515', 'n3496', 'n3520', 'n3516', 'n56', 'n57', 'n60', 'n61', 'n62', 'n63', 'n64', 'n156', 'n153', 'n268']); B = lee(RIN, ['s_n3551', 's_n3552', 's_vejiga', 's_aorta', 's_cava']); C = lee('trailers/modelos/rinones_cuerpo.glb', ['n2802', 'n1021', 'n1022', 'n1023', 'n1024', 'n1026', 'n1027'])
    for n, D, L, k in (('i_hig', A, ['n3515'], 9000), ('i_est', A, ['n3496'], 9000), ('i_pan', A, ['n3520'], 5000), ('i_ves', A, ['n3516'], 2500), ('i_bazo', C, ['n2802'], 1200), ('i_rin', B, ['s_n3551', 's_n3552'], 7000), ('i_vej', B, ['s_vejiga'], 4000), ('i_aor', B, ['s_aorta'], 5000), ('i_cav', B, ['s_cava'], 5000), ('i_ver', A, ['n56', 'n57', 'n60', 'n61', 'n62', 'n63', 'n64'], 12000), ('i_pel', A, ['n156', 'n153', 'n268'], 11000)):
        V, T = junta([D[q] for q in L if q in D]); _, i, j = np.unique(V.round(3), axis=0, return_index=True, return_inverse=True); V, T = V[i], j.ravel()[T]; pon(n, *(reduce_(V, T, k) if len(T) > k else (V, T)))
    guarda('vecinos')
def reduce_(V, T, t):
    me = bpy.data.meshes.new('t'); me.from_pydata(V.tolist(), [], T.tolist()); me.update(); ob = bpy.data.objects.new('t', me); bpy.context.scene.collection.objects.link(ob); m = ob.modifiers.new('d', 'DECIMATE'); m.ratio = min(1., t / len(T)); ev = ob.evaluated_get(bpy.context.evaluated_depsgraph_get()); mm = ev.to_mesh(); mm.calc_loop_triangles(); P = np.zeros(len(mm.vertices) * 3); mm.vertices.foreach_get('co', P); q = np.zeros(len(mm.loop_triangles) * 3, np.int32); mm.loop_triangles.foreach_get('vertices', q); ev.to_mesh_clear(); bpy.data.objects.remove(ob); bpy.data.meshes.remove(me); return P.reshape(-1, 3), q.reshape(-1, 3)
GRUESO = {'ciego', 'casc', 'fhep', 'ctra', 'ctrb', 'fesp', 'cdes', 'sigma', 'recto', 'anal', 't_lib', 't_mes', 't_ome'}
ETAPAS = ['tubos', 'vasos', 'meso', 'vecinos', 'pared', 'vello', 'biota']
def v_glb():
    bpy.ops.wm.read_factory_settings(use_empty=True); n = 0; J = {}
    for e in ETAPAS:
        if not os.path.exists(g_(e + '.npz')): print('   falta', e); continue
        D = np.load(g_(e + '.npz')); J[e] = json.load(open(g_(e + '.json'))) if os.path.exists(g_(e + '.json')) else {}
        for k in sorted({q[:-2] for q in D.files if q.endswith('.V')}):
            V = D[k + '.V'] * .001; T = D[k + '.T']; n += len(T); me = bpy.data.meshes.new(k); me.from_pydata(np.stack([V[:, 0], -V[:, 2], V[:, 1]], 1).tolist(), [], T.tolist()); me.polygons.foreach_set('use_smooth', [True] * len(T))
            if k + '._ax' in D.files: a = D[k + '._ax'] * .001; at = me.attributes.new('_ax', 'FLOAT_VECTOR', 'POINT'); at.data.foreach_set('vector', a.astype(f32).ravel())   # el exportador no gira los atributos propios: van ya en los ejes del atlas
            if k + '._u' in D.files: at = me.attributes.new('_u', 'FLOAT', 'POINT'); at.data.foreach_set('value', (D[k + '._u'] + (2. if k in GRUESO else 0.)).astype(f32))   # delgado 0–1, colon 2–3
            if k + '.co' in D.files: a = np.c_[D[k + '.co'], np.ones(len(V))]; at = me.color_attributes.new('Color', 'FLOAT_COLOR', 'POINT'); at.data.foreach_set('color', a.astype(f32).ravel())
            me.update(); k in D['filo_'] and me.set_sharp_from_angle(angle=math.radians(50)); bpy.context.scene.collection.objects.link(bpy.data.objects.new(k, me))
    S = os.path.join(RAIZ, 'disecar', 'modelos', 'intestinos.glb'); bpy.ops.export_scene.gltf(filepath=S, export_format='GLB', export_yup=True, export_apply=False, export_attributes=True, export_materials='NONE', export_draco_mesh_compression_enable=True, export_draco_mesh_compression_level=6, export_draco_position_quantization=15, export_draco_normal_quantization=9, export_draco_generic_quantization=11)
    r1 = lambda L, m=1: [[round(float(x), 1) for x in q[:3]] for q in [*L[:-1:m], L[-1]]]; t, v, m = J.get('tubos', {}), J.get('vasos', {}), J.get('meso', {}); o = {'colon': r1(t['colon']), 'kc': [round(x, 4) for x in t['k_colon']], 'del': r1(t['delgado']), 'kd': [round(x, 4) for x in t['k_delgado']], 'tronco': r1(v['tronco']), 'v': {k: [r1(c, 2) for c in L] for k, L in v['vasos'].items() if k in ('ams', 'ami', 'a_yi', 'a_med', 'a_cder', 'a_ilc', 'a_cizq', 'a_sig', 'a_mar', 'v_ms', 'v_por', 'v_mi', 'v_esp', 'v_yi')}}
    if 'valv' in m: o['valv'] = m['valv']
    for e in ETAPAS[4:]:
        if e in J: o[e] = J[e]
    json.dump(o, open(S[:-4] + '_lin.json', 'w', newline=''), separators=(',', ':')); print('TOTAL triángulos', n, 'bytes', os.path.getsize(S), os.path.getsize(S[:-4] + '_lin.json'))
# ◆ etapas
if __name__ == '__main__':
    os.makedirs(TR, exist_ok=True)
    for e in sys.argv[sys.argv.index('--') + 2:]:
        t = time.time(); print('==', e, flush=True)
        if 'v_' + e not in globals(): import intestinos_micro as IM; getattr(IM, 'v_' + e)()
        else: globals()['v_' + e]()
        print('   s', round(time.time() - t), flush=True)
