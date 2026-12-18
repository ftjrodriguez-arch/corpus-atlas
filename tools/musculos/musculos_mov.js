/* Generador de data/musculos_mov.json: qué hace cada músculo en cada movimiento (v173, biomecánico jefe, 2026-12-02).

   node tools/musculos/musculos_mov.js        → escribe data/musculos_mov.json

   Entradas (todas en el repositorio):
   - src/21-rango-articular.js: ROM, ROM_ADD y ROM_NEW (agonistas «ag» de cada movimiento; los antagonistas son los agonistas del opuesto).
   - data/artic.json: grupos musculares de los 14 módulos (prim = motores principales, sec = accesorios, lados = ipsi/contra en la columna).
   - tools/musculos/musculos_mecanica.json: arquitectura por músculo (musculos-biomecanica, fase 1; fuentes y estado de cada cifra).
   - src/22-pruebas-clinicas.js: CTESTS con fx:1 (ejercicios, ergonomía y puente).
   Reglas de deformación decididas en la revisión clínica del 2026-12-02 (X:/tmp/corpus-v173/musculos/DECISIONES_RANGOS.md, ESPEC §2),
   con las correcciones de director-clinico del mismo día (X:/tmp/corpus-v173/biomec/CORRECCIONES_DC.md).
   Lo programa musculos-biomecanica; aquí no se toca la deformación. Todo queda pendiente de revisión profesional. */
'use strict';
const fs=require('fs'),path=require('path');
const R=path.join(__dirname,'..','..');
const rd=f=>fs.readFileSync(path.join(R,f),'utf8');
/* literal de una constante del código fuente (const NOMBRE=[...] o {...}) */
function lit(src,name){const i=src.indexOf('const '+name+'=');if(i<0)throw new Error('falta '+name);let j=src.indexOf('=',i)+1;while(/\s/.test(src[j]))j++;
  const op=src[j],cl=op==='['?']':'}';let d=0,k=j,q=null;for(;k<src.length;k++){const c=src[k];if(q){if(c==='\\'){k++;continue;}if(c===q)q=null;continue;}if(c==="'"||c==='"'||c==='`'){q=c;continue;}if(c===op)d++;else if(c===cl){d--;if(!d)break;}}return src.slice(j,k+1);}
const s21=rd('src/21-rango-articular.js'),s22=rd('src/22-pruebas-clinicas.js');
const FING=[2,3,4,5],TOES=[1,2,3,4,5],romSide='R',fingAll=()=>()=>({});/* solo para evaluar los literales: las funciones no se llaman */
const ROM=eval(lit(s21,'ROM')),ROM_ADD=eval('('+lit(s21,'ROM_ADD')+')'),ROM_NEW=eval(lit(s21,'ROM_NEW')),OPP=eval('('+lit(s21,'OPP_MV')+')');
for(const id in ROM_ADD){const j=ROM.find(x=>x.id===id);for(const m of ROM_ADD[id])if(!j.moves.some(x=>x.n===m.n))j.moves.push(m);}
for(const j of ROM_NEW)ROM.push(j);
const ART=JSON.parse(rd('data/artic.json')).mods,MEC=JSON.parse(rd('tools/musculos/musculos_mecanica.json')),CAT=JSON.parse(rd('data/catalog.json'));
const CT=eval(lit(s22,'CTESTS'));
/* nombre en español: el del catálogo, con «cubital» en lugar de «ulnar» y «Músculo tensor de la fascia lata» */
const esN=en=>{if(en==='Tensor fasciae latae')return 'Músculo tensor de la fascia lata';const r=CAT.find(x=>x[1]===en);return (r?r[2]:en).replace(/\bulnar\b/g,'cubital');};
const mec=en=>MEC.musculos.find(m=>m.en===en);
/* el tendón calcáneo transmite la fuerza del tríceps sural: no es agonista ni antagonista */
const TRANSMISOR=/^Calcaneal tendon$/;

/* ── Reglas generales (decisiones del 2026-12-02) ── */
const REGLAS={
 acort_vientre_max:{v:0.30,nota:'Acortamiento máximo del vientre, solo cuando la razón de longitud músculo-tendón λ < 1. No se aplica el −35 % del fascículo por activación sin cambio de longitud (contracción isométrica).',f:'narici96 (resumen)'},
 engr_radial_max:{fusiforme:0.20,peniforme:0.15,triceps_sural:0.20,nota:'Con volumen constante y acortamiento de 0,30 el radio crece 1/√0,7 ≈ +20 % en los fusiformes; +15 % en los peniformes. El tríceps sural engrosa hasta un 35 % en ESPESOR, compensado en anchura: en radio, como mucho un 20 % (si no, la pantorrilla se ve hinchada, volumen ~1,8×).',f:'vol, magan98 (resumen), rait16'},
 estir_vientre_max:{v:0.20,nota:'Estiramiento máximo del vientre; el resto del cambio de longitud lo recoge el tendón y la holgura de la cadena.',f:'herb02 (resumen), kell21'},
 tendon:{v:0.04,nota:'El 4 % es a fuerza máxima. En posturas pasivas (rango articular sin carga) el tendón no debe alargarse de forma visible.',f:'adam23, arn10'},
 volumen_tol:{v:0.05,f:'rait16'},holgura_capas_mm:{v:0.5,nota:'propuesta geométrica, no fisiológica'},
 contraccion:{con:'concéntrica: el músculo se acorta mientras produce fuerza',exc:'excéntrica: se alarga mientras produce fuerza (frena)',iso:'isométrica: produce fuerza sin cambiar de longitud (estabiliza o sostiene)',pas:'sin actividad apreciable: se alarga o se acorta pasivamente'}};

