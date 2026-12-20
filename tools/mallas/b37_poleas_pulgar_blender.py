"""B3.7 (dentro de Blender): poleas del pulgar (A1 x77/x78, oblicua x79/x80, A2 x81/x82) como anillos alrededor del flexor
largo del pulgar (FPL). Lo lanza b37_poleas_pulgar.py:

    blender -b --factory-startup --python b37_poleas_pulgar_blender.py -- <salida.json> <informe.json>

Lee las mallas en reposo exportadas por tools/piezas/exportar_mallas.js (CORPUS_MALLAS: m_lr y m_hr).

Forma (cada polea es una banda cerrada con sección en arco, «∩», que rodea el tendón por la cara palmar y por los dos lados y
apoya sus dos pies en la cara palmar de la falange o de la placa palmar, igual que un túnel osteofibroso):
- Neumann, Fundamentos de rehabilitación física / Kinesiología del sistema musculoesquelético (PDF del usuario, p. 230, fig. 8.38):
  el pulgar tiene una polea oblicua y anulares que rodean el tendón del FPL; las anulares menores se insertan en la placa palmar
  de su articulación y las mayores en la diáfisis.
- Latarjet (PDF del usuario, p. 608): la vaina fibrosa es una lámina sólidamente inserta en los bordes de cada falange que forma un
  túnel osteofibroso con la cara anterior de la falange.
- Disposición del pulgar (A1 sobre la MCF, oblicua sobre la diáfisis de la falange proximal, de proximal-cubital a distal-radial,
  y A2 junto a la IF): Doyle JR, Blythe WF, J Hand Surg Am, 1977 (ya citado en tools/piezas/modelar_poleas_ligamentos.py; NO
  comprobado en los libros del usuario). Longitudes APROXIMADAS y sin dato confirmado (A1 7 mm, oblicua 8 mm, A2 5 mm; grosor
  0,55–0,65 mm). La A2 queda 4–9 mm proximal a la IF y no sobre ella: más cerca, al flexionar la IF el tendón del modelo se levanta
  dentro del anillo (medido). Pendiente de revisión profesional."""
import sys, os, json
sys.dont_write_bytecode = True
AQUI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(AQUI, '..', 'piezas'))
from forma import *                      # numpy, bpy, BVH, arbol, rayo, dentro, lamina, unir, guardar, Juego, componentes, cerrada

args = sys.argv[sys.argv.index('--') + 1:]
SALIDA, INFORME = args[0], args[1]
J, JH = Juego('m_lr'), Juego('m_hr')

HUECO = .00030            # holgura entre el tendón y la cara interna del anillo
PIE = .00020              # el pie del anillo queda esta distancia por encima del hueso
GROSOR = {'A1': .00065, 'TO': .00060, 'A2': .00055}
EXP = .45                 # exponente de la superelipse (más bajo = sección más cuadrada)
# polea: (desde, hasta) en mm sobre el eje de la falange proximal (0 = centro; la MCF está hacia −16 y la IF hacia +15,5),
# desvío oblicuo total (mm, + hacia distal en el lado radial) y número de secciones
POLEAS = {'A1': (-16.3, -9.3, 0.0, 9), 'TO': (-4.5, 3.5, 6.0, 11), 'A2': (6.0, 11.0, 0.0, 9)}
NV = 19                   # puntos en cada sección del arco


def P(n, lado, j=J):
    V, F, _ = j.pieza(n, lado)
    return V, F


def marco(V, dis):
    c = V.mean(0)
    ax = np.linalg.svd(V - c, full_matrices=False)[2][0]
    ax = ax * np.sign(ax @ dis)
    return c, ax


