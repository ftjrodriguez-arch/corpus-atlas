# Esófago y estómago de «Disecar»: escenas «Esófago y estómago» y «El estómago por capas» (disecar/modelos/estomago.glb). Lo microscópico está en estomago_micro.py.
#   "X:/software/Blender 5.2/blender.exe" -b --factory-startup -P tools/disecar/estomago.py -- <carpeta de trabajo> <etapa>…
# Etapas, por orden: forma (superficies de fuera y de dentro), organo (piezas del esófago y del estómago), capas, vasos, omentos, vecinos, y las de estomago_micro.py (pared, glandula); glb junta todo.
# Del atlas (Z-Anatomy, CC BY-SA 4.0; tools/disecar/estomago_piezas/atlas.npz) salen el trayecto del esófago, el sitio y las proporciones del estómago, el diafragma y los órganos vecinos.
# MODELADO PROPIO: la superficie del estómago (la del atlas lleva una ventana abierta y la espalda hundida), la pared y sus capas (más gruesas que las reales), los pliegues, los vasos, los nervios vagos y los omentos.
import sys, os, json, math, time, numpy as np, bpy
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from intestinos import *
import intestinos as IN_
import pulmones_util as PU_
pasa, lamina = PU_.pasa, PU_.lamina
AT_ = None
def atlas(k):
    global AT_
    AT_ = AT_ or np.load(os.path.join(RAIZ, 'tools/disecar/estomago_piezas/atlas.npz')); return AT_[k + '.V'].astype(float), AT_[k + '.T'].astype(int)
ss = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
Ge = rejilla([-66, 1086, -34], [112, 1254, 104], .7)   # estómago y final del esófago
# ── ejes, en mm del atlas (x izquierda del cuerpo, y arriba, z delante) y radio de la superficie de fuera ──
EST = [(58, 1199, 19, 29.5), (61, 1187, 28, 34), (60.5, 1174, 40, 33), (56, 1157, 49, 29.5), (47, 1141, 56, 25), (35, 1128, 61, 21.5), (21, 1121, 64.5, 19), (7, 1121, 65, 16.2), (-5, 1126, 62.5, 13), (-15, 1131, 58, 10.2), (-23, 1134, 53, 8.6), (-29, 1135.5, 48.5, 8.4)]
ESO = [(0, 1470, 3, 6.6), (.5, 1462, 1.5, 6.4), (.8, 1450, -1.5, 7.6), (.7, 1430, -6.5, 8.1), (.7, 1405, -14, 8.2), (.8, 1386, -19, 7.7), (.9, 1371, -22.5, 6.7), (1, 1361, -25, 7.3), (1.1, 1350, -27.4, 6.7), (1.3, 1336, -29.4, 8), (1.4, 1312, -28.5, 8.6), (1.4, 1288, -23.8, 8.8), (1, 1266, -16.5, 8.6), (.9, 1250, -10.2, 8.1), (1.6, 1238, -5, 6.9), (4.4, 1226, 1.4, 6.9), (10, 1216, 7.4, 7.6), (18, 1207, 13, 9.2), (28, 1199, 18, 10.5)]
DUO_ = [(-29, 1135.5, 48.5, 9.6), (-33, 1136.5, 44, 11.6), (-39, 1135.5, 36.5, 12.6), (-46, 1129, 27, 12.6), (-51, 1116, 20, 12.5), (-52, 1099, 17, 12.5), (-51, 1082, 18, 12.5), (-49, 1067, 21, 12.5), (-41, 1057, 27, 12.3), (-29, 1054, 33, 12.2), (-15, 1055, 38, 12), (-3, 1059, 40.5, 12), (7, 1068, 41, 12), (14, 1079, 40, 11.8), (21, 1086, 41, 11.6), (28, 1082, 46, 11.5)]
CARD = np.array([20., 1206., 13.5]); Y_CARD = 1206.   # orificio del cardias
AE, AS = spl(ESO, .5), spl(EST + DUO_[1:4], .5)   # el eje del estómago sigue hasta el bulbo del duodeno
sE = np.r_[0, np.cumsum(np.linalg.norm(np.diff(AE[:, :3], axis=0), axis=1))]; sS = np.r_[0, np.cumsum(np.linalg.norm(np.diff(AS[:, :3], axis=0), axis=1))]
# marco del estómago: a mira a la curvatura menor; b, hacia delante
Tn = uni(alisa(np.gradient(AS[:, :3], sS, axis=0), 40)); Q_ = np.array([2., 1168., 50.]); a_ = Q_ - AS[:, :3]; a_ -= Tn * (a_ * Tn).sum(1, keepdims=True); FA = uni(alisa(uni(a_), 60)); FB = np.cross(Tn, FA); FB *= np.sign(FB[:, 2].mean())
def cerca_eje(P, C, tau=5.):
    """para cada punto, sitio en el eje C (n × 4): índice continuo, promediado con peso para que no salte"""
    P = np.atleast_2d(P); C = C[::4]; o = np.empty(len(P))
    for i in range(0, len(P), 20000): d = np.linalg.norm(P[i:i + 20000, None] - C[None, :, :3], axis=2) - C[None, :, 3]; w = np.exp(-(d - d.min(1, keepdims=True)) / tau); o[i:i + 20000] = (w * np.arange(len(C))).sum(1) / w.sum(1) * 4
    return o
def enS(k):
    """punto, dirección a la curvatura menor, dirección delantera y tangente en el índice k del eje del estómago"""
    k = np.clip(np.atleast_1d(k), 0, len(AS) - 1); i = np.arange(len(AS)); f = lambda A: np.stack([np.interp(k, i, A[:, q]) for q in range(3)], 1); return f(AS[:, :3]), uni(f(FA)), uni(f(FB)), uni(f(Tn))
kS = lambda s: np.interp(s, sS, np.arange(len(sS)))
LS = float(sS[np.linalg.norm(AS[:, :3] - np.array(EST[-1][:3]), axis=1).argmin()])   # sitio del píloro
LE = float(sE[np.linalg.norm(AE[:, :3] - np.array([9.2, 1217.2, 6.6]), axis=1).argmin()]); S_HI = float(sE[np.abs(AE[:, 1] - 1233).argmin()]); S_CT = float(sE[np.abs(AE[:, 1] - 1418).argmin()])   # corte del cardias, hiato y paso del cuello al tórax
_c = {}
def forma_():
    if 'f' not in _c: D = np.load(g_('forma.npz')); _c['f'] = {k: D[k] for k in D.files}
    return _c['f']
def malla_tri(F, G): v, q = red(F, G); return v, np.concatenate([q[:, [0, 1, 2]], q[:, [0, 2, 3]]])
def grueso_(P, capas=False):
    """grosor de la pared en cada punto (mm): fino en el esófago, algo más en el antro, y el anillo del píloro"""
    P = np.atleast_2d(P); d = cerca_eje(P, AS); s = np.interp(d, np.arange(len(sS)), sS); de = np.linalg.norm(P[:, None] - AE[::6][None, :, :3], axis=2).min(1); e = ss(17, 9, de) * ss(Y_CARD - 6, Y_CARD + 4, P[:, 1])
    w = np.interp(s, [0, LS - 60, LS - 30, LS - 16, LS - 9, LS - 5, LS - 1.5, LS + 1.5, LS + 5], [5.6, 5.6, 5.9, 5.6, 6.2, 6.6, 6.2, 4., 2.8]); return w * (1 - e) + 4.3 * e
