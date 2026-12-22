#!/usr/bin/env python3
"""B12.1 · Corazón: cuerdas tendinosas, válvulas sigmoideas y sistema de conducción, sobre el corazón del atlas (HuBMAP HRA). Sin primitivas.

Uso (desde la raíz del repositorio; con Blender, que escribe data/corazon.glb y data/corazon.json):
  "X:/software/Blender 5.2/blender.exe" -b -P tools/neuro/corazon.py -- data
Solo cálculo (sin Blender, para comprobar las medidas):  python tools/neuro/corazon.py --calculo

Entrada: tools/neuro/corazon_ref.json (la reduce tools/neuro/corazon_ref.py del volcado de la app: tools/neuro/volcar_corazon.js).
Todo se dibuja en coordenadas del atlas (metros; x derecha del paciente negativa, y arriba, z hacia delante), a escala real salvo el calibre de las cuerdas y de las fibras
(ligeramente mayor, para verse). Método:
  · Se ajusta al ventrículo izquierdo un mapa polar (eje de la base a la punta, ángulo φ con φ=0 hacia el tabique, altura t) con la superficie interna y la externa; los trazados que van
    pegados al endocardio (ramas, fibras de Purkinje) se calculan sobre ese mapa y se sacan 0,6 mm hacia la cavidad. La cara derecha del tabique es la cara externa del mapa.
  · Cuerdas tendinosas: del vértice de cada músculo papilar del atlas a las valvas (puntos del borde libre y de la cara ventricular, muestreados con separación mínima), como hilos ramificados
    (tronco, rama, ramita), con calibre decreciente y ondulación. Una pieza por músculo papilar (para poder «romper» una en la clínica).
  · Válvulas aórtica y pulmonar: tres valvas finas con lúnula, nódulo y seno de Valsalva, en tres estados con la misma malla (cerrada, abierta y estenótica, rígida y engrosada). Sustituyen a los
    bloques cerrados del atlas, que no se pueden animar.
  · Sistema de conducción: nodo sinusal (media luna en la unión de la cava superior con la aurícula derecha y la cresta terminal), nodo auriculoventricular (cerca del seno coronario y de la valva septal),
    haz de His por el tabique membranoso, rama derecha (por el tabique y la trabécula septomarginal hasta la base del músculo papilar anterior), rama izquierda en tres fascículos y plexo de Purkinje subendocárdico.
Semilla fija. Prefijos: ch_ cuerdas · vs_ válvulas sigmoideas · cd_ conducción · tm_ trabécula septomarginal."""
import json, math, os, sys, importlib.util
import numpy as np
try:
    import bpy
except ImportError:
    bpy = None

AQUI = os.path.dirname(os.path.abspath(__file__))
def _carga(nom, f):
    sp = importlib.util.spec_from_file_location(nom, os.path.join(AQUI, f)); m = importlib.util.module_from_spec(sp); sp.loader.exec_module(m); return m
if bpy is None:
    import types; bpy = types.SimpleNamespace(); sys.modules['bpy'] = bpy
