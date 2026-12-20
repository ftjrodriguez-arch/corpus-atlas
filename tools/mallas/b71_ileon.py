"""B7.1 n.º 4: íleon, ciego y válvula ileocecal del cuerpo de hombre. Reproducible (solo numpy; Python 3 normal):

  1. Vuelca las mallas de partida (del hombre en normal y alta resolución, y la válvula de la mujer):
       NM=<node_modules con @gltf-transform y draco3dgltf> node tools/rinon_hra/anclas.js T/male.json    n3498,n3499,n3504 m2/digestivo.txt
       NM=...                                                node tools/rinon_hra/anclas.js T/male_hr.json n3498,n3499,n3504 hr/tronco_nv.txt
       NM=...                                                node tools/rinon_hra/anclas.js T/female.json  f448,f461,f449 m2/f_visceras.txt
  1b. blender -b --factory-startup --python tools/mallas/b71_ileon_separar.py -- T T/separar.json   (con CORPUS_MALLAS y T/otros.json: vejiga, uréter y sigmoide de anclas.js)
  1c. blender -b --factory-startup --python tools/mallas/b71_ileon_roces.py  -- T T/roces.json     (saca el ciego y el colon del coxal, el psoas y el ilíaco; escribe male_roces.json y male_hr_roces.json)
  2. python tools/mallas/b71_ileon.py T          (escribe T/ileon.glb y T/ileon_hr.glb planos, T/ileon_reg.json con las medidas)
  3. NM=... node tools/rinon_hra/draco.js T/ileon.glb data/ileon.glb ; lo mismo con ileon_hr.glb.

Hallazgo que cambia el método (comprobado en las mallas): el «Yeyuno» n3498 del hombre es TODO el intestino delgado (de la flexura duodenoyeyunal a la
unión ileocecal; 1,6 m de camino sobre la malla) y el «Colon ascendente» n3504 incluye el ciego (fondo de saco por debajo de la entrada del íleon); el apéndice
n3499 ya existía. Pegar encima el íleon y el ciego de la mujer (f460 + f461 + f449: 0,094 m2 de íleon frente a los 0,103 m2 de todo el delgado del hombre)
los duplicaría y atravesaría las asas. Por eso:
  - n3498 pasa a ser solo el yeyuno (40 % proximal del camino: Snell p. 620; Gray p. 340) y el 60 % distal es el íleon nuevo (x233);
  - n3504 pasa a ser solo el colon ascendente (por encima del nivel de la entrada del íleon) y por debajo queda el ciego nuevo (x234);
  - la válvula ileocecal (x235) sí viene de la mujer (f448, VHF): semejanza que lleva su anillo ileal al extremo del íleon del hombre (escala por radio,
    giro por eje, traslación por centro).
Los cortes se hacen sobre las propias mallas (anillo común, 0 mm de hueco), no a mano: el del intestino por una función armónica (0 en el extremo ileal, 1 en el
duodenoyeyunal) cuya isolínea es un anillo limpio, y el del colon por un plano horizontal. Las mitades NO llevan tapa: el anillo es común y la luz continua (la tapa dibujaba un tabique en los cortes).
"""
import json, os, sys, struct, heapq
import numpy as np

T = sys.argv[1] if len(sys.argv) > 1 else 'X:/tmp/corpus-v173/FINAL/B7/ileon/trabajo'
FRAC_YEYUNO = 0.40          # el yeyuno abarca el 40 % proximal del intestino delgado (Snell p. 620; Gray p. 340: el íleon, tres quintas partes distales)
ENTRADA = np.array([-0.0805, 0.9652, 0.0248])   # centro del extremo ileal de n3498 (anillo abierto de 8 vértices) en las mallas de partida
Y_CORTE_CIEGO = 0.975       # plano del borde superior de la abertura ileocecal: ENTRADA.y + radio del orificio (6 mm) + margen; por debajo, ciego


def cargar(nom):
    J = json.load(open(os.path.join(T, nom + '.json')))
    return {k: (np.array(v['pos'], float).reshape(-1, 3), np.array(v['idx'], int).reshape(-1, 3)) for k, v in J.items()}


