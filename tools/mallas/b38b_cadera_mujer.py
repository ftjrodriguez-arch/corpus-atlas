"""B3.8b: la cadera de la mujer vuelve a la geometría del hombre (cabeza femoral y acetábulo rígidos respecto al centro de giro)
sin perder los datos por índice de vértice de la app (costuras de data/seam.json y tendones de data/tendones.json).

Problema (B3.8, X:/tmp/corpus-v173/FINAL/B3/ESTADO_B38.md): tools/pelvis_warp.py no es rígido en la articulación. Comprime la cabeza
femoral (radio 22,5 mm frente a 23,6 del hombre) y mete la pared posteromedial del acetábulo 4-6 mm: con la cadera a 90° la cabeza
entra 4,1 mm en el acetábulo (hombre 0,1). La corrección de B3.8 (b38_warp_mujer.py) daba el resultado bueno pero se exportaba
con Blender, que cambia el número y el orden de los vértices de las partes blandas y pierde las costuras y los tendones.

Corrección (todo en numpy, sin Blender; Draco con la biblioteca de Blender a través de draco_puente.py):
- campo: mujer_nueva = hombre + (mujer - hombre) * k(r), r = distancia al centro de la cadera más cercano (data/rig.json hip_R/hip_L)
  medida en la pieza del hombre; k = 0 hasta --r0 y subida suave (smoothstep) hasta 1 en --r1. Igual que b38_warp_mujer_blender.py:
  correspondencia por índice (mismo número de vértices y ninguno a más de 3 cm), par v25 para el fémur y el coxal (se exporta la
  topología del hombre) y, para las piezas solo de la mujer, la misma parte de la deformación que a sus vecinas (campo v25 de los coxales).
- --prot: piezas protegidas (suelo pélvico, arco tendinoso, periné, vejiga, uréteres): no cambian, y la corrección se apaga a su
  alrededor (k = 1 a menos de --lprot de ellas). Así la transición puede ser ancha (r1 = 75 mm, sin pliegues en el marco del agujero
  obturado) sin mover el suelo pélvico ni la vejiga. Probado y descartado: r1 = 50 mm en todas partes o solo hacia dentro (--r1lat,
  --u0, --u1): el suelo pélvico se mueve ≤ 1,3 mm, pero la transición tan corta pliega el borde lateral del agujero obturado
  (se ve en la foto frontal) y mete el cuadrado femoral en el fémur a 120° (57 vértices contra 13).
- --fijas: piezas que no se tocan aunque estén en la zona (sin apagar la corrección alrededor).
- codificación: Draco edgebreaker (nivel 10, posición 13 bits, color 8), el mismo tamaño que el exportador de Blender. Edgebreaker
  reordena los vértices (y separa los no variedad), así que se codifica una vez con un atributo auxiliar con el índice original,
  se decodifica para saber a qué vértice original corresponde cada uno y se vuelve a codificar sin él; se comprueba que las dos
  codificaciones dan el mismo orden y las mismas posiciones. Con esa tabla se reescriben las entradas de seam.json
  ('m2/<capa>__f') y de tendones.json (entrada nueva con el número de vértices nuevo; la del hombre no cambia).
- las piezas sin cambios conservan sus bytes.

    python tools/mallas/b38b_cadera_mujer.py [--rev HEAD] [--r0 0.033] [--r1 0.075] [--prot ids] [--lprot 0.02] [--medir] [--capas ...]

Orden usada en B3.8b (partiendo de 56ead0a; los archivos de partida se leen de --rev, así que repetirla da el mismo resultado):
    python tools/mallas/b38b_cadera_mujer.py --rev 56ead0a --r0 0.033 --r1 0.075 --lprot 0.020 --prot n1663,n1664,n1665,n1666,n1667,n1668,n1669,n1670,n1956,n1957,n1948,n1949,x39,x40,x41,gIscd,gIsci,gSTPd,gSTPi,n3553,n3557,n3558
Después: cartílago de la cadera de la mujer (node tools/cartilago/generar.js URL SALIDA y python tools/mallas/b38b_cartilago_mujer.py SALIDA),
node tools/prep/generar.js URL f y node tools/prep/comprobar.js URL."""
import argparse, base64, json, os, struct, subprocess, sys
import numpy as np
AQUI = os.path.dirname(os.path.abspath(__file__)); REPO = os.path.abspath(os.path.join(AQUI, '..', '..'))
sys.path.insert(0, AQUI)
from draco_puente import Draco, F32, U8, U16, U32
ap = argparse.ArgumentParser()
ap.add_argument('--rev', default='HEAD', help='commit con los m2/*.txt, seam.json y tendones.json de partida')
ap.add_argument('--rev-v25', default='0ea4d80', help='commit v25 (par hombre/mujer de los huesos con el mismo orden de vértices)')
ap.add_argument('--r0', type=float, default=0.033); ap.add_argument('--r1', type=float, default=0.075)
ap.add_argument('--r1lat', type=float, default=0.0, help='r1 hacia fuera (fémur); 0 = el mismo r1 en todas partes')
ap.add_argument('--u0', type=float, default=-0.030, help='|x| - |x cadera| por debajo del cual vale r1 (lado medial: suelo pélvico, vejiga)')
ap.add_argument('--u1', type=float, default=-0.015, help='|x| - |x cadera| por encima del cual vale r1lat')
ap.add_argument('--prot', default='', help='piezas protegidas: no cambian y la corrección se apaga a su alrededor en --lprot (suelo pélvico, vejiga)')
ap.add_argument('--lprot', type=float, default=0.012, help='distancia (m) en la que la corrección se apaga alrededor de las piezas protegidas')
ap.add_argument('--fijas', default='', help='ids que no se tocan (separados por comas)')
ap.add_argument('--capas', default='', help='solo estas capas (por defecto, las de data/fem.json ovr)')
ap.add_argument('--medir', action='store_true', help='solo informa; no escribe nada en el repositorio')
ap.add_argument('--informe', default='X:/tmp/corpus-v173/FINAL/B3/b38b/informe.json')
A = ap.parse_args()
FIJAS = set(x for x in A.fijas.split(',') if x)

