/* ───────── Materiales realistas (shaders) ───────── */
function addFiberDir(m){const g=m.geometry;if(g.attributes.fdir)return;const a=g.attributes.position.array,n=a.length/3;
  let cx=0,cy=0,cz=0;for(let i=0;i<n;i++){cx+=a[i*3];cy+=a[i*3+1];cz+=a[i*3+2];}cx/=n;cy/=n;cz/=n;
  let xx=0,xy=0,xz=0,yy=0,yz=0,zz=0;const st=Math.max(1,n/3000|0);
  for(let i=0;i<n;i+=st){const x=a[i*3]-cx,y=a[i*3+1]-cy,z=a[i*3+2]-cz;xx+=x*x;xy+=x*y;xz+=x*z;yy+=y*y;yz+=y*z;zz+=z*z;}
  let v=[0.3,1,0.2];for(let k=0;k<25;k++){const w=[xx*v[0]+xy*v[1]+xz*v[2],xy*v[0]+yy*v[1]+yz*v[2],xz*v[0]+yz*v[1]+zz*v[2]];const l=Math.hypot(...w)||1;v=w.map(t=>t/l);}
  /* abanico: las fibras convergen hacia el extremo más estrecho (tendón) */
  let tmin=1e9,tmax=-1e9;const t=new Float32Array(n);for(let i=0;i<n;i++){t[i]=(a[i*3]-cx)*v[0]+(a[i*3+1]-cy)*v[1]+(a[i*3+2]-cz)*v[2];if(t[i]<tmin)tmin=t[i];if(t[i]>tmax)tmax=t[i];}
  const L=tmax-tmin||1e-6,end=[[0,0,0,0,0],[0,0,0,0,0]];
  for(let i=0;i<n;i++){const u=(t[i]-tmin)/L;const e=u<0.1?0:u>0.9?1:-1;if(e<0)continue;const px=a[i*3],py=a[i*3+1],pz=a[i*3+2];const E=end[e];E[0]+=px;E[1]+=py;E[2]+=pz;E[3]++;
    const dx=px-cx-t[i]*v[0],dy=py-cy-t[i]*v[1],dz=pz-cz-t[i]*v[2];E[4]+=Math.hypot(dx,dy,dz);}
  const sp=end.map(E=>E[3]?E[4]/E[3]:1e9),k=sp[0]<sp[1]?0:1,E=end[k];const fan=E[3]&&Math.min(sp[0],sp[1])<0.6*Math.max(sp[0],sp[1]);
  const P=E[3]?[E[0]/E[3],E[1]/E[3],E[2]/E[3]]:[cx,cy,cz];
  const f=new Float32Array(n*3);for(let i=0;i<n;i++){let x=v[0],y=v[1],z=v[2];
    if(fan){const dx=P[0]-a[i*3],dy=P[1]-a[i*3+1],dz=P[2]-a[i*3+2],l=Math.hypot(dx,dy,dz);if(l>L*0.04){const sg=(dx*v[0]+dy*v[1]+dz*v[2])<0?-1:1;x=0.8*dx/l+0.2*v[0]*sg;y=0.8*dy/l+0.2*v[1]*sg;z=0.8*dz/l+0.2*v[2]*sg;}}
    f[i*3]=x;f[i*3+1]=y;f[i*3+2]=z;}g.setAttribute('fdir',new THREE.BufferAttribute(f,3));}
