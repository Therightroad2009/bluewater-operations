// Opens the game in a test browser with a clock and random numbers that are the same every time. Used by run.js.
const http=require('http'),fs=require('fs'),path=require('path');
let chromium;try{({chromium}=require('playwright'))}catch(e){console.error('The tests need Playwright: npm install playwright, then npx playwright install chromium');process.exit(2)}
const MIME={'.js':'text/javascript','.html':'text/html','.txt':'text/plain','.jpg':'image/jpeg','.css':'text/css','.mp3':'audio/mpeg'};
const launch=()=>chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--no-sandbox']});
const serve=dir=>new Promise(ok=>{const s=http.createServer((q,r)=>{const f=path.join(dir,q.url.split('?')[0]==='/'?'index.html':path.normalize(q.url.split('?')[0]));if(!fs.existsSync(f)){r.writeHead(404);return r.end()}const d=fs.readFileSync(f),h={'content-type':MIME[path.extname(f)]||'application/octet-stream','accept-ranges':'bytes'},g=/^bytes=(\d+)-(\d*)/.exec(q.headers.range||'');if(g){const e=g[2]?+g[2]:d.length-1;r.writeHead(206,{...h,'content-range':`bytes ${g[1]}-${e}/${d.length}`});return r.end(d.subarray(+g[1],e+1))}r.writeHead(200,h);r.end(d)}).listen(0,'127.0.0.1',()=>ok({url:'http://127.0.0.1:'+s.address().port+'/',close:()=>s.close()}))});
// runs in the page before the game: seeded random numbers, and time that only moves when a test says so
const still=()=>{window.SCENARIO={name:'Test',load:false,date:'2026-12-23',hour:16.5};let s=12345;window.__seed=v=>{s=v};Math.random=()=>{s=(s+0x6D2B79F5)|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
 const real=performance.now.bind(performance);window.__real=real;let T=1000,q=[];performance.now=()=>T;const D0=1798221600000;Date.now=()=>D0+T;
 window.requestAnimationFrame=f=>{q.push(f);return q.length};window.cancelAnimationFrame=()=>{};
 window.__step=(n,ms=1000/75)=>{for(let i=0;i<n;i++){T+=ms;const c=q;q=[];c.forEach(f=>f(T))}}};
// runs in the page once the game is loaded
const helpers=()=>{
 // moves the simulation on without drawing the picture; only the maps that remember something (foam, wake, moved water) are still drawn
 window.quiet=(n,ms)=>{const rr=R.render,wu=wake.update,cu=cache.update,ce=caps.every;let k=0;caps.every=8;R.render=(s,c)=>{if(s.userData.sim)rr.call(R,s,c)};wake.update=(d,e)=>{const r=R.render;if(++k%6)R.render=()=>{};wu.call(wake,d,e);R.render=r};cache.update=()=>{};
  for(let i=0;i<n;i+=20){__step(Math.min(20,n-i),ms);R.getContext().finish()}R.render=rr;wake.update=wu;cache.update=cu;caps.every=ce};
 // camera fixed to the ship: place and target in metres, x forward of midships, y above the ship's own waterline, z to starboard. sea: y counts from the water below the camera
 window.aim=(X,Y,Z,tx,ty,tz,sea)=>{FREE.update=()=>{const a=phys.s.psi,Q=phys.pose(),fx=Math.sin(a),fz=-Math.cos(a),px=x+fx*X-fz*Z,pz=z+fz*X+fx*Z,p=[px,(sea?height(px,pz):Q.h)+Y,pz],q=[x+fx*tx-fz*tz,Q.h+ty,z+fz*tx+fx*tz],d=q.map((v,i)=>v-p[i]);FREE.goto(...p,Math.atan2(d[0],-d[2]),Math.asin(d[1]/Math.hypot(...d)))}};
 window.setting=(kind,sea,hour,kn,ord)=>{E.auto=false;E.instant=true;E.go(kind,0);E.setSea(sea);phys.s.psi=0;order=ord;phys.s.u=kn*.5144;phys.s.shaft=2.4*kn/27;phys.s.pitchP=1.3;const d=document.getElementById('date'),t=document.getElementById('time');d.value='2026-12-23';t.value=hour;t.dispatchEvent(new Event('input'));if(!FREE.on)FREE.toggle()}};
async function open(browser,url,{w=480,h=270,ui=false}={}){const p=await browser.newPage({viewport:{width:w,height:h}}),err=[];p.setDefaultTimeout(400000);
 p.on('console',m=>{if(['error','warning'].includes(m.type())&&!/GPU stall|404/.test(m.text()))err.push(m.type()+': '+m.text().slice(0,900))});p.on('pageerror',e=>err.push('exception: '+String(e.stack).slice(0,500)));
 await p.addInitScript(still);await p.goto(url);await p.waitForFunction(()=>{try{return !!terrain&&!!reef&&surf.ready}catch(e){return false}},null,{polling:200});
 if(!ui)await p.addStyleTag({content:'.box,#map,#snd,#compass{visibility:hidden!important}'});await p.evaluate(helpers);p.err=err;return p}
module.exports={launch,serve,open};
