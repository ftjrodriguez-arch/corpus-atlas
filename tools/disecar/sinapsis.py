# Mallas de «Disecar: sinapsis» (disecar/modelos/sinapsis.glb). ESQUEMA: formas orgánicas propias; ni los tamaños ni el número de piezas son los reales.
#   "X:/software/Blender 5.2/blender.exe" -b --factory-startup -P tools/disecar/sinapsis.py -- <carpeta de trabajo> [vista …]
# Sin vistas se rehacen todas (unos 4 min). Cada vista se guarda en <carpeta>/<vista>.npz y al final se escribe el GLB con las que haya.
# Unidad de trabajo u = 0,06 m en la escena. Arriba (+y) queda la parte presináptica; los cortes se abren por el plano z = 0.
import sys, os, math, time, json, numpy as np, bpy
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from sinapsis_util import *
A = sys.argv[sys.argv.index('--') + 1:]; TR = A[0]; VIS = A[1:]; RAIZ = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')); K = .06
bpy.ops.wm.read_factory_settings(use_empty=True); PZ = {}
def P(n, F, G, tris, suave=2): PZ[n] = malla(F, G, tris, suave); print('   ', n, len(PZ[n][1]), flush=True)
def cascara(F, th): return np.maximum(F, -(F + th))
mx = np.maximum; mn = np.minimum
# ── moldes de las piezas pequeñas (se repiten girados y con distinto tamaño) ──
def molde(f, r, h, tris, suave=1):
    G = Rejilla([-q for q in r], r, h); return malla(f(G.X, G.Y, G.Z).astype(f32), G, tris, suave)
def lobulos(n, R, r, alto, bajo, poro, y0=0.):
    """canal o receptor: n lóbulos alrededor de un poro, desde −bajo hasta alto"""
    def f(x, y, z):
        d = np.full(x.shape, 9., f32)
        for i in range(n):
            a = i * 2 * math.pi / n; c, s = math.cos(a), math.sin(a)
            d = sU(d, elip(x - c * R, y - alto * .52, z - s * R, r, alto * .52, r), .012); d = sU(d, cap(x, y, z, (c * R * .86, .01, s * R * .86, r * .82, c * R * .86, -bajo + r * .8, s * R * .86, r * .74)), .012)
        q = np.sqrt(x * x + z * z); d = mx(d, -(q - poro * (1 + .9 * np.clip((y - .3 * alto) / alto, 0, 1)))); return d + ru(x * 60, y * 60, z * 60, 5) * .0012
    return f
MO = {}
def M_(n):
    if n in MO: return MO[n]
    if n == 'ves': r = lambda x, y, z: (lambda d: mx(d, -(d + .017)))(np.sqrt(x * x + y * y + z * z) - .072 + ru(x * 32, y * 32, z * 32, 7) * .0022); m = molde(r, (.085,) * 3, .0062, 760)
    elif n == 'vesmac': m = molde(lambda x, y, z: np.sqrt(x * x + y * y + z * z) - .072 + ru(x * 32, y * 32, z * 32, 7) * .0025, (.085,) * 3, .012, 300)
    elif n == 'vesoval': r = lambda x, y, z: (lambda d: mx(d, -(d + .016)))(elip(x, y, z, .088, .05, .056) + ru(x * 28, y * 28, z * 28, 8) * .002); m = molde(r, (.1, .065, .07), .0062, 760)
    elif n == 'dcv': r = lambda x, y, z: mn((lambda d: mx(d, -(d + .014)))(np.sqrt(x * x + y * y + z * z) - .08), np.sqrt(x * x + y * y + z * z) - .045 + ru(x * 40, y * 40, z * 40, 7) * .006); m = molde(r, (.09,) * 3, .0062, 900)
    elif n == 'rec': m = molde(lobulos(5, .026, .0165, .058, .062, .0085), (.055, .075, .055), .0042, 1500)
    elif n == 'recG': # receptor inhibidor: también cinco lóbulos, más bajo y ancho
        m = molde(lobulos(5, .029, .0175, .046, .058, .0085), (.06, .07, .06), .0042, 1500)
    elif n == 'can': m = molde(lobulos(4, .024, .0175, .024, .058, .0065), (.052, .07, .052), .0042, 1200)
    elif n == 'tra':
        def f(x, y, z): d = sU(elip(x - .021, y, z, .02, .052, .03), elip(x + .021, y, z, .02, .052, .03), .008); return sX(d, -(elip(x, y - .05, z, .014, .035, .018)), .01) + ru(x * 60, y * 60, z * 60, 6) * .002
        m = molde(f, (.055, .065, .045), .0045, 800)
    elif n == 'cono': # proyección densa de la zona activa
        m = molde(lambda x, y, z: cap(x, y, z, (0, 0, 0, .024, 0, .055, 0, .008)) + ru(x * 55, y * 55, z * 55, 9) * .005, (.04, .075, .04), .0055, 220)
    elif n == 'ache': # enzima con tallo
        m = molde(lambda x, y, z: sU(sU(sU(elip(x - .02, y - .03, z, .02, .017, .018), elip(x + .02, y - .03, z, .02, .017, .018), .01), elip(x, y - .044, z + .012, .018, .016, .018), .01), cap(x, y, z, (0, 0, 0, .005, 0, .025, 0, .006)), .008), (.05, .07, .045), .0045, 360)
    elif n == 'boton': m = molde(lambda x, y, z: sU(elip(x, y - .75, z, .85, .62, .85), cap(x, y, z, (0, 1.2, 0, .3, .5, 2.6, .2, .2)), .5) + ru(x * 2, y * 2, z * 2, 2) * .05, (1.2, 3., 1.2), .11, 420)
    MO[n] = m; return m
REP = {}; MOL = {}
def varios(nombre, L):
    """piezas repetidas: si todas salen del mismo molde, en el GLB va el molde una vez y su lista de colocaciones en sinapsis_rep.json (las repite disecar/sinapsis.js)"""
    if all(len(q) == 3 for q in L) and len({q[2][0] for q in L}) == 1:
        M = L[0][2][2]; k = next((k for k, m in MO.items() if m is M), None) or nombre; k = 'mol_' + k; MOL[k] = M; REP[nombre] = [k, [q[2][1] for q in L]]; print('   ', nombre, len(L), 'x', k, len(M[1]), flush=True)
    else: PZ[nombre] = junta(L); print('   ', nombre, len(PZ[nombre][1]), flush=True)
def mito(G, s, th=.013, paso=.052):
    """mitocondria abierta por el corte: membrana externa y crestas alternas"""
    d = cap(G.X, G.Y, G.Z, s) + ru(G.X * 9, G.Y * 9, G.Z * 9, 4) * .008; a = np.array(s[:3]); b = np.array(s[4:7]); L = np.linalg.norm(b - a) + 1e-9; u = (b - a) / L; w = nrm(np.cross(u, [0, 0, 1.]))
    t = (G.X - a[0]) * u[0] + (G.Y - a[1]) * u[1] + (G.Z - a[2]) * u[2] + ru(G.X * 14, G.Y * 14, G.Z * 14, 6) * .010; v = (G.X - a[0]) * w[0] + (G.Y - a[1]) * w[1]
    i = np.round(t / paso); lam = np.abs(t - i * paso) - .0085; lado = np.where(i % 2 == 0, 1., -1.); lam = sX(lam, lado * v - s[3] * .42, .02); return sU(mx(d, -(d + th)), mx(lam, d + th * .5), .008)
def siembra(G, F, n, sep, sem, dentro=.0, vale=None):
    """puntos dentro del campo F (< −dentro) separados al menos sep"""
    r = np.random.default_rng(sem); I = np.argwhere(F < -dentro); r.shuffle(I); L = []
    for i in I[:60000]:
        p = G.lo + (i + r.uniform(-.4, .4, 3)) * G.h
        if vale is not None and not vale(p): continue
        if L and (np.linalg.norm(np.array(L) - p, axis=1) < sep).any(): continue
        L.append(p)
        if len(L) >= n: break
    return L
def grad(f, p, h=.006): return nrm([f(p[0] + h, p[1], p[2]) - f(p[0] - h, p[1], p[2]), f(p[0], p[1] + h, p[2]) - f(p[0], p[1] - h, p[2]), f(p[0], p[1], p[2] + h) - f(p[0], p[1], p[2] - h)])
def apoya(f, p, d, tope=400):
    """baja desde p en la dirección d hasta la superficie de f"""
    p = np.array(p, float); d = nrm(d)
    for _ in range(tope):
        v = float(f(*p))
        if v < .0008: break
        p += d * max(.0015, v * .5)
    return p
