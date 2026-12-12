"""W2: render de comprobación (Blender, Workbench) del ligamento n1008 sobre vértebras y discos.
Uso: blender -b --python w2_render.py -- <glb,glb,... huesos y discos> <prefijo_salida> [glb_ligamento_alternativo]"""
import bpy,sys,math
from mathutils import Vector
a=sys.argv[sys.argv.index('--')+1:]
bpy.ops.wm.read_factory_settings(use_empty=True)
for g in a[0].split(','):      # varios GLB de huesos separados por coma; el último con el mismo id manda
    antes=set(bpy.data.objects);bpy.ops.import_scene.gltf(filepath=g)
    nuevos={o.name.split('.')[0] for o in bpy.data.objects if o not in antes}
    for o in list(antes):
        if o.name.split('.')[0] in nuevos: bpy.data.objects.remove(o,do_unlink=True)
keep={f'n{i}' for i in list(range(43,65))+[156,65]+list(range(1014,1037))+[1008]}
COL={'n1008':(0.9,0.2,0.2,1)}
def pintar_y_limpiar(solo=None):
    for o in list(bpy.data.objects):
        b=o.name.split('.')[0]
        if o.type!='MESH' or b not in keep or (solo and b not in solo): bpy.data.objects.remove(o,do_unlink=True);continue
        m=bpy.data.materials.new(b);m.diffuse_color=COL.get(b,(0.85,0.82,0.7,1) if int(b[1:])<1000 else (0.3,0.7,0.9,1))
        o.data.materials.clear();o.data.materials.append(m)
if len(a)>2:
    pintar_y_limpiar()
    for o in list(bpy.data.objects):
        if o.name.split('.')[0]=='n1008': bpy.data.objects.remove(o,do_unlink=True)
    antes=set(bpy.data.objects);bpy.ops.import_scene.gltf(filepath=a[2])
    for o in list(bpy.data.objects):
        if o in antes: continue
        if o.type=='MESH' and o.name.split('.')[0]=='n1008':
            m=bpy.data.materials.new('lig');m.diffuse_color=COL['n1008'];o.data.materials.clear();o.data.materials.append(m)
        else: bpy.data.objects.remove(o,do_unlink=True)
else:
    pintar_y_limpiar()
sc=bpy.context.scene;sc.render.engine='BLENDER_WORKBENCH'
sc.display.shading.light='STUDIO';sc.display.shading.color_type='MATERIAL'
sc.display.shading.show_backface_culling=False
sc.render.resolution_x=900;sc.render.resolution_y=1100
sc.world=bpy.data.worlds.new('w');sc.world.color=(0.12,0.12,0.14)
cam=bpy.data.objects.new('c',bpy.data.cameras.new('c'));sc.collection.objects.link(cam);sc.camera=cam
cam.data.type='ORTHO'
def foto(nombre,ctr,ang,esc,az=0):
    # ang: 'f' frente (cámara en -y mirando +y), 'l' lado, 'o' oblicuo
    cam.data.ortho_scale=esc
    d={'f':(0,-1,0),'l':(1,0,0),'o':(-0.6,-1,0.15)}[ang]
    v=Vector(d).normalized();cam.location=Vector(ctr)+v*2
    cam.rotation_euler=(-v).to_track_quat('-Z','Y').to_euler()
    sc.render.filepath=f'{a[1]}_{nombre}.png';bpy.ops.render.render(write_still=True)
foto('lumbar_frente',(0,0,1.15),'f',0.40)
foto('lumbar_oblicuo',(0,0,1.15),'o',0.40)
foto('lumbar_lado',(0.0,0.0,1.15),'l',0.40)
foto('detalle_1353_frente',(0,0,1.3526),'f',0.07)
foto('detalle_1353_oblicuo',(0,0,1.3526),'o',0.07)
foto('detalle_1472_frente',(0,0,1.472),'f',0.07)
foto('detalle_934_frente',(0,0,0.936),'f',0.07)
foto('columna_frente',(0,0,1.25),'f',0.80)
foto('columna_lado',(0,0,1.25),'l',0.80)
