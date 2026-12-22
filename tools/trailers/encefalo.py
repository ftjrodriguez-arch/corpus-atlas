# Encéfalo para el tráiler «cerebro»: une la corteza por lóbulo y lado, suelda las normales entre giros vecinos y guarda en TEXCOORD_0
# u = hondura (0 cresta del giro … 1 fondo del surco, medida sobre la malla a 2 y 5 mm) y v = 0. Añade las arterias del encéfalo sin decimar.
# Uso: python encefalo.py  (lee el volcado X:/tmp/corpus-v173/TRAILERS/modelos/_dump de preparar.py) y después node encefalo.js
import json,re,os,numpy as np
from scipy.spatial import cKDTree
D='X:/tmp/corpus-v173/TRAILERS/modelos/_dump/'; SAL='X:/tmp/corpus-v173/TRAILERS/a/enc'; os.makedirs(SAL,exist_ok=True)
M=json.load(open(D+'meta.json',encoding='utf8'))
def lee(m):
    a=np.fromfile(D+m['f'],dtype=np.float32,count=m['nv']*6).reshape(2,-1,3); return a[0].copy(),a[1].copy(),np.fromfile(D+m['f'],dtype=np.uint32,offset=m['nv']*24).reshape(-1,3)
LOB=[('lim',r'^Cingulate g|Parahippocampal|^Cingulate sulcus'),('pre',r'^Precentral gyrus'),('par',r'^Postcentral|Supramarginal|Angular gyrus|Superior parietal|Precuneus|Intraparietal|Subparietal|Jensen|^Insula \(Sub'),
 ('occ',r'Occipital pole|^Cuneus|Lingual|Calcarine|occipital gyr|Lunate|Transverse occipital|Anterior occipital|Posterior transverse collateral|Parieto-occipital sulcus'),
 ('tem',r'[Tt]emporal|Collateral|Lat_Fis-post'),('ins',r'Circular sulcus'),('fro',r'frontal|frontopolar|Orbital|Olfactory sulcus|Straight gyrus|[Pp]recentral sulcus|Paracentral|Central sulcus|Lat_Fis-ant')]
NO=re.compile(r'n3\d\d\d$')
ART=r'cerebral artery|communicating artery|basilar artery|cerebellar artery|callosal artery|callosomarginal|central sulcus|precentral sulcus|parietal (artery|branches)|prefrontal artery|frontobasal|orbitofrontal|temporal branch|angular gyrus|postcentral arterial|temporo-occipital branch|occipital artery$|striate|internal carotid|vertebral artery|spinal artery|Parieto-occipital artery'
grupos={};suel=[];hechas=set()
for m in M:
    if m['oculta'] or m['id'] in hechas: continue
    c=(np.array(m['mn'])+np.array(m['mx']))/2
    if m['sis']=='nervioso_central' and c[1]>1.53 and not re.match(r'n34[234]\d$',m['id']):
        l=next((k for k,r in LOB if re.search(r,m['en'])),None)
        if l and not re.search('White|radiation|lunar lobule|angular lobule|of cerebellum|central lobule|Gracile|Biventral',m['en']): grupos.setdefault('cx_%s_%s'%(l,m['lado'][:1]),[]).append(m);hechas.add(m['id']);continue
        if re.match(r'^(x|h|k)',m['id']) or re.search('eyeball|retina|cornea|lens|dura|falx|lacrimal|Vestibule|Cochlea|tympanic|Auditory tube|Sclera|Vitreous|Iris|tentorium|Cauda equina|nucle[iu]s? (of|ambig|nerve)|vestibular nuclei|cochlear nucleus|salivatory|spinal|Medial.*ganglion',m['en'],re.I): continue
        suel.append(m);hechas.add(m['id'])
    elif m['sis']=='arterial' and re.search(ART,m['en'],re.I) and m['mn'][1]>1.4 and not re.search('meningeal|ophthalmic|spermatic|deep temporal|superficial temporal|Occipital artery$',m['en']) : suel.append(m);hechas.add(m['id'])
    elif m['sis']=='arterial' and re.search('(Medial|Lateral) occipital artery',m['en']): suel.append(m);hechas.add(m['id'])
    elif m['sis']=='endocrino' and re.search('hypophysis|pineal',m['en'],re.I): suel.append(m);hechas.add(m['id'])
    elif m['id'] in('n3048','n3049'): suel.append(m);hechas.add(m['id'])
