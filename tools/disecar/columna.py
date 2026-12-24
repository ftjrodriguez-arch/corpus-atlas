# Columna para «Disecar»: huesos del atlas (Z-Anatomy / BodyParts3D) alisados y cerrados, y lo que falta modelado sobre ellos.
#  · huesos: distancia al hueso en rejilla de 0,6 mm, suavizada, y malla nueva cerrada (hueso liso, sin poros). Una vértebra por escena se parte en piezas con planos (columna_bl.py, Blender).
#  · discos: contorno y alturas medidos en los discos del atlas; la malla la hace disecar/columna.js, para poder deformarla.
#  · ligamentos: apoyados en el hueso con rayos (longitudinales, amarillo, interespinoso, supraespinoso) o por distancia a las dos carillas (cápsulas y cartílago).
#  · saco dural y nervios: eje del conducto vertebral y agujeros, apartados del hueso; los recorridos van en columna_datos.json.
# Uso:  python tools/disecar/columna.py mallas <atlas.npz> <t>      (npz: 'n62|P','n62|I'… de las mallas del catálogo, ver saca() abajo)
#       blender -b --factory-startup -P tools/disecar/columna_bl.py -- <t>
#       (columna_bl.py abre además el conducto de S1 en el sacro y repara las aristas abiertas)
#       python tools/disecar/columna.py junta <atlas.npz> <t> disecar/columna_datos.json ; GENQ=12 node tools/trailers/empaqueta.js disecar/modelos/columna.glb <t>/columna
# Python con numpy, scipy, trimesh y fast_simplification.
import numpy as np,sys,json,os
from scipy import ndimage as nd
from scipy.spatial import cKDTree
import fast_simplification as fs
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from corazon_voxel import dentro
mm=.001
ESC={
 'lum':dict(h=.0006,caja=([-.063,.862,-.106],[.126,.206,.128]),vert=[('L3','n64'),('L4','n62'),('L5','n63'),('S1','n156')],disc=[('L3L4','n1022'),('L4L5','n1023'),('L5S1','n1024')],
  corta={'S1':.9235},parte='L4',ycor=(.932,1.063),wlla=11,wllp=(4.5,7.5),supra=('L3','L4','L5'),amax=10.5,caps=3.3,
  eje=[[.914,-.081],[.922,-.0745],[.93,-.067],[.938,-.0600],[.946,-.0535],[.954,-.0475],[.97,-.0415],[.986,-.0365],[1.002,-.0310],[1.018,-.0285],[1.034,-.0275],[1.055,-.0245],[1.075,-.0252]],
  # raíces del lado izquierdo: puntos de paso (mm: x, y, z) desde que salen del saco hasta el nervio espinal; «g» = centro del ganglio. Se apartan luego del hueso y del disco
  raices={'L3':dict(p=[(5.5,1064,-25),(9,1055,-26),(13,1045,-27.5),(17.5,1040,-28),(24,1033,-24),(30,1023,-18),(34,1012,-12)],g=3),
          'L4':dict(p=[(6,1039,-27),(8.8,1030,-26.5),(12,1019,-29),(17,1011.5,-31),(24,1004,-29),(31,994,-24),(36,982,-18)],g=3),
          'L5':dict(p=[(6.3,1008,-29.5),(8.8,999,-31),(12.5,990,-34.5),(18.5,983,-35.5),(26,974,-33),(33,962,-28),(38,949,-19)],g=3),
          'S1':dict(p=[(6,976,-39.5),(7,965,-43.5),(8.3,956,-47.8),(11.5,948.8,-50),(16,943.5,-49),(20.3,938.5,-46),(22,932,-38),(24,926,-29),(26,919,-23)],g=3)},
  # conducto que le falta al sacro del atlas entre el conducto vertebral y el primer agujero anterior: x, y, z, radio (mm)
  tunel={'S1':[(6.5,951.5,-51.5,4),(11.5,948.8,-50.2,4.3),(16,943.5,-49.3,4.2),(20.3,938.5,-46,4),(22,932,-38,4),(23,929,-33,4.2)]},corteza=.95,des=4.5,
  saco=dict(y=(.9262,1.0635),ax=7.6,az=5.6,punta=.95)),
}
def campo(P,I,o,h,n):
    """distancia con signo a la malla; cerca de la superficie, medida al plano de la muestra más cercana (sin escalones)"""
    G=dentro(P,I,o,h,n)[:,:,:n[2]].astype(bool);G=nd.binary_closing(G,iterations=1)|G
    L,k=nd.label(G)
    if k>1: c=np.bincount(L.ravel());c[0]=0;G=L==c.argmax()
    G=nd.binary_fill_holes(G);d=np.where(G,-nd.distance_transform_edt(G)+.5,nd.distance_transform_edt(~G)-.5)*h
    f=np.cross(P[I[:,1]]-P[I[:,0]],P[I[:,2]]-P[I[:,0]]);ar=np.linalg.norm(f,axis=1);ok=ar>1e-12;T=P[I[ok]];f=f[ok]/ar[ok,None];q=np.maximum(1,np.ceil(ar[ok]/2/(.35*h*h*4))).astype(int).clip(1,60);i=np.repeat(np.arange(len(q)),q);r=np.random.default_rng(1).random((len(i),2));m=r.sum(1)>1;r[m]=1-r[m];S=T[i,0]+(T[i,1]-T[i,0])*r[:,:1]+(T[i,2]-T[i,0])*r[:,1:]
    K=np.argwhere(np.abs(d)<2.2*h);X=o+K*h;e,j=cKDTree(S).query(X,k=4);w=1/(e+.1*h);v=(np.einsum('ijk,ijk->ij',X[:,None]-S[j],f[i[j]])*w).sum(1)/w.sum(1);z=d[tuple(K.T)];d[tuple(K.T)]=np.where(np.abs(v)<3*h,np.clip(v,-e.min(1)-.2*h,e.min(1)+.2*h),z)
    return nd.gaussian_filter(d.astype(np.float32),1.1)
