"""W2: analiza bucles abiertos del ligamento longitudinal anterior (n1008).
Uso: blender -b --python w2_analiza.py -- <glb> ..."""
import bpy, bmesh, sys
from collections import defaultdict
def cargar(glb):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=glb)
    for o in bpy.data.objects:
        if o.type=='MESH' and o.name.split('.')[0]=='n1008': return o
def bucles(o):
    bm=bmesh.new(); bm.from_mesh(o.data)
    # soldar por posición (Draco duplica vértices en costuras)
    bmesh.ops.remove_doubles(bm,verts=bm.verts,dist=1e-6)
    be=[e for e in bm.edges if e.is_boundary]
    adj=defaultdict(list)
    for e in be:
        a,b=e.verts; adj[a.index].append(b.index); adj[b.index].append(a.index)
    vis=set(); out=[]
    bm.verts.ensure_lookup_table()
    for s in adj:
        if s in vis: continue
        comp=[];st=[s];vis.add(s)
        while st:
            v=st.pop();comp.append(v)
            for w in adj[v]:
                if w not in vis: vis.add(w);st.append(w)
        P=[bm.verts[i].co for i in comp]
        mn=[min(p[k] for p in P) for k in range(3)];mx=[max(p[k] for p in P) for k in range(3)]
        out.append((len(comp),mn,mx))
    nv=len(bm.verts);nf=len(bm.faces)
    # componentes
    return nv,nf,len(be),sorted(out,reverse=True)
if __name__=='__main__':
    for glb in sys.argv[sys.argv.index('--')+1:]:
        o=cargar(glb)
        mn=[min(v.co[k] for v in o.data.vertices) for k in range(3)];mx=[max(v.co[k] for v in o.data.vertices) for k in range(3)]
        print('==',glb,o.name,'bbox',[round(x,4) for x in mn],[round(x,4) for x in mx],'matrix',[round(x,3) for x in o.matrix_world.translation])
        r=bucles(o);print('verts',r[0],'caras',r[1],'aristas borde',r[2])
        for n,a,b in r[3][:15]: print('  bucle/comp',n,'v  bbox mm',[round((b[k]-a[k])*1000,1) for k in range(3)],'min',[round(x,4) for x in a],'max',[round(x,4) for x in b])
