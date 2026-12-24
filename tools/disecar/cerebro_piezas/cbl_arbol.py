# D6 · Cerebelo, paso 2: pedúnculos, centro medular y árbol de la vida (campos). Guarda trab/cb2.npz
from base_campos import *
z=np.load(T+'trab/cb1.npz');f=dict(z);h=float(f['h']);G=object.__new__(Rej);G.o=f['o'];G.h=h;G.n=f['cb'].shape;g=np.meshgrid(*[G.o[k]+(np.arange(G.n[k])+.5)*h for k in range(3)],indexing='ij');G.X,G.Y,G.Z=[a.astype(np.float32) for a in g];X,Y,Z=G.X,G.Y,G.Z
cb,pon_,bul,v4,mes,pcs,floc,cla,lin=[f[k] for k in 'cb pon bul v4 mes pcs floc cla lin'.split()];W=G.ondula(.6,9,8);ga=ni.gaussian_filter
edt=lambda B:(ni.distance_transform_edt(B)*h).astype(np.float32)
# ── pedúnculo medio: el mayor de los tres. Nace dentro del puente (se funde con él) y se abre en abanico en el centro medular del hemisferio. Absorbe el pedúnculo del flóculo (n3379)
pcm=G.cuerpo([((-15.5,1588.6,-13.5),(5.5,7.0,5.5),(0,-20,0)),((-19.2,1588.0,-17.5),(4.6,6.6,5.2),(0,-25,-4)),((-22.0,1587.2,-22.5),(5.2,6.2,5.5),(0,-20,-6)),((-23.2,1586.2,-28.5),(6.2,5.2,6.0),(4,-12,4)),((-23.8,1585.0,-35),(6.8,4.0,6.5),(6,-6,8)),((-23.8,1583.8,-41.5),(6.4,2.9,5.5),(6,0,10)),((-27.4,1583.5,-22.8),(3.4,2.1,3.8),(0,25,-8))],3.2,W)
# pedúnculo inferior: cordón que sube por la cara posterolateral del bulbo, pasa por dentro del medio y se dobla hacia atrás
Q,r=curva([(-9.6,1561.5,-24.2,1.5),(-10.9,1566.5,-23.0,2.2),(-12.3,1572,-21.4,2.6),(-13.4,1577,-21.4,2.7),(-14.0,1581.6,-24.4,2.6),(-14.8,1584.9,-28.6,2.5),(-16.2,1586.3,-33.0,2.2),(-17.4,1586.4,-37,1.7)],90)
X0=G.X,G.Y,G.Z;G.X,G.Y,G.Z=[a*.35+b*.65 for a,b in zip(X0,W)];pci=G.tubo(Q,r.ravel());G.X,G.Y,G.Z=X0
# pedúnculo superior del atlas, prolongado con su mismo grosor hasta dentro del mesencéfalo (el del atlas se afila)
Q,r=curva([(-8.6,1589.9,-28.4,1.6),(-7.5,1593.5,-24.9,1.8),(-6.6,1597.2,-21.6,1.95),(-5.7,1600.7,-18.3,2.0),(-4.8,1603.6,-15.3,2.0),(-4.0,1606.2,-12.6,1.9)],80)
G.X,G.Y,G.Z=[a*.5+b*.5 for a,b in zip(X0,W)];s=G.tubo(Q,r.ravel(),ov=(1.25,1.,1.));G.X,G.Y,G.Z=X0;k=1.6;q=np.clip(.5+.5*(pcs-s)/k,0,1);pcs=pcs*(1-q)+s*q-k*q*(1-q)
# ── centro medular: el hueco interior del cerebelo del atlas
bl=G.cuerpo([((-16,1585.5,-39),(17,9.5,15),(0,0,14)),((-1,1589.0,-40),(10,5.0,9)),((-24,1584,-46),(13,8,14),(0,0,10)),((-10,1587,-50),(13,7,10)),((-11,1590,-29),(9,5,5))],4)
hu=np.maximum.reduce([bl,-cb-.15,.1-v4,.1-pon_,.1-bul,Z+24.5+.25*np.clip(X+12,-9,0)]);l,n=ni.label(hu<0);t=np.bincount(l.ravel());t[0]=0;hu=np.where((l>0)&(l!=t.argmax()),.3,hu);print('centro medular',(hu<0).sum()*h**3,'mm³')
nada=np.minimum.reduce([cb,hu,pcm,pcs,pci]);Tt=ni.binary_closing(nada<.05,iterations=2)|(nada<.05);do=edt(Tt|(X>-.35)&(cb<.2));print('fondo',do.max())
pcm=np.maximum.reduce([pcm,ga(np.where(cb<0,1.9-do,-4).astype(np.float32),2.2),.12-floc,.05-v4,-pon_-2.6])   # entra 2,6 mm en el puente: sin hueco
nuc=np.minimum(hu,np.minimum.reduce([pcm,pci,pcs]))      # de aquí salen las láminas blancas
dn=ga(edt(~(nuc<0)),1.)
# ── fisuras. fase: la del dibujo de las folias en cerebro.js (metros)
# fase = longitud de arco (mm) en la superficie, alrededor del centro medular; crece hacia delante por arriba y por abajo. Al alejarse del vermis las folias se curvan hacia delante (como las fisuras del atlas)
yc,zc=1587.5,-40+.10*np.maximum(-X-8,0);th=np.arctan2(Y-yc,-(Z-zc));rr=np.hypot(Y-yc,Z-zc);q=(cb<0)&(X>-25);bi=np.clip(((th+np.pi)/(2*np.pi)*72).astype(int),0,71);Rt=np.array([np.percentile(rr[q&(bi==j)],97) if (q&(bi==j)).sum()>200 else np.nan for j in range(72)]);ok=np.isfinite(Rt);Rt=np.interp(np.arange(72),np.flatnonzero(ok),Rt[ok]);Rt=ni.gaussian_filter1d(Rt,3,mode='nearest');ce=np.linspace(-np.pi,np.pi,73);ar=np.r_[0,np.cumsum(Rt*2*np.pi/72)];ar-=np.interp(0,ce,ar);print('arco',ar[[0,18,36,54,72]].round())
on=lambda s,a:(lambda q:q/q.std())(ga(np.random.default_rng(a).normal(size=G.n).astype(np.float32),s))
FI=(np.interp(th,ce,ar)*(1-.0085*np.maximum(-X-3,0))+.55*on(9,5)+.22*on(4,6)).astype(np.float32)
gr=np.sqrt(sum(q*q for q in np.gradient(FI.astype(np.float32),h)));gr=np.clip(gr,.25,6)
def hoja(per,fa=0):
    """distancia (mm) a la fisura más cercana de una familia separada «per» rayas; y media anchura local"""
    p=per;x=(FI-fa)/p;return np.abs(x-np.round(x))*p/gr,p/gr/2
