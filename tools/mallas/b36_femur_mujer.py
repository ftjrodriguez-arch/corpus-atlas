"""B3.6: fémur y coxal de la mujer (m2/oseo__f.txt: n152, n267, n153 y n268) rehechos desde los del hombre actuales más la deformación de la pelvis.

Causa: en v27 rebuild_lr_qem.py rehízo las mallas ligeras desde alta resolución y regeneró las versiones femeninas de todas
las capas menos 'oseo' (condición s!='oseo'). Desde entonces la mujer usa el fémur suavizado de v25 (2 a 9 mm distinto del
actual en la rodilla) con los músculos de v27, y el bíceps femoral queda hasta 10-15 mm dentro del fémur ya en reposo.
El hueso del hombre más la deformación exacta que tuvo el de v25 (sacada del par hombre/mujer de v25) lo arregla. El coxal
se rehace también: con solo el fémur nuevo, la cabeza femoral entraba hasta 8,5 mm en el acetábulo de v25.

    python tools/mallas/b36_femur_mujer.py [--blender RUTA] [--trabajo CARPETA] [--rev-v25 0ea4d80] [--rev 0f4514d] [--solo-medir]

--rev: commit con el oseo__f.txt anterior a B3.6 (se sustituyen solo las mallas comprimidas de esas cuatro piezas; el resto de bytes no
cambia). Después: node tools/prep/generar.js (si cambian los pesos) y las pruebas."""
import argparse, base64, json, os, struct, subprocess, sys
AQUI = os.path.dirname(os.path.abspath(__file__)); REPO = os.path.abspath(os.path.join(AQUI, '..', '..'))
ap = argparse.ArgumentParser()
ap.add_argument('--blender', default='X:/software/Blender 5.2/blender.exe')
ap.add_argument('--trabajo', default='X:/tmp/corpus-v173/FINAL/B3/bf_mujer/trabajo')
ap.add_argument('--rev-v25', default='0ea4d80', help='commit v25: oseo.txt y oseo__f.txt con la misma malla')
ap.add_argument('--rev', default='0f4514d', help='commit con el oseo__f.txt y el oseo.txt de partida (B3.6: 0f4514d; B3.6b: 4c6c59f)')
ap.add_argument('--solo-medir', action='store_true')
ap.add_argument('--ids', default='n152,n267,n153,n268', help='piezas (B3.6: fémures y coxales; B3.6b: el resto)')
A = ap.parse_args(); NOMBRES = A.ids.split(','); W = os.path.abspath(A.trabajo).replace('\\', '/'); os.makedirs(W, exist_ok=True)
def leer_txt(rev, rel):
    b = subprocess.run(['git', '-C', REPO, 'show', f'{rev}:{rel}'], capture_output=True, check=True).stdout.strip()
    return base64.b64decode(b + b'=' * ((-len(b)) % 4))
def trocear(d):
    l = struct.unpack('<I', d[12:16])[0]; j = json.loads(d[20:20 + l]); o = 20 + l
    lb = struct.unpack('<I', d[o:o + 4])[0]; return j, d[o + 8:o + 8 + lb]
def montar(j, binario):
    js = json.dumps(j, separators=(',', ':')).encode('utf8'); js += b' ' * ((-len(js)) % 4)
    binario += b'\0' * ((-len(binario)) % 4)
    cab = struct.pack('<III', 0x46546C67, 2, 12 + 8 + len(js) + 8 + len(binario))
    return cab + struct.pack('<II', len(js), 0x4E4F534A) + js + struct.pack('<II', len(binario), 0x004E4942) + binario
def splice(orig, nuevo, nombres):
    jo, bo = trocear(orig); jn, bn = trocear(nuevo); cambios = {}
    for nombre in nombres:
        ino = [i for i, n in enumerate(jo['nodes']) if n.get('name') == nombre]; inn = [i for i, n in enumerate(jn['nodes']) if n.get('name') == nombre]
        assert ino and inn, nombre
        po = jo['meshes'][jo['nodes'][ino[0]]['mesh']]['primitives'][0]; pn = jn['meshes'][jn['nodes'][inn[0]]['mesh']]['primitives'][0]
        eo = po['extensions']['KHR_draco_mesh_compression']; en = pn['extensions']['KHR_draco_mesh_compression']
        assert set(po['attributes']) == set(pn['attributes']), (nombre, po['attributes'], pn['attributes'])
        bvn = jn['bufferViews'][en['bufferView']]
        cambios[eo['bufferView']] = bn[bvn.get('byteOffset', 0):bvn.get('byteOffset', 0) + bvn['byteLength']]
        for clave in po['attributes']: jo['accessors'][po['attributes'][clave]] = jn['accessors'][pn['attributes'][clave]]
        jo['accessors'][po['indices']] = jn['accessors'][pn['indices']]; eo['attributes'] = en['attributes']
    nb = b''
    for i, bv in enumerate(jo['bufferViews']):
        datos = cambios[i] if i in cambios else bo[bv.get('byteOffset', 0):bv.get('byteOffset', 0) + bv['byteLength']]
        nb += b'\0' * ((-len(nb)) % 4); bv['byteOffset'] = len(nb); bv['byteLength'] = len(datos); nb += datos
    jo['buffers'][0]['byteLength'] = len(nb + b'\0' * ((-len(nb)) % 4))
    return montar(jo, nb), len(cambios)
def a_glb(rev, rel, nombre):
    n = f'{W}/{nombre}.glb'; open(n, 'wb').write(leer_txt(rev, rel)); return n
g_m25 = a_glb(A.rev_v25, 'm2/oseo.txt', 'oseo_v25'); g_f25 = a_glb(A.rev_v25, 'm2/oseo__f.txt', 'oseo_f_v25')
g_act = a_glb(A.rev, 'm2/oseo.txt', 'oseo_actual'); orig_f = leer_txt(A.rev, 'm2/oseo__f.txt')
def malla(d, nombre):
    j, b = trocear(d); n = [x for x in j['nodes'] if x.get('name') == nombre][0]
    bv = j['bufferViews'][j['meshes'][n['mesh']]['primitives'][0]['extensions']['KHR_draco_mesh_compression']['bufferView']]
    return b[bv.get('byteOffset', 0):bv.get('byteOffset', 0) + bv['byteLength']]
f25 = leer_txt(A.rev_v25, 'm2/oseo__f.txt')
for nm in NOMBRES: assert malla(orig_f, nm) == malla(f25, nm), f'{nm}: en oseo__f.txt ya no es la malla de v25; revisar antes de sustituir'
salida = '-' if A.solo_medir else f'{W}/femur_mujer.glb'
r = subprocess.run([A.blender, '-b', '--python', AQUI + '/b36_femur_mujer_blender.py', '--', g_m25, g_f25, g_act, salida, f'{W}/informe.json', A.ids],
                   capture_output=True, text=True, cwd=W)
if 'B36_OK' not in r.stdout: sys.exit('Blender falló:\n' + r.stdout[-2500:] + r.stderr[-1500:])
print(json.dumps(json.load(open(f'{W}/informe.json')), ensure_ascii=False))
if not A.solo_medir:
    final, n = splice(orig_f, open(salida, 'rb').read(), NOMBRES)
    open(os.path.join(REPO, 'm2/oseo__f.txt'), 'wb').write(base64.b64encode(final))
    print('escrito m2/oseo__f.txt', n, 'mallas,', len(final), 'bytes de GLB (antes', len(orig_f), ')')
