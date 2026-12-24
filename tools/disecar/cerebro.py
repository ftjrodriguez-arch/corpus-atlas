# Piezas del cerebro para «Disecar» (disecar/modelos/cerebro.glb). Se ejecuta por partes: python cerebro.py giros | resto   y luego
#   node tools/trailers/empaqueta.js disecar/modelos/cerebro.glb X:/tmp/corpus-v173/DISECAR/trab/cer/cer
# giros: reparte la corteza del hemisferio derecho en giros. El surco se reparte entre los dos giros que lo bordean (cada punto, al más cercano). Usa los sólidos por lóbulo que dejó
#        tools/trailers/encefalo.py en X:/tmp/corpus-v173/TRAILERS/a/enc (rejilla de 0,45 mm). El hemisferio izquierdo del modelo es la imagen especular exacta: se refleja al cargar.
# resto: sustancia blanca, núcleos, ventrículos, tronco y arterias (encefalo.glb), núcleos talámicos (neuro_k.glb), fibras del calloso (calloso.glb) e hipotálamo, hipófisis, cerebelo y calloso por partes
#        (cerebro_piezas.glb, tools/disecar/cerebro_piezas/). Volcados con tools/trailers/vuelca.js en trab/cer: encefalo, k, calfib, pz.
import sys,os,json,re,numpy as np
from scipy import ndimage as ni
from scipy.spatial import cKDTree as KD
A=os.path.dirname(os.path.abspath(__file__));sys.path.insert(0,A+'/../trailers');from fusion import *
T='X:/tmp/corpus-v173/DISECAR/corr3/cer/';D='X:/tmp/corpus-v173/TRAILERS/modelos/_dump/';H=.00045
def vol(b):  # v: [posición, número, componentes]
    r=open(T+b+'.bin','rb').read();o={}
    for e in json.load(open(T+b+'.json')): o[e['id']]=({k:np.frombuffer(r,np.float32,v[1]*v[2],v[0]).reshape(-1,v[2]).astype(float) for k,v in e['at'].items()},np.frombuffer(r,np.uint32,e['i'][1],e['i'][0]).reshape(-1,3).astype(np.int64))
    return o
paso=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
honda=lambda uv:np.clip(paso(.02,.45,uv[:,0])*.75+paso(.45,.95,uv[:,1])*.45,0,1)
GI=dict(fro_sup='n3331',fro_med='n3328',fro_inf='n3319 n3321 n3320',fro_orb='n3322 n3325 n3329 n3324',precentral='n3330',paracentral='n3323',poscentral='n3341 n3364',supramarginal='n3340',angular='n3339',par_sup='n3344',precuneo='n3343',
 tem_sup='n3356 n3355',heschl='n3354',tem_med='n3361',tem_inf='n3360',tem_polo='n3310',fusiforme='n3357',cuneo='n3350',lingual='n3347',occ_lat='n3346 n3348 n3351 n3311',calcarino='n3349',cingulo='n3365 n3366 n3367 n3368',parahipocampal='n3358',insula='n3316')
