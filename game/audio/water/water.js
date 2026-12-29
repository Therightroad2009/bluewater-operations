// THE SHIP IN THE WATER, as sound. One system for bow, forward sides, midship, stern and wake, for every ship (profile.js) and every place of the listener (listener.js).
// It reads what the simulation has worked out already and gives nothing back:
//   stations  the places along the waterline, port and starboard, where hullwater.js and bowspray.js measure how the drawn waves meet the hull:
//             sn push of the water, m/s; I and pk strength of a blow; arm false once a blow has fallen; wr rise of the water; src white water made there
//   hit       each fall of the bow into a wave, measured;  P speed, thrust and movement of the ship
// STEADY PART: nine places on the ship, each with one or two loops of its own character. Their strength follows push and white water at just that stretch of hull,
//   so a wave that passes along the ship is heard to pass, and port and starboard differ as the sea does.
// BLOWS: one sound for each blow the simulation finds, chosen by where and how hard it fell. No timer, no dice for "when"; chance only varies pitch and choice.
// ONE WHOLE: all parts read the same waves; a heavy blow at the bow also stirs up the water that then runs aft along the side and leaves in the wake; one deep movement
//   lies under all of it; and a limit on voices keeps a rough sea from becoming a wall of noise.
window.HULLSOUND=function({kit,ship,ear}){const{gain,src,spot,wspot,lv,set,shot,fall,bank:B,drift}=kit,cl=(v,l=0,h=1)=>Math.max(l,Math.min(h,v)),mix=(a,b,t)=>a+(b-a)*t,ss=(a,b,v)=>{v=cl((v-a)/(b-a));return v*v*(3-2*v)},rnd=Math.random,
 {L,half,pitch,blow,weight,spark,reach,touchy,trail,zone}=ship,SIDES=[-1,1];
 // a place on the ship: a list of loops with their own strength, behind one filter, one loudness and one direction
 const make=(names,under)=>{const s=(under?wspot:spot)('ocean');s.part=names.map(([n,rate])=>{const g=gain(s.in,0),b=B[n];src(b,g,rate*pitch*(.97+.06*rnd()),b.duration*rnd());return g});return s};
 const sound={bow:make([['curl',.92],['cut',1],['sweep',.86]]),fore:SIDES.map(()=>make([['sweep',1],['cut',.88]])),mid:SIDES.map(()=>make([['run',1],['sweep',.8]])),stern:make([['boil',1],['sweep',.7]]),wake:make([['fizz',1],['boil',.78]]),
   mass:make([['mass',1]]),sheet:make([['cut',.8],['curl',1.25]]),fall:make([['spatter',1]]),
   ubow:make([['ucloud',1.1]],1),uside:make([['umove',1.2],['pink',.9]],1),uwake:make([['ucloud',.78],['umove',1.6]],1)};
 const V=Array.from({length:9},(_,i)=>drift(.19+.11*i,.8,1.16)),st={n:0,tell:null,zone:{},E:0};
 // what is felt in one stretch of hull on one side: push, white water, rise of the water; and its last blow
 const cell=(n,s)=>({n,s,push:0,white:0,rise:0,was:0,top:0,free:0,last:0}),C={};for(const n in zone)C[n]=SIDES.map(s=>cell(n,s));
 let speedy=0,seen=new WeakMap(),t=0,trailE=0,surge=[],budget=4,hitN=-1,hitAt=-9,hitV=0,way=0,heave=0,stress=0,low=1; // low: half as loud when she goes slowly in a calm sea (Alcon, 0.28.0)
 const zoneOf=x=>{const u=x/L;for(const n in zone)if(u>=zone[n][0]&&u<zone[n][1])return n;return u>0?'bow':'stern'};
 // a short sound at a place. k: strength; the same recipe under water gives the dull push and the cloud of air instead
 const say=(name,x,z,k,rate,late=0,cap=16000,y=0)=>{if(q.under)return;const h=ear.hear(x,y,z,reach*.75,.95);shot(name,'ocean',h,k*low*h.g,rate*blow*(.93+.14*rnd()),late,cap)};
 const deep=(x,z,a,late=0)=>{const h=kit.wet(x,-1.5,z,reach*1.3);shot('udeep','ocean',h,a*h.g,mix(1.5,.72,cl(a))*blow*(.9+.2*rnd()),late,1400,true)};
 const steel=(x,a)=>{if(ear.inside>.02){const h=ear.steel(x);shot('thud','ocean',h,1.2*Math.pow(a,1.1)*h.g,mix(1.12,.8,a)*Math.sqrt(blow),0,240)}};
 // ONE BLOW of water against a stretch of plating. v: m/s, x: where, s: side
 const strike=(c,x,v)=>{if(v<touchy*(1+1.3*speedy))return;const a=cl((v-touchy*.6)/(3.4*Math.pow(ship.size,.3))),s=c.s,z=s*Math.max(1,half(x)),n=c.n,soft=q.fast>5?.6:1;if(budget<1&&a<.5||budget<.2)return;budget-=1;st.n++;if(st.tell)st.tell({t,zone:n,side:s,v:+v.toFixed(2)});
  if(q.under){deep(x,z,(.12+.8*a)*soft);return}
  const g=(.14+.95*Math.pow(a,.8))*soft;
  if(n==='stern'){say('counter',x,z*.6,g*1.05,mix(1.25,.85,a),0,1600+3800*a);if(a>.45)say('sideslap',x,z,g*.5,.8,.1)}
  else if(n==='bow'){say(a<.3?'sideslap':'splash',x,z,g*.6,mix(1.15,.85,a))}
  else{const fore=n==='fore';say('sideslap',x,z,g*(fore?1:.85),mix(fore?1.22:1.05,fore?.86:.74,a),0,(fore?2600:1700)+(fore?9000:5200)*a);if(a>.35&&rnd()<.4+a)say('drain',x-3,z,g*.55,mix(1.1,.85,a),.5+.8*rnd());if(a>.6){say('splash',x+2,z,g*.55,.8+.2*rnd(),.08);if(fore)say('slam',x,z,g*.4*weight,1.05)}}
  if(a>.3)steel(x,a*.8);if(a>.4){surge.push({x,e:.6*a,s});stress=Math.max(stress,a*.6)}};
 // THE BOW FALLING INTO A WAVE. v: how fast hull and water meet, out: whether the bow had left the water. Soft falls are a push and a rush, only hard ones slap and burst
 // The stem strikes with both sides at once: the listener hears the side that faces them, as strong as its share. Only a blow that falls wholly on the far side comes from behind the hull.
 const plunge=(v,off,side,lean)=>{const near=ear.at.z>=0?1:-1,share=.5+.5*lean*near,s=share>.08?near:-near,a=cl((v-.3)/5.6),k=.87*(s===near?Math.sqrt(cl(2*share)):1)*(off?1.12:.92)*(q.fast>5?.6:1),x=.43*L,z=s*3,b=cl((a-.1)/.9);st.n++;if(st.tell)st.tell({t,zone:'fall',side,v:+v.toFixed(2),out:off});surge.push({x:.4*L,e:.35+.9*a,s:0});stress=Math.max(stress,a*(off?1:.7));steel(x,cl(.15+a));
  if(q.under){deep(x,z,(.3+a)*k);return}
  const big=(n,x,y,z,g,r,late,cap)=>{const h=ear.hear(x,y,z,reach*(1.6+1.7*a),.85);fall(n,'ocean',h,g*low*h.g*k,r*blow*(.94+.12*rnd()),late,cap)};
  big('plunge',x,.5,z,.10+1.45*Math.pow(a,.85),mix(1.15,.78,Math.sqrt(a)),0,2600+9000*Math.sqrt(a));
  if(b>0){big('bowburst',x-2,1.5,s*4,.10+1.35*Math.pow(b,.85),mix(1.2,.88,b),.04+.05*b,5000+11000*b);big('bowslap',x+1,2,z,(.05+1.7*Math.pow(b,1.05))*(off?1.1:.6),mix(1.15,.85,b),0,6000+10000*b);
   if(off||b>.15){const h=ear.hear(x-3,1,s,reach*(1.6+1.7*a),.8);fall('bowhit','ocean',h,low*(.2+1.5*Math.pow(b,.9))*h.g*k*weight,mix(1.3,.8,b)*Math.sqrt(blow),0,16000)}}
  if(a>.3)say('drain',x-8,-s*5,.5*a*k,.9,.7+.6*rnd());if(a>.62)big('bowburst',x-9,2,-s*5,.8*a,mix(1.05,.72,a),.16+.12*rnd(),7000)};
 let q=null;
 // Between two waves the water along the hull is nearly silent; the sound comes with the wave. A rush that never stops is heard as a hiss (Alcon, 2026-12-28)
 const gushOf=(now,mean)=>.06+.94*ss(1,1.75,now/Math.max(.12,mean)),gush=(...c)=>c.reduce((a,b)=>Math.max(a,b.gush||.06),0);
 const feel=()=>{for(const n in C)for(const c of C[n]){c.p=c.w=c.r=c.k=0;c.hit=null}
  for(const list of q.stations)for(const s of list){const c=C[zoneOf(s.x)][s.side>0?1:0],w=s.wet===undefined?1:s.wet;c.k++;c.p+=Math.max(0,s.sn||0)*w;c.w+=(s.src||0)*w;c.r+=s.wr||0;
   // the simulation has just found a blow here
   const armed=s.arm!==false,was=seen.get(s);if(was!==undefined&&was&&!armed&&s.pk>touchy&&(!c.hit||s.pk>c.hit.v))c.hit={x:s.x,v:s.pk};seen.set(s,armed)}
  const f=1-Math.exp(-q.dt/.28);for(const n in C)for(const c of C[n])if(c.k){c.push+=(c.p/c.k-c.push)*f;c.mean=c.mean===undefined?c.push:c.mean+(c.push-c.mean)*(1-Math.exp(-q.dt/6));c.gush=gushOf(c.push,c.mean);c.white+=(cl(c.w/c.k)-c.white)*f;c.rise+=(c.r/c.k-c.rise)*f}};
 return{state:st,sound,get stress(){const s=stress;stress=0;return s},
 step(q_){q=q_;const{P,dt,fast,under,hs}=q;t=q.t;feel();
  const U=Math.abs(P.u),F=Math.pow(U/14.4,1.5);speedy=cl(F);low=1-.5*(1-ss(5.2,9.3,U))*(1-ss(1.25,3.25,hs));const flow=ss(.15,2.2,U),sea=1-Math.exp(-hs/2.6),v=V.map(f=>f()),X=ear.at.x,lag=(k,to,tc)=>k+(to-k)*(q.snap?1:1-Math.exp(-dt*Math.min(fast,8)/tc));
  // stern: the race of the propellers and the water that closes behind the hull. The wake keeps its strength for a while and fades by itself when she slows down
  const turn=ss(.1,1.2,P.shaft),race=turn*Math.pow(cl(Math.abs(P.T)/1e6),.8),churn=cl(.55*race+.45*turn*(U/14.4)*cl(P.shaft/3.9)+.25*F);way=lag(way,churn,1.6);trailE=lag(trailE,cl(.75*Math.pow(U/14.4,1.3)+.35*race*flow),7);
  heave=lag(heave,cl((Math.abs(P.dh)+Math.abs(P.dp)*L*.3)/4),.5);
  // water stirred up by a blow drifts aft along the hull at the speed of the ship
  for(let i=surge.length-1;i>=0;i--){const s=surge[i];s.x-=(U*.85+.6)*dt*fast;s.e*=Math.exp(-dt*fast/4.5);if(s.e<.03||s.x<-L*1.1||surge.length>12&&!i)surge.splice(i,1)}
  const stir=(x,s)=>{let e=0;for(const p of surge)if(!p.s||p.s===s||!s)e+=p.e*Math.exp(-(((p.x-x)/(.13*L))**2));return cl(e,0,1.2)};
  // BLOWS. A stretch that has just been struck needs a moment, or a wave that runs along it would be counted at every station
  budget=Math.min(5,budget+dt*(fast>1?2.4:3.2)*(1-.55*speedy));
  for(const n in C)for(const c of C[n]){const h=c.hit;if(h&&(t>c.free||h.v>c.last*1.5)){strike(c,h.x,h.v);c.last=h.v;c.free=t+.28+.25*Math.min(1,h.v/3)+(fast>1?.5:0)}
   // SMALL WAVES lapping: the water has just stopped rising along the side. Heard while the ship makes little way herself
   if(c.rise>.02){c.top=Math.max(c.top,c.rise);c.up=true}else if(c.up){c.up=false;const a=cl(c.top/.9),quiet=1-.95*ss(1.2,5.5,U);c.top=0;if(a>.03&&t>c.free&&quiet>.2&&budget>2){budget-=1.7;c.free=t+.3;const z=zone[c.n],x=cl(X,z[0]*L,z[1]*L)+(rnd()-.5)*.08*L;st.n++;if(st.tell)st.tell({t,zone:'lap '+c.n,side:c.s,v:+a.toFixed(2)});
     if(under)deep(x,c.s*half(x),.1*a*quiet);else say(c.n==='stern'&&a>.25?'counter':'lap',x,c.s*Math.max(1,half(x)),(.05+.24*Math.sqrt(a))*quiet,mix(1.2,.85,a))}}}
  if(hitN<0)hitN=q.hit.n;if(q.hit.n!==hitN){hitN=q.hit.n;const w_=t-hitAt;if(w_>(fast>1?1.3:.35)||w_>.1&&q.hit.v>hitV*1.25){hitAt=t;hitV=q.hit.v;plunge(q.hit.v,q.hit.out,q.hit.side,q.hit.lean||0)}}
  const b=C.bow,bp=(b[0].push+b[1].push)/2,bw=(b[0].white+b[1].white)/2,near=(z,lo=0,hi=1)=>cl(X,L*mix(z[0],z[1],lo),L*mix(z[0],z[1],hi)),near_=Math.tanh(ear.at.z/3.5); // no jump of the sound when the camera crosses the middle of the ship
  // near[0..1]: strength of each loop, y: height, cap: brightest note that this water can make now
  const play=(s,x,y,z,ref,roll,k,G,cap)=>{const h=ear.hear(x,y,z,ref,roll);lv(s,.52*low*k*h.g,.18);set(s.f.frequency,Math.min(cap,h.lp),.18);set(s.p.pan,h.pan,.18);G.forEach((g,i)=>set(s.part[i].gain,g,.22))};
  if(!under||q.wetK<1){
   const s0=stir(.42*L,0);
   play(sound.bow,.44*L,.4,near_*1.6,reach*1.1,.95,v[0]*gush(b[0],b[1]),[weight*(.72*ss(.3,2.8,bp)*flow+.18*F+.36*s0),spark*(.62*Math.pow(ss(.6,3.3,bp),1.2)*flow+.3*bw*flow),.42*F+.28*ss(.2,1.6,bp)*flow+.18*s0],1500+2800*Math.sqrt(U/14.4)+2600*bw);
   SIDES.forEach((s,i)=>{const c=C.fore[i],m=C.mid[i],x=near(zone.fore),y=near([zone.aft[0],zone.mid[1]]),e=stir(x,s),d=stir(y,s);
    play(sound.fore[i],x,.2,s*half(x),reach,.95,.75*v[1+i]*Math.max(gush(c),.6*e),[.3*F+.32*ss(.25,2.2,c.push)*(.25+.75*flow)+.32*e+.004,spark*(.10*ss(.8,3,c.push)*flow+.14*c.white*flow+.03*F)],1200+2500*Math.sqrt(U/14.4)+2400*c.white+1500*e);
    play(sound.mid[i],y,.2,s*half(y),reach*.9,.95,.75*v[3+i]*Math.max(gush(m),.6*d),[.4*F+.1*flow+.2*ss(.1,1.3,m.push)+.22*d+.014,.08*F+.24*m.white*(.2+.8*flow)+.22*d],750+1300*Math.sqrt(U/14.4)+1300*m.white+800*d)});
   play(sound.stern,-.5*L,.1,near_*2.2,reach*1.25,.85,v[5]*(.25+.75*gush(...C.stern,...C.aft)),[weight*(.72*way+.18*sea*heave+.2*stir(-.5*L,0)),.22*way*way+.25*(C.stern[0].white+C.stern[1].white)*flow*.5],520+1150*way);
   {const x=cl(X,-.5*L-trail,-.5*L-.2*trail),far=1-.55*cl((-.5*L-x)/trail);play(sound.wake,x,.1,cl(ear.at.z,-.05*L,.05*L),reach*1.1,.9,.45*v[6]*(.4+.6*gush(...C.stern,...C.aft))*trailE*far,[.20*spark,.40*weight],1200+1900*trailE)}
   play(sound.mass,cl(X,-.4*L,.4*L),-.5,near_*2,reach*1.8,.8,.5*v[7],[weight*(.22*F+.34*heave*(.3+.7*sea)+.25*stir(cl(X,-.4*L,.4*L),0))],900);
   // water thrown up by the bow, and its fall back into the sea: measured by bowspray.js
   const soft=fast>5?.6:1,up=st.up=lag(st.up||0,(1-Math.exp(-q.impact/1.5))*1.08*soft,.09),dn=st.dn=lag(st.dn||0,1-Math.exp(-q.land/140),.12);st.upM=lag(st.upM===undefined?up:st.upM,up,5);st.dnM=lag(st.dnM===undefined?dn:st.dnM,dn,5);
   const ug=gushOf(up,st.upM),dg=gushOf(dn,st.dnM); // spray is loud when it is thrown up and when it comes down, not all the time
   play(sound.sheet,.37*L,2,near_*4,reach*1.45,.9,.87*up*ug,[.42*spark,.6*weight],2400+7000*Math.min(1,up));play(sound.fall,.23*L,0,near_*10,reach*1.25,.9,.85*dn*dg,[.85],4200+5600*dn);
  }
  // UNDER WATER: no hiss of foam, but the air that the bow and the wake take down, and the water rubbing along the plating
  if(q.wetK>0){const w=(s,x,y,z,ref,k,G,cap)=>{const h=kit.wet(x,y,z,ref);lv(s,k*h.g);set(s.f.frequency,Math.min(cap,h.lp));set(s.p.pan,h.pan);G.forEach((g,i)=>set(s.part[i].gain,g,.14))},x=cl(X,-.45*L,.4*L);
   w(sound.ubow,.42*L,-1.5,near_*2,reach*.8,v[0],[weight*(.62*ss(.3,3,bp)*flow+.25*bw+.3*stir(.42*L,0))],500+700*bw+300*F);
   w(sound.uside,x,-1.5,near_*half(x),reach*.65,v[3],[.42*F+.12*(C.mid[0].push+C.mid[1].push)*.5+.2*stir(x,0)+.006,.5*F+.1*heave],260+520*Math.sqrt(U/14.4));
   w(sound.uwake,cl(X,-.5*L-.8*trail,-.49*L),-2.5,cl(ear.at.z,-4,4),reach*.95,v[5],[weight*(.55*way+.35*trailE),.62*way],420+700*way)}
  else for(const n of['ubow','uside','uwake'])lv(sound[n],0);
  st.E=trailE;st.way=way;st.inside=ear.inside;st.budget=budget;for(const n in C)st.zone[n]=C[n].map(c=>+c.push.toFixed(2))}}};
