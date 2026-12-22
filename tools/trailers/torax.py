# Tórax para el tráiler «pulmones»: jaula, diafragma, lóbulos, árbol bronquial y vasos pulmonares segmentarios.
# Los tubos y los lóbulos se subdividen (Loop). TEXCOORD_0: u = distancia por dentro del árbol desde su raíz (÷0,35 m), v = segmento (n.º/32).
# Uso: python torax.py ; node encefalo.js <salida.glb> X:/tmp/corpus-v173/TRAILERS/a/enc/tor
import json,re,os,sys,numpy as np,trimesh
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)));from fusion import *
from scipy import ndimage as ni
from scipy.spatial import cKDTree
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import dijkstra,connected_components
D='X:/tmp/corpus-v173/TRAILERS/modelos/_dump/';SAL='X:/tmp/corpus-v173/TRAILERS/a/enc/';M={m['id']:m for m in json.load(open(D+'meta.json',encoding='utf8'))}
def lee(m):
    a=np.fromfile(D+m['f'],dtype=np.float32,count=m['nv']*6).reshape(2,-1,3);return a[0].copy(),a[1].copy(),np.fromfile(D+m['f'],dtype=np.uint32,offset=m['nv']*24).reshape(-1,3)
def suelda(P,I):
    _,pri,inv=np.unique(np.round(P*2e5).astype(np.int64),axis=0,return_index=True,return_inverse=True);J=inv.reshape(-1)[I];J=J[(J[:,0]!=J[:,1])&(J[:,1]!=J[:,2])&(J[:,0]!=J[:,2])];return P[pri].astype(float),J.astype(np.int64)
def loop(P,I,n):
    P,I=suelda(P,I)
    for _ in range(n):
        try: P,I=trimesh.remesh.subdivide_loop(P*1000,I);P=P/1000
        except Exception as e: print('sin loop',e);P,I=trimesh.remesh.subdivide(P,I)
    return np.asarray(P),np.asarray(I)
sis={'bro':[k for k,m in M.items() if m['sis']=='respiratorio' and re.search('bronch|Trachea$',m['en'])and not m['oculta']],
 'art':['n2081','n2105','n2716']+[k for k,m in M.items() if re.search('(segmental|lobar|lingular|basal).* artery of (right|left) lung',m['en'])],
 'ven':['n2106','n2718','n2719','n2720']+[k for k,m in M.items() if re.search('vein of (right|left) lung',m['en'])]}
raiz={'bro':[0,1.461,.012],'art':[.02,1.317,.035],'ven':[.012,1.31,-.012]};piezas=[]
for s,ids in sis.items():
    L=[(k,*loop(*[lee(M[k])[q] for q in(0,2)],1 if M[k]['nv']>500 else 2)) for k in ids];P=np.concatenate([l[1] for l in L]);o=np.cumsum([0]+[len(l[1]) for l in L]);pid=np.repeat(np.arange(len(L)),np.diff(o));E=np.concatenate([l[2]+a for l,a in zip(L,o)])
    e=np.concatenate([E[:,[0,1]],E[:,[1,2]],E[:,[2,0]]]);w=np.linalg.norm(P[e[:,0]]-P[e[:,1]],axis=1)+1e-7
    nc,cc=connected_components(coo_matrix((w,(e[:,0],e[:,1])),shape=(len(P),)*2),directed=False);st=np.arange(0,len(P),2);t=cKDTree(P[st]);pr=t.query_pairs(.004,output_type='ndarray');pr=st[pr];pr=pr[cc[pr[:,0]]!=cc[pr[:,1]]];w2=np.linalg.norm(P[pr[:,0]]-P[pr[:,1]],axis=1)+.0005
    G=coo_matrix((np.r_[w,w2],(np.r_[e[:,0],pr[:,0]],np.r_[e[:,1],pr[:,1]])),shape=(len(P),)*2).tocsr();r=np.linalg.norm(P-np.array(raiz[s]),axis=1);src=np.argsort(r)[:20] if s!='ven' else np.flatnonzero(r<.032);d=dijkstra(G,directed=False,indices=src,min_only=True);bad=~np.isfinite(d);print(s,len(L),'sin unir',sorted({L[i][0]+' '+M[L[i][0]]['en'] for i in np.unique(pid[bad])}),'max',np.nanmax(d[~bad]).round(3))
    if bad.any(): _,j=cKDTree(P[~bad]).query(P[bad]);d[bad]=d[~bad][j]
    for i,l in enumerate(L):
        Q=l[1];piezas.append((l[0],Q,normales(Q,l[2]),l[2],np.stack([np.clip(d[o[i]:o[i+1]]/.35,0,1),np.full(len(Q),(i%32+.5)/32)],1)))
for k,m in M.items():
    e=m['en']
    if m['oculta']: continue
    if re.search(r'lobe of (right|left) lung',e):   # la malla de origen trae hilos sueltos: se rasteriza (0,6 mm), se abre 1,1 mm, se queda el trozo mayor y se rehace la superficie
        P,_,I=lee(m);h=.0006;o=P.min(0)-.006;n=tuple(np.ceil((P.max(0)+.006-o)/h).astype(int));F=solido(P,I,o,h,n);B=ni.distance_transform_edt(F>.5)*h>.0011;B=ni.distance_transform_edt(~B)*h<.0022;F=F*B;l,_=ni.label(F>.5);F[l!=1+np.argmax(np.bincount(l.ravel())[1:])]=0;V,T=red(ni.gaussian_filter(F,1.2),o,h);V=suave(V,T,4);V,T=decima(V,T,70000);print(m['en'],len(T),V.min(0).round(3),V.max(0).round(3));piezas.append((k,V,normales(V,T),T,None))
    elif re.search(r'^Diaphragm$',e) and m['sis']=='muscular': P,_,I=lee(m);P,I=suelda(P,I);P,I=decima(P,I,60000);piezas.append((k,P,normales(P,I),I,None))
    elif m['sis'] in('oseo',) and re.search(r'rib$|costal cartilage|sternum|xiphoid|^vertebra T',e,re.I): P,_,I=lee(m);P,I=suelda(P,I);n0=len(I);P,I=decima(P,I,9000 if 'ert' in e else (3000 if 'artil' in e else 7000));piezas.append((k,P,normales(P,I),I,None))
    elif k=='h27': P,N,I=lee(m);piezas.append((k,P.astype(float),N.astype(float),I.astype(np.int64),None))
plan=[];b=open(SAL+'tor.bin','wb');off=0
for k,P,N,I,H in piezas:
    for a in(P.astype('f4'),N.astype('f4'),I.astype('u4')): b.write(a.tobytes())
    if H is not None: b.write(H.astype('f4').tobytes())
    plan.append(dict(id=k,nv=len(P),ni=int(I.size),off=off,uv=H is not None));off+=len(P)*24+I.size*4+(len(P)*8 if H is not None else 0)
json.dump(plan,open(SAL+'tor.json','w'));print(len(plan),sum(p['ni'] for p in plan)//3)
