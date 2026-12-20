#!/usr/bin/env python3
"""B12.6 · Formas orgánicas del oído (sin primitivas de Blender; numpy → from_pydata, color por vértice).
Sustituyen a las mallas tubulares del atlas en tres piezas y añaden las marcas de la clínica:
 · tuba auditiva: eje y secciones medidos sobre la malla del atlas; porción ósea (tercio posterolateral) y cartilaginosa (J de cartílago + pared membranosa) con boca faríngea acampanada y toro tubárico (PRO p. 142, 149);
 · músculo tensor del tímpano y músculo estapedio: vientre fusiforme con haces y tendón pálido que llega al martillo (el tensor, tras girar en la apófisis coclearifome) y a la cabeza del estribo (el estapedio, que sale de la eminencia piramidal) (PRO p. 147, 149);
 · platina del estribo anquilosada (marca de la cadena rígida): collar óseo irregular alrededor de la platina, en la ventana oval (la causa concreta no consta: sin confirmar);
 · flecha de corriente (plantilla): cuerpo, punta y aletas, para mostrar el sentido de la endolinfa."""
import math
import numpy as np
from audicion_base import *

def sst(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)

def eje_medido(V, ref0, nb=14):
    """Línea central y semiejes de una malla alargada: ref0 = punto cerca del que empieza el eje. Devuelve P (nb,3), a, b (semiejes en N y B) y T."""
    c = V.mean(0); Vt = np.linalg.svd(V - c, full_matrices=False)[2]; ax = Vt[0]
    t = (V - c) @ ax
    if np.linalg.norm(V[np.argmin(t)] - ref0) > np.linalg.norm(V[np.argmax(t)] - ref0): ax = -ax; t = -t
    cu = np.linspace(t.min(), t.max(), nb + 1); P = []
    for i in range(nb):
        sel = (t >= cu[i]) & (t <= cu[i + 1])
        P.append(V[sel].mean(0) if sel.any() else c + ax * (cu[i] + cu[i + 1]) / 2)
    P = np.array(P); P = smooth_path(P, nb)
    T, N, B = frames(P); a = np.zeros(nb); b = np.zeros(nb)
    for i in range(nb):
        sel = (t >= cu[i] - .6) & (t <= cu[i + 1] + .6); d = V[sel] - P[i]
        a[i] = np.percentile(np.abs(d @ N[i]), 90) if sel.any() else 1; b[i] = np.percentile(np.abs(d @ B[i]), 90) if sel.any() else 1
    k = np.ones(3) / 3; a = np.convolve(np.pad(a, 1, mode='edge'), k, 'valid'); b = np.convolve(np.pad(b, 1, mode='edge'), k, 'valid')
    return P, a, b

def musculo(m, V, ins, frac_t=.30, rt=.2, n=40, ring=14, seed=0, esc=1.0):
    """Vientre fusiforme con haces y tendón pálido. ins = punto de inserción (en el hueso): el tendón acaba allí; el eje medido sobre la malla del atlas va del origen a la inserción."""
    P0, a0, b0 = eje_medido(V, ins, 12)
    P0 = np.vstack([P0[::-1], ins]); ctrl = smooth_path(P0, n); u = np.linspace(0, 1, n)
    rb = max(a0.max(), b0.max()) * esc
    # el vientre ocupa [0, 1-frac_t]; el tendón [1-frac_t, 1]; ambos están ordenados desde el origen hasta la inserción: se invierte (ref_tendon es la inserción)
    ub = np.clip(u / (1 - frac_t), 0, 1); env = np.sin(math.pi * ub) ** .62
    r = np.where(u < 1 - frac_t, rb * (.12 + .88 * env), rt * (1 + .35 * np.exp(-((u - 1) / .05) ** 2)))
    r = np.maximum(r, rt * .8)
    r[0] = rb * .14
    rg = np.random.default_rng(seed)
    G, T, N, B = barrido_el(m, ctrl, r * 1.0, r * .84, ring=ring, cap0=False, cap1=False, rug=.10, ph=seed)
    # colores: vientre rojo con haces de fibras, tendón pálido (fascia aponeurótica)
    th = np.linspace(0, 2 * math.pi, ring, endpoint=False); C = []
    rojo = np.array(lin('#b5483f')); osc = np.array(lin('#8f2f2a')); pal = np.array(lin('#efe2cc'))
    for i in range(n):
        tv = sst(1 - frac_t - .10, 1 - frac_t + .03, u[i])
        for j in range(ring):
            haz = .80 + .26 * math.sin(7 * th[j] + .5 * seed) * math.sin(5 * u[i] + 2 * th[j]) + .06 * math.sin(23 * th[j])
            vent = (rojo * (1 - .35 * (1 - env[i] if u[i] < 1 - frac_t else 0)) + osc * .0) * haz
            C.append(vent * (1 - tv) + pal * (.93 + .07 * math.sin(7 * th[j] + 3 * u[i])) * tv)
    m.C = [np.array(C)]
    return dict(P=ctrl, r=r)

