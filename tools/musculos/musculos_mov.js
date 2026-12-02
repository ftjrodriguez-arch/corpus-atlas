/* Generador de data/musculos_mov.json: qué hace cada músculo en cada movimiento (v173, biomecánico jefe, 2026-12-02).

   node tools/musculos/musculos_mov.js        → escribe data/musculos_mov.json

   Entradas (todas en el repositorio):
   - src/21-rango-articular.js: ROM, ROM_ADD y ROM_NEW (agonistas «ag» de cada movimiento; los antagonistas son los agonistas del opuesto).
   - data/artic.json: grupos musculares de los 14 módulos (prim = motores principales, sec = accesorios, lados = ipsi/contra en la columna).
   - tools/musculos/musculos_mecanica.json: arquitectura por músculo (musculos-biomecanica, fase 1; fuentes y estado de cada cifra).
   - src/22-pruebas-clinicas.js: CTESTS con fx:1 (ejercicios, ergonomía y puente).
   Reglas de deformación decididas en la revisión clínica del 2026-12-02 (X:/tmp/corpus-v173/musculos/DECISIONES_RANGOS.md, ESPEC §2).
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
const esN=en=>{const r=CAT.find(x=>x[1]===en);return r?r[2]:en;};
const mec=en=>MEC.musculos.find(m=>m.en===en);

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
function arquitectura(en){const m=mec(en),t=tipo(m);const o={tipo:t,arq_estado:m?(m.arq&&m.arq.e)||'grupo':'sin datos'};
  if(t==='fibroso'){Object.assign(o,{acort_max:0,engr_radial_max:0,estir_vientre_max:REGLAS.tendon.v,nota:'tejido fibroso no contráctil: ni se acorta ni engrosa'});return o;}
  o.acort_max=REGLAS.acort_vientre_max.v;o.estir_vientre_max=REGLAS.estir_vientre_max.v;
  if(TS.test(en)){o.engr_radial_max=0.20;o.engr_grosor_max=0.35;o.anchura='compensa el espesor (no engrosar en todas las direcciones)';o.f='magan98 (resumen); decisión del 2026-12-02';}
  else if(m&&m.contr&&m.contr.solo_grosor&&m.contr.solo_grosor.v){o.engr_grosor_max=m.contr.engr_max.v;o.engr_radial_max=0;o.anchura='no cambia';o.f=m.contr.engr_max.f;}
  else if(t==='fusiforme')o.engr_radial_max=0.20;
  else if(t==='peniforme'||t==='multipeniforme')o.engr_radial_max=0.15;
  else{o.engr_radial_max=0.15;o.nota=t==='laminar'?'lámina: engrosa sobre todo en espesor; valor de grupo':'sin arquitectura propia: valor de grupo (como peniforme)';}
  return o;}

/* ── Biarticulares: condiciones de insuficiencia con posturas de la app ── */
const BIA={
 'Rectus femoris muscle':{art:['cadera','rodilla'],activa:'flexión de cadera con extensión de rodilla (final de una patada, elevación de la pierna recta)',pasiva:'extensión de cadera con flexión de rodilla (armado de la patada «kick», pruebas de Ely y de Thomas)'},
 'Long head of biceps femoris':{art:['cadera','rodilla'],activa:'extensión de cadera con flexión de rodilla (llevar el talón al glúteo con la cadera extendida)',pasiva:'flexión de cadera con rodilla extendida (Lasègue «lasegue», «slump», bisagra «hinge»)'},
 'Semitendinosus muscle':'Long head of biceps femoris','Semimembranosus muscle':'Long head of biceps femoris',
 'Medial head of gastrocnemius':{art:['rodilla','tobillo'],activa:'flexión de rodilla con flexión plantar (de puntillas con las rodillas dobladas trabaja sobre todo el sóleo)',pasiva:'rodilla extendida con dorsiflexión (la dorsiflexión es mayor con la rodilla flexionada: prueba de Silfverskiöld)'},
 'Lateral head of gastrocnemius':'Medial head of gastrocnemius','Plantaris muscle':'Medial head of gastrocnemius',
 'Long head of biceps brachii':{art:['hombro','codo','radiocubital'],activa:'flexión de hombro con flexión de codo y supinación (curl con el brazo adelantado)',pasiva:'extensión de hombro con codo extendido y pronación'},
 'Short head of biceps brachii':'Long head of biceps brachii',
 'Long head of triceps brachii':{art:['hombro','codo'],activa:'extensión de hombro con extensión de codo (mano detrás del cuerpo)',pasiva:'flexión de hombro con flexión de codo (extensión de tríceps por encima de la cabeza «triceps» al inicio)'},
 'Flexor digitorum profundus':{art:['muñeca','dedos'],activa:'flexión de muñeca con flexión de los dedos: el puño pierde fuerza (por eso se agarra con la muñeca en ligera extensión, «grip»)',pasiva:'extensión de muñeca con extensión de los dedos (efecto tenodesis: al extender la muñeca los dedos se flexionan solos)'},
 'Humero-ulnar head of flexor digitorum superficialis':'Flexor digitorum profundus','Radial head of flexor digitorum superficialis':'Flexor digitorum profundus','Flexor pollicis longus':'Flexor digitorum profundus',
 'Extensor digitorum':{art:['muñeca','dedos'],activa:'extensión de muñeca con extensión de los dedos',pasiva:'flexión de muñeca con flexión de los dedos (prueba de Mill «mill», tenodesis: al flexionar la muñeca los dedos se extienden)'},
 'Extensor indicis':'Extensor digitorum','Extensor digiti minimi':'Extensor digitorum','Extensor pollicis longus':'Extensor digitorum',
 'Extensor digitorum longus':{art:['tobillo','dedos del pie'],activa:'dorsiflexión con extensión de los dedos',pasiva:'flexión plantar con flexión de los dedos'},'Extensor hallucis longus':'Extensor digitorum longus',
 'Flexor digitorum longus':{art:['tobillo','dedos del pie'],activa:'flexión plantar con flexión de los dedos',pasiva:'dorsiflexión con extensión de los dedos (mecanismo de molinete «windlass» para la fascia plantar)'},'Flexor hallucis longus':'Flexor digitorum longus'};
