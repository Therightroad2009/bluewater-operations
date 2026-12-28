// WHERE THE LISTENER IS, and what the ship does to the sound on its way there. All smooth: no place has a step in it.
//   distance and air        weaker and duller with the way, against the wind more so
//   the hull in between     sound from the far side has to bend around the edge of the deck. The detour in metres decides how much is lost (Maekawa's rule for
//                           barriers), high notes first. Standing on deck away from the rail gives the same: the hiss at the waterline is hidden, the deep wash is not
//   closed rooms            walls and windows let little through and nothing bright; heavy blows come through the steel instead
// The way under water is apart from this, in water.js: there the sea has its own sounds.
window.WATEREAR=function({cam,hullRoot,ship}){const cl=(v,l=0,h=1)=>Math.max(l,Math.min(h,v)),mix=(a,b,t)=>a+(b-a)*t,ss=(a,b,v)=>{v=cl((v-a)/(b-a));return v*v*(3-2*v)};
 const L=new THREE.Vector3(),W=new THREE.Vector3(),R=new THREE.Vector3(),F=new THREE.Vector3(),out={g:0,lp:0,pan:0,d:0};let wx=0,wz=0,in_=0,room=null;
 // how far inside a room, m; below zero outside
 const depth=b=>{const[x0,x1,y0,y1,za,zf]=b,x=L.x,zw=x>x1-2.2?mix(za,zf,cl((x-x1+2.2)/2.2)):za;return Math.min(x-x0,x1-x,L.y-y0,y1-L.y,zw-Math.abs(L.z))};
 const ear={at:L,get inside(){return in_},get room(){return room},
  begin(windX,windZ){L.copy(cam.position);hullRoot.worldToLocal(L);R.setFromMatrixColumn(cam.matrixWorld,0);cam.getWorldDirection(F);const v=Math.hypot(windX,windZ)||1,s=Math.min(1,v/15);wx=windX/v*s;wz=windZ/v*s;
   in_=0;room=null;for(const r of ship.rooms){const k=ss(-.3,.35,depth(r.box));if(k>in_){in_=k;room=r}}},
  // metres of detour around the edge of the deck for a source at the waterline, 0 when it lies in plain sight
  detour(x,z){const s=z<0?-1:1,w=Math.abs(z),l=L.z*s,h=Math.max(.05,L.y),e=Math.max(w,ship.wide),D=ship.deck,ax=L.x-x;if(w<.5||l>=e&&l>w)return 0;
   // ahead of the stem or behind the stern there is less and less ship in between
   const past=Math.max(L.x-.48*ship.L,-.5*ship.L-L.x)/(.06*ship.L+2*Math.max(0,-l)),k=1-cl(past);if(!k)return 0;
   // over the near edge, and over the far one too when the listener is low on the other side
   let q=Math.hypot(e-w,D);const straight=Math.hypot(w-l,h);if(l<-e&&h<D)q+=2*e+Math.hypot(-e-l,D-h);else if(h<D&&Math.abs(l)<e)q+=D-h+(e-Math.abs(l))*.5;else q+=Math.hypot(e-l,h-D);
   return k*Math.max(0,Math.hypot(q,ax)-Math.hypot(straight,ax))},
  // x, y, z in ship axes. ref: distance up to which it is at full strength, roll: how fast it falls after that
  hear(x,y,z,ref,roll){const p=hullRoot.localToWorld(W.set(x,y,z)),c=cam.position,dx=p.x-c.x,dy=p.y-c.y,dz=p.z-c.z,d=Math.hypot(dx,dy,dz),n=1/(d||1);let g=ref/(ref+roll*Math.max(0,d-ref*.5)),lp=2.4e6/(d+110);
   const back=Math.max(0,-(dx*F.x+dy*F.y+dz*F.z)*n)*d/(d+ref);lp*=1-.35*back;g*=1-.1*back;
   {const a=(dx*wx+dz*wz)*n*cl(d/250);if(a>0){lp*=1-.45*a;g*=1-.25*a}} // the wind blows from here to there
   const o=ear.detour(x,z);if(o>0){g*=Math.pow(10,-Math.min(11,6*Math.log10(1+17*o))/20);lp=Math.min(lp,850+190/(o+.012))}
   if(in_>0){g*=mix(1,room.air,in_);lp=Math.exp(mix(Math.log(lp),Math.log(Math.min(lp,room.dull)),in_))}
   out.g=g;out.lp=cl(lp,60,16000);out.d=d;out.pan=cl((dx*R.x+dy*R.y+dz*R.z)/Math.hypot(d,ref*.4)*.85*(1-.7*in_),-1,1);return out},
  // a blow felt through the steel: no direction, no bright part; weaker with the length of steel in between
  steel(x){const d=Math.abs(L.x-x);out.g=in_*(room?room.steel:0)/(1+d/60);out.lp=170;out.d=d*.07;out.pan=0;return out},
  world:(x,y,z)=>hullRoot.localToWorld(W.set(x,y,z)),right:R};
 return ear};
