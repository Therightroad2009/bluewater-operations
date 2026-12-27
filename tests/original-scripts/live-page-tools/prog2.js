// which shaders appear first in which benchmark situation; sizes
const fs=require('fs'),{chromium}=require('/root/w/t/node_modules/playwright-core'),http=require('http'),path=require('path'),dir=process.argv[2],mime={'.js':'text/javascript','.html':'text/html'};
(async()=>{const srv=http.createServer((q,r)=>{const f=path.join(dir,q.url.split('?')[0]==='/'?'index.html':q.url.split('?')[0]);if(!fs.existsSync(f)){r.writeHead(404);return r.end()}r.writeHead(200,{'content-type':mime[path.extname(f)]||'text/plain'});r.end(fs.readFileSync(f))}).listen(0);
const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium-1243/chrome-linux64/chrome',args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--no-sandbox']}),p=await b.newPage({viewport:{width:320,height:200}});p.setDefaultTimeout(90000);
await p.route('**/three.min.js',r=>r.fulfill({body:fs.readFileSync('/root/w/t/node_modules/three/build/three.min.js'),contentType:'text/javascript'}));
await p.addInitScript(()=>{window.PR=[];window.SC='start';const o=WebGL2RenderingContext.prototype.linkProgram;WebGL2RenderingContext.prototype.linkProgram=function(g){const s=this.getAttachedShaders(g).map(x=>this.getShaderSource(x)).sort((a,b)=>/gl_Position\s*=/.test(b)-/gl_Position\s*=/.test(a));window.PR.push({sc:window.SC,t:Math.round(performance.now()),v:s[0],f:s[1]});return o.call(this,g)}});
await p.goto('http://localhost:'+srv.address().port+'/');await p.waitForFunction(()=>{try{return !!terrain&&!!reef&&(typeof surf==='undefined'||surf.ready)}catch(e){return false}},null,{polling:200});
const w=ms=>new Promise(r=>setTimeout(r,ms));await w(2500);
const S=[];
for(const[n,f]of S){await p.evaluate(n=>{window.SC=n},n);await p.evaluate(f);await w(3500)}
const P=await p.evaluate(()=>window.PR);fs.mkdirSync(process.argv[3],{recursive:true});P.forEach((q,i)=>{fs.writeFileSync(process.argv[3]+'/'+i+'.frag',q.f);fs.writeFileSync(process.argv[3]+'/'+i+'.vert',q.v)});
console.log(P.map((q,i)=>i+' '+q.sc+' '+q.t+' '+q.f.length+' '+(q.f.match(/#define SHADER_NAME (.*)/)||[])[1]+' '+(q.f.match(/texture(Lod|Grad)?\(/g)||[]).length+' loops '+(q.f.match(/for\(/g)||[]).length).join('\n'));await b.close();srv.close()})();
