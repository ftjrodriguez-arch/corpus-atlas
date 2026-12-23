/* ───────── Ciclo de la marcha ───────── */
// ángulos sagitales de referencia (% del ciclo, grados). Cadera y rodilla: + = flexión. Tobillo: + = dorsiflexión.
/* v163: curvas de la marcha normal con datos abiertos (cada 2 % del ciclo): ángulos sagitales, pelvis y centro de masas de
   Fukuchi et al. 2018 (WBDS, PeerJ 6:e4640, CC BY 4.0) y Lencioni et al. 2019 (Sci Data, CC0); brazos y rotación del tórax de
   Schreiber y Moissenet 2019 (Sci Data 6:111, CC BY 4.0). Tobillo: 0 = posición de pie. */
const GAIT_K={hip:[[0,30.7],[2,30.6],[4,30.1],[6,29.7],[8,29.4],[10,28.7],[12,27.1],[14,25.1],[16,22.9],[18,20.8],[20,18.7],[22,16.6],[24,14.5],[26,12.2],[28,10.0],[30,7.9],[32,5.9],[34,4.0],[36,2.3],[38,0.6],[40,-1.0],[42,-2.5],[44,-4.1],[46,-5.4],[48,-6.6],[50,-7.5],[52,-8.3],[54,-8.7],[56,-8.4],[58,-7.4],[60,-5.5],[62,-2.7],[64,0.7],[66,4.6],[68,8.7],[70,12.8],[72,16.6],[74,20.0],[76,23.0],[78,25.4],[80,27.5],[82,29.2],[84,30.5],[86,31.4],[88,31.9],[90,31.9],[92,31.6],[94,31.1],[96,30.6],[98,30.4],[100,30.4]],
 knee:[[0,0.9],[2,3.5],[4,5.7],[6,8.3],[8,11.7],[10,14.4],[12,15.6],[14,15.6],[16,14.9],[18,14.0],[20,13.0],[22,11.9],[24,10.7],[26,9.4],[28,8.1],[30,6.9],[32,5.9],[34,5.0],[36,4.3],[38,3.9],[40,3.6],[42,3.5],[44,3.8],[46,4.5],[48,5.7],[50,7.4],[52,9.7],[54,12.7],[56,16.6],[58,21.9],[60,28.3],[62,35.6],[64,43.1],[66,50.0],[68,55.6],[70,59.5],[72,61.7],[74,62.2],[76,61.1],[78,58.6],[80,54.7],[82,49.7],[84,43.5],[86,36.5],[88,28.7],[90,20.6],[92,12.7],[94,5.9],[96,1.2],[98,-0.6],[100,0.5]],
 ankle:[[0,1.8],[2,0.6],[4,-2.5],[6,-4.4],[8,-3.6],[10,-1.6],[12,0.5],[14,2.2],[16,3.6],[18,4.7],[20,5.7],[22,6.6],[24,7.2],[26,7.8],[28,8.4],[30,9.1],[32,9.7],[34,10.3],[36,11.0],[38,11.7],[40,12.4],[42,13.0],[44,13.3],[46,13.5],[48,13.3],[50,12.6],[52,11.3],[54,9.1],[56,5.7],[58,0.9],[60,-4.7],[62,-9.4],[64,-11.7],[66,-11.3],[68,-9.0],[70,-6.1],[72,-3.1],[74,-0.3],[76,2.1],[78,4.0],[80,5.5],[82,6.5],[84,7.0],[86,6.8],[88,6.1],[90,4.9],[92,3.5],[94,2.3],[96,1.7],[98,1.6],[100,1.9]]};
