"""2.3 Retináculo fibular superior (x65 izquierdo, x66 derecho). Modelado propio, pendiente de revisión.
La malla que llevaba este nombre (n1927 y n1942) es el retináculo extensor inferior. Esta banda va del borde posterolateral
del maléolo lateral a la cara lateral del calcáneo, por fuera de los tendones fibulares y de su vaina.
Referencia del trayecto: Davis WH, Sobel M, Deland J, Bohne WH, Patel MB. «The superior peroneal retinaculum: an anatomic
study», Foot & Ankle International, 1994 (describe variaciones de la inserción distal; aquí se representa la calcánea).
Aproximado: ancho de 15 mm en el peroné y 12 mm en el calcáneo, y 0,7 mm de grosor."""
import sys, os
sys.dont_write_bytecode = True
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from forma import *

J = Juego('m_lr')


def construir(lado):
    s = -LADOS[lado]                       # las coordenadas de referencia son las del lado derecho (x negativa)
    P = lambda n: J.pieza(n, lado)[:2]
    t = arbol(P('Fibula'), P('Calcaneus'), P('Common tendon sheath of fibularis muscles'), P('Fibularis longus muscle'),
              P('Fibularis brevis muscle'), P('Calcaneofibular ligament'))
    m = lambda x, y, z: np.array([x * s, y, z]) * .001
    return banda(t, m(-106.3, 70.5, -57), m(-88.5, 52, -63), m(-.65, 0, -.76), .015, .012, 15, 11, .0007, medio=.92, ondas=.0006)


guardar(salida(r'X:\tmp\corpus-v173\piezas\sal_23.json'), {'x65': construir('izquierdo'), 'x66': construir('derecho')})
