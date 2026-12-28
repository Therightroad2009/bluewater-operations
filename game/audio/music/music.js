// BACKGROUND MUSIC. Twelve pieces written for this game (docs/music.md). Chooses the next piece, crossfades, keeps the settings.
// It plays beside the sea and the ship through a player of its own: their sounds and levels are never touched, and nothing here is asked while a picture is drawn.
// Files are read while they play, so only a few seconds of music are in memory. Works from a folder, from the game page and in the Windows program.
window.MUSIC=function(o){const{audio,now}=o,DIR='audio/music/',cl=(v,l=0,h=1)=>Math.max(l,Math.min(h,v)),
 // how well each piece suits a situation: any (always a little), day, dawn, dusk, night, grey sky, storm, coast, open sea, coming home
 PIECES=[['Open_Waters','Open Waters',{any:.35,day:1}],['Horizon','Horizon',{any:.35,day:1,coast:.3}],['Distant_Lights','Distant Lights',{any:.08,dusk:1.1,night:.35}],['First_Light','First Light',{dawn:2.2}],
  ['Grey_Seas','Grey Seas',{grey:1.3}],['Approaching_Weather','Approaching Weather',{storm:1.8}],['Endless_Blue','Endless Blue',{any:.3,day:.8,night:.2,sea:.5}],['Last_Sunlight','Last Sunlight',{dusk:1.8}],
  ['Far_Shores','Far Shores',{any:.1,coast:1.1}],['Night_Watch','Night Watch',{night:1.7}],['Beyond_The_Horizon','Beyond the Horizon',{any:.3,sea:.8,day:.2}],['Homeward','Homeward',{any:.12,home:2}]],
 FULL=.4,FADE=6,s={on:true,vol:1,past:[]},st={piece:null,why:null,log:[],fails:0};
 try{const q=JSON.parse(localStorage.getItem('cw-music')||'null');if(q){s.on=q.on!==false;if(q.vol>=0)s.vol=Math.min(1.5,q.vol);if(Array.isArray(q.past))s.past=q.past.filter(n=>PIECES.some(p=>p[0]===n)).slice(-6)}}catch(_){}
 const save=()=>{try{localStorage.setItem('cw-music',JSON.stringify(s))}catch(_){}};

 // CHOICE. The situation is looked at only here, when a piece is needed: weather and time never cut a piece short.
 // The last piece never comes twice in a row; the ones before it are unlikely, the less the longer ago. The rest is chance.
 const weigh=c=>PIECES.map(([n,,w])=>{let v=.02;for(const k in w)v+=w[k]*(k==='any'?1:c[k]||0);const i=s.past.length-1-s.past.lastIndexOf(n);return s.past.includes(n)?v*[0,.05,.15,.35,.6,.8][i]:v});
 const choose=()=>{let c={day:1};try{c=now()}catch(e){console.warn('Music: '+e)}const W=weigh(c),sum=W.reduce((a,b)=>a+b);let r=Math.random()*sum,i=0;while(i<W.length-1&&(r-=W[i])>0)i++;if(!W[i])i=W.indexOf(Math.max(...W));st.why=c;return PIECES[i]};

 // TWO PLAYERS, used in turn. gain: where the fade of this player stands, 0 to 1
 const mk=()=>{const a=new Audio();a.preload='auto';return{a,gain:0,from:0,to:0,t0:0,len:1,piece:null,saved:false}},P=[mk(),mk()];let cur=null,run=0,held=0,heldTo=0,playing=false,retry=0,whole=false;
 const loud=()=>{for(const p of P)p.a.volume=cl(s.vol*s.vol*FULL*Math.sin(p.gain*Math.PI/2)*held)};
 const glide=(p,to,sec)=>{p.from=p.gain;p.to=to;p.t0=performance.now();p.len=Math.max(.05,sec)*1000;tick()};
 // runs only while something fades
 const step=()=>{const t=performance.now();let busy=false;for(const p of P){const k=cl((t-p.t0)/p.len);p.gain=p.from+(p.to-p.from)*k;if(k<1)busy=true;else if(!p.to&&p.piece&&p!==cur){p.a.pause();p.piece=null}}
  if(held!==heldTo){held=heldTo>held?Math.min(heldTo,held+.03/.8):Math.max(heldTo,held-.03/.35);busy=true;if(!held&&!heldTo){for(const p of P)p.a.pause();playing=false}}loud();if(!busy){clearInterval(run);run=0}};
 const tick=()=>{if(!run)run=setInterval(step,30)};
 const go=p=>{const q=p.a.play();if(q)q.catch(e=>{if(e&&e.name==='NotAllowedError')playing=false})}; // not allowed before the first click: watch() asks again
 const begin=(fade,wait=0)=>{const n=choose(),p=P.find(q=>q!==cur&&!q.to)||P.find(q=>q!==cur);clearTimeout(p.late);p.piece=n;if(p.url){URL.revokeObjectURL(p.url);p.url=null}if(whole)fetch(DIR+n[0]+'.mp3').then(r=>r.blob()).then(b=>{if(p.piece!==n)return;p.a.src=p.url=URL.createObjectURL(b);if(cur===p&&playing)go(p)}).catch(()=>{});else p.a.src=DIR+n[0]+'.mp3';p.gain=p.from=p.to=0;cur=p;st.piece=n[1];s.past.push(n[0]);s.past=s.past.slice(-6);save();st.log.push({piece:n[0],at:Date.now()});if(st.log.length>60)st.log.shift();show();
  p.late=setTimeout(()=>{if(cur!==p)return;if(playing)go(p);glide(p,1,fade)},wait*1000)};
 // the end of a piece fades by itself; the next one comes in below it
 const ends=p=>{if(p===cur&&p.a.duration&&p.a.currentTime>p.a.duration-FADE&&!p.a.paused){p.to=p.from=p.gain;begin(4,1.5);glide(p,0,FADE)}};
 for(const p of P){p.a.addEventListener('timeupdate',()=>ends(p));p.a.addEventListener('ended',()=>{if(p===cur)begin(3)});p.a.addEventListener('playing',()=>{st.fails=0});
  p.a.addEventListener('error',()=>{if(p!==cur||!p.piece)return;const n=p.piece[0];
   // a page that may not play a file straight from its address can still read it whole and play the copy
   if(!whole&&location.protocol!=='file:'){whole=true;fetch(DIR+n+'.mp3').then(r=>r.ok?r.blob():Promise.reject()).then(b=>{if(p!==cur||p.piece[0]!==n)return;p.a.src=p.url=URL.createObjectURL(b);if(playing)go(p)}).catch(()=>{whole=false;miss(p)});return}miss(p)});const miss=p=>{if(++st.fails>=PIECES.length){st.piece=null;show();return}clearTimeout(retry);retry=setTimeout(()=>{if(p===cur)begin(3)},600)}}
 // the loudspeaker button (M), a hidden tab and the switch for the music stop it softly; it goes on where it stopped
 const want=()=>s.on&&audio.mode==='on'&&!document.hidden;
 const watch=()=>{const w=want();if(w&&!playing){playing=true;heldTo=1;if(!cur||st.fails>=PIECES.length){st.fails=0;begin(5,2.5)}else{for(const p of P)if(p.piece)go(p)}tick()}else if(!w&&playing&&heldTo){heldTo=0;tick()}else if(w&&!heldTo){heldTo=1;tick()}};
 setInterval(watch,400);document.addEventListener('visibilitychange',watch);
 const next=()=>{if(!s.on){s.on=true;save()}if(cur&&cur.piece&&playing){const old=cur;begin(3,1.2);glide(old,0,2.2)}else if(playing)begin(3);show();watch()};
 const set=(k,v)=>{s[k]=v;save();loud();show();watch()};

 // SETTINGS, below the sound levels in the menu
 const d=document.createElement('details');d.id='music';d.innerHTML='<summary>Music</summary><label>Play music <input type="checkbox" data-music="on"></label><label>Music level <input type="range" min="0" max="1.5" step=".01" data-music="vol"></label><div id="piece"></div><button type="button">Next piece</button>';
 const [on,vol]=d.querySelectorAll('input'),line=d.querySelector('#piece'),show=()=>{on.checked=s.on;if(+vol.value!==s.vol)vol.value=s.vol;line.textContent=!s.on?'Music is off':st.fails>=PIECES.length?'Music files not found':st.piece?'Now: '+st.piece:'Starts with the sound'};
 on.onchange=()=>set('on',on.checked);vol.oninput=()=>set('vol',+vol.value);d.querySelector('button').onclick=next;{const m=document.getElementById('mixer');m.parentNode.insertBefore(d,m.nextSibling)}
 document.head.insertAdjacentHTML('beforeend','<style>#music label{display:flex;justify-content:space-between;align-items:center;gap:8px}#piece{margin:4px 0;opacity:.8}</style>');show();
 return{state:st,settings:s,PIECES,players:P,weigh,next,set,get piece(){return s.on&&st.piece}}};
