#!/usr/bin/env python3
"""B12.2 · Nefrona y filtración (esquema ampliado, NO a escala) con Blender: construye micro/nefrona.glb y micro/nefrona.json. Sin primitivas.

Uso (desde la raíz del repositorio):
  "X:/software/Blender 5.2/blender.exe" -b -P tools/neuro/nefrona.py -- micro

Método (el de sarcomero.py y neurona.py, de donde se importan los ayudantes): ninguna pieza sale de un cubo, una esfera o un cilindro de Blender. Todo se calcula con numpy y se pasa
a Blender con from_pydata, con color por vértice:
  · glomérulo: ovillo de ~30 asas capilares agrupadas en cinco lóbulos, que salen de la arteriola aferente y vuelven a la eferente (calibre variable, trayectos curvos);
  · cápsula de Bowman (hoja parietal, abierta en los polos y con una ventana para ver el interior), podocitos con cuerpo, procesos primarios y pedicelos;
  · polo vascular: arteriolas aferente (ancha, con células yuxtaglomerulares granulares) y eferente (más estrecha), rama gruesa ascendente con la mácula densa y mesangio extraglomerular;
  · barrera de filtración en corte con terrazas: endotelio fenestrado (placa con poros), membrana basal (tres capas, fibras), pedicelos de dos podocitos interdigitados con la hendidura
    y su diafragma, cargas negativas, eritrocitos bicóncavos; variante dañada (pedicelos fusionados y menos cargas);
  · nefrona completa por tramos (túbulo proximal contorneado y recto, asa descendente fina, rama ascendente fina y gruesa, túbulo distal, conector y colector) como tubos de diámetro variable
    con ventanas que dejan ver el epitelio (borde en cepillo, células cúbicas, planas, principales e intercaladas), cortical y medular en paneles;
  · el riñón del HuBMAP HRA ya está en la app (data/rinon_hra.glb): la página lo carga; aquí solo se modela la nefrona dibujada sobre su corte (k1_).
Semilla fija. Sistema: (x, y, z) del esquema; Blender (X, Y, Z) = (x, −z, y), el exportador glTF (y arriba) devuelve el esquema.
Prefijos: tpl_ plantillas · k1_ riñón · c2_ corpúsculo (vistas 2 y 5) · b3_ barrera · n4_ nefrona por tramos.
"""
import json, math, os, sys, importlib.util
import numpy as np
import bpy

AQUI = os.path.dirname(os.path.abspath(__file__))
def _carga(nom, f):
    sp = importlib.util.spec_from_file_location(nom, os.path.join(AQUI, f)); m = importlib.util.module_from_spec(sp); sp.loader.exec_module(m); return m
SC = _carga('sarcomero_ayudas', 'sarcomero.py')
NE = SC.NE
nrm, smooth_path, frames, Malla, tubo, ruido, cuerpo = NE.nrm, NE.smooth_path, NE.frames, NE.Malla, NE.tubo, NE.ruido, NE.cuerpo
MC, lin, lobulo = SC.MC, SC.lin, SC.lobulo
SAL = sys.argv[sys.argv.index('--') + 1] if '--' in sys.argv else 'micro'
PZ = {}; LAB = []; EXTRA = {}

def pz(nombre, vistas, es, en, color, rol='', s=None, i=None, op=1.0, vc=True):
    m = MC(); PZ[nombre] = dict(m=m, meta=dict(v=list(vistas), s=s, i=i, es=es, en=en, c=color, op=op, rol=rol, vc=int(vc), o=[0., 0., 0.]), morph={})
    return m
def rot(vs, steps, k, p, q): LAB.append(dict(v=list(vs), s=steps, k=k, p=p, q=[round(float(x), 1) for x in q]))
def unit(*a): return nrm(np.array(a, float))

def fib(n):
    i = np.arange(n) + .5; ph = np.arccos(1 - 2 * i / n); th = math.pi * (1 + 5 ** .5) * i
    return np.stack([np.cos(th) * np.sin(ph), np.sin(th) * np.sin(ph), np.cos(ph)], 1)

def onda(n, amp, k, seed):
    r = np.random.default_rng(seed); t = np.linspace(0, 1, n); s = 0
    for q in range(3): s = s + r.uniform(.5, 1) * np.sin(t * k * r.uniform(.7, 1.6) * 2 * math.pi + r.uniform(0, 6.28))
    return 1 + amp * s / 3

# ───────────────────────── plantillas de partículas ─────────────────────────
def t_agua(m): m.cur = lin('#7dd3fc'); lobulo(m, (0, 0, 0), 1.0, (1, .9, .9), 1001, nu=8, nv=6, rug=.22)
def t_na(m): m.cur = lin('#fde047'); lobulo(m, (0, 0, 0), 1.15, (1, 1, 1), 1002, nu=7, nv=5, rug=.3)
def t_k(m): m.cur = lin('#4ade80'); lobulo(m, (0, 0, 0), 1.2, (1, 1, 1), 1003, nu=7, nv=5, rug=.3)
def t_h(m): m.cur = lin('#f87171'); lobulo(m, (0, 0, 0), .9, (1, 1, 1), 1004, nu=7, nv=5, rug=.3)
def t_glu(m):
    m.cur = lin('#fb923c')
    for k in range(6):
        a = k * math.pi / 3; lobulo(m, (1.25 * math.cos(a), 1.25 * math.sin(a), 0), .72, (1, 1, .8), 1010 + k, nu=6, nv=4, rug=.15)
    m.cur = lin('#fdba74'); lobulo(m, (0, 0, .3), .6, (1, 1, 1), 1020, nu=6, nv=4, rug=.15)
def t_alb(m):
    """Albúmina: tres lóbulos fusionados en forma de corazón (esquema)."""
    m.cur = lin('#a78bfa')
    lobulo(m, (-1.3, .4, 0), 1.9, (1, 1, .9), 1031, nu=10, nv=7, rug=.14); lobulo(m, (1.3, .4, 0), 1.9, (1, 1, .9), 1032, nu=10, nv=7, rug=.14)
    m.cur = lin('#8b5cf6'); lobulo(m, (0, -1.3, 0), 1.8, (1, 1, .9), 1033, nu=10, nv=7, rug=.14)
def t_bloq(m):
    """Marca de bloqueo: anillo con una barra (el transportador bloqueado)."""
    m.cur = lin('#ef4444'); a = np.linspace(0, 2 * math.pi, 22)
    tubo(m, np.stack([3.2 * np.cos(a), 3.2 * np.sin(a), 0 * a], 1), .55, 5, cap0=False, cap1=False, rug=.05)
    tubo(m, np.array([[-2.3, -2.3, 0], [0, 0, 0], [2.3, 2.3, 0]], float), .6, 5, rug=.05)

def rbc(m, c, Rr, tilt, seed):
    """Eritrocito bicóncavo (Evans–Fung): superficie de revolución con rugosidad suave."""
    nu, nr = 26, 9; V = []; F = []
    rho = np.linspace(0, 1, nr + 1)
    def zz(r): return .5 * Rr * np.sqrt(np.clip(1 - r * r, 0, 1)) * (.207 + 2.003 * r * r - 1.123 * r ** 4) * .55
    for s in (1, -1):
        for i, r in enumerate(rho):
            for j in range(nu):
                a = 2 * math.pi * j / nu; V.append((Rr * r * math.cos(a), s * zz(r), Rr * r * math.sin(a)))
    n1 = (nr + 1) * nu
    def idx(s, i, j): return (0 if s > 0 else n1) + i * nu + j % nu
    for s in (1, -1):
        for i in range(nr):
            for j in range(nu):
                a, b, c2, d = idx(s, i, j), idx(s, i, j + 1), idx(s, i + 1, j + 1), idx(s, i + 1, j)
                F += [(a, c2, b), (a, d, c2)] if s > 0 else [(a, b, c2), (a, c2, d)]
    V = np.array(V, float); V += np.random.default_rng(seed).normal(0, .05, V.shape)
    ca, sa = math.cos(tilt[0]), math.sin(tilt[0]); cb, sb = math.cos(tilt[1]), math.sin(tilt[1])
    Rx = np.array([[1, 0, 0], [0, ca, -sa], [0, sa, ca]]); Rz = np.array([[cb, -sb, 0], [sb, cb, 0], [0, 0, 1]])
    m.add(V @ Rx.T @ Rz.T + np.asarray(c, float), F)


