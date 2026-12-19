#!/usr/bin/env python3
"""Polígono de Willis (B11.9): cierra el círculo arterial. Construye data/willis.glb con Blender, sin primitivas.

Uso (desde la raíz del repositorio):
  "X:/software/Blender 5.2/blender.exe" -b -P tools/willis/construir.py -- data

Medición previa (en la app, mallas de Z-Anatomy): la comunicante anterior n2314 (tubo de 8 mm, y 1609-1611) queda a 6 mm de las dos cerebrales
anteriores (sus extremos abiertos están en y 1619, z 30) y la comunicante posterior n2315/n2316 deja 1,2 mm hasta la carótida interna.
Aquí se rehacen esas tres piezas como tubos que salen de anillos de sección (lazos unidos por caras, con bmesh) y entran unos 0,9 mm en la
pared de las arterias vecinas, con los mismos ids del catálogo. No quita nada del resto del círculo (carótidas, cerebrales, basilar).
Coordenadas: Blender (X, Y, Z) = (x, −z, y) del atlas (en m); el exportador glTF (Y arriba) devuelve (x, y, z) del atlas."""
import json, math, os, sys
import bpy, bmesh
from mathutils import Vector

RAIZ = os.path.dirname(os.path.abspath(__file__))
SAL = (sys.argv[sys.argv.index('--') + 1] if '--' in sys.argv else 'data')
B = json.load(open(os.path.join(RAIZ, 'base.json')))
LADOS = 8  # igual que el resto de las arterias de la zona


def atlas_a_blender(p):
    return Vector((p[0] / 1000.0, -p[2] / 1000.0, p[1] / 1000.0))


def espejo(p):
    return (-p[0], p[1], p[2])


def base_perp(t):
    """Dos ejes perpendiculares a la tangente t (en coordenadas del atlas)."""
    t = Vector(t).normalized()
    a = Vector((0, 1, 0)) if abs(t.y) < 0.9 else Vector((1, 0, 0))
    u = t.cross(a).normalized()
    v = t.cross(u).normalized()
    return u, v


def tubo(nombre, puntos, radios):
    """Tubo cerrado por los centros `puntos` (mm, atlas) con radios `radios`; los anillos son perpendiculares al recorrido."""
    me = bpy.data.meshes.new(nombre)
    bm = bmesh.new()
    anillos = []
    n = len(puntos)
    for i, c in enumerate(puntos):
        a = Vector(puntos[max(i - 1, 0)]); b = Vector(puntos[min(i + 1, n - 1)])
        u, v = base_perp(b - a)
        ring = []
        for k in range(LADOS):
            ang = 2 * math.pi * k / LADOS
            q = Vector(c) + (u * math.cos(ang) + v * math.sin(ang)) * radios[i]
            ring.append(bm.verts.new(atlas_a_blender((q.x, q.y, q.z))))
        anillos.append(ring)
    for i in range(n - 1):
        for k in range(LADOS):
            bm.faces.new((anillos[i][k], anillos[i][(k + 1) % LADOS], anillos[i + 1][(k + 1) % LADOS], anillos[i + 1][k]))
    bm.faces.new(anillos[0][::-1])
    bm.faces.new(anillos[-1])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(me); bm.free()
    ob = bpy.data.objects.new(nombre, me)
    bpy.context.scene.collection.objects.link(ob)
    return ob, len(me.vertices), len(me.polygons)


bpy.ops.wm.read_factory_settings(use_empty=True)
ae = B['aca_extremo']; d = Vector(ae['dir']).normalized()
# comunicante anterior: del interior del extremo de la A. cerebral anterior derecha al de la izquierda, con un arco de 0,8 mm hacia arriba
pd = Vector(ae['c']) - d * 0.9
pi = Vector(espejo(ae['c'])) - Vector((-d.x, d.y, d.z)) * 0.9
cur = []
for t in [i / 6 for i in range(7)]:
    p = pd.lerp(pi, t)
    p.y += 0.8 * 4 * t * (1 - t)
    cur.append((p.x, p.y, p.z))
out = [tubo('n2314', cur, [0.85] * len(cur))]
# comunicantes posteriores: de la cerebral posterior hasta 0,9 mm dentro de la carótida interna (terminal)
pc = B['pcom_inicio']; ct = B['cic_terminal']
dd = (Vector(pc['c']) - Vector(ct['c'])).normalized()
fin = Vector(ct['c']) + dd * 0.9
for nombre, lado in (('n2315', 1), ('n2316', -1)):
    pts = []
    for t in (0, 0.5, 1):
        p = Vector(pc['c']).lerp(fin, t)
        pts.append((p.x * lado, p.y, p.z))
    out.append(tubo(nombre, pts, [0.75] * 3))
for o in out:
    print(o[0].name, 'vértices', o[1], 'caras', o[2])
os.makedirs(SAL, exist_ok=True)
bpy.ops.object.select_all(action='SELECT')
bpy.ops.export_scene.gltf(filepath=os.path.join(SAL, 'willis.glb'), export_format='GLB', export_yup=True, export_apply=False,
                          export_materials='NONE', export_normals=False, export_draco_mesh_compression_enable=True,
                          export_draco_mesh_compression_level=6, export_draco_position_quantization=14)
print('listo', os.path.getsize(os.path.join(SAL, 'willis.glb')), 'bytes')