def soldar(V, F, tol=1e-6):
    q = np.round(V / tol).astype(np.int64)
    _, pr, inv = np.unique(q, axis=0, return_index=True, return_inverse=True)
    inv = inv.ravel()
    G = inv[F]
    G = G[(G[:, 0] != G[:, 1]) & (G[:, 1] != G[:, 2]) & (G[:, 0] != G[:, 2])]
    return V[pr], G


def bordes(F):
    """Bucles de borde (listas de vértices en orden) de una malla soldada."""
    e = {}
    for f in F:
        for a, b in ((f[0], f[1]), (f[1], f[2]), (f[2], f[0])):
            e[(a, b)] = 1
    sig = {}
    for (a, b) in e:
        if (b, a) not in e:
            sig[a] = b
    L, vis = [], set()
    for s in sig:
        if s in vis:
            continue
        l, x = [], s
        while x not in vis:
            vis.add(x); l.append(x); x = sig[x]
        L.append(l)
    return L


def volumen(V, F):
    p = V[F]
    return float(np.einsum('ij,ij->i', p[:, 0], np.cross(p[:, 1], p[:, 2])).sum() / 6)


def dijkstra(V, F, fuentes):
    n = len(V); ady = [[] for _ in range(n)]
    for f in F:
        for a, b in ((f[0], f[1]), (f[1], f[2]), (f[2], f[0])):
            w = float(np.linalg.norm(V[a] - V[b])); ady[a].append((b, w)); ady[b].append((a, w))
    d = np.full(n, np.inf); h = []
    for s in fuentes:
        d[s] = 0; heapq.heappush(h, (0.0, s))
    while h:
        x, u = heapq.heappop(h)
        if x > d[u]:
            continue
        for v, w in ady[u]:
            if x + w < d[v]:
                d[v] = x + w; heapq.heappush(h, (d[v], v))
    return d


def armonica(V, F, b0, b1):
    """Función armónica (laplaciano uniforme) con 0 en el bucle b0 y 1 en el b1."""
    n = len(V); A = np.zeros((n, n))
    for f in F:
        for a, b in ((f[0], f[1]), (f[1], f[2]), (f[2], f[0])):
            A[a, b] = A[b, a] = 1
    D = np.diag(A.sum(1)); Lp = D - A
    fijo = np.zeros(n, bool); fijo[b0] = True; fijo[b1] = True
    x = np.zeros(n); x[b1] = 1
    libre = ~fijo
    x[libre] = np.linalg.solve(Lp[np.ix_(libre, libre)], -Lp[np.ix_(libre, fijo)] @ x[fijo])
    return x


def cortar(V, F, s, s0):
    """Parte la malla por la isolínea s = s0. Devuelve (Vb, Fb, Va, Fa, anillo): bajo (s<s0) y alto (s>=s0), cada uno con sus vértices;
    «anillo» = lista de bucles ordenados de puntos del corte (mismos puntos en las dos mitades)."""
    nuevos, Vn = {}, [v for v in V]
    def cruce(a, b):
        k = (min(a, b), max(a, b))
        if k not in nuevos:
            t = (s0 - s[a]) / (s[b] - s[a]); Vn.append(V[a] + t * (V[b] - V[a])); nuevos[k] = len(Vn) - 1
        return nuevos[k]
    Fb, Fa, seg = [], [], []
    for f in F:
        lo = [s[i] < s0 for i in f]
        if all(lo): Fb.append(tuple(f)); continue
        if not any(lo): Fa.append(tuple(f)); continue
        # rotar para que el vértice solitario sea f0
        k = lo.count(True)
        if k == 1:
            i = lo.index(True); a, b, c = f[i], f[(i + 1) % 3], f[(i + 2) % 3]      # a bajo; b, c altos
            p, q = cruce(a, b), cruce(a, c)
            Fb.append((a, p, q)); Fa += [(p, b, c), (p, c, q)]; seg.append((p, q))
        else:
            i = lo.index(False); a, b, c = f[i], f[(i + 1) % 3], f[(i + 2) % 3]      # a alto; b, c bajos
            p, q = cruce(a, b), cruce(a, c)
            Fa.append((a, p, q)); Fb += [(p, b, c), (p, c, q)]; seg.append((q, p))
    Vn = np.array(Vn)
    # encadenar segmentos en bucles
    sig = {}
    for p, q in seg:
        sig[p] = q
    L, vis = [], set()
    for st in sig:
        if st in vis: continue
        l, x = [], st
        while x in sig and x not in vis:
            vis.add(x); l.append(x); x = sig[x]
        L.append(l)
    return Vn, np.array(Fb), np.array(Fa), L


