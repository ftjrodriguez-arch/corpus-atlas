# Piezas separables del corazón para «Disecar», cortadas en Blender sobre las mallas del atlas (HuBMAP HRA, CC BY 4.0). Ninguna primitiva: solo se reparte lo que ya había.
#  · tabique interventricular: en la malla del ventrículo izquierdo del HRA ya venía como un sólido propio (segundo componente); se resta a las paredes
#    libres de los dos ventrículos, que lo solapaban, y recibe la capa de trabéculas de su cara derecha. Así cada ventrículo se separa del tabique y se ven las dos cavidades.
#  · valvas: la mitral y la tricúspide venían en una sola malla. Se cortan por las comisuras, que son los ángulos en los que el borde libre es más corto (medido alrededor del
#    eje de cada válvula): mitral −137° y 40°; tricúspide −128°, −18° y 107°. La anterior de la mitral es la que mira a la aorta; la septal de la tricúspide, la que mira al tabique.
#  · válvulas aórtica y pulmonar (corazon_red.glb): cada velo por separado, con su posición abierta (_b).
# Uso (desde la raíz de la web):
#   node tools/trailers/vuelca.js trailers/modelos/corazon.glb <t>/c1 ; node tools/trailers/vuelca.js trailers/modelos/corazon_red.glb <t>/c3
#   blender -b --factory-startup -P tools/disecar/corazon.py -- <t>/c1 <t>/c3 <t>/piezas
#   node tools/trailers/empaqueta.js disecar/modelos/corazon_piezas.glb <t>/piezas
import bpy,bmesh,sys,json,numpy as np
A,B,SAL=sys.argv[sys.argv.index('--')+1:][:3]
nr=lambda v:v/(np.linalg.norm(v,axis=-1,keepdims=True)+1e-20)
def lee(b):
    r=open(b+'.bin','rb').read();D={}
    for e in json.load(open(b+'.json')):
        I=np.frombuffer(r,np.uint32,e['i'][1],e['i'][0]).reshape(-1,3).astype(int);D[e['id']]={k:np.frombuffer(r,np.float32,v[1]*v[2],v[0]).reshape(-1,v[2]).astype(float) for k,v in e['at'].items()}|{'I':I}
    return D
C=lee(A);R=lee(B)
def suelda(P,I):
    u,i=np.unique(np.round(P*2e5).astype(int),axis=0,return_inverse=True);i=i.ravel();Q=np.zeros((len(u),3));np.add.at(Q,i,P);Q/=np.bincount(i)[:,None];T=i[I];return Q,T[(T[:,0]!=T[:,1])&(T[:,1]!=T[:,2])&(T[:,0]!=T[:,2])]
def comps(P,I):
    f=np.arange(len(P))
    while True:
        m=f[I].min(1);g=f.copy();np.minimum.at(g,I.ravel(),np.repeat(m,3));g=g[g]
        if (g==f).all(): break
        f=g
    return [I[f[I[:,0]]==k] for k in np.unique(f[I[:,0]])]
vol=lambda P,I:np.einsum('ij,ij->i',P[I[:,0]],np.cross(P[I[:,1]],P[I[:,2]])).sum()/6
def malla(n,P,I,esc=1000.):
    # en milímetros: las operaciones booleanas pierden precisión en metros
    u,J=np.unique(I,return_inverse=True);m=bpy.data.meshes.new(n);m.from_pydata((P[u]*esc).tolist(),[],J.reshape(-1,3).tolist());m.update();o=bpy.data.objects.new(n,m);bpy.context.collection.objects.link(o);return o
def bool_(o,q,op):
    m=o.modifiers.new('b','BOOLEAN');m.object=q;m.operation=op;m.solver='MANIFOLD';dg=bpy.context.evaluated_depsgraph_get();me=bpy.data.meshes.new_from_object(o.evaluated_get(dg));o.modifiers.clear();o.data=me
    if not len(me.polygons): raise SystemExit('booleana vacía: '+o.name)
    return o
def saca(o):
    me=o.data;me.calc_loop_triangles();P=np.array([v.co[:] for v in me.vertices])/1000;I=np.array([t.vertices[:] for t in me.loop_triangles]);return P,I
