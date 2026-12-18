/* E1: entrada «rodilla_flexoext» de data/explica.json (pestaña «Rodilla (explicación)» del módulo rodilla). Uso: node tools/explica/rodilla_flexoext.js
   Fuente: X:/tmp/corpus-v173/RODILLA_TOBILLO/ESPEC_RODILLA_TOBILLO.md (biomecanico-jefe, §0, §1 y §5.1) con las correcciones de
   REVISION_CLINICA_RT.md (director-clinico, C2, 2026-12-18): subtítulo 1 «120 a 140 grados, según la posición de la cadera»; 120° activos con la
   cadera extendida (Kapandji II PDF 128); gemelos, sinergistas débiles de la flexión de rodilla; rotación automática de unos 10° externos en los
   últimos 30° de extensión, la mayor parte en los últimos 15° (Neumann PDF 462). Solo español e inglés. Pendiente de revisión profesional.
   Reescribe solo esta entrada (la mano no se toca) y guarda con el mismo formato (JSON con sangría de 1). */
'use strict';
const fs=require('fs'),path=require('path');const F=path.join(__dirname,'..','..','data','explica.json');
const d=JSON.parse(fs.readFileSync(F,'utf8'));
const Q=['Rectus femoris muscle','Vastus lateralis muscle','Vastus medialis muscle','Vastus intermedius muscle'];
const IS=['Long head of biceps femoris','Short head of biceps femoris','Semitendinosus muscle','Semimembranosus muscle'];
const PG=['Sartorius muscle','Gracilis muscle','Semitendinosus muscle'];
const GE=['Medial head of gastrocnemius','Lateral head of gastrocnemius','Plantaris muscle'];
/* el tendón del cuádriceps y el ligamento rotuliano no son piezas aparte: están en las mallas de los cuatro haces (Z-Anatomy), que pasan por
   delante de la rótula hasta la tuberosidad tibial con color de tendón (comprobado en Blender, E1); se rotulan sobre el recto femoral */