def azar(sem): return np.random.default_rng(sem)
def gira(sem): r = azar(sem); return lambda: nrm(r.normal(size=3))
YM = .075; TH = .03
SV = [(-.3, 0), (0, 0), (.3, 0), (-.16, -.2), (.15, -.21), (-.15, .2), (.16, .19)]; CA = [(-.15, 0), (.15, 0), (-.3, -.17), (0, -.2), (.3, -.18), (-.3, .18), (0, .2), (.31, .17)]
RE = [(-.36, 0), (-.215, 0), (-.07, 0), (.075, 0), (.22, 0), (.365, 0), (-.28, -.14), (-.1, -.15), (.09, -.14), (.27, -.15), (-.17, -.27), (.02, -.27), (.18, -.26), (-.27, .15), (-.09, .14), (.1, .15), (.28, .14), (-.17, .27), (.02, .27), (.19, .26)]
# ── axodendrítica: la sinapsis sobre una espina ──
def v_ad():
    G = Rejilla([-2.25, -.02, -.72], [.82, 1.3, .7], .0125); X, Y, Z = G.X, G.Y, G.Z
    AXO = curva([(-.42, .5, 0, .16), (-.85, .7, -.04, .125), (-1.45, .9, -.08, .11), (-2.4, 1.02, -.1, .125)], 5)
    def fB(x, y, z): return elip(x, y - .37, z, .68, .39, .52) + ru(x * 3.2, y * 3.2, z * 3.2, 1) * .03
    F = tubos(G, segs(AXO), .16, fB(X, Y, Z).astype(f32), .008, 4); F = sX(F, YM - Y, .05); ca = cascara(F, TH); placa = mx((np.sqrt((X / .47) ** 2 + (Z / .37) ** 2) - 1) * .37, Y - YM - .05)
    hue = G.lleno()
    for x, z in CA: hue = mn(hue, np.sqrt((X - x) ** 2 + (Z - z) ** 2) - .024)
    P('ad_mpre', mx(mx(ca, placa), -hue), G, 9000); resto = mx(ca, -(placa - .004)); P('ad_boton', mx(resto, -1.02 - X), G, 26000); P('ad_axon', mx(resto, X + 1.026), G, 9000)
    m = (-.36, .52, -.01, .098, .04, .6, -.03, .092); Gm = Rejilla([-.5, .38, -.15], [.18, .74, .13], .0062); PM = [malla(mito(Gm, m).astype(f32), Gm, 11000, 1)]
    dentro = F.copy(); L = siembra(G, mx(F, .29 - Y), 62, .158, 3, .115, lambda p: cap(p[0], p[1], p[2], m) > .085 and p[0] > -.62); g = gira(4); varios('ad_reserva', [pon(M_('ves'), p, g()) for p in L])
    varios('ad_ancladas', [pon(M_('ves'), (x, YM + TH + .008 + .072, z), g()) for x, z in SV])
    r = azar(5); con = [(x, z) for x in np.arange(-.45, .46, .075) for z in np.arange(-.3, .31, .075) if (x / .44) ** 2 + (z / .32) ** 2 < 1 and min(math.hypot(x - a, z - b) for a, b in SV) > .062 and min(math.hypot(x - a, z - b) for a, b in CA) > .05]
    varios('ad_zona', [pon(M_('cono'), (x + r.uniform(-.008, .008), YM + TH - .006, z + r.uniform(-.008, .008)), (r.uniform(-.1, .1), 1, r.uniform(-.1, .1)), r.uniform(0, 6), r.uniform(.8, 1.15)) for x, z in con])
    varios('ad_canca', [pon(M_('can'), (x, YM - .004, z), (0, -1, 0), i * .7) for i, (x, z) in enumerate(CA)])
    # neurotúbulos: del axón al botón
    Gt = Rejilla([-2.3, .3, -.2], [-.42, 1.12, .12], .0085); T = []
    for i in range(6):
        a = i * 1.047; q = AXO.copy(); fin = r.uniform(.0, .25); q = q[(q[:, 0] < -.5 - fin)]; q[:, 1] += math.sin(a) * .045; q[:, 2] += math.cos(a) * .045; q[:, 3] = .0125; T += segs(q)
    P('ad_tubulos', tubos(Gt, T, 0), Gt, 6000)
    # hendidura: filamentos finos entre las dos membranas
    Gh = Rejilla([-.52, -YM - .01, -.42], [.52, YM + .01, .42], .0065); S = []
    for i in range(88):
        a = r.uniform(0, 6.283); q = math.sqrt(r.uniform(0, 1)); x, z = .46 * q * math.cos(a), .36 * q * math.sin(a); y1, y2 = r.uniform(-.03, .03, 2); m1 = (x + y1, 0, z + y2)
        S += [(x, -YM - .005, z, .0062) + m1 + (.0045,), m1 + (.0045,) + (x + r.uniform(-.03, .03), YM + .005, z + r.uniform(-.03, .03), .0062)]
        if i % 2: S.append(m1 + (.0045,) + (x + r.uniform(-.08, .08), r.uniform(-.04, .04), z + r.uniform(-.06, .06), .006))
    P('ad_hendidura', tubos(Gh, S, .008), Gh, 12000)
    # postsináptica: espina, cuello y dendrita
    SU = lambda L: [(a, b + .3, c, d, e, f + .3, g, h) for a, b, c, d, e, f, g, h in L]; G = Rejilla([-2.05, -1.85, -.74], [2.05, -.02, .72], .0145); X, Y, Z = G.X, G.Y, G.Z
    F = (elip(X, Y + .37, Z, .64, .34, .49) + ru(X * 3, Y * 3, Z * 3, 11) * .03).astype(f32); CU = [(0, -.5, 0, .17, .05, -.8, 0, .125), (.05, -.8, 0, .125, .02, -1.2, 0, .2)]
    DE = [(-2.4, -1.72, -.06, .29, -1.2, -1.62, 0, .32), (-1.2, -1.62, 0, .32, .6, -1.66, 0, .34), (.6, -1.66, 0, .34, 2.4, -1.56, -.06, .3)]
    OT = [(-1.35, -1.5, .0, .1, -1.42, -1.12, .02, .06), (-1.42, -1.12, .02, .06, -1.46, -.98, .02, .15), (-.62, -1.7, .2, .1, -.72, -1.62, .56, .1), (.95, -1.8, .15, .1, 1.05, -2.0, .4, .1)]
    F = tubos(G, CU, .2, F, .012, 3); F = tubos(G, SU(DE), .2, F, .016, 3); F = tubos(G, SU(OT), .12, F); F = sX(F, Y + YM, .05); ca = cascara(F, TH); placa = mx((np.sqrt((X / .47) ** 2 + (Z / .37) ** 2) - 1) * .37, -Y - YM - .05); hue = G.lleno()
    for x, z in RE: hue = mn(hue, np.sqrt((X - x) ** 2 + (Z - z) ** 2) - .026)
    P('ad_mpost', mx(mx(ca, placa), -hue), G, 9000); resto = mx(ca, -(placa - .004)); P('ad_espina', mx(resto, -.92 - Y), G, 22000); P('ad_dendrita', mx(resto, Y + .926), G, 26000)
    varios('ad_rec', [pon(M_('rec'), (x, -YM + .002, z), (0, 1, 0), i * .9) for i, (x, z) in enumerate(RE)])
    Gp = Rejilla([-.5, -.17, -.4], [.5, -.09, .4], .0075); d = elip(Gp.X, Gp.Y + YM + TH + .026, Gp.Z, .45, .024, .35) + ru(Gp.X * 26, Gp.Y * 26, Gp.Z * 26, 12) * .008; hue = Gp.lleno()
    for x, z in RE: hue = mn(hue, np.sqrt((Gp.X - x) ** 2 + (Gp.Z - z) ** 2) - .024)
    P('ad_dens', mx(mx(d, Gp.Y + YM + TH + .001), -hue).astype(f32), Gp, 9000)
    m2 = (.28, -1.38, -.01, .115, .95, -1.3, .0, .105); Gm = Rejilla([.12, -1.55, -.16], [1.1, -1.14, .15], .0075); varios('ad_mito', PM); varios('ad_mitoD', [malla(mito(Gm, m2, .014, .06).astype(f32), Gm, 12000, 1)])
    Gt = Rejilla([-2.05, -1.6, -.25], [2.05, -1.1, .25], .0105); T = []
    for i in range(7):
        a = i * .9; e = [(x, y + math.sin(a) * .17 + .28, z + math.cos(a) * .15, .014) for x, y, z in ((-2.3, -1.72, -.05), (-1.2, -1.62, 0), (.05, -1.65, 0), (.6, -1.66, 0), (2.3, -1.56, -.05))]; T += segs(curva(e, 5))
    f = tubos(Gt, T, 0); f = mx(f, -(cap(Gt.X, Gt.Y, Gt.Z, m2) - .02)); P('ad_tubulosD', f, Gt, 7000)
    # astrocito
    G = Rejilla([.3, -1.5, -.95], [2.5, 1.5, .75], .0165); X, Y, Z = G.X, G.Y, G.Z; RA = [(1.1, .25, 0, .2, 1.65, .85, -.12, .1), (1.65, .85, -.12, .1, 1.95, 1.32, -.2, .06), (1.15, -.1, 0, .22, 1.8, -.12, -.12, .15), (1.8, -.12, -.12, .15, 2.6, .05, -.25, .19), (1.05, -.3, 0, .2, 1.45, -.62, -.1, .1), (1.45, -.62, -.1, .1, 2.0, -.72, -.22, .07)]
    def hull(x, y, z): return sU(fB(x, y, z), elip(x, y + .37, z, .64, .34, .49) + ru(x * 3, y * 3, z * 3, 11) * .03, .3)
    F = (elip(X - .95, Y - .02, Z, .46, .6, .52) + ru(X * 3, Y * 3, Z * 3, 13) * .05).astype(f32); F = tubos(G, RA, .2, F, .018, 4); F = sX(F, .072 - hull(X, Y, Z), .14); P('ad_astro', cascara(F, .034), G, 24000)
    def fA(x, y, z):
        d = elip(x - .95, y - .02, z, .46, .6, .52) + ru(x * 3, y * 3, z * 3, 13) * .05
        for s in RA: d = sU(d, cap(x, y, z, s), .2)
        return sX(d, .072 - hull(x, y, z), .14)
    L = []
    for k, (y, z) in enumerate([(.0, 0), (.14, .0), (-.14, 0), (.07, -.16), (-.08, -.17), (.06, .16), (-.07, .17), (.21, -.14), (-.2, .13)]):
        p = apoya(fA, (.42, y, z), (1, 0, 0)); L.append(pon(M_('tra'), p - grad(fA, p) * .016, grad(fA, p), k))
    varios('ad_traA', L); fp = lambda x, y, z: sX(sU(fB(x, y, z), 9., .1), YM - y, .05); L = []
    for k, (x, z) in enumerate([(-.53, 0), (.53, .0), (-.5, -.2), (.5, -.2), (-.5, .2), (.5, .2)]): p = apoya(fp, (x * 1.06, 0, z), (-x * .1, 1, 0)); L.append(pon(M_('tra'), p - grad(fp, p) * .014, grad(fp, p), k))
    varios('ad_traP', L)