/* ── Arquitectura por músculo ── */
const TS=/^(Soleus muscle|Medial head of gastrocnemius|Lateral head of gastrocnemius)$/;
function tipo(m){const t=(m&&m.arq&&m.arq.tipo)||'sin clasificar';if(/fibroso/.test(t))return 'fibroso';if(/multipeniforme/.test(t))return 'multipeniforme';if(/peniforme/.test(t))return 'peniforme';if(/fusiforme/.test(t))return 'fusiforme';if(/abanico|plano/.test(t))return 'abanico';if(/laminar/.test(t))return 'laminar';return 'sin clasificar';}
function arquitectura(en){const m=mec(en);let t=tipo(m);const o={tipo:t,arq_estado:m?(m.arq&&m.arq.e)||'grupo':'sin datos'};
  if(TRANSMISOR.test(en)){Object.assign(o,{tipo:'tendón',acort_max:0,engr_radial_max:0,estir_vientre_max:REGLAS.tendon.v,nota:'transmite la fuerza del tríceps sural; se alarga como mucho un 4 % a fuerza máxima'});return o;}
  if(t==='fibroso'){Object.assign(o,{acort_max:0,engr_radial_max:0,estir_vientre_max:REGLAS.tendon.v,nota:'tejido fibroso no contráctil: ni se acorta ni engrosa'});return o;}
  o.acort_max=REGLAS.acort_vientre_max.v;o.estir_vientre_max=REGLAS.estir_vientre_max.v;
  if(/^(Biceps brachii muscle|Long head of biceps brachii|Short head of biceps brachii)$/.test(en)){o.tipo='fusiforme';o.engr_radial_max=0.20;}
  else if(TS.test(en)){o.engr_radial_max=0.20;o.engr_grosor_max=0.35;o.anchura='compensa el espesor (no engrosar en todas las direcciones)';o.f='magan98 (resumen); decisión del 2026-12-02';}
  else if(m&&m.contr&&m.contr.solo_grosor&&m.contr.solo_grosor.v){o.engr_grosor_max=m.contr.engr_max.v;o.engr_radial_max=0;o.anchura='no cambia';o.f=m.contr.engr_max.f;}
  else if(t==='fusiforme')o.engr_radial_max=0.20;
  else if(t==='peniforme'||t==='multipeniforme')o.engr_radial_max=0.15;
  else{o.engr_radial_max=0.15;o.nota=t==='laminar'?'lámina: engrosa sobre todo en espesor; valor de grupo':'sin arquitectura propia: valor de grupo (como peniforme)';}
  return o;}

/* ── Biarticulares: condiciones de insuficiencia con posturas de la app ── */
const BIA={
 'Rectus femoris muscle':{art:['cadera','rodilla'],activa:'flexión de cadera con extensión de rodilla (final de una patada, elevación de la pierna recta)',pasiva:'extensión de cadera con flexión de rodilla (armado de la patada «kick», pruebas de Ely y de Thomas)'},
 'Long head of biceps femoris':{art:['cadera','rodilla'],activa:'extensión de cadera con flexión de rodilla (llevar el talón al glúteo con la cadera extendida)',pasiva:'flexión de cadera con rodilla extendida (bisagra «hinge»). Su longitud se valora con la elevación de la pierna recta pasiva (EPR) o con el ángulo poplíteo; Lasègue («lasegue») y «slump» tensan además el nervio ciático, así que no miden solo el músculo'},
 'Semitendinosus muscle':'Long head of biceps femoris','Semimembranosus muscle':'Long head of biceps femoris',
 'Medial head of gastrocnemius':{art:['rodilla','tobillo'],activa:'flexión de rodilla con flexión plantar (de puntillas con las rodillas dobladas trabaja sobre todo el sóleo)',pasiva:'rodilla extendida con dorsiflexión (la dorsiflexión es mayor con la rodilla flexionada: prueba de Silfverskiöld)'},
 'Lateral head of gastrocnemius':'Medial head of gastrocnemius','Plantaris muscle':'Medial head of gastrocnemius',
 'Long head of biceps brachii':{art:['hombro','codo','radiocubital'],activa:'flexión de hombro con flexión de codo y supinación (curl con el brazo adelantado)',pasiva:'extensión de hombro con codo extendido y pronación'},
 'Short head of biceps brachii':'Long head of biceps brachii',
 'Long head of triceps brachii':{art:['hombro','codo'],activa:'extensión de hombro con extensión de codo (mano detrás del cuerpo)',pasiva:'flexión de hombro con flexión de codo (extensión de tríceps por encima de la cabeza «triceps» al inicio)'},
 'Superficial head of pronator teres':{art:['codo','radiocubital'],activa:'flexión de codo con pronación',pasiva:'extensión de codo con supinación'},
 'Flexor digitorum profundus':{art:['muñeca','dedos'],activa:'flexión de muñeca con flexión de los dedos: el puño pierde fuerza (por eso se agarra con la muñeca en ligera extensión, «grip»)',pasiva:'extensión de muñeca con extensión de los dedos (efecto tenodesis: al extender la muñeca los dedos se flexionan solos)'},
 'Humero-ulnar head of flexor digitorum superficialis':'Flexor digitorum profundus','Radial head of flexor digitorum superficialis':'Flexor digitorum profundus','Flexor pollicis longus':'Flexor digitorum profundus',
 'Extensor digitorum':{art:['muñeca','dedos'],activa:'extensión de muñeca con extensión de los dedos',pasiva:'flexión de muñeca con flexión de los dedos (prueba de Mill «mill», tenodesis: al flexionar la muñeca los dedos se extienden)'},
 'Extensor indicis':'Extensor digitorum','Extensor digiti minimi':'Extensor digitorum','Extensor pollicis longus':'Extensor digitorum',
 'Extensor digitorum longus':{art:['tobillo','dedos del pie'],activa:'dorsiflexión con extensión de los dedos',pasiva:'flexión plantar con flexión de los dedos'},'Extensor hallucis longus':'Extensor digitorum longus',
 'Flexor digitorum longus':{art:['tobillo','dedos del pie'],activa:'flexión plantar con flexión de los dedos',pasiva:'dorsiflexión con extensión de los dedos'},'Flexor hallucis longus':'Flexor digitorum longus'};
