# Cuerpo entero para el tráiler «cuerpo»: las piezas del atlas (volcado de los tráileres + cuerpo_fibras.js), simplificadas y unidas en pocas mallas por tejido
# para que pese poco y vaya fluido en el teléfono. No se añade ni se mueve ninguna pieza; solo se reparten los triángulos según el tamaño de cada una.
# Atributos por vértice: _k = tono de la pieza (0–1) · _v = oclusión, tendón y cartílago (los de la app) · _f = dirección de las fibras.
# Uso: python cuerpo.py [carpeta] ; GENQ=7 node empaqueta.js trailers/modelos/cuerpo.glb <carpeta>/cuerpo
import json,os,re,sys,numpy as np
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)));from fusion import *
from scipy.spatial import cKDTree
import trimesh
B='X:/tmp/corpus-v173/TRAILERS/';D=B+'modelos/_dump/';FI=B+'gc/fib/';SAL=sys.argv[1] if len(sys.argv)>1 else B+'gc/mod/';os.makedirs(SAL,exist_ok=True)
M=[m for m in json.load(open(D+'meta.json',encoding='utf8')) if not m['oculta']];FB={x['id']:x['nv'] for x in json.load(open(FI+'fib.json'))}
def carp(n): return {l.split('|')[0] for l in open(n+'rodilla_piezas.txt',encoding='utf8')}
ROD=set()
for q in 'cdf':
    if os.path.exists(B+q+'/rodilla_piezas.txt'): ROD|=carp(B+q+'/')
LIG=re.compile(r'retinac|aponeuros|linea alba|ligament|tendinous arch|thoracolumbar fascia|iliotibial|^Calcaneal tendon|^Intermediate tendon|unidentified',re.I)
OJO={'Sclera':'esc','Cornea':'','Iris':'iri','Posterior segment of eyeball':'','Lens':''}
# en el plano de la rodilla, todo lo que cuelga del muslo derecho lo pone rodilla.bin: el pie del atlas se aparta con ella
for m in M:
    if m['sis'] in('muscular','oseo','articular') and m['mx'][1]<.5 and (m['mn'][0]+m['mx'][0])/2<0: ROD.add(m['id'])
def grupo(m):
    e,s=m['en'],m['sis']
    if s=='piel': return None if re.search(r'hairs|eyelash|urogenital|anal region|perionyx|nail',e,re.I) else 'piel'
    if s=='muscular':
        if re.search('levator ani|sphincter|cremaster|bulbo|ischiocav|perine',e,re.I): return None
        g='apo' if LIG.search(e) else 'mus'
        return g+'_r' if m['id'] in ROD else g
    if s=='oseo': return None if re.search('sinus|cells',e,re.I) else 'hue_r' if m['id'] in ROD else 'hue'
    if s=='articular':
        if re.search('capsule|nucleus pulposus|membrane of|bursa',e,re.I): return None
        g='car' if re.search('intervertebral disc|cartilage|menisc|labrum|symphys',e,re.I) and not re.search('ligament',e) else 'lig'
        return g+'_r' if m['id'] in ROD else g
    if s=='fascia': return 'fas' if e in('Fascia lata','Crural fascia') else None
    if s=='arterial':
        if e in('Left ventricle','Right ventricle'): return 'cor_v'
        if e in('Left atrium','Right atrium'): return 'cor_a'
        if re.search('leaflet|papillary|valve|penis|scrotal|chord',e,re.I): return None
        if re.search('coronary|circumflex artery of heart|anterior interventricular|posterior interventricular',e,re.I): return 'cor_c'
        return 'artg' if re.search('aorta|aortic arch|pulmonary (trunk|artery)|brachiocephalic|common carotid|subclavian artery',e,re.I) else 'art'
    if s=='venoso':
        if re.search('penis|scrotal',e,re.I): return None
        return 'cor_n' if re.search('cardiac vein|coronary sinus',e,re.I) else 'veng' if re.search('vena cava|pulmonary vein|brachiocephalic|internal jugular|subclavian vein',e,re.I) else 'ven'
    if s=='nervioso_periferico': return None if re.search('penis|scrotal|conjunctiv|ganglion of cochle',e,re.I) else 'ner'
    if s=='nervioso_central':
        if e in OJO: return OJO[e] or None
        if re.search('gyrus|gyri|sulcus|cuneus|occipital pole|temporal pole|parietal lobule|insula',e,re.I): return 'enc'
        if re.search('tonsil of cer|quadrangular|central lobule|gracile lobule|semilunar|biventral|lingula of|vermis|declive|folium|tuber of|pyramis|uvula of|nodule|floccul|culmen',e,re.I): return 'cbl'
        if e in('Spinal cord','Pons','Medulla oblongata','Midbrain') or m['id']=='m1' or re.search('^(spinal cord|pons)',e,re.I): return 'med'
        return None
    if s=='respiratorio': return 'pul' if 'lobe of' in e else 'tra' if re.search('bronch|trachea',e,re.I) else None
    if s=='digestivo':
        for k,r in(('hig','^Liver$'),('est','^(Stomach|Oesophagus)$'),('ind','^(Duodenum|Jejunum|Ileum)$'),('ing','colon$|taenia|Rectum|Caecum|appendix$'),('ves','Gallbladder|^Bile duct'),('pan','^Pancreas$'),('par','^(Parotid|Submandibular) gland')):
            if re.search(r,e): return k
        return None
    if s=='urinario': return 'rin' if e=='Kidney' else 'uri' if re.search('bladder|ureter',e,re.I) else None
    if s=='endocrino': return 'tir' if re.search('thyroid gland$',e,re.I) and 'para' not in e.lower() else 'sup' if 'Suprarenal' in e else None
    if s=='linfatico': return 'baz' if e=='Spleen' else None
    return None
