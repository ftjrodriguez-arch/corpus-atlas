#!/usr/bin/env python3
"""Alarga con un tubo los troncos de la arteria y la vena renal y el uréter hasta el hilio nuevo (B2.3a, corrección de la auditoría).
Cada malla es un tubo de 8 lados con dos bordes abiertos: se elige el borde más cercano al hilio, se traza una curva de Bézier desde su
centro (tangente = eje del tubo) hasta el punto más cercano de la superficie del hilio (+1,5 mm hacia dentro) y se añaden anillos con el
mismo perfil, transportado sin torsión, y una tapa. Los vértices viejos no cambian (los nuevos van al final): no hay que rehacer nada más.
Uso: python estender.py ENTRADA.json SALIDA.json PLANO.glb   (ENTRADA: {id:{pos,idx,col}} de malla_txt.js extraer; PLANO: rinon_plano*.glb)"""
import json, sys
import numpy as np, trimesh
from scipy.spatial import cKDTree
sys.path.insert(0, __import__('os').path.dirname(__import__('os').path.abspath(__file__)))
from collections import defaultdict
LADO = {'n2171': 'n3556', 'n2591': 'n3556', 'n3558': 'n3556', 'n2172': 'n3555', 'n2593': 'n3555', 'n3557': 'n3555'}


def bucles(F):
    ec = defaultdict(int)
    for a, b, c in F:
        for u, v in ((a, b), (b, c), (c, a)):
            ec[(min(u, v), max(u, v))] += 1
    adj = defaultdict(list)
    for (u, v), n in ec.items():
        if n == 1:
            adj[u].append(v); adj[v].append(u)
    seen, L = set(), []
    for s in list(adj):
        if s in seen:
            continue
        cyc, prev, cur = [s], None, s; seen.add(s)
        while True:
            nx = [y for y in adj[cur] if y != prev and y not in seen]
            if not nx:
                break
            prev, cur = cur, nx[0]; cyc.append(cur); seen.add(cur)
        L.append(cyc)
    return L


def rot(v, a, b):  # rotación que lleva el vector unitario a sobre b, aplicada a v (Rodrigues)
    k = np.cross(a, b); s = np.linalg.norm(k); c = float(np.dot(a, b))
    if s < 1e-9:
        return v if c > 0 else -v
    k /= s
    return v * c + np.cross(k, v) * s + k * np.dot(k, v) * (1 - c)


S = trimesh.load(sys.argv[3], process=False); HIL = {}
for nm in S.graph.nodes_geometry:
    T_, g = S.graph[nm]; m = S.geometry[g].copy(); m.apply_transform(T_); HIL[nm] = m
