"""B3.8: la deformación de la pelvis de la mujer (tools/pelvis_warp.py) deja de tocar el miembro superior y la cadera.

Problema 1, codo: pelvis_warp.py llega hasta el codo, la mano y el antebrazo (peso que cae a 0 a 9 cm de la caja pélvica) y los deforma
de forma no rígida (cúbito hasta 3,6-4,7 mm, húmero 2,6-3,1 mm, ramas del nervio cubital hasta 13 mm), mientras los centros de giro
son los del hombre: húmero y cúbito se tocan 2,4 mm con el codo a 82°.
Problema 2, cadera: la deformación no es rígida en la articulación (cabeza femoral comprimida: valores singulares de su jacobiano
1,01 / 0,96 / 0,87; acetábulo 1,05 / 0,99 / 0,94). La cabeza deja de ser esférica y de casar con el acetábulo al girar: entra hasta 4-5 mm
a 90-120° de flexión. El centro de giro sí coincide con el centro de la cabeza (0,6 mm): no se arregla moviendo el pivote.

Corrección (en las mallas): en cada m2/<capa>__f.txt de data/fem.json (ovr)
- se quitan las piezas del miembro superior (más de la mitad de los vértices con |x| > --xbrazo, o > 0,16 por encima de 1,05 m): la mujer usa las del hombre, como ya hace en alta resolución;
- las piezas con algún vértice a menos de --r1 del centro de la cadera (data/rig.json hip_R / hip_L) pasan a
  hombre + (mujer - hombre) * k(r), k = 0 hasta --r0 y smoothstep hasta 1 en --r1 (parte Blender: b38_warp_mujer_blender.py).
- en la piel de la mujer (m2/piel_f.txt, malla propia), las piezas del miembro superior vuelven a la piel del hombre donde llega
  la deformación (b38_piel_mujer_blender.py).
El hombre no cambia. Después: node tools/prep/generar.js URL f y node tools/prep/comprobar.js URL.

    python tools/mallas/b38_warp_mujer.py [--blender RUTA] [--trabajo CARPETA] [--rev HEAD] [--r0 0.035] [--r1 0.055] [--xbrazo 0.186] [--solo-medir]

Órdenes usadas en B3.8 (los archivos de partida se leen del commit --rev; la escritura byte a byte depende de Blender 5.2 y de su
codificador Draco):
  1) miembro superior y piel:  python tools/mallas/b38_warp_mujer.py --rev 5599534 --r0 0 --r1 0
  2) cadera (--rev f7e0a35 --piel 0 --r0 0.033 --r1 0.075): PROBADO Y NO APLICADO. Deja la articulación como la del hombre (cabeza
     dentro del acetábulo a 90° 4,1 -> 0,1 mm; ángulo subpúbico igual), pero al recodificar con el exportador de Blender cambian el
     número y el orden de los vértices de las partes blandas y se pierden los datos por índice de la app (costuras de data/seam.json
     en m2/muscular__f y tendones de data/tendones.json en 46 músculos). Antes de aplicarlo hay que hornear esas correcciones en la
     malla y codificar con draco_puente.py (ver X:/tmp/corpus-v173/FINAL/B3/ESTADO_B38.md).
     Aplicada en B3.8b con b38b_cadera_mujer.py (sin Blender, conserva costuras y tendones)."""
