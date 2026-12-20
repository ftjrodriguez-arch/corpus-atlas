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


def frenico():
    T = []
    for lado, sg, esc, pz in (('D', -1, 'n1528', 'x236'), ('I', 1, 'n1536', 'x237')):
        J = frente(esc, sg * 0.0345, 1.470)
        alto = [J, frente(esc, sg * 0.0355, 1.452), frente(esc, sg * 0.0385, 1.440), frente(esc, sg * 0.0420, 1.432), [sg * 0.0400, 1.4170, 0.0060]]
        if sg < 0:
            bajo = [[-0.0350, 1.395, 0.0150], [-0.0320, 1.370, 0.0300], [-0.0345, 1.345, 0.0360],
                    [-0.0400, 1.310, 0.0400], [-0.0400, 1.282, 0.0360], [-0.0300, 1.2575, 0.0280]]
            vec = ['n1528', 'n2136', 'n2588', 'n2503', 'n2499', 'n2072', 'n3546', 'n1645', 'n3090']
        else:
            bajo = [[0.0350, 1.395, 0.0150], [0.0360, 1.385, 0.0250], [0.0390, 1.372, 0.0400], [0.0480, 1.345, 0.0500],
                    [0.0640, 1.318, 0.0560], [0.0830, 1.285, 0.0500], [0.0870, 1.252, 0.0470], [0.0850, 1.2430, 0.0480]]
            vec = ['n1536', 'n2139', 'n2587', 'n2137', 'n3549', 'n2079', 'n1645', 'n3091']
        pts = alto + bajo
        T.append(tubo('fr_' + lado, pz, 'frenico', pts, [1.1e-3] * 4 + [1.0e-3] * (len(pts) - 4), fijos=[0, len(pts) - 1], corr=0.020, peso=0.02, h=0.0015, pad=0.02, vecinos=vec))
        T.append(tubo('fr_%s_c3' % lado, pz, 'frenico', [[sg * 0.0255, 1.521, -0.017], [sg * 0.0258, 1.507, -0.0075]], 0.7e-3, fijos=[0, 1], corr=0.006))
        T.append(tubo('fr_%s_c4' % lado, pz, 'frenico', [[sg * 0.0258, 1.507, -0.0075], [sg * 0.0395, 1.490, -0.0035], J], 0.8e-3, fijos=[0, 2], corr=0.014))
        T.append(tubo('fr_%s_c5' % lado, pz, 'frenico', [[sg * 0.0235, 1.490, -0.0105], J], 0.7e-3, fijos=[1], corr=0.014))
    return T


def laringeos():
    T = []
    # recurrente derecho: nace del vago bajo la subclavia, la rodea por abajo y por detrás y sube por el surco traqueoesofágico hasta el cricoides
    T.append(tubo('rec_D', 'x238', 'laringeos',
                  [[-0.0172, 1.4075, -0.0035], [-0.0215, 1.4015, -0.0075], [-0.0160, 1.4090, -0.0085], [-0.0140, 1.4200, -0.0010],
                   [-0.0130, 1.4400, 0.0030], [-0.0120, 1.4500, 0.0025], [-0.0110, 1.4580, 0.0020]],
                  [0.9e-3, 0.9e-3, 0.85e-3, 0.8e-3, 0.8e-3, 0.7e-3, 0.5e-3], fijos=[0], corr=0.010, h=0.001,
                  vecinos=['n2136', 'n3522', 'n3495', 'n3579', 'n1530', 'n39', 'n1506', 'n3090', 'n2347']))
    # recurrente izquierdo: nace del vago bajo el cayado, por detrás del ligamento arterioso, y sube por el surco traqueoesofágico
    T.append(tubo('rec_I', 'x239', 'laringeos',
                  [[0.0123, 1.3595, 0.0007], [0.0135, 1.3780, -0.0085], [0.0130, 1.4000, -0.0100],
                   [0.0126, 1.4300, -0.0040], [0.0122, 1.4500, 0.0025], [0.0110, 1.4580, 0.0020]],
                  [0.9e-3, 0.85e-3, 0.8e-3, 0.8e-3, 0.7e-3, 0.5e-3], fijos=[0], corr=0.010, h=0.001,
                  vecinos=['n2137', 'n2888', 'n3522', 'n3495', 'n3579', 'n1538', 'n39', 'n1507', 'n3091', 'n2145']))
    for lado, sg, vg, pz_t, pz_i, pz_e, crico, constr in (('D', -1, 'n3090', 'x240', 'x242', 'x244', 'n1510', 'n1506'), ('I', 1, 'n3091', 'x241', 'x243', 'x245', 'n1512', 'n1507')):
        # laríngeo superior: del vago bajo la base del cráneo, por detrás de la carótida, hasta el asta mayor del hioides, donde se divide
        tr = [[sg * 0.0243, 1.5180, 0.0030], [sg * 0.0222, 1.5050, 0.0085], [sg * 0.0198, 1.4985, 0.0130]]
        T.append(tubo('sln_' + lado, pz_t, 'laringeos', tr, [0.9e-3, 0.8e-3, 0.7e-3], fijos=[0, 2], corr=0.008, h=0.001,
                      vecinos=['n17', 'n38', vg, 'n1506' if sg < 0 else 'n1507']))
        # rama interna: sigue a la arteria laríngea superior hasta la membrana tirohioidea, que perfora (se queda en su cara externa)
        T.append(tubo('sli_' + lado, pz_i, 'laringeos', [tr[2], [sg * 0.0170, 1.4950, 0.0170], [sg * 0.0140, 1.4950, 0.0215]], [0.7e-3, 0.55e-3, 0.45e-3],
                      fijos=[0], corr=0.008, h=0.001, vecinos=['n17', 'n38']))
        # rama externa: baja por el constrictor inferior, sobre la lámina del tiroides, hasta el músculo cricotiroideo
        T.append(tubo('sle_' + lado, pz_e, 'laringeos', [tr[2], [sg * 0.0215, 1.4880, 0.0095], [sg * 0.0188, 1.4750, 0.0105], [sg * 0.0162, 1.4625, 0.0100]],
                      [0.7e-3, 0.6e-3, 0.5e-3, 0.4e-3], fijos=[0], corr=0.008, h=0.001, vecinos=['n38', crico, constr, 'n17']))
    return T


def construir():
    T = []
    T += frenico()
    T += laringeos()
    return T, PIEZAS
