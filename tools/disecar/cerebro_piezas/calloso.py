# D6 · Cuerpo calloso macizo del atlas (n2976) repartido en cinco partes con cortes perpendiculares al arco. Límites según la división habitual en quintos y tercios de la longitud (Witelson 1989; no está en los libros del usuario).
from base_campos import *
G=Rej((-26,1614.5,-44),(26,1656,41),.4);P,I=suelda(*lee('encefalo')['n2976']);I=I[np.unique(np.sort(I,1),axis=0,return_index=True)[1]]  # la malla del atlas trae cada triángulo dos veces
c=G.sdf((P,I),sm=.6);z=(-42.4,39.4);L=z[1]-z[0];print('longitud',round(L,1),'mm; quinto posterior z',round(z[0]+L/5,1),'; tercio posterior z',round(z[0]+L/3,1))
def plano(a,b,hacia):
    """distancia con signo al plano que contiene el eje x y pasa por a y b (z,y); negativa del lado de «hacia»"""
    a,b,h=map(np.array,(a,b,hacia));t=(b-a)/np.linalg.norm(b-a);n=np.array([-t[1],t[0]]);n=n*(1 if (h-a)@n<0 else -1);return (G.Z-a[0])*n[0]+(G.Y-a[1])*n[1]
ro=plano((28.8,1629.3),(31.2,1626.7),(20,1627));ro=np.maximum.reduce([ro,G.Y-1631.5,10-G.Z]);ge=plano((26.6,1641.2),(30.4,1648.6),(38,1635));ge=np.maximum(ge,15-G.Z);es=plano((-23.6,1634.4),(-28.4,1641.8),(-38,1628));es=np.maximum(es,G.Z);ist=plano((-13.0,1640.6),(-16.6,1648.2),(-25,1640))
# la bisección del esplenio pasa por el quinto posterior y la del istmo por el tercio posterior (medidos sobre la línea media)
D={'rostro':ro,'rodilla':np.maximum(ge,-ro),'tronco':np.maximum.reduce([-ge,-ist,1634-G.Y]),'istmo':np.maximum(ist,-es),'esplenio':es};b=.14
for k,m in (('rostro',500),('rodilla',1700),('tronco',2600),('istmo',900),('esplenio',2000)): g=D[k]+b;pon('cal_'+k,*G.malla(np.maximum(c,g),m,sm=1.1,it=4),False)
guarda('p_cal')
