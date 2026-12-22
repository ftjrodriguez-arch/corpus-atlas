/* ───────── Fisiología en acción: corazón, válvulas, conducción y circulación ───────── */
const PHY={on:false,step:0,t:0,slow:false,sound:false,paused:false,grp:new THREE.Group(),ms:[],C:null,dAV:null,saved:null,routes:[],pts:null,cond:[],lastPh:0,ac:null,sp:0};
scene.add(PHY.grp);
const PV3=a=>new V3(a[0],a[1],a[2]);
const PHY_T=0.86; /* duración del ciclo cardiaco (s) a ~70 lpm */
/* Recorridos (coordenadas del modelo, en metros) */
const PR={
  svc:[[-0.016,1.392,0.020],[-0.016,1.366,0.020],[-0.017,1.340,0.024],[-0.019,1.318,0.032]],
  ivc:[[-0.014,1.180,0.016],[-0.014,1.222,0.018],[-0.016,1.262,0.026],[-0.020,1.290,0.034]],
  rh:[[-0.021,1.302,0.038],[-0.006,1.290,0.040],[0.004,1.282,0.040],[0.016,1.266,0.052],[0.028,1.262,0.060],[0.034,1.282,0.062],[0.035,1.304,0.058],[0.034,1.320,0.053],[0.031,1.338,0.046],[0.027,1.348,0.026],[0.025,1.347,0.012]],
  lpa:[[0.040,1.343,0.000],[0.058,1.334,-0.014],[0.074,1.326,-0.024],[0.092,1.318,-0.030]],
  rpa:[[0.008,1.342,0.004],[-0.012,1.338,-0.001],[-0.028,1.333,-0.006],[-0.046,1.328,-0.010]],
  pv:[[[-0.050,1.326,-0.012],[-0.032,1.322,-0.007],[-0.014,1.316,-0.002],[0.004,1.310,0.004]],
      [[-0.034,1.292,-0.030],[-0.020,1.295,-0.024],[-0.004,1.300,-0.012],[0.008,1.304,0.000]],
      [[0.066,1.322,-0.016],[0.052,1.320,-0.010],[0.040,1.314,-0.002],[0.030,1.308,0.004]],
      [[0.064,1.290,-0.030],[0.050,1.293,-0.022],[0.038,1.298,-0.010],[0.028,1.304,0.000]]],
  lh:[[0.020,1.305,0.008],[0.030,1.290,0.010],[0.040,1.276,0.020],[0.050,1.260,0.034],[0.052,1.252,0.044],[0.040,1.262,0.044],[0.026,1.282,0.038],[0.015,1.302,0.033],[0.012,1.318,0.030],[0.011,1.338,0.026],[0.012,1.358,0.020],[0.016,1.366,0.004],[0.017,1.360,-0.016],[0.016,1.335,-0.028],[0.015,1.290,-0.034],[0.014,1.230,-0.036],[0.014,1.200,-0.035]]
};
/* Sistema de conducción */
const PC={
  sa:[-0.027,1.336,0.033],av:[0.003,1.291,0.026],bif:[0.020,1.276,0.040],apex:[0.046,1.244,0.054],
  inter:[[-0.027,1.336,0.033],[-0.022,1.318,0.034],[-0.012,1.302,0.030],[0.003,1.291,0.026]],
  bach:[[-0.027,1.336,0.033],[-0.010,1.330,0.024],[0.010,1.322,0.012],[0.030,1.316,0.004]],
  his:[[0.003,1.291,0.026],[0.012,1.284,0.033],[0.020,1.276,0.040]],
  rbb:[[0.020,1.276,0.040],[0.024,1.262,0.050],[0.034,1.250,0.056],[0.046,1.244,0.054]],
  lbb:[[0.020,1.276,0.040],[0.032,1.270,0.036],[0.042,1.256,0.042],[0.046,1.244,0.054]],
  pk:[[[0.046,1.244,0.054],[0.030,1.248,0.068],[0.008,1.258,0.070],[-0.010,1.274,0.062]],
      [[0.046,1.244,0.054],[0.064,1.252,0.040],[0.074,1.270,0.026],[0.074,1.292,0.016]],
      [[0.046,1.244,0.054],[0.058,1.250,0.058],[0.066,1.266,0.056],[0.064,1.288,0.050]],
      [[0.046,1.244,0.054],[0.044,1.252,0.020],[0.050,1.268,0.004],[0.060,1.286,-0.004]]]
};
const PHY_LBL={
  ra:[[-0.034,1.300,0.048],'Aurícula derecha','Right atrium','Átrio direito'],rv:[[0.016,1.256,0.074],'Ventrículo derecho','Right ventricle','Ventrículo direito'],
  la:[[0.034,1.318,-0.020],'Aurícula izquierda','Left atrium','Átrio esquerdo'],lv:[[0.074,1.268,0.040],'Ventrículo izquierdo','Left ventricle','Ventrículo esquerdo'],
  svc:[[-0.016,1.384,0.020],'Vena cava superior','Superior vena cava','Veia cava superior'],ivc:[[-0.014,1.200,0.017],'Vena cava inferior','Inferior vena cava','Veia cava inferior'],
  pt:[[0.040,1.352,0.056],'Tronco pulmonar','Pulmonary trunk','Tronco pulmonar'],ao:[[0.004,1.366,0.030],'Aorta','Aorta','Aorta'],
  pv:[[-0.048,1.326,-0.012],'Venas pulmonares','Pulmonary veins','Veias pulmonares'],
  tri:[[0.000,1.286,0.040],'Válvula tricúspide','Tricuspid valve','Valva tricúspide'],mit:[[0.032,1.286,0.004],'Válvula mitral','Mitral valve','Valva mitral'],
  aov:[[0.010,1.318,0.032],'Válvula aórtica','Aortic valve','Valva aórtica'],pvv:[[0.036,1.320,0.058],'Válvula pulmonar','Pulmonary valve','Valva pulmonar'],
  sa:[PC.sa,'Nódulo sinusal (marcapasos)','Sinoatrial node (pacemaker)','Nó sinoatrial (marca-passo)'],avn:[PC.av,'Nódulo auriculoventricular','Atrioventricular node','Nó atrioventricular'],
  his:[[0.012,1.284,0.033],'Haz de His','Bundle of His','Feixe de His'],rbb:[[0.030,1.252,0.060],'Rama derecha','Right bundle branch','Ramo direito'],
  lbb:[[0.044,1.258,0.038],'Rama izquierda','Left bundle branch','Ramo esquerdo'],pk:[[0.072,1.282,0.022],'Fibras de Purkinje','Purkinje fibres','Fibras de Purkinje'],
  lungR:[[-0.075,1.300,0.000],'Pulmón derecho','Right lung','Pulmão direito'],lungL:[[0.105,1.300,0.000],'Pulmón izquierdo','Left lung','Pulmão esquerdo']
};
const GVRX=/^(Superior vena cava|Inferior vena cava \(thoracic part\)|Pulmonary trunk|Bifurcation of pulmonary trunk|(Left|Right) pulmonary artery|Ascending aorta|Aortic arch|Thoracic aorta|(Right|Left) (superior|inferior) pulmonary vein|Brachiocephalic trunk|(Left|Right) common carotid artery|(Left|Right) subclavian artery|(Left|Right) brachiocephalic vein)$/;
const PHY_STEPS=[
 {id:'anat',es:['El corazón y sus grandes vasos','Cuatro cavidades: dos aurículas que reciben la sangre y dos ventrículos que la impulsan. Las venas cavas traen la sangre pobre en oxígeno del cuerpo; las venas pulmonares, la sangre oxigenada de los pulmones. Del ventrículo derecho sale el tronco pulmonar y del izquierdo la aorta. El corazón late unas 70 veces por minuto y bombea unos 5 litros por minuto.'],
  en:['The heart and great vessels','Four chambers: two atria receive blood and two ventricles pump it. The venae cavae bring oxygen-poor blood from the body; the pulmonary veins bring oxygenated blood from the lungs. The pulmonary trunk leaves the right ventricle and the aorta leaves the left. The heart beats about 70 times a minute and pumps about 5 litres a minute.'],
  pt:['O coração e os grandes vasos','Quatro cavidades: dois átrios que recebem o sangue e dois ventrículos que o impulsionam. As veias cavas trazem o sangue pobre em oxigênio do corpo; as veias pulmonares, o sangue oxigenado dos pulmões. Do ventrículo direito sai o tronco pulmonar e do esquerdo, a aorta. O coração bate cerca de 70 vezes por minuto e bombeia cerca de 5 litros por minuto.']},
 {id:'flow',es:['El recorrido de la sangre','Azul: sangre venosa, pobre en oxígeno. Rojo: sangre arterial, oxigenada. Cavas → aurícula derecha → válvula tricúspide → ventrículo derecho → válvula pulmonar → arterias pulmonares → pulmones. De vuelta: venas pulmonares → aurícula izquierda → válvula mitral → ventrículo izquierdo → válvula aórtica → aorta → todo el cuerpo. Las paredes se vuelven translúcidas para ver el interior de las cavidades.'],
  en:['The path of the blood','Blue: venous, oxygen-poor blood. Red: arterial, oxygenated blood. Venae cavae → right atrium → tricuspid valve → right ventricle → pulmonary valve → pulmonary arteries → lungs. Back again: pulmonary veins → left atrium → mitral valve → left ventricle → aortic valve → aorta → the whole body. The walls turn translucent so you can see inside the chambers.'],
  pt:['O trajeto do sangue','Azul: sangue venoso, pobre em oxigênio. Vermelho: sangue arterial, oxigenado. Cavas → átrio direito → valva tricúspide → ventrículo direito → valva pulmonar → artérias pulmonares → pulmões. De volta: veias pulmonares → átrio esquerdo → valva mitral → ventrículo esquerdo → valva aórtica → aorta → todo o corpo. As paredes ficam translúcidas para mostrar o interior das cavidades.']},
 {id:'valv',es:['Cómo trabajan las válvulas','Vista desde arriba, sin las aurículas. Las válvulas se abren y se cierran por diferencias de presión, sin músculo propio. En la sístole ventricular se cierran la tricúspide y la mitral (primer ruido, «lub») y se abren la aórtica y la pulmonar; al relajarse los ventrículos se cierran la aórtica y la pulmonar (segundo ruido, «dub») y se abren las auriculoventriculares para llenar los ventrículos. Activa «Sonido» para oír los ruidos.'],
  en:['How the valves work','Seen from above, without the atria. Valves open and close because of pressure differences; they have no muscle of their own. In ventricular systole the tricuspid and mitral close (first sound, “lub”) and the aortic and pulmonary open; when the ventricles relax, the aortic and pulmonary close (second sound, “dub”) and the atrioventricular valves open to fill the ventricles. Turn on “Sound” to hear them.'],
  pt:['Como funcionam as valvas','Vista de cima, sem os átrios. As valvas abrem e fecham por diferenças de pressão, sem músculo próprio. Na sístole ventricular fecham a tricúspide e a mitral (primeira bulha, «tum») e abrem a aórtica e a pulmonar; quando os ventrículos relaxam, fecham a aórtica e a pulmonar (segunda bulha, «tá») e abrem as atrioventriculares para encher os ventrículos. Ative «Som» para ouvi-las.']},
 {id:'cond',es:['El sistema eléctrico del corazón','El nódulo sinusal, en la aurícula derecha junto a la vena cava superior, es el marcapasos natural: genera unos 70 impulsos por minuto. El impulso recorre las aurículas (onda P del ECG), se frena en el nódulo auriculoventricular para que los ventrículos se llenen, baja por el haz de His y sus ramas por el tabique y se reparte por las fibras de Purkinje: los ventrículos se activan y se contraen desde la punta hacia arriba (el complejo QRS es su despolarización). La onda T es la recuperación eléctrica.'],
  en:['The electrical system of the heart','The sinoatrial node, in the right atrium next to the superior vena cava, is the natural pacemaker: it fires about 70 impulses a minute. The impulse spreads over the atria (P wave on the ECG), is delayed at the atrioventricular node so the ventricles can fill, runs down the bundle of His and its branches along the septum and spreads through the Purkinje fibres: the ventricles are activated and contract from the apex upwards (the QRS complex is their depolarisation). The T wave is electrical recovery.'],
  pt:['O sistema elétrico do coração','O nó sinoatrial, no átrio direito junto à veia cava superior, é o marca-passo natural: gera cerca de 70 impulsos por minuto. O impulso percorre os átrios (onda P do ECG), é retardado no nó atrioventricular para que os ventrículos se encham, desce pelo feixe de His e seus ramos no septo e se distribui pelas fibras de Purkinje: os ventrículos se ativam e se contraem do ápice para cima (o complexo QRS é sua despolarização). A onda T é a recuperação elétrica.']},
 {id:'lung',es:['Circulación pulmonar e intercambio gaseoso','El ventrículo derecho envía la sangre venosa a los pulmones por las arterias pulmonares (son arterias, pero llevan sangre pobre en oxígeno). En los capilares que rodean los alvéolos el oxígeno pasa del aire a la sangre y el dióxido de carbono sale de la sangre al aire, por difusión a través de una membrana de menos de una milésima de milímetro. La sangre ya oxigenada vuelve por las venas pulmonares a la aurícula izquierda.'],
  en:['Pulmonary circulation and gas exchange','The right ventricle sends venous blood to the lungs through the pulmonary arteries (they are arteries but carry oxygen-poor blood). In the capillaries around the alveoli oxygen moves from the air into the blood and carbon dioxide moves from the blood into the air, by diffusion across a membrane less than a thousandth of a millimetre thick. Oxygenated blood returns through the pulmonary veins to the left atrium.'],
  pt:['Circulação pulmonar e troca gasosa','O ventrículo direito envia o sangue venoso aos pulmões pelas artérias pulmonares (são artérias, mas levam sangue pobre em oxigênio). Nos capilares ao redor dos alvéolos o oxigênio passa do ar para o sangue e o dióxido de carbono sai do sangue para o ar, por difusão através de uma membrana com menos de um milésimo de milímetro. O sangue oxigenado volta pelas veias pulmonares ao átrio esquerdo.']},
 {id:'body',es:['Circulación sistémica y perfusión','Arterias (rojo): llevan la sangre desde el corazón hacia los órganos; tienen paredes gruesas y elásticas y en ellas se palpa el pulso. Venas (azul): devuelven la sangre al corazón, con baja presión y válvulas que impiden el reflujo; los músculos de las piernas las ayudan a bombear. Entre ambas están los capilares, donde la sangre cede oxígeno y nutrientes a las células y recoge dióxido de carbono: eso es la perfusión. Las ondas muestran el sentido del flujo.'],
  en:['Systemic circulation and perfusion','Arteries (red) carry blood from the heart to the organs; their walls are thick and elastic and you can feel the pulse in them. Veins (blue) return blood to the heart at low pressure, with valves that prevent backflow; leg muscles help pump it. Between them are the capillaries, where blood gives oxygen and nutrients to the cells and picks up carbon dioxide: that is perfusion. The waves show the direction of flow.'],
  pt:['Circulação sistêmica e perfusão','Artérias (vermelho) levam o sangue do coração aos órgãos; têm paredes grossas e elásticas e nelas se palpa o pulso. Veias (azul) devolvem o sangue ao coração, com baixa pressão e válvulas que impedem o refluxo; os músculos das pernas ajudam a bombeá-lo. Entre elas estão os capilares, onde o sangue cede oxigênio e nutrientes às células e recolhe dióxido de carbono: isso é a perfusão. As ondas mostram o sentido do fluxo.']},
 {id:'loop',es:['La doble circulación','Dos circuitos en serie que se recorren en algo menos de un minuto. Circulación menor o pulmonar: corazón derecho → pulmones → corazón izquierdo, para oxigenar la sangre. Circulación mayor o sistémica: corazón izquierdo → todo el cuerpo → corazón derecho, para llevar oxígeno a los tejidos. Por eso el ventrículo izquierdo, que vence la presión de todo el cuerpo, tiene la pared unas tres veces más gruesa que el derecho.'],
  en:['The double circulation','Two circuits in series, completed in a little under a minute. Pulmonary (lesser) circulation: right heart → lungs → left heart, to oxygenate the blood. Systemic (greater) circulation: left heart → whole body → right heart, to deliver oxygen to the tissues. That is why the left ventricle, which works against the pressure of the whole body, has a wall about three times thicker than the right.'],
  pt:['A dupla circulação','Dois circuitos em série, percorridos em pouco menos de um minuto. Circulação pulmonar (pequena): coração direito → pulmões → coração esquerdo, para oxigenar o sangue. Circulação sistêmica (grande): coração esquerdo → todo o corpo → coração direito, para levar oxigênio aos tecidos. Por isso o ventrículo esquerdo, que vence a pressão de todo o corpo, tem a parede cerca de três vezes mais grossa que o direito.']}
];
const pTx=st=>{/* v168: recorridos en francés y alemán (content_fr/de, clave = texto en español); si falta, inglés */if(LANG==='fr'||LANG==='de'){const a=TLX(st.es[0]),b=TLX(st.es[1]);if(a!=null&&b!=null)return [a,b];return st.en;}return LEN()?st.en:LANG==='pt'?(st.pt||st.en):st.es;};
/* Partículas de sangre */
const PHY_N=260;
const phyPtsGeo=new THREE.BufferGeometry();
phyPtsGeo.setAttribute('position',new THREE.BufferAttribute(new Float32Array(PHY_N*3),3));
phyPtsGeo.setAttribute('pcol',new THREE.BufferAttribute(new Float32Array(PHY_N*3),3));
phyPtsGeo.setAttribute('palpha',new THREE.BufferAttribute(new Float32Array(PHY_N),1));
const phyPtsMat=new THREE.ShaderMaterial({uniforms:{uScale:{value:600},uSize:{value:0.0034}},transparent:true,depthWrite:false,depthTest:true,
  vertexShader:'attribute vec3 pcol;attribute float palpha;varying vec3 vC;varying float vA;uniform float uScale;uniform float uSize;void main(){vC=pcol;vA=palpha;vec4 mv=modelViewMatrix*vec4(position,1.0);gl_PointSize=max(2.0,uSize*uScale/-mv.z);gl_Position=projectionMatrix*mv;}',
  fragmentShader:'varying vec3 vC;varying float vA;void main(){vec2 d=gl_PointCoord-0.5;float r=length(d)*2.0;if(r>1.0)discard;float core=1.0-smoothstep(0.0,1.0,r);float hi=1.0-smoothstep(0.0,0.45,length(d-vec2(-0.12,-0.12))*2.0);gl_FragColor=vec4(vC*(0.75+0.35*core)+vec3(0.5)*hi*0.6,vA*(0.35+0.65*core));}'});
