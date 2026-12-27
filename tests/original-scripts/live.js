// real audio device path: first click, mute, unmute, hidden tab, map mode, levels, screenshots of the button
const fs=require('fs');let s=fs.readFileSync(__dirname+'/h.js','utf8');
const i=s.indexOf('if(!process.env.UI)'),j=s.indexOf(' await b.close()');
s=s.slice(0,i)+`
 const st=()=>p.evaluate(()=>({mode:audio.mode,ready:audio.ready,ctx:audio.ctx&&audio.ctx.state,cls:snd.className,title:snd.title,rpm:audio.state.rpm}));const run=async n=>{for(let k=0;k<n;k++){await p.evaluate(()=>{const r=R.render;R.render=()=>{};__step(3);R.render=r});await p.waitForTimeout(40)}};
 const lv=()=>p.evaluate(async()=>{const c=audio.ctx,g=audio.graph;if(!g)return 'no graph';window.__an=window.__an||(()=>{const a=c.createAnalyser();a.fftSize=8192;g.out.connect(a);return a})();const d=new Float32Array(8192);await new Promise(r=>setTimeout(r,250));__an.getFloatTimeDomainData(d);let m=0;for(const v of d)m+=v*v;return {rms:+(10*Math.log10(m/8192+1e-12)).toFixed(1),out:+g.out.gain.value.toFixed(3),time:+c.currentTime.toFixed(2)}});
 await run(200);console.log('before any click',await st());await p.screenshot({path:out+'-wait.png'});
 await p.mouse.click(700,300);await run(60);console.log('after first click',await st(),await lv());await p.screenshot({path:out+'-on.png'});
 await p.click('#snd');await run(5);console.log('muted at once',await lv());await run(30);console.log('muted',await st(),await lv());await p.screenshot({path:out+'-off.png'});
 await p.click('#snd');await run(3);console.log('unmuting',await lv());await run(50);console.log('unmuted',await st(),await lv());
 for(let k=0;k<7;k++)await p.click('#snd');await run(40);console.log('7 fast clicks',await st(),await lv());
 await p.keyboard.press('m');await run(50);console.log('M key',await st(),await lv());
 await p.keyboard.press('Tab');await run(5);await p.screenshot({path:out+'-map.png'});await p.keyboard.press('Tab');await p.keyboard.press('2');await run(5);await p.screenshot({path:out+'-free.png'});await p.keyboard.press('0');await p.evaluate(()=>{mixer.open=true});await run(5);await p.screenshot({path:out+'-dev.png'});
 console.log(await p.evaluate(()=>{const q=e=>{const r=e.getBoundingClientRect();return[r.left,r.top,r.right,r.bottom].map(Math.round)};return{snd:q(snd),map:q(document.getElementById('map')),fc:q(fc)}}));await p.close()}
`+s.slice(j);module._compile(s,__dirname+'/live.js');
