# Oído para el tráiler «oido»: huesecillos, tímpano, conducto, laberinto y temporal del atlas (oído derecho), subdivididos.
# Partes blandas alrededor del conducto: volumen reconstruido entre el pabellón y el hueso (ESQUEMA). Coordenadas: (atlas − E0) en cm, con el estribo en el origen.
# Las piezas «b_*» son del encéfalo y quedan en metros, en su sitio del atlas.
# Uso: node oreja.js micro/audicion.glb <carpeta>/oreja.json ; python oido.py ; node empaqueta.js <salida.glb> <carpeta>/oi
import json,os,sys,numpy as np,trimesh
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)));from fusion import *
from scipy.spatial import cKDTree
from scipy import ndimage as ni
from scipy.ndimage import gaussian_filter1d
R=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../');D='X:/tmp/corpus-v173/TRAILERS/modelos/_dump/';SAL=sys.argv[1] if len(sys.argv)>1 else 'X:/tmp/corpus-v173/TRAILERS/e/mod/';os.makedirs(SAL,exist_ok=True)
M={m['id']:m for m in json.load(open(D+'meta.json',encoding='utf8'))};X=json.load(open(R+'micro/audicion.json',encoding='utf8'))['extra'];OR=json.load(open(SAL+'oreja.json'))
def lee(k):
    m=M[k];a=np.fromfile(D+m['f'],dtype=np.float32,count=m['nv']*6).reshape(2,-1,3);return a[0].astype(float),np.fromfile(D+m['f'],dtype=np.uint32,offset=m['nv']*24).reshape(-1,3).astype(np.int64)
def suelda(P,I):
    _,pri,inv=np.unique(np.round(P*5e4).astype(np.int64),axis=0,return_index=True,return_inverse=True);J=inv.reshape(-1)[I];J=J[(J[:,0]!=J[:,1])&(J[:,1]!=J[:,2])&(J[:,0]!=J[:,2])];_,u=np.unique(np.sort(J,1),axis=0,return_index=True);J=J[np.sort(u)];return P[pri],J
def orienta(P,I):
    """cada trozo suelto, con las caras hacia fuera (volumen con signo positivo)"""
    t=trimesh.Trimesh(P*1000,I,process=False);trimesh.repair.fix_winding(t);I=np.asarray(t.faces).copy();P=np.asarray(t.vertices)/1000
    lab=trimesh.graph.connected_component_labels(t.face_adjacency,node_count=len(I))
    for l in range(lab.max()+1):
        q=lab==l;T=P[I[q]]-P[I[q]].reshape(-1,3).mean(0)
        if (T[:,0]*np.cross(T[:,1],T[:,2])).sum()<0: I[q]=I[q][:,::-1]
    return P,I
def cierra(P,I):
    """tapa los agujeros (bordes) con un abanico al centro"""
    e=np.concatenate([I[:,[0,1]],I[:,[1,2]],I[:,[2,0]]]);k=np.sort(e,1);_,ix,c=np.unique(k,axis=0,return_index=True,return_counts=True);b=e[ix[c==1]];sig={a:z for a,z in b};n=0
    P=list(P);I=list(I)
    while sig:
        a,_=next(iter(sig.items()));L=[a]
        while L[-1] in sig:
            z=sig.pop(L[-1]);
            if z==L[0]: break
            L.append(z)
        if len(L)>2:
            P.append(np.mean([P[i] for i in L],0));q=len(P)-1;n+=1
            for i in range(len(L)): I.append([L[(i+1)%len(L)],L[i],q])
    return np.array(P),np.array(I),n
def sub(P,I,meta):
    while len(I)*4<=meta*1.6:
        try: P,I=trimesh.remesh.subdivide_loop(P*1000,I);P=P/1000
        except Exception: P,I=trimesh.remesh.subdivide(P,I)
    return np.asarray(P,float),np.asarray(I)
piezas=[]
def pon(k,P,I,ax=None,u=None,r=None):
    a={}
    if ax is not None: a={'_ax':ax.astype('f4'),'_u':u.astype('f4')}
    if r is not None: a['_r']=r.astype('f4')
    piezas.append((k,P,normales(P,I),I,a));print(k,len(P),len(I))
