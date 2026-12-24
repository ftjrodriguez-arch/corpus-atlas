# explora: rasteriza todo en rejilla de 0,6 mm (mitad derecha) y guarda
import sys,os,json,re,numpy as np,time
from scipy import ndimage as ni
from concurrent.futures import ProcessPoolExecutor as PE
sys.path.insert(0,'X:/corpus-web-tr-a/tools/trailers');from fusion import *
T='X:/tmp/corpus-v173/DISECAR/trab/cer/';D='X:/tmp/corpus-v173/TRAILERS/modelos/_dump/'
H=.0005;o=np.array([-.0705,1.530,-.1015]);n=(141,344,374)
def cer():
    r=open(T+'cer.bin','rb').read();O={}
    for e in json.load(open(T+'cer.json')):
        P=np.frombuffer(r,'f4',e['nv']*3,e['off']).reshape(-1,3).astype(float);I=np.frombuffer(r,'u4',e['ni'],e['off']+e['nv']*24).reshape(-1,3).astype(np.int64);O[e['id']]=(P,I)
    return O
M=json.load(open(D+'meta.json',encoding='utf8'))
def lee(m):
    a=np.fromfile(D+m['f'],dtype=np.float32,count=m['nv']*6).reshape(2,-1,3);return a[0].astype(float),np.fromfile(D+m['f'],dtype=np.uint32,offset=m['nv']*24).reshape(-1,3).astype(np.int64)
def f(a): k,P,I=a;return k,(solido(P,I,o,H,n)*255).astype('u1')
if __name__=='__main__':
    t=time.time();L=[]
    pc=[m for m in M if re.match(r'n3(3[12345]\d|36\d|37[0-3])$',m['id']) and m['sis']=='nervioso_central' and m['lado'][:1]=='d' and not re.search('White',m['en']) and 3310<=int(m['id'][1:])!=3369]
    for m in pc: L.append(('p_'+m['id'],*lee(m)));
    r=open(T+'encefalo.bin','rb').read()
    for e in json.load(open(T+'encefalo.json')):
        if e['id'] in('hem_d','wm_d'): v=e['at']['POSITION'];L.append(('e_'+e['id'],np.frombuffer(r,'f4',v[1]*3,v[0]).reshape(-1,3).astype(float),np.frombuffer(r,'u4',e['i'][1],e['i'][0]).reshape(-1,3).astype(np.int64)))
    for k,(P,I) in cer().items():
        if re.match(r'a_|q\d|hip_(tracto|porta|art)|t_|cbl|g_',k) or P[:,0].min()>-.0003: continue
        L.append(('c_'+k,P,I))
    with PE(12) as ex: R=dict(ex.map(f,L))
    np.savez_compressed('v1.npz',**R);print(len(R),time.time()-t)
