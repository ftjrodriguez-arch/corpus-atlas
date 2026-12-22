#!/usr/bin/env python3
"""B12.3 · Digestión: construye micro/digestion.glb (Draco), micro/digestion_def.glb y micro/digestion.json con Blender (sin primitivas).

Uso (desde la raíz del repositorio):
  1) servidor en un puerto y  NODE_PATH=<node_modules con playwright> node tools/neuro/volcar_digestion.js <puerto> <atlas_dig.json>
  2) "X:/software/Blender 5.2/blender.exe" -b -P tools/neuro/digestion.py -- micro <atlas_dig.json>

Vistas: 1 recorrido del bolo (boca, esófago, estómago, duodeno, yeyuno e íleon, colon) · 2 vista endoscópica (esófago, estómago, colon) · 3 pared intestinal y viaje de escala
(capas, pliegues circulares y vellosidades, vellosidad, enterocito, borde en cepillo). Esquema NO a escala.
Piezas del atlas (volcado en mm, restando E0 = (0, 1000, 20)): lengua, paladar blando, faringe, epiglotis, esófago, estómago, duodeno, yeyuno, colon, recto, ano, hígado, vesícula, páncreas.
Piezas nuevas (numpy → from_pydata, color por vértice): esófago denso rehecho a partir de la malla del atlas, revestimientos para la endoscopia (esófago con pliegues longitudinales,
estómago con rugosidades sobre la malla del atlas subdividida, colon con haustras y pliegues semilunares), bolo, partículas y toda la pared (digestion_pared.py).
Deformables: el esófago denso y el yeyuno del atlas llevan en el color (RGB) el desplazamiento de cada vértice a su eje y en alfa el parámetro a lo largo del tubo,
para que el visor pueda hacer pasar la onda peristáltica sin depender del orden de los vértices (Draco los reordena)."""
import json, math, os, sys
import numpy as np
import bpy
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from audicion_base import *
import digestion_tubo as TU
from digestion_tubo import E0

