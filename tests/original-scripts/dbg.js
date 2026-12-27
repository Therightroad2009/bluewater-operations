const {chromium}=require('playwright-core'),http=require('http'),fs=require('fs'),path=require('path');const dir=process.argv[2];
const srv=http.createServer((q,r)=>{const f=path.join(dir,q.url=='/'?'index.html':q.url);if(!fs.existsSync(f)){r.writeHead(404);return r.end()}r.writeHead(200,{'content-type':f.endsWith('.js')?'text/javascript':'text/html'});r.end(fs.readFileSync(f))}).listen(0);
(async()=>{const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium-1243/chrome-linux64/chrome',args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--no-sandbox']});const p=await b.newPage({viewport:{width:320,height:180}});
p.on('console',m=>console.log(m.type(),m.text().slice(0,900)));p.on('pageerror',e=>console.log('ERR',e.stack.slice(0,900)));const three=fs.readFileSync('node_modules/three/build/three.min.js');await p.route('**/three.min.js',r=>r.fulfill({body:three,contentType:'text/javascript'}));
await p.addInitScript(()=>{window.requestAnimationFrame=()=>0});await p.goto('http://localhost:'+srv.address().port+'/');
for(let i=0;i<8;i++){await new Promise(r=>setTimeout(r,3000));console.log(i,await p.evaluate(()=>{try{return JSON.stringify({ready:surf.ready,ter:!!terrain,reef:!!reef})}catch(e){return ''+e}}))}
await b.close();srv.close()})();