NE = _carga('neurona_ayudas', 'neurona.py')
nrm, smooth_path, frames, Malla, tubo, ruido, cuerpo = NE.nrm, NE.smooth_path, NE.frames, NE.Malla, NE.tubo, NE.ruido, NE.cuerpo
R = json.load(open(os.path.join(AQUI, 'corazon_ref.json')))
rng = np.random.default_rng(1217)
def A(k, s='p'): return np.array(R[k][s], float)
def ss(a, b, x):
    t = np.clip((np.asarray(x, float) - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def mm(x): return x / 1000.0

# ───────────────────────── marcos de referencia ─────────────────────────
LV, LVn = A('n2079'), A('n2079', 'n'); RV, RVn = A('n2076'), A('n2076', 'n'); RA, RAn = A('n2072'), A('n2072', 'n')
Cm = A('xMVa').mean(0); Ct = A('xTVa').mean(0)
apex = LV[np.argmax(np.linalg.norm(LV - Cm, axis=1))]
AX = apex - Cm; LL = float(np.linalg.norm(AX)); AX = AX / LL
rvc = RV.mean(0); ctr = Cm + AX * np.clip((rvc - Cm) @ AX, 0, LL); _d = rvc - ctr; _d -= AX * (_d @ AX)
U = nrm(_d); W = np.cross(AX, U)          # φ=0 hacia el ventrículo derecho (tabique); φ>0 hacia la pared posterior (W)
def lvcoords(P):
    h = (P - Cm) @ AX; r = P - Cm - np.outer(h, AX); return h / LL, np.arctan2(r @ W, r @ U), np.linalg.norm(r, axis=1)
NT, NP, T0, T1 = 50, 72, -0.15, 1.02
def _mapa():
    t, ph, rho = lvcoords(LV); rad = (LV - Cm) - np.outer((LV - Cm) @ AX, AX); rad = rad / np.maximum(np.linalg.norm(rad, axis=1, keepdims=True), 1e-9)
    cara = np.einsum('ij,ij->i', LVn, rad)
    it = np.clip(((t - T0) / (T1 - T0) * NT).astype(int), 0, NT - 1); ip = np.clip(((ph + math.pi) / (2 * math.pi) * NP).astype(int), 0, NP - 1)
    Mi = np.full((NT, NP), np.nan); Mo = np.full((NT, NP), np.nan)
    for k in range(len(LV)):
        if cara[k] < -0.2 and (np.isnan(Mi[it[k], ip[k]]) or rho[k] < Mi[it[k], ip[k]]): Mi[it[k], ip[k]] = rho[k]
        if cara[k] > 0.2 and (np.isnan(Mo[it[k], ip[k]]) or rho[k] > Mo[it[k], ip[k]]): Mo[it[k], ip[k]] = rho[k]
    for M in (Mi, Mo):
        for _ in range(60):
            nan = np.isnan(M)
            if not nan.any(): break
            Q = np.stack([np.roll(M, 1, 0), np.roll(M, -1, 0), np.roll(M, 1, 1), np.roll(M, -1, 1)]); Q[0, 0, :] = np.nan; Q[1, -1, :] = np.nan
            c = np.nanmean(Q, axis=0) if np.isfinite(Q).any() else None
            with np.errstate(all='ignore'): c = np.nanmean(Q, axis=0)
            M[nan] = c[nan]
        M[np.isnan(M)] = np.nanmean(M)
    return Mi, Mo
MI, MO = _mapa()
def _interp(M, t, ph):
    x = (np.clip(t, T0, T1 - 1e-6) - T0) / (T1 - T0) * NT - .5; y = (ph + math.pi) / (2 * math.pi) * NP - .5
    i0 = int(math.floor(x)); j0 = int(math.floor(y)); fx = x - i0; fy = y - j0; i0c = min(max(i0, 0), NT - 1); i1c = min(max(i0 + 1, 0), NT - 1)
    a = M[i0c, j0 % NP] * (1 - fy) + M[i0c, (j0 + 1) % NP] * fy; b = M[i1c, j0 % NP] * (1 - fy) + M[i1c, (j0 + 1) % NP] * fy
    return a * (1 - fx) + b * fx
def lv(t, ph, off=mm(.6), cara='in'):
    """Punto de la superficie interna (cara='in') o externa (cara='out', lado derecho del tabique) del VI; off hacia la cavidad (in) o hacia el VD (out)."""
    rho = _interp(MI, t, ph) - off if cara == 'in' else _interp(MO, t, ph) + off
    return Cm + AX * (t * LL) + (math.cos(ph) * U + math.sin(ph) * W) * rho
def deg(a): return math.radians(a)

# ───────────────────────── piezas del atlas: valvas, papilares ─────────────────────────
VAL = {'mit': A('xMVa'), 'tri': A('xTVa')}
EJE = {'mit': nrm(LV.mean(0) - A('n2077').mean(0)), 'tri': nrm(RV.mean(0) - RA.mean(0))}
PAP = {'mit': {'ant': A('xLVpa'), 'post': A('n2078')}, 'tri': {'ant': A('n2074'), 'inf': A('n2073'), 'sep': A('n2075')}}
def punta_base(P, C, ax):
    d = (P - C) @ ax; ip = np.argsort(d)[:max(3, len(P) // 12)]; ib = np.argmax(d)
    tip = P[ip].mean(0); return tip, P[ib], P[ip]
def muestreo(P, sep):
    """Muestreo por el punto más lejano con separación mínima sep."""
    sel = [0]; dmin = np.linalg.norm(P - P[0], axis=1)
    while True:
        k = int(np.argmax(dmin))
        if dmin[k] < sep: break
        sel.append(k); dmin = np.minimum(dmin, np.linalg.norm(P - P[k], axis=1))
    return P[sel]
VERIF = {}

# ───────────────────────── cuerdas tendinosas ─────────────────────────
def pata_cuerda(m, a, b, ra, rb, onda=mm(1.1), n=9, ph=0.0):
    a = np.asarray(a); b = np.asarray(b); v = b - a; L = np.linalg.norm(v)
    t1 = nrm(np.cross(v, [0, 1., .3])); t2 = nrm(np.cross(v, t1)); s = np.linspace(0, 1, n)
    ctrl = [a + v * q + (t1 * math.sin(ph + 3 * q) + t2 * math.cos(1.7 * ph + 2 * q)) * onda * math.sin(math.pi * q) * (1 if 0 < q < 1 else 0) for q in (0, .33, .66, 1)]
    P = smooth_path(ctrl, n); tubo(m, P, np.linspace(ra, rb, n), ring=6, cap0=False, cap1=False)
    return P
SEL_F = {'mit': .86, 'tri': .80}   # fracción de la altura de la válvula desde la que se aceptan inserciones (borde libre y cara ventricular próxima; el resto queda tapado por la propia valva)
def cuerdas(clave, nombre_papilar):
    """Una pieza por músculo papilar. Devuelve {papilar: Malla} y las medidas de unión."""
    P = VAL[clave]; ax = EJE[clave]; C = P.mean(0); d = (P - C) @ ax; sel = P[d > d.min() + SEL_F[clave] * (d.max() - d.min())]
    E = muestreo(sel, mm(3.0 if clave == "mit" else 3.4)); out = {}; ext = []; raices = []
    info = {k: punta_base(V, C, ax) for k, V in PAP[clave].items()}
    cercano = np.array([[np.linalg.norm(e - info[k][0]) for k in info] for e in E]); asg = cercano.argmin(1); claves = list(info)
    for gi, k in enumerate(claves):
        tip, base, cab = info[k]; Eg = E[asg == gi]
        if len(Eg) == 0: continue
        r = Eg - C; r = r - np.outer(r @ ax, ax); u0 = nrm(r.mean(0)); ang = np.arctan2(r @ nrm(np.cross(ax, u0)), r @ u0); Eg = Eg[np.argsort(ang)]
        m = Malla(); grupos = [Eg[i:i + 4] for i in range(0, len(Eg), 4)]
        if len(grupos) > 1 and len(grupos[-1]) == 1: grupos[-2] = np.vstack([grupos[-2], grupos[-1]]); grupos.pop()
        for gj, G in enumerate(grupos):
            head = cab[np.argmin(np.linalg.norm(cab - G.mean(0), axis=1))]; raices.append(head)
            Cc = G.mean(0); J1 = head + .55 * (Cc - head); pata_cuerda(m, head, J1, mm(.62), mm(.46), ph=gj + gi)
            subs = [G[i:i + 2] for i in range(0, len(G), 2)]
            for gk, S in enumerate(subs):
                if len(S) == 1: pata_cuerda(m, J1, S[0], mm(.40), mm(.2), mm(.7), ph=gk + 2); ext.append(S[0]); continue
                J2 = J1 + .62 * (S.mean(0) - J1); pata_cuerda(m, J1, J2, mm(.42), mm(.30), mm(.8), ph=gk)
                for e in S: pata_cuerda(m, J2, e, mm(.30), mm(.17), mm(.6), n=7, ph=gk + 5); ext.append(e)
        out[k] = m
    ext = np.array(ext); dv = np.min(np.linalg.norm(ext[:, None] - P[None], axis=2), axis=1)
    rr = np.array(raices); allp = np.vstack(list(PAP[clave].values())); dp = np.min(np.linalg.norm(rr[:, None] - allp[None], axis=2), axis=1)
    VERIF['cuerdas_' + clave] = dict(extremos_valva=len(ext), max_dist_valva_mm=round(float(dv.max()) * 1000, 2), raices_papilar=len(rr), max_dist_papilar_mm=round(float(dp.max()) * 1000, 2),
                                     cuerdas_por_papilar={k: int(np.sum(asg == i)) for i, k in enumerate(claves)})
    return out

# ───────────────────────── válvulas sigmoideas ─────────────────────────
SIG = {}
def sigmoidea(nombre, Vm, Ao, ra, rh, est_c=None):
    """Tres valvas (cerrada / abierta / estenótica). Eje del centro de la válvula del atlas hacia la arteria; devuelve la geometría y el marco."""
    C = Vm.mean(0); ax = nrm(Ao.mean(0) - C); u0 = nrm(np.cross(ax, [0, 0, 1.])); w0 = np.cross(ax, u0)
    # centro de la luz: media de los puntos de la válvula del atlas (bloque cerrado), proyectada sobre el plano
    return dict(C=C, ax=ax, u=u0, w=w0, R=ra, H=rh)
def valvas(F, estado, nu=22, nv=13, th0=0.0):
    """Superficie de tres valvas con grosor; la topología no depende del estado."""
    C, ax, u0, w0, Rr, H = F['C'], F['ax'], F['u'], F['w'], F['R'], F['H']
    zn, zc = -.40 * H, .52 * H           # nadir de la unión de la valva y cima de la comisura (desde C a lo largo del eje)
    VV = []; FF = []; base = 0
    for i in range(3):
        th_c = th0 + i * 2 * math.pi / 3; u = np.linspace(0, 1, nu); v = np.linspace(0, 1, nv)
        th = th_c - math.pi / 3 + u * 2 * math.pi / 3
        dirr = lambda t_: math.cos(t_) * u0 + math.sin(t_) * w0
        za = zn + (zc - zn) * (1 - np.sin(math.pi * u) ** 1.35)
        Aa = np.array([C + dirr(t) * Rr + ax * z for t, z in zip(th, za)])
        com0 = C + dirr(th[0]) * Rr + ax * zc; com1 = C + dirr(th[-1]) * Rr + ax * zc; cen = C + ax * (zc - .18 * H)
        Fc = np.array([(1 - 2 * q) * 0 + (com0 + (cen - com0) * (q / .5) if q <= .5 else cen + (com1 - cen) * ((q - .5) / .5)) for q in u])
        Fo = np.array([C + dirr(t) * Rr * (0.90 - .06 * math.sin(math.pi * q)) + ax * (zc + .06 * H) for t, q in zip(th, u)])
        if estado == 'cerrada': Fe = Fc; sag, rig, th_k, bump = .32, 0., 1., 0.
        elif estado == 'abierta': Fe = Fo; sag, rig, th_k, bump = -.0, 0., 1., 0.
        else: Fe = Fc + .24 * (Fo - Fc); sag, rig, th_k, bump = .10, 1., 2.3, 1.
        S = np.zeros((nu, nv, 3)); Nn = np.zeros((nu, nv, 3))
        for a_ in range(nu):
            for b_ in range(nv):
                q = v[b_]; qq = ss(0, 1, q) * .65 + q * .35; P = Aa[a_] * (1 - qq) + Fe[a_] * qq
                rad = nrm((P - C) - ax * ((P - C) @ ax)); bel = math.sin(math.pi * q) * math.sin(math.pi * u[a_]) ** .75
                P = P - ax * (sag * Rr * bel) + rad * ((.22 if estado == 'abierta' else .10) * Rr * bel * (1 if estado != 'estenosis' else .3))
                if bump:
                    P = P + ax * mm(.9) * ruido(np.array([P * 220]), 3, 1.0, 5 + i)[0] * bel
                S[a_, b_] = P
        dU = np.gradient(S, axis=0); dV = np.gradient(S, axis=1); N = np.cross(dU, dV); N = N / np.maximum(np.linalg.norm(N, axis=2, keepdims=True), 1e-12)
        if np.dot(N[nu // 2, nv // 2], (C - S[nu // 2, nv // 2])) < 0: N = -N       # la normal mira hacia la luz
        uu = u[:, None]; vv = v[None, :]
        th_ = (mm(.55) + mm(.35) * ss(.86, 1, vv) + mm(1.1) * np.exp(-((uu - .5) / .07) ** 2) * ss(.78, 1, vv)) * th_k * np.ones((nu, nv))
        top = S + N * th_[..., None] / 2; bot = S - N * th_[..., None] / 2
        VV += [top.reshape(-1, 3), bot.reshape(-1, 3)]; o = base; no = nu * nv; idx = lambda a, b, k: o + k * no + a * nv + b
        for a in range(nu - 1):
            for b in range(nv - 1):
                FF += [(idx(a, b, 0), idx(a + 1, b, 0), idx(a + 1, b + 1, 0)), (idx(a, b, 0), idx(a + 1, b + 1, 0), idx(a, b + 1, 0)),
                       (idx(a, b, 1), idx(a + 1, b + 1, 1), idx(a + 1, b, 1)), (idx(a, b, 1), idx(a, b + 1, 1), idx(a + 1, b + 1, 1))]
        ring = [(a, 0) for a in range(nu)] + [(nu - 1, b) for b in range(1, nv)] + [(a, nv - 1) for a in range(nu - 2, -1, -1)] + [(0, b) for b in range(nv - 2, 0, -1)]
        for k in range(len(ring)):
            (a1, b1), (a2, b2) = ring[k], ring[(k + 1) % len(ring)]
            FF += [(idx(a1, b1, 0), idx(a1, b1, 1), idx(a2, b2, 1)), (idx(a1, b1, 0), idx(a2, b2, 1), idx(a2, b2, 0))]
        base += 2 * no
    return np.vstack(VV), FF

# ───────────────────────── sistema de conducción ─────────────────────────
class MallaS(Malla):
    """Malla con un escalar por vértice (S): en His, ramas y Purkinje, la distancia recorrida desde el origen del haz de His (m); en los nodos, el parámetro 0-1 a lo largo de la pieza."""
    def __init__(self): super().__init__(); self.S = []
def cinta(m, ctrl, rad, ring=7, n=None, rug=.0, ph=0.0, d0=0.0, esc=1.0):
    ctrl = np.asarray(ctrl); n = n or max(8, int(len(ctrl) * 6)); P = smooth_path(ctrl, n); r = np.interp(np.linspace(0, 1, n), np.linspace(0, 1, len(rad)), rad)
    n0 = m.n(); tubo(m, P, r, ring=ring, rug=rug, ph=ph)
    if hasattr(m, 'S'):
        D = d0 + np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))] * esc
        m.S.extend(list(np.repeat(D, ring)) + [D[0], D[-1]])
        assert len(m.S) == m.n(), (len(m.S), m.n())
    return P
RA_N = RAn
def en_aurícula(p, off=mm(.8)):
    k = int(np.argmin(np.linalg.norm(RA - p, axis=1))); return RA[k] - RAn[k] * off, RAn[k]
def purkinje(m, semillas, region, pasos=13, paso=mm(2.2), prob=.30, maxr=170, rad0=mm(.34), cara='in', rho0=mm(19), VEL=1.0):
    """Red subendocárdica: ramas que avanzan por la superficie interna (metros sobre la superficie: a=t·L, b=φ·ρ). Cada semilla: (t, φ, ángulo, distancia recorrida desde el haz de His)."""
    cola = [(t, ph, ang, rad0, 0, d0) for (t, ph, ang, d0) in semillas]; nr = 0; sal = []
    while cola and nr < maxr:
        t, ph, ang, r, k, d = cola.pop(0); pts = [lv(t, ph, off=mm(.6) if cara == 'in' else mm(.5), cara=cara)]; rr = [r]; ds = [d]
        for s_ in range(pasos):
            ang += rng.normal(0, .22); t += math.cos(ang) * paso / LL; ph += math.sin(ang) * paso / rho0
            t = min(max(t, region[0]), region[1]); pts.append(lv(t, ph, off=mm(.6) if cara == 'in' else mm(.5), cara=cara)); rr.append(max(r * (1 - .02 * s_), mm(.14)))
            ds.append(ds[-1] + float(np.linalg.norm(pts[-1] - pts[-2])))
            if t >= region[1] - .004 or t <= region[0] + .004: break
            if rng.random() < prob and k < 3 and len(cola) < 80:
                cola.append((t, ph, ang + rng.choice([-1, 1]) * rng.uniform(.5, 1.0), r * .78, k + 1, ds[-1]))
        if len(pts) > 3: cinta(m, pts, rr, ring=5, n=len(pts) * 2, d0=d); nr += 1; sal.append(pts)
    return nr
def acum(P):
    P = np.asarray(P); return np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]
def construye_conduccion(PZ):
    # tabique: punto de bifurcación en la cara izquierda, bajo la válvula aórtica
    tb, pb = .085, deg(-12)
    B = lv(tb, pb, off=mm(.5)); Bs = lv(tb, pb, off=-mm(2.2)); Br = lv(tb, pb, off=0.0, cara='out')
    Pt = VAL['tri']; dt = (Pt - Ct) @ EJE['tri']; anillo = Pt[dt < dt.min() + mm(3)]; Tm = anillo[np.argmin(np.linalg.norm(anillo - B, axis=1))]
    avn_t = Tm - EJE['tri'] * mm(3.5)
    c_avn, n_avn = en_aurícula(avn_t, mm(1.0))
    # nodo AV: elipsoide aplanado pegado a la pared auricular del tabique (S = 0-1 a lo largo de su eje largo, del lado auricular al del haz)
    m = MallaS(); ex = nrm(np.cross(n_avn, [0, 1., 0])); ey = np.cross(n_avn, ex); rot = np.stack([ex, ey, n_avn], 1)
    ejel = nrm(Tm - c_avn); n0 = 0
    cuerpo(m, c_avn, mm(2.1), esc=(1.5, 1.0, .62), nu=26, nv=18, rug=.06, semilla=3, rot=rot)
    Vn = m.arr(); sp = (Vn - c_avn) @ ejel; sp = (sp - sp.min()) / (sp.max() - sp.min()); m.S = list(sp); PZ['cd_nodo_av'] = m
    VERIF['nodo_av'] = dict(c=[round(float(x), 4) for x in c_avn], dist_anillo_tricuspide_mm=round(float(np.linalg.norm(c_avn - Tm)) * 1000, 1))
    # haz de His: del nodo al tabique membranoso y a la cresta del tabique muscular (D = 0 en su origen)
    Hm = Tm + (B - Tm) * .35 - EJE['tri'] * mm(1.0)
    m = MallaS(); ctrl = [c_avn + nrm(Tm - c_avn) * mm(1.5), Tm, Hm, Bs + (B - Bs) * .3]; Ph = cinta(m, ctrl, [mm(1.05), mm(1.2), mm(1.15), mm(1.0)], ring=9, n=26, rug=.05, d0=0.0); PZ['cd_haz_his'] = m
    Lh = float(acum(Ph)[-1]); VERIF['haz_his'] = dict(largo_mm=round(Lh * 1000, 1))
    # rama izquierda: tres fascículos sobre el endocardio izquierdo
    FA = {}
    def fasc(nom, pts_tp, rad):
        pts = [lv(t, ph) for t, ph in pts_tp]; mm_ = MallaS(); P = cinta(mm_, [B] + pts, rad, ring=7, n=34, rug=.04, d0=Lh); PZ[nom] = mm_
        c = acum(P); FA[nom] = (P, c); return pts_tp
    fs = fasc('cd_rama_izq_sep', [(.15, deg(-4)), (.32, deg(2)), (.52, deg(8)), (.72, deg(14))], [mm(1.0), mm(.85), mm(.7), mm(.55), mm(.45)])
    fa = fasc('cd_rama_izq_ant', [(.16, deg(-30)), (.25, deg(-62)), (.34, deg(-96)), (.40, deg(-112))], [mm(1.0), mm(.85), mm(.7), mm(.6), mm(.45)])
    fp = fasc('cd_rama_izq_post', [(.16, deg(16)), (.26, deg(52)), (.34, deg(96)), (.40, deg(138))], [mm(1.0), mm(.85), mm(.7), mm(.6), mm(.45)])
    def dist_en(nom, pt):
        P, c = FA[nom]; k = int(np.argmin(np.linalg.norm(P - pt, axis=1))); return Lh + float(c[k])
    m = MallaS(); sem = []
    for nom, pts_tp, ang0 in (('cd_rama_izq_sep', [(.52, deg(8)), (.62, deg(10)), (.72, deg(14))], 0.0), ('cd_rama_izq_ant', [(.28, deg(-80)), (.34, deg(-96)), (.40, deg(-112))], 0.45),
                              ('cd_rama_izq_post', [(.28, deg(70)), (.34, deg(96)), (.40, deg(138))], -0.45)):
        for t_, ph_ in pts_tp:
            d0 = dist_en(nom, lv(t_, ph_))
            for sg in (-1, 1): sem.append((t_, ph_, ang0 + sg * .9 + rng.normal(0, .2), d0))
            sem.append((t_, ph_, ang0 + rng.normal(0, .25), d0))
    n_pl = purkinje(m, sem, (.12, .97)); PZ['cd_purkinje_izq'] = m; VERIF['purkinje_izq'] = dict(ramas=n_pl)
    # rama derecha: cara derecha del tabique, trabécula septomarginal y base del papilar anterior del VD
    pa_tip, pa_base, _ = punta_base(PAP['tri']['ant'], Ct, EJE['tri'])
    S1 = lv(.46, deg(6), off=mm(.5), cara='out'); S0 = lv(.30, deg(2), off=mm(.5), cara='out')
    m = MallaS(); rr = [mm(1.0), mm(.9), mm(.8), mm(.7), mm(.65), mm(.5)]
    ctrl = [Br, lv(.2, deg(-4), off=mm(.5), cara='out'), S0, S1, S1 + (pa_base - S1) * .5 + np.array([0, -mm(1.5), 0]), pa_base + (pa_tip - pa_base) * .12]
    Prd = cinta(m, ctrl, rr, ring=7, n=44, rug=.04, d0=Lh); PZ['cd_rama_der'] = m; crd = acum(Prd)
    m = Malla(); ctrl = [S1 - U * mm(1.5), S1 + (pa_base - S1) * .35 + np.array([0, mm(1), 0]), S1 + (pa_base - S1) * .7, pa_base - nrm(pa_base - S1) * mm(1.5)]
    cinta(m, ctrl, [mm(3.4), mm(2.5), mm(2.2), mm(3.0)], ring=11, n=22, rug=.12); PZ['tm_trabecula'] = m
    VERIF['rama_der'] = dict(distancia_base_papilar_mm=round(float(np.linalg.norm(Prd[-1] - pa_base)) * 1000, 1), largo_mm=round(float(crd[-1]) * 1000, 1))
    # Purkinje derecho: sobre la cara derecha del tabique, desde la rama derecha (a la altura de S0 y S1)
    m = MallaS(); d_s1 = Lh + float(crd[int(np.argmin(np.linalg.norm(Prd - S1, axis=1)))]); d_s0 = Lh + float(crd[int(np.argmin(np.linalg.norm(Prd - S0, axis=1)))])
    sem = [(.46, deg(8), a, d_s1) for a in (0.2, .8, -.5)] + [(.30, deg(4), a, d_s0) for a in (.3, -.4)]
    n_pr = purkinje(m, sem, (.15, .96), pasos=11, maxr=45, rad0=mm(.34), cara='out', rho0=mm(24)); PZ['cd_purkinje_der'] = m; VERIF['purkinje_der'] = dict(ramas=n_pr)
    # nodo sinusal: media luna en la unión de la cava superior con la aurícula derecha, a lo largo de la cresta terminal (S = 0-1 a lo largo de la pieza)
    Sv = A('n2503'); P0 = Sv[np.argsort(Sv[:, 1])[:12]].mean(0)
    t0 = P0 + np.array([-mm(7), mm(1), mm(5)]); q0, nq = en_aurícula(t0, mm(1.1)); m = MallaS()
    ctrl = [q0 + np.array([mm(1), mm(5), mm(-1)])]
    for k in range(1, 5):
        p, _ = en_aurícula(q0 - np.array([0, mm(3.6) * k, 0]) + np.array([mm(.6) * k, 0, 0]), mm(1.1)); ctrl.append(p)
    ctrl[0], _ = en_aurícula(ctrl[0], mm(1.1)); Ps = cinta(m, ctrl, [mm(1.0), mm(2.1), mm(2.0), mm(1.4), mm(.7)], ring=10, n=30, rug=.10, ph=2)
    sv = np.array(m.S); m.S = list(sv / sv.max()); PZ['cd_nodo_sinusal'] = m
    VERIF['nodo_sinusal'] = dict(c=[round(float(x), 4) for x in Ps[len(Ps) // 2]], largo_mm=round(float(acum(Ps)[-1]) * 1000, 1))
    VERIF['anclas'] = dict(sa=[round(float(x), 4) for x in Ps[len(Ps) // 2]], av=[round(float(x), 4) for x in c_avn], his=[round(float(x), 4) for x in Ph[len(Ph) // 2]],
                           bif=[round(float(x), 4) for x in B], rama_der=[round(float(x), 4) for x in S0], rama_izq_ant=[round(float(x), 4) for x in FA['cd_rama_izq_ant'][0][-1]],
                           rama_izq_post=[round(float(x), 4) for x in FA['cd_rama_izq_post'][0][-1]], rama_izq_sep=[round(float(x), 4) for x in FA['cd_rama_izq_sep'][0][len(FA['cd_rama_izq_sep'][0]) // 2]],
                           trabecula=[round(float(x), 4) for x in (S1 + pa_base) / 2], purkinje_izq=[round(float(x), 4) for x in lv(.8, deg(60))], purkinje_der=[round(float(x), 4) for x in lv(.5, deg(8), off=mm(.5), cara='out')],
                           tri_c=[round(float(x), 4) for x in Ct], mit_c=[round(float(x), 4) for x in Cm])
    return dict(B=B, Tm=Tm, c_avn=c_avn)

# ───────────────────────── conjunto ─────────────────────────
NOMBRES = {
    'ch_mit_ant': ('Cuerdas del papilar anterior del VI (mitral)', 'Chordae from the anterior papillary muscle of the LV (mitral)'),
    'ch_mit_post': ('Cuerdas del papilar posterior del VI (mitral)', 'Chordae from the posterior papillary muscle of the LV (mitral)'),
    'ch_tri_ant': ('Cuerdas del papilar anterior del VD (tricúspide)', 'Chordae from the anterior papillary muscle of the RV (tricuspid)'),
    'ch_tri_inf': ('Cuerdas del papilar posterior del VD (tricúspide)', 'Chordae from the posterior papillary muscle of the RV (tricuspid)'),
    'ch_tri_sep': ('Cuerdas del papilar septal del VD (tricúspide)', 'Chordae from the septal papillary muscle of the RV (tricuspid)'),
    'cd_nodo_sinusal': ('Nodo sinusal', 'Sinoatrial node'), 'cd_nodo_av': ('Nodo auriculoventricular', 'Atrioventricular node'), 'cd_haz_his': ('Haz de His', 'Bundle of His'),
    'cd_rama_der': ('Rama derecha', 'Right bundle branch'), 'cd_rama_izq_sep': ('Rama izquierda: fascículo septal', 'Left bundle branch: septal fascicle'),
    'cd_rama_izq_ant': ('Rama izquierda: fascículo anterior', 'Left bundle branch: anterior fascicle'), 'cd_rama_izq_post': ('Rama izquierda: fascículo posterior', 'Left bundle branch: posterior fascicle'),
    'cd_purkinje_izq': ('Fibras de Purkinje (VI)', 'Purkinje fibres (LV)'), 'cd_purkinje_der': ('Fibras de Purkinje (VD)', 'Purkinje fibres (RV)'), 'tm_trabecula': ('Trabécula septomarginal', 'Septomarginal trabecula'),
    'vs_ao': ('Válvula aórtica (cerrada, abierta y estenótica)', 'Aortic valve (closed, open and stenotic)'), 'vs_pu': ('Válvula pulmonar (cerrada y abierta)', 'Pulmonary valve (closed and open)')}
def construye():
    PZ = {}
    for clave in ('mit', 'tri'):
        for k, m in cuerdas(clave, None).items(): PZ['ch_%s_%s' % (clave, k)] = m
    # válvulas sigmoideas: el eje va del centro del bloque del atlas hacia el vaso; radio y altura del vaso
    for nom, Vm, Ao, ra, rh, ids in (('ao', A('n2068'), A('n2202'), mm(12.6), mm(23), ('cerrada', 'abierta', 'estenosis')), ('pu', A('n2069'), A('n2081'), mm(13.2), mm(22), ('cerrada', 'abierta'))):
        F = sigmoidea(nom, Vm, Ao, ra, rh); SIG[nom] = F; m = Malla(); mor = {}
        for est in ids:
            V, FF = valvas(F, est, th0=(.35 if nom == 'ao' else .7))
            if est == 'cerrada': m.add(V, FF)
            else: mor[est] = V
        m.morph = mor; PZ['vs_' + nom] = m
    cd = construye_conduccion(PZ)
    VERIF['sigmoideas'] = {k: dict(C=[round(float(x), 4) for x in F['C']], eje=[round(float(x), 3) for x in F['ax']], R=F['R']) for k, F in SIG.items()}
    return PZ

def conv(V, piv=(0, 0, 0)):
    V = np.asarray(V, float) - np.asarray(piv, float); return [(float(p[0]), float(-p[2]), float(p[1])) for p in V]
def exporta(PZ, sal):
    bpy.ops.wm.read_factory_settings(use_empty=True); inf = {}
    for nombre, m in PZ.items():
        V = m.arr(); F = np.array(m.F, int)
        me = bpy.data.meshes.new(nombre); me.from_pydata(conv(V), [], [tuple(int(a) for a in f) for f in F]); me.update()
        if hasattr(m, 'S') and len(m.S) == len(V):
            ca = me.color_attributes.new(name='Col', type='FLOAT_COLOR', domain='POINT'); Sx = np.array(m.S) / 0.5
            ca.data.foreach_set('color', np.stack([Sx, np.zeros_like(Sx), np.zeros_like(Sx), np.ones_like(Sx)], 1).reshape(-1))
        ob = bpy.data.objects.new(nombre, me); bpy.context.collection.objects.link(ob)
        if getattr(m, 'morph', None):
            bpy.context.view_layer.objects.active = ob; ob.shape_key_add(name='Basis', from_mix=False)
            for k, Vk in m.morph.items():
                sk = ob.shape_key_add(name=k, from_mix=False); sk.data.foreach_set('co', np.array(conv(Vk), float).reshape(-1))
        es, en = NOMBRES.get(nombre, (nombre, nombre))
        inf[nombre] = dict(nv=int(len(V)), nt=int(len(F)), es=es, en=en, bb=[[round(float(x), 4) for x in V.min(0)], [round(float(x), 4) for x in V.max(0)]])
    os.makedirs(sal, exist_ok=True)
    bpy.ops.export_scene.gltf(filepath=os.path.join(sal, 'corazon.glb'), export_format='GLB', export_yup=True, export_apply=False, export_materials='NONE', export_normals=True, export_vertex_color='ACTIVE', export_active_vertex_color_when_no_material=True,
                              export_morph=True, export_morph_normal=False, export_draco_mesh_compression_enable=True, export_draco_mesh_compression_level=6, export_draco_position_quantization=14, export_draco_normal_quantization=8)
    with open(os.path.join(sal, 'corazon.json'), 'w', encoding='utf-8') as f:
        json.dump({'piezas': inf, 'verif': VERIF, 'nota': 'Generado por tools/neuro/corazon.py (sin primitivas). Coordenadas del atlas (m).'}, f, ensure_ascii=False, separators=(',', ':'))
    print('piezas', len(inf), 'vértices', sum(i['nv'] for i in inf.values()), 'triángulos', sum(i['nt'] for i in inf.values()))
    print(json.dumps(VERIF, ensure_ascii=False))

if __name__ == '__main__':
    PZ = construye()
    if '--calculo' in sys.argv:
        print(json.dumps(VERIF, ensure_ascii=False, indent=1)); print({k: (m.n(), len(m.F)) for k, m in PZ.items()})
    else:
        exporta(PZ, sys.argv[sys.argv.index('--') + 1] if '--' in sys.argv else 'data')
