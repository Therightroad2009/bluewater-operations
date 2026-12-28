// Level and spectrum of the sound of spray on the bridge windows, without a browser: node tools/audio/glasshit.js
global.window={};require('../../game/audio/glasshit.js');const rate=48000,hit=window.GLASSHIT({});
const c={createBuffer:(n,L)=>{const d=new Float32Array(L);return{getChannelData:()=>d}}};
hit.make(c,rate).forEach((l,k)=>l.forEach(b=>{const d=b.getChannelData();let pk=0,e=0;for(const v of d){pk=Math.max(pk,Math.abs(v));e+=v*v}
 const band=(f0,f1)=>{let s=0;const n=8192;for(let f=f0;f<f1;f*=1.12){let a=0,q=0;for(let i=0;i<n&&i<d.length;i++){const w=6.283185*f*i/rate;a+=d[i]*Math.cos(w);q+=d[i]*Math.sin(w)}s+=(a*a+q*q)*f}return s};const B=[[80,300],[300,1000],[1000,3000],[3000,9000]].map(q=>band(...q)),S=B.reduce((a,b)=>a+b);
 let half=0,x=0;while(x<e*.9)x+=d[half]*d[half++];console.log(['drops','splash','sheet'][k],'peak',pk.toFixed(2),'90 % of the energy after',(half/rate*1e3|0)+' ms','share 80-300, -1k, -3k, -9k Hz:',B.map(v=>(v/S*100|0)+' %').join(' '))}));