const TUBE_SYS=['arterial','venoso','nervioso_periferico','linfatico'];
/* dirección local del eje (vasos y nervios): PCA por celdas de 2 cm, suavizada con las celdas vecinas */
function addAxisDir(m){const g=m.geometry;if(g.attributes.fdir)return;const a=g.attributes.position.array,n=a.length/3,C=0.02,cells=new Map();
  const key=(x,y,z)=>x+','+y+','+z;const ci=new Int32Array(n*3);
  for(let i=0;i<n;i++){const x=Math.floor(a[i*3]/C),y=Math.floor(a[i*3+1]/C),z=Math.floor(a[i*3+2]/C);ci[i*3]=x;ci[i*3+1]=y;ci[i*3+2]=z;const k=key(x,y,z);
    let c=cells.get(k);if(!c){c={n:0,s:[0,0,0],q:[0,0,0,0,0,0]};cells.set(k,c);}c.n++;const px=a[i*3],py=a[i*3+1],pz=a[i*3+2];c.s[0]+=px;c.s[1]+=py;c.s[2]+=pz;c.q[0]+=px*px;c.q[1]+=px*py;c.q[2]+=px*pz;c.q[3]+=py*py;c.q[4]+=py*pz;c.q[5]+=pz*pz;}
  for(const c of cells.values()){const k=c.n,mx=c.s[0]/k,my=c.s[1]/k,mz=c.s[2]/k;const xx=c.q[0]/k-mx*mx,xy=c.q[1]/k-mx*my,xz=c.q[2]/k-mx*mz,yy=c.q[3]/k-my*my,yz=c.q[4]/k-my*mz,zz=c.q[5]/k-mz*mz;
    let v=[0.3,1,0.2];for(let t=0;t<16;t++){const w=[xx*v[0]+xy*v[1]+xz*v[2],xy*v[0]+yy*v[1]+yz*v[2],xz*v[0]+yz*v[1]+zz*v[2]];const l=Math.hypot(...w)||1;v=w.map(q=>q/l);}c.d=v;}
  const f=new Float32Array(n*3);const memo=new Map();
  for(let i=0;i<n;i++){const x=ci[i*3],y=ci[i*3+1],z=ci[i*3+2],k0=key(x,y,z);let r=memo.get(k0);
    if(!r){const d0=cells.get(k0).d;r=[0,0,0];for(let dx=-1;dx<=1;dx++)for(let dy=-1;dy<=1;dy++)for(let dz=-1;dz<=1;dz++){const c=cells.get(key(x+dx,y+dy,z+dz));if(!c)continue;
      const sg=Math.sign(c.d[0]*d0[0]+c.d[1]*d0[1]+c.d[2]*d0[2])||1,w=c.n*(dx||dy||dz?0.5:1);r[0]+=c.d[0]*sg*w;r[1]+=c.d[1]*sg*w;r[2]+=c.d[2]*sg*w;}
      const l=Math.hypot(...r)||1;r=r.map(q=>q/l);memo.set(k0,r);}
    f[i*3]=r[0];f[i*3+1]=r[1];f[i*3+2]=r[2];}
  g.setAttribute('fdir',new THREE.BufferAttribute(f,3));}
const NOISE_GLSL=`
float ckH(vec3 p){p=fract(p*0.3183099+.1);p*=17.0;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float ckN(vec3 x){vec3 i=floor(x);vec3 f=fract(x);f=f*f*(3.0-2.0*f);
 return mix(mix(mix(ckH(i),ckH(i+vec3(1,0,0)),f.x),mix(ckH(i+vec3(0,1,0)),ckH(i+vec3(1,1,0)),f.x),f.y),mix(mix(ckH(i+vec3(0,0,1)),ckH(i+vec3(1,0,1)),f.x),mix(ckH(i+vec3(0,1,1)),ckH(i+vec3(1,1,1)),f.x),f.y),f.z);}
float ckF(vec3 p){return 0.65*ckN(p)+0.35*ckN(p*2.07);}
`;
const FLOW_U={value:new THREE.Vector4(0.02,1.29,0.02,0)},FLOWON_U={value:0};
const STUDIO_U={value:0},ATLAS_U={value:0},LITE_U={value:0},CUT_U={value:0},CAP_U={value:0},IMG_U={value:0},SLAB_U={value:new THREE.Vector4(0,-1,0,0)},SLABON_U={value:0};
/* gris por tejido para el modo imagen médica: [TC, RM T1] */
const GRAYK={bone:[0.97,0.16],oseo:[0.97,0.16],muscle:[0.46,0.33],muscular:[0.46,0.33],insercion:[0.6,0.12],articular:[0.56,0.2],fascia:[0.5,0.28],bolsas:[0.42,0.35],
  skin:[0.42,0.62],piel:[0.42,0.62],mama:[0.4,0.7],artery:[0.82,0.06],arterial:[0.82,0.06],vein:[0.66,0.12],venoso:[0.66,0.12],nerve:[0.44,0.5],nervioso_periferico:[0.44,0.5],
  nervioso_central:[0.47,0.58],respiratorio:[0.05,0.04],digestivo:[0.5,0.44],urinario:[0.52,0.38],reproductor:[0.53,0.46],endocrino:[0.55,0.5],linfatico:[0.5,0.45],soft:[0.5,0.45]};