D = json.load(open(sys.argv[1])); OUT = {}
for k, m in D.items():
    P = np.array(m['pos'], float).reshape(-1, 3); F = np.array(m['idx']).reshape(-1, 3); C = np.array(m['col']).reshape(-1, 3)
    hm = HIL[LADO[k]]; hs = trimesh.sample.sample_surface(hm, 30000)[0]; tree = cKDTree(hs)
    L = bucles(F); cen = [P[c].mean(0) for c in L]; dist = [tree.query(c)[0] for c in cen]
    i = int(np.argmin(dist)); loop = L[i]
    recorte = ''
    if k in ('n3557', 'n3558'):
        # el uréter de Z-Anatomy lleva arriba un embudo (la pelvis renal, 15 mm de ancho) que sobra con la pelvis HRA: se estrecha a la caña
        nb = defaultdict(set)
        for a, b, c in F:
            nb[a] |= {b, c}; nb[b] |= {a, c}; nb[c] |= {a, b}
        capas, vistos, act = [], set(loop), list(loop)
        while act:
            capas.append(act); sig = sorted({y for x in act for y in nb[x]} - vistos); vistos |= set(sig); act = sig
        n_est = 0
        for cp in capas:   # cada anillo con radio > 3,4 mm se encoge hasta 3,4 mm (la caña mide 3-3,5 mm): sin lámina ancha
            cc = P[cp].mean(0); r = np.linalg.norm(P[cp] - cc, axis=1).mean()
            if r > 0.0034:
                P[cp] = cc + (P[cp] - cc) * (0.0034 / r); n_est += 1
        recorte = ' (embudo estrechado a 3,4 mm: %d anillos)' % n_est
        cen = [P[c].mean(0) for c in L]; dist = [tree.query(c)[0] for c in cen]; i = int(np.argmin(dist)); loop = L[i]
    c0 = cen[i]
    cerca = np.linalg.norm(P - c0, axis=1); R = np.linalg.norm(P[loop] - c0, axis=1).mean()
    sel = np.setdiff1d(np.where(cerca < 4 * R)[0], loop)
    d = c0 - P[sel].mean(0); d /= np.linalg.norm(d)
    _, ti = tree.query(c0); Tg = hs[ti]
    URE = k in ('n3557', 'n3558')
    if URE:  # unión pieloureteral: el uréter entra por abajo, en la parte baja del seno, y termina dentro (no atraviesa la cápsula)
        hv = np.asarray(hm.vertices); bajos = hv[hv[:, 1] < np.percentile(hv[:, 1], 15)]
        Tg = bajos.mean(0) * 0.75 + hv.mean(0) * 0.25
    u = (Tg - c0) / np.linalg.norm(Tg - c0); Tf = Tg if URE else Tg + u * 0.0015
    ang = np.degrees(np.arccos(np.clip(np.dot(d, u), -1, 1)))
    de = d if ang < 70 else (d + u) / np.linalg.norm(d + u)  # si el eje mira lejos del hilio, la curva sale a medio camino
    Lg = np.linalg.norm(Tf - c0); P0, P3 = c0, Tf; P1 = c0 + de * Lg / 3; P2 = P3 - u * Lg / 3
    n = max(3, int(np.ceil(Lg / 0.002)))
    tt = np.linspace(0, 1, n + 1)[1:]
    B = lambda t: (1 - t) ** 3 * P0 + 3 * (1 - t) ** 2 * t * P1 + 3 * (1 - t) * t ** 2 * P2 + t ** 3 * P3
    dB = lambda t: 3 * (1 - t) ** 2 * (P1 - P0) + 6 * (1 - t) * t * (P2 - P1) + 3 * t ** 2 * (P3 - P2)
    rel = P[loop] - c0; t_prev = d; rings = []
    for t in tt:
        tg = dB(t); tg /= np.linalg.norm(tg)
        esc = 1.0 if not URE else 1.0 - 0.7 * np.clip((t - 0.6) / 0.4, 0, 1)   # el uréter acaba en cono, no en pico plano
        rings.append(B(t) + np.array([rot(r, d, tg) for r in rel]) * esc)
    m_ = len(loop); nuevos = [np.vstack(rings)]; col = np.tile(C[loop], (n, 1))
    base = len(P); F2 = []
    prev_idx = np.array(loop)
    for r in range(n):
        cur = base + r * m_ + np.arange(m_)
        for j in range(m_):
            a, b = prev_idx[j], prev_idx[(j + 1) % m_]; cc, dd = cur[j], cur[(j + 1) % m_]
            F2 += [[a, b, dd], [a, dd, cc]]
        prev_idx = cur
    cen_idx = base + n * m_; Pc = rings[-1].mean(0)
    for j in range(m_):
        F2.append([prev_idx[j], prev_idx[(j + 1) % m_], cen_idx])
    F2 = np.array(F2)
    extra_P, extra_C, extra_F = [], [], []
    if URE:  # se cierra también el extremo de la vejiga (malla estanca: el corte la rellena bien)
        otro = [j for j in range(len(L)) if j != i][0]; lo = L[otro]; co = P[lo].mean(0)
        cerca2 = np.where(np.linalg.norm(P - co, axis=1) < 4 * R)[0]; cerca2 = np.setdiff1d(cerca2, lo)
        dd = co - P[cerca2].mean(0); ci = len(P) + n * m_ + 1
        for j in range(m_):
            extra_F.append([lo[j], lo[(j + 1) % m_], ci])
        nrm0 = np.cross(P[lo[1]] - P[lo[0]], co - P[lo[0]])
        if np.dot(nrm0, dd) < 0:
            extra_F = [f[::-1] for f in extra_F]
        extra_P.append(co); extra_C.append(C[lo].mean(0))
    # orientación: la normal de las caras nuevas debe apuntar hacia fuera (lejos del eje)
    Pall = np.vstack([P, nuevos[0], Pc[None]] + [np.array(extra_P)] if extra_P else [P, nuevos[0], Pc[None]])
    nrm = np.cross(Pall[F2[:n * m_ * 2, 1]] - Pall[F2[:n * m_ * 2, 0]], Pall[F2[:n * m_ * 2, 2]] - Pall[F2[:n * m_ * 2, 0]])
    ctr = Pall[F2[:n * m_ * 2]].mean(1); eje = np.array([B(np.clip((np.linalg.norm(x - c0) / Lg), 0, 1)) for x in ctr])
    if np.mean(np.sum(nrm * (ctr - eje), 1)) < 0:
        F2 = F2[:, ::-1]
    # misma orientación que la malla original
    Fall = np.vstack([F, F2] + ([np.array(extra_F)] if extra_F else [])); ok = trimesh.Trimesh(Pall, Fall, process=False)
    # sentido de las caras coherente en toda la malla (y igual al de la malla original: se compara la primera cara)
    f0 = Fall[0].copy(); trimesh.repair.fix_winding(ok); Fall = np.asarray(ok.faces)
    if sorted(Fall[0]) == sorted(f0) and list(np.roll(Fall[0], -list(Fall[0]).index(f0[0]))) != list(f0):
        Fall = Fall[:, ::-1]
    if ok.is_watertight and trimesh.Trimesh(Pall, Fall, process=False).volume < 0:
        Fall = Fall[:, ::-1]
    OUT[k] = {'pos': Pall.ravel().tolist(), 'idx': Fall.ravel().tolist(), 'col': np.vstack([C, col, C[loop].mean(0)[None]] + ([np.array(extra_C)] if extra_C else [])).astype(np.uint8).ravel().tolist()}
    print(k + recorte, 'borde %d a %.1f mm del hilio; tubo de %.1f mm (%d anillos); radio %.1f mm; ángulo eje-destino %.0f°' % (
        i, dist[i] * 1000, Lg * 1000, n, R * 1000, np.degrees(np.arccos(np.clip(np.dot(d, u), -1, 1)))))
json.dump(OUT, open(sys.argv[2], 'w'))