function biart(en){let b=BIA[en];if(typeof b==='string')b=BIA[b];const m=mec(en);if(!b&&!(m&&m.biart))return null;
  return Object.assign({art:b?b.art:m.biart.art},b?{activa:b.activa,pasiva:b.pasiva}:{},{insuf:m&&m.biart?m.biart.insuf:'activa al acortarse en todas las articulaciones que cruza; pasiva al estirarse en todas',estado:b?'clásico; posturas de la app':'clasico'});}

/* ── Posición de partida, cadena y gravedad (modelo de pie, como lo muestra el simulador) ── */
/* movimientos en los que la gravedad produce el movimiento: lo frenan los músculos de «frenan» (excéntrica); si falta, los antagonistas del movimiento */
const G_FAVOR={
 'cervical|Flexión':{t:'los extensores cervicales frenan el descenso de la cabeza'},'cervical|Extensión':{t:'tras los primeros grados, los flexores del cuello (esternocleidomastoideo, largo del cuello) frenan la caída hacia atrás'},
 'cervical|Inclinación lateral':{t:'los inclinadores del lado contrario frenan la caída lateral'},'cervalta|Flexión':{t:'los suboccipitales frenan el cabeceo'},
 'tronco|Flexión':{t:'los erectores de la columna frenan el descenso; al final pueden relajarse (fenómeno de flexión-relajación) y la carga pasa a ligamentos y fascia. Si se incluye la pelvis (ritmo lumbopélvico), el glúteo mayor y los isquiotibiales frenan también la flexión de cadera',mas:['Gluteus maximus muscle','Long head of biceps femoris','Semitendinosus muscle','Semimembranosus muscle']},
 'lumbar|Flexión':'tronco|Flexión','toracica|Flexión':'tronco|Flexión',
 'tronco|Extensión':{t:'tras los primeros grados, los abdominales frenan la extensión'},'lumbar|Extensión':'tronco|Extensión','toracica|Extensión':'tronco|Extensión',
 'tronco|Inclinación lateral':{t:'el cuadrado lumbar y los oblicuos del lado contrario frenan la inclinación'},'lumbar|Inclinación lateral':'tronco|Inclinación lateral','toracica|Inclinación lateral':'tronco|Inclinación lateral',
 'codo|Extensión':{t:'con el brazo colgando, la gravedad extiende el codo y la frenan los flexores (bíceps, braquial y braquiorradial)'},
 'hombro|Aducción':{t:'al bajar el brazo desde la abducción, la gravedad lo aduce y lo frenan el deltoides medio y el supraespinoso',frenan:['Acromial part of deltoid muscle','Supraspinatus muscle'],partida:'de pie, desde la abducción (bajar el brazo de lado)'},
 'escapula|Depresión':{t:'al bajar el hombro desde la elevación, la gravedad lo deprime y lo frenan el trapecio descendente y el elevador de la escápula',frenan:['Descending part of trapezius muscle','Levator scapulae'],partida:'de pie, desde la elevación del hombro'},
 'rodilla|Extensión':{t:'en cadena abierta, con el muslo vertical, la gravedad extiende la rodilla desde la flexión y la frenan los isquiotibiales',frenan:['Long head of biceps femoris','Short head of biceps femoris','Semitendinosus muscle','Semimembranosus muscle'],partida:'de pie, desde la flexión de rodilla con el muslo vertical'}};
/* la apertura de la boca la producen el pterigoideo lateral inferior y el digástrico anterior (concéntrica); los elevadores la frenan */
const ESPECIAL={/* v173 (auditoría de imagen, 2026-12-04): la aducción de la app ya no baja la pierna desde la abducción; cruza por delante de la de apoyo con 15° de flexión (Kapandji II p. 20) */
 'cadera|Aducción':{gravedad:'casi perpendicular',trabajan:'agonistas',contr_ag:'con',contr_ant:'pas',nota:'con la pierna colgando, llevarla hacia dentro por delante de la de apoyo apenas la sube: la producen los aductores (concéntrica) y el glúteo medio y el menor se alargan; el glúteo medio y el menor de la pierna de apoyo sostienen la pelvis (isométrica)'},
 'atm|Apertura':{gravedad:'a favor',trabajan:'agonistas y antagonistas',contr_ag:'con',contr_ant:'exc',nota:'el pterigoideo lateral (cabeza inferior) adelanta el cóndilo y el digástrico anterior baja la mandíbula (concéntrica); la gravedad ayuda y los elevadores (masetero, temporal, pterigoideo medial) frenan la apertura (excéntrica)'}};