a_ = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
SAL = a_[0] if a_ else 'micro'; ATL = a_[1] if len(a_) > 1 else 'X:/tmp/corpus-v173/FINAL/B12/digestion/atlas_dig.json'
RAIZ = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
CAT = {r[0]: r for r in json.load(open(os.path.join(RAIZ, 'data', 'catalog.json'), encoding='utf-8'))}
R = lambda x, n=1: np.round(np.asarray(x, float), n).tolist()
def sstep(a, b, x):
    t = np.clip((np.asarray(x, float) - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)

# ───────────── grupos de foco y tabla de visibilidad (vista 1: todo el tubo, lo que no es el paso se atenúa) ─────────────
GRUPOS = {'boca': 1, 'esofago': 2, 'estomago': 3, 'duodeno': 4, 'delgado': 5, 'colon': 6}
ATLAS = [  # id, nombre de la pieza, color, opacidad, grupo, ¿visible en la vista 1?
 ('n3493', 'a_lengua', '#c9686a', 1.0, 'boca'), ('n3597', 'a_paladar', '#d98a86', 1.0, 'boca'), ('n3593', 'a_orofaringe', '#e3a39a', .55, 'boca'), ('n3594', 'a_nasofaringe', '#e8b0a8', .45, 'boca'),
 ('n3521', 'a_epiglotis', '#e9d9a6', 1.0, 'boca'), ('n3480', 'a_encia', '#e07f86', .30, 'boca'),
 ('n3496', 'a_estomago', '#d9847a', .92, 'estomago'), ('n3497', 'a_duodeno', '#d9a05a', 1.0, 'duodeno'),
 ('n3520', 'a_pancreas', '#e6c27a', .55, 'duodeno'), ('n3515', 'a_higado', '#8b3a2a', .26, 'duodeno'), ('n3516', 'a_vesicula', '#6aa84f', .85, 'duodeno'),
 ('n3517', 'a_colédoco', '#4aa84a', 1.0, 'duodeno'), ('n3518', 'a_wirsung', '#e8d25a', 1.0, 'duodeno'),
 ('n3504', 'a_colon_asc', '#cfa070', 1.0, 'colon'), ('n3506', 'a_colon_trans', '#cfa070', 1.0, 'colon'), ('n3505', 'a_colon_desc', '#cfa070', 1.0, 'colon'), ('n3503', 'a_sigmoide', '#cfa070', 1.0, 'colon'),
 ('xRect', 'a_recto', '#c08a6a', 1.0, 'colon'), ('xAnal', 'a_ano', '#b87a5a', 1.0, 'colon'), ('n3499', 'a_apendice', '#d9a07a', 1.0, 'colon'),
 ('n16', 'c_mandibula', '#e8dcc0', 1.0, 'ctx'), ('n17', 'c_hioides', '#e8dcc0', 1.0, 'ctx'), ('n38', 'c_tiroides', '#cfe0ec', 1.0, 'ctx'), ('n39', 'c_cricoides', '#cfe0ec', 1.0, 'ctx'),
 ('n3522', 'c_traquea', '#9fb8c8', .7, 'ctx'), ('n13', 'c_maxilar', '#e8dcc0', 1.0, 'ctx'), ('n14', 'c_palatino', '#e8dcc0', 1.0, 'ctx'),
 ('n3500', 'a_tenia1', '#a87a3a', 1.0, 'colon'), ('n3501', 'a_tenia2', '#a87a3a', 1.0, 'colon'), ('n3502', 'a_tenia3', '#a87a3a', 1.0, 'colon')]
NOMBRES = {}
ESPESOR = {'a_epiglotis': 2.2, 'a_paladar': 2.4, 'a_orofaringe': 1.0}   # mm de semigrosor en el centro (esquema)
def nom(id_):
    r = CAT.get(id_); return (r[2], r[1]) if r else (id_, id_)

def conecta(P_, Q_):
    """Ordena dos trozos de eje para que el final de uno toque el comienzo del otro."""
    best = None
    for fa in (0, 1):
        for fb in (0, 1):
            A = P_[::-1] if fa else P_; B = Q_[::-1] if fb else Q_; d = np.linalg.norm(A[-1] - B[0])
            if best is None or d < best[0]: best = (d, A, B)
    return best[1], best[2]

def construye():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    A = TU.carga(ATL)
    # reparación de la malla de partida (regla 5): el estómago del atlas tiene una ventana circular en la cara anterior y el duodeno un agujero diminuto; se cierran con un casquete
    for k, mn_, mx_, alto in (('n3496', 40, 99, 5.0), ('n3497', 3, 9, 0.5)):
        V_, F_, nb_ = A[k]
        for lz in TU.lazos_borde(F_):
            if mn_ <= len(lz) <= mx_:
                V_, F_ = TU.tapa_agujero(V_, F_, lz, alto); print('agujero cerrado', k, len(lz))
        A[k] = (V_, F_, nb_)
    V3 = {}   # visibilidad: pieza → {vista: pasos | None}
    # ─── piezas del atlas en la vista 1 (foco por grupo) y en el mapa de la vista 2
    for id_, nombre, col, op, grp in ATLAS:
        if id_ not in A: print('falta', id_); continue
        V, F, _ = A[id_]; es, en = nom(id_)
        if nombre in ('a_epiglotis', 'a_paladar'): V = TU.suaviza_malla(V, F, 120 if nombre == 'a_epiglotis' else 6, .5, nombre == 'a_epiglotis')     # lisa, sin la rugosidad de esponja de la malla del atlas
        if nombre in ESPESOR: V, F = TU.engrosa(V, F, ESPESOR[nombre])        # epiglotis y paladar blando con grosor (laminas de 0 mm en el atlas)
        m = pz(nombre, [1, 2], es, en, col, grp, op=op); m.cur = lin(col); m.add(V, F)
        V3[nombre] = {1: [1]} if grp == 'ctx' else {1: None, 2: None}
        if grp in ('boca', 'ctx'): PZ[nombre]['meta']['clip'] = 1
    # ─── ejes (curva principal sobre las mallas del atlas)
    Veso = A['n3495'][0]; Ceso = TU.centros(Veso, 10); Peso = TU.remuestrea(TU.suaviza(Ceso, 1.5), 100)
    if Peso[0][1] > Peso[-1][1]: Peso = Peso[::-1]            # de abajo (cardias) a arriba; la ruta del bolo la recorre al revés
    Rpol, MC_ = TU.perfil_polar(Veso, Peso, nth=28, anch=3.0, r_min=4.0)
    Vst = A['n3496'][0]
    Pst = TU.curva_principal(Vst, [(10, 198, -6), (35, 200, 5), (58, 176, 15), (62, 148, 20), (38, 126, 33), (5, 118, 40), (-18, 128, 38)], n=50, it=2, sig=3.0)
    Pst = TU.centraliza(Vst, Pst, rho=26.0, it=3, k=.3)
    Vdu = A['n3497'][0]
    Pdu = TU.curva_principal(Vdu, [(-18, 128, 38), (-42, 132, 22), (-55, 100, 10), (-52, 60, 8), (-30, 48, 8), (10, 58, 12), (28, 76, 22)], n=60, it=16, sig=2.2)
    Vje = A['n3498'][0]; Wj = 10; Cje_all = np.vstack([TU.centros(Vje, Wj, paso=1)])      # un centro por vértice (ventana de un anillo)
    Pje = TU.remuestrea(TU.suaviza(TU.centros(Vje, Wj), 2.0), 220)
    if np.linalg.norm(Pje[0] - Pdu[-1]) > np.linalg.norm(Pje[-1] - Pdu[-1]): Pje = Pje[::-1]
    # colon: ciego → ascendente → transverso → descendente → sigmoide → recto → ano
    ca = TU.suaviza(TU.centros(A['n3504'][0], 16), 1.5); ct = TU.suaviza(TU.centros(A['n3506'][0], 18), 1.5); cd = TU.suaviza(TU.centros(A['n3505'][0], 17), 2.5)
    if ca[0][1] > ca[-1][1]: ca = ca[::-1]                      # del ciego (abajo) hacia arriba
    orienta = lambda prev, nxt: nxt[::-1] if np.linalg.norm(prev[-1] - nxt[-1]) < np.linalg.norm(prev[-1] - nxt[0]) else nxt
    ct = orienta(ca, ct); cd = orienta(ct, cd)
    Vsig = np.vstack([A['n3503'][0], A['xRect'][0], A['xAnal'][0]])
    Psr = TU.curva_principal(Vsig, [cd[-1], (10, -100, -66), (-15, -90, -55), (-5, -115, -65), (-5, -135, -68), (0, -182, -50)], n=40, it=12, sig=2.4)
    Pcol = np.vstack([ca, ct[1:], cd[1:], Psr[1:]]); Pcol = TU.remuestrea(Pcol, 220)
    Pboca = TU.remuestrea(np.array([(0, 523, 44), (0, 516, 24), (0, 500, 0), (0, 487, -10), tuple(Peso[-1])], float), 24)
    EXTRA.update(E0=R(E0), eso=dict(P=R(Peso), nth=28, ni=len(Peso)), est=R(Pst), duo=R(Pdu), jej=R(Pje, 1), col=R(Pcol), boca=R(Pboca),
                 desc=R(TU.remuestrea(cd, 60)), asc=R(TU.remuestrea(ca, 30)), trans=R(TU.remuestrea(ct, 30)))
    print('largos (mm): esófago %.0f estómago %.0f duodeno %.0f yeyuno %.0f colon %.0f' % tuple(np.linalg.norm(np.diff(p, axis=0), axis=1).sum() for p in (Peso, Pst, Pdu, Pje, Pcol)))
    # ─── esófago denso (malla del atlas remuestreada): pared exterior, deformable (RGB = desplazamiento al eje, alfa = parámetro)
    G = TU.rejilla(Peso, Rpol, MC_); ni, nth = G.shape[:2]
    rr = np.random.default_rng(3); th = np.arange(nth) / nth * 2 * math.pi
    G = G + (rr.normal(size=G.shape) * 0).astype(float)
    ge = pz('g_esofago', [1], 'Esófago (malla del atlas remuestreada)', 'Oesophagus (resampled atlas mesh)', '#d08a85', 'esofago', vc=True)
    ge.cur = lin('#d08a85'); malla_rejilla(ge, G, cerrado_j=True)
    V3['g_esofago'] = {1: None, 2: None}
    PZ['g_esofago']['codif'] = (np.repeat(Peso, nth, axis=0), np.repeat(np.linspace(0, 1, ni), nth))
    # ─── yeyuno del atlas con desplazamientos codificados
    Cje = Cje_all; off = np.clip(Vje - Cje, -16, 16); tpar = np.linspace(0, 1, len(Vje))
    # el parámetro a lo largo del tubo: distancia acumulada de los centros, de la unión duodenoyeyunal al final
    sc = np.r_[0, np.cumsum(np.linalg.norm(np.diff(Cje, axis=0), axis=1))]; sc = sc / sc[-1]
    if np.linalg.norm(Cje[0] - Pdu[-1]) > np.linalg.norm(Cje[-1] - Pdu[-1]): sc = 1 - sc
    jm = PZ['a_yeyuno'] if 'a_yeyuno' in PZ else None
    jj = pz('a_yeyuno', [1, 2], 'Yeyuno (en el atlas: el intestino delgado)', 'Jejunum (the small bowel in the atlas)', '#e0907a', 'delgado', vc=True)
    jj.cur = lin('#e0907a'); jj.add(Vje, A['n3498'][1]); PZ['a_yeyuno']['codif'] = (Cje, sc); V3['a_yeyuno'] = {1: None, 2: None}
    # ─── bolo y partículas (formas orgánicas)
    import digestion_forma as FO
    b = pz('tpl_bolo', [0], 'Bolo alimenticio', 'Food bolus', '#ffffff', 'bolo'); FO.bolo(b, 11)
    qm = pz('tpl_quimo', [0], 'Quimo', 'Chyme', '#ffffff', 'quimo'); FO.quimo(qm, 15)
    ac = pz('tpl_acido', [0], 'Contenido ácido', 'Acid content', '#12a83c', 'acido'); FO.gota(ac, 12)
    gs = pz('tpl_gas', [0], 'Gas', 'Gas', '#d5dcff', 'gas'); FO.burbuja(gs, 13)
    ba = pz('tpl_bilis', [0], 'Bilis y jugo pancreático', 'Bile and pancreatic juice', '#facc15', 'bilis'); ba.cur = lin('#facc15'); lobulo(ba, (0, 0, 0), 1.0, (1, .8, .8), 14, nu=10, nv=7, rug=.2)
    # ─── revestimientos para la endoscopia (vista 2)
    import digestion_luz as LZ
    LZ.esofago(Peso, Rpol, MC_, V3); LZ.estomago(A['n3496'], Pst, V3); LZ.colon(cd, A['n3505'][0], V3)
    # ─── vista 3: pared intestinal (esquema)
    import digestion_pared as PA
    PA.pared(V3)
    # ─── visibilidad y exportación
    for nom_, vs in V3.items():
        if nom_ not in PZ: continue
        me = PZ[nom_]['meta']; me['v'] = list(vs.keys()); me['s'] = {str(k): v for k, v in vs.items() if v is not None} or None
    VAR.update({}) if False else None
    exporta()

def exporta():
    os.makedirs(SAL, exist_ok=True)
    inf = {}
    def malla(nombre, d):
        m = d['m']; V = m.arr(); F = np.array(m.F, int); piv = d['meta']['o']
        me = bpy.data.meshes.new(nombre); me.from_pydata(conv(V, piv), [], [tuple(int(x) for x in f) for f in F]); me.update()
        if 'codif' in d:
            C0, t = d['codif']; off = np.clip(V - C0, -16, 16); rgb = off / 32 + .5
            Cc = np.hstack([rgb, np.asarray(t, float)[:, None]])
        else:
            Cc = np.hstack([m.col(), np.ones((len(V), 1))])
        assert len(Cc) == len(V), (nombre, len(Cc), len(V))
        ca = me.color_attributes.new(name='Col', type='FLOAT_COLOR', domain='POINT'); ca.data.foreach_set('color', Cc.reshape(-1))
        ob = bpy.data.objects.new(nombre, me); bpy.context.collection.objects.link(ob)
        meta = dict(d['meta']); meta['nv'] = int(len(V)); meta['nt'] = int(len(F)); meta['bb'] = [R(V.min(0), 2), R(V.max(0), 2)]
        if 'codif' in d: meta['cod'] = 1
        inf[nombre] = meta
    for nombre, d in PZ.items():
        if len(d['m'].arr()) == 0: print('vacía', nombre); continue
        malla(nombre, d)
    kw = dict(export_format='GLB', export_yup=True, export_apply=False, export_materials='NONE', export_normals=False, export_vertex_color='ACTIVE', export_active_vertex_color_when_no_material=True,
              export_draco_mesh_compression_enable=True, export_draco_mesh_compression_level=6, export_draco_position_quantization=14, export_draco_color_quantization=12)
    bpy.ops.export_scene.gltf(filepath=os.path.join(SAL, 'digestion.glb'), **kw)
    import digestion_rot
    digestion_rot.etiquetas(PZ, LAB, EXTRA)
    with open(os.path.join(SAL, 'digestion.json'), 'w', encoding='utf-8') as f:
        json.dump({'piezas': inf, 'rot': LAB, 'extra': EXTRA, 'nota': 'Esquema no a escala. Generado por tools/neuro/digestion.py (sin primitivas).'}, f, ensure_ascii=False, separators=(',', ':'))
    print('piezas', len(inf), 'vértices', sum(i['nv'] for i in inf.values()), 'triángulos', sum(i['nt'] for i in inf.values()))

if __name__ == '__main__':
    construye()