def compactar(Vn, F):
    u = np.unique(F); m = -np.ones(len(Vn), int); m[u] = np.arange(len(u))
    return Vn[u], m[F], m


def hacia_dentro(V, F, ring):
    """Dirección, desde el centro de un anillo, hacia el cuerpo de la malla (media de sus vecinos de la fila siguiente)."""
    r = set(ring); nb = set()
    for f in F:
        if any(i in r for i in f):
            nb |= {int(i) for i in f if i not in r}
    return V[sorted(nb)].mean(0) - V[ring].mean(0)


def tapa(Vp, Fp, anillo, hacia, signo):
    """Cierra el anillo con un abanico desde su centroide. «hacia»: dirección en la que está el hueco a tapar (la tapa mira hacia allí);
    signo: +1 si la malla tiene las caras hacia fuera en sentido antihorario, -1 si están al revés (como n3498).
    La tapa lleva copias de los vértices del anillo (no los comparte): así las normales de la pared en el corte no se mezclan con las de la tapa y no queda
    una raya oscura en la unión con la otra mitad (la tapa va 0,1 mm por dentro del corte)."""
    c = Vp[anillo].mean(0); n0 = len(Vp); k = len(anillo)
    h = np.asarray(hacia, float) / np.linalg.norm(hacia); atras = 1e-4 * h         # 0,1 mm hacia dentro: si no, Draco las suelda de nuevo con las del anillo
    V2 = np.vstack([Vp, Vp[anillo] - atras, c - atras]); ic = n0 + k; F2 = []
    for i in range(k):
        a, b = n0 + i, n0 + (i + 1) % k
        n = np.cross(V2[a] - c, V2[b] - c)
        F2.append((a, b, ic) if np.dot(n, hacia) * signo > 0 else (b, a, ic))
        # (a, b, ic) tiene normal = (a-c)x(b-c): su signo respecto a «hacia» decide el sentido
    # banda de 0,1 mm entre el anillo de la pared y el de la tapa: la pieza queda cerrada (capInfo, el relleno de los cortes de la app, no cierra bien una pieza con una
    # grieta anular de este tamaño además de otro agujero). Es una vuelta atrás de 0,1 mm: su área es ~1 % de la de las caras vecinas y apenas cuenta en las normales
    for i in range(k):
        a, b = anillo[i], anillo[(i + 1) % k]; a2, b2 = n0 + i, n0 + (i + 1) % k
        for t in ((a, b, b2), (a, b2, a2)):
            n = np.cross(V2[t[1]] - V2[t[0]], V2[t[2]] - V2[t[0]])
            F2.append(t if np.dot(n, V2[a] - c) * signo < 0 else (t[0], t[2], t[1]))      # la banda vuelve atrás desde el corte: su normal mira hacia dentro
    return V2, np.vstack([Fp, np.array(F2)]) if len(Fp) else np.array(F2)


