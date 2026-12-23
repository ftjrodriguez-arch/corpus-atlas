"""Zonas de origen del glúteo mayor que faltan (sacro, cóccix y ligamento sacrotuberoso), con las mallas de la propia app.
   Entrada: malla_mhr.json, malla_m.json y malla_f.json (volc.js). Salida: zonas.json (formato v3 de data/nuevos.json, clave «insercion»).
   Uso: X:/software/atlas-env/Scripts/python.exe gen_zonas.py
   Regla para el hueso: parte de la superficie que toca el vientre del glúteo mayor en reposo (distancia suavizada < CONTACTO), que es la
   franja lateral de la cara dorsal del sacro y del cóccix que describen los libros (fuentes en citas.json). Ninguna cifra es de un libro. """
from lib import *
import base64
CONTACTO=.0018   # m: distancia hueso-músculo que se cuenta como contacto. Decisión de modelado: por revisar
SUAVE=12         # pasadas de suavizado del campo de distancia (borde de la zona sin dientes)
TOPE=.004        # m: tope del campo antes de suavizar, para que lo lejano no encoja la zona
ALZA=.00025      # m: separación de la zona sobre el hueso, para que no se hunda (las zonas actuales van a ras)
LIG=.55          # parte proximal del ligamento que ocupa el origen (se ve en Netter, lám. 478; sin cifra en los libros): por revisar
ARISTA=.0016     # m: arista media tras simplificar
def vecinos(n,I):
    e=np.unique(np.sort(np.vstack([I[:,[0,1]],I[:,[1,2]],I[:,[2,0]]]),1),axis=0);return e
def suaviza(f,e,k):
    n=len(f);g=np.bincount(e.ravel(),minlength=n)
    for _ in range(k):
        s=np.zeros(n);np.add.at(s,e[:,0],f[e[:,1]]);np.add.at(s,e[:,1],f[e[:,0]]);f=np.where(g>0,.5*f+.5*s/np.maximum(g,1),f)
    return f
def recorta(P,I,f):
    """se queda con f<0 cortando los triángulos por la línea f=0"""
    V=list(P);D={};T=[]
    def m(a,b):
        k=(min(a,b),max(a,b))
        if k not in D:t=f[k[0]]/(f[k[0]]-f[k[1]]);D[k]=len(V);V.append(P[k[0]]*(1-t)+P[k[1]]*t)
        return D[k]
    for t in I:
        s=[f[i]<0 for i in t];n=sum(s)
        if n==0:continue
        L=[]
        for k in range(3):
            a,b=t[k],t[(k+1)%3]
            if s[k]:L.append(a)
            if s[k]!=s[(k+1)%3]:L.append(m(a,b))
        for k in range(1,len(L)-1):T.append((L[0],L[k],L[k+1]))
    return compacta(np.array(V),np.array(T))
def compacta(P,I):
    u,r=np.unique(I,return_inverse=True);return P[u],r.reshape(-1,3)
def mayor(P,I,minimo=.12):
    """partes conexas; fuera las motas (menos del 12 % de la mayor)"""
    p=np.arange(len(P))
    def r(a):
        while p[a]!=a:p[a]=p[p[a]];a=p[a]
        return a
    for t in I:
        a,b,c=map(r,t);p[b]=a;p[r(c)]=a
    c=np.array([r(t[0]) for t in I]);A=np.linalg.norm(np.cross(P[I[:,1]]-P[I[:,0]],P[I[:,2]]-P[I[:,0]]),axis=1)/2;S={k:A[c==k].sum() for k in set(c)};M=max(S.values())
    return compacta(P,I[np.isin(c,[k for k in S if S[k]>=minimo*M])])
