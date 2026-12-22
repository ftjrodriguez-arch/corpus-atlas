#!/usr/bin/env python3
"""B11.4 · Sinapsis (esquema ampliado, NO a escala) con Blender: construye micro/sinapsis.glb y micro/sinapsis.json. Sin primitivas.

Uso (desde la raíz del repositorio):
  "X:/software/Blender 5.2/blender.exe" -b -P tools/neuro/sinapsis.py -- micro

Método (el de tools/neuro/neurona.py, de donde se importan los ayudantes): ninguna pieza sale de un cubo, una esfera o un cilindro de Blender. Todo se calcula con numpy y se pasa
a Blender con from_pydata:
  · botón presináptico, espina postsináptica, célula de Schwann, astrocito y mitocondrias: superficies de radio variable por dirección (con ruido y abultamientos), abiertas hacia el
    observador para ver el interior (corte), con dos hojas (membrana de doble capa sugerida) unidas por el borde;
  · vesículas: superficie casi esférica con irregularidad, con DOS formas más (poro en omega y fusión con la membrana) como objetivos de forma (morph) de la misma malla;
  · receptores y canales: barriles con lóbulos (subunidades), poro central y objetivo de forma «abierto»; el complejo SNARE es una hélice de cuatro cintas retorcidas (esquema, sin
    estructura atómica: eso es B11.5); anticuerpo y toxina: tubos y lóbulos;
  · membrana de la fibra muscular con pliegues sinápticos, lámina basal, miofibrillas.
Cada pieza lleva su pivote (la página la coloca ahí y la anima). Semilla fija. Unidades de esquema (≈ «µm de esquema»): el tamaño relativo NO es el real y la escena lo dice.
Sistema: (x, y, z) del esquema; Blender (X, Y, Z) = (x, −z, y), el exportador glTF (y arriba) devuelve el esquema.
Vistas: 1 química (sinapsis central), 2 placa motora, 3 eléctrica (uniones en hendidura). Piezas con prefijo s1_, s2_, s3_; tpl_ = plantillas (molécula, ion, anticuerpo, toxina).
"""
import json, math, os, sys, importlib.util
import numpy as np
import bpy

AQUI = os.path.dirname(os.path.abspath(__file__))
_sp = importlib.util.spec_from_file_location('neurona_ayudas', os.path.join(AQUI, 'neurona.py'))
NE = importlib.util.module_from_spec(_sp); _sp.loader.exec_module(NE)
nrm, smooth_path, frames, Malla, tubo, ruido, cuerpo, crece = NE.nrm, NE.smooth_path, NE.frames, NE.Malla, NE.tubo, NE.ruido, NE.cuerpo, NE.crece
SAL = sys.argv[sys.argv.index('--') + 1] if '--' in sys.argv else 'micro'
RR = np.random.default_rng(1104)

# ───────────────────────── piezas ─────────────────────────
PZ = {}; LAB = []; SIT = {}
def pieza(nombre, vista, es, en, color, op=1.0, rol='', piv=(0., 0., 0.)):
    m = Malla(); PZ[nombre] = dict(m=m, meta=dict(v=vista, es=es, en=en, c=color, op=op, rol=rol, o=[float(x) for x in piv]), morph={})
    return m
def lab(v, k, p, q): LAB.append(dict(v=v, k=k, p=p, q=[float(x) for x in q]))
def rotacion(eje, ang=0.0):
    """Matriz que lleva +y al eje dado y gira ang alrededor de él."""
    y = nrm(np.asarray(eje, float)); a = np.array([1., 0, 0]) if abs(y[0]) < .9 else np.array([0, 0, 1.]); x = nrm(np.cross(a, y)); z = np.cross(x, y)
    c, s = math.cos(ang), math.sin(ang); x2 = x * c + z * s; z2 = -x * s + z * c
    return np.stack([x2, y, z2], 1)

# ───────────────────────── superficies ─────────────────────────
def cuenco(m, c, R, seed, zcut=.25, piso=None, techo=None, t=1.3, nu=48, nv=28, abult=(), rug=.07, eje=(0, 0, -1), ang=None, borde=.10):
    """Superficie de dos hojas (membrana de doble capa) de radio variable por dirección, abierta hacia +z (corte) o cubriendo un casquete de ángulo ang alrededor de eje.
    piso/techo: plano horizontal (la cara sináptica) que aplana esa zona, con un relieve suave."""
    c = np.asarray(c, float); R = np.asarray(R, float); Rm = np.asarray(eje, float); Rm = rotacion(Rm)   # +y local → eje
    pmax = math.acos(-zcut) if ang is None else ang
    th = np.linspace(0, 2 * math.pi, nu, endpoint=False)
    rr = np.random.default_rng(seed + 5); ph0 = rr.uniform(0, 6.28, 3)
    pm = pmax * (1 + borde * (np.sin(2 * th + ph0[0]) * .6 + np.sin(3 * th + ph0[1]) * .4))
    Do = []
    for i in range(nv):
        f = i / (nv - 1)
        for j in range(nu):
            p = f * pm[j]
            d = np.array([math.sin(p) * math.cos(th[j]), math.cos(p), math.sin(p) * math.sin(th[j])]) @ Rm.T
            Do.append(d)
    D = np.array(Do)
    r = 1 + ruido(D, 5, rug, seed)
    for (dr, amp, ap) in abult:
        r = r + amp * np.exp(-(1 - D @ nrm(np.asarray(dr, float))) / ap)
    P = c + D * r[:, None] * R
    Pin = P + t * nrm(c - P)
    if piso is not None:
        relieve = .55 * ruido(D, 4, 1.0, seed + 3)
        cl = P[:, 1] < piso + relieve; P[cl, 1] = piso + relieve[cl]; Pin[:, 1] = np.where(cl, P[:, 1] + t, Pin[:, 1])
    if techo is not None:
        relieve = .55 * ruido(D, 4, 1.0, seed + 3)
        cl = P[:, 1] > techo + relieve; P[cl, 1] = techo + relieve[cl]; Pin[:, 1] = np.where(cl, P[:, 1] - t, Pin[:, 1])
    V = np.vstack([P, Pin]); n = nu * nv; F = []
    for i in range(nv - 1):
        for j in range(nu):
            a, b, cc, d = i * nu + j, i * nu + (j + 1) % nu, (i + 1) * nu + (j + 1) % nu, (i + 1) * nu + j
            F += [(a, b, cc), (a, cc, d), (n + a, n + cc, n + b), (n + a, n + d, n + cc)]
    o = (nv - 1) * nu
    for j in range(nu):   # borde: une la hoja externa con la interna
        a, b = o + j, o + (j + 1) % nu
        F += [(a, n + b, b), (a, n + a, n + b)]
    m.add(V, F)
    return D, P

