# Reparte el encéfalo (mitad derecha, 0,5 mm) en etiquetas sin huecos: corteza por giros, sustancia blanca maciza y estructuras hondas.
# El atlas trae la corteza como cinta (parcelas de Destrieux) pero le faltan cinco parcelas (cíngulo anterior y área subcallosa, ínsula, plano polar): ahí la cinta se cierra con una lámina de 2,8 mm (esquemática).
# Qué queda dentro y qué fuera se decide con una ecuación de Laplace: 1 dentro, 0 fuera, la cinta aísla; en los huecos la frontera es la superficie más suave entre sus bordes.
import numpy as np,json
from scipy import ndimage as ni
from scipy.sparse import coo_matrix,diags
from scipy.sparse.linalg import cg
R=dict(np.load('v1.npz'));o=np.array([-70.5,1530,-101.5]);h=.5;n=R['e_hem_d'].shape;ga=ni.gaussian_filter;edt=lambda B:(ni.distance_transform_edt(B)*h).astype('f4')
X,Y,Z=[(o[k]+(np.arange(n[k])+.5)*h).astype('f4').reshape([-1 if i==k else 1 for i in range(3)]) for k in range(3)]
XX,YY,ZZ=np.broadcast_arrays(X,Y,Z)
GI=dict(fro_sup='n3331',fro_med='n3328',fro_inf='n3319 n3321 n3320',fro_orb='n3322 n3325 n3329 n3324',precentral='n3330',paracentral='n3323',poscentral='n3341 n3364',supramarginal='n3340',angular='n3339',par_sup='n3344',precuneo='n3343',
 tem_sup='n3356 n3355',heschl='n3354',tem_med='n3361',tem_inf='n3360',tem_polo='n3310',fusiforme='n3357',cuneo='n3350',lingual='n3347',occ_lat='n3346 n3348 n3351 n3311',calcarino='n3349',cingulo='n3365 n3366 n3367 n3368',parahipocampal='n3358',insula='n3316')
GN=list(GI);B=lambda k:R[k]>127
rib=np.maximum.reduce([R[k] for k in R if k[0]=='p']);lab=np.full(n,-1,np.int8);best=np.zeros(n,'u1')
for j,k in enumerate(GN):
    for i in GI[k].split(): q=(R['p_'+i]>best)&(R['p_'+i]>60);lab[q]=j;best[q]=R['p_'+i][q]
rb=ni.binary_closing(rib>110,iterations=1)|(rib>110)
HON=[k for k in R if k[:2]=='c_' and k[2:] not in('wm_d','gri_d','hem_d','cap_d')];hon=np.logical_or.reduce([B(k) for k in HON]);TRN=np.logical_or.reduce([B(k) for k in HON if any(s in k for s in('mesen','puente','bulbo','pie_','col_','olfa','quiasma','tracto','hipofisis','hip_ad','hip_ne','hip_por','hip_inf','pineal'))])
cal=np.logical_or.reduce([B(k) for k in R if k.startswith('c_cal_')]);dc=edt(~cal)
# ── semillas de fuera
F0=ni.distance_transform_edt(rb|hon|B('e_wm_d'))*0;bar=rb|hon|(ga(R['e_wm_d'].astype('f4'),1)>120);lej=edt(~bar);l,_=ni.label(lej>3.);fu=l==l[0,-1,-1]
z0=[-14,-12,-4,4,12,20,28,34];I=lambda a:np.interp(Z.ravel(),z0,a)
Mx,My=I([-60,-59.7,-64,-63,-60.3,-58.6,-54.3,-52]),I([1637.5,1637,1633.4,1629,1626.4,1625,1622.6,1621]);Dx,Dy=I([-41,-42,-45.3,-46.3,-44.6,-42,-38,-36]),I([1631,1630,1626,1615.6,1613.4,1611.3,1610,1610]);Ux,Uy=I([-39.5,-39.8,-44,-44,-42.3,-42,-38.7,-37]),I([1641.5,1641.5,1637,1637,1630.7,1632.8,1634.5,1634])
Ex,Ey=I([-41,-42,-45.3,-46.3,-44.6,-27.4,-25,-24]),I([1631,1630,1626,1615.6,1613.4,1607,1606.5,1606]);Kx,Ky=I([-43,-43,-47,-54.6,-52.4,-50.3,-46,-44]),I([1637,1636,1633.5,1622.3,1620,1618,1616,1615.5]);zi=(Z>-14.1)&(Z<34)
zl=np.ones_like(zi)
def seg(ax,ay,bx,by,q=None):
    ax,ay,bx,by=[a.reshape(1,1,-1) for a in(ax,ay,bx,by)];dx,dy=bx-ax,by-ay;t=np.clip(((X-ax)*dx+(Y-ay)*dy)/(dx*dx+dy*dy+1e-9),0,1);return np.where(zi if q is None else q,np.hypot(X-ax-t*dx,Y-ay-t*dy),99.)
