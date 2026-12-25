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
 # cervical: C5-C7 enteras. El eje es el centro del conducto medido en el plano medio; las raíces salen de la médula y pasan por detrás de la arteria vertebral
 'cer':dict(h=.0005,caja=([-.040,1.4335,-.083],[.080,.0625,.090]),vert=[('C5','n45'),('C6','n43'),('C7','n46')],disc=[('C5C6','n1017'),('C6C7','n1018')],
  corta={},parte=None,ycor=(1.4465,1.4835),wlla=7.5,wllp=(3.5,5.5),supra=('C5','C6','C7'),amax=8,caps=5,capk=9,xcap=.0125,inter=.0003,yam=(.017,.013),kn=.72,sube=.006,abre=.0013,nace=.80,borde=1,vaina=11,
  eje=[[1.434,-.0355],[1.444,-.0322],[1.450,-.0302],[1.456,-.0280],[1.462,-.0264],[1.468,-.0254],[1.474,-.0247],[1.480,-.0236],[1.486,-.0225],[1.492,-.0215],[1.5,-.0205]],
  raices={'C6':dict(p=[(7.6,1475.2,-24),(10.8,1474.2,-22),(15.5,1473.2,-20.3),(20,1471.2,-20),(25,1467,-18.5),(30,1462,-14)],g=2),
          'C7':dict(p=[(7.6,1460.2,-26.4),(10.8,1459,-25),(15.5,1458.2,-24),(20,1456.8,-23.4),(24.5,1455.4,-21),(28.5,1452,-17.2),(31.5,1447.5,-14)],g=2)},
  # barra costal de C7: en el atlas acaba suelta y con dientes; se continúa hasta el tubérculo posterior y cierra el agujero transverso (Netter, lám. 20). x, y, z, radio (mm)
  puente={'C7':[(16.5,1449.6,-18.9,1.9),(21,1449.3,-18.9,1.7),(24.3,1449.6,-19.9,1.7),(27,1450.7,-22.4,1.8),(28.6,1452.6,-25.4,1.9)]},
  corteza=.7,des=1.0,arteria=('n2338',1.4395,1.4885),medula=(6.3,3.7,1.4385,1.491),
  saco=dict(y=(1.4405,1.4892),ax=8.6,az=5.6,punta=1.4406)),
}
SOLO=os.environ.get('ESC','').split(',') if os.environ.get('ESC') else list(ESC)  # ESC=cer: rehace solo esa escena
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
            A_,B_=s.F[a],s.F[b];g_=c.get('inter',.00045);s.F[a]=np.maximum(A_,(A_-B_)/2+g_);s.F[b]=np.maximum(B_,(B_-A_)/2+g_)
        s.C=[]
        for nm,ids,vs in c.get('cost',[]):
            # costilla: las dos del nivel en un campo; entre cada una y sus vértebras queda la interlínea
            s.C.append(nm);g_=c['icost'];F=None
            for i in ids:
                # la costilla entera no cabe en la caja: se mide en una mayor y se recorta por el plano «corte» (|x|, y, z; normal hacia el lado que se quita)
                P=A[i+'|P'];a_=np.maximum(0,np.ceil((s.o-P.min(0))/s.h).astype(int)+4);b_=np.maximum(0,np.ceil((P.max(0)-s.o)/s.h).astype(int)-s.n+4);a_[2]=b_[2]=0
                G=campo(P,A[i+'|I'],s.o-a_*s.h,s.h,s.n+a_+b_)[tuple(slice(u,u+n) for u,n in zip(a_,s.n))];F=G if F is None else np.minimum(F,G)
            q=c['corte'][nm];ax=[s.o[i]+np.arange(s.n[i])*s.h for i in range(3)];N=np.array(q[3:])/np.linalg.norm(q[3:]);F=np.maximum(F,((np.abs(ax[0])-q[0])*N[0])[:,None,None]+((ax[1]-q[1])*N[1])[None,:,None]+((ax[2]-q[2])*N[2])[None,None,:]).astype(np.float32)
            for v in vs: V_=s.F[v];s.F[v]=np.maximum(V_,(V_-F)/2+g_);F=np.maximum(F,(F-V_)/2+g_)
            s.F[nm]=F
        X=np.stack(np.meshgrid(*[s.o[i]+np.arange(s.n[i])*s.h for i in range(3)],indexing='ij'),-1);s.X=X
        for v,q in c.get('puente',{}).items(): Y=X.copy();Y[...,0]=np.abs(Y[...,0]);s.F[v]=une(s.F[v],capsulas(Y,np.array(q)*mm),.0012).astype(np.float32)
        for v,q in (c.get('tunel',{}) if tunel else {}).items():
            Y=X.copy();Y[...,0]=np.abs(Y[...,0]);s.F[v]=np.maximum(s.F[v],-capsulas(Y,np.array(q)*mm)).astype(np.float32)
        s.H=np.minimum.reduce([s.F[v] for v in s.V+s.C]);s.U=np.minimum(s.H,np.minimum.reduce([s.F[d] for d in s.D]))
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
    for v in E.V+E.C:
        P,I=redes(entero.F[v],E.o,h);P=alisa(P,I,6);P,I=mayor(P,I);P,I=simple(P,I,15000 if v!='S1' else 17000);R[v]=(P,I)
        # esponjosa: la misma forma, metida lo que mide la cortical. En los cortes se ve el borde claro de la cortical alrededor
        P,I=redes(nd.gaussian_filter(E.F[v],.8)+c['corteza']*mm,E.o,h);P=alisa(P,I,6);P,I=mayor(P,I,.03);R['e'+v]=simple(P,I,7000)
    # discos: marco propio (eje de altura en el plano sagital), contorno R(θ) y alturas de las dos caras
    for j,d in enumerate(E.D):
        P=A[dict(c['disc'])[d]+'|P'];q=P.mean(0);q[0]=0;C=P-P.mean(0);w,U=np.linalg.eigh(C.T@C);u=U[:,0];u[0]=0;u/=np.linalg.norm(u)*np.sign(u[1]);f=np.cross([1.,0,0],u);NT=48
        F=E.F[d]
        for _ in range(3):
            a=E.rayo(-F,q+0*u,f,.03);b=E.rayo(-F,q+0*u,-f,.03);t=E.rayo(-F,q,u,.02);m=E.rayo(-F,q,-u,.02);q=q+f*(a-b)/2+u*(t-m)/2
        if c.get('borde'):
            # el eje del disco sigue el hueco real entre los dos cuerpos (recta por el punto medio del hueco, de delante a atrás): en C6-C7 el disco del atlas va menos inclinado que el hueco
            a_,b_=E.F[E.V[j]],E.F[E.V[j+1]];wv=np.arange(-.007,.007,.0001)
            for _ in range(3):
                sv=np.linspace(-.0088,.0062,16);W=q+f*sv[:,None,None]+u*wv[None,:,None];A_,B_=E.val(a_,W)<0,E.val(b_,W)<0;ok=A_.any(1)&B_.any(1);wa=wv[A_.argmax(1)];wb=wv[len(wv)-1-B_[:,::-1].argmax(1)];ok&=wa>wb;k1,k0=np.polyfit(sv[ok],((wa+wb)/2)[ok],1);q=q+u*k0;f=f+u*k1;f/=np.linalg.norm(f);u=np.cross(f,[1.,0,0]);u*=np.sign(u[1])
            print(d,'hueco: columnas',ok.sum(),'giro final',round(float(k1),4),'alto mm',((wa-wb)[ok]*1e3).round(1))
        th=np.arange(NT)/NT*2*np.pi;dr=np.cos(th)[:,None]*np.array([1.,0,0])+np.sin(th)[:,None]*f  # θ=90° delante
        Rr=E.rayo(-F,np.repeat(q[None],NT,0)[:,None,:]*1.0,[0,0,0],.0003)[:,0]*0
        Rr=np.array([E.rayo(-F,q,x,.045) for x in dr]);Rr=nd.gaussian_filter1d(Rr,1,mode='wrap');Rr=(Rr+Rr[(NT//2-np.arange(NT))%NT])/2
        if c.get('borde'):
            # el disco cervical del atlas se queda corto por detrás (hasta 3,8 mm en C6-C7): se lleva hasta el reborde de las dos vértebras
            a_,b_=E.F[E.V[j]],E.F[E.V[j+1]];rr=np.arange(.004,.016,.0002);W=q+dr[:,None]*rr[None,:,None];ex=[]
            for B_,w_ in ((a_,u),(b_,-u)): v_=E.val(B_,W+w_*.0042)<0;ex.append(rr[len(rr)-1-v_[:,::-1].argmax(1)]*v_.any(1))
            Rb=np.minimum(*ex)-.0003;pe=np.clip((-np.sin(th)-.35)/.3,0,1);nu_=Rr+pe*np.clip(Rb-Rr,0,.005);nu_=nd.gaussian_filter1d(nu_,1.2,mode='wrap');nu_=(nu_+nu_[(NT//2-np.arange(NT))%NT])/2;print(d,'borde de atrás mm',(Rr[3*NT//4]*1e3).round(2),'->',(nu_[3*NT//4]*1e3).round(2));Rr=nu_
        rs=[0,.25,.5,.7,.85,.96];T=[];B=[];des=c['des']*mm
        for r in rs:
            # el centro del disco va algo atrás (des), igual que en columna.js; las caras no pasan del hueso
            X=q+dr*(Rr*r)[:,None]-f*des*(1-r);hu=[E.rayo(E.H,X,w_,.02,.0001)-.00012 for w_ in (u,-u)];T.append(np.fmin(E.rayo(-F,X,u,.02),hu[0]));B.append(np.fmin(E.rayo(-F,X,-u,.02),hu[1]))
            if c.get('borde'):
                # altura con signo: si el plano medio del disco pasa por dentro de un cuerpo (el hueco se inclina por detrás), esa cara queda al otro lado
                for M,h_,B_,w_ in ((T,hu[0],a_,u),(B,hu[1],b_,-u)):
                    en=E.val(B_,X)<.00012;sa=-E.rayo(-B_,X,-w_,.006,.0001)-.0002;h_=np.where(en,sa,h_);M[-1]=np.where(np.abs(np.nan_to_num(h_,nan=1))<.0036,h_,M[-2] if len(M)>1 else M[-1])
                continue
            # en el reborde el disco de partida está redondeado y su cara se aleja del hueso (6 mm detrás en L5-S1): el anillo llega hasta él, sin escalón
            if r==rs[-1]:
                for M,h_ in ((T,hu[0]),(B,hu[1])):M[-1]=np.fmax(M[-1],np.fmin(h_,M[-2]-1.0*mm))
        T,B=np.array(T),np.array(B);sy=lambda M:(lambda Z:(Z+Z[:,(NT//2-np.arange(NT))%NT])/2)(nd.gaussian_filter1d(M,1.2,axis=1,mode='wrap'));T,B=sy(T),sy(B);T[0]=T[0].mean();B[0]=B[0].mean()
        rd=lambda M:np.round(M*1000,2).tolist();dat['disc'][d]=dict(des=des,o=np.round(q,5).tolist(),u=np.round(u,5).tolist(),f=np.round(f,5).tolist(),r=rs,R=rd(Rr),T=rd(T),B=rd(B));print(d,'centro',q.round(4),'ancho',round((Rr[0]+Rr[NT//2])*1000,1),'fondo',round((Rr[NT//4]+Rr[3*NT//4])*1000,1),'alto del/cen/post',[round((T[i,t]+B[i,t])*1000,1) for i,t in((4,NT//4),(0,0),(4,3*NT//4))])
    yd=[dat['disc'][d]['o'][1] for d in E.D];y0,y1=c['ycor'];ys=np.arange(y0,y1,.0014);s_=np.linspace(-1,1,15)
    # longitudinal anterior y posterior: cintas apoyadas en cuerpos y discos
    def cinta(anchos,dz,gr,ini):
        X=np.stack([anchos[:,None]*s_,np.repeat(ys[:,None],15,1),np.repeat(ini[:,None],15,1)],-1);t=E.rayo(E.U,X,[0,0,-dz],.06);z=X[...,2]-dz*t;hz=suaviza(z,.6);z=suaviza(z,.8);zs=suaviza(z,2.2);z=np.maximum(z,zs) if dz>0 else np.minimum(z,zs);z=nd.gaussian_filter1d(z,1,axis=1,mode='nearest') if dz>0 else nd.gaussian_filter1d(np.minimum(z,z[:,7:8]+.0022),1,axis=1,mode='nearest');hz=hz if dz>0 else np.minimum(hz,z+.0006)
        e=gr*np.sqrt(np.maximum(0,1-s_**4))+.00012;b=X.copy();b[...,2]=hz+dz*.0001;z=np.maximum(z,hz) if dz>0 else np.minimum(z,hz);a=X.copy();a[...,2]=z+dz*e;return rejilla(a,b)
    R['lla']=cinta(np.full(len(ys),c['wlla']*mm),1,.0013,np.full(len(ys),c.get('zlla',.03)))
    w=c['wllp'][0]*mm+(c['wllp'][1]-c['wllp'][0])*mm*np.exp(-np.min([((ys-y)/.0045)**2 for y in yd],0));R['llp']=cinta(w,-1,.0010,E.eje(ys)-.004)
    PU={}
    for a,b in zip(E.V[:-1],E.V[1:]):
        n=a+b;Fa,Fb=E.F[a],E.F[b]
        # amarillo: de la cara anterior de la lámina de arriba al borde superior de la de abajo
        m=.5*(dat['disc'][n]['o'][1]);yc=np.arange(dat['disc'][n]['o'][1]-c.get('yam',(.026,.022))[0],dat['disc'][n]['o'][1]+c.get('yam',(.026,.022))[1],.0006);hs=[]
        for sg in (-1,1):
            xs=np.linspace(.8,c['amax'],12)*mm;X=np.stack([np.repeat(xs[None]*sg,len(yc),0),np.repeat(yc[:,None],12,1),np.repeat(E.eje(yc)[:,None],12,1)],-1);ta=E.rayo(Fa,X,[0,0,-1],.028);tb=E.rayo(Fb,X,[0,0,-1],.028);za,zb=X[...,2]-ta,X[...,2]-tb;NV=18;A_=np.full((NV,12,3),np.nan);B_=A_.copy()
            for i in range(12):
                ia=np.flatnonzero(~np.isnan(za[:,i]));ib=np.flatnonzero(~np.isnan(zb[:,i]))
                if len(ia)<3 or len(ib)<3: continue
                lo=ia[0];hi=ib[ib<lo+3][-1] if (ib<lo+3).any() else ib[-1]
                ya,yb=yc[min(lo+9,len(yc)-1)],yc[max(hi-3,0)];y=np.linspace(yb,ya,NV);kn=[(yc[max(hi-3,0)],zb[max(hi-3,0),i]),(yc[hi],zb[hi,i])]+[(yc[q],za[q,i]) for q in range(lo+1,min(lo+10,len(yc)),4)];kn=np.array([k for k in kn if not np.isnan(k[1])]);kn=kn[np.argsort(kn[:,0])];z=np.interp(y,kn[:,0],kn[:,1]);t=np.linspace(0,1,NV);e=np.sin(np.pi*np.clip(t*1.15,0,1))**.7;fa=.0003+.0016*e;at=.0003+.0014*np.exp(-((t-.32)/.22)**2);A_[:,i]=np.c_[np.full(NV,xs[i]*sg),y,z+fa];B_[:,i]=np.c_[np.full(NV,xs[i]*sg),y,z-at]
            ok=~np.isnan(A_[0,:,0]);A_,B_=A_[:,ok],B_[:,ok]
            # junto a la línea media el rayo entra entre las espinosas y se va hacia atrás: ahí manda la curva de las columnas de fuera (x > 2,8 mm)
            ax_=np.abs(A_[0,:,0])*1000;fu=ax_>2.8;dz=A_[...,2]-B_[...,2]
            for M in (A_,B_):
                for i in range(NV):
                    for e in (1,2):
                        c_=np.polyfit(ax_[fu],M[i,fu,e],2);re=np.abs(np.polyval(c_,ax_[fu])-M[i,fu,e]);b_=re<=np.quantile(re,.8);c_=np.polyfit(ax_[fu][b_],M[i,fu,e][b_],2 if e==2 else 1);M[i,:,e]=np.where(fu,.5*M[i,:,e]+.5*np.polyval(c_,ax_),np.polyval(c_,ax_))
                M[...,1:]=nd.gaussian_filter1d(nd.gaussian_filter1d(M[...,1:],1.3,axis=1,mode='nearest'),.8,axis=0,mode='nearest')
            if c.get('borde') or c.get('recto'):
                # va casi recto de lámina a lámina: el rayo de media altura se cuela entre las espinosas y lo llevaba hasta 10 mm hacia atrás
                t=np.linspace(0,1,NV)[:,None];zA=A_[...,2];k_=np.maximum(0,zA[:1]*(1-t)+zA[-1:]*t-.0008*np.sin(np.pi*t)-zA);k_=nd.gaussian_filter1d(k_,.8,axis=1,mode='nearest');A_[...,2]+=k_;B_[...,2]+=k_
            hs.append(rejilla(A_,B_))
        R['ama_'+n]=(np.concatenate([hs[0][0],hs[1][0]]),np.concatenate([hs[0][1],hs[1][1]+len(hs[0][0])]))
        # interespinoso: lámina entre las dos espinosas
        def borde(F,sg):
            """borde de la espinosa en el plano medio, de la punta hacia delante: (y,z) por columnas de z; sg=-1 el de abajo, 1 el de arriba"""
            G=F[int(round(-E.o[0]/h))]<0;zi=np.flatnonzero(G.any(0));zf=E.eje(dat['disc'][n]['o'][1])-.008;q=[]
            for k_ in zi:
                z=E.o[2]+h*k_
                if z>zf: break
                yy=np.flatnonzero(G[:,k_]);q.append((E.o[1]+h*(yy[-1] if sg>0 else yy[0]),z))
            q=np.array(q)
            # solo el tramo seguido más largo: donde el borde salta más de 3 mm acaba la cresta (en el sacro, detrás empieza otra y delante se cae al conducto)
            c_=np.split(np.arange(len(q)),np.flatnonzero(np.abs(np.diff(q[:,0]))>.003)+1);q=q[max(c_,key=len)] if sg>0 else q
            q[:,0]=nd.gaussian_filter1d(q[:,0],1.2,mode='nearest');return q
        su,ba=borde(Fa,-1),borde(Fb,1);ba=ba[np.linalg.norm(ba-su[0],axis=1).argmin():] if b=='S1' else ba;PU[a]=PU.get(a,[])+[su[0]];PU[b]=PU.get(b,[])+[ba[0]]
        # se empieza un poco por detrás del vértice de cada punta, donde la cara ya mira a la otra espinosa
        def arco(q,m=26): q=q[1:];t=np.r_[0,np.cumsum(np.linalg.norm(np.diff(q,axis=0),axis=1))];u=np.linspace(0,1,m)*t[-1];return np.stack([np.interp(u,t,q[:,i]) for i in (0,1)],1)
        # los dos bordes acaban a la misma profundidad: hasta donde llega el más corto
        zm=min(su[-1,1],ba[-1,1])+.0012;su,ba=arco(su[su[:,1]<=max(zm,su[3,1])]),arco(ba[ba[:,1]<=max(zm,ba[3,1])]);v=np.linspace(-.02,1.02,16);Q=ba[:,None]+(su-ba)[:,None]*v[None,:,None];m_=len(ba)
        g=.0013*np.minimum(1,np.minimum(np.arange(m_)+2,np.arange(m_)[::-1])/3+.15)[:,None]*(.75+.25*np.abs(2*v-1));R['int_'+n]=rejilla(np.stack([g+0*Q[...,0],Q[...,0],Q[...,1]],-1),np.stack([-g+0*Q[...,0],Q[...,0],Q[...,1]],-1))
        # cápsulas y cartílago articular: lo que está cerca de las dos carillas a la vez
        X0=E.o[0]+h*np.arange(E.n[0]);ej=E.eje(E.o[1]+h*np.arange(E.n[1]));Z0=E.o[2]+h*np.arange(E.n[2]);M=(np.abs(X0)[:,None,None]>c.get('xcap',.0075))&(Z0[None,None,:]<ej[None,:,None]-.0015)
        J=np.maximum(Fa,Fb);Hn=np.minimum(Fa,Fb);r=c['caps']*mm
        def pieza(F,ob,it=8):
            F=np.where(M,F,.001);q=np.argwhere(F<0);l,m_=q.min(0)-3,q.max(0)+4;G=nd.gaussian_filter(F[l[0]:m_[0],l[1]:m_[1],l[2]:m_[2]],.8);b=nd.binary_opening(G<0,np.ones((2,2,2)));G=np.where(b,G,np.maximum(G,.00008));P,I=redes(G,E.o+l*h,h);P=alisa(P,I,it);P,I=mayor(P,I,.35);return simple(P,I,ob)
        cart=np.maximum(J-.0011,-(Hn-.00005))
        if 'capk' not in c: R['cap_'+n]=pieza(np.maximum(np.maximum(J-r,-(Hn-.0003)),-(cart-.0004)),9000)
        else:
            # manguito continuo: unión suave de los dos huesos, que rellena el surco alrededor de la interlínea y se afina hasta perderse sobre cada carilla (Netter, lám. 22). A la mitad de paso, que es fino
            q=np.argwhere(M&(J<r));l,m_=np.maximum(q.min(0)-3,0),np.minimum(q.max(0)+4,E.n);S_=tuple(slice(a_,b_) for a_,b_ in zip(l,m_));z2=lambda F:nd.zoom(F[S_].astype(np.float32),[(2*(b_-a_)-1)/(b_-a_) for a_,b_ in zip(l,m_)],order=1,grid_mode=False)
            a_,b_=z2(nd.gaussian_filter(Fa,1)),z2(nd.gaussian_filter(Fb,1));fa,fb=z2(Fa),z2(Fb);X=np.stack(np.meshgrid(*[E.o[i]+(l[i]+np.arange(a_.shape[i])/2)*h for i in range(3)],indexing='ij'),-1)
            sm=lambda x:(lambda t:t*t*(3-2*t))(np.clip(x,0,1));J2=np.maximum(fa,fb);G=np.maximum(une(a_,b_,c['capk']*mm)-.0001+.0022*sm((J2-r+.0022)/.0022)+.0022*sm((c['xcap']+.0035-np.abs(X[...,0]))/.0035),J2-r);G=np.maximum(G,.00022-np.minimum(fa,fb));G=np.maximum(G,.0012-np.maximum(fa,fb));G=np.maximum(G,c['xcap']-np.abs(X[...,0]));G=np.maximum(G,X[...,2]-np.interp(X[...,1],*np.array(c['eje']).T)+.0015)
            G=nd.gaussian_filter(G,1.1);P,I=redes(G,E.o+l*h,h/2);P=alisa(P,I,10);P,I=mayor(P,I,.12);R['cap_'+n]=simple(P,I,9000)
    # supraespinoso: cordón por las puntas de las espinosas
    pt=[]
    for v in c['supra']:
        F=E.F[v][int(round(-E.o[0]/h))]<0;zi=np.flatnonzero(F.any(0))[0];yi=np.flatnonzero(F[:,zi:zi+3].any(1));pt+=[(E.o[1]+h*yi[-1],E.o[2]+h*zi),(E.o[1]+h*yi[0],E.o[2]+h*zi)]
    pt=np.array(sorted(pt));y=np.arange(pt[0,0],pt[-1,0],.0012);z=nd.gaussian_filter1d(np.interp(y,pt[:,0],pt[:,1]),1.6,mode='nearest')-.0009;f=np.arange(17)/16*2*np.pi;kk=np.sqrt(np.clip(np.minimum(np.arange(len(y)),np.arange(len(y))[::-1])/4+.02,0,1))[:,None];Q=np.stack([.0032*kk*np.cos(f),np.repeat(y[:,None],17,1),z[:,None]+.0014*kk*np.sin(f)],-1);g=np.arange(len(y)*16).reshape(-1,16);G=np.c_[g,g[:,:1]];P=Q[:,:16].reshape(-1,3);I=np.concatenate([np.c_[G[:-1,:-1].ravel(),G[1:,:-1].ravel(),G[1:,1:].ravel()],np.c_[G[:-1,:-1].ravel(),G[1:,1:].ravel(),G[:-1,1:].ravel()]]);I=np.concatenate([I]+[np.c_[np.full(14,r_[0]),r_[1:-1],r_[2:]][:,::s] for r_,s in((g[0],1),(g[-1],-1))]);R['supra']=(P,I)
    v=np.einsum('ij,ij->i',P[I[:,0]],np.cross(P[I[:,1]],P[I[:,2]])).sum();R['supra']=(P,I if v>0 else I[:,::-1])
    # ningún ligamento entra en el hueso (se vería un jirón en los cortes)
    for n,U in [(n,E.U if n in('lla','llp') else E.H) for n in R if n.lstrip('e') not in E.V+E.C]:
        P,I=R[n];G=[np.gradient(U,E.h,axis=a) for a in range(3)]
        if n[:4]=='ama_' and (c.get('borde') or c.get('recto')):
            # el amarillo sale del hueso hacia delante, hacia el conducto; por la normal, lo de la línea media se iba en pico entre las espinosas
            t=np.arange(0,.006,.0002);v=E.val(U,P[:,None]+t[:,None]*np.array([0,0,1.]))>.00018;P=P.copy();P[:,2]+=np.where(v.any(1),t[v.argmax(1)],0)
        for _ in range(12):
            d=E.val(U,P);g=np.stack([E.val(a,P) for a in G],-1);g/=np.linalg.norm(g,axis=1,keepdims=True)+1e-9;P=P+np.clip(.00018-d,0,.0008)[:,None]*g
        R[n]=(P,I)
    return E,R,dat
def reparto(E,P,vs):
    """a qué vértebra va unido cada punto de un ligamento: número seguido en la lista E.V (1,3 = entre la 1 y la 2, más cerca de la 1). Pegado al hueso va con él; en medio, según la distancia a los dos"""
    d=np.stack([np.maximum(E.val(E.F[v],P)-.0004,1e-6) for v in vs],1);i=(d[:,:-1]+d[:,1:]).argmin(1);k=np.arange(len(P));a,b=d[k,i],d[k,i+1];return (E.V.index(vs[0])+i+a/(a+b)).astype(np.float32)
def fusiona(cad,h,k,resta=None,caja=None):
    """una sola superficie cerrada para varias cadenas de puntos (x,y,z,r): unión suave de sus conos; «resta» deja fuera otro campo"""
    T=np.concatenate(cad);lo=T[:,:3].min(0)-.005 if caja is None else caja[0];n=(np.ceil((T[:,:3].max(0)+.005-lo)/h)).astype(int) if caja is None else caja[1];F=None
    for q in cad:
        G=np.full(n,.004,np.float32)
        for a,b in zip(q[:-1],q[1:]):
            m=max(a[3],b[3])+.002;i=np.maximum(0,((np.minimum(a[:3],b[:3])-m-lo)/h).astype(int));j=np.minimum(n,((np.maximum(a[:3],b[:3])+m-lo)/h).astype(int)+2);X=np.stack(np.meshgrid(*[lo[c]+h*np.arange(i[c],j[c]) for c in range(3)],indexing='ij'),-1);s_=tuple(slice(x,y) for x,y in zip(i,j));G[s_]=np.minimum(G[s_],capsulas(X,np.array([a,b])))
        F=G if F is None else np.where(np.minimum(F,G)<.003,une(F,G,k),np.minimum(F,G))
    return F,lo,n
def nervios(D,E,cordon=None):
    """raíz (dos raicillas que se juntan en el ganglio y siguen como nervio) y ganglio, cada uno macizo y sin partes montadas. Mismo recorrido que «nervios» de columna.js"""
    e=np.array(D['eje']);sc=D['saco'];ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1));h=.0003
    def ez(y): w=3.5-np.abs(np.arange(-3,4));return float((np.interp(y+np.arange(-3,4)*.003,e[:,0],e[:,1])*w).sum()/w.sum())
    R={}
    for n,q in D['raices'].items():
        p=np.array(q['p'])/1000;NA=9;kn=D.get('kn',1);a,b=p[0],p[2];T=(b-a)/np.linalg.norm(b-a);Y=min(a[1]+D.get('sube',.016),sc['y'][1]-.0004);c0=np.array([a[0]*D.get('nace',.86),Y,ez(Y)]);c1=(c0+a)/2+np.array([.0004,0,0]) if cordon is not None else a-T*(Y-a[1])*.5;t=(np.arange(NA)/NA)[:,None];C=np.concatenate([c0*(1-t)**2+2*c1*(1-t)*t+a*t*t,p]);g=q['g']+NA;cad=[]
        for w in (1,-1):
            L=[]
            for k in range(g+4):
                T=C[min(len(C)-1,k+1)]-C[max(0,k-1)];T/=np.linalg.norm(T);of=np.array([0,0,1.])-T[2]*T;of/=np.linalg.norm(of);ju=1-ss(g,g+3,k) if w>0 else 1-ss(g-5,g,k);d=(.00125+.0012*ss(g-4,g,k) if w>0 else .0011)*ju*kn+D.get('abre',0)*(1-ss(0,NA,k));L.append([*(C[k]+of*d*w),(.0010 if w>0 else .0013)*kn*(.35+.65*ss(0,NA,k))])
            L=np.array(L)
            if cordon is not None:  # las raicillas nacen en el surco lateral (mitad del grosor fuera) y bajan por fuera de la médula, a 0,25 mm de ella
                X=L[:,:3];gc=[np.gradient(cordon,E.h,axis=a_) for a_ in range(3)]
                for _ in range(60):
                    d_=E.val(cordon,X);g_=np.stack([E.val(a_,X) for a_ in gc],-1);g_/=np.linalg.norm(g_,axis=1,keepdims=True)+1e-9;q_=(L[:,3]+.00025)*ss(0,3,np.arange(len(X)));f_=np.clip(q_-d_,0,.0004);f_[0]=np.clip(-d_[0],-.0004,.0004);X=X+f_[:,None]*g_;X[1:NA]+=.15*((X[:NA-1]+X[2:NA+1])/2-X[1:NA])
                L[:,:3]=X;print(n,w,'raicilla: hueco con la médula mm',((E.val(cordon,X)-L[:,3])[2:]*1000).min().round(2))
            cad.append(L)
        cad.append(np.array([[*c,(.0019+(.0002)*min(1,k/4))*kn] for k,c in enumerate(C[g+2:])]));gg=np.array([[C[k][0],C[k][1],C[k][2]-.0002,.0028*kn*np.sqrt(max(.03,1-((k-g)/4)**2*.94))] for k in range(g-4,g+5)])
        F,lo,m=fusiona(cad,h,.0005);G,_,_=fusiona([gg],h,.0005,caja=(lo,m));G=nd.gaussian_filter(G,.8);g_=np.stack(np.meshgrid(*[lo[c]+h*np.arange(m[c]) for c in range(3)],indexing='ij'),-1);hu=.00015-E.val(E.H,g_);F=np.maximum(np.maximum(nd.gaussian_filter(F,.7),-(G+.0003)),hu);G=np.maximum(G,hu)
        if cordon is not None: F=np.maximum(F,.00012-E.val(cordon,g_))  # la raíz nace en la cara de la médula, no dentro
        for nm,W,ob in (('raiz_',F,5200),('gan_',G,1100)): P,I=redes(W,lo,h);P=alisa(P,I,6);P,I=mayor(P,I,.02);P,I=simple(P,I,ob);R[nm+n]=(P,I,normales(P,I));print(nm+n,len(P),len(I))
    return R
def guarda(R,b):
    pl=[];o=0;f=open(b+'.bin','wb')
    for k,(P,I,N,*q) in R.items():
        a=P.astype(np.float32).tobytes()+N.astype(np.float32).tobytes()+I.astype(np.uint32).tobytes();at={'_q':[len(a),1]} if q else {};a+=q[0].astype(np.float32).tobytes() if q else b'';f.write(a);pl.append(dict(id=k,off=o,nv=len(P),ni=I.size,at=at));o+=len(a)
    json.dump(pl,open(b+'.json','w'));print(b,len(pl),'mallas',sum(p['nv'] for p in pl),'vértices')
def junta(A,t,sal,ks,nom='columna',mas=None):
    """une las mallas de las escenas «ks» con sus nervios, saco y médula, y guarda <t>/<nom>.bin y los datos"""
    D=json.load(open(f'{t}/datos.json'));T={}
    for k in ks:
        E=Escena(k,A);c=E.c;Z=np.load(f'{t}/{k}_bl.npz');uso=lambda W,n:(W[n+'|P'],W[n+'|I'])
        for n in sorted({x.split('|')[0] for x in Z.files}): P,I=uso(Z,n);T[f'{k}_{n}']=(P,I,normales(P,I))+((reparto(E,P,c['supra'] if n=='supra' else [n[4:6],n[6:]]),) if n[:3] in('ama','int','cap','sup') else ())
        if c['parte']: Q=np.load(f'{t}/{k}_partes.npz')
        base={e:(lambda x:(cKDTree(x[0]),x[2]))(T.pop(f'{k}_{e}{c["parte"]}')) for e in ('','e')} if c['parte'] else {}
        for n in (sorted({x.split('|')[0] for x in Q.files}) if base else []):
            # las tapas entran unas micras: dos caras en el mismo sitio dejarían jirones en los cortes. Cara de fuera: la normal de la vértebra entera (así no se ve la junta); tapas: normal propia, con sus vértices aparte
            P,I=uso(Q,n);C=Q[n+'|C'];K,N0=base['e' if n[0]=='e' else ''];u,i=np.unique(I[C==0],return_inverse=True);e,j=K.query(P[u],k=3);w=1/(e+1e-6);N=(N0[j]*w[...,None]).sum(1);N/=np.linalg.norm(N,axis=1,keepdims=True);v=P[I[C==1]].reshape(-1,3);J=np.arange(len(v)).reshape(-1,3);g=np.cross(v[1::3]-v[::3],v[2::3]-v[::3]);g/=np.linalg.norm(g,axis=1,keepdims=True)+1e-20
            w=v-np.repeat(g,3,0)*.00001;h3=np.repeat(g,3,0)
            if n[0]=='e': T[f'{k}_{n}']=(P[u],i.reshape(-1,3),N);T[f'{k}_t{n[1:]}']=(w,J,h3)  # tapas de la esponjosa, aparte: llevan otro material
            else: T[f'{k}_{n}']=(np.concatenate([P[u],w]),np.concatenate([i.reshape(-1,3),J+len(u)]),np.concatenate([N,h3]))
        if 'arteria' in c:
            # arteria vertebral: eje y grosor medidos en el atlas a cada altura; malla nueva y lisa. Las raíces pasan por detrás
            i_,y0,y1=c['arteria'];V=A[i_+'|P'];ce=[]
            for y in np.arange(y0-.002,y1+.002,.0015): v=V[np.abs(V[:,1]-y)<.0011];ce.append([*(v.min(0)+v.max(0))[[0]]/2,y,(v[:,2].min()+v[:,2].max())/2,.00135]) if len(v)>4 else None
            ce=np.array(ce);ce[:,[0,2]]=nd.gaussian_filter1d(ce[:,[0,2]],1.5,axis=0,mode='nearest');X=E.X;B=np.maximum(np.maximum(capsulas(X,ce),y0-X[...,1]),X[...,1]-y1).astype(np.float32);d_=E.val(E.H,ce[:,:3]);print('arteria: al hueso mm',(d_.min()*1000).round(2),'en',ce[d_.argmin(),:3].round(4));B=np.maximum(B,-(E.H-.0002));E.U=np.minimum(E.U,B-.0004)
            P,I=redes(nd.gaussian_filter(B,.8),E.o,E.h);P=alisa(P,I,8);P,I=mayor(P,I);P,I=simple(P,I,2600);T[f'{k}_art']=(P,I,normales(P,I))
        if 'medula' in c:
            # médula: sección elíptica (ancha de lado a lado) con el surco medio anterior; medidas esquemáticas
            ax_,az_,y0,y1=c['medula'];X=E.X;y_=E.o[1]+np.arange(E.n[1])*E.h;ez=nd.gaussian_filter1d(E.eje(y_),.004/E.h,mode='nearest')[None,:,None];zz=X[...,2]-ez;B=(np.hypot(X[...,0]/(ax_*mm),zz/(az_*mm))-1)*min(ax_,az_)*mm+.0009*np.exp(-(X[...,0]/.0007)**2)*(zz>0);B=np.maximum(np.maximum(B,y0-X[...,1]),X[...,1]-y1)
            E.cordon=nd.gaussian_filter(B.astype(np.float32),.8);P,I=redes(E.cordon,E.o,E.h);P=alisa(P,I,8);P,I=mayor(P,I);P,I=simple(P,I,5000);T[f'{k}_medula']=(P,I,normales(P,I))
        G=[np.gradient(E.U,E.h,axis=a) for a in range(3)];r={}
        for n,q in c['raices'].items():
            p=np.array(q['p'])*mm;L=np.r_[0,np.cumsum(np.linalg.norm(np.diff(p,axis=0),axis=1))];from_=np.linspace(0,L[-1],41)
            from scipy.interpolate import PchipInterpolator as PC
            X=PC(L,p)(from_);gi=int(round(L[q['g']]/L[-1]*40));rad=np.interp(np.arange(41),[0,gi-4,gi,gi+5,40],[1.5,1.7,2.7,2.1,2.0])*mm*c.get('kn',1)
            for it in range(400):
                d=E.val(E.U,X);g=np.stack([E.val(a,X) for a in G],-1);g/=np.linalg.norm(g,axis=1,keepdims=True)+1e-9;f=np.clip(rad+.0004-d,0,.0006)[:,None]*g
                if 'libre' in q: f[X[:,1]<q['libre']*mm]=0
                Y=X+.5*f;Y[1:-1]+=.3*((Y[:-2]+Y[2:])/2-Y[1:-1]);Y[0]=X[0];Y[-1]=X[-1];X=Y
            d=E.val(E.U,X)-rad;print(n,'holgura mín mm',(d.min()*1000).round(2),'en',X[d.argmin()].round(4),'ganglio',X[gi].round(4));r[n]=dict(p=np.round(X*1000,2).tolist(),r=np.round(rad*1000,2).tolist(),g=gi)
        D[k]['raices']=r;[D[k].__setitem__(q,c[q]) for q in ('kn','sube','abre','nace') if q in c];D[k]['saco']=c['saco'];D[k].pop('canal',None)
        # saco dural con la vaina de cada raíz hasta el ganglio, en una sola superficie
        sc=c['saco'];X=E.X;Y=X[...,1];kk=np.sqrt(np.clip((Y-sc['y'][0])/(sc['punta']-sc['y'][0]),.004,1));y1=E.o[1]+np.arange(E.n[1])*E.h;ez=nd.gaussian_filter1d(E.eje(y1),.004/E.h,mode='nearest')[None,:,None]
        a_,b_=sc['ax']*mm*kk,sc['az']*mm*kk;q=np.hypot(X[...,0]/a_,(X[...,2]-ez)/b_);S=((q-1)*np.minimum(a_,b_)).astype(np.float32);Xa=X.copy();Xa[...,0]=np.abs(Xa[...,0])
        for n,z in r.items():
            g=z['g']-c.get('vaina',2);q=np.c_[np.array(z['p'])[:g+1],np.array(z['r'])[:g+1]+np.linspace(1.1,.35,g+1)*c.get('kn',1)]*mm;S=une(S,capsulas(Xa,q[::3] if (g%3)==0 else np.r_[q[::3],q[-1:]]),.0028)
        S=np.maximum(S,-(E.H-.0002));S=np.maximum(S,Y-sc['y'][1]);S=np.maximum(S,sc['y'][0]-Y)
        P,I=redes(nd.gaussian_filter(S,.9),E.o,E.h);P=alisa(P,I,8);P,I=mayor(P,I);P,I=simple(P,I,9000);T[f'{k}_saco']=(P,I,normales(P,I))
        for n,m in nervios(D[k],E,getattr(E,'cordon',None)).items(): T[f'{k}_{n}']=m
    mas and mas(T,D);guarda(T,f'{t}/{nom}');json.dump(D,open(sal,'w'),separators=(',',':'),allow_nan=False);print(os.path.getsize(sal),'bytes de datos')
if __name__=='__main__':
    que,atl,t=sys.argv[1:4];A=np.load(atl)
    if que=='mallas':
        D={}
        if os.path.exists(f'{t}/datos.json'): D=json.load(open(f'{t}/datos.json'))
        for k in SOLO:
            E,R,d=escena(k,A);np.savez(f'{t}/{k}.npz',**{f'{n}|{q}':x for n,(P,I) in R.items() for q,x in (('P',P),('I',I))});D[k]=d
            for n,(P,I) in R.items(): e=np.sort(np.concatenate([I[:,[0,1]],I[:,[1,2]],I[:,[2,0]]]),1);u,c=np.unique(e,axis=0,return_counts=True);print(n,len(P),len(I),'abiertas',(c!=2).sum())
        json.dump(D,open(f'{t}/datos.json','w'));json.dump({k:c.get('tunel',{}) for k,c in ESC.items()},open(f'{t}/tuneles.json','w'))

    if que=='junta': junta(A,t,sys.argv[4],list(ESC))