def cuenco_post(m, c, R, seed, zcut=.25, techo=-4.0, t=1.3, nu=44, nv=26, abult=(), rug=.07):
    """Espina o fibra: como cuenco, pero con la cara sináptica ARRIBA (techo plano) y el polo hacia abajo."""
    return cuenco(m, c, R, seed, zcut, techo=techo, t=t, nu=nu, nv=nv, abult=abult, rug=rug, eje=(0, 0, -1))

def cuerpo_tr(m, c, R, esc=(1, 1, 1), abult=(), seed=0, nu=24, nv=16, rug=.08):
    return cuerpo(m, c, R, esc, abult, nu=nu, nv=nv, rug=rug, semilla=seed)

def vesicula(r, seed, H=7.2, nu=20, nv=13):
    """Vesícula con la membrana irregular, centrada en el origen. Devuelve vértices base y los dos objetivos de forma:
    omega (cuello y poro hacia la membrana, situada a H por debajo del centro) y fusión (aplastada en la membrana)."""
    rows = []; T = []
    for i in range(nv + 1):
        ph = math.pi * i / nv
        for j in range(nu):
            th = 2 * math.pi * j / nu
            rows.append((math.sin(ph) * math.cos(th), math.cos(ph), math.sin(ph) * math.sin(th))); T.append(i / nv)
    D = np.array(rows); T = np.array(T)
    rg = np.random.default_rng(seed + 77)
    ax = np.array([rg.uniform(.9, 1.12), rg.uniform(.82, 1.0), rg.uniform(.92, 1.15)])        # achatada o alargada, nunca esfera
    rad = 1 + ruido(D, 6, .12, seed) + ruido(D * 2.6, 6, .05, seed + 9)                        # ondulación y bultos pequeños (proteínas de membrana)
    dn = nrm(rg.normal(size=3)); rad = rad - .16 * np.exp(-(1 - D @ dn) / .16)                  # una hendidura suave
    base = D * rad[:, None] * ax * r
    base[T >= .999, 0] *= 0.03; base[T >= .999, 2] *= 0.03   # polo inferior cerrado (la base es una esfera irregular completa)
    V0 = base.copy()
    # omega: el casquete inferior baja hasta la membrana y se estrecha en un cuello que se ensancha en el poro
    s = np.clip((T - .42) / .58, 0, 1); s = s * s * (3 - 2 * s)
    kk = 1 - .62 * np.sin(math.pi * np.clip((T - .5) / .5, 0, 1) ** .8)
    V1 = base.copy(); V1[:, 1] = base[:, 1] - (H - r) * s
    V1[:, 0] *= kk; V1[:, 2] *= kk
    pol = T >= .999; ang = np.repeat(np.linspace(0, 2 * math.pi, nu, endpoint=False)[None, :], nv + 1, 0).reshape(-1)
    V1[pol, 0] = 2.9 * np.cos(ang[pol]) * (1 + .1 * np.sin(3 * ang[pol])); V1[pol, 2] = 2.9 * np.sin(ang[pol]) * (1 + .1 * np.sin(3 * ang[pol])); V1[pol, 1] = -H
    # fusión: pasa a formar parte de la membrana (pastilla plana irregular)
    V2 = base.copy(); V2[:, 1] = -H + (base[:, 1] + r) * .13 * (1 + .3 * np.sin(2 * ang)); V2[:, 0] *= 1.55; V2[:, 2] *= 1.55
    V2[pol, 0] = 4.6 * np.cos(ang[pol]) * (1 + .12 * np.sin(2 * ang[pol] + 1)); V2[pol, 2] = 4.6 * np.sin(ang[pol]) * (1 + .12 * np.sin(2 * ang[pol] + 1)); V2[pol, 1] = -H
    F = []
    for i in range(nv):
        for j in range(nu):
            a, b, c2, d = i * nu + j, i * nu + (j + 1) % nu, (i + 1) * nu + (j + 1) % nu, (i + 1) * nu + j
            F += [(a, b, c2), (a, c2, d)]
    return V0, V1, V2, F

def canal(n, ro, ri, h, seed, nu=20, nh=8, cierre=.28, abre=.9, lob0=.27):
    """Barril con n lóbulos (subunidades), brida hacia el extremo +y (dominio extracelular) y un poro central cuya cintura se cierra (base) o se abre (objetivo «abierto»).
    Eje +y, desde y=0 hasta y=h, centrado en x=z=0. Devuelve (V, V_abierto, F)."""
    rr = np.random.default_rng(seed); f0 = rr.uniform(0, 6.28, 2); V = []; Va = []; F = []
    th = np.linspace(0, 2 * math.pi, nu, endpoint=False)
    for cara in range(2):
        for k in range(nh):
            u = k / (nh - 1); y = h * u
            fl = 1 + .34 * math.exp(-((u - .88) / .16) ** 2) - .20 * math.exp(-((u - .38) / .20) ** 2)
            for j in range(nu):
                lob = 1 + lob0 * math.cos(n * th[j]) + .05 * math.sin(2 * th[j] + f0[0] + 5 * u)
                if cara == 0:
                    r = ro * fl * lob; V.append((r * math.cos(th[j]), y, r * math.sin(th[j]))); Va.append((r * 1.07 * math.cos(th[j]), y, r * 1.07 * math.sin(th[j])))
                else:
                    cint = ri * (cierre + (1 - cierre) * min(1, abs(2 * u - 1.05) ** 1.6 * 2.2)); cint2 = ri * (abre + (1 - abre) * min(1, abs(2 * u - 1.05) ** 1.6 * 1.6))
                    mod = 1 + .10 * math.cos(n * th[j] + 0.5)
                    V.append((cint * mod * math.cos(th[j]), y, cint * mod * math.sin(th[j]))); Va.append((cint2 * mod * 1.0 * math.cos(th[j]), y, cint2 * mod * math.sin(th[j])))
    N = nh * nu
    for cara in range(2):
        for k in range(nh - 1):
            for j in range(nu):
                a, b, c, d = cara * N + k * nu + j, cara * N + k * nu + (j + 1) % nu, cara * N + (k + 1) * nu + (j + 1) % nu, cara * N + (k + 1) * nu + j
                F += [(a, b, c), (a, c, d)] if cara == 0 else [(a, c, b), (a, d, c)]
    for k in (0, nh - 1):   # bordes: unen pared externa e interna
        for j in range(nu):
            a, b = k * nu + j, k * nu + (j + 1) % nu
            F += [(a, b, N + b), (a, N + b, N + a)] if k == 0 else [(a, N + b, b), (a, N + a, N + b)]
    return np.array(V), np.array(Va), F

def poner(V, c, rot=None, esc=1.0):
    V = np.asarray(V, float) * esc
    if rot is not None: V = V @ np.asarray(rot).T
    return V + np.asarray(c, float)

