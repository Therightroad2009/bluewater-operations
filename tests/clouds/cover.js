// share of the sky (3 to 45 degrees high) that is cloud, against the number the weather asks for: node cov.js <game> kind[:cover[:shape]] ...
const {launch,serve,open}=require('../page.js');
(async()=>{const[g,...vs]=process.argv.slice(2),b=await launch(),s=await serve(g),p=await open(b,s.url,{w:64,h:36});p.setDefaultTimeout(110000);let out='';
 for(const n of vs){const r=await p.evaluate(n=>{const[k,cv,sh]=n.split(':');__seed(777);setting(k,3,12,8,1);__step(1);const rr=R.render;R.render=()=>{};if(cv){E.cover=+cv;E.coverFix=+cv}E.shape=sh||undefined;__step(1);if(cv){E.coverFix=+cv}__step(2);R.render=rr;let a=0,w=0;const c0=[cam.position.x,cam.position.z];if(U.hq)U.hq.value.x=U.hq.value.z=0;U.shaft.value=0;U.ext.value=1e-5;U.gloom.value=0;
   for(let i=0;i<5;i++){cam.position.set(c0[0]+i*21347%90000-40000,14,c0[1]+i*34127%80000-40000);U.evo.value=9000+i*4100;if(U.hq){U.cofm.value.set(i*41000,i*27000);U.hq.value.x=0;U.hq.value.z=0;}if(U.high)U.high.value=0;cache.update(64,36,true);const rt=cache.env,px=new Uint16Array(rt.width*rt.height*4);R.readRenderTargetPixels(rt,0,0,rt.width,rt.height,px);
    for(let j=0;j<rt.height;j++){const y=((j+.5)/rt.height)**2;if(y<.0523||y>.707)continue;const wt=(j+.5)/rt.height;for(let q=0;q<rt.width;q+=2){const h=px[(j*rt.width+q)*4+3],T=h===0?0:Math.pow(2,(h>>10&31)-15)*(1+(h&1023)/1024);w+=wt;a+=wt*(1-T)}}}
   return(a/w).toFixed(2)+' for '+U.cover.value.toFixed(2)},n);out+=n+': '+r+'   '}
 console.log(out);await b.close();s.close()})().catch(e=>{console.log(String(e).slice(0,400));process.exit(1)})
