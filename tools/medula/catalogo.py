#!/usr/bin/env python3
"""Añade al catálogo las piezas de la médula por niveles (ids m1…m36) y sus fichas en español e inglés.
Uso (desde la raíz): python tools/medula/catalogo.py   (se puede repetir: no duplica).
Solo español e inglés (regla del proyecto): en los demás idiomas la ficha se ve en inglés.
Todo el contenido clínico está PENDIENTE DE REVISIÓN PROFESIONAL. «[sin confirmar]» = sin cita en los libros del usuario.
Citas: PRO = Prometheus, Cabeza, cuello y neuroanatomía (página impresa); LAT = Latarjet tomo I (pág. PDF)."""
import json

d = json.load(open('data/medula.json', encoding='utf-8'))
CFG = dict(ensure_ascii=False, separators=(',', ':'))

# nombre inglés (sin « (by level)») → (descripción es, función es, clínica es, descripción en, función en, clínica en)
F = {
 'Spinal cord': (
  'Cordón nervioso que va del bulbo (decusación de las pirámides) al cono medular, que en el adulto termina hacia L1 (PRO p. 419; Snell p. 158) o L2 (LAT pág. PDF 148). Tiene 31 segmentos: 8 cervicales, 12 torácicos, 5 lumbares, 5 sacros y 1 coccígeo. Las intumescencias cervical y lumbar tienen más sustancia gris (PRO p. 397). Modelo didáctico: el contorno de cada nivel parte de la lámina de Z-Anatomy; las dimensiones por nivel no son mediciones de un cuerpo real.',
  'Conduce las vías ascendentes y descendentes y contiene los centros de los reflejos espinales (PRO pp. 396 y 400). La sustancia blanca aumenta de caudal a craneal, porque arriba van también las vías del miembro superior (PRO p. 397).',
  'Lesión completa: parálisis y pérdida sensitiva por debajo del nivel (PRO p. 474). Hemisección: síndrome de Brown-Séquard (PRO p. 473). Pendiente de revisión profesional.',
  'Nerve cord from the medulla (pyramidal decussation) to the conus medullaris, which in the adult ends at about L1 (PRO p. 419; Snell p. 158) or L2 (LAT PDF p. 148). It has 31 segments: 8 cervical, 12 thoracic, 5 lumbar, 5 sacral and 1 coccygeal. The cervical and lumbar enlargements contain more grey matter (PRO p. 397). Teaching model: the outline at each level starts from the Z-Anatomy slice; the dimensions per level are not measurements of a real body.',
  'Carries the ascending and descending tracts and holds the centres of the spinal reflexes (PRO pp. 396 and 400). White matter increases from caudal to cranial because the upper-limb tracts are added at the top (PRO p. 397).',
  'Complete lesion: paralysis and sensory loss below the level (PRO p. 474). Hemisection: Brown-Séquard syndrome (PRO p. 473). Pending professional review.'),
 'Grey matter of spinal cord': (
  'Núcleo de neuronas rodeado de sustancia blanca, con astas anterior, lateral y posterior (PRO p. 394). Es mayor en las intumescencias cervical y lumbar por la inervación de las extremidades (PRO p. 397).',
  'Asta anterior: somatomotricidad; asta posterior: somatosensibilidad; asta lateral: regulación vegetativa de los órganos (PRO p. 394).',
  'Lesión del asta anterior: parálisis flácida ipsilateral del grupo muscular de ese segmento (PRO p. 472). Lesión central (siringomielia): pérdida de dolor y temperatura con propiocepción conservada (PRO p. 471).',
  'Nucleus of neurons surrounded by white matter, with anterior, lateral and posterior horns (PRO p. 394). It is larger in the cervical and lumbar enlargements because of limb innervation (PRO p. 397).',
  'Anterior horn: somatic motor; posterior horn: somatic sensory; lateral horn: autonomic regulation of the organs (PRO p. 394).',
  'Anterior horn lesion: ipsilateral flaccid paralysis of the muscle group of that segment (PRO p. 472). Central lesion (syringomyelia): loss of pain and temperature with proprioception preserved (PRO p. 471).'),
 'Central canal': (
  'Conducto central relleno de líquido cefalorraquídeo, resto de la luz del tubo neural; en parte puede estar obliterado (PRO p. 394).',
  'Espacio interno de circulación del líquido cefalorraquídeo (PRO p. 394).',
  'Su dilatación (siringomielia) lesiona las fibras que cruzan por delante: pérdida disociada de dolor y temperatura (PRO p. 471). Pendiente de revisión profesional.',
  'Central channel filled with cerebrospinal fluid, the remnant of the neural tube lumen; it may be partly obliterated (PRO p. 394).',
  'Internal space for circulation of cerebrospinal fluid (PRO p. 394).',
  'Its dilation (syringomyelia) damages the fibres crossing in front of it: dissociated loss of pain and temperature (PRO p. 471). Pending professional review.'),
 'Lateral horn (intermediolateral nucleus, by level)'.replace(' (by level)', ''): (
  'Columna de neuronas simpáticas preganglionares. Solo existe en la parte inferior de la médula cervical, en la torácica y en la parte superior de la lumbar (PRO p. 397).',
  'Origen de la inervación simpática (vasomotora y sudomotora) (PRO p. 397).',
  'Si las astas laterales se lesionan hay trastornos de la sudoración y vasomotores (PRO p. 472). Pendiente de revisión profesional.',
  'Column of preganglionic sympathetic neurons. It exists only in the lower cervical cord, the thoracic cord and the upper lumbar cord (PRO p. 397).',
  'Origin of the sympathetic (vasomotor and sudomotor) supply (PRO p. 397).',
  'If the lateral horns are damaged there are sweating and vasomotor disorders (PRO p. 472). Pending professional review.'),
 'Gracile fasciculus': (
  'Cordón posterior medial: axones de la 1.ª neurona (ganglio espinal) del miembro inferior, sin cruzar hasta los núcleos del cordón posterior del bulbo (PRO p. 404).',
  'Propiocepción consciente y sensibilidad táctil fina (vibración, discriminación de dos puntos) del miembro inferior (PRO p. 404).',
  'Su lesión da pérdida de sentido postural y vibración ipsilateral, con ataxia sensitiva (PRO pp. 405 y 471). Pendiente de revisión profesional.',
  'Medial posterior column: axons of the first neuron (spinal ganglion) from the lower limb, uncrossed up to the dorsal column nuclei of the medulla (PRO p. 404).',
  'Conscious proprioception and fine touch (vibration, two-point discrimination) of the lower limb (PRO p. 404).',
  'Its lesion causes ipsilateral loss of position sense and vibration with sensory ataxia (PRO pp. 405 and 471). Pending professional review.'),
 'Cuneate fasciculus': (
  'Cordón posterior lateral: fibras del miembro superior. Desaparece por debajo de T3 (PRO p. 404).',
  'Propiocepción consciente y sensibilidad táctil fina del miembro superior (PRO p. 404).',
  'Su lesión da pérdida de sentido postural y vibración ipsilateral en el brazo (PRO p. 405). Pendiente de revisión profesional.',
  'Lateral posterior column: upper-limb fibres. It disappears below T3 (PRO p. 404).',
  'Conscious proprioception and fine touch of the upper limb (PRO p. 404).',
  'Its lesion causes ipsilateral loss of position sense and vibration in the arm (PRO p. 405). Pending professional review.'),
 'Lateral corticospinal tract': (
  'Fibras de la vía piramidal que cruzan (≈ 80 %) en la decusación piramidal. Somatotopía: las fibras sacras son las más laterales y las cervicales las más mediales (PRO p. 409).',
  'Motricidad voluntaria fina, sobre todo de la musculatura distal del miembro superior (PRO pp. 408 y 410).',
  'Su sección causa parálisis espástica ipsilateral por debajo de la lesión (PRO p. 473). Pendiente de revisión profesional.',
  'Pyramidal-tract fibres that cross (≈ 80 %) in the pyramidal decussation. Somatotopy: sacral fibres are the most lateral and cervical fibres the most medial (PRO p. 409).',
  'Fine voluntary movement, above all of the distal upper-limb muscles (PRO pp. 408 and 410).',
  'Its section causes ipsilateral spastic paralysis below the lesion (PRO p. 473). Pending professional review.'),
 'Anterior corticospinal tract': (
  'Fibras piramidales que no cruzan en el bulbo (≈ 20 %); está junto a la fisura media anterior, es más marcado en la médula cervical y termina en la torácica media (PRO p. 409). La mayoría de sus fibras cruzan después a nivel segmentario.',
  'Motricidad voluntaria del tronco y de la musculatura proximal. [Función sin confirmar en los libros del usuario]',
  'Sin signo propio: se lesiona junto con el lateral (PRO p. 410). Pendiente de revisión profesional.',
  'Pyramidal fibres that do not cross in the medulla (≈ 20 %); it lies against the anterior median fissure, is most developed in the cervical cord and ends in the mid-thoracic cord (PRO p. 409). Most of its fibres cross later at segmental level.',
  'Voluntary movement of the trunk and proximal muscles. [Function unconfirmed in the user\'s books]',
  'No sign of its own: it is damaged together with the lateral tract (PRO p. 410). Pending professional review.'),
 'Rubrospinal tract': (
  'Vía del sistema motor lateral. En el ser humano probablemente solo llega a la médula cervical superior (PRO p. 410).',
  'Motricidad fina de la mano y del brazo, junto con el corticoespinal lateral (PRO p. 410).',
  'Se lesiona junto con la vía piramidal; las lesiones aisladas son prácticamente inexistentes (PRO p. 410). Pendiente de revisión profesional.',
  'Tract of the lateral motor system. In humans it probably reaches only the upper cervical cord (PRO p. 410).',
  'Fine movement of the hand and arm, together with the lateral corticospinal tract (PRO p. 410).',
  'It is damaged together with the pyramidal tract; isolated lesions practically do not occur (PRO p. 410). Pending professional review.'),
 'Lateral reticulospinal tract': (
  'Vía descendente de la formación reticular; LAT pág. PDF 316 (fig. 331 bis) distingue un haz lateral y otro paramediano o medio. [Sin confirmar: PRO p. 410 solo cita el reticuloespinal anterior.]',
  '[Función sin confirmar en los libros del usuario.]',
  'Sin signo clínico específico en los libros del usuario. Pendiente de revisión profesional.',
  'Descending tract from the reticular formation; LAT PDF p. 316 (fig. 331 bis) distinguishes a lateral bundle and a paramedian or medial one. [Unconfirmed: PRO p. 410 names only the anterior reticulospinal tract.]',
  '[Function unconfirmed in the user\'s books.]',
  'No specific clinical sign in the user\'s books. Pending professional review.'),
 'Medial reticulospinal tract': (
  'Tracto reticuloespinal medial («anterior» en PRO p. 410; paramediano o medio en LAT pág. PDF 316, fig. 331 bis): vía descendente del sistema medial.',
  'Motricidad del tronco y posición de pie (PRO p. 410).',
  'Se lesiona junto con las vías piramidales (PRO p. 410). Pendiente de revisión profesional.',
  'Medial reticulospinal tract ("anterior" in PRO p. 410; paramedian or medial in LAT PDF p. 316, fig. 331 bis): descending tract of the medial system.',
  'Trunk movement and standing posture (PRO p. 410).',
  'It is damaged together with the pyramidal tracts (PRO p. 410). Pending professional review.'),
 'Lateral vestibulospinal tract': (
  'Vía descendente del sistema motor medial (PRO p. 410). [Sin confirmar: hasta qué nivel llega.]',
  'Motricidad del tronco y posición de pie (PRO p. 410).',
  'Se lesiona junto con las vías piramidales (PRO p. 410). Pendiente de revisión profesional.',
  'Descending tract of the medial motor system (PRO p. 410). [Unconfirmed: how far caudally it reaches.]',
  'Trunk movement and standing posture (PRO p. 410).',
  'It is damaged together with the pyramidal tracts (PRO p. 410). Pending professional review.'),
 'Medial vestibulospinal tract': (
  'Vía descendente desde los núcleos vestibulares. [Sin confirmar en los libros del usuario: recorrido y función.]',
  'Control de la posición de la cabeza y del cuello [sin confirmar].',
  'Sin signo clínico específico en los libros del usuario. Pendiente de revisión profesional.',
  'Descending tract from the vestibular nuclei. [Unconfirmed in the user\'s books: course and function.]',
  'Control of head and neck position [unconfirmed].',
  'No specific clinical sign in the user\'s books. Pending professional review.'),
 'Tectospinal tract': (
  'Vía descendente del sistema motor medial (PRO p. 410). [Sin confirmar: se modela como cervical.]',
  'Motricidad del tronco y posición de pie (PRO p. 410).',
  'Se lesiona junto con las vías piramidales (PRO p. 410). Pendiente de revisión profesional.',
  'Descending tract of the medial motor system (PRO p. 410). [Unconfirmed: modelled as cervical.]',
  'Trunk movement and standing posture (PRO p. 410).',
  'It is damaged together with the pyramidal tracts (PRO p. 410). Pending professional review.'),
 'Spinotectal tract': (
  'Vía ascendente hacia el techo del mesencéfalo. [Sin confirmar en los libros del usuario: recorrido.]',
  'Reflejos de orientación visual ante estímulos dolorosos [sin confirmar].',
  'Sin signo clínico específico. Pendiente de revisión profesional.',
  'Ascending tract to the tectum of the midbrain. [Unconfirmed in the user\'s books: course.]',
  'Visual orienting reflexes to painful stimuli [unconfirmed].',
  'No specific clinical sign. Pending professional review.'),
 'Anterior spinothalamic tract': (
  'Cordón anterolateral. La 1.ª neurona sube 2–15 segmentos y 1–2 hacia abajo antes de hacer sinapsis; la 2.ª cruza por la comisura blanca anterior y asciende por el lado contrario (PRO p. 403).',
  'Tacto grueso (mecanorrecepción) (PRO p. 403).',
  'Su lesión no se detecta clínicamente por separado; las pérdidas son contralaterales por debajo de la lesión (PRO pp. 403 y 473). Pendiente de revisión profesional.',
  'Anterolateral column. The first neuron rises 2–15 segments and 1–2 segments downward before synapsing; the second crosses in the anterior white commissure and ascends on the opposite side (PRO p. 403).',
  'Crude touch (mechanoreception) (PRO p. 403).',
  'Its lesion is not detected clinically on its own; losses are contralateral below the lesion (PRO pp. 403 and 473). Pending professional review.'),
 'Lateral spinothalamic tract': (
  'Cordón anterolateral. La 1.ª neurona hace sinapsis a la altura del segmento por el que entra; la 2.ª cruza por la comisura blanca anterior y asciende por el lado contrario (PRO p. 403).',
  'Dolor y temperatura (PRO p. 403).',
  'Su lesión da pérdida de dolor y temperatura contralateral desde el nivel de la lesión (PRO pp. 403 y 473). Pendiente de revisión profesional.',
  'Anterolateral column. The first neuron synapses at the segment where it enters; the second crosses in the anterior white commissure and ascends on the opposite side (PRO p. 403).',
  'Pain and temperature (PRO p. 403).',
  'Its lesion causes contralateral loss of pain and temperature starting at the level of the lesion (PRO pp. 403 and 473). Pending professional review.'),
 'Posterolateral tract': (
  'Tracto posterolateral (zona de Lissauer), en el vértice del asta posterior (PRO p. 397; LAT pág. PDF 150).',
  '[Función sin confirmar en los libros del usuario.]',
  'Sin signo clínico específico. Pendiente de revisión profesional.',
  'Posterolateral tract (Lissauer\'s zone), at the tip of the posterior horn (PRO p. 397; LAT PDF p. 150).',
  '[Function unconfirmed in the user\'s books.]',
  'No specific clinical sign. Pending professional review.'),
 'Posterior spinocerebellar tract': (
  'Cordón lateral posterior. 2.ª neurona en el núcleo torácico (C8–L2); todo ipsilateral hasta el cerebelo por el pedúnculo cerebeloso inferior. No tiene fibras para la médula cervical (PRO pp. 406 y 407). [Sin confirmar: el nivel caudal donde se empieza a ver el tracto.]',
  'Propiocepción inconsciente para la coordinación de la marcha (PRO p. 406).',
  'Su lesión contribuye a la ataxia (PRO p. 473). Pendiente de revisión profesional.',
  'Posterior lateral column. Second neuron in the thoracic nucleus (C8–L2); entirely ipsilateral to the cerebellum through the inferior cerebellar peduncle. It has no fibres for the cervical cord (PRO pp. 406 and 407). [Unconfirmed: the caudal level where the tract starts to be seen.]',
  'Unconscious proprioception for coordination of gait (PRO p. 406).',
  'Its lesion contributes to ataxia (PRO p. 473). Pending professional review.'),
 'Anterior spinocerebellar tract': (
  'Cordón lateral anterior. 2.ª neurona en la parte media de la columna posterior; parte de sus fibras cruza y vuelve a cruzar en el velo medular superior; llega al cerebelo por el pedúnculo cerebeloso superior (PRO pp. 406 y 407).',
  'Propiocepción inconsciente para la coordinación de la motricidad (PRO p. 406).',
  'Su lesión contribuye a la ataxia (PRO p. 473); el tracto es solo parcialmente ipsilateral, porque parte de sus fibras cruza (PRO p. 407). Pendiente de revisión profesional.',
  'Anterior lateral column. Second neuron in the middle of the posterior column; part of its fibres cross and cross back in the superior medullary velum; it reaches the cerebellum through the superior cerebellar peduncle (PRO pp. 406 and 407).',
  'Unconscious proprioception for coordination of movement (PRO p. 406).',
  'Its lesion contributes to ataxia (PRO p. 473); the tract is only partly ipsilateral, because part of its fibres cross (PRO p. 407). Pending professional review.'),
}

