# Columna torácica T5-T8 para «Disecar», sobre columna.py (mismos campos de distancia, discos, ligamentos, saco y nervios). Lo propio de aquí:
#  · costillas 6.ª y 7.ª del atlas, recortadas poco después del ángulo; entre cada una y sus vértebras queda la interlínea
#  · fositas costales y carillas articulares de T6: la capa de hueso que mira de cerca a la costilla o a la vértebra vecina, con 0,4 mm de cartílago
#  · ligamentos de la costilla: radiado (tres haces), intraarticular, costotransverso (del cuello), lateral y superior; forma según Netter, lám. 184, y Kapandji III, pág. PDF 160-161
#  · T6 partida en piezas por columna_bl.py
# Uso:  python tools/disecar/columna_tor.py mallas <atlas.npz> <t>
#       ESC=tor blender -b --factory-startup -P tools/disecar/columna_bl.py -- <t>
#       python tools/disecar/columna_tor.py junta <atlas.npz> <t> disecar/columna_tor_datos.json ; GENQ=12 node tools/trailers/empaqueta.js disecar/modelos/columna_tor.glb <t>/columna_tor
import numpy as np,sys,json,os
from scipy import ndimage as nd
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import columna as C
mm=.001
C.ESC['tor']=dict(h=.0006,caja=([-.0732,1.215,-.108],[.1464,.172,.086]),vert=[('T5','n51'),('T6','n52'),('T7','n53'),('T8','n58')],disc=[('T5T6','n1032'),('T6T7','n1033'),('T7T8','n1034')],
 cost=[('c6',('n191','n71'),('T6','T5')),('c7',('n190','n70'),('T7','T6'))],icost=.0005,corte={'c6':(.068,1.318,-.091,7,-2.6,-.6),'c7':(.068,1.285,-.090,7,-2.4,-.6)},
 corta={},parte='T6',ycor=(1.2580,1.3515),wlla=9,zlla=0.,wllp=(3.5,6),supra=('T5','T6','T7','T8'),amax=8.5,caps=5.4,capk=5,xcap=.0055,inter=.0004,yam=(.024,.018),kn=.75,sube=.020,abre=.0010,nace=.80,vaina=5,recto=1,
 eje=[[1.2047,-.0600],[1.2147,-.0622],[1.2247,-.0640],[1.2347,-.0657],[1.2447,-.0673],[1.2547,-.0686],[1.2647,-.0700],[1.2747,-.0708],[1.2847,-.0716],[1.2947,-.0723],[1.3047,-.0725],[1.3147,-.0723],[1.3247,-.0718],[1.3347,-.0710],[1.3447,-.0700],[1.3547,-.0685],[1.3647,-.0666],[1.3747,-.0640],[1.3847,-.0607]],
 raices={'T5':dict(p=[(5.0,1356,-71),(8.0,1350,-71.5),(11.8,1346,-70),(17,1345,-68),(25,1347,-68),(33,1348.5,-71),(42,1347.5,-76),(52,1343.5,-81),(60,1339,-85)],g=2),
         'T6':dict(p=[(5.0,1327.5,-74),(8.0,1321.5,-74.5),(11.8,1317.5,-73),(17,1316.5,-71),(25,1319.5,-70),(33,1321.8,-73),(42,1321.5,-78),(52,1316,-83),(60,1311,-87)],g=2),
         'T7':dict(p=[(5.0,1298.5,-74.5),(8.0,1292.5,-75),(11.8,1288.5,-73.5),(17,1287,-72),(25,1288,-72),(33,1289,-75),(42,1286,-80),(52,1280,-84.5),(60,1275,-88)],g=2)},corteza=.8,des=1.2,medula=(4.75,3.75,1.236,1.374),saco=dict(y=(1.238,1.3725),ax=7.0,az=6.0,punta=1.2381))

