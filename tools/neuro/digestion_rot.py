#!/usr/bin/env python3
"""B12.3 · Digestión: puntos de anclaje de los rótulos (el visor busca el vértice visible más cercano de la pieza indicada y evita los tapados).
En la vista 2 (endoscopia) los rótulos no tienen punto fijo: `scr` = fracción de pantalla (x, y) por la que sale un rayo desde el endoscopio; `w` = tramo del recorrido (0–1) en que sale."""
import numpy as np

def etiquetas(PZ, LAB, EXTRA):
    def V(p): return PZ[p]['m'].arr()
    def ext(p, d, cond=None):
        v = V(p); m = np.ones(len(v), bool) if cond is None else cond(v); v = v[m] if m.any() else v
        return v[np.argmax(v @ np.asarray(d, float))]
    def cen(p, cond=None):
        v = V(p); m = np.ones(len(v), bool) if cond is None else cond(v); return (v[m] if m.any() else v).mean(0)
    def R(vs, steps, k, p, q, i=None, w=None, scr=None, ocu=None, tg=None):
        d = dict(v=list(vs), s=steps, k=k, p=p, q=[round(float(x), 2) for x in q] if q is not None else [0, 0, 0], i=i)
        if w: d['w'] = w
        if scr: d['scr'] = scr
        if ocu: d['ocu'] = 1
        if tg is not None: d['tg'] = [round(float(x), 2) for x in tg]
        LAB.append(d)
    izq = lambda v: v[:, 0] < -1.5
    # ── vista 1: recorrido del bolo
    R([1], [1], 'len', 'a_lengua', ext('a_lengua', (0, 1, .2), izq)); R([1], [1], 'pal', 'a_paladar', ext('a_paladar', (0, .3, -1), izq)); R([1], [1], 'epi', 'a_epiglotis', ext('a_epiglotis', (-1, 1, 0), izq))
    R([1], [1], 'oro', 'a_orofaringe', ext('a_orofaringe', (-1, 0, -1), izq)); R([1], [1], 'man', 'c_mandibula', ext('c_mandibula', (-1, -.4, 1), izq)); R([1], [1], 'hio', 'c_hioides', ext('c_hioides', (-1, 0, 0), izq))
    P = np.array(EXTRA['eso']['P']); R([1], [2], 'eso', 'g_esofago', P[len(P) // 2] + [0, 0, 8]); R([1], [2], 'eei', 'g_esofago', P[3] + [0, 0, 4])
    R([1], [3], 'car', 'a_estomago', cen('a_estomago', lambda v: (np.linalg.norm(v - np.array([10, 198, -6]), axis=1) < 12))); R([1], [3], 'fun', 'a_estomago', ext('a_estomago', (.3, 1, .3)))
    R([1], [3], 'cuer', 'a_estomago', ext('a_estomago', (1, 0, .6))); R([1], [3], 'ant', 'a_estomago', cen('a_estomago', lambda v: (np.linalg.norm(v - np.array([20, 118, 45]), axis=1) < 16)))
    R([1], [3], 'pil', 'a_estomago', cen('a_estomago', lambda v: (np.linalg.norm(v - np.array([-18, 128, 40]), axis=1) < 12)))
    R([1], [4], 'duo', 'a_duodeno', ext('a_duodeno', (-1, 0, .3))); R([1], [4], 'pan', 'a_pancreas', ext('a_pancreas', (.3, .6, 1))); R([1], [4], 'hig', 'a_higado', ext('a_higado', (-1, 0, .5)))
    R([1], [4], 'ves', 'a_vesicula', ext('a_vesicula', (-.5, -1, 1))); R([1], [4], 'cdo', 'a_colédoco', cen('a_colédoco'))
    R([1], [5], 'yej', 'a_yeyuno', ext('a_yeyuno', (.4, -.3, 1)))
    R([1], [6], 'asc', 'a_colon_asc', ext('a_colon_asc', (-1, 0, .3))); R([1], [6], 'tra2', 'a_colon_trans', ext('a_colon_trans', (0, 1, .5))); R([1], [6], 'desc', 'a_colon_desc', ext('a_colon_desc', (1, 0, .3)))
    R([1], [6], 'sig', 'a_sigmoide', ext('a_sigmoide', (0, -1, .3))); R([1], [6], 'rec', 'a_recto', ext('a_recto', (0, -1, 1))); R([1], [6], 'ape', 'a_apendice', ext('a_apendice', (-1, -1, 1)))
    # ── vista 2: endoscopia (rayos desde la cámara)
    R([2], [1], 'pliegues', 'l_esofago', None, w=[0, .92], scr=[.2, .55]); R([2], [1], 'luz', 'l_esofago', None, w=[0, .8], scr=[.5, .5])
    R([2], [2], 'rugas', 'l_estomago', None, w=[0, 1], scr=[.22, .5]); R([2], [2], 'luz', 'l_estomago', None, w=[.4, .97], tg=np.array(EXTRA['est'][-1]) + [0, 0, -1.5])      # la luz se señala en la abertura pilórica (punto fijo del recorrido), no en un pliegue
    R([2], [3], 'haustras', 'l_colon', None, w=[0, 1], scr=[.2, .5]); R([2], [3], 'semil', 'l_colon', None, w=[0, 1], scr=[.56, .34]); R([2], [3], 'luz', 'l_colon', None, w=[0, .9], scr=[.46, .6])
    # ── vista 3: pared
    zc = 42.0
    for k, p, y in (('muc', 'w_mucosa', 33.5), ('mm', 'w_mm', 28.2), ('sub', 'w_sub', 23.0), ('cir', 'w_circ', 13.5), ('lon', 'w_long', 5.0), ('ser', 'w_serosa', .8)): R([3], [1], k, p, (-30, y, zc))
    # rótulos de la pared agrupados: las vellosidades se nombran con la mucosa y la arteria y la vena de la submucosa con un solo rótulo (vas); 'ocu' = sin rótulo, pero se puede tocar la pieza
    R([3], [1], 'vel', 'w_villi', (6, 41, 0), ocu=1); R([3], [1], 'mie', 'w_plexo_m', (26, 8.6, zc + 2.5)); R([3], [1], 'psu', 'w_plexo_s', (30, 18.6, zc + 2.5)); R([3], [1], 'vas', 'w_vena', (8, 22.5, zc + 3.5)); R([3], [1], 'art1', 'w_arteria', (-24, 22.5, zc + 3.5), ocu=1)
    nor = ['nor', 'acalasia', 'reflujo', 'ileo']
    R([3], [2], 'pc', 'p_mucosa', ext('p_mucosa', (0, 1, 0), lambda v: (np.abs(v[:, 0]) < 8) & (v[:, 2] < -10))); R([3], [2], 'velp', 'p_villi', ext('p_villi', (0, 1, .2), lambda v: np.abs(v[:, 0]) < 14), i=nor)
    R([3], [2], 'par', 'p_pared', (0, -8, -56)); R([3], [2], 'atr', 'p_villi_atr', ext('p_villi_atr', (0, 1, .2), lambda v: np.abs(v[:, 0]) < 14), i=['celiaquia'])
    for pre, ii in (('v_', nor), ('va_', ['celiaquia'])):
        for k, nm in (('epi3', 'epitelio'), ('lam', 'lamina'), ('lac', 'quilifero'), ('art', 'arteriola'), ('ven', 'venula'), ('cap', 'capilares'), ('cal', 'caliciformes'), ('crip', 'base')):
            if nm == 'base': q = ext(pre + nm, (0, -1, 0), lambda v: np.abs(v[:, 0]) > 20)
            elif nm == 'epitelio': q = ext(pre + nm, (-1, .3, 0))
            else: q = cen(pre + nm)
            R([3], [3], k, pre + nm, q, i=ii)
    pc_ = EXTRA['cel']['pos']
    R([3], [4], 'cel', 'c_celulas', (-23, 28, 11)); R([3], [4], 'nuc', 'c_nucleos', (pc_[1][0] + .5, 14, pc_[1][1] + 5)); R([3], [4], 'junt', 'c_union', ext('c_union', (0, 0, 1))); R([3], [4], 'cep', 'c_micro', ext('c_micro', (0, 1, .2), lambda v: np.abs(v[:, 0]) < 10))
    R([3], [4], 'mit', 'c_mitocondrias', ext('c_mitocondrias', (0, 0, 1), lambda v: np.abs(v[:, 0]) < 10)); R([3], [4], 'cal4', 'c_caliciforme', (23, 44, 9)); R([3], [4], 'lb', 'c_lamina_basal', ext('c_lamina_basal', (0, 0, 1), lambda v: (v[:, 0] < 0))); R([3], [4], 'cap4', 'c_capilar', (-10, -15, 6))
    R([3], [5], 'mv', 'b_micro', ext('b_micro', (0, 1, 0), lambda v: np.abs(v[:, 0]) < 9)); R([3], [5], 'glic', 'b_glicocalix', ext('b_glicocalix', (0, 1, 1))); R([3], [5], 'enz', 'b_enzimas', ext('b_enzimas', (-1, 0, 1), lambda v: v[:, 1] > 0)); R([3], [5], 'memb', 'b_membrana', (-26, -2.2, 10))