# ── excitadora frente a inhibidora, sobre la misma dendrita ──
def v_ei():
    G = Rejilla([-1.62, -1.5, -.5], [1.62, .0, .48], .0125); X, Y, Z = G.X, G.Y, G.Z
    F = tubos(G, [(-2, -1.12, 0, .3, 0, -1.1, 0, .33), (0, -1.1, 0, .33, 2, -1.14, 0, .29)], .2, None, .014, 3); F = tubos(G, [(-.72, -.95, 0, .13, -.74, -.62, 0, .09)], .14, F); F = sU(F, elip(X + .74, Y + .43, Z, .36, .22, .31) + ru(X * 4, Y * 4, Z * 4, 21) * .015, .12); F = sX(F, Y + .29, .04)
    bE = lambda x, y, z: sX(elip(x + .74, y - .05, z, .42, .27, .35) + ru(x * 4, y * 4, z * 4, 22) * .018, -.19 - y, .04)
    # asiento plano del botón inhibidor sobre el tronco
    F = sU(F, elip(X - .72, Y + 1.02, Z, .52, .33, .4), .15); zona = (np.sqrt(((X - .72) / .36) ** 2 + (Z / .3) ** 2) - 1) * .3; F = sX(F, np.where(zona < .2, Y + .79 - np.clip(zona, 0, 1) * .6, -9), .05).astype(f32); P('ei_dendrita', cascara(F, .028), G, 30000)
    G2 = Rejilla([-1.6, -.75, -.5], [1.62, .95, .48], .0125); X, Y, Z = G2.X, G2.Y, G2.Z
    f = tubos(G2, segs(curva([(-.85, .18, 0, .13), (-1.05, .46, -.03, .1), (-1.2, .72, -.04, .09), (-1.3, 1.1, -.05, .1)], 5)), .12, (elip(X + .74, Y - .05, Z, .42, .27, .35) + ru(X * 4, Y * 4, Z * 4, 22) * .018).astype(f32), .006, 5); fE = sX(f, -.19 - Y, .04); P('ei_botonE', cascara(fE, .028), G2, 20000)
    f = tubos(G2, segs(curva([(.88, -.3, 0, .13), (1.1, .0, -.03, .1), (1.22, .4, -.04, .09), (1.3, 1.1, -.05, .1)], 5)), .12, (elip(X - .72, Y + .47, Z, .5, .29, .4) + ru(X * 4, Y * 4, Z * 4, 23) * .018).astype(f32), .006, 5); fI = sX(f, -.68 - Y, .04); P('ei_botonI', cascara(fI, .028), G2, 20000)
    mE = (-.93, .17, -.01, .066, -.68, .21, -.02, .062); mI = (.62, -.3, -.01, .066, .88, -.27, -.02, .062); Gm = Rejilla([-1.02, .07, -.1], [-.58, .3, .1], .0055); m1 = malla(mito(Gm, mE, .011, .042).astype(f32), Gm, 7000, 1); Gm = Rejilla([.52, -.4, -.1], [.98, -.17, .1], .0055); varios('ei_mito', [m1, malla(mito(Gm, mI, .011, .042).astype(f32), Gm, 7000, 1)])
    g = gira(24); cE = lambda p: cap(*p, mE) > .062 and p[0] > -1.12 and p[1] < .3; cI = lambda p: cap(*p, mI) > .062 and p[0] < 1.02 and p[1] < -.16
    L = siembra(G2, mx(fE, -.075 - Y), 34, .118, 25, .085, cE); PV = [pon(M_('ves'), p, g(), 0, .74) for p in L] + [pon(M_('ves'), (x, -.19 + .028 + .06, z), g(), 0, .74) for x, z in ((-.92, 0), (-.74, 0), (-.56, 0), (-.83, -.14), (-.65, -.14), (-.83, .14), (-.65, .14))]; varios('ei_vesE', PV)
    L = siembra(G2, mx(fI, -.565 - Y), 34, .118, 26, .085, cI); PV = [pon(M_('vesoval'), p, g(), 0, .74) for p in L] + [pon(M_('vesoval'), (x, -.68 + .028 + .07, z), (.15, 1, .1), x * 9, .74) for x, z in ((.53, 0), (.72, 0), (.91, 0), (.62, -.14), (.82, -.14), (.62, .14), (.82, .14))]; varios('ei_vesI', PV)
    RX = (-.2, -.07, .06, .19); r = [(-.74 + x, z) for x in RX for z in (0, -.13, .13)]; varios('ei_recE', [pon(M_('rec'), (x, -.292, z), (0, 1, 0), i, .8) for i, (x, z) in enumerate(r)]); r = [(.72 + x, z) for x in RX for z in (0, -.13, .13)]; varios('ei_recI', [pon(M_('recG'), (x, -.79, z), (0, 1, 0), i, .8) for i, (x, z) in enumerate(r)])
    def dens(n, x0, y0, a, b, gr):
        Gp = Rejilla([x0 - a - .04, y0 - gr * 2 - .03, -b - .04], [x0 + a + .04, y0 + gr * 2 + .02, b + .04], .006); d = elip(Gp.X - x0, Gp.Y - y0, Gp.Z, a, gr, b) + ru(Gp.X * 30, Gp.Y * 30, Gp.Z * 30, 27) * min(.008, gr * (.4 if gr > .02 else .15)); return malla(d.astype(f32), Gp, 6000, 1)
    PZ['ei_densE'] = dens('E', -.74, -.29 - .028 - .034, .27, .2, .032); PZ['ei_densI'] = junta([dens('I', .72, -.79 - .028 - .013, .27, .19, .015), dens('I', .72, -.68 + .028 + .018, .27, .19, .015)])