def simplifica(P,I,L):
    """contrae aristas cortas sin voltear triángulos; el borde solo se contrae a lo largo del borde"""
    P=P.copy();F=[list(t) for t in I];VF=[set() for _ in P]
    for k,t in enumerate(F):
        for v in t:VF[v].add(k)
    viva=[True]*len(F)
    def nb(v):return {w for k in VF[v] for w in F[k]}-{v}
    def borde(a,b):return len(VF[a]&VF[b])==1
    def esb(v):return any(borde(v,w) for w in nb(v))
    N=lambda A:np.cross(A[1]-A[0],A[2]-A[0])
    for vez in range(12):
        E=sorted({(min(a,b),max(a,b)) for k,t in enumerate(F) if viva[k] for a,b in ((t[0],t[1]),(t[1],t[2]),(t[2],t[0]))},key=lambda e:((P[e[0]]-P[e[1]])**2).sum());h=0
        for a,b in E:
            if not VF[a] or not VF[b] or b not in nb(a) or np.linalg.norm(P[a]-P[b])>L:continue
            ba,bb=esb(a),esb(b)
            if ba and bb and not borde(a,b):continue
            if len(nb(a)&nb(b))!=len(VF[a]&VF[b]):continue
            q=P[a] if ba and not bb else P[b] if bb and not ba else (P[a]+P[b])/2
            ok=True
            for v,o in ((a,b),(b,a)):
                for k in VF[v]-VF[o]:
                    A=[P[w] for w in F[k]];n0=N(A);n1=N([q if w==v else P[w] for w in F[k]])
                    if n0@n1<.75*np.linalg.norm(n0)*np.linalg.norm(n1) or np.linalg.norm(n1)<1e-9:ok=False;break
                if not ok:break
            if not ok:continue
            for k in list(VF[a]&VF[b]):
                viva[k]=False
                for w in F[k]:VF[w].discard(k)
            for k in list(VF[b]):F[k]=[a if w==b else w for w in F[k]];VF[a].add(k)
            VF[b]=set();P[a]=q;h+=1
        if not h:break
    return compacta(P,np.array([F[k] for k in range(len(F)) if viva[k]]))
def alza(P,I,sup):
    """coloca la zona ALZA por fuera de la más saliente de las superficies «sup» (baja y alta resolución)"""
    n=normales(P,I);Q=P+n*ALZA
    for _ in range(6):
        mal=0
        for S in sup:
            d,p,nn=cerca_tri(Q,*S);s=((Q-p)*nn).sum(1);f=np.clip(ALZA-s,0,None);f[d>.004]=0;Q+=n*f[:,None];mal+=(f>2e-5).sum()
            C=Q[I].mean(1);d,p,nn=cerca_tri(C,*S);s=((C-p)*nn).sum(1);f=np.clip(ALZA*.5-s,0,None);f[d>.004]=0
            g=np.zeros(len(Q));[np.maximum.at(g,I[:,k],f) for k in range(3)];Q+=n*g[:,None]
        if not mal:break
    return Q
def subdivide(P,I):
    D={};V=list(P);T=[]
    def m(a,b):
        k=(min(a,b),max(a,b))
        if k not in D:D[k]=len(V);V.append((P[a]+P[b])/2)
        return D[k]
    for a,b,c in I:x,y,z=m(a,b),m(b,c),m(c,a);T+=[(a,x,z),(x,b,y),(z,y,c),(x,y,z)]
    return np.array(V),np.array(T)
def zona_hueso(hs,mus,lado,sup):
    P,I=suelda(*hs)
    if len(sup)==1:   # la mujer solo tiene malla de baja: se parte cada triángulo en cuatro para que el suavizado mida lo mismo que en la de alta
        c=(lado*P[I][:,:,0]>-.003).all(1)&(P[I][:,:,2]<-.02).all(1);P,I=subdivide(*compacta(P,I[c]))
    s=lado*P[:,0]>-.0005;c=(s[I]).all(1);n=normales(P,I);P2,I2=compacta(P,I[c]);u=np.unique(I[c]);n=n[u]
    f=np.full(len(P2),TOPE);q=np.where((P2[:,2]<-.03))[0];f[q]=np.minimum(cerca_tri(P2[q],*mus)[0],TOPE)
    f=np.where(n[:,2]>.35,TOPE,f)   # nunca la cara pelviana
    f=suaviza(f,vecinos(len(P2),I2),SUAVE)-CONTACTO
    Z,T=recorta(P2,I2,f);Z,T=mayor(Z,T);Z,T=simplifica(Z,T,ARISTA);return alza(Z,T,sup),T
