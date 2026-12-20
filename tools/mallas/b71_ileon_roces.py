"""B7.1 n.º 4 (dentro de Blender): saca el colon ascendente con el ciego (n3504) del hueso coxal, el psoas y el ilíaco derechos, que atraviesa 5–13 mm en la malla de partida
(Snell p. 626: el ciego se APOYA sobre el ilíaco y el psoas; contacto, no penetración). Es una deformación suave y LOCAL: solo se mueve lo que entra en un obstáculo o queda
a menos de «hueco», el desplazamiento se reparte por los vecinos (suavizado de la malla) y se anula cerca de las uniones: el extremo del íleon con la válvula, la base del apéndice
(n3499) y el colon transverso (arriba). Antes se intentó empujar el colon entero (150 pasadas, diverge a 22 mm con 517 contactos): aquí cada pasada limita el paso y se comprueba que
no haya pliegues (normales de las caras) ni estiramientos de aristas.

    blender -b --factory-startup --python tools/mallas/b71_ileon_roces.py -- <carpeta de trabajo> <informe.json>

Lee male_sep.json y male_hr_sep.json (b71_ileon_separar.py), male.json (apéndice), otros.json y las mallas de exportar_mallas.js (CORPUS_MALLAS); escribe male_roces.json y
male_hr_roces.json (las mismas piezas, con n3504 corregido). Solo se toca n3504; el anillo de corte con el íleon se hace después (b71_ileon.py) sobre la malla ya corregida."""
import sys, os, json
sys.dont_write_bytecode = True
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'piezas'))
from forma import *
a = sys.argv[sys.argv.index('--') + 1:]
W, SAL = a[0], a[1]
TOL = 0.0007             # se tolera hasta 0,7 mm de penetración (objetivo: ≤ 1 mm)
SIG1 = float(os.environ.get('B71_S1', 0.010)); SIGF = float(os.environ.get('B71_SF', 0.015)); DIL = int(os.environ.get('B71_DIL', 1))
ENT = np.array([-0.0805, 0.9652, 0.0248])
def cargar(n):
    J = json.load(open(os.path.join(W, n + '.json')))
    return {k: (np.array(v['pos'], float).reshape(-1, 3), np.array(v['idx'], int).reshape(-1, 3)) for k, v in J.items()}
def liso(x, a0, a1):
    t = np.clip((x - a0) / (a1 - a0), 0, 1); return t * t * (3 - 2 * t)
