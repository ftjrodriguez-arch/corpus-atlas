# Piezas propias del tráiler «corazón», calculadas sobre las mallas del atlas (trailers/modelos/corazon.glb y data/corazon.glb):
#  · cavidades de los dos ventrículos por vóxeles (0,6 mm) y red de Purkinje sobre su endocardio, siempre dentro: caminos más cortos desde las ramas hasta puntos repartidos por la pared.
#    La rama derecha baja por el tabique, sigue la trabécula septomarginal hasta el papilar anterior y ahí se continúa con la red (Snell, PDF p0455); lo mismo la izquierda por sus dos fascículos y el septal.
#  · haz de His y ramas en una pieza continua; cuerdas de la mitral desde la punta de cada papilar a la mitad vecina de las dos valvas (Snell p0449-0451).
#  · válvulas aórtica y pulmonar ajustadas a la luz medida (cerradas en la posición, abiertas en _b) y el segmento de pared que las rodea (Snell p0450: uniones de las valvas a la pared).
# Uso: node vuelca.js <glb> <base> para cada GLB; python corazon_red.py <base corazon.glb> <base data/corazon.glb> <salida sin extensión>; node empaqueta.js trailers/modelos/corazon_red.glb <salida>
import sys,json,os,numpy as np;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from fusion import *;from scipy.sparse import coo_matrix;from scipy.sparse.csgraph import connected_components,dijkstra;from scipy.spatial import cKDTree
def lee(b):
    r=open(b+'.bin','rb').read();D={}
    for e in json.load(open(b+'.json')): D[e['id']]=(np.frombuffer(r,np.float32,e['at']['POSITION'][1]*3,e['at']['POSITION'][0]).reshape(-1,3).astype(float),np.frombuffer(r,np.uint32,e['i'][1],e['i'][0]).reshape(-1,3).astype(int))
    return D
nr=lambda v:v/(np.linalg.norm(v,axis=-1,keepdims=True)+1e-12)
def suelda(P,I):
    u,i=np.unique(np.round(P*2e5).astype(int),axis=0,return_inverse=True);i=i.ravel();Q=np.zeros((len(u),3));np.add.at(Q,i,P);return Q/np.bincount(i)[:,None],i[I]
def partes(P,I):
    P,I=suelda(P,I);l=connected_components(coo_matrix((np.ones(len(I)*2),(I[:,[0,1]].ravel('F'),I[:,[1,2]].ravel('F'))),shape=(len(P),)*2),False)[1];return [(P,I[l[I[:,0]]==k]) for k in np.unique(l[I[:,0]])]
def curva(P,n):  # Catmull-Rom centrípeta aproximada: remuestreo suave por longitud
    P=np.asarray(P,float);s=np.r_[0,np.cumsum(np.linalg.norm(np.diff(P,axis=0),axis=1))];from scipy.interpolate import PchipInterpolator as I;return I(s/s[-1],P)(np.linspace(0,1,n))
def tubo(P,r,k=7):
    """tubo cerrado por dos casquetes redondeados"""
    P=np.asarray(P,float);r=np.broadcast_to(r,len(P)).astype(float);T=nr(np.gradient(P,axis=0));a,b=T[0]*r[0],T[-1]*r[-1];P=np.concatenate([[P[0]-a,P[0]-.7*a],P,[P[-1]+.7*b,P[-1]+b]]);r=np.concatenate([[r[0]*.05,r[0]*.7],r,[r[-1]*.7,r[-1]*.05]]);T=np.concatenate([[T[0]]*2,T,[T[-1]]*2]);n=len(P)
    u=nr(np.cross(T[0],[.3,.9,.2]));R=np.zeros((n,k,3));N=R.copy();an=np.arange(k)/k*2*np.pi
    for i in range(n):
        u=nr(u-T[i]*(u@T[i]));w=np.cross(T[i],u);N[i]=np.cos(an)[:,None]*u+np.sin(an)[:,None]*w;R[i]=P[i]+N[i]*r[i]
    q=np.arange(n-1)[:,None]*k+np.arange(k);s=np.arange(n-1)[:,None]*k+(np.arange(k)+1)%k;return R.reshape(-1,3),N.reshape(-1,3),np.concatenate([np.stack([q,s,s+k],-1).reshape(-1,3),np.stack([q,s+k,q+k],-1).reshape(-1,3)])
