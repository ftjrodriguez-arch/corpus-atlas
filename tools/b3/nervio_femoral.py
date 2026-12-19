#!/usr/bin/env python3
"""B3.1: nervio femoral lateral a la arteria femoral en el triángulo femoral (orden de lateral a medial: nervio, arteria, vena; Gray PDF 630).
En las mallas de Z-Anatomy la línea del nervio queda a ~0 mm de la arteria (y medial a ella) a 3-9 cm bajo el ligamento inguinal y la cruza por delante.
Se desplaza el nervio en la dirección lateral (x; la derecha es x<0) con un campo que solo depende de la altura y, de modo que en cada altura quede al menos
DMIN (centro a centro) lateral al eje de la arteria. El campo es la holgura que falta, con filtro máximo y suavizado gaussiano (nunca queda por debajo de lo exigido).
No cambia el número de vértices ni la topología. La arteria y la vena no se tocan.
Uso: python nervio_femoral.py NERVIOS.json ARTERIAS.json VENAS.json INGUINAL.json MUSCULOS.json SALIDA.json [INFORME.txt]  (entradas de malla_txt.js extraer; claves n3215/n3217, n2479/n2481, n2652/n2655, ligamento inguinal n1649/n1648; MUSCULOS con sartorio n1828/n1829 e iliaco n1795/n1797 con idx)"""
import json, sys
import numpy as np
from scipy.ndimage import maximum_filter1d, gaussian_filter1d
LARGO = 0.080     # m bajo el ligamento inguinal: tramo del triángulo femoral con exigencia completa (Gray PDF 630, Snell PDF 949; el vértice del triángulo, 8-10 cm)
CONO = 0.090      # m: más abajo el desplazamiento vuelve con suavidad (smoothstep) al trazado original; el safeno pasa a la cara anterior de la arteria (Latarjet PDF 884)
DZ = 0.012        # m: en el cono el nervio se adelanta (+z) con un seno, para pasar por delante de la arteria sin tocarla
DSUP = 0.008      # m: separación mínima centro a centro nervio-arteria en cualquier altura (radio de la arteria ~5 mm + el nervio ~2 mm + holgura); las mallas originales se solapaban
SUAVE = 16        # muestras (mm) de la gaussiana que alisa el eje del nervio (sin codos): el eje se alisa y se vuelven a exigir las tres condiciones
DMIN = 0.013      # m, centro a centro lateral entre nervio y arteria (a la altura del ligamento ya hay 13 mm; la lámina de fascia del iliopsoas los separa)
PAR = {'n3215': ('n2479', 'n2652', -1.0, 'n1649', 'n1828', 'n1795'), 'n3217': ('n2481', 'n2655', +1.0, 'n1648', 'n1829', 'n1797')}
CLAR = 0.003      # m: holgura entre el nervio y el sartorio (por detrás de él, sobre el iliaco: Snell PDF 949; Netter PDF 538)
HASTA = 0.110     # m bajo el ligamento hasta donde se despeja el sartorio (más abajo el nervio pasa por delante de la arteria bajo el sartorio y las mallas del sartorio y de la arteria ya se solapan)   # lateral = signo de x
DY = 0.001
def zs(M, x, y):  # z de los cortes de una malla (pos, idx) por la vertical (x, y), por coordenadas baricéntricas en el plano xy
    P, F = M; T = P[F]; a, b, c = T[:, 0], T[:, 1], T[:, 2]
    d = (b[:, 1] - c[:, 1]) * (a[:, 0] - c[:, 0]) + (c[:, 0] - b[:, 0]) * (a[:, 1] - c[:, 1]); ok = abs(d) > 1e-14; dd = np.where(ok, d, 1)
    l1 = ((b[:, 1] - c[:, 1]) * (x - c[:, 0]) + (c[:, 0] - b[:, 0]) * (y - c[:, 1])) / dd; l2 = ((c[:, 1] - a[:, 1]) * (x - c[:, 0]) + (a[:, 0] - c[:, 0]) * (y - c[:, 1])) / dd
    l3 = 1 - l1 - l2; m = ok & (l1 >= 0) & (l2 >= 0) & (l3 >= 0)
    return l1[m] * a[m, 2] + l2[m] * b[m, 2] + l3[m] * c[m, 2]
