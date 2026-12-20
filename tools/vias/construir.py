#!/usr/bin/env python3
"""Vías nerviosas con cortes por niveles (B11.3): construye data/vias.glb y data/vias.json con Blender, sin primitivas.

Uso (desde la raíz del repositorio):
  "X:/software/Blender 5.2/blender.exe" -b -P tools/vias/construir.py -- data

Entradas (en tools/vias/, las escribe medir.js midiendo las mallas del atlas):
  anclas.json               centros, puntos de la corteza, centro-líneas de nervios y tractos, y posición de los tractos medulares en C1 (mm)
  cortes_capsula_bruto.json por cada altura (cada 2 mm) y cada 2 mm hacia delante: borde lateral del tálamo/caudado y borde medial del lenticular

Forma: cada haz es un tubo barrido (spline de Catmull-Rom, sección de 14 lados, marcos transportados en paralelo, tapas) cuyo recorrido pasa por
los puntos medidos en las mallas reales (pirámides, base del pedúnculo, lemnisco, cintilla óptica, etc.). El grosor de un núcleo de relevo es un
engrosamiento del propio tubo. La cápsula interna es una lámina (rama anterior, rodilla, rama posterior) hecha con la frontera medida entre el
tálamo/caudado y el lenticular. Los tractos de la médula NO se rehacen: se usan los m5–m36 de data/medula.glb.
Cada vértice de un tubo lleva en UV0 (parámetro a lo largo de su rama en el sentido de la conducción, índice de rama): el programa los usa para
apagar «lo que queda más allá de la lesión» y para la partícula animada.
Sistema: atlas (x, y, z) en mm; x < 0 = lado derecho del paciente. Blender (X, Y, Z) = (x, −z, y) en metros; el exportador glTF devuelve el atlas."""
import json, math, os, sys
import bpy
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from rutas import *
from trazo import trazar

# ───────── geometría ─────────
def sub(a, b): return [a[i] - b[i] for i in range(3)]
def cross(a, b): return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
def nrm(a):
    n = math.sqrt(sum(x * x for x in a)) or 1; return [x / n for x in a]
NL = 14


def tubo(ramas, V, T, U):
    """añade los tubos de una pieza: ramas = lista de polilíneas; U[i] = (parámetro, índice de rama)"""
    info = []
    for bi, P in enumerate(ramas):
        S, med, _ok = trazar(P); n = len(S)
        L = [0.0]
        for i in range(1, n): L.append(L[-1] + math.dist(S[i][:3], S[i - 1][:3]))
        tot = L[-1]
        t0 = nrm(sub(S[1], S[0])); ref = [0, 0, 1] if abs(t0[2]) < .9 else [1, 0, 0]
        u = nrm(cross(t0, ref)); v = cross(t0, u)
        base = len(V)
        for i in range(n):
            tg = nrm(sub(S[min(i + 1, n - 1)], S[max(i - 1, 0)]))
            u = nrm(cross(v, tg)); v = nrm(cross(tg, u)) if False else cross(tg, u)
            for k in range(NL):
                a = 2 * math.pi * k / NL; r = S[i][3]
                V.append([S[i][0] + r * (math.cos(a) * u[0] + math.sin(a) * v[0]), S[i][1] + r * (math.cos(a) * u[1] + math.sin(a) * v[1]), S[i][2] + r * (math.cos(a) * u[2] + math.sin(a) * v[2])])
                U.append((L[i] / tot, bi))
        for i in range(n - 1):
            for k in range(NL):
                a, b = base + i * NL + k, base + i * NL + (k + 1) % NL
                T.append((a, b, b + NL)); T.append((a, b + NL, a + NL))
        for end in (0, n - 1):  # tapa en cúpula (dos anillos y un vértice) para que el extremo no acabe en punta
            fw = end == n - 1; ctr = S[end][:3]; r0 = S[end][3]
            tg = nrm(sub(S[min(end + 1, n - 1)], S[max(end - 1, 0)])); sal = tg if fw else [-x for x in tg]
            prev = [base + end * NL + k for k in range(NL)]
            for f, h in ((0.82, 0.42), (0.5, 0.78)):
                cur = []
                for k in range(NL):
                    q = V[base + end * NL + k]
                    V.append([ctr[m] + (q[m] - ctr[m]) * f + sal[m] * r0 * h for m in range(3)]); U.append((end / max(n - 1, 1), bi)); cur.append(len(V) - 1)
                for k in range(NL):
                    a, b2, a2, b3 = prev[k], prev[(k + 1) % NL], cur[k], cur[(k + 1) % NL]
                    if fw: T.append((a, b2, b3)); T.append((a, b3, a2))
                    else: T.append((a, b3, b2)); T.append((a, a2, b3))
                prev = cur
            ci = len(V); V.append([ctr[m] + sal[m] * r0 for m in range(3)]); U.append((end / max(n - 1, 1), bi))
            for k in range(NL):
                T.append((ci, prev[k], prev[(k + 1) % NL]) if fw else (ci, prev[(k + 1) % NL], prev[k]))
        info.append({'puntos': [[round(q[0], 2), round(q[1], 2), round(q[2], 2)] for q in S[::3]] + ([[round(S[-1][0], 2), round(S[-1][1], 2), round(S[-1][2], 2)]] if (n - 1) % 3 else []), 'long': round(tot, 1),
                     'giro': round(med['radio_giro'], 2), 'rloc': round(med['r_local'], 2), 'autodist': round(med['autodist'], 2), 'desv': round(med['dev'], 2), 'sigma': med['sigma']})
    return info