def snare(h, seed, vueltas=1.4, rot=0.0, roto=False):
    """Complejo SNARE (esquema): cuatro cintas (tubos finos) retorcidas en hélice de y=0 (membrana) a y=h (vesícula); si roto: dos mitades separadas por un hueco."""
    rr = np.random.default_rng(seed); m = Malla(); n = 18
    for k in range(4):
        ph = k * math.pi / 2 + rot
        ys = np.linspace(0, h, n); tw = vueltas * 2 * math.pi * ys / h
        rad = .85 + .12 * np.sin(3 * ys / h * math.pi + k)
        P = np.stack([rad * np.cos(tw + ph), ys, rad * np.sin(tw + ph)], 1) + rr.normal(size=(n, 3)) * .05
        if not roto:
            tubo(m, P, .24 + .05 * np.sin(ys * 1.7 + k), 6)
        else:
            c1 = int(n * .42); c2 = int(n * .60)
            tubo(m, P[:c1], .24, 6); tubo(m, P[c2:], .24, 6)
            if k % 2 == 0: tubo(m, P[c1:c1 + 3] + [0.9 * (1 if k == 0 else -1), -.2, .4], .19, 5)   # fragmentos sueltos
    return m

# ───────────────────────── plantillas de moléculas ─────────────────────────
def plantillas():
    mol = pieza('tpl_molecula', 0, 'Neurotransmisor', 'Neurotransmitter', '#fde047')
    for k, (c, r) in enumerate([((0, 0, 0), 1.0), ((.95, .35, .2), .72), ((-.55, .7, -.4), .66)]):
        cuerpo_tr(mol, c, r, (1, .95, 1.05), (), 70 + k, nu=12, nv=8, rug=.10)
    ion = pieza('tpl_ion', 0, 'Ion', 'Ion', '#e2e8f0')
    cuerpo_tr(ion, (0, 0, 0), .62, (1, 1.05, .95), (), 81, nu=10, nv=7, rug=.10)
    # anticuerpo (Y): vástago y dos brazos con extremos engrosados
    ac = pieza('tpl_anticuerpo', 0, 'Anticuerpo', 'Antibody', '#f0abfc')
    tubo(ac, smooth_path([(0, -4.2, 0), (.1, -2.4, .1), (0, -.6, 0)], 8), np.linspace(.62, .75, 8), 7)
    for s in (-1, 1):
        tubo(ac, smooth_path([(0, -.6, 0), (s * 1.4, 1.0, .1), (s * 2.9, 2.9, 0), (s * 3.4, 4.3, .1)], 10), np.linspace(.72, .58, 10), 7)
        cuerpo_tr(ac, (s * 3.5, 4.8, .1), .95, (1, 1.15, 1), (), 90 + (s > 0), nu=12, nv=8, rug=.08)
    # bloqueante del receptor (curare, esquema): casquete aplanado con dos lóbulos que tapa la boca del receptor, como el anticuerpo de la miastenia
    bl = pieza('tpl_bloqueante', 0, 'Bloqueante del receptor', 'Receptor blocker', '#cbd5e1')
    cuerpo_tr(bl, (0, 0, 0), 4.5, (1, .5, 1), [((0, 1, 0), .12, .3)], 97, nu=26, nv=16, rug=.09)
    for sg, (dx, dz) in enumerate([(2.6, 1.4), (-2.2, -1.9)]):
        cuerpo_tr(bl, (dx, 2.0, dz), 1.7, (1, .9, 1), (), 98 + sg, nu=14, nv=9, rug=.10)
    # toxina botulínica: dos lóbulos unidos por un puente (cadena pesada y cadena ligera, esquema)
    tx = pieza('tpl_toxina', 0, 'Toxina botulínica', 'Botulinum toxin', '#a3e635')
    cuerpo_tr(tx, (0, 0, 0), 2.9, (1.2, .9, 1), [((1, 0, 0), .25, .2)], 95, nu=24, nv=16, rug=.11)
    cuerpo_tr(tx, (4.1, .9, .3), 2.1, (1, 1.1, .9), (), 96, nu=22, nv=14, rug=.11)
    tubo(tx, smooth_path([(2.4, .2, 0), (3.1, .6, .2), (3.6, .9, .3)], 6), 1.0, 7)

# ───────────────────────── escena base de botón y receptores ─────────────────────────
DOCK = {1: [(-18., 2.), (2., -3.), (20., 2.)], 2: [(-34., 0.), (-2., 0.), (30., 0.)]}   # (x, z) de las vesículas acopladas; el gap vesícula→membrana es 2,2
YM = 9.0                       # plano de la membrana presináptica (hoja media)
YP = -9.0                      # plano de la membrana postsináptica (hoja media); la hendidura queda entre YP y YM (exagerada: sin cifras)
RV = 5.0                       # radio de la vesícula
YD = YM + RV + 2.2             # centro de la vesícula acoplada
YH = YM + RV + 11.0            # centro cuando todavía no se ha acoplado

def vesiculas(vista, pref):
    for k, (x, z) in enumerate(DOCK[vista]):
        nom = '%sves_%s' % (pref, 'abc'[k]); m = pieza(nom, vista, 'Vesícula sináptica', 'Synaptic vesicle', '#fcd34d', .5, 'ves', (x, YD, z))
        V0, V1, V2, F = vesicula(RV, 300 + k + 10 * vista, H=YD - YM)
        m.add(V0 + [x, YD, z], F); PZ[nom]['morph'] = {'omega': V1 + [x, YD, z], 'fusion': V2 + [x, YD, z]}
        # poro (anillo irregular, aparece al abrirse)
        pn = '%sporo_%s' % (pref, 'abc'[k]); pm = pieza(pn, vista, 'Poro de fusión', 'Fusion pore', '#fef3c7', 1.0, 'poro', (x, YM, z))
        th = np.linspace(0, 2 * math.pi, 26); r = 3.1 + .35 * np.sin(3 * th + k)
        P = np.stack([x + r * np.cos(th), np.full_like(th, YM), z + r * np.sin(th)], 1)
        tubo(pm, P, .42 + .12 * np.sin(2 * th + k), 7, cap0=False, cap1=False)
        # SNARE (completo y cortado), con el origen en la membrana
        for roto in (False, True):
            sn = '%ssnare_%s%s' % (pref, 'abc'[k], '_roto' if roto else ''); sm = pieza(sn, vista, 'Complejo SNARE' + (' cortado' if roto else ''), 'SNARE complex' + (' (cleaved)' if roto else ''), '#86efac' if not roto else '#fca5a5', 1.0, 'snare', (x, YM, z))
            sm.add(snare(7.0, 400 + k, 1.4, k, roto).arr() + [x, YM, z], snare(7.0, 400 + k, 1.4, k, roto).F)
        SIT.setdefault('ves%d' % vista, []).append(dict(n=nom, x=x, z=z, r=RV, yd=YD, yh=YH, ym=YM, snare=sn.replace('_roto', ''), poro=pn))

