#!/usr/bin/env python3
"""B12.3 · Digestión: formas orgánicas (solo numpy; el color por vértice lo pone m.cur). Se usan desde digestion.py y digestion_pared.py, dentro de Blender, sin primitivas:
bolo y quimo (grumos irregulares, no esferas), gota de ácido, bolsa de gas y copa de la célula caliciforme (superficie de revolución con cuello, copa y boca abierta, con ondulación)."""
import math
import numpy as np
from audicion_base import *

sst = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((np.asarray(x, float) - a) / (b - a), 0, 1))

def _vari(h, rr, j=.07):
    c = np.asarray(lin(h), float); return tuple(np.clip(c * (1 + j * (rr.random() * 2 - 1)), 0, 1))

def bolo(m, seed=11):
    """Bolo alimenticio: un cuerpo alargado y abollado con 4 grumos unidos y migas en la superficie (media 1 de radio; el visor lo escala)."""
    rr = np.random.default_rng(seed); m.cur = _vari('#fff0d2', rr, .05)
    lobulo(m, (0, 0, 0), 1.0, (1.4, .82, .78), seed, nu=22, nv=15, rug=.36, abult=[((1, .2, 0), .26, .4), ((-.6, .5, .3), .22, .35), ((.1, -.8, .5), .2, .3)])
    for q in range(4):
        d = np.asarray(nrm(rr.normal(size=3))) * np.array([1.35, .8, .8]); m.cur = _vari('#f5e3bd', rr, .08)
        lobulo(m, d * .78, rr.uniform(.36, .58), (1.1, .9, .85), seed + q + 1, nu=14, nv=10, rug=.42)
    for q in range(6):
        d = np.asarray(nrm(rr.normal(size=3))) * np.array([1.5, .9, .9]); m.cur = _vari('#e8cf9c', rr, .1)
        lobulo(m, d * 1.02, rr.uniform(.13, .22), (1, 1, 1), seed + 20 + q, nu=8, nv=6, rug=.3)

def quimo(m, seed=15):
    """Quimo: nube de 9 fragmentos pequeños y desiguales, con aspecto de papilla (no una bola ni un óvalo)."""
    rr = np.random.default_rng(seed)
    for q in range(9):
        d = np.asarray(nrm(rr.normal(size=3))) * rr.uniform(.25, .85) * np.array([1.1, .9, .9]); m.cur = _vari('#e3cfa0', rr, .1)
        lobulo(m, d, rr.uniform(.26, .46), (rr.uniform(.8, 1.3), rr.uniform(.7, 1.1), rr.uniform(.8, 1.2)), seed + q, nu=12, nv=9, rug=.45)

def gota(m, seed=12):
    """Gota ácida: forma de lágrima irregular con una gotita satélite."""
    rr = np.random.default_rng(seed); m.cur = _vari('#12a83c', rr, .05)
    lobulo(m, (0, 0, 0), .8, (.85, 1.45, .85), seed, nu=12, nv=9, rug=.2, abult=[((0, 1, 0), .5, .25)])
    m.cur = _vari('#1fc450', rr, .05); lobulo(m, (.55, -.75, .25), .3, (1, 1.1, 1), seed + 1, nu=8, nv=6, rug=.25)

def burbuja(m, seed=13):
    """Bolsa de gas: dos o tres cámaras unidas, de contorno ondulado."""
    rr = np.random.default_rng(seed); m.cur = _vari('#d5dcff', rr, .05)
    lobulo(m, (0, 0, 0), 1.0, (1.15, 1, .95), seed, nu=14, nv=10, rug=.2)
    for q in range(2):
        d = np.asarray(nrm(rr.normal(size=3))) * .75; m.cur = _vari('#c4ccff', rr, .06); lobulo(m, d, rr.uniform(.45, .65), (1, 1, 1), seed + q + 1, nu=10, nv=8, rug=.22)

def copa(m, base, eje, H, Rmax, Rstem, seed, ring=22, n=26, rug=.07, col_base=None):
    """Copa de la célula caliciforme: superficie de revolución con cuello estrecho (donde va el núcleo), copa que se ensancha llena de moco y boca más estrecha, abierta hacia `eje`.
    Contorno ondulado (ruido en ángulo y altura); cerrada por abajo con un casquete. Devuelve el anillo de la boca."""
    rr = np.random.default_rng(seed); a = nrm(np.asarray(eje, float)); u = nrm(np.cross(a, [0.31, .83, .46] if abs(a[1]) < .9 else [1, 0, 0])); v = np.cross(a, u)
    th = np.linspace(0, 2 * math.pi, ring, endpoint=False); t = np.linspace(0, 1, n); ph = rr.uniform(0, 6.28, 3)
    r = (Rstem * (1 + .18 * np.sin(t * 8 + ph[0])) + (Rmax - Rstem) * sst(.26, .70, t)) * (1 - .34 * sst(.82, 1.0, t)) * (1 - .55 * np.exp(-(t / .035) ** 2))
    G = []
    for i in range(n):
        k = 1 + rug * (np.sin(2 * th + ph[1] + 3 * t[i]) * .6 + np.sin(3 * th + ph[2] - 2 * t[i]) * .4)
        G.append(base + a * H * t[i] + (np.outer(np.cos(th), u) + np.outer(np.sin(th), v)) * (r[i] * k)[:, None])
    G = np.array(G); malla_rejilla(m, G, cerrado_j=True)
    tapa_abanico(m, G[0], base - a * Rstem * .5, invertir=True)
    return G[-1]
