global.window={};const c=require('../g/perf.js');
// screen at H Hz; frame waits for the next refresh; graphics cost = fix + v*s^2 with 6% noise
function sim(name,H,cost,secs=60,gpuKnown=true){const k=c(.55),T=1000/H;let t=0,s=1,g=0,d=T,hist=[],late=0,n=0,changes=0,ls=1,L10=0,n10=0;
 while(t<secs*1000){s=k.step(d,Math.max(13.333,T*.99),gpuKnown?g:0);if(s!==ls){changes++;ls=s}
  const ms=cost(t/1000,s)*(1+.06*(Math.random()*2-1));g+=(ms-g)*.12;d=Math.max(1,Math.ceil((ms-.3)/T))*T;t+=d;n++;if(d>T*1.4)late++;if(t>5000){n10++;if(d>T*1.4)L10++}}
 console.log(name.padEnd(34),'fps',(n/(t/1000)).toFixed(1),'late after 5 s',(100*L10/n10).toFixed(2)+'%','size',s.toFixed(2),'changes',changes)}
const m=(f,v)=>(t,s)=>f+v*s*s;
sim('easy 8 ms',75,m(3,5));sim('old game 17.8 ms',75,m(4,13.8));sim('17.8 ms, no timer',75,m(4,13.8),60,false);sim('borderline 12.9',75,m(4,8.9));sim('borderline 13.4',75,m(4,9.4));
sim('storm for 20 s',75,(t,s)=>(t>20&&t<40?m(6,13):m(4,7))(t,s));sim('hopeless 40 ms',75,m(10,30));sim('60 Hz screen 14 ms',60,m(4,10));sim('hiccup every 3 s',75,(t,s)=>(t%3<.012?30:8));