const GN={"obl":[0.6,0.9,1.4,2.2,3.1,3.9,4.5,5.0,5.2,5.0,4.6,4.0,3.3,2.6,1.9,1.3,0.7,0.3,-0.0,-0.2,-0.3,-0.3,-0.3,-0.3,-0.3,-0.5,-0.8,-1.4,-2.1,-2.9,-3.8,-4.5,-5.0,-5.2,-5.1,-4.7,-4.0,-3.4,-2.6,-2.0,-1.3,-0.8,-0.3,-0.0,0.2,0.3,0.3,0.3,0.3,0.3,0.5],"rot":[5.8,6.1,6.1,5.8,5.2,4.5,3.9,3.7,3.7,3.8,3.7,3.5,3.1,2.5,1.8,1.1,0.4,-0.3,-1.0,-1.7,-2.4,-3.1,-3.8,-4.5,-5.1,-5.6,-5.9,-5.9,-5.7,-5.2,-4.6,-4.0,-3.8,-3.7,-3.7,-3.7,-3.5,-3.1,-2.5,-1.8,-1.1,-0.3,0.4,1.1,1.8,2.5,3.2,3.9,4.6,5.2,5.6],"trp":[-7.2,-7.2,-7.1,-6.8,-6.6,-6.3,-6.0,-5.6,-5.1,-4.4,-3.7,-2.8,-1.9,-0.9,0.0,0.9,1.8,2.6,3.4,4.2,5.0,5.7,6.4,6.9,7.3,7.5,7.6,7.5,7.3,7.1,6.8,6.5,6.0,5.5,4.8,4.0,3.1,2.1,1.1,0.1,-0.8,-1.7,-2.5,-3.3,-4.1,-4.8,-5.6,-6.2,-6.7,-7.1,-7.3],"arm":[-10.2,-9.8,-9.2,-8.4,-7.5,-6.6,-5.8,-5.1,-4.3,-3.5,-2.6,-1.6,-0.4,0.8,2.0,3.2,4.3,5.4,6.3,7.2,8.0,8.6,9.2,9.7,10.0,10.1,10.1,9.9,9.4,8.8,8.0,7.1,6.2,5.1,4.1,3.0,1.9,0.7,-0.4,-1.6,-2.8,-4.0,-5.2,-6.3,-7.3,-8.1,-8.9,-9.5,-9.9,-10.1,-10.0],"comv":[-1.5,-1.6,-1.5,-1.3,-1.1,-0.8,-0.5,-0.1,0.2,0.5,0.8,1.1,1.4,1.5,1.6,1.6,1.4,1.2,0.9,0.6,0.2,-0.2,-0.6,-1.0,-1.3,-1.5,-1.6,-1.6,-1.4,-1.2,-0.9,-0.6,-0.3,0.0,0.4,0.7,1.0,1.3,1.4,1.5,1.5,1.3,1.1,0.8,0.5,0.1,-0.3,-0.7,-1.1,-1.4,-1.6],"coml":[-0.7,-0.5,-0.3,-0.1,0.1,0.3,0.5,0.7,0.8,0.9,1.0,1.1,1.1,1.2,1.3,1.3,1.4,1.4,1.3,1.3,1.2,1.2,1.1,1.0,0.9,0.7,0.5,0.3,0.1,-0.1,-0.3,-0.5,-0.7,-0.8,-0.9,-1.0,-1.1,-1.1,-1.2,-1.3,-1.3,-1.3,-1.3,-1.3,-1.3,-1.2,-1.2,-1.1,-1.0,-0.8,-0.7],"grfv":[5.3,28.0,50.2,64.0,75.5,88.1,99.2,105.1,105.6,102.0,96.0,89.2,83.3,79.0,76.8,76.3,77.4,79.8,83.4,87.9,93.4,99.4,105.0,109.1,110.3,107.6,99.5,84.4,62.2,36.6,15.3,3.2,0.3,0.1,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,5.2],"grfap":[0.2,-1.6,-6.9,-11.6,-14.6,-16.3,-16.0,-14.3,-12.0,-9.7,-7.7,-6.0,-4.7,-3.7,-2.8,-2.0,-1.2,-0.4,0.6,1.7,3.3,5.3,7.7,10.3,13.2,15.9,18.2,18.9,16.8,11.4,4.8,0.8,0.0,-0.0,-0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.3]};
const gN=(a,p)=>{p=((p%100)+100)%100;const x=p/2,i=Math.min(49,Math.floor(x)),t=x-i;return a[i]*(1-t)+a[i+1]*t;};

const GAIT_PH=[[0,2,'Contacto inicial','CI','El talón toca el suelo con la cadera flexionada unos 30°, la rodilla casi extendida y el tobillo en posición neutra.'],
 [2,12,'Respuesta a la carga','RC','Se transfiere el peso al miembro: la rodilla se flexiona unos 15–20° para amortiguar y el pie desciende controlado por los dorsiflexores.'],
 [12,31,'Apoyo medio','AM','Apoyo monopodal: la tibia avanza sobre el pie fijo; el sóleo frena ese avance y el glúteo medio sostiene la pelvis.'],
 [31,50,'Apoyo final','AF','El talón se despega; la cadera llega a su máxima extensión aparente (~10°) y el tríceps sural impulsa el cuerpo.'],
 [50,62,'Prebalanceo','PB','Doble apoyo final: flexión plantar rápida (~15–20°) y flexión de rodilla de unos 40° preparan el despegue.'],
 [62,75,'Balanceo inicial','BI','El pie se despega; la rodilla alcanza ~60° de flexión para que el pie libre el suelo, con los flexores de cadera.'],
 [75,87,'Balanceo medio','BM','La tibia pasa a la vertical; los dorsiflexores mantienen el tobillo neutro para no arrastrar el pie.'],
 [87,100,'Balanceo final','BF','La rodilla se extiende y los isquiotibiales frenan la pierna (contracción excéntrica) antes del nuevo contacto.']];
