# Piezas separables del corazón para «Disecar», cortadas en Blender sobre las mallas del atlas (HuBMAP HRA, CC BY 4.0). Ninguna primitiva: solo se reparte lo que ya había.
#  · tabique interventricular: en la malla del ventrículo izquierdo del HRA ya venía como un sólido propio (segundo componente); se resta a las paredes
#    libres de los dos ventrículos, que lo solapaban, y recibe la capa de trabéculas de su cara derecha. Así cada ventrículo se separa del tabique y se ven las dos cavidades.
#  · valvas: la mitral y la tricúspide venían en una sola malla. Se cortan por las comisuras, que son los ángulos en los que el borde libre es más corto (medido alrededor del
#    eje de cada válvula): mitral −137° y 40°; tricúspide −128°, −18° y 107°. La anterior de la mitral es la que mira a la aorta; la septal de la tricúspide, la que mira al tabique.
#  · válvulas aórtica y pulmonar (corazon_red.glb): cada velo por separado, con su posición abierta (_b).
# · valvas auriculoventriculares, cuerdas, venas y vasos: los prepara antes corazon_partes.py; aquí se unen los vasos en un solo árbol hueco y se corta por las uniones, de modo que cada
#    vaso encaja con el siguiente y acaba en un corte limpio con su grosor.
# Uso (desde la raíz de la web):
#   node tools/trailers/vuelca.js trailers/modelos/corazon.glb <t>/c1 ; node tools/trailers/vuelca.js data/corazon.glb <t>/c2 ; node tools/trailers/vuelca.js trailers/modelos/corazon_red.glb <t>/c3
#   python tools/disecar/corazon_partes.py <t>/c1 <t>/c2 <t>/c3 <t>/partes
#   blender -b --factory-startup -P tools/disecar/corazon.py -- <t>/c1 <t>/c2 <t>/c3 <t>/partes.npz <t>/piezas
#   GENQ=14 node tools/trailers/empaqueta.js disecar/modelos/corazon_piezas.glb <t>/piezas
import bpy,bmesh,sys,json,numpy as np
A,A2,B,PT,SAL=sys.argv[sys.argv.index('--')+1:][:5]
nr=lambda v:v/(np.linalg.norm(v,axis=-1,keepdims=True)+1e-20)
def lee(b):
    r=open(b+'.bin','rb').read();D={}
    for e in json.load(open(b+'.json')):
        I=np.frombuffer(r,np.uint32,e['i'][1],e['i'][0]).reshape(-1,3).astype(int);D[e['id']]={k:np.frombuffer(r,np.float32,v[1]*v[2],v[0]).reshape(-1,v[2]).astype(float) for k,v in e['at'].items()}|{'I':I}
    return D
C=lee(A);C2=lee(A2);R=lee(B);X={}
for k,v in np.load(PT).items(): i,q=k.split('|');X.setdefault(i,{})[q]=v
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
def copia(o): q=o.copy();q.data=o.data.copy();bpy.context.collection.objects.link(q);return q
def aplica(o): dg=bpy.context.evaluated_depsgraph_get();me=bpy.data.meshes.new_from_object(o.evaluated_get(dg));o.modifiers.clear();o.data=me;return o
def rehaz(o,vox,suave=0,caras=None,lam=.5):
    """remalla uniforme (mm), alisa y reduce"""
    m=o.modifiers.new('r','REMESH');m.mode='VOXEL';m.voxel_size=vox;m.adaptivity=0;aplica(o)
    if suave: m=o.modifiers.new('s','LAPLACIANSMOOTH' if 0 else 'SMOOTH');m.iterations=suave;m.factor=lam;aplica(o)
    m=o.modifiers.new('t','TRIANGULATE');aplica(o)
    if caras and len(o.data.polygons)>caras: m=o.modifiers.new('d','DECIMATE');m.ratio=caras/len(o.data.polygons);aplica(o)
    return o
def une(l):
    o=l[0]
    for q in l[1:]: bool_(o,q,'UNION')
    return o
def limpia(P,I,frac=.02):
    P,I=suelda(P,I);cs=comps(P,I);v=[abs(vol(P,c)) for c in cs];k=[c for c,x in zip(cs,v) if x>max(v)*frac];print('   componentes',len(cs),'→',len(k),[round(x*1e6,2) for x in sorted(v,reverse=True)[:6]]);return P,np.concatenate(k)
