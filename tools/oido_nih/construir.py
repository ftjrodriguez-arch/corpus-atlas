#!/usr/bin/env python3
"""Oído interno del NIH 3D (3DPX-002432 «Cochlea and vestibular system», autor nevitdilmen, CC BY 4.0) en el atlas (B2.3b).

Sustituye la cóclea (n3285/n3286) y el vestíbulo (n3283/n3284), que venían del modelo de Dundee (licencia no comercial), y añade los tres
canales semicirculares como piezas propias (h46–h51, ver PIEZAS). El modelo del NIH es una sola pieza conexa (cóclea, vestíbulo y canales);
se separa así (todo con numpy/scipy, sin Blender):
  1. Registro: semejanza (escala + giro + traslación, sin espejo: es un oído derecho) a la cóclea y el vestíbulo actuales del atlas
     (alta resolución, hr/cabeza_nv.txt), con ICP recortado y 24 giros iniciales. El izquierdo es el espejo (x -> -x).
  2. Cóclea: vértices más cercanos a la cóclea del atlas que a su vestíbulo (mayoría por vecinos). Resto = vestíbulo + canales.
  3. Voxelizado a 0,1 mm y transformada de distancia (radio local). Núcleo del vestíbulo = componente gruesa (radio > 1 mm) fuera de la cóclea.
  4. Canales: el conjunto fino (radio < 0,95 mm) se recorre por distancia geodésica desde el vestíbulo; a más de 3 mm quedan tres
     componentes separadas (un canal cada una; el puente fino pegado a la cóclea se descarta). Cada canal se extiende por lo fino
     hasta 1,5 mm del vestíbulo; el vestíbulo se queda con el resto. Se reconocen por la orientación de su plano en el atlas:
     lateral = plano más horizontal; anterior = el más alto de los otros dos; posterior = el otro.
  5. Cada pieza se corta por las caras de su etiqueta y sus bocas se cierran con un abanico al centro (mallas estancas: el corte las rellena).
Salidas (TRABAJO): oido_plano.glb (los dos lados, en m, sin comprimir), oido_reserva.glb (cóclea y vestíbulo ligeros para m2/), oido_reg.json.

Uso (raíz del repositorio; numpy, scipy, trimesh, fast-simplification, networkx no hace falta):
  NM=<node_modules> node tools/rinon_hra/anclas.js TRABAJO/anclas_oido.json n3283,n3284,n3285,n3286 hr/cabeza_nv.txt   # ANTES de quitar las mallas viejas
  python -I tools/oido_nih/construir.py NIH.glb TRABAJO
  NM=<node_modules> node tools/rinon_hra/draco.js TRABAJO/oido_plano.glb data/oido_nih.glb
"""
import itertools, json, os, sys
import numpy as np, trimesh, fast_simplification
import scipy.ndimage as ndi
from scipy.spatial import cKDTree

SRC, OUT = sys.argv[1], sys.argv[2]
P = 0.1                      # paso del voxelizado, mm
TRIS_TOTAL = 17000          # triángulos de toda la malla antes de separarla (se simplifica una sola vez: así las piezas encajan sin huecos)
# (id derecho, id izquierdo) de cada pieza; n… existen en el catálogo, h… son nuevas
PIEZAS = {'cochlea': ('n3285', 'n3286'), 'vestibule': ('n3283', 'n3284'),
          'anterior': ('h46', 'h47'), 'posterior': ('h48', 'h49'), 'lateral': ('h50', 'h51')}


def cargar(f):
    s = trimesh.load(f, process=False); nm = list(s.graph.nodes_geometry)[0]
    T, g = s.graph[nm]; m = s.geometry[g].copy(); m.apply_transform(T); m.merge_vertices()
    return m


def rots():
    out = []
    for p in itertools.permutations(range(3)):
        for sg in itertools.product([1, -1], repeat=3):
            R = np.zeros((3, 3))
            for i in range(3): R[i, p[i]] = sg[i]
            if np.linalg.det(R) > 0: out.append(R)
    return out


def rigido(X, Z):
    mx, mz = X.mean(0), Z.mean(0); U, _, Vh = np.linalg.svd((Z - mz).T @ (X - mx)); d = np.sign(np.linalg.det(U @ Vh))
    R = U @ np.diag([1, 1, d]) @ Vh; return R, mz - R @ mx


