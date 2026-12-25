/* «Disecar»: corazón. Mallas: HuBMAP HRA (CC BY 4.0) del atlas. Lo separado o rehecho (tabique, valvas con su posición cerrada, venas repartidas por su recorrido, vasos continuos) sale de
   tools/disecar/corazon_partes.py y corazon.py (disecar/modelos/corazon_piezas.glb) y sustituye a la malla del mismo nombre del atlas; coronarias, aurículas y papilares, de trailers/modelos/corazon.glb;
   red de conducción de trailers/modelos/corazon_red.glb (recorrido esquemático) y nodos de data/corazon.glb.
   El latido, el cierre de las válvulas y la onda eléctrica son los del tráiler y del módulo del corazón (mismo cálculo, mismas constantes). Fichas con cita: corazon.json. */
(()=>{const {V3,cl,mix,ss}=DIS,V=(x,y,z)=>new V3(x,y,z);
/* eje del corazón: B = punto medio de los anillos auriculoventriculares, U = hacia la punta, LG = largo; medidos sobre las mallas completas */
const B=V(.01773645,1.27611601,.02568551),U=V(.66438368,-.52051043,.53634244),LG=.093544,SA=V(-.0304,1.3084,.0175),BIF=V(.0227,1.286,.0275);
const u={hB:{value:B},hU:{value:U},hL:{value:LG},hA:{value:0},hV:{value:0}};
const def=`uniform vec3 hB,hU;uniform float hL,hA,hV;vec3 trDef(vec3 p){vec3 q=p-hB;float s=dot(q,hU)/hL;vec3 r=q-hU*s*hL;float rl=length(r),g=1.-smoothstep(.9*hL,1.5*hL,rl);
 float kv=.13*hV*smoothstep(-.08,.2,s)*(1.-.55*smoothstep(.7,1.05,s)),ka=.08*hA*(1.-smoothstep(-.14,.06,s))*(1.-smoothstep(.55,.9,-s)),dl=.12*hL*hV*(s>=0.?max(0.,1.-s):max(0.,1.+s/.75));return p+(-r*(kv+ka)+hU*dl)*g;}`;
const dcpu=p=>{const q=p.clone().sub(B),s=q.dot(U)/LG,r=q.clone().addScaledVector(U,-s*LG),g=1-ss(.9*LG,1.5*LG,r.length()),h=u.hV.value,a=u.hA.value,kv=.13*h*ss(-.08,.2,s)*(1-.55*ss(.7,1.05,s)),ka=.08*a*(1-ss(-.14,.06,s))*(1-ss(.55,.9,-s)),dl=.12*LG*h*(s>=0?Math.max(0,1-s):Math.max(0,1+s/.75));return p.addScaledVector(r,-(kv+ka)*g).addScaledVector(U,dl*g);};
/* cierre de las válvulas: cada valva y cada cuerda trae su posición cerrada (_b). En la mitral y la tricúspide la base no se mueve del anillo y el borde libre baja pegado al de enfrente */
const AVC=['mit_ant','mit_post','tri_ant','tri_inf','tri_sep','ch_ma2','ch_mp2','ch_tri_ant','ch_tri_inf','ch_tri_sep'],MOV=[],SG=[];
/* lo que cierra se prepara la primera vez que late: hasta entonces no hace falta */
function prepLatido(D){if(MOV.length)return;for(const [l,ids] of [[MOV,AVC],[SG,['va_ao_d','va_ao_i','va_ao_n','va_pu_a','va_pu_d','va_pu_i']]])for(const id of ids){const g=D.m[id];l.push({g,A:g.attributes.position.array.slice(),B:g.attributes._b.array});}}
const lleva=(l,k)=>{for(const o of l){const A=o.g.attributes.position.array;for(let i=0;i<A.length;i++)A[i]=o.A[i]+(o.B[i]-o.A[i])*k;o.g.attributes.position.needsUpdate=true;o.g.computeVertexNormals();}};
let kAnt=0,sAnt=0;function mueve(kav,sao){if(Math.abs(kav-kAnt)>1e-4){kAnt=kav;lleva(MOV,kav);}if(Math.abs(sao-sAnt)>1e-4){sAnt=sao;lleva(SG,sao);}}
const late=e=>{u.hA.value=e.a;u.hV.value=e.v;mueve(e.kav,e.sao);};
/* ciclo por fases (k 0–1), a cámara lenta: la duración de cada fase es esquemática */
const FA=[0,.3,.45,.6,.82,1];
const ciclo=k=>({a:ss(.31,.38,k)*(1-ss(.42,.52,k)),v:ss(.5,.8,k)*(1-ss(.84,.99,k)),kav:ss(.47,.54,k)*(1-ss(.93,1,k)),sao:ss(.6,.645,k)*(1-ss(.8,.845,k)),lle:.8*ss(-.02,.3,k)+.2*ss(.32,.45,k),eye:ss(.61,.82,k)});
/* un latido a su ritmo (66 por minuto), con los tiempos del tráiler */
const real=k=>{const TA=60/66,sg=k*TA,ta=sg-.16+(sg<.16?TA:0);return {a:sg<.3?ss(.05,.10,sg)*(1-ss(.12,.2,sg)):0,v:ss(.02,.30,ta)*(1-ss(.34,.50,ta)),kav:ss(0,.05,ta)*(1-ss(.40,.46,ta)),sao:ss(.085,.11,ta)*(1-ss(.32,.345,ta))};};
/* onda eléctrica: t = segundos desde que nace en el nodo sinusal (muy a cámara lenta). Aurículas ≈ 1 m/s; el nodo AV la retiene ≈ 0,1 s; Purkinje 4–5 m/s (Snell 453–455) */
const on={uFase:{value:-9},uOn:{value:0}};
const ondaA=`if(uOn>.5){float x=uFase-length(vPo-vec3(-.0304,1.3084,.0175));float g=x<0.?0.:exp(-x/.022);outgoingLight+=vec3(1.,.52,.16)*g*.55;}`,ondaV=`if(uOn>.5){float x=uFase-.168-length(vPo-vec3(.0227,1.286,.0275))/3.2;float g=x<0.?0.:exp(-x/.03);outgoingLight+=vec3(1.,.52,.16)*g*.5;}`;
const ondaC=(ini,l,ca=.04)=>`{float ar=${ini}+vColor.r*${l};float x=uFase-ar;float g=x<0.?0.:exp(-x/${ca});outgoingLight=uOn>.5?outgoingLight*(.5+.4*g)+vec3(1.,.62,.2)*(.12+1.5*g):outgoingLight*.9+vec3(1.,.62,.2)*.1;}`;
const fd='uniform float uFase,uOn;';
/* sangre: discos bicóncavos (hematíes, muy ampliados). Cada uno avanza una etapa por latido: vena → cavidad de la aurícula → ventrículo → arteria */
const VIAS={izq:[[[.0261,1.3101,-.0042],[.0252,1.3073,-.0034],[.0243,1.3044,-.0026],[.0296,1.2912,.0029],[.0369,1.2814,.0091],[.0504,1.2712,.0381],[.0446,1.2758,.0323],[.0279,1.2939,.0223],[.0171,1.3093,.0211],[.008,1.3306,.0202],[.0063,1.3413,.0194]],[2,5,8.9]],
 der:[[[-.0161,1.3495,.0156],[-.0183,1.3277,.0141],[-.0144,1.2902,.031],[-.0063,1.2794,.0398],[.0071,1.2714,.0487],[.025,1.2668,.0602],[.0286,1.2746,.0602],[.0308,1.2991,.05],[.029,1.3219,.0363],[.0263,1.3348,.0227],[.0254,1.3398,.0154]],[2,5,8.9]]};
/* holgura (mm) a lo largo de cada vía hasta la pared más cercana, con las válvulas abiertas: ningún hematíe se aparta de la vía más que eso */
const LUZ={izq:[5.5,5.8,6.4,6.7,6.9,7.2,7.5,7.9,8.2,8.8,9.4,9.9,10.5,10.5,8.8,6.7,3.8,3.5,5.6,4.2,4.8,5.8,6.1,6.7,7.5,7.9,6.1,5.6,5.7,6.1,6.9,7.4,8.5,8.6,7.2,6.4,6.2,6.0,6.0,6.1,6.2],der:[6.0,6.6,6.7,7.0,6.8,5.8,5.8,9.6,16.6,19.6,18.6,17.6,16.5,15.3,14.1,13.3,12.5,12.2,11.7,9.6,9.0,9.0,9.0,9.3,8.2,6.5,6.5,7.3,8.3,8.9,9.4,9.1,9.1,9.2,9.1,8.0,7.6,7.6,7.7,8.1,9.1]};
const FZ={ab:null};let SAN=null;function sangre(D){if(SAN)return;const pr=[],R0=.00125,h=r=>.00032*Math.sqrt(Math.max(0,1-r*r))*(.45+1.3*r*r);for(let i=0;i<=8;i++)pr.push(new THREE.Vector2((.02+i/8*.98)*R0,h(.02+i/8*.98)));for(let i=8;i>=0;i--)pr.push(new THREE.Vector2((.02+i/8*.98)*R0,-h(.02+i/8*.98)));const g=new THREE.LatheGeometry(pr,12);
 let s=7;const az=()=>{s=(s*16807)%2147483647;return s/2147483647;};SAN=[];D.sangre=SAN;D.extra=[];for(const [k,co] of [['izq','#e23a2c'],['der','#5667c8']]){const n=165,m=new THREE.InstancedMesh(g,new THREE.MeshPhysicalMaterial({color:D.lin(co),roughness:.4,clearcoat:.4,emissive:D.lin(co),emissiveIntensity:.35,side:THREE.DoubleSide}),n);m.frustumCulled=false;D.S.add(m);D.extra.push(m);
  SAN.push({m,L:LUZ[k],c:new THREE.CatmullRomCurve3(VIAS[k][0].map(p=>V(...p))),h:VIAS[k][1],f:[...Array(n)].map((_,i)=>[i%3,az()*.62-.31,az()*6.283,Math.sqrt(az()),az()])});}}
const _p=V(0,0,0),_t=V(0,0,0),_a=V(0,0,0),_b=V(0,0,0),_M=new THREE.Matrix4(),_q=new THREE.Quaternion(),_e=new THREE.Euler();
function fluye(k,e,t){for(const q of SAN){const N=q.c.points.length-1;q.m.visible=true;q.f.forEach((f,i)=>{const ad=f[0]===0?k*.35+.65*ss(.45,1,k):f[0]===1?e.lle:e.eye,an=f[0]===0?1-.45*ad:f[0]===1?1-.4*ad:.6+.2*ad,s=f[0]+f[1]*an+ad;const H=[0,...q.h,N],j=Math.min(3,Math.max(0,Math.floor(s))),x=H[j]+(H[Math.min(j+1,4)]-H[j])*(s-j);let es=ss(0,.25,s)*(1-ss(2.75,3,s));const uu=cl(x/N),y=uu*(q.L.length-1),y0=Math.floor(y),hg=mix(q.L[y0],q.L[Math.min(y0+1,q.L.length-1)],y-y0)/1000;
   /* con las cuatro válvulas a la vista no hay aurículas ni arterias: solo se ve la sangre que sale, hasta el borde de las valvas y mientras están abiertas */if(FZ.ab==='base')es*=f[0]===2?(1-ss(8.2,8.5,x))*ss(.35,.8,e.sao):0;
   q.c.getPoint(uu,_p);q.c.getTangent(uu,_t);_a.set(0,1,0).cross(_t).normalize();_b.crossVectors(_t,_a);const w=Math.min(.0055+.0075*(.5+.5*Math.cos(6.283*s)),Math.max(0,.92*hg-.0014))*f[3];_p.addScaledVector(_a,Math.cos(f[2]+s)*w).addScaledVector(_b,Math.sin(f[2]+s)*w);if(q.pr){q.pr[i*4]=_p.x;q.pr[i*4+1]=_p.y;q.pr[i*4+2]=_p.z;q.pr[i*4+3]=es;}dcpu(_p);_e.set(f[2]+t*.9,f[4]*6+t*.7,s*3);_q.setFromEuler(_e);_M.compose(_p,_q,_a.setScalar(Math.max(1e-5,es)));q.m.setMatrixAt(i,_M);});q.m.instanceMatrix.needsUpdate=true;}}
const seca=()=>{if(SAN)for(const q of SAN)q.m.visible=false;};
const MU={humedo:.4,rug:.5,rel:.4},AU={...MU,color:'#8f463f',corte:'#b0564a',fdef:fd,u:on,luz:ondaA},VE={...MU,color:'#82302a',corte:'#a8463a',fdef:fd,u:on,luz:ondaV},PA={...MU,color:'#93403a',corte:'#a8463a'},ART={color:'#b03e32'},AZ={color:'#4a5fa0'},VAL={color:'#cfa98f',calor:.5,humedo:.35,rug:.5,corte:'#c99b80'},CU={color:'#e2d2b4',humedo:.35,rug:.5};
const CO=(i,l,ca)=>({color:'#d9a234',vc:true,rel:0,frag:'diffuseColor.rgb=vec3(.62,.40,.10);',fdef:fd,u:on,luz:ondaC(i,l,ca)});
const nodo=CO('0.',.012),avn=CO('.05',.1),haz=CO('.148','(.5/4.5)','.014');
const P=(id,g,t,m,tej,o,sep,x={})=>({id,g,t,m,tej,o,sep,def:1,...x});
const CAM=['n2072','n2076','n2077','n2079','tabique'],COND=['cd_sa','cd_av','cd_his','cd_ri','cd_rd','cd_pi','cd_pd'],VEN=['n2132','n2128','n2130','v_menor','v_marg_d','v_ant','v_marg_i','n2131','v_aur_i'],COR=['n2125','n2124','n2123','n2122',...VEN],GV=['n2202','n2137','n2145','n2134','n2135','n2136','n2138','n2139','n2081','n2105','n2716','n2503','n2499','n2502'],VP=['n2106','n2718','n2720','n2719'];
const VALV=['mit_ant','mit_post','tri_ant','tri_inf','tri_sep'],SEMI=['va_ao_d','va_ao_i','va_ao_n','va_pu_a','va_pu_d','va_pu_i'],SOS=['xLVpa','n2078','n2074','n2073','n2075','ch_mit','ch_tri','tm_trabecula'];
/* giro y altura para mirar la aórtica y la pulmonar desde la arteria, a lo largo de su eje: se ven sus tres valvas */
const EJE={ao:[-91,66],pu:[-173,40]};
const todo=(ids,a)=>Object.fromEntries(ids.map(i=>[i,a]));
const SN=DIS.ES?'Snell, Anatomía clínica por regiones, 10.ª ed., pág. ':'Snell, Clinical Anatomy by Regions (Spanish ed., 10th), p. ';
DIS.organo({id:'corazon',titulo:['Corazón','Heart'],fichas:'corazon.json',
modelos:['../trailers/modelos/corazon.glb','../data/corazon.glb','../trailers/modelos/corazon_red.glb','modelos/corazon_piezas.glb'],
usa:n=>!/^(vs_|ch_mit_|cd_(haz|rama|purk)|va_ao$|va_pu$|rz_|un_cay|n2068|n2069|n2133|xMVa|xTVa)/.test(n),
glsl:{def,u},cam:[14,8],
prepara(D){const m=D.m;
 for(const k in m)if(/^cd_/.test(k)&&m[k].attributes._s){const s=m[k].attributes._s,c=new Float32Array(s.count*3);for(let i=0;i<s.count;i++)c[i*3]=s.getX(i)/.5;m[k].setAttribute('color',new THREE.BufferAttribute(c,3));}
 /* boca de las coronarias: el atlas la abre en cuchara contra la pared de la aorta; se ajusta al calibre del propio vaso (igual que en el tráiler) */
 for(const [k,a,b,Rr] of [['n2125',V(.0236,1.3194,.0146),V(.0292,1.3180,.0143),.0017],['n2122',V(.0099,1.3143,.0335),V(.0091,1.3140,.0385),.0017]]){const g=m[k],Q=g.attributes.position,d=b.clone().sub(a),Ld=d.length(),p=V(0,0,0),q=V(0,0,0);d.normalize();for(let i=0;i<Q.count;i++){p.fromBufferAttribute(Q,i).sub(a);let h=p.dot(d);if(h>Ld||p.length()>.009)continue;p.addScaledVector(d,-h);const r=p.length(),w=ss(Ld,Ld*.6,h);if(r>Rr)p.multiplyScalar(mix(1,(Rr+.0002*(1-Math.exp(-(r-Rr)/.001)))/r,w));h=Math.max(h,-.0004);q.copy(a).addScaledVector(d,h).add(p);Q.setXYZ(i,q.x,q.y,q.z);}Q.needsUpdate=true;g.computeVertexNormals();}},
/* cada rótulo del impulso se apoya en el punto más cercano de su propia malla */
monta(D){/* sombra del latido: three clona el material de sombra de las piezas con planos de corte y el clon pierde la deformación (sombreaba el corazón sin contraer) */for(const q of Object.values(D.p))for(const x of q.ms){const m=x.customDepthMaterial;if(m)m.clone=()=>{const c=new THREE.MeshDepthMaterial({depthPacking:THREE.RGBADepthPacking,side:THREE.DoubleSide});c.onBeforeCompile=m.onBeforeCompile;return c;};}
 const p=V(0,0,0);for(const f of DIS.O.funciona)for(const q of f.pasos)for(const x of q.rot||[]){let m=1e9,b=null;for(const y of D.p[x.id].ms){const P=y.geometry.attributes.position;for(let i=0;i<P.count;i++){const d=p.fromBufferAttribute(P,i).distanceToSquared(x.v);if(d<m){m=d;b=p.clone();}}}x.v=b;}},
grupos:[{id:'camaras',t:['Cámaras','Chambers']},{id:'valvulas',t:['Válvulas','Valves']},{id:'sosten',t:['Papilares y cuerdas','Papillary muscles and cords']},{id:'arterias',t:['Arterias coronarias','Coronary arteries']},{id:'venas',t:['Venas del corazón','Cardiac veins']},{id:'vasos',t:['Grandes vasos','Great vessels']},{id:'conduccion',t:['Sistema de conducción','Conduction system'],oculto:1}],
/* al encender la conducción, las paredes se vuelven transparentes para verla */
alMostrar(D,g){if(g==='conduccion')for(const i of CAM)D.p[i].fan=true;},
piezas:[
 P('n2072','camaras',['Aurícula derecha','Right atrium'],['n2072'],'corazon',AU,[-.078,.004,.0],{solido:1,marco:1}),
 P('n2077','camaras',['Aurícula izquierda','Left atrium'],['n2077'],'corazon',AU,[.062,.062,-.07],{solido:1,marco:1,exCam:[150,10]}),
 P('n2076','camaras',['Ventrículo derecho','Right ventricle'],['n2076'],'corazon',VE,[-.062,-.066,.05],{solido:1,marco:1}),
 P('n2079','camaras',['Ventrículo izquierdo','Left ventricle'],['n2079'],'corazon',VE,[.088,-.034,-.006],{solido:1,marco:1,exCam:[60,5]}),
 P('tabique','camaras',['Tabique interventricular','Interventricular septum'],['tabique'],'corazon',{...VE,color:'#8a3a33'},[.014,-.03,.016],{solido:1}),
 P('mit_ant','valvulas',['Valva anterior de la mitral','Anterior leaflet of the mitral valve'],['mit_ant'],'valva',VAL,[.05,.026,-.03],{solido:1,f:'mitral',exCam:[-40,30]}),
 P('mit_post','valvulas',['Valva posterior de la mitral','Posterior leaflet of the mitral valve'],['mit_post'],'valva',VAL,[.056,.02,-.04],{solido:1,f:'mitral',exCam:[140,10]}),
 P('tri_ant','valvulas',['Valva anterior de la tricúspide','Anterior leaflet of the tricuspid valve'],['tri_ant'],'valva',VAL,[-.044,-.004,.03],{solido:1,f:'tricuspide'}),
 P('tri_inf','valvulas',['Valva posterior de la tricúspide','Posterior leaflet of the tricuspid valve'],['tri_inf'],'valva',VAL,[-.05,-.016,.034],{solido:1,f:'tricuspide'}),
 P('tri_sep','valvulas',['Valva septal de la tricúspide','Septal leaflet of the tricuspid valve'],['tri_sep'],'valva',VAL,[-.038,-.013,.022],{solido:1,f:'tricuspide'}),
 P('va_ao_d','valvulas',['Valva coronaria derecha de la aórtica','Right coronary leaflet of the aortic valve'],['va_ao_d'],'valva',VAL,[-.006,.022,.008],{f:'aortica',fina:1,exCam:EJE.ao,camAis:EJE.ao}),
 P('va_ao_i','valvulas',['Valva coronaria izquierda de la aórtica','Left coronary leaflet of the aortic valve'],['va_ao_i'],'valva',VAL,[0,.024,.002],{f:'aortica',fina:1,exCam:EJE.ao,camAis:EJE.ao}),
 P('va_ao_n','valvulas',['Valva posterior (no coronaria) de la aórtica','Posterior (non-coronary) leaflet of the aortic valve'],['va_ao_n'],'valva',VAL,[-.008,.021,0],{f:'aortica',fina:1,exCam:EJE.ao,camAis:EJE.ao}),
 P('va_pu_a','valvulas',['Valva anterior de la pulmonar','Anterior leaflet of the pulmonary valve'],['va_pu_a'],'valva',VAL,[.022,.03,.034],{f:'pulmonar',fina:1,exCam:EJE.pu,camAis:EJE.pu}),
 P('va_pu_d','valvulas',['Valva derecha de la pulmonar','Right leaflet of the pulmonary valve'],['va_pu_d'],'valva',VAL,[.018,.029,.031],{f:'pulmonar',fina:1,exCam:EJE.pu,camAis:EJE.pu}),
 P('va_pu_i','valvulas',['Valva izquierda de la pulmonar','Left leaflet of the pulmonary valve'],['va_pu_i'],'valva',VAL,[.026,.029,.031],{f:'pulmonar',fina:1,exCam:EJE.pu,camAis:EJE.pu}),
 P('xLVpa','sosten',['Papilar anterior del ventrículo izquierdo','Anterior papillary muscle of the left ventricle'],['xLVpa'],'corazon',PA,[.064,.008,-.022],{solido:1}),
 P('n2078','sosten',['Papilar posterior del ventrículo izquierdo','Posterior papillary muscle of the left ventricle'],['n2078'],'corazon',PA,[.062,-.006,-.024],{solido:1}),
 P('n2074','sosten',['Papilar anterior del ventrículo derecho','Anterior papillary muscle of the right ventricle'],['n2074'],'corazon',PA,[-.044,-.03,.04],{solido:1}),
 P('n2073','sosten',['Papilar posterior del ventrículo derecho','Posterior papillary muscle of the right ventricle'],['n2073'],'corazon',PA,[-.05,-.028,.036],{solido:1,fina:1}),
 P('n2075','sosten',['Papilar septal del ventrículo derecho','Septal papillary muscle of the right ventricle'],['n2075'],'corazon',PA,[-.034,-.022,.028],{solido:1,fina:1}),
 P('ch_mit','sosten',['Cuerdas tendinosas de la mitral','Chordae tendineae of the mitral valve'],['ch_ma2','ch_mp2'],'cuerda',CU,[.058,.013,-.029],{fina:1,exCam:[60,0]}),
 P('ch_tri','sosten',['Cuerdas tendinosas de la tricúspide','Chordae tendineae of the tricuspid valve'],['ch_tri_ant','ch_tri_inf','ch_tri_sep'],'cuerda',CU,[-.046,-.02,.032],{fina:1}),
 P('tm_trabecula','sosten',['Trabécula septomarginal (banda moderadora)','Septomarginal trabecula (moderator band)'],['tm_trabecula'],'corazon',PA,[-.03,-.036,.044],{solido:1,fina:1}),
 P('n2125','arterias',['Arteria coronaria izquierda','Left coronary artery'],['n2125'],'arteria',{color:'#c9352a'},[.05,.045,.05],{fina:1,exCam:[70,30]}),
 P('n2124','arterias',['Arteria interventricular anterior','Anterior interventricular artery'],['n2124'],'arteria',{color:'#c9352a'},[.075,.03,.085],{fina:1}),
 P('n2123','arterias',['Arteria circunfleja','Circumflex artery'],['n2123'],'arteria',{color:'#c9352a'},[.105,.036,-.03],{fina:1,exCam:[100,10]}),
 P('n2122','arterias',['Arteria coronaria derecha','Right coronary artery'],['n2122'],'arteria',{color:'#c9352a'},[-.03,-.02,.11],{fina:1}),
 P('n2132','venas',['Seno coronario','Coronary sinus'],['n2132'],'vena',{},[.03,-.045,-.1],{fina:1,exCam:[180,-20]}),
 P('n2128','venas',['Vena cardíaca mayor','Great cardiac vein'],['n2128'],'vena',{},[.095,.012,.085],{fina:1}),
 P('n2130','venas',['Vena cardíaca media','Middle cardiac vein'],['n2130'],'vena',{},[0,-.095,.01],{fina:1,exCam:[0,-60]}),
 P('v_menor','venas',['Vena cardíaca menor','Small cardiac vein'],['v_menor'],'vena',{},[-.05,-.085,-.03],{fina:1,exCam:[-60,-50]}),
 P('v_marg_d','venas',['Vena marginal derecha','Right marginal vein'],['v_marg_d'],'vena',{},[-.07,-.09,.06],{fina:1,exCam:[-20,-20]}),
 P('v_ant','venas',['Venas anteriores del ventrículo derecho','Anterior veins of the right ventricle'],['v_ant'],'vena',{},[-.05,-.03,.125],{fina:1,exCam:[-20,5]}),
 P('v_marg_i','venas',['Vena marginal izquierda','Left marginal vein'],['v_marg_i'],'vena',{},[.115,-.03,-.035],{fina:1,exCam:[110,0]}),
 P('n2131','venas',['Venas posteriores del ventrículo izquierdo','Posterior veins of the left ventricle'],['n2131'],'vena',{},[.075,-.085,-.06],{fina:1,exCam:[150,-50]}),
 P('v_aur_i','venas',['Vena de la aurícula izquierda','Left atrial vein'],['v_aur_i'],'vena',{},[.1,.06,-.02],{fina:1,exCam:[100,20],noExamen:1}),
 P('n2202','vasos',['Aorta ascendente','Ascending aorta'],['n2202'],'arteria',ART,[-.012,.062,.006],{marco:1}),
 P('n2137','vasos',['Arco aórtico','Aortic arch'],['n2137'],'arteria',ART,[-.006,.084,0],{marco:1}),
 P('n2145','vasos',['Aorta torácica','Thoracic aorta'],['n2145'],'arteria',ART,[.005,.075,-.07],{exCam:[170,0]}),
 P('n2134','vasos',['Tronco braquiocefálico','Brachiocephalic trunk'],['n2134'],'arteria',ART,[-.012,.092,.004]),
 P('n2135','vasos',['Arteria carótida común derecha','Right common carotid artery'],['n2135'],'arteria',ART,[-.014,.1,.004]),
 P('n2136','vasos',['Arteria subclavia derecha','Right subclavian artery'],['n2136'],'arteria',ART,[-.024,.096,.004],{marco:2}),
 P('n2138','vasos',['Arteria carótida común izquierda','Left common carotid artery'],['n2138'],'arteria',ART,[0,.094,0]),
 P('n2139','vasos',['Arteria subclavia izquierda','Left subclavian artery'],['n2139'],'arteria',ART,[.014,.092,0],{marco:2}),
 P('n2081','vasos',['Tronco pulmonar','Pulmonary trunk'],['n2081'],'vena',AZ,[.03,.062,.03],{marco:1}),
 P('n2105','vasos',['Arteria pulmonar izquierda','Left pulmonary artery'],['n2105'],'vena',AZ,[.06,.066,-.02]),
 P('n2716','vasos',['Arteria pulmonar derecha','Right pulmonary artery'],['n2716'],'vena',AZ,[-.05,.07,-.05],{exCam:[180,10]}),
 P('n2503','vasos',['Vena cava superior','Superior vena cava'],['n2503'],'vena',{},[-.068,.06,.004],{marco:1}),
 P('n2614','vasos',['Vena cava inferior','Inferior vena cava'],['n2614'],'vena',{},[-.07,-.04,-.014]),
 P('n2499','vasos',['Vena braquiocefálica derecha','Right brachiocephalic vein'],['n2499'],'vena',{},[-.072,.076,.006]),
 P('n2502','vasos',['Vena braquiocefálica izquierda','Left brachiocephalic vein'],['n2502'],'vena',{},[-.046,.08,.03]),
 P('n2106','vasos',['Vena pulmonar superior derecha','Right superior pulmonary vein'],['n2106'],'arteria',{color:'#a94238'},[-.028,.066,-.1],{exCam:[180,10]}),
 P('n2718','vasos',['Vena pulmonar inferior derecha','Right inferior pulmonary vein'],['n2718'],'arteria',{color:'#a94238'},[-.028,.04,-.105],{exCam:[180,10]}),
 P('n2720','vasos',['Vena pulmonar superior izquierda','Left superior pulmonary vein'],['n2720'],'arteria',{color:'#a94238'},[.108,.082,-.075],{exCam:[120,10]}),
 P('n2719','vasos',['Vena pulmonar inferior izquierda','Left inferior pulmonary vein'],['n2719'],'arteria',{color:'#a94238'},[.105,.05,-.095],{exCam:[180,10]}),
 P('cd_sa','conduccion',['Nodo sinusal','Sinoatrial node'],['cd_nodo_sinusal'],'cuerda',nodo,[-.074,.02,.03],{fina:1}),
 P('cd_av','conduccion',['Nodo auriculoventricular','Atrioventricular node'],['cd_nodo_av'],'cuerda',avn,[-.012,-.006,.03],{fina:1}),
 P('cd_his','conduccion',['Haz de His','Bundle of His'],['cd_his2'],'cuerda',haz,[-.006,-.01,.034],{fina:1}),
 P('cd_ri','conduccion',['Rama izquierda','Left bundle branch'],['cd_ri2'],'cuerda',haz,[.03,-.026,.03],{fina:1}),
 P('cd_rd','conduccion',['Rama derecha','Right bundle branch'],['cd_rd2'],'cuerda',haz,[-.014,-.034,.04],{fina:1}),
 P('cd_pi','conduccion',['Fibras de Purkinje del ventrículo izquierdo','Purkinje fibres of the left ventricle'],['cd_pi2'],'cuerda',haz,[.06,-.03,.02],{fina:1,noExamen:1}),
 P('cd_pd','conduccion',['Fibras de Purkinje del ventrículo derecho','Purkinje fibres of the right ventricle'],['cd_pd2'],'cuerda',haz,[-.04,-.05,.05],{fina:1,noExamen:1})],
conjuntos:[{id:'mitral',g:'valvulas',t:['Válvula mitral','Mitral valve'],p:['mit_ant','mit_post']},{id:'tricuspide',g:'valvulas',t:['Válvula tricúspide','Tricuspid valve'],p:['tri_ant','tri_inf','tri_sep']},{id:'aortica',g:'valvulas',t:['Válvula aórtica','Aortic valve'],camAis:EJE.ao,p:['va_ao_d','va_ao_i','va_ao_n']},{id:'pulmonar',g:'valvulas',t:['Válvula pulmonar','Pulmonary valve'],camAis:EJE.pu,p:['va_pu_a','va_pu_d','va_pu_i']}],
aberturas:[
 {id:'frente',t:['Por delante','From the front'],n:[0,0,-1],c:[.1,.046],corta:CAM,quita:['n2131','v_marg_i','n2122','n2124','n2128','n2125','n2130','v_menor','v_marg_d','v_ant'],cam:[10,6]},
 {id:'cuatro',t:['Cuatro cámaras','Four chambers'],n:[-.18,-.88,-.43],c:[1.31,1.1465],corta:CAM,quita:[...GV,...COR.filter(i=>i!=='n2132'),...SEMI,...VP.filter(i=>i==='n2106'||i==='n2720')],cam:[12,56]},
 {id:'base',t:['Cuatro válvulas','Four valves'],corta:[],quita:['n2072','n2077',...GV,...VP,'n2614','n2123',...VEN.filter(i=>!/n2128|n2130|v_ant|n2131|v_marg/.test(i))],cam:[-140,48],marco:[...VALV,...SEMI],hol:1.5,conj:1}],
funciona:[
 {id:'ciclo',t:['Ciclo','Cycle'],dur:26,nota:['Tiempos esquemáticos.','Schematic timing.'],
  entra(D){prepLatido(D);sangre(D);FZ.ab=null;D.fuerza=todo(COND,0);},
  sale(){late({a:0,v:0,kav:0,sao:0});seca();},
  cada(D,k,t,p){/* con las cámaras abiertas, las venas que traen la sangre se dejan ver transparentes */if(p.ab!==FZ.ab){FZ.ab=p.ab;D.fuerza={...todo(COND,0),...(p.ab==='cuatro'?todo(['n2503','n2106','n2720'],.3):{})};}const e=ciclo(k);late(e);fluye(k,e,t);},
  pasos:[
   {k:[FA[0],FA[1]],ab:'cuatro',t:['Llenado','Filling'],x:['Los ventrículos están relajados. La mitral y la tricúspide están abiertas y la sangre pasa sola desde las aurículas. La aórtica y la pulmonar están cerradas.','The ventricles are relaxed. The mitral and tricuspid valves are open and blood passes on its own from the atria. The aortic and pulmonary valves are closed.'],c:SN+'462'},
   {k:[FA[1],FA[2]],ab:'cuatro',t:['Se contraen las aurículas','The atria contract'],x:['Cuando los ventrículos están casi llenos, las aurículas empujan el resto de la sangre a través de la mitral y la tricúspide, que siguen abiertas.','When the ventricles are almost full, the atria push the rest of the blood through the mitral and tricuspid valves, which are still open.'],c:SN+'462'},
   {k:[FA[2],FA[3]],ab:'cuatro',t:['Empiezan a contraerse los ventrículos','The ventricles start to contract'],x:['Al subir la presión se cierran la mitral y la tricúspide: es el primer ruido. Los papilares tensan las cuerdas para que las valvas no se inviertan hacia la aurícula. Por un momento las cuatro válvulas están cerradas.','Rising pressure closes the mitral and tricuspid valves: this is the first sound. The papillary muscles tighten the cords so the leaflets do not evert into the atrium. For a moment all four valves are closed.'],c:SN+'462'},
   {k:[FA[3],FA[4]],ab:'base',t:['Expulsión','Ejection'],x:['La presión de los ventrículos supera a la de las arterias: se abren la aórtica y la pulmonar y la sangre sale. La mitral y la tricúspide siguen cerradas.','Ventricular pressure exceeds that of the arteries: the aortic and pulmonary valves open and blood leaves. The mitral and tricuspid valves stay closed.'],c:SN+'462'},
   {k:[FA[4],FA[5]],ab:'base',t:['Relajación','Relaxation'],x:['La sangre empieza a retroceder y cierra la aórtica y la pulmonar: es el segundo ruido. Las cuatro están cerradas hasta que, al final, se abren otra vez la mitral y la tricúspide.','Blood starts to flow back and closes the aortic and pulmonary valves: this is the second sound. All four are closed until, at the end, the mitral and tricuspid valves open again.'],c:SN+'462'}]},
 {id:'impulso',t:['Impulso','Impulse'],dur:17,nota:['Recorrido de la red esquemático, muy a cámara lenta.','Schematic course of the network, in very slow motion.'],
  entra(D){D.abre(null);D.fuerza={...todo(COND,1),...todo(CAM,.2),...todo([...GV,...VP,'n2614'],.1),...todo(COR,0),...todo(VALV,.2),...todo(SEMI,0),...todo(SOS,.3)};on.uOn.value=1;},
  sale(){on.uOn.value=0;on.uFase.value=-9;},
  cada(D,k){const K=[0,.2,.4,.58,.76,1],T=[-.002,.045,.148,.1525,.161,.215];let i=0;while(i<4&&k>K[i+1])i++;on.uFase.value=mix(T[i],T[i+1],(k-K[i])/(K[i+1]-K[i]));},
  pasos:[
   {k:[0,.2],cam:[-28,14],t:['Nace en el nodo sinusal','It starts in the sinoatrial node'],x:['El nodo sinusal es el marcapasos: inicia el impulso y las aurículas se contraen.','The sinoatrial node is the pacemaker: it starts the impulse and the atria contract.'],marco:CAM,c:SN+'453-454',rot:[{id:'cd_sa',t:['Nodo sinusal','Sinoatrial node'],v:SA}]},
   {k:[.2,.4],cam:[-8,10],t:['Espera en el nodo auriculoventricular','It waits in the atrioventricular node'],x:['El impulso se retrasa alrededor de una décima de segundo. Así las aurículas se vacían antes de que se contraigan los ventrículos.','The impulse is delayed by about a tenth of a second. This lets the atria empty before the ventricles contract.'],marco:CAM,c:SN+'454',rot:[{id:'cd_av',t:['Nodo auriculoventricular','Atrioventricular node'],v:V(.009,1.2935,.0254)}]},
   {k:[.4,.58],cam:[6,8],t:['Baja por el haz de His','It runs down the bundle of His'],x:['Es la única conexión muscular entre las aurículas y los ventrículos. Se divide en las ramas derecha e izquierda.','It is the only muscular connection between the atria and the ventricles. It divides into right and left branches.'],marco:CAM,c:SN+'455',rot:[{id:'cd_his',t:['Haz de His','Bundle of His'],v:V(.0155,1.2895,.0275)}]},
   {k:[.58,.76],cam:[22,4],t:['Sigue por las dos ramas','It follows both branches'],x:['La derecha baja por el tabique y llega al papilar anterior por la trabécula septomarginal. La izquierda se divide bajo el endocardio.','The right one runs down the septum and reaches the anterior papillary muscle through the septomarginal trabecula. The left one divides under the endocardium.'],marco:CAM,c:SN+'449, 455',rot:[{id:'cd_rd',t:['Rama derecha','Right branch'],v:V(.0301,1.2724,.0437)},{id:'cd_ri',t:['Rama izquierda','Left branch'],v:V(.045,1.274,.037)}]},
   {k:[.76,1],cam:[30,2],t:['Las fibras de Purkinje lo reparten','The Purkinje fibres spread it'],x:['Son las que conducen más deprisa. Llevan el impulso a casi todo el ventrículo a la vez.','They conduct the fastest. They carry the impulse to almost the whole ventricle at once.'],marco:CAM,c:SN+'455, 462',rot:[{id:'cd_pi',t:['Fibras de Purkinje','Purkinje fibres'],v:V(.0629,1.2367,.0679)}]}]},
 {id:'latido',t:['Latido','Heartbeat'],dur:60/66,entra(D){prepLatido(D);D.abre(null);D.fuerza=todo(COND,0);},sale(){late({a:0,v:0,kav:0,sao:0});},cada(D,k){late(real(k));},
  pasos:[{k:[0,1],cam:[14,8],t:['El corazón a su ritmo','The heart at its own pace'],x:['En reposo, lo normal en el adulto es de 60 a 100 latidos por minuto. Primero se contraen las aurículas y enseguida los ventrículos.','At rest, 60 to 100 beats a minute is normal in adults. The atria contract first and the ventricles right after.'],c:'American Heart Association; '+SN+'453, 461'}]}],
enlaces:[{t:['Al microscopio','Under the microscope'],msg:{a:'miocardio'}},{t:['Válvulas y clínica','Valves and clinical cases'],msg:{a:'corazon'}}]});})();