const PARTIDA={'tobillo|Dorsiflexión':'sentado, pie en el aire (cadena abierta)','tobillo|Flexión plantar':'sentado, pie en el aire (cadena abierta)','tobillo|Inversión':'sentado, pie en el aire','tobillo|Eversión':'sentado, pie en el aire',
 'cadera|Rotación interna':'medida sentado, cadera y rodilla a 90°; en la app, de pie sobre la otra pierna con la cadera y la rodilla a 90°','cadera|Rotación externa':'medida sentado, cadera y rodilla a 90°; en la app, de pie sobre la otra pierna con la cadera y la rodilla a 90°','cadera|Rotación externa (cadera extendida)':'medida en prono, cadera a 0° y rodilla a 90°; en la app, de pie sobre la otra pierna con la rodilla a 90° y 30° de abducción fija',
 'cadera|Aducción':'medida en supino con la pierna contraria abducida; en la app, de pie sobre la otra pierna, cruzando por delante con 15° de flexión de cadera (aducción combinada con flexión, Kapandji II p. 20)',
 'cadera|Flexión (rodilla extendida)':'supino, rodilla extendida (elevación de la pierna recta)','cadera|Extensión (rodilla flexionada)':'prono o prueba de Thomas, rodilla flexionada a unos 80°','rodilla|Rotación interna':'sentado, rodilla a 90°','rodilla|Rotación externa':'sentado, rodilla a 90°'};
/* el tobillo trabaja de otra forma con el pie apoyado (cadena cerrada) */
const CERRADA={'tobillo|Dorsiflexión':'pie apoyado: la tibia avanza sobre el pie (al agacharse o en el apoyo medio de la marcha) y el sóleo y los gastrocnemios frenan en excéntrica',
 'tobillo|Flexión plantar':'pie apoyado: ponerse de puntillas eleva el peso del cuerpo; el tríceps sural trabaja en concéntrica al subir y en excéntrica al bajar',
 'tobillo|Inversión':'pie apoyado: el tibial posterior controla el hundimiento del arco y la pronación del retropié en excéntrica','tobillo|Eversión':'pie apoyado: los fibulares controlan la inclinación lateral del tobillo (prevención del esguince)'};
const HORIZ=/Rotación|Pronación|Supinación|Abducción horizontal|Aducción horizontal|Lateralidad|Protracción|Retracción|Desviación/;
function gravedad(key,n){if(ESPECIAL[key])return {...ESPECIAL[key]};let g=G_FAVOR[key];if(typeof g==='string')g=G_FAVOR[g];
  if(g)return {gravedad:'a favor',trabajan:'antagonistas',contr_ag:'pas',contr_ant:'exc',nota:g.t,_frenan:g.frenan,_mas:g.mas,_partida:g.partida};
  if(HORIZ.test(n))return {gravedad:'casi perpendicular',trabajan:'agonistas',contr_ag:'con',contr_ant:'pas',nota:'el movimiento apenas sube o baja peso: lo producen los agonistas'};
  return {gravedad:'en contra',trabajan:'agonistas',contr_ag:'con',contr_ant:'pas',nota:'los agonistas elevan el segmento contra la gravedad; los antagonistas se alargan pasivamente'};}

/* ── Rangos mostrados con su fuente (criterios discutidos) ── */
const HEN='tabla «Normal ROM values according to AAOS» de Hendriks et al. 2020 (contenido suplementario 1; fuente secundaria, sin edición indicada)';
/* cadera (2026-12-04): cifras de los libros del usuario (Norkin, Kapandji II, Neumann); páginas en X:/tmp/corpus-v173/cadera/APLICADO.md */
const RANGO={'cadera|Flexión':'120° activos con la rodilla flexionada (AAOS en Norkin; Kapandji; Neumann 120° de media); pasiva, más de 120° y hasta unos 140° (Kapandji); AMA 100°',
 'cadera|Flexión (rodilla extendida)':'80° pasivos, limitada por isquiotibiales y grácil (Neumann); 70–80° = longitud normal de los isquiotibiales (Norkin); activa unos 90° en Kapandji (sin confirmar, hueco del texto escaneado)',
 'cadera|Extensión':'20° (AAOS en Norkin; Neumann, pasiva; Kapandji, activa); AMA 30°; Kapandji hasta 30° pasiva con el miembro muy atrás. Media en adultos sanos 17,4° H y 18,1° M (CDC, Soucie 2011)',
 'cadera|Extensión (rodilla flexionada)':'10° con la rodilla a 80° y la pelvis en 10° de retroversión (prueba de Thomas, Norkin); casi 0° con la rodilla flexionada del todo (Neumann)',
 'cadera|Abducción':'45° en el simulador (Kapandji; Boone y Azen 45,9°); 40° en la AMA y en Neumann; 42° de media en Roach y Miles (Norkin)',
 'cadera|Aducción':'30° en el simulador (AAOS en Norkin; Kapandji, solo combinada); 25° en Neumann; 20° en la AMA',
 'cadera|Rotación interna':'40° en el simulador (AMA); AAOS 45°; 35° de media pasiva (Neumann); 32–37° activos (Roach y Miles; Simoneau, en Norkin)',
 'cadera|Rotación externa':'35° con la cadera a 90° (Neumann: 30–35° activos con la cadera flexionada; Simoneau: 36° sentado, en Norkin)',
 'cadera|Rotación externa (cadera extendida)':'45° (Neumann; AAOS; Simoneau 45° en prono, en Norkin); AMA 50°; Kapandji hasta 60° en prono',
 'antebrazo|Supinación':'85° (CDC, Soucie 2011: 85,0° H y 90,6° M)',
 'codo|Flexión':`150° medidos en la malla (${HEN})`,'codo|Extensión':'0° es la extensión completa; el modelo llega a unos 3° de flexión',
 'rodilla|Extensión':'0° (hiperextensión máxima del simulador: 10°; por encima de unos 5–10° se habla de genu recurvatum)',
 'pulgar|Flexión':'CMC 15°, MCF 50°, IF 80° (Norkin y White, tabla 7-1)','dedos|Flexión':'MCF 0–90°, IFP 0–100°, IFD 0–90° (AAOS) o 0–70° (AMA) según Norkin y White, tabla 7-1; el modelo llega a 80° en la IFD',
 'dedos|Extensión':`MCF 45° en el simulador; 0° en la ${HEN} (dedos de Richard y Parry); otras fuentes describen hiperextensión de la MCF (sin confirmar). Fuera del perfil de movilidad`,
 'pulgar|Extensión':`IF 20° de hiperextensión en el simulador; 0° en MCF e IF en la ${HEN}. Fuera del perfil de movilidad`,
 'atm|Apertura':'40–50 mm entre incisivos (el simulador muestra 30° de rotación, sin el deslizamiento del cóndilo)'};