// actividad muscular (lado de referencia): [en, [[ini,fin],...], tipo, función]
const GAIT_M=[
 [['Tibialis anterior muscle','Extensor digitorum longus','Extensor hallucis longus'],[[0,12],[60,100]],'Tibial anterior y extensores largos',{0:'exc',60:'con'},'Controla el descenso del antepié tras el contacto (excéntrico) y dorsiflexiona el tobillo en el balanceo para que el pie no arrastre.'],
 [['Vastus lateralis muscle','Vastus medialis muscle','Vastus intermedius muscle'],[[0,14],[90,100]],'Vastos (cuádriceps)',{0:'exc',90:'con'},'Absorben la carga controlando la flexión de rodilla en la respuesta a la carga.'],
 [['Rectus femoris muscle'],[[0,14],[50,62],[90,100]],'Recto femoral',{0:'exc',50:'exc',90:'con'},'Limita la flexión excesiva de la rodilla en el prebalanceo y ayuda a iniciar la flexión de cadera.'],
 [['Gluteus maximus muscle'],[[0,14],[96,100]],'Glúteo mayor',{0:'con',96:'iso'},'Extiende la cadera y estabiliza el tronco tras el contacto inicial.'],
 [['Gluteus medius muscle','Gluteus minimus muscle'],[[0,44],[98,100]],'Glúteo medio y menor',{0:'iso'},'Estabiliza la pelvis en el plano frontal durante el apoyo monopodal (su debilidad produce el signo de Trendelenburg).'],
 [['Long head of biceps femoris','Semitendinosus muscle','Semimembranosus muscle'],[[0,12],[80,100]],'Isquiotibiales',{0:'con',80:'exc'},'Frenan la extensión de rodilla y la flexión de cadera al final del balanceo, y ayudan a extender la cadera al contacto.'],
 [['Soleus muscle','Medial head of gastrocnemius','Lateral head of gastrocnemius'],[[4,52]],'Sóleo y gastrocnemio',{4:'exc',40:'con'},'Frenan el avance de la tibia en el apoyo medio (excéntrico) y elevan el talón en el apoyo final (concéntrico).'],
 [['Tibialis posterior muscle','Fibularis longus muscle','Fibularis brevis muscle','Flexor hallucis longus'],[[10,50]],'Tibial posterior, fibulares y flexor largo del dedo gordo',{10:'iso'},'Estabilizan el pie y el retropié durante el apoyo.'],
 [['Psoas major','Iliacus muscle'],[[50,75]],'Iliopsoas',{50:'con'},'Flexiona la cadera para iniciar el balanceo.'],
 [['Adductor longus','Adductor magnus','Gracilis muscle'],[[0,10],[50,65]],'Aductores',{0:'iso',50:'con'},'Estabilizan la cadera en el contacto y contribuyen a la flexión de cadera al inicio del balanceo.'],
 [['Sartorius muscle'],[[55,75]],'Sartorio',{55:'con'},'Colabora en la flexión de cadera y rodilla en el balanceo inicial.']];
const TY={exc:'excéntrica',con:'concéntrica',iso:'isométrica'};
/* v168: intensidad continua (0–1, relativa) a lo largo del ciclo, alineada con GAIT_M. Aproximación docente a las envolventes EMG
   publicadas (Perry y Burnfield; Winter 1991): puntos [porcentaje del ciclo, nivel], interpolación lineal y cíclica. */
const GAIT_LV=[
 [[0,.45],[5,.5],[12,.2],[20,.05],[55,.05],[62,.3],[75,.25],[90,.25],[100,.45]],
 [[0,.35],[8,.4],[15,.25],[22,.05],[85,.05],[95,.2],[100,.35]],
 [[0,.15],[10,.15],[16,.03],[48,.03],[55,.2],[62,.1],[70,.02],[92,.05],[100,.15]],
 [[0,.35],[5,.35],[15,.15],[25,.03],[92,.05],[97,.25],[100,.35]],
 [[0,.3],[10,.4],[30,.3],[44,.05],[95,.05],[100,.3]],
 [[0,.3],[8,.25],[15,.05],[78,.05],[88,.4],[95,.35],[100,.3]],
 [[0,.05],[8,.15],[30,.45],[45,.85],[52,.3],[58,.02],[96,.02],[100,.05]],
 [[0,.03],[10,.15],[35,.35],[48,.4],[55,.05],[100,.03]],
 [[0,.02],[48,.05],[56,.3],[65,.35],[75,.1],[85,.02],[100,.02]],
 [[0,.2],[8,.15],[12,.03],[48,.05],[55,.2],[63,.15],[68,.03],[92,.03],[100,.2]],
 [[0,.02],[52,.03],[60,.2],[70,.2],[78,.03],[100,.02]]];
