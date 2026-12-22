/* Catálogo de tráileres: id = archivo trailers/<id>.js, seg = duración, mini = instante de la miniatura, partes = títulos de cada parte (microtráileres) */
const TRAILERES=[
 {id:'cerebro',t:['Cerebro','Brain'],d:['De la corteza al bulbo','From the cortex to the medulla'],seg:54,mini:13.5},
 {id:'micro_cerebro',t:['Cerebro por partes','Brain in parts'],d:['Lóbulos, orden de mover y arterias','Lobes, movement command and arteries'],seg:25,mini:22.6,partes:[['Sus lóbulos','Its lobes'],['La orden de mover','The command to move'],['La sangre que lo riega','Its blood supply']]},
 {id:'corazon',t:['Corazón','Heart'],d:['Late, se abre y se enciende','It beats, opens and lights up'],seg:44,mini:7.5},
 {id:'micro_corazon',t:['Corazón por partes','Heart in parts'],d:['Bombea, abre válvulas y se enciende','It pumps, opens valves and fires'],seg:28,mini:7,partes:[['Bombea','It pumps'],['Las válvulas','The valves'],['El impulso','The impulse']]},
 {id:'sinapsis',t:['Sinapsis','Synapse'],d:['El mensaje entre dos neuronas','The message between two neurons'],seg:46,mini:23},
 {id:'micro_sinapsis',t:['Sinapsis por partes','Synapse in parts'],d:['Cómo pasa el mensaje, paso a paso','How the message passes, step by step'],seg:29,mini:15,partes:[['Llega el impulso','The impulse arrives'],['El mensaje cruza','The message crosses'],['La neurona decide','The neuron decides']]},
 {id:'pulmones',t:['Pulmones','Lungs'],d:['Del diafragma al alvéolo','From the diaphragm to the alveolus'],seg:48,mini:24},
 {id:'micro_pulmones',t:['Pulmones por partes','Lungs in parts'],d:['El aire, el árbol y el intercambio','Air, the tree and gas exchange'],seg:29,mini:26.5,partes:[['El aire entra','Air comes in'],['El árbol','The tree'],['El intercambio','Gas exchange']]},
 {id:'rinones',t:['Riñones','Kidneys'],d:['Del filtro a la vejiga','From the filter to the bladder'],seg:51,mini:18.5},
 {id:'micro_rinones',t:['Riñones por partes','Kidneys in parts'],d:['Filtran, recuperan y envían la orina','They filter, recover and send urine down'],seg:29,mini:7,partes:[['Filtran','They filter'],['Recuperan','They recover'],['La orina baja','Urine flows down']]},
 {id:'hombro',t:['Hombro','Shoulder'],d:['La escápula, el manguito y el dorsal','Scapula, rotator cuff and latissimus'],seg:44,mini:8},
 {id:'micro_hombro',t:['Hombro por partes','Shoulder in parts'],d:['Cómo se levanta el brazo','How the arm goes up'],seg:23,mini:21.5,partes:[['La escápula acompaña','The scapula joins in'],['El manguito','The rotator cuff'],['El dorsal se estira','Latissimus stretches']]},
 {id:'rodilla',t:['Rodilla','Knee'],d:['Músculos, cruzados y meniscos','Muscles, cruciates and menisci'],seg:40,mini:7.5},
 {id:'micro_rodilla',t:['Rodilla por partes','Knee in parts'],d:['Dobla, se sujeta y reparte la carga','It bends, holds and shares load'],seg:24,mini:12,partes:[['Dobla y estira','Bend and straighten'],['Los cruzados','The cruciates'],['Los meniscos','The menisci']]},
 {id:'columna',t:['Columna','Spine'],d:['Se mueve y protege la médula','It moves and protects the cord'],seg:44,mini:17},
 {id:'micro_columna',t:['Columna por partes','Spine in parts'],d:['Dónde se mueve, qué la frena y sus nervios','Where it moves, what limits it and its nerves'],seg:29,mini:22,partes:[['Dónde se mueve','Where it moves'],['Qué la frena','What limits it'],['Los nervios','The nerves']]},
 {id:'micro_mano',t:['Mano por partes','Hand in parts'],d:['Tendones, pulgar y puño','Tendons, thumb and fist'],seg:29,mini:13.5,partes:[['Los tendones','The tendons'],['El pulgar','The thumb'],['Cerrar el puño','Making a fist']]},
 {id:'micro_calloso',t:['Cuerpo calloso','Corpus callosum'],d:['Cómo se hablan los dos hemisferios','How the two halves talk'],seg:25,mini:14.5,partes:[['Dónde está','Where it is'],['Cómo cruza la señal','How the signal crosses'],['Qué pasa si se corta','What happens when it is cut']]},
 {id:'micro_cerebelo',t:['Cerebelo','Cerebellum'],d:['El que afina cada movimiento','It fine-tunes every movement'],seg:27,mini:7,partes:[['Dónde está','Where it is'],['Qué recibe y qué envía','What it receives and sends'],['Qué pasa si falla','What happens when it fails']]},
 {id:'digestion',t:['Digestión','Digestion'],d:['El camino de un bocado','The path of a mouthful'],seg:42,mini:14},
 {id:'micro_digestion',t:['Digestión por partes','Digestion in parts'],d:['El bocado baja, se mezcla y se absorbe','Food goes down, is mixed and absorbed'],seg:28,mini:25.5,partes:[['El bocado baja','The mouthful goes down'],['Se mezcla','It is mixed'],['Se absorbe','It is absorbed']]}
];
