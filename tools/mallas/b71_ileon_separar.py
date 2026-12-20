"""B7.1 n.º 4 (dentro de Blender): aparta el intestino delgado (n3498) del hueso coxal, el sacro, el psoas y el ilíaco derechos, la vejiga y el sigmoide ANTES de cortarlo
(así el anillo de corte sale ya común a las dos mitades). El colon ascendente con el ciego (n3504) NO se aparta: está entre el ilíaco, el psoas y el hueso coxal (los
atraviesa 5–10 mm en la malla de partida) y empujarlo contra uno lo mete en otro (150 pasadas: la alta resolución diverge a 22 mm y quedan 517 contactos); se deja tal como está
y se informa. Usa separar() de tools/piezas/forma.py (empuja hacia fuera cada vértice que entra en
un obstáculo o queda a menos de «hueco» y reparte el desplazamiento entre sus vecinos).

    blender -b --factory-startup --python tools/mallas/b71_ileon_separar.py -- <carpeta de trabajo> <informe.json>

Lee male.json y male_hr.json (anclas.js), otros.json y las mallas en reposo de exportar_mallas.js (CORPUS_MALLAS; juegos m_lr y m_hr; el psoas y el sacro no tienen alta
resolución: se usan los de normal); escribe male_sep.json y male_hr_sep.json con n3498 y n3504 apartados."""
import sys, os, json
sys.dont_write_bytecode = True
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'piezas'))
from forma import *
a = sys.argv[sys.argv.index('--') + 1:]
W, SAL = a[0], a[1]
HUECO = 0.0004          # 0,4 mm de holgura con el obstáculo
def cargar(n):
    J = json.load(open(os.path.join(W, n + '.json')))
    return {k: (np.array(v['pos'], float).reshape(-1, 3), np.array(v['idx'], int).reshape(-1, 3)) for k, v in J.items()}
O = cargar('otros'); JL, JH = Juego('m_lr'), Juego('m_hr')
INF = {}
for nom, suf in (('male', ''), ('male_hr', '_hr')):
    M = cargar(nom); J = JL if suf == '' else JH
    def ob(i):
        return (J if i in J.pid else JL).id(i)
    obst = [ob('n153'), ob('n156'), ob('n1795'), ob('n1796'), O['n3553'], M.get('n3503', O.get('n3503'))]
    obst = [o for o in obst if o is not None]
    out = {}
    out['n3504'] = {'pos': M['n3504'][0].ravel().tolist(), 'idx': M['n3504'][1].ravel().tolist()}
    for k in ('n3498',):
        V, F = M[k]
        V2 = separar(V, F, obst, hueco=HUECO, it=150, suave=4)
        d = np.linalg.norm(V2 - V, axis=1) * 1000
        INF[nom + ':' + k] = {'vertices_movidos': int((d > 0.01).sum()), 'desplazamiento_max_mm': round(float(d.max()), 2), 'desplazamiento_medio_de_los_movidos_mm': round(float(d[d > 0.01].mean()), 2) if (d > 0.01).any() else 0}
        out[k] = {'pos': V2.ravel().tolist(), 'idx': F.ravel().tolist()}
        print(nom, k, INF[nom + ':' + k])
    json.dump(out, open(os.path.join(W, nom + '_sep.json'), 'w'))
json.dump(INF, open(SAL, 'w'), indent=1)
print('B71S_OK')
