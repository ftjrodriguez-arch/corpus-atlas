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
import numpy as np, trimesh, fast_simplification, scipy.sparse
from scipy.spatial import cKDTree
from scipy.optimize import minimize
from scipy.spatial.transform import Rotation as Rot

SRC, OUT = sys.argv[1], sys.argv[2]
SEXO = sys.argv[3] if len(sys.argv) > 3 else 'H'   # H = Visible Human Male (piezas.json); M = Visible Human Female (piezas_f.json)
PRE = 'VH_M_' if SEXO == 'H' else 'VH_F_'
SUF = '' if SEXO == 'H' else '_f'
# peso del ancla del uréter en el ajuste (distancia del extremo superior del uréter al hilio), por lado. En el izquierdo empeora
# la superficie y los vasos (probado 1 y 3); en el derecho (peso 1) acerca el uréter de 6 mm a 0,5 mm pero empeora la superficie 0,5-0,9 mm: se deja en 0 y el uréter se alarga con tubo (B2.3a-i).
UR_W_LADO = {'izquierdo': float(os.environ.get('UR_W_I', '0')), 'derecho': float(os.environ.get('UR_W_D', '0'))}
UR_W = 0.0
AQUI = os.path.dirname(os.path.abspath(__file__))
PIEZAS = json.load(open(os.path.join(AQUI, 'piezas%s.json' % SUF), encoding='utf-8'))
A = json.load(open(os.path.join(OUT, 'anclas%s.json' % SUF)))
LAM = 0.02  # peso de la orientación del hilio
# hinchado de la cápsula hacia fuera (mm): la corteza está justo debajo y los dos dibujos no deben parpadear.
INFLA = 0.0004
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


def ajustar(Hs, Cs, dh, vref, U=None):
    tC = cKDTree(Cs)
    def mk(p): return np.exp(p[0]), Rot.from_rotvec(p[4:7]).as_matrix(), p[1:4]
    def f(p):
        s, R, t = mk(p); X = s * (Hs @ R.T) + t
        d = R @ dh
        c = tC.query(X)[0].mean() + cKDTree(X).query(Cs)[0].mean() + LAM * (1 - np.dot(d, vref) / np.linalg.norm(d))
        if UR_W and U is not None:
            c += UR_W * cKDTree(X[1200:]).query(U)[0].mean()
        return c
    p0 = np.r_[np.log(0.8), Cs.mean(0) - 0.8 * Hs.mean(0), 0, 0, 0]
    r = minimize(f, p0, method='Powell', options={'maxiter': 2000, 'xtol': 1e-4, 'ftol': 1e-8})
    return mk(r.x)


def anillos(O, a, perfil, n=14):
    """Superficie de revolución alrededor del eje a por O: perfil = [(altura, radio)...]; el radio 0 es un solo vértice."""
    u = np.cross(a, [0, 0, 1.0]); u = u / np.linalg.norm(u) if np.linalg.norm(u) > 1e-6 else np.array([1.0, 0, 0]); v = np.cross(a, u)
    V, idx = [], []
    for h, r in perfil:
        if r < 1e-9:
            idx.append([len(V)]); V.append(O + a * h)
        else:
            idx.append(list(range(len(V), len(V) + n)))
            V += [O + a * h + r * (np.cos(2 * np.pi * j / n) * u + np.sin(2 * np.pi * j / n) * v) for j in range(n)]
    F = []
    for r0, r1 in zip(idx[:-1], idx[1:]):
        for j in range(n):
            if len(r1) == 1: F.append([r0[j], r0[(j + 1) % n], r1[0]])
            elif len(r0) == 1: F.append([r0[0], r1[(j + 1) % n], r1[j]])
            else: F += [[r0[j], r0[(j + 1) % n], r1[(j + 1) % n]], [r0[j], r1[(j + 1) % n], r1[j]]]
    return np.array(V), np.array(F), idx


def calices(piras, hilio):
    """Cálices menores esquemáticos: una copa con grosor (pared de 0,6 mm) abierta hacia la pirámide, con la cúpula hacia el seno, y un
    infundíbulo que va al centro del hilio. El eje de cada copa va del centro de la pirámide a su vértice (el punto más cercano al seno)."""
    hc = np.asarray(hilio.vertices).mean(0); R, ri = 0.0045, 0.0039; Ms = []
    for pm in piras:
        pv = np.asarray(pm.vertices); d = np.linalg.norm(pv - hc, axis=1); near = pv[d < d.min() + 0.002]; apex = near.mean(0)
        a = apex - pv.mean(0); a /= np.linalg.norm(a)
        O = apex - a * 0.0005
        ext = [(-0.002, R)] + [(R * np.sin(f), R * np.cos(f)) for f in np.radians([0, 25, 50, 70, 85])] + [(R, 0.0)]
        inte = [(-0.002, ri)] + [(ri * np.sin(f), ri * np.cos(f)) for f in np.radians([0, 25, 50, 70, 85])] + [(ri, 0.0)]
        Ve, Fe, ie = anillos(O, a, ext); Vi, Fi, ii = anillos(O, a, inte)
        n = 14; V = np.vstack([Ve, Vi]); off = len(Ve); F = [Fe, Fi[:, ::-1] + off]
        # borde de la copa: se une la primera corona exterior con la interior
        for j in range(n):
            F.append(np.array([[ie[0][j], ie[0][(j + 1) % n], ii[0][(j + 1) % n] + off], [ie[0][j], ii[0][(j + 1) % n] + off, ii[0][j] + off]])[:, ::-1])
        # infundíbulo: tubo cerrado de 1,4 mm de radio desde la cúpula hasta el centro del hilio
        top = O + a * R; L = np.linalg.norm(hc - top); b = (hc - top) / L
        nn = max(2, int(L / 0.002)); perf = [(L * t, 0.0014) for t in np.linspace(0, 1, nn + 1)] + [(L, 0.0)]
        Vt, Ft, it = anillos(top, b, perf)
        Ms.append(trimesh.Trimesh(np.vstack([V, Vt]), np.vstack(F + [Ft + len(V)]), process=False))
    m = trimesh.util.concatenate(Ms)
    return trimesh.Trimesh(np.asarray(m.vertices, np.float32), m.faces, process=False)


