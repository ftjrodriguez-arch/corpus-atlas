# Junta las piezas en trab/piezas.bin/json (metros, coordenadas del atlas) para tools/trailers/empaqueta.js. Normales suaves.
from base_campos import *
import re
D=carga('p_hip','p_pit','p_vias','p_porta','p_art','p_cbl','p_bla','p_lob','p_cal','p_fornix');NC=np.load(T+'trab/n_cal.npz');c1=np.load(T+'trab/cb1.npz')
# _h: hondura en el surco (0 cresta, 1 fondo), para oscurecer las fisuras del cerebelo
hon=lambda V:np.clip(-ni.map_coordinates(c1['cb'],((V*[1,1,1]*np.where(V>0,[-1,1,1],1)-c1['o'])/float(c1['h'])-.5).T,order=1,mode='nearest')/1.3-.1,0,1);b=open(T+'trab/piezas.bin','wb');off=0;plan=[];t=0
for k,(V,I) in D.items():
    a=np.linalg.norm(np.cross(V[I[:,1]]-V[I[:,0]],V[I[:,2]]-V[I[:,0]]),axis=1);I=I[a>1e-7];u,J=np.unique(I,return_inverse=True);V=V[u];I=J.reshape(-1,3);N=NC[k][u] if k in NC.files else normales(V,I)
    H=hon(V) if re.match('cbl_(ant|post|nod|floc)',k) else None;at={}
    L=[(V/1000).astype('f4'),N.astype('f4'),I.astype('u4')];[b.write(x.tobytes()) for x in L];p=len(V)*24+I.size*4
    if H is not None: b.write((H*(0 if 'floc' in k else 1)).astype('f4').tobytes());at['_h']=[p,1];p+=len(V)*4
    plan.append(dict(id=k,nv=len(V),ni=int(I.size),off=off,at=at));off+=p;t+=len(I)
b.close();json.dump(plan,open(T+'trab/piezas.json','w'));print(len(plan),'piezas',t,'triángulos')
