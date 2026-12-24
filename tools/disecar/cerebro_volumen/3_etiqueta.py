# Etiquetas finales a partir de p1.npz: L = índice en NOM (0 = fuera)
import numpy as np,json,re
from scipy import ndimage as ni
R=np.load('v1.npz');z=np.load('p1.npz');o=np.array([-70.5,1530,-101.5]);h=.5;ga=ni.gaussian_filter;edt=lambda B:(ni.distance_transform_edt(B)*h).astype('f4')
phi,rb,hon,lab,dc,MED,sMD,sDU=[z[k] for k in 'phi rb hon lab dc MED sMD sDU'.split()];n=rb.shape
X,Y,Z=[(o[k]+(np.arange(n[k])+.5)*h).astype('f4').reshape([-1 if i==k else 1 for i in range(3)]) for k in range(3)]
exec(re.search(r"GI=dict\(.*?\)\n",open('particion.py',encoding='utf8').read(),re.S).group(0));GN=list(GI)
rng=np.random.default_rng(4);rz=lambda s:(lambda q:q/q.std())(ga(rng.normal(size=n[1:]).astype('f4'),s));ond=.45+.28*rz(5)+.14*rz(2.2)
den=(phi>127)|rb|hon
# cara medial añadida: superficie ondulada y surco del cíngulo a 11 mm del cuerpo calloso (esquemático)
dr=edt(~rb);zona=MED[None]&(X>-9)&(dr>.6)&~hon
sur=zona&(np.abs(dc-(11+.8*rz(9)[None]))<.55+.25*(X>-3))&(X>-6.5)&(Z>14)|zona&(X>-(.8+np.clip(ond,0,1.4)[None]))
# ínsula: cuatro surcos poco hondos que se abren en abanico desde el limen (esquemáticos)
sup=edt(den);lim=np.hypot(Z-17,Y-1608);an=np.degrees(np.arctan2(Y-1608,17-Z));ins=(sDU<9)&(sDU<sMD)&(X<-28)&(X>-50)&(dr>.8)
for a in (28,52,76,100): sur|=ins&den&(sup<1.7)&(np.abs(an-a-6*np.sin(lim/6+a))*np.pi/180*lim<.55+.25*(sup<.8))&(lim>7)
# surco del cuerpo calloso: separa el calloso del cíngulo
sur|=MED[None]&(dc<.8)&(X>-5)&~hon&~rb
den&=~sur
# fuera = lo que comunica con el exterior; los huecos encerrados se rellenan
l,_=ni.label(~den);fu=l==l[0,-1,-1];poz=~den&~fu;l,c=ni.label(poz)
W=den&~rb&~hon
if c:
    an=np.atleast_1d(ni.maximum(edt(poz),l,range(1,c+1)));gr=np.r_[False,an>1.3];W|=poz&gr[l];cx0=poz&~gr[l];print('huecos encerrados',c,'mm³',poz.sum()*h**3,'a blanca',(poz&gr[l]).sum()*h**3)
C=rb&~hon|cx0
df=edt(~fu);base=np.zeros(n,bool)
for k in R.files:
    if re.match('c_(mesen|puente|bulbo|pie|hip_|quiasma|tracto_op|col_|talamo|cgl|cgm|fornix|estria|ventriculo_3|com_|habenula|pineal|nsept|septum|caudado|accum)',k): base|=R[k]>127
