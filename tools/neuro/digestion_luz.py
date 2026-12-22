#!/usr/bin/env python3
"""B12.3 · Digestión: revestimientos de la luz para la vista endoscópica (vista 2). Se calculan sobre las mallas del atlas (sin primitivas):
esófago (pliegues longitudinales, a partir del perfil polar de la malla del atlas), estómago (la propia malla del atlas subdividida, con la pared descontada y rugosidades
sobre todo longitudinales) y colon descendente (haustras y pliegues semilunares sobre el perfil de la malla del atlas)."""
import math
import numpy as np
import bpy
from audicion_base import *
import digestion_tubo as TU
sstep = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((np.asarray(x, float) - a) / (b - a), 0, 1))
mezcla = lambda c0, c1, f: np.asarray(lin(c0))[None, :] * (1 - f)[:, None] + np.asarray(lin(c1))[None, :] * f[:, None]

def _color_rejilla(m, G, C, cerrado_j=True):
    """malla_rejilla con color por vértice (C del mismo tamaño que G sin el último eje)."""
    ni, nj = G.shape[:2]; n0 = m.n()
    m.cur = lin('#ffffff'); malla_rejilla(m, G, cerrado_j=cerrado_j); m.C[-1] = np.asarray(C, float).reshape(-1, 3)

def esofago(Peso, Rpol, marc, V3):
    """Luz del esófago relajado: cuatro o cinco pliegues longitudinales de mucosa que giran con suavidad (SNE p. 603: tubo muscular colapsable)."""
    P, R = TU.refina(Peso, Rpol, 170, 64); T, N, B = TU.marcos(P); ni, nth = R.shape; th = np.arange(nth) / nth * 2 * math.pi
    t = np.linspace(0, 1, ni); rr = np.random.default_rng(21)
    fase = 1.1 * np.sin(t * 6.5 + .6)[:, None] + .35 * np.sin(t * 19)[:, None]
    f = (.5 + .5 * np.cos(5 * th[None, :] + fase)) ** 1.5
    f2 = (.5 + .5 * np.cos(9 * th[None, :] - 2 * fase + 1.3)) ** 2 * .35
    rid = np.clip(f + f2, 0, 1.2)
    rin = R * (.30 + .28 * rid) * (1 + .03 * np.sin(t[:, None] * 41 + th[None, :] * 3))
    G = TU.rejilla(P, rin, (T, N, B))
    col = mezcla('#8c3a38', '#dc9186', np.clip(rid, 0, 1).ravel()).reshape(ni, nth, 3)
    col = col * (1 + .05 * np.sin(t[:, None, None] * 53 + th[None, :, None] * 7))
    m = pz('l_esofago', [2], 'Esófago: luz con pliegues longitudinales', 'Oesophagus: lumen with longitudinal folds', '#eaa89d', 'lesofago', s={'2': [1]}, vc=True)
    _color_rejilla(m, G, col)
    V3['l_esofago'] = {2: [1]}
    EXTRA['l_eso'] = dict(P=np.round(P[::5], 1).tolist(), rin=np.round(rin.mean(1)[::5], 2).tolist())

