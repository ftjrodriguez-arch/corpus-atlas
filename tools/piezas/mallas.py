"""Utilidades comunes: lectura de las mallas exportadas con exportar_mallas.js, componentes conexas y medidas.
Solo necesita numpy (sirve tanto en Python normal como dentro de Blender)."""
import json, os
import numpy as np

CARPETA = os.environ.get('CORPUS_MALLAS', r'X:\tmp\corpus-v173\piezas\mallas')


class Juego:
    """Juego de mallas (m_lr, m_hr o f_lr). J.pieza(nombre_en_inglés, lado) -> (V, F, registro)."""

    def __init__(self, nombre):
        self.idx = json.load(open(os.path.join(CARPETA, nombre + '.json'), encoding='utf-8'))
        self.b = np.memmap(os.path.join(CARPETA, nombre + '.bin'), dtype=np.uint8, mode='r')
        self.por = {}
        for r in self.idx:
            self.por.setdefault((r['en'], r['side']), []).append(r)
        self.pid = {r['id']: r for r in self.idx}

    def leer(self, r):
        n, t, o = r['n'], r['t'], r['o']
        V = np.frombuffer(self.b[o:o + n * 12].tobytes(), np.float32).reshape(-1, 3).astype(float)
        F = np.frombuffer(self.b[o + n * 12:o + n * 12 + t * 12].tobytes(), np.uint32).reshape(-1, 3).astype(int)
        return V, F

    def pieza(self, en, lado):
        L = self.por.get((en, lado)) or self.por.get((en, ''))
        if not L:
            raise KeyError((en, lado))
        V, F = self.leer(L[0])
        return V, F, L[0]

    def id(self, i):
        return self.leer(self.pid[i])


def soldar(V, F, tol=1e-6):
    """Une los vértices que coinciden. Devuelve V, F y el índice nuevo de cada vértice antiguo."""
    q = np.round(V / tol).astype(np.int64)
    _, pr, inv = np.unique(q, axis=0, return_index=True, return_inverse=True)
    inv = inv.ravel()
    G = inv[F]
    G = G[(G[:, 0] != G[:, 1]) & (G[:, 1] != G[:, 2]) & (G[:, 0] != G[:, 2])]
    return V[pr], G, inv


def componentes(V, F):
    """Componente conexa de cada vértice (después de soldar), de mayor a menor."""
    W, G, inv = soldar(V, F)
    n = len(W)
    p = np.arange(n)
    E = np.vstack([G[:, [0, 1]], G[:, [1, 2]]])
    while True:
        m = np.minimum(p[E[:, 0]], p[E[:, 1]])
        q = p.copy()
        np.minimum.at(q, E[:, 0], m)
        np.minimum.at(q, E[:, 1], m)
        q = q[q]
        if (q == p).all():
            break
        p = q
    u, c = np.unique(p, return_counts=True)
    orden = {int(k): i for i, k in enumerate(u[np.argsort(-c)])}
    return np.array([orden[int(k)] for k in p])[inv], len(u)


def cerrada(V, F):
    """(aristas de borde, aristas no variedad, volumen con signo en mm3)"""
    W, G, _ = soldar(V, F)
    E = np.sort(np.vstack([G[:, [0, 1]], G[:, [1, 2]], G[:, [2, 0]]]), axis=1)
    _, c = np.unique(E, axis=0, return_counts=True)
    a, b, d = W[G[:, 0]], W[G[:, 1]], W[G[:, 2]]
    vol = float(np.einsum('ij,ij->i', a, np.cross(b, d)).sum() / 6)
    return int((c == 1).sum()), int((c > 2).sum()), vol * 1e9


def dmin(A, B, bloque=2000):
    """Distancia de cada punto de A al punto más cercano de B."""
    r = np.empty(len(A))
    b2 = (B * B).sum(1)
    for i in range(0, len(A), bloque):
        a = A[i:i + bloque]
        d = (a * a).sum(1)[:, None] + b2[None] - 2 * a @ B.T
        r[i:i + bloque] = np.sqrt(np.maximum(d.min(1), 0))
    return r
