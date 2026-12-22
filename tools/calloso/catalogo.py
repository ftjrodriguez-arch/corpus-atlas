#!/usr/bin/env python3
"""B11.2 · Añade al catálogo las fibras del cuerpo calloso y de las comisuras (ids q1…q9, data/calloso.json) y sus fichas en español e inglés.
Uso (desde la raíz): python tools/calloso/catalogo.py   (se puede repetir: no duplica).
Solo español e inglés (regla del proyecto). Todo el contenido clínico está PENDIENTE DE REVISIÓN PROFESIONAL.
«[sin confirmar]» = sin cita en los libros del usuario. PRO = Prometheus, Cabeza, cuello y neuroanatomía (página impresa = archivo − 17)."""
import json
d = json.load(open('data/calloso.json', encoding='utf-8'))
CFG = dict(ensure_ascii=False, separators=(',', ':'))
ESQ_ES = ' Haz esquemático modelado con Blender (no es una tractografía): cada fibra cruza el plano medio por dentro de la malla del atlas y llega a la corteza por la sustancia blanca; el número de fibras es didáctico.'
ESQ_EN = ' Schematic bundle modelled with Blender (not tractography): each fibre crosses the midline inside the atlas mesh and reaches the cortex through the white matter; the number of fibres is didactic.'
PEND_ES, PEND_EN = ' Pendiente de revisión profesional.', ' Pending professional review.'
# clave: (descripción es, función es, clínica es, descripción en, función en, clínica en)
F = {
 'pico': ('Parte más inferior y anterior del cuerpo calloso: el pico (rostro) continúa la rodilla hacia abajo y atrás (PRO p. 335 D). Las fibras dibujadas salen de él hacia la corteza frontal basal; su territorio exacto [sin confirmar].',
          'Fibras comisurales: unen regiones corticales iguales de los dos hemisferios (PRO p. 334 A).',
          'Sin signo propio citado [sin confirmar].',
          'Lowest and most anterior part of the corpus callosum: the rostrum continues the genu downwards and backwards (PRO p. 335 D). The fibres drawn run from it to the basal frontal cortex; their exact territory [unconfirmed].',
          'Commissural fibres: they join equivalent cortical regions of the two hemispheres (PRO p. 334 A).',
          'No specific sign cited [unconfirmed].'),
 'rodilla': ('Parte anterior y curva del cuerpo calloso. Sus fibras forman el fórceps menor (fórceps frontal), que une los dos lóbulos frontales (PRO pp. 335 D, 540).',
             'Fibras comisurales del lóbulo frontal (PRO p. 540).',
             'En la comisurotomía (PRO: comisurectomía) por epilepsia se secciona el cuerpo calloso junto con la comisura anterior y se interrumpe la comunicación entre los hemisferios en el telencéfalo (pacientes «split-brain», PRO pp. 335 D, 496 A); la sección parcial (solo las partes anteriores) [sin confirmar].',
             'Anterior curved part of the corpus callosum. Its fibres form the forceps minor (frontal forceps), which joins the two frontal lobes (PRO pp. 335 D, 540).',
             'Commissural fibres of the frontal lobe (PRO p. 540).',
             'In commissurotomy (PRO: "comisurectomía") for epilepsy the corpus callosum is cut together with the anterior commissure and communication between the hemispheres is interrupted at telencephalic level ("split-brain" patients, PRO pp. 335 D, 496 A); partial section (anterior parts only) [unconfirmed].'),
 'tronco': ('Cuerpo del cuerpo calloso: forma el techo y la pared anterior de los ventrículos laterales (PRO p. 540). Sus fibras se abren en abanico hacia la corteza (radiación del cuerpo calloso, PRO p. 335 D); en los cortes sagitales es difícil distinguirlo del resto de la sustancia blanca (PRO p. 440).',
            'Vía comisural que conecta áreas con funciones similares de los dos hemisferios (PRO p. 440). Es con diferencia la vía comisural más importante (PRO p. 496 A).',
            'Su sección impide que las dos mitades del cerebro se comuniquen (pacientes de «cerebro dividido», PRO p. 335 D).',
            'Body of the corpus callosum: it forms the roof and anterior wall of the lateral ventricles (PRO p. 540). Its fibres fan out towards the cortex (callosal radiation, PRO p. 335 D); in sagittal sections it is hard to tell from the rest of the white matter (PRO p. 440).',
            'Commissural pathway linking areas with similar functions of the two hemispheres (PRO p. 440). It is by far the most important commissural pathway (PRO p. 496 A).',
            'Cutting it prevents the two halves of the brain from communicating ("split-brain" patients, PRO p. 335 D).'),
 'esplenio': ('Rodete: extremo posterior engrosado del cuerpo calloso. Sus fibras forman el fórceps mayor (fórceps occipital) hacia los lóbulos parietal y occipital (PRO pp. 335 D, 540). El istmo es el segmento de transición entre el tronco y el esplenio.',
              'Fibras comisurales de los lóbulos parietal y occipital (PRO p. 540).',
              'Sin signo propio citado [sin confirmar]. Nota: en algunos estudios el istmo (segmento entre el cuerpo y el esplenio) es un 25 % mayor en la mujer; el resultado es muy discutido (PRO p. 496 A).',
              'Splenium: thickened posterior end of the corpus callosum. Its fibres form the forceps major (occipital forceps) towards the parietal and occipital lobes (PRO pp. 335 D, 540). The isthmus is the transition segment between the body and the splenium.',
              'Commissural fibres of the parietal and occipital lobes (PRO p. 540).',
              'No specific sign cited [unconfirmed]. Note: in some studies the isthmus (segment between the body and the splenium) is 25 % larger in women; the result is much disputed (PRO p. 496 A).'),
 'tapetum': ('Tractos mediales del cuerpo calloso que provienen de las regiones temporal y occipital: constituyen el tapetum, que forma el techo de la prolongación temporal del ventrículo lateral y la pared lateral de su prolongación occipital (Latarjet, latarjet1\\p0190). Las fibras se unen al esplenio. El recorrido dibujado [sin confirmar]: curvas lisas esquemáticas que siguen esa pared a unos 3 mm de la cavidad, dentro de la sustancia blanca. PRO p. 540 dice que los lóbulos temporales se comunican sobre todo por la porción posterior de la comisura anterior.',
             'Fibras comisurales de origen temporal y occipital (Latarjet, latarjet1\\p0190).', 'Sin signo propio citado [sin confirmar].',
             'Medial tracts of the corpus callosum that come from the temporal and occipital regions: they make up the tapetum, which forms the roof of the temporal extension of the lateral ventricle and the lateral wall of its occipital extension (Latarjet, latarjet1\\p0190). The fibres join the splenium. The course drawn [unconfirmed]: smooth schematic curves that follow that wall about 3 mm from the cavity, inside the white matter. PRO p. 540 says the temporal lobes communicate mainly through the posterior part of the anterior commissure.',
             'Commissural fibres of temporal and occipital origin (Latarjet, latarjet1\\p0190).', 'No specific sign cited [unconfirmed].'),
 'ca_anterior': ('Porción anterior de la comisura anterior, inmediatamente delante de la lámina terminal (pared anterior del III ventrículo): une los núcleos olfatorios (PRO p. 540). Las fibras llegan hasta la sustancia blanca basal del lóbulo frontal; su llegada exacta a los núcleos olfatorios no está modelada. Discrepancia entre libros: Latarjet (latarjet1\\p0192) atribuye a la comisura anterior fibras de los giros del hipocampo y del bulbo olfatorio, mientras que PRO (pp. 402, 540) habla del lóbulo temporal; aquí se sigue PRO.',
                 'Comisura verdadera del telencéfalo: conduce siempre en los dos sentidos (PRO pp. 402, 505).',
                 'Sin signo propio citado [sin confirmar].',
                 'Anterior part of the anterior commissure, immediately in front of the lamina terminalis (anterior wall of the third ventricle): it joins the olfactory nuclei (PRO p. 540). The fibres reach the basal white matter of the frontal lobe; their exact arrival at the olfactory nuclei is not modelled. Discrepancy between books: Latarjet (latarjet1\\p0192) attributes to the anterior commissure fibres of the hippocampal gyri and the olfactory bulb, whereas PRO (pp. 402, 540) speaks of the temporal lobe; PRO is followed here.',
                 'True commissure of the telencephalon: it always conducts in both directions (PRO pp. 402, 505).',
                 'No specific sign cited [unconfirmed].'),
 'ca_posterior': ('Porción posterior de la comisura anterior: une los giros temporales medio e inferior (PRO p. 540); por ella se comunican los lóbulos temporales (PRO p. 540). En el corte frontal aparece a la altura del globo pálido (PRO pp. 422, 441).',
                  'Comisura verdadera del telencéfalo (PRO p. 402).',
                  'En la comisurotomía (PRO: comisurectomía) por epilepsia se secciona junto con el cuerpo calloso (PRO p. 496 A).',
                  'Posterior part of the anterior commissure: it joins the middle and inferior temporal gyri (PRO p. 540); the temporal lobes communicate through it (PRO p. 540). In coronal section it appears at the level of the globus pallidus (PRO pp. 422, 441).',
                  'True commissure of the telencephalon (PRO p. 402).',
                  'In commissurotomy (PRO: "comisurectomía") for epilepsy it is cut together with the corpus callosum (PRO p. 496 A).'),
 'comisura_posterior': ('Comisura epitalámica: entre el receso pineal y el acueducto del cerebro, une el epitálamo izquierdo y el derecho (PRO p. 540); en el corte frontal se ve cortada por su parte frontal (PRO p. 425). Las fibras ocupan solo la malla de la comisura: su origen en los núcleos pretectales no está modelado.',
                        'Comisura del diencéfalo (PRO p. 540).', 'Sin signo propio citado [sin confirmar].',
                        'Epithalamic commissure: between the pineal recess and the cerebral aqueduct, it joins the left and right epithalamus (PRO p. 540); in coronal section it is cut through its frontal part (PRO p. 425). The fibres occupy only the commissure mesh: their origin in the pretectal nuclei is not modelled.',
                        'Commissure of the diencephalon (PRO p. 540).', 'No specific sign cited [unconfirmed].'),
 'comisura_fornix': ('Comisura del fórnix (= comisura hipocámpica): en el límite entre el telencéfalo y el diencéfalo, en el pilar posterior del fórnix, une las partes izquierda y derecha del hipocampo a través de la fimbria del fórnix (PRO p. 540). El fórnix es una vía del sistema límbico que va del hipocampo al diencéfalo (tubérculo mamilar) (PRO pp. 332, 437, 492).',
                     'El sistema límbico tiene una importancia decisiva para el aprendizaje y la memoria (PRO p. 492).',
                     'Lesión de la comisura del fórnix (comisura hipocámpica): la amnesia anterógrada [sin confirmar]. PRO p. 492 solo dice que el sistema límbico es decisivo para el aprendizaje y la memoria, y p. 332 que el hipocampo es el organizador de la memoria.',
                     'Fornical (= hippocampal) commissure: at the border between the telencephalon and the diencephalon, in the posterior pillar of the fornix, it joins the left and right parts of the hippocampus through the fimbria of the fornix (PRO p. 540). The fornix is a limbic pathway running from the hippocampus to the diencephalon (mamillary body) (PRO pp. 332, 437, 492).',
                     'The limbic system is of decisive importance for learning and memory (PRO p. 492).',
                     'Lesion of the fornical commissure (hippocampal commissure): anterograde amnesia [unconfirmed]. PRO p. 492 only says the limbic system is decisive for learning and memory, and p. 332 that the hippocampus is the organiser of memory.'),
}
filas = []
for p in d['piezas']:
    filas.append([p['id'], p['en'], p['es'], p['la'], 'nervioso_central', '', ''])
