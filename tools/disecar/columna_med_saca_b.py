import trimesh,numpy as np
A=dict(np.load('tmp/atlas.npz'));sc=trimesh.load('X:/corpus atlas/unreal/CorpusAtlas/Importar/hombre/articular.glb',process=False);k0=len(A)
for nn in sc.graph.nodes_geometry:
    T,g=sc.graph[nn];k=nn.split('_')[0].split('|')[0]
    if k[1:].isdigit() and 1014<=int(k[1:])<=1036 and k+'|P' not in A: A[k+'|P']=trimesh.transform_points(sc.geometry[g].vertices,T);A[k+'|I']=np.asarray(sc.geometry[g].faces);print(k,len(A[k+'|P']))
np.savez('tmp/atlas_med.npz',**A)
