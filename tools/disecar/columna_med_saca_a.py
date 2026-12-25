# mallas del atlas para la médula: encéfalo, tronco, tálamo y pierna izquierda (solo lectura de la exportación)
import trimesh,numpy as np,json,re
B='X:/corpus atlas/unreal/CorpusAtlas/Importar/hombre/'
N={c[0]:c for c in json.load(open('X:/corpus-web-col/data/catalog.json',encoding='utf8'))}
rx=re.compile(r'^(Femur|Tibia|Fibula|Patella|Talus|Calcaneus|Navicular|Cuboid|.*cuneiform bone|.*metatarsal.*|.*phalanx.*(toe|foot|hallux).*|Rectus femoris.*|Vastus.*|Patellar ligament.*|Quadriceps.*)',re.I)
cx=set(f'n{i}' for i in list(range(3290,3378))+list(range(2899,2963))+[3378,3379,3380,3381,3382,3383,3384])
out={}
for s in('nervioso_central','oseo','muscular','articular'):
    sc=trimesh.load(B+s+'.glb',process=False)
    for nn in sc.graph.nodes_geometry:
        T,g=sc.graph[nn];k=nn.split('_')[0].split('|')[0];c=N.get(k)
        if not c or k in out: continue
        ok=(s=='nervioso_central' and (k in cx or k in('n3418','n3038','n3034','n3035','n3022','n3025','n2994','n2995')) and 'entorium' not in c[1] and 'dura' not in c[1].lower() and 'Falx' not in c[1]) or (s!='nervioso_central' and rx.match(c[1]))
        if not ok: continue
        P=trimesh.transform_points(sc.geometry[g].vertices,T)
        if s!='nervioso_central' and P[:,0].mean()<0: continue
        out[k+'|P']=P;out[k+'|I']=np.asarray(sc.geometry[g].faces);print(k,c[1],c[4],len(P),P.min(0).round(3),P.max(0).round(3))
np.savez('tmp/atlas2.npz',**out)
