/* ◆ polígono de Willis y territorios arteriales (B11.9) */
/* ───── Polígono de Willis y territorios de las arterias cerebrales (data/willis.glb rehace n2314–n2316 para cerrar el círculo; tools/willis).
   Los territorios no tienen mallas propias: se pintan por vértice sobre los giros, los núcleos, el tronco y el cerebelo con una tabla pieza → arteria
   (PRO p. 378) y, en los giros que la arteria parte (precentral, poscentral…), con un límite sencillo por distancia a la línea media. En los cortes (3D con
   `sectLocal` + tapa, y ventana 2D calculada de las mismas mallas) la sustancia blanca va en crema, igual en los dos (no se reparte por territorio),
   y el reparto del córtex y los núcleos es didáctico. Citas: PRO = Prometheus (p. impresa), SNE = Snell (pág. PDF). Todo el contenido clínico: pendiente de revisión profesional;
   «[sin confirmar]» = sin cita en los libros consultados. ───── */
var WIL={on:false,p:null,ter:false,cut:'',cutv:null,occ:null,lado:'der',saved:null,lab:[],cv:null,fl:0,flT:0,flS:-1,T:{},init:false,lens:null};
const WT=(es,en)=>LANG==='es'?es:en;
const WIL_GC='#6b7280';/* territorio sin riego (arteria ocluida) */
/* código de territorio → [color, nombre es, nombre en] */
const WIL_COD={A:['#f472b6','Cerebral anterior','Anterior cerebral'],M:['#22c55e','Cerebral media (cortical)','Middle cerebral (cortical)'],L:['#15803d','Cerebral media (lenticuloestriadas)','Middle cerebral (lenticulostriate)'],
 P:['#3b82f6','Cerebral posterior','Posterior cerebral'],C:['#eab308','Coroidea anterior (sin malla)','Anterior choroidal (not modelled)'],S:['#06b6d4','Cerebelosa superior (SCA)','Superior cerebellar (SCA)'],
 I:['#a855f7','Cerebelosa anteroinferior (AICA)','Anterior inferior cerebellar (AICA)'],X:['#f97316','Cerebelosa posteroinferior (PICA)','Posterior inferior cerebellar (PICA)'],
 B:['#a3e635','Basilar (pontinas)','Basilar (pontine)'],V:['#d4a574','Vertebral y espinal anterior','Vertebral and anterior spinal']};
/* arterias sin territorio propio en la leyenda: colores únicos (la carótida ya no comparte el ámbar de la coroidea anterior) */
const WIL_COA=[['#ffffff','Carótida interna','Internal carotid'],['#ef4444','Basilar (tronco)','Basilar (trunk)'],['#f0abfc','Comunicante anterior','Anterior communicating'],['#818cf8','Comunicante posterior','Posterior communicating']];
const WIL_CK=Object.keys(WIL_COD);
/* regla de cada pieza (id del lado izquierdo o sin lado; el derecho se busca por nombre). 'A' = todo A; 'A|M x16' = A donde |x| < 24 mm (junto a la fisura), M el resto;
   'M|P z-82' = M por delante de z = −82 mm, P por detrás. Límites didácticos aproximados [sin confirmar]. Giros y surcos: PRO p. 378 (A: polo frontal y borde de la fisura interhemisférica; M: superficie lateral;
   P: polo occipital y partes inferiores del temporal). Núcleos: PRO p. 379 (lenticuloestriadas de la ACM; centrales posteromediales de la ACP al tálamo). Tronco y cerebelo: PRO pp. 380–381 (el reparto por lóbulo es didáctico [sin confirmar]). */
const WIL_R={n2904:'M',n2905:'P',n2906:'A|M x16',n2907:'P',n2908:'A',n2909:'A',n2910:'M',n2911:'P',n2912:'M',n2913:'M',n2914:'M',n2915:'M',n2916:'A|M x17',n2917:'A',n2918:'A',n2919:'A',n2920:'M',n2921:'M',n2922:'M',
 n2923:'A|M x17',n2924:'A|M x16',n2925:'A|M x18',n2926:'A|M x18',n2927:'A',n2928:'A|M x17',n2929:'M',n2930:'A',n2931:'M',n2932:'A|M x16',n2933:'M',n2934:'M',n2935:'A|M x16',n2936:'A|M x16',n2937:'A',n2938:'A|M x12',n2939:'M',
 n2940:'P',n2941:'P',n2942:'M|P z-82',n2943:'P',n2944:'P',n2945:'P',n2946:'P',n2947:'M|P z-82',n2948:'M',n2949:'M',n2950:'M',n2951:'P',n2952:'P',n2953:'P',n2954:'P',n2955:'M',n2956:'M',n2957:'P',n2958:'M',
 n2959:'A',n2960:'A',n2961:'A',n2962:'A',n2987:'M',n2988:'M',n2989:'P',n2990:'M',
 n2969:'L',n2971:'L',n2973:'L',n2975:'L',n2995:'P',n2964:'P',n2966:'C',n2976:'A|P z-33',
 n3025:'P',n3035:'B',n3038:'V',n3039:'V',n3041:'V',
 n3290:'S',n3293:'X',n3294:'S',n3295:'S',n3297:'S',n3298:'I',n3301:'X',n3302:'X',n3304:'I',n3308:'X',n3309:'S',n3291:'X',n3292:'X',n3296:'X',n3299:'X',n3300:'S',n3303:'X',n3305:'S',n3306:'S',n3307:'S'};
const WIL_WM=['n2983','n3369'];/* sustancia blanca: color neutro en el corte 3D; el reparto está en la ventana 2D */
/* arterias del polígono y sus ramas: grupo → piezas por lado (der = x < 0). */
const WIL_G={
 ICA:{c:'#ffffff',der:['n2312'],izq:['n2313']},
 ACA:{c:WIL_COD.A[0],der:['n2715','n2270','n2271','n2274','n2276'],izq:['n2717','n2272','n2273','n2275','n2277']},
 ACOA:{c:'#f0abfc',der:['n2314'],izq:[]},
 M1:{c:WIL_COD.M[0],der:['n2309'],izq:['n2311']},
 LENT:{c:WIL_COD.L[0],der:['n2278','n2279'],izq:['n2280','n2281']},
 M2:{c:'#4ade80',der:['n2282','n2284','n2285','n2286','n2287','n2288','n2294','n2295','n2296','n2297','n2298','n2299','n2300','n2308'],izq:['n2283','n2289','n2290','n2291','n2292','n2293','n2301','n2302','n2303','n2304','n2305','n2306','n2307','n2310']},
 PCOA:{c:'#818cf8',der:['n2315'],izq:['n2316']},
 ACP:{c:WIL_COD.P[0],der:['n2329','n2330','n2325','n2327'],izq:['n2331','n2332','n2326','n2328']},
 BAS:{c:'#ef4444',der:['n2333'],izq:[]},
 VERT:{c:WIL_COD.V[0],der:['n2336'],izq:['n2338']},
 ESP:{c:'#e0b98a',der:['n2317'],izq:['n2318']},
 PICA:{c:WIL_COD.X[0],der:['n2337'],izq:['n2339']},
 AICA:{c:WIL_COD.I[0],der:['n2319'],izq:['n2320']},
 SCA:{c:WIL_COD.S[0],der:['n2334'],izq:['n2335']},
 PONT:{c:WIL_COD.B[0],der:['n2321','n2322'],izq:['n2323','n2324']}};
const WIL_GK=Object.keys(WIL_G);
const WIL_PRI=new Set(['n2282','n2283','n2715','n2717','n2329','n2331']);/* ramas que se ocultan en las vistas basal y de detalle: distales de la cerebral media, anterior y posterior, lenticuloestriadas, pontinas y espinales */
const WIL_NODET=new Set([...WIL_G.VERT.der,...WIL_G.VERT.izq,...WIL_G.PICA.der,...WIL_G.PICA.izq,...WIL_G.AICA.der,...WIL_G.AICA.izq,...WIL_G.SCA.der,...WIL_G.SCA.izq]);/* además, en la vista de detalle */
const WIL_ART=WIL_GK.flatMap(k=>[...WIL_G[k].der,...WIL_G[k].izq]);
const WIL_DIST=new Set([...WIL_G.M2.der,...WIL_G.M2.izq,...WIL_G.ACA.der,...WIL_G.ACA.izq,...WIL_G.ACP.der,...WIL_G.ACP.izq,...WIL_G.LENT.der,...WIL_G.LENT.izq,...WIL_G.PONT.der,...WIL_G.PONT.izq,...WIL_G.ESP.der,...WIL_G.ESP.izq].filter(id=>!WIL_PRI.has(id)));
const WIL_ID2G={};for(const k of WIL_GK)for(const l of ['der','izq'])for(const id of WIL_G[k][l])WIL_ID2G[id]=[k,l];
/* oclusión: clave → [nombre es, en, grupos de arterias que se apagan, códigos de territorio que se apagan, con lado?: 'ip' mismo lado, 'bi' ambos, texto clínico] */
const WIL_OC={
 ICA:['Carótida int.','Internal carotid',['ICA','ACA','M1','LENT','M2'],['A','M','L','C'],'ip','ICA'],
 ACA:['Cerebral anterior','Anterior cerebral',['ACA'],['A'],'ip','ACA'],
 M1:['Cerebral media, M1 (proximal)','Middle cerebral, M1 (proximal)',['M1','LENT','M2'],['M','L'],'ip','ACM'],
 M2:['Cerebral media, M2 y ramas (distal)','Middle cerebral, M2 and branches (distal)',['M2'],['M'],'ip','ACM2'],
 LENT:['Lenticuloestriadas','Lenticulostriate',['LENT'],['L'],'ip','LENT'],
 ACP:['Cerebral posterior','Posterior cerebral',['ACP'],['P'],'ip','ACP'],
 BAS:['Basilar','Basilar',['BAS','PONT','ACP','SCA','AICA'],['P','S','I','B'],'bi','BAS'],
 VERT:['Vertebral','Vertebral',['VERT','PICA','ESP'],['V','X'],'ip','VERT'],
 PICA:['Cerebelosa posteroinferior (PICA)','Posterior inferior cerebellar (PICA)',['PICA'],['X'],'ip','PICA'],
 AICA:['Cerebelosa anteroinferior (AICA)','Anterior inferior cerebellar (AICA)',['AICA'],['I'],'ip','AICA'],
 SCA:['Cerebelosa superior (SCA)','Superior cerebellar (SCA)',['SCA'],['S'],'ip','SCA']};
