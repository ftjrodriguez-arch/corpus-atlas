/* Escenas microscópicas de los tráileres: tejido modelado con campos de distancia (formas continuas, sin primitivas sueltas) y piezas repetidas.
   M3.red(f,caja,h,{loc,inv}) → malla de la superficie f=0 (redes de superficie, solo bloques cercanos). M3.inst(geo,mat,n) → piezas repetidas; .pon(i,pos,esc,quat,color).
   M3.piel(o) → material con brillo de borde (aspecto de microscopía electrónica coloreada) y niebla en profundidad (M3.nie). Todo determinista. */
const M3=(()=>{'use strict';
const cl=TR.cl,h3=(x,y,z)=>{let n=Math.imul(x,374761393)+Math.imul(y,668265263)+Math.imul(z,1274126177)|0;n=Math.imul(n^n>>>13,1274126177);return((n^n>>>16)>>>0)/4294967296;};
const ru=(x,y,z)=>{const a=Math.floor(x),b=Math.floor(y),c=Math.floor(z);x-=a;y-=b;z-=c;x=x*x*(3-2*x);y=y*y*(3-2*y);z=z*z*(3-2*z);const m=(p,q,k)=>p+(q-p)*k;
 return m(m(m(h3(a,b,c),h3(a+1,b,c),x),m(h3(a,b+1,c),h3(a+1,b+1,c),x),y),m(m(h3(a,b,c+1),h3(a+1,b,c+1),x),m(h3(a,b+1,c+1),h3(a+1,b+1,c+1),x),y),z)*2-1;};
const sU=(a,b,k)=>{const h=Math.max(k-Math.abs(a-b),0)/k;return Math.min(a,b)-h*h*k*.25;},sX=(a,b,k)=>-sU(-a,-b,k);
const elip=(x,y,z,a,b,c)=>{const k0=Math.hypot(x/a,y/b,z/c),k1=Math.hypot(x/a/a,y/b/b,z/c/c);return k1<1e-9?-Math.min(a,b,c):k0*(k0-1)/k1;};
/* cono redondeado aproximado entre a (radio ra) y b (radio rb) */
const cap=(x,y,z,s)=>{const dx=s[4]-s[0],dy=s[5]-s[1],dz=s[6]-s[2],px=x-s[0],py=y-s[1],pz=z-s[2];const t=cl((px*dx+py*dy+pz*dz)/(dx*dx+dy*dy+dz*dz+1e-12));return Math.hypot(px-dx*t,py-dy*t,pz-dz*t)-(s[3]+(s[7]-s[3])*t);};
function red(f,[a,b],h,o={}){const B=8,nx=Math.ceil((b[0]-a[0])/h/B)*B,ny=Math.ceil((b[1]-a[1])/h/B)*B,nz=Math.ceil((b[2]-a[2])/h/B)*B,X=nx+1,XY=X*(ny+1),G=new Float32Array(XY*(nz+1)).fill(NaN),rb=B*h*.87*(o.marg||1.35),act=[];
 for(let k=0;k<nz;k+=B)for(let j=0;j<ny;j+=B)for(let i=0;i<nx;i+=B){const x=a[0]+(i+B/2)*h,y=a[1]+(j+B/2)*h,z=a[2]+(k+B/2)*h,g=o.loc?o.loc(x,y,z,rb):f;if(!g)continue;if(Math.abs(g(x,y,z))>rb)continue;act.push([i,j,k]);for(let r=0;r<=B;r++)for(let q=0;q<=B;q++)for(let p=0;p<=B;p++){const n=i+p+(j+q)*X+(k+r)*XY;if(G[n]!==G[n])G[n]=g(a[0]+(i+p)*h,a[1]+(j+q)*h,a[2]+(k+r)*h);}}
 const id=new Map(),P=[],N=[],I=[],e=h*.4,E=[[0,1],[2,3],[4,5],[6,7],[0,2],[1,3],[4,6],[5,7],[0,4],[1,5],[2,6],[3,7]],v=new Float64Array(8);
 for(const [bi,bj,bk] of act){const g=o.loc?o.loc(a[0]+(bi+B/2)*h,a[1]+(bj+B/2)*h,a[2]+(bk+B/2)*h,rb):f;for(let k=bk;k<bk+B;k++)for(let j=bj;j<bj+B;j++)for(let i=bi;i<bi+B;i++){const n=i+j*X+k*XY;let m=0;for(let c=0;c<8;c++){v[c]=G[n+(c&1)+(c>>1&1)*X+(c>>2)*XY];if(v[c]<0)m|=1<<c;}if(m===0||m===255)continue;let x=0,y=0,z=0,q=0;for(const [p,r] of E){if((v[p]<0)===(v[r]<0))continue;const t=v[p]/(v[p]-v[r]);x+=(p&1)+((r&1)-(p&1))*t;y+=(p>>1&1)+((r>>1&1)-(p>>1&1))*t;z+=(p>>2)+((r>>2)-(p>>2))*t;q++;}
  x=a[0]+(i+x/q)*h;y=a[1]+(j+y/q)*h;z=a[2]+(k+z/q)*h;let nx_,ny_,nz_;for(let w=0;w<2;w++){const d1=g(x+e,y-e,z-e),d2=g(x-e,y-e,z+e),d3=g(x-e,y+e,z-e),d4=g(x+e,y+e,z+e);nx_=d1-d2-d3+d4;ny_=-d1-d2+d3+d4;nz_=-d1+d2-d3+d4;const l=Math.hypot(nx_,ny_,nz_)||1;nx_/=l;ny_/=l;nz_/=l;if(!w){const d=cl(g(x,y,z),-h*.5,h*.5)*.9;x-=nx_*d;y-=ny_*d;z-=nz_*d;}}
  id.set(n,P.length/3);P.push(x,y,z);const s=o.inv?-1:1;N.push(nx_*s,ny_*s,nz_*s);}}
 const D=[1,X,XY];for(const n of id.keys()){const v0=G[n];for(let ax=0;ax<3;ax++){const v1=G[n+D[ax]];if((v0<0)===(v1<0))continue;const u=D[(ax+1)%3],w=D[(ax+2)%3],A=id.get(n),b1=id.get(n-u),c=id.get(n-u-w),d=id.get(n-w);if(b1===undefined||c===undefined||d===undefined)continue;let fl=v0<0;if(o.inv)fl=!fl;fl?I.push(A,b1,c,A,c,d):I.push(A,c,b1,A,d,c);}}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));g.setIndex(I);return g;}
