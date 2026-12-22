/* Pasa a variables los colores fijos de los estilos de Sala (src/03b) para que el tema claro («Lámina») solo tenga que redefinirlas.
   Se puede repetir: node tools/tema_tokens.js  — al unir ramas se toma el 03b de la otra rama y se vuelve a pasar. */
const fs=require('fs'),F=require('path').join(__dirname,'..','src','03b-estilos-diseno-sala.html');
let t=fs.readFileSync(F,'utf8');const n0=t;
/* el bloque de definiciones no se toca */
const MARCA='/* ◇ tokens */';
const DEF=`  ${MARCA}--t3:241,239,233;--f3:10,13,16;--a3:255,141,92;--velo:rgba(4,6,8,.78);--fondo:#0a0d10;--fondo1:#0b0e11;--sup:#14181c;--sup2:#1c2227;--inv:#14181c;--ahov:#ffa57e;--g1:#e4e2dc;--g2:#d5d5d0;--g3:#c9cac6;--g4:#a9acac;--g5:#a3a7a8;--g6:#8b9092;--eje:#ffd166;--mini:#1d242a;--escena:radial-gradient(60% 78% at 54% 45%,#36424b 0%,#1a2127 46%,#0a0d10 100%);\n`;
const L=t.split('\n');const i0=L.findIndex(l=>/^:is\(html\.da/.test(l)),i1=L.findIndex((l,i)=>i>i0&&/color-scheme:dark;/.test(l));
if(i0<0||i1<0)throw new Error('no encuentro el bloque de definiciones');
let cab=L.slice(0,i1+1).join('\n'),c=L.slice(i1+1).join('\n');
if(!t.includes(MARCA))cab+='\n'+DEF.trimEnd();else{const k=c.split('\n');if(k[0].includes(MARCA)){k.shift();c=k.join('\n');cab+='\n'+DEF.trimEnd();}}
const R=[[/radial-gradient\(60% 78% at 54% 45%,#36424b 0%,#1a2127 46%,#0a0d10 100%\)/g,'var(--escena)'],
[/rgba\(241,239,233,/g,'rgba(var(--t3),'],[/rgba\(1[01],1[34],1[67],/g,'rgba(var(--f3),'],[/rgba\(255,141,92,/g,'rgba(var(--a3),'],[/rgba\(4,6,8,\.78\)/g,'var(--velo)'],
[/background:#f1efe9!important;color:#14181c/g,'background:var(--ink)!important;color:var(--inv)'],
[/#f1efe9/g,'var(--ink)'],[/#1c0d05/g,'var(--accent-ink)'],[/#ff8d5c/g,'var(--accent)'],[/#ffb48a/g,'var(--rot)'],[/#ffa57e/g,'var(--ahov)'],
[/#0a0d10/g,'var(--fondo)'],[/#0b0e11/g,'var(--fondo1)'],[/#14181c/g,'var(--sup)'],[/#1c2227/g,'var(--sup2)'],[/#e4e2dc/g,'var(--g1)'],[/#d5d5d0/g,'var(--g2)'],[/#c9cac6/g,'var(--g3)'],[/#a9acac/g,'var(--g4)'],[/#a3a7a8/g,'var(--g5)'],[/#8b9092/g,'var(--g6)'],[/#ffd166/g,'var(--eje)'],[/#1d242a/g,'var(--mini)'],[/var\(--fondo2,#0c1013\)/g,'var(--fondo1)']];
for(const [a,b] of R)c=c.replace(a,b);
t=cab+'\n'+c;if(t!==n0)fs.writeFileSync(F,t);
console.log('colores fijos que quedan:',(c.match(/#[0-9a-fA-F]{6}\b|rgba\(\d[^)]*\)/g)||[]).join(' '));