def limpia(P,I,frac=.02):
    P,I=suelda(P,I);cs=comps(P,I);v=[abs(vol(P,c)) for c in cs];k=[c for c,x in zip(cs,v) if x>max(v)*frac];print('   componentes',len(cs),'→',len(k),[round(x*1e6,2) for x in sorted(v,reverse=True)[:6]]);return P,np.concatenate(k)
def con_normales(P,I,ang=48):
    """vértices partidos donde la arista es viva (borde de un corte) y normales suaves en el resto"""
    F=np.cross(P[I[:,1]]-P[I[:,0]],P[I[:,2]]-P[I[:,0]]);n=nr(F);co=np.cos(np.radians(ang));ve=[[] for _ in P]
    for t,(a,b,c) in enumerate(I): ve[a].append(t);ve[b].append(t);ve[c].append(t)
    V=[];N=[];J=np.empty_like(I);mp={}
    for t,tri in enumerate(I):
        for q,v in enumerate(tri):
            k=np.array(ve[v]);k=k[n[k]@n[t]>co];s=nr(F[k].sum(0));key=(v,*np.round(s*30).astype(int))
            if key not in mp: mp[key]=len(V);V.append(P[v]);N.append(s)
            J[t,q]=mp[key]
    return np.array(V),np.array(N),J
S=[]
def pon(id,P,I,N=None,**at):
    if N is None: P,N,I=con_normales(P,I)
    S.append((id,P,N,I,at));print(id,'vértices',len(P),'triángulos',len(I),'volumen mL',round(vol(P,I)*1e6,2),np.round(P.min(0),3),np.round(P.max(0),3))
# ── ventrículos y tabique
P,I=suelda(C['n2079']['POSITION'],C['n2079']['I']);cs=sorted(comps(P,I),key=lambda c:-abs(vol(P,c)));VI,SP=cs[0],cs[1]
if vol(P,SP)<0: SP=SP[:,::-1]
N=np.zeros_like(P);f=np.cross(P[SP[:,1]]-P[SP[:,0]],P[SP[:,2]]-P[SP[:,0]])
for q in range(3): np.add.at(N,SP[:,q],f)
# la herramienta de corte es el propio tabique con holgura: 0,35 mm en el borde; en la cara izquierda, hasta 1,8 mm (absorbe la lámina de pared que lo cubría) y en la derecha,
# hasta 5 mm: la capa de trabéculas que el ventrículo derecho traía pegada al tabique pasa a formar parte del tabique
no=nr(N);u_=np.unique(SP);w_=no[u_]*np.linalg.norm(N[u_],axis=1)[:,None];ej=np.linalg.eigh(w_.T@w_)[1][:,-1];ej=ej*np.sign(ej@(C['n2076']['POSITION'].mean(0)-C['n2079']['POSITION'].mean(0)))
x_=np.clip((np.abs(no@ej)-.45)/.4,0,1);x_=x_*x_*(3-2*x_);hol=.00035+np.where(no@ej>0,.0046,.00145)*x_;print('eje del tabique',np.round(ej,3))
inf=lambda:malla('sep_inflado',P+no*hol[:,None],SP)
P2,I2=suelda(C['n2076']['POSITION'],C['n2076']['I'])
capa=bool_(malla('capa',P2,I2),inf(),'INTERSECT');sep=bool_(malla('tabique',P,SP),capa,'UNION');pon('tabique',*limpia(*saca(sep)))
o=bool_(malla('VI',P,VI),inf(),'DIFFERENCE');pon('n2079',*limpia(*saca(o)))
o=bool_(malla('VD',P2,I2),inf(),'DIFFERENCE');pon('n2076',*limpia(*saca(o)))
# ── valvas auriculoventriculares: cuñas alrededor del eje
cen=lambda k:C[k]['POSITION'].mean(0)
def cuna(c,ax,e1,e2,a,b):
    """sólido angular de a a b grados alrededor del eje (menos de 180°), herramienta de corte que no se dibuja"""
    n=24;t=np.radians(np.linspace(a,b,n));L=.06;Q=[];
    for h in(-L,L): Q.append(c+ax*h);Q+= [c+ax*h+(e1*np.cos(x)+e2*np.sin(x))*L for x in t]
    k=n+1;T=[]
    for i in range(1,n): T+=[[0,i+1,i],[k,k+i,k+i+1],[i,i+1,k+i+1],[i,k+i+1,k+i]]
    T+=[[0,1,k+1],[0,k+1,k],[n,0,k],[n,k,k+n]];Q=np.array(Q);T=np.array(T);return Q,(T if vol(Q,T)>0 else T[:,::-1])
