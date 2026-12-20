"""B7.1 n.º 4 (dentro de Blender): mide el íleon, el ciego y la válvula ileocecal contra la malla de partida y contra los vecinos.

    blender -b --factory-startup --python tools/mallas/b71_ileon_medir.py -- <carpeta de trabajo> <informe.json> [hr]   (hr: usa male_hr.json, chk_hr.json y los huesos y músculos de alta)

Necesita en la carpeta de trabajo: male.json (n3498, n3504, n3499, ... de m2/digestivo.txt, con tools/rinon_hra/anclas.js), otros.json (vejiga, uréter, sigmoide…), chk.json
(las cinco piezas nuevas leídas de data/ileon.glb) y las mallas en reposo de tools/piezas/exportar_mallas.js (CORPUS_MALLAS, juego m_lr) para los huesos y los músculos.
Mide: (1) hueco entre las dos mitades de cada corte (distancia entre anillos); (2) hueco entre la válvula y el extremo del íleon; (3) vértices dentro de cada vecino
(hueso coxal derecho, sacro, psoas e ilíaco derechos, vejiga, uréter derecho, sigmoide), antes (mallas de partida) y después (piezas nuevas); (4) vértices de la válvula
fuera del ciego/colon (debe quedar dentro de la luz)."""
import sys, os, json
sys.dont_write_bytecode = True
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'piezas'))
from bl import *
a = sys.argv[sys.argv.index('--') + 1:]
W, SAL = a[0], a[1]
HR = len(a) > 2 and a[2] == 'hr'; SUF = '_hr' if HR else ''
def cargar(n):
    J = json.load(open(os.path.join(W, n + '.json')))
    return {k: (np.array(v['pos'], float).reshape(-1, 3), np.array(v['idx'], int).reshape(-1, 3)) for k, v in J.items()}
M, O, N = cargar('male' + SUF), cargar('otros'), cargar('chk' + SUF)
REG = json.load(open(os.path.join(W, 'ileon_reg.json'))); REG['male'] = REG['male' + SUF]
JL = Juego('m_lr'); JH = Juego('m_hr') if HR else JL
J = lambda i: (JH if i in JH.pid else JL).id(i)
OB = {'hueso coxal D': J('n153'), 'sacro': J('n156'), 'psoas D': J('n1796'), 'iliaco D': J('n1795'), 'vejiga': O['n3553'], 'uréter D': O['n3558'], 'sigmoide': M['n3503']}
TR = {k: arbol(v) for k, v in OB.items()}
def unicos(P):
    return np.unique(np.round(P / 1e-5).astype(np.int64), axis=0).astype(float) * 1e-5


def dentro_de(P, t):
    """(vértices distintos dentro, profundidad máxima en mm)"""
    P = unicos(P); n, m = 0, 0.0
    for p in P:
        if dentro(t, p):
            n += 1; m = max(m, t.find_nearest(Vector(p))[3] * 1000)
    return [n, round(m, 2)]
R = {'vecinos_dentro': {}, 'huecos_mm': {}}
CENTROS = {'yeyuno-íleon': REG['male']['intestino']['centro_anillo'], 'colon-ciego': REG['male']['colon']['centro_anillo']}
antes = {'n3498': M['n3498'], 'n3504': M['n3504'], 'n3499': M['n3499']}
despues = {k: N[k] for k in ('n3498', 'x233', 'n3504', 'x234', 'x235', 'n3499')}
ENT = np.array(REG['male']['intestino']['extremo_ileal_centro'])      # la entrada del íleon se movió con el ciego (b71_ileon_roces.py)
for nom, T_ in (('antes', antes), ('despues', despues)):
    for k, (V, F) in T_.items():
        R['vecinos_dentro'].setdefault(nom, {})[k] = {o: dentro_de(V, t) for o, t in TR.items()}
    tot = {o: [sum(R['vecinos_dentro'][nom][k][o][0] for k in T_), max(R['vecinos_dentro'][nom][k][o][1] for k in T_)] for o in TR}
    R['vecinos_dentro'][nom]['TOTAL'] = tot
# huecos: cada vértice de borde de una mitad contra la superficie de la otra (anillos coincidentes)
def anillo_comun(A, B, tol=2e-4):
    ta = arbol(B)
    d = [ta.find_nearest(Vector(p))[3] for p in A]
    return d
def borde_v(F):
    from collections import Counter
    c = Counter()
    for f in F:
        for x, y in ((f[0], f[1]), (f[1], f[2]), (f[2], f[0])):
            c[(min(x, y), max(x, y))] += 1
    return sorted({v for (x, y), n in c.items() if n == 1 for v in (x, y)})
# jejuno/íleo: vértices del anillo de corte = los más cercanos entre las dos piezas (dist < 1 mm) que son de borde en alguna
for par, (p1, p2) in {'yeyuno-íleon': ('n3498', 'x233'), 'colon-ciego': ('n3504', 'x234')}.items():
    V1, F1 = N[p1]; V2, F2 = N[p2]
    t2 = arbol((V2, F2)); b1 = borde_v(F1)
    c0 = np.array(CENTROS[par]); b1 = [i for i in b1 if np.linalg.norm(V1[i] - c0) < 0.03]      # solo el anillo del corte (no el otro extremo abierto)
    d = np.array([t2.find_nearest(Vector(V1[i]))[3] for i in b1]) * 1000
    R['huecos_mm'][par] = {'vertices_de_borde': len(b1), 'max': round(float(d.max()), 4), 'media': round(float(d.mean()), 4), 'p95': round(float(np.percentile(d, 95)), 4)}
