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
P('aa_dens','dens','pos',['Densidad postsináptica','Postsynaptic density'],'den',[0,-.36,.25],F1);
P('aa_densI','densI','hen',['Densidades finas del contacto','Thin densities of the contact'],'den',[.22,.27,.3],F1);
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
/* ── «Funciona» ── */
const TELE=()=>innerWidth<=760,V0=-60,VU=-45;let DD=null;
const PR=n=>'Prometheus, Neuroanatomía, p. '+n,NO=n=>'Neuroscience Online (UTHealth), '+L('cap. ','ch. ')+n;
/* la luz del impulso: aclara el tejido por donde pasa (de día, lo enciende en rojo para que se distinga del ámbar) */
const uCl={value:DIS.lin(DIS.CLARO?'#d4240f':'#ff4a12').multiplyScalar(DIS.CLARO?1.1:1.7)},uCp={value:new THREE.Color()},ENC='uniform vec3 uCl;vec3 enc(vec3 c,float w){return mix(c,uCl,clamp(w,0.,1.)*.88);}';
const un=v=>({value:v}),US={dr:un(0),dk:un(0),so:un(0),co:un(0),s:un(-9),sk:un(0),r:un(-9),bo:un(0),e:un(0),s2:un(0),c2:un(0)},UX={f:un(-9),fk:un(0),n:un([0,0,0,0])},UC={s:un(-9),bo:un(0),po:un(0)};
const BOT=[[1.149,-.686,.002],[1.393,-.832,.286],[1.491,-.095,.101],[1.648,-.784,.056],[1.909,-.739,.07],[2.127,.478,-.251],[2.175,.188,-.069],[2.042,-.503,.144]],NOD=[-1.25,-.729,-.183,.353,.93],XN=[-1.55,-.52,.52,1.55];
const luz=(id,u,decl,w,col)=>{const p=PZ.find(p=>p.id===id);Object.assign(p.o,{u:{uCl:col||uCl,...u},fdef:ENC+decl,luz:`{vec3 q=vPo/.06;outgoingLight=enc(outgoingLight,${w});}`});};
luz('ne_1dend',{uA:US.dr,uB:US.dk},'uniform float uA,uB;','uB*exp(-pow((length(q-vec3(-2.05,.55,0.))-uA)/.13,2.))');luz('ne_1esp',{uA:US.dr,uB:US.dk},'uniform float uA,uB;','uB*exp(-pow((length(q-vec3(-2.05,.55,0.))-uA)/.13,2.))');
luz('ne_1soma',{uA:US.so},'uniform float uA;','uA');luz('ne_1cono',{uA:US.co},'uniform float uA;','uA');
luz('ne_axon',{uA:US.s,uB:US.sk,uR:US.r},'uniform float uA,uB,uR;','q.x<.94?uB*exp(-pow((q.x-uA)/.075,2.)):exp(-pow((length(q-vec3(.95,.08,0.))-uR)/.16,2.))');luz('ne_mielina',{uA:US.s,uB:US.sk},'uniform float uA,uB;','.55*uB*exp(-pow((q.x-uA)/.05,2.))');
luz('ne_boton',{uA:US.bo},'uniform float uA;','uA');for(const i of ['ne_2dend','ne_2esp'])luz(i,{uA:US.e,uP:un(BOT.map(p=>new V3(...p)))},'uniform float uA;uniform vec3 uP[8];float ce(vec3 q){float w=0.;for(int i=0;i<8;i++)w+=exp(-pow(length(q-uP[i])/(.1+.24*uA),2.));return w;}','uA*ce(q)');luz('ne_2soma',{uA:US.s2},'uniform float uA;','uA');luz('ne_2cono',{uA:US.c2},'uniform float uA;','uA');
const LA='uniform float uA,uB;float on(float x){float d=uA-x;return uB*(d>0.?exp(-d/.3):exp(-pow(d/.06,2.)));}',LM='uniform float uN[4];float no(float x){return uN[0]*exp(-pow((x+1.55)/.14,2.))+uN[1]*exp(-pow((x+.52)/.14,2.))+uN[2]*exp(-pow((x-.52)/.14,2.))+uN[3]*exp(-pow((x-1.55)/.14,2.));}';
luz('ax_axonA',{uA:UX.f,uB:UX.fk},LA,'on(q.x)');luz('ax_canA',{uA:UX.f,uB:UX.fk},LA,'on(q.x)');luz('ax_axonM',{uN:UX.n},LM,'no(q.x)');luz('ax_canM',{uN:UX.n},LM,'no(q.x)');
/* ── modelo de Hodgkin y Huxley (1952), desplazado +5 mV ── */
const HH=(()=>{const dt=.005,a=[];let V=-65,m=.0529,h=.5961,n=.3177;for(let i=0;i<=2400;i++){const t=i*dt,I=t>.6&&t<1.1?18:0,am=.1*(V+40)/(1-Math.exp(-(V+40)/10)),bm=4*Math.exp(-(V+65)/18),ah=.07*Math.exp(-(V+65)/20),bh=1/(1+Math.exp(-(V+35)/10)),an=.01*(V+55)/(1-Math.exp(-(V+55)/10)),bn=.125*Math.exp(-(V+65)/80);
 a.push({t,V:V+5,na:m*m*m,h,k:n**4});V+=dt*(I-120*m**3*h*(V-50)-36*n**4*(V+77)-.3*(V+54.4));m+=dt*(am*(1-m)-bm*m);h+=dt*(ah*(1-h)-bh*h);n+=dt*(an*(1-n)-bn*n);}
 let qn=0,qk=0;const kM=Math.max(...a.map(x=>x.k));for(const x of a){x.k0=x.k/kM;x.g=x.na*x.h;qn+=x.g*(55-x.V)*dt;qk+=x.k*(x.V+72)*dt;x.qn=qn;x.qk=qk;}const gM=Math.max(...a.map(x=>x.g));for(const x of a){x.g/=gM;x.qn/=qn;x.qk/=qk;}
 const at=t=>a[Math.round(cl(t,0,12)/dt)],i=f=>a.find(f).t,tu=i(x=>x.V>=VU),tp=a.reduce((p,x)=>x.V>p.V?x:p).t,tr=i(x=>x.t>tp&&x.V<=V0),tm=a.reduce((p,x)=>x.t>tp&&x.V<p.V?x:p).t;return {a,at,tu,tp,tr,tm,T:tm+4.5};})();
/* ── iones y moléculas: puntos sombreados como bolitas; no son anatomía ── */
let PU=null;const NP=460;
const puntos=D=>{const g=new THREE.BufferGeometry(),A=(n,c)=>{const b=new THREE.BufferAttribute(new Float32Array(NP*c),c);b.setUsage(THREE.DynamicDrawUsage);g.setAttribute(n,b);return b;},p=A('position',3),c=A('col',3),t=A('tam',1);
 const m=new THREE.ShaderMaterial({transparent:true,toneMapped:false,uniforms:{uH:{value:900}},blending:THREE.CustomBlending,blendSrc:THREE.SrcAlphaFactor,blendDst:THREE.OneMinusSrcAlphaFactor,blendSrcAlpha:THREE.OneFactor,blendDstAlpha:THREE.OneMinusSrcAlphaFactor,
  vertexShader:'attribute vec3 col;attribute float tam;uniform float uH;varying vec3 vC;varying float vP;void main(){vC=col;vec4 mv=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*mv;vP=tam*projectionMatrix[1][1]*uH*.5/-mv.z;gl_PointSize=tam>0.?max(vP,2.):0.;}',
  fragmentShader:'varying vec3 vC;varying float vP;void main(){vec2 p=gl_PointCoord*2.-1.;float r=dot(p,p);if(r>1.)discard;vec3 n=vec3(p.x,-p.y,sqrt(1.-r));float l=max(dot(n,normalize(vec3(-.5,.7,.7))),0.);gl_FragColor=vec4(vC*(.5+.62*l)+.4*pow(l,22.),smoothstep(1.,1.-4./max(vP,4.),r));}'});
 const x=new THREE.Points(g,m);x.frustumCulled=false;x.visible=false;x.renderOrder=999;const z=new THREE.Vector2();x.onBeforeRender=R=>{R.getDrawingBufferSize(z);m.uniforms.uH.value=z.y;};D.S.add(x);D.extra=[x];
 PU={x,p,c,t,n:0,ini(){this.n=0;},pon(X,Y,Z,s,q){if(this.n>=NP||s<=.0005)return;const i=this.n++;p.setXYZ(i,X*U,Y*U,Z*U);t.setX(i,s*U);c.setXYZ(i,q[0],q[1],q[2]);},fin(){g.setDrawRange(0,this.n);p.needsUpdate=c.needsUpdate=t.needsUpdate=true;}};};