for v,ve,at,secs in [('xMVa','n2079','n2077',[('mit_ant',-137,40),('mit_post',40,223)]),('xTVa','n2076','n2072',[('tri_ant',-128,-18),('tri_inf',-18,107),('tri_sep',107,232)])]:
    P,I=suelda(C[v]['POSITION'],C[v]['I']);c=C[v]['POSITION'].mean(0);ax=nr(cen(ve)-cen(at));e1=nr(np.cross(ax,[0,1,0]));e2=np.cross(ax,e1)
    for id,a,b in secs:
        m=(a+b)/2  # en dos mitades: cada cuña debe medir menos de 180°
        w=malla('c',*cuna(c,ax,e1,e2,a,m));w2=malla('c2',*cuna(c,ax,e1,e2,m,b));w=bool_(w,w2,'UNION');o=bool_(malla(id,P,I),w,'INTERSECT');pon(id,*limpia(*saca(o),frac=.05))
# ── velos de la aórtica y la pulmonar: la malla ya los trae como tres superficies sin unir
sj=json.load(open('data/corazon.json',encoding='utf8'))['verif']['sigmoideas']
OST={'cor_d':np.array([.0099,1.3143,.0335]),'cor_i':np.array([.0236,1.3194,.0146])}
for v,k in [('va_ao','ao'),('va_pu','pu')]:
    D=R[v];P=D['POSITION'];I=D['I'];c=np.array(sj[k]['C']);ax=nr(np.array(sj[k]['eje']));e1=nr(np.cross(ax,[0,1,0] if abs(ax[1])<.95 else [1,0,0]));e2=np.cross(ax,e1)
    an=lambda X:np.degrees(np.arctan2((X-c)@e2,(X-c)@e1));cs=comps(P,I);print(v,'componentes sin soldar',[len(x) for x in cs]);assert len(cs)==3
    s=np.concatenate([np.full(len(x),q) for q,x in enumerate(cs)]);I=np.concatenate(cs);ce=[float(an(P[np.unique(x)].mean(0))) for x in cs];print('  centros',np.round(ce,1))
    dif=lambda x,y:abs((x-y+180)%360-180)
    if k=='ao': d=[min(range(3),key=lambda q:dif(ce[q],an(OST['cor_d']))),min(range(3),key=lambda q:dif(ce[q],an(OST['cor_i'])))];print('  orificios',an(OST['cor_d']),an(OST['cor_i']));nom={d[0]:'va_ao_d',d[1]:'va_ao_i',3-d[0]-d[1]:'va_ao_n'};assert d[0]!=d[1]
    else:
        q=np.array([c+(e1*np.cos(np.radians(x))+e2*np.sin(np.radians(x)))*.01 for x in ce]);print('  direcciones',np.round(q-c,4));a_=int(np.argmax(q[:,2]+.6*q[:,1]));o_=[x for x in range(3) if x!=a_];o_.sort(key=lambda x:q[x,0]);nom={a_:'va_pu_a',o_[0]:'va_pu_d',o_[1]:'va_pu_i'}
    for q in range(3):
        J=I[s==q];u,J2=np.unique(J,return_inverse=True);pon(nom[q],P[u],J2.reshape(-1,3),D['NORMAL'][u],_b=D['_B'][u])
b=open(SAL+'.bin','wb');off=0;plan=[]
for id,P,N,I,at in S:
    L=[P.astype('f4'),N.astype('f4'),I.astype('u4')];q=dict(id=id,nv=len(P),ni=int(I.size),off=off,at={});k=len(P)*24+I.size*4
    for a_,x in at.items(): x=np.asarray(x,'f4');q['at'][a_]=[k,3 if x.ndim==2 else 1];k+=x.nbytes;L.append(x)
    for x in L: b.write(x.tobytes())
    off+=k;plan.append(q)
b.close();json.dump(plan,open(SAL+'.json','w'))