class Tor:
    """ligamentos de la costilla y superficies articulares, sobre los campos de la escena"""
    def __init__(t,E): t.E=E;t.R={}
    def suave(t,ks,k=2.0,sg=1.0):
        F=t.E.F[ks[0]]
        for q in ks[1:]: F=C.une(F,t.E.F[q],k*mm)
        return nd.gaussian_filter(F,sg)
    def lleva(t,G,X,lev,it=40):
        """lleva cada punto al nivel «lev» (m) del campo G"""
        E=t.E;g=getattr(t,'_g',None)
        if g is None or g[0] is not G: g=t._g=(G,[np.gradient(G,E.h,axis=a) for a in range(3)])
        for _ in range(it):
            d=E.val(G,X)-lev;n=np.stack([E.val(a,X) for a in g[1]],-1);n/=np.linalg.norm(n,axis=-1,keepdims=True)+1e-9;X=X-np.clip(d,-.0006,.0006)[...,None]*n*.8
        return X
    def banda(t,G,a,b,wa,wb,e,n=22,m=11,va=(0,1,0),vb=None):
        """cinta apoyada en la superficie: de «a» a «b» (mm), con anchos wa y wb en las direcciones va y vb"""
        a,b,va,vb=[np.array(x,float) for x in (a,b,va,vb if vb is not None else va)];e=np.asarray(e,float);va/=np.linalg.norm(va);vb/=np.linalg.norm(vb);s=np.linspace(-1,1,m);k=np.linspace(0,1,n)[:,None,None]
        X=((a+va*s[:,None]*wa)[None]*(1-k)+(b+vb*s[:,None]*wb)[None]*k)*mm;L=nd.gaussian_filter1d(nd.gaussian_filter1d(t.lleva(G,X,.0004),1.2,axis=0,mode='nearest'),.8,axis=1,mode='nearest')
        q=np.linspace(0,1,n)[:,None];g_=np.minimum(1,np.minimum(q,1-q)/.10+.12)*np.sqrt(np.maximum(.03,1-s**4))
        B=t.lleva(G,L,.0001);N=np.stack([t.E.val(x,B) for x in t._g[1]],-1);N/=np.linalg.norm(N,axis=-1,keepdims=True)+1e-9;return C.rejilla(B+N*(e*g_*mm)[...,None],B)
    def manguito(t,a,b,mask,r,k=4.5,ob=2600,lleno=0):
        """tejido que une dos huesos alrededor de su interlínea (la misma cuenta que las cápsulas de columna.py)"""
        E=t.E;h=E.h;Fa,Fb=E.F[a],E.F[b];M=mask(E.X);q=np.argwhere(M&(np.maximum(Fa,Fb)<r*mm));l,m_=np.maximum(q.min(0)-4,0),np.minimum(q.max(0)+5,E.n);S=tuple(slice(u,v) for u,v in zip(l,m_))
        z2=lambda F:nd.zoom(F[S].astype(np.float32),[(2*(v-u)-1)/(v-u) for u,v in zip(l,m_)],order=1,grid_mode=False);sm=lambda x:(lambda t_:t_*t_*(3-2*t_))(np.clip(x,0,1))
        a_,b_=z2(nd.gaussian_filter(Fa,1)),z2(nd.gaussian_filter(Fb,1));fa,fb=z2(Fa),z2(Fb);J=np.maximum(fa,fb);D=z2(np.where(M,-1.,1.)*np.minimum(nd.distance_transform_edt(M)+nd.distance_transform_edt(~M),12)*h)
        if lleno: s_=(a_+b_)[D<0].min();print('hueco cuello-transversa mm',round(float(s_)*1e3,2));G=np.maximum((a_+b_-lleno*mm)/2,D)  # relleno: el haz corto que ocupa el hueco entre los dos huesos
        else: G=np.maximum(C.une(a_,b_,k*mm)-.0001+.0022*sm((J-r*mm+.0022)/.0022)+.0022*sm((D+.0025)/.0025),J-r*mm)
        G=np.maximum(np.maximum(G,D),.00020-np.minimum(fa,fb));otros=[z2(E.F[v]) for v in E.V+E.C if v not in(a,b)]
        for f in otros: G=np.maximum(G,.0003-f)
        G=nd.gaussian_filter(G,1.1);P,I=C.redes(G,E.o+l*h,h/2);P=C.alisa(P,I,10);P,I=C.mayor(P,I,.2);return C.simple(P,I,ob)
    def carilla(t,P,I,F,r=1.5,e=.42,borde=.9):
        """capa de cartílago sobre la parte de la malla que queda a menos de r mm del hueso vecino: contorno recortado por esa línea y canto afinado"""
        N=C.normales(P,I);d=nd.gaussian_filter(F,.8);d=t.E.val(d,P);m0=d[np.unique(I)].min();r=max(r,m0*1e3+.9);print('carilla: hueco mín mm',round(m0*1e3,2),'umbral',round(r,2));d=d-r*mm;ed=np.unique(np.sort(np.concatenate([I[:,[0,1]],I[:,[1,2]],I[:,[2,0]]]),1),axis=0)
        for _ in range(4): s=np.zeros(len(P));c=np.zeros(len(P));np.add.at(s,ed[:,0],d[ed[:,1]]);np.add.at(s,ed[:,1],d[ed[:,0]]);np.add.at(c,ed.ravel(),1);d=.5*d+.5*s/np.maximum(c,1)
        V=[];T=[];ix={}
        def v(i): return ix.setdefault((i,i),len(ix)) if (i,i) in ix else (V.append((P[i],N[i],d[i])),ix.setdefault((i,i),len(ix)))[1]
        def c_(i,j):
            k=(min(i,j),max(i,j))
            if k not in ix: f=d[i]/(d[i]-d[j]);V.append((P[i]+(P[j]-P[i])*f,N[i]+(N[j]-N[i])*f,0.));ix[k]=len(ix)
            return ix[k]
        for a in I[(d[I]<0).any(1)]:
            en=[d[i]<0 for i in a]
            if all(en): T.append([v(i) for i in a]);continue
            q=[]
            for n in range(3):
                i,j=a[n],a[(n+1)%3]
                if d[i]<0: q.append(v(i))
                if (d[i]<0)!=(d[j]<0): q.append(c_(i,j))
            T+= [[q[0],q[n],q[n+1]] for n in range(1,len(q)-1)]
        X=np.array([x[0] for x in V]);M=np.array([x[1] for x in V]);M/=np.linalg.norm(M,axis=1,keepdims=True);D=-np.array([x[2] for x in V]);J=np.array(T);X,M,D,J=t.suelda(X,M,D,J)
        g=(.05+(e-.05)*np.sqrt(np.clip(D/(borde*mm*.5),0,1)))*mm;n=len(X);E_=np.sort(np.concatenate([J[:,[0,1]],J[:,[1,2]],J[:,[2,0]]]),1);u,i,c=np.unique(E_,axis=0,return_index=True,return_counts=True);b=np.concatenate([J[:,[0,1]],J[:,[1,2]],J[:,[2,0]]])[i[c==1]]
        return np.concatenate([X+M*g[:,None],X-M*.02*mm]),np.concatenate([J,J[:,::-1]+n,np.c_[b[:,1],b[:,0],b[:,0]+n],np.c_[b[:,1],b[:,0]+n,b[:,1]+n]])
    def suelda(t,X,M,D,J):
        """solo el trozo mayor, sin caras de área nula"""
        import trimesh
        J=J[(J[:,0]!=J[:,1])&(J[:,1]!=J[:,2])&(J[:,0]!=J[:,2])];cc=trimesh.graph.connected_component_labels(np.concatenate([J[:,[0,1]],J[:,[1,2]]]),node_count=len(X));k=np.bincount(cc[J[:,0]]).argmax();J=J[cc[J[:,0]]==k];u,i=np.unique(J,return_inverse=True);return X[u],M[u],D[u],i.reshape(-1,3)
