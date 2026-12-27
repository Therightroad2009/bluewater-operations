const fs=require('fs');let s=fs.readFileSync(__dirname+'/h.js','utf8');
s=s.replace(/fin\(\);const a=\[\];for[\s\S]*?a\.sort\(\(x,y\)=>x-y\);/,`fin();const T=()=>{let b=1e9;for(let i=0;i<2;i++){const t=__real();__step(1);fin();b=Math.min(b,__real()-t)}return Math.round(b)};const o={all:T()};
 const w=(n,a,b)=>{a();__step(1);o[n]=o.all-T();b()};const O=perf.off;w('sea',()=>sea.visible=false,()=>sea.visible=true);w('wake',()=>O.wake=1,()=>O.wake=0);w('shadow',()=>O.shadow=1,()=>O.shadow=0);w('ship',()=>ship.visible=false,()=>ship.visible=true);w('terr',()=>terrain.group.visible=false,()=>terrain.group.visible=true);w('spray',()=>O.spray=1,()=>O.spray=0);
 if(window.cache_||typeof cache!=='undefined'){const u=cache.update;w('cache',()=>cache.update=()=>{},()=>cache.update=u)}
 const a=[0,0];a.o=o;`).replace("return{ms:a[1].toFixed(0)","return{...a.o,ms:0");
module._compile(s,__dirname+'/h.js');
