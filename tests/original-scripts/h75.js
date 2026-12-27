// usage: node h.js dir outprefix views...  ; renders fixed, seeded scenes with the real library
const {chromium}=require('playwright-core'),http=require('http'),fs=require('fs'),path=require('path');
const [,,dir,out,...want]=process.argv,mime={'.js':'text/javascript','.html':'text/html'};
const three=fs.readFileSync(__dirname+'/node_modules/three/build/three.min.js');
const V=require('./views.js');
(async()=>{const srv=http.createServer((q,r)=>{const f=path.join(dir,q.url.split('?')[0]==='/'?'index.html':q.url.split('?')[0]);if(!fs.existsSync(f)){r.writeHead(404);return r.end()}r.writeHead(200,{'content-type':mime[path.extname(f)]||'text/plain'});r.end(fs.readFileSync(f))}).listen(0);
 const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium-1243/chrome-linux64/chrome',args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--no-sandbox']});
 for(const n of want.length?want:Object.keys(V)){const p=await b.newPage({viewport:{width:+(process.env.W||640),height:+(process.env.H||360)}});p.setDefaultTimeout(400000);
  p.on('console',m=>{if(['error','warning'].includes(m.type())&&!/GPU stall|404/.test(m.text()))console.log(n,m.type(),m.text().slice(0,1500))});p.on('pageerror',e=>console.log(n,'PAGEERR',e.stack.slice(0,600)));
  await p.route('**/three.min.js',r=>r.fulfill({body:three,contentType:'text/javascript'}));
  await p.addInitScript(P=>{window.__P=P;if(P[2])window.FOAMSIZE=P[2]},[+(process.env.PRE||0),+(process.env.MS||0),+(process.env.NF||0),+(process.env.CE||0)]);await p.addInitScript(()=>{let s=12345;Math.random=()=>{s=(s+0x6D2B79F5)|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
   const real=performance.now.bind(performance);window.__real=real;let T=1000,q=[];performance.now=()=>T;const D0=1798221600000;Date.now=()=>D0+T;
   window.requestAnimationFrame=f=>{q.push(f);return q.length};window.cancelAnimationFrame=()=>{};
   window.__step=(n,ms=1000/75)=>{for(let i=0;i<n;i++){T+=ms;const c=q;q=[];c.forEach(f=>f(T))}}});
  await p.goto('http://localhost:'+srv.address().port+'/');await p.waitForFunction(()=>{try{return !!terrain&&!!reef&&(typeof surf==='undefined'||surf.ready)}catch(e){return false}},null,{polling:200});
  if(!process.env.UI)await p.addStyleTag({content:'.box,#map,#snd{visibility:hidden!important}'});const r=await p.evaluate(async([src])=>{const f=eval(src);const gl=R.getContext(),px=new Uint8Array(4),fin=()=>gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px);
   // skip drawing while the simulation runs up
   const rr=R.render;R.render=(s,c)=>{if(s.userData.sim)rr.call(R,s,c)};f();const ce=caps.every;caps.every=window.__P[3]||12;const wu=wake.update;let wn=0,wd=0;wake.update=(d,e)=>{wd+=d;const r=R.render;if(++wn%6)R.render=()=>{};wu.call(wake,d,e);R.render=r};if(typeof cache!=='undefined'){window.__cu=cache.update;cache.update=()=>{}};__step(window.__pre??(window.__P[0]||150),window.__ms||window.__P[1]||1000/75);caps.every=ce;wake.update=wu;if(window.__cu)cache.update=window.__cu;R.render=rr;__step(3);fin();const a=[];for(let i=0;i<3;i++){const t=__real();__step(1);fin();a.push(__real()-t)}a.sort((x,y)=>x-y);
   return{ms:a[1].toFixed(0),err:gl.getError(),calls:R.info.render.calls,x:x.toFixed(1),z:z.toFixed(1)}},['('+V[n].toString()+')']);
  console.log(n.padEnd(10),JSON.stringify(r));await p.screenshot({path:`${out}-${n}.png`});for(let k=1;k<+(process.env.STRIP||0);k++){await p.evaluate(()=>{const rr=R.render;R.render=(s,c)=>{if(s.userData.sim)rr.call(R,s,c)};R.render=rr;__step(1,13.333);R.getContext().finish()});await p.screenshot({path:`${out}-${n}${k}.png`})}await p.close()}
 await b.close();srv.close()})();