def zona_lig(L,sup,sacro,lado):
    """cara posterior del ligamento, desde el sacro hasta LIG de su longitud: se corta por su eje y se dejan las caras vistas desde atrás"""
    P,I=suelda(*L);N=np.cross(P[I[:,1]]-P[I[:,0]],P[I[:,2]]-P[I[:,0]]);
    for _ in range(3):   # se subdivide para que el corte y el borde sean finos
        P,I=subdivide(P,I)
    C=P[I].mean(1);vis=np.ones(len(I),bool)
    A,B,E=P[I[:,0]],P[I[:,1]],P[I[:,2]]   # visible desde atrás: ningún triángulo más atrás en la misma vertical z
    for k,q in enumerate(C):
        x,y=q[:2];det=(B[:,1]-E[:,1])*(A[:,0]-E[:,0])+(E[:,0]-B[:,0])*(A[:,1]-E[:,1]);det=np.where(np.abs(det)<1e-14,1e9,det)
        w0=((B[:,1]-E[:,1])*(x-E[:,0])+(E[:,0]-B[:,0])*(y-E[:,1]))/det;w1=((E[:,1]-A[:,1])*(x-E[:,0])+(A[:,0]-E[:,0])*(y-E[:,1]))/det;w2=1-w0-w1
        d=(w0>1e-6)&(w1>1e-6)&(w2>1e-6);z=w0*A[:,2]+w1*B[:,2]+w2*E[:,2];vis[k]=not (d&(z<q[2]-1e-5)).any()
    P,I=compacta(P,I[vis])
    # todas las caras miran hacia atrás
    N=np.cross(P[I[:,1]]-P[I[:,0]],P[I[:,2]]-P[I[:,0]]);I=np.where((N[:,2]>0)[:,None],I[:,[0,2,1]],I)
    hi=P[P[:,1]>np.quantile(P[:,1],.85)].mean(0);lo=P[P[:,1]<np.quantile(P[:,1],.15)].mean(0);e=lo-hi;t=((P-hi)@e)/(e@e)
    ds,_,_=cerca_tri(P,*sacro);t0,t1=t.min(),t.max();u=(t-t0)/(t1-t0)
    # borde distal redondeado: cede hacia los lados del ligamento
    a=np.cross(e/np.linalg.norm(e),[0,0,1]);w=(P-hi)@a;ban=np.clip(((u-LIG+.12)/.12),0,None)
    f=u-LIG;q=np.abs(u-LIG)<.05;c=np.median(w[q]);r=np.ptp(w[q])/2;f=f+.10*((w-c)/r)**2*(np.abs(u-LIG)<.2)
    f=suaviza(f,vecinos(len(P),I),4)
    Z,T=recorta(P,I,f);Z,T=mayor(Z,T,.5);Z,T=simplifica(Z,T,ARISTA);return Z,T
def alza_lig(Z,T,sup):
    n=normales(Z,T);n[:]=suaviza3(n,vecinos(len(Z),T),3);Q=Z+n*ALZA
    for _ in range(5):
        for P,I in sup:
            for X,J in ((Q,None),(Q[T].mean(1),T)):
                d,p,_=cerca_tri(X,P,I);s=((X-p)@np.array([0,0,-1.]));f=np.where((d<.004),np.clip(ALZA-s,0,.002),0)
                f=np.where((np.abs((X-p)[:,2])>.3*d)|(d<5e-5),f,0)
                if J is None:Q=Q+n*f[:,None]
                else:
                    g=np.zeros(len(Q));[np.maximum.at(g,J[:,k],f) for k in range(3)];Q=Q+n*(g*.5)[:,None]
    return Q