# válvula contra el extremo del íleon (borde abierto del íleon en la entrada) y dentro del ciego
Vv, Fv = N['x235']; Vi, Fi = N['x233']
bi = borde_v(Fi)
ent = ENT; bi = [i for i in bi if np.linalg.norm(Vi[i] - ent) < 0.012]
tv = arbol((Vv, Fv)); dv = np.array([tv.find_nearest(Vector(Vi[i]))[3] for i in bi]) * 1000
R['huecos_mm']['íleon(extremo)-válvula'] = {'vertices': len(bi), 'max': round(float(dv.max()), 2), 'media': round(float(dv.mean()), 2)}
colon = arbol(N['n3504'], N['x234'])
fuera = [i for i, p in enumerate(Vv) if not dentro(colon, p)]
R['valvula'] = {'vertices': len(Vv), 'fuera_del_colon_o_ciego': len(fuera)}
# ... y respecto a la pared: profundidad de los vértices de la válvula
dd = np.array([dist(colon, p) for p in Vv]) * 1000
R['valvula']['profundidad_mm(-=dentro)'] = {'min': round(float(dd.min()), 2), 'max': round(float(dd.max()), 2)}
# apéndice (n3499, ya existía): ¿nace del ciego? y extremo ileal dentro del ciego
ap = N['n3499'][0]; tc = arbol(N['x234']); ta = arbol(N['n3504'])
R['apendice'] = {'vertices': len(ap), 'dentro_del_ciego_a_mas_de_0.3mm': int(sum(dentro(tc, p) and dist(tc, p, False) > 0.0003 for p in ap)), 'dentro_del_ciego_total': int(sum(dentro(tc, p) for p in ap)), 'dentro_del_colon_ascendente_a_mas_de_0.3mm': int(sum(dentro(ta, p) and dist(ta, p, False) > 0.0003 for p in ap)), 'profundidad_maxima_dentro_del_ciego_mm': round(float(max([dist(tc, p, False) for p in ap if dentro(tc, p)] or [0]) * 1000), 2),
                 'distancia_minima_al_ciego_mm': round(float(min(tc.find_nearest(Vector(p))[3] for p in ap) * 1000), 2)}
bi2 = [i for i in borde_v(Fi) if np.linalg.norm(Vi[i] - ent) < 0.012]
R['extremo_ileal'] = {'vertices': len(bi2), 'dentro_del_ciego': int(sum(dentro(tc, Vi[i]) for i in bi2)), 'altura_y_del_corte_m': round(float(N['x234'][0][:, 1].max()), 4)}
# tabique: desde puntos de la luz, rayo a lo largo del eje del anillo común en los dos sentidos; si la primera pared está a menos de 8 mm hay una tapa o un tabique
def tabique(par, p1, p2, c, nrm, r):
    t = arbol(N[p1], N[p2]); res = []
    u = np.cross(nrm, [0, 0, 1.0]); u = u / np.linalg.norm(u) if np.linalg.norm(u) > 1e-6 else np.array([1.0, 0, 0]); v = np.cross(nrm, u)
    for k in range(7):
        q = c if k == 0 else c + 0.5 * r * (np.cos(k * np.pi / 3) * u + np.sin(k * np.pi / 3) * v)
        for sg in (1, -1):
            h = t.ray_cast(Vector(q), Vector(sg * nrm), 0.02)
            if h[0] is not None: res.append(round(float(h[3]) * 1000, 2))
    R['tabique_primera_pared_mm'][par] = {'impactos_en_20mm': len(res), 'minimo': min(res) if res else None, 'todos': sorted(res)[:8]}
R['tabique_primera_pared_mm'] = {}
for par, (p1, p2, k) in {'yeyuno-íleon': ('n3498', 'x233', 'intestino'), 'colon-ciego': ('n3504', 'x234', 'colon')}.items():
    c0 = np.array(REG['male'][k]['centro_anillo']); V1, F1 = N[p1]; b1 = [i for i in borde_v(F1) if np.linalg.norm(V1[i] - c0) < 0.03]
    P = V1[b1]; cc = P.mean(0); u_, s_, vt = np.linalg.svd(P - cc); tabique(par, p1, p2, cc, vt[2], float(np.linalg.norm(P - cc, axis=1).mean()))
# hueco posterior: ciego y colon ascendente contra el psoas, el ilíaco y el coxal (por detrás y a menos de 12 mm): debe ser de contacto (0-2 mm)
UB = -np.array([-0.1, 0.35, 0.93]) / np.linalg.norm([-0.1, 0.35, 0.93]); gq = []
for p in np.vstack([N['x234'][0], N['n3504'][0]]):
    bb = None
    for k in ('hueso coxal D', 'psoas D', 'iliaco D'):
        co, no, _k, d = TR[k].find_nearest(Vector(p))
        if d < 0.012 and (bb is None or d < bb[0]): bb = (d, np.array(co), TR[k])
    if bb is not None and ((bb[1] - p) / max(bb[0], 1e-9)) @ UB >= 0.3 and not dentro(bb[2], p): gq.append(bb[0] * 1000)
gq = np.array(gq); R['hueco_posterior_mm'] = {'vertices': len(gq), 'a_0_2_mm': int((gq <= 2).sum()), 'entre_2_y_5': int(((gq > 2) & (gq <= 5)).sum()), 'mas_de_5': int((gq > 5).sum()), 'min': round(float(gq.min()), 2), 'mediana': round(float(np.median(gq)), 2)} if len(gq) else {}
json.dump(R, open(SAL, 'w'), ensure_ascii=False, indent=1)
print('B71M_OK'); print(json.dumps(R, ensure_ascii=False))