const phyPts=new THREE.Points(phyPtsGeo,phyPtsMat);phyPts.frustumCulled=false;phyPts.renderOrder=40;
const C_VEN=new THREE.Color(0x3d6cff),C_ART=new THREE.Color(0xff3b3b);
function phyCurve(arr){return new THREE.CatmullRomCurve3(arr.map(PV3),false,'centripetal');}
function phyBuildRoutes(){const R=[];const cat=(...a)=>{const o=[];for(const s of a)for(const p of s){const l=o[o.length-1];if(!l||Math.hypot(l[0]-p[0],l[1]-p[1],l[2]-p[2])>1e-4)o.push(p);}return o;};
  R.push({c:phyCurve(cat(PR.svc,PR.rh,PR.lpa)),k:'v',w:1,pul:true},{c:phyCurve(cat(PR.ivc,PR.rh,PR.rpa)),k:'v',w:1,pul:true},{c:phyCurve(cat(PR.svc,PR.rh,PR.rpa)),k:'v',w:.6,pul:true},{c:phyCurve(cat(PR.ivc,PR.rh,PR.lpa)),k:'v',w:.6,pul:true});
  for(const pv of PR.pv)R.push({c:phyCurve(cat(pv,PR.lh)),k:'a',w:.8,pul:true});
  for(const r of R)r.len=r.c.getLength();return R;}
