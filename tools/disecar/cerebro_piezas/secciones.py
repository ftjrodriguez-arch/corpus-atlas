# Secciones del cerebelo para los dos cortes fijos de la app: sagital en x=−0,4 mm y horizontal en y=1582,5 (lado izquierdo). Imagen de etiquetas, 0,15 mm por píxel.
# El contorno, los lobulillos y sus fisuras son los del atlas; el árbol blanco (tronco → rama de cada lobulillo → láminas de las folias) es un dibujo esquemático: el número de folias no es real.
import numpy as np,scipy.ndimage as ni,json,sys
from scipy.spatial import cKDTree as KD
T='X:/tmp/corpus-v173/DISECAR/corr2/mc/trab/';a=np.load(T+'cb1.npz');b=np.load(T+'cb2.npz');c3=np.load(T+'cb3.npz');o=a['o'];h=float(a['h']);P=.15;ga=ni.gaussian_filter
ET=['cbl_ant','cbl_post','cbl_ant_vermis','cbl_post_vermis','cbl_nodulo','cbl_floculo','cbl_sustancia_blanca']  # 1–7; +8, la misma pieza en el fondo de una fisura (más oscura)
NZ=int(75/P);rng=np.random.default_rng(7)
def corte(eje,val,nu):
    U,Z=np.meshgrid(o[0 if eje else 1]+(np.arange(nu)+.5)*P,o[2]+(np.arange(NZ)+.5)*P,indexing='ij');c=[U*0+val]*3;c[2]=Z;c[0 if eje else 1]=U
    if eje: c[1]=U*0+val
    q=[((x-y)/h-.5).ravel() for x,y in zip(c,o)];return U,Z,lambda A,r=1:ni.map_coordinates(A,q,order=r,mode='nearest').reshape(U.shape)
