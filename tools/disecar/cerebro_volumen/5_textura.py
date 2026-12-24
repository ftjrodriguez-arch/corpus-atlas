# Volumen de etiquetas para el corte libre: disecar/modelos/cerebro_volumen.png (gris de 8 bits; mosaico de láminas coronales) y su índice
import numpy as np,json,sys
from PIL import Image
z=np.load('p2.npz');L=z['L'];o=z['o'];h=float(z['h']);NOM=json.load(open('nom.json'));H=.6;q=np.argwhere(L>0);a=q.min(0)*h+o-H;b=(q.max(0)+1)*h+o+H;b[0]=0
n=np.ceil((b-a)/H).astype(int);a[0]=-n[0]*H  # la última lámina acaba justo en el plano medio
ix=[np.clip(((a[k]+(np.arange(n[k])+.5)*H-o[k])/h).astype(int),0,L.shape[k]-1) for k in range(3)];V=L[np.ix_(*ix)]
C=4096//n[0];F=-(-n[2]//C);A=np.zeros((F*n[1],C*n[0]),'u1')
for k in range(n[2]): y,x=divmod(k,C);A[y*n[1]:(y+1)*n[1],x*n[0]:(x+1)*n[0]]=V[:,:,k].T
f=sys.argv[1];Image.fromarray(A).save(f,optimize=True);import os
print(A.shape,os.path.getsize(f));json.dump(dict(o=[round(float(x)/1000,6) for x in a],n=[int(x) for x in n],h=H/1000,C=int(C),t=[int(A.shape[1]),int(A.shape[0])],l=NOM),open('volumen.json','w'));print(open('volumen.json').read())
