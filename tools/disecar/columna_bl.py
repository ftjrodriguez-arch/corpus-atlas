# Abre en el sacro el conducto de la raíz S1 (booleana con un tubo, «tunel» de ESC en columna.py), repara las aristas abiertas y parte una vértebra por escena (y su esponjosa) en piezas, con planos, sobre la malla que deja columna.py. blender -b --factory-startup -P columna_bl.py -- <t>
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
def T6():
    # cada pieza, lo que queda tras quitar las anteriores: cuerpo, transversa, articular superior, pedículo, espinosa, articular inferior (por debajo de un plano oblicuo) y lámina
    m=menos;cu=(0,0,1,-69.2);tp=(.93,0,-.37,.93*15.2+.37*79);sa=(0,1,.55,1333.2-.55*79);pe=(0,0,1,-77.6);es=(-1,0,0,-4.2);s1=(.61,-.7924,0,.61*4.2-.7924*1309.5);s2=(0,-1,0,-1317.8);x0=(1,0,0,0);r=[m(cu),m(tp)];r2=r+[m(sa),m(pe)]
    return {'cu':('uno',[[cu]]),'tr':('par',[[m(cu),tp,m(s2)]]),'sa':('par',[r+[sa,x0]]),'pe':('par',[r+[m(sa),pe,x0]]),'es':('uno',[r2+[es,(1,0,0,-4.2),(-.93,0,-.37,-99)]]),'ia':('par',[[m(cu),m(es),s1,s2]]),'la':('par',[r2+[m(es),m(s1)]])}
CORTES={'lum':('L4',L4),'cer':(None,None),'tor':('T6',T6)};SOLO=os.environ.get('ESC','').split(',') if os.environ.get('ESC') else ['lum','cer']
def celda(P,I,pl,dentro=None):
    """con «dentro» (la esponjosa), las tapas son solo el aro de cortical que la rodea"""
    m=bpy.data.meshes.new('m');k=len(I)
    if dentro: I=np.concatenate([I,dentro[1]+len(P)]);P=np.concatenate([P,dentro[0]])
    m.from_pydata(P.tolist(),[],I.tolist());b=bmesh.new();b.from_mesh(m)
    if dentro:
        b.faces.ensure_lookup_table()
        for f in b.faces[k:]: f.material_index=2
    for a in pl:
        n=Vector(a[:3]);k=n.length;bmesh.ops.bisect_plane(b,geom=b.verts[:]+b.edges[:]+b.faces[:],dist=1e-5,plane_co=n*(a[3]/k/k),plane_no=n/k,clear_inner=True)
        e=[x for x in b.edges if x.is_boundary]
        if e:
            r=bmesh.ops.triangle_fill(b,use_beauty=True,use_dissolve=False,edges=e,normal=-n/k)
            for g in r['geom']:
                if isinstance(g,bmesh.types.BMFace):
                    g.material_index=1
                    if g.normal.dot(n)>0: g.normal_flip()
    if dentro: bmesh.ops.delete(b,geom=[f for f in b.faces if f.material_index==2],context='FACES')
    bmesh.ops.triangulate(b,faces=b.faces[:]);b.verts.index_update();Q=np.array([v.co[:] for v in b.verts]).reshape(-1,3);J=np.array([[v.index for v in f.verts] for f in b.faces]).reshape(-1,3);c=np.array([f.material_index for f in b.faces]);ab=0 if dentro else sum(e.is_boundary for e in b.edges);b.free();return Q,J,c,ab
def lee(P,I):
    m=bpy.data.meshes.new('m');m.from_pydata(np.asarray(P).tolist(),[],np.asarray(I).tolist());return m
def saca(b):
    bmesh.ops.triangulate(b,faces=b.faces[:]);b.verts.index_update();return np.array([v.co[:] for v in b.verts]).reshape(-1,3),np.array([[v.index for v in f.verts] for f in b.faces]).reshape(-1,3)
def limpia(P,I,nm):
    """quita las caras de las aristas que no tienen dos caras y cierra el hueco"""
    b=bmesh.new();b.from_mesh(lee(P,I));malas=lambda:[e for e in b.edges if len(e.link_faces)!=2];n0=len(malas())
    for _ in range(12):
        m=malas()
        if not m: break
        abierta=[e for e in m if len(e.link_faces)==1]
        if len(abierta)<len(m): bmesh.ops.delete(b,geom=list({f for e in m for v in e.verts for f in v.link_faces}),context='FACES')
        for _k in range(8):# el borde del hueco tiene que ser una vuelta simple: dos aristas por vértice
            bmesh.ops.delete(b,geom=[e for e in b.edges if not e.link_faces],context='EDGES');q=[v for v in b.verts if sum(len(e.link_faces)==1 for e in v.link_edges)>2]
            if not q: break
            bmesh.ops.delete(b,geom=list({f for v in q for f in v.link_faces}),context='FACES')
        bmesh.ops.delete(b,geom=[v for v in b.verts if not v.link_faces],context='VERTS');e=[x for x in b.edges if len(x.link_faces)==1]
        if e: bmesh.ops.holes_fill(b,edges=e,sides=0)
        if malas() and _>3: bmesh.ops.dissolve_degenerate(b,dist=1e-3,edges=b.edges[:])
        bmesh.ops.triangulate(b,faces=b.faces[:])
    bmesh.ops.recalc_face_normals(b,faces=b.faces[:]);P,I=saca(b);n1=len(malas());b.free()
    if np.einsum('ij,ij->i',P[I[:,0]],np.cross(P[I[:,1]],P[I[:,2]])).sum()<0: I=I[:,::-1]
    print('limpia',nm,n0,'->',n1);return P,I
