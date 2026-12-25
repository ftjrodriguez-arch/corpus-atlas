# Médula espinal para «Disecar» → Columna: la médula en su conducto (med_), el corte ampliado (cm_), el reflejo rotuliano (re_) y las vías (vi_).
#  · med_: vértebras y discos del atlas alisados, partidas por el centro del conducto (medida: eje de la duramadre del atlas, tools/medula/eje.json); la médula y sus alturas, de data/medula.json
#    (Prometheus, tabla de segmentos); ganglios de C2 a L2 donde los tiene el atlas; saco, raíces y filum, modelados sobre esas medidas
#  · cm_: corte en T2: contornos de la lámina torácica de Z-Anatomy (tools/medula/plantilla.json), extruidos y ampliados; allí hay a la vez asta lateral (Prometheus III, pág. 397) y un cuneiforme ya delgado,
#    porque desaparece por debajo de T3 (Prometheus III, pág. 404; Latarjet I, pág. 153: hasta la 2.ª vértebra torácica). Meninges, raíces y ganglio modelados
#  · re_: corte de forma lumbar (L3, sin asta lateral), con las neuronas del reflejo; pierna izquierda del atlas
#  · vi_: encéfalo y tronco del atlas (silueta alisada) y recorridos de data/vias.json, seguidos por la médula hasta L3
# Uso: python tools/disecar/columna_med.py <atlas.npz> <atlas2.npz> <t> disecar/columna_med_datos.json [med,cm,re,vi] ; GENQ=12 node tools/trailers/empaqueta.js disecar/modelos/columna_med.glb <t>/columna_med
import numpy as np,json,sys,os
from scipy import ndimage as nd
from scipy.interpolate import CubicSpline
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import columna as C
mm=.001;V=lambda *x:np.array(x,float)
def ruta(p,n=40):
    """curva suave por los puntos, a paso igual"""
    p=np.array(p,float);d=np.r_[0,np.cumsum(np.linalg.norm(np.diff(p,axis=0),axis=1)**.5)];c=CubicSpline(d,p,bc_type='natural')(np.linspace(0,d[-1],n*6));s=np.r_[0,np.cumsum(np.linalg.norm(np.diff(c,axis=0),axis=1))];q=np.linspace(0,s[-1],n);return np.stack([np.interp(q,s,c[:,i]) for i in range(3)],-1)
def tubo(p,r,m=10,punta=1):
    """tubo cerrado a lo largo de p; r: radio fijo o por punto; puntas redondeadas"""
    p=np.array(p,float);n=len(p);r=np.broadcast_to(np.asarray(r,float),(n,)).copy();t=np.gradient(p,axis=0);t/=np.linalg.norm(t,axis=1,keepdims=True)+1e-12
    if punta:
        a=[p[0]-t[0]*r[0]*k for k in(.95,.75,.4)];b=[p[-1]+t[-1]*r[-1]*k for k in(.4,.75,.95)];ra=[r[0]*k for k in(.3,.66,.92)];rb=[r[-1]*k for k in(.92,.66,.3)]
        p=np.r_[a,p,b];t=np.r_[[t[0]]*3,t,[t[-1]]*3];r=np.r_[ra,r,rb];n+=6
    u=np.cross(t[0],[0,0,1.]);u=np.cross(t[0],[1.,0,0]) if np.linalg.norm(u)<.1 else u;u/=np.linalg.norm(u);f=np.arange(m)/m*2*np.pi;Q=[]
    for i in range(n): u=u-t[i]*(u@t[i]);u/=np.linalg.norm(u);w=np.cross(t[i],u);Q.append(p[i]+r[i]*(np.cos(f)[:,None]*u+np.sin(f)[:,None]*w))
    return cierra(np.array(Q))
def cierra(Q,filo=0):
    """malla cerrada de anillos Q[n,m,3]; filo: tapas con vértices propios, para que la luz no haga un escalón donde dos tramos se tocan"""
    n,m,_=Q.shape;P=np.r_[Q.reshape(-1,3),[Q[0].mean(0)],[Q[-1].mean(0)]];g=np.arange(n*m).reshape(n,m);h=np.roll(g,-1,1);a,b,c,d=g[:-1].ravel(),g[1:].ravel(),h[1:].ravel(),h[:-1].ravel();t0,t1=g[0],g[-1]
    if filo: P=np.r_[P,Q[0],Q[-1]];t0=np.arange(m)+n*m+2;t1=t0+m
    I=np.concatenate([np.c_[a,b,c],np.c_[a,c,d],np.c_[np.full(m,n*m),t0,np.roll(t0,-1)],np.c_[np.full(m,n*m+1),np.roll(t1,-1),t1]]);v=np.einsum('ij,ij->i',P[I[:,0]],np.cross(P[I[:,1]],P[I[:,2]])).sum();return P,I if v>0 else I[:,::-1]
def junto(L):
    P=[];I=[];o=0
    for p,i in L: P.append(p);I.append(i+o);o+=len(p)
    return np.concatenate(P),np.concatenate(I)
def malla(F,lo,h,obj,it=6,mn=.02): P,I=C.redes(F,lo,h);P=C.alisa(P,I,it);P,I=C.mayor(P,I,mn);return C.simple(P,I,obj)
def recorta(P,I,d):
    """deja lo que tiene d <= 0, partiendo los triángulos por donde d vale 0"""
    d=np.where(np.abs(d)<1e-7,-1e-7,d);n=(d[I]>0).sum(1);J=[I[n==0]];N=[];c={}
    def corte(a,b):
        k=(min(a,b),max(a,b))
        if k not in c: t=d[a]/(d[a]-d[b]);c[k]=len(P)+len(N);N.append(P[a]+(P[b]-P[a])*t)
        return c[k]
    X=[]
    for t in I[(n==1)|(n==2)]:
        f=d[t]>0;i=int(np.argmax(f if f.sum()==1 else ~f));a,b,e=int(t[i]),int(t[(i+1)%3]),int(t[(i+2)%3]);u,v=corte(a,b),corte(a,e);X+=[(u,b,e),(u,e,v)] if f.sum()==1 else [(a,u,v)]
    P=np.r_[P,np.array(N).reshape(-1,3)];J=np.concatenate([J[0],np.array(X,int).reshape(-1,3)]);u,i=np.unique(J,return_inverse=True);return P[u],i.reshape(-1,3)
def trozo(P,I,m): J=I[m];u,i=np.unique(J,return_inverse=True);return P[u],i.reshape(-1,3)

