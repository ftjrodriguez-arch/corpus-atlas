"""D22 tobillo (2026-12-25; 2.ª vuelta 2026-12-26): retináculos del tobillo, flexor largo de los dedos y paquete del túnel del tarso.
Reproducible, parte siempre de --rev (hace falta un Python con numpy y scipy):

    python tools/mallas/d22_tobillo.py [--rev 41a7896] [--solo-medir]

1. Retináculo extensor inferior (n1927, n1942), en Y, por fuera de todos los tendones extensores y de sus vainas:
   - base: parte lateral de la cara superior del calcáneo (Gray, Anatomía para estudiantes, p. 647, PDF 673; Latarjet I, p. 876: parte
     lateral del seno del tarso);
   - rama superior: borde anterior del maléolo medial (Gray p. 647; Latarjet p. 876: también el borde anterior distal de la tibia);
   - rama inferior: por delante del tibial anterior y la cara medial del navicular y el cuneiforme medial, hasta el borde medial de la aponeurosis
     plantar (Latarjet p. 876; Gray p. 647).
2. Retináculo flexor (n1931, n1946): conserva sus inserciones y su contorno (maléolo medial y borde inferomedial del calcáneo, Gray p. 646) y pasa
   por encima de las vainas, los vasos y el nervio; antes los cortaba.
   Las dos bandas se tensan con d22_bandas.py. Grosor (1 y 0,8 mm) y anchuras: sin fuente, POR REVISAR. Los dos lados del modelo son simétricos (comprobado, 0 mm de
   mediana), así que se hace una vez, con las mallas normales y las de alta resolución del lado derecho como obstáculos, y se refleja.
3. Flexor largo de los dedos y su vaina (n1876, n1880, n2052, n2055). El tendón bajaba en vertical 10 mm por detrás del maléolo y doblaba por
   debajo del flexor largo del dedo gordo; su vaina «se adhiere al borde saliente del sustentaculum tali» (Latarjet I, p. 878; Gray p. 646:
   surco posterior del maléolo medial, junto al tibial posterior). Se lleva su eje a ese borde conservando cada sección, y vuelve al
   recorrido de antes en la planta (z > 32 mm). Los puntos del eje nuevo son del modelo (medidos en cortes), POR REVISAR.
4. Nervio tibial, arteria y venas tibiales posteriores: entre la vaina del flexor largo de los dedos y la del flexor largo del dedo gordo, en
   el orden vasos, nervio (Gray p. 646). El nervio y la vena iban por dentro de la vaina del primero y la arteria, pegada a la tibia. Los puntos (PAS)
   son del modelo, POR REVISAR.
5. Remate (2026-12-26), después de tensar las bandas para no cambiarlas: arteria tibial anterior por detrás del retináculo extensor superior
   (Latarjet I, p. 912; Gray p. 647); extensor largo del dedo gordo y su huella hasta la cara dorsal de la base de la falange distal (Gray p. 631):
   acababan en la proximal; arteria dorsal del pie, por fuera de los cuneiformes. El contorno de la huella nueva y los puntos del eje son del modelo, POR REVISAR.
6. No lo escribe este guion: data/rig.json → «tarso» y «dorso», los pesos del tobillo de lo que pasa por detrás y por delante (src/20).
Después: tools/prep/generar.js, y tamaños de BG_FILES."""
import argparse, base64, json, os, struct, subprocess, sys
import numpy as np
AQUI = os.path.dirname(os.path.abspath(__file__)); REPO = os.path.abspath(os.path.join(AQUI, '..', '..')); sys.path.insert(0, AQUI)
from draco_puente import Draco, U8, U16
from d22_bandas import Nivel, cinta, y_banda, tensa, grosor, nrm, suave
ap = argparse.ArgumentParser()
ap.add_argument('--rev', default='41a7896')
ap.add_argument('--solo-medir', action='store_true')
A = ap.parse_args(); D = Draco()

def leer(rel):
    b = subprocess.run(['git', '-C', REPO, 'show', f'{A.rev}:{rel}'], capture_output=True, check=True).stdout.strip()
    d = base64.b64decode(b + b'=' * ((-len(b)) % 4)); l = struct.unpack('<I', d[12:16])[0]; o = 20 + l
    return json.loads(d[20:o]), d[o + 8:o + 8 + struct.unpack('<I', d[o:o + 4])[0]]
