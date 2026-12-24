# D6 · Cerebelo, paso 1: campos comunes (mitad derecha, x<0; la izquierda se obtiene por reflexión). Guarda trab/cb1.npz
# T: contorno del cerebelo del atlas (cbl). «hueco»: el espacio interior que el atlas deja vacío, que es el centro medular. Los pedúnculos se modelan aquí porque delimitan el hueco.
# Las fisuras entre lobulillos son las del atlas (n3290–n3384); las folias que hay dentro de cada lobulillo siguen una fase continua (la misma del dibujo de disecar/cerebro.js): su número no es real.
from base_campos import *
G=Rej((-51,1558.5,-82),(0,1615,-7),.3);e=lee('encefalo');B=lee('m2_nervioso_central')
S=lambda m,b=e:solido(*b[m],G.o,G.h,G.n)
W=G.ondula(.6,9,8);h=G.h
C=S('cbl');cb=G.dist(C,.9);pon_=G.dist(S('n3034'),.7);bul=G.dist(S('n3418'),.7);v4=G.dist(S('n3036'),.7);mes=G.dist(S('n3022'),.7);pcs=G.dist(S('n3377'),.8);floc=G.dist(S('n3382',B),.7)
# lobulillos agrupados de vermis a hemisferio (entre vermis y hemisferio no hay fisura: la lámina es continua)
GR=['n3300','n3307 n3374','n3306 n3384','n3305 n3378','n3303 n3376','n3292 n3380 n3381','n3296 n3383','n3291 n3375','n3299 n3382']
D=np.stack([np.minimum.reduce([G.dist(solido(*suelda(*B[i]),G.o,G.h,G.n),.6) for i in g.split()]) for g in GR]);cla=D.argmin(0).astype(np.int8);o=np.partition(D,1,0)[:2];lin=(o[1]-o[0])/2;del D
# partes: 0 anterior, 1 posterior, 2 floculonodular; y vermis / hemisferio
ve=np.minimum.reduce([G.dist(solido(*suelda(*B[i]),G.o,G.h,G.n),.6) for i in 'n3300 n3307 n3306 n3305 n3303 n3292 n3296 n3291 n3299'.split()]);he=np.minimum.reduce([G.dist(solido(*suelda(*B[i]),G.o,G.h,G.n),.6) for i in 'n3374 n3384 n3378 n3376 n3380 n3381 n3383 n3375 n3382'.split()])
np.savez(T+'trab/cb1.npz',o=G.o,h=h,cb=cb,pon=pon_,bul=bul,v4=v4,mes=mes,pcs=pcs,floc=floc,cla=cla,lin=lin.astype('f4'),ve=ve,he=he)
