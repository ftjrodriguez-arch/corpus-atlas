"""B3.5b: retináculos extensores del tobillo (superior n1925/n1940 e inferior en Y n1927/n1942) como bandas con grosor por encima de
los tendones del tibial anterior, extensor largo del dedo gordo, extensor largo de los dedos y peroneo tercero. Reproducible:

    python tools/mallas/b35b_retinaculos.py [--blender RUTA] [--trabajo CARPETA] [--rev COMMIT] [--solo-medir]

1. Decodifica a GLB, desde el commit --rev (mallas anteriores a B3.5b), el paquete que lleva los retináculos de cada versión
   (hombre y mujer comparten m2/muscular.txt; alta resolución hr/inferior_loc.txt) y los de huesos, nervios y vainas.
2. Lanza Blender en modo fondo (b35b_retinaculos_blender.py): construye las bandas, mide y exporta con Draco.
3. Sustituye en el paquete original solo las mallas comprimidas de n1925, n1927, n1940 y n1942 (el resto de bytes no cambia) y quita
   sus entradas de data/seam.json (eran de la malla anterior).
Después hay que regenerar data/prep_*.bin (tools/prep/generar.js) y actualizar los tamaños de BG_FILES."""
import argparse, base64, json, os, struct, subprocess, sys

AQUI = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.abspath(os.path.join(AQUI, '..', '..'))
ap = argparse.ArgumentParser()
ap.add_argument('--blender', default='X:/software/Blender 5.2/blender.exe')
ap.add_argument('--trabajo', default='X:/tmp/corpus-v173/FINAL/B3/b35b/trabajo')
ap.add_argument('--rev', default='0df186e', help='commit con las mallas anteriores a B3.5b')
ap.add_argument('--solo-medir', action='store_true')
A = ap.parse_args()
W = os.path.abspath(A.trabajo).replace('\\', '/')
os.makedirs(W + '/src', exist_ok=True)
NOMBRES = ['n1925', 'n1927', 'n1940', 'n1942']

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
            if clave in po['attributes'] and clave in pn['attributes']:
                jo['accessors'][po['attributes'][clave]] = jn['accessors'][pn['attributes'][clave]]
        jo['accessors'][po['indices']] = jn['accessors'][pn['indices']]
        eo['attributes'] = {k: v for k, v in en['attributes'].items() if k in po['attributes']}
    nb = b''
    for i, bv in enumerate(jo['bufferViews']):
        datos = cambios[i] if i in cambios else bo[bv.get('byteOffset', 0):bv.get('byteOffset', 0) + bv['byteLength']]
        nb += b'\0' * ((-len(nb)) % 4)
        bv['byteOffset'] = len(nb); bv['byteLength'] = len(datos); nb += datos
    jo['buffers'][0]['byteLength'] = len(nb + b'\0' * ((-len(nb)) % 4))
    return montar(jo, nb), len(cambios)

# versión: (paquete con los retináculos, otros paquetes: huesos, nervio peroneo profundo y vainas)
VERSIONES = {
    'm':  ('m2/muscular.txt',     ['m2/oseo.txt', 'm2/nervioso_periferico.txt', 'm2/bolsas.txt']),
    'hr': ('hr/inferior_loc.txt', ['hr/inferior_nv.txt']),
}
def a_glb(rel):
    n = W + '/src/' + rel.replace('/', '_').replace('.txt', '.glb')
    open(n, 'wb').write(leer_txt(rel))
    return n

for k, (pq, otros) in VERSIONES.items():
    salida = '-' if A.solo_medir else f'{W}/nuevo_{k}.glb'
    cmd = [A.blender, '-b', '--python', AQUI + '/b35b_retinaculos_blender.py', '--', salida, f'{W}/rep_{k}.json', a_glb(pq)] + [a_glb(h) for h in otros]
    r = subprocess.run(cmd, capture_output=True, text=True, cwd=W)
    if 'B35B_OK' not in r.stdout: sys.exit(f'Blender falló en {k}:\n' + r.stdout[-2500:] + r.stderr[-1500:])
    rep = json.load(open(f'{W}/rep_{k}.json'))
    for sd, v in rep.items():
        for n in NOMBRES:
            if n in v: print(k, sd, n, v[n])
    if A.solo_medir: continue
    final, n = splice(leer_txt(pq), open(salida, 'rb').read(), NOMBRES)
    open(os.path.join(REPO, pq), 'wb').write(base64.b64encode(final))
    print('  escrito', pq, n, 'mallas', len(final), 'bytes de GLB')
if not A.solo_medir:
    ruta = os.path.join(REPO, 'data', 'seam.json'); S = json.load(open(ruta, encoding='utf8')); q = 0
    for f in S.values():
        for n in NOMBRES:
            if n in f: del f[n]; q += 1
    open(ruta, 'w', encoding='utf8').write(json.dumps(S, ensure_ascii=False, separators=(',', ':')))
    print('seam.json: quitadas', q, 'entradas')