/* estilo atlas: colores de tejido fresco, fibras finas, tendones nacarados, hueso marfil */
const ATLAS_COL={/* v173: el matiz propio de cada músculo no tapa su tendón (antes lo cubría al 90 %); las piezas fibrosas (tinte claro) siguen igual */
 muscle:`if(ckAtlas>0.5){vec3 af=normalize(vFd+1e-5);vec3 q=(vObj-af*dot(vObj,af))+af*dot(vObj,af)*0.007;float fw=length(fwidth(q))*ckFq;float f0=1.0-smoothstep(0.2,0.7,fw*1.3),f1=1.0-smoothstep(0.2,0.7,fw*3.4),f2=1.0-smoothstep(0.2,0.7,fw*9.0);
   float s0=ckN(q*ckFq*1.3),s1=ckN(q*ckFq*3.4),s2=ckN(q*ckFq*9.0);
   float st=0.5+0.32*(s0-0.5)*f0+0.26*(s1-0.5)*f1+0.2*(s2-0.5)*f2;float fa=max(f0,0.0);ckSt=st;ckFa=fa;
   float tv=dot(vTn.rgb,vec3(0.33));vec3 red=vec3(0.30,0.040,0.026)*mix(0.80,1.18,tv)*mix(0.42,1.24,st)*mix(0.92,1.06,H);
   vec3 ten=vec3(0.56,0.47,0.37)*mix(0.86,1.06,st);diffuseColor.rgb=mix(red,ten,ckTen);if(vTn.a>0.6)diffuseColor.rgb=mix(diffuseColor.rgb,pow(vTn.rgb,vec3(2.2))*mix(0.5,1.15,st),clamp((vTn.a-0.6)*3.0,0.0,0.9)*(1.0-ckTen*step(vTn.g,0.6)));if(!gl_FrontFacing&&ckCut<0.5)diffuseColor.rgb*=0.5;}`,
 bone:`if(ckAtlas>0.5){float po=ckN(vObj*190.0),po2=ckN(vObj*48.0);diffuseColor.rgb=mix(vec3(0.72,0.63,0.47),vec3(0.86,0.78,0.60),0.85*po2+0.15*po)*mix(0.78,1.0,ckAO)*mix(1.0,0.82,ckCart*0.0);
   diffuseColor.rgb=mix(diffuseColor.rgb,vec3(0.58,0.66,0.74),ckCart*0.8);}`,
 artery:`if(ckAtlas>0.5){diffuseColor.rgb*=vec3(0.82,0.62,0.62);}`,
 lig:`if(ckAtlas>0.5){float fl=step(0.5,length(vFd));diffuseColor.rgb*=mix(1.0,mix(0.84,1.08,H),fl);}`,
 vein:`if(ckAtlas>0.5&&!(vTn.a>0.6&&vTn.r>vTn.b)){diffuseColor.rgb=mix(diffuseColor.rgb,vec3(0.03,0.13,0.30)*mix(0.85,1.1,H),0.75);}`,
 visc:`if(ckAtlas>0.5){vec3 c=diffuseColor.rgb;float ckM1=ckN(vObj*90.0),ckM2=ckN(vObj*260.0);ckSt=0.6*ckM1+0.4*ckM2;ckFa=1.0;
   float fat=smoothstep(0.03,0.12,c.g-c.b)*smoothstep(0.0,0.05,c.r-c.g+0.04)*step(0.25,c.g);
   c*=mix(0.8,1.1,ckSt);if(fat>0.0){float lob=ckN(vObj*380.0);ckSt=mix(ckSt,lob,fat);c=mix(c,c*mix(0.68,1.12,smoothstep(0.25,0.75,lob)),fat);}
   diffuseColor.rgb=c;}`,
 nerve:`if(ckAtlas>0.5){diffuseColor.rgb=mix(diffuseColor.rgb,vec3(0.82,0.58,0.12)*mix(0.86,1.08,H),0.78);}if(vTn.a>0.6)diffuseColor.rgb=mix(diffuseColor.rgb,pow(vTn.rgb,vec3(2.2))*mix(0.8,1.1,H),clamp((vTn.a-0.6)*3.0,0.0,0.92));`};