LADOS = {'izquierdo': ('L', 'n3551', 'n3555', 'n2172', 'n2593', 'n3557'), 'derecho': ('R', 'n3552', 'n3556', 'n2171', 'n2591', 'n3558')}
REG = {'fuente': 'HuBMAP Human Reference Atlas, 3D Reference Object Library, VH_Male Kidney v1.2 (CC BY 4.0)', 'lados': {}, 'piezas': {}}
SAL = {}
for lado, (suf, kid, pel, art, ven, ure) in LADOS.items():
    H = cargar(os.path.join(SRC, PRE + 'Kidney_%s.glb' % suf))
    cap, hil = H[PRE + 'kidney_capsule_' + suf], H[PRE + 'hilum_of_kidney_' + suf]
    ck, cp = anc(kid), anc(pel)
    Hs = np.vstack([cap.sample(1200, seed=0), hil.sample(600, seed=0)]); Cs = np.vstack([ck.sample(1200, seed=0), cp.sample(600, seed=0)])  # con semilla: el ajuste se repite igual
    dh = hil.bounds.mean(0) - cap.bounds.mean(0)
    vref = np.vstack([anc(art).vertices, anc(ven).vertices]).mean(0) - ck.bounds.mean(0); vref /= np.linalg.norm(vref)
    UR_W = UR_W_LADO[lado]
    Uv = anc(ure).vertices; U = Uv[Uv[:, 1] > np.percentile(Uv[:, 1], 95)]
    s, R, t = ajustar(Hs, Cs, dh, vref, U)
    X = s * (Hs @ R.T) + t
    a = cKDTree(Cs).query(X)[0] * 1000; b = cKDTree(X).query(Cs)[0] * 1000
    ang = float(np.degrees(np.arccos(np.dot(R @ dh, vref) / np.linalg.norm(dh))))
    REG['lados'][lado] = {'escala': float(s), 'R': R.tolist(), 't': t.tolist(), 'dist_media_HRA_a_Corpus_mm': float(a.mean()),
                          'dist_media_Corpus_a_HRA_mm': float(b.mean()), 'p95_Corpus_a_HRA_mm': float(np.percentile(b, 95)),
                          'angulo_hilio_vasos_grados': ang, 'ureter_a_hilio_mm': float(cKDTree(X[1200:]).query(U)[0].min() * 1000)}
    tr = lambda m: trimesh.Trimesh(s * (np.asarray(m.vertices, float) @ R.T) + t, m.faces, process=False)
    for p in PIEZAS:
        if p['lado'] != lado:
            continue
        if p['hra'] == 'calyces':
            piras = [tr(H[k]) for k in H if 'pyramid' in k]
            m = calices(piras, tr(hil)); SAL[p['id']] = m
            REG['piezas'][p['id']] = {'hra': 'esquemático', 'tris': int(len(m.faces)), 'nuevo': True, 'nota': 'cálices modelados a mano (copas con grosor + infundíbulo) alrededor del vértice de cada pirámide'}
            continue
        if p['hra'] == 'pyramids':
            ms = [trimesh.smoothing.filter_taubin(H[k].copy(), iterations=12) for k in H if 'pyramid' in k]
        elif p['hra'] == 'papillae':
            ms = [H[k] for k in H if 'papilla' in k]
        else:
            ms = [H[{'capsule': PRE + 'kidney_capsule_', 'hilum': PRE + 'hilum_of_kidney_', 'cortex': PRE + 'outer_cortex_of_kidney_',
                     'columns': PRE + 'renal_column_'}[p['hra']] + suf]]
        m = trimesh.util.concatenate(ms) if len(ms) > 1 else ms[0]
        m = limpiar(tr(m), p['tris'])
        if p['hra'] == 'capsule' and m.volume < 0:   # el riñón derecho de HRA (VH Female) viene con las caras al revés: de frente no se veía la cápsula (solo su cara de atrás)
            m = trimesh.Trimesh(m.vertices, m.faces[:, ::-1], process=False)
        if p['hra'] == 'capsule':  # la cápsula cubre la corteza: se hincha 0,4 mm hacia fuera para que no parpadeen las dos superficies
            n = np.asarray(trimesh.Trimesh(m.vertices, m.faces, process=False).vertex_normals)   # caras hacia fuera: ya se corrigió arriba
            m = trimesh.Trimesh(np.asarray(m.vertices) + n * INFLA, m.faces, process=False)
        SAL[p['id']] = m
        REG['piezas'][p['id']] = {'hra': p['hra'], 'tris': int(len(m.faces)), 'nuevo': p['nuevo']}

