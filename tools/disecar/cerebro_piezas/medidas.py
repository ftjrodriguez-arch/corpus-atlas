# Medidas del GLB final (ya comprimido): cierre, caras degeneradas, orientación, solape con vecinos y tamaños. Escribe medidas.json
from base_campos import *
import itertools
F=lee('final');A=lee('encefalo');M={};G={};malos=[]
def solda(P,I):
    # une los vértices que Draco pueda haber separado (misma posición tras cuantizar)
    u,i=np.unique(np.round(P*2000).astype(int),axis=0,return_inverse=True);i=i.ravel();Q=np.zeros((len(u),3));np.add.at(Q,i,P);return Q/np.bincount(i)[:,None],i[I]
for k,(P,I) in F.items():
    Q,J=solda(P,I);deg=int(((J[:,0]==J[:,1])|(J[:,1]==J[:,2])|(J[:,0]==J[:,2])).sum());J=J[(J[:,0]!=J[:,1])&(J[:,1]!=J[:,2])&(J[:,0]!=J[:,2])]
    ar=np.linalg.norm(np.cross(Q[J[:,1]]-Q[J[:,0]],Q[J[:,2]]-Q[J[:,0]]),axis=1)/2;e=np.sort(np.r_[J[:,:2],J[:,1:],J[:,[2,0]]],1);n=np.unique(e,axis=0,return_counts=True)[1];v=np.einsum('ij,ij->i',Q[J[:,0]],np.cross(Q[J[:,1]],Q[J[:,2]])).sum()/6
    M[k]=dict(tri=len(I),bordes_abiertos=int((n==1).sum()),aristas_no_variedad=int((n>2).sum()),degeneradas=deg+int((ar<1e-8).sum()),vol_mm3=round(float(v),2),dim_mm=(Q.max(0)-Q.min(0)).round(1).tolist(),centro=Q.mean(0).round(1).tolist());G[k]=(Q,J)
    if M[k]['bordes_abiertos'] or v<=0 or M[k]['aristas_no_variedad'] or M[k]['degeneradas']: malos.append((k,M[k]['bordes_abiertos'],M[k]['aristas_no_variedad'],M[k]['degeneradas'],round(v,1)))
print('piezas',len(M),'tri',sum(m['tri'] for m in M.values()));print('con algún defecto (abiertos, no variedad, degeneradas, volumen):',malos)
# solape por volumen y profundidad máxima (rejilla) entre piezas propias y con las del atlas
CV={}
def vox(n,m,h,caja=None):
    """cada malla se rasteriza una sola vez, en una retícula común de paso h (recortada a la zona de interés)"""
    if (n,h) not in CV:
        a=np.floor(m[0].min(0)/h).astype(int)-2;q=np.ceil(m[0].max(0)/h).astype(int)+2;CV[n,h]=(a,solido(*m,a*h,h,tuple(q-a))>.5)
    return CV[n,h]
def solape(na,a,nb,b,h):
    if (np.minimum(a[0].max(0),b[0].max(0))<np.maximum(a[0].min(0),b[0].min(0))).any(): return 0,0
    (o,X),(p,Y)=vox(na,a,h),vox(nb,b,h);i=np.maximum(o,p);j=np.minimum(o+X.shape,p+Y.shape)
    if (j<=i).any(): return 0,0
    X=X[tuple(slice(u-w,v-w) for u,v,w in zip(i,j,o))];Y=Y[tuple(slice(u-w,v-w) for u,v,w in zip(i,j,p))];Z=X&Y
    if not Z.any(): return 0,0
    d=np.minimum(ni.distance_transform_edt(np.pad(X,1,mode='edge')),ni.distance_transform_edt(np.pad(Y,1,mode='edge')))[1:-1,1:-1,1:-1]*h;return round(float(Z.sum()*h**3),3),round(float(d[Z].max()),2)
der=[k for k in F if not k.endswith('_i')];ESQ=('tracto','porta','arteria');R={}
for a,b in itertools.combinations(der,2):
    if any(x in a or x in b for x in ESQ): continue
    s=solape(a,G[a],b,G[b],.14 if 'hip_' in a and 'hip_' in b else .3)
    if s[0]>0: R[a+' × '+b]=s
VE='n3000 n2979 n2992 n3005 n3004 n2977 n3009 n3022 n3034 n3418 n3036 n3379 n3377 n2984 n2986'.split()
for a in der:
    if any(x in a for x in ESQ): continue
    for b in VE:
        s=solape(a,G[a],b,suelda(*A[b]),.14 if a.startswith('hip') else .3)
        if s[0]>0: R[a+' × atlas '+b]=s
for k,s in sorted(R.items(),key=lambda x:-x[1][1]): print(f'{k:62s} {s[0]:9.2f} mm³  hondo {s[1]} mm')
# contención de los núcleos: cuánto queda fuera de la envoltura n2996
h=.14;P,I=suelda(*A['n2996']);c=comps(P,I)[0];C={}
for k in der:
    if k.startswith('hip_') and k[4:].split('_d')[0] in 'preoptico supraquiasmatico supraoptico paraventricular anterior dorsomedial ventromedial arqueado posterior lateral'.split():
        q=G[k];mn=q[0].min(0)-.5;n=tuple(np.ceil((q[0].max(0)+.5-mn)/h).astype(int));X=solido(*q,mn,h,n)>.5;Y=solido(P,c,mn,h,n)>.5;v3=cKDTree(A['n3000'][0]).query(q[0])[0].min();C[k]=dict(dentro_pct=round(100*(X&Y).sum()/X.sum(),1),dist_vertice_III_v=round(float(v3),2));print(k,C[k])
import os;json.dump(dict(bytes=os.path.getsize(T+'cerebro_piezas.glb'),piezas=M,solapes={k:dict(mm3=s[0],hondo_mm=s[1]) for k,s in R.items()},contencion=C),open(T+'medidas.json','w',encoding='utf8'),ensure_ascii=False,indent=1)
print('bytes',os.path.getsize(T+'cerebro_piezas.glb'))
