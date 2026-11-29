# Formato de los módulos articulares (data/artic.json)

Texto = array en este orden: [es, en, pt (Brasil), fr, de]; aquí se anota como T5. **Los textos nuevos solo llevan [es, en]** (regla del 2026-11-29): si falta otro idioma o su cadena está vacía (""), la app usa el inglés. Si cambia el significado de un texto, vacía sus versiones antiguas en pt, fr y de. Terminología: Terminologia Anatomica.
Los nombres de estructura («en») son EXACTAMENTE el campo [1] de data/catalog.json, y del sistema indicado (campo [4]).
Las claves de movimiento son "idROM|Nombre", p. ej. "codo|Flexión" (lista completa: `node tools/artic/validar.js data/artic.json -k`).
Archivo: {"mods":[MOD,...]}

```
MOD = {
 "id": "codo", "rom": ["codo","antebrazo"],      // ids de ROM que cubre
 "central": true,                                 // solo en columna, pelvis y ATM: sin lado; se ven las dos mitades
 "aviso": T5,                                     // opcional: qué simplifica el simulador en este módulo; se ve en «Movimiento»
"n": T5, "lead": T5,                             // nombre y 1-2 frases de presentación
 "arts": [ {                                      // TODAS las articulaciones del complejo
    "n": T5, "tipo": T5,                          // p. ej. Humerocubital / «Sinovial troclear (gínglimo, bisagra)»
    "clase": "troclear|trocoide|esferoidea|condilea|silla|plana|bicondilea|sindesmosis|sinfisis|compuesta|funcional",
    "gl": 1,                                      // grados de libertad fisiológicos (0 si solo hay juego articular)
    "ejes": T5, "sup": T5,                        // ejes y planos; superficies articulares (qué encaja con qué)
    "mv": ["codo|Flexión","codo|Extensión"],      // [] si no hay movimiento simulado
    "huesos": ["Humerus","Ulna"] } ],
 "huesos": [ {"en":"Humerus","t":T5} ],           // osteología útil para ESTA articulación: accidentes y por qué importan (1-2 frases)
 "lig": [ {"en":"Ulnar collateral ligament","f":T5} ],  // ligamentos, cápsula, meniscos, rodetes y discos del catálogo (sistema articular): función y qué frenan
 "capas": { "prof":["..."], "sup":["..."] },      // músculos (sistema muscular) que cruzan la articulación o actúan sobre ella: profundos y superficiales, sin repetir
 "grupos": [ {"n":T5,"mv":"codo|Flexión","prim":["..."],"sec":["..."],"t":T5} ],
                                                  // un grupo por movimiento (flexores, extensores, pronadores…): motores principales, accesorios y 1-2 frases biomecánicas
                                                  // módulos centrales, en rotaciones, inclinaciones y lateralidad: "lados":{"Sternocleidomastoid muscle":"contra","Splenius capitis muscle":"ipsi"}
                                                  // (lado del músculo respecto a la dirección del movimiento; los que no aparezcan trabajan en los dos lados)
                                                  // módulos sin movimiento simulado (pelvis): "rom":[], "mv":"" en los grupos, "mv":[] en arts y sin escenas "mov"
 "cortes": [ {"pl":"sag|fro|tra","d":0.0,"ver":T5} ],
                                                  // 1-3 cortes; d = desplazamiento en metros desde el centro articular (eje x en sag, z en fro, y en tra); ver = qué se reconoce
 "bio": [T5, ...],                                // 2-4 ideas de biomecánica (artrocinemática, brazos de palanca, posición de bloqueo, estabilidad)
 "clin": T5,                                      // relevancia clínica breve, sin indicar tratamientos
 "trailer": [ {"e":"tipo|huesos|lig|musculos|mov|corte|fin","mv":"codo|Flexión","t":T5} ],
                                                  // 7-9 escenas; t de 130 caracteres como máximo en español; "mv" obligatorio si e="mov"; al menos 2 escenas mov; termina en "fin"
 "preg": [ {"q":T5,"o":[T5,T5,T5,T5],"ok":0,"x":T5} ],  // 3 preguntas; ok = índice correcto (variarlo); x = explicación
 "fuentes": ["Autor, título, edición y año"]      // obras o artículos reales; no inventar citas, páginas ni DOI
}
```
