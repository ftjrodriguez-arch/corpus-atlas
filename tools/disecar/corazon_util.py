import json,numpy as np
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
from scipy.spatial import cKDTree
def lee(b):
    r=open(b+'.bin','rb').read();D={}
    for e in json.load(open(b+'.json')):
        I=np.frombuffer(r,np.uint32,e['i'][1],e['i'][0]).reshape(-1,3).astype(int);D[e['id']]={k:np.frombuffer(r,np.float32,v[1]*v[2],v[0]).reshape(-1,v[2]).astype(float) for k,v in e['at'].items()}|{'I':I}
    return D
def suelda(P,I,q=2e5):
    u,i=np.unique(np.round(P*q).astype(int),axis=0,return_inverse=True);i=i.ravel();Q=np.zeros((len(u),3));np.add.at(Q,i,P);Q/=np.bincount(i)[:,None];T=i[I];return Q,T[(T[:,0]!=T[:,1])&(T[:,1]!=T[:,2])&(T[:,0]!=T[:,2])]
def comps(P,I):
    e=np.concatenate([I[:,[0,1]],I[:,[1,2]]]);n,l=connected_components(coo_matrix((np.ones(len(e)),(e[:,0],e[:,1])),shape=(len(P),)*2),directed=False)
    L=l[I[:,0]];return [I[L==k] for k in np.unique(L)]
def bordes(I):
    """lazos de borde: listas ordenadas de vértices"""
    e=np.concatenate([I[:,[0,1]],I[:,[1,2]],I[:,[2,0]]]);s=np.sort(e,1);u,inv,c=np.unique(s,axis=0,return_inverse=True,return_counts=True);b=e[c[inv.ravel()]==1];nm=(c>2).sum()
    nx={};[nx.setdefault(a,[]).append(z) for a,z in b];L=[]
    while nx:
        a=next(iter(nx));l=[a];
        while a in nx:
            z=nx[a].pop()
            if not nx[a]: del nx[a]
            a=z
            if a==l[0]: break
            l.append(a)
        L.append(np.array(l))
    return L,nm
vol=lambda P,I:np.einsum('ij,ij->i',P[I[:,0]],np.cross(P[I[:,1]],P[I[:,2]])).sum()/6
nr=lambda v:v/(np.linalg.norm(v,axis=-1,keepdims=True)+1e-20)
def normales(P,I):
    N=np.zeros_like(P);f=np.cross(P[I[:,1]]-P[I[:,0]],P[I[:,2]]-P[I[:,0]]);[np.add.at(N,I[:,q],f) for q in range(3)];return nr(N)