function lvAt(P,p){p=((p%100)+100)%100;for(let i=1;i<P.length;i++)if(p<=P[i][0]){const a=P[i-1],b=P[i],t=(p-a[0])/Math.max(1e-6,b[0]-a[0]);return a[1]+(b[1]-a[1])*t;}return P[P.length-1][1];}
let ACT_LV=store.get('actLv',true);
function actLegend(){return `<div class="actleg"><label class="chk small" style="margin:0"><input type="checkbox" id="actLvChk"${ACT_LV?' checked':''}> ${TL('Intensidad de la actividad muscular','Muscle activity intensity','Intensidade da atividade muscular')}</label>`+(ACT_LV?`<div class="lvbar" aria-hidden="true"></div><div class="row small muted" style="justify-content:space-between;margin:0"><span>${TL('poca','low','pouca')}</span><span>${TL('mucha','high','muita')}</span></div>`:'')+`</div>`;}
function actLegendWire(cb){const c=document.getElementById('actLvChk');if(c)c.onchange=()=>{ACT_LV=c.checked;store.set('actLv',ACT_LV);for(const m of meshes)if(m.userData.lv){m.userData.lv=0;refreshState(m);}cb&&cb();};}
/* Marcha patológica: modificadores sobre la marcha normal. Lado afectado: derecho. */
const sw=(p,a,b)=>{p=((p%100)+100)%100;if(p<a||p>b)return 0;const t=(p-a)/(b-a);return Math.sin(Math.PI*t);};
const GAIT_P={
 normal:{n:'Normal',t:''},
 trend:{n:'Trendelenburg',weak:['Gluteus medius muscle','Gluteus minimus muscle'],t:'<b>Debilidad del glúteo medio derecho</b> (p. ej. lesión del nervio glúteo superior, artrosis o prótesis de cadera). En el apoyo monopodal derecho la pelvis cae hacia el lado izquierdo (signo de Trendelenburg); aquí se muestra la forma <b>compensada (Duchenne)</b>: el tronco se inclina hacia el lado débil para acercar el centro de masas a la cadera y reducir el momento aductor.',
  mod:(S,p,A)=>{const st=S==='R'?sw(p,2,50):sw(p,52,100);A.trunkZ=(A.trunkZ||0)+(S==='R'?9:0)*st;if(S==='R')A.hipZ=(A.hipZ||0)+3*sw(p,10,45);}},
 steppage:{n:'Steppage (pie caído)',weak:['Tibialis anterior muscle','Extensor digitorum longus','Extensor hallucis longus','Fibularis tertius muscle'],t:'<b>Pie caído derecho</b> por debilidad de los dorsiflexores (lesión del nervio peroneo común junto a la cabeza y el cuello del peroné, radiculopatía L5 (con menos frecuencia, L4), polineuropatía). El pie cuelga en flexión plantar durante el balanceo; para no arrastrar los dedos, la cadera y la rodilla se flexionan en exceso («marcha de gallo»). El contacto inicial se hace con el antepié o con todo el pie, con un golpe audible.',
  mod:(S,p,A)=>{if(S!=='R')return;const s=sw(p,58,100);A.ankle=A.ankle*(1-s)+(-20)*s;A.hip+=18*sw(p,60,98);A.knee+=28*sw(p,60,95);if(p<8||p>97)A.ankle=-10;}},
 antalgic:{n:'Antiálgica',warp:true,t:'<b>Dolor en el miembro inferior derecho</b> (artrosis, fractura, esguince). La fase de apoyo del lado doloroso se acorta y el paso del lado sano también, para descargar cuanto antes; la rodilla se mantiene algo flexionada y el tronco puede inclinarse hacia el lado doloroso para reducir la carga articular.',
  mod:(S,p,A)=>{if(S!=='R')return;A.knee+=8*sw(p,0,45);A.trunkZ=(A.trunkZ||0)+5*sw(p,2,45);}},
 hemi:{n:'Hemiparética (circunducción)',weak:['Tibialis anterior muscle','Gluteus medius muscle','Psoas major','Iliacus muscle'],spastic:['Soleus muscle','Medial head of gastrocnemius','Lateral head of gastrocnemius','Rectus femoris muscle'],t:'<b>Hemiparesia derecha</b> tras un ictus. Patrón extensor espástico del miembro inferior (rodilla rígida en extensión y pie equino por espasticidad del tríceps sural y del recto femoral): para avanzar, la pierna describe un semicírculo hacia fuera (circunducción) con elevación de la hemipelvis. El miembro superior queda en patrón flexor (hombro aducido, codo, muñeca y dedos flexionados) y no balancea.',
  mod:(S,p,A)=>{if(S!=='R')return;A.knee=Math.min(A.knee,12);A.ankle=Math.min(A.ankle,-8);const s=sw(p,58,100);A.hip=A.hip*0.75;A.hipZ=(A.hipZ||0)+16*s;A.trunkZ=(A.trunkZ||0)-5*s;A.armFix=1;}},
 scissor:{n:'En tijera',spastic:['Adductor longus','Adductor magnus','Adductor brevis','Gracilis muscle','Medial head of gastrocnemius','Lateral head of gastrocnemius','Soleus muscle'],t:'<b>Diplejía espástica</b> (parálisis cerebral) o paraparesia espástica (p. ej., por una lesión medular). La espasticidad de los aductores hace que las rodillas crucen la línea media o se acerquen mucho a ella en cada paso; caderas y rodillas permanecen flexionadas y el pie apoya en equino (de puntillas). Pasos cortos y con gran gasto energético.',
  mod:(S,p,A)=>{A.hip+=10;A.knee=A.knee*0.75+18;A.ankle=Math.min(A.ankle,-12);A.hipZ=(A.hipZ||0)-11;A.hipY=(A.hipY||0)+8;}},
 parkinson:{n:'Parkinsoniana',speed:1.5,t:'<b>Enfermedad de Parkinson</b>. Postura en flexión de tronco, cuello, caderas y rodillas; pasos cortos y arrastrados (hipocinesia) con poca extensión de cadera, despegue débil y braceo casi ausente. Puede acelerarse involuntariamente (festinación) o bloquearse (congelación), sobre todo al girar o atravesar puertas.',
  mod:(S,p,A)=>{A.hip=10+(A.hip-10)*0.45;A.knee=12+A.knee*0.45;A.ankle=A.ankle*0.35;A.trunkX=22;A.armScale=0.15;A.elbow=45;}},
 stiff:{n:'Rodilla rígida',t:'<b>Rodilla derecha rígida en extensión</b> (artrodesis, ortesis, espasticidad del recto femoral). Sin la flexión de ~60° del balanceo la pierna es funcionalmente «larga»: se compensa con circunducción, elevación de la hemipelvis o elevándose sobre la punta del pie contrario (vaulting).',
  mod:(S,p,A)=>{if(S==='R'){A.knee=Math.min(A.knee,6);A.hipZ=(A.hipZ||0)+9*sw(p,58,100);}else{const s=sw(p+50,58,100);A.ankle-=10*s;}}}};