seg=lambda A,B,n=40:np.linspace(0,1,n)[:,None]*(np.subtract(B,A))+A
def bez(A,C,B,n=40): t=np.linspace(0,1,n)[:,None];return (1-t)**2*np.array(A)+2*t*(1-t)*np.array(C)+t*t*np.array(B)
def arbol(U,Z,dom,cla,ejes,nucleo,paso=2.0,prof=1.0):
    """dom: distancia con signo al contorno (negativa dentro). ejes: {lobulillo: [(u,z)…]} desde el centro. nucleo: distancia al centro medular"""
    G=[];R=[];pt=np.stack([U.ravel(),Z.ravel()],1);den=dom<0;di=ni.distance_transform_edt(den)*P
    blanco=nucleo.copy();S=[]   # S: grupos de láminas (para las fisuras)
    def traza(C,r0,r1):
        d,i=KD(C).query(pt,workers=8);return (d-np.interp(i,[0,len(C)-1],[r0,r1])).reshape(U.shape)
    for l,E in ejes.items():
        from scipy.interpolate import CubicSpline
        E=np.array(E,float);t=np.r_[0,np.cumsum(np.linalg.norm(np.diff(E,axis=0),axis=1))];A=CubicSpline(t,E)(np.linspace(0,t[-1],int(t[-1]/.1))) if len(E)>2 else seg(E[0],E[1],int(t[-1]/.1));L=len(A)*.1
        mio=den&np.isin(cla,l);d2=ni.distance_transform_edt(np.pad(mio,1))[1:-1,1:-1]*P  # hasta el borde del lobulillo: superficie o fisura
        l_,n=ni.label(mio);tt=np.bincount(l_.ravel());tt[0]=0;mio=l_==tt.argmax()
        blanco=np.minimum(blanco,np.maximum(traza(A,1.15 if L>9 else .8,.42),.55-d2))
        # raíz: desde el centro hasta que el eje está bien dentro de su lobulillo; aquí la fisura no la corta (se cierra antes de llegar a lo blanco)
        ij=lambda q:[(q[:,0]-U[0,0])/P,(q[:,1]-Z[0,0])/P];den_=ni.map_coordinates(d2,ij(A),order=1);k0=int(np.argmax(den_>1.35)) if (den_>1.35).any() else len(A)//3;q0=np.argwhere(nucleo<.0)*P+[U[0,0],Z[0,0]];c0=q0[KD(q0).query(A[0])[1]] if len(q0) else A[0]
        rz=np.concatenate([seg(c0,A[0],20),A[:k0+12]]);w0=np.interp(k0,[0,len(A)-1],[1.15 if L>9 else .8,.42]);blanco=np.minimum(blanco,np.maximum(traza(rz,w0*1.15,w0),.5-di))
        # folias: puntos a «prof» del borde, cada «paso» mm
        an=mio&(np.abs(d2-prof)<P*.75)&(nucleo>1.5);q=np.argwhere(an)
        if len(q)<5: continue
        q=q*P+[U[0,0],Z[0,0]];k=KD(A);ds,ii=k.query(q);
        # orden a lo largo del contorno por el ángulo alrededor del eje: lado y longitud
        T_=np.gradient(A,axis=0);T_/=np.linalg.norm(T_,axis=1)[:,None]+1e-9;v=q-A[ii];lado=np.sign(T_[ii][:,0]*v[:,1]-T_[ii][:,1]*v[:,0]);pu=ii>=len(A)-2
        an_=np.arctan2(T_[-1][0]*v[:,1]-T_[-1][1]*v[:,0],v@T_[-1]);R0=np.median(ds[pu]) if pu.any() else 1;s=np.where(pu,L+R0*(np.pi/2-np.abs(an_)),ii*.1)*1.;lado=np.where(pu,np.sign(an_)+(an_==0),lado)
        for si in(-1,1):
            m=lado==si;
            if not m.any(): continue
            hi=s[m].max();ps=np.arange(hi-(.0 if si>0 else paso*.6),1.2,-paso);nod=[]
            for p in ps:
                w=np.abs(s[m]-p)
                if w.min()>.5: continue
                nod.append((q[m][w.argmin()],p+rng.normal()*.15))
            # de dos en dos o de tres en tres, a una rama secundaria
            j=0
            while j<len(nod):
                g=nod[j:j+int(rng.choice([2,3,3]))];j+=len(g);C=np.mean([x[0] for x in g],0);dd,i0=k.query(C)
                if dd<1.6:   # pegadas al eje: láminas sueltas
                    f=[]
                    for x,_ in g: e,i1=k.query(x);B=A[max(0,i1-int(e*7))];f.append(bez(B,A[i1]*.6+x*.4,x))
                else:
                    B=A[max(0,min(len(A)-1,i0)-int(dd*6))];M=C*.55+A[i0]*.45;f=[bez(B,A[max(0,i0-int(dd*2.5))]*.55+M*.45,M)]+[bez(M,M*.45+x*.55+(x-C)*.12,x) for x,_ in g]
                gr=np.minimum.reduce([traza(x,.36 if (z==0 and len(f)>1) else .29,.21) for z,x in enumerate(f)]);gr=np.maximum(gr,.5-d2);S.append((l,gr));blanco=np.minimum(blanco,gr)
    blanco=np.maximum(blanco,np.where(nucleo<.3,-9,.5-di))
    # lámina suelta: se une por el camino más corto a lo que ya está unido al centro
    for _ in range(12):
        e,k=ni.label((blanco<0)&den,np.ones((3,3)));pr=e[np.unravel_index(np.where(den,nucleo,9).argmin(),e.shape)];su=[i for i in range(1,k+1) if i!=pr]
        if not su: break
        g=lambda m:np.argwhere(m)*P+[U[0,0],Z[0,0]];Q=g(e==pr);t=KD(Q);r=[(t.query(g(e==i)),i) for i in su];(dd,ii),i=min(r,key=lambda x:x[0][0].min());j=dd.argmin();blanco=np.minimum(blanco,traza(seg(g(e==i)[j],Q[ii[j]],30),.28,.32))
    for i in su: blanco[e==i]=.5  # resto al otro lado del fastigio: no puede unirse sin cruzar el ventrículo
    print('láminas unidas al centro; borradas',len(su))
    # fisuras: a media distancia entre ramas vecinas, y entre lobulillos; se cierran antes de llegar a lo blanco
    D=np.stack([g for _,g in S]);D=np.partition(D,1,0)[:2];fi=(D[1]-D[0]<.17)&(blanco>.42)&den
    e=np.zeros(U.shape,bool)
    for ax in(0,1): x=np.diff(cla.astype(int),axis=ax)!=0;e|=np.pad(x,[(0,1) if k==ax else (0,0) for k in(0,1)])
    fi&=ni.distance_transform_edt(~e)*P>1.
    fi|=ni.binary_dilation(e)&den&(blanco>.3)
    return blanco,fi,den
def pieza(cla,ver): return np.where(cla<=2,np.where(ver,3,1),np.where(cla<=7,np.where(ver,4,2),np.where(ver,5,6)))
def compon(bl,fi,den,pz): L=np.where(den,pz,0);L=np.where(den&fi,pz+8,L);L=np.where(den&(bl<0),7,L);return L.astype('u1')
# ── sagital
NU=int(56.4/P);U,Z,m=corte(0,-.4,NU);dom=np.maximum(np.minimum(m(a['cb']),m(b['hu'])-.3),np.maximum(.05-m(a['v4']),.05-m(a['pon'])));dom=np.maximum(dom,.05-m(b['pcs']));cla=m(a['cla'].astype('f4'),0).round().astype(int)
cla=np.where(cla==0,1,cla)  # la língula es tan fina que se dibuja con el lobulillo central
R0=(1588.6,-38.6)
ej={(1,):[(1590.6,-35.6),(1595,-30.8),(1599.5,-25.6),(1603.2,-21.8)],(2,):[R0,(1594.5,-39),(1600.5,-39.4),(1608.6,-39.6)],(3,):[(1590.5,-40.5),(1594.5,-46),(1598.4,-52),(1600.6,-58.8)],(4,):[(1589.3,-42),(1589.8,-50),(1589.4,-57),(1590,-63.4)],(5,):[(1587.6,-42.6),(1585.5,-50),(1584,-58),(1582.4,-66.5)],
 (6,):[(1586.6,-41),(1581.5,-46.6),(1576.5,-50.2),(1571.2,-53.4)],(7,):[(1586.4,-39),(1581,-40.3),(1572.2,-40.4)],(8,):[(1587,-37),(1583.3,-35.4),(1578,-32.8)]}
