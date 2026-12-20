#!/usr/bin/env python3
"""B10.5 / B12.5 · Retina por capas (esquema ampliado) con Blender: construye data/retina.glb y data/retina.json. Sin primitivas.

Uso (desde la raíz del repositorio):
  "X:/software/Blender 5.2/blender.exe" -b -P tools/vision/retina.py -- data

Forma: un bloque de retina cortado en sección (PRO p. 169 C: «diez capas», más coroides y membrana de Bruch). Cada capa es una lámina cerrada
construida sobre una rejilla de alturas (suelo y techo propios), no una caja: las capas internas se adelgazan hasta cero en el centro de la fóvea
y los fotorreceptores quedan expuestos (PRO p. 169 E). Las células (cono, bastón, bipolar, ganglionar, horizontal, amacrina y de Müller) son tubos
barridos con radio variable (el cuerpo celular es un engrosamiento del tubo), como los haces de data/vias.glb.
El espesor de cada capa es ESQUEMÁTICO (la retina real mide unas 0,25 mm; aquí ocupa ~2,6 mm de alto, ampliada ≈10 veces) y no se afirma como medida.
Sistema: atlas (x, y, z) en mm; el bloque está centrado en (CX, CY, CZ) del JSON, fuera del cuerpo (delante de la cara), y la luz entra por arriba (lado interno = +y).
Blender (X, Y, Z) = (x, −z, y) en metros; el exportador glTF devuelve el atlas."""
import json, math, os, sys
import bpy

SAL = sys.argv[sys.argv.index('--') + 1] if '--' in sys.argv else 'data'
CX, CY, CZ = -31.0, 1590.8, 112.0   # centro del bloque (mm), delante del ojo derecho y fuera de la cara
W, D = 6.4, 1.6                      # ancho (x) y profundidad (z) del bloque en mm
NX, NZ = 64, 3
FX = 1.9                             # x (relativo) del centro de la fóvea
SG = 0.55                            # anchura de la fóvea (gaussiana)