def git_show(rev, rel):
    return subprocess.run(['git', '-C', REPO, 'show', f'{rev}:{rel}'], capture_output=True, check=True).stdout
def leer_txt(rev, rel):
    b = git_show(rev, rel).strip(); return base64.b64decode(b + b'=' * ((-len(b)) % 4))
def trocear(d):
    l = struct.unpack('<I', d[12:16])[0]; j = json.loads(d[20:20 + l]); o = 20 + l
    lb = struct.unpack('<I', d[o:o + 4])[0]; return j, d[o + 8:o + 8 + lb]
def montar(j, binario):
    js = json.dumps(j, separators=(',', ':')).encode('utf8'); js += b' ' * ((-len(js)) % 4)
    binario += b'\0' * ((-len(binario)) % 4)
    cab = struct.pack('<III', 0x46546C67, 2, 12 + 8 + len(js) + 8 + len(binario))
    return cab + struct.pack('<II', len(js), 0x4E4F534A) + js + struct.pack('<II', len(binario), 0x004E4942) + binario

DR = Draco(); d = DR.d
def decodificar(buf, ipos, icol, ct):
    """posiciones, colores (uint8 VEC3 o uint16 VEC4, como el accesor) e índices, en el orden del decodificador de Draco."""
    h = d.decoderCreate()
    try:
        assert d.decoderDecode(h, buf, len(buf)) and d.decoderReadIndices(h, U32)
        ib = bytes(d.decoderGetIndicesByteLength(h)); d.decoderCopyIndices(h, ib); I = np.frombuffer(ib, np.uint32).copy()
        assert d.decoderReadAttribute(h, ipos, F32, b'VEC3'); pb = bytes(d.decoderGetAttributeByteLength(h, ipos)); d.decoderCopyAttribute(h, ipos, pb)
        P = np.frombuffer(pb, np.float32).reshape(-1, 3).copy(); C = None
        if icol is not None:
            nc = 3 if ct[1] == 'VEC3' else 4; dt = np.uint8 if ct[0] == U8 else np.uint16
            assert d.decoderReadAttribute(h, icol, ct[0], ct[1].encode()); cb = bytes(d.decoderGetAttributeByteLength(h, icol)); d.decoderCopyAttribute(h, icol, cb)
            C = np.frombuffer(cb, dt).reshape(-1, nc).copy()
        return P, C, I
    finally: d.decoderRelease(h)