def ficha(p, lang):
    t = F[p['clave']]; i = 0 if lang == 'es' else 3
    esq = ESQ_ES if lang == 'es' else ESQ_EN
    return {'es': p['es'], 'la': p['la'], 'tipo': {'es': 'fibras comisurales (esquema)', 'en': 'commissural fibres (schematic)'}[lang], 'descripcion': t[i] + esq, 'origen': None, 'destino': None, 'ramas': None, 'territorio': None,
            'funcion': t[i + 1], 'clinica': t[i + 2] + {'es': PEND_ES, 'en': PEND_EN}[lang]}
def rw(f, fn):
    j = json.load(open(f, encoding='utf-8')); fn(j); open(f, 'w', encoding='utf-8').write(json.dumps(j, **CFG))
def cat(j):
    ids = {r[0]: i for i, r in enumerate(j)}
    for r in filas:
        if r[0] in ids: j[ids[r[0]]] = r
        else: j.append(r)
rw('data/catalog.json', cat)
rw('data/info.json', lambda j: [j['rest'].__setitem__(p['en'], ficha(p, 'es')) for p in d['piezas']])
rw('data/info_en.json', lambda j: [j.__setitem__('rest|' + p['en'], ficha(p, 'en')) for p in d['piezas']])
print('catálogo:', len(filas), 'piezas')
