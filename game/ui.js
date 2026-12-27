// Clock, solar position, layout switching, time compression and developer menu.
window.UI=(()=>{const $=i=>document.getElementById(i),TZ=Geo.AREA.timeZone;
 const fmt=new Intl.DateTimeFormat('en-GB',{timeZone:TZ,hourCycle:'h23',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit'});
 const local=ms=>Object.fromEntries(fmt.formatToParts(new Date(ms)).map(p=>[p.type,p.value]));
 const offset=ms=>{const p=local(ms);return Math.round((Date.UTC(+p.year,p.month-1,+p.day,+p.hour,+p.minute,+p.second)-ms)/60000)*60000};
 const fromLocal=(date,h)=>{const g=Date.parse(date+'T00:00:00Z')+h*3600000;return g-offset(g-offset(g))};
 let ms=fromLocal('2026-12-23',16.5),zulu=false,drawn=0;
 function clock(){const p=local(ms),d=new Date(ms),h=zulu?d.getUTCHours():+p.hour,m=zulu?d.getUTCMinutes():+p.minute,s=zulu?d.getUTCSeconds():+p.second,
  c=$('dial').getContext('2d'),two=v=>String(v).padStart(2,'0');c.clearRect(0,0,100,100);c.strokeStyle='#5fd18a';c.lineWidth=1;c.beginPath();c.arc(50,50,47,0,7);c.stroke();
  for(let i=0;i<12;i++){const a=i*Math.PI/6;c.beginPath();c.moveTo(50+42*Math.sin(a),50-42*Math.cos(a));c.lineTo(50+46*Math.sin(a),50-46*Math.cos(a));c.stroke()}
  for(const[t,len,w,col]of[[(h%12+m/60)/12,24,4,'#e4f2e9'],[(m+s/60)/60,36,2,'#e4f2e9'],[s/60,40,1,'#5fd18a']]){const a=t*2*Math.PI;c.strokeStyle=col;c.lineWidth=w;c.beginPath();c.moveTo(50,50);c.lineTo(50+len*Math.sin(a),50-len*Math.cos(a));c.stroke()}
  $('dtime').textContent=two(h)+two(m)+(zulu?' Z':' LT');$('ddate').textContent=zulu?d.toISOString().slice(0,10):`${p.year}-${p.month}-${p.day}`;
  $('clock').title=zulu?'Click for local time':'ZULU '+two(d.getUTCHours())+two(d.getUTCMinutes())+'Z · click to switch'}
 const inset=()=>{const w=Math.round(Math.min(340,innerWidth*.3));return[w,Math.round(w*.66)]};
 function layout(R,cam){const main=NAV.open,[w,h]=main?inset():[innerWidth,innerHeight],cv=R.domElement;R.setSize(w,h);cam.aspect=w/h;cam.updateProjectionMatrix();
  cv.style.cssText=main?'position:fixed;top:10px;right:10px;z-index:6;border:1px solid #5fd18a88':'';document.body.classList.toggle('mapmain',main);
  const[mw,mh]=inset();$('map').style.cssText=main?'':`inset:10px 10px auto auto;width:${mw}px;height:${mh}px;z-index:6;border:1px solid #5fd18a88`}
 const steps=[1,5,10,30],setTc=i=>{i=Math.max(0,Math.min(3,i));$('tc').value=steps[i];document.querySelectorAll('[data-tc]').forEach((b,j)=>b.classList.toggle('on',i===j))};
 function init(R,cam){
  document.querySelectorAll('[data-tc]').forEach((b,i)=>{b.onclick=()=>setTc(i);b.oncontextmenu=e=>{e.preventDefault();setTc(steps.indexOf(+$('tc').value)-1)}});
  $('clock').onclick=()=>{zulu=!zulu;clock()};
  $('oc').onchange=e=>{const v=e.target.value.trim();NAV.cmd=v===''||isNaN(+v)?null:((Math.round(+v)%360)+360)%360;e.target.value=NAV.cmd===null?'':String(NAV.cmd).padStart(3,'0');e.target.blur()};
  $('time').oninput=e=>ms=fromLocal($('date').value,+e.target.value);$('date').onchange=()=>ms=fromLocal($('date').value,+$('time').value);
  $('follow').onclick=e=>e.target.textContent=CAM.toggleFollow()?'Camera: Stern':'Camera: Free';$('reset').onclick=()=>CAM.reset();
  const swap=()=>{NAV.open=!NAV.open;layout(R,cam)};$('swap').onclick=swap;$('map').onclick=()=>{if(!NAV.open)swap()};
  addEventListener('keydown',e=>{if(e.key==='Tab'){e.preventDefault();if(!e.repeat)swap()}else if(e.key==='0'&&!e.target.matches('input,select'))$('dev').hidden=!$('dev').hidden});
  addEventListener('resize',()=>layout(R,cam));layout(R,cam);clock()}
 return{init,fromLocal,get ms(){return ms},set ms(v){ms=v},hhmm(){const p=local(ms);return p.hour+p.minute},
  tick(sdt,now){ms+=sdt*1000;if(now-drawn>250){drawn=now;clock();if(document.activeElement!==$('time')){const p=local(ms);$('time').value=+p.hour+p.minute/60;$('date').value=`${p.year}-${p.month}-${p.day}`}}}}})();
