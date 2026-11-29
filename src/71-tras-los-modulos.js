/* ◆ fin de los módulos de articulaciones */
/* ───── Precalentado en tiempo libre: el mapa costillas-escápula y el estilo de las pestañas se calculan cuando nadie toca la pantalla,
   así abrir Movimiento o Estudiar la primera vez no se nota ───── */
(()=>{const warm=()=>{try{if(typeof stcInit==='function')stcInit();}catch(e){}
    try{for(const t of ['mov','lec','estr','planos']){const w=document.getElementById('tab-'+t);if(w&&w.hidden&&currentTab!==t){w.style.visibility='hidden';w.hidden=false;w.offsetHeight;w.hidden=true;w.style.visibility='';}}}catch(e){}};
  const ric=window.requestIdleCallback?f=>requestIdleCallback(f,{timeout:5000}):f=>setTimeout(f,1500);let n=0;
  const go=()=>{if(SYS.oseo&&SYS.oseo.state==='loaded')ric(warm);else if(n++<90)setTimeout(go,1000);};setTimeout(go,2500);})();
/* ───── Hoja inferior fluida (teléfono) ─────
   Antes cada movimiento del dedo cambiaba la altura del panel (miles de nodos), la variable --sheet de toda la página
   y la cámara 3D: el navegador recalculaba todo y redibujaba el modelo en cada fotograma. Ahora, mientras se arrastra
   o se anima, el panel solo se desplaza con transform (lo hace la GPU) y la altura real se aplica una vez al final. */
(()=>{const p=$('#panel'),h=$('#sheetH'),top=p&&p.querySelector('.ptop');if(!p||!h)return;
  const base=setSheet;let anim=0,raf=0,cur=0,hF=0;
  const nv=()=>(typeof window.MNAV_H==='number'&&document.body.classList.contains('mnav'))?window.MNAV_H:0;
  const visH=()=>Math.round((innerHeight-nv())-p.getBoundingClientRect().top);
  const hold=H=>{p.classList.add('dragging','sheetmove');p.style.height=H+'px';p.style.bottom=nv()+'px';};
  const finish=st=>{p.style.transition='';p.style.transform='';base(st);requestAnimationFrame(()=>p.classList.remove('dragging','sheetmove'));};
  function animTo(st,from){clearTimeout(anim);const tgt=sheetH(st);if(from==null)from=visH();
    if(!isPhone()||Math.abs(tgt-from)<3||document.hidden){finish(st);return;}
    const H=Math.max(tgt,from,p.getBoundingClientRect().height);hold(H);p.style.transition='none';p.style.transform=`translate3d(0,${H-from}px,0)`;p.getBoundingClientRect();
    p.style.transition='transform .22s cubic-bezier(.2,.8,.2,1)';p.style.transform=`translate3d(0,${H-tgt}px,0)`;anim=setTimeout(()=>finish(st),235);}
  setSheet=function(st){if(!isPhone()||!p.getClientRects().length)return base(st);sheetState=st;animTo(st);};
  /* arrastre: desde el asa o desde la cabecera del panel (buscador y pestañas) */
  let y0=null,h0=0,moved=false,src=null,pid=null,lastEnd=0;
  const down=e=>{if(!isPhone()||(e.button||0)>0)return;const fromTop=e.currentTarget===top;if(fromTop&&e.target.closest('.results'))return;
    clearTimeout(anim);y0=e.clientY;h0=visH();moved=false;src=e.currentTarget;pid=e.pointerId;};
  const move=e=>{if(y0==null||e.pointerId!==pid)return;const d=y0-e.clientY;
    if(!moved){if(Math.abs(d)<(src===h?4:10))return;moved=true;hF=Math.max(sheetH('full'),h0);hold(hF);p.style.transition='none';p.style.transform=`translate3d(0,${hF-h0}px,0)`;
      try{src.setPointerCapture(pid);}catch(_){}const q=$('#q');if(src===top&&document.activeElement===q)q.blur();}
    cur=Math.max(PHY.on?30:110,Math.min(hF,h0+d));if(!raf)raf=requestAnimationFrame(()=>{raf=0;p.style.transform=`translate3d(0,${hF-cur}px,0)`;});};
  const up=e=>{if(y0==null||e.pointerId!==pid)return;y0=null;cancelAnimationFrame(raf);raf=0;
    if(!moved){if(src===h)setSheet(sheetState==='mini'||sheetState==='peek'?'half':sheetState==='half'?'full':(PHY.on?'mini':'peek'));return;}
    lastEnd=Date.now();const lo=PHY.on?'mini':'peek';const c=[[lo,sheetH(lo)],['half',sheetH('half')],['full',sheetH('full')]].sort((a,b)=>Math.abs(a[1]-cur)-Math.abs(b[1]-cur))[0][0];
    sheetState=c;animTo(c,cur);};
  for(const el of [h,top]){if(!el)continue;el.addEventListener('pointerdown',down);el.addEventListener('pointermove',move);el.addEventListener('pointerup',up);el.addEventListener('pointercancel',up);}
  /* el toque que termina un arrastre no abre pestañas ni el buscador */
  top&&top.addEventListener('click',e=>{if(Date.now()-lastEnd<350){e.stopPropagation();e.preventDefault();}},true);
})();

})();
