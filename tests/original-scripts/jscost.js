// script time of the bow and stern spray per frame, drawing left out
const fs=require('fs');let s=fs.readFileSync(__dirname+'/h.js','utf8');
s=s.replace(/fin\(\);const a=\[\];for[\s\S]*?a\.sort\(\(x,y\)=>x-y\);/,`R.render=()=>{};let tb=0,ts=0,tm=0;const w=(o,k,g)=>{const f=o[k];o[k]=function(){const t=__real();const r=f.apply(o,arguments);g(__real()-t);return r}};if(typeof bow!=='undefined')w(bow,'update',v=>{tb+=v;tm=Math.max(tm,v)});w(spray,'update',v=>ts+=v);const t0=__real();__step(1500);const tt=__real()-t0;console.warn('ms per frame: bow',(tb/1500).toFixed(3),'worst',tm.toFixed(2),'stern spray',(ts/1500).toFixed(3),'whole script',(tt/1500).toFixed(3));const a=[0,0];`);
module._compile(s,__dirname+'/h.js');