print('lobulillos en el corte',np.bincount(cla[dom<0].ravel()))
nu=np.hypot((U-R0[0]-.3)/2.5,(Z-R0[1]+.6)/4.0);nu=(nu-1)*2.6;nu=ga(nu+.35*ga(rng.normal(size=U.shape),9)*9,2)
bl,fi,den=arbol(U,Z,dom,cla,ej,nu);A=compon(bl,fi,den,pieza(cla,cla>=0))
# ── horizontal (mitad derecha en el campo; la app la refleja). Solo el hemisferio: el vermis no se corta ahí
NX=int(51/P);U,Z,m=corte(1,1582.5,NX);dom=np.maximum.reduce([np.minimum(m(a['cb']),m(b['hu'])-.3),.05-m(a['pon']),.12-m(a['floc'])]);ver=-U<np.load(T+'vermis.npy')[int((1582.5-o[1])/h)][np.clip(((Z-o[2])/h).astype(int),0,a['cb'].shape[2]-1)];cl=m(a['cla'].astype('f4'),0).round().astype(int)
di=ni.distance_transform_edt(np.pad(dom<0,1))[1:-1,1:-1]*P;K=(-18.5,-37.5);nu=np.hypot((U-K[0])/11.5,(Z-K[1]-.12*(U-K[0]))/7.6);nu=(nu-1)*8;nu=ga(np.maximum(nu,(5.2-di)),3)+.5*ga(rng.normal(size=U.shape),8)*22
th=np.arctan2(U-K[0],-(Z-K[1]));sec=np.full(U.shape,99);ej={};an=np.radians([-150,-126,-103,-81,-61,-41,-22,-3,17,38]);lim=np.r_[-np.pi-.1,(an[1:]+an[:-1])/2+rng.normal(size=9)*.03,1.15]
for j,w in enumerate(an):
    q=(th+.10*np.sin(np.hypot(U-K[0],Z-K[1])/4.5)>=lim[j])&(th+.10*np.sin(np.hypot(U-K[0],Z-K[1])/4.5)<lim[j+1]);sec[q]=j;r=np.arange(3,45,.2);x=K[0]+r*np.sin(w),K[1]-r*np.cos(w);d=ni.map_coordinates(di,[(x[0]-U[0,0])/P,(x[1]-Z[0,0])/P],order=1,mode='constant');kk=ni.map_coordinates(nu,[(x[0]-U[0,0])/P,(x[1]-Z[0,0])/P],order=1,mode='nearest');f=r[d>1.6].max();n0=r[kk<0].max() if (kk<0).any() else print(j,kk[:20].round(1),d[:20].round(1)) or 4;e=[(K[0]+s*np.sin(w+t),K[1]-s*np.cos(w+t)) for s,t in((n0-1.5,0),(n0+(f-n0)*.5,.03*(-1)**j),(f-.6,0))];ej[(j,)]=e
bl,fi,den=arbol(U,Z,dom,sec,ej,nu,paso=2.1);B=compon(bl,fi,den,pieza(cl,ver));B[ver|(cl==8)]=0;B=B[::-1]  # x creciente hacia fuera
N=max(NU,NX);M=np.zeros((N,2*NZ),'u1');M[:NU,:NZ]=A;M[:NX,NZ:]=B
import zlib,struct,os
def png(f,M):  # gris de 8 bits
    c=lambda t,d:struct.pack('>I',len(d))+t+d+struct.pack('>I',zlib.crc32(t+d));open(f,'wb').write(b'\x89PNG\r\n\x1a\n'+c(b'IHDR',struct.pack('>IIBBBBB',M.shape[1],M.shape[0],8,0,0,0,0))+c(b'IDAT',zlib.compress(b''.join(b'\0'+l.tobytes() for l in M),9))+c(b'IEND',b''))
png(sys.argv[1],M)
json.dump(dict(P=P/1000,nz=NZ,t=[2*NZ,N],z0=round(o[2]/1000,6),y0=round(o[1]/1000,6),l=ET),open(sys.argv[2],'w'));print(open(sys.argv[2]).read(),os.path.getsize(sys.argv[1]))
