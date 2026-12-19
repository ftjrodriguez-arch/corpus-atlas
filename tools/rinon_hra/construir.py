#!/usr/bin/env python3
"""Riñón del hombre del HuBMAP HRA v1.2 (Visible Human Male, CC BY 4.0) ajustado al cuerpo de Corpus (B2.3a).

Sustituye la geometría de n3551/n3552 (riñón) y n3555/n3556 (pelvis renal) y añade corteza, columnas, pirámides y papilas
(ids h28–h35, ver piezas.json). El cuerpo de mujer no se toca (su riñón es otro).

Uso (desde la raíz del repositorio, con numpy, scipy, trimesh y fast-simplification):
  NM=<node_modules con @gltf-transform y draco3dgltf> node tools/rinon_hra/anclas.js TRABAJO/anclas.json \
     n3551,n3552,n3555,n3556,n3557,n3558,n2165,n2166,n2167,n2168,n2169,n2170,n2171,n2172,n2590,n2591,n2592,n2593 \
     m2/urinario.txt,m2/arterial.txt,m2/venoso.txt
  python tools/rinon_hra/construir.py DESCARGAS/hra_VH_Male_v1.2 TRABAJO     # genera TRABAJO/rinon_plano.glb, registro y medidas
  NM=... node tools/rinon_hra/draco.js TRABAJO/rinon_plano.glb data/rinon_hra.glb

Ajuste (por lado): semejanza (escala uniforme + giro + traslación) de cápsula+hilio HRA a riñón+pelvis de Corpus, minimizando la
distancia media bidireccional entre superficies más un término que orienta el hilio hacia la entrada de los vasos renales de Corpus.
"""
import json, os, sys
import numpy as np, trimesh, fast_simplification
from scipy.spatial import cKDTree
from scipy.optimize import minimize
from scipy.spatial.transform import Rotation as Rot

SRC, OUT = sys.argv[1], sys.argv[2]
AQUI = os.path.dirname(os.path.abspath(__file__))
PIEZAS = json.load(open(os.path.join(AQUI, 'piezas.json'), encoding='utf-8'))
A = json.load(open(os.path.join(OUT, 'anclas.json')))
LAM = 0.02  # peso de la orientación del hilio
np.random.seed(0)


def cargar(f):
    s = trimesh.load(f, process=False); o = {}
    for nm in s.graph.nodes_geometry:
        T, g = s.graph[nm]; m = s.geometry[g].copy(); m.apply_transform(T); o[nm] = m
    return o


def anc(i):
    return trimesh.Trimesh(np.array(A[i]['pos']).reshape(-1, 3), np.array(A[i]['idx']).reshape(-1, 3), process=False)


def limpiar(m, max_tris):
    m = trimesh.Trimesh(m.vertices, m.faces, process=True)
    m.merge_vertices(digits_vertex=6); m.update_faces(m.nondegenerate_faces()); m.remove_unreferenced_vertices()
    V, F = np.asarray(m.vertices, np.float32), np.asarray(m.faces, np.int64)
    if len(F) > max_tris:
        V, F = fast_simplification.simplify(V, F, target_count=int(max_tris))
    return trimesh.Trimesh(V, F, process=False)


def ajustar(Hs, Cs, dh, vref):
    tC = cKDTree(Cs)
    def mk(p): return np.exp(p[0]), Rot.from_rotvec(p[4:7]).as_matrix(), p[1:4]
    def f(p):
        s, R, t = mk(p); X = s * (Hs @ R.T) + t
        d = R @ dh
        return tC.query(X)[0].mean() + cKDTree(X).query(Cs)[0].mean() + LAM * (1 - np.dot(d, vref) / np.linalg.norm(d))
    p0 = np.r_[np.log(0.8), Cs.mean(0) - 0.8 * Hs.mean(0), 0, 0, 0]
    r = minimize(f, p0, method='Powell', options={'maxiter': 2000, 'xtol': 1e-4, 'ftol': 1e-8})
    return mk(r.x)


