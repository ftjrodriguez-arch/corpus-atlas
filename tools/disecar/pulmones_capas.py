# Medida de la pleura. blender -b --factory-startup -P tools/disecar/pulmones_capas.py : hojas de la pleura en la malla FINAL (pulmones.glb): superficie frente a la visceral, trozos, agujeros, huecos y cruces entre capas. Uso: capas.py [glb]
import sys;import os;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)));GL=sys.argv[-1] if sys.argv[-1].endswith('.glb') else 'disecar/modelos/pulmones.glb';sys.argv=['x','--',os.environ.get('TEMP','.')]
from pulmones import *
from mathutils.bvhtree import BVHTree
H4=['p_vis','p_cav','p_par','p_rec'];LO={'D':['l_R1','l_R2','l_R3'],'I':['l_L1','l_L3']}
TU=list(ART)+list(VEN)+list(BRO);N=[h+s for s in 'DI' for h in H4]+LO['D']+LO['I']+['x_dia']+TU
D={k:v for k,v in lee(GL,N).items()};X=lee('trailers/modelos/torax.glb',HUE);D['hueso']=junta(list(X.values()));B={k:BVHTree.FromPolygons(v[0].tolist(),v[1].tolist()) for k,v in D.items()};mal=0
def topo(V,T):
    K=np.unique(V.round(3),axis=0,return_inverse=True)[1].reshape(-1)[T] if '.npz' not in str(V.dtype) else T;K=K[(K[:,0]!=K[:,1])&(K[:,1]!=K[:,2])&(K[:,2]!=K[:,0])];K=K[(K[:,0]!=K[:,1])&(K[:,1]!=K[:,2])&(K[:,2]!=K[:,0])];p=np.arange(K.max()+1)
    while 1:
        m=p[K].min(1);q=p.copy();[np.minimum.at(q,K[:,j],m) for j in range(3)];q=q[q]
        if (q==p).all():break
        p=q
    c=p[K[:,0]];o=[];ar=np.linalg.norm(np.cross(V[T[:,1]]-V[T[:,0]],V[T[:,2]]-V[T[:,0]]),axis=1)/200
    for u in np.unique(c):
        k=K[c==u];E,n=np.unique(np.sort(np.concatenate([k[:,:2],k[:,1:],k[:,[2,0]]]),1),axis=0,return_counts=True);o.append((len(k),(4-(len(np.unique(k))-len(E)+len(k)))/2,int((n!=2).sum())))
    e=np.linalg.norm(V[T]-V[np.roll(T,1,1)],axis=2).max();return ar.sum(),sorted(o)[::-1],e
def hueco(a,b):
    V,T=D[a];P=np.concatenate([V[::3],V[T].mean(1)[::3]]);d=np.array([B[b].find_nearest(p.tolist())[3] for p in P]);return np.percentile(d,[0,1,5,50]).round(2)
for s in 'DI':
    ref=topo(*D['p_vis'+s])[0]
    for h in H4:
        a,o,e=topo(*D[h+s]);bien=h=='p_rec' and len(o)==1 or len(o)==1 and .9<a/ref<(1.3 if h=='p_par' else 1.1) and o[0][1]==1;mal+=not bien
        print('CAPA',h+s,'cm2 %.0f'%a,'frente a visceral %.2f'%(a/ref),'trozos',len(o),'agujeros',[x[1] for x in o][:6],'aristas abiertas',sum(x[2] for x in o),'arista máx %.1f'%e,'' if bien else 'MAL')
    pares=[('p_vis','p_cav'),('p_cav','p_par'),('p_vis','p_par'),('p_rec','p_par'),('p_rec','p_cav'),('p_par','x_dia'),('p_rec','x_dia'),('p_par','hueso'),('p_rec','hueso')]
    for a,b in [(x+s,y+s if y[0]=='p' else y) for x,y in pares]+[(l,'p_'+q+s) for l in LO[s] for q in('vis','cav')]:
        o=B[a].overlap(B[b]);i=sorted({x[0] for x in o});c=D[a][0][D[a][1][i]].mean((0,1)).round().tolist() if i else ''
        print('PAR',a,b,'cruces',len(o),'hueco mín/1/5/50 %',hueco(a,b).tolist() if a[0]=='p' and b[0]=='p' else '',c)
    for h in H4[:3]:
        o={t:len(B[h+s].overlap(B[t])) for t in TU};print('TUBOS',h+s,{k:v for k,v in o.items() if v})
for h in('p_par','p_rec'):
    for s in 'DI':
        V=D[h+s][0];G=rejilla(V.min(0)-4,V.max(0)+4,.8);f=muestra(sdf(*D['hueso'],G,5.),G,V);print('HUESO',h+s,'puntos dentro',int((f<0).sum()),'de',len(V),'>0,3 mm',int((f<-.3).sum()),'hondo %.2f'%f.min())
CR=sum(len(B[x].overlap(B[y])) for s in 'DI' for x,y in [('p_vis'+s,'p_cav'+s),('p_cav'+s,'p_par'+s),('p_vis'+s,'p_par'+s)]+[(l,'p_vis'+s) for l in LO[s]]);print('CAPAS cruces en total',CR,'(límite 600)');mal+=CR>600
print('CAPAS MAL',mal)