# ── axosomática: el cuerpo de la neurona abierto ──
def v_as():
    G = Rejilla([-1.75, -1.5, -1.05], [1.75, 1.0, 1.05], .0175); X, Y, Z = G.X, G.Y, G.Z
    RS = [(-.7, .1, 0, .3, -1.25, .5, .05, .17), (-1.25, .5, .05, .17, -2.1, .85, .1, .12), (.7, .15, 0, .3, 1.3, .5, -.05, .16), (1.3, .5, -.05, .16, 2.1, .7, -.1, .11), (-.75, -.45, .05, .27, -1.3, -.85, .1, .15), (-1.3, -.85, .1, .15, -2.1, -1.2, .15, .1)]
    CO = [(.45, -.6, 0, .36, .85, -.98, 0, .17), (.85, -.98, 0, .17, 1.15, -1.25, 0, .115), (1.15, -1.25, 0, .115, 1.8, -1.75, 0, .11)]
    def fs(x, y, z):
        d = elip(x, y + .28, z, .92, .72, .76) + ru(x * 2, y * 2, z * 2, 31) * .035
        for s in RS + CO: d = sU(d, cap(x, y, z, s), .26)
        return d
    F = fs(X, Y, Z).astype(f32); ca = cascara(F, .036); corte = (X - .62) * .72 + (-Y - .72) * .69; P('as_soma', mx(ca, corte), G, 34000); P('as_cono', mx(ca, -(corte - .006)), G, 7000)
    Gn = Rejilla([-.52, -.78, -.48], [.46, .2, .48], .0125); d = elip(Gn.X + .03, Gn.Y + .29, Gn.Z, .4, .385, .38) + ru(Gn.X * 5, Gn.Y * 5, Gn.Z * 5, 32) * .01; d = cascara(d, .022); r = azar(33); poros = Gn.lleno()
    for i in range(90): v = nrm(r.normal(size=3)); q = np.array([-.03, -.29, 0]) + v * [.4, .385, .38]; w = Gn.ventana(q - .06, q + .06); poros[w] = mn(poros[w], np.sqrt((Gn.X[w] - q[0]) ** 2 + (Gn.Y[w] - q[1]) ** 2 + (Gn.Z[w] - q[2]) ** 2) - .019)
    P('as_nucleo', mx(d, -poros), Gn, 16000)
    # cromatina y nucléolo
    Gc = Rejilla([-.2, -.4, -.2], [.16, .0, .16], .01); P('as_nucleolo', (elip(Gc.X + .02, Gc.Y + .21, Gc.Z, .135, .13, .13) + ru(Gc.X * 15, Gc.Y * 15, Gc.Z * 15, 34) * .018).astype(f32), Gc, 3500)
    # retículo rugoso (sustancia de Nissl): pilas de láminas curvas con ribosomas
    MI = [(-.78, .02, -.01, .055, -.6, .16, -.02, .052), (.56, .02, -.02, .055, .74, -.2 + .28, -.01, .05), (-.7, -.5, 0, .055, -.52, -.62, -.02, .052), (.02, .27, -.01, .05, .16, .31, -.02, .05), (.62, -.52, .0, .052, .72, -.36, -.02, .05), (-.05, -.82, 0, .052, .1, -.86, -.02, .05)]
    dn = lambda x, y, z: elip(x + .03, y + .29, z, .42, .405, .4); PR = []
    for k, (cx, cy, rr) in enumerate(((-.6, -.2, .25), (.3, .24, .2), (-.28, -.8, .2), (.62, -.12, .2), (-.36, .24, .16))):
        Gr = Rejilla([cx - rr - .05, cy - rr - .05, -.36], [cx + rr + .05, cy + rr + .05, .36], .0105); d = dn(Gr.X, Gr.Y, Gr.Z) + ru(Gr.X * 6, Gr.Y * 6, Gr.Z * 6, 35 + k) * .02; lam = np.abs(np.mod(d, .058) - .029) - .0105 - np.clip(ru(Gr.X * 42, Gr.Y * 42, Gr.Z * 42, 36), 0, 1) * .006
        reg = elip(Gr.X - cx, Gr.Y - cy, Gr.Z, rr, rr, .3) + ru(Gr.X * 9, Gr.Y * 9, Gr.Z * 9, 37 + k) * .05; f = mx(mx(mx(lam, reg), .03 - d), fs(Gr.X, Gr.Y, Gr.Z) + .07)
        for q in MI: f = mx(f, .014 - cap(Gr.X, Gr.Y, Gr.Z, q))
        PR.append(malla(f.astype(f32), Gr, 7000, 1))
    varios('as_rer', PR)
    Gg = Rejilla([.08, -.98, -.28], [.62, -.55, .28], .009); x, y, z = Gg.X - .34, Gg.Y + .74, Gg.Z; c, s = math.cos(.75), math.sin(.75); u, v = x * c + y * s, -x * s + y * c; ar = v + u * u * 1.1 + ru(x * 8, y * 8, z * 8, 38) * .012; lam = np.abs(np.mod(ar, .046) - .023) - .0115; anc = np.sqrt((u / .22) ** 2 + (z / .2) ** 2) - 1; f = mx(mx(lam, np.abs(ar) - .092), anc * .2 + np.abs(ar) * .3); r = azar(39); f = f.astype(f32)
    for i in range(16): a = r.uniform(0, 6.28); q = r.uniform(.98, 1.2); uu, zz = .22 * q * math.cos(a), .2 * q * math.sin(a); vv = r.uniform(-.09, .06) - uu * uu * 1.1; f = mn(f, np.sqrt((u - uu) ** 2 + (v - vv) ** 2 + (z - zz) ** 2) - .021)
    P('as_golgi', mx(f, fs(Gg.X, Gg.Y, Gg.Z) + .06), Gg, 12000)
    L = []
    for s in MI: a = np.minimum(s[:3], s[4:7]) - .075; b = np.maximum(s[:3], s[4:7]) + .075; Gm = Rejilla(a, b, .0055); L.append(malla(mito(Gm, s, .010, .038).astype(f32), Gm, 3600, 1))
    varios('as_mito', L)
    Gt = Rejilla([.3, -1.5, -.12], [1.75, -.5, .12], .0095); T = []
    for i in range(6): a = i * 1.047; T += segs(curva([(.42, -.6 + math.sin(a) * .09, math.cos(a) * .08, .011), (.85, -.98 + math.sin(a) * .05, math.cos(a) * .05, .011), (1.15, -1.25 + math.sin(a) * .035, math.cos(a) * .035, .011), (1.8, -1.75 + math.sin(a) * .035, math.cos(a) * .035, .011)], 5))
    P('as_tubulos', tubos(Gt, T, 0), Gt, 4500)
    # botones: tres grandes en el plano del corte y muchos pequeños alrededor
    BO = [((-.12, 1), .27, (-.35, 1.1), 41), ((-.72, .8), .22, (-1.0, 1.0), 42), ((.62, .85), .23, (1.0, .98), 43)]; PB, PV, PD, PRr = [], [], [], []
    for (dx, dy), R, sal, sem in BO:
        p = apoya(fs, (dx * 1.5, -.28 + dy * 1.35, 0), (-dx, -dy, 0)); n = grad(fs, p); c = p + n * (R * .52 + .05); Gb = Rejilla(np.minimum(c - R * 1.25, [sal[0] - .12, -9, -R * 1.1]), np.maximum(c + R * 1.25, [sal[0] + .12, 1.0, R * 1.1]), .0092) if False else Rejilla([min(c[0] - R * 1.2, sal[0] - .1), c[1] - R * 1.2, -R * 1.05], [max(c[0] + R * 1.2, sal[0] + .1), 1.3, R * 1.05], .0092)
        x, y, z = Gb.X, Gb.Y, Gb.Z; t = np.array([n[1], -n[0], 0]); u = (x - c[0]) * t[0] + (y - c[1]) * t[1]; v = (x - c[0]) * n[0] + (y - c[1]) * n[1]; f = (elip(u, v, z, R, R * .66, R * .86) + ru(x * 6, y * 6, z * 6, sem) * .012).astype(f32)
        e = c + n * R * .5; f = tubos(Gb, segs(curva([(*e, .085), ((e[0] + sal[0]) / 2, (e[1] + sal[1]) / 2 + .05, 0, .065), (sal[0], sal[1], -.01, .058), (sal[0] * 1.25, 1.5, -.02, .06)], 5)), .09, f); so = fs(x, y, z); f = sX(f, .05 - so, .03); PB.append(malla(cascara(f, .021), Gb, 9500)); g = gira(sem)
        L = siembra(Gb, mx(f, .115 - so), 24 if R > .25 else 14, .088, sem, .055, lambda p: (p - c).dot(n) < R * .5); PV += [pon(M_('vesoval'), q, g(), 0, .56) for q in L]; q = [pon(M_('vesoval'), apoya(fs, c + t * a + np.array([0, 0, b]), -n) + n * (.05 + .021 + .035), n, a * 20, .56) for a in (-R * .45, 0, R * .45) for b in (0, -R * .4, R * .4)]; PV += q
        w = np.sqrt(u * u + z * z) - R * .66; PD.append(malla(mx(mx(np.abs(so + .036 + .0095) - .0085, w), -9 + 0 * w).astype(f32), Gb, 2500, 1)); PD.append(malla(mx(np.abs(so - .05 - .021 - .008) - .0075, w).astype(f32), Gb, 2500, 1)); PRr += [pon(M_('recG'), apoya(fs, c + t * a + np.array([0, 0, b]), -n), n, a * 9, .6) for a in (-R * .5, -R * .17, R * .17, R * .5) for b in (0, -R * .35, R * .35)]
    varios('as_boton', PB); varios('as_ves', PV); varios('as_dens', PD); varios('as_rec', PRr)
    r = azar(44); L = []; N = []
    while len(L) < 46:
        v = nrm(r.normal(size=3)); p = apoya(fs, np.array([0, -.28, 0]) + v * [1.9, 1.35, 1.7], -v)
        if abs(p[2]) < .2 or (N and min(np.linalg.norm(p - q) for q in N) < .22) or p[0] > .9 and p[1] < -.9: continue
        N.append(p); n = grad(fs, p); L.append(pon(M_('boton'), p + n * .02, n, r.uniform(0, 6), r.uniform(.075, .11)))
    varios('as_otros', L)
# ── axoaxónica ──
def v_aa():
    G = Rejilla([-1.62, -1.35, -.55], [1.62, 1.3, .52], .0125); X, Y, Z = G.X, G.Y, G.Z
    D = tubos(G, [(-2, -.86, 0, .29, 0, -.84, 0, .32), (0, -.84, 0, .32, 2, -.88, 0, .29)], .2, None, .014, 3); D = tubos(G, [(1.15, -.7, .1, .1, 1.22, -.42, .12, .05), (1.22, -.42, .12, .05, 1.25, -.33, .12, .11)], .1, D); D = sX(D, Y + .56, .06); P('aa_dendrita', cascara(D, .028), G, 24000)
    nB = lambda x, y, z: elip(x + .2, y + .12, z, .52, .36, .42) + ru(x * 4, y * 4, z * 4, 51) * .018
    B = tubos(G, segs(curva([(-.45, .05, 0, .15), (-.78, .4, -.03, .115), (-.98, .8, -.04, .1), (-1.15, 1.5, -.06, .11)], 5)), .13, nB(X, Y, Z).astype(f32), .006, 5); B = sX(B, -.45 - Y, .05); P('aa_botonB', cascara(B, .028), G, 24000)
    # el botón que controla se apoya de frente: su eje es la normal de la membrana en el punto de contacto
    fB = lambda x, y, z: sX(nB(x, y, z), -.45 - y, .05); p0 = apoya(fB, (.62, .62, 0), (-.72, -.62, 0)); n = grad(fB, p0); n[2] = 0; n = nrm(n); c = p0 + n * .29; t = np.array([n[1], -n[0], 0]); u = (X - c[0]) * t[0] + (Y - c[1]) * t[1]; v = (X - c[0]) * n[0] + (Y - c[1]) * n[1]
    cA = lambda a, b: tuple(c + t * a + n * b); fA = (elip(u, v, Z, .37, .27, .33) + ru(X * 4, Y * 4, Z * 4, 52) * .016).astype(f32)
    AA_ = tubos(G, segs(curva([(*cA(0, .16), .13), (*cA(.12, .42), .1), (*cA(.22, .7), .09), (*cA(.3, 1.3), .1)], 5)), .11, fA, .006, 5); AA_ = sX(AA_, .1 - B, .04); P('aa_botonA', cascara(AA_, .028), G, 18000)
    mB = (-.5, .06, -.01, .07, -.22, .1, -.02, .066); mA = (*cA(-.12, .1), .056, *cA(.09, .12), .052); Gm = Rejilla([-.6, -.05, -.11], [-.12, .2, .1], .0055); a = malla(mito(Gm, mB, .011, .042).astype(f32), Gm, 7000, 1); Gm = Rejilla(np.minimum(mA[:3], mA[4:7]) - .08, np.maximum(mA[:3], mA[4:7]) + .08, .0055); varios('aa_mito', [a, malla(mito(Gm, mA, .010, .038).astype(f32), Gm, 5000, 1)])
    g = gira(53); L = siembra(G, mx(B, -.33 - Y), 44, .118, 54, .08, lambda p: cap(*p, mB) > .066 and p[0] > -.62); varios('aa_vesB', [pon(M_('ves'), p, g(), 0, .74) for p in L] + [pon(M_('ves'), (x, -.45 + .028 + .06, z), g(), 0, .74) for x, z in ((-.42, 0), (-.22, 0), (-.02, 0), (-.32, -.15), (-.12, -.15), (-.32, .15), (-.12, .15))])
    DA = [p0 + t * a + [0, 0, b] + n * (.1 + .028 + .045) for a, b in ((-.17, 0), (0, 0), (.17, 0), (-.09, -.14), (.09, -.14))]; L = siembra(G, AA_, 24, .112, 55, .075, lambda p: cap(*p, mA) > .06 and (p - c).dot(n) < .2 and min(np.linalg.norm(p - q) for q in DA) > .11); varios('aa_vesA', [pon(M_('vesoval'), p, g(), 0, .7) for p in L] + [pon(M_('vesoval'), p, n, k * 20, .7) for k, p in enumerate(DA)])
    def capa(F1, d0, gr, w): return mx(np.abs(F1 - d0) - gr, w)
    w1 = (np.sqrt(((X + .2) / .36) ** 2 + (Z / .28) ** 2) - 1) * .28; P('aa_dens', mx(capa(D, -.028 - .026, .024, w1), np.abs(Y + .62) - .13).astype(f32), G, 5000, 1)
    # las dos densidades finas del contacto, cada una por dentro de su membrana y solo frente a los receptores
    Gd = Rejilla(p0 - .34, p0 + .34, .006); x, y, z = Gd.X, Gd.Y, Gd.Z; uu = (x - p0[0]) * t[0] + (y - p0[1]) * t[1]; vv = (x - p0[0]) * n[0] + (y - p0[1]) * n[1]; b_ = fB(x, y, z); disco = mx(np.sqrt(uu ** 2 + z ** 2) - .2 + ru(x * 16, y * 16, z * 16, 56) * .012, np.abs(vv) - .2); a_ = sX(elip(uu, vv - .29, z, .37, .27, .33) + ru(x * 4, y * 4, z * 4, 52) * .016, .1 - b_, .04)
    varios('aa_densI', [malla(capa(q, -.028 - .0125, .0115, disco).astype(f32), Gd, 4000, 1) for q in (b_, a_)])
    varios('aa_recD', [pon(M_('rec'), (x, -.562, z), (0, 1, 0), i, .8) for i, (x, z) in enumerate([(x, z) for x in (-.46, -.32, -.18, -.04, .1) for z in (0, -.14, .14)])])
    L = []
    for a in (-.14, 0, .14):
        for b in (0, -.12, .12): p = apoya(fB, p0 + n * .1 + t * a + [0, 0, b], -n); L.append(pon(M_('tra'), p, grad(fB, p), a * 9, .85))
    varios('aa_recB', L)
