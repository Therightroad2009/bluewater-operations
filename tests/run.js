// THE FIXED SET OF TESTS. Read README.md in this folder first.
//   node tests/run.js                    everything except speed
//   node tests/run.js physics pictures   only these parts: physics, shaders, offline, pictures, speed
//   --game <folder>      test another copy of the game (default: ../game)
//   --against <folder>   for speed: the copy to compare with
//   --only a,b           for pictures: only these scenes
//   --accept             store the present result as the new reference (only after a wanted change)
const fs=require('fs'),path=require('path'),{launch,serve,open}=require('./page.js'),SCENES=require('./scenes.js');
const A=process.argv.slice(2),opt=(k,d)=>{const i=A.indexOf(k);return i<0?d:A.splice(i,2)[1]},flag=k=>{const i=A.indexOf(k);return i>=0&&!!A.splice(i,1)};
const REF=path.join(__dirname,'reference'),OUT=path.join(__dirname,'result'),game=path.resolve(opt('--game',path.join(__dirname,'../game'))),other=opt('--against'),only=opt('--only'),accept=flag('--accept');
const ALL=['physics','shaders','offline','pictures','speed'],want=A.length?A:ALL.slice(0,4);for(const w of want)if(!ALL.includes(w)){console.error('Unknown part: '+w+'. Known: '+ALL.join(', '));process.exit(2)}
fs.mkdirSync(REF,{recursive:true});fs.mkdirSync(OUT,{recursive:true});let failed=0;
const say=(ok,part,text)=>{if(!ok)failed++;console.log((ok?'PASS  ':'FAIL  ')+part.padEnd(10)+text)};
const stored=(name,text,part,what)=>{const f=path.join(REF,name);fs.writeFileSync(path.join(OUT,name),text);if(accept){fs.writeFileSync(f,text);return say(true,part,what+': stored as the new reference')}if(!fs.existsSync(f))return say(false,part,'no reference yet, run once with --accept');
 const a=fs.readFileSync(f,'utf8').split('\n'),b=text.split('\n'),i=b.findIndex((l,k)=>l!==a[k]);say(i<0&&a.length===b.length,part,i<0?what+': the same as the reference':'differs first in: '+(b[i]||'').slice(0,90))};

