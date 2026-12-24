# Campos de distancia (mm) para modelar piezas orgánicas sin primitivas. Lado derecho = x negativa; el izquierdo se obtiene por reflexión.
import sys,json,numpy as np
sys.path.insert(0,'X:/corpus-web-tr-a/tools/trailers')
from fusion import solido,red,suave,normales,decima
from scipy import ndimage as ni
from scipy.spatial import cKDTree
T='X:/tmp/corpus-v173/DISECAR/mallas_cerebro/'
_C={}
def lee(b):
    if b not in _C:
        r=open(T+'trab/'+b+'.bin','rb').read();_C[b]={e['id']:(np.frombuffer(r,np.float32,e['at']['POSITION'][1]*3,e['at']['POSITION'][0]).reshape(-1,3).astype(float)*1000,np.frombuffer(r,np.uint32,e['i'][1],e['i'][0]).reshape(-1,3).astype(int)) for e in json.load(open(T+'trab/'+b+'.json'))}
    return _C[b]
def suelda(P,I):
    u,i=np.unique(np.round(P*200).astype(int),axis=0,return_inverse=True);i=i.ravel();Q=np.zeros((len(u),3));np.add.at(Q,i,P);Q/=np.bincount(i)[:,None];t=i[I];return Q,t[(t[:,0]!=t[:,1])&(t[:,1]!=t[:,2])&(t[:,0]!=t[:,2])]
def comps(P,I):
    from scipy.sparse import coo_matrix;from scipy.sparse.csgraph import connected_components as cc
    e=np.r_[I[:,[0,1]],I[:,[1,2]]];k,l=cc(coo_matrix((np.ones(len(e)),(e[:,0],e[:,1])),(len(P),len(P))),directed=False);f=l[I[:,0]];return sorted([I[f==j] for j in np.unique(f)],key=lambda c:-len(c))
def junta(*pp):
    P=[];I=[];n=0
    for p,i in pp:P.append(p);I.append(i+n);n+=len(p)
    return np.concatenate(P),np.concatenate(I)
class Rej:
    def __init__(s,mn,mx,h):
        s.o=np.array(mn,float);s.h=h;s.n=tuple(np.ceil((np.array(mx)-s.o)/h).astype(int));g=np.meshgrid(*[s.o[k]+(np.arange(s.n[k])+.5)*h for k in range(3)],indexing='ij');s.X,s.Y,s.Z=[a.astype(np.float32) for a in g]
    def sdf(s,m,b='encefalo',sm=.7):
        P,I=lee(b)[m] if isinstance(m,str) else m
        return s.dist(solido(P,I,s.o,s.h,s.n),sm)
    def dist(s,F,sm=.7):
        B=F>.5
        if not B.any(): return np.full(s.n,99.,np.float32)
        d=np.where(B,-(ni.distance_transform_edt(B)-.5),ni.distance_transform_edt(~B)-.5)*s.h;return ni.gaussian_filter(d,sm).astype(np.float32)
    def en(s,g,P,order=1): return ni.map_coordinates(g,((np.asarray(P)-s.o)/s.h-.5).T,order=order,mode='nearest')
    def ondula(s,amp,lon,sem):
        """coordenadas deformadas con ruido suave: quita el aire de primitiva"""
        r=np.random.default_rng(sem);o=[]
        for k in range(3):
            q=np.zeros(s.n,np.float32)
            for a in(1.,.55):
                for _ in range(3):
                    w=r.normal(size=3);w*=2*np.pi/lon/np.linalg.norm(w)*(1 if a==1 else 1.9);q+=a*np.sin(w[0]*s.X+w[1]*s.Y+w[2]*s.Z+r.uniform(0,6.28))
            o.append(q*amp/2.2)
        return s.X+o[0],s.Y+o[1],s.Z+o[2]
    def cuerpo(s,pts,k=.6,W=None):
        """unión suave de elipsoides orientados: pts=[(centro),(semiejes),(giros x,y,z en grados)]. Devuelve distancia aproximada en mm (negativa dentro)"""
        X,Y,Z=W if W else (s.X,s.Y,s.Z);D=None
        for c,r,*g in pts:
            a=np.radians(g[0] if g else (0,0,0));cx,sx,cy,sy,cz,sz=np.cos(a[0]),np.sin(a[0]),np.cos(a[1]),np.sin(a[1]),np.cos(a[2]),np.sin(a[2])
            R=np.array([[1,0,0],[0,cx,-sx],[0,sx,cx]]);R=np.array([[cy,0,sy],[0,1,0],[-sy,0,cy]])@R;R=np.array([[cz,-sz,0],[sz,cz,0],[0,0,1]])@R
            dx,dy,dz=X-c[0],Y-c[1],Z-c[2];q=[(R[0,j]*dx+R[1,j]*dy+R[2,j]*dz) for j in range(3)];n1=np.sqrt(sum((q[j]/r[j])**2 for j in range(3)))+1e-6;n2=np.sqrt(sum((q[j]/r[j]**2)**2 for j in range(3)))+1e-6;d=n1*(n1-1)/n2
            if D is None: D=d
            else: h=np.clip(.5+.5*(D-d)/k,0,1);D=D*(1-h)+d*h-k*h*(1-h)
        return D
    def tubo(s,C,r,g=None,k=0,ov=None):
        """tubo de radio variable a lo largo de una curva (N×3); r escalar o N. Se une a g. ov: (semieje relativo) por eje para sección ovalada"""
        g=np.full(s.n,99.,np.float32) if g is None else g;C=np.asarray(C,float);r=np.broadcast_to(np.asarray(r,float),(len(C),));m=r.max()+max(1.2,8*s.h)
        a=np.maximum(np.floor((C.min(0)-m-s.o)/s.h).astype(int),0);b=np.minimum(np.ceil((C.max(0)+m-s.o)/s.h).astype(int),s.n)
        if (b<=a).any(): return g
        sl=tuple(slice(i,j) for i,j in zip(a,b));Q=np.stack([s.X[sl].ravel(),s.Y[sl].ravel(),s.Z[sl].ravel()],1);E=1 if ov is None else 1/np.asarray(ov);D_,R_=densa(C,r,s.h*.6);d,i=cKDTree(D_*E).query(Q*E,distance_upper_bound=m*np.max(E)+1);ok=np.isfinite(d);v=np.full(len(Q),99.,np.float32);v[ok]=d[ok]-R_[i[ok]];v=v.reshape(g[sl].shape);G=g[sl]
        if k: h=np.clip(.5+.5*(G-v)/k,0,1);g[sl]=G*(1-h)+v*h-k*h*(1-h)
        else: g[sl]=np.minimum(G,v)
        return g
    def malla(s,g,meta,sm=.8,it=2,uno=True,minv=.02):
        g=ni.gaussian_filter(g,sm) if sm else g
        if uno:
            l,k=ni.label(g<0)
            if k>1: t=np.bincount(l.ravel());t[0]=0;j=t.argmax();g=np.where((l>0)&(l!=j),np.maximum(-g,.01),g) if uno is True else np.where((l>0)&(t[l]<minv*t.max()),np.maximum(-g,.01),g)
        V,I=red(-g,s.o,s.h,0.);V=suave(V,I,it) if it else V;V,I=decima(V/1000,I,meta);return V*1000,I
