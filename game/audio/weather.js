// THE SOUND MATERIAL OF RAIN, THUNDER AND THE CLOSED BRIDGE. Calculated while the page loads; no recordings.
//
// RAIN, on two surfaces and in several strengths; audio.js fades between them    THUNDER by distance, never the same variation twice in a row
//   drizzle    fine rain on the sea: a thin, soft whisper                          tclap  1.5 to 4 km: sharp blows, then a long roll
//   rainsea    steady rain on the sea: a soft hiss with drops in it                troll  4 to 9 km: rolling, rising and falling
//   downpour   a shower on the sea: a deep broad rush, large drops with bubbles    tfar   beyond: a dull rumble, hardly more than felt
//   deckfew    single drops on the steel deck, deckmany: drumming
// INSIDE THE BRIDGE (thick glass, insulated steel)
//   vent       air conditioning: an even, quiet breath, without a clear note       taps     soft tapping of single drops on roof and glass
//   thud       the hull striking a swell, felt through the deck                     patter   heavy rain on the insulated roof: a dull, even patter
(function(){const{bq,level,loop,TAU}=SOUNDS.kit;
// chance of its own: the sea takes its random numbers from Math.random
let r_=crypto.getRandomValues(new Uint32Array(1))[0]|1;const rnd=()=>{r_^=r_<<13;r_^=r_>>>17;r_^=r_<<5;return(r_>>>0)/4294967296},ri=(a,b)=>a+(b-a)*rnd();
const pinker=()=>{let a=0,b=0,c=0;return()=>{const w=rnd()*2-1;a=.99765*a+w*.099046;b=.963*b+w*.2965164;c=.57*c+w*1.0526913;return(a+b+c+w*.1848)*.25}};
// n short sounds a second, each a dull or bright pat: noise that dies within d samples, and a short tone f that dies within e samples. size: how unequal the drops are
const pats=function*(x,sr,T,n,size,a,F,D,E,tone){const N=x.length,K=T*n|0;for(let i=0;i<K;i++){const at=(rnd()*N)|0,z=Math.pow(rnd(),size),f=F[0]*Math.pow(F[1]/F[0],rnd()),d=ri(D[0],D[1])*sr/1000,e=ri(E[0],E[1])*sr/1000,k=1-Math.exp(-TAU*f*1.6/sr),L=Math.min(N,5*Math.max(d,e))|0,on=.0007*sr,w=TAU*f/sr,g=a*(.12+.88*z);let q=0,q2=0,j=at,u=1,v=1;const ud=Math.exp(-1/d),ue=Math.exp(-1/e);
  for(let s=0;s<L;s++){q+=((rnd()*2-1)-q)*k;q2+=(q-q2)*k;x[j]+=g*(q2*u*2.2+Math.sin(w*s)*v*tone)*(s<on?s/on:1);u*=ud;v*=ue;if(++j>=N)j=0}if(i%120===0)yield}};
// even noise between two pitches, with a gentle slope
const rush=(sr,T,lo,hi,to)=>{const p=pinker(),h=bq('hp',lo,.55,sr),l=bq('lp',hi,.5,sr);return function*(){return level(yield*loop(Math.round(sr*T),sr*.6|0,()=>l(h(p()))),to)}()};
const L_=SOUNDS.list,S_=SOUNDS.shots;
Object.assign(L_,{
 drizzle:[32000,function*(sr){const T=8.7,x=yield*rush(sr,T,1300,5600,.1);yield*pats(x,sr,T,260,3,.09,[1800,5200],[.4,1.4],[.4,1.6],.35);return level(x,.12)}],
 rainsea:[32000,function*(sr){const T=9.1,x=yield*rush(sr,T,520,4600,.13);yield*pats(x,sr,T,420,3,.13,[1100,4600],[.6,2.6],[.8,3],.4);return level(x,.15)}],
 downpour:[24000,function*(sr){const T=10.3,x=yield*rush(sr,T,170,2400,.15);yield*pats(x,sr,T,330,2.6,.16,[420,2300],[1.5,6],[2,9],.6);return level(x,.18)}],
 deckfew:[32000,function*(sr){const T=9.7,x=new Float32Array(Math.round(sr*T));yield*pats(x,sr,T,34,2.2,1,[420,1900],[.8,3.4],[1.6,7],.45);return level(x,.07)}],
 deckmany:[32000,function*(sr){const T=8.3,x=yield*rush(sr,T,260,2600,.06);yield*pats(x,sr,T,460,2.4,.42,[320,1700],[.8,3.6],[1.6,7],.4);return level(x,.14)}],
 vent:[16000,function*(sr){const T=13.1,x=yield*rush(sr,T,110,520,.12),y=yield*rush(sr,T,420,1500,.045);for(let i=0;i<x.length;i++)x[i]+=y[i%y.length];return level(x,.15)}],
 taps:[24000,function*(sr){const T=10.9,x=new Float32Array(Math.round(sr*T));yield*pats(x,sr,T,26,1.9,1,[190,620],[2.5,8],[4,14],.5);const l=bq('lp',1100,.6,sr);for(let i=0;i<x.length;i++)x[i]=l(x[i]);return level(x,.06)}],
 patter:[24000,function*(sr){const T=9.3,x=yield*rush(sr,T,110,560,.10);yield*pats(x,sr,T,300,2.2,.34,[170,560],[2.5,8],[4,14],.45);const l=bq('lp',950,.6,sr);for(let i=0;i<x.length;i++)x[i]=l(x[i]);return level(x,.14)}]});

// THUNDER. A flash heats a crooked channel some kilometres long. Every piece of it sends out one short push of air (an N-shaped wave), and because the pieces are at different
// distances the pushes arrive one after another: many at once are a clap, a long row of them is a roll. So the channel is drawn here as a random path, up to the cloud and
// then level through it, with branches, and every piece is placed in time by its distance (343 m/s). Air swallows high notes with distance; hills, waves and layers of air
// add a long diffuse tail. The way of doing it follows A. A. Few (1969) and H. S. Ribner and D. Roy (1982); numbers of steps, strengths and tail are EST.
// near: m to the foot of the channel, level_: length of the part in the cloud, m, dark: Hz above which the first sound has little left, tail: s
const thunder=(sr,near,level_,dark,tail)=>function*(){const R=ri(near[0],near[1]),P=[],step=9,base=ri(900,1500),top=ri(4200,6800),ear=ri(70,120); // ear: half of the way between two ears, made wide on purpose
 const walk=(x,y,z,dx,dy,dz,len,a)=>{const n=len/step|0;for(let i=0;i<n;i++){dx+=ri(-.55,.55);dy+=ri(-.55,.55);dz+=ri(-.55,.55);const w=walk.to,q=Math.hypot(dx+=w[0]*.12,dy+=w[1]*.12,dz+=w[2]*.12);dx/=q;dy/=q;dz/=q;x+=dx*step;y=Math.max(20,y+dy*step);z+=dz*step;P.push([x,y,z,dx,dy,dz,a*ri(.5,1)]);if(a>.6&&rnd()<.006){const t=walk.to;walk.to=[ri(-1,1),ri(-.6,.4),ri(-1,1)];walk(x,y,z,ri(-1,1),ri(-.5,.5),ri(-1,1),ri(200,900),a*.45);walk.to=t}}return[x,y,z]};
 walk.to=[0,1,0];const c=walk(R,30,0,0,1,0,top*1.15,1);yield;const b=ri(0,TAU);walk.to=[Math.cos(b),0,Math.sin(b)];walk(...c,Math.cos(b),0,Math.sin(b),ri(level_[0],level_[1]),.75);if(rnd()<.6){walk.to=[-Math.cos(b+.6),0,-Math.sin(b+.6)];walk(...c,0,0,1,ri(level_[0],level_[1])*.6,.6)}yield;
 let first=1e9,last=0;const far=P.map(p=>{const d=Math.hypot(p[0],p[1],p[2]);first=Math.min(first,d);last=Math.max(last,d);return d}),T=Math.min(17,(last-first)/343+tail*1.6+1),n=T*sr|0,out=[];
 for(const s of[-1,1]){const x=new Float32Array(n+1);
  for(let i=0;i<P.length;i++){const p=P[i],d=far[i]+s*ear*p[2]/far[i],along=Math.abs((p[0]*p[3]+p[1]*p[4]+p[2]*p[5])/far[i]),g=p[6]*(1.05-.85*along)*first/far[i],w=Math.max(4,sr*(.0022+.0062*far[i]/3000)*(.8+.4*((i*.618)%1)))|0,at=Math.max(0,(d-first+ear)/343*sr)|0;
   for(let j=0;j<w&&at+j<n;j++){const u=j/w;x[at+j]+=g*(1-2*u)*Math.min(1,u*9)*Math.min(1,(1-u)*9)}if(i%400===0)yield}
  // air and distance: duller from second to second
  {let a=0,b=0,c_=0;for(let i=0;i<n;i++){if(i%256===0){c_=1-Math.exp(-TAU*Math.max(70,dark*Math.exp(-i/sr/3.4)+55)/sr)}a+=(x[i]-a)*c_;b+=(a-b)*c_;x[i]=b;if(i%20000===0)yield}}
  // the tail: the same sound again and again from everywhere, weaker and duller
  {const y=new Float32Array(n);for(const[m,q]of[[.0813,.74],[.1217,.71],[.1733,.68],[.2291,.64],[.3119,.6]]){const D=Math.round((m+s*.0021)*sr),b=new Float32Array(D);let k=0,l=0;const fb=Math.pow(q,1.9/tail);for(let i=0;i<n;i++){const v=b[k];l+=(v-l)*(1-Math.exp(-TAU*420/sr));b[k]=x[i]+l*fb;if(++k===D)k=0;y[i]+=v}yield}for(let i=0;i<n;i++)x[i]+=y[i]*.23}
  const h=bq('hp',26,.7,sr),f=sr*2.2;for(let i=0;i<n;i++)x[i]=h(x[i])*Math.min(1,(n-i)/f)*Math.min(1,i/(sr*.004));out.push(x.subarray(0,n))}
 // both ears at the same strength; the loudest moment decides, gently rounded so that one clap does not make all the rest too quiet
 let m=0,e=0;for(const x of out)for(const v of x){m=Math.max(m,Math.abs(v));e+=v*v}e=Math.sqrt(e/2/n);const k=1/Math.min(m,e*7);for(const x of out)for(let i=0;i<n;i++)x[i]=.85*Math.tanh(x[i]*k);return out};
Object.assign(S_,{
 tclap:[4,32000,sr=>thunder(sr,[1500,3200],[900,2600],5600,1.5)()],troll:[5,16000,sr=>thunder(sr,[4200,7600],[2200,4800],900,2.2)()],tfar:[4,8000,sr=>thunder(sr,[9500,14000],[2500,5000],190,2.8)()],
 // the hull striking a swell, inside: two or three deep notes that sag, blurred by noise, the shudder of the deck after it. No splash
 thud:[5,12000,function*(sr){const n=sr*1.9|0,x=new Float32Array(n),l=bq('lp',ri(75,110),.8,sr),l2=bq('lp',190,.6,sr),m=[ri(31,37),ri(46,55),ri(66,80)].map((f,k)=>({f,a:[1,.75,.4][k],d:[3.4,4.6,7][k],p:rnd()*TAU})),shake=ri(8.5,11.5);
  for(let i=0;i<n;i++){const t=i/sr,on=1-Math.exp(-t/.014);let v=0;for(const q of m)v+=Math.sin(TAU*q.f*(t-.05*Math.min(t,.7)*t)+q.p)*q.a*Math.exp(-t*q.d);const w=rnd()*2-1;x[i]=on*(v*.42*(1+.18*Math.sin(TAU*shake*t)*Math.exp(-t*3))+l(w)*3*Math.exp(-t*5.5)+l2(w)*.5*Math.exp(-t*15))*Math.min(1,(n-i)/(sr*.4));if(i%1500===0)yield}return level(x,.85,true)}]});
})();
