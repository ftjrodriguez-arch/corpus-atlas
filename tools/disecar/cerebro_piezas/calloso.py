# D6 · Cuerpo calloso macizo (n2976) en cinco partes y fórnix unido a su cara inferior. Límites según la división habitual en quintos y tercios de la longitud (Witelson 1989; no está en los libros del usuario).
# El esplenio del atlas acaba en un plano: aquí se modela como rodete, siguiendo la curva del tronco (sección de Netter 107 y Prometheus p. 331, sin calcar). Las partes se solapan 0,3 mm y comparten normales: sin costuras.
from base_campos import *
G=Rej((-27,1604,-52),(27,1656,44),.4);P,I=suelda(*lee('encefalo')['n2976']);I=I[np.unique(np.sort(I,1),axis=0,return_index=True)[1]]  # la malla del atlas trae cada triángulo dos veces
c=G.sdf((P,I),sm=.8);c=(c+c[::-1])/2;ax=np.abs(G.X)
# bordes laterales redondeados
m=(c<0).any(1);xm=np.array([ax[:,0,k][m[:,k]].max() if m[:,k].any() else 8 for k in range(G.n[2])]);xm=ni.gaussian_filter1d(xm,5);c=umax(c,ax-(xm-.2)[None,None,:],3.)
# rodete
cu,r=curva([(-6,1646.8,0,3.0),(-12,1644.7,0,3.4),(-19,1641.2,0,3.75),(-26,1637.0,0,4.3),(-32,1632.0,0,5.0),(-35.9,1626.3,0,5.5),(-34.6,1621.6,0,4.6)],160);r=r.ravel()
W=G.ondula(.35,14,6);xl=np.interp(G.Z,[-48,-43,-38,-32,-26,-19,-12,-6],[12,17,20.5,20.3,18.3,16.3,14.9,14.4]);zz=W[2]+4.5*np.clip((ax-4)/17,0,1.3)**2*np.clip((-12-G.Z)/14,0,1);yy=W[1]+1.*np.clip((ax-6)/16,0,1.3)**2;d,i=cKDTree(cu[:,:2]).query(np.stack([zz.ravel(),yy.ravel()],1),workers=4)
k=np.sqrt(np.clip(1-(ax/xl)**4,0,1));sp=(d-r[i]).reshape(G.n)+r[i].reshape(G.n)*(1-k);sp=np.maximum(sp,(ax-xl)*.8);pass
t=np.clip((G.Z+16)/7,0,1);t=t*t*(3-2*t);c=np.where(G.Z>-9,c,np.where(G.Z<-16,sp,c*t+sp*(1-t)))  # transición continua del tronco al rodete
S=lambda q:G.sdf(q,sm=.6);vl=np.minimum(S('n2984'),S('n2985'));c=np.maximum(c,.1-vl);c=ni.gaussian_filter(c,.9)
med=c[G.n[0]//2]<0;z=G.Z[0,0][med.any(0)];z=(z.min(),z.max());L=z[1]-z[0];print('longitud',round(L,1),'mm; quinto posterior z',round(z[0]+L/5,1),'; tercio posterior z',round(z[0]+L/3,1))
def plano(a,b,hacia):
    """distancia con signo al plano que contiene el eje x y pasa por a y b (z,y); negativa del lado de «hacia»"""
    a,b,h=map(np.array,(a,b,hacia));t=(b-a)/np.linalg.norm(b-a);n=np.array([-t[1],t[0]]);n=n*(1 if (h-a)@n<0 else -1);return (G.Z-a[0])*n[0]+(G.Y-a[1])*n[1]
ro=plano((28.8,1629.3),(31.2,1626.7),(20,1627));ro=np.maximum.reduce([ro,G.Y-1631.5,10-G.Z]);ge=plano((26.6,1641.2),(30.4,1648.6),(38,1635));ge=np.maximum(ge,15-G.Z);es=plano((-23.6,1634.4),(-28.4,1641.8),(-38,1628));es=np.maximum(es,G.Z);ist=plano((-13.0,1640.6),(-16.6,1648.2),(-25,1640))
D={'rostro':ro,'rodilla':np.maximum(ge,-ro),'tronco':np.maximum.reduce([-ge,-ist,1634-G.Y]),'istmo':np.maximum(ist,-es),'esplenio':es}
gr=np.gradient(ni.gaussian_filter(c,1.),G.h);NN={}
def norm(V,I):
    N=normales(V,I);M=np.stack([G.en(g,V) for g in gr],1);M/=np.linalg.norm(M,axis=1)[:,None]+1e-9;q=(np.abs(G.en(c,V))<.22)&((M*N).sum(1)>.3);return np.where(q[:,None],M,N)
for k,m in (('rostro',700),('rodilla',2300),('tronco',3200),('istmo',1300),('esplenio',2600)):
    id='cal_'+k;pon(id,*G.malla(np.maximum(c,D[k]-.16),m,sm=0,it=2),False);NN[id]=norm(*PZ[id])
guarda('p_cal');PZ.clear()
# ── fórnix derecho: el del atlas (n2979), con el cuerpo unido por arriba al calloso y al septum, y la punta de la fimbria pegada al hipocampo
G=Rej((-34,1604,-33),(.3,1645,17),.3);g=G.sdf('n2979',sm=.7);W=G.ondula(.25,7,3);C=ni.map_coordinates(c,np.stack([((q-o)/.4-.5) for q,o in zip((G.X,G.Y,G.Z),(-27,1604,-52))]),order=1,mode='nearest')
Q,r=curva([(-1.5,1632.6,8.5,1.0),(-1.6,1635.6,4,1.35),(-1.7,1637.3,-2,1.6),(-1.9,1638.2,-8,1.75),(-2.4,1638.4,-13,1.9),(-3.4,1636.4,-18,1.8),(-5.2,1633.6,-21.5,1.2)],80);X0=G.X,G.Y,G.Z;G.X,G.Y,G.Z=W;t=G.tubo(Q,r.ravel(),ov=(1.1,1.25,1.));G.X,G.Y,G.Z=X0
k=1.4;h=np.clip(.5+.5*(g-t)/k,0,1);u=g*(1-h)+t*h-k*h*(1-h);u=np.maximum.reduce([u,-C-.15,.08-G.sdf('n2984',sm=.6),.08-G.sdf('n2994',sm=.6),G.X+.02]);u=np.minimum(u,np.maximum(g,G.X+.02))
hc=G.sdf('n2963',sm=.6);u=np.where(G.X<-21,umax(u,hc-1.1,.6),u)
pon('fornix',*G.malla(u,2600,sm=.8));print('distancia fórnix–calloso',round(float(C[u<0].min()),2),'mm; volumen en contacto',round(((C<.2)&(u<0)).sum()*G.h**3,1),'mm³');guarda('p_fornix')
np.savez(T+'trab/n_cal.npz',**NN)