def con_normales(P,I,ang=48):
    """vértices partidos donde la arista es viva (borde de un corte) y normales suaves en el resto"""
    F=np.cross(P[I[:,1]]-P[I[:,0]],P[I[:,2]]-P[I[:,0]]);n=nr(F);co=np.cos(np.radians(ang));ve=[[] for _ in P]
    for t,(a,b,c) in enumerate(I): ve[a].append(t);ve[b].append(t);ve[c].append(t)
    V=[];N=[];J=np.empty_like(I);mp={};con_normales.de=de=[]
    for t,tri in enumerate(I):
        for q,v in enumerate(tri):
            k=np.array(ve[v]);k=k[n[k]@n[t]>co];s=nr(F[k].sum(0));key=(v,*np.round(s*30).astype(int))
            if key not in mp: mp[key]=len(V);V.append(P[v]);N.append(s);de.append(v)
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
# la herramienta de corte (K) es el propio tabique ensanchado (0,9 mm) y muy alisado.
# Todo el músculo se reparte con ese único cortador: lo de dentro es tabique y lo de fuera, pared libre. Al compartir la superficie de corte no queda rendija.
no=nr(N);u_=np.unique(SP);w_=no[u_]*np.linalg.norm(N[u_],axis=1)[:,None];ej=np.linalg.eigh(w_.T@w_)[1][:,-1];ej=ej*np.sign(ej@(C['n2076']['POSITION'].mean(0)-C['n2079']['POSITION'].mean(0)))
print('eje del tabique',np.round(ej,3));hol=np.full(len(P),.0009)
K=rehaz(malla('K',P+no*hol[:,None],SP),1.0,28,9000)
P2,I2=suelda(C['n2076']['POSITION'],C['n2076']['I']);if_=vol(P,VI);VI=VI if if_>0 else VI[:,::-1];I2=I2 if vol(P2,I2)>0 else I2[:,::-1]
izq=bool_(malla('izq',P,VI),malla('SP',P,SP),'UNION');der=malla('VD',P2,I2);todo=bool_(copia(izq),der,'UNION')
sep=bool_(copia(todo),K,'INTERSECT');pon('tabique',*limpia(*saca(sep)))
izq=bool_(izq,K,'DIFFERENCE');der=bool_(bool_(der,K,'DIFFERENCE'),izq,'DIFFERENCE');pon('n2079',*limpia(*saca(izq)));pon('n2076',*limpia(*saca(der)))
# ── vasos
Mx=lambda k:malla(k,X[k]['P'],X[k]['I'])
def arbol(E,L,vox,su,caras):
    """pared = exterior unido − luz unida. Donde la luz quedaba a menos de 0,8 mm de la cara exterior (o la rompía, en las uniones) se retira, salvo en las bocas"""
    S_=rehaz(une([Mx(k) for k in E]),vox,su,caras);Lu=rehaz(une([Mx(k) for k in L]),vox,su,caras);H_=copia(S_);m=H_.modifiers.new('d','DISPLACE');m.strength=-.8;m.mid_level=0;aplica(H_);rehaz(H_,vox,2)
    b=[k.replace('L_','L_boca_') for k in L if k.replace('L_','L_boca_') in X];return bool_(S_,bool_(Lu,une([H_]+[Mx(k) for k in b]),'INTERSECT'),'DIFFERENCE')
W=arbol(['E_ar','E_union','E_as_','E_to','E_bc','E_cd','E_sd','E_ci','E_si'],['L_ar','L_as_','L_to','L_bc','L_cd','L_sd','L_ci','L_si'],.55,5,15000)
arco=copia(W)
for id,f in [('n2202','F_as_'),('n2145','F_to'),('n2134','F_bc'),('n2135','F_cd'),('n2136','F_sd'),('n2138','F_ci'),('n2139','F_si')]:
    F=Mx(f);o=bool_(copia(W),F,'INTERSECT')
    if id=='n2134':
        for g in ('F_cd','F_sd'): bool_(o,Mx(g),'DIFFERENCE')
    if id=='n2136': bool_(o,Mx('F_cd'),'DIFFERENCE')
    bool_(arco,Mx(f),'DIFFERENCE');pon(id,*limpia(*saca(o),frac=.05))
pon('n2137',*limpia(*saca(arco),frac=.05))
W=arbol(['E_tp','E_pi','E_pd'],['L_tp','L_pi','L_pd'],.55,8,9000);tr=copia(W)
for id,f in [('n2105','F_pi'),('n2716','F_pd')]: o=bool_(copia(W),Mx(f),'INTERSECT');bool_(tr,Mx(f),'DIFFERENCE');pon(id,*limpia(*saca(o),frac=.05))
pon('n2081',*limpia(*saca(tr),frac=.05))
# ── banda moderadora: la misma pieza, sin facetas
P,I=suelda(C2['tm_trabecula']['POSITION'],C2['tm_trabecula']['I']);o=rehaz(malla('tm',P,I),.45,14,2200);pon('tm_trabecula',*saca(o))
# ── lo que ya viene hecho de corazon_partes.py
for k,m in X.items():
    if k[:2] in ('E_','L_','F_'): continue
    V_,N_,J=con_normales(m['P'],m['I'],62);d=np.array(con_normales.de);pon(k,V_,J,N_,**({'_b':m['b'][d]} if 'b' in m else {}))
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