function biart(en){let b=BIA[en];if(typeof b==='string')b=BIA[b];const m=mec(en);if(!b&&!(m&&m.biart))return null;
  return Object.assign({art:b?b.art:m.biart.art},b?{activa:b.activa,pasiva:b.pasiva}:{},{insuf:m&&m.biart?m.biart.insuf:'activa al acortarse en todas las articulaciones que cruza; pasiva al estirarse en todas',estado:b?'clásico; posturas de la app':'clasico'});}

/* ── Gravedad en la postura del modelo (de pie, como lo muestra el simulador): quién trabaja y cómo ── */
const G_FAVOR={/* movimientos en los que la gravedad produce el movimiento y lo frenan los antagonistas (excéntrica) */
 'cervical|Flexión':'los extensores cervicales frenan el descenso de la cabeza','cervical|Extensión':'tras los primeros grados, los flexores del cuello (esternocleidomastoideo, largo del cuello) frenan la caída hacia atrás',
 'cervical|Inclinación lateral':'los inclinadores del lado contrario frenan la caída lateral','cervalta|Flexión':'los suboccipitales frenan el cabeceo',
 'tronco|Flexión':'los erectores de la columna frenan el descenso; al final pueden relajarse (fenómeno de flexión-relajación) y la carga pasa a ligamentos y fascia','lumbar|Flexión':'tronco|Flexión','toracica|Flexión':'tronco|Flexión',
 'tronco|Extensión':'tras los primeros grados, los abdominales frenan la extensión','lumbar|Extensión':'tronco|Extensión','toracica|Extensión':'tronco|Extensión',
 'tronco|Inclinación lateral':'el cuadrado lumbar y los oblicuos del lado contrario frenan la inclinación','lumbar|Inclinación lateral':'tronco|Inclinación lateral','toracica|Inclinación lateral':'tronco|Inclinación lateral',
 'codo|Extensión':'con el brazo colgando, la gravedad extiende el codo y la frenan los flexores (bíceps, braquial y braquiorradial)',
 'atm|Apertura':'la gravedad ayuda a abrir; los elevadores (masetero, temporal, pterigoideo medial) la frenan y el pterigoideo lateral inferior adelanta el cóndilo'};
const HORIZ=/Rotación|Pronación|Supinación|Abducción horizontal|Aducción horizontal|Lateralidad|Protracción|Retracción|Desviación/;
function gravedad(key,n){if(G_FAVOR[key]){let t=G_FAVOR[key];if(G_FAVOR[t])t=G_FAVOR[t];return {gravedad:'a favor',trabajan:'antagonistas',contr_ag:'pas',contr_ant:'exc',nota:t};}
  if(HORIZ.test(n))return {gravedad:'casi perpendicular',trabajan:'agonistas',contr_ag:'con',contr_ant:'pas',nota:'el movimiento apenas sube o baja peso: lo producen los agonistas'};
  return {gravedad:'en contra',trabajan:'agonistas',contr_ag:'con',contr_ant:'pas',nota:'los agonistas elevan el segmento contra la gravedad; los antagonistas se alargan pasivamente'};}

