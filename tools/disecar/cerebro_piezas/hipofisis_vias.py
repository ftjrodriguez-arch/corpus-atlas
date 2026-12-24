# D5 · ESQUEMA: tractos hipotálamo-hipofisario y tuberoinfundibular y sistema porta hipofisario. Fibras y vasos de calibre variable; número y grosor no son reales.
from base_campos import *
rng=np.random.default_rng(4)
class Campo:  # campo guardado, con gradiente, para apartar las fibras de lo que no deben cruzar
    def __init__(s,f,ks):
        z=np.load(T+'trab/'+f+'.npz');s.o=z['o'];s.h=float(z['h']);s.g={k:z[k] for k in ks};s.d={k:np.stack(np.gradient(g,s.h)) for k,g in s.g.items()}
    def __call__(s,k,P):
        q=((P-s.o)/s.h-.5).T;return ni.map_coordinates(s.g[k],q,order=1,mode='nearest'),np.stack([ni.map_coordinates(d,q,order=1,mode='nearest') for d in s.d[k]],1)
OB=Campo('obst',['v3','qui','tro','fx']);NU=Campo('nuc',['dorsomedial','ventromedial','arqueado','supraquiasmatico','supraoptico','paraventricular','anterior','lateral']);HF=Campo('hipof',['infu','ade','neu'])
def aparta(C,reglas,it=60,fijos=2):
    for _ in range(it):
        for F,k,m in reglas:
            d,g=F(k,C);f=np.clip(m-d,0,.25)*(np.abs(g).sum(1)>.05);f[:fijos]=0;C=C+g/(np.linalg.norm(g,axis=1)[:,None]+1e-6)*f[:,None]
        C[1:-1]=C[1:-1]*.6+(C[:-2]+C[2:])*.2
    return C
def haz(P,sd,n,otros,cola):
    """n fibras que siguen la ruta P, con dispersión sd (mm) en cada punto"""
    o=[]
    for j in range(n):
        d=rng.normal(size=3)*.0+rng.uniform(-1,1,(1,3));Q=np.array(P,float)+d*np.array(sd)[:,None];C=curva(Q,70);C=aparta(C,[(OB,'v3',.2),(OB,'qui',.24),(OB,'tro',.24)]+otros);C=curva(C[::3],90);t=np.linspace(0,1,len(C));o.append((C,.115+.05*np.exp(-(t/.03)**2)+cola*np.exp(-((1-t)/.03)**2)+.012*np.sin(t*40+j)))
    return o
# ── tractos (lado derecho). Bajan por la zona periventricular, detrás del quiasma, y entran en el infundíbulo
baja=[(-1.35,1615.2,10.7),(-1.3,1612.9,10.7),(-1.15,1610.6,11.9),(-.75,1608.3,13.1),(-.6,1606,14.0),(-.55,1603.4,14.2)]
nu=[(NU,k,.2) for k in('dorsomedial','ventromedial','arqueado')]
A=haz([(-1.6,1620.6,13.2),(-1.2,1618.7,12.5),(-1.15,1617.0,11.3)]+baja+[(-.9,1601.2,13.9),(-1.7,1599.2,13.4)],[.45,.3,.16,.12,.14,.2,.2,.18,.2,.5,1.2],7,nu,.12)
B=haz([(-5.2,1616.9,13.6),(-3.7,1617.1,12.5),(-2.0,1616.5,11.2)]+baja+[(-.7,1600.6,14.1),(-1.5,1598.3,13.7)],[.35,.25,.16,.12,.14,.2,.2,.18,.2,.5,1.2],7,nu,.12)
Cc=haz([(-1.3,1612.2,9.9),(-1.3,1611.2,11.0),(-1.3,1610.2,11.9),(-1.2,1609.0,12.7),(-1.1,1607.9,13.5)],[.35,.28,.3,.35,.5],7,[],.1)
G=Rej((-7,1596.4,8.6),(-.02,1623,16),.085)
for id,H,m in(('hip_tracto_paraventriculohipofisario',A,4200),('hip_tracto_supraopticohipofisario',B,4600),('hip_tracto_tuberoinfundibular',Cc,1500)):
    g=None
    for C,r in H: g=G.tubo(C,r,g,k=.05)
    g=np.maximum(g,G.X+.08);pon(id,*G.malla(g,m,sm=.6,it=1,uno=None))
guarda('p_vias');PZ.clear()
# ── sistema porta (línea media): arteria hipofisaria superior → red capilar del infundíbulo → venas porta largas → red capilar del lóbulo anterior
def pega(C,k,d,it=40):
    """lleva la curva a la distancia d de la superficie k"""
    for _ in range(it): v,g=HF(k,C);C=C+(d-v)[:,None]*g/(np.linalg.norm(g,axis=1)[:,None]+1e-6)*.6
    return C