const une=L=>{let n=0,m=0;for(const g of L){n+=g.attributes.position.count;m+=g.index.count;}const P=new Float32Array(n*3),N=new Float32Array(n*3),I=new Uint32Array(m);let a=0,b=0;for(const g of L){P.set(g.attributes.position.array,a*3);N.set(g.attributes.normal.array,a*3);const x=g.index.array;for(let i=0;i<x.length;i++)I[b+i]=x[i]+a;a+=g.attributes.position.count;b+=x.length;}const o=new THREE.BufferGeometry();o.setAttribute('position',new THREE.BufferAttribute(P,3));o.setAttribute('normal',new THREE.BufferAttribute(N,3));o.setIndex(new THREE.BufferAttribute(I,1));return o;};
/* pared con espesor: cara de fuera y cara de dentro; al cortarla se ve maciza (material con tapa) */
const pared=(f,c,h,th,o={})=>une([red(f,c,h,o),red((x,y,z)=>f(x,y,z)+th,c,h,{...o,inv:true,loc:o.loc&&((x,y,z,r)=>{const g=o.loc(x,y,z,r+th);return g&&((x,y,z)=>g(x,y,z)+th);})})]);
const nie={c:{value:new THREE.Color('#0a1a22').convertSRGBToLinear()},d:{value:1},k:{value:0}};
/* un solo programa para casi todo (compilar cada variante cuesta ~2 s la primera vez): lo particular va en valores (o.v)
   uHy,uHo: agujeros circulares en una lámina horizontal (x, z, r²) · uFr: frente de luz por x · uPs: brillo general · uVe: mezcla membrana → vesícula por altura · uVi: brillo por color de instancia */
