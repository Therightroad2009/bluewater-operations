// node tests/offline/offline.js [game folder] [picture.png]
// Opens the game straight from the folder with every network request blocked, and reports what it asked for and whether it runs.
const path=require('path'),{chromium}=require('playwright');
(async()=>{
 const dir=path.resolve(process.argv[2]||path.join(__dirname,'../../game')),out=process.argv[3];
 const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--ignore-gpu-blocklist']}),p=await b.newPage({viewport:{width:480,height:270}});
 const web=[],err=[];
 await p.route(/^(https?|wss?):/,r=>{web.push(r.request().url());return r.abort()});
 p.on('pageerror',e=>err.push(String(e)));p.on('requestfailed',r=>err.push('failed '+r.url()));
 await p.goto('file://'+dir+'/index.html');
 await p.waitForFunction(()=>window.THREE&&document.querySelector('canvas'),null,{timeout:30000});
 await p.waitForTimeout(40000);
 const s=await p.evaluate(()=>({three:THREE.REVISION,frames:R.info.render.frame,terrain:!!terrain}));
 if(out)await p.screenshot({path:out,timeout:60000}).catch(e=>console.log('no picture: '+e.message.split('\n')[0]));
 console.log(JSON.stringify({...s,web,err}));
 await b.close();process.exit(web.length||err.length||s.three!=='149'||!s.frames?1:0);
})().catch(e=>{console.error(e);process.exit(1)});