const WIL_OCK=Object.keys(WIL_OC);
/* arteria clicada → clave de oclusión */
const WIL_G2O={ICA:'ICA',ACA:'ACA',M1:'M1',LENT:'LENT',M2:'M2',ACP:'ACP',BAS:'BAS',VERT:'VERT',PICA:'PICA',AICA:'AICA',SCA:'SCA',ESP:'VERT',PONT:'BAS'};
/* texto por arteria: [nombre es, en, territorio es, en, clínica es, en, cita] */
const WIL_TX={
 ICA:['Arteria carótida interna','Internal carotid artery',
  'Territorio carotídeo: estructuras de las fosas craneales anterior y media (PRO p. 374). Da la cerebral anterior, la cerebral media, la comunicante posterior y la coroidea anterior (PRO pp. 374–375, 379).',
  'Carotid territory: structures of the anterior and middle cranial fossae (PRO p. 374). It gives the anterior and middle cerebral arteries, the posterior communicating and the anterior choroidal arteries (PRO pp. 374–375, 379).',
  'El 90 % de las isquemias cerebrales afectan a su territorio (PRO p. 392). Arteriosclerosis grave en el cuello: ceguera del ojo del mismo lado y parálisis motora o pérdida sensitiva del lado opuesto, por la cerebral media (SNE pág. PDF 1187). La oftálmica no está modelada.',
  '90 % of cerebral ischaemias affect its territory (PRO p. 392). Severe atherosclerosis in the neck: blindness of the eye on the same side and motor paralysis or sensory loss on the opposite side, through the middle cerebral artery (SNE PDF p. 1187). The ophthalmic artery is not modelled.',
  'PRO pp. 374–375, 379, 392; SNE pág. PDF 1187'],
 ACA:['Arteria cerebral anterior (A1–A2)','Anterior cerebral artery (A1–A2)',
  'Irriga el polo frontal y las áreas corticales próximas al borde de la fisura interhemisférica (PRO p. 378). A1 es el segmento antes de la comunicante anterior y A2 el que sigue (PRO p. 376); en el modelo, una pieza por lado más la pericallosa y la callosomarginal.',
  'It supplies the frontal pole and the cortical areas next to the edge of the interhemispheric fissure (PRO p. 378). A1 is the segment before the anterior communicating artery and A2 the one after it (PRO p. 376); in the model, one piece per side plus the pericallosal and callosomarginal arteries.',
  'Paresia (senso)motora marcada de la pierna contralateral con trastorno de la sensibilidad, e incontinencia urinaria por el centro vesical cortical (PRO p. 393).',
  'Marked (sensori)motor paresis of the contralateral leg with sensory disturbance, and urinary incontinence from the cortical bladder centre (PRO p. 393).',
  'PRO pp. 376, 378, 393'],
 ACOA:['Arteria comunicante anterior','Anterior communicating artery',
  'Une las dos cerebrales anteriores y cierra el círculo por delante (PRO p. 375).',
  'It joins the two anterior cerebral arteries and closes the circle in front (PRO p. 375).',
  'Es el sitio más frecuente de los aneurismas del círculo (30–35 %; carótida interna, comunicante posterior y cerebral media unos 20 % cada una). Su rotura produce hemorragia subaracnoidea (PRO p. 391; SNE pág. PDF 1126).',
  'It is the commonest site of aneurysms of the circle (30–35 %; internal carotid, posterior communicating and middle cerebral about 20 % each). Rupture causes subarachnoid haemorrhage (PRO p. 391; SNE PDF p. 1126).',
  'PRO pp. 375, 391; SNE pág. PDF 1126'],
 M1:['Arteria cerebral media, M1','Middle cerebral artery, M1',
  'M1 es la porción esfenoidal, el primer segmento de la arteria, horizontal (PRO p. 376). De ella salen las Aa. centrales anterolaterales (lenticuloestriadas) hacia los ganglios basales y la cápsula interna (PRO p. 379). Después sus ramas suben desde la ínsula hacia el córtex y riegan la mayor parte de la superficie lateral (PRO p. 378), con toda el área motora salvo la del miembro inferior (SNE pág. PDF 1187).',
  'M1 is the sphenoidal part, the first, horizontal segment of the artery (PRO p. 376). It gives off the anterolateral central arteries (lenticulostriate) to the basal ganglia and internal capsule (PRO p. 379). Its branches then climb from the insula to the cortex and supply most of the lateral surface (PRO p. 378), including the whole motor area except the lower limb (SNE PDF p. 1187).',
  'Semiparálisis contralateral de predominio braquiofacial; si está afectado el hemisferio dominante, afasia motora (PRO p. 393). Pérdida motora o sensitiva del lado opuesto (SNE pág. PDF 1187). El infarto de este territorio es el más frecuente (PRO pp. 392–393); una oclusión proximal produce un infarto mucho más extenso que una distal (PRO p. 393).',
  'Contralateral hemiparesis predominantly of face and arm; if the dominant hemisphere is affected, motor aphasia (PRO p. 393). Motor or sensory loss on the opposite side (SNE PDF p. 1187). Infarction of this territory is the commonest (PRO pp. 392–393); a proximal occlusion causes a much larger infarct than a distal one (PRO p. 393).',
  'PRO pp. 376, 378–379, 392–393; SNE pág. PDF 1187'],
 M2:['Arteria cerebral media, M2 y ramas','Middle cerebral artery, M2 and branches',
  'M2 es el segmento en la ínsula (PRO p. 376); de ahí suben las ramas al córtex (PRO p. 378). Las ramas temporales, parietales y las de los surcos central, precentral y poscentral están en el catálogo (Z-Anatomy).',
  'M2 is the segment in the insula (PRO p. 376); the branches climb from it to the cortex (PRO p. 378). The temporal, parietal and central, precentral and postcentral sulcus branches are in the catalogue (Z-Anatomy).',
  'Una oclusión distal respeta las lenticuloestriadas (nacen en M1, PRO p. 379): se pierde el córtex lateral pero no los ganglios basales. Déficit como en M1 (PRO p. 393), de menor extensión (PRO p. 393).',
  'A distal occlusion spares the lenticulostriate arteries (they arise in M1, PRO p. 379): the lateral cortex is lost but not the basal ganglia. Deficit as in M1 (PRO p. 393), of smaller extent (PRO p. 393).',
  'PRO pp. 376, 378–379, 393'],
 LENT:['Aa. lenticuloestriadas (centrales anterolaterales)','Lenticulostriate arteries (anterolateral central)',
  'Ramas perforantes de la cerebral media: irrigan los ganglios basales y la cápsula interna, cuyo brazo anterior y rodilla son de la ACM y el brazo posterior de la coroidea anterior (PRO p. 379). La coroidea anterior no tiene malla en el atlas.',
  'Perforating branches of the middle cerebral artery: they supply the basal ganglia and internal capsule, whose anterior limb and genu belong to the middle cerebral artery and the posterior limb to the anterior choroidal artery (PRO p. 379). The anterior choroidal artery has no mesh in the atlas.',
  'Son las «arterias del ictus»: las más afectadas por una rotura vascular a nivel de la cápsula interna (PRO p. 391). La rotura de una lenticuloestriada causa hemorragia cerebral con hemiplejía del lado opuesto y pérdida inmediata de la consciencia (SNE pág. PDF 1126); la oclusión interrumpe la vía piramidal (PRO p. 379).',
  'They are the “stroke arteries”: the most often affected by vessel rupture at the level of the internal capsule (PRO p. 391). Rupture of a lenticulostriate artery causes cerebral haemorrhage with hemiplegia on the opposite side and immediate loss of consciousness (SNE PDF p. 1126); occlusion interrupts the pyramidal tract (PRO p. 379).',
  'PRO pp. 379, 391; SNE pág. PDF 1126'],
 PCOA:['Arteria comunicante posterior','Posterior communicating artery',
  'Une la carótida interna con la cerebral posterior (PRO p. 375). Sus ramas perforantes irrigan la cápsula interna y el tálamo (PRO p. 379).',
  'It joins the internal carotid with the posterior cerebral artery (PRO p. 375). Its perforating branches supply the internal capsule and thalamus (PRO p. 379).',
  'Sus aneurismas son unos 20 % de los del círculo (PRO p. 391). Un aneurisma de la comunicante posterior puede comprimir el III par: pupila dilatada, ptosis, pérdida del reflejo pupilar, el ojo mira abajo y afuera (Gray p. 901, tabla «Lesiones de los nervios craneales»). Débil o ausente en un lado, 10 %; en los dos lados, 10 % (PRO p. 375 D, c y d).',
  'Its aneurysms are about 20 % of those of the circle (PRO p. 391). A posterior communicating aneurysm can compress the oculomotor nerve: dilated pupil, ptosis, loss of the pupillary reflex, the eye looks down and out (Gray p. 901, table “Cranial nerve lesions”). Weak or absent on one side, 10 %; on both sides, 10 % (PRO p. 375 D, c and d).',
  'PRO pp. 375, 379, 391; Gray p. 901'],
 ACP:['Arteria cerebral posterior (P1–P4)','Posterior cerebral artery (P1–P4)',
  'Irriga el polo occipital y las partes inferiores del lóbulo temporal (PRO p. 378), con el córtex visual del surco calcarino (PRO p. 393). P1 va de la bifurcación basilar a la comunicante posterior, P2 de ahí a las ramas temporales anteriores, P3 es la occipital lateral y P4 la occipital medial (PRO p. 376); aquí, una pieza por lado más la parietooccipital y las occipitales. Las Aa. centrales posteromediales irrigan el tálamo (PRO p. 379).',
  'It supplies the occipital pole and the inferior parts of the temporal lobe (PRO p. 378), with the visual cortex of the calcarine sulcus (PRO p. 393). P1 runs from the basilar bifurcation to the posterior communicating artery, P2 from there to the anterior temporal branches, P3 is the lateral occipital and P4 the medial occipital artery (PRO p. 376); here, one piece per side plus the parieto-occipital and occipital branches. The posteromedial central arteries supply the thalamus (PRO p. 379).',
  'Hemianopsia homónima contralateral (PRO p. 393). Si se afectan las ramas del tálamo, trastornos de la sensibilidad del hemicuerpo contralateral (PRO p. 393).',
  'Contralateral homonymous hemianopia (PRO p. 393). If the thalamic branches are affected, sensory disturbance of the contralateral half of the body (PRO p. 393).',
  'PRO pp. 376, 378–379, 393'],
 BAS:['Arteria basilar','Basilar artery',
  'Nace de la fusión de las dos vertebrales sobre el clivus, da las Aa. pontinas, la AICA y la SCA y se bifurca en las cerebrales posteriores (PRO pp. 375, 380). Irriga el tronco y el cerebelo (territorio vertebrobasilar, PRO p. 380).',
  'It forms from the fusion of the two vertebral arteries above the clivus, gives the pontine arteries, the AICA and the SCA and bifurcates into the posterior cerebral arteries (PRO pp. 375, 380). It supplies the brainstem and cerebellum (vertebrobasilar territory, PRO p. 380).',
  'Su oclusión o la de sus ramas produce síndromes del tronco del encéfalo, con síntomas muy variados por los numerosos núcleos y sistemas de vías (PRO p. 380). El cuadro de cada síndrome: [sin confirmar].',
  'Its occlusion, or that of its branches, causes brainstem syndromes with very varied symptoms because of the many nuclei and tract systems (PRO p. 380). The picture of each syndrome: [unconfirmed].',
  'PRO pp. 375, 380'],
 VERT:['Arteria vertebral (y espinal anterior)','Vertebral artery (and anterior spinal)',
  'Entran por el foramen magno y se fusionan en la basilar; dan la PICA y la espinal anterior (PRO pp. 375, 380). El bulbo está irrigado por ramas de la espinal anterior, de la PICA (ambas de la vertebral) y de la AICA (PRO p. 381).',
  'They enter through the foramen magnum and fuse into the basilar artery; they give the PICA and the anterior spinal artery (PRO pp. 375, 380). The medulla is supplied by branches of the anterior spinal artery, the PICA (both from the vertebral) and the AICA (PRO p. 381).',
  'Su oclusión afecta al bulbo y al cerebelo inferior; el cuadro concreto: [sin confirmar].',
  'Its occlusion affects the medulla and the inferior cerebellum; the exact picture: [unconfirmed].',
  'PRO pp. 375, 380–381'],
 PICA:['Arteria cerebelosa posteroinferior (PICA)','Posterior inferior cerebellar artery (PICA)',
  'La rama más grande de la vertebral; irriga el cerebelo (PRO p. 380) y parte del bulbo (PRO p. 381). El reparto por lóbulos del modelo es didáctico [sin confirmar].',
  'The largest branch of the vertebral artery; it supplies the cerebellum (PRO p. 380) and part of the medulla (PRO p. 381). The division by lobules in the model is didactic [unconfirmed].',
  'Síndrome bulbar lateral (Wallenberg): [sin confirmar: no aparece en los libros consultados].',
  'Lateral medullary (Wallenberg) syndrome: [unconfirmed: it does not appear in the reference books consulted].',
  'PRO pp. 380–381'],
 AICA:['Arteria cerebelosa anteroinferior (AICA)','Anterior inferior cerebellar artery (AICA)',
  'La primera rama grande de la basilar (PRO p. 380); también participa en el bulbo (PRO p. 381). La A. laberíntica nace de ella en la mayoría de los casos (PRO p. 380).',
  'The first large branch of the basilar artery (PRO p. 380); it also takes part in the medulla (PRO p. 381). The labyrinthine artery arises from it in most cases (PRO p. 380).',
  'Un trastorno circulatorio de la A. laberíntica provoca pérdida aguda de audición, a menudo con tinnitus (PRO p. 380). Otros signos de la AICA: [sin confirmar].',
  'A circulatory disorder of the labyrinthine artery causes acute hearing loss, often with tinnitus (PRO p. 380). Other AICA signs: [unconfirmed].',
  'PRO pp. 380–381'],
 SCA:['Arteria cerebelosa superior (SCA)','Superior cerebellar artery (SCA)',
  'La última rama grande de la basilar antes de su bifurcación (PRO p. 380); riega el cerebelo superior y, con ramas de la cerebral posterior y de la comunicante posterior, el mesencéfalo (PRO p. 381).',
  'The last large branch of the basilar artery before its bifurcation (PRO p. 380); it supplies the superior cerebellum and, with branches of the posterior cerebral and posterior communicating arteries, the midbrain (PRO p. 381).',
  'Cuadro clínico de la oclusión de la SCA: [sin confirmar].',
  'Clinical picture of SCA occlusion: [unconfirmed].',
  'PRO pp. 380–381'],
 PONT:['Arterias pontinas','Pontine arteries',
  'Ramas de la basilar que irrigan el puente (ramas paramedianas y circunferenciales cortas y largas, PRO pp. 380–381).',
  'Branches of the basilar artery supplying the pons (paramedian and short and long circumferential branches, PRO pp. 380–381).',
  'Síndromes del puente: [sin confirmar].','Pontine syndromes: [unconfirmed].','PRO pp. 380–381'],
 ESP:['Arteria espinal anterior','Anterior spinal artery',
  'Nace de la vertebral, irriga el bulbo (con las ramas paramedianas) y baja por la médula (PRO pp. 380–381, 415).',
  'Arises from the vertebral artery, supplies the medulla (with the paramedian branches) and descends along the cord (PRO pp. 380–381, 415).',
  'Su territorio medular tiene escena propia (síndrome medular anterior).','Its cord territory has its own scene (anterior cord syndrome).','PRO pp. 380–381, 415']};