def pieza_intestino(V0, F0):
    V, F = soldar(V0, F0)
    sg = -1 if volumen(V, F) < 0 else 1
    L = bordes(F)
    dist = [np.linalg.norm(V[l].mean(0) - ENTRADA) for l in L]
    k = int(np.argmin(dist)); b0, b1 = L[k], L[1 - k]       # b0 = extremo ileal (en la entrada del ciego), b1 = duodenoyeyunal
    d = dijkstra(V, F, b0); Ltot = float(np.mean(d[b1]))
    phi = armonica(V, F, b0, b1)
    # φ0 tal que el camino medio del anillo al extremo ileal sea (1 - FRAC_YEYUNO) del total
    lo, hi = 0.0, 1.0
    for _ in range(40):
        mid = (lo + hi) / 2
        m = np.abs(phi - mid) < 0.004
        if m.sum() < 3: mid_d = np.interp(mid, np.sort(phi), d[np.argsort(phi)])
        else: mid_d = d[m].mean()
        if mid_d < (1 - FRAC_YEYUNO) * Ltot: lo = mid
        else: hi = mid
    phi0 = (lo + hi) / 2
    Vn, Fb, Fa, anillos = cortar(V, F, phi, phi0)
    assert len(anillos) == 1, 'el corte debe dar un solo anillo, da %d' % len(anillos)
    an = anillos[0]
    c = Vn[an].mean(0); u, sv, vt = np.linalg.svd(Vn[an] - c); n = vt[2]
    info = {'largo_camino_m': round(Ltot, 4), 'phi0': round(phi0, 4), 'vertices_anillo': len(an), 'centro_anillo': np.round(c, 4).tolist(),
            'planitud_anillo_mm': round(float(np.abs((Vn[an] - c) @ n).max() * 1000), 2), 'radio_anillo_mm': round(float(np.linalg.norm(Vn[an] - c, axis=1).mean() * 1000), 1),
            'extremo_ileal_centro': np.round(V[b0].mean(0), 4).tolist(), 'extremo_ileal_radio_mm': round(float(np.linalg.norm(V[b0] - V[b0].mean(0), axis=1).mean() * 1000), 1),
            'extremo_duodenoyeyunal_centro': np.round(V[b1].mean(0), 4).tolist(), 'signo_caras': sg}
    Vi, Fi, mi = compactar(Vn, Fb); Vj, Fj, mj = compactar(Vn, Fa)
    ani, anj = [mi[x] for x in an], [mj[x] for x in an]
    # dirección hacia el otro lado del corte: de cada mitad, hacia el centroide de los vértices de la otra cerca del anillo
    hi_ = -hacia_dentro(Vi, Fi, ani); hj = -hacia_dentro(Vj, Fj, anj)       # la tapa mira hacia el hueco = lejos de su propio cuerpo
    # SIN tapas (corrección del validador, 2026-12-20): las dos mitades comparten el anillo y la luz queda continua; con tapa, los cortes dibujaban un tabique de doble pared
    return (Vi, Fi), (Vj, Fj), info


def pieza_colon(V0, F0, ycorte):
    V, F = soldar(V0, F0)
    sg = -1 if volumen(V, F) < 0 else 1
    Vn, Fb, Fa, anillos = cortar(V, F, V[:, 1], ycorte)
    assert len(anillos) == 1, 'el plano debe dar un solo anillo, da %d' % len(anillos)
    an = anillos[0]
    Vc, Fc, mc = compactar(Vn, Fb); Vs, Fs, ms = compactar(Vn, Fa)
    ac, as_ = [mc[x] for x in an], [ms[x] for x in an]
    # SIN tapas: el ciego y el colon ascendente forman una sola luz (Snell p. 625)
    c = Vn[an].mean(0)
    info = {'vertices_anillo': len(an), 'centro_anillo': np.round(c, 4).tolist(), 'signo_caras': sg,
            'anchura_x_mm': round(float((Vn[an][:, 0].max() - Vn[an][:, 0].min()) * 1000), 1), 'profundidad_z_mm': round(float((Vn[an][:, 2].max() - Vn[an][:, 2].min()) * 1000), 1)}
    return (Vc, Fc), (Vs, Fs), info


def eje_extremo(V, F, b0):
    """Centro, radio y eje (hacia fuera del tubo) del anillo b0 de un tubo abierto."""
    c = V[b0].mean(0); r = float(np.linalg.norm(V[b0] - c, axis=1).mean())
    u, sv, vt = np.linalg.svd(V[b0] - c); n = vt[2]
    if np.dot(n, hacia_dentro(V, F, b0)) > 0: n = -n    # apunta fuera del tubo
    return c, r, n


