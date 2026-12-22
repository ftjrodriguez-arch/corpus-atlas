# Utilidades: rasteriza mallas cerradas en una rejilla (cobertura fraccionaria), superficie por «surface nets» y decimado.
import numpy as np, fast_simplification
from scipy import ndimage as ni
def columnas(P,I,o,h,n,eje):
    """fracción de cada vóxel dentro de la malla cerrada, por rayos en el eje dado (regla de paridad)"""
    a=[k for k in range(3) if k!=eje];sh=(n[a[0]],n[a[1]]);T=P[I];U=(T[:,:,a[0]]-o[a[0]])/h-.5+1.3e-5;V=(T[:,:,a[1]]-o[a[1]])/h-.5+2.7e-5;Z=(T[:,:,eje]-o[eje])/h
    ci=[];cj=[];cz=[]
    for u,v,z in zip(U,V,Z):
        i0,i1=int(np.ceil(u.min())),int(np.floor(u.max()));j0,j1=int(np.ceil(v.min())),int(np.floor(v.max()))
        if i1<i0 or j1<j0: continue
        d=(v[1]-v[2])*(u[0]-u[2])+(u[2]-u[1])*(v[0]-v[2])
        if abs(d)<1e-12: continue
        g,q=np.meshgrid(np.arange(i0,i1+1),np.arange(j0,j1+1),indexing='ij')
        l0=((v[1]-v[2])*(g-u[2])+(u[2]-u[1])*(q-v[2]))/d;l1=((v[2]-v[0])*(g-u[2])+(u[0]-u[2])*(q-v[2]))/d;l2=1-l0-l1;k=(l0>=0)&(l1>=0)&(l2>=0)
        if k.any(): ci.append(g[k]);cj.append(q[k]);cz.append((l0*z[0]+l1*z[1]+l2*z[2])[k])
    if not ci: return np.zeros(n,np.float32)
    ci=np.concatenate(ci);cj=np.concatenate(cj);cz=np.concatenate(cz);ok=(ci>=0)&(ci<sh[0])&(cj>=0)&(cj<sh[1]);ci,cj,cz=ci[ok],cj[ok],cz[ok]
    if not len(ci): return np.zeros(n,np.float32)
    # suma de escalones con signo alterno a lo largo de la columna: cobertura = Σ ±(z acotada)
    od=np.lexsort((cz,cj,ci));ci,cj,cz=ci[od],cj[od],cz[od];key=ci.astype(np.int64)*sh[1]+cj;ini=np.r_[True,key[1:]!=key[:-1]];grp=np.cumsum(ini)-1;pos=np.arange(len(key))-np.flatnonzero(ini)[grp];tam=np.bincount(grp)[grp];par=tam%2==0;ci,cj,cz,pos=ci[par],cj[par],cz[par],pos[par]
    s=np.where(pos%2==0,1.,-1.);k=np.clip(np.floor(cz).astype(int),0,n[eje]-1);f=np.clip(cz-k,0,1);D=np.zeros((sh[0],sh[1],n[eje]+1),np.float32);np.add.at(D,(ci,cj,k),s*(1-f));np.add.at(D,(ci,cj,k+1),s*f);D=np.cumsum(D,2)[:,:,:-1]
    return np.clip(np.moveaxis(D,2,eje),0,1)
def solido(P,I,o,h,n):
    A=np.sort(np.stack([columnas(P,I,o,h,n,e) for e in range(3)]),0);A=(A[1]*.5+(A[0]+A[2])*.25).astype(np.float32);g=np.floor((P.min(0)-o)/h).astype(int)-1;q=np.ceil((P.max(0)-o)/h).astype(int)+1;M=np.zeros(n,bool);M[tuple(slice(max(0,a),max(0,b)) for a,b in zip(g,q))]=True;return A*M  # la mediana domina: un rayo malo no deja hilos
def red(F,o,h,iso=.5):
    """superficie de F>iso; vértices en metros, triángulos hacia fuera"""
    F=np.pad(F,1);B=F>iso;n=np.array(F.shape);C=np.zeros(n-1,np.int8);acc=np.zeros((*(n-1),3),np.float32);cnt=np.zeros(n-1,np.float32)
    for e in range(3):
        sl=[slice(None)]*3;s2=[slice(None)]*3;sl[e]=slice(0,-1);s2[e]=slice(1,None);a,b=F[tuple(sl)],F[tuple(s2)];ix=np.argwhere(B[tuple(sl)]!=B[tuple(s2)]);va=a[tuple(ix.T)];vb=b[tuple(ix.T)];t=(iso-va)/(vb-va);p=ix.astype(np.float32);p[:,e]+=t
        oth=[k for k in range(3) if k!=e]
        for d0 in(0,1):
            for d1 in(0,1):
                c=ix.copy();c[:,oth[0]]-=d0;c[:,oth[1]]-=d1;ok=((c>=0)&(c<n-1)).all(1);c=c[ok];np.add.at(acc,tuple(c.T),p[ok]);np.add.at(cnt,tuple(c.T),1)
    m=cnt>0;idx=-np.ones(n-1,np.int64);idx[m]=np.arange(m.sum());V=acc[m]/cnt[m][:,None];Q=[]
    for e in range(3):
        sl=[slice(None)]*3;s2=[slice(None)]*3;sl[e]=slice(0,-1);s2[e]=slice(1,None);d=B[tuple(sl)].astype(int)-B[tuple(s2)];ix=np.argwhere(d!=0);o0,o1=(e+1)%3,(e+2)%3;ok=(ix[:,o0]>0)&(ix[:,o1]>0);ix=ix[ok];sg=d[tuple(ix.T)]
        def w(a,b):
            c=ix.copy();c[:,o0]-=a;c[:,o1]-=b;return idx[tuple(c.T)]
        q=np.stack([w(1,1),w(0,1),w(0,0),w(1,0)],1);q[sg<0]=q[sg<0][:,::-1];Q.append(q)
    Q=np.concatenate(Q);T=np.concatenate([Q[:,[0,1,2]],Q[:,[0,2,3]]]);return (V-1+.5)*h+np.asarray(o),T
def suave(V,T,it=2,l=.5):
    for _ in range(it):
        for f in (l,-l*1.04):
            S=np.zeros_like(V);c=np.zeros(len(V))
            for a,b in((0,1),(1,2),(2,0)):
                np.add.at(S,T[:,a],V[T[:,b]]);np.add.at(c,T[:,a],1);np.add.at(S,T[:,b],V[T[:,a]]);np.add.at(c,T[:,b],1)
            V=V+f*(S/np.maximum(c,1)[:,None]-V)
    return V
def normales(P,I):
    f=np.cross(P[I[:,1]]-P[I[:,0]],P[I[:,2]]-P[I[:,0]]);N=np.zeros((len(P),3))
    for q in range(3): np.add.at(N,I[:,q],f)
    return N/(np.linalg.norm(N,axis=1)[:,None]+1e-20)
def decima(V,T,meta):
    if len(T)<=meta: return V,T
    k=V.mean(0);a,b=fast_simplification.simplify(((V-k)*1000).astype(np.float32),T.astype(np.int64),target_count=int(meta));return a/1000.+k,b.astype(np.int64)
