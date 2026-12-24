# Primera mitad de la reconstrucción del corazón de «Disecar» (Python con numpy, scipy y trimesh; la segunda es corazon.py, en Blender). Entrada: volcados de las mallas del atlas.
#   python tools/disecar/corazon_partes.py <t>/c1 <t>/c2 <t>/c3 <t>/partes
# Deja valvas y cuerdas con su posición cerrada (_b), venas separadas y apoyadas en el epicardio, y los vasos como tubos para que Blender los una.
import sys,os;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from corazon_valvas import *
from corazon_vasos import *
A1,A2,A3,SAL=sys.argv[1:5];C1=lee(A1);C2=lee(A2);C3=lee(A3);G=lambda k,D=C1:suelda(D[k]['POSITION'],D[k]['I'])
S={}   # id → dict(P,I,b)
def pon(id,P,I,**x): S[id]=dict(P=P,I=I,**x);print(id,len(P),len(I),'vol mL %.2f'%(vol(P,I)*1e6),'bordes',len(bordes(I)[0]))
mm=lambda *p:np.array(p)*1e-3
# ── válvulas auriculoventriculares y cuerdas
cen=lambda k:C1[k]['POSITION'].mean(0)
AV={}
for v,ve,at,cm,nn in [('xMVa','n2079','n2077',[(-137,40),(40,223)],['mit_ant','mit_post']),('xTVa','n2076','n2072',[(-137,-13),(-13,107),(107,223)],['tri_ant','tri_inf','tri_sep'])]:
    AV[v]=V=Valvula(C1[v]['POSITION'],C1[v]['I'],cen(v),nr(cen(ve)-cen(at)),cm,nn,une=(215,223,247,.0085) if v=='xTVa' else None)
    for q,n in enumerate(nn): a,b,T=V.pieza(q);pon(n,a,T,b=b)
for ids,D,vs,pp in [(['ch_ma2','ch_mp2'],C3,['mit_ant','mit_post'],['xLVpa','n2078']),(['ch_tri_ant','ch_tri_inf','ch_tri_sep'],C2,['tri_ant','tri_inf','tri_sep'],['n2073','n2074','n2075'])]:
    V0=np.concatenate([S[k]['P'] for k in vs]);V1=np.concatenate([S[k]['b'] for k in vs]);PA=np.concatenate([C1[k]['POSITION'] for k in pp])
    for k in ids:
        P,I=D[k]['POSITION'],D[k]['I'];P,I=suelda(P,I);b,W=cuerdas(P,V0,V1,PA);pon(k,P,I,b=b)
# ── arterias
print('aorta');rao=une(G('rz_ao',C3),G('n2202'));sj=json.load(open('data/corazon.json',encoding='utf8'))['verif']['sigmoideas'];ca,ea=np.array(sj['ao']['C']),nr(np.array(sj['ao']['eje']));cp,ep=np.array(sj['pu']['C']),nr(np.array(sj['pu']['eje']))
def raiz(P,c,e):  # centro del borde inferior de la raíz
    h=(P-c)@e;return P[h<h.min()+.0025].mean(0)
b0=raiz(G('rz_ao',C3)[0],ca,ea)+ea*.0006
L_as=loft(rao,[b0,b0+ea*.012,mm(10.2,1323,21.3),mm(5.2,1336,20.9),mm(5.3,1350.8,19.)],34,M=64,rmax=.0195,sl=2.6,sa=1.);t_ao=.0014
L_to=loft(G('n2145'),[mm(23.7,1351.9,-33.9),mm(24,1330,-40),mm(16,1280,-34),mm(9,1240,-24),mm(7,1207,-20)],60,rmax=.014);
rama=lambda k,pre,n=30,r=.009:loft(G(k),pre,n,M=32,rmax=r,sl=2.)
b_=lambda k,j:(lambda P,I:[P[l].mean(0) for l in bordes(I)[0]][j])(*G(k))
def linea(k,n=12):
    """línea central de un tubo de anillos regulares (8 lados), de un borde al otro"""
    P,I=G(k);V=[set() for _ in P]
    for a,b,c in I: V[a]|={b,c};V[b]|={a,c};V[c]|={a,b}
    fr=set(bordes(I)[0][0]);vis=set(fr);o=[]
    while fr: o.append(P[list(fr)].mean(0));nx=set().union(*[V[i] for i in fr])-vis;vis|=nx;fr=nx
    return np.array(o)
