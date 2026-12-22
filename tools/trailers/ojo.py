# Ojo para el tráiler «ojo»: músculos, nervio óptico, arterias, párpados y glándula del atlas (ojo derecho), subdivididos y centrados en el globo.
# Coordenadas: (atlas − centro de la esclerótica) en cm. El centro sale de ajustar una esfera a la esclerótica del atlas (HRA). La arteria central de la retina
# se pega a la cara interna de la retina de ojo.js (radio 1,11 cm), que es una reconstrucción lisa con las medidas del ojo del atlas.
# Uso: python ojo.py ; node empaqueta.js ../../trailers/modelos/ojo_cuerpo.glb <carpeta>/oj
import json,os,sys,numpy as np,trimesh
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)));from fusion import *
from scipy import ndimage as ni
R=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../');D='X:/tmp/corpus-v173/TRAILERS/modelos/_dump/';SAL=sys.argv[1] if len(sys.argv)>1 else 'X:/tmp/corpus-v173/TRAILERS/e/mod/';os.makedirs(SAL,exist_ok=True)
M={m['id']:m for m in json.load(open(D+'meta.json',encoding='utf8'))};
def lee(k):
    m=M[k];a=np.fromfile(D+m['f'],dtype=np.float32,count=m['nv']*6).reshape(2,-1,3);return a[0].astype(float),np.fromfile(D+m['f'],dtype=np.uint32,offset=m['nv']*24).reshape(-1,3).astype(np.int64)
def suelda(P,I):
    _,pri,inv=np.unique(np.round(P*5e4).astype(np.int64),axis=0,return_index=True,return_inverse=True);J=inv.reshape(-1)[I];J=J[(J[:,0]!=J[:,1])&(J[:,1]!=J[:,2])&(J[:,0]!=J[:,2])];_,u=np.unique(np.sort(J,1),axis=0,return_index=True);J=J[np.sort(u)];return P[pri],J
def orienta(P,I):
    """cada trozo suelto, con las caras hacia fuera (volumen con signo positivo)"""
    t=trimesh.Trimesh(P*1000,I,process=False);trimesh.repair.fix_winding(t);I=np.asarray(t.faces).copy();P=np.asarray(t.vertices)/1000
    lab=trimesh.graph.connected_component_labels(t.face_adjacency,node_count=len(I))
    for l in range(lab.max()+1):
        q=lab==l;T=P[I[q]]-P[I[q]].reshape(-1,3).mean(0)
        if (T[:,0]*np.cross(T[:,1],T[:,2])).sum()<0: I[q]=I[q][:,::-1]
    return P,I
def cierra(P,I):
    """tapa los agujeros (bordes) con un abanico al centro"""
    e=np.concatenate([I[:,[0,1]],I[:,[1,2]],I[:,[2,0]]]);k=np.sort(e,1);_,ix,c=np.unique(k,axis=0,return_index=True,return_counts=True);b=e[ix[c==1]];sig={a:z for a,z in b};n=0
    P=list(P);I=list(I)
    while sig:
        a,_=next(iter(sig.items()));L=[a]
        while L[-1] in sig:
            z=sig.pop(L[-1]);
            if z==L[0]: break
            L.append(z)
        if len(L)>2:
            P.append(np.mean([P[i] for i in L],0));q=len(P)-1;n+=1
            for i in range(len(L)): I.append([L[(i+1)%len(L)],L[i],q])
    return np.array(P),np.array(I),n
def sub(P,I,meta):
    while len(I)*4<=meta*1.6:
        try: P,I=trimesh.remesh.subdivide_loop(P*1000,I);P=P/1000
        except Exception: P,I=trimesh.remesh.subdivide(P,I)
    return np.asarray(P,float),np.asarray(I)
piezas=[]
def pon(k,P,I,ax=None,u=None,r=None):
    a={}
    if ax is not None: a={'_ax':ax.astype('f4'),'_u':u.astype('f4')}
    if r is not None: a['_r']=r.astype('f4')
    piezas.append((k,P,normales(P,I),I,a));print(k,len(P),len(I))
def carga(k,meta,tapa=False):
    P,I=suelda(*lee(k));n=0;a,z=P.min(0)-.0015,P.max(0)+.0015
    P,I=orienta(P,I)
    if tapa: P,I,n=cierra(P,I)
    if n: print('  agujeros tapados',k,n)
    if len(I)>=meta: return decima(P,I,meta)
    Q,J=sub(P,I,meta)
    if (Q<a).any() or (Q>z).any():   # Loop da puntas donde la malla no es limpia: se parte por el punto medio y se suaviza
        print('  sin Loop',k);Q,J=P,I
        while len(J)*4<=meta*1.6: Q,J=trimesh.remesh.subdivide(Q,J);Q=suave(np.asarray(Q),np.asarray(J),2)
    return np.asarray(Q),np.asarray(J)
