"""D22 tobillo: tabla «dorso» de data/rig.json (peso del tobillo de lo que pasa bajo el retináculo extensor inferior; src/20, dorW).
Busca los pesos que, a -20, 20 y 50°, no meten banda ni tendones en el hueso más que en reposo y estiran la banda lo menos posible.
Primera etapa: tres rectas por columna. Segunda: tabla libre (11 x 11), suave y creciente hacia el pie.
Uso: D22_DATOS=carpeta python tools/mallas/d22_dorso.py   (numpy, scipy). La carpeta lleva d_m.json, el volcado de las mallas del tobillo
derecho en reposo ({R0:{M:[{en,R,I}]}}, mm, marco de JOINTS.ankle_R); deja ahí campo.json ({x,g,w}), que se copia a rig.json «dorso».
Parámetros del modelo, no datos clínicos. Pendiente de revisión profesional."""
import os;os.environ['D22_AQUI']=os.path.dirname(os.path.abspath(__file__));os.chdir(os.environ['D22_DATOS'])
import json,sys,numpy as np;sys.path.insert(0,__import__('os').environ.get('D22_AQUI','.'));from d22_bandas import Nivel
from scipy.optimize import minimize
from scipy import ndimage as nd
D=json.load(open('d_m.json'))['R0'];M={m['en']:(np.array(m['R']).reshape(-1,3),np.array(m['I']).reshape(-1,3)) for m in D['M'] if m['I']}
X=np.array([-30,-24,-18,-12,-6,0,6,12,17,22,27.]);SUP=np.array([72,72,68,64,61,59,60,62,64,64,64.]);AL=np.array([34,36,40,42,44,45,45,43,41,40,40.]);BA=np.array([20,20,23,23,22,22,23,26,28,31,31.])
def campo(P,p):
    wt=np.r_[p[0:10],0];wb=np.r_[p[10:20],p[20]];de=p[21];x=P[:,0];th=np.degrees(np.arctan2(P[:,1],P[:,2]));f=lambda k:np.interp(x,X,k);s,a,b,w,v=f(SUP),f(AL),f(BA),f(wt),f(wb)
    return np.where(th>=a,w*np.clip((s-th)/(s-a),0,1),np.where(th>=b,v+(w-v)*(th-b)/(a-b),np.minimum(1,v+(1-v)*(b-th)/de)))
def giro(P,w,al):
    a=np.radians(al);c,s=np.cos(a),np.sin(a);x,y,z=P.T;return P+(np.stack([x,y*c-z*s,y*s+z*c],1)-P)*w[:,None]
class S:
    def __init__(s,ns,lo,hi):s.h=.6;s.lo=np.array(lo,float);n=np.ceil((np.array(hi)-lo)/s.h).astype(int);m=np.zeros(n,bool);[Nivel.rellena(s,m,*M[k]) for k in ns];s.F=nd.distance_transform_edt(~m)*s.h-nd.distance_transform_edt(m)*s.h
    def d(s,P):return nd.map_coordinates(s.F,((P-s.lo)/s.h).T,order=1,mode='nearest')
TI=S(['Tibia','Fibula'],[-50,-20,-30],[45,90,50]);PI=S(['Talus','Calcaneus','Navicular bone','Medial cuneiform bone','Cuboid bone','Intermediate cuneiform bone','Lateral cuneiform bone'],[-40,-55,-40],[45,30,80])
RI,I=M['Inferior extensor retinaculum of ankle'];E=np.unique(np.sort(np.vstack([I[:,:2],I[:,1:],I[:,[2,0]]]),1),axis=0);l0=np.linalg.norm(RI[E[:,0]]-RI[E[:,1]],axis=1);g=l0>.8;E,l0=E[g],l0[g]
T=[];
for n in('Tibialis anterior muscle','Extensor hallucis longus','Extensor digitorum longus','Tendon of extensor digitorum longus','Fibularis tertius muscle'):P=M[n][0];T.append(P[(P[:,1]<75)&(P[:,2]<70)&(P[:,1]>-30)])
nT=[len(t) for t in T];T=np.vstack(T);Z=np.vstack([T,RI]);t0,p0=np.minimum(TI.d(Z),0),np.minimum(PI.d(Z),0)
def ev(p,det=False):
    c=0;o=[]
    wZ=campo(Z,p);wR=wZ[len(T):]
    for al,k in((-20,1),(20,.6),(50,1)):
        Q=giro(Z,wZ,al);R=Q[len(T):];f=np.linalg.norm(R[E[:,0]]-R[E[:,1]],axis=1)/l0;a=np.maximum(t0-TI.d(Q)-.2,0);b=np.maximum(p0-PI.d(giro(Q,np.ones(len(Q)),-al))-.2,0)
        c+=k*(((f/1.3)**10).mean()+3*(np.maximum(.75-f,0)**2).mean()*50+2*(a**2).mean()*20+2*(b**2).mean()*20);o.append((al,'estir p99 %.2f máx %.2f mín %.2f'%(np.percentile(f,99),f.max(),f.min()),'tibia %.1f pie %.1f'%(a.max(),b.max())))
    wt=np.r_[p[:10],0];wb=p[10:21];gap=(SUP-AL)-20*wt;c+=.05*(np.maximum(4-gap,0)**2).sum()+ .3*((np.diff(wt)/.25)**4).sum()+.3*((np.diff(wb)/.25)**4).sum()
    if det:print(*o,sep='\n')
    return c
