"""Zona del tendón calcáneo (n549 derecha, n868 izquierda) recortada a la parte media de la cara posterior. Escribe calcaneo.json.
   Gray, hoja 662 (636): el tendón se inserta en la parte media; de la superior lo separa una bolsa. Los libros no dan medidas: la altura del corte
   (tercios de la cara posterior, 17 a 50 mm) es de la validación del 2026-12-23 y está pendiente de revisión profesional.
   Parte de la zona de alta resolución, de borde liso, y vale para las tres mallas (baja, alta y mujer, que usa el calcáneo de baja).
   Uso: ZONAS_DIR=<carpeta de volcar.js> python gen_calcaneo.py   (numpy y pillow) """
from gen_zonas import *
import os
ALTO,BAJO=.039,.028   # m
CURVA=.002            # m: cuánto baja el borde superior hacia los lados, para que no quede en esquina
def zona(i,h):
    P,I=suelda(*malla('mhr',i))
    for _ in range(2):P,I=subdivide(P,I)
    q=np.abs(P[:,1]-ALTO)<.002;c=(P[q,0].min()+P[q,0].max())/2;r=np.ptp(P[q,0])/2
    f=P[:,1]-ALTO+CURVA*np.abs((P[:,0]-c)/r)**3;Z,T=recorta(P,I,f)
    q=np.abs(Z[:,1]-BAJO)<.002;c=(Z[q,0].min()+Z[q,0].max())/2;r=np.ptp(Z[q,0])/2
    Z,T=recorta(Z,T,BAJO-Z[:,1]);Z,T=mayor(Z,T,.5);Z,T=simplifica(Z,T,.0013)
    return Z,T,alza(Z,T,[suelda(*malla(t,h)) for t in ('mhr','m')])
if __name__=='__main__':
    out=[]
    for i,h in (('n549','n95'),('n868','n211')):
        Z,T,Q=zona(i,h);out.append({'id':i,**codifica(Q,T)})
        for t in ('mhr','m'):
            X=np.vstack([Q,Q[T].mean(1)]);d,p,n=cerca_tri(X,*suelda(*malla(t,h)));s=((X-p)*n).sum(1);print(i,t,len(Q),'puntos',len(T),'triángulos %.2f cm² y %.1f–%.1f mm; separación %.2f a %.2f mm; hundidos %d'%(area(Q,T),Q[:,1].min()*1e3,Q[:,1].max()*1e3,s.min()*1e3,d.max()*1e3,(s<-1e-5).sum()))
    json.dump(out,open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'calcaneo.json'),'w'),separators=(',',':'))
    pinta([malla('mhr','n211')+((225,215,195),),(Q,T,(70,150,240))],(-.11,-.045,.005,.07),9000).save(D+'z_calcaneo.png')
