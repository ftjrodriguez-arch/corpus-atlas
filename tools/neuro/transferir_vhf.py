#!/usr/bin/env python3
"""B11.1 · Transferencia al hombre de las piezas del Visible Human Female que le faltan (solo numpy; sin primitivas).

Registra las mallas de la mujer (f…, data/fem.json) sobre el encéfalo del hombre (Z-Anatomy) y escribe las piezas transferidas (ids k1…).
Método (mismo enfoque que tools/hra14 y tools/rinon_hra): 1) semejanza (escala uniforme + giro + traslación, Umeyama) por ICP recortado entre las
superficies homólogas de las dos cabezas (tálamo, caudado, putamen, pálido, ventrículos laterales, hipocampo, amígdala, III y IV ventrículo, mesencéfalo,
puente, bulbo y cerebelo); 2) deformación suave (thin-plate, núcleo biarmónico r en 3D, con regularización) calculada con puntos de control sobre esas
superficies, sin tocar las piezas que ya tiene el hombre. Se mide el error (distancia superficie–superficie, media y p95) y que la deformación no se
pliegue (determinante del jacobiano > 0 en todos los vértices).
Uso (desde la raíz; antes, con el servidor en marcha: node tools/neuro/volcar.js <TRABAJO> http://localhost:PUERTO/index.html):
  python tools/neuro/transferir_vhf.py TRABAJO            # lee TRABAJO/hombre.json y TRABAJO/mujer.json; escribe TRABAJO/k_piezas.json y tools/neuro/registro.json
  "X:/software/Blender 5.2/blender.exe" -b -P tools/neuro/exportar_glb.py -- TRABAJO/k_piezas.json data/neuro_k.glb
Coordenadas: atlas (x, y, z) en mm; x < 0 = lado derecho del paciente."""
import json, os, sys
import numpy as np

TR = sys.argv[1]; AQUI = os.path.dirname(os.path.abspath(__file__))
rng = np.random.default_rng(7)
H = json.load(open(os.path.join(TR, 'hombre.json'), encoding='utf-8'))
M = json.load(open(os.path.join(TR, 'mujer.json'), encoding='utf-8'))
F = {k: v for k, v in M.items() if k[0] == 'f'}
byname = {}
for k, v in F.items():
    byname.setdefault((v['n'], v['s']), []).append(k)

def fid(n, lado):  # id de la mujer por nombre inglés y lado ('derecho'/'izquierdo'/'')
    r = byname.get((n, lado)) or byname.get((n, ''))
    if not r: raise SystemExit('falta ' + n + ' ' + lado)
    return r[0]

def malla(d):
    V = np.array(d['v'], float).reshape(-1, 3); T = np.array(d['i'], int).reshape(-1, 3) if d['i'] else None
    return V, T

def muestra(ids, D, n):
    """puntos sobre la superficie (por área) de la unión de las piezas"""
    P = []; A = []
    for i in ids:
        V, T = malla(D[i]); a = V[T[:, 1]] - V[T[:, 0]]; b = V[T[:, 2]] - V[T[:, 0]]
        ar = np.linalg.norm(np.cross(a, b), axis=1) / 2; P.append((V, T, ar)); A.append(ar.sum())
    tot = sum(A); out = []
    for (V, T, ar), s in zip(P, A):
        k = max(20, int(n * s / tot)); t = rng.choice(len(T), k, p=ar / ar.sum())
        u = rng.random((k, 2)); f = u.sum(1) > 1; u[f] = 1 - u[f]
        out.append(V[T[t, 0]] + u[:, :1] * (V[T[t, 1]] - V[T[t, 0]]) + u[:, 1:] * (V[T[t, 2]] - V[T[t, 0]]))
    return np.vstack(out)

def nn(A, B, ch=2000):
    d = np.empty(len(A)); j = np.empty(len(A), int)
    for s in range(0, len(A), ch):
        D2 = ((A[s:s + ch, None, :] - B[None, :, :]) ** 2).sum(2); j[s:s + ch] = D2.argmin(1); d[s:s + ch] = np.sqrt(D2.min(1))
    return d, j