/* nombre del territorio al clicar un giro o un núcleo */
function wilNomCod(c){const x=WIL_COD[c];return x?WT(x[1],x[2]):'';}
function wilLado(id){const r=CAT[id];return r&&r[5]==='derecho'?'der':r&&r[5]==='izquierdo'?'izq':'';}
/* ───── reglas por vértice ───── */
function wilParse(){if(WIL.R)return;const R={},name2={};
  for(const id in CAT){const r=CAT[id];if(r[4]!=='nervioso_central')continue;(name2[r[1]]||(name2[r[1]]=[])).push(id);}
  for(const id in WIL_R){const s=WIL_R[id],m=/^(\w)\|(\w) ([xz])(-?\d+)$/.exec(s),rule=m?{a:m[1],b:m[2],e:m[3],v:+m[4]}:{a:s,b:s,e:'',v:0};R[id]=rule;
    const en=CAT[id]&&CAT[id][1];if(!en)continue;for(const o of name2[en]||[])if(o!==id&&CAT[o][5]==='derecho'&&CAT[id][5]!=='derecho'&&!R[o])R[o]=rule;}
  WIL.R=R;}
/* código principal, secundario y mezcla (0–1) de un punto (mm del atlas) */
function wilTerrAt(rule,x,y,z){if(!rule.e)return [rule.a,rule.a,0];
  const s=rule.e==='x'?(Math.abs(x)-rule.v):(rule.v-z),k=Math.max(0,Math.min(1,(s+3)/6));/* a: lado medial (x) o anterior (z); transición de 6 mm */
  return [rule.a,rule.b,k*k*(3-2*k)];}
function wilHex(c){return WIL_COD[c][0];}
function wilRGB(h){return [parseInt(h.slice(1,3),16),parseInt(h.slice(3,5),16),parseInt(h.slice(5,7),16)];}
/* códigos por vértice de una pieza (caché en la pieza): a, b, k (0–255) y signo de x */
function wilVerts(m){const u=m.userData;if(u.wilA)return u;const id=u.c.id,rule=WIL.R[id];if(!rule)return null;const g=m.geometry,P=g.attributes.position.array,n=P.length/3;m.updateMatrixWorld(true);const E=m.matrixWorld.elements;
  const A=new Uint8Array(n),B=new Uint8Array(n),K=new Uint8Array(n),SX=new Int8Array(n);
  for(let i=0;i<n;i++){const x=P[i*3],y=P[i*3+1],z=P[i*3+2],wx=(E[0]*x+E[4]*y+E[8]*z+E[12])*1000,wy=(E[1]*x+E[5]*y+E[9]*z+E[13])*1000,wz=(E[2]*x+E[6]*y+E[10]*z+E[14])*1000;
    const t=wilTerrAt(rule,wx,wy,wz);A[i]=WIL_CK.indexOf(t[0])+1;B[i]=WIL_CK.indexOf(t[1])+1;K[i]=Math.round(t[2]*255);SX[i]=wx<0?-1:1;}
  u.wilA=A;u.wilB=B;u.wilK=K;u.wilX=SX;return u;}
/* ¿el vértice está en un territorio apagado? occ = {cods:Set, lado:'der'|'izq'|'bi'} */
function wilApagado(u,i,occ){if(!occ)return false;const ca=WIL_CK[u.wilA[i]-1],cb=WIL_CK[u.wilB[i]-1],c=u.wilK[i]<128?ca:cb;if(!occ.cods.has(c))return false;
  return occ.lado==='bi'||(occ.lado==='der'?u.wilX[i]<0:u.wilX[i]>0);}