def prim(j, n):
    return next((j['meshes'][x['mesh']]['primitives'][0] for x in j['nodes'] if x.get('name') == n), None)
def color(q, ic, ac):
    """COLOR_0 como uint8 VEC3 (los retináculos de B3.5b llevan uint16 VEC4)"""
    d = D.d; h = d.decoderCreate(); nc = int(ac['type'][-1]); u16 = ac['componentType'] == U16; assert d.decoderDecode(h, q, len(q)) and d.decoderReadAttribute(h, ic, ac['componentType'], ac['type'].encode())
    b = bytes(d.decoderGetAttributeByteLength(h, ic)); d.decoderCopyAttribute(h, ic, b); d.decoderRelease(h)
    C = np.frombuffer(b, np.uint16 if u16 else np.uint8).reshape(-1, nc)[:, :3]; return (C // 257 if u16 else C).astype(np.uint8)
def malla(j, b, n):
    p = prim(j, n)
    if not p: return None
    e = p['extensions']['KHR_draco_mesh_compression']; v = j['bufferViews'][e['bufferView']]; o = v.get('byteOffset', 0)
    P, _, I = D.decodificar(b[o:o + v['byteLength']], (e['attributes']['POSITION'], None)); ac = j['accessors'][p['attributes']['COLOR_0']]
    C = color(b[o:o + v['byteLength']], e['attributes']['COLOR_0'], ac)
    return P.astype(float), C, I.reshape(-1, 3).astype(int)
def escribir(rel, j, b, nuevas):
    cambio = {}
    for n, (P, C, I) in nuevas.items():
        p = prim(j, n); e = p['extensions']['KHR_draco_mesh_compression']; q, ip, ic = D.codificar(P, C, I.ravel(), nivel=7)
        P2, _, I2 = D.decodificar(q, (ip, ic)); assert len(P2) == len(P) and np.abs(P2 - P).max() < 1e-4 and np.array_equal(I2, I.ravel()), n
        cambio[e['bufferView']] = q; e['attributes'] = {'POSITION': ip, 'COLOR_0': ic}
        a = j['accessors'][p['attributes']['POSITION']]; a['count'] = len(P); a['min'] = P2.min(0).tolist(); a['max'] = P2.max(0).tolist()
        j['accessors'][p['attributes']['COLOR_0']].update(count=len(P), componentType=U8, type='VEC3', normalized=True); j['accessors'][p['indices']]['count'] = I.size
    nb = b''
    for i, v in enumerate(j['bufferViews']):
        o = v.get('byteOffset', 0); x = cambio.get(i) or b[o:o + v['byteLength']]; nb += b'\0' * ((-len(nb)) % 4); v['byteOffset'] = len(nb); v['byteLength'] = len(x); nb += x
    nb += b'\0' * ((-len(nb)) % 4); j['buffers'][0]['byteLength'] = len(nb); s = json.dumps(j, separators=(',', ':')).encode('utf8'); s += b' ' * ((-len(s)) % 4)
    g = struct.pack('<III', 0x46546C67, 2, 28 + len(s) + len(nb)) + struct.pack('<II', len(s), 0x4E4F534A) + s + struct.pack('<II', len(nb), 0x004E4942) + nb
    t = base64.b64encode(g); open(os.path.join(REPO, rel), 'wb').write(t); print('  escrito', rel, len(t), list(nuevas))

SEAM = json.load(open(REPO + '/data/seam.json'))
def costura(rel, n, P):
    """seamFix de la app: el desplazamiento de data/seam.json (la aponeurosis plantar sube hasta 7 mm); sin él, la rama del pie acababa a 2 mm. En los tendones no se aplica: sus mallas se cruzan y la cinta quedaba por debajo"""
    p = SEAM.get(rel[:-4], {}).get(n); P = P.copy()
    if p and p['n'] == len(P): P[np.cumsum(p['di']) if 'di' in p else np.array(p['i'])] += np.array(p['d']).reshape(-1, 3) * 1e-5
    return P

# marco: mm desde el centro talocrural (JOINTS.ankle_S de la app = rig.ankle_S + (0; -10,5; -2,7) mm); x positiva hacia medial
RIG = json.load(open(REPO + '/data/rig.json'))
def marco(S): return np.array(RIG['ankle_' + S]) + [0, -0.0105, -0.0027], np.array([1000.0 if S == 'R' else -1000.0, 1000, 1000])

# ── 2. eje del flexor largo de los dedos (mm, marco de arriba): el de la malla y el nuevo, con el mismo número de tramos
E0 = np.array([[23.1, 28.3, -18.3], [24.3, 21.6, -20.2], [24.8, 16.4, -20], [26.2, 10.8, -19.2], [26.6, 4.8, -19.7], [27.2, -1.7, -19.2], [27, -8.2, -18.2],
               [25.7, -14.1, -15.9], [22.8, -19.8, -11.6], [18.5, -25.2, -4.5], [13.9, -28.6, 4], [10.8, -30.4, 12], [7.6, -31.8, 20], [4.7, -33, 28], [2, -34.5, 36]])
E1 = np.array([[23.1, 28.3, -18.3], [24.2, 20.5, -19], [24.8, 12, -17], [26.4, 3.5, -13.4], [27.8, -4.5, -7.4], [26.2, -12.5, -0.6], [22.7, -19.8, 5.8],
               [18.4, -26.3, 11.6], [12.8, -31.2, 17.4], [8, -32.3, 23.5], [4.7, -33, 28], [2, -34.5, 36]])
def curva(P, n=240):
    """Catmull-Rom por P, remuestreada a paso constante; devuelve puntos y longitud acumulada"""
    Q = np.vstack([2 * P[0] - P[1], P, 2 * P[-1] - P[-2]]); o = []
    for i in range(1, len(Q) - 2):
        t = np.linspace(0, 1, 40, endpoint=False)[:, None]; a, b, c, d = Q[i - 1:i + 3]
        o.append(.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t ** 2 + (3 * b - a - 3 * c + d) * t ** 3))
    o = np.vstack(o + [P[-1:]]); L = np.r_[0, np.linalg.norm(np.diff(o, axis=0), axis=1).cumsum()]; s = np.linspace(0, L[-1], n)
    return np.stack([np.interp(s, L, o[:, k]) for k in range(3)], 1)
