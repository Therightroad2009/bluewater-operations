// Beside the ship it slides along her plating instead of passing through (ship/solid.js).
// Free camera (key 2, key 1 goes back to the ship camera; 3 is the walk on the bridge, walkcam.js): an inspection tool with its own position. It never touches the ship, the simulation or the normal camera.
window.FREECAM=function(o){const{cam,canvas}=o,clamp=(v,l,h)=>Math.max(l,Math.min(h,v)),el=document.createElement('div');el.className='box';el.id='fc';el.hidden=true;
 document.head.insertAdjacentHTML('beforeend','<style>#fc{left:202px;right:calc(20px + var(--inset));width:fit-content;margin:0 auto;flex-wrap:wrap;row-gap:3px;top:10px;z-index:9;display:flex;gap:14px;align-items:center;white-space:nowrap;font-size:12px;padding:7px 12px}#fc[hidden]{display:none}#fc button{padding:4px 8px}#fc span{display:inline-block}#fckeys{opacity:.75}@media(max-width:1250px){#fckeys{display:none!important}}</style>');
 el.innerHTML='<b>FREE CAMERA</b><span id="fcinfo" style="min-width:330px"></span><button data-go="ship">Ship</button><button data-go="sa">San Andrés</button><button data-go="pr">Providencia</button><span id="fckeys">WASD move · Q/E down/up · drag or click to look · +/− speed · Shift fast · C or Ctrl slow · 1 ship camera</span>';document.body.appendChild(el);
 const K={},p=[0,0,0],v=[0,0,0];const L=[0,0,0],M=[0,0,0],w=new THREE.Vector3();let side=false;let on=false,yaw=0,pitch=0,speed=20,slow=false,ctrlOnly=false,drag=null,shown=0;
 const typing=e=>e.target.matches&&e.target.matches('input,select,textarea'),MOVE=['KeyW','KeyA','KeyS','KeyD','KeyQ','KeyE','ShiftLeft','ShiftRight','KeyC'];
 const F={get on(){return on},get pos(){return p},get speed(){return speed},get slow(){return slow},get yaw(){return yaw},get pitch(){return pitch},
  enter(){if(on)return;const d=cam.getWorldDirection(new THREE.Vector3());p[0]=cam.position.x;p[1]=cam.position.y;p[2]=cam.position.z;yaw=Math.atan2(d.x,-d.z);pitch=Math.asin(clamp(d.y,-1,1));v.fill(0);slow=side=false;on=true;el.hidden=false;o.onchange&&o.onchange(true)},
  exit(){if(!on)return;on=false;el.hidden=true;for(const k in K)K[k]=false;drag=null;if(document.pointerLockElement)document.exitPointerLock();o.onchange&&o.onchange(false)},
  toggle(){on?F.exit():F.enter()},
  goto(x,y,z,yw,pt){p[0]=x;p[1]=y;p[2]=z;yaw=yw;pitch=pt;v.fill(0);side=false},
  look(dx,dy){yaw+=dx*.0028;pitch=clamp(pitch-dy*.0028,-1.553,1.553)},
  // real time, so it moves the same under time compression
  update(dt,floor){if(!on)return;const f=(K.KeyW?1:0)-(K.KeyS?1:0),r=(K.KeyD?1:0)-(K.KeyA?1:0),u=(K.KeyE?1:0)-(K.KeyQ?1:0),n=Math.hypot(f,r,u)||1,s=speed*(K.ShiftLeft||K.ShiftRight?5:1)*(slow||K.KeyC||K.ctrl?.15:1)/n,k=1-Math.exp(-dt*9),sy=Math.sin(yaw),cy=Math.cos(yaw);
   const g=[(sy*f+cy*r)*s,u*s,(-cy*f+sy*r)*s];for(let i=0;i<3;i++){v[i]+=(g[i]-v[i])*k;p[i]+=v[i]*dt}p[1]=Math.min(p[1],20000);
   if(floor!==undefined){const b=floor(p[0],p[2]);if(b!==null&&p[1]<b+.6){p[1]=b+.6;v[1]=Math.max(0,v[1])}}
   // the way since the last picture as seen from the ship, so that she cannot run over the camera either
   if(o.hull&&window.SHIPSOLID){o.hull.updateWorldMatrix(true,false);o.hull.worldToLocal(w.fromArray(p)).toArray(M);if(!side){L[0]=M[0];L[1]=M[1];L[2]=M[2];side=true}if(SHIPSOLID.move(L,M))o.hull.localToWorld(w.fromArray(M)).toArray(p);L[0]=M[0];L[1]=M[1];L[2]=M[2]}},
  place(){const c=Math.cos(pitch);cam.position.set(p[0],p[1],p[2]);cam.lookAt(p[0]+Math.sin(yaw)*c,p[1]+Math.sin(pitch),p[2]-Math.cos(yaw)*c)},
  hud(now,text){if(on&&now-shown>120){shown=now;document.getElementById('fcinfo').textContent=(speed<10?speed.toFixed(1):Math.round(speed))+' m/s'+(slow||K.KeyC||K.ctrl?' slow':'')+' · '+text()}}};
 // capture phase: while the free camera is on, its keys never reach the ship's controls
 addEventListener('keydown',e=>{if(typing(e))return;if(/^(Digit|Numpad)[12]$/.test(e.code)&&!e.ctrlKey&&!e.altKey&&!e.metaKey){if(!e.repeat)e.code.endsWith('1')?F.exit():F.enter();e.preventDefault();e.stopImmediatePropagation();return}
  if(!on)return;if(e.key==='Control'){if(!e.repeat){K.ctrl=true;ctrlOnly=true}e.stopImmediatePropagation();return}ctrlOnly=false;
  if(['Equal','NumpadAdd','BracketRight'].includes(e.code)||e.key==='+')speed=Math.min(4000,speed*1.4);else if(['Minus','NumpadSubtract','Slash'].includes(e.code)||e.key==='-')speed=Math.max(.3,speed/1.4);
  else if(MOVE.includes(e.code))K[e.code]=true;else if(!'xX'.includes(e.key))return;e.preventDefault();e.stopImmediatePropagation()},true);
 addEventListener('keyup',e=>{if(e.key==='Control'){if(on&&ctrlOnly)slow=!slow;K.ctrl=ctrlOnly=false}K[e.code]=false},true);
 addEventListener('blur',()=>{for(const k in K)K[k]=false});
 // Ctrl+W closes a browser tab and a page cannot stop that; this makes the browser ask first
 addEventListener('beforeunload',e=>{if(on&&K.ctrl){e.preventDefault();e.returnValue=''}});
 canvas.addEventListener('pointerdown',e=>{if(!on)return;e.stopImmediatePropagation();drag={x:e.clientX,y:e.clientY,m:0};try{canvas.setPointerCapture(e.pointerId)}catch(_){}},true);
 canvas.addEventListener('pointermove',e=>{if(!on)return;e.stopImmediatePropagation();if(document.pointerLockElement===canvas){F.look(e.movementX,e.movementY);return}if(!drag)return;const dx=e.clientX-drag.x,dy=e.clientY-drag.y;drag.m+=Math.abs(dx)+Math.abs(dy);drag.x=e.clientX;drag.y=e.clientY;F.look(dx,dy)},true);
 canvas.addEventListener('pointerup',e=>{if(!on)return;e.stopImmediatePropagation();const d=drag;drag=null;if(d&&d.m<4&&!NAV.open){if(o.pick(e))return;if(document.pointerLockElement)document.exitPointerLock();else if(canvas.requestPointerLock)try{const q=canvas.requestPointerLock();q&&q.catch&&q.catch(()=>{})}catch(_){}}},true);
 canvas.addEventListener('wheel',e=>{if(!on)return;e.stopImmediatePropagation();speed=clamp(speed*(e.deltaY<0?1.2:1/1.2),.3,4000)},{capture:true,passive:true});
 el.querySelectorAll('[data-go]').forEach(b=>b.onclick=()=>{o.goto(b.dataset.go,F);b.blur()});
 return F};