/* pinta (o quita) el tinte por vértice de todas las piezas con regla */
function wilPaint(){const on=WIL.ter,occ=WIL.occ?wilOccDef(WIL.occ):null;
  for(const id in WIL.R){const m=byId[id];if(!m)continue;const u=m.userData,t=m.geometry.attributes.vtint;if(!t)continue;
    if(!on){if(u.wilV0){t.array.set(u.wilV0);t.needsUpdate=true;u.wilV0=null;u.wilG=0;}continue;}
    const V=wilVerts(m);if(!V)continue;if(!u.wilV0)u.wilV0=t.array.slice();const a=t.array,n=a.length/4;let g=0;
    for(let i=0;i<n;i++){let r,gg,b;if(wilApagado(V,i,occ)){r=107;gg=114;b=128;g++;}else{const A=wilRGB(wilHex(WIL_CK[V.wilA[i]-1])),B=wilRGB(wilHex(WIL_CK[V.wilB[i]-1])),k=V.wilK[i]/255;r=A[0]+(B[0]-A[0])*k;gg=A[1]+(B[1]-A[1])*k;b=A[2]+(B[2]-A[2])*k;}
      a[i*4]=r;a[i*4+1]=gg;a[i*4+2]=b;a[i*4+3]=255;}
    u.wilG=g;t.needsUpdate=true;}
  DRAW.force=true;}
function wilOccDef(o){const d=WIL_OC[o.k];return {cods:new Set(d[3]),lado:d[4]==='bi'?'bi':o.lado,k:o.k};}
/* cuántos vértices grises tiene una pieza (para las pruebas) y sus códigos */
function wilCuenta(id){const m=byId[id];if(!m)return null;const V=wilVerts(m);if(!V)return null;const t=m.geometry.attributes.vtint.array;let gris=0,sin=0;const n=V.wilA.length,cod={};
  for(let i=0;i<n;i++){if(!V.wilA[i])sin++;const c=WIL_CK[(V.wilK[i]<128?V.wilA[i]:V.wilB[i])-1];cod[c]=(cod[c]||0)+1;if(t[i*4]===107&&t[i*4+1]===114&&t[i*4+2]===128&&t[i*4+3]===255)gris++;}
  return {n,gris,sin,cod};}
/* ───── datos y apertura ───── */
function wilData(){if(WIL.p)return WIL.p;
  WIL.p=Promise.all([loadSys('nervioso_central'),loadSys('arterial')]).then(()=>hra14Load()).catch(e=>{console.warn('WIL',e);WIL.p=null;});return WIL.p;}
function wilBrain(){return Object.keys(WIL.R).filter(id=>byId[id]);}
function wilOpen(){if(WIL.on){const el=document.getElementById('wilPanel');if(el)el.hidden=false;return;}
  try{if(typeof VIA!=='undefined'&&VIA.on)viaClose();}catch(e){}
  try{if(typeof PCR!=='undefined'&&PCR.on)pcrClose();}catch(e){}
  try{if(typeof ENC!=='undefined'&&ENC.on)encClose();}catch(e){}try{if(typeof VIS!=='undefined'&&VIS.on)visClose();}catch(e){}try{if(typeof CAL!=='undefined'&&CAL.on)calClose();}catch(e){}try{if(typeof amStop==='function')amStop();}catch(e){}try{if(typeof MED!=='undefined'&&MED.on)medClose();}catch(e){}
  WIL.on=true;document.body.classList.add('wilon');if(isPhone()){WIL.sheet0=sheetState;setSheet('mini');}
  WIL.saved={sys:Object.fromEntries(Object.keys(SYS).map(k=>[k,{on:SYS[k].on,op:SYS[k].op}])),iso:[isoSet,isoOnly],hid:new Set(hiddenIds),sel:selected&&selected.m};
  SYS.nervioso_central.on=true;SYS.arterial.on=true;
  wilData().then(()=>{if(!WIL.on)return;if(!byId.n2312||!byId.n2924){toast(WT('No se pudo cargar el polígono de Willis','Could not load the circle of Willis'));wilClose();return;}
    wilParse();wilScene();wilUI();wilVista('bas');try{viewOffset();}catch(e){}});}
function wilClose(){if(!WIL.on)return;WIL.on=false;wilFlujo(false);const s=WIL.saved;WIL.saved=null;WIL.ter=false;WIL.occ=null;WIL.cut='';
  try{sectLocalOff();}catch(e){}removeLabels('wil');WIL.lab=[];
  try{wilPaint();}catch(e){}
  for(const id of [...Object.keys(WIL.R||{}),...WIL_ART,...WIL_WM]){const m=byId[id];if(m){m.userData.ex='';m.userData.medp=false;refreshState(m);}}
  if(s){for(const k in s.sys)if(SYS[k]){SYS[k].on=s.sys[k].on;SYS[k].op=s.sys[k].op;}isoSet=s.iso[0];isoOnly=s.iso[1];hiddenIds.clear();s.hid.forEach(x=>hiddenIds.add(x));}
  document.body.classList.remove('wilon');if(WIL.sheet0){setSheet(WIL.sheet0);WIL.sheet0=null;}
  const el=document.getElementById('wilPanel');if(el)el.remove();WIL.cv=null;syncAllMats();applySystems();try{renderSysList();}catch(e){}try{setView('reset');}catch(e){}DRAW.force=true;}
function wilOff(r){if(!WIL||!WIL.on||!isPhone())return 0;const el=document.getElementById('wilPanel');if(!el)return 0;const q=el.getBoundingClientRect();return Math.max(0,(r.bottom-q.top)/2);}
/* escena: encéfalo en fantasma (o macizo con los territorios), polígono opaco, columna fuera */
function wilScene(){select&&select(null);
  const br=wilBrain(),deep=['n2969','n2968','n2971','n2970','n2973','n2972','n2975','n2974','n2995','n2994','n2964','n2963','n2966','n2965','n2976',...WIL_WM];
  const sup=br.filter(id=>!deep.includes(id));WIL.sup=new Set(sup);WIL.deep=new Set(deep.filter(id=>byId[id]));
  WIL.arts=new Set(WIL_ART.filter(id=>byId[id]));
  for(const id of [...br,...WIL_WM]){const m=byId[id];if(m){m.userData.medp=true;}}
  wilEstado();wilLabels();}
/* qué se ve según el modo; color de cada pieza (el corte 3D pinta la tapa con el color del estado) */
function wilEstado(){const cut=!!WIL.cut,ter=WIL.ter;
  for(const k in SYS){SYS[k].on=(k==='nervioso_central'||k==='arterial');SYS[k].op=1;}
  SYS.nervioso_central.op=(ter||cut)?1:.13;const fan=!ter&&!cut;
  const aisl=fan&&(WIL.vis==='bas'||WIL.vis==='det'),solo=aisl&&WIL.vis==='det';/* vista basal y de detalle: solo el polígono, sin las ramas distales; el detalle, además, sin el encéfalo */
  const ids=new Set(cut?[]:[...WIL.arts].filter(id=>!(aisl&&(WIL_DIST.has(id)||(solo&&WIL_NODET.has(id))))));if(!solo)for(const id of WIL.sup)ids.add(id);if(ter||cut)for(const id of WIL.deep)ids.add(id);
  isoOnly=true;isoSet=ids;hiddenIds.clear();if(fan)for(const id of WIL.sup)if(/sulc|Lat_Fis|Temporal plane/i.test(CAT[id][1]))hiddenIds.add(id);
  const occ=WIL.occ?wilOccDef(WIL.occ):null,apagadas=new Set();
  if(WIL.occ){const d=WIL_OC[WIL.occ.k];for(const g of d[2])for(const l of (d[4]==='bi'?['der','izq']:[WIL.occ.lado]))for(const id of WIL_G[g][l])apagadas.add(id);}
  WIL.apag=apagadas;
  for(const id of WIL.arts){const m=byId[id];if(!m)continue;const st='mc'+wilArtHex(id).slice(1);if(m.userData.ex!==st){m.userData.ex=st;refreshState(m);}}
  for(const id of [...WIL.sup,...WIL.deep]){const m=byId[id];if(!m)continue;let h=fan?'#b9c6da':null;
    if(WIL_WM.includes(id))h='#d9d2bd';else if(ter){const V=wilVerts(m);if(V){const cnt={};for(let i=0;i<V.wilA.length;i++){const c=WIL_CK[(V.wilK[i]<128?V.wilA[i]:V.wilB[i])-1];cnt[c]=(cnt[c]||0)+1;}const top=Object.keys(cnt).sort((a,b)=>cnt[b]-cnt[a])[0];h=wilHex(top);
      if(occ&&occ.cods.has(top)&&(occ.lado==='bi'||(occ.lado==='der'?V.wilX[0]<0:V.wilX[0]>0)))h=WIL_GC;}}
    const st=h?'mc'+h.slice(1):'';if(m.userData.ex!==st){m.userData.ex=st;refreshState(m);}}
  wilPaint();applySystems();syncAllMats();try{renderSysList();}catch(e){}DRAW.force=true;}
/* color de una arteria: gris si está ocluida; con el flujo, la etapa que pasa se ilumina, las ya llenas conservan su color y las que aún no reciben sangre se apagan */
function wilArtHex(id){const g=WIL_ID2G[id][0],base=WIL_G[g].c;if(WIL.apag&&WIL.apag.has(id))return WIL_GC;
  if(WIL.fl&&WIL.flS>=0&&WIL.flS<6){const e=WIL_ETAPA[id];if(e===WIL.flS)return '#fff3a3';if(e>WIL.flS)return wilOscuro(base);}return base;}
