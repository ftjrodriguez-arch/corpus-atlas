#!/usr/bin/env python3
"""Catálogo y fichas (solo español e inglés) de los canales semicirculares nuevos (h46–h51) y nota de origen en la cóclea y el vestíbulo.
Uso: python tools/oido_nih/fichas.py   (desde la raíz; se puede repetir, no duplica)."""
import json
CFG = dict(ensure_ascii=False, separators=(',', ':'))
H = [('h46', 'Anterior semicircular canal', 'Conducto semicircular anterior', 'Canalis semicircularis anterior', 'derecho'),
     ('h47', 'Anterior semicircular canal', 'Conducto semicircular anterior', 'Canalis semicircularis anterior', 'izquierdo'),
     ('h48', 'Posterior semicircular canal', 'Conducto semicircular posterior', 'Canalis semicircularis posterior', 'derecho'),
     ('h49', 'Posterior semicircular canal', 'Conducto semicircular posterior', 'Canalis semicircularis posterior', 'izquierdo'),
     ('h50', 'Lateral semicircular canal', 'Conducto semicircular lateral', 'Canalis semicircularis lateralis', 'derecho'),
     ('h51', 'Lateral semicircular canal', 'Conducto semicircular lateral', 'Canalis semicircularis lateralis', 'izquierdo')]
F = {
 'Anterior semicircular canal': {
  'es': ('oído interno', 'Conducto del laberinto óseo en un plano vertical, el más alto de los tres; su extremo ampollar se abre al vestíbulo y el otro se une al posterior en el pilar común. Modelo del NIH 3D (3DPX-002432, CC BY), separado del resto por el atlas.', 'Detecta las rotaciones de la cabeza en el plano sagital oblicuo (asentir y rotar hacia el hombro).', 'Su dehiscencia ósea (dehiscencia del canal superior) causa vértigo con sonidos fuertes; rara vez interviene en el VPPB.'),
  'en': ('inner ear', 'Channel of the bony labyrinth in a vertical plane, the highest of the three; its ampullated end opens into the vestibule and the other joins the posterior canal in the common crus. NIH 3D model (3DPX-002432, CC BY), separated from the rest by the atlas.', 'Detects head rotations in the oblique sagittal plane (nodding and tilting toward the shoulder).', 'Bony dehiscence (superior canal dehiscence) causes vertigo with loud sounds; it is rarely involved in BPPV.')},
 'Posterior semicircular canal': {
  'es': ('oído interno', 'Conducto del laberinto óseo en un plano vertical dirigido hacia atrás y hacia dentro; su extremo ampollar se abre al vestíbulo y el otro se une al anterior en el pilar común. Modelo del NIH 3D (3DPX-002432, CC BY), separado del resto por el atlas.', 'Detecta las rotaciones de la cabeza en el plano frontal oblicuo.', 'Es el que se afecta con más frecuencia en el vértigo posicional paroxístico benigno (maniobra de Epley).'),
  'en': ('inner ear', 'Channel of the bony labyrinth in a vertical plane directed backward and medially; its ampullated end opens into the vestibule and the other joins the anterior canal in the common crus. NIH 3D model (3DPX-002432, CC BY), separated from the rest by the atlas.', 'Detects head rotations in the oblique frontal plane.', 'The most frequently affected in benign paroxysmal positional vertigo (Epley manoeuvre).')},
 'Lateral semicircular canal': {
  'es': ('oído interno', 'Conducto del laberinto óseo en un plano casi horizontal, el más corto; ambos extremos se abren al vestíbulo, el ampollar delante. Modelo del NIH 3D (3DPX-002432, CC BY), separado del resto por el atlas.', 'Detecta las rotaciones horizontales de la cabeza (decir que no).', 'Su afectación da un nistagmo horizontal en el VPPB y es el canal que se explora con la prueba calórica.'),
  'en': ('inner ear', 'Channel of the bony labyrinth in a nearly horizontal plane, the shortest; both ends open into the vestibule, the ampullated one in front. NIH 3D model (3DPX-002432, CC BY), separated from the rest by the atlas.', 'Detects horizontal head rotations (shaking the head "no").', 'Its involvement gives horizontal nystagmus in BPPV and it is the canal tested by caloric testing.')},
}
NOTA = {'es': ' Modelo del NIH 3D (3DPX-002432, CC BY): utrículo y sáculo no se separan del vestíbulo; los canales semicirculares son piezas aparte.',
        'en': ' NIH 3D model (3DPX-002432, CC BY): utricle and saccule are not separated from the vestibule; the semicircular canals are separate pieces.'}
