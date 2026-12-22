/* Piezas del encéfalo compartidas por los microtráileres: corteza por hemisferio, surcos y cerebelo. Ids del catálogo del atlas (modelos/cerebro.glb). */
const ENC=(()=>{const n=s=>s.split(' ').map(x=>'n'+x);
const girI=n('2904 2905 2913 2915 2919 2914 2923 2922 2925 2924 2933 2934 2937 2945 2938 2952 2941 2935 2944 2948 2958 2950 2962 2942 2955 2951 2954 2949'),surI=n('2907 2906 2909 2910 2912 2908 2918 2911 2917 2916 2921 2926 2936 2930 2932 2940 2927 2943 2929 2931 2957 2947 2939 2953 2946 2959 2956 2961 2960 2920 2928 2988 2987'),
 girD=n('3310 3321 3311 3329 3331 3319 3340 3330 3320 3339 3358 3325 3343 3328 3348 3351 3357 3341 3344 3361 3347 3350 3354 3356 3360 3364 3368 3355'),surD=n('3314 3315 3318 3323 3312 3316 3324 3338 3327 3342 3346 3333 3313 3349 3335 3317 3352 3336 3353 3322 3362 3367 3345 3332 3337 3359 3363 3365 3366 3372 3373 3326 3334 3371 3370');
const ver=n('3292 3296 3300 3303 3305 3291 3306 3299 3307'),cbD=n('3302 3381 3374 3375 3376 3378 3380 3383 3384').filter(x=>x!=='n3302'),cbI=n('3302 3290 3293 3294 3297 3301 3308 3309'),flo=n('3304 3382 3298 3379'),tr=n('3022 3025 3034 3035 3038 3418 3009 3010 3018 3019 3020 3021 3039 3042 3040 3041'),pcs=n('3295 3377');
const E={girI,surI,girD,surD,hemI:[...girI,...surI],hemD:[...girD,...surD],ver,cbD,cbI,flo,tr,pcs,sb:n('2983 3369'),cc:['n2976'],tal:n('2994 2995')};E.cor=[...E.hemI,...E.hemD];E.cb=[...ver,...cbD,...cbI,...flo];
/* pinta todo y deja oculto lo demás */
E.pinta=()=>{for(const k in TR.p)TR.p[k].visible=false;const def=false;E.usa=new Set();
 for(const [l,c] of [[girI,'#b98b80'],[surI,'#8d5b56'],[girD,'#b98b80'],[surD,'#8d5b56']])TR.pinta(l,TR.mat('cerebro',{color:c,rel:.5,esc:260,calor:.5}));
 TR.pinta(E.sb,TR.mat('sustancia_blanca'));TR.pinta(E.cc,TR.mat('sustancia_blanca',{color:'#f1e6d4'}));TR.pinta([...tr,...pcs],TR.mat('sustancia_blanca',{color:'#b99a84',rug:.55,humedo:.3}));TR.pinta(E.tal,TR.mat('cerebro',{color:'#a98a9a'}));
 for(const [l,c] of [[ver,'#c4917c'],[cbD,'#b07f74'],[cbI,'#b07f74'],[flo,'#c79f7e']])TR.pinta(l,TR.mat('cerebro_g',{color:c,esc:300,rel:.3,rug:.62,humedo:.25,fdef:'',frag:E.fol}));};
/* folias del cerebelo: láminas finas casi horizontales alrededor de su centro (relieve pintado, no geometría) */
E.fol=`{vec3 q=vPo-vec3(0.,1.588,-.030);float an=atan(q.y,-q.z-.004)*150.+fb(vPo*90.)*7.+abs(q.x)*90.;float f=.5+.5*sin(an);diffuseColor.rgb*=mix(.42,1.1,smoothstep(.02,.5,f));}`;
/* fibra que se enciende: uv.x = recorrido 0–1. uA, uB = posición de dos pulsos (−1 = apagado), uCor = 1 corta en el plano medio */
E.fibra=(color,o={})=>{const u={uA:{value:-1},uB:{value:-1},uCorte:{value:0},uBase:{value:o.base??.18},uAn:{value:o.an??.10}};const m=TR.mat('nervio',{color,brillo:color,rel:0,humedo:.2,vdef:'varying vec2 vF;',vert:'vF=uv;'+(o.gr?'transformed+=normal*'+o.gr+';':''),fdef:'varying vec2 vF;uniform float uA,uB,uCorte,uBase,uAn;',u,
 frag:'if(uCorte>0.&&abs(vPo.x)<uCorte)discard;',luz:`{float d=fract(vF.y*37.7)*.10-.05;float a=uA<-.5?0.:exp(-pow((vF.x-uA-d)/uAn,2.)),b=uB<-.5?0.:exp(-pow((vF.x-uB+d)/uAn,2.));outgoingLight=outgoingLight*uBase*2.2+uGl*(uBase*.55+2.4*max(a,b));}`});m.userData.f=u;return m;};
return E;})();
