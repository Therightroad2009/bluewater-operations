// Naval dynamics, no rendering. x east, z south (m), psi heading clockwise from grid north (rad).
// Everything runs on SIMULATION time in fixed steps: manoeuvring (surge, sway, yaw) 1/20 s, seakeeping (heave, pitch, roll) 1/60 s.
// All coefficients below are ESTIMATES, not builder's or towing-tank data.
(function(root){
const P={L:107.11,m:2.8e6,addSurge:.05,addSway:.8,Iz:2.8e9,maxMs:14.4,Rhull:1.0e6,thrust:1.1e6,astern:.6,shaftLag:11,dragLow:3e4,rudMax:35,rudRate:5,rudArea:12,rudArm:48,rudDepth:4,straighten:.5,asternRud:.5,turnGrowth:0,yawDamp:1,turnRadius:250,turnLoss:6,Ix:1.1e8,Iy:4e9,GM:1.4,heelArm:4};
const DEF={...P};
function create(cfg){const P={...DEF,...cfg.physics},env=cfg.speedEnvelope;const s={x:0,z:0,psi:0,u:0,v:0,r:0,delta:0,T:0,uw:0,vw:0,rw:0,limit:28,bow:0,ve:0,vn:0,h:0,dh:0,pitch:0,dp:0,roll:0,dr:0,wy:0,Y:0,yw:0,shaft:0,pitchP:0,dd:0,push:0,drag:0,grip:1,log:0,vt:0,vd:0,ce:0,cn:0,wx:0,en:0,hy:0,trim:0};
 // SHAFT OBSERVER: shaft speed (turns per second) and blade pitch (pitch/diameter) that would produce the thrust already calculated above.
 // Nothing here feeds back into the motion. Twin controllable-pitch propellers: the shafts always turn the same way and astern thrust comes
 // from turning the blades. EST: thrust coefficient = .48 * pitch - .42 * advance ratio, 5 % wake, design pitch 1.3, astern pitch -.85.
 const PR={D:3.55,a:.48,b:.42,design:1.3,back:-.85,wake:.95},rD4=1025*PR.D**4;
 const spin=(T,u,p)=>{const A=PR.a*p,B=PR.b*u*PR.wake/PR.D;return Math.max(0,(B+Math.sqrt(Math.max(0,B*B+4*A*Math.max(T,0)/rD4)))/(2*A))};
 const shaft=(dt,vt)=>{const T=s.T/2,ahead=vt>0,stop=vt===0,to=stop?0:ahead?spin(T,s.u,PR.design):spin(-T,-s.u,-PR.back);
  // engines, gears and water inertia: seconds, not an instant; without drive the shafts coast down and are held
  s.shaft+=(to-s.shaft)*Math.min(1,dt/(stop?12:3));if(stop&&s.shaft<.02)s.shaft=0;
  // at the actual shaft speed, the pitch that gives the thrust; near standstill the order alone sets it
  const n=s.shaft,k=clamp((n-.25)/.35,0,1),set=stop?0:ahead?PR.design:PR.back,fit=clamp((T/(rD4*Math.max(n*n,.01))+PR.b*s.u*PR.wake/(PR.D*Math.max(n,.1)))/PR.a,PR.back,PR.design*1.08),aim=set+((stop?0:fit)-set)*k;
  s.pitchP+=clamp((aim-s.pitchP)*Math.min(1,2*dt),-.16*dt,.16*dt)};
 // Steering: rudder lift against yaw inertia and hull resistance. Hull resistance is solved once so that full rudder
 // still gives the configured turning radius; the time the ship needs to respond then follows from the forces.
 // The circle widens with speed: R = turnRadius * (1 + turnGrowth * (speed / maxMs)^2).
 const lift=(V2,a)=>.5*1025*P.rudArea*V2*2*Math.sin(a)*Math.cos(a),full=P.rudMax*Math.PI/180,nLin=P.Iz/P.L*P.yawDamp;let nQuad=0,slip=0,heelArm=0;
 const hull=ua=>{const r1=1/(P.turnRadius*(1+P.turnGrowth*(ua/P.maxMs)**2)),F1=lift(1,full-P.straighten*(P.rudArm+.35*P.L)*r1);
  nQuad=Math.max(0,(F1*P.rudArm-nLin*r1)/(r1*r1));slip=.35-F1/(P.m*(1+P.addSway))*.5/r1;heelArm=P.heelArm+F1*P.rudDepth/(P.m*r1)};hull(0);
 // WIND. Force and turning moment on everything above the water, after W. Blendermann (1994), "Parameter identification of wind loads on ships".
 // ax, ay: movement of the air past the ship, forwards and to starboard (m/s). A = cfg.wind: areas and their centre from the drawn ship, coefficients of the ship type.
 // e: angle of the wind off the bow, 0 ahead, 180 astern. The wind attacks forward of the middle when it comes from forward, and aft when from aft.
 const A=cfg.wind,air=(ax,ay)=>{const V2=ax*ax+ay*ay;if(!A||V2<1e-6)return[0,0,0];const V=Math.sqrt(V2),e=Math.acos(clamp(-ax/V,-1,1)),se=Math.abs(ay)/V,sd=Math.sign(ay),q=.5*1.224*V2*A.gradient,cl=ax<=0?A.bow:A.stern,s2=2*se*Math.cos(e),
   den=1-.5*A.delta*(1-cl*A.front/A.side/A.beam)*s2*s2,Y=sd*q*A.side*A.beam*se/den;return[q*A.front*cl*-Math.cos(e)/den,Y,Y*(A.sideX+.18*(Math.PI/2-e)*P.L)]};
 // WATER AGAINST SIDEWAYS DRIFT. Two parts: cross-flow drag of 20 strips of the underwater side (grows with the square, rules when stopped), and the lift of the
 // hull as a very short wing (grows with speed ahead times drift; Clarke's formulas for sway and yaw damping). The second attacks well forward and turns a sailing ship into the wind.
 const W_=cfg.underwater,T_=cfg.draft/P.L,Yl=A?.5*1025*P.L*P.L*Math.PI*T_*T_*(1+.4*cfg.hull.blockCoefficient*cfg.waterlineBeam/cfg.draft):0,arm=A?P.L*(.5+2.4*T_)/(1+.4*cfg.hull.blockCoefficient*cfg.waterlineBeam/cfg.draft):0;
 const water=(u,v,r)=>{let Y=-Yl*Math.abs(u)*v,N=Y*arm*Math.sign(u);const c=.5*1025*A.crossflow*P.L/W_.length;for(const[x,t]of W_){const a=v+x*r,b=x*r,f=-c*t*(a*Math.abs(a)-b*Math.abs(b));Y+=f;N+=f*x}return[Y,N]}; // the part from turning alone is already in the steering above
 // extra resistance that matters only at low speed, so a ship without power does come to rest
 const slow=u=>P.dragLow*u/(1+u*u/4);
 const heel=A?1.1*A.sideH+cfg.draft/2:8;let ready=false;const kR=P.Rhull/(P.maxMs*P.maxMs),g=9.81,rg=1025*g,pts=[],st=cfg.stations,clamp=(v,l,h)=>Math.max(l,Math.min(h,v)),Mh=P.m*1.9,dx=cfg.length/20;
 // 21 hull sections, port and starboard: [x, y, waterline half-beam, deck half-beam]
 for(let n=0;n<=20;n++){const x=-53.55+n*dx;let i=0;while(i<st.length-2&&st[i+1][0]<x)i++;const a=st[i],b=st[i+1],t=clamp((x-a[0])/(b[0]-a[0]),0,1),wl=a[2]+(b[2]-a[2])*t,dk=a[1]+(b[1]-a[1])*t,w=n===0||n===20?dx/2:dx;
  for(const side of[-1,1])pts.push({x,y:side*Math.max(wl,.6)/Math.sqrt(3),side,wl,dk,w})}
 const sum=q=>pts.reduce((t,p)=>t+rg*p.wl*p.w*q(p),0),K=sum(()=>1),Kp=sum(p=>p.x*p.x),Kr=sum(p=>p.y*p.y),Aw=K/rg;
 // SPEED THE SEA ALLOWS. The table (vessel.js) holds for waves from ahead. From other directions only part of that loss remains:
 // share of the loss after Kwon's direction factors, by angle off the bow and Beaufort number. High waves from astern or abeam set their own
 // limit (surf-riding, broaching, heavy rolling): about 1.8 * sqrt(length) knots in 7.5 m waves, less above.
 const line=(T,h)=>{let i=0;while(i<T.length-2&&T[i+1][0]<h)i++;const a=T[i],b=T[i+1];return a[1]+(b[1]-a[1])*clamp((h-a[0])/(b[0]-a[0]),0,1)},top=env[0][1],k18=1.8*Math.sqrt(P.L);
 const BF=[[0,3],[.9,4],[1.9,5],[3.25,6],[5,7],[7.5,8]],CAP=[[3.25,top+4],[5,top-2],[7.5,k18],[11.5,k18*.75],[15.2,k18*.65]];
 function permitted(c,psi){const h=c.hs,B=clamp(line(BF,h),4,8),loss=top-line(env,h),off=Math.abs(Math.atan2(Math.sin(c.waveFrom-psi),Math.cos(c.waveFrom-psi)))*180/Math.PI;
  const share=line([[0,1],[15,1],[45,(1.7-.03*(B-4)**2)/2],[105,Math.max(.1,(.9-.06*(B-6)**2)/2)],[165,Math.max(.03,(.4-.03*(B-8)**2)/2)]],off),cap=line(CAP,h)*line([[45,1.6],[90,.85],[120,.85],[165,1]],off);
  return Math.min(top,top-loss*share,cap)}
 function manoeuvre(dt,c){const lim=permitted(c,s.psi);s.limit+=(lim-s.limit)*(ready?Math.min(1,dt/6):1);ready=true;const vt=Math.min(c.speed,s.limit*.5144),u=s.u,push=Math.abs(vt)>Math.abs(u)||vt*u<0;
  // stopping: propellers at zero pitch hold water back; slowing down: pitch is reduced below the drive needed
  // The allowed speed already holds what the waves take on average, so only the changes around that average act here.
  s.drag+=(s.push/dt-s.drag)*Math.min(1,dt/12);const need=kR*vt*Math.abs(vt)+slow(vt),demand=vt===0?-kR*.6*u*Math.abs(u):clamp(need+(push?1e5:5e4)*(vt-u),push?-P.thrust*P.astern:-P.thrust*.12,P.thrust)-(vt===0?0:clamp(s.wx,-.1*P.thrust,.1*P.thrust));
  s.T+=(demand-s.T)*Math.min(1,dt/P.shaftLag);shaft(dt,c.speed);const was=s.delta;
  s.delta+=clamp((c.rudder-s.delta)*Math.min(1,3*dt),-P.rudRate*dt,P.rudRate*dt);if(Math.abs(c.rudder-s.delta)<.05)s.delta=c.rudder;s.dd=(s.delta-was)/dt;
  // The air moves past the ship, which itself moves over the ground. What still air does to a moving ship is already part of the hull resistance.
  const sp=Math.sin(s.psi),cp=Math.cos(s.psi),to=c.windFrom+Math.PI,re=Math.sin(to)*c.wind-s.ve,rn=Math.cos(to)*c.wind-s.vn;
  const F=air(re*sp+rn*cp,re*cp-rn*sp),F0=air(-u,-s.v);s.wx=F[0]-F0[0];s.wy=F[1]-F0[1];
  let Yw=0;s.en=F[2]-F0[2];if(A){const w=water(u,s.vd,s.r);Yw=w[0];s.en+=w[1]}s.hy=Yw;
  const lost=u>0&&s.T>0?1-s.grip:0,loss=P.turnLoss*P.m*Math.abs(s.v*s.r)*Math.sign(u);
  s.u+=(s.T*(1-lost)+s.push/dt-s.drag-kR*u*Math.abs(u)-slow(u)-loss+s.wx)/(P.m*(1+P.addSurge))*dt;s.push=0;
  // water speed at the rudder: ship speed plus propeller race when driving ahead
  const flow=(u<-.1||s.T<0&&u<.1)?u:Math.sqrt(u*u+8*Math.max(0,s.T)/P.thrust),fl=Math.abs(flow),ua=Math.abs(u);hull(ua);
  // a turning ship drags its stern outward, which reduces the angle at which water meets the rudder
  const side=(P.rudArm*s.r-s.v*Math.sign(flow))/Math.max(fl,1.5),angle=clamp(s.delta*Math.PI/180-P.straighten*side,-full,full);
  s.Y=Math.sign(flow)*lift(flow*flow,angle)*(flow<0?P.asternRud:1);
  s.r+=(s.Y*P.rudArm-nLin*(ua+.3)*s.r-nQuad*s.r*Math.abs(s.r)+s.en)/P.Iz*dt;
  const Tv=.5*P.L/Math.max(fl,2);
  // sideways speed through the water: vt from steering, vd from the wind against the water. Both have the ship's mass and the water it carries along.
  const My=P.m*(1+P.addSway);s.vt+=(-slip*s.r*P.L*Math.sign(u)-s.vt)*Math.min(1,dt/Tv)-s.Y/My*dt;s.vd+=(s.wy+Yw)/My*dt;s.v=s.vt+s.vd;
  // rudder angle that would balance the turning moment of wind and drift now; the helmsman uses it (helm.js)
  {const k=lift(1,.1)/.1*flow*flow*P.rudArm*(flow<0?-P.asternRud:1);s.trim=clamp((Math.abs(k)>1?-s.en/k:0)-P.straighten*s.vd*Math.sign(flow)/Math.max(fl,1.5),-.45,.45)}
  // the current carries the water and the ship together; a new current takes hold over about a minute
  {const k=s.on?dt/60:1;s.on=1;s.ce+=(c.curE-s.ce)*k;s.cn+=(c.curN-s.cn)*k}
  s.psi=(s.psi+s.r*dt+2*Math.PI)%(2*Math.PI);
  s.ve=s.u*sp+s.v*cp+s.ce;s.vn=s.u*cp-s.v*sp+s.cn;s.x+=s.ve*dt;s.z-=s.vn*dt}
 function sea(dt,height){const fx=Math.sin(s.psi),fz=-Math.cos(s.psi);let F=0,Mp=0,dM=0,qs=0,Mr=0,Sx=0,Sy=0,N=0,port=0;
  for(const p of pts){const eta=height(s.x+fx*p.x-fz*p.y,s.z+fz*p.x+fx*p.y,P.draftEff),q=eta-(s.h+p.x*s.pitch+p.y*s.roll);
   // hull flare adds reserve buoyancy above the waterline
   const e=clamp(q,-cfg.draft,P.freeboard),f=rg*p.w*(p.wl*e+(e>0?(p.dk-p.wl)*e*e/(2*P.freeboard):0));
   // THE BOW TAKING WATER ALONG. Water that the entering, widening bow pushes aside gets part of the ship's speed, and the ship loses it.
   // From the grown water mass of each section (half circle of its width): little when the bow dips, a jolt when it falls back from the air.
   if(p.x>5){const b=q<=-cfg.draft?0:q<0?p.wl*Math.sqrt(1+q/cfg.draft):p.wl+(p.dk-p.wl)*Math.min(q,P.freeboard)/P.freeboard,M=.25*1025*Math.PI*b*b*p.w;if(p.M!==undefined&&M>p.M)dM+=M-p.M;p.M=M}
   if(p.x<-44&&p.x>-49)qs+=q/2;
   F+=f;Mp+=f*p.x;Mr+=f*p.y;Sx+=rg*p.wl*p.w*p.x*eta;
   if(p.side<0)port=eta;else{const sl=(eta-port)/(2*p.y),w=p.wl*p.w/(Aw/2);Sy+=sl*w;N+=sl*w*p.x}
   if(p.x>48&&p.side>0)s.bow=q}
  s.push-=P.bowTake*dM*s.u;
  // PROPELLERS NEAR THE SURFACE lose their grip when the stern lifts (thrust left, from depth over radius)
  {const d=(qs+P.propDepth)/1.775,g_=d>=1.3?1:d<=-1?0:1-.675*Math.pow(1-.769*d,1.258);s.grip+=(clamp(g_,0,1)-s.grip)*Math.min(1,dt/.25)}
  // wave forces on surge, sway and yaw (Froude-Krylov, from the slope under the hull)
  s.uw+=(-g*Sx/Kp*.6-s.uw/4)*dt;s.vw+=(-g*Sy*.5-s.vw/4)*dt;s.rw+=(-g*N*P.m/P.Iz*.5-s.rw/4-.04*s.yw)*dt;s.yw+=s.rw*dt;s.log=s.u+s.uw;
  s.x+=(fx*s.uw-fz*s.vw)*dt;s.z+=(fz*s.uw+fx*s.vw)*dt;s.psi=(s.psi+s.rw*dt+2*Math.PI)%(2*Math.PI);
  s.dh+=(F-2*P.heaveDamp*Math.sqrt(K*Mh)*s.dh)/Mh*dt;s.h+=s.dh*dt;
  s.dp+=(Mp-2*P.pitchDamp*Math.sqrt(Kp*P.Iy)*s.dp)/P.Iy*dt;s.pitch+=s.dp*dt;
  // FIX: scale the whole buoyancy roll moment (restoring AND wave excitation) to m.g.GM
  const GMk=P.m*g*P.GM,M=Mr*GMk/Kr+P.m*s.u*s.r*heelArm-s.Y*P.rudDepth-s.wy*heel,z=P.rollDamp+.1*Math.min(Math.abs(s.u)/10,1);
  s.dr+=((M-2*z*Math.sqrt(GMk*P.Ix)*s.dr)/P.Ix-.8*s.dr*Math.abs(s.dr))*dt;s.roll+=s.dr*dt}
 let am_=0,as_=0;
 return{s,manoeuvre,sea,advance(sim,c,height){am_+=sim;as_+=sim;
  while(am_>=.05){manoeuvre(.05,c);am_-=.05}while(as_>=1/60){sea(1/60,height);as_-=1/60}},
  // Drawn position: the fixed steps carried forward by the time not yet simulated, so motion is even at any frame rate. Does not feed back.
  pose(){const psi=s.psi+s.r*am_+s.rw*as_,fx=Math.sin(psi),fz=-Math.cos(psi);
   return{x:s.x+s.ve*am_+(fx*s.uw-fz*s.vw)*as_,z:s.z-s.vn*am_+(fz*s.uw+fx*s.vw)*as_,psi,h:s.h+s.dh*as_,pitch:s.pitch+s.dp*as_,roll:s.roll+s.dr*as_,delta:s.delta+s.dd*(am_-.05)}}}}
root.NavalPhysics={create,P};if(typeof module!=='undefined')module.exports=root.NavalPhysics;
})(typeof window!=='undefined'?window:globalThis);