# ── eje del conducto y medidas de la médula ──
EJ=np.array(json.load(open('tools/medula/eje.json'))['y_x_z_ancho_ap']);SEG=json.load(open('data/medula.json',encoding='utf8'))['seg']
# alturas de los segmentos frente a las vértebras de este modelo (med_datos.json, «vert»), según la tabla de Prometheus III, pág. 395 (PDF 412): C8 entre C6 y C7, T6 en T5, T12 en T10, L5 en T11, S1 en T12 y el coccígeo en L1;
# el cono acaba en el disco L1-L2 (Gray PDF 125, Snell pág. 134). Entre esos puntos fijos, reparto gradual. Los anchos son los de data/medula.json
_al=[13.1,13.1,13.1,13.0,12.9,12.8,12.8]+[9.8]+[18.5]*5+[20,24,24,23,21.5,19.5,14.5,9.8,9.5,9.2,8.9,8.6]+[8.8]*5+[8.5];_b=1.5500-np.r_[0,np.cumsum(_al)]*.001
for s,a,b in zip(SEG,_b[:-1],_b[1:]): s.update(y0=round(float(a),5),y1=round(float(b),5),yc=round(float(a+b)/2,5))
SG={s['n']:s for s in SEG}
_e=np.array([[.835,-.0840],[.858,-.0852],[.875,-.0852],[.890,-.0846],[.900,-.0841],[.910,-.0817],[.920,-.0765],[.930,-.0672],[.940,-.0592],[.948,-.0520],[.956,-.0470],[.970,-.0415],[.986,-.0365],[1.002,-.0310],[1.018,-.0285],[1.034,-.0272]]);_e=np.r_[_e,EJ[EJ[:,0]>1.045][:,[0,2]]]
_yy=np.arange(.83,1.56,.001);_zz=nd.gaussian_filter1d(np.interp(_yy,_e[:,0],_e[:,1]),4,mode='nearest');cz=lambda y:np.interp(y,_yy,_zz)
_s=np.array([[s['yc'],s['w']/2,s['ap']/2] for s in SEG][::-1]);YC=1.1000  # punta del cono: centro del disco L1-L2
def radio(y):
    """semiejes de la médula (m); por debajo del último segmento, el cono acaba en punta"""
    a=np.interp(y,_s[:,0],_s[:,1]);b=np.interp(y,_s[:,0],_s[:,2]);k=np.maximum(np.clip((y-YC)/.018,0,1)**.55,.06);return a*mm*k,b*mm*k
YS=.9085  # el saco acaba en el borde inferior de S2 (Gray, Snell)
def saco(y):
    p=np.array([[YS,.6,.6],[YS+.006,2.6,2.2],[.925,4.6,3.2],[.945,6.6,4.6],[.965,7.6,5.6],[1.05,8.2,6.2],[1.14,8.0,6.4],[1.20,7.4,5.9],[1.40,7.2,5.8],[1.43,8.4,6.0],[1.50,8.8,6.2],[1.545,9.6,7.0]]);return np.interp(y,p[:,0],p[:,1])*mm,np.interp(y,p[:,0],p[:,2])*mm
GAN=[(12.1,1529.9,-30),(14.2,1518.1,-18.2),(13.5,1504.4,-15.7),(13.4,1489.8,-15.9),(17.3,1473.1,-16.8),(15.5,1458.3,-22.7),(14.4,1448.5,-28.5),(13.9,1434.5,-34.7),(13.8,1416.4,-43.6),(13.5,1396.9,-54.5),(12.3,1374.5,-63),(14.3,1348.1,-68.7),(14.1,1321.2,-71.9),(13.8,1290,-72.7),(12.9,1260.3,-68.5),(12.3,1231.7,-63.8),(15.2,1200.1,-58.4),(12.8,1168.8,-49.9),(14.1,1132.3,-38.4),(11.6,1100.5,-28.8),(14.3,1068.2,-24.3),
     (17,1040,-28),(17,1011.5,-31),(18.5,983,-35.5),(11.5,948.8,-50.2),(11.5,917.5,-73),(9,896,-82),(7,880,-83.5),(5.2,865,-84)]
NOM=[s['n'] for s in SEG]
def vert(A):
    c={x[1]:x[0] for x in json.load(open('data/catalog.json',encoding='utf8'))};L=[('C1',c['Atlas (C1)']),('C2',c['Axis (C2)'])]
    for a,n in(('C',range(3,8)),('T',range(1,13)),('L',range(1,6))): L+=[(f'{a}{i}',c[f'Vertebra {a}{i}']) for i in n]
    return L+[('S',c['Sacrum']),('X',c['Coccyx'])],[(k.split('disc ')[1],i) for k,i in c.items() if k.startswith('Intervertebral disc ')]
