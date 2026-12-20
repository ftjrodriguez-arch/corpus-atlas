#!/usr/bin/env python3
"""B10.2 · Broncoscopia: puntos de anclaje de los rótulos (el visor busca el vértice visible más cercano de la pieza indicada y evita los tapados).
En la vista 2 los rótulos no tienen punto fijo: `scr` = fracción de pantalla (x, y) por la que sale un rayo desde el endoscopio; `w` = tramo del recorrido (0–1) en que sale; `tg` = punto fijo del recorrido."""
import numpy as np

def etiquetas(PZ, LAB, EXTRA, A, C, R1, L1, an):
    def V(p): return PZ[p]['m'].arr()
    def ext(p, d, cond=None):
        v = V(p); m = np.ones(len(v), bool) if cond is None else cond(v); v = v[m] if m.any() else v
        return v[np.argmax(v @ np.asarray(d, float))]
    def Rr(vs, steps, k, p, q, i=None, w=None, scr=None, tg=None):
        d = dict(v=list(vs), s=steps, k=k, p=p, q=[round(float(x), 2) for x in q] if q is not None else [0, 0, 0], i=i)
        if w: d['w'] = w
        if scr: d['scr'] = scr
        if tg is not None: d['tg'] = [round(float(x), 2) for x in tg]
        LAB.append(d)
    # ── vista 1: conjunto (mallas del atlas)
    Rr([1], [1], 'tra', 'a_traquea', ext('a_traquea', (-1, .2, .6))); Rr([1], [1], 'cart', 'a_cart', ext('a_cart', (.9, .5, .4))); Rr([1], [1], 'cri', 'a_cricoides', ext('a_cricoides', (-1, .3, .2)))
    Rr([1], [1], 'tir', 'a_tiroides', ext('a_tiroides', (1, 0, .6)))
    Rr([1], [2], 'tra', 'a_traquea', ext('a_traquea', (-1, -.6, .4))); Rr([1], [2], 'car', 'a_traquea', ext('a_traquea', (0, -1, .2))); Rr([1], [2], 'bpd', 'a_bpd', ext('a_bpd', (-1, -.4, .2))); Rr([1], [2], 'bpi', 'a_bpi', ext('a_bpi', (1, -.3, .5)))
    Rr([1], [3], 'bpd', 'a_bpd', ext('a_bpd', (-1, 0, .3))); Rr([1], [3], 'lsd', 'a_lsd', ext('a_lsd', (-1, .5, .4))); Rr([1], [3], 'int', 'a_int', ext('a_int', (-1, -.2, .5))); Rr([1], [3], 'lmd', 'a_lmd', ext('a_lmd', (-1, -.4, .6)))
    Rr([1], [3], 'lid', 'a_lid', ext('a_lid', (-.6, -1, .5))); Rr([1], [3], 'seg', 'a_segmentarios', ext('a_segmentarios', (-1, .6, -.4), lambda v: v[:, 0] < 0)); Rr([1], [3], 'pul', 'a_pul_id', ext('a_pul_id', (-1, 0, -.4)))
    Rr([1], [4], 'bpi', 'a_bpi', ext('a_bpi', (.5, 1, .5))); Rr([1], [4], 'lsi', 'a_lsi', ext('a_lsi', (1, .5, .4))); Rr([1], [4], 'lii', 'a_lii', ext('a_lii', (1, -.6, .4))); Rr([1], [4], 'seg', 'a_segmentarios', ext('a_segmentarios', (1, .6, -.4), lambda v: v[:, 0] > 0))
    Rr([1], [4], 'pul', 'a_pul_ii', ext('a_pul_ii', (1, 0, -.4)))
    # ── vista 2: broncoscopia (rayos desde la cámara)
    Rr([2], [1], 'anillos', 'l_via', None, w=[0, .95], scr=[.5, .24]); Rr([2], [1], 'membrana', 'l_via', None, w=[0, .95], scr=[.5, .82]); Rr([2], [1], 'luz', 'l_via', None, w=[0, .8], scr=[.5, .52])
    Rr([2], [2], 'car', 'l_via', None, w=[.55, 1], tg=np.array(EXTRA['carina']) + [0, .4, 0]); Rr([2], [2], 'obd', 'l_via', None, w=[.5, 1], scr=[.70, .44]); Rr([2], [2], 'obi', 'l_via', None, w=[.5, 1], scr=[.31, .44])
    Rr([2], [2], 'tumor', 'x_tumor', None, w=[.4, 1], tg=np.array(an['tumor']), i=['tumor'])
    Rr([2], [3], 'obd3', 'l_via', None, w=[0, .6], scr=[.5, .55]); Rr([2], [3], 'lobsup', 'l_via', None, w=[.35, .85], scr=[.30, .50])
    Rr([2], [3], 'cuerpo', 'x_cuerpo', None, w=[0, .95], tg=np.array(an['cuerpo']), i=['cuerpo'])
    Rr([2], [4], 'obi4', 'l_via', None, w=[0, .6], scr=[.5, .55]); Rr([2], [4], 'lobsupi', 'l_via', None, w=[.5, 1], scr=[.78, .52]); Rr([2], [4], 'lobinfi', 'l_via', None, w=[.5, 1], scr=[.5, .56])