def marcos(C, U0):
    """tangente y una normal llevada en paralelo a lo largo de la curva"""
    T = np.gradient(C, axis=0); T /= np.linalg.norm(T, axis=1)[:, None]; U = np.empty_like(C); u = U0
    for i in range(len(C)): u = u - (u @ T[i]) * T[i]; u /= np.linalg.norm(u); U[i] = u
    return T, U, np.cross(T, U)
C0, C1 = curva(E0), curva(E1); F0, F1 = marcos(C0, np.array([1.0, 0, 0])), marcos(C1, np.array([1.0, 0, 0]))
def giro_final():
    """giro que le falta al marco nuevo para acabar como el de antes: se reparte a lo largo del recorrido"""
    a, b = F1[1][-1], F0[1][-1]; return np.arctan2(b @ F1[2][-1], b @ a)
GF = giro_final()
def mover(P, infla=1.0):
    """P (n,3) en el marco (infla: aumento radial de la vaina, que es de pocos triángulos y el tendón la atravesaba): lo que está frente al tramo cambia de eje; cada punto conserva su lugar en la sección"""
    R = P.copy(); d = np.linalg.norm(P[:, None] - C0[None], axis=2); k = d.argmin(1); dm = d.min(1)
    s = np.einsum('ij,ij->i', P - C0[k], F0[0][k]); m = (dm < 14) & (P[:, 1] < 29) & ~((k == 0) & (s > 0) | (k == 0) & (s < 0) | (k == len(C0) - 1) & (s > 0))
    q = P[m] - C0[k[m]]; k = k[m]; f = k / (len(C0) - 1); g = GF * f * f * (3 - 2 * f); u, v = np.einsum('ij,ij->i', q, F0[1][k]), np.einsum('ij,ij->i', q, F0[2][k])
    U = F1[1][k] * np.cos(g)[:, None] + F1[2][k] * np.sin(g)[:, None]; V = np.cross(F1[0][k], U)
    R[m] = C1[k] + (U * u[:, None] + V * v[:, None]) * infla + F1[0][k] * s[m][:, None]; return R

