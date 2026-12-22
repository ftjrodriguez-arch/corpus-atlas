# Tubo digestivo para el tráiler «digestion»: piezas del atlas (volcado de tools/trailers) subdivididas (Loop) y, en los órganos huecos,
# una segunda superficie interior (mucosa, con pliegues ESQUEMÁTICOS: longitudinales en el estómago, circulares en el duodeno).
# Atributos: _ax = del vértice al eje del tubo (m), _u = posición a lo largo del tubo 0–1. Los ejes salen de micro/digestion.json.
# Uso: python digestion.py ; node empaqueta.js <salida.glb> <carpeta>/dig
import json,os,sys,numpy as np,trimesh
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)));from fusion import *
from scipy.spatial import cKDTree
from scipy import ndimage as ni
from scipy.ndimage import gaussian_filter1d
R=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../');D='X:/tmp/corpus-v173/TRAILERS/modelos/_dump/';SAL=sys.argv[1] if len(sys.argv)>1 else 'X:/tmp/corpus-v173/TRAILERS/e/mod/';os.makedirs(SAL,exist_ok=True)
M={m['id']:m for m in json.load(open(D+'meta.json',encoding='utf8'))};X=json.load(open(R+'micro/digestion.json',encoding='utf8'))['extra']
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
def eje(n):
    e=X[n];P=np.array(e['P'] if isinstance(e,dict) else e,float)/1000+[0,1,.02];d=np.r_[0,np.cumsum(np.linalg.norm(np.diff(P,axis=0),axis=1))];s=np.linspace(0,d[-1],int(d[-1]/.001)+2);return gaussian_filter1d(np.stack([np.interp(s,d,P[:,i]) for i in range(3)],1),4,axis=0,mode='nearest')
def al_eje(P,C):
    """vector al eje y posición; el eje se suaviza con los 9 puntos más cercanos para que no haya saltos"""
    d,j=cKDTree(C).query(P,k=9);w=1/(d**4+1e-14);w/=w.sum(1)[:,None];return (C[j]*w[:,:,None]).sum(1)-P,(j*w).sum(1)/(len(C)-1)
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
def rehace(P,I,h,meta,it=6,tubo=None):
    """superficie nueva y lisa a partir del volumen (para piezas remendadas); tubo=(puntos,radios) se suma al volumen"""
    o=P.min(0)-.006;z=P.max(0)+.006
    if tubo is not None: o=np.minimum(o,tubo[0].min(0)-.016);z=np.maximum(z,tubo[0].max(0)+.016)
    n=tuple(np.ceil((z-o)/h).astype(int));F=solido(P,I,o,h,n)
    if tubo is not None:
        G=np.stack(np.meshgrid(*[o[i]+(np.arange(n[i])+.5)*h for i in range(3)],indexing='ij'),-1).reshape(-1,3);d,j=cKDTree(tubo[0]).query(G,distance_upper_bound=.016);q=np.isfinite(d);t=np.zeros(len(G),np.float32);t[q]=np.clip(.5+(tubo[1][j[q]]-d[q])/h,0,1);F=np.maximum(F,t.reshape(n))
    V,T=red(ni.gaussian_filter(F,1.6),o,h);V=suave(V,T,it);return decima(V,T,meta)
def base(ax):  # dos direcciones perpendiculares para medir el ángulo alrededor del eje
    d=-ax/(np.linalg.norm(ax,axis=1)[:,None]+1e-9);return d
rng=np.random.default_rng(4);OF=rng.random(8)*9
def interior(k,P,I,ax,u,g,f):
    """cara interior: se mete g metros por la normal y se le suma el relieve f (m, hacia la luz)"""
    N=normales(P,I);Q=P-N*g
    for _ in range(1): Q=suave(Q,I,2)
    r=f(Q,ax,u,N);pon(k+'_i',Q-N*r[:,None],I[:,::-1],ax,u,r)
