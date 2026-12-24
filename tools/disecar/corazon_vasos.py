# Vasos: tubos lisos y continuos a partir de las mallas del atlas. La forma sale de medir la propia malla (rayos desde la línea central); solo se alisa y se le da pared.
import numpy as np,trimesh
from corazon_util import *
from scipy.ndimage import gaussian_filter1d as gf
def eje_(C,n):
    """polilínea → n puntos equidistantes por una curva suave"""
    from scipy.interpolate import CubicSpline,PchipInterpolator
    C=np.asarray(C,float);d=np.concatenate([[0],np.cumsum(np.linalg.norm(np.diff(C,axis=0),axis=1))]);f=PchipInterpolator(d,C) ;P=f(np.linspace(0,d[-1],400));a=np.concatenate([[0],np.cumsum(np.linalg.norm(np.diff(P,axis=0),axis=1))]);s=np.linspace(0,a[-1],n);return np.stack([np.interp(s,a,P[:,k]) for k in range(3)],1)
def marcos(C):
    T=nr(np.gradient(C,axis=0));U=np.zeros_like(C);r=np.eye(3)[np.argmin(np.abs(T[0]))];U[0]=nr(np.cross(T[0],r))
    for i in range(1,len(C)): u=U[i-1]-T[i]*(U[i-1]@T[i]);U[i]=nr(u)
    return T,U,np.cross(T,U)
def une(*M):
    P=[];I=[];k=0
    for p,i in M: P.append(p);I.append(i+k);k+=len(p)
    return np.concatenate(P),np.concatenate(I)
def loft(malla,C,n,M=48,rmax=.02,recen=3,sl=1.5,sa=1.0,fuera=True):
    """anillos (n,M,3) de la superficie exterior de la malla alrededor de la línea C"""
    R=trimesh.ray.ray_triangle.RayMeshIntersector(trimesh.Trimesh(*malla,process=False));C=eje_(C,n);an=np.arange(M)*2*np.pi/M
    for it in range(recen+1):
        T,U,W=marcos(C);d=np.cos(an)[None,:,None]*U[:,None]+np.sin(an)[None,:,None]*W[:,None];o=np.repeat(C[:,None],M,1);loc,ray,_=R.intersects_location(o.reshape(-1,3),d.reshape(-1,3),multiple_hits=True)
        x=np.linalg.norm(loc-o.reshape(-1,3)[ray],axis=1);ok=x<rmax;r=np.full(n*M,np.nan);
        if fuera: r[:]=-1;np.maximum.at(r,ray[ok],x[ok]);r[r<0]=np.nan
        else: r[:]=9;np.minimum.at(r,ray[ok],x[ok]);r[r>8]=np.nan
        r=r.reshape(n,M);hu=np.isnan(r).mean()
        for i in range(n):
            g=~np.isnan(r[i])
            if g.sum()>=M*.4: r[i]=np.interp(an,np.concatenate([an[g]-2*np.pi,an[g],an[g]+2*np.pi]),np.tile(r[i][g],3))
            else: r[i]=np.nan
        g=~np.isnan(r[:,0]);z=np.arange(n)
        for k in range(M): r[:,k]=np.interp(z,z[g],r[g,k])
        if it<recen:
            Q=o+d*r[...,None];m=Q.mean(1)-C;m-=T*(m*T).sum(1)[:,None];m[0]*=.0;C=C+gf(m,2,axis=0,mode='nearest')*.8;C=eje_(C,n)
    r=gf(gf(r,sa,axis=1,mode='wrap'),sl,axis=0,mode='nearest');print('   loft huecos %.2f radio mm %s'%(hu,np.round(r.mean(1)[[0,n//2,-1]]*1e3,1)));return dict(C=C,d=d,r=r,T=T)
def anillos(L,dr=0.): return L['C'][:,None]+L['d']*(np.maximum(L['r']+dr,.0004))[...,None]
def lados(n,M,k=0,rev=False):
    i,j=np.meshgrid(np.arange(n-1),np.arange(M),indexing='ij');a=i*M+j;b=i*M+(j+1)%M;c=a+M;d=b+M;T=np.concatenate([np.stack([a,b,d],-1).reshape(-1,3),np.stack([a,d,c],-1).reshape(-1,3)])+k;return T[:,::-1] if rev else T
def macizo(L,dr=0.,ext=(0,0)):
    """cilindro cerrado siguiendo los anillos; ext = cuánto se alarga por cada extremo (m)"""
    R=anillos(L,dr);T=L['T']
    if ext[0]: R=np.concatenate([R[:1]-T[0]*ext[0],R])
    if ext[1]: R=np.concatenate([R,R[-1:]+T[-1]*ext[1]])
    n,M=R.shape[:2];P=np.concatenate([R.reshape(-1,3),R[:1].mean(1),R[-1:].mean(1)]);k=n*M;j=np.arange(M);q=(j+1)%M;I=np.concatenate([lados(n,M),np.stack([np.full(M,k),q,j],1),np.stack([np.full(M,k+1),(n-1)*M+j,(n-1)*M+q],1)])
    return P,(I if vol(P,I)>0 else I[:,::-1])
def tubo(L,t):
    """pared de grosor t con los dos bordes romos: malla cerrada"""
    Ro=anillos(L);Ri=anillos(L,-t);T=L['T'];n,M=Ro.shape[:2];b=.3*t
    X=[Ro[0]-(Ro[0]-Ri[0])*.2-T[0]*b]+list(Ro)+[Ro[-1]-(Ro[-1]-Ri[-1])*.2+T[-1]*b,Ri[-1]+(Ro[-1]-Ri[-1])*.2+T[-1]*b]+list(Ri[::-1])+[Ri[0]+(Ro[0]-Ri[0])*.2-T[0]*b];X=np.array(X);N=len(X);P=X.reshape(-1,3);I=lados(N,M);j=np.arange(M);q=(j+1)%M;e=(N-1)*M;I=np.concatenate([I,np.stack([e+j,e+q,q],1),np.stack([e+j,q,j],1)]);return P,(I if vol(P,I)>0 else I[:,::-1])
def tapa(P,I):
    """cierra los agujeros de una superficie con un abanico"""
    P,I=suelda(P,I);L,_=bordes(I);P=list(P);I=list(I)
    for l in L:
        c=len(P);P.append(np.mean([P[i] for i in l],0))
        for a,b in zip(l,np.roll(l,-1)): I.append([b,a,c])
    P=np.array(P);I=np.array(I);return P,(I if vol(P,I)>0 else I[:,::-1])
def recorta(L,a,b):
    """trozo del tubo entre las fracciones a y b, remuestreado"""
    n=len(L['C']);z=np.arange(n)/(n-1);s=np.linspace(a,b,max(4,round((b-a)*n)));o={}
    for k in ('C','d','r','T'):
        x=L[k].reshape(n,-1);o[k]=np.stack([np.interp(s,z,x[:,q]) for q in range(x.shape[1])],1).reshape((len(s),)+L[k].shape[1:])
    o['d']=nr(o['d']);o['T']=nr(o['T']);return o
def frac(L,p):
    d=np.linalg.norm(L['C']-np.asarray(p),axis=1);return np.argmin(d)/(len(d)-1)