def hundir(V, cap, margen):
    """Mete bajo la cápsula dibujada los vértices de una pieza interna que la atraviesan o quedan a menos de `margen` de su superficie:
    cada uno va por la normal exterior (el sentido de las caras, ya corregido) del punto más cercano hasta `margen` de profundidad. Solo usa geometría local (el volumen de la
    cápsula simplificada no es fiable para decidir dentro/fuera)."""
    cp, _, tid = trimesh.proximity.closest_point(cap, V)
    n = np.asarray(cap.face_normals)[tid]
    prof = -np.sum((V - cp) * n, 1)                              # > 0 dentro
    if os.environ.get('DEPURA'): print('  profundidad mm p0/5/50/95', np.round(np.percentile(prof * 1000, [0, 5, 50, 95]), 2))
    mal = (prof < margen) & (prof > -0.012)                      # más de 12 mm fuera: es la boca del hilio (la cápsula está abierta), no se toca
    V2 = V.copy(); V2[mal] = cp[mal] - n[mal] * margen
    return V2, int(mal.sum()), float(np.max(margen - prof[mal])) if mal.any() else 0.0


# B2.3a-h: el ajuste usaba muestras al azar sin semilla fija: la cápsula de los txt y las piezas internas salían de ajustes distintos (1-2 mm)
# y la corteza asomaba por ella (rombo naranja): la corteza se hunden 0,25 mm bajo la cápsula dibujada.
if SEXO == 'M' and not os.environ.get('SIN_HUNDIR'):
    for lado, (suf, kid, pel, art, ven, ure) in LADOS.items():
        cap = SAL[kid]
        for p in PIEZAS:
            if p['lado'] != lado or not p['nuevo'] or p['hra'] != 'cortex':   # solo la corteza toca la cápsula; las piezas profundas tienen la pared del seno por más cerca y daría un signo falso
                continue
            m = SAL[p['id']]; V, k, mx = hundir(np.asarray(m.vertices, float), cap, 0.00025)
            if k:
                m0 = np.asarray(m.vertices, float); E = m.edges_unique
                A = scipy.sparse.coo_matrix((np.ones(len(E)), (E[:, 0], E[:, 1])), shape=(len(m0), len(m0))); A = (A + A.T).tocsr()
                grado = np.maximum(np.asarray(A.sum(1)).ravel(), 1); d = V - m0
                for _ in range(3):                                   # el hundido se reparte por los vecinos para que no quede escalón
                    d = 0.5 * d + 0.5 * (A @ d) / grado[:, None]
                V = m0 + d
                V, k2, mx2 = hundir(V, cap, 0.0002)
                m = trimesh.Trimesh(np.asarray(V, np.float32), m.faces, process=False); SAL[p['id']] = m
            print('hundido', p['id'], k, 'vértices, máx %.2f mm; tras suavizar %d' % (mx * 1000, k2 if k else 0))
            REG['piezas'][p['id']]['hundidos'] = k

esc = trimesh.Scene()
for pid, m in SAL.items():
    m.visual = trimesh.visual.ColorVisuals(m); esc.add_geometry(m, node_name=pid, geom_name=pid)
esc.export(os.path.join(OUT, 'rinon_plano%s.glb' % SUF))
# respaldo ligero para los txt del atlas (m2/urinario*.txt): solo las piezas que ya existían, con pocos triángulos
res = trimesh.Scene()
for p in PIEZAS:
    if not p['nuevo']:
        m = limpiar(SAL[p['id']], 1500 if p['hra'] == 'capsule' else 600)
        m.visual = trimesh.visual.ColorVisuals(m); res.add_geometry(m, node_name=p['id'], geom_name=p['id'])
res.export(os.path.join(OUT, 'rinon_reserva%s.glb' % SUF))
json.dump(REG, open(os.path.join(OUT, 'rinon_reg%s.json' % SUF), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
for l, v in REG['lados'].items():
    print(l, 'escala %.3f' % v['escala'], 'HRA a Corpus %.2f mm, Corpus a HRA %.2f mm (p95 %.2f), ángulo hilio-vasos %.0f°, uréter-hilio %.1f mm' % (
        v['dist_media_HRA_a_Corpus_mm'], v['dist_media_Corpus_a_HRA_mm'], v['p95_Corpus_a_HRA_mm'], v['angulo_hilio_vasos_grados'], v['ureter_a_hilio_mm']))