/* ── Papeles y notas que dependen del músculo y del movimiento ── */
const SINERG={/* agonistas que pasan a sinergistas */
 'hombro|Flexión':['Long head of biceps brachii','Short head of biceps brachii'],
 'tobillo|Flexión plantar':['Tibialis posterior muscle','Fibularis longus muscle','Fibularis brevis muscle','Flexor hallucis longus','Flexor digitorum longus','Plantaris muscle'],
 'antebrazo|Supinación':['Extensor carpi radialis longus'],'atm|Apertura':['Posterior belly of digastric muscle'],'pulgar|Oposición':['Opponens digiti minimi muscle of hand']};
const QUITA={'antebrazo|Supinación':['Extensor carpi radialis brevis']};
const LUMB_INT='Lumbrical muscles of hand|Palmar interossei muscles|Dorsal interossei muscles of hand';
const NOTA={
 'hombro|Extensión':{'Sternocostal head of pectoralis major muscle':'extiende solo desde la flexión hasta 0°','Abdominal part of pectoralis major muscle':'extiende solo desde la flexión hasta 0°'},
 'hombro|Abducción':{'Long head of biceps brachii':'abduce solo con el húmero en rotación externa; su papel es discutido'},
 'antebrazo|Pronación':{'Brachioradialis muscle':'prona solo desde la supinación hasta la posición neutra'},
 'antebrazo|Supinación':{'Brachioradialis muscle':'supina solo desde la pronación hasta la posición neutra','Extensor carpi radialis longus':'sinergista débil'},
 /* cadera: inversión de acciones según el ángulo (Kapandji II pp. 64–70, «La inversión de las acciones musculares»; Neumann pp. 422–424) */
 'cadera|Flexión':{'Adductor longus':'flexor hasta unos 50° de flexión; desde unos 70° pasa a extensor (Kapandji)','Adductor brevis':'flexor hasta unos 50° de flexión (Kapandji)','Gracilis muscle':'flexor hasta unos 40° de flexión (Kapandji)'},
 'cadera|Extensión':{'Adductor magnus':'su haz posterior (isquiático) extiende hasta unos 20° de extensión (Kapandji); con la cadera flexionada unos 75°, junto con los isquiotibiales da cerca del 90 % del momento extensor (Neumann)','Quadratus femoris muscle':'extensor con la cadera flexionada y flexor con la cadera extendida; cambia en la posición neutra (Kapandji)'},
 'cadera|Extensión (rodilla flexionada)':{'Adductor magnus':'su haz posterior extiende hasta unos 20° de extensión (Kapandji)','Gluteus maximus muscle':'con la rodilla flexionada los isquiotibiales apenas extienden la cadera y el glúteo mayor hace casi todo el trabajo (Kapandji)'},
 'cadera|Abducción':{'Piriformis muscle':'abductor accesorio; con la cadera flexionada a 90° abduce junto con el obturador interno y todo el glúteo mayor (Kapandji)'},
 'cadera|Rotación interna':{'*':'con la cadera a 90° de flexión (posición de la medida): a esa altura el piriforme invierte su acción y pasa a rotador interno (Kapandji; Neumann)','Gluteus minimus muscle':'rotador interno; en la rotación interna máxima pasa a rotar hacia fuera (Kapandji)','Gluteus medius muscle':'rota hacia dentro con sus fibras anteriores, con más brazo de palanca a 90° de flexión (Neumann); en la rotación interna máxima pasa a rotar hacia fuera (Kapandji)','Tensor fasciae latae':'rotador interno; en la rotación interna máxima pasa a rotar hacia fuera (Kapandji)'},
 'cadera|Rotación externa':{'*':'con la cadera a 90° de flexión (posición de la medida): a esa altura el piriforme deja de ser rotador externo (Kapandji; Neumann)','Obturator externus':'sobre todo rotador externo con la cadera flexionada (Kapandji)'},
 'cadera|Rotación externa (cadera extendida)':{'Piriformis muscle':'rotador externo con la cadera extendida; hacia 60° de flexión solo abduce y con más flexión pasa a rotador interno y extensor (Kapandji; Neumann a 90°)'},
 'lumbar|Flexión':{'Psoas major':'su papel como flexor de la columna lumbar es discutido (Bogduk 1992: sobre todo la comprime y la estabiliza)'},
 'tronco|Flexión':{'Psoas major':'su papel como flexor de la columna lumbar es discutido (Bogduk 1992)'},
 'dedos|Flexión':Object.fromEntries(LUMB_INT.split('|').map(e=>[e,'flexiona la MCF pero extiende las IFP e IFD: en el puño completo solo es agonista en la MCF'])),
 'dedos|Extensión':Object.fromEntries(LUMB_INT.split('|').map(e=>[e,'antagonista solo de la extensión de la MCF (este movimiento); extiende las IFP e IFD'])),
 'dedos|Abducción':{'Palmar interossei muscles':'aducen los dedos hacia el dedo medio'}};