const rgb=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255),QI={na:rgb('#ff8f4d'),k:rgb('#4fd0bb'),ca:rgb('#ff7fb2'),cl:rgb('#f6f3ea')};
const frac=x=>x-Math.floor(x),AZ=(()=>{let s=7;const a=[];for(let i=0;i<2600;i++){s=(s*16807)%2147483647;a.push(s/2147483647);}return i=>a[i%2600];})();
const tiembla=(i,t,a)=>[a*Math.sin(t*1.7+i*2.1),a*Math.sin(t*2.1+i*1.3),a*Math.sin(t*1.4+i*3.7)];
/* mueve cada copia de una pieza repetida: f(i, centro) → {o: desplazamiento, e: tamaño, r: ensanche alrededor de su eje} */
const mueve=(k,f)=>{const c=CO[k],P=c.G.attributes.position,a=P.array;for(let i=0;i<c.n;i++){const m=f(i,c.c[i])||{},C0=c.c[i],Y=c.ej[i],e=m.e??1,r=m.r||0,o=m.o||[0,0,0];for(let j=i*c.nv*3,z=j+c.nv*3;j<z;j+=3){const x=c.p[j]-C0.x,y=c.p[j+1]-C0.y,w=c.p[j+2]-C0.z,d=(x*Y.x+y*Y.y+w*Y.z)*r,b=1+r;a[j]=C0.x+(x*b-Y.x*d)*e+o[0]*U;a[j+1]=C0.y+(y*b-Y.y*d)*e+o[1]*U;a[j+2]=C0.z+(w*b-Y.z*d)*e+o[2]*U;}}P.needsUpdate=true;};
const quieto=k=>{const c=CO[k];c.G.attributes.position.array.set(c.p);c.G.attributes.position.needsUpdate=true;};
/* compuerta: acerca al eje la pared del poro. a = 0 cerrado, 1 abierto */
const compuerta=(k,a,y0,r1)=>{const c=CO[k],P=c.G.attributes.position;if(!c.gt){c.gt=[];for(let i=0;i<c.n;i++)for(let j=i*c.nv;j<(i+1)*c.nv;j++){const x=c.p[j*3]/U-c.c[i].x/U,y=c.p[j*3+1]/U,z=c.p[j*3+2]/U,r=Math.hypot(x,z),w=Math.exp(-(((y-y0)/.055)**2))*(1-ss(r1*.55,r1,r));if(w>.02)c.gt.push([j,c.c[i].x,x,z,r,w]);}}
 for(const [j,X,x,z,r,w] of c.gt){const q=Math.max(.0015,r-.024*(1-a)*w+.009*a*w)/Math.max(r,1e-5);P.array[j*3]=X+x*q*U;P.array[j*3+2]=z*q*U;}P.needsUpdate=true;};
/* ── gráfica: potencial y canales abiertos ── */
const colG=DIS.CLARO?{na:'#b0461a',k:'#1d7062'}:{na:'#ff9a66',k:'#5cc9b6'};let GR=null;
const grafica=(h)=>{quitaG();const e=document.createElement('figure');e.id='gra';e.className='pan';e.innerHTML=h;document.body.append(e);GR=e;return e;},quitaG=()=>{if(GR)GR.remove();GR=null;};
const txt=(x,y,s,o='')=>`<text x="${x}" y="${y}" ${o}>${s}</text>`,eje=(x0,x1,yy,vs)=>vs.map(([v,c])=>`<path class="${c||'g'}" d="M${x0} ${yy(v).toFixed(1)}H${x1}"/>`+txt(x0-6,yy(v)+4,String(v).replace('-','−'),'text-anchor="end"')).join('');
const senda=(a,X,Y)=>'M'+a.map(p=>X(p).toFixed(1)+' '+Y(p).toFixed(1)).join('L');
const GP={hace(){const t=TELE(),w=t?Math.min(innerWidth-16,560):380,H1=t?112:210,H2=t?0:86,x0=44,x1=w-12,X=T=>x0+(x1-x0)*T/HH.T,Y=v=>14+(H1-22)*(50-v)/135,yb=H1+34+H2,Z=v=>yb-(H2-14)*v,a=HH.a.filter((q,i)=>i%6===0&&q.t<=HH.T);this.X=X;this.Y=Y;this.Z=Z;this.a=a;this.t=t;
  const e=grafica(`<figcaption>${L('Potencial de la membrana (mV)','Membrane potential (mV)')}</figcaption><svg viewBox="0 0 ${w} ${t?H1+22:yb+26}" role="img" aria-label="${L('Gráfica del potencial de acción: reposo en −60, umbral en −45 y pico cerca de +40 milivoltios','Action potential graph: rest at −60, threshold at −45 and peak near +40 millivolts')}">
   ${eje(x0,x1,Y,[[40],[0],[-45,'u'],[-80]])}${txt(x1,Y(-45)-5,L('umbral','threshold'),'text-anchor="end"')}<path class="f" d="${senda(a,p=>X(p.t),p=>Y(p.V))}"/><path class="l" id="gV"/><circle r="5" id="gP"/>
   ${t?'':`${txt(x0-30,H1+24,L('Canales abiertos','Open channels'),'class="t"')}<path class="g" d="M${x0} ${yb}H${x1}"/><path class="f" d="${senda(a,p=>X(p.t),p=>Z(p.g))}"/><path class="f" d="${senda(a,p=>X(p.t),p=>Z(p.k0))}"/><path class="l" id="gN" style="stroke:${colG.na}"/><path class="l" id="gK" style="stroke:${colG.k}"/>${txt(X(HH.tp)-8,Z(1)+6,L('sodio','sodium'),`text-anchor="end" style="fill:${colG.na}"`)}${txt(X(HH.tr)+18,Z(.92),L('potasio','potassium'),`style="fill:${colG.k}"`)}`}
   ${[0,2,4,6].filter(T=>T<HH.T).map(T=>txt(X(T),(t?H1:yb)+16,T,'text-anchor="middle"')).join('')}${txt(x1,(t?H1:yb)+16,L('milisegundos','milliseconds'),'text-anchor="end"')}</svg>`);this.q=i=>e.querySelector(i);},
 pon(T){const a=this.a.filter(p=>p.t<=T),h=HH.at(T);a.push(h);this.q('#gV').setAttribute('d',senda(a,p=>this.X(p.t),p=>this.Y(p.V)));const c=this.q('#gP');c.setAttribute('cx',this.X(T));c.setAttribute('cy',this.Y(h.V));if(!this.t){this.q('#gN').setAttribute('d',senda(a,p=>this.X(p.t),p=>this.Z(p.g)));this.q('#gK').setAttribute('d',senda(a,p=>this.X(p.t),p=>this.Z(p.k0)));}}};
/* potencial a lo largo de las dos fibras, en el mismo instante */
const GC={hace(){const t=TELE(),w=t?Math.min(innerWidth-16,560):380,H=t?36:120,x0=44,x1=w-12;this.X=x=>x0+(x1-x0)*(x+2.3)/4.6;const Y=i=>v=>i*(H+26)+22+(H-8)*(50-v)/135;this.Y=[Y(0),Y(1)];const g=(i,n)=>txt(x0,i*(H+26)+14,n,`class="t" id="gt${i}"`)+eje(x0,x1,this.Y[i],[[40],[-60]])+`<path class="l" id="gc${i}"/>`;
  const e=grafica(`<figcaption>${L('Potencial a lo largo del axón (mV)','Potential along the axon (mV)')}</figcaption><svg viewBox="0 0 ${w} ${2*(H+26)+22}" role="img" aria-label="${L('Dos gráficas del potencial a lo largo del axón, con mielina y sin ella','Two graphs of the potential along the axon, with and without myelin')}">${g(0,L('Con mielina','Myelinated'))}${XN.map((x,i)=>`<circle r="4.500" id="gn${i}" cx="${this.X(x)}"/>`).join('')}${g(1,L('Sin mielina','Unmyelinated'))}${txt(x1,2*(H+26)+14,L('distancia →','distance →'),'text-anchor="end"')}</svg>`);this.q=i=>e.querySelector(i);},
 pon(vn,fA,des){const p=[[-2.3,mix(V0,vn[0],.25)],...XN.map((x,i)=>[x,vn[i]]),[2.3,mix(V0,vn[3],.25)]];this.q('#gc0').setAttribute('d',senda(p,q=>this.X(q[0]),q=>this.Y[0](q[1])));{const n=des?L('Mielina perdida','Myelin lost'):L('Con mielina','Myelinated'),q=this.q('#gt0');if(q.textContent!==n)q.textContent=n;}XN.forEach((x,i)=>this.q('#gn'+i).setAttribute('cy',this.Y[0](vn[i])));const a=[];for(let x=-2.3;x<=2.301;x+=.04)a.push([x,fA(x)]);this.q('#gc1').setAttribute('d',senda(a,q=>this.X(q[0]),q=>this.Y[1](q[1])));}};
