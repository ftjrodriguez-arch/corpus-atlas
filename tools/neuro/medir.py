#!/usr/bin/env python3
"""B11.1 · Mide las piezas transferidas contra las del hombre: (a) dentro de su contenedor (fracción de vértices dentro, por paridad de rayos),
(b) solapamiento con piezas que no deben invadir (vértices dentro de ellas) y (c) distancia del centroide a su contenedor.
Uso: python tools/neuro/medir.py TRABAJO   (lee hombre.json y k_piezas.json; escribe tools/neuro/medidas.json)"""
import json, os, sys
import numpy as np
TR = sys.argv[1]; AQUI = os.path.dirname(os.path.abspath(__file__))
H = json.load(open(os.path.join(TR, 'hombre.json'), encoding='utf-8')); K = json.load(open(os.path.join(TR, 'k_piezas.json')))
def malla(i): d = H[i]; return np.array(d['v'], float).reshape(-1, 3), np.array(d['i'], int).reshape(-1, 3)
def muestra(i, n=2500):
    V, T = malla(i); r = np.random.default_rng(3); t = r.choice(len(T), n); u = r.random((n, 2)); f = u.sum(1) > 1; u[f] = 1 - u[f]
    return V[T[t, 0]] + u[:, :1] * (V[T[t, 1]] - V[T[t, 0]]) + u[:, 1:] * (V[T[t, 2]] - V[T[t, 0]])
def dentro(P, V, T, dirv):
    o = V[T[:, 0]]; e1 = V[T[:, 1]] - o; e2 = V[T[:, 2]] - o; r = np.zeros(len(P), int)
    d = np.array(dirv, float); d /= np.linalg.norm(d); h = np.cross(d, e2); a = (e1 * h).sum(1); ok = np.abs(a) > 1e-12
    for s in range(0, len(P), 300):
        Q = P[s:s + 300]; sv = Q[:, None, :] - o[None]; u = (sv * h[None]).sum(2) / np.where(ok, a, 1)[None]
        q = np.cross(sv, e1[None]); v = (q * d).sum(2) / np.where(ok, a, 1)[None]; t = (q * e2[None]).sum(2) / np.where(ok, a, 1)[None]
        r[s:s + 300] = ((u >= 0) & (u <= 1) & (v >= 0) & (u + v <= 1) & (t > 1e-9) & ok[None]).sum(1)
    return r % 2 == 1
def dentro2(P, ids):
    res = np.zeros(len(P), bool)
    for i in ids:
        V, T = malla(i); a = dentro(P, V, T, [0.31, 0.77, 0.55]); b = dentro(P, V, T, [-0.62, 0.21, 0.75]); res |= (a & b)
    return res
def dmin(P, ids):
    V = np.vstack([malla(i)[0] for i in ids]); return np.sqrt(((P[:, None, :] - V[None]) ** 2).sum(2).min(1))
# contenedor: ids del hombre por (grupo/nombre, lado); prohibidos: piezas que no debe invadir
D = {'derecho': 0, 'izquierdo': 1}
TAL = (['n2994'], ['n2995']); MID = (['n3022'], ['n3025']); HIP = (['n2963'], ['n2964']); RN = (['n3016'], ['n3015']); PUT = (['n2970'], ['n2971']); CAU = (['n2968'], ['n2969']); PAL = (['n2972'], ['n2973'])
LEN = (['n2974'], ['n2975']); CER = (['n3374', 'n3375', 'n3376', 'n3378', 'n3380', 'n3381', 'n3382', 'n3383', 'n3384', 'n3291', 'n3292', 'n3296', 'n3299', 'n3300', 'n3303', 'n3305', 'n3306', 'n3307'],
 ['n3290', 'n3293', 'n3294', 'n3297', 'n3301', 'n3302', 'n3304', 'n3308', 'n3309', 'n3291', 'n3292', 'n3296', 'n3299', 'n3300', 'n3303', 'n3305', 'n3306', 'n3307'])
REGLAS = {  # nombre: (contenedor, [prohibidos])
 'thalamus': (TAL, [RN, PUT, CAU, PAL]),
 'Substantia nigra': (MID, [RN, TAL]), 'Subthalamic nucleus': (None, [RN, TAL, PUT, PAL]), 'Claustrum': (None, [PUT, PAL, LEN, CAU, TAL]),
 'Nucleus accumbens': (None, [TAL, PAL]), 'hippocampus': (HIP, [TAL]), 'Deep cerebellar nuclei': (CER, [TAL]),
 'globus pallidus': (PAL, [TAL, CAU]),
}
SEPARAR = '--separar' in sys.argv
def separa(P, T, ids):
    """mueve a la superficie (+0,15 mm hacia fuera) los vértices que están dentro de las piezas ids, y suaviza solo lo movido"""
    ins = dentro2(P, ids)
    if not ins.any(): return P, 0
    S_ = np.vstack([muestra(i, 6000) for i in ids]); Q = P.copy()
    for k in np.where(ins)[0]:
        d = np.sqrt(((S_ - P[k]) ** 2).sum(1)); j = d.argmin(); v = S_[j] - P[k]; Q[k] = S_[j] + v / (np.linalg.norm(v) + 1e-9) * 0.15
    mov = ins.copy(); nb = [[] for _ in range(len(P))]
    for a, b, c in T:
        nb[a] += [b, c]; nb[b] += [a, c]; nb[c] += [a, b]
    for _ in range(3):
        R = Q.copy()
        for k in np.where(mov)[0]:
            if nb[k]: R[k] = 0.5 * Q[k] + 0.5 * np.mean(Q[nb[k]], 0)
        Q = R
    return Q, int(ins.sum())
out = []
for p in K:
    L = D[p['lado']]; P = np.array(p['v'], float).reshape(-1, 3); en = p['en']
    r = next((v for k, v in REGLAS.items() if k.lower() in en.lower()), None)
    if r is None: continue
    cont, proh = r
    if SEPARAR:
        T = np.array(p['i'], int).reshape(-1, 3)
        for pr in proh:
            P, nmov = separa(P, T, pr[L])
        p['v'] = np.round(P, 2).ravel().tolist()
    m = {'f': p['f'], 'en': en, 'lado': p['lado'], 'vertices': len(P)}
    if cont:
        S_ = np.vstack([muestra(i) for i in cont[L]]); ins0 = dentro2(P, cont[L]); do = np.sqrt(((P[~ins0][:, None, :] - S_[None]) ** 2).sum(2).min(1)) if (~ins0).any() else np.zeros(1)
        m['fuera_media_mm'] = round(float(do.mean()), 2); m['fuera_max_mm'] = round(float(do.max()), 2)
    if cont: ins = dentro2(P, cont[L]); m['dentro_contenedor_%'] = round(100 * float(ins.mean()), 1); m['dist_centroide_a_contenedor_mm'] = round(float(dmin(P.mean(0, keepdims=True), cont[L])[0]), 2); m['centroide_dentro'] = bool(dentro2(P.mean(0, keepdims=True), cont[L])[0])
    for pr in proh:
        ids = pr[L]; ins = dentro2(P, ids); m['en_%s_%%' % ids[0]] = round(100 * float(ins.mean()), 1)
    out.append(m)
if SEPARAR: json.dump(K, open(os.path.join(TR, 'k_piezas.json'), 'w'), separators=(',', ':'))
json.dump(out, open(os.path.join(AQUI, 'medidas.json'), 'w'), indent=1, ensure_ascii=False)
for m in out: print(m)