def reserva(vista, pref, cx, cy, cz, n, rx, ry, rz, seed):
    """Reserva de vesículas (sin animar): n vesículas irregulares repartidas por el botón, en una sola pieza."""
    rr = np.random.default_rng(seed); m = pieza(pref + 'reserva', vista, 'Vesículas de reserva', 'Reserve vesicles', '#fcd34d', .5, 'reserva'); pts = []
    tries = 0
    while len(pts) < n and tries < 4000:
        tries += 1; p = np.array([cx + rr.uniform(-rx, rx), cy + rr.uniform(-ry, ry), cz + rr.uniform(-rz, rz)])
        if ((p - [cx, cy, cz]) / [rx, ry, rz]) @ ((p - [cx, cy, cz]) / [rx, ry, rz]) > 1: continue
        if p[2] > 4: continue
        if any(np.linalg.norm(p - q) < 11 for q in pts): continue
        if any(abs(p[0] - x) < 11 and abs(p[2] - z) < 11 and p[1] < YH + 6 for (x, z) in DOCK[vista]): continue
        pts.append(p)
    for k, p in enumerate(pts):
        V0, _, _, F = vesicula(RV * rr.uniform(.85, 1.1), 500 + k, nu=14, nv=9)
        m.add(V0 + p, F)
    SIT['reserva%d' % vista] = [[round(float(x), 1) for x in p] for p in pts]

def mitocondria(m, c, L, r, seed, dirv=(1, 0, 0), curv=.25):
    """Mitocondria: tubo curvo de radio variable con extremos redondeados y una cresta (tubo interior más oscuro no se dibuja: esquema)."""
    d = nrm(np.asarray(dirv, float)); n = 14; ts = np.linspace(-1, 1, n)
    P = np.array([np.asarray(c, float) + d * L * t + np.array([0, curv * L * (1 - t * t), 0]) for t in ts])
    R = r * (np.sqrt(np.clip(1 - ts ** 2, 0, 1)) * .86 + .22) * (1 + .08 * np.sin(5 * ts + seed))
    tubo(m, P, R, 12, rug=.05, ph=seed)

