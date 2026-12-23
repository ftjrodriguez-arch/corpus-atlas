/* B10.4 · Genera las miniaturas de la galería «Explorar» (img/explorar/<id>.webp): abre cada escena en la app con la GPU real
   y guarda una captura recortada a 16:10 (640×400: nítida en teléfonos ×3). Uso (desde la raíz):
     CORPUS_GPU=1 NODE_PATH=<node_modules con playwright> node tools/explorar/capturar.js http://localhost:9017/index.html?diseno=actual [id1 id2 …]
   Sin ids, hace todas las tarjetas de XPL_ESC. */
const {abrir,espera}=require('../pruebas/comun_mov.js');const fs=require('fs'),path=require('path');
/* encuadre propio [x, y, ancho] en píxeles de la miniatura de 640×400 sin recortar; sin:1 quita los rótulos (a este tamaño no se leen) */
const ENC={neurona:[-62,10,548],sinapsis:[-25,90,460],acino:[27,5,592],vision:[80,45,464,1],encefalo:[41,90,288,1],art_hombro:[240,120,440],embrion:[110,45,416]};
const URL=process.argv[2],SOLO=process.argv.slice(3);const OUT=path.join(__dirname,'..','..','img','explorar');fs.mkdirSync(OUT,{recursive:true});
(async()=>{const P0=await abrir(URL,{vista:{width:1920,height:900}});const ids=await P0.ev("XPL_ESC.map(e=>e[0])");await P0.b.close();let mal=0;
 for(const id of ids){if(SOLO.length&&!SOLO.includes(id))continue;
  const P=await abrir(URL,{vista:{width:1920,height:900}}),{p,ev}=P;
  try{await ev("document.getElementById('welcome')&&(document.getElementById('welcome').hidden=true);0");
   await ev(`(()=>{const s=XPL_ESC.find(x=>x[0]==='${id}');xplCloseAll();s[4]();0})()`);
   await espera(id.startsWith('art_')||id.startsWith('ex_')?9000:7000);
   if(id.startsWith('ex_'))await espera(id==='ex_rodilla_flexoext'?9000:3000);
   /* quita lo que tapa el 3D: paneles y avisos del escenario, y en las escenas de iframe todo lo que no sea el lienzo y sus rótulos */
   const r=await p.evaluate(([ART,EXO])=>{const st=document.getElementById('stage'),sb=st.getBoundingClientRect();let x1=sb.right;
    const ifr=[...st.querySelectorAll('iframe')].find(f=>f.offsetParent&&f.getBoundingClientRect().width>100);
    if(ifr){const d=ifr.contentDocument,cs=[...d.querySelectorAll('canvas')].filter(c=>c.getBoundingClientRect().height>400),keep=new Set();for(const c of cs){let n=c;while(n){keep.add(n);n=n.parentElement;}}
     for(const e of d.querySelectorAll('body *')){if(keep.has(e)||cs.some(c=>c.contains(e)))continue;if(/^(SCRIPT|STYLE)$/.test(e.tagName))continue;if(e.closest('#labels,.lab,.rot,#rot'))continue;e.style.visibility='hidden';}
     const b=ifr.getBoundingClientRect();return {x:b.x,y:b.y,w:b.width,h:b.height};}
    for(const e of [...st.children]){if(EXO&&e.id==='exOv'){e.querySelectorAll('.exsub,.extop,.exfade,.exlab').forEach(x=>x.style.display='none');continue;}if(e.id==='labels'&&ART){e.style.display='none';continue;}if(e.id==='cv'||e.id==='labels'||e.tagName==='CANVAS')continue;const b=e.getBoundingClientRect();if(!e.offsetParent&&getComputedStyle(e).position!=='fixed')continue;
     if(b.width>250&&b.height>250&&b.x>sb.x+100)x1=Math.min(x1,b.x);e.style.visibility='hidden';}
    return {x:sb.x,y:sb.y,w:x1-sb.x,h:sb.height};},[/^(art|ex)_/.test(id),/^ex_/.test(id)]);
   await p.addStyleTag({content:'#toast,.toast{display:none!important}'});await p.evaluate(()=>window.dispatchEvent(new Event('resize')));await espera(1200);
   if(process.env.DEBUGCAP)await p.screenshot({path:'X:/tmp/corpus-v173/FINAL/B10/explorar/dbg_full_'+id+'.png'});console.log(JSON.stringify(r));
   let w=r.w,h=r.w*.625;if(h>r.h){h=r.h;w=h*1.6;}const clip={x:Math.round(r.x+(r.w-w)/2),y:Math.round(r.y+(r.h-h)/2),width:Math.round(w),height:Math.round(h)};
   const EN=ENC[id];if(EN){const u=clip.width/640,x0=clip.x,y0=clip.y;clip.width=Math.round(EN[2]*u);clip.height=Math.round(EN[2]*.625*u);clip.x=Math.round(x0+EN[0]*u);clip.y=Math.round(y0+EN[1]*u);if(EN[3])await p.addStyleTag({content:'#labels,.lab{display:none!important}'});}
   let png;if(id==='ex_rodilla_flexoext'){const u=await p.evaluate(()=>{const c=document.getElementById('cv');return __qa.render();});const b=Buffer.from(u.split(',')[1],'base64');png=b;const d=await p.evaluate(u=>new Promise(r=>{const i=new Image();i.onload=()=>r([i.width,i.height]);i.src=u;}),u);let ww=d[0],hh=ww*.625;if(hh>d[1]){hh=d[1];ww=hh*1.6;}clip.x=Math.round((d[0]-ww)/2);clip.y=Math.round((d[1]-hh)/2);clip.width=Math.round(ww);clip.height=Math.round(hh);}else png=await p.screenshot();/* captura completa y recorte aquí: con «clip» el lienzo WebGL de alguna escena sale en blanco */
   const b64=await p.evaluate(async ([b,k])=>{const im=new Image();await new Promise(r=>{im.onload=r;im.src='data:image/png;base64,'+b;});const c=document.createElement('canvas');c.width=640;c.height=400;const g=c.getContext('2d');g.imageSmoothingQuality='high';g.drawImage(im,k.x,k.y,k.width,k.height,0,0,640,400);return c.toDataURL('image/webp',.8).split(',')[1];},[png.toString('base64'),clip]);
   fs.writeFileSync(path.join(OUT,id+'.webp'),Buffer.from(b64,'base64'));console.log('✔',id,P.errores.length?P.errores.join(' | ').slice(0,200):'');}
  catch(e){console.log('✘',id,String(e).slice(0,200));mal=1;}finally{await P.b.close();}}
 process.exit(mal);})().catch(e=>{console.error(e);process.exit(2);});