def celular(m, P, R, ring, base, seed, cl=2, cj=2, amp=.07, cap0=False, cap1=False, rug=.04, elong=False):
    """Tubo cuya pared se ve hecha de células: cada célula es una cúpula (relieve radial) con borde más oscuro y color propio; en los vasos las células se alargan en el sentido de la corriente."""
    t = MC(); tubo(t, P, R, ring, cap0=cap0, cap1=cap1, rug=rug, ph=seed); V = t.arr(); n = len(P); no = n * ring
    P = np.asarray(P, float); rr = np.random.default_rng(seed); col = np.tile(np.array(lin(base), float), (len(V), 1))
    for i in range(n):
        for j in range(ring):
            q = i * ring + j; ci = i // cl; cj_ = ((j + (ci % 2)) // cj); hh = (math.sin(ci * 12.9898 + cj_ * 78.233 + seed * 3.1) * 43758.5453) % 1
            u = ((i % cl) + .5) / cl; v = (((j + (ci % 2)) % cj) + .5) / cj; dome = math.sin(math.pi * u) * math.sin(math.pi * v)
            d = V[q] - P[i]; ln = np.linalg.norm(d)
            if ln > 1e-6: V[q] = P[i] + d / ln * (ln * (1 + amp * (dome - .5)))
            col[q] = col[q] * (.80 + .34 * hh) * (.74 + .26 * min(1, dome * 1.6))
    for q in range(no, len(V)): col[q] = col[q] * .9
    m.add(V, t.F); m.C[-1] = col


