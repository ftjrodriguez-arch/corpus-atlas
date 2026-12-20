#!/usr/bin/env python3
"""Cóclea propia del atlas: tubo óseo en espiral alrededor del modíolo, con escala vestibular y escala timpánica (B2.3b).

El modelo del NIH (resonancia magnética) tiene la cóclea fundida en dos masas sin espiral, así que no sirve para enseñar las vueltas.
Esta cóclea se genera con numpy (sin Blender) a partir de las medidas de los libros y se coloca en el sitio de la cóclea NIH:
  - Vueltas: 2,5 (Snell, Anatomía clínica 10.ª ed.: «dos vueltas y media»; Drake, Gray. Anatomía para estudiantes, cap. 8: «dos vueltas y media
    o dos vueltas y tres cuartos»; Latarjet, Anatomía humana, 4.ª ed., t. I: «tres vueltas» contando el ápice).
  - Diámetro del tubo óseo: 1,5-2 mm en la base (Latarjet, lámina de los contornos); se estrecha hacia el ápice (cada vuelta tiene un radio menor,
    Snell: «la estructura es cónica»).
  - Altura (5 mm) y diámetro de la base (9 mm): los libros del usuario no dan la cifra; se toman de la cóclea previa del atlas (cabecera de
    hr/cabeza_nv.txt, 4,5 mm de alto y unos 9 mm de ancho en la base) y coinciden con los valores habituales (altura ~5 mm, base ~9 mm).
  - Eje: base posteromedial y ápice anterolateral (Snell, Gray), el de la cóclea previa del atlas. Sentido: oído derecho, antihorario de la base al
    ápice visto desde el ápice (hélice dextrógira respecto al eje base -> ápice); el izquierdo es el espejo (x -> -x).
  - Escalas: dos tubos en D separados por la lámina espiral (hueco de 0,15 mm, que es la cresta ósea y el conducto coclear, no perilinfa); se
    funden en el helicotrema, en la última media vuelta.
Todo en mm (coordenadas del atlas); devuelve vértices y caras de dos mallas cerradas (escala vestibular, escala timpánica).
"""
import numpy as np

TURNS = 2.5          # vueltas (Snell, Gray)
R0 = 3.5             # mm, radio de la línea media de la vuelta basal
R1 = 1.1             # mm, radio de la línea media en el ápice
A0 = 1.0             # mm, semianchura radial del tubo en la base (diámetro 2 mm, Latarjet 1,5-2 mm)
B0 = 0.65            # mm, semialtura de cada escala en la base
PITCH = 1.55         # mm por vuelta
GAP = 0.15           # mm, lámina espiral y conducto coclear entre las dos escalas
NSEC = 140           # secciones a lo largo del tubo
NRING = 22           # puntos por sección


def _perfil(A, B, gap, sentido):
    """Sección en D: media elipse (sentido +1 hacia el ápice, -1 hacia la base) y base plana junto a la lámina espiral."""
    n_arc = NRING * 2 // 3; n_flat = NRING - n_arc
    ph = np.linspace(0, np.pi, n_arc, endpoint=False)
    arco = np.stack([A * np.cos(ph), sentido * (gap / 2 + B * np.sin(ph))], 1)
    xs = np.linspace(-A, A, n_flat + 1)[:-1]
    plano = np.stack([xs, np.full_like(xs, sentido * gap / 2)], 1)
    return np.vstack([arco, plano])