def capsula(d):
    """lámina de 4 mm de espesor siguiendo la frontera tálamo/caudado–lenticular; filas = alturas, columnas = z"""
    V, T = [], []
    ys = [y for y in CAPY]; NZ = 25
    ZR = {y: (min(r[0] for r in CAPB[str(y)]), max(r[0] for r in CAPB[str(y)])) for y in ys}
    def zrow(y): return [ZR[y][0] + (ZR[y][1] - ZR[y][0]) * j / (NZ - 1) for j in range(NZ)]
    def pt(y, z, off):
        x = capxs(y, z); x2, x1 = capxs(y, z + 1.5), capxs(y, z - 1.5); tz = 3.0; nx, nz = tz, -(x2 - x1); nl = math.hypot(nx, nz) or 1; nx, nz = nx / nl, nz / nl
        return [x + nx * off, y, z + nz * off]
    for off in (-2.0, 2.0):
        for y in ys:
            for z in zrow(y): V.append(pt(y, z, off))
    nz_, ny_ = NZ, len(ys); h = ny_ * nz_
    for s, flip in ((0, 1), (h, -1)):
        for i in range(ny_ - 1):
            for j in range(nz_ - 1):
                a, b, c2, e = s + i * nz_ + j, s + i * nz_ + j + 1, s + (i + 1) * nz_ + j + 1, s + (i + 1) * nz_ + j
                T += [(a, b, c2), (a, c2, e)] if flip == 1 else [(a, c2, b), (a, e, c2)]
    for i in range(ny_ - 1):  # bordes (z mínimo y máximo)
        for j in (0, nz_ - 1):
            a, b, a2, b2 = i * nz_ + j, (i + 1) * nz_ + j, h + i * nz_ + j, h + (i + 1) * nz_ + j
            T += [(a, b, b2), (a, b2, a2)] if j == 0 else [(a, b2, b), (a, a2, b2)]
    for j in range(nz_ - 1):  # tapas (y mínimo y máximo)
        for i in (0, ny_ - 1):
            a, b, a2, b2 = i * nz_ + j, i * nz_ + j + 1, h + i * nz_ + j, h + i * nz_ + j + 1
            T += [(a, a2, b2), (a, b2, b)] if i == 0 else [(a, b2, a2), (a, b, b2)]
    if d == 'I': V = [[-p[0], p[1], p[2]] for p in V]; T = [(a, c2, b) for a, b, c2 in T]
    return V, T


# ───────── escena ─────────
bpy.ops.wm.read_factory_settings(use_empty=True)
piezas, vias, n = [], {}, 0
def objeto(id_, V, T, U=None):
    me = bpy.data.meshes.new(id_)
    me.from_pydata([(p[0] / 1000, -p[2] / 1000, p[1] / 1000) for p in V], [], [tuple(f) for f in T])
    if U:
        uv = me.uv_layers.new(name='UVMap'); cal = [(U[l.vertex_index][0], U[l.vertex_index][1] / 10 + .05) for l in me.loops]
        for i, l in enumerate(me.loops): uv.data[i].uv = cal[i]
    me.update(); ob = bpy.data.objects.new(id_, me); bpy.context.collection.objects.link(ob); return ob