# ── 4. paquete del túnel: por alturas (y, mm), centro (x, z) de antes (medido en la malla de alta resolución) y el nuevo
PY = [60, 45, 32, 24, 16, 8, 0, -6, -12]
PAS = {'nervio': ([[6.2, -17.3], [8.7, -17.4], [14.7, -18.1], [18.5, -18.4], [21.1, -18.1], [21.8, -17.6], [21.3, -16.2], [21, -14.7], [21, -14.7]],
                  [[6.2, -17.3], [8.7, -17.6], [10.4, -20.3], [12.3, -22.5], [14.6, -23.3], [17, -23], [19.6, -21], [21.3, -19.5], [21.3, -19.5]]),
       'arteria': ([[13, -18.8], [12.7, -17.1], [11.9, -14.4], [11.9, -12.6], [12.2, -10.9], [14.1, -10.9], [18.4, -13.1], [22.2, -15.7], [25, -16.6]],
                   [[13, -18.8], [12.6, -18], [13.2, -19], [15, -20.5], [17.2, -20.5], [18.9, -20.3], [21.1, -18.6], [22.8, -17.1], [25, -16.6]]),
       'venas': ([[17.2, -20.1], [19.5, -19.8], [19.3, -18.1], [18.9, -16.7], [19.4, -15.3], [21.3, -14.8], [24.1, -16.5], [26.6, -18.4], [28.8, -19.1]],
                 [[17.2, -20.1], [13.5, -22.3], [15.2, -23.3], [16.3, -24.6], [18.4, -24.3], [20.5, -23.2], [23, -20.8], [25.5, -19.6], [28.8, -19.1]])}
PLANTAR = (16.0, 1.6)   # los nervios plantares salen del final nuevo del tibial y vuelven a su sitio en 16 mm, 1,6 mm más hacia medial a medio camino (por fuera de la vaina del flexor largo del dedo gordo)
def paquete(P, k):
    R = P.copy()
    if k == 'plantar':
        a, b = PAS['nervio']; d = np.array(b[-1]) - a[-1]; s = np.linalg.norm(P - P[P[:, 1].argmax()], axis=1) / PLANTAR[0]; f = 1 - suave(s); R[:, [0, 2]] += d * f[:, None]; R[:, 0] += PLANTAR[1] * np.sin(np.pi * np.clip(s, 0, 1)); return R
    d = np.array(PAS[k][1]) - PAS[k][0]; o = np.argsort(PY)
    for e, c in ((0, 0), (2, 1)): R[:, e] += np.interp(P[:, 1], np.array(PY)[o], d[o, c])
    return R