# capas de fuera adentro: (id, clave, es, en, grosor esquemático mm, color, ¿se adelgaza en la fóvea?)
CAPAS = [
 ('y1', 'coroides', 'Coroides (coriocapilar)', 'Choroid (choriocapillaris)', .55, '#7f1d1d', 0),
 ('y2', 'bruch', 'Membrana de Bruch', "Bruch's membrane", .10, '#a8a29e', 0),
 ('y3', 'epitelio', 'Epitelio pigmentario', 'Pigment epithelium', .16, '#3f2a14', 0),
 ('y4', 'fotorec', 'Apófisis de los fotorreceptores (segmentos externos)', 'Photoreceptor processes (outer segments)', .42, '#f472b6', 0),
 ('y5', 'lim_ext', 'Capa limitante externa', 'External limiting layer', .06, '#e2e8f0', 0),
 ('y6', 'nuc_ext', 'Capa nuclear externa (núcleos de los fotorreceptores)', 'Outer nuclear layer (photoreceptor nuclei)', .38, '#60a5fa', 0),
 ('y7', 'plex_ext', 'Capa plexiforme externa', 'Outer plexiform layer', .16, '#fde68a', 1),
 ('y8', 'nuc_int', 'Capa nuclear interna (células bipolares)', 'Inner nuclear layer (bipolar cells)', .30, '#34d399', 1),
 ('y9', 'plex_int', 'Capa plexiforme interna', 'Inner plexiform layer', .30, '#fcd34d', 1),
 ('y10', 'ganglionar', 'Capa de células ganglionares', 'Ganglion cell layer', .20, '#fb923c', 1),
 ('y11', 'fibras', 'Capa de fibras nerviosas', 'Nerve fibre layer', .14, '#fef3c7', 1),
 ('y12', 'lim_int', 'Capa limitante interna', 'Internal limiting layer', .05, '#cbd5e1', 1),
]
# células: (id, clave, es, en, color, recorrido [(x, y_rel, z, radio)] con y_rel = fracción del apilamiento total (0 fuera, 1 dentro))
# se rellena abajo con alturas reales de capa
def build():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    xs = [-W / 2 + W * i / (NX - 1) for i in range(NX)]
    zs = [-D / 2 + D * j / (NZ - 1) for j in range(NZ)]
    def fov(x):  # 1 lejos de la fóvea, 0 en su centro
        return 1 - math.exp(-((x - FX) ** 2) / (2 * SG ** 2))
    # suelos y techos por columna
    pisos = {}
    for xi, x in enumerate(xs):
        y = 0.0; col = []
        f = fov(x)
        for (id_, k, es, en, g, c, fo) in CAPAS:
            gg = g * (f if fo else 1.0)
            if k == 'nuc_ext': gg = g * (1 + .55 * (1 - f))     # núcleos de conos apilados en la fóvea
            col.append((y, y + gg)); y += gg
        pisos[xi] = col
    meta = []
    def objeto(id_, V, T):
        me = bpy.data.meshes.new(id_)
        me.from_pydata([(p[0] / 1000, -p[2] / 1000, p[1] / 1000) for p in V], [], [tuple(f) for f in T]); me.update()
        ob = bpy.data.objects.new(id_, me); bpy.context.collection.objects.link(ob)
    for ci, (id_, k, es, en, g, c, fo) in enumerate(CAPAS):
        V, T = [], []
        n = NX * NZ
        for s in (0, 1, 2):  # 0 = suelo, 1 = techo, 2 = línea media (solo para las caras frontal y trasera: da un vértice dentro de la banda para los rótulos)
            for xi, x in enumerate(xs):
                for zj, z in enumerate(zs):
                    # leve ondulación del frente (no es una caja): el relieve depende de la frontera entre capas, así el techo de una capa y el suelo de la siguiente coinciden
                    def ond(b): return 0.03 * fov(x) * math.sin(3.1 * x + 1.7 * z + .45 * b) * (1 if b in (2, 3, 4, 6) else .6)
                    if s == 2: yy = (pisos[xi][ci][0] + pisos[xi][ci][1]) / 2 + (ond(ci) + ond(ci + 1)) / 2
                    else: yy = pisos[xi][ci][s] + ond(ci + s)
                    V.append([CX + x, CY + yy - 1.3, CZ + z])
        def ix(s, i, j): return s * n + i * NZ + j
        for i in range(NX - 1):
            for j in range(NZ - 1):
                a, b, c2, d = ix(1, i, j), ix(1, i + 1, j), ix(1, i + 1, j + 1), ix(1, i, j + 1)
                T += [(a, d, c2), (a, c2, b)]                        # techo (+y)
                a, b, c2, d = ix(0, i, j), ix(0, i + 1, j), ix(0, i + 1, j + 1), ix(0, i, j + 1)
                T += [(a, b, c2), (a, c2, d)]                        # suelo (−y)
        for i in range(NX - 1):                                      # frente (z mínimo = j 0) y fondo
            for j, fl in ((0, 1), (NZ - 1, -1)):
                a, b = ix(0, i, j), ix(0, i + 1, j); m1, m2 = ix(2, i, j), ix(2, i + 1, j); a2, b2 = ix(1, i, j), ix(1, i + 1, j)
                for (p0, p1, q0, q1) in ((a, b, m1, m2), (m1, m2, a2, b2)):
                    T += [(p0, q1, p1), (p0, q0, q1)] if fl == 1 else [(p0, p1, q1), (p0, q1, q0)]
        for j in range(NZ - 1):                                      # costados (x mínimo y máximo)
            for i, fl in ((0, 1), (NX - 1, -1)):
                a, b = ix(0, i, j), ix(0, i, j + 1); a2, b2 = ix(1, i, j), ix(1, i, j + 1)
                T += [(a, b2, a2), (a, b, b2)] if fl == 1 else [(a, a2, b2), (a, b2, b)]
        objeto(id_, V, T)
        meta.append({'id': id_, 'clave': k, 'tipo': 'capa', 'es': es, 'en': en, 'color': c, 'n': ci + 1})
    # alturas de referencia en x = X0 (columna normal) para colocar las células
    def yc(k, xr, fr=.5):
        i = min(NX - 1, max(0, int(round((xr + W / 2) / W * (NX - 1)))))
        for ci, (id_, kk, *_r) in enumerate(CAPAS):
            if kk == k:
                a, b = pisos[i][ci]; return CY - 1.3 + a + (b - a) * fr
    def tubo(id_, P, color, k, es, en, NL=10):
        """P = [(x, y, z, r)]; tubo con radio variable y tapas en cúpula (sin puntas)"""
        S = []
        for a, b in zip(P[:-1], P[1:]):
            for t in range(8):  # remuestreo lineal suavizado (coseno) entre puntos
                u = t / 8; w = (1 - math.cos(math.pi * u)) / 2
                S.append([a[m] + (b[m] - a[m]) * (u if m < 3 else w) for m in range(4)])
        S.append(list(P[-1]))
        V, T = [], []
        n = len(S)
        for i in range(n):
            tg = [S[min(i + 1, n - 1)][m] - S[max(i - 1, 0)][m] for m in range(3)]
            l = math.sqrt(sum(t * t for t in tg)) or 1; tg = [t / l for t in tg]
            ref = [0, 0, 1] if abs(tg[2]) < .9 else [1, 0, 0]
            u = [tg[1] * ref[2] - tg[2] * ref[1], tg[2] * ref[0] - tg[0] * ref[2], tg[0] * ref[1] - tg[1] * ref[0]]
            lu = math.sqrt(sum(t * t for t in u)) or 1; u = [t / lu for t in u]
            v = [tg[1] * u[2] - tg[2] * u[1], tg[2] * u[0] - tg[0] * u[2], tg[0] * u[1] - tg[1] * u[0]]
            for q in range(NL):
                a = 2 * math.pi * q / NL; r = S[i][3]
                V.append([S[i][0] + r * (math.cos(a) * u[0] + math.sin(a) * v[0]), S[i][1] + r * (math.cos(a) * u[1] + math.sin(a) * v[1]), S[i][2] + r * (math.cos(a) * u[2] + math.sin(a) * v[2])])
        for i in range(n - 1):
            for q in range(NL):
                a, b = i * NL + q, i * NL + (q + 1) % NL
                T += [(a, b, b + NL), (a, b + NL, a + NL)]
        for end in (0, n - 1):
            fw = end == n - 1
            tg = [S[min(end + 1, n - 1)][m] - S[max(end - 1, 0)][m] for m in range(3)]
            l = math.sqrt(sum(t * t for t in tg)) or 1; sal = [t / l if fw else -t / l for t in tg]
            ring = [end * NL + q for q in range(NL)]
            ci = len(V); V.append([S[end][m] + sal[m] * S[end][3] for m in range(3)])
            cr = []
            for fct, h in ((0.8, .5),):
                for q in range(NL):
                    p = V[ring[q]]; V.append([S[end][m] + (p[m] - S[end][m]) * fct + sal[m] * S[end][3] * h for m in range(3)]); cr.append(len(V) - 1)
            for q in range(NL):
                a, b = ring[q], ring[(q + 1) % NL]; c1, c2 = cr[q], cr[(q + 1) % NL]
                T += [(a, b, c2), (a, c2, c1)] if fw else [(a, c2, b), (a, c1, c2)]
                T += [(ci, c1, c2)] if fw else [(ci, c2, c1)]
        objeto(id_, V, T)
        meta.append({'id': id_, 'clave': k, 'tipo': 'celula', 'es': es, 'en': en, 'color': color})
    z0 = D / 2 + .04   # las células sobresalen de la cara frontal del corte (la cara que ve el observador)
    # cono (x = −1.7): segmento externo cónico, cuerpo en la capa nuclear externa, pie en la plexiforme externa
    xc = -1.8
    tubo('y13', [(CX + xc, yc('fotorec', xc, .15), CZ + z0, .02), (CX + xc, yc('fotorec', xc, .45), CZ + z0, .11), (CX + xc, yc('fotorec', xc, .85), CZ + z0, .07), (CX + xc, yc('nuc_ext', xc, .35), CZ + z0, .11),
         (CX + xc, yc('nuc_ext', xc, .75), CZ + z0, .05), (CX + xc, yc('plex_ext', xc, .5), CZ + z0, .09)], '#f97316', 'cono', 'Cono (1.ª neurona)', 'Cone (1st neuron)')
    xr = -1.35
    tubo('y14', [(CX + xr, yc('fotorec', xr, .05), CZ + z0, .045), (CX + xr, yc('fotorec', xr, .9), CZ + z0, .05), (CX + xr, yc('nuc_ext', xr, .3), CZ + z0, .10),
         (CX + xr, yc('nuc_ext', xr, .8), CZ + z0, .04), (CX + xr, yc('plex_ext', xr, .5), CZ + z0, .07)], '#e879f9', 'baston', 'Bastón (1.ª neurona)', 'Rod (1st neuron)')
    xb = -1.55
    tubo('y15', [(CX + xb, yc('plex_ext', xb, .6), CZ + z0, .05), (CX + xb, yc('nuc_int', xb, .25), CZ + z0, .05), (CX + xb, yc('nuc_int', xb, .55), CZ + z0, .13), (CX + xb, yc('nuc_int', xb, .9), CZ + z0, .05),
         (CX + xb, yc('plex_int', xb, .6), CZ + z0, .07)], '#10b981', 'bipolar', 'Célula bipolar (2.ª neurona)', 'Bipolar cell (2nd neuron)')
    xg = -1.55
    tubo('y16', [(CX + xg, yc('plex_int', xg, .55), CZ + z0 + .02, .05), (CX + xg, yc('ganglionar', xg, .3), CZ + z0 + .02, .06), (CX + xg, yc('ganglionar', xg, .55), CZ + z0 + .02, .14),
         (CX + xg, yc('fibras', xg, .45), CZ + z0 + .02, .05), (CX + xg - 1.0, yc('fibras', xg - 1.0, .5), CZ + z0 + .02, .045), (CX + xg - 1.5, yc('fibras', xg - 1.5, .5), CZ + z0 + .02, .045)], '#ea580c', 'ganglionar', 'Célula ganglionar (3.ª neurona) y su axón hacia la papila', 'Ganglion cell (3rd neuron) and its axon towards the disc')
    xh = -2.15
    tubo('y17', [(CX + xh - .55, yc('plex_ext', xh, .55), CZ + z0 + .04, .03), (CX + xh, yc('plex_ext', xh, .55), CZ + z0 + .04, .06), (CX + xh + .55, yc('plex_ext', xh, .5), CZ + z0 + .04, .03)], '#a78bfa', 'horizontal', 'Célula horizontal (conexión lateral)', 'Horizontal cell (lateral connection)')
    xa = -1.1
    tubo('y18', [(CX + xa - .45, yc('plex_int', xa, .4), CZ + z0 + .04, .03), (CX + xa, yc('plex_int', xa, .5), CZ + z0 + .04, .07), (CX + xa + .5, yc('plex_int', xa, .6), CZ + z0 + .04, .03)], '#38bdf8', 'amacrina', 'Célula amacrina (conexión lateral)', 'Amacrine cell (lateral connection)')
    xm = -0.55
    tubo('y19', [(CX + xm, yc('lim_ext', xm, .5), CZ + z0 + .06, .05), (CX + xm, yc('nuc_int', xm, .4), CZ + z0 + .06, .09), (CX + xm, yc('ganglionar', xm, .5), CZ + z0 + .06, .06), (CX + xm + .12, yc('lim_int', xm, .5), CZ + z0 + .06, .12)],
         '#facc15', 'muller', 'Célula de Müller (glía radial, de la limitante externa a la interna)', 'Müller cell (radial glia, from the external to the internal limiting layer)')
    bpy.ops.object.select_all(action='SELECT')
    os.makedirs(SAL, exist_ok=True)
    bpy.ops.export_scene.gltf(filepath=os.path.join(SAL, 'retina.glb'), export_format='GLB', export_yup=True, export_apply=False, export_materials='NONE', export_normals=False,
                              export_draco_mesh_compression_enable=True, export_draco_mesh_compression_level=6, export_draco_position_quantization=14)
    datos = {'_doc': 'Retina por capas (tools/vision/retina.py). Esquema ampliado y NO a escala; capas según PRO p. 169 C.', 'centro': [CX, CY, CZ], 'ancho': W, 'fondo': D, 'fovea_x': FX, 'piezas': meta}
    json.dump(datos, open(os.path.join(SAL, 'retina.json'), 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
build()
