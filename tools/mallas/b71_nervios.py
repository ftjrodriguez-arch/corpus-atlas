"""B7.1 n.º 5: nervios que faltan en el cuerpo de hombre (frénico, laríngeos, plexos cervical, lumbar y sacro). Reproducible:

    node tools/mallas/b71_nervios_exportar.js "http://localhost:PUERTO/index.html?qa" <carpeta de mallas>   (mallas en reposo, hombre)
    python tools/mallas/b71_nervios.py [--solo frenico,laringeos,...] [--vistas] [--empaquetar]
    python tools/mallas/b71_nervios_datos.py        (catálogo, fichas es/en, región; idempotente)

Cada nervio es una curva que pasa por puntos de paso sacados de las propias mallas (superficies de músculos, vasos y huesos); Blender
(b71_nervios_blender.py) la relaja para que no atraviese nada y construye el tubo de grosor variable. Después se lleva a data/nuevos.json
(sistema «nervioso_periferico», tools/piezas/empaquetar.js). Los lados: derecho = x negativo (ids pares), izquierdo = x positivo (ids impares).
Las piezas son solo del hombre (MALE_NEW): la mujer no las tiene en su catálogo, pero tampoco las usa (cuerpo de mujer: sin estos nervios)."""
import argparse, json, os, subprocess, sys
import numpy as np

AQUI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, AQUI)
REPO = os.path.abspath(os.path.join(AQUI, '..', '..'))
ap = argparse.ArgumentParser()
ap.add_argument('--blender', default='X:/software/Blender 5.2/blender.exe')
ap.add_argument('--trabajo', default='X:/tmp/corpus-v173/FINAL/B7/nervios/trabajo')
ap.add_argument('--solo', default='')
ap.add_argument('--vistas', default='')
ap.add_argument('--empaquetar', action='store_true')
A = ap.parse_args()
W = A.trabajo
os.makedirs(W, exist_ok=True)
import b71_nervios_lib as L
from b71_nervios_defs import construir

TUB, PIEZAS = construir()
solo = [s for s in A.solo.split(',') if s]
if solo:
    TUB = [t for t in TUB if t['grupo'] in solo]
ent = {'mallas': L.M, 'tubos': TUB, 'excluir': ['n3592']}
json.dump(ent, open(os.path.join(W, 'entrada.json'), 'w'))
sal = os.path.join(W, 'salida.json')
cmd = [A.blender, '-b', '--factory-startup', '--python', os.path.join(AQUI, 'b71_nervios_blender.py'), '--', os.path.join(W, 'entrada.json'), sal]
if A.vistas:
    cmd.append(A.vistas)
r = subprocess.run(cmd, capture_output=True, text=True, cwd=W, env=dict(os.environ, PYTHONIOENCODING='utf-8'))
if 'B71N_OK' not in r.stdout:
    sys.exit('Blender falló:\n' + r.stdout[-3000:] + r.stderr[-1500:])
open(os.path.join(W, 'blender.log'), 'w', encoding='utf-8').write(r.stdout)
print(r.stdout[-1800:])
S = json.load(open(sal))
# une los tubos de una misma pieza y escribe las piezas (metros) y el informe
piezas = {}
for t in TUB:
    d = S['tubos'][t['id']]
    P = piezas.setdefault(t['pieza'], {'p': [], 'i': []})
    n0 = len(P['p']) // 3
    P['p'] += d['p']; P['i'] += [k + n0 for k in d['i']]
json.dump(piezas, open(os.path.join(W, 'piezas.json'), 'w'))
json.dump(S['medidas'], open(os.path.join(W, 'medidas.json'), 'w'), ensure_ascii=False, indent=1)
if A.empaquetar:
    subprocess.run(['node', os.path.join(REPO, 'tools', 'piezas', 'empaquetar.js'), os.path.join(W, 'piezas.json'), 'nervioso_periferico',
                    os.path.join(REPO, 'data', 'nuevos.json')], check=True)
