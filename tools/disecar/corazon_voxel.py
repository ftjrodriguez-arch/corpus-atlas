# Rejilla de vóxeles: hondura bajo el epicardio, y los dos forros del tabique.
import numpy as np,trimesh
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
def hondo(M,h,g=.005):
    """distancia (m) al aire de fuera del corazón, con las bocas de los ventrículos ya tapadas en M (cierre de radio g)"""
    d=nd.distance_transform_edt;l=nd.label(~(d(~M)*h<g))[0];return d(~(l==l[0,0,0]))*h-g
def cierra(f,o,h,s=1.):
    f=nd.gaussian_filter(f.astype(float),s);f[[0,-1]]=f[:,[0,-1]]=f[:,:,[0,-1]]=h;V,I=red(f,o,h);print('   malla',len(V),'bordes',len(bordes(I)[0]),'mL',round(abs(vol(V,I))*1e6,2));return V,(I if vol(V,I)>0 else I[:,::-1])
def caras(VD,VI,SP,ej,bocas,h=.0008,gr=.0026):
    """(1) capa continua del ventrículo derecho sobre el tabique, de unos 1,5 mm: en el HRA ahí solo hay una red de trabéculas con huecos y, aislado, parecía tener comunicaciones con el otro lado;
    (2) forro izquierdo del tabique, para que el corte no deje jirones en el ventrículo izquierdo"""
    d=nd.distance_transform_edt;m=.024;Q=np.concatenate([VD[0],VI[0][np.unique(VI[1])]]);o=Q.min(0)-m;n=np.ceil((Q.max(0)+m-o)/h).astype(int)
    A,B,S=dentro(*VD,o,h,n),dentro(*VI,o,h,n),dentro(*SP,o,h,n);M=A|B|S;E=M.copy()
    for b in bocas: c=trimesh.convex.convex_hull(b);E|=dentro(np.array(c.vertices),np.array(c.faces),o,h,n)
    H=hondo(E,h);S=(d(d(~S)*h<=.004)*h>.004)|S;ds,ix=d(~S,return_indices=True);ds=ds*h;G=np.stack(np.meshgrid(*[np.arange(k) for k in n],indexing='ij'));lado=np.tensordot(ej,(G-ix).astype(float),1)*h
    # lado derecho del tabique: el que mira a la cavidad derecha y no a la izquierda
    izq=(~S)&((lado<.35*ds)|(d(~B)*h<.0008));f=np.maximum.reduce([ds-gr,.0030-H,(d(izq)-d(~izq))*h]);f=nd.gaussian_filter(f,.8);l,k=nd.label(f<0);z=nd.sum(f<0,l,range(1,k+1));f=np.where((l==0)|(l==1+z.argmax()),f,h);print('  capa septal del VD: trozos',k);cap=cierra(f,o,h,.6)
    # lado izquierdo: la lámina del ventrículo izquierdo que forra el tabique va con el tabique
    der=(~S)&(lado>-.35*ds);f=np.maximum.reduce([ds-.0038,.0040-H,(d(der)-d(~der))*h]);f=nd.gaussian_filter(f,.8);l,k=nd.label(f<0);z=nd.sum(f<0,l,range(1,k+1));f=np.where((l==0)|(l==1+z.argmax()),f,h);return cap,cierra(f,o,h,.6)
def finos(P,I,r,h=.0005,mn=.00000000006):
    """jirones: lo que desaparece al «abrir» la pieza con radio r (láminas y flecos de menos de 2·r)"""
    d=nd.distance_transform_edt;o=P.min(0)-.004;n=np.ceil((P.max(0)+.004-o)/h).astype(int);A=dentro(P,I,o,h,n);op=d(~(d(A)*h>r))*h<r+.75*h;l,k=nd.label(A&~op,np.ones((3,3,3)));z=nd.sum(A&~op,l,range(1,k+1));T=np.isin(l,1+np.where(z*h**3>mn)[0])
    # solo los que asoman de verdad: alguna parte a más de 2 mm de lo macizo
    e=d(~op)*h;l,k=nd.label(T,np.ones((3,3,3)));m=nd.maximum(e,l,range(1,k+1));[print('    ',np.round((o+np.array(c)*h)*1e3),'sale mm',round(x*1e3,1),'mm³',round(v*h**3*1e9,1)) for c,x,v in zip(nd.center_of_mass(T,l,range(1,k+1)),m,nd.sum(T,l,range(1,k+1))) if x>.0012];T=np.isin(l,1+np.where(m>max(.002,2*r))[0]);print('  jirones',(m>max(.002,2*r)).sum(),'mL',round(T.sum()*h**3*1e6,2))
    return cierra((d(~T)-d(T))*h-.0010,o,h,1.5)
if __name__=='__main__':   # lo llama corazon.py (el Python de Blender no trae scipy):  corazon_voxel.py <malla.npz> <radio m>
    import sys;q=np.load(sys.argv[1]);P,I=finos(q['P'],q['I'],float(sys.argv[2]));np.savez(sys.argv[1],P=P,I=I)