def cargar_m(f):
    return {k: (np.array(v['pos'], float).reshape(-1, 3), np.array(v['idx']).reshape(-1, 3)) for k, v in json.load(open(f)).items()}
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
    N, A, V, G = cargar(sys.argv[1]), cargar(sys.argv[2]), cargar(sys.argv[3]), cargar(sys.argv[4]); out = {}; MU = cargar_m(sys.argv[5]); inf = []
    raw = json.load(open(sys.argv[1]))
    for k, (ka, kv, s, kg, ksa, kil) in PAR.items():
        if k not in N: continue
        P, Pa, Pv = N[k], A[ka], V[kv]
        y0, y1 = max(P[:, 1].min(), Pa[:, 1].min()), min(P[:, 1].max(), Pa[:, 1].max())
        ys = np.arange(P[:, 1].min() - 0.03, P[:, 1].max() + 0.03, DY)
        en = (ys >= y0) & (ys <= y1)
        cn, ca = eje(P, ys), eje(Pa, ys)
        lat = s * (cn[:, 0] - ca[:, 0])   # >0 si el nervio está lateral a la arteria
        top = Pa[Pa[:, 1] > Pa[:, 1].max() - 0.004].mean(0); lg = G[kg]; ylig = lg[abs(lg[:, 0] - top[0]) < 0.008][:, 1].mean()   # altura del ligamento inguinal sobre los vasos
        yfin = ylig - LARGO; ifin = int(round((yfin - ys[0]) / DY))
        falta = np.where(en, np.maximum(0, DMIN - lat), 0.0); falta[:ifin] = falta[ifin]   # bajo el tramo, se prolonga lo exigido en su borde para que el suavizado no lo rebaje dentro
        # filtro máximo 12 mm y suavizado (sigma 6 mm): el campo nunca queda por debajo de lo exigido en el tramo y se anula con suavidad fuera
        f = gaussian_filter1d(maximum_filter1d(falta, 13), 6)
        f = np.maximum(f, 0)
        for it in range(6):  # el suavizado puede dejar un poco de menos que lo exigido: se repasa
            cn2 = cn.copy(); cn2[:, 0] += s * f
            lat2 = s * (cn2[:, 0] - ca[:, 0]); mal = np.where(en, np.maximum(0, DMIN - lat2), 0)
            if mal.max() < 2e-4: break
            f = np.maximum(f, gaussian_filter1d(maximum_filter1d(falta + mal, 13), 6) if it < 3 else f + mal)
        f[:ifin] = f[ifin] * (lambda t: 3 * t * t - 2 * t ** 3)(np.clip((ys[:ifin] - (yfin - CONO)) / CONO, 0, 1))   # cono de regreso al trazado original
        fz = np.zeros_like(f); tt = np.clip((ys[:ifin] - (yfin - CONO)) / CONO, 0, 1); fz[:ifin] = DZ * np.sin(np.pi * tt)
        # separación mínima en el plano (x, z) respecto al eje de la arteria, en todo el tramo común (empuja alejándose de la arteria)
        ex = np.zeros(len(ys)); ez = np.zeros(len(ys))
        for it in range(5):
            cq = cn.copy(); cq[:, 0] += s * f + ex; cq[:, 2] += fz + ez
            v = np.stack([cq[:, 0] - ca[:, 0], cq[:, 2] - ca[:, 2]], 1); dd = np.linalg.norm(v, axis=1); u = v / np.maximum(dd, 1e-6)[:, None]
            u[dd < 1e-4] = (0, 1); u = np.stack([gaussian_filter1d(u[:, 0], 4), gaussian_filter1d(u[:, 1], 4)], 1); u /= np.maximum(np.linalg.norm(u, axis=1), 1e-6)[:, None]
            nec = np.where(en, np.maximum(0, DSUP - dd), 0); nec = gaussian_filter1d(maximum_filter1d(nec, 9), 3) + (nec > 1e-4) * 0.0004
            if nec.max() < 1e-4: break
            ex += nec * u[:, 0]; ez += nec * u[:, 1]
        Q = P.copy(); Q[:, 0] += s * np.interp(P[:, 1], ys, f) + np.interp(P[:, 1], ys, ex); Q[:, 2] += np.interp(P[:, 1], ys, fz) + np.interp(P[:, 1], ys, ez)
        # despeje del sartorio: si el eje del nervio queda dentro del vientre (o a menos de CLAR), se pasa por detrás (-z), sin entrar en el iliaco
        cq = eje(Q, ys); cz = np.zeros(len(ys))
        for i, y in enumerate(ys):
            if not (ylig - HASTA <= y <= ylig + 0.01): continue
            zz = zs(MU[ksa], cq[i, 0], y)
            if len(zz) < 2: continue
            zmin, zmax = zz.min(), zz.max()
            if zmin - CLAR - 0.002 < cq[i, 2] < zmax + CLAR:
                nuevo = zmin - CLAR - 0.002; zi = zs(MU[kil], cq[i, 0], y)
                if len(zi): nuevo = max(nuevo, zi.max() + 0.002)
                cz[i] = min(0, nuevo - cq[i, 2])
        cz = -gaussian_filter1d(maximum_filter1d(-cz, 7), 3); cz = np.minimum(cz, 0)
        Q[:, 2] += np.interp(Q[:, 1], ys, cz)
        # alisado del eje: curvatura continua (sin codos). El eje alisado se corrige otra vez con las tres condiciones (lateral a la arteria en el tramo, 8 mm de la arteria,
        # por detrás del sartorio) y se vuelve a alisar; el desplazamiento resultante (respecto al eje ya corregido) se aplica a los vértices según la altura.
        c1 = eje(Q, ys); cx, cz2 = c1[:, 0].copy(), c1[:, 2].copy(); ven = np.clip(1 - np.maximum(0, np.maximum(0.70 - ys, ys - 0.93)) / 0.06, 0, 1)
        iy_fin = ifin
        for rep in range(5):
            cx = cx + ven * (gaussian_filter1d(cx, SUAVE, mode='nearest') - cx); cz2 = cz2 + ven * (gaussian_filter1d(cz2, SUAVE, mode='nearest') - cz2)
            lat3 = s * (cx - ca[:, 0]); nec = np.where(en & (np.arange(len(ys)) >= iy_fin), np.maximum(0, DMIN - lat3), 0)
            cx = cx + s * (gaussian_filter1d(maximum_filter1d(nec, 7), 2) + (nec > 1e-4) * 0.0003)
            v = np.stack([cx - ca[:, 0], cz2 - ca[:, 2]], 1); dd = np.linalg.norm(v, axis=1); u = v / np.maximum(dd, 1e-6)[:, None]; u[dd < 1e-4] = (0, 1)
            nec = np.where(en, np.maximum(0, DSUP - dd), 0); nec = gaussian_filter1d(maximum_filter1d(nec, 7), 2) + (nec > 1e-4) * 0.0003
            cx = cx + nec * u[:, 0]; cz2 = cz2 + nec * u[:, 1]
            for i, y in enumerate(ys):
                if not (ylig - HASTA <= y <= ylig + 0.01): continue
                zz = zs(MU[ksa], cx[i], y)
                if len(zz) >= 2 and zz.min() - CLAR - 0.002 < cz2[i] < zz.max() + CLAR:
                    nuevo = zz.min() - CLAR - 0.002; zi = zs(MU[kil], cx[i], y)
                    if len(zi): nuevo = max(nuevo, zi.max() + 0.002)
                    cz2[i] = min(cz2[i], nuevo)
        Q[:, 0] += np.interp(Q[:, 1], ys, cx - c1[:, 0]); Q[:, 2] += np.interp(Q[:, 1], ys, cz2 - c1[:, 2])
        def giro(P_):   # giro máximo (grados) del eje entre tramos de 2 cm, en y 0,66-1,00
            e = eje(P_, ys); m = (ys > 0.66) & (ys < 1.00); e = e[m][::20][:, [0, 1, 2]]; d = np.diff(e, axis=0); d /= np.linalg.norm(d, axis=1)[:, None]
            return float(np.degrees(np.arccos(np.clip((d[1:] * d[:-1]).sum(1), -1, 1))).max())
        inf.append('  [eje] giro máximo del eje entre tramos de 2 cm (y 0,66-1,00): original %.1f°, antes del alisado %.1f°, ahora %.1f°' % (giro(P), giro(P + (Q - P) * 0 + np.stack([np.interp(P[:, 1], ys, c1[:, 0] - cn[:, 0]), 0 * P[:, 1], np.interp(P[:, 1], ys, c1[:, 2] - cn[:, 2])], 1)), giro(Q)))
        out[k] = {'pos': Q.ravel().tolist(), 'idx': raw[k]['idx'], 'col': raw[k]['col']}
        cn2 = eje(Q, ys)
        inf.append('%s (%s): desplazamiento máximo %.1f mm; vértices movidos %d' % (k, 'der.' if s < 0 else 'izq.', 1000 * f.max(), int((np.abs(Q - P).max(1) > 1e-5).sum())))
        for nom, y in (('nivel del ligamento inguinal', ylig), ('3 cm por debajo', ylig - 0.03), ('6 cm por debajo', ylig - 0.06), ('8 cm por debajo (fin del tramo)', ylig - 0.08), ('9 cm por debajo', ylig - 0.09), ('12 cm por debajo', ylig - 0.12), ('15 cm por debajo', ylig - 0.15), ('20 cm por debajo', ylig - 0.20)):
            i = int(round((y - ys[0]) / DY)); a, b = cn[i], cn2[i]; ca_ = ca[i]; cv = eje(Pv, ys)[i]
            inf.append('  %-44s y=%.3f  lateral(nervio-arteria) %+5.1f -> %+5.1f mm | delante(z) %+5.1f -> %+5.1f | distancia centros %5.1f -> %5.1f mm | vena: lateral(arteria-vena) %+5.1f mm' % (
                nom, y, 1000 * s * (a[0] - ca_[0]), 1000 * s * (b[0] - ca_[0]), 1000 * (a[2] - ca_[2]), 1000 * (b[2] - ca_[2]), 1000 * np.linalg.norm(a - ca_), 1000 * np.linalg.norm(b - ca_), 1000 * s * (ca_[0] - cv[0])))
        # distancia mínima entre superficies (vértice a vértice) nervio-arteria en el tramo común
        from scipy.spatial import cKDTree
        t = cKDTree(Pa); m0 = P[(P[:, 1] > y0) & (P[:, 1] < y1)]; m1 = Q[(Q[:, 1] > y0) & (Q[:, 1] < y1)]
        inf.append('  distancia mínima nervio-arteria (vértice a vértice): %.1f -> %.1f mm; nervio cruza por delante de la arteria (z mayor con x medial) en %d alturas -> %d' % (
            1000 * t.query(m0)[0].min(), 1000 * t.query(m1)[0].min(),
            int(((s * (cn[:, 0] - ca[:, 0]) < 0) & en).sum()), int(((s * (cn2[:, 0] - ca[:, 0]) < 0) & en).sum())))
    json.dump(out, open(sys.argv[6], 'w')); txt = '\n'.join(inf); print(txt)
    if len(sys.argv) > 7: open(sys.argv[7], 'a', encoding='utf8').write(txt + '\n')
main()
