# Escribe piezas.json y fichas_nuevas.json. Fuente: id|es|en|la|grupo|esquema|citas|rev|origen y debajo Q/F/R/C con «es || en»
import json
P=lambda p:f'Prometheus, Cabeza, cuello y neuroanatomía, p. {p} (PDF {p+17})';L={'N148':'Netter, Atlas, lám. 148 (PDF 167)','N114':'Netter, Atlas, lám. 114 (PDF 133)','N115':'Netter, Atlas, lám. 115 (PDF 134)','W':'Istmo: división de Witelson (1989), no figura en los libros consultados'}
M='modelado: forma, límites y tamaño aproximados';A='cortado de la malla del atlas';E='esquema: número y calibre no reales'
TX='''
@hip_region|Hipotálamo (envoltura limpia)|Hypothalamus (clean envelope)|Hypothalamus|diencefalo|0|P348|0|A
Q El tejido del hipotálamo a un lado del tercer ventrículo, sin quiasma, fórnix ni cuerpo mamilar. || Hypothalamic tissue on one side of the third ventricle, without chiasm, fornix or mamillary body.
F Centro superior de las funciones vegetativas y del control hormonal. || Highest centre for autonomic functions and hormonal control.
R Debajo del tálamo, separado por el surco hipotalámico. || Below the thalamus, separated by the hypothalamic sulcus.
C Sus lesiones alteran temperatura, agua, apetito y hormonas. || Lesions disturb temperature, water balance, appetite and hormones.
@hip_preoptico|Núcleo preóptico|Preoptic nucleus|Nucleus preopticus|diencefalo|0|P348,P349|0|M
Q Grupo más anterior del hipotálamo, por encima del quiasma. || Most anterior group of the hypothalamus, above the chiasm.
F Mantiene constante la temperatura corporal. || Keeps body temperature constant.
R Delante del núcleo paraventricular. || In front of the paraventricular nucleus.
C Su lesión puede causar hipertermia central. || Its lesion may cause central hyperthermia.
@hip_supraquiasmatico|Núcleo supraquiasmático|Suprachiasmatic nucleus|Nucleus suprachiasmaticus|diencefalo|0|P479,P526|1|modelado y agrandado para que se vea; posición según su nombre y sus vías, sin lámina de detalle en los libros
Q Núcleo muy pequeño situado justo encima del quiasma óptico, junto al tercer ventrículo. || Very small nucleus just above the optic chiasm, beside the third ventricle.
F Marca el ritmo circadiano con la luz que recibe de la retina. || Sets the circadian rhythm using light signals from the retina.
R Recibe el tracto retinohipotalámico y conecta con el paraventricular; por esa vía influye en la epífisis. || Receives the retinohypothalamic tract and connects with the paraventricular nucleus, thereby influencing the pineal gland.
C En la app está agrandado: su tamaño real es menor. || Enlarged in the app: its real size is smaller.
@hip_supraoptico|Núcleo supraóptico|Supraoptic nucleus|Nucleus supraopticus|diencefalo|0|P348,P350|0|M
Q Núcleo alargado apoyado sobre el comienzo del tracto óptico. || Elongated nucleus lying on the start of the optic tract.
F Fabrica sobre todo hormona antidiurética (ADH). || Mainly produces antidiuretic hormone (ADH).
R Sus axones bajan por el infundíbulo hasta la neurohipófisis. || Its axons descend through the infundibulum to the neurohypophysis.
C Su lesión causa diabetes insípida. || Its lesion causes diabetes insipidus.
@hip_paraventricular|Núcleo paraventricular|Paraventricular nucleus|Nucleus paraventricularis|diencefalo|0|P348,P350|0|M
Q Lámina vertical de neuronas pegada a la pared del tercer ventrículo. || Vertical sheet of neurons against the wall of the third ventricle.
F Fabrica sobre todo oxitocina. || Mainly produces oxytocin.
R Encima y por dentro del supraóptico; delante de la columna del fórnix. || Above and medial to the supraoptic nucleus; in front of the column of the fornix.
C Con el supraóptico regula el agua: su lesión contribuye a la diabetes insípida. || With the supraoptic nucleus it regulates water: its lesion contributes to diabetes insipidus.
@hip_anterior|Núcleo anterior del hipotálamo|Anterior hypothalamic nucleus|Nucleus anterior hypothalami|diencefalo|0|P348,P349|1|modelado: los libros lo nombran, pero no dibujan su contorno
Q Núcleo de la región anterior, entre el paraventricular y el supraóptico. || Nucleus of the anterior region, between the paraventricular and supraoptic nuclei.
F Su estimulación excita el parasimpático [asignación por revisar]. || Its stimulation excites the parasympathetic system [assignment to be reviewed].
R Detrás del preóptico y delante del dorsomedial. || Behind the preoptic and in front of the dorsomedial nucleus.
C Contorno aproximado, pendiente de revisión. || Approximate outline, pending review.
@hip_dorsomedial|Núcleo dorsomedial|Dorsomedial nucleus|Nucleus dorsomedialis hypothalami|diencefalo|0|P348,P351|0|M
Q Núcleo del grupo medio (tuberal), por encima del ventromedial. || Nucleus of the middle (tuberal) group, above the ventromedial nucleus.
F Participa en la regulación hormonal de la adenohipófisis. || Takes part in the hormonal control of the adenohypophysis.
R Por dentro de la columna del fórnix, junto al tercer ventrículo. || Medial to the column of the fornix, beside the third ventricle.
C El fórnix separa esta zona medial del área lateral. || The fornix separates this medial zone from the lateral area.
@hip_ventromedial|Núcleo ventromedial|Ventromedial nucleus|Nucleus ventromedialis hypothalami|diencefalo|0|P348,P349|1|M
Q Núcleo redondeado del grupo medio, bajo el dorsomedial. || Rounded nucleus of the middle group, below the dorsomedial nucleus.
F Pertenece al grupo tuberal, que regula la adenohipófisis; se le atribuye la saciedad [asignación por revisar]. || Belongs to the tuberal group, which controls the adenohypophysis; satiety is attributed to it [assignment to be reviewed].
R Detrás del quiasma, por encima del arqueado. || Behind the chiasm, above the arcuate nucleus.
C La lesión del segmento medial del hipotálamo lleva al sobrepeso. || Lesion of the medial segment of the hypothalamus leads to overweight.
@hip_arqueado|Núcleo arqueado (infundibular)|Arcuate (infundibular) nucleus|Nucleus arcuatus|diencefalo|0|N148,P348,P351|0|M
Q Franja delgada en el suelo del tercer ventrículo, sobre el infundíbulo. || Thin strip in the floor of the third ventricle, above the infundibulum.
F Envía hormonas reguladoras a los capilares del infundíbulo. || Sends regulating hormones to the capillaries of the infundibulum.
R De él sale el tracto tuberoinfundibular. || The tuberoinfundibular tract arises here.
C Une el control nervioso con la adenohipófisis. || Links neural control to the adenohypophysis.
@hip_posterior|Núcleo posterior del hipotálamo|Posterior hypothalamic nucleus|Nucleus posterior hypothalami|diencefalo|0|P348,P349|0|M
Q Núcleo situado por encima y delante del cuerpo mamilar. || Nucleus above and in front of the mamillary body.
F Su estimulación activa el simpático (zona dinamógena). || Its stimulation activates the sympathetic system (dynamogenic zone).
R Detrás de la columna del fórnix. || Behind the column of the fornix.
C Su lesión puede causar hipotermia. || Its lesion may cause hypothermia.
@hip_lateral|Área hipotalámica lateral|Lateral hypothalamic area|Area hypothalamica lateralis|diencefalo|0|P348,P349|1|modelado: es un área sin límites netos, el contorno es orientativo
Q Zona por fuera del fórnix, sin núcleos bien delimitados. || Zone lateral to the fornix, without sharply defined nuclei.
F Interviene en el apetito (segmento lateral). || Involved in appetite (lateral segment).
R Entre la columna del fórnix y la cápsula interna; el tracto óptico queda debajo. || Between the column of the fornix and the internal capsule; the optic tract lies below.
C Su lesión causa falta de apetito y adelgazamiento. || Its lesion causes loss of appetite and weight loss.
@hip_mamilar_medial|Núcleo mamilar medial|Medial mamillary nucleus|Nucleus mammillaris medialis|diencefalo|0|P348,P542|0|cuerpo mamilar del atlas, dividido; límite entre los dos núcleos aproximado
Q Masa principal del cuerpo mamilar. || Main mass of the mamillary body.
F Recibe el fórnix y envía el fascículo mamilotalámico: circuito límbico de la memoria. || Receives the fornix and sends the mamillothalamic tract: limbic memory circuit.
R La columna del fórnix termina dentro de él. || The column of the fornix ends inside it.
C Se daña en el síndrome de Korsakow (falta de vitamina B1). || Damaged in Korsakoff syndrome (vitamin B1 deficiency).
@hip_mamilar_lateral|Núcleo mamilar lateral|Lateral mamillary nucleus|Nucleus mammillaris lateralis|diencefalo|0|P542|1|cuerpo mamilar del atlas, dividido; límite entre los dos núcleos aproximado
Q Núcleo pequeño en la cara externa del cuerpo mamilar. || Small nucleus on the outer side of the mamillary body.
F Forma parte de las conexiones límbicas del cuerpo mamilar. || Part of the limbic connections of the mamillary body.
R Por fuera del núcleo mamilar medial. || Lateral to the medial mamillary nucleus.
C Límite aproximado, pendiente de revisión. || Approximate boundary, pending review.
@hip_infundibulo*|Infundíbulo (tallo hipofisario)|Infundibulum (pituitary stalk)|Infundibulum|diencefalo|0|P350,N148|0|modelado sobre la malla del atlas
Q Tallo que baja desde el suelo del tercer ventrículo hasta la hipófisis. || Stalk running from the floor of the third ventricle to the pituitary.
F Lleva los axones hacia la neurohipófisis y los vasos porta hacia la adenohipófisis. || Carries axons to the neurohypophysis and portal vessels to the adenohypophysis.
R Detrás del quiasma; contiene el receso infundibular. || Behind the chiasm; contains the infundibular recess.
C Su sección interrumpe el control hipotalámico de la hipófisis. || Cutting it interrupts hypothalamic control of the pituitary.
@hip_adenohipofisis*|Adenohipófisis (lóbulo anterior y porción tuberal)|Adenohypophysis (anterior lobe and pars tuberalis)|Adenohypophysis|diencefalo|0|P350,P351|0|contorno del atlas; reparto entre lóbulos modelado
Q Parte glandular y mayor de la hipófisis; la porción tuberal sube por delante del tallo. || Glandular and larger part of the pituitary; the pars tuberalis climbs in front of the stalk.
F Produce y libera las hormonas hipofisarias bajo control del hipotálamo. || Produces and releases pituitary hormones under hypothalamic control.
R En la silla turca, sobre el seno esfenoidal. || In the sella turcica, above the sphenoidal sinus.
C El seno esfenoidal es la vía de acceso para operar sus tumores. || The sphenoidal sinus is the surgical route to its tumours.
@hip_porcion_intermedia*|Porción intermedia de la hipófisis|Pars intermedia of the pituitary|Pars intermedia|diencefalo|0|P350|0|modelado: espesor aumentado para que se vea
Q Lámina delgada entre los lóbulos anterior y posterior. || Thin sheet between the anterior and posterior lobes.
F Pertenece a la adenohipófisis. || Belongs to the adenohypophysis.
R Puede contener quistes coloides. || May contain colloid cysts.
C El espesor está aumentado para distinguirla. || Its thickness is increased so it can be seen.
@hip_neurohipofisis*|Neurohipófisis (lóbulo posterior)|Neurohypophysis (posterior lobe)|Neurohypophysis|diencefalo|0|P350|0|contorno del atlas; reparto entre lóbulos modelado
Q Lóbulo posterior, prolongación del diencéfalo. || Posterior lobe, an extension of the diencephalon.
F Libera ADH y oxitocina, que se fabrican en el hipotálamo. || Releases ADH and oxytocin, which are made in the hypothalamus.
R Unida al hipotálamo por el infundíbulo. || Joined to the hypothalamus by the infundibulum.
C Si faltan sus hormonas aparece diabetes insípida. || Lack of its hormones leads to diabetes insipidus.
@hip_tracto_paraventriculohipofisario|Tracto paraventriculohipofisario|Paraventriculohypophysial tract|Tractus paraventriculohypophysialis|diencefalo|1|P350,N148|0|E
Q Axones que van del núcleo paraventricular a la neurohipófisis. || Axons from the paraventricular nucleus to the neurohypophysis.
F Transportan sobre todo oxitocina. || Mainly carry oxytocin.
R Bajan junto al tercer ventrículo y por el infundíbulo. || They descend beside the third ventricle and through the infundibulum.
C Esquema: el número y el grosor de las fibras no son reales. || Diagram: number and thickness of fibres are not real.
@hip_tracto_supraopticohipofisario|Tracto supraopticohipofisario|Supraopticohypophysial tract|Tractus supraopticohypophysialis|diencefalo|1|P349,P350,N148|0|E
Q Axones que van del núcleo supraóptico a la neurohipófisis. || Axons from the supraoptic nucleus to the neurohypophysis.
F Transportan sobre todo ADH. || Mainly carry ADH.
R Rodean el quiasma por detrás y bajan por el infundíbulo. || They pass behind the chiasm and descend through the infundibulum.
C Su interrupción causa diabetes insípida. Esquema. || Its interruption causes diabetes insipidus. Diagram.
@hip_tracto_tuberoinfundibular|Tracto tuberoinfundibular|Tuberoinfundibular tract|Tractus tuberoinfundibularis|diencefalo|1|P351,N148|0|E
Q Axones cortos del núcleo arqueado y vecinos hasta los capilares del infundíbulo. || Short axons from the arcuate and nearby nuclei to the capillaries of the infundibulum.
F Vierten liberinas y estatinas en la sangre portal. || They release liberins and statins into portal blood.
R No llega a la neurohipófisis. || It does not reach the neurohypophysis.
C Esquema: fibras no reales en número. || Diagram: number of fibres is not real.
@hip_arteria_hipofisaria_superior|Arteria hipofisaria superior|Superior hypophysial artery|Arteria hypophysialis superior|diencefalo|1|P351|0|E
Q Rama arterial que alimenta la red capilar del infundíbulo. || Arterial branch supplying the capillary network of the infundibulum.
F Inicia la circulación portal hipofisaria. || Starts the hypophysial portal circulation.
R Llega por los dos lados del tallo. || Reaches the stalk from both sides.
C La hipofisaria inferior, no dibujada, aporta cerca del 20 % del riego de la hipófisis. || The inferior hypophysial artery, not drawn, supplies about 20% of pituitary blood.
@hip_porta_red_primaria*|Red capilar primaria (sistema porta)|Primary capillary network (portal system)|Rete capillare primarium|diencefalo|1|P351|0|E
Q Capilares que rodean el infundíbulo. || Capillaries surrounding the infundibulum.
F Recogen las hormonas reguladoras del hipotálamo. || They collect the hypothalamic regulating hormones.
R Nacen de las arterias hipofisarias superiores. || They arise from the superior hypophysial arteries.
C Esquema de la red. || Diagram of the network.
@hip_porta_venas*|Venas porta hipofisarias|Hypophysial portal veins|Venae portales hypophysiales|diencefalo|1|P351|0|E
Q Venas que bajan por el tallo entre las dos redes capilares. || Veins descending along the stalk between the two capillary networks.
F Llevan las hormonas reguladoras a la adenohipófisis. || They carry the regulating hormones to the adenohypophysis.
R Discurren por la cara anterior y lateral del tallo. || They run on the front and sides of the stalk.
C El sistema portal aporta cerca del 80 % del riego de la hipófisis. || The portal system supplies about 80% of pituitary blood.
@hip_porta_red_secundaria*|Red capilar secundaria (sistema porta)|Secondary capillary network (portal system)|Rete capillare secundarium|diencefalo|1|P351|0|E
Q Segunda red de capilares, dentro del lóbulo anterior. || Second capillary network, inside the anterior lobe.
F Reparte las liberinas y estatinas entre las células glandulares. || Distributes liberins and statins to the glandular cells.
R Continúa las venas porta. || Continues from the portal veins.
C Es una segunda red capilar en serie, como en el hígado. || It is a second capillary network in series, as in the liver.
@cbl_ant_vermis*|Lóbulo anterior: vermis|Anterior lobe: vermis|Lobus cerebelli anterior: vermis|cerebelo|0|P368,P372,N114|0|A
Q Língula, lobulillo central y culmen. || Lingula, central lobule and culmen.
F Espinocerebelo: controla el tono muscular. || Spinocerebellum: controls muscle tone.
R La fisura prima lo separa del lóbulo posterior. || The primary fissure separates it from the posterior lobe.
C Su lesión causa ataxia marcada de las piernas. || Its lesion causes marked ataxia of the legs.
@cbl_ant|Lóbulo anterior: hemisferio|Anterior lobe: hemisphere|Lobus cerebelli anterior: hemispherium|cerebelo|0|N114,P368|0|A
Q Ala del lobulillo central y lobulillo cuadrangular anterior. || Wing of the central lobule and anterior quadrangular lobule.
F Recibe información de las extremidades y ajusta su tono. || Receives information from the limbs and adjusts their tone.
R Delante de la fisura prima, junto al mesencéfalo. || In front of the primary fissure, next to the midbrain.
C Se afecta junto con el vermis anterior. || Affected together with the anterior vermis.
@cbl_post_vermis*|Lóbulo posterior: vermis|Posterior lobe: vermis|Lobus cerebelli posterior: vermis|cerebelo|0|N114,P372|0|A
Q Declive, folium, túber, pirámide y úvula. || Declive, folium, tuber, pyramis and uvula.
F Controla la postura y los movimientos del tronco. || Controls posture and trunk movements.
R Entre los dos hemisferios, en la línea media. || Between the two hemispheres, in the midline.
C Su lesión altera el equilibrio del tronco y el habla. || Its lesion disturbs trunk balance and speech.
@cbl_post|Lóbulo posterior: hemisferio|Posterior lobe: hemisphere|Lobus cerebelli posterior: hemispherium|cerebelo|0|N114,P372|0|A
Q La parte mayor del cerebelo: simple, semilunares, grácil, digástrico y amígdala. || The largest part of the cerebellum: simple, semilunar, gracile and biventral lobules, and tonsil.
F Pontocerebelo: ejecución dirigida y precisa de los movimientos. || Pontocerebellum: goal-directed, precise execution of movements.
R Recibe del córtex cerebral contralateral por el puente. || Receives from the contralateral cerebral cortex via the pons.
C Su lesión causa dismetría, temblor de intención e hipotonía. || Its lesion causes dysmetria, intention tremor and hypotonia.
@cbl_nodulo*|Nódulo (lóbulo floculonodular)|Nodule (flocculonodular lobe)|Nodulus vermis|cerebelo|0|N114,P368,P372|0|A
Q Extremo inferior y anterior del vermis. || Lower anterior end of the vermis.
F Con el flóculo mantiene el equilibrio (vestibulocerebelo). || With the flocculus it maintains balance (vestibulocerebellum).
R Se apoya en el velo medular inferior, techo del cuarto ventrículo. || Rests on the inferior medullary velum, roof of the fourth ventricle.
C Su lesión causa ataxia del tronco, vértigo y nistagmo. || Its lesion causes trunk ataxia, vertigo and nystagmus.
@cbl_floculo|Flóculo (lóbulo floculonodular)|Flocculus (flocculonodular lobe)|Flocculus|cerebelo|0|N114,P372|0|A
Q Lobulillo pequeño junto al pedúnculo medio. || Small lobule beside the middle peduncle.
F Equilibrio y motricidad ocular. || Balance and eye movements.
R La fisura posterolateral lo separa del lóbulo posterior. || The posterolateral fissure separates it from the posterior lobe.
C Su lesión causa trastornos oculomotores y nistagmo. || Its lesion causes oculomotor disturbances and nystagmus.
@cbl_sustancia_blanca|Sustancia blanca del cerebelo|White matter of the cerebellum|Corpus medullare cerebelli|cerebelo|0|P368|1|modelado: relleno del hueco entre los lobulillos del atlas, sin las láminas que entran en cada folia
Q Centro de fibras que rodea a los núcleos cerebelosos. || Core of fibres surrounding the cerebellar nuclei.
F Lleva las aferencias a la corteza y las órdenes a los núcleos. || Carries afferents to the cortex and commands to the nuclei.
R Se continúa con los tres pedúnculos. || Continuous with the three peduncles.
C El número y la forma de las ramas entre las folias son esquemáticos. || The number and shape of the branches between the folia are schematic.
@cbl_pedunculo_superior|Pedúnculo cerebeloso superior (desde el hilio del dentado)|Superior cerebellar peduncle (from the dentate hilum)|Pedunculus cerebellaris superior|cerebelo|0|P371,N114|0|pieza del atlas (n3295/n3377) recortada para que salga del hilio del dentado
Q Une el cerebelo con el mesencéfalo. || Joins the cerebellum to the midbrain.
F Lleva sobre todo las salidas del cerebelo: núcleo rojo y tálamo. || Mainly carries cerebellar output: red nucleus and thalamus.
R Sale del hilio del núcleo dentado y bordea el cuarto ventrículo. || Leaves the hilum of the dentate nucleus and borders the fourth ventricle.
C Se cruza en el mesencéfalo (decusación). || Crosses in the midbrain (decussation).
@cbl_pedunculo_medio|Pedúnculo cerebeloso medio|Middle cerebellar peduncle|Pedunculus cerebellaris medius|cerebelo|0|P361,P371,N115|0|M
Q El más grueso de los tres: une el puente con el hemisferio. || The thickest of the three: joins the pons to the hemisphere.
F Solo lleva aferencias: fibras pontocerebelosas que ya han cruzado. || Carries afferents only: pontocerebellar fibres that have already crossed.
R Lateral a los otros dos pedúnculos, entre el lóbulo anterior y el flóculo. || Lateral to the other two peduncles, between the anterior lobe and the flocculus.
C Su lesión causa ataxia del mismo lado. || Its lesion causes ataxia on the same side.
@cbl_pedunculo_inferior|Pedúnculo cerebeloso inferior|Inferior cerebellar peduncle|Pedunculus cerebellaris inferior|cerebelo|0|P361,P371,N115|0|M
Q Cordón que sube del bulbo al cerebelo. || Cord rising from the medulla to the cerebellum.
F Trae la propiocepción y las fibras de la oliva y vestibulares. || Brings proprioception and olivary and vestibular fibres.
R Por detrás de la oliva, entre el pedúnculo medio y el superior. || Behind the olive, between the middle and superior peduncles.
C Su lesión causa ataxia del mismo lado. || Its lesion causes ataxia on the same side.
@cbl_nucleo_dentado|Núcleo dentado|Dentate nucleus|Nucleus dentatus|cerebelo|0|P368,P372|0|modelado: lámina plegada con hilio; el número de pliegues no es real
Q El mayor de los núcleos cerebelosos: una lámina plegada en forma de bolsa. || The largest cerebellar nucleus: a folded sheet shaped like a bag.
F Influye en la planificación y programación del movimiento. || Influences the planning and programming of movement.
R En el hemisferio; por su hilio sale el pedúnculo superior. || In the hemisphere; the superior peduncle leaves through its hilum.
C Sus lesiones causan temblor de intención y dismetría. || Its lesions cause intention tremor and dysmetria.
@cbl_nucleo_emboliforme|Núcleo emboliforme|Emboliform nucleus|Nucleus emboliformis|cerebelo|0|P368,P372|0|M
Q Núcleo alargado junto al hilio del dentado (interpósito anterior). || Elongated nucleus beside the dentate hilum (anterior interposed nucleus).
F Actúa sobre los músculos por los sistemas descendentes laterales. || Acts on muscles through the lateral descending systems.
R Entre el dentado y los globosos. || Between the dentate and globose nuclei.
C Recibe de la porción intermedia del hemisferio. || Receives from the intermediate part of the hemisphere.
@cbl_nucleo_globoso|Núcleos globosos|Globose nuclei|Nuclei globosi|cerebelo|0|P368,P372|0|modelado: los grupos se dibujan unidos en una pieza
Q Pequeños grupos redondeados (interpósito posterior). || Small rounded groups (posterior interposed nucleus).
F Actúan sobre los músculos por los sistemas descendentes laterales. || They act on muscles through the lateral descending systems.
R Entre el emboliforme y el fastigio. || Between the emboliform and fastigial nuclei.
C Se dibujan unidos; en realidad son varios grupos. || Drawn joined; in reality there are several groups.
@cbl_nucleo_fastigio|Núcleo del fastigio|Fastigial nucleus|Nucleus fastigii|cerebelo|0|P368,P372|0|M
Q El más medial de los núcleos, junto a la línea media. || The most medial of the nuclei, next to the midline.
F Actúa sobre la postura por los sistemas descendentes mediales. || Acts on posture through the medial descending systems.
R Sobre el techo del cuarto ventrículo; recibe del vermis. || Above the roof of the fourth ventricle; receives from the vermis.
C Su circuito se afecta en la ataxia del tronco. || Its circuit is affected in trunk ataxia.
@cal_rostro*|Cuerpo calloso: rostro (pico)|Corpus callosum: rostrum|Rostrum corporis callosi|comisuras|0|P331|1|A
Q Extremo delgado que sigue a la rodilla hacia abajo y atrás. || Thin end continuing from the genu down and back.
F Une zonas inferiores de los lóbulos frontales. || Joins lower parts of the frontal lobes.
R Llega hasta cerca de la comisura anterior. || Reaches close to the anterior commissure.
C Límite con la rodilla convencional. || Boundary with the genu is conventional.
@cal_rodilla*|Cuerpo calloso: rodilla|Corpus callosum: genu|Genu corporis callosi|comisuras|0|P331,P335|0|A
Q Curva anterior del cuerpo calloso. || Anterior bend of the corpus callosum.
F Une los lóbulos frontales (fórceps menor). || Joins the frontal lobes (minor forceps).
R Delante de los cuernos frontales de los ventrículos laterales. || In front of the frontal horns of the lateral ventricles.
C Se secciona en la callosotomía completa. || Divided in complete callosotomy.
@cal_tronco*|Cuerpo calloso: tronco (cuerpo)|Corpus callosum: trunk (body)|Truncus corporis callosi|comisuras|0|P331,P335,P496|0|A
Q Parte media y más larga. || Middle and longest part.
F Une áreas frontales y parietales de los dos hemisferios. || Joins frontal and parietal areas of both hemispheres.
R Forma el techo de los ventrículos laterales; debajo están el septum y el fórnix. || Forms the roof of the lateral ventricles; the septum and fornix lie below.
C Su sección desconecta los dos hemisferios (cerebro dividido). || Its division disconnects the two hemispheres (split brain).
@cal_istmo*|Cuerpo calloso: istmo|Corpus callosum: isthmus|Isthmus corporis callosi|comisuras|0|W|1|cortado de la malla del atlas; límites entre el tercio y el quinto posteriores
Q Zona estrecha entre el tronco y el esplenio. || Narrow zone between the trunk and the splenium.
F Se le atribuyen fibras parietales y temporales posteriores [sin confirmar en los libros]. || Posterior parietal and temporal fibres are attributed to it [not confirmed in the textbooks].
R Donde el fórnix se acerca al cuerpo calloso. || Where the fornix approaches the corpus callosum.
C División convencional, pendiente de revisión. || Conventional division, pending review.
@cal_esplenio*|Cuerpo calloso: esplenio (rodete)|Corpus callosum: splenium|Splenium corporis callosi|comisuras|0|P331,P335,P496|1|A
Q Extremo posterior, el más grueso. || Posterior end, the thickest part.
F Une los lóbulos occipitales y áreas visuales (fórceps mayor). || Joins the occipital lobes and visual areas (major forceps).
R Por encima de la glándula pineal y los colículos. || Above the pineal gland and the colliculi.
C Su lesión impide que la información visual pase al otro hemisferio. || Its lesion stops visual information reaching the other hemisphere.
'''
F=[];Z=[]
for l in TX.strip().split('\n'):
    if l[0]=='@':
        i,es,en,la,g,e,c,rev,o=l[1:].split('|');o={'M':M,'A':A,'E':E}.get(o,o);cita='; '.join(L[x] if x in L else P(int(x[1:])) for x in c.split(','));ids=[i[:-1]] if i[-1]=='*' else [i+'_d',i+'_i']
        f={'id':ids[0]} if len(ids)==1 else {'ids':ids};f.update(g=g,es=es,en=en,la=la,que={},funcion={},rel={},clinica={},cita=cita,rev=int(rev),origen=o);F.append(f)
        for x in ids:
            s=x[-2:] if len(ids)>1 else '';Z.append(dict(id=x,es=es+{'_d':' (derecho)','_i':' (izquierdo)','':''}[s],en=en+{'_d':' (right)','_i':' (left)','':''}[s],la=la,grupo=g,esquema=bool(int(e)),cita=cita,origen=o))
    else: a,b=l[2:].split(' || ');f[{'Q':'que','F':'funcion','R':'rel','C':'clinica'}[l[0]]]={'es':a,'en':b}
T='X:/tmp/corpus-v173/DISECAR/mallas_cerebro/'
json.dump({'o':'cerebro','piezas':F},open(T+'fichas_nuevas.json','w',encoding='utf8'),ensure_ascii=False,indent=1);json.dump(Z,open(T+'piezas.json','w',encoding='utf8'),ensure_ascii=False,indent=1)
g={p['id'] for p in json.load(open(T+'trab/piezas.json'))};z={p['id'] for p in Z};print(len(F),'fichas',len(Z),'piezas; sin ficha',g-z,'; sin malla',z-g,'; incompletas',[f['es'] for f in F if not all(f[k].get('en') for k in('que','funcion','rel','clinica'))])
