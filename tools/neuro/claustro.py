#!/usr/bin/env python3
"""B11.1 · Rehace el claustro del hombre como lámina fina y lateral al putamen (solo numpy, sin primitivas).
La malla transferida del Visible Human (k29/k30) era un bloque de 15 mm de grosor que tapaba el putamen y bajaba con una cola al lóbulo temporal.
El claustro es una lámina de sustancia gris de 1–2 mm entre la cápsula externa (lateral al putamen) y la cápsula extrema (medial a la ínsula)
(PRO p. 337). Aquí se toma la cara lateral del putamen del hombre (Z-Anatomy), se desplaza hacia fuera por la normal (2,0 mm de cápsula externa; grosor 1,6 mm)
y se recorta con un contorno elíptico algo menor que el del putamen (sin cola; el putamen sigue viéndose por sus bordes). La lámina es un sólido cerrado.
Uso: python tools/neuro/claustro.py TRABAJO   (lee hombre.json y k_piezas.json; guarda el original en k_piezas_vhf.json; escribe k_piezas.json y tools/neuro/claustro.json)
Después: blender -b -P tools/neuro/exportar_glb.py -- TRABAJO/k_piezas.json data/neuro_k.glb  y  python tools/neuro/medir.py TRABAJO"""
import json, os, sys, shutil
import numpy as np
TR = sys.argv[1]; AQUI = os.path.dirname(os.path.abspath(__file__))
GAP, GROSOR, RAD = 2.0, 1.6, 0.75   # mm de cápsula externa, grosor de la lámina, radio del contorno elíptico respecto al medio rango del putamen
H = json.load(open(os.path.join(TR, 'hombre.json'), encoding='utf-8'))
orig = os.path.join(TR, 'k_piezas_vhf.json')
if not os.path.exists(orig): shutil.copy(os.path.join(TR, 'k_piezas.json'), orig)
K = json.load(open(orig))
PUT = {'derecho': 'n2970', 'izquierdo': 'n2971'}

def normales(V, T):
    n = np.cross(V[T[:, 1]] - V[T[:, 0]], V[T[:, 2]] - V[T[:, 0]]); N = np.zeros_like(V)
    for k in range(3): np.add.at(N, T[:, k], n)
    return N / (np.linalg.norm(N, axis=1, keepdims=True) + 1e-12), n

def lamina(lado):
    d = H[PUT[lado]]; V = np.array(d['v'], float).reshape(-1, 3); T = np.array(d['i'], int).reshape(-1, 3)
    N, nf = normales(V, T); vol = (V[T[:, 0]] * np.cross(V[T[:, 1]], V[T[:, 2]])).sum() / 6
    if vol < 0: N = -N; nf = -nf           # normales hacia fuera
    sgn = -1.0 if lado == 'derecho' else 1.0   # x < 0 = derecha del paciente: lateral = hacia −x en la derecha
    lat = N[:, 0] * sgn
    c = V.mean(0); y0, y1, z0, z1 = V[:, 1].min(), V[:, 1].max(), V[:, 2].min(), V[:, 2].max(); cy, cz = (y0 + y1) / 2, (z0 + z1) / 2; ry, rz = (y1 - y0) / 2, (z1 - z0) / 2
    # vértices de la cara lateral, dentro del contorno elíptico en (y, z)
    ok = (lat > 0.45) & ((((V[:, 1] - cy) / (RAD * ry)) ** 2 + ((V[:, 2] - cz) / (RAD * rz)) ** 2) <= 1.0)
    F = ok[T].all(1); Tp = T[F]
    # componente conexa más grande
    use = np.unique(Tp); m = {int(v): i for i, v in enumerate(use)}; Tp = np.vectorize(m.get)(Tp); Vp = V[use]; Np = N[use]
    par = list(range(len(use)))
    def f(a):
        while par[a] != a: par[a] = par[par[a]]; a = par[a]
        return a
    for a, b, cc in Tp: par[f(a)] = f(b); par[f(b)] = f(cc)
    raiz = np.array([f(i) for i in range(len(use))]); big = np.bincount(raiz).argmax(); Tp = Tp[raiz[Tp[:, 0]] == big]
    use2 = np.unique(Tp); m2 = {int(v): i for i, v in enumerate(use2)}; Tp = np.vectorize(m2.get)(Tp); Vp = Vp[use2]; Np = Np[use2]
    # suavizado suave de la normal (lámina lisa)
    nb = [[] for _ in range(len(Vp))]
    for a, b, cc in Tp: nb[a] += [b, cc]; nb[b] += [a, cc]; nb[cc] += [a, b]
    for _ in range(6):
        Q = Np.copy()
        for i in range(len(Vp)): Q[i] = Np[i] + np.mean(Np[nb[i]], 0)
        Np = Q / np.linalg.norm(Q, axis=1, keepdims=True)
    A = Vp + Np * GAP; B = Vp + Np * (GAP + GROSOR); n = len(Vp)
    # sólido cerrado: cara exterior B (orientación original), cara interior A (invertida) y pared por el borde
    cnt = {}
    for a, b, cc in Tp:
        for u, v in ((a, b), (b, cc), (cc, a)): cnt[(u, v)] = cnt.get((u, v), 0) + 1
    borde = [(u, v) for (u, v) in cnt if (v, u) not in cnt]
    F2 = [list(t + n) for t in Tp] + [[t[0], t[2], t[1]] for t in Tp]  # B = índices +n; A = índices originales invertidos
    for u, v in borde: F2 += [[u, v, v + n], [u, v + n, u + n]]
    Vs = np.vstack([A, B]); Fs = np.array(F2)
    vol2 = (Vs[Fs[:, 0]] * np.cross(Vs[Fs[:, 1]], Vs[Fs[:, 2]])).sum() / 6
    if vol2 < 0: Fs = Fs[:, ::-1]
    # medidas: grosor (distancia de cada vértice de B a la superficie A), distancia mínima al putamen, cobertura de la proyección lateral
    gro = np.linalg.norm(B - A, axis=1); dmin = np.sqrt(((Vs[::3, None, :] - V[None, ::2, :]) ** 2).sum(2).min(1)).min()
    cob = None
    return Vs, Fs, {'vertices': len(Vs), 'triangulos': len(Fs), 'grosor_mm': [round(float(gro.min()), 2), round(float(gro.mean()), 2), round(float(gro.max()), 2)],
        'distancia_min_al_putamen_mm': round(float(dmin), 2), 'borde_aristas': len(borde), 'volumen_mm3': round(abs(float(vol2)), 1),
        'extension_mm': [[round(float(a), 1), round(float(b), 1)] for a, b in zip(Vs.min(0), Vs.max(0))], 'putamen_extension_mm': [[round(float(a), 1), round(float(b), 1)] for a, b in zip(V.min(0), V.max(0))],
        'area_proyectada_lateral_vs_putamen': None}