def _tubo(O, a, u, w, th, escala, gap_f, sentido):
    """Barre la sección en D por la espiral. th: ángulos; escala: factor de cierre (cúpula); gap_f: hueco entre escalas en cada ángulo."""
    k = np.log(R0 / R1) / (TURNS * 2 * np.pi)
    V = []
    for t, sc, g in zip(th, escala, gap_f):
        r = R0 * np.exp(-k * t); f = np.sqrt(r / R0)                 # el tubo se estrecha con el radio
        er = np.cos(t) * u + np.sin(t) * w
        c = O + r * er + (PITCH * t / (2 * np.pi)) * a
        P = _perfil(A0 * f * sc, B0 * f * sc, g * sc, sentido)
        V.append(c + P[:, :1] * er + P[:, 1:] * a)
    V = np.array(V); n, m = V.shape[:2]
    F = []
    for i in range(n - 1):
        for j in range(m):
            j2 = (j + 1) % m
            a0, a1, b0, b1 = i * m + j, i * m + j2, (i + 1) * m + j, (i + 1) * m + j2
            F += [[a0, a1, b1], [a0, b1, b0]]
    V = V.reshape(-1, 3); F = np.array(F)
    # tapas en los dos extremos (vértices propios, como en construir.cerrar)
    out = [F]; nv = [V]; base = len(V)
    for ring in (np.arange(m), np.arange((n - 1) * m, n * m)):
        c = V[ring].mean(0); nv.append(V[ring]); nv.append(c[None]); s = base
        out.append(np.array([[s + (j + 1) % m, s + j, s + m] for j in range(m)])); base += m + 1
    return np.vstack(nv), np.vstack(out)


def _volumen(V, F):
    return float(np.einsum('ij,ij->i', V[F[:, 0]], np.cross(V[F[:, 1]], V[F[:, 2]])).sum() / 6)


def espiral(O, a, u, adelanto=0.5):
    """O: punto del eje a la altura de la primera sección; a: eje (base -> ápice); u: dirección radial en el ángulo 0.
    El tubo empieza adelanto mm antes del ángulo 0 (dentro del vestíbulo). Devuelve (V_vest, F_vest, V_timp, F_timp, datos)."""
    a = a / np.linalg.norm(a); u = u - u.dot(a) * a; u /= np.linalg.norm(u); w = np.cross(a, u)
    T = TURNS * 2 * np.pi; t0 = -adelanto / R0
    # cúpula del ápice: las últimas secciones cierran como un casquete
    L = 0.5 / R1; ncap = 8
    th = np.concatenate([np.linspace(t0, T, NSEC), T + np.linspace(0, L, ncap + 1)[1:]])
    esc = np.ones(len(th)); s = (th[-ncap:] - T) / L; esc[-ncap:] = np.sqrt(np.clip(1 - s ** 2, 0, 1)) + 1e-3
    # el hueco entre escalas se cierra en la última media vuelta (helicotrema)
    h0 = T - 0.5 * 2 * np.pi; q = np.clip((th - h0) / (T - h0), 0, 1); gap = GAP * (1 - q * q * (3 - 2 * q)) + 0.04   # nunca 0: las dos mallas no se tocan
    Vv, Fv = _tubo(O, a, u, w, th, esc, gap, +1)
    # la escala timpánica empieza más allá del vestíbulo (ventana redonda: extremo ciego), a 0,6 rad del comienzo de la vestibular
    m = th > 0.6
    Vt, Ft = _tubo(O, a, u, w, th[m], esc[m], gap[m], -1)
    for V, F, nom in ((Vv, Fv, 'v'), (Vt, Ft, 't')):
        if _volumen(V, F) < 0: F[:] = F[:, ::-1]
    # medidas (todo en mm)
    P = np.vstack([Vv, Vt]); R = P - O; h = R @ a; rad = np.hypot(R @ u, R @ w)
    datos = {'vueltas': TURNS, 'altura_mm': float(h.max() - h.min()), 'diametro_base_mm': float(2 * rad.max()),
             'diametro_tubo_base_mm': float(2 * A0), 'altura_tubo_base_mm': float(2 * (B0 + GAP / 2)),
             'longitud_linea_media_mm': float(np.sum(np.linalg.norm(np.diff(
                 np.array([O + R0 * np.exp(-np.log(R0 / R1) / T * t) * (np.cos(t) * u + np.sin(t) * w) + PITCH * t / (2 * np.pi) * a
                           for t in np.linspace(0, T, 400)]), axis=0), axis=1))),
             'volumen_mm3': abs(_volumen(Vv, Fv)) + abs(_volumen(Vt, Ft))}
    return Vv, Fv, Vt, Ft, datos
