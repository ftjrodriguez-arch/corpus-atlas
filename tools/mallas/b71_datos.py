"""B7.1: datos de los ligamentos craneocervicales (x224–x232): catálogo, fichas (es/en), región y módulo de la columna cervical.
Idempotente: se puede repetir. Solo español e inglés (regla del usuario, 2026-11-29): los demás idiomas quedan vacíos y la app enseña el inglés.

    python tools/mallas/b71_datos.py

Fuentes de las fichas (PDF de los libros del usuario, X:\\referencias-corpus\\texto; «p.» = página del PDF): Latarjet pp. 122 y 124–125, Gray pp. 96–97,
Kapandji III pp. 214–216, Neumann p. 293, Snell p. 109, Prometheus pp. 91–92, Netter p. 42. Los libros no dan medidas: las del modelo, sin confirmar."""
import json, os

REPO = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
D = lambda n: os.path.join(REPO, 'data', n)


def cargar(n):
    return json.load(open(D(n), encoding='utf-8'))


def guardar(n, d):
    open(D(n), 'w', encoding='utf-8', newline='').write(json.dumps(d, separators=(',', ':'), ensure_ascii=False))


# id, nombre en inglés, español, latín, lado
PZ = [
    ('x224', 'Transverse ligament of atlas', 'Ligamento transverso del atlas', 'Ligamentum transversum atlantis', ''),
    ('x225', 'Superior longitudinal fascicle of cruciate ligament of atlas', 'Fascículo longitudinal superior del ligamento cruciforme del atlas', 'Fasciculus longitudinalis superior ligamenti cruciformis atlantis', ''),
    ('x226', 'Inferior longitudinal fascicle of cruciate ligament of atlas', 'Fascículo longitudinal inferior del ligamento cruciforme del atlas', 'Fasciculus longitudinalis inferior ligamenti cruciformis atlantis', ''),
    ('x227', 'Alar ligament', 'Ligamento alar', 'Ligamentum alare', 'izquierdo'),
    ('x228', 'Alar ligament', 'Ligamento alar', 'Ligamentum alare', 'derecho'),
    ('x229', 'Apical ligament of dens', 'Ligamento apical del diente', 'Ligamentum apicis dentis', ''),
    ('x230', 'Tectorial membrane', 'Membrana tectoria', 'Membrana tectoria', ''),
    ('x231', 'Anterior atlanto-occipital membrane', 'Membrana atlantooccipital anterior', 'Membrana atlantooccipitalis anterior', ''),
    ('x232', 'Posterior atlanto-occipital membrane', 'Membrana atlantooccipital posterior', 'Membrana atlantooccipitalis posterior', ''),
]
CIT = 'Los libros no dan medidas: las del modelo, sin confirmar.'
CIT_EN = 'The books give no measurements: those of the model are unconfirmed.'
# fichas por nombre en inglés: (es, en); cada una {articulacion, une, funcion, clinica}
FICHA = {
    'Transverse ligament of atlas': (
        {'articulacion': 'Articulación atlantoaxial media (atlantoodontoidea)',
         'une': 'Cara medial de una masa lateral del atlas → cara medial de la otra, por detrás del diente del axis (brazo transversal del ligamento cruciforme)',
         'funcion': 'Mantiene el diente contra el arco anterior del atlas y deja que el atlas gire sobre él. Fuentes: Latarjet p. 124, Gray p. 97, Kapandji III p. 216. ' + CIT, 'clinica': None},
        {'articulacion': 'Median atlanto-axial (atlanto-odontoid) joint',
         'une': 'Medial surface of one lateral mass of the atlas → medial surface of the other, behind the dens of the axis (transverse arm of the cruciate ligament)',
         'funcion': 'Holds the dens against the anterior arch of the atlas and lets the atlas pivot on it. Sources: Latarjet p. 124, Gray p. 97, Kapandji III p. 216. ' + CIT_EN, 'clinica': None}),
    'Superior longitudinal fascicle of cruciate ligament of atlas': (
        {'articulacion': 'Articulaciones atlantoaxial media y atlantooccipital',
         'une': 'Borde superior del ligamento transverso → porción basilar del occipital, por delante del borde del agujero magno (fascículo occipitotransverso)',
         'funcion': 'Brazo ascendente de la cruz del ligamento cruciforme. Fuentes: Latarjet p. 124, Kapandji III p. 216, Gray p. 96, Netter p. 42. ' + CIT, 'clinica': None},
        {'articulacion': 'Median atlanto-axial and atlanto-occipital joints',
         'une': 'Upper edge of the transverse ligament → basilar part of the occipital bone, in front of the rim of the foramen magnum (occipitotransverse fascicle)',
         'funcion': 'Ascending arm of the cross of the cruciate ligament. Sources: Latarjet p. 124, Kapandji III p. 216, Gray p. 96, Netter p. 42. ' + CIT_EN, 'clinica': None}),
    'Inferior longitudinal fascicle of cruciate ligament of atlas': (
        {'articulacion': 'Articulación atlantoaxial media',
         'une': 'Borde inferior del ligamento transverso → cara posterior del cuerpo del axis (fascículo transversoaxoideo)',
         'funcion': 'Brazo descendente de la cruz del ligamento cruciforme. Fuentes: Latarjet p. 124, Kapandji III p. 216, Gray p. 96, Netter p. 42. ' + CIT, 'clinica': None},
        {'articulacion': 'Median atlanto-axial joint',
         'une': 'Lower edge of the transverse ligament → posterior surface of the body of the axis (transversoaxoid fascicle)',
         'funcion': 'Descending arm of the cross of the cruciate ligament. Sources: Latarjet p. 124, Kapandji III p. 216, Gray p. 96, Netter p. 42. ' + CIT_EN, 'clinica': None}),
    'Alar ligament': (
        {'articulacion': 'Articulaciones atlantoaxial y atlantooccipital',
         'une': 'Zona superolateral del diente del axis → cara medial del cóndilo occipital del mismo lado',
         'funcion': 'Cordones robustos, oblicuos hacia arriba y lateral; limitan la rotación axial de la cabeza y del atlas respecto al axis y también la flexión lateral (Neumann p. 293). Fuentes: Latarjet p. 125, Gray p. 97, Kapandji III p. 216, Snell p. 109. ' + CIT, 'clinica': None},
        {'articulacion': 'Atlanto-axial and atlanto-occipital joints',
         'une': 'Superolateral part of the dens of the axis → medial surface of the occipital condyle of the same side',
         'funcion': 'Strong cords running obliquely upward and laterally; they limit axial rotation of the head and atlas on the axis and also lateral flexion (Neumann p. 293). Sources: Latarjet p. 125, Gray p. 97, Kapandji III p. 216, Snell p. 109. ' + CIT_EN, 'clinica': None}),
    'Apical ligament of dens': (
        {'articulacion': 'Articulación atlantoaxial media',
         'une': 'Vértice del diente del axis → borde anterior del agujero magno',
         'funcion': 'Cordón corto, impar y medio, entre los dos alares; Latarjet lo llama «suspensor del diente» (p. 125; también Snell p. 109 y Kapandji III p. 216). Su papel mecánico no aparece en los libros: sin confirmar. ' + CIT, 'clinica': None},
        {'articulacion': 'Median atlanto-axial joint',
         'une': 'Apex of the dens of the axis → anterior rim of the foramen magnum',
         'funcion': 'Short, single, median cord between the two alar ligaments; Latarjet calls it the «suspensor of the dens» (p. 125; also Snell p. 109, Kapandji III p. 216). Its mechanical role is not given in the books: unconfirmed. ' + CIT_EN, 'clinica': None}),
    'Tectorial membrane': (
        {'articulacion': 'Articulaciones atlantoaxial y atlantooccipital',
         'une': 'Cara posterior del cuerpo del axis (continuación del ligamento longitudinal posterior) → porción basilar del occipital, justo por delante del agujero magno, dentro del conducto vertebral',
         'funcion': 'Hoja firme y ancha que cubre por detrás el diente, el ligamento transverso, los alares y el apical; refuerza la unión del cráneo con la columna al limitar los extremos de la flexión y de la extensión (Neumann p. 293, Snell p. 109). Fuentes: Latarjet p. 124, Kapandji III p. 216. ' + CIT, 'clinica': None},
        {'articulacion': 'Atlanto-axial and atlanto-occipital joints',
         'une': 'Posterior surface of the body of the axis (continuation of the posterior longitudinal ligament) → basilar part of the occipital bone, just in front of the foramen magnum, inside the vertebral canal',
         'funcion': 'Firm, broad sheet that covers the dens, the transverse, alar and apical ligaments from behind; it reinforces the link between skull and spine by limiting the extremes of flexion and extension (Neumann p. 293, Snell p. 109). Sources: Latarjet p. 124, Kapandji III p. 216. ' + CIT_EN, 'clinica': None}),
    'Anterior atlanto-occipital membrane': (
        {'articulacion': 'Articulación atlantooccipital',
         'une': 'Borde anterior del agujero magno (apófisis basilar del occipital) → borde superior del arco anterior del atlas',
         'funcion': 'Continuación hacia arriba del ligamento longitudinal anterior; cierra por delante el espacio entre el cráneo y el atlas (Snell p. 109, Kapandji III p. 215). Solo la parte media: las fibras anterolaterales no están modeladas. ' + CIT, 'clinica': None},
        {'articulacion': 'Atlanto-occipital joint',
         'une': 'Anterior rim of the foramen magnum (basilar process of the occipital bone) → upper border of the anterior arch of the atlas',
         'funcion': 'Upward continuation of the anterior longitudinal ligament; it closes the gap between skull and atlas in front (Snell p. 109, Kapandji III p. 215). Median part only: the anterolateral fibres are not modelled. ' + CIT_EN, 'clinica': None}),
    'Posterior atlanto-occipital membrane': (
        {'articulacion': 'Articulación atlantooccipital',
         'une': 'Borde posterior del agujero magno → borde superior del arco posterior del atlas',
         'funcion': 'Lámina ancha equivalente a un ligamento amarillo; cierra por detrás el espacio occipitovertebral (Latarjet p. 122, Snell p. 109, Kapandji III p. 215). El modelo no tiene el orificio por el que pasan la arteria vertebral y el primer nervio cervical (Kapandji III). ' + CIT,
         'clinica': 'Por este espacio se hace la punción suboccipital (Latarjet p. 122).'},
        {'articulacion': 'Atlanto-occipital joint',
         'une': 'Posterior rim of the foramen magnum → upper border of the posterior arch of the atlas',
         'funcion': 'Broad sheet equivalent to a ligamentum flavum; it closes the occipito-vertebral space behind (Latarjet p. 122, Snell p. 109, Kapandji III p. 215). The model lacks the opening for the vertebral artery and the first cervical nerve (Kapandji III). ' + CIT_EN,
         'clinica': 'The suboccipital puncture is made through this space (Latarjet p. 122).'}),
}
# texto breve por movimiento para el módulo de la columna cervical (es, en)
MOD = {
    'Transverse ligament of atlas': ('Pasa por detrás del diente y lo aprieta contra el arco anterior del atlas: el atlas gira sobre el diente sin desplazarse hacia delante.',
                                    'It passes behind the dens and presses it against the anterior arch of the atlas: the atlas turns on the dens without sliding forward.'),
    'Superior longitudinal fascicle of cruciate ligament of atlas': ('Sube desde el transverso hasta el borde del agujero magno: es el brazo superior de la cruz del ligamento cruciforme.',
                                                                    'It rises from the transverse ligament to the rim of the foramen magnum: the upper arm of the cross of the cruciate ligament.'),
    'Inferior longitudinal fascicle of cruciate ligament of atlas': ('Baja desde el transverso hasta la cara posterior del cuerpo del axis: es el brazo inferior de la cruz.',
                                                                    'It descends from the transverse ligament to the back of the body of the axis: the lower arm of the cross.'),
    'Alar ligament': ('Del diente al cóndilo occipital. Al girar la cabeza sobre el axis se tensan y frenan la rotación; también limitan la inclinación lateral.',
                      'From the dens to the occipital condyle. As the head turns on the axis they tighten and stop the rotation; they also limit lateral flexion.'),
    'Apical ligament of dens': ('Cordón corto entre el vértice del diente y el borde anterior del agujero magno, entre los dos alares.',
                                'Short cord between the apex of the dens and the front rim of the foramen magnum, between the two alar ligaments.'),
    'Tectorial membrane': ('Continuación del ligamento longitudinal posterior por detrás del diente y de la cruz del cruciforme; limita los extremos de la flexión y de la extensión.',
                           'Continuation of the posterior longitudinal ligament behind the dens and the cruciate cross; it limits the extremes of flexion and extension.'),
    'Anterior atlanto-occipital membrane': ('Continúa hacia arriba el ligamento longitudinal anterior, del arco anterior del atlas al agujero magno.',
                                            'It continues the anterior longitudinal ligament upward, from the anterior arch of the atlas to the foramen magnum.'),
    'Posterior atlanto-occipital membrane': ('Lámina ancha, como un ligamento amarillo, entre el agujero magno y el arco posterior del atlas.',
                                             'Broad sheet, like a ligamentum flavum, between the foramen magnum and the posterior arch of the atlas.'),
}
PLL_ES = 'Va por detrás de los cuerpos, dentro del conducto, y frena la flexión. Hacia el occipital se continúa con la membrana tectoria, que ya está en el modelo.'
PLL_EN = 'It runs behind the bodies, inside the canal, and limits flexion. Towards the occiput it continues as the tectorial membrane, now in the model.'