const onda=t=>t<=0?V0:HH.at(HH.tu-.12+t).V;/* forma del impulso contada desde que se dispara */
const paso=(P,k)=>{const j=Math.max(0,P.findIndex(p=>k>=p.k[0]&&k<p.k[1]));return [j,cl((k-P[j].k[0])/(P[j].k[1]-P[j].k[0]))];};
const pasos=(a)=>a.map((p,i)=>({k:[i/a.length,(i+1)/a.length],...p}));
const ROT=(id,es,en,x,y,z)=>({id,t:[es,en],v:V(x,y,z)});
let ESQ=null;const aviso=b=>{ESQ.textContent=b?TELE()?L('Esquema, no a escala. Las bolitas son símbolos de iones y moléculas.','Diagram, not to scale. The balls are symbols for ions and molecules.'):L('Esquema: ni los tamaños ni el número de piezas son los reales. Las bolitas son símbolos de iones y moléculas.','Diagram: sizes and number of parts are not real. The small balls are symbols for ions and molecules.'):L('Esquema: ni los tamaños ni el número de piezas son los reales.','Diagram: sizes and number of parts are not real.');};
const limpia=()=>{quitaG();aviso(false);PU.x.visible=false;for(const u of [US,UX,UC])for(const k in u)if(k!=='n')u[k].value=/^(s|r|f)$/.test(k)?-9:0;UX.n.value=[0,0,0,0];for(const p of Object.values(DD.p))p.fan=false;};

const senal={id:'senal',va:'ne',t:['La señal','The signal'],dur:40,nota:['Muy a cámara lenta.','In very slow motion.'],entra(D){D.fuerza={};},sale(){limpia();},
 pasos:pasos([
  {cam:[4,8],marco:['ne_1soma','ne_1dend'],hol:1.25,t:['Llegan señales a las dendritas','Signals reach the dendrites'],x:['Otras neuronas hacen sinapsis en las dendritas y en el soma. Cada contacto cambia un poco el potencial de la membrana: unos acercan al umbral y otros alejan.','Other neurons synapse on the dendrites and the soma. Each contact changes the membrane potential slightly: some bring it closer to threshold and others move it away.'],c:PR(292),rot:[ROT('ne_1dend','Dendritas','Dendrites',-2.3,1.35,.05),ROT('ne_1soma','Soma','Soma',-2.05,.55,.3)]},
  {cam:[4,8],marco:['ne_1soma','ne_1cono'],hol:1.7,t:['Se suman en el cono axónico','They add up at the axon hillock'],x:['El cono axónico suma lo que llega a la vez y lo que llega seguido. Si se alcanza el umbral, nace un potencial de acción. Si no, no sale nada.','The axon hillock adds signals that arrive together and signals that arrive close in time. If threshold is reached, an action potential starts. If not, nothing leaves.'],c:PR(292)+'; '+NO(6),rot:[ROT('ne_1cono','Cono axónico','Axon hillock',-1.68,.3,.08)]},
  {cam:[4,8],marco:['ne_1cono','ne_axon','ne_oligo'],t:['Recorre el axón','It travels along the axon'],x:['El impulso no se debilita por el camino: va completo o no va. Con mielina, salta de un nodo de Ranvier al siguiente.','The impulse does not weaken on the way: it travels in full or not at all. With myelin, it jumps from one node of Ranvier to the next.'],c:PR('292, 294'),rot:[ROT('ne_mielina','Vaina de mielina','Myelin sheath',.08,-.08,.1),ROT('ne_axon','Nodo de Ranvier','Node of Ranvier',-.729,-.094,.09)]},
  {cam:[10,8],marco:['ne_boton','ne_2soma'],hol:1.15,t:['Pasa a la otra neurona','It passes to the other neuron'],x:['En los botones, el impulso hace que salga el neurotransmisor. Este cambia el potencial de la segunda neurona, y todo vuelve a empezar.','At the terminals, the impulse triggers the release of neurotransmitter. This changes the potential of the second neuron, and the process starts again.'],c:PR('292-293'),rot:[ROT('ne_boton','Botones terminales','Axon terminals',1.149,-.686,.06),ROT('ne_2soma','Soma de la neurona 2','Soma of neuron 2',2.35,-.75,.3)]}]),
 cada(D,k){const [j,u]=paso(this.pasos,k),z=(n)=>{const q=frac(u*n);return [q,Math.sin(Math.PI*q)];};for(const q in US)US[q].value=/^(s|r)$/.test(q)?-9:0;
  if(j===0){const [q,a]=z(3);US.dr.value=mix(1.45,.35,q);US.dk.value=.95*Math.min(1,a*2);US.so.value=.5*ss(.7,1,q)+.25*u*(1-ss(.7,1,q));}
  if(j===1){/* dos llegadas que no bastan y una suma que sí */const p=(a,w)=>Math.exp(-(((u-a)/w)**2));US.dr.value=mix(1.1,.35,frac(u*4));US.dk.value=.6*Math.sin(Math.PI*frac(u*4))*(u<.75?1:0);US.so.value=.3*p(.2,.07)+.3*p(.42,.07)+.75*p(.72,.1);US.co.value=.22*p(.23,.06)+.22*p(.45,.06)+ss(.72,.8,u);}
  if(j===2){US.co.value=1-ss(0,.12,u);const a=u/.8*4.6,i=Math.min(4,Math.floor(a));if(a<.6){US.s.value=mix(-1.62,NOD[0],a/.6);US.sk.value=1;}else{const b=a-.6,n=Math.min(4,Math.floor(b)),f=b-n;/* se queda en el nodo y pasa deprisa al siguiente */US.s.value=n>=4?NOD[4]:mix(NOD[n],NOD[n+1],ss(.72,1,f));US.sk.value=n>=4?1-ss(.0,.5,b-4):1-.45*Math.sin(Math.PI*ss(.72,1,f));}US.r.value=u>.76?mix(-.1,1.5,(u-.76)/.24):-9;}
  if(j===3){US.r.value=u<.18?mix(.5,1.6,u/.18):-9;US.bo.value=ss(.08,.18,u)*(1-ss(.4,.55,u));US.e.value=.9*ss(.22,.42,u)*(1-ss(.75,.95,u));US.s2.value=.7*ss(.45,.65,u)*(1-ss(.8,1,u));US.c2.value=ss(.68,.78,u)*(1-ss(.92,1,u));}D.pide();}};