def registrar(V, C, Vt):
    """Semejanza de V (mm, NIH) a la unión cóclea+vestíbulo del atlas (mm). ICP rígido recortado, tres escalas y 24 giros iniciales."""
    Y = np.vstack([C, Vt]); tY = cKDTree(Y); rng = np.random.default_rng(0)
    Xs = V[rng.choice(len(V), 4000, replace=False)]
    sx = np.sqrt(((Xs - Xs.mean(0)) ** 2).sum(1).mean()); sy = np.sqrt(((Y - Y.mean(0)) ** 2).sum(1).mean()); best = None
    for S0 in (sy / sx * 0.9, sy / sx, sy / sx * 1.1):
        for R0 in rots():
            S = S0; Rt = R0.copy(); t = Y.mean(0) - S * R0 @ Xs.mean(0)
            for _ in range(50):
                X = S * (Xs @ Rt.T) + t; d, i = tY.query(X); k = d < np.percentile(d, 90)
                Rr, tt = rigido(X[k], Y[i[k]]); Rt = Rr @ Rt; t = Rr @ t + tt
            X = S * (Xs @ Rt.T) + t; e = tY.query(X)[0].mean() + cKDTree(X).query(Y)[0].mean()
            if best is None or e < best[0]: best = (e, S, Rt.copy(), t.copy())
    return best


def mayoria(vc, E, n, it=6):
    for _ in range(it):
        cnt = np.zeros(n); deg = np.zeros(n)
        np.add.at(cnt, E[:, 0], vc[E[:, 1]]); np.add.at(cnt, E[:, 1], vc[E[:, 0]]); np.add.at(deg, E[:, 0], 1); np.add.at(deg, E[:, 1], 1)
        vc = ((cnt + vc) / (deg + 1) > 0.5).astype(int)
    return vc


def segmentar(m, vc):
    """Etiquetas por voxel: 1 vestíbulo, 2-4 canales (sin identificar), 5 cóclea. Devuelve etiquetas por vértice y los datos del voxelizado."""
    V = np.asarray(m.vertices)
    v = trimesh.voxel.creation.voxelize(m, pitch=P).fill(); M = v.matrix; org = v.transform[:3, 3]
    dt = ndi.distance_transform_edt(M) * P
    ii = np.argwhere(M); _, nv = cKDTree(V).query(ii * P + org)
    Mc = np.zeros(M.shape, bool); Mc[tuple(ii[vc[nv] == 1].T)] = True; Mn = M & ~Mc
    S3 = np.ones((3, 3, 3), bool)
    l, n = ndi.label(Mn & (dt > 1.0)); sz = np.bincount(l.ravel())[1:]; vest = l == (np.argmax(sz) + 1)
    thin = Mn & ~vest & (dt < 0.95)
    g = np.full(M.shape, -1, np.int32); fr = ndi.binary_dilation(vest, S3) & thin; g[fr] = 1; k = 1
    while fr.any():
        k += 1; nx = ndi.binary_dilation(fr, S3) & thin & (g < 0); g[nx] = k; fr = nx
    paso = lambda mm: int(mm / P / 1.1)
    l, n = ndi.label(thin & (g > paso(3.0)), structure=S3); sz = np.bincount(l.ravel())[1:]
    cand = [i + 1 for i in range(n) if sz[i] > 1500]
    cen = {i: np.argwhere(l == i).mean(0) * P + org for i in cand}
    cand = [i for i in cand if cen[i][0] < np.argwhere(Mc).mean(0)[0] * P + org[0] - 1.0]   # el puente fino pegado a la cóclea se descarta
    assert len(cand) == 3, 'se esperaban 3 canales, salen %d' % len(cand)
    lab = np.zeros(M.shape, np.int32); lab[vest] = 1
    for j, i in enumerate(cand): lab[l == i] = 2 + j
    lab[~Mn] = -1
    fr = [lab == k for k in (2, 3, 4)]; thin2 = thin & (g > paso(1.5))
    for _ in range(3000):                      # etapa 1: los canales siguen por lo fino
        libre = (lab == 0) & thin2; nuevo = np.zeros(M.shape, np.int32)
        for j in range(3): nuevo[ndi.binary_dilation(fr[j], S3) & libre & (nuevo == 0)] = j + 2
        if not (nuevo > 0).any(): break
        for j in range(3): fr[j] = nuevo == j + 2
        lab[nuevo > 0] = nuevo[nuevo > 0]
    fr = [lab == k for k in range(1, 5)]
    for _ in range(3000):                      # etapa 2: el vestíbulo y los canales se reparten el resto por cercanía
        libre = lab == 0; nuevo = np.zeros(M.shape, np.int32)
        for j in range(4): nuevo[ndi.binary_dilation(fr[j], S3) & libre & (nuevo == 0)] = j + 1
        if not (nuevo > 0).any(): break
        for j in range(4): fr[j] = nuevo == j + 1
        lab[nuevo > 0] = nuevo[nuevo > 0]
    lab[lab < 0] = 0; lab[Mc] = 5
    _, ci = ndi.distance_transform_edt(lab == 0, return_indices=True)
    ij = np.clip(np.round((V - org) / P).astype(int), 0, np.array(lab.shape) - 1)
    return lab[ci[0][tuple(ij.T)], ci[1][tuple(ij.T)], ci[2][tuple(ij.T)]]


