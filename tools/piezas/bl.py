"""Utilidades para modelar dentro de Blender sin interfaz:
   "X:\\software\\Blender 5.2\\blender.exe" -b --factory-startup --python modelar_xxx.py -- <salida.json>
Coordenadas del atlas (x izquierda, y arriba, z delante) en metros. Lado derecho = x negativa."""
import sys, os, json
sys.dont_write_bytecode = True
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np
import bpy, bmesh
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from mallas import Juego, soldar, componentes, cerrada, dmin

LADOS = {'derecho': -1, 'izquierdo': 1}


def arbol(*piezas):
    """BVH de una o varias mallas (V, F)."""
    VV, FF, o = [], [], 0
    for V, F in piezas:
        VV.append(V); FF.append(F + o); o += len(V)
    V, F = np.vstack(VV), np.vstack(FF)
    return BVHTree.FromPolygons([Vector(v) for v in V], [tuple(int(i) for i in f) for f in F])


DIRS = [Vector(d).normalized() for d in ((.31, .87, .38), (-.71, .11, .69), (.23, -.43, -.87))]


def dentro(t, p):
    """¿Está p dentro de la malla cerrada t? Paridad de cortes en tres direcciones, por mayoría."""
    n = 0
    for d in DIRS:
        q, k = Vector(p), 0
        while True:
            h = t.ray_cast(q, d, 1.0)
            if h[0] is None or k > 200:
                break
            k += 1
            q = h[0] + d * 1e-6
        n += k & 1
    return n >= 2


def dist(t, p, signo=True):
    """Distancia a la superficie en metros (negativa si el punto está dentro)."""
    d = t.find_nearest(Vector(p))[3]
    return -d if signo and dentro(t, p) else d


def rayo(t, p, d, lim=0.2):
    h = t.ray_cast(Vector(p), Vector(d).normalized(), lim)
    return None if h[0] is None else (np.array(h[0]), h[3])


def suavizar_rejilla(A, it, fijo=None, peso=0.5):
    """Suaviza una rejilla (n, m, k) con sus cuatro vecinos; los bordes usan solo los que tienen."""
    A = A.copy()
    for _ in range(it):
        S = np.zeros_like(A); C = np.zeros(A.shape[:2] + (1,) * (A.ndim - 2))
        S[1:] += A[:-1]; C[1:] += 1
        S[:-1] += A[1:]; C[:-1] += 1
        S[:, 1:] += A[:, :-1]; C[:, 1:] += 1
        S[:, :-1] += A[:, 1:]; C[:, :-1] += 1
        B = A * (1 - peso) + S / C * peso
        A = B if fijo is None else np.where(fijo.reshape(fijo.shape + (1,) * (A.ndim - 2)), A, B)
    return A


def lamina(T, B):
    """Malla cerrada a partir de dos rejillas (n, m, 3): cara superficial T y cara profunda B."""
    n, m = T.shape[:2]
    V = np.vstack([T.reshape(-1, 3), B.reshape(-1, 3)])
    a = lambda i, j: i * m + j
    b = lambda i, j: n * m + i * m + j
    F = []
    for i in range(n - 1):
        for j in range(m - 1):
            F += [(a(i, j), a(i + 1, j), a(i + 1, j + 1)), (a(i, j), a(i + 1, j + 1), a(i, j + 1))]
            F += [(b(i, j), b(i + 1, j + 1), b(i + 1, j)), (b(i, j), b(i, j + 1), b(i + 1, j + 1))]
    for i in range(n - 1):
        F += [(a(i, 0), b(i, 0), b(i + 1, 0)), (a(i, 0), b(i + 1, 0), a(i + 1, 0))]
        F += [(a(i, m - 1), a(i + 1, m - 1), b(i + 1, m - 1)), (a(i, m - 1), b(i + 1, m - 1), b(i, m - 1))]
    for j in range(m - 1):
        F += [(a(0, j), a(0, j + 1), b(0, j + 1)), (a(0, j), b(0, j + 1), b(0, j))]
        F += [(a(n - 1, j), b(n - 1, j), b(n - 1, j + 1)), (a(n - 1, j), b(n - 1, j + 1), a(n - 1, j + 1))]
    return orientar(V, np.array(F))


def orientar(V, F):
    """Normales coherentes y hacia fuera (malla cerrada)."""
    bm = bmesh.new()
    vs = [bm.verts.new(v) for v in V]
    bm.verts.ensure_lookup_table()
    for f in F:
        try:
            bm.faces.new([vs[i] for i in f])
        except ValueError:
            pass
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.verts.index_update()
    V2 = np.array([v.co[:] for v in bm.verts]); F2 = np.array([[v.index for v in f.verts] for f in bm.faces])
    bm.free()
    if cerrada(V2, F2)[2] < 0:
        F2 = F2[:, ::-1]
    return V2, F2


def tubo(C, secciones):
    """Cuerpo cerrado por secciones: C (n,3) centros; secciones (n,k,3) contornos en el mismo sentido. Extremos en punta."""
    n, k = secciones.shape[:2]
    V = np.vstack([secciones.reshape(-1, 3), C[:1], C[-1:]])
    F = []
    for i in range(n - 1):
        for j in range(k):
            a, b = i * k + j, i * k + (j + 1) % k
            F += [(a, b, b + k), (a, b + k, a + k)]
    for j in range(k):
        F += [(n * k, (j + 1) % k, j), (n * k + 1, (n - 1) * k + j, (n - 1) * k + (j + 1) % k)]
    return orientar(V, np.array(F))


def unir(*L):
    VV, FF, o = [], [], 0
    for V, F in L:
        VV.append(V); FF.append(F + o); o += len(V)
    return np.vstack(VV), np.vstack(FF)


def guardar(ruta, piezas):
    """piezas: {id: (V, F)}. Las escribe en metros para empaquetar.js."""
    json.dump({k: {'p': np.round(V, 7).ravel().tolist(), 'i': np.asarray(F).ravel().tolist()} for k, (V, F) in piezas.items()}, open(ruta, 'w'))
    for k, (V, F) in piezas.items():
        print('PIEZA', k, 'v', len(V), 't', len(F), 'comp', componentes(V, F)[1], 'borde/nv/vol mm3', cerrada(V, F))


def salida(defecto):
    return sys.argv[sys.argv.index('--') + 1] if '--' in sys.argv else defecto
