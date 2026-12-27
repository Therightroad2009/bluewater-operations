// wetness over time: spray for 30 s, then dry; then rain 90 s, then dry
global.THREE=require(process.env.THREE_JS||'three');global.window=global;(0,eval)(require('fs').readFileSync(__dirname+'/../../game/wetship.js','utf8'));
const W=(globalThis.WETSHIP||module.exports.WETSHIP),m=a=>{let s=0;for(const v of a)s+=v;return(s/a.length).toFixed(3)},p=(t,l)=>console.log(l.padEnd(8),String(t).padStart(5),'side film',m(W.fs),'damp',m(W.ws),'deck film',m(W.ft),'damp',m(W.wt),'rain deck',W.weather.topF.toFixed(2),W.weather.topW.toFixed(2),'rain sides',[...W.rf].map(v=>v.toFixed(2)).join('/'),[...W.rw].map(v=>v.toFixed(2)).join('/'));
const go=(T,o,l,f,every)=>{for(let t=0;t<T;t+=.05){if(f)f(t);W.draw(.05,o);const k=Math.round(t/.05)+1;if(k%(every*20)==0)p(k/20,l)}};
const dry={rain:0,ax:-13,az:3,sun:1,mist:0};
go(30,dry,'spray',t=>{if(Math.round(t/.05)%40==0){for(const k of[0,1]){W.side(38,k,0,5,.6);W.drift(38,k,4,.03,14,3)}W.land(44,0,.5)}},10);
go(300,dry,'drying',null,60);
go(90,{...dry,rain:.9,sun:0},'rain',null,30);
go(420,{...dry},'after sun',null,60);
go(60,{...dry,rain:.9,sun:0},'rain',null,60);
go(420,{...dry,sun:0},'overcast',null,105);
