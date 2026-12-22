/* Piezas del encéfalo compartidas por los microtráileres del cuerpo calloso y del cerebelo: corteza de cada hemisferio en una superficie y cerebelo con folias en relieve (modelos/encefalo.glb), como en cerebro.js. */
const ENC=(()=>{const n=s=>s.split(' ').map(x=>'n'+x);
const E={hem:['hem_d','hem_i'],sb:['wm_d','wm_i'],cb:['cbl'],occ:['cx_occ_d'],tr:n('3022 3025 3034 3035 3038 3418 3009 3010 3018 3019 3020 3021 3039 3042 3040 3041'),pcs:n('3295 3377'),cc:['n2976'],tal:n('2994 2995'),sep:{value:0}};
const vU={vdef:'varying vec2 vU;',vert:'vU=uv;',fdef:'varying vec2 vU;'};
const piel=`{float h=clamp(smoothstep(.02,.45,vU.x)*.75+smoothstep(.45,.95,vU.y)*.45,0.,1.);vec3 b=diffuseColor.rgb;b*=mix(vec3(1.08,1.03,1.),vec3(.34,.15,.14),h);
 vec3 q=vPo*210.;q+=1.6*vec3(n31(q*.7),n31(q*.7+7.),n31(q*.7+13.));float a=abs(n31(q)-.5),c=abs(n31(q*2.3+4.)-.5);float vs=smoothstep(.035,.0,a)*.55+smoothstep(.04,.0,c)*.28;b=mix(b,vec3(.30,.035,.04),vs*(1.-.6*h)*.62);diffuseColor.rgb=b;}`;
const folia=`{diffuseColor.rgb*=mix(vec3(1.05),vec3(.34,.18,.17),clamp(vU.y*.85+smoothstep(.15,.8,vU.x)*.7,0.,1.));}`;
const EST=s=>`transformed.x+=${s==='d'?'-1.':'1.'}*uSep*smoothstep(1.646,1.700,position.y);`;/* los hemisferios se abren en V (E.sep, en metros): arriba se separan, abajo siguen unidos por el cuerpo calloso */
/* pinta lo que se usa y oculta lo demás */
E.pinta=()=>{for(const k in TR.p)TR.p[k].visible=false;
 for(const s of ['d','i']){TR.pinta('hem_'+s,TR.mat('cerebro',{u:{uSep:E.sep},vdef:vU.vdef+'uniform float uSep;',vert:vU.vert+EST(s),fdef:vU.fdef,color:'#b9847a',frag:piel,rel:.3,rug:.5,humedo:.35}));TR.pinta('wm_'+s,TR.mat('sustancia_blanca',{u:{uSep:E.sep},vdef:'uniform float uSep;',vert:EST(s),color:'#cbb7a5',rug:.55,humedo:.2}));}
 TR.pinta(E.occ,TR.mat('cerebro',{...vU,color:'#b9847a',brillo:'#c98bff',frag:piel,rel:.3,rug:.5,humedo:.35}));TR.pinta(E.cb,TR.mat('cerebro',{...vU,color:'#b98074',frag:folia,rel:.12,rug:.5,humedo:.3}));
 TR.pinta(E.cc,TR.mat('sustancia_blanca',{color:'#cdb692',rug:.6,humedo:.2}));TR.pinta([...E.tr,...E.pcs],TR.mat('sustancia_blanca',{color:'#c9aa95',rug:.5,humedo:.25}));TR.pinta(E.tal,TR.mat('cerebro',{color:'#a9675f'}));};
/* fibra que se enciende: uv.x = recorrido 0–1. uA, uB = posición de dos pulsos (−1 = apagado), uCor = 1 corta en el plano medio */
E.fibra=(color,o={})=>{const u={uA:{value:-1},uB:{value:-1},uCorte:{value:0},uSuelo:{value:o.suelo??-9},uBase:{value:o.base??.18},uAn:{value:o.an??.10}};const m=TR.mat('nervio',{color,brillo:color,rel:0,humedo:.2,vdef:'varying vec2 vF;',vert:'vF=uv;'+(o.gr?'transformed+=normal*'+o.gr+';':''),fdef:'varying vec2 vF;uniform float uA,uB,uCorte,uSuelo,uBase,uAn;',u,
 frag:'if(vPo.y<uSuelo+.014*fract(vF.y*91.3))discard;if(uCorte>0.&&abs(vPo.x)<uCorte)discard;',luz:`{float d=fract(vF.y*37.7)*.10-.05;float a=uA<-.5?0.:exp(-pow((vF.x-uA-d)/uAn,2.)),b=uB<-.5?0.:exp(-pow((vF.x-uB+d)/uAn,2.));outgoingLight=outgoingLight*uBase*2.2+uGl*(uBase*.55+2.4*max(a,b));}`});m.userData.f=u;return m;};
/* haz continuo por los puntos dados (metros), con uv.x = recorrido */
E.haz=(id,pts,r,mat)=>{const g=new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p=>new THREE.Vector3(...p)),false,'centripetal'),160,r,14,false),m=new THREE.Mesh(g,mat);TR.S.add(m);TR.p[id]=m;m.name=id;return m;};
return E;})();
