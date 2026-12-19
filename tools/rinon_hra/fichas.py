#!/usr/bin/env python3
"""Catálogo y fichas (solo español e inglés) de las piezas nuevas del riñón HRA (ids h28–h35 de piezas.json).
Uso: python3 tools/rinon_hra/fichas.py   (desde la raíz; se puede repetir, no duplica)."""
import json, os
AQUI = os.path.dirname(os.path.abspath(__file__))
P = [p for f in ('piezas.json', 'piezas_f.json') for p in json.load(open(os.path.join(AQUI, f), encoding='utf-8')) if p['nuevo']]
F = {
 'Renal cortex': {
  'es': ('región renal', 'Capa externa del parénquima renal, bajo la cápsula; contiene los corpúsculos renales y los túbulos contorneados.', 'Filtra la sangre (ultrafiltración glomerular) y reabsorbe la mayor parte del filtrado.', 'El adelgazamiento de la corteza en la ecografía indica enfermedad renal crónica.'),
  'en': ('renal region', 'Outer layer of the renal parenchyma, beneath the capsule; it holds the renal corpuscles and the convoluted tubules.', 'Filters the blood (glomerular ultrafiltration) and reabsorbs most of the filtrate.', 'Cortical thinning on ultrasound indicates chronic kidney disease.')},
 'Renal columns': {
  'es': ('región renal', 'Prolongaciones de la corteza (columnas de Bertin) que se internan entre las pirámides hasta el seno renal.', 'Separan las pirámides y dan paso a las arterias y venas interlobulares.', 'Una columna hipertrófica puede confundirse en la ecografía con un tumor (pseudotumor).'),
  'en': ('renal region', 'Extensions of the cortex (columns of Bertin) that dip between the pyramids as far as the renal sinus.', 'Separate the pyramids and carry the interlobar arteries and veins.', 'A hypertrophic column can be mistaken for a tumour on ultrasound (pseudotumour).')},
 'Renal pyramids': {
  'es': ('región renal', 'Masas triangulares de la médula renal, con la base hacia la corteza y el vértice (papila) hacia un cáliz menor.', 'Contienen las asas de Henle y los conductos colectores, que concentran la orina.', 'En la nefropatía por reflujo y en la hidronefrosis se afectan primero las pirámides y las papilas.'),
  'en': ('renal region', 'Triangular masses of the renal medulla, with the base toward the cortex and the apex (papilla) toward a minor calyx.', 'Contain the loops of Henle and the collecting ducts, which concentrate the urine.', 'In reflux nephropathy and hydronephrosis the pyramids and papillae are affected first.')},
 'Minor renal calyces': {
  'es': ('región renal', 'Copas que rodean la papila de cada pirámide y recogen la orina; se unen en cálices mayores y en la pelvis renal. Cálices esquemáticos: modelados a mano alrededor de cada papila, no proceden del modelo HRA (el seno y la pelvis sí).', 'Recogen la orina que sale de las papilas y la llevan a la pelvis renal.', 'La litiasis y la estenosis infundibular dilatan los cálices (hidrocalicosis).'),
  'en': ('renal region', 'Cups that surround the papilla of each pyramid and collect the urine; they join into major calyces and the renal pelvis. Schematic calyces: hand-modelled around each papilla, not from the HRA model (the sinus and pelvis are).', 'Collect the urine leaving the papillae and carry it to the renal pelvis.', 'Stones and infundibular stenosis dilate the calyces (hydrocalycosis).')},
 'Renal papillae': {
  'es': ('región renal', 'Vértice de cada pirámide renal, que se proyecta en un cáliz menor y está perforado por los conductos papilares.', 'Vierte en los cálices menores la orina ya formada.', 'La necrosis papilar (analgésicos, diabetes, anemia falciforme) causa hematuria y cólico por desprendimiento de papilas.'),
  'en': ('renal region', 'Apex of each renal pyramid, projecting into a minor calyx and perforated by the papillary ducts.', 'Pours the finished urine into the minor calyces.', 'Papillary necrosis (analgesics, diabetes, sickle cell disease) causes haematuria and colic when papillae slough.')},
}
CFG = dict(ensure_ascii=False, separators=(',', ':'))
def rw(f, fn):
    j = json.load(open(f, encoding='utf-8')); fn(j)
    open(f, 'w', encoding='utf-8').write(json.dumps(j, **CFG))
def cat(c):
    ids = {r[0] for r in c}
    i = max(k for k, r in enumerate(c) if r[0].startswith('h') and r[0][1:].isdigit())
    nuevas = [[p['id'], p['en'], p['es'], p['la'], 'urinario', p['lado'], ''] for p in P if p['id'] not in ids]
    c[i + 1:i + 1] = nuevas
def ficha(en, lang, p):
    tipo, d, fu, cl = F[en][lang]
    return {'es': p['es'] if lang == 'es' else en, 'la': p['la'], 'tipo': tipo, 'descripcion': d, 'origen': None, 'destino': None, 'ramas': None, 'territorio': 'Arteria renal, por las arterias segmentarias e interlobulares.' if lang == 'es' else 'Renal artery, through the segmental and interlobar arteries.', 'funcion': fu, 'clinica': cl}
vistos = {}
for p in P: vistos[p['en']] = p
rw('data/catalog.json', cat)
rw('data/info.json', lambda j: [j['rest'].__setitem__(en, ficha(en, 'es', p)) for en, p in vistos.items()])
rw('data/info_en.json', lambda j: [j.__setitem__('rest|' + en, ficha(en, 'en', p)) for en, p in vistos.items()])
# Reservas del modelo del riñón (B2.3a, auditoría): se añaden a la ficha del riñón, una sola vez.
RES = {'es': ' Reservas del modelo: cálices menores esquemáticos (no proceden de HRA); pirámides en bloque, como vienen en HRA; en la mujer, sin papilas; troncos de la arteria y la vena renales y uréter alargados con un tubo hasta el hilio.',
       'en': ' Model caveats: schematic minor calyces (not from HRA); pyramids as blocks, as supplied by HRA; no papillae in the female; renal artery and vein trunks and ureter extended with a tube up to the hilum.'}
def res(j, k, l):
    d = j[k] if k in j else None
    if d and RES[l] not in d['descripcion']: d['descripcion'] += RES[l]
rw('data/info.json', lambda j: res(j['rest'], 'Kidney', 'es'))
rw('data/info_en.json', lambda j: res(j, 'rest|Kidney', 'en'))
print('catálogo y fichas escritos:', [p['id'] for p in P])
