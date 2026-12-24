# D6 · Cerebelo: lóbulos cortados de la malla real (cbl), sustancia blanca, pedúnculos medio e inferior y los cuatro núcleos. El pedúnculo superior ya existe (n3295/n3377).
from base_campos import *
paso=sys.argv[1] if len(sys.argv)>1 else 'todo'
# ── 1. lóbulos: cada punto de la malla real toma el lobulillo del atlas al que pertenece
LO={'ant_vermis':'n3300 n3307 n3306','ant_d':'n3374 n3384','ant_i':'n3290 n3309','post_vermis':'n3305 n3303 n3292 n3296 n3291','post_d':'n3378 n3376 n3380 n3381 n3383 n3375','post_i':'n3297 n3294 n3301 n3302 n3308 n3293','nodulo':'n3299','floculo_d':'n3382','floculo_i':'n3304'}
if paso in('lob','todo'):
    G=Rej((-51,1558.5,-82),(51,1615,-7),.42);C=solido(*lee('encefalo')['cbl'],G.o,G.h,G.n);cb=ni.gaussian_filter(.5-C,1.5);D={}
    for k,ids in LO.items():
        d=None
        for i in ids.split():
            q=G.sdf(suelda(*lee('m2_nervioso_central')[i]),sm=.6);d=q if d is None else np.minimum(d,q)
        D[k]=d-(1.2 if 'vermis' in k or k=='nodulo' else 0)  # el vermis manda en la línea media, donde los lobulillos del atlas se solapan
    D=reparte(D,.16);meta={'ant_vermis':3400,'ant_d':6600,'ant_i':6600,'post_vermis':4600,'post_d':19000,'post_i':19000,'nodulo':700,'floculo_d':1500,'floculo_i':1500}
    for k in LO:
        g=np.maximum(cb,np.clip(ni.gaussian_filter(D[k],.8)*1.2,-1,1));V,I=G.malla(g,meta[k],sm=0,it=1,uno=None,minv=.03);pon('cbl_'+k,V,I,False)
    guarda('p_lob');PZ.clear()
    if paso=='lob': sys.exit()