/* v165: V/Q de West: t = 0 en la base y 1 en el vértice. Perfusión y ventilación por unidad de volumen relativas (West 1962). */
function vqQ(t){return 0.12+1.48*Math.pow(1-t,1.7);}function vqV(t){return 0.55+0.85*(1-t);}function vqAt(t){return vqV(t)/vqQ(t)*0.6/(vqV(0)/vqQ(0));}
function vqCol(r){/* azul (V/Q alto) → violeta (≈1) → rojo (V/Q bajo), en escala logarítmica */const k=Math.min(1,Math.max(0,(Math.log(r)-Math.log(0.6))/(Math.log(3.3)-Math.log(0.6))));
  const a=[224,38,58],b=[150,90,210],c=[56,170,248];const L=(u,v,f)=>u+(v-u)*f;return k<0.5?[L(a[0],b[0],k*2),L(a[1],b[1],k*2),L(a[2],b[2],k*2)]:[L(b[0],c[0],k*2-1),L(b[1],c[1],k*2-1),L(b[2],c[2],k*2-1)];}
/* v167: segmentos broncopulmonares. Cada punto del pulmón pertenece al segmento cuyo bronquio segmentario apunta hacia él desde el hilio del lóbulo (los segmentos son pirámides con el vértice en el hilio). */
const VQSEG=[
 ['R','Superior lobe of right lung',/^Apical segmental bronchus of right lung/,'S1','apical','apical','apical'],
 ['R','Superior lobe of right lung',/^Posterior segmental bronchus of right lung/,'S2','posterior','posterior','posterior'],
 ['R','Superior lobe of right lung',/^Anterior segmental bronchus of right lung/,'S3','anterior','anterior','anterior'],
 ['R','Middle lobe of right lung',/^Lateral segmental bronchus of right lung/,'S4','lateral','lateral','lateral'],
 ['R','Middle lobe of right lung',/^Medial segmental bronchus of right lung/,'S5','medial','medial','medial'],
 ['R','Inferior lobe of right lung',/^Superior segmental bronchus of right lung/,'S6','superior','superior','superior'],
 ['R','Inferior lobe of right lung',/^Medial basal segmental bronchus of right lung/,'S7','basal medial','medial basal','basal medial'],
 ['R','Inferior lobe of right lung',/^Anterior basal segmental bronchus of right lung/,'S8','basal anterior','anterior basal','basal anterior'],
 ['R','Inferior lobe of right lung',/^Lateral basal segmental bronchus of right lung/,'S9','basal lateral','lateral basal','basal lateral'],
 ['R','Inferior lobe of right lung',/^Posterior basal segmental bronchus of right lung/,'S10','basal posterior','posterior basal','basal posterior'],
 ['L','Superior lobe of left lung',/^Apicoposterior segmental bronchus of left lung/,'S1+2','apicoposterior','apicoposterior','apicoposterior'],
 ['L','Superior lobe of left lung',/^Anterior segmental bronchus of left lung/,'S3','anterior','anterior','anterior'],
 ['L','Superior lobe of left lung',/^Superior lingular segmental bronchus of left lung/,'S4','lingular superior','superior lingular','lingular superior'],
 ['L','Superior lobe of left lung',/^Inferior lingular segmental bronchus of left lung/,'S5','lingular inferior','inferior lingular','lingular inferior'],
 ['L','Inferior lobe of left lung',/^Superior segmental bronchus of left lung/,'S6','superior','superior','superior'],
 ['L','Inferior lobe of left lung',/^Anteromedial basal segmental bronchus of left lung/,'S7+8','basal anteromedial','anteromedial basal','basal anteromedial'],
 ['L','Inferior lobe of left lung',/^Lateral basal segmental bronchus of left lung/,'S9','basal lateral','lateral basal','basal lateral'],
 ['L','Inferior lobe of left lung',/^Posterior basal segmental bronchus of left lung/,'S10','basal posterior','posterior basal','basal posterior']];