# la cóclea ya no es la del NIH (resonancia: dos masas sin espiral): se modela a partir de los libros (tools/oido_nih/coclea.py)
NOTA_C = {'es': ' Cóclea modelada a partir de Drake et al., Gray. Anatomía para estudiantes (cap. 8: dos vueltas y media o dos vueltas y tres cuartos), Snell, Anatomía clínica (dos vueltas y media, estructura cónica) y Latarjet, Anatomía humana (tubo óseo de 1,5 a 2 mm de diámetro): 2,5 vueltas, 4,8 mm de alto y 9,1 mm de diámetro en la base, con escala vestibular y escala timpánica separadas por la lámina espiral y unidas en el helicotrema. Esos libros no dan la altura ni el diámetro de la base: se tomaron de la cóclea previa del atlas. Es un esquema: sin membrana basilar, órgano de Corti ni ventana redonda. Su sitio y su eje siguen el oído interno del NIH 3D (3DPX-002432, CC BY), cuya cóclea, de resonancia, no separa las vueltas.',
          'en': ' Cochlea modelled from Drake et al., Gray\'s Anatomy for Students (ch. 8: two and a half or two and three-quarter turns), Snell, Clinical Anatomy (two and a half turns, conical structure) and Latarjet, Human Anatomy (bony tube 1.5 to 2 mm in diameter): 2.5 turns, 4.8 mm high and 9.1 mm across the base, with a scala vestibuli and a scala tympani separated by the spiral lamina and joined at the helicotrema. Those books do not give the height or the base diameter: they were taken from the atlas\'s previous cochlea. It is a schematic: no basilar membrane, organ of Corti or round window. Its position and axis follow the NIH 3D inner ear (3DPX-002432, CC BY), whose MRI cochlea does not separate the turns.'}
def rw(f, fn):
    j = json.load(open(f, encoding='utf-8')); fn(j)
    open(f, 'w', encoding='utf-8').write(json.dumps(j, **CFG))
def cat(c):
    ids = {r[0] for r in c}; i = max(k for k, r in enumerate(c) if r[0].startswith('h') and r[0][1:].isdigit())
    c[i + 1:i + 1] = [[h, en, es, la, 'nervioso_central', lado, ''] for h, en, es, la, lado in H if h not in ids]
def ficha(en, lang, es, la):
    tipo, d, fu, cl = F[en][lang]
    return {'es': es if lang == 'es' else en, 'la': la, 'tipo': tipo, 'descripcion': d, 'origen': None, 'destino': None, 'ramas': None,
            'territorio': 'Arteria laberíntica.' if lang == 'es' else 'Labyrinthine artery.', 'funcion': fu, 'clinica': cl}
uni = {en: (es, la) for h, en, es, la, lado in H}
rw('data/catalog.json', cat)
rw('data/info.json', lambda j: [j['rest'].__setitem__(en, ficha(en, 'es', *uni[en])) for en in uni])
rw('data/info_en.json', lambda j: [j.__setitem__('rest|' + en, ficha(en, 'en', *uni[en])) for en in uni])
def nota(d, l, k='V'):
    if k == 'C':
        d['descripcion'] = d['descripcion'].replace(NOTA[l], '')
        if NOTA_C[l] not in d['descripcion']: d['descripcion'] += NOTA_C[l]
    elif NOTA[l] not in d['descripcion']: d['descripcion'] += NOTA[l]
rw('data/info.json', lambda j: [nota(j['rest'][k], 'es', 'C' if k == 'Cochlea' else 'V') for k in ('Cochlea', 'Vestibule')])
rw('data/info_en.json', lambda j: [nota(j['rest|' + k], 'en', 'C' if k == 'Cochlea' else 'V') for k in ('Cochlea', 'Vestibule')])
print('catálogo y fichas escritos:', [h[0] for h in H])