# ── 5. remate: lo que se mueve la pieza (mm) según su altura (y); medido en cortes de las dos mallas
RS_ATA = ([44, 52, 58, 64, 70, 76, 82, 90, 100, 112], [0, -.3, -1.5, -2.8, -4.3, -4.7, -4.4, -3.1, -1.3, 0])   # la banda superior va de y 46 a 72: 0,5 mm entre su cara profunda y la arteria
ELD0 = [[108, 7.1, -23.9], [114, 6.9, -27.2], [120, 6.5, -30.6], [126, 5.6, -33.9], [132, 3.7, -36.5], [138, 2.5, -39.6], [141, 2.1, -41.1]]   # extensor largo del dedo gordo, eje (z, x, y) de antes
ELD1 = [[108, 7.1, -23.9], [114, 6.9, -27.2], [120, 6.5, -30.6], [126, 5.7, -33.3], [132, 4.4, -35.8], [138, 3.4, -38.7], [144, 2.2, -40.5], [148, 1.5, -41.5], [152, .8, -42.3], [155, .3, -43.6], [157, 0, -44.7]]   # y el nuevo
DOR = ([46, 51, 57, 62, 69, 75, 82, 90], [0, .7, 1.5, 2.1, 2.35, 1.6, .6, 0])   # arteria dorsal del pie: mm hacia fuera del dorso, según z; entraba 2 mm en el cuneiforme medial en reposo. Más atrás no se toca: a -20 grados apretaría el extensor largo del dedo gordo
def remate(P, k, falange=None):
    R = P.copy()
    if k == 'dorsal': R += np.interp(P[:, 2], *DOR)[:, None] * [0, .88, .47]
    if k == 'ata': R[:, 2] += np.interp(P[:, 1], *RS_ATA)
    if k == 'eldg':
        a, b = np.array(ELD0), np.array(ELD1); m = P[:, 2] > 110; z = P[m, 2]; z1 = z + 15.6 * ((z - 110) / 30.9) ** 2; R[m, 2] = z1   # el alargamiento crece hacia la punta
        for e, c in ((0, 1), (1, 2)): R[m, e] += np.interp(z1, b[:, 0], b[:, c]) - np.interp(z, a[:, 0], a[:, c])
    if k == 'huella':   # la huella se lleva a la falange distal: mismo contorno, 6 mm de largo, apoyada desde arriba
        R[:, 0] = (P[:, 0] - 4.3) * .9; R[:, 2] = 153.8 + (P[:, 2] - P[:, 2].min()) / np.ptp(P[:, 2]) * 6
        T = falange[0][falange[1]]; u, v = T[:, 1] - T[:, 0], T[:, 2] - T[:, 0]; q = u[:, 2] * v[:, 0] - u[:, 0] * v[:, 2]
        for r in R:
            w = r - T[:, 0]; a = (w[:, 2] * v[:, 0] - w[:, 0] * v[:, 2]) / q; b = (u[:, 2] * w[:, 0] - u[:, 0] * w[:, 2]) / q; i = (a >= 0) & (b >= 0) & (a + b <= 1); r[1] = (T[i, 0, 1] + a[i] * u[i, 1] + b[i] * v[i, 1]).max() + .12
    return R

# ── 1 y 2. bandas (puntos de paso en mm, por fuera de los tendones; se apoyan solos; POR REVISAR)
G, RB, RBI = .6, 12.0, 20.0   # holgura entre la banda y lo que tapa, y radio de la esfera que cierra los huecos (mm): RB, retináculo flexor; RBI, extensor inferior (con 12, la base se hundía en el seno del tarso por detrás del peroneo tercero y parecía partida)
def apoya(N, B, fila, n):
    """la última columna de B pasa a ser fila (su inserción) y las n anteriores la acompañan por la superficie"""
    d = fila - B[:, -1]; m = B.shape[1]; B = B.copy()
    for k in range(1, n): B[:, m - 1 - k] = N.pon(B[:, m - 1 - k] + d * (1 - suave(k / n)), G)
    B[:, -1] = fila; return B
def alisa(q, n):
    for _ in range(n): q[1:-1] = .5 * q[1:-1] + .25 * (q[:-2] + q[2:])
    return q
def hueso(fila, cerca):
    """puntos del hueso más cercanos a la fila, alisados: el hueso tiene aristas"""
    for _ in range(4): fila = alisa(np.stack([cerca(p)[0] for p in fila]), 8)
    return fila
def muestra(m):
    P, I = m; T = P[I]; rng = np.random.default_rng(1); a = np.linalg.norm(np.cross(T[:, 1] - T[:, 0], T[:, 2] - T[:, 0]), axis=1); k = rng.choice(len(T), 40000, p=a / a.sum()); r = rng.random((40000, 2)); f = r.sum(1) > 1; r[f] = 1 - r[f]
    Q = T[k, 0] + (T[k, 1] - T[k, 0]) * r[:, :1] + (T[k, 2] - T[k, 0]) * r[:, 1:]; from_ = __import__('scipy.spatial', fromlist=['cKDTree']).cKDTree(Q); return lambda p: (Q[from_.query(p)[1]], Q)
