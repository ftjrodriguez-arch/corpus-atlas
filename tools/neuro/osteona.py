#!/usr/bin/env python3
"""B10.1 · Osteona, viaje de escala del hueso: construye micro/osteona.glb (Draco) y micro/osteona.json con Blender (sin primitivas). Esquema NO a escala.

Uso (desde la raíz del repositorio):
  1) servidor en un puerto y  NODE_PATH=<node_modules con playwright> node tools/neuro/volcar_ids.js <puerto> <atlas_fem.json> '["n152"]' '["oseo"]'
  2) "X:/software/Blender 5.2/blender.exe" -b -P tools/neuro/osteona.py -- micro <atlas_fem.json>
Pasos: 1 fémur del atlas con el plano de corte de la diáfisis · 2 corte del hueso largo (periostio, compacto, esponjoso, médula, endostio, cartílago) · 3 osteonas en el hueso compacto ·
4 una osteona (laminillas, conducto de Havers, osteocitos en lagunas, canalículos, Volkmann) · 5 el osteocito en su laguna · 6 trabéculas del hueso esponjoso.
Variantes: osteoporosis (pasos 2 y 6) y fractura con callo (paso 2, tres fases). Todo se calcula con numpy y se pasa a Blender con from_pydata (osteona_base/_hueso/_micro.py).
Coordenadas: esquema (x, y, z); Blender (X, Y, Z) = (x, −z, y), el exportador glTF (y arriba) devuelve el esquema. El fémur del atlas va en mm menos E0."""
import json, math, os, sys
import numpy as np
import bpy
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from osteona_base import *
import osteona_hueso as OH, osteona_micro as OM

a_ = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
SAL = a_[0] if a_ else 'micro'; ATL = a_[1] if len(a_) > 1 else 'X:/tmp/corpus-v173/FINAL/B10/trabajo/atlas_fem.json'
R = lambda x, n=1: np.round(np.asarray(x, float), n).tolist()
V3 = {}

def pz_(nombre, es, en, color, pasos, i=None, op=1.0):
    m = pz(nombre, [1], es, en, color, '', op=op); V3[nombre] = {1: list(pasos)}
    PZ[nombre]['meta']['i'] = i; return m

def femur():
    o = json.load(open(ATL))['n152']; V = np.array(o['v'], float).reshape(-1, 3); F = np.array(o['i'], int).reshape(-1, 3)
    E0 = np.array([-90., 657., -20.]); V = V - E0
    m = pz_('a_femur', 'Fémur derecho (atlas)', 'Right femur (atlas)', '#e8dcc0', [1]); m.cur = lin('#e8dcc0'); m.add(V, F)
    # plano de corte de la diáfisis: contorno real de la sección (vértices del atlas a la altura del plano), ampliado alrededor del eje de la diáfisis
    ys = 0.0; S = V[np.abs(V[:, 1] - ys) < 4.0]; c = S[:, [0, 2]].mean(0); a = np.arctan2(S[:, 0] - c[0], S[:, 2] - c[1]); r = np.hypot(S[:, 0] - c[0], S[:, 2] - c[1])
    th = np.linspace(0, TAU, 48, endpoint=False); o_ = np.argsort(a); rad = np.interp(th, a[o_], r[o_], period=TAU)
    rad = np.convolve(np.r_[rad[-3:], rad, rad[:3]], np.ones(5) / 5, 'same')[3:-3]
    fr = lambda t: float(np.interp(t, th, rad, period=TAU))
    mp = pz_('f_plano', 'Plano de corte de la diáfisis', 'Cutting plane of the shaft', '#7dd3fc', [1], op=.45)
    disco(mp, c[0], c[1], ys, lambda t: fr(t) * 3.4, None, 48, 3, cf=LIN('#7dd3fc'))
    ms = pz_('f_seccion', 'Sección de la diáfisis (cortical y médula)', 'Section of the shaft (cortex and marrow)', '#e6d9b8', [1])
    cfr = lambda kind, P: np.tile(LIN('#f1c84a' if np.hypot(P[:, 0] - c[0], P[:, 2] - c[1]).mean() < 0 else '#e6d9b8'), (len(P), 1))
    disco(ms, c[0], c[1], ys + .6, lambda t: fr(t) * 1.02, lambda t: fr(t) * .62, 48, 3, cf=LIN('#f6edd2'))
    mm = pz_('f_medula', 'Médula ósea de la diáfisis', 'Shaft marrow', '#f1c84a', [1])
    disco(mm, c[0], c[1], ys + .6, lambda t: fr(t) * .62, None, 48, 4, cf=LIN('#f1c84a'))
    EXTRA['fem'] = dict(E0=R(E0), c=R(c), r=R(float(np.mean(rad)), 1))
    return dict(femur=tuple(V[np.argmax(V[:, 1] * .2 - V[:, 0] * .8)].tolist()), plano=(c[0] + fr(.9) * 3.4 * math.sin(.9), ys, c[1] + fr(.9) * 3.4 * math.cos(.9)))