def carga(k,meta,tapa=False):
    P,I=suelda(*lee(k));n=0;a,z=P.min(0)-.0015,P.max(0)+.0015
    P,I=orienta(P,I)
    if tapa: P,I,n=cierra(P,I)
    if n: print('  agujeros tapados',k,n)
    if len(I)>=meta: return decima(P,I,meta)
    Q,J=sub(P,I,meta)
    if (Q<a).any() or (Q>z).any():   # Loop da puntas donde la malla no es limpia: se parte por el punto medio y se suaviza
        print('  sin Loop',k);Q,J=P,I
        while len(J)*4<=meta*1.6: Q,J=trimesh.remesh.subdivide(Q,J);Q=suave(np.asarray(Q),np.asarray(J),2)
    return np.asarray(Q),np.asarray(J)
def rehace(P,I,h,meta,it=6):
    """superficie nueva y lisa a partir del volumen (para piezas remendadas)"""
    o=P.min(0)-.006;n=tuple(np.ceil((P.max(0)+.006-o)/h).astype(int));V,T=red(ni.gaussian_filter(solido(P,I,o,h,n),1.6),o,h);V=suave(V,T,it);return decima(V,T,meta)

E0=np.array(X['E0'])/1000.
def loc(k,P,I,**a): pon(k,(P-E0)*100 if P[:,1].mean()>1 else P*100,I,**a)
for q,n,m in(('n20','stapes',30000),('n19','incus',26000),('n18','malleus',30000),('n3283','vest',18000),('h46','ca',8000),('h48','cp',8000),('h50','cl',8000),('n3083','ncoc',7000),('n3084','nvest',6000),('n3087','nVIII',5000),('x26','estapedio',6000),('x28','tensor',7000),('n3288','tuba',7000)):
    P,I=carga(q,m);loc(n,P,I)
P,I=suelda(*lee('n3281'));P=P-E0
for _ in range(2): P,I=trimesh.remesh.subdivide_loop(P*1000,I);P=np.asarray(P)/1000;I=np.asarray(I)
loc('tm',P,I)
P,I=carga('n8',90000);T=P-E0;IT=I;loc('hueso',P,I)
# ── partes blandas: cierre morfológico entre el pabellón y el hueso, menos el hueso y la luz del conducto
def ore(k): P=np.array(OR[k]['P']).reshape(-1,3)/1000;I=np.array(OR[k]['I']).reshape(-1,3);return orienta(*suelda(P,I))
h=.00035;o=np.array([-.0505,-.037,-.030]);n=(140,200,130)
pb=solido(*ore('r_pabellon'),o,h,n);hu=ni.gaussian_filter(solido(T,IT,o,h,n),.9)+.12
Z=trimesh.sample.sample_surface(trimesh.Trimesh(*ore('r_pabellon'),process=False),400000,seed=1)[0];z=np.floor((Z-o)/h).astype(int);z=z[((z>=0)&(z<n)).all(1)];sb=np.ones(n,bool);sb[tuple(z.T)]=False;pb=np.maximum(pb,(ni.distance_transform_edt(sb)*h<.00075).astype(np.float32))   # el borde fino del hélix no se pierde
C=np.array(X['conducto']['P'])/1000;ra=(np.array(X['conducto']['a'])+np.array(X['conducto']['b']))/2000
g=np.stack(np.meshgrid(*[np.arange(z)*h+h/2 for z in n],indexing='ij'),-1)+o;d,j=cKDTree(C).query(g.reshape(-1,3));d=d.reshape(n);j=j.reshape(n);luz=d<ra[j]*.92
bola=lambda r:np.stack(np.meshgrid(*[np.arange(-r,r+1)]*3,indexing='ij'),-1).__pow__(2).sum(-1)<=r*r
u=np.pad((pb>.5)|(hu>.5),40);dt=ni.distance_transform_edt(~u);u=ni.distance_transform_edt(dt<=30)>30;u=u[40:-40,40:-40,40:-40]
yy=g[...,1];zz=g[...,2];xx=g[...,0];disco=((yy+.002)/.030)**2+((zz+.006)/.020)**2<1+.12*np.sin(yy*600)*np.sin(zz*500)
dh=ni.distance_transform_edt(hu<.5)*h
carne=((u|(dh<.0055))&disco&(xx<-.012)&(xx>-.034))|(pb>.5);tubo=(d<ra[j]+.0028)&(xx<-.0115)&(xx>-.027);carne|=tubo

