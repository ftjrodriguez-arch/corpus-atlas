import json,os,numpy as np
from PIL import Image,ImageDraw
D=os.environ.get('ZONAS_DIR','X:/tmp/corpus-v173/ZONAS').rstrip('/')+'/'   # mallas volcadas por volcar.js y dibujos de control
_c={}
def carga(t):
    if t not in _c:_c[t]={m['id']:m for m in json.load(open(D+'malla_%s.json'%t,encoding='utf8'))}
    return _c[t]
def malla(t,i):
    m=carga(t)[i]['g'];P=np.array(m['P'],float).reshape(-1,3);I=np.array(m['I']).reshape(-1,3);return P,I
def suelda(P,I,q=1e5):
    k=np.round(P*q).astype(np.int64);_,a,b=np.unique(k,axis=0,return_index=True,return_inverse=True);J=b.reshape(-1)[I];J=J[(J[:,0]!=J[:,1])&(J[:,1]!=J[:,2])&(J[:,0]!=J[:,2])];return P[a],J
def normales(P,I):
    f=np.cross(P[I[:,1]]-P[I[:,0]],P[I[:,2]]-P[I[:,0]]);n=np.zeros_like(P)
    for k in range(3):np.add.at(n,I[:,k],f)
    return n/np.maximum(np.linalg.norm(n,axis=1,keepdims=True),1e-12)
def cerca_tri(Q,P,I,chunk=200):
    """distancia, punto y normal de cara del triángulo más cercano (fuerza bruta con prefiltro)"""
    A,B,C=P[I[:,0]],P[I[:,1]],P[I[:,2]];ce=(A+B+C)/3;ra=np.max([np.linalg.norm(X-ce,axis=1) for X in (A,B,C)],axis=0);N=np.cross(B-A,C-A);N/=np.maximum(np.linalg.norm(N,axis=1,keepdims=True),1e-15)
    d=np.empty(len(Q));pt=np.empty((len(Q),3));nn=np.empty((len(Q),3))
    for i,q in enumerate(Q):
        l=np.linalg.norm(ce-q,axis=1);u=(l+ra).min();s=np.where(l-ra<=u)[0];p=_tri(q,A[s],B[s],C[s]);e=np.linalg.norm(p-q,axis=1);j=e.argmin();k=np.where(e<=e[j]+1e-9)[0]
        d[i]=e[j];pt[i]=p[j];w=N[s[k]].sum(0);nn[i]=w/max(np.linalg.norm(w),1e-12)
    return d,pt,nn
def _tri(q,a,b,c):
    ab,ac,ap=b-a,c-a,q-a;D=lambda x,y:(x*y).sum(1)
    d1,d2=D(ab,ap),D(ac,ap);bp=q-b;d3,d4=D(ab,bp),D(ac,bp);cp=q-c;d5,d6=D(ab,cp),D(ac,cp)
    va,vb,vc=d3*d6-d5*d4,d5*d2-d1*d6,d1*d4-d3*d2;s=np.where(np.abs(va+vb+vc)<1e-30,1,va+vb+vc);r=a+ab*(vb/s)[:,None]+ac*(vc/s)[:,None];dn=lambda x:np.where(np.abs(x)<1e-30,1,x)
    def put(m,v):r[m]=v[m]
    m=(va<=0)&(d4-d3>=0)&(d5-d6>=0);put(m,b+(c-b)*((d4-d3)/dn(d4-d3+d5-d6))[:,None])
    m=(vb<=0)&(d2>=0)&(d6<=0);put(m,a+ac*(d2/dn(d2-d6))[:,None])
    m=(vc<=0)&(d1>=0)&(d3<=0);put(m,a+ab*(d1/dn(d1-d3))[:,None])
    put((d6>=0)&(d5<=d6),c);put((d3>=0)&(d4<=d3),b);put((d1<=0)&(d2<=0),a);return r
def pinta(caps,caja,px,dirz=-1,luz=(.4,.5,1)):
    """ortográfica desde atrás (dirz=-1) : a la derecha de la imagen, el lado derecho del cuerpo (x negativa). caps: (P,I,color)"""
    x0,x1,y0,y1=caja;W=int((x1-x0)*px);H=int((y1-y0)*px);zb=np.full((H,W),1e9);im=np.zeros((H,W,3));im[:]=(18,22,28)
    L=np.array(luz,float);L/=np.linalg.norm(L)
    for P,I,col in caps:
        U=(-P[:,0]-x0)*px;V=(y1-P[:,1])*px;Z=P[:,2]
        for t in I:
            u,v,z=U[t],V[t],Z[t];a=max(int(np.floor(u.min())),0);b=min(int(np.ceil(u.max())),W-1);c=max(int(np.floor(v.min())),0);d=min(int(np.ceil(v.max())),H-1)
            if a>b or c>d:continue
            det=(v[1]-v[2])*(u[0]-u[2])+(u[2]-u[1])*(v[0]-v[2])
            if abs(det)<1e-9:continue
            gx,gy=np.meshgrid(np.arange(a,b+1),np.arange(c,d+1));w0=((v[1]-v[2])*(gx-u[2])+(u[2]-u[1])*(gy-v[2]))/det;w1=((v[2]-v[0])*(gx-u[2])+(u[0]-u[2])*(gy-v[2]))/det;w2=1-w0-w1
            q=(w0>=-1e-6)&(w1>=-1e-6)&(w2>=-1e-6);zz=w0*z[0]+w1*z[1]+w2*z[2];s=zb[c:d+1,a:b+1];q&=zz<s
            n=np.cross(P[t[1]]-P[t[0]],P[t[2]]-P[t[0]]);n/=max(np.linalg.norm(n),1e-15);l=.25+.75*abs(n@(L*np.array([-1,1,-1])));s[q]=zz[q];im[c:d+1,a:b+1][q]=np.array(col)*l
    o=Image.fromarray(im.clip(0,255).astype(np.uint8));g=ImageDraw.Draw(o)
    s=.01
    for k in range(int(np.ceil(x0/s)),int(x1/s)+1):g.line([((k*s-x0)*px,0),((k*s-x0)*px,H)],fill=(70,90,130));g.text(((k*s-x0)*px+2,2),'%d'%(-k*10),fill=(255,255,0))
    for k in range(int(np.ceil(y0/s)),int(y1/s)+1):g.line([(0,(y1-k*s)*px),(W,(y1-k*s)*px)],fill=(70,90,130));g.text((2,(y1-k*s)*px),'%d'%(k*10),fill=(255,255,0))
    return o
