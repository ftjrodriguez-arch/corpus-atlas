#!/usr/bin/env python3
"""Añade al catálogo las piezas de las vías nerviosas (ids v1…v18) y sus fichas en español e inglés.
Uso (desde la raíz): python tools/vias/catalogo.py   (se puede repetir: no duplica).
Solo español e inglés (regla del proyecto). Todo el contenido clínico está PENDIENTE DE REVISIÓN PROFESIONAL.
«[sin confirmar]» = sin cita en los libros del usuario. PRO = Prometheus, Cabeza, cuello y neuroanatomía (página impresa)."""
import json
d = json.load(open('data/vias.json', encoding='utf-8'))
CFG = dict(ensure_ascii=False, separators=(',', ':'))
# clave: (descripción es, función es, clínica es, descripción en, función en, clínica en)
F = {
 'cs': ('Vía piramidal: nace en el córtex motor (giro precentral y paracentral), atraviesa la corona radiada y la rama posterior de la cápsula interna (PRO p. 457), el pie del pedúnculo cerebral, la base del puente y la pirámide bulbar. Cerca del 80 % cruza en la decusación piramidal (bulbo inferior) y forma el tracto corticoespinal lateral; el resto sigue sin cruzar como tracto anterior (PRO pp. 409, 456). Grosor y recorrido modelados sobre las piezas del atlas; la somatotopía dentro de la cápsula es esquemática [sin confirmar].',
        'Motricidad voluntaria: es la vía más importante para ella (PRO p. 408).',
        'Cerca del córtex: paresia contralateral flácida; cápsula interna: hemiplejia contralateral espástica; pie del pedúnculo: hemiparesia espástica contralateral; pirámide: paresia flácida contralateral; médula cervical: hemiplejia espástica ipsilateral (PRO p. 461). Pendiente de revisión profesional.',
        'Pyramidal pathway: it starts in the motor cortex (precentral and paracentral gyri), crosses the corona radiata and the posterior limb of the internal capsule (PRO p. 457), the cerebral peduncle base, the basis pontis and the medullary pyramid. About 80 % cross in the pyramidal decussation (lower medulla) and form the lateral corticospinal tract; the rest continues uncrossed as the anterior tract (PRO pp. 409, 456). Thickness and course modelled on the atlas pieces; the somatotopy inside the capsule is schematic [unconfirmed].',
        'Voluntary movement: it is the most important pathway for it (PRO p. 408).',
        'Near the cortex: flaccid contralateral paresis; internal capsule: spastic contralateral hemiplegia; cerebral peduncle base: spastic contralateral hemiparesis; pyramid: flaccid contralateral paresis; cervical cord: spastic ipsilateral hemiplegia (PRO p. 461). Pending professional review.'),
 'dcml': ('Fascículos grácil (pierna) y cuneiforme (brazo): axones de la 1.ª neurona (ganglio espinal) que suben sin cruzar hasta los núcleos grácil y cuneiforme del bulbo inferior (2.ª neurona). Sus axones cruzan en la decusación del lemnisco medial y suben por el lemnisco medial hasta el núcleo ventral posterolateral (VPL) del tálamo (3.ª neurona), y de ahí por la cápsula interna hasta el giro poscentral (4.ª neurona) (PRO pp. 404–405, 346).',
          'Propiocepción consciente y sensibilidad táctil fina: vibración, discriminación de dos puntos (PRO p. 404).',
          'Lesión de los cordones posteriores: pérdida ipsilateral del sentido postural, la vibración y la discriminación de dos puntos, con ataxia sensitiva; lesión del lemnisco medial: pérdida contralateral de todas las cualidades salvo dolor y temperatura (PRO p. 448). Pendiente de revisión profesional.',
          'Gracile (leg) and cuneate (arm) fasciculi: first-neuron axons (spinal ganglion) that ascend uncrossed to the gracile and cuneate nuclei of the lower medulla (second neuron). Their axons cross in the decussation of the medial lemniscus and ascend in the medial lemniscus to the ventral posterolateral (VPL) nucleus of the thalamus (third neuron), and from there through the internal capsule to the postcentral gyrus (fourth neuron) (PRO pp. 404–405, 346).',
          'Conscious proprioception and fine touch: vibration, two-point discrimination (PRO p. 404).',
          'Posterior column lesion: ipsilateral loss of position sense, vibration and two-point discrimination with sensory ataxia; medial lemniscus lesion: contralateral loss of all qualities except pain and temperature (PRO p. 448). Pending professional review.'),
 'stt': ('Tractos espinotalámicos: la 1.ª neurona está en el ganglio espinal; la 2.ª, en el asta posterior, cruza por la comisura blanca anterior a la altura del segmento (lateral) o tras subir 2–15 segmentos y bajar 1–2 (anterior) y asciende por el cordón anterolateral contrario; en el tronco forma el lemnisco espinal hasta el VPL del tálamo (3.ª neurona) y por la cápsula interna llega al giro poscentral (PRO pp. 402–403). En esta escena el tramo medular es el de la médula por niveles y el tramo encefálico es un haz modelado.',
         'El lateral: dolor, temperatura, cosquilleo, picor; el anterior: tacto grueso y presión difusa (PRO p. 402).',
         'Lesión en el tronco: pérdida de dolor y temperatura en el hemicuerpo contralateral (PRO p. 448 (5)); en el bulbo lateral, en la cara del mismo lado y en el cuerpo contralateral (PRO p. 448 (7)); lesión medular: del lado contrario al de la lesión (PRO p. 473). Pendiente de revisión profesional.',
         'Spinothalamic tracts: the first neuron is in the spinal ganglion; the second, in the posterior horn, crosses in the anterior white commissure at the same segment (lateral) or after ascending 2–15 segments and descending 1–2 (anterior) and ascends in the contralateral anterolateral funiculus; in the brainstem it forms the spinal lemniscus up to the VPL of the thalamus (third neuron) and through the internal capsule reaches the postcentral gyrus (PRO pp. 402–403). In this scene the cord part comes from the spinal cord by levels and the brain part is a modelled bundle.',
         'The lateral tract: pain, temperature, tickle, itch; the anterior tract: crude touch and diffuse pressure (PRO p. 402).',
         'Brainstem lesion: loss of pain and temperature in the contralateral half of the body (PRO p. 448 (5)); lateral medulla: ipsilateral face and contralateral body (PRO p. 448 (7)); cord lesion: on the side opposite the lesion (PRO p. 473). Pending professional review.'),
 'vis': ('Retina → nervio óptico → quiasma (las fibras de la retina nasal cruzan; las de la temporal siguen del mismo lado) → cintilla óptica → cuerpo geniculado lateral → radiación óptica → corteza estriada del surco calcarino. Las fibras del campo visual inferior van directas (borde superior de la cuña); las del campo superior dan el bucle de Meyer por el lóbulo temporal (PRO pp. 476–478). El recorrido de la radiación óptica es esquemático (no está delimitada de forma clara en los cortes; PRO p. 433).',
         'Visión consciente. Cerca del 10 % de los axones del nervio óptico no hacen sinapsis en el geniculado y van a los reflejos (PRO p. 479).',
         'Nervio óptico: ceguera de ese ojo; quiasma: hemianopsia bitemporal; cintilla: hemianopsia homónima contralateral; bucle de Meyer: cuadrantanopsia superior contraria; radiación parietal: cuadrantanopsia inferior contraria (PRO p. 478). Pendiente de revisión profesional.',
         'Retina → optic nerve → chiasm (nasal-retina fibres cross; temporal-retina fibres stay on the same side) → optic tract → lateral geniculate body → optic radiation → striate cortex of the calcarine sulcus. Fibres for the lower visual field go directly (upper bank of the cuneus); those for the upper field make Meyer\'s loop through the temporal lobe (PRO pp. 476–478). The course of the optic radiation is schematic (it is not clearly delimited in sections; PRO p. 433).',
         'Conscious vision. About 10 % of optic-nerve axons do not synapse in the geniculate body and go to reflexes (PRO p. 479).',
         'Optic nerve: blindness of that eye; chiasm: bitemporal hemianopia; optic tract: contralateral homonymous hemianopia; Meyer\'s loop: contralateral upper quadrantanopia; parietal radiation: contralateral lower quadrantanopia (PRO p. 478). Pending professional review.'),
 'aud': ('Células ciliares internas del órgano de Corti → ganglio espiral → nervio coclear → núcleos cocleares anterior y posterior (2.ª neurona) → cuerpo trapezoide y oliva superior (primer procesamiento binaural) → lemnisco lateral → colículo inferior → cuerpo geniculado medial → radiación acústica → giros temporales transversos (Heschl, área 41) (PRO p. 484). Hay cruces en todos los niveles: se muestran una rama cruzada (cuerpo trapezoide) y una directa.',
         'Audición consciente, con organización tonotópica (PRO p. 484).',
         'Nervio coclear: sordera de ese oído (PRO pp. 126, 367). Una lesión unilateral de la vía central (por encima de los núcleos cocleares) no produce sordera, pero altera la orientación espacial acústica; la pérdida de la vía de los dos lados produce sordera (PRO p. 515). Pendiente de revisión profesional.',
         'Inner hair cells of the organ of Corti → spiral ganglion → cochlear nerve → anterior and posterior cochlear nuclei (second neuron) → trapezoid body and superior olive (first binaural processing) → lateral lemniscus → inferior colliculus → medial geniculate body → acoustic radiation → transverse temporal gyri (Heschl, area 41) (PRO p. 484). Crossings occur at all levels: one crossed branch (trapezoid body) and one direct branch are shown.',
         'Conscious hearing, with tonotopic organisation (PRO p. 484).',
         'Cochlear nerve: deafness of that ear (PRO pp. 126, 367). A unilateral lesion of the central pathway (above the cochlear nuclei) does not cause deafness but alters acoustic spatial orientation; loss of the pathway on both sides causes deafness (PRO p. 515). Pending professional review.'),
 'cer-eca': ('Tracto espinocerebeloso anterior (Gowers): 2.ª neurona en la zona media del asta posterior; sus axones cruzan en la médula (solo parcialmente ipsilateral), suben y entran en el cerebelo por el pedúnculo cerebeloso superior; vuelven a cruzar en el puente, de modo que (por el doble cruce) la representación es ipsilateral y terminan en el vermis, la porción intermedia del lóbulo anterior y la úvula (PRO pp. 406–407, 371).',
             'Propiocepción inconsciente de la mitad inferior del cuerpo (PRO pp. 406, 371).',
             'Lesión de las vías espinocerebelosas: ataxia, del mismo lado del cuerpo porque la representación corporal del cerebelo es ipsilateral (PRO p. 473 D; p. 371). Pendiente de revisión profesional.',
             'Anterior spinocerebellar tract (Gowers): second neuron in the middle of the posterior horn; its axons cross in the cord (only partly ipsilateral), ascend and enter the cerebellum through the superior cerebellar peduncle; they cross back in the pons, so (through the double crossing) the representation is ipsilateral, and they end in the vermis, the intermediate part of the anterior lobe and the uvula (PRO pp. 406–407, 371).',
             'Unconscious proprioception of the lower half of the body (PRO pp. 406, 371).',
             'Lesion of the spinocerebellar tracts: ataxia, on the same side of the body because the body representation in the cerebellum is ipsilateral (PRO p. 473 D; p. 371). Pending professional review.'),
 'cer-ecp': ('Tracto espinocerebeloso posterior (Flechsig): 2.ª neurona en el núcleo torácico (C8–L2); sus axones suben exclusivamente ipsilaterales y entran en el cerebelo por el pedúnculo cerebeloso inferior hasta el vermis (PRO pp. 406–407, 371).',
             'Propiocepción inconsciente de la pierna y la parte inferior del tronco (PRO p. 371). Las fibras cervicales equivalentes van por el fascículo cuneiforme (PRO p. 406).',
             'Lesión de las vías espinocerebelosas: ataxia del mismo lado del cuerpo (PRO p. 473 D; p. 371). Pendiente de revisión profesional.',
             'Posterior spinocerebellar tract (Flechsig): second neuron in the thoracic nucleus (C8–L2); its axons ascend strictly ipsilaterally and enter the cerebellum through the inferior cerebellar peduncle to the vermis (PRO pp. 406–407, 371).',
             'Unconscious proprioception of the leg and lower trunk (PRO p. 371). The equivalent cervical fibres travel in the cuneate fasciculus (PRO p. 406).',
             'Lesion of the spinocerebellar tracts: same-side ataxia (PRO p. 473 D; p. 371). Pending professional review.'),
 'cer-cpc': ('Fibras frontopontinas (Arnold) y temporopontinas (Türck) del córtex cerebral descienden por la cápsula interna y el pie del pedúnculo hasta los núcleos del puente; su 2.ª neurona cruza al lado contrario y sube por el pedúnculo cerebeloso medio al hemisferio cerebeloso contralateral (cerebro- o pontocerebelo) (PRO pp. 361, 371).',
             'Aferencia del córtex cerebral al cerebelo, que coordina los movimientos finos y el tono muscular (PRO p. 361).',
             'Sin signo clínico citado en los libros del usuario [sin confirmar]. Pendiente de revisión profesional.',
             'Frontopontine (Arnold) and temporopontine (Türck) fibres of the cerebral cortex descend through the internal capsule and the peduncle base to the pontine nuclei; the second neuron crosses to the opposite side and ascends through the middle cerebellar peduncle to the contralateral cerebellar hemisphere (cerebro- or pontocerebellum) (PRO pp. 361, 371).',
             'Afferent from the cerebral cortex to the cerebellum, which coordinates fine movements and muscle tone (PRO p. 361).',
             'No clinical sign cited in the user\'s books [unconfirmed]. Pending professional review.'),
 'capsula': ('Lámina de sustancia blanca entre el tálamo y el núcleo caudado (medial) y el núcleo lenticular (lateral), con rama anterior, rodilla y rama posterior; modelada sobre la frontera medida entre esas piezas del atlas (PRO pp. 432–434).',
             'Por ella pasan la vía piramidal (sobre todo por el brazo posterior, PRO p. 457) y las radiaciones talamocorticales.',
             'Lesión extensa a la altura de la cápsula interna: hemiplejia contralateral espástica (PRO p. 461 (2)); causa más frecuente: apoplejía; en las lesiones pequeñas solo se anula la inervación central de determinados segmentos del cuerpo (PRO p. 335). Pendiente de revisión profesional.',
             'Sheet of white matter between the thalamus and caudate nucleus (medial) and the lentiform nucleus (lateral), with anterior limb, genu and posterior limb; modelled on the boundary measured between those atlas pieces (PRO pp. 432–434).',
             'The pyramidal tract (mostly through the posterior limb, PRO p. 457) and the thalamocortical radiations pass through it.',
             'Extensive lesion at the level of the internal capsule: spastic contralateral hemiplegia (PRO p. 461 (2)); most frequent cause: stroke; in small lesions only the central innervation of certain body segments is lost (PRO p. 335). Pending professional review.'),
}
filas, nombres = [], {}
for p in d['piezas']:
    lado = 'derecho' if p['lado'] == 'D' else 'izquierdo'
    filas.append([p['id'], p['en'], p['es'], p['la'], 'nervioso_central', lado, ''])
    nombres[p['en']] = (p['via'], p['es'], p['la'])
def ficha(k, lang, nombre, la):
    t = F[k]; i = 0 if lang == 'es' else 3
    return {'es': nombre, 'la': la, 'tipo': {'es': 'vía nerviosa', 'en': 'nerve pathway'}[lang], 'descripcion': t[i], 'origen': None, 'destino': None, 'ramas': None, 'territorio': None, 'funcion': t[i + 1], 'clinica': t[i + 2]}
def rw(f, fn):
    j = json.load(open(f, encoding='utf-8')); fn(j); open(f, 'w', encoding='utf-8').write(json.dumps(j, **CFG))
def cat(j):
    ids = {r[0]: i for i, r in enumerate(j)}
    for r in filas:
        if r[0] in ids: j[ids[r[0]]] = r
        else: j.append(r)
rw('data/catalog.json', cat)
rw('data/info.json', lambda j: [j['rest'].__setitem__(en, ficha(k, 'es', es, la)) for en, (k, es, la) in nombres.items()])
rw('data/info_en.json', lambda j: [j.__setitem__('rest|' + en, ficha(k, 'en', en, la)) for en, (k, es, la) in nombres.items()])
print('catálogo:', len(filas), 'piezas; fichas:', len(nombres))
