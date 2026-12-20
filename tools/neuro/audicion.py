#!/usr/bin/env python3
"""B12.6 · Audición y equilibrio: construye micro/audicion.glb y micro/audicion.json con Blender (sin primitivas).

Uso (desde la raíz del repositorio):
  1) servidor en un puerto y  NODE_PATH=<node_modules con playwright> node tools/neuro/volcar_oido.js <puerto> <atlas_oido.json>
  2) "X:/software/Blender 5.2/blender.exe" -b -P tools/neuro/audicion.py -- micro <atlas_oido.json>

Piezas del atlas (dumps en mm del mundo, restando E0 = (−45, 1580, −4)): huesecillos, membrana timpánica, tuba, músculos del oído medio, vestíbulo, cóclea y conductos del oído NIH 3D (B2.3b),
nervios y núcleos. Piezas nuevas modeladas aquí (numpy → from_pydata, color por vértice): ver audicion_real.py (pabellón, conducto, cerumen, tímpano perforado),
audicion_coclea.py (cóclea desenrollada, corte y órgano de Corti) y audicion_vest.py (laberinto vestibular, detalle sensorial, neurinoma).
Vistas: 1 recorrido del sonido (oído real) · 2 cóclea · 3 equilibrio · 4 clínica. Cada pieza lleva en el JSON sus vistas, pasos (s: lista o {vista: lista}) y variantes (i)."""
import json, math, os, sys
import numpy as np
import bpy
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from audicion_base import *
import audicion_real as RE, audicion_coclea as CO, audicion_vest as VE, audicion_org as OR

a = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
SAL = a[0] if a else 'micro'; ATL = a[1] if len(a) > 1 else 'X:/tmp/corpus-v173/FINAL/B12/audicion/atlas_oido.json'

# ───────────── tabla de visibilidad: pieza → {vista: pasos | None (todos)} y variantes ─────────────
VIS = {
 'r_pabellon': {1: [1]}, 'r_cond_cart': {1: [1, 2], 4: [1]}, 'r_cond_oseo': {1: [1, 2], 4: [1]}, 'r_cond_luz': {1: [1, 2], 4: [1]},
 'a_tm': {1: [1, 2, 3, 4], 4: [1]}, 'r_tm_perf': {4: [1]}, 'r_cerumen': {4: [1]},
 'a_malleus': {1: [2, 3, 4], 4: [1]}, 'a_incus': {1: [2, 3, 4], 4: [1]}, 'a_stapes': {1: [2, 3, 4], 4: [1]},
 'a_tensor': {1: [2]}, 'a_estapedio': {1: [2]}, 'a_tuba': {1: [2]}, 'a_anq': {4: [1]}, 'tpl_flecha': {0: None}, 't_capsula': {4: [3]}, 't_nervio_tumor': {4: [3]}, 't_coclear': {4: [3]},
 'a_hueso': {1: [1, 2, 3, 4], 2: [1, 6], 3: [1], 4: [1, 3]},
 'a_vest': {1: [2, 3, 4], 2: [1], 3: [1], 4: [3]}, 'a_coclea': {1: [2, 3, 4], 2: [1], 3: [1], 4: [3]},
 'a_ca': {1: [4], 2: [1], 3: [1], 4: [3]}, 'a_cp': {1: [4], 2: [1], 3: [1], 4: [3]}, 'a_cl': {1: [4], 2: [1], 3: [1], 4: [3]},
 'a_ncoc': {1: [4], 2: [1, 6], 3: [1], 4: [3]}, 'a_nvest': {3: [1], 4: [3]}, 'a_nVIII': {2: [1, 6], 3: [1], 4: [3]},
 'a_nuc_ant': {2: [6]}, 'a_nuc_post': {2: [6]}, 'a_ci': {2: [6]}, 'a_cgm': {2: [6]}, 'a_heschl': {2: [6]},
 'tpl_frente': {0: None}, 'tpl_gota': {0: None},
 't_neurinoma': {4: [3]}, 't_facial': {4: [3]},
}
VAR = {'a_anq': ['fij'], 'r_cerumen': ['cer'], 'r_tm_perf': ['perf'], 'a_tm': ['nor', 'cer', 'fij'], 'kd_ohc': ['dano'], 'kd_cilios': ['dano'],
       'k_ohc1': ['nor'], 'k_ohc2': ['nor'], 'k_ohc3': ['nor'], 'k_cilios_ohc1': ['nor'], 'k_cilios_ohc2': ['nor'], 'k_cilios_ohc3': ['nor']}