function corpusShader(sh,kind,noTint,gk){
  const cut=clipArr.length>0;/* v172: ckCap solo existe en la variante con corte; sin corte el texto del sombreador no cambia */
  sh.uniforms.ckStudio=STUDIO_U;sh.uniforms.ckAtlas=ATLAS_U;sh.uniforms.ckLite=LITE_U;sh.uniforms.ckCut=CUT_U;if(cut)sh.uniforms.ckCap=CAP_U;sh.uniforms.ckImg=IMG_U;sh.uniforms.ckSlab=SLAB_U;sh.uniforms.ckSlabOn=SLABON_U;sh.uniforms.ckFlow=FLOW_U;sh.uniforms.ckFlowOn=FLOWON_U;gk=gk||[0.5,0.45];
  const SSS={bone:0.08,muscle:0.32,soft:0.22,lig:0.26,visc:0.3,skin:0.45,artery:0.38,vein:0.42,nerve:0.22}[kind];
  const SSC={artery:'1.0,0.28,0.22',vein:'0.42,0.32,0.95',nerve:'1.0,0.86,0.55'}[kind]||'1.0,0.42,0.3';
  sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nattribute vec3 fdir;\nattribute vec3 vattr;\nattribute vec4 vtint;\nvarying vec3 vWp;\nvarying vec3 vObj;\nvarying vec3 vFd;\nvarying vec3 vVa;\nvarying vec4 vTn;')
    .replace('#include <begin_vertex>','#include <begin_vertex>\nvWp=(modelMatrix*vec4(transformed,1.0)).xyz;vObj=position;\n#ifdef KP_ON\nif(kpA.w!=1.0||kpU.y>0.5){vObj=(kpBI*vec4(vWp,1.0)).xyz;}\n#endif\nvFd=fdir;vVa=vattr;vTn=vtint;');
  const P={bone:{fq:520.0,b:0.0002/* v179: con 0,0022 el hueso parecía piedra porosa; la cortical es lisa */,c:[0.98,1.01],r:0.06},muscle:{fq:210.0,b:0.016,c:[0.9,1.03],r:0.2},soft:{fq:160.0,b:0.004,c:[0.97,1.02],r:0.0},visc:{fq:160.0,b:0.003,c:[0.96,1.03],r:0.05},artery:{fq:240.0,b:0.002,c:[0.95,1.03],r:0.08},vein:{fq:200.0,b:0.003,c:[0.93,1.04],r:0.06},nerve:{fq:900.0,b:0.007,c:[0.9,1.05],r:0.18},skin:{fq:900.0,b:0.0018,c:[0.985,1.015],r:0.1},lig:{fq:620.0,b:0.004,c:[0.9,1.06],r:0.16}}[kind];
  const map=['muscle','artery','vein','nerve','lig'].includes(kind)?'vec3 ckMap(vec3 p){vec3 f=normalize(vFd+1e-5);return (p-f*dot(p,f))+f*dot(p,f)*'+(kind==='nerve'?'0.03':kind==='muscle'?'0.07':kind==='lig'?'0.05':'0.12')+';}':'vec3 ckMap(vec3 p){return p;}';
  const h=`float ckAO=clamp(vVa.r*1.2,0.0,1.0);${kind==='skin'?'ckAO=mix(1.0,ckAO,0.3);':''}float ckTen=${kind==='muscle'&&noTint!=='p'?'smoothstep(0.15,0.75,vVa.g)':'0.0'};float ckCart=${kind==='bone'?'smoothstep(0.2,0.8,vVa.b)':'0.0'};float ckSt=0.5;float ckFa=0.0;float ckFq=${P.fq.toFixed(1)};float ckFw=length(fwidth(vObj))*ckFq;float ckAmp=1.0-smoothstep(0.12,0.5,ckFw);
    float H0=ckF(ckMap(vObj)*ckFq);float H=mix(0.5,H0,ckAmp*(1.0+0.6*ckStudio));`+(noTint?'':'diffuseColor.rgb=mix(diffuseColor.rgb,pow(vTn.rgb,vec3(2.2)),vTn.a);');
  sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nuniform float ckStudio;\nuniform float ckAtlas;\nuniform float ckLite;\nuniform float ckCut;\n'+(cut?'uniform float ckCap;\n':'')+'uniform float ckImg;\nuniform vec4 ckSlab;\nuniform float ckSlabOn;\nuniform vec4 ckFlow;\nuniform float ckFlowOn;\nvarying vec3 vWp;\nvarying vec3 vObj;\nvarying vec3 vFd;\nvarying vec3 vVa;\nvarying vec4 vTn;\n'+NOISE_GLSL+map)
    .replace('#include <color_fragment>','#include <color_fragment>\n'+h+`diffuseColor.rgb*=mix(${P.c[0].toFixed(2)},${P.c[1].toFixed(2)},H);
      ${kind==='bone'?'diffuseColor.rgb*=mix(vec3(0.90,0.88,0.83),vec3(1.03,1.02,1.0),ckN(vObj*22.0));':''}${kind==='skin'?'diffuseColor.rgb*=mix(vec3(0.95,0.93,0.94),vec3(1.03,1.0,0.97),ckN(vObj*14.0));diffuseColor.rgb*=mix(vec3(1.0),vec3(1.04,0.96,0.95),ckN(vObj*5.0)*0.6);':''}
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(0.80,0.76,0.66)*mix(0.95,1.04,H),ckTen);
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(0.66,0.76,0.84)*mix(0.97,1.03,H),ckCart*0.85);
      ${noTint==='p'?'':noTint==='a'&&kind==='muscle'?ATLAS_COL.muscle.replace('vec3(0.30,0.040,0.026)','diffuse*0.8').replace('if(vTn.a>0.6)','if(false)'):(ATLAS_COL[kind]||'')}`)
    .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\n'+(P.r?`roughnessFactor=clamp(roughnessFactor+(0.5-H)*${P.r.toFixed(2)},0.15,1.0);`:'')+`roughnessFactor=mix(roughnessFactor,0.30,ckTen);roughnessFactor=mix(roughnessFactor,0.22,ckCart);roughnessFactor=mix(roughnessFactor,${kind==='muscle'?'mix(0.52,0.3,ckTen)':kind==='bone'?'0.6':'roughnessFactor'},ckAtlas);`)
    .replace('#include <aomap_fragment>',`#include <aomap_fragment>
      reflectedLight.indirectDiffuse*=ckAO;reflectedLight.indirectSpecular*=ckAO*ckAO;
      reflectedLight.directDiffuse*=mix(1.0,ckAO,0.6+0.3*ckAtlas);reflectedLight.directSpecular*=mix(1.0,ckAO,0.8+0.15*ckAtlas);reflectedLight.indirectDiffuse*=mix(1.0,ckAO*ckAO,0.6*ckAtlas);
      {float ckRim=pow(1.0-clamp(abs(dot(normal,normalize(vViewPosition))),0.0,1.0),2.2);
       reflectedLight.indirectDiffuse+=diffuseColor.rgb*vec3(${SSC})*ckRim*${SSS.toFixed(2)}*(1.0+0.8*ckStudio)*(1.0-0.55*ckAtlas)*(0.4+0.6*ckAO);}`)
    .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
      ${(kind==='muscle'||kind==='visc')?`if(ckAtlas>0.5&&ckLite<0.5&&ckFa>0.01){vec2 dH=vec2(dFdx(ckSt),dFdy(ckSt))*${kind==='visc'?'0.0007':'0.0016'}*ckFa*(1.0-0.7*ckTen);vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition);vec3 ckR1=cross(sy,normal),ckR2=cross(normal,sx);float ckDt=dot(sx,ckR1);vec3 ckGr=sign(ckDt)*(dH.x*ckR1+dH.y*ckR2);normal=normalize(abs(ckDt)*normal-ckGr);}`:''}
      if(ckAmp>0.01&&ckLite<0.5){float ckE=0.25/ckFq;
        vec3 ckG=vec3(ckF(ckMap(vObj+vec3(ckE,0,0))*ckFq),ckF(ckMap(vObj+vec3(0,ckE,0))*ckFq),ckF(ckMap(vObj+vec3(0,0,ckE))*ckFq))-vec3(H0);
        ckG=(viewMatrix*vec4(ckG/ckE,0.0)).xyz;ckG-=normal*dot(ckG,normal);
        normal=normalize(normal-ckG*${P.b.toFixed(3)}*ckAmp*(1.0+0.6*ckStudio)*${kind==='bone'?'(1.0-0.35*ckAtlas)':'(1.0-1.0*ckAtlas)'}*(1.0-0.55*ckTen-0.8*ckCart));}`).replace('#include <dithering_fragment>',`#include <dithering_fragment>
      /* caras interiores vistas por rendijas entre piezas: suelo de carne oscura en vez de negro */
      if(!gl_FrontFacing&&${cut?'(ckCut<0.5||ckCap>0.5)':'ckCut<0.5'}&&ckImg<0.5){vec3 ckIn=pow(max(diffuseColor.rgb*mix(0.85,1.0,H),vec3(0.0)),vec3(0.4545))*${cut?'(ckCap>0.5?0.72:1.2)':'1.2'};gl_FragColor.rgb=max(gl_FragColor.rgb,min(ckIn,vec3(1.0)));}
      if(ckSlabOn>0.5&&${cut?'(gl_FrontFacing||ckCap>0.5)':'gl_FrontFacing'}&&dot(ckSlab.xyz,vWp)+ckSlab.w>0.006)discard;
      ${(kind==='artery'||kind==='vein')?`if(ckFlowOn>0.5){float ckD=distance(vWp,ckFlow.xyz);float ckP=ckD*60.0${kind==='artery'?'-':'+'}ckFlow.w*13.0;float ckB=pow(0.5+0.5*sin(ckP),8.0);gl_FragColor.rgb=gl_FragColor.rgb*0.75+vec3(${kind==='artery'?'1.0,0.42,0.32':'0.42,0.62,1.0'})*ckB*0.85;}`:''}
      ${kind==='skin'?`if(ckAtlas>0.5&&ckCut<0.5&&ckImg<0.5){if(!gl_FrontFacing)discard;float fr=pow(1.0-clamp(abs(dot(normal,normalize(vViewPosition))),0.0,1.0),1.6);gl_FragColor=vec4(mix(vec3(0.16,0.165,0.17),vec3(0.62,0.63,0.65),fr),clamp((0.14+0.66*fr)*min(1.0,diffuseColor.a*2.6),0.0,0.92));}`:''}
      {float ckG=ckImg>1.5?${gk[1].toFixed(2)}:${gk[0].toFixed(2)};
       if(ckCut>0.5&&${cut?'ckCap<0.5&&':''}!gl_FrontFacing){vec3 cc=ckImg>0.5?vec3(ckG*mix(0.9,1.06,H)):pow(max(diffuseColor.rgb*mix(0.82,1.0,H),vec3(0.0)),vec3(0.4545));gl_FragColor=vec4(cc*0.97,max(diffuseColor.a,0.0));}
       else if(ckImg>0.5){float l=dot(gl_FragColor.rgb,vec3(0.333));float b=dot(pow(max(diffuseColor.rgb,vec3(0.001)),vec3(0.4545)),vec3(0.333));gl_FragColor.rgb=vec3(ckG*clamp(l/max(b,0.05),0.35,1.25));}}`);
}
const WET=['articular','arterial','venoso','digestivo','respiratorio','urinario','reproductor','endocrino','linfatico','nervioso_central','nervioso_periferico','bolsas'];