# pares homólogos: (nombre, [nombres de la mujer], [ids del hombre derecho], [ids del hombre izquierdo]); los medios van en lado ''
PARES = [
 ('Tálamo', ['Thalamus'], ['n2994'], ['n2995']),
 ('Caudado', ['Head of caudate nucleus', 'Body of caudate nucleus', 'Tail of caudate nucleus'], ['n2968'], ['n2969']),
 ('Putamen', ['Putamen'], ['n2970'], ['n2971']),
 ('Pálido', ['Lateral (external) globus pallidus', 'Medial (internal) globus pallidus'], ['n2972'], ['n2973']),
 ('Ventrículo lateral', ['Frontal horn of lateral ventricle', 'Body of lateral ventricle', 'Occipital horn of lateral ventricle', 'Temporal horn of lateral ventricle', 'Atrium of lateral ventricle'], ['n2984'], ['n2985']),
 ('Hipocampo', ['Head of hippocampus', 'Body of hippocampus', 'Tail of hippocampus'], ['n2963'], ['n2964']),
 ('Amígdala', ['Amygdaloid complex'], ['n2965'], ['n2966']),
 ('Mesencéfalo', ['Tegmentum of midbrain', 'Crus cerebri', 'Superior colliculus', 'Inferior colliculus'], ['n3022'], ['n3025']),
 ('Puente', ['Basilar part of pons', 'Tegmentum of pons'], ['n3034'], ['n3035']),
 ('Bulbo', ['Pyramid of medulla oblongata', 'Tegmentum of medulla oblongata', 'Inferior olive'], ['n3418'], ['n3038']),
]
MEDIOS = [
 ('III ventrículo', ['Third ventricle'], ['n3000']),
 ('IV ventrículo', ['Fourth ventricle'], ['n3036']),
 ('Cerebelo', ['Vermis of cerebellum', 'Paravermis (zona intermedia) del cerebelo'], None),
]
CBM = ['n3290', 'n3291', 'n3292', 'n3293', 'n3294', 'n3296', 'n3297', 'n3299', 'n3300', 'n3301', 'n3302', 'n3303', 'n3304', 'n3305', 'n3306', 'n3307', 'n3308', 'n3309',
       'n3374', 'n3375', 'n3376', 'n3378', 'n3380', 'n3381', 'n3382', 'n3383', 'n3384']
parejas = []  # (nombre, ids mujer, ids hombre)
for nom, nf, dr, iz in PARES:
    for lado, mh in (('derecho', dr), ('izquierdo', iz)):
        parejas.append((nom + ' ' + lado[:3], [fid(n, lado) for n in nf], mh))
parejas.append(('III ventrículo', [fid('Third ventricle', 'derecho'), fid('Third ventricle', 'izquierdo')], ['n3000']))
parejas.append(('IV ventrículo', [fid('Fourth ventricle', 'derecho'), fid('Fourth ventricle', 'izquierdo')], ['n3036']))
parejas.append(('Cerebelo', [fid(n, l) for n in ('Vermis of cerebellum', 'Paravermis of cerebellum', 'Lateral hemisphere of cerebellum') for l in ('derecho', 'izquierdo')], CBM))

S = [(nom, muestra(f, F, 500), muestra(h, H, 500)) for nom, f, h in parejas]
print('pares', len(S), 'puntos mujer', sum(len(s[1]) for s in S))

def umeyama(X, Y):
    mx, my = X.mean(0), Y.mean(0); Xc, Yc = X - mx, Y - my
    U, D, Vt = np.linalg.svd(Yc.T @ Xc / len(X)); Sg = np.eye(3)
    if np.linalg.det(U) * np.linalg.det(Vt) < 0: Sg[2, 2] = -1
    R = U @ Sg @ Vt; s = (D * np.diag(Sg)).sum() / Xc.var(0).sum(); return s, R, my - s * R @ mx

def corr(Xw, trim):
    """para cada punto de la mujer (ya transformado), el punto más cercano de su par en el hombre; descarta el peor (1-trim)"""
    xs, ys, ds = [], [], []
    for (nom, xf, xh), a, b in zip(S, np.cumsum([0] + [len(s[1]) for s in S])[:-1], np.cumsum([len(s[1]) for s in S])):
        X = Xw[a:b]; d, j = nn(X, xh); k = d <= np.quantile(d, trim)
        xs.append(X[k]); ys.append(xh[j[k]]); ds.append(d)
    return np.vstack(xs), np.vstack(ys), ds

X0 = np.vstack([s[1] for s in S])
# 1) semejanza por ICP recortado
s, R, t = 1.0, np.eye(3), np.vstack([s_[2] for s_ in S]).mean(0) - X0.mean(0)
for it in range(40):
    Xw = s * X0 @ R.T + t
    # los puntos recortados se emparejan con su índice original: se recalcula la semejanza con todos los pares conservados
    xs, ys = [], []
    for (nom, xf, xh), a, b in zip(S, np.cumsum([0] + [len(q[1]) for q in S])[:-1], np.cumsum([len(q[1]) for q in S])):
        d, j = nn(Xw[a:b], xh); k = d <= np.quantile(d, 0.8); xs.append(X0[a:b][k]); ys.append(xh[j[k]])
    s, R, t = umeyama(np.vstack(xs), np.vstack(ys))
