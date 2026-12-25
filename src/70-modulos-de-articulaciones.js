/* ◆ módulos de articulaciones */
/* ───── v172 · Módulos de articulaciones (data/artic.json): tipo, huesos, ligamentos, músculos por capas, movimiento, corte, repaso y tráiler.
   El movimiento es el del simulador (curJ, curM y angle): aquí no hay otra biomecánica. Todo lo que se cambia se guarda en AM.saved y se
   devuelve al salir. Textos en 5 idiomas en el orden [es, en, pt, fr, de] (A5). ───── */
const AM={on:false,mods:null,mod:null,sec:'tipo',layer:0,xr:false,grp:0,art:0,key:'',play:false,slow:false,t:0,k:0,sep:false,cut:0,cutD:0,piv:null,hl:[],pins:[],seps:[],saved:null,tr:null,rec:null,ans:{},vox:false,seq:0,pz:{k:0,g:0,fam:-1,sel:null,solo:false,lm:null,off:new Map(),pm:new Map()}};
const A5=a=>Array.isArray(a)?(a[{es:0,en:1,pt:2,fr:3,de:4}[LANG]||0]||(LANG==='es'?'':a[1])||a[0]):'';
const AM_UP=['hombro','codo','muneca','dedos','pulgar'],AM_ORD=[...AM_UP,'cadera','rodilla','tobillo','dedospie','cervical','torax','lumbar','pelvis','atm'];
/* v173: módulos centrales: [centro fijo del encuadre (la ATM usa su articulación), huesos que se ven, separación de los huesos por eje] */
const AM_CEN={cervical:[[0,1.52,-0.012],/^(Atlas|Axis) \(|^Vertebra (C\d|T[12])$|^Hyoid bone$/,[0,.55,0]],torax:[[0,1.27,-0.01],/^Vertebra (C7|T\d+|L1)$| rib$|sternum$|^Xiphoid process$|^Manubrium/,[0,.35,0]],
 lumbar:[[0,1.045,-0.03],/^Vertebra (T1[12]|L\d)$|^Sacrum$|^Coccyx|^Hip bone$/,[0,.5,0]],pelvis:[[0,.925,-0.03],/^Vertebra L[45]$|^Sacrum$|^Coccyx|^Hip bone$|^Femur$/,[.35,0,0]],atm:[null,null,[0,0,0]]};
/* huesos donde se insertan los músculos de cada módulo central: se añaden a partir de la capa de músculos (no en los cortes), para que ninguno acabe en el aire */
const AM_CENX={cervical:/^(Clavicle|Scapula|Manubrium of sternum)$|^Vertebra T[3-6]$|^(Costal cartilage of f|F)irst rib$|^(Costal cartilage of s|S)econd rib$/,torax:/^(Clavicle|Scapula|Humerus|Hip bone|Sacrum|Coccyx)$|^Vertebra [CL]\d$|^(Atlas|Axis) \(|^Hyoid bone$/,
 lumbar:/^(Femur|Scapula)$|^Vertebra T\d+$| rib$|sternum$|^Xiphoid process$/,pelvis:/^(Tibia|Fibula|Patella)$|^Vertebra (T\d+|L\d)$| rib$|sternum$|^Xiphoid process$/,atm:/^(Clavicle|Scapula|Manubrium of sternum)$|^Vertebra (C\d|T1)$/};
/* centros de los cortes, medidos en las mallas: pivote cervical (altura de C5-C6), cuerpo de T7, L3 (rig), media de las sacroilíacas y ATM (su articulación) */
/* huesos de la cabeza por nombre: la región de algunos (mandíbula, maxilar, dientes) es «Cuello» en extras.json */
const AM_CRA=/^(Frontal|Parietal|Occipital|Temporal|Sphenoid|Ethmoid|Nasal|Lacrimal|Zygomatic|Palatine|Inferior nasal concha) bone$|^(Maxilla|Mandible|Vomer)$|^(Upper|Lower) .*(incisor|canine|premolar|molar)/;
const AM_CENC={cervical:[0,1.4715,-0.0268],torax:[0,1.2955,-0.05],lumbar:[0,1.0451,-0.0298],pelvis:[0,0.9308,-0.0378]};
const amCen=()=>!!(AM.mod&&AM.mod.central),amOwn=c=>amCen()||!c.side||c.side===amSide();
/* en los movimientos hacia un lado, cada músculo trabaja en el suyo: «ipsi» o «contra» respecto a la dirección (romSide) */
const amLado=(M,c)=>!M||!M.lados||!M.lados[c.en]||!c.side||(M.lados[c.en]==='ipsi')===(c.side===amSide());
/* articulación de referencia, media altura del encuadre (m) y piezas que se apartan al separar las superficies */
const AM_V={hombro:['shoulder',.17,/^(hum|uln|rad|hand)_/],codo:['elbow',.13,/^(uln|rad|hand)_/],muneca:['wrist',.085,/^hand_/],dedos:['mcp3',.085,/phalanx of (second|third|fourth|fifth) finger of hand$/],pulgar:['cmc',.07,/^First metacarpal bone$|phalanx of first finger of hand$/],
 cadera:['hip',.17,/^(fem|pat|leg|foot)_/],rodilla:['knee',.14,/^(leg|foot)_/],tobillo:['ankle',.1,/^foot_/],dedospie:['mtp1',.075,/phalanx of \w+ finger of foot$/],cervical:['cervical',.13,/^$/],torax:['thor',.22,/^$/],lumbar:['lumb',.15,/^$/],pelvis:['lumb',.16,/^$/],atm:['tmj',.085,/^$/]};
const AM_SEC=[['tipo',['Tipo','Type','Tipo','Type','Typ']],['pz',['Piezas','Parts','','','']],['huesos',['Huesos','Bones','Ossos','Os','Knochen']],['lig',['Ligamentos','Ligaments','Ligamentos','Ligaments','Bänder']],['mus',['Músculos','Muscles','Músculos','Muscles','Muskeln']],['mov',['Movimiento','Movement','Movimento','Mouvement','Bewegung']],['corte',['Corte','Section','Corte','Coupe','Schnitt']],['rep',['Repaso','Review','Revisão','Révision','Wiederholung']],['ex',['Explicación','Explained','','','']]];
const AM_LAY=[['Hueso','Bone','Osso','Os','Knochen'],['Ligamentos','Ligaments','Ligamentos','Ligaments','Bänder'],['Profundos','Deep','Profundos','Profonds','Tief'],['Superficiales','Superficial','Superficiais','Superficiels','Oberflächlich'],['Piel','Skin','Pele','Peau','Haut']];
/* v173 (tercera auditoría): la vista «Piezas» solo se enseña en los módulos con tabla de despiece (dedos, pulgar, dedos del pie, cervical, lumbar, tórax y ATM no la tienen todavía y tórax, cervical y ATM no se separan) */
const amPzOk=id=>!!AM_PZT[id]||id==='pelvis';
const amSide=()=>romSide==='L'?'izquierdo':'derecho';
const amKs=b=>Object.keys(SYS).find(x=>BS(x)===b&&sexOk(x));
const amName=(en,b)=>{const r=Object.values(CAT).find(x=>x[1]===en&&x[4]===b);return r?nameL(r):en;};
function amLoad(){if(AM.mods)return Promise.resolve(AM.mods);return fetch('data/artic.json').then(r=>{if(!r.ok)throw new Error(r.status);return r.json();}).then(d=>AM.mods=AM_ORD.map(id=>d.mods.find(m=>m.id===id)).filter(Boolean));}
/* movimiento del simulador con los músculos del grupo; la extensión del codo y de la rodilla se enseña desde la flexión completa */
function amMove(key,g){if(!key){const m=ROM[0].moves[0];return {j:ROM.find(x=>!x.sided)||ROM[0],o:Object.assign({},m,{n:'',lig:[],ag:g?g.prim:[],ant:[],helpFn:null,help:null,quieto:true})};}const [jid,n]=key.split('|');const j=ROM.find(x=>x.id===jid);const m=j&&j.moves.find(x=>x.n===n);if(!m)return null;let base=m,rev=false;
  if(n==='Extensión'&&(jid==='codo'||jid==='rodilla')){base=j.moves.find(x=>x.n==='Flexión')||m;rev=base!==m;}const ext=rev&&m.sim&&!m.hiper?m.max:0;/* la rodilla (hiper) no pasa de 0° al enseñar la extensión *//* grados que faltan desde el reposo hasta la extensión completa */
  const o=Object.assign({},base,{n:m.n,lig:m.lig,gon:m.gon,pos:m.pos,ef:m.ef,rev,ext});
  if(g){const og=AM.mod.grupos.find(x=>x.mv===jid+'|'+OPP_MV[n]);o.ag=g.prim;o.ant=(og?og.prim:m.ant||[]).filter(x=>!g.prim.includes(x)&&!g.sec.includes(x));if(g.lados){/* el grupo opuesto es el mismo, en el lado contrario */o.lados=g.lados;o.ant=g.prim.filter(x=>g.lados[x]);}}else{o.ag=m.ag;o.ant=m.ant||[];}
  return {j,o};}
function amSetMove(key,colour){key=key||'';const g=colour?(AM.mod.grupos[AM.grp]&&AM.mod.grupos[AM.grp].mv===key?AM.mod.grupos[AM.grp]:AM.mod.grupos.find(x=>x.mv===key)):null;const r=amMove(key,g);if(!r)return false;
  if(!colour){r.o.ag=[];r.o.ant=[];}AM.key=key;curJ=r.j;curM=r.o;amSec(colour&&g?g.sec:[],g);return true;}
/* los músculos accesorios se ven en amarillo pálido (primer nivel de la escala de activación) */
/* si todos los motores del grupo son profundos, se empieza sin la capa superficial que los taparía */
function amLayFor(key){const g=key?AM.mod.grupos.find(x=>x.mv===key):AM.mod.grupos[AM.grp];return g&&g.prim.every(x=>AM.mod.capas.prof.includes(x))?2:3;}
function amSec(ens,g){for(const m of meshes){if(m.userData.sys!=='muscular')continue;const c=m.userData.c,w=ens.includes(c.en)&&amOwn(c)&&amLado(g,c)?.15:0;if((m.userData.lv||0)!==w){m.userData.lv=w;refreshState(m);}}}
function amJoint(){return AM_V[AM.mod.id][0];}
function amP0(){const C=AM_CEN[AM.mod.id];return C&&C[0]?new V3(...C[0]):JOINTS[jname(amJoint())].pivot;}
function amPivot(){if(amCen())return amP0().clone();const act=angle?Object.entries(comps(angle)).map(([k,cm])=>({k,jn:jname(k),q:qOf(jname(k),cm)})):[];return posedPivot(amJoint(),act);}
/* k = parte recorrida del movimiento (0-1); si el usuario ha movido la cámara, el encuadre acompaña a la articulación sin recolocarla */
function amPose(k){if(curM.quieto)k=0;AM.k=k;angle=curM.rev?curM.max-(curM.max+(curM.ext||0))*k:curM.max*k;amSync();}
/* con «ext» la lectura sería negativa y parecería hiperextensión: se muestra el recorrido */
function amDegT(){return curM.ext?Math.round(AM.k*100)+' %':Math.round(romDeg(curM,angle))+(curM.u||'°');}
function amSync(){const r=$('#angle');if(r)r.value=Math.round(angle);updateReadout();applyPose();
  const p=amPivot();if(p){if(AM.piv){const d=p.clone().sub(AM.piv);orb.T.tgt.add(d);orb.tgt.add(d);if(AM.fc){AM.fc.add(d);if(LAST_FIT&&LAST_FIT[3]===AM.fc)LAST_FIT[0].copy(AM.fc);}}AM.piv=p;}
  amPins();
  if(AM.cutOn&&typeof sectLocal==='function')sectLocal(AM.mod.cortes[AM.cut].pl,amCutC(),AM.cutD);
  const d=$('#amDeg');if(d)d.textContent=amDegT();const s=$('#amK');if(s&&document.activeElement!==s)s.value=Math.round(AM.k*100);}
/* los cortes se miden desde el centro anatómico de data/rig.json (interlínea, entre maléolos…), que no siempre es el eje de giro */
const AM_C={hombro:'shoulder',codo:'elbow',muneca:'wrist',dedos:'f31',pulgar:'th1',cadera:'hip',rodilla:'knee',tobillo:'ankle',dedospie:'t11'},AM_CJ={pulgar:'mcp1'};
function amCutC(){if(amCen()){const C=AM_CENC[AM.mod.id];return C?new V3(...C):amP0().clone();}const id=AM.mod.id,k=AM_CJ[id]||amJoint(),J=JOINTS[jname(k)],R=RIG[AM_C[id]+'_'+romSide];if(!R||!J)return AM.piv;const p=new V3(...R);if(!angle)return p;
  const act=Object.entries(comps(angle)).map(([kk,cm])=>({k:kk,jn:jname(kk),q:qOf(jname(kk),cm)}));
  for(const pk of arcChain(k)){const a=act.find(x=>x.k===pk);if(a){const v=JOINTS[a.jn].pivot;p.sub(v).applyQuaternion(a.q).add(v);}}return p;}
function amRest(){angle=0;AM.k=curM.rev?curM.max/(curM.max+(curM.ext||0)):0;amSync();}
function amCenter(c,h,o){AM.fc=c;fitSoon(c,h*.8,h,undefined,o);if(LAST_FIT)LAST_FIT[3]=c;}
function amFit(th,ph){const V=AM_V[AM.mod.id],p=AM.piv||amPivot();if(!p)return;if(th!=null){if(AM.mod.id==='dedospie'){th=th<-1?-1.15:-.75;ph=th<-1?1.3:.85;}orb.T.th=romSide==='L'&&!amCen()?-th:th;orb.T.ph=ph==null?1.4:ph;
    /* por el camino corto */const a=orb.T.th-orb.th;orb.T.th=orb.th+Math.atan2(Math.sin(a),Math.cos(a));}
  const h=V[1]*(AM.sep?1.25:1),c=p.clone();if(AM.mod.id==='dedospie')c.add(new V3(romSide==='L'?.02:-.02,.01,-.03));amCenter(c,h);}
/* cámara del lado de los motores principales de cada movimiento (miembro derecho; en el izquierdo se refleja) */
const AM_CAM={'cervalta|Extensión':[-2.6,1.4],'cervical|Extensión':[-2.5,1.4],'toracica|Extensión':[-2.6,1.4],'lumbar|Extensión':[-2.6,1.4],'tronco|Extensión':[-2.6,1.4],'cervalta|Rotación':[-2.9,1.35],'atm|Lateralidad':[0,2.6],'hombro|Extensión':[-2,1.4],'hombro|Rotación externa':[-2.4,1.3],'hombro|Abducción horizontal':[-2.6,1.15],'escapula|Elevación':[-2.7,1.4],'escapula|Depresión':[-2.7,1.4],'escapula|Retracción':[-2.7,1.4],
 'codo|Extensión':[-1.95,1.42],'antebrazo|Pronación':[.75,.95],'antebrazo|Supinación':[-1.15,.8],'muneca|Extensión':[-2,1.4],'dedos|Extensión':[-2.1,1.4],'dedos|Abducción':[-2.8,1.42],'pulgar|Extensión':[-2.2,1.4],
 'cadera|Extensión':[-2.2,1.4],'cadera|Rotación externa':[-2.5,1.35],'cadera|Abducción':[-.8,1.42],'cadera|Aducción':[.2,1.42],'rodilla|Flexión':[-1.8,1.42],'rodilla|Rotación interna':[2.4,1.4],'rodilla|Rotación externa':[-2.2,1.4],
 'tobillo|Flexión plantar':[-2,1.42],'tobillo|Inversión':[.45,1.35],'tobillo|Eversión':[-1,1.35]};
function amView(m){if(curM.quieto)return [AM.mod.id==='pelvis'?-.35:-.9,1.35];return (AM.key===curJ.id+'|'+m.n&&AM_CAM[AM.key])||(m.pl==='sag'?[-1.25,1.42]:m.pl==='fro'?[-.2,1.42]:[-.6,1.15]);}
/* carga en segundo plano los tejidos del corte y los añade al llegar */
async function amCutLoad(){const q=AM.seq;for(const b of AM_CUT.concat(amCen()?AM_CUT2:[])){const k=amKs(b);if(!k||SYS[k].state==='loaded')continue;try{await loadSys(k);}catch(e){}if(!AM.on||q!==AM.seq)return;if(AM.cutAll){amApply();amSync();}}}
function amSetCut(on){AM.cutOn=!!on;if(!on){if(typeof sectLocalOff==='function')sectLocalOff();return;}const c=AM.mod.cortes[AM.cut];if(typeof sectLocal==='function')sectLocal(c.pl,amCutC(),AM.cutD);}
/* el corte conserva el lado con menor coordenada: se mira desde el lado retirado, igual en los dos miembros */
function amCutView(){const c=AM.mod.cortes[AM.cut],v={sag:[1.5,1.45],fro:[0,1.45],tra:[0,.28]}[c.pl];amFit();const a=v[0]-orb.th;orb.T.th=orb.th+Math.atan2(Math.sin(a),Math.cos(a));orb.T.ph=v[1];const p=amCutC(),h=AM_V[AM.mod.id][1]*(c.pl==='tra'?.55:.85);amCenter(p.clone(),h);}
function amClear(){for(const m of AM.hl){m.userData.hint=false;m.userData.pzh=false;refreshState(m);}AM.hl=[];for(const P of AM.pins){if(PINS.includes(P))removePin(P);delete P.m.userData.pinTxt;}AM.pins=[];clearLm();}
const amIdCmp=(a,b)=>{const x=a.userData.c.id,y=b.userData.c.id;return x<y?-1:x>y?1:0;};
function amMark(ens,b,hint){let n=0;for(const en of ens){const L=meshes.filter(m=>m.userData.c.en===en&&BS(m.userData.sys)===b&&sexOk(m.userData.sys)&&amOwn(m.userData.c)).sort(amIdCmp);
    for(const m of L)if(hint){m.userData.hint=true;m.userData.pzh=AM.sec==='pz';refreshState(m);AM.hl.push(m);}
    const m=L.find(x=>x.visible)||L[0];if(m&&n<(isPhone()?(AM.mod&&AM.mod.id==='lumbar'?6:4):7)/* v173 (AUDITORIA15): la columna lumbar del teléfono nombra de T12 a L5, no solo hasta L3 */&&!PINS.some(P=>P.m===m)){n++;m.userData.pinTxt=m.userData.c.es;m.userData.pinShort=true;const a=PINS.length,i=amAnchor(m,b);addPin(m,new V3().fromBufferAttribute(m.geometry.attributes.position,i));if(PINS.length>a){const P=PINS[PINS.length-1];P.amI=i;P.amB=b;P.amG=m.geometry;P.amN=m.geometry.attributes.position.count;AM.pins.push(P);}}}}
/* la etiqueta se apoya en un vértice de la propia pieza, que la acompaña al moverse; en los huesos, cerca de la articulación */
function amAnchor(m,b){const P=m.geometry.attributes.position,n=P.count,st=Math.max(1,n/1500|0),v=new V3(),c=new V3();m.geometry.computeBoundingBox();m.geometry.boundingBox.getCenter(c);
  if(b==='oseo'){const p=AM.piv||amPivot(),R=AM_V[AM.mod.id][1]*.45;if(p&&c.distanceTo(p)>R)c.sub(p).setLength(R).add(p);}
  let bi=0,bd=1e9;for(let i=0;i<n;i+=st){const d=v.fromBufferAttribute(P,i).distanceToSquared(c);if(d<bd){bd=d;bi=i;}}return bi;}
/* si llega la alta resolución cambia la malla y hay que buscar otro vértice */
/* v173 (AUDITORIA16): ancla que depende de la cámara. En unos huesos (L5 de lado, tibia de lado) el vértice más cercano al centro queda detrás de otro hueso: su punto señalaba el hueso de delante (el ala ilíaca) o se ocultaba. Si el ancla fija está tapada, se toma el vértice libre más cercano a ella
   (rayo cámara→vértice contra los demás huesos y contra la propia pieza); si no hay ninguno, el rótulo no se enseña (`P.camOcc`). `?nocam` lo apaga para medir */
const AM_ANCAM={lumbar:/^Vertebra L5$/,rodilla:/^Tibia$/},PIN_CA=!/[?&]nocam\b/.test(location.search),AM_CRC=new THREE.Raycaster();
function amCamAnchor(P){const now=performance.now(),G=P.m.geometry,k=Math.round(orb.th*10)+'|'+Math.round(orb.ph*10)+'|'+P.amI0+'|'+(AM.sec==='pz'&&AM.pz?Math.round(AM.pz.k*10):0)+'|'+(AM.sep?1:0);
  /* v173 (AUDITORIA17): con la misma clave redondeada, se vuelve a calcular una vez con la cámara exacta (a los 250 ms): si el cálculo se había hecho durante el giro, el ancla dependía del fotograma en que cayó */
  const kx=orb.th.toFixed(4)+'|'+orb.ph.toFixed(4)+'|'+(AM.sec==='pz'&&AM.pz?(+AM.pz.k||0).toFixed(3):0);
  if(P._camK===k&&!(AM.play&&now-P._camT>700)&&!(P._camX!==kx&&now-P._camT>250))return false;P._camK=k;P._camT=now;P._camX=kx;
  const pa=G.attributes.position,n=pa.count,P0=new V3().fromBufferAttribute(pa,P.amI0),bs=[];P.m.updateWorldMatrix(true,false);
  for(const m of meshes)if(m!==P.m&&m.visible&&BS(m.userData.sys)==='oseo')bs.push(m);
  const o=camera.position,w=new V3(),d=new V3(),free=(i,own)=>{w.fromBufferAttribute(pa,i).applyMatrix4(P.m.matrixWorld);d.copy(w).sub(o);const L=d.length();AM_CRC.set(o,d.normalize());AM_CRC.near=0;
    AM_CRC.far=Math.max(0,L-.012);if(bs.length&&AM_CRC.intersectObjects(bs,false).length)return 0;if(!own)return 1;AM_CRC.far=Math.max(0,L-.004);return AM_CRC.intersectObject(P.m,false).length?1:2;};/* 0 tapado por otro hueso, 1 libre pero de espaldas a la cámara, 2 libre y de cara */
  let bi=-1;if(free(P.amI0))bi=P.amI0;else{const st=Math.max(1,n/300|0),c=[],v=new V3();for(let i=0;i<n;i+=st)c.push([v.fromBufferAttribute(pa,i).distanceToSquared(P0),i]);c.sort((a,b)=>a[0]-b[0]);let b1=-1;
    for(let q=0;q<c.length&&q<150;q++){const f=free(c[q][1],1);if(f===2){bi=c[q][1];break;}if(f===1&&b1<0)b1=c[q][1];}if(bi<0)bi=b1;}
  P.camOcc=bi<0;const ch=bi>=0&&bi!==P.amI;if(bi>=0)P.amI=bi;P.occT=0;P.canT=0;return ch;}
function amPins(){let nc=0;for(const P of AM.pins){const G=P.m.geometry;if(P.amG!==G||P.amN!==G.attributes.position.count){P.amI=amAnchor(P.m,P.amB);P.amI0=P.amI;P.amG=G;P.amN=G.attributes.position.count;P._camK=null;}
    if(P.amI0==null)P.amI0=P.amI;const ca=AM.mod&&AM_ANCAM[AM.mod.id];if(PIN_CA&&ca&&P.amB==='oseo'&&ca.test(P.m.userData.c.en)&&nc<1&&P.m.visible){amCamAnchor(P);nc++;}
    P.local.fromBufferAttribute(G.attributes.position,P.amI);}}
function amSep(on){if(on===AM.sep)return;AM.sep=on;for(const m of AM.seps)m.userData.offT=new V3();AM.seps=[];if(!on)return;
  if(amCen()){/* columna: las vértebras se separan a lo largo del eje; pelvis: los coxales, hacia los lados; ATM: baja la mandíbula */const id0=AM.mod.id,K=AM_CEN[id0][2],c0=amP0(),b=new THREE.Box3(),v=new V3();
    for(const m of meshes){if(BS(m.userData.sys)!=='oseo'||!m.visible)continue;const en=m.userData.c.en;let o;if(id0==='atm')o=/^(Mandible$|Lower )/.test(en)?new V3(0,-.022,0):null;
      else{m.geometry.computeBoundingBox();m.geometry.boundingBox.getCenter(v).sub(c0);if(id0==='cervical'&&AM_CRA.test(en))v.set(0,.075,0);/* el cráneo sube entero */const unida=id0==='pelvis'&&!/^(Hip bone|Femur)$/.test(en);o=unida?null:new V3(v.x*K[0],v.y*K[1],v.z*K[2]);}
      if(o){m.userData.offT=o;AM.seps.push(m);}}return;}
  const id=AM.mod.id,rx=AM_V[id][2],sx=romSide==='L'?1:-1,d=.035,S=amSide();
  const o=id==='hombro'||id==='cadera'?new V3(sx*d*1.4,-d*.4,0):id==='dedospie'?new V3(0,0,d*.6):id==='pulgar'?new V3(sx*d*.5,-d*.5,0):new V3(0,-d*(id==='dedos'?.5:1),0);
  for(const m of meshes){if(BS(m.userData.sys)!=='oseo'||m.userData.c.side!==S)continue;const pt=skPartOf(m);if(rx.test(m.userData.c.en)||rx.test(pt)){m.userData.offT=o.clone();AM.seps.push(m);}
    else if(id==='rodilla'&&/^pat_/.test(pt)){m.userData.offT=new V3(0,0,d);AM.seps.push(m);}}}
/* capas: 0 hueso, 1 ligamentos, 2 músculos profundos, 3 superficiales, 4 piel; se ve solo el miembro de la articulación */
const AM_CUT2=['nervioso_central','respiratorio','digestivo','urinario','endocrino','reproductor'];/* en los cortes del tronco y de la cabeza se ven también la médula y las vísceras */
const AM_CUT=['nervioso_periferico','bolsas','arterial','venoso'];/* en el corte se ven también los demás tejidos de la zona; sin fascias ni vainas sinoviales: son láminas cerradas que, rellenas, taparían los tendones y los espacios entre músculos */
function amApply(){const CUT=AM.cutAll&&AM.layer>2,M=AM.mod,S=amSide(),sx=romSide,cen=amCen(),CE=cen?AM_CEN[M.id]:null,up=AM_UP.includes(M.id),ids=new Set(),L=AM.layer;
  const PZ=AM.sec==='pz'&&!cen&&!AM.tr,PZP=PZ?amPzList():[],PZB=new Set(PZP.filter(p=>p.b==='oseo').map(p=>p.en)),PZL=new Set(PZP.filter(p=>p.b!=='oseo').map(p=>p.en));/* v173: en el taller de piezas solo los huesos y las piezas del grupo */
  const lig=new Set(M.lig.map(x=>x.en)),pr=new Set(M.capas.prof),su=new Set(M.capas.sup),own=new Set([...M.huesos.map(x=>x.en),...M.arts.flatMap(a=>a.huesos)]);
  const limb=up?/^(clav|scap|hum|uln|rad|hand)_/:/^(fem|pat|leg|foot)_/,c0=L>3||CUT?amP0():null,R=AM_V[M.id][1]*(L>3?1.9:1.25),x0={hombro:.09,codo:.165,muneca:.165,dedos:.165,pulgar:.165}[M.id]||.015,x1=up?9:.2,y1=M.id==='cadera'?1.06:9,sp=c0?new THREE.Sphere(c0,R):null,near=m=>{const g=m.geometry;if(!g.boundingSphere)g.computeBoundingSphere();const x=cen?1:g.boundingSphere.center.x*(sx==='R'?-1:1);if((!cen&&(x<x0||x>x1))||(!cen&&g.boundingSphere.center.y>y1)||/sheath|fascia/i.test(m.userData.c.en)||!sp.intersectsSphere(g.boundingSphere))return false;/* alguna parte de la pieza cae de verdad cerca de la articulación (no basta con que la esfera de una pieza larga pase por ahí) */const A=m.userData.rest||g.attributes.position.array,st=3*Math.max(1,A.length/3/400|0),r2=R*R;for(let i=0;i<A.length;i+=st){const dx=A[i]-c0.x,dy=A[i+1]-c0.y,dz=A[i+2]-c0.z;if(dx*dx+dy*dy+dz*dz<r2)return true;}return false;};
  const HID=PZ&&AM.pz.hide;for(const m of meshes){const u=m.userData,c=u.c,b=BS(u.sys);if(!sexOk(u.sys)||(u.fonly&&BODY!=='f')||(HID&&HID.has(c.id)))continue;const ok=cen||!c.side||c.side===S;
    if(b==='oseo'){if(cen){if((L>1&&!CUT&&(AM_CENX[M.id].test(c.en)||(M.id==='torax'&&AM_CRA.test(c.en))))||own.has(c.en)||(CE[1]?CE[1].test(c.en)||(M.id==='cervical'&&AM_CRA.test(c.en)):AM_CRA.test(c.en)||/^(Atlas|Axis) \(|^Hyoid/.test(c.en)))ids.add(c.id);continue;}if(PZ){if(ok&&PZB.has(c.en))ids.add(c.id);continue;}const pt=skPartOf(m);if((limb.test(pt)&&pt.endsWith('_'+sx))||(ok&&own.has(c.en))||(!up&&ok&&/^Hip bone$/.test(c.en))||(M.id==='cadera'&&/^(Hip bone|Sacrum|Vertebra (L\d|T12))$/.test(c.en))||(M.id==='hombro'&&/ rib$|^Rib|sternum|^Vertebra [CT]\d|^(Atlas|Axis) \(|^Occipital bone$/i.test(c.en)))ids.add(c.id);}
    else if(b==='articular'){if(L>0&&ok&&((PZ?PZL.has(c.en):lig.has(c.en))||(CUT&&near(m))))ids.add(c.id);}
    else if(b==='muscular'){if(ok&&((L>1&&pr.has(c.en))||(L>2&&su.has(c.en))||(CUT&&near(m))))ids.add(c.id);}
    else if(CUT&&AM_CUT.concat(cen?AM_CUT2:[]).includes(b)){if(ok&&near(m))ids.add(c.id);}
    else if(b==='piel'&&sp){if(!m.geometry.boundingSphere)m.geometry.computeBoundingSphere();if(sp.intersectsSphere(m.geometry.boundingSphere)&&(q=>cen||M.id==='hombro'?cen||q>-.02:q>(!up?-.02:M.id==='codo'?x0:.2)&&q<(up?9:.21))(m.geometry.boundingSphere.center.x*(sx==='R'?-1:1)))ids.add(c.id);}/* v173: sin la piel del miembro vecino */}
  for(const k in SYS){const b=BS(k);SYS[k].on=sexOk(k)&&(b==='oseo'||(b==='articular'&&L>0)||(b==='muscular'&&L>1)||(b==='piel'&&L>3)||(CUT&&AM_CUT.concat(cen?AM_CUT2:[]).includes(b)));if(CUT&&AM_CUT.concat(cen?AM_CUT2:[]).includes(b))SYS[k].op=1;if(b==='muscular')SYS[k].op=AM.xr?.3:1;else if(b==='oseo'||b==='articular')SYS[k].op=1;else if(b==='piel')SYS[k].op=.6;}
  isoOnly=true;isoSet=ids;applySystems();}
async function amLayer(i){if(i>3&&AM.on){const k=amKs('piel');if(k&&SYS[k].state!=='loaded'){const q=AM.seq;await loadSys(k);if(!AM.on||q!==AM.seq)return;}}if(i>0&&AM.sep){amSep(false);}AM.layer=i;amApply();if(AM.on)amSync();renderAM();}
function amNoArc(){return AM.on&&!(AM.sec==='mov'||(AM.sec==='tipo'&&AM.play)||(AM.tr&&AM.tr.arc));}
function amGo(sec){if(!AM.on)return;if(EXP.on&&sec!=='ex')exStop();if(sec==='ex'){if(!exFor(AM.mod.id))sec='tipo';else{AM.sec='ex';AM.play=false;AM.sep&&amSep(false);amClear();amSetCut(false);renderAM();exStart();return;}}if(sec==='pz'&&!amPzOk(AM.mod.id))sec='tipo';if(sec==='mov'&&!AM.mod.rom.length)sec='tipo';const g0=AM.mod.grupos[AM.grp]||AM.mod.grupos[0],lk=sec==='mov'&&AM.key&&amMoves().includes(AM.key)?AM.key:g0.mv;AM.sec=sec;AM.play=false;AM.sep&&amSep(false);amClear();amSetCut(false);const M=AM.mod;
  AM.cutAll=sec==='corte';if(AM.cutAll)amCutLoad();AM.layer={tipo:0,pz:1,huesos:0,lig:1,mus:amLayFor(lk),mov:amLayFor(lk),corte:3,rep:1}[sec];amApply();
  if(sec==='mus'){const g=M.grupos[AM.grp]||M.grupos[0];amSetMove(g.mv,true);amRest();amFit(...amView(curM));}
  else if(sec==='mov'){const g=M.grupos[AM.grp]||M.grupos[0];amSetMove(AM.key&&amMoves().includes(AM.key)?AM.key:g.mv,true);amRest();AM.t=0;AM.play=true;amFit(...amView(curM));}
  else if(sec==='tipo'){amArt(AM.art,true);}
  else{amSetMove(amMoves()[0],false);amRest();
    if(sec==='lig'){amMark(M.lig.map(x=>x.en),'articular',false);amFit(-.7,1.4);}
    else if(sec==='corte'){AM.cutD=M.cortes[AM.cut].d;amSetCut(true);amCutView();}
    else if(sec==='pz')amPzEnter();
    else amFit(-.5,1.4);}
  applyAgonists();renderAM();}
function amMoves(){return [...new Set([...AM.mod.arts.flatMap(a=>a.mv),...AM.mod.grupos.map(g=>g.mv)])];}
function amArt(i,quiet){const A=AM.mod.arts[i]||AM.mod.arts[0];AM.art=AM.mod.arts.indexOf(A);amClear();AM.sep&&amSep(false);if(A.mv.length){amSetMove(A.mv[0],false);amRest();AM.t=0;AM.play=true;amFit(...amView(curM));}
  else{AM.play=false;amSetMove(amMoves()[0],false);amRest();amFit(-.5,1.4);}
  amMark(A.huesos,'oseo',false);applyAgonists();if(!quiet)renderAM();}
/* ── abrir y cerrar ── */
async function amStart(id,trailer){let mods;try{mods=await amLoad();}catch(e){toast(A5(['No se pudieron cargar los módulos de articulaciones','The joint modules could not be loaded','Não foi possível carregar os módulos de articulações','Impossible de charger les modules des articulations','Die Gelenkmodule konnten nicht geladen werden']));return;}
  const M=mods.find(m=>m.id===id);if(!M||!RIG)return;amStop();const seq=++AM.seq;if(BODY==='vh')setBody('f');
  resetActivity('am');stopTools();select(null);if(currentTab!=='mov')showTab('mov');
  toast(A5(['Preparando la articulación…','Preparing the joint…','Preparando a articulação…','Préparation de l’articulation…','Gelenk wird vorbereitet…']));
  for(const b of ['oseo','articular','muscular']){const k=amKs(b);if(k&&SYS[k].state!=='loaded')await loadSys(k);}
  if(seq!==AM.seq||currentTab!=='mov')return;
  /* si mientras cargaba se ha abierto otra actividad, manda esa */if(PHY.on||CT.on||gait.on||SQ.on)return;
  AM.saved={sys:Object.fromEntries(Object.keys(SYS).map(k=>[k,{on:SYS[k].on,op:SYS[k].op}])),curJ,curM,agOn,xray,hidden:[...hiddenIds],depth:[...DEPTH_OFF],flt:DIS_FLT,exc:DIS_EXC,T:{th:orb.T.th,ph:orb.T.ph,r:orb.T.r,tgt:orb.T.tgt.clone()}};
  agOn=true;if(xray)setXray(false);hiddenIds.clear();DEPTH_OFF.clear();DIS_FLT=DIS_EXC=null;spin=false;
  Object.assign(AM,{on:true,fc:null,cutAll:false,mod:M,art:0,grp:0,key:'',cut:0,piv:null,ans:{},xr:false,sep:false,cutOn:false,pz:{k:0,g:0,fam:-1,sel:null,solo:false,lm:null,off:new Map(),pm:new Map()}});document.body.classList.add('am-on');
  if(isPhone())setSheet('half');amGo('tipo');const el=$('#artCard');if(el)el.scrollIntoView({block:'start'});if(trailer)amTrailer();}
function amStop(){AM.seq++;if(!AM.on)return;exStop();amTrailerOff();amSetCut(false);amClear();amSep(false);amSec([]);const s=AM.saved;AM.on=false;AM.play=false;AM.saved=null;AM.piv=null;document.body.classList.remove('am-on');
  for(const k in s.sys)if(SYS[k]){SYS[k].on=s.sys[k].on;SYS[k].op=s.sys[k].op;}
  curJ=s.curJ;curM=s.curM;agOn=s.agOn;angle=0;hiddenIds.clear();s.hidden.forEach(x=>hiddenIds.add(x));DEPTH_OFF.clear();s.depth.forEach(x=>DEPTH_OFF.add(x));DIS_FLT=s.flt;DIS_EXC=s.exc;
  isoOnly=false;isoSet=null;if(xray!==s.xray)setXray(s.xray);applySystems();renderSysList();renderROM();
  Object.assign(orb.T,{th:s.T.th,ph:s.T.ph,r:s.T.r});orb.T.tgt.copy(s.T.tgt);FIT_ID++;LAST_FIT=null;renderAM();}
/* ── reloj ── */
/* si colocar una postura cuesta más de 30 ms (hombro, teléfonos), se deja tiempo libre entre posturas para que la página responda */
function amStep(k,force){const n=performance.now();if(!force&&n<(AM.next||0))return;amPose(k);const c=performance.now()-n;AM.next=c>30?n+c*1.6:0;}
function amTick(dt){if(!AM.on||currentTab!=='mov')return;if(EXP.on){exTick(dt);return;}if(AM.tr){amTrTick(dt);return;}if(!AM.play){amPins();return;}AM.t+=dt*(AM.slow?.35:1);const T=5,t=AM.t%T;amStep(t<1.9?.5-.5*Math.cos(Math.PI*t/1.9):t<2.6?1:t<4.5?.5+.5*Math.cos(Math.PI*(t-2.6)/1.9):0);}
/* ── tráiler: el propio modelo, escena a escena, con rótulos y voz opcional ── */
const amCalm=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
function amTrailer(){if(!AM.on)return;if(EXP.on){exStop();AM.sec='tipo';}amTrailerOff();const M=AM.mod,d=document.createElement('div');d.id='amTr';d.setAttribute('role','dialog');d.setAttribute('aria-label',A5(['Tráiler','Trailer','Trailer','Bande-annonce','Trailer'])+': '+A5(M.n));
  d.innerHTML=`<div class="amfade"></div><div class="ambar top"><b>${esc(A5(M.n))}</b><span><button data-a="vox" aria-pressed="${AM.vox}">${A5(['Voz','Voice','Voz','Voix','Stimme'])}</button><button data-a="rec" ${amRecOk()?'':'hidden'} title="${A5(['Vuelve a reproducir el tráiler y lo guarda en tus descargas, sin voz','Plays the trailer again and saves it to your downloads, without voice','Reproduz o trailer de novo e o salva nos downloads, sem voz','Relit la bande-annonce et l’enregistre dans vos téléchargements, sans voix','Spielt den Trailer erneut ab und speichert ihn ohne Stimme in den Downloads'])}">${A5(['Guardar vídeo','Save video','Salvar vídeo','Enregistrer','Video speichern'])}</button><button data-a="pause">❚❚</button><button data-a="x" aria-label="${A5(['Cerrar el tráiler','Close the trailer','Fechar o trailer','Fermer la bande-annonce','Trailer schließen'])}">✕</button></span></div>
   <div class="ambar bot"><p aria-live="polite"></p><div class="amend" hidden><button class="btn pri" data-a="open">${A5(['Explorar el módulo','Explore the module','Explorar o módulo','Explorer le module','Modul erkunden'])}</button><button class="btn" data-a="again">${A5(['Repetir','Replay','Repetir','Revoir','Wiederholen'])}</button></div><div class="amprog">${M.trailer.map(()=>'<i><u></u></i>').join('')}</div></div>`;
  (isPhone()?document.body:stage).appendChild(d);document.body.classList.add('amtr');AM.play=false;if(isPhone())setSheet('peek');
  d.onclick=e=>{const a=e.target.closest('[data-a]');if(!a)return;const k=a.dataset.a;if(k==='x'||k==='open')amTrailerEnd();else if(k==='again')amTrScene(0);else if(k==='rec'){if(AM.rec)amRecStop(false);else amRecStart();}else if(k==='vox'){AM.vox=!AM.vox;a.setAttribute('aria-pressed',AM.vox);if(AM.vox)amTrSay();else voxStop();}
    else if(k==='pause'&&AM.tr){AM.tr.pause=!AM.tr.pause;amTrPause();if(AM.tr.pause)voxStop();if(AM.rec)try{AM.tr.pause?AM.rec.mr.pause():AM.rec.mr.resume();}catch(x){}}};
  AM.tr={i:0,t:0,dur:5,pause:false,el:d,arc:false,esc:e=>{if(e.key==='Escape'){e.stopPropagation();amTrailerEnd();}}};document.addEventListener('keydown',AM.tr.esc,true);d.querySelector('[data-a=x]').focus({preventScroll:true});
  const k=amKs('piel');if(k&&SYS[k].state!=='loaded')loadSys(k).catch(()=>{});amTrScene(0);}
function amTrPause(){const T=AM.tr,b=T&&T.el.querySelector('[data-a=pause]');if(!b)return;b.textContent=T.pause?'▶':'❚❚';b.setAttribute('aria-label',T.pause?A5(['Continuar','Resume','Continuar','Reprendre','Fortsetzen']):A5(['Pausa','Pause','Pausa','Pause','Pause']));}
function amTrSay(){const T=AM.tr;if(AM.vox&&T&&!T.pause)voxSay(A5(AM.mod.trailer[T.i].t));}
function amTrScene(i){const T=AM.tr,M=AM.mod;if(!T)return;const s0=M.trailer[i].e;T.i=i;T.t=0;T.pause=false;T.arc=false;T.swp=null;T.ly=-1;AM.cutAll=s0==='corte';if(AM.cutAll)amCutLoad();const s=M.trailer[i],txt=A5(s.t);T.dur=Math.max(s.e==='mov'?6.4:4.6,txt.length/(AM.vox?13:17)+1);T.end=false;amTrPause();
  const f=T.el.querySelector('.amfade');if(!amCalm()){f.classList.remove('go');void f.offsetWidth;f.classList.add('go');}
  amSep(false);amClear();amSetCut(false);const mv0=amMoves()[0];
  if(s.e==='tipo'){const A=M.arts.find(a=>a.mv.length)||M.arts[0];AM.layer=0;amApply();amSetMove(A.mv[0]||mv0,false);amRest();T.arc=T.anim=!curM.quieto;amFit(...amView(curM));}
  else if(s.e==='mov'){AM.layer=amLayFor(s.mv);amApply();AM.grp=Math.max(0,M.grupos.findIndex(g=>g.mv===s.mv));amSetMove(s.mv,true);amPose(0);T.anim=true;amFit(...amView(curM));}
  else{T.anim=false;amSetMove(mv0,false);amRest();
    if(s.e==='huesos'){AM.layer=0;amApply();amSep(true);amFit(-.5,1.4);}
    else if(s.e==='lig'){AM.layer=1;amApply();amFit(-.9,1.4);}
    else if(s.e==='musculos'){T.ly=1;AM.layer=1;amApply();amFit(-.7,1.4);}
    else if(s.e==='corte'){AM.layer=3;amApply();const n=M.trailer.slice(0,i).filter(x=>x.e==='corte').length;AM.cut=n%M.cortes.length;T.swp=[M.cortes[AM.cut].d+AM_V[M.id][1]*.7,M.cortes[AM.cut].d];AM.cutD=T.swp[0];amSetCut(true);amCutView();}
    else{const k=amKs('piel');AM.layer=k&&SYS[k].state==='loaded'?4:3;amApply();amFit(-.6,1.4);}}
  applyAgonists();T.el.querySelector('p').textContent=txt;T.el.querySelector('.amend').hidden=true;[...T.el.querySelectorAll('.amprog u')].forEach((u,j)=>u.style.width=j<i?'100%':'0');amTrSay();}
function amTrTick(dt){const T=AM.tr,s=AM.mod.trailer[T.i];if(T.pause)return;if(T.end)return;T.t+=dt;const x=Math.min(1,T.t/T.dur);if(!amCalm())orb.T.th+=dt*(s.e==='corte'?.03:.1)*(romSide==='L'?-1:1);
  if(T.anim){const y=Math.max(0,Math.min(1,(x-.08)/.84));amStep(s.e==='tipo'?.5-.5*Math.cos(2*Math.PI*y):y<.62?.5-.5*Math.cos(Math.PI*y/.62):1,x>=1);}
  if(T.ly>0){const l=x<.3?1:x<.6?2:3;if(l!==AM.layer){AM.layer=l;amApply();amSync();}}
  if(T.swp){const y=Math.min(1,x/.7),e=.5-.5*Math.cos(Math.PI*y);AM.cutD=T.swp[0]+(T.swp[1]-T.swp[0])*e;amSetCut(true);}
  const u=T.el.querySelectorAll('.amprog u')[T.i];if(u)u.style.width=(x*100)+'%';
  if(x>=1){const talk=AM.vox&&'speechSynthesis' in window&&speechSynthesis.speaking&&T.t<T.dur+8;if(talk)return;
    if(T.i+1<AM.mod.trailer.length)amTrScene(T.i+1);else{T.end=true;if(AM.rec)setTimeout(()=>amRecStop(true),700);const e=T.el.querySelector('.amend');e.hidden=false;e.querySelector('button').focus({preventScroll:true});}}}
function amTrailerOff(){const T=AM.tr;if(!T)return;if(AM.rec)amRecStop(false);AM.tr=null;voxStop();document.removeEventListener('keydown',T.esc,true);T.el.remove();document.body.classList.remove('amtr');}
function amTrailerEnd(){if(!AM.tr)return;AM.cutAll=false;amTrailerOff();if(isPhone())setSheet('half');AM.cut=0;AM.art=0;AM.grp=0;AM.key='';amGo('tipo');const b=$('#amTrB');if(b)b.focus({preventScroll:true});}
/* ── vídeo del tráiler: se compone en un lienzo aparte (modelo, rótulos y atribución) y lo graba el propio navegador; no sale del dispositivo.
   La voz no se puede grabar: el sintetizador no entrega su sonido. Con la página oculta, la grabación se detiene y sigue al volver. ── */
const amRecOk=()=>typeof MediaRecorder==='function'&&!!HTMLCanvasElement.prototype.captureStream&&!!amRecType();
function amRecType(){return ['video/mp4;codecs=avc1.42E01F','video/mp4','video/webm;codecs=vp9','video/webm;codecs=vp8','video/webm'].find(t=>{try{return MediaRecorder.isTypeSupported(t);}catch(e){return false;}})||'';}
function amRecStart(){const T=AM.tr;if(!T||AM.rec)return;if(!amRecOk()){toast(A5(['Este navegador no puede grabar vídeo','This browser cannot record video','Este navegador não consegue gravar vídeo','Ce navigateur ne peut pas enregistrer de vidéo','Dieser Browser kann kein Video aufnehmen']));return;}
  const alto=cv.clientHeight>cv.clientWidth,c=document.createElement('canvas');c.width=alto?720:1280;c.height=alto?1280:720;const type=amRecType(),R={c,g:c.getContext('2d'),type,chunks:[],ok:false,id:AM.mod.id,vox:AM.vox,n:0};
  try{R.mr=new MediaRecorder(c.captureStream(30),{mimeType:type,videoBitsPerSecond:8e6});}catch(e){toast(A5(['No se pudo iniciar la grabación','The recording could not start','Não foi possível iniciar a gravação','L’enregistrement n’a pas pu démarrer','Die Aufnahme konnte nicht gestartet werden']));return;}
  R.mr.ondataavailable=e=>{if(e.data&&e.data.size)R.chunks.push(e.data);};
  R.mr.onerror=()=>{R.ok=false;amRecStop(false);toast(A5(['La grabación ha fallado','The recording failed','A gravação falhou','L’enregistrement a échoué','Die Aufnahme ist fehlgeschlagen']));};
  R.mr.onstop=()=>{document.removeEventListener('visibilitychange',R.vis);if(!R.ok||!R.chunks.length)return;const u=URL.createObjectURL(new Blob(R.chunks,{type:type.split(';')[0]})),a=document.createElement('a');a.href=u;a.download=`corpus-atlas-${R.id}-${LANG}.${/mp4/.test(type)?'mp4':'webm'}`;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),60000);
    toast(A5(['Vídeo guardado en tus descargas','Video saved to your downloads','Vídeo salvo nos seus downloads','Vidéo enregistrée dans vos téléchargements','Video in deinen Downloads gespeichert']));};
  R.vis=()=>{try{if(document.hidden&&R.mr.state==='recording')R.mr.pause();else if(!document.hidden&&R.mr.state==='paused')R.mr.resume();}catch(e){}};document.addEventListener('visibilitychange',R.vis);
  AM.rec=R;if(AM.vox){AM.vox=false;voxStop();const v=T.el.querySelector('[data-a=vox]');if(v)v.setAttribute('aria-pressed','false');}amRecBtn();amTrScene(0);amRecFrame();R.mr.start(1000);}
/* guardar=true descarga el vídeo; false lo descarta */
function amRecStop(guardar){const R=AM.rec;if(!R)return;AM.rec=null;R.ok=!!guardar;AM.vox=R.vox;try{if(R.mr.state!=='inactive')R.mr.stop();}catch(e){}amRecBtn();}
function amRecBtn(){const T=AM.tr;if(!T)return;const v=T.el.querySelector('[data-a=vox]');if(v){v.disabled=!!AM.rec;v.setAttribute('aria-pressed',AM.vox);}const b=T.el.querySelector('[data-a=rec]');if(b){b.setAttribute('aria-pressed',!!AM.rec);b.textContent=AM.rec?A5(['● Cancelar','● Cancel','● Cancelar','● Annuler','● Abbrechen']):A5(['Guardar vídeo','Save video','Salvar vídeo','Enregistrer','Video speichern']);}}
/* se llama justo después de dibujar la escena, cuando el lienzo 3D aún tiene la imagen */
function amRecFrame(){const R=AM.rec,T=AM.tr;if(!R||!T)return;const {c,g}=R,W=c.width,H=c.height,k=W/1280>.9?1:.72,bt=Math.round(56*k),bb=Math.round((W>H?118:170)*k),h=H-bt-bb,sw=cv.width,sh=cv.height;if(!sw||!sh)return;
  g.fillStyle='#000';g.fillRect(0,0,W,H);
  /* el modelo se centra en la zona libre entre las franjas de la pantalla */
  const r=cv.getBoundingClientRect(),qy=sh/Math.max(1,r.height),y0=Math.max(0,(T.el.querySelector('.top').getBoundingClientRect().bottom-r.top)*qy),y1=Math.min(sh,(T.el.querySelector('.bot').getBoundingClientRect().top-r.top)*qy),vh=Math.max(1,y1-y0),e=Math.max(W/sw,h/vh),cw=W/e,ch=h/e;
  g.drawImage(cv,(sw-cw)/2,y0+(vh-ch)/2,cw,ch,0,bt,W,h);
  if(!amCalm()&&T.t<.6&&!T.end){g.fillStyle=`rgba(0,0,0,${(1-T.t/.6).toFixed(3)})`;g.fillRect(0,bt,W,h);}
  const F='"Public Sans",system-ui,sans-serif';g.fillStyle='#f4f1ea';g.textBaseline='middle';g.textAlign='left';g.font=`700 ${Math.round(24*k)}px ${F}`;g.fillText(A5(AM.mod.n),24*k,bt/2,W-48*k);
  g.textAlign='center';g.font=`500 ${Math.round(27*k)}px ${F}`;const words=A5(AM.mod.trailer[T.i].t).split(' '),L=[''];for(const w of words){const t=L[L.length-1]?L[L.length-1]+' '+w:w;if(g.measureText(t).width>W-80*k&&L[L.length-1])L.push(w);else L[L.length-1]=t;}
  const lh=34*k,yt=H-bb+18*k+lh/2;L.forEach((t,i)=>g.fillText(t,W/2,yt+i*lh));
  g.globalAlpha=.75;g.font=`400 ${Math.round(14*k)}px ${F}`;g.fillText('Corpus Atlas · ftjrodriguez-arch.github.io/corpus-atlas · CC BY-SA 4.0 · Z-Anatomy, BodyParts3D',W/2,H-13*k,W-30*k);g.globalAlpha=1;R.n++;}
/* ── panel ── */
const amT=s=>esc(A5(s));
function amMusRow(en,cls){const r=Object.values(CAT).find(x=>x[1]===en&&x[4]==='muscular');const inf=r&&infoFor(entry(r[0])),d=inf&&inf.kind==='mus'?inf.d:null;const li=(t,v)=>v?`<dt>${t}</dt><dd>${esc(v)}</dd>`:'';
  return `<details class="ammus" data-mus="${esc(en)}"><summary><i class="${cls}"></i>${esc(amName(en,'muscular'))}</summary>${d?`<dl class="kv">${li(A5(['Origen','Origin','Origem','Origine','Ursprung']),d.origen)}${li(A5(['Inserción','Insertion','Inserção','Terminaison','Ansatz']),d.insercion)}${li(A5(['Inervación','Innervation','Inervação','Innervation','Innervation']),d.inervacion)}${li(A5(['Acción','Action','Ação','Action','Funktion']),d.accion)}</dl>`:''}</details>`;}
function amBody(){const M=AM.mod,s=AM.sec;
  if(s==='tipo')return M.arts.map((a,i)=>`<button class="amart" data-art="${i}" aria-pressed="${i===AM.art}"><b>${amT(a.n)}</b><em>${amT(a.tipo)}</em><span class="amgl">${a.gl?a.gl+' '+(a.gl===1?A5(['grado de libertad','degree of freedom','grau de liberdade','degré de liberté','Freiheitsgrad']):A5(['grados de libertad','degrees of freedom','graus de liberdade','degrés de liberté','Freiheitsgrade'])):A5(['Solo juego articular','Joint play only','Apenas jogo articular','Jeu articulaire seulement','Nur Gelenkspiel'])}</span>${i===AM.art?`<small><b>${A5(['Superficies','Surfaces','Superfícies','Surfaces','Gelenkflächen'])}:</b> ${amT(a.sup)}</small><small><b>${A5(['Ejes','Axes','Eixos','Axes','Achsen'])}:</b> ${amT(a.ejes)}</small>`:''}</button>`).join('')+`<div class="note"><h3>${A5(['Relevancia clínica','Clinical relevance','Relevância clínica','Intérêt clinique','Klinische Bedeutung'])}</h3><p>${amT(M.clin)}</p></div>`;
  if(s==='huesos')return `<div class="row"><button class="btn" data-sep aria-pressed="${AM.sep}">${AM.sep?A5(['Juntar los huesos','Bring bones together','Juntar os ossos','Rapprocher les os','Knochen zusammenführen']):A5(['Separar las superficies','Separate the surfaces','Separar as superfícies','Écarter les surfaces','Gelenkflächen trennen'])}</button></div>`+M.huesos.map((h,i)=>`<button class="amrow" data-hue="${i}"><b>${esc(amName(h.en,'oseo'))}</b><span>${amT(h.t)}</span></button>`).join('');
  if(s==='lig')return M.lig.map((l,i)=>`<button class="amrow" data-lig="${i}"><b>${esc(amName(l.en,'articular'))}</b><span>${amT(l.f)}</span></button>`).join('');
  if(s==='pz')return amPzBody();
  if(s==='ex')return exBody();
  const gr=()=>`<div class="chips">${M.grupos.map((g,i)=>`<button data-grp="${i}" aria-pressed="${s==='mov'?g.mv===AM.key:i===AM.grp}">${amT(g.n)}</button>`).join('')}</div>`;
  if(s==='mus'){const g=M.grupos[AM.grp];return gr()+`<p class="small">${amT(g.t)}</p><label class="chk"><input type="checkbox" id="amXr" ${AM.xr?'checked':''}> ${A5(['Músculos translúcidos','See-through muscles','Músculos translúcidos','Muscles translucides','Muskeln durchscheinend'])}</label><h3>${g.mv?A5(['Motores principales','Prime movers','Motores principais','Muscles principaux','Hauptmuskeln']):A5(['Músculos principales','Main muscles','Músculos principais','Muscles principaux','Hauptmuskeln'])}</h3>${g.prim.map(x=>amMusRow(x,'p')).join('')}${g.sec.length?`<h3>${A5(['Accesorios','Assistants','Acessórios','Accessoires','Hilfsmuskeln'])}</h3>${g.sec.map(x=>amMusRow(x,'s')).join('')}`:''}${g.lados?`<p class="small muted">${A5(['En los movimientos hacia un lado se colorea solo el músculo que trabaja; el contrario se ve en azul.','In movements to one side, only the working muscle is coloured; its opposite is shown in blue.','Nos movimentos para um lado, só o músculo que trabalha é colorido; o oposto aparece em azul.','Dans les mouvements vers un côté, seul le muscle actif est coloré ; son opposé apparaît en bleu.','Bei Bewegungen zu einer Seite wird nur der arbeitende Muskel eingefärbt; sein Gegenspieler erscheint blau.'])}</p>`:''}${g.mv?`<button class="btn pri" data-see="${esc(g.mv)}">▶ ${A5(['Ver el movimiento','Watch the movement','Ver o movimento','Voir le mouvement','Bewegung ansehen'])}</button>`:`<p class="small muted">${A5(['Este módulo no simula el movimiento: el propio de las articulaciones de la pelvis es pequeño y variable. Bascular toda la pelvis es otro movimiento.','This module does not simulate motion: motion within the pelvic joints is small and variable. Tilting the whole pelvis is a different movement.','Este módulo não simula o movimento: o das próprias articulações da pelve é pequeno e variável. Inclinar toda a pelve é outro movimento.','Ce module ne simule pas le mouvement : celui des articulations du bassin est faible et variable. La bascule de tout le bassin est un autre mouvement.','Dieses Modul simuliert keine Bewegung: Die Beweglichkeit in den Beckengelenken ist gering und variabel. Eine Kippung des ganzen Beckens ist etwas anderes.'])}</p>`}`;}
  if(s==='mov'){const L=(curM.lig||[]);return gr()+`<div class="amctl"><button class="btn" data-play aria-label="${AM.play?A5(['Pausa','Pause','Pausa','Pause','Pause']):A5(['Reproducir','Play','Reproduzir','Lire','Abspielen'])}">${AM.play?'❚❚':'▶'}</button><input type="range" id="amK" min="0" max="100" value="${Math.round(AM.k*100)}" aria-label="${A5(['Recorrido del movimiento','Movement progress','Percurso do movimento','Progression du mouvement','Bewegungsverlauf'])}"><b id="amDeg" class="mono">${amDegT()}</b></div><div class="row"><button class="btn" data-slow aria-pressed="${AM.slow}">${A5(['Cámara lenta','Slow motion','Câmera lenta','Ralenti','Zeitlupe'])}</button></div>
    <p class="small amkey"><span><i class="p"></i>${A5(['Motores principales','Prime movers','Motores principais','Muscles principaux','Hauptmuskeln'])}</span> <span><i class="s"></i>${A5(['Accesorios','Assistants','Acessórios','Accessoires','Hilfsmuskeln'])}</span> <span><i class="a"></i>${A5(['Grupo opuesto','Opposing group','Grupo oposto','Groupe opposé','Gegengruppe'])}</span>${L.length?` <span><i class="l"></i>${A5(['Ligamento que se tensa','Ligament tightening','Ligamento que se tensiona','Ligament qui se tend','Band, das sich spannt'])}</span>`:''}</p>${L.length?`<p class="small"><b>${A5(['Se tensan al final','Tighten at end range','Tensionam no final','Se tendent en fin d’amplitude','Spannen sich am Bewegungsende'])}:</b> ${L.map(x=>esc(amName(x,'articular'))).join(', ')}</p>`:''}<h3>${A5(['Biomecánica','Biomechanics','Biomecânica','Biomécanique','Biomechanik'])}</h3><ul class="small">${M.bio.map(b=>`<li>${amT(b)}</li>`).join('')}</ul>`;}
  if(s==='corte'){const PN={sag:['Sagital','Sagittal','Sagital','Sagittale','Sagittal'],fro:['Frontal','Frontal','Frontal','Frontale','Frontal'],tra:['Transversal','Transverse','Transversal','Transversale','Transversal']},c=M.cortes[AM.cut],h=AM_V[M.id][1];
    return `<div class="chips">${M.cortes.map((x,i)=>`<button data-cut="${i}" aria-pressed="${i===AM.cut}">${amT(PN[x.pl])}${M.cortes.filter(y=>y.pl===x.pl).length>1?' '+(M.cortes.slice(0,i).filter(y=>y.pl===x.pl).length+1):''}</button>`).join('')}</div><p class="small">${amT(c.ver)}</p><label class="small">${A5(['Mover el corte','Move the section','Mover o corte','Déplacer la coupe','Schnitt verschieben'])}<input type="range" id="amCd" min="${-h}" max="${h}" step="0.001" value="${AM.cutD}"></label><label class="small" ${M.rom.length?'':'hidden'}>${A5(['Doblar la articulación','Bend the joint','Dobrar a articulação','Mobiliser l’articulation','Gelenk bewegen'])}<input type="range" id="amCk" min="0" max="100" value="${Math.round((curM.rev?1-AM.k:AM.k)*100)}"></label><button class="btn" data-cutv>${A5(['Mirar el corte de frente','Look straight at the section','Ver o corte de frente','Voir la coupe de face','Schnitt frontal ansehen'])}</button>`;}
  return M.preg.map((p,i)=>{const a=AM.ans[i];return `<div class="amq"><b>${i+1}. ${amT(p.q)}</b>${p.o.map((o,j)=>`<button class="opt ${a==null?'':j===p.ok?'ok':j===a?'bad':''}" data-q="${i}:${j}" ${a==null?'':'disabled'}>${amT(o)}</button>`).join('')}${a==null?'':`<p class="small">${a===p.ok?'✓':'✗'} ${amT(p.x)}</p>`}</div>`;}).join('')+`<p class="muted small">${A5(['Fuentes','Sources','Fontes','Sources','Quellen'])}: ${M.fuentes.map(esc).join(' · ')}</p>`;}
function renderAM(){const el=$('#artCard');if(!el)return;
  if(!AM.on){el.innerHTML=`<h3>${A5(['Módulos de articulaciones','Joint modules','Módulos de articulações','Modules des articulations','Gelenkmodule'])}</h3><p class="muted small">${A5(['Tipo de articulación, huesos, ligamentos, músculos por capas, movimiento y cortes sobre el modelo real. Cada módulo tiene su tráiler.','Joint type, bones, ligaments, muscles by layer, movement and sections on the real model. Each module has its own trailer.','Tipo de articulação, ossos, ligamentos, músculos por camadas, movimento e cortes no modelo real. Cada módulo tem seu trailer.','Type d’articulation, os, ligaments, muscles par couches, mouvement et coupes sur le modèle réel. Chaque module a sa bande-annonce.','Gelenktyp, Knochen, Bänder, Muskelschichten, Bewegung und Schnitte am echten Modell. Jedes Modul hat einen eigenen Trailer.'])}</p><div class="amgrid">${(AM.mods||[]).map(m=>(m.central&&m===(AM.mods||[]).find(x=>x.central)?`<h4>${A5(['Columna, pelvis y mandíbula','Spine, pelvis and jaw','Coluna, pelve e mandíbula','Rachis, bassin et mandibule','Wirbelsäule, Becken und Kiefer'])}</h4>`:'')+`<div><button data-am="${m.id}"><b>${amT(m.n)}</b><small>${amT(m.arts[0].tipo)}</small></button><button class="amplay" data-amt="${m.id}" aria-label="${A5(['Ver el tráiler','Watch the trailer','Ver o trailer','Voir la bande-annonce','Trailer ansehen'])}: ${amT(m.n)}">▶</button></div>`).join('')}</div>`;
    el.querySelectorAll('[data-am]').forEach(b=>b.onclick=()=>amStart(b.dataset.am));el.querySelectorAll('[data-amt]').forEach(b=>b.onclick=()=>amStart(b.dataset.amt,true));return;}
  const M=AM.mod,openM=[...el.querySelectorAll('.ammus[open]')].map(x=>x.dataset.mus);
  el.innerHTML=`<div class="amhead"><button class="btn" id="amX">← ${A5(['Módulos','Modules','Módulos','Modules','Module'])}</button><div class="seg" role="group" aria-label="${M.central?A5(['Movimiento hacia','Movement towards','Movimento para','Mouvement vers','Bewegung nach']):A5(['Lado','Side','Lado','Côté','Seite'])}" ${M.rom.length?'':'hidden'}><button data-sd="R" aria-pressed="${romSide==='R'}">${A5(['Derecho','Right','Direito','Droit','Rechts'])}</button><button data-sd="L" aria-pressed="${romSide==='L'}">${A5(['Izquierdo','Left','Esquerdo','Gauche','Links'])}</button></div></div>
   <div class="amhead"><h2>${amT(M.n)}</h2><button class="btn pri" id="amTrB">▶ ${A5(['Tráiler','Trailer','Trailer','Bande-annonce','Trailer'])}</button></div>${AM.sec==='tipo'?`<p class="small">${amT(M.lead)}</p>`:''}
   <div class="amtabs" role="group" aria-label="${amT(M.n)}">${AM_SEC.filter(([k])=>(k!=='mov'||M.rom.length)&&(k!=='pz'||amPzOk(M.id))&&(k!=='ex'||!!exFor(M.id))).map(([k,n])=>`<button data-sec="${k}" aria-pressed="${k===AM.sec}">${k==='ex'?esc(E2(exFor(M.id).tab)):amT(n)}</button>`).join('')}</div>
   <div class="amlay" ${AM.sec==='pz'||AM.sec==='ex'?'hidden':''} role="group" aria-label="${A5(['Capas','Layers','Camadas','Couches','Schichten'])}">${AM_LAY.map((n,i)=>`<button data-lay="${i}" aria-pressed="${i===AM.layer}" class="${i<=AM.layer?'in':''}">${amT(n)}</button>`).join('')}</div>
   <div class="ambody">${amBody()}</div>${AM.sec==='mov'?`<p class="muted small">${M.aviso?amT(M.aviso)+' ':''}${esc(avisoMov())}</p>`:''}<p class="muted small">${A5(['Contenido educativo, pendiente de revisión profesional. No sustituye la valoración clínica.','Educational content, pending professional review. It does not replace clinical assessment.','Conteúdo educativo, aguardando revisão profissional. Não substitui a avaliação clínica.','Contenu éducatif, en attente de révision professionnelle. Il ne remplace pas l’évaluation clinique.','Lerninhalt, fachliche Prüfung steht noch aus. Ersetzt keine klinische Beurteilung.'])}</p>`;
  const on=(q,f)=>el.querySelectorAll(q).forEach(b=>b.onclick=()=>f(b));
  openM.forEach(n=>{const d=[...el.querySelectorAll('.ammus')].find(x=>x.dataset.mus===n);if(d)d.open=true;});
  $('#amX').onclick=amStop;$('#amTrB').onclick=amTrailer;on('[data-sec]',b=>amGo(b.dataset.sec));on('[data-lay]',b=>amLayer(+b.dataset.lay));on('[data-sd]',b=>{if(b.dataset.sd===romSide)return;const s=AM.sec;amSep(false);amClear();amSetCut(false);amSec([]);angle=0;AM.piv=null;setSide(b.dataset.sd);amGo(s);});
  on('[data-art]',b=>amArt(+b.dataset.art));on('[data-sep]',()=>{amClear();if(AM.layer)AM.layer=0;amApply();amSep(!AM.sep);amFit();renderAM();});
  on('[data-hue]',b=>{const h=M.huesos[+b.dataset.hue];amSep(false);amClear();amMark([h.en],'oseo',true);amLm(h.en);el.querySelectorAll('[data-hue]').forEach(x=>x.setAttribute('aria-pressed',x===b));});
  on('[data-lig]',b=>{const l=M.lig[+b.dataset.lig];if(AM.layer!==1){AM.layer=1;amApply();el.querySelectorAll('[data-lay]').forEach((x,i)=>{x.setAttribute('aria-pressed',i===1);x.classList.toggle('in',i<=1);});}amClear();amMark([l.en],'articular',true);amSee(l.en,'articular');el.querySelectorAll('[data-lig]').forEach(x=>x.setAttribute('aria-pressed',x===b));});
  on('[data-grp]',b=>{AM.grp=+b.dataset.grp;amClear();AM.layer=amLayFor(M.grupos[AM.grp].mv);amApply();amSetMove(M.grupos[AM.grp].mv,true);amRest();if(AM.sec==='mov'){AM.t=0;AM.play=true;}amFit(...amView(curM));mvLigSetup();applyAgonists();renderAM();});
  on('[data-see]',b=>{AM.key=b.dataset.see;amGo('mov');});on('[data-play]',()=>{AM.play=!AM.play;if(AM.play){const k=AM.k;AM.t=k>=.999?2.6:1.9*Math.acos(1-2*k)/Math.PI;}renderAM();});on('[data-slow]',b=>{AM.slow=!AM.slow;b.setAttribute('aria-pressed',AM.slow);});
  const kr=$('#amK');if(kr)kr.oninput=()=>{if(AM.play){AM.play=false;const b=el.querySelector('[data-play]');if(b)b.textContent='▶';}amPose(+kr.value/100);};
  const xr=$('#amXr');if(xr)xr.onchange=()=>{AM.xr=xr.checked;amApply();};
  el.querySelectorAll('.ammus').forEach(d=>d.ontoggle=()=>{amClear();const o=[...el.querySelectorAll('.ammus[open]')].map(x=>x.dataset.mus);if(o.length)amMark(o,'muscular',false);});
  on('[data-cut]',b=>{AM.cut=+b.dataset.cut;AM.cutD=M.cortes[AM.cut].d;amSetCut(true);amCutView();renderAM();});on('[data-cutv]',amCutView);
  const cd=$('#amCd');if(cd)cd.oninput=()=>{AM.cutD=+cd.value;amSetCut(true);};const ck=$('#amCk');if(ck)ck.oninput=()=>amPose(curM.rev?1-ck.value/100:ck.value/100);
  on('[data-q]',b=>{const [i,j]=b.dataset.q.split(':').map(Number);AM.ans[i]=j;renderAM();});
  if(AM.sec==='pz')amPzBind(el);if(AM.sec==='ex')exBind(el);}
/* relieves del hueso cercanos a la articulación (data/extras.json), con el miembro en reposo */
function amLm(en){const S=amCen()?'':amSide(),r=Object.values(CAT).find(x=>x[1]===en&&x[4]==='oseo'&&(!S||!x[5]||x[5]===S)&&EX.lm[x[0]]);if(!r)return;amRest();const p=amP0(),R=AM_V[AM.mod.id][1]*1.35;
  const L=EX.lm[r[0]].map(l=>[l,new V3(...l[2]).distanceTo(p)]).filter(x=>x[1]<R).sort((a,b)=>a[1]-b[1]).slice(0,isPhone()?6:12).map(x=>x[0]);if(L.length)showLm(L);amFit();}
/* gira la cámara hacia el lado de la articulación en el que está la estructura */
function amSee(en,b){const S=amSide(),m=meshes.find(x=>x.userData.c.en===en&&BS(x.userData.sys)===b&&sexOk(x.userData.sys)&&(!x.userData.c.side||x.userData.c.side===S));if(!m)return;m.geometry.computeBoundingBox();const c=m.geometry.boundingBox.getCenter(new V3()),p=AM.piv||amPivot();const dx=c.x-p.x,dz=c.z-p.z;
  if(Math.hypot(dx,dz)>.006){const a=Math.atan2(dx,dz)-orb.th;orb.T.th=orb.th+Math.atan2(Math.sin(a),Math.cos(a));orb.T.ph=1.4;}const h=AM_V[AM.mod.id][1];amCenter(p.clone(),h);}
/* ───── v173 · Taller de piezas: despiece ordenado de los huesos y las piezas articulares (rodete, cápsula, ligamentos).
   Cada pieza se aparta con userData.offT (lo anima el bucle y lo devuelve amSep(false); por eso AM.sep queda en true y AM.seps lleva las piezas).
   Textos y datos: los de artic.json; los accidentes óseos, los de extras.json (EX.lm). Textos nuevos solo en es/en (el resto, vacío: se ve el inglés). ───── */
/* módulos con varias articulaciones en el taller: nombre, articulación de artic.json (tipo), huesos y ligamentos de cada una */
const AM_PZG={hombro:[
 {n:['Glenohumeral','Glenohumeral','','',''],art:0,huesos:['Humerus','Scapula'],lig:/glenohumeral|^Glenoid labrum$|^Coracohumeral|^Transverse humeral|^Coraco-acromial/i},
 {n:['Acromioclavicular','Acromioclavicular','','',''],art:2,huesos:['Clavicle','Scapula'],lig:/acromioclavicular|^Conoid|^Trapezoid/i},
 {n:['Esternoclavicular','Sternoclavicular','','',''],art:1,huesos:['Clavicle','Manubrium of sternum','Costal cartilage of first rib'],lig:/sternoclavicular|^Costoclavicular|^Interclavicular/i}]};
/* despiece a mano, en cm y para el lado derecho: [lateral (hacia fuera del cuerpo), arriba, delante] desde el centro de las piezas articulares.
   Una tabla por módulo y grupo; lo que no está aquí se reparte en radial (amPzBuild) y se separa de lo demás. */
/* v173 (auditoría de imagen, 2026-12-04): cada ligamento se aparta hacia la cara de la cápsula que refuerza (anteriores hacia delante, posteriores hacia
   atrás) y queda a medio camino entre los dos huesos que une, para que se lea de dónde a dónde va (Kapandji II p. 32 y 36): iliofemoral (las dos porciones)
   delante, entre la espina ilíaca anteroinferior y la línea intertrocantérea; pubofemoral delante y abajo-medial; isquiofemoral detrás; ligamento de la cabeza
   entre la escotadura acetabular y la fóvea; ligamento transverso con el rodete, cerrando el anillo en la escotadura. Hombro: glenohumerales delante (cápsula
   anterior), coracohumeral arriba; acromioclavicular con el disco en la interlínea y el conoide medial y posterior al trapezoide; esternoclavicular con el disco
   entre clavícula y manubrio y el costoclavicular junto al cartílago de la 1.ª costilla (se aparta con él) */
const AM_PZT={
 cadera:[{'Femur':[8,-5,0],'Hip bone':[-1.5,0,-.5],'Acetabular labrum':[3,.5,2.5],'Ligament of head of femur':[3.5,-2.5,-.3],'Transverse acetabular ligament':[3,.5,2.5],
  'Articular capsule of hip joint':[5,6,14],'Transverse part of iliofemoral ligament':[3,-1.5,9],'Descending part of iliofemoral ligament':[4,-3,9],'Pubofemoral ligament':[-3,-4.5,8],
  'Ischiofemoral ligament':[3,-1.5,-9],'Frenula capsulae':[1,-8,-3]}],
 hombro:[{'Humerus':[9,-3,0],'Scapula':[-2,0,-1],'Glenoid labrum':[3.5,-.5,-1],'Articular capsule of glenohumeral joint':[5,-7,0],'Superior glenohumeral ligament':[3.5,1,7],
  'Middle glenohumeral ligament':[3.5,-1,8],'Inferior glenohumeral ligament':[3.5,-3.5,7],'Coracohumeral ligament':[3,3,1],'Transverse humeral ligament':[9,-3,2],'Coraco-acromial ligament':[0,4,-1]},
  {'Clavicle':[-3,2,0],'Scapula':[2,-1,-1],'Articular capsule of acromioclavicular joint':[-.5,3.5,1.5],'Acromioclavicular ligament':[-.5,5,0],'Articular disc of acromioclavicular joint':[-.5,.5,-.5],'Conoid ligament':[-3.5,-2.5,-1.5],'Trapezoid ligament':[-1,-2.5,1.5]},
  {'Clavicle':[5,2,0],'Manubrium of sternum':[-3,-1,0],'Costal cartilage of first rib':[-2,-5,0],'Articular capsule of sternoclavicular joint':[1,3,4],'Articular disc of sternoclavicular joint':[1,.5,0],
   'Anterior sternoclavicular ligament':[1,1,6],'Posterior sternoclavicular ligament':[1,1,-5],'Costoclavicular ligament':[-1.5,-3.5,0],'Interclavicular ligament':[-2,4,0]}],
 /* v173 (segunda auditoría de imagen): rodilla, tobillo, codo y muñeca a mano, con la misma regla. El hueso proximal sube, los distales bajan; cada ligamento
    queda en el hueco entre los huesos que une y se aparta hacia su cara (colaterales hacia los lados, capsulares delante o detrás); las piezas intraarticulares
    (meniscos, cruzados, discos) se quedan en el hueco, separadas entre sí. Rodilla: Kapandji II p. 102 (meniscos y sus ligamentos), 114 (laterales), 128
    (cruzados); tobillo: Neumann p. 492–496 (sindesmosis, deltoideo, colaterales laterales, subastragalina, ligamento en hamaca); codo y radiocubital distal:
    Kapandji I (PDF p. 94 y 128); muñeca: Kapandji I (PDF p. 174), filas del carpo y ligamentos extrínsecos palmares y dorsales */
 rodilla:[{'Femur':[0,4,0],'Tibia':[0,-5,0],'Fibula':[1.5,-5,0],'Patella':[0,3,7],'Anterior cruciate ligament':[.5,-.5,1.5],'Posterior cruciate ligament':[-.5,-.5,-2.5],
  'Medial meniscus':[-1.5,-2.5,0],'Lateral meniscus':[1.5,-2.5,0],'Anterior meniscotibial ligament (Medial meniscus)':[-1.5,-3.5,1],'Posterior meniscotibial ligament (Medial meniscus)':[-1.5,-3.5,-1],
  'Anterior meniscotibial ligament (Lateral meniscus)':[1.5,-3.5,1],'Posterior meniscotibial ligament (Lateral meniscus)':[1.5,-3.5,-1],'Transverse ligament of knee':[0,-2.5,1.5],
  'Meniscopatellar ligament':[0,0,5],'Infrapatellar fat pad':[0,-1.5,4.5],'Superficial part of tibial collateral ligament':[-6,-.5,.5],'Deep part of tibial collateral ligament':[-4,-.5,0],
  'Fibular collateral ligament':[5.5,-1,0],'Anterolateral ligament of knee':[5,-.5,2.5],'Popliteofibular ligament':[3.5,-3,-3],'Oblique popliteal ligament':[-.5,-.5,-5],
  'Arcuate popliteal ligament':[2,-.5,-5],'Articular capsule of knee joint':[0,-.5,-9],'Medial patellofemoral ligament':[-4,2.5,4],
  'Articular capsule of superior tibiofibular joint':[1,-5,0],'Anterior ligament of fibular head':[1,-5,1.5],'Posterior ligament of fibular head':[1,-5,-1.5]}],
 tobillo:[{'Tibia':[0,2,0],'Fibula':[1.5,2,0],'Talus':[0,-2,0],'Calcaneus':[0,-5,-1],'Navicular bone':[0,-3,2.5],'Cuboid bone':[1,-5,2.5],
  'Anterior tibiofibular ligament':[.75,2,2],'Posterior tibiofibular ligament':[.75,2,-2],'Transverse tibiofibular ligament':[0,2,-2.5],'Interosseous membrane of leg':[.75,2,0],
  'Posterior tibiotalar ligament':[-4,0,-1.5],'Tibiocalcaneal ligament':[-4,-1.5,0],'Tibionavicular ligament':[-4,-.5,2],
  'Anterior talofibular ligament':[4.5,0,2],'Calcaneofibular ligament':[4.5,-1.5,-1],'Posterior talofibular ligament':[4.5,0,-2.5],
  'Talocalcaneal interosseous ligament':[0,-3.5,0],'Lateral talocalcaneal ligament':[2,-3.5,-.5],'Medial talocalcaneal ligament':[-2,-3.5,-.5],'Posterior talocalcaneal ligament':[-.5,-3.5,-2.5],
  'Anterior talocalcaneal ligament':[.5,-3.5,1.5],'Talonavicular ligament':[0,-1.5,2],'Plantar calcaneonavicular ligament':[-1,-5.5,1.5],'Calcaneonavicular ligament':[.5,-4,2],
  'Calcaneocuboid ligament':[1,-4.5,2],'Dorsal calcaneocuboid ligament':[2,-4.5,2],'Plantar calcaneocuboid ligament':[.5,-6.5,1.5],'Long plantar ligament':[.5,-7.5,1],
  'Dorsal cuboideonavicular ligament':[.5,-3.5,3.5],'Plantar cuboideonavicular ligament':[.5,-5.5,3]}],
 codo:[{'Humerus':[0,3,0],'Ulna':[0,-3,0],'Radius':[1.5,-3,0],'Articular capsule of elbow joint':[0,1,-5],'Ulnar collateral ligament':[-3,0,0],'Radial collateral ligament':[3,0,0],
  'Annular ligament of radius':[2.5,-1.5,0],'Quadrate ligament':[1,-2.5,-1.5],'Oblique cord':[1,-3,2],'Interosseous membrane of forearm':[.75,-3,0],
  'Articular disc of distal radio-ulnar joint':[.75,-3,0],'Palmar radio-ulnar ligament':[.75,-3,1.5],'Dorsal radio-ulnar ligament':[.75,-3,-1.5]}],
 muneca:[{'Radius':[0,3,0],'Ulna':[-.8,3,0],'Scaphoid bone':[.6,-2.5,0],'Lunate bone':[0,-2.5,0],'Triquetrum bone':[-.6,-2.5,0],'Pisiform bone':[-.6,-2.5,1.5],
  'Trapezium bone':[.9,-5.5,0],'Trapezoid bone':[.45,-5.5,0],'Capitate bone':[0,-5.5,0],'Hamate bone':[-.45,-5.5,0],
  'Articular disc of distal radio-ulnar joint':[-.4,1,0],'Palmar radio-ulnar ligament':[-.4,1.5,2.5],'Dorsal radio-ulnar ligament':[-.4,1.5,-2.5],'Articular capsule of radiocarpal joint':[0,0,-6],
  'Radioscaphocapitate ligament':[.3,0,3.5],'Radiocapitate ligament':[.3,0,3.5],'Ulnocapitate ligament':[-.3,0,3.5],'Ulnolunate ligament':[-.3,0,3.5],'Ulnotriquetral ligament':[-.6,0,3],
  'Ulnopisiform ligament':[-.6,0,3.5],'Dorsal radiocarpal ligament':[0,0,-3.5],'Dorsal ulnocarpal ligament':[-.3,0,-3.5],'Ulnar collateral ligament of wrist joint':[-3,0,0],
  'Radial collateral ligament of wrist joint':[3,0,0],'Scapholunate interosseous ligament':[.3,-2.5,-1.5],'Lunotriquetral interosseous ligament':[-.3,-2.5,-1.5],'Palmar lunotriquetral ligament':[-.3,-2.5,2.5],
  'Dorsal scaphotriquetral ligament':[0,-4,-3.5],'Palmar scaphotriquetral ligament':[0,-4,3.5],'Dorsal intercarpal ligaments':[0,-4,-5],'Scaphocapitate ligament':[.3,-4,3],
  'Triquetrocapitate ligament':[-.3,-4,3],'Triquetrohamate ligament':[-.5,-4,3],'Scaphotrapeziotrapezoidal ligament':[.9,-4,2.5],'Radiate carpal ligament':[0,-4.5,4.5],
  'Capitohamate interosseous ligament':[-.2,-5.5,-1.5],'Palmar capitohamate ligament':[-.2,-5.5,2.5],'Trapeziotrapezoidal interosseous ligament':[.7,-5.5,-1.5],
  'Trapezoideocapitate interosseous ligament':[.2,-5.5,-1.5],'Palmar trapezoideocapitate ligament':[.2,-5.5,2.5],'Pisotriquetral ligament':[-.6,-2.5,3],'Pisohamate ligament':[-.5,-4,3.5],
  'Pisometacarpal ligament':[-.6,-6,3.5],'Dorsal carpometacarpal ligaments':[0,-7.5,-2.5],'Palmar carpometacarpal ligaments':[0,-7.5,2.5],'Dorsal metacarpal ligaments':[0,-8.5,-2.5],
  'Palmar metacarpal ligaments':[0,-8.5,2.5],'Interosseous metacarpal ligaments':[0,-8.5,0]}]};
/* desde dónde se mira cada pieza al tocarla (lado derecho; th 0 delante, −1,57 lado, 3,14 detrás; ph desde la vertical, >1,57 desde abajo) */
const AM_PZV={cadera:{'Acetabular labrum':[-1.2,1.55],'Ligament of head of femur':[0,1.85],'Transverse acetabular ligament':[-.4,1.95],'Articular capsule of hip joint':[-.5,1.3],
  'Transverse part of iliofemoral ligament':[-.6,1.4],'Descending part of iliofemoral ligament':[-.6,1.4],'Pubofemoral ligament':[.5,1.55],'Ischiofemoral ligament':[3.14,1.45],'Frenula capsulae':[-.8,1.7]},
 hombro:{'Glenoid labrum':[-1.3,1.5],'Articular capsule of glenohumeral joint':[-.5,1.6],'Superior glenohumeral ligament':[-.3,1.4],'Middle glenohumeral ligament':[-.3,1.45],'Inferior glenohumeral ligament':[-.3,1.6],
  'Coracohumeral ligament':[-.5,1.0],'Transverse humeral ligament':[-.3,1.45],'Coraco-acromial ligament':[-.6,.9],'Articular disc of acromioclavicular joint':[-.4,.75],'Articular capsule of acromioclavicular joint':[-.4,.8],
  'Acromioclavicular ligament':[-.4,.6],'Conoid ligament':[-.2,1.75],'Trapezoid ligament':[-.2,1.75],'Articular disc of sternoclavicular joint':[.6,1.4],'Articular capsule of sternoclavicular joint':[.5,1.4],
  'Anterior sternoclavicular ligament':[.4,1.4],'Posterior sternoclavicular ligament':[2.6,1.4],'Costoclavicular ligament':[.4,1.8],'Interclavicular ligament':[.2,1.1]}};
/* en los módulos sin tabla solo se apartan los huesos y las piezas que están entre ellos (rodetes, discos, meniscos); los ligamentos se quedan en su sitio */
const AM_PZM=/labrum|disc|menisc|symphys/i;
/* accidentes óseos (nombre inglés de EX.lm) que se enlazan desde la ficha de cada hueso; si un hueso no está, se usan los más cercanos de EX.lm */
const AM_PZA={cadera:{'Hip bone':['Acetabulum','Lunate surface','Acetabular fossa','Acetabular notch','Acetabular margin','Anterior inferior iliac spine','Supra-acetabular groove'],
  'Femur':['Head of femur','Fovea for ligament of head of femur','Neck of femur','Greater trochanter','Lesser trochanter','Intertrochanteric line','Intertrochanteric crest']},
 hombro:{'Humerus':['Head of humerus','Anatomical neck of humerus','Surgical neck of humerus','Greater tubercle','Lesser tubercle','Intertubercular sulcus'],
  'Scapula':['Glenoid fossa','Supraglenoid tubercle','Infraglenoid tubercle','Coracoid process','Acromion','Neck of scapula']}};
const amPzGroups=()=>AM_PZG[AM.mod.id]||[{n:null,art:Math.max(0,AM.art),huesos:null,lig:null}];
/* muñeca: sin metacarpianos en el módulo, sus ligamentos (carpometacarpianos, metacarpianos, pisometacarpiano) no se enseñan en Piezas: flotaban como una nube de puntos (tercera auditoría) */
/* muñeca: de lado puro los ligamentos (láminas) se ven de canto; se mira a tres cuartos desde el lado radial */
const AM_PZLADO={muneca:-1.15,tobillo:-.95};
/* tobillo: con tantas piezas pequeñas no se rotulan todas; se rotulan los huesos y los ligamentos principales (deltoideo medial, colaterales laterales y sindesmosis) */
const AM_PZLAB={muneca:/^(Radius|Ulna|(Scaphoid|Lunate|Triquetrum|Pisiform|Capitate|Hamate|Trapezium|Trapezoid) bone)$|^Articular disc of distal radio-ulnar joint$|^(Ulnar|Radial) collateral ligament of wrist joint$|^(Dorsal radiocarpal|Radioscaphocapitate|Scapholunate interosseous|Lunotriquetral interosseous) ligament$/,tobillo:/^(Tibia|Fibula|Talus|Calcaneus)$|^(Posterior tibiotalar|Tibiocalcaneal|Tibionavicular|Anterior talofibular|Calcaneofibular|Posterior talofibular|Anterior tibiofibular|Posterior tibiofibular|Transverse tibiofibular) ligament$/};
const AM_PZX={muneca:/metacarp/i};
/* v173 (AUDITORIA9): la rodilla tiene 27 piezas y con todos los rótulos a la vez no se emparejaban caja y punto (abanicos de líneas, cajas lejos).
   Rótulos por familias, una a la vez (cada una en su lado, medial o lateral, porque cada rótulo va a la columna de su punto), o «Todas»: como
   mucho AM_PZMAX con caja, las piezas que más se ven en pantalla, y las demás solo con su punto (al tocar la pieza sale su rótulo y su ficha) */
const AM_PZFAM={rodilla:[[['Huesos','Bones','','',''],/^(Femur|Tibia|Patella|Fibula)$/],[['Cruzados y meniscos','Cruciates and menisci','','',''],/cruciate|menisc|^Transverse ligament of knee$/i],
 [['Colaterales y cápsula','Collaterals and capsule','','',''],/collateral|^Articular capsule of knee joint$|anterolateral|patellofemoral|fat pad/i],[['Posteriores y peroné','Posterior and fibular','','',''],/popliteal|popliteofibular|tibiofibular|fibular head/i]]},AM_PZMAX=12;
const amPzFam=()=>{const F=AM_PZFAM[AM.mod&&AM.mod.id],i=AM.pz.fam;return F&&i>=0?F[i]:null;};
/* v173 (AUDITORIA10): en el teléfono, el tobillo (11–12 rótulos en una columna de 148 px bajo la que caen los puntos: cruces y líneas por cajas) enseña como mucho 7 con caja: los huesos y las piezas que más se ven;
   el resto, su punto (anillo, se toca para ver su nombre) */
function amPzMax(){if(!(AM.on&&AM.sec==='pz'&&AM.pz.lab))return 0;if(AM_PZFAM[AM.mod.id])return amPzFam()?0:AM_PZMAX;return isPhone()?AM_PZMAXP[AM.mod.id]||0:0;}
const AM_PZMAXP={tobillo:8};/* v173 (AUDITORIA18): 7 → 8 en el tobillo del teléfono: con 7 (6 cajas, una plaza la guarda el anillo del peroneoastragalino posterior) se quedaba sin nombre la porción tibionavicular y ninguna porción del deltoideo tenía nombre (Neumann, pág. 493) */
/* v173 (AUDITORIA15): rango clínico de las piezas que conservan su caja antes que las demás (por debajo de AM_PZPRI, por encima del área visible) y que pasan a anillo las últimas: cápsula de la cadera, ligamentos sacroilíaco posterior, sacrotuberoso y sacroespinoso */
const AM_PZRNK={tobillo:/^Tibionavicular ligament$/,/* v173 (AUDITORIA18): la porción tibionavicular del deltoideo conserva su caja en los conflictos */rodilla:/^Lateral meniscus$/,/* v173 (AUDITORIA17): el menisco lateral conserva su caja antes que el anterolateral o el femoropatelar medial (en c3 quedaba sin nombre en todo el teléfono) */cadera:/^(Articular capsule of hip joint|(Transverse|Descending) part of iliofemoral ligament)$/,/* v173 (AUDITORIA16): el iliofemoral (las dos porciones) es de rango clínico, por encima del pubofemoral (Neumann, pág. 405: uno de los ligamentos más gruesos y fuertes del cuerpo) */pelvis:/^(Posterior sacro-iliac|Sacrotuberous|Sacrospinous) ligament$/};
const AM_PZPRI={tobillo:/^(Anterior talofibular|Calcaneofibular) ligament$/};
function amPzSelM(){const P=AM.pz,s=P.sel,ms=s&&P.pm.get(s.b+'|'+s.en);return ms?ms[0]:null;}
const amPzG=()=>{const G=amPzGroups();return G[Math.min(AM.pz.g,G.length-1)];};
/* piezas del grupo: huesos del módulo y todas las de «lig» (rodete, cápsula, ligamentos, discos) */
function amPzList(){const M=AM.mod,g=amPzG();return (g.huesos?g.huesos.map(en=>({en,b:'oseo',t:(M.huesos.find(x=>x.en===en)||{}).t})):M.huesos.map(h=>({en:h.en,b:'oseo',t:h.t}))).concat(M.lig.filter(l=>(!g.lig||g.lig.test(l.en))&&!(AM_PZX[M.id]&&AM_PZX[M.id].test(l.en))).map(l=>({en:l.en,b:'articular',t:l.f})));}
function amPzBuild(){const M=AM.mod,P=AM.pz,id=M.id,H=AM_V[id][1],sx=romSide==='L'?1:-1,cen=amCen(),T=(AM_PZT[id]||[])[P.g]||{},K=cen?AM_CEN[id][2]:null,off=new Map(),pm=new Map(),rec=[];
  for(const p of amPzList()){const ms=meshes.filter(m=>m.userData.c.en===p.en&&BS(m.userData.sys)===p.b&&sexOk(m.userData.sys)&&amOwn(m.userData.c)).sort(amIdCmp);/* v173 (AUDITORIA17): por id (el orden de «meshes» cambia con el orden de carga; en la pelvis el rótulo del intercornual iba a un lado u otro según la sesión) */if(!ms.length)continue;pm.set(p.b+'|'+p.en,ms);ms.forEach(m=>{m.geometry.computeBoundingBox();rec.push({m,p,c:m.geometry.boundingBox.getCenter(new V3()),r:m.geometry.boundingBox.getSize(new V3()).length()*.35});});}
  const lg=rec.filter(x=>x.p.b==='articular'),O=cen?amP0().clone():(lg.length?lg.reduce((a,x)=>a.add(x.c),new V3()).divideScalar(lg.length):(AM.piv||amPivot()).clone());
  const rad=(c,r)=>{const u=c.clone().sub(O);if(u.length()<.012)u.set(sx,.35,.6);return u.normalize().multiplyScalar(r);};
  const dB=new V3(...(id==='hombro'||id==='cadera'?[sx*1.4,-.4,0]:id==='dedospie'?[0,0,.6]:id==='pulgar'?[sx*.5,-.5,0]:[0,-(id==='dedos'?.5:1),0])).normalize().multiplyScalar(.42*H),rx=AM_V[id][2];
  for(const x of rec){const {m,p,c}=x,t=T[p.en];let o;
    if(t){o=new V3(t[0]*sx,t[1],t[2]).multiplyScalar(.01);x.fx=true;}
    else if(cen){const v=c.clone().sub(O);if(p.b==='oseo'){if(id==='atm')o=/^(Mandible$|Lower )/.test(p.en)?new V3(0,-.022,0):new V3();else{if(id==='cervical'&&AM_CRA.test(p.en))v.set(0,.075,0);o=id==='pelvis'&&!/^(Hip bone|Femur)$/.test(p.en)?new V3():new V3(v.x*K[0],v.y*K[1],v.z*K[2]);}}
      else if(!AM_PZM.test(p.en)){o=new V3();x.fx=true;}/* v173 (auditoría): los ligamentos de la columna, el tórax, la pelvis y la ATM se quedan en su sitio */
      else{o=id==='atm'?rad(c,.025):new V3(v.x*K[0],v.y*K[1],v.z*K[2]).clampLength(0,.08);if(o.length()<.004)o=rad(c,.02);}}
    else if(p.b==='oseo'){const pt=skPartOf(m);o=rx.test(p.en)||rx.test(pt)?dB.clone():id==='rodilla'&&/^pat_/.test(pt)?new V3(0,0,.035):new V3();}
    else if(!AM_PZM.test(p.en)){o=new V3();x.fx=true;}/* v173 (auditoría): sin tabla, ligamentos y cápsula se quedan en su sitio (se pueden tocar); rodetes, discos y meniscos van a
      mitad del camino del hueso distal, así quedan en el hueco entre las superficies (antes salían en radial, lejos de la articulación) */
    else{o=dB.clone().multiplyScalar(.5);x.fx=true;}
    x.o=o;off.set(m,o);}
  /* las piezas sin tabla se apartan entre sí hasta que sus esferas no se tocan */
  const S=rec.filter(x=>!x.fx&&x.p.b==='articular'&&(!cen||id==='atm')&&x.r<.06);for(let it=0;it<40;it++){let mv=false;for(let i=0;i<S.length;i++)for(let j=i+1;j<S.length;j++){const a=S[i],b=S[j],d=b.c.clone().add(b.o).sub(a.c.clone().add(a.o)),l=d.length(),need=a.r+b.r+.004;
    if(l<need){if(l<1e-5)d.set(sx,.3,.5);d.normalize();const e=(need-l)/2;a.o.addScaledVector(d,-e);b.o.addScaledVector(d,e);mv=true;}}if(!mv)break;}
  /* encuadre: caja de los centros de las piezas ya separadas (los huesos largos cuentan por su centro, no por su tamaño) */
  const bx=new THREE.Box3(),w=new V3(),pt=x=>w.copy(x.c).sub(O).clampLength(0,x.p.b==='oseo'?.05:.12).add(O).add(x.o);for(const x of rec)bx.expandByPoint(pt(x));const C1=bx.isEmpty()?O.clone():bx.getCenter(new V3());let R=0;for(const x of rec)R=Math.max(R,pt(x).distanceTo(C1)+Math.min(x.r,.03));
  Object.assign(P,{off,pm,O,R,C1,ms:[...off.keys()]});}
function amPzK(k){const P=AM.pz;P.k=k;if(P.hide){P.hide=null;amPzIso();}for(const [m,o] of P.off)m.userData.offT=o.clone().multiplyScalar(k);AM.sep=true;AM.seps=P.ms;amPzFit();if(P.lm!=null)amPzLmDraw();
  const v=$('#amPkv');if(v)v.textContent=Math.round(k*100)+' %';const b=$('#amPkb');if(b)b.textContent=amPzBT();const s=$('#amPk');if(s&&+s.value!==Math.round(k*100))s.value=Math.round(k*100);/* v173: el deslizador sigue al despiece aunque se cambie desde el código */}
const amPzBT=()=>AM.pz.k>.5?A5(['Juntar','Bring together','','','']):A5(['Separar todo','Separate all','','','']);
/* el encuadre sigue al centro de las piezas separadas; th/ph solo para cambiar de vista (0 delante, ∓1,57 lado, 3,14 detrás) */
function amPzFit(th,ph){const P=AM.pz;if(!P.O)return;const H=AM_V[AM.mod.id][1],c=P.O.clone().addScaledVector(P.C1.clone().sub(P.O),P.k),h=Math.max(H*.62,H*.62*(1-P.k)+(P.R+.015)*P.k);
  if(th!=null){orb.T.th=romSide==='L'&&!amCen()?-th:th;orb.T.ph=ph==null?1.4:ph;const a=orb.T.th-orb.th;orb.T.th=orb.th+Math.atan2(Math.sin(a),Math.cos(a));}amCenter(c,h,amPzFO());}
/* v173 (auditoría): en el taller el modelo llena más la zona visible, sobre todo en el teléfono, y la cámara puede acercarse más a una pieza pequeña */
const amPzFO=dmin=>({kf:isPhone()?.47:.4,dmin:dmin||.18});
function amPzView(th,ph){const a=(romSide==='L'&&!amCen()?-th:th)-orb.th;orb.T.th=orb.th+Math.atan2(Math.sin(a),Math.cos(a));orb.T.ph=ph;}
function amPzEnter(){const P=AM.pz;P.sel=null;P.hide=null;P.solo=false;P.lm=null;if(P.lab==null)P.lab=!isPhone()&&(amPzList().length<=16||!!AM_PZLAB[AM.mod.id]);/* con muchas piezas, sin rótulos hasta que se pidan. v173 (segunda auditoría): en el teléfono, nunca de entrada: once rótulos en 200 px tapaban el modelo; al tocar una pieza sale el suyo */P.g=Math.min(P.g,amPzGroups().length-1);amPzBuild();amPzK(P.k);amPzFit(-.5,1.4);amPzLabels();amPzSettle();}
/* v173 (AUDITORIA9): al entrar en «Piezas» desde «Tipo» con el movimiento parado a medias (rodilla en flexión), la postura de reposo se coloca
   uno o varios fotogramas después y el centro de las piezas (P.O) quedaba donde estaba la articulación flexionada: el encuadre miraba al fémur
   entero y la rodilla quedaba abajo (en el teléfono, detrás de la hoja). Se vuelve a medir durante 1,2 s y, si la articulación se ha movido
   más de 4 mm, se recalcula el despiece y el encuadre (sin cambiar el lado desde el que se mira) */
function amPzSettle(){const P=AM.pz,id=AM.mod.id,g=P.g;let n=0;const f=()=>{if(!AM.on||AM.sec!=='pz'||!AM.mod||AM.mod.id!==id||AM.pz!==P||P.g!==g)return;
  const O0=P.O&&P.O.clone();amPzBuild();if(O0&&P.O.distanceTo(O0)>.004){const s=P.sel;amPzK(P.k);if(s)amPzFocus();}if(++n<4)setTimeout(f,300);};setTimeout(f,300);}
function amPzGroup(i){const P=AM.pz;AM.sep&&amSep(false);amClear();P.g=i;P.sel=null;P.hide=null;P.solo=false;P.lm=null;amApply();amPzBuild();amPzK(P.k);amPzFit(-.5,1.4);amPzLabels();renderAM();}
/* rótulos de todas las piezas (se pueden quitar): cada uno sale de un vértice de su pieza y la acompaña al separarla */
function amPzLabels(){const P=AM.pz;if(!P.lab||P.solo)return;for(const [key,ms] of P.pm){const m=ms[0],b=key.slice(0,key.indexOf('|'));if(PINS.some(Q=>Q.m===m))continue;if(AM_PZLAB[AM.mod.id]&&!AM_PZLAB[AM.mod.id].test(key.slice(key.indexOf('|')+1)))continue;const F=amPzFam();if(F&&!F[1].test(key.slice(key.indexOf('|')+1)))continue;m.userData.pinTxt=m.userData.c.es;m.userData.pinShort=true;const a=PINS.length,i=amAnchor(m,b);addPin(m,new V3().fromBufferAttribute(m.geometry.attributes.position,i));
    if(PINS.length>a){const Q=PINS[PINS.length-1];Q.amI=i;Q.amB=b;Q.amG=m.geometry;Q.amN=m.geometry.attributes.position.count;AM.pins.push(Q);}}}
/* v173 (tercera auditoría): un rótulo de una pieza que queda detrás de un hueso (visto desde la cámara) no se enseña: señalaría el hueso de delante. Se comprueba con un rayo cámara→ancla contra los huesos de las piezas, como mucho cada 0,35 s */
const AM_RC=new THREE.Raycaster();
/* v173 (AUDITORIA7): en el tórax (todas las secciones) las vértebras T1–T7 quedan detrás del esternón y las costillas vistas de frente: su punto se dibujaba sobre el esternón. Se oculta el rótulo si el esternón, las costillas o sus cartílagos están delante */
const AM_TXOC=/sternum|xiphoid|costal cartilage|^(First|Second|Third|Fourth|Fifth|Sixth|Seventh|Eighth|Ninth|Tenth|Eleventh|Twelfth) rib|^Ribs?\b|^Clavicle/i;
function amPzOcc(P){const Z=AM.pz,tx=AM.on&&AM.sec!=='pz'&&AM.mod&&AM.mod.id==='torax'&&P.amB;if(!tx&&(!AM.on||AM.sec!=='pz'||!Z||!Z.pm))return false;const t=performance.now();if(P.occT&&(t-P.occT<350||PLY.rf>2))return !!P.occ;P.occT=t;PLY.rf++;/* v173 (AUDITORIA9): como mucho 3 rayos por fotograma, compartido con pinCanto */
  const bs=[];if(tx){for(const m of meshes)if(m!==P.m&&m.visible&&BS(m.userData.sys)==='oseo'&&AM_TXOC.test(m.userData.c.en))bs.push(m);}else for(const [k,ms] of Z.pm)if(k.startsWith('oseo|'))for(const m of ms)if(m!==P.m&&m.visible)bs.push(m);
  const w=kpL2W(P.m,P.local.clone()),o=camera.position,d=w.clone().sub(o),L=d.length();AM_RC.set(o,d.normalize());AM_RC.near=0;AM_RC.far=Math.max(0,L-.012);
  P.occ=bs.length>0&&AM_RC.intersectObjects(bs,false).length>0;return P.occ;}
function amPzIso(){const P=AM.pz;if(P.solo&&P.sel){const ms=P.pm.get(P.sel.b+'|'+P.sel.en)||[];isoOnly=true;isoSet=new Set(ms.map(m=>m.userData.c.id));applySystems();}else amApply();}
/* resalta la pieza, la encuadra (las articulares, además, se miran por el lado en que han quedado) y abre su ficha */
function amPzSel(en,b){const P=AM.pz;amClear();P.lm=null;P.hide=null;P.sel=en?{en,b}:null;if(en){amMark([en],b,true);amPzFocus();}amPzLabels();amPzIso();amPzRefresh();const f=$('#amPzF');if(f&&en)f.scrollIntoView({block:'nearest'});}
function amPzFocus(){const P=AM.pz,s=P.sel,ms=s&&P.pm.get(s.b+'|'+s.en);if(!ms)return;const bx=new THREE.Box3();for(const m of ms)bx.union(new THREE.Box3().copy(m.geometry.boundingBox).translate(P.off.get(m).clone().multiplyScalar(P.k)));
  const c=bx.getCenter(new V3()),sz=bx.getSize(new V3()).length(),dx=c.x-P.O.x,dz=c.z-P.O.z,lg=s.b==='oseo'&&!amCen(),h=lg?.11:Math.max(.075,sz*1.1);if(lg)c.copy(P.O).add(P.off.get(ms[0]).clone().multiplyScalar(P.k));/* los huesos largos: se mira su extremo articular */
  const V=(AM_PZV[AM.mod.id]||{})[s.en];/* v173: cada pieza de la cadera y del hombro se mira desde la cara que la enseña (tabla AM_PZV) */
  if(V)amPzView(V[0],V[1]);else if(s.b==='articular'&&P.k>.15&&Math.hypot(dx,dz)>.02){const a=Math.atan2(dx,dz)-orb.th;orb.T.th=orb.th+Math.atan2(Math.sin(a),Math.cos(a));orb.T.ph=1.4;}amCenter(c,h,amPzFO(.17));amPzHide(c,ms,Math.max(.01,Math.min(.025,sz*.25)),.02);}
/* accidentes del hueso seleccionado: los de la tabla o, si no hay, los más cercanos a la articulación */
function amPzLms(){const P=AM.pz,s=P.sel;if(!s||s.b!=='oseo')return null;const S=amCen()?'':amSide(),r=Object.values(CAT).find(x=>x[1]===s.en&&x[4]==='oseo'&&(!S||!x[5]||x[5]===S)&&EX.lm[x[0]]);if(!r)return null;
  const ms=P.pm.get('oseo|'+s.en)||[],m=ms.find(x=>x.userData.c.id===r[0])||ms[0],A=(AM_PZA[AM.mod.id]||{})[s.en],all=EX.lm[r[0]];
  const L=A?A.map(n=>all.find(l=>l[1]===n)).filter(Boolean):all.map(l=>[l,new V3(...l[2]).distanceTo(P.O)]).filter(x=>x[1]<AM_V[AM.mod.id][1]*1.35).sort((a,b)=>a[1]-b[1]).slice(0,6).map(x=>x[0]);
  return L.length&&m?{L,m}:null;}
function amPzLmShow(i){AM.pz.lm=i;amPzLmDraw();amPzLmFocus();const f=$('#amPzF');if(f)f.querySelectorAll('[data-pzl]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.pzl===(i==null?'all':String(i))));}
function amPzLmDraw(){const P=AM.pz,r=amPzLms();if(!r){clearLm();return;}const o=P.off.get(r.m).clone().multiplyScalar(P.k),L=(P.lm==='all'||P.lm==null?r.L:[r.L[P.lm]]).filter(Boolean).map(l=>{const q=l.slice();q[2]=[l[2][0]+o.x,l[2][1]+o.y,l[2][2]+o.z];return q;});if(L.length)showLm(L);}
/* v173 (auditoría): un accidente se mira desde fuera del hueso, en la dirección media de las normales de la superficie alrededor del punto
   (el acetábulo, desde su cara lateral y con la cavidad a la vista) */
function amPzLmFocus(){const P=AM.pz,r=amPzLms();if(!r||typeof P.lm!=='number')return;const l=r.L[P.lm];if(!l)return;const o=P.off.get(r.m).clone().multiplyScalar(P.k),g=r.m.geometry,A=g.attributes.position,N=g.attributes.normal;if(!N)return;
  const q=new V3(...l[2]),p=q.clone().add(o),u=new V3(),v=new V3();for(const R of [.015,.03]){for(let i=0;i<A.count;i++){v.fromBufferAttribute(A,i);if(v.distanceTo(q)<R)u.add(v.fromBufferAttribute(N,i));}if(u.length()>1e-6)break;}if(u.length()<1e-6)return;u.normalize();
  const a=Math.atan2(u.x,u.z)-orb.th;orb.T.th=orb.th+Math.atan2(Math.sin(a),Math.cos(a));orb.T.ph=Math.min(2.2,Math.max(.6,Math.acos(Math.max(-1,Math.min(1,u.y)))));amCenter(p,.06,amPzFO(.14));amPzHide(p,P.pm.get('oseo|'+P.sel.en)||[r.m],.012,.01);amPzIso();amPzRefresh();}
/* v173 (segunda auditoría de imagen): si otra pieza queda entre la cámara y lo que se mira (el coxal delante de la fóvea, vista a través del agujero obturador;
   las dos porciones del iliofemoral delante del ligamento transverso), se oculta mientras se mira esa pieza o ese accidente y la ficha lo dice. Se cuentan
   los vértices de cada pieza que caen en un cilindro entre el punto y la cámara, a partir de 1–2 cm (las vecinas, como el rodete junto al transverso, se quedan) (dirección final orb.T); se vuelve a mostrar al elegir otra cosa o mover el despiece */
function amPzHide(p,keep,r,t0){const P=AM.pz,th=orb.T.th,ph=orb.T.ph,d=new V3(Math.sin(ph)*Math.sin(th),Math.cos(ph),Math.sin(ph)*Math.cos(th)),K=new Set(keep),H=new Set(),v=new V3(),w=new V3();
  for(const m of P.ms){if(K.has(m)||!m.visible)continue;const o=(P.off.get(m)||new V3()).clone().multiplyScalar(P.k),A=m.geometry.attributes.position,st=Math.max(1,A.count/1500|0);let n=0;
    for(let i=0;i<A.count&&n<3;i+=st){v.fromBufferAttribute(A,i).add(o).sub(p);const t=v.dot(d);if(t<t0||t>.6)continue;w.copy(d).multiplyScalar(t);if(v.distanceTo(w)<r)n++;}if(n>=3)H.add(m.userData.c.id);}
  P.hide=H.size?H:null;}
function amPzTap(m){amPzSel(m.userData.c.en,BS(m.userData.sys));}
/* ── tarjeta ── */
/* v173: una pieza sin texto en artic.json (el cartílago de la 1.ª costilla) usa la descripción de su ficha general (info.json) */
function amPzInfo(r){if(!r)return '';if(!INFO_READY){loadInfoMain();return '';}const i=infoFor({id:r[0],en:r[1],sys:r[4]}),d=i&&i.d&&(i.d.descripcion||i.d.funcion);return d?`<p>${esc(d)}</p>`:'';}
function amPzFicha(){const P=AM.pz,s=P.sel,tx=['Toca una pieza de la lista o del modelo para ver su ficha.','Tap a part in the list or on the model to see its card.','','',''];if(!s)return `<p class="small muted">${amT(tx)}</p>`;
  const r=Object.values(CAT).find(x=>x[1]===s.en&&x[4]===s.b&&(amCen()||!x[5]||x[5]===amSide())),p=amPzList().find(x=>x.en===s.en&&x.b===s.b),nm=r?nameL(r):s.en,otros=r?[r[2],r[1],r[3]].filter((x,i,a)=>x&&x!==nm&&a.indexOf(x)===i):[],lm=amPzLms();
  return `<div class="amfi"><h3>${esc(nm)}</h3>${otros.length?`<p class="small muted">${otros.map(esc).join(' · ')}</p>`:''}${p&&p.t?`<p>${amT(p.t)}</p>`:amPzInfo(r)}
   <div class="row"><button class="btn" data-pzs="1" aria-pressed="${P.solo}">${A5(['Solo esta','Only this','','',''])}</button><button class="btn" data-pzs="0" aria-pressed="${!P.solo}">${A5(['Todas','All','','',''])}</button></div>${P.hide&&!P.solo?`<p class="small muted">${A5(['Ocultas para que se vea: ','Hidden so that it can be seen: ','','',''])}${[...new Set([...P.hide].map(id=>{const r=CAT[id];return r?nameL(r):id;}))].map(esc).join(', ')} <button class="link" data-pzh>${A5(['Mostrar','Show','','',''])}</button></p>`:''}
   ${lm?`<h4>${A5(['Accidentes óseos','Bone landmarks','','',''])}</h4><div class="chips">${lm.L.map((l,i)=>`<button data-pzl="${i}" aria-pressed="${P.lm===i}">${esc(lmT(l))}</button>`).join('')}<button data-pzl="all" aria-pressed="${P.lm==='all'}">${A5(['Todos','All','','',''])}</button></div>`:''}</div>`;}
function amPzBody(){const M=AM.mod,P=AM.pz,G=amPzGroups(),g=amPzG(),a=M.arts[g.art]||M.arts[0],L=amPzList(),row=p=>`<button class="amrow" data-pz="${p.b}|${esc(p.en)}" aria-pressed="${!!P.sel&&P.sel.b===p.b&&P.sel.en===p.en}"><b>${esc(amName(p.en,p.b))}</b></button>`;
  const V=[[0,['Delante','Front','','','']],[AM_PZLADO[AM.mod.id]||-1.57,['Lado','Side','','','']],[3.14,['Detrás','Back','','','']]];
  return (G.length>1?`<div class="chips">${G.map((x,i)=>`<button data-pzg="${i}" aria-pressed="${i===P.g}">${amT(x.n)}</button>`).join('')}</div>`:'')
   +`<div class="amart amtype"><b>${amT(a.n)}</b><em>${amT(a.tipo)}</em><span class="amgl">${a.gl?a.gl+' '+(a.gl===1?A5(['grado de libertad','degree of freedom','','','']):A5(['grados de libertad','degrees of freedom','','','']))+'':A5(['Solo juego articular','Joint play only','Apenas jogo articular','Jeu articulaire seulement','Nur Gelenkspiel'])}</span><small><b>${A5(['Superficies','Surfaces','Superfícies','Surfaces','Gelenkflächen'])}:</b> ${amT(a.sup)}</small></div>`
   +`<div class="amctl"><button class="btn" id="amPkb" data-pzb>${amPzBT()}</button><input type="range" id="amPk" min="0" max="100" value="${Math.round(P.k*100)}" aria-label="${A5(['Separación de las piezas','Separation of the parts','','',''])}"><b id="amPkv" class="mono">${Math.round(P.k*100)} %</b></div>`
   +`<div class="chips">${V.map(([t,n])=>`<button data-pzv="${t}">${amT(n)}</button>`).join('')}</div><label class="chk"><input type="checkbox" id="amPzLab" ${P.lab?'checked':''}> ${A5(['Rótulos de las piezas','Part labels','','',''])}</label>`
   +(AM_PZFAM[M.id]?`<div class="chips" role="group" aria-label="${A5(['Rótulos por familias','Labels by family','','',''])}">${[[-1,['Todas','All','','','']],...AM_PZFAM[M.id].map((x,i)=>[i,x[0]])].map(([i,n])=>`<button data-pzf="${i}" aria-pressed="${P.lab&&P.fam===i}">${amT(n)}</button>`).join('')}</div><p class="small muted">${A5(['Con «Todas» salen los 12 rótulos de las piezas que más se ven; toca una pieza para ver su nombre.','With “All”, the 12 most visible parts are labelled; tap a part to see its name.','','',''])}</p>`:'')
   +`<div id="amPzF">${amPzFicha()}</div>`
   +`<h3>${A5(['Huesos','Bones','Ossos','Os','Knochen'])}</h3>${L.filter(p=>p.b==='oseo').map(row).join('')}<h3>${A5(['Piezas articulares','Joint parts','','',''])}</h3>${L.filter(p=>p.b!=='oseo').map(row).join('')||`<p class="small muted">${A5(['Esta articulación no tiene piezas articulares en el modelo.','This joint has no joint parts in the model.','','',''])}</p>`}`;}
function amPzRefresh(){const el=$('#artCard'),f=$('#amPzF'),P=AM.pz;if(!el||!f)return;f.innerHTML=amPzFicha();el.querySelectorAll('[data-pz]').forEach(b=>b.setAttribute('aria-pressed',!!P.sel&&b.dataset.pz===P.sel.b+'|'+P.sel.en));amPzBindF(f);}
function amPzBindF(f){const h=f.querySelector('[data-pzh]');if(h)h.onclick=()=>{AM.pz.hide=null;amPzIso();amPzRefresh();};f.querySelectorAll('[data-pzs]').forEach(b=>b.onclick=()=>{AM.pz.solo=b.dataset.pzs==='1';amPzIso();amPzRefresh();});f.querySelectorAll('[data-pzl]').forEach(b=>b.onclick=()=>amPzLmShow(b.dataset.pzl==='all'?'all':+b.dataset.pzl));}
function amPzBind(el){const on=(q,f)=>el.querySelectorAll(q).forEach(b=>b.onclick=()=>f(b)),k=$('#amPk');if(k)k.oninput=()=>amPzK(+k.value/100);
  on('[data-pzb]',()=>{const v=AM.pz.k>.5?0:1,s=$('#amPk');if(s)s.value=v*100;amPzK(v);});on('[data-pzv]',b=>amPzFit(+b.dataset.pzv,1.4));const lb=$('#amPzLab');if(lb)lb.onchange=()=>{AM.pz.lab=lb.checked;const s=AM.pz.sel;amClear();if(s)amMark([s.en],s.b,true);amPzLabels();el.querySelectorAll('[data-pzf]').forEach(x=>x.setAttribute('aria-pressed',AM.pz.lab&&+x.dataset.pzf===AM.pz.fam));};on('[data-pzg]',b=>amPzGroup(+b.dataset.pzg));
  on('[data-pzf]',b=>{const P=AM.pz;P.fam=+b.dataset.pzf;P.lab=true;if(lb)lb.checked=true;const s=P.sel;amClear();if(s)amMark([s.en],s.b,true);amPzLabels();el.querySelectorAll('[data-pzf]').forEach(x=>x.setAttribute('aria-pressed',x===b));});
  on('[data-pz]',b=>{const i=b.dataset.pz.indexOf('|');amPzSel(b.dataset.pz.slice(i+1),b.dataset.pz.slice(0,i));});const f=$('#amPzF');if(f)amPzBindF(f);}
setTimeout(()=>amLoad().then(()=>{renderAM();amLinkTxt();exLoad().then(()=>{if(AM.on)renderAM();}).catch(()=>{});}).catch(()=>{const el=$('#artCard');if(el)el.hidden=true;}),0);
/* ───── v173 · Módulos explicativos (data/explica.json): pestaña dentro de un módulo de articulaciones (mano: «dedos» y «pulgar») con un
   reproductor por planos: cámara animada, piezas que se ven, colores propios (u.ex: exag naranja, ext naranja claro, an azul, exp nacarado,
   exo dorado, exn amarillo, exf fantasma al 15 %), rótulos, subtítulos y voz. La postura sale del simulador: pose libre por articulación
   (exMove crea un movimiento con helpFn, como fingAll) y applyPose; aquí no hay otra biomecánica. Pendiente de revisión profesional. ───── */
var EXP={on:false,d:null,e:null,i:0,t:0,play:false,man:false,vox:false,el:null,mv:new Map(),cam:null,last:null,ids:null,key:''};
const EX_ST={ag:'exag',agp:'exagp',tend:'ext',ant:'an',azul:'exb',polea:'exp',oro:'exo',nervio:'exn',fant:'exf',gris:'exg',mix1:'exm1',mix2:'exm2',mix3:'exm3',mix4:'exm4'};
/* eje y signo de la flexión de cada articulación (los mismos que ROM: dedos 'x' negativo; pulgar 'z' positivo en el lado derecho;
   cadera 'x' negativo; rodilla, tobillo —flexión plantar +, dorsal −— y MTF del pie 'x' positivo). E1: «kneeR» es la rotación de la tibia
   (interna +) y «kneeAR» la rotación automática (externa −), las dos en el eje y de la rodilla; el tercer valor es el nodo real */
const EX_AX=k=>/^(mcp1|ip1|cmc)$/.test(k)?['z',1]:k==='hip'?['x',-1]:/^(knee|ankle|mtp[1-5])$/.test(k)?['x',1]:k==='kneeR'?['y',1,'knee']:k==='kneeAR'?['yA',1,'knee']:['x',-1];
function exLoad(){if(EXP.d)return Promise.resolve(EXP.d);return fetch('data/explica.json').then(r=>{if(!r.ok)throw new Error(r.status);return r.json();}).then(d=>EXP.d=d);}
const exFor=id=>EXP.d?EXP.d.mods.find(e=>(Array.isArray(e.mod)?e.mod:[e.mod]).includes(id)):null;
const E2=a=>Array.isArray(a)?(LANG==='es'?a[0]:a[1]||a[0]):'';
/* «mcp»/«pip»/«dip» valen para los cuatro dedos largos; «pip3» solo para el medio */
/* E1: «mtp» vale para los cinco dedos del pie */
function exExpand(p){const o={};for(const k in p||{}){if(/^(mcp|pip|dip)$/.test(k)){for(const f of FING)o[k+f]=p[k];}else if(k==='mtp'){for(const f of TOES)o[k+f]=p[k];}}for(const k in p||{})if(!/^(mcp|pip|dip|mtp)$/.test(k))o[k]=p[k];return o;}
/* postura de un plano en el instante t: de pose0, cada tramo lleva a su «a» con una curva en S; devuelve [desde, hasta, fracción] */
function exSeg(P,t){let cur=exExpand(P.pose0);for(const s of P.mov||[]){const a={...cur,...exExpand(s.a)};if(t<s.t[0])return [cur,cur,0];if(t<s.t[1]){const x=(t-s.t[0])/(s.t[1]-s.t[0]);return [cur,a,x*x*(3-2*x)];}cur=a;}return [cur,cur,1];}
/* movimiento del simulador entre dos posturas (0–100 %): un objeto por pareja, para que las claves de la GPU se reutilicen */
function exMove(A,B){const k=JSON.stringify([A,B]);let m=EXP.mv.get(k);if(m)return m;const ks=[...new Set([...Object.keys(A),...Object.keys(B)])];
  /* E1: varios ejes en un mismo nodo (rodilla: flexión y rotación) salen como lista de pares [eje, grados] (comps los suma) */
  m={n:'',ax:'x',sg:0,max:100,u:'%',pl:'sag',dir:[0,-1,0],mainNode:ks.length?(EX_AX(ks[0])[2]||ks[0]):'mcp3',ag:[],ant:[],lig:[],libre:1,helpFn:t=>{const f=t/100,h={};for(const j of ks){const [ax,s,nd]=EX_AX(j),a=A[j]||0,b=B[j]||0,n=nd||j,v=[ax,s*(a+(b-a)*f)];h[n]=!h[n]?v:Array.isArray(h[n][0])?[...h[n],v]:[h[n],v];}return h;}};EXP.mv.set(k,m);return m;}
/* E1: la articulación del simulador es la de la entrada («rom»; la mano usa «dedos») */
/* B3.5: cadena cerrada («ancla»: nodo que queda fijo en el suelo, p. ej. «mtp3»). El pie no se mueve: se mueve el grupo body entero (como la
   sentadilla y los CTESTS con anchor), con una traslación que devuelve el pivote del ancla a su sitio de reposo. La pierna no gira (en
   puntillas la tibia queda casi vertical y el pivote es la cabeza de los metatarsianos: Neumann PDF 536). El suelo es una rejilla a la altura
   del punto más bajo de los huesos del pie en reposo. Devuelve cuánto se ha movido el cuerpo (m) en EXP.dz */
function exAnclar(active){const P=EXP.e&&EXP.e.planos[EXP.i],an=P&&P.ancla;if(!EXP.on||!an||currentTab!=='mov'){return;}
  const J=JOINTS[jname(an)];if(!J)return;const p=posedPivot(an,active);if(!p)return;const d=J.pivot.clone().sub(p);body.quaternion.identity();body.position.copy(d);body.updateMatrixWorld(true);EXP.dz=d.clone();}
EXROOT=exAnclar;
function exFloor(on){if(!on){if(EXP.fl)EXP.fl.visible=false;return;}if(!EXP.fl){const pos=[],N=9,S=0.05;for(let i=0;i<N;i++){const z=-0.2+i*S;pos.push(-0.2,0,z,0.2,0,z);}for(let i=0;i<9;i++){const x=-0.2+i*S;pos.push(x,0,-0.2,x,0,0.2);}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));EXP.fl=new THREE.LineSegments(g,new THREE.LineBasicMaterial({color:0x7aa2c8,transparent:true,opacity:0.55,depthWrite:false}));EXP.fl.renderOrder=-1;scene.add(EXP.fl);}
  /* suelo: punto más bajo de los huesos del pie en reposo (y, de la pieza en reposo) y centro del pie derecho/izquierdo */
  let mn=1e9,cx=0,cz=0,n=0;const S=amSide();for(const m of gaitFootMs()){if(m.userData.c.side&&m.userData.c.side!==S)continue;const g=m.geometry,a=(g.userData&&g.userData.rest)||g.attributes.position.array;for(let k=0;k<a.length;k+=9){mn=Math.min(mn,a[k+1]);cx+=a[k];cz+=a[k+2];n++;}}
  if(n){EXP.fl.position.set(cx/n,mn-0.002,cz/n);EXP.fl.visible=true;}}
function exPose(P,t){const [A,B,f]=exSeg(P,t),m=exMove(A,B),rid=EXP.e&&EXP.e.rom||'dedos',J=ROM.find(j=>j.id===rid);if(curJ!==J)curJ=J;if(curM!==m)curM=m;const a=Math.round(f*1000)/10,k=kpOid(m)+'|'+a;if(a!==angle||EXP.key!==k){angle=a;EXP.key=k;applyPose();}}
/* piezas: nombre en inglés, «re:…» o «@huesos» (expresión del módulo), del lado del módulo */
function exMatch(sp,en){if(sp==='@huesos')return new RegExp(EXP.e.huesos.slice(3)).test(en);return sp.startsWith('re:')?new RegExp(sp.slice(3)).test(en):sp===en;}
function exMeshes(sp){const S=amSide();return meshes.filter(m=>{const c=m.userData.c;return c&&(!c.side||c.side===S)&&sexOk(m.userData.sys)&&exMatch(sp,c.en);});}
/* B4b: «color2» se suma a «color» desde el segundo «tc» del plano (p. ej., atenuar el profundo para que se vea el quiasma) */
function exApply(P,col){col=col||P.color;const ids=new Set(),sy=new Set();for(const sp of P.ver)for(const m of exMeshes(sp)){ids.add(m.userData.c.id);sy.add(m.userData.sys);}
  for(const m of meshes){const u=m.userData;if(!u.c)continue;let st='';for(const sp in col||{})if(exMatch(sp,u.c.en)){st=EX_ST[col[sp]]||'';break;}if(!ids.has(u.c.id))st='';if((u.ex||'')!==st){u.ex=st;refreshState(m);}}
  for(const k in SYS){SYS[k].on=sy.has(k)||BS(k)==='oseo';SYS[k].op=1;}isoOnly=true;isoSet=ids;EXP.ids=ids;applySystems();}
/* punto de una articulación (pivote con la postura) o centro de una pieza, en el mundo */
/* con «near», el punto es el vértice de la pieza «at» más cercano a near (+off): el rótulo cae sobre la pieza, no en el vacío */
/* vértice de la pieza «at» más cercano al punto q (en el mundo) */
function exNear(at,q){const m=exMeshes(at).find(x=>x.visible)||exMeshes(at)[0];if(!m)return null;const a=m.geometry.attributes.position,v=new V3(),b=new V3();let bd=1e9;for(let i=0;i<a.count;i++){kpL2W(m,v.fromBufferAttribute(a,i));const d=v.distanceToSquared(q);if(d<bd){bd=d;b.copy(v);}}return b;}
/* E1b: near «@cam» = vértice de la pieza más cercano a un punto 0,3 m hacia la cámara desde su centro: el rótulo cae en la cara que se ve */
function exAt(at,off,near){if(near==='@cam'){const c=exAt(at,off);if(!c)return c;const q=c.clone().add(camera.position.clone().sub(c).normalize().multiplyScalar(0.3));return exNear(at,q)||c;}if(near){const q=exAt(near,off);return q&&exNear(at,q)||q;}let p=null;if(JOINTS[jname(at)]){const act=Object.entries(comps(angle)).map(([k,cm])=>({k,jn:jname(k),q:qOf(jname(k),cm)}));p=posedPivot(at,act);if(p)body.localToWorld(p);}
  else if(Array.isArray(at))p=new V3(...at);else{const m=exMeshes(at).find(x=>x.visible)||exMeshes(at)[0];if(m){p=kpL2W(m,kpCenter(m,new V3()));}}
  if(p&&off)p.add(new V3(romSide==='L'?-off[0]:off[0],off[1],off[2]));return p;}
function exCamAt(c){const p=exAt(c.tgt,c.off);return p?{tgt:p,th:romSide==='L'?-c.th:c.th,ph:c.ph,r:c.r}:null;}
/* cámara: del plano anterior a la del plano en 0,9 s y después de cam a cam2 a lo largo del plano */
function exCam(P,t){const a=exCamAt(P.cam),b=P.cam2?exCamAt(P.cam2):a;if(!a||!b)return;let x=Math.min(1,t/P.dur);x=x*x*(3-2*x);const c={tgt:a.tgt.clone().lerp(b.tgt,x),th:a.th+(b.th-a.th)*x,ph:a.ph+(b.ph-a.ph)*x,r:(a.r+(b.r-a.r)*x)*(isPhone()&&!EXP.man?1.4:1)};/* en el teléfono la zona libre es pequeña: la cámara se aleja */
  const L=EXP.c0;if(L&&t<.9){let y=t/.9;y=y*y*(3-2*y);c.tgt=L.tgt.clone().lerp(c.tgt,y);c.th=L.th+(c.th-L.th)*y;c.ph=L.ph+(c.ph-L.ph)*y;c.r=L.r+(c.r-L.r)*y;}
  EXP.cam=c;orb.T.tgt.copy(c.tgt);orb.tgt.copy(c.tgt);orb.T.th=orb.th=c.th;orb.T.ph=orb.ph=c.ph;orb.T.r=orb.r=c.r;FIT_USER=false;}
/* ── capa sobre el visor ── */
function exOverlay(){if(EXP.el)return EXP.el;const d=document.createElement('div');d.id='exOv';d.innerHTML=`<div class="exfade"></div><div class="extop"><b></b><span></span></div><div class="exlab"></div><div class="exsub"><p aria-live="polite"></p><small></small><div class="exmd"><button type="button" data-exm="-1">‹</button><button type="button" data-exm="0"></button><button type="button" data-exm="1">›</button></div></div>`;stage.appendChild(d);
  d.querySelectorAll("[data-exm]").forEach(b=>b.onclick=()=>{const k=+b.dataset.exm;if(k){const i=EXP.i+k;if(EXP.e.planos[i]){exScene(i);exStep(0);renderAM();exMandos();}}else exPlay();});EXP.el=d;exMandos();return d;}
/* mandos sobre la escena (teléfono): el panel queda recogido y sus botones no se ven */
function exMandos(){const el=EXP.el;if(!el)return;const [a,p,s]=el.querySelectorAll("[data-exm]");p.textContent=EXP.play?"❚❚":"▶";p.setAttribute("aria-label",EXP.play?E2(["Pausa","Pause"]):E2(["Reproducir","Play"]));a.setAttribute("aria-label",E2(["Plano anterior","Previous shot"]));s.setAttribute("aria-label",E2(["Plano siguiente","Next shot"]));a.disabled=!EXP.i;s.disabled=EXP.i>=EXP.e.planos.length-1;}
function exPlay(){if(!EXP.on)return;const P=EXP.e.planos[EXP.i];if(!EXP.play&&EXP.i===EXP.e.planos.length-1&&EXP.t>=P.dur)exScene(0);EXP.play=!EXP.play;if(EXP.play&&EXP.vox&&EXP.t<.5)voxSay(E2(P.txt));if(!EXP.play)voxStop();renderAM();}
function exLabels(P,t){camera.position.set(orb.tgt.x+orb.r*Math.sin(orb.ph)*Math.sin(orb.th),orb.tgt.y+orb.r*Math.cos(orb.ph),orb.tgt.z+orb.r*Math.sin(orb.ph)*Math.cos(orb.th));camera.lookAt(orb.tgt);camera.updateMatrixWorld();const box=EXP.el.querySelector('.exlab'),r=cv.getBoundingClientRect(),L=(P.rot||[]).filter(x=>!x.t||(t>=x.t[0]&&t<x.t[1]));
  while(box.children.length<L.length){const s=document.createElement('span');s.innerHTML='<i></i><em></em>';box.appendChild(s);}while(box.children.length>L.length)box.lastChild.remove();
  const sb=EXP.el.querySelector('.exsub').getBoundingClientRect(),tb=EXP.el.querySelector('.extop').getBoundingClientRect(),yMax=sb.top-r.top-14,yMin=tb.bottom-r.top+12,xm=isPhone()||EXP.man?12:Math.max(12,panel.getBoundingClientRect().right-r.left+14);
  L.forEach((x,i)=>{const s=box.children[i],p=exAt(x.at,x.off,x.near);if(!p){s.hidden=true;return;}p.project(camera);let X=(p.x*.5+.5)*r.width,Y=(-p.y*.5+.5)*r.height;const fuera=Y>yMax||Y<yMin;Y=Math.min(yMax,Math.max(yMin,Y));X=Math.min(r.width-12,Math.max(xm,X));s.classList.toggle('nodot',fuera);s.hidden=p.z>1;const tt=E2(x.txt);if(s.lastChild.textContent!==tt)s.lastChild.textContent=tt;
    const a=x.t?Math.min(1,(t-x.t[0])/.5,(x.t[1]-t)/.4):Math.min(1,t/.6);s.style.opacity=Math.max(0,a).toFixed(2);const w=s.offsetWidth,iz=(X>r.width*.62||X+w>r.width-6)&&X-w>=xm-6||X>r.width*.8;s._p={X,Y,iz};s.classList.toggle('izq',iz);});
  /* B3.5c: rótulos que se pisan (sobre todo los que quedan fuera del encuadre y se pegan al borde): se separan en vertical */
  const V=[...box.children].filter(s=>!s.hidden&&s._p).map(s=>{const w=s.offsetWidth||160,h=(s.offsetHeight||22)+4,x0=s._p.iz?s._p.X-w:s._p.X;return {s,x0,x1:x0+w,h,Y:s._p.Y};}).sort((p,q)=>p.Y-q.Y);
  for(let i=1;i<V.length;i++)for(let j=0;j<i;j++){const p=V[j],q=V[i];if(q.x0<p.x1&&p.x0<q.x1&&q.Y<p.Y+p.h)q.Y=p.Y+p.h;}
  /* y si alguno se sale por abajo, se suben solo los que hace falta, de abajo arriba */
  for(let i=V.length-1;i>=0;i--){const q=V[i];let lim=yMax;for(let j=i+1;j<V.length;j++){const p=V[j];if(q.x0<p.x1&&p.x0<q.x1)lim=Math.min(lim,p.Y-q.h);}if(q.Y>lim)q.Y=Math.max(yMin,lim);}
  for(const q of V){const P=q.s._p;q.s.style.transform=`translate(${P.X.toFixed(1)}px,${q.Y.toFixed(1)}px)${P.iz?' translateX(-100%)':''}`;}}
/* subtítulo: «txt» y, desde «tt», «txt2» (un subtítulo largo tapaba lo que el plano enseña) */
function exSub(P,t){const q=EXP.el.querySelector('.exsub p'),x=E2(P.txt2&&t>=P.tt?P.txt2:P.txt);if(q.textContent!==x){q.textContent=x;if(EXP.vox&&!EXP.man&&P.txt2&&t>=P.tt)voxSay(x);}}
function exScene(i){const e=EXP.e,P=e.planos[i];if(!P)return;EXP.c0=EXP.cam&&(EXP.play||EXP.man)?{tgt:EXP.cam.tgt.clone(),th:EXP.cam.th,ph:EXP.cam.ph,r:EXP.cam.r}:null;EXP.i=i;EXP.t=0;EXP.c2=false;exApply(P);EXP.key='';exFloor(!!P.ancla);if(!P.ancla){body.quaternion.identity();body.position.set(0,0,0);body.updateMatrixWorld(true);EXP.dz=null;}exPose(P,0);exCam(P,0);
  const el=exOverlay();el.querySelector('.extop b').textContent=E2(e.titulo);el.querySelector('.extop span').textContent=(i+1)+' / '+e.planos.length;el.querySelector('.exsub p').textContent=E2(P.txt);el.querySelector('.exsub small').textContent=E2(e.aviso||EXP.d.aviso);
  if(EXP.vox&&!EXP.man)voxSay(E2(P.txt));const b=$('#artCard');if(b)b.querySelectorAll('[data-exp]').forEach(x=>x.setAttribute('aria-pressed',+x.dataset.exp===i));exMandos();}
/* t avanza con el reloj de la app o, en la grabación, a saltos fijos (exStep) */
function exStep(dt){const P=EXP.e.planos[EXP.i];EXP.t+=dt;if(EXP.t>=P.dur){if(EXP.i+1<EXP.e.planos.length){exScene(EXP.i+1);return;}EXP.t=P.dur;EXP.play=false;renderAM();}
  /* B3.5b: con «tcd» el cambio a color2 es un degradado de tcd segundos (4 pasos intermedios, estados exm1-exm4), solo de naranja (ag) a
     violeta (azul); el resto de cambios sigue siendo de golpe */
  if(P.color2&&P.tcd){const f=(EXP.t-(P.tc||0))/P.tcd,k=f<0?0:f>=1?5:1+Math.min(3,Math.floor(f*4));if(k!==EXP.c2){EXP.c2=k;const C=Object.assign({},P.color);if(k)for(const sp in P.color2)C[sp]=k<5&&P.color[sp]==='ag'&&P.color2[sp]==='azul'?'mix'+k:P.color2[sp];exApply(P,C);}}
  else if(P.color2){const on=EXP.t>=(P.tc||0);if(on!==!!EXP.c2){EXP.c2=on;exApply(P,on?Object.assign({},P.color,P.color2):P.color);}}
  exPose(P,EXP.t);exCam(P,EXP.t);exSub(P,EXP.t);exLabels(P,EXP.t);const f=EXP.el.querySelector('.exfade'),a=EXP.t<.45?1-EXP.t/.45:P.dur-EXP.t<.3&&EXP.i+1<EXP.e.planos.length?1-(P.dur-EXP.t)/.3:0;f.style.opacity=(!EXP.play&&!EXP.man||EXP.i===0&&EXP.t<.45?0:a).toFixed(3);}
/* mientras llegan las mallas de alta resolución (FZ: copia fija a la vista) el plano espera: si la postura cambia, las piezas nuevas se ven sin colocar */
function exTick(dt){if(!EXP.on)return;if(EXP.play&&!EXP.man&&FZ)return;if(EXP.play&&!EXP.man)exStep(dt);else{const P=EXP.e.planos[EXP.i];exLabels(P,EXP.t);EXP.el.querySelector('.exfade').style.opacity=0;}}
async function exStart(){if(!AM.on)return;let d;try{d=await exLoad();}catch(e){return;}const e=exFor(AM.mod.id);if(!e)return;const q=AM.seq;
  for(const b of ['bolsas','nervioso_periferico','arterial','piel']){const k=amKs(b);if(k&&SYS[k].state!=='loaded'){try{await loadSys(k);}catch(x){}if(!AM.on||q!==AM.seq)return;}}
  if(AM.sec!=='ex')return;Object.assign(EXP,{on:true,e,cam:null,c0:null,play:false});amClear();amSec([]);for(const m of meshes)if(m.userData.ag||m.userData.an){m.userData.ag=m.userData.an=false;refreshState(m);}
  EXP.st0=studio;if(!studio)setStudio(true);exScene(EXP.i=(e.inicio&&e.inicio[AM.mod.id])||0);exStep(0);renderAM();if(isPhone())setSheet('peek');}
function exStop(){if(!EXP.on)return;EXP.on=false;EXP.play=false;voxStop();for(const m of meshes)if(m.userData.ex){m.userData.ex='';refreshState(m);}if(EXP.el){EXP.el.remove();EXP.el=null;}if(studio!==EXP.st0)setStudio(!!EXP.st0);EXP.cam=null;angle=0;exFloor(false);if(EXP.dz){EXP.dz=null;body.quaternion.identity();body.position.set(0,0,0);body.updateMatrixWorld(true);}}
function exBody(){const e=EXP.d&&exFor(AM.mod.id);if(!e)return `<p class="muted small">…</p>`;const F=e.fichas,T=x=>esc(E2(x)),li=(t,v)=>v?`<dt>${t}</dt><dd>${T(v)}</dd>`:'';
  return `<p class="small">${T(e.lead)}</p><div class="amctl"><button class="btn" data-exa aria-label="${EXP.play?E2(['Pausa','Pause']):E2(['Reproducir','Play'])}">${EXP.play?'❚❚':'▶'}</button><button class="btn" data-exr>${E2(['Desde el principio','From the start'])}</button><button class="btn" data-exv aria-pressed="${EXP.vox}">${E2(['Voz','Voice'])}</button></div>
   <div class="chips">${e.planos.map((P,i)=>`<button data-exp="${i}" aria-pressed="${i===EXP.i}" title="${T(P.txt)}">${i+1}</button>`).join('')}</div>
   <h3>${E2(['Músculos','Muscles'])}</h3>${F.map(f=>`<details class="ammus"><summary><i class="p"></i>${esc(amName(f.en,'muscular'))}</summary><dl class="kv">${li(E2(['Origen','Origin']),f.o)}${li(E2(['Inserción','Insertion']),f.i)}${li(E2(['Recorrido','Course']),f.rec)}${li(E2(['Nervio','Nerve']),f.n)}${li(E2(['Raíces','Roots']),f.raiz)}${li(E2(['Arteria','Artery']),f.a)}${li(E2(['Acción','Action']),f.acc)}</dl><p class="muted small">${esc(f.fuente.join(' · '))}</p></details>`).join('')}
   ${e.nota?`<p class="muted small">${T(e.nota)}</p>`:""}<p class="muted small">${T(e.aviso||EXP.d.aviso)}</p>`;}
function exBind(el){exMandos();const on=(q,f)=>el.querySelectorAll(q).forEach(b=>b.onclick=()=>f(b));
  on('[data-exa]',exPlay);
  on('[data-exr]',()=>{if(!EXP.on)return;EXP.cam=null;exScene(0);EXP.play=true;renderAM();});on('[data-exv]',b=>{EXP.vox=!EXP.vox;b.setAttribute('aria-pressed',EXP.vox);if(!EXP.vox)voxStop();});
  on('[data-exp]',b=>{if(!EXP.on)return;exScene(+b.dataset.exp);exStep(0);});}
function amLinkTxt(){const b=document.querySelector('.artlink');if(b)b.innerHTML=`🦴 ${esc(A5(['Módulos de articulaciones','Joint modules','Módulos de articulações','Modules des articulations','Gelenkmodule']))}<span>${AM.mods?AM.mods.length:''} →</span>`;}
