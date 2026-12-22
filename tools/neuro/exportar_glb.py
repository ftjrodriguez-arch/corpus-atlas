#!/usr/bin/env python3
"""B11.1 · Escribe data/neuro_k.glb (Draco) a partir de las piezas transferidas (k_piezas.json de transferir_vhf.py), con Blender y sin primitivas:
cada malla es la de la mujer del Visible Human registrada sobre el encéfalo del hombre. Nombre del nodo = id del catálogo (k1…).
Uso (desde la raíz): "X:/software/Blender 5.2/blender.exe" -b -P tools/neuro/exportar_glb.py -- TRABAJO/k_piezas.json data/neuro_k.glb
También escribe tools/neuro/piezas.json (ids k, nombre inglés, lado, grupo y pieza de origen de la mujer).
Coordenadas: atlas (x, y, z) en mm → Blender (x, −z, y) en m; el exportador (Y arriba) devuelve el atlas en m."""
import json, os, sys, bpy
a = sys.argv[sys.argv.index('--') + 1:]; P = json.load(open(a[0])); AQUI = os.path.dirname(os.path.abspath(__file__))
bpy.ops.wm.read_factory_settings(use_empty=True)
col = bpy.context.scene.collection; meta = []
for n, p in enumerate(P, 1):
    kid = 'k%d' % n; V = [(p['v'][i] / 1000.0, -p['v'][i + 2] / 1000.0, p['v'][i + 1] / 1000.0) for i in range(0, len(p['v']), 3)]
    F = [tuple(p['i'][i:i + 3]) for i in range(0, len(p['i']), 3)]
    me = bpy.data.meshes.new(kid); me.from_pydata(V, [], F); me.update(); ob = bpy.data.objects.new(kid, me); col.objects.link(ob)
    meta.append({'id': kid, 'f': p['f'], 'en': p['en'], 'lado': p['lado'], 'grupo': p['grupo']})
json.dump(meta, open(os.path.join(AQUI, 'piezas.json'), 'w'), indent=1, ensure_ascii=False)
bpy.ops.export_scene.gltf(filepath=a[1], export_format='GLB', export_yup=True, export_apply=False, export_materials='NONE', export_normals=False,
                          export_draco_mesh_compression_enable=True, export_draco_mesh_compression_level=6, export_draco_position_quantization=14)
print('ok', len(meta))