def giros():
    M=json.load(open(D+'meta.json',encoding='utf8'));by={m['id']:m for m in M}
    def lee(m):
        a=np.fromfile(D+m['f'],dtype=np.float32,count=m['nv']*6).reshape(2,-1,3);return a[0].copy(),np.fromfile(D+m['f'],dtype=np.uint32,offset=m['nv']*24).reshape(-1,3)
    todos=[m for m in M if re.match(r'n3(3[12345]\d|36\d|37[0-3])$',m['id']) and m['sis']=='nervioso_central' and m['lado'][:1]=='d' and not re.search('White',m['en'])];todos=[m for m in todos if int(m['id'][1:])>=3310 and int(m['id'][1:]) not in (3369,)]
    mn=np.min([m['mn'] for m in todos],0)-.004;mx=np.max([m['mx'] for m in todos],0)+.004;n=tuple(np.ceil((mx-mn)/H).astype(int));o=mn;de={i:j for j,k in enumerate(GI) for i in GI[k].split()}
    F=np.zeros(n,np.float32);lab=np.full(n,-1,np.int16);mejor=np.zeros(n,np.float32)
    for m in todos:
        s=solido(*lee(m),o,H,n);F=np.maximum(F,s);j=de.get(m['id'])
        if j is not None: q=s>np.maximum(mejor,.2);lab[q]=j;mejor[q]=s[q]
    print(len(todos),'parcelas; con giro',sum(m['id'] in de for m in todos),'sin usar',[i for i in de if i not in by],flush=True)
    F=np.maximum(F,ni.grey_closing(F,size=(3,3,3)));ix=ni.distance_transform_edt(lab<0,return_distances=False,return_indices=True)
    # al atlas le faltan parcelas (cíngulo anterior, fondo de la cisura lateral): ahí la corteza es una lámina de 2,7 mm bajo la superficie del hemisferio (espesor cortical esquemático), lejos de los núcleos y del calloso
    E=vol('encefalo');sd=lambda i:solido(E[i][0]['POSITION'],E[i][1],o,H,n);mm=H*1000;dist=lambda i:ni.distance_transform_edt(np.maximum.reduce([sd(k) for k in i])<.5)*mm
    PZ=vol('pz');dc=ni.distance_transform_edt(np.maximum.reduce([solido(PZ[k][0]['POSITION'],PZ[k][1],o,H,n) for k in PZ if k.startswith('cal_')])<.5)*mm;dp=dist(['n2994','n2968','n2970','n2972','n2984','n2979','n3022','n2963','n2966','n2992','n3005'] if 'n2994' in E else []);hem=sd('hem_d');d=ni.distance_transform_edt(F<.5);LL=(ni.binary_dilation(hem>.5)&(ni.distance_transform_edt(hem>.5)*mm<2.7)).astype(np.float32)*(dc>1.2)*(dp>4.5)*(d*mm<14);LL=ni.gaussian_filter(LL,.6);e,c=ni.label((LL>.5)&(F<.5));t=np.bincount(e.ravel());t[0]=0;nuevo=(e>0)&(t[e]>250)
    lab=lab[tuple(ix)];X=(o[0]+(np.arange(n[0])+.5)*H)[:,None,None];Y=(o[1]+(np.arange(n[1])+.5)*H)[None,:,None];q=nuevo&(dc<12)&(np.abs(X)<.014)&(Y>1.617);lab[q]=list(GI).index('cingulo');print('corteza añadida',int(nuevo.sum()*mm**3),'mm³; al cíngulo',int(q.sum()*mm**3),flush=True)
    F=np.maximum(F,LL*nuevo);F=ni.gaussian_filter(F,.8)
    L=np.stack([ni.gaussian_filter((lab==j).astype(np.float32),1.1).astype(np.float16) for j in range(len(GI))]);w=L.argmax(0);del L  # frontera alisada entre giros
    # las islas sueltas pasan al giro que las rodea
    ok=np.zeros(n,bool)
    for j in range(len(GI)):
        e,c=ni.label((w==j)&(F>.4));t=np.bincount(e.ravel());t[0]=0;ok|=(e>0)&(t[e]>.12*t.max())
    ix=ni.distance_transform_edt(~ok,return_distances=False,return_indices=True);w=w[tuple(ix)]
    hp,huv=E['hem_d'][0]['POSITION'],E['hem_d'][0]['TEXCOORD_0'];kd=KD(hp);R={}
    for j,k in enumerate(GI):
        g=np.minimum(F,ni.gaussian_filter((w==j).astype(np.float32),.8)+.1)  # las vecinas se tocan;e,c=ni.label(g>.5)
        if c>1: t=np.bincount(e.ravel());t[0]=0;g[(e>0)&(t[e]<.03*t.max())]=0
        V,I=red(g,o,H);V=suave(V,I,2);V,I=decima(V,I,max(1200,int(len(I)*float(os.environ.get('REDU','.05')))));N=normales(V,I);d,q=kd.query(V);h=honda(huv)[q];h=np.where(d>.0012,1,h);R[k+'|V']=V;R[k+'|N']=N;R[k+'|I']=I;R[k+'|h']=h;print(k,len(I),(V.min(0)*1000).round(),(V.max(0)*1000).round(),'comp',c,flush=True)
    np.savez(T+'giros.npz',**R)
