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
def nota(d, l):
    if NOTA[l] not in d['descripcion']: d['descripcion'] += NOTA[l]
rw('data/info.json', lambda j: [nota(j['rest'][k], 'es') for k in ('Cochlea', 'Vestibule')])
rw('data/info_en.json', lambda j: [nota(j['rest|' + k], 'en') for k in ('Cochlea', 'Vestibule')])
print('catálogo y fichas escritos:', [h[0] for h in H])