/* la bola tapa el canal hasta TA: es lo que dura en pantalla el periodo refractario absoluto */
const TA=HH.tm+.9,TC=[0,.62,HH.tu,HH.tp,HH.tr,HH.tm+.2,TA,HH.T],KC=TC.map((q,i)=>i/7);
const potencial={id:'potencial',va:'ca',t:['El impulso','The impulse'],dur:60,nota:TELE()?['Esquema, no a escala; las bolitas son símbolos de iones. Curva del modelo de Hodgkin y Huxley.','Diagram, not to scale; the balls are symbols for ions. Curve from the Hodgkin and Huxley model.']:['Esquema, no a escala. Curva calculada con el modelo de Hodgkin y Huxley, ajustada a un reposo de −60 mV. Los valores cambian de una neurona a otra.','Diagram, not to scale. Curve calculated with the Hodgkin and Huxley model, set to a resting potential of −60 mV. Values vary between neurons.'],
 entra(D){D.fuerza={};PU.x.visible=true;aviso(true);GP.hace();},sale(){limpia();quieto('ca_na');quieto('ca_k');quieto('ca_inac');},
 cada(D,k,t){let i=0;while(i<6&&k>=KC[i+1])i++;const T=mix(TC[i],TC[i+1],(k-KC[i])/(KC[i+1]-KC[i])),h=HH.at(T),gN=ss(.02,.45,h.na),gK=ss(.06,.7,h.k0),blq=T<TA?1-ss(.12,.34,h.h*(T>HH.tp+1?0:1)):1-ss(TA,TA+.45,T);compuerta('ca_na',gN,-.075,.1);compuerta('ca_k',gK,-.075,.092);mueve('ca_inac',()=>({o:[-.07*blq,.088*blq,0]}));GP.pon(T);PU.ini();
  const na=.05,kk=.056,am=(n,sy,q,s,f)=>{for(let i=0;i<n;i++){const j=f+i*5,b=tiembla(j,t,.018);PU.pon(mix(-1.28,1.88,AZ(j))+b[0],sy*mix(.24,.5,AZ(j+1))+b[1],mix(-.36,.2,AZ(j+2))+b[2],s,q);}};
  am(46,1,QI.na,na,10);am(7,-1,QI.na,na,300);am(44,-1,QI.k,kk,500);am(7,1,QI.k,kk,900);
  const flujo=(xs,Q,a,sy,q,s,n)=>{for(const x0 of xs)for(let i=0;i<n;i++){const f=frac(Q+i/n+(x0>0?.04:0)),y=mix(.46,-.46,f),l=Math.max(0,Math.abs(y)-.15),S=i*7+(x0>0?50:0),d=l*1.1;const v=Math.abs(y)<.2?ss(.05,.3,a):ss(0,.12,a);PU.pon(x0+(AZ(S)-.5)*d*1.6,sy*y,(AZ(S+1)-.62)*d-.012,s*v*Math.min(1,(.5-Math.abs(f-.5))*9),q);}};
  flujo([-1.02,.18],h.qn*2.6,gN*(1-blq),1,QI.na,na*.86,9);flujo([-.42,.78],h.qk*2.6,gK,-1,QI.k,kk*.8,9);flujo([1.2],t*.09,.5,-1,QI.k,kk*.62,3);
  /* bomba: saca sodio y mete potasio, por turnos */const c=frac(t*.17);for(let i=0;i<3;i++){const f=cl((c*2-i*.09)/.82);if(c<.5)PU.pon(1.62+(i-1)*.05*(1+Math.abs(f-.5)*4),mix(-.46,.46,f),.06+.03*i,na*.85*Math.min(1,(.5-Math.abs(f-.5))*8),QI.na);}for(let i=0;i<2;i++){const f=cl(((c-.5)*2-i*.1)/.86);if(c>=.5)PU.pon(1.62+(i-.5)*.07*(1+Math.abs(f-.5)*4),mix(.46,-.46,f),.08,kk*.8*Math.min(1,(.5-Math.abs(f-.5))*8),QI.k);}
  PU.fin();},
 pasos:pasos((()=>{const FD=[ROT('fu','Fuera de la neurona','Outside the neuron',-.75,TELE()?.3:.42,0),ROT('de','Dentro de la neurona','Inside the neuron',-.75,TELE()?-.3:-.42,0)],N=ROT('ca_na','Canal de sodio','Sodium channel',.18,.14,.05),K=ROT('ca_k','Canal de potasio','Potassium channel',-.42,.12,.05),IN=ROT('ca_inac',TELE()?'Compuerta':'Compuerta de inactivación',TELE()?'Gate':'Inactivation gate',.22,TELE()?-.3:-.23,0),M=['ca_na','ca_k'],F2=TELE()?[]:FD,q=TELE()?.9:1.12;return [
  {cam:[10,7],marco:['ca_k','ca_bomba'],hol:TELE()?1:1.1,t:['Reposo','Rest'],x:['Por dentro la neurona es negativa: unos −60 mV. Hay más sodio (naranja) fuera y más potasio (verde) dentro. La bomba mantiene esa diferencia.','The inside of the neuron is negative: about −60 mV. There is more sodium (orange) outside and more potassium (green) inside. The pump maintains this difference.'],c:NO('1-2'),rot:[...FD.map(r=>({...r,v:r.v.clone().add(V(TELE()?.72:1.05,0,0))})),ROT('ca_bomba','Bomba de sodio y potasio','Sodium-potassium pump',1.62,.14,.08),...(TELE()?[]:[ROT('ca_fuga','Canal de fuga','Leak channel',1.2,.1,.04)])]},
  {cam:[10,7],marco:M,hol:q,t:['Umbral','Threshold'],x:['Un estímulo acerca la membrana a unos −45 mV. Si no llega, vuelve al reposo. Si llega, el impulso se dispara siempre igual: todo o nada.','A stimulus brings the membrane to about −45 mV. If it falls short, it returns to rest. If it gets there, the impulse always fires the same way: all or none.'],c:NO(1)+'; '+PR(292),rot:[N,K,...F2]},
  {cam:[10,7],marco:M,hol:q,t:['Despolarización','Depolarisation'],x:['Se abren los canales de sodio. Entra sodio y el interior se vuelve positivo: cerca de +40 mV en menos de 1 milisegundo.','The sodium channels open. Sodium enters and the inside becomes positive: close to +40 mV in less than 1 millisecond.'],c:NO('1-2'),rot:[N,...F2]},
  {cam:[10,7],marco:M,hol:q,t:['Repolarización','Repolarisation'],x:['La compuerta de inactivación tapa los canales de sodio. Se abren los de potasio, más lentos: sale potasio y el interior vuelve a ser negativo.','The inactivation gate plugs the sodium channels. The slower potassium channels open: potassium leaves and the inside becomes negative again.'],c:NO(2),rot:[IN,K,...F2]},
  {cam:[10,7],marco:M,hol:q,t:['Hiperpolarización','Hyperpolarisation'],x:['Los canales de potasio tardan en cerrarse. Durante un momento la membrana queda más negativa que en reposo.','The potassium channels are slow to close. For a moment the membrane is more negative than at rest.'],c:NO(2),rot:[K,...F2]},
  {cam:[10,7],marco:M,hol:q,t:['Periodo refractario absoluto','Absolute refractory period'],x:['La compuerta de inactivación sigue tapando los canales de sodio. Mientras estén tapados no puede haber otro impulso.','The inactivation gate still plugs the sodium channels. While they are plugged, there cannot be another impulse.'],c:NO(2),rot:[IN,N,...F2]},
  {cam:[10,7],marco:M,hol:q,t:['Vuelta al reposo','Back to rest'],x:['La compuerta se suelta y los canales de sodio pueden volver a abrirse. Hasta llegar al reposo hace falta un estímulo mayor: es el periodo refractario relativo.','The gate lets go and the sodium channels can open again. Until the membrane is back at rest, a stronger stimulus is needed: the relative refractory period.'],c:NO(2),rot:[IN,N,...F2]}];})())};

const conduccion={id:'conduccion',va:'ax',t:['Conducción','Conduction'],dur:44,nota:['Esquema, no a escala. La diferencia real de velocidad es mucho mayor.','Diagram, not to scale. The real difference in speed is much greater.'],
 entra(D){GC.hace();},sale(){limpia();},
 cada(D,k){const [j,u]=paso(this.pasos,k),des=j===3,vel=1.6/5;/* unidades de axón por ms de la curva */D.fuerza={ax_schwann:des?0:.16,ax_mielina:des?0:.4,ax_remak:.35,ax_otros:.5};
  const hayA=j!==1&&!des,hayM=j!==0,F=hayA?mix(-2.35,3.3,u):-9;UX.f.value=F;UX.fk.value=hayA?1:0;const uM=j===2?u*3.2:u,t0=i=>.1+i*.19,fz=des?[1,.32,.06,0]:[1,1,1,1],vn=XN.map((x,i)=>hayM?V0+(onda((uM-t0(i))*15)-V0)*fz[i]:V0);UX.n.value=vn.map(v=>.95*ss(-52,25,v));GC.pon(vn,x=>hayA?onda((F-x)/vel):V0,des);D.pide();},
 pasos:pasos([
  {ab:null,cam:[14,12],marco:['ax_axonA','ax_mielina'],hol:1.02,t:['Sin mielina: punto por punto','Without myelin: point by point'],x:['El sodio que entra despolariza el tramo de al lado, y así sucesivamente. Es la conducción continua. No vuelve atrás porque lo que ya ha disparado está en periodo refractario.','The sodium that enters depolarises the next stretch, and so on. This is continuous conduction. It does not go back because the part that has just fired is refractory.'],c:NO(3)+'; '+PR(294),rot:[ROT('ax_axonA','Axón sin mielina','Unmyelinated axon',-1.2,-.42,.1),ROT('ax_canA','Canales de sodio','Sodium channels',1.05,-.3,.02)]},
  {ab:null,cam:[14,12],marco:['ax_axonA','ax_mielina'],hol:1.02,t:['Con mielina: a saltos','With myelin: in jumps'],x:['La mielina aísla. El potencial de acción solo se vuelve a formar en los nodos de Ranvier, donde están los canales de sodio. Es la conducción saltatoria.','Myelin insulates. The action potential is formed again only at the nodes of Ranvier, where the sodium channels are. This is saltatory conduction.'],c:PR(294)+'; '+NO(3),rot:[ROT('ax_axonM','Nodo de Ranvier','Node of Ranvier',-.52,.62,.12),ROT('ax_mielina','Vaina de mielina','Myelin sheath',1.05,.8,.2)]},
  {ab:null,cam:[14,12],marco:['ax_axonA','ax_mielina'],hol:1.02,t:['La mielina gana tiempo','Myelin saves time'],x:['La velocidad va desde menos de 0,1 hasta unos 100 metros por segundo. Sin mielina, para ir el doble de rápido el axón tendría que ser cuatro veces más grueso.','Speed ranges from less than 0.1 to about 100 metres per second. Without myelin, an axon would have to be four times thicker to go twice as fast.'],c:NO(3)},
  {ab:null,cam:[14,12],marco:['ax_axonA','ax_mielina'],hol:1.02,t:['Si falta la mielina','If myelin is lost'],x:['La corriente se pierde y puede no llegar al nodo siguiente: el impulso se frena o se corta. Pasa en muchos casos de síndrome de Guillain-Barré, que afecta a nervios periféricos como el dibujado.','Current leaks away and may not reach the next node: the impulse slows down or stops. This happens in many cases of Guillain-Barré syndrome, which affects peripheral nerves like the one drawn.'],c:PR('295')+'; '+L('Manual Merck, síndrome de Guillain-Barré (2026)','Merck Manual, Guillain-Barré syndrome (2026)'),rot:[ROT('ax_axonM','El impulso se apaga','The impulse fades',-.52,.62,.12)]}])};
