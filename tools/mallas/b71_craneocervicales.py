"""B7.1: ligamentos craneocervicales (x224–x232): transverso del atlas y fascículos longitudinales superior e inferior (ligamento
cruciforme), alares, apical del diente, membrana tectoria y membranas atlantooccipitales anterior y posterior. Reproducible:

    node tools/piezas/exportar_mallas.js "http://localhost:PUERTO/index.html?qa" <carpeta de mallas>
    python tools/mallas/b71_craneocervicales.py --mallas <carpeta de mallas> [--blender RUTA] [--trabajo CARPETA] [--solo-medir]
    python tools/mallas/b71_datos.py        (catálogo, fichas, región y módulo cervical; idempotente)

1. Lanza Blender en modo fondo (b71_craneocervicales_blender.py) con el occipital, el atlas y el axis en reposo: construye las nueve piezas,
   mide (dentro del hueso, malla cerrada) y escribe un JSON.
2. Lleva las piezas a data/nuevos.json (tools/piezas/empaquetar.js, sistema «articular»).
Son comunes al hombre y a la mujer (los huesos del cráneo y del cuello son los mismos) y no tienen versión de alta resolución (ni el occipital,
ni el atlas ni el axis la tienen). Después hay que actualizar el tamaño de data/nuevos.json en BG_FILES y regenerar data/prep_*.bin (tools/prep)."""
import argparse, json, os, subprocess, sys

AQUI = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.abspath(os.path.join(AQUI, '..', '..'))
ap = argparse.ArgumentParser()
ap.add_argument('--blender', default='X:/software/Blender 5.2/blender.exe')
ap.add_argument('--mallas', default='X:/tmp/corpus-v173/FINAL/B7/mallas')
ap.add_argument('--trabajo', default='X:/tmp/corpus-v173/FINAL/B7/trabajo')
ap.add_argument('--solo-medir', action='store_true')
A = ap.parse_args()
W = os.path.abspath(A.trabajo)
os.makedirs(W, exist_ok=True)
sal, inf = os.path.join(W, 'sal.json'), os.path.join(W, 'inf.json')
env = dict(os.environ, CORPUS_MALLAS=A.mallas, PYTHONIOENCODING='utf-8')
r = subprocess.run([A.blender, '-b', '--factory-startup', '--python', os.path.join(AQUI, 'b71_craneocervicales_blender.py'), '--', sal, inf],
                   capture_output=True, text=True, cwd=W, env=env)
if 'B71_OK' not in r.stdout:
    sys.exit('Blender falló:\n' + r.stdout[-2500:] + r.stderr[-1500:])
for k, v in json.load(open(inf)).items():
    print(k, 'vértices', v['vertices'], '| cerrada', v['borde'] == 0 and v['noVariedad'] == 0, '| dentro del hueso', v['dentro_hueso'], '(máx.', v['prof_max_mm'], 'mm)',
          '| caja', v['caja_mm'], 'mm | volumen', v['vol_mm3'], 'mm3')
if not A.solo_medir:
    subprocess.run(['node', os.path.join(REPO, 'tools', 'piezas', 'empaquetar.js'), sal, 'articular', os.path.join(REPO, 'data', 'nuevos.json')], check=True)
