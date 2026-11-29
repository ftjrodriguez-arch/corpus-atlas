"""Une por claves los JSON minificados (una sola línea) que git no puede fusionar.

Uso, en mitad de un «git merge» con conflictos:  py -X utf8 tools/unir_json.py [archivo…]
Sin archivos, trata todos los data/*.json en conflicto. Lee las tres versiones del índice de git (base, nuestra y suya),
une objetos por clave y listas por identificador, y se detiene, sin escribir nada, si las dos ramas cambian lo mismo.
"""
import json
import subprocess
import sys


def git(*a):
    return subprocess.run(['git', *a], capture_output=True, check=True).stdout


FALTA = object()
CHOQUES = []


def clave(e):
    if isinstance(e, dict):
        for k in ('id', 'i', 'en'):
            if isinstance(e.get(k), (str, int)):
                return (k, e[k])
    if isinstance(e, list) and len(e) > 2 and isinstance(e[0], str):
        # catálogo [id, en, …] o relieve [es, en, [x, y, z], …]
        return ('r', e[1]) if isinstance(e[2], list) else ('c', e[0])
    return None


def unir(b, o, t, ruta):
    if o == t or t == b:
        return o
    if o == b:
        return t
    if isinstance(o, dict) and isinstance(t, dict):
        b = b if isinstance(b, dict) else {}
        r = {}
        for k in list(o) + [k for k in t if k not in o]:
            vb, vo, vt = b.get(k, FALTA), o.get(k, FALTA), t.get(k, FALTA)
            v = vo if vt == vb else vt if vo == vb else FALTA if vo is FALTA and vt is FALTA else None
            if v is None:
                if vo is FALTA or vt is FALTA:
                    CHOQUES.append((f'{ruta}.{k}', 'borrado en una rama y cambiado en la otra'))
                    v = vo if vt is FALTA else vt
                else:
                    v = unir(None if vb is FALTA else vb, vo, vt, f'{ruta}.{k}')
            if v is not FALTA:
                r[k] = v
        return r
    if isinstance(o, list) and isinstance(t, list):
        b = b if isinstance(b, list) else []
        ks = [[clave(e) for e in x] for x in (b, o, t)]
        if all(None not in k and len(set(k)) == len(k) for k in ks):
            B, O, T = (dict(zip(k, x)) for k, x in zip(ks, (b, o, t)))
            r = []
            for k in ks[1] + [k for k in ks[2] if k not in O]:
                vb, vo, vt = B.get(k, FALTA), O.get(k, FALTA), T.get(k, FALTA)
                if vo is FALTA or vt is FALTA:
                    v = vt if vo is FALTA else vo
                    if vb is not FALTA:
                        if v != vb:
                            CHOQUES.append((f'{ruta}[{k[1]}]', 'borrado en una rama y cambiado en la otra'))
                        else:
                            continue
                else:
                    v = unir(None if vb is FALTA else vb, vo, vt, f'{ruta}[{k[1]}]')
                r.append(v)
            return r
        simples = all(isinstance(e, (str, int, float)) for x in (b, o, t) for e in x)
        if simples and all(len(set(x)) == len(x) for x in (b, o, t)) and not (len(b) == len(o) == len(t)):
            # lista de nombres (ligamentos, fuentes…): se quitan los borrados y se añaden los nuevos de cada rama
            r = [e for e in o if e in t or e not in b]
            return r + [e for e in t if e not in b and e not in r]
        if len(b) == len(o) == len(t):
            return [unir(x, y, z, f'{ruta}[{i}]') for i, (x, y, z) in enumerate(zip(b, o, t))]
    CHOQUES.append((ruta, f'{json.dumps(o, ensure_ascii=False)[:160]}  ≠  {json.dumps(t, ensure_ascii=False)[:160]}'))
    return o


def main():
    fs = sys.argv[1:] or [f for f in git('diff', '--name-only', '--diff-filter=U', '-z').decode('utf8').split('\0')
                          if f.startswith('data/') and f.endswith('.json')]
    sal = {}
    for f in fs:
        txt = [git('show', f':{n}:{f}').decode('utf8') for n in (1, 2, 3)]
        r = unir(*(json.loads(x) for x in txt), f)
        fin = txt[1][len(txt[1].rstrip('\r\n')):]
        sal[f] = json.dumps(r, ensure_ascii=False, separators=(',', ':')) + fin
        for x in (1, 2):
            if txt[x].rstrip('\r\n') != json.dumps(json.loads(txt[x]), ensure_ascii=False, separators=(',', ':')):
                print('aviso: formato no compacto en', f, 'versión', x + 1)
    for c in CHOQUES:
        print('✘ choque', *c)
    if CHOQUES:
        print(len(CHOQUES), 'choques: no se ha escrito nada')
        return 1
    for f, t in sal.items():
        open(f, 'w', encoding='utf8', newline='').write(t)
        git('add', f)
        print('unido', f)
    return 0


if __name__ == '__main__':
    sys.exit(main())
