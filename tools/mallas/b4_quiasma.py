"""B4: quiasma de Camper en la malla del flexor superficial de los dedos (n1711/n1712), con el profundo (n1718/n1722)
separado lo justo hacia palmar donde las lengüetas pasan por detrás de él. Reproducible:

    python tools/mallas/b4_quiasma.py [--blender RUTA] [--trabajo CARPETA] [--rev COMMIT] [--solo-medir]

1. Decodifica a GLB, desde el commit --rev (mallas anteriores a B4), los paquetes de músculos y de huesos de cada versión
   (hombre m2, mujer m2 __f y alta resolución hr/superior_loc).
2. Lanza Blender en modo fondo (b4_quiasma_blender.py) para cada versión: mide, construye las lengüetas y exporta con Draco.
3. Sustituye en el paquete original solo las mallas comprimidas de n1711, n1712, n1718 y n1722 (el resto de bytes no cambia).
Después hay que regenerar data/prep_*.bin (tools/prep/generar.js) y las entradas de data/tendones.json de esas piezas."""
import argparse, base64, json, os, struct, subprocess, sys

AQUI = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.abspath(os.path.join(AQUI, '..', '..'))
ap = argparse.ArgumentParser()
ap.add_argument('--blender', default='X:/software/Blender 5.2/blender.exe')
ap.add_argument('--trabajo', default='X:/tmp/corpus-v173/MANO/b4/trabajo')
ap.add_argument('--rev', default='58c8476', help='commit con las mallas anteriores a B4')
ap.add_argument('--solo-medir', action='store_true')
A = ap.parse_args()
W = os.path.abspath(A.trabajo).replace('\\', '/')
os.makedirs(W + '/src', exist_ok=True)
NOMBRES = ['n1711', 'n1712', 'n1718', 'n1722']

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

def splice(orig, nuevo, nombres):
    jo, bo = trocear(orig); jn, bn = trocear(nuevo)
    cambios = {}
    for nombre in nombres:
        ino = [i for i, n in enumerate(jo['nodes']) if n.get('name') == nombre]
        inn = [i for i, n in enumerate(jn['nodes']) if n.get('name') == nombre]
        if not ino or not inn: continue
        po = jo['meshes'][jo['nodes'][ino[0]]['mesh']]['primitives'][0]
        pn = jn['meshes'][jn['nodes'][inn[0]]['mesh']]['primitives'][0]
        eo = po['extensions']['KHR_draco_mesh_compression']; en = pn['extensions']['KHR_draco_mesh_compression']
        bvn = jn['bufferViews'][en['bufferView']]
        cambios[eo['bufferView']] = bn[bvn.get('byteOffset', 0):bvn.get('byteOffset', 0) + bvn['byteLength']]
        for clave in ('POSITION', 'COLOR_0'):
            jo['accessors'][po['attributes'][clave]] = jn['accessors'][pn['attributes'][clave]]
        jo['accessors'][po['indices']] = jn['accessors'][pn['indices']]
        eo['attributes'] = en['attributes']
    nb = b''
    for i, bv in enumerate(jo['bufferViews']):
        datos = cambios[i] if i in cambios else bo[bv.get('byteOffset', 0):bv.get('byteOffset', 0) + bv['byteLength']]
        nb += b'\0' * ((-len(nb)) % 4)
        bv['byteOffset'] = len(nb); bv['byteLength'] = len(datos); nb += datos
    jo['buffers'][0]['byteLength'] = len(nb + b'\0' * ((-len(nb)) % 4))
    return montar(jo, nb), len(cambios)

# versión: (paquete de músculos, paquetes de huesos en orden de sustitución)
VERSIONES = {
    'm':  ('m2/muscular.txt',    ['m2/oseo.txt']),
    'f':  ('m2/muscular__f.txt', ['m2/oseo.txt', 'm2/oseo__f.txt']),
    'hr': ('hr/superior_loc.txt', ['hr/superior_loc.txt']),
}
def a_glb(rel):
    n = W + '/src/' + rel.replace('/', '_').replace('.txt', '.glb')
    open(n, 'wb').write(leer_txt(rel))
    return n

for k, (mus, huesos) in VERSIONES.items():
    salida = '-' if A.solo_medir else f'{W}/nuevo_{k}.glb'
    cmd = [A.blender, '-b', '--python', AQUI + '/b4_quiasma_blender.py', '--', a_glb(mus), salida, f'{W}/rep_{k}.json'] + [a_glb(h) for h in huesos]
    r = subprocess.run(cmd, capture_output=True, text=True, cwd=W)
    if 'B4_OK' not in r.stdout: sys.exit(f'Blender falló en {k}:\n' + r.stdout[-2500:] + r.stderr[-1500:])
    rep = json.load(open(f'{W}/rep_{k}.json'))
    for sd, v in rep.items():
        print(k, sd, 'FDS dentro del hueso', v['antes']['fds_dentro_hueso'], '->', v['despues']['fds_dentro_hueso'],
              '| lengüetas dentro del FDP', v['lenguetas']['dentro_fdp'], '| vértices FDS', v['despues']['vertices_fds'])
    if A.solo_medir: continue
    final, n = splice(leer_txt(mus), open(salida, 'rb').read(), NOMBRES)
    open(f'{W}/final_{k}.glb', 'wb').write(final)
    open(os.path.join(REPO, mus), 'wb').write(base64.b64encode(final))
    print('  escrito', mus, n, 'mallas', len(final), 'bytes de GLB')
