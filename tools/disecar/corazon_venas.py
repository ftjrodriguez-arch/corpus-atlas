# Venas del corazón: se sacan las líneas centrales de las mallas del atlas (que mezclan varias venas), se reparten por su recorrido, se apoyan en el epicardio y se rehacen como tubos lisos.
#  n2132 (HRA) = seno coronario + final de la cardíaca mayor + marginal izquierda + vena de la aurícula izquierda + cardíaca menor + marginal derecha
#  n2130 = cardíaca media + venas anteriores del ventrículo derecho      n2131 = posteriores del ventrículo izquierdo      n2133 = repite, hundida en el músculo, la marginal izquierda (no se usa)
from corazon_vasos import *
from scipy.sparse.csgraph import dijkstra
from scipy.spatial import cKDTree
def linea_v(P,c,a,b,paso=.003,rm=.0022):
    """línea central y radio de una rama, entre los puntos a y b de la malla"""
    u=np.unique(c);e=np.concatenate([c[:,[0,1]],c[:,[1,2]],c[:,[2,0]]]);w=np.linalg.norm(P[e[:,0]]-P[e[:,1]],axis=1);A=coo_matrix((w,(e[:,0],e[:,1])),shape=(len(P),)*2).tocsr();A=A.maximum(A.T);ce=lambda q:u[np.argmin(np.linalg.norm(P[u]-q,axis=1))]
    s,t=ce(a),ce(b);d,pr=dijkstra(A,indices=s,return_predecessors=True);k=t;cam=[t]
    while k!=s: k=pr[k];cam.append(k)
    cam=np.array(cam[::-1]);C=[];n=max(4,int(d[t]/paso));lim=np.linspace(0,d[t],n+1)
    for i in range(n):
        v=u[(d[u]>=lim[i]-1e-9)&(d[u]<=lim[i+1]+1e-9)];x=cam[(d[cam]>=lim[i]-1e-9)&(d[cam]<=lim[i+1]+1e-9)]
        if not len(x): continue
        m,l=connected_components(A[v][:,v],directed=False);q=P[v[l==l[np.where(v==x[0])[0][0]]]]
        if len(q)>4: C.append(q.mean(0))
    C=np.array(C);C[1:-1]=.5*C[1:-1]+.25*(C[2:]+C[:-2]);D=eje_(C,max(8,int(d[t]/.002)));D=gf(D,1.2,axis=0,mode='nearest')
    T=nr(np.gradient(D,axis=0));kd=cKDTree(D);dd,ii=kd.query(P[u]);r=np.full(len(D),np.nan)
    for i in range(len(D)):
        q=P[u[ii==i]]-D[i]
        if len(q)>2: q=q-(q@T[i])[:,None]*T[i];z=np.linalg.norm(q,axis=1);z=z[z<rm];r[i]=np.median(z) if len(z)>2 else np.nan
    g=~np.isnan(r);r=np.interp(np.arange(len(D)),np.where(g)[0],r[g]);return D,gf(np.minimum(r,np.median(r)*1.8),2,mode='nearest')
class Epi:
    """distancia con signo a la unión de varias mallas cerradas (positiva fuera)"""
    def __init__(s,ms): s.T=[trimesh.Trimesh(*m,process=False) for m in ms]
    def __call__(s,p):
        b=np.full(len(p),9.);D=np.zeros_like(p)
        for t in s.T:
            q,d,f=trimesh.proximity.closest_point(t,p);n=np.sign(((p-q)*t.face_normals[f]).sum(1));de=np.where(t.contains(p),-d,d);g=nr((p-q)*np.sign(de)[:,None]);g=np.where((d<1e-6)[:,None],t.face_normals[f],g);k=de<b;b[k]=de[k];D[k]=g[k]
        return b,D
def apoya(C,r,E,solo=True,h=.55,it=7,fijo=None):
    """lleva la línea a h·r por encima del epicardio; solo=True: únicamente donde estaba más honda"""
    a0=E(C)[0]
    for k in range(it):
        d,g=E(C);x=h*r-d
        if solo: x=np.maximum(x,0)
        m=g*np.clip(x,-.004,.004)[:,None]
        if fijo is not None: m*=fijo[:,None]
        C=C+m
        if k<it-2: C=np.concatenate([C[:1],.5*C[1:-1]+.25*(C[2:]+C[:-2]),C[-1:]])
    return C,a0,E(C)[0]