const PT=[];
const SK=['Anterior region of thigh','Posterior region of thigh','Anterior region of knee','Posterior region of knee','Popliteal fossa','Anterior region of leg','Posterior region of leg'];
const col=(L,c)=>Object.fromEntries(L.map(x=>[x,c]));
const H='@huesos';
const FT='re:^(Talus|Calcaneus|Navicular bone|Cuboid bone|\\w+ cuneiform bone)$|metatarsal bone$|phalanx of .* finger of foot$';/* huesos del pie: referencia de la rotación */
const E={
 id:'rodilla_flexoext',mod:['rodilla'],rom:'rodilla',tab:['Rodilla (explicación)','Knee (explained)'],
 titulo:['Rodilla: quién la extiende y quién la flexiona','Knee: what straightens it and what bends it'],
 lead:['El cuádriceps es el único extensor de la rodilla; los isquiotibiales y la pata de ganso la flexionan. Al terminar la extensión, la tibia gira un poco hacia fuera y la rodilla queda bloqueada; el poplíteo la desbloquea al empezar a flexionar.',
  'Quadriceps is the only knee extensor; the hamstrings and the pes anserinus flex it. At the end of extension the tibia turns slightly outwards and the knee locks; popliteus unlocks it as flexion begins.'],
 huesos:'re:^(Femur|Patella|Tibia|Fibula)$',
 aviso:['Contenido educativo, pendiente de revisión profesional. Los ángulos son los del modelo (Norkin y White, cap. 9; Kapandji II).','Educational content, pending professional review. Angles are the model\'s (Norkin & White, ch. 9; Kapandji II).'],
 planos:[
  {dur:8,cam:{tgt:'knee',th:-1.57,ph:1.5,r:0.9},cam2:{tgt:'knee',th:-1.57,ph:1.5,r:0.75},ver:[H,...SK],color:col(SK,'fant'),
   pose0:{hip:90,knee:0},mov:[{t:[0.8,3.8],a:{knee:135}},{t:[4.4,7.4],a:{knee:0}}],
   rot:[{at:'Femur',txt:['Fémur','Femur']},{at:'Tibia',txt:['Tibia','Tibia']},{at:'Patella',txt:['Rótula','Patella']}],
   txt:['La rodilla se dobla unos 120 a 140 grados, según la posición de la cadera, y se extiende hasta quedar recta.','The knee bends about 120 to 140 degrees, depending on hip position, and straightens until it is fully extended.']},
  /* E1b: con la cadera a 90° el muslo queda horizontal: la vista anterolateral es desde arriba y por fuera */
  {dur:10,cam:{tgt:'Patella',off:[0,0,-0.08],th:-0.95,ph:0.7,r:0.82},cam2:{tgt:'Patella',off:[0,0,-0.04],th:-0.95,ph:0.8,r:0.7},ver:[H,'Hip bone',...Q,...IS],color:{...col(Q,'ag'),Patella:'oro',...col(IS,'ant')},
   pose0:{hip:90,knee:90},mov:[{t:[1,5],a:{knee:0}}],
   rot:[{at:'Vastus lateralis muscle',near:'Patella',off:[-0.07,0,-0.14],txt:['Vasto lateral','Vastus lateralis'],t:[0.9,10]},{at:'Vastus medialis muscle',near:'Patella',off:[0.06,0.02,-0.07],txt:['Vasto medial','Vastus medialis'],t:[0.9,3.4]},{at:'Rectus femoris muscle',near:'@cam',txt:['Recto femoral','Rectus femoris']},
    {at:'Rectus femoris muscle',near:'Patella',txt:['Tendón del cuádriceps → rótula','Quadriceps tendon → patella'],t:[3.5,10]},{at:'Rectus femoris muscle',near:'Tibia',txt:['Ligamento rotuliano → tuberosidad tibial','Patellar ligament → tibial tuberosity'],t:[4.5,10]}],
   txt:['El cuádriceps es el único extensor de la rodilla. Sus cuatro haces llegan a la rótula, y el ligamento rotuliano la une a la tibia. Lo inerva el nervio femoral.','Quadriceps is the only knee extensor. Its four heads reach the patella, and the patellar ligament joins it to the tibia. It is supplied by the femoral nerve.']},
  /* (a) cadera a 75° (auditor: 90° con la rodilla recta es un estiramiento extremo de los isquiotibiales); (b) cadera a 0° */
  {dur:11,cam:{tgt:'Femur',th:-1.57,ph:1.5,r:1.3},cam2:{tgt:'Femur',off:[0,-0.1,0],th:-1.57,ph:1.5,r:1.35},ver:[H,'Hip bone',...Q],color:{'Rectus femoris muscle':'ag',...col(Q.slice(1),'gris')},color2:{'Rectus femoris muscle':'ant'},tc:5.5,
   pose0:{hip:75,knee:90},mov:[{t:[0.6,4.4],a:{knee:0}},{t:[4.8,6],a:{hip:0}},{t:[6.2,10.2],a:{knee:120}}],
   rot:[{at:'Rectus femoris muscle',near:'@cam',txt:['Recto femoral: cruza la cadera y la rodilla','Rectus femoris: crosses the hip and the knee'],t:[0.9,4.6]},{at:'Rectus femoris muscle',near:'@cam',txt:['Estirado en las dos','Stretched across both'],t:[7,11]}],
   txt:['El recto femoral cruza la cadera y la rodilla. Con la cadera flexionada está flojo y extiende poco; con la cadera extendida se tensa y frena la flexión de la rodilla.','Rectus femoris crosses the hip and the knee. With the hip flexed it is slack and extends little; with the hip extended it tightens and limits knee flexion.']},
  {dur:10,cam:{tgt:'knee',off:[0,0.14,0],th:3.14,ph:1.35,r:1.05},ver:[H,...IS,...Q,'Sciatic nerve','Tibial nerve','Common fibular nerve'],color:{...col(IS,'ag'),...col(Q,'ant'),'Sciatic nerve':'nervio','Tibial nerve':'nervio','Common fibular nerve':'nervio'},
   pose0:{hip:0,knee:0},mov:[{t:[0.8,4.8],a:{knee:100}},{t:[5.6,9.4],a:{knee:0}}],
   rot:[{at:'Long head of biceps femoris',near:'@cam',txt:['Bíceps femoral','Biceps femoris'],t:[0.9,10]},{at:'Semitendinosus muscle',near:'@cam',txt:['Semitendinoso','Semitendinosus'],t:[0.9,10]},{at:'Semimembranosus muscle',near:'knee',off:[0.03,0.08,-0.03],txt:['Semimembranoso','Semimembranosus'],t:[0.9,10]},{at:'Sciatic nerve',near:'@cam',txt:['Nervio ciático','Sciatic nerve'],t:[3,10]}],
   txt:['Los isquiotibiales flexionan la rodilla y extienden la cadera. Los inerva el nervio ciático.','The hamstrings flex the knee and extend the hip. They are supplied by the sciatic nerve.']},
  /* sentado: con la pierna colgando, la rotación interna se ve en el pie */
  {dur:8,cam:{tgt:'knee',off:[0,-0.24,0.03],th:0.6,ph:1.4,r:1.35},ver:[H,FT,...PG,'Anserine bursa','Semimembranosus muscle'],color:{...col(PG,'ag'),'Anserine bursa':'polea','Semimembranosus muscle':'gris'},
   pose0:{hip:90,knee:0},mov:[{t:[0.5,3.5],a:{knee:90}},{t:[4.2,6.4],a:{kneeR:20}}],
   rot:[{at:'Tibia',near:'Anserine bursa',txt:['Pata de ganso: sartorio, grácil, semitendinoso','Pes anserinus: sartorius, gracilis, semitendinosus'],t:[0.9,8]},{at:'Navicular bone',txt:['Rotación interna: el pie gira hacia dentro','Internal rotation: the foot turns inwards'],t:[4.4,8]}],
   txt:['Sartorio, grácil y semitendinoso forman la pata de ganso: flexionan la rodilla y, con ella doblada, giran la tibia hacia dentro.','Sartorius, gracilis and semitendinosus form the pes anserinus: they flex the knee and, with it bent, turn the tibia inwards.']},
  /* rotación automática: unos 10° externos en los últimos 30° de extensión, la mayor parte en los últimos 15° (Neumann PDF 462; C2). Vista desde arriba con el pie como referencia */
  {dur:6,cam:{tgt:'knee',off:[0,-0.25,0.06],th:0.2,ph:0.45,r:0.95},ver:[H,FT],color:{Tibia:'oro'},
   pose0:{hip:0,knee:30,kneeAR:0},mov:[{t:[0.8,2.2],a:{knee:15,kneeAR:-3}},{t:[2.2,4.2],a:{knee:0,kneeAR:-10}}],
   rot:[{at:'Second metatarsal bone',txt:['Al extender, la tibia y el pie giran hacia fuera: bloqueo','On extension the tibia and foot turn outwards: locking'],t:[1.2,6]}],
   txt:['Al final de la extensión, la tibia gira un poco hacia fuera y la rodilla queda bloqueada.','At the end of extension the tibia turns slightly outwards and the knee locks.']},
  {dur:7,cam:{tgt:'knee',off:[0,-0.02,0],th:-2.6,ph:1.5,r:0.45},ver:[H,'Popliteus muscle','Lateral meniscus','Fibular collateral ligament','Arcuate popliteal ligament'],color:{'Popliteus muscle':'ag','Lateral meniscus':'gris','Fibular collateral ligament':'gris','Arcuate popliteal ligament':'gris'},
   pose0:{hip:0,knee:0,kneeAR:-10},mov:[{t:[1.4,3.2],a:{knee:15,kneeAR:-3}},{t:[3.2,4.6],a:{knee:30,kneeAR:0}}],
   rot:[{at:'Popliteus muscle',near:'@cam',txt:['Poplíteo: desbloquea la rodilla','Popliteus: unlocks the knee'],t:[1,7]}],
   txt:['El poplíteo la desbloquea al empezar a flexionar: gira la tibia hacia dentro.','Popliteus unlocks it as flexion begins: it turns the tibia inwards.']},
  {dur:8,cam:{tgt:'knee',off:[0,-0.08,0],th:-2.3,ph:1.5,r:0.85},ver:[H,...GE,...IS,'Calcaneal tendon'],color:{...col(GE,'agp'),'Calcaneal tendon':'tend',...col(IS,'gris')},
   pose0:{hip:0,knee:0,ankle:0},mov:[{t:[0.8,4.5],a:{knee:60}},{t:[5,7.6],a:{knee:0}}],
   rot:[{at:'Lateral head of gastrocnemius',near:'@cam',txt:['Gemelos: flexores débiles de la rodilla','Gastrocnemius: weak knee flexor'],t:[0.9,8]}],
   txt:['Los gemelos y el plantar cruzan la rodilla, pero apenas la flexionan: su trabajo principal está en el tobillo.','Gastrocnemius and plantaris cross the knee but hardly flex it: their main work is at the ankle.']},
  {dur:10,cam:{tgt:'knee',off:[0,0.05,0],th:3.14,ph:1.5,r:1.0},cam2:{tgt:'knee',off:[0,0.1,0],th:0.4,ph:1.5,r:1.05},ver:[H,'Femoral nerve','Tibial nerve','Common fibular nerve','Sciatic nerve','Popliteal artery','Superior medial genicular artery','Superior lateral genicular artery','Inferior medial genicular artery','Inferior lateral genicular artery','Middle genicular artery',...Q,...IS],
   color:{'Femoral nerve':'nervio','Tibial nerve':'nervio','Common fibular nerve':'nervio','Sciatic nerve':'nervio',...col(Q,'gris'),...col(IS,'gris')},
   pose0:{hip:0,knee:30},mov:[],
   rot:[{at:'Tibial nerve',near:'knee',off:[0,-0.03,-0.03],txt:['Nervio tibial','Tibial nerve'],t:[0.9,3.4]},{at:'Common fibular nerve',near:'knee',off:[-0.05,0.02,0],txt:['Nervio peroneo común','Common fibular nerve'],t:[0.9,3.4]},{at:'Popliteal artery',near:'knee',off:[0,0.06,-0.03],txt:['Arteria poplítea','Popliteal artery'],t:[3.6,6]},{at:'Femoral nerve',near:'knee',txt:['Nervio femoral → cuádriceps','Femoral nerve → quadriceps'],t:[7,10]}],
   txt:['Nervio femoral para el extensor; nervio ciático para los flexores. La arteria poplítea pasa por detrás de la rodilla.','Femoral nerve for the extensor; sciatic nerve for the flexors. The popliteal artery runs behind the knee.']},
  /* E1b: empieza en la postura del plano 8 y sube la cadera en 1 s (el salto a 90° cortaba el modelo en la transición); con la pelvis visible el tendón de origen del recto no flota */
  {dur:11,cam:{tgt:'knee',off:[0,0.02,-0.16],th:-1.57,ph:1.5,r:1.05},ver:[H,'Hip bone',...Q,...IS,'Sartorius muscle','Gracilis muscle'],color:{...col(IS,'ag'),'Sartorius muscle':'ag','Gracilis muscle':'ag',...col(Q,'ant')},
   color2:{...col(Q,'ag'),...col(IS,'ant'),'Sartorius muscle':'ant','Gracilis muscle':'ant'},tc:5.6,
   pose0:{hip:0,knee:30},mov:[{t:[0,1.2],a:{hip:90,knee:0}},{t:[1.5,5],a:{knee:135}},{t:[5.8,9.6],a:{knee:0}}],
   rot:[{at:'Semitendinosus muscle',near:'@cam',txt:['Flexión: isquiotibiales','Flexion: hamstrings'],t:[1.6,5.4]},{at:'Vastus lateralis muscle',near:'@cam',txt:['Extensión: cuádriceps','Extension: quadriceps'],t:[5.8,11]}],
   txt:['Extensores delante, flexores detrás. Contenido educativo, pendiente de revisión profesional.','Extensors in front, flexors behind. Educational content, pending professional review.']}],
 fichas:[
  {en:'Rectus femoris muscle',o:['Cabeza recta: espina ilíaca anteroinferior. Cabeza refleja: ilion, por encima del acetábulo.','Straight head: anterior inferior iliac spine. Reflected head: ilium, above the acetabulum.'],
   i:['Tendón del cuádriceps → rótula → ligamento rotuliano → tuberosidad tibial.','Quadriceps tendon → patella → patellar ligament → tibial tuberosity.'],
   rec:['Único haz biarticular del cuádriceps: cruza por delante la cadera y la rodilla. Es una quinta parte de la fuerza del cuádriceps (Kapandji).','The only two-joint head of quadriceps: it crosses the front of the hip and the knee. It provides one fifth of quadriceps force (Kapandji).'],
   n:['Nervio femoral.','Femoral nerve.'],raiz:['L2, L3, L4 (Gray); L3, L4 (Latarjet)','L2, L3, L4 (Gray); L3, L4 (Latarjet)'],a:['Rama descendente de la arteria circunfleja femoral lateral.','Descending branch of the lateral circumflex femoral artery.'],
   acc:['Extiende la rodilla y flexiona la cadera. Con la cadera flexionada queda flojo y extiende poco; con la cadera extendida se tensa y es más eficaz (Kapandji). Con la cadera extendida frena la flexión de la rodilla (insuficiencia pasiva; prueba de Ely, Norkin).','Extends the knee and flexes the hip. With the hip flexed it is slack and extends little; with the hip extended it tightens and is more effective (Kapandji). With the hip extended it limits knee flexion (passive insufficiency; Ely test, Norkin).'],
   fuente:['Gray tabla 6.3 (PDF 616) y PDF 619','Latarjet PDF 810','Kapandji II PDF 123']},
  {en:'Vastus lateralis muscle',o:['Parte lateral de la línea intertrocantérica, trocánter mayor, tuberosidad glútea y labio lateral de la línea áspera.','Lateral part of the intertrochanteric line, greater trochanter, gluteal tuberosity and lateral lip of the linea aspera.'],
   i:['Tendón del cuádriceps y borde lateral de la rótula.','Quadriceps tendon and lateral border of the patella.'],n:['Nervio femoral.','Femoral nerve.'],raiz:['L2, L3, L4 (Gray)','L2, L3, L4 (Gray)'],a:['Rama descendente de la arteria circunfleja femoral lateral.','Descending branch of the lateral circumflex femoral artery.'],
   acc:['Extiende la rodilla.','Extends the knee.'],fuente:['Gray tabla 6.3 (PDF 616)']},
  {en:'Vastus medialis muscle',o:['Parte medial de la línea intertrocantérica, línea pectínea, labio medial de la línea áspera y línea supracondílea medial.','Medial part of the intertrochanteric line, pectineal line, medial lip of the linea aspera and medial supracondylar line.'],
   i:['Tendón del cuádriceps y borde medial de la rótula.','Quadriceps tendon and medial border of the patella.'],n:['Nervio femoral.','Femoral nerve.'],raiz:['L2, L3, L4 (Gray)','L2, L3, L4 (Gray)'],a:['Rama descendente de la arteria circunfleja femoral lateral.','Descending branch of the lateral circumflex femoral artery.'],
   acc:['Extiende la rodilla. Desciende más que el vasto lateral y se opone a la luxación externa de la rótula (Kapandji).','Extends the knee. It reaches lower than vastus lateralis and resists lateral dislocation of the patella (Kapandji).'],fuente:['Gray tabla 6.3 (PDF 616)','Kapandji II PDF 121']},
  {en:'Vastus intermedius muscle',o:['Dos tercios superiores de las caras anterior y lateral del fémur.','Upper two thirds of the anterior and lateral surfaces of the femur.'],
   i:['Tendón del cuádriceps, borde lateral de la rótula y cóndilo lateral de la tibia.','Quadriceps tendon, lateral border of the patella and lateral condyle of the tibia.'],n:['Nervio femoral.','Femoral nerve.'],raiz:['L2, L3, L4 (Gray)','L2, L3, L4 (Gray)'],a:['Rama descendente de la arteria circunfleja femoral lateral.','Descending branch of the lateral circumflex femoral artery.'],
   acc:['Extiende la rodilla. Por detrás del tendón del cuádriceps está la bolsa suprarrotuliana, que continúa la cavidad articular.','Extends the knee. Behind the quadriceps tendon lies the suprapatellar bursa, continuous with the joint cavity.'],fuente:['Gray tabla 6.3 (PDF 616) y PDF 635']},
  {en:'Long head of biceps femoris',o:['Parte inferomedial del área superior de la tuberosidad isquiática.','Inferomedial part of the upper area of the ischial tuberosity.'],i:['Cabeza del peroné.','Head of the fibula.'],
   n:['División tibial del nervio ciático.','Tibial division of the sciatic nerve.'],raiz:['L5, S1, S2 (Gray); L5–S3 para el bíceps (Latarjet)','L5, S1, S2 (Gray); L5–S3 for biceps (Latarjet)'],a:['Ramas perforantes de la arteria femoral profunda.','Perforating branches of the deep femoral artery.'],
   acc:['Flexiona la rodilla y extiende la cadera; con la rodilla flexionada rota la tibia hacia fuera. Cuanto más flexionada está la cadera, más eficaz es como flexor de rodilla; con la cadera extendida la flexión activa llega a 120° (insuficiencia activa; Kapandji).','Flexes the knee and extends the hip; with the knee flexed it turns the tibia outwards. The more the hip is flexed, the more effective it is as a knee flexor; with the hip extended active flexion reaches 120° (active insufficiency; Kapandji).'],
   fuente:['Gray tabla 6.5 y PDF 624','Latarjet PDF 817','Neumann PDF 479–480','Kapandji II PDF 125 y 128']},
  {en:'Short head of biceps femoris',o:['Labio lateral de la línea áspera.','Lateral lip of the linea aspera.'],i:['Cabeza del peroné.','Head of the fibula.'],
   n:['División peronea común del nervio ciático.','Common fibular division of the sciatic nerve.'],raiz:['L5, S1, S2 (Gray)','L5, S1, S2 (Gray)'],a:['Ramas perforantes de la arteria femoral profunda.','Perforating branches of the deep femoral artery.'],
   acc:['Flexiona la rodilla y, con ella flexionada, rota la tibia hacia fuera. Es el único isquiotibial que no cruza la cadera.','Flexes the knee and, with it flexed, turns the tibia outwards. It is the only hamstring that does not cross the hip.'],fuente:['Gray PDF 624','Kapandji II PDF 125']},
  {en:'Semitendinosus muscle',o:['Tuberosidad isquiática (parte inferomedial del área superior).','Ischial tuberosity (inferomedial part of the upper area).'],i:['Cara medial de la porción proximal de la tibia (pata de ganso).','Medial surface of the proximal tibia (pes anserinus).'],
   n:['División tibial del nervio ciático.','Tibial division of the sciatic nerve.'],raiz:['L5, S1, S2 (Gray)','L5, S1, S2 (Gray)'],a:['Sin confirmar.','Not confirmed.'],
   acc:['Flexiona la rodilla y extiende la cadera; con la rodilla flexionada rota la tibia hacia dentro.','Flexes the knee and extends the hip; with the knee flexed it turns the tibia inwards.'],fuente:['Gray tabla 6.5 y PDF 624','Neumann PDF 479–480']},
  {en:'Semimembranosus muscle',o:['Impresión superolateral de la tuberosidad isquiática.','Superolateral impression of the ischial tuberosity.'],
   i:['Surco posteromedial del cóndilo medial de la tibia, con expansiones al ligamento colateral medial, los meniscos, el ligamento poplíteo oblicuo y el poplíteo.','Posteromedial groove of the medial tibial condyle, with expansions to the medial collateral ligament, the menisci, the oblique popliteal ligament and popliteus.'],
   n:['División tibial del nervio ciático.','Tibial division of the sciatic nerve.'],raiz:['L5, S1, S2 (Gray y Latarjet)','L5, S1, S2 (Gray and Latarjet)'],a:['Ramas perforantes de la arteria femoral profunda.','Perforating branches of the deep femoral artery.'],
   acc:['Flexiona la rodilla y extiende la cadera; con la rodilla flexionada rota la tibia hacia dentro.','Flexes the knee and extends the hip; with the knee flexed it turns the tibia inwards.'],fuente:['Gray tabla 6.5 y PDF 625','Neumann PDF 479','Latarjet PDF 820 y 822']},
  {en:'Sartorius muscle',o:['Espina ilíaca anterosuperior.','Anterior superior iliac spine.'],i:['Cara medial de la tibia, inferomedial a la tuberosidad (pata de ganso).','Medial surface of the tibia, inferomedial to the tuberosity (pes anserinus).'],
   n:['Nervio femoral.','Femoral nerve.'],raiz:['L2, L3 (Gray y Latarjet)','L2, L3 (Gray and Latarjet)'],a:['Pequeñas arterias de la arteria femoral.','Small branches of the femoral artery.'],
   acc:['En la rodilla, flexión y rotación interna. En la cadera, flexión, abducción y rotación externa.','At the knee, flexion and internal rotation. At the hip, flexion, abduction and external rotation.'],fuente:['Gray tabla 6.3','Latarjet PDF 806–807','Kapandji II PDF 125']},
  {en:'Gracilis muscle',o:['Cuerpo del pubis, rama inferior del pubis y rama del isquion.','Body of the pubis, inferior pubic ramus and ischial ramus.'],i:['Cara medial de la porción proximal de la tibia (pata de ganso).','Medial surface of the proximal tibia (pes anserinus).'],
   n:['Nervio obturador.','Obturator nerve.'],raiz:['L2, L3 (Gray); L2, L3, L4 (Latarjet)','L2, L3 (Gray); L2, L3, L4 (Latarjet)'],a:['Arteria femoral o arteria circunfleja femoral medial.','Femoral artery or medial circumflex femoral artery.'],
   acc:['En la rodilla, flexión y rotación interna. En la cadera, aducción.','At the knee, flexion and internal rotation. At the hip, adduction.'],fuente:['Gray tabla 6.4 (PDF 620)','Latarjet PDF 812','Kapandji II PDF 125']},
  {en:'Popliteus muscle',o:['Cóndilo femoral lateral (depresión en el extremo anterior de su surco); tendón intracapsular, con fibras al menisco lateral y al ligamento poplíteo arqueado.','Lateral femoral condyle (depression at the anterior end of its groove); intracapsular tendon, with fibres to the lateral meniscus and the arcuate popliteal ligament.'],
   i:['Cara posterior de la tibia, por encima de la línea del sóleo.','Posterior surface of the tibia, above the soleal line.'],
   rec:['El tendón pasa entre el menisco lateral y la membrana fibrosa, separa el menisco del ligamento colateral peroneo y sale bajo el ligamento poplíteo arqueado; en la flexión tira del menisco lateral hacia atrás. Es el único músculo de la rodilla con inserción intracapsular (Neumann).','The tendon runs between the lateral meniscus and the fibrous membrane, separates the meniscus from the fibular collateral ligament and emerges under the arcuate popliteal ligament; in flexion it pulls the lateral meniscus backwards. It is the only knee muscle with an intracapsular attachment (Neumann).'],
   n:['Nervio tibial.','Tibial nerve.'],raiz:['L4 a S1 (Gray)','L4 to S1 (Gray)'],a:['Arterias geniculares inferiores, media y recurrente tibial posterior.','Inferior and middle genicular arteries and posterior tibial recurrent artery.'],
   acc:['Desbloquea la rodilla al iniciar la flexión: en cadena abierta rota la tibia hacia dentro; en carga, rota el fémur hacia fuera sobre la tibia fija. Flexor y rotador interno.','Unlocks the knee as flexion begins: in open chain it turns the tibia inwards; under load it turns the femur outwards on the fixed tibia. Flexor and internal rotator.'],
   fuente:['Gray tabla 6.7 y PDF 650','Neumann PDF 481 y 483','Latarjet PDF 853','Kapandji II PDF 79 y 97']},
  {en:'Medial head of gastrocnemius',o:['Cabeza medial: cara posterior del extremo distal del fémur, por detrás del tubérculo del aductor y por encima del cóndilo medial. Cabeza lateral: cara lateral del cóndilo femoral lateral.','Medial head: posterior surface of the distal femur, behind the adductor tubercle and above the medial condyle. Lateral head: lateral surface of the lateral femoral condyle.'],
   i:['Tendón calcáneo → cara posterior del calcáneo.','Calcaneal tendon → posterior surface of the calcaneus.'],n:['Nervio tibial.','Tibial nerve.'],raiz:['S1, S2 (Gray y Latarjet)','S1, S2 (Gray and Latarjet)'],a:['Arteria gemelar (sural) de su lado, rama de la arteria poplítea.','Sural artery of its side, a branch of the popliteal artery.'],
   acc:['Flexión plantar del tobillo. En la rodilla, sinergista débil de la flexión: Kapandji, «no son realmente flexores de la rodilla»; Gray, «puede flexionar la pierna».','Plantar flexion of the ankle. At the knee, a weak synergist of flexion: Kapandji, “not really knee flexors”; Gray, “can flex the leg”.'],
   fuente:['Gray PDF 647','Latarjet PDF 850 y 852','Kapandji II PDF 125','Neumann PDF 471']}],
 pendiente:['Por confirmar (fisioterapeuta): ventana y cuantía de la rotación automática (el modelo la enseña en esta pestaña: unos 10° externos en los últimos 30° de extensión, la mayor parte en los últimos 15°; en el resto del simulador aún no existe); irrigación del semitendinoso; articular de la rodilla sin leer.',
  'To be confirmed (physiotherapist): window and amount of the screw-home rotation (the model shows it in this tab: about 10° external in the last 30° of extension, most of it in the last 15°; it does not exist yet in the rest of the simulator); blood supply of semitendinosus; articularis genus not yet read.']};
const i=d.mods.findIndex(e=>e.id===E.id);if(i<0)d.mods.push(E);else d.mods[i]=E;
fs.writeFileSync(F,JSON.stringify(d,null,1));console.log('explica.json:',d.mods.map(e=>e.id).join(', '));