def densa(C,r,paso):
    L=np.r_[0,np.cumsum(np.linalg.norm(np.diff(C,axis=0),axis=1))];n=max(2,int(np.ceil(L[-1]/paso))+1);t=np.linspace(0,L[-1],n);return np.stack([np.interp(t,L,C[:,k]) for k in range(3)],1),np.interp(t,L,r)
def curva(P,n=60):
    """curva suave (Catmull-Rom centrípeta aproximada con spline) por los puntos"""
    from scipy.interpolate import CubicSpline,PchipInterpolator
    P=np.asarray(P,float);t=np.r_[0,np.cumsum(np.linalg.norm(np.diff(P[:,:3],axis=0),axis=1)**.6)];q=np.linspace(0,t[-1],n);o=CubicSpline(t,P[:,:3])(q);return o if P.shape[1]==3 else (o,PchipInterpolator(t,P[:,3:])(q))
umax=lambda a,b,k:np.maximum(a,b)+np.maximum(k-np.abs(a-b),0)**2/(4*k)
def reparte(D,hueco):
    """cada voxel, para la pieza más honda; deja un hueco entre vecinas"""
    k=list(D);S=np.stack([D[i] for i in k]);o=np.sort(S,0)[:2];w=S.argmin(0);R={}
    for j,i in enumerate(k): ot=np.where(w==j,o[1],o[0]);R[i]=np.maximum(D[i],(D[i]-ot)/2+hueco/2)
    return R
PZ={}
def pon(id,V,I,ambos=True):
    v=np.einsum('ij,ij->i',V[I[:,0]],np.cross(V[I[:,1]],V[I[:,2]])).sum()/6
    if v<0: I=I[:,::-1]
    d=(V.max(0)-V.min(0)).round(1);print(f'{id:22s} tri {len(I):6d} vol {abs(v):9.2f} mm³  dim {d}  c {V.mean(0).round(1)}',flush=True)
    if ambos: PZ[id+'_d']=(V,I);PZ[id+'_i']=(V*[-1,1,1],I[:,::-1])
    else: PZ[id]=(V,I)
def guarda(f): np.savez(T+'trab/'+f,**{k+'|'+c:x for k,(V,I) in PZ.items() for c,x in(('V',V),('I',I))})
def carga(*ff):
    o={}
    for f in ff:
        z=np.load(T+'trab/'+f+'.npz')
        for k in z.files:
            a,c=k.split('|')
            if c=='V': o[a]=(z[k],z[a+'|I'])
    return o