def vena(C,r,M=14,punta=(False,True),fin=None):
    """tubo macizo con extremos redondeados; punta: se afina en ese extremo"""
    n=len(C);r=r.copy();s=np.linspace(0,1,n)
    if punta[1]: r*=1-.5*ss(.6,1,s)
    if punta[0]: r*=1-.5*ss(.4,0,s) if False else 1-.5*(1-ss(0,.4,s))
    e0,e1=C[0].copy(),C[-1].copy();C=gf(C,.8,axis=0,mode='nearest');C[0],C[-1]=e0,e1;T,U,W=marcos(C);an=np.arange(M)*2*np.pi/M;q=np.cos(an)[None,:,None]*U[:,None]+np.sin(an)[None,:,None]*W[:,None];R=[]
    for f in (80,55,28): f=np.radians(f);R.append(C[0]-T[0]*r[0]*np.sin(f)+q[0]*r[0]*np.cos(f))
    R+=list(C[:,None]+q*r[:,None,None])
    for f in (28,55,80): f=np.radians(f);R.append(C[-1]+T[-1]*r[-1]*np.sin(f)+q[-1]*r[-1]*np.cos(f))
    R=np.array(R);N=len(R);P=np.concatenate([R.reshape(-1,3),C[:1]-T[0]*r[0],C[-1:]+T[-1]*r[-1]]);k=N*M;j=np.arange(M);z=(j+1)%M;I=np.concatenate([lados(N,M),np.stack([np.full(M,k),z,j],1),np.stack([np.full(M,k+1),(N-1)*M+j,(N-1)*M+z],1)]);return P,(I if vol(P,I)>0 else I[:,::-1])
ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((np.asarray(x,float)-a)/(b-a),0,1))
def arco_(C): return np.concatenate([[0],np.cumsum(np.linalg.norm(np.diff(C,axis=0),axis=1))])
def boca(q,G):
    """el seno del HRA acaba a 3 mm de la aurícula derecha: se prolonga por la pared, de unos 5 mm, hasta su cara interior (Gray: el seno termina en la aurícula derecha)"""
    C,r=q;P,I=G('n2072');c=max(comps(P,I),key=len);t=trimesh.Trimesh(P,c,process=False);s=np.sign(vol(P,c));e=C[-1];a,_,f=trimesh.proximity.closest_point(t,e[None]);n=t.face_normals[f[0]]*s;d=nr(nr(a[0]-e)-n);h,_,fi=t.ray.intersects_location([a[0]+d*2e-4],[d]);o=np.argsort(np.linalg.norm(h-a[0],axis=1))[0];g=np.linalg.norm(h[o]-a[0]);m=t.face_normals[fi[o]];m=m*np.sign(m@d);b=a[0]+d*(g+.0006);print('   boca del seno: pared mm',round(g*1e3,1),'orificio',np.round(b*1e3,1))
    C=np.concatenate([C[:-1],[a[0],.5*(a[0]+b),b]]);r=np.concatenate([r[:-1],r[-4:-1]])
    # lo que sobresaldría dentro de la aurícula, para recortarlo: la boca queda a ras de la pared
    u=nr(np.cross(m,[0,1,.3]));w=np.cross(m,u);Q=np.array([h[o]+m*z+u*x*.012+w*y*.012 for z in (.0002,.012) for x,y in ((-1,-1),(1,-1),(1,1),(-1,1))]);T=np.array([[0,2,1],[0,3,2],[4,5,6],[4,6,7],[0,1,5],[0,5,4],[1,2,6],[1,6,5],[2,3,7],[2,7,6],[3,0,4],[3,4,7]]);return C,r,(Q,T if vol(Q,T)>0 else T[:,::-1])
def hasta(q,p,E,n=9):
    """prolonga una vena por la superficie hasta p"""
    C,r=q;x=np.linspace(0,1,n+1)[1:-1,None];T=nr(C[-1]-C[-4]);L=np.linalg.norm(p-C[-1]);X=C[-1]*(1-x)+p*x+T*L*.25*np.sin(np.pi*x);D=np.concatenate([C,X]);return D,np.concatenate([r,np.full(len(X),np.median(r[-5:]))])