def tuba(m, V, ref_timp, boca=True, n=36, ring=20):
    """Tuba auditiva: extremo timpánico (óseo) y extremo faríngeo (cartilaginoso, acampanado). Sección elíptica alta y estrecha en el istmo."""
    P0, a0, b0 = eje_medido(V, ref_timp, 12)
    ctrl = smooth_path(np.array([P0[0], P0[len(P0) // 3], P0[2 * len(P0) // 3], P0[-1]]), n); u = np.linspace(0, 1, n)       # eje suave por cuatro puntos medidos
    L = np.linalg.norm(np.diff(ctrl, axis=0), axis=1).sum()
    ah = np.interp(u, np.linspace(0, 1, len(a0)), a0); bh = np.interp(u, np.linspace(0, 1, len(b0)), b0)
    base = np.maximum(np.interp(u, [0, .30, .38, .75, 1], [1.3, 1.05, .8, 1.1, 1.5]), .6)            # semieje horizontal
    alto = np.interp(u, [0, .30, .38, .75, 1], [1.6, 1.4, 1.2, 1.9, 2.6])                                  # semieje vertical (hendidura alta)
    flare = 1 + .55 * sst(.86, 1.0, u) ** 1.2
    a = base * flare * .9; b = alto * flare * (1 + .06 * np.sin(u * 14))
    G, T, N, B = barrido_el(m, ctrl, a, b, ring=ring, cap0=False, cap1=False, rug=.05, ph=2.0, ejeb=[0, 1, 0])
    th = np.linspace(0, 2 * math.pi, ring, endpoint=False); C = []
    hueso = np.array(lin('#e9dfc5')); cart = np.array(lin('#cfdbe8')); memb = np.array(lin('#d6918b')); mucosa = np.array(lin('#e8a9a0'))
    for i in range(n):
        for j in range(ring):
            lat = math.cos(th[j])                                    # +: pared lateral (membranosa); −: pared medial (J de cartílago)
            sec = cart * (.9 + .12 * math.sin(3 * th[j] + u[i] * 9)) if lat < .35 else memb
            h = sst(.30, .38, u[i])                                  # 0 = porción ósea; 1 = cartilaginosa
            col = hueso * (.94 + .06 * math.sin(u[i] * 40 + j)) * (1 - h) + sec * h
            col = col * (1 - .55 * sst(.9, 1.0, u[i])) + mucosa * .55 * sst(.9, 1.0, u[i]) * np.ones(3)
            C.append(col)
    m.C = [np.array(C)]
    # toro tubárico: reborde posterior de la boca faríngea (engrosamiento del cartílago)
    m.cur = lin('#dbe5ef'); i0 = int(n * .86); Q = ctrl[i0:]; sub = np.linspace(0, 1, len(Q))
    arc = np.linspace(.35 * math.pi, 1.65 * math.pi, 14)
    ring_pts = np.array([Q[-1] + (N[-1] * math.cos(t) * a[-1] * 1.02 + B[-1] * math.sin(t) * b[-1] * 1.02) * 1.05 for t in arc])
    tubo(m, ring_pts, .46, 8, cap0=True, cap1=True, rug=.18, ph=1.3)
    return dict(P=ctrl, a=a, b=b)

def collar(m, pla, nrm_, e1, a, b, seed=7):
    """Collar óseo irregular alrededor de la platina (anquilosis): anillo elíptico de grosor y relieve variables en el plano de la ventana oval."""
    e2 = nrm(np.cross(nrm_, e1)); e1 = nrm(np.cross(e2, nrm_)); n = 52; ph = np.linspace(0, 2 * math.pi, n, endpoint=False)
    rg = np.random.default_rng(seed); w = 1 + .25 * np.sin(3 * ph + 1) + .2 * np.sin(5 * ph + 2.2) + .1 * rg.normal(size=n)
    P = pla + np.outer(np.cos(ph) * (a + .22), e1) + np.outer(np.sin(ph) * (b + .22), e2) - nrm_ * .05
    P = np.vstack([P, P[:1]]); R = np.append(.42 * w, .42 * w[0])
    tubo(m, P, R, 10, cap0=False, cap1=False, rug=.25, ph=seed)
    # callos óseos: tres abultamientos sobre el collar
    for k, f in enumerate((.12, .45, .78)):
        q = pla + e1 * math.cos(2 * math.pi * f) * (a + .25) + e2 * math.sin(2 * math.pi * f) * (b + .25)
        cuerpo(m, q + nrm_ * .12, .5, (1.0, .9, 1.1), nu=14, nv=10, rug=.22, semilla=seed + k)

def flecha(m):
    """Plantilla de flecha de corriente (eje +z, largo 2, radio 1): cuerpo ahusado con cola en aletas y punta ancha. Se tiñe en el visor (rojo: caliente; azul: frío)."""
    # cuerpo: barrido con radio variable
    P = np.column_stack([np.zeros(14), np.zeros(14), np.linspace(-1.0, .35, 14)])
    R = np.interp(np.linspace(-1.0, .35, 14), [-1.0, -.7, .0, .35], [.05, .22, .26, .24])
    tubo(m, P, R, 10, cap0=True, cap1=False)
    # punta: cono abierto que arranca ancho y se cierra en la punta
    Pp = np.column_stack([np.zeros(10), np.zeros(10), np.linspace(.32, 1.0, 10)])
    Rp = np.interp(np.linspace(.32, 1.0, 10), [.32, .36, 1.0], [.20, .62, .0]) + 0.001
    tubo(m, Pp, Rp, 12, cap0=False, cap1=True)
    # aletas de la cola (láminas finas)
    for ang in (0, math.pi / 2, math.pi, 3 * math.pi / 2):
        c, s = math.cos(ang), math.sin(ang)
        V = np.array([[0, 0, -1.0], [c * .55, s * .55, -1.0], [c * .0, s * .0, -.55]])
        m.add(V, [(0, 1, 2)])
