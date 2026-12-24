# D5 · Núcleos del hipotálamo, infundíbulo e hipófisis en partes. Uso: bash hacer.sh 1
from base_campos import *
Y0=1600.
G=Rej((-9.2,1603,2),(1.0,1626,22.5),.14);S=G.sdf
P,I=suelda(*lee('encefalo')['n2996']);c=comps(P,I);print('n2996 componentes',[(len(x),P[np.unique(x)].min(0).round(1).tolist(),P[np.unique(x)].max(0).round(1).tolist()) for x in c])
hip=S((P,c[0]));v3=S('n3000');qui=S('n3005');tro=S('n2992');mam=S('n3004');fx=S('n2979');mes=np.minimum(S('n3022'),S('n3009'));cant=S('n2977');sept=S('n2967')
np.savez_compressed(T+'trab/obst',o=G.o,h=G.h,v3=v3,qui=qui,tro=tro,fx=fx,mam=mam)
# tejido hipotalámico: la envoltura del atlas menos lo que ya es otra pieza
infu=G.cuerpo([((0,1611.3,10.6),(3.3,1.0,2.2),(-32,0,0)),((0,1609.9,12.2),(2.7,1.1,2.1),(-32,0,0)),((0,1608.2,13.1),(1.75,1.5,1.45),(-30,0,0)),((0,1606.2,14.0),(1.3,1.8,1.15),(-18,0,0)),((0,1604.2,14.35),(1.12,1.7,.95),(-5,0,0))],1.0)
libre=np.maximum.reduce([.16-qui,.16-tro,.16-mam,.22-fx,.1-mes,.12-v3,.1-cant])
tej=np.maximum(np.maximum(hip,libre),-.12-infu);tej=np.maximum(tej,G.X+.06);tej=umax(tej,np.minimum(1611.6-G.Y,G.Z-12.0),.3)
tejN=np.maximum(np.maximum(hip,libre),G.X+.06)  # para los núcleos: el arqueado llega hasta la eminencia media, que aquí es del infundíbulo
R=np.radians
N={ # (centro x,y,z)(semiejes)(giros). y = altura − 1600. Colocados sobre los cortes del atlas (quiasma, cintilla óptica, columna del fórnix, cuerpo mamilar y III ventrículo)
 'preoptico':[((-2.1,20.0,16.2),(1.4,2.5,1.3),(20,0,8)),((-2.4,17.8,17.1),(1.6,1.7,1.2),(20,0,0)),((-1.8,21.6,15.3),(.9,1.1,1.0))],
 'supraquiasmatico':[((-1.2,17.0,14.3),(.6,.95,.65),(25,0,-10)),((-1.3,16.5,15.2),(.62,.55,.8),(-25,0,0)),((-1.6,16.9,14.9),(.55,.5,.5))],
 'supraoptico':[((-3.6,16.75,14.7),(1.2,.62,.95),(0,20,-8)),((-4.9,16.75,13.9),(1.3,.85,1.0),(0,30,6)),((-6.0,16.6,12.7),(.95,.72,1.2),(0,30,0))],
 'paraventricular':[((-1.9,20.9,13.0),(.85,1.6,1.45),(10,0,14)),((-1.5,18.9,13.6),(.68,1.7,1.0),(8,0,4)),((-2.7,21.4,12.9),(1.2,.8,1.0),(0,0,-20))],
 'anterior':[((-2.9,18.7,14.7),(1.05,1.5,1.2),(15,0,-8)),((-2.6,17.6,13.6),(1.0,.8,1.0))],
 'dorsomedial':[((-2.2,17.6,11.7),(1.1,1.3,1.4),(20,0,0)),((-2.4,16.9,10.5),(1.15,1.05,1.2),(0,0,10)),((-1.95,18.9,11.4),(.8,1.1,1.0))],
 'ventromedial':[((-2.6,13.9,9.9),(1.2,1.35,1.3),(25,0,0)),((-3.0,13.1,9.2),(1.3,1.0,1.25)),((-2.5,14.8,9.6),(.9,1.0,1.0))],
 'arqueado':[((-1.25,11.3,11.3),(.55,.75,.8),(-35,0,0)),((-1.35,11.9,10.3),(.6,.68,1.0),(-35,0,0)),((-1.35,12.5,9.2),(.58,.6,1.0),(-28,0,0)),((-1.3,13.0,8.1),(.5,.52,.9),(-25,0,0))],
 'posterior':[((-2.1,17.7,8.0),(1.0,1.0,1.4),(-15,0,8)),((-2.9,18.3,8.2),(1.2,.95,1.25)),((-1.7,17.2,6.8),(.8,.75,1.0))],
 'lateral':[((-5.3,17.6,12.4),(1.0,1.7,2.0),(0,14,0)),((-5.4,17.2,9.9),(1.15,2.1,2.0),(10,0,8)),((-5.0,15.4,9.4),(1.05,1.6,1.7)),((-4.9,19.3,11.2),(1.0,1.3,1.8))]}
W=G.ondula(.34,3.6,5);D={};crece={'paraventricular':.08,'arqueado':.05,'supraquiasmatico':0}
for k,p in N.items():
    p=[((a[0],a[1]+Y0,a[2]),*r) for a,*r in p];f={'arqueado':.5,'paraventricular':.5,'supraquiasmatico':1.25}.get(k,1)
    D[k]=G.cuerpo(p,.45,[g*(1-f)+w*f for g,w in zip((G.X,G.Y,G.Z),W)])-crece.get(k,.17)