function vqSegBuild(lobes){if(PHY.SEG&&PHY.SEG.ok)return PHY.SEG;const S=[];const pts=m=>{const p=m.geometry.attributes.position.array,o=[];const st=Math.max(3,Math.floor(p.length/3/400)*3);for(let i=0;i<p.length;i+=st)o.push(new V3(p[i],p[i+1],p[i+2]));return o;};
  for(const r of VQSEG){const br=meshes.find(m=>r[2].test(m.userData.c.en));const lo=lobes.find(m=>m.userData.c.en===r[1]);if(!br||!lo)continue;S.push({side:r[0],lobe:lo,br,code:r[3],es:r[4],en:r[5],pt:r[6],P:pts(br)});}
  for(const sd of ['R','L']){const ss=S.filter(s=>s.side===sd);if(!ss.length)continue;const hil=new V3();let n=0;for(const s of ss)for(const p of s.P){hil.add(p);n++;}hil.multiplyScalar(1/n);
    for(const s of ss){let a=null,b=null,da=1e9,db=-1;for(const p of s.P){const d=p.distanceTo(hil);if(d<da){da=d;a=p;}if(d>db){db=d;b=p;}}s.prox=a.clone();s.dist=b.clone();}}
  const lob=new Map();for(const s of S){if(!lob.has(s.lobe))lob.set(s.lobe,[]);lob.get(s.lobe).push(s);}
  for(const [lo,ss] of lob){const h=new V3();for(const s of ss)h.add(s.prox);h.multiplyScalar(1/ss.length);for(const s of ss){s.h=h;s.dir=s.dist.clone().sub(h).normalize();}
    const P=lo.geometry.attributes.position.array,nv=P.length/3,id=new Int8Array(nv),mg=new Float32Array(nv),q=new V3();
    for(const s of ss){s.c=new V3();s.n=0;}
    for(let i=0;i<nv;i++){q.set(P[3*i],P[3*i+1],P[3*i+2]).sub(h);const L=q.length()||1;let b1=-9,b2=-9,k=0;for(let j=0;j<ss.length;j++){const c=(q.x*ss[j].dir.x+q.y*ss[j].dir.y+q.z*ss[j].dir.z)/L;if(c>b1){b2=b1;b1=c;k=j;}else if(c>b2)b2=c;}
      id[i]=k;mg[i]=ss.length>1?b1-b2:1;const s=ss[k];s.c.x+=P[3*i];s.c.y+=P[3*i+1];s.c.z+=P[3*i+2];s.n++;}
    for(const s of ss)if(s.n)s.c.multiplyScalar(1/s.n);lo.userData.vqSeg={geo:lo.geometry,id,mg,ss};}
  PHY.SEG={ok:S.length>=12,S};return PHY.SEG;}
/* color por segmento: cada segmento toma el V/Q de la altura de su centro; las fronteras se oscurecen un poco */
function vqSegPaint(lobes,tOf){const G=vqSegBuild(lobes);for(const s of G.S)s.t=Math.min(1,Math.max(0,tOf(s.c.x,s.c.y,s.c.z))),s.vq=vqAt(s.t);
  for(const lo of lobes){const D=lo.userData.vqSeg;if(!D)continue;if(D.geo!==lo.geometry){if(PHY.segRe)continue;for(const l of lobes)l.userData.vqSeg=null;PHY.SEG=null;PHY.segRe=1;const r=vqSegPaint(lobes,tOf);PHY.segRe=0;return r;}let i=-1;
    phyTintFn(lo,()=>{i++;const s=D.ss[D.id[i]],c=vqCol(s.vq),e=D.mg[i]<0.05?0.3:D.mg[i]<0.1?0.68:1;return [c[0]*e,c[1]*e,c[2]*e];},0.94);}
  return G;}
function phyTintFn(m,fn,w){const t=m.geometry.attributes.vtint,P=m.geometry.attributes.position;if(!t||!P)return;PHY.tinted=PHY.tinted||[];if(!PHY.tinted.find(x=>x.m===m))PHY.tinted.push({m,a:t.array.slice(),hex:'#ffffff',w,geo:m.geometry});
  const a=t.array,pa=P.array,aw=Math.round(w*255);for(let i=0,j=0;i<a.length;i+=4,j+=3){const c=fn(pa[j],pa[j+1],pa[j+2]);a[i]=c[0];a[i+1]=c[1];a[i+2]=c[2];a[i+3]=aw;}t.needsUpdate=true;}