def med(A,T,D):
    L,di=vert(A);reg=lambda n:n[0] if n[0]!='X' else 'S';CU={k:[] for k in 'CTLS'};AR={k:[] for k in 'CTLS'};TU={k:[] for k in 'CTLS'};TA={k:[] for k in 'CTLS'};h=.0009;holg=[];CV=[]
    D['vert']={}
    for n,i in L:
        P,I=A[i+'|P'],A[i+'|I'];lo=P.min(0)-5*h;N=np.ceil((P.max(0)+5*h-lo)/h).astype(int);F=C.campo(P,I,lo,h,N);CV.append((F,lo));y=lo[1]+np.arange(N[1])*h;z=lo[2]+np.arange(N[2])*h;x=lo[0]+np.arange(N[0])*h
        # ¿cabe el saco? distancia del hueso a su contorno en cada altura
        for j in range(0,N[1],4):
            if YS+.004<y[j]<1.551:
                a,b=saco(y[j]);t=np.arange(24)/24*2*np.pi;q=np.stack([(a*np.cos(t)-lo[0])/h,np.full(24,j),(cz(y[j])+b*np.sin(t)-lo[2])/h]);v=nd.map_coordinates(F,q,order=1,mode='nearest').min()*1e3;holg.append((v,n,round(y[j]*1e3)))
        corte=(z[None,:]-(cz(y)[:,None]+.0025))[None]  # >0: delante
        q=P[(P[:,2]>cz(P[:,1])+.012)&(np.abs(P[:,0])<.010)] if n not in('C1','S','X') else P;D['vert'][n]=[round(float(q[:,1].min()),4),round(float(q[:,1].max()),4)]  # alturas del cuerpo
        for G,M,TP in((np.maximum(F,-corte+.0001),CU,TU),(np.maximum(F,corte+.0001),AR,TA)):
            G=G.astype(np.float32)
            if (G<0).sum()<60: continue
            q,J=C.redes(G,lo,h);q=C.alisa(q,J,6);q,J=C.mayor(q,J,.03);q,J=C.simple(q,J,7000 if n=='S' else 2600);p=np.abs(q[:,2]-cz(q[:,1])-.0025)<.0007;t=p[J].all(1);TP[reg(n)].append(trozo(q,J,t)) if t.any() else 0;M[reg(n)].append(trozo(q,J,~t))
    for k in 'CTLS': T['med_cu'+k]=junto(CU[k]);T['med_ar'+k]=junto(AR[k]);T['med_tcu'+k]=junto(TU[k]);T['med_tar'+k]=junto(TA[k])
    holg.sort();print('holgura saco-hueso, las menores (mm):',[(round(float(v),1),n,y) for v,n,y in holg[:14]])
    Q=[]
    for n,i in di:
        P,I=A[i+'|P'],A[i+'|I'];lo=P.min(0)-5*h;N=np.ceil((P.max(0)+5*h-lo)/h).astype(int);F=C.campo(P,I,lo,h,N)-.0008
        Y=np.stack(np.meshgrid(*[np.arange(N[c])*h+lo[c] for c in range(3)],indexing='ij'))
        for G,l in CV:  # el disco llena el hueco entre los dos cuerpos sin meterse en ellos: así la cara cortada queda limpia
            if (l<lo+N*h).all() and (l+np.array(G.shape)*h>lo).all(): F=np.maximum(F,-nd.map_coordinates(G,(Y-l[:,None,None,None])/h,order=1,mode='constant',cval=1.)+.0002)
        Q.append(malla(F.astype(np.float32),lo,h,900,6,.1))
    T['med_dis']=junto(Q)
    # médula: surco medio anterior y posterior; cinco trozos (Gray: engrosamiento cervical C5-T1, lumbosacro L1-S3)
    f=np.arange(56)/56*2*np.pi;f=f+.22*np.sin(2*f)*0;an=lambda c:np.abs((f-c+np.pi)%(2*np.pi)-np.pi);sur=1-.17*np.exp(-(an(np.pi/2)/.10)**2)-.07*np.exp(-(an(-np.pi/2)/.10)**2)
    def lom(y,mas=0):
        a,b=radio(y);return np.stack([(a[:,None]+mas)*np.cos(f)*sur,np.repeat(y[:,None],56,1),cz(y)[:,None]+(b[:,None]+mas)*np.sin(f)*sur],-1)
    cortes=[('C1a4',1.5515,SG['C4']['y1']),('eC',SG['C5']['y0'],SG['T1']['y1']),('T',SG['T2']['y0'],SG['T12']['y1']),('eL',SG['L1']['y0'],SG['S3']['y1']),('cono',SG['S4']['y0'],YC)]
    for k,a,b in cortes: T['med_m'+k]=cierra(lom(np.linspace(a,b,max(16,int((a-b)/.0016)))),1)
    for n in('C8','T6','T12','L3','L5','S1','Co1'): s=SG[n];T['med_b'+n]=cierra(lom(np.linspace(s['y0'],s['y1'],14),.00035))
    # filum terminal: interno hasta el final del saco, externo hasta el cóccix (Snell)
    y=np.linspace(YC+.002,YS+.002,90);T['med_fi']=tubo(np.stack([0*y,y,cz(y)],-1),.00065,8);y=np.linspace(YS+.001,.838,26);T['med_fe']=tubo(np.stack([0*y,y,cz(y)-.0005],-1),.0006,8)
    # raíces: raicillas en abanico desde el surco, raíz por dentro del saco, vaina, ganglio y principio del nervio. Dentro del saco se trabaja en polares: rho = 1 en la duramadre, fi = 0 al lado y > 0 hacia delante
    R={k:[] for k in('raC','raT','cola')};NE={k:[] for k in 'CTLS'};GA={k:[] for k in 'CTLS'};DV=[];D['nerv']={};BA={}
    def dentro(p,r):
        """aparta de la médula y de la duramadre los puntos p de una fibra de radio r"""
        y=p[:,1];a,b=saco(y);c,d=radio(y);u,v=p[:,0]/a,(p[:,2]-cz(y))/b;q=np.hypot(u,v)+1e-9;fi=np.arctan2(v,u);rc=1/np.sqrt((a*np.cos(fi)/c)**2+(b*np.sin(fi)/d)**2)*(y>YC);m=np.minimum(a,b);hi=np.maximum(1-(r+.0006)/m,.12);lo=np.minimum(rc+(r*.9)/m,hi);k=np.clip(q,lo,hi)/q
        return np.stack([p[:,0]*k,y,cz(y)+(p[:,2]-cz(y))*k],-1)
    pol=lambda y,rho,fi:np.stack([saco(y)[0]*rho*np.cos(fi),y,cz(y)+saco(y)[1]*rho*np.sin(fi)],-1);suav=lambda x:np.clip(x,0,1)**2*(3-2*np.clip(x,0,1))
    def reparte(p,n): q=np.r_[0,np.cumsum(np.linalg.norm(np.diff(p,axis=0),axis=1))];w=np.linspace(0,q[-1],n);return np.stack([np.interp(w,q,p[:,i]) for i in range(3)],-1)
    for j,s in enumerate(SEG):
        n=s['n'];yc=s['yc'];alto=s['y0']-s['y1']
        if n=='C1': g=V(13.5,1539.5,-29.5)*mm
        elif n=='Co1': g=V(3.2,853,-84.5)*mm
        else: g=V(*GAN[j-1])*mm
        cauda=j>=20;k='cola' if cauda else 'raT' if n[0]=='T' else 'raC';zona=n[0] if n!='Co1' else 'S'
        yd={28:.9160,29:.9135,30:.9118}.get(j,g[1]+(min(.0055,.4*(yc-g[1])) if j<8 else .005 if j<19 else .014 if j<25 else .011));yd=max(yd,YS+.0055) if j<28 else yd
        baj=yc-yd;yJ=yc-min((.18 if j<8 else .35)*baj,.62*alto);R1=[];VA_=[];q=max(0,(j-20)/10)
        for tipo in('post','ant'):
            sg=-1 if tipo=='post' else 1;ra,rb=radio(np.array([yc]));f0=np.radians(48 if tipo=='post' else 40);rr=(.62 if tipo=='post' else .52)*mm*(1-.35*q)
            # raíz: baja por su sitio dentro del saco; en la cola, las lumbares por fuera y las sacras cerca de la línea media (Netter lám. 161)
            m=max(24,int(abs(yJ-yd)/.0016));t=np.linspace(0,1,m);y=yJ+(yd-yJ)*t;fJ=np.radians(24);fT=np.radians(16+58*q) if cauda else np.radians(16);fS=np.radians(9);largo=max(abs(yJ-yd),1e-4)
            u1=suav(t*largo/.018) if cauda else suav(t);u2=suav(1-(1-t)*largo/.034) if cauda else suav((t-.4)/.6);fi=(fJ+(fT-fJ)*u1)*(1-u2)+fS*u2;rT=(.80,.62,.74,.50,.68,.42,.60,.34,.52,.30,.40)[j-20] if cauda else .80;rh=.78+(rT-.78)*u1;rh=rh*(1-u2)+.86*u2
            c=dentro(pol(y,rh,sg*fi),rr);G=g+V(-.0016,.0018,sg*.0008)
            if j<8: a_=pol(np.array([yJ]),.82,sg*fJ)[0];b_=pol(np.array([yd]),.93,sg*fS)[0];c=ruta([a_,(a_+b_)/2+V(.0002,0,0),b_,G],m*3);c=c[:max(8,int(np.argmin(np.linalg.norm(c-b_,axis=1)))+1)]
            # del saco al ganglio, sin codo
            ex=ruta([c[-6],c[-3],c[-1],c[-1]*.45+G*.55+V(.0004,0,0),G],26);e0=int(np.argmin(np.linalg.norm(ex-c[-1],axis=1)));p=np.r_[c[:-6],ex];ne_=len(c)-6+e0;L_=np.linalg.norm(np.diff(p,axis=0),axis=1).sum();corte_=np.linalg.norm(np.diff(p[:ne_+1],axis=0),axis=1).sum()/L_
            w=max(30,int(L_/.0009))
            if j<8: b=np.linspace(0,1,60)[:,None];l=np.linalg.norm(G-a_);t0=V(.75,-.55,0);t1=V(.80,-.60,0);p=(1-b)**3*a_+3*(1-b)**2*b*(a_+t0*l*.33)+3*(1-b)*b*b*(G-t1*l*.33)+b**3*G  # cervicales: oblicuas de principio a fin
            # curva amplia al salir; la vaina empieza donde la raíz llega a la duramadre
            p=reparte(p,w);ini,fin=p[0].copy(),p[-1].copy();sg_=min(13. if cauda else 5.,w/9);p=nd.gaussian_filter1d(p,sg_,axis=0,mode='nearest');v=np.linspace(0,1,w)[:,None];p=p+(ini-p[0])*np.clip(1-v*w/(3*sg_),0,1)**2+(fin-p[-1])*np.clip(1-(1-v)*w/(3*sg_),0,1)**2
            de=dentro(p,rr);rq=lambda P_:np.hypot(P_[:,0]/saco(P_[:,1])[0],(P_[:,2]-cz(P_[:,1]))/saco(P_[:,1])[1]);x_=np.where((rq(p)>rq(de)+.004)&(np.arange(w)>w*.25))[0];ie=int(np.clip(x_[0] if len(x_) else w-5,3,w-5));p[:ie]=de[:ie];p[1:-1]=nd.gaussian_filter1d(p,1.2,axis=0,mode='nearest')[1:-1];J=p[0];tg=p[min(4,w-1)]-p[0];tg/=np.linalg.norm(tg)
            N_=(8 if tipo=='post' else 6) if j<28 else 4
            for e in np.linspace(.45,-.45,N_):
                yo=yc+e*alto;ca,cb=radio(np.array([yo]));o=V((ca[0]+.00027)*np.cos(f0),yo,cz(yo)+sg*(cb[0]+.00027)*np.sin(f0));l=np.linalg.norm(J-o);h=V(np.cos(f0)*.8,-(.35 if j<8 else .8)*np.sign(max(baj,1e-6)),sg*np.sin(f0)*.3);h/=np.linalg.norm(h)
                b=np.linspace(0,1,10)[:,None];B_=(1-b)**3*o+3*(1-b)**2*b*(o+h*l*.33)+3*(1-b)*b*b*(J-tg*l*.36)+b**3*J;B_[2:]=dentro(B_[2:],.0003);R1.append(tubo(B_,np.linspace(.26,.40,10)*mm*(1-.3*q),6))
            sal=max(3,1+int(ie*1.0));R1.append(tubo(reparte(p[:sal+1],max(14,int((yJ-yd)/.0030))),np.r_[np.linspace(.6,1,4),np.ones(max(14,int((yJ-yd)/.0030))-4)]*rr,7));NE[zona].append(tubo(reparte(p[sal:],14),rr*1.05,8));VA_.append(p[max(0,ie-6):])
        rg=.0011 if j>28 else (.0021 if j<20 else .0026)
        # nervio: del ganglio hacia fuera; los sacros salen hacia delante por su agujero
        fuera=[V(.012,-.007,.006),V(.021,-.014,.011)] if n[0]=='C' else [V(.013,-.004,-.003),V(.026,-.010,-.007)] if n[0]=='T' else [V(.010,-.012,.006),V(.018,-.026,.013)] if n[0]=='L' else [V(.004,-.006,.010),V(.008,-.014,.022)]
        if n=='C1': fuera=[V(.008,.0005,.001),V(.017,-.001,.007)]
        if n=='S1': fuera=[V(10.5,-15,5)*mm,V(14.5,-29,27)*mm]
        if j>=28: fuera=[V(.004,-.004,.002),V(.009,-.009,.006)]
        d=g-(VA_[0][-5]+VA_[1][-5])/2;d/=np.linalg.norm(d);d=d+fuera[0]/np.linalg.norm(fuera[0])*.6;d/=np.linalg.norm(d)
        if n!='C1': l=rg*1.5;c=ruta([g-d*l,g,g+d*l],13);GA[zona].append(tubo(c,rg*np.sqrt(np.clip(1-np.linspace(-1,1,13)**2*.86,.05,1)),10))
        ner=ruta([g-d*.0016,g+d*.0006,g+fuera[0],g+fuera[1]],20);NE[zona].append(tubo(ner,(.0008 if j>28 else .0013 if j<20 else .0017),9))
        R[k]+=R1;D['nerv'][n]=[g.round(5).tolist(),(g+fuera[1]).round(5).tolist()];DV+=VA_
        if n in('C8','T6','T12','L3','L5','S1','Co1'): BA[n]=junto(R1+[tubo(ner,.0019 if j>=20 else .0016,9),NE[zona][-2],NE[zona][-3]]+([GA[zona][-1]] if n!='C1' else []))
    esp=lambda L:L+[(p*V(-1,1,1),i[:,::-1]) for p,i in L]
    for k in R: T['med_'+k]=junto(esp(R[k]))
    for k in 'CTLS': T['med_ne'+k]=junto(esp(NE[k]));T['med_ga'+k]=junto(esp(GA[k]))
    for k in BA:
        P,I=junto(esp([BA[k]]));N=C.normales(P,I);T['med_r'+k]=(P+N*.00018,I)
    # saco dural con las vainas de las raíces: campo en coordenadas del conducto (z medida desde el eje), hueco por dentro
    h=.0007;lo=V(-.020,.862,-.012);N=np.ceil(V(.040,1.5535-lo[1],.024)/h).astype(int);X=np.stack(np.meshgrid(*[lo[i]+np.arange(N[i])*h for i in range(3)],indexing='ij'),-1).astype(np.float32);a,b=saco(X[...,1]);k=np.sqrt((X[...,0]/a)**2+(X[...,2]/b)**2);F=((k-1)*np.minimum(a,b)).astype(np.float32);F=np.maximum(F,YS-X[...,1])
    for j_,s in enumerate(DV):
        for l in(1,-1):
            q=np.array([[p[0]*l,p[1],p[2]-cz(p[1]),.00195 if j_<27*2 else .0015] for p in s[np.unique(np.r_[0:len(s):3,len(s)-1])]]);u,v=q[:,:3].min(0)-.007,q[:,:3].max(0)+.007;S=tuple(slice(max(0,int((u[i]-lo[i])/h)),max(1,int((v[i]-lo[i])/h)+1)) for i in range(3))
            if min(F[S].shape)>1: F[S]=C.une(F[S],C.capsulas(X[S],q).astype(np.float32),.0012)
    F=nd.gaussian_filter(F,.8)
    for k in('raC','raT','cola'):  # comprobación: nada de lo de dentro asoma por la duramadre (mm; < 0, dentro)
        P=T['med_'+k][0].copy();P[:,2]-=cz(P[:,1]);v=nd.map_coordinates(F,((P-lo)/h).T,order=1,mode='nearest')*1e3;q=T['med_'+k][0][v.argmax()]*1e3;print('dura',k,'peor',round(float(v.max()),2),'fuera',int((v>0).sum()),'de',len(v),q.round(1))
    P=np.concatenate(DV);P[:,2]-=cz(P[:,1]);v=nd.map_coordinates(F,((P-lo)/h).T,order=1,mode='nearest')*1e3;print('eje de las raíces en su vaina: peor',round(float(v.max()),2))
    P,I=C.redes(F.astype(np.float32),lo,h);P=C.alisa(P,I,8);P,I=C.mayor(P,I,.02);P,I=C.simple(P,I,36000)
    for k,s in(('duB',1),('duA',-1)): p,i_=recorta(P,I,s*(P[:,2]-.0006));p[:,2]+=cz(p[:,1]);T['med_'+k]=(p,i_)  # mitad de atrás y de delante: hojas abiertas con el borde recto
    D['seg']={s['n']:[s['yc'],round(float(cz(s['yc'])),5)] for s in SEG};D['cono']=YC;D['cz1']=round(float(cz(1.112)),5);D['saco']=YS