# ── 2. lado derecho por dentro
G=Rej((-37,1562,-62),(.5,1600,-8),.25);e=lee('encefalo');S=G.sdf
C=solido(*e['cbl'],G.o,G.h,G.n);cb=G.dist(C,1.);pon_=np.minimum(S('n3034'),99);bul=S('n3418');v4=S('n3036');pcs=S('n3377');pfl=S('n3379')
W=G.ondula(.7,9,8)
# pedúnculo medio: de la cara lateral y posterior del puente al centro medular del hemisferio, entre el lóbulo anterior (arriba) y el flóculo (abajo)
pcm=G.cuerpo([((-19.7,1587.5,-16.6),(3.7,4.1,5.0),(0,-4,-4)),((-19.4,1587.2,-22),(4.8,5.0,5.5),(0,-12,-6)),((-20.8,1586.0,-28),(4.6,4.4,5.5),(8,-15,10)),((-22.8,1584.8,-34),(4.4,3.2,6),(6,-15,12)),((-24.5,1583.6,-40),(3.6,2.0,5),(4,-12,12))],3.5,W)
Q,r=curva([(-10.1,1564.0,-23.4,1.3),(-11.4,1568.5,-22.3,2.0),(-12.7,1573,-21.0,2.5),(-14.0,1577.5,-21.6,2.6),(-14.2,1581.6,-25.2,2.5),(-14.4,1585.2,-28.2,2.3),(-15.4,1587.2,-30.4,1.7)],80)
X0=G.X,G.Y,G.Z;G.X,G.Y,G.Z=[a*.35+b*.65 for a,b in zip(X0,W)];pci=G.tubo(Q,r.ravel());G.X,G.Y,G.Z=X0
# núcleos. El dentado es una lámina plegada en forma de bolsa que rodea el extremo del pedúnculo superior y se abre hacia delante y adentro (hilio)
c=np.array([-15.2,1584.5,-37.6]);a=np.radians(31);dx,dy,dz=G.X-c[0],G.Y-c[1],G.Z-c[2];u=np.cos(a)*dx+np.sin(a)*dy;v=-np.sin(a)*dx+np.cos(a)*dy;w=dz
ru,rv,rw=6.6,3.5,7.6;n1=np.sqrt((u/ru)**2+(v/rv)**2+(w/rw)**2)+1e-6;n2=np.sqrt((u/ru**2)**2+(v/rv**2)**2+(w/rw**2)**2)+1e-6;d=umax(n1*(n1-1)/n2,1.15-cb,1.2)  # la bolsa se amolda al hueco que dejan los lobulillos
ph=np.arctan2((v+1.9)/rv,u/ru);s1=ni.gaussian_filter(np.random.default_rng(2).normal(size=G.n),9);s1/=s1.std();s2=ni.gaussian_filter(np.random.default_rng(3).normal(size=G.n),7);s2/=s2.std()
arg=15*ph+.65*s1+.35*w;A=.62*(1+.18*s2)*np.clip((rw+.8-np.abs(w))/3.2,.25,1);pl=A*np.sin(arg)+.22*np.sin(.95*w+2.2*ph+s2)
q=ni.gaussian_filter(d-pl,.5);gq=np.sqrt(sum(x*x for x in np.gradient(q,G.h)));den=np.abs(q)/np.clip(gq,.9,3.2)-.38
hil=np.stack([u/ru,v/rv,w/rw])/n1;h=np.array([.62,.1,.78]);h/=np.linalg.norm(h);co=np.tensordot(h,hil,1);den=np.maximum(den,(co-np.cos(np.radians(40)))*6+.25*s1)
NU={'emboliforme':G.cuerpo([((-8.6,1589.4,-34.2),(1.3,1.35,1.7),(10,0,20)),((-8.5,1589.3,-37.0),(1.25,1.5,2.4),(5,8,25)),((-9.4,1588.7,-40.4),(.95,1.1,2.3),(-5,15,25))],1.0,W),
'globoso':G.cuerpo([((-6.0,1588.3,-35.6),(.95,1.0,1.2)),((-5.9,1588.0,-38.4),(1.05,1.15,1.35),(0,0,25)),((-6.7,1587.4,-41.0),(.85,.8,1.15),(0,20,0))],.75,W),
'fastigio':G.cuerpo([((-2.5,1588.2,-37.2),(1.35,1.15,1.7),(-15,0,10)),((-2.4,1587.9,-40.2),(1.2,1.25,2.0),(-5,0,0)),((-3.3,1587.6,-39.0),(1.0,.95,1.5))],1.,W)}
# pedúnculo superior del atlas, recortado para que nazca del hilio del dentado (el original n3377 llena su interior)
pcs2=np.maximum(pcs,np.minimum(1.3-d,(np.cos(np.radians(33))-co)*6+.2*s1));pcs2=ni.gaussian_filter(np.maximum(pcs2,.22-den),.8)
fuera=np.maximum.reduce([.3-cb,.25-v4,.18-pcs2,.2-pfl])
sin_pcs=np.maximum.reduce([.3-cb,.25-v4,.2-pfl])
R=reparte({'pcm':umax(umax(umax(pcm,G.Z+18.6,1.5),sin_pcs,1.6),.12-pon_,.35),'pci':np.maximum(pci,np.maximum.reduce([.2-cb,.18-v4,.18-pcs2,.2-pfl]))},.24);pcm,pci=R['pcm'],R['pci']
den=np.maximum(den,np.maximum.reduce([sin_pcs,.2-pcm,.2-pci]));pcs2=np.maximum.reduce([pcs2,.2-pcm,.2-pci,.12-cb]);R=reparte(NU,.3);
for k in R: R[k]=umax(R[k],np.maximum.reduce([fuera,.25-pcm,.25-pci,.3+G.X]),.25)
R['emboliforme']=umax(R['emboliforme'],.2-den,.5)
pon('cbl_pedunculo_superior',*G.malla(pcs2,2200));pon('cbl_pedunculo_medio',*G.malla(pcm,1500,sm=1.3,it=4));pon('cbl_pedunculo_inferior',*G.malla(pci,1100))
for k in R: pon('cbl_nucleo_'+k,*G.malla(R[k],{'emboliforme':520,'globoso':520,'fastigio':420}[k]))
# dentado en rejilla fina
np.savez_compressed(T+'trab/dent',o=G.o,h=G.h,den=den.astype('f4'));k=tuple(slice(int((p-o)/G.h),int((q-o)/G.h)) for p,q,o in zip((-25,1577,-48),(-5,1593,-27),G.o));den2=ni.zoom(den[k],1.6,order=1,grid_mode=True,mode='nearest')
F=object.__new__(Rej);F.o=G.o+np.array([s.start for s in k])*G.h;F.h=G.h/1.6;F.n=den2.shape;den2=ni.gaussian_filter(den2,.6);pon('cbl_nucleo_dentado',*F.malla(den2,6200,sm=.7,it=2))
# sustancia blanca (centro medular): lo que queda entre los lobulillos, sin los pedúnculos; los núcleos van dentro
bl=G.cuerpo([((-16,1585.5,-39),(15,7.5,13),(0,0,14)),((-1,1589.3,-41),(10,2.6,6)),((-23,1584,-46),(10,5,12),(0,0,10)),((-10,1587,-50),(11,4.5,8))],4)
bl=np.minimum(bl,np.minimum.reduce([R[k] for k in R]+[den])-.6)
bl=np.maximum.reduce([umax(bl,.12-cb,.2),.1-v4,.12-pcm,.12-pci,.12-pcs2,.15-pfl,.3-pon_,G.X+.04,G.Z+25.5]);pon('cbl_sustancia_blanca',*G.malla(bl+.02,3000,sm=1.,it=2))
guarda('p_cbl')
