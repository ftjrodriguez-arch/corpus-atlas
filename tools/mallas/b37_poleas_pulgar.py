"""B3.7: poleas del pulgar (A1 x77/x78, oblicua x79/x80 y A2 x81/x82) como anillos alrededor del flexor largo del pulgar.
Antes eran bandas planas (tools/piezas/modelar_poleas_ligamentos.py) que, vistas al flexionar, parecían láminas sueltas. Reproducible:

    node tools/piezas/exportar_mallas.js "http://localhost:PUERTO/index.html?qa" <carpeta de mallas>
    python tools/mallas/b37_poleas_pulgar.py --mallas <carpeta de mallas> [--blender RUTA] [--trabajo CARPETA] [--solo-medir]

1. Lanza Blender en modo fondo (b37_poleas_pulgar_blender.py) con las mallas en reposo (huesos del pulgar y FPL en baja y alta
   resolución): construye los tres anillos de cada lado, mide (dentro del hueso, dentro del FPL, malla cerrada) y escribe un JSON.
2. Lleva las seis piezas a data/nuevos.json (tools/piezas/empaquetar.js, sistema «bolsas», mismo lugar).
Las poleas son comunes al hombre y a la mujer (el pulgar es el mismo) y no tienen versión de alta resolución.
Después hay que actualizar el tamaño de data/nuevos.json en BG_FILES y regenerar data/prep_*.bin si cambian (tools/prep)."""
import argparse, json, os, subprocess, sys

AQUI = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.abspath(os.path.join(AQUI, '..', '..'))
ap = argparse.ArgumentParser()
ap.add_argument('--blender', default='X:/software/Blender 5.2/blender.exe')
ap.add_argument('--mallas', default='X:/tmp/corpus-v173/FINAL/B3/b37/mallas')
ap.add_argument('--trabajo', default='X:/tmp/corpus-v173/FINAL/B3/b37/trabajo')
ap.add_argument('--solo-medir', action='store_true')
A = ap.parse_args()
W = os.path.abspath(A.trabajo)
os.makedirs(W, exist_ok=True)
sal, inf = os.path.join(W, 'sal.json'), os.path.join(W, 'inf.json')
env = dict(os.environ, CORPUS_MALLAS=A.mallas)
r = subprocess.run([A.blender, '-b', '--factory-startup', '--python', os.path.join(AQUI, 'b37_poleas_pulgar_blender.py'), '--', sal, inf],
                   capture_output=True, text=True, cwd=W, env=env)
if 'B37_OK' not in r.stdout:
    sys.exit('Blender falló:\n' + r.stdout[-2500:] + r.stderr[-1500:])
for k, v in json.load(open(inf)).items():
    print(k, 'vértices', v['vertices'], '| dentro del hueso', v['dentro_hueso'], '| mín. al hueso', v['min_hueso_mm'], 'mm',
          '| dentro del FPL (lr/hr)', v['dentro_fpl_lr'], v['dentro_fpl_hr'], '| túnel', v['tunel_mm'], 'mm | largo', v['largo_mm'], 'mm')
if not A.solo_medir:
    subprocess.run(['node', os.path.join(REPO, 'tools', 'piezas', 'empaquetar.js'), sal, 'bolsas', os.path.join(REPO, 'data', 'nuevos.json')], check=True)
