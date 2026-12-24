# D6 · Cerebelo, paso 3: mallas. Uso: cerebelo.py lob | blanca | dentro   (antes: cbl_campo.py y cbl_arbol.py)
# lob: lóbulos (corteza) cortados del contorno del atlas, huecos por dentro donde entra el árbol blanco · blanca: centro medular con sus láminas · dentro: pedúnculos y núcleos
from base_campos import *
paso=sys.argv[1];z1=np.load(T+'trab/cb1.npz');z2=np.load(T+'trab/cb2.npz');ga=ni.gaussian_filter;h=float(z1['h']);o=z1['o']
def rej(o,h,n):
    G=object.__new__(Rej);G.o=np.array(o,float);G.h=h;G.n=tuple(n);return G
def coords(G): g=np.meshgrid(*[G.o[k]+(np.arange(G.n[k])+.5)*G.h for k in range(3)],indexing='ij');G.X,G.Y,G.Z=[a.astype(np.float32) for a in g]
def vermis(z1,z2,o,h):
    # ancho del vermis: el del atlas en la superficie de cada lobulillo, con paredes parasagitales continuas (el del atlas se ahueca hacia dentro)
    X=o[0]+(np.arange(z1['cb'].shape[0])+.5)*h;b=(np.abs(z1['ve']-1.2-z1['he'])<.4)&(np.abs(z1['cb'])<.8);A=np.zeros(z1['cb'].shape[1:]);w=[np.clip(np.median(-np.broadcast_to(X[:,None,None],b.shape)[b&(z1['cla']==k)]) if (b&(z1['cla']==k)).sum()>30 else 6,4.,10.) for k in range(9)];print('semianchura del vermis por lobulillo',np.round(w,1))
    A=ga(np.array(w)[z1['cla'][-4]],4.);np.save(T+'trab/vermis.npy',A);return -X[:,None,None]<A[None]
if paso=='lob':
    cor=z2['cor'];bla=z2['bla'];cla=z1['cla'];floc=z1['floc'];ver=vermis(z1,z2,o,h);solape=.16
    hu=z2['hu'];do=z2['do'];sol=np.minimum.reduce([cor,bla,hu]);ins=np.minimum(z1['cb'],hu)<0;l_,_n=ni.label(~ins);ins|=l_!=l_[0,-1,-1];dd=ni.distance_transform_edt(ins)*h;sol=np.where((dd>1.1)&((z1['lin']>.22)|(dd>5.5)),-.5,sol);sol=np.where(cla<=1,np.maximum(z1['cb']+.02,.12-z1['lin']),sol)  # vermis: piezas macizas (su blanco va dentro); la língula y el central, sin folias labradas
    base=np.maximum.reduce([cor]+[-z2[k]-.05 for k in('pcm','pci','pcs')]+[.12-floc,.05-z1['v4']]);parte=np.where(cla<=2,0,np.where(cla<=7,1,2))
    bv=np.maximum.reduce([sol]+[-z2[k]-.05 for k in('pcm','pci','pcs')]+[.05-z1['v4']])
    for id,p,v,m in (('ant_vermis',0,1,9000),('post_vermis',1,1,14000),('nodulo',2,1,2200),('ant',0,0,14000),('post',1,0,42000)):
        s=(parte==p)&(ver==bool(v))
        if p==1 and not v: s|=(parte==2)&~ver  # lo que rodea al flóculo
        g=np.maximum(bv if v else base,(.5-ga(s.astype(np.float32),1.1))*1.6*1.2-solape)
        if v: g=np.concatenate([g,g[::-1]],0)
        G=rej(o,h,g.shape);V,I=G.malla(g,m,sm=.45,it=1,uno=None,minv=.02 if not v else .5);pon('cbl_'+id,V,I,not v)
    z=np.load(T+'trab/p_lob_v1.npz');pon('cbl_floculo',z['cbl_floculo_d|V'],z['cbl_floculo_d|I']);guarda('p_lob');sys.exit()
if paso=='blanca':
    b=z2['bla'];b=np.maximum.reduce([b]+[-z2[k]-.07 for k in('pcm','pci','pcs')]+[.1-z1['v4'],-z1['pon']-.05]);z=np.load(T+'trab/cb3.npz')
    G=rej(o,h,b.shape);V,I=G.malla(b,40000,sm=.45,it=1,uno=True);V[:,0]=np.minimum(V[:,0],-.02);pon('cbl_sustancia_blanca',V,I);guarda('p_bla');sys.exit()