if sys.argv[1]=='giros': giros();sys.exit()
cat={c[0]:c for c in json.load(open(A+'/../../data/catalog.json',encoding='utf8'))};E=vol('encefalo');K=vol('k');PZ=vol('pz');Q=vol('calfib');sal=[]
def pon(id,V,N,I,at={}): sal.append((id,V.astype('f4'),N.astype('f4'),I.astype('u4'),{k:v.astype('f4') for k,v in at.items()}))
def junta(ids,B):
    P=[];N=[];I=[];n=0
    for i in ids: a,t=B[i];P.append(a['POSITION']);N.append(a['NORMAL'] if 'NORMAL' in a else normales(a['POSITION'],t));I.append(t+n);n+=len(P[-1])
    return np.concatenate(P),np.concatenate(N),np.concatenate(I)
def suelda(P,I):
    u,i=np.unique(np.round(P*2e5).astype(int),axis=0,return_inverse=True);i=i.ravel();Q=np.zeros((len(u),3));np.add.at(Q,i,P);Q/=np.bincount(i)[:,None];t=i[I];return Q,t[(t[:,0]!=t[:,1])&(t[:,1]!=t[:,2])&(t[:,0]!=t[:,2])]
def menos(ids,B,meta):
    """decimado con costuras soldadas"""
    V,N,I=junta(ids,B);V,I=suelda(V,I);V,I=decima(V,I,meta);return V,normales(V,I),I
def liso(ids,B,h=.0003,meta=900,s=1.6):
    """piezas de pocas caras: se vuelven a mallar con la superficie alisada"""
    V,N,I=junta(ids,B);V,I=suelda(V,I);o=V.min(0)-6*h;n=tuple(np.ceil((V.max(0)+6*h-o)/h).astype(int));F=ni.gaussian_filter(solido(V,I,o,h,n),s);W,J=red(F,o,h);W=suave(W,J,3);W,J=decima(W,J,meta);return W,normales(W,J),J
z=np.load('X:/tmp/corpus-v173/DISECAR/corr2/giros2.npz')
for k in [i[2:-2] for i in z.files if i.startswith('g_') and i.endswith('|V')]: pon('g_'+k+'_d',z['g_'+k+'|V'],z['g_'+k+'|N'],z['g_'+k+'|I'],{'_h':z['g_'+k+'|h']})
RJ=vol('red')
for k in list(RJ):
    if k[0]=='r': E['n'+k[1:]]=RJ[k]  # ramas corticales posadas en la corteza (tools/trailers/encefalo_red.py)
for k in('wm','cap'): pon(k+'_d',z[k+'|V'],z[k+'|N'],z[k+'|I'])
pon('hem_d',*menos(['hem_d'],E,24000))
lado=lambda i:cat[i][5][:1]
def par(nom,ids,B,f,**o):
    g={}
    for i in ids.split(): g.setdefault(lado(i),[]).append(i)
    for s,l in g.items(): pon(nom+('_'+s if s in 'di' and s else ''),*f(l,B,**o))