# ── dendrodendrítica recíproca (bulbo olfatorio) ──
def v_dd():
    G = Rejilla([-1.62, -1.2, -.6], [1.62, 1.5, .55], .0125); X, Y, Z = G.X, G.Y, G.Z
    Mi = tubos(G, [(-2, -.62, 0, .4, 0, -.6, 0, .43), (0, -.6, 0, .43, 2, -.64, 0, .4)], .2, None, .016, 3); Mi = sX(Mi, Y + .24, .08); P('dd_mitral', cascara(Mi, .03), G, 26000)
    Gr = (elip(X, Y - .1, Z, .9, .36, .48) + ru(X * 3, Y * 3, Z * 3, 61) * .025).astype(f32); Gr = tubos(G, [(.02, .42, 0, .17, .0, .78, 0, .11), (0, .78, 0, .11, -.05, 1.1, 0, .16)], .16, Gr); Gr = tubos(G, [(-2, 1.05, -.05, .16, -.05, 1.14, 0, .19), (-.05, 1.14, 0, .19, 2, 1.2, -.05, .15)], .14, Gr, .01, 4); Gr = tubos(G, [(1.0, 1.1, 0, .1, 1.06, .82, .02, .055), (1.06, .82, .02, .055, 1.08, .74, .02, .13), (-1.05, 1.0, 0, .09, -1.12, .78, .02, .05), (-1.12, .78, .02, .05, -1.14, .72, .02, .11)], .09, Gr); Gr = sX(Gr, -.14 - Y, .05); P('dd_granulo', cascara(Gr, .028), G, 30000)
    g = gira(62); ce = lambda x0: (lambda p: abs(p[0] - x0) < .27 and abs(p[2]) < .3)
    L = siembra(G, mx(Mi, Y + .37), 17, .112, 63, .075, lambda p: ce(-.32)(p) and p[1] > -.56); varios('dd_vesM', [pon(M_('ves'), p, g(), 0, .7) for p in L] + [pon(M_('ves'), (x, -.24 - .03 - .056, z), g(), 0, .7) for x, z in ((-.46, 0), (-.32, 0), (-.18, 0), (-.39, .14), (-.25, .14), (-.39, -.14), (-.25, -.14))])
    L = siembra(G, mx(Gr, -.0 - Y), 19, .112, 64, .075, lambda p: ce(.32)(p) and p[1] < .3); varios('dd_vesG', [pon(M_('vesoval'), p, g(), 0, .7) for p in L] + [pon(M_('vesoval'), (x, -.14 + .028 + .064, z), (.1, 1, 0), x * 7, .7) for x, z in ((.18, 0), (.32, 0), (.46, 0), (.25, .14), (.39, .14), (.25, -.14), (.39, -.14))])
    def el(x0, y0, a, b, gr, sem): Gp = Rejilla([x0 - a - .04, y0 - gr * 2 - .02, -b - .04], [x0 + a + .04, y0 + gr * 2 + .02, b + .04], .006); return malla((elip(Gp.X - x0, Gp.Y - y0, Gp.Z, a, gr, b) + ru(Gp.X * 30, Gp.Y * 30, Gp.Z * 30, sem) * min(.007, gr * (.4 if gr > .02 else .15))).astype(f32), Gp, 5000, 1)
    PZ['dd_densG'] = el(-.32, -.14 + .028 + .019, .24, .2, .026, 65); PZ['dd_densM'] = junta([el(.32, -.24 - .03 - .013, .23, .2, .015, 66), el(.32, -.14 + .028 + .018, .23, .2, .015, 67)])
    XS = (-.15, -.05, .05, .15); varios('dd_recG', [pon(M_('rec'), (-.32 + x, -.138, z), (0, -1, 0), i, .72) for i, (x, z) in enumerate([(x, z) for x in XS for z in (0, .12, -.12)])]); varios('dd_recM', [pon(M_('recG'), (.32 + x, -.242, z), (0, 1, 0), i, .72) for i, (x, z) in enumerate([(x, z) for x in XS for z in (0, .12, -.12)])])
    m1 = (.62, -.62, -.01, .1, 1.15, -.6, -.02, .095); m2 = (-.36, .22, -.01, .075, -.04, .27, -.02, .07); Gm = Rejilla([.48, -.76, -.14], [1.3, -.46, .13], .007); a = malla(mito(Gm, m1, .013, .055).astype(f32), Gm, 9000, 1); Gm = Rejilla([-.48, .1, -.11], [.08, .38, .09], .006); varios('dd_mito', [a, malla(mito(Gm, m2, .011, .044).astype(f32), Gm, 7000, 1)])
# ── eléctrica: dos células unidas por conexones ──
def v_el():
    G = Rejilla([-1.35, -1.2, -.74], [1.35, 1.2, .72], .0135); X, Y, Z = G.X, G.Y, G.Z; H = .026
    def cel(s):
        Q = s * Y; f = (elip(X, Q - .36, Z, 1.08, .5, .66) + ru(X * 3, Q * 3, Z * 3, 71 + s) * .02).astype(f32); d = 1 if s > 0 else -1
        L = [(-.6 * d, .55, 0, .28, -1.0 * d, .72, 0, .22), (-1.0 * d, .72, 0, .22, -1.9 * d, .95, 0, .21), (.6 * d, .6, 0, .24, 1.0 * d, .86, 0, .14), (1.0 * d, .86, 0, .14, 1.9 * d, 1.3, 0, .11)]; f = tubos(G, [(a, s * b, c, r, e, s * h, i, q) for a, b, c, r, e, h, i, q in L], .22, f); return sX(f, H - Q, .07)
    S = [(x + (.075 if j % 2 else 0), j * .125) for j in range(-3, 4) for x in np.arange(-.6, .61, .15) if ((x + .03) / .66) ** 2 + (j * .125 / .42) ** 2 < 1]; hue = G.lleno()
    for x, z in S: w = G.ventana([x - .1, -.3, z - .1], [x + .1, .3, z + .1]); hue[w] = mn(hue[w], np.sqrt((X[w] - x) ** 2 + (Z[w] - z) ** 2) - .043)
    for s, n in ((1, 'el_celA'), (-1, 'el_celB')): f = cel(s); P(n, mx(cascara(f, .042), -mx(hue, np.abs(Y) - .13)), G, 32000)
    def con(x, y, z):
        d = np.full(x.shape, 9., f32)
        for i in range(6): a = i * math.pi / 3; c, s = math.cos(a), math.sin(a); d = sU(d, cap(x, y, z, (c * .037, .022, s * .037, .0195, c * .035, .1, s * .035, .021)), .010); d = sU(d, elip(x - c * .037, y - .012, z - s * .037, .019, .0125, .019), .008)
        q = np.sqrt(x * x + z * z); return mx(mx(d, -(q - .0125 - .012 * np.clip((y - .07) / .05, 0, 1))), .0012 - y) + ru(x * 60, y * 60, z * 60, 73) * .0012
    Gc = Rejilla([-.068, -.004, -.068], [.068, .13, .068], .0046); m = malla(con(Gc.X, Gc.Y, Gc.Z).astype(f32), Gc, 1500, 1); varios('el_conA', [pon(m, (x, 0, z)) for x, z in S]); varios('el_conB', [pon(m, (x, 0, z), (0, -1, 0), math.pi) for x, z in S])
    L = [];
    for s in ((-.25, .52, -.01, .1, .3, .6, -.02, .095), (.2, -.55, -.01, .1, -.32, -.6, -.02, .095)): a = np.minimum(s[:3], s[4:7]) - .13; b = np.maximum(s[:3], s[4:7]) + .13; Gm = Rejilla(a, b, .007); L.append(malla(mito(Gm, s, .013, .055).astype(f32), Gm, 9000, 1))
    varios('el_mito', L); print('EL', [(round(x, 3), round(z, 3)) for x, z in S if abs(z) < .01])
