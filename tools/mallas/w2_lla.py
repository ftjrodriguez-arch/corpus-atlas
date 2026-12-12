"""W2: corrige en la malla el ligamento longitudinal anterior (n1008), que deja asomar hueso en decenas de
puntos (penetraciones de hasta 0,6 mm en el hombre y 2,8 mm en la mujer). Reproducible:

    python tools/mallas/w2_lla.py [--blender RUTA] [--trabajo CARPETA] [--holgura-mm 0.10] [--solo-medir]

1. Decodifica a GLB los paquetes m2/articular.txt, m2/articular__f.txt y hr/tronco_loc.txt (ligamento) y los de huesos y discos.
2. Lanza Blender en modo fondo (w2_lla_blender.py) para cada versión: mide, corrige y exporta n1008 con Draco.
3. Sustituye en el paquete original solo la malla comprimida de n1008 (el resto de bytes no cambia) y reescribe el .txt.
No cambia los vértices de ninguna otra pieza ni `MV`... salvo que se pida: ver INFORME_W2.md."""
import argparse, base64, json, os, struct, subprocess, sys

AQUI = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.abspath(os.path.join(AQUI, '..', '..'))
ap = argparse.ArgumentParser()
ap.add_argument('--blender', default='X:/software/Blender 5.2/blender.exe')
ap.add_argument('--trabajo', default='X:/tmp/corpus-v173/W2')
ap.add_argument('--holgura-mm', default='0.10')
ap.add_argument('--rev', default='d6162ba', help='commit con las mallas originales (antes de W2)')
ap.add_argument('--solo-medir', action='store_true')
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
    salida = '-' if A.solo_medir else f'{W}/nuevo_{k}.glb'
    cmd = [A.blender, '-b', '--python', AQUI + '/w2_lla_blender.py', '--', a_glb(lig), salida, f'{W}/rep_{k}.json', A.holgura_mm] + [a_glb(h) for h in huesos]
    r = subprocess.run(cmd, capture_output=True, text=True)
    if 'W2_OK' not in r.stdout: sys.exit(f'Blender falló en {k}:\n' + r.stdout[-1500:] + r.stderr[-1500:])
    print(k, 'medido/corregido; informe', f'{W}/rep_{k}.json')
    if A.solo_medir: continue
    nuevo = open(salida, 'rb').read()
    final = splice(leer_txt(lig), nuevo)
    open(f'{W}/final_{k}.glb', 'wb').write(final)
    open(os.path.join(REPO, lig), 'wb').write(base64.b64encode(final))
    print('  escrito', lig, len(final), 'bytes de GLB')
