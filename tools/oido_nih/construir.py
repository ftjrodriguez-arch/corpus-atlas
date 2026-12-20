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
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import coclea
import numpy as np, trimesh, fast_simplification
import scipy.ndimage as ndi
from scipy.spatial import cKDTree

SRC, OUT = sys.argv[1], sys.argv[2]
P = 0.1                      # paso del voxelizado, mm
SUAV = 8                    # pasadas de suavizado Taubin
ORIENT_LAT = 30.0           # grados del canal lateral sobre la horizontal (extremo anterior arriba)
TRAS = 1.5                  # mm máximos de la traslación hacia el hueso
PETROSO = 45.0              # grados del eje de la parte petrosa con el plano sagital
HUNDE = 0.05               # mm que se hunde el anillo de solape
CORTE = 1.6                 # mm
NECK = 0.0                  # mm de cuello de la cóclea NIH que se queda con el vestíbulo
ALISA = 30                  # pasadas de difusión de etiquetas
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


def lazos(F):
    """Anillos de aristas libres de una malla, cada uno como lista ordenada de vértices."""
    E = np.sort(np.vstack([F[:, [0, 1]], F[:, [1, 2]], F[:, [2, 0]]]), axis=1)
    u, cnt = np.unique(E, axis=0, return_counts=True); libres = {tuple(e) for e in u[cnt == 1]}
    dirs = {}
    for f in F:
        for a, b in ((f[0], f[1]), (f[1], f[2]), (f[2], f[0])):
            if tuple(sorted((a, b))) in libres: dirs[(a, b)] = True
    sig = {}
    for a, b in dirs: sig.setdefault(a, []).append(b)
    usado, out = set(), []
    for a0, b0 in list(dirs):
        if (a0, b0) in usado: continue
        lazo, a, b = [], a0, b0
        while (a, b) not in usado:                  # se sigue por aristas (un vértice puede repetirse en un anillo pellizcado)
            usado.add((a, b)); lazo.append(a)
            nx = [c for c in sig.get(b, []) if (b, c) not in usado]
            if not nx: break
            a, b = b, nx[0]
        if len(lazo) >= 3: out.append(np.array(lazo))
    return out


def suave_c(L, w):
    """Media móvil circular de un anillo de puntos (ventana 2w+1)."""
    if w < 1: return L
    return sum(np.roll(L, k, axis=0) for k in range(-w, w + 1)) / (2 * w + 1)


def cerrar(V, F, cupula=None, alto=0.5):
    """Cierra las bocas de la malla. Las del conjunto «cupula» (vértices que tocaban la cóclea NIH) se cierran con una cúpula lisa que sale hacia
    fuera (altura = alto x radio de la boca; comparte los vértices del borde, así las normales siguen la superficie); el resto, con un abanico
    al centro con vértices propios (queda dentro de la pieza vecina y no tuerce las normales de la unión)."""
    nuevos, F2 = [], [F]; nV = len(V)
    cen = V[np.unique(F.ravel())].mean(0)
    for lazo in lazos(F):
        L = V[lazo]; n = len(lazo)
        if cupula is not None and cupula[lazo].mean() >= 0.5:
            c = L.mean(0); w_, vv = np.linalg.eigh(np.cov((L - c).T)); nr = vv[:, 0]
            if (c - cen) @ nr < 0: nr = -nr
            rho = np.sqrt(((L - c - np.outer((L - c) @ nr, nr)) ** 2).sum(1)).mean(); K = 5; prev = lazo; base = None
            for q in range(1, K + 1):
                ph = q * (np.pi / 2) / K; f = np.cos(ph)
                R = suave_c(L, q + 1); R = c + (R - c) * f + nr * alto * rho * np.sin(ph)
                if q == K: R = np.array([c + nr * alto * rho])
                idx = nV + len(nuevos) + np.arange(len(R)); nuevos.extend(R)
                if q < K:
                    F2.append(np.array([t for j in range(n) for t in (
                        [prev[(j + 1) % n], prev[j], idx[j]], [prev[(j + 1) % n], idx[j], idx[(j + 1) % n]])]))
                else:
                    F2.append(np.array([[prev[(j + 1) % n], prev[j], idx[0]] for j in range(n)]))
                prev = idx
            if os.environ.get('DEPURA'): print('  cúpula', n, c.round(2), 'radio %.2f' % rho)
        else:
            if os.environ.get('DEPURA'): print('  boca', n, L.mean(0).round(2), (L.max(0) - L.min(0)).round(2))
            base = nV + len(nuevos); nuevos.extend(L); nuevos.append(L.mean(0)); c = base + n
            F2.append(np.array([[base + (j + 1) % n, base + j, c] for j in range(n)]))
    if nuevos: V = np.vstack([V, np.array(nuevos)])
    return V, np.vstack(F2)