cat = cargar('catalog.json')
ids = {r[0] for r in cat}
nuevas = 0
for i, en, es, la, lado in PZ:
    if i not in ids:
        cat.append([i, en, es, la, 'articular', lado, ''])
        nuevas += 1
guardar('catalog.json', cat)

info, ien = cargar('info.json'), cargar('info_en.json')
for en, (fe, fn) in FICHA.items():
    es = next(p[2] for p in PZ if p[1] == en)
    la = next(p[3] for p in PZ if p[1] == en)
    info['lig'][en] = {'es': es, 'la': la, 'tipo': 'ligamento', **fe}
    ien['lig|' + en] = {'es': en, 'la': la, 'tipo': 'ligament', **fn}
guardar('info.json', info)
guardar('info_en.json', ien)

ex = cargar('extras.json')
for i, *_ in PZ:
    ex['reg'][i] = 'Cuello'
guardar('extras.json', ex)

ar = cargar('artic.json')
M = next(m for m in ar['mods'] if m['id'] == 'cervical')
for l in M['lig']:
    if l['en'] == 'Posterior longitudinal ligament':
        l['f'] = [PLL_ES, PLL_EN, '', '', '']                  # el significado cambia (la tectoria ya está): pt, fr y de vacíos → inglés
for en, (e, n) in MOD.items():
    f = [e, n, '', '', '']
    for l in M['lig']:
        if l['en'] == en:
            l['f'] = f
            break
    else:
        M['lig'].append({'en': en, 'f': f})
guardar('artic.json', ar)
print('catálogo: +%d filas; fichas:' % nuevas, len(FICHA), '; módulo cervical: lig =', len(M['lig']))