def pulgar(lado):
    mc, p1, p2 = (P(n, lado) for n in ('First metacarpal bone', 'Proximal phalanx of first finger of hand', 'Distal phalanx of first finger of hand'))
    c, e = marco(p1[0], p2[0].mean(0) - p1[0].mean(0))
    fl = np.vstack([P('Flexor pollicis longus', lado)[0], P('Flexor pollicis longus', lado, JH)[0]])
    k = np.abs((fl - c) @ e) < .006
    pal = fl[k].mean(0) - c
    pal = unit(pal - pal @ e * e)
    lat = np.cross(e, pal)
    m2 = P('Second metacarpal bone', lado)[0].mean(0)
    rad = -np.sign(lat @ (m2 - c))                         # +1 si «lat» apunta al lado radial
    # huesos de baja y alta resolución juntos: el pie del anillo queda fuera de los dos (la app enseña uno u otro)
    huesos = arbol(mc, p1, p2, *(P(n, lado, JH) for n in ('First metacarpal bone', 'Proximal phalanx of first finger of hand', 'Distal phalanx of first finger of hand')))
    # envolvente del tendón (lr y hr juntos) a lo largo del eje, cada 0,5 mm, suavizada
    T = np.arange(-24, 22.01, .5) * 1e-3
    cl, hw, top = (np.full(len(T), np.nan) for _ in range(3))
    q = fl - c
    a, l, h = q @ e, q @ lat, q @ pal
    for i, t in enumerate(T):
        s = np.abs(a - t) < .0012
        if s.sum() >= 3:
            cl[i], hw[i], top[i] = (l[s].max() + l[s].min()) / 2, (l[s].max() - l[s].min()) / 2, h[s].max()
    ok = np.isfinite(cl)
    for A in (cl, hw, top):
        A[~ok] = np.interp(T[~ok], T[ok], A[ok])
        for _ in range(3):
            A[1:-1] = .25 * A[:-2] + .5 * A[1:-1] + .25 * A[2:]
    env = lambda t: (np.interp(t, T, cl), max(np.interp(t, T, hw), .0016), np.interp(t, T, top))

    def base(t, ll, alto):
        """altura (palmar) de la cara palmar del hueso en (t, ll): rayo desde fuera hacia el hueso"""
        p = c + e * t + lat * ll + pal * (alto + .01)
        r = rayo(huesos, p, -pal, .03)
        return None if r is None else (r[0] - c) @ pal

    out, inf = {}, {}
    for k, (t0, t1, obl, NU) in POLEAS.items():
        g = GROSOR[k]
        S = np.linspace(t0, t1, NU) * 1e-3
        # ancho y alto del túnel: constantes en cada polea (el máximo del tendón en su tramo), así el anillo no se arruga
        E = [env(t) for t in np.linspace(t0 - abs(obl) / 2 - 1, t1 + abs(obl) / 2 + 1, 25) * 1e-3]
        c0 = float(np.mean([x[0] for x in E]))
        A = max(max(x[0] + x[1] - c0, c0 - x[0] + x[1]) for x in E) + HUECO
        Hs = max(x[2] for x in E) + HUECO
        Bi, Bo = np.zeros((NU, NV, 3)), np.zeros((NU, NV, 3))
        fi = np.linspace(np.pi, 0, NV)                        # de un pie al otro pasando por la cara palmar
        co, si = np.cos(fi), np.sin(fi)
        sg = lambda v: np.sign(v) * np.abs(v) ** EXP
        for i, s in enumerate(S):
            for capa, (R, Hh, M) in enumerate(((A, Hs, Bi), (A + g, Hs + g, Bo))):
                pies = []
                for lado_pie in (-1, 1):
                    ll = c0 + lado_pie * R
                    tt = s + obl * 1e-3 * .5 * lado_pie * rad
                    b = base(tt, ll, Hh)
                    pies.append((b if b is not None else -.002) + PIE)
                for j in range(NV):
                    u = sg(co[j])                              # −1 … 1 de un pie al otro
                    ll = c0 + R * u
                    bl = pies[0] + (pies[1] - pies[0]) * (u + 1) / 2
                    hh = bl + (Hh - bl) * np.abs(si[j]) ** EXP
                    tt = s + obl * 1e-3 * .5 * u * rad
                    M[i, j] = c + e * tt + lat * ll + pal * hh
        V, F = lamina(Bo, Bi)
        # medidas en reposo: puntos dentro del hueso, dentro del tendón y distancia al hueso de los pies
        th = arbol(P('Flexor pollicis longus', lado))
        thh = arbol(P('Flexor pollicis longus', lado, JH))
        dh = [dist(huesos, v) for v in V]
        inf[k] = {'vertices': len(V), 'triangulos': len(F), 'componentes': componentes(V, F)[1], 'cerrada': cerrada(V, F),
                  'dentro_hueso': int(sum(d < 0 for d in dh)), 'min_hueso_mm': round(min(dh) * 1e3, 3),
                  'pies_a_hueso_mm': round(float(np.median(sorted(dh)[:2 * NU])) * 1e3, 3),
                  'dentro_fpl_lr': int(sum(dentro(th, v) for v in V)), 'dentro_fpl_hr': int(sum(dentro(thh, v) for v in V)),
                  'tunel_mm': [round(2 * A * 1e3, 2), round(Hs * 1e3, 2)], 'largo_mm': round(t1 - t0, 1)}
        out[k] = (V, F)
    return out, inf


B, INF = {}, {}
for lado, q in (('izquierdo', 0), ('derecho', 1)):
    r, inf = pulgar(lado)
    for i, k in enumerate(('A1', 'TO', 'A2')):
        B[f'x{77 + 2 * i + q}'] = r[k]
        INF[f'x{77 + 2 * i + q}'] = inf[k]
guardar(SALIDA, B)
json.dump(INF, open(INFORME, 'w'), indent=1, ensure_ascii=False)
print('B37_OK')