def cerrar(V, F):
    """Cierra las bocas de la malla con un abanico al centro de cada anillo de aristas libres."""
    E = np.sort(np.vstack([F[:, [0, 1]], F[:, [1, 2]], F[:, [2, 0]]]), axis=1)
    u, cnt = np.unique(E, axis=0, return_counts=True); libres = {tuple(e) for e in u[cnt == 1]}
    dirs = {}
    for f in F:
        for a, b in ((f[0], f[1]), (f[1], f[2]), (f[2], f[0])):
            if tuple(sorted((a, b))) in libres: dirs[(a, b)] = True
    sig = {}
    for a, b in dirs: sig.setdefault(a, []).append(b)
    usado, nuevos, F2 = set(), [], [F]
    for a0, b0 in list(dirs):
        if (a0, b0) in usado: continue
        lazo, a, b = [], a0, b0
        while (a, b) not in usado:                  # se sigue por aristas (un vértice puede repetirse en un anillo pellizcado)
            usado.add((a, b)); lazo.append(a)
            nx = [c for c in sig.get(b, []) if (b, c) not in usado]
            if not nx: break
            a, b = b, nx[0]
        if len(lazo) < 3: continue
        # la tapa usa vértices propios (copias de los del borde): así no tuerce las normales de la superficie en la unión
        base = len(V) + len(nuevos); n = len(lazo); nuevos.extend(V[lazo]); nuevos.append(V[lazo].mean(0)); c = base + n
        F2.append(np.array([[base + (j + 1) % n, base + j, c] for j in range(n)]))
    if nuevos: V = np.vstack([V, np.array(nuevos)])
    return V, np.vstack(F2)