function patAngles(S,p){const pat=GAIT_P[gait.pat]||GAIT_P.normal;let q=p;
  if(pat.warp&&S==='R'){q=((p%100)+100)%100;q=q<50?q*1.2:60+(q-50)*0.8;}
  const A=gAngles(q);A.p=q;if(pat.mod)pat.mod(S,((q%100)+100)%100,A);return A;}
function setGaitPattern(k){gait.pat=GAIT_P[k]?k:'normal';const pat=GAIT_P[gait.pat];
  $('#gaitPats').querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.p===gait.pat));
  $('#gaitPatTxt').hidden=!pat.t;$('#gaitPatTxt').innerHTML=pat.t+(pat.weak?`<br><span class="muted">${TL('Músculos débiles resaltados en turquesa','Weak muscles highlighted in turquoise','Músculos fracos destacados em turquesa')}${pat.spastic?TL('; espásticos en naranja','; spastic ones in orange','; espásticos em laranja'):''}.</span>`:pat.spastic?`<br><span class="muted">${TL('Músculos espásticos resaltados en naranja.','Spastic muscles highlighted in orange.','Músculos espásticos destacados em laranja.')}</span>`:'');
  gaitUpdate();}
function renderGaitPats(){$('#gaitPats').innerHTML=Object.entries(GAIT_P).map(([k,v])=>`<button data-p="${k}" aria-pressed="${k===gait.pat}">${v.n}</button>`).join('');
  $('#gaitPats').querySelectorAll('button').forEach(b=>b.onclick=()=>setGaitPattern(b.dataset.p));}
const gait={on:false,play:true,p:0,slow:false,last:0,pat:'normal'};
const G_ABBR={en:{CI:'IC',RC:'LR',AM:'MSt',AF:'TSt',PB:'PSw',BI:'ISw',BM:'MSw',BF:'TSw'},pt:{CI:'CI',RC:'RC',AM:'AM',AF:'AT',PB:'PB',BI:'BI',BM:'BM',BF:'BT'}};const gAbbr=k=>(G_ABBR[LANG]||G_ABBR[LBL(LANG)]||{})[k]||k;
function gInterp(arr,p){p=((p%100)+100)%100;for(let i=1;i<arr.length;i++){if(p<=arr[i][0]){const [a,va]=arr[i-1],[b,vb]=arr[i];const t=(p-a)/(b-a),s=t*t*(3-2*t);return va+(vb-va)*s;}}return arr[arr.length-1][1];}
function gAngles(p){return {hip:gInterp(GAIT_K.hip,p),knee:gInterp(GAIT_K.knee,p),ankle:gInterp(GAIT_K.ankle,p)};}
function gPhase(p){p=((p%100)+100)%100;return GAIT_PH.find(f=>p>=f[0]&&p<f[1])||GAIT_PH[GAIT_PH.length-1];}
function gActive(p){p=((p%100)+100)%100;const out=[];for(const m of GAIT_M){for(const [a,b] of m[1]){if(p>=a&&p<b){let ty='';for(const k of Object.keys(m[3]).map(Number).sort((x,y)=>x-y))if(p>=k)ty=m[3][k];if(!ty)ty=Object.values(m[3])[0];out.push({m,ty});break;}}}return out;}
function gaitActive(){const R=patAngles('R',gait.p),L=patAngles('L',gait.p+50),out=[];
  const add=(k,S,cm)=>{const jn=k+'_'+S;if(JOINTS[jn])out.push({k,jn,q:qOf(jn,cm),rep:k==='shoulder'});};
  for(const [S,A] of [['R',R],['L',L]]){const sg=S==='R'?1:-1;
    add('hip',S,{x:-A.hip,y:(A.hipY||0)*sg,z:-(A.hipZ||0)*sg});add('knee',S,{x:A.knee,y:0,z:0});add('ankle',S,{x:-A.ankle,y:0,z:0});
    {const q=(((A.p??(S==='R'?gait.p:gait.p+50))%100)+100)%100,te=q<36?0:q<60?32*Math.sin((q-36)/24*Math.PI/2):q<74?32*Math.cos((q-60)/14*Math.PI/2):0;if(te>0.3)for(const f of TOES)add('mtp'+f,S,{x:-te*(f===1?1:0.85),y:0,z:0});}
    const O=A===R?L:R,sh=O.hip,sc=A.armScale??1;
    if(A.armFix&&S==='R'){add('shoulder',S,{x:-5,y:50,z:0});add('elbow',S,{x:-75,y:0,z:0});add('wrist',S,{x:-40,y:0,z:0});/* dedos en flexión, como dice el texto (patrón flexor) */for(const f of [2,3,4,5]){add('mcp'+f,S,{x:-45,y:0,z:0});add('pip'+f,S,{x:-60,y:0,z:0});add('dip'+f,S,{x:-30,y:0,z:0});}add('mcp1',S,{x:0,y:0,z:25});add('ip1',S,{x:0,y:0,z:30});}
    else{const ad=gN(GN.arm,A.p??(S==='R'?gait.p:gait.p+50));add('shoulder',S,{x:-ad*1.05*sc,y:0,z:0});add('elbow',S,{x:-(A.elbow??(16+Math.max(0,ad)*0.7)),y:0,z:0});}
    /* antebrazo en posición media (ni supino ni prono; 0° clínicos = 90° desde el reposo anatómico): al andar la palma mira al muslo y el pulgar hacia delante. Corrección del usuario, fisioterapeuta (2026-12-22) */
    add('fore',S,{x:0,y:90*sg,z:0});}
  const tz=(R.trunkZ||0)+(L.trunkZ||0),tx=Math.max(R.trunkX||0,L.trunkX||0),ty=gN(GN.trp,gait.p)*GAIT_TRY;
  out.push({k:'trunk',jn:'trunk',q:qOf('trunk',{x:tx-GAIT_TILT,y:ty,z:tz})});if(tx)out.push({k:'cervical',jn:'cervical',q:qOf('cervical',{x:-tx*0.4,y:0,z:0})});
  try{gaitRoot(gait.p);}catch(e){}
  return out;}
