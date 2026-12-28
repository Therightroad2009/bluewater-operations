// WALK ON THE BRIDGE (key 3; 1 ship camera, 2 free camera). A person of 1.80 m who walks: no running, crouching or jumping. W A S D or the arrow keys walk, the mouse looks:
// drag, or click once to look without holding (Escape or another click ends it). While this is on, the ship's controls do not get these keys, except on the large chart.
// THE PERSON STANDS ON THE DECK, THE HEAD STAYS UPRIGHT. In a roll the body leans against it, a moment late and not completely, as people do; so the room tilts around the view
// and the horizon tilts less than the room. EST, from general walking figures: 1.79 m/s ahead (a fast walk, Alcon's wish), less sideways and backwards, a step of about 0.7 m, eyes 1.68 m above the floor.
// STEPS: the head sinks a little with each step and swings to the side of the standing foot, less when slow; footsteps are heard. The view itself hardly turns with the steps.
// The deck pulls at the walker: uphill is slower, and when the deck starts to tip the head swings a few centimetres to the low side before the body has caught it (swayF, swayS).
// The head never comes nearer than HEAD to a wall or a piece of furniture, however far it leans.
// WAY: a circle of 0.28 m that slides along walls and furniture (walk in content/vessels/<ship>/bridge.js, made by tools/bridge-room/room.js).
// MOTION BLUR only from turning the head, as long as the eye would need (SHUTTER), in render/look.js. None from the motion of the ship and none while looking still.
// BINOCULARS (key B, again to put them down): seven times nearer, one round field with a soft edge as both eyes see it together. The hands keep them on the horizon,
// so most of the roll and pitch is taken out and a small tremble stays; the mouse turns the view as much slower as it is nearer, and the walk is slow.
window.WALKCAM=function({outside,cam,canvas,hullRoot,walk,look,free,step}){const V3=THREE.Vector3,cl=(v,a,b)=>Math.max(a,Math.min(b,v)),EYE=1.68,SHUTTER=1/80,FOV=60,AHEAD=1.79,SIDE=1.31,BACK=1.10,GLASS=7,HEAD=.24;
 const K={},pos=[15.35,.0],vel=[0,0],up=new V3(0,1,0),lean=new V3(0,1,0),t=new V3(),X=new V3(),Y=new V3(),Z=new V3(),eye=new V3(),q=new THREE.Quaternion(),qi=new THREE.Quaternion(),m=new THREE.Matrix4(),w=[0,0];
 const mask=document.createElement('div'),q2=new THREE.Quaternion(),e2=new THREE.Euler(0,0,0,'YXZ');mask.id='bino';document.body.appendChild(mask);document.head.insertAdjacentHTML('beforeend','<style>#bino{position:fixed;inset:0;z-index:1;pointer-events:none;opacity:0;visibility:hidden;background:radial-gradient(circle at 50% 50%,transparent 0 44vh,rgba(1,2,3,.55) 46vh,rgba(1,2,3,.96) 48.5vh,#010203 50vh)}</style>');
 let near=false,nr=0,shown=-1,hand=0;
 let on=false,yaw=0,pitch=-.06,phase=0,drag=null,was=null,fovWas=55,turnY=0,turnP=0,bob=0,vy=0,sink=0,sv=0,ux=0,uz=0;const sw=[0,0,0,0],hp=[0,0];
 const typing=e=>e.target.matches&&e.target.matches('input,select,textarea'),MOVE={KeyW:'f',ArrowUp:'f',KeyS:'b',ArrowDown:'b',KeyA:'l',ArrowLeft:'l',KeyD:'r',ArrowRight:'r'};
 const release=()=>{for(const k in K)K[k]=false;drag=null};
 // out of walls (outline of the room, counted against its middle) and out of furniture; what is left of the way runs along them
 const free_=(p,R=.28)=>{for(let n=0;n<4;n++){for(let i=0,L=walk.room;i<L.length;i++){const a=L[i],b=L[(i+1)%L.length];let nx=b[1]-a[1],nz=a[0]-b[0];const l=Math.hypot(nx,nz);nx/=l;nz/=l;if((14.5-a[0])*nx+(0-a[1])*nz<0){nx=-nx;nz=-nz}const d=(p[0]-a[0])*nx+(p[1]-a[1])*nz;if(d<R){p[0]+=nx*(R-d);p[1]+=nz*(R-d)}}
   for(const[x0,x1,z0,z1]of walk.blocks){const cx=cl(p[0],x0,x1),cz=cl(p[1],z0,z1),dx=p[0]-cx,dz=p[1]-cz,d=Math.hypot(dx,dz);if(d>=R)continue;if(d>1e-6){p[0]=cx+dx/d*R;p[1]=cz+dz/d*R}else{const o=[p[0]-x0,x1-p[0],p[1]-z0,z1-p[1]],i=o.indexOf(Math.min(...o));if(i<2)p[0]=i?x1+R:x0-R;else p[1]=i>2?z1+R:z0-R}}}return p};
 // how near the picture is, and the dark round it
 const lens=()=>{const k=nr*nr*(3-2*nr),o=NAV.open?0:cl((k-.15)/.6,0,1);if(o!==shown){shown=o;mask.style.opacity=o;mask.style.visibility=o>0?'visible':'hidden'}if(!on)return;const f=2*Math.atan(Math.tan(FOV*Math.PI/360)*Math.pow(GLASS,-k))*180/Math.PI;if(Math.abs(cam.fov-f)>1e-4){cam.fov=f;cam.updateProjectionMatrix()}};
 const W={get on(){return on},get near(){return near},get pos(){return pos},get yaw(){return yaw},get pitch(){return pitch},get speed(){return Math.hypot(...vel)},
  enter(){if(on)return;free.exit();on=true;fovWas=cam.fov;cam.fov=FOV;cam.updateProjectionMatrix();vel.fill(0);lean.set(0,0,0);was=null;vy=sink=sv=0;sw.fill(0);hullRoot.getWorldQuaternion(q);up.set(0,1,0).applyQuaternion(qi.copy(q).invert());ux=up.x;uz=up.z;turnY=yaw;turnP=pitch;W.changed&&W.changed(true)},
  exit(){if(!on)return;on=false;release();near=false;nr=0;lens();if(document.pointerLockElement)document.exitPointerLock();cam.fov=fovWas;cam.updateProjectionMatrix();look.blur(null);outside();W.changed&&W.changed(false)},
  look(dx,dy){const s=.0024*Math.tan(cam.fov*Math.PI/360)/Math.tan(FOV*Math.PI/360);yaw+=dx*s;pitch=cl(pitch-dy*s,-1.45,1.4)},
  goto(x,z,y,p){pos[0]=x;pos[1]=z;yaw=turnY=y;pitch=turnP=p;vel.fill(0);free_(pos)},
  // dt: real time, so walking stays the same under time compression. The ship must be in its place for this picture
  update(dt){if(!on)return;nr=cl(nr+(near?dt:-dt)/.38,0,1);hand+=dt;lens();hullRoot.updateWorldMatrix(true,false);hullRoot.getWorldQuaternion(q);qi.copy(q).invert();
   up.set(0,1,0).applyQuaternion(qi);t.set(0,1,0).lerp(up,.54).normalize();if(lean.lengthSq()<.1)lean.copy(t);else lean.lerp(t,1-Math.exp(-dt/.38)).normalize(); // the body follows the roll more than a third of a second late
   // speed of the tipping deck pushes the head towards the low side; the body swings it back
   if(dt>0){const vx=cl((up.x-ux)/dt,-.4,.4),vz=cl((up.z-uz)/dt,-.4,.4);ux=up.x;uz=up.z;for(let n=Math.max(1,Math.ceil(dt/.02)),h=dt/n;n-->0;){sw[2]+=(-vx*5.5-sw[0]*22-sw[2]*6.5)*h;sw[3]+=(-vz*5.5-sw[1]*22-sw[3]*6.5)*h;sw[0]=cl(sw[0]+sw[2]*h,-.07,.07);sw[1]=cl(sw[1]+sw[3]*h,-.07,.07)}}
   // walking: legs need a moment to start and to stop; uphill is slower
   const f=(K.f?1:0)-(K.b?1:0),r=(K.r?1:0)-(K.l?1:0),n=Math.hypot(f,r)||1,s=Math.sin(yaw),c=Math.cos(yaw);w[0]=(c*f/n*(f<0?BACK:AHEAD)-s*r/n*SIDE);w[1]=(s*f/n*(f<0?BACK:AHEAD)+c*r/n*SIDE);
   {const v=Math.hypot(...w);if(v>0){const rise=-(w[0]*up.x+w[1]*up.z)/v,k=cl(1-2*rise,.5,1.15)*(1-.6*nr);w[0]*=k;w[1]*=k}const k=1-Math.exp(-dt/(v>0?.19:.13));for(let i=0;i<2;i++)vel[i]+=(w[i]-vel[i])*k}
   const a=pos[0],b=pos[1];pos[0]+=vel[0]*dt;pos[1]+=vel[1]*dt;free_(pos);const dx=pos[0]-a,dz=pos[1]-b,go=Math.hypot(dx,dz);
   if(dt>0){const v=go/dt,h=Math.hypot(...vel);if(v<h*.98){vel[0]=dx/dt;vel[1]=dz/dt}bob+=(Math.min(1,v/AHEAD)-bob)*(1-Math.exp(-dt/.16));const old=phase;phase+=go/(.44+.2*v);if(Math.floor(phase)!==Math.floor(old)&&v>.15)step(Math.min(1,v/AHEAD),Math.floor(phase)&1);if(v<.05&&bob<.05)phase+=(Math.round(phase)-phase)*Math.min(1,dt*3)}},
  place(dt){const s2=2*Math.PI*phase,down=-.017*bob*Math.cos(s2),side=.012*bob*Math.sin(s2/2);
   // the knees take up part of the heave of the bridge: the head sinks a little when the deck comes up
   eye.set(pos[0],walk.floor+.009,pos[1]);hullRoot.localToWorld(t.copy(eye));if(was&&dt>0){const v=(t.y-was)/dt,g=cl((v-vy)/dt,-4,4);vy+=(v-vy)*Math.min(1,dt*12);sv+=(-g*.0055-sink*60-sv*13)*dt;sink=cl(sink+sv*dt,-.045,.045)}was=t.y;
   const cy=Math.cos(yaw),sy=Math.sin(yaw);eye.addScaledVector(lean,EYE+down+sink);eye.x+=sw[0]-sy*side;eye.z+=sw[1]+cy*side;hp[0]=eye.x;hp[1]=eye.z;free_(hp,HEAD);eye.x=hp[0];eye.z=hp[1];cam.position.copy(hullRoot.localToWorld(eye));
   // head: upright along the leaning body, turned by yaw, then nodding
   Y.copy(lean);X.set(-sy,0,cy);Z.crossVectors(X,Y).normalize();X.crossVectors(Y,Z).normalize();const nod=pitch-.0016*bob*Math.cos(s2+.6),tilt=.0022*bob*Math.sin(s2/2);
   m.makeBasis(X,Y,Z);cam.quaternion.setFromRotationMatrix(m).premultiply(q);cam.rotateX(nod);cam.rotateZ(tilt);
   if(nr>0){t.set(cy,0,sy).applyQuaternion(q);const g=hand,s=.0011*(1+1.6*bob);e2.set(pitch+s*(Math.sin(g*1.7)+.55*Math.sin(g*4.3+1)+.2*Math.sin(g*11.9)),Math.atan2(-t.x,-t.z)+s*(Math.sin(g*1.3+2)+.5*Math.sin(g*3.7)+.2*Math.sin(g*10.3+4)),0);cam.quaternion.slerp(q2.setFromEuler(e2),.92*nr)}
   if(dt>0){const k=SHUTTER/dt,a=(yaw-turnY)*k,b=(pitch-turnP)*k;look.blur(Math.abs(a)+Math.abs(b)>.0015?{x:-b,y:a*Math.cos(pitch),z:-a*Math.sin(pitch)}:null,cam)}turnY=yaw;turnP=pitch}};
 addEventListener('keydown',e=>{if(typing(e)||e.ctrlKey||e.altKey||e.metaKey)return;if(/^(Digit|Numpad)[123]$/.test(e.code)){if(e.repeat){e.preventDefault();e.stopImmediatePropagation();return}if(!e.code.endsWith('3')){W.exit();return}W.enter();e.preventDefault();e.stopImmediatePropagation();return}
  if(!on||NAV.open)return;if(e.code==='KeyB'){if(!e.repeat)near=!near;e.preventDefault();e.stopImmediatePropagation();return}if(!MOVE[e.code])return;K[MOVE[e.code]]=true;e.preventDefault();e.stopImmediatePropagation()},true);
 addEventListener('keyup',e=>{if(MOVE[e.code])K[MOVE[e.code]]=false},true);addEventListener('blur',release);
 const mouse=(n,f,o)=>canvas.addEventListener(n,e=>{if(!on)return;e.stopImmediatePropagation();f(e)},o||true);
 mouse('pointerdown',e=>{if(e.button)return;drag={x:e.clientX,y:e.clientY,m:0};try{canvas.setPointerCapture(e.pointerId)}catch(_){}});
 mouse('pointermove',e=>{if(document.pointerLockElement===canvas){W.look(e.movementX,e.movementY);return}if(!drag)return;const dx=e.clientX-drag.x,dy=e.clientY-drag.y;drag.m+=Math.abs(dx)+Math.abs(dy);drag.x=e.clientX;drag.y=e.clientY;W.look(dx,dy)});
 mouse('pointerup',()=>{const d=drag;drag=null;if(!d||d.m>=4)return;if(document.pointerLockElement)document.exitPointerLock();else if(canvas.requestPointerLock)try{const p=canvas.requestPointerLock();p&&p.catch&&p.catch(()=>{})}catch(_){}});
 mouse('pointercancel',()=>{drag=null});mouse('wheel',()=>{},{capture:true,passive:true});return W};