nueva=W&(df<2.9)&((dc>1.3)|MED[None]&(X>-5))&(edt(~base)>2.2)
l,c=ni.label(nueva);t=np.bincount(l.ravel());t[0]=0;nueva&=t[l]>150;print('corteza añadida mm³',nueva.sum()*h**3)
# la cinta del atlas es algo gruesa: se le quita 0,5 mm por dentro donde pasa de 3 mm
W&=~nueva;C|=nueva;gor=edt(C);ade=C&~nueva&(edt(~W)<=.5)&(df>2.9);W|=ade;C&=~ade
# motas de sustancia blanca dentro de la corteza
l,c=ni.label(W);t=np.bincount(l.ravel());t[0]=0;mo=(l>0)&(t[l]<400);nh=ni.binary_dilation(hon,iterations=2);C|=mo&~nh;W&=~mo;resto=mo&nh
# rendijas de sustancia blanca entre estructuras hondas
fi=W&~ni.binary_opening(W,iterations=1)&(edt(~hon)<=.75)&(edt(~C)>1);W&=~fi;resto|=fi
# giro de cada vóxel de corteza
ix=ni.distance_transform_edt(lab<0,return_distances=False,return_indices=True);g=lab[tuple(ix)];g=np.where(nueva&(np.minimum(sMD,sDU)<9)&(X<-28),np.where(sDU<sMD,GN.index('insula'),GN.index('tem_sup')),g);g=np.where(nueva&MED[None]&(X>-12)&(dc<11.3),GN.index('cingulo'),g)
par=GN.index('paracentral');dp=[edt(~(R['p_'+i]>127)) for i in('n3330','n3341')];GN.append('paracentral_post');g=np.where((g==par)&(dp[1]<dp[0]),len(GN)-1,g)
S=np.stack([ga((g==j).astype('f4'),1.4).astype('f2') for j in range(len(GN))]);S=np.where(nueva[None]&0,0,S);g2=S.argmax(0);del S;g=np.where(nueva,g,g2)
for _ in range(2):
    ok=np.zeros(n,bool)
    for j in range(len(GN)):
        l,c=ni.label((g==j)&C,np.ones((3,3,3)));t=np.bincount(l.ravel());t[0]=0;ok|=(l>0)&(t[l]>.15*t.max())
    ix=ni.distance_transform_edt(~ok,return_distances=False,return_indices=True);g=np.where(C&~ok,g[tuple(ix)],g)
L=np.zeros(n,'u1');NOM=['']+['g_'+k for k in GN]+['wm'];L[C]=g[C]+1;L[W]=len(NOM)-1
# hondas: las pequeñas mandan sobre las que las contienen
hd=sorted([k for k in R.files if k[:2]=='c_' and k[2:] not in('wm_d','gri_d','hem_d','cap_d')],key=lambda k:-(R[k]>127).sum())
for k in hd: NOM.append(re.sub('_d$','',k[2:]));L[R[k]>127]=len(NOM)-1
le=(R['c_putamen_d']>127)|(R['c_palido_d']>127);me=(R['c_caudado_d']>127)|(R['c_talamo_d']>127);da,ix=ni.distance_transform_edt(~le,return_indices=True);da2=edt(~me);q=(L==NOM.index('wm'))&(da*h+da2<11)&(ix[0]<np.arange(n[0])[:,None,None]-1)&(Y>1606)
q=ni.binary_opening(q,iterations=2);l,c=ni.label(q);t=np.bincount(l.ravel());t[0]=0;q=l==t.argmax();NOM.append('cap');L[q]=len(NOM)-1
ix=ni.distance_transform_edt(~hon,return_distances=False,return_indices=True);L[resto]=L[tuple(ix)][resto]
# paredes del tercer ventrículo y alrededores del fórnix: lo que queda entre estructuras hondas no es sustancia blanca del hemisferio, pasa a la vecina más cercana
q=(L==NOM.index('wm'))&(X>-7)&(Y>1604)&(Y<1640)&(Z>-28)&(Z<21)&(dc>1);vec=np.isin(L,[NOM.index(k) for k in NOM if re.match('talamo|hip_region|fornix|septum|nsept|estria|mesen|pie|quiasma|caudado|accum|cal_',k)]);ix=ni.distance_transform_edt(~vec,return_distances=False,return_indices=True);L[q]=L[tuple(ix)][q]
np.savez_compressed('p2.npz',L=L,o=o,h=h);json.dump(NOM,open('nom.json','w'));t=np.bincount(L.ravel())*h**3
print(' '.join('%s:%d'%(a,b) for a,b in zip(NOM,t)))