# ───────────────────────── vista 1: sinapsis química ─────────────────────────
def vista_quimica():
    # axón que llega al botón (x monótono: el pulso lo recorre por x)
    ax = pieza('s1_axon', 1, 'Axón', 'Axon', '#fbbf24', .55, 'ap')
    tubo(ax, smooth_path([(-130, 58, -2), (-104, 52, 0), (-82, 44, 1), (-62, 36, 0), (-44, 30, 0)], 28), np.linspace(4.6, 6.4, 28), 12, cap0=True, cap1=False, rug=.04)
    bt = pieza('s1_boton', 1, 'Botón presináptico', 'Presynaptic bouton', '#f59e0b', .30, 'ap')
    cuenco(bt, (0, YM + 18, 0), (46, 19, 30), 11, zcut=.22, piso=YM - 1.0, t=1.3, nu=52, nv=30, abult=[((-1, .3, 0), .5, .25), ((.7, .4, -.3), .12, .3)])
    # mitocondrias
    mi = pieza('s1_mitocondrias', 1, 'Mitocondrias', 'Mitochondria', '#a78bfa', .85, 'mito')
    mitocondria(mi, (-27, 31, -12), 9.5, 3.8, 1, (1, .2, .1), .15); mitocondria(mi, (24, 33, -16), 8, 3.4, 2, (1, -.3, .2), .2); mitocondria(mi, (-4, 35, -8), 6.5, 2.9, 3, (.8, .1, 1), .15)
    # zona activa: proyecciones densas bajo el piso, entre vesículas
    za = pieza('s1_zona_activa', 1, 'Zona activa', 'Active zone', '#b45309', .95, 'za')
    for k, (x, z) in enumerate([(-28, 0), (-8, -1), (11, 0), (30, -1)]):
        cuerpo_tr(za, (x, YM + 2.6, z), 3.6, (1.4, .75, 1.2), [((0, -1, 0), .2, .3)], 600 + k, nu=18, nv=12, rug=.12)
    vesiculas(1, 's1_'); reserva(1, 's1_', 0, 30, -10, 12, 34, 7, 16, 71)
    # canales de calcio en el piso, junto a las vesículas (el barril atraviesa la membrana: y de YM−2 a YM+3)
    ca = pieza('s1_canales_ca', 1, 'Canales de Ca²⁺', 'Ca²⁺ channels', '#38bdf8', 1.0, 'cah'); SIT['ca'] = []
    for k, (x, z) in enumerate([(-9, 1.5), (11, -4), (-27, 4), (29, 4)]):
        V, Va, F = canal(4, 1.9, .95, 6.6, 800 + k, nu=14, nh=6)
        ca.add(poner(V, (x, YM - 2.4, z)), F); SIT['ca'].append([x, YM + 4.2, z])
    # transportadores de recaptación en el piso (esquema): sitios fijos en la membrana presináptica
    tr = pieza('s1_transportadores', 1, 'Transportadores de recaptación', 'Reuptake transporters', '#34d399', 1.0, 'trans'); SIT['trp'] = []
    for k, (x, z) in enumerate([(-38, 1), (40, -2)]):
        V, Va, F = canal(5, 2.3, 1.1, 6.4, 820 + k, nu=14, nh=6, cierre=.5)
        tr.add(poner(V, (x, YM - 2.6, z)), F); SIT['trp'].append([x, YM - 2.2, z])
    # espina postsináptica (cara sináptica arriba)
    sp = pieza('s1_espina', 1, 'Espina dendrítica postsináptica', 'Postsynaptic dendritic spine', '#60a5fa', .30, 'post')
    cuenco_post(sp, (0, YP - 12, 0), (42, 13, 28), 21, zcut=.22, techo=YP + 1.0, nu=48, nv=28, abult=[((0, -1, 0), .25, .3)])
    cuello = pieza('s1_cuello', 1, 'Cuello de la espina y dendrita', 'Spine neck and dendrite', '#60a5fa', .22, '')
    rd = np.random.default_rng(1131)
    tubo(cuello, smooth_path([(0, -20, 0), (1.5, -27, .6), (-1.2, -35, -.4), (.4, -43, 0)], 16), np.array([10, 7.4, 5.4, 4.6, 4.9, 5.4, 6.5, 8.0, 9.5, 10, 10, 10, 10, 10, 10, 10])[:16], 14, cap0=False, cap1=False, rug=.10, ph=1.0)
    # dendrita: recorrido curvo con diámetro variable (varicosidades), extremos que se afinan y una rama
    xs = np.linspace(-92, 92, 70); ys = -56 + 3.2 * np.sin(xs * .045 + .6) - 2.0 * np.cos(xs * .11); zs = 2.5 * np.sin(xs * .06 + 1.2) + 1.5 * np.cos(xs * .13)
    Rd = (8.6 + 1.7 * np.sin(xs * .12 + .4) + 1.1 * np.sin(xs * .31 + 2.0) + 1.3 * np.exp(-((xs - 2) / 10) ** 2)) * (.62 + .38 * np.clip((96 - np.abs(xs)) / 26, 0, 1) ** .7)
    tubo(cuello, np.stack([xs, ys, zs], 1), Rd, 16, cap0=True, cap1=True, rug=.11, ph=.4)
    tubo(cuello, smooth_path([(46, -57, 1), (58, -60, -9), (73, -63, -22), (90, -68, -36)], 24), np.linspace(5.4, 2.2, 24), 12, cap0=False, cap1=True, rug=.12, ph=2.0)
    for k, (x0, dz, L, r0) in enumerate([(-66, -1, 13, 2.3), (-38, 1, 11, 2.0), (30, 1, 12, 2.2), (68, -1, 10, 1.9), (-84, 1, 9, 1.8)]):
        i = int(np.argmin(np.abs(xs - x0))); base = np.array([xs[i], ys[i] - Rd[i] * .75, zs[i] + dz * 3]); d = nrm(np.array([rd.normal() * .3, -1, dz * .35 + rd.normal() * .25]))
        ctrl = np.array([base, base + d * L * .35, base + d * L * .7 + [rd.normal() * .6, 0, 0], base + d * L * .88, base + d * L])
        tubo(cuello, smooth_path(ctrl, 9), np.interp(np.linspace(0, 4, 9), np.arange(5), [r0 * .9, r0 * .55, r0 * .6, r0 * 1.5, r0 * .75]), 8, rug=.12, ph=k)
    # densidad postsináptica bajo el techo
    ps = pieza('s1_dens_post', 1, 'Densidad postsináptica', 'Postsynaptic density', '#1d4ed8', .95, 'psd')
    for k, x in enumerate((-30, -15, 0, 15, 30)):
        cuerpo_tr(ps, (x, YP - 4.2, (-2, 3, -1, 2, -3)[k]), 4.4, (1.5, .55, 1.2), (), 650 + k, nu=18, nv=12, rug=.12)
    # receptores ionotrópicos (cuatro, uno cada uno) y metabotrópicos (dos) con su proteína G
    SIT['ri'] = []; SIT['rm'] = []
    for k, (x, z) in enumerate([(-26, 4), (-11, -3), (8, 2), (24, -2)]):
        nom = 's1_ri_%d' % (k + 1); m = pieza(nom, 1, 'Receptor ionotrópico', 'Ionotropic receptor', '#a78bfa', 1.0, 'rec', (x, YP, z))
        V, Va, F = canal(5, 2.6, 1.15, 7.6, 900 + k, nu=16, nh=7)
        m.add(poner(V, (x, YP - 1.2, z)), F); PZ[nom]['morph'] = {'abierto': poner(Va, (x, YP - 1.2, z))}
        SIT['ri'].append(dict(n=nom, x=x, z=z, sitio=[x, YP + 5.6, z], boca=[x, YP + 2.0, z], dentro=[x, YP - 10.0, z]))
    for k, (x, z) in enumerate([(-19, -2), (17, 3)]):
        nom = 's1_rm_%d' % (k + 1); m = pieza(nom, 1, 'Receptor metabotrópico', 'Metabotropic receptor', '#f472b6', 1.0, 'rec', (x, YP, z)); rr = np.random.default_rng(930 + k)
        for h in range(7):   # siete hélices en haz
            a = h * 2 * math.pi / 7; px = x + 1.9 * math.cos(a); pz = z + 1.9 * math.sin(a)
            tubo(m, smooth_path([(px, YP - 5, pz), (px + rr.normal() * .2, YP - .5, pz), (px + rr.normal() * .2, YP + 3.5, pz), (px, YP + 6.4, pz)], 8), .62 + .06 * rr.uniform(), 6)
        cuerpo_tr(m, (x, YP + 7.6, z), 2.7, (1, .75, 1), (), 940 + k, nu=16, nv=10, rug=.10)
        g = 's1_g_%d' % (k + 1); gm = pieza(g, 1, 'Proteína G', 'G protein', '#f9a8d4', 1.0, 'g', (x, YP - 7.5, z))
        cuerpo_tr(gm, (x - .8, YP - 7.8, z), 2.5, (1.1, .8, 1), (), 950 + k, nu=16, nv=10, rug=.12); cuerpo_tr(gm, (x + 2.1, YP - 8.6, z + .6), 1.7, (1, .9, 1), (), 960 + k, nu=14, nv=9, rug=.12)
        SIT['rm'].append(dict(n=nom, g=g, x=x, z=z, sitio=[x, YP + 7.4, z], g0=[x, YP - 7.5, z], efector=[x + 17, YP - 7.5, z]))
    # efector (canal de membrana al que llega la proteína G): sin confirmar en los libros
    ef = pieza('s1_efector', 1, 'Canal efector (proteína G)', 'Effector channel (G protein)', '#fbcfe8', 1.0, 'ef')
    for k, d in enumerate(SIT['rm']):
        V, Va, F = canal(4, 2.2, .9, 6.5, 970 + k, nu=14, nh=6, cierre=.4); ef.add(poner(V, (d['x'] + 17, YP - 5.6, d['z'])), F)
    # astrocito perisináptico a la derecha, con transportador
    asx = pieza('s1_astrocito', 1, 'Astrocito perisináptico', 'Perisynaptic astrocyte', '#34d399', .30, 'astro')
    # lámina perisináptica (aplanada, pegada a la hendidura), cuerpo con prolongaciones que se ramifican y las unen
    cuerpo_tr(asx, (54.5, 0, -3), 1.0, (4.6, 18, 14), [((1, .2, 0), .12, .5)], 77, nu=36, nv=24, rug=.07)
    cuerpo_tr(asx, (80, 2, -10), 12.5, (.95, 1.1, 1.0), [((-1, 0, .3), .25, .3), ((.4, .9, 0), .22, .25), ((.3, -.9, 0), .22, .25), ((.6, 0, -.8), .2, .25)], 78, nu=36, nv=24, rug=.13)
    tubo(asx, smooth_path([(58, 2, -4), (63, 3, -6), (68, 3, -8), (72, 2, -9)], 12), np.linspace(5.2, 7.0, 12), 12, cap0=False, cap1=False, rug=.09, ph=1.0)
    ra = np.random.default_rng(1171)
    for (p0, d0, L0, r0) in [((78, 12, -10), (-.1, 1, -.2), 20, 3.2), ((79, -12, -8), (-.1, -1, .1), 20, 3.2), ((90, 7, -12), (1, .45, -.1), 14, 3.0), ((89, -7, -14), (.8, -.6, -.4), 14, 3.0), ((82, 5, -21), (.2, .2, -1), 14, 3.0)]:
        for (P, Rr) in crece(ra, p0, d0, L0, r0, r0 * .55, 1, ang=.7, ramas=2, plano=.7, paso=5.5, salida=[]):
            tubo(asx, smooth_path(P, max(6, len(P) * 2)), np.interp(np.linspace(0, 1, max(6, len(P) * 2)), np.linspace(0, 1, len(Rr)), Rr), 8, rug=.10, ph=len(P))
    ta = pieza('s1_transp_astro', 1, 'Transportador del astrocito', 'Astrocyte transporter', '#6ee7b7', 1.0, 'trans'); SIT['tra'] = []
    # los transportadores del astrocito miran a la hendidura (eje −x) y están clavados en la lámina
    for k, (y, z) in enumerate([(5, -2), (-5, -1)]):
        V, Va, F = canal(5, 2.2, 1.0, 6.2, 990 + k, nu=14, nh=6, cierre=.5)
        ta.add(poner(V, (52.6, y, z), rotacion((-1, 0, 0))), F); SIT['tra'].append([46.8, y, z])
    SIT['cleft1'] = dict(x0=-52, x1=56, ym=YM, yp=YP)
    # etiquetas
    lab(1, 'boton', 's1_boton', (-42, 40, -14)); lab(1, 'ves', 's1_reserva', SIT['reserva1'][0]); lab(1, 'vesd', 's1_ves_b', (2, YD + 3, -3))
    lab(1, 'snare', 's1_snare_b', (2, YM + 4, -3)); lab(1, 'ca', 's1_canales_ca', SIT['ca'][1]); lab(1, 'za', 's1_zona_activa', (11, YM + 2.6, 0))
    lab(1, 'mito', 's1_mitocondrias', (-27, 34, -12)); lab(1, 'ri', 's1_ri_3', (8, YP + 3, 2)); lab(1, 'rm', 's1_rm_2', (17, YP + 7, 3)); lab(1, 'psd', 's1_dens_post', (0, YP - 4, -1))
    lab(1, 'esp', 's1_espina', (-36, -20, 6)); lab(1, 'ast', 's1_astrocito', (82, 14, 4)); lab(1, 'trans', 's1_transportadores', (-38, YM + 3, 1)); lab(1, 'axon', 's1_axon', (-100, 50, 0))
    lab(1, 'g', 's1_g_2', (17, YP - 8, 3)); lab(1, 'tra', 's1_transp_astro', (48, 5, -2))