# estómago: pliegues longitudinales, sinuosos, sobre todo en el cuerpo
# la malla del atlas acaba en un cono cerrado junto al esófago: se une con él por el cardias (Gray p0336) siguiendo los dos ejes del atlas
C=eje('est');EB=eje('eso')[:46][::-1];NK=len(EB);C=np.concatenate([EB,C[2:]]);C=np.stack([np.r_[gaussian_filter1d(C[:NK+40,i],7,mode='nearest'),C[NK+40:,i]] for i in range(3)],1)
P,I=carga('n3496',30000,True);q=NK+26;P,I=rehace(P,I,.0009,110000,tubo=(C[:q],np.interp(np.arange(q),[0,NK-12,NK+4,q],[.0086,.0088,.0105,.0150])));ax,u=al_eje(P,C);u=(u*(len(C)-1)-NK)/(len(C)-1-NK);pon('n3496',P,I,ax,u)  # u<0 = tramo del esófago
T=np.gradient(C,axis=0);T=gaussian_filter1d(T,6,axis=0);T/=np.linalg.norm(T,axis=1)[:,None]
b1=np.zeros_like(T);v=np.array([0,0,1.])
for i in range(len(T)): v=v-T[i]*v.dot(T[i]);v/=np.linalg.norm(v);b1[i]=v
b2=np.cross(T,b1)
def ang(ax,u):
    j=np.clip((NK+u*(len(b1)-1-NK)).round().astype(int),0,len(b1)-1);return np.arctan2(-(ax*b2[j]).sum(1),-(ax*b1[j]).sum(1))
def ruga(Q,ax,u,N):
    a=ang(ax,u)+.22*np.sin(u*23+1)+.13*np.sin(u*47+2.3+3*np.cos(ang(ax,u)));w=.5+.5*np.cos(a*15+1.3*np.sin(u*17));w2=.5+.5*np.cos(a*9+1.7*np.sin(u*13+2));m=np.clip((w**1.4)*.7+(w2**2)*.5,0,1.2);return .0035*m*(.45+.55*np.clip(1.3-1.1*u,0,1))*np.clip(.45+(u+.02)/.10*.55,.30,1)
interior('n3496',P,I,ax,u,.0035,ruga)
# duodeno, yeyuno e íleon
C=eje('duo');P,I=carga('n3497',60000,True);ax,u=al_eje(P,C);pon('n3497',P,I,ax,u);L=len(C)*.001
interior('n3497',P,I,ax,u,.0016,lambda Q,ax,u,N:.0021*np.clip(np.cos(u*L/.0052*2*np.pi+1.2*np.sin(ax[:,0]*500)+.8*np.sin(ax[:,2]*400)),0,1)**1.5)
C=eje('jej');P,I=carga('n3498',60000);ax,u=al_eje(P,C);pon('n3498',P,I,ax,u);P,I=carga('x233',44000);pon('x233',P,I)
# colon: cada tramo con su eje; u va de 0 a 1 de ciego a recto
C=eje('col')
for k,m in(('x234',20000),('n3504',52000),('n3506',66000),('n3505',50000),('n3503',30000),('xRect',30000)):
    P,I=carga(k,m);ax,u=al_eje(P,C);pon(k,P,I,ax,u);interior(k,P,I,ax,u,.0018,lambda Q,ax,u,N:np.zeros(len(Q)))
for k in('n3501','n3500','n3502'): P,I=carga(k,14000);ax,u=al_eje(P,C);pon(k,P,I,ax,u)
for k,m in(('n3499',9000),('xAnal',9000),('n3515',60000),('n3516',24000),('n3517',22000),('n3520',50000),('n3518',18000),
  ('n3479',12000),('n3521',14000),('n17',9000),('n38',18000),('n39',8000),('n16',30000),('n13',14000),('n162',14000),('n14',4000),('n163',4000),('n161',3000),('n3480',24000),
  ('n9',9000),('n158',2000),('n40',2500),('n184',2500),('n1502',9000),('n1503',9000),('n1504',6000),('n1505',6000),('n1506',8000),('n1507',8000)): P,I=carga(k,m);pon(k,P,I)
for k in [q for q,m in M.items() if m['sis']=='oseo' and m['en'].startswith(('Upper ','Lower ')) or M[q]['en'] in('Atlas (C1)','Axis (C2)','Occipital bone','Sphenoid bone')or(M[q]['en'].startswith('Vertebra C'))]:
    if M[k]['oculta']: continue
    P,I=carga(k,2600 if M[k]['en'].startswith(('Upper','Lower')) else 9000);pon(k,P,I)
# esqueleto de referencia para el plano final (muy simplificado)
for q,m in M.items():
    e=m['en'];
    if m['sis']!='oseo' or m['oculta'] or q in {z[0] for z in piezas}: continue
    n=3400 if e.startswith(('Vertebra T','Vertebra L')) else 1500 if e.endswith('rib') else 900 if 'costal cart' in e.lower() else 6000 if e in('Hip bone','Sacrum','Frontal bone','Parietal bone','Temporal bone') else 2500 if e.startswith(('Body of sternum','Manubrium','Sternum','Zygomatic','Nasal bone')) else 0
    if n: P,I=carga(q,n);pon(q,P,I)