def piezas(glb):
    """nombre -> (P, C, I, primitiva) en el orden del decodificador de Draco (el mismo que ve la app)."""
    j, b = trocear(glb); out = {}
    for n in j['nodes']:
        if 'mesh' not in n: continue
        assert not n.get('matrix') and not n.get('translation') and not n.get('rotation') and not n.get('scale'), n['name']
        p = j['meshes'][n['mesh']]['primitives'][0]; e = p['extensions']['KHR_draco_mesh_compression']; bv = j['bufferViews'][e['bufferView']]
        ea = e['attributes']; assert set(ea) <= {'POSITION', 'COLOR_0'}, ea
        ct = None
        if 'COLOR_0' in ea:
            ac = j['accessors'][p['attributes']['COLOR_0']]; ct = (ac['componentType'], ac['type']); assert ct in ((U8, 'VEC3'), (U16, 'VEC4')) and ac.get('normalized'), ct
        P, C, I = decodificar(b[bv.get('byteOffset', 0):bv.get('byteOffset', 0) + bv['byteLength']], ea['POSITION'], ea.get('COLOR_0'), ct)
        out[n['name']] = (P.astype(np.float64), (C, ct), I)
    return out

def codificar(P, Cc, I, idx):
    C, ct = Cc; h = d.encoderCreate(len(P))
    try:
        ip = d.encoderSetAttribute(h, b'POSITION', F32, b'VEC3', np.ascontiguousarray(P, np.float32).tobytes(), False); ic = None
        if C is not None: ic = d.encoderSetAttribute(h, b'COLOR_0', ct[0], ct[1].encode(), np.ascontiguousarray(C).tobytes(), True)
        ix = d.encoderSetAttribute(h, b'_IDX', U32, b'SCALAR', np.arange(len(P), dtype=np.uint32).tobytes(), False) if idx else None
        d.encoderSetIndices(h, U32, len(I), np.ascontiguousarray(I, np.uint32).tobytes())
        d.encoderSetCompressionLevel(h, 10); d.encoderSetQuantizationBits(h, 13, 8, 8, 8, 8)
        assert d.encoderEncode(h, False), 'no se pudo codificar'
        out = bytes(d.encoderGetByteLength(h)); d.encoderCopy(h, out); return out, ip, ic, ix
    finally: d.encoderRelease(h)
def leer_idx(buf, ix):
    h = d.decoderCreate()
    try:
        assert d.decoderDecode(h, buf, len(buf)) and d.decoderReadAttribute(h, ix, U32, b'SCALAR')
        xb = bytes(d.decoderGetAttributeByteLength(h, ix)); d.decoderCopyAttribute(h, ix, xb); return np.frombuffer(xb, np.uint32).copy()
    finally: d.decoderRelease(h)
def codificar_con_mapa(P, Cc, I):
    """Edgebreaker; devuelve (bytes, ids de atributo, X): X[j] = índice original del vértice j de la malla codificada."""
    C, ct = Cc
    b1, ip1, ic1, ix = codificar(P, Cc, I, True); X = leer_idx(b1, ix)
    b2, ip, ic, _ = codificar(P, Cc, I, False)
    P1, C1, I1 = decodificar(b1, ip1, ic1, ct); P2, C2, I2 = decodificar(b2, ip, ic, ct)
    assert len(P1) == len(P2) and np.array_equal(P1, P2) and np.array_equal(I1, I2), 'las dos codificaciones no dan el mismo orden'
    assert len(np.unique(X)) == len(np.unique(I)), 'faltan vértices'
    tol = (P.max(0) - P.min(0)).max() / 2 ** 13 * 1.01 + 1e-7
    assert np.abs(P2 - P[X]).max() <= tol, ('cuantización', np.abs(P2 - P[X]).max(), tol)
    if C is not None: assert np.array_equal(C2, C[X])
    t0 = np.sort(I.reshape(-1, 3), 1); t1 = np.sort(X[I2].reshape(-1, 3), 1)
    assert np.array_equal(np.unique(t0, axis=0), np.unique(t1, axis=0)), 'cambian los triángulos'
    return b2, ip, ic, X, P2, I2

