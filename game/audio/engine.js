// THE SOUND MATERIAL OF THE ENGINES. Calculated while the page loads; no recordings.
// The announced engine is a 20-cylinder V, four-stroke, 1,032 turns a minute at most: 10 firings in each turn, so 67 a second at idle and 172 at full speed. At that rate
// nobody hears single firings any more. What is left is a deep, even drone: tones at multiples of half the turning speed ("orders"), strongest at 5 (one bank of
// cylinders) and 10 (both banks), under a soft roar of exhaust gas. Before 0.23.0 every firing strayed from its moment by chance. That took the electric hum away but made
// the whole sound tremble 8 to 15 times a second, which a fast engine does not do.
// Now each order keeps its strength and only its pitch wanders, a little and slowly, the high ones more: no tremble, and no clean note that sounds like mains hum.
// Channel 0 is the body, 1 the light mechanical noise of the valve gear and injection. EST: the strengths of the orders are chosen by judgement, no measurement of this engine is public.
(function(){const{bq,level,loop,TAU}=SOUNDS.kit;
// chance of its own: the sea takes its random numbers from Math.random
let r_=crypto.getRandomValues(new Uint32Array(1))[0]|1;const rnd=()=>{r_^=r_<<13;r_^=r_>>>17;r_^=r_<<5;return(r_>>>0)/4294967296},ri=(a,b)=>a+(b-a)*rnd();
const pinker=()=>{let a=0,b=0,c=0;return()=>{const w=rnd()*2-1;a=.99765*a+w*.099046;b=.963*b+w*.2965164;c=.57*c+w*1.0526913;return(a+b+c+w*.1848)*.25}};
// a slow curve that closes on itself after n steps: a sum of a few waves of k turns, none faster than top Hz. T: length in seconds
const slow=(n,T,top,size)=>{const y=new Float32Array(n),M=9;for(let m=0;m<M;m++){const k=1+(rnd()*top*T|0),p=rnd()*TAU,a=size*Math.SQRT2/Math.sqrt(M);for(let i=0;i<n;i++)y[i]+=a*Math.sin(TAU*k*i/n+p)}return y};
// orders: [multiple of the turning speed, strength]; roar: share of gas noise; tick: how clearly the firings stand out in the mechanical noise
const engine=(rpm,orders,roar,tick)=>[24000,function*(sr){const cycles=Math.round(rpm/120*8.6),n=Math.round(cycles*120/rpm*sr),T=n/sr,A=new Float32Array(n),B=new Float32Array(n),Q=64,m=Math.ceil(n/Q);
 for(const[o,a]of orders){const c=Math.round(o*2*cycles),wide=slow(m,T,4.5,.9+.14*o),st=slow(m,T,.5,.07),p=rnd()*TAU;
  for(let i=0;i<n;i++){const u=i/Q,j=u|0,t=u-j,k=(j+1)%m,w=wide[j]+(wide[k]-wide[j])*t,s=st[j]+(st[k]-st[j])*t;A[i]+=a*(1+s)*Math.sin(TAU*((c*i)%n)/n+p+w)}yield}
 level(A,.2);
 // exhaust gas: a soft band of noise that begins above the lowest notes. Noise below about 100 Hz cannot be even: it is heard as rumbling and tumbling
 {const q=pinker(),h=bq('hp',140,.6,sr),h2=bq('hp',110,.7,sr),l=bq('lp',360,.55,sr),x=level(yield*loop(n,sr*.5|0,()=>l(h2(h(q())))),.2*roar);for(let i=0;i<n;i++)A[i]+=x[i]}
 {const h=bq('hp',520,.6,sr),l=bq('lp',1900,.5,sr),q=pinker(),x=yield*loop(n,sr*.5|0,()=>l(h(q()))),c=20*cycles;for(let i=0;i<n;i++)B[i]=x[i]*(1+tick*Math.cos(TAU*((c*i)%n)/n))}
 return[level(A,.2),level(B,.12)]}];
Object.assign(SOUNDS.list,{
 idle:engine(420,[[2.5,.10],[5,.55],[7.5,.16],[10,1],[12.5,.12],[15,.42],[20,.5],[25,.16],[30,.26],[40,.12]],.5,.5),
 mid:engine(690,[[2.5,.06],[5,.36],[7.5,.06],[10,1],[15,.42],[20,.5],[25,.14],[30,.24],[40,.1]],.95,.3),
 high:engine(1000,[[2.5,.07],[5,.42],[7.5,.04],[10,.85],[15,.34],[20,.36],[25,.12],[30,.17],[40,.07]],1.25,.2)})
})();
