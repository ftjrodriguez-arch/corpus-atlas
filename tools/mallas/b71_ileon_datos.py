"""B7.1 n.º 4: datos del íleon, el ciego y la válvula ileocecal del hombre (x233–x235): catálogo, fichas (es/en) y región. Idempotente.
Solo español e inglés (regla del usuario, 2026-11-29): los demás idiomas quedan vacíos y la app enseña el inglés.

    python tools/mallas/b71_ileon_datos.py

Fuentes (PDF de los libros del usuario, X:\\referencias-corpus\\texto; «p.» = página del PDF): Snell p. 620 (yeyuno e íleon, 6 m, el yeyuno el 40 % superior; el
íleon acaba en la unión ileocecal; mesenterio), pp. 625–626 (ciego: unos 6 cm, fondo de saco, en la fosa ilíaca derecha, sin mesenterio, relaciones; válvula ileocecal:
dos pliegues; apéndice posteroinferior a la abertura) y Gray p. 340 (íleon: las tres quintas partes distales, paredes más delgadas y pliegues menos prominentes; desemboca
donde se juntan el ciego y el colon ascendente) y p. 341 (la musculatura del íleon forma un esfínter en cada labio). Las medidas de las mallas son las del modelo: sin confirmar."""
import json, os

REPO = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
D = lambda n: os.path.join(REPO, 'data', n)


def cargar(n):
    return json.load(open(D(n), encoding='utf-8'))


def guardar(n, d):
    open(D(n), 'w', encoding='utf-8', newline='').write(json.dumps(d, separators=(',', ':'), ensure_ascii=False))