def cobertura(Vs, Fs, lado):
    """fracción del área de la proyección lateral (plano y–z) del putamen que queda detrás de la lámina (trama de 0,5 mm)"""
    d = H[PUT[lado]]; V = np.array(d['v'], float).reshape(-1, 3); T = np.array(d['i'], int).reshape(-1, 3)
    def raster(V, T, g=0.5):
        y0, z0 = V[:, 1].min() - 1, V[:, 2].min() - 1; w = int((V[:, 1].max() - y0) / g) + 3; h = int((V[:, 2].max() - z0) / g) + 3
        return y0, z0, g, w, h
    y0, z0 = min(V[:, 1].min(), Vs[:, 1].min()) - 1, min(V[:, 2].min(), Vs[:, 2].min()) - 1; g = 0.5
    w = int((max(V[:, 1].max(), Vs[:, 1].max()) - y0) / g) + 3; h = int((max(V[:, 2].max(), Vs[:, 2].max()) - z0) / g) + 3
    def mask(V, T):
        M = np.zeros((h, w), bool); P = np.c_[(V[:, 1] - y0) / g, (V[:, 2] - z0) / g]
        for a, b, c in T:
            A, B, C = P[a], P[b], P[c]; xa, xb = int(min(A[0], B[0], C[0])), int(max(A[0], B[0], C[0])) + 1; ya, yb = int(min(A[1], B[1], C[1])), int(max(A[1], B[1], C[1])) + 1
            gx, gy = np.meshgrid(np.arange(xa, xb + 1) + .5, np.arange(ya, yb + 1) + .5); den = (B[1] - C[1]) * (A[0] - C[0]) + (C[0] - B[0]) * (A[1] - C[1])
            if abs(den) < 1e-9: continue
            l1 = ((B[1] - C[1]) * (gx - C[0]) + (C[0] - B[0]) * (gy - C[1])) / den; l2 = ((C[1] - A[1]) * (gx - C[0]) + (A[0] - C[0]) * (gy - C[1])) / den
            ins = (l1 >= 0) & (l2 >= 0) & (l1 + l2 <= 1)
            M[(gy[ins] - .5).astype(int), (gx[ins] - .5).astype(int)] = True
        return M
    mp = mask(V, T); mc = mask(Vs, Fs)
    return round(float((mp & mc).sum() / mp.sum()), 3), round(float(mc.sum() / mp.sum()), 3)

rep = {}; nuevo = []
for p in K:
    if p['en'] == 'Claustrum':
        Vs, Fs, med = lamina(p['lado']); cb = cobertura(Vs, Fs, p['lado']); med['putamen_cubierto_por_el_claustro_en_vista_lateral'] = cb[0]; med['area_claustro_sobre_area_putamen'] = cb[1]; del med['area_proyectada_lateral_vs_putamen']
        p['v'] = np.round(Vs, 2).ravel().tolist(); p['i'] = Fs.ravel().tolist(); rep[p['lado']] = med
    nuevo.append(p)
json.dump(nuevo, open(os.path.join(TR, 'k_piezas.json'), 'w'), separators=(',', ':'))
json.dump({'parametros': {'gap_cápsula_externa_mm': GAP, 'grosor_mm': GROSOR, 'radio_elipse': RAD}, 'lados': rep}, open(os.path.join(AQUI, 'claustro.json'), 'w'), indent=1, ensure_ascii=False)
print(json.dumps(rep, indent=1))