function wilOscuro(h){const c=wilRGB(h);return '#'+c.map(v=>Math.round(v*.28+14).toString(16).padStart(2,'0')).join('');}
function wilAclara(h){const c=wilRGB(h);return '#'+c.map(v=>Math.round(v+(255-v)*.55).toString(16).padStart(2,'0')).join('');}
/* ───── rótulos 3D de los segmentos (solo el lado derecho del paciente y la línea media, para no llenar la vista) ───── */
function wilCentro(id){const m=byId[id];if(!m)return null;if(m.userData.wilC)return m.userData.wilC;m.updateMatrixWorld(true);const b=new THREE.Box3().setFromObject(m);return m.userData.wilC=b.getCenter(new V3());}
/* cada rótulo: [pieza, es, en, desplazamiento de la caja en píxeles (dx, dy), ¿también en el teléfono?]. Se ancla en un punto de la propia pieza (el vértice visible más cercano a su centro) y lleva una línea guía */
const WIL_LAB=[['n2312','Carótida int.','Internal carotid',-60,14,1,-70,66],['n2313','Carótida int.','Internal carotid',60,14,0,70,66],['n2309','M1','M1',-40,-6,1,-28,-34],['n2311','M1','M1',40,-6,0,28,-34],['n2282','M2','M2',-12,44,0],['n2283','M2','M2',12,44,0],
 ['n2715','A1–A2','A1–A2',-62,-22,1],['n2717','A1–A2','A1–A2',62,-22,0],['n2314','Com. ant.','Ant. comm.',0,-52,1],['n2315','Com. post.','Post. comm.',-66,44,1,-84,-8],['n2316','Com. post.','Post. comm.',66,44,0,84,-8],
 ['n2329','Cerebral post.','Posterior cerebral',-70,26,1],['n2331','Cerebral post.','Posterior cerebral',70,26,0],['n2333','Basilar','Basilar',54,30,1],['n2337','PICA','PICA',-50,18,0],['n2319','AICA','AICA',-52,2,0],['n2334','SCA','SCA',-52,52,0]];
/* anclaje: vértice de la pieza, por encima del recorte del cuello, más cercano al centro de los vértices visibles */
const WIL_ANC={n2329:[-35,-28],n2331:[35,-28]};/* objetivo (x, z en mm) de rótulos cuyo centro cae sobre otra arteria en la vista basal */
function wilAnc(id){const m=byId[id];if(!m)return null;const u=m.userData,cl=(WIL.clipY||1.565)+(WIL.vis==='det'?1:0);if(u.wilAn&&u.wilAnY===cl)return u.wilAn;m.updateMatrixWorld(true);const P=m.geometry.attributes.position.array,E=m.matrixWorld.elements,pts=[];let cx=0,cy=0,cz=0;
  for(let i=0;i<P.length;i+=3){const x=P[i],y=P[i+1],z=P[i+2],wy=E[1]*x+E[5]*y+E[9]*z+E[13];if(wy<(WIL.clipY||1.565)+.004)continue;const wx=E[0]*x+E[4]*y+E[8]*z+E[12],wz=E[2]*x+E[6]*y+E[10]*z+E[14];pts.push(wx,wy,wz);cx+=wx;cy+=wy;cz+=wz;}
  const n=pts.length/3;if(!n)return null;cx/=n;cy/=n;cz/=n;const AN=WIL_ANC[id]?(WIL.vis==='det'?[WIL_ANC[id][0]*.6,-48]:WIL_ANC[id]):null;if(AN){cx=AN[0]/1000;cz=AN[1]/1000;}let bi=0,bd=1e9;for(let i=0;i<n;i++){const d=AN?(pts[i*3]-cx)**2+(pts[i*3+2]-cz)**2:(pts[i*3]-cx)**2+(pts[i*3+1]-cy)**2+(pts[i*3+2]-cz)**2;if(d<bd){bd=d;bi=i;}}
  u.wilAnY=cl;return u.wilAn=new V3(pts[bi*3],pts[bi*3+1],pts[bi*3+2]);}
/* zona libre para los rótulos: fuera de la barra de botones de arriba y del panel */
function wilSafe(r){const ph=isPhone();let x0=6,x1=r.width-6,y0=8,y1=r.height-8;
  if(ph){for(const e of document.querySelectorAll('#qbar,.tools,#mbar,#topbar,header')){const q=e.getBoundingClientRect();if(q.width&&q.height&&q.bottom>r.top&&q.top<r.top+130&&q.bottom-r.top<170)y0=Math.max(y0,q.bottom-r.top+6);}
    const el=document.getElementById('wilPanel');if(el){const q=el.getBoundingClientRect();y1=Math.min(y1,q.top-r.top-6);}}
  else{const el=document.getElementById('wilPanel');if(el&&!el.hidden){const q=el.getBoundingClientRect();if(q.width>0.12*r.width){if(el.classList.contains('wmin'))y0=Math.max(y0,q.bottom-r.top+8);else x1=Math.min(x1,q.left-r.left-8);}}}
  return {x0,x1,y0,y1};}
/* se llama desde el bucle de rótulos: coloca la caja (sin salirse de la zona libre) y estira la línea guía; false = el punto no cae en la zona libre */
function wilLblOk(L,X,Y,r){const el=L.el,t=el.querySelector('.wt'),ln=el.querySelector('.wl');if(!t||!ln)return true;const sa=wilSafe(r);if(X<sa.x0||X>sa.x1||Y<sa.y0||Y>sa.y1)return false;
  const w=t.offsetWidth||60,h=t.offsetHeight||16;let wx=L.wx,wy0=L.wy;if(L.wd&&WIL.vis==='det'){wx=L.wd[0];wy0=L.wd[1];}if(Math.abs(wx)>20){const m=new V3(0,1.605,.01).project(camera),mx=(m.x+1)/2*r.width;wx=Math.abs(wx)*(X<mx?-1:1);}let cx=X+wx,cy=Y+wy0;cx=Math.max(sa.x0+w/2,Math.min(sa.x1-w/2,cx));cy=Math.max(sa.y0+h/2,Math.min(sa.y1-h/2,cy));
  const dx=cx-X,dy=cy-Y;t.style.left=dx+'px';t.style.top=dy+'px';ln.style.width=Math.max(0,Math.hypot(dx,dy)-3)+'px';ln.style.transform='rotate('+Math.atan2(dy,dx)+'rad)';return true;}
function wilLblMk(txt,wx,wy,getPos,wd){const L=addLabel(txt,getPos,'will wlx','wil');L.el.innerHTML='<i class="wd"></i><u class="wl"></u><b class="wt"></b>';L.el.querySelector('.wt').textContent=txt;L.wx=wx;L.wy=wy;L.wd=wd;return L;}
function wilLabels(){removeLabels('wil');WIL.lab=[];const ph=isPhone();
  for(const [t,sg] of [[WT('D','R'),-1],[WT('I','L'),1]]){WIL.lab.push(addLabel(t,()=>{if(!WIL.on||!(WIL.cut==='tra'||WIL.cut==='fro'))return null;return WIL.cut==='tra'?new V3(sg*.078,WIL.cutv,0):new V3(sg*.078,1.635,WIL.cutv);},'will willc','wil'));}
  for(const [id,es,en,dx,dy,pt,dxd,dyd] of WIL_LAB){if(ph&&!pt)continue;WIL.lab.push(wilLblMk(WT(es,en),dx,dy,()=>{if(!WIL.on||WIL.cut||WIL.ter)return null;if(!byId[id]||!byId[id].visible)return null;return wilAnc(id);},dxd==null?null:[dxd,dyd]));}
  /* en los cortes: el tálamo (talamoperforantes de la cerebral posterior), para comparar el 3D con el dibujo */
  if(!ph)WIL.lab.push(wilLblMk(WT('Tálamo','Thalamus'),0,-26,()=>{if(!WIL.on||!WIL.cut)return null;const m=byId.n2994;if(!m||!m.visible)return null;m.updateMatrixWorld(true);const bb=new THREE.Box3().setFromObject(m),c=bb.getCenter(new V3()),ax=WIL.cut==='sag'?'x':WIL.cut==='tra'?'y':'z';if(WIL.cutv<bb.min[ax]||WIL.cutv>bb.max[ax])return null;c[ax]=WIL.cutv;return c;}));}
/* ───── vistas y cortes ───── */
/* escritorio: el panel ocupa la derecha de la escena; el objetivo de la cámara se corre a la derecha de la pantalla para que el modelo quede en la parte libre (con el panel plegado, no) */
function wilDesp(r,th){if(isPhone()||WIL.min||!matchMedia('(min-width:880px)').matches)return [0,0];const q=stage.getBoundingClientRect(),asp=q.width/Math.max(1,q.height),hw=Math.tan(camera.fov*Math.PI/360)*r*asp,s=.25*2*hw;return [Math.cos(th)*s,-Math.sin(th)*s];}
function wilCam(t,y,z,r,th,ph){const d=wilDesp(r,th);t+=d[0];z+=d[1];orb.T.tgt.set(t,y,z);orb.tgt.set(t,y,z);orb.T.r=orb.r=r;orb.T.th=orb.th=th;orb.T.ph=orb.ph=ph;FIT_USER=true;DRAW.force=true;}
/* sin corte: se quita lo que queda por debajo de y = 1,565 m (carótidas y vertebrales del cuello), para que la vista basal no se llene de tubos cercanos a la cámara */
function wilNeckClip(){WIL.clipY=WIL.vis==='det'?1.578:1.565;try{sectLocal('tra',new V3(0,WIL.clipY,0),0,{inv:true});}catch(e){}}
/* vistas: basal (polígono y arterias del tronco, con el encéfalo en fantasma), detalle (solo el polígono, de cerca, panel plegado), lateral, superior */
function wilVista(v){if(!WIL.on)return;const ph=isPhone();const antes=WIL.vis;WIL.vis=v;if(!WIL.cut)wilNeckClip();
  if(v==='det'&&antes!=='det'){WIL.min=true;const el=document.getElementById('wilPanel');if(el)el.classList.add('wmin');}else if(v!=='det'&&antes==='det'){WIL.min=false;const el=document.getElementById('wilPanel');if(el)el.classList.remove('wmin');}
  if(antes!==v||(v==='bas'||v==='det'))wilEstado();
  if(v==='bas')wilCam(0,1.607,ph?.012:-.006,ph?.42:.33,0,Math.PI-.05);
  else if(v==='det')wilCam(0,1.603,.016,ph?.36:.19,0,Math.PI-.8);/* desde abajo y por delante, oblicua: así la basilar y las carótidas se ven en su longitud y no de punta */
  else if(v==='lat')wilCam(0,1.635,-.01,ph?1.6:.78,Math.PI/2,Math.PI/2);
  else if(v==='sup')wilCam(0,1.64,-.01,ph?1.6:.78,Math.PI,.2);
  else if(v==='fro')wilCam(0,1.635,.0,ph?1.6:.78,0,Math.PI/2);
  try{if(ph)viewOffset();}catch(e){}wilPanelAct();}