# ── corte ampliado ──
PL=json.load(open('tools/medula/plantilla.json'));Z0=-45.9
E2=.05;GX=np.arange(-14.5,14.5,E2);GZ=np.arange(-56,-35.5,E2);XX,ZZ=np.meshgrid(GX,GZ,indexing='ij')
def poli(p,ex=1.,ez=1.):
    """distancia con signo (mm de la lámina) a un contorno"""
    p=np.array(p,float)*[1,1];p=np.c_[p[:,0]*ex,(p[:,1]-Z0)*ez+Z0];d=np.r_[0,np.cumsum(np.linalg.norm(np.diff(np.r_[p,p[:1]],axis=0),axis=1))];q=np.linspace(0,d[-1],400,endpoint=False);w=np.r_[p,p[:1]];p=np.stack([np.interp(q,d,w[:,i]) for i in(0,1)],-1);p=nd.gaussian_filter1d(p,2.2,axis=0,mode='wrap')
    G=np.zeros(XX.shape,bool);x1,z1=p.T;x2,z2=np.roll(p,-1,0).T
    for a,b,c,d_ in zip(x1,z1,x2,z2):
        if b!=d_: m=(b>ZZ)!=(d_>ZZ);G^=m&(XX<(c-a)*(ZZ-b)/(d_-b)+a)
    return nd.gaussian_filter((np.where(G,-nd.distance_transform_edt(G)+.5,nd.distance_transform_edt(~G)-.5)*E2).astype(np.float32),1.5)
