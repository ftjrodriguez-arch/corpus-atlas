# Cerebelo para el corte libre de lado: volumen de etiquetas en láminas sagitales (0,6 mm entre láminas y 0,3 mm dentro de cada una), mitad derecha; la izquierda es su reflejo.
# Sale de los mismos campos que las mallas (cerebro_piezas: cbl_campo.py y cbl_arbol.py) y de las mallas de los núcleos. El árbol blanco y el número de folias son esquemáticos.
# Uso: python 6_cerebelo.py disecar/modelos/cerebelo_volumen.png salida.json
import numpy as np,scipy.ndimage as ni,json,sys,os,zlib,struct
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__))+'/../../trailers');from fusion import solido
T='X:/tmp/corpus-v173/DISECAR/corr2/mc/trab/';C='X:/tmp/corpus-v173/DISECAR/corr3/cer/pz';a=np.load(T+'cb1.npz');b=np.load(T+'cb2.npz');o=a['o'];h=float(a['h'])
ET=['cbl_ant','cbl_post','cbl_ant_vermis','cbl_post_vermis','cbl_nodulo','cbl_floculo','cbl_sustancia_blanca','cbl_pedunculo_superior','cbl_pedunculo_medio','cbl_pedunculo_inferior','cbl_nucleo_dentado','cbl_nucleo_emboliforme','cbl_nucleo_globoso','cbl_nucleo_fastigio']  # 1–14; +32, la misma pieza en el fondo de una fisura (más oscura)
cb=a['cb'];n=cb.shape;cla=a['cla'];x=o[0]+(np.arange(n[0])+.5)*h;ver=-x[:,None,None]<np.load(T+'vermis.npy')[None]
pz=np.where(cla<=2,np.where(ver,3,1),np.where(cla<=7,np.where(ver,4,2),np.where(ver,5,2)));L=np.where(cb<0,pz,0);L=np.where((cb<0)&(np.minimum(b['cor'],b['bla'])>.03)&(cb<-.35),pz+32,L);L=np.where((cb<0)&(b['bla']<0)|(b['hu']<0),7,L);hu=ni.binary_closing((cb<0)|(b['hu']<0),iterations=5);L=np.where((L==0)&hu&(ni.distance_transform_edt(b['hu']>=0)*h<2.2),7,L);L=np.where(a['floc']<0,6,L)
for k,i in(('pcs',8),('pcm',9),('pci',10)): L=np.where((b[k]<0)&(cb<.2),i,L)
r=open(C+'.bin','rb').read()
for e in json.load(open(C+'.json')):
    if e['id'].endswith('_d') and e['id'][:-2] in ET[11:]:
        v=e['at']['POSITION'];P=np.frombuffer(r,np.float32,v[1]*v[2],v[0]).reshape(-1,3)*1000.;I=np.frombuffer(r,np.uint32,e['i'][1],e['i'][0]).reshape(-1,3).astype(np.int64);s=solido(P.astype(float),I,o,h,n);s=ni.gaussian_filter(ni.binary_closing(s>.3,iterations=3).astype('f4'),.7);L=np.where(s>.5,ET.index(e['id'][:-2])+1,L);print(e['id'],int((s>.5).sum()*h**3),'mm³')
d=np.load(T+'cb3.npz')['den'];g=np.meshgrid(*[(o[q]+(np.arange(n[q])+.5)*h-v)/.25-.5 for q,v in enumerate((-37,1560,-62))],indexing='ij');L=np.where(ni.map_coordinates(d,g,order=1,mode='constant',cval=9)<0,11,L)  # dentado: su campo
L=np.where((a['v4']<0)|(a['pon']<0)|(a['bul']<0)|(a['mes']<0),0,L).astype('u1')
S=L[::-1][::2];k=S.any((1,2));N=int(np.flatnonzero(k).max())+1;S=S[:N];C_=10;F=-(-N//C_);M=np.zeros((F*n[1],C_*n[2]),'u1')  # lámina 0, la más cercana a la línea media
for i in range(N): M[i//C_*n[1]:(i//C_+1)*n[1],i%C_*n[2]:(i%C_+1)*n[2]]=S[i]
c=lambda t,d:struct.pack('>I',len(d))+t+d+struct.pack('>I',zlib.crc32(t+d));open(sys.argv[1],'wb').write(b'\x89PNG\r\n\x1a\n'+c(b'IHDR',struct.pack('>IIBBBBB',M.shape[1],M.shape[0],8,0,0,0,0))+c(b'IDAT',zlib.compress(b''.join(b'\0'+l.tobytes() for l in M),9))+c(b'IEND',b''))
json.dump(dict(x0=round(-x[-1]/1000,6),dx=2*h/1000,o=[round(v/1000,6) for v in o[1:]],h=h/1000,n=[N,n[1],n[2]],C=C_,t=[M.shape[1],M.shape[0]],l=ET),open(sys.argv[2],'w'));print(open(sys.argv[2]).read(),os.path.getsize(sys.argv[1]),np.bincount(S.ravel()))