p=np.r_[1,1,.9,.8,.7,.55,.45,.34,.22,.1, 1,1,.95,.85,.75,.65,.55,.45,.35,.25,.15,26];ev(p,1)
B=[(0,1)]*21+[(18,45)]
for _ in range(3):
    r=minimize(ev,p,bounds=B,method='Powell',options=dict(maxiter=4,ftol=1e-4));p=r.x;print(r.fun,r.nfev);ev(p,1)
Q=giro(Z,campo(Z,p),-20);a=np.maximum(t0-TI.d(Q),0);b=np.maximum(p0-PI.d(giro(Q,np.ones(len(Q)),20)),0)
for n,v in(('tibia',a),('pie',b)):
    j=np.argsort(-v)[:200:25];print(n,(v>.7).sum(),[(round(v[i],1),Z[i].round().tolist(),'RI' if i>=len(T) else int(np.searchsorted(np.cumsum(nT),i,'right'))) for i in j])
Q=giro(Z,campo(Z,p),50)[len(T):];f=np.linalg.norm(Q[E[:,0]]-Q[E[:,1]],axis=1)/l0;j=np.argsort(-f)[:200:25];print([(f[i].round(2),RI[E[i]].mean(0).round().tolist(),np.diff(RI[E[i]],axis=0)[0].round(1).tolist()) for i in j]);print(p.round(2))
json.dump({"x":X.tolist(),"sup":SUP.tolist(),"alto":AL.tolist(),"bajo":BA.tolist(),"w":np.r_[p[:10],0].round(3).tolist(),"wb":p[10:21].round(3).tolist(),"delta":round(p[21],1)},open('campo_opt.json','w'))

# segunda etapa: tabla libre
from scipy.sparse import csr_matrix
TH=np.array([72,64,56,48,40,32,24,16,8,0,-12.]);nx,nt=len(X),len(TH)
def base(P):
    x=np.clip(P[:,0],X[0],X[-1]);th=np.clip(np.degrees(np.arctan2(P[:,1],P[:,2])),TH[-1],TH[0]);i=np.clip(np.searchsorted(X,x)-1,0,nx-2);u=(x-X[i])/(X[i+1]-X[i]);j=np.clip(np.searchsorted(-TH,-th)-1,0,nt-2);v=(TH[j]-th)/(TH[j]-TH[j+1]);n=np.arange(len(P))
    return csr_matrix((np.r_[(1-u)*(1-v),u*(1-v),(1-u)*v,u*v],(np.r_[n,n,n,n],np.r_[i*nt+j,(i+1)*nt+j,i*nt+j+1,(i+1)*nt+j+1])),shape=(len(P),nx*nt))
BZ=base(Z);fij=np.full((nx,nt),np.nan);fij[:,0]=0;fij[3:,1]=0;fij[:,-1]=1;fij[-1,:6]=0;fij[0,6:]=1;lib=np.isnan(fij)
o=json.load(open('campo_opt.json'));f=lambda k:np.array(o[k]);ini=np.zeros((nx,nt))
for i in range(nx):
    for j in range(nt):
        t=TH[j];w,v,s,al,be=f('w')[i],f('wb')[i],SUP[i],AL[i],BA[i];ini[i,j]=w*np.clip((s-t)/(s-al),0,1) if t>=al else v+(w-v)*(t-be)/(al-be) if t>=be else min(1,v+(1-v)*(be-t)/o['delta'])
def lleno(q):W=fij.copy();W[lib]=q;return W
def ev(q,det=False):
    W=lleno(q);c=0;o=[];wZ=BZ@W.ravel()
    for al,k in((-20,1),(20,.6),(50,1.5)):
        Q=giro(Z,wZ,al);R=Q[len(T):];f=np.linalg.norm(R[E[:,0]]-R[E[:,1]],axis=1)/l0;a=np.maximum(t0-TI.d(Q)-.1,0);b=np.maximum(p0-PI.d(giro(Q,np.ones(len(Q)),-al))-.1,0)
        c+=k*(((f/1.25)**10).mean()+150*(np.maximum(.75-f,0)**2).mean()+60*(a**2).mean()+60*(b**2).mean());o.append((al,'estir p99 %.2f máx %.2f mín %.2f'%(np.percentile(f,99),f.max(),f.min()),'tibia %.1f pie %.1f'%(a.max(),b.max())))
    d=np.diff(W,axis=1);c+=20*(np.maximum(d-.28,0)**2).sum()+20*(np.minimum(d,0)**2).sum()+.25*(np.diff(W,2,axis=1)**2).sum()+.25*(np.diff(W,2,axis=0)**2).sum()
    if det:print(*o,sep='\n')
    return c
q=np.clip(ini[lib],0,1);ev(q,1)
r=minimize(ev,q,bounds=[(0,1)]*len(q),method='L-BFGS-B',options=dict(maxiter=150,eps=1e-4,maxfun=30000,ftol=1e-7));q=r.x;print(r.fun,r.nit,r.message);ev(q,1);W=lleno(q);print(TH);[print(int(x),w.round(2)) for x,w in zip(X,W)]
json.dump({"x":X.tolist(),"g":TH.tolist(),"w":W.round(3).tolist()},open('campo.json','w'))
