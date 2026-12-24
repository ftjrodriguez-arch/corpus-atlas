# Rejilla de vóxeles sin dependencias: sirve para saber qué partes de una malla cerrada son finas (trabéculas) y devolverlas como malla.
import numpy as np
from corazon_util import *
from scipy import ndimage as nd
def dentro(P,I,o,h,n):
    """rejilla booleana n con origen o y paso h: interior de la malla, por paridad a lo largo de z"""
    X=(P-o)/h;G=np.zeros((n[0],n[1],n[2]+1),np.int32)
    for a,b,c in X[I]:
        x0,x1=int(np.ceil(min(a[0],b[0],c[0]))),int(np.floor(max(a[0],b[0],c[0])));y0,y1=int(np.ceil(min(a[1],b[1],c[1]))),int(np.floor(max(a[1],b[1],c[1])))
        if x1<x0 or y1<y0: continue
        D=(b[1]-c[1])*(a[0]-c[0])+(c[0]-b[0])*(a[1]-c[1])
        if abs(D)<1e-12: continue
        x,y=np.meshgrid(np.arange(x0,x1+1),np.arange(y0,y1+1),indexing='ij');u=((b[1]-c[1])*(x-c[0])+(c[0]-b[0])*(y-c[1]))/D;v=((c[1]-a[1])*(x-c[0])+(a[0]-c[0])*(y-c[1]))/D;k=(u>=0)&(v>=0)&(u+v<=1)
        z=np.ceil(u*a[2]+v*b[2]+(1-u-v)*c[2])[k].astype(int).clip(0,n[2]);np.add.at(G,(x[k],y[k],z),1)
    return (np.cumsum(G,2)[:,:,:-1]%2).astype(bool)
def red(F,o,h):
    """superficie F=0 (dentro, F<0) por «surface nets»: un vértice por celda que cruza"""
    S=F<0;n=np.array(F.shape);C=[(i,j,k) for i in(0,1) for j in(0,1) for k in(0,1)];sl=lambda c:tuple(slice(c[q],n[q]-1+c[q]) for q in range(3));cnt=sum(S[sl(c)].astype(int) for c in C);act=(cnt>0)&(cnt<8);id=-np.ones(act.shape,int);id[act]=np.arange(act.sum());A=np.argwhere(act);s=np.zeros((len(A),3));m=np.zeros(len(A));val={c:F[sl(c)][act] for c in C}
    for a in C:
        for q in range(3):
            if a[q]: continue
            b=list(a);b[q]=1;b=tuple(b);x,y=val[a],val[b];k=(x<0)!=(y<0);t=np.where(k,x/(x-y+1e-30),0);p=np.array(a,float)[None]+np.eye(3)[q][None]*t[:,None];s[k]+=p[k];m[k]+=1
    V=o+(A+s/m[:,None])*h;T=[]
    for q in range(3):
        u,v=(q+1)%3,(q+2)%3;a=[slice(1,-1)]*3;a[q]=slice(0,-1);b=list(a);b[q]=slice(1,None);x,y=S[tuple(a)],S[tuple(b)];
        for si,(k) in ((1,x&~y),(0,~x&y)):
            e=np.argwhere(k)+1;e[:,q]-=1;du=np.eye(3,dtype=int)[u];dv=np.eye(3,dtype=int)[v];g=lambda d:id[tuple((e+d).T)];Q=[g(-du-dv),g(-dv),g(0*du),g(-du)];Q=Q if si else Q[::-1];T+=[np.stack([Q[0],Q[1],Q[2]],1),np.stack([Q[0],Q[2],Q[3]],1)]
    return V,np.concatenate(T)
def finas(VD,SP,todo,h=.0005,r=.0013,cerca=.010,hondo=.0042):
    """trabéculas de VD: lo que desaparece al «abrir» con radio r, cerca del tabique y lejos del epicardio"""
    Q=np.concatenate([VD[0],SP[0]]);o=Q.min(0)-.006;n=np.ceil((Q.max(0)+.006-o)/h).astype(int);A=dentro(*VD,o,h,n);S=dentro(*SP,o,h,n);d=nd.distance_transform_edt;op=d(~(d(A)*h>r))*h<r*1.02;T=A&~op
    # epicardio: el aire conectado con el exterior una vez tapadas las bocas
    M=np.zeros(n,bool)
    for m in todo: M|=dentro(*m,o,h,n)
    g=.006;C=d(M)*0 if False else (d(~M)*h<g);C=~nd.binary_dilation(nd.label(~C)[0]==nd.label(~C)[0][0,0,0],iterations=1);F=d(~C)*h;ext=(d(C)*h<g+hondo)
    T&=(d(~S)*h<cerca)&~ext;l,k=nd.label(T,np.ones((3,3,3)));z=nd.sum(T,l,range(1,k+1));T=np.isin(l,1+np.where(z>25)[0]);print('   trabéculas finas junto al tabique: mL',round(T.sum()*h**3*1e6,2),'trozos',(z>25).sum())
    f=d(~T)-d(T);f=nd.gaussian_filter(f.astype(float)*h-.0006,1.);V,I=red(f,o,h);print('   malla',len(V),len(I),'bordes',len(bordes(I)[0]),'vol',round(vol(V,I)*1e6,2));return V,(I if vol(V,I)>0 else I[:,::-1])
