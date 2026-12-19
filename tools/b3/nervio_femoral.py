#!/usr/bin/env python3
"""B3.1: nervio femoral lateral a la arteria femoral en el triángulo femoral (orden de lateral a medial: nervio, arteria, vena; Gray PDF 630).
En las mallas de Z-Anatomy la línea del nervio queda a ~0 mm de la arteria (y medial a ella) a 3-9 cm bajo el ligamento inguinal y la cruza por delante.
Se desplaza el nervio en la dirección lateral (x; la derecha es x<0) con un campo que solo depende de la altura y, de modo que en cada altura quede al menos
DMIN (centro a centro) lateral al eje de la arteria. El campo es la holgura que falta, con filtro máximo y suavizado gaussiano (nunca queda por debajo de lo exigido).
No cambia el número de vértices ni la topología. La arteria y la vena no se tocan.
Uso: python nervio_femoral.py NERVIOS.json ARTERIAS.json VENAS.json INGUINAL.json SALIDA.json [INFORME.txt]  (entradas de malla_txt.js extraer; claves n3215/n3217, n2479/n2481, n2652/n2655, ligamento inguinal n1649/n1648)"""
import json, sys
import numpy as np
from scipy.ndimage import maximum_filter1d, gaussian_filter1d
DMIN = 0.013      # m, centro a centro lateral entre nervio y arteria (a la altura del ligamento ya hay 13 mm; la lámina de fascia del iliopsoas los separa)
PAR = {'n3215': ('n2479', 'n2652', -1.0, 'n1649'), 'n3217': ('n2481', 'n2655', +1.0, 'n1648')}   # lateral = signo de x
DY = 0.001
def cargar(f):
    return {k: np.array(v['pos'], float).reshape(-1, 3) for k, v in json.load(open(f)).items()}
def eje(P, ys):  # centro de la sección a cada altura: media de los vértices en +-4 mm; hueco -> interpolación
    c = np.full((len(ys), 3), np.nan)
    for i, y in enumerate(ys):
        s = P[abs(P[:, 1] - y) < 0.004]
        if len(s): c[i] = s.mean(0)
    ok = ~np.isnan(c[:, 0])
    return np.stack([np.interp(ys, ys[ok], c[ok, j]) for j in range(3)], 1)
def main():
    N, A, V, G = cargar(sys.argv[1]), cargar(sys.argv[2]), cargar(sys.argv[3]), cargar(sys.argv[4]); out = {}; inf = []
    raw = json.load(open(sys.argv[1]))
    for k, (ka, kv, s, kg) in PAR.items():
        if k not in N: continue
        P, Pa, Pv = N[k], A[ka], V[kv]
        y0, y1 = max(P[:, 1].min(), Pa[:, 1].min()), min(P[:, 1].max(), Pa[:, 1].max())
        ys = np.arange(P[:, 1].min() - 0.03, P[:, 1].max() + 0.03, DY)
        en = (ys >= y0) & (ys <= y1)
        cn, ca = eje(P, ys), eje(Pa, ys)
        lat = s * (cn[:, 0] - ca[:, 0])   # >0 si el nervio está lateral a la arteria
        falta = np.where(en, np.maximum(0, DMIN - lat), 0.0)
        # filtro máximo 12 mm y suavizado (sigma 6 mm): el campo nunca queda por debajo de lo exigido en el tramo y se anula con suavidad fuera
        f = gaussian_filter1d(maximum_filter1d(falta, 13), 6)
        f = np.maximum(f, 0)
        for it in range(6):  # el suavizado puede dejar un poco de menos que lo exigido: se repasa
            cn2 = cn.copy(); cn2[:, 0] += s * f
            lat2 = s * (cn2[:, 0] - ca[:, 0]); mal = np.where(en, np.maximum(0, DMIN - lat2), 0)
            if mal.max() < 2e-4: break
            f = np.maximum(f, gaussian_filter1d(maximum_filter1d(falta + mal, 13), 6) if it < 3 else f + mal)
        Q = P.copy(); Q[:, 0] += s * np.interp(P[:, 1], ys, f); out[k] = {'pos': Q.ravel().tolist(), 'idx': raw[k]['idx'], 'col': raw[k]['col']}
        cn2 = eje(Q, ys)
        # ligamento inguinal ~ techo de la arteria (extremo superior de la femoral)
        top = Pa[Pa[:, 1] > Pa[:, 1].max() - 0.004].mean(0); lg = G[kg]; ylig = lg[abs(lg[:, 0] - top[0]) < 0.008][:, 1].mean()   # altura del ligamento inguinal sobre los vasos
        inf.append('%s (%s): desplazamiento máximo %.1f mm; vértices movidos %d' % (k, 'der.' if s < 0 else 'izq.', 1000 * f.max(), int((np.abs(Q - P).max(1) > 1e-5).sum())))
        for nom, y in (('nivel del ligamento inguinal', ylig), ('3 cm por debajo', ylig - 0.03), ('6 cm por debajo', ylig - 0.06), ('9 cm por debajo', ylig - 0.09)):
            i = int(round((y - ys[0]) / DY)); a, b = cn[i], cn2[i]; ca_ = ca[i]; cv = eje(Pv, ys)[i]
            inf.append('  %-44s y=%.3f  lateral(nervio-arteria) %+5.1f -> %+5.1f mm | delante(z) %+5.1f -> %+5.1f | distancia centros %5.1f -> %5.1f mm | vena: lateral(arteria-vena) %+5.1f mm' % (
                nom, y, 1000 * s * (a[0] - ca_[0]), 1000 * s * (b[0] - ca_[0]), 1000 * (a[2] - ca_[2]), 1000 * (b[2] - ca_[2]), 1000 * np.linalg.norm(a - ca_), 1000 * np.linalg.norm(b - ca_), 1000 * s * (ca_[0] - cv[0])))
        # distancia mínima entre superficies (vértice a vértice) nervio-arteria en el tramo común
        from scipy.spatial import cKDTree
        t = cKDTree(Pa); m0 = P[(P[:, 1] > y0) & (P[:, 1] < y1)]; m1 = Q[(Q[:, 1] > y0) & (Q[:, 1] < y1)]
        inf.append('  distancia mínima nervio-arteria (vértice a vértice): %.1f -> %.1f mm; nervio cruza por delante de la arteria (z mayor con x medial) en %d alturas -> %d' % (
            1000 * t.query(m0)[0].min(), 1000 * t.query(m1)[0].min(),
            int(((s * (cn[:, 0] - ca[:, 0]) < 0) & en).sum()), int(((s * (cn2[:, 0] - ca[:, 0]) < 0) & en).sum())))
    json.dump(out, open(sys.argv[5], 'w')); txt = '\n'.join(inf); print(txt)
    if len(sys.argv) > 6: open(sys.argv[6], 'a', encoding='utf8').write(txt + '\n')
main()
