"""W9: subdivide el ligamento longitudinal anterior (n1008) a la altura de cada disco (ESPEC_W9 §5.1.2), partiendo del resultado
de W2 (commit 232b406). Reproducible:

    python tools/mallas/w9_lla.py [--blender RUTA] [--trabajo CARPETA] [--rev 232b406]

1. Decodifica a GLB los paquetes del ligamento (m2/articular.txt, m2/articular__f.txt, hr/tronco_loc.txt) y los de los discos.
2. Lanza Blender en modo fondo (w9_lla_blender.py) para cada versión: corta el ligamento con planos por los bordes y dos alturas
   intermedias de cada disco, triangula y exporta n1008 con Draco (mismos ajustes que W2).
3. Sustituye en el paquete solo la malla comprimida de n1008 (el resto de bytes no cambia) y reescribe el .txt.
Los vértices nuevos están sobre las caras de W2: la superficie y su holgura con el hueso no cambian. Hay que subir MV (sw.js)."""
import argparse, base64, json, os, struct, subprocess, sys

AQUI = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.abspath(os.path.join(AQUI, '..', '..'))
ap = argparse.ArgumentParser()
ap.add_argument('--blender', default='X:/software/Blender 5.2/blender.exe')
ap.add_argument('--trabajo', default='X:/tmp/corpus-v173/W9/malla')
ap.add_argument('--rev', default='232b406', help='commit con el ligamento corregido por W2 (punto de partida)')
A = ap.parse_args()
W = A.trabajo.replace('\\', '/')
os.makedirs(W + '/src', exist_ok=True)

def leer_txt(rel):
    b = subprocess.run(['git', '-C', REPO, 'show', f'{A.rev}:{rel}'], capture_output=True, check=True).stdout
    return base64.b64decode(b + b'=' * ((-len(b)) % 4))

def trocear(d):
    l = struct.unpack('<I', d[12:16])[0]
    j = json.loads(d[20:20 + l]); o = 20 + l
    lb = struct.unpack('<I', d[o:o + 4])[0]
    return j, d[o + 8:o + 8 + lb]

def montar(j, binario):
    js = json.dumps(j, separators=(',', ':')).encode('utf8'); js += b' ' * ((-len(js)) % 4)
    binario += b'\0' * ((-len(binario)) % 4)
    cab = struct.pack('<III', 0x46546C67, 2, 12 + 8 + len(js) + 8 + len(binario))
    return cab + struct.pack('<II', len(js), 0x4E4F534A) + js + struct.pack('<II', len(binario), 0x004E4942) + binario

# versión: (paquete del ligamento, huesos y discos en orden de sustitución)
VERSIONES = {
    'm':  ('m2/articular.txt',    ['m2/oseo.txt', 'm2/articular.txt']),
    'f':  ('m2/articular__f.txt', ['m2/oseo.txt', 'm2/oseo__f.txt', 'm2/articular.txt', 'm2/articular__f.txt']),
    'hr': ('hr/tronco_loc.txt',   ['hr/cabeza_loc.txt', 'hr/tronco_loc.txt']),
}
glbs = {}
def a_glb(rel):
    n = W + '/src/' + rel.replace('/', '_').replace('.txt', '.glb')
    open(n, 'wb').write(leer_txt(rel))
    return n

def splice(orig, nuevo, nombre='n1008'):
    jo, bo = trocear(orig); jn, bn = trocear(nuevo)
    ino = [i for i, n in enumerate(jo['nodes']) if n.get('name') == nombre][0]
    po = jo['meshes'][jo['nodes'][ino]['mesh']]['primitives'][0]
    pn = jn['meshes'][0]['primitives'][0]
    eo = po['extensions']['KHR_draco_mesh_compression']; en = pn['extensions']['KHR_draco_mesh_compression']
    bvn = jn['bufferViews'][en['bufferView']]
    blob = bn[bvn['byteOffset']:bvn['byteOffset'] + bvn['byteLength']]
    # accesores del primitivo
    for clave in ('POSITION', 'COLOR_0'):
        jo['accessors'][po['attributes'][clave]] = jn['accessors'][pn['attributes'][clave]]
    jo['accessors'][po['indices']] = jn['accessors'][pn['indices']]
    eo['attributes'] = en['attributes']
    # reconstruir el binario cambiando solo ese bufferView
    nb = b''; cambio = eo['bufferView']
    for i, bv in enumerate(jo['bufferViews']):
        datos = blob if i == cambio else bo[bv['byteOffset']:bv['byteOffset'] + bv['byteLength']]
        nb += b'\0' * ((-len(nb)) % 4)
        bv['byteOffset'] = len(nb); bv['byteLength'] = len(datos); nb += datos
    jo['buffers'][0]['byteLength'] = len(nb + b'\0' * ((-len(nb)) % 4))
    return montar(jo, nb)

for k, (lig, huesos) in VERSIONES.items():
    salida = f'{W}/nuevo_{k}.glb'
    cmd = [A.blender, '-b', '--python', AQUI + '/w9_lla_blender.py', '--', a_glb(lig), salida, f'{W}/rep_{k}.json'] + [a_glb(h) for h in huesos]
    r = subprocess.run(cmd, capture_output=True, text=True)
    if 'W9_OK' not in r.stdout: sys.exit(f'Blender falló en {k}:\n' + r.stdout[-1500:] + r.stderr[-1500:])
    final = splice(leer_txt(lig), open(salida, 'rb').read())
    open(f'{W}/final_{k}.glb', 'wb').write(final)
    open(os.path.join(REPO, lig), 'wb').write(base64.b64encode(final))
    print(k, 'subdividido; informe', f'{W}/rep_{k}.json; escrito', lig, len(final), 'bytes de GLB')