def tubo(q,n=28,m=60):
    """tubo cerrado de radio variable por los puntos q (x,y,z,r), con curva suave"""
    q=np.array(q,float);t=np.r_[0,np.cumsum(np.linalg.norm(np.diff(q[:,:3],axis=0),axis=1))];u=np.linspace(0,t[-1],m);C=np.stack([np.interp(u,t,q[:,i]) for i in range(4)],1)
    for _ in range(30): C[1:-1]=.5*C[1:-1]+.25*(C[:-2]+C[2:])
    T=np.gradient(C[:,:3],axis=0);T/=np.linalg.norm(T,axis=1,keepdims=True);a=np.array([1.,0,0]);V=[]
    for c,d in zip(C,T): a=a-d*(a@d);a/=np.linalg.norm(a);e=np.cross(d,a);f=np.arange(n)/n*2*np.pi;V.append(c[:3]+c[3]*(np.cos(f)[:,None]*a+np.sin(f)[:,None]*e))
    F=[(i*n+j,i*n+(j+1)%n,(i+1)*n+(j+1)%n,(i+1)*n+j) for i in range(m-1) for j in range(n)]+[tuple(range(n))[::-1],tuple((m-1)*n+j for j in range(n))];return np.concatenate(V),F
def conducto(P,I,q):
    ob=bpy.data.objects.new('hueso',lee(P,I));bpy.context.collection.objects.link(ob)
    for s in (1,-1):
        V,F=tubo(q);V=V*[s,1,1];m=bpy.data.meshes.new('t');m.from_pydata(V.tolist(),[],F);b=bmesh.new();b.from_mesh(m);bmesh.ops.recalc_face_normals(b,faces=b.faces[:]);b.to_mesh(m);b.free();o=bpy.data.objects.new('t',m);bpy.context.collection.objects.link(o);x=ob.modifiers.new('b','BOOLEAN');x.operation='DIFFERENCE';x.solver='EXACT';x.object=o
    d=bpy.context.evaluated_depsgraph_get();m=ob.evaluated_get(d).to_mesh();b=bmesh.new();b.from_mesh(m);bmesh.ops.triangulate(b,faces=b.faces[:])
    # boca y paredes del conducto, suavizadas: el corte de la booleana deja una arista viva
    from mathutils.kdtree import KDTree
    V=np.concatenate([tubo(q)[0]*[s,1,1] for s in (1,-1)]);K=KDTree(len(V));[K.insert(v,i) for i,v in enumerate(V)];K.balance();vs=[v for v in b.verts if K.find(v.co)[2]<1.6]
    for _ in range(8): bmesh.ops.smooth_vert(b,verts=vs,factor=.4,use_axis_x=True,use_axis_y=True,use_axis_z=True)
    r=saca(b);b.free();return r
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)));TUN=__import__('json').load(open(f'{t}/tuneles.json'))
for k,(v,fn) in CORTES.items():
    if k not in SOLO: continue
    D=np.load(f'{t}/{k}.npz');lim={}
    for n in sorted({x.split('|')[0] for x in D.files}):
        P,I=D[n+'|P']*1000,D[n+'|I']
        if n in TUN.get(k,{}): P,I=limpia(P,I,n);P,I=conducto(P,I,TUN[k][n]);print('conducto',n,len(I))
        lim[n]=limpia(P,I,n)
    np.savez(f'{t}/{k}_bl.npz',**{f'{n}|{q}':(x/1000 if q=='P' else x) for n,(P,I) in lim.items() for q,x in (('P',P),('I',I))});out={}
    if not v: continue
    for e in ('','e'):
     P,I=lim[e+v]
     for n,(modo,cs) in fn().items():
        for lado,s in ((('_i',1),('_d',-1)) if modo=='par' else (('',1),)):
            Ps,Is,Cs=[],[],[];o=0
            for c in cs:
                Q,J,cp,ab=celda(P,I,[(s*a[0],a[1],a[2],a[3]) for a in c],None if e else lim['e'+v])
                if len(J): Ps.append(Q);Is.append(J+o);Cs.append(cp);o+=len(Q)
                if ab: print('  borde abierto',e,n,lado,ab)
            Q=np.concatenate(Ps);J=np.concatenate(Is);nm=f'{e}{v}{n}{lado}';out[nm+'|P']=Q/1000;out[nm+'|I']=J;out[nm+'|C']=np.concatenate(Cs);print(nm,len(J),'y',Q[:,1].min().round(1),Q[:,1].max().round(1),'z',Q[:,2].min().round(1),Q[:,2].max().round(1),'x',Q[:,0].min().round(1),Q[:,0].max().round(1))
    np.savez(f'{t}/{k}_partes.npz',**out)