import argparse, base64, json, os, struct, subprocess, sys
AQUI = os.path.dirname(os.path.abspath(__file__)); REPO = os.path.abspath(os.path.join(AQUI, '..', '..'))
ap = argparse.ArgumentParser()
ap.add_argument('--blender', default='X:/software/Blender 5.2/blender.exe')
ap.add_argument('--trabajo', default='X:/tmp/corpus-v173/FINAL/B3/b38/trabajo')
ap.add_argument('--rev', default='5599534', help='commit con los m2/*.txt de partida')
ap.add_argument('--rev-v25', default='0ea4d80', help='commit v25 (par hombre/mujer de los huesos con el mismo orden de vértices)')
ap.add_argument('--r0', type=float, default=0.035); ap.add_argument('--r1', type=float, default=0.055)
ap.add_argument('--xbrazo', type=float, default=0.186, help='|x| a partir del cual un vértice es del brazo (ver brazo() en la parte Blender)')
ap.add_argument('--capas', default='', help='solo estas capas (por defecto, todas las de fem.json ovr; - = ninguna, solo la piel)')
ap.add_argument('--solo-medir', action='store_true')
ap.add_argument('--piel', type=int, default=1, help='1: también la piel de la mujer (m2/piel_f.txt) en el miembro superior')
ap.add_argument("--franja", type=float, default=0.05, help="franja de transición de la piel (m) desde las costuras con las piezas que no cambian")
A = ap.parse_args(); W = os.path.abspath(A.trabajo).replace('\\', '/'); os.makedirs(W, exist_ok=True)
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
def reempaquetar(jo, bo, cambios):
    nb = b''
    for i, bv in enumerate(jo['bufferViews']):
        datos = cambios[i] if i in cambios else bo[bv.get('byteOffset', 0):bv.get('byteOffset', 0) + bv['byteLength']]
        nb += b'\0' * ((-len(nb)) % 4); bv['byteOffset'] = len(nb); bv['byteLength'] = len(datos); nb += datos
    jo['buffers'][0]['byteLength'] = len(nb + b'\0' * ((-len(nb)) % 4))
    return montar(jo, nb)
def splice(orig, nuevo, nombres):
    """Sustituye las mallas comprimidas de esas piezas (igual que b36_femur_mujer.py)."""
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
    return reempaquetar(jo, bo, cambios)
def quitar(orig, nombres):
    """Quita esas piezas (nodo, malla, accesores y datos) y compacta el GLB."""
    j, b = trocear(orig); Q = set(nombres)
    assert all(not n.get('children') for n in j['nodes']), 'nodos con hijos: no previsto'
    keep = [i for i, n in enumerate(j['nodes']) if n.get('name') not in Q]; assert len(j['nodes']) - len(keep) == len(Q), 'faltan piezas'
    nmap = {o: i for i, o in enumerate(keep)}; nodes = [j['nodes'][i] for i in keep]
    for s in j['scenes']: s['nodes'] = [nmap[i] for i in s['nodes'] if i in nmap]
    mk = sorted({n['mesh'] for n in nodes if 'mesh' in n}); mmap = {o: i for i, o in enumerate(mk)}
    for n in nodes:
        if 'mesh' in n: n['mesh'] = mmap[n['mesh']]
    meshes = [j['meshes'][i] for i in mk]; ak = set(); bk = set()
    for me in meshes:
        for p in me['primitives']:
            ak.update(p['attributes'].values()); ak.add(p['indices']); bk.add(p['extensions']['KHR_draco_mesh_compression']['bufferView'])
    for i in ak:
        if 'bufferView' in j['accessors'][i]: bk.add(j['accessors'][i]['bufferView'])
    ak = sorted(ak); bk = sorted(bk); amap = {o: i for i, o in enumerate(ak)}; bmap = {o: i for i, o in enumerate(bk)}
    acc = [j['accessors'][i] for i in ak]
    for x in acc:
        if 'bufferView' in x: x['bufferView'] = bmap[x['bufferView']]
    for me in meshes:
        for p in me['primitives']:
            p['attributes'] = {k: amap[v] for k, v in p['attributes'].items()}; p['indices'] = amap[p['indices']]
            e = p['extensions']['KHR_draco_mesh_compression']; e['bufferView'] = bmap[e['bufferView']]
    datos = {}
    for o in bk:
        bv = j['bufferViews'][o]; datos[bmap[o]] = b[bv.get('byteOffset', 0):bv.get('byteOffset', 0) + bv['byteLength']]
    j['nodes'] = nodes; j['meshes'] = meshes; j['accessors'] = acc; j['bufferViews'] = [dict(j['bufferViews'][o]) for o in bk]
    return reempaquetar(j, b'', datos)