def estomago(est, Pst, V3):
    """Estómago por dentro: la malla del atlas subdividida dos veces, con el grosor de la pared descontado y rugosidades (SNE p. 608: pliegues sobre todo longitudinales que se aplanan al distenderse)."""
    V, F, _ = est
    me = bpy.data.meshes.new('est_tmp'); me.from_pydata(V.tolist(), [], F.tolist()); me.update(); ob = bpy.data.objects.new('est_tmp', me); bpy.context.collection.objects.link(ob)
    md = ob.modifiers.new('sub', 'SUBSURF'); md.levels = 2; md.render_levels = 2
    dg = bpy.context.evaluated_depsgraph_get(); ev = ob.evaluated_get(dg); m2 = ev.to_mesh(); m2.calc_loop_triangles()
    X = np.array([v.co[:] for v in m2.vertices], float); Fx = np.array([t.vertices[:] for t in m2.loop_triangles], int); Nx = np.array([v.normal[:] for v in m2.vertices], float)
    ev.to_mesh_clear(); bpy.data.objects.remove(ob); bpy.data.meshes.remove(me)
    d = np.linalg.norm(X[:, None, :] - Pst[None], axis=2); ia = d.argmin(1); Pn = Pst[ia]
    sg = np.sign(((X - Pn) * Nx).sum(1)); sg[sg == 0] = 1; Nout = Nx * sg[:, None]       # normal hacia fuera (alejándose del eje)
    T, N, B = TU.marcos(Pst); th = np.arctan2(((X - Pn) * B[ia]).sum(1), ((X - Pn) * N[ia]).sum(1)); tt = ia / (len(Pst) - 1)
    rr = np.random.default_rng(31); fz = 10 * th + 2.2 * np.sin(X[:, 0] * .09 + X[:, 2] * .07) + 1.4 * np.sin(X[:, 1] * .13 - X[:, 0] * .05 + 1.2) + .6 * tt * 6
    cr = (.5 + .5 * np.cos(fz)) ** 1.4; cr2 = (.5 + .5 * np.cos(2.3 * fz + 1.3 * np.sin(tt * 9))) ** 2 * .3
    amp = (.35 + .65 * sstep(.04, .22, tt)) * (1 - .6 * sstep(.78, .97, tt))              # menos relieve hacia el antro y el píloro
    prof = 2.2 + 5.0 * np.clip(cr + cr2, 0, 1.2) * amp
    Y = X - Nout * prof[:, None]
    # suavizado laplaciano de los vértices (quita los dientes de sierra de la triangulación subdividida)
    E = np.vstack([Fx[:, [0, 1]], Fx[:, [1, 2]], Fx[:, [2, 0]]]); E = np.vstack([E, E[:, ::-1]]); cnt = np.bincount(E[:, 0], minlength=len(Y)).astype(float)
    for _ in range(4):
        S = np.zeros_like(Y); np.add.at(S, E[:, 0], Y[E[:, 1]]); Y = .45 * Y + .55 * S / np.maximum(cnt, 1)[:, None]
    col = mezcla('#8f3d3a', '#ec8f7c', np.clip(cr + cr2, 0, 1)) * (1 + .05 * np.sin(X[:, 0] * .7 + X[:, 1] * .5))[:, None]
    m = pz('l_estomago', [2], 'Estómago: luz con pliegues de mucosa (malla del atlas subdividida)', 'Stomach: lumen with mucosal folds (subdivided atlas mesh)', '#ec8f7c', 'lestomago', s={'2': [2]}, vc=True)
    m.cur = lin('#ffffff'); m.add(Y, Fx.tolist()); m.C[-1] = col
    # embudo oscuro en las dos aberturas de la malla (píloro y cardias): un cono de degradado a casi negro cuya boca (radio máximo por sector del borde, algo mayor que el hueco) queda detrás
    # del borde dentado de la malla, así el hueco se ve como un embudo liso y no como un recorte
    cuenta = {}
    for f in Fx:
        for a_, b_ in ((f[0], f[1]), (f[1], f[2]), (f[2], f[0])): cuenta[(min(a_, b_), max(a_, b_))] = cuenta.get((min(a_, b_), max(a_, b_)), 0) + 1
    bv = np.array(sorted({v for (a_, b_), n_ in cuenta.items() if n_ == 1 for v in (a_, b_)}), int)
    for fin, dr0 in ((Pst[-1], Pst[-1] - Pst[-5]), (Pst[0], Pst[0] - Pst[4])):
        sel = bv[np.linalg.norm(Y[bv] - fin, axis=1) < 24]
        if len(sel) < 8: continue
        B = Y[sel]; c = B.mean(0); dr = TU.nrm(dr0); u_ = TU.nrm(np.cross(dr, [0, 0, 1.0] if abs(dr[2]) < .9 else [1.0, 0, 0])); v_ = np.cross(dr, u_)
        ang = np.arctan2((B - c) @ v_, (B - c) @ u_); rad = np.linalg.norm(B - c - np.outer((B - c) @ dr, dr), axis=1); NB = 28
        bins = np.minimum(NB - 1, ((ang + np.pi) / (2 * np.pi) * NB).astype(int)); rb = np.zeros(NB)
        for k_ in range(NB):
            if (bins == k_).any(): rb[k_] = rad[bins == k_].max()
        for k_ in range(NB):
            if rb[k_] == 0: rb[k_] = np.mean([rb[(k_ + o) % NB] for o in (-2, -1, 1, 2) if rb[(k_ + o) % NB] > 0] or [rad.mean()])
        for _ in range(2): rb = (np.roll(rb, 1) + 2 * rb + np.roll(rb, -1)) / 4
        th_ = (np.arange(NB) + .5) / NB * 2 * np.pi - np.pi; dirs = np.outer(np.cos(th_), u_) + np.outer(np.sin(th_), v_); NJ = 9; Lf = rb.mean() * 1.6; G = []; Cc = []
        for j_ in range(NJ):
            q = j_ / (NJ - 1); G.append(c - dr * rb.mean() * .45 + dr * Lf * q ** .85 + dirs * (rb * 1.32 * (1 - .95 * q ** 1.05))[:, None])
            f_ = float(np.clip(.35 + .75 * q ** .6, 0, 1)); Cc.append(np.tile(np.asarray(lin('#5a2420')) * (1 - f_) + np.asarray(lin('#0c0304')) * f_, (NB, 1)))
        G = np.array(G); m.cur = lin('#ffffff'); malla_rejilla(m, G, cerrado_j=True); m.C[-1] = np.array(Cc).reshape(-1, 3)
    V3['l_estomago'] = {2: [2]}