def desde(k,p):
    l=linea(k);return l if np.linalg.norm(l[0]-p)<np.linalg.norm(l[-1]-p) else l[::-1]
def tubo_reg(k,ini,pre=[],n=40,M=32,hasta=None):
    """tubo de 8 lados del atlas: su línea y su radio, con sección redonda; pre = puntos (p,radio) que lo enlazan con el tronco"""
    P,_=G(k);l=desde(k,ini);kd=np.array([np.sort(np.linalg.norm(P-c,axis=1))[:8].mean() for c in l])
    C=np.concatenate([np.array([p for p,_ in pre]).reshape(-1,3),l]);r=np.concatenate([[x for _,x in pre],kd]);D=eje_(C,n);a=np.concatenate([[0],np.cumsum(np.linalg.norm(np.diff(C,axis=0),axis=1))]);z=np.array([a[np.argmin(np.linalg.norm(C-p,axis=1))] for p in D]);s=np.linspace(0,1,n)
    D=gf(D,1.2,axis=0,mode='nearest');rr=gf(np.interp(s*a[-1],a,r),1.5,mode='nearest');T,U,W=marcos(D);an=np.arange(M)*2*np.pi/M;L=dict(C=D,T=T,d=np.cos(an)[None,:,None]*U[:,None]+np.sin(an)[None,:,None]*W[:,None],r=np.repeat(rr[:,None],M,1))
    if hasta is not None: L=recorta(L,0,frac(L,hasta))
    print('  ',k,'radio mm',np.round(rr[[0,n//2,-1]]*1e3,1),'largo',round(a[-1]*1e3));return L
bq=G('n2134');cc=sorted(comps(*bq),key=lambda c:-len(c))
L_bc=loft(bq,[mm(9.5,1377,11.5),mm(8,1381.9,11.9),mm(1.6,1398.5,13.1),mm(-4,1405.5,14.2),mm(-9.5,1410,15.4)],26,M=32,rmax=.0085,recen=2,sl=2)
i0=np.clip(L_bc['r'],None,.0066);L_bc['r']=i0
L_cd=tubo_reg('n2135',mm(-14.8,1412.6,16.2),[(mm(-3,1404,14),.0033),(mm(-10.5,1410,15.6),.0044)],hasta=mm(-20,1436,11.5))
L_sd=tubo_reg('n2136',mm(-14.8,1412.6,16.2),[(mm(-3,1404,14),.0031),(mm(-9,1409.5,15.2),.0038)],hasta=mm(-50,1420,2))
L_ci=tubo_reg('n2138',mm(16.6,1395.8,3.3),[(mm(20.5,1372,4.),.0048),(mm(19,1384,3.8),.0042)],hasta=mm(18.5,1436,4))
L_si=tubo_reg('n2139',mm(23.1,1389,-5.3),[(mm(24.5,1370,-9),.0048),(mm(24.3,1380,-7.5),.0043)],hasta=mm(52,1421,0))
arco_=tapa(*G('n2137'));na=normales(*arco_)
n_=len(L_as['r']);L_as['r']=L_as['r']-.0006*np.clip((np.arange(n_)-(n_-13))/12,0,1)[:,None]  # se afina hacia el arco: sin escalón en la unión
for k,L in dict(as_=L_as,to=L_to,bc=L_bc,cd=L_cd,sd=L_sd,ci=L_ci,si=L_si).items():
    t=t_ao if k in('as_','to') else .0011;e={'as_':(0,.002),'to':(.003,0)}.get(k,(0,0));pon('E_'+k,*macizo(L,0,e));e={'as_':(.004,.001),'to':(.005,.004),'bc':(0,0),'cd':(0,.004),'sd':(0,.004),'ci':(0,.004),'si':(0,.004)}[k];pon('L_'+k,*macizo(L,-t,e))
pon('E_union',*macizo(recorta(L_as,.8,1),0.,(0,.004)));pon('E_ar',*arco_);pon('L_ar',arco_[0]-na*.0014,arco_[1])
# por dónde se separa cada rama: un tubo más ancho que empieza en el corte
def funda(id,L,p,dr=.0016,crece=0,ext=.006):
    f=frac(L,p);Q=recorta(L,f,1);Q['r']=Q['r']+crece*np.linspace(0,1,len(Q['r']))[:,None]
    pon('F_'+id,*macizo(Q,dr,(0,ext)));print('   corte de',id,np.round(Q['C'][0]*1e3,1))
funda('to',L_to,L_to['C'][1],.003);funda('bc',L_bc,mm(7,1385.,12.2),.0007,.004,.014);funda('cd',L_cd,mm(-14.3,1414.5,15.9),.001);funda('sd',L_sd,mm(-17.5,1414,15.),.001);funda('ci',L_ci,mm(18.2,1388.5,3.7),.0012);funda('si',L_si,mm(23.8,1384.5,-6.4),.0012);funda('as_',dict(C=L_as['C'][::-1],T=-L_as['T'][::-1],d=L_as['d'][::-1],r=L_as['r'][::-1]),L_as['C'][-2],.004)
# ── tronco pulmonar y sus dos ramas
print('pulmonar');rpu=une(G('rz_pu',C3),G('n2081'));b0=raiz(G('rz_pu',C3)[0],cp,ep)+ep*.0006
L_tp=loft(rpu,[b0,b0+ep*.012,mm(27.5,1335,21),mm(27,1343,9)],34,M=64,rmax=.0185,sl=2.2,sa=1.2)
# dentro del infundíbulo, la raíz no puede asomar por fuera del músculo
RV=trimesh.ray.ray_triangle.RayMeshIntersector(trimesh.Trimesh(*G('n2076'),process=False));n_,M_=L_tp['r'].shape;o=np.repeat(L_tp['C'][:,None],M_,1).reshape(-1,3);loc,ray,_=RV.intersects_location(o,L_tp['d'].reshape(-1,3),multiple_hits=True);x=np.linalg.norm(loc-o[ray],axis=1);ok=x<.022;ep_=np.full(n_*M_,-1.);np.maximum.at(ep_,ray[ok],x[ok]);ep_=ep_.reshape(n_,M_);r0=L_tp['r'].copy();lim=np.where(ep_>0,ep_-.0007,1.);r=np.minimum(r0,lim)
for _ in range(6): r=np.minimum(gf(gf(r,1.2,axis=1,mode='wrap'),1.,axis=0,mode='nearest'),lim)
L_tp['r']=r;print('   raíz pulmonar: se recoge hasta mm',round((r0-r).max()*1e3,2))
pi=np.array([33.9,1346.6,-4.3])*1e-3;pd=np.array([9.8,1341,1.4])*1e-3
L_pi=tubo_reg('n2105',pi,[(mm(27.6,1334.5,21),.0125),(mm(27.6,1341.5,11),.0133),(mm(29.5,1345.5,3),.0130)],n=46,M=48,hasta=mm(69,1318,-33));L_pd=tubo_reg('n2716',pd,[(mm(27.5,1341,9),.0105),(mm(19,1343,4.5),.011)],n=34,M=48)
for k,L,t in(('tp',L_tp,.0011),('pi',L_pi,.0011),('pd',L_pd,.0011)): pon('E_'+k,*macizo(L));pon('L_'+k,*macizo(L,-t,(.004 if k=='tp' else 0,0 if k=='tp' else .004)))
funda('pi',L_pi,mm(35.5,1346.5,-6.5),.003);funda('pd',L_pd,mm(9.8,1341,1.4),.003)
# ── venas grandes
print('cavas')
# bocas: último tramo de la luz en cada extremo libre, para que siga saliendo por él aunque la luz se recoja cerca de la pared
for k,L,t,ini in (('as_',L_as,t_ao,1),('to',L_to,t_ao,0),('cd',L_cd,.0011,0),('sd',L_sd,.0011,0),('ci',L_ci,.0011,0),('si',L_si,.0011,0),('tp',L_tp,.0011,1),('pi',L_pi,.0011,0),('pd',L_pd,.0011,0)): pon('L_boca_'+k,*macizo(recorta(L,0,.12) if ini else recorta(L,.88,1),-t,(.004,0) if ini else (0,.004)))
RA=G('n2072');pc=mm(-14.6,1262.7,21.8);L_ci_=tubo_reg('n2614',pc,[],n=50,M=48,hasta=mm(-10.5,1203,12.))
# la boca de la cava se abre hasta el borde del orificio de la aurícula derecha
r=L_ci_['r'];K=RA[0];ok=(K[:,1]<1.276)&(K[:,1]>1.247);K=K[ok];C0=L_ci_['C'][0];T0=-L_ci_['T'][0];an=np.arange(48)*2*np.pi/48;d0=L_ci_['d'][0];bo=np.zeros((48,3))
for k in range(48):   # en cada dirección, el punto de la pared de la aurícula más próximo al borde de la cava
    q=K-C0;h=q@T0;s=q-h[:,None]*T0;m=np.linalg.norm(s,axis=1);cosg=(s@d0[k])/(m+1e-9);g=np.where((cosg>np.cos(np.radians(8)))&(m<.03)&(m>.009))[0];w=np.hypot(m[g]-r[0,k]-.001,h[g]*.6);bo[k]=K[g[np.argmin(w)]] if len(g) else np.nan
g=~np.isnan(bo[:,0]);print('   ángulos sin borde',(~g).sum())
for q in range(3): bo[:,q]=gf(np.interp(an,np.concatenate([an[g]-2*np.pi,an[g],an[g]+2*np.pi]),np.tile(bo[g,q],3)),1.2,mode='wrap')
print('   borde: radio mm',np.round(np.linalg.norm(bo-bo.mean(0),axis=1).min()*1e3,1),np.round(np.linalg.norm(bo-bo.mean(0),axis=1).max()*1e3,1),'alturas',np.round((bo[:,1].min()*1e3,bo[:,1].max()*1e3),1))
Ro=anillos(L_ci_);nz=len(Ro);w=np.array([ss(9,0,i) for i in range(nz)]) ;w=ss(0,1,w) if False else np.clip(w,0,1)
tg=bo+nr(bo-C0)*.0016-T0*.0002
Ro=Ro+(w[:,None]**1.3)[...,None]*0
for i in range(10):
    z=(10-i)/10;z=z*z*(3-2*z);Ro[i]=Ro[i]*(1-z)+tg*z if i else tg
Ri=Ro.copy()
for i in range(nz):
    c=Ro[i].mean(0);Ri[i]=Ro[i]-nr(Ro[i]-c)*.0011
def pared(Ro,Ri):
    X=np.array(list(Ro)+list(Ri[::-1]));N,M=X.shape[:2];I=lados(N,M);j=np.arange(M);q=(j+1)%M;e=(N-1)*M;I=np.concatenate([I,np.stack([e+j,e+q,q],1),np.stack([e+j,q,j],1)]);P=X.reshape(-1,3);return P,(I if vol(P,I)>0 else I[:,::-1])
pon('n2614',*pared(Ro,Ri))
L=loft(G('n2499'),[mm(-17.2,1375.5,17.2),mm(-19,1388,17.5),mm(-23.5,1400,16.5),mm(-25.5,1409.5,15.5)],26,M=48,rmax=.0165,sl=1.8,sa=1.6);L['r']=np.minimum(L['r'],gf(np.median(L['r'],1),2)[:,None]*1.35);L['r'][:7]*=np.linspace(.78,1,7)[:,None];pon('n2499',*tubo(L,.0009))
L=loft(G('n2502'),[mm(-9.5,1371.5,16),mm(-3.5,1377,17.5),mm(3,1385,20.5),mm(13,1396,23),mm(20,1404,23),mm(26.2,1411,22.5)],34,M=48,rmax=.0145,sl=2,sa=1.8);L['r']=np.minimum(L['r'],gf(np.median(L['r'],1),2)[:,None]*1.35);pon('n2502',*tubo(L,.0009))
# ── venas del corazón
print('venas');from corazon_venas import venas
venas(G,pon)
# ── cara septal del ventrículo derecho y forro izquierdo del tabique
print('ventrículos');from corazon_voxel import caras
P9,I9=G('n2079');k9=sorted(comps(P9,I9),key=lambda c:-abs(vol(P9,c)));ej=C1['n2076']['POSITION'].mean(0)-P9[np.unique(k9[0])].mean(0);cp_,rs_=caras(G('n2076'),(P9,k9[0]),(P9,k9[1]),nr(ej),[C1[k]['POSITION'] for k in ('xTVa','xMVa')]+[C3[k]['POSITION'] for k in ('va_ao','va_pu')]);pon('F_cap',*cp_);pon('F_res',*rs_)
import pickle;pickle.dump(dict(S=S,AV=AV,L=dict(as_=L_as,tp=L_tp)),open(SAL+'.pkl','wb'));np.savez(SAL+'.npz',**{k+'|'+q:v for k,m in S.items() for q,v in m.items()})