def banda_inferior(M, huesos):
    N = Nivel(M, [-45, -55, -15], [45, 55, 80], RBI)
    A1 = cinta(N, G, [[-20, -14, 5], [-27, -2, 16], [-27, 14, 28], [-19, 27, 38], [-2, 31, 41], [13, 31, 37], [23, 24, 25], [28, 16, 11]], [14, 15, 15, 14, 14, 14, 13, 12, 12], 46, 9, 6)
    e = 0 if A1[0, 20, 1] < A1[-1, 20, 1] else -1; j0 = int(np.argmax(A1[e, :, 0] > -9)); ini = A1[e, j0:j0 + 9]
    A2 = cinta(N, G, [ini.mean(0), [10, 15, 46], [21, 5, 45], [27, -6, 43], [28, -20, 46], [27, -30, 48], [22, -37, 48], [17, -37, 46]], [15, 12, 11, 11, 11, 11, 11, 11], 38, 9, 6)
    if (A2[-1, 3] - A2[0, 3]) @ (ini[-1] - ini[0]) < 0: A2 = A2[::-1]
    f = suave(np.arange(38) / 8)[None, :, None]; A2 = N.pon((A2 * f + (ini[:, None] + (A2[4] - A2[4, 0])[None]) * (1 - f)).reshape(-1, 3), G).reshape(A2.shape); A2[:, 0] = ini
    A1 = apoya(N, A1, hueso(A1[:, -1], huesos['tib']), 8); A1 = apoya(N, A1[:, ::-1], hueso(A1[:, 0], huesos['cal']), 6)[:, ::-1]
    q = huesos['apo'](A2[0, 0])[1]; z = np.linspace(*APO, 9); f = np.stack([(lambda c: c[c[:, 0].argmax()])(q[abs(q[:, 2] - k) < .8]) for k in z]); A2 = apoya(N, A2, alisa(f if A2[0, -11, 2] < A2[-1, -11, 2] else f[::-1], 10), 10)
    print('D22 fin', A2[[0, 4, -1], -1].round(1).tolist(), A2[[0, 4, -1], -6].round(1).tolist())
    return y_banda(N, G, A1, A2, j0, e, 1.0, 60)
APO = (40, 51)   # z (mm) del tramo del borde medial de la aponeurosis en el que acaba la rama inferior, POR REVISAR
def banda_flexora(M, V, I, huesos):
    """la lámina de antes (82 puntos), subdividida y llevada por fuera de las vainas; los puntos que tocaban el hueso siguen en él"""
    N = Nivel(M, [-10, -65, -60], [50, 45, 30], RB); u, inv = np.unique(V.round(3), axis=0, return_inverse=True); V, I = u, inv.ravel()[I]; I = I[(I[:, 0] != I[:, 1]) & (I[:, 1] != I[:, 2]) & (I[:, 0] != I[:, 2])]
    for _ in range(2):
        E = np.sort(np.vstack([I[:, [0, 1]], I[:, [1, 2]], I[:, [2, 0]]]), 1); w, k = np.unique(E, axis=0, return_inverse=True); k = k.ravel() + len(V); n = len(I); a, b, c = k[:n], k[n:2 * n], k[2 * n:]
        V = np.vstack([V, V[w].mean(1)]); I = np.vstack([np.stack(t, 1) for t in ((I[:, 0], a, c), (a, I[:, 1], b), (c, b, I[:, 2]), (a, b, c))])
    from d22_bandas import malla_ref
    _, bor, _ = malla_ref(I, len(V)); q = np.stack([min((huesos[h](p)[0] for h in ('tib', 'cal')), key=lambda x: np.linalg.norm(x - p)) for p in V]); d = np.linalg.norm(q - V, axis=1); fijo = bor & (d < FLEX_INS); print('D22 flexor: puntos', len(V), 'en el hueso', fijo.sum())
    S = N.pon(V, G); S = tensa(N, G, S, I, fijo, 40); S[fijo] = q[fijo]; ins = np.linalg.norm(S[:, None] - S[fijo][None], axis=2).min(1); return grosor(N, S, I, ins, .8)
FLEX_INS = 3.0   # mm: borde de la lámina que se considera inserción