def redes(F,o,h,caras=None):
    """superficie F=0 (interior F<0) por redes de superficie: cerrada y con las caras hacia fuera"""
    F=np.pad(F,2,constant_values=1e-3);o=np.asarray(o)-2*h;S=F<0;n=np.array(F.shape)-1
    s=np.zeros(n,np.int8)
    for a in (0,1):
        for b in (0,1):
            for c in (0,1): s+=S[a:n[0]+a,b:n[1]+b,c:n[2]+c]
    V=np.argwhere((s>0)&(s<8));id_=np.full(n,-1);id_[tuple(V.T)]=np.arange(len(V));Q=np.zeros((len(V),3));w=np.zeros(len(V))
    es=[((a,b,c),e) for a in (0,1) for b in (0,1) for c in (0,1) for e in range(3) if (a,b,c)[e]==0]
    for p,e in es:
        A=V+np.array(p);B=A.copy();B[:,e]+=1;fa,fb=F[tuple(A.T)],F[tuple(B.T)];k=(fa<0)!=(fb<0);t=fa[k]/(fa[k]-fb[k]);X=np.array(p,float)+np.zeros((k.sum(),3));X[:,e]+=t;Q[k]+=X;w[k]+=1
    P=(V+Q/w[:,None])*h+o;T=[]
    for e in range(3):
        u,v=(e+1)%3,(e+2)%3;A=[slice(1,-1)]*3;A[e]=slice(0,-1);B=[slice(1,-1)]*3;B[e]=slice(1,None);a,b=S[tuple(A)],S[tuple(B)]
        for sg in (0,1):
            K=np.argwhere((a&~b) if sg==0 else (~a&b))+np.array([0 if i==e else 1 for i in range(3)]);du=np.eye(3,dtype=int)[u];dv=np.eye(3,dtype=int)[v]
            q=[id_[tuple((K-x).T)] for x in (du+dv,dv,0*du,du)]
            if sg: q=q[::-1]
            T+=[np.c_[q[0],q[1],q[2]],np.c_[q[0],q[2],q[3]]]
    return P,np.concatenate(T)
def normales(P,I):
    f=np.cross(P[I[:,1]]-P[I[:,0]],P[I[:,2]]-P[I[:,0]]);N=np.zeros_like(P)
    for k in range(3): np.add.at(N,I[:,k],f)
    return N/(np.linalg.norm(N,axis=1,keepdims=True)+1e-20)
