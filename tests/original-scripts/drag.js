// node drag.js camera.js : ship camera input alone, in a real browser: lost touch release, mouse, pinch, second button, wheel
const {chromium}=require('playwright-core'),fs=require('fs');(async()=>{const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium-1243/chrome-linux64/chrome'}),p=await b.newPage();
await p.setContent('<body style="margin:0"><canvas id=c width=800 height=600></canvas>');await p.addScriptTag({path:__dirname+'/node_modules/three/build/three.min.js'});await p.addScriptTag({content:fs.readFileSync(process.argv[2],'utf8')});
await p.evaluate(()=>{CAM.bind(c);window.log={o:0,z:0};const o=CAM.orbit,z=CAM.zoom;CAM.orbit=(...a)=>{log.o++;o(...a)};CAM.zoom=k=>{log.z++;z(k)};window.ev=(t,id,x,y,pr)=>c.dispatchEvent(new PointerEvent(t,{pointerId:id,pointerType:'touch',isPrimary:pr,clientX:x,clientY:y,buttons:t=='pointerup'?0:1,bubbles:true}));const s=c.setPointerCapture.bind(c);c.setPointerCapture=i=>{try{s(i)}catch(e){}}});
const drag=async(btn='left')=>{await p.mouse.move(300,300);await p.mouse.down({button:btn});await p.mouse.move(340,360,{steps:5});await p.mouse.up({button:btn})};
const say=async n=>console.log(n,JSON.stringify(await p.evaluate(()=>{const l=log;log={o:0,z:0};return{turns:l.o,zooms:l.z,range:Math.round(CAM.range)}})));
await drag();await say('mouse drag');await drag('right');await say('right drag');
await p.evaluate(()=>{ev('pointerdown',7,100,100,true)});await drag();await say('mouse drag after a lost touch release');
await p.evaluate(()=>{ev('pointerdown',8,100,100,true);ev('pointermove',8,120,130,true);ev('pointerup',8,120,130,true)});await say('one finger');
await p.evaluate(()=>{ev('pointerdown',9,100,100,true);ev('pointerdown',10,200,100,false);ev('pointermove',10,260,100,false);ev('pointerup',10,260,100,false);ev('pointerup',9,100,100,true)});await say('two fingers');
await p.mouse.move(300,300);await p.mouse.wheel(0,100);await p.waitForTimeout(100);await say('wheel');await b.close()})()
