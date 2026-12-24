# Junta las piezas en trab/piezas.bin/json (metros, coordenadas del atlas) para tools/trailers/empaqueta.js. Normales suaves.
from base_campos import *
D=carga('p_hip','p_pit','p_vias','p_porta','p_art','p_cbl','p_lob','p_cal');b=open(T+'trab/piezas.bin','wb');off=0;plan=[];t=0
for k,(V,I) in D.items():
    a=np.linalg.norm(np.cross(V[I[:,1]]-V[I[:,0]],V[I[:,2]]-V[I[:,0]]),axis=1);I=I[a>1e-7];u,J=np.unique(I,return_inverse=True);V=V[u];I=J.reshape(-1,3);N=normales(V,I)
    L=[(V/1000).astype('f4'),N.astype('f4'),I.astype('u4')];[b.write(x.tobytes()) for x in L];plan.append(dict(id=k,nv=len(V),ni=int(I.size),off=off,at={}));off+=len(V)*24+I.size*4;t+=len(I)
b.close();json.dump(plan,open(T+'trab/piezas.json','w'));print(len(plan),'piezas',t,'triángulos')