const notaDe=(key,en)=>{const N=NOTA[key];return N?(N[en]||N['*']):undefined;};
/* antagonistas que no salen del movimiento opuesto */
const ANT_MAS={'dedos|Abducción':['Palmar interossei muscles']};
/* lado por defecto en la columna cuando el grupo no lo dice (los rotadores profundos giran hacia el lado contrario) */
const LADO_DEF={'Rotatores':'contra'};

/* ── Movimientos ── */
const MOV={};
for(const j of ROM)for(const m of j.moves){const key=j.id+'|'+m.n,o=j.moves.find(x=>x.n===OPP[m.n]);
  const mods=ART.filter(a=>a.grupos.some(g=>g.mv===key)),grp=mods.map(a=>a.grupos.find(g=>g.mv===key)),ogr=o?ART.flatMap(a=>a.grupos.filter(g=>g.mv===j.id+'|'+o.n)):[];
  const papel=new Map(),quita=new Set(QUITA[key]||[]);const put=(en,p)=>{if(TRANSMISOR.test(en)||quita.has(en))return;if(!papel.has(en)||(p==='agonista'&&papel.get(en)!=='agonista'))papel.set(en,p);};
  for(const en of m.ag)put(en,'agonista');for(const g of grp){for(const en of g.prim)put(en,'agonista');for(const en of g.sec)put(en,'sinergista');}
  for(const en of SINERG[key]||[])if(papel.has(en))papel.set(en,'sinergista');
  const gv=gravedad(key,m.n),frenan=gv._frenan,mas=gv._mas,partida=gv._partida;delete gv._frenan;delete gv._mas;delete gv._partida;
  const lados={};for(const g of grp)Object.assign(lados,g.lados||{});const lado=en=>lados[en]||LADO_DEF[en];
  /* antagonistas: los motores del movimiento opuesto; en las inclinaciones y rotaciones sin opuesto, los mismos músculos del lado contrario */
  const sinOp=!o&&/Inclinación lateral|Rotación|Lateralidad/.test(m.n);
  let antL=sinOp?[...papel.keys()]:[...new Set([...(o?o.ag:[]),...ogr.flatMap(g=>g.prim),...(ANT_MAS[key]||[])].filter(en=>!papel.has(en)&&!TRANSMISOR.test(en)))];
  if(ESPECIAL[key]&&key==='atm|Apertura')antL=['Temporalis muscle','Superficial part of masseter','Deep part of masseter','Medial pterygoid muscle'];
  if(frenan)for(const en of frenan)if(!antL.includes(en))antL.unshift(en);
  if(mas)for(const en of mas)if(!antL.includes(en))antL.push(en);
  const tr=[...(m.tr||[]),...m.ag.filter(en=>TRANSMISOR.test(en))];
  MOV[key]={n:m.n,articulacion:j.n,plano:{sag:'sagital',fro:'frontal',tra:'transversal'}[m.pl],rango:RANGO[key]||((m.ref!=null?m.ref:m.max)+(m.u||'°')),
    partida:partida||PARTIDA[key]||(key==='atm|Apertura'?'boca cerrada, de pie':'de pie, posición anatómica'),cadena:j.id==='tobillo'?'abierta (por defecto) y cerrada':'abierta',
    ...(CERRADA[key]?{cadena_cerrada:CERRADA[key]}:{}),...gv,
    ag:[...papel].map(([en,p])=>{const nt=notaDe(key,en);return {en,es:esN(en),papel:p,contr:gv.contr_ag,longitud:'se acorta',...(lado(en)?{lado:lado(en)}:{}),...(biart(en)?{biart:true}:{}),...(nt?{nota:nt}:{})};}),
    ant:antL.map(en=>{const nt=notaDe(key,en);const fr=!frenan||frenan.includes(en)||(mas||[]).includes(en);
      return {en,es:esN(en),contr:fr?gv.contr_ant:'pas',longitud:'se alarga',...(sinOp?{lado:'el contrario al de los agonistas'}:{}),...(biart(en)?{biart:true}:{}),...(nt?{nota:nt}:{}),...((mas||[]).includes(en)?{nota:'si se incluye la pelvis (ritmo lumbopélvico): frena la flexión de cadera'}:{})};}),
    ...(tr.length?{transmisores:tr.map(en=>({en,es:esN(en),nota:'transmite la fuerza; no es agonista ni antagonista'}))}:{})};
  if(gv.trabajan==='antagonistas')MOV[key].ag.forEach(a=>{if(!a.nota)a.nota='el movimiento lo produce la gravedad: este músculo solo inicia el movimiento o trabaja si se hace contra resistencia';});}