def alisa(P,I,it=10,a=.5,b=-.53):
    n=len(P);E=np.concatenate([I[:,[0,1]],I[:,[1,2]],I[:,[2,0]]]);E=np.concatenate([E,E[:,::-1]]);c=np.bincount(E[:,0],minlength=n)[:,None]
    for _ in range(it):
        for k in (a,b): S=np.zeros_like(P);np.add.at(S,E[:,0],P[E[:,1]]);P=P+k*(S/np.maximum(c,1)-P)
    return P
def simple(P,I,obj):
    if len(I)<=obj: return P,I
    Q,J=fs.simplify((P*1000).astype(np.float32),I.astype(np.int32),target_count=obj);return Q.astype(float)/1000,J.astype(int)
def mayor(P,I,minimo=.2):
    import trimesh
    m=trimesh.Trimesh(P,I,process=False);cc=trimesh.graph.connected_component_labels(m.edges,node_count=len(P));k=np.bincount(cc);ok=k[cc]>=minimo*k.max();J=I[ok[I[:,0]]];u,i=np.unique(J,return_inverse=True);return P[u],i.reshape(-1,3)
def rejilla(F,B=None):
    """sólido cerrado entre dos hojas de la misma cuadrícula (a,b,3): la cara de F mira hacia fuera"""
    a,b,_=F.shape;P=np.concatenate([F.reshape(-1,3),B.reshape(-1,3)]);g=np.arange(a*b).reshape(a,b);q=lambda A,B_,C,D:np.concatenate([np.c_[A.ravel(),B_.ravel(),C.ravel()],np.c_[A.ravel(),C.ravel(),D.ravel()]])
    I=[q(g[:-1,:-1],g[1:,:-1],g[1:,1:],g[:-1,1:]),q(g[:-1,:-1],g[:-1,1:],g[1:,1:],g[1:,:-1])+a*b]
    bd=np.concatenate([g[:-1,0],g[-1,:-1],g[:0:-1,-1],g[0,:0:-1]]);sg=np.roll(bd,-1);I+=[np.c_[bd,bd+a*b,sg+a*b],np.c_[bd,sg+a*b,sg]];I=np.concatenate(I)
    v=np.einsum('ij,ij->i',P[I[:,0]],np.cross(P[I[:,1]],P[I[:,2]])).sum();return P,I if v>0 else I[:,::-1]
def capsulas(X,q):
    """distancia con signo a una cadena de conos redondeados q[(x,y,z,r)…], en metros"""
    d=np.full(X.shape[:-1],1e3)
    for a,b in zip(q[:-1],q[1:]):
        u=b[:3]-a[:3];t=np.clip(((X-a[:3])@u)/(u@u),0,1);d=np.minimum(d,np.linalg.norm(X-a[:3]-t[...,None]*u,axis=-1)-(a[3]+(b[3]-a[3])*t))
    return d
def une(a,b,k):
    """unión suave de dos campos"""
    h=np.clip(.5+.5*(b-a)/k,0,1);return b*(1-h)+a*h-k*h*(1-h)
class Escena:
    def __init__(s,k,A,tunel=True):
        s.k=k;c=s.c=ESC[k];s.h=c['h'];s.o=np.array(c['caja'][0]);s.n=(np.array(c['caja'][1])/s.h).astype(int);s.F={}
        for nm,i in c['vert']+c['disc']: s.F[nm]=campo(A[i+'|P'],A[i+'|I'],s.o,s.h,s.n)
        for nm,y in c['corta'].items(): Y=(s.o[1]+np.arange(s.n[1])*s.h)[None,:,None];s.F[nm]=np.maximum(s.F[nm],(y-Y).astype(np.float32))
        s.V=[v for v,_ in c['vert']];s.D=[d for d,_ in c['disc']]
        for a,b in zip(s.V[:-1],s.V[1:]):
            # las carillas del atlas se tocan o se cruzan: cada hueso se queda en su lado y entre los dos queda la interlínea articular (0,9 mm)
            A_,B_=s.F[a],s.F[b];s.F[a]=np.maximum(A_,(A_-B_)/2+.00045);s.F[b]=np.maximum(B_,(B_-A_)/2+.00045)
        X=np.stack(np.meshgrid(*[s.o[i]+np.arange(s.n[i])*s.h for i in range(3)],indexing='ij'),-1);s.X=X
        for v,q in (c.get('tunel',{}) if tunel else {}).items():
            Y=X.copy();Y[...,0]=np.abs(Y[...,0]);s.F[v]=np.maximum(s.F[v],-capsulas(Y,np.array(q)*mm)).astype(np.float32)
        s.H=np.minimum.reduce([s.F[v] for v in s.V]);s.U=np.minimum(s.H,np.minimum.reduce([s.F[d] for d in s.D]))
    def val(s,F,X): return nd.map_coordinates(F,((np.asarray(X)-s.o)/s.h).reshape(-1,3).T,order=1,mode='nearest').reshape(np.shape(X)[:-1])
    def rayo(s,F,X,d,L,paso=.0003):
        """distancia al primer punto con F<0 desde X hacia d; nan si no llega"""
        X=np.asarray(X,float);t=np.arange(0,L,paso);v=s.val(F,X[...,None,:]+t[:,None]*np.asarray(d,float));i=(v<0).argmax(-1);r=np.where((v<0).any(-1),t[i],np.nan);return r
    def eje(s,y): e=np.array(s.c['eje']);return np.interp(y,e[:,0],e[:,1])