/* v163: la pelvis rota (±6°) y se inclina (±5°) con el cuerpo entero, el tórax contrarrota y el centro de masas sube y baja ~3 cm */
let GAIT_TRY=1;
/* v173: inclinación anterior de la pelvis durante la marcha (°), que el tronco compensa en extensión. Los ángulos de cadera de GAIT_K son
   respecto a la pelvis; con la pelvis sin inclinar, el pie quedaba con la punta ~9° levantada en el apoyo medio (antepié 26 mm por encima del talón al 30 %)
   y el talón no despegaba al 50 %. La línea EIAS–EIPS del modelo en reposo está inclinada 5,4° hacia delante; con 7° más, en la marcha mide 11,5–11,6°
   (0 y 30 %) y 13,4° al 50 %, dentro del rango que suele citarse para la inclinación pélvica media al caminar (unos 10–13°; sin confirmar con normativa.json, que no está
   en este equipo). Con 7°, medido en la malla: contacto inicial con el talón, antepié 8–13 mm por encima del talón del 20 al 40 % y talón levantado
   23 mm al 50 %; la columna lumbar añade unos 4° de lordosis para mantener el tórax vertical. Con 9° la pelvis llegaba a 15,6° al 50 % y la lordosis
   añadida a 5,4°. Pendiente de revisión profesional */
const GAIT_TILT=7,_gt=new THREE.Quaternion(),_gx=new THREE.Vector3(1,0,0);
/* v165: el pie de apoyo toca el suelo y no resbala. Tras deformar se busca el punto más bajo de los huesos de los pies y el cuerpo
   entero se sube o baja para que toque el suelo (así la oscilación del centro de masas sale de la propia pierna y los rodillos
   del talón, del tobillo y del antepié se ven solos). Debajo, una cinta de suelo avanza a la velocidad real del pie de apoyo. */
const GF={ms:null,floor:null,v:0.011,lz:null,lp:null,grid:null};
function gaitFootMs(){if(!GF.ms||!GF.ms.length)GF.ms=meshes.filter(m=>/^(Calcaneus|Talus|(First|Second|Third|Fourth|Fifth) metatarsal bone|(Proximal|Distal|Middle) phalanx of (first|second|third|fourth|fifth) finger of foot)$/.test(m.userData.c.en));return GF.ms;}
function gaitFloor(kp){try{const ms=gaitFootMs();if(!ms.length||typeof body==='undefined')return;const v=new V3();
  if(GF.floor==null){let mn=1e9;for(const m of ms){const g=m.geometry,a=(g.userData&&g.userData.rest)||g.attributes.position.array;for(let k=1;k<a.length;k+=9)mn=Math.min(mn,a[k]);}GF.floor=mn;}
  body.updateMatrixWorld(true);let mn=1e9,mz=0,side=0;
  if(kp){mn=kp.mn;mz=kp.mz;side=kp.side;}else for(const m of ms){m.updateMatrixWorld(true);const a=m.geometry.attributes.position.array,M=m.matrixWorld;for(let k=0;k<a.length;k+=18){v.set(a[k],a[k+1],a[k+2]).applyMatrix4(M);if(v.y<mn){mn=v.y;mz=v.z;side=v.x;}}}
  body.position.y+=GF.floor-mn;body.updateMatrixWorld(true);
  /* velocidad de la cinta: avance hacia atrás del punto de apoyo del pie derecho en el apoyo medio */
  const p=((gait.p%100)+100)%100;if(p>14&&p<44&&side<0){if(GF.lz!=null&&GF.lp!=null&&p>GF.lp&&p-GF.lp<6){const vp=(GF.lz-mz)/(p-GF.lp);if(vp>0&&vp<0.05)GF.v=GF.v*0.8+vp*0.2;}GF.lz=mz;GF.lp=p;}else{GF.lz=null;GF.lp=null;}
  gaitGrid(p);}catch(e){}}