D=reparte(D,.2);marg={'dorsomedial':.55,'ventromedial':.6,'anterior':.5,'posterior':.45,'lateral':.3}
for k in D: D[k]=umax(umax(D[k],(tejN if k=='arqueado' else tej)+.14,.35),marg.get(k,.3)-v3,.3)
meta={'preoptico':620,'supraquiasmatico':260,'supraoptico':560,'paraventricular':620,'anterior':480,'dorsomedial':520,'ventromedial':520,'arqueado':520,'posterior':520,'lateral':900}
for k in N: pon('hip_'+k,*G.malla(D[k],meta[k]))
# núcleos mamilares: el medial llena casi todo el cuerpo mamilar; el lateral es una lámina pequeña sobre su cara externa
m=mam+.28  # el fórnix termina dentro del cuerpo mamilar: ahí el solape es la relación real
m=m;lat=(-(G.X+4.15)*.9+(G.Y-1613.2)*.25+(G.Z-5.2)*.15)  # negativo hacia fuera
lat=G.X+4.05+.12*np.sin(G.Y*1.7)+.1*np.sin(G.Z*2.1);pon('hip_mamilar_medial',*G.malla(np.maximum(m,-lat+.09),620));pon('hip_mamilar_lateral',*G.malla(np.maximum(m,lat+.09),260))
pon('hip_region',*G.malla(tej+.02,2600,sm=1.))
guarda('p_hip');np.savez_compressed(T+'trab/nuc',o=G.o,h=G.h,tej=tej.astype('f4'),**{k:x.astype('f4') for k,x in D.items()})
# ── hipófisis e infundíbulo (línea media): el contorno de la hipófisis del atlas se reparte en lóbulo anterior, porción intermedia y lóbulo posterior
PZ.clear();G=Rej((-6.8,1594,6.8),(6.8,1613.6,22.5),.13);W=G.ondula(.16,3.2,3)
env=G.sdf(suelda(*junta(lee('encefalo')['n3577'],lee('encefalo')['n3578'])));neck=G.Y-1604.6
glo=umax(env,neck,.6);print('hipófisis: volumen del contorno',(glo<0).sum()*G.h**3)
infu=G.cuerpo([((0,1611.3,10.6),(3.3,1.0,2.2),(-32,0,0)),((0,1609.9,12.2),(2.7,1.1,2.1),(-32,0,0)),((0,1608.2,13.1),(1.75,1.5,1.45),(-30,0,0)),((0,1606.2,14.0),(1.3,1.8,1.15),(-18,0,0)),((0,1604.2,14.35),(1.12,1.7,.95),(-5,0,0)),((0,1602.6,14.3),(1.0,1.2,.85))],1.0,W);infu=(infu+infu[::-1])/2
v3=G.sdf('n3000');qui=np.minimum(G.sdf('n3005'),G.sdf('n3008'));tr=np.minimum(G.sdf('n2992'),G.sdf('n2993'));infu=np.maximum.reduce([infu,.13-v3,.12-qui,.12-tr])
pos=G.cuerpo([((0,1599.4,13.5),(4.1,3.5,2.35),(6,0,0)),((-2.3,1599.0,13.4),(1.9,2.5,1.9)),((2.3,1599.0,13.4),(1.9,2.5,1.9)),((0,1602.2,14.0),(1.5,1.4,1.15))],1.1,W)
neu=np.maximum(pos,glo+.02);neu=np.maximum(neu,-.15-np.maximum(infu,1602.0-G.Y))  # el tallo entra en el lóbulo posterior
infu=np.maximum(infu,1601.7-G.Y)
inter=np.maximum.reduce([pos-.72,-.06-pos,glo+.03,G.Y-1602.9,-.05-infu,13.2-G.Z])
tub=G.cuerpo([((0,1606.0,14.9),(1.95,2.6,1.35),(-18,0,0)),((0,1603.8,15.6),(2.6,1.7,1.7))],.9,W);tub=np.maximum.reduce([tub,-.05-infu,13.6-G.Z+.18*np.abs(G.X)*0,.12-qui,.12-tr])
ade=np.maximum.reduce([glo,.64-pos,-.05-inter,-.05-infu]);a2=np.maximum(np.maximum(tub,.64-pos),-.05-inter);h_=np.clip(.5+.5*(ade-a2)/1.3,0,1);ade=ade*(1-h_)+a2*h_-1.3*h_*(1-h_);ade=np.maximum.reduce([ade,.64-pos,-.05-inter,-.05-infu,.12-qui,.12-tr])
pon('hip_infundibulo',*G.malla(infu,900),False);pon('hip_neurohipofisis',*G.malla(neu,1000),False);pon('hip_porcion_intermedia',*G.malla(inter,900,sm=.6),False);pon('hip_adenohipofisis',*G.malla(ade,2200),False)
np.savez_compressed(T+'trab/hipof',o=G.o,h=G.h,infu=infu.astype('f4'),ade=ade.astype('f4'),neu=neu.astype('f4'))
guarda('p_pit')
