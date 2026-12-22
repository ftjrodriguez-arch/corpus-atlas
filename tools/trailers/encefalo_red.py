# Piezas que completan modelos/encefalo.glb, calculadas sobre él (rejilla de 0,6 mm):
#  · cap_d/i: cápsula interna y corona radiada, el hueco del atlas entre tálamo y caudado por un lado y lenticular por otro (Prometheus, PDF p0440-0442). bla_d/i: sustancia blanca del opérculo y del
#    lóbulo temporal; gri_d/i: corteza de la ínsula y cara interna de los opérculos, separadas por el surco lateral. ESQUEMA: grosor de corteza fijo (3 mm).
#  · r2270…: ramas corticales posadas en la corteza (mismo recorrido que n2270…).
#  · wil: tramos que faltaban en el círculo arterial: de la carótida interna a la cerebral anterior, a los dos lados, y comunicante anterior continua (Snell, PDF p1187).
# Uso: node vuelca.js trailers/modelos/encefalo.glb <base>; python encefalo_red.py <base> <salida sin extensión> [volcado de cerebro.glb]; node empaqueta.js trailers/modelos/encefalo_red.glb <salida>
import sys,os,numpy as np;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from fusion import *;from corazon_red import lee,Pz,curva,guarda,nr
D=lee(sys.argv[1]);H=.0006;SAL=[]
def pon(id,P,N,I,**at): SAL.append((id,P,N,I,at));print(id,len(P),len(I),np.round(P.min(0),4),np.round(P.max(0),4))
o=np.array([-.078,1.560,-.105]);n=(130,240,300)
sol=lambda *k:np.maximum.reduce([solido(*D[i],o,H,n) for i in k])>.5
hem=sol('hem_d');wm=sol('wm_d');med=sol('n2994','n2968');len_=sol('n2970','n2972');ven=sol('n2984','n3000');cc=sol('n2976','n2979');inf=sol('n2963','n2965','n2992','n2996');tro=sol('n3022')
T=hem|wm|med|len_|ven|cc|inf|tro;d=lambda M:ni.distance_transform_edt(~M)*H
def cierra(M,r): return ni.distance_transform_edt(~(d(M)>r))*H>r   # cierre con bola de radio r
env=cierra(T,.012);hondo=ni.distance_transform_edt(env)*H;G=[o[i]+(np.arange(n[i])+.5)*H for i in range(3)];X,Y,Z=np.meshgrid(*G,indexing='ij')
V=env&~T
# cápsula: entre lo medial (tálamo, caudado) y el lenticular; por abajo llega al tracto óptico
dm,dl=d(med),d(len_);cap=V&(X<-.007)&(dm+dl<.0165)&(Y>1.612)&(hondo>.006);cap|=V&(X<-.012)&(dm<.007)&(Y>1.630)&(d(wm)<.006)&(hondo>.008)&(X>-.032)
lat=V&~cap&(hondo>.0065)&(X<-.024);ins=d((wm|len_|cap)&(X>-.0405)&(Y>1.606)&(Y<1.650)&(d(len_)<.0125));dh=d(hem&(d(len_)>.016))
gri=lat&((ins<.003)|((ins>.0042)&(ins<.0072)))|(V&(hondo>.0065)&(X<-.024)&False);bla=lat&(ins>=.0072)
def nsol(v,q,t):
    # normales sin costuras: los vértices que coincidían comparten caras
    u,i=np.unique(np.round(q*2e5).astype(int),axis=0,return_inverse=True);i=i.ravel();p=np.unique(i,return_index=True)[1];return normales(v,p[i][t])[p[i]]
def malla(M,meta,s=.8):
    M=ni.binary_opening(M,iterations=1);e,k=ni.label(M);c=np.bincount(e.ravel());c[0]=0;M=np.isin(e,np.flatnonzero(c>400));v,t=red(ni.gaussian_filter(M.astype(np.float32),s),o,H,.45);v=suave(v,t,2);v,t=decima(v,t,meta);v=v-normales(v,t)*.0006;return v,normales(v,t),t   # 0,6 mm hacia dentro: la tapa del corte es la cara trasera de cada pieza y no puede coincidir con la pared de la vecina
if '--ver' in sys.argv:
    L=np.zeros(n,np.int8);L[hem]=1;L[wm]=7;L[med]=4;L[len_]=9;L[ven]=6;L[cc]=8;L[inf]=5;L[tro]=12;L[cap]=10;L[bla]=11;L[gri]=2;np.save(sys.argv[2]+'_lab.npy',L)