Xs = s * X0 @ R.T + t
print('semejanza: escala %.4f, giro %.2f°' % (s, np.degrees(np.arccos(np.clip((np.trace(R) - 1) / 2, -1, 1)))))
def error(Xw):
    out = {}
    for (nom, xf, xh), a, b in zip(S, np.cumsum([0] + [len(q[1]) for q in S])[:-1], np.cumsum([len(q[1]) for q in S])):
        d1, _ = nn(Xw[a:b], xh); d2, _ = nn(xh, Xw[a:b]); d = np.r_[d1, d2]
        out[nom] = [round(float(d.mean()), 2), round(float(np.quantile(d, .95)), 2)]
    return out
E_sim = error(Xs)

# 2) deformación suave multiescala: sumas de gaussianas (núcleo definido positivo; con el núcleo r de la thin-plate sin sus restricciones
#    polinómicas el ajuste por mínimos cuadrados no es convexo y se dispara). Cada fase recalcula las correspondencias recortadas.
def fps(P, k):
    idx = [0]; d = np.linalg.norm(P - P[0], axis=1)
    for _ in range(k - 1):
        i = int(d.argmax()); idx.append(i); d = np.minimum(d, np.linalg.norm(P - P[i], axis=1))
    return np.array(idx)
def kern(A, B, sg): return np.exp(-((A[:, None, :] - B[None, :, :]) ** 2).sum(2) / (2 * sg * sg))
class Gauss:
    def __init__(s_, C, sg, Xs_, Ys_, lam):
        K = kern(Xs_, C, sg); n = len(C)
        s_.W = np.linalg.solve(K.T @ K + lam * len(Xs_) * np.eye(n), K.T @ (Ys_ - Xs_)); s_.C = C; s_.sg = sg
    def __call__(s_, X):
        out = np.empty_like(X)
        for a in range(0, len(X), 4000):
            Z = X[a:a + 4000]; out[a:a + 4000] = Z + kern(Z, s_.C, s_.sg) @ s_.W
        return out
Xc = Xs.copy(); cadena = []
for trim, sg, k, lam in [(0.7, 28.0, 120, 3e-3), (0.8, 18.0, 260, 1e-3), (0.9, 11.0, 520, 3e-4), (0.95, 7.0, 800, 1e-4)]:
    xs, ys, _ = corr(Xc, trim)
    T_ = Gauss(xs[fps(xs, k)], sg, xs, ys, lam); Xc = T_(Xc); cadena.append(T_)
E_tps = error(Xc)
def aplica(X): 
    Z = s * X @ R.T + t
    for T_ in cadena: Z = T_(Z)
    return Z

# 2b) refinamiento local por grupo (solo para las piezas que se transfieren): la semejanza global deja 1–3 mm de error en cada estructura;
#     cada grupo se ajusta además a su estructura vecina del hombre con gaussianas finas, para que quede dentro de ella y sin invadir a las de al lado.
def pares_ref(grupo, lado):
    L = 0 if lado == 'derecho' else 1
    f = lambda *ns: [fid(n, lado) for n in ns]
    if grupo == 'tal': return [(f('Thalamus'), [('n2994', 'n2995')[L]])]
    if grupo == 'gp': return [(f('Lateral (external) globus pallidus', 'Medial (internal) globus pallidus'), [('n2972', 'n2973')[L]])]
    if grupo == 'hip': return [(f('Head of hippocampus', 'Body of hippocampus', 'Tail of hippocampus'), [('n2963', 'n2964')[L]])]
    if grupo == 'mid': return [(f('Red nucleus'), [('n3016', 'n3015')[L]]), (f('Tegmentum of midbrain', 'Crus cerebri', 'Superior colliculus', 'Inferior colliculus'), [('n3022', 'n3025')[L]])]
    if grupo == 'str': return [(f('Putamen'), [('n2970', 'n2971')[L]]), (f('Head of caudate nucleus', 'Body of caudate nucleus', 'Tail of caudate nucleus'), [('n2968', 'n2969')[L]])]
    if grupo == 'cbn': return [(f('Vermis of cerebellum', 'Paravermis of cerebellum', 'Lateral hemisphere of cerebellum'), [x for x in CBM if int(x[1:]) in ((3374, 3375, 3376, 3378, 3380, 3381, 3382, 3383, 3384) if L == 0 else (3290, 3293, 3294, 3297, 3301, 3302, 3304, 3308, 3309)) or int(x[1:]) in (3291, 3292, 3296, 3299, 3300, 3303, 3305, 3306, 3307)])]
GRUPO = {'Substantia nigra': 'mid', 'Subthalamic nucleus': 'mid', 'Claustrum': 'str', 'Nucleus accumbens': 'str', 'Lateral (external) globus pallidus': 'gp', 'Medial (internal) globus pallidus': 'gp',
         'Head of hippocampus': 'hip', 'Body of hippocampus': 'hip', 'Tail of hippocampus': 'hip', 'Deep cerebellar nuclei': 'cbn'}
