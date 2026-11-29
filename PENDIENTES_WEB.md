# Problemas por resolver de la web

Lista pedida por el usuario el 2026-11-28, con la instrucción de seguir el orden y no parar hasta terminarla. Los puntos se cierran en este orden, aunque algunos se preparen en paralelo.

**Estados:** ⬜ pendiente · 🔧 en curso · ✅ resuelto y comprobado (con la prueba) · 🟡 mejorado, con un límite explicado · 👤 depende de una persona o de una decisión del usuario (queda preparado).

Un punto solo pasa a ✅ si se ha medido y se ha mirado en pantalla. Nada se publica ni se borra sin permiso del usuario.

## 1. Fallos visibles del movimiento
| N.º | Problema | Estado | Prueba o motivo |
|---|---|---|---|
| 1.1 | Hombro: la axila se rompe con el brazo cerca de 180° (flexión y abducción) | 🔧 | |
| 1.2 | Pronación: jirones en n1719 (flexor largo del pulgar) y n1717 (cabeza radial del flexor superficial), y pliegues | ⬜ | |
| 1.3 | Codo en flexión máxima: tríceps, ancóneo y cápsula se estiran demasiado | ⬜ | |
| 1.4 | Tobillo: piezas que se atraviesan en la inversión y la eversión | ⬜ | |
| 1.5 | Rodilla: cápsula y gemelos en flexión profunda; roce de la rótula y músculo en el hueso en la rotación interna | ⬜ | |
| 1.6 | Más roce o estiramiento que en la v171: extensión de muñeca, flexión de dedos, extensión del pulgar y de los dedos del pie, supinación y rotaciones de hombro | ⬜ | |

## 2. Piezas del modelo y cortes
| N.º | Problema | Estado | Prueba o motivo |
|---|---|---|---|
| 2.1 | Palmar corto (x22) con forma de bloque | 🔧 | |
| 2.2 | Interóseos palmares (n1766 y su par): parece que solo hay uno de los tres | ⬜ | |
| 2.3 | Retináculo peroneo superior: incluye una banda anterior que parece de otra pieza | ⬜ | |
| 2.4 | Ligamentos de varios dedos en una sola malla: se colorean todos a la vez | ⬜ | |
| 2.5 | Piezas que faltan: poleas anulares, placas palmares MCF, ligamento anterolateral y femoropatelar medial | ⬜ | |
| 2.6 | Ventrículos cerebrales rojos en la superficie 3D | 🔧 | |
| 2.7 | Cortes: cartílago articular como capa y tendones que siguen rojos | ⬜ | |

## 3. Datos anatómicos
| N.º | Problema | Estado | Prueba o motivo |
|---|---|---|---|
| 3.1 | Incisura acetabular: volver a marcarla sobre el coxal | 🔧 | |
| 3.2 | Inserciones del serrato anterior, pectorales y escalenos; el serrato posterior solo las tiene a la derecha | ⬜ | |
| 3.3 | Profundidad de los músculos (`extras.json` → `dep`): 372 figuran como profundos y 37 no tienen dato | ⬜ | |
| 3.4 | Fichas con correcciones propuestas (ligamentos CMC, interfalángicos plantares, colateral tibial profundo, cubital anterior) | ⬜ | |
| 3.5 | Ángulo del codo (unos 13° de flexión en reposo) y extensión de cadera de 30° | ⬜ | |
| 3.6 | Embriones: qué longitud se muestra (vértex-cóccix o máxima) | ⬜ | |
| 3.7 | Lados del catálogo: 41 piezas con la malla en el lado contrario y otras sin lado (n1195 flotaba en la muñeca izquierda) | 🔧 | |

## 4. Textos, fuentes y traducciones
| N.º | Problema | Estado | Prueba o motivo |
|---|---|---|---|
| 4.1 | Fuentes citadas en `artic.json` sin contrastar (Inman 1976, entre otras) | 🟡 | Las 20 obras existen (falta el año de Kapandji 1). Corregidas 6 medidas, quitada la cifra de rotación final de la rodilla, 2 citas completadas y 13 añadidas; canal del 1.er metatarsiano 0,48 → 0,25. Quedan 104 datos (recuentos y grados de libertad, sobre todo) que exigen consultar los libros: X:\tmp\corpus-v173\fuentes\informe.md. |
| 4.2 | Comprobar que cada texto de corte coincide con las piezas que cruza su plano (27 cortes, dos lados) | ⬜ | |
| 4.3 | Nombres de relieves en francés y alemán: faltan 316 de 341 | ⬜ | |
| 4.4 | Revisión de anatomista o fisioterapeuta, y de hablantes nativos | 👤 | |

## 5. Pruebas y rendimiento
| N.º | Problema | Estado | Prueba o motivo |
|---|---|---|---|
| 5.1 | Hombro a unas 25 imágenes por segundo, primera sentadilla lenta y CPU de un móvil simulada | ⬜ | |
| 5.2 | Ver enteros los seis tráileres que faltan y comprobar la voz | 🟡 | Los nueve tráileres se han reproducido enteros sin errores (46–66 s los seis últimos). Voz con un sintetizador simulado en los cinco idiomas (tobillo): idioma correcto, 9 de 9 escenas y se detiene al cerrar. Falta oírla con una voz real. De paso: la capa de piel ya no enseña el miembro vecino. |
| 5.3 | Actualizar desde una versión antigua instalada (de la v171 a la nueva) | ✅ | De la v171 instalada a la nueva: aparece el aviso, se actualiza con un toque, conserva los datos, se borra la caché antigua y los nueve módulos funcionan sin conexión. Se repetirá con la versión final. |
| 5.4 | Cortes: vuelta al sistema anterior tras un fallo, enlaces con el lado elegido, Visible Human y cuerpo de mujer | ⬜ | |
| 5.5 | Prueba en un móvil real | 👤 | |

## 6. Decisiones del usuario
| N.º | Problema | Estado | Prueba o motivo |
|---|---|---|---|
| 6.1 | Oído interno y riñón de origen no comercial (Z-Anatomy): sustituirlos o dejarlos declarados | 👤 | |
| 6.2 | `dev/index.html`, copia antigua publicada: retirarla o dejarla | 👤 | |
| 6.3 | Copia de seguridad en GitHub de los 26 commits de Unreal y del diccionario | 👤 | «Ahora no» el 2026-11-28 |
| 6.4 | Publicar la nueva versión | 👤 | |

## 7. Mejoras
| N.º | Mejora | Estado | Prueba o motivo |
|---|---|---|---|
| 7.1 | Módulos de columna, pelvis y mandíbula (ATM) | ⬜ | |
| 7.2 | Guardar los tráileres como vídeo, sin servidor | ✅ | El tráiler se guarda en el propio dispositivo (MP4 o WebM según el navegador), con rótulos y atribución CC BY-SA. Probado y abierto en Chrome: 1280×720 (57 s) y vertical 720×1280 (64 s). Cancelar o cerrar no descarga nada. No incluye voz: el navegador no la entrega. Falta Safari y un móvil real (5.5). |
| 7.3 | Dividir `index.html` sin romper el uso sin conexión | ⬜ | |