META=dict(piel=60000,mus=300000,mus_r=36000,lig=24000,lig_r=4000,apo=17000,apo_r=3500,hue=190000,hue_r=16000,car=26000,car_r=1500,fas=16000,art=95000,artg=14000,ven=68000,veng=14000,ner=120000,enc=52000,cbl=16000,med=14000,cor_v=16000,cor_a=12000,cor_c=9000,cor_n=5000,pul=22000,tra=9000,hig=10000,est=8000,ind=18000,ing=20000,ves=1800,pan=3000,rin=5000,uri=4000,tir=1000,sup=1200,baz=2500,esc=2400,iri=1200,par=2500)
def lee(m):
    a=np.fromfile(D+m['f'],dtype=np.float32,count=m['nv']*3).reshape(-1,3).astype(float);I=np.fromfile(D+m['f'],dtype=np.uint32,offset=m['nv']*24).reshape(-1,3).astype(np.int64)
    if FB.get(m['id'])==m['nv']: q=np.fromfile(FI+m['id']+'.bin',dtype=np.float32).reshape(2,-1,3);V,F=q[0].astype(float),q[1].astype(float)
    else: V=np.tile([1.,0,0],(len(a),1));F=np.zeros_like(a)
    _,p,inv=np.unique(np.round(a*5e4).astype(np.int64),axis=0,return_index=True,return_inverse=True);J=inv.reshape(-1)[I];J=J[(J[:,0]!=J[:,1])&(J[:,1]!=J[:,2])&(J[:,0]!=J[:,2])];return a[p],J,V[p],F[p]
G={}
for m in M:
    g=grupo(m)
    if g: G.setdefault(g,[]).append(m)
for g in META:
    if g not in G: print('SIN PIEZAS',g)