function wilMed(){/* alturas de los cortes de la prueba de Prometheus (PRO p. 379 B): horizontal a la altura de la cápsula interna (centro de los núcleos lentiforme y tálamo), frontal a la altura de los tubérculos mamilares */
  if(WIL.T.ok)return WIL.T;const bb=id=>{const m=byId[id];if(!m)return null;m.updateMatrixWorld(true);return new THREE.Box3().setFromObject(m);};
  const p=bb('n2971'),t=bb('n2995'),mm=bb('n3003');WIL.T={ok:1,ycap:p&&t?((p.min.y+p.max.y)/2+(t.min.y+t.max.y)/2)/2:1.628,zmam:mm?(mm.min.z+mm.max.z)/2:.0};return WIL.T;}
function wilCutCam(){const ph=isPhone(),v=WIL.cutv;if(WIL.cut==='tra')wilCam(0,v,0,ph?1.55:.62,Math.PI,.3);else if(WIL.cut==='fro')wilCam(0,1.635,v,ph?1.6:.74,0,Math.PI/2);else wilCam(0,1.635,0,ph?1.6:.78,Math.PI/2,Math.PI/2);}
function wilUnmin(){if(!WIL.min)return;WIL.min=false;const el=document.getElementById('wilPanel');if(el)el.classList.remove('wmin');}
function wilCorte(k,v){if(!WIL.on)return;WIL.cut=k||'';const T=wilMed();if(k){WIL.ter=true;wilUnmin();}
  if(!k){try{sectLocalOff();}catch(e){}WIL.cutv=null;wilEstado();wilPanelAct();wilVista('bas');return;}
  if(v==null)v=k==='tra'?T.ycap:k==='fro'?T.zmam:-.004;WIL.cutv=v;
  wilEstado();
  sectLocal(k,new V3(k==='sag'?v:0,k==='tra'?v:0,k==='fro'?v:0),0);
  wilCutCam();
  wilPanelAct();wilDraw();DRAW.force=true;}
function wilPanelAct(){const el=document.getElementById('wilPanel');if(!el)return;const c=WIL.cut;
  el.querySelectorAll('[data-cut]').forEach(b=>b.setAttribute('aria-pressed',String((b.dataset.cut||'')===c)));
  const tb=el.querySelector('#wilTer');if(tb)tb.setAttribute('aria-pressed',String(!!WIL.ter));
  const rg=el.querySelector('#wilRg');if(rg){rg.hidden=!c;if(c){const lim=c==='tra'?[1.57,1.71,.001]:c==='fro'?[-.1,.085,.001]:[-.07,.07,.001];rg.min=lim[0]*1000;rg.max=lim[1]*1000;rg.step=1;if(document.activeElement!==rg)rg.value=Math.round(WIL.cutv*1000);}}
  const ct=el.querySelector('#wilCutTx');if(ct){ct.hidden=!c;if(c)ct.textContent=wilCutTxt();}const cv=el.querySelector('#wilCv');if(cv){cv.hidden=!c;if(c){const hh=isPhone()?(c==='tra'?250:230):(c==='tra'?440:360);if(cv.height!==hh)cv.height=hh;}}const fb=el.querySelector('#wilFlow');if(fb)fb.setAttribute('aria-pressed',String(!!WIL.fl));el.querySelectorAll('[data-v]').forEach(b=>b.setAttribute('aria-pressed',String(!WIL.cut&&b.dataset.v===WIL.vis)));el.classList.toggle('wcut',!!(WIL.cut||WIL.occ));const mb=el.querySelector('.wmn');if(mb){mb.setAttribute('aria-pressed',String(!!WIL.min));mb.textContent=WIL.min?'▸':'▾';}
  if(isPhone())setTimeout(()=>{try{viewOffset();}catch(e){}},0);}
function wilCutTxt(){const mm=Math.round(WIL.cutv*1000);if(WIL.cut==='tra')return WT(`Corte axial, de arriba: a la altura de la cápsula interna por defecto (PRO p. 379, B c). Altura ${mm} mm. D = derecha del paciente.`,`Axial section seen from above: at the level of the internal capsule by default (PRO p. 379, B c). Height ${mm} mm. R = patient's right.`);
  if(WIL.cut==='fro')return WT(`Corte frontal, de frente: a la altura de los tubérculos mamilares por defecto (PRO p. 379, B a-b). Posición ${mm} mm. D = derecha del paciente.`,`Coronal section seen from the front: at the level of the mammillary bodies by default (PRO p. 379, B a-b). Position ${mm} mm. R = patient's right.`);
  return WT(`Corte sagital, visto desde la izquierda del paciente (se ve el hemisferio derecho). Posición ${mm} mm; 0 = plano medio.`,`Sagittal section seen from the patient's left (the right hemisphere is seen). Position ${mm} mm; 0 = midline.`);}
function wilCutMove(vmm){if(!WIL.cut)return;const v=vmm/1000;WIL.cutv=v;const ct=document.getElementById('wilCutTx');if(ct)ct.textContent=wilCutTxt();sectLocal(WIL.cut,new V3(WIL.cut==='sag'?v:0,WIL.cut==='tra'?v:0,WIL.cut==='fro'?v:0),0);if(WIL.cut!=='sag')wilCutCam();wilDrawSoon();DRAW.force=true;}
/* ───── ventana 2D: el plano del corte sobre las mallas ───── */
function wilSlice(ax,val,ids){const out={};val=val*1000+1e-6;const ia=ax==='y'?1:ax==='z'?2:0,ic=ax==='y'?[0,2]:ax==='z'?[0,1]:[2,1];
  for(const id of ids){const m=byId[id];if(!m)continue;const g=m.geometry,P=g.attributes.position.array,I=g.index.array;m.updateMatrixWorld(true);
    const W=m.userData.wilW||(m.userData.wilW=(()=>{const e=m.matrixWorld.elements,a=new Float32Array(P.length);for(let i=0;i<P.length;i+=3){const x=P[i],y=P[i+1],z=P[i+2];a[i]=(e[0]*x+e[4]*y+e[8]*z+e[12])*1000;a[i+1]=(e[1]*x+e[5]*y+e[9]*z+e[13])*1000;a[i+2]=(e[2]*x+e[6]*y+e[10]*z+e[14])*1000;}return a;})());
    const segs=[];for(let t=0;t<I.length;t+=3){const a=I[t]*3,b=I[t+1]*3,c=I[t+2]*3,ya=W[a+ia]-val,yb=W[b+ia]-val,yc=W[c+ia]-val;if(ya>0===yb>0&&yb>0===yc>0)continue;const q=[];
      for(const [u,v,yu,yv] of [[a,b,ya,yb],[b,c,yb,yc],[c,a,yc,ya]])if(yu>0!==yv>0){const f=yu/(yu-yv);q.push([W[u+ic[0]]+(W[v+ic[0]]-W[u+ic[0]])*f,W[u+ic[1]]+(W[v+ic[1]]-W[u+ic[1]])*f]);}
      if(q.length===2)segs.push(q);}
    if(!segs.length)continue;const K=p=>Math.round(p[0]*200)+','+Math.round(p[1]*200),M=new Map();segs.forEach((s,i)=>{for(const e of s){const k=K(e);(M.get(k)||M.set(k,[]).get(k)).push(i);}});
    const used=new Uint8Array(segs.length),loops=[];for(let i=0;i<segs.length;i++){if(used[i])continue;used[i]=1;const L=[segs[i][0],segs[i][1]];let end=segs[i][1],g2=0;
      while(g2++<8000){const nx=(M.get(K(end))||[]).find(j=>!used[j]);if(nx==null)break;used[nx]=1;const s=segs[nx],o=K(s[0])===K(end)?s[1]:s[0];L.push(o);end=o;}
      if(L.length>=4)loops.push(L);}
    out[id]=loops;}
  return out;}
