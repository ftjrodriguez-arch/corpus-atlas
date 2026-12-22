"""B7.1 n.º 5: definición de los nervios que faltan (puntos de paso, radios y vecinos que se miden). Los puntos de paso salen de las mallas
(frente de un músculo, hueco entre dos vasos…); Blender los relaja contra todas las superficies. Coordenadas del atlas en metros
(x negativo = derecha, y arriba, z hacia delante)."""
import numpy as np
import b71_nervios_lib as L


def frente(i, x, y, b=0.003, d=0.0012, eje=2, signo=1):
    """Punto sobre la cara anterior (eje z, signo +) de la malla i en (x, y), separado d metros hacia fuera."""
    V, _ = L.malla(i)
    m = (np.abs(V[:, 0] - x) < b) & (np.abs(V[:, 1] - y) < b)
    z = V[m, 2].max() if m.sum() else V[:, 2].max()
    return [x, y, z + d]


def esp(pts):
    return [[-p[0], p[1], p[2]] for p in pts]


def tubo(id, pieza, grupo, pts, r, **kw):
    if np.isscalar(r): r = [r] * len(pts)
    if len(r) != len(pts): r = list(np.interp(np.linspace(0, 1, len(pts)), np.linspace(0, 1, len(r)), r))
    t = {'id': id, 'pieza': pieza, 'grupo': grupo, 'pts': [list(map(float, p)) for p in pts], 'r': list(map(float, r))}
    t.update(kw)
    return t


# ---------------------------------------------------------------- piezas (ids nuevos; derecho par, izquierdo impar)
# x236/x237 frénico · x238/x239 recurrente · x240/x241 laríngeo superior (tronco) · x242/x243 rama interna · x244/x245 rama externa
PIEZAS = {
    'x236': ('Phrenic nerve', 'Nervio frénico', 'Nervus phrenicus', 'derecho'),
    'x237': ('Phrenic nerve', 'Nervio frénico', 'Nervus phrenicus', 'izquierdo'),
    'x238': ('Recurrent laryngeal nerve', 'Nervio laríngeo recurrente', 'Nervus laryngeus recurrens', 'derecho'),
    'x239': ('Recurrent laryngeal nerve', 'Nervio laríngeo recurrente', 'Nervus laryngeus recurrens', 'izquierdo'),
    'x240': ('Superior laryngeal nerve', 'Nervio laríngeo superior', 'Nervus laryngeus superior', 'derecho'),
    'x241': ('Superior laryngeal nerve', 'Nervio laríngeo superior', 'Nervus laryngeus superior', 'izquierdo'),
    'x242': ('Internal branch of superior laryngeal nerve', 'Rama interna del nervio laríngeo superior', 'Ramus internus nervi laryngei superioris', 'derecho'),
    'x243': ('Internal branch of superior laryngeal nerve', 'Rama interna del nervio laríngeo superior', 'Ramus internus nervi laryngei superioris', 'izquierdo'),
    'x244': ('External branch of superior laryngeal nerve', 'Rama externa del nervio laríngeo superior', 'Ramus externus nervi laryngei superioris', 'derecho'),
    'x245': ('External branch of superior laryngeal nerve', 'Rama externa del nervio laríngeo superior', 'Ramus externus nervi laryngei superioris', 'izquierdo'),
}


CORAZON = ['n2079', 'n2076', 'n2077', 'n2072', 'n2081', 'n2105', 'n2202']   # ventrículos, aurículas, tronco pulmonar y aorta ascendente


def frenico():
    T = []
    for lado, sg, esc, pz in (('D', -1, 'n1528', 'x236'), ('I', 1, 'n1536', 'x237')):
        J = frente(esc, sg * 0.0345, 1.470)
        alto = [J, frente(esc, sg * 0.0355, 1.452), frente(esc, sg * 0.0385, 1.440), frente(esc, sg * 0.0420, 1.432), [sg * 0.0400, 1.4170, 0.0060]]
        if sg < 0:
            # derecho: por el lado de la cava y de la aurícula, hasta la cara superior del tendón central junto al orificio de la cava
            fin = [-0.0340, 1.2590, 0.0260]
            bajo = [[-0.0405, 1.4110, 0.0095], [-0.0350, 1.395, 0.0150], [-0.0320, 1.370, 0.0300], [-0.0345, 1.345, 0.0360],
                    [-0.0400, 1.310, 0.0400], [-0.0360, 1.282, 0.0310], fin]
            vec = ['n1528', 'n2136', 'n2588', 'n2503', 'n2499', 'n2072', 'n3546', 'n1645', 'n3090']
            ad = {'ids': ['n2072', 'n2503', 'n2499', 'n2076'], 'gap': 0.0018, 'alcance': 0.010}
            peso = 0.02
        else:
            # izquierdo: por delante del hilio, sobre el pericardio del ventrículo izquierdo y hasta la cara superior del diafragma, al lado del vértice
            fin = [0.0715, 1.2396, 0.0500]
            bajo = [[0.0345, 1.4125, 0.0097], [0.0335, 1.4040, 0.0120], [0.0345, 1.3940, 0.0170], [0.0360, 1.385, 0.0250], [0.0640, 1.3077, 0.0526], [0.0775, 1.2806, 0.0488], [0.0775, 1.2620, 0.0505], fin]
            vec = ['n1536', 'n2139', 'n2587', 'n2137', 'n3549', 'n2079', 'n1645', 'n3091']
            ad = {'ids': CORAZON, 'gap': 0.0016, 'alcance': 0.010}
            peso = 0.15
        pts = alto + bajo
        rr = [1.1e-3] * 4 + [1.0e-3] * (len(pts) - 4)
        T.append(tubo('fr_' + lado, pz, 'frenico', pts, rr, fijos=[0, len(pts) - 1], corr=0.020, peso=peso, h=0.0015, pad=0.02,
                      vecinos=vec, adherir=ad, suav=60, cerca={'ids': CORAZON, 'max': 0.010}, fin=['n1645']))
        T.append(tubo('fr_%s_c3' % lado, pz, 'frenico', [[sg * 0.0255, 1.521, -0.017], [sg * 0.0258, 1.507, -0.0075]], 0.7e-3, fijos=[0, 1], corr=0.006))
        T.append(tubo('fr_%s_c4' % lado, pz, 'frenico', [[sg * 0.0258, 1.507, -0.0075], [sg * 0.0395, 1.490, -0.0035], J], 0.8e-3, fijos=[0, 2], corr=0.014))
        T.append(tubo('fr_%s_c5' % lado, pz, 'frenico', [[sg * 0.0235, 1.490, -0.0105], J], 0.7e-3, fijos=[1], corr=0.014))
        # ramos terminales: atraviesan el diafragma (grosor de 4 a 7 mm) y asoman 1 o 2 mm por su cara inferior
        if sg < 0:
            fines = [[-0.0340, 1.2553, 0.0260], [-0.0380, 1.2563, 0.0310], [-0.0310, 1.2547, 0.0310]]
        else:
            fines = [[0.0740, 1.2337, 0.0470], [0.0690, 1.2346, 0.0540], [0.0715, 1.2341, 0.0500]]
        for k, q in enumerate(fines):
            T.append(tubo('fr_%s_r%d' % (lado, k + 1), pz, 'frenico', [fin, q], [0.6e-3, 0.35e-3], fijos=[0], corr=0.004, ignorar=['n1645'], planear=False,
                          vecinos=['n1645'], lados=8))
    return T