class Pz:
    def __init__(s): s.P=[];s.N=[];s.I=[];s.S=[];s.n=0
    def tubo(s,P,r,S=0,k=7):
        V,N,I=tubo(P,r,k);s.P.append(V);s.N.append(N);s.I.append(I+s.n);s.n+=len(V);S=np.broadcast_to(S,len(P));s.S.append(np.repeat(np.r_[S[0],S[0],S,S[-1],S[-1]],k))
    def sale(s): return np.concatenate(s.P),np.concatenate(s.N),np.concatenate(s.I),np.concatenate(s.S)
def guarda(sal,SAL):
    """<sal>.json + <sal>.bin en el formato de empaqueta.js"""
    b=open(sal+'.bin','wb');off=0;plan=[]
    for id,P,N,I,at in SAL:
        L=[P.astype('f4'),N.astype('f4'),I.astype('u4')];q=dict(id=id,nv=len(P),ni=int(I.size),off=off,at={});k=len(P)*24+I.size*4
        for a_,x in at.items(): x=np.asarray(x,'f4');q['at'][a_]=[k,3 if x.ndim==2 else 1];k+=x.nbytes;L.append(x)
        for x in L: b.write(x.tobytes())
        off+=k;plan.append(q)
    b.close();json.dump(plan,open(sal+'.json','w'))