const parts={
 // Position, movement and heel of the ship, height of the sea, water on deck, spray: six runs at sea states 4 to 7 and time x1 to x30. Every digit must stay the same.
 async physics(b,url){const p=await open(b,url,{w:160,h:90});const t=await p.evaluate(()=>{__seed(777);R.render=()=>{};E.auto=false;const L=[];const h=a=>{let q=0;for(let i=0;i<a.length;i++)q=(q*31+Math.round((a[i]||0)*1e4))|0;return q};
   // three.js draws a random number for each object it makes; these must not count, or every new object would shift the sea
   const mr=Math.random;let q=1;Math.random=()=>/three.min/.test(new Error().stack.split('\n')[2]||'')?(q=q*16807%2147483647)/2147483647:mr();
   const snap=n=>{const a=phys.s,g=[];for(let i=0;i<12;i++)g.push(height(x+i*13,z-i*7).toFixed(6));L.push(n+' ship '+[a.x,a.y,a.u,a.v,a.r,a.h,a.pitch,a.roll,a.psi].map(v=>(v??0).toFixed(6)).join(' ')+' sea '+g.join(' ')+' deck '+h(deckw.W.h)+' '+JSON.stringify(deckw.stat)+' hull '+h(hullw.state.S.map(s=>s.yl+s.sn*2))+' bursts '+hullw.state.bursts+' spray '+bow.now().toFixed(4)+' '+h(scene.children.filter(m=>m.geometry&&m.geometry.attributes.pa).flatMap(m=>[...m.geometry.attributes.pa.array]))+' hit '+JSON.stringify(bow.state.hit)+' ms '+Math.round(UI.ms))};
   for(const[sea,kn,ord,tc,ms,n]of[[4,14,5,1,1000/75,1500],[7,40,5,1,1000/75,1200],[6,27,6,5,1000/75,500],[6,27,6,10,1000/60,400],[5,20,6,30,1000/60,200],[4,14,6,1,1000/30,600]]){E.setSea(sea);E.setWind(65,kn);order=ord;document.getElementById('tc').value=tc;rud=sea%2?8:-5;__step(n,ms);snap('sea '+sea+' x'+tc)}return L.join('\n')});
  stored('physics.txt',t+'\n','physics','ship, sea, spray and deck water');await p.close()},

 // Every shader the game builds in five scenes: no errors, and at most 16 textures each. A real graphics card does not promise more, the test browser would allow 32 and hide the fault.
 async shaders(b,url){const p=await open(b,url,{w:160,h:90});const r=await p.evaluate(async()=>{if(terrain.load)await terrain.load('sa');towns.update();if(towns.done.sa)await towns.done.sa;const g=R.getContext(),T=[g.SAMPLER_2D,g.SAMPLER_CUBE,g.SAMPLER_2D_SHADOW,g.SAMPLER_2D_ARRAY,g.SAMPLER_3D];__step(3);E.go('storm',0);__step(4);if(!FREE.on)FREE.toggle();FREE.goto(x,-6,z+40,0,0);__step(4);FREE.goto(x,height(x,z+90),z+90,0,0);__step(3);FREE.goto(x,30,z+90,0,-.2);__step(4);FREE.goto(-8174,5,3920,.9,0);__step(6);
   const L=R.info.programs.map(p=>{let n=0;for(let i=0;i<g.getProgramParameter(p.program,g.ACTIVE_UNIFORMS);i++){const u=g.getActiveUniform(p.program,i);if(T.includes(u.type))n+=u.size}return n});return{n:L.length,most:Math.max(...L),bad:L.filter(v=>v>16).length,gl:g.getError()}});
  const err=p.err.filter(e=>!/^warning: THREE/.test(e)||/shader/i.test(e));say(!r.bad&&!r.gl&&!err.length,'shaders',r.n+' shaders, at most '+r.most+' textures in one (limit 16), '+(err.length+(r.gl?1:0))+' errors'+(err[0]?': '+err[0].slice(0,300):''));await p.close()},

 // Straight from the folder, with the internet blocked.
 async offline(b){const p=await b.newPage({viewport:{width:480,height:270}}),web=[],err=[];await p.route(/^(https?|wss?):/,r=>{web.push(r.request().url());return r.abort()});p.on('pageerror',e=>err.push(String(e)));p.on('requestfailed',r=>err.push('not loaded: '+r.url()));
  await p.goto('file://'+game+'/index.html',{waitUntil:'commit',timeout:90000});let ok=true;await p.waitForFunction(()=>{try{return !!terrain&&!!reef&&R.info.render.frame>20}catch(e){return false}},null,{timeout:90000}).catch(()=>{ok=false});
  say(ok&&!web.length&&!err.length,'offline',ok?web.length+' requests to the internet, '+err.length+' errors'+(web[0]||err[0]?': '+(web[0]||err[0]).slice(0,200):''):'the game did not start '+(err[0]||''));await p.close()},

 // Eleven fixed scenes against stored pictures.
 async pictures(b,url){const L=Object.keys(SCENES).filter(n=>!only||only.split(',').includes(n)),cmp=await b.newPage();let busy=Promise.resolve();
  const one=async(n,b)=>{const S=SCENES[n],p=await open(b,url);const png=Buffer.from(await p.evaluate(async([src,tile,run])=>{__seed(777);if(tile){if(terrain.load)await terrain.load(tile);towns.update();if(towns.done[tile])await towns.done[tile]}eval(src)();quiet(Math.round(run*20),50);__step(10);return R.domElement.toDataURL('image/png').split(',')[1]},['('+S.set+')',S.tile,S.run]),'base64'),f=path.join(REF,n+'.png');fs.writeFileSync(path.join(OUT,n+'.png'),png);const err=p.err.filter(e=>!/^warning/.test(e));await p.close();if(err.length)return say(false,'pictures',n+': '+err[0].slice(0,200));if(accept){fs.writeFileSync(f,png);return say(true,'pictures',n+': stored as the new reference')}if(!fs.existsSync(f))return say(false,'pictures',n+': no reference yet, run once with --accept');
   const go=()=>cmp.evaluate(async([a,b])=>{const im=await Promise.all([a,b].map(async s=>{const i=new Image();i.src='data:image/png;base64,'+s;await i.decode();const c=document.createElement('canvas');c.width=i.width;c.height=i.height;const x=c.getContext('2d');x.drawImage(i,0,0);return x.getImageData(0,0,i.width,i.height)}));const[A,B]=im,W=A.width,H=A.height;if(W!==B.width||H!==B.height)return{size:1};
     // average difference, share of clearly changed pixels, and the worst block of 30 x 30, so that a small fault is not lost in a large picture
     let s=0,big=0;const N=Math.ceil(W/30),bl=new Float64Array(N*Math.ceil(H/30)),c=document.createElement('canvas');c.width=W;c.height=H;const x=c.getContext('2d'),o=x.createImageData(W,H);for(let j=0;j<H;j++)for(let i=0;i<W;i++){const k=(j*W+i)*4,d=(Math.abs(A.data[k]-B.data[k])+Math.abs(A.data[k+1]-B.data[k+1])+Math.abs(A.data[k+2]-B.data[k+2]))/3;s+=d;if(d>20)big++;bl[(j/30|0)*N+(i/30|0)]+=d/900;o.data[k]=o.data[k+1]=o.data[k+2]=Math.min(255,d*6);o.data[k+3]=255}x.putImageData(o,0,0);return{mean:s/W/H,big:big/W/H*100,block:Math.max(...bl),diff:c.toDataURL().split(',')[1]}},[fs.readFileSync(f).toString('base64'),png.toString("base64")]);
   const r=await(busy=busy.then(go)),lim=JSON.parse(fs.readFileSync(path.join(__dirname,'limits.json')));if(r.size)return say(false,'pictures',n+': other size than the reference');const ok=r.mean<=lim.mean&&r.big<=lim.big&&r.block<=lim.block;if(!ok)fs.writeFileSync(path.join(OUT,n+'-difference.png'),Buffer.from(r.diff,'base64'));
   say(ok,'pictures',`${n}: average difference ${r.mean.toFixed(2)}, clearly changed ${r.big.toFixed(2)} %, worst block ${r.block.toFixed(1)}`+(ok?'':'  see tests/result/'+n+'-difference.png'))};
  // three browsers at a time: pages of one browser share a single drawing process and would wait for each other
  const next=async()=>{const own=await launch();while(L.length){const n=L.shift();await one(n,own).catch(e=>say(false,'pictures',n+' stopped: '+String(e).split('\n')[0].slice(0,200)))}await own.close()};await Promise.all([next(),next(),next()]);await cmp.close()},

 // Drawing time without a graphics card, for comparing two copies on the same computer. It is no measure of the frame rate on a real card: for that, use the benchmark in the game.
 async speed(b,url){const time=async u=>{const p=await open(b,u,{w:640,h:360}),r=await p.evaluate(src=>{__seed(777);eval(src)();quiet(60,50);__step(6);const g=R.getContext(),px=new Uint8Array(4),fin=()=>{g.finish();g.readPixels(0,0,1,1,g.RGBA,g.UNSIGNED_BYTE,px)},t=[];for(let i=0;i<7;i++){fin();const a=__real();__step(1);fin();t.push(__real()-a)}return t.sort((a,b)=>a-b)[3]},'('+SCENES['bow-full-speed'].set+')');await p.close();return r};
  if(!other)return say(false,'speed','name the copy to compare with: --against <folder>');const s2=await serve(path.resolve(other)),a=[],c=[];for(let i=0;i<2;i++){c.push(await time(s2.url));a.push(await time(url))}s2.close();const x=Math.min(...a),y=Math.min(...c),k=(x/y-1)*100;say(k<10,'speed',`${x.toFixed(0)} ms per picture, the other copy ${y.toFixed(0)} ms (${k>=0?'+':''}${k.toFixed(1)} %, limit +10 %)`)}
};
(async()=>{const t0=Date.now(),b=await launch(),s=await serve(game);const at=path.join(REF,'made-with.txt');const v='Chromium '+b.version();if(accept)fs.writeFileSync(at,v+'\n');else if(want.includes('pictures')&&fs.existsSync(at)&&fs.readFileSync(at,'utf8').trim()!==v)console.log('NOTE  the reference pictures were made with '+fs.readFileSync(at,'utf8').trim()+', this is '+v+'. Small differences can come from that.');
 for(const w of want)try{await parts[w](b,s.url)}catch(e){say(false,w,'stopped: '+String(e).split('\n')[0].slice(0,300))}
 await b.close();s.close();console.log((failed?failed+' FAILED':'ALL PASSED')+' in '+Math.round((Date.now()-t0)/1000)+' s');process.exit(failed?1:0)})();