def A_y(E,d): k=E.D.index(d);F=E.F[d];return E.o[1]+E.h*np.argwhere(F<0)[:,1].mean()
def extras(E,R):
    t=Tor(E);R2={};P6,I6=C.redes(E.F['T6'],E.o,E.h);P6=C.alisa(P6,I6,6)
    lado=lambda P,I,s:(lambda ok:(P,I[ok]))((P[I].mean(1)[:,0]*s)>0)
    # supraespinoso: las espinosas torácicas dejan entrantes entre punta y punta; la cara de detrás es un cordón liso y la de delante llega al hueso
    P0=R['supra'][0];ys=np.arange(P0[:,1].min(),P0[:,1].max(),.0008);zz=[]
    for v in E.V: X=np.stack([0*ys,ys,0*ys-.135],-1);d=E.rayo(E.F[v],X,[0,0,1],.07);zz.append(np.where(np.isnan(d),np.nan,-.135+d))
    zb=np.nanmin(np.array(zz),0);ok=~np.isnan(zb);zb=np.interp(ys,ys[ok],zb[ok]);env=zb.copy()
    for _ in range(400): env=np.minimum(zb,nd.gaussian_filter1d(env,3,mode='nearest'))
    env=nd.gaussian_filter1d(env,2,mode='nearest');n_=len(ys);kk=np.sqrt(np.clip(np.minimum(np.arange(n_),np.arange(n_)[::-1])/6+.02,0,1));del_=np.minimum(nd.gaussian_filter1d(zb,1.5,mode='nearest')+.0007,env+.0065);print('supraespinoso: relleno máximo mm',((del_-env).max()*1e3).round(1))
    f=np.arange(16)/16*2*np.pi;c_,s_=np.cos(f),np.sin(f);zm=env[:,None];Z_=np.where(s_>0,zm+(del_[:,None]-zm)*np.abs(s_)**.6,zm-.0011*np.abs(s_)*kk[:,None]);X_=.0026*kk[:,None]*c_
    P=np.stack([X_,np.repeat(ys[:,None],16,1),Z_],-1).reshape(-1,3);g=np.arange(n_*16).reshape(-1,16);G=np.c_[g,g[:,:1]];I=np.concatenate([np.c_[G[:-1,:-1].ravel(),G[1:,:-1].ravel(),G[1:,1:].ravel()],np.c_[G[:-1,:-1].ravel(),G[1:,1:].ravel(),G[:-1,1:].ravel()]]+[np.c_[np.full(14,r[0]),r[1:-1],r[2:]][:,::t_] for r,t_ in((g[0],1),(g[-1],-1))])
    v=np.einsum('ij,ij->i',P[I[:,0]],np.cross(P[I[:,1]],P[I[:,2]])).sum();R2['supra']=(P,I if v>0 else I[:,::-1])
    # amarillo: las láminas torácicas se montan como tejas; la lámina va apoyada en la cara de delante de la de arriba y acaba en el borde superior de la de abajo
    for a,b in zip(E.V[:-1],E.V[1:]):
        hs=[];o_=dict(E.c['disc']);yo=A_y(E,a+b);ys=np.arange(yo-.024,yo+.018,.0006)
        for sg in (-1,1):
            xs=np.linspace(.7,8.3,14)*mm;Y,Xx=np.meshgrid(ys,xs,indexing='ij');Z0=E.eje(ys)[:,None]+0*Xx;X=np.stack([Xx*sg,Y,Z0],-1);z=[]
            for v in (a,b): d=E.rayo(E.F[v],X,[0,0,-1],.0125);z.append(np.where(np.isnan(d),np.nan,Z0-d))
            ya=[];yb=[]
            for i in range(14): q=np.flatnonzero(~np.isnan(z[0][:,i]));r=np.flatnonzero(~np.isnan(z[1][:,i]));ya.append(ys[q[0]]+.0065 if len(q) else np.nan);yb.append(ys[r[r<(q[0]+4 if len(q) else 999)][-1]]-.0012 if len(r[r<(q[0]+4 if len(q) else 999)]) else np.nan)
            f=lambda v:(lambda v,ok:np.polyval(np.polyfit(xs[ok],v[ok],1),xs))(np.array(v),~np.isnan(v));ya,yb=f(ya),f(yb);print(a+b,sg,'amarillo mm: arriba',(ya[[0,-1]]*1e3).round(1),'abajo',(yb[[0,-1]]*1e3).round(1))
            Zm=np.fmax(z[0],z[1])
            for i in range(14): ok=~np.isnan(Zm[:,i]);Zm[:,i]=np.interp(ys,ys[ok],Zm[ok,i]) if ok.any() else np.nan
            Zm=nd.gaussian_filter(np.maximum(Zm,nd.gaussian_filter(Zm,(5,2),mode='nearest')),(3,1),mode='nearest');k=np.linspace(0,1,22);A_=[];B_=[]
            for i in range(14): y=yb[i]+(ya[i]-yb[i])*k;zz=np.interp(y,ys,Zm[:,i]);e=(.2+1.0*np.sin(np.pi*np.clip(k*.96+.02,0,1))**.6)*mm*(.55 if i in(0,13) else 1);A_.append(np.c_[xs[i]*sg+0*y,y,zz+e]);B_.append(np.c_[xs[i]*sg+0*y,y,zz+.00005])
            hs.append(C.rejilla(np.array(A_).transpose(1,0,2),np.array(B_).transpose(1,0,2)))
        R2['ama_'+a+b]=(np.concatenate([hs[0][0],hs[1][0]]),np.concatenate([hs[0][1],hs[1][1]+len(hs[0][0])]))
    for s,l in ((1,'_i'),(-1,'_d')):
        P,I=lado(P6,I6,s);zc=P[I].mean(1)[:,2]
        for nm,F,ok,r in (('fcs',E.F['c6'],zc>-.0735,1.55),('fci',E.F['c7'],zc>-.0735,1.55),('fct',E.F['c6'],zc<-.0760,1.55),('cas',E.F['T5'],zc<-.0700,1.45),('cai',E.F['T7'],zc<-.0700,1.45)): R2[nm+l]=t.carilla(P,I[ok],F,r)
        for c_,a,b,y,z in (('c6','T5','T6',0,0),('c7','T6','T7',-27.2,-4)):
            d='T5T6' if c_=='c6' else 'T6T7';q=lambda x,y_,z_:(s*x,y_+y,z_+z);n=c_+l;v=(0,1,0)
            G=t.suave([c_,a,b,d],5,2)
            # un solo abanico pegado a la cabeza, el disco y los dos cuerpos; más grueso en sus tres haces
            w=np.linspace(-1,1,31);A0=np.stack([s*(22.5-1.2*w**2),1335.2+y+3.7*w,-57.8+z+0*w],-1);B0=np.stack([s*(13.0+1.5*np.abs(w)**1.5),1336+y+13.5*w,-45.5+z-4.5*np.abs(w)**1.5],-1)
            R2['rad_'+n]=t.banda(G,A0,B0,0,0,.75*(.62+.38*np.cos(3*np.pi*w)**2),n=26,m=31)
            R2['cco_'+n]=t.manguito(c_,b,lambda X:(X[...,0]*s>.0305)&(X[...,0]*s<.0445),3.0)
            R2['lct_'+n]=t.manguito(c_,b,lambda X:(X[...,0]*s>.0240)&(X[...,0]*s<.0305)&(X[...,2]<-.0700)&(X[...,1]<(1.338 if c_=='c6' else 1.3085)),9,lleno=5.6)
            G=t.suave([c_,b],6,2);R2['llt_'+n]=t.banda(G,q(33.5,1328.5,-93.0),q(46.5,1329.5,-91.0),3.4,3.2,1.0)
            # superior: del borde de arriba del cuello a la apófisis transversa de la vértebra de encima; en la 6.ª y en la 7.ª
            m_=15;xs=np.linspace(22.5,32.0,m_)*mm*s;ax=np.abs(xs);zz=np.interp(ax,[.021,.029,.036],[-.0625,-.0722,-.0800])+(0 if c_=='c6' else -.0020);zt=np.interp(ax,[.0235,.0335],[-.0805,-.0850])+(.0025 if c_=='c6' else 0)
            y1=(1341 if c_=='c6' else 1313.5)*mm;yt=y1+E.rayo(E.F[a],np.stack([xs,0*xs+y1,zt],-1),[0,1,0],.03);y2=(1346 if c_=='c6' else 1319)*mm;ys=y2-E.rayo(E.F[c_],np.stack([xs,0*xs+y2,zz],-1),[0,-1,0],.03);print(n,'costotransverso superior: cuello',(ys*1e3).round(1),'transversa',(yt*1e3).round(1))
            yt=C.suaviza(yt,1.5);ys=C.suaviza(ys,1.5);k=np.linspace(-.04,1.04,20)[:,None];yy=ys*(1-k)+yt*k;Z=zz*(1-k)+zt*k;Xg=np.stack([np.repeat(xs[None],20,0),yy,Z],-1)
            g=.6*mm*np.sqrt(np.maximum(.05,1-np.linspace(-1,1,m_)**4))[None,:,None]*np.array([0,.5,1.])/1.118;R2['lcs_'+n]=C.rejilla(Xg+g,Xg-g)
            # intraarticular: lámina corta de la cresta de la cabeza al disco
            yc=(1335.4 if c_=='c6' else 1308.6)*mm;zc_=(-59.5+z)*mm;X=E.X;F=np.maximum.reduce([np.abs(X[...,1]-yc)-.0008,np.abs(X[...,2]-zc_)-.0032,np.abs(X[...,0]*s-.0160)-.0032,.00012-E.F[c_],.00012-E.F[d],.0001-E.F[a],.0001-E.F[b]]).astype(np.float32)
            F=nd.gaussian_filter(F,.7);
            if (F<0).sum()>12: P_,I_=C.redes(F,E.o,E.h);P_=C.alisa(P_,I_,6);R2['lia_'+n]=C.mayor(P_,I_,.3)
            else: print(n,'intraarticular: sin sitio')
    for n in R2:
        if n[:3] in('rad','llt','lcs','ama'):
            P_,I_=R2[n];G=[np.gradient(E.U,E.h,axis=a) for a in range(3)]
            for _ in range(12): d_=E.val(E.U,P_);g=np.stack([E.val(a,P_) for a in G],-1);g/=np.linalg.norm(g,axis=1,keepdims=True)+1e-9;P_=P_+np.clip(.00012-d_,0,.0006)[:,None]*g
            R2[n]=(P_,I_)
    return R2