def construye():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    A = {}
    import time; T0 = time.time(); tick = lambda n: print('t', n, round(time.time() - T0, 1), flush=True)
    A.update(femur()); tick('femur')
    for var in ('nor', 'osp', 'fx'): A[var] = OH.hueso_largo(var, pz_, V3, None); tick(var)
    A['b3'] = OM.micro3(pz_, V3); tick('m3'); A['b4'] = OM.micro4(pz_, V3); tick('m4'); A['b5'] = OM.micro5(pz_, V3); tick('m5')
    A['t'] = OH.esponjoso_bloque('nor', pz_, None); OH.esponjoso_bloque('osp', pz_, None); tick('trab')
    for nom_, vs in V3.items():
        if nom_ not in PZ: continue
        me = PZ[nom_]['meta']; me['v'] = list(vs.keys()); me['s'] = {str(k): v for k, v in vs.items() if v is not None} or None
    # etiquetas: k = clave de la ficha; p = pieza; q = punto de anclaje (el visor busca el vértice visible más cercano de esa pieza)
    anc = A['nor']; ao = A['osp']; af = A['fx']; b3, b4, b5, t = A['b3'], A['b4'], A['b5'], A['t']
    rot([1], [1], 'femur', 'a_femur', A['femur']); rot([1], [1], 'plano', 'f_plano', A['plano'])
    for var, a, sf, iv in (('nor', anc, '', ['nor']), ('osp', ao, '_osp', ['osteoporosis']), ('fx', af, '_fx', ['callo'])):
        rot([1], [2], 'compacto', 'h_compacto' + sf, a['compacto'], i=iv); rot([1], [2], 'medula', 'h_medula' + sf, a['medula'], i=iv); rot([1], [2], 'endostio', 'h_endostio' + sf, a['endostio'], i=iv)
        rot([1], [2], 'esponjoso', 'h_esponjoso' + sf, a['esponjoso'], i=iv)
        rot([1], [2], 'periostio', 'h_periostio' + ('_fx' if var == 'fx' else ''), a['periostio'], i=iv)
    rot([1], [2], 'cartilago', 'h_cartilago', anc['cartilago'], i=['nor', 'osteoporosis', 'callo'])
    for k_, p_ in (('hematoma', 'f_hematoma'), ('blando', 'f_blando'), ('duro', 'f_duro')): rot([1], [2], k_, p_, (14.5, -17.0 + 2, 10.0), i=['callo'])
    rot([1], [3], 'osteona', 'o_matriz', b3['osteona']); rot([1], [3], 'havers', 'o_matriz', b3['havers']); rot([1], [3], 'volkmann', 'o_vasos', (-6.0, b3['volk'][1] - .5, -16.8))
    rot([1], [3], 'intersticiales', 'o_matriz', b3['inter']); rot([1], [3], 'circunf', 'o_matriz', b3['circ']); rot([1], [3], 'periostio', 'o_periostio', b3['peri'])
    rot([1], [4], 'laminilla', 'd_laminillas', b4['lam']); rot([1], [4], 'havers', 'd_laminillas', b4['havers']); rot([1], [4], 'vaso', 'd_vaso', b4['vaso'])
    rot([1], [4], 'canaliculos', 'd_canaliculos', b4['canal']); rot([1], [4], 'lacuna', 'd_lagunas', b4['lag']); rot([1], [4], 'osteocito', 'd_osteocitos', b4['lag']); rot([1], [4], 'volkmann', 'd_volkmann', b4['vol'])
    for k_, p_ in (('lacuna', 'c_matriz'), ('osteocito', 'c_cuerpo'), ('nucleo', 'c_nucleo'), ('procesos', 'c_prolongaciones'), ('canaliculos', 'c_matriz'), ('vecino', 'c_vecinos'), ('union', 'c_uniones')):
        rot([1], [5], k_, p_, b5[{'canaliculos': 'canalic'}.get(k_, k_ if k_ != 'lacuna' else 'laguna')])
    rot([1], [6], 'trabecula', 't_trab', t['trab'], i=['nor', 'callo']); rot([1], [6], 'trabecula', 't_trab_osp', t['trab'], i=['osteoporosis'])
    rot([1], [6], 'areolas', 't_trab', t['nudo'], i=['nor', 'callo']); rot([1], [6], 'cortical', 't_cortical', t['cort'])
    exporta()

def exporta():
    os.makedirs(SAL, exist_ok=True); inf = {}
    for nombre, d in PZ.items():
        m = d['m']; V = m.arr()
        if len(V) == 0: print('vacía', nombre); continue
        F = np.array(m.F, int); piv = d['meta']['o']
        me = bpy.data.meshes.new(nombre); me.from_pydata(conv(V, piv), [], [tuple(int(x) for x in f) for f in F]); me.update()
        Cc = np.hstack([m.col(), np.ones((len(V), 1))]); assert len(Cc) == len(V), (nombre, len(Cc), len(V))
        ca = me.color_attributes.new(name='Col', type='FLOAT_COLOR', domain='POINT'); ca.data.foreach_set('color', Cc.reshape(-1))
        ob = bpy.data.objects.new(nombre, me); bpy.context.collection.objects.link(ob)
        meta = dict(d['meta']); meta['nv'] = int(len(V)); meta['nt'] = int(len(F)); meta['bb'] = [R(V.min(0), 2), R(V.max(0), 2)]; inf[nombre] = meta
    kw = dict(export_format='GLB', export_yup=True, export_apply=False, export_materials='NONE', export_normals=False, export_vertex_color='ACTIVE', export_active_vertex_color_when_no_material=True,
              export_draco_mesh_compression_enable=True, export_draco_mesh_compression_level=6, export_draco_position_quantization=14, export_draco_color_quantization=10)
    bpy.ops.export_scene.gltf(filepath=os.path.join(SAL, 'osteona.glb'), **kw)
    with open(os.path.join(SAL, 'osteona.json'), 'w', encoding='utf-8') as f:
        json.dump({'piezas': inf, 'rot': LAB, 'extra': EXTRA, 'nota': 'Esquema no a escala. Generado por tools/neuro/osteona.py (sin primitivas).'}, f, ensure_ascii=False, separators=(',', ':'))
    print('piezas', len(inf), 'vértices', sum(i['nv'] for i in inf.values()), 'triángulos', sum(i['nt'] for i in inf.values()))

if __name__ == '__main__':
    construye()