REF = {}; E_ref = {}
for g in ('tal', 'gp', 'hip', 'mid', 'str', 'cbn'):
    for lado in ('derecho', 'izquierdo'):
        pr = pares_ref(g, lado); cad = []; xs_all = []
        for fi, hi in pr:
            Xf = aplica(muestra(fi, F, 600)); Xh = muestra(hi, H, 600); d, j = nn(Xf, Xh); k = d <= np.quantile(d, .97); xs_all.append((Xf[k], Xh[j[k]]))
        xs = np.vstack([x[0] for x in xs_all]); ys = np.vstack([x[1] for x in xs_all])
        T_ = Gauss(xs[fps(xs, 120)], 9.0, xs, ys, 1.5e-3); REF[(g, lado)] = T_
        e = []
        for fi, hi in pr:
            Xf = T_(aplica(muestra(fi, F, 600))); Xh = muestra(hi, H, 600); d1, _ = nn(Xf, Xh); d2, _ = nn(Xh, Xf); e.append(round(float(np.r_[d1, d2].mean()), 2))
        E_ref[g + ' ' + lado[:3]] = e
print('error tras el refinamiento local (media, mm):', E_ref)
def aplica2(X, grupo, lado): return REF[(grupo, lado)](aplica(X))

# jacobiano en los vértices de las piezas transferidas
def jac_min(X, fn):
    h = 0.4; m = 1e9
    for a in range(0, len(X), 800):
        Z = X[a:a + 800]; J = np.stack([(fn(Z + np.eye(3)[k] * h) - fn(Z - np.eye(3)[k] * h)) / (2 * h) for k in range(3)], -1)
        m = min(m, np.linalg.det(J).min())
    return float(m)

# 3) piezas que se transfieren
def t_tal():
    n = ['Anterior nuclei of thalamus', 'Lateral dorsal nucleus of thalamus', 'Mediodorsal nucleus of thalamus', 'Nucleus reuniens of thalamus', 'Lateral posterior nucleus of thalamus', 'Pulvinar of thalamus',
         'Ventral anterior nucleus of thalamus', 'Ventral lateral nucleus of thalamus', 'Ventral posterolateral nucleus of thalamus', 'Ventral posteromedial nucleus of thalamus',
         'Centromedian nucleus of thalamus', 'Parafascicular nucleus of thalamus', 'Midline nuclei of thalamus']; return n
LISTA = [(n, 'tal') for n in t_tal()] + [(n, 'bas') for n in ['Substantia nigra', 'Claustrum', 'Nucleus accumbens', 'Subthalamic nucleus', 'Lateral (external) globus pallidus', 'Medial (internal) globus pallidus',
         'Head of hippocampus', 'Body of hippocampus', 'Tail of hippocampus', 'Deep cerebellar nuclei']]
piezas = []; reg = {'semejanza': {'escala': round(float(s), 4)}, 'error_semejanza_mm': E_sim, 'error_tps_mm': E_tps, 'piezas': {}}
for nom, grp in LISTA:
    for lado in ('derecho', 'izquierdo'):
        i = fid(nom, lado); V, T = malla(F[i]); g = GRUPO.get(nom, 'tal'); W = aplica2(V, g, lado)
        piezas.append({'f': i, 'en': nom, 'lado': lado, 'grupo': grp, 'v': np.round(W, 2).ravel().tolist(), 'i': T.ravel().tolist()})
jm = 1e9
for p in piezas:
    g = GRUPO.get(p['en'], 'tal'); V = malla(F[p['f']])[0]; jm = min(jm, jac_min(V[::2], lambda Z, g=g, l=p['lado']: aplica2(Z, g, l)))
reg['jacobiano_min'] = round(jm, 3); reg['error_refinado_media_mm'] = E_ref
reg['error_semejanza_media_mm'] = round(float(np.mean([v[0] for v in E_sim.values()])), 2); reg['error_tps_media_mm'] = round(float(np.mean([v[0] for v in E_tps.values()])), 2)
reg['error_tps_p95_max_mm'] = round(float(max(v[1] for v in E_tps.values())), 2)
json.dump(piezas, open(os.path.join(TR, 'k_piezas.json'), 'w'), separators=(',', ':'))
json.dump(reg, open(os.path.join(AQUI, 'registro.json'), 'w'), indent=1, ensure_ascii=False)
print(json.dumps({k: reg[k] for k in ('semejanza', 'jacobiano_min', 'error_semejanza_media_mm', 'error_tps_media_mm', 'error_tps_p95_max_mm')}))
for k in E_sim: print(' %-24s sim %s  tps %s' % (k, E_sim[k], E_tps[k]))