function phyDrawVQ(t){const S=phyInsetSize();if(!S)return;const {g,w,h}=S;g.clearRect(0,0,w,h);g.fillStyle='rgba(12,18,30,0.94)';g.fillRect(0,0,w,h);
  const x0=34,x1=w-10,yT=44,yB=h-22,X=u=>x0+(x1-x0)*u;g.strokeStyle='rgba(255,255,255,0.18)';g.beginPath();g.moveTo(x0,yT);g.lineTo(x0,yB);g.lineTo(x1,yB);g.stroke();
  const line=(f,mx,col,lw)=>{g.strokeStyle=col;g.lineWidth=lw;g.beginPath();for(let i=0;i<=40;i++){const u=i/40,tt=1-u,y=yB-(yB-yT)*Math.min(1,f(tt)/mx);i?g.lineTo(X(u),y):g.moveTo(X(u),y);}g.stroke();g.lineWidth=1;};
  line(vqQ,1.7,'#f05a6e',2);line(vqV,1.7,'#5ab4f0',2);line(vqAt,3.4,'rgba(240,240,255,0.9)',1.6);
  if(PHY.vqSegOn&&PHY.SEG){/* v167: un punto por segmento sobre la curva de V/Q */for(const sg of PHY.SEG.S){if(sg.vq==null)continue;const c=vqCol(sg.vq),x=X(1-sg.t),y=yB-(yB-yT)*Math.min(1,sg.vq/3.4);g.fillStyle=`rgb(${c[0]|0},${c[1]|0},${c[2]|0})`;g.strokeStyle='rgba(255,255,255,0.85)';g.beginPath();g.arc(x,y,3.4,0,7);g.fill();g.stroke();}}
  synTxt(g,PHY_TXT('Flujo de sangre (Q)','Blood flow (Q)','Fluxo de sangue (Q)'),10,13,'#f05a6e','700 10px system-ui');
  synTxt(g,PHY_TXT('Ventilación (V)','Ventilation (V)','Ventilação (V)'),10,25,'#5ab4f0','700 10px system-ui');
  synTxt(g,PHY_TXT('Cociente V/Q','V/Q ratio','Relação V/Q'),10,37,'rgba(240,240,255,0.9)','700 10px system-ui');
  synTxt(g,PHY.vqSup?PHY_TXT('delante','front','frente'):PHY_TXT('vértice','apex','ápice'),x0,h-6,'rgba(220,230,255,0.7)','500 9.5px system-ui');g.textAlign='right';synTxt(g,PHY.vqSup?PHY_TXT('detrás','back','trás'):PHY_TXT('base','base','base'),x1,h-6,'rgba(220,230,255,0.7)','500 9.5px system-ui');g.textAlign='left';
  const k=0.5+0.5*Math.sin(t*1.2),xm=X(k);g.strokeStyle='rgba(255,255,255,0.25)';g.setLineDash([3,3]);g.beginPath();g.moveTo(xm,yT);g.lineTo(xm,yB);g.stroke();g.setLineDash([]);
  synTxt(g,'V/Q ≈ '+vqAt(1-k).toFixed(1).replace('.',LANG==='en'?'.':','),Math.min(xm+4,x1-60),yB-6,'#fff','700 10px system-ui');}
/* v164: rutas de sangre por cada arteria y vena segmentaria (del hilio a la periferia y vuelta a la aurícula izquierda) */
function phyPulmRoutes(){const R=[];const cat=(...a)=>{const o=[];for(const s of a)for(const p of s){const l=o[o.length-1];if(!l||Math.hypot(l[0]-p[0],l[1]-p[1],l[2]-p[2])>1e-4)o.push(p);}return o;};
  const ends=(m,H)=>{const a=m.geometry.attributes.position.array;let n=-1,dn=1e9,f=-1,df=-1,cx=0,cy=0,cz=0,c=0;for(let k=0;k<a.length;k+=3){const d=(a[k]-H[0])**2+(a[k+1]-H[1])**2+(a[k+2]-H[2])**2;if(d<dn){dn=d;n=k;}if(d>df){df=d;f=k;}cx+=a[k];cy+=a[k+1];cz+=a[k+2];c++;}
    const N=[a[n],a[n+1],a[n+2]],F=[a[f],a[f+1],a[f+2]],C=[cx/c,cy/c,cz/c];return [N,[(N[0]+F[0])/2*0.5+C[0]*0.5,(N[1]+F[1])/2*0.5+C[1]*0.5,(N[2]+F[2])/2*0.5+C[2]*0.5],F];};
  try{const art=meshes.filter(m=>/(segmental|lobar) artery of (right|left) lung|lingular artery of left lung/.test(m.userData.c.en)),ven=meshes.filter(m=>/vein of (right|left) lung|^Lingular vein of left lung$/.test(m.userData.c.en));
    for(const m of art){const c=centerOf([m]),L=c.x>0,pth=L?PR.lpa:PR.rpa,H=pth[pth.length-1];const [N,M,F]=ends(m,H);R.push({c:phyCurve(cat(PR.svc,PR.rh,pth,[N,M,F])),k:'v',w:.45});}
    for(const m of ven){const c=centerOf([m]);let best=PR.pv[0],bd=1e9;for(const q of PR.pv){const d=Math.hypot(q[0][0]-c.x,q[0][1]-c.y,q[0][2]-c.z);if(d<bd){bd=d;best=q;}}const [N,M,F]=ends(m,best[0]);R.push({c:phyCurve(cat([F,M,N],best,PR.lh)),k:'a',w:.45});}
  }catch(e){console.warn('rutas pulmonares',e);}
  for(const r of R)r.len=r.c.getLength();return R;}
/* v164: acino pulmonar 3D real (micro/acino.html): alvéolos con tabiques compartidos, red de capilares con flujo de eritrocitos,
   intercambio de O2/CO2, neumocitos y macrófago. Se muestra encima del escenario en los pasos de los alvéolos. */
function acinoShow(v){let f=document.getElementById('acinoFrame');const st=document.getElementById('stage');if(!st)return;
  if(!f){f=document.createElement('div');f.id='acinoFrame';f.innerHTML='<iframe title="Acino pulmonar 3D" allow="fullscreen"></iframe><button class="btn acx" type="button"></button>';st.appendChild(f);
    f.querySelector('.acx').onclick=()=>{if(PHY.on){f.classList.toggle('min');acinoLbl();}else f.hidden=true;};}
  const ifr=f.querySelector('iframe'),src='micro/acino.html?embed=1&lang='+LANG+'&v='+v;
  if(!ifr.dataset.src){ifr.src=src;ifr.dataset.src=src;}else{try{ifr.contentWindow.postMessage({acino:'view',v},'*');ifr.contentWindow.postMessage({acino:'lang',lang:LANG},'*');}catch(e){}}
  f.hidden=false;f.classList.remove('min');acinoLbl();}
