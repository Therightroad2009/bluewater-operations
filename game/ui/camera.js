// Viewpoints share the simulation state. Future 3D stations register here with their own place().
// The ship camera always looks at the centre of the ship. Zooming only changes the distance, never the point it looks at.
window.CAM=(()=>{const HOME=[0,8,0],NEAR=62,FAR=900; // m from the centre of the ship; its bow is 54 m from there
 let free=false;let az=.6,el=.22,range=260,a=az,e=el,r=range,hdg=null,ty=8,pts=new Map(),root=null;
 const clamp=(v,l,h)=>Math.max(l,Math.min(h,v)),T=new THREE.Vector3(),v1=new THREE.Vector3(),v2=new THREE.Vector3();
 const close=x=>{const t=clamp((130-x)/80,0,1);return t*t*(3-2*t)},low=()=>-.35-.95*close(range);

 // THE LENS of the ship camera and the free camera: Shift and wheel. Height of the picture in degrees, from a long lens to a wide one; it stays when the camera changes.
 // The walk on the bridge has its own eyes (walkcam.js). The cone on the chart follows by itself, because it reads the camera.
 const REF=55,TIGHT=15,WIDE=80,push=v=>{const y=(v.deltaY||v.deltaX)*(v.deltaMode===1?33:v.deltaMode===2?400:1);return clamp(y,-170,170)}; // with Shift, Windows reports the wheel sideways
 let FOV=REF,want=FOV;const lens={get want(){return want},turn:1,
  // the usual view, chosen in the settings
  set usual(v){FOV=want=v},
  wheel(v){want=clamp(want*Math.exp(push(v)*.0008),TIGHT,WIDE);if(Math.abs(want/FOV-1)<.03)want=FOV}, // catches gently at the usual view
  step(cam,dt){lens.turn=Math.tan(cam.fov*Math.PI/360)/Math.tan(REF*Math.PI/360);if(cam.fov===want)return;const f=cam.fov+(want-cam.fov)*(1-Math.exp(-dt*11));cam.fov=Math.abs(f-want)<.01?want:f;cam.updateProjectionMatrix()}};

 // speed: how far the mouse turns a view, 1 = as built; .75 is the default. The free camera and the walk on the bridge use it too
 const api={lens,speed:.75,
  // gives the mouse back; the pause menu opens by itself only when it was not the game that did it
  unlock(){free=true;document.exitPointerLock()},unlocking:()=>free,
  // looking around without holding a button: the raw way of the mouse where the browser can give it, because its other numbers jump when the mouse is fast
  lock(cv){free=false;if(!cv.requestPointerLock)return;const again=()=>{try{const q=cv.requestPointerLock();q&&q.catch&&q.catch(()=>{})}catch(_){}};try{const q=cv.requestPointerLock({unadjustedMovement:true});q&&q.catch&&q.catch(e=>{if(e&&e.name==='NotSupportedError')again()})}catch(_){again()}},
  get ty(){return ty},target:T,view:'external',get range(){return r},
  ship(o){root=o},
  orbit(dx,dy){const s=(1-.45*close(range))*api.speed;az-=dx*.005*s;el=clamp(el+dy*.004*s,low(),1.4)},
  zoom(k){range=clamp(range*k,NEAR,FAR);el=Math.max(el,low())},
  views:{external(cam,s,heave,dt){const k=1-Math.exp(-dt*5),turn=1-Math.exp(-dt*35),w=close(r),H=s.hdg*Math.PI/180;
    // close up, the camera belongs to the ship: it turns, heaves and rolls along with the part it looks at
    if(hdg!==null){const d=Math.atan2(Math.sin(H-hdg),Math.cos(H-hdg))*w;az-=d;a-=d}hdg=H;
    // The view stays right behind the mouse (about 0.03 s, only against steps between two pictures) and turns the same way and as far as the mouse went.
    // Never the shorter way round: after a fast sweep of more than half a turn that would send the camera backwards
    a+=(az-a)*turn;e+=(el-e)*turn;r+=(range-r)*k;ty+=(8+heave*.35-ty)*(1-Math.exp(-dt*.8));
    T.set(s.x,ty,s.z);
    if(root){root.updateWorldMatrix(true,false);if(w>0)T.lerp(root.localToWorld(v1.set(...HOME)),w)}
    const d=v2.set(Math.sin(a)*Math.cos(e),Math.sin(e),Math.cos(a)*Math.cos(e));
    cam.position.copy(T).addScaledVector(d,r)}},
  place(cam,s,heave,dt){api.views[api.view](cam,s,heave,dt)},
  bind(cv){
   // Only two fingers on a touch screen zoom. A mouse or pen always turns the camera, and a release that never arrived cannot leave a finger behind.
   const drop=v=>pts.delete(v.pointerId);
   cv.onpointerdown=v=>{if(v.pointerType!=='touch'&&!KEYS.is(v,'look',true))return;if(v.pointerType!=='touch'||v.isPrimary)pts.clear();pts.set(v.pointerId,[v.clientX,v.clientY]);try{cv.setPointerCapture(v.pointerId)}catch(_){}};
   cv.onpointerup=cv.onpointercancel=cv.onlostpointercapture=drop;addEventListener('pointerup',drop);addEventListener('pointercancel',drop);addEventListener('blur',()=>pts.clear());
   cv.onpointermove=v=>{const p=pts.get(v.pointerId);if(!p)return;if(!v.buttons)return drop(v);
    const o=v.pointerType==='touch'&&[...pts.values()].find(q=>q!==p),n=[v.clientX,v.clientY];
    if(o){const d=q=>Math.hypot(q[0]-o[0],q[1]-o[1]);api.zoom(d(p)/(d(n)||1))}else api.orbit(n[0]-p[0],n[1]-p[1]);p[0]=n[0];p[1]=n[1]};
   // a notch of the wheel is about 15%; a touchpad sends many small steps
   cv.addEventListener('wheel',v=>{if(KEYS.held('lens',v)){lens.wheel(v);return}const y=v.deltaY*(v.deltaMode===1?33:v.deltaMode===2?400:1);api.zoom(Math.exp(clamp(y*.0015,-.25,.25)))},{passive:true})}};
 return api})();