def valvula(Fem, ileo_V, ileo_F):
    """Válvula ileocecal de la mujer (f448) llevada al extremo ileal del íleon del hombre. Semejanza: escala por el radio del anillo, giro que
    alinea los ejes, traslación que hace coincidir los centros de los anillos."""
    V, F = soldar(*Fem['f448'])
    L = bordes(F)
    Vf, Ff = soldar(*Fem['f461'])                                   # íleon terminal de la mujer: de él sale el eje y el lado ileal
    cf = V.mean(0)
    # eje de la válvula: normal de sus anillos; el lado ileal es el más cercano a la mayor parte del íleon terminal
    u, sv, vt = np.linalg.svd(V - cf); ejev = vt[2]
    ileo_c = Vf.mean(0)
    if np.dot(ejev, ileo_c - cf) < 0: ejev = -ejev                  # ejev apunta hacia el íleon (lado ileal)
    # anillo del lado ileal = el de mayor proyección sobre ejev
    pr = [float((V[l].mean(0) - cf) @ ejev) for l in L]; li = L[int(np.argmax(pr))]; lc = L[int(np.argmin(pr))]
    cI, rI = V[li].mean(0), float(np.linalg.norm(V[li] - V[li].mean(0), axis=1).mean())
    # lado del hombre: extremo ileal del íleon
    bl = bordes(ileo_F)
    bmen = min(bl, key=lambda l: np.linalg.norm(ileo_V[l].mean(0) - ENTRADA))
    cm, rm, nm = eje_extremo(ileo_V, ileo_F, bmen)                  # nm apunta fuera del íleon, hacia el ciego
    s = rm / rI
    # giro que lleva (-ejev) (de la válvula hacia el ciego) a nm
    a, b = -ejev, nm
    v = np.cross(a, b); c_ = float(a @ b)
    K = np.array([[0, -v[2], v[1]], [v[2], 0, -v[0]], [-v[1], v[0], 0]])
    R = np.eye(3) + K + K @ K / (1 + c_)
    Vh = s * ((V - cI) @ R.T) + cm
    # cosido: cada vértice del anillo ileal de la válvula va al borde abierto del íleon en su mismo ángulo alrededor del eje (radio y altura interpolados entre los vértices del borde:
    # así no se amontonan como con «el punto más cercano»); el desplazamiento se reparte por los vecinos (peso que baja a 0 a 5 mm)
    P = ileo_V[bmen]; disp = np.zeros_like(Vh)
    u1 = np.cross(nm, [0, 0, 1.0]); u1 = u1 / np.linalg.norm(u1) if np.linalg.norm(u1) > 1e-6 else np.array([1.0, 0, 0]); u2 = np.cross(nm, u1)
    ang = lambda X: np.arctan2((X - cm) @ u2, (X - cm) @ u1)
    th = ang(P); o = np.argsort(th); th, Pr, Pz = th[o], np.linalg.norm((P - cm) - ((P - cm) @ nm)[:, None] * nm, axis=1)[o], ((P - cm) @ nm)[o]
    thx, Prx, Pzx = np.r_[th - 2 * np.pi, th, th + 2 * np.pi], np.r_[Pr, Pr, Pr], np.r_[Pz, Pz, Pz]
    for i in li:
        t = ang(Vh[i][None])[0]; r_, z_ = np.interp(t, thx, Prx), np.interp(t, thx, Pzx)
        d_ = (Vh[i] - cm) - ((Vh[i] - cm) @ nm) * nm; d_ = d_ / np.linalg.norm(d_)
        disp[i] = (cm + r_ * d_ + z_ * nm) - Vh[i]
    RF = 0.005; Vc = Vh.copy()
    for j in range(len(Vh)):
        if j in li: Vc[j] = Vh[j] + disp[j]; continue
        w = np.maximum(0, 1 - np.linalg.norm(Vh[li] - Vh[j], axis=1) / RF) ** 2
        if w.sum() > 1e-9: Vc[j] = Vh[j] + (w[:, None] * disp[li]).sum(0) / w.sum() * min(1.0, w.sum())
    desp_max = float(np.linalg.norm(disp[li], axis=1).max() * 1000); Vh = Vc
    reg = {'escala': round(s, 3), 'radio_anillo_ileal_mujer_mm': round(rI * 1000, 1), 'radio_extremo_ileal_hombre_mm': round(rm * 1000, 1),
           'giro_grados': round(float(np.degrees(np.arccos(np.clip(c_, -1, 1)))), 1), 'ejes_hombre': np.round(nm, 3).tolist(),
           'cosido_desplazamiento_max_mm': round(desp_max, 2), 'centro_extremo_ileal_hombre': np.round(cm, 4).tolist(), 'verts': len(V), 'tris': len(F)}
    return (Vh, F), reg