def limpia_islas(F, fl, frac=0.03):
    """Los trozos sueltos de una etiqueta (menos del 3 % de sus caras) pasan a la etiqueta vecina más frecuente."""
    from scipy.sparse import coo_matrix
    from scipy.sparse.csgraph import connected_components
    E = np.vstack([F[:, [0, 1]], F[:, [1, 2]], F[:, [2, 0]]]); key = np.sort(E, axis=1); fi = np.tile(np.arange(len(F)), 3)
    o = np.lexsort((key[:, 1], key[:, 0])); key, fi = key[o], fi[o]
    same = (key[1:] == key[:-1]).all(1); a_, b_ = fi[:-1][same], fi[1:][same]
    for _ in range(3):
        keep = fl[a_] == fl[b_]; g = coo_matrix((np.ones(keep.sum()), (a_[keep], b_[keep])), shape=(len(F), len(F)))
        n, comp = connected_components(g, directed=False); sz = np.bincount(comp)
        for c in range(n):
            k = fl[comp == c][0]
            if sz[c] < frac * (fl == k).sum() and k != 5:
                ve = np.concatenate([fl[b_[(comp[a_] == c) & ~keep]], fl[a_[(comp[b_] == c) & ~keep]]])
                if len(ve): fl[comp == c] = np.bincount(ve, minlength=6).argmax()
    return fl


