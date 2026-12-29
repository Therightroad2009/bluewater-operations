// Clock, solar position, layout switching, time compression, pause and developer menu.
window.UI=(()=>{const $=i=>document.getElementById(i),TZ=Geo.AREA.timeZone;
 const fmt=new Intl.DateTimeFormat('en-GB',{timeZone:TZ,hourCycle:'h23',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit'});
 const local=ms=>Object.fromEntries(fmt.formatToParts(new Date(ms)).map(p=>[p.type,p.value]));
 const offset=ms=>{const p=local(ms);return Math.round((Date.UTC(+p.year,p.month-1,+p.day,+p.hour,+p.minute,+p.second)-ms)/60000)*60000};
 const fromLocal=(date,h)=>{const g=Date.parse(date+'T00:00:00Z')+h*3600000;return g-offset(g-offset(g))};
 const today=()=>{const d=new Date();return new Date(Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())).toISOString().slice(0,10)}; // as the calendar of the computer has it; a scenario can set its own date and hour
 const S0=window.SCENARIO||{};let ms=fromLocal(S0.date||today(),S0.hour===undefined?12:S0.hour),zulu=false,drawn=0,hidden=false,face=null,shift=0,minute=-1,told='';
 // THE CLOCK. The hands follow the time without steps, so they are drawn for every picture; ring and marks are drawn once. The difference to
 // world time and the words below the dial change at most once a minute.
 const dial=()=>{const e=$('dial'),n=Math.round(100*(devicePixelRatio||1));if(face&&e.width===n)return;e.width=e.height=n;e.style.width=e.style.height='100px';face=document.createElement('canvas');face.width=face.height=n;const c=face.getContext('2d');c.scale(n/100,n/100);c.strokeStyle=LOOKS.accent;c.lineWidth=1;c.beginPath();c.arc(50,50,47,0,7);
  for(let i=0;i<12;i++){const a=i*Math.PI/6;c.moveTo(50+42*Math.sin(a),50-42*Math.cos(a));c.lineTo(50+46*Math.sin(a),50-46*Math.cos(a))}c.stroke()};
 function clock(){const m=Math.floor(ms/60000);if(m!==minute){minute=m;shift=offset(ms);const d=new Date(ms+(zulu?0:shift)).toISOString(),t=d.slice(11,13)+d.slice(14,16)+(zulu?'Z':'L');if(t+d!==told){told=t+d;$('dtime').textContent=t;$('ddate').textContent=d.slice(0,10)}}
  if(hidden)return;dial();const c=$('dial').getContext('2d'),n=face.width/100,s=(ms+(zulu?0:shift))/1000;c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,face.width,face.width);c.drawImage(face,0,0);c.scale(n,n);
  for(const[t,len,w,col]of[[s/43200%1,24,4,LOOKS.ink],[s/3600%1,36,2,LOOKS.ink],[s/60%1,40,1,LOOKS.accent]]){const a=t*2*Math.PI;c.strokeStyle=col;c.lineWidth=w;c.beginPath();c.moveTo(50,50);c.lineTo(50+len*Math.sin(a),50-len*Math.cos(a));c.stroke()}}
 const inset=()=>{const w=Math.round(Math.min(420,Math.max(innerWidth*.28,Math.min(340,innerWidth*.3))));return[w,Math.round(w*.66)]};
 function layout(R,cam){const main=NAV.open,[w,h]=main?inset():[innerWidth,innerHeight],cv=R.domElement;cam.aspect=w/h;cam.updateProjectionMatrix();
  cv.style.cssText=main?'position:fixed;top:10px;right:10px;z-index:6;border:1px solid var(--line-strong)':'';R.setSize(w,h);document.body.classList.toggle('mapmain',main); // after the line before, which also clears width and height: on screens with magnified text the picture would be too large
  const[mw,mh]=inset();$('map').style.cssText=main?'':`inset:10px 10px auto auto;width:${mw}px;height:${mh}px;z-index:6;border:1px solid var(--line-strong)`;NAV.fit();under()}
 // the bar of chart tools: below the small chart, or at the lower edge of the large one, above the panel of the ship
 const under=()=>{const[w,h]=inset();$('pen').style.cssText=NAV.open?`left:calc(50% - 180px);width:360px;bottom:${Math.round(innerHeight-$('ctl').getBoundingClientRect().top+8)}px`:`right:10px;top:${h+18}px;width:${w+2}px`};
 // TIME. #tc keeps the chosen speed, also in a pause. Choosing a speed ends the pause; the pause ends with the speed there was before.
 const steps=[1,5,10,30];let paused=false,held=false; // held: the pause menu or the loading screen is in front. The world stands still too, but the pause button does not change
 const pace=()=>{const v=+$('tc').value;$('pace').classList.toggle('paused',paused);$('pause').classList.toggle('on',paused);$('pause').setAttribute('aria-pressed',paused);$('pause').setAttribute('aria-label',paused?'Continue':'Pause');
  for(const b of document.querySelectorAll('[data-tc]')){const s=+b.dataset.tc;b.classList.toggle('on',s===v);b.classList.toggle('lit',s<=v)}};
 const pause=v=>{paused=!!v;pace()},setTc=v=>{$('tc').value=v;pause(false)},turn=()=>{if(paused)$('tc').value=1;pause(!paused)}; // after a pause time always goes on at 1x
 function init(R,cam){
  document.querySelectorAll('[data-tc]').forEach(b=>{b.onclick=()=>{setTc(+b.dataset.tc);b.blur()};b.oncontextmenu=e=>{e.preventDefault();setTc(steps[Math.max(0,steps.indexOf(+$('tc').value)-1)])}});
  $('pause').onclick=e=>{turn();e.currentTarget.blur()};$('pause').oncontextmenu=e=>e.preventDefault();pace();
  $('clock').onclick=()=>{zulu=!zulu;minute=-1;clock()};
  $('oc').onchange=e=>{const v=e.target.value.trim();NAV.order(v===''||isNaN(+v)?null:((Math.round(+v)%360)+360)%360);e.target.value=NAV.cmd===null?'':String(NAV.cmd).padStart(3,'0');e.target.blur()};
  $('time').oninput=e=>ms=fromLocal($('date').value,+e.target.value);$('date').onchange=()=>ms=fromLocal($('date').value,+$('time').value);
  const swap=()=>{NAV.open=!NAV.open;layout(R,cam)};
  // Backspace hides and shows everything that lies over the picture
  const bare=v=>{hidden=v;document.body.classList.toggle('bare',v);if(v&&document.activeElement)document.activeElement.blur()};
  addEventListener('keydown',e=>{const on=s=>e.target.matches&&e.target.matches(s),typing=on('input:not([type=range]):not([type=checkbox]),textarea');if(KEYS.is(e,'hide')&&!typing){e.preventDefault();if(!e.repeat)bare(!hidden)}else if(KEYS.is(e,'map')){e.preventDefault();if(!e.repeat)swap()}else if(KEYS.is(e,'pause')&&!typing&&!on('select')){if(!e.repeat)turn()}else if(KEYS.is(e,'dev')&&!hidden&&!on('input,select'))$('dev').hidden=!$('dev').hidden});
  addEventListener('resize',()=>layout(R,cam));new ResizeObserver(under).observe($('ctl'));layout(R,cam);clock()}
 return{init,inset,fromLocal,pause,layout,listen:false,hold(v){if(held&&!v&&!paused)setTc(1);held=v},get held(){return held},get paused(){return paused||held},get rate(){return paused||held?0:+$('tc').value}, // simulated seconds for each real one
  get ms(){return ms},get zulu(){return zulu},get hidden(){return hidden},set ms(v){ms=v},// the time so many ms from now, written like the clock; +1 for the next day
  stamp(d){const z=v=>v+(zulu?0:offset(v)),v=z(ms+d),n=Math.floor(v/864e5)-Math.floor(z(ms)/864e5),t=new Date(v).toISOString();return t.slice(11,13)+t.slice(14,16)+(zulu?'Z':'L')+(n?' +'+n:'')},
  hhmm(){const p=local(ms);return p.hour+p.minute},
  tick(sdt,now){ms+=sdt*1000;clock();if(now-drawn>250){drawn=now;if(document.activeElement!==$('time')){const p=local(ms);$('time').value=+p.hour+p.minute/60;$('date').value=`${p.year}-${p.month}-${p.day}`}}}}})();
