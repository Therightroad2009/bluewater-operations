// KEYS AND MOUSE BUTTONS. One list of everything that can be done with a key. Nobody else names a key: the rest of the game asks KEYS.is(event, what).
// Keys are meant by their place on the keyboard, so another language of the keyboard changes nothing. Side and middle mouse buttons work like keys.
// where: 'any' counts everywhere; the others only there. The same key may do different things on the bridge and in the free camera, but not twice in one place.
// kind: '' a key (or a middle or side button), 'mouse' only a mouse button, 'fixed' is shown but stays as it is.
window.KEYS=(()=>{const LIST=[
  ['General','any','pause','Pause and continue time',['KeyP']],['General','any','map','Tactical map and 3D view',['Tab']],['General','any','hide','Hide the interface',['Backspace']],['General','any','mute','Sound on and off',['KeyM']],['General','any','dev','Developer menu',['Digit0','Numpad0']],['General','any','menu','Pause menu',['Escape'],'fixed'],
  ['Cameras','any','cam-ship','Ship camera',['Digit1','Numpad1']],['Cameras','any','cam-free','Free camera',['Digit2','Numpad2']],['Cameras','any','cam-walk','Walk on the bridge',['Digit3','Numpad3']],['Cameras','view','look','Turn the camera (hold)',['Mouse0','Mouse2'],'mouse'],['Cameras','lens','lens','Field of view (hold, and wheel)',['ShiftLeft','ShiftRight']],['Cameras','wheel','wheel','Zoom, or speed of the free camera',['Wheel'],'fixed'],
  ['Ship','ship','ahead','Engines: more ahead',['KeyW']],['Ship','ship','astern','Engines: less, or astern',['KeyS']],['Ship','ship','port','Rudder to port',['KeyA']],['Ship','ship','stbd','Rudder to starboard',['KeyD']],['Ship','ship','mid','Rudder midships',['KeyX']],
  ['Free camera','free','free-f','Forward',['KeyW']],['Free camera','free','free-b','Back',['KeyS']],['Free camera','free','free-l','Left',['KeyA']],['Free camera','free','free-r','Right',['KeyD']],['Free camera','free','free-u','Up',['KeyE']],['Free camera','free','free-d','Down',['KeyQ']],['Free camera','free','free-fast','Fast (hold)',['ShiftLeft','ShiftRight']],['Free camera','free','free-slow','Slow (hold)',['KeyC','ControlLeft']],['Free camera','free','free-more','Raise the speed',['NumpadAdd','BracketRight']],['Free camera','free','free-less','Lower the speed',['NumpadSubtract','Slash']],
  ['Bridge','walk','walk-f','Walk forward',['KeyW','ArrowUp']],['Bridge','walk','walk-b','Walk back',['KeyS','ArrowDown']],['Bridge','walk','walk-l','Walk left',['KeyA','ArrowLeft']],['Bridge','walk','walk-r','Walk right',['KeyD','ArrowRight']],['Bridge','walk','use','Use what you look at',['KeyF']],
  ['Tactical map','chart','chart-pick','Select, move the map',['Mouse0'],'fixed'],['Tactical map','chart','route','New route, options, put a tool away',['Mouse2'],'mouse'],['Tactical map','add','route-add','Add a waypoint (hold, and route button)',['ShiftLeft','ShiftRight']],['Tactical map','chart','chart-home','Back to ownship',['Mouse1'],'mouse'],['Tactical map','chart','route-go','Continue the route',['Enter','NumpadEnter']],['Tactical map','chart','erase','Remove what is selected',['Delete']]
 ].map(([group,where,id,name,def,kind])=>({group,where,id,name,def,kind:kind||''})),by=Object.fromEntries(LIST.map(a=>[a.id,a])),now={},heard=[],down=new Set();
 for(const a of LIST)now[a.id]=[...a.def];
 // only what the player has changed is kept, so that new defaults of later versions still arrive
 try{const s=JSON.parse(localStorage.getItem('cw-keys')||'{}');for(const k in s)if(by[k]&&by[k].kind!=='fixed'&&Array.isArray(s[k]))now[k]=s[k].filter(c=>c===null||typeof c==='string').slice(0,2)}catch(_){}
 const same=(a,b)=>(a[0]||null)===(b[0]||null)&&(a[1]||null)===(b[1]||null),told=()=>{const s={};for(const a of LIST)if(!same(now[a.id],a.def))s[a.id]=now[a.id];try{localStorage.setItem('cw-keys',JSON.stringify(s))}catch(_){}heard.forEach(f=>f())};
 const code=e=>e.code||(e.button>=0?'Mouse'+e.button:'');
 // the letter that stands on the key, where the browser can say it; else the letter of an American keyboard
 let letters=null;const NAME={Escape:'Esc',Backspace:'Backspace',Tab:'Tab',Space:'Space',Enter:'Enter',NumpadEnter:'Num Enter',Delete:'Del',ShiftLeft:'Shift',ShiftRight:'Right Shift',ControlLeft:'Ctrl',ControlRight:'Right Ctrl',AltLeft:'Alt',AltRight:'Alt Gr',ArrowUp:'↑',ArrowDown:'↓',ArrowLeft:'←',ArrowRight:'→',NumpadAdd:'Num +',NumpadSubtract:'Num −',NumpadMultiply:'Num *',NumpadDivide:'Num /',NumpadDecimal:'Num .',PageUp:'Page Up',PageDown:'Page Down',CapsLock:'Caps Lock',
  Minus:'-',Equal:'=',BracketLeft:'[',BracketRight:']',Backslash:'\\',Semicolon:';',Quote:"'",Comma:',',Period:'.',Slash:'/',Backquote:'`',IntlBackslash:'<',Mouse0:'Left button',Mouse1:'Middle button',Mouse2:'Right button',Mouse3:'Side button 1',Mouse4:'Side button 2',Wheel:'Wheel'};
 const name=c=>{if(!c)return'';const l=letters&&!/^Numpad/.test(c)&&letters.get(c);if(l&&l.trim())return l.toUpperCase();if(NAME[c])return NAME[c];return c.replace(/^Key|^Digit/,'').replace(/^Numpad/,'Num ')};
 if(navigator.keyboard&&navigator.keyboard.getLayoutMap)navigator.keyboard.getLayoutMap().then(m=>{letters=m;heard.forEach(f=>f())}).catch(()=>{});
 const K={LIST,by,name,
  // while a menu or the loading screen is in front, no key reaches the game
  shut:false,
  // does this event mean that? With Ctrl, Alt or the Windows key it belongs to the computer; free: also then
  is(e,id,free){if(K.shut||!free&&(e.ctrlKey||e.altKey||e.metaKey))return false;const c=code(e);return!!c&&now[id].includes(c)},
  // is that key held down? Asked with an event of the mouse or the wheel, which knows best about Shift
  held(id,e){if(K.shut)return false;return now[id].some(c=>c&&(/^Shift/.test(c)&&e?e.shiftKey:down.has(c)))},
  get:id=>now[id],label:id=>name(now[id][0]||now[id][1]),changed:f=>{heard.push(f);f()},
  can(id,c){const k=by[id].kind;if(k==='fixed'||c==='Escape'||/^(Meta|OS|F11|F12|PrintScreen)/.test(c))return false;return k==='mouse'?/^Mouse/.test(c):!/^Mouse[02]$/.test(c)},
  // gives a key to an action. Who had it in the same place loses it; the answer names them
  set(id,slot,c){const lost=[];if(c)for(const a of LIST){if(a.kind==='fixed'&&a.id!=='chart-pick')continue;const w=by[id].where;if(!(a.id===id||a.where===w||a.where==='any'||w==='any'))continue;now[a.id].forEach((k,i)=>{if(k===c&&!(a.id===id&&i===slot)&&a.kind!=='fixed'){now[a.id][i]=null;if(a.id!==id)lost.push(a)}})}
   while(now[id].length<2)now[id].push(null);now[id][slot]=c||null;told();return lost},
  plain(){for(const a of LIST)now[a.id]=[...a.def];told()}};
 addEventListener('keydown',e=>down.add(e.code),true);addEventListener('keyup',e=>down.delete(e.code),true);addEventListener('blur',()=>down.clear());
 // a middle or side button that has been given to something works like a key; the browser must not scroll or leave the page with it
 const key=(e,type)=>{const c='Mouse'+e.button;if(!e.isTrusted||e.button===0||K.shut||!LIST.some(a=>a.kind===''&&now[a.id].includes(c)))return;e.preventDefault();(document.activeElement||document.body).dispatchEvent(new KeyboardEvent(type,{code:c,key:c,bubbles:true,cancelable:true}))};
 addEventListener('mousedown',e=>key(e,'keydown'),true);addEventListener('mouseup',e=>{key(e,'keyup');if(e.button>2)e.preventDefault()},true);
 return K})();