function wilPunto(ax,v,a,b){return ax==='y'?[a,v,b]:ax==='z'?[a,b,v]:[v,b,a];}
let WIL_DT=0;function wilDrawSoon(){const n=performance.now();if(n-WIL_DT<90){clearTimeout(WIL.dt);WIL.dt=setTimeout(wilDraw,90);return;}wilDraw();}
function wilDraw(){const cv=WIL.cv;if(!cv||!WIL.cut||!WIL.on)return;WIL_DT=performance.now();const ax=WIL.cut==='tra'?'y':WIL.cut==='fro'?'z':'x',val=WIL.cutv;
  const ids=[...WIL.sup,...WIL.deep];const S=wilSlice(ax,val,ids),W=cv.width,H=cv.height,g=cv.getContext('2d');g.clearRect(0,0,W,H);g.fillStyle='#0d1320';g.fillRect(0,0,W,H);
  let a0=1e9,a1=-1e9,b0=1e9,b1=-1e9;for(const id in S)for(const l of S[id])for(const p of l){a0=Math.min(a0,p[0]);a1=Math.max(a1,p[0]);b0=Math.min(b0,p[1]);b1=Math.max(b1,p[1]);}
  if(a0>a1){g.fillStyle='#9fb0c8';g.font='12px system-ui,sans-serif';g.textAlign='center';g.fillText(WT('El plano no corta el encéfalo','The plane does not cut the brain'),W/2,H/2);return;}
  const sc=Math.min((W-20)/(a1-a0),(H-34)/(b1-b0)),ca=(a0+a1)/2,cb=(b0+b1)/2,sg=ax==='x'?-1:1,X=a=>W/2+sg*(a-ca)*sc,Y=b=>(H-8)/2+7-(b-cb)*sc;
  const inv=(px,py)=>[ca+sg*(px-W/2)/sc,cb-(py-((H-8)/2+7))/sc];
  /* paso 1: máscara de piezas (cada una en un color que codifica su número) */
  const mk=document.createElement('canvas');const Q=Math.min(2,Math.ceil(cv.nitK||1)),Wq=W*Q,Hq=H*Q;mk.width=Wq;mk.height=Hq;const m2=mk.getContext('2d',{willReadFrequently:true});m2.fillStyle='#000';m2.fillRect(0,0,Wq,Hq);m2.scale(Q,Q);
  const lista=ids.filter(id=>S[id]),idx={};const draw=(id,col)=>{m2.fillStyle=col;for(const l of S[id]){m2.beginPath();l.forEach((p,i)=>i?m2.lineTo(X(p[0]),Y(p[1])):m2.moveTo(X(p[0]),Y(p[1])));m2.closePath();m2.fill();}};
  lista.forEach((id,i)=>{idx[i+1]=id;});
  for(const id of lista)if(WIL_WM.includes(id))draw(id,'rgb(255,0,0)');
  lista.forEach((id,i)=>{if(!WIL_WM.includes(id)&&WIL.sup.has(id))draw(id,`rgb(0,${i+1},0)`);});
  lista.forEach((id,i)=>{if(WIL.deep.has(id)&&!WIL_WM.includes(id))draw(id,`rgb(0,${i+1},0)`);});
  const D=m2.getImageData(0,0,Wq,Hq).data;
  const occ=WIL.occ?wilOccDef(WIL.occ):null;const img=m2.createImageData(Wq,Hq),O=img.data;/* transparente: el fondo ya está pintado */const gris=(c,xmm)=>occ&&occ.cods.has(c)&&(occ.lado==='bi'||(occ.lado==='der'?xmm<0:xmm>0));
  const rgbC=c=>(WIL.rgbC||(WIL.rgbC={}))[c]||(WIL.rgbC[c]=wilRGB(wilHex(c)));
  for(let py=0;py<Hq;py++)for(let px=0;px<Wq;px++){const o=(py*Wq+px)*4,R=D[o],G=D[o+1];
    if(G>0&&idx[G]){const id=idx[G],rule=WIL.R[id];if(!rule)continue;const q=inv(px/Q,py/Q),P3=wilPunto(ax,val*1000,q[0],q[1]);const t=wilTerrAt(rule,P3[0],P3[1],P3[2]),code=t[2]<.5?t[0]:t[1];
      if(gris(code,P3[0])){O[o]=107;O[o+1]=114;O[o+2]=128;O[o+3]=255;}else{const A=rgbC(t[0]),B=rgbC(t[1]),k=t[2];O[o]=A[0]+(B[0]-A[0])*k;O[o+1]=A[1]+(B[1]-A[1])*k;O[o+2]=A[2]+(B[2]-A[2])*k;O[o+3]=255;}continue;}}
  /* sustancia blanca: el mismo crema que el corte 3D (no se reparte por territorio: la tapa 3D es de un solo color por pieza) */
  for(let py=0;py<Hq;py++)for(let px=0;px<Wq;px++){const o=(py*Wq+px)*4;if(D[o]<200||D[o+1]>0)continue;O[o]=217;O[o+1]=210;O[o+2]=189;O[o+3]=255;}
  m2.putImageData(img,0,0);g.drawImage(mk,0,0,W,H);
  /* contornos */
  g.lineWidth=.7;for(const id of lista){g.strokeStyle=WIL_WM.includes(id)?'rgba(255,255,255,.55)':'rgba(10,14,24,.85)';for(const l of S[id]){g.beginPath();l.forEach((p,i)=>i?g.lineTo(X(p[0]),Y(p[1])):g.moveTo(X(p[0]),Y(p[1])));g.closePath();g.stroke();}}
  /* arterias del polígono que cortan el plano */
  g.fillStyle='#e5ecf6';g.font='11px system-ui,sans-serif';g.textAlign='center';
  const ori=ax==='y'?[WT('Anterior','Anterior'),WT('Posterior','Posterior'),WT('D','R'),WT('I','L')]:ax==='z'?[WT('Superior','Superior'),WT('Inferior','Inferior'),WT('D','R'),WT('I','L')]:[WT('Superior','Superior'),WT('Inferior','Inferior'),'',''];
  g.fillText(ori[0],W/2,10);g.fillText(ori[1],W/2,H-3);g.textAlign='left';g.fillText(ax==='x'?WT('Anterior','Anterior'):ori[2],4,H/2);g.textAlign='right';g.fillText(ax==='x'?WT('Posterior','Posterior'):ori[3],W-4,H/2);
  /* rótulo del tálamo (mayor lazo de cada pieza), igual que en el 3D */
  g.font='600 11px system-ui,sans-serif';g.textAlign='center';g.lineWidth=3;g.strokeStyle='rgba(8,12,22,.9)';g.fillStyle='#fff';
  const tl=[];for(const id of ['n2994','n2995']){if(!S[id])continue;let best=null,ba=0;for(const l of S[id]){let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9;for(const p of l){x0=Math.min(x0,p[0]);x1=Math.max(x1,p[0]);y0=Math.min(y0,p[1]);y1=Math.max(y1,p[1]);}const ar=(x1-x0)*(y1-y0);if(ar>ba){ba=ar;best=[(x0+x1)/2,(y0+y1)/2];}}
    if(best)tl.push([X(best[0]),Y(best[1])+4]);}
  tl.sort((a,b)=>a[0]-b[0]);tl.forEach((q,i)=>{const tt=WT('Tálamo','Thalamus'),dx=tl.length>1?(i?30:-30):0;g.strokeText(tt,q[0]+dx,q[1]);g.fillText(tt,q[0]+dx,q[1]);});
  WIL.sc2d=sc;}
/* ───── panel ───── */
function wilInfoTxt(k,sinClin){const t=WIL_TX[k];if(!t)return '';return `<p><b>${esc(WT(t[0],t[1]))}</b></p><p>${esc(WT(t[2],t[3]))}</p>${sinClin?'':`<p class="mm">${esc(WT(t[4],t[5]))}</p>`}<p class="mm"><i>${esc(t[6])}</i></p>`;}
function wilUI(){let el=document.getElementById('wilPanel');if(el)el.remove();el=document.createElement('div');el.id='wilPanel';
  const oc=WIL_OCK.map(k=>`<option value="${k}">${esc(WT(WIL_OC[k][0],WIL_OC[k][1]))}</option>`).join('');
  const lg=(c,a,b)=>`<span class="wlg"><i style="background:${c}"></i>${esc(WT(a,b))}</span>`;
  const leg=Object.keys(WIL_COD).map(c=>lg(WIL_COD[c][0],WIL_COD[c][1],WIL_COD[c][2])).join('')+WIL_COA.map(q=>lg(q[0],q[1],q[2])).join('')+lg(WIL_GC,'Sin riego (ocluido)','No supply (occluded)')+lg('#d9d2bd','Sustancia blanca (sin reparto)','White matter (not divided)');
  el.innerHTML=`<div class="mh"><b>${WT('Polígono de Willis y territorios','Circle of Willis and territories')}</b><span><button type="button" class="wmn" aria-label="${WT('Plegar o desplegar el panel','Fold or unfold the panel')}" aria-pressed="false">▾</button><button type="button" class="mx" aria-label="${WT('Cerrar','Close')}">×</button></span></div>
  <div class="mrow wr1"><span class="mq"><button type="button" data-v="bas">${WT('Basal','Basal')}</button><button type="button" data-v="det">${WT('Polígono','Circle')}</button><button type="button" data-v="lat">${WT('Lateral','Lateral')}</button><button type="button" data-v="sup">${WT('Superior','Superior')}</button></span><button type="button" id="wilTer" aria-pressed="false">${WT('Territorios','Territories')}</button><button type="button" id="wilFlow" aria-pressed="false">${WT('Flujo','Flow')}</button></div>
  <div class="mrow"><span class="mq">${[['','Sin corte','No cut'],['tra','Axial','Axial'],['fro','Coronal','Coronal'],['sag','Sagital','Sagittal']].map(q=>`<button type="button" data-cut="${q[0]}" aria-pressed="${q[0]===''}">${WT(q[1],q[2])}</button>`).join('')}</span></div>
  <div class="mrow"><label>${WT('Oclusión','Occlusion')}: <select id="wilOc"><option value="">${WT('ninguna','none')}</option>${oc}</select></label><label id="wilLadoL" hidden>${WT('Lado','Side')}: <select id="wilLado"><option value="der">${WT('derecho','right')}</option><option value="izq">${WT('izquierdo','left')}</option></select></label></div>
  <div id="wilDef" class="wdef" hidden></div>
  <div id="wilCutTx" class="mm" hidden></div><input type="range" id="wilRg" min="0" max="100" step="1" value="0" hidden aria-label="${WT('Posición del corte (mm)','Cut position (mm)')}">
  <canvas id="wilCv" width="520" height="300" hidden></canvas>
  <details class="wleg" ${isPhone()?'':'open'}><summary>${WT('Leyenda','Legend')}</summary><div class="wlgs">${leg}</div></details>
  <div id="wilInfo"><p class="mm">${WT('Toca una arteria del polígono para ver su territorio y su clínica; elígela en «Oclusión» (o tócala con «Territorios» activado) para apagar lo que riega.','Tap an artery of the circle to see its territory and clinical picture; choose it under “Occlusion” to switch off what it supplies.')}</p></div>
  <p class="mm wdis">${WT('Contenido educativo, pendiente de revisión profesional.','Educational content, pending professional review.')}</p>
  <details class="wvar"><summary>${WT('Variantes, aneurismas y avisos','Variants, aneurysms and notes')}</summary><p class="mm">${WT('Aneurismas del círculo: comunicante anterior 30–35 %; carótida interna, comunicante posterior y cerebral media, unos 20 % cada una (PRO p. 391). Variantes (PRO p. 375 D, según Lippert y Pabst): círculo completo, 40 %; apartado b de la lámina (variante de las cerebrales anteriores): sin confirmar, la copia no se lee bien; comunicante posterior débil o ausente en un lado, 10 %, y en los dos, 10 %; cerebral posterior desde la carótida interna en un lado, 10 %, y en los dos, 5 %; falta la comunicante anterior, 1 %. Las hipoplasias suelen tener poca importancia para la función normal. A1 hipoplásica: [sin confirmar en los libros consultados].','Aneurysms of the circle: anterior communicating 30–35 %; internal carotid, posterior communicating and middle cerebral about 20 % each (PRO p. 391). Variants (PRO p. 375 D, after Lippert and Pabst): complete circle, 40 %; item b of the plate (anterior cerebral variant): not confirmed, the copy is illegible; posterior communicating weak or absent on one side, 10 %, and on both, 10 %; posterior cerebral from the internal carotid on one side, 10 %, and on both, 5 %; anterior communicating absent, 1 %. Hypoplasias are usually of little importance for normal function. Hypoplastic A1: [unconfirmed in the reference books consulted].')}</p><small class="mnote">${WT('Los límites entre territorios son un reparto didáctico sobre el modelo (varían entre personas). La sustancia blanca del corte va en crema, igual en el 3D y en el dibujo, y no se reparte por territorio; en la cápsula interna, el brazo anterior y la rodilla son de la cerebral media y el brazo posterior de la coroidea anterior (PRO p. 379). Hipocampo (cerebral posterior): [sin confirmar]. En la amígdala solo se cita la coroidea anterior en la sustancia gris central (PRO p. 378).','The borders between territories are a didactic division on the model (they vary between people). The white matter of the section is cream, the same in 3D and in the drawing, and is not divided by territory; in the internal capsule the anterior limb and genu belong to the middle cerebral artery and the posterior limb to the anterior choroidal artery (PRO p. 379). Hippocampus (posterior cerebral): [unconfirmed]. For the amygdala the books only cite the anterior choroidal artery in the central grey matter (PRO p. 378).')}</small></details>`;
  stage.appendChild(el);el.scrollTop=0;WIL.cv=nitido(el.querySelector('#wilCv'));
  el.querySelector('.mx').onclick=wilClose;
  el.querySelector('.wmn').onclick=()=>{WIL.min=!WIL.min;el.classList.toggle('wmin',WIL.min);if(WIL.vis==='det'&&!WIL.min){/* el detalle se ve mejor con el panel plegado */}wilPanelAct();if(!WIL.cut)wilVista(WIL.vis||'bas');};
  el.querySelectorAll('[data-v]').forEach(b=>b.onclick=()=>{if(WIL.cut)wilCorte('');wilVista(b.dataset.v);});
  el.querySelectorAll('[data-cut]').forEach(b=>b.onclick=()=>wilCorte(b.dataset.cut));
  el.querySelector('#wilTer').onclick=()=>{WIL.ter=!WIL.ter;if(WIL.ter)wilUnmin();wilEstado();wilPanelAct();};
  el.querySelector('#wilFlow').onclick=()=>wilFlujo(!WIL.fl);
  el.querySelector('#wilRg').oninput=e=>wilCutMove(+e.target.value);
  el.querySelector('#wilOc').onchange=e=>wilOcluir(e.target.value);el.querySelector('#wilLado').onchange=e=>{WIL.lado=e.target.value;wilOcluir(WIL.occ?WIL.occ.k:'');};
  wilPanelAct();}