LADOS = {'izquierdo': ('L', 'n3551', 'n3555', 'n2172', 'n2593'), 'derecho': ('R', 'n3552', 'n3556', 'n2171', 'n2591')}
REG = {'fuente': 'HuBMAP Human Reference Atlas, 3D Reference Object Library, VH_Male Kidney v1.2 (CC BY 4.0)', 'lados': {}, 'piezas': {}}
SAL = {}
for lado, (suf, kid, pel, art, ven) in LADOS.items():
    H = cargar(os.path.join(SRC, 'VH_M_Kidney_%s.glb' % suf))
    cap, hil = H['VH_M_kidney_capsule_' + suf], H['VH_M_hilum_of_kidney_' + suf]
    ck, cp = anc(kid), anc(pel)
    Hs = np.vstack([cap.sample(1200), hil.sample(600)]); Cs = np.vstack([ck.sample(1200), cp.sample(600)])
    dh = hil.bounds.mean(0) - cap.bounds.mean(0)
    vref = np.vstack([anc(art).vertices, anc(ven).vertices]).mean(0) - ck.bounds.mean(0); vref /= np.linalg.norm(vref)
    s, R, t = ajustar(Hs, Cs, dh, vref)
    X = s * (Hs @ R.T) + t
    a = cKDTree(Cs).query(X)[0] * 1000; b = cKDTree(X).query(Cs)[0] * 1000
    ang = float(np.degrees(np.arccos(np.dot(R @ dh, vref) / np.linalg.norm(dh))))
    REG['lados'][lado] = {'escala': float(s), 'R': R.tolist(), 't': t.tolist(), 'dist_media_HRA_a_Corpus_mm': float(a.mean()),
                          'dist_media_Corpus_a_HRA_mm': float(b.mean()), 'p95_Corpus_a_HRA_mm': float(np.percentile(b, 95)),
                          'angulo_hilio_vasos_grados': ang}
    tr = lambda m: trimesh.Trimesh(s * (np.asarray(m.vertices, float) @ R.T) + t, m.faces, process=False)
    for p in PIEZAS:
        if p['lado'] != lado:
            continue
        if p['hra'] == 'pyramids':
            ms = [H[k] for k in H if 'pyramid' in k]
        elif p['hra'] == 'papillae':
            ms = [H[k] for k in H if 'papilla' in k]
        else:
            ms = [H[{'capsule': 'VH_M_kidney_capsule_', 'hilum': 'VH_M_hilum_of_kidney_', 'cortex': 'VH_M_outer_cortex_of_kidney_',
                     'columns': 'VH_M_renal_column_'}[p['hra']] + suf]]
        m = trimesh.util.concatenate(ms) if len(ms) > 1 else ms[0]
        m = limpiar(tr(m), p['tris'])
        if p['hra'] == 'capsule':  # la cápsula cubre la corteza: se hincha 0,4 mm hacia fuera para que no parpadeen las dos superficies
            n = np.asarray(trimesh.Trimesh(m.vertices, m.faces, process=False).vertex_normals)
            if np.mean(np.sum(n * (m.vertices - m.vertices.mean(0)), 1)) < 0:
                n = -n
            m = trimesh.Trimesh(np.asarray(m.vertices) + n * 0.0004, m.faces, process=False)
        SAL[p['id']] = m
        REG['piezas'][p['id']] = {'hra': p['hra'], 'tris': int(len(m.faces)), 'nuevo': p['nuevo']}

esc = trimesh.Scene()
for pid, m in SAL.items():
    m.visual = trimesh.visual.ColorVisuals(m); esc.add_geometry(m, node_name=pid, geom_name=pid)
esc.export(os.path.join(OUT, 'rinon_plano.glb'))
json.dump(REG, open(os.path.join(OUT, 'rinon_reg.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
for l, v in REG['lados'].items():
    print(l, 'escala %.3f' % v['escala'], 'HRA a Corpus %.2f mm, Corpus a HRA %.2f mm (p95 %.2f), ángulo hilio-vasos %.0f°' % (
        v['dist_media_HRA_a_Corpus_mm'], v['dist_media_Corpus_a_HRA_mm'], v['p95_Corpus_a_HRA_mm'], v['angulo_hilio_vasos_grados']))