def ond(C,a,f):
    t=np.linspace(0,1,len(C));q=rng.uniform(0,6.28,(3,2));return C+a*np.stack([np.sin(t*f*6.28+q[k,0])+.5*np.sin(t*f*13+q[k,1]) for k in range(3)],1)*np.sin(np.pi*t)[:,None]
G=Rej((-6.6,1595,11),(6.6,1611.5,22.3),.085)
eje=lambda y:np.array([0,y,np.interp(y,[1603,1604.2,1606.2,1608.2,1609.4],[14.3,14.35,14.0,13.1,12.6])])
def anillo(y,a0,a1,n=40): a=np.radians(np.linspace(a0,a1,n));c=eje(y);return np.stack([np.sin(a)*2.6,y+.25*np.sin(a*2+y*3),c[2]+np.cos(a)*2.2],1)
g=None;ys=[1605.9,1606.7,1607.5,1608.3]
for y in ys: C=pega(ond(anillo(y+.12*rng.normal(),-128,128),.16,3),'infu',.2);g=G.tubo(C,.1+.02*np.sin(np.linspace(0,25,len(C))),g,k=.07)
for a in np.linspace(-120,120,13):
    P=np.array([anillo(y,a+rng.normal()*7,a+rng.normal()*7,2)[0] for y in np.linspace(1605.8,1608.4,7)]);C=pega(ond(curva(P,40),.14,2),'infu',.2);g=G.tubo(C,.1,g,k=.07)
L=[g];pon('hip_porta_red_primaria',*G.malla(g,5200,sm=.6,it=1,uno=None),False)
g=None;fin=[]
for a in(-100,-62,-24,18,58,98):
    P=[anillo(y,a+(1606-y)*-2,a,2)[0] for y in(1605.8,1605.0,1604.2)];P=pega(np.array(P),'infu',.22);s=np.sin(np.radians(a));e=np.array([[2.1*s,1603.0,16.5+.8*abs(np.cos(np.radians(a)))],[3.0*s,1601.9,17.2+.5*np.cos(np.radians(a))]]);C=ond(curva(np.r_[P,e],50),.07,2);C[:26]=pega(C[:26],'infu',.24);C=curva(C[::4],60);fin.append(C[-1]);g=G.tubo(C,.2+.03*np.sin(np.linspace(0,7,60)+a),g,k=.08)
g=np.maximum(g,.05-L[0]);pon('hip_porta_venas',*G.malla(g,2400,sm=.6,it=1,uno=None),False);L.append(g)
from scipy.spatial import Delaunay
Q=[];
while len(Q)<78:
    p=rng.uniform((-5.6,1595.6,14.5),(5.6,1603,21.2))
    if HF('ade',p[None])[0][0]<-.42 and all(np.linalg.norm(p-q)>1.22 for q in Q): Q.append(p)
Q=np.array(Q+fin);E=set()
for t in Delaunay(Q).simplices:
    for i in range(4):
        for j in range(i): E.add((min(t[i],t[j]),max(t[i],t[j])))
E=sorted((np.linalg.norm(Q[a]-Q[b]),a,b) for a,b in E);gr=np.zeros(len(Q),int);uf=list(range(len(Q)));g=None
def ra(i):
    while uf[i]!=i:i=uf[i]
    return i
for d,a,b in E:
    if d>2.9: break
    nuevo=ra(a)!=ra(b)
    if not nuevo and (gr[a]>=3 or gr[b]>=3): continue
    C=ond(np.linspace(Q[a],Q[b],26),.13,1.2)
    if (HF('ade',C)[0]>-.2).any() and not nuevo: continue
    uf[ra(a)]=ra(b);gr[a]+=1;gr[b]+=1;t=np.linspace(-1,1,26);g=G.tubo(C,.125+.05*t**2,g,k=.12)
g=np.maximum(g,.05-L[1]);pon('hip_porta_red_secundaria',*G.malla(g,7000,sm=.6,it=1,uno=None),False)
guarda('p_porta');PZ.clear()
g=None;G=Rej((-9.5,1603,11),(0,1611.5,19),.085)
C=curva([(-8.9,1606.6,16.6),(-7.0,1606.9,15.9),(-4.8,1606.5,15.6),(-2.6,1606.9,14.9),(-1.6,1607.2,14.4)],60);g=G.tubo(C,np.linspace(.3,.17,60),g)
for P in([(-4.8,1606.5,15.6),(-3.6,1605.9,15.8),(-1.6,1606.2,15.0)],[(-2.9,1606.8,14.9),(-2.2,1607.8,14.3),(-1.7,1608.4,13.8)]): g=G.tubo(ond(curva(P,40),.06,1),np.linspace(.18,.11,40),g,k=.1)
i_=ni.map_coordinates(HF.g['infu'],np.stack([((q-o)/HF.h-.5) for q,o in zip((G.X,G.Y,G.Z),HF.o)]),order=1,mode='nearest');g=np.maximum(g,.26-i_)
pon('hip_arteria_hipofisaria_superior',*G.malla(g,900,sm=.6,it=1,uno=None))
guarda('p_art')