def a_glb(piezas, ruta):
    """GLB plano mínimo (una malla por pieza, nodo con su nombre); gltf-transform lo comprime con Draco."""
    bin_, bv, acc, meshes, nodes = bytearray(), [], [], [], []
    for nom, (V, F) in piezas.items():
        V = np.asarray(V, np.float32); F = np.asarray(F, np.uint32)
        o = len(bin_); bin_ += V.tobytes(); bv.append({'buffer': 0, 'byteOffset': o, 'byteLength': V.nbytes, 'target': 34962})
        acc.append({'bufferView': len(bv) - 1, 'componentType': 5126, 'count': len(V), 'type': 'VEC3', 'min': V.min(0).tolist(), 'max': V.max(0).tolist()})
        o = len(bin_); bin_ += F.tobytes(); bv.append({'buffer': 0, 'byteOffset': o, 'byteLength': F.nbytes, 'target': 34963})
        acc.append({'bufferView': len(bv) - 1, 'componentType': 5125, 'count': F.size, 'type': 'SCALAR'})
        meshes.append({'name': nom, 'primitives': [{'attributes': {'POSITION': len(acc) - 2}, 'indices': len(acc) - 1, 'mode': 4}]})
        nodes.append({'name': nom, 'mesh': len(meshes) - 1})
    j = {'asset': {'version': '2.0'}, 'scene': 0, 'scenes': [{'nodes': list(range(len(nodes)))}], 'nodes': nodes, 'meshes': meshes, 'accessors': acc,
         'bufferViews': bv, 'buffers': [{'byteLength': len(bin_)}]}
    jb = json.dumps(j, separators=(',', ':')).encode(); jb += b' ' * (-len(jb) % 4); bin_ += b'\0' * (-len(bin_) % 4)
    with open(ruta, 'wb') as f:
        f.write(struct.pack('<4sII', b'glTF', 2, 12 + 8 + len(jb) + 8 + len(bin_)))
        f.write(struct.pack('<I4s', len(jb), b'JSON')); f.write(jb); f.write(struct.pack('<I4s', len(bin_), b'BIN\0')); f.write(bin_)


if __name__ == '__main__':
    Fem = cargar('female')
    REG = {}
    for nom, suf in (('male', ''), ('male_hr', '_hr')):
        RC = json.load(open(os.path.join(T, 'roces.json')))[nom]
        ENTRADA = np.array(RC['entrada_nueva']); Y_CORTE_CIEGO = float(ENTRADA[1]) + 0.0098      # la entrada del íleon se movió con el ciego (b71_ileon_roces.py)
        M = cargar(nom + '_roces')    # n3498 apartado de los vecinos (b71_ileon_separar.py) y n3504 sacado del coxal, el psoas y el ilíaco (b71_ileon_roces.py)
        (Vi, Fi), (Vj, Fj), inf = pieza_intestino(*M['n3498'])
        (Vc, Fc), (Va, Fa), infc = pieza_colon(*M['n3504'], Y_CORTE_CIEGO)
        (Vv, Fv), regv = valvula(Fem, Vi, Fi)
        Vap, Fap = soldar(*M['n3499'])
        piezas = {'n3498': (Vj, Fj), 'x233': (Vi, Fi), 'n3504': (Va, Fa), 'x234': (Vc, Fc), 'x235': (Vv, Fv), 'n3499': (Vap, Fap)}
        a_glb(piezas, os.path.join(T, 'ileon%s.glb' % suf))
        REG[nom] = {'intestino': inf, 'colon': infc, 'valvula': regv, 'piezas': {k: {'v': len(v[0]), 't': len(v[1])} for k, v in piezas.items()}}
        print(nom, json.dumps(REG[nom], ensure_ascii=False))
    json.dump(REG, open(os.path.join(T, 'ileon_reg.json'), 'w'), ensure_ascii=False, indent=1)