O = cargar('otros'); JL, JH = Juego('m_lr'), Juego('m_hr')
INF = {}
SOLO = os.environ.get('B71_SOLO')      # 'male' o 'male_hr' para probar uno solo
for nom, suf in (('male', ''), ('male_hr', '_hr')):
    if SOLO and nom != SOLO: continue
    S = cargar(nom + '_sep'); M0 = cargar(nom); J = JH if suf else JL
    ob = lambda i: (J if i in J.pid else JL).id(i)
    OBS = {'hueso coxal D': ob('n153'), 'psoas D': ob('n1796'), 'iliaco D': ob('n1795'), 'sacro': ob('n156'), 'vejiga': O['n3553']}
    TR = {k: arbol(v) for k, v in OBS.items()}
    Vc0, Fc0 = S['n3504']; Va0, Fa0 = M0['n3499']
    # Se deforman a la vez el colon con el ciego y el apéndice (n3499), pegados por unas aristas virtuales en la base: si no, el ciego se despega del apéndice, cuya base
    # también está dentro del psoas (12 mm).
    V0 = np.vstack([Vc0, Va0]); F = np.vstack([Fc0, Fa0 + len(Vc0)]); nC = len(Vc0); V = V0.copy(); N = [set(map(int, n)) for n in vecinos(V0, F)]
    tcol = arbol((Vc0, Fc0)); dap = np.array([tcol.find_nearest(Vector(p))[3] for p in Va0]); base = np.nonzero(dap < 0.004)[0]
    for j in base:
        d_ = np.linalg.norm(Vc0 - Va0[j], axis=1)
        for i in np.argsort(d_)[:3]:
            N[nC + j].add(int(i)); N[int(i)].add(nC + int(j))
    N = [np.array(sorted(n), int) for n in N]
    dent = np.linalg.norm(V0 - ENT, axis=1)
    # pesos: 0 arriba (unión con el colon transverso), 1 en el resto
    w = liso(1.075 - V0[:, 1], 0.0, 0.04)        # el extremo del íleon NO se ancla: se mueve con el ciego (ver más abajo)
    dbase = np.full(len(V0), 9.0); dbase[nC + base] = 0.0
    # Campo de ocupación (rejilla de 1 mm) de la unión de los obstáculos cerca de la zona; «libre» = fuera y a más de 1 mm. Cada punto que entra se lleva al hueco libre más cercano:
    # así no se empuja contra un vecino para caer en otro (el psoas, el ilíaco y el coxal forman un rincón) y no hay oscilación.
    H = 0.001
    Fa = np.asarray(F)
    aris = np.unique(np.sort(np.vstack([Fa[:, [0, 1]], Fa[:, [1, 2]], Fa[:, [2, 0]]]), axis=1), axis=0)
    def muestras(P):
        """vértices, puntos medios de arista y centroides de cara, con los vértices a los que mueven"""
        if len(P) > 1000:        # malla densa (alta resolución): bastan los vértices
            return P.copy(), [[i] for i in range(len(P))]
        S = np.vstack([P, (P[aris[:, 0]] + P[aris[:, 1]]) / 2, P[Fa].mean(1)])
        own = [[i] for i in range(len(P))] + [list(e) for e in aris] + [list(f) for f in Fa]
        return S, own
    lo, hi = V0.min(0) - 0.03, V0.max(0) + 0.03
    ns = np.ceil((hi - lo) / H).astype(int) + 1
    gx, gy, gz = np.meshgrid(*[lo[k] + H * np.arange(ns[k]) for k in range(3)], indexing='ij')
    C = np.stack([gx.ravel(), gy.ravel(), gz.ravel()], 1)
    occ = np.zeros(len(C), bool)
    # solo se evalúan las celdas cercanas a la malla: se marcan las celdas con muestras y se dilata (octaedro de 18 mm)
    Sdum, _o = muestras(V0)
    Kg = np.zeros(ns, bool); ij = np.clip(np.round((Sdum - lo) / H).astype(int), 0, ns - 1); Kg[ij[:, 0], ij[:, 1], ij[:, 2]] = True
    for _k in range(18):
        e = Kg.copy()
        for ax in range(3):
            e |= np.roll(Kg, 1, ax) | np.roll(Kg, -1, ax)
        Kg = e
    known = Kg.ravel()
    for i in np.nonzero(known)[0]:
        p = C[i]
        for t in TR.values():
            co, no, _k, d = t.find_nearest(Vector(p))
            if d < 0.05 and dentro(t, p): occ[i] = True; break
    G = occ.reshape(ns); K = known.reshape(ns)
    Gd = G.copy()
    for _k in range(DIL):      # dilatación de 1 celda por pasada: 1 mm de margen
        e = Gd.copy()
        for ax in range(3):
            e |= np.roll(Gd, 1, ax) | np.roll(Gd, -1, ax)
        Gd = e
    libre = (~Gd) & K
    LB = C[libre.ravel()]
    print(nom, 'celdas', len(C), 'conocidas', int(known.sum()), 'ocupadas', int(occ.sum()), 'libres', len(LB))
    U0 = np.array([float(x) for x in os.environ.get('B71_U0', '-0.1,0.35,0.93').split(',')]); U0 = U0 / np.linalg.norm(U0); COS = 0.8      # cono de 37°
    def viol(P):
        S, own = muestras(P); D = np.zeros_like(P); n = 0; prof = {}
        for j, p in enumerate(S):
            if max(own[j]) >= nC: continue      # el apéndice no empuja: sigue rígido a la pared del ciego (ver más abajo)
            ix = tuple(np.clip(np.round((p - lo) / H).astype(int), 0, ns - 1))
            # profundidad real (por obstáculo) solo si está dentro o a menos de HUECO
            dm = 0.0; mal = False
            for k, t in TR.items():
                co, no, _k, d = t.find_nearest(Vector(p))
                if d > 0.03: continue
                den = dentro(t, p)
                if den and d > TOL: mal = True
                if den: prof[k] = max(prof.get(k, 0.0), d)
            if not mal: continue
            n += 1
            dv = LB - p; d2 = np.linalg.norm(dv, axis=1)
            # todos los puntos salen en un cono estrecho alrededor de la misma dirección U0 (hacia delante y arriba: el ciego se apoya sobre el ilíaco, el psoas y el coxal, que están
            # detrás y abajo): así los vecinos no se van a lados opuestos y no hay pliegues
            ok = (dv @ U0) >= COS * d2; d2 = np.where(ok, d2, 9.0)
            q = LB[int(d2.argmin())]; t_ = q - p
            for v in own[j]:
                if np.linalg.norm(t_) > np.linalg.norm(D[v]): D[v] = t_
        return D, n, prof
    if os.environ.get('B71_CAND'):
        for cand in [(-0.1,0.35,0.93),(-0.5,0.3,0.8),(-0.7,0.3,0.6),(-0.3,0.2,0.9),(0,0,1),(-0.4,0.6,0.7),(-0.6,0.5,0.6),(0.3,0.3,0.9),(-0.8,0.2,0.3)]:
            U0 = np.array(cand); U0 = U0 / np.linalg.norm(U0); D, n, prof = viol(V); iv = np.nonzero(np.linalg.norm(D, axis=1) > 0)[0]; tn = np.linalg.norm(D[iv], axis=1) * 1000
            print('CAND', cand, 'cuantiles 50/90/100', np.round(np.percentile(tn, [50, 90, 100]), 1))
        sys.exit()
    D, n, prof = viol(V)
    if os.environ.get('B71_DIAG'):
        iv = np.nonzero(np.linalg.norm(D, axis=1) > 0)[0]; tn = np.linalg.norm(D[iv], axis=1) * 1000
        print('DIAG violadores', len(iv), 'paso a hueco libre mm: cuantiles', np.round(np.percentile(tn, [10, 50, 90, 100]), 1), 'w medio', round(float(w[iv].mean()), 2), 'w<0.5:', int((w[iv] < .5).sum()))
        print('DIAG dirección media', np.round((D[iv] / np.maximum(np.linalg.norm(D[iv], axis=1, keepdims=True), 1e-9)).mean(0), 2))
        for i in iv[np.argsort(-tn)[:6]]: print('DIAG', i, np.round(V[i], 4), 'D mm', np.round(D[i] * 1000, 1), 'w', round(float(w[i]), 2), 'dent', round(float(dent[i] * 1000), 1), 'dbase', round(float(dbase[i] * 1000), 1))
    antes = {k: round(v * 1000, 2) for k, v in prof.items()}; n0 = n; D0_ = D.copy()
    def empujar(maxit, ver=True):
      global V, D, n, prof
      for it in range(maxit):
        if not n: break
        # campo de desplazamiento suave: media de lo que necesitan los puntos que entran, ponderada por un núcleo gaussiano (σ = 12 mm), con un descenso gaussiano (σ = 18 mm) hacia lo que
        # no entra. Así la zona se mueve casi como un bloque (no se aplasta la pared contra la otra) y lo lejano no se entera.
        Iv = np.nonzero(np.linalg.norm(D, axis=1) > 0)[0]
        dd = np.linalg.norm(V[:, None, :] - V[None, Iv, :], axis=2)
        K1 = np.exp(-(dd / SIG1) ** 2) + 1e-12; Sm = (K1 @ D[Iv]) / K1.sum(1, keepdims=True); phi = np.exp(-(dd.min(1) / SIGF) ** 2)
        paso = Sm * phi[:, None] * w[:, None]
        L = np.linalg.norm(paso, axis=1, keepdims=True); paso = paso * np.minimum(1.0, 0.003 / np.maximum(L, 1e-12))   # 3 mm por pasada como máximo
        V = V + paso
        D, n, prof = viol(V)
        if ver: print('  pasada', it, 'contactos', n, {k: round(v * 1000, 2) for k, v in prof.items()})
    empujar(40)
    # CONTACTO POSTERIOR (Snell p. 626: el ciego se apoya en el ilíaco y el psoas): el campo en bloque lo separa más de lo necesario; se acerca con suavidad lo que quede a 0,9–12 mm de
    # un vecino por detrás (destino: 0,8 mm de holgura) y se vuelve a sacar lo que entre
    TRB = {k: TR[k] for k in ('hueso coxal D', 'psoas D', 'iliaco D')}; UB = -U0
    def huecos(P):
        T = np.zeros_like(P); g = []
        for i in range(nC):
            p = P[i]; best = None
            for k, t in TRB.items():
                co, no, _k, d = t.find_nearest(Vector(p))
                if d < 0.012 and (best is None or d < best[0]): best = (d, np.array(co), t)
            if best is None: continue
            d, co, t = best
            if d < 0.0009 or dentro(t, p): continue
            u = (co - p) / d
            if u @ UB < 0.3: continue
            T[i] = u * (d - 0.0008); g.append(d)
        return T, g
    for rnd in range(14):
        T, g = huecos(V); Iv = np.nonzero(np.linalg.norm(T, axis=1) > 0)[0]
        print('  contacto ronda', rnd, 'candidatos', len(Iv), 'hueco medio mm', round(float(np.mean(g)) * 1000, 2) if g else 0)
        if len(Iv) < 3: break
        dd = np.linalg.norm(V[:, None, :] - V[None, Iv, :], axis=2)
        K1 = np.exp(-(dd / SIG1) ** 2) + 1e-12; Sm = (K1 @ T[Iv]) / K1.sum(1, keepdims=True); phi = np.exp(-(dd.min(1) / SIGF) ** 2)
        paso = Sm * phi[:, None] * w[:, None] * liso(dent, 0.015, 0.035)[:, None]; paso[nC:] = 0
        L = np.linalg.norm(paso, axis=1, keepdims=True); V = V + paso * np.minimum(1.0, 0.0015 / np.maximum(L, 1e-12))
        D, n, prof = viol(V); empujar(12, False)
    D, n, prof = viol(V)
    print('  tras el contacto: contactos', n, {k: round(v * 1000, 2) for k, v in prof.items()})
    # un suavizado final del campo de desplazamiento (sin tocar lo que no se movió) para que no queden esquinas
    d_tot = V - V0
    for _k in range(3):
        d2 = np.array([0.5 * d_tot[i] + 0.5 * d_tot[nb].mean(0) for i, nb in enumerate(N)]); d_tot = np.where(np.linalg.norm(V - V0, axis=1, keepdims=True) > 1e-7, d2, d_tot)
    Vf = V0 + d_tot; Df, nf, pf = viol(Vf)
    if os.environ.get('B71_DIAG'):
        ie = np.nonzero(np.linalg.norm(D, axis=1) > 0)[0]
        for i in ie[:8]: print('ATASCADO', i, np.round(V[i], 4), 'w', round(float(w[i]), 3), 'dent', round(float(dent[i] * 1000), 1), 'dbase', round(float(dbase[i] * 1000), 1), 'D mm', np.round(D[i] * 1000, 1))
        print('ATASCADOS w<0.05:', int((w[ie] < 0.05).sum()), 'de', len(ie))
    if nf > n:      # el suavizado final reintrodujo contactos: se queda con la malla sin suavizar
        Vf, Df, nf, pf = V, D, n, prof
    # el apéndice (n3499) acompaña como un bloque a la pared del ciego que rodea su base (media del desplazamiento de los vértices del ciego a menos de 6 mm de la base): así conserva su forma
    # y su distancia a la válvula (Snell p. 627: su base está unos 2,5 cm por debajo de la unión ileocecal); lo que aún roce se mide aparte
    dcb = np.linalg.norm(V0[:nC][:, None, :] - Va0[base][None, :, :], axis=2).min(1) < 0.006
    dA = (Vf - V0)[:nC][dcb].mean(0); Vf = Vf.copy(); Vf[nC:] = Va0 + dA
    # (a) el apéndice sale del psoas, el ilíaco y el coxal (la base queda fija); (b) lo que queda dentro de la luz del ciego se lleva a su pared (los vértices de dentro, al punto más
    # cercano de la superficie) y se quitan las caras que quedan enteras dentro: la boca del apéndice acaba sobre la pared posteromedial, sin hueco (Snell pp. 626-627)
    Vap = separar(Vf[nC:], Fa0, [OBS['psoas D'], OBS['iliaco D'], OBS['hueso coxal D']], hueco=0.0003, it=40, fijo=base, suave=4)
    tcb = arbol((Vf[:nC], Fc0)); den0 = np.array([dentro(tcb, p) for p in Vap]); Vtr = Vap.copy()
    for i in np.nonzero(den0)[0]: Vtr[i] = np.array(tcb.find_nearest(Vector(Vap[i]))[0])
    keep = ~den0[Fa0].all(1); Fk = Fa0[keep]; us = np.unique(Fk); mp = -np.ones(len(Vtr), int); mp[us] = np.arange(len(us)); Vtr, Ftr = Vtr[us], mp[Fk]
    Vf[nC:] = Vap; apTr = (Vtr, Ftr); apInf = {'dentro_de_la_luz_antes_de_recortar': int(den0.sum()), 'de': len(Vap), 'caras_quitadas': int((~keep).sum()), 'vertices_finales': len(Vtr), 'dentro_al_inicio_sin_mover': int(sum(dentro(arbol((Vc0, Fc0)), p) for p in Va0))}
    # control de pliegues y estiramientos
    def normales(P):
        c = np.cross(P[F[:, 1]] - P[F[:, 0]], P[F[:, 2]] - P[F[:, 0]]); return c / np.maximum(np.linalg.norm(c, axis=1, keepdims=True), 1e-18)
    dn = np.einsum('ij,ij->i', normales(V0), normales(Vf))
    ar = np.vstack([F[:, [0, 1]], F[:, [1, 2]], F[:, [2, 0]]])
    r = np.linalg.norm(Vf[ar[:, 0]] - Vf[ar[:, 1]], axis=1) / np.maximum(np.linalg.norm(V0[ar[:, 0]] - V0[ar[:, 1]], axis=1), 1e-9)
    d_mm = np.linalg.norm(Vf - V0, axis=1) * 1000
    if os.environ.get('B71_DIAG'):
        print('DESPL ciego+colon máx', round(float(d_mm[:nC].max()), 1), 'p90', round(float(np.percentile(d_mm[:nC], 90)), 1), '| apéndice máx', round(float(d_mm[nC:].max()), 1), 'p50', round(float(np.median(d_mm[nC:])), 1), '| violadores inicio en apéndice', int((np.linalg.norm(D0_, axis=1)[nC:] > 0).sum()), 'en ciego', int((np.linalg.norm(D0_, axis=1)[:nC] > 0).sum()))
        fo = np.nonzero(dn < 0.5)[0]; cen = V0[F[fo]].mean(1)
        print('PLIEGUES caras', len(fo), 'en cecum/apéndice', int((F[fo][:, 0] < nC).sum()), '/', int((F[fo][:, 0] >= nC).sum()), 'bbox', np.round(cen.min(0), 3), np.round(cen.max(0), 3), 'área media mm2', round(float(np.linalg.norm(np.cross(V0[F[fo,1]]-V0[F[fo,0]], V0[F[fo,2]]-V0[F[fo,0]]),axis=1).mean()/2e-6),2), 'área media todas', round(float(np.linalg.norm(np.cross(V0[F[:,1]]-V0[F[:,0]], V0[F[:,2]]-V0[F[:,0]]),axis=1).mean()/2e-6),2))
        print('PLIEGUES desplazamiento medio de sus vértices', round(float(d_mm[F[fo].ravel()].mean()),1), 'esquema por cuartiles de d', np.round(np.percentile(d_mm,[25,50,75,90]),1))
    INF[nom] = {'apendice_recorte': apInf, 'apendice_desplazamiento_rigido_mm': np.round(dA * 1000, 1).tolist(), 'vertices': len(V0), 'penetracion_antes_mm': antes, 'contactos_antes': n0, 'contactos_despues': nf, 'penetracion_despues_mm': {k: round(v * 1000, 2) for k, v in pf.items()},
                'vertices_movidos': int((d_mm > 0.01).sum()), 'desplazamiento_max_mm': round(float(d_mm.max()), 2), 'desplazamiento_medio_de_los_movidos_mm': round(float(d_mm[d_mm > 0.01].mean()), 2) if (d_mm > .01).any() else 0,
                'caras_giradas_mas_de_60_grados': int((dn < 0.5).sum()), 'cara_peor_cos': round(float(dn.min()), 3), 'arista_ratio_min_max': [round(float(r.min()), 2), round(float(r.max()), 2)],
                'desplazamiento_en_el_extremo_del_ileon_mm': round(float(d_mm[dent < 0.008].max()) if (dent < 0.008).any() else 0, 3), 'desplazamiento_en_la_base_del_apendice_mm': round(float(d_mm[dbase < 0.004].max()) if (dbase < 0.004).any() else 0, 3)}
    out = {k: {'pos': v[0].ravel().tolist(), 'idx': v[1].ravel().tolist()} for k, v in S.items()}
    # el extremo del íleon (n3498) acompaña a la pared del ciego que lo rodea (media del desplazamiento a menos de 15 mm de la entrada) y el movimiento se apaga hacia atrás a lo largo del
    # delgado (completo a 20 mm, nulo a 70 mm)
    Vn0, Fn0 = S['n3498']; gI = liso(0.07 - np.linalg.norm(Vn0 - ENT, axis=1), 0, 0.05)
    E = np.nonzero(dent[:nC] < 0.015)[0]; dE = (Vf - V0)[E].mean(0) if len(E) else np.zeros(3)
    Vn = Vn0 + dE * gI[:, None]
    ia = nC + int(np.argmin(Va0[:, 0]))      # extremo proximal del apéndice (el de menor x)
    INF[nom]['apendice_extremo_proximal_a_la_entrada_mm'] = [round(float(np.linalg.norm(V0[ia] - ENT) * 1000), 1), round(float(np.linalg.norm(Vf[ia] - (ENT + dE)) * 1000), 1)]
    INF[nom]['desplazamiento_del_extremo_del_ileon_mm'] = np.round(dE * 1000, 1).tolist(); INF[nom]['entrada_nueva'] = np.round(ENT + dE, 5).tolist(); INF[nom]['vertices_del_delgado_movidos'] = int((gI > 0).sum())
    out['n3498'] = {'pos': Vn.ravel().tolist(), 'idx': Fn0.ravel().tolist()}
    out['n3504'] = {'pos': Vf[:nC].ravel().tolist(), 'idx': Fc0.ravel().tolist()}
    out['n3499'] = {'pos': apTr[0].ravel().tolist(), 'idx': apTr[1].ravel().tolist()}
    gq = []
    for i in range(nC):      # hueco posterior: vértices cuyo vecino más cercano está por detrás y a menos de 12 mm
        p_ = Vf[i]; bb = None
        for k, t in TRB.items():
            co, no, _k, d = t.find_nearest(Vector(p_))
            if d < 0.012 and (bb is None or d < bb[0]): bb = (d, np.array(co), t)
        if bb is not None and ((bb[1] - p_) / max(bb[0], 1e-9)) @ UB >= 0.3 and not dentro(bb[2], p_): gq.append(bb[0])
    gq = np.array(gq) * 1000
    INF[nom]['hueco_posterior_mm'] = {'vertices_por_detras_a_menos_de_12mm': len(gq), 'a_0_2_mm': int((gq <= 2).sum()), 'entre_2_y_5': int(((gq > 2) & (gq <= 5)).sum()), 'mas_de_5': int((gq > 5).sum()), 'min': round(float(gq.min()), 2) if len(gq) else None, 'mediana': round(float(np.median(gq)), 2) if len(gq) else None}
    if not os.environ.get('B71_PRUEBA'): json.dump(out, open(os.path.join(W, nom + '_roces.json'), 'w'))      # B71_PRUEBA=1: probar parámetros sin escribir
    print(nom, json.dumps(INF[nom], ensure_ascii=False))
if not os.environ.get('B71_PRUEBA'): json.dump(INF, open(SAL, 'w'), indent=1, ensure_ascii=False)
print('B71R_OK')