for k,v in sorted(grupos.items()): print(k,[m['id']+' '+m['en'][:28] for m in v])
# corteza: cada hemisferio se funde en una sola superficie (rejilla de 0,45 mm); los lóbulos, como sólidos sueltos para el plano que los separa
import sys;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)));from fusion import *
piezas=[];H=.00045
def une(mm,o,n):
    import hashlib;c=SAL+'/r_'+hashlib.md5((' '.join(m['id'] for m in mm)+str(n)+str(H)).encode()).hexdigest()[:12]+'.npy'
    if os.path.exists(c): return np.load(c)
    F=np.zeros(n,np.float32)
    for m in mm: P,N,I=lee(m);F=np.maximum(F,solido(P,I,o,H,n))
    np.save(c,F);return F
bola=lambda r:np.linalg.norm(np.mgrid[-r:r+1,-r:r+1,-r:r+1],axis=0)<=r
for lado in 'd':  # el lado izquierdo del modelo es la imagen especular exacta del derecho (comprobado vértice a vértice): se genera uno y se refleja
    ks=[k for k in grupos if k.endswith(lado)];tod=[m for k in ks for m in grupos[k]];mn=np.min([m['mn'] for m in tod],0)-.004;mx=np.max([m['mx'] for m in tod],0)+.004;n=tuple(np.ceil((mx-mn)/H).astype(int));o=mn
    G={k:une(grupos[k],o,n) for k in ks};F=np.maximum.reduce(list(G.values()));lab=np.argmax(np.stack(list(G.values())),0)
    F=np.maximum(F,ni.grey_closing(F,size=(3,3,3)));ix=ni.distance_transform_edt(F<.5,return_distances=False,return_indices=True);lab=lab[tuple(ix)];F=ni.gaussian_filter(F,.8)
    # hondura: distancia a la envolvente (cierre con bola de 7 mm hecho por distancias)
    DD=F>.5;ra=7/.45;ext=ni.distance_transform_edt(~DD)>ra;env=ni.distance_transform_edt(~ext)>ra;hon=ni.distance_transform_edt(env)*.45  # mm bajo la envolvente
    bl=ni.gaussian_filter(F,3.2)  # concavidad local
    def saca(k,V,T,meta):
        V,T=decima(suave(V,T,2),T,meta);N=normales(V,T);q=((V-o)/H-.5).T;h=np.clip(ni.map_coordinates(hon,q,order=1,mode='nearest')/9,0,1);c=np.clip((ni.map_coordinates(bl,q,order=1,mode='nearest')-.25)/.6,0,1);piezas.append((k,V,N,T,np.stack([h,c],1)));print(k,len(V),len(T))
    # hemisferio macizo (corteza + sustancia blanca) y, dentro, la sustancia blanca: a 2,7 mm de la superficie (espesor cortical esquemático)
    by={m['id']:m for m in suel};wid='n3369' if lado=='d' else 'n2983';W=une([by[wid]],o,n);prof=une([m for m in suel if re.search(r'^(Thalamus|Caudate|Putamen|Globus|Corpus callosum|Lateral ventricle|Third ventricle|Fornix|Hippocampus|Amygdaloid|Hypothalamus|Septum|Optic tract|Midbrain|Base of ped)',m['en'])],o,n)
    CX=np.maximum.reduce(list(G.values()));S0=ni.grey_closing(np.maximum(CX,W),size=(5,5,5));S0=np.maximum(S0,(ni.binary_fill_holes((S0>.5)|(prof>.5))&~(prof>.5)).astype(np.float32))
    fu0=ni.distance_transform_edt((S0>.5)|(prof>.5))*.45;S=np.maximum(CX,np.clip(.5+(fu0-7)/.9,0,1));pf=ni.distance_transform_edt(prof<.5)*.45;S=np.maximum(S,S0*np.clip(.5+(5-pf)/.9,0,1))  # los huecos entre giros quedan abiertos hasta 7 mm
    e,k=ni.label(S>.5);S[(e>0)&(e!=1+np.argmax(np.bincount(e.ravel())[1:]))]=0;SS=ni.gaussian_filter(S,.75)
    D2=SS>.5;ex2=ni.distance_transform_edt(~D2)>ra;hon=ni.distance_transform_edt(ni.distance_transform_edt(~ex2)>ra)*.45;bl=ni.gaussian_filter(SS,3.2);sv=(hon,bl)
    V,T=red(SS,o,H);saca('hem_'+lado,V,T,170000)
    fu=ni.distance_transform_edt((SS>.5)|(prof>.5))*.45;dp=ni.distance_transform_edt(prof<.5)*.45;w=np.clip(.5+(fu-2.7)/.9,0,1);w=np.maximum(w,np.clip(.5+(4-dp)/.9,0,1));w=np.minimum(ni.gaussian_filter(w,.8),np.clip(SS*1.,0,1));w[ni.distance_transform_edt(SS>.5)<1]=0
    V,T=red(ni.gaussian_filter(w,.5),o,H);saca('wm_'+lado,V,T,110000)
    for i,k in enumerate(ks):
        if k[3:6] in('ins',): continue
        L=(lab==i)if k[3:6]!='fro' else((lab==i)|(lab==ks.index('cx_ins_'+lado)))
        if k[3:6]=='pre': continue
        if k[3:6]=='fro': L=L|(lab==ks.index('cx_pre_'+lado))
        w=ni.gaussian_filter(L.astype(np.float32),.9);V,T=red(np.minimum(F,w),o,H);saca(k,V,T,46000 if k[3:6]!='lim' else 22000)
    k='cx_pre_'+lado;w=ni.gaussian_filter((lab==ks.index(k)).astype(np.float32),.9);V,T=red(np.minimum(F,w),o,H);saca(k,V,T,12000)