/* oclusión: apaga las arterias distales, pinta de gris su territorio y escribe el síndrome */
function wilOcluir(k,lado){if(!WIL.on)return;if(k)wilUnmin();const el=document.getElementById('wilPanel');if(lado)WIL.lado=lado;
  if(!k){WIL.occ=null;}else{WIL.occ={k,lado:WIL.lado};if(!WIL.ter&&!WIL.cut)WIL.ter=true;}
  if(el){el.querySelector('#wilOc').value=k||'';el.querySelector('#wilLado').value=WIL.lado;el.querySelector('#wilLadoL').hidden=!k||WIL_OC[k][4]==='bi';}
  wilEstado();wilPanelAct();wilDraw();wilInfo(k||null);}
function wilInfo(k,id){const el=document.getElementById('wilInfo'),df=document.getElementById('wilDef');if(!el)return;
  if(!k){if(df){df.hidden=true;df.innerHTML='';}el.innerHTML=`<p class="mm">${WT('Toca una arteria del polígono para ver su territorio y su clínica.','Tap an artery of the circle to see its territory and clinical picture.')}</p>`;return;}
  const d=WIL_OC[k],ip=d[4]!=='bi',ladoTxt=ip?(WIL.lado==='der'?WT('derecha','right'):WT('izquierda','left')):WT('ambos lados','both sides');
  const hemi=['ICA','ACA','M1','M2','LENT','ACP'].includes(k);
  const cuerpo=hemi?(WIL.lado==='der'?WT('izquierdo','left'):WT('derecho','right')):'';
  const kk=d[5]==='ACM'?'M1':d[5]==='ACM2'?'M2':d[5],t=WIL_TX[kk];
  /* el déficit va arriba, junto al selector, para que se vea sin desplazar el panel */
  if(df){df.hidden=false;df.innerHTML=`<p><b>${WT('Oclusión de','Occlusion of')} ${esc(WT(d[0],d[1]))} · ${ladoTxt}</b>${hemi?` → ${WT('déficit en el lado','deficit on the')} <b>${cuerpo}</b> ${WT('del cuerpo (contralateral)','side of the body (contralateral)')}`:''}</p>${t?`<p><b>${WT('Déficit','Deficit')}:</b> ${esc(WT(t[4],t[5]))}</p>`:''}`;}
  el.innerHTML=`${wilInfoTxt(kk,true)}<p class="mm">${WT('Lo apagado se ve en gris (peor caso, sin compensación). El polígono garantiza en muchos casos el aporte sanguíneo (PRO p. 374): la circulación colateral puede compensar la oclusión. La extensión real depende de si la oclusión es proximal o distal (PRO p. 393).','What is switched off is shown in grey (worst case, without compensation). The circle in many cases guarantees the blood supply (PRO p. 374): collateral circulation can compensate for the occlusion. The real extent depends on whether the occlusion is proximal or distal (PRO p. 393).')}</p>`;
  if(isPhone())setTimeout(()=>{try{viewOffset();}catch(e){}},0);}
const WIL_NT={n2964:['Hipocampo: el territorio de la cerebral posterior es [sin confirmar en los libros consultados].','Hippocampus: the posterior cerebral territory is [unconfirmed in the reference books consulted].'],n2963:null,n2966:['Amígdala: los libros citan la coroidea anterior solo en la sustancia gris central (PRO p. 378), no en la amígdala en concreto.','Amygdala: the books cite the anterior choroidal artery only in the central grey matter (PRO p. 378), not for the amygdala specifically.']};WIL_NT.n2963=WIL_NT.n2964;WIL_NT.n2965=WIL_NT.n2966;
/* clic en una arteria con la escena abierta: ficha de la arteria y, si hay territorios, la oclusión */
function wilPick(m){if(!WIL.on||!m||!m.userData.c)return false;const id=m.userData.c.id,g=WIL_ID2G[id];
  if(!g){const nt=WIL_NT[id];if(nt){const el=document.getElementById('wilInfo');if(el)el.innerHTML=`<p class="mm">${esc(WT(nt[0],nt[1]))}</p>`;}return false;}const k=g[0],lado=g[1];
  const el=document.getElementById('wilInfo');
  if(WIL_G2O[k]&&(WIL.ter||WIL.cut||WIL.occ)){wilOcluir(WIL_G2O[k],lado);return true;}
  if(el)el.innerHTML=wilInfoTxt(k);return true;}
/* ───── flujo: pulso que sale de las carótidas y las vertebrales ───── */
const WIL_ETAPA={};for(const k of ['ICA','VERT'])for(const l of ['der','izq'])for(const id of WIL_G[k][l])WIL_ETAPA[id]=0;
for(const k of ['M1','ACA','PCOA','BAS','PICA','ESP'])for(const l of ['der','izq'])for(const id of WIL_G[k][l])WIL_ETAPA[id]=1;
for(const k of ['ACP','AICA','SCA','PONT','LENT','ACOA'])for(const l of ['der','izq'])for(const id of WIL_G[k][l])WIL_ETAPA[id]=2;
for(const k of ['M2'])for(const l of ['der','izq'])for(const id of WIL_G[k][l])WIL_ETAPA[id]=3;
function wilFlujo(on){WIL.fl=on?1:0;clearInterval(WIL.flT);WIL.flS=-1;if(on){WIL.flS=0;WIL.flT=setInterval(()=>{if(!WIL.on){clearInterval(WIL.flT);return;}WIL.flS=(WIL.flS+1)%7;wilFlujoEstado();},520);}/* 7 pasos: carótidas y vertebrales, M1/ACA/comunicante posterior/basilar, ACP/SCA/AICA…, M2, y uno con todo lleno */
  wilFlujoEstado();wilPanelAct();}
function wilFlujoEstado(){if(!WIL.arts)return;for(const id of WIL.arts){const m=byId[id];if(!m)continue;const st='mc'+wilArtHex(id).slice(1);if(m.userData.ex!==st){m.userData.ex=st;refreshState(m);}}DRAW.force=true;}
function wilLinkTxt(){const b=document.querySelector('.wilink');if(b)b.innerHTML=`🫀 ${esc(WT('Polígono de Willis y territorios','Circle of Willis and territories'))}<span>${esc(WT('arterias cerebrales y su clínica','cerebral arteries and their clinical picture'))} →</span>`;}
/* ◆ fin del polígono de Willis */