/* v170: embriología (micro/embrion.html): seis embriones de los estadios Carnegie 12 a 23 sobre el escenario */
function embrionShow(){let f=document.getElementById('embFrame');const st=document.getElementById('stage');if(!st)return;
  if(!f){f=document.createElement('div');f.id='embFrame';f.innerHTML='<iframe title="Embrión humano 3D" allow="fullscreen"></iframe><button class="btn acx" type="button"></button>';st.appendChild(f);
    f.querySelector('.acx').onclick=()=>{f.hidden=true;};}
  const ifr=f.querySelector('iframe');
  if(!ifr.dataset.src){ifr.src='micro/embrion.html?embed=1&lang='+LANG;ifr.dataset.src='1';}else{try{ifr.contentWindow.postMessage({embrion:'lang',lang:LANG},'*');}catch(e){}}
  f.querySelector('.acx').textContent=TL('Cerrar embriología','Close embryology','Fechar embriologia');f.hidden=false;}
function embLinkTxt(){const b=document.querySelector('.emblink');if(b)b.innerHTML=`🧬 ${esc(TL('Embriología 3D','3D embryology','Embriologia 3D'))}<span>${esc(TL('semanas 4 a 8','weeks 4 to 8','semanas 4 a 8'))} →</span>`;}
function acinoLbl(){const f=document.getElementById('acinoFrame');if(!f)return;f.querySelector('.acx').textContent=!PHY.on?TL('Cerrar acino','Close acinus'):f.classList.contains('min')?TL('Ver el acino 3D','Show the 3D acinus','Ver o ácino 3D'):TL('Ver el pulmón','Show the lung','Ver o pulmão');}
function acinoHide(){const f=document.getElementById('acinoFrame');if(f)f.hidden=true;}
/* Tubos de los recorridos y del sistema de conducción */
function phyTube(arr,col,r,op,depth){const c=phyCurve(arr);const m=new THREE.Mesh(new THREE.TubeGeometry(c,Math.max(12,arr.length*10),r,8,false),new THREE.MeshBasicMaterial({color:col,transparent:true,opacity:op,depthTest:depth!==false,depthWrite:false}));m.renderOrder=35;m.userData.curve=c;return m;}
function phyGlow(col,size){const cv2=document.createElement('canvas');cv2.width=cv2.height=64;const g=cv2.getContext('2d');const gr=g.createRadialGradient(32,32,0,32,32,32);gr.addColorStop(0,'rgba(255,255,255,1)');gr.addColorStop(0.25,col);gr.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=gr;g.fillRect(0,0,64,64);
  const s=new THREE.Sprite(new THREE.SpriteMaterial({map:new THREE.CanvasTexture(cv2),transparent:true,depthTest:false,depthWrite:false,blending:THREE.AdditiveBlending}));s.scale.setScalar(size);s.renderOrder=45;return s;}
function phyBuildCond(){const out=[];const add=(arr,t0,t1)=>{const tb=phyTube(arr,0xffd400,0.00065,0.8,false);PHY.grp.add(tb);const sp=phyGlow('rgba(255,220,90,0.9)',0.012);PHY.grp.add(sp);out.push({tb,sp,t0,t1});};
  add(PC.inter,0.00,0.07);add(PC.bach,0.00,0.06);add(PC.his,0.07,0.13);add(PC.rbb,0.13,0.155);add(PC.lbb,0.13,0.15);for(const p of PC.pk)add(p,0.155,0.18);
  const sa=phyGlow('rgba(255,210,80,1)',0.02);sa.position.copy(PV3(PC.sa));PHY.grp.add(sa);const av=phyGlow('rgba(255,210,80,1)',0.016);av.position.copy(PV3(PC.av));PHY.grp.add(av);
  out.sa=sa;out.av=av;return out;}
/* Ciclo cardiaco: fases (fracción del ciclo) */
const phyAtr=ph=>ph>=0.05&&ph<0.17?Math.sin(Math.PI*(ph-0.05)/0.12):0;
const phyVen=ph=>ph>=0.17&&ph<0.47?Math.sin(Math.PI*(ph-0.17)/0.30):0;
const phyAVclosed=ph=>ph>=0.165&&ph<0.49;
const phySLopen=ph=>ph>=0.20&&ph<0.465;
function phyECG(ph){const g=(x,m,w)=>Math.exp(-((x-m)*(x-m))/(2*w*w));return 0.14*g(ph,0.04,0.018)-0.08*g(ph,0.135,0.006)+1.0*g(ph,0.15,0.007)-0.22*g(ph,0.165,0.007)+0.28*g(ph,0.38,0.035);}
function phyHeartPose(ph){const a=phyAtr(ph),v=phyVen(ph),close=phyAVclosed(ph)?1:0,open=phySLopen(ph)?1:0;
  if(!PHY.HF&&PHY.ms.length){const K=k=>PHY.ms.filter(o=>o.k===k).map(o=>o.m);PHY.HF=hfBuild(K('atr'),K('ven'),K('av'),[...K('sl'),...(PHY.gv||[])]);}hfPose(PHY.HF,a,v);
  for(const o of PHY.ms){const m=o.m;
    if(o.k==='atr'||o.k==='ven'){}
    else if(o.k==='av'){const s=1-0.12*close;_v.copy(PHY.dAV).multiplyScalar(0.004*close);xf(m,o.c,s,s,s,_v);}
    else if(o.k==='sl'){const s=1+0.14*open;_v.set(0,0.003*open,0);xf(m,o.c,s,s,s,_v);}
    else if(o.k==='lung'){}}}
/* Sonidos cardiacos sintetizados */
function phyThump(f,dur,vol){try{if(!PHY.ac)PHY.ac=new (window.AudioContext||window.webkitAudioContext)();const ac=PHY.ac,t=ac.currentTime;const o=ac.createOscillator(),g=ac.createGain();o.type='sine';o.frequency.setValueAtTime(f*1.6,t);o.frequency.exponentialRampToValueAtTime(f,t+dur*0.6);
  g.gain.setValueAtTime(0.0001,t);g.gain.exponentialRampToValueAtTime(vol,t+0.012);g.gain.exponentialRampToValueAtTime(0.0001,t+dur);o.connect(g).connect(ac.destination);o.start(t);o.stop(t+dur+0.02);}catch(e){}}