# ── placa motora ──
def v_pm():
    G = Rejilla([-1.7, -1.1, -.95], [1.7, .55, .9], .0165); X, Y, Z = G.X, G.Y, G.Z
    def bo(x, y, z): return elip(x, y - .14, z, .86, .33, .5) + ru(x * 3, y * 3, z * 3, 81) * .03
    fi = np.sqrt((Y + 1.22) ** 2 + Z ** 2) - 1.14 + ru(X * 2, Y * 2, Z * 2, 82) * .015; b = bo(X, Y, Z); F = sX(fi, .1 - b, .08); XP = np.arange(-.72, .73, .18); hen = G.lleno()
    for i, x0 in enumerate(XP): hen = mn(hen, mx(np.abs(X - x0 - np.sin(Y * 7 + i) * .018) - .024 - .012 * np.clip((b - .2) / .2, 0, 1), mx(b - .1 - .27 - .03 * math.sin(i * 2.1), np.abs(Z) - .36)))
    F = sX(F, -hen, .028).astype(f32); P('pm_sarco', cascara(F, .03), G, 60000)
    def fg(x, y, z): return sX(np.sqrt((y + 1.22) ** 2 + z ** 2) - 1.14 + ru(x * 2, y * 2, z * 2, 82) * .015, .1 - bo(x, y, z), .08)
    G2 = Rejilla([-2.0, -.42, -.8], [1.15, 1.35, .78], .0145); x, y, z = G2.X, G2.Y, G2.Z; AX = curva([(-.45, .3, 0, .17), (-.85, .58, -.02, .13), (-1.3, .86, -.04, .12), (-2.2, 1.2, -.06, .12)], 5); f = tubos(G2, segs(AX), .16, bo(x, y, z).astype(f32), .008, 4); ca = cascara(f, .028); P('pm_boton', mx(ca, -.98 - x), G2, 26000); P('pm_axon', mx(ca, x + .986), G2, 6000)
    # vaina de mielina: láminas en espiral
    ax = AX[AX[:, 0] < -1.02]; d = f + .12; p0 = ax[0, :3]; dr = nrm(ax[-1, :3] - p0); lar = (x - p0[0]) * dr[0] + (y - p0[1]) * dr[1] + (z - p0[2]) * dr[2]; w = nrm(np.cross(dr, [0, 0, 1.])); th = np.arctan2(z + .05, (x - p0[0]) * w[0] + (y - p0[1]) * w[1]); s = (d - .14) / .044 + th / (2 * math.pi); fin = .14 + .13 * np.clip(lar / .16, 0, 1) ** .6; P('pm_mielina', mx(mx(mx(np.abs(np.mod(s, 1) - .5) - .36, 0 * s - 9) * .044, d - fin), mx(.137 - d, -lar)).astype(f32), G2, 26000)
    # célula de Schwann terminal: tapa el botón, con su núcleo
    q = tubos(G2, segs(AX), .16, bo(x, y, z).astype(f32)); s = mx(np.abs(q - .085) - .036 - .02 * ru(x * 3, y * 3, z * 3, 83) - .012, mx(-.02 + .12 * np.abs(x) - y, -1.0 - x)); s = sU(s, elip(x - .3, y - .62, z + .05, .3, .12, .22), .1); P('pm_schwann', mx(s, .03 - q).astype(f32), G2, 22000)
    me = [(-.45, .33, -.01, .085, -.08, .37, -.02, .08), (.12, .35, -.01, .08, .46, .28, -.02, .078)]; L = []
    for m in me: a = np.minimum(m[:3], m[4:7]) - .11; c = np.maximum(m[:3], m[4:7]) + .11; Gm = Rejilla(a, c, .006); L.append(malla(mito(Gm, m, .012, .048).astype(f32), Gm, 8000, 1))
    varios('pm_mito', L); g = gira(84); V = siembra(G2, mx(f, -9 + 0 * y), 105, .118, 85, .11, lambda p: min(cap(*p, m) for m in me) > .068 and p[0] > -.7 and p[1] < .34); BP = [(x0 + .09, zz) for x0 in XP[:-1] for zz in (0, .16, -.16)]; ZA, PV, PC = [], [pon(M_('ves'), p, g(), 0, .74) for p in V], []
    ab = lambda x0, zz: apoya(lambda *p: -float(bo(*p)), (x0, .1, zz), (0, -1, 0))
    PV2 = []
    for x0 in XP:
        for zz in (0, .17, -.17):
            if bo(x0, .1, zz) > -.08: continue
            p = ab(x0, zz); n = grad(bo, p); L = [pon(M_('cono'), p - n * .024, -n, 1, 1.1), pon(M_('cono'), p - n * .024 + [0, 0, .06], -n, 2, 1.)]; ZA += L
            if x0 < .7: p2 = ab(x0 + .09, zz); n2 = grad(bo, p2); PV2.append(pon(M_('ves'), p2 - n2 * (.028 + .058), g(), 0, .74))
    varios('pm_ves', PV + PV2); varios('pm_zona', ZA)
    b3 = bo(x, y, z); s = mx(np.abs(b3 - .05 + ru(x * 14, y * 14, z * 14, 86) * .006) - .0075, y - .1 - 0 * x); s = mx(s, fg(x, y, z) * 0 + (np.sqrt((x / .84) ** 2 + (z / .5) ** 2) - 1) * .4); agu = ru(x * 24, y * 24, z * 24, 87) * .02 - .0135; P('pm_lamina', mx(s, agu * .8).astype(f32), G2, 16000)
    L, R = [], []; r = azar(88)
    for x0 in np.arange(-.72, .73, .12):
        for zz in (0, -.13, .13, -.27, .27):
            if (x0 / .8) ** 2 + (zz / .42) ** 2 > 1: continue
            p = ab(x0 + r.uniform(-.02, .02), zz); n = grad(bo, p); L.append(pon(M_('ache'), p + n * .048, -n if r.uniform() < .5 else n, r.uniform(0, 6), .75))
    varios('pm_ache', L)
    for x0 in XP[:-1] + .09:
        for e in (-.028, .028):
            for zz in (0, -.12, .12, -.24, .24):
                if ((x0 + e) / .82) ** 2 + (zz / .45) ** 2 > 1: continue
                p = apoya(fg, (x0 + e, .0, zz), (0, -1, 0)) if bo(x0 + e, 0, zz) > 0 else apoya(lambda *q: fg(*q), ab(x0 + e, zz) + np.array([0, -.03, 0]), (0, -1, 0)); n = grad(fg, p); R.append(pon(M_('rec'), p, n, x0 * 9, .62))
    varios('pm_rec', R)
    G3 = Rejilla([-1.7, -1.75, -.8], [1.7, -.42, .75], .017); x, y, z = G3.X, G3.Y, G3.Z; f = G3.lleno(); S = .175
    for j in range(-6, 7):
        for i in range(-4, 5):
            zz = j * S * .87; yy = -1.15 + i * S + (S / 2 if j % 2 else 0)
            if math.hypot(yy + 1.22, zz) > .8 or yy > -.62 or yy < -1.0: continue
            w = G3.ventana([-1.8, yy - .13, zz - .13], [1.8, yy + .13, zz + .13]); per = np.mod(x[w] / .34, 1); f[w] = mn(f[w], np.sqrt((y[w] - yy) ** 2 + (z[w] - zz) ** 2) - .07 + .012 * np.exp(-((per - .5) / .06) ** 2) - .004 * np.cos(per * 6.283))
    P('pm_fib', f, G3, 60000)
    Gn = Rejilla([.88, -.42, -.3], [1.55, -.1, .3], .012); P('pm_nucleo', (elip(Gn.X - 1.2, Gn.Y + .23 + 0 * Gn.X, Gn.Z, .26, .06, .17) + ru(Gn.X * 8, Gn.Y * 8, Gn.Z * 8, 89) * .008).astype(f32), Gn, 4000); L = []
    for m in ((-1.5, -.27, -.01, .075, -1.1, -.24, -.02, .07),): a = np.minimum(m[:3], m[4:7]) - .08; c = np.maximum(m[:3], m[4:7]) + .08; Gm = Rejilla(a, c, .006); L.append(malla(mito(Gm, m, .011, .042).astype(f32), Gm, 5000, 1))
    varios('pm_mitom', L)