def suaviza3(v,e,k):
    w=np.stack([suaviza(v[:,i],e,k) for i in range(3)],1);return w/np.maximum(np.linalg.norm(w,axis=1,keepdims=True),1e-9)
def codifica(P,I):
    # orden de vértices por primera aparición: índices con saltos cortos
    I=I[np.lexsort((I.min(1),))];o=[];v=set()
    for i in I.ravel():
        if i not in v:v.add(i);o.append(i)
    r=np.empty(len(P),int);r[o]=np.arange(len(o));P=P[o];I=r[I];q=np.round(P/2e-5).astype(int);d=np.diff(q,axis=0,prepend=q[:1]);j=I.ravel();dj=np.diff(j,prepend=0)
    assert np.abs(d).max()<32768 and np.abs(dj).max()<32768
    b=lambda a:base64.b64encode(a.astype('<i2').tobytes()).decode();return {'o':q[0].tolist(),'p':b(d),'i':b(dj),'w':2}
def area(P,I):return np.linalg.norm(np.cross(P[I[:,1]]-P[I[:,0]],P[I[:,2]]-P[I[:,0]]),axis=1).sum()/2*1e4
HU=[('sacro','n156'),('coccix','n65')];MU={-1:'n1800',1:'n1804'};LI={-1:'n1217',1:'n1218'};IDS={('sacro',-1):'x246',('sacro',1):'x247',('coccix',-1):'x248',('coccix',1):'x249',('lig',-1):'x250',('lig',1):'x251'}
if __name__=='__main__':
    R={}
    for cu,base,sups in (('m','mhr',('mhr','m')),('f','f',('f',))):
        for lado in (-1,1):
            mus=malla(base,MU[lado])
            for nom,h in HU:
                sup=[suelda(*malla(t,h)) for t in sups];P,I=zona_hueso(malla(base,h),mus,lado,sup);R[cu,nom,lado]=(P,I,sup)
            sup=[malla(t,LI[lado]) for t in sups];P,I=zona_lig(malla(base,LI[lado]),sup,malla(base,'n156'),lado);P=alza_lig(P,I,sup);R[cu,'lig',lado]=(P,I,sup)
    out=[];inf=[]
    for (nom,lado),i in IDS.items():
        q={'id':i,**codifica(*R['m',nom,lado][:2])};q['f']=codifica(*R['f',nom,lado][:2]);out.append(q)
        for cu in 'mf':
            P,I,sup=R[cu,nom,lado];l=[]
            for S in sup:
                X=np.vstack([P,P[I].mean(1)]);d,p,nn=cerca_tri(X,*S);s=((X-p)*nn).sum(1);l.append('%.2f a %.2f mm%s'%((s.min() if nom!='lig' else d.min())*1e3,d.max()*1e3,'' if nom=='lig' else ', hundidos %d/%d'%((s<-1e-5).sum(),len(s))))
            inf.append('%s %-6s %s %s: %4d puntos, %4d triángulos, %5.2f cm², y %.0f–%.0f mm; separación '%(i,nom,'dcho' if lado<0 else 'izdo',cu,len(P),len(I),area(P,I),P[:,1].min()*1e3,P[:,1].max()*1e3)+' | '.join(l))
    json.dump(out,open(D+'zonas.json','w'),separators=(',',':'));print('\n'.join(inf));open(D+'medidas.txt','w',encoding='utf8').write('\n'.join(inf))
    for cu,t in (('m','mhr'),('f','f')):
        caps=[malla(t,i)+(c,) for i,c in [('n156',(225,215,195)),('n65',(235,200,150)),('n1217',(150,180,230)),('n1218',(150,180,230)),('n153',(170,170,165)),('n268',(170,170,165)),('n517',(200,40,120)),('n840',(200,40,120))]]+[R[cu,n,l][:2]+((235,60,60),) for n in ('sacro','coccix','lig') for l in (-1,1)]
        pinta(caps,(-.07,.07,.80,.99),6000).save(D+'z_%s.png'%cu)