def main():
    m = cargar(SRC); V = np.asarray(m.vertices); F = np.asarray(m.faces)
    A = json.load(open(os.path.join(OUT, 'anclas_oido.json')))
    C = np.array(A['n3285']['pos']).reshape(-1, 3) * 1000; Vt = np.array(A['n3283']['pos']).reshape(-1, 3) * 1000
    e, S, Rt, t = registrar(V, C, Vt)
    W = S * (V @ Rt.T) + t
    dC, dV = cKDTree(C).query(W)[0], cKDTree(Vt).query(W)[0]
    vc = mayoria((dC < dV).astype(int), m.edges_unique, len(V))
    vl = segmentar(m, vc)
    # reconocimiento de los canales por su plano en el atlas (derecho: x<0, y arriba, z hacia delante)
    info = {}
    for k in (2, 3, 4):
        Q = W[vl == k]; c = Q.mean(0); w, vv = np.linalg.eigh(np.cov((Q - c).T)); info[k] = (abs(vv[:, 0][1]), Q[:, 1].max(), vv[:, 0])
    lat = max(info, key=lambda k: info[k][0]); otros = [k for k in info if k != lat]
    ant = max(otros, key=lambda k: info[k][1]); post = [k for k in otros if k != ant][0]
    nombre = {1: 'vestibule', 5: 'cochlea', lat: 'lateral', ant: 'anterior', post: 'posterior'}
    reg = {'fuente': 'NIH 3D 3DPX-002432 «Cochlea and vestibular system» (nevitdilmen), CC BY 4.0', 'escala': float(S), 'R': Rt.tolist(), 't': t.tolist(),
           'error_medio_mm_suma_dos_sentidos': float(e), 'canales': {nombre[k]: {'normal_plano': [float(x) for x in info[k][2]]} for k in info}, 'piezas': {}}
    # simplificación única de la malla registrada; las etiquetas pasan a los vértices nuevos por cercanía
    a, b = fast_simplification.simplify(np.asarray(W, np.float32), np.asarray(F, np.int64), target_count=TRIS_TOTAL)
    W2, F2 = a.astype(np.float64), b
    vl2 = vl[cKDTree(W).query(W2)[1]]
    for _ in range(2):
        E2 = np.sort(np.vstack([F2[:, [0, 1]], F2[:, [1, 2]], F2[:, [2, 0]]]), axis=1); E2 = np.unique(E2, axis=0)
        cnt = np.zeros((len(W2), 6)); np.add.at(cnt, (E2[:, 0], vl2[E2[:, 1]]), 1); np.add.at(cnt, (E2[:, 1], vl2[E2[:, 0]]), 1); cnt[np.arange(len(W2)), vl2] += 1.5
        vl2 = cnt.argmax(1)                  # suaviza los bordes entre piezas (mayoría con voto propio reforzado)
    fl = np.array([np.bincount(c, minlength=6).argmax() for c in vl2[F2]])
    esc = trimesh.Scene(); esc_i = trimesh.Scene()
    for k, nom in nombre.items():
        sel = fl == k
        # cada pieza se extiende un anillo de triángulos sobre la vecina (mismos triángulos en las dos): no queda hueco visible en la unión
        usados = np.zeros(len(W2), bool); usados[F2[sel].ravel()] = True
        sel = sel | usados[F2].any(1)
        Fk = F2[sel]; us = np.unique(Fk); mp = -np.ones(len(W2), int); mp[us] = np.arange(len(us))
        Vk, Fk = cerrar(W2[us], mp[Fk])
        mk = trimesh.Trimesh(Vk, Fk, process=False)
        if mk.volume < 0: mk = trimesh.Trimesh(Vk, Fk[:, ::-1], process=False)
        sold = trimesh.Trimesh(mk.vertices.copy(), mk.faces.copy(), process=True)   # soldada, solo para comprobar que es estanca
        d = trimesh.Trimesh(mk.vertices * 1e-3, mk.faces, process=False)
        di = trimesh.Trimesh(d.vertices * np.array([-1, 1, 1]), d.faces[:, ::-1], process=False)     # izquierdo: espejo en x
        idd, idi = PIEZAS[nom]
        esc.add_geometry(d, node_name=idd, geom_name=idd); esc_i.add_geometry(di, node_name=idi, geom_name=idi)
        reg['piezas'][nom] = {'ids': [idd, idi], 'tris': int(len(mk.faces)), 'estanca': bool(sold.is_watertight), 'volumen_mm3': float(abs(mk.volume)),
                              'caja_mm': (mk.bounds[1] - mk.bounds[0]).round(2).tolist()}
        if os.environ.get('DEPURA'):
            ee = np.sort(sold.edges, axis=1); u_, c_ = np.unique(ee, axis=0, return_counts=True); print('  aristas libres', int((c_ == 1).sum()), 'no manifold', int((c_ > 2).sum()))
        print(nom, idd, idi, 'tris', len(mk.faces), 'estanca', sold.is_watertight, 'vol %.1f mm3' % abs(mk.volume))
    # respaldo ligero para m2/nervioso_central.txt (solo las piezas que ya existían: cóclea y vestíbulo, los dos lados)
    res = trimesh.Scene()
    for s_ in (esc, esc_i):
        for nm in s_.graph.nodes_geometry:
            if nm.startswith('n'):
                g = s_.geometry[s_.graph[nm][1]]; a, b = fast_simplification.simplify(np.asarray(g.vertices, np.float32), np.asarray(g.faces, np.int64), target_count=700)
                res.add_geometry(trimesh.Trimesh(a, b, process=False), node_name=nm, geom_name=nm)
    res.export(os.path.join(OUT, 'oido_reserva.glb'))
    # una sola escena con los dos lados para comprimir
    todo = trimesh.Scene()
    for s_ in (esc, esc_i):
        for nm in s_.graph.nodes_geometry:
            T, g = s_.graph[nm]; todo.add_geometry(s_.geometry[g], node_name=nm, geom_name=nm)
    todo.export(os.path.join(OUT, 'oido_plano.glb'))
    json.dump(reg, open(os.path.join(OUT, 'oido_reg.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    print('registro: error %.2f mm, escala %.3f' % (e, S))


main()
