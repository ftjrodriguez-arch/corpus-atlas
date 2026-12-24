# Mallas de giros, sustancia blanca y cápsula interna a partir de p2.npz → giros2.npz
import sys,numpy as np,json,os
from concurrent.futures import ProcessPoolExecutor as PE
sys.path.insert(0,'X:/corpus-web-tr-a/tools/trailers');from fusion import *
z=np.load('p2.npz');L=z['L'];o=z['o'];h=float(z['h']);NOM=json.load(open('nom.json'));ga=ni.gaussian_filter
CT=(L>0)&(L<NOM.index('wm'));REDU=float(os.environ.get('REDU','.06'))
def uno(k):
    i=NOM.index(k);B=L==i
    # la cara libre se alisa menos que las internas; las vecinas se solapan 0,15 mm para que no se vea luz entre ellas
    q=np.argwhere(B);a=np.maximum(q.min(0)-6,0);b=np.minimum(q.max(0)+7,B.shape);s=tuple(slice(x,y) for x,y in zip(a,b));B=B[s];T=(L[s]>0)
    F=np.minimum(ga(T.astype('f4'),.7)+(.0),ga(B.astype('f4'),.85)+.12)
    if k!='wm':
        l,c=ni.label(F>.5);t=np.bincount(l.ravel());t[0]=0;F[(l>0)&(t[l]<.04*t.max())]=0
    else: l,c=ni.label(F>.5);t=np.bincount(l.ravel());t[0]=0;F[(l>0)&(l!=t.argmax())]=0
    V,I=red(F,o+a*h,h);V=suave(V,I,2)/1000;V,I=decima(V,I,max(1200,int(len(I)*(REDU if k!='wm' else REDU*.56))));return k,V,normales(V,I),I
if __name__=='__main__':
    E=L==0;hon=None;ra=7/h
    pd=int(ra)+4;den=np.pad(L>0,pd);ext=ni.distance_transform_edt(~den)>ra;env=ni.distance_transform_edt(~ext)>ra;pro=(ni.distance_transform_edt(env)*h).astype('f4')[pd:-pd,pd:-pd,pd:-pd];den=L>0;bl=ga(den.astype('f4'),2.9)
    paso=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1));dW=(ni.distance_transform_edt(~(L==NOM.index('wm')))*h).astype('f4')
    R={};n=0
    with PE(12) as ex:
        for k,V,N,I in ex.map(uno,[k for k in NOM if k[:2]=='g_']+['wm','cap']):
            q=((V*1000-o)/h-.5).T;m=lambda A:ni.map_coordinates(A,q,order=1,mode='nearest');c=np.clip((m(bl)-.25)/.6,0,1);H=np.clip(paso(.02,.45,np.clip(m(pro)/9,0,1))*.75+paso(.45,.95,c)*.45,0,1)
            H=np.where(m(dW)<1.2,.28,H) # cara interna, pegada a la sustancia blanca
            R[k+'|V'],R[k+'|N'],R[k+'|I'],R[k+'|h']=V,N,I,H;n+=len(I);print(k,len(I),end=' ')
    np.savez('giros2.npz',**R);print('\ntotal',n)
