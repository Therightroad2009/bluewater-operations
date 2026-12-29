// Every sound in the game is calculated here, once, at the start (see worker.js). There are no recordings: these are designed approximations.
// Loops close on themselves without a seam. Work is cut into small slices so that the picture does not stutter.
(function(root){
const TAU=Math.PI*2;
// chance of its own: the sea takes its random numbers from Math.random, and making sounds must not change which ones it gets
let r_=crypto.getRandomValues(new Uint32Array(1))[0]|1;const rnd=()=>{r_^=r_<<13;r_^=r_>>>17;r_^=r_<<5;return(r_>>>0)/4294967296},ri=(a,b)=>a+(b-a)*rnd();
// second-order filters (standard cookbook formulas)
const bq=(type,f,q,sr)=>{const w=TAU*Math.min(f,sr*.47)/sr,c=Math.cos(w),s=Math.sin(w)/(2*q),a0=1+s;let b0,b1,b2;
 if(type==='lp'){b0=b2=(1-c)/2;b1=1-c}else if(type==='hp'){b0=b2=(1+c)/2;b1=-1-c}else{b0=s;b1=0;b2=-s}
 b0/=a0;b1/=a0;b2/=a0;const a1=-2*c/a0,a2=(1-s)/a0;let x1=0,x2=0,y1=0,y2=0;
 return x=>{const y=b0*x+b1*x1+b2*x2-a1*y1-a2*y2;x2=x1;x1=x;y2=y1;y1=y;return y}};
const pinker=()=>{let a=0,b=0,c=0;return()=>{const w=rnd()*2-1;a=.99765*a+w*.099046;b=.963*b+w*.2965164;c=.57*c+w*1.0526913;return(a+b+c+w*.1848)*.25}};
const level=(d,to,peak)=>{let m=0;for(const v of d)m=peak?Math.max(m,Math.abs(v)):m+v*v;const k=to/((peak?m:Math.sqrt(m/d.length))||1);for(let i=0;i<d.length;i++)d[i]*=k;return d};
// noise of n samples whose end runs into its beginning
const loop=function*(n,f,gen){const x=new Float32Array(n);const F=f;const head=new Float32Array(F);for(let i=0;i<n+F;i++){const v=gen(i);if(i<F)head[i]=v;else if(i<n)x[i]=v;else{const t=(i-n)/F;x[i-n]=head[i-n]*Math.sin(t*Math.PI/2)+v*Math.cos(t*Math.PI/2)}if(i%1500===0)yield}return x};
// a small bubble: a ringing tone that dies quickly and rises a little
const bubble=(x,at,f,a,sr,wrap)=>{const d=9+f*.028,n=Math.min(sr*.12,sr*5.5/d)|0;let ph=0;for(let i=0;i<n;i++){const t=i/sr;ph+=TAU*f*(1+.9*t*d*.12)/sr;const j=at+i;if(j>=x.length&&!wrap)return;x[j%x.length]+=Math.sin(ph)*a*Math.exp(-t*d)*Math.min(1,i/12)}};

const list={
 pink:[32000,function*(sr){const p=pinker();return level(yield*loop(Math.round(sr*13.7),sr*.5|0,p),.2)}],
 // running water: uneven hiss with thousands of small bubbles in it
 water:[32000,function*(sr){const p=pinker(),h=bq('hp',240,.7,sr),l=bq('lp',3400,.5,sr);let e=.5,to=.5;const x=yield*loop(Math.round(sr*11.3),sr*.4|0,i=>{if(i%24000===0)to=rnd();e+=(to-e)*.00007;return l(h(p()))*(.7+.3*e)});level(x,.13);
  for(let i=0;i<11.3*230;i++){const f=340*Math.pow(11,rnd());bubble(x,(rnd()*x.length)|0,f,.055*Math.pow(340/f,.75)*Math.pow(rnd(),1.6),sr,true);if(i%60===0)yield}return level(x,.2)}],
 // one turn of the shaft in one second: five blades, not quite equal, each passing the disturbed water under the hull
 blade:[8000,function*(sr){const x=new Float32Array(sr),a=[1,.8,.93,.72,.88];let m=0;for(let i=0;i<sr;i++){const q=i/sr*5,j=q|0,c=.5-.5*Math.cos((q-j)*TAU);x[i]=a[j]*c*c;m+=x[i]}m/=sr;for(let i=0;i<sr;i++)x[i]=(x[i]-m)*1.6;return x}],
 hum:[16000,function*(sr){const n=sr*5,p=pinker(),f=bq('bp',420,.7,sr),x=yield*loop(n,sr*.3|0,()=>f(p()));level(x,.07);
  for(const[k,a]of[[60,.2],[120,1],[180,.25],[240,.4],[360,.18],[480,.08],[147.4,.3],[294.8,.12]]){const c=Math.round(k*5),am=1+(rnd()*3|0),ph=rnd()*TAU,pm=rnd()*TAU;for(let i=0;i<n;i++)x[i]+=.03*a*Math.sin(TAU*c*i/n+ph)*(1+.22*Math.sin(TAU*am*i/n+pm));yield}return level(x,.16)}],
 // thrown water coming down again: lumps and drops of many sizes striking the sea, none alike
 spatter:[32000,function*(sr){const n=Math.round(sr*8.9),x=new Float32Array(n),p=pinker(),h=bq('hp',500,.6,sr),l=bq('lp',4800,.6,sr);for(let i=0;i<8.9*260;i++){const at=(rnd()*n)|0,z=Math.pow(rnd(),2.4),L=sr*(.004+.05*z)|0,k=1-Math.exp(-TAU*(5200-4100*z)/sr),a=.12+.75*z;let q=0;for(let j=0;j<L*3;j++){q+=((rnd()*2-1)-q)*k;x[(at+j)%n]+=q*a*Math.exp(-j/L*1.6)*Math.min(1,j/(8+60*z))}if(rnd()<.35)bubble(x,at+L*.5|0,420*Math.pow(7,rnd()),.1+.2*z,sr,true);if(i%40===0)yield}
   level(x,.14);for(let i=0;i<n;i++)x[i]+=l(h(p()))*.12*Math.sin(Math.PI*i/n)**.2;return level(x,.17)}],
 // UNDER WATER. Slow movement of the water: a dull rush whose colour and strength wander, with a few deep, soft bubbles
 umove:[16000,function*(sr){const p=pinker(),h=bq('hp',55,.7,sr);let a=0,b=0,c=0,f=300,ft=300,e=.6,et=.6;const x=yield*loop(Math.round(sr*14.9),sr*.6|0,i=>{if(i%5200===0){ft=150*Math.pow(4.6,rnd());et=.3+.7*rnd()}f+=(ft-f)*.00012;e+=(et-e)*.00016;const k=1-Math.exp(-TAU*f/sr),w=p();a+=(w-a)*k;b+=(a-b)*k;c+=(b-c)*k;return h(b*.7+c*.6)*e});level(x,.17);
  for(let i=0;i<14.9*5;i++){bubble(x,(rnd()*x.length)|0,130*Math.pow(4.2,rnd()),.10*Math.pow(rnd(),1.5),sr,true);if(i%20===0)yield}return level(x,.18)}],
 // the two engines as the water carries them: steady notes at multiples of half the turning speed, strongest at the firing rate of one bank
 // (5 per turn) and of both (10). One loop is 44 engine cycles at 700 turns per minute; the game changes its speed with the engine.
 uengine:[8000,function*(sr){const cyc=44,n=Math.round(cyc*120/700*sr),x=new Float32Array(n);for(const[o,a]of[[1.5,.16],[2.5,.5],[3.5,.14],[5,.95],[6.5,.12],[7.5,.42],[10,1],[12.5,.22],[15,.36],[20,.46],[25,.16],[30,.16],[40,.07],[38.5,.05]]){const c=o*2*cyc,ph=rnd()*TAU,m1=1+(rnd()*3|0),m2=4+(rnd()*5|0),p1=rnd()*TAU,p2=rnd()*TAU;for(let i=0;i<n;i++){const u=i/n*TAU;x[i]+=a*Math.sin(c*u+ph+.25*Math.sin(m1*u+p2))*(1+.3*Math.sin(m1*u+p1)+.16*Math.sin(m2*u+p2))}yield}
  const l=bq('lp',210,.8,sr),q=pinker(),z=level(yield*loop(n,sr*.4|0,()=>l(q())),.3);for(let i=0;i<n;i++)x[i]+=z[i];return level(x,.2)}],
 // cavitation: countless tiny collapses, a dry crackling hiss
 ucrack:[32000,function*(sr){const n=Math.round(sr*5.9),x=new Float32Array(n),h=bq('hp',420,.6,sr),l=bq('lp',6500,.6,sr);for(let i=0;i<5.9*1500;i++){const at=(rnd()*n)|0,a=Math.pow(rnd(),3.2),L=6+rnd()*46|0;for(let j=0;j<L*3;j++)x[(at+j)%n]+=a*(rnd()*2-1)*Math.exp(-j/L);if(i%250===0)yield}for(let k=0;k<2;k++)for(let i=0;i<n;i++)k?x[i]=l(h(x[i])):l(h(x[i]));return level(x,.17)}]};
const shots={
 // a wave running along the plating: swells, brightens, then drains away
 wash:[6,32000,function*(sr){const T=ri(2.4,4.6),n=T*sr|0,x=new Float32Array(n),pk=ri(.22,.42),h=bq('hp',130,.7,sr);let a=0,b=0,r=.7,to=.7;for(let i=0;i<n;i++){const t=i/n,e=t<pk?Math.pow(t/pk,1.7):Math.pow(1-(t-pk)/(1-pk),2.1),k=1-Math.exp(-TAU*(260+2300*e*e)/sr);if(i%1500===0){to=ri(.5,1);yield}r+=(to-r)*.0006;const w=rnd()*2-1;a+=(w-a)*k;b+=(a-b)*k;x[i]=h(b)*e*r}level(x,.8,true);
   for(let i=0;i<T*55;i++){const t=pk+Math.pow(rnd(),1.4)*(1-pk)*.8,f=380*Math.pow(8,rnd());bubble(x,t*n|0,f,.09*(1-t)*rnd(),sr)}return level(x,.7,true)}],
 splash:[5,32000,function*(sr){const n=sr*1.25|0,x=new Float32Array(n),h=bq('hp',ri(500,1100),.7,sr),l=bq('lp',5200,.7,sr),d=ri(7,17);for(let i=0;i<n;i++){const t=i/sr;x[i]=l(h(rnd()*2-1))*Math.exp(-t*d)*Math.min(1,t/.012)*(1-i/n);if(i%2000===0)yield}
   for(let i=0;i<34;i++){const t=Math.pow(rnd(),1.7);bubble(x,t*n*.8|0,620*Math.pow(6,rnd()),.3*(1-t)*rnd(),sr)}return level(x,.6,true)}],
 // the bow meeting a wave: a dull blow through the hull, then falling water
 slam:[4,32000,function*(sr){const n=sr*3|0,x=new Float32Array(n),l=bq('lp',ri(240,420),.7,sr),h=bq('hp',800,.6,sr),l2=bq('lp',4200,.6,sr),f=[ri(34,42),ri(52,63),ri(78,96)],p=ri(.18,.34);for(let i=0;i<n;i++){const t=i/sr,on=Math.min(1,t/.02);let v=0;for(let k=0;k<3;k++)v+=Math.sin(TAU*f[k]*(t-.35*t*t*.3))*Math.exp(-t*(4.2+k*2.4))*(1-.25*k);
   const w=rnd()*2-1,e=t<p?t/p:Math.exp(-(t-p)*2.3);x[i]=on*(v*.55+l(w)*2.2*Math.exp(-t*7))+l2(h(w))*.34*e*e*(1-t/3);if(i%1500===0)yield}return level(x,.85,true)}],
 // THE BOW FALLING INTO A WAVE, in two parts mixed by strength. The blow: air and water driven aside under the flare, plating and frames
 // answering with short deep tones that sag a little. No single clear note, or it would sound like a drum.
 bowhit:[5,24000,function*(sr){const n=sr*1.9|0,x=new Float32Array(n),l=bq('lp',ri(110,170),.8,sr),l2=bq('lp',ri(420,640),.6,sr),m=Array.from({length:7},(_,k)=>({f:29*Math.pow(1.34,k)*ri(.93,1.07),a:ri(.5,1)/(1+k*.45),d:ri(3.6,5)+k*1.7,p:rnd()*TAU,at:rnd()*.022})),late=ri(.09,.2);
   for(let i=0;i<n;i++){const t=i/sr;let v=0;for(const q of m){const u=t-q.at;if(u>0)v+=Math.sin(TAU*q.f*(u-.05*Math.min(u,.6)*u)+q.p)*q.a*Math.exp(-u*q.d)*Math.min(1,u/.009)}const w=rnd()*2-1,b=Math.min(1,t/.006),again=t>late?Math.exp(-(t-late)*9)*.55:0;
    x[i]=(v*.3+l(w)*3.2*b*(Math.exp(-t*6.5)+again)+l2(w)*.9*b*Math.exp(-t*17))*Math.min(1,(n-i)/(sr*.3));if(i%1500===0)yield}return level(x,.85,true)}],
 // The slap: hull plates meeting water. Jets burst out along the flare one after another within a tenth of a second, each a click of broad noise of
 // a few to fifty milliseconds, so it is sharp but ragged, then a hard spitting hiss of droplets.
 bowslap:[6,44100,function*(sr){const n=sr*1.5|0,x=new Float32Array(n),K=9+rnd()*7|0;
   for(let k=0;k<K;k++){const t=k?.11*Math.pow(rnd(),1.7):0,a=(k?ri(.25,.8):1)*Math.exp(-t*9),d=k?ri(28,150):ri(45,70),h=bq('hp',ri(260,900),.7,sr),l=bq('lp',ri(5200,13000),.6,sr),at=t*sr|0;for(let i=at,j=0;i<n&&j<sr*.16;i++,j++)x[i]+=l(h(rnd()*2-1))*a*Math.exp(-j/sr*d)*Math.min(1,j/18);yield}
   const h=bq('hp',2100,.6,sr),l=bq('lp',12500,.6,sr);let g=1,to=1;for(let i=0;i<n;i++){const t=i/sr;if(i%170===0)to=ri(.25,1.5);g+=(to-g)*.02;x[i]+=l(h(rnd()*2-1))*g*.3*Math.min(1,t/.03)*Math.exp(-t*3.6)*(1-i/n);if(i%1500===0)yield}return level(x,.85,true)}],
 // The water: a sheet torn up and outward. Bright at the start, darker as it spreads, uneven all the way, full of large bubbles, trailing off.
 bowburst:[6,32000,function*(sr){const T=ri(1.7,2.4),n=T*sr|0,x=new Float32Array(n),h=bq('hp',ri(95,150),.7,sr),up=ri(.07,.16),d=ri(2.3,3.1);let a=0,b=0,g=.8,to=.8,g2=1,to2=1;
   for(let i=0;i<n;i++){const t=i/sr,e=t<up?Math.pow(t/up,1.3):Math.exp(-(t-up)*d);if(i%1100===0)to=ri(.45,1);if(i%260===0)to2=ri(.6,1.3);g+=(to-g)*.0011;g2+=(to2-g2)*.006;const fc=900+10500*Math.exp(-t*1.7)*Math.min(1,t/up+.25),k=1-Math.exp(-TAU*fc/sr),w=rnd()*2-1;a+=(w-a)*k;b+=(a-b)*k;x[i]=h(.42*b+.58*a)*e*g*g2*Math.min(1,(n-i)/(sr*.5));if(i%1500===0)yield}level(x,.8,true);
   for(let i=0;i<T*120;i++){const t=.04+.8*Math.pow(rnd(),1.5),f=260*Math.pow(12,Math.pow(rnd(),1.2));bubble(x,t*n|0,f,.16*(1-t)*Math.pow(rnd(),1.5)*Math.pow(300/Math.max(f,300),.4),sr);if(i%60===0)yield}return level(x,.8,true)}],
 // plating and frames taking a load: slip and stick, ringing in steel
 creak:[5,24000,function*(sr){const T=ri(.6,1.7),n=(T+.5)*sr|0,x=new Float32Array(n),m=[ri(190,260),ri(410,560),ri(800,1050),ri(1500,1900)],f0=ri(16,30),f1=ri(26,62);let t=0;while(t<T){const u=t/T,a=Math.sin(Math.PI*u)*ri(.45,1),at=t*sr|0;for(let j=0;j<1700&&at+j<n;j++){let v=0;for(let k=0;k<4;k++)v+=Math.sin(TAU*m[k]*j/sr)*Math.exp(-j/sr*(38+k*42))/(1+k*.9);x[at+j]+=v*a*Math.min(1,j/20)}t+=ri(.75,1.3)/(f0+(f1-f0)*Math.sin(Math.PI*u));yield}return level(x,.6,true)}],
 clunk:[3,24000,function*(sr){const n=sr*.9|0,x=new Float32Array(n),m=[ri(120,160),ri(290,340),ri(640,730),ri(1150,1350)],l=bq('lp',900,.7,sr);for(let i=0;i<n;i++){const t=i/sr;let v=l(rnd()*2-1)*Math.exp(-t*60);for(let k=0;k<4;k++)v+=Math.sin(TAU*m[k]*t)*Math.exp(-t*(9+k*9))*.4/(1+k);x[i]=v*Math.min(1,t/.002)}yield;return level(x,.6,true)}],
 // a pump or compressor that runs for a few seconds
 pump:[2,16000,function*(sr){const T=ri(4.5,7.5),n=T*sr|0,x=new Float32Array(n),f=ri(44,53),b=bq('bp',ri(500,800),1.1,sr);let ph=0;for(let i=0;i<n;i++){const t=i/sr,up=Math.min(1,t/.9),dn=Math.min(1,(T-t)/1.3),s=.55+.45*up*dn;ph+=TAU*f*s/sr;x[i]=(Math.sin(ph)+.5*Math.sin(ph*2+.4)+.35*Math.sin(ph*7+1)+b(rnd()*2-1)*1.4*(.7+.3*Math.sin(ph)))*up*up*dn*dn;if(i%1500===0)yield}return level(x,.6,true)}],
 valve:[2,32000,function*(sr){const T=ri(.7,1.4),n=T*sr|0,x=new Float32Array(n),h=bq('bp',ri(2300,3300),.6,sr);for(let i=0;i<n;i++){const t=i/n;x[i]=h(rnd()*2-1)*Math.min(1,t*30)*Math.pow(1-t,1.6);if(i%2000===0)yield}return level(x,.5,true)}]};
root.SOUNDS={
 // for further sets of sounds (engine.js, weather.js, water/material.js): the tools, and the two tables they add to
 kit:{bq,level,loop,TAU},list,shots,
 // one sound, calculated bit by bit: gives its channels
 make:function*(k){const s=shots[k],[sr,f]=s?s.slice(1):list[k],d=yield*f(sr);return Array.isArray(d)?d:both.has(k)?pair(d):[d]},
 // Calculates everything. bank[k]: the finished sound, or a list of its variations. worker.js does the work beside the game, on processor cores the game does not use.
 // Where the browser allows no such helpers, tick(ms) does at most about ms of work in each picture; attach() in audio.js asks for this too, with here = true.
 maker(){const bank={},jobs=[];for(const k in list)jobs.push(k);for(const k in shots){bank[k]=[];for(let i=0;i<shots[k][0];i++)jobs.push(k)}
  let it=null,left=jobs.length,crew=null;const fail=w=>{w.terminate();crew=crew.filter(q=>q!==w);if(w.job)jobs.unshift(w.job);w.job=null};const put=(k,c)=>{const b=new AudioBuffer({length:c[0].length,numberOfChannels:c.length,sampleRate:shots[k]?shots[k][1]:list[k][0]});c.forEach((x,i)=>b.copyToChannel(x,i));if(shots[k])bank[k].push(b);else bank[k]=b;left--};
  const hire=()=>{crew=[];const next=w=>{w.job=jobs.shift();if(w.job)w.postMessage(w.job);else{w.terminate();crew=crew.filter(q=>q!==w)}};
   try{for(let i=0;i<2;i++){const w=new Worker(new URL('audio/worker.js',document.baseURI));crew.push(w);w.onerror=()=>fail(w);w.onmessage=e=>{put(w.job,e.data);next(w)};next(w)}}catch(e){}};
  return{bank,get ready(){return !left},tick(ms,here){if(here)(crew||(crew=[])).forEach(fail);else if(!crew)hire();if(crew&&crew.length)return !left;const t=performance.now();while(jobs.length){it=it||SOUNDS.make(jobs[0]);const r=it.next();if(r.done){it=null;put(jobs.shift(),r.value)}if(performance.now()-t>=ms)break}return !left}}}};
// two channels from one loop: the right one starts half a turn later, so left and right are as different as two places in the same water
const both=new Set(['cut','curl','sweep','run','boil','fizz','spatter','deckfew','deckmany']),pair=x=>{const n=x.length,h=n>>1,y=new Float32Array(n);y.set(x.subarray(h));y.set(x.subarray(0,h),n-h);for(let i=0;i<n;i++){x[i]*=.72;y[i]*=.72}return[x,y]};
})(window);
