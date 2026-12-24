# Parte una vértebra por escena en sus piezas, con planos, sobre la malla que deja columna.py. blender -b --factory-startup -P columna_bl.py -- <t>
# Cada pieza es la unión de celdas; cada celda, la vértebra cortada por varios planos (se conserva lo que queda del lado de la normal) y tapada. Medidas en mm, del lado +X (izquierdo); el derecho es su reflejo.
import bpy,bmesh,sys,os,numpy as np
from mathutils import Vector
t=sys.argv[sys.argv.index('--')+1]
# plano: (a,b,c,d) conserva a·x+b·y+c·z>d ; el opuesto lo da menos()
menos=lambda p:tuple(-v for v in p)
def L4():
    cu=(0,0,1,-21.2);tq=(.586,0,-.81,.586*20.5+.81*21.2);tp=(.937,0,.35,.937*21.5-.35*21.2);sa=(.45,1,-.5,1026.2+.5*27.2+.45*17);pe=(0,0,1,-27.2);ez=(0,0,-1,43);ex=(-1,0,0,-6.5);ia=(.42,-1,0,.42*8-1003)
    m=menos;med=[m(cu),m(tp)];det=med+[m(sa),m(pe)];x0=(1,0,0,0);tqd=(-tq[0],0,tq[2],tq[3])
    res=[det+[m(ez),x0],det+[ez,m(ex)]]
    return {'cu':('uno',[[cu,m(tq),m(tqd)],[m(cu),pe,(0,-1,0,-1011.8)]]),'tr':('par',[[cu,tq],[m(cu),tp]]),'sa':('par',[med+[sa,x0]]),'pe':('par',[med+[m(sa),pe,x0,(0,1,0,1011.8)]]),'es':('uno',[[ez,ex,(1,0,0,-6.5)]]),'ia':('par',[c+[ia] for c in res]),'la':('par',[c+[m(ia)] for c in res])}
CORTES={'lum':('L4',L4)}
def celda(P,I,pl):
    m=bpy.data.meshes.new('m');m.from_pydata(P.tolist(),[],I.tolist());b=bmesh.new();b.from_mesh(m)
    for a in pl:
        n=Vector(a[:3]);k=n.length;bmesh.ops.bisect_plane(b,geom=b.verts[:]+b.edges[:]+b.faces[:],dist=1e-5,plane_co=n*(a[3]/k/k),plane_no=n/k,clear_inner=True)
        e=[x for x in b.edges if x.is_boundary]
        if e:
            r=bmesh.ops.triangle_fill(b,use_beauty=True,use_dissolve=False,edges=e,normal=-n/k)
            for g in r['geom']:
                if isinstance(g,bmesh.types.BMFace):
                    g.material_index=1
                    if g.normal.dot(n)>0: g.normal_flip()
    bmesh.ops.triangulate(b,faces=b.faces[:]);b.verts.index_update();Q=np.array([v.co[:] for v in b.verts]).reshape(-1,3);J=np.array([[v.index for v in f.verts] for f in b.faces]).reshape(-1,3);c=np.array([f.material_index for f in b.faces]);ab=sum(e.is_boundary for e in b.edges);b.free();return Q,J,c,ab
for k,(v,fn) in CORTES.items():
    D=np.load(f'{t}/{k}.npz');P,I=D[v+'|P']*1000,D[v+'|I'];out={}
    for n,(modo,cs) in fn().items():
        for lado,s in ((('_i',1),('_d',-1)) if modo=='par' else (('',1),)):
            Ps,Is,Cs=[],[],[];o=0
            for c in cs:
                Q,J,cp,ab=celda(P,I,[(s*a[0],a[1],a[2],a[3]) for a in c])
                if len(J): Ps.append(Q);Is.append(J+o);Cs.append(cp);o+=len(Q)
                if ab: print('  borde abierto',n,lado,ab)
            Q=np.concatenate(Ps);J=np.concatenate(Is);nm=f'{v}{n}{lado}';out[nm+'|P']=Q/1000;out[nm+'|I']=J;out[nm+'|C']=np.concatenate(Cs);print(nm,len(J),'y',Q[:,1].min().round(1),Q[:,1].max().round(1),'z',Q[:,2].min().round(1),Q[:,2].max().round(1),'x',Q[:,0].min().round(1),Q[:,0].max().round(1))
    np.savez(f'{t}/{k}_partes.npz',**out)