def suaviza(z,s,ax=0):
    """gauss que salta los huecos (nan)"""
    ok=~np.isnan(z);a=nd.gaussian_filter1d(np.where(ok,z,0),s,axis=ax,mode='nearest');b=nd.gaussian_filter1d(ok.astype(float),s,axis=ax,mode='nearest');return a/np.maximum(b,1e-6)
def escena(k,A):
    E=Escena(k,A);c=E.c;h=E.h;R={};dat={'disc':{},'eje':c['eje']};print(k,E.n)
    entero=Escena(k,A,False) if c.get('tunel') else E  # el conducto lo abre Blender en la malla (columna_bl.py)
    for v in E.V:
        P,I=redes(entero.F[v],E.o,h);P=alisa(P,I,6);P,I=mayor(P,I);P,I=simple(P,I,15000 if v!='S1' else 17000);R[v]=(P,I)
        # esponjosa: la misma forma, metida lo que mide la cortical. En los cortes se ve el borde claro de la cortical alrededor
        P,I=redes(nd.gaussian_filter(E.F[v],.8)+c['corteza']*mm,E.o,h);P=alisa(P,I,6);P,I=mayor(P,I,.03);R['e'+v]=simple(P,I,7000)
    # discos: marco propio (eje de altura en el plano sagital), contorno R(θ) y alturas de las dos caras
    for j,d in enumerate(E.D):
        P=A[dict(c['disc'])[d]+'|P'];q=P.mean(0);q[0]=0;C=P-P.mean(0);w,U=np.linalg.eigh(C.T@C);u=U[:,0];u[0]=0;u/=np.linalg.norm(u)*np.sign(u[1]);f=np.cross([1.,0,0],u);NT=48
        F=E.F[d]
        for _ in range(3):
            a=E.rayo(-F,q+0*u,f,.03);b=E.rayo(-F,q+0*u,-f,.03);t=E.rayo(-F,q,u,.02);m=E.rayo(-F,q,-u,.02);q=q+f*(a-b)/2+u*(t-m)/2
        th=np.arange(NT)/NT*2*np.pi;dr=np.cos(th)[:,None]*np.array([1.,0,0])+np.sin(th)[:,None]*f  # θ=90° delante
        Rr=E.rayo(-F,np.repeat(q[None],NT,0)[:,None,:]*1.0,[0,0,0],.0003)[:,0]*0
        Rr=np.array([E.rayo(-F,q,x,.045) for x in dr]);Rr=nd.gaussian_filter1d(Rr,1,mode='wrap');Rr=(Rr+Rr[(NT//2-np.arange(NT))%NT])/2
        rs=[0,.25,.5,.7,.85,.96];T=[];B=[];des=c['des']*mm
        for r in rs:
            # el centro del disco va algo atrás (des), igual que en columna.js; las caras no pasan del hueso
            X=q+dr*(Rr*r)[:,None]-f*des*(1-r);hu=[E.rayo(E.H,X,w_,.02,.0001)-.00012 for w_ in (u,-u)];T.append(np.fmin(E.rayo(-F,X,u,.02),hu[0]));B.append(np.fmin(E.rayo(-F,X,-u,.02),hu[1]))
        T,B=np.array(T),np.array(B);sy=lambda M:(lambda Z:(Z+Z[:,(NT//2-np.arange(NT))%NT])/2)(nd.gaussian_filter1d(M,1.2,axis=1,mode='wrap'));T,B=sy(T),sy(B);T[0]=T[0].mean();B[0]=B[0].mean()
        rd=lambda M:np.round(M*1000,2).tolist();dat['disc'][d]=dict(des=des,o=np.round(q,5).tolist(),u=np.round(u,5).tolist(),f=np.round(f,5).tolist(),r=rs,R=rd(Rr),T=rd(T),B=rd(B));print(d,'centro',q.round(4),'ancho',round((Rr[0]+Rr[NT//2])*1000,1),'fondo',round((Rr[NT//4]+Rr[3*NT//4])*1000,1),'alto del/cen/post',[round((T[i,t]+B[i,t])*1000,1) for i,t in((4,NT//4),(0,0),(4,3*NT//4))])
    yd=[dat['disc'][d]['o'][1] for d in E.D];y0,y1=c['ycor'];ys=np.arange(y0,y1,.0014);s_=np.linspace(-1,1,15)
    # longitudinal anterior y posterior: cintas apoyadas en cuerpos y discos
    def cinta(anchos,dz,gr,ini):
        X=np.stack([anchos[:,None]*s_,np.repeat(ys[:,None],15,1),np.repeat(ini[:,None],15,1)],-1);t=E.rayo(E.U,X,[0,0,-dz],.06);z=X[...,2]-dz*t;hz=suaviza(z,.6);z=suaviza(z,.8);zs=suaviza(z,2.2);z=np.maximum(z,zs) if dz>0 else np.minimum(z,zs);z=nd.gaussian_filter1d(z,1,axis=1,mode='nearest') if dz>0 else nd.gaussian_filter1d(np.minimum(z,z[:,7:8]+.0022),1,axis=1,mode='nearest');hz=hz if dz>0 else np.minimum(hz,z+.0006)
        e=gr*np.sqrt(np.maximum(0,1-s_**4))+.00012;b=X.copy();b[...,2]=hz+dz*.0001;z=np.maximum(z,hz) if dz>0 else np.minimum(z,hz);a=X.copy();a[...,2]=z+dz*e;return rejilla(a,b)
    R['lla']=cinta(np.full(len(ys),c['wlla']*mm),1,.0013,np.full(len(ys),.03))
    w=c['wllp'][0]*mm+(c['wllp'][1]-c['wllp'][0])*mm*np.exp(-np.min([((ys-y)/.0045)**2 for y in yd],0));R['llp']=cinta(w,-1,.0010,E.eje(ys)-.004)
    for a,b in zip(E.V[:-1],E.V[1:]):
        n=a+b;Fa,Fb=E.F[a],E.F[b]
        # amarillo: de la cara anterior de la lámina de arriba al borde superior de la de abajo
        m=.5*(dat['disc'][n]['o'][1]);yc=np.arange(dat['disc'][n]['o'][1]-.026,dat['disc'][n]['o'][1]+.022,.0006);hs=[]
        for sg in (-1,1):
            xs=np.linspace(.8,c['amax'],12)*mm;X=np.stack([np.repeat(xs[None]*sg,len(yc),0),np.repeat(yc[:,None],12,1),np.repeat(E.eje(yc)[:,None],12,1)],-1);ta=E.rayo(Fa,X,[0,0,-1],.028);tb=E.rayo(Fb,X,[0,0,-1],.028);za,zb=X[...,2]-ta,X[...,2]-tb;NV=18;A_=np.full((NV,12,3),np.nan);B_=A_.copy()
            for i in range(12):
                ia=np.flatnonzero(~np.isnan(za[:,i]));ib=np.flatnonzero(~np.isnan(zb[:,i]))
                if len(ia)<3 or len(ib)<3: continue
                lo=ia[0];hi=ib[ib<lo+3][-1] if (ib<lo+3).any() else ib[-1]
                ya,yb=yc[min(lo+9,len(yc)-1)],yc[max(hi-3,0)];y=np.linspace(yb,ya,NV);kn=[(yc[max(hi-3,0)],zb[max(hi-3,0),i]),(yc[hi],zb[hi,i])]+[(yc[q],za[q,i]) for q in range(lo+1,min(lo+10,len(yc)),4)];kn=np.array([k for k in kn if not np.isnan(k[1])]);kn=kn[np.argsort(kn[:,0])];z=np.interp(y,kn[:,0],kn[:,1]);t=np.linspace(0,1,NV);e=np.sin(np.pi*np.clip(t*1.15,0,1))**.7;fa=.0003+.0016*e;at=.0003+.0014*np.exp(-((t-.32)/.22)**2);A_[:,i]=np.c_[np.full(NV,xs[i]*sg),y,z+fa];B_[:,i]=np.c_[np.full(NV,xs[i]*sg),y,z-at]
            ok=~np.isnan(A_[0,:,0]);A_,B_=A_[:,ok],B_[:,ok]
            for M in (A_,B_): M[...,1:]=nd.gaussian_filter1d(M[...,1:],1.3,axis=1,mode='nearest')
            hs.append(rejilla(A_,B_))
        R['ama_'+n]=(np.concatenate([hs[0][0],hs[1][0]]),np.concatenate([hs[0][1],hs[1][1]+len(hs[0][0])]))
        # interespinoso: lámina entre las dos espinosas
        tip=lambda F:E.o[2]+h*np.flatnonzero((F[int(round(-E.o[0]/h))]<0).any(0))[0]
        zt=max(tip(Fa),tip(Fb))+.002;yd_=dat['disc'][n]['o'][1];zz=np.arange(zt,E.eje(yd_)-.009,.0008);col=[]
        for z in zz:
            y=np.arange(yd_-.045,yd_+.03,.0004);X=np.c_[0*y,y,0*y+z];ia=np.flatnonzero(E.val(Fa,X)<0);ib=np.flatnonzero(E.val(Fb,X)<0);col.append((y[ib[-1]],y[ia[0]]) if len(ia) and len(ib) and .001<y[ia[0]]-y[ib[-1]]<.02 else (np.nan,np.nan))
        col=np.array(col);ok=~np.isnan(col[:,0])
        if ok.sum()>4:
            q=np.flatnonzero(ok);col=col[q[0]:q[-1]+1];zz=zz[q[0]:q[-1]+1];col=np.stack([suaviza(col[:,i],1) for i in (0,1)],1);v=np.linspace(-.04,1.04,14);Y=col[:,:1]+(col[:,1:]-col[:,:1])*v;g=.0013*np.minimum(1,np.minimum(np.arange(len(zz)),np.arange(len(zz))[::-1])/3+.15)[:,None]*(.75+.25*np.abs(2*v-1));Z=np.repeat(zz[:,None],14,1);R['int_'+n]=rejilla(np.stack([g+0*Y,Y,Z],-1),np.stack([-g+0*Y,Y,Z],-1))
        # cápsulas y cartílago articular: lo que está cerca de las dos carillas a la vez
        X0=E.o[0]+h*np.arange(E.n[0]);ej=E.eje(E.o[1]+h*np.arange(E.n[1]));Z0=E.o[2]+h*np.arange(E.n[2]);M=(np.abs(X0)[:,None,None]>c.get('xcap',.0075))&(Z0[None,None,:]<ej[None,:,None]-.0015)
        J=np.maximum(Fa,Fb);Hn=np.minimum(Fa,Fb);r=c['caps']*mm
        def pieza(F,ob,it=8):
            F=np.where(M,F,.001);q=np.argwhere(F<0);l,m_=q.min(0)-3,q.max(0)+4;G=nd.gaussian_filter(F[l[0]:m_[0],l[1]:m_[1],l[2]:m_[2]],.8);b=nd.binary_opening(G<0,np.ones((2,2,2)));G=np.where(b,G,np.maximum(G,.00008));P,I=redes(G,E.o+l*h,h);P=alisa(P,I,it);P,I=mayor(P,I,.35);return simple(P,I,ob)
        cart=np.maximum(J-.0011,-(Hn-.00005))
        R['cap_'+n]=pieza(np.maximum(np.maximum(J-r,-(Hn-.0003)),-(cart-.0004)),9000)
    # supraespinoso: cordón por las puntas de las espinosas
    pt=[]
    for v in c['supra']:
        F=E.F[v][int(round(-E.o[0]/h))]<0;zi=np.flatnonzero(F.any(0))[0];yi=np.flatnonzero(F[:,zi:zi+3].any(1));pt+=[(E.o[1]+h*yi[-1],E.o[2]+h*zi),(E.o[1]+h*yi[0],E.o[2]+h*zi)]
    pt=np.array(sorted(pt));y=np.arange(pt[0,0],pt[-1,0],.0012);z=nd.gaussian_filter1d(np.interp(y,pt[:,0],pt[:,1]),3,mode='nearest')-.0006;f=np.arange(17)/16*2*np.pi;kk=np.sqrt(np.clip(np.minimum(np.arange(len(y)),np.arange(len(y))[::-1])/4+.02,0,1))[:,None];Q=np.stack([.0032*kk*np.cos(f),np.repeat(y[:,None],17,1),z[:,None]+.0014*kk*np.sin(f)],-1);g=np.arange(len(y)*16).reshape(-1,16);G=np.c_[g,g[:,:1]];P=Q[:,:16].reshape(-1,3);I=np.concatenate([np.c_[G[:-1,:-1].ravel(),G[1:,:-1].ravel(),G[1:,1:].ravel()],np.c_[G[:-1,:-1].ravel(),G[1:,1:].ravel(),G[:-1,1:].ravel()]]);I=np.concatenate([I]+[np.c_[np.full(14,r_[0]),r_[1:-1],r_[2:]][:,::s] for r_,s in((g[0],1),(g[-1],-1))]);R['supra']=(P,I)
    v=np.einsum('ij,ij->i',P[I[:,0]],np.cross(P[I[:,1]],P[I[:,2]])).sum();R['supra']=(P,I if v>0 else I[:,::-1])
    # ningún ligamento entra en el hueso (se vería un jirón en los cortes)
    for n,U in [(n,E.U if n in('lla','llp') else E.H) for n in R if n.lstrip('e') not in E.V]:
        P,I=R[n];G=[np.gradient(U,E.h,axis=a) for a in range(3)]
        for _ in range(12):
            d=E.val(U,P);g=np.stack([E.val(a,P) for a in G],-1);g/=np.linalg.norm(g,axis=1,keepdims=True)+1e-9;P=P+np.clip(.00018-d,0,.0008)[:,None]*g
        R[n]=(P,I)
    return E,R,dat
def guarda(R,b):
    pl=[];o=0;f=open(b+'.bin','wb')
    for k,(P,I,N) in R.items():
        a=P.astype(np.float32).tobytes()+N.astype(np.float32).tobytes()+I.astype(np.uint32).tobytes();f.write(a);pl.append(dict(id=k,off=o,nv=len(P),ni=I.size,at={}));o+=len(a)
    json.dump(pl,open(b+'.json','w'));print(b,len(pl),'mallas',sum(p['nv'] for p in pl),'vértices')
if __name__=='__main__':
    que,atl,t=sys.argv[1:4];A=np.load(atl)
    if que=='mallas':
        D={}
        for k in ESC:
            E,R,d=escena(k,A);np.savez(f'{t}/{k}.npz',**{f'{n}|{q}':x for n,(P,I) in R.items() for q,x in (('P',P),('I',I))});D[k]=d
            for n,(P,I) in R.items(): e=np.sort(np.concatenate([I[:,[0,1]],I[:,[1,2]],I[:,[2,0]]]),1);u,c=np.unique(e,axis=0,return_counts=True);print(n,len(P),len(I),'abiertas',(c!=2).sum())
        json.dump(D,open(f'{t}/datos.json','w'));json.dump({k:c.get('tunel',{}) for k,c in ESC.items()},open(f'{t}/tuneles.json','w'))

    if que=='junta':
        sal=sys.argv[4];D=json.load(open(f'{t}/datos.json'));T={}
        for k in ESC:
            E=Escena(k,A);c=E.c;Z=np.load(f'{t}/{k}_bl.npz');Q=np.load(f'{t}/{k}_partes.npz');uso=lambda W,n:(W[n+'|P'],W[n+'|I'])
            for n in sorted({x.split('|')[0] for x in Z.files}): P,I=uso(Z,n);T[f'{k}_{n}']=(P,I,normales(P,I))
            base={e:(lambda x:(cKDTree(x[0]),x[2]))(T.pop(f'{k}_{e}{c["parte"]}')) for e in ('','e')}
            for n in sorted({x.split('|')[0] for x in Q.files}):
                # las tapas entran unas micras: dos caras en el mismo sitio dejarían jirones en los cortes. Cara de fuera: la normal de la vértebra entera (así no se ve la junta); tapas: normal propia, con sus vértices aparte
                P,I=uso(Q,n);C=Q[n+'|C'];K,N0=base['e' if n[0]=='e' else ''];u,i=np.unique(I[C==0],return_inverse=True);e,j=K.query(P[u],k=3);w=1/(e+1e-6);N=(N0[j]*w[...,None]).sum(1);N/=np.linalg.norm(N,axis=1,keepdims=True);v=P[I[C==1]].reshape(-1,3);J=np.arange(len(v)).reshape(-1,3);g=np.cross(v[1::3]-v[::3],v[2::3]-v[::3]);g/=np.linalg.norm(g,axis=1,keepdims=True)+1e-20
                w=v-np.repeat(g,3,0)*.00001;h3=np.repeat(g,3,0)
                if n[0]=='e': T[f'{k}_{n}']=(P[u],i.reshape(-1,3),N);T[f'{k}_t{n[1:]}']=(w,J,h3)  # tapas de la esponjosa, aparte: llevan otro material
                else: T[f'{k}_{n}']=(np.concatenate([P[u],w]),np.concatenate([i.reshape(-1,3),J+len(u)]),np.concatenate([N,h3]))
            G=[np.gradient(E.U,E.h,axis=a) for a in range(3)];r={}
            for n,q in c['raices'].items():
                p=np.array(q['p'])*mm;L=np.r_[0,np.cumsum(np.linalg.norm(np.diff(p,axis=0),axis=1))];from_=np.linspace(0,L[-1],41)
                from scipy.interpolate import PchipInterpolator as PC
                X=PC(L,p)(from_);gi=int(round(L[q['g']]/L[-1]*40));rad=np.interp(np.arange(41),[0,gi-4,gi,gi+5,40],[1.5,1.7,2.7,2.1,2.0])*mm
                for it in range(400):
                    d=E.val(E.U,X);g=np.stack([E.val(a,X) for a in G],-1);g/=np.linalg.norm(g,axis=1,keepdims=True)+1e-9;f=np.clip(rad+.0004-d,0,.0006)[:,None]*g
                    if 'libre' in q: f[X[:,1]<q['libre']*mm]=0
                    Y=X+.5*f;Y[1:-1]+=.3*((Y[:-2]+Y[2:])/2-Y[1:-1]);Y[0]=X[0];Y[-1]=X[-1];X=Y
                d=E.val(E.U,X)-rad;print(n,'holgura mín mm',(d.min()*1000).round(2),'en',X[d.argmin()].round(4),'ganglio',X[gi].round(4));r[n]=dict(p=np.round(X*1000,2).tolist(),r=np.round(rad*1000,2).tolist(),g=gi)
            D[k]['raices']=r;D[k]['saco']=c['saco'];D[k].pop('canal',None)
            # saco dural con la vaina de cada raíz hasta el ganglio, en una sola superficie
            sc=c['saco'];X=E.X;Y=X[...,1];kk=np.sqrt(np.clip((Y-sc['y'][0])/(sc['punta']-sc['y'][0]),.004,1));y1=E.o[1]+np.arange(E.n[1])*E.h;ez=nd.gaussian_filter1d(E.eje(y1),.004/E.h,mode='nearest')[None,:,None]
            a_,b_=sc['ax']*mm*kk,sc['az']*mm*kk;q=np.hypot(X[...,0]/a_,(X[...,2]-ez)/b_);S=((q-1)*np.minimum(a_,b_)).astype(np.float32);Xa=X.copy();Xa[...,0]=np.abs(Xa[...,0])
            for n,z in r.items():
                g=z['g']-2;q=np.c_[np.array(z['p'])[:g+1],np.array(z['r'])[:g+1]+np.linspace(1.1,.35,g+1)]*mm;S=une(S,capsulas(Xa,q[::3] if (g%3)==0 else np.r_[q[::3],q[-1:]]),.0028)
            S=np.maximum(S,-(E.H-.0002));S=np.maximum(S,Y-sc['y'][1]);S=np.maximum(S,sc['y'][0]-Y)
            P,I=redes(nd.gaussian_filter(S,.9),E.o,E.h);P=alisa(P,I,8);P,I=mayor(P,I);P,I=simple(P,I,9000);T[f'{k}_saco']=(P,I,normales(P,I))
        guarda(T,f'{t}/columna');json.dump(D,open(sal,'w'),separators=(',',':'),allow_nan=False);print(os.path.getsize(sal),'bytes de datos')