# ───────────────────────── vista 2: placa motora ─────────────────────────
def perfil_fibra(x):
    """Cresta (y=−4) y fondo de los pliegues (y=−13); fondos en las zonas activas (x=−34, −2, 30), crestas entre ellos."""
    f = 0
    for xc in (-34., -2., 30.):
        f += math.exp(-((x - xc) / 6.5) ** 2)
    return YP - 9.0 * min(1, f)

def vista_placa():
    # axón con mielina que termina antes del botón
    ax = pieza('s2_axon', 2, 'Axón motor', 'Motor axon', '#fbbf24', .55, 'ap')
    tubo(ax, smooth_path([(-140, 62, -2), (-112, 56, 0), (-88, 46, 1), (-68, 38, 0), (-50, 31, 0)], 28), np.linspace(4.8, 5.8, 28), 12, cap0=True, cap1=False, rug=.04)
    mie = pieza('s2_mielina', 2, 'Vaina de mielina (termina antes del botón)', 'Myelin sheath (ends before the bouton)', '#e2e8f0', .35, 'mie')
    xs = np.linspace(-138, -92, 22); t = (xs - xs[0]) / (xs[-1] - xs[0]); R = 5.8 + 3.2 * np.clip(np.minimum(t * 5, (1 - t) * 7), 0, 1) ** .5
    P = smooth_path([(-138, 62, -2), (-120, 58, 0), (-104, 52.5, 0), (-92, 49, 1)], 22)
    tubo(mie, P, R, 14, cap0=False, cap1=False, rug=.05)
    bt = pieza('s2_boton', 2, 'Terminal axónico (botón terminal)', 'Axon terminal (end bouton)', '#f59e0b', .30, 'ap')
    cuenco(bt, (0, YM + 19, 0), (62, 20, 30), 41, zcut=.22, piso=YM - 1.0, t=1.3, nu=56, nv=30, abult=[((-1, .3, 0), .5, .25)])
    # célula de Schwann: casquete translúcido sobre el botón (la aísla de los líquidos del entorno)
    sc = pieza('s2_schwann', 2, 'Célula de Schwann', 'Schwann cell', '#fdba74', .15, 'schwann')
    cuenco(sc, (0, YM + 20, -2), (70, 30, 40), 47, ang=1.78, eje=(0, 1, 0), t=1.0, nu=52, nv=26, rug=.05)
    mi = pieza('s2_mitocondrias', 2, 'Mitocondrias', 'Mitochondria', '#a78bfa', .85, 'mito')
    mitocondria(mi, (-34, 33, -12), 10.5, 3.8, 1, (1, .2, .1), .15); mitocondria(mi, (30, 34, -15), 9, 3.5, 2, (1, -.3, .2), .2); mitocondria(mi, (0, 36, -8), 7, 3.0, 3, (.8, .1, 1), .15)
    za = pieza('s2_zona_activa', 2, 'Zonas activas', 'Active zones', '#b45309', .95, 'za')
    for k, (x, z) in enumerate([(-45, 0), (-18, 0), (14, 0), (46, 0), (-34, -1), (-2, -1), (30, -1)]):
        cuerpo_tr(za, (x, YM + 2.6, z), 3.4, (1.3, .75, 1.1), [((0, -1, 0), .2, .3)], 1000 + k, nu=16, nv=10, rug=.12)
    vesiculas(2, 's2_'); reserva(2, 's2_', 0, 31, -10, 16, 46, 7, 16, 72)
    ca = pieza('s2_canales_ca', 2, 'Canales de Ca²⁺', 'Ca²⁺ channels', '#38bdf8', 1.0, 'cah'); SIT['ca2'] = []
    for k, (x, z) in enumerate([(-42, 2), (-22, -3), (-12, 3), (6, -2), (22, 3), (40, -3)]):
        V, Va, F = canal(4, 1.9, .95, 6.6, 1100 + k, nu=14, nh=6)
        ca.add(poner(V, (x, YM - 2.4, z)), F); SIT['ca2'].append([x, YM + 4.2, z])
    tc = pieza('s2_transp_colina', 2, 'Transportador de colina', 'Choline transporter', '#34d399', 1.0, 'trans'); SIT['trp2'] = []
    for k, (x, z) in enumerate([(-52, 2), (52, -1)]):
        V, Va, F = canal(5, 2.3, 1.1, 6.4, 1120 + k, nu=14, nh=6, cierre=.5)
        tc.add(poner(V, (x, YM - 2.6, z)), F); SIT['trp2'].append([x, YM - 2.2, z])
    # fibra muscular: superficie con pliegues (barrido a lo largo de z), cara frontal y miofibrillas
    xs = np.linspace(-84, 84, 80); zs = np.linspace(-34, 8, 14)
    mu = pieza('s2_sarcolema', 2, 'Membrana de la fibra muscular con pliegues sinápticos', 'Muscle-fibre membrane with junctional folds', '#c2410c', .62, 'musc')
    V = []; F = []
    for i, x in enumerate(xs):
        for j, z in enumerate(zs):
            V.append((x, perfil_fibra(x) + .3 * math.sin(.5 * x + 1.7 * z * .2), z))
    for i in range(len(xs) - 1):
        for j in range(len(zs) - 1):
            a, b, c, d = i * len(zs) + j, i * len(zs) + j + 1, (i + 1) * len(zs) + j + 1, (i + 1) * len(zs) + j
            F += [(a, b, c), (a, c, d)]
    mu.add(V, F)
    mc = pieza('s2_sarcoplasma', 2, 'Interior de la fibra (corte)', 'Fibre interior (section)', '#9a3412', .25, 'musc2')
    # la fibra cortada a lo largo: pared de fondo y suelo de la fibra (artesa curva con extremos que se afinan), no un bloque
    fz = np.array([-30, -37, -41, -38, -28, -12, 8.0]); fy = np.array([0, .16, .42, .70, .88, .97, 1.0]); NS = 22
    cur = smooth_path(np.stack([fz, fy], 1), NS)
    V = []; F = []
    for i, x in enumerate(xs):
        tp = float(np.clip((86 - abs(x)) / 30.0, 0, 1)) ** .6; yt = perfil_fibra(x); yb = yt - (12 + 36 * tp) + 2.2 * math.sin(.16 * x + 1.0)
        for j in range(NS):
            f = cur[j, 1]; zz = cur[j, 0]; V.append((x + .8 * math.sin(.9 * j + .05 * x), yt + (yb - yt) * f + .9 * math.sin(.3 * x + 1.7 * j), zz * (.55 + .45 * tp)))
    for i in range(len(xs) - 1):
        for j in range(NS - 1):
            a, b, c, d = i * NS + j, i * NS + j + 1, (i + 1) * NS + j + 1, (i + 1) * NS + j
            F += [(a, b, c), (a, c, d)]
    mc.add(V, F)
    mf = pieza('s2_miofibrillas', 2, 'Miofibrillas', 'Myofibrils', '#fb923c', .8, 'mf')
    # haz de miofibrillas con estrías (sarcómeras: discos Z más finos cada 8 unidades de esquema), cada una algo distinta
    for k, (y, z) in enumerate([(-22, -6), (-28, 2), (-30, -14), (-36, -4), (-41, 3), (-46, -10), (-50, -1)]):
        xx = np.linspace(-80 + 3 * (k % 3), 80 - 4 * (k % 2), 190); per = 8.0
        rad = (2.2 + .25 * math.sin(k)) * (1 - .30 * np.cos(2 * math.pi * xx / per)) * (.55 + .45 * np.clip((82 - np.abs(xx)) / 14, 0, 1))
        tubo(mf, np.stack([xx, y + .8 * np.sin(xx * .045 + k) + .5 * np.sin(xx * .13 + 2 * k), z + .9 * np.sin(xx * .05 + 1.3 * k)], 1), rad, 8, rug=.05, ph=k)
    mit = pieza('s2_mito_musc', 2, 'Mitocondrias subsarcolémicas', 'Subsarcolemmal mitochondria', '#a78bfa', .85, 'mito')
    mitocondria(mit, (-14, -22, 0), 8, 3.0, 4, (1, .1, .1), .1); mitocondria(mit, (18, -23, 2), 7, 2.8, 5, (1, -.1, .2), .1); mitocondria(mit, (-52, -21, -2), 7, 2.8, 6, (1, .1, .1), .1)
    # lámina basal en la hendidura y acetilcolinesterasa anclada a ella (a las moléculas de colágeno)
    lb = pieza('s2_lamina_basal', 2, 'Lámina basal (hendidura sináptica)', 'Basal lamina (synaptic cleft)', '#94a3b8', .30, 'lb')
    V = []; F = []; zs2 = np.linspace(-34, 8, 8)
    for i, x in enumerate(xs):
        for j, z in enumerate(zs2):
            V.append((x, .55 * (perfil_fibra(x) - YP) + .25 * math.sin(.4 * x + z), z))
    for i in range(len(xs) - 1):
        for j in range(len(zs2) - 1):
            a, b, c, d = i * len(zs2) + j, i * len(zs2) + j + 1, (i + 1) * len(zs2) + j + 1, (i + 1) * len(zs2) + j
            F += [(a, b, c), (a, c, d)]
    lb.add(V, F)
    ac = pieza('s2_acetilcolinesterasa', 2, 'Acetilcolinesterasa', 'Acetylcholinesterase', '#14b8a6', 1.0, 'ache'); SIT['ache'] = []
    for k, (x, z) in enumerate([(-44, 3), (-24, -2), (-13, 4), (-6, -4), (8, 3), (20, -3), (38, 2), (48, -2)]):
        y0 = .55 * (perfil_fibra(x) - YP) + .5
        tubo(ac, smooth_path([(x, y0, z), (x + .3, y0 + 1.2, z), (x, y0 + 2.2, z)], 5), .35, 5)   # hebra de colágeno
        cuerpo_tr(ac, (x, y0 + 3.4, z), 1.5, (1.2, 1, 1.1), (), 1200 + k, nu=14, nv=9, rug=.14); cuerpo_tr(ac, (x + 1.5, y0 + 3.0, z + .4), 1.0, (1, 1, 1), (), 1210 + k, nu=12, nv=8, rug=.12)
        SIT['ache'].append([x, y0 + 3.6, z])
    SIT['rn'] = []
    for k, (x, z) in enumerate([(-41, 3), (-27, -3), (-9, 3), (5, -3), (23, 3), (37, -3)]):
        yb = perfil_fibra(x); nom = 's2_rn_%d' % (k + 1); m = pieza(nom, 2, 'Receptor nicotínico de acetilcolina', 'Nicotinic acetylcholine receptor', '#a78bfa', 1.0, 'rec', (x, yb, z))
        V, Va, F = canal(5, 2.7, 1.2, 8.2, 1300 + k, nu=16, nh=7)
        m.add(poner(V, (x, yb - 1.4, z)), F); PZ[nom]['morph'] = {'abierto': poner(Va, (x, yb - 1.4, z))}
        SIT['rn'].append(dict(n=nom, x=x, z=z, sitio=[x, yb + 6.4, z], boca=[x, yb + 1.0, z], dentro=[x, yb - 14.0, z]))
    # etiquetas
    lab(2, 'axon', 's2_axon', (-120, 60, -1)); lab(2, 'mie', 's2_mielina', (-112, 63, 3)); lab(2, 'boton', 's2_boton', (-58, 36, -14)); lab(2, 'schw', 's2_schwann', (-64, 20, 4))
    lab(2, 'vesd', 's2_ves_b', (-2, YD + 3, 0)); lab(2, 'snare', 's2_snare_b', (-2, YM + 4, 0)); lab(2, 'ca', 's2_canales_ca', SIT['ca2'][3]); lab(2, 'za', 's2_zona_activa', (14, YM + 2.6, 0))
    lab(2, 'rn', 's2_rn_3', (-9, YP - 2, 3)); lab(2, 'ache', 's2_acetilcolinesterasa', SIT['ache'][4]); lab(2, 'lb', 's2_lamina_basal', (-56, 0, -20))
    lab(2, 'musc', 's2_sarcolema', (60, YP - .3, -20)); lab(2, 'mf', 's2_miofibrillas', (72, -36, 2)); lab(2, 'mito', 's2_mitocondrias', (30, 38, -15)); lab(2, 'col', 's2_transp_colina', SIT['trp2'][0])