def colon(cd, Vdesc, V3):
    """Colon descendente por dentro: perfil polar de la malla del atlas con pliegues semilunares entre las haustras (SNE p. 632: la pared del colon presenta formaciones saculares, las haustras)."""
    P0 = TU.remuestrea(cd, 70); R0, mc = TU.perfil_polar(Vdesc, P0, nth=20, anch=3.0, r_min=6.0)
    P, R = TU.refina(P0, R0, 300, 56); T, N, B = TU.marcos(P); ni, nth = R.shape; th = np.arange(nth) / nth * 2 * math.pi
    s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]; rr = np.random.default_rng(41)
    # posición de los pliegues: cada ~ 22–30 mm, con medio paso de fase al alterno
    ph = np.cumsum(1 / (24 + 5 * np.sin(s * .031) + 3 * np.sin(s * .083 + 1)) * np.gradient(s)) if False else np.cumsum(np.gradient(s) / (24 + 5 * np.sin(s * .031) + 3 * np.sin(s * .083 + 1)))
    fr = ph - np.floor(ph); cuerpo = np.exp(-((fr - .5) / .075) ** 2)
    k = np.floor(ph).astype(int)
    mask = np.clip(1.4 * np.cos(3 * th[None, :] + 1.7 * k[:, None]) + .15, 0, 1)
    mask = mask ** .6 * (.7 + .3 * np.cos(th[None, :] * 5 + k[:, None]))
    prof = cuerpo[:, None] * np.clip(mask, 0, 1)
    rin = R * (.63 - .30 * prof) * (1 + .03 * np.sin(s[:, None] * .19 + th[None, :] * 4))
    G = TU.rejilla(P, rin, (T, N, B))
    col = mezcla('#a8683f', '#e6b98c', np.clip(prof, 0, 1).ravel()).reshape(ni, nth, 3) * (1 + .04 * np.sin(s[:, None, None] * .9 + th[None, :, None] * 9))
    m = pz('l_colon', [2], 'Colon descendente: luz con haustras', 'Descending colon: lumen with haustra', '#e6b98c', 'lcolon', s={'2': [3]}, vc=True)
    _color_rejilla(m, G, col)
    V3['l_colon'] = {2: [3]}
    EXTRA['l_col'] = dict(P=np.round(P[::6], 1).tolist(), rin=np.round(rin.mean(1)[::6], 2).tolist())