/* ── ciclo del neurotransmisor (escena axodendrítica) ── */
const YV=.09,RV=.072,VZ=[];/* nivel de la membrana presináptica y radio de una vesícula */
{/* la vesícula que se funde baja hasta la membrana: lo que queda por debajo de su nivel no se dibuja y la membrana se abre justo ahí */
 const uV={value:Array.from({length:7},()=>new V3(9,9,0))},DON='vec3 don(vec3 p,bool c,vec3 q,mat4 v,vec3 cam,vec3 o){return c?((vec4(q,0.)*v).xyz+cam-o)/.06:p/.06;}',Q='vec3 w=don(vPo,esCapa,cq,viewMatrix,cameraPosition,uOff);';VZ.u=uV;
 for(const id of ['ad_ancladas','ad_mpre']){const p=PZ.find(p=>p.id===id);Object.assign(p.o,{u:{...p.o.u,uV,uAct:VZ.a||(VZ.a=un(0))},fdef:(p.o.fdef||'')+'uniform vec3 uV[7];uniform float uAct;'+DON,frag:id==='ad_mpre'?`if(uAct>.5){${Q}for(int i=0;i<7;i++)if(distance(w.xz,uV[i].xy)<uV[i].z)discard;}`:`if(uAct>.5){${Q}if(w.y<.088)discard;}`});}}
{const add=(id,u,decl,w,col)=>{const p=PZ.find(p=>p.id===id),a={u:p.o.u,f:p.o.fdef,g:p.o.frag};luz(id,u,decl,w,col);if(a.u)Object.assign(p.o,{u:{...a.u,...p.o.u},fdef:p.o.fdef+a.f,frag:a.g});};
 const LN='uniform float uA,uB;float ax(vec3 q){return max(uB,exp(-pow((q.x-uA)/.22,2.)));}';for(const i of ['ad_axon','ad_boton','ad_mpre'])add(i,{uA:UC.s,uB:UC.bo},LN,'ax(q)');for(const i of ['ad_mpost','ad_espina'])add(i,{uP:UC.po},'uniform float uP;','uP*smoothstep(-1.05,-.15,q.y)*smoothstep(-1.05,-.85,q.x)',uCp);}
const NV=7,MV_=13,NT=NV*MV_,lerp3=(a,b,k)=>[mix(a[0],b[0],k),mix(a[1],b[1],k),mix(a[2],b[2],k)];
/* f: fases 0–1 {sin, imp, ca, fus, dif, efe, fin, rec}; o: transmisor {q: color, fin: 'astro'|'pre'|'enz', ion: color de ion o nada, g: receptor acoplado a proteína G, luz: color del efecto} */
function cicloPinta(D,f,o,t){PU.ini();const VC=CO.ad_ancladas.c.map(c=>[c.x/U,c.y/U,c.z/U]),RC=CO.ad_rec.c.map(c=>[c.x/U,c.y/U,c.z/U]),TA=CO.ad_traA.c.map(c=>[c.x/U,c.y/U,c.z/U]),TP=CO.ad_traP.c.map(c=>[c.x/U,c.y/U,c.z/U]);
 /* vesículas: esperan, se funden (centro de la esfera por debajo de la membrana) y se vuelven a formar */
 const cy=[],fu=[];for(let i=0;i<NV;i++){const a=cl((f.fus-i*.07)/.5);let y=VC[i][1];if(a>0)y=mix(VC[i][1],YV-RV-.002,ss(0,1,a));if(f.rec>0){const b=cl((f.rec-i*.04)/.6);y=mix(YV-RV-.002,VC[i][1],ss(0,1,b));}cy.push(y);fu.push(a);const h=RV*RV-(y-YV)**2;VZ.u.value[i].set(VC[i][0],VC[i][2],h>0?Math.sqrt(h)*.97:0);}
 VZ.a.value=1;mueve('ad_ancladas',i=>({o:[0,cy[i]-VC[i][1],0]}));
 const abre=Math.sin(Math.PI*cl(f.ca*1.02))**.5||0;mueve('ad_canca',()=>({r:.32*abre}));mueve('ad_rec',()=>({r:.3*f.efe*(o.g?.35:1)}));
 /* moléculas de transmisor */
 for(let n=0;n<NT;n++){const i=n%NV,m=(n/NV)|0,A=j=>AZ(n*9+j),d=[A(0)-.5,A(1)-.5,A(2)-.5],l=Math.hypot(...d)||1,rr=.043*Math.cbrt(A(3)),en=[VC[i][0]+d[0]/l*rr,VC[i][1]+d[1]/l*rr,VC[i][2]+d[2]/l*rr];let p=en,s=.021;const b=tiembla(n,t,.004);
  if(f.sin<1){/* síntesis en el citoplasma y entrada en la vesícula */const a=ss(m/MV_*.55,m/MV_*.55+.42,f.sin),de=[VC[i][0]*1.25+(A(4)-.5)*.34,.33+A(5)*.2,-.05-A(6)*.22];p=lerp3(de,en,a);s*=ss(0,.1,f.sin-m/MV_*.4);if(VC[i][2]>.05)s=0;}
  if(f.fus<=0&&f.sin>=1&&VC[i][2]>.05)s=0;
  if(f.fus>0){const sale=cl((fu[i]-.28-A(4)*.3)/.3),tr=RC[(n*7+i)%20],une=A(5)<.55,r=Math.sqrt(A(6))*.46,g=A(7)*6.283,fin=une?[tr[0]+(A(1)-.5)*.02,tr[1]+.07,tr[2]+(A(2)-.5)*.02]:[r*Math.cos(g),(A(3)-.5)*.1,r*.76*Math.sin(g)-.02],boca=[VC[i][0]+d[0]*.05,.045,VC[i][2]+d[2]*.05];
   if(sale<=0){p=[en[0],en[1]+cy[i]-VC[i][1],en[2]];if(VC[i][2]>.05)s=0;/* su vesícula queda en la mitad quitada por el corte */}else{p=lerp3([en[0],Math.max(cy[i],YV-.03),en[2]],boca,sale);const e=ss(A(8)*.35,.6+A(8)*.4,f.dif);if(VC[i][2]>.05)s*=sale;p=lerp3(p,fin,e);const w=.012+.05*Math.sin(Math.PI*e);p=[p[0]+Math.sin(t*3+n)*w*(1-.7*f.efe*une),p[1]+Math.sin(t*2.3+n*2)*w*.25,p[2]+Math.cos(t*2.7+n*3)*w*.6];}
   if(f.fin>0){const e=cl((f.fin-A(0)*.4)/.5),dst=o.fin==='astro'?(A(4)<.8?'a':'d'):o.fin==='enz'?'e':A(4)<.72?'p':A(4)<.86?'a':'d';if(dst==='a'){const T=TA[n%9],h=[T[0]-.07,T[1],T[2]];p=e<.6?lerp3(p,h,ss(0,1,e/.6)):lerp3(h,[T[0]+.22,T[1]+.04,T[2]],(e-.6)/.4);s*=1-ss(.85,1,e);}
     else if(dst==='p'){const T=TP[n%6],h=[T[0]*1.13,T[1]-.05,T[2]*1.13];p=e<.6?lerp3(p,h,ss(0,1,e/.6)):lerp3(h,[T[0]*.8,T[1]+.12,T[2]*.8],(e-.6)/.4);s*=1-ss(.85,1,e);}
     else if(dst==='e'){/* la enzima la parte en dos; la colina vuelve al botón */const T=TP[n%6],h=[T[0]*1.13,T[1]-.05,T[2]*1.13],c=ss(.1,.3,e);if(c>0)PU.pon(p[0]-.02*c,p[1]-.03*(e-.1),p[2]+.02*c,s*.62*(1-ss(.45,.8,e)),rgb('#c9c2b4'));p=e<.75?lerp3(p,h,ss(.3,.75,e)):lerp3(h,[T[0]*.8,T[1]+.12,T[2]*.8],(e-.75)/.25);s*=mix(1,.75,c)*(1-ss(.9,1,e));}
     else{p=[p[0]*(1+e*.9),p[1],p[2]*(1+e*1.2)+.12*e];s*=1-ss(.4,1,e);}}
   if(f.rec>0)s=0;}
  PU.pon(p[0]+b[0],p[1]+b[1],p[2]+b[2],s,o.q);}
 /* las vesículas de reserva también están llenas (se ve en las que quedan abiertas por el corte) */CO.ad_reserva.c.forEach((c,i)=>{if(Math.abs(c.z/U)<.075)for(let j=0;j<7;j++){const A=q=>AZ(i*31+j*5+q)-.5,b=tiembla(i*9+j,t,.003);PU.pon(c.x/U+A(0)*.07+b[0],c.y/U+A(1)*.07+b[1],c.z/U+A(2)*.05-.012,.019,o.q);}});
 /* calcio */if(f.ca>0&&f.ca<1||f.fus>0&&f.fus<.5)CO.ad_canca.c.forEach((c,i)=>{for(let j=0;j<5;j++){const A=q=>AZ(1500+i*17+j*3+q)-.5,e=cl((f.ca-j*.11)/.5);if(e<=0)continue;const y=mix(.0,.24+A(0)*.16,e),l=ss(.05,.18,y);PU.pon(c.x/U+A(1)*.16*l,y,c.z/U+A(2)*.16*l,.027*Math.min(1,e*8)*(1-ss(0,.45,f.fus)),QI.ca);}});
 /* iones por el receptor, o señal dentro de la célula */
 if(f.efe>0&&f.efi<1){const v=f.efe;if(o.ion)RC.forEach((c,i)=>{for(let j=0;j<4;j++){const S=1900+i*13+j*3,e=frac(t*.33+j/4+AZ(S)),y=mix(.03,-.36,e),l=Math.max(0,-y-.14);PU.pon(c[0]+(AZ(S+1)-.5)*l*1.1,y,c[2]+(AZ(S+2)-.6)*l*.9,.027*v*Math.min(1,(.5-Math.abs(e-.5))*7),o.ion);}});
  else for(let i=0;i<46;i++){const e=frac(t*.16+AZ(2200+i)),a=AZ(2300+i)*6.283,r=.1+.3*Math.sqrt(AZ(2350+i));PU.pon(r*Math.cos(a)*(1-.25*e),mix(-.15,-.66,e),r*.7*Math.sin(a)*(1-.2*e)-.04,.024*v*Math.min(1,(.5-Math.abs(e-.5))*6),rgb('#f0e26a'));}}
 PU.fin();uCp.value.copy(DIS.lin(o.luz)).multiplyScalar(1.4);UC.po.value=.8*f.efe;UC.s.value=f.imp>0&&f.imp<1?mix(-2.5,.4,f.imp):-9;UC.bo.value=.75*ss(.8,1,f.imp)*(1-ss(.2,.8,f.ca));}