# ── dentro
G=Rej((-37,1560,-62),(.5,1609,-7),.25);Q=np.stack([(q-a)/h-.5 for q,a in zip((np.minimum(G.X,-1e-3),G.Y,G.Z),o)]);de=lambda a:ni.map_coordinates(a,Q,order=1,mode='nearest').astype(np.float32)
cb=de(z1['cb']);v4=de(z1['v4']);pcm,pci,pcs,pon_=de(z2['pcm']),de(z2['pci']),de(z2['pcs']),de(z1['pon']);W=G.ondula(.7,9,8)
# núcleos. El dentado es una lámina plegada en forma de bolsa que rodea el extremo del pedúnculo superior y se abre hacia delante y adentro (hilio)
c=np.array([-15.2,1584.5,-37.6]);a=np.radians(31);dx,dy,dz=G.X-c[0],G.Y-c[1],G.Z-c[2];u=np.cos(a)*dx+np.sin(a)*dy;v=-np.sin(a)*dx+np.cos(a)*dy;w=dz
ru,rv,rw=6.6,3.5,7.6;n1=np.sqrt((u/ru)**2+(v/rv)**2+(w/rw)**2)+1e-6;n2=np.sqrt((u/ru**2)**2+(v/rv**2)**2+(w/rw**2)**2)+1e-6;d=umax(n1*(n1-1)/n2,1.15-cb,1.2)
ph=np.arctan2((v+1.9)/rv,u/ru);s1=ga(np.random.default_rng(2).normal(size=G.n),9);s1/=s1.std();s2=ga(np.random.default_rng(3).normal(size=G.n),7);s2/=s2.std()
arg=15*ph+.65*s1+.35*w;A=.62*(1+.18*s2)*np.clip((rw+.8-np.abs(w))/3.2,.25,1);pl=A*np.sin(arg)+.22*np.sin(.95*w+2.2*ph+s2)
q=ga(d-pl,.5);gq=np.sqrt(sum(x*x for x in np.gradient(q,G.h)));den=np.abs(q)/np.clip(gq,.9,2.4)-.46      # lámina algo más gruesa: sin agujeros
hil=np.stack([u/ru,v/rv,w/rw])/n1;hh=np.array([.62,.1,.78]);hh/=np.linalg.norm(hh);co=np.tensordot(hh,hil,1);den=np.maximum(den,(co-np.cos(np.radians(40)))*6+.25*s1)
NU={'emboliforme':G.cuerpo([((-8.6,1589.4,-34.2),(1.3,1.35,1.7),(10,0,20)),((-8.5,1589.3,-37.0),(1.25,1.5,2.4),(5,8,25)),((-9.4,1588.7,-40.4),(.95,1.1,2.3),(-5,15,25))],1.0,W),
'globoso':G.cuerpo([((-6.0,1588.3,-35.6),(.95,1.0,1.2)),((-5.9,1588.0,-38.4),(1.05,1.15,1.35),(0,0,25)),((-6.7,1587.4,-41.0),(.85,.8,1.15),(0,20,0))],.75,W),
'fastigio':G.cuerpo([((-2.5,1588.2,-37.2),(1.35,1.15,1.7),(-15,0,10)),((-2.4,1587.9,-40.2),(1.2,1.25,2.0),(-5,0,0)),((-3.3,1587.6,-39.0),(1.0,.95,1.5))],1.,W)}
# pedúnculo superior: nace del hilio del dentado (el del atlas llenaba su interior) y conserva su grosor hasta entrar en el mesencéfalo
corta=np.where(G.Z<-30,np.minimum(1.3-d,(np.cos(np.radians(33))-co)*6+.2*s1),-9);pcs=np.maximum(pcs,ga(corta,1.5));pcs=ga(np.maximum(pcs,.22-den),.7)
R=reparte({'pcs':pcs,'pcm':np.maximum(pcm,.2-den),'pci':np.maximum(pci,.2-den)},-.1);pcs,pcm,pci=[R[k] for k in('pcs','pcm','pci')]
den=np.maximum.reduce([den,.4-cb,.25-v4]);R=reparte(NU,.3)
for k in R: R[k]=umax(R[k],np.maximum.reduce([.3-cb,.25-v4,.18-pcs,.25-pcm,.25-pci,.3+G.X]),.25)
R['emboliforme']=umax(R['emboliforme'],.2-den,.5)
pon('cbl_pedunculo_superior',*G.malla(pcs,1700,sm=1.));pon('cbl_pedunculo_medio',*G.malla(pcm,3000,sm=2.,it=5));pon('cbl_pedunculo_inferior',*G.malla(pci,1300,sm=1.))
for k,q in(('medio',np.maximum(pcm,-pon_)),('superior',np.maximum(pcs,-pon_)),('inferior',np.maximum(pci,-de(z1['bul'])))): print('  ',k,'fuera del tronco',round((q<0).sum()*G.h**3),'mm³')
for k in R: pon('cbl_nucleo_'+k,*G.malla(R[k],{'emboliforme':520,'globoso':520,'fastigio':420}[k]))
k=tuple(slice(int((p-o_)/G.h),int((q-o_)/G.h)) for p,q,o_ in zip((-25,1577,-48),(-5,1593,-27),G.o));den2=ni.zoom(den[k],1.6,order=1,grid_mode=True,mode='nearest')
F=object.__new__(Rej);F.o=G.o+np.array([s.start for s in k])*G.h;F.h=G.h/1.6;F.n=den2.shape;l,n=ni.label(den2>=0);t=np.bincount(l.ravel());den2=np.where((l>0)&(t[l]<800),-.1,den2);pon('cbl_nucleo_dentado',*F.malla(ga(den2,.8),8000,sm=.7,it=4))
np.savez(T+'trab/cb3.npz',den=den.astype('f4'));guarda('p_cbl')
