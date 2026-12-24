/* «Disecar»: neurona, tipos de sinapsis, impulso nervioso y neurotransmisores. Todo es un ESQUEMA (se avisa en pantalla): las mallas las hace tools/disecar/sinapsis.py con campos de distancia y Blender;
   las piezas repetidas (vesículas, canales, receptores) vienen una vez en modelos/sinapsis.glb y se colocan aquí con modelos/sinapsis_rep.json. 1 unidad de trabajo = 0,06 m. Fichas con cita: sinapsis.json.
   El impulso es el modelo de Hodgkin y Huxley, calculado aquí y desplazado para que el reposo quede en −60 mV. */
fetch('modelos/sinapsis_rep.json').then(r=>r.ok?r.json():null).catch(()=>null).then(REP=>{const {V3,cl,mix,ss,ES}=DIS,U=.06,V=(x,y,z)=>new V3(x*U,y*U,z*U),L=(e,i)=>ES?e:i;
/* ── colores: lo que envía, ámbar; lo que recibe, azul; la glía, verde ── */
const C={pre:['#cf9a52','#a8703a'],pos:['#7fa3bd','#547a98'],ast:['#93ad78','#7f9b69'],mie:['#e9dfc8','#cbbb98'],vR:['#e8b545','#b5802a'],vO:['#c58ac0','#935a92'],mit:['#c0573f','#8c3626'],rec:['#4f86c6','#2f5f9a'],rI:['#a873c4','#7c4a99'],na:['#e2703a','#c25a2a'],k:['#46a596','#338a7c'],ca:['#c65f8e','#96406a'],den:['#6a5a78','#4a3c58'],nuc:['#8f82bd','#6a5c98'],tub:['#d6cba4','#a99c70'],hen:['#d9cfc0','#b3a890'],gol:['#d99a62','#a96c38'],rer:['#7fb0b0','#558484'],mus:['#b5524a','#87332d'],bom:['#9a86d0','#7a66b4']};
const PZ=[];let va='';
/* una pieza: id de malla, ficha, grupo, nombres, color, separación (en unidades) y opciones */
const P=(m,f,g,t,c,sep,o={})=>{const {esc=130,rel=.2,...r}=o;PZ.push({id:m,va,f,g,t,m:[m],tej:'membrana',solido:1,sep:sep.map(x=>x*U),...r,o:{color:C[c][0],corte:C[c][1],rug:.46,humedo:.45,calor:.14,esc,rel,...r.o}});};
const F1={fina:1};
va='ad';
P('ad_boton','boton','pre',['Botón presináptico','Presynaptic bouton'],'pre',[0,.75,0],{marco:1});
P('ad_axon','axon','pre',['Axón','Axon'],'pre',[-.45,.85,0],{marco:1,o:{color:'#b98544'}});
P('ad_tubulos','tubulos','pre',['Neurotúbulos del axón','Axonal microtubules'],'tub',[-.45,1.05,.1],F1);
P('ad_reserva','vesR','pre',['Vesículas de reserva','Reserve vesicles'],'vR',[0,.6,.75],F1);
P('ad_ancladas','vesA','pre',['Vesículas ancladas','Docked vesicles'],'vR',[0,.3,.45],{...F1,o:{color:'#f2cf6a'}});
P('ad_mito','mito','pre',['Mitocondria del botón','Bouton mitochondrion'],'mit',[-.15,.75,.85]);
P('ad_mitoD','mito','pos',['Mitocondria de la dendrita','Dendrite mitochondrion'],'mit',[0,-1.0,.7]);
P('ad_zona','zona','pre',['Zona activa','Active zone'],'den',[0,.42,0],F1);
P('ad_mpre','mpre','pre',['Membrana presináptica','Presynaptic membrane'],'pre',[0,.22,0],{o:{color:'#e0b270'}});
P('ad_canca','canca','pre',['Canales de calcio','Calcium channels'],'ca',[0,.22,.32],F1);
P('ad_traP','traP','pre',['Transportadores de recaptación','Reuptake transporters'],'gol',[0,.62,.5],F1);
P('ad_hendidura','hend','hen',['Hendidura sináptica','Synaptic cleft'],'hen',[0,0,0],F1);
P('ad_rec','rec','pos',['Receptores','Receptors'],'rec',[0,-.2,.32],F1);
P('ad_mpost','mpost','pos',['Membrana postsináptica','Postsynaptic membrane'],'pos',[0,-.22,0],{o:{color:'#9cc0d6'}});
P('ad_dens','dens','pos',['Densidad postsináptica','Postsynaptic density'],'den',[0,-.36,0],F1);
P('ad_espina','espina','pos',['Espina dendrítica','Dendritic spine'],'pos',[0,-.62,0],{marco:1});
P('ad_dendrita','dend','pos',['Dendrita','Dendrite'],'pos',[0,-1.0,0],{marco:1,o:{color:'#6c93b0'}});
P('ad_tubulosD','tubulosD','pos',['Neurotúbulos de la dendrita','Dendritic microtubules'],'tub',[0,-1.05,.55],F1);
P('ad_astro','astro','gli',['Prolongación del astrocito','Astrocyte process'],'ast',[.85,0,-.1],{marco:1});
P('ad_traA','traA','gli',['Transportadores del astrocito','Astrocyte transporters'],'gol',[.45,0,.45],F1);
va='ei';
P('ei_dendrita','dend','pos',['Dendrita','Dendrite'],'pos',[0,-.55,0],{marco:1});
P('ei_botonE','botE','pre',['Botón excitador','Excitatory bouton'],'pre',[-.15,.55,0],{marco:1});
P('ei_vesE','vesR2','pre',['Vesículas redondas','Round vesicles'],'vR',[-.15,.5,.6],F1);
P('ei_recE','recE','pos',['Receptores excitadores','Excitatory receptors'],'rec',[-.1,-.02,.35],F1);
P('ei_densE','densE','pos',['Densidad postsináptica gruesa','Thick postsynaptic density'],'den',[-.1,-.22,.3],F1);
P('ei_botonI','botI','pre',['Botón inhibidor','Inhibitory bouton'],'pre',[.15,.55,0],{marco:1,o:{color:'#b787b0',corte:'#85567f'}});
P('ei_vesI','vesO','pre',['Vesículas aplanadas','Flattened vesicles'],'vO',[.15,.5,.6],F1);
P('ei_recI','recI','pos',['Receptores inhibidores','Inhibitory receptors'],'rI',[.1,-.05,.35],F1);
P('ei_densI','densI','pos',['Densidades finas y simétricas','Thin, symmetric densities'],'den',[.1,.15,.3],F1);
P('ei_mito','mito','pre',['Mitocondrias','Mitochondria'],'mit',[0,.6,.9]);
va='as';
P('as_soma','soma','pos',['Soma o cuerpo de la neurona','Soma (cell body)'],'pos',[0,-.3,-.55],{marco:1});
P('as_nucleo','nucleo','pos',['Núcleo','Nucleus'],'nuc',[0,-.15,.35]);
P('as_nucleolo','nucleolo','pos',['Nucléolo','Nucleolus'],'nuc',[0,-.1,.9],{o:{color:'#5d4f92',corte:'#463a76'}});
P('as_rer','rer','pos',['Retículo rugoso (sustancia de Nissl)','Rough ER (Nissl substance)'],'rer',[0,-.2,.6]);
P('as_golgi','golgi','pos',['Aparato de Golgi','Golgi apparatus'],'gol',[.25,-.45,.75]);
P('as_mito','mito','pos',['Mitocondrias','Mitochondria'],'mit',[0,-.2,1.0],F1);
P('as_cono','cono','pos',['Cono axónico','Axon hillock'],'pos',[.45,-.65,0],{o:{color:'#5b85a6'}});
P('as_tubulos','tubulos','pos',['Neurotúbulos del axón','Axonal microtubules'],'tub',[.5,-.65,.45],F1);
P('as_boton','botI','pre',['Botones sobre el soma','Boutons on the soma'],'pre',[0,.65,0],{marco:1,o:{color:'#b787b0',corte:'#85567f'}});
P('as_ves','vesO','pre',['Vesículas aplanadas','Flattened vesicles'],'vO',[0,.65,.5],F1);
P('as_dens','densI','hen',['Densidades finas y simétricas','Thin, symmetric densities'],'den',[0,.2,.2],F1);
P('as_rec','recI','pos',['Receptores inhibidores','Inhibitory receptors'],'rI',[0,.12,.4],F1);
P('as_otros','otros','pre',['Otros botones sobre la neurona','Other boutons on the neuron'],'pre',[0,.3,.5],F1);
va='aa';
P('aa_dendrita','dend','pos',['Dendrita','Dendrite'],'pos',[0,-.5,0],{marco:1});
P('aa_botonB','botB','pre',['Botón que recibe el control','Controlled bouton'],'pre',[-.05,.1,0],{marco:1});
P('aa_botonA','botA','pre',['Botón que controla','Controlling bouton'],'pre',[.5,.5,0],{marco:1,o:{color:'#b787b0',corte:'#85567f'}});
P('aa_vesB','vesR2','pre',['Vesículas del botón controlado','Vesicles of the controlled bouton'],'vR',[-.05,.15,.6],F1);
P('aa_vesA','vesO','pre',['Vesículas del botón que controla','Vesicles of the controlling bouton'],'vO',[.5,.5,.6],F1);
P('aa_recB','recPre','pre',['Receptores presinápticos','Presynaptic receptors'],'rI',[.2,.25,.4],F1);
P('aa_recD','rec','pos',['Receptores de la dendrita','Dendrite receptors'],'rec',[0,-.2,.35],F1);
P('aa_dens','dens','hen',['Densidades de la membrana','Membrane densities'],'den',[0,-.1,.25],F1);
P('aa_mito','mito','pre',['Mitocondrias','Mitochondria'],'mit',[0,.3,.9]);
va='dd';
P('dd_mitral','mitral','pos',['Dendrita de la célula mitral','Mitral cell dendrite'],'pos',[0,-.5,0],{marco:1});
P('dd_granulo','granulo','pre',['Espina de la célula granular','Granule cell spine'],'pre',[0,.55,0],{marco:1,o:{color:'#b787b0',corte:'#85567f'}});
P('dd_vesM','vesR2','pos',['Vesículas de la mitral (glutamato)','Mitral vesicles (glutamate)'],'vR',[-.1,-.45,.6],F1);
P('dd_recG','recE','pre',['Receptores de la granular','Granule cell receptors'],'rec',[-.1,.12,.35],F1);
P('dd_densG','densE','pre',['Densidad gruesa de la granular','Thick density of the granule cell'],'den',[-.1,.28,.3],F1);
P('dd_vesG','vesO','pre',['Vesículas de la granular (GABA)','Granule cell vesicles (GABA)'],'vO',[.1,.5,.6],F1);
P('dd_recM','recI','pos',['Receptores de la mitral','Mitral cell receptors'],'rI',[.1,-.12,.35],F1);
P('dd_densM','densI','pos',['Densidades finas del contacto inhibidor','Thin densities of the inhibitory contact'],'den',[.1,.02,.3],F1);
P('dd_mito','mito','pos',['Mitocondrias','Mitochondria'],'mit',[0,0,.9]);
va='el';
P('el_celA','celA','cel',['Membrana de la neurona 1','Membrane of neuron 1'],'pre',[0,.5,0],{marco:1});
P('el_celB','celB','cel',['Membrana de la neurona 2','Membrane of neuron 2'],'pos',[0,-.5,0],{marco:1});
P('el_conA','conex','cel',['Conexones de la neurona 1','Connexons of neuron 1'],'na',[0,.16,.3],F1);
P('el_conB','conex','cel',['Conexones de la neurona 2','Connexons of neuron 2'],'k',[0,-.16,.3],F1);
P('el_mito','mito','cel',['Mitocondrias','Mitochondria'],'mit',[0,0,.8]);
va='pm';
P('pm_axon','axonM','pre',['Axón de la motoneurona','Motor neuron axon'],'pre',[-.45,.75,0],{o:{color:'#b98544'}});
P('pm_mielina','mielina','gli',['Vaina de mielina','Myelin sheath'],'mie',[-.7,1.05,0],{marco:1,rel:.08});
P('pm_schwann','schwannT','gli',['Célula de Schwann terminal','Terminal Schwann cell'],'ast',[0,1.15,0]);
P('pm_boton','botPM','pre',['Botón terminal','Axon terminal'],'pre',[0,.65,0],{marco:1});
P('pm_ves','vesACh','pre',['Vesículas con acetilcolina','Acetylcholine vesicles'],'vR',[0,.6,.7],F1);
P('pm_mito','mito','pre',['Mitocondrias del botón','Terminal mitochondria'],'mit',[0,.7,1.0]);
P('pm_zona','zona','pre',['Zonas activas','Active zones'],'den',[0,.4,.35],F1);
P('pm_lamina','lamina','hen',['Lámina basal','Basal lamina'],'hen',[0,.22,0],F1);
P('pm_ache','ache','hen',['Acetilcolinesterasa','Acetylcholinesterase'],'ca',[0,.2,.4],F1);
P('pm_rec','recN','pos',['Receptores nicotínicos','Nicotinic receptors'],'rec',[0,.02,.4],F1);
P('pm_sarco','sarco','pos',['Sarcolema con pliegues','Sarcolemma with folds'],'mus',[0,-.15,0],{marco:1,o:{color:'#c98578',corte:'#9a5247'}});
P('pm_nucleo','nucleoM','pos',['Núcleo de la fibra muscular','Muscle fibre nucleus'],'nuc',[.35,-.2,.6]);
P('pm_mitom','mito','pos',['Mitocondrias de la fibra','Muscle fibre mitochondria'],'mit',[0,-.4,.8],F1);
P('pm_fib','fib','pos',['Miofibrillas','Myofibrils'],'mus',[0,-.65,0],{marco:1});
va='ne';
const R1='na1',R2='na2';
P('ne_1soma','soma',R1,['Soma de la neurona 1','Soma of neuron 1'],'pre',[-.25,.15,0],{marco:1});
P('ne_1nucleo','nucleo',R1,['Núcleo','Nucleus'],'nuc',[-.25,.15,.65]);
P('ne_1dend','dend',R1,['Dendritas de la neurona 1','Dendrites of neuron 1'],'pre',[-.45,.3,0],{marco:1,...F1,o:{color:'#bd8a4a'}});
P('ne_1esp','espina',R1,['Espinas dendríticas','Dendritic spines'],'pre',[-.7,.45,.1],{...F1,o:{color:'#ecc684'}});
P('ne_1cono','cono',R1,['Cono axónico','Axon hillock'],'pre',[-.1,0,0],{o:{color:'#e08a4a',corte:'#a85a28'}});
P('ne_axon','axon',R1,['Axón','Axon'],'pre',[0,-.1,0],{...F1,o:{color:'#d9a052'}});
P('ne_mielina','mielina','gli',['Vaina de mielina','Myelin sheath'],'mie',[0,.3,0],{rel:.08});
P('ne_boton','boton',R1,['Botones terminales','Axon terminals'],'vR',[-.08,.08,.15],F1);
P('ne_2soma','soma',R2,['Soma de la neurona 2','Soma of neuron 2'],'pos',[.45,-.1,0],{marco:1});
P('ne_2nucleo','nucleo',R2,['Núcleo de la neurona 2','Nucleus of neuron 2'],'nuc',[.45,-.1,.65]);
P('ne_2dend','dend',R2,['Dendritas de la neurona 2','Dendrites of neuron 2'],'pos',[.6,-.15,0],{marco:1,...F1,o:{color:'#6c93b0'}});
P('ne_2esp','espina',R2,['Espinas de la neurona 2','Spines of neuron 2'],'pos',[.85,-.2,.1],{...F1,o:{color:'#a9cbe0'}});
P('ne_2cono','cono',R2,['Cono axónico de la neurona 2','Axon hillock of neuron 2'],'pos',[.45,-.4,0],{o:{color:'#3f86b8',corte:'#285f88'}});
P('ne_oligo','oligo','gli',['Oligodendrocito','Oligodendrocyte'],'k',[0,.65,0],{...F1,o:{color:'#7ba58c',corte:'#557a64'}});
P('ne_astro','astro','gli',['Astrocito','Astrocyte'],'ast',[0,-.6,0],F1);
va='ax';
P('ax_axonM','axon','con',['Axón con mielina','Myelinated axon'],'pre',[0,.05,0],{marco:1,o:{corte:'#dcae6c'}});
P('ax_mielina','mielina','con',['Vaina de mielina','Myelin sheath'],'mie',[0,.45,0],{marco:1,rel:.08});
P('ax_schwann','schwann','con',['Células de Schwann','Schwann cells'],'ast',[0,.95,0]);
P('ax_canM','canna','con',['Canales de sodio del nodo','Sodium channels at the node'],'na',[0,.05,.45],F1);
P('ax_axonA','axonA','sin',['Axón sin mielina','Unmyelinated axon'],'pre',[0,.25,0],{marco:1,o:{corte:'#dcae6c'}});
P('ax_canA','canna','sin',['Canales a lo largo del axón','Channels along the axon'],'na',[0,.35,.35],F1);
P('ax_otros','axonA','sin',['Otros axones sin mielina','Other unmyelinated axons'],'pre',[0,-.05,.55],{o:{color:'#b98544'}});
P('ax_remak','remak','sin',['Célula de Schwann sin mielina','Non-myelinating Schwann cell'],'ast',[0,-.45,0],{marco:1});
va='ca';
P('ca_memb','memb','mem',['Membrana del axón','Axon membrane'],'hen',[0,0,-.3],{marco:1,rel:.05,o:{color:'#d9b27c',corte:'#e8d6b4'}});
P('ca_na','canna','mem',['Canal de sodio','Sodium channel'],'na',[0,.35,.1],{marco:1});
P('ca_inac','inac','mem',['Compuerta de inactivación','Inactivation gate'],'na',[0,-.3,.2],{...F1,o:{color:'#f2c14e',corte:'#b98a26'}});
P('ca_k','cank','mem',['Canal de potasio','Potassium channel'],'k',[0,.35,.1],{marco:1});
P('ca_fuga','canfuga','mem',['Canal de fuga de potasio','Potassium leak channel'],'k',[0,.35,.1],{o:{color:'#7d9fc4',corte:'#55779c'}});
P('ca_bomba','bomba','mem',['Bomba de sodio y potasio','Sodium-potassium pump'],'bom',[0,.35,.1],{marco:1});
/* ── piezas repetidas: cada una guarda dónde está para poder moverla ── */
const CO={};/* pieza → {n: copias, nv: vértices de cada una, p: posición base, c: centros} */
const repite=(D,k,[mol,a])=>{const g=D.m[mol],P0=g.attributes.position,N0=g.attributes.normal,I0=g.index,n=a.length/8,nv=P0.count,ni=I0.count,p=new Float32Array(n*nv*3),q=new Float32Array(n*nv*3),ix=new Uint32Array(n*ni),c=[],ej=[];
 for(let i=0;i<n;i++){const [x,y,z,a1,b1,c1,gi,e]=a.slice(i*8,i*8+8),Y=new V3(a1,b1,c1).normalize(),A=Math.abs(Y.x)<.9?new V3(1,0,0):new V3(0,0,1),X=A.addScaledVector(Y,-A.dot(Y)).normalize(),Z=new V3().crossVectors(X,Y),s=Math.sin(gi),k=Math.cos(gi),X2=X.clone().multiplyScalar(k).addScaledVector(Z,s),Z2=Z.clone().multiplyScalar(k).addScaledVector(X,-s);
  for(let j=0;j<nv;j++){const u=P0.getX(j)*e,v=P0.getY(j)*e,w=P0.getZ(j)*e,l=N0.getX(j),m=N0.getY(j),o=N0.getZ(j),t=(i*nv+j)*3;p[t]=X2.x*u+Y.x*v+Z2.x*w+x*U;p[t+1]=X2.y*u+Y.y*v+Z2.y*w+y*U;p[t+2]=X2.z*u+Y.z*v+Z2.z*w+z*U;q[t]=X2.x*l+Y.x*m+Z2.x*o;q[t+1]=X2.y*l+Y.y*m+Z2.y*o;q[t+2]=X2.z*l+Y.z*m+Z2.z*o;}
  for(let j=0;j<ni;j++)ix[i*ni+j]=I0.getX(j)+i*nv;c.push(new V3(x*U,y*U,z*U));ej.push(Y);}
 const G=new THREE.BufferGeometry();G.setAttribute('position',new THREE.BufferAttribute(p,3));G.setAttribute('normal',new THREE.BufferAttribute(q,3));G.setIndex(new THREE.BufferAttribute(ix,1));D.m[k]=G;CO[k]={G,n,nv,p:p.slice(),c,ej};};
const ab=(id,o={})=>({id:'c_'+id,va:id,t:['Corte por la mitad','Cut in half'],n:[0,0,-1],c:[.06,0],corta:PZ.filter(p=>p.va===id&&!(o.no||[]).includes(p.id)).map(p=>p.id),cam:o.cam,...o});
const GT=['La neurona y el impulso','The neuron and the impulse'],GS=['Tipos de sinapsis','Types of synapse'],GE=['Según su efecto','By effect'];
const VAR=[
 {id:'ad',gr:GS,t:['Axodendrítica','Axodendritic'],x:['De un axón a una dendrita, aquí sobre una espina. Es la más frecuente.','From an axon to a dendrite, here on a spine. The most common type.'],cam:[16,9],hol:1,ab:'c_ad',fun:'ciclo'},
 {id:'as',gr:GS,t:['Axosomática','Axosomatic'],x:['De un axón al cuerpo de la neurona.','From an axon to the cell body.'],cam:[14,12],hol:1,ab:'c_as',fun:'ciclo'},
 {id:'aa',gr:GS,t:['Axoaxónica','Axoaxonic'],x:['De un axón a otro: regula cuánto transmisor libera.','From one axon to another: it controls how much transmitter is released.'],cam:[12,8],hol:1,ab:'c_aa',fun:'ciclo'},
 {id:'dd',gr:GS,t:['Dendrodendrítica','Dendrodendritic'],x:['Entre dos dendritas y en los dos sentidos. Ejemplo: el bulbo olfatorio.','Between two dendrites, in both directions. Example: the olfactory bulb.'],cam:[12,8],hol:1,ab:'c_dd',fun:'ciclo'},
 {id:'el',gr:GS,t:['Eléctrica','Electrical'],x:['Dos neuronas unidas por canales: la corriente pasa directamente.','Two neurons joined by channels: current flows straight through.'],cam:[16,12],hol:1,ab:'c_el',fun:'potencial'},
 {id:'pm',gr:GS,t:['Placa motora','Neuromuscular junction'],x:['De una motoneurona a una fibra del músculo.','From a motor neuron to a muscle fibre.'],cam:[16,12],hol:1,ab:'c_pm',fun:'ciclo'},
 {id:'ei',gr:GE,t:['Excitadora e inhibidora','Excitatory and inhibitory'],x:['Las dos sobre la misma dendrita, para compararlas.','Both on the same dendrite, to compare them.'],cam:[8,7],hol:1,ab:'c_ei',fun:'transmisores'},
 {id:'ne',gr:GT,t:['Dos neuronas conectadas','Two connected neurons'],x:['Dendritas, soma, axón con mielina y botones sobre otra neurona.','Dendrites, soma, myelinated axon and terminals on another neuron.'],cam:[6,8],hol:1,fun:'senal'},
 {id:'ax',gr:GT,t:['Axón con mielina y sin mielina','Myelinated and unmyelinated axon'],x:['Dos fibras nerviosas periféricas, para comparar cómo conducen.','Two peripheral nerve fibres, to compare how they conduct.'],cam:[24,14],hol:1,ab:'c_ax',fun:'conduccion'},
 {id:'ca',gr:GT,t:['Canales de la membrana','Membrane channels'],x:['Los canales de sodio y potasio y la bomba, en la membrana del axón.','Sodium and potassium channels and the pump, in the axon membrane.'],cam:[14,10],hol:1.12,ab:'c_ca',fun:'potencial'}];
DIS.organo({id:'sinapsis',titulo:['Neurona y sinapsis','Neuron and synapse'],modelos:['modelos/sinapsis.glb'],fichas:'sinapsis.json',cam:[16,9],
prepara(D){for(const k in REP)repite(D,k,REP[k]);},
monta(D){const s=document.createElement('style');s.textContent=`#var h3:first-of-type{margin:10px 56px 12px 8px}#esq{position:fixed;left:26px;top:66px;margin:0;font-size:14px;color:var(--mu);pointer-events:none;z-index:1}@media(max-width:760px){#esq{left:14px;right:76px;top:62px;font-size:13px;line-height:1.25}}body.lista #esq{display:none}`;document.head.append(s);
 const e=document.createElement('p');e.id='esq';e.textContent=L('Esquema: ni los tamaños ni el número de piezas son los reales.','Diagram: sizes and number of parts are not real.');document.querySelector('#cab').after(e);},
grupos:[{id:'pre',t:['Parte que envía','Sending side']},{id:'hen',t:['Entre las dos células','Between the two cells']},{id:'pos',t:['Parte que recibe','Receiving side']},{id:'cel',t:['Las dos neuronas','The two neurons']},{id:R1,t:['Neurona 1','Neuron 1']},{id:R2,t:['Neurona 2','Neuron 2']},{id:'con',t:['Fibra con mielina','Myelinated fibre']},{id:'sin',t:['Fibra sin mielina','Unmyelinated fibre']},{id:'mem',t:['Membrana y canales','Membrane and channels']},{id:'gli',t:['Glía','Glia']}],
piezas:PZ,variantes:VAR,
aberturas:[ab('ad',{cam:[16,9]}),ab('as',{cam:[14,12]}),ab('aa',{cam:[12,8]}),ab('dd',{cam:[12,8]}),ab('el',{cam:[16,12]}),ab('pm',{cam:[16,12]}),ab('ei',{cam:[8,7]}),ab('ax',{cam:[24,14]}),ab('ca',{cam:[14,10]}),ab('ne',{cam:[6,8]})],
enlaces:[{t:['Placa motora paso a paso','Neuromuscular junction step by step'],msg:{a:'sinapsis'}},{t:['La glía por dentro','Glia up close'],msg:{a:'neurona'}}]});});