def venas(G,pon):
    mm=lambda *p:np.array(p)*1e-3;V={}
    P,I=G('n2132');cs=sorted(comps(P,I),key=lambda c:-len(c));A=(P,cs[0]);B=(P,cs[1]);P,I=G('n2130');c3=sorted(comps(P,I),key=lambda c:-len(c));M=[(P,c) for c in c3]
    P9,I9=G('n2079');k9=sorted(comps(P9,I9),key=lambda c:-abs(vol(P9,c)));E=Epi([(P9,k9[0] if vol(P9,k9[0])>0 else k9[0][:,::-1]),(P9,k9[1] if vol(P9,k9[1])>0 else k9[1][:,::-1]),G('n2076'),G('n2077'),(G('n2072')[0],max(comps(*G('n2072')),key=len))])
    J=mm(50.5,1284.5,-9);seno=linea_v(*A,J,mm(7,1261,10),rm=.0065);bajo=linea_v(*A,mm(7,1261,10),mm(8,1246,19),rm=.005);may=linea_v(*A,mm(46.5,1311,7),J,rm=.004);aur=linea_v(*A,mm(46,1327,15),mm(46.5,1311,7));mi=linea_v(*A,mm(53,1283,-11),mm(90,1252,36))
    P,I=G('n2128');gm=linea_v(P,I,mm(70,1232,81),mm(48.5,1310.5,8));media=linea_v(*M[0],mm(72,1227.5,76),mm(9.5,1246,18.5))
    men=linea_v(*B,mm(-20.5,1255,63),mm(5,1247,19));mde=linea_v(*B,mm(6,1242,71),mm(-20.5,1255,64));an2=linea_v(*M[2],mm(2,1249,78),mm(-22,1273,63))
    a=M[1];ant1=linea_v(*a,mm(9,1297,72),mm(-12,1295.5,57));ant3=linea_v(*a,mm(2,1287.5,75),mm(-12,1295.5,57))
    u=lambda *q:(np.concatenate([x[0] for x in q]),np.concatenate([x[1] for x in q]))
    def junta(q): C,r=q;d=np.concatenate([[0],np.cumsum(np.linalg.norm(np.diff(C,axis=0),axis=1))]);n=max(8,int(d[-1]/.002));D=eje_(C,n);return gf(D,1.5,axis=0,mode='nearest'),gf(np.interp(np.linspace(0,1,n),d/d[-1],r),2.5,mode='nearest')
    P1,I1=G('n2131');pc=comps(P1,I1);pc.sort(key=lambda c:-len(c));pl=[]
    ends=[(mm(19,1262,-7),mm(77,1250,48)),(mm(43,1244.5,6),mm(52,1238,24)),(mm(52,1245,7),mm(71,1254,13)),(mm(62,1241.5,17),mm(67,1240,38)),(mm(32,1251,-2),mm(47,1260,-11)),(mm(41,1252.5,-5),mm(51,1254,-4)),(mm(46,1238.5,20),mm(48,1238,25)),(mm(69,1243,23),mm(73,1246,29))]
    for c in pc:
        q=min(range(8),key=lambda k:cKDTree(P1[np.unique(c)]).query(ends[k][0])[0]+cKDTree(P1[np.unique(c)]).query(ends[k][1])[0]);pl.append((q,linea_v(P1,c,*ends[q])))
    pl.sort(key=lambda x:x[0]);inf={}
    def fin(id,q,solo=True,h=.55,pega=None,punta=(True,False),part=None):
        C,r=q;C,a,b=apoya(C,r,E,solo,h)
        if pega is not None:   # el extremo final entra en la vena que la recibe
            D=pega;k=np.argmin(np.linalg.norm(D-C[-1],axis=1));C=np.concatenate([C,[.5*(C[-1]+D[k]),D[k]]]);r=np.concatenate([r,r[-1:],r[-1:]]);q_=C[-1];C,r=junta((C,r));C[-3:]=[C[-3]*.6+(.4*C[-3]+.0*q_),.5*C[-3]+.5*q_,q_]
        inf.setdefault(id,[]).append((a,b,r));V.setdefault(id,[]).append(vena(C,r,punta=punta));return C
    # el seno sigue a la cardíaca mayor sin escalón: empieza con su calibre y se ensancha poco a poco
    q=np.linspace(0,1,len(seno[0]));rj=np.median(may[1][-4:]);rs=np.median(seno[1][len(q)//3:]);seno=(seno[0],rj+(rs-rj)*ss(0,.45,q))
    # la mayor y el seno se apoyan juntos, como una sola vena, y después se parten: así no se hunde la unión
    C,r=junta(u(gm,may,seno));a0=E(C)[0];C=apoya(C,r,E,True,.7,30)[0]
    # en la unión (surco entre la aurícula y el ventrículo) la línea hacía un codo metido en el surco: se tiende un arco y se saca hacia fuera del corazón hasta que el vaso queda a la vista
    q=np.linalg.norm(C-J,axis=1);k=np.where(q<.009)[0];z=np.ones(len(C),bool);z[k.min():k.max()+1]=0;ar=np.concatenate([[0],np.cumsum(np.linalg.norm(np.diff(C,axis=0),axis=1))])
    from scipy.interpolate import PchipInterpolator
    C[~z]=PchipInterpolator(ar[z],C[z])(ar[~z]);C=gf(C,1.,axis=0,mode='nearest');fu=nr(J-mm(17.7,1276,25.7));ce=ss(.022,.010,q)
    for _ in range(40):
        d_,g_=E(C);f_=np.maximum(.75*r-d_,0)
        if f_.max()<1e-4: break
        C=C+gf(((g_*(1-ce)[:,None]+fu*ce[:,None])*f_[:,None]),1.5,axis=0,mode='nearest')
    print('     vueltas',_)
    b0=E(C)[0];kj=np.argmin(np.linalg.norm(C-J,axis=1));print('     unión mayor–seno: hondura mm',np.round(b0[kj-6:kj+8]*1e3,1),'radio',np.round(r[kj-6:kj+8]*1e3,1))
    S,rs_,tb=boca((C[kj:],r[kj:]),G);pon('F_boca',*tb);r=np.concatenate([r[:kj],rs_]);GM=C[:kj+1];V['n2132']=[vena(S,r[kj:],punta=(False,False))];z=arco_(S);k=np.where(z>z[-1]-.016)[0];d_=nr(S[-1]-S[-3])*.004;pon('L_seno',*vena(np.concatenate([S[k],S[-1:]+d_/2,S[-1:]+d_]),np.concatenate([np.maximum(r[kj:][k]-.0008,.001)*(1-.75*(1-ss(0,.35,np.linspace(0,1,len(k))))),[r[-1]-.0008]*2]),M=20,punta=(False,False)));pon('F_seno',*vena(np.concatenate([S[k],S[-1:]+d_/2,S[-1:]+d_]),np.concatenate([r[kj:][k],r[-1:],r[-1:]]),M=20,punta=(False,False)));V['n2128']=[vena(GM,r[:kj+1],punta=(True,False))];inf['n2132']=[(a0[kj:],b0[kj:],r[kj:])];inf['n2128']=[(a0[:kj],b0[:kj],r[:kj])]
    ME=fin('n2130',junta(u(media,(bajo[0][::-1],np.minimum(bajo[1][::-1],.0032)))),pega=S[-9:-6]);MN=fin('v_menor',hasta(men,S[-5],E),pega=S[-5:-3])
    fin('v_marg_d',mde,pega=apoya(men[0],men[1],E)[0][:3]);fin('v_marg_i',(mi[0][::-1],mi[1][::-1]),pega=S[:4]);fin('v_aur_i',aur,pega=GM[-26:]);
    for q in (an2,ant1,ant3): fin('v_ant',q)
    main=None
    for q,(C,r) in pl:
        r=r*.95
        if q==0: main=fin('n2131',(C[::-1],r[::-1]),False,.5,pega=S)
        elif q==6: continue   # trozo suelto de 5 mm, sin conexión con el resto
        else: o=fin('n2131',(C[::-1],r[::-1]),False,.5,pega=main);main=np.concatenate([main,o])
    for id,l in V.items():
        if id in ('n2131','v_ant','n2130','v_menor'):  # tramos que Blender une en una sola pieza
            for q,m in enumerate(l): pon('T_%s_%d'%(id,q),*m)
        else: pon(id,*une(*l))
        x=inf[id];print('     profundidad del centro mm (− dentro): antes',[round(a.min()*1e3,1) for a,_,_ in x],'después',[round((b).min()*1e3,1) for _,b,_ in x],'radio',[round(np.median(r)*1e3,1) for _,_,r in x])
    # la vena marginal acompaña a la rama marginal de la coronaria derecha: ¿cuál de las dos candidatas?
    P,I=G('n2122');mg=cKDTree(P[np.unique(sorted(comps(P,I),key=lambda c:-len(c))[1])]);print('   distancia media a la arteria marginal derecha mm: rama de n2132',round(mg.query(mde[0])[0].mean()*1e3,1),'· rama de n2130',round(mg.query(an2[0])[0].mean()*1e3,1))