/* ── Movimientos ── */
const MOV={};
for(const j of ROM)for(const m of j.moves){const key=j.id+'|'+m.n,o=j.moves.find(x=>x.n===OPP[m.n]);
  const mods=ART.filter(a=>a.grupos.some(g=>g.mv===key)),grp=mods.map(a=>a.grupos.find(g=>g.mv===key)),ogr=o?ART.flatMap(a=>a.grupos.filter(g=>g.mv===j.id+'|'+o.n)):[];
  const papel=new Map();const put=(en,p)=>{if(!papel.has(en)||(p==='agonista'&&papel.get(en)!=='agonista'))papel.set(en,p);};
  for(const en of m.ag)put(en,'agonista');for(const g of grp){for(const en of g.prim)put(en,'agonista');for(const en of g.sec)put(en,'sinergista');}
  const ant=new Set([...(o?o.ag:[]),...ogr.flatMap(g=>g.prim)].filter(en=>!papel.has(en)));
  const lados={};for(const g of grp)Object.assign(lados,g.lados||{});
  const gv=gravedad(key,m.n);
  MOV[key]={n:m.n,articulacion:j.n,plano:{sag:'sagital',fro:'frontal',tra:'transversal'}[m.pl],rango:(m.ref!=null?m.ref:m.max)+(m.u||'°'),...gv,
    ag:[...papel].map(([en,p])=>({en,es:esN(en),papel:p,contr:gv.contr_ag,longitud:'se acorta',...(lados[en]?{lado:lados[en]}:{}),...(biart(en)?{biart:true}:{})})),
    ant:[...ant].map(en=>({en,es:esN(en),contr:gv.contr_ant,longitud:'se alarga',...(biart(en)?{biart:true}:{})}))};
  if(gv.trabajan==='antagonistas')MOV[key].ag.forEach(a=>a.nota='el movimiento lo produce la gravedad: este músculo solo inicia el movimiento o trabaja si se hace contra resistencia');}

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
 grip:['iso','iso','Sostener un objeto: isométrica; los extensores de la muñeca la fijan en ligera extensión.'],pinch:['iso','iso'],
 movil:['iso','iso','Sostener la cabeza adelantada: trabajo isométrico continuo de los extensores.'],encorvado:['iso','iso','Al encorvarse del todo, los extensores pueden relajarse y la carga pasa a ligamentos, discos y fascia (flexión-relajación).'],
 brazos_arriba:['iso','iso','Trabajo estático: sostener los brazos en alto.']};
const EJ={};
for(const c of CT.filter(c=>c.fx)){const f=FASES[c.id]||['con','exc'];
  EJ[c.id]={n:c.n[0],tipo:c.r,ida:f[0],vuelta:f[1],...(f[2]?{nota:f[2]}:{}),musculos:c.tg.map(en=>{const st=ESTAB.test(en)&&!['bridge','lookback','throw','encorvado'].includes(c.id);return {en,es:esN(en),papel:st?'estabilizador':'motor',ida:st?'iso':f[0],vuelta:st?'iso':f[1],...(biart(en)?{biart:true}:{})};})};}

/* ── Músculos que aparecen ── */
const usados=new Set();for(const k in MOV){MOV[k].ag.forEach(a=>usados.add(a.en));MOV[k].ant.forEach(a=>usados.add(a.en));}for(const k in EJ)EJ[k].musculos.forEach(a=>usados.add(a.en));
const MUS={};for(const en of [...usados].sort()){const b=biart(en);MUS[en]={es:esN(en),...arquitectura(en),...(b?{biart:b}:{})};}

const out={_doc:'Qué hace cada músculo en cada movimiento: papel (agonista, sinergista, antagonista, estabilizador), tipo de contracción según la gravedad en la postura de pie del modelo, y límites de acortamiento, engrosamiento y estiramiento según la arquitectura. Generado por tools/musculos/musculos_mov.js; no editar a mano. Pendiente de revisión profesional.',
 generado:new Date().toISOString().slice(0,10),fuentes:{...MEC.fuentes,decision:'Revisión clínica del 2026-12-02 (DECISIONES_RANGOS.md y ESPEC.md §2 de musculos-biomecanica)',clasico:'Anatomía y kinesiología descriptivas (Neumann, Kinesiology of the Musculoskeletal System; Kapandji, Fisiología articular): pendiente de revisión profesional'},
 reglas:REGLAS,musculos:MUS,movimientos:MOV,ejercicios:EJ};
fs.writeFileSync(path.join(R,'data','musculos_mov.json'),JSON.stringify(out,null,1)+'\n');
console.log('músculos',Object.keys(MUS).length,'movimientos',Object.keys(MOV).length,'ejercicios',Object.keys(EJ).length);