rn=lambda s,a:(lambda q:q/q.std())(ga(np.random.default_rng(a).normal(size=G.n).astype(np.float32),s))
n1=rn(12,1);n2=rn(6,2);R_=ni.maximum_filter
cab=np.maximum(lin,0)  # una fisura solo llega hasta donde deja sitio para una lámina blanca a cada lado
def honda(per,fa,l): fA,wA=hoja(per,fa);return np.sqrt(fA**2+np.maximum(l-dn,0)**2+np.maximum(2.5-wA*per0/per,0)**2*3+np.maximum(2.3-cab,0)**2*2)
per0=7.6;dA=np.minimum(honda(15.2,0,2.4+.8*n1),honda(15.2,7.6,6.5+2*n1))
dL=np.hypot(np.maximum(lin,0),np.maximum(1.5+.4*n1-dn,0))
S1=np.minimum(dA,dL)                             # paredes de las fisuras hondas
hw=ni.maximum_filter(ga(S1,1),size=17)               # media anchura local de la lámina
fB,wB=hoja(per0/3);b=np.clip(1.9+.35*n2,1.1,2.8);dB=np.hypot(fB,np.maximum(do-b,0))
b2=np.clip(hw-1.35,0,1.9);u=(rr+.8*n1+.4*n2)/2.7;fC=np.abs(u-np.floor(u)-.5)*2.7;dS=edt(S1>.4);dC=np.hypot(fC,np.maximum(dS-b2,0));dC=np.where((dn>2.0)&(b2>.25),dC,9.)
gris=np.minimum.reduce([do,S1,dB,dC]);tau=.72
bla=tau-gris;bla=np.where(cb<.1,bla,.5);bla=np.minimum(ga(bla.astype(np.float32),.55),hu)
l,n=ni.label(bla>=0);t=np.bincount(l.ravel());bla=np.where((l>0)&(t[l]<9000),-.2,bla)  # sin islas de corteza dentro de la sustancia blanca
l,n=ni.label((bla<0)|(nuc<0));bla=np.where((l>0)&(l!=l[tuple(np.argwhere(hu==hu.min())[0])]),.2,bla)
# surcos: las fisuras se abren hacia fuera y se cierran en el fondo
ab=np.minimum(np.minimum(dA,dL)-.38*np.clip(1-do/4.5,0,1),dB-.30*np.clip(1-do/2.,0,1))
cor=np.maximum(cb-.05,-ab);cor=np.maximum(cor,-bla-.04)
np.savez(T+'trab/cb2.npz',o=G.o,h=h,cor=cor.astype('f4'),bla=bla.astype('f4'),hu=hu.astype('f4'),pcm=pcm.astype('f4'),pci=pci.astype('f4'),pcs=pcs.astype('f4'),do=do)
from _im import pinta
cap=[(pon_,(150,150,150)),(bul,(190,190,120)),(mes,(120,170,120)),(cor,(214,130,120)),(v4,(80,140,230)),(bla,(255,255,250)),(pcm,(255,150,0)),(pci,(150,80,20)),(pcs,(240,220,60)),(floc,(200,90,160))]
pinta('trab/b1.png',G,cap,[(0,-.3),(0,-11),(0,-21),(0,-30)],10,2);pinta('trab/b2.png',G,cap,[(2,-18),(2,-24),(2,-31),(2,-38),(1,1583),(1,1589)],9,2)
for k,q in(('medio',np.maximum(pcm,-pon_)),('inferior',np.maximum(pci,-bul)),('superior',pcs)): print(k,'fuera del tronco',round((q<0).sum()*h**3),'mm³')
