# Decisiones pendientes

Puntos 6.1–6.4 de `PENDIENTES_WEB.md`. Datos comprobados el 2026-11-29. **Solo se ha publicado la v171-1 (6.4); de lo demás no se ha hecho nada.** Cada acción necesita un sí propio: aprobar una no aprueba las demás.

## 6.1 Oído interno y riñón de origen no comercial (los dos resueltos)
Z-Anatomy dice que incluyó o adaptó dos modelos con licencia no comercial: el oído interno de la Universidad de Dundee (CC BY-NC-SA 4.0) y el riñón de Lissie Cowley (CC BY-NC 4.0). **No dice qué mallas proceden de cada uno.** Las candidatas en Corpus son la cóclea (n3285/n3286) y los riñones (n3551/n3552), pero no está confirmado. **Estado (B2.3a, 2026-12-19):** el riñón y la pelvis renal de los cuerpos de hombre y de mujer se sustituyeron por los del HuBMAP HRA v1.2 (CC BY 4.0) y las mallas antiguas se retiraron de `m2/` y `hr/`; el riñón ya no lleva excepción. **B2.3b (2026-12-19):** el vestíbulo y los tres canales semicirculares (piezas nuevas) se sustituyeron por el modelo del NIH 3D 3DPX-002432 (nevitdilmen, CC BY) y la cóclea se modeló aparte (`tools/oido_nih/coclea.py`, tubo en espiral de 2,5 vueltas con escalas vestibular y timpánica, a partir de Snell, Gray-Drake y Latarjet), porque la resonancia del NIH no separa las vueltas, y las mallas antiguas se retiraron de `m2/` y `hr/`. Ya no queda ninguna excepción no comercial declarada; Z-Anatomy no dice si hay más piezas en ese caso. `ATTRIBUTION.md` cita las fuentes nuevas y `LICENSE-DATA.md` ya no lleva excepciones.

| Opción | A favor | En contra |
|---|---|---|
| **A. Sustituir las piezas (recomendada)** | Es la vía más clara para resolver el conflicto. | Hay que identificar las piezas, confirmar la licencia exacta del modelo nuevo y volver a ajustar vasos, uréteres, cortes y cuerpo de mujer. HRA tiene un riñón CC BY; para el oído interno todavía no se ha encontrado un sustituto. |
| **B. Preguntar a Z-Anatomy qué mallas son** | Puede reducir el trabajo o demostrar que no hace falta. | La respuesta puede tardar o no llegar. Hace falta tu permiso para escribirles. |
| **C. Dejarlas declaradas** | No cambia el modelo. | El conflicto sigue abierto. Como mínimo, `LICENSE-DATA.md` debería dejar esas piezas fuera del permiso de uso comercial. |

Recomiendo A, y mientras tanto corregir `LICENSE-DATA.md`. Esto no es asesoramiento legal: si la app va a tener un uso comercial, consulta antes a un especialista.

## 6.2 `dev/index.html`
Es una copia antigua de pruebas, del 2026-11-03. Sigue publicada y lleva `noindex`, pero se puede abrir con el enlace directo. Solo se menciona en la documentación. `dev/musq.js` **debe quedarse**, porque `CEREBRO.md` lo usa en una prueba.

- **Retirar solo `dev/index.html` (recomendado):** nadie acabará en una versión antigua por error. Seguiría en el historial de Git. También hay que quitar su mención en `CEREBRO.md`.
- **Dejarla:** no cambia nada.

## 6.3 Copia de seguridad de Unreal y del diccionario
La rama local `ccr-2f1bf474-vuby5r` tiene **26 commits que no están en GitHub**. Solo se han guardado en este ordenador, salvo que exista otra copia que no conozco. El 2026-11-28 respondiste «Ahora no».

- **Subir la rama:** guarda los commits fuera de este equipo. Como el repositorio es público, **cualquiera podría verlos**. No se publicaría en la web, que sale de `main`. Antes habría que revisar que no contengan datos privados ni material sin licencia para redistribuir.
- **Copia en otro disco o en un repositorio privado:** también los protege, sin hacerlos públicos.
- **Dejarlo como está:** si falla el disco X:, se perderían esos commits.

En los tres casos hay que tener en cuenta que los archivos sin guardar en un commit no entran en la copia de la rama.

## 6.4 Publicar la versión nueva
- La web publicada es la **v171-1** (`main` = `7e2150c`). El usuario aprobó publicarla el 2026-11-29, y en la web se comprobó que carga en los cinco idiomas. Esa aprobación **no** incluye la v173.
- La **v172** está terminada en la rama local `web-v172` (`6746d0a`).
- La **v173** sigue en preparación en `web-v173` e incluye la v172. Por ahora puede publicarse como avance directo desde `main`, sin reescribir el historial. Hay que volver a comprobarlo en el momento de publicar.

Recomiendo esperar a la v173, porque corrige un **fallo que está en la v171 y en la v172**: al abrir varias pruebas seguidas, los músculos del hombro pueden salir en tiras. No debe publicarse hasta que las pruebas finales pasen enteras.

Al publicar hay que:
1. Subir la v173 a `main` como avance directo.
2. Comprobar que la web sirve `corpus-v173` y que se abre bien en el ordenador y en el móvil, también sin conexión.
3. Actualizar Graphify.
4. Hacer las pruebas de `docs/PRUEBA_MOVIL.md`.

Publicar también pone en línea las guías de `docs/` y `PENDIENTES_WEB.md`. El contenido seguirá marcado como pendiente de revisión profesional.

**Oído interno resuelto (B2.3b, 2026-12-19):** sustituido por NIH 3D 3DPX-002432 (CC BY) y cóclea propia; ver `ATTRIBUTION.md`.