def knn(base, q, k=8, trozo=256):
    """k vecinos más cercanos por fuerza bruta (sin scipy)."""
    base = np.asarray(base, np.float64); bb = (base ** 2).sum(1); out_i = np.empty((len(q), k), np.int64); out_d = np.empty((len(q), k))
    for s in range(0, len(q), trozo):
        Q = q[s:s + trozo]; D2 = (Q ** 2).sum(1)[:, None] + bb[None, :] - 2 * Q @ base.T; np.maximum(D2, 0, out=D2)
        ii = np.argpartition(D2, k, axis=1)[:, :k]; dd = np.take_along_axis(D2, ii, 1)
        o = np.argsort(dd, 1); out_i[s:s + trozo] = np.take_along_axis(ii, o, 1); out_d[s:s + trozo] = np.sqrt(np.take_along_axis(dd, o, 1))
    return out_i, out_d
def interp(base, D, q):
    ii, dd = knn(base, q); w = 1.0 / (dd * dd + 1e-8); return (D[ii] * w[..., None]).sum(1) / w.sum(1)[:, None]
def dist_tri(Q, P, I):
    """distancia de cada punto Q a la superficie (P, I) aproximada por los vértices y los centros de los triángulos (comprobación)."""
    T = P[I.reshape(-1, 3)]; S = np.vstack([P, T.mean(1), (T[:, 0] + T[:, 1]) / 2, (T[:, 1] + T[:, 2]) / 2, (T[:, 0] + T[:, 2]) / 2])
    return knn(S, Q, 1)[1][:, 0]

rig = json.load(open(os.path.join(REPO, 'data/rig.json'), encoding='utf8'))
HC = np.array(rig['hip_R'], float); CEN = [HC, HC * np.array([-1, 1, 1])]
assert np.allclose(rig['hip_L'], CEN[1]), 'caderas no simétricas'
def rdist(V): return np.min([np.linalg.norm(V - c, axis=1) for c in CEN], axis=0)
def ss(t): t = np.clip(t, 0, 1); return t * t * (3 - 2 * t)
def kmask(r, X):
    """0 hasta r0 y subida suave hasta 1 en r1. Con --r1lat, r1 crece hacia fuera: el lado medial (suelo pélvico y vejiga, |x| a más
    de 30 mm por dentro del centro de la cadera) termina pronto; hacia el fémur la transición es más ancha (menos tirones en el cuadrado femoral)."""
    r1 = A.r1 if not A.r1lat else A.r1 + (A.r1lat - A.r1) * ss((np.abs(X[:, 0]) - abs(HC[0]) - A.u0) / (A.u1 - A.u0))
    return ss((r - A.r0) / (r1 - A.r0))
R1MAX = max(A.r1, A.r1lat)
PROT = set(x for x in A.prot.split(',') if x); KDP = None
def kprot(X):
    """1 sobre las piezas protegidas y bajada suave hasta 0 a --lprot de ellas (distancia al vértice protegido más cercano)."""
    if KDP is None: return np.zeros(len(X))
    return 1 - ss(knn(KDP, X, 1)[1][:, 0] / A.lprot)
def kfin(r, X): k = kmask(r, X); return np.maximum(k, kprot(X)) if PROT else k