NOMV = {  # clave: (es, en, la, color, sentido, espinal)
    'cs': ('Vía corticoespinal (piramidal)', 'Corticospinal (pyramidal) pathway', 'Tractus corticospinalis', '#f59e0b'),
    'dcml': ('Columna dorsal – lemnisco medial', 'Dorsal column – medial lemniscus', 'Lemniscus medialis', '#3b82f6'),
    'stt': ('Vía espinotalámica', 'Spinothalamic pathway', 'Tractus spinothalamicus', '#a855f7'),
    'vis': ('Vía visual', 'Visual pathway', 'Via optica', '#22d3ee'),
    'aud': ('Vía auditiva', 'Auditory pathway', 'Via auditoria', '#f472b6'),
    'cer-eca': ('Vía espinocerebelosa anterior', 'Anterior spinocerebellar pathway', 'Tractus spinocerebellaris anterior', '#4ade80'),
    'cer-ecp': ('Vía espinocerebelosa posterior', 'Posterior spinocerebellar pathway', 'Tractus spinocerebellaris posterior', '#22c55e'),
    'cer-cpc': ('Vía corticopontocerebelosa', 'Corticopontocerebellar pathway', 'Tractus corticopontocerebellaris', '#2dd4bf'),
}
# tractos medulares que continúan cada vía: clave de medula.json con su lado (i/d) para el origen D; el origen I los espeja
ESP = {'cs': (['n3429:i', 'n3434:d'], 'despues'), 'dcml': (['n3421:d', 'n3422:d'], 'antes'), 'stt': (['n3436:i', 'n3435:i'], 'antes'),
       'cer-eca': (['n3439:i', 'n3439:d'], 'antes'), 'cer-ecp': (['n3438:d'], 'antes'), 'vis': ([], None), 'aud': ([], None), 'cer-cpc': ([], None)}
for k, ramas in RAMAS.items():
    for d in ('D', 'I'):
        n += 1; id_ = f'v{n}'
        R2 = [lado(r, d) for r in ramas.values()]
        V, T, U = [], [], []
        info = tubo(R2, V, T, U)
        objeto(id_, V, T, U)
        e = NOMV[k]
        piezas.append({'id': id_, 'via': k, 'lado': d, 'es': e[0] + (' (origen derecho)' if d == 'D' else ' (origen izquierdo)'), 'en': e[1] + (' (right origin)' if d == 'D' else ' (left origin)'), 'la': e[2],
                       'color': e[3], 'ramas': [{'nombre': nm, **inf} for nm, inf in zip(ramas.keys(), info)]})
for d in ('D', 'I'):
    n += 1; V, T = capsula(d); objeto(f'v{n}', V, T)
    piezas.append({'id': f'v{n}', 'via': 'capsula', 'lado': d, 'es': 'Cápsula interna' + (' (derecha)' if d == 'D' else ' (izquierda)'), 'en': 'Internal capsule' + (' (right)' if d == 'D' else ' (left)'), 'la': 'Capsula interna', 'color': '#94a3b8', 'ramas': []})
datos = {'_doc': 'Vías nerviosas (tools/vias/construir.py). piezas: ids v… del catálogo; ramas: recorrido (mm) en el sentido de la conducción; rotulos por vía; espinal: tractos de data/medula.json que continúan la vía.',
         'piezas': piezas, 'espinal': {k: {'claves': v[0], 'orden': v[1]} for k, v in ESP.items()},
         'rotulos': {k: [[a, b, [round(q, 1) for q in p]] for a, b, p in v] for k, v in RUT.items()}}
os.makedirs(SAL, exist_ok=True)
bpy.ops.object.select_all(action='SELECT')
bpy.ops.export_scene.gltf(filepath=os.path.join(SAL, 'vias.glb'), export_format='GLB', export_yup=True, export_apply=False, export_materials='NONE', export_normals=False,
                          export_draco_mesh_compression_enable=True, export_draco_mesh_compression_level=6, export_draco_position_quantization=14, export_texcoords=True, export_draco_texcoord_quantization=12)
json.dump(datos, open(os.path.join(SAL, 'vias.json'), 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
print('listo', len(piezas), 'piezas', os.path.getsize(os.path.join(SAL, 'vias.glb')), 'bytes')