const F0=()=>({sin:1,imp:0,ca:0,fus:0,dif:0,efe:0,efi:0,fin:0,rec:0}),quietoC=()=>{limpia();VZ.a.value=0;for(const k of ['ad_ancladas','ad_canca','ad_rec'])quieto(k);};
const EXC=DIS.CLARO?'#d4590f':'#ff9a3d',INH=DIS.CLARO?'#3a4fc4':'#7f8cff',MOD=DIS.CLARO?'#8a7a10':'#e6d24a';
const HE=['ad_mpre','ad_mpost'],HB=['ad_boton','ad_mpost'],HF=['ad_mpre','ad_dens','ad_traA'],R=(id,es,en,x,y,z)=>ROT(id,es,en,x,y,z);
const ciclo={id:'ciclo',va:'ad',t:['La sinapsis','The synapse'],dur:80,nota:['A cámara lenta: en realidad dura milésimas de segundo.','In slow motion: it really takes thousandths of a second.'],
 entra(D){D.fuerza={ad_hendidura:0};PU.x.visible=true;aviso(true);},sale(){quietoC();},
 cada(D,k,t){const [j,u]=paso(this.pasos,k),f=F0(),N=['sin','imp','ca','fus','dif','efe','fin','rec'];if(j===0)f.sin=cl(u*1.15);else if(j===1)f.imp=u<.98?cl(u*1.1):1;if(j>=2){f.imp=1;f.ca=j>2?1:u;}if(j>=3)f.fus=j>3?1:cl(u*1.1);if(j===3)f.dif=.25*ss(.4,1,u);if(j>=4)f.dif=j>4?1:mix(.25,1,ss(0,.85,u));if(j===5)f.efe=ss(0,.2,u);if(j===6){f.efe=1-ss(.05,.45,u);f.fin=cl(u*1.08);}if(j===7){f.fin=1;f.rec=cl(u*1.1);}cicloPinta(D,f,{q:rgb('#ffd84a'),fin:u>=0&&'pre',ion:QI.na,luz:EXC},t);},
 pasos:pasos([
  {cam:[10,7],marco:HB,hol:1.05,t:['Se fabrica y se guarda','It is made and stored'],x:['El neurotransmisor se fabrica en el botón y se guarda dentro de vesículas. Una bomba de la membrana de la vesícula lo mete dentro.','The neurotransmitter is made in the bouton and stored inside vesicles. A pump in the vesicle membrane loads it.'],c:NO('5, 11-13'),rot:[R('ad_ancladas','Vesículas ancladas','Docked vesicles',-.3,.2,.02),R('ad_mito','Mitocondria','Mitochondrion',-.15,.56,.05)]},
  {cam:[10,7],marco:['ad_boton','ad_axon','ad_mpost'],hol:1,t:['Llega el impulso','The impulse arrives'],x:['El potencial de acción recorre el axón y despolariza la membrana del botón.','The action potential runs along the axon and depolarises the bouton membrane.'],c:NO(5)+'; '+PR(292),rot:[R('ad_axon','Axón','Axon',-1.6,.95,.0),R('ad_boton','Botón presináptico','Presynaptic bouton',.45,.5,0)]},
  {cam:[10,5],marco:HE,hol:TELE()?1.05:1.4,t:['Entra calcio','Calcium enters'],x:['El cambio de voltaje abre los canales de calcio de la zona activa. El calcio entra: es la señal para liberar.','The voltage change opens the calcium channels of the active zone. Calcium enters: this is the signal for release.'],c:NO(5),rot:[R('ad_canca','Canal de calcio','Calcium channel',.15,.07,.03),R('ca','Calcio','Calcium',-.15,.2,0)]},
  {cam:[10,5],marco:HE,hol:TELE()?1.05:1.4,t:['Las vesículas se abren','The vesicles open'],x:['Las vesículas ancladas se funden con la membrana y sueltan el neurotransmisor en la hendidura. Se llama exocitosis.','The docked vesicles fuse with the membrane and release the neurotransmitter into the cleft. This is called exocytosis.'],c:NO(5)+'; '+PR(293),rot:[R('ad_mpre','Membrana presináptica','Presynaptic membrane',.44,.09,0)]},
  {cam:[10,5],marco:HE,hol:TELE()?1.05:1.4,t:['Cruza y se une al receptor','It crosses and binds the receptor'],x:['Las moléculas cruzan la hendidura por difusión, sin gastar energía. Algunas se unen a los receptores de enfrente.','The molecules cross the cleft by diffusion, without using energy. Some bind to the receptors on the other side.'],c:PR(293),rot:[R('ad_rec','Receptores','Receptors',.365,-.05,.02)]},
  {cam:[10,5],marco:['ad_mpre','ad_dens','ad_espina'],hol:1.05,t:['Cambia la otra neurona','The other neuron changes'],x:['Aquí el receptor deja entrar sodio y acerca la neurona al umbral: es un potencial postsináptico excitador. Otros receptores hacen lo contrario.','Here the receptor lets sodium in and brings the neuron closer to threshold: an excitatory postsynaptic potential. Other receptors do the opposite.'],c:PR(292)+'; '+NO(6),rot:[R('ad_rec','Receptor abierto','Open receptor',.365,-.05,.02),R('na','Sodio','Sodium',-.1,-.3,0)]},
  {cam:[14,8],marco:HF,hol:1.1,t:['La señal termina','The signal ends'],x:['El neurotransmisor se retira enseguida. Según cuál sea, vuelve al botón (recaptación), lo recoge un astrocito, lo rompe una enzima o se aleja por difusión.','The neurotransmitter is removed quickly. Depending on which one it is, it returns to the bouton (reuptake), an astrocyte takes it up, an enzyme breaks it down or it diffuses away.'],c:NO('11-13')+'; '+PR(294),rot:[R('ad_traP','Recaptación','Reuptake',-.54,.19,0),R('ad_traA','Hacia el astrocito','To the astrocyte',.63,0,0)]},
  {cam:[10,7],marco:HB,hol:1.05,t:['Las vesículas se reciclan','The vesicles are recycled'],x:['La membrana de las vesículas se recupera y se forman vesículas nuevas, que se vuelven a llenar. En realidad se recuperan al lado de la zona activa.','The vesicle membrane is recovered and new vesicles form and are filled again. They are really recovered beside the active zone.'],c:NO(5),rot:[R('ad_ancladas','Vesículas nuevas','New vesicles',-.3,.2,.02)]}])};