# tráquea: pared con luz
P,I=carga('n3522',22000);pon('n3522',P,I);interior('n3522',P,I,np.zeros_like(P),np.zeros(len(P)),.0016,lambda Q,ax,u,N:np.zeros(len(Q)))
# velo del paladar y úvula (n3479) en un solo volumen macizo: así el corte sagital sale con una sola cara, continua hasta la úvula
h=.00035;L=[orienta(*suelda(*lee(k))) for k in('n3597','n3479')];o=np.minimum(*[P.min(0) for P,_ in L])-.006;n=tuple(np.ceil((np.maximum(*[P.max(0) for P,_ in L])+.006-o)/h).astype(int))
B=np.maximum(*[solido(P,I,o,h,n) for P,I in L])>.45;d=ni.distance_transform_edt(~B)*h;B=ni.distance_transform_edt(d<=.0016)*h>.0016  # cierre de 1,6 mm: une las dos piezas y rellena el pliegue
B=ni.binary_opening(B,iterations=2);l,_=ni.label(B);B=l==1+np.argmax(np.bincount(l.ravel())[1:]);V,T=red(ni.gaussian_filter(B.astype(np.float32),1.4),o,h);V=suave(V,T,4);V,T=decima(V,T,16000);pon('n3597',V,T)
# lengua maciza: la del atlas es una cáscara; se rellena con el geniogloso, el genihioideo y el milohioideo (corte sagital completo) y se resta la mandíbula
from scipy import ndimage as ni
h=.0005;o=np.array([-.024,1.488,.012]);n=(96,112,156);F=np.zeros(n,np.float32)
for k in('n3493','n1472','n1473','n1490','n1493','n1488','n1491'):
    P,I=orienta(*suelda(*lee(k)));F=np.maximum(F,solido(P,I,o,h,n))
B=F>.4;man=solido(*orienta(*suelda(*lee('n16'))),o,h,n)>.3;dk=ni.iterate_structure(ni.generate_binary_structure(2,1),14)
for i in range(n[0]):
    if B[i].sum()>50: B[i]=ni.binary_fill_holes(ni.binary_closing(np.pad(B[i],20),dk)[20:-20,20:-20]|B[i])
for i in range(n[2]): B[:,:,i]=ni.binary_fill_holes(ni.binary_closing(np.pad(B[:,:,i],20),dk)[20:-20,20:-20]|B[:,:,i])
for i in range(n[1]): B[:,i]=ni.binary_fill_holes(ni.binary_closing(np.pad(B[:,i],20),dk)[20:-20,20:-20]|B[:,i])
B=ni.binary_fill_holes(B)
B&=~ni.binary_dilation(man,iterations=1);B=ni.binary_opening(B,iterations=3);l,_=ni.label(B);B=l==1+np.argmax(np.bincount(l.ravel())[1:])
V,T=red(ni.gaussian_filter(B.astype(np.float32),1.6),o,h);V=suave(V,T,4);V,T=decima(V,T,46000);pon('n3493',V,T)
# ejes de los conductos biliar y pancreático (mm, para trailers/digestion.js)
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import dijkstra
for q,r0,nb in(('n3517',[-.033,1.160,.036],16),('n3518',[.066,1.146,.01],16)):
    P,I=suelda(*lee(q));e=np.concatenate([I[:,[0,1]],I[:,[1,2]],I[:,[2,0]]]);G=coo_matrix((np.linalg.norm(P[e[:,0]]-P[e[:,1]],axis=1)+1e-7,(e[:,0],e[:,1])),shape=(len(P),)*2).tocsr();a=np.argmin(np.linalg.norm(P-r0,axis=1));d=dijkstra(G,directed=False,indices=a);g=np.isfinite(d);t=np.linspace(0,d[g].max(),nb+1);print('EJE',q,round(d[g].max()*1000),g.mean().round(2),[[round(float(v)*1000,1) for v in P[g&(d>=t[i])&(d<=t[i+1])].mean(0)] for i in range(nb) if (g&(d>=t[i])&(d<=t[i+1])).any()])
plan=[];b=open(SAL+'dig.bin','wb');off=0
for k,P,N,I,A in piezas:
    I=np.asarray(I)
    for a in(P.astype('f4'),N.astype('f4'),I.astype('u4')): b.write(a.tobytes())
    q=len(P)*24+I.size*4;at={}
    for n,a in A.items(): b.write(a.tobytes());at[n]=[q,1 if a.ndim==1 else 3];q+=a.nbytes
    plan.append(dict(id=k,nv=len(P),ni=int(I.size),off=off,at=at));off+=q
json.dump(plan,open(SAL+'dig.json','w'));print(len(plan),'piezas',sum(p['ni'] for p in plan)//3,'triángulos')
