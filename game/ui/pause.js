// THE PAUSE MENU (Esc) AND THE SETTINGS IN IT. Look: ui/pause.css. The values themselves are in ui/settings.js, levels of the sound in audio/audio.js, keys in ui/keys.js.
// Opening it blurs everything behind it little by little, stops the world and the music; Resume does the opposite. While it is open no key reaches the game.
window.PAUSE=function({settings:S,audio,music,stop}){const P=S.PROGRAM,el=document.createElement('div'),$$=q=>el.querySelector(q),mk=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!==undefined)e.textContent=x;return e};
 el.id='pm';el.setAttribute('role','dialog');el.setAttribute('aria-label','Pause menu');el.innerHTML=`<nav class="main"><h1>Paused</h1><button type="button" data-go="resume">Resume</button><button type="button" data-go="settings">Settings</button><button type="button" data-go="exit">Exit</button></nav>
  <section class="set"><header><h1>Settings</h1><div class="tabs" role="tablist"><button type="button" role="tab" data-tab="video">Video</button><button type="button" role="tab" data-tab="sound">Sound</button><button type="button" role="tab" data-tab="keys">Controls</button></div></header><div class="page"></div><footer><button type="button" data-back>Back</button><span class="say" role="status"></span><button type="button" data-plain>Restore defaults</button></footer></section>`;
 document.body.appendChild(el);const page=$$('.page'),sayBox=$$('.say');let open=false,tab='video',catching=null,peek=0,sayT=0,screen_=P?P.video():null;
 const say=t=>{sayBox.textContent=t||'';clearTimeout(sayT);if(t)sayT=setTimeout(()=>sayBox.textContent='',7000)};

 // OPEN AND CLOSE
 const show=()=>{if(open)return;open=true;S.idle=0;setTimeout(()=>{if(open)S.idle=rest()},600);dispatchEvent(new Event('blur'));if(document.activeElement)document.activeElement.blur();if(document.pointerLockElement)CAM.unlock();KEYS.shut=true;UI.hold(true);music.hold(true);el.dataset.at='main';el.classList.add('on');$$('[data-go=resume]').focus({focusVisible:false})};
 const hide=()=>{if(!open)return;open=false;drop();S.idle=0;UI.listen=false;el.classList.remove('on','peek');if(document.activeElement)document.activeElement.blur();KEYS.shut=false;music.hold(false);UI.hold(false)};
 const rest=()=>el.dataset.at==='set'&&tab==='sound'?0:12; // behind the menu nothing moves, so a few pictures a second are enough
 const listen=()=>{const v=open&&el.dataset.at==='set'&&tab==='sound';UI.listen=v;music.hold(open&&!v);S.idle=open?rest():0}; // on the sound page sea, ship and music are heard, so that a level can be judged
 const go=at=>{el.dataset.at=at;say();if(at==='set'){draw();$$('.tabs .on').focus({focusVisible:false})}else{drop();$$('[data-go=settings]').focus({focusVisible:false})}listen()};
 // for a moment the picture behind is sharp, to see what a choice does
 const look_=()=>{el.classList.add('peek');S.idle=0;clearTimeout(peek);peek=setTimeout(()=>{el.classList.remove('peek');if(open)S.idle=rest()},1500)};
 el.addEventListener('click',e=>{const b=e.target.closest('button');if(!b||catching)return;const d=b.dataset;if(d.go==='resume')hide();else if(d.go==='settings')go('set');else if(d.go==='exit')stop();else if(d.tab){tab=d.tab;say();draw();listen()}else if('back'in d)go('main');else if('plain'in d)plain()});
 // Esc: first what is open inside the game (a chart tool, a list), then this menu; inside the menu one step back
 addEventListener('keydown',e=>{if(e.key!=='Escape'||catching)return;if(open){e.preventDefault();if(e.repeat||el.querySelector('select:open'))return;el.dataset.at==='set'?go('main'):hide();return}
  if(e.defaultPrevented||e.repeat||KEYS.shut)return;const a=document.activeElement;if(a&&a.matches('input:not([type=range]):not([type=checkbox]),select')){a.blur();return}e.preventDefault();show()});
 // while one looks around without a button, the browser keeps Esc for itself and only gives the mouse back
 document.addEventListener('pointerlockchange',()=>{if(document.pointerLockElement||CAM.unlocking()||!document.hasFocus()||KEYS.shut)return;show()});

 // PARTS OF A PAGE
 const row=(name,text,thing,off)=>{const r=mk('div','row'+(off?' off':'')),l=mk('div','what');l.append(mk('b','',name));if(text)l.append(mk('small','',text));r.append(l,thing);return r},head=t=>mk('h2','',t);
 const pick=(list,now,set,label)=>{ // few choices side by side, many in a list. A choice that is not possible here is shown, but cannot be taken
  if(list.length>5||list.some(q=>q[1].length>18)){const s=mk('select');s.setAttribute('aria-label',label);for(const[v,t,no]of list){const q=new Option(t,v,false,v===now);q.disabled=!!no;s.add(q)}s.onchange=()=>set(list[s.selectedIndex][0]);return s}
  const g=mk('div','seg');g.setAttribute('role','radiogroup');g.setAttribute('aria-label',label);for(const[v,t,no]of list){const b=mk('button',v===now?'on':'',t);b.type='button';b.setAttribute('role','radio');b.setAttribute('aria-checked',v===now);if(no)b.setAttribute('aria-disabled','true');else b.onclick=()=>{for(const q of g.children){q.classList.toggle('on',q===b);q.setAttribute('aria-checked',q===b)}set(v)};g.append(b)}return g};
 const slide=(lo,hi,step,now,set,text,label)=>{const w=mk('div','slide'),i=mk('input'),t=mk('output','',text(now));Object.assign(i,{type:'range',min:lo,max:hi,step});i.value=now;i.setAttribute('aria-label',label);i.oninput=()=>{set(+i.value);t.textContent=text(+i.value)};w.append(i,t);return w};
 const keep=(k,list,name,text,eye,off)=>row(name,text,pick(list,S.v[k],x=>{S.set(k,x);if(eye)look_()},name),off);

 // VIDEO
 const video=()=>{const L=[head('Screen')],V=screen_=P?P.video():null,full=document.fullscreenEnabled!==false,now=P?V.mode:document.fullscreenElement?'full':'window';
  L.push(row('Display mode',P?'Borderless fills the screen and lets other windows come in front. F11 changes to a window and back.':'Borderless is there in the Windows program.',pick([['window','Windowed'],['borderless','Borderless',!P],['full','Fullscreen',!P&&!full]],now,m=>{if(P){P.set({mode:m});setTimeout(()=>tab==='video'&&open&&el.dataset.at==='set'&&draw(),700)}else if(m==='full')document.documentElement.requestFullscreen().catch(()=>say('The browser does not allow full screen here.'));else if(document.fullscreenElement)document.exitFullscreen()},'Display mode')));
  if(P&&V.mode==='window'){const all=[[1280,720],[1600,900],[1920,1080],[2560,1440],[3840,2160]].filter(s=>s[0]<=V.screen[0]&&s[1]<=V.screen[1]).map(s=>[s.join('x'),s.join(' × ')]),k=V.size.join('x');L.push(row('Window size','',pick(all.some(q=>q[0]===k)?all:[...all,[k,k.replace('x',' × ')]],k,x=>P.set({size:x.split('x').map(Number)}),'Window size')))}
  L.push(keep('size',S.sizes(),'Resolution','Of the 3D picture. Panels and texts always stay sharp.',true));
  L.push(row('V-sync',P?'Off shows every picture at once, and the picture can tear. Needs a restart of the game.':'Can be turned off in the Windows program.',pick([[0,'Off',!P],[1,'On']],P?+V.vsync:1,x=>{P.set({vsync:!!x});draw()},'V-sync'),!P));
  if(P&&V.vsync!==V.vsyncNow){const b=mk('button','',"Restart now");b.type='button';b.onclick=()=>P.restart();L.push(row('V-sync changes with the next start','',b))}
  L.push(keep('limit',[[0,'Unlimited'],...[30,45,60,75,90,120,144,165,240].map(n=>[n,n+' fps'])],'Frame rate limit',P&&!V.vsyncNow?'':'With V-sync there are never more pictures than the screen shows.'));
  L.push(head('Camera'));for(const[k,n,lo,hi,t]of[['fov','Field of view',35,80,'Ship camera and free camera. Shift and wheel still changes it for a moment.'],['room','Field of view on the bridge',45,90,'']])L.push(row(n,t,slide(lo,hi,1,S.v[k],x=>{S.set(k,x);look_()},x=>x+'°',n)));
  L.push(head('Graphics'));const i=S.level;L.push(row('Quality',i<0?'A mixture of your own.':'Sets everything below.',pick(LEVELS_(),i,x=>{S.level=x;look_();draw()},'Quality')));
  for(const k in S.GRAPHICS){const[n,t,c]=S.GRAPHICS[k];L.push(row(n,t,pick(c,c.reduce((a,b)=>Math.abs(b[0]-S.v[k])<Math.abs(a-S.v[k])?b[0]:a,c[0][0]),x=>{S.set(k,x);look_();draw()},n)))}return L};
 const LEVELS_=()=>S.LEVELS.map((n,i)=>[i,n]);

 // SOUND
 let devices=[['','System default']];
 const ask=async()=>{try{const d=(await navigator.mediaDevices.enumerateDevices()).filter(q=>q.kind==='audiooutput'&&q.deviceId&&q.label&&!['default','communications'].includes(q.deviceId)).map(q=>[q.deviceId,q.label]);const n=[['','System default'],...d];if(JSON.stringify(n)!==JSON.stringify(devices)){devices=n;if(open&&tab==='sound'&&el.dataset.at==='set')draw()}}catch(_){}};
 if(navigator.mediaDevices&&navigator.mediaDevices.addEventListener)navigator.mediaDevices.addEventListener('devicechange',ask);
 const sound=()=>{ask();const L=[head('Levels')],T={master:'Everything except the music.',engine:'Main engines and exhaust.',ocean:'Waves, bow, wake and water along the hull.',wind:'In the rigging and over the deck.',weather:'Rain on the sea and the ship, and thunder.',hull:'Pumps, fans, footsteps and the ship working in the sea.',other:'Surf on the shore and on reefs.',ui:'Clicks and signals of the interface.'};
  const level=(n,t,get,set,k)=>{const l=LEVEL(n,{v:k},get,set),b=l.firstChild,r=mk('div','row'),w=mk('div','what');b.remove();w.append(mk('b','',n),mk('small','',t));r.append(w,l);return r};
  const N=audio.NAMES;L.push(level(N.master,T.master,()=>audio.vol.master,v=>audio.level('master',v),'master'),level('Music','The twelve pieces written for this game. 0 turns it off.',()=>music.settings.vol,v=>music.level(v),'music'));for(const k in N)if(k!=='master')L.push(level(N[k],T[k],()=>audio.vol[k],v=>audio.level(k,v),k));
  L.push(head('Output'));const most=audio.most,named=devices.length>1;if(S.v.device&&!devices.some(q=>q[0]===S.v.device))devices.push([S.v.device,'Chosen device, not connected']);
  L.push(row('Output device',named?'':'The browser gives no names of devices here. The Windows program lists them.',pick(devices.length>1?devices:[...devices],S.v.device,x=>{S.set('device',x);setTimeout(()=>open&&tab==='sound'&&draw(),400)},'Output device')));
  L.push(keep('layout',[['mono','Mono'],['stereo','Stereo'],['5.1','Surround 5.1',most<6],['7.1','Surround 7.1',most<8]],'Loudspeakers',most<6?'Surround needs a device with six or eight channels, set up in Windows.':'Surround spreads the stereo mix to all loudspeakers.'));
  L.push(keep('night',[[0,'Full'],[1,'Night']],'Dynamic range','Night brings loud and quiet sounds closer together.'),keep('focus',[[0,'Keep playing'],[1,'Silent']],'When another window is in front',''));return L};

 // CONTROLS
 const keys=()=>{const L=[head('Mouse'),row('Mouse sensitivity','How far the mouse turns every camera.',slide(.2,3,.05,S.v.mouse,x=>S.set('mouse',x),x=>Math.round(x*100)+' %','Mouse sensitivity'))];let g='';
  for(const a of KEYS.LIST){if(a.group!==g)L.push(head(g=a.group));const w=mk('div','bind');for(const i of a.kind==='fixed'?[0]:[0,1]){const c=KEYS.get(a.id)[i],b=mk('button',c?'':'none',KEYS.name(c)||'Not set');b.type='button';b.setAttribute('aria-label',a.name+', '+(i?'second':'first')+' key');if(a.kind==='fixed')b.setAttribute('aria-disabled','true');else b.onclick=()=>grab(a,i,b);w.append(b)}L.push(row(a.name,'',w))}return L};
 // waits for the next key or button. Esc leaves everything as it is; the right mouse button empties the field, because Delete and Backspace can be keys of the game themselves
 const drop=()=>{if(!catching)return;const c=catching;catching=null;c.off();if(tab==='keys'&&open)draw()};
 const grab=(a,i,b)=>{if(catching)drop();const mouse=a.kind==='mouse';b=[...page.querySelectorAll('.bind button')].find(q=>q===b)||b;b.classList.add('wait');b.textContent=mouse?'Press a button':'Press a key';say(mouse?'Press a mouse button. Esc: leave it as it is.':'Press a key, or a middle or side button of the mouse. Esc: leave it as it is. Right button: remove it.');
  const eat=e=>{e.preventDefault();e.stopImmediatePropagation()},take=c=>{if(!KEYS.can(a.id,c)){say(KEYS.name(c)+' cannot be used for this.');return}const lost=KEYS.set(a.id,i,c);drop();say(lost.length?KEYS.name(c)+' was taken from: '+lost.map(q=>q.name).join(', ')+'.':'')};
  const onKey=e=>{eat(e);if(e.repeat)return;if(e.key==='Escape'){drop();say();return}if(e.code)take(e.code)},onMouse=e=>{eat(e);if(!mouse&&e.button===2){KEYS.set(a.id,i,null);drop();say();return}if(!mouse&&e.button===0){drop();say();return}take('Mouse'+e.button)},T=[['keydown',onKey],['mousedown',onMouse],['pointerdown',e=>e.stopImmediatePropagation()],['mouseup',eat],['contextmenu',eat],['auxclick',eat]];
  T.forEach(([n,f])=>addEventListener(n,f,true));
  // the click that ends the waiting still arrives a moment later; it must not press anything
  catching={off:()=>{T.slice(0,3).forEach(([n,f])=>removeEventListener(n,f,true));addEventListener('click',eat,{capture:true});setTimeout(()=>{T.slice(3).forEach(([n,f])=>removeEventListener(n,f,true));removeEventListener('click',eat,{capture:true})},250)}}};

 const PAGES={video,sound,keys};let last='';
 const draw=()=>{const y=last===tab?page.scrollTop:0;last=tab;for(const b of el.querySelectorAll('[data-tab]')){const v=b.dataset.tab===tab;b.classList.toggle('on',v);b.setAttribute('aria-selected',v)}page.replaceChildren(...PAGES[tab]());page.scrollTop=y};
 const plain=()=>{if(tab==='keys'){KEYS.plain();S.plain(['mouse'])}else if(tab==='sound'){audio.plain();music.level(.75);S.plain(['device','layout','night','focus'])}else{S.plain(['size','limit','fov','room',...Object.keys(S.GRAPHICS)]);if(P)P.set({mode:'borderless',vsync:true});look_()}draw();say('These settings are back to their defaults.')};
 KEYS.changed(()=>{if(open&&tab==='keys'&&!catching&&el.dataset.at==='set')draw()});document.addEventListener('fullscreenchange',()=>{if(open&&tab==='video'&&el.dataset.at==='set')draw()});if(P&&P.changed)P.changed(()=>{if(open&&tab==='video'&&el.dataset.at==='set')draw()});
 return{show,hide,get open(){return open},go,el,set tab(t){tab=t;draw();listen()}}};