def placa_md(m, P, R, i0, i1, w, base, seed):
    """Mácula densa: placa de células altas pegada a la pared de la rama gruesa, en las dos caras que miran a las arteriolas (±w); relieve de cúpulas y color propio."""
    P = np.asarray(P, float)[i0:i1 + 1]; R = np.broadcast_to(np.asarray(R, float), (len(P),))[0:len(P)] + 1.3; ring = 28
    t = MC(); celular(t, P, R, ring, base, seed, 2, 2, .34); V = t.arr(); F = np.array(t.F); no = len(P) * ring; keep = []
    for f in F:
        ok = True
        for q in f:
            if q >= no: ok = False; break
            d = nrm(V[q] - P[q // ring])
            if abs(d @ w) < .52: ok = False; break
        if ok: keep.append(tuple(int(a) for a in f))
    m.add(V, keep); m.C[-1] = t.C[0]

# ───────────────────────── corpúsculo renal ─────────────────────────
def capsula(m, R, vpd, upd, seed, ventana=True):
    """Hoja parietal: cáscara irregular abierta en el polo vascular y en el urinario, con una ventana frontal (+z) para ver el ovillo."""
    t = MC(); cuerpo(t, (0, 0, 0), R, (1, 1, 1), [], nu=60, nv=38, rug=.025, semilla=seed)
    V = t.arr(); F = np.array(t.F); d = nrm(V[F].mean(1)); keep = (d @ vpd < math.cos(math.radians(26))) & (d @ upd < math.cos(math.radians(21)))
    if ventana: keep &= d[:, 2] < .50
    m.add(V, [tuple(int(a) for a in f) for f in F[keep]])

def lobulos_dirs(vpd, n, seed):
    c = fib(60); c = c[c @ vpd < .5]; r = np.random.default_rng(seed); out = [c[0]]
    while len(out) < n:
        dd = np.min([1 - c @ o for o in out], 0); out.append(c[int(np.argmax(dd + r.uniform(0, .15, len(c))))])
    return np.array(out)

def ovillo(mA, R, vpd, w, seed, nl=5, per=6):
    """Ovillo capilar CONTINUO: cada capilar sale del núcleo aferente, se enrolla varias vueltas (espiral con ondas de radio y de latitud) alrededor del eje de su lóbulo, dentro de la esfera del ovillo, y vuelve al núcleo eferente.
    Los capilares se cruzan y se apilan como un ovillo de lana; no hay segmentos rectos. Devuelve el radio externo medio."""
    rr = np.random.default_rng(seed); Rt = .70 * R; hubA = vpd * R * .36 + w * R * .13; hubE = vpd * R * .36 - w * R * .13
    dirs = lobulos_dirs(vpd, nl, seed); n = 190; t = np.linspace(0, 1, n)
    for k in range(nl * 5):
        ax = nrm(dirs[k % nl] + rr.normal(size=3) * .55); a0 = np.array([0., 0., 1.]) if abs(ax[2]) < .9 else np.array([1., 0., 0.])
        u = nrm(np.cross(ax, a0)); v = np.cross(ax, u); turns = rr.uniform(3.0, 5.0) * rr.choice([-1, 1]); phi = rr.uniform(0, 6.28) + 2 * math.pi * turns * t
        th = rr.uniform(.9, 2.2) + rr.uniform(.45, .85) * np.sin(2 * math.pi * rr.uniform(1.4, 3.2) * t + rr.uniform(0, 6.28))
        rad = Rt * (.64 + .30 * np.sin(2 * math.pi * rr.uniform(2.0, 4.2) * t + rr.uniform(0, 6.28)))
        dv = np.sin(th)[:, None] * (np.cos(phi)[:, None] * u + np.sin(phi)[:, None] * v) + np.cos(th)[:, None] * ax
        coil = dv * rad[:, None]; b = np.clip(np.sin(math.pi * t) * 2.6, 0, 1)[:, None]; line = hubA + (hubE - hubA) * t[:, None]
        P = line * (1 - b) + coil * b
        r = R * .027 * onda(n, .22, 3.0, seed * 31 + k * 7)
        mA.cur = lin('#e8465c' if k % 2 == 0 else '#b02a43')
        tubo(mA, P, r, 8, cap0=False, cap1=False, rug=.07, ph=k)
    return Rt

def podocito(mc, mp, mq, B, d, seed, s):
    """Podocito: cuerpo aplanado y lobulado con núcleo abultado, cuatro o cinco procesos primarios gruesos que se arquean sobre el capilar (con una rama secundaria) y pedicelos curvos que se tienden sobre la pared a un lado y a otro."""
    rr = np.random.default_rng(seed); d = nrm(d); t1 = nrm(np.cross(d, [0, 0, 1.])) if abs(d[2]) < .9 else nrm(np.cross(d, [1, 0, 0])); t2 = np.cross(d, t1)
    c = B + d * 3.0 * s; Rm = np.stack([t1, t2, d], 1)
    mc.cur = lin('#a855f7')
    cuerpo(mc, c, 4.0 * s, (1.55, 1.2, .60), [((1, .2, .1), .30, .30), ((-.8, .6, .1), .26, .30), ((.2, -.9, .2), .22, .3), ((-.3, -.7, .1), .20, .3), ((.7, .7, .2), .24, .3), ((0, 0, 1), .22, .35)], nu=22, nv=14, rug=.25, semilla=seed, rot=Rm)
    mc.cur = lin('#8b3fd1'); lobulo(mc, c + d * 1.5 * s + t1 * .6 * s, 2.5 * s, (1.1, .9, .6), seed + 5, nu=12, nv=8, rug=.20, rot=Rm)
    npr = 4 + int(rr.integers(0, 2)); a0 = rr.uniform(0, 6.28)
    for k in range(npr):
        a = a0 + 2 * math.pi * k / npr + rr.normal(0, .22); g = math.cos(a) * t1 + math.sin(a) * t2; perp = np.cross(g, d)
        L = rr.uniform(8.5, 11.5) * s
        P = smooth_path([c + g * 3.4 * s + d * .2 * s, c + g * (L * .42) + d * .9 * s + perp * rr.normal(0, 1.2) * s, B + g * (L * .80) + d * 1.5 * s + perp * rr.normal(0, 1.5) * s, B + g * L + d * .5 * s], 12)
        mp.cur = lin('#c084fc'); tubo(mp, P, np.linspace(2.3, .9, 12) * s, 7, cap0=False, cap1=True, rug=.12, ph=k)
        # rama secundaria
        sg2 = 1 if rr.random() < .5 else -1; Pb = smooth_path([P[6], P[6] + perp * sg2 * 2.4 * s + g * 1.4 * s - d * .6 * s, P[6] + perp * sg2 * 4.4 * s + g * 3.2 * s - d * 1.4 * s], 7)
        tubo(mp, Pb, np.linspace(1.2, .45, 7) * s, 6, cap0=False, cap1=True, rug=.1, ph=k + 3)
        for (src, f) in ((P, 5), (P, 7), (P, 9), (P, 11), (Pb, 4), (Pb, 6)):
            p0 = src[f]
            for sg in (1, -1):
                tl = rr.uniform(3.0, 4.6) * s
                Q = smooth_path([p0, p0 - d * 1.3 * s + perp * sg * 1.2 * s, p0 - d * 2.4 * s + perp * sg * (tl * .6) + g * .6 * s, p0 - d * 2.7 * s + perp * sg * tl + g * 1.1 * s], 6)
                mq.cur = lin('#e9d5ff'); tubo(mq, Q, np.linspace(.6, .22, 6) * s, 5, cap0=False, cap1=True, rug=.06, ph=f * 9)

def corpusculo(pref, vs, C, s, vpd, w, seed, con_pod=True, ventana=True, steps=None):
    """Construye las piezas del corpúsculo con centro C y escala s (cápsula de radio 36·s). Devuelve datos de anclaje."""
    R = 36.0 * s; upd = unit(*(-vpd))
    m = pz(pref + 'capsula', vs, 'Cápsula de Bowman (hoja parietal)', 'Bowman capsule (parietal layer)', '#c4b5fd', 'capsula', op=.42)
    cap = MC(); capsula(cap, R, vpd, upd, seed + 1, ventana); m.cur = lin('#d8c8ff'); m.add(cap.arr() + C, cap.F)
    mA = pz(pref + 'glomerulo', vs, 'Glomérulo (ovillo de capilares)', 'Glomerulus (capillary tuft)', '#e8465c', 'glomerulo')
    Rt = ovillo(mA, R, vpd, w, seed + 2, 5, 8); mA.V = [v + C for v in mA.V]
    info = dict(R=R, Rt=Rt, vpd=vpd, upd=upd, w=w)
    if con_pod:
        mcc = MC(); mpp = MC(); mqq = MC(); pts = fib(26); pts = pts[pts @ vpd < .62]
        for n, d in enumerate(pts):
            podocito(mcc, mpp, mqq, d * Rt * 1.02, d, seed + 100 + n, s)
        for nom, es, en, col, rol, src in (('podocitos', 'Podocitos (cuerpos)', 'Podocytes (cell bodies)', '#a855f7', 'podocito', mcc), ('procesos', 'Procesos primarios', 'Primary processes', '#c084fc', 'proceso', mpp),
                                           ('pedicelos', 'Pedicelos', 'Foot processes (pedicels)', '#e9d5ff', 'pedicelo', mqq)):
            q = pz(pref + nom, vs, es, en, col, rol, s=steps); q.V = [v + C for v in src.V]; q.F = src.F; q.C = src.C
        info['pts'] = (pts * Rt * 1.02 + C).tolist()
    return info

def arteriola(P, r0, r1, seed, ring=12, base='#f0506a'):
    m = MC(); n = len(P); r = np.linspace(r0, r1, n) * onda(n, .06, 2.0, seed); celular(m, P, r, ring, base, seed, 3, 1, .09); return m

def vascular(pref, vs, C, vpd, w):
    """Arteriolas aferente y eferente, células yuxtaglomerulares, rama gruesa ascendente con mácula densa, rama distal y mesangio extraglomerular. Coordenadas del corpúsculo grande (cápsula 36)."""
    u = vpd
    def Pt(a, b, z=0): return C + u * a + w * b + np.array([0, 0, z], float)
    PA = smooth_path([Pt(112, 40, 12), Pt(88, 28, 8), Pt(68, 18, 3), Pt(52, 11.5, 0), Pt(38, 6.5, 0), Pt(14, 5, 0)], 40)
    PE = smooth_path([Pt(108, -38, -12), Pt(86, -26, -6), Pt(66, -18, -2), Pt(52, -11.5, 0), Pt(38, -6.5, 0), Pt(14, -5, 0)], 40)
    ma = pz(pref + 'aferente', vs, 'Arteriola aferente', 'Afferent arteriole', '#f43f5e', 'aferente'); mm = arteriola(PA, 4.6, 3.9, 5, 12, '#f0506a'); ma.add(mm.arr(), mm.F); ma.C = mm.C
    me = pz(pref + 'eferente', vs, 'Arteriola eferente', 'Efferent arteriole', '#d02152', 'eferente'); mm = arteriola(PE, 3.3, 2.9, 6, 12, '#d02152'); me.add(mm.arr(), mm.F); me.C = mm.C
    mm2 = arteriola(PE, 3.3 * .62, 2.9 * .58, 6, 12, '#d02152'); assert len(mm2.arr()) == len(mm.arr())
    PZ[pref + 'eferente']['morph'] = {'contraida': mm2.arr()}
    # células yuxtaglomerulares: manguito de células epitelioides aplanadas que abrazan la pared de la aferente (alargadas en el sentido de la circunferencia), con gránulos en su cara externa
    mj = pz(pref + 'jg', vs, 'Células yuxtaglomerulares', 'Juxtaglomerular cells', '#f59e0b', 'jg'); mg = pz(pref + 'gran', vs, 'Gránulos de renina', 'Renin granules', '#fde047', 'gran')
    T, N, B = frames(PA); rr = np.random.default_rng(77)
    for fi, f in enumerate((.60, .67, .74, .81)):
        i = int(f * (len(PA) - 1)); rad = 4.6 + .6
        for k in range(6):
            a = 2 * math.pi * (k + .5 * (fi % 2)) / 6 + f * 3; er = math.cos(a) * N[i] + math.sin(a) * B[i]; et = -math.sin(a) * N[i] + math.cos(a) * B[i]
            cen = PA[i] + rad * er; Rm = np.stack([et, T[i], er], 1)
            mj.cur = lin('#f59e0b' if (k + fi) % 2 == 0 else '#e8890a')
            cuerpo(mj, cen, 2.5, (1.25, 1.0, .62), [((1, 0, .2), .18, .3), ((-1, .3, .1), .16, .3), ((0, 1, .3), .14, .3), ((0, 0, 1), .16, .3)], nu=14, nv=9, rug=.16, semilla=300 + fi * 10 + k, rot=Rm)
            mg.cur = lin('#fde047')
            for q in range(7):
                dd = rr.normal(size=3) * np.array([1.4, 1.1, 0.0]); off = dd[0] * et + dd[1] * T[i] + (1.55 + .2 * rr.random()) * er
                lobulo(mg, cen + off, .58, (1, 1, 1), 400 + q + k * 7 + fi * 50, nu=6, nv=4, rug=.15)
    # rama gruesa ascendente (llega entre las dos arteriolas) → mácula densa → túbulo distal
    PT = smooth_path([Pt(122, 0, 3), Pt(100, 0, 2), Pt(80, 0, 0), Pt(54, 0, 0), Pt(46, 0, -4), Pt(52, 0, -17), Pt(80, 0, -28), Pt(105, 0, -30), Pt(124, 0, -26)], 70)
    mt = pz(pref + 'tal', vs, 'Rama gruesa ascendente', 'Thick ascending limb', '#fb923c', 'tal'); mt.cur = lin('#fb923c')
    nA = 36; celular(mt, PT[:nA + 1], 5.6 * onda(nA + 1, .04, 1.5, 9), 16, '#fb923c', 9, 2, 2, .09)
    md = pz(pref + 'md', vs, 'Mácula densa', 'Macula densa', '#bef264', 'md')
    placa_md(md, PT, 5.6, 14, 34, w, '#bef264', 5)
    md2 = pz(pref + 'dct', vs, 'Túbulo distal', 'Distal tubule', '#4ade80', 'dct'); md2.cur = lin('#4ade80')
    celular(md2, PT[nA:], 5.2 * onda(len(PT) - nA, .05, 1.8, 11), 16, '#4ade80', 11, 2, 2, .09)
    # tapón del extremo de la rama gruesa para que la unión no quede abierta
    mes = pz(pref + 'mesangio', vs, 'Mesangio extraglomerular', 'Extraglomerular mesangium', '#67e8f9', 'mesangio'); mes.cur = lin('#67e8f9')
    for k, (a, b, z) in enumerate([(41, 2.5, 3), (44, -2.5, 3), (43, 0, 6.5), (45, 0, -5.5), (40, 0, 0.5), (47, 0, 5)]):
        # célula con forma de estrella: cuerpo aplanado y tres o cuatro prolongaciones que se estiran entre las arteriolas y la mácula densa
        cc = Pt(a, b, z); rq = np.random.default_rng(600 + k)
        mes.cur = lin('#67e8f9'); lobulo(mes, cc, 2.0, (1.45, .85, 1.0), 600 + k, nu=12, nv=8, rug=.16, abult=[((1, 0, 0), .35, .3), ((0, 1, .2), .3, .3)])
        for q in range(4):
            dq = nrm(np.array([rq.normal() * 1.0, rq.normal() * 1.4, rq.normal() * .8])); Pq = smooth_path([cc + dq * 1.2, cc + dq * 3.2 + rq.normal(size=3) * .5, cc + dq * 5.4 + rq.normal(size=3) * .6], 6)
            mes.cur = lin('#38d2ea'); tubo(mes, Pq, np.linspace(.85, .22, 6), 6, cap0=False, cap1=True, rug=.08, ph=q)
    return dict(PA=PA, PE=PE, PT=PT, nA=nA)

def neck(pref, vs, C, R, upd, s=1.0):
    pa = C + upd * (R * .95); Pn = smooth_path([pa, C + upd * (R * 1.35) + np.array([-4, 0, 0]) * s, C + upd * (R * 1.9) + np.array([-12 * s, -6 * s, 5 * s]), C + upd * (R * 2.5) + np.array([-16 * s, -16 * s, 9 * s])], 22)
    m = pz(pref + 'cuello', vs, 'Polo urinario (inicio del túbulo proximal)', 'Urinary pole (start of the proximal tubule)', '#fbbf24', 'cuello'); m.cur = lin('#fbbf24')
    celular(m, Pn, 10.5 * s * onda(len(Pn), .05, 1.3, 3), 16, '#fbbf24', 3, 2, 2, .09)
    return Pn

# ───────────────────────── barrera de filtración ─────────────────────────
GAP0, PITCH, NG = -68.4, 7.2, 20                 # centros de las hendiduras: x = GAP0 + PITCH·i
def gx(i): return GAP0 + PITCH * i

def losa(m, x0, x1, z0, z1, y0, y1, seed, wav=.25, nx=44, nz=16, sombra=None):
    """Lámina gruesa de caras onduladas (no un bloque liso): cara superior e inferior con relieve, cantos cerrados."""
    r = np.random.default_rng(seed); xs = np.linspace(x0, x1, nx); zs = np.linspace(z0, z1, nz); V = []; F = []
    ph = r.uniform(0, 6.28, 4)
    def h(x, z, s): return wav * (math.sin(x * .17 + ph[0 + s]) * .6 + math.sin(z * .23 + ph[1 + s] + x * .05) * .4)
    for s, y in ((1, y1), (0, y0)):
        for i in range(nx):
            for j in range(nz): V.append((xs[i], y + h(xs[i], zs[j], 2 * s), zs[j]))
    n = nx * nz
    for s in (1, 0):
        for i in range(nx - 1):
            for j in range(nz - 1):
                a, b, c, d = s * n + i * nz + j, s * n + i * nz + j + 1, s * n + (i + 1) * nz + j + 1, s * n + (i + 1) * nz + j
                F += [(a, b, c), (a, c, d)] if s else [(a, c, b), (a, d, c)]
    for i in range(nx - 1):                      # cantos z0 y z1
        for j in (0, nz - 1):
            a, b, c, d = i * nz + j, (i + 1) * nz + j, n + (i + 1) * nz + j, n + i * nz + j
            F += [(a, b, c), (a, c, d)] if j else [(a, c, b), (a, d, c)]
    for j in range(nz - 1):                      # cantos x0 y x1
        for i in (0, nx - 1):
            a, b, c, d = i * nz + j, i * nz + j + 1, n + i * nz + j + 1, n + i * nz + j
            F += [(a, c, b), (a, d, c)] if i else [(a, b, c), (a, c, d)]
    m.add(V, F)

def endotelio(m, y0, y1, z0, z1, holes, rh, seed):
    """Placa fenestrada por baldosas cuadradas de lado 7,2 (centradas en las hendiduras): las baldosas con poro son un anillo cuadrado→círculo con borde elevado; el resto, plano ondulado."""
    r = np.random.default_rng(seed); xs = [gx(i) for i in range(NG)]; zc = [z0 + 4 + 8 * k for k in range(int(round((z1 - z0) / 8)))]
    V = []; F = []; ny = 16
    def add_quad(p, q, rr, ss, flip=False):
        o = len(V); V.extend([p, q, rr, ss]); F.extend([(o, o + 2, o + 1), (o, o + 3, o + 2)] if flip else [(o, o + 1, o + 2), (o, o + 2, o + 3)])
    hh = lambda x, z: .18 * math.sin(x * .3 + z * .2 + seed)
    for i, x in enumerate(xs):
        for k, z in enumerate(zc):
            hx, hz = x - PITCH / 2, x + PITCH / 2; ha, hb = z - 4, z + 4
            if (i + k) % 2 == 0 and (x, z) in holes:
                # anillo: n puntos en el círculo (radio rh, con borde) y n en el perímetro del cuadrado
                n = ny; ang = [2 * math.pi * j / n for j in range(n)]
                circ = [(x + rh * math.cos(a), z + rh * math.sin(a)) for a in ang]
                sq = []
                for a in ang:
                    c, s = math.cos(a), math.sin(a); t = 1 / max(abs(c) / (PITCH / 2), abs(s) / 4); sq.append((x + c * t, z + s * t))
                for (face, yy, flip) in ((1, y1, False), (0, y0, True)):
                    for j in range(n):
                        j2 = (j + 1) % n
                        add_quad((circ[j][0], yy + .0, circ[j][1]), (sq[j][0], yy + hh(*sq[j]), sq[j][1]), (sq[j2][0], yy + hh(*sq[j2]), sq[j2][1]), (circ[j2][0], yy, circ[j2][1]), flip)
                for j in range(n):                 # pared del poro
                    j2 = (j + 1) % n
                    add_quad((circ[j][0], y1, circ[j][1]), (circ[j2][0], y1, circ[j2][1]), (circ[j2][0], y0, circ[j2][1]), (circ[j][0], y0, circ[j][1]))
            else:
                for (yy, flip) in ((y1, False), (y0, True)):
                    add_quad((hx, yy + hh(hx, ha), ha), (hx, yy + hh(hx, hb), hb), (hz, yy + hh(hz, hb), hb), (hz, yy + hh(hz, ha), ha), flip)
    m.add(V, F)

def minus(m, c, s=1.0, seed=0):
    lobulo(m, c, .75 * s, (2.4, .35, .8), 7000 + seed, nu=8, nv=5, rug=.08)

def dedo(m, xf, y0, zs0, zs1, rproc_y, rproc_z, r, seed, ancho=1.0):
    """Pedicelo: tallo fino desde el proceso primario (arriba), baja a la membrana basal y recorre la lámina como un dedo con ligera variación de calibre."""
    P = smooth_path([(xf, rproc_y, rproc_z), (xf, rproc_y - 3.2, rproc_z + (zs0 - rproc_z) * .12), (xf, y0 + r + .6, zs0 + (zs1 - zs0) * .0), (xf, y0 + r, zs0 + (zs1 - zs0) * .35), (xf, y0 + r, zs1)], 26)
    R = np.concatenate([np.linspace(1.4, 1.6, 8), np.linspace(r * .8, r, 6), r * onda(12, .05, 2.4, seed)]) * np.concatenate([np.ones(8), np.ones(18) * ancho])
    tubo(m, P, R[:len(P)], 10, cap0=False, cap1=True, rug=.05, ph=seed)

def dedo_b(m, xf, y0, zproc, zf, zb, rproc_y, r, seed):
    """Pedicelo del segundo podocito: tallo que baja desde su proceso primario y dos dedos que recorren la membrana, uno hacia el plano de corte y otro hacia atrás."""
    P = smooth_path([(xf, rproc_y, zproc), (xf, rproc_y - 3.4, zproc), (xf, y0 + r + .8, zproc)], 8)
    tubo(m, P, np.linspace(1.5, r * .9, 8), 10, cap0=False, cap1=False, rug=.05, ph=seed)
    for z1 in (zf, zb):
        Q = smooth_path([(xf, y0 + r + .2, zproc), (xf, y0 + r, (zproc + z1) / 2), (xf, y0 + r, z1)], 14)
        tubo(m, Q, r * onda(14, .05, 2.4, seed), 10, cap0=False, cap1=True, rug=.05, ph=seed)

def barrera():
    V3 = [3]
    # endotelio fenestrado
    holes = set(); rutas = []
    for i in range(NG):
        for k in range(9):
            z = -36 + 4 + 8 * k
            if (i + k) % 2 == 0 and z < 36: holes.add((gx(i), z))
    zc = [-36 + 4 + 8 * k for k in range(9)]
    holes = {(x, z) for (x, z) in holes if z in zc}
    rutas = [[round(gx(i), 1), 14.6] for i in range(2, 17, 2) if (gx(i), 16) in holes]        # poros del endotelio en el plano de corte frontal (z = 14): por ahí se ve pasar el filtrado
    me = pz('b3_endotelio', V3, 'Endotelio fenestrado', 'Fenestrated endothelium', '#fda4af', 'endotelio'); me.cur = lin('#fda4af')
    endotelio(me, -13.4, -9.4, -36, 36, holes, 2.6, 3)
    for (x, z) in sorted(holes):
        pass
    # membrana basal: tres capas
    mg = pz('b3_gbm', V3, 'Membrana basal glomerular', 'Glomerular basement membrane', '#64748b', 'gbm')
    mg.cur = lin('#9ec5f5'); losa(mg, -72, 72, -36, 14, -9.2, -7.2, 21, .08)
    mg.cur = lin('#475569'); losa(mg, -72, 72, -36, 14, -7.2, -3.2, 22, .12)
    mg.cur = lin('#9ec5f5'); losa(mg, -72, 72, -36, 14, -3.2, -1.0, 23, .08)
    # fibras de colágeno IV sobre el canto frontal (z = 14) y el lateral
    mf = pz('b3_fibras', V3, 'Red de colágeno IV (membrana basal)', 'Collagen IV network (basement membrane)', '#334155', 'fibras'); mf.cur = lin('#1e293b')
    r = np.random.default_rng(31)
    for k in range(16):
        x0 = r.uniform(-70, 40); P = smooth_path([(x0, -6.8 + r.uniform(-1, 1), 14.2), (x0 + 12, -4.6 + r.uniform(-1.4, 1.4), 14.3), (x0 + 24, -6.0 + r.uniform(-1.6, 1.6), 14.2), (x0 + 36, -5.0 + r.uniform(-1.4, 1.4), 14.3)], 14)
        tubo(mf, P, .32, 5, rug=.1, ph=k)
    # cargas negativas (normal / dañada)
    mc = pz('b3_cargas', V3, 'Cargas negativas de la membrana basal', 'Negative charges of the basement membrane', '#60a5fa', 'cargas', i=['nor']); mc.cur = lin('#2563eb')
    md = pz('b3_cargas_d', V3, 'Cargas negativas (reducidas)', 'Negative charges (reduced)', '#60a5fa', 'cargas', i=['prot']); md.cur = lin('#2563eb')
    for k in range(70):
        if k < 40: x, y, z = r.uniform(-68, 66), r.choice([-8.2, -2.1]) + r.uniform(-.2, .2), 14.5 if r.random() < .5 else r.uniform(-1, 13)
        else: x, y, z = -72.4, r.choice([-8.2, -2.1]), r.uniform(-34, 12)
        if y > -3 and z < 14 and z > -1: y = -.75
        minus(mc, (x, y if abs(z - 14.5) > .1 or True else y, z), 1.0, k)
        if k % 6 == 0: minus(md, (x, y, z), 1.0, k)
    # podocitos: dos células, procesos y pedicelos interdigitados
    mp = pz('b3_pedicelos', V3, 'Pedicelos de dos podocitos', 'Foot processes of two podocytes', '#c084fc', 'pedicelo', i=['nor'])
    ZA, ZB = -41.0, 3.0
    for i in range(NG - 1):
        xf = gx(i) + PITCH / 2
        if i % 2 == 0: mp.cur = lin('#c084fc'); dedo(mp, xf, -1.0, -36, 12.4, 9.0, ZA, 2.5, 60 + i)
        else: mp.cur = lin('#f0abfc'); dedo_b(mp, xf, -1.0, ZB, 12.4, -30, 9.0, 2.5, 60 + i)
    # procesos primarios y cuerpos de las células (comunes a las dos variantes)
    mq = pz('b3_celulas', V3, 'Podocitos (procesos primarios y cuerpos)', 'Podocytes (primary processes and cell bodies)', '#a855f7', 'podocito')
    mq.cur = lin('#a855f7'); tubo(mq, smooth_path([(-72, 9.2, ZA), (-40, 9.8, ZA - 1.2), (0, 9.0, ZA + .6), (36, 9.8, ZA - .5), (72, 9.0, ZA)], 30), 3.0 * onda(30, .06, 2, 5), 10, cap0=True, cap1=True, rug=.06)
    mq.cur = lin('#d946ef'); tubo(mq, smooth_path([(-72, 9.2, ZB), (-30, 9.8, ZB + .8), (10, 9.0, ZB - .6), (44, 9.8, ZB + .4), (72, 9.0, ZB)], 30), 3.0 * onda(30, .06, 2, 6), 10, cap0=True, cap1=True, rug=.06)
    mq.cur = lin('#9333ea'); cuerpo(mq, (-26, 21, ZA - 7), 10.0, (1.35, 1.0, 1.1), [((0, -1, .3), .3, .35), ((1, .4, 0), .22, .3), ((-1, .5, .3), .2, .3), ((0, 1, -.5), .18, .3), ((.3, .2, 1), .2, .3)], nu=30, nv=20, rug=.18, semilla=71)
    tubo(mq, smooth_path([(-26, 14, ZA - 5), (-24, 11, ZA - 2), (-22, 9.6, ZA)], 6), np.linspace(3.6, 2.6, 6), 8, cap0=False, cap1=False, rug=.04)
    mq.cur = lin('#c026d3'); cuerpo(mq, (48, 22, ZB + 9), 9.6, (1.3, 1.0, 1.1), [((0, -1, -.3), .3, .35), ((1, .4, 0), .22, .3), ((-1, .5, .3), .2, .3), ((0, 1, .5), .18, .3), ((.3, .2, -1), .2, .3)], nu=30, nv=20, rug=.18, semilla=72)
    tubo(mq, smooth_path([(48, 15, ZB + 6), (46, 11, ZB + 2.5), (44, 9.6, ZB + .4)], 6), np.linspace(3.6, 2.6, 6), 8, cap0=False, cap1=False, rug=.04)
    # diafragma de hendidura: carril central y travesaños
    mz = pz('b3_diafragma', V3, 'Diafragma de la hendidura', 'Slit diaphragm', '#fde68a', 'diafragma', i=['nor']); mz.cur = lin('#fde68a')
    for i in range(1, NG - 1):
        x = gx(i)
        tubo(mz, np.array([[x, 1.5, -31], [x, 1.5, 12.4]], float), .28, 5, rug=.04)
        for z in np.arange(-30, 12, 2.0):
            tubo(mz, np.array([[x - 1.15, 1.5 + .25 * math.sin(z), z], [x + 1.15, 1.5 + .25 * math.sin(z), z]], float), .17, 4, rug=0)
    # variante dañada: pedicelos fusionados (láminas anchas) con unas pocas hendiduras abiertas por donde pasa la albúmina
    mf2 = pz('b3_pedicelos_d', V3, 'Pedicelos fusionados (borrados)', 'Effaced (fused) foot processes', '#c084fc', 'pedicelo', i=['prot'])
    abre = (4, 10, 16); cortes = [-72.0]
    for i in abre: cortes += [gx(i) - 2.4, gx(i) + 2.4]
    cortes += [72.0]
    for q in range(0, len(cortes), 2):
        x0, x1 = cortes[q], cortes[q + 1]
        mf2.cur = lin('#c084fc'); losa(mf2, x0, x1, -36, -3, -1.0, 3.2, 41 + q, .35, nx=max(8, int((x1 - x0) / 1.4)), nz=14)
        mf2.cur = lin('#f0abfc'); losa(mf2, x0, x1, -3, 12.6, -1.0, 3.0, 61 + q, .35, nx=max(8, int((x1 - x0) / 1.4)), nz=10)
    mzd = pz('b3_diafragma_d', V3, 'Hendiduras que quedan', 'Remaining slits', '#fde68a', 'diafragma', i=['prot']); mzd.cur = lin('#fde68a')
    for i in abre:
        for sg in (-1, 1): tubo(mzd, np.array([[gx(i) + sg * 2.5, 3.4, -34], [gx(i) + sg * 2.5, 3.4, 12.4]], float), .35, 5, rug=.1)
    # eritrocitos
    for k, (c, t) in enumerate([((-34, -34, 4), (.5, .3)), ((22, -36, -10), (-.4, .6)), ((58, -33, 14), (.2, -.5))]):
        m = pz('b3_rbc_%d' % k, V3, 'Eritrocito', 'Red blood cell', '#dc2626', 'rbc'); m.cur = lin('#d4202c' if k != 1 else '#be1d2a'); rbc(m, c, 10.5, t, 800 + k)
    EXTRA['rutas'] = rutas
    EXTRA['hendidura'] = [round(gx(i), 1) for i in range(NG)]

# ───────────────────────── nefrona completa por tramos ─────────────────────────
def epitelio(mo, mi, P, R, ring, win, tipo, seed, ang=.95):
    """Tubo con pared (radio exterior R, interior .78 R) y una ventana frontal (+z) en las filas win=(i0,i1): se ve el epitelio (células con relieve, borde en cepillo en el proximal)."""
    P = np.asarray(P, float); n = len(P); R = np.broadcast_to(np.asarray(R, float), (n,)).copy(); T, _, _ = frames(P); rr = np.random.default_rng(seed)
    z = np.array([0, 0, 1.]); V = []; D = []; Vi = []; OC = []
    for i in range(n):
        n1 = z - T[i] * np.dot(z, T[i]); n1 = nrm(n1) if np.linalg.norm(n1) > .2 else nrm(np.cross(T[i], [1, 0, 0])); n2 = np.cross(T[i], n1)
        for j in range(ring):
            th = 2 * math.pi * j / ring - math.pi + math.pi / ring; d = math.cos(th) * n1 + math.sin(th) * n2; D.append((i, j, th, d))
            cj_ = (j // 2); ci = i // 2; u = ((i % 2) + .5) / 2; v = ((j % 2) + .5) / 2; dome = math.sin(math.pi * u) * math.sin(math.pi * v)
            k = 1 + .085 * (dome - .5) + .02 * math.sin(3 * th + i * .6 + seed)
            V.append(P[i] + d * R[i] * k); OC.append(((math.sin(ci * 12.9898 + cj_ * 78.233 + seed * 3.1) * 43758.5453) % 1, dome))
    i0, i1 = win; F = []; ok = lambda i, j: not (i0 <= i < i1 and abs(((2 * math.pi * j / ring - math.pi + math.pi / ring) + math.pi) % (2 * math.pi) - math.pi) < ang)
    for i in range(n - 1):
        for j in range(ring):
            j2 = (j + 1) % ring; a, b, c, d = i * ring + j, i * ring + j2, (i + 1) * ring + j2, (i + 1) * ring + j
            if i0 <= i < i1 and abs((2 * math.pi * (j + .5) / ring - math.pi + math.pi / ring + math.pi) % (2 * math.pi) - math.pi) < ang: continue
            F += [(a, b, c), (a, c, d)]
    mo.add(V, F); cb = np.array(mo.cur, float); mo.C[-1] = np.array([cb * (.78 + .36 * h) * (.72 + .28 * min(1, d * 1.6)) for (h, d) in OC])
    # revestimiento interior con células
    rows = list(range(max(0, i0 - 1), min(n, i1 + 1))); Vi = []; Ci = []; idx = {}
    for i in rows:
        for j in range(ring):
            _, _, th, d = D[i * ring + j]; cel = (i // 2, j // 2); hh = (math.sin(cel[0] * 12.9 + cel[1] * 78.2 + seed) * 43758.5453) % 1
            dome = .5 + .5 * math.cos((i % 2) * math.pi - math.pi * .5) * math.cos(((j % 2) - .5) * math.pi * .6)
            bump = .05 * dome * (1 if tipo != 'thin' else .4)
            Vi.append(P[i] + d * R[i] * (.80 - bump)); Ci.append(hh)
            idx[(i, j)] = len(Vi) - 1
    Fi = []
    for ii in range(len(rows) - 1):
        for j in range(ring):
            j2 = (j + 1) % ring; i = rows[ii]
            th = 2 * math.pi * (j + .5) / ring - math.pi + math.pi / ring
            if abs((th + math.pi) % (2 * math.pi) - math.pi) < ang and i0 <= i < i1: continue
            a, b, c, d = idx[(i, j)], idx[(i, j2)], idx[(i + 1, j2)], idx[(i + 1, j)]
            Fi += [(a, c, b), (a, d, c)]
    # cantos de la ventana: del borde exterior al interior
    Ve = list(V)
    mi_cols = {'pct': ('#fde68a', '#fcd34d'), 'thin': ('#bae6fd', '#e0f2fe'), 'tal': ('#fdba74', '#fb923c'), 'dct': ('#bbf7d0', '#86efac'), 'cd': ('#ddd6fe', '#f9a8d4')}[tipo]
    o = mi.n(); mi.cur = lin(mi_cols[0]); mi.add(Vi, Fi)
    col = np.array([lin(mi_cols[0]) if h < .8 else lin(mi_cols[1]) for h in Ci], float)
    if tipo == 'cd': col = np.array([lin('#ddd6fe') if h < .82 else lin('#f9a8d4') for h in Ci], float)
    mi.C[-1] = col * (.82 + .3 * np.array(Ci)[:, None])
    # cantos laterales
    Fr = []; Vr = []
    for i in range(i0, min(i1, n - 1)):
        for j in range(ring):
            th = 2 * math.pi * (j + .5) / ring - math.pi + math.pi / ring
            thp = 2 * math.pi * (j - .5) / ring - math.pi + math.pi / ring; thn = 2 * math.pi * (j + 1.5) / ring - math.pi + math.pi / ring
            edge = abs((th + math.pi) % (2 * math.pi) - math.pi) >= ang and (abs((thp + math.pi) % (2 * math.pi) - math.pi) < ang or abs((thn + math.pi) % (2 * math.pi) - math.pi) < ang)
            if edge:
                j2 = (j + 1) % ring; a, b = i * ring + j, (i + 1) * ring + j
                Vr += [V[a], V[b], Vi[idx[(i + 1, j)]], Vi[idx[(i, j)]]]
    if Vr:
        o = len(Vr); mi.cur = lin(mi_cols[0]); mi.add(Vr, [(k * 4, k * 4 + 1, k * 4 + 2) for k in range(o // 4)] + [(k * 4, k * 4 + 2, k * 4 + 3) for k in range(o // 4)])
    # borde en cepillo (proximal) o prolongaciones (otros)
    if tipo == 'pct':
        for i in rows:
            for j in range(ring):
                th = 2 * math.pi * (j + .5) / ring - math.pi + math.pi / ring
                if abs((th + math.pi) % (2 * math.pi) - math.pi) < ang + .3: continue
                for q in range(2):
                    base = Vi[idx[(i, j)]] + T[i] * (q - .5) * .9 + np.cross(T[i], D[i * ring + j][3]) * (rr.uniform(-.5, .5)); axis = P[i]; dd = nrm(axis - base)
                    mi.cur = lin('#fef3c7'); tubo(mi, np.array([base, base + dd * R[i] * .34]), np.array([.2, .08]), 4, cap0=False, cap1=True, rug=0)

def tejido(m, cx, cy, hx, hy, nx, ny, z0, amp, seed, kind='corteza'):
    """Fondo de tejido con relieve: malla paramétrica (u, v) de contorno ondulado y no rectangular. Corteza: bloque redondeado con lóbulos y hoyos; pirámide: trapecio de bordes suaves, punta redondeada y surcos longitudinales
    (los haces de túbulos). La altura cae a cero en el borde, que se curva hacia atrás; cara trasera cerrada; color por vértice con moteado."""
    r = np.random.default_rng(seed); ph = r.uniform(0, 6.28, 10); base = np.array(m.cur, float)
    V = []; Cc = []; F = []
    for i in range(nx):
        for j in range(ny):
            u = -1 + 2 * i / (nx - 1); v = -1 + 2 * j / (ny - 1)
            if kind == 'corteza':
                ud = u * math.sqrt(1 - v * v / 2); vd = v * math.sqrt(1 - u * u / 2); uu = .55 * ud + .45 * u; vv = .55 * vd + .45 * v
                th = math.atan2(vv, uu); wob = 1 + .045 * math.sin(3 * th + ph[0]) + .03 * math.sin(5 * th + ph[1]) + .02 * math.sin(9 * th + ph[2])
                x = cx + hx * uu * wob; y = cy + hy * vv * wob; e = max(abs(u), abs(v))
                rim = max(0.0, 1 - e ** 5) ** .5
                h = (math.sin(x * .045 + ph[3]) * math.sin(y * .06 + ph[4]) * .5 + math.sin(x * .11 + y * .07 + ph[5]) * .3 + math.sin(y * .13 - x * .05 + ph[6]) * .2)
                for (bx, by, br) in ((-150, 120, 30), (-60, 150, 26), (30, 112, 32), (-112, 62, 24), (60, 170, 22), (-30, 72, 22), (-170, 175, 20)):
                    h += 1.0 * math.exp(-((x - bx) ** 2 + (y - by) ** 2) / (2 * br * br))
                for (bx, by, br) in ((-90, 100, 8), (-40, 115, 7), (10, 150, 8), (-130, 85, 7), (-70, 170, 7)):
                    h -= .7 * math.exp(-((x - bx) ** 2 + (y - by) ** 2) / (2 * br * br))
                z = z0 + amp * (.5 + .5 * h) * rim; tono = .72 + .38 * (.5 + .5 * math.sin(x * .31 + ph[7]) * math.sin(y * .27 + ph[8])) + .14 * math.sin(x * .9 + y * .7 + ph[9]) + .18 * (h - .3)
            else:
                t = (v + 1) / 2; y = cy + hy * v                                        # v: -1 punta … +1 base
                hw = hx * (.30 + .70 * t ** .85) * (1 + .03 * math.sin(y * .05 + ph[0])); x = cx + u * hw
                tip = min(1.0, t / .10) ** .5; top = min(1.0, (1 - t) / .06) ** .5; edge = max(0.0, 1 - u ** 4) ** .5
                surcos = .5 + .5 * math.cos(u * 6.5 * math.pi + .5 * math.sin(y * .02 + ph[1]) + u * u * 2.0)
                h = .65 * surcos + .25 * math.sin(y * .035 + u * 3 + ph[2]) * math.sin(u * 8 + ph[3]) + .15 * math.sin(y * .09 + ph[4])
                z = z0 + amp * (.4 + .6 * h) * edge * tip * top; tono = .72 + .50 * surcos + .08 * math.sin(y * .15 + u * 20)
            V.append((x, y, z)); Cc.append(base * tono)
    for i in range(nx - 1):
        for j in range(ny - 1):
            a, b, c, d = i * ny + j, (i + 1) * ny + j, (i + 1) * ny + j + 1, i * ny + j + 1; F += [(a, b, c), (a, c, d)]
    n1 = len(V); Vb = [(x, y, z0 - 4.0) for (x, y, z) in V]; Fb = [(a + n1, c + n1, b + n1) for (a, b, c) in F]
    m.add(np.array(V + Vb, float), F + Fb); m.C[-1] = np.array(Cc + Cc, float)

def nefrona_n4():
    V4 = [4]
    C4 = np.array([-130., 125., 0.]); vpd4 = unit(.93, .37, 0); w4 = np.array([-.37, .93, 0.]); s4 = 28 / 36.0
    # fondo: corteza y médula como tejido con relieve (no láminas planas): rejillas de altura con ondulaciones, bultos y bordes redondeados
    mc = pz('n4_corteza', V4, 'Corteza', 'Cortex', '#7c4a2d', 'corteza', op=.8); tt = MC(); tt.cur = lin('#c26a3f')
    tejido(tt, -35, 113, 172, 78, 90, 56, -58, 16.0, 91, kind='corteza'); mc.add(tt.arr(), tt.F); mc.C = tt.C
    mm = pz('n4_medula', V4, 'Médula (pirámide)', 'Medulla (pyramid)', '#7f1d1d', 'medula', op=.7); tm = MC(); tm.cur = lin('#9b3232')
    tejido(tm, 20, -127, 195, 171, 70, 90, -58, 13.0, 92, kind='piramide'); mm.add(tm.arr(), tm.F); mm.C = tm.C
    # corpúsculo pequeño
    info = corpusculo('n4_', V4, C4, s4, vpd4, w4, 7, con_pod=False, ventana=True)
    # trayecto de la nefrona (centro del túbulo, radios) y sus tramos
    segs = []
    def seg(nombre, ctrl, r0, r1, step=3.0, tipo='pct', col='#fbbf24', win=None, wob=.05):
        ctrl = np.asarray(ctrl, float); L = np.sum(np.linalg.norm(np.diff(ctrl, axis=0), axis=1)); n = max(8, int(L / step))
        P = smooth_path(ctrl, n); R = np.linspace(r0, r1, n) * onda(n, wob, max(2, L / 45), 40 + len(segs))
        segs.append(dict(n=nombre, P=P, R=R, tipo=tipo, col=col, win=win)); return P
    Cu = C4
    pct = [Cu + unit(-.55, -.83, 0) * 26, (-146, 98, 3), (-152, 82, 9), (-128, 74, 14), (-100, 84, -10), (-122, 62, -14), (-92, 58, 10), (-70, 76, 2), (-76, 52, 11), (-54, 50, -2), (-47, 36, 0), (-43, 14, 0)]
    seg('pct', pct, 7.2, 7.0, 3.0, 'pct', '#fbbf24', (0.30, 0.62))
    seg('pcr', [(-43, 14, 0), (-42, 0, 0), (-41, -80, 0), (-39, -158, 0)], 6.9, 6.3, 3.0, 'pct', '#f6d365', (0.22, 0.70), wob=.03)
    seg('dsc', [(-39, -158, 0), (-37, -190, 0), (-34, -226, 0), (-20, -252, 0), (-2, -256, 0)], 4.4, 2.9, 3.0, 'thin', '#7dd3fc', (0.18, 0.55))
    seg('hpin', [(-2, -256, 0), (12, -248, 0), (14, -226, 0)], 2.9, 2.9, 2.5, 'thin', '#7dd3fc')
    seg('asf', [(14, -226, 0), (14, -190, 0), (13, -140, 0), (12, -120, 0)], 2.9, 3.1, 3.0, 'thin', '#bae6fd', (0.15, 0.6))
    seg('tal', [(12, -120, 0), (11, -60, 0), (11, 20, 0), (11, 78, 0), (6, 112, 0), (-30, 124, -4), (-66, 130, -2), tuple(C4 + vpd4 * 28 + np.array([6, 0, 0]) * 1.0)], 5.4, 5.6, 3.0, 'tal', '#fb923c', (0.18, 0.5))
    pe = segs[-1]['P'][-1]
    seg('dct', [pe, (-70, 146, -10), (-58, 160, -12), (-44, 148, 0), (-26, 164, 12), (-8, 150, 2), (12, 166, -9), (34, 150, 2), (52, 132, 0)], 5.6, 4.6, 3.0, 'dct', '#4ade80', (0.45, 0.75))
    seg('cd', [(52, 132, 0), (62, 108, 0), (62, 40, 0), (62, -40, 0), (56, -120, 0), (42, -200, 0), (27, -255, 0), (22, -284, 0)], 4.2, 8.6, 3.2, 'cd', '#a78bfa', (0.35, 0.7))
    # tributarias del colector (otros túbulos conectores)
    ex = []
    for nm, ctr, r in (('af1', [(112, 118, 0), (88, 100, 8), (66, 70, 2)], 3.4), ('af2', [(110, 18, 0), (88, 4, 6), (63, -22, 1)], 3.8)):
        ex.append((nm, smooth_path(ctr, 14), r))
    ntot = 0; P_all = []; seg_idx = {}; cur_sample = 0
    nombres = {'pct': ('Túbulo contorneado proximal', 'Proximal convoluted tubule'), 'pcr': ('Túbulo proximal recto', 'Proximal straight tubule'), 'dsc': ('Asa de Henle: rama descendente fina', 'Loop of Henle: thin descending limb'),
               'hpin': ('Asa de Henle: curva', 'Loop of Henle: hairpin'), 'asf': ('Asa de Henle: rama ascendente fina', 'Loop of Henle: thin ascending limb'),
               'tal': ('Rama ascendente gruesa', 'Thick ascending limb'), 'dct': ('Túbulo contorneado distal', 'Distal convoluted tubule'), 'cd': ('Túbulo colector', 'Collecting duct')}
    for s_ in segs:
        P, R, tipo = s_['P'], s_['R'], s_['tipo']; es, en = nombres[s_['n']]
        mo = pz('n4_' + s_['n'], V4, es, en, s_['col'], s_['n'], s=None); mo.cur = lin(s_['col'])
        mi = pz('n4_' + s_['n'] + '_epi', V4, es + ' (epitelio)', en + ' (epithelium)', s_['col'], s_['n']) if s_['win'] else MC()
        n = len(P)
        if s_['win']: i0, i1 = int(s_['win'][0] * n), int(s_['win'][1] * n)
        else: i0 = i1 = 0
        ring = 14 if s_['n'] not in ('dsc', 'hpin', 'asf') else 12
        epitelio(mo, mi, P, R, ring, (i0, i1), tipo, 90 + len(seg_idx))
        if s_['win']: PZ['n4_' + s_['n'] + '_epi']['meta']['rol'] = s_['n']
        seg_idx[s_['n']] = [cur_sample, cur_sample + n - 1]; cur_sample += n
        P_all += [[round(float(p[0]), 1), round(float(p[1]), 1), round(float(p[2]), 1), round(float(r), 2)] for p, r in zip(P, R)]
    for nm, P, r in ex:
        mo = pz('n4_' + nm, V4, 'Túbulo conector (otras nefronas)', 'Connecting tubule (other nephrons)', '#a78bfa', 'cd'); mo.cur = lin('#a78bfa')
        tubo(mo, P, np.linspace(r, r * 1.15, len(P)) * onda(len(P), .05, 1.4, 5), 10, cap0=False, cap1=False, rug=.04)
    # vasos del corpúsculo pequeño
    vas = pz('n4_arteriolas', V4, 'Arteriolas aferente y eferente', 'Afferent and efferent arterioles', '#f43f5e', 'aferente')
    u = vpd4; w = w4
    def Pt(a, b, z=0): return C4 + u * a + w * b + np.array([0, 0, z], float)
    PA = smooth_path([Pt(95, 45, 8), Pt(60, 22, 3), Pt(40, 11, 0), Pt(24, 5, 0), Pt(10, 3.5, 0)], 24); PE = smooth_path([Pt(88, -42, -8), Pt(58, -22, -2), Pt(40, -11, 0), Pt(24, -5, 0), Pt(10, -3.5, 0)], 24)
    vas.cur = lin('#f0506a'); a1 = arteriola(PA, 3.6, 3.0, 5, 12, '#f0506a'); a2 = arteriola(PE, 2.6, 2.3, 6, 12, '#a3153f'); vas.add(a1.arr(), a1.F); vas.add(a2.arr(), a2.F); vas.C = [a1.C[0], a2.C[0]]
    mdp = pz('n4_md', V4, 'Mácula densa', 'Macula densa', '#bef264', 'md'); mdp.cur = lin('#bef264')
    Pe = [q for q in segs if q['n'] == 'tal'][0]['P']; nn = len(Pe); placa_md(mdp, Pe, 5.4, nn - 11, nn - 2, w4, '#bef264', 8)
    EXTRA['trayecto'] = dict(P=P_all, seg=seg_idx, corp=[round(float(x), 1) for x in C4], R4=28.0)
    EXTRA['n4_poro'] = [round(float(x), 1) for x in (C4 + vpd4 * 28 + np.array([6, 0, 0]))]

# ───────────────────────── riñón: nefrona dibujada sobre el corte ─────────────────────────
def rinon():
    """Nefrona dentro del riñón del atlas (vista 1, paso 3): trazado de nefrona_k1.json (tools/neuro/nefrona_k1_gen.py) con calibre variable y células en la pared; corpúsculo con ovillo continuo y cápsula."""
    f = os.path.join(AQUI, 'nefrona_k1.json')
    if not os.path.exists(f): return
    K = json.load(open(f))
    m = pz('k1_nefrona', [1], 'Nefrona (esquema ampliado)', 'Nephron (enlarged schematic)', '#fde047', 'nef', s=[3])
    for q, sgm in enumerate(K['tramos']):
        P = smooth_path(sgm['p'], max(10, int(sgm['n']) * 2)); R = np.linspace(sgm['r'][0], sgm['r'][1], len(P)) * onda(len(P), .13, 3.0, 5 + q)
        celular(m, P, R, 12, sgm['c'], 20 + q, 2, 2, .07, cap0=sgm.get('c0', False), cap1=sgm.get('c1', False), rug=.04)
    cc = np.array(K['corp']['c'], float); Rr = K['corp']['R']; vpd = unit(*K['corp']['vpd']); w = np.array([-vpd[1], vpd[0], 0.])
    corpusculo('k1_', [1], cc, Rr / 36.0, vpd, w, 23, con_pod=False, ventana=True)
    for nm in ('k1_capsula', 'k1_glomerulo'): PZ[nm]['meta']['s'] = [3]

# ───────────────────────── exportación ─────────────────────────
def conv(V, piv):
    V = np.asarray(V, float) - np.asarray(piv, float)
    return [(float(p[0]), float(-p[2]), float(p[1])) for p in V]

def plantillas():
    for nom, es, en, col, rol, fn in (('tpl_agua', 'Agua', 'Water', '#7dd3fc', 'agua', t_agua), ('tpl_na', 'Sodio y cloro', 'Sodium and chloride', '#fde047', 'na', t_na), ('tpl_k', 'Potasio', 'Potassium', '#4ade80', 'k', t_k),
                                      ('tpl_h', 'Hidrogeniones', 'Hydrogen ions', '#f87171', 'h', t_h), ('tpl_glu', 'Glucosa', 'Glucose', '#fb923c', 'glu', t_glu), ('tpl_alb', 'Albúmina', 'Albumin', '#a78bfa', 'alb', t_alb),
                                      ('tpl_bloq', 'Transportador bloqueado', 'Blocked transporter', '#ef4444', 'bloq', t_bloq)):
        fn(pz(nom, [0], es, en, col, rol))

def construye():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    plantillas()
    # V2/V5: corpúsculo grande
    C = np.zeros(3); vpd = unit(.75, .62, 0); w = np.array([-vpd[1], vpd[0], 0.])
    info = corpusculo('c2_', [2, 5], C, 1.0, vpd, w, 11, True, True, steps=[1, 2, 3])
    PZ['c2_glomerulo']['meta']['s'] = None
    neck('c2_', [2, 5], C, 36.0, info['upd'])
    vv = vascular('c2_', [2, 5], C, vpd, w)
    barrera(); nefrona_n4(); rinon()
    EXTRA['c2'] = dict(vpd=[round(float(x), 3) for x in vpd], w=[round(float(x), 3) for x in w], R=36.0, Rt=info['Rt'], pod=[[round(float(x), 1) for x in p] for p in info['pts']],
                       PA=[[round(float(x), 1) for x in p] for p in vv['PA'][::4]], PE=[[round(float(x), 1) for x in p] for p in vv['PE'][::4]], PT=[[round(float(x), 1) for x in p] for p in vv['PT'][::4]])
    inf = {}
    for nombre, d in PZ.items():
        m = d['m']; V = m.arr(); F = np.array(m.F, int); piv = d['meta']['o']
        me = bpy.data.meshes.new(nombre); me.from_pydata(conv(V, piv), [], [tuple(int(a) for a in f) for f in F]); me.update()
        if d['meta']['vc']:
            Cc = m.col(); assert len(Cc) == len(V), (nombre, len(Cc), len(V))
            ca = me.color_attributes.new(name='Col', type='FLOAT_COLOR', domain='POINT'); ca.data.foreach_set('color', np.hstack([Cc, np.ones((len(V), 1))]).reshape(-1))
        ob = bpy.data.objects.new(nombre, me); bpy.context.collection.objects.link(ob)
        if d['morph']:
            bpy.context.view_layer.objects.active = ob; ob.shape_key_add(name='Basis', from_mix=False)
            for k, Vk in d['morph'].items():
                assert len(Vk) == len(V), (nombre, k); sk = ob.shape_key_add(name=k, from_mix=False); sk.data.foreach_set('co', np.array(conv(Vk, piv), float).reshape(-1))
        meta = dict(d['meta']); meta['nv'] = int(len(V)); meta['nt'] = int(len(F)); meta['mo'] = list(d['morph'].keys())
        meta['bb'] = [[round(float(x), 2) for x in V.min(0)], [round(float(x), 2) for x in V.max(0)]]; inf[nombre] = meta
    os.makedirs(SAL, exist_ok=True)
    bpy.ops.export_scene.gltf(filepath=os.path.join(SAL, 'nefrona.glb'), export_format='GLB', export_yup=True, export_apply=False, export_materials='NONE', export_normals=False,
                              export_vertex_color='ACTIVE', export_active_vertex_color_when_no_material=True, export_morph=True, export_morph_normal=False,
                              export_draco_mesh_compression_enable=True, export_draco_mesh_compression_level=6, export_draco_position_quantization=15)
    with open(os.path.join(SAL, 'nefrona.json'), 'w', encoding='utf-8') as f:
        json.dump({'piezas': inf, 'rot': LAB, 'extra': EXTRA, 'nota': 'Esquema no a escala. Generado por tools/neuro/nefrona.py (sin primitivas).'}, f, ensure_ascii=False, separators=(',', ':'))
    print('piezas', len(inf), 'vértices', sum(i['nv'] for i in inf.values()), 'triángulos', sum(i['nt'] for i in inf.values()))

if __name__ == '__main__':
    construye()
