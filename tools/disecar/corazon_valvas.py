# Valvas de la mitral y la tricúspide con sus dos posiciones, abierta (la del HRA) y cerrada (_b), y cuerdas que las siguen. Se importa desde corazon_partes.py.
# La pared abierta no se inventa: cada valva se corta en meridianos (semiplanos por el eje de la válvula) y se guarda su contorno tal cual, por la cara auricular y por la ventricular.
# Posición cerrada: la base no se mueve (mismo punto y misma tangente que abierta); la cara auricular va del anillo a la línea de coaptación, hundida hacia el ventrículo, y allí baja pegada
# a la valva de enfrente. La línea de coaptación reparte el diámetro según lo que mide cada valva (mitral) o une las tres comisuras con el centro (tricúspide).
import numpy as np,trimesh
from scipy.spatial import cKDTree
from corazon_util import *
ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((np.asarray(x,float)-a)/(b-a),0,1))
def arco(P): d=np.linalg.norm(np.diff(P,axis=0),axis=1);return np.concatenate([[0],np.cumsum(d)])
def rem(P,s):
    """polilínea P evaluada en las fracciones de longitud s"""
    a=arco(P);a/=a[-1];return np.stack([np.interp(s,a,P[:,k]) for k in range(P.shape[1])],1)
def suave(X,n,cerrado=True):
    for _ in range(n): X=.5*X+.25*(np.roll(X,1,0)+np.roll(X,-1,0))
    return X