function gaitGrid(p){if(!GF.grid){const pos=[],N=17,S=0.25;for(let i=0;i<N;i++){const z=-2+i*S;pos.push(-0.7,0,z,0.7,0,z);}for(const x of [-0.7,-0.35,0,0.35,0.7])pos.push(x,0,-2,x,0,2);
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));GF.grid=new THREE.LineSegments(g,new THREE.LineBasicMaterial({color:0x7aa2c8,transparent:true,opacity:0.35,depthWrite:false}));GF.grid.userData.gaitGrid=true;GF.grid.renderOrder=-1;scene.add(GF.grid);}
  let dp=GF.gp==null?0:p-GF.gp;if(dp<-50)dp+=100;if(dp<0||dp>20)dp=0;GF.gp=p;GF.off=((GF.off||0)+dp*GF.v)%0.25;
  GF.grid.visible=true;GF.grid.position.set(0,GF.floor-0.002,-GF.off);}
function gaitGridOff(){if(GF.grid)GF.grid.visible=false;}
const _gq=new THREE.Quaternion(),_ge=new THREE.Euler();
function gaitRoot(p){if(typeof body==='undefined'||!RIG||(typeof SQ!=='undefined'&&SQ.on))return;const d=Math.PI/180,P=new V3(...RIG.pelvis);
  _ge.set(0,gN(GN.rot,p)*d,-gN(GN.obl,p)*d,'YXZ');_gq.setFromEuler(_ge);_gq.multiply(_gt.setFromAxisAngle(_gx,GAIT_TILT*d));body.quaternion.copy(_gq);
  body.position.copy(P).sub(P.clone().applyQuaternion(_gq)).add(new V3(-gN(GN.coml,p)/100,gN(GN.comv,p)/100,0));body.updateMatrixWorld(true);}
function gaitRootOff(){try{gaitGridOff();if(typeof SQ!=='undefined'&&SQ.on)return;body.quaternion.identity();body.position.set(0,0,0);body.updateMatrixWorld(true);}catch(e){}}
function renderGait(){if(!gait.on)return;
  if(KPW){/* en la espera el cuerpo está de pie y quieto: ni fase ni ángulos del ciclo, que no serían los que se ven */
    $('#gaitR').value=0;$('#gaitPhase').textContent=TL('De pie','Standing');$('#gaitPct').textContent='';$('#gaitGoal').textContent=TL('La marcha empieza al terminar la preparación.','Walking starts when preparation finishes.');
    $('#gaitBar').querySelectorAll('span').forEach(s=>s.setAttribute('aria-current',false));
    $('#gaitAng').innerHTML=[TL('Derecho','Right'),TL('Izquierdo','Left')].map(n=>`<tr><td>${n}</td>${'<td>0°</td>'.repeat(3)}</tr>`).join('');
    $('#gaitMus').innerHTML=`<p class="muted small">${TL('De pie: solo la actividad postural mínima.','Standing: only minimal postural activity.','Em pé: apenas atividade postural mínima.')}</p>`;return;}
  const p=gait.p,ph=gPhase(p),R=patAngles('R',p),L=patAngles('L',p+50);
  $('#gaitR').value=Math.floor(p);$('#gaitPhase').textContent=ph[2]+' (derecho)';$('#gaitPct').textContent=Math.round(p)+' % del ciclo';$('#gaitGoal').textContent=ph[4];
  $('#gaitBar').querySelectorAll('span').forEach(s=>s.setAttribute('aria-current',s.dataset.k===ph[3]));
  const f=v=>(v>=0?'':'−')+Math.abs(Math.round(v))+'°';
  $('#gaitAng').innerHTML=`<tr><td>Derecho</td><td>${f(R.hip)}</td><td>${f(R.knee)}</td><td>${f(R.ankle)}</td></tr><tr><td>Izquierdo <small class="muted">(<span style="text-transform:lowercase">${gPhase(p+50)[2]}</span>)</small></td><td>${f(L.hip)}</td><td>${f(L.knee)}</td><td>${f(L.ankle)}</td></tr>`;
  const act=gActive(p);$('#gaitMus').innerHTML='<h4 class="small" style="margin:8px 0 2px">Músculos activos · miembro derecho</h4>'+(act.map(({m,ty})=>`<div class="gm"><span>${ACT_LV?`<i class="lvb" style="--v:${Math.round(lvAt(GAIT_LV[GAIT_M.indexOf(m)]||[[0,0],[100,0]],p)*100)}%"></i>`:''}${m[2]}<br><small style="text-align:left;display:block">${m[4]}</small></span><span class="ty ${ty}">${TY[ty]}</span></div>`).join('')||'<p class="muted small">Balanceo pasivo: casi sin actividad muscular en este instante.</p>');}
