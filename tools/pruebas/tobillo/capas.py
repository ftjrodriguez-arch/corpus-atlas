"""python capas.py volcado.json [...]: puerta de capas del tobillo. Para cada volcado, lado y ángulo (mm y %):
fuera T/B: % de la cara de la banda B (muestra de 0,7 mm) que tiene delante el tendón T: un rayo desde cada punto hacia fuera corta T a menos de 15 mm.
  Detecta un tendón entero por delante de la banda, que «ret dentro de» no ve. | corte T/B: mayor hondura de la banda dentro del tendón
hueso T: mayor hondura del tendón (o de la arteria y el nervio de delante) en el hueso | arruga T: salto del desplazamiento entre vértices vecinos, mm por mm
  de arista (p95), a más de 5 cm sobre el tobillo: el vientre ha de quedar liso | estir: aristas (p99, máx) | sobre: de la banda, % en hueso y hondura"""
import json,sys,numpy as np,trimesh
np.seterr(all="ignore")
from scipy.spatial import cKDTree
RI='Inferior extensor retinaculum of ankle';RS='Superior extensor retinaculum of ankle';RF='Flexor retinaculum of ankle';HU=['Tibia','Fibula','Talus','Calcaneus','Navicular bone','Medial cuneiform bone','Cuboid bone']
EX=['Tibialis anterior muscle','Extensor hallucis longus','Extensor digitorum longus','Tendon of extensor digitorum longus','Fibularis tertius muscle'];VF=['Tendon sheath of tibialis posterior muscle','Tendon sheath of flexor digitorum longus','Tendon sheath of flexor hallucis longus','Flexor digitorum longus','Tibialis posterior muscle','Flexor hallucis longus','Tibial nerve','Posterior tibial artery','Posterior tibial veins'];VD=['Anterior tibial artery','Dorsalis pedis artery','Deep fibular nerve']
AB={'Tibialis anterior muscle':'TA','Extensor hallucis longus':'ELDG','Extensor digitorum longus':'ELD','Tendon of extensor digitorum longus':'tELD','Fibularis tertius muscle':'P3','Tendon sheath of tibialis posterior muscle':'vTP','Tendon sheath of flexor digitorum longus':'vFLD','Tendon sheath of flexor hallucis longus':'vFLDG','Flexor digitorum longus':'FLD','Tibialis posterior muscle':'TP','Flexor hallucis longus':'FLDG','Tibial nerve':'nervio','Posterior tibial artery':'arteria','Posterior tibial veins':'venas','Anterior tibial artery':'aTA','Dorsalis pedis artery':'aDP','Deep fibular nerve':'nPP',RI:'RI',RS:'RS',RF:'RF'}
def W(Q,T):
    r=np.zeros(len(Q),bool);lo,hi=T.reshape(-1,3).min(0),T.reshape(-1,3).max(0)
    for i in np.flatnonzero(((Q>lo)&(Q<hi)).all(1)):
        a,b,d=(T[:,j]-Q[i] for j in range(3));la,lb,ld=(np.linalg.norm(v,axis=1) for v in(a,b,d));r[i]=abs(np.arctan2((a*np.cross(b,d)).sum(1),la*lb*ld+(a*b).sum(1)*ld+(b*d).sum(1)*la+(d*a).sum(1)*lb).sum())>np.pi
    return r
def hondo(q,B):
    i=W(q,B.triangles);return (0,0.) if not i.any() else (i.sum(),np.linalg.norm(q[i]-trimesh.proximity.closest_point(B,q[i])[0],axis=1).max())
def mide(D):
    G={}
    for x in D['M']:
        if x['I']and(x['en']in AB or x['en']in HU):G[x['en']]=trimesh.Trimesh(np.array(x['P']).reshape(-1,3),np.array(x['I']).reshape(-1,3),process=False)
    R={x['en']:np.array(x['R']).reshape(-1,3) for x in D['M']};o={};HB=np.vstack([G[h].sample(4000,seed=1) for h in HU]);kb=cKDTree(HB)
    for B,TS in((RI,EX+VD),(RS,EX+VD[::2]),(RF,VF)):
        b=G[B];q=b.sample(int(b.area/.5),seed=2);u=q-HB[kb.query(q,k=40)[1]].mean(1);u/=np.linalg.norm(u,axis=1)[:,None]
        for t in TS:
            T=G[t];hit=T.ray.intersects_location(q+u*.05,u,multiple_hits=False);l=np.linalg.norm(hit[0]-q[hit[1]],axis=1) if len(hit[0]) else np.zeros(0);o[f'fuera {AB[t]}/{AB[B]} %']=100*(l<15).sum()/len(q);o[f'corte {AB[t]}/{AB[B]}']=hondo(q,T)[1]
    for t in EX+VD+VF+[RI,RF]:
        T=G[t];q=T.sample(min(9000,int(T.area/1.)),seed=3);q=q[(abs(q[:,1])<90)&(q[:,2]<60)];o['hueso '+AB[t]]=max(hondo(q,G[h])[1] for h in HU)
    for t in EX+[RI,RF]+VD+VF:
        P,I=np.asarray(G[t].vertices),np.asarray(G[t].faces);r=R[t];E=np.unique(np.sort(np.vstack([I[:,:2],I[:,1:],I[:,[2,0]]]),1),axis=0);a=np.linalg.norm(r[E[:,0]]-r[E[:,1]],axis=1);l=np.linalg.norm(P[E[:,0]]-P[E[:,1]],axis=1);g=a>.5;f=(l/a)[g];o['estir p99 '+AB[t]]=np.percentile(f,99);o['estir máx '+AB[t]]=f.max()
        if t in EX and (k:=g&(r[E[:,0],1]>50)).any():u=P-r;o['arruga '+AB[t]]=np.percentile(np.linalg.norm(u[E[k,0]]-u[E[k,1]],axis=1)/a[k],95)
    for a,b in(('Tibial nerve','Tendon sheath of flexor digitorum longus'),('Tibial nerve','Tendon sheath of flexor hallucis longus'),('Posterior tibial artery','Tendon sheath of flexor digitorum longus'),('Posterior tibial veins','Tendon sheath of flexor digitorum longus'),('Tibial nerve','Posterior tibial artery')):
        o[f'dentro {AB[a]} en {AB[b]}']=hondo(G[a].sample(3000,seed=4),G[b])[1]
    return o
def uno(a):
    f,k=a;D=json.load(open(f));return mide(D[k]) if k in D else None
if __name__=='__main__':
    from multiprocessing import Pool
    np.seterr(all='ignore');F=sys.argv[1:];ks=list(json.load(open(F[-1])))
    with Pool(12) as p:V=p.map(uno,[(f,k) for k in ks for f in F],chunksize=1)
    n=list(V[-1]);print(f'{"":26}'+''.join(f'{k:>19}' for k in ks))
    for f in n:print(f'{f:26}'+''.join(f"{' > '.join('%.*f'%(2 if f[:3] in('arr','est') else 1,y[f]) if y else '-' for y in V[j*len(F):(j+1)*len(F)]):>19}" for j,k in enumerate(ks)))