def caja(A,T,D):
    """tórax entero para la respiración: costillas y cartílagos izquierdos (el otro lado es su espejo), esternón, vértebras y discos; cada malla se rehace lisa y cerrada"""
    n=json.load(open('data/catalog.json',encoding='utf8'));ve=[x[0] for k in range(1,13) for x in n if x[1]==f'Vertebra T{k}'];di=[x[0] for x in n if x[1].startswith('Intervertebral disc T') and 'L1' not in x[1]]
    G={f'cj_c{i+1}':['n%d'%q] for i,q in enumerate((187,189,192,188,186,191,190,277,195,196,193,194))};G.update({f'cj_k{i+1}':['n%d'%q] for i,q in enumerate((197,198,199,200,201,202,203,204,206,205))});G.update(cj_man=['n78'],cj_est=['n80'],cj_xif=['n79'],cj_ver=ve,cj_dis=di)
    for k,ids in G.items():
        Ps=[];Is=[];o=0
        for i in ids:
            P,I=A[i+'|P'],A[i+'|I']
            if k=='cj_xif': P,I=C.simple(C.alisa(P,I,4),I,2600);Ps.append(P);Is.append(I);continue  # hoja tan fina que el campo la pierde: la malla del atlas, alisada
            h=.0004 if k=='cj_c1' else .0009 if k=='cj_ver' else .0008;lo=P.min(0)-5*h;m=np.ceil((P.max(0)+5*h-lo)/h).astype(int);F=nd.gaussian_filter(C.campo(P,I,lo,h,m),.8);q,J=C.redes(F,lo,h);q=C.alisa(q,J,16 if k=='cj_c1' else 8);q,J=C.mayor(q,J,.1);q,J=C.simple(q,J,3600 if k in('cj_ver','cj_est') else 1300 if k=='cj_dis' else 2600);Ps.append(q);Is.append(J+o);o+=len(q)
        P,I=np.concatenate(Ps),np.concatenate(Is);T[k]=(P,I,C.normales(P,I));print(k,len(P),P.min(0).round(4),P.max(0).round(4))
if __name__=='__main__':
    que,atl,t=sys.argv[1:4];A=np.load(atl);F=f'{t}/datos.json';D=json.load(open(F)) if os.path.exists(F) else {}
    if que=='mallas':
        E,R,d=C.escena('tor',A);R.update(extras(E,R));D['tor']=d;np.savez(f'{t}/tor.npz',**{f'{n}|{q}':x for n,(P,I) in R.items() for q,x in (('P',P),('I',I))})
        for n,(P,I) in R.items(): e=np.sort(np.concatenate([I[:,[0,1]],I[:,[1,2]],I[:,[2,0]]]),1);u,c=np.unique(e,axis=0,return_counts=True);print(n,len(P),len(I),'abiertas',(c!=2).sum(),P.min(0).round(4),P.max(0).round(4))
        json.dump(D,open(F,'w'));json.dump({'tor':{}},open(f'{t}/tuneles.json','w'))
    if que=='junta': C.junta(A,t,sys.argv[4],['tor'],'columna_tor',lambda T,D:caja(A,T,D))