/* ── los seis transmisores ── */
const FT=[['de','Se fabrica a partir de','Made from'],['re','Receptores','Receptors'],['ef','Efecto','Effect'],['fi','Cómo termina','How it ends'],['do','Dónde actúa','Where it acts'],['cl','En la clínica','Clinical note']],MKN=()=>L('Manual Merck, Neurotransmisión (2025)','Merck Manual, Neurotransmission (2025)');
const TR=[
 {n:['Glutamato','Glutamate'],q:'#ffcf3f',fin:'astro',ion:QI.na,luz:EXC,c:()=>NO(13),x:['Es el principal transmisor excitador del encéfalo. Los astrocitos lo recogen.','It is the main excitatory transmitter of the brain. Astrocytes take it up.'],
  de:['Glutamina, que le devuelve el astrocito.','Glutamine, returned by the astrocyte.'],re:['AMPA, kainato y NMDA (canales) y receptores metabotrópicos.','AMPA, kainate and NMDA (channels) and metabotropic receptors.'],ef:['Excita: deja entrar sodio. El NMDA también deja entrar calcio.','It excites: it lets sodium in. NMDA also lets calcium in.'],fi:['Lo captan sobre todo los astrocitos y lo convierten en glutamina.','Mostly taken up by astrocytes and turned into glutamine.'],do:['En todo el encéfalo y la médula espinal.','Throughout the brain and spinal cord.'],cl:['En exceso daña a las neuronas (excitotoxicidad), por ejemplo tras un infarto cerebral.','In excess it damages neurons (excitotoxicity), for example after a stroke.']},
 {n:['GABA','GABA'],q:'#b79bff',fin:'pre',ion:QI.cl,luz:INH,c:()=>NO(13)+'; '+PR(369),x:['Es el principal transmisor inhibidor del encéfalo. Deja entrar cloruro y aleja del umbral.','It is the main inhibitory transmitter of the brain. It lets chloride in and moves the neuron away from threshold.'],
  de:['Glutamato, con la enzima GAD.','Glutamate, by the enzyme GAD.'],re:['GABA-A (canal de cloruro) y GABA-B (metabotrópico).','GABA-A (chloride channel) and GABA-B (metabotropic).'],ef:['Inhibe a la neurona que lo recibe.','It inhibits the neuron that receives it.'],fi:['Recaptación en la neurona y en la glía.','Reuptake into the neuron and the glia.'],do:['Interneuronas de todo el encéfalo y células de Purkinje del cerebelo.','Interneurons throughout the brain and Purkinje cells of the cerebellum.'],cl:['Las benzodiacepinas aumentan su efecto sobre el receptor GABA-A.','Benzodiazepines increase its effect on the GABA-A receptor.']},
 {n:['Acetilcolina','Acetylcholine'],q:'#7fe0ff',fin:'enz',ion:QI.na,luz:EXC,c:()=>NO('4, 11')+'; '+PR(297)+'; Chicharro, p. 45-49',x:['Es la que ordena contraerse al músculo. En la hendidura la rompe una enzima, y la colina vuelve al botón.','It is the one that tells muscle to contract. An enzyme breaks it down in the cleft, and choline returns to the bouton.'],
  de:['Colina y acetil-CoA.','Choline and acetyl-CoA.'],re:['Nicotínicos (canales) y muscarínicos (metabotrópicos).','Nicotinic (channels) and muscarinic (metabotropic).'],ef:['Excita en la placa motora. En otros sitios depende del receptor.','It excites at the neuromuscular junction. Elsewhere it depends on the receptor.'],fi:['La rompe la acetilcolinesterasa.','Broken down by acetylcholinesterase.'],do:['Placa motora, sistema vegetativo y núcleo basal de Meynert.','Neuromuscular junction, autonomic system and basal nucleus of Meynert.'],cl:['Miastenia grave: anticuerpos contra sus receptores del músculo. En el Alzheimer se pierden neuronas colinérgicas.','Myasthenia gravis: antibodies against its muscle receptors. In Alzheimer disease, cholinergic neurons are lost.']},
 {n:['Dopamina','Dopamine'],q:'#ff8f6b',fin:'pre',g:1,luz:MOD,c:()=>NO(12)+'; '+MKN(),x:['Regula el movimiento y la motivación. Sus receptores no son canales: ponen en marcha señales dentro de la célula.','It regulates movement and motivation. Its receptors are not channels: they start signals inside the cell.'],
  de:['Tirosina, que pasa a L-dopa.','Tyrosine, which becomes L-dopa.'],re:['D1 a D5, todos metabotrópicos.','D1 to D5, all metabotropic.'],ef:['Aumenta o reduce la actividad según el receptor.','It raises or lowers activity depending on the receptor.'],fi:['Recaptación. Después, las enzimas MAO y COMT.','Reuptake. Then the enzymes MAO and COMT.'],do:['Sustancia negra y área tegmental ventral.','Substantia nigra and ventral tegmental area.'],cl:['En la enfermedad de Parkinson se pierden las neuronas de la sustancia negra.','In Parkinson disease, neurons of the substantia nigra are lost.']},
 {n:['Serotonina','Serotonin'],q:'#8df0a0',fin:'pre',g:1,luz:MOD,c:()=>NO(12)+'; '+MKN(),x:['Interviene en el ánimo y el sueño. Casi todos sus receptores ponen en marcha señales dentro de la célula.','It takes part in mood and sleep. Almost all its receptors start signals inside the cell.'],
  de:['Triptófano.','Tryptophan.'],re:['Varias familias 5-HT. Todas metabotrópicas menos la 5-HT3, que es un canal.','Several 5-HT families. All metabotropic except 5-HT3, which is a channel.'],ef:['Depende del receptor.','It depends on the receptor.'],fi:['Recaptación. Después, la enzima MAO.','Reuptake. Then the enzyme MAO.'],do:['Núcleos del rafe, con axones a casi todo el encéfalo.','Raphe nuclei, with axons to almost the whole brain.'],cl:['Los inhibidores selectivos de su recaptación se usan contra la depresión.','Selective inhibitors of its reuptake are used to treat depression.']},
 {n:['Noradrenalina','Noradrenaline'],q:'#ff86c8',fin:'pre',g:1,luz:MOD,c:()=>NO(12)+'; '+PR(297),x:['Mantiene alerta y es el transmisor del simpático en los órganos. Sus receptores ponen en marcha señales dentro de la célula.','It keeps you alert and is the sympathetic transmitter in the organs. Its receptors start signals inside the cell.'],
  de:['Dopamina, dentro de la propia vesícula.','Dopamine, inside the vesicle itself.'],re:['Alfa y beta, todos metabotrópicos.','Alpha and beta, all metabotropic.'],ef:['Depende del receptor.','It depends on the receptor.'],fi:['Recaptación. Después, las enzimas MAO y COMT.','Reuptake. Then the enzymes MAO and COMT.'],do:['Locus coeruleus y neuronas simpáticas posganglionares.','Locus coeruleus and postganglionic sympathetic neurons.'],cl:['La cocaína bloquea su recaptación y la de la dopamina.','Cocaine blocks its reuptake and that of dopamine.']}];
