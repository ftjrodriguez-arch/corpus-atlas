"""Utilidades comunes de B7.1 n.º 5 (nervios): lee las mallas en reposo del hombre (m_lr de b71_nervios_exportar.js)."""
import json, os, numpy as np
M = os.environ.get('NERV_MALLAS', 'X:/tmp/corpus-v173/FINAL/B7/nervios/mallas')
IDX = json.load(open(os.path.join(M, 'm_lr.json'), encoding='utf-8'))
_bin = np.memmap(os.path.join(M, 'm_lr.bin'), dtype=np.uint8, mode='r')
POR_ID = {d['id']: d for d in IDX}

def malla(i):
    d = POR_ID[i]; o = d['o']
    V = np.frombuffer(_bin[o:o + d['n'] * 12].tobytes(), dtype=np.float32).reshape(-1, 3).astype(float)
    F = np.frombuffer(_bin[o + d['n'] * 12:o + d['n'] * 12 + d['t'] * 12].tobytes(), dtype=np.uint32).reshape(-1, 3).astype(int)
    return V, F

def buscar(pat, sys=None, lado=None):
    import re
    r = re.compile(pat, re.I)
    return [d for d in IDX if r.search(d['en']) and (sys is None or d['sys'] == sys) and (lado is None or d['side'] == lado)]

def seccion(i, y, b=0.003):
    """Vértices de la malla i con |y' - y| < b: devuelve (n, centro, mín, máx) o None."""
    V, _ = malla(i)
    s = V[np.abs(V[:, 1] - y) < b]
    if len(s) == 0: return None
    return len(s), np.round(s.mean(0), 4), np.round(s.min(0), 4), np.round(s.max(0), 4)

def mas_cercano(i, p):
    V, _ = malla(i)
    k = np.argmin(((V - np.array(p)) ** 2).sum(1))
    return np.round(V[k], 4), float(np.sqrt(((V[k] - p) ** 2).sum()))