def laringeos():
    T = []
    # recurrente derecho: nace del vago bajo la subclavia, la rodea por abajo y por detrás y sube por el surco traqueoesofágico hasta el cricoides
    T.append(tubo('rec_D', 'x238', 'laringeos',
                  [[-0.0172, 1.4075, -0.0035], [-0.0190, 1.4045, 0.0050], [-0.0170, 1.4075, 0.0125], [-0.0155, 1.4150, 0.0105], [-0.0140, 1.4250, 0.0040],
                   [-0.0130, 1.4400, 0.0030], [-0.0120, 1.4500, 0.0025], [-0.0110, 1.4580, 0.0020]],
                  [0.9e-3, 0.9e-3, 0.9e-3, 0.85e-3, 0.8e-3, 0.8e-3, 0.7e-3, 0.5e-3], fijos=[0], corr=0.010, h=0.001,
                  vecinos=['n2136', 'n3522', 'n3495', 'n3579', 'n1530', 'n39', 'n1506', 'n3090', 'n2347']))
    # recurrente izquierdo: nace del vago bajo el cayado, por detrás del ligamento arterioso, y sube por el surco traqueoesofágico
    T.append(tubo('rec_I', 'x239', 'laringeos',
                  [[0.0123, 1.3595, 0.0007], [0.0135, 1.3780, -0.0085], [0.0130, 1.4000, -0.0100],
                   [0.0126, 1.4300, -0.0040], [0.0122, 1.4500, 0.0025], [0.0110, 1.4580, 0.0020]],
                  [0.9e-3, 0.85e-3, 0.8e-3, 0.8e-3, 0.7e-3, 0.5e-3], fijos=[0], corr=0.010, h=0.001,
                  vecinos=['n2137', 'n2888', 'n3522', 'n3495', 'n3579', 'n1538', 'n39', 'n1507', 'n3091', 'n2145']))
    for lado, sg, vg, pz_t, pz_i, pz_e, crico, crico2, constr in (('D', -1, 'n3090', 'x240', 'x242', 'x244', 'n1510', 'n1511', 'n1506'), ('I', 1, 'n3091', 'x241', 'x243', 'x245', 'n1512', 'n1513', 'n1507')):
        # laríngeo superior: del vago bajo la base del cráneo, por detrás de la carótida, hasta el asta mayor del hioides, donde se divide
        tr = [[sg * 0.0243, 1.5180, 0.0030], [sg * 0.0222, 1.5050, 0.0085], [sg * 0.0198, 1.4985, 0.0130]]
        T.append(tubo('sln_' + lado, pz_t, 'laringeos', tr, [0.9e-3, 0.8e-3, 0.7e-3], fijos=[0, 2], corr=0.008, h=0.001,
                      vecinos=['n17', 'n38', vg, 'n1506' if sg < 0 else 'n1507']))
        # rama interna: sigue a la arteria laríngea superior hasta la membrana tirohioidea, que perfora (se queda en su cara externa)
        T.append(tubo('sli_' + lado, pz_i, 'laringeos', [tr[2], [sg * 0.0170, 1.4950, 0.0170], [sg * 0.0140, 1.4950, 0.0215]], [0.7e-3, 0.55e-3, 0.45e-3],
                      fijos=[0], corr=0.008, h=0.001, vecinos=['n17', 'n38']))
        # rama externa: baja por el constrictor inferior, sobre la lámina del tiroides, hasta el músculo cricotiroideo
        T.append(tubo('sle_' + lado, pz_e, 'laringeos', [tr[2], [sg * 0.0215, 1.4880, 0.0095], [sg * 0.0188, 1.4750, 0.0105], [sg * 0.0135, 1.4633, 0.0101]],
                      [0.7e-3, 0.6e-3, 0.5e-3, 0.4e-3], fijos=[0, 3], corr=0.008, h=0.001, vecinos=['n38', 'n39', crico, constr, 'n17'], fin=[crico, crico2]))
    return T


def construir():
    T = []
    T += frenico()
    T += laringeos()
    return T, PIEZAS