def main():
    m = cargar(SRC); V = np.asarray(m.vertices); F = np.asarray(m.faces)
    A = json.load(open(os.path.join(OUT, 'anclas_oido.json')))
    C = np.array(A['n3285']['pos']).reshape(-1, 3) * 1000; Vt = np.array(A['n3283']['pos']).reshape(-1, 3) * 1000
    e, S, Rt, t = registrar(V, C, Vt)
    W = S * (V @ Rt.T) + t
    dC, dV = cKDTree(C).query(W)[0], cKDTree(Vt).query(W)[0]
    vc = mayoria((dC < dV).astype(int), m.edges_unique, len(V))
    vl = segmentar(m, vc)
    if os.environ.get('DUMP'): np.save(os.path.join(OUT, 'W.npy'), W); np.save(os.path.join(OUT, 'vl.npy'), vl)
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
    E2 = np.unique(np.sort(np.vstack([F2[:, [0, 1]], F2[:, [1, 2]], F2[:, [2, 0]]]), axis=1), axis=0)
    # suavizado de la superficie (Taubin: no encoge) para quitar la grumosidad del escaneo
    deg = np.bincount(E2.ravel(), minlength=len(W2)).astype(float)
    def lap(X):
        s_ = np.zeros_like(X); np.add.at(s_, E2[:, 0], X[E2[:, 1]]); np.add.at(s_, E2[:, 1], X[E2[:, 0]]); return s_ / deg[:, None] - X
    for _ in range(SUAV):
        W2 = W2 + 0.5 * lap(W2); W2 = W2 - 0.53 * lap(W2)
    # las etiquetas se alisan por difusión (flujo de curvatura): los límites entre piezas quedan limpios y sin islas
    X = np.eye(6)[vl2]
    for _ in range(ALISA):
        S_ = np.zeros_like(X); np.add.at(S_, E2[:, 0], X[E2[:, 1]]); np.add.at(S_, E2[:, 1], X[E2[:, 0]]); X = 0.5 * X + 0.5 * S_ / deg[:, None]
    vl2 = X.argmax(1)
    # el vestíbulo conserva el arranque del cuello de la cóclea NIH (NECK mm): así su boca es un anillo limpio y pequeño, no un desgarro
    dv = cKDTree(W2[vl2 == 1]).query(W2)[0]; vl2[(vl2 == 5) & (dv < NECK)] = 1
    fl = np.array([np.bincount(c, minlength=6).argmax() for c in vl2[F2]])
    # la lámina anterior del vestíbulo NIH (hoja fina de MRI hacia la cóclea) se recorta a CORTE mm del centro del vestíbulo, en la dirección de la cóclea
    cv0 = W2[vl2 == 1].mean(0); nco = W2[vl2 == 5].mean(0) - cv0; nco /= np.linalg.norm(nco)
    fl[(fl == 1) & ((W2[F2].mean(1) - cv0) @ nco > CORTE)] = 5
    fl = limpia_islas(F2, fl)
    vl2 = vl2.copy()
    for k_ in range(1, 6): vl2[np.unique(F2[fl == k_])] = k_            # etiquetas de vértice coherentes con las de cara (para la boca)
    # boca de la cóclea NIH en el vestíbulo: donde el vestíbulo toca la cóclea (sitio y dirección de arranque de la cóclea propia)
    toca = np.zeros(len(W2), bool)
    for e_ in E2:
        if {vl2[e_[0]], vl2[e_[1]]} == {1, 5}: toca[e_] = True
    # orientación: se gira el laberinto entero (vestíbulo, canales y, después, la cóclea) alrededor del centro del vestíbulo para que los tres planos
    # queden como en los libros: lateral horizontal (inclinación de ORIENT_LAT grados alrededor del eje mediolateral, extremo anterior arriba; el valor,
    # sin confirmar en los libros del usuario), anterior perpendicular y posterior paralelo al eje de la parte petrosa (Latarjet, t. I, p. 483), que va
    # hacia delante y medial formando PETROSO grados con el plano sagital (valor habitual, sin confirmar). Oído derecho (x<0); el izquierdo es el espejo.
    pv = W2[vl2 == 1].mean(0); nn_ = {}
    for k_, nom_ in nombre.items():
        if nom_ in ('lateral', 'anterior', 'posterior'):
            Q_ = W2[np.unique(F2[fl == k_].ravel())]; nn_[nom_] = np.linalg.eigh(np.cov((Q_ - Q_.mean(0)).T))[1][:, 0]
    fb = os.path.join(OUT, 'anclas_oido_m2.json')       # fracción de vértices dentro del hueso temporal n8 (lanza rayos en 4 direcciones y vota)
    bn = None
    if os.path.exists(fb):
        An = json.load(open(fb)); bn = trimesh.Trimesh(np.array(An['n8']['pos']).reshape(-1, 3) * 1000, np.array(An['n8']['idx']).reshape(-1, 3), process=False)
    def dentro(P):
        r_ = []
        for d_ in ([1, 0, 0], [0, 1, 0], [0, 0, 1], [0.6, 0.6, 0.5]):
            _, ri_, _ = bn.ray.intersects_location(P, np.tile(np.array(d_, float) / np.linalg.norm(d_), (len(P), 1)), multiple_hits=True)
            r_.append(np.bincount(ri_, minlength=len(P)) % 2 == 1)
        return float((np.mean(r_, 0) >= 0.5).mean())
    al, pe = np.radians(ORIENT_LAT), np.radians(PETROSO)
    pax = np.array([np.sin(pe), 0, np.cos(pe)]); qax = np.array([np.sin(pe), 0, -np.cos(pe)])
    obj = {'lateral': np.array([0, np.cos(al), -np.sin(al)]), 'anterior': pax, 'posterior': qax}
    cand = []
    for sg in itertools.product([1, -1], repeat=3):
        A_ = np.array([sg[i] * nn_[n_] for i, n_ in enumerate(('lateral', 'anterior', 'posterior'))]); B_ = np.array([obj[n_] for n_ in ('lateral', 'anterior', 'posterior')])
        Wp_ = np.array([20.0, 1, 1])[:, None]; U_, _, Vh_ = np.linalg.svd((B_ * Wp_).T @ A_);   # el canal lateral pesa 20 veces más
        dd_ = np.sign(np.linalg.det(U_ @ Vh_)); Rr_ = U_ @ np.diag([1, 1, dd_]) @ Vh_
        err = np.sum(Wp_ * (A_ @ Rr_.T - B_) ** 2); cand.append((err, float(np.degrees(np.arccos(np.clip((np.trace(Rr_) - 1) / 2, -1, 1)))), Rr_))
    emin = min(c_[0] for c_ in cand); best = min((c_ for c_ in cand if c_[0] < emin + 0.3), key=lambda c_: c_[1])   # de las soluciones buenas, el giro más pequeño
    Rorient = best[2]; W2 = (W2 - pv) @ Rorient.T + pv
    reg['giro_orientacion'] = {'R': Rorient.tolist(), 'pivote_mm': pv.tolist(), 'angulo_grados': float(np.degrees(np.arccos((np.trace(Rorient) - 1) / 2))),
                               'objetivo_lateral_grados': ORIENT_LAT, 'eje_petroso_grados_con_sagital': PETROSO}
    # traslación pequeña (hasta TRAS mm) que deja más laberinto dentro del hueso temporal n8; mide la fracción antes y después
    if bn is not None:
        Pm = W2[np.isin(vl2, [1, 2, 3, 4]) | True][::8]; Pm = W2[np.unique(F2[np.isin(fl, [1, 2, 3, 4])].ravel())][::6]
        ant_ = dentro(Pm); mejor = (ant_, np.zeros(3))
        for t_ in itertools.product(np.arange(-TRAS, TRAS + 1e-9, TRAS / 2), repeat=3):
            f_ = dentro(Pm + np.array(t_))
            if f_ > mejor[0] + 1e-9 or (abs(f_ - mejor[0]) < 1e-9 and np.linalg.norm(t_) < np.linalg.norm(mejor[1])): mejor = (f_, np.array(t_))
        W2 = W2 + mejor[1]; reg['traslacion_hueso'] = {'mm': mejor[1].tolist(), 'dentro_antes': ant_, 'dentro_despues': mejor[0]}
    Fv0 = F2[fl == 1]; us0 = np.unique(Fv0); mp0 = -np.ones(len(W2), int); mp0[us0] = np.arange(len(us0))
    bc = [l for l in lazos(mp0[Fv0]) if toca[us0][l].mean() >= 0.5]; bc.sort(key=len, reverse=True)
    J = W2[us0][bc[0]].mean(0)                                  # centro de la boca mayor del vestíbulo hacia la cóclea
    cv = W2[vl2 == 1].mean(0); nboca = J - cv; nboca /= np.linalg.norm(nboca)
    # cóclea propia: eje base -> ápice de la cóclea previa del atlas
    C0 = np.array(A['n3285']['pos']).reshape(-1, 3) * 1000
    wv, vv = np.linalg.eigh(np.cov((C0 - C0.mean(0)).T)); ax = vv[:, 0]; h = (C0 - C0.mean(0)) @ ax
    rad = lambda m_: np.sqrt(((((C0 - C0.mean(0))[m_]) - np.outer(h[m_], ax)) ** 2).sum(1)).mean()
    if rad(h > np.percentile(h, 85)) > rad(h < np.percentile(h, 15)): ax = -ax          # el ápice es el extremo estrecho
    a_ = ax / np.linalg.norm(ax); a_ = Rorient @ a_; reg['eje_coclea_girado'] = a_.tolist()
    # radial en el ángulo 0: la tangente de la hélice (a x u) sigue la dirección de la boca; el sentido es dextrógiro respecto a a_
    npp = nboca - nboca.dot(a_) * a_; npp /= np.linalg.norm(npp); u_ = np.cross(npp, a_)
    S0 = J + 0.0 * nboca                                      # el tubo arranca en la boca
    Oc = S0 - coclea.R0 * u_                                  # eje: la línea media pasa por la boca
    Vv_, Fv_, Vt_, Ft_, dco = coclea.espiral(Oc, a_, u_)
    dco['eje_base_apice'] = a_.tolist(); dco['boca_vestibulo'] = J.tolist(); dco['distancia_eje_a_cochlea_previa_mm'] = float(np.linalg.norm(Oc - C0.mean(0)))
    reg['cochlea_propia'] = dco
    esc = trimesh.Scene(); esc_i = trimesh.Scene()
    def pieza(nom, Vk, Fk, cerrar_bocas, cup=None):
        if cerrar_bocas: Vk, Fk = cerrar(Vk, Fk, cup)
        mk = trimesh.Trimesh(Vk, Fk, process=False)
        if mk.volume < 0: mk = trimesh.Trimesh(Vk, Fk[:, ::-1], process=False)
        sold = trimesh.Trimesh(mk.vertices.copy(), mk.faces.copy(), process=True)   # soldada, solo para comprobar que es estanca
        d = trimesh.Trimesh(mk.vertices * 1e-3, mk.faces, process=False)
        di = trimesh.Trimesh(d.vertices * np.array([-1, 1, 1]), d.faces[:, ::-1], process=False)     # izquierdo: espejo en x
        idd, idi = PIEZAS[nom]
        esc.add_geometry(d, node_name=idd, geom_name=idd); esc_i.add_geometry(di, node_name=idi, geom_name=idi)
        reg['piezas'][nom] = {'ids': [idd, idi], 'tris': int(len(mk.faces)), 'estanca': bool(sold.is_watertight), 'volumen_mm3': float(abs(mk.volume)),
                              'caja_mm': (mk.bounds[1] - mk.bounds[0]).round(2).tolist()}
        print(nom, idd, idi, 'tris', len(mk.faces), 'estanca', sold.is_watertight, 'vol %.1f mm3' % abs(mk.volume))
    tm = trimesh.Trimesh(W2, F2, process=False); N = tm.vertex_normals * (1 if tm.volume > 0 else -1)
    normales, centros = {}, {}
    for k, nom in nombre.items():
        if nom == 'cochlea': continue
        # cada pieza se extiende un anillo de triángulos bajo la superficie de la vecina (hundido HUNDE mm): sin hueco, sin solape ni z-fighting
        base = fl == k; vb = np.zeros(len(W2), bool); vb[F2[base].ravel()] = True
        anillo = (~base) & (fl != 5) & vb[F2].any(1); Fk = F2[base | anillo]; us = np.unique(Fk); mp = -np.ones(len(W2), int); mp[us] = np.arange(len(us))
        Vk = W2[us].copy(); hund = ~vb[us]; Vk[hund] -= HUNDE * N[us][hund]
        pieza(nom, Vk, mp[Fk], True, toca[us] if nom == 'vestibule' else None)
        if nom != 'vestibule':      # plano del canal: eje de menor varianza de sus vértices (sin el anillo de solape)
            Q = W2[np.unique(F2[base].ravel())]
            ww, vv_ = np.linalg.eigh(np.cov((Q - Q.mean(0)).T)); nn = vv_[:, 0] * (1 if vv_[1, 0] >= 0 else -1); normales[nom] = nn; centros[nom] = Q.mean(0)
    if bn is not None:
        reg['dentro_del_hueso'] = {nom_: dentro(W2[np.unique(F2[fl == k_].ravel())][::3]) for k_, nom_ in nombre.items() if nom_ != 'cochlea'}
        reg['dentro_del_hueso']['cochlea'] = dentro(np.vstack([Vv_, Vt_])[::3])
        print('dentro del hueso', json.dumps(reg['dentro_del_hueso']))
    centros['vestibule'] = pv
    ang = lambda x, y: float(np.degrees(np.arccos(abs(np.dot(x, y)))))
    nl = normales['lateral']; tl = np.cross(nl, [0, 1, 0]); tl /= np.linalg.norm(tl)
    reg['orientacion'] = {'normales_plano': {k: v.round(4).tolist() for k, v in normales.items()}, 'centros_mm': {k: v.round(2).tolist() for k, v in centros.items()},
                          'eje_petroso': pax.round(4).tolist(), 'petroso_con_sagital_grados': PETROSO,
                          'lateral_sobre_horizontal_grados': ang(nl, [0, 1, 0]), 'con_plano_sagital_grados': {k: ang(v, [1, 0, 0]) for k, v in normales.items()},
                          'anterior_con_eje_petroso_grados_del_plano_perpendicular': ang(normales['anterior'], pax), 'posterior_con_eje_petroso_grados_del_plano_paralelo': 90 - ang(normales['posterior'], pax), 'eje_inclinacion_lateral': tl.round(4).tolist(),
                          'entre_canales_grados': {'lateral-anterior': ang(nl, normales['anterior']), 'lateral-posterior': ang(nl, normales['posterior']),
                                                   'anterior-posterior': ang(normales['anterior'], normales['posterior'])}}
    print('orientación', json.dumps(reg['orientacion']['entre_canales_grados']), 'lateral/horizontal %.1f' % reg['orientacion']['lateral_sobre_horizontal_grados'])
    nv = len(Vv_); pieza('cochlea', np.vstack([Vv_, Vt_]), np.vstack([Fv_, Ft_ + nv]), False)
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