def seg2(a,b): a,b=V(*a),V(*b);u=b-a;t=np.clip(((XX-a[0])*u[0]+(ZZ-a[1])*u[1])/(u@u),0,1);return np.hypot(XX-a[0]-t*u[0],ZZ-a[1]-t*u[1])
def lado(k): return max((p for p in PL[k] if np.mean([q[0] for q in p])>0),key=len)
def dos(k,**o): F=poli(lado(k),**o);return np.minimum(F,F[::-1])
def casco():
    from scipy.spatial import ConvexHull
    p=np.array([q for k in('n3420','n3438','n3439') for c in PL[k] for q in c]);p=np.r_[p,p*[-1,1]];return p[ConvexHull(p).vertices]
def secc(ex=1.,ez=1.,gx=1.,gz=1.,ext=0):
    """campos 2D: contorno con sus surcos, sustancia gris por partes"""
    o=secc.o=poli(casco(),ex,ez)-.05;cu=lambda x,z:(x*gx,(z-Z0)*gz+Z0)
    fis=np.minimum(seg2((0,-30),(0,cu(0,-43.6)[1]))-.20,3);o=np.maximum(o,-fis);o=np.maximum(o,-(seg2((0,-60),(0,-54.0*ez+Z0*(ez-1)))-.45))
    G=dict(ex=gx,ez=gz);ap=dos('n3444',**G);an=dos('n3446',**G);me=poli(PL['n3441'][0],**G);la=dos('n3427',**G)-.30
    if ext==0: q=np.array(lado('n3427'));z0=q[:,1].mean();la=poli([(5.3,z0-1.0),(5.9,z0-1.45),(6.7,z0-1.05),(8.45,z0-.1),(6.7,z0+.85),(5.9,z0+1.2),(5.3,z0+.85)]);la=np.minimum(la,la[::-1])  # saliente triangular entre las dos astas
    return o,ap,an,me,la
def lumbar():
    """corte a la altura de L3: astas anchas y sin asta lateral (Prometheus III, pág. 397, corte d); devuelve contorno y sustancia gris"""
    o,_,an,me,_=secc(.96,1.16,1.38,1.30,1);ap=dos('n3444',ex=1.16,ez=1.30);X=np.abs(XX);me=np.maximum(me,X-7.4);ap=ap-.55;c=V(8.0,-46.2),V(9.7,-41.9);an=np.maximum(an-.45,((X-c[0][0])*(c[1][1]-c[0][1])-(ZZ-c[0][1])*(c[1][0]-c[0][0]))/np.hypot(*(c[1]-c[0])))  # hombro redondeado: aquí no hay saliente lateral
    g=C.une(C.une(ap,me,1.6),an,1.6);g=np.maximum(g,o+.5);return o,nd.gaussian_filter(g,7.)
def cordon():
    """grácil y cuneiforme en T2: el cuneiforme solo lleva las fibras que entran en T2 y T3 y queda como una cinta junto al asta"""
    U=nd.binary_closing(np.minimum(dos('n3421'),dos('n3422'))<0,iterations=16);U&=poli(casco())<-.18;U&=np.abs(XX)>.12;d=nd.gaussian_filter((np.where(U,-nd.distance_transform_edt(U)+.5,nd.distance_transform_edt(~U)-.5)*E2).astype(np.float32),5.);d=np.maximum(d,.12-np.abs(XX))
    a,b=V(4.75,-54.6),V(2.35,-46.2);l=((np.abs(XX)-a[0])*(b[1]-a[1])-(ZZ-a[1])*(b[0]-a[0]))/np.hypot(*(b-a));return np.maximum(d,l+.05),np.maximum(d,-l+.05)
def alza(F2,S,y0,y1,c,h=.0005,obj=4000,it=5,R=None):
    """pieza maciza: el contorno F2 (<0 dentro) entre las alturas y0 e y1 (mm de la lámina), a escala S; c: centro en metros. R: giro opcional"""
    ij=np.argwhere(F2<.4);u,v=ij.min(0),ij.max(0);p=h/S/mm;x=np.arange(GX[max(0,u[0]-6)],GX[min(len(GX)-1,v[0]+6)],p);z=np.arange(GZ[max(0,u[1]-6)],GZ[min(len(GZ)-1,v[1]+6)],p);y=np.arange(y0-3*p,y1+3.5*p,p)
    f=nd.map_coordinates(F2,np.stack(np.meshgrid((x-GX[0])/E2,(z-GZ[0])/E2,indexing='ij')),order=1,mode='nearest');Y=np.maximum(y0-y,y-y1);F=np.maximum(f[:,None,:],Y[None,:,None]).astype(np.float32);P,I=malla(F,V(x[0],y[0],z[0]),p,obj,it,.02);return lleva(P,S,c,R),I