capas = A.capas.split(',') if A.capas else json.load(open(os.path.join(REPO, 'data/fem.json'), encoding='utf8'))['ovr']
V25m = piezas(leer_txt(A.rev_v25, 'm2/oseo.txt')); V25f = piezas(leer_txt(A.rev_v25, 'm2/oseo__f.txt'))
V25 = {k: (V25m[k][0], V25f[k][0]) for k in V25m if k in V25f and len(V25m[k][0]) == len(V25f[k][0])}
# campo de la pelvis de la mujer (coxales v25), en el espacio de la mujer, para las piezas que solo tiene la mujer
PF = np.vstack([V25[k][1] for k in ('n153', 'n268')]); DF = np.vstack([V25[k][1] - V25[k][0] for k in ('n153', 'n268')])
SEAM = json.loads(git_show(A.rev, 'data/seam.json').decode('utf8')); TEN = json.loads(git_show(A.rev, 'data/tendones.json').decode('utf8'))
def seam_vec(e, n):
    """entrada de seam.json -> desplazamientos por vértice (n,3) en unidades de 1e-5 m"""
    S = np.zeros((n, 3), np.int64); D = np.array(e['d']).reshape(-1, 3)
    idx = np.cumsum(e['di']) if 'di' in e else np.array(e['i'])
    S[idx] = D; return S
def seam_ent(S):
    idx = np.nonzero(np.any(S != 0, 1))[0]; di = np.diff(np.concatenate([[0], idx])).tolist()
    return {'n': int(len(S)), 'di': di, 'd': S[idx].reshape(-1).tolist()}
def ten_dec(q, n):
    """entrada de tendones.json -> {'r': valores (o -1), 'd': valores (o -1)} por vértice"""
    out = {}
    for t in ('r', 'd'):
        a = np.full(n, -1, np.int64)
        if q.get(t):
            b = base64.b64decode(q[t]); i = 0; v = 0
            while i < len(b):
                k = 0; s = 0
                while True:
                    c = b[i]; i += 1; k += (c & 127) << s; s += 7
                    if not c & 128: break
                v += k; a[v] = b[i]; i += 1
        out[t] = a
    return out
def ten_enc(a):
    idx = np.nonzero(a >= 0)[0]; out = bytearray(); prev = 0
    for v in idx:
        k = int(v - prev); prev = v
        while True:
            c = k & 127; k >>= 7
            out.append(c | (128 if k else 0))
            if not k: break
        out.append(int(a[v]))
    return base64.b64encode(bytes(out)).decode('ascii')

if PROT:
    nube = []
    for capa in capas:
        Mp = piezas(leer_txt(A.rev, f'm2/{capa}.txt')); Fp = piezas(leer_txt(A.rev, f'm2/{capa}__f.txt'))
        for k in PROT:
            if k in Fp: nube.append(Mp[k][0] if k in Mp and len(Mp[k][0]) == len(Fp[k][0]) else Fp[k][0])
    KDP = np.vstack(nube); KDP = KDP[rdist(KDP) < R1MAX + A.lprot]