def v_forma():
    G = Ge; F = campo_tubos(G, segs(AS[::6]), 0, margen=40.); 
    for q in range(6):   # la unión de conos deja aristas muy leves: se borran
        for a in range(3): b = np.moveaxis(F, a, 0); c = b.copy(); c[1:-1] = (b[:-2] + 2 * b[1:-1] + b[2:]) / 4; F = np.ascontiguousarray(np.moveaxis(c, 0, a))
    # lecho gástrico: el estómago se amolda a los vecinos sin meterse en ellos
    for k, h in (('pancreas', 1.6), ('bazo', 1.6), ('higado', 1.2), ('diafragma', 1.6)):
        d = sdf(*atlas(k), G, 26.); print('   ', k, 'dentro del estómago, mm', round(float(-(np.maximum(d, F)).min()), 1)); F = sX(F, h - d, 7.)
    E_ = campo_tubos(G, segs(AE[AE[:, 1] < 1262][::3]), 0, margen=30.); F = sU(F, E_, 7.); F = mx(F, G.Y - 1251)
    for a in range(3): b = np.moveaxis(F, a, 0); c = b.copy(); c[1:-1] = (b[:-2] + 2 * b[1:-1] + b[2:]) / 4; F = np.ascontiguousarray(np.moveaxis(c, 0, a))
    V, T = malla_tri(F.astype(f32), G); O = sdf(V, T, G, 34.); print('   volumen, cm3', round(float((O < 0).sum()) * G.h ** 3 / 1000))
    # cara de dentro: a «grueso» mm de la de fuera
    i = np.argwhere(np.abs(O) < 34); W = np.full(O.shape, 5., f32); H = rejilla(G.lo, G.lo + (G.n - 1) * G.h, 4.2); W = pasa(grueso_(np.stack([H.X, H.Y, H.Z], -1).reshape(-1, 3)).reshape(tuple(H.n)).astype(f32), H, G); L = (O + W).astype(f32)
    V, T = malla(L, G, 0, 6); V, T = PU_.reduce_(V, T, 150000); V, T = PU_.parte(V, T, 1.6); n = np.zeros_like(V); f = np.cross(V[T[:, 1]] - V[T[:, 0]], V[T[:, 2]] - V[T[:, 0]]); [np.add.at(n, T[:, q], f) for q in range(3)]; n = uni(n); n *= np.sign((n * grad(L, G, V)).sum()); print('   cara de dentro', len(V), len(T))
    # pliegues: onda que se organiza sola sobre la superficie, alargada en el sentido del eje (refuerza lo cercano y frena lo algo más lejano)
    k = cerca_eje(V, AS); s = np.interp(k, np.arange(len(sS)), sS); C, A, B, T_ = enS(k); d = V - C; th = np.arctan2((d * B).sum(1), (d * A).sum(1)); t = uni(T_ - n * (T_ * n).sum(1, keepdims=True)); c = np.cross(n, t); men = np.exp(-(th / .75) ** 2)
    ds = AE[:, :3]; je = np.array([np.linalg.norm(ds - p, axis=1).argmin() for p in V]); te = uni(np.gradient(AE[:, :3], axis=0))[je]; de = np.linalg.norm(V - ds[je], axis=1); es = ss(14, 9, de) * ss(Y_CARD - 8, Y_CARD + 2, V[:, 1])
    from mathutils import kdtree
    I_ = np.arange(0, len(V)); r = np.random.default_rng(12); kd = kdtree.KDTree(len(V)); [kd.insert(v, i) for i, v in enumerate(V)]; kd.balance(); R = 9.5; fi, co = [], []; t0 = time.time(); sub = r.permutation(len(V))[:len(V) // 3]; ks = kdtree.KDTree(len(sub)); [ks.insert(V[i], int(i)) for i in sub]; ks.balance()
    for i, v in enumerate(V): q = [x[1] for x in ks.find_range(v, R)]; co.append(np.array(q, np.int32)); fi.append(np.full(len(q), i, np.int32))
    fi, co = np.concatenate(fi), np.concatenate(co); D = V[co] - V[fi]; l = (D * t[fi]).sum(1); x = (D * c[fi]).sum(1); al = (1.5 + 1.9 * men + 1.5 * ss(LS - 75, LS - 35, s))[fi]; sg = 1.5; q2 = x * x + (l / al) ** 2; w1 = np.exp(-q2 / (2 * sg ** 2)); w2 = np.exp(-q2 / (2 * (sg * 1.75) ** 2)); w1 /= np.bincount(fi, w1, len(V))[fi]; w2 /= np.bincount(fi, w2, len(V))[fi]; print('   vecinas', len(fi), round(time.time() - t0)); K = w1 - w2; h = r.normal(size=len(V)) * .3
    for it in range(70): h = np.tanh(9. * np.bincount(fi, K * h[co], len(V)))
    h = .5 + .5 * h
    for _ in range(3): h = np.bincount(fi, np.exp(-q2 / 2.2) * h[co], len(V)) / np.bincount(fi, np.exp(-q2 / 2.2), len(V))
    am = np.interp(s, [0, LS - 80, LS - 45, LS - 20, LS - 8], [4.7, 4.7, 3.2, 1.8, 0.]) * (1 - .35 * men) * (.72 + .28 * (1 - np.exp(-((V[:, 1] - 1236) / 14) ** 2)))
    e1 = uni(np.cross(te, [0, 0, 1.])); e2 = np.cross(te, e1); ph = np.arctan2(((V - ds[je]) * e2).sum(1), ((V - ds[je]) * e1).sum(1)); pe = 1.35 * (.5 + .5 * np.cos(5 * ph + .5 * np.sin(sE[je] / 17)))
    dz = h * am * (1 - es) + pe * es; W_ = V - n * dz[:, None] * 1.; L = sdf(W_, T, G, 14.); V, T = malla_tri(L, G); L = sdf(V, T, G, 14.)
    np.savez(g_('forma.npz'), O=O.astype(f32), L=L.astype(f32), W=W)
MUC, MUE = lin_('#b9503f') / lin_('#d9a08c'), lin_('#e6bfae') / lin_('#d9a08c')   # mucosa gástrica y esofágica, respecto al color de fuera
def ondaeso(V):
    """pliegues largos de la luz del esófago (cerrado en reposo) → milímetros hacia dentro y sitio a lo largo"""
    je = np.concatenate([np.linalg.norm(AE[None, :, :3] - V[i:i + 8000, None], axis=2).argmin(1) for i in range(0, len(V), 8000)]); te = uni(np.gradient(AE[:, :3], axis=0))[je]; e1 = uni(np.cross(te, [0, 0, 1.])); e2 = np.cross(te, e1); d = V - AE[je, :3]; ph = np.arctan2((d * e2).sum(1), (d * e1).sum(1)); return 1.35 * (.5 + .5 * np.cos(5 * ph + .5 * np.sin(sE[je] / 17))), sE[je], np.linalg.norm(d, axis=1), AE[je, :3]
def atr_s(V):
    """del estómago: _ax (del punto al eje) y _u (0 en el fondo, 1 en el píloro)"""
    k = cerca_eje(V, AS); return dict(_ax=enS(k)[0] - V, _u=np.interp(k, np.arange(len(sS)), sS) / LS)
def color(V, G, O, L, eso=None):
    """la cara de dentro lleva el color de la mucosa; eso: tanto por uno de mucosa esofágica en cada punto"""
    i = ss(1.5, .5, np.abs(muestra(L, G, V))) * (muestra(O, G, V) < -1.2); c = MUC[None] if eso is None else MUC[None] * (1 - eso[:, None]) + MUE[None] * eso[:, None]; h = np.clip(muestra(L, G, V) * 0 + 1, 0, 1); return (1 - i[:, None]) + c * i[:, None]
def v_organo():
    G = Ge; D = forma_(); O, L = D['O'], D['L']; W = np.maximum(O, -L); H = rejilla(G.lo, G.lo + (G.n - 1) * G.h, 2.8); hp = np.stack([H.X, H.Y, H.Z], -1).reshape(-1, 3); k = cerca_eje(hp, AS); S = pasa(np.interp(k, np.arange(len(sS)), sS).reshape(tuple(H.n)).astype(f32), H, G)
    i = int(np.abs(sE - LE).argmin()); pc, tc = AE[i, :3], uni(np.gradient(AE[:, :3], axis=0))[i]; cor = (G.X - pc[0]) * tc[0] + (G.Y - pc[1]) * tc[1] + (G.Z - pc[2]) * tc[2]; lej = np.sqrt((G.X - pc[0]) ** 2 + (G.Y - pc[1]) ** 2 + (G.Z - pc[2]) ** 2); arr = np.where(lej < 26, cor, 9.).astype(f32); arr = np.where(G.Y > 1231, np.where(G.X < 24, -9., 9.), arr).astype(f32)   # < 0: esófago
    car = (np.sqrt((G.X - 23) ** 2 + (G.Y - 1203) ** 2 + (G.Z - 16) ** 2) - 18.5).astype(f32); car = np.minimum(car, np.where(lej < 24, cor - 13., 9.)).astype(f32); fu = (Y_CARD + .15 * (G.X - 25) - G.Y).astype(f32); si = LS - 74.
    hol = .05; R = {'cardias': [car], 'fundus': [-car, fu], 'cuerpo': [-car, -fu, S - si], 'antro': [si - S, S - (LS - 27)], 'canal': [LS - 27 - S, S - (LS - 8)], 'piloro': [LS - 8 - S, S - LS - 1.5], 'bulbo': [LS + 1.5 - S, S - LS - 19]}; tri = dict(cardias=16000, fundus=24000, cuerpo=46000, antro=22000, canal=9000, piloro=7000, bulbo=7000)
    for n, q in R.items():
        F = W
        for f in q: F = np.maximum(F, f + hol)
        F = np.maximum(F, hol - arr).astype(f32); V, T = M_(F, G, tri[n], 1); eo = None
        if n == 'cardias': d = V - pc; an = np.arctan2(d @ np.cross(tc, [0, 0, 1.]), d[:, 2]); eo = ss(.6, -.6, d @ tc - 5.5 - 1.6 * np.abs(((an * 5 / math.pi) % 2) - 1) * 2 + 1.6)   # línea Z: borde en zigzag
        a = atr_s(V); pon(n, V, T, True, co=color(V, G, O, L, eo), _p=np.clip(-muestra(O, G, V) / 2.5, 0, 1) * 10 + np.clip(-muestra(O, G, V) - muestra(D['W'], G, V), 0, 6), **a)   # _p: 0 en la cara de fuera, 10 en la de dentro, más el alto del pliegue
    LIN.update(est=AS[:int(np.abs(sS - LS).argmin()) + 1:6, :4], kpil=1., kinc=si / LS, bul=AS[int(np.abs(sS - LS).argmin())::6, :4], eso=AE[:i + 1:8, :4], khi=S_HI / LE, kct=S_CT / LE)
    # ── esófago ──
    G = rejilla([-13, 1208, -41], [23, 1472, 16], .5); O = campo_tubos(G, segs(AE[::4]), 0, margen=9.); q = np.argwhere(np.abs(O + 2) < 5); V = G.lo + q * G.h; on, s, r, _ = ondaeso(V); L = np.full(O.shape, 5., f32); L[tuple(q.T)] = (O[tuple(q.T)] + 4.3 + on).astype(f32); L = np.where(O < -6.9, -1., L).astype(f32); sv = np.full(O.shape, 0., f32); sv[tuple(q.T)] = s
    q2 = np.argwhere(O <= -6.9); sv[tuple(q2.T)] = np.interp(-(G.lo[1] + q2[:, 1] * G.h), -AE[:, 1], sE); W = np.maximum(O, -L); W = np.where(O > 2.9, 3., W)
    cor = ((G.X - pc[0]) * tc[0] + (G.Y - pc[1]) * tc[1] + (G.Z - pc[2]) * tc[2]).astype(f32); cor = np.where(G.Y > 1236, -9., cor); e0, e1 = S_HI - 13, LE; m = np.clip((sv - e0) / (e1 - e0), 0, 1); e = .85 * np.sqrt(np.clip(4 * m * (1 - m), 0, 1)); ani = np.maximum(np.abs(O + 2.2) - e, np.maximum(e0 - sv, sv - e1)); ani = np.where((m > 0) & (m < 1), ani, 3.).astype(f32)
    for n, a, b, t in (('e_cer', 0., S_CT, 12000), ('e_tor', S_CT, S_HI, 36000), ('e_abd', S_HI, 9999., 7000)):
        F = np.maximum.reduce([W, a - sv + (hol if a else 1.), sv - b + hol, cor + hol]); F = np.maximum(F, .12 - ani) if n != 'e_cer' else F; V, T = M_(F.astype(f32), G, t, 1); _, s, _, c = ondaeso(V); pon(n, V, T, True, co=color(V, G, O, L, np.ones(len(V))), _ax=c - V, _u=2 + s / LE)
    V, T = M_(ani, G, 7000, 1); _, s, _, c = ondaeso(V); pon('eei', V, T, _ax=c - V, _u=2 + s / LE); [AT[n].update(_h=hsit(PZ[n][0])) for n in PZ if n != 'bulbo']; guarda('organo')
# ════════ el estómago por capas: mitad de delante, capa a capa, y mitad de atrás ════════
def zc_():
    """altura (z) de la superficie que separa la mitad de delante de la de atrás: pasa por los ejes y por las dos curvaturas"""
    if 'zc' in _c: return _c['zc']
    k = np.arange(0, int(np.abs(sS - LS).argmin()) + 30, 12); C, A, _, _ = enS(k); R = AS[k, 3:4]; P = np.concatenate([C, C + A * R, C - A * R, C + A * R * 1.8, C - A * R * 1.8, C - A * R * .5, C + A * R * .5]); E = AE[(AE[:, 1] < 1262) & (AE[:, 1] > 1206)][::6, :3]; P = np.concatenate([P, E, E + [9, 6, 0], E - [9, 6, 0]]); G = Ge; X, Y = G.e[0][::4], G.e[1][::4]; d = (X[:, None, None] - P[:, 0]) ** 2 + (Y[None, :, None] - P[:, 1]) ** 2; w = np.exp(-(d - d.min(2, keepdims=True)) / 90.); z = (w * P[:, 2]).sum(2) / w.sum(2)
    ix = np.clip((G.e[0] - X[0]) / (4 * G.h), 0, len(X) - 1.001); iy = np.clip((G.e[1] - Y[0]) / (4 * G.h), 0, len(Y) - 1.001); a, b = ix.astype(int), iy.astype(int); t, u = (ix - a)[:, None], (iy - b)[None]; z = z[a][:, b] * (1 - t) * (1 - u) + z[a + 1][:, b] * t * (1 - u) + z[a][:, b + 1] * (1 - t) * u + z[a + 1][:, b + 1] * t * u; _c['zc'] = z.astype(f32); return _c['zc']
def campos_():
    """en la rejilla Ge: sitio a lo largo (s), ángulo alrededor del eje (coseno y seno) y peso del esófago"""
    if 'cs' in _c: return _c['cs']
    G = Ge; H = rejilla(G.lo, G.lo + (G.n - 1) * G.h, 2.8); hp = np.stack([H.X, H.Y, H.Z], -1).reshape(-1, 3); k = cerca_eje(hp, AS); s = np.interp(k, np.arange(len(sS)), sS); C, A, B, _ = enS(k); d = hp - C; c, z = (d * A).sum(1), (d * B).sum(1); l = np.hypot(c, z) + 1e-6; de = np.linalg.norm(hp[:, None] - AE[::6][None, :, :3], axis=2).min(1); e = ss(15, 8, de) * ss(Y_CARD - 6, Y_CARD + 6, hp[:, 1]); q = lambda v: pasa(v.reshape(tuple(H.n)).astype(f32), H, G); _c['cs'] = dict(s=q(s), c=q(c / l), z=q(z / l), e=q(e)); return _c['cs']
def fibras(V, modo):
    """dirección de las fibras: tres números por vértice que el material convierte en estrías"""
    G = Ge; Q = campos_(); k = cerca_eje(V, AS); s = np.interp(k, np.arange(len(sS)), sS); C, A, B, _ = enS(k); d = V - C; e = muestra(Q['e'], G, V)
    if modo == 'obl': N = np.array([31., 1213.]); q = np.arctan2(V[:, 1] - N[1], V[:, 0] - N[0]); q = np.where(q > 2.2, q - 2 * math.pi, q); return np.stack([.2 + .8 * np.clip((q + 3.2) / 5.4, 0, 1), 0 * q + .5, 0 * q + .5], 1)
    if modo == 'cir': y = np.where(e > .5, .02 + (1236 - V[:, 1]) / 400, .1 + s / LS * .8); c_ = np.linalg.norm(V[:, None] - AE[::6][None, :, :3], axis=2).argmin(1) * 3.; f1 = s / 160.; f2 = -(c_ * 1. / 160.) ; f = f1 * (1 - e) + (f2 - f2.max()) * e; f = np.where(True, s / 160., f); return np.stack([.3 + .5 * np.where(e > .5, (V[:, 1] - 1180) / 160., f), 0 * s + .5, 0 * s + .5], 1)
    a = np.arctan2((d * B).sum(1), (d * A).sum(1)); T_ = uni(np.gradient(AE[:, :3], axis=0)); j = np.linalg.norm(V[:, None] - AE[::4][None, :, :3], axis=2).argmin(1) * 4; e1 = uni(np.cross(T_[j], [0, 0, 1.])); e2 = np.cross(T_[j], e1); w = V - AE[j, :3]; a2 = np.arctan2((w * e2).sum(1), (w * e1).sum(1)); return np.stack([.6 + .35 * (np.cos(a) * (1 - e) + np.cos(a2) * e), .6 + .35 * (np.sin(a) * (1 - e) + np.sin(a2) * e), e * 0 + .5], 1)
def v_capas():
    G = Ge; D = forma_(); O, L, W = D['O'], D['L'], D['W']; Q = campos_(); s, c, z, e = Q['s'], Q['c'], Q['z'], Q['e']; A = (G.Z - zc_()[:, :, None]).astype(f32); lim = np.maximum(G.Y - 1237, s - LS + .8).astype(f32); fac = np.minimum(1, W / 5.6).astype(f32); ex = np.maximum(W - 5.6, 0).astype(f32) * (s > LS - 40)
    fr = np.maximum(.35 - A, lim); th = np.arctan2(z, c); cara = np.abs(np.abs(th) - math.pi / 2); BU = (1.7 * np.exp(-((s - (LS - 8.5)) / 5.) ** 2)).astype(f32)   # esfínter pilórico: la capa circular engorda y las de encima la envuelven
    iso = lambda t, m=0., b=0.: (O + t * fac + m * ex - b * BU).astype(f32); gr = lambda q, m=0., b=0.: (lambda V: q * muestra(fac, G, V) + m * muestra(ex, G, V) + b * muestra(BU, G, V))
    def capa(n, F, t, g, h, fib=None): V, T = lamina(F, G, t, g, h.astype(f32)); pon(n, V, orienta(V, T), True, **({'co': fibras(V, fib)} if fib else {}))
    capa('k_ser', iso(.02, 0., 1.), 26000, gr(.45), np.maximum(fr, LS * .60 - s - 8 * c))
    ven = 1 - np.sqrt(((s - (LS * .38)) / (LS * .27)) ** 2 + ((th - math.pi / 2 - .1) / .62) ** 2) + .05 * np.sin(th * 21) * np.sin(s * .3); capa('k_lon', iso(.62, 0., 1.), 30000, gr(.95), np.maximum(fr, np.where(z > 0, ven, -1) * 14), 'lon')
    ve2 = 1 - np.sqrt(((s - LS * .33) / (LS * .16)) ** 2 + ((th - math.pi / 2 - .12) / .40) ** 2) + .04 * np.sin(th * 19 + 1) * np.sin(s * .27); capa('k_cir', iso(1.72, 0., 1.), 34000, gr(1.1, 1., 1.), np.maximum(fr, np.where(z > 0, ve2, -1) * 14), 'cir')
    ob = np.maximum.reduce([(np.abs(c - .80) < 0) * 1., (c - .74) * 14, s - (LS - 88) + 10 * (c + .2), G.Y - 1226, e * 20 - 12]); capa('k_obl', iso(2.98), 22000, gr(.8), np.maximum(fr, ob), 'obl')
    capa('k_sub', iso(3.95, 1.), 30000, gr(.55), fr)
    F = np.maximum.reduce([iso(4.65, 1.), -L, fr]).astype(f32); V, T = M_(F, G, 90000, 1); je = muestra(e, G, V); cz = color(V, G, O, L, np.clip(je, 0, 1)); pon('k_muc', V, T, True, co=cz)
    at = np.maximum(A + .35, lim); P3 = [('d_mus', O - BU, -(O + 3.75 * fac + ex)), ('d_sub', O + 3.9 * fac + ex, -(O + 4.45 * fac + ex)), ('d_muc', O + 4.6 * fac + ex, -L)]
    for (n, a, b), t in zip(P3, (40000, 40000, 90000)):
        if n == 'd_sub': V, T = lamina(a.astype(f32), G, t, gr(.55), at.astype(f32)); pon(n, V, orienta(V, T), True); continue
        F = np.maximum.reduce([a, b, at]).astype(f32); V, T = M_(F, G, t, 1); pon(n, V, T, True, **({'co': color(V, G, O, L, np.clip(muestra(e, G, V), 0, 1))} if n == 'd_muc' else {}))
    guarda('capas')
# ════════ vasos y nervios ════════
def rayo(C, d, off):
    """de C en la dirección d hasta la superficie O = off"""
    C, d = np.atleast_2d(C), uni(np.atleast_2d(d)); O, G = forma_()['O'], Ge; t = np.arange(0, 58, .4); q = np.stack([muestra(O, G, C + d * x) for x in t], 1) - off; i = np.argmax(q > 0, 1); i = np.where(i == 0, len(t) - 1, i); a, b = q[np.arange(len(C)), i - 1], q[np.arange(len(C)), i]; return C + d * (t[i - 1] + .4 * np.clip(-a / (b - a + 1e-9), 0, 1))[:, None]
def sup(s, th, off=0.):
    """punto de la superficie del estómago: s mm a lo largo, ángulo th (0 curvatura menor, π mayor, + delante)"""
    s, th, off = np.broadcast_arrays(np.atleast_1d(np.asarray(s, float)), th, off); C, A, B, _ = enS(kS(s)); d = np.cos(th)[:, None] * A + np.sin(th)[:, None] * B; o = np.empty((len(s), 3))
    for w in np.unique(off): m = off == w; o[m] = rayo(C[m], d[m], w)
    return o
def eso_(y, ph, off=.4):
    """punto pegado al esófago a la altura y; ph: 0 delante, π/2 izquierda"""
    y, ph = np.broadcast_arrays(np.atleast_1d(np.asarray(y, float)), ph); j = np.array([np.abs(AE[:, 1] - q).argmin() for q in y]); T_ = uni(np.gradient(AE[:, :3], axis=0))[j]; f = uni(np.array([0, 0, 1.]) - T_ * T_[:, 2:3]); l = np.cross(f, T_); l *= np.sign(l[:, :1]); return AE[j, :3] + (np.cos(ph)[:, None] * f + np.sin(ph)[:, None] * l) * (AE[j, 3:4] + off)
def fuera_(P, obs, hol=.35, fijo=(6, 6)): return aparta(remuestra(np.asarray(P, float), 1.), obs, Ge, hol, fijo=fijo, suave=8)
def dobla(A, B, n=26, w=9):
    """empalma dos tramos y redondea la esquina"""
    k = len(remuestra(A, 1.)); P = remuestra(np.concatenate([A[:-1], B]), 1.); a, b = max(k - w, 0), k + w; P[a:b] = alisa(P[a:b].copy(), n); return P
def une(n, L, m=10, paso=1.3): V, T = junta([vaso(np.asarray(q, float), paso, m) for q in L]); pon(n, V, orienta(V, T)); LIN.setdefault('vas', {})[n] = [np.asarray(q)[::4, :3] for q in L[:3]]
def ramas(r, bordes, th0, th1, r0, ds, sem, off=.35):
    """ramas que salen de la arteria de una curvatura y se abren por las dos caras; acaban hundidas en la pared, sin puntas sueltas"""
    g = np.random.default_rng(sem); L = []
    for s in bordes:
        for la in (1, -1):
            n = 26; t = np.linspace(0, 1, n); f = g.uniform(.86, 1.08); am = g.uniform(.03, .07); s_ = s + ds + g.uniform(-2.5, 2.5) * t + 2.2 * np.sin(t * 5 + g.uniform(0, 6)) * t; fi = th1 * f if la > 0 else (-th1 if abs(th0) < 1.5 else 2 * math.pi - th1) + th1 * (f - 1); th = th0 + (fi - th0) * t; rr = np.interp(t, [0, .75, 1], [r0, r0 * .55, r0 * .32]); of = off + rr * .8; of[-4:] = np.linspace(of[-4], -.6, 4); of[:4] = [r, r * .5 + of[4] * .5, *of[2:4]]; P = sup(s_, th, of); P[1:-1] = alisa(P, 2)[1:-1]; L.append(np.c_[P, rr])
            for i0, sg in ((9, 1), (14, -1)):
                m = 14; u = np.linspace(0, 1, m); th2 = th[i0] + (th[-1] - th[i0]) * u * .72; s2 = s_[i0] + sg * 7.5 * u ** .8; r2 = np.interp(u, [0, 1], [rr[i0] * .8, r0 * .3]); o2 = off + r2 * .8; o2[-4:] = np.linspace(o2[-4], -.6, 4); o2[0] = of[i0]; q = sup(s2, th2, o2); q[0] = P[i0]; L.append(np.c_[q, r2])
    return L
def v_vasos():
    G = Ge; D = forma_(); O = D['O']; pan = sdf(*atlas('pancreas'), G, 16.); obs = mn(O, pan).astype(f32); c = lambda *P, n=9: curva(P, n); w4 = lambda P, r: np.c_[P, np.broadcast_to(r, len(P))]; TC = np.array([8.5, 1150, 34.]); S_ = lambda a, b, n: np.linspace(a, b, n)
    s_car, s_pil = 26., LS - 7
    une('a_cel', [c((9, 1153, 17, 3.4), (8.7, 1152, 26, 3.3), (*TC, 3.1))], 16)
    # gástrica izquierda: sube hacia el cardias y baja por la curvatura menor hasta encontrar a la derecha
    sm = S_(s_car + 4, LS * .60, 40); men = w4(sup(sm, 0., 3.4), np.linspace(1.5, 1.05, 40)); gi = fuera_(np.concatenate([c((*TC, 1.9), (10.5, 1160, 35, 1.8), (13, 1174, 31, 1.75), (15.5, 1187, 27, 1.7), (*(men[0, :3] + [-3.5, 5, -2]), 1.65), (*men[0, :3], 1.5)), men[1:]]), obs); eso = np.concatenate([c((*gi[44, :3], .9), (12, 1200, 14.5, .85)), w4(eso_(S_(1212, 1236, 14), -.9, .5), np.linspace(.75, .4, 14))]); eso = remuestra(alisa(eso, 6), 1.); une('a_gi', [gi, eso])
    sd = S_(s_pil, LS * .60, 30); mdr = w4(sup(sd, 0., 3.4), np.linspace(1.15, 1.05, 30)); hp0 = np.array([-12.5, 1150., 45.]); une('a_gd', [fuera_(np.concatenate([c((*hp0, 1.2), (*((hp0 + mdr[0, :3]) / 2 + [-1.5, 3, 1.5]), 1.2), (*mdr[0, :3], 1.15)), mdr[1:]]), obs)])
    hc = c((*TC, 2.6), (4, 1151, 37.5, 2.5), (-3, 1149.5, 41, 2.4), (-10, 1147, 43.5, 2.3)); une('a_hc', [fuera_(hc, obs, fijo=(4, 0))], 14); hc1 = np.array([-10., 1147, 43.5]); une('a_hp', [c((*hc1, 2.1), (*hp0, 2.05), (-15, 1158, 47, 2.), (-17, 1167, 49, 1.9))], 14)
    sg = S_(LS - 18, LS * .47, 50); mgd = w4(sup(sg, math.pi, 4.), np.linspace(1.4, 1.05, 50)); gda = c((*hc1, 1.9), (-14.5, 1139, 42, 1.85), (-18, 1127, 42, 1.75), (-17.5, 1118.5, 47, 1.65), (*((mgd[0, :3] + [-17.5, 1118.5, 47]) / 2 + [-1, -1.5, 0]), 1.5), (*mgd[0, :3], 1.4)); q = fuera_(gda, mn(obs, campo_tubos(G, segs(AS[int(np.abs(sS - LS).argmin())::6]), 0, margen=16.)).astype(f32), fijo=(5, 0)); k = int(len(q) * .52); une('a_gdu', [q[:k + 1]], 12); une('a_god', [np.concatenate([q[k:-1], mgd])])
    # esplénica: tortuosa, por el borde superior del páncreas, hasta el hilio del bazo
    es = c((*TC, 2.5), (15, 1155, 32, 2.5), (22, 1162, 25, 2.45), (30, 1157, 17.5, 2.4), (39, 1160, 10, 2.4), (47, 1153, 4, 2.35), (56, 1160, -1.5, 2.3), (65, 1153.5, -6, 2.25), (74, 1160, -10, 2.2), (81, 1163, -11, 2.)); es = fuera_(es, obs, fijo=(5, 5)); h = es[-1, :3]; une('a_esp', [es, c((*h, 1.6), (86, 1170, -12, 1.4), (91, 1177, -14, 1.2)), c((*h, 1.6), (88, 1160, -11, 1.4), (94, 1154, -10, 1.2))], 14)
    sgi = S_(LS * .24, LS * .47, 30); mgi = w4(sup(sgi, math.pi, 4.), np.linspace(1.25, 1.05, 30)); une('a_goi', [dobla(fuera_(c((88, 1160, -11, 1.35), (*(np.array([88, 1160, -11]) * .5 + mgi[0, :3] * .5 + [5, 0, -3]), 1.3), (*mgi[0, :3], 1.25)), O, fijo=(5, 5)), mgi)])
    COR = []; BZ = sdf(*atlas('bazo'), G, 16.); C0 = AS[0, :3]
    def corta(b, d0, d1, r0):   # del hilio del bazo al fundus, por fuera; el final corre pegado a la pared y se hunde en ella
        n = 46; t = np.linspace(0, 1, n); db = uni((b - C0)[None])[0]; D = uni(curva([(*db, 1), (*uni(np.array([d0], float))[0], 1), (*uni(np.array([d1], float))[0], 1)], n)[:, :3]); D = uni(np.stack([np.interp(t, np.linspace(0, 1, len(D)), D[:, q]) for q in range(3)], 1)); S0 = rayo(np.repeat(C0[None], n, 0), D, 0.); f0 = np.linalg.norm(b - C0) - np.linalg.norm(S0[0] - C0); of = .75 + (f0 - .75) * (1 - ss(0, .24, t)); of[-7:] = np.linspace(of[-7], -.7, 7)
        P = S0 + D * of[:, None]; print('   gástrica corta: acaba en y', P[-1, 1].round(1), 'hueco mínimo con el bazo', round(float(muestra(BZ, G, P[12:]).min()), 1)); return np.c_[P, np.interp(t, [0, .55, 1], [r0, r0 * .8, r0 * .35])]
    b1 = np.array([86, 1170, -12.])
    for b, d0, d1 in ((b1, (.5, .75, -.75), (.0, 1., -.25)), (b1, (.75, .55, -.65), (.4, 1., .0)), (b1, (.95, .32, -.5), (.58, .95, .18)), (h, (1.05, .1, -.35), (.7, .88, .38)), (h, (1.1, -.12, -.25), (.62, .8, .62))): COR.append(corta(b, d0, d1, 1.))
    une('a_cor', COR)
    bs = [S_(s_car + 14, LS * .56, 4), S_(LS * .66, LS - 26, 3), S_(LS * .30, LS * .45, 2), S_(LS * .53, LS - 34, 4)]; une('a_ram', [*ramas(3.4, bs[0], .0, 1.05, .82, 0, 3), *ramas(3.4, bs[1], .0, 1.0, .7, 0, 4), *ramas(4., bs[2], math.pi, math.pi - 1.05, .82, 0, 5), *ramas(4., bs[3], math.pi, math.pi - 1.0, .8, 0, 6)], 7, 1.6)
    # venas: acompañan a las arterias
    PO = np.array([-3., 1119., 30.]); une('v_por', [c((*PO, 5.2), (-5.5, 1128, 33, 5.2), (-10, 1141, 36.5, 5.1), (-15.5, 1153, 39.5, 5.), (-20, 1163, 41.5, 4.9))], 20); une('v_ms', [c((1.5, 1084, 45, 4.6), (1, 1096, 40.5, 4.7), (-1, 1108, 34.5, 4.8), (*PO, 5.))], 18)
    ve = c((*PO, 3.9), (6, 1121, 26, 3.7), (20, 1130, 18, 3.5), (35, 1137, 7, 3.4), (50, 1142, -2, 3.2), (65, 1147, -9, 3.), (78, 1154, -14.5, 2.7), (84, 1160, -16.5, 2.4)); ve = fuera_(ve, mn(obs, .4 + campo_tubos(G, segs(es[::3]), 0, margen=14.)).astype(f32), fijo=(8, 5)); hv = ve[-1, :3]; une('v_esp', [ve, c((*hv, 2.), (89, 1167, -17, 1.8), (93, 1174, -18, 1.4)), c((*hv, 2.), (90, 1157, -15.5, 1.8), (95, 1150, -13, 1.4))], 16)
    dv = lambda s_, th, of, r: w4(sup(s_, th, of), r); vm = dv(S_(s_car + 5, LS * .58, 38), .26, 3.4, 1.45); vgi = remuestra(np.concatenate([c((-8.5, 1137, 36, 2.), (-4, 1146, 33, 1.9), (3.5, 1160, 39.5, 1.85), (8.5, 1175, 37, 1.8), (14., 1188, 33, 1.75), (20., 1192, 31, 1.6), (*vm[4, :3], 1.5)), vm[5:]]), 1.); vgi[6:-6] = alisa(vgi, 26)[6:-6]; ob2 = mn(obs, .3 + campo_tubos(G, segs(gi[::3]) + segs(hc[::3]) + segs(es[:20:3]), 0, margen=14.)).astype(f32); une('v_gi', [fuera_(vgi, ob2, fijo=(5, 2))])
    vd = dv(S_(s_pil - 2, LS * .62, 28), .30, 3.4, 1.2); une('v_gd', [fuera_(np.concatenate([c((-12.5, 1146.5, 38, 1.4), (-17, 1147, 47, 1.35), (*(vd[0, :3] + [-1, 3.5, 0]), 1.3), (*vd[0, :3], 1.2)), vd[1:]]), mn(ob2, .3 + campo_tubos(G, segs(q[::3]), 0, margen=14.)).astype(f32), fijo=(5, 2))])
    vg = dv(S_(LS - 20, LS * .47, 48), math.pi - .17, 3.4, 1.45); vgd = fuera_(np.concatenate([c((0, 1101, 38, 1.8), (-6, 1100, 45, 1.75), (-10, 1104.5, 52, 1.65), (*vg[0, :3], 1.5)), vg[1:]]), obs, fijo=(4, 2)); une('v_god', [vgd]); vi = dv(S_(LS * .25, LS * .47, 30), math.pi - .17, 3.4, 1.35); une('v_goi', [dobla(fuera_(c((90, 1157, -15.5, 1.5), (*(np.array([90, 1157, -15.5]) * .5 + vi[0, :3] * .5 + [7, -3, -2]), 1.45), (*vi[0, :3], 1.35)), O, fijo=(5, 5)), vi)])
    VC = [corta(b, d0, d1, 1.15) for b, d0, d1 in ((np.array([89, 1167, -17.]), (.6, .68, -.72), (.2, 1., -.18)), (np.array([89, 1167, -17.]), (.86, .42, -.6), (.58, .9, .05)), (hv, (1., .2, -.45), (.72, .85, .22)))]
    une('v_cor', VC); une('v_ram', [*ramas(3.4, bs[0], .26, 1.05, .8, 3.4, 13), *ramas(3.4, bs[1], .30, .98, .75, 3.4, 14), *ramas(3.4, bs[2], math.pi - .17, math.pi - 1.05, .9, 3.4, 15), *ramas(3.4, bs[3], math.pi - .17, math.pi - 1., .88, 3.4, 16)], 7, 1.6)
    # nervios vagos: plexo esofágico, troncos anterior y posterior, ramos gástricos, hepático y celíaco
    r = np.random.default_rng(9); L = []; ys = S_(1346, 1258, 60)
    t = np.linspace(0, 1, 60); FI = {(la, j): la * (1.45 + (j - 1.5) * .28) + ((.12 if la > 0 else -math.pi - .1) - la * (1.45 + (j - 1.5) * .28)) * ss(.45, 1., t) + .42 * np.sin(t * 9 + j * 1.9 + la) * np.sin(t * math.pi) + (j - 1.5) * .25 * np.sin(t * math.pi) for la in (1, -1) for j in range(4)}
    for (la, j), ph in FI.items(): st = np.array([19., 1356, -21]) if la > 0 else np.array([-17., 1356, -23]); P = np.c_[eso_(ys, ph, .5), np.interp(t, [0, 1], [.55, .5])]; L.append(np.concatenate([c((*st, 1.1), (*(st * .4 + P[0, :3] * .6 + [la * 1.5, -1, 0]), .8), (*P[0, :3], .55))[:-1], P]))
    for k0, d, de in ((8, 9, 1), (22, 9, 1), (35, 8, 1), (13, 9, -1), (27, 9, -1), (39, 7, -1)):   # de = 1 cruza por delante; -1, por detrás
        for la in ((1,) if k0 != 22 else (1, -1)):
            f = lambda q, k: min((FI[q, j][k] for j in range(4)), key=lambda x: abs(x)) if de > 0 else max((FI[q, j][k] for j in range(4)), key=lambda x: abs(x)); a, b = f(la, k0), f(-la, k0 + d); b = b if de > 0 else b + 2 * math.pi * la; u = np.linspace(0, 1, 24); L.append(np.c_[eso_(ys[k0] + (ys[k0 + d] - ys[k0]) * u, a + (b - a) * u, .5), np.full(24, .38)])
    une('n_ple', L, 7, 1.3)
    of = 2.6; ha = lambda f0, y0: eso_(S_(1259, 1219, 26), S_(f0, y0, 26), .55); va = np.concatenate([w4(ha(.12, .15), .8), w4(sup(S_(s_car - 6, s_car + 6, 6), S_(.75, .62, 6), 1.2), .75), w4(sup(S_(s_car + 9, LS - 40, 46), S_(.6, .46, 46), of), np.linspace(.7, .42, 46))]); va = remuestra(np.c_[alisa(va[:, :3], 10), va[:, 3]], 1.); L = [va]
    for i, s_ in enumerate(S_(s_car + 10, LS - 44, 7)): t = np.linspace(0, 1, 18); o_ = np.r_[np.linspace(of, 1.7, 14), np.linspace(1.5, -.5, 4)]; L.append(np.c_[sup(s_ + 9 * t, .55 + (.62 + .12 * (i % 2)) * t, o_), np.linspace(.42, .25, 18)]); L[-1][0, :3] = va[np.linalg.norm(va[:, :3] - L[-1][0, :3], axis=1).argmin(), :3]
    he = va[24, :3]; L.append(c((*he, .5), (4, 1212, 20, .48), (-4, 1200, 30, .46), (-11, 1186, 40, .46), (-16, 1175, 46.5, .46), (-16.8, 1166.5, 49, .46))); une('n_ant', L, 8)
    vp = np.concatenate([w4(ha(math.pi - .1, math.pi - .2), .85), w4(sup(S_(s_car - 6, s_car + 6, 6), S_(-.95, -.7, 6), 1.2), .8), w4(sup(S_(s_car + 9, LS - 44, 46), S_(-.62, -.46, 46), of), np.linspace(.7, .42, 46))]); vp = remuestra(np.c_[alisa(vp[:, :3], 10), vp[:, 3]], 1.); L = [vp]
    for i, s_ in enumerate(S_(s_car + 10, LS - 48, 6)): t = np.linspace(0, 1, 18); o_ = np.r_[np.linspace(of, 1.7, 14), np.linspace(1.5, -.5, 4)]; L.append(np.c_[sup(s_ + 9 * t, -(.55 + (.62 + .12 * (i % 2)) * t), o_), np.linspace(.42, .25, 18)]); L[-1][0, :3] = vp[np.linalg.norm(vp[:, :3] - L[-1][0, :3], axis=1).argmin(), :3]
    ce = vp[int(np.abs(vp[:80, 1] - 1210).argmin()), :3]; print('   ramo celíaco desde', ce.round(1)); L.append(fuera_(c((*ce, .6), (*(ce * .55 + np.array([15.5, 1180, 21.]) * .45 + [-1.5, 0, -1]), .6), (15.5, 1180, 21, .58), (13.5, 1165, 29, .55), (11.5, 1156, 33.5, .55)), mn(O, .3 + campo_tubos(G, segs(gi[::3]), 0, margen=14.)).astype(f32), fijo=(3, 1))); une('n_pos', L, 8); guarda('vasos')
def lobulos(N, K, a, b, sem): r = np.random.default_rng(sem); y, x = np.meshgrid(np.arange(N) * a, np.arange(K) * b, indexing='ij'); return sum(np.sin(y * f + x * g + p) * np.sin(x * f * 1.1 - y * g * .7 + q) for f, g, p, q in [(r.uniform(.5, .9), r.uniform(.2, .5), *r.uniform(0, 6, 2)) for _ in range(3)]) / 2.
def v_omentos():
    G = Ge; O = forma_()['O']; n = 110; K = 26; t = np.linspace(0, 1, K)[None, :, None]; w = np.linspace(0, 1, n)[:, None]
    # menor: de la curvatura menor (y el comienzo del duodeno) hacia el hígado; se corta antes de llegar
    s = np.linspace(20, LS + 13, n); P = sup(s, 0., -.5); HI = spl([(9, 1217, 14, 1), (2, 1210, 24, 1), (-6, 1198, 36, 1), (-14, 1183, 46, 1), (-22, 1170, 50, 1), (-32, 1160, 48, 1)], .5)[:, :3]; q = np.linspace(0, len(HI) - 1, n); H = np.stack([np.interp(q, np.arange(len(HI)), HI[:, j]) for j in range(3)], 1); f = (.80 + .05 * np.sin(np.linspace(0, 26, n)) + .035 * np.sin(np.linspace(0, 61, n)))[:, None, None]; X = P[:, None] + (H - P)[:, None] * t * f; on = np.sin(np.pi * t[..., 0]) ; X[:, :, 2] += -3.5 * on + .8 * np.sin(np.linspace(0, 40, n))[:, None] * on
    for _ in range(12): Y = X[:, 1:].reshape(-1, 3); d = np.maximum(1.2 - muestra(O, G, Y), 0)[:, None]; X[:, 1:] = (Y + grad(O, G, Y, 1.4) * d * .6).reshape(n, K - 1, 3); X[1:-1, 1:-1] = X[1:-1, 1:-1] * .6 + (X[2:, 1:-1] + X[:-2, 1:-1] + X[1:-1, 2:] + X[1:-1, :-2]) * .1
    V, T = lamina_(X, .95 + .28 * lobulos(n, K, 1., 1.6, 2)); pon('om_men', V, orienta(V, T), True)
    # mayor: cuelga de la curvatura mayor; solo su arranque
    n, K = 190, 34; s = np.linspace(LS * .34, LS - 9, n); P = sup(s, math.pi, -.6); C, A, B, _ = enS(kS(s)); u = np.linspace(0, 1, n); la = np.interp(u, [0, .12, .5, .9, 1], [14, 26, 36, 27, 16]) + 3.2 * np.sin(u * 47) + 2.2 * np.sin(u * 23 + 1); sa = np.linspace(0, 1, K); X = np.empty((n, K, 3)); X[:, 0] = P; pas = la / (K - 1)
    for j in range(1, K): k = ss(0, 12, sa[j] * la)[:, None]; d = uni(-A * (1 - k) + np.array([0, -1., .06]) * k + B * .12 * np.sin(u * 60 + j * .13)[:, None] * k); X[:, j] = X[:, j - 1] + d * pas[:, None]; X[:, j, 2] += .35 * np.sin(u * 38 + sa[j] * 3) * min(1, j / 8)
    for _ in range(8): X[1:-1, 1:-1] = X[1:-1, 1:-1] * .6 + (X[2:, 1:-1] + X[:-2, 1:-1] + X[1:-1, 2:] + X[1:-1, :-2]) * .1
    V, T = lamina_(X, np.maximum(2.1 + 1.25 * lobulos(n, K, 1.1, 1.0, 5), .8) * np.interp(sa, [0, .12, 1], [.5, 1, .9])[None]); pon('om_may', V, orienta(V, T), True)
    n, K = 60, 16; s = np.linspace(2, LS * .33, n); th = np.linspace(math.pi + .7, math.pi, n); P = sup(s, th, -.6); H = np.linspace([88, 1178, -15], [91, 1150, -8], n); f = (.62 + .06 * np.sin(np.linspace(0, 20, n)))[:, None, None]; t = np.linspace(0, 1, K)[None, :, None]; X = P[:, None] + (H - P)[:, None] * t * f; X = X + np.array([5., 0, -4]) * np.sin(np.pi * t * .8)
    for _ in range(14): Y = X[:, 1:].reshape(-1, 3); d = np.maximum(1.4 - muestra(O, G, Y), 0)[:, None]; X[:, 1:] = (Y + grad(O, G, Y, 1.4) * d * .6).reshape(n, K - 1, 3); X[1:-1, 1:-1] = X[1:-1, 1:-1] * .6 + (X[2:, 1:-1] + X[:-2, 1:-1] + X[1:-1, 2:] + X[1:-1, :-2]) * .1
    V, T = lamina_(X, 1.3 + .5 * lobulos(n, K, 1., 1.3, 8)); pon('om_gesp', V, orienta(V, T), True)
    # líneas de referencia sobre la superficie: no son estructuras, señalan las curvaturas y las escotaduras
    li = lambda n, P, r=.85: pon(n, *(lambda V, T: (V, orienta(V, T)))(*vaso(np.c_[P, np.full(len(P), r)], 1.2, 10))); li('r_men', sup(np.linspace(21, LS - 2, 90), 0., .5)); C0 = AS[0, :3]; N = np.array([31., 1214, 14]) - C0; N = uni(N[None])[0]; e = uni(np.array([[0, 1., -.12]]))[0]; f = -enS(0)[1][0]; ang = np.linspace(0, 1, 40)[:, None]; dome = uni(np.where(ang < .5, N * (1 - 2 * ang) + e * 2 * ang, e * (2 - 2 * ang) + f * (2 * ang - 1))); li('r_may', np.concatenate([rayo(np.repeat(C0[None], 40, 0), dome, .5), sup(np.linspace(1.5, LS - 2, 150), math.pi, .5)]))
    def aro(y): j = int(np.abs(AE[:, 1] - y).argmin()); T_ = uni((AE[j + 3, :3] - AE[j - 3, :3])[None])[0]; e1 = uni(np.cross(T_, [0, 0, 1.])[None])[0]; e2 = np.cross(T_, e1); h = np.linspace(0, 2 * math.pi, 49); return vaso(np.c_[AE[j, :3] + (AE[j, 3] + 1.1) * (np.cos(h)[:, None] * e1 + np.sin(h)[:, None] * e2), 0 * h + .8], 1.2, 10)
    V, T = junta([aro(y) for y in (1461, 1371, 1350, 1239)]); pon('r_est', V, orienta(V, T)); LIN['est'] = [AE[int(np.abs(AE[:, 1] - y).argmin()), :3] for y in (1461, 1371, 1350, 1239)]
    li('r_inc', sup(LS - 74 + 0 * np.linspace(-1, 1, 22), np.linspace(-.75, .75, 22), .6), 1.); q = np.linspace(-1, 1, 26)[:, None]; P0, C1 = rayo(C0, dome[3], .3)[0], np.array([29., 1206., 15.]); D_ = uni(np.array([31., 1220., 14.])[None] - C1 + np.array([0, 0, 1.]) * q * 16); li('r_esc', rayo(np.repeat(C1[None], 26, 0), D_, .5), 1.)
    LIN['ang'] = sup(LS - 72, 0., 1.)[0]; LIN['esc'] = rayo(C0, dome[3], .8)[0]; guarda('omentos')
# ════════ hernia de hiato por deslizamiento: el mismo cálculo que trDef de estomago.js ════════
# Cada punto lleva su sitio (_h, mm) en una curva que baja por el esófago, pasa el hiato y entra en el estómago. Al herniarse, el sitio sube por la curva y el punto gira con ella;
# cerca del hiato su distancia a la curva no puede pasar de HR, y hacia atrás, de lo que dejan los pilares. El músculo se aparta de la misma curva hasta HR + 2,2: así el estómago pasa por el hiato, no a través del músculo.
HP = [(.7, 1455, 0), (.7, 1430, -6.5), (.7, 1405, -14), (.8, 1386, -19), (.9, 1371, -22.5), (.9, 1352, -26.9), (1.3, 1336, -29.4), (1.4, 1312, -28.5), (1.4, 1288, -23.8), (1, 1266, -16.5), (.9, 1250, -10.2), (1.6, 1238, -5), (4.4, 1226, 1.4), (10, 1216, 7.4), (18, 1207, 13), (28, 1199, 18), (40, 1189, 25), (50, 1176, 35), (54, 1160, 45), (47, 1143, 54), (36, 1129, 61), (21, 1121, 64.5)]
HM = .6; HPA = 6.; HR = 15.; HSU = 70.5
_h = spl([(*p, 1.) for p in HP], .5)[:, :3]; _l = np.r_[0, np.cumsum(np.linalg.norm(np.diff(_h, axis=0), axis=1))]; HC = np.stack([np.interp(np.arange(0, _l[-1], HPA), _l, _h[:, q]) for q in range(3)], 1)   # la curva, un punto cada HPA mm
HI = float(_l[np.abs(_h[:, 1] - 1240).argmin()]); HK = float(_l[np.abs(_h[:, 1] - 1206).argmin()])   # sitio del hiato y del cardias
def hcur(s, h=0.):
    """punto y tangente de la curva en el sitio s; con h la curva se adelanta un poco en el hiato, para no empujar la aorta"""
    x = np.clip(s / HPA, 0, len(HC) - 1.001); f = lambda x: (lambda i, t: HC[i] * (1 - t) + HC[i + 1] * t)(np.floor(np.clip(x, 0, len(HC) - 1.001)).astype(int), (np.clip(x, 0, len(HC) - 1.001) % 1)[:, None]); return f(x) + np.array([1., 0, 11.3]) * (h * np.exp(-((s - HI - 30) / 40) ** 2))[:, None], uni(f(x + 1.) - f(x - 1.))
def hsit(V): k = np.empty(len(V)); D = [np.linalg.norm(V[i:i + 20000, None] - HC[None], axis=2) for i in range(0, len(V), 20000)]; return np.concatenate([(lambda w: (w * np.arange(len(HC))).sum(1) / w.sum(1) * HPA)(np.exp(-(d - d.min(1, keepdims=True)) / 4.)) for d in D])
def hest(V, s, h, k=0.):
    """puntos del esófago y del estómago con la hernia h (0–1); k = 1 en la cara de dentro, que se recoge hacia la curva para no cruzar la de fuera donde el hiato las aprieta"""
    d = HSU * h * ss(HI - 205, HI + 6, s) * (1 - ss(HK + 6, HK + 104, s)); s2 = s - d; C, t = hcur(s); C2, t2 = hcur(s2, h); o = V - C; v = np.cross(t, t2); c = (t * t2).sum(1, keepdims=True); o = o * c + np.cross(v, o) + v * (v * o).sum(1, keepdims=True) / (1 + c); o0 = o.copy(); w = ss(HK + 60, HK + 108, s)[:, None]  # del cuerpo bajo al píloro nada se estrecha
    z = s2 - HI; ab = 200 * (1 - ss(0, .25, h)) ** 2; b = 6.5 + .01 * (z - 28) ** 2 + ab; a = np.maximum(-o[:, 2], 0); o[:, 2] += a - a * (1 + (a / b) ** 2) ** -.5; r = np.linalg.norm(o, axis=1); L = HR + np.where(z < 0, .03 * z ** 2, .008 * z ** 2); L = np.minimum(L, 90.) + ab; return C2 + o * ((1 + (r / L) ** 2) ** -.5 * (1 - HM * k * ss(0, .2, h)))[:, None] * (1 - w) + o0 * w
def hdia(V, h):
    """el hiato se ensancha: el músculo se aparta de la curva"""
    s = hsit(V); C, t = hcur(s, h); o = V - C; r = np.linalg.norm(o, axis=1); R = (HR + 2.2) * ss(0, .3, h) * (1 - ss(18, 46, np.abs(s - HI))); return C + (V - C) * (((r ** 3 + R ** 3) ** (1 / 3)) / r)[:, None]
def v_vecinos():
    """órganos vecinos, del atlas; el diafragma se recorta a su parte central y se le abre el hiato a la medida del esófago"""
    for n, k, t in (('i_hig', 'higado', 10000), ('i_baz', 'bazo', 1300), ('i_pan', 'pancreas', 5000), ('i_ves', 'vesicula', 700)): V, T = atlas(k); pon(n, *(reduce_(V, T, t) if len(T) > t else (V, T)))
    V, T = junta([atlas('traquea'), atlas('bron_i'), atlas('bron_d')]); pon('i_tra', V, T)
    G = rejilla([-22, 1066, -62], [46, 1402, 42], .9); F = suav(np.minimum.reduce([sdf(*atlas(k), G, 9.) for k in ('aorta_t', 'aorta_a', 'arco')]), 3); E = []   # por debajo del cayado las dos mallas del atlas se solapan y hacen un escalón: se rehace el tubo con su propio eje
    for j in range(0, int((1322 - G.lo[1]) / G.h), 4):
        q = np.argwhere(F[:, j] < 0)
        if len(q) > 30: E.append((*(G.lo[0] + q[:, 0].mean() * G.h, G.lo[1] + j * G.h, G.lo[2] + q[:, 1].mean() * G.h), min(math.sqrt(len(q) * G.h ** 2 / math.pi), 11.)))
    E = np.array(E); E = alisa(np.c_[E[:, :3], np.minimum(E[:, 3], np.median(E[:, 3]) * 1.12)], 14); LIN['aor'] = E[::4]; F = np.where(G.Y > 1312, mn(F, campo_tubos(G, segs(E[::2]), 0, margen=9.)), campo_tubos(G, segs(E[::2]), 0, margen=9.)); V, T = M_(np.maximum(suav(F, 3), 1072 - G.Y).astype(f32), G, 14000, 2); pon('i_aor', V, T)
    # duodeno: sigue al bulbo
    j = int(np.abs(sS - LS - 19).argmin()); G = rejilla([-70, 1036, 0], [46, 1150, 66], .8); DU = spl(DUO_, .5); i0 = int(np.linalg.norm(DU[:, :3] - AS[j, :3], axis=1).argmin()); tg = uni((DU[i0 + 4, :3] - DU[i0 - 4, :3])[None])[0]; d = DU[max(i0 - 10, 0):]; F = campo_tubos(G, segs(d[::4]), 0, margen=9.); W_ = np.maximum(F, -(F + 2.8)); s0 = DU[i0, :3]; co = (G.X - s0[0]) * tg[0] + (G.Y - s0[1]) * tg[1] + (G.Z - s0[2]) * tg[2]; le = (G.X - s0[0]) ** 2 + (G.Y - s0[1]) ** 2 + (G.Z - s0[2]) ** 2; e = d[-1, :3]; te = uni((d[-1, :3] - d[-9, :3])[None])[0]; c2 = (G.X - e[0]) * te[0] + (G.Y - e[1]) * te[1] + (G.Z - e[2]) * te[2]; l2 = (G.X - e[0]) ** 2 + (G.Y - e[1]) ** 2 + (G.Z - e[2]) ** 2; F = np.maximum.reduce([W_, np.where(le < 400, .05 - co, -9), np.where(l2 < 400, c2, -9)]).astype(f32); V, T = M_(F, G, 16000, 1); pon('i_duo', V, T, True); LIN['duo'] = d[::8, :4]
    G = rejilla([-46, 1036, -50], [60, 1266, 32], .7); F = suav(sdf(*atlas('diafragma'), G, 9.), 3) - .25; h = campo_tubos(G, segs(AE[(AE[:, 1] < 1262)][::4]), 0, margen=9.); ao = sdf(*PZ['i_aor'], G, 9.); arco = (1 - np.sqrt(((G.X - 10.5) / 11) ** 2 + ((G.Y - 1150) / np.where(G.Y > 1150, 26, 20)) ** 2)) * 11; F = sX(sX(F, 1.1 - h, 1.2), mx(.5 - ao, -3), 1.); F = sX(F, arco.astype(f32), 2.);   # hiato aórtico: arco liso por encima del tronco celíaco; sin él la aorta deja el borde del pilar en jirones
    cu = np.sqrt(((G.X - 6) / 44) ** 2 + ((G.Z + 8) / 34) ** 2) - 1 + .03 * np.sin(G.X * .22) ; F = np.maximum(F, cu * 40).astype(f32); V, T = malla_tri(F + .9, G); F = suav(mn(sdf(V, T, G, 5.) - .9, mx(F, 6 - ao)).astype(f32), 3)   # junto a la aorta se quita lo que mide menos de 1,8 mm: borde sin flecos
    V, T = M_(F.astype(f32), G, 26000, 2); pon('dia', V, T, True, _ax=V * 0, _u=V[:, 0] * 0 + 5, _h=hsit(V)); LIN['her'] = dict(c=HC, p=HPA, hi=HI, hk=HK, su=HSU, r=HR, hm=HM, h0=float(sE[np.abs(AE[:, 1] - 1455).argmin()])); guarda('vecinos')
def suav(F, n):
    for _ in range(n):
        for a in range(3): b = np.moveaxis(F, a, 0); c = b.copy(); c[1:-1] = (b[:-2] + 2 * b[1:-1] + b[2:]) / 4; F = np.ascontiguousarray(np.moveaxis(c, 0, a))
    return F
ETAPAS = ['organo', 'capas', 'vasos', 'omentos', 'vecinos', 'pared', 'glandula']
def v_glb():
    bpy.ops.wm.read_factory_settings(use_empty=True); n = 0; J = {}
    for e in ETAPAS:
        if not os.path.exists(g_(e + '.npz')): print('   falta', e); continue
        D = np.load(g_(e + '.npz')); J[e] = json.load(open(g_(e + '.json'))) if os.path.exists(g_(e + '.json')) else {}
        for k in sorted({q[:-2] for q in D.files if q.endswith('.V')}):
            V = D[k + '.V'] * .001; T = D[k + '.T']; n += len(T); me = bpy.data.meshes.new(k); me.from_pydata(np.stack([V[:, 0], -V[:, 2], V[:, 1]], 1).tolist(), [], T.tolist()); me.polygons.foreach_set('use_smooth', [True] * len(T))
            if k + '._ax' in D.files: at = me.attributes.new('_ax', 'FLOAT_VECTOR', 'POINT'); at.data.foreach_set('vector', (D[k + '._ax'] * .001).astype(f32).ravel())
            if k + '._u' in D.files: at = me.attributes.new('_u', 'FLOAT', 'POINT'); at.data.foreach_set('value', D[k + '._u'].astype(f32))   # estómago 0–1, esófago 2–3, diafragma 5
            if k + '._h' in D.files: at = me.attributes.new('_h', 'FLOAT', 'POINT'); at.data.foreach_set('value', D[k + '._h'].astype(f32))   # sitio en la curva de la hernia, mm
            if k + '._p' in D.files: at = me.attributes.new('_p', 'FLOAT', 'POINT'); at.data.foreach_set('value', (D[k + '._p'] * .001).astype(f32))   # alto del pliegue
            if k + '.co' in D.files: at = me.color_attributes.new('Color', 'FLOAT_COLOR', 'POINT'); at.data.foreach_set('color', np.c_[np.clip(D[k + '.co'], 0, 1), np.ones(len(V))].astype(f32).ravel())
            me.validate(); me.update(); k in D['filo_'] and me.set_sharp_from_angle(angle=math.radians(50)); bpy.context.scene.collection.objects.link(bpy.data.objects.new(k, me))
    S = os.path.join(RAIZ, 'disecar', 'modelos', 'estomago.glb'); bpy.ops.export_scene.gltf(filepath=S, export_format='GLB', export_yup=True, export_apply=False, export_attributes=True, export_materials='NONE', export_draco_mesh_compression_enable=True, export_draco_mesh_compression_level=6, export_draco_position_quantization=15, export_draco_normal_quantization=9, export_draco_generic_quantization=11)
    r1 = lambda x: round(float(x), 2) if isinstance(x, (int, float)) else {k: r1(v) for k, v in x.items()} if isinstance(x, dict) else [r1(v) for v in x]
    json.dump({e: r1(J[e]) for e in J if J[e]}, open(S[:-4] + '_lin.json', 'w', newline=''), separators=(',', ':')); print('TOTAL triángulos', n, 'bytes', os.path.getsize(S), os.path.getsize(S[:-4] + '_lin.json'))
def v_verforma():
    G = Ge; D = forma_(); P = lambda n, F, t: pon(n, *M_(F.astype(f32), G, t, 1)); P('fuera', D['O'], 30000); P('pared', mx(mx(D['O'], -D['L']), G.Z - (40 - (G.X - 40) * .15 - (G.Y - 1160) * .5)), 90000); guarda('verforma')
if __name__ == '__main__':
    os.makedirs(TR, exist_ok=True)
    for e in sys.argv[sys.argv.index('--') + 2:]:
        t = time.time(); print('==', e, flush=True)
        if 'v_' + e not in globals(): import estomago_micro as IM; getattr(IM, 'v_' + e)()
        else: globals()['v_' + e]()
        print('   s', round(time.time() - t), flush=True)