def corazon():
    SAL=[]
    def pon(id,P,N,I,**at): SAL.append((id,P,N,I,at));print(id,len(P),len(I),np.round(P.min(0),4),np.round(P.max(0),4))
    C=lee(sys.argv[1]);E=lee(sys.argv[2]);H=.0006;o=np.array([-.045,1.175,-.055]);n=(240,310,250);cen=lambda k:C[k][0].mean(0)
    vox=lambda P:tuple(np.clip(((np.atleast_2d(P)-o)/H).astype(int),0,np.array(n)-1).T)
    def lleno(k): return np.maximum.reduce([solido(P,I,o,H,n) for P,I in partes(*C[k])])>.5
    VI,VD,AI,AD,TP=[lleno(k) for k in('n2079','n2076','n2077','n2072','n2081')];ao=lleno('n2202');MI,TRI=lleno('xMVa'),lleno('xTVa')
    G=np.stack(np.meshgrid(*[o[i]+(np.arange(n[i])+.5)*H for i in range(3)],indexing='ij'),-1)
    tej=VI|VD|AI|AD|TP|MI|TRI
    def cavidad(sem,topes):
        L=(ni.distance_transform_edt(~tej)*H>.0017)  # las rendijas de menos de 3,4 mm (surcos del anillo, entre trabéculas) no cuentan como paso
        for c,a,d in topes: L&=((G-c)@a)<d
        e,_=ni.label(L);e=e==e[vox(sem)][0];return (ni.distance_transform_edt(~e)*H<.0018)&~tej
    eM=nr(cen('n2079')-cen('n2077'));eT=nr(cen('n2076')-cen('n2072'));cM,cT=C['xMVa'][0],C['xTVa'][0]
    aM=cM[(cM@eM)<np.quantile(cM@eM,.06)].mean(0);aT=cT[(cT@eT)<np.quantile(cT@eT,.06)].mean(0)
    sj=json.load(open(os.path.dirname(os.path.abspath(__file__))+'/../../data/corazon.json',encoding='utf8'))['verif'];SG={k:(np.array(v['C']),nr(np.array(v['eje']))) for k,v in sj['sigmoideas'].items()}
    cVI=cavidad([.052,1.268,.035],[(aM,-eM,-.002),(SG['ao'][0],SG['ao'][1],-.004)]);cVD=cavidad([.022,1.262,.06],[(aT,-eT,-.002),(SG['pu'][0],SG['pu'][1],-.006)])
    print('cavidades mL',cVI.sum()*H**3*1e6,cVD.sum()*H**3*1e6)
    if '--ver' in sys.argv:
        L=tej*2;L[cVI]=4;L[cVD]=6;np.save(sys.argv[3]+'_lab.npy',L.astype(np.int8))
    # ── red sobre el endocardio: superficie de la cavidad metida 0,45 mm ──
    def endocardio(c):
        d=ni.distance_transform_edt(c)*H;V,T=red(ni.gaussian_filter(np.clip(.5+(d-.0006)/.0012,0,1).astype(np.float32),.8),o,H);l=partes(V,T);V,T=max(l,key=lambda q:len(q[1]));u,i=np.unique(T,return_inverse=True);return V[u],i.reshape(-1,3)
    rng=np.random.default_rng(7)
    def grafo(V,T):
        e=np.unique(np.sort(np.concatenate([T[:,[0,1]],T[:,[1,2]],T[:,[2,0]]]),1),axis=0);L=np.linalg.norm(V[e[:,0]]-V[e[:,1]],axis=1);k=cKDTree(V[rng.choice(len(V),260,False)]);z=rng.uniform(.75,1.7,260);d,j=k.query(V,4);w=1/(d+.001);q=(z[j]*w).sum(1)/w.sum(1)*rng.uniform(.75,1.25,len(V));w=L*(q[e[:,0]]+q[e[:,1]])/2;return coo_matrix((np.r_[w,w],(np.r_[e[:,0],e[:,1]],np.r_[e[:,1],e[:,0]])),shape=(len(V),)*2).tocsr()
    def liso(P,it=4):
        P=P.copy()
        for _ in range(it): P[1:-1]=P[1:-1]*.4+(P[:-2]+P[2:])*.3
        return P
    def redP(V,T,sem,vale,sep,c,rm):
        """sem: (punto, distancia recorrida). Devuelve la pieza con S = distancia desde el origen del haz de His (m)"""
        W=grafo(V,T);k=cKDTree(V);iv=np.array([k.query(p)[1] for p,_ in sem]);dv=np.array([d for _,d in sem]);D,pr,fu=dijkstra(W,indices=iv,return_predecessors=True,min_only=True)
        cand=np.flatnonzero(vale(V)&np.isfinite(D));cand=cand[rng.permutation(len(cand))];ob=[];tr=[]
        for i in cand:
            if not ob or min(np.linalg.norm(V[ob]-V[i],axis=1))>sep: ob.append(i)
        cu=np.zeros(len(V),int);cam=[]
        for i in ob:
            p=[i]
            while pr[p[-1]]>=0: p.append(pr[p[-1]])
            cam.append(p[::-1]);cu[p]+=1
        z=Pz();he=np.zeros(len(V),bool);S=np.full(len(V),np.nan)
        for i,d in zip(iv,dv): S[i]=d;he[i]=True
        ra=lambda q:np.clip(.00015+.00006*np.sqrt(q),.00015,rm);dentro=ni.distance_transform_edt(c)*H;ptos=[]
        def traza(p,q):
            P=liso(V[p]);r=ra(q)
            if len(P)>4: m=max(4,int(len(P)*.62));s=np.linspace(0,1,len(P));t=np.linspace(0,1,m);r=np.interp(t,s,r);P=curva(P,m)
            z.tubo(P,r,np.interp(np.linspace(0,1,len(P)),np.linspace(0,1,len(p)),S[p]),5);ptos.append(P)
        for p in sorted(cam,key=len,reverse=True):
            a=max(i for i,v in enumerate(p) if he[v]);p=p[a:]
            if len(p)<4: continue
            L=np.r_[0,np.cumsum(np.linalg.norm(np.diff(V[p],axis=0),axis=1))];S[p]=S[p[0]]+L;he[p]=True;traza(p,cu[p])
        # anastomosis: puntas unidas al tramo vecino más cercano de otra rama
        hh=np.flatnonzero(he);kh=cKDTree(V[hh])
        for i in ob[::2]:
            if not he[i]: continue
            dd,pp=dijkstra(W,indices=i,return_predecessors=True,limit=.014);j=[q for q in hh[kh.query_ball_point(V[i],.0085)] if np.isfinite(dd[q]) and dd[q]>.0045 and abs(S[q]-S[i])<.02];j=[q for q in j if np.linalg.norm(V[q]-V[i])>.003]
            if not j: continue
            f=max(j,key=lambda q:np.linalg.norm(V[q]-V[i])-1.4*abs(np.linalg.norm(V[q]-V[i])-.0055));p=[f]
            while pp[p[-1]]>=0: p.append(pp[p[-1]])
            if len(p)>5: s0,s1=S[p[0]],S[p[-1]];q=np.linspace(s0,s1,len(p));o_=S[p].copy();S[p]=q;traza(p,np.ones(len(p)));S[p]=np.where(np.isfinite(o_),o_,q)
        A=np.concatenate(ptos);print('  puntas',len(ob),'puntos',len(A),'fuera del corazón',int((~(tej|c)[vox(A)]).sum()),'· hondura máxima en la pared mm',round(float((ni.distance_transform_edt(~c)*H)[vox(A)].max()*1000),2));return z
    B=np.array(sj['anclas']['bif']);AV=np.array(sj['anclas']['av']);HS=np.array(sj['anclas']['his'])
    Vi,Ti=endocardio(cVI);Vd,Td=endocardio(cVD);ki,kd=cKDTree(Vi),cKDTree(Vd);print('endocardio',len(Vi),len(Vd))
    pap=C['n2074'][0];pI=[C['xLVpa'][0],C['n2078'][0]]
    def geo(V,T,pts):
        """camino pegado al endocardio que pasa por los puntos"""
        e=np.unique(np.sort(np.concatenate([T[:,[0,1]],T[:,[1,2]],T[:,[2,0]]]),1),axis=0);L=np.linalg.norm(V[e[:,0]]-V[e[:,1]],axis=1);W=coo_matrix((np.r_[L,L],(np.r_[e[:,0],e[:,1]],np.r_[e[:,1],e[:,0]])),shape=(len(V),)*2).tocsr();k=cKDTree(V);i=[k.query(p)[1] for p in pts];o_=[i[0]]
        for a,b in zip(i,i[1:]):
            pr=dijkstra(W,indices=a,return_predecessors=True)[1];p=[b]
            while pr[p[-1]]>=0: p.append(pr[p[-1]])
            o_+=p[::-1][1:]
        return liso(V[o_],14)
    lon=lambda P:np.r_[0,np.cumsum(np.linalg.norm(np.diff(P,axis=0),axis=1))]
    his=curva([AV+nr(HS-AV)*.0006,HS,HS+(B-HS)*.55,B],26);lh=lon(his);z=Pz();z.tubo(his,np.interp(np.linspace(0,1,26),[0,.3,1],[.00105,.0012,.0010]),lh,9);P,N,I,S=z.sale();Lh=lh[-1];pon('cd_his2',P,N,I,_s=S)
    z=Pz();semI=[]
    def rama(z,V,T,pts,r,ini,d0,k=8):
        g=geo(V,T,pts);P=np.concatenate([[ini],g[4:]]);m=max(12,len(P)//2);P=curva(liso(np.concatenate([curva([ini,g[4]],8)[:-1],g[4:]]),10),m);L=d0+lon(P);z.tubo(P,np.interp(np.linspace(0,1,m),np.linspace(0,1,len(r)),r),L,k);return P,L
    def anc(k): return np.array(sj['anclas'][k])
    ej=nr(Vi[np.argmax(np.linalg.norm(Vi-aM,axis=1))]-aM);ap=Vi[np.argmax((Vi-aM)@ej)]
    for pts in ([B+ej*.012,anc('rama_izq_sep'),anc('rama_izq_sep')+ej*.018],[B+ej*.010,anc('rama_izq_ant'),pI[0][np.argsort(-(pI[0]@ej))[:20]].mean(0)],[B+ej*.010,anc('rama_izq_post'),pI[1][np.argsort(-(pI[1]@ej))[:20]].mean(0)]):
        P,L=rama(z,Vi,Ti,pts,[.0010,.0008,.0006,.0004],B,Lh);semI+=[(P[i],L[i]) for i in range(int(len(P)*.35),len(P),4)]
    P,N,I,S=z.sale();pon('cd_ri2',P,N,I,_s=S)
    # derecha: tabique → trabécula septomarginal → base del papilar anterior → pared libre
    tb=E['tm_trabecula'][0];Bd=Vd[kd.query(B+.0+(anc('rama_der')-B)*.25)[1]];z=Pz();g=geo(Vd,Td,[Bd,anc('rama_der'),tb[np.argmin(tb[:,2])]]);tr=curva([tb[np.argsort(tb[:,2])[:12]].mean(0),tb.mean(0),tb[np.argsort(-tb[:,2])[:12]].mean(0)],14)
    base=pap[np.argsort(np.linalg.norm(pap-tr[-1],axis=1))[:8]].mean(0);P=liso(np.concatenate([curva([B,B+(g[6]-B)*.5,g[6]],8)[:-1],g[6:],tr[1:],curva([tr[-1],base],4)[1:]]),12);P=curva(P,60);L=Lh+lon(P);z.tubo(P,np.interp(np.linspace(0,1,60),[0,.5,1],[.0010,.0008,.0006]),L,8)
    print('rama derecha: largo mm',round((L[-1]-Lh)*1000,1),'fin',P[-1],'a la pared mm',kd.query(P[-1])[0]*1000)
    semD=[]
    for i in (34,40,60):
        q=P[i-1];v=Vd[kd.query(q)[1]];d=np.linalg.norm(v-q)
        if d>.0004: z.tubo(curva([q,q+(v-q)*.5,v],6),.0005,np.linspace(L[i-1],L[i-1]+d,6),6)
        semD.append((v,L[i-1]+d))
    for i in range(26,34,4): semD.append((Vd[kd.query(P[i])[1]],L[i]))
    Pp,N,I,S=z.sale();pon('cd_rd2',Pp,N,I,_s=S)
    hI=(Vi-aM)@ej
    Z=redP(Vi,Ti,semI,lambda V:((V-aM)@ej)>.016,.0042,cVI,.00042);P,N,I,S=Z.sale();pon('cd_pi2',P,N,I,_s=S)
    Z=redP(Vd,Td,semD,lambda V:(((V-aT)@eT)>.012)&(((V-SG['pu'][0])@SG['pu'][1])<-.030),.0044,cVD,.00042);P,N,I,S=Z.sale();pon('cd_pd2',P,N,I,_s=S)
    # ── cuerdas de la mitral ──
    val=cM;h=(val-aM)@eM;kv=cKDTree(val);tips=[]
    for q in pI: d=q@eM;tips.append(q[np.argsort(d)[:6]].mean(0))
    # borde libre: por sectores alrededor del eje, el punto más bajo de la valva
    c0=val.mean(0);e1=nr(tips[0]-tips[1]);e1=nr(e1-eM*(e1@eM));e2=np.cross(eM,e1);an=np.arctan2((val-c0)@e2,(val-c0)@e1);bor=[]
    for a in np.linspace(-np.pi,np.pi,29)[:-1]:
        m=np.flatnonzero(np.abs(np.angle(np.exp(1j*(an-a))))<.14)
        if len(m): bor.append(val[m[np.argmax(h[m])]])
    bor=np.array(bor);print('borde libre',len(bor),'puntas',np.round(tips,4))
    for id,t,s,q in (('ch_ma2',tips[0],1,pI[0]),('ch_mp2',tips[1],-1,pI[1])):
        b=bor[((bor-c0)@e1)*s>-.001];b=b[np.argsort(np.arctan2((b-c0)@e2,((b-c0)@e1)*s))];ic=q.mean(0);z=Pz();gr=np.array_split(np.arange(len(b)),max(3,len(b)//3))
        for j,g in enumerate(gr):
            bb=b[g];dir_=nr(ic-t);la=nr(np.cross(dir_,eM));r0=t+dir_*.0014+la*(j-(len(gr)-1)/2)*.0007;m=bb.mean(0);J=r0+(m-r0)*.52;Z0=curva([r0,r0+(J-r0)*.5+la*rng.normal(0,.0003),J],9);z.tubo(Z0,np.linspace(.00048,.00036,9),0,7)
            for p in bb:
                f=nr(p-J);K=J+(p-J)*.55+np.cross(f,la)*rng.normal(0,.0004);z.tubo(curva([J-(J-r0)*.05,K,p+f*.0003],9),np.linspace(.00032,.00019,9),0,6)
                w=val[kv.query(p-eM*.0035)[1]];z.tubo(curva([K,K+(w-K)*.6+f*.0003,w],6),np.linspace(.00022,.00014,6),0,5)
        P,N,I,S=z.sale();pon(id,P,N,I)
    # ── sigmoideas: luz medida sobre los vóxeles ──
    par=ni.binary_dilation(ao)&~ni.binary_erosion(ao,iterations=2)
    for nom,Rn,Ht,th0 in(('ao',.0122,.0125,.35),('pu',.0125,.0125,.7)):
        c,a=SG[nom];u=nr(np.cross(a,[0,0,1.]));w=np.cross(a,u);zs=np.linspace(-.008,.013,15);th=np.arange(72)/72*2*np.pi;D=np.cos(th)[:,None]*u+np.sin(th)[:,None]*w
        M=(VD|TP) if nom=='pu' else (par|VI|MI|AI|AD);sd=np.arange(.004,.0165,.0003);ctr=c.copy()
        for _ in range(4):  # centra el eje en la luz
            Rm=np.full((15,72),np.nan)
            for i,zz in enumerate(zs):
                Q=ctr+a*zz+D[:,None]*sd[None,:,None];hit=M[vox(Q.reshape(-1,3))].reshape(72,-1);f=hit.argmax(1);Rm[i]=np.where(hit.any(1),sd[f],np.nan)
            md=np.where(np.isfinite(Rm[2:]).any(0),np.nanmedian(np.where(np.isfinite(Rm[2:]).any(0),Rm[2:],Rn),0),Rn);ctr=ctr+(D*np.clip(md,.006,.016)[:,None]).mean(0)*1.0
        R=np.where(np.isfinite(Rm),np.clip(Rm,Rn*.8,Rn*1.2),Rn*1.05);R=ni.gaussian_filter(ni.median_filter(np.pad(R,((0,0),(9,9)),'wrap'),(5,9),mode='nearest')[:,9:-9],(1.2,2.2),mode=('nearest','wrap'))-.0002
        print(nom,'luz mm: medida en',int(np.isfinite(Rm).sum()),'de',Rm.size,'radio',np.round(np.percentile(R,[0,25,50,75,100])*1000,1),'centro movido',np.round((ctr-c)*1000,1));c=ctr
        lz=lambda t,zz:ni.map_coordinates(np.c_[R,R[:,:1]],[np.clip((np.asarray(zz)-zs[0])/(zs[1]-zs[0]),0,14),(np.asarray(t)/(2*np.pi)*72)%72],order=1)
        dr=lambda t:np.cos(t)[...,None]*u+np.sin(t)[...,None]*w
        # pared: cara de dentro R, cara de fuera R + 1,1 mm
        m=len(zs);V=[];
        zp=np.linspace(-.0062,.0092,m)
        Rp=np.stack([ni.map_coordinates(R,[np.full(72,(z_-zs[0])/(zs[1]-zs[0])),np.arange(72)],order=1) for z_ in zp])
        for ex in(0,.0011): V.append((c+a*zp[:,None,None]+D[None]*(Rp+ex)[...,None]).reshape(-1,3))
        q=np.arange(m-1)[:,None]*72+np.arange(72);s=np.arange(m-1)[:,None]*72+(np.arange(72)+1)%72;F=[];K=m*72
        for d,(x,y) in((0,(q,s)),(K,(s,q))): F+=[np.stack([x,y,y+72],-1).reshape(-1,3)+d,np.stack([x,y+72,x+72],-1).reshape(-1,3)+d]
        b=np.arange(72);b2=(b+1)%72;t=(m-1)*72;F+=[np.stack([b,K+b,K+b2],1),np.stack([b,K+b2,b2],1),np.stack([t+b,t+b2,K+t+b2],1),np.stack([t+b,K+t+b2,K+t+b],1)];V=np.concatenate(V);F=np.concatenate(F);pon('rz_'+nom,V,normales(V,F),F)
        zn,zc=-.40*Ht,.55*Ht;nu,nv=25,15;VC=[];VO=[];F=[]
        for k in range(3):
            u_=np.linspace(0,1,nu);t=th0+(k-.5)*2*np.pi/3+u_*2*np.pi/3;za=zn+(zc-zn)*(1-np.sin(np.pi*u_)**1.35);A=c+a*za[:,None]+dr(t)*lz(t,za)[:,None];c0_,c1_=A[0],A[-1];ce=c+a*(zc-.16*Ht);q=u_[:,None]
            Fc=np.where(q<=.5,c0_+(ce-c0_)*(2*q),ce+(c1_-ce)*(2*q-1));zo=zc+.02*Ht;Fo=c+a*zo+dr(t)*(lz(t,np.full(nu,zo))*(.93-.05*np.sin(np.pi*u_)))[:,None];Fo[0],Fo[-1]=A[0],A[-1]
            for Fe,ab,Z in((Fc,0,VC),(Fo,1,VO)):
                v=np.linspace(0,1,nv)[None,:,None];S=A[:,None]*(1-v)+Fe[:,None]*v;bl=(np.sin(np.pi*v)*np.sin(np.pi*q)[:,None]**.75);S=S-a*(0 if ab else .30*Rn)*bl;d=S-c;h_=d@a;ra_=d-h_[...,None]*a;rr=np.linalg.norm(ra_,axis=-1);rd=ra_/(rr[...,None]+1e-9);rr=rr+(.20 if ab else .08)*Rn*bl[...,0];tt=np.arctan2(rd@w,rd@u);mx=lz(tt,h_)*(1-.04*v[...,0]);S=c+a*h_[...,None]+rd*np.minimum(rr,mx)[...,None]
                N=nr(np.cross(np.gradient(S,axis=0),np.gradient(S,axis=1)));N=N*np.sign((N*(-rd)).sum(-1).mean());g=.00045+.00025*np.clip((v-.86)/.14,0,1)+.0006*np.exp(-((q[:,None]-.5)/.06)**2)*np.clip((v-.8)/.2,0,1);Z+=[(S+N*g/2).reshape(-1,3),(S-N*g/2).reshape(-1,3)]
            o0=k*2*nu*nv;x=np.arange(nu-1)[:,None]*nv+np.arange(nv-1);x=x.ravel();M2=nu*nv
            F+=[np.stack([x,x+nv,x+nv+1],1)+o0,np.stack([x,x+nv+1,x+1],1)+o0,np.stack([x,x+nv+1,x+nv],1)+o0+M2,np.stack([x,x+1,x+nv+1],1)+o0+M2]
            rg=np.array([i*nv for i in range(nu)]+[(nu-1)*nv+j for j in range(1,nv)]+[i*nv+nv-1 for i in range(nu-2,-1,-1)]+[j for j in range(nv-2,0,-1)]);r2=np.roll(rg,-1);F+=[np.stack([rg,rg+M2,r2+M2],1)+o0,np.stack([rg,r2+M2,r2],1)+o0]
        VC,VO,F=np.concatenate(VC),np.concatenate(VO),np.concatenate(F);pon('va_'+nom,VC,normales(VC,F),F,_b=VO)
    # ── troncos del cayado: la carótida común y la subclavia izquierdas del atlas acaban a 3–8 mm del cayado de la malla HRA; se prolongan hasta dentro de su propia boca ──
    z=Pz()
    for q,r in(([[.0168,1.4000,.0031],[.0167,1.3958,.0033],[.0192,1.3885,.0040],[.0206,1.3815,.0042]],[.0034,.0042,.0054,.0062]),([[.0233,1.3930,-.0050],[.0231,1.3890,-.0053],[.0243,1.3860,-.0074],[.0250,1.3800,-.0085]],[.0030,.0037,.0045,.0052]),([[-.0045,1.4050,.0148],[-.0090,1.4098,.0160],[-.0148,1.4128,.0162],[-.0156,1.4190,.0157]],[.0030,.0040,.0050,.0040])): z.tubo(curva(q,18),np.interp(np.linspace(0,1,18),np.linspace(0,1,4),r),0,20)
    P,N,I,S=z.sale();pon('un_cay',P,N,I)
    guarda(sys.argv[3],SAL)
if __name__=='__main__': corazon()
