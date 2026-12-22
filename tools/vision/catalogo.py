#!/usr/bin/env python3
"""B10.5 · Añade al catálogo las piezas de la retina por capas (ids y1…y19, data/retina.json) y sus fichas en español e inglés.
Uso (desde la raíz): python tools/vision/catalogo.py   (se puede repetir: no duplica).
Solo español e inglés. Contenido PENDIENTE DE REVISIÓN PROFESIONAL. «[sin confirmar]» = sin cita en los libros del usuario.
PRO = Prometheus, Cabeza, cuello y neuroanatomía (página impresa = archivo − 17)."""
import json
d = json.load(open('data/retina.json', encoding='utf-8'))
CFG = dict(ensure_ascii=False, separators=(',', ':'))
ESQ_ES = ' Esquema ampliado y no a escala (la retina real es mucho más fina): el espesor de cada capa es didáctico.'
ESQ_EN = ' Enlarged schematic, not to scale (the real retina is much thinner): the thickness of each layer is didactic.'
# clave: (desc es, función es, clínica es, desc en, función en, clínica en)
F = {
 'coroides': ('Capa vascular situada por fuera de la retina; sus coriocapilares nutren los fotorreceptores a través de la membrana de Bruch (PRO p. 169 C).', 'Intercambio metabólico con las células fotorreceptoras (PRO p. 169 C).', None,
              'Vascular layer outside the retina; its choriocapillaris nourish the photoreceptors through Bruch\'s membrane (PRO p. 169 C).', 'Metabolic exchange with the photoreceptor cells (PRO p. 169 C).', None),
 'bruch': ('Membrana con fibras elásticas y fibrillas colágenas, entre la coroides y el epitelio pigmentario (PRO p. 169 C).', 'Hace posible el intercambio metabólico entre los coriocapilares y las células fotorreceptoras (PRO p. 169 C).', None,
           'Membrane with elastic fibres and collagen fibrils between the choroid and the pigment epithelium (PRO p. 169 C).', 'Allows metabolic exchange between the choriocapillaris and the photoreceptor cells (PRO p. 169 C).', None),
 'epitelio': ('Capa más externa de la retina (capa 1), apoyada sobre la membrana de Bruch (PRO p. 169 C).', 'Los fotorreceptores solo contactan con él por sus segmentos externos, sin estructuras de adherencia (PRO p. 169 C).',
              'Desprendimiento de retina: la falta de adherencia entre fotorreceptores y epitelio pigmentario permite que la retina se separe de él; sin tratamiento provoca ceguera (PRO p. 169 C).',
              'Outermost layer of the retina (layer 1), resting on Bruch\'s membrane (PRO p. 169 C).', 'Photoreceptors touch it only through their outer segments, with no adhesion structures (PRO p. 169 C).',
              'Retinal detachment: the lack of adhesion between photoreceptors and the pigment epithelium lets the retina separate from it; untreated, it causes blindness (PRO p. 169 C).'),
 'fotorec': ('Apófisis (segmentos externos) de los conos y bastones (capa 2). Los fotorreceptores sensibles a la luz miran hacia el lado opuesto a ella (inversión de la retina, PRO pp. 169 C, 476 B).', 'Transforman estímulos lumínicos en señales electroquímicas: bastones (100–125 millones, visión en penumbra y nocturna) y conos (6–7 millones, rojo, verde y azul) (PRO p. 169 C).', None,
            'Processes (outer segments) of cones and rods (layer 2). The light-sensitive photoreceptors face away from the light (inversion of the retina, PRO pp. 169 C, 476 B).', 'They transform light stimuli into electrochemical signals: rods (100–125 million, dim and night vision) and cones (6–7 million, red, green and blue) (PRO p. 169 C).', None),
 'lim_ext': ('Capa limitante externa (capa 3), a la que llegan las células de Müller (PRO p. 169 C).', 'Marco de sostén de las neuronas junto con la limitante interna (PRO p. 169 C).', None,
             'External limiting layer (layer 3), reached by the Müller cells (PRO p. 169 C).', 'Supporting framework of the neurons together with the internal limiting layer (PRO p. 169 C).', None),
 'nuc_ext': ('Capa nuclear externa (capa 4): núcleos celulares de los fotorreceptores, 1.ª neurona de la vía óptica (PRO p. 169 C).', 'Cuerpos celulares de los conos y bastones (PRO p. 169 C).', None,
             'Outer nuclear layer (layer 4): cell nuclei of the photoreceptors, 1st neuron of the visual pathway (PRO p. 169 C).', 'Cell bodies of cones and rods (PRO p. 169 C).', None),
 'plex_ext': ('Capa plexiforme externa (capa 5): sinapsis entre fotorreceptores, células bipolares y células horizontales (PRO p. 169 C).', 'Primera interconexión vertical y lateral de la retina (PRO p. 169 C).', None,
              'Outer plexiform layer (layer 5): synapses between photoreceptors, bipolar cells and horizontal cells (PRO p. 169 C).', 'First vertical and lateral interconnection of the retina (PRO p. 169 C).', None),
 'nuc_int': ('Capa nuclear interna (capa 6, «capa interna de Körner»): núcleos de las células bipolares, 2.ª neurona (PRO p. 169 C).', 'Reciben señales de los fotorreceptores y las transmiten a las células ganglionares (PRO p. 169 C).', None,
             'Inner nuclear layer (layer 6, "inner layer of Körner"): nuclei of the bipolar cells, 2nd neuron (PRO p. 169 C).', 'They receive signals from the photoreceptors and pass them to the ganglion cells (PRO p. 169 C).', None),
 'plex_int': ('Capa plexiforme interna (capa 7): sinapsis entre bipolares, amacrinas y células ganglionares (PRO p. 169 C).', 'Segunda interconexión; allí la información de los receptores ya se elabora y se agrupa (convergencia, PRO p. 169 C).', None,
              'Inner plexiform layer (layer 7): synapses between bipolar, amacrine and ganglion cells (PRO p. 169 C).', 'Second interconnection; there the information from the receptors is already processed and grouped (convergence, PRO p. 169 C).', None),
 'ganglionar': ('Capa de núcleos de las células ganglionares (capa 8), 3.ª neurona de la vía óptica (PRO p. 169 C).', 'Sus neuritas forman el nervio óptico (aprox. 1 millón de axones por ojo, PRO p. 169 D). 125 millones de fotorreceptores convergen en 4 millones de células ganglionares (PRO p. 476 B).', None,
               'Ganglion cell nuclei layer (layer 8), 3rd neuron of the visual pathway (PRO p. 169 C).', 'Their neurites form the optic nerve (approx. 1 million axons per eye, PRO p. 169 D). 125 million photoreceptors converge on 4 million ganglion cells (PRO p. 476 B).', None),
 'fibras': ('Capa de fibras nerviosas (capa 9): axones amielínicos de las células ganglionares que van a la papila del nervio óptico (PRO p. 169 D).', 'Salen de la retina por la lámina cribosa y forman el nervio óptico (PRO p. 169 D).', None,
            'Nerve fibre layer (layer 9): unmyelinated axons of the ganglion cells running to the optic disc (PRO p. 169 D).', 'They leave the retina through the lamina cribrosa and form the optic nerve (PRO p. 169 D).', None),
 'lim_int': ('Capa limitante interna (capa 10), en contacto con el cuerpo vítreo; es donde la luz entra en la retina (PRO p. 169 C).', 'La luz atraviesa todas las capas internas antes de llegar a las partes fotosensibles de los receptores (inversión de la retina, PRO p. 169 C).', None,
             'Internal limiting layer (layer 10), in contact with the vitreous body; the light enters the retina here (PRO p. 169 C).', 'Light crosses all the inner layers before reaching the photosensitive parts of the receptors (inversion of the retina, PRO p. 169 C).', None),
 'cono': ('Fotorreceptor para la percepción del color y la visión diurna (1.ª neurona, PRO pp. 169 C, 476 B).', 'Hay conos para el rojo, el verde y el azul. En la fóvea central hay solo conos, sin bastones (PRO p. 169 C, E).', 'Degeneración macular: afección frecuente a cierta edad que puede llevar a la ceguera (PRO p. 171 C).',
          'Photoreceptor for colour and daytime vision (1st neuron, PRO pp. 169 C, 476 B).', 'There are cones for red, green and blue. The central fovea has only cones, no rods (PRO p. 169 C, E).', 'Macular degeneration: a common condition at a certain age that can progress to blindness (PRO p. 171 C).'),
 'baston': ('Fotorreceptor para la visión en blanco y negro (1.ª neurona, PRO p. 476 B).', 'Responsable de la visión en penumbra y nocturna (PRO p. 169 C).', None,
            'Photoreceptor for black-and-white vision (1st neuron, PRO p. 476 B).', 'Responsible for dim and night vision (PRO p. 169 C).', None),
 'bipolar': ('Célula bipolar (2.ª neurona): recibe señales de los fotorreceptores y las transmite a las células ganglionares (PRO p. 169 C).', 'Conexión vertical de la retina (PRO p. 169 C).', None,
             'Bipolar cell (2nd neuron): it receives signals from the photoreceptors and passes them to the ganglion cells (PRO p. 169 C).', 'Vertical connection of the retina (PRO p. 169 C).', None),
 'ganglionar_c': ('Célula ganglionar (3.ª neurona): sus axones se unen en la papila del nervio óptico y van hacia el cuerpo geniculado lateral (PRO p. 169 C).', 'Forma el nervio óptico (PRO p. 169 C).', 'Lesión unilateral del nervio óptico: ceguera total del ojo afectado (amaurosis, PRO p. 478 (1)).',
                 'Ganglion cell (3rd neuron): its axons join at the optic disc and go to the lateral geniculate body (PRO p. 169 C).', 'It forms the optic nerve (PRO p. 169 C).', 'Unilateral optic nerve lesion: total blindness of the affected eye (amaurosis, PRO p. 478 (1)).'),
 'horizontal': ('Célula horizontal: interneurona que establece conexiones laterales en la capa plexiforme externa (PRO p. 169 C).', 'Conexión lateral: las informaciones de los receptores ya se elaboran y agrupan en la retina (PRO p. 169 C).', None,
                'Horizontal cell: interneuron that makes lateral connections in the outer plexiform layer (PRO p. 169 C).', 'Lateral connection: the information from the receptors is already processed and grouped in the retina (PRO p. 169 C).', None),
 'amacrina': ('Célula amacrina: interneurona que establece conexiones laterales en la capa plexiforme interna (PRO p. 169 C).', 'Conexión lateral junto con las células horizontales (PRO p. 169 C).', None,
              'Amacrine cell: interneuron that makes lateral connections in the inner plexiform layer (PRO p. 169 C).', 'Lateral connection together with the horizontal cells (PRO p. 169 C).', None),
 'muller': ('Célula de Müller: glía que atraviesa radialmente la capa nerviosa, de la limitante interna a la externa (PRO p. 169 C).', 'Forma un armazón para las neuronas (PRO p. 169 C).', None,
            'Müller cell: glia that crosses the neural layer radially, from the internal to the external limiting layer (PRO p. 169 C).', 'It forms a scaffold for the neurons (PRO p. 169 C).', None),
}
filas = []
for p in d['piezas']:
    filas.append([p['id'], p['en'], p['es'], '', 'nervioso_central', 'derecho', ''])
def ficha(p, lang):
    k = 'ganglionar_c' if p['clave'] == 'ganglionar' and p['tipo'] == 'celula' else p['clave']
    t = F[k]; i = 0 if lang == 'es' else 3
    esq = ESQ_ES if lang == 'es' else ESQ_EN
    return {'es': p['es'], 'la': '', 'tipo': {'es': 'retina (esquema)', 'en': 'retina (schematic)'}[lang], 'descripcion': t[i] + esq, 'origen': None, 'destino': None, 'ramas': None, 'territorio': None,
            'funcion': t[i + 1], 'clinica': (t[i + 2] + ' ' if t[i + 2] else '') + {'es': 'Pendiente de revisión profesional.', 'en': 'Pending professional review.'}[lang]}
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