/* ── Mano (ESPEC_MANO §4 y REVISION_CLINICA_MANO, 2026-12-18; pendiente de revisión profesional) ──
   Puño completo (Neumann fig. 8.61; Kapandji I fig. 73): el lumbrical está casi inactivo y se estira por los dos extremos; el extensor
   de los dedos frena la MCF (excéntrica) y además estabiliza; los extensores radiales del carpo son sinérgicos de los flexores (fijan la
   muñeca en ligera extensión: sin ellos el puño pierde fuerza). En el pulgar, el extensor largo como estabilizador es una suposición. */
const MANO={'dedos|Flexión':{
   saca:{'Lumbrical muscles of hand':{contr:'pas',longitud:'se alarga por los dos extremos',nota:'en el puño completo está casi inactivo y se estira: su origen (tendón del flexor profundo) va hacia proximal y su inserción (aparato extensor) hacia distal (Neumann, fig. 8.61). Solo es agonista de la MCF con las interfalángicas extendidas (posición intrínseca plus)'}},
   nota:{'Palmar interossei muscles':'agonistas de la MCF; se acortan respecto a la MCF y se alargan respecto a las interfalángicas: cambio neto pequeño (sin confirmar)','Dorsal interossei muscles of hand':'agonistas de la MCF; se acortan respecto a la MCF y se alargan respecto a las interfalángicas: cambio neto pequeño (sin confirmar)'},
   ant:{'Extensor digitorum':{contr:'exc',nota:'frena la flexión de la MCF en contracción excéntrica y estabiliza el dedo (Neumann, fig. 8.61); también es sinergista'},
     'Extensor indicis':{nota:'se alarga pasivamente (sin confirmar si frena la MCF como el extensor de los dedos)'},'Extensor digiti minimi':{nota:'se alarga pasivamente (sin confirmar si frena la MCF como el extensor de los dedos)'}},
   estab:[['Extensor carpi radialis brevis','sinérgico de los flexores: mantiene la muñeca en ligera extensión; sin él, cerrar el puño flexiona la muñeca y el puño pierde fuerza (Kapandji I, fig. 73; Neumann, fig. 8.61). Que trabaje en isométrica es una inferencia (sin confirmar)'],
     ['Extensor carpi radialis longus','sinérgico de los flexores, como el corto (Kapandji I, fig. 73). Que trabaje en isométrica es una inferencia (sin confirmar)']]},
 'pulgar|Flexión':{ant:{'Extensor pollicis longus':{nota:'se alarga; posible estabilizador del pulgar (suposición, sin confirmar). El abductor largo estabilizaría la trapeciometacarpiana (sin confirmar)'}}}};
for(const k in MANO){const M=MOV[k],X=MANO[k];if(!M)throw new Error('falta '+k);
  for(const en in X.saca||{}){const i=M.ag.findIndex(a=>a.en===en);if(i<0)throw new Error('falta '+en);const a=M.ag.splice(i,1)[0];M.ant.unshift({en,es:a.es,...X.saca[en]});}
  for(const en in X.nota||{}){const a=M.ag.find(a=>a.en===en);if(a)a.nota=X.nota[en];}
  for(const en in X.ant||{}){const a=M.ant.find(a=>a.en===en);if(!a)throw new Error('falta '+en);Object.assign(a,X.ant[en]);}
  if(X.estab)M.estabilizadores=X.estab.map(([en,nota])=>({en,es:esN(en),papel:'sinergista estabilizador',contr:'sin confirmar',longitud:'casi constante',nota}));
  M.revision='pendiente de revisión profesional';}

/* ── Ejercicios (CTESTS fx): contracción de los músculos que trabajan en cada fase ── */
const ESTAB=/Iliocostalis|Longissimus|Multifidus|Transversus abdominis|Rectus abdominis|Gluteus medius|Gluteus minimus|External abdominal oblique|Internal abdominal oblique|Spinalis/;
const FASES={/* [ida (de la postura inicial a la de la prueba), vuelta]; con: concéntrica, exc: excéntrica, iso: isométrica */
 squat:['exc','con','Bajar frena la flexión (excéntrica); subir la extiende (concéntrica).'],sitstand:['exc','con','La postura es la de sentarse: al sentarse, excéntrica; al levantarse, concéntrica.'],
 hinge:['exc','con'],landing:['exc',null,'Amortiguar es trabajo excéntrico.'],lunge:['exc','con'],deadlift:['exc','con','La postura es la de abajo: bajar la barra, excéntrica; subirla, concéntrica.'],
 cargar:['exc','con'],step:['con','exc','Subir el escalón, concéntrica; bajar, excéntrica.'],overhead:['con','exc'],curl:['con','exc'],latraise:['con','exc'],frontraise:['con','exc'],
 hipabd:['con','exc'],press:['con','exc'],triceps:['con','exc'],row:['con','exc'],kickback:['con','exc'],bridge:['con','exc','Subir la pelvis, concéntrica; bajar, excéntrica.'],
 comb:['con','iso'],backreach:['con','exc'],lookback:['con','con','Girar hacia un lado y volver: los rotadores de cada lado se alternan.'],
 throw:['exc','con','Al armar el brazo, los rotadores internos y el dorsal se estiran bajo tensión (preestiramiento); en la aceleración, concéntrica.'],
 kick:['exc','con','Al armar la patada, el recto femoral y el psoasilíaco se estiran bajo tensión; al golpear, concéntrica.'],
 grip:['iso','iso','Sostener un objeto: isométrica; los extensores radiales del carpo fijan la muñeca en ligera extensión.'],pinch:['iso','iso'],
 movil:['iso','iso','Sostener la cabeza adelantada: trabajo isométrico continuo de los extensores.'],encorvado:['iso','iso','Al encorvarse del todo, los extensores pueden relajarse y la carga pasa a ligamentos, discos y fascia (flexión-relajación).'],
 brazos_arriba:['iso','iso','Trabajo estático: sostener los brazos en alto.']};
