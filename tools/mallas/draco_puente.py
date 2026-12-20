"""Draco sin Blender: decodifica y codifica mallas con la biblioteca de Draco que trae Blender (bf_intern_draco_bridge.dll, la misma
que usa su exportador glTF), desde Python normal con ctypes. A diferencia de exportar desde Blender, conserva el número y el orden de
los vértices (la app guarda datos por índice de vértice: costuras de data/seam.json, tendones de data/tendones.json).
Uso: from draco_puente import Draco; d = Draco(); P, C, I = d.decodificar(bytes); b = d.codificar(P, C, I, bits_pos=13, bits_color=8, nivel=7)"""
from ctypes import cdll, c_void_p, c_uint32, c_size_t, c_bool, c_char_p, c_uint64, c_uint8
import numpy as np
DLL = 'X:/software/Blender 5.2/5.2/scripts/addons_core/io_scene_gltf2/bf_intern_draco_bridge.dll'
F32, U8, U16, U32 = 5126, 5121, 5123, 5125
class Draco:
    def __init__(self, ruta=DLL):
        import os
        for x in (os.path.dirname(ruta), 'X:/software/Blender 5.2', 'X:/software/Blender 5.2/blender.shared'):
            if os.path.isdir(x): os.add_dll_directory(x)
        d = self.d = cdll.LoadLibrary(ruta)
        for n, r, a in (('decoderCreate', c_void_p, []), ('decoderRelease', None, [c_void_p]), ('decoderDecode', c_bool, [c_void_p, c_void_p, c_size_t]),
                        ('decoderReadAttribute', c_bool, [c_void_p, c_uint32, c_size_t, c_char_p]), ('decoderGetVertexCount', c_uint32, [c_void_p]),
                        ('decoderGetIndexCount', c_uint32, [c_void_p]), ('decoderGetAttributeByteLength', c_size_t, [c_void_p, c_uint32]),
                        ('decoderCopyAttribute', None, [c_void_p, c_uint32, c_void_p]), ('decoderReadIndices', c_bool, [c_void_p, c_size_t]),
                        ('decoderGetIndicesByteLength', c_size_t, [c_void_p]), ('decoderCopyIndices', None, [c_void_p, c_void_p]),
                        ('encoderCreate', c_void_p, [c_uint32]), ('encoderRelease', None, [c_void_p]), ('encoderSetCompressionLevel', None, [c_void_p, c_uint32]),
                        ('encoderSetQuantizationBits', None, [c_void_p, c_uint32, c_uint32, c_uint32, c_uint32, c_uint32]),
                        ('encoderSetIndices', None, [c_void_p, c_size_t, c_uint32, c_void_p]), ('encoderSetAttribute', c_uint32, [c_void_p, c_char_p, c_size_t, c_char_p, c_void_p, c_bool]),
                        ('encoderEncode', c_bool, [c_void_p, c_uint8]), ('encoderGetByteLength', c_uint64, [c_void_p]), ('encoderCopy', None, [c_void_p, c_void_p])):
            f = getattr(d, n); f.restype = r; f.argtypes = a
    def decodificar(self, buf, ids=(0, 1)):
        """Devuelve posiciones (n,3 float32), colores (n,3 uint8 o None) e índices (uint32), en el orden del decodificador de Draco."""
        d = self.d; h = d.decoderCreate()
        try:
            assert d.decoderDecode(h, buf, len(buf)), 'no se pudo decodificar'
            assert d.decoderReadIndices(h, U32); ib = bytes(d.decoderGetIndicesByteLength(h)); d.decoderCopyIndices(h, ib)
            I = np.frombuffer(ib, np.uint32).copy()
            assert d.decoderReadAttribute(h, ids[0], F32, b'VEC3'); pb = bytes(d.decoderGetAttributeByteLength(h, ids[0])); d.decoderCopyAttribute(h, ids[0], pb)
            P = np.frombuffer(pb, np.float32).reshape(-1, 3).copy(); C = None
            if len(ids) > 1 and ids[1] is not None and d.decoderReadAttribute(h, ids[1], U8, b'VEC3'):
                cb = bytes(d.decoderGetAttributeByteLength(h, ids[1])); d.decoderCopyAttribute(h, ids[1], cb); C = np.frombuffer(cb, np.uint8).reshape(-1, 3).copy()
            return P, C, I
        finally: d.decoderRelease(h)
    def codificar(self, P, C, I, bits_pos=13, bits_color=8, nivel=7, orden=True):
        """Devuelve (bytes, id de POSITION, id de COLOR_0)."""
        d = self.d; P = np.ascontiguousarray(P, np.float32); h = d.encoderCreate(len(P))
        try:
            ip = d.encoderSetAttribute(h, b'POSITION', F32, b'VEC3', P.tobytes(), False); ic = None
            if C is not None: ic = d.encoderSetAttribute(h, b'COLOR_0', U8, b'VEC3', np.ascontiguousarray(C, np.uint8).tobytes(), True)
            I = np.ascontiguousarray(I, np.uint32); d.encoderSetIndices(h, U32, len(I), I.tobytes())
            d.encoderSetCompressionLevel(h, nivel); d.encoderSetQuantizationBits(h, bits_pos, 8, 8, bits_color, 8)
            assert d.encoderEncode(h, bool(orden)), 'no se pudo codificar'  # orden=True: conserva vértices y triángulos (codificación secuencial)
            out = bytes(d.encoderGetByteLength(h)); d.encoderCopy(h, out); return out, ip, ic
        finally: d.encoderRelease(h)