for i in range(n[2]): carne[:,:,i]|=ni.binary_fill_holes(carne[:,:,i]|(hu[:,:,i]>.5))&(xx[:,:,i]<-.012)
carne&=~luz&(hu<.5);carne=ni.binary_opening(carne,iterations=1);l,_=ni.label(carne);carne=l==1+np.argmax(np.bincount(l.ravel())[1:]);carne|=pb>.5;carne&=~luz
V,Q=red(ni.gaussian_filter(carne.astype(np.float32),1.1),o,h);V=suave(V,Q,3);V,Q=decima(V,Q,120000);loc('piel',V,Q)
# cartílago: dentro del pabellón y del tercio externo del conducto
den=ni.distance_transform_edt(carne)*h;car=((pb>.5)&(den>.0009)&(yy>-.021))|((d<ra[j]+.0021)&(d>ra[j]*.92+.0008)&(xx<-.0165)&(xx>-.031)&(den>.0006))
V,Q=red(ni.gaussian_filter(car.astype(np.float32),.9),o,h);V=suave(V,Q,3);V,Q=decima(V,Q,50000);loc('cart',V,Q)
# revestimiento del conducto (piel fina), cara hacia la luz
S=np.linspace(0,len(C)-1,150);CC=np.stack([np.interp(S,np.arange(len(C)),gaussian_filter1d(C[:,i],1.5,mode='nearest')) for i in range(3)],1);R0=np.interp(S,np.arange(len(C)),ra)
tg=np.gradient(CC,axis=0);tg/=np.linalg.norm(tg,axis=1)[:,None];e1=np.cross(tg,[0,0,1.]);e1/=np.linalg.norm(e1,axis=1)[:,None];e2=np.cross(tg,e1);A=np.linspace(0,2*np.pi,64,endpoint=False)
P=(CC[:,None]+(e1[:,None]*np.cos(A)[None,:,None]+e2[:,None]*np.sin(A)[None,:,None])*(R0*.93)[:,None,None]).reshape(-1,3);i,k=np.meshgrid(np.arange(149),np.arange(64),indexing='ij');k2=(k+1)%64;a,b,c,e=i*64+k,i*64+k2,(i+1)*64+k,(i+1)*64+k2
loc('luz',P,np.stack([np.stack([a,c,b],-1),np.stack([b,c,e],-1)],-2).reshape(-1,3))
# ── encéfalo (metros)
for q in('n2948','n3354','n3020','n3021','n3002','n3007','n3408','n3411','n3037','n3409'): P,I=carga(q,5000);pon('b_'+q,P,I)
# eje de la cóclea por mínimos cuadrados: c = O + r(cosθ·u+senθ·w) + p·θ/2π·a
P=lee('n3285')[0]*1000-np.array(X['E0']);N_=len(P)//2;A_=[P[z:z+3080].reshape(140,22,3).mean(1) for z in(0,N_)];c=(A_[0]+A_[1])/2;best=None
for T0 in np.linspace(1.9,2.9,51):
  for sg in(1,-1):
    th=np.linspace(0,T0*2*np.pi,140);r=3.5*np.exp(-np.log(3.5/1.1)/(2.5*2*np.pi)*th);B=np.stack([np.ones(140),r*np.cos(th),sg*r*np.sin(th),1.55*th/2/np.pi],1);s,_,_,_=np.linalg.lstsq(B[8:],c[8:],rcond=None);e=np.abs(B[8:]@s-c[8:]).max()
    if best is None or e<best[0]: best=(e,T0,sg,s)
print('coclea error mm',best[0],'vueltas',best[1],best[2]);print(json.dumps(np.round(best[3],4).tolist()),np.linalg.norm(best[3][1:],axis=1))
plan=[];b=open(SAL+'oi.bin','wb');off=0
for k,P,N,I,A in piezas:
    I=np.asarray(I)
    for a in(P.astype('f4'),N.astype('f4'),I.astype('u4')): b.write(a.tobytes())
    q=len(P)*24+I.size*4;at={}
    for n,a in A.items(): b.write(a.tobytes());at[n]=[q,1 if a.ndim==1 else 3];q+=a.nbytes
    plan.append(dict(id=k,nv=len(P),ni=int(I.size),off=off,at=at));off+=q
json.dump(plan,open(SAL+'oi.json','w'));print(len(plan),'piezas',sum(p['ni'] for p in plan)//3,'triángulos')