def rehace(P,I,h,meta,it=6):
    """superficie nueva y lisa a partir del volumen (para piezas remendadas)"""
    o=P.min(0)-.006;n=tuple(np.ceil((P.max(0)+.006-o)/h).astype(int));V,T=red(ni.gaussian_filter(solido(P,I,o,h,n),1.6),o,h);V=suave(V,T,it);return decima(V,T,meta)

Q=lee('n3392')[0]*1000;Q=Q[Q[:,2]<72];A=np.c_[2*Q,np.ones(len(Q))];s=np.linalg.lstsq(A,(Q**2).sum(1),rcond=None)[0];C=s[:3]/1000;print('centro',C*1000,'R',np.sqrt(s[3]+s[:3]@s[:3]))
loc=lambda k,P,I:pon(k,(P-C)*100,I)
for q,n,m in(('n1395','rl',22000),('n1403','rm',22000),('n1404','rs',22000),('n1400','ri',22000),('n1397','os',26000),('n1399','oi',18000),('n1402','elev',16000),('n1398','anillo',6000),('n1406','troclea',3000),('n1427','parp',26000),('n1426','orb',30000),('n3269','lagr',12000),('n3048','nII',9000),('n2262','aoft',9000)):
    P,I=carga(q,m)
    if n=='oi':   # el origen del oblicuo inferior queda a 1–1,5 mm del suelo de la órbita: los últimos 6 mm se estiran hasta el maxilar (Gray p0966)
        t=P[np.argsort(-P[:,0])[:60]];X,XI=lee('n13');cp,ds,_=trimesh.proximity.closest_point(trimesh.Trimesh(X,XI,process=False),t);k=ds.argmin();v=cp.mean(0)-t.mean(0);v*=1+.0007/np.linalg.norm(v)
        w=np.clip(1-np.linalg.norm(P-t.mean(0),axis=1)/.006,0,1);w=w*w*(3-2*w);P=P+w[:,None]*v;print('  oblicuo inferior: hueco mm',round(ds.mean()*1000,2),'→',round(trimesh.proximity.closest_point(trimesh.Trimesh(X,XI,process=False),P[np.argsort(-P[:,0])[:60]])[1].mean()*1000,2))
    loc(n,P,I)
# arteria central de la retina: dentro del globo, sobre la retina
P,I=suelda(*lee('n2248'));P=(P-C)*100
S=P[P[:,2]>-1.1];A=np.c_[2*S,np.ones(len(S))];q=np.linalg.lstsq(A,(S**2).sum(1),rcond=None)[0];c0=q[:3];R0=np.sqrt(q[3]+c0@c0);d=P-c0;r=np.linalg.norm(d,axis=1);print('esfera de la arteria',c0.round(3),'R',R0.round(3),'dispersión',np.percentile(r[P[:,2]>-1.1]-R0,[1,50,99]).round(3))
f=P[(r>R0+.05)&(r<R0+.12)&(d[:,2]<0)];pa=(f.mean(0)-c0);pa/=np.linalg.norm(pa);D0=np.array([.396,.005,-1.09]);D0/=np.linalg.norm(D0);print('papila en',pa.round(3),'→',D0.round(3))
v=np.cross(pa,D0);k=pa@D0;K=np.array([[0,-v[2],v[1]],[v[2],0,-v[0]],[-v[1],v[0],0]]);G=np.eye(3)+K+K@K/(1+k)   # giro que lleva la papila de la arteria a la del ojo HRA
u=(d/r[:,None])@G.T;e=np.where(r<R0+.03,1.099+(r-R0)*.35,1.099+.0105+(r-R0-.03));P=u*e[:,None];pon('acr',P,I)
plan=[];b=open(SAL+'oj.bin','wb');off=0
for k,P,N,I,A in piezas:
    I=np.asarray(I)
    for a in(P.astype('f4'),N.astype('f4'),I.astype('u4')): b.write(a.tobytes())
    q=len(P)*24+I.size*4;at={}
    for n,a in A.items(): b.write(a.tobytes());at[n]=[q,1 if a.ndim==1 else 3];q+=a.nbytes
    plan.append(dict(id=k,nv=len(P),ni=int(I.size),off=off,at=at));off+=q
json.dump(plan,open(SAL+'oj.json','w'));print(len(plan),'piezas',sum(p['ni'] for p in plan)//3,'triángulos')
