// THE LOADING SCREEN. It stands in index.html, so that it is there before anything else; this file moves the bar and decides when the game can be shown.
// The bar tells the truth: files read (to 30 %), the game put together (40), shaders built one by one (75), then maps, surfaces of the ship, the island nearby and the sounds.
// Without it all of that would happen in front of the player, with pictures that stop. A test leaves it out: window.SCENARIO={load:false}.
window.LOADING=(()=>{const el=document.getElementById('load'),bar=el.querySelector('i'),num=el.querySelector('b'),on=!(window.SCENARIO&&SCENARIO.load===false),files=+el.dataset.files;let at=0,n=0,done=!on;
 const to=v=>{v=Math.min(100,v);if(v<=at)return;at=v;bar.style.transform=`scaleX(${v/100})`;num.textContent=Math.floor(v)+' %'};
 const file=e=>{if(e.target.tagName==='SCRIPT')to(30*Math.min(1,++n/files))};document.addEventListener('load',file,true);
 if(!on)el.remove();else KEYS.shut=true;
 const nap=()=>new Promise(r=>setTimeout(r,0));
 return{to,get done(){return done},
  // R, scene, cam: what is drawn; passes: drawing steps outside the scene; parts: [share of the bar, question that is true when it is ready]. Calls ready() when the game may start to draw, then waits for the parts
  async run({R,scene,cam,passes,parts,ready}){document.removeEventListener('load',file,true);if(!on){ready();return}UI.hold(true);to(40);await nap();
   // SHADERS, one after the other. Each material is built with the lights and the fog of the whole scene (part: the scene, but only this one object is looked at)
   const seen=new Set(),L=[];scene.traverse(q=>{for(const m of[].concat(q.material||[]))if(!seen.has(m.uuid)){seen.add(m.uuid);L.push(q)}});const only=q=>Object.create(scene,{traverse:{value:f=>f(q)}}),jobs=[...L.map(q=>()=>R.compile(only(q),cam)),...passes.map(s=>()=>R.compile(s,cam))];
   for(let i=0,t=performance.now();i<jobs.length;i++){try{jobs[i]()}catch(e){console.warn('Shader before the start: '+e)}to(40+35*(i+1)/jobs.length);if(performance.now()-t>24){await nap();t=performance.now()}}
   ready();const sum=parts.reduce((s,p)=>s+p[0],0),t0=performance.now(),got=parts.map(()=>false);
   // what does not come (a file is missing, a browser without helpers for the sounds) must not keep the player out
   for(;;){let s=0;parts.forEach((p,i)=>{if(!got[i])try{got[i]=!!p[1]()}catch(_){}if(got[i])s+=p[0]});const t=performance.now()-t0;to(75+25*s/sum);if(got.every(v=>v)||t>45000&&got[0]||t>120000)break;await new Promise(r=>setTimeout(r,60))}
   to(100);await new Promise(r=>setTimeout(r,320));done=true;KEYS.shut=false;UI.hold(false);el.classList.add('off');setTimeout(()=>el.remove(),900)}}})();