filas = []
vistos = set()
for p in d['piezas']:
    en = p['en'].replace(' (by level)', '')
    es = p['es'].replace(' (por niveles)', '')
    lado = p['lado']
    # el nombre de la pieza lleva «por niveles» para distinguirla de la lámina de Z-Anatomy (n3420–n3447)
    filas.append([p['id'], p['en'], p['es'], p['la'], 'nervioso_central', lado, ''])


def ficha(en_clave, lang, nombre, la):
    es_d, es_f, es_c, en_d, en_f, en_c = F[en_clave]
    d_, f_, c_ = (es_d, es_f, es_c) if lang == 'es' else (en_d, en_f, en_c)
    tipo = {'es': 'médula espinal', 'en': 'spinal cord'}[lang]
    return {'es': nombre, 'la': la, 'tipo': tipo, 'descripcion': d_, 'origen': None, 'destino': None, 'ramas': None, 'territorio': None, 'funcion': f_, 'clinica': c_}


def rw(f, fn):
    j = json.load(open(f, encoding='utf-8')); fn(j)
    open(f, 'w', encoding='utf-8').write(json.dumps(j, **CFG))


def cat(j):
    ids = {r[0] for r in j}
    for r in filas:
        if r[0] not in ids: j.append(r)
        else: j[[x[0] for x in j].index(r[0])] = r
rw('data/catalog.json', cat)

nombres = {}
for p in d['piezas']:
    k = p['en'].replace(' (by level)', '')
    if k.startswith('Lateral horn'): k = 'Lateral horn (intermediolateral nucleus, by level)'.replace(' (by level)', '')
    nombres[p['en']] = (k, p['es'], p['la'])
for en, (k, es, la) in nombres.items():
    assert k in F, k
rw('data/info.json', lambda j: [j['rest'].__setitem__(en, ficha(k, 'es', es, la)) for en, (k, es, la) in nombres.items()])
rw('data/info_en.json', lambda j: [j.__setitem__('rest|' + en, ficha(k, 'en', en, la)) for en, (k, es, la) in nombres.items()])
print('catálogo:', len(filas), 'piezas; fichas:', len(nombres), 'nombres distintos, en español e inglés')