PZ = [('x233', 'Ileum', 'Íleon', 'Ileum'), ('x234', 'Caecum', 'Ciego', 'Caecum'), ('x235', 'Ileocaecal valve', 'Válvula ileocecal', 'Valva ileocaecalis')]
SC = 'Medidas del modelo, sin confirmar.'
SC_EN = 'Measurements of the model, unconfirmed.'
FICHA = {
    'Ileum': (
        {'es': 'Íleon', 'la': 'Ileum', 'tipo': 'órgano',
         'descripcion': 'Tres quintas partes distales del intestino delgado (el yeyuno es el 40 % proximal de unos 6 m), intraperitoneal y suspendido por el mesenterio; ocupa sobre todo la parte inferior de la cavidad y la pelvis. Tiene la pared más delgada y menos pliegues circulares que el yeyuno (Snell p. 620; Gray p. 340).',
         'origen': 'Yeyuno, sin límite neto.', 'destino': 'Ciego, a través de la válvula ileocecal.', 'ramas': None,
         'territorio': 'Arterias ileales y rama ileal de la arteria ileocólica (arteria mesentérica superior). Mesenterio ileal: inserción por debajo y a la derecha de la aorta (Snell p. 620; Gray p. 341).',
         'funcion': 'Continúa la absorción de nutrientes del intestino delgado; su músculo circular termina en el esfínter ileocecal (Snell p. 626; Gray p. 341). La absorción selectiva de vitamina B12 y de sales biliares: sin confirmar en los libros. ' + SC,
         'clinica': 'El divertículo de Meckel es una alteración congénita del íleon (Snell p. 624).'},
        {'es': 'Ileum', 'la': 'Ileum', 'tipo': 'organ',
         'descripcion': 'Distal three fifths of the small intestine (the jejunum is the proximal 40 % of some 6 m), intraperitoneal and suspended by the mesentery; it lies mostly in the lower part of the cavity and in the pelvis. Its wall is thinner and its circular folds fewer than in the jejunum (Snell p. 620; Gray p. 340).',
         'origen': 'Jejunum, without a sharp boundary.', 'destino': 'Caecum, through the ileocaecal valve.', 'ramas': None,
         'territorio': 'Ileal arteries and the ileal branch of the ileocolic artery (superior mesenteric artery). Ileal mesentery: attached below and to the right of the aorta (Snell p. 620; Gray p. 341).',
         'funcion': 'Continues the absorption of nutrients of the small intestine; its circular muscle ends in the ileocaecal sphincter (Snell p. 626; Gray p. 341). Selective absorption of vitamin B12 and bile salts: unconfirmed in the books. ' + SC_EN,
         'clinica': 'Meckel\'s diverticulum is a congenital abnormality of the ileum (Snell p. 624).'}),
    'Caecum': (
        {'es': 'Ciego', 'la': 'Caecum', 'tipo': 'órgano',
         'descripcion': 'Fondo de saco del intestino grueso por debajo de la entrada del íleon, de unos 6 cm, en la fosa ilíaca derecha, recubierto por completo de peritoneo y sin mesenterio, con bastante movilidad; el apéndice se une a su cara posteromedial (Snell p. 625).',
         'origen': 'Unión con el íleon (válvula ileocecal).', 'destino': 'Colon ascendente, a nivel de la válvula ileocecal.', 'ramas': None,
         'territorio': 'Arterias cecales anterior y posterior (ramas de la arteria ileocólica, de la mesentérica superior). Relaciones: por detrás, los músculos psoas e ilíaco y los nervios femoral y cutáneo femoral lateral; por delante, asas de delgado y pared abdominal (Snell p. 626).',
         'funcion': 'Recibe el contenido del íleon, primer tramo del intestino grueso, que absorbe agua y electrolitos (Snell p. 625). ' + SC,
         'clinica': 'Suele estar distendido por gas y puede palparse a través de la pared abdominal en el vivo (Snell p. 626).'},
        {'es': 'Caecum', 'la': 'Caecum', 'tipo': 'organ',
         'descripcion': 'Blind pouch of the large intestine below the entry of the ileum, about 6 cm long, in the right iliac fossa, completely covered by peritoneum, without a mesentery and quite mobile; the appendix is attached to its posteromedial surface (Snell p. 625).',
         'origen': 'Junction with the ileum (ileocaecal valve).', 'destino': 'Ascending colon, at the level of the ileocaecal valve.', 'ramas': None,
         'territorio': 'Anterior and posterior caecal arteries (branches of the ileocolic artery, from the superior mesenteric). Relations: behind, the psoas and iliacus muscles and the femoral and lateral femoral cutaneous nerves; in front, loops of small bowel and the abdominal wall (Snell p. 626).',
         'funcion': 'Receives the contents of the ileum; first part of the large intestine, which absorbs water and electrolytes (Snell p. 625). ' + SC_EN,
         'clinica': 'It is often distended by gas and can be palpated through the abdominal wall in the living person (Snell p. 626).'}),
    'Ileocaecal valve': (
        {'es': 'Válvula ileocecal', 'la': 'Valva ileocaecalis', 'tipo': 'órgano',
         'descripcion': 'Dos pliegues o labios de mucosa que se proyectan en la luz del intestino grueso alrededor de la abertura del íleon, en la unión del ciego con el colon ascendente. Es una estructura rudimentaria; el esfínter lo forma el músculo circular de la parte final del íleon (Snell p. 626; Gray pp. 340–341).',
         'origen': 'Íleon terminal.', 'destino': 'Ciego.', 'ramas': None, 'territorio': 'Arteria ileocólica (arteria mesentérica superior).',
         'funcion': 'Regula el paso del contenido del íleon al ciego; su papel para impedir el reflujo es pequeño (Snell p. 626). La forma de la malla es la de la válvula del cuerpo de mujer del Visible Human, llevada al extremo del íleon del hombre. ' + SC,
         'clinica': 'El apéndice se abre en el ciego por detrás y por debajo de esta abertura (Snell p. 626).'},
        {'es': 'Ileocaecal valve', 'la': 'Valva ileocaecalis', 'tipo': 'organ',
         'descripcion': 'Two folds or lips of mucosa projecting into the lumen of the large intestine around the opening of the ileum, at the junction of the caecum and the ascending colon. It is a rudimentary structure; the sphincter is formed by the circular muscle of the last part of the ileum (Snell p. 626; Gray pp. 340–341).',
         'origen': 'Terminal ileum.', 'destino': 'Caecum.', 'ramas': None, 'territorio': 'Ileocolic artery (superior mesenteric artery).',
         'funcion': 'Regulates the passage of the contents from the ileum to the caecum; its role in preventing reflux is small (Snell p. 626). The mesh shape is that of the valve of the Visible Human female, carried to the end of the male ileum. ' + SC_EN,
         'clinica': 'The appendix opens into the caecum behind and below this opening (Snell p. 626).'}),
}
# Jejunum cambia de significado (ahora solo el 40 % proximal, y el íleon es una pieza aparte): se actualiza su ficha en es y en en (y se vacían las demás)
JEJ = ('Segunda porción del intestino delgado (el 40 % proximal de unos 6 m), intraperitoneal y suspendida por el mesenterio, situada sobre todo en el cuadrante superior izquierdo. Pared más gruesa y más pliegues circulares que el íleon (Snell p. 620; Gray p. 340).',
       'Second part of the small intestine (the proximal 40 % of some 6 m), intraperitoneal and suspended by the mesentery, located mainly in the left upper quadrant. Thicker wall and more circular folds than the ileum (Snell p. 620; Gray p. 340).')
cat = cargar('catalog.json'); ids = {r[0] for r in cat}; nuevas = 0
for i, en, es, la in PZ:
    if i not in ids:
        cat.append([i, en, es, la, 'digestivo', '', '']); nuevas += 1
guardar('catalog.json', cat)
info, ien = cargar('info.json'), cargar('info_en.json')
for en, (fe, fn) in FICHA.items():
    info['rest'][en] = fe; ien['rest|' + en] = fn
info['rest']['Jejunum']['descripcion'] = JEJ[0]; ien['rest|Jejunum']['descripcion'] = JEJ[1]
guardar('info.json', info); guardar('info_en.json', ien)
ex = cargar('extras.json')
for i, *_ in PZ:
    ex['reg'][i] = 'Abdomen'
guardar('extras.json', ex)
print('catálogo: +%d filas; fichas:' % nuevas, len(FICHA))
