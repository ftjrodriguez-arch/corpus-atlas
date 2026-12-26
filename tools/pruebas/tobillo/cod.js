module.exports=`window.__T=(()=>{const HU=/^(Tibia|Fibula|Talus|Calcaneus|Navicular bone|Cuboid bone|.*cuneiform bone|.*metatarsal bone|.*phalanx of .* finger of foot|Sesamoid bones of foot)$/;
 function pose(S,a){KP.on=false;const J=ROM.find(x=>x.id==='tobillo');body.quaternion.identity();body.position.set(0,0,0);const act=a?[{jn:'ankle_'+S,q:qOf('ankle_'+S,{x:a,y:0,z:0})}]:[];MUS_HQ=true;MUS_PREV='#';try{deform(act);}finally{MUS_HQ=false;}clearTimeout(MUS_T);}
 return {HU,pose};})();0`;