rng=np.random.default_rng(3);piezas=[]
for g,L in sorted(G.items()):
    X=[lee(m) for m in L];A=np.array([.5*np.linalg.norm(np.cross(P[I[:,1]]-P[I[:,0]],P[I[:,2]]-P[I[:,0]]),axis=1).sum()+1e-9 for P,I,_,_ in X]);n0=np.array([len(x[1]) for x in X],float)
    if g=='piel':   # las 250 regiones se sueldan en una sola superficie: sin juntas
        P=np.concatenate([x[0] for x in X]);o=np.cumsum([0]+[len(x[0]) for x in X]);I=np.concatenate([x[1]+o[i] for i,x in enumerate(X)]);inv=np.arange(len(P));e=np.sort(np.concatenate([I[:,[0,1]],I[:,[1,2]],I[:,[2,0]]]),1);q,c=np.unique(e,axis=0,return_counts=True);bo=np.unique(q[c==1]);rg=np.repeat(np.arange(len(X)),np.diff(o))
        for i in bo: # cada vértice del borde va al más cercano del borde de otra región (≤ 3 mm)
            k=bo[(np.abs(P[bo]-P[i]).max(1)<.003)&(rg[bo]!=rg[i])]
            if len(k): k=k[np.argmin(np.linalg.norm(P[k]-P[i],axis=1))];a,b=sorted((i,int(k)));inv[inv==inv[b]]=inv[a]
        p,inv=np.unique(inv,return_inverse=True);I=inv.reshape(-1)[I];I=I[(I[:,0]!=I[:,1])&(I[:,1]!=I[:,2])&(I[:,0]!=I[:,2])];P=suave(P[p],I,1)
        e=np.concatenate([I[:,[0,1]],I[:,[1,2]],I[:,[2,0]]]);_,ix,c=np.unique(np.sort(e,1),axis=0,return_index=True,return_counts=True);sig=dict(e[ix[c==1]].tolist());nP=list(P);nI=[I];n=0
        while sig: # rendijas y agujeros pequeños (contorno < 6 cm): tapados; ojos y boca siguen abiertos
            v=[next(iter(sig))]
            while v[-1] in sig:
                z=sig.pop(v[-1])
                if z==v[0]: break
                v.append(z)
            if len(v)>2 and np.linalg.norm(P[v]-P[np.roll(v,-1)],axis=1).sum()<.06:
                nP.append(P[v].mean(0));n+=1;nI.append(np.array([[v[(i+1)%len(v)],v[i],len(nP)-1] for i in range(len(v))]))
        P=np.array(nP);I=np.concatenate(nI);print('  agujeros tapados',n)
        N=normales(P,I);piezas.append((g,P,N,I,{'_k':np.zeros(len(P))}));print(g,len(L),len(I));continue
    a,b=0.,1e9
    for _ in range(60):
        c=(a+b)/2;t=np.minimum(n0,np.maximum(60,c*A**.62));a,b=(c,b) if t.sum()<META[g] else (a,c)
    Ps=[];Ns=[];Is=[];K=[];Vs=[];Fs=[];o=0
    for m,(P,I,V,F),t in zip(L,X,np.minimum(n0,np.maximum(60,a*A**.62))):
        Q,J=decima(P,I,t);Q=np.asarray(Q);J=np.asarray(J)
        if not len(J): continue
        u=np.unique(J);r=np.zeros(len(Q),np.int64);r[u]=np.arange(len(u));Q=Q[u];J=r[J];N=normales(Q,J);d,q=cKDTree(P).query(Q)
        n1=normales(P,I)[q];N=np.where((n1*N).sum(1)[:,None]<-.2,N,N*.45+n1*.55);N/=np.linalg.norm(N,axis=1)[:,None]+1e-9
        Ps.append(Q);Ns.append(N);Is.append(J+o);K.append(np.full(len(Q),rng.integers(0,15)/15));Vs.append(V[q]);Fs.append(F[q]);o+=len(Q)
    at={'_k':np.concatenate(K)}
    if g[:3] in('mus','lig','fas','apo'): at['_v']=np.concatenate(Vs);at['_f']=np.concatenate(Fs)
    piezas.append((g,np.concatenate(Ps),np.concatenate(Ns),np.concatenate(Is),at));print(g,len(L),int(n0.sum()),'→',len(piezas[-1][3]))
plan=[];b=open(SAL+'cuerpo.bin','wb');off=0
for k,P,N,I,A in piezas:
    for a in(P.astype('f4'),N.astype('f4'),I.astype('u4')): b.write(a.tobytes())
    q=len(P)*24+I.size*4;at={}
    for n,a in A.items(): a=a.astype('f4');b.write(a.tobytes());at[n]=[q,1 if a.ndim==1 else 3];q+=a.nbytes
    plan.append(dict(id=k,nv=len(P),ni=int(I.size),off=off,at=at));off+=q
json.dump(plan,open(SAL+'cuerpo.json','w'));print(len(plan),'mallas',sum(p['ni'] for p in plan)//3,'triángulos')
json.dump({g:sorted({m['en'] for m in L}) for g,L in G.items()},open(SAL+'grupos.json','w'),indent=0)
