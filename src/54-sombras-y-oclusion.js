/* ───── Sombras suaves de la luz principal: los músculos proyectan sombra sobre lo que tienen debajo ───── */
var SHD={on:false,last:new V3(),base:new V3(1.4,2.6,2.6),R:0,f:0,t:0};
function shadowsSetup(){const on=!lite;renderer.shadowMap.enabled=on;renderer.shadowMap.type=THREE.PCFSoftShadowMap;key.castShadow=on;
  if(on){const n=isPhone()?1024:2048;if(key.shadow.mapSize.x!==n){key.shadow.mapSize.set(n,n);if(key.shadow.map){key.shadow.map.dispose();key.shadow.map=null;}}key.shadow.bias=-0.0006;key.shadow.normalBias=0.006;key.shadow.radius=4;key.shadow.camera.near=0.05;key.shadow.camera.far=8;}
  if(!key.target.parent)scene.add(key.target);SHD.on=on;SHD.t=99;for(const k in MAT)MAT[k].needsUpdate=true;}
function shadowsTick(dt){if(!SHD.on)return;if(!key.position.equals(SHD.last))SHD.base.copy(key.position).sub(key.target.position);
  const d=SHD.base.clone().normalize();key.target.position.copy(orb.tgt);key.position.copy(orb.tgt).addScaledVector(d,3.5);SHD.last.copy(key.position);
  const R=Math.min(1.25,Math.max(0.14,orb.r*0.5));if(Math.abs(R-SHD.R)>SHD.R*0.06){SHD.R=R;const c=key.shadow.camera;c.left=-R;c.right=R;c.top=R;c.bottom=-R;c.updateProjectionMatrix();}
  SHD.t+=dt;if(SHD.t>0.8){SHD.t=0;for(const m of meshes){m.receiveShadow=true;const mt=m.material;m.castShadow=!!(m.visible&&mt&&!mt.transparent&&mt.opacity>0.98);}}
  if(isPhone()){renderer.shadowMap.autoUpdate=false;if((++SHD.f)%2===0)renderer.shadowMap.needsUpdate=true;}else renderer.shadowMap.autoUpdate=true;}
try{shadowsSetup();}catch(e){}

/* ───── Oclusión ambiental en pantalla: oscurece pliegues y contactos entre estructuras (solo en equipos capaces) ───── */
var AO={on:false,rt:null,aoRT:null,dm:null,q1:null,q2:null,sc1:null,sc2:null,cam:null,w:0,h:0};
function aoSetup(){const ok=!lite&&(!isPhone()||(navigator.deviceMemory||4)>=6)&&(renderer.capabilities.isWebGL2||!!renderer.extensions.get('WEBGL_depth_texture'));AO.on=!!ok;if(!AO.on)return;
  if(!AO.dm){AO.dm=new THREE.MeshBasicMaterial({colorWrite:false,side:THREE.DoubleSide});/* doble cara: la profundidad debe coincidir con lo que se pinta (las caras interiores visibles por rendijas) */AO.cam=new THREE.OrthographicCamera(-1,1,1,-1,0,1);
    const vs='varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.0,1.0);}';
    AO.q1=new THREE.ShaderMaterial({uniforms:{tD:{value:null},pInv:{value:new THREE.Matrix4()},pM:{value:new THREE.Matrix4()},rad:{value:0.02},str:{value:1.4}},vertexShader:vs,depthTest:false,depthWrite:false,
      fragmentShader:`uniform sampler2D tD;uniform mat4 pInv;uniform mat4 pM;uniform float rad;uniform float str;varying vec2 vUv;
      vec3 vp(vec2 uv){float d=texture2D(tD,uv).x;vec4 c=pInv*vec4(uv*2.0-1.0,d*2.0-1.0,1.0);return c.xyz/c.w;}
      float hs(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
      void main(){float d=texture2D(tD,vUv).x;if(d>0.99999){gl_FragColor=vec4(1.0);return;}vec3 P=vp(vUv);
        vec3 N=normalize(cross(vp(vUv+vec2(0.0015,0.0))-P,vp(vUv+vec2(0.0,0.0015))-P));if(dot(N,P)>0.0)N=-N;
        float a0=hs(vUv*997.0)*6.2831,ao=0.0;
        for(int i=0;i<12;i++){float fi=float(i);float t=(fi+0.5)/12.0;float ang=a0+fi*2.39996;float z=sqrt(1.0-t);vec3 k=vec3(cos(ang)*sqrt(t),sin(ang)*sqrt(t),z);
          vec3 up=abs(N.z)<0.99?vec3(0.0,0.0,1.0):vec3(1.0,0.0,0.0);vec3 T=normalize(cross(up,N)),B=cross(N,T);vec3 dir=T*k.x+B*k.y+N*k.z;
          float sc=mix(0.15,1.0,t*t);vec3 S=P+dir*rad*sc;vec4 o=pM*vec4(S,1.0);vec2 su=o.xy/o.w*0.5+0.5;if(su.x<0.0||su.y<0.0||su.x>1.0||su.y>1.0)continue;
          float sz=vp(su).z;float rc=1.0-smoothstep(0.5*rad,1.5*rad,abs(P.z-sz));ao+=step(S.z+0.025*rad,sz)*rc;}
        /* suelo con rodilla suave: igual que antes hasta 0.7, luego tiende a 0.58 (las rendijas leen como profundidad, no como agujeros negros) */float x=str*ao/12.0;float v=x<0.3?1.0-x:0.58+0.12*exp(-(x-0.3)/0.12);gl_FragColor=vec4(vec3(clamp(v,0.0,1.0)),1.0);}`});
    AO.q1.extensions={derivatives:true};
    AO.q2=new THREE.ShaderMaterial({uniforms:{tA:{value:null},px:{value:new THREE.Vector2()}},vertexShader:vs,depthTest:false,depthWrite:false,transparent:true,blending:THREE.MultiplyBlending,premultipliedAlpha:true,
      fragmentShader:`uniform sampler2D tA;uniform vec2 px;varying vec2 vUv;void main(){float s=0.0;for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++)s+=texture2D(tA,vUv+vec2(float(x),float(y))*px*1.5).r;s/=9.0;gl_FragColor=vec4(vec3(s),1.0);}`});
    AO.sc1=new THREE.Scene();AO.sc1.add(new THREE.Mesh(new THREE.PlaneGeometry(2,2),AO.q1));AO.sc2=new THREE.Scene();AO.sc2.add(new THREE.Mesh(new THREE.PlaneGeometry(2,2),AO.q2));}}
