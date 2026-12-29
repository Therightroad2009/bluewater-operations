// THE SOUND MATERIAL OF WATER AND HULL. Calculated while the page loads, like every sound of the game: there are no recordings here.
// What rings in moving water is air. Each of the many thousand bubbles below is a short sinking or rising tone of the pitch its size gives it (Minnaert),
// and between them stands the noise of torn water, whose colour and strength wander in three bands apart from each other, as in real running water.
// They wander SLOWLY, over a second or more. Until 0.22.2 they did so 5 to 15 times a second and all pitches were equally strong up to 4,000 Hz: with several loops at once,
// at speed, that is heard as radio static and no longer as water. High notes are now weaker than low ones, and all that changes fast comes from the waves of the simulation.
//
// LOOPS, one character for each part of the hull          SHOTS, several of each kind, never two times the same one after the other
//   cut    bow: the sheet torn open by the stem, bright     lap      small waves against the plating of a ship that hardly moves
//   curl   bow: the heavy wave tumbling beside it           plunge   the bow going into a swell: a deep push, then a long rush
//   sweep  forward sides: water swept aside                 sideslap a wave striking the flat side, then running down it
//   run    midship: water running along the plating         drain    water falling back from the side after a wave
//   boil   stern: thick water thrown up behind the ship     counter  water shut in under the stern: a hollow gulp
//   fizz   wake: foam that dies away                        udeep    under water: the dull push of a blow and the cloud of air it takes down
//   mass   the whole hull: the slow, deep movement of the water it pushes aside
//   ucloud under water: the air under the bow wave and in the wake
(function(){const{bq,level,loop,TAU}=SOUNDS.kit;
// chance of its own: the sea takes its random numbers from Math.random, and making sounds must not change which ones it gets
let r_=crypto.getRandomValues(new Uint32Array(1))[0]|1;const rnd=()=>{r_^=r_<<13;r_^=r_>>>17;r_^=r_<<5;return(r_>>>0)/4294967296},ri=(a,b)=>a+(b-a)*rnd();
const pinker=()=>{let a=0,b=0,c=0;return()=>{const w=rnd()*2-1;a=.99765*a+w*.099046;b=.963*b+w*.2965164;c=.57*c+w*1.0526913;return(a+b+c+w*.1848)*.25}},cl01=v=>Math.max(0,Math.min(1,v));
// The three inner loops below do nearly all the work of this file, so they are written for speed: no function call for a single sample.
// a filter of second order run over a whole list of samples and added to another one; k0..k1 its strength from the first to the last sample
const run2=(x,q,out,n,k0,k1)=>{let{x1,x2,y1,y2,z1,z2}=q;const{a,b,c,d,e,f,g}=q,s=(k1-k0)/n;let k=k0;for(let i=0;i<n;i++){const v=x[i],y=a*v+b*x1+a*x2-c*y1-d*y2,z=e*y+f*y1+e*y2-g*z1-q.h*z2;x2=x1;x1=v;y2=y1;y1=y;z2=z1;z1=z;out[i]+=z*k;k+=s}q.x1=x1;q.x2=x2;q.y1=y1;q.y2=y2;q.z1=z1;q.z2=z2};
const band=(sr,lo,hi)=>{const co=(fr,high)=>{const w=TAU*Math.min(fr,sr*.47)/sr,c=Math.cos(w),s=Math.sin(w)/1.2,n=1+s;return[(high?1+c:1-c)/2/n,(high?-1-c:1-c)/n,-2*c/n,(1-s)/n]},h=co(lo,1),l=co(hi);return{a:h[0],b:h[1],c:h[2],d:h[3],e:l[0],f:l[1],g:l[2],h:l[3],x1:0,x2:0,y1:0,y2:0,z1:0,z2:0}};
// one air bubble: a tone that dies away and rises a little. A turning pointer instead of a sine for each sample; its speed is set anew every 24 samples
const bubble=(x,at,f,a,sr,wrap)=>{const d=9+f*.028,n=Math.min(sr*.12,sr*5.5/d)|0,N=x.length,fall=Math.exp(-d/sr);let c=1,s=0,g=a,j=at%N;if(at>=N&&!wrap)return;for(let i=0;i<n;){const w=TAU*f*(1+.108*(i/sr)*d)/sr,cw=Math.cos(w),sw=Math.sin(w),e=Math.min(n,i+24);for(;i<e;i++){const t=c*cw-s*sw;s=s*cw+c*sw;c=t;x[j]+=i<12?s*g*i/12:s*g;g*=fall;if(++j>=N){if(!wrap)return;j=0}}}};
// a value that wanders between lo and hi, with a new goal every s seconds
const wander=(sr,s,lo,hi)=>{let v=(lo+hi)/2,to=v,n=0;const k=1-Math.exp(-3/Math.max(1,s*sr));return()=>{if(--n<=0){n=s*sr*ri(.5,1.6)|0;to=lo+(hi-lo)*rnd()}return v+=(to-v)*k}};
// torn water: three bands of noise [lowest, highest frequency, strength, how fast it changes, how deep], worked out 480 samples at a time
const torn=(sr,B)=>{const M=480,p=pinker(),b=B.map(([lo,hi,a,s,d])=>({q:band(sr,lo,hi),a,w:wander(sr/M,s,1-d,1),v:1-d/2})),x=new Float32Array(M),y=new Float32Array(M);let i=M;return()=>{if(i===M){i=0;y.fill(0);for(let j=0;j<M;j++)x[j]=p();for(const k of b){const to=k.w();run2(x,k.q,y,M,k.a*k.v,k.a*to);k.v=to}}return y[i++]}};
// air: n bubbles a second between f0 and f1 Hz. many: more small ones the higher it is. lump: share that comes in groups, as when a piece of water falls in
const air=function*(x,sr,T,n,f0,f1,many,a,lump,wrap){const N=T*n|0;let at=0,left=0,f=0,big=1;for(let i=0;i<N;i++){if(left>0){left--;at+=rnd()*sr*.012}else{at=rnd()*x.length;f=f0*Math.pow(f1/f0,Math.pow(rnd(),1/many));big=1;if(rnd()<lump){left=3+rnd()*11|0;big=1.35}}
  const g=Math.min(f1,f*ri(.72,1.5));bubble(x,at|0,g,a*big*Math.pow(f0/g,.62)*Math.pow(rnd(),1.7),sr,wrap);if(i%200===0)yield}};
const water=(sr,T,bands,bubbles,noise,to)=>[sr,function*(){const x=yield*loop(Math.round(sr*T),sr*.6|0,torn(sr,bands));level(x,noise);for(const b of bubbles)yield*air(x,sr,T,...b,true);return level(x,to)}];
Object.assign(SOUNDS.list,{
 cut:water(32000,9.7,[[320,1300,1,1.5,.4],[1100,3300,.6,1.1,.4],[3000,7200,.24,.9,.35]],[[420,480,3000,1.4,.012,.25]],.17,.2),
 curl:water(24000,11.3,[[70,260,.8,2.1,.45],[210,760,1,1.6,.45],[650,2000,.4,1.2,.4]],[[210,150,900,1.1,.05,.4]],.16,.2),
 sweep:water(24000,11.1,[[150,620,1,2.4,.42],[500,1700,.72,1.8,.42],[1500,4200,.26,1.3,.38]],[[260,340,2600,1.3,.022,.3]],.16,.2),
 run:water(24000,12.7,[[100,400,1,3,.45],[320,1150,.75,2.2,.42],[950,2500,.22,1.7,.4]],[[110,240,1500,1.1,.035,.45]],.16,.2),
 boil:water(24000,11.9,[[55,190,.8,2,.45],[150,540,1,1.6,.45],[450,1600,.42,1.2,.4]],[[230,130,850,1,.045,.4]],.15,.2),
 fizz:water(32000,8.9,[[600,2000,1,2.4,.38],[1800,5200,.5,1.8,.35]],[[620,1100,5200,1.7,.014,.12]],.17,.2),
 mass:[8000,function*(sr){const p=pinker(),l=bq('lp',170,.7,sr),h=bq('hp',45,.7,sr),w=wander(sr,3.2,.45,1),v=wander(sr,1.6,.8,1);return level(yield*loop(Math.round(sr*17.3),sr|0,()=>h(l(p()))*w()*v()),.2)}],
 ucloud:[16000,function*(sr){const T=12.1,x=yield*loop(Math.round(sr*T),sr*.6|0,torn(sr,[[50,190,1,2,.5],[160,640,.7,1.4,.5]]));level(x,.12);yield*air(x,sr,T,150,95,900,.9,.15,.7,true);const l=bq('lp',900,.6,sr);for(let i=0;i<x.length;i++)x[i]=l(x[i]);return level(x,.18)}]});
// a splash: noise whose colour falls from f1 to f0 Hz while it fades, with a ragged edge
const rush=function*(x,sr,at,T,up,f1,f0,a,rough){const pk=pinker();let p=0,q=0;let gv=1;const g=wander(sr/16,.26,1-rough*.7,1),n=Math.min(x.length,(at+T)*sr|0),h=bq('hp',Math.max(60,f0*.35),.6,sr);for(let i=at*sr|0;i<n;i++){const t=Math.max(0,i/sr-at),u=t/T,e=(t<up?Math.pow(t/up,1.4):Math.pow(Math.max(0,1-(t-up)/(T-up)),2.3)),k=1-Math.exp(-TAU*(f0+(f1-f0)*Math.exp(-u*4))/sr),w=pk()*2.6;p+=(w-p)*k;q+=(p-q)*k;if(!(i&15))gv=g();x[i]+=h(q*.6+p*.4)*e*gv*a;if(i%1500===0)yield}};
// air bubbles that follow a blow: many at first, fewer and smaller later
const after=function*(x,sr,at,T,n,f0,f1,a){for(let i=0;i<n;i++){const u=Math.pow(rnd(),1.9),f=f0*Math.pow(f1/f0,cl01(.15+.7*rnd()*(.5+u)));bubble(x,(at+u*T)*sr|0,f,a*(1-u*.8)*Math.pow(f0/f,.5)*Math.pow(rnd(),1.4),sr);if(i%60===0)yield}};
// a soft deep push: water set in motion, not a drum. The pitch sinks, and noise blurs it
const push=(x,sr,at,f,T,a)=>{const l=bq('lp',f*2.6,.8,sr),F=[1,1.47,2.1].map(k=>f*k*ri(.94,1.06)),P=F.map(()=>rnd()*TAU);for(let i=at*sr|0;i<x.length;i++){const t=Math.max(0,i/sr-at),e=Math.min(1,t/(T*.16))*Math.exp(-t/T*3.2);if(t>T*2)break;let v=0;for(let j=0;j<3;j++)v+=Math.sin(TAU*F[j]*(t-.07*t*t/T)+P[j])/(1+j*1.3)*Math.exp(-t*j*2);x[i]+=(v*.32+l(rnd()*2-1)*2.4)*e*a}};
const shot=(n,sr,f)=>[n,sr,function*(){const x=yield*f(sr);const n=x.length,z=sr*.08|0;for(let i=0;i<z;i++)x[n-1-i]*=i/z;return level(x,.8,true)}];
Object.assign(SOUNDS.shots,{
 lap:shot(9,24000,function*(sr){const T=ri(.7,1.6),x=new Float32Array(T*sr|0),K=1+(rnd()*3|0);for(let k=0;k<K;k++){const at=k?ri(.08,.5)*T:0,a=k?ri(.3,.7):1;yield*rush(x,sr,at,ri(.22,.5),ri(.03,.09),ri(900,2100),ri(260,420),a,.5);yield*after(x,sr,at+.02,T*.6,8+rnd()*16|0,ri(260,420),1700,.32*a)}return x}),
 plunge:shot(6,32000,function*(sr){const T=ri(3.4,4.8),x=new Float32Array(T*sr|0);push(x,sr,.02,ri(44,62),ri(.7,1.05),.6);yield;yield*rush(x,sr,.03,T*.95,ri(.25,.45),ri(2300,3300),ri(230,330),1.5,.5);yield*rush(x,sr,ri(.35,.6),T*.6,.3,ri(3200,4600),900,.4,.6);yield*after(x,sr,.12,T*.75,240+rnd()*120|0,170,1900,.13);return x}),
 sideslap:shot(8,32000,function*(sr){const T=ri(1.6,2.7),x=new Float32Array(T*sr|0),K=2+rnd()*4|0;push(x,sr,.005,ri(70,115),ri(.28,.45),.55);yield;for(let k=0;k<K;k++)yield*rush(x,sr,k?ri(.01,.16):0,ri(.14,.32),ri(.008,.03),ri(2600,5600),ri(420,700),k?ri(.4,.9):1.1,.6);yield*rush(x,sr,.12,T*.85,ri(.12,.3),ri(1800,2700),ri(380,560),.55,.6);yield*after(x,sr,.1,T*.7,70+rnd()*60|0,260,2400,.13);return x}),
 drain:shot(6,32000,function*(sr){const T=ri(1.8,3.2),x=new Float32Array(T*sr|0);yield*rush(x,sr,0,T,ri(.35,.7),ri(2400,3400),ri(700,1100),.5,.6);yield*air(x,sr,T,130,500,3000,1.3,.07,.4,false);const n=x.length;for(let i=0;i<n;i++){const u=i/n;x[i]*=Math.min(1,u*5)*Math.pow(1-u,1.3)}return x}),
 counter:shot(6,24000,function*(sr){const T=ri(1.5,2.6),x=new Float32Array(T*sr|0),f=ri(95,150);push(x,sr,.01,f*.6,ri(.4,.6),.7);yield;const b=bq('bp',f*2,2.2,sr),y=new Float32Array(x.length);yield*rush(y,sr,.01,T*.7,ri(.06,.14),1500,200,1.6,.6);for(let i=0;i<x.length;i++)x[i]+=b(y[i])*1.5+y[i]*.45;yield*after(x,sr,.08,T*.7,60+rnd()*40|0,130,1100,.3);return x}),
 udeep:shot(7,16000,function*(sr){const T=ri(2.2,3.8),x=new Float32Array(T*sr|0);push(x,sr,.01,ri(38,58),ri(.6,1),1);yield;yield*rush(x,sr,.03,T*.8,ri(.12,.3),ri(700,1100),110,.8,.6);yield*after(x,sr,.08,T*.8,130+rnd()*90|0,85,760,.34);const l=bq('lp',1000,.6,sr);for(let i=0;i<x.length;i++)x[i]=l(x[i]);return x})});
})();
