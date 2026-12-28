// Makes the sounds of the interface: node tools/interface/sounds.js
// Writes the WAV files (assets/audio/ui/<kind>/, 48 kHz, 16 bit, mono) and packs them into game/audio/ui/pack.js, so that they are there at once,
// also from a plain folder, where a browser may not read other files. No recordings: every sound is calculated here for this game.
const fs=require('fs'),path=require('path'),ROOT=path.join(__dirname,'../..'),SR=48000,TAU=Math.PI*2;
let seed=1;const rnd=()=>{seed=(seed*16807)%2147483647;return seed/2147483647*2-1};
const make=ms=>new Float32Array(Math.round(SR*ms/1000));
// a soft tone: rises over at ms, then dies away; a second, weaker partial gives it body
const tone=(x,{t=0,f,to=f,at=3,tau=30,a=1,h=.12,n=2})=>{let p=0;for(let i=Math.round(t*SR/1000);i<x.length;i++){const q=i*1000/SR-t,F=to+(f-to)*Math.exp(-q/18);p+=TAU*F/SR;const e=(q<at?.5-.5*Math.cos(Math.PI*q/at):1)*Math.exp(-q/tau);x[i]+=a*e*(Math.sin(p)+h*Math.sin(n*p)*Math.exp(-q/(tau*.5)))}};
// a small mechanical contact: a breath of noise through one resonance
const tick=(x,{t=0,f,q=2.2,tau=2,a=1,at=.5})=>{const w=TAU*f/SR,al=Math.sin(w)/(2*q),a0=1+al,c=Math.cos(w);let x1=0,x2=0,y1=0,y2=0;for(let i=Math.round(t*SR/1000);i<x.length;i++){const s=i*1000/SR-t,v=rnd()*(s<at?s/at:1)*Math.exp(-s/tau),y=(al*v-al*x2+2*c*y1-(1-al)*y2)/a0;x2=x1;x1=v;y2=y1;y1=y;x[i]+=a*y*2.4}};
// end: no sudden stop, no rumble, no hiss, fixed peak
const done=(x,peak,top=7000)=>{const k=1-Math.exp(-TAU*top/SR);let a=0,b=0,lo=0;const r=Math.exp(-TAU*90/SR);let px=0;for(let i=0;i<x.length;i++){a+=(x[i]-a)*k;b+=(a-b)*k;const y=b-px+r*lo;px=b;lo=y;x[i]=y}const F=Math.min(x.length>>1,SR*.012|0);for(let i=0;i<F;i++)x[x.length-1-i]*=i/F;for(let i=0;i<24;i++)x[i]*=i/24;const m=x.reduce((m,v)=>Math.max(m,Math.abs(v)),0);return x.map(v=>v/m*peak)};
const S={
 'hover/soft-tick':[3,i=>{const x=make(38);tick(x,{f:[1500,1640,1410][i],tau:2.2,a:.5});tone(x,{f:[1180,1240,1120][i],at:1.5,tau:6,a:.5,h:0});return done(x,.30,4200)}],
 'click/contact':[3,i=>{const x=make(80),k=[1,1.06,.95][i];tick(x,{f:2100*k,tau:1.8,a:1});tone(x,{f:390*k,to:300*k,at:1,tau:11,a:.75,h:.2});tick(x,{t:17,f:1500*k,tau:1.6,a:.35});return done(x,.5,5200)}],
 'confirm/two-tones':[1,()=>{const x=make(330);tick(x,{f:1700,tau:1.6,a:.4});tone(x,{f:523.25,at:5,tau:62,a:.55});tone(x,{t:78,f:783.99,at:7,tau:72,a:.5});return done(x,.5,5000)}],
 'back/release':[2,i=>{const x=make(170),k=[1,.97][i];tick(x,{f:1050*k,tau:3,a:.7});tone(x,{f:466*k,to:311*k,at:3,tau:36,a:.7,h:.08});return done(x,.46,3000)}],
 'toggle/on':[1,()=>{const x=make(140);tick(x,{f:1900,tau:1.7,a:.8});tone(x,{t:10,f:494,to:659,at:3,tau:30,a:.6,h:.1});return done(x,.46,4800)}],
 'toggle/off':[1,()=>{const x=make(140);tick(x,{f:1450,tau:1.9,a:.8});tone(x,{t:10,f:587,to:415,at:3,tau:27,a:.6,h:.1});return done(x,.44,3800)}],
 'selection/mark':[2,i=>{const x=make(130),k=[1,1.03][i];tick(x,{f:1800*k,tau:1.4,a:.55});tone(x,{t:4,f:659.25*k,at:3,tau:26,a:.6,h:.16});return done(x,.44,4600)}],
 'warning/unavailable':[1,()=>{const x=make(230);tone(x,{f:233,at:6,tau:34,a:.7,h:.3});tone(x,{t:92,f:208,at:6,tau:38,a:.6,h:.3});return done(x,.44,1900)}],
 'adjust/detent':[3,i=>{const x=make(30);tick(x,{f:[1250,1340,1180][i],tau:1.7,a:.8});tone(x,{f:[520,540,505][i],at:1,tau:5,a:.4,h:0});return done(x,.32,3800)}]};
const wav=x=>{const b=Buffer.alloc(44+x.length*2);b.write('RIFF',0);b.writeUInt32LE(36+x.length*2,4);b.write('WAVEfmt ',8);b.writeUInt32LE(16,16);b.writeUInt16LE(1,20);b.writeUInt16LE(1,22);b.writeUInt32LE(SR,24);b.writeUInt32LE(SR*2,28);b.writeUInt16LE(2,32);b.writeUInt16LE(16,34);b.write('data',36);b.writeUInt32LE(x.length*2,40);x.forEach((v,i)=>b.writeInt16LE(Math.round(Math.max(-1,Math.min(1,v))*32767),44+i*2));return b};
const pack={};let n=0;for(const[k,[count,f]]of Object.entries(S)){const[kind,name]=k.split('/'),dir=path.join(ROOT,'assets/audio/ui',kind);fs.mkdirSync(dir,{recursive:true});for(let i=0;i<count;i++){seed=101+n++*977;const w=wav(f(i)),file=name+(count>1?'-'+(i+1):'')+'.wav';fs.writeFileSync(path.join(dir,file),w);(pack[k]=pack[k]||[]).push(w.subarray(44).toString('base64'));console.log((kind+'/'+file).padEnd(30),Math.round((w.length-44)/96),'ms')}}
fs.writeFileSync(path.join(ROOT,'game/audio/ui/pack.js'),'// Sounds of the interface, made by tools/interface/sounds.js: 48 kHz, 16 bit, mono. The WAV files are in assets/audio/ui.\nwindow.UI_SOUNDS='+JSON.stringify(pack)+';\n');