function aoSize(){const sz=renderer.getDrawingBufferSize(new THREE.Vector2());if(sz.x===AO.w&&sz.y===AO.h&&AO.rt)return;AO.w=sz.x;AO.h=sz.y;
  if(AO.rt){AO.rt.dispose();AO.aoRT.dispose();}const dt=new THREE.DepthTexture(sz.x,sz.y);dt.type=THREE.UnsignedIntType;
  AO.rt=new THREE.WebGLRenderTarget(sz.x,sz.y,{depthTexture:dt,depthBuffer:true,stencilBuffer:false});AO.aoRT=new THREE.WebGLRenderTarget(Math.max(1,sz.x>>1),Math.max(1,sz.y>>1),{depthBuffer:false});}
function aoRender(){if(!AO.on||CUT_U.value>0.5||SLABON_U.value>0.5||xray)return;aoSize();const hid=[];
  scene.traverse(o=>{if(!o.visible)return;if(o.isSprite||o.isPoints||o.isLine){o.visible=false;hid.push(o);return;}if(o.isMesh){const m=o.material;if(!m||m.transparent||m.opacity<0.99||m===undefined){o.visible=false;hid.push(o);}}});
  const bg=scene.background;scene.background=null;scene.overrideMaterial=AO.dm;AO.dm.clippingPlanes=clipArr;const ac=renderer.autoClear,sm=renderer.shadowMap.autoUpdate;renderer.shadowMap.autoUpdate=false;
  renderer.setRenderTarget(AO.rt);renderer.clear();renderer.render(scene,camera);scene.overrideMaterial=null;scene.background=bg;for(const o of hid)o.visible=true;
  AO.q1.uniforms.tD.value=AO.rt.depthTexture;AO.q1.uniforms.pInv.value.copy(camera.projectionMatrixInverse);AO.q1.uniforms.pM.value.copy(camera.projectionMatrix);AO.q1.uniforms.rad.value=Math.min(0.05,Math.max(0.004,orb.r*0.022));
  renderer.setRenderTarget(AO.aoRT);renderer.render(AO.sc1,AO.cam);renderer.setRenderTarget(null);
  AO.q2.uniforms.tA.value=AO.aoRT.texture;AO.q2.uniforms.px.value.set(1/AO.aoRT.width,1/AO.aoRT.height);renderer.autoClear=false;renderer.render(AO.sc2,AO.cam);renderer.autoClear=ac;renderer.shadowMap.autoUpdate=sm;}
try{aoSetup();}catch(e){AO.on=false;}

