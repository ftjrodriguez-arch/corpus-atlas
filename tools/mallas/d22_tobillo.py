"""D22 tobillo (2026-12-25): retináculo extensor inferior con sus tres inserciones y flexor largo de los dedos (tendón y vaina) por el borde
del sustentáculo. Reproducible, parte siempre de --rev:

    python tools/mallas/d22_tobillo.py [--rev 41a7896] [--trabajo CARPETA] [--solo-medir]

1. Retináculo extensor inferior (n1927, n1942). Antes la rama del maléolo acababa sobre los tendones y la del pie en el aire. Ahora:
   - base: parte lateral de la cara superior del calcáneo (Gray, Anatomía para estudiantes, p. 647, PDF 673; Latarjet I, p. 876: parte
     lateral del seno del tarso);
   - rama superior: borde anterior del maléolo medial (Gray p. 647; Latarjet p. 876: también el borde anterior distal de la tibia);
   - rama inferior: cara medial del navicular, cuneiforme medial y borde medial de la aponeurosis plantar (Latarjet p. 876; Gray p. 647).
   Las dos ramas se tensan en Blender (d22_tobillo_blender.py) sobre huesos, tendones y abductor del dedo gordo. Grosor (1 mm) y anchuras
   (14 y 12 mm): los de B3.5b, sin fuente, POR REVISAR.
2. Flexor largo de los dedos y su vaina (n1876, n1880, n2052, n2055). El tendón bajaba en vertical 10 mm por detrás del maléolo y doblaba por
   debajo del flexor largo del dedo gordo; su vaina «se adhiere al borde saliente del sustentaculum tali» (Latarjet I, p. 878; Gray p. 646:
   surco posterior del maléolo medial, junto al tibial posterior). Se lleva su eje a ese borde conservando cada sección, y vuelve al
   recorrido de antes en la planta (z > 32 mm). Los puntos del eje nuevo son del modelo (medidos en cortes), POR REVISAR.
3. No lo escribe este guion: data/rig.json → «tarso», el peso del tobillo de lo que dobla tras el maléolo medial (tarTen, src/20). Valores elegidos
   por rejilla sobre el modelo, buscando la menor hondura en tibia, astrágalo y calcáneo y el menor estiramiento a -20, 20 y 50°. POR REVISAR.
Los vértices de las piezas de (2) conservan número y orden (seam.json y tendones.json siguen valiendo). Las demás piezas conservan sus bytes.
Después: tools/prep/generar.js, y tamaños de BG_FILES."""
import argparse, base64, json, os, struct, subprocess, sys
import numpy as np
AQUI = os.path.dirname(os.path.abspath(__file__)); REPO = os.path.abspath(os.path.join(AQUI, '..', '..')); sys.path.insert(0, AQUI)
from draco_puente import Draco, U8, U16
ap = argparse.ArgumentParser()
ap.add_argument('--blender', default='X:/software/Blender 5.2/blender.exe'); ap.add_argument('--rev', default='41a7896')
ap.add_argument('--trabajo', default='X:/tmp/corpus-v173/TOBILLO/malla'); ap.add_argument('--solo-medir', action='store_true')
A = ap.parse_args(); W = A.trabajo; os.makedirs(W, exist_ok=True); D = Draco()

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

PAQ = {'lr': ['m2/muscular.txt', 'm2/bolsas.txt', 'm2/oseo.txt', 'm2/nervioso_periferico.txt', 'm2/arterial.txt'], 'hr': ['hr/inferior_loc.txt', 'hr/inferior_nv.txt']}
IDS = {'R': dict(fdl=['n1876', 'n2052'], inf='n1927', apo='n1930', tib='n154', cal='n95',
                 obst=['n154', 'n155', 'n94', 'n95', 'n96', 'n97', 'n98', 'n99', 'n100', 'n101', 'n103', 'n1856', 'n1858', 'n1852', 'n1853', 'n1857', 'n1878', 'n1894', 'n3241', 'n2048', 'n2049']),
       'L': dict(fdl=['n1880', 'n2055'], inf='n1942', apo='n1945', tib='n269', cal='n211',
                 obst=['n269', 'n270', 'n210', 'n211', 'n212', 'n213', 'n214', 'n215', 'n216', 'n218', 'n1859', 'n1861', 'n1854', 'n1855', 'n1860', 'n1882', 'n1904', 'n3244', 'n2050', 'n2051'])}
if __name__ == '__main__':
    for v, rels in PAQ.items():
        G = {r: leer(r) for r in rels}; busca = lambda n: next(((r, m) for r in rels for m in [malla(*G[r], n)] if m), (None, None)); nuevas = {r: {} for r in rels}
        for S, K in IDS.items():
            piv, esc = marco(S); loc = lambda P: (P - piv) * esc
            for n in K['fdl']:
                r, m = busca(n); P, C, I = m; Q = mover(loc(P), 1.0 if n == K['fdl'][0] else 1.22); print(v, S, n, 'máx. movido (mm)', np.linalg.norm(Q - loc(P), axis=1).max().round(1)); nuevas[r][n] = (Q / esc + piv, C, I)
            dat = {}; falta = []
            for n in K['obst'] + [K['apo'], K['inf']]:
                r, m = busca(n)
                if not m: falta.append(n); continue
                dat[n + '_P'] = loc(costura(r, n, m[0]) if n == K['apo'] else m[0]); dat[n + '_I'] = m[2] if S == 'R' else m[2][:, ::-1]
            if falta: print(v, S, 'faltan', falta)
            ent, sal = f'{W}/{v}_{S}.npz', f'{W}/{v}_{S}_sal.npz'; np.savez(ent, **dat)
            r = subprocess.run([A.blender, '-b', '--factory-startup', '--python', AQUI + '/d22_tobillo_blender.py', '--', ent, sal, json.dumps(K)], capture_output=True, text=True, encoding='utf8', errors='replace')
            if 'D22_OK' not in r.stdout: sys.exit('Blender falló:\n' + r.stdout[-3000:] + r.stderr[-1500:])
            print('\n'.join(l for l in r.stdout.splitlines() if l.startswith('D22')))
            z = np.load(sal); P, I = z['P'], z['I']; r, (P0, Cc, _) = busca(K['inf']); q = loc(P0)
            Cc = Cc[np.array([((q - p) ** 2).sum(1).argmin() for p in P])]; nuevas[r][K['inf']] = (P / esc + piv, Cc, I if S == 'R' else I[:, ::-1])
        if not A.solo_medir:
            for r in rels:
                if nuevas[r]: escribir(r, *G[r], nuevas[r])