for k,V,N,T,h in list(piezas): piezas.append((k[:-1]+'i',V*[-1,1,1],N*[-1,1,1],T[:,::-1].copy(),h))
# cerebelo fundido, con las folias labradas en la superficie (dirección transversal, paso ≈1,5 mm: textura esquemática sobre los lobulillos del modelo)
CB=re.compile(r'lunar lobule|angular lobule|central lobule|Gracile lob|Biventral|Tonsil|Flocculus$|vermis$|Declive|Culmen|Central lobule|Lingula of cereb|Uvula|Nodule|Pyramis|Folium|Tuber of');cb=[m for m in suel if CB.search(m['en'])];suel=[m for m in suel if m not in cb]
mn=np.min([m['mn'] for m in cb],0)-.004;mx=np.max([m['mx'] for m in cb],0)+.004;H=.0004;n=tuple(np.ceil((mx-mn)/H).astype(int));o=mn;F=ni.gaussian_filter(une(cb,o,n),.7);hon=ni.distance_transform_edt(ni.distance_transform_edt(~(ni.distance_transform_edt(~(F>.5))>12))>12)*.4;V,T=red(F,o,H);V=suave(V,T,3);N=normales(V,T)
c=np.array([0,1.588,-.024]);d=V-c;ax=np.abs(V[:,0]);ang=np.arctan2(d[:,1]+.10*ax,-d[:,2]+.35*ax+.004);r=np.linalg.norm(d[:,1:],axis=1);on=.5+.5*np.sin(ang*175+1.4*np.sin(ax*130)+1.2*np.sin(d[:,1]*160+ax*90));gr=np.exp(-((1-on)*3.2)**2)*np.clip((r-.016)/.012,0,1);f=np.clip(np.linalg.norm(np.cross(N,[1,0,0]),axis=1),0,1);V=V-N*(gr*f*(.00038+.00016*np.sin(ang*31+ax*70)))[:,None]
q=((V-o)/H-.5).T;hh=np.clip(ni.map_coordinates(hon,q,order=1)/6,0,1);V2,T2=decima(V,T,190000);from_=cKDTree(V).query(V2)[1];piezas.append(('cbl',V2,normales(V2,T2),T2,np.stack([hh[from_],(gr*f)[from_]],1)));print('cbl',len(V2),len(T2),[m['en'] for m in cb])
suel=[m for m in suel if m['id'] not in('n3369','n2983','n2974','n2975')]
for m in suel: P,N,I=lee(m);piezas.append((m['id'],P,N,I,None))
plan=[];b=open(SAL+'/enc.bin','wb');off=0
for k,P,N,I,H in piezas:
    l=np.linalg.norm(N,axis=1);mal=~np.isfinite(l)|(l<.5)
    if mal.any(): N[mal]=normales(P,I)[mal]
    for a in (P.astype('f4'),N.astype('f4'),I.astype('u4')): b.write(a.tobytes())
    if H is not None: b.write(H.astype('f4').tobytes())
    plan.append(dict(id=k,nv=len(P),ni=int(I.size),off=off,uv=H is not None));off+=len(P)*24+I.size*4+(len(P)*8 if H is not None else 0)
json.dump(plan,open(SAL+'/enc.json','w'));open(SAL+'/lista.txt','w',encoding='utf8').write('\n'.join(m['id']+' '+m['en']+' '+m['lado'] for m in suel));print(len(plan),sum(p['ni'] for p in plan)//3)
