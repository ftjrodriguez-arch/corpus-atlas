/* «Disecar»: cerebro. Mallas: disecar/modelos/cerebro.glb (tools/disecar/cerebro.py): corteza del atlas repartida en giros, núcleos, tronco y arterias de Z-Anatomy (CC BY-SA 4.0) y núcleos del hipotálamo,
   hipófisis, lóbulos del cerebelo y partes del cuerpo calloso modelados para Corpus (tools/disecar/cerebro_piezas). El hemisferio izquierdo es la imagen especular del derecho.
   Los haces de «Funciona» son trazados esquemáticos: v1 de data/vias.json (piramidal), los del microtráiler del cerebelo y las fibras de data/calloso.glb. No es tractografía. Fichas con cita: cerebro.json. */
(()=>{const {V3,cl,mix,ss}=DIS,V=(x,y,z)=>new V3(x,y,z);
const GEN={m:['derecho','izquierdo'],f:['derecha','izquierda'],mp:['derechos','izquierdos'],fp:['derechas','izquierdas']};
const piezas=[],B={};/* B[base] = ids de sus dos lados */
/* pieza de los dos lados: base, grupo, género, nombre, name, tejido, aspecto, separación [hacia fuera, arriba, delante], más */
const LR=(b,g,s,es,en,tej,o,sep,x={})=>{B[b]=[];['d','i'].forEach((l,i)=>{const id=b+'_'+l,{ms,cam,...y}=x;B[b].push(id);piezas.push({id,g,t:[es.includes('{}')?es.replace('{}',GEN[s][i]):es+' '+GEN[s][i],(i?'Left ':'Right ')+en[0].toLowerCase()+en.slice(1)],m:(ms||[b]).map(n=>n+'_'+l),tej,o,sep:[(i?1:-1)*sep[0],sep[1],sep[2]],f:b,...y,...(cam?{exCam:[(i?1:-1)*cam[0],cam[1]]}:{})});});};
const UN=(b,g,es,en,tej,o,sep,x={})=>{B[b]=[b];piezas.push({id:b,g,t:[es,en],m:[b],tej,o,sep,...x});};
const L=(...b)=>b.flatMap(k=>B[k]||[k]),lado=(l,...b)=>b.map(k=>B[k]&&B[k].length>1?k+'_'+l:k),todo=(ids,a)=>Object.fromEntries(ids.map(i=>[i,a]));
/* corteza: cresta rosa grisácea, surco hondo y oscuro (color de cada vértice) y vasitos de la piamadre */
const piel=`{float h=clamp((1.08-vColor.r)/.74,0.,1.);vec3 q=vPo*210.;q+=1.6*vec3(n31(q*.7),n31(q*.7+7.),n31(q*.7+13.));float a=abs(n31(q)-.5),c=abs(n31(q*2.3+4.)-.5);float vs=smoothstep(.035,.0,a)*.55+smoothstep(.04,.0,c)*.28;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.30,.035,.04),vs*(1.-.6*h)*.55);}`;
const COR={color:'#c08d82',corte:'#cfa79b',vc:true,frag:piel,rel:.3,rug:.5,humedo:.35,tinte:1},SB={color:'#d8c6b2',corte:'#fdf4e2',rug:.55,humedo:.2},GRIS={color:'#a9675f',corte:'#a56a62',rug:.5},TR={color:'#cdb09a',corte:'#dcc8b2',rug:.5,humedo:.25},NUC=c=>({color:c,corte:c,rug:.5,humedo:.35,rel:.3}),AGUA={color:'#5f93b8',corte:'#6fa3c4',rug:.35,humedo:.7,rel:.1},ART={color:'#ad2f25'},CB={color:'#c4897d',corte:'#cfa79b',vc:true,rel:.2,rug:.5,humedo:.3};/* folias: relieve de la malla (número esquemático); el surco, más oscuro con el color de cada vértice */
const S={solido:1};
/* ── corteza, giro a giro ── */
/* cada lóbulo se aparta entero y sus giros se abren un poco (se calcula en prepara) */
const TEL=matchMedia('(max-width:760px)').matches;/* separación de cada lóbulo; en el teléfono, en columna */
const SEPL=TEL?{frontal:[.1,.16,.06],parietal:[.1,.26,-.03],temporal:[.12,-.13,.01],occipital:[.1,-.28,-.1],limbico:[.05,.03,.0],insula:[.055,-.17,.02]}:{frontal:[.19,.05,.085],parietal:[.2,.1,-.045],temporal:[.225,-.07,.01],occipital:[.19,-.01,-.13],limbico:[.075,.03,.0],insula:[.165,.0,.02]};
const G=(b,g,s,es,en,x)=>LR(b,g,s,es,en,'cerebro',COR,SEPL[g],{ms:['g_'+b],...S,marco:1,...x});
G('fro_sup','frontal','m','Giro frontal superior','Superior frontal gyrus');
G('fro_med','frontal','m','Giro frontal medio','Middle frontal gyrus');
G('fro_inf','frontal','m','Giro frontal inferior','Inferior frontal gyrus',{cam:[-70,5]});
G('fro_orb','frontal','mp','Giros orbitarios y recto','Orbital and straight gyri',{ms:['g_fro_orb','g_fro_orb_ventana'],cam:[-20,-50]});/* ventana: extremo posterior del giro recto, que tapa la comunicante anterior; en «Arterias» se retira */
G('precentral','frontal','m','Giro precentral','Precentral gyrus',{cam:[-70,30]});
G('paracentral','frontal','m','Lobulillo paracentral {}, parte anterior','Paracentral lobule, anterior part',{cam:[90,15]});
G('poscentral','parietal','m','Giro poscentral','Postcentral gyrus',{cam:[-80,30]});
G('paracentral_post','parietal','m','Lobulillo paracentral {}, parte posterior','Paracentral lobule, posterior part',{cam:[90,15]});
G('supramarginal','parietal','m','Giro supramarginal','Supramarginal gyrus',{cam:[-100,10]});
G('angular','parietal','m','Giro angular','Angular gyrus',{cam:[-120,15]});
G('par_sup','parietal','m','Lobulillo parietal superior','Superior parietal lobule',{cam:[-140,40]});
G('precuneo','parietal','m','Precúneo','Precuneus',{cam:[90,10]});
G('tem_sup','temporal','m','Giro temporal superior','Superior temporal gyrus',{cam:[-85,5]});
G('heschl','temporal','mp','Giros temporales transversos','Transverse temporal gyri',{cam:[-60,60]});
G('tem_med','temporal','m','Giro temporal medio','Middle temporal gyrus',{cam:[-95,0]});
G('tem_inf','temporal','m','Giro temporal inferior','Inferior temporal gyrus',{cam:[-90,-25]});
G('tem_polo','temporal','m','Polo temporal','Temporal pole',{cam:[-30,0]});
G('fusiforme','temporal','m','Giro occipitotemporal lateral (fusiforme)','Lateral occipitotemporal (fusiform) gyrus',{cam:[-60,-70]});
G('cuneo','occipital','m','Cúneo','Cuneus',{cam:[110,10]});
G('calcarino','occipital','m','Surco calcarino','Calcarine sulcus',{cam:[100,5]});
G('lingual','occipital','m','Giro lingual','Lingual gyrus',{cam:[110,-20]});
G('occ_lat','occipital','mp','Giros occipitales laterales y polo occipital','Lateral occipital gyri and occipital pole',{cam:[-140,5]});
G('cingulo','limbico','m','Giro del cíngulo','Cingulate gyrus',{cam:[90,10]});
G('parahipocampal','limbico','m','Giro parahipocampal','Parahippocampal gyrus',{cam:[80,-40]});
G('insula','insula','f','Ínsula','Insula',{cam:[-75,5]});
/* ── sustancia blanca y comisuras ── */
LR('wm','blanca','m','Sustancia blanca del hemisferio','White matter of the hemisphere','sustancia_blanca',SB,[TEL?.1:.115,.02,0],{...S,marco:1});
LR('cap','blanca','f','Cápsula interna','Internal capsule','sustancia_blanca',{...SB,color:'#e2d2ba'},[.032,.014,0],{...S,cam:[-70,10]});
const CC=NUC('#d9c7a4');
UN('cal_rostro','calloso','Cuerpo calloso: rostro (pico)','Corpus callosum: rostrum','sustancia_blanca',CC,[0,.05,.026],{...S,exCam:[70,0]});
UN('cal_rodilla','calloso','Cuerpo calloso: rodilla','Corpus callosum: genu','sustancia_blanca',CC,[0,.062,.03],{...S,exCam:[60,20]});
UN('cal_tronco','calloso','Cuerpo calloso: tronco','Corpus callosum: body','sustancia_blanca',CC,[0,.07,0],{...S,exCam:[50,40]});
UN('cal_istmo','calloso','Cuerpo calloso: istmo','Corpus callosum: isthmus','sustancia_blanca',CC,[0,.068,-.012],{...S,exCam:[110,40]});
UN('cal_esplenio','calloso','Cuerpo calloso: esplenio (rodete)','Corpus callosum: splenium','sustancia_blanca',CC,[0,.06,-.03],{...S,exCam:[130,30]});
UN('com_ant','calloso','Comisura anterior','Anterior commissure','sustancia_blanca',CC,[0,-.004,.05],{fina:1,exCam:[20,-10]});
UN('com_post','calloso','Comisura posterior','Posterior commissure','sustancia_blanca',CC,[0,.004,-.036],{fina:1,exCam:[150,10]});
UN('com_fornix','calloso','Comisura del fórnix','Commissure of the fornix','sustancia_blanca',CC,[0,.044,-.022],{fina:1,exCam:[150,40]});
/* ── núcleos de la base ── */
LR('caudado','basales','m','Núcleo caudado','Caudate nucleus','cerebro',NUC('#a8706a'),[.016,.036,.012],{...S,cam:[-60,20]});
LR('putamen','basales','m','Putamen','Putamen','cerebro',NUC('#9c625e'),[.046,.0,.008],{...S,cam:[-70,10]});
LR('palido','basales','m','Globo pálido','Globus pallidus','cerebro',NUC('#c69a84'),[.026,-.004,.008],{...S,cam:[70,0]});
LR('claustro','basales','m','Claustro','Claustrum','cerebro',NUC('#8f5a5c'),[.056,.002,.01],{...S,fina:1,cam:[-80,5]});
LR('accumbens','basales','m','Núcleo accumbens','Nucleus accumbens','cerebro',NUC('#b57b62'),[.02,-.012,.034],{...S,cam:[-20,-10]});
LR('subtalamico','basales','m','Núcleo subtalámico','Subthalamic nucleus','cerebro',NUC('#b58a5e'),[.02,-.016,.002],{...S,fina:1});
LR('snigra','basales','f','Sustancia negra','Substantia nigra','cerebro',NUC('#4a3a3c'),[.022,-.026,.006],{...S,fina:1});
/* ── sistema límbico profundo ── */
LR('hipocampo','limbico','m','Hipocampo','Hippocampus','cerebro',NUC('#b7806f'),[.036,-.03,-.012],{...S,cam:[-60,40]});
LR('amigdala','limbico','m','Cuerpo amigdalino','Amygdaloid body','cerebro',NUC('#a7605a'),[.036,-.034,.022],{...S,cam:[-30,10]});
LR('fornix','limbico','m','Fórnix','Fornix','sustancia_blanca',NUC('#dccba6'),[.004,.044,-.002],{...S,fina:1,cam:[-60,40]});
LR('estria','limbico','f','Estría terminal','Stria terminalis','sustancia_blanca',NUC('#d2b98e'),[.022,.03,-.004],{fina:1,cam:[-60,50]});
UN('septum','limbico','Septum pellucidum','Septum pellucidum','membrana',{color:'#d3bba6',corte:'#d3bba6'},[0,.052,.012],{...S,exCam:[80,5]});
UN('nsept','limbico','Núcleos septales','Septal nuclei','cerebro',NUC('#a97a66'),[0,.03,.04],{...S,exCam:[60,5]});
/* ── tálamo y epitálamo ── */
LR('talamo','talamo','m','Tálamo','Thalamus','cerebro',NUC('#b07a70'),[.014,.008,0],{...S,marco:1,cam:[-50,35]});
LR('cgl','talamo','m','Cuerpo geniculado lateral','Lateral geniculate body','cerebro',NUC('#8f6a72'),[.026,-.006,-.012],{...S,fina:1,cam:[-130,-10]});
LR('cgm','talamo','m','Cuerpo geniculado medial','Medial geniculate body','cerebro',NUC('#a07b6a'),[.02,-.008,-.02],{...S,fina:1,cam:[-150,-10]});
LR('estria_med','talamo','f','Estría medular {} del tálamo','Stria medullaris of the thalamus','sustancia_blanca',NUC('#dccba6'),[.008,.022,-.004],{fina:1,cam:[-30,60]});
UN('habenula','talamo','Habénula','Habenula','cerebro',NUC('#c69a70'),[0,.018,-.026],{fina:1,exCam:[160,40]});
UN('pineal','talamo','Glándula pineal','Pineal gland','organo',{color:'#b0604c'},[0,.014,-.044],{...S,fina:1,exCam:[150,30]});
const TN=(b,es,en,c,sep,x={})=>LR('t_'+b,'tnuc','m',es,en,'cerebro',NUC(c),sep,{...S,cam:[-50,35],...x});
TN('ant','Grupo de núcleos anteriores del tálamo','Anterior nuclear group of the thalamus','#c9a23e',[.012,.022,.018]);
TN('md','Núcleo mediodorsal','Mediodorsal nucleus','#b9574c',[.004,.02,0]);
TN('dl','Grupo de núcleos dorsal lateral y lateral posterior','Lateral dorsal and lateral posterior nuclear group','#5b86b5',[.02,.028,-.008]);
TN('va','Núcleo ventral anterior','Ventral anterior nucleus','#7fae5e',[.024,.004,.016]);
TN('vl','Núcleo ventral lateral','Ventral lateral nucleus','#5f9c63',[.028,.006,.005]);
TN('vpl','Núcleo ventral posterolateral','Ventral posterolateral nucleus','#3f8a6d',[.032,.002,-.006]);
TN('vpm','Núcleo ventral posteromedial','Ventral posteromedial nucleus','#4fa08c',[.02,-.006,-.006]);
TN('cm','Grupo de núcleos centromediano y parafascicular','Centromedian and parafascicular nuclear group','#d08a3c',[.01,-.004,-.012]);
TN('lm','Grupo de núcleos de la línea media','Midline nuclear group','#c77a86',[.0,.004,.01],{cam:[60,10]});
TN('pul','Pulvinar','Pulvinar','#6a74b8',[.018,.01,-.024]);
/* ── hipotálamo e hipófisis ── */
LR('hip_region','hipotalamo','m','Hipotálamo','Hypothalamus','cerebro',NUC('#b9806c'),[.008,-.014,.022],{...S,cam:[60,0]});
LR('quiasma','hipotalamo','f','Mitad {} del quiasma óptico','Half of the optic chiasm','nervio',{color:'#d9c08a'},[.006,-.022,.05],{cam:[-20,-40]});
LR('tracto_optico','hipotalamo','m','Tracto óptico','Optic tract','nervio',{color:'#d9c08a'},[.018,-.02,.034],{fina:1,cam:[-40,-50]});
UN('hip_infundibulo','hipotalamo','Infundíbulo (tallo hipofisario)','Infundibulum (pituitary stalk)','cerebro',NUC('#c48f6e'),[0,-.028,.036],{...S,exCam:[60,0]});
UN('hip_adenohipofisis','hipotalamo','Adenohipófisis (lóbulo anterior)','Adenohypophysis (anterior lobe)','organo',{color:'#b5614e',corte:'#bd6d58'},[0,-.044,.05],{...S,exCam:[40,0]});
UN('hip_porcion_intermedia','hipotalamo','Porción intermedia de la hipófisis','Intermediate part of the pituitary','organo',{color:'#c98a5c',corte:'#c98a5c'},[0,-.044,.04],{...S,fina:1,exCam:[70,0]});
UN('hip_neurohipofisis','hipotalamo','Neurohipófisis (lóbulo posterior)','Neurohypophysis (posterior lobe)','organo',{color:'#d3ab84',corte:'#d3ab84'},[0,-.044,.03],{...S,exCam:[120,0]});
const HN=(b,es,en,c,sep,x={})=>LR('hip_'+b,'hnuc','m',es,en,'cerebro',NUC(c),sep.map(k=>k*.6),{...S,cam:[75,0],...x});
HN('preoptico','Núcleo preóptico','Preoptic nucleus','#6fae62',[.012,0,.05]);
HN('supraquiasmatico','Núcleo supraquiasmático','Suprachiasmatic nucleus','#d3b13e',[.012,-.04,.05],{fina:1});
HN('supraoptico','Núcleo supraóptico','Supraoptic nucleus','#3e8f55',[.03,-.036,.036]);
HN('paraventricular','Núcleo paraventricular','Paraventricular nucleus','#9ccb5c',[.006,.02,.034]);
HN('anterior','Núcleo anterior del hipotálamo','Anterior hypothalamic nucleus','#46a79a',[.02,-.01,.036]);
HN('dorsomedial','Núcleo dorsomedial','Dorsomedial nucleus','#4fa3d1',[.01,.012,.012]);
HN('ventromedial','Núcleo ventromedial','Ventromedial nucleus','#4169b8',[.016,-.02,.014]);
HN('arqueado','Núcleo arqueado (infundibular)','Arcuate (infundibular) nucleus','#8a63b8',[.008,-.05,.02]);
HN('posterior','Núcleo posterior del hipotálamo','Posterior hypothalamic nucleus','#cf5a4e',[.01,.006,-.02]);
LR('hip_lateral','hnuc','f','Área hipotalámica lateral','Lateral hypothalamic area','cerebro',NUC('#c99a62'),[.03,-.006,.008],{...S,cam:[-75,0]});
HN('mamilar_medial','Núcleo mamilar medial','Medial mammillary nucleus','#b3414e',[.012,-.034,-.02],{busca:'cuerpo mamilar mammillary body tuberculo mamilar'});
HN('mamilar_lateral','Núcleo mamilar lateral','Lateral mammillary nucleus','#dd8a80',[.03,-.034,-.02],{fina:1,cam:[-75,0],busca:'cuerpo mamilar mammillary body tuberculo mamilar'});
/* ── ventrículos ── */
LR('ventriculo_lat','ventriculos','m','Ventrículo lateral','Lateral ventricle','organo',AGUA,[.01,.05,-.012],{...S,cam:[-60,20]});
UN('ventriculo_3','ventriculos','Tercer ventrículo','Third ventricle','organo',AGUA,[0,.0,.024],{...S,exCam:[80,5]});
UN('acueducto','ventriculos','Acueducto del mesencéfalo','Aqueduct of the midbrain','organo',AGUA,[0,-.006,-.036],{fina:1,exCam:[90,5]});
UN('ventriculo_4','ventriculos','Cuarto ventrículo','Fourth ventricle','organo',AGUA,[0,-.034,-.026],{...S,exCam:[120,10]});
/* ── tronco del encéfalo ── */
const TC=(b,s,es,en,sep,x={})=>LR(b,'tronco',s,es,en,'sustancia_blanca',TR,sep,{...S,...x});
TC('mesencefalo','f','Mitad {} del mesencéfalo','Half of the midbrain',[.012,-.026,-.004],{marco:1,cam:[-120,10]});
TC('pie','m','Pie del pedúnculo cerebral','Base of the cerebral peduncle',[.02,-.026,.014],{cam:[-30,0]});
TC('col_sup','m','Colículo superior','Superior colliculus',[.01,-.016,-.028],{cam:[-160,20]});
TC('col_inf','m','Colículo inferior','Inferior colliculus',[.01,-.026,-.03],{cam:[-160,10]});
LR('nrojo','tronco','m','Núcleo rojo','Red nucleus','cerebro',NUC('#b5483c'),[.02,-.022,.026],S);
TC('puente','f','Mitad {} del puente','Half of the pons',[.01,-.046,.008],{marco:1,cam:[-30,0]});
TC('bulbo','f','Mitad {} del bulbo raquídeo','Half of the medulla oblongata',[.01,-.066,0],{marco:1,cam:[-150,0]});
TC('piramide','f','Pirámide del bulbo','Pyramid of the medulla',[.012,-.068,.016],{cam:[-10,-5]});
TC('oliva','f','Oliva','Olive',[.024,-.068,.01],{cam:[-45,-5]});
/* ── cerebelo ── */
const CE=(b,s,es,en,sep,x={})=>LR(b,'cerebelo',s,es,en,'cerebro',CB,sep,{...S,marco:1,...x});
CE('cbl_ant','f','Lóbulo anterior del cerebelo: mitad','Half of the anterior lobe of the cerebellum',[.024,-.034,-.05],{cam:[-150,60]});
CE('cbl_post','f','Lóbulo posterior del cerebelo: mitad','Half of the posterior lobe of the cerebellum',[.05,-.056,-.066],{cam:[-150,0]});
CE('cbl_floculo','m','Flóculo','Flocculus',[.036,-.056,-.012],{cam:[-40,-10]});
UN('cbl_ant_vermis','cerebelo','Lóbulo anterior: vermis','Anterior lobe: vermis','cerebro',CB,[0,-.028,-.06],{...S,exCam:[140,50]});
UN('cbl_post_vermis','cerebelo','Lóbulo posterior: vermis','Posterior lobe: vermis','cerebro',CB,[0,-.05,-.09],{...S,exCam:[180,10]});
UN('cbl_nodulo','cerebelo','Nódulo','Nodule','cerebro',CB,[0,-.056,-.05],{...S,exCam:[40,-10]});
LR('cbl_sustancia_blanca','cerebelo','f','Sustancia blanca {} del cerebelo','White matter of the cerebellum','sustancia_blanca',SB,[.036,-.05,-.042],{...S,cam:[-150,30]});
const PC=(b,es,en,sep,cam)=>LR('cbl_pedunculo_'+b,'cerebelo','m',es,en,'sustancia_blanca',{...TR,color:'#d8bf9e'},sep,{...S,cam});
PC('superior','Pedúnculo cerebeloso superior','Superior cerebellar peduncle',[.012,-.034,-.026],[-150,20]);PC('medio','Pedúnculo cerebeloso medio','Middle cerebellar peduncle',[.034,-.044,-.014],[-70,0]);PC('inferior','Pedúnculo cerebeloso inferior','Inferior cerebellar peduncle',[.022,-.058,-.02],[-130,0]);
const CN=(b,s,es,en,c,sep,x={})=>LR('cbl_nucleo_'+b,'cerebelo',s,es,en,'cerebro',NUC(c),sep,{...S,cam:[-140,50],...x});
CN('dentado','m','Núcleo dentado','Dentate nucleus','#9a5a4a',[.034,-.034,-.034]);CN('emboliforme','m','Núcleo emboliforme','Emboliform nucleus','#c9803e',[.022,-.03,-.034],{fina:1});CN('globoso','mp','Núcleos globosos','Globose nuclei','#d3a23e',[.014,-.034,-.036],{fina:1});CN('fastigio','m','Núcleo del fastigio','Fastigial nucleus','#7f9c5a',[.006,-.028,-.036],{fina:1});
/* ── arterias ── */
const AR=(b,s,es,en,sep,x={})=>LR('a_'+b,'arterias',s,es,en,'arteria',ART,sep,{fina:1,cam:[-40,-40],...x});
AR('carotida','f','Arteria carótida interna','Internal carotid artery',[.02,-.06,.04]);
AR('acer_ant','f','Arteria cerebral anterior','Anterior cerebral artery',[.012,-.016,.07],{cam:[-10,-20]});
AR('perical','fp','Arterias pericallosa y callosomarginal','Pericallosal and callosomarginal arteries',[.03,.075,.03],{cam:[90,10]});
AR('acer_med','f','Arteria cerebral media','Middle cerebral artery',[.075,-.02,.05],{cam:[-60,0]});
AR('estr','fp','Arterias lenticuloestriadas','Lenticulostriate arteries',[.04,-.016,.05],{cam:[-10,0]});
AR('ram_fp','f','Ramas frontales y parietales de la cerebral media','Frontal and parietal branches of the middle cerebral artery',[.145,.055,.02],{cam:[-80,20]});
AR('ram_t','f','Ramas temporales y angular de la cerebral media','Temporal and angular branches of the middle cerebral artery',[.17,-.035,-.02],{cam:[-90,0]});
AR('com_post','f','Arteria comunicante posterior','Posterior communicating artery',[.014,-.04,.03],{cam:[-10,-70]});
AR('acer_post','f','Arteria cerebral posterior','Posterior cerebral artery',[.06,-.05,-.02],{cam:[-60,-50]});
AR('occ','f','Ramas occipitales de la cerebral posterior','Occipital branches of the posterior cerebral artery',[.085,.0,-.11],{cam:[110,10]});
AR('cbl_sup','f','Arteria cerebelosa superior','Superior cerebellar artery',[.04,-.03,-.03],{cam:[-60,30]});
AR('cbl_ai','f','Arteria cerebelosa anteroinferior','Anterior inferior cerebellar artery',[.04,-.06,.012],{cam:[-20,-30]});
AR('cbl_pi','f','Arteria cerebelosa posteroinferior','Posterior inferior cerebellar artery',[.036,-.09,-.05],{cam:[-150,-20]});
AR('vert','f','Arteria vertebral','Vertebral artery',[.016,-.086,.03],{cam:[-20,-20]});
UN('a_com_ant','arterias','Arteria comunicante anterior','Anterior communicating artery','arteria',ART,[0,-.02,.078],{fina:1,nomMin:0,exCam:[0,-30]});
UN('a_basilar','arterias','Arteria basilar','Basilar artery','arteria',ART,[0,-.05,.03],{fina:1,exCam:[0,-20]});
UN('a_pont','arterias','Arterias del puente','Pontine arteries','arteria',ART,[0,-.05,.026],{fina:1,exCam:[0,-10]});
UN('a_esp','arterias','Arteria espinal anterior','Anterior spinal artery','arteria',ART,[0,-.08,.03],{fina:1,exCam:[0,-20]});
/* ── apoyo de «Funciona»: no salen en la lista ni en el examen ── */
const X={noExamen:1,oculta:true,fina:1};
LR('hem','apoyo','m','Hemisferio','Hemisphere','cerebro',{color:'#b9847a',rel:.1,calor:.1},[0,0,0],X);
/* fibra que se enciende: vColor.r = recorrido (0–1), vColor.g = número de fibra. uA y uB = posición de dos pulsos (−1, apagado); uCo = 1: cortada en el plano medio */
const fibra=(c,base=.3,an=.1)=>{const u={uA:{value:-1},uB:{value:-1},uCo:{value:0},uBa:{value:base},uAn:{value:an},uLu:{value:DIS.lin(c)}};return {u,vc:true,rel:0,humedo:.2,fdef:'uniform float uA,uB,uCo,uBa,uAn;uniform vec3 uLu;',frag:'if(uCo>0.&&abs(vPo.x)<uCo)discard;diffuseColor.rgb=uLu*.6;',
 luz:'{float d=fract(vColor.g*37.7)*.10-.05,a=uA<-.5?0.:exp(-pow((vColor.r-uA-d)/uAn,2.)),b=uB<-.5?0.:exp(-pow((vColor.r-uB+d)/uAn,2.));outgoingLight=outgoingLight*uBa*2.2+uLu*(uBa*.55+2.2*max(a,b));}'};};
const FB={},FC={q1:'#ffb24a',q2:'#5aa2ff',q3:'#5fe08c',q4:'#c98bff'};
for(const q in FC){FB[q]=fibra(FC[q],.18);UN(q,'apoyo','Fibras del cuerpo calloso','Fibres of the corpus callosum','nervio',FB[q],[0,0,0],X);}
for(const [k,c,b] of [['paraventriculohipofisario','#9ff06a',.22],['supraopticohipofisario','#4fe08a',.22],['tuberoinfundibular','#7fb8ff',.3]]){FB[k]=fibra(c,b,.12);LR('hip_tracto_'+k,'apoyo','m','Tracto','Tract','nervio',FB[k],[0,0,0],X);}
FB.porta=fibra('#ff7a5c',.34,.1);for(const k of ['red_primaria','venas','red_secundaria'])UN('hip_porta_'+k,'apoyo','Sistema porta','Portal system','vena',FB.porta,[0,0,0],X);
LR('hip_arteria_hipofisaria_superior','apoyo','f','Arteria hipofisaria superior','Superior hypophysial artery','arteria',ART,[0,0,0],X);
/* haces por puntos (metros). mano: rama del brazo de la vía v1 (data/vias.json, uno de cada ocho puntos). pos, ord y cor: los del microtráiler del cerebelo */
const HAZ={mano:['#ffc24a',null,.0013],
 ord:['#5cc8ff',[[-.0115,1.6892,.0310],[-.0155,1.6805,.0330],[-.0205,1.6700,.0360],[-.0240,1.6600,.0375],[-.0240,1.6517,.0365],[-.0207,1.645,.0298],[-.016,1.6381,.0215],[-.0116,1.6278,.0169],[-.0094,1.6191,.0085],[-.0063,1.6087,.0041],[-.006,1.5965,.0027],[0,1.5882,.0013],[.0104,1.5871,-.0048],[.0192,1.5862,-.0132],[.0252,1.5886,-.0231],[.0245,1.594,-.031],[.0232,1.599,-.037]]],
 pos:['#6fe08a',[[.0047,1.5394,-.0298],[.0062,1.5442,-.0291],[.0072,1.5495,-.0281],[.0077,1.5548,-.027],[.0083,1.5605,-.0261],[.0095,1.5665,-.0265],[.0110,1.5705,-.0315],[.0118,1.5745,-.0390],[.0112,1.5805,-.0430],[.0085,1.5880,-.0440],[.0050,1.5945,-.0430],[.0025,1.5995,-.0415]]],
 cor:['#ffb040',[[.0094,1.5850,-.0318],[.0082,1.5930,-.0240],[.0045,1.6005,-.0165],[-.0030,1.6070,-.0125],[-.0090,1.6170,-.0085],[-.0115,1.6300,-.0055],[-.0170,1.6420,-.0055],[-.0265,1.6560,-.0050],[-.0350,1.6700,-.0045],[-.0384,1.6785,-.0044],[-.0389,1.6852,-.0045]]]};
HAZ.mano[1]=[[-0.0389,1.6850,-0.0044],[-0.0386,1.6800,-0.0040],[-0.0380,1.6735,-0.0032],[-0.0362,1.6653,-0.0033],[-0.0311,1.6566,-0.0039],[-0.0218,1.6519,-0.0033],[-0.0149,1.645,-0.0033],[-0.016,1.6348,-0.0047],[-0.0164,1.6247,-0.0039],[-0.0141,1.6155,0.0003],[-0.0114,1.6055,0.0001],[-0.0093,1.5953,0.0003],[-0.0074,1.5853,-0.002],[-0.0045,1.5768,-0.0073],[-0.0035,1.5676,-0.012],[-0.0024,1.5587,-0.0173],[-0.0004,1.5511,-0.0242],[0.003,1.5426,-0.029],[0.004,1.5388,-0.0295]];
const haces={};
const APO=piezas.filter(p=>p.g==='apoyo').map(p=>p.id),CTX=piezas.filter(p=>p.m[0].startsWith('g_')).map(p=>p.id),de=g=>piezas.filter(p=>p.g===g).map(p=>p.id),der=a=>a.filter(i=>i.endsWith('_d')),izq=a=>a.filter(i=>i.endsWith('_i')),TODAS=piezas.map(p=>p.id);
const WM=L('wm','cap'),HN_=de('hnuc'),TN_=de('tnuc'),AR_=de('arterias'),TRO=de('tronco'),CBL=de('cerebelo'),CAL=de('calloso').filter(i=>i.startsWith('cal_')),VEN=de('ventriculos'),BAS=de('basales'),PIT=['hip_infundibulo','hip_adenohipofisis','hip_porcion_intermedia','hip_neurohipofisis'],LIMP=L('hipocampo','amigdala','fornix','estria','septum','nsept'),TAL=de('talamo'),OPT=L('quiasma','tracto_optico'),HIP=L('hip_region');
const solo=o=>({...todo(TODAS,0),...o}),pul=(u,k,a,b,d=0)=>{u.uA.value=k<a||k>b?-1:mix(-.12+d,1.12,(k-a)/(b-a));};
const apaga=()=>{for(const k in FB){FB[k].u.uA.value=FB[k].u.uB.value=-1;FB[k].u.uCo.value=0;}for(const k in haces){haces[k].visible=false;haces[k].f.uA.value=-1;}for(const i of TODAS)DIS.p[i]&&DIS.p[i].luz&&DIS.luz(i,0);};
const PR=DIS.ES?'Prometheus, Cabeza, cuello y neuroanatomía, pág. ':'Prometheus, Head, Neck, and Neuroanatomy (Spanish ed.), p. ';
/* la tapa de un corte se pinta en la cara trasera de la pieza: aquí adelanta su profundidad (sin pasar del plano) para que no la tape la cara delantera de una vecina que se solapa: 0,45 mm, y hasta el plano en las piezas macizas de la línea media cuando el corte es el medio */
const LLENA=/^(cal_|ventriculo_4|acueducto|hip_(infund|neuroh|adenoh|porcion))/;
const tapa=d=>`gl_FragDepthEXT=gl_FragCoord.z;if(esCapa){float lp=length(vViewPosition),lq=length(cq),av=.00045;${d?'vec3 w=(vec4(cq,0.)*viewMatrix).xyz+cameraPosition-uOff;if(abs(w.x)<.0005&&abs((vec4(cn,0.)*viewMatrix).x)>.99)av=1.;':''}vec3 pz=-vViewPosition*max(lp-av,mix(lq,lp,.004))/lp;vec4 zc=projectionMatrix*vec4(pz,1.);gl_FragDepthEXT=clamp(zc.z/zc.w*.5+.5,0.,1.);}`;
for(const p of piezas)if(p.solido){const gl=tapa(LLENA.test(p.id));p.toque={fdef:'',frag:gl};p.o={...p.o,fdef:(p.o.fdef||'')+'uniform mat4 projectionMatrix;',frag:(p.o.frag||'')+gl};}
/* ── lámina del corte libre: el plano se pinta con el volumen de etiquetas modelos/cerebro_volumen.png (tools/disecar/cerebro_volumen/: 0,6 mm; mitad derecha, la izquierda es su reflejo). Así la corteza, la sustancia blanca y los núcleos
   salen continuos, y el toque responde con la misma cuenta que pinta. El cerebelo no está en ese volumen: en los cortes de lado lo pinta otra lámina con modelos/cerebelo_volumen.png (cerebro_volumen/6_cerebelo.py; antes las tapas dejaban un hueco donde el vermis, macizo, quedaba detrás del plano) y en los demás se ven sus tapas. En los dos cortes fijos del cerebelo («Cara medial» y «Cerebelo») otra lámina igual pinta su sección, modelos/cerebelo_cortes.png (tools/disecar/cerebro_piezas/secciones.py). Con las piezas separadas o movidas, la lámina deja paso a las tapas de cada pieza ── */
const VOL={"o":[-0.0696,1.5384,-0.0996],"n":[116,270,303],"h":0.0006,"C":35,"t":[4060,2430],"l":["","g_fro_sup","g_fro_med","g_fro_inf","g_fro_orb","g_precentral","g_paracentral","g_poscentral","g_supramarginal","g_angular","g_par_sup","g_precuneo","g_tem_sup","g_heschl","g_tem_med","g_tem_inf","g_tem_polo","g_fusiforme","g_cuneo","g_lingual","g_occ_lat","g_calcarino","g_cingulo","g_parahipocampal","g_insula","g_paracentral_post","wm","ventriculo_lat","puente","talamo","caudado","bulbo","putamen","mesencefalo","cal_esplenio","cal_tronco","pie","hipocampo","palido","cal_rodilla","amigdala","ventriculo_4","ventriculo_3","fornix","cal_istmo","tracto_optico","claustro","septum","estria","hip_region","piramide","oliva","accumbens","quiasma","col_inf","nrojo","hip_adenohipofisis","cgl","col_sup","cal_rostro","cgm","pineal","estria_med","snigra","hip_neurohipofisis","hip_infundibulo","nsept","hip_lateral","subtalamico","hip_porcion_intermedia","hip_preoptico","hip_mamilar_medial","hip_ventromedial","hip_posterior","hip_dorsomedial","hip_anterior","hip_supraoptico","hip_paraventricular","hip_arqueado","hip_mamilar_lateral","hip_supraquiasmatico","acueducto","com_post","com_fornix","habenula","com_ant","cap"]};
const SEC={z0:-.082,y0:1.5585,P:.00015,nz:500,t:[1000,376],n:VOL.l.length-1};VOL.l.push('cbl_ant','cbl_post','cbl_ant_vermis','cbl_post_vermis','cbl_nodulo','cbl_floculo','cbl_sustancia_blanca','cbl_pedunculo_superior','cbl_pedunculo_medio','cbl_pedunculo_inferior','cbl_nucleo_dentado','cbl_nucleo_emboliforme','cbl_nucleo_globoso','cbl_nucleo_fastigio');
/* cerebelo en láminas sagitales: x0, primera lámina; dx, entre láminas; h, dentro de cada una. Mismo orden de etiquetas que SEC; +32, fondo de una fisura */
const CBV={x0:.00015,dx:.0006,o:[1.5585,-.082],h:.0003,n:[82,189,250],C:10,t:[2500,1701]};
const LAM={u:{uSec:{value:null},uCbv:{value:null},uVol:{value:null},uPal:{value:null},uAb:{value:new THREE.Vector4(0,0,0,1)}},listo:false,cab:`uniform sampler2D uVol,uSec,uCbv,uPal;uniform vec4 uAb;varying vec3 vW;
vec4 pal(float e,float f){return texture2D(uPal,vec2((e+.5)/256.,(f+.5)/4.));}`,glsl:`
float cel(vec3 c){c.x=min(c.x,${VOL.n[0]-1}.);if(c.x<0.||c.y<0.||c.z<0.||c.y>=${VOL.n[1]}.||c.z>=${VOL.n[2]}.)return 0.;float f=floor((c.z+.5)/${VOL.C}.);return floor(texture2D(uVol,vec2(((c.z-f*${VOL.C}.)*${VOL.n[0]}.+c.x+.5)/${VOL.t[0]}.,(f*${VOL.n[1]}.+c.y+.5)/${VOL.t[1]}.)).r*255.+.5);}
/* etiqueta de un punto: de las ocho celdas que lo rodean, la que más pesa */
float etiqueta(vec3 w){vec3 g=(vec3(-abs(w.x),w.yz)-vec3(${VOL.o.map(x=>x.toFixed(6))}))/${VOL.h.toFixed(5)}-.5,b=floor(g),f=g-b;float e[8],p[8];
 for(int i=0;i<8;i++){vec3 d=vec3(mod(float(i),2.),mod(floor(float(i)/2.),2.),floor(float(i)/4.));e[i]=cel(b+d);vec3 q=mix(1.-f,f,d);p[i]=q.x*q.y*q.z;}
 float m=0.,r=0.;for(int i=0;i<8;i++){float t=0.;for(int j=0;j<8;j++)if(e[j]==e[i])t+=p[j];if(t>m){m=t;r=e[i];}}return r;}
void mira(out vec4 A,out vec4 Q){float e=etiqueta(vW),l=vW.x>0.?1.:0.;if(e<.5)discard;A=pal(e,l);Q=pal(e,l+2.);if(A.a<.5||Q.w>.5&&dot(vW,uAb.xyz)+uAb.w<0.)discard;}`,
 cbv:`float cel(vec2 c,float k){if(c.x<0.||c.y<0.||c.x>=${CBV.n[2]}.||c.y>=${CBV.n[1]}.||k>=${CBV.n[0]}.)return 0.;float f=floor((k+.5)/${CBV.C}.);return floor(texture2D(uCbv,vec2((c.x+(k-f*${CBV.C}.)*${CBV.n[2]}.+.5)/${CBV.t[0]}.,(c.y+f*${CBV.n[1]}.+.5)/${CBV.t[1]}.)).r*255.+.5);}
void mira(out vec4 A,out vec4 Q){vec2 g=vec2(vW.z+${-CBV.o[1]},vW.y-${CBV.o[0]})/${CBV.h.toFixed(5)}-.5,b=floor(g),f=g-b;float k=max(0.,floor((abs(vW.x)-${CBV.x0})/${CBV.dx}+.5)),e[4],p[4];
 for(int i=0;i<4;i++){vec2 d=vec2(mod(float(i),2.),floor(float(i)/2.));e[i]=cel(b+d,k);vec2 q=mix(1.-f,f,d);p[i]=q.x*q.y;}
 float M=0.,r=0.;for(int i=0;i<4;i++){float t=0.;for(int j=0;j<4;j++)if(e[j]==e[i])t+=p[j];if(t>M){M=t;r=e[i];}}
 if(r<.5)discard;float o=r>32.5?1.:0.,l=vW.x>0.?1.:0.;r+=${SEC.n}.-o*32.;A=pal(r,l);Q=pal(r,l+2.);if(A.a<.5||Q.w>.5&&dot(vW,uAb.xyz)+uAb.w<0.)discard;A.rgb*=1.-.45*o;}`,
 /* sección fija: 1–7, pieza; +8, la misma en el fondo de una fisura, más oscura */
 sec:`float cel(vec2 c,float m){if(c.x<0.||c.y<0.||c.x>=${SEC.nz}.||c.y>=${SEC.t[1]}.)return 0.;return floor(texture2D(uSec,vec2((c.x+m+.5)/${SEC.t[0]}.,(c.y+.5)/${SEC.t[1]}.)).r*255.+.5);}
void mira(out vec4 A,out vec4 Q){bool h=vW.y>uAb.w-.0005&&uAb.y<-.5;vec2 g=vec2(vW.z+${-SEC.z0},h?abs(vW.x):vW.y-${SEC.y0})/${SEC.P.toFixed(5)}-.5,b=floor(g),f=g-b;float m=h?${SEC.nz}.:0.,e[4],p[4];if(h&&vW.x<0.)discard;
 for(int i=0;i<4;i++){vec2 d=vec2(mod(float(i),2.),floor(float(i)/2.));e[i]=cel(b+d,m);vec2 q=mix(1.-f,f,d);p[i]=q.x*q.y;}
 float M=0.,r=0.;for(int i=0;i<4;i++){float t=0.;for(int j=0;j<4;j++)if(e[j]==e[i])t+=p[j];if(t>M){M=t;r=e[i];}}
 if(r<.5)discard;float o=r>8.5?1.:0.,l=h||uAb.x>.5?1.:0.;r+=${SEC.n}.-o*8.;A=pal(r,l);Q=pal(r,l+2.);if(A.a<.5)discard;A.rgb*=1.-.62*o;}`};
/* parte una malla en dos por f(x,y,z)=0, cortando los triángulos: [f>0, f<0] */
function parte(g,f){const I=g.index.array,ks=Object.keys(g.attributes),A=ks.map(k=>g.attributes[k]),F=[],P=g.attributes.position,R=[0,1].map(()=>({v:A.map(()=>[]),i:[],h:new Map()}));for(let i=0;i<P.count;i++)F.push(f(P.getX(i),P.getY(i),P.getZ(i)));
 const pon=(r,a,b,t)=>{const k=a<b?a+'_'+b:b+'_'+a;let n=r.h.get(k);if(n===undefined){n=r.h.size;r.h.set(k,n);A.forEach((q,j)=>{for(let c=0;c<q.itemSize;c++){const x=q.array[a*q.itemSize+c],y=q.array[b*q.itemSize+c];r.v[j].push(x+(y-x)*t);}});}return n;};
 for(let i=0;i<I.length;i+=3)R.forEach((r,l)=>{const o=[];for(let e=0;e<3;e++){const a=I[i+e],b=I[i+(e+1)%3],da=l?-F[a]:F[a],db=l?-F[b]:F[b];if(da>=0)o.push(pon(r,a,a,0));if(da>=0!==db>=0)o.push(pon(r,a,b,da/(da-db)));}for(let k=2;k<o.length;k++)r.i.push(o[0],o[k-1],o[k]);});
 return R.map(r=>{const q=new THREE.BufferGeometry();ks.forEach((k,j)=>q.setAttribute(k,new THREE.BufferAttribute(new Float32Array(r.v[j]),A[j].itemSize)));q.setIndex(r.i);return q;});}
function lamina(D){const n=VOL.l.length,dat=new Float32Array(256*4*4),pal=LAM.u.uPal.value=new THREE.DataTexture(dat,256,4,THREE.RGBAFormat,THREE.FloatType);
 LAM.q=VOL.l.map((k,i)=>{const b=k.replace(/^g_/,'');return i?['d','i'].map(l=>D.p[b+'_'+l]||D.p[b]||null):[null,null];});
 const vs='varying vec3 vW;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',ops={vertexShader:vs,side:THREE.FrontSide,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2};
 const hoja=gl=>{const m=new THREE.ShaderMaterial({...ops,uniforms:{...LAM.u,uNo:{value:V(0,0,1)},uGl:{value:DIS.lin(DIS.CLARO?'#ff9350':'#ffb27a')}},fragmentShader:LAM.cab+gl+`uniform vec3 uNo,uGl;
float h31(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float n31(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fb(vec3 p){return n31(p)*.55+n31(p*2.1+3.7)*.28+n31(p*4.3+9.1)*.17;}
void main(){vec4 A,Q;mira(A,Q);float a=fb(vW*vec3(700.,520.,700.)),b=fb(vW*150.+3.);vec3 c=A.rgb*(.62+.5*max(dot(normalize((viewMatrix*vec4(uNo,0.)).xyz),normalize(vec3(-.5,.6,.8))),0.))*(.8+.35*a)*(.86+.28*b);
 c*=1.-.62*Q.y;float lu=dot(c,vec3(.3,.5,.2));c=mix(c,uGl*vec3(1.,.66,.4)*(lu*1.15+.15),min(.88,Q.x*1.8))+uGl*Q.x*.245;gl_FragColor=vec4(c,1.);
#include <tonemapping_fragment>
#include <encodings_fragment>
}`});
 const t=new THREE.ShaderMaterial({...ops,uniforms:{...LAM.u,uModo:D.uModo},fragmentShader:LAM.cab+gl+`uniform float uModo;vec4 emp(float v){vec4 r=fract(v*vec4(1.,255.,65025.,16581375.));return r-r.yzww*vec4(1./255.,1./255.,1./255.,0.);}
void main(){vec4 A,Q;mira(A,Q);float n=floor(Q.z+.5);gl_FragColor=uModo>.5?emp(min(gl_FragCoord.z,.9999999)):vec4(mod(n,256.)/255.,floor(n/256.)/255.,0.,1.);}`});
 const x=new THREE.Mesh(new THREE.PlaneGeometry(.34,.34),m);x.userData.toque=t;x.frustumCulled=false;x.visible=false;D.S.add(x);D.extra.push(x);return x;};LAM.m=hoja(LAM.glsl);LAM.s=hoja(LAM.sec);LAM.b=hoja(LAM.cbv);LAM.dat=dat;
 const im=new THREE.TextureLoader().load('modelos/cerebelo_cortes.png',()=>{LAM.ls=true;D.pide();});plana(im);LAM.u.uSec.value=im;}
const plana=t=>{t.format=THREE.RedFormat;t.generateMipmaps=false;t.minFilter=t.magFilter=THREE.NearestFilter;t.flipY=false;t.unpackAlignment=1;};
const plano=(x,N,c)=>{x.position.set(0,1.62,-.01);x.position.addScaledVector(N,-(x.position.dot(N)+c)-.00006);x.quaternion.setFromUnitVectors(V(0,0,1),x.material.uniforms.uNo.value.copy(N).negate());x.updateMatrixWorld(true);};
/* corte de lado por la línea media (a menos de MED metros): el volumen daría manchas de las piezas que rozan el plano; se enseña lo mismo que en «Cara medial», del lado que se conserva */
const MED=.0012,MF={d:null,i:null};
function medio(D){const c=D.E.corte,on=!!c&&c.e===1&&!D.E.modo&&D.E.sep<.002&&Math.abs(c.c)<MED;if(!on){if(D.fuerza&&(D.fuerza===MF.d||D.fuerza===MF.i))D.fuerza=null;return null;}
 const l=c.s>0?'d':'i',ab=D.O.aberturas[0];if(!MF[l]){const q=l==='d'?i=>i:i=>i.replace(/_[di]$/,s=>s==='_d'?'_i':'_d');MF[l]=todo(ab.quita.map(q),0);MF['c'+l]=new Set(ab.corta.map(q));}
 c.c=ab.c[1];D.fuerza=MF[l];for(const i in D.p)D.p[i].pl[1].constant=MF['c'+l].has(i)?c.c:1e3;return l;}
/* aviso breve de la vista, encima de sus botones */
const NOTA={arbol:['El árbol blanco del cerebelo es esquemático.','The white tree of the cerebellum is schematic.'],arterias:['Se ha retirado el extremo posterior del giro recto para ver la comunicante anterior.','The posterior end of the straight gyrus has been removed to show the anterior communicating artery.']};
{const s=document.createElement('style');s.textContent='.nt{margin:0;color:var(--mu);font-size:14px;line-height:1.3;text-align:center;text-wrap:balance}#cor .nt{margin-top:8px}#abe{flex-wrap:wrap}#abe .nt{order:-1;flex:1 0 100%;grid-column:1/-1}#abe .nt span{background:var(--pan);border-radius:4px;padding:3px 10px;display:inline-block}';document.head.append(s);}
function nota(D,med){const a=D.E.abQ?D.E.ab:null,k=med?'arbol':a&&!D.E.corte&&(a.id==='arterias'?a.id:(a.id==='medial'||a.id==='cerebelo')&&'arbol'),h=k&&document.querySelector(med?'#cor':'#abe');for(const e of document.querySelectorAll('.nt'))if(e.parentNode!==h||e.dataset.k!==k)e.remove();if(h&&!h.querySelector('.nt')){const p=document.createElement('p');p.className='nt';p.dataset.k=k;p.innerHTML='<span>'+DIS.tx(NOTA[k])+'</span>';h.append(p);}}
function ponLamina(D){const x=LAM.m;if(!x)return;const med=medio(D);LAM.med=med;nota(D,med||D.E.corte&&D.E.corte.e===1&&LAM.b.visible);const va=D.E.ab&&D.E.ab.id==='arterias'&&D.E.abQ>0;for(const i of L('fro_orb')){const w=D.p[i].ms[1];if(w.visible===!!va){w.visible=!va;}}const c=D.E.corte,on=!!c&&D.E.sep<.002;if(c&&!LAM.pide){LAM.pide=1;new THREE.TextureLoader().load('modelos/cerebro_volumen.png',t=>{plana(t);LAM.u.uVol.value=t;LAM.listo=true;D.pide();});new THREE.TextureLoader().load('modelos/cerebelo_volumen.png',t=>{plana(t);LAM.u.uCbv.value=t;LAM.lb=true;D.pide();});}
 x.visible=on&&LAM.listo&&!med;const A=D.E.ab,ab=A&&A.n?A:null,y=LAM.s;y.visible=!!(LAM.ls&&med||ab&&LAM.ls&&(ab.id==='medial'||ab.id==='cerebelo')&&D.E.abK>.985&&D.E.sep<.002);const z=LAM.b;z.visible=x.visible&&!!LAM.lb&&c.e===1;if(!x.visible&&!y.visible)return;if(x.visible)plano(x,c.N,c.c);if(z.visible){plano(z,c.N,c.c);z.position.addScaledVector(c.N,.00003);z.updateMatrixWorld(true);}if(y.visible)med?plano(y,c.N,c.c):plano(y,A.N,A.c[1]);y.material.clippingPlanes=y.userData.toque.clippingPlanes=null;
 if(ab)LAM.u.uAb.value.set(A.N.x,A.N.y,A.N.z,mix(A.c[0],A.c[1],D.E.abK));if(med)LAM.u.uAb.value.set(c.N.x,c.N.y,c.N.z,c.c);
 LAM.q.forEach((lr,i)=>lr.forEach((p,l)=>{const j=(l*256+i)*4,k=((l+2)*256+i)*4,d=LAM.dat;if(!p){d[j+3]=0;return;}const u=p.mats[0].userData.u;d[j]=u.uCor.value.r;d[j+1]=u.uCor.value.g;d[j+2]=u.uCor.value.b;d[j+3]=+(p.op>.5&&p.gr.position.lengthSq()<1e-8);d[k]=u.uGlK.value;d[k+1]=u.uApa.value;d[k+2]=p.n;d[k+3]=+!!(ab&&ab.corta.includes(p.id));}));LAM.u.uPal.value.needsUpdate=true;}
/* nombres que se piden en cada vista: los que esa vista enseña. t: teléfono (como mucho ocho); e: ordenador */
const NOMB={medial:{t:['cingulo_d','cal_rodilla','cal_tronco','cal_esplenio','talamo_d','puente_d','ventriculo_4','cbl_post_vermis'],e:['fro_sup_d','paracentral_d','paracentral_post_d','precuneo_d','cuneo_d','calcarino_d','lingual_d','cingulo_d','cal_rostro','cal_rodilla','cal_tronco','cal_esplenio','fornix_d','talamo_d','mesencefalo_d','puente_d','ventriculo_4','cbl_post_vermis','cbl_ant_vermis','bulbo_d']},
 profundo:{t:['caudado_d','putamen_d','claustro_d','talamo_d','amigdala_d','ventriculo_lat_d','estria_d','tracto_optico_d']},hipotalamo:{t:['hip_preoptico_d','hip_paraventricular_d','hip_ventromedial_d','hip_mamilar_medial_d','quiasma_d','hip_infundibulo','hip_adenohipofisis','hip_neurohipofisis']},
 cerebelo:{t:['cbl_sustancia_blanca_i','cbl_post_i','cbl_ant_d','cbl_post_d','cbl_pedunculo_medio_i','cbl_pedunculo_superior_i','cbl_nucleo_dentado_i','cbl_ant_vermis']},
 arterias:{t:['a_com_ant','a_acer_ant_d','a_acer_med_d','a_carotida_i','a_com_post_i','a_acer_post_d','a_basilar','a_vert_i'],e:['a_com_ant','a_acer_ant_d','a_acer_med_d','a_carotida_d','a_com_post_d','a_acer_post_d','a_cbl_sup_d','a_cbl_ai_d','a_cbl_pi_d','a_vert_d','a_basilar','a_esp','a_ram_fp_i','a_ram_t_i','a_acer_med_i','a_carotida_i','a_acer_post_i','a_vert_i']}};
/* rótulos en teléfono: en filas encima y debajo del órgano, no sobre él */
function nomTel(it,z,bot,anc){const org=!DIS.rotulos&&anc.y&&anc.y[1]>anc.y[0]?anc.y:[DIS.rotulos?z.b:z.d,z.d],y0=z.b+4,A=[],B=[],o=[...it].sort((a,b)=>a.y-b.y),lat=document.querySelector('#lat').getBoundingClientRect(),W=innerWidth;
 const n=DIS.rotulos?o.length:Math.ceil(o.length/2);o.forEach((i,k)=>(k<n?A:B).push(i));let s='';
 const pon=(q,arr)=>{q.sort((a,b)=>a.x-b.x);const m=Math.ceil(q.length/2),iz=q.slice(0,m),de=q.slice(m).reverse();if(arr){iz.reverse();de.reverse();}/* junto al órgano, el punto más lateral; los de fuera salen por el borde interior y no cruzan al vecino */
  for(const [c,l] of [[iz,0],[de,1]]){const h=c.map(i=>bot.get(i.a.p.id||i.a.n)),al=h.map(b=>b.offsetHeight+6),to=al.reduce((a,b)=>a+b,0),fin=arr&&lat.width?lat.left-6:W-6;let y=arr?Math.max(y0,Math.min(org[0]-to-10,z.d-to)):Math.min(org[1]+10,z.d-to);
   c.forEach((i,k)=>{const b=h[k],w=b.offsetWidth,X=l?fin-w:6,ju=arr?k===c.length-1:!k,cx=ju?Math.min(X+w-8,Math.max(X+8,i.x)):l?X:X+w,cy=ju?arr?y+b.offsetHeight:y:y+b.offsetHeight/2;b.style.transform=`translate(${X.toFixed(1)}px,${y.toFixed(1)}px)`;y+=al[k];s+=`<path d="M${i.x.toFixed(1)} ${i.y.toFixed(1)}L${cx.toFixed(1)} ${cy.toFixed(1)}"/><circle cx="${i.x.toFixed(1)}" cy="${i.y.toFixed(1)}" r="2.8"/>`;});}};
 pon(A,1);pon(B,0);return s;}
/* examen: derecha e izquierda son las del cuerpo, no las de la pantalla */
const TXL=(a,b)=>new URLSearchParams(location.search).get('lang')!=='en'?a:b;
const ladoEx=(p,tocar)=>{const l=/_d$/.test(p.id)?0:/_i$/.test(p.id)?1:-1;return l<0?'':`<p>${tocar?TXL('Derecha e izquierda son las del cuerpo: si lo miras de frente, su derecha queda a tu izquierda.','Right and left are those of the body: seen from the front, its right is on your left.'):l?TXL('Está en el lado izquierdo del cuerpo.','It is on the left side of the body.'):TXL('Está en el lado derecho del cuerpo.','It is on the right side of the body.')}</p>`;};
DIS.organo({id:'cerebro',cuadro:ponLamina,nomTel,ladoEx,titulo:['Cerebro','Brain'],fichas:'cerebro.json',modelos:['modelos/cerebro.glb'],get cam(){return DIS.E&&DIS.E.modo==='exa'?[0,14]:[-62,14];},cerca:.2,examenTodo:1,abrir:['Por dentro','Inside'],
prepara(D){const m=D.m,col=(g,f)=>{const n=g.attributes.position.count,c=new Float32Array(n*3);for(let i=0;i<n;i++)f(i,c,i*3);g.setAttribute('color',new THREE.BufferAttribute(c,3));};
 for(const k in m){const g=m[k];if(k.startsWith('g_')){const h=g.attributes._h;col(g,(i,c,j)=>{const x=h.getX(i);c[j]=mix(1.08,.34,x);c[j+1]=mix(1.03,.15,x);c[j+2]=mix(1,.14,x);});}}
 for(const k in m)if(/^cbl_(ant|post|nod|floc)/.test(k)){const h=m[k].attributes._h;col(m[k],(i,c,j)=>{const x=h?h.getX(i):0;c[j]=mix(1.05,.42,x);c[j+1]=mix(1.03,.26,x);c[j+2]=mix(1.02,.25,x);});}
 for(const q in FC){const s=m[q].attributes._s,f=m[q].attributes._f;col(m[q],(i,c,j)=>{c[j]=s.getX(i);c[j+1]=f.getX(i);});}
 /* recorrido de los tractos y del sistema porta: de arriba abajo */
 const baja=(k,a,b)=>{const g=m[k],P=g.attributes.position;g.computeBoundingBox();const {min,max}=g.boundingBox;col(g,(i,c,j)=>{c[j]=mix(a,b,(max.y-P.getY(i))/(max.y-min.y));c[j+1]=.5;});};
 for(const k of ['paraventriculohipofisario','supraopticohipofisario','tuberoinfundibular'])baja('hip_tracto_'+k+'_d',0,1);baja('hip_porta_red_primaria',0,.3);baja('hip_porta_venas',.3,.6);baja('hip_porta_red_secundaria',.6,1);
 /* giros: además del lóbulo, un poco en la dirección que los aleja del centro de este */for(const g in SEPL){const q=piezas.filter(p=>p.g===g&&/^g_/.test(p.m[0])&&p.id.endsWith('_d')),c=q.map(p=>{const k=m[p.m[0]];k.computeBoundingBox();return k.boundingBox.getCenter(V(0,0,0));}),o=c.reduce((a,b)=>a.add(b),V(0,0,0)).multiplyScalar(1/c.length);q.forEach((p,i)=>{const d=c[i].clone().sub(o).multiplyScalar(g==='limbico'?1.5:.5);for(const [id,s] of [[p.id,1],[p.id.slice(0,-1)+'i',-1]]){const z=piezas.find(x=>x.id===id);z.sep=[z.sep[0]+s*d.x,z.sep[1]+d.y,z.sep[2]+d.z];}});}
 /* lo de dentro, más suelto; el tronco y el cerebelo, un poco */const MAS={basales:1.35,limbico:1.5,talamo:1.5,tnuc:1.5,hipotalamo:1.5,hnuc:1.5,ventriculos:1.6,calloso:1.7,tronco:1.45,cerebelo:1.4,arterias:1.75};
 for(const p of piezas)if(MAS[p.g]&&!/^g_/.test(p.m[0]))p.sep=p.sep.map(v=>v*MAS[p.g]);
 {const [r,v]=parte(m.g_fro_orb_d,(x,y,z)=>(x/.0095)**2+((z-.0305)/.0085)**2-1+.10*Math.sin(x*900+z*500));m.g_fro_orb_d=r;m.g_fro_orb_ventana_d=v;}
 for(const p of piezas)for(const n of p.m)if(!m[n]&&n.endsWith('_i')&&m[n.slice(0,-1)+'d'])m[n]=D.espejo(m[n.slice(0,-1)+'d']);},
monta(D){D.sinNombre=p=>{const a=D.E.ab,q=!D.E.aisl&&(LAM.med?NOMB.medial:a&&!D.E.corte&&D.E.sep<.3&&NOMB[a.id]),l=q&&(TEL?q.t:q.e);return !!l&&!l.includes(LAM.med==='i'?p.id.replace(/_i$/,'_d'):p.id);};
 /* al mover el corte, la profundidad se mide con todas las piezas puestas */{const c=document.querySelector('#cor'),f=()=>{if(D.fuerza&&(D.fuerza===MF.d||D.fuerza===MF.i))D.fuerza=null;};for(const t of ['input','click']){c.addEventListener(t,f,true);/* después de que el panel haya respondido */document.body.addEventListener(t,()=>D.E.corte&&LAM.m&&medio(D));}}
D.extra=[];lamina(D);
 /* el despiece se lee de frente: al soltar «Separar», la cámara gira una vez */
 {const s=document.querySelector('#rSep');let g=0;s.addEventListener('change',()=>{if(D.E.ab||D.E.modo)return;if(D.E.sep>.3&&!g){g=1;D.vista(0,14);}else if(D.E.sep<.05&&g){g=0;D.vista(-62,14);}});}
 for(const k in HAZ){const [c,pts,r]=HAZ[k],g=new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p=>V(...p)),false,'centripetal'),160,r||.00125,12,false),n=g.attributes.position.count,q=new Float32Array(n*3);for(let i=0;i<n;i++){q[i*3]=g.attributes.uv.getX(i);q[i*3+1]=.5;}g.setAttribute('color',new THREE.BufferAttribute(q,3));const o=fibra(c),x=new THREE.Mesh(g,D.mat('nervio',o));x.f=o.u;x.frustumCulled=false;x.visible=false;D.S.add(x);D.extra.push(x);haces[k]=x;}},
colores:{t:['Colores por lóbulo','Colours by lobe'],l:[['frontal','Frontal','Frontal','#6f94d6'],['parietal','Parietal','Parietal','#d9a441'],['temporal','Temporal','Temporal','#5fae78'],['occipital','Occipital','Occipital','#c9587e'],['limbico','Límbico','Limbic','#9a76c9'],['insula','Ínsula','Insula','#3fb0b8']].map(([g,a,b,c])=>({id:'l_'+g,t:[a,b],c,p:CTX.filter(i=>piezas.find(p=>p.id===i).g===g)}))},
grupos:[{id:'frontal',t:['Lóbulo frontal','Frontal lobe']},{id:'parietal',t:['Lóbulo parietal','Parietal lobe']},{id:'temporal',t:['Lóbulo temporal','Temporal lobe']},{id:'occipital',t:['Lóbulo occipital','Occipital lobe']},{id:'insula',t:['Ínsula','Insula']},{id:'limbico',t:['Sistema límbico','Limbic system']},
 {id:'blanca',t:['Sustancia blanca','White matter']},{id:'calloso',t:['Cuerpo calloso y comisuras','Corpus callosum and commissures']},{id:'basales',t:['Núcleos de la base','Basal nuclei']},{id:'talamo',t:['Tálamo y epitálamo','Thalamus and epithalamus']},{id:'tnuc',t:['Núcleos del tálamo','Nuclei of the thalamus'],oculto:1},
 {id:'hipotalamo',t:['Hipotálamo e hipófisis','Hypothalamus and pituitary']},{id:'hnuc',t:['Núcleos del hipotálamo','Nuclei of the hypothalamus'],oculto:1},{id:'ventriculos',t:['Ventrículos','Ventricles']},{id:'tronco',t:['Tronco del encéfalo','Brainstem']},{id:'cerebelo',t:['Cerebelo','Cerebellum']},{id:'arterias',t:['Arterias','Arteries'],oculto:1},{id:'apoyo',t:['',''],interno:1,oculto:1}],
/* al encender los núcleos, lo que los envuelve se vuelve transparente */
alMostrar(D,g){for(const i of g==='tnuc'?L('talamo'):g==='hnuc'?HIP:[])D.p[i].fan=true;},
piezas,
conjuntos:[...[['frontal','Lóbulo frontal','Frontal lobe'],['parietal','Lóbulo parietal','Parietal lobe'],['temporal','Lóbulo temporal','Temporal lobe'],['occipital','Lóbulo occipital','Occipital lobe']].map(([g,a,b])=>({id:'l_'+g,g,t:[a,b],p:de(g)})),{id:'l_limbico',g:'limbico',t:['Lóbulo límbico (corteza)','Limbic lobe (cortex)'],p:L('cingulo','parahipocampal')},{id:'l_insula',g:'insula',t:['Las dos ínsulas','Both insulae'],p:L('insula')},
 {id:'calloso',g:'calloso',t:['Cuerpo calloso entero','Whole corpus callosum'],p:CAL},{id:'cbl_lob_ant',g:'cerebelo',t:['Lóbulo anterior del cerebelo','Anterior lobe of the cerebellum'],p:L('cbl_ant','cbl_ant_vermis')},{id:'cbl_lob_post',g:'cerebelo',t:['Lóbulo posterior del cerebelo','Posterior lobe of the cerebellum'],p:L('cbl_post','cbl_post_vermis')},{id:'cbl_fn',g:'cerebelo',t:['Lóbulo floculonodular','Flocculonodular lobe'],p:L('cbl_floculo','cbl_nodulo')},
 {id:'mesen',g:'tronco',t:['Mesencéfalo','Midbrain'],p:L('mesencefalo')},{id:'puente',g:'tronco',t:['Puente','Pons'],p:L('puente')},{id:'bulbo',g:'tronco',t:['Bulbo raquídeo','Medulla oblongata'],p:L('bulbo')},{id:'quiasma',g:'hipotalamo',t:['Quiasma óptico','Optic chiasm'],p:L('quiasma')},{id:'hipofisis',g:'hipotalamo',t:['Hipófisis entera','Whole pituitary gland'],p:PIT.slice(1)}],
aberturas:[
 {id:'medial',t:['Cara medial','Medial side'],n:[-1,0,0],c:[.03,-.0004],corta:[...CAL,'cbl_sustancia_blanca_d','cbl_ant_d','cbl_post_d','com_ant','com_post','com_fornix','septum','nsept','habenula','pineal','ventriculo_4','acueducto',...PIT,'cbl_ant_vermis','cbl_post_vermis','cbl_nodulo'],quita:[...izq(TODAS),'ventriculo_3','septum'],cam:[84,6]},
 {id:'profundo',t:['Profundo','Deep'],corta:[],quita:[...CTX,...WM,...CAL,...CBL,...VEN.filter(i=>i!=='ventriculo_lat_d'),...L('puente','bulbo','piramide','oliva'),'septum'],cam:[-58,24],marco:[...(TEL?['ventriculo_lat_d']:[]),...L('caudado','putamen','hipocampo','talamo'),...L('mesencefalo')],hol:1.25},
 {id:'hipotalamo',t:['Hipotálamo','Hypothalamus'],n:[-1,0,0],c:[.03,0],corta:[...PIT,'com_ant'],muestra:der(HN_),fan:['hip_region_d'],quita:[...izq(TODAS),...CTX,...WM,...CAL,...CBL,...VEN,...BAS,...der(LIMP),'septum','nsept','estria_med_d',...TRO,'talamo_d','habenula','pineal','cgl_d','cgm_d','com_post','com_fornix','tracto_optico_d'],cam:[78,2],marco:[...der(HN_),...PIT],hol:TEL?1.7:1.35},
 {id:'cerebelo',t:['Cerebelo','Cerebellum'],n:[0,-1,0],c:[1.63,1.5825],corta:['cbl_ant_i','cbl_post_i','cbl_sustancia_blanca_i'],quita:[...CTX,...WM,...CAL,...BAS,...LIMP,...TAL,...HIP,...OPT,...PIT,'com_ant','com_post','com_fornix',...L('ventriculo_lat'),'ventriculo_3'],cam:[160,44],marco:[...L('cbl_post','cbl_ant'),...L('mesencefalo','bulbo')],hol:1.15},
 {id:'arterias',t:['Arterias','Arteries'],corta:[],muestra:AR_,quita:PIT,cam:[-14,-62]}],
funciona:[
 {id:'mano',t:['Mover la mano','Hand'],dur:20,nota:['Recorrido esquemático.','Schematic course.'],
  entra(D){D.abre(null);D.fuerza=solo({...todo(L('hem'),.09),...todo(lado('d','precentral'),1),...todo(lado('d','talamo','putamen','palido'),.6),...todo(L('mesencefalo','puente','bulbo'),.24),...todo(L('piramide'),.6)});haces.mano.visible=true;},sale:apaga,
  cada(D,k){const K=[0,.25,.5,.75,1],A=[-.1,.14,.42,.8,1.05];let i=0;while(i<3&&k>K[i+1])i++;haces.mano.f.uA.value=mix(A[i],A[i+1],(k-K[i])/.25);D.luz('precentral_d',.35*(1-ss(.18,.3,k)),'#ffc24a');},
  pasos:[
   {k:[0,.25],cam:[-52,24],marco:L('hem'),hol:.94,t:['Sale de la corteza motora','It leaves the motor cortex'],x:['La orden nace en el giro precentral. La mano y la cabeza ocupan en él una zona muy grande.','The command starts in the precentral gyrus. The hand and the head take up a very large area of it.'],c:PR+'456-457',rot:[{id:'r1',t:['Giro precentral derecho','Right precentral gyrus'],v:V(-.043,1.677,-.003)}]},
   {k:[.25,.5],cam:[-24,10],marco:L('hem'),hol:.94,t:['Baja por la cápsula interna','It runs down the internal capsule'],x:['Las fibras se juntan en abanico y pasan sobre todo por el brazo posterior, entre el tálamo y el núcleo lenticular.','The fibres converge like a fan and pass mainly through the posterior limb, between the thalamus and the lentiform nucleus.'],c:PR+'433-434, 457',rot:[{id:'r2',t:['Cápsula interna','Internal capsule'],v:V(-.0155,1.638,-.0043)}]},
   {k:[.5,.75],cam:[-10,0],marco:L('mesencefalo','puente','bulbo'),hol:1.3,t:['Cruza en las pirámides','It crosses in the pyramids'],x:['En la parte baja del bulbo, cerca del 80 % de las fibras pasa al otro lado: es la decusación piramidal.','In the lower medulla, about 80% of the fibres pass to the other side: this is the pyramidal decussation.'],c:PR+'365, 409, 456',rot:[{id:'r3',t:['Decusación piramidal','Pyramidal decussation'],v:V(-.0004,1.5511,-.0242)}]},
   {k:[.75,1],cam:[-14,4],marco:[...L('hem'),...L('bulbo')],t:['Llega a la médula del lado contrario','It reaches the opposite side of the spinal cord'],x:['Sigue por el cordón lateral de la médula. Por eso el hemisferio derecho mueve la mano izquierda.','It continues in the lateral column of the spinal cord. That is why the right hemisphere moves the left hand.'],c:PR+'409',rot:[{id:'r4',t:['Hacia la mano izquierda','Towards the left hand'],v:V(.004,1.5395,-.029)}]}]},
 {id:'cerebelo',t:['Cerebelo','Cerebellum'],dur:22,nota:['Recorridos esquemáticos.','Schematic courses.'],
  entra(D){D.abre(null);D.fuerza=solo({...todo(L('hem'),.08),...todo([...L('cbl_ant','cbl_post','cbl_floculo'),'cbl_ant_vermis','cbl_post_vermis'],.2),...todo(L('mesencefalo','puente','bulbo'),.2),...todo(L('cbl_nucleo_dentado'),1),...todo(lado('d','precentral'),.55),t_vl_d:1});},sale:apaga,
  cada(D,k){haces.ord.visible=k<.75;haces.pos.visible=k>=.25&&k<.75;haces.cor.visible=k>=.5;pul(haces.ord.f,k,.02,.24);if(k>.25&&k<.5)pul(haces.pos.f,k,.26,.48);if(k>.5){haces.ord.f.uA.value=haces.pos.f.uA.value=-1;}pul(haces.cor.f,k,.53,.74);if(k>.75)haces.cor.f.uA.value=-1;D.luz('cbl_nucleo_dentado_i',.4*ss(.46,.54,k)*(1-ss(.62,.72,k)),'#ffb040');D.luz('t_vl_d',.5*ss(.6,.66,k)*(1-ss(.72,.76,k)),'#ffb040');D.luz('precentral_d',.35*ss(.7,.74,k)*(1-ss(.76,.8,k)),'#ffb040');const f=ss(.76,.8,k);D.luz('cbl_post_i',.5*f,'#ff5a4a');D.fuerza.cbl_post_i=k>.76?.7:.2;},
  pasos:[
   {k:[0,.25],cam:[-40,14],marco:L('hem'),hol:.94,t:['Recibe la orden','It receives the command'],x:['La corteza avisa al cerebelo. Las fibras hacen sinapsis en los núcleos del puente y cruzan al hemisferio cerebeloso del lado contrario.','The cortex informs the cerebellum. The fibres synapse in the pontine nuclei and cross to the opposite cerebellar hemisphere.'],c:PR+'371',rot:[{id:'c1',t:['Orden de la corteza','Command from the cortex'],v:V(-.0240,1.6600,.0375)}]},
   {k:[.25,.5],cam:[130,8],marco:[...L('cbl_post','mesencefalo','bulbo')],hol:1.4,t:['Recibe la posición del cuerpo','It receives the position of the body'],x:['Los husos musculares y los órganos tendinosos informan de cómo están los músculos. La señal llega, por el pedúnculo inferior, al cerebelo del mismo lado del cuerpo.','Muscle spindles and tendon organs report the state of the muscles. The signal travels, through the inferior peduncle, to the cerebellum on the same side of the body.'],c:PR+'371',rot:[{id:'c2',t:['Posición del cuerpo','Position of the body'],v:V(.0083,1.5605,-.0261)}]},
   {k:[.5,.75],cam:[-34,16],marco:L('hem'),hol:.94,t:['Devuelve la corrección','It sends back the correction'],x:['Del núcleo dentado sale por el pedúnculo superior, cruza, pasa por el núcleo ventral lateral del tálamo y llega a la corteza motora.','From the dentate nucleus it leaves through the superior peduncle, crosses, passes through the ventral lateral nucleus of the thalamus and reaches the motor cortex.'],c:PR+'345-346, 371',rot:[{id:'c3',t:['Núcleo dentado','Dentate nucleus'],v:V(.0094,1.585,-.0318)},{id:'c4',t:['Núcleo ventral lateral','Ventral lateral nucleus'],v:V(-.0115,1.63,-.0055)}]},
   {k:[.75,1],cam:[150,12],marco:[...L('cbl_post','mesencefalo','bulbo')],hol:1.3,t:['Si se daña, falla su mismo lado','If damaged, its own side fails'],x:['El movimiento pierde la medida, se pasa del blanco y tiembla al acercarse a él. Aparece en el mismo lado que la lesión.','Movement loses its measure, overshoots the target and shakes on approaching it. It appears on the same side as the lesion.'],c:PR+'371-372',rot:[{id:'c5',t:['Hemisferio cerebeloso izquierdo','Left cerebellar hemisphere'],v:V(.036,1.585,-.058)}]}]},
 {id:'calloso',t:['Cuerpo calloso','Corpus callosum'],dur:20,nota:['Fibras esquemáticas, no es tractografía.','Schematic fibres, not tractography.'],
  entra(D){D.abre(null);D.fuerza=solo({...todo(L('hem'),.06),...todo(CAL,.2),...todo(['q1','q2','q3','q4'],1)});},sale:apaga,
  cada(D,k){const c=k>=.75,s=(k*20)%2.6/2.6;for(const q of ['q1','q2','q3','q4']){const u=FB[q].u,on=k<.25||c||k<.5&&(q==='q2'||q==='q1')||k>=.5&&q==='q4';let x=mix(-.15,1.2,s);if(c)x=Math.min(x,.42);u.uA.value=on&&!(c&&s>.9)?x:-1;u.uB.value=on&&k<.25?mix(1.2,-.15,(s+.5)%1):-1;u.uCo.value=.0035*ss(.75,.79,k);u.uBa.value=on?.2:.06;}},
  pasos:[
   {k:[0,.25],cam:[-38,38],marco:L('hem'),hol:.94,t:['Une zonas iguales','It joins matching areas'],x:['Es la mayor vía entre los dos hemisferios. Cada fibra comunica una zona de la corteza con la misma zona del otro lado.','It is the largest pathway between the two hemispheres. Each fibre links an area of the cortex with the same area on the other side.'],c:PR+'334-335'},
   {k:[.25,.5],cam:[-24,40],marco:L('hem'),hol:.94,t:['Por delante, los lóbulos frontales','At the front, the frontal lobes'],x:['Las fibras de la rodilla se curvan hacia delante y forman el fórceps menor.','The fibres of the genu curve forwards and form the forceps minor.'],c:PR+'335, 540',rot:[{id:'q2r',t:['Rodilla','Genu'],v:V(0,1.644,.036)}]},
   {k:[.5,.75],cam:[-150,40],marco:L('hem'),hol:.94,t:['Por detrás, los occipitales','At the back, the occipital lobes'],x:['Las fibras del esplenio se curvan hacia atrás y forman el fórceps mayor.','The fibres of the splenium curve backwards and form the forceps major.'],c:PR+'335, 540',rot:[{id:'q4r',t:['Esplenio','Splenium'],v:V(0,1.64,-.043)}]},
   {k:[.75,1],cam:[-38,46],marco:L('hem'),hol:.94,t:['Si se corta, la señal no pasa','If it is cut, the signal does not cross'],x:['Cada hemisferio se queda con lo suyo. Lo que ve el derecho no llega a las áreas del lenguaje del izquierdo y la persona no puede nombrarlo.','Each hemisphere keeps its own information. What the right one sees does not reach the language areas of the left one, and the person cannot name it.'],c:PR+'496'}]},
 {id:'neuro',t:['Neurohipófisis','Neurohypophysis'],dur:16,nota:['Haces esquemáticos.','Schematic tracts.'],
  entra(D){D.abre(null);D.fuerza=solo({...todo(L('hip_region'),.16),...todo(L('hip_paraventricular','hip_supraoptico'),1),...todo(L('hip_tracto_paraventriculohipofisario','hip_tracto_supraopticohipofisario'),1),hip_infundibulo:.22,hip_neurohipofisis:.5,hip_adenohipofisis:.22,hip_porcion_intermedia:.2,...todo(L('quiasma'),.6)});},sale:apaga,
  cada(D,k){const x=k<.33?-1:mix(-.1,1.1,((k-.33)*4.5)%1);FB.paraventriculohipofisario.u.uA.value=FB.supraopticohipofisario.u.uA.value=x;const f=.5*(1-ss(.3,.42,k))*(.6+.4*Math.sin(k*70));for(const i of L('hip_paraventricular','hip_supraoptico'))D.luz(i,f,'#b8ff8a');D.luz('hip_neurohipofisis',.55*ss(.66,.78,k),'#b8ff8a');},
  pasos:[
   {k:[0,.33],cam:[58,4],marco:[...HN_,...PIT],hol:1.15,t:['Se fabrican en el hipotálamo','They are made in the hypothalamus'],x:['El núcleo paraventricular produce oxitocina y el supraóptico, hormona antidiurética (vasopresina).','The paraventricular nucleus makes oxytocin and the supraoptic nucleus makes antidiuretic hormone (vasopressin).'],c:PR+'350',rot:[{id:'n1',t:['Paraventricular: oxitocina','Paraventricular: oxytocin'],b:'hip_paraventricular_i'},{id:'n2',t:['Supraóptico: antidiurética','Supraoptic: antidiuretic'],b:'hip_supraoptico_i'}]},
   {k:[.33,.66],cam:[64,2],marco:[...HN_,...PIT],hol:1.15,t:['Bajan dentro de los axones','They travel down inside the axons'],x:['Van empaquetadas en vesículas por el infundíbulo, sin pasar a la sangre.','They travel packed in vesicles through the infundibulum, without entering the blood.'],c:PR+'350',rot:[{id:'n3',t:['Infundíbulo','Infundibulum'],b:'hip_infundibulo'}]},
   {k:[.66,1],cam:[84,0],marco:PIT,hol:1.7,t:['Se liberan en el lóbulo posterior','They are released in the posterior lobe'],x:['La neurohipófisis no fabrica hormonas: las guarda en los axones y las suelta a la sangre cuando hacen falta.','The neurohypophysis does not make hormones: it keeps them in the axons and releases them into the blood when needed.'],c:PR+'350',rot:[{id:'n4',t:['Neurohipófisis','Neurohypophysis'],b:'hip_neurohipofisis'}]}]},
 {id:'adeno',t:['Adenohipófisis','Adenohypophysis'],dur:18,nota:['Red de vasos esquemática.','Schematic vessel network.'],
  entra(D){D.abre(null);D.fuerza=solo({...todo(L('hip_region'),.16),...todo(L('hip_dorsomedial','hip_ventromedial','hip_arqueado'),1),...todo(L('hip_tracto_tuberoinfundibular','hip_arteria_hipofisaria_superior'),1),hip_porta_red_primaria:1,hip_porta_venas:1,hip_porta_red_secundaria:1,hip_infundibulo:.2,hip_neurohipofisis:.22,hip_adenohipofisis:.24,...todo(L('quiasma'),.5)});},sale:apaga,
  cada(D,k){const c=x=>x%1;FB.tuberoinfundibular.u.uA.value=k<.33?mix(-.1,1.1,c(k*6)):-1;FB.porta.u.uA.value=k<.33?-1:k<.66?mix(-.05,.75,c((k-.33)*4.5)):mix(.5,1.1,c((k-.66)*4.5));const f=.4*(1-ss(.3,.4,k));for(const i of L('hip_dorsomedial','hip_ventromedial','hip_arqueado'))D.luz(i,f,'#a8ccff');D.luz('hip_adenohipofisis',.5*ss(.68,.8,k),'#ffb48a');},
  pasos:[
   {k:[0,.33],cam:[58,4],marco:[...HN_,...PIT],hol:1.15,t:['El hipotálamo da la orden','The hypothalamus gives the order'],x:['Neuronas de sus núcleos sueltan hormonas reguladoras en una red de capilares del infundíbulo, que viene de la arteria hipofisaria superior.','Neurons in its nuclei release regulatory hormones into a capillary network in the infundibulum, fed by the superior hypophysial artery.'],c:PR+'351',rot:[{id:'a1',t:['Tracto tuberoinfundibular','Tuberoinfundibular tract'],b:'hip_tracto_tuberoinfundibular_i'},{id:'a2',t:['Primera red de capilares','First capillary network'],b:'hip_porta_red_primaria'}]},
   {k:[.33,.66],cam:[40,2],marco:[...PIT,...L('hip_arqueado')],hol:1.3,t:['Viaja por la sangre','It travels in the blood'],x:['Unas venas pequeñas llevan esas hormonas a una segunda red en el lóbulo anterior: es la circulación portal hipofisaria.','Small veins carry these hormones to a second network in the anterior lobe: this is the hypophysial portal circulation.'],c:PR+'351',rot:[{id:'a3',t:['Venas porta','Portal veins'],b:'hip_porta_venas'}]},
   {k:[.66,1],cam:[30,2],marco:PIT,hol:1.6,t:['El lóbulo anterior responde','The anterior lobe responds'],x:['Las hormonas liberadoras (liberinas) estimulan y las inhibidoras (estatinas) frenan la salida de sus hormonas, como la del crecimiento, la prolactina, la TSH y la ACTH.','Releasing hormones stimulate and inhibiting hormones slow the output of its hormones, such as growth hormone, prolactin, TSH and ACTH.'],c:PR+'351',rot:[{id:'a4',t:['Adenohipófisis','Adenohypophysis'],b:'hip_adenohipofisis'}]}]}],
enlaces:[{t:['Sinapsis','Synapse'],msg:{a:'sinapsis'}},{t:['Neurona','Neuron'],msg:{a:'neurona'}},{t:['Círculo de Willis','Circle of Willis'],msg:{a:'willis'}},{t:['Cuerpo calloso y clínica','Corpus callosum in the clinic'],msg:{a:'calloso'}},{t:['Vías nerviosas','Nerve pathways'],msg:{a:'vias'}},{t:['Cortes del encéfalo','Brain sections'],msg:{a:'encefalo'}}]});
/* rótulos «b»: el punto de la pieza más cercano a su centro (se fija al montar) */
const m0=DIS.O.monta;DIS.O.monta=D=>{m0(D);for(const f of DIS.O.funciona)for(const q of f.pasos)for(const x of q.rot||[])if(x.b){const c=D.p[x.b].caja.getCenter(V(0,0,0)),P=D.p[x.b].ms[0].geometry.attributes.position,q=V(0,0,0);let m=1e9;for(let i=0;i<P.count;i++){q.fromBufferAttribute(P,i);const d=q.distanceToSquared(c);if(d<m){m=d;x.v=q.clone();}}}};
})();