rig = json.load(open(os.path.join(REPO, 'data/rig.json'), encoding='utf8'))
hc = rig['hip_R']; assert abs(rig['hip_L'][0] + hc[0]) < 1e-6 and rig['hip_L'][1:] == hc[1:], 'caderas no simétricas'
capas = [] if A.capas == '-' else A.capas.split(',') if A.capas else json.load(open(os.path.join(REPO, 'data/fem.json'), encoding='utf8'))['ovr']
total = {}
for capa in capas:
    om = leer_txt(A.rev, f'm2/{capa}.txt'); of = leer_txt(A.rev, f'm2/{capa}__f.txt')
    gm, gf = f'{W}/{capa}_m.glb', f'{W}/{capa}_f.glb'; open(gm, 'wb').write(om); open(gf, 'wb').write(of)
    sal = '-' if A.solo_medir else f'{W}/{capa}_nuevo.glb'; inf = f'{W}/{capa}_informe.json'
    if os.path.exists(sal): os.remove(sal)
    extra = []
    if True:  # el par v25 de los huesos: para fémur y coxal (orden distinto) y para las piezas solo de la mujer
        for nom, rel in (('oseo_v25', 'm2/oseo.txt'), ('oseo_f_v25', 'm2/oseo__f.txt')):
            open(f'{W}/{nom}.glb', 'wb').write(leer_txt(A.rev_v25, rel)); extra.append(f'{W}/{nom}.glb')
    r = subprocess.run([A.blender, '-b', '--python', AQUI + '/b38_warp_mujer_blender.py', '--', gm, gf, sal, inf, *map(str, hc), str(A.r0), str(A.r1), str(A.xbrazo), *extra],
                       capture_output=True, text=True, cwd=W)
    if 'B38_OK' not in r.stdout: sys.exit(f'{capa}: Blender falló:\n' + r.stdout[-2500:] + r.stderr[-1500:])
    rep = json.load(open(inf, encoding='utf8')); total[capa] = rep
    print(capa, 'quitar', len(rep['quitar']), 'cadera', len(rep['modificadas']), 'sin cambio', rep['sin_cambio'])
    if A.solo_medir: continue
    nuevo = of
    if rep['modificadas']: nuevo = splice(nuevo, open(sal, 'rb').read(), rep['modificadas'])
    if rep['quitar']: nuevo = quitar(nuevo, rep['quitar'])
    if nuevo != of:
        open(os.path.join(REPO, f'm2/{capa}__f.txt'), 'wb').write(base64.b64encode(nuevo))
        print('  escrito', f'm2/{capa}__f.txt', len(of), '->', len(nuevo), 'bytes de GLB')
if A.piel:  # piel de la mujer: sistema propio (piel_f.txt), solo el miembro superior
    om = leer_txt(A.rev, 'm2/piel.txt'); of = leer_txt(A.rev, 'm2/piel_f.txt')
    gm, gf = f'{W}/piel_m.glb', f'{W}/piel_f.glb'; open(gm, 'wb').write(om); open(gf, 'wb').write(of)
    sal = '-' if A.solo_medir else f'{W}/piel_nuevo.glb'; inf = f'{W}/piel_informe.json'
    r = subprocess.run([A.blender, '-b', '--python', AQUI + '/b38_piel_mujer_blender.py', '--', gm, gf, sal, inf, str(A.xbrazo), str(A.franja)], capture_output=True, text=True, cwd=W)
    if 'B38_OK' not in r.stdout: sys.exit('piel: Blender falló:\n' + r.stdout[-2500:] + r.stderr[-1500:])
    rep = json.load(open(inf, encoding='utf8')); total['piel_f'] = rep; print('piel_f', len(rep['modificadas']), 'piezas del brazo vuelven a la piel del hombre junto al codo')
    if not A.solo_medir and rep['modificadas']:
        nuevo = splice(of, open(sal, 'rb').read(), rep['modificadas'])
        open(os.path.join(REPO, 'm2/piel_f.txt'), 'wb').write(base64.b64encode(nuevo)); print('  escrito m2/piel_f.txt', len(of), '->', len(nuevo))
json.dump(total, open(f'{W}/informe_total.json', 'w', encoding='utf8'), ensure_ascii=False, indent=1)
