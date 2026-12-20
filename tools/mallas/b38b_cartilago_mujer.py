"""B3.8b: cartílago de la cadera de la mujer tras rehacer su cabeza femoral y su acetábulo (b38b_cadera_mujer.py).
Toma de un data/cartilago.json recién generado (node tools/cartilago/generar.js URL SALIDA) SOLO las carillas de la cadera de la
mujer (f: «Hip bone» entero y los puntos «femur_cabeza» de «Femur») y deja todo lo demás como está (el resto de carillas del
generador actual cambia por otros motivos y no es de esta tarea).
    python tools/mallas/b38b_cartilago_mujer.py SALIDA_DEL_GENERADOR"""
import base64, json, os, sys
import numpy as np
REPO = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
ruta = os.path.join(REPO, 'data/cartilago.json')
A = json.load(open(ruta, encoding='utf8')); N = json.load(open(sys.argv[1], encoding='utf8'))
def dec(q):
    b = np.frombuffer(base64.b64decode(q['d']), np.uint8).reshape(-1, 9).astype(np.int64)
    P = np.array(q['o'])[None, :] + np.stack([b[:, 0] + 256 * b[:, 1], b[:, 2] + 256 * b[:, 3], b[:, 4] + 256 * b[:, 5]], 1) * 5e-5
    return P, [q['k'][i] for i in b[:, 6]], b[:, 7:9]
def enc(P, K, R):
    claves = sorted(set(K)); o = (np.floor(P.min(0) / 5e-5) * 5e-5); q = np.round((P - o) / 5e-5).astype(np.int64); assert q.max() < 65536
    b = np.zeros((len(P), 9), np.uint8); b[:, 0], b[:, 1], b[:, 2], b[:, 3], b[:, 4], b[:, 5] = q[:, 0] & 255, q[:, 0] >> 8, q[:, 1] & 255, q[:, 1] >> 8, q[:, 2] & 255, q[:, 2] >> 8
    b[:, 6] = [claves.index(k) for k in K]; b[:, 7:9] = R
    return {'o': [round(float(x), 5) for x in o], 'k': claves, 'n': int(len(P)), 'd': base64.b64encode(b.tobytes()).decode('ascii')}
A['f']['Hip bone'] = N['f']['Hip bone']
P0, K0, R0 = dec(A['f']['Femur']); P1, K1, R1 = dec(N['f']['Femur'])
s0 = [k != 'femur_cabeza' for k in K0]; s1 = [k == 'femur_cabeza' for k in K1]
P = np.vstack([P0[s0], P1[s1]]); K = [k for k, s in zip(K0, s0) if s] + [k for k, s in zip(K1, s1) if s]; R = np.vstack([R0[s0], R1[s1]])
A['f']['Femur'] = enc(P, K, R)
open(ruta, 'w', encoding='utf8').write(json.dumps(A, separators=(',', ':'), ensure_ascii=False))
print('Femur f:', len(P0), '->', len(P), '(cabeza', sum(not x for x in s0), '->', sum(s1), ') · Hip bone f:', N['f']['Hip bone']['n'])
