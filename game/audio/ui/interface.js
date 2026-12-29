// SOUNDS OF THE INTERFACE. One place decides which sound belongs to which action. Only real actions of the player count: what the game changes by
// itself is silent. The sounds go straight to the loudspeaker, beside the sea and the ship, whose levels are never touched. Level: "Interface" in the
// settings; the mute key and "All sound" count here too.
window.UI_AUDIO=function(o){const{audio,NAV,FREE,WALK}=o,$=i=>document.getElementById(i),
 // loudness of each kind; hover is the quietest
 LOUD={hover:.08,adjust:.085,click:.125,select:.115,on:.115,off:.11,back:.115,warning:.115,confirm:.125},FILE={hover:'hover/soft-tick',adjust:'adjust/detent',click:'click/contact',select:'selection/mark',on:'toggle/on',off:'toggle/off',back:'back/release',warning:'warning/unavailable',confirm:'confirm/two-tones'};
 let bank=null,out=null,ctx=null,playing=0,lastAny=-1e9;const last={},turn={},log=[];
 // unpacked once, in a quiet moment after the start
 const unpack=()=>{if(bank||!window.UI_SOUNDS)return;const b={};for(const k in UI_SOUNDS)b[k]=UI_SOUNDS[k].map(s=>{const r=atob(s),n=r.length>>1,a=new AudioBuffer({length:n,numberOfChannels:1,sampleRate:48000}),d=a.getChannelData(0);for(let i=0;i<n;i++){const v=r.charCodeAt(i*2)|r.charCodeAt(i*2+1)<<8;d[i]=(v>32767?v-65536:v)/32768}return a});bank=b;window.UI_SOUNDS=null};
 (window.requestIdleCallback||(f=>setTimeout(f,1500)))(unpack,{timeout:4000});
 const start=(kind)=>{unpack();if(!bank)return;if(ctx!==audio.ctx){ctx=audio.ctx;out=ctx.createGain();out.connect(ctx.destination)}const v=audio.vol;out.gain.value=v.ui*v.ui*v.master*v.master*audio.ALL;if(out.gain.value<1e-4)return;
  const L=bank[FILE[kind]],i=turn[kind]=((turn[kind]??-1)+1)%L.length,s=ctx.createBufferSource(),g=ctx.createGain();s.buffer=L[i];s.playbackRate.value=.985+.03*Math.random();g.gain.value=LOUD[kind]*(.92+.16*Math.random());s.connect(g);g.connect(out);playing++;s.onended=()=>{playing--;g.disconnect()};s.start()};
 const play=kind=>{const t=performance.now();
  // never a pile of sounds: at most four at once, the same one not twice within 45 thousandths of a second, and no hover tick right after a click
  if(!kind||audio.mode!=='on'||!audio.ctx||playing>3||t-(last[kind]??-1e9)<(kind==='hover'?70:45)||(kind==='hover'||kind==='adjust')&&t-lastAny<90)return;
  last[kind]=t;if(kind!=='hover')lastAny=t;log.push(kind);if(log.length>200)log.shift();
  // the very first click also switches the sound on; it may come a moment late, but not later than that
  if(audio.ctx.state==='running')start(kind);else audio.ctx.resume().then(()=>{if(performance.now()-t<300)start(kind)}).catch(()=>{})};

 // what a click on this element means, asked after the game has reacted to it
 const KIND=[['[aria-disabled=true]',()=>'warning'],['[data-k]',()=>null],
  ['#bench',()=>'confirm'],['#pm [data-back]',()=>'back'],['#tele button,[data-tc]',()=>'select'],['#clock',()=>'select'],['#pause',()=>UI.paused?'off':'on'],['#pen button',e=>e.classList.contains('on')?'on':'off'],['#wpmenu button',e=>e.hasAttribute('aria-checked')?e.getAttribute('aria-checked')==='true'?'on':'off':'select'],['#ref .shut',()=>'back'],['#ref .pick',()=>'select'],['summary',e=>e.parentNode.open?'back':'select'], // a list opens or closes only after the click
  ['input[type=checkbox]',e=>e.checked?'on':'off'],['select',()=>'click'],['button',()=>'click']],kind=way=>{for(const[s,f]of KIND){const e=way.find(q=>q.matches&&q.matches(s));if(e)return f(e)}return null}; // way: the element and all around it at the moment of the click; a button may have changed its inside since then
 let refused=false,pressed=null,over=null,step=null;
 addEventListener('pointerdown',e=>{if(!e.isTrusted||e.button)return;const t=e.target,b=t.closest&&t.closest('[aria-disabled=true]');refused=!!b;if(t.closest&&t.closest('[data-k]'))play('click');pressed=t.closest&&t.closest('#map canvas')?{chosen:NAV.chosen,drawn:NAV.drawn}:null},true);
 addEventListener('click',e=>{if(!e.isTrusted||e.target.tagName==='OPTION')return;if(refused){refused=false;play('warning');return}
  // the chart: a sign chosen or let go
  if(pressed&&e.target.matches('#map canvas')){const p=pressed;pressed=null;if(NAV.drawn!==p.drawn)play(NAV.drawn>p.drawn?'select':'back');else if(NAV.chosen!==p.chosen)play(NAV.chosen===-1?'back':'select');return}
  if(e.target.matches('body>canvas'))return; // the picture of the sea
  if(e.target.closest('label')&&!e.target.matches('input'))return; // the browser clicks the tick itself right after
  play(kind(e.composedPath()))});
 let tool;addEventListener('contextmenu',()=>{tool=document.getElementById('map').dataset.tool},true);
 addEventListener('contextmenu',e=>{if(e.isTrusted&&e.target.matches('#map canvas'))play(tool?'off':NAV.list?'click':'confirm')}); // a chart tool put away, the list of a waypoint, or a new place of the route
 addEventListener('change',e=>{if(!e.isTrusted)return;const t=e.target;if(t.tagName==='SELECT')play('select');else if(t.id==='oc')play(lastText&&NAV.cmd===null?'warning':NAV.cmd===null?'back':'confirm');else if(t.matches('[type=number],[type=date]'))play('adjust')});
 let lastText='';addEventListener('input',e=>{if(!e.isTrusted)return;const t=e.target;if(t.id==='oc')lastText=t.value.trim();if(t.type!=='range')return;
  // a slider answers in 20 steps over its length, not at every small movement
  const k=t.dataset.v||t.id,s=Math.round((t.value-t.min)/((t.max-t.min)||1)*20);if(!step||step.k!==k)step={k,s};else if(step.s!==s){step.s=s;play('adjust')}});
 // hover: once when the mouse comes to something that can be used, not while it stays or a button is held
 addEventListener('pointerover',e=>{if(!e.isTrusted||e.pointerType==='touch'||e.buttons)return;const t=e.target.closest&&e.target.closest(LOOKS.usable);if(t===over)return;over=t;if(t&&t.getAttribute('aria-disabled')!=='true')play('hover')},{passive:true});
 // the keys that open and close something sound like their buttons; steering and flying keys are silent
 addEventListener('keydown',e=>{if(!e.isTrusted&&!/^Mouse/.test(e.code)||e.repeat||e.ctrlKey||e.altKey||e.metaKey||e.target.matches&&e.target.matches('input:not([type=range]):not([type=checkbox]),select'))return;const was={nav:NAV.open,dev:$('dev').hidden,free:FREE.on,walk:WALK.on,mode:audio.mode,marks:NAV.marks,paused:UI.paused};
  setTimeout(()=>{if(NAV.marks<was.marks)play('back');else if(NAV.open!==was.nav)play(NAV.open?'select':'back');else if($('dev').hidden!==was.dev)play($('dev').hidden?'back':'select');else if(UI.paused!==was.paused)play(UI.paused?'off':'on');else if(WALK.on!==was.walk)play(WALK.on?'on':'off');else if(FREE.on!==was.free)play(FREE.on?'on':'off');else if(audio.mode==='on'&&was.mode==='off')play('on')},0)},true);
 return{play,log,get ready(){return!!bank},LOUD,FILE}};