# ───────────────────────── vista 3: sinapsis eléctrica ─────────────────────────
def vista_electrica():
    a = pieza('s3_celula_a', 3, 'Célula presináptica', 'Presynaptic cell', '#f59e0b', .30, 'ap2')
    cuenco(a, (0, 30, 0), (56, 22, 32), 61, zcut=.22, piso=8.0, t=1.3, nu=52, nv=28, abult=[((-1, .4, 0), .4, .25)])
    b = pieza('s3_celula_b', 3, 'Célula postsináptica', 'Postsynaptic cell', '#60a5fa', .30, 'post2')
    cuenco_post(b, (0, -30, 0), (56, 22, 32), 62, zcut=.22, techo=-8.0, nu=52, nv=28, abult=[((1, -.4, 0), .4, .25)])
    ax = pieza('s3_axon', 3, 'Axón', 'Axon', '#fbbf24', .55, 'ap2')
    tubo(ax, smooth_path([(-130, 62, -2), (-104, 54, 0), (-84, 46, 1), (-62, 38, 0), (-40, 32, 0)], 28), np.linspace(4.8, 6.6, 28), 12, cap0=True, cap1=False, rug=.04)
    mi = pieza('s3_mitocondrias', 3, 'Mitocondrias', 'Mitochondria', '#a78bfa', .85, 'mito')
    mitocondria(mi, (-24, 33, -12), 9, 3.6, 1, (1, .2, .1), .15); mitocondria(mi, (-22, -36, -10), 9, 3.6, 2, (1, -.2, .1), .15)
    co = pieza('s3_conexones', 3, 'Uniones en hendidura (conexones)', 'Gap junctions (connexons)', '#06b6d4', 1.0, 'conx'); SIT['conx'] = []
    for k, (x, z) in enumerate([(-32, 6), (-16, -8), (0, 8), (16, -6), (32, 6)]):
        # hemicanal superior: del piso de A (y=8) hacia el centro; el inferior espejado
        V, Va, F = canal(6, 3.6, 1.7, 9.0, 1400 + k, nu=24, nh=9, cierre=.95, abre=.95, lob0=.30)
        V1 = poner(V * [1, -1, 1], (x, 8.8, z)); co.add(V1, [(a, c, b) for (a, b, c) in F])
        V2 = poner(V, (x, -8.8, z)); co.add(V2, F)
        SIT['conx'].append([x, 0.0, z])
    lab(3, 'a', 's3_celula_a', (-46, 38, -14)); lab(3, 'b', 's3_celula_b', (-46, -38, -14)); lab(3, 'conx', 's3_conexones', (-2, 8, 5)); lab(3, 'axon', 's3_axon', (-100, 50, 0)); lab(3, 'mito', 's3_mitocondrias', (-24, 36, -12))
    SIT['cleft3'] = dict(yA=8.0, yB=-8.0)

