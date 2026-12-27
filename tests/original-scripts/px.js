// node px.js dir view x y ... : reads the fog buffers at screen points
const {chromium}=require('playwright-core'),fs=require('fs');
let s=fs.readFileSync(__dirname+'/cl.js','utf8').replace("await p.screenshot({path:`${out}-${n}.png`})","console.log(await p.evaluate(P=>{const g=(t,x,y)=>{const b=new Uint16Array(4);R.readRenderTargetPixels(t,x,y,1,1,b);const f=h=>(h&32768?-1:1)*((h&31744)?Math.pow(2,(h>>10&31)-15)*(1+(h&1023)/1024):0);return [...b].map(v=>f(v).toFixed(3)).join(' ')};return P.map(([x,y])=>x+','+y+' now '+g(fog.rt.now_,x>>1,(360-y)>>1)+' cur '+g(fog.rt.cur,x>>1,(360-y)>>1)).join('\\n')},JSON.parse(process.env.PT)))");
module._compile(s,__dirname+'/pxx.js');