class Valvula:
    NS=22
    def __init__(s,P,I,c,ax,comis,noms,COAP=.0045,HUND=.0055,une=None):
        # une=(θ0,θc,θ1,L): tramo en el que la malla del HRA salta de golpe de una valva larga a una corta (comisura septal de la tricúspide); se rellena con tejido que baja hasta L en θc
        s.c=c;s.ax=ax;s.e1=nr(np.cross(ax,[0,1,0]));s.e2=np.cross(ax,s.e1);s.noms=noms;s.T=trimesh.Trimesh(*suelda(P,I),process=False)
        # columnas: 2,5° aprox., con las comisuras exactas y el centro de cada valva
        A=[];s.val=[]
        for q,(a,b) in enumerate(comis):
            n=2*round((b-a)/2.5/2);t=np.linspace(a,b,n+1);s.val.append((len(A),n));A+=list(t[:-1])
        s.A=np.radians(A);s.N=len(A);v=.5-.5*np.cos(np.pi*np.linspace(0,1,s.NS));s.S=.35*v+.65*np.linspace(0,1,s.NS)
        In=[];Ou=[]
        s.tri=une is not None
        if s.tri: bs=s.bases()
        for j,th in enumerate(s.A):
            i,o=s.meridiano(th,bs[j] if s.tri else None);In.append(i);Ou.append(o)
        s.I0=np.array(In);s.O0=np.array(Ou)
        if s.tri: s.rellena(*une)
        s.cierra(COAP,HUND)
    def lazo(s,th):
        """contorno del meridiano: el más largo de los que llegan a la base (una lengüeta que cuelga por encima no cuenta)"""
        d=s.e1*np.cos(th)+s.e2*np.sin(th);n=np.cross(s.ax,d);l=[]
        for L in s.T.section(plane_origin=s.c,plane_normal=n).discrete:
            L=np.asarray(L)
            if ((L-s.c)@d).mean()>0 and np.allclose(L[0],L[-1]) and arco(L)[-1]>.004: l.append(L[:-1])
        r=[((L-s.c)@d).max() for L in l];return l[int(np.argmax(r))],d
    def bases(s):
        """punto de la base de cada meridiano: entre los más alejados de la punta, la sucesión que menos salta de uno al siguiente"""
        K=[];Co=[]
        for th in s.A:
            L,d=s.lazo(th);X=np.stack([(L-s.c)@d,(L-s.c)@s.ax],1);t=np.argmax(X[:,1]-X[:,0]*.8);q=np.linalg.norm(X-X[t],axis=1);k=np.where(q>q.max()*.72)[0];K.append((L[k],k,q.max()-q[k]))
        N=len(K);best=None
        for ini in range(0,len(K[0][0]),max(1,len(K[0][0])//10)):
            c=np.full(len(K[0][0]),1e9);c[ini]=K[0][2][ini]*.15;pr=[]
            for j in range(1,N+1):
                A,B=K[j-1][0],K[j%N][0];m=c[None]+np.maximum(0,np.linalg.norm(B[:,None]-A[None],axis=2)-.0008)*2;b=m.argmin(1);pr.append(b);c=m.min(1)+K[j%N][2]*.15
            if best is None or c[ini]<best[0]: best=(c[ini],ini,pr)
        _,i,pr=best;o=[0]*N
        for j in range(N,0,-1): o[j%N]=int(K[j%N][1][i]);i=pr[j-1][i]
        return o
    def rellena(s,a,m,b,Lm):
        """entre los meridianos a y b (grados) el perfil pasa de uno a otro de forma continua y con la longitud mínima Lm en m"""
        g=np.degrees(s.A);ia,im,ib=[int(np.argmin(np.abs((g-x+180)%360-180))) for x in (a,m,b)];n=(ib-ia)%s.N;nm=(im-ia)%s.N
        def cil(P,j): d=s.e1*np.cos(s.A[j])+s.e2*np.sin(s.A[j]);return np.stack([(P-s.c)@d,(P-s.c)@s.ax],-1)
        for M in ('I0','O0'):
            Z=getattr(s,M);A,B=cil(Z[ia],ia),cil(Z[ib],ib)
            for q in range(1,n):
                j=(ia+q)%s.N;t=q/n;C=A*(1-ss(0,1,t))+B*ss(0,1,t);L=arco(C)[-1];La=arco(cil(Z[ia],ia))[-1];Lb=arco(cil(Z[ib],ib))[-1]
                w=1-abs(q-nm)/(nm if q<nm else n-nm);Lq=((La if q<nm else Lb)*(1-w)+Lm*w);f=min(1,Lq/L);C=rem(C,s.S*f);d=s.e1*np.cos(s.A[j])+s.e2*np.sin(s.A[j]);Z[j]=s.c+C@np.stack([d,s.ax])
        # al acortar, las dos caras vuelven a juntarse en el borde
        for q in range(1,n):
            j=(ia+q)%s.N;w=ss(.7,1,s.S)[:,None];e=.5*(s.I0[j]+s.O0[j]);h=s.O0[j]-s.I0[j];k=np.linalg.norm(h[-1])>2e-5
            if k: s.O0[j]=s.O0[j]-h*w**2*.98
        print('   comisura rellenada: meridianos',ia,im,ib)
    def meridiano(s,th,base=None):
        d=s.e1*np.cos(th)+s.e2*np.sin(th);n=np.cross(s.ax,d);best=None
        for L in s.T.section(plane_origin=s.c,plane_normal=n).discrete:
            L=np.asarray(L);r=(L-s.c)@d
            if r.mean()<0 or not np.allclose(L[0],L[-1]): continue
            if best is None or arco(L)[-1]>arco(best)[-1]: best=L
        L=best[:-1] if base is None else s.lazo(th)[0];X=np.stack([(L-s.c)@d,(L-s.c)@s.ax],1);tip=np.argmax(X[:,1]-X[:,0]*.8);b=np.argmax(np.linalg.norm(X-X[tip],axis=1)) if base is None else base
        a_,b_=sorted((tip,b));c1=X[a_:b_+1];c2=np.concatenate([X[b_:],X[:a_+1]])
        if a_==tip: c1=c1[::-1]
        else: c2=c2[::-1]
        t=X[tip]-X[b];up=np.array([-t[1],t[0]]);up=up if up[0]<0 else -up
        if (c1.mean(0)-c2.mean(0))@up<0: c1,c2=c2,c1
        f=lambda c:s.c+rem(c,s.S)@np.stack([d,s.ax]);return f(c1),f(c2)
    def cierra(s,COAP,HUND):
        N,ax=s.N,s.ax
        # tapa de la base: tramo de la cara auricular apoyado en la pared, desde el borde hasta donde empieza la valva propiamente dicha; queda rígido
        ab=np.array([arco(x) for x in s.I0]);lc=np.zeros(N)
        for j in range(N):
            tg=nr(np.diff(s.I0[j],axis=0));ch=nr(s.I0[j,-1]-s.I0[j,s.NS//3]);k=0
            while k<s.NS//2 and tg[k]@ch<.8: k+=1
            lc[j]=ab[j,k]
        lc=suave(np.maximum.reduce([np.roll(lc,q) for q in (-1,0,1)])[:,None],4)[:,0]+.0006;s.lc=lc
        pt_=lambda j,x:np.array([np.interp(x,ab[j],s.I0[j,:,k]) for k in range(3)]);Q=np.array([pt_(j,lc[j]) for j in range(N)])
        B=suave(Q,2);L=ab[:,-1]-lc;L=suave(L[:,None],3)[:,0];hor=lambda v:v-(v@ax)[...,None]*ax
        K=np.zeros((N,3));T=np.zeros((N,3));u=np.zeros(N) # línea de coaptación, su tangente, y avance 0–1 comisura → centro
        idx=lambda q,j:(s.val[q][0]+j)%N
        if len(s.val)==2:
            M=400;w=np.linspace(0,1,M);an=[]
            for q in (0,1):
                j=idx(q,np.arange(s.val[q][1]+1));an.append((rem(B[j],w),np.interp(w,arco(B[j])/arco(B[j])[-1],L[j])))
            Ba,La=an[0];Bp,Lp=an[1][0][::-1],an[1][1][::-1];f=(La/(La+Lp));f=suave(f[:,None],0)[:,0];ln=Ba+(Bp-Ba)*f[:,None];ln+=ax*(HUND*np.sin(np.pi*w)**.8)[:,None]
            for q in (0,1):
                n=s.val[q][1];j=idx(q,np.arange(n+1));x=arco(B[j]);x/=x[-1];g=ln if q==0 else ln[::-1]
                K[j[:-1]]=np.stack([np.interp(x[:-1],w,g[:,k]) for k in range(3)],1);dg=nr(np.gradient(hor(g),axis=0));T[j[:-1]]=nr(np.stack([np.interp(x[:-1],w,dg[:,k]) for k in range(3)],1));u[j[:-1]]=1-np.abs(2*x[:-1]-1)
            s.linea=[ln]
        else:
            # centro: el que iguala el estiramiento de las tres valvas en su mitad
            m=[idx(q,s.val[q][1]//2) for q in range(3)];O=B[m].mean(0)
            for _ in range(400):
                d=np.array([np.linalg.norm(hor(O-B[k]))/L[k] for k in m]);O=O+sum((x-d.mean())*nr(hor(B[k]-O))*.0004 for x,k in zip(d,m))
            O=O+ax*((B[m].mean(0)-O)@ax+HUND);s.O=O;s.linea=[]
            for q in range(3):
                n=s.val[q][1];j=idx(q,np.arange(n+1));x=arco(B[j]);h=n//2;Ca,Cb=B[j[0]],B[j[-1]];y=arco(s.I0[j,-1])/arco(s.I0[j,-1])[-1]*x[-1] # el reparto por la línea atiende a la base y al borde libre, para no estirar un tramo más que otro
                for l,r in ((0,h),(h,n)): x[l:r+1]=x[l]+(x[r]-x[l])*(.45*(x[l:r+1]-x[l])/(x[r]-x[l])+.55*(y[l:r+1]-y[l])/(y[r]-y[l]))
                for k in range(n):
                    if k<=h: z=x[k]/x[h];C0=Ca;sg=1
                    else: z=(x[-1]-x[k])/(x[-1]-x[h]);C0=Cb;sg=-1
                    pt=C0+(O-C0)*z;pt=pt+ax*(HUND*(np.sin(np.pi/2*z)**.8-z));K[j[k]]=pt;T[j[k]]=sg*nr(hor(O-C0));u[j[k]]=z
                s.linea.append(np.stack([Ca,O]))
        s.K=K;s.u=u;In=np.empty_like(s.I0);Nn=np.empty_like(s.I0);h=np.linalg.norm(s.O0-s.I0,axis=2)
        # hacia dónde queda la propia valva respecto de la línea de coaptación
        lado=np.cross(ax,T);lado*=np.sign(np.einsum('ij,ij->i',lado,hor(B-K)))[:,None]
        for q,(j0,n) in enumerate(s.val):  # en las comisuras el signo es ambiguo: se copia del vecino
            for a,b in ((j0,j0+1),): lado[a]=lado[a]
        if len(s.val)==3:
            for q,(j0,n) in enumerate(s.val): k=j0+n//2;lado[k]=nr(lado[k-1]+lado[(k+1)%N])*1.15
        for j in range(N):
            pt=lambda x:np.array([np.interp(x,ab[j],s.I0[j,:,k]) for k in range(3)])
            P0=pt(lc[j]);t0=nr(pt(lc[j]+.0012)-P0);D=np.linalg.norm(K[j]-P0);Lr=ab[j,-1]-lc[j];w=np.linspace(0,1,60)[:,None]
            tr=np.clip(Lr-D,COAP,None);dh=nr(hor(K[j]-P0));sal=nr(dh*.35+ax);m=D*.7
            if (K[j]-P0)@ax<.0005: K[j]=K[j]+ax*(.0005-(K[j]-P0)@ax)
            H=(2*w**3-3*w**2+1)*P0+(w**3-2*w**2+w)*t0*m+(-2*w**3+3*w**2)*K[j]+(w**3-w**2)*sal*m
            pts=np.concatenate([H,K[j]+ax*tr*np.linspace(0,1,20)[1:,None]]);x=(ab[j]-lc[j])/Lr
            In[j]=np.where((x>0)[:,None],rem(pts,np.clip(x,0,1)),s.I0[j])
            zc=ss(-.002,.001,(In[j]-K[j])@ax)*ss(0,.12,u[j])*(x>0);In[j]+=lado[j]*.00007*zc[:,None]  # separación mínima, para que las dos caras no se confundan al dibujar
        # espesor: el mismo que abierta, hacia el ventrículo; la dirección sale de la superficie cerrada y junto al anillo es la de la valva abierta
        X=(ab-lc[:,None])/(ab[:,-1:]-lc[:,None]);du=np.roll(In,-1,0)-np.roll(In,1,0);dv=np.gradient(In,axis=1);Nn=np.cross(du,dv);Nn*=np.sign(np.median((Nn*ax).sum(2)));Nn=Nn/np.median(np.linalg.norm(Nn,axis=2));lon=np.linalg.norm(Nn,axis=2,keepdims=True);Nn=Nn/(1+lon)
        zc=ss(-.004,.0005,((In-K[:,None])@ax))[...,None]*ss(0,.1,u)[:,None,None];Nn=Nn*(1-zc)+.5*lado[:,None]*zc+.02*nr(hor(Q-s.c))[:,None]
        for _ in range(3):
            Nn=.5*Nn+.25*(np.roll(Nn,1,0)+np.roll(Nn,-1,0));E=np.pad(Nn,((0,0),(1,1),(0,0)),'edge');Nn=.5*Nn+.25*(E[:,2:]+E[:,:-2])
        Nn=nr(Nn);n0=(s.O0-s.I0)/(h[...,None]+1e-12);wb=ss(0,.25,X)[...,None];Nn=nr(n0*(1-wb)+Nn*wb)
        s.I1=In;s.O1=In+Nn*h[...,None]
        # la cara ventricular junto a la base no se mueve
        w0=ss(.03,.15,X)[...,None];s.O1=s.O0*(1-w0)+s.O1*w0;s.X=X
        # y ninguna de las dos caras cruza a la otra: la ventricular queda siempre al menos a medio espesor por debajo de la auricular
        for _ in range(6 if len(s.val)==3 else 0):   # en la mitral no hace falta y la arrugaría
            n=np.cross(np.roll(s.I1,-1,0)-np.roll(s.I1,1,0),np.gradient(s.I1,axis=1));n=nr(n+1e-14);n*=np.sign(np.median(np.einsum('ijk,ijk->ij',n,s.O1-s.I1)))
            f=np.maximum(0,.55*h-np.einsum('ijk,ijk->ij',s.O1-s.I1,n))*ss(.0,.06,X)*(1-ss(.6,.8,X))*(X>0);f=np.maximum(f,.25*(np.roll(f,1,0)+np.roll(f,-1,0)+np.pad(f,((0,0),(1,0)))[:,:-1]+np.pad(f,((0,0),(0,1)))[:,1:]));s.O1=s.O1+n*(f*ss(.0,.06,X))[...,None]
    def pieza(s,q):
        """malla cerrada de una valva: (abierta, cerrada, triángulos)"""
        j0,n=s.val[q];J=(j0+np.arange(n+1))%s.N;NS=s.NS;V0=np.concatenate([s.I0[J].reshape(-1,3),s.O0[J].reshape(-1,3)]);V1=np.concatenate([s.I1[J].reshape(-1,3),s.O1[J].reshape(-1,3)]);o=(n+1)*NS;id=lambda i,k,c:c*o+i*NS+k;T=[]
        for i in range(n):
            for k in range(NS-1):
                a,b,c,d=id(i,k,0),id(i+1,k,0),id(i+1,k+1,0),id(i,k+1,0);T+=[[a,b,c],[a,c,d]];a,b,c,d=[x+o for x in (a,b,c,d)];T+=[[a,c,b],[a,d,c]]
            for k,f in ((0,1),(NS-1,0)):
                a,b,c,d=id(i,k,0),id(i+1,k,0),id(i+1,k,1),id(i,k,1);T+=[[a,c,b],[a,d,c]] if f else [[a,b,c],[a,c,d]]
        for i,f in ((0,0),(n,1)):
            for k in range(NS-1):
                a,b,c,d=id(i,k,0),id(i,k+1,0),id(i,k+1,1),id(i,k,1);T+=[[a,c,b],[a,d,c]] if f else [[a,b,c],[a,c,d]]
        T=np.array(T);
        # los dos bordes acaban en el mismo punto por las dos caras: se funden
        V=np.concatenate([V0,V1],1);u,inv=np.unique(np.round(V0*1e6).astype(int),axis=0,return_inverse=True);inv=inv.ravel();f=np.zeros(len(u),int);f[inv]=np.arange(len(V0));T=f[inv][T];T=T[(T[:,0]!=T[:,1])&(T[:,1]!=T[:,2])&(T[:,0]!=T[:,2])];us,T=np.unique(T,return_inverse=True);T=T.reshape(-1,3);V0,V1=V0[us],V1[us]
        if vol(V0,T)<0: T=T[:,::-1]
        return V0,V1,T
def cuerdas(P,V0,V1,PAP):
    """posición cerrada de las cuerdas: junto a la valva se mueven con ella y en el papilar no se mueven; el campo es continuo y las ramas no se sueltan"""
    kv,kp=cKDTree(V0),cKDTree(PAP);a=kv.query(P)[0];b=kp.query(P)[0];a=np.maximum(0,a-.0004);b=np.maximum(0,b-.0004);W=b/(a+b+1e-9);D=V1-V0;o=np.empty_like(P)
    for i,p in enumerate(P):
        r=.0006+.007*(1-W[i])+a[i];d=np.linalg.norm(V0-p,axis=1);g=np.exp(-((d-d.min())/r)**2);o[i]=p+W[i]*(g[:,None]*D).sum(0)/g.sum()
    return o,W