# ───────────────────────── exportación ─────────────────────────
def conv(V, piv):
    V = np.asarray(V, float) - np.asarray(piv, float)
    return [(float(p[0]), float(-p[2]), float(p[1])) for p in V]

def construye():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    plantillas(); vista_quimica(); vista_placa(); vista_electrica()
    info = {}
    for nombre, d in PZ.items():
        m = d['m']; V = m.arr(); F = np.array(m.F, int); piv = d['meta']['o']
        me = bpy.data.meshes.new(nombre); me.from_pydata(conv(V, piv), [], [tuple(int(a) for a in f) for f in F]); me.update()
        ob = bpy.data.objects.new(nombre, me); bpy.context.collection.objects.link(ob)
        ob.location = (piv[0], -piv[2], piv[1])
        if d['morph']:
            bpy.context.view_layer.objects.active = ob; ob.shape_key_add(name='Basis', from_mix=False)
            for k, Vk in d['morph'].items():
                assert len(Vk) == len(V), (nombre, k)
                sk = ob.shape_key_add(name=k, from_mix=False); sk.data.foreach_set('co', np.array(conv(Vk, piv), float).reshape(-1))
        meta = dict(d['meta']); meta['nv'] = int(len(V)); meta['nt'] = int(len(F)); meta['mo'] = list(d['morph'].keys())
        Vl = V - np.asarray(piv); meta['bb'] = [[round(float(x), 2) for x in Vl.min(0)], [round(float(x), 2) for x in Vl.max(0)]]
        info[nombre] = meta
    os.makedirs(SAL, exist_ok=True)
    bpy.ops.export_scene.gltf(filepath=os.path.join(SAL, 'sinapsis.glb'), export_format='GLB', export_yup=True, export_apply=False, export_materials='NONE', export_normals=False,
                              export_morph=True, export_morph_normal=False, export_draco_mesh_compression_enable=True, export_draco_mesh_compression_level=6, export_draco_position_quantization=16)
    with open(os.path.join(SAL, 'sinapsis.json'), 'w', encoding='utf-8') as f:
        json.dump({'piezas': info, 'rot': LAB, 'sit': SIT, 'k': dict(YM=YM, RV=RV, YD=YD, YH=YH), 'nota': 'Esquema no a escala. Generado por tools/neuro/sinapsis.py (semilla 1104).'}, f, ensure_ascii=False, separators=(',', ':'))
    print('piezas', len(info), 'vértices', sum(i['nv'] for i in info.values()), 'triángulos', sum(i['nt'] for i in info.values()))

if __name__ == '__main__':
    construye()