informe = {'r0': A.r0, 'prot': sorted(PROT), 'lprot': A.lprot, 'r1': A.r1, 'r1lat': A.r1lat, 'u0': A.u0, 'u1': A.u1, 'fijas': sorted(FIJAS), 'capas': {}}
seam_nuevo = {}; ten_nuevo = {}
for capa in capas:
    om = leer_txt(A.rev, f'm2/{capa}.txt'); of = leer_txt(A.rev, f'm2/{capa}__f.txt')
    M = piezas(om); F = piezas(of); rep = {'sin_cambio': 0, 'fijas_en_zona': {}, 'piezas': {}}; nuevas = {}
    for k, (V, C, I) in sorted(F.items()):
        if k in M and len(M[k][0]) == len(V) and np.abs(M[k][0] - V).max() < 1e-9: rep['sin_cambio'] += 1; continue
        rf = rdist(V)
        if rf.min() >= R1MAX + 0.03: rep['sin_cambio'] += 1; continue
        W = M[k][0] if k in M else None
        par = W is not None and len(W) == len(V) and np.linalg.norm(V - W, axis=1).max() < 0.03
        if par:
            via = 'indice'; D = V - W; r = rdist(W)
            if r.min() >= R1MAX: rep['sin_cambio'] += 1; continue
            N = W + D * kfin(r, W)[:, None]; Cn, In = C, I
        elif k in V25 and W is not None:
            via = 'v25'; A25, B25 = V25[k]; D = interp(A25, B25 - A25, W); r = rdist(W)
            err = dist_tri(W + D, V, I) * 1000
            assert np.percentile(err, 99) < 0.5, f'{k}: el par v25 no reproduce la pieza actual (p99 {np.percentile(err, 99):.2f} mm)'
            N = W + D * kfin(r, W)[:, None]; Cn, In = M[k][1], M[k][2]  # topología del hombre
        else:
            via = 'solo_mujer'; r = rf
            if r.min() >= R1MAX: rep['sin_cambio'] += 1; continue
            kk = kfin(r, V); Dq = np.zeros_like(V); sel = kk < 1
            if sel.any(): Dq[sel] = interp(PF, DF, V[sel])
            N = V - Dq * (1 - kk)[:, None]; Cn, In = C, I
        cambio = np.linalg.norm(N - (V if via != 'v25' else W + D), axis=1) * 1000
        if k in FIJAS or k in PROT:
            rep['fijas_en_zona'][k] = {'cambio_max_mm_si_se_tocara': round(float(cambio.max()), 2)}; continue
        if cambio.max() < 0.01: rep['sin_cambio'] += 1; continue
        # aristas: cambio de longitud respecto al hombre de la pieza nueva y de la mujer de partida (la deformación de la pelvis ya estira)
        T = In.reshape(-1, 3).astype(np.int64); E = np.unique(np.sort(np.vstack([T[:, [0, 1]], T[:, [1, 2]], T[:, [0, 2]]]), 1), axis=0)
        Wt = W if W is not None and len(W) == len(N) else None
        if Wt is not None:
            LM = np.linalg.norm(Wt[E[:, 0]] - Wt[E[:, 1]], axis=1); ok = LM > 2e-4
            est = lambda X: np.abs(np.linalg.norm(X[E[ok, 0]] - X[E[ok, 1]], axis=1) / LM[ok] - 1) * 100
            en, ef = est(N), est(V if via != 'v25' else W + D); zona = (r[E[ok, 0]] < R1MAX) & (r[E[ok, 0]] >= A.r0 - 0.005)
            q = lambda x: [round(float(np.percentile(x, 99)), 1), round(float(x.max()), 1)] if len(x) else None
            aristas = {'nueva_vs_hombre_transicion_p99_max': q(en[zona]), 'mujer_vs_hombre_transicion_p99_max': q(ef[zona])}
        else: aristas = None
        rep['piezas'][k] = {'aristas_pct': aristas, 'via': via, 'vertices': int(len(V)), 'r_min_mm': round(float(r.min() * 1000), 1), 'cambio_max_mm': round(float(cambio.max()), 2),
                            'cambio_p99_mm': round(float(np.percentile(cambio, 99)), 2), 'en_zona_rigida': int((r < A.r0).sum())}
        nuevas[k] = (N, Cn, In, via)
    informe['capas'][capa] = rep
    print(capa, 'cambian', len(nuevas), 'sin cambio', rep['sin_cambio'], 'fijas en zona', rep['fijas_en_zona'])
    if A.medir or not nuevas: continue  # urinario (vejiga n3553, protegida) no se reescribe: con --prot de la línea de uso queda idéntico a 56ead0a
    # ---- codificar y reescribir el GLB de la mujer
    j, b = trocear(of); cambios = {}; fk = f'm2/{capa}__f'
    for k, (N, Cn, In, via) in nuevas.items():
        buf, ip, ic, X, P2, I2 = codificar_con_mapa(N, Cn, In)
        n0 = len(F[k][0]); n1 = len(P2); ni = [i for i, n in enumerate(j['nodes']) if n.get('name') == k]; assert len(ni) == 1
        p = j['meshes'][j['nodes'][ni[0]]['mesh']]['primitives'][0]; e = p['extensions']['KHR_draco_mesh_compression']
        cambios[e['bufferView']] = buf; e['attributes'] = {'POSITION': ip, **({'COLOR_0': ic} if ic is not None else {})}
        ap_ = j['accessors'][p['attributes']['POSITION']]; ap_['count'] = n1; ap_['min'] = P2.min(0).tolist(); ap_['max'] = P2.max(0).tolist()
        if 'COLOR_0' in p['attributes']:
            ac = j['accessors'][p['attributes']['COLOR_0']]; ac['count'] = n1; ac['componentType'], ac['type'] = Cn[1]
        j['accessors'][p['indices']]['count'] = int(len(I2))
        rep['piezas'][k].update({'vertices_nuevos': n1, 'bytes': [int(j['bufferViews'][e['bufferView']]['byteLength']), len(buf)]})
        if via == 'v25':  # topología del hombre: los datos por índice de la mujer no valen (los huesos no tienen costuras ni tendones)
            assert k not in SEAM.get(fk, {}) and not any(q['n'] in (n0, n1) for q in TEN['t'].get(k, [])), f'{k}: hueso con datos por índice'
            continue
        if k in SEAM.get(fk, {}):
            e0 = SEAM[fk][k]; assert e0['n'] == n0, (k, e0['n'], n0)
            seam_nuevo.setdefault(fk, {})[k] = seam_ent(seam_vec(e0, n0)[X])
        # tendones: la entrada con n0 vértices es la del hombre si su malla tiene n0 vértices (la comparten); entonces se añade una
        # entrada solo de la mujer ('f': 1, ver tenFix en src/11); si no, la entrada era solo de la mujer y se sustituye
        L = TEN['t'].get(k, []); compartida = k in M and len(M[k][0]) == n0
        for q in [x for x in L if x['n'] == n0 and (not x.get('f') or not compartida)]:
            T = ten_dec(q, n0); qn = {'n': n1, 'f': 1}
            for t in ('r', 'd'):
                if q.get(t): qn[t] = ten_enc(T[t][X])
            if not compartida: L.remove(q)
            assert not any(x['n'] == n1 and x.get('f') for x in L), f'{k}: ya hay una entrada de tendones de la mujer con {n1} vértices'
            L.append(qn); ten_nuevo[k] = L
    nb = b''
    for i, bv in enumerate(j['bufferViews']):
        datos = cambios[i] if i in cambios else b[bv.get('byteOffset', 0):bv.get('byteOffset', 0) + bv['byteLength']]
        nb += b'\0' * ((-len(nb)) % 4); bv['byteOffset'] = len(nb); bv['byteLength'] = len(datos); nb += datos
    j['buffers'][0]['byteLength'] = len(nb + b'\0' * ((-len(nb)) % 4))
    nuevo = montar(j, nb)
    # comprobación: el GLB nuevo se decodifica y da las posiciones calculadas
    F2 = piezas(nuevo)
    for k in F:
        if k not in nuevas: assert np.array_equal(F2[k][0], F[k][0]) and np.array_equal(F2[k][2], F[k][2]), k
    open(os.path.join(REPO, f'm2/{capa}__f.txt'), 'wb').write(base64.b64encode(nuevo))
    print('  escrito', f'm2/{capa}__f.txt', len(of), '->', len(nuevo), 'bytes de GLB')
if not A.medir:
    if seam_nuevo:
        for fk, dd in seam_nuevo.items(): SEAM[fk].update(dd)
        open(os.path.join(REPO, 'data/seam.json'), 'w', encoding='utf8').write(json.dumps(SEAM, separators=(',', ':'), ensure_ascii=False))
    if ten_nuevo:
        for k, L in ten_nuevo.items(): TEN['t'][k] = sorted(L, key=lambda x: (x['n'], x.get('f', 0)))
        open(os.path.join(REPO, 'data/tendones.json'), 'w', encoding='utf8').write(json.dumps(TEN, separators=(',', ':'), ensure_ascii=False))
    informe['seam'] = {fk: sorted(dd) for fk, dd in seam_nuevo.items()}; informe['tendones'] = sorted(ten_nuevo)
    print('costuras reasignadas', sum(len(x) for x in seam_nuevo.values()), '· tendones reasignados', len(ten_nuevo))
os.makedirs(os.path.dirname(os.path.abspath(A.informe)), exist_ok=True)
json.dump(informe, open(A.informe, 'w', encoding='utf8'), ensure_ascii=False, indent=1)