const NH=24,ag=(L,r)=>[...Array(NH)].map((_,i)=>L[i]?new THREE.Vector3(L[i][0],L[i][1],(L[i][2]||r)**2):new THREE.Vector3(99,99,0));const col=c=>new THREE.Color(c).convertSRGBToLinear();
const piel=(o={})=>{const v={uHy:99,uHo:null,uFr:-99,uFl:.3,uPs:0,uVe:0,uVi:0,uTi:null,...(o.v||{})},U={uNc:nie.c,uNd:nie.d,uNk:nie.k,uRi:{value:col(o.borde||o.color).multiplyScalar(o.kb??.9)}};for(const k in v)U[k]=v[k]&&v[k].value!==undefined&&!v[k].isColor?v[k]:{value:v[k]};U.uHo=v.uHo?{value:v.uHo}:{value:ag([],0)};U.uTi=v.uTi?{value:col(v.uTi)}:{value:col('#ffa050')};
 return TR.mat('organo',{esc:60,rel:.35,calor:.1,humedo:.35,rug:.5,tapa:true,...o,u:{...U,...(o.u||{})},
 fdef:`uniform vec3 uNc,uRi,uTi;uniform float uNd,uNk,uHy,uFr,uFl,uPs,uVe,uVi;uniform vec3 uHo[${NH}];vec3 cuC;vec3 corB(){return uCor;}
#define uCor cuC
`+(o.fdef||''),frag:`cuC=corB();if(abs(vPo.y-uHy)<.02){float hh=9.;for(int i=0;i<${NH};i++){vec2 qq=vPo.xz-uHo[i].xy;hh=min(hh,dot(qq,qq)-uHo[i].z);}if(hh<0.)discard;}if(uVe>0.){float av=smoothstep(.02,.063,vPo.y-uVe);cuC=mix(cuC,vec3(.871,.376,.231),av);diffuseColor.rgb*=mix(vec3(1.),vec3(.906,.448,1.55),av);}${o.frag||''}`,
 luz:`{float f2=pow(1.-clamp(abs(dot(normalize(vViewPosition),normal)),0.,1.),2.2);outgoingLight+=uRi*f2;float xf=vPo.x-uFr;if(uFr>-50.)outgoingLight+=uTi*(xf<0.?exp(xf/uFl):exp(-xf/.045))*(.5+1.*fb(vPo*22.))*1.5;if(uPs>0.)outgoingLight+=uTi*uPs*(.25+.5*fb(vPo*16.));
#ifdef USE_COLOR
outgoingLight+=uTi*max(0.,vColor.r-1.)*uVi;
#endif
${o.luz||''}outgoingLight=mix(outgoingLight,uNc,1.-exp(-max(0.,vViewPosition.z-uNd)*uNk));}`});};
const Mx=new THREE.Matrix4(),Q0=new THREE.Quaternion(),Es=new THREE.Vector3(),Cc=new THREE.Color();
const inst=(g,m,n,o={})=>{const I=new THREE.InstancedMesh(g,m,n);I.frustumCulled=false;I.castShadow=o.somb!==false;I.receiveShadow=true;TR.S.add(I);if(o.col){I.instanceColor=new THREE.InstancedBufferAttribute(new Float32Array(n*3).fill(1),3);}
 I.pon=(i,p,e,q,c)=>{if(e.isVector3)Es.copy(e);else Es.setScalar(Math.max(e,0));Mx.compose(p,q||Q0,Es);I.setMatrixAt(i,Mx);if(c!==undefined&&I.instanceColor)I.instanceColor.setXYZ(i,c.r,c.g,c.b);};I.ya=()=>{I.instanceMatrix.needsUpdate=true;if(I.instanceColor)I.instanceColor.needsUpdate=true;};return I;};
const pieza=(g,m)=>{const x=new THREE.Mesh(g,m);x.frustumCulled=false;x.castShadow=x.receiveShadow=true;if(m.userData.dep)x.customDepthMaterial=m.userData.dep;TR.S.add(x);return x;};
/* halo de luz suave (aditivo) */
let tx;const halo=(c,k=1)=>{if(!tx){const q=document.createElement('canvas');q.width=q.height=128;const g=q.getContext('2d'),r=g.createRadialGradient(64,64,0,64,64,64);for(let i=0;i<=10;i++){const u=i/10;r.addColorStop(u,`rgba(255,255,255,${Math.pow(1-u,2.2)})`);}g.fillStyle=r;g.fillRect(0,0,128,128);tx=new THREE.CanvasTexture(q);}const s=new THREE.Sprite(new THREE.SpriteMaterial({map:tx,color:new THREE.Color(c).convertSRGBToLinear(),transparent:true,opacity:k,blending:THREE.AdditiveBlending,depthWrite:false}));TR.S.add(s);return s;};
/* geometría pesada: sale ya hecha del GLB (tools/hornear_micro.js la calcula una vez con ?hornea); sin GLB se calcula aquí */
const HOR={},HO=/[?&]hornea/.test(location.search);const geo=(n,f)=>{const m=TR.p['g_'+n];if(m&&!HO){TR.S.remove(m);delete TR.p['g_'+n];const g=m.geometry;for(const [a,b] of [['_ad','aD'],['_as','aS']])if(g.attributes[a]){g.setAttribute(b,g.attributes[a]);g.deleteAttribute(a);}return g;}return HOR[n]=f();};
const h1=(i,k)=>h3(i,k,77);
/* red de tubos: segmentos [x,y,z,r, x,y,z,r]; solo se miran los cercanos a cada bloque */
const tubos=(L,k=.03,ex)=>(x,y,z,r)=>{const Q=L.filter(s=>cap(x,y,z,s)<r+k*2);if(!Q.length&&!ex)return null;return(x,y,z)=>{let d=ex?ex(x,y,z):9;for(const s of Q)d=sU(d,cap(x,y,z,s),k);return d;};};
/* segmentos a lo largo de una curva; r(u) = radio */
const tramo=(c,n,r)=>{const o=[];let a=c.getPoint(0);for(let i=1;i<=n;i++){const b=c.getPoint(i/n);o.push([a.x,a.y,a.z,r((i-1)/n),b.x,b.y,b.z,r(i/n)]);a=b;}return o;};
/* glóbulo rojo: disco bicóncavo de radio 1 */
const globulo=()=>red((x,y,z)=>{const q=Math.hypot(x,z),h=.36*Math.sqrt(Math.max(0,1-q*q))*(.42+1.5*q*q-.9*q*q*q*q);return q<1?(Math.abs(y)-h)*.7:Math.hypot(q-1,y);},[[-1.15,-.5,-1.15],[1.15,.5,1.15]],.075,{marg:2});
return{tubos,tramo,globulo,ru,sU,sX,elip,cap,red,une,pared,piel,inst,pieza,nie,halo,h1,h3,geo,HOR,ag};})();
