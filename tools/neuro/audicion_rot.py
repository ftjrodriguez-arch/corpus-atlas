#!/usr/bin/env python3
"""B12.6 · Rótulos de la escena de audición y equilibrio: (vistas, pasos, clave de ficha, pieza donde se ancla, variantes). El visor busca el vértice visible de esa pieza más cercano al
punto q (centro de la pieza o un punto indicado) y no pone ningún rótulo sobre otra pieza."""
import numpy as np

def etiquetas(PZ, LAB, EXTRA, L, C, CK, DS, NE_, A):
    def ctr(n):
        V = PZ[n]['m'].arr(); return V.mean(0) if len(V) else np.zeros(3)
    def pt(n, f, eje=0, lado=None):
        V = PZ[n]['m'].arr(); k = np.argsort(V[:, eje]); i = k[int(len(k) * f)]; return V[i]
    def R(vs, st, k, p, q=None, i=None):
        LAB.append(dict(v=list(vs), s=st, k=k, p=p, q=[round(float(x), 2) for x in (ctr(p) if q is None else q)], i=i, zb=None))
    # ── vista 1: recorrido del sonido
    # puntos de referencia del pabellón (GRA pág. PDF 980): z, y en el sistema del atlas (el rótulo se ancla al vértice visible más próximo de la cara lateral)
    for k, (zz, yy) in (('helix', (-24.0, 1580.0)), ('antihelix', (-11.5, 1588.0)), ('tragus', (4.5, 1577.5)), ('antitragus', (-3.5, 1565.0)), ('lobulo', (-8.0, 1554.5)), ('concha', (-5.5, 1577.0))):
        R([1], [1], k, 'r_pabellon', (-28.0, yy - 1580.0, zz + 4.0))
    R([1], [1], 'pab', 'r_pabellon', (-27.0, 1592.0 - 1580.0, -12.0 + 4.0)); R([1], [1], 'ccart', 'r_cond_cart'); R([1], [1], 'coseo', 'r_cond_oseo'); R([1], [1, 2, 3], 'tm', 'a_tm')
    for k, p in (('malleus', 'a_malleus'), ('incus', 'a_incus'), ('stapes', 'a_stapes'), ('tensor', 'a_tensor'), ('estapedio', 'a_estapedio'), ('tuba', 'a_tuba')): R([1], [2], k, p)
    R([1], [3, 4], 'stapes', 'a_stapes', pt('a_stapes', .9)); R([1], [2], 'vest', 'a_vest'); R([1], [4], 'vest', 'a_vest'); R([1], [4], 'coclea', 'a_coclea'); R([1], [4], 'ncoc', 'a_ncoc'); R([1], [3], 'malleus', 'a_malleus'); R([1], [3], 'incus', 'a_incus'); R([1], [3], 'vest', 'a_vest')
    R([1], [4], 'canales', 'a_cl')
    # ── vista 2: cóclea
    for k, p in (('coclea', 'a_coclea'), ('vest', 'a_vest'), ('ncoc', 'a_ncoc'), ('nVIII', 'a_nVIII')): R([2], [1], k, p)
    R([2], [1], 'stapes', 'a_stapes') if 'a_stapes' in PZ and False else None
    for k, p in (('rv', 'u_rampa_vest'), ('rm', 'u_rampa_media'), ('rt', 'u_rampa_timp'), ('hel', 'u_helicotrema'), ('vo', 'u_ventana_oval'), ('vr', 'u_ventana_redonda'), ('gan', 'u_ganglio'), ('est_v', 'u_estria')): R([2], [2], k, p)
    R([2], [2], 'bm', 'u_basilar'); R([2], [3], 'bm', 'u_basilar', (17, .1, 0)); R([2], [3], 'base', 'u_basilar', (1.2, .1, 0)); R([2], [3], 'apice', 'u_basilar', (32.0, .1, 0)); R([2], [3], 'est_v', 'u_estria')
    for k, p in (('rv', 'c_rampa_vest'), ('rm', 'c_media'), ('rt', 'c_rampa_timp'), ('reis', 'c_reissner'), ('limbo', 'c_limbo'), ('est_v', 'c_estria'), ('gan', 'c_ganglio'), ('lam', 'c_lamina'), ('lig', 'c_pared')): R([2], [4], k, p)
    R([2], [4], 'bm', 'c_basilar', (9.0, 0.0, -8.0)); R([2], [4], 'corti', 'k_ihc'); R([2], [4], 'tec', 'k_tectoria')
    for k, p in (('ihc', 'k_ihc'), ('ohc', 'k_ohc2'), ('pil', 'k_pilares'), ('dei', 'k_deiters'), ('ret', 'k_reticular'), ('tec', 'k_tectoria'), ('cil', 'k_cilios_ohc2'), ('af', 'k_aferentes'), ('ef', 'k_eferentes')): R([2], [5], k, p)
    R([2], [5], 'bm', 'c_basilar', (8.0, 0.0, -8.0)); R([2], [5], 'cilihc', 'k_cilios_ihc')
    for k, p in (('ncoc', 'a_ncoc'), ('nuc_ant', 'a_nuc_ant'), ('nuc_post', 'a_nuc_post'), ('ci', 'a_ci'), ('cgm', 'a_cgm'), ('heschl', 'a_heschl')): R([2], [6], k, p)
    # ── vista 3: equilibrio
    for k, p in (('vest', 'a_vest'), ('ca', 'a_ca'), ('cp', 'a_cp'), ('cl', 'a_cl'), ('coclea', 'a_coclea'), ('nvest', 'a_nvest'), ('nVIII', 'a_nVIII')): R([3], [1], k, p)
    for k, p in (('can_l', 'l_canal_l'), ('can_a', 'l_canal_a'), ('can_p', 'l_canal_p'), ('cu_l', 'l_cupula_l'), ('utr', 'l_utriculo'), ('sac', 'l_saculo'), ('nve', 'l_nervio_vest'), ('saco', 'l_saco_endo')): R([3], [2], k, p)
    R([3], [2], 'cu_a', 'l_cupula_a'); R([3], [2], 'cu_p', 'l_cupula_p')
    for k, p in (('utr', 'l_utriculo'), ('sac', 'l_saculo'), ('mu', 'l_mac_u'), ('ms', 'l_mac_s'), ('oto_u', 'l_otoconias_u'), ('oto_s', 'l_otoconias_s'), ('gel_u', 'l_gel_u'), ('nve', 'l_nervio_vest'), ('ccoc', 'l_conducto_coclear')): R([3], [3], k, p)
    for k, p in (('epc', 's_cresta'), ('cel', 's_celulas_c'), ('cilc', 's_cilios_c'), ('cup', 's_cupula'), ('nec', 's_nervio_c'), ('epm', 's_macula'), ('celm', 's_celulas_m'), ('cilm', 's_cilios_m'), ('gelm', 's_gel'), ('otom', 's_otoconias'), ('nem', 's_nervio_m')): R([3], [4], k, p)
    for k, p in (('nve', 'l_nervio_vest'), ('gv_sup', 'l_ganglio_sup'), ('gv_inf', 'l_ganglio_inf'), ('tronco', 'l_vest_tronco'), ('utr', 'l_utriculo'), ('can_l', 'l_canal_l')): R([3], [5], k, p)
    # ── vista 4: clínica
    R([4], [1], 'tm', 'a_tm', None, ['nor', 'cer', 'fij']); R([4], [1], 'cer', 'r_cerumen', None, ['cer']); R([4], [1], 'tmp', 'r_tm_perf', tuple(EXTRA['perf']) if 'perf' in EXTRA else None, ['perf'])
    R([4], [1], 'malleus', 'a_malleus'); R([4], [1], 'stapes', 'a_stapes'); R([4], [1], 'anq', 'a_anq', None, ['fij']); R([4], [1], 'ccart', 'r_cond_cart'); R([4], [1], 'coseo', 'r_cond_oseo')
    for k, p in (('ihc', 'k_ihc'), ('pil', 'k_pilares'), ('ret', 'k_reticular'), ('tec', 'k_tectoria'), ('af', 'k_aferentes')): R([4], [2], k, p)
    R([4], [2], 'ohc', 'k_ohc2', None, ['nor']); R([4], [2], 'cil', 'k_cilios_ohc2', None, ['nor']); R([4], [2], 'ohc_d', 'kd_ohc', None, ['dano']); R([4], [2], 'cil_d', 'kd_cilios', None, ['dano']); R([4], [2], 'bm', 'c_basilar', (8.0, 0.0, -8.0))
    R([4], [3], 'neu', 't_neurinoma'); R([4], [3], 'fac', 't_facial'); R([4], [3], 'nVIII', 'a_nVIII'); R([4], [3], 'nvt', 't_nervio_tumor'); R([4], [3], 'tcoc', 't_coclear'); R([4], [3], 'cap', 't_capsula', tuple(np.array(NE_['c']) + np.array([0, 3.2, 0])))
    for k, p in (('can_l', 'l_canal_l'), ('cu_l', 'l_cupula_l'), ('utr', 'l_utriculo'), ('can_a', 'l_canal_a'), ('can_p', 'l_canal_p'), ('nve', 'l_nervio_vest')): R([4], [4], k, p)