for n in ('u_basilar', 'u_marcas', 'u_rampa_vest', 'u_rampa_timp', 'u_rampa_media', 'u_helicotrema', 'u_ventana_oval', 'u_estribo', 'u_ventana_redonda', 'u_lamina', 'u_estria', 'u_ganglio', 'u_nervio'):
    VIS[n] = {2: [3] if n == 'u_marcas' else [2, 3]}
for n in ('c_hueso', 'c_pared', 'c_estria', 'c_ganglio', 'c_nervio', 'c_reissner'): VIS[n] = {2: [4]}
for n in ('c_lamina', 'c_limbo', 'c_basilar', 'c_basilar_g'): VIS[n] = {2: [4, 5]}
for n in ('c_rampa_vest', 'c_rampa_timp', 'c_media'): VIS[n] = {2: [4]}
for n in ('k_reticular', 'k_deiters', 'k_hensen', 'k_pilares', 'k_ihc', 'k_nucleos', 'k_cilios_ihc', 'k_tectoria', 'k_aferentes', 'k_eferentes', 'k_ohc1', 'k_ohc2', 'k_ohc3', 'k_cilios_ohc1', 'k_cilios_ohc2', 'k_cilios_ohc3'):
    VIS[n] = {2: [4, 5], 4: [2]}
VIS['kd_ohc'] = {4: [2]}; VIS['kd_cilios'] = {4: [2]}
for n in ('c_basilar', 'c_basilar_g', 'c_limbo', 'c_lamina', 'c_reissner'): VIS[n][4] = [2]
for n in ('l_utriculo', 'l_saculo', 'l_canal_a', 'l_canal_l', 'l_canal_p', 'l_cresta_a', 'l_cresta_l', 'l_cresta_p', 'l_cupula_a', 'l_cupula_l', 'l_cupula_p', 'l_ducto_us', 'l_ducto_endo', 'l_saco_endo',
          'l_conducto_coclear', 'l_nervio_vest', 'l_ganglio_sup', 'l_ganglio_inf', 'l_vest_tronco'): VIS[n] = {3: [2, 3, 5]}
for n in ('l_utriculo', 'l_saculo', 'l_canal_a', 'l_canal_l', 'l_canal_p', 'l_cresta_a', 'l_cresta_l', 'l_cresta_p', 'l_cupula_a', 'l_cupula_l', 'l_cupula_p', 'l_ducto_us'): VIS[n][4] = [4]
for n in ('l_mac_u', 'l_gel_u', 'l_otoconias_u', 'l_mac_s', 'l_gel_s', 'l_otoconias_s'): VIS[n] = {3: [3]}
for n in ('s_cresta', 's_celulas_c', 's_cilios_c', 's_cupula', 's_nervio_c', 's_macula', 's_celulas_m', 's_cilios_m', 's_gel', 's_otoconias', 's_nervio_m'): VIS[n] = {3: [4]}

def aplica_vis():
    for nom, d in PZ.items():
        me = d['meta']
        if nom in VIS:
            vs = VIS[nom]; me['v'] = list(vs.keys()); me['s'] = {str(k): v for k, v in vs.items() if v is not None} or None
        if nom in VAR: me['i'] = VAR[nom]

ATLAS_COL = {'n18': ('a_malleus', 'Martillo', 'Malleus', '#ecdfc2', 1.0), 'n19': ('a_incus', 'Yunque', 'Incus', '#e6d9bd', 1.0), 'n20': ('a_stapes', 'Estribo', 'Stapes', '#f2e8cf', 1.0),
             'n3281': ('a_tm', 'Membrana timpánica', 'Tympanic membrane', '#d9cbb7', .82), 'n3288': ('a_tuba', 'Tuba auditiva', 'Auditory tube', '#d8a79f', 1.0),
             'x28': ('a_tensor', 'Músculo tensor del tímpano', 'Tensor tympani muscle', '#b5483f', 1.0), 'x26': ('a_estapedio', 'Músculo estapedio', 'Stapedius muscle', '#b5483f', 1.0),
             'n3283': ('a_vest', 'Vestíbulo', 'Vestibule', '#8fc88f', 1.0), 'n3285': ('a_coclea', 'Cóclea', 'Cochlea', '#e69a86', 1.0),
             'h46': ('a_ca', 'Conducto semicircular anterior', 'Anterior semicircular canal', '#78a8dc', 1.0), 'h48': ('a_cp', 'Conducto semicircular posterior', 'Posterior semicircular canal', '#6b97cf', 1.0),
             'h50': ('a_cl', 'Conducto semicircular lateral', 'Lateral semicircular canal', '#86b6e8', 1.0),
             'n3083': ('a_ncoc', 'Nervio coclear', 'Cochlear nerve', '#22d3ee', 1.0), 'n3084': ('a_nvest', 'Nervio vestibular', 'Vestibular nerve', '#facc15', 1.0), 'n3087': ('a_nVIII', 'Nervio vestibulococlear (VIII)', 'Vestibulocochlear nerve (VIII)', '#e8d28a', 1.0),
             'n8': ('a_hueso', 'Hueso temporal', 'Temporal bone', '#e8dcc0', .11), 'n3408': ('a_nuc_ant', 'Núcleo coclear anterior', 'Anterior cochlear nucleus', '#06b6d4', 1.0),
             'n3411': ('a_nuc_post', 'Núcleo coclear posterior', 'Posterior cochlear nucleus', '#0891b2', 1.0), 'n3020': ('a_ci', 'Colículo inferior', 'Inferior colliculus', '#38bdf8', 1.0),
             'n3002': ('a_cgm', 'Cuerpo geniculado medial', 'Medial geniculate body', '#7dd3fc', 1.0), 'n3354': ('a_heschl', 'Giros temporales transversos (Heschl)', 'Transverse temporal gyri (Heschl)', '#06b6d4', 1.0)}