REM = {'R': {'n2439': 'ata', 'n2433': 'dorsal', 'n1858': 'eldg', 'n583': 'huella'}, 'L': {'n2440': 'ata', 'n2436': 'dorsal', 'n1861': 'eldg', 'n895': 'huella'}}; FDI = {'R': 'n107', 'L': 'n223'}
PAQ = {'lr': ['m2/muscular.txt', 'm2/bolsas.txt', 'm2/oseo.txt', 'm2/insercion.txt', 'm2/nervioso_periferico.txt', 'm2/arterial.txt', 'm2/venoso.txt'], 'hr': ['hr/inferior_loc.txt', 'hr/inferior_nv.txt']}
IDS = {'R': dict(fdl=['n1876', 'n2052'], inf='n1927', flex='n1931', nv={'n3246': 'nervio', 'n3250': 'plantar', 'n3249': 'plantar', 'n2461': 'arteria', 'n2636': 'venas'}),
       'L': dict(fdl=['n1880', 'n2055'], inf='n1942', flex='n1946', nv={'n3253': 'nervio', 'n3257': 'plantar', 'n3256': 'plantar', 'n2463': 'arteria', 'n2639': 'venas'})}
HUE = ['n154', 'n155', 'n94', 'n95', 'n96', 'n97', 'n98', 'n99', 'n100', 'n101', 'n103']
OBI = HUE + ['n1856', 'n1858', 'n1852', 'n1853', 'n1857', 'n1894', 'n3241', 'n2048', 'n2049', 'n2433', 'n2439', 'n1930']
OBF = HUE + ['n1878', 'n1876', 'n1879', 'n2052', 'n2053', 'n2054', 'n3246', 'n3249', 'n3250', 'n2461', 'n2636']
if __name__ == '__main__':
    G0 = {v: {r: leer(r) for r in rels} for v, rels in PAQ.items()}; nue = {r: {} for rels in PAQ.values() for r in rels}; loc_ = {}   # nue: r → n → (P local, C, I, lado)
    busca = lambda v, n: next(((r, m) for r in PAQ[v] for m in [malla(*G0[v][r], n)] if m), (None, None))
    for v in PAQ:
        for S, K in IDS.items():
            piv, esc = marco(S)
            for n, k in [(n, 'fdl') for n in K['fdl']] + list(K['nv'].items()):
                r, m = busca(v, n)
                if not m: print(v, S, 'falta', n); continue
                P = (m[0] - piv) * esc; Q = mover(P, 1.0 if n == K['fdl'][0] else 1.22) if k == 'fdl' else paquete(P, k); print(v, S, n, 'máx. movido (mm)', np.linalg.norm(Q - P, axis=1).max().round(1)); nue[r][n] = (Q, m[1], m[2], S)
    piv, esc = marco('R'); ob = {}
    for n in set(OBI + OBF + ['n1931']):
        for v in PAQ:
            r, m = busca(v, n)
            if m: ob.setdefault(n, []).append((nue[r][n][0] if n in nue[r] else (costura(r, n, m[0]) - piv) * esc if n == 'n1930' else (m[0] - piv) * esc, m[2]))
    ins = {k: muestra(ob[n][0]) for k, n in (('cal', 'n95'), ('tib', 'n154'), ('apo', 'n1930'))}; lista = lambda ns: [x for n in ns for x in ob[n]]
    B = {'inf': banda_inferior(lista(OBI), ins), 'flex': banda_flexora(lista(OBF), *ob['n1931'][0], ins)}
    for k, (P, I) in B.items(): print('D22', k, 'vértices', len(P), 'triángulos', len(I))
    for v in PAQ:
        for S, K in IDS.items():
            piv, esc = marco(S)
            for k, (P, I) in B.items():
                r, (P0, C0_, _) = busca(v, K[k]); q = (P0 - piv) * esc; C = C0_[np.array([((q - p) ** 2).sum(1).argmin() for p in P])]; nue[r][K[k]] = (P, C, I if S == 'R' else I[:, ::-1], S)
            for n, k in REM[S].items():
                r, m = busca(v, n); P = (m[0] - piv) * esc; fa = busca(v, FDI[S])[1]; Q = remate(P, k, ((fa[0] - piv) * esc, fa[2])); print(v, S, n, k, 'máx. movido (mm)', np.linalg.norm(Q - P, axis=1).max().round(1)); nue[r][n] = (Q, m[1], m[2], S)
    if not A.solo_medir:
        for v, rels in PAQ.items():
            for r in rels:
                if nue[r]: escribir(r, *G0[v][r], {n: (P / marco(S)[1] + marco(S)[0], C, I) for n, (P, C, I, S) in nue[r].items()})