/* papeles por ejercicio que no salen de la regla general ESTAB */
const PAPEL={grip:{'Extensor carpi radialis longus':'estabilizador','Extensor carpi radialis brevis':'estabilizador'},bridge:{'Rectus abdominis muscle':'estabilizador'},
 lookback:{},throw:{},encorvado:{}};
/* músculos que se añaden a un ejercicio y notas por músculo */
const EJ_MAS={squat:['Vastus intermedius muscle','Adductor magnus']};
const EJ_NOTA={squat:{'Rectus femoris muscle':'paradoja de Lombard: extiende la rodilla y flexiona la cadera a la vez, así que cambia poco de longitud y trabaja menos que los vastos','Adductor magnus':'con la cadera muy flexionada actúa como extensor de cadera junto al glúteo mayor'},
 sitstand:{'Tibialis anterior muscle':'al inicio adelanta la tibia (y las rodillas) sobre el pie para llevar el peso hacia delante'}};
const EJ={};
for(const c of CT.filter(c=>c.fx)){const f=FASES[c.id]||['con','exc'];const lista=[...c.tg,...(EJ_MAS[c.id]||[]).filter(en=>!c.tg.includes(en))];
  const mus=[];
  for(const en of lista){const P=PAPEL[c.id]||{};const est=P[en]?P[en]==='estabilizador':(ESTAB.test(en)&&!(c.id in PAPEL));const nt=(EJ_NOTA[c.id]||{})[en];
    if(c.id==='hipabd'&&/^Gluteus (medius|minimus) muscle$/.test(en)){/* motor en la pierna que se mueve e isométrico en la de apoyo */
      mus.push({en,es:esN(en),papel:'motor',pierna:'la que se mueve',ida:f[0],vuelta:f[1]},{en,es:esN(en),papel:'estabilizador',pierna:'la de apoyo',ida:'iso',vuelta:'iso',nota:'mantiene la pelvis nivelada'});continue;}
    mus.push({en,es:esN(en),papel:est?'estabilizador':'motor',ida:est?'iso':f[0],vuelta:est?'iso':f[1],...(biart(en)?{biart:true}:{}),...(nt?{nota:nt}:{})});}
  EJ[c.id]={n:c.n[0],tipo:c.r,ida:f[0],vuelta:f[1],...(f[2]?{nota:f[2]}:{}),musculos:mus};}

/* ── Músculos que aparecen ── */
const usados=new Set();for(const k in MOV){MOV[k].ag.forEach(a=>usados.add(a.en));MOV[k].ant.forEach(a=>usados.add(a.en));(MOV[k].transmisores||[]).forEach(a=>usados.add(a.en));(MOV[k].estabilizadores||[]).forEach(a=>usados.add(a.en));}for(const k in EJ)EJ[k].musculos.forEach(a=>usados.add(a.en));
const MUS={};for(const en of [...usados].sort()){const b=biart(en);MUS[en]={es:esN(en),...arquitectura(en),...(b?{biart:b}:{})};}

const out={_doc:'Qué hace cada músculo en cada movimiento: papel (agonista, sinergista, antagonista, estabilizador o transmisor), posición de partida y cadena, tipo de contracción según la gravedad con el modelo de pie, y límites de acortamiento, engrosamiento y estiramiento según la arquitectura. Generado por tools/musculos/musculos_mov.js; no editar a mano. Pendiente de revisión profesional.',
 generado:new Date().toISOString().slice(0,10),fuentes:{...MEC.fuentes,hendriks20:'Hendriks et al. 2020, PRS Global Open, contenido suplementario 1: «Normal ROM values according to AAOS» (leído; fuente secundaria, no indica la edición de la AAOS; los dedos II–V proceden de Richard y Parry)',soucie11:'Soucie JM et al. 2011, CDC Normal Joint Range of Motion Study (leído)',decision:'Revisión clínica del 2026-12-02 (DECISIONES_RANGOS.md y ESPEC.md §2 de musculos-biomecanica) y correcciones de director-clinico (CORRECCIONES_DC.md)',clasico:'Anatomía y kinesiología descriptivas (Neumann, Kinesiology of the Musculoskeletal System; Kapandji, Fisiología articular): pendiente de revisión profesional'},
 reglas:REGLAS,musculos:MUS,movimientos:MOV,ejercicios:EJ};
fs.writeFileSync(path.join(R,'data','musculos_mov.json'),JSON.stringify(out,null,1)+'\n');
console.log('músculos',Object.keys(MUS).length,'movimientos',Object.keys(MOV).length,'ejercicios',Object.keys(EJ).length);