function gaitAgonists(){if(KPW)return;/* en la espera, colores de reposo */const ensR=new Set(),ensL=new Set();if(gait.on){gActive(gait.p).forEach(({m})=>m[0].forEach(e=>ensR.add(e)));gActive(gait.p+50).forEach(({m})=>m[0].forEach(e=>ensL.add(e)));}
  const pat=GAIT_P[gait.pat]||{},weak=new Set(gait.on&&currentTab==='mov'?pat.weak||[]:[]),spa=new Set(gait.on&&currentTab==='mov'?pat.spastic||[]:[]);
  const bil=gait.pat==='scissor'||gait.pat==='parkinson';
  for(const m of meshes){if(m.userData.sys!=='muscular')continue;const c=m.userData.c;const sideOk=bil||c.side!=='izquierdo';
    const wk=weak.has(c.en)&&sideOk,sp=spa.has(c.en)&&sideOk;if(!!m.userData.wk!==wk){m.userData.wk=wk;refreshState(m);}/* turquesa propio, como dice el texto: el de «hint» usa el color de acento, que en Sala es naranja */
    if(sp){m.userData.lv=0;if(!m.userData.ag)m.userData.ag=true;refreshState(m);continue;}
    const want=!wk&&gait.on&&currentTab==='mov'&&((c.side!=='izquierdo'&&ensR.has(c.en))||(c.side!=='derecho'&&ensL.has(c.en)));
    if(ACT_LV&&gait.on&&currentTab==='mov'){/* v168: color según la intensidad (miembro derecho con p, izquierdo con p+50) */const gi=GAIT_GI.get(c.en);let lv=0;if(gi!=null&&!wk)lv=lvAt(GAIT_LV[gi],c.side==='izquierdo'?gait.p+50:gait.p);
      if(m.userData.ag){m.userData.ag=false;}if(Math.abs((m.userData.lv||0)-lv)>0.01||m.userData.state===undefined){m.userData.lv=lv;}refreshState(m);continue;}
    if(m.userData.lv){m.userData.lv=0;refreshState(m);}
    if(!!m.userData.ag!==want){m.userData.ag=want;refreshState(m);}}}
const GAIT_GI=new Map();GAIT_M.forEach((g,i)=>g[0].forEach(e=>GAIT_GI.set(e,i)));
function setGait(on){if(on){try{amStop();if(CT.on)ctStop();if(PHY.on)phyStop();if(SQ.on)setSq(false);}catch(e){}stopPlay();angle=0;}gait.on=on;$('#gaitBtn').setAttribute('aria-pressed',on);$('#gaitBtn').textContent=on?'Salir de la marcha':'Ver marcha';$('#gaitBody').hidden=!on;$('#gaitIntro').hidden=on;
  if(on){stopPlay();gait.play=true;$('#gaitPlay').textContent='Pausa';if(!SYS.muscular.on)setOn('muscular',true);
    renderGaitBar();renderGaitPats();setGaitPattern(gait.pat);renderGait();{const lg=$('#gaitLeg'),rl=()=>{lg.innerHTML=actLegend();actLegendWire(()=>{rl();gaitAgonists();renderGait();});};if(lg)rl();}}
  if(!on){applyPose();gaitRootOff();}/* al entrar ya la ha colocado setGaitPattern. Se borran los antagonistas y lo que dejara la sentadilla; al salir vuelven los agonistas y antagonistas del movimiento elegido */applyAntagonists();for(const m of meshes)if(m.userData.sq&&!SQ.on){m.userData.sq=false;refreshState(m);}gaitAgonists();if(!gait.on)applyAgonists();}
function renderGaitBar(){$('#gaitBar').innerHTML=GAIT_PH.map(f=>`<span data-k="${f[3]}" style="flex:${f[1]-f[0]};background:${f[0]<50?'color-mix(in srgb,var(--accent) 45%,var(--panel2))':'var(--panel2)'}" title="${f[2]}">${f[1]-f[0]>=10?gAbbr(f[3]):''}</span>`).join('');
    $('#gaitBar').querySelectorAll('span').forEach((s,i)=>s.onclick=()=>{gait.p=GAIT_PH[i][0]+0.5;gait.play=false;$('#gaitPlay').textContent='Reproducir';gaitUpdate();});renderGait();}
function gaitUpdate(){if(KPW&&gait.play)return kpWaitWant()?applyPose():void 0;const d=kpDom();if(d)renderGait();applyPose();if(d)gaitAgonists();}
function gaitTick(dt){if(KPW||GXH||!gait.on||!gait.play||currentTab!=='mov')return;gait.p=(gait.p+dt*100*((GAIT_P[gait.pat]||{}).speed||1)/(gait.slow?4.4:1.1))%100;gait.last+=dt;
  if(gait.last>(KP.show?0:gait.slow?0.03:0.045)){gait.last=0;gaitUpdate();}}
$('#gaitBtn').onclick=()=>setGait(!gait.on);
$('#gaitR').oninput=e=>{gait.p=+e.target.value;gait.play=false;$('#gaitPlay').textContent='Reproducir';gaitUpdate();};
$('#gaitPlay').onclick=()=>{gait.play=!gait.play;$('#gaitPlay').textContent=gait.play?'Pausa':'Reproducir';};
$('#gaitSlow').onclick=()=>{gait.slow=!gait.slow;$('#gaitSlow').setAttribute('aria-pressed',gait.slow);};
$('#gaitView').onclick=()=>{if(!RIG)return;focusOn(new V3(0,0.8,0),2.9);setView('latd');};

