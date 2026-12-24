# Secciones del cerebelo para la app: sagital en x=−0,4 mm y horizontal en y=1582,5. Rojo = corteza, verde = sustancia blanca (distancia con signo, ±0,6 mm; 128 = borde).
import numpy as np,scipy.ndimage as ni,zlib,struct,sys
T='X:/tmp/corpus-v173/DISECAR/mallas_cerebro/trab/';z=np.load(T+'cb2.npz');o=z['o'] if 'o' in z else np.load(T+'cb1.npz')['o'];h=float(z['h']) if 'h' in z else float(np.load(T+'cb1.npz')['h'])
P=.22;N=256;M=340;print('origen',o,'paso',P)  # columnas z desde o[2]; filas: y desde o[1] (sagital) o x desde o[0] (horizontal)
Z,Y=np.meshgrid(o[2]+np.arange(M)*P,o[1]+np.arange(N)*P);X=np.meshgrid(np.arange(M),o[0]+np.arange(N)*P)[1]
def m(k,x,y,zz): return ni.map_coordinates(z[k].astype('f4'),[((a-b)/h-.5).ravel() for a,b in zip((x,y,zz),o)],order=1,mode='nearest').reshape(N,M)
im=np.zeros((N,2*M,3),'u1')
for j,(x,y,zz) in enumerate(((Y*0-.4,Y,Z),(X,X*0+1582.5,Z))):
    for c,k in enumerate(('cor','bla')): d=m(k,x,y,zz);im[:,j*M:(j+1)*M,c]=np.round(np.clip(128-d/.6*127,0,255)/8).clip(0,31)*8
im[...,0][im[...,1]>im[...,0]]=np.minimum(im[...,0],120)[im[...,1]>im[...,0]]  # donde se solapan manda la mayor
im=im[::-1]  # la textura se lee de abajo arriba
r=b''.join(b'\0'+l.tobytes() for l in im);c=lambda t,d:struct.pack('>I',len(d))+t+d+struct.pack('>I',zlib.crc32(t+d))
f=sys.argv[1];open(f,'wb').write(b'\x89PNG\r\n\x1a\n'+c(b'IHDR',struct.pack('>IIBBBBB',2*M,N,8,2,0,0,0))+c(b'IDAT',zlib.compress(r,9))+c(b'IEND',b''));print(f,len(open(f,'rb').read()),'bytes; corteza',(im[...,0]>128).mean().round(3),'blanca',(im[...,1]>128).mean().round(3))