for nom,ids,m in [('caudado','n2968 n2969',2600),('putamen','n2970 n2971',2200),('palido','n2972 n2973',2200),('hipocampo','n2963 n2964',2200),('amigdala','n2965 n2966',900),('talamo','n2994 n2995',2600),('cgl','n3001 n3006',500),('cgm','n3002 n3007',500),('nrojo','n3015 n3016',700)]: par(nom,ids,E,liso,meta=m,s={'putamen':7,'palido':6,'caudado':3}.get(nom,1.6))
for nom,ids,m in [('estria','n2981 n2982',746),('tracto_optico','n2992 n2993',1200),('quiasma','n3005 n3008',890),('ventriculo_lat','n2984 n2985',2898),('mesencefalo','n3022 n3025',4200),('pie','n3009 n3010',2600),('col_sup','n3018 n3019',458),('col_inf','n3020 n3021',464),('puente','n3034 n3035',6000),('bulbo','n3038 n3418',5000),('piramide','n3039 n3042',960),('oliva','n3040 n3041',960),('estria_med','n2997 n2998',842)]: par(nom,ids,E,menos,meta=m)
for nom,i,m in [('com_ant','n2977',1616),('com_post','n2999',1648),('com_fornix','n2978',2400),('nsept','n2967',548),('septum','n2986',2000),('habenula','n2991',768),('pineal','n3586',634),('ventriculo_3','n3000',3600),('acueducto','n3017',1016),('ventriculo_4','n3036',4200)]: pon(nom,*menos([i],E,m))
for nom,ids,m in [('snigra','k27 k28',900),('claustro','k29 k30',900),('accumbens','k31 k32',700),('subtalamico','k33 k34',600),('t_ant','k1 k2',700),('t_dl','k3 k4 k9 k10',900),('t_md','k5 k6',900),('t_lm','k7 k8 k25 k26',700),('t_pul','k11 k12',1000),('t_va','k13 k14',700),('t_vl','k15 k16',800),('t_vpl','k17 k18',800),('t_vpm','k19 k20',700),('t_cm','k21 k22 k23 k24',700)]: par(nom,ids,K,liso,meta=m,h=.0002,s=4.5 if nom=='claustro' else 1.6)
r=float(os.environ.get('ART','.55'))
def arte(ids,B,y=0):
    P=[]
    for i in ids:  # cada vaso por separado: los cortos no se tocan
        V,N,I=junta([i],B);V,I=suelda(V,I);V,I=decima(V,I,max(1200,int(len(I)*r)));I=I[(V[I][:,:,1]>y).all(1)];C=V-V.mean(0);I=I if np.einsum('ij,ij->i',C[I[:,0]],np.cross(C[I[:,1]],C[I[:,2]])).sum()>0 else I[:,::-1].copy()  # muchas vienen del revés y se daban sombra a sí mismas
        u,J=np.unique(I,return_inverse=True);V=V[u];P.append((V,J.reshape(-1,3)))
    n=np.cumsum([0]+[len(v) for v,_ in P]);V=np.concatenate([v for v,_ in P]);I=np.concatenate([i+k for (_,i),k in zip(P,n)]);return V,normales(V,I),I