sMD=np.where(Z<29,np.minimum(seg(Mx,My,Kx,Ky),seg(Kx,Ky,Dx,Dy)),99);sDU=np.where(Z<29,seg(Dx,Dy,Ux,Uy),99);cis=np.minimum.reduce([sMD,sDU,np.where(Z>12,seg(Dx,Dy,Ex,Ey),99)])
m_=lambda a,b,t:a+(b-a)*t  # la ínsula y el plano polar, a unos 2,5 mm de la cisura
ins=np.where((Z>-11)&(Z<28),np.minimum(seg(Dx+3,Dy+3,Ux+2.8,Uy-2),np.where(Z>2,seg(m_(Mx,Dx,.55),m_(My,Dy,.55)-3.2,m_(Mx,Dx,.95),m_(My,Dy,.95)-3),99)),99)
# ── cara medial: qué parte del plano medio es corteza que falta
PO=[(17,1619),(40,1621),(60,1624),(74,1636),(74,1650),(62,1662),(40,1670),(0,1664),(-30,1658),(-44,1650),(-47,1636),(-44,1622),(-38,1618),(-30,1640),(0,1652),(17,1640)]
def dentro_de(PO,zz,yy):
    r=np.zeros(np.broadcast(zz,yy).shape,bool)
    for (a,b),(c,d) in zip(PO,PO[1:]+PO[:1]):
        if b!=d: r^=((yy<b)!=(yy<d))&(zz<(c-a)*(yy-b)/(d-b)+a)
    return r
pol=dentro_de(PO,Z.ravel()[None],Y.ravel()[:,None])
cs=cal[-6:].any(0);arr=np.cumsum(cs[::-1],0)[::-1]>0;yy=Y.ravel()[:,None];zz=Z.ravel()[None];bajo=arr&(yy>1626.5)&(zz>-36)
MED=pol&~cs&~bajo
fuera=(fu|(cis<.8)|(X>-.8)&(MED|(YY[0]>1617)&~bajo|(YY[0]<1626.5)&(ZZ[0]>17))[None])&~rb&~hon
den=B('c_putamen_d')|B('c_claustro_d')|B('c_palido_d')|B('c_talamo_d')|B('c_caudado_d')|B('c_ventriculo_lat_d')|B('c_hipocampo_d')|B('c_amigdala_d')|(edt(B('e_wm_d'))>1.5)
den|=(ins<.8)&~(cis<1.6)
for tz,tx,ty in (([-6,-4,4,12,20,28,33],[-50,-50,-50,-45.7,-44.6,-42.5,-40],[1614,1614,1601.6,1603.7,1599.4,1601.6,1602]),([-28,-20,-14,-8],[-60.8,-60,-57.5,-56],[1630.7,1626,1626,1623.5])): den|=(np.hypot(X-np.interp(Z,tz,tx),Y-np.interp(Z,tz,ty))<1.5)&(Z>tz[0])&(Z<tz[-1])
den|=(X<-1.4)&(X>-2.6)&MED[None]&(dc>1.)
tz=[-22,-20,-12,-5,-3];it=lambda a:np.interp(Z.ravel(),tz,a).reshape(1,1,-1);f=lambda *a:[np.interp(Z.ravel(),[-28,-20,-14,-8,0],a)][0]
den|=(np.where((Z>-22)&(Z<-3),seg(f(-60.8,-60,-57.5,-56,-54),f(1630.7,1626,1626,1623.5,1619),it([-41,-41,-46.3,-51.6,-52]).ravel(),it([1634,1633.8,1629,1627.5,1625]).ravel(),zl),99)<1.)
den|=(X+52.5)**2+(Y-1655)**2+(Z-20)**2<4
den&=~rb&~fuera
print('fuera',fuera.sum(),'dentro',den.sum(),flush=True)
# ── Laplace en rejilla de 1 mm; conductancia baja en la cinta
s=2;m=[(k+s-1)//s for k in n];blo=lambda A,f:f(np.pad(A,[(0,m[k]*s-n[k]) for k in range(3)],mode='edge').reshape(m[0],s,m[1],s,m[2],s),(1,3,5))
c=np.exp(-9.*blo(rb.astype('f4'),np.mean)).ravel();fi=np.full(np.prod(m),np.nan);a=blo(fuera,np.any).ravel();b=blo(den,np.any).ravel();fi[a]=0;fi[b&~a]=1
idx=np.arange(np.prod(m)).reshape(m);ii=[];jj=[]
for e in range(3): ii.append(np.take(idx,range(m[e]-1),e).ravel());jj.append(np.take(idx,range(1,m[e]),e).ravel())
ii=np.concatenate(ii);jj=np.concatenate(jj);w=2*c[ii]*c[jj]/(c[ii]+c[jj]);li=np.isnan(fi);num=np.cumsum(li)-1;N_=li.sum()
dg=np.bincount(ii,w,len(c))+np.bincount(jj,w,len(c));q=li[ii]&li[jj];A=coo_matrix((np.r_[-w[q],-w[q]],(np.r_[num[ii[q]],num[jj[q]]],np.r_[num[jj[q]],num[ii[q]]])),shape=(N_,N_)).tocsr()+diags(dg[li]+1e-7)
rh=np.zeros(N_);q=li[ii]&~li[jj];np.add.at(rh,num[ii[q]],w[q]*fi[jj[q]]);q=~li[ii]&li[jj];np.add.at(rh,num[jj[q]],w[q]*fi[ii[q]])
x,inf=cg(A,rh,M=diags(1/(dg[li]+1e-7)),maxiter=1500,atol=1e-3*np.linalg.norm(rh));fi[li]=x;print('cg',inf,flush=True);fi=fi.reshape(m)
P=np.clip(ni.zoom(fi,s,order=1,grid_mode=True,mode='nearest')[:n[0],:n[1],:n[2]],0,1)
np.savez_compressed('p1.npz',phi=(P*255).astype('u1'),rb=rb,hon=hon,fuera=fuera,den=den,lab=lab,dc=dc,MED=MED,cis=cis.astype('f4'),sMD=sMD.astype('f4'),sDU=sDU.astype('f4'))