let CMP=-1;const tx=DIS.tx;
const transmisores={id:'transmisores',va:'ad',repite:1,t:['Transmisores','Transmitters'],dur:60,nota:['La sinapsis dibujada es la misma en los seis. Cambian el transmisor, lo que pasa por el receptor y cómo termina.','The synapse drawn is the same for all six. What changes is the transmitter, what passes through the receptor and how it ends.'],
 entra(D){D.fuerza={ad_hendidura:0};PU.x.visible=true;aviso(true);CMP=-1;},sale(){quietoC();},
 cada(D,k,t){const [j,u]=paso(this.pasos,k),o=TR[j],f=F0(),r=(a,b)=>cl((u-a)/(b-a));f.imp=1;f.ca=r(0,.14);f.fus=r(.1,.3);f.dif=r(.18,.42);f.efe=ss(.38,.46,u)*(1-ss(.66,.76,u));f.fin=r(.64,.88);f.rec=r(.88,.99);if(u>.985)f.fin=1;cicloPinta(D,f,{...o,q:o.qq||(o.qq=rgb(o.q))},t);},
 tras(D,el,j){const o=TR[j],c=CMP>=0&&CMP!==j?TR[CMP]:null,e=DIS.esc,h=el.querySelector('h2');el.querySelector('.pa').remove();h.textContent=tx(o.n);h.insertAdjacentHTML('beforebegin',`<div class="tr">${TR.map((q,i)=>`<button class="b" data-j="${i}" aria-pressed="${i===j}">${e(tx(q.n))}</button>`).join('')}</div>`);
  el.insertAdjacentHTML('beforeend',`<div class="cm"><label for="sCmp">${L('Comparar con','Compare with')}</label><select id="sCmp"><option value="-1">${L('ninguno','none')}</option>${TR.map((q,i)=>i===j?'':`<option value="${i}"${i===CMP?' selected':''}>${e(tx(q.n))}</option>`).join('')}</select></div><table class="tb"><thead${c?'':' class="oc"'}><tr><td></td><th scope="col">${e(tx(o.n))}</th>${c?`<th scope="col">${e(tx(c.n))}</th>`:''}</tr></thead><tbody>${FT.map(q=>`<tr><th scope="row">${L(q[1],q[2])}</th><td>${e(tx(o[q[0]]))}</td>${c?`<td>${e(tx(c[q[0]]))}</td>`:''}</tr>`).join('')}</tbody></table>${c?`<p class="ci">${L('Fuente','Source')}: ${e(c.c())}.</p>`:''}`);
  el.querySelector('#sCmp').onchange=x=>{CMP=+x.target.value;const y=el.scrollTop;D.F.j=-1;D.F.kv=-1;D.pide();requestAnimationFrame(()=>requestAnimationFrame(()=>{el.scrollTop=y;const s=el.querySelector('#sCmp');if(s)s.focus({preventScroll:true});}));};const b=el.querySelector('.tr [aria-pressed=true]');b.parentNode.scrollLeft=b.offsetLeft-b.parentNode.offsetLeft-30;},
 pasos:pasos(TR.map(o=>({cam:[14,7],marco:['ad_mpre','ad_dens','ad_traA'],hol:1.12,t:o.n,x:o.x,get c(){return o.c();},rot:[...(o.fin==='astro'?[R('ad_traA','Lo recoge el astrocito','Taken up by the astrocyte',.63,0,0)]:o.fin==='enz'?[R('hen','Una enzima lo rompe aquí','An enzyme breaks it down here',.42,0,.1)]:[R('ad_traP','Recaptación','Reuptake',-.54,.19,0)]),...(o.ion?[R('ion',o.ion===QI.cl?'Cloruro':'Sodio',o.ion===QI.cl?'Chloride':'Sodium',-.1,-.3,0)]:[])]})))};
/* ── escenas ── */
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
monta(D){DD=D;puntos(D);const s=document.createElement('style');s.textContent=`#var h3:first-of-type{margin:10px 56px 12px 8px}#esq{position:fixed;left:26px;top:66px;margin:0;font-size:14px;color:var(--mu);pointer-events:none;z-index:1}@media(max-width:760px){#esq{left:14px;right:76px;top:62px;font-size:13px;line-height:1.25}}body.lista #esq{display:none}body:has(#fun:not([hidden])) :is(#cab h1,#esq){background:var(--lab);border-radius:var(--r);padding:3px 8px;margin-left:-4px}#gra{position:fixed;right:20px;top:84px;width:408px;margin:0;padding:12px 14px 8px;z-index:2}#gra figcaption{font-weight:600;font-size:15px;margin-bottom:4px}#gra svg{display:block;width:100%;height:auto}#gra text{font:500 13px var(--f);fill:var(--mu)}#gra .t{fill:var(--ink);font-weight:600}#gra .g{stroke:var(--li);fill:none}#gra .u{stroke:var(--ac);stroke-dasharray:4 4;fill:none}#gra .f{stroke:var(--mu);opacity:.4;fill:none}#gra .l{stroke:var(--ink);stroke-width:2.4;fill:none;stroke-linejoin:round}#gra circle{fill:var(--ac)}@media(max-width:760px){#gra{left:0;right:0;top:52px;width:auto;padding:8px 8px 2px;border-radius:0}#gra text{font-size:12px}#gra figcaption{font-size:14px;margin:0 0 2px 4px}body:has(#gra) #esq{display:none}}@media(min-width:761px){#fun{width:min(800px,calc(100vw - 24px))}}#fun:has(.tb){max-height:min(56vh,560px);overflow-y:auto;overscroll-behavior:contain}#fun:has(.tb) p{min-height:0}#fun .tr{display:flex;gap:6px;overflow-x:auto;scrollbar-width:none;margin-top:10px}#fun .tr .b{flex:none}#fun .cm{display:flex;align-items:center;gap:10px;margin:12px 0 4px}#fun select{font:inherit;color:var(--ink);background:var(--so);border:1px solid var(--li);border-radius:var(--r);height:44px;padding:0 10px;flex:1;min-width:0}#fun select option{color:#18242e;background:#fff}.tb{border-collapse:collapse;width:100%;font-size:15px;line-height:1.35}.tb :is(td,th){text-align:left;vertical-align:top;padding:8px 10px 8px 0;border-top:1px solid var(--li)}.tb tbody th{width:26%;font-weight:600;color:var(--rot)}.tb thead :is(td,th){border:0}.tb .oc{display:none}@media(max-width:760px){.tb tbody tr:has(td+td){display:grid;grid-template-columns:1fr 1fr}.tb tr:has(td+td) th{grid-column:1/3;width:auto;border-bottom:0;padding-bottom:0}.tb tr:has(td+td) td{border-top:0;padding-top:3px}.tb thead tr{display:grid;grid-template-columns:1fr 1fr}.tb thead td{display:none}}`;document.head.append(s);
 const e=document.createElement('p');e.id='esq';ESQ=e;aviso(false);document.querySelector('#cab').after(e);},
grupos:[{id:'pre',t:['Parte que envía','Sending side']},{id:'hen',t:['Entre las dos células','Between the two cells']},{id:'pos',t:['Parte que recibe','Receiving side']},{id:'cel',t:['Las dos neuronas','The two neurons']},{id:R1,t:['Neurona 1','Neuron 1']},{id:R2,t:['Neurona 2','Neuron 2']},{id:'con',t:['Fibra con mielina','Myelinated fibre']},{id:'sin',t:['Fibra sin mielina','Unmyelinated fibre']},{id:'mem',t:['Membrana y canales','Membrane and channels']},{id:'gli',t:['Glía','Glia']}],
piezas:PZ,variantes:VAR,
aberturas:[ab('ad',{cam:[16,9]}),ab('as',{cam:[14,12]}),ab('aa',{cam:[12,8]}),ab('dd',{cam:[12,8]}),ab('el',{cam:[16,12]}),ab('pm',{cam:[16,12]}),ab('ei',{cam:[8,7]}),ab('ax',{cam:[24,14]}),ab('ca',{cam:[14,10]}),ab('ne',{cam:[6,8],t:['Abrir los somas','Open the cell bodies'],corta:['ne_1soma','ne_1nucleo','ne_2soma','ne_2nucleo']})],
funciona:[senal,potencial,conduccion,ciclo,transmisores],
enlaces:[{t:['Placa motora paso a paso','Neuromuscular junction step by step'],msg:{a:'sinapsis'}},{t:['La glía por dentro','Glia up close'],msg:{a:'neurona'}}]});});
