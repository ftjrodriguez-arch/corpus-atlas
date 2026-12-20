"""B7.1 n.º 5: datos de los nervios nuevos del hombre (frénico x236/x237, laríngeo recurrente x238/x239, laríngeo superior x240/x241 con sus ramas
interna x242/x243 y externa x244/x245): catálogo, fichas (es/en) y región. Idempotente.

    python tools/mallas/b71_nervios_datos.py

Fuentes (PDF de los libros del usuario, X:\\referencias-corpus\\texto; «p.» = página del PDF): Snell pp. 479, 1175, 1192, 1214 y 1295; Gray pp. 74, 247, 395,
397, 1092 y 1094; Latarjet p. 406 y Netter pp. 49, 95 y 240. Solo español e inglés (regla del usuario, 2026-11-29): pt, fr y de se quedan sin tocar.
Lo que los libros no dicen va marcado «sin confirmar»."""
import json, os

REPO = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
D = lambda n: os.path.join(REPO, 'data', n)


def cargar(n):
    return json.load(open(D(n), encoding='utf-8'))


def guardar(n, d):
    open(D(n), 'w', encoding='utf-8', newline='').write(json.dumps(d, separators=(',', ':'), ensure_ascii=False))


# id, inglés, español, latín, lado, región
PZ = [
    ('x236', 'Phrenic nerve', 'Nervio frénico', 'Nervus phrenicus', 'derecho', 'Tórax'),
    ('x237', 'Phrenic nerve', 'Nervio frénico', 'Nervus phrenicus', 'izquierdo', 'Tórax'),
    ('x238', 'Recurrent laryngeal nerve', 'Nervio laríngeo recurrente', 'Nervus laryngeus recurrens', 'derecho', 'Cuello'),
    ('x239', 'Recurrent laryngeal nerve', 'Nervio laríngeo recurrente', 'Nervus laryngeus recurrens', 'izquierdo', 'Cuello'),
    ('x240', 'Superior laryngeal nerve', 'Nervio laríngeo superior', 'Nervus laryngeus superior', 'derecho', 'Cuello'),
    ('x241', 'Superior laryngeal nerve', 'Nervio laríngeo superior', 'Nervus laryngeus superior', 'izquierdo', 'Cuello'),
    ('x242', 'Internal branch of superior laryngeal nerve', 'Rama interna del nervio laríngeo superior', 'Ramus internus nervi laryngei superioris', 'derecho', 'Cuello'),
    ('x243', 'Internal branch of superior laryngeal nerve', 'Rama interna del nervio laríngeo superior', 'Ramus internus nervi laryngei superioris', 'izquierdo', 'Cuello'),
    ('x244', 'External branch of superior laryngeal nerve', 'Rama externa del nervio laríngeo superior', 'Ramus externus nervi laryngei superioris', 'derecho', 'Cuello'),
    ('x245', 'External branch of superior laryngeal nerve', 'Rama externa del nervio laríngeo superior', 'Ramus externus nervi laryngei superioris', 'izquierdo', 'Cuello'),
]
SC = 'Trazado del modelo sobre las mallas, sin confirmar con medidas de los libros. Pendiente de revisión profesional.'
SC_EN = 'Course drawn on the model meshes, not confirmed with measurements from the books. Pending professional review.'
# por nombre en inglés: (es, en) con las claves del bloque «rest» de info.json
FICHA = {
    'Phrenic nerve': (
        {'descripcion': 'Nace en el cuello de los ramos anteriores de C3, C4 y C5 y baja sobre la cara anterior del escaleno anterior (Latarjet p. 406; Snell p. 1175); pasa por detrás de la vena subclavia (Snell p. 1192) y entra en el tórax. El derecho sigue el lado derecho de la vena braquiocefálica y de la cava superior, pasa por delante de la raíz del pulmón y baja por el pericardio, que lo separa de la aurícula derecha, y por el lado derecho de la cava inferior; el izquierdo desciende por el lado izquierdo de la arteria subclavia, cruza el arco aórtico por encima del vago, pasa por delante de la raíz del pulmón y baja por el pericardio del ventrículo izquierdo (Snell p. 479; Gray p. 397). Que pase entre la arteria y la vena subclavias no se confirma en los libros consultados: sin confirmar. En el modelo no hay pericardio: el tubo va sobre el corazón y roza la superficie de los pulmones, y acaba sobre el diafragma sin los ramos terminales. ' + SC,
         'origen': 'Ramos anteriores de C3, C4 y C5 (plexo cervical y raíz de C5)', 'destino': 'Diafragma, pericardio, pleura mediastínica y peritoneo de la cara inferior del centro tendinoso',
         'ramas': 'Ramos pericárdicos, pleurales y diafragmáticos; los terminales cruzan el diafragma (el derecho por el orificio de la vena cava) (Snell p. 479)',
         'territorio': 'Motor: único nervio motor del diafragma (cada nervio, la mitad). Sensitivo: pleura mediastínica, pericardio, pleura y peritoneo del centro tendinoso (Snell p. 479).',
         'funcion': 'Mueve el diafragma en la respiración.', 'clinica': 'Un tumor del mediastino o su sección en el cuello paraliza medio diafragma (Snell p. 479); la irritación del peritoneo diafragmático se refiere a la piel del hombro (Gray p. 74); una lesión medular por encima de C5 detiene la respiración (Gray p. 144).'},
        {'descripcion': 'It arises in the neck from the anterior rami of C3, C4 and C5 and runs down the front of scalenus anterior (Latarjet p. 406; Snell p. 1175); it passes behind the subclavian vein (Snell p. 1192) and enters the thorax. The right one follows the right side of the brachiocephalic vein and superior vena cava, passes in front of the root of the lung and runs down the pericardium, which separates it from the right atrium, and then down the right side of the inferior vena cava; the left one descends on the left side of the left subclavian artery, crosses the aortic arch above the vagus, passes in front of the root of the lung and runs down the pericardium of the left ventricle (Snell p. 479; Gray p. 397). That it passes between the subclavian artery and vein is not confirmed in the books consulted: unconfirmed. The model has no pericardium: the tube runs over the heart and touches the lung surface, and ends on the diaphragm without terminal branches. ' + SC_EN,
         'origen': 'Anterior rami of C3, C4 and C5 (cervical plexus and C5 root)', 'destino': 'Diaphragm, pericardium, mediastinal pleura and peritoneum of the underside of the central tendon',
         'ramas': 'Pericardial, pleural and diaphragmatic branches; the terminal ones cross the diaphragm (the right through the vena caval opening) (Snell p. 479)',
         'territorio': 'Motor: the only motor nerve of the diaphragm (each nerve, one half). Sensory: mediastinal pleura, pericardium, pleura and peritoneum of the central tendon (Snell p. 479).',
         'funcion': 'Moves the diaphragm in breathing.', 'clinica': 'A mediastinal tumour or its section in the neck paralyses half of the diaphragm (Snell p. 479); irritation of the diaphragmatic peritoneum is referred to the shoulder skin (Gray p. 74); a cord lesion above C5 stops breathing (Gray p. 144).'}),
    'Recurrent laryngeal nerve': (
        {'descripcion': 'El derecho nace del vago en la raíz del cuello, rodea la arteria subclavia derecha y sube entre la tráquea y el esófago; el izquierdo nace del vago al cruzar el arco aórtico, rodea el ligamento arterioso y sube por el surco entre tráquea y esófago (Snell pp. 479 y 1214; Gray pp. 247 y 1092). Sube cerca de la arteria tiroidea inferior y entra en la laringe por debajo del borde del constrictor inferior (Snell p. 1214; Gray p. 1092). En el modelo el izquierdo nace del vago bajo el cayado y sube por detrás de él, sin dibujar el asa completa por detrás del ligamento arterioso (el ligamento no está modelado); el tubo acaba sobre el borde inferior del cricoides. ' + SC,
         'origen': 'Nervio vago (X)', 'destino': 'Músculos intrínsecos de la laringe salvo el cricotiroideo; mucosa laríngea bajo las cuerdas vocales',
         'ramas': 'Ramos cardíacos, traqueales y esofágicos; ramo laríngeo inferior (Snell p. 1214)',
         'territorio': 'Motor: todos los músculos de la laringe salvo el cricotiroideo. Sensitivo: mucosa de la laringe por debajo de las cuerdas vocales y de la parte alta de la tráquea (Snell p. 1214).',
         'funcion': 'Abre y cierra la glotis y tensa las cuerdas vocales.', 'clinica': 'Su lesión da ronquera y parálisis de la cuerda vocal; un tumor del vértice del pulmón derecho (Pancoast) o del cayado puede comprimirlo (Gray p. 247).'},
        {'descripcion': 'The right one arises from the vagus at the root of the neck, hooks round the right subclavian artery and ascends between the trachea and the oesophagus; the left one arises from the vagus as it crosses the aortic arch, hooks round the ligamentum arteriosum and ascends in the groove between trachea and oesophagus (Snell pp. 479 and 1214; Gray pp. 247 and 1092). It ascends close to the inferior thyroid artery and enters the larynx under the lower border of the inferior constrictor (Snell p. 1214; Gray p. 1092). In the model the left one arises from the vagus below the arch and ascends behind it, without drawing the full loop behind the ligamentum arteriosum (the ligament is not modelled); the tube ends at the lower border of the cricoid. ' + SC_EN,
         'origen': 'Vagus nerve (X)', 'destino': 'Intrinsic muscles of the larynx except cricothyroid; laryngeal mucosa below the vocal folds',
         'ramas': 'Cardiac, tracheal and oesophageal branches; inferior laryngeal branch (Snell p. 1214)',
         'territorio': 'Motor: all the laryngeal muscles except cricothyroid. Sensory: mucosa of the larynx below the vocal folds and of the upper trachea (Snell p. 1214).',
         'funcion': 'Opens and closes the glottis and tenses the vocal folds.', 'clinica': 'Its injury gives hoarseness and vocal fold paralysis; a tumour of the apex of the right lung (Pancoast) or of the arch can compress it (Gray p. 247).'}),
    'Superior laryngeal nerve': (
        {'descripcion': 'Nace del vago bajo la base del cráneo, baja por la cara medial de la carótida interna y, por encima de la laringe, se divide en el nervio laríngeo interno y el externo (Snell pp. 1186, 1214 y 1295; Gray p. 1094). En el modelo se divide junto al asta mayor del hioides. ' + SC,
         'origen': 'Nervio vago (X), ganglio inferior', 'destino': 'Mucosa laríngea y músculo cricotiroideo', 'ramas': 'Rama interna y rama externa (Snell p. 1214)',
         'territorio': 'Sensitivo: mucosa de la fosa piriforme y de la laringe hasta las cuerdas vocales (rama interna). Motor: cricotiroideo (rama externa) (Snell p. 1214).',
         'funcion': 'Sensibilidad laríngea y tensión de las cuerdas vocales.', 'clinica': 'Su lesión durante la cirugía tiroidea (cerca de la arteria tiroidea superior) debilita la voz aguda (cricotiroideo): sin confirmar en los libros consultados.'},
        {'descripcion': 'It arises from the vagus below the skull base, descends medial to the internal carotid and, above the larynx, divides into the internal and external laryngeal nerves (Snell pp. 1186, 1214 and 1295; Gray p. 1094). In the model it divides beside the greater horn of the hyoid. ' + SC_EN,
         'origen': 'Vagus nerve (X), inferior ganglion', 'destino': 'Laryngeal mucosa and cricothyroid muscle', 'ramas': 'Internal and external branches (Snell p. 1214)',
         'territorio': 'Sensory: mucosa of the piriform fossa and of the larynx down to the vocal folds (internal branch). Motor: cricothyroid (external branch) (Snell p. 1214).',
         'funcion': 'Laryngeal sensation and tension of the vocal folds.', 'clinica': 'Its injury during thyroid surgery (close to the superior thyroid artery) weakens the high-pitched voice (cricothyroid): unconfirmed in the books consulted.'}),
    'Internal branch of superior laryngeal nerve': (
        {'descripcion': 'Penetra en la cara lateral de la membrana tirohioidea, acompañado de la arteria laríngea superior, y entra en la laringe (Snell p. 1295; Gray p. 1092). En el modelo el tubo acaba en la cara externa de la membrana (la membrana no es obstáculo ni se perfora). ' + SC,
         'origen': 'Nervio laríngeo superior', 'destino': 'Mucosa de la fosa piriforme y de la laringe hasta las cuerdas vocales', 'ramas': None,
         'territorio': 'Sensitivo: mucosa de la fosa piriforme y de la laringe hasta las cuerdas vocales (Snell p. 1214).', 'funcion': 'Sensibilidad de la entrada de la laringe (tos).', 'clinica': None},
        {'descripcion': 'It pierces the lateral side of the thyrohyoid membrane, together with the superior laryngeal artery, and enters the larynx (Snell p. 1295; Gray p. 1092). In the model the tube ends on the outer face of the membrane (the membrane is not an obstacle and is not pierced). ' + SC_EN,
         'origen': 'Superior laryngeal nerve', 'destino': 'Mucosa of the piriform fossa and of the larynx down to the vocal folds', 'ramas': None,
         'territorio': 'Sensory: mucosa of the piriform fossa and of the larynx down to the vocal folds (Snell p. 1214).', 'funcion': 'Sensation of the laryngeal inlet (cough).', 'clinica': None}),
    'External branch of superior laryngeal nerve': (
        {'descripcion': 'Desciende por fuera de la laringe, cerca de la arteria tiroidea superior, y llega al músculo cricotiroideo (Snell pp. 1214 y 1295). En el modelo baja por fuera de la lámina del tiroides hasta el cricotiroideo. ' + SC,
         'origen': 'Nervio laríngeo superior', 'destino': 'Músculo cricotiroideo', 'ramas': None, 'territorio': 'Motor: cricotiroideo (Snell p. 1214).',
         'funcion': 'Tensa las cuerdas vocales.', 'clinica': None},
        {'descripcion': 'It descends on the outside of the larynx, close to the superior thyroid artery, and reaches the cricothyroid muscle (Snell pp. 1214 and 1295). In the model it runs down outside the thyroid lamina to the cricothyroid. ' + SC_EN,
         'origen': 'Superior laryngeal nerve', 'destino': 'Cricothyroid muscle', 'ramas': None, 'territorio': 'Motor: cricothyroid (Snell p. 1214).',
         'funcion': 'Tenses the vocal folds.', 'clinica': None}),
}

cat = cargar('catalog.json')
ids = {r[0] for r in cat}
nuevas = 0
for i, en, es, la, lado, reg in PZ:
    if i not in ids:
        cat.append([i, en, es, la, 'nervioso_periferico', lado, ''])
        nuevas += 1
guardar('catalog.json', cat)

info, ien = cargar('info.json'), cargar('info_en.json')
for en, (fe, fn) in FICHA.items():
    es = next(p[2] for p in PZ if p[1] == en)
    la = next(p[3] for p in PZ if p[1] == en)
    info['rest'][en] = {'es': es, 'la': la, 'tipo': 'nervio', **fe}
    ien['rest|' + en] = {'es': en, 'la': la, 'tipo': 'nerve', **fn}
guardar('info.json', info)
guardar('info_en.json', ien)

ex = cargar('extras.json')
for i, *_, reg in PZ:
    ex['reg'][i] = reg
guardar('extras.json', ex)
print('catálogo: +%d filas; fichas:' % nuevas, len(FICHA))