n_=lambda a,b:' '.join('n%d'%i for i in range(a,b+1))
for nom,ids in [('a_perical',n_(2270,2277)),('a_ram_fp',n_(2294,2307)),('a_ram_t',n_(2284,2293)),('a_acer_post','n2329 n2331'),('a_occ','n2325 n2326 n2327 n2328 n2330 n2332'),('a_estr',n_(2278,2281)),('a_com_post','n2315 n2316'),('a_cbl_sup','n2334 n2335'),('a_cbl_ai','n2319 n2320'),('a_cbl_pi','n2337 n2339')]: par(nom,ids,E,arte)
par('a_vert','n2336 n2338',E,arte,y=1.545)
def circulo(h=.00022):
    """bifurcación de la carótida interna, cerebral media (primer tramo) y cerebral anterior: se funden en un solo volumen y se reparten, cada punto a la arteria del atlas más cercana, así las paredes siguen
    sin trozos sueltos. El manguito que las une (wil, tools/trailers/encefalo_red.py) queda repartido entre ellas; la cerebral anterior se prolonga hasta dentro del comienzo de la pericallosa (el atlas los deja a 1 mm).
    La comunicante anterior es solo el puente. Lado derecho; el izquierdo es su reflejo, como en el atlas"""
    from corazon_red import Pz,curva
    W,_,J=junta(['wil'],RJ);tr=W[J].mean(1)[:,0];parte=lambda q:(lambda I:(lambda u,j:(W[u],j.reshape(-1,3)))(*np.unique(I,return_inverse=True)))(J[q]);man=parte(tr<-.0065);pue=parte(np.abs(tr)<.0065)
    A=[suelda(E[i][0]['POSITION'],E[i][1]) for i in('n2312','n2309','n2715')];o=np.array([-.041,1.564,-.008]);n=tuple(np.ceil((np.array([-.0005,1.6235,.0395])-o)/h).astype(int))
    z=Pz();z.tubo(curva([np.array(p)/1000 for p in[(-4.4,1615.6,32.4),(-4.2,1617.7,30.9),(-4.05,1619.1,30.0),(-3.75,1620.0,30.1),(-3.1,1620.35,31.1),(-2.75,1620.6,32.2)]],26),np.r_[np.linspace(.00118,.00112,14),np.linspace(.00112,.0005,12)],0,14);en=z.sale()
    S=[solido(*a,o,h,n) for a in A];S[2]=np.maximum(S[2],solido(en[0],en[2],o,h,n));F=np.maximum.reduce(S+[solido(*man,o,h,n)]);F=ni.gaussian_filter(F,1.5);w=np.stack([ni.distance_transform_edt(s<.5) for s in S]).argmin(0)
    for k,(nom,m) in enumerate((('a_carotida',1500),('a_acer_med',1500),('a_acer_ant',1500))):
        V,I=red(np.minimum(F,ni.gaussian_filter((w==k).astype(np.float32),1.2)+.03),o,h);V=suave(V,I,3);V,I=decima(V,I,m)
        if k==1: V2,_,I2=arte(['n2308','n2282'],E);I=np.concatenate([I,I2+len(V)]);V=np.concatenate([V,V2])
        N=normales(V,I);pon(nom+'_d',V,N,I);pon(nom+'_i',V*[-1,1,1],N*[-1,1,1],I[:,::-1].copy())
    V,I=suelda(*pue);pon('a_com_ant',V,normales(V,I),I)
circulo()
for nom,ids in [('a_basilar','n2333'),('a_pont',n_(2321,2324)),('a_esp','n2317 n2318')]: pon(nom,*arte(ids.split(),E))
for k,(a,I) in PZ.items():
    if k.endswith('_i'): continue  # el lado izquierdo se refleja al cargar
    pon(k,a['POSITION'],a['NORMAL'],I,{'_h':a['_H'].reshape(-1)} if '_H' in a else {})
# fibras del calloso: una de cada tres, con su recorrido (_s, 0 derecha – 1 izquierda) y su número (_f)
for k in ['q1','q2','q3','q4']:
    a,I=Q[k];P,uv=a['POSITION'],a['TEXCOORD_0'];f=np.unique(uv[:,1].round(5));si=f[::3];m=np.isin(uv[:,1].round(5),si);I=I[m[I].all(1)];u,J=np.unique(I,return_inverse=True);P,uv=P[u],uv[u];J=J.reshape(-1,3);pon(k,P,normales(P,J),J,{'_s':uv[:,0],'_f':uv[:,1]});print(k,len(f),'fibras',len(J),P[uv[:,0]<.1].mean(0).round(3))
b=open(T+'cer.bin','wb');off=0;plan=[]
for k,V,N,I,at in sal:
    l=np.linalg.norm(N,axis=1);N=np.where((l>.5)[:,None],N,[0,1,0]).astype('f4');at0={};b.write(V.tobytes());b.write(N.tobytes());b.write(I.tobytes());p=len(V)*24+I.size*4
    for c,x in at.items(): b.write(x.tobytes());at0[c]=[p,1];p+=x.nbytes
    plan.append(dict(id=k,nv=len(V),ni=int(I.size),off=off,at=at0));off+=p
json.dump(plan,open(T+'cer.json','w'));print(len(plan),'mallas',sum(p['ni'] for p in plan)//3,'triángulos')
v={p['id']:s for p,s in zip(plan,sal)}
for k in ['g_precentral_d','talamo_d','talamo_i','a_acer_med_d','a_acer_med_i','t_vl_d','cbl_post_d']: print(k,v[k][1].mean(0).round(4))
print(' '.join('%s:%d'%(p['id'],p['ni']//3) for p in plan))
