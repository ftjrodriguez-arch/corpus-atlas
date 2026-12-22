#!/usr/bin/env python3
"""B11.1 · Añade al catálogo las piezas transferidas (ids k1…, tools/neuro/piezas.json) y sus fichas en español e inglés.
Uso (desde la raíz): python tools/neuro/catalogo.py   (se puede repetir: no duplica). Solo español e inglés.
Todo el contenido clínico está PENDIENTE DE REVISIÓN PROFESIONAL. «[sin confirmar]» = sin cita en los libros del usuario.
PRO = Prometheus, Cabeza, cuello y neuroanatomía (página impresa = archivo − 17)."""
import json, os
AQUI = os.path.dirname(os.path.abspath(__file__))
P = json.load(open(os.path.join(AQUI, 'piezas.json'), encoding='utf-8'))
fem = json.load(open('data/fem.json', encoding='utf-8'))
FC = {r[0]: r for r in fem['cat']}
CFG = dict(ensure_ascii=False, separators=(',', ':'))
SC = ' [sin confirmar]'; SCE = ' [unconfirmed]'; PR = ' Pendiente de revisión profesional.'; PRE = ' Pending professional review.'
# nombre inglés → (tipo es, tipo en, desc es, función es, clínica es, desc en, función en, clínica en)
F = {
 'Anterior nuclei of thalamus': ('núcleo talámico', 'thalamic nucleus',
  'Grupo anterior del tálamo (núcleos específicos): recibe las aferencias del cuerpo mamilar por el fascículo mamilotalámico (de Vicq-d\'Azyr) y se conecta con el giro cingular (PRO pp. 344, 346 B, 347).',
  'Relevo del circuito límbico (cuerpo mamilar → núcleo anterior → giro cingular) (PRO p. 346 B).', 'Sin signo clínico propio citado en los libros del usuario' + SC + '.' + PR,
  'Anterior group of the thalamus (specific nuclei): it receives the afferents of the mammillary body through the mammillothalamic fasciculus (Vicq d\'Azyr) and connects with the cingulate gyrus (PRO pp. 344, 346 B, 347).',
  'Relay of the limbic circuit (mammillary body → anterior nucleus → cingulate gyrus) (PRO p. 346 B).', 'No clinical sign of its own cited in the user\'s books' + SCE + '.' + PRE),
 'Lateral dorsal nucleus of thalamus': ('núcleo talámico', 'thalamic nucleus',
  'Núcleo dorsal lateral: forma con el lateral posterior el grupo de núcleos laterales, segmento dorsal del grupo ventrolateral; recibe sus aferencias de otros núcleos talámicos (núcleo de integración) y sus eferencias terminan en el lóbulo parietal (PRO p. 347 C).',
  'Integración de la información talámica hacia el lóbulo parietal (PRO p. 347 C).', 'Sin signo clínico citado' + SC + '.' + PR,
  'Lateral dorsal nucleus: with the lateral posterior nucleus it forms the lateral nuclear group, the dorsal segment of the ventrolateral group; it receives its afferents from other thalamic nuclei (integration nucleus) and its efferents end in the parietal lobe (PRO p. 347 C).',
  'Integration of thalamic information towards the parietal lobe (PRO p. 347 C).', 'No clinical sign cited' + SCE + '.' + PRE),
 'Lateral posterior nucleus of thalamus': ('núcleo talámico', 'thalamic nucleus',
  'Núcleo lateral posterior: junto con el dorsal lateral forma el grupo lateral; recibe aferencias de otros núcleos talámicos y proyecta al lóbulo parietal (PRO p. 347 C).',
  'Integración de la información talámica hacia el lóbulo parietal (PRO p. 347 C).', 'Sin signo clínico citado' + SC + '.' + PR,
  'Lateral posterior nucleus: with the lateral dorsal nucleus it forms the lateral group; it receives afferents from other thalamic nuclei and projects to the parietal lobe (PRO p. 347 C).',
  'Integration of thalamic information towards the parietal lobe (PRO p. 347 C).', 'No clinical sign cited' + SCE + '.' + PRE),
 'Mediodorsal nucleus of thalamus': ('núcleo talámico', 'thalamic nucleus',
  'Núcleo medial dorsal (grupo medial): recibe aferencias de los núcleos ventrales e intralaminares, del hipotálamo, del mesencéfalo y del pálido; sus eferencias se dirigen al lóbulo frontal y al córtex premotor (PRO p. 347 C).',
  'Conexión con el lóbulo frontal y el córtex premotor (PRO p. 347 C).', 'La destrucción de estas vías provoca el síndrome del lóbulo frontal, con trastornos de la personalidad (PRO p. 347 C).' + PR,
  'Mediodorsal nucleus (medial group): it receives afferents from the ventral and intralaminar thalamic nuclei, the hypothalamus, the midbrain and the pallidum; its efferents go to the frontal lobe and the premotor cortex (PRO p. 347 C).',
  'Connection with the frontal lobe and the premotor cortex (PRO p. 347 C).', 'Destruction of these pathways causes the frontal lobe syndrome, with personality disorders (PRO p. 347 C).' + PRE),
 'Nucleus reuniens of thalamus': ('núcleo talámico', 'thalamic nucleus',
  'Núcleo reuniens (medioventral): pertenece a los núcleos de la línea media («núcleos medianos»), pequeños grupos celulares a lo largo de la pared del III ventrículo (PRO p. 345 F). Sus conexiones concretas: ' + 'sin confirmar.',
  'Los núcleos medianos son núcleos inespecíficos (PRO p. 345 F). Función del reuniens' + SC + '.', 'Sin signo clínico citado' + SC + '.' + PR,
  'Nucleus reuniens: one of the midline nuclei ("median nuclei"), small cell groups along the wall of the third ventricle (PRO p. 345 F). Its specific connections: unconfirmed.',
  'The median nuclei are non-specific nuclei (PRO p. 345 F). Function of the reuniens' + SCE + '.', 'No clinical sign cited' + SCE + '.' + PRE),
 'Midline nuclei of thalamus': ('núcleo talámico', 'thalamic nucleus',
  'Núcleos de la sustancia gris talámica central (núcleos medianos): pequeños grupos de células a lo largo de la pared del III ventrículo; son núcleos inespecíficos (PRO p. 345 F).',
  'Proyectan al tronco del encéfalo, a otros núcleos del diencéfalo y al cuerpo estriado, sin conexión directa con el córtex (PRO p. 345 F).', 'Sin signo clínico citado' + SC + '.' + PR,
  'Nuclei of the central thalamic grey matter (median nuclei): small cell groups along the wall of the third ventricle; they are non-specific nuclei (PRO p. 345 F).',
  'They project to the brainstem, to other diencephalic nuclei and to the striatum, without direct connection with the cortex (PRO p. 345 F).', 'No clinical sign cited' + SCE + '.' + PRE),
 'Pulvinar of thalamus': ('núcleo talámico', 'thalamic nucleus',
  'Pulvinar: el mayor grupo de núcleos del tálamo (grupo dorsal); recibe aferencias de otros núcleos talámicos, sobre todo intralaminares, y sus eferencias terminan en las áreas de asociación de los lóbulos parietal y occipital, con las que mantiene conexiones recíprocas (PRO p. 347 C).',
  'Integración con las áreas de asociación parietal y occipital (PRO p. 347 C).', 'Sin signo clínico citado' + SC + '.' + PR,
  'Pulvinar: the largest nuclear group of the thalamus (dorsal group); it receives afferents from other thalamic nuclei, mainly intralaminar, and its efferents end in the association areas of the parietal and occipital lobes, with which it has reciprocal connections (PRO p. 347 C).',
  'Integration with the parietal and occipital association areas (PRO p. 347 C).', 'No clinical sign cited' + SCE + '.' + PRE),
 'Ventral anterior nucleus of thalamus': ('núcleo talámico', 'thalamic nucleus',
  'Núcleo ventral anterior: núcleo específico del grupo ventrolateral (PRO p. 345 D). Sus conexiones con el pálido y el córtex premotor: ' + 'sin confirmar en el texto del libro.',
  'Parte del bucle de los núcleos basales con el córtex motor (PRO p. 346 A, esquema)' + SC + '.', 'Su afectación depende de las lesiones del sistema motor (PRO p. 346 A, a propósito del ventral lateral)' + SC + '.' + PR,
  'Ventral anterior nucleus: specific nucleus of the ventrolateral group (PRO p. 345 D). Its connections with the pallidum and the premotor cortex: unconfirmed in the text of the book.',
  'Part of the loop of the basal nuclei with the motor cortex (PRO p. 346 A, diagram)' + SCE + '.', 'Its involvement depends on lesions of the motor system (PRO p. 346 A, about the ventral lateral nucleus)' + SCE + '.' + PRE),
 'Ventral lateral nucleus of thalamus': ('núcleo talámico', 'thalamic nucleus',
  'Núcleo ventral lateral (VL): termina en él el pedúnculo cerebeloso superior cruzado (postura, coordinación y tono muscular) y proyecta a las áreas corticales somatomotoras (área 6); en la parte lateral están las neuronas de las extremidades y en la medial las de la cabeza (PRO pp. 345 E, 346 A, 347 D).',
  'Relevo cerebelo/pálido → córtex premotor (áreas 6aα y 6aβ); forma un bucle de autorregulación con las áreas corticales motoras (PRO pp. 346 A, 347 D).', 'Su afectación está determinada por las lesiones del sistema motor (PRO p. 346 A).' + PR,
  'Ventral lateral nucleus (VL): the crossed superior cerebellar peduncle ends in it (posture, coordination and muscle tone) and it projects to the somatomotor cortical areas (area 6); the limb neurons are in the lateral part and the head neurons in the medial part (PRO pp. 345 E, 346 A, 347 D).',
  'Cerebellum/pallidum → premotor cortex relay (areas 6aα and 6aβ); it forms a self-regulating loop with the cortical motor areas (PRO pp. 346 A, 347 D).', 'Its involvement is determined by lesions of the motor system (PRO p. 346 A).' + PRE),
 'Ventral posterolateral nucleus of thalamus': ('núcleo talámico', 'thalamic nucleus',
  'Núcleo ventral posterolateral (VPL): en él hace sinapsis la tercera neurona de la sensibilidad del cuerpo: termina el lemnisco medial (posición, vibración, presión, discriminación y tacto desde los núcleos grácil y cuneiforme) y el tracto espinotalámico lateral (dolor y temperatura); proyecta al córtex somatosensitivo (PRO pp. 345 E, 346 A, 347).',
  'Relevo sensitivo del tronco y las extremidades hacia el giro poscentral (PRO pp. 346 A, 347 D).', 'Su lesión produce trastornos contralaterales de la sensibilidad superficial y profunda, con parestesias y sensación de pesadez; si se lesionan las porciones basales aparece el «dolor talámico» (PRO p. 346 A).' + PR,
  'Ventral posterolateral nucleus (VPL): the third neuron of body sensation synapses here: the medial lemniscus ends in it (position, vibration, pressure, discrimination and touch from the gracile and cuneate nuclei) and so does the lateral spinothalamic tract (pain and temperature); it projects to the somatosensory cortex (PRO pp. 345 E, 346 A, 347).',
  'Sensory relay of trunk and limbs towards the postcentral gyrus (PRO pp. 346 A, 347 D).', 'Its lesion causes contralateral disturbance of superficial and deep sensation, with paraesthesia and a feeling of heaviness; damage to its basal parts produces "thalamic pain" (PRO p. 346 A).' + PRE),
 'Ventral posteromedial nucleus of thalamus': ('núcleo talámico', 'thalamic nucleus',
  'Núcleo ventral posteromedial (VPM): recibe la segunda neurona de la sensibilidad de la cabeza por el tracto trigeminotalámico; la tercera neurona proyecta al giro poscentral (PRO pp. 345 E, 346 A, 347 D).',
  'Relevo sensitivo de la cabeza hacia el giro poscentral (PRO p. 346 A).', 'Sin signo clínico propio citado' + SC + '.' + PR,
  'Ventral posteromedial nucleus (VPM): it receives the second neuron of head sensation through the trigeminothalamic tract; the third neuron projects to the postcentral gyrus (PRO pp. 345 E, 346 A, 347 D).',
  'Sensory relay of the head towards the postcentral gyrus (PRO p. 346 A).', 'No clinical sign of its own cited' + SCE + '.' + PRE),
 'Centromedian nucleus of thalamus': ('núcleo talámico', 'thalamic nucleus',
  'Núcleo centromediano: el núcleo talámico inespecífico más grande, de los intralaminares; recibe aferencias del cerebelo, de la formación reticular y del pálido interno, y sus eferencias llegan a la cabeza del caudado y al putamen (PRO p. 346 B).',
  'Componente importante del sistema activador reticular ascendente (SARA, alerta), imprescindible para la conciencia (PRO p. 346 B).', 'Sin signo clínico propio citado' + SC + '.' + PR,
  'Centromedian nucleus: the largest non-specific thalamic nucleus, of the intralaminar group; it receives afferents from the cerebellum, the reticular formation and the internal pallidum, and its efferents reach the head of the caudate and the putamen (PRO p. 346 B).',
  'Important component of the ascending reticular activating system (ARAS, arousal), indispensable for consciousness (PRO p. 346 B).', 'No clinical sign of its own cited' + SCE + '.' + PRE),
 'Parafascicular nucleus of thalamus': ('núcleo talámico', 'thalamic nucleus',
  'Núcleo parafascicular: por su posición pertenece al grupo de núcleos intralaminares (lámina medular medial; PRO p. 345 F). Sus conexiones concretas: sin confirmar.',
  'Los núcleos intralaminares son núcleos inespecíficos (PRO p. 345 F). Función del parafascicular' + SC + '.', 'Sin signo clínico citado' + SC + '.' + PR,
  'Parafascicular nucleus: by position it belongs to the intralaminar group (medial medullary lamina; PRO p. 345 F). Its specific connections: unconfirmed.',
  'The intralaminar nuclei are non-specific nuclei (PRO p. 345 F). Function of the parafascicular nucleus' + SCE + '.', 'No clinical sign cited' + SCE + '.' + PRE),
 'Substantia nigra': ('núcleo del mesencéfalo', 'midbrain nucleus',
  'Núcleo del tegmento mesencefálico, centro de coordinación motora junto al núcleo rojo; en fisiología se cuenta a veces entre los núcleos basales por su función conjunta (PRO pp. 336, 354). Envía y recibe fibras negropalidales (PRO p. 353 E).',
  'Regulación de la motricidad junto con los núcleos basales (PRO pp. 336, 354).', 'La reducción de la activación del pálido interno y de la porción reticular de la sustancia negra produce un trastorno hipercinético (corea de Huntington); el trastorno hipocinético, p. ej. la enfermedad de Parkinson, resulta de una mayor inhibición de las neuronas talamocorticales (PRO p. 459).' + PR,
  'Nucleus of the midbrain tegmentum, a centre of motor coordination together with the red nucleus; in physiology it is sometimes counted among the basal nuclei because of its joint function (PRO pp. 336, 354). It exchanges nigropallidal fibres (PRO p. 353 E).',
  'Regulation of motor activity together with the basal nuclei (PRO pp. 336, 354).', 'Reduced activation of the internal pallidum and the reticular part of the substantia nigra produces a hyperkinetic disorder (Huntington chorea); the hypokinetic disorder, e.g. Parkinson disease, results from greater inhibition of the thalamocortical neurons (PRO p. 459).' + PRE),
 'Claustrum': ('núcleo telencefálico', 'telencephalic nucleus',
  'Lámina de sustancia gris lateral al putamen y directamente medial al córtex insular, rodeada de sustancia blanca (cápsulas externa y extrema). No es un núcleo basal, aunque antiguamente se contaba como tal (PRO p. 337).',
  'Su función es en gran parte desconocida; su participación en las funciones sexuales parece probable (PRO p. 337).', 'Sin signo clínico citado' + SC + '.' + PR,
  'Sheet of grey matter lateral to the putamen and directly medial to the insular cortex, surrounded by white matter (external and extreme capsules). It is not a basal nucleus, although it used to be counted as one (PRO p. 337).',
  'Its function is largely unknown; a role in sexual functions seems likely (PRO p. 337).', 'No clinical sign cited' + SCE + '.' + PRE),
 'Nucleus accumbens': ('núcleo telencefálico', 'telencephalic nucleus',
  'Núcleo de la base del telencéfalo, bajo la cabeza del caudado y junto al putamen; Prometheus lo rotula en un corte horizontal (PRO p. 440). Su descripción y su función en los libros del usuario' + SC + '.',
  'Pertenece al sistema de recompensa (cuando se activa se materializan, por ejemplo, los deseos) y es componente del sistema límbico (PRO pp. 440, 458, 493). Regula, por ejemplo, los comportamientos adictivos (PRO p. 440).', 'Sin signo clínico propio citado' + SC + '; puede estar alterado en depresiones graves (PRO p. 440).' + PR,
  'Nucleus at the base of the telencephalon, under the head of the caudate and next to the putamen; Prometheus labels it in a horizontal section (PRO p. 440). Its description and function in the user\'s books' + SCE + '.',
  'It belongs to the reward system (when it is activated, wishes, for example, come true) and is a component of the limbic system (PRO pp. 440, 458, 493). It regulates, for example, addictive behaviours (PRO p. 440).', 'No clinical sign of its own cited' + SCE + '; it may be altered in severe depression (PRO p. 440).' + PRE),
 'Subthalamic nucleus': ('núcleo del subtálamo', 'subthalamic nucleus',
  'Núcleo subtalámico (cuerpo de Luys), pequeño núcleo del subtálamo en la zona medial del pálido, junto a la zona incierta. Envía aferencias al globo pálido y las recibe de él; funcionalmente pertenece a los núcleos basales (PRO p. 353 E).',
  'Papel funcional en la regulación del movimiento (PRO pp. 353, 458).', 'Su afectación produce hemibalismo contralateral (PRO p. 353 E).' + PR,
  'Subthalamic nucleus (body of Luys), small nucleus of the subthalamus in the medial zone of the pallidum, next to the zona incerta. It sends afferents to the globus pallidus and receives them from it; functionally it belongs to the basal nuclei (PRO p. 353 E).',
  'Functional role in the regulation of movement (PRO pp. 353, 458).', 'Its involvement produces contralateral hemiballismus (PRO p. 353 E).' + PRE),
 'Lateral (external) globus pallidus': ('núcleo basal', 'basal nucleus',
  'Segmento externo (lateral) del globo pálido: el pálido es el núcleo principal del subtálamo, desplazado lateralmente por la cápsula interna al telencéfalo y dividido por una lámina de fibras medulares en una parte interna y otra externa (PRO p. 353 E). Es medial al putamen (PRO p. 336).',
  'Núcleo basal: regulación de la motricidad (PRO p. 336).', 'Véanse los trastornos hipo- e hipercinéticos de los núcleos basales (PRO p. 459).' + PR,
  'External (lateral) segment of the globus pallidus: the pallidum is the main nucleus of the subthalamus, displaced laterally into the telencephalon by the internal capsule and divided by a lamina of medullary fibres into an internal and an external part (PRO p. 353 E). It lies medial to the putamen (PRO p. 336).',
  'Basal nucleus: regulation of motor activity (PRO p. 336).', 'See the hypokinetic and hyperkinetic disorders of the basal nuclei (PRO p. 459).' + PRE),
 'Medial (internal) globus pallidus': ('núcleo basal', 'basal nucleus',
  'Segmento interno (medial) del globo pálido; da eferencias al tálamo por el fascículo lenticular y recibe aferencias del putamen, del núcleo subtalámico y de la sustancia negra (PRO p. 353 E).',
  'Núcleo basal: regulación de la motricidad; envía al tálamo (PRO pp. 336, 353).', 'La menor activación del pálido interno provoca movimientos espontáneos (trastorno hipercinético, corea de Huntington) (PRO p. 459).' + PR,
  'Internal (medial) segment of the globus pallidus; it sends efferents to the thalamus through the lenticular fasciculus and receives afferents from the putamen, the subthalamic nucleus and the substantia nigra (PRO p. 353 E).',
  'Basal nucleus: regulation of motor activity; it projects to the thalamus (PRO pp. 336, 353).', 'Reduced activation of the internal pallidum causes spontaneous movements (hyperkinetic disorder, Huntington chorea) (PRO p. 459).' + PRE),
 'Head of hippocampus': ('formación del hipocampo', 'hippocampal formation',
  'Cabeza del hipocampo (parte anterior, en el lóbulo temporal, junto al cuerpo amigdalino). La formación del hipocampo se describe en PRO p. 332. La división en cabeza, cuerpo y cola: sin confirmar en los libros del usuario.',
  'El hipocampo es un componente del sistema límbico especialmente importante para el aprendizaje y la memoria (PRO p. 495 D).', 'Enfermedad de Alzheimer: trastorno de la memoria a corto plazo (PRO p. 332). Lesión bilateral: trastorno de la memoria explícita (PRO p. 534).' + PR,
  'Head of the hippocampus (anterior part, in the temporal lobe, next to the amygdaloid body). The hippocampal formation is described in PRO p. 332. The division into head, body and tail: unconfirmed in the user\'s books.',
  'The hippocampus is a component of the limbic system especially important for learning and memory (PRO p. 495 D).', 'Alzheimer disease: short-term memory disorder (PRO p. 332). Bilateral lesion: explicit memory disorder (PRO p. 534).' + PRE),
 'Body of hippocampus': ('formación del hipocampo', 'hippocampal formation',
  'Cuerpo del hipocampo (parte media, en el suelo del asta temporal del ventrículo lateral). La formación del hipocampo se describe en PRO p. 332. La división en cabeza, cuerpo y cola: sin confirmar en los libros del usuario.',
  'El hipocampo es un componente del sistema límbico especialmente importante para el aprendizaje y la memoria (PRO p. 495 D).', 'Enfermedad de Alzheimer: trastorno de la memoria a corto plazo (PRO p. 332). Lesión bilateral: trastorno de la memoria explícita (PRO p. 534).' + PR,
  'Body of the hippocampus (middle part, in the floor of the temporal horn of the lateral ventricle). The hippocampal formation is described in PRO p. 332. The division into head, body and tail: unconfirmed in the user\'s books.',
  'The hippocampus is a component of the limbic system especially important for learning and memory (PRO p. 495 D).', 'Alzheimer disease: short-term memory disorder (PRO p. 332). Bilateral lesion: explicit memory disorder (PRO p. 534).' + PRE),
 'Tail of hippocampus': ('formación del hipocampo', 'hippocampal formation',
  'Cola del hipocampo (parte posterior, que se curva hacia el esplenio del cuerpo calloso junto al fórnix). La formación del hipocampo se describe en PRO p. 332. La división en cabeza, cuerpo y cola: sin confirmar en los libros del usuario.',
  'El hipocampo es un componente del sistema límbico especialmente importante para el aprendizaje y la memoria (PRO p. 495 D).', 'Enfermedad de Alzheimer: trastorno de la memoria a corto plazo (PRO p. 332). Lesión bilateral: trastorno de la memoria explícita (PRO p. 534).' + PR,
  'Tail of the hippocampus (posterior part, curving towards the splenium of the corpus callosum next to the fornix). The hippocampal formation is described in PRO p. 332. The division into head, body and tail: unconfirmed in the user\'s books.',
  'The hippocampus is a component of the limbic system especially important for learning and memory (PRO p. 495 D).', 'Alzheimer disease: short-term memory disorder (PRO p. 332). Bilateral lesion: explicit memory disorder (PRO p. 534).' + PRE),
 'Deep cerebellar nuclei': ('núcleos del cerebelo', 'cerebellar nuclei',
  'Cuatro pares de núcleos en la sustancia blanca del cerebelo que reciben las neuronas eferentes del córtex: del fastigio, emboliforme, globosos y dentado; el dentado es el mayor y llega hasta los hemisferios (PRO p. 368). Esta pieza es el conjunto de los núcleos profundos de cada lado (no se separan los cuatro).',
  'El núcleo dentado proyecta al córtex cerebral (por el núcleo rojo y el tálamo) e influye en la planificación y programación de los movimientos (PRO pp. 371–372).', 'Lesión del cerebelo: ataxia del tronco y de la marcha (vermis, vestibulocerebelo), ataxia de las piernas, del habla y otros según el lóbulo (PRO pp. 372–373). La representación corporal es ipsilateral (PRO p. 371).' + PR,
  'Four pairs of nuclei in the white matter of the cerebellum that receive the efferent neurons of the cortex: fastigial, emboliform, globose and dentate; the dentate is the largest and reaches into the hemispheres (PRO p. 368). This piece is the whole set of deep nuclei of each side (the four are not separated).',
  'The dentate nucleus projects to the cerebral cortex (via the red nucleus and the thalamus) and influences the planning and programming of movements (PRO pp. 371–372).', 'Cerebellar lesion: truncal and gait ataxia (vermis, vestibulocerebellum), leg ataxia, speech disorders and others depending on the lobe (PRO pp. 372–373). The body representation is ipsilateral (PRO p. 371).' + PRE),
}
LAT = {'derecho': 'derecho', 'izquierdo': 'izquierdo'}
filas, vistos = [], {}
for p in P:
    r = FC[p['f']]; filas.append([p['id'], p['en'], r[2], r[3], 'nervioso_central', p['lado'], '']); vistos[p['en']] = r
falta = [e for e in vistos if e not in F]
if falta: raise SystemExit('sin ficha: ' + str(falta))
def ficha(en, lang):
    t = F[en]; es = vistos[en][2]; la = vistos[en][3]; o = 0 if lang == 'es' else 3
    return {'es': es if lang == 'es' else en, 'la': la, 'tipo': t[0] if lang == 'es' else t[1], 'descripcion': t[2 + o], 'origen': None, 'destino': None, 'ramas': None, 'territorio': None, 'funcion': t[3 + o], 'clinica': t[4 + o]}
def rw(f, fn):
    j = json.load(open(f, encoding='utf-8')); fn(j); open(f, 'w', encoding='utf-8').write(json.dumps(j, **CFG))
def cat(j):
    ids = {r[0]: i for i, r in enumerate(j)}
    for r in filas:
        if r[0] in ids: j[ids[r[0]]] = r
        else: j.append(r)
rw('data/catalog.json', cat)
rw('data/info.json', lambda j: [j['rest'].__setitem__(en, ficha(en, 'es')) for en in vistos])
rw('data/info_en.json', lambda j: [j.__setitem__('rest|' + en, ficha(en, 'en')) for en in vistos])
print('catálogo:', len(filas), 'piezas; fichas:', len(vistos))