/* Inserto 2D (ECG, alvéolo, capilar, circuito) */
const phyCv=()=>$('#phyInset');
function phyInsetSize(){const c=phyCv();if(!c)return null;const r=c.getBoundingClientRect(),d=Math.min(2,window.devicePixelRatio||1);const W=Math.round(r.width*d),H=Math.round(r.height*d);if(c.width!==W||c.height!==H){c.width=W;c.height=H;}const g=c.getContext('2d');g.setTransform(d,0,0,d,0,0);return {g,w:r.width,h:r.height};}
const PHY_TXT=(es,en,pt)=>TL(es,en,pt);
function phyDrawECG(ph,tot){const S=phyInsetSize();if(!S)return;const {g,w,h}=S;g.clearRect(0,0,w,h);
  g.fillStyle='rgba(8,20,16,0.92)';g.fillRect(0,0,w,h);g.strokeStyle='rgba(80,200,140,0.12)';g.lineWidth=1;for(let x=0;x<w;x+=12){g.beginPath();g.moveTo(x,22);g.lineTo(x,h-6);g.stroke();}for(let y=22;y<h-6;y+=12){g.beginPath();g.moveTo(0,y);g.lineTo(w,y);g.stroke();}
  const span=2.4,base=h*0.68,amp=h*0.42;g.strokeStyle='#5dffa8';g.lineWidth=2;g.shadowColor='#5dffa8';g.shadowBlur=6;g.beginPath();
  for(let x=0;x<=w;x+=1.5){const cyc=tot-span*(1-x/w);const p=((cyc%1)+1)%1;const y=base-phyECG(p)*amp;x?g.lineTo(x,y):g.moveTo(x,y);}g.stroke();g.shadowBlur=0;
  g.fillStyle='#5dffa8';g.beginPath();g.arc(w-2,base-phyECG(ph)*amp,3.5,0,7);g.fill();
  g.font='600 11px system-ui,sans-serif';g.fillStyle='rgba(220,255,235,0.92)';g.fillText(PHY_TXT('ECG · 70 lpm','ECG · 70 bpm','ECG · 70 bpm'),10,15);
  const ev=ph<0.09?PHY_TXT('Onda P: despolarización auricular','P wave: atrial depolarisation','Onda P: despolarização atrial'):ph<0.13?PHY_TXT('Pausa en el nódulo AV','Pause at the AV node','Pausa no nó AV'):ph<0.19?PHY_TXT('QRS: despolarización ventricular','QRS: ventricular depolarisation','QRS: despolarização ventricular'):ph<0.32?PHY_TXT('Segmento ST: ventrículos contraídos','ST segment: ventricles contracted','Segmento ST: ventrículos contraídos'):ph<0.46?PHY_TXT('Onda T: repolarización ventricular','T wave: ventricular repolarisation','Onda T: repolarização ventricular'):PHY_TXT('Diástole: reposo eléctrico','Diastole: electrical rest','Diástole: repouso elétrico');
  if(w<250){g.font='600 10px system-ui,sans-serif';g.fillText(ev,10,h-8);}else{g.textAlign='right';g.fillText(ev,w-10,15);g.textAlign='left';}}
function phyDrawGas(t){const S=phyInsetSize();if(!S)return;const {g,w,h}=S;g.clearRect(0,0,w,h);
  const bg=g.createLinearGradient(0,0,0,h);bg.addColorStop(0,'rgba(14,22,36,0.94)');bg.addColorStop(1,'rgba(10,14,24,0.94)');g.fillStyle=bg;g.fillRect(0,0,w,h);
  const ax=w*0.5,ay=h*0.42,ar=Math.min(w,h)*0.27*(1+0.05*Math.sin(t*2*Math.PI/5));
  const ag=g.createRadialGradient(ax,ay-ar*0.3,ar*0.2,ax,ay,ar);ag.addColorStop(0,'rgba(190,225,255,0.35)');ag.addColorStop(1,'rgba(120,170,230,0.18)');g.fillStyle=ag;g.beginPath();g.arc(ax,ay,ar,0,7);g.fill();g.strokeStyle='rgba(170,210,255,0.8)';g.lineWidth=1.5;g.stroke();
  const cy=ay+ar+h*0.1,ch=h*0.13;const cg=g.createLinearGradient(0,0,w,0);cg.addColorStop(0,'rgba(70,100,255,0.55)');cg.addColorStop(0.5,'rgba(170,70,170,0.45)');cg.addColorStop(1,'rgba(255,60,60,0.6)');g.fillStyle=cg;
  g.beginPath();g.roundRect?g.roundRect(8,cy-ch/2,w-16,ch,ch/2):g.rect(8,cy-ch/2,w-16,ch);g.fill();
  for(let i=0;i<9;i++){const x=((t*42+i*(w/9))%(w-24))+12;const k=Math.min(1,Math.max(0,(x-w*0.3)/(w*0.4)));g.fillStyle=`rgb(${Math.round(70+185*k)},${Math.round(90-40*k)},${Math.round(230-170*k)})`;g.beginPath();g.ellipse(x,cy,9,ch*0.34,0,0,7);g.fill();}
  g.font='600 10px system-ui,sans-serif';
  for(let i=0;i<6;i++){const u=((t*0.55+i/6)%1);const x=ax-ar*0.5+i*ar*0.2;const y=ay+ar*0.2+u*(cy-ay-ar*0.2);g.fillStyle=`rgba(255,120,120,${1-u*0.6})`;g.fillText('O₂',x,y);}
  for(let i=0;i<4;i++){const u=((t*0.45+i/4)%1);const x=ax+ar*0.15+i*ar*0.18;const y=cy-6-u*(cy-ay-ar*0.1);g.fillStyle=`rgba(200,200,215,${1-u*0.6})`;g.fillText('CO₂',x,y);}
  g.font='600 11px system-ui,sans-serif';g.fillStyle='rgba(225,236,255,0.95)';g.fillText(PHY_TXT('Alvéolo (aire)','Alveolus (air)','Alvéolo (ar)'),10,16);g.fillText(PHY_TXT('Capilar pulmonar','Pulmonary capillary','Capilar pulmonar'),10,h-8);
  if(w>=250){g.textAlign='right';g.fillText(PHY_TXT('venosa → arterial','venous → arterial','venoso → arterial'),w-10,h-8);g.textAlign='left';}}
function phyDrawPerf(t){const S=phyInsetSize();if(!S)return;const {g,w,h}=S;g.clearRect(0,0,w,h);g.fillStyle='rgba(22,14,16,0.94)';g.fillRect(0,0,w,h);
  for(let i=0;i<6;i++){const x=18+i*(w-36)/5,y=i%2?h*0.22:h*0.78;g.fillStyle='rgba(240,190,170,0.18)';g.strokeStyle='rgba(240,190,170,0.5)';g.beginPath();g.ellipse(x,y,w*0.07,h*0.12,0,0,7);g.fill();g.stroke();g.fillStyle='rgba(240,190,170,0.6)';g.beginPath();g.arc(x,y,3,0,7);g.fill();}
  const cy=h*0.5,ch=h*0.17;const cg=g.createLinearGradient(0,0,w,0);cg.addColorStop(0,'rgba(255,60,60,0.65)');cg.addColorStop(0.5,'rgba(170,70,170,0.45)');cg.addColorStop(1,'rgba(70,100,255,0.6)');g.fillStyle=cg;g.beginPath();g.roundRect?g.roundRect(4,cy-ch/2,w-8,ch,ch/2):g.rect(4,cy-ch/2,w-8,ch);g.fill();
  for(let i=0;i<9;i++){const x=((t*40+i*(w/9))%(w-20))+10;const k=Math.min(1,Math.max(0,(x-w*0.25)/(w*0.5)));g.fillStyle=`rgb(${Math.round(255-185*k)},${Math.round(50+40*k)},${Math.round(60+170*k)})`;g.beginPath();g.ellipse(x,cy,9,ch*0.32,0,0,7);g.fill();}
  g.font='600 10px system-ui,sans-serif';for(let i=0;i<5;i++){const u=((t*0.5+i/5)%1);const x=w*0.2+i*w*0.13;const up=i%2;const y=up?cy-ch/2-u*h*0.18:cy+ch/2+u*h*0.18+8;g.fillStyle=`rgba(255,130,130,${1-u*0.7})`;g.fillText('O₂',x,y);}
  for(let i=0;i<3;i++){const u=((t*0.4+i/3)%1);const x=w*0.32+i*w*0.18;const y=(i%2?h*0.25:h*0.75)+(i%2?1:-1)*u*(h*0.2);g.fillStyle=`rgba(205,205,220,${0.4+0.6*u})`;g.fillText('CO₂',x,y);}
  g.font='600 11px system-ui,sans-serif';g.fillStyle='rgba(255,236,236,0.95)';g.fillText(PHY_TXT('Arteriola','Arteriole','Arteríola'),8,14);g.textAlign='right';g.fillText(PHY_TXT('Vénula','Venule','Vênula'),w-8,14);g.textAlign='center';g.fillText(PHY_TXT('Capilar · células del tejido','Capillary · tissue cells','Capilar · células do tecido'),w/2,h-6);g.textAlign='left';}