def construye():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    A = RE.carga_atlas(ATL)
    for id_, (nom, es, en, col, op) in ATLAS_COL.items():
        if id_ not in A: print('falta', id_); continue
        if id_ in ('n3288', 'x28', 'x26'): continue          # tuba y músculos: formas orgánicas de audicion_org.py
        V, F, _ = A[id_]; m = pz(nom, [1], es, en, col, nom[2:], op=op); m.cur = lin(col); m.add(V, F)
    C = None
    # pabellón, conducto y variantes
    pm = pz('r_pabellon', [1], 'Pabellón auricular (oreja)', 'Auricle (pinna)', '#e3b39c', 'pab'); RE.pabellon(pm)
    mc = pz('r_cond_cart', [1], 'Conducto auditivo externo (tercio cartilaginoso)', 'External acoustic meatus (cartilaginous third)', '#a9bdd0', 'ccart'); mo = pz('r_cond_oseo', [1], 'Conducto auditivo externo (parte ósea)', 'External acoustic meatus (bony part)', '#e9dfc5', 'coseo')
    ml = pz('r_cond_luz', [1], 'Piel del conducto', 'Meatal skin', '#e8a9a0', 'cluz'); C = RE.conducto(mc, mo, ml, A['n3281'])
    cer = pz('r_cerumen', [4], 'Tapón de cerumen', 'Cerumen plug', '#b8862b', 'cer'); RE.cerumen(cer, C)
    tp = pz('r_tm_perf', [4], 'Membrana timpánica perforada', 'Perforated tympanic membrane', '#c9c6c0', 'tmp'); Pp = RE.tm_perforada(tp, A['n3281'], C)
    gt = pz('tpl_gota', [0], 'Partícula de endolinfa', 'Endolymph particle', '#7dd3fc', 'gota'); gt.cur = lin('#7dd3fc'); lobulo(gt, (0, 0, 0), 1.0, (1, .85, .85), 4242, nu=9, nv=6, rug=.2)
    fr = pz('tpl_frente', [0], 'Frente de onda', 'Wavefront', '#67e8f9', 'frente'); RE.frente_onda(fr)
    EJ = RE.ejes_osiculos(A)
    # formas orgánicas: tuba, tensor del tímpano y estapedio (eje y secciones medidos sobre la malla del atlas), flecha de corriente y platina anquilosada
    tb = pz('a_tuba', [1], 'Tuba auditiva', 'Auditory tube', '#d8a79f', 'tuba'); OR.tuba(tb, A['n3288'][0], A['n20'][0].mean(0))
    Vt_, Vm_ = A['x28'][0], A['n18'][0]; dd = np.linalg.norm(Vt_[:, None, :] - Vm_[None, ::5, :], axis=2); ii = np.unravel_index(np.argmin(dd), dd.shape); ins_t = Vm_[::5][ii[1]]
    te = pz('a_tensor', [1], 'Músculo tensor del tímpano', 'Tensor tympani muscle', '#b5483f', 'tensor'); OR.musculo(te, Vt_, ins_t, frac_t=.26, rt=.26, n=44, ring=16, seed=3)
    se = pz('a_estapedio', [1], 'Músculo estapedio', 'Stapedius muscle', '#b5483f', 'estapedio'); OR.musculo(se, A['x26'][0], EJ['cab'], frac_t=.40, rt=.16, n=26, ring=12, seed=5, esc=1.1)
    fl = pz('tpl_flecha', [0], 'Flecha de corriente', 'Flow arrow', '#f8fafc', 'flecha'); fl.cur = lin('#f8fafc'); OR.flecha(fl)
    Ve_ = A['n20'][0]; bs = Ve_[np.linalg.norm(Ve_ - EJ['pla'], axis=1) < 1.6]; cb = bs.mean(0); Ub = np.linalg.svd(bs - cb, full_matrices=False)[2]
    nv_ = nrm(EJ['vest'] - EJ['pla']); e1_ = Ub[0] - nv_ * (Ub[0] @ nv_)
    aq = pz('a_anq', [4], 'Platina del estribo anquilosada', 'Ankylosed stapes footplate', '#ea580c', 'anq', s=[1], i=['fij']); aq.cur = lin('#ea580c'); OR.collar(aq, cb, nv_, e1_, 1.55, .8)
    # cóclea ampliada y órgano de Corti
    CO.desenrollada(); CO.seccion(); CK = CO.corti()
    # laberinto vestibular
    L = VE.laberinto(A, RE.E0); DS = VE.detalle(); NE_ = VE.neurinoma(A, RE.E0)
    aplica_vis()
    # ─── exporta
    inf = {}
    for nombre, d in PZ.items():
        m = d['m']; V = m.arr(); F = np.array(m.F, int); piv = d['meta']['o']
        if len(V) == 0 or len(F) == 0: print('vacía', nombre); continue
        me = bpy.data.meshes.new(nombre); me.from_pydata(conv(V, piv), [], [tuple(int(x) for x in f) for f in F]); me.update()
        if d['meta']['vc']:
            Cc = m.col(); assert len(Cc) == len(V), (nombre, len(Cc), len(V))
            ca = me.color_attributes.new(name='Col', type='FLOAT_COLOR', domain='POINT'); ca.data.foreach_set('color', np.hstack([Cc, np.ones((len(V), 1))]).reshape(-1))
        ob = bpy.data.objects.new(nombre, me); bpy.context.collection.objects.link(ob)
        meta = dict(d['meta']); meta['nv'] = int(len(V)); meta['nt'] = int(len(F)); meta['bb'] = [[round(float(x), 2) for x in V.min(0)], [round(float(x), 2) for x in V.max(0)]]; inf[nombre] = meta
    L2 = lambda x: [round(float(t), 3) for t in x]
    can = {k: dict(dir=int(d['dir']), c=L2(d['c']), path=[L2(p) for p in d['path'][::2]], n=L2(d['n']), ia=int(d['ia'] // 2), piv=L2(d['piv']), T=L2(d['T']), f=L2(d['f']), ha=round(float(d['ha']), 3), ra=round(float(d['ra']), 3)) for k, d in L['canales'].items()}
    EXTRA.update(E0=L2(RE.E0), ejes={k: (L2(v) if not isinstance(v, float) else v) for k, v in EJ.items()},
                 conducto=dict(P=[L2(p) for p in C['P']], a=L2(C['a']), b=L2(C['b']), nTM=L2(C['nTM']), cTM=L2(C['cTM']), Cr=L2(C['Cr'])), perf=L2(Pp),
                 bm=[CO.BMA, CO.BMB, CO.BME], canales=can, mac={k: dict(c=L2(L[k]['c']), n=L2(L[k]['n']), a1=L2(L[k]['a1']), a2=L2(L[k]['a2'])) for k in ('mac_u', 'mac_s')}, lab_S=VE.S,
                 U0=L2(L['U0']), detalle=DS, corti=dict(XI=CK['XI'], XO=CK['XO'], YB=CK['YB'], YT=CK['YT']), largo=CO.LONG, neu=dict(c=L2(NE_['c']), p0=L2(NE_['p0']), p1=L2(NE_['p1'])))
    os.makedirs(SAL, exist_ok=True)
    bpy.ops.export_scene.gltf(filepath=os.path.join(SAL, 'audicion.glb'), export_format='GLB', export_yup=True, export_apply=False, export_materials='NONE', export_normals=False,
                              export_vertex_color='ACTIVE', export_active_vertex_color_when_no_material=True,
                              export_draco_mesh_compression_enable=True, export_draco_mesh_compression_level=6, export_draco_position_quantization=14)
    import audicion_rot
    audicion_rot.etiquetas(PZ, LAB, EXTRA, L, C, CK, DS, NE_, A)
    with open(os.path.join(SAL, 'audicion.json'), 'w', encoding='utf-8') as f:
        json.dump({'piezas': inf, 'rot': LAB, 'extra': EXTRA, 'nota': 'Esquema no a escala. Generado por tools/neuro/audicion.py (sin primitivas).'}, f, ensure_ascii=False, separators=(',', ':'))
    print('piezas', len(inf), 'vértices', sum(i['nv'] for i in inf.values()), 'triángulos', sum(i['nt'] for i in inf.values()))

if __name__ == '__main__':
    construye()
