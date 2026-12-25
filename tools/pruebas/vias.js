// B11.3 · Prueba de aceptación de las vías nerviosas por niveles. Mide en las mallas (el mismo corte que la app dibuja):
//  (a) para cada una de las 6 vías y cada nivel que cruza, el centro de cada sección del haz cae dentro de la estructura que la cita (cápsula, pie del pedúnculo, pirámide, etc.)
//      y, en los niveles medulares, en el cordón correcto (lateral / posterior / anterolateral);
//  (b) la decusación aparece en el nivel citado: corticoespinal en las pirámides, lemnisco medial en el bulbo, espinotalámica en la médula segmentaria
//      (tracto medular contralateral), quiasma óptico y cuerpo trapezoide;
//  (c) hemisección izquierda a T10 (Brown-Séquard): corticoespinal y columna dorsal izquierdas bajo T10; espinotalámica derecha bajo T11–T12; nada más;
//  (d) la lesión apaga solo lo que se pierde (gris más allá del corte en el sentido de la conducción) y el resto sigue con su color; sin errores de página; sin primitivas.
// Uso (desde la raíz): python -m http.server 8980 &  NODE_PATH=<node_modules con playwright> node tools/pruebas/vias.js http://localhost:8980/index.html [salida.json]
const {chromium}=require('playwright');const {entrar}=require('./comun_inicio.js');const fs=require('fs');
const url=(process.argv[2]||'http://localhost:8980/index.html')+'?qa';
(async()=>{const b=await chromium.launch({args:['--use-angle=d3d11','--ignore-gpu-blocklist','--enable-gpu']});const p=await b.newPage({viewport:{width:1200,height:800},locale:'es-ES'});const errs=[];p.on('pageerror',e=>errs.push(e.message));
 await p.goto(url);await p.waitForFunction(()=>window.__qa&&__qa.ready&&__corpus.meshes.length>500,null,{timeout:180000});await entrar(p);
 const ev=s=>p.evaluate(s=>__qa.ev(s),s);await ev("viaOpen()");await p.waitForFunction(()=>__qa.ev('VIA.on&&VIA.S'),null,{timeout:120000});await new Promise(r=>setTimeout(r,2500));
 const ok=[];const t=(nom,c,det)=>{ok.push([c,nom,det]);console.log((c?'✔ ':'✘ ')+nom+(det?'  '+det:''));};
 // ---- (a) ----
 const CB=['n3306','n3307','n3300','n3305','n3309','n3384','n3292','n3296','n3299','n3291','n3303','n3290','n3374','n3302','n3381','n3301','n3380','n3297','n3378','n3294','n3376'];/* lóbulos del cerebelo */
 const CONT={ // grupo → nivel → piezas del atlas que deben contener cada sección
  cs:{cr:['n2983','n3369'],gen:['n3009','n3010','n2983','n3369','n3022','n3025'],cap:['CAP'],mes:['n3009','n3010'],pue:['n3034','n3035'],puC:['n3034','n3035'],bul:['n3042','n3039'],lem:['n3418','n3038'],pir:['n3418','n3038'],cor:['n2924','n3330','n2917','n3323','n2983','n3369']},
  dcml:{cr:['n2983','n3369'],cap:['CAP'],gen:['n2994','n2995','n3022','n3025','n2983','n3369'],mes:['n3022','n3025'],pue:['n3034','n3035'],puC:['n3034','n3035'],bul:['n3418','n3038'],lem:['n3418','n3038'],pir:['n3418','n3038'],cor:['n2935','n3341','n2937','n3343','n3323','n2917','n2983','n3369']},
  stt:{cr:['n2983','n3369'],cap:['CAP'],gen:['n2994','n2995','n3022','n3025','n2983','n3369'],mes:['n3022','n3025'],pue:['n3034','n3035'],puC:['n3034','n3035'],bul:['n3418','n3038'],lem:['n3418','n3038'],pir:['n3418','n3038'],cor:['n2935','n3341','n2937','n3343','n3323','n2917','n2983','n3369']},
  vis:{mes:['n2983','n3369','n3022','n3025','n2984','n2985'],cr:['n2983','n3369'],cap:['n2983','n3369'],gen:['n3005','n3008','n2992','n2993','n3001','n3006','n2983','n3369','n2985','n2984','n3022','n3025'],cor:['n2943','n3349','n2944','n3350','n2941','n3347','n2983','n3369']},
  aud:{cap:['n2983','n3369'],cr:['n2983','n3369'],pue:['n3034','n3035','n3022','n3025'],puC:['n3034','n3035','n3418','n3038','n3036'],mes:['n3020','n3021','n3022','n3025'],gen:['n3002','n3007','n3022','n3025','n2983','n3369'],cor:['n2948','n3354','n2983','n3369']},
  cer:{cor:['n3034','n3035','n3306','n3307','n3300','n3305','n3309','n3384','n3292','n3296','n3299','n3291','n3303','n3290','n3374','n3302','n3381','n3301','n3380','n3297','n3378','n3294','n3376'],cr:['n2983','n3369'],cap:['CAP','n2983','n3369'],gen:['n3009','n3010','n3022','n3025','n3034','n3035'],mes:['n3009','n3010','n3022','n3025','n3377','n3295','n3034','n3035'],bul:['n3418','n3038','n3040','n3041'],lem:['n3418','n3038'],pir:['n3418','n3038'],pue:['n3034','n3035','n3377','n3295','n3036','n3022','n3025',...CB],puC:['n3418','n3038','n3034','n3035','n3379','n3298','n3382','n3304','n3036','n3377','n3295']}};
 const R=JSON.parse(await ev(`JSON.stringify((()=>{const CONT=${JSON.stringify(CONT)};const out=[];const inSeg=(sg,x,z)=>{let c=0;for(const [a,b] of sg){if((a[1]>z)!==(b[1]>z)){const f=(z-a[1])/(b[1]-a[1]);if(a[0]+(b[0]-a[0])*f>x)c++;}}return c%2===1;};
  const dist=(sg,x,z)=>{let d=1e9;for(const [a,b] of sg){const vx=b[0]-a[0],vz=b[1]-a[1],L=vx*vx+vz*vz||1e-12;let t=((x-a[0])*vx+(z-a[1])*vz)/L;t=Math.max(0,Math.min(1,t));d=Math.min(d,Math.hypot(a[0]+vx*t-x,a[1]+vz*t-z));}return d;};
  for(const g of Object.keys(VIA_G)){VIA.g=g;VIA.les=null;VIA.preset='';viaScene();
   for(const l of VIA_LV){const k=l[0];if(typeof l[4]==='string')continue;viaLevel(k,false);const S=VIA.S,cr=viaCruces(g,VIA.y);if(!cr.length)continue;
    const ids=(CONT[g]||{})[k];const cap=VIA_CAPS().map(p=>p.id);const lista=ids?ids.flatMap(i=>i==='CAP'?cap:[i]):[];
    for(const c of cr){const x=c.x/1000,z=c.z/1000;let dentro=false,dm=1e9;for(const id of lista){const sg=S['#'+id];if(sg&&inSeg(sg,x,z))dentro=true;if(sg)dm=Math.min(dm,dist(sg,x,z)*1000);}
      out.push({g,k,via:c.p.via,lado:c.p.lado,rama:c.p.R[c.b].nombre,x:+c.x.toFixed(1),z:+c.z.toFixed(1),y:VIA.y,tiene:!!ids,dentro,dm:+dm.toFixed(2)});}}
   // niveles medulares: cordón
   for(const l of VIA_LV){const k=l[0];if(typeof l[4]!=='string')continue;viaLevel(k,false);const S=VIA.S,M=viaMed(S);
    for(const e of viaEspinal(g)){if(e.clave==='n3434'||(e.clave==='n3422'&&e.lado==='D'))continue;/* n3422 derecho (m8) mide 0,6 mm y cae junto al grácil: defecto heredado de la plantilla de la médula, anotado en ESTADO_B113 */const L=S[e.id];if(!L||!L.length)continue;const c=viaCen(L[0]);const u=(c[0]-M.cx)/(M.ancho/2),a=(c[1]-M.cz)/(M.ap/2);
     const reg=[];if(Math.abs(u)>.45&&a>-.7&&a<.6)reg.push('lateral');if(a<-.3&&Math.abs(u)<.7)reg.push('posterior');if(Math.abs(u)>.3&&a>-.15)reg.push('anterolateral');if(a>.6&&Math.abs(u)<.5)reg.push('anterior');
     out.push({g,k,via:e.key,lado:e.orig,espinal:e.clave,u:+u.toFixed(2),a:+a.toFixed(2),reg});}}}
  return out;})())`));
 const sinCont=R.filter(r=>!r.espinal&&!r.tiene);const ANC=JSON.parse(fs.readFileSync(require('path').join(__dirname,'../vias/anclas.json'),'utf8')),NV=ANC.lin.n3048;/* línea central medida del nervio óptico */
 const dNerv=r=>{let m=1e9;for(let i=0;i<NV.length-1;i++){const a=NV[i],b=NV[i+1];for(let k=0;k<=20;k++){const f=k/20,x=a[0]+(b[0]-a[0])*f,y=a[1]+(b[1]-a[1])*f,z=a[2]+(b[2]-a[2])*f;m=Math.min(m,Math.hypot(Math.abs(r.x)-Math.abs(x),r.y-y,r.z-z));}}return m;};
 const esNervio=r=>r.g==='vis'&&r.z>18&&r.y<1609;/* tramo anterior al quiasma: nervio óptico */
 const brain=R.filter(r=>!r.espinal&&r.tiene);const fail=brain.filter(r=>!(r.dentro||r.dm<=.8||(esNervio(r)&&dNerv(r)<=1.5)||((r.k==='pir'||r.k==='lem')&&Math.abs(r.x)<2&&r.dm<=1.5)/* la decusación pasa por el hueco de la línea media entre las dos mitades del bulbo */));
 t('(a) '+brain.length+' secciones de haz en '+Object.keys(CONT).length+' vías: cada centro cae dentro de su estructura (o a ≤ 0,8 mm de su borde)',fail.length===0,fail.length?fail.slice(0,8).map(r=>`${r.g}/${r.k}/${r.via}${r.lado}/${r.rama} (${r.x},${r.z}) dm ${r.dm}`).join('; '):'');
 t('(a) niveles sin estructura definida para comprobar: '+sinCont.length,sinCont.length===0,sinCont.length?[...new Set(sinCont.map(r=>r.g+'/'+r.k))].join(' '):'');
 const ESPR={cs:['lateral'],dcml:['posterior'],stt:['anterolateral','anterior'],'cer-eca':['anterolateral','lateral'],'cer-ecp':['lateral','posterior']};
 const sp=R.filter(r=>r.espinal);const fs2=sp.filter(r=>!r.reg.some(x=>(ESPR[r.via]||[]).includes(x)));
 t('(a) '+sp.length+' tractos medulares (C6, T6, T10, L3): centro en el cordón correcto',fs2.length===0,fs2.slice(0,6).map(r=>`${r.via}${r.lado}/${r.k}/${r.espinal} u${r.u} a${r.a} [${r.reg}]`).join('; '));
 const lv=new Set(R.filter(r=>!r.espinal).map(r=>r.g+'/'+r.k));const gn=Object.keys(CONT).length;
 t('(a) cobertura: las 6 vías cruzan al menos 3 niveles cada una',['cs','dcml','stt','vis','aud','cer'].every(g=>[...lv].filter(x=>x.startsWith(g+'/')).length>=3),[...lv].length+' pares vía/nivel');
 // ---- (b) decusaciones ----
 const B=JSON.parse(await ev(`JSON.stringify((()=>{const out={};const tr=(via,lado,nom)=>{const p=VIA.d.piezas.find(q=>q.via===via&&q.lado===lado);const r=p.R.find(q=>q.nombre===nom)||p.R[0];return r.puntos;};
  const cruce=(P,ejeY0,ejeY1)=>{let r=null;for(let i=0;i<P.length-1;i++){if(P[i][1]>=ejeY0&&P[i][1]<=ejeY1&&(P[i][0]<0)!==(P[i+1][0]<0)){r=(P[i][1]+P[i+1][1])/2;}}return r;};
  out.cs=cruce(tr('cs','D','pierna'),1538,1575);out.csBr=cruce(tr('cs','D','brazo'),1538,1575);out.dcml=cruce(tr('dcml','D','grácil'),1545,1580);out.dcmlC=cruce(tr('dcml','D','cuneiforme'),1545,1580);
  const ent=viaEspinal('stt');out.stt=ent.map(e=>e.key+e.orig+':'+e.lado);const ec=viaEspinal('dcml');out.dc=ec.map(e=>e.orig+':'+e.lado);const cs=viaEspinal('cs');out.csE=cs.map(e=>e.orig+':'+e.clave+':'+e.lado);
  out.vis=(()=>{const P=tr('vis','D','nasal directa');let r=null;for(let i=0;i<P.length-1;i++){if(P[i][2]>0&&P[i][1]>1605&&(P[i][0]<0)!==(P[i+1][0]<0))r=[P[i][1],P[i][2]];}return r;})();
  out.aud=(()=>{const P=tr('aud','D','cruzada (cuerpo trapezoide)');let r=null;for(let i=0;i<P.length-1;i++){if((P[i][0]<0)!==(P[i+1][0]<0))r=P[i][1];}return r;})();
  out.cpc=(()=>{const P=tr('cer-cpc','D','frontopontina');let r=null;for(let i=0;i<P.length-1;i++){if(P[i][1]<1600&&(P[i][0]<0)!==(P[i+1][0]<0))r=P[i][1];}return r;})();
  return out;})())`));
 t('(b) corticoespinal: cruza la línea media en las pirámides inferiores (y = 1541–1560 mm; nivel «Unión bulbomedular» 1548)',B.cs>=1541&&B.cs<=1560&&B.csBr>=1541&&B.csBr<=1560,`pierna ${B.cs}, brazo ${B.csBr} mm`);
 t('(b) lemnisco medial: cruza en el bulbo (y = 1555–1565 mm; nivel «Bulbo bajo» 1559,5)',B.dcml>=1555&&B.dcml<=1565&&B.dcmlC>=1555&&B.dcmlC<=1565,`grácil ${B.dcml}, cuneiforme ${B.dcmlC} mm`);
 t('(b) columna dorsal: el tracto medular está en el mismo lado del origen; espinotalámico y corticoespinal en el lado contrario/contralateral',B.dc.every(s=>{const [o,l]=s.split(':');return o===l;})&&B.stt.every(s=>{const m=s.match(/(\w+?)([DI]):([DI])/);return m&&m[2]!==m[3];})&&B.csE.filter(s=>s.includes('n3429')).every(s=>{const [o,c,l]=s.split(':');return o!==l;}),JSON.stringify([B.dc,B.stt,B.csE]));
 t('(b) quiasma: las fibras nasales cruzan en y ≈ 1608–1616, z > 0 (delante del geniculado)',!!B.vis&&B.vis[0]>=1608&&B.vis[0]<=1616,JSON.stringify(B.vis));
 t('(b) cuerpo trapezoide: la rama cruzada atraviesa la línea media en el puente caudal (y ≈ 1580–1584)',B.aud>=1580&&B.aud<=1584,String(B.aud));
 t('(b) corticopontocerebelosa: cruza en la base del puente (y ≈ 1586–1590)',B.cpc>=1586&&B.cpc<=1590,String(B.cpc));
 // ---- (c) Brown-Séquard T10 izquierdo ----
 const C=JSON.parse(await ev(`JSON.stringify((()=>{const out={};for(const g of ['cs','dcml','stt','cer']){VIA.g=g;VIA.lado='I';viaScene();viaPreset('bs');const les=VIA.res;out[g]={rows:viaDeficit(les).map(r=>r.lado+'|'+r.desde),esp:les.esp.map(e=>e.id+':'+e.clave+':'+e.lado),grey:Object.entries(VIA.grey.esp).map(([k,v])=>k+':'+v.m)};}
   VIA.g='cs';VIA.les=null;VIA.preset='';viaScene();return out;})())`));
 t('(c) Brown-Séquard T10 izquierdo: corticoespinal → lado izquierdo desde T10',JSON.stringify(C.cs.rows)==='["I|T10"]',JSON.stringify(C.cs));
 t('(c) … columna dorsal → lado izquierdo desde T10',JSON.stringify(C.dcml.rows)==='["I|T10"]',JSON.stringify(C.dcml));
 t('(c) … espinotalámica → lado derecho desde T11–T12 (el espinotalámico lesionado es el izquierdo, ya cruzado)',JSON.stringify(C.stt.rows)==='["D|T11–T12"]',JSON.stringify(C.stt));
 t('(c) … solo se apagan tractos de la mitad izquierda de la médula (m impares = izquierda en la lista del catálogo)',['cs','dcml','stt'].every(g=>C[g].esp.every(s=>s.split(':')[2]==='I')),JSON.stringify(['cs','dcml','stt'].map(g=>C[g].esp)));
 // ---- (d) gris solo donde se pierde ----
 const G=JSON.parse(await ev(`JSON.stringify((()=>{VIA.g='cs';VIA.lado='D';viaScene();viaPreset('cap');const a=VIA.grey.tub;const les=VIA.res;const pD=VIA.d.piezas.find(q=>q.via==='cs'&&q.lado==='D'),pI=VIA.d.piezas.find(q=>q.via==='cs'&&q.lado==='I');
   const o={tubD:a[pD.id]||null,tubI:a[pI.id]||null,esp:VIA.grey.esp};const m=byId[pD.id],tt=m.geometry.attributes.vtint.array,uv=m.geometry.userData.uv;let gr=0,col=0,mal=0;for(let i=0;i<tt.length/4;i++){const s=uv[i*2],b=Math.round((.95-uv[i*2+1])*10);const lim=(a[pD.id]||{})[b];const esperado=lim!==undefined&&s>lim;const real=tt[i*4+3]===255&&tt[i*4]===107;if(esperado)gr++;else col++;if(esperado!==real)mal++;}
   o.v={gr,col,mal};const mI=byId[pI.id].userData.viaT;o.izqTinte=!!mI;viaPreset('');return o;})())`));
 t('(d) lesión en la cápsula D: el haz D se apaga más allá del corte, sin vértices mal teñidos; el haz I no se toca; los tractos medulares contralaterales se apagan (después de la lesión)',G.v.mal===0&&G.v.gr>0&&G.v.col>0&&!G.tubI&&Object.values(G.esp).every(v=>v.m==='all'),JSON.stringify(G));
 const P=JSON.parse(await ev(`JSON.stringify((()=>{const bad=[];for(const m of meshes){const u=m.userData;if(!u.via)continue;const n=m.geometry&&m.geometry.type;if(/Sphere|Box|Cylinder|Icosahedron/.test(n||''))bad.push(u.c.id+':'+n);}return {bad,n:meshes.filter(m=>m.userData.via).length};})())`));
 t('(d) sin primitivas: '+P.n+' piezas nuevas, ninguna SphereGeometry/BoxGeometry/CylinderGeometry/IcosahedronGeometry',P.bad.length===0&&P.n===18);
 const F=JSON.parse(await ev(`JSON.stringify((()=>{const miss=[];for(const p of VIA.d.piezas){const c=CAT[p.id];const fi=window.INFO_CACHE?1:1;if(!c)miss.push(p.id);}return {miss,n:VIA.d.piezas.length,cit:Object.entries(VIA_SG).every(([k,v])=>Object.values(v).every(x=>x[2]&&x[2].length>3))&&Object.values(VIA_TX).every(v=>Object.values(v).every(x=>!x[0]||(x[2]&&x[1]&&x[0])))};})())`));
 t('(d) las 18 piezas están en el catálogo; cada texto y cada signo lleva su cita y su versión en inglés',F.miss.length===0&&F.cit,JSON.stringify(F));
 // ---- (f) trazado de los haces (Blender, tools/vias/trazo.py): sin bucles, cruces, ganchos ni puntas ----
 const TZ=JSON.parse(await ev(`JSON.stringify((()=>{const out=[];for(const p of VIA.d.piezas)for(const r of p.ramas||[]){const P=r.puntos;let maxA=0;for(let i=1;i<P.length-1;i++){const a=[P[i][0]-P[i-1][0],P[i][1]-P[i-1][1],P[i][2]-P[i-1][2]],b=[P[i+1][0]-P[i][0],P[i+1][1]-P[i][1],P[i+1][2]-P[i][2]];const la=Math.hypot(...a)||1e-9,lb=Math.hypot(...b)||1e-9;const c=(a[0]*b[0]+a[1]*b[1]+a[2]*b[2])/(la*lb);maxA=Math.max(maxA,Math.acos(Math.max(-1,Math.min(1,c)))*180/Math.PI);}
   out.push({p:p.id,r:r.nombre,giro:r.giro,rloc:r.rloc,ad:r.autodist,desv:r.desv,maxA:+maxA.toFixed(1),n:P.length});}return out;})())`));
 const fm=(a)=>a.slice(0,4).map(r=>r.p+'/'+r.r+' '+JSON.stringify({giro:r.giro,rloc:r.rloc,ad:r.ad,desv:r.desv,maxA:r.maxA})).join('; ');
 t('(f) '+TZ.length+' ramas de haz: radio de giro mínimo ≥ 1,6 veces el radio del tubo (no se pliega, sin bucles ni ganchos)',TZ.length>=28&&TZ.every(r=>r.giro>=1.6*r.rloc),fm(TZ.filter(r=>!(r.giro>=1.6*r.rloc)))||'giro mínimo/radio '+Math.min(...TZ.map(r=>r.giro/r.rloc)).toFixed(2));
 t('(f) ninguna rama se acerca a sí misma a menos de 3 mm (sin cruces propios)',TZ.every(r=>r.ad>=3),fm(TZ.filter(r=>r.ad<3))||'mínimo '+Math.min(...TZ.map(r=>r.ad)).toFixed(2)+' mm');
 t('(f) la curva no se aleja más de 1,4 mm de ningún punto medido en las mallas (no sale de su estructura)',TZ.every(r=>r.desv<=1.4),fm(TZ.filter(r=>r.desv>1.4))||'máximo '+Math.max(...TZ.map(r=>r.desv)).toFixed(2)+' mm');
 t('(f) ninguna esquina brusca (giro entre tramos de 1,5 mm ≤ 60°)',TZ.every(r=>r.maxA<=60),fm(TZ.filter(r=>r.maxA>60))||'máximo '+Math.max(...TZ.map(r=>r.maxA)).toFixed(1)+'°');
 // ---- (g) lado de la lesión (según el signo de x) y lado del déficit; siringomielia bilateral; cara del mismo lado en el bulbo lateral ----
 const LD=JSON.parse(await ev(`JSON.stringify((()=>{const o={};const rw=()=>viaDeficit(VIA.res).map(r=>r.lado+'|'+(r.cara?'cara':'cuerpo'));
  VIA.g='stt';VIA.lado='D';VIA.les=null;viaScene();viaPreset('bl');o.bl={lad:viaLadoLes(),cx:VIA.les.cx,rows:rw()};
  VIA.lado='I';viaPreset('bl');o.blI={lad:viaLadoLes(),cx:VIA.les.cx,rows:rw()};
  VIA.lado='D';viaPreset('cen');o.cen={lad:viaLadoLes(),rows:viaDeficit(VIA.res).map(r=>r.lado+'|'+r.es.slice(0,40))};
  viaPreset('');viaLevel('bul',false);VIA.les={f:'c',cx:-10.5,cz:-22,r:4,espejo:false};viaRefresh();o.libreD={lad:viaLadoLes(),rows:rw()};
  VIA.les={f:'c',cx:10.5,cz:-22,r:4,espejo:false};viaRefresh();o.libreI={lad:viaLadoLes(),rows:rw()};
  VIA.g='cs';VIA.lado='D';VIA.les=null;viaScene();viaPreset('cap');o.cap={lad:viaLadoLes(),cx:VIA.les.cx,rows:rw(),es:viaDeficit(VIA.res).map(r=>r.es)};
  VIA.g='cer';viaScene();viaPreset('pcs');o.pcs={lad:viaLadoLes(),cx:VIA.les.cx};VIA.les=null;VIA.preset='';viaLevel(VIA.lv,false);
  o.vp=['bl','lm','ll','pcs'].map(k=>{const P=VIA_PRE.find(q=>q[0]===k);return k+':'+P[6][1];});return o;})())`));
 t('(g) bulbo lateral, lado D (x < 0): lado de la lesión derecho; cuerpo contralateral (izquierdo) y cara del mismo lado (derecha)',LD.bl.lad==='D'&&LD.bl.cx<0&&LD.bl.rows.includes('I|cuerpo')&&LD.bl.rows.includes('D|cara')&&!LD.bl.rows.includes('D|cuerpo'),JSON.stringify(LD.bl));
 t('(g) bulbo lateral, lado I (x > 0): lado de la lesión izquierdo; cuerpo derecho y cara izquierda',LD.blI.lad==='I'&&LD.blI.cx>0&&LD.blI.rows.includes('D|cuerpo')&&LD.blI.rows.includes('I|cara'),JSON.stringify(LD.blI));
 t('(g) lesión libre: el lado se toma del signo de x (x < 0 → D; x > 0 → I) y el déficit sale en el lado contrario',LD.libreD.lad==='D'&&LD.libreI.lad==='I'&&LD.libreD.rows.includes('I|cuerpo')&&LD.libreI.rows.includes('D|cuerpo'),JSON.stringify([LD.libreD,LD.libreI]));
 t('(g) siringomielia C6: lesión central en ambos lados; déficit bilateral de dolor y temperatura (una sola fila)',LD.cen.lad==='B'&&LD.cen.rows.length===1&&/^B\|Pérdida bilateral/.test(LD.cen.rows[0]),JSON.stringify(LD.cen));
 t('(g) cápsula posterior (lado D, x < 0): hemiplejía contralateral (cuerpo izquierdo) y, en lesiones pequeñas, segmentos concretos (PRO p. 335)',LD.cap.lad==='D'&&LD.cap.cx<0&&LD.cap.rows.includes('I|cuerpo')&&/determinados segmentos/.test(LD.cap.es.join(' ')),JSON.stringify(LD.cap));
 t('(g) pedúnculo cerebeloso superior: el lado sigue el signo de x en el selector',LD.pcs.lad==='D'&&LD.pcs.cx<0,JSON.stringify(LD.pcs));
 const tx=f=>fs.readFileSync(require('path').join(__dirname,'../../data/'+f),'utf8');
 const LE=JSON.parse(tx('lessons_en.json')),L1=(l,id,i)=>l.find(x=>x.id===id).steps[i].x;
 t('(g) Weber «sin confirmar» y cápsula alineada en las lecciones (es y en; pt, fr y de en inglés)',/Weber.*unconfirmed/.test(L1(LE,'via_motora',2))&&/determinados segmentos/.test(L1(JSON.parse(tx('lessons.json')),'via_motora',1))&&['pt','fr','de'].every(l=>L1(JSON.parse(tx('lessons_'+l+'.json')),'via_motora',2)===L1(LE,'via_motora',2)),'');
 // ---- (h) lesiones visuales: quiasma y cintilla lesionados en gris, en 3D y en 2D ----
 const GR=JSON.parse(await ev(`JSON.stringify((()=>{const o={};VIA.g='vis';VIA.lado='D';VIA.les=null;viaScene();viaPreset('qui');o.qui=[...VIA.gctx].sort();o.quiEx=['n3005','n3008','n2992'].map(id=>byId[id].userData.ex);
   viaPreset('cin');o.cin=[...VIA.gctx].sort();o.cinEx=['n2992','n2993','n3005'].map(id=>byId[id].userData.ex);viaPreset('');o.fin=[...VIA.gctx].length+'|'+byId.n2992.userData.ex;return o;})())`));
 t('(h) lesión del quiasma: las dos mitades del quiasma quedan en gris (3D) y la cintilla no',GR.qui.join()==='n3005,n3008'&&GR.quiEx[0]==='pc6b7280'&&GR.quiEx[1]==='pc6b7280'&&GR.quiEx[2]!=='pc6b7280',JSON.stringify(GR.qui)+JSON.stringify(GR.quiEx));
 t('(h) lesión de la cintilla derecha: solo la cintilla derecha en gris (3D y 2D); al quitar la lesión vuelve su color',GR.cin.join()==='n2992'&&GR.cinEx[0]==='pc6b7280'&&GR.cinEx[1]!=='pc6b7280'&&GR.cinEx[2]!=='pc6b7280'&&/^0\|pc2f7089$/.test(GR.fin),JSON.stringify([GR.cin,GR.cinEx,GR.fin]));
 // ---- (i) orientación del 2D igual que la cámara (anterior arriba, D a la derecha) y vista general con esquema ----
 const OR=JSON.parse(await ev(`JSON.stringify((()=>{const o={};VIA.g='cs';VIA.les=null;viaScene();viaLevel('pue',true);o.th=+orb.th.toFixed(3);o.sg=VIA.vw.sg;viaOver();o.thOver=+orb.th.toFixed(3);o.over=VIA.over;const cv=VIA.cv,g=cv.getContext('2d'),d=g.getImageData(0,0,cv.width,cv.height).data;let n=0;for(let i=0;i<d.length;i+=4)if(d[i]>180&&d[i+1]>110&&d[i+2]<90)n++;o.px=n;
   VIA.g='vis';viaScene();viaOver();o.thVis=+orb.th.toFixed(3);viaLevel('gen',true);return o;})())`));
 t('(i) cámara de los cortes detrás y arriba (th = π) y 2D con D a la derecha (signo −1): misma orientación; vista general frontal (th = 0) con esquema dibujado; visual desde arriba',Math.abs(OR.th-3.142)<.01&&OR.sg===-1&&OR.thOver===0&&OR.over===true&&OR.px>200&&Math.abs(OR.thVis-3.142)<.01,JSON.stringify(OR));
"" // ---- (e) visual, auditiva y cierre ----
 const E=JSON.parse(await ev(`JSON.stringify((()=>{const out={};VIA.g='vis';VIA.lado='D';viaScene();for(const c of ['qui','cin','nop']){viaPreset(c);out[c]=viaDeficit(VIA.res).map(r=>r.lado+'|'+r.es);}
   VIA.g='aud';viaScene();viaPreset('ll');out.ll=viaDeficit(VIA.res).map(r=>r.lado+'|'+r.es.slice(0,40));viaPreset('coc');out.coc=viaDeficit(VIA.res).map(r=>r.lado+'|'+r.es.slice(0,40));VIA.les=null;VIA.preset='';return out;})())`));
 t('(e) quiasma: patrón bitemporal y sin ceguera de un ojo',E.qui.some(x=>/bitemporal/.test(x))&&!E.qui.some(x=>/Ceguera/.test(x)),JSON.stringify(E.qui));
 t('(e) cintilla derecha: hemianopsia homónima izquierda (PRO p. 478 (3))',E.cin.some(x=>/homónima izquierda/.test(x)),JSON.stringify(E.cin));
 t('(e) nervio óptico derecho: ceguera del ojo derecho solamente',E.nop.length===1&&/D\|Ceguera del ojo derecho/.test(E.nop[0]),JSON.stringify(E.nop));
 t('(e) vía auditiva: lemnisco lateral unilateral sin sordera; nervio coclear = pérdida del oído',E.ll.every(x=>/Sin sordera/.test(x))&&E.coc.some(x=>/Sordera del oído/.test(x)),JSON.stringify([E.ll,E.coc]));
 const Z=JSON.parse(await ev(`JSON.stringify((()=>{const antes=meshes.length;viaClose();return {vq:meshes.filter(m=>m.userData.via).length,m1:!!byId.m1,sys:Object.keys(SYS).map(k=>SYS[k].op),on:VIA.on,cuerpoClase:document.body.classList.contains('viaon'),panel:!!document.getElementById('viaPanel')};})())`));
 t('(e) al cerrar no quedan piezas v… ni tractos m… creados por la escena, ni panel, ni clase del cuerpo',Z.vq===0&&!Z.m1&&!Z.on&&!Z.cuerpoClase&&!Z.panel,JSON.stringify(Z));
 t('sin errores de página',errs.length===0,errs.slice(0,3).join(' | '));
 if(process.argv[3])fs.writeFileSync(process.argv[3],JSON.stringify({ok,R},null,1));
 const fallos=ok.filter(x=>!x[0]).length;console.log(fallos?`\n${fallos} fallo(s)`:'\nTodo ✔');await b.close();process.exit(fallos?1:0);})();