function phyDrawLoop(t){const S=phyInsetSize();if(!S)return;const {g,w,h}=S;g.clearRect(0,0,w,h);g.fillStyle='rgba(12,14,20,0.94)';g.fillRect(0,0,w,h);
  const cx=w/2,top=h*0.17,bot=h*0.83,hx=w*0.12,hy=h*0.13;
  const loop=(y0,y1,colL,colR,dir)=>{const lx=w*0.18,rx=w*0.82;g.lineWidth=6;g.lineCap='round';
    g.strokeStyle=colL;g.beginPath();g.moveTo(cx-hx,y0);g.lineTo(lx,y0);g.lineTo(lx,y1);g.lineTo(cx-hx*0.6,y1);g.stroke();
    g.strokeStyle=colR;g.beginPath();g.moveTo(cx+hx,y0);g.lineTo(rx,y0);g.lineTo(rx,y1);g.lineTo(cx+hx*0.6,y1);g.stroke();};
  const B='#4170ff',R='#ff4545';
  g.fillStyle='rgba(120,200,255,0.18)';g.strokeStyle='rgba(150,210,255,0.6)';g.lineWidth=1.5;g.beginPath();g.ellipse(cx,top,w*0.16,h*0.08,0,0,7);g.fill();g.stroke();
  g.fillStyle='rgba(255,170,150,0.15)';g.strokeStyle='rgba(255,180,160,0.6)';g.beginPath();g.ellipse(cx,bot,w*0.2,h*0.08,0,0,7);g.fill();g.stroke();
  /* pulmonar: lado derecho del corazón (izq. del dibujo) azul subiendo; vuelta roja por la derecha */
  g.lineWidth=6;g.lineCap='round';g.strokeStyle=B;g.beginPath();g.moveTo(cx-hx*0.5,h*0.42);g.lineTo(w*0.2,h*0.42);g.lineTo(w*0.2,top);g.lineTo(cx-w*0.16,top);g.stroke();
  g.strokeStyle=R;g.beginPath();g.moveTo(cx+w*0.16,top);g.lineTo(w*0.8,top);g.lineTo(w*0.8,h*0.42);g.lineTo(cx+hx*0.5,h*0.42);g.stroke();
  g.strokeStyle=R;g.beginPath();g.moveTo(cx+hx*0.5,h*0.58);g.lineTo(w*0.8,h*0.58);g.lineTo(w*0.8,bot);g.lineTo(cx+w*0.2,bot);g.stroke();
  g.strokeStyle=B;g.beginPath();g.moveTo(cx-w*0.2,bot);g.lineTo(w*0.2,bot);g.lineTo(w*0.2,h*0.58);g.lineTo(cx-hx*0.5,h*0.58);g.stroke();
  /* corazón */
  g.fillStyle='#2a1518';g.strokeStyle='rgba(255,140,140,0.7)';g.lineWidth=1.5;g.beginPath();g.roundRect?g.roundRect(cx-hx,h*0.5-hy,hx*2,hy*2,8):g.rect(cx-hx,h*0.5-hy,hx*2,hy*2);g.fill();g.stroke();
  g.strokeStyle='rgba(255,140,140,0.5)';g.beginPath();g.moveTo(cx,h*0.5-hy);g.lineTo(cx,h*0.5+hy);g.moveTo(cx-hx,h*0.5);g.lineTo(cx+hx,h*0.5);g.stroke();
  g.font='600 9px system-ui,sans-serif';g.textAlign='center';g.fillStyle='#9fb6ff';g.fillText(PHY_TXT('AD','RA','AD'),cx-hx/2,h*0.5-hy/3);g.fillText(PHY_TXT('VD','RV','VD'),cx-hx/2,h*0.5+hy/1.6);g.fillStyle='#ffaaaa';g.fillText(PHY_TXT('AI','LA','AE'),cx+hx/2,h*0.5-hy/3);g.fillText(PHY_TXT('VI','LV','VE'),cx+hx/2,h*0.5+hy/1.6);
  /* puntos moviéndose */
  const path=[[cx-hx*0.5,h*0.42,B],[w*0.2,h*0.42,B],[w*0.2,top,B],[cx-w*0.16,top,B],[cx+w*0.16,top,R],[w*0.8,top,R],[w*0.8,h*0.42,R],[cx+hx*0.5,h*0.42,R],[cx+hx*0.5,h*0.58,R],[w*0.8,h*0.58,R],[w*0.8,bot,R],[cx+w*0.2,bot,R],[cx-w*0.2,bot,B],[w*0.2,bot,B],[w*0.2,h*0.58,B],[cx-hx*0.5,h*0.58,B]];
  const segL=[];let L=0;for(let i=0;i<path.length;i++){const a=path[i],b=path[(i+1)%path.length];const l=Math.hypot(b[0]-a[0],b[1]-a[1]);segL.push(l);L+=l;}
  for(let k=0;k<26;k++){let d=((t*60+k*L/26)%L);let i=0;while(d>segL[i]){d-=segL[i];i=(i+1)%path.length;}const a=path[i],b=path[(i+1)%path.length],u=d/segL[i];
    const inLung=i===3,inBody=i===11;g.fillStyle=inLung?(u<0.5?B:R):inBody?(u<0.5?R:B):a[2];g.beginPath();g.arc(a[0]+(b[0]-a[0])*u,a[1]+(b[1]-a[1])*u,3.2,0,7);g.fill();}
  g.font='600 11px system-ui,sans-serif';g.fillStyle='rgba(225,240,255,0.95)';g.fillText(PHY_TXT('Pulmones · circulación menor','Lungs · pulmonary circuit','Pulmões · pequena circulação'),cx,top+4);
  g.fillStyle='rgba(255,230,225,0.95)';g.fillText(PHY_TXT('Cuerpo · circulación mayor','Body · systemic circuit','Corpo · grande circulação'),cx,bot+4);g.textAlign='left';
  g.font='600 9.5px system-ui,sans-serif';g.fillStyle='#9fb6ff';g.fillText(PHY_TXT('Arteria pulmonar','Pulmonary artery','Artéria pulmonar'),w*0.2+6,h*0.3);g.fillText(PHY_TXT('Venas cavas','Venae cavae','Veias cavas'),w*0.2+6,h*0.72);
  g.textAlign='right';g.fillStyle='#ffaaaa';g.fillText(PHY_TXT('Venas pulmonares','Pulmonary veins','Veias pulmonares'),w*0.8-6,h*0.3);g.fillText(PHY_TXT('Aorta','Aorta','Aorta'),w*0.8-6,h*0.72);g.textAlign='left';}