# ── axón con mielina y sin mielina ──
XN = [-1.55, -.52, .52, 1.55]
def v_ax():
    G = Rejilla([-2.35, .12, -.5], [2.35, 1.2, .5], .0125); X, Y, Z = G.X, G.Y, G.Z; y0 = .62; oy = lambda x: .022 * np.sin(x * 1.7 + .4) + .012 * np.sin(x * 4.1); Y = Y - oy(X); d = np.sqrt((Y - y0) ** 2 + (Z - .015 * np.sin(X * 2.6)) ** 2); d = d * (1 - .07 * ru(X * 1.5, Y * 1.2, Z * 1.2, 90)); nod = G.lleno()
    for x in XN: nod = mn(nod, np.abs(X - x))
    ra = .118 + .03 * np.exp(-(nod / .05) ** 2); P('ax_axonM', (d - ra + ru(X * 5, Y * 5, Z * 5, 91) * .004).astype(f32), G, 14000); th = np.arctan2(Z, Y - y0); s = (d - .14) / .041 + th / (2 * math.pi); fin = .14 + .165 * np.clip((nod - .055) / .15, 0, 1) ** .55; P('ax_mielina', mx(mx((np.abs(np.mod(s, 1) - .5) - .36) * .041, d - fin), mx(.137 - d, .055 - nod)).astype(f32), G, 80000)
    # citoplasma y núcleo de la célula de Schwann, por fuera de la mielina: una célula por tramo
    P('ax_schwann', mx(sU(mx(np.abs(d - .322) - .016, .13 - nod), G.lleno() if False else np.minimum(np.minimum(elip(X - .02, Y - y0 - .34, Z, .2, .075, .13), elip(X + 1.06, Y - y0 - .34, Z, .2, .075, .13)), elip(X - 1.06, Y - y0 - .34, Z, .2, .075, .13)), .06), .31 - d + 0 * X).astype(f32), G, 34000)
    L = []
    for x in XN:
        for k in range(16): a = k * 2 * math.pi / 8; n = (0, math.sin(a), math.cos(a)); L.append(pon(M_('can'), np.array([x - .022 + .044 * (k // 8), y0 + oy(x), .015 * math.sin(x * 2.6)]) + np.array(n) * .149, n, k, .55))
    varios('ax_canM', L)
    G = Rejilla([-2.35, -1.32, -.62], [2.35, -.12, .6], .0135); X, Y, Z = G.X, G.Y, G.Z; y1 = -.55; LA = [(y1 + .13, 0, .125), (y1 - .22, -.2, .07), (y1 - .25, .2, .075), (y1 - .07, .33, .06)]; f = [np.sqrt((Y - a - .03 * np.sin(X * 1.6 + b * 9)) ** 2 + (Z - b) ** 2) - r for a, b, r in LA]
    P('ax_axonA', f[0].astype(f32), G, 9000); P('ax_otros', np.minimum(np.minimum(f[1], f[2]), f[3]).astype(f32), G, 16000)
    Y = Y - .03 * np.sin(X * 1.6); c = np.sqrt(((Y - y1 + .07) / .46) ** 2 + (Z / .51) ** 2) * .48 - .48 + ru(X * 2.5, Y * 2.5, Z * 2.5, 92) * .02; c = sU(c, elip(X - .75, Y - y1 + .5, Z, .3, .13, .2), .1); c = sX(c, np.abs(X - .1) - 2.0, .1)
    for q in f: c = sX(c, -(q - .022), .02)
    c = sX(c, (Y - y1 - .13), .05); P('ax_remak', c.astype(f32), G, 40000)
    L = []; r = azar(93)
    for i, x in enumerate(np.arange(-2.2, 2.21, .16)):
        for a in (1.57, .75, 2.4): n = (0, math.sin(a), math.cos(a)); L.append(pon(M_('can'), np.array([x + r.uniform(-.03, .03) + (.08 if a != 1.57 else 0), y1 + .13 + .03 * math.sin(x * 1.6), 0]) + np.array(n) * .123, n, i, .55))
    varios('ax_canA', L)
# ── canales de la membrana, en sección ──
CN = {'na': (-1.02, .18), 'k': (-.42, .78), 'f': (1.2,), 'b': (1.62,)}
def v_ca():
    G = Rejilla([-1.4, -.17, -.47], [2.0, .17, .04], .0066); X, Y, Z = G.X, G.Y, G.Z; on = ru(X * 1.6, 0 * Y, Z * 1.6, 94) * .018; Y = Y - on; s = .06
    a = np.mod(X, s) - s / 2; b = np.mod(Z, s * .866 * 2); b1 = np.minimum(b, s * 1.732 - b); a2 = np.mod(X + s / 2, s) - s / 2; b2 = np.abs(b - s * .866); q = np.minimum(a * a + b1 * b1, a2 * a2 + b2 * b2); cab = np.sqrt(q + (np.abs(Y) - .1) ** 2) - .029
    av = np.abs(Y); on2 = .006 * np.sin(Y * 75 + np.floor(X / s) * 2.1); col = np.minimum(np.sqrt((a - .0135 - on2) ** 2 + b1 ** 2), np.sqrt((a + .0135 - on2) ** 2 + b1 ** 2)) - .0088; col = mx(col, mx(av - .1, .010 - av)); mac = mx(av - .098, Z + .035)
    reg = np.maximum(np.abs(X - .3) - 1.62, np.maximum(Z - .034, -Z - .43)); hue = G.lleno()
    for k in CN:
        for x in CN[k]: hue = mn(hue, np.sqrt((X - x) ** 2 + Z ** 2) - {'na': .168, 'k': .154, 'f': .108, 'b': .165}[k])
    P('ca_memb', mx(mx(mn(sU(cab, mac, .012), sU(cab, col, .01)), reg), -hue).astype(f32), G, 170000, 1)
    def canal(n, R, r, alto, bajo, poro, puerta):
        """canal en estado abierto; el cierre de la compuerta lo hace la página acercando la pared al eje"""
        def f(x, y, z):
            d = np.full(x.shape, 9., f32)
            for i in range(n): a = (i + .5) * 2 * math.pi / n; c, s_ = math.cos(a), math.sin(a); d = sU(d, cap(x, y, z, (c * R * 1.05, alto - r, s_ * R * 1.05, r, c * R * .95, -bajo + r, s_ * R * .95, r * .96)), .03); d = sU(d, elip(x - c * R * 1.2, y - alto + .01, z - s_ * R * 1.2, r * .9, r * .7, r * .9), .02)
            d = sU(d, cap(x, y, z, (0, alto - r * 1.5, 0, R * 1.02, 0, -bajo + r * 1.5, 0, R * .98)), .02); q = np.sqrt(x * x + z * z); p = poro + .045 * np.clip((y - alto * .45) / (alto * .6), 0, 1) ** 1.3 + .035 * np.clip((-y - bajo * .55) / (bajo * .5), 0, 1) ** 1.3; return sX(d, -(q - p), .012) + ru(x * 26, y * 26, z * 26, 95) * .0035
        return f
    def pz(f, r, h, t): G = Rejilla([-q for q in r], r, h); return malla(f(G.X, G.Y, G.Z).astype(f32), G, t, 1)
    m = pz(canal(4, .088, .066, .175, .185, .021, 0), (.19, .21, .19), .0068, 14000); varios('ca_na', [pon(m, (x, 0, 0)) for x in CN['na']]); m = pz(canal(4, .08, .06, .15, .165, .0185, 0), (.17, .19, .17), .0068, 13000); varios('ca_k', [pon(m, (x, 0, 0)) for x in CN['k']]); m = pz(canal(2, .045, .05, .125, .135, .0145, 0), (.13, .16, .11), .0062, 8000); varios('ca_fuga', [pon(m, (x, 0, 0)) for x in CN['f']])
    # compuerta de inactivación del canal de sodio: bola con su cadena, colgada junto a la boca de dentro
    m = pz(lambda x, y, z: sU(elip(x, y, z, .036, .033, .036) + ru(x * 40, y * 40, z * 40, 96) * .003, cap(x, y, z, (.02, .015, 0, .010, .075, .055, 0, .009)), .015), (.11, .08, .05), .0058, 1500); varios('ca_inac', [pon(m, (x + .07, -.262, -.002)) for x in CN['na']])
    def bom(x, y, z):
        d = sU(elip(x, y - .02, z, .105, .2, .1), elip(x + .02, y + .19, z, .135, .11, .12), .05); d = sU(d, elip(x - .06, y + .24, z + .02, .085, .09, .09), .04); d = sU(d, elip(x + .03, y - .2, z, .07, .075, .07), .03); return sX(d, -(elip(x - .01, y - .02, z, .034, .075, .045)), .02) + ru(x * 22, y * 22, z * 22, 97) * .006
    varios('ca_bomba', [pon(pz(bom, (.2, .36, .17), .0078, 13000), (x, 0, 0)) for x in CN['b']])
# ── dos neuronas conectadas ──
def arbol(r, p, d, R, L, niv, S, E, lim=.02, dens=26):
    """ramas que se bifurcan; S = segmentos, E = espinas"""
    p = np.array(p, float); d = nrm(d); n = 5; paso = L / n
    for i in range(n):
        q = p + d * paso; R2 = max(R * .94, lim); S.append((*p, R, *q, R2)); d2 = nrm(d + r.normal(size=3) * [.16, .16, .13] + [0, .03, 0])
        if niv < 3 or R < .08:
            for _ in range(int(paso * dens)):
                t = r.uniform(); c = p + (q - p) * t; v = nrm(np.cross(d, r.normal(size=3))); rr = R + (R2 - R) * t; l = r.uniform(.045, .075); E.append((*(c + v * rr * .7), .011, *(c + v * (rr + l * .55)), .009)); E.append((*(c + v * (rr + l * .55)), .009, *(c + v * (rr + l)), r.uniform(.019, .028)))
        p, d, R = q, d2, R2
    if niv > 0:
        e = nrm(np.cross(d, r.normal(size=3) * [1, 1, .5])); a = r.uniform(.42, .62)
        for s in (1, -1): arbol(r, p, d * math.cos(a) + e * s * math.sin(a) * r.uniform(.8, 1.1), R * .76, L * r.uniform(.72, .92), niv - 1, S, E, lim, dens)
def v_ne():
    C1 = np.array([-2.05, .55, 0]); C2 = np.array([2.35, -.75, 0]); r = azar(101); S1, E1, S2, E2 = [], [], [], []
    for d, L, n in (((-.25, 1, .05), .62, 3), ((-1, .28, .3), .5, 2), ((-.9, -.6, -.2), .46, 2), ((-.15, -1, .25), .42, 2), ((.55, .85, -.35), .44, 2)): d = nrm(d); arbol(r, C1 + d * .3, d, .115 if n < 3 else .15, L, n, S1, E1)
    for d, L, n in (((-.9, .62, .1), .5, 2), ((-.12, 1, -.2), .52, 2), ((.9, .55, .2), .5, 2), ((-1, -.35, .12), .5, 2), ((.45, -.95, -.3), .42, 2)): d = nrm(d); arbol(r, C2 + d * .3, d, .12, L, n, S2, E2)
    def soma(x, y, z, c, sem): return elip(x - c[0], y - c[1], z - c[2], .36, .33, .31) + ru((x - c[0]) * 4, (y - c[1]) * 4, (z - c[2]) * 4, sem) * .022
    AX = curva([(-1.72, .33, 0, .13), (-1.52, .2, .02, .075), (-1.2, .06, .03, .05), (-.7, -.1, .03, .05), (-.1, -.12, .0, .05), (.5, .02, 0, .05), (.95, .08, 0, .05)], 8)
    for nom, C_, S_, E_, sem in (('ne_1', C1, S1, E1, 102), ('ne_2', C2, S2, E2, 103)):
        lo = np.array([min(min(s[q], s[q + 4]) for s in S_) for q in range(3)]) - .14; hi = np.array([max(max(s[q], s[q + 4]) for s in S_) for q in range(3)]) + .14; lo = np.minimum(lo, C_ - .45); hi = np.maximum(hi, C_ + .5); G = Rejilla(lo, hi, .0165); X, Y, Z = G.X, G.Y, G.Z; w = np.sqrt((X - C_[0]) ** 2 + (Y - C_[1]) ** 2 + (Z - C_[2]) ** 2)
        so = soma(X, Y, Z, C_, sem).astype(f32); D = tubos(G, S_, .035, None, .004, 9); co = [(C_[0] + .2, C_[1] - .13, 0, .17, C_[0] + .36, C_[1] - .24, 0, .085), (C_[0] + .36, C_[1] - .24, 0, .085, C_[0] + .56, C_[1] - .37, .02, .052)] if sem == 102 else [(C_[0] + .18, C_[1] - .16, 0, .16, C_[0] + .3, C_[1] - .33, 0, .08), (C_[0] + .3, C_[1] - .33, 0, .08, C_[0] + .42, C_[1] - .55, .02, .05)]
        c = tubos(G, co, .08); T = sU(sU(so, D, .1), c, .1); esf = w - .44; ladoc = (X - C_[0]) * .8 - (Y - C_[1]) * .6 - .29; P(nom + 'soma', mx(cascara(mx(T, -9), .035), mx(esf, ladoc)).astype(f32), G, 14000); con = mx(mx(T, .005 - ladoc), mx(c - .05, -9)); P(nom + 'cono', con.astype(f32), G, 3500); P(nom + 'dend', mx(T, mx(.446 - w, -(c - .05) if True else 0)).astype(f32), G, 52000, 1); g_ = Rejilla(lo, hi, .0115 if False else .013); P(nom + 'esp', tubos(g_, E_, .012, margen=.05), g_, 48000, 1)
        Gn = Rejilla(C_ - .24, C_ + .24, .009); d = elip(Gn.X - C_[0] + .02, Gn.Y - C_[1] - .01, Gn.Z - C_[2], .17, .165, .16); P(nom + 'nucleo', np.minimum(mx(cascara(d, .014), -9), np.sqrt((Gn.X - C_[0]) ** 2 + (Gn.Y - C_[1] - .03) ** 2 + (Gn.Z - C_[2]) ** 2) - .05).astype(f32), Gn, 5000)
    # axón, ramas terminales y botones sobre la segunda neurona
    todo = np.array(S2); bl = lambda p: min(cap(*p, s) for s in S2); fin = AX[-1, :3]; cand = [s for s in S2 if s[4] < C2[0] + .05 and s[7] > .035]; r2 = azar(104); DES = []
    for s in sorted(cand, key=lambda s: s[0])[::max(1, len(cand) // 9)]:
        q = (np.array(s[:3]) + np.array(s[4:7])) / 2; v = nrm(fin - q + np.array([0, .25, .15 * r2.normal()])); p = q + v * ((s[3] + s[7]) / 2 + .055)
        if not DES or min(np.linalg.norm(p - e[0]) for e in DES) > .22: DES.append((p, v))
    DES = DES[:7]; p = C2 + nrm([-.75, .6, .35]) * .42; DES.append((p, nrm(p - C2))); G = Rejilla([-2.0, -1.9, -.8], [2.5, 1.0, .8], .0125); axs = segs(AX[AX[:, 0] > -1.5]); tr = []
    for p, v in DES: m = fin * .45 + p * .55 + v * .16; tr += segs(curva([(*fin, .046), (*m, .03), (*(p + v * .09), .026), (*(p + v * .02), .03)], 6))
    P('ne_axon', tubos(G, axs + tr, .03, None, .003, 8), G, 30000, 1); f = G.lleno()
    for p, v in DES: w = G.ventana(p - .16, p + .16); f[w] = mn(f[w], elip(G.X[w] - p[0], G.Y[w] - p[1], G.Z[w] - p[2], .072, .06, .07) + ru(G.X[w] * 12, G.Y[w] * 12, G.Z[w] * 12, 105) * .006)
    P('ne_boton', f, G, 6000, 1); s = AX[(AX[:, 0] > -1.25) & (AX[:, 0] < .93)]; l = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(s[:, :3], axis=0), axis=1))]); tot = l[-1]; f = G.lleno(); N = 4; NOD = []
    for k in range(N):
        a, b = tot * k / N + .03, tot * (k + 1) / N - .03; t = np.linspace(a, b, 12); Q = [np.interp(t, l, s[:, q]) for q in range(3)]; rr = .105 * np.minimum(1, .62 + np.minimum(t - a, b - t) / .09 * .38); f = mn(f, tubos(G, segs(np.stack(Q + [rr], 1)), 0, None, .004, 12))
        if k: NOD.append([float(np.interp(tot * k / N, l, s[:, q])) for q in range(3)])
    P('ne_mielina', f, G, 16000)
    # oligodendrocito, unido a dos tramos de mielina; y astrocito
    m1 = [float(np.interp(tot * (1.5) / N, l, s[:, q])) for q in range(3)]; m2 = [float(np.interp(tot * 2.5 / N, l, s[:, q])) for q in range(3)]; o = np.array([(m1[0] + m2[0]) / 2, .62, .12]); G3 = Rejilla([o[0] - 1, -.3, -.4], [o[0] + 1, 1.25, .6], .0125); f = (elip(G3.X - o[0], G3.Y - o[1], G3.Z - o[2], .17, .15, .15) + ru(G3.X * 6, G3.Y * 6, G3.Z * 6, 106) * .012).astype(f32); rr = [(*o, .06, *(o + [.32, .3, .05]), .02), (*o, .06, *(o + [-.35, .28, -.08]), .02), (*o, .05, *(o + [.05, .42, -.1]), .018)]
    for m in (m1, m2): rr += segs(curva([(*o, .07), (m[0], (m[1] + o[1]) / 2 + .1, .08, .032), (m[0], m[1] + .12, .02, .045), (m[0], m[1] + .09, .0, .07)], 5))
    P('ne_oligo', tubos(G3, rr, .07, f), G3, 9000); a0 = np.array([.35, -1.25, .05]); G4 = Rejilla([-.75, -2.1, -.75], [1.65, -.25, .8], .0145); f = (elip(G4.X - a0[0], G4.Y - a0[1], G4.Z - a0[2], .19, .17, .17) + ru(G4.X * 6, G4.Y * 6, G4.Z * 6, 107) * .02).astype(f32); S = []; r = azar(108)
    for i in range(11): d = nrm(r.normal(size=3) * [1, 1, .55]); arbol(r, a0 + d * .1, d, .062, r.uniform(.26, .4), 2, S, [], .010, 0)
    S = [s for s in S if s[4] < 1.6 and s[5] < -.3]; dst = DES[len(DES) // 2][0]; S += segs(curva([(*a0, .07), (*(a0 * .5 + dst * .5 + [0, -.12, .05]), .035), (*(dst + [-.05, -.1, .04]), .04)], 6)); P('ne_astro', tubos(G4, S, .05, f), G4, 26000, 1); print('NE', dict(axon=np.round(AX[::6, :3], 3).tolist(), nodos=np.round(NOD, 3).tolist(), botones=[np.round(d[0], 3).tolist() for d in DES]))
os.makedirs(TR, exist_ok=True); TODAS = ['ne', 'ax', 'ca', 'ad', 'as', 'aa', 'dd', 'el', 'pm', 'ei']
for v in (VIS or TODAS):
    if v == '-': continue
    t = time.time(); PZ = {}; REP = {}; MOL = {}; print('==', v, flush=True); globals()['v_' + v](); np.savez(os.path.join(TR, v + '.npz'), **{k + s: a for k, (V, T) in PZ.items() for s, a in (('.V', V.astype(f32)), ('.T', T.astype(np.int32)))}, **{k + s: a for k, (V, T) in MOL.items() for s, a in (('.V', V.astype(f32)), ('.T', T.astype(np.int32)))}); json.dump(REP, open(os.path.join(TR, v + '.json'), 'w')); print('  ', sum(len(m[1]) for m in PZ.values()), 'triángulos,', round(time.time() - t), 's', flush=True)
bpy.ops.wm.read_factory_settings(use_empty=True); n = 0; HE = set(); RP = {}
for v in TODAS:
    f = os.path.join(TR, v + '.npz')
    if not os.path.exists(f): continue
    D = np.load(f); RP.update({k: [m, [round(x, 4) for q in L for x in q]] for k, (m, L) in json.load(open(f[:-4] + '.json')).items()})
    for k in sorted({q[:-2] for q in D.files}):
        if k in HE: continue
        HE.add(k); V = D[k + '.V'] * K; T = D[k + '.T']; vol = np.einsum('ij,ij->i', V[T[:, 0]], np.cross(V[T[:, 1]], V[T[:, 2]])).sum(); T = T if vol > 0 else T[:, ::-1]; n += len(T)
        me = bpy.data.meshes.new(k); me.from_pydata(np.stack([V[:, 0], -V[:, 2], V[:, 1]], 1).tolist(), [], T.tolist()); me.polygons.foreach_set('use_smooth', [True] * len(T)); me.validate(); me.update(); bpy.context.scene.collection.objects.link(bpy.data.objects.new(k, me))
SAL = os.path.join(RAIZ, 'disecar', 'modelos', 'sinapsis.glb'); json.dump(RP, open(SAL[:-4] + '_rep.json', 'w'), separators=(',', ':')); bpy.ops.export_scene.gltf(filepath=SAL, export_format='GLB', export_yup=True, export_apply=False, export_materials='NONE', export_normals=False, export_draco_mesh_compression_enable=True, export_draco_mesh_compression_level=7, export_draco_position_quantization=13); print('GLB', n, 'triángulos', os.path.getsize(SAL), 'bytes;', len(RP), 'listas de piezas repetidas')