for k,M,m in(('cap',cap,9000),('bla',bla,16000),('gri',gri,26000)):
    v,N,t=malla(M,m);pon(k+'_d',v,N,t);pon(k+'_i',v*[-1,1,1],N*[-1,1,1],t[:,::-1].copy())
z=Pz();ex=lambda P,c,r:P[np.linalg.norm(P-c,axis=1)<r].mean(0)
for s in(-1,1):
    ca,aa=('n2312','n2715') if s<0 else('n2313','n2717');P,Q=D[ca][0],D[aa][0];c0=np.array([s*.0105,1.6032,.0218]);a0=np.array([s*.0116,1.6061,.0224])
    c1=P[(np.linalg.norm(P-c0,axis=1)>.0018)&(np.linalg.norm(P-c0,axis=1)<.0045)].mean(0);a1=Q[(np.linalg.norm(Q-a0,axis=1)>.0018)&(np.linalg.norm(Q-a0,axis=1)<.0045)].mean(0)
    z.tubo(curva([c1,c0,(c0+a0)/2+nr((c0-c1)+(a0-a1))*.0009,a0,a1],22),np.full(22,.00152),0,12)
a,b=D['n2715'][0],D['n2717'][0];a=ex(a,np.array([-.004,1.6192,.0301]),.0022);b=ex(b,np.array([.004,1.6192,.0301]),.0022);z.tubo(curva([a,(a+b)/2+[0,.0002,.0004],b],14),np.full(14,.00092),0,12)
P,N,I,S=z.sale();pon('wil',P,N,I)
# ramas corticales de la cerebral media, anterior y posterior: el atlas las deja despegadas de esta corteza (hasta 6 mm) o hundidas; se posan en la envoltura del hemisferio (surcos de menos de 6 mm
# tapados), como van en el espacio subaracnoideo. No cambia su recorrido: solo la hondura. Los tramos hondos (ínsula, cisternas) se quedan donde estaban
from scipy.spatial import cKDTree
RAM='2271 2272 2273 2270 2276 2277 2274 2275 2284 2289 2285 2290 2286 2291 2287 2292 2288 2293 2294 2301 2295 2302 2296 2303 2297 2304 2298 2305 2299 2306 2300 2307 2308 2310 2325 2326 2327 2328 2330 2332'.split()
E3=cierra(hem|wm,.0032);sd=(ni.distance_transform_edt(~E3)-ni.distance_transform_edt(E3)+(E3-.5))*H;sd=ni.gaussian_filter(sd,1.2);gr=np.stack(np.gradient(ni.gaussian_filter(sd,2.),H),-1)
en=lambda F,P:ni.map_coordinates(F,((P-o)/H-.5).T,order=1,mode='nearest')
for sg in(1,-1):
    L=[(k,D['n'+k][0]*[sg,1,1],D['n'+k][1]) for k in RAM if (D['n'+k][0][:,0].mean()<0)==(sg>0)];P=np.concatenate([q for _,q,_ in L]);K=cKDTree(P)
    C=np.array([P[i].mean(0) for i in K.query_ball_point(P,.0016)]);r=np.linalg.norm(P-C,axis=1);r=np.array([np.median(r[i]) for i in K.query_ball_point(P,.0016)])
    s0=en(sd,C);g=nr(np.stack([en(gr[...,q],C) for q in range(3)],-1));w=np.clip((s0+.008)/.004,0,1)*np.clip((.012-s0)/.004,0,1);d=g*((r*.45-s0)*w)[:,None]
    for _ in range(3): d=np.array([d[i].mean(0) for i in K.query_ball_point(P,.0022)])
    Q=P+d;a=0;print('ramas',sg,'hueco antes/después mm (p50,p95)',np.round(np.percentile(np.abs(s0),[50,95])*1000,2),np.round(np.percentile(np.abs(en(sd,C+d)),[50,95])*1000,2))
    for k,q,t in L: v=Q[a:a+len(q)]*[sg,1,1];a+=len(q);pon('r'+k,v,nsol(v,q,t),t)
# núcleo ventral lateral del tálamo derecho y núcleos dentados, copiados de modelos/cerebro.glb (microtráiler del cerebelo)
if len(sys.argv)>3 and sys.argv[3][:2]!='--':
    C=lee(sys.argv[3])
    for k in('k15','k45','k46'): P,I=C[k];pon(k,P,normales(P,I),I)
guarda(sys.argv[2],SAL)