def lleva(P,S,c,R=None): Q=(np.asarray(P,float)-V(0,0,Z0))*S*mm;return (Q@R.T if R is not None else Q)+c
SM=5.;CM=V(0,1.2,-.05)
def cm(A,T,D):
    al=lambda n,F,a,b,obj=3000,**k:T.__setitem__('cm_'+n,alza(F,SM,a,b,CM,obj=obj,**k))
    o,ap,an,me,la=secc();B=-9.;g=.07;gris=np.minimum.reduce([ap,an,me,la])
    al('ap',np.maximum(ap,-me+g),B,2.0);al('an',np.maximum(an,-me+g),B,2.0);la=np.maximum.reduce([la,-np.minimum(an,ap)+g,5.85-np.abs(XX)]);me=np.maximum(me,-la+g);al('la',la,B,2.0,1200);ca=poli(PL['n3423'][0]);al('me',np.maximum(me,-ca+.02),B,2.0);al('ca',ca,B,2.05,700)
    tr=dict(gr='n3421',cu='n3422',cl='n3429',ca_='n3434',el='n3436',ea='n3435',ep='n3438',eA='n3439');Q=[];gg=np.minimum.reduce([ap,an,me,la])
    for k,n in tr.items():
        F=dict(zip(('gr','cu'),cordon())).get(k);F=dos(n) if F is None else F;F=np.minimum(F,np.maximum.reduce([F-.45,-.34-secc.o,.12-np.abs(XX)]));F=np.maximum(np.maximum(F,-gg+g),o)  # los que rozan el borde llegan a él: sin una piel fina por fuera
        F=np.maximum(F,-np.minimum.reduce(Q)+g) if Q else F;Q.append(F);al('t'+k,F,B,3.4,2200)
    # la sustancia blanca que queda, por cordones; comisura blanca delante de la gris
    r=np.maximum.reduce([o]+[-q+g for q in Q]+[-gg+g]);X=np.abs(XX);com=np.maximum.reduce([r,X-1.9,ZZ+42.4,-47.-ZZ]);al('co',com,B,1.2,1200)
    pos=np.maximum(ZZ+46.6,(X-(7.1+(-52-ZZ)*.18)))  # detrás de la comisura gris y por dentro del asta posterior
    dl=lambda a,b:((X-a[0])*(b[1]-a[1])-(ZZ-a[1])*(b[0]-a[0]))/np.hypot(b[0]-a[0],b[1]-a[1]);an_=dl((4.4,-41.),(6.4,-37.))  # raya entre anterior y lateral: por la salida de la raíz anterior
    r2=np.maximum(r,-com+g);al('cp',np.maximum(r2,pos),B,1.0,2500);al('cA',np.maximum.reduce([r2,-pos+g,an_ if (an_[len(GX)//2,-30]<0) else -an_]),B,1.0,3500);s=an_ if (an_[len(GX)//2,-30]<0) else -an_;al('cl',np.maximum.reduce([r2,-pos+g,-s+g]),B,1.0,4500)
    al('pia',np.maximum(o-.42,-o+.16),B,-1.2,9000,it=3)
    # raíces, ganglio y nervio (campo por lado), y meninges con su vaina, cortadas a la altura de la raíz
    h=.14;Yr=-4.;lo=V(0,-10.5,-60.5);N=np.ceil(V(40,13,28)/h).astype(int);X3=np.stack(np.meshgrid(*[lo[i]+np.arange(N[i])*h for i in range(3)],indexing='ij'),-1).astype(np.float32);cap=lambda p,r:C.capsulas(X3,np.array([[*q,s] for q,s in zip(p,np.broadcast_to(r,len(p)))]))
    def raiz(o_,j_,r0,r1):
        F=None
        for e in(-3.6,-1.8,0,1.8,3.6): p=ruta([V(o_[0],Yr+e,o_[1]),V((o_[0]*.45+j_[0]*.55),Yr+e*.62,(o_[1]*.4+j_[1]*.6)),V(j_[0],Yr,j_[1])],10);f=cap(p,np.linspace(r0,r1,10));F=f if F is None else C.une(F,f,.25)
        return F
    Pp=raiz((7.35,-52.35),(15.6,-48.9),.30,.42);Pp=C.une(Pp,cap(ruta([V(15.3,Yr,-49),V(18.5,Yr,-48.2),V(20.6,Yr,-47.5)],8),.80),.4);Pa=raiz((5.5,-38.6),(15.6,-43.2),.28,.38);Pa=C.une(Pa,cap(ruta([V(15.3,Yr,-43.1),V(19,Yr,-43.5),V(24,Yr,-43.7),V(26.6,Yr,-44.6)],10),.68),.4)
    q=np.sqrt(((X3[...,0]-22.8)/3.2)**2+((X3[...,1]-Yr)/1.9)**2+((X3[...,2]+47.2)/1.95)**2);Ga=(q-1)*1.9
    ne=C.une(cap(ruta([V(25.2,Yr,-46.4),V(27.6,Yr,-45.3),V(29.5,Yr,-45)],8),1.15),np.minimum(cap(ruta([V(29,Yr,-45.1),V(32,Yr,-47.6),V(34.5,Yr-.4,-51.5)],8),.72),cap(ruta([V(29,Yr,-45),V(33,Yr,-43.6),V(38.2,Yr-.6,-41.2)],8),1.0)),.5)
    Pp=np.maximum(Pp,-Ga+.05);Pa=np.maximum.reduce([Pa,-Ga+.1,-ne+.05]);ne=np.maximum(ne,-Ga+.05);dent=o
    for k,F,ob in(('rp',Pp,7000),('ra',Pa,7000),('ga',Ga,1800),('ne',ne,3000)):
        P,I=malla(F.astype(np.float32),lo,h,ob,4,.02);T[f'cm_{k}_i']=(lleva(P,SM,CM),I)
    fun=C.une((np.sqrt((X3[...,0]/17.)**2+((X3[...,2]-Z0)/12.6)**2)-1)*12.6,cap(ruta([V(13,Yr,-46),V(17.5,Yr,-46),V(20.2,Yr,-46)],8),[3.9,3.9,3.8,3.7,3.5,3.3,3.1,3.]),1.6);fin=X3[...,0]-19.6
    def hoja(F,a,b,top): return np.maximum.reduce([F-a,-(F-b),X3[...,1]-top,-9.-X3[...,1],fin]).astype(np.float32)
    med=lambda F:np.concatenate([F[:0:-1],F],0);lo2=lo-V((N[0]-1)*h,0,0)
    for k,F,ob in(('du',hoja(fun,.55,0,Yr-.05),24000),('ar',hoja(fun,-.28,-.62,Yr+.75),22000)):
        G=med(F);P,I=malla(G,lo2,h,ob,10,.02);T['cm_'+k]=(lleva(P,SM,CM),I)
    ci=np.clip(((X3[...,0]-GX[0])/E2),0,len(GX)-1);cj=np.clip((X3[...,2]-GZ[0])/E2,0,len(GZ)-1);o3=nd.map_coordinates(o,[ci,cj],order=1,mode='nearest');fuera=(X3[...,0]>14.2)|(X3[...,2]<-55.9)|(X3[...,2]>-35.8);o3=np.where(fuera,5,o3)
    lc=np.maximum.reduce([fun+.72,-o3+.55,X3[...,1]-(Yr-1.),-8.9-X3[...,1],X3[...,0]-17.5,-Pp+.12,-Pa+.12]).astype(np.float32);P,I=malla(med(lc),lo2,h,12000,3,.02);T['cm_lc']=(lleva(P,SM,CM),I)
    # ligamento dentado: lámina de piamadre entre las raíces anterior y posterior, con un diente que llega a la duramadre
    y=X3[...,1];di=16.6*np.exp(-((y+7.6)/1.15)**4)+13.3*(1-np.exp(-((y+7.6)/1.15)**4));de=np.maximum.reduce([np.abs(X3[...,2]+46.0)-.20,X3[...,0]-di,-o3+.05,y+1.6,-8.95-y]).astype(np.float32);P,I=malla(de,lo,h,1600,3,.02);T['cm_de_i']=(lleva(P,SM,CM),I)
    D['cm']=dict(S=SM,c=CM.tolist())

# ── reflejo: corte lumbar de frente a la vista lateral, y pierna izquierda ──
SR=9.;CR=V(.16,.80,-.27);RR=np.array([[0,1.,0],[0,0,-1.],[1.,0,0]])  # lámina (x,y,z) → (grosor hacia +X, detrás arriba, izquierda hacia +Z)
def re_(A,B,T,D):
    o,gr=lumbar();T['re_bl']=alza(np.maximum(o,-gr+.07),SR,-2.2,0,CR,obj=9000,R=RR);T['re_gr']=alza(gr,SR,-2.2,.25,CR,obj=7000,R=RR);print('gris/total',(gr<0).sum()/(o<0).sum())
    L=lambda x,z,y=.6:lleva([[x,y,z]],SR,CR,RR)[0];tb=lambda p,r,n=60,m=10:tubo(ruta(p,n),r,m)
    zp=(-52.3-Z0)*1.16+Z0;za=(-38.6-Z0)*1.16+Z0;mus=V(.115,.545,-.20)
    g=L(20,-49);un=L(25.5,-46.2)
    T['re_rp']=junto([tb([L(8.2,zp+.4,-.9+e),L(12.5,-52,-.9+e*.5),L(16.5,-50.2,-.9)],np.linspace(.0022,.0034,20),20) for e in(-.9,0,.9)]+[tb([L(16.2,-50.3,-.9),L(18.5,-49.5,-.9),g+V(-.009,0,0)],.0068,14,14)])
    T['re_ra']=junto([tb([L(8.0,za-1.6,-.9+e),L(11.5,-41,-.9+e*.5),L(16.5,-43.3,-.9)],np.linspace(.002,.003,20),20) for e in(-.8,0,.8)]+[tb([L(16.2,-43.2,-.9),L(20,-44.2,-.9),L(24.5,-46,-.9)],.0058,18,14)])
    q=ruta([L(18,-49.7,-.9),L(20.3,-48.7,-.9),L(23,-47.4,-.9)],19);T['re_ga']=tubo(q,.0175*np.sqrt(np.clip(1-np.linspace(-1,1,19)**2*.9,.08,1)),18)
    ner=[L(22.6,-47.6,-.9),L(25.5,-45.8,-.9),L(28.2,-41.5,-.9),V(.150,.640,.015),V(.130,.575,-.07),V(.124,.522,-.150)];T['re_ne']=tb(ner,np.linspace(.0095,.0065,70),70,14)
    # neurona Ia: del huso, por el nervio y la raíz posterior, al asta anterior. Va por delante (hacia quien mira) para que se siga entera
    f=V(.013,0,0);hu=V(.128,.532,-.215);mo=L(7.8,-41.3,1.1);ia=[hu,hu+V(.012,.02,.05),ner[4]+f*.9,ner[3]+f*.95,ner[2]+f*1.05,ner[1]+f*1.1,g+f*1.65,L(16.4,-50.3,.75),L(12.5,-52,.75),L(8.4,zp+.3,.75),L(7.2,-51.2,1.),L(6.7,-47.7,1.1),L(7.5,-44.4,1.1),mo+V(0,.009,-.001)]
    T['re_ia']=junto([tb(ia,.0021,150,10),soma(g+f*1.75,.0085)]);D_ia=ruta(ia,90)
    al=[mo,L(8.5,-40.1,1.1),L(9.8,-40.2,.9),L(12,-41.2,.75),L(16.5,-43.3,.75),L(21,-44.6,.75),ner[1]+f*1.05+V(0,-.006,-.004),ner[2]+f*1.05+V(0,-.004,-.006),ner[3]+f*.95+V(0,-.002,-.007),ner[4]+f*.9+V(0,-.006,-.002),V(.134,.522,-.128)];pl=[tb([al[-1],al[-1]+V(-.004,-.010,s),al[-1]+V(-.010,-.017,s*1.7)],.0014,10,8) for s in(-.02,0,.02)]
    T['re_al']=junto([tb(al,.0025,140,10),soma(mo,.0095,7,3)]+pl);D_al=ruta(al,90)
    # interneurona que frena a la motoneurona de los flexores; los cuerpos de las dos motoneuronas, dentro del asta anterior
    i0=L(3.6,-46.6,1.1);m2=L(5.5,-43.4,1.1);T['re_in']=junto([soma(i0,.0068,5,5),tb([L(6.7,-47.7,1.1),(L(6.7,-47.7,1.1)+i0)/2+V(0,.004,0),i0],.0013,12),tb([i0,L(3.9,-44.9,1.1),m2+V(0,.003,-.007)],.0016,20)]);T['re_m2']=soma(m2,.0082,6,9);D_in=ruta([L(6.7,-47.7,1.1),i0,L(3.9,-44.9,1.1),m2+V(0,.003,-.007)],40)
    # huso muscular, muy aumentado: cápsula y espiral de la fibra Ia
    ax=V(0,.05,-1);ax/=np.linalg.norm(ax);t=np.linspace(-1,1,41);T['re_hc']=tubo(hu+ax*t[:,None]*.034,.0088*np.sqrt(np.clip(1-t**2,.03,1)),16);T['re_hf']=junto([tubo(hu+ax*t[:,None]*.043+V(.0028*np.cos(a),.0028*np.sin(a),0)*(1-.5*t[:,None]**2),.0011,8) for a in np.arange(4)*np.pi/2]);w=np.linspace(0,1,110);T['re_he']=tubo(hu+ax*((w-.5)*.030)[:,None]+np.stack([.0056*np.cos(w*10*np.pi),.0056*np.sin(w*10*np.pi),0*w],-1),.0009,7)
    # pierna: mallas del atlas, alisadas; en columna_med.js se doblan por la rodilla
    def hueso(ids,h,obj):
        Q=[]
        for i in ids: P,I=B[i+'|P'],B[i+'|I'];lo=P.min(0)-5*h;N=np.ceil((P.max(0)+5*h-lo)/h).astype(int);Q.append(malla(C.campo(P,I,lo,h,N),lo,h,obj,8,.1))
        return junto(Q)
    T['re_fe']=hueso(['n267'],.0014,6000);T['re_ro']=hueso(['n209'],.0008,1600);T['re_ti']=junto([hueso(['n269','n270'],.0012,4200),hueso([f'n{i}' for i in range(210,236)],.0009,520)])
    for k,i in(('rf','n1824'),('vl','n1825'),('vm','n1826'),('vi','n1827')): P,I=B[i+'|P'],B[i+'|I'];h=.0011;lo=P.min(0)-5*h;N=np.ceil((P.max(0)+5*h-lo)/h).astype(int);T['re_'+k]=malla(C.campo(P,I,lo,h,N),lo,h,7000,6,.05)
    D['re']=dict(K=[.0,.452,-.030],ia=D_ia.round(5).tolist(),al=D_al.round(5).tolist(),inn=D_in.round(5).tolist())
def soma(c,r,n=0,sem=1):
    """cuerpo de una neurona, con n dendritas que se afinan"""
    c=np.asarray(c);R=np.random.default_rng(sem);h=r/7;lo=c-r*2.9;N=np.full(3,int(5.8*r/h)+1);X=np.stack(np.meshgrid(*[lo[i]+np.arange(N[i])*h for i in range(3)],indexing='ij'),-1);F=np.linalg.norm((X-c)*[1.25,1,1],axis=-1)-r*.95
    for i in range(n):
        a=2*np.pi*(i+.35*R.random())/n;d=V(.10*(R.random()-.5),np.cos(a),np.sin(a));p=[c+d*r*.6,c+d*r*1.5+V(0,*(R.random(2)-.5))*r*.35,c+d*r*2.6+V(0,*(R.random(2)-.5))*r*.7];q=ruta(p,8);F=C.une(F,C.capsulas(X,np.c_[q,np.linspace(.42,.09,8)*r]),r*.35)
    return malla(F.astype(np.float32),lo,h,900 if n else 500,4,.05)

# ── vías ──
def vi(A,B,T,D):
    vj={p['id']:p for p in json.load(open('data/vias.json',encoding='utf8'))['piezas']};h=.0013
    def masa(ids,h,obj,cierre=2,it=10):
        P=np.concatenate([B[i+'|P'] for i in ids]);lo=P.min(0)-7*h;N=np.ceil((P.max(0)+7*h-lo)/h).astype(int);G=np.zeros(N,bool)
        for i in ids:
            p,t=B[i+'|P'],B[i+'|I'];a,b,c=p[t[:,0]],p[t[:,1]],p[t[:,2]];n=int(np.ceil(np.linalg.norm(np.cross(b-a,c-a),axis=1).max()**.5/h*1.3))+1;n=min(n,60)
            for u in range(n+1):
                for v in range(n+1-u): q=((a+(b-a)*u/n+(c-a)*v/n-lo)/h).round().astype(int);G[tuple(q.T)]=1
        G=nd.binary_closing(G,iterations=cierre);G=nd.binary_fill_holes(G);d=np.where(G,-nd.distance_transform_edt(G)+.5,nd.distance_transform_edt(~G)-.5)*h;return malla(nd.gaussian_filter(d.astype(np.float32),.9),lo,h,obj,it,.05)
    ce=[f'n{i}' for i in list(range(3310,3370))+list(range(2904,2964)) if f'n{i}|P' in B];cb=[f'n{i}' for i in list(range(3290,3310))+list(range(3371,3385)) if f'n{i}|P' in B]
    T['vi_en']=masa(ce,h,30000);T['vi_cb']=masa(cb,h,9000);T['vi_bu']=masa(['n3418','n3038'],.0007,2600);T['vi_pu']=masa(['n3034','n3035'],.0008,2600);T['vi_mi']=masa(['n3022','n3025'],.0007,2200);T['vi_ta']=masa(['n2995'],.0008,1500)
    f=np.arange(40)/40*2*np.pi;yl=SG['L3']['yc'];tr=dict(L=(SG['L1']['y0'],YC),T=(SG['T1']['y0'],SG['T12']['y1']),C=(1.5395,SG['T1']['y0']))  # C1-C8, T1-T12 y L1-cono
    for k,(a,b) in tr.items(): y=np.linspace(a,b,max(20,int((a-b)/.003)));ra,rb=radio(y);T['vi_m'+k]=cierra(np.stack([ra[:,None]*np.cos(f),np.repeat(y[:,None],40,1),cz(y)[:,None]+rb[:,None]*np.sin(f)],-1))
    def baja(xt,zt,y): ra,rb=radio(y);return np.stack([xt/12.26*ra,y,cz(y)+(zt-Z0)/8.4*rb],-1)
    ys=np.linspace(yl+.012,1.533,26);rec=lambda i,n:np.array([r for r in vj[i]['ramas'] if r['nombre']==n][0]['puntos'])*mm;p1=lambda x,z,y=yl:baja(np.array([x]),z,np.array([y]))[0]
    g=V(*GAN[21])*mm*V(-1,1,1);sac=lambda x,y,z:V(-x,y,cz(y)+z)  # lado derecho del cuerpo (−X)
    ent=[g+V(-.018,-.026,.013),g+V(-.004,-.006,.002),g,sac(.0070,1.075,-.001),sac(.0056,1.11,-.0015),sac(.0050,1.145,-.003)]
    Q={}
    st=rec('v5','lateral');k=k_=np.argmin(np.linalg.norm(st-V(.0175,1.623,-.008),axis=1));Q['do1']=ent+[p1(-7.2,-52.),p1(-6.2,-49.8)];Q['do2']=[p1(-6.2,-49.8),p1(-4.6,-46.6,yl+.0002),p1(-1.8,-42.9,yl+.0003),p1(1.4,-42.7,yl+.0005),p1(5.4,-42.4,yl+.0018),p1(8.0,-41.8,yl+.005)]+list(baja(8.6,-41.6,ys))+list(st[1:k-1:4])+[st[k]];Q['do3']=None
    gc=rec('v3','grácil');n1=np.argmin(np.abs(gc[:,1]-1.551));m=np.argmin(np.linalg.norm(gc-V(.0175,1.623,-.008),axis=1));e2=[p+V(0,0,-.0009) for p in ent];Q['ta1']=e2+[p1(-6.,-53.),p1(-3.0,-52.6,yl+.005)]+list(baja(-1.9,-51.6,ys))+list(gc[1:n1-1:3])+[gc[n1]];Q['ta2']=list(gc[n1:m-1:3])+[gc[m]];Q['ta3']=list(gc[m::4]);c3=gc[m::4];w3=np.clip(np.arange(len(c3))/5,0,1)[:,None];Q['do3']=list((c3+(st[k]-gc[m]))*(1-w3)+(c3+V(.0006,-.0012,.0034))*w3)  # el dolor de la pierna acaba, como el tacto, en la zona medial de la corteza sensitiva (Prometheus III, PDF 420 y 422)
    cs=rec('v2','pierna');mo=p1(-6.0,-40.6);Q['mo1']=list(cs[:-1:4])+[cs[-1]]+list(baja(-8.0,-49.4,ys[::-1]))+[p1(-6.8,-46.,yl+.003),mo];Q['mo2']=[mo,p1(-6.3,-37.2),sac(.0050,1.145,.0025),sac(.0058,1.11,.002),sac(.0072,1.075,.0018),g+V(.002,.003,.0032),g+V(-.004,-.006,.005),g+V(-.018,-.026,.016)]
    D['vi']={}
    for k,p in Q.items():
        n=max(24,int(np.linalg.norm(np.diff(np.array(p),axis=0),axis=1).sum()/.0014));c=ruta(p,n);T['vi_'+k]=tubo(c,.0008,10);D['vi'][k]=c[::3].round(5).tolist()
    for k,q in(('sn1',p1(-6.2,-49.8)),('snm',mo),('st1',gc[n1]),('st2',gc[m]),('sd2',st[k_])): T['vi_'+k]=soma(q,.0011,5,4)
    # rebanada de la médula en L3, para ver por dónde entra y cruza cada fibra (forma lumbar, la misma que en el reflejo)
    o,gr=lumbar();a,b=radio(np.array([yl]));e=a[0]/mm/(12.26*.96);c=V(0,yl-.0009,cz(yl));T['vi_cb_']=alza(np.maximum(o,-gr+.07),e,-1.6,0,c,h=.00011,obj=5000);T['vi_cg']=alza(gr,e,-1.6,.05,c,h=.00011,obj=4000)
    D['nivel']=dict(L3=round(yl,4),lem=1.5595,pir=1.550)

if __name__=='__main__':
    A=np.load(sys.argv[1]);B=np.load(sys.argv[2]);t=sys.argv[3];que=(sys.argv[5] if len(sys.argv)>5 else 'med,cm,re,vi').split(',');cach=f'{t}/med_partes.npz';cd=f'{t}/med_datos.json';T={};D=json.load(open(cd)) if os.path.exists(cd) else {}
    if os.path.exists(cach):
        Z=np.load(cach)
        for n in {x.split('|')[0] for x in Z.files}: T[n]=(Z[n+'|P'],Z[n+'|I'])
    for q,f in(('med',lambda:med(A,T,D)),('cm',lambda:cm(A,T,D)),('re',lambda:re_(A,B,T,D)),('vi',lambda:vi(A,B,T,D))):
        if q in que:
            for n in [n for n in T if n.startswith(q+'_')]: del T[n]
            f()
    np.savez(cach,**{f'{n}|{k}':x for n,(P,I) in T.items() for k,x in(('P',P),('I',I))});json.dump(D,open(cd,'w'))
    plan=[];b=b'';
    for n in sorted(T):
        P,I=T[n]
        if n.endswith('_i') and n.startswith('cm_'): P,I=junto([(P,I),(P*V(-1,1,1),I[:,::-1])])
        N=C.normales(P,I);d=P.astype('<f4').tobytes()+N.astype('<f4').tobytes()+I.astype('<u4').tobytes();plan.append(dict(id=n,off=len(b),nv=len(P),ni=int(I.size),at={}));b+=d
        e=np.sort(np.concatenate([I[:,[0,1]],I[:,[1,2]],I[:,[2,0]]]),1);u,c=np.unique(e,axis=0,return_counts=True);print(n,len(P),len(I),'abiertas',(c!=2).sum(),(P.min(0)*1e3).round(1),(P.max(0)*1e3).round(1))
    open(f'{t}/columna_med.bin','wb').write(b);json.dump(plan,open(f'{t}/columna_med.json','w'));json.dump(D,open(sys.argv[4],'w',newline='\n'),separators=(',',':'));print(sum(p['nv'] for p in plan),'vértices',sum(p['ni'] for p in plan)//3,'triángulos')
