"""B7.1 n.º 5 (Blender, modo fondo): sondas sobre las mallas en reposo. Uso:
  blender -b --factory-startup --python tools/mallas/b71_nervios_sonda.py -- sondas.json
sondas.json = {rayos:[{malla, puntos:[[x,y,z]…], dir:[dx,dy,dz]}], dist:[{malla, puntos:[[x,y,z]…]}], eje:{id:json de salida, ...}}
Devuelve por consola, para cada rayo, las y de corte con la malla y, para cada punto, la distancia a su superficie (mm)."""
import sys, json, os
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
M = os.environ.get('NERV_MALLAS', 'X:/tmp/corpus-v173/FINAL/B7/nervios/mallas')
IDX = json.load(open(os.path.join(M, 'm_lr.json'), encoding='utf-8')); BIN = np.fromfile(os.path.join(M, 'm_lr.bin'), dtype=np.uint8); POR = {d['id']: d for d in IDX}
def malla(i):
    d = POR[i]; o = d['o']
    V = np.frombuffer(BIN[o:o + d['n'] * 12].tobytes(), dtype=np.float32).reshape(-1, 3).astype(float)
    F = np.frombuffer(BIN[o + d['n'] * 12:o + d['n'] * 12 + d['t'] * 12].tobytes(), dtype=np.uint32).reshape(-1, 3).astype(int)
    return V, F
def bvh(i):
    V, F = malla(i); return BVHTree.FromPolygons([Vector(v) for v in V.tolist()], F.tolist(), epsilon=0.0)
Q = json.load(open(sys.argv[sys.argv.index('--') + 1], encoding='utf-8'))
for r in Q.get('rayos', []):
    b = bvh(r['malla']); d = Vector(r.get('dir', [0, -1, 0]))
    for p in r['puntos']:
        o = Vector(p) - d * 0.2; cs = []
        for _ in range(20):
            h = b.ray_cast(o, d)
            if h[0] is None: break
            cs.append([round(c, 4) for c in h[0]]); o = h[0] + d * 1e-6
        print('RAYO', r['malla'], p, cs)
for r in Q.get('dist', []):
    b = bvh(r['malla'])
    for p in r['puntos']:
        h = b.find_nearest(Vector(p)); print('DIST', r['malla'], p, round(h[3] * 1000, 2), [round(c, 4) for c in h[0]])
print('SONDA_OK')
