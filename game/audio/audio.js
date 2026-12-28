// The sound of the ship and the sea. Reads the simulation twenty times a second and never writes to it.
// The sounds of the interface are apart from all this: audio/ui/interface.js. Only their level and the mute button are shared.
// Everything runs on a fixed set of players and filters made once; settings glide, nothing is rebuilt. See sounds.js for the sounds themselves.
window.AUDIO=function(o){const{cam,hullRoot,bed}=o,ship=SHIPSOUND(o.vessel),ear=WATEREAR({cam,hullRoot,ship}),$=i=>document.getElementById(i),cl=(v,l=0,h=1)=>Math.max(l,Math.min(h,v)),ss=(a,b,v)=>{v=cl((v-a)/(b-a));return v*v*(3-2*v)},mix=(a,b,t)=>a+(b-a)*t,rnd=Math.random,D=Math.PI/180;
 // name, start value of the slider, and how loud 100 % is. The last numbers are the levels Alcon chose by ear on 2026-12-28 (85, 85, 50, all sound 75 %), made the new 100 %
 const CATS={engine:['Engine',1,.7225],ocean:['Sea and hull water',1,.7225],wind:['Wind',1,.25],weather:['Rain and thunder',1,1],hull:['Ship machinery',1,1],other:['Reef and shore',1,1]},ALL=.5625,vol={},plain=()=>{for(const k in CATS)vol[k]=CATS[k][1];vol.master=vol.ui=1};plain();
 let wetK=0,airOn=true,airZ=-1;let ctx=null,clock=null,mode='wait',bank=null,G=null,snap=false,last=-1,t=0,dt=.05;const maker=SOUNDS.maker();
 const save=()=>{try{localStorage.setItem('cw-sound',JSON.stringify({n:3,vol,off:mode==='off'}))}catch(_){}};
 // n: changes when 100 % means another loudness (last in 0.11.1); levels saved before that start again at the defaults
 try{const s=JSON.parse(localStorage.getItem('cw-sound')||'null');if(s){if(s.n===3)for(const k in vol)if(s.vol&&s.vol[k]>=0)vol[k]=Math.min(1,s.vol[k]);if(s.off)mode='off'}}catch(_){}

 // a setting glides to its new value; a change too small to hear is skipped
 const set=(p,v,tc=.12)=>{if(!isFinite(v))return;const w=p.w_;if(w!==undefined&&!snap&&Math.abs(v-w)<=Math.abs(w)*.004+1e-5)return;p.w_=v;if(snap){p.cancelScheduledValues(t);p.setValueAtTime(v,t)}else p.setTargetAtTime(v,t,tc)};
 // a group that has been silent for a while is unplugged, so that it costs nothing; its loudness is at zero, so this cannot click
 const lv=(q,v,tc)=>{v*=q.w?wetK:1-wetK;set(q.g.gain,v,tc);if(Math.abs(v)<4e-4){if(q.z<0)q.z=t;else if(q.on&&t>q.z+2){q.p.disconnect();q.on=false}}else{q.z=-1;if(!q.on){q.p.connect(q.to);q.on=true}}};
 // slow natural variation, never repeating
 const drift=(speed,lo,hi)=>{const p=[rnd()*99,rnd()*99,rnd()*99],q=speed*(.85+.3*rnd());return()=>lo+(hi-lo)*(.5+.5*(Math.sin(t*q+p[0])*.5+Math.sin(t*q*1.73+p[1])*.3+Math.sin(t*q*3.11+p[2])*.2))};

 // positions and filters need a new value every 3 thousandths of a second, not for every sample: far less work for the sound thread
 const coarse=p=>{try{p.automationRate='k-rate'}catch(_){}};
 const build=()=>{const c=ctx,out=c.createGain(),gain=(to,v=1)=>{const g=c.createGain();g.gain.value=v;g.connect(to);return g},filt=(to,type,f,q=.7)=>{const b=c.createBiquadFilter();b.type=type;b.frequency.value=f;b.Q.value=q;coarse(b.frequency);b.connect(to);return b};
  const src=(b,to,rate=1,at=0)=>{const s=c.createBufferSource();s.buffer=b;s.loop=true;s.playbackRate.value=rate;s.connect(to);s.start(t,at%b.duration);return s};
  out.gain.value=0;out.connect(c.destination);
  // final stage: gentle levelling, then a rounded ceiling so that nothing can clip
  const sh=c.createWaveShaper(),cv=new Float32Array(2049);for(let i=0;i<2049;i++){const x=(i/1024-1)*1.5,a=Math.abs(x);cv[i]=Math.sign(x)*(a<.6?a:.6+.34*Math.tanh((a-.6)/.34))}sh.curve=cv;sh.connect(out);
  const pre=gain(sh,1/1.5),cmp=c.createDynamicsCompressor();cmp.threshold.value=-13;cmp.ratio.value=2;cmp.knee.value=10;cmp.attack.value=.02;cmp.release.value=.4;cmp.connect(pre);
  const low=filt(cmp,'highpass',32),airG=gain(low,1),wet=filt(airG,'lowpass',18000,.5),master=gain(wet,1),cat={},wcat={};for(const k in CATS)cat[k]=gain(master,vol[k]*vol[k]*CATS[k][2]);
  // UNDER WATER there is a second, separate set of sounds with its own loudness control and a long, dark echo of the open sea
  const watG=gain(low,0),wm=gain(watG,1),wsum=gain(wm,1),echo=c.createConvolver(),ir=c.createBuffer(2,Math.round(c.sampleRate*1.9),c.sampleRate);for(let k=0;k<2;k++){const x=ir.getChannelData(k);let a=0,b=0;for(let i=0;i<x.length;i++){const s=i/c.sampleRate,q=.13*Math.exp(-s*1.1)+.012;a+=((rnd()*2-1)-a)*q;b+=(a-b)*q;x[i]=b*Math.exp(-s*3.3)*Math.min(1,s/.03)}}echo.buffer=ir;const ew=gain(wm,.85);echo.connect(ew);wsum.connect(echo);for(const k in CATS)wcat[k]=gain(wsum,vol[k]*vol[k]*CATS[k][2]);
  // a place in the world: loudness, muffling and left-right position
  const spot=(k)=>{const p=c.createStereoPanner();coarse(p.pan);const f=filt(p,'lowpass',8000,.5),g=gain(f,0);p.connect(cat[k]);return{g,f,p,in:g,to:cat[k],on:true,z:-1}};
  // a pair of players left and right for sound that has no single place
  const wide=(k,b,type,f,q,w,rate=1)=>[-.8,.8].map((x,i)=>{const p=c.createStereoPanner(),to=(w?wcat:cat)[k];coarse(p.pan);p.pan.value=x;p.connect(to);const g=gain(p,0),fl=filt(g,type,f,q);src(b,fl,rate*(1+i*.013),b.duration*(.13+i*.49));return{g,f:fl,p,to,on:true,z:-1,w}});
  const wspot=k=>{const q=spot(k);q.p.disconnect();q.to=wcat[k];q.p.connect(q.to);q.w=1;return q};
  const B=bank,g={out,cat,wcat,master,low,wet,airG,watG,wm};airOn=true;airZ=-1;
  // two engines, each fading between three speed ranges; a splitter separates body and rattle
  const E=g.eng={tone:null,srcs:[]};E.air=spot('engine');E.hull=spot('engine');E.sum=c.createGain();E.tone=filt(E.air.in,'lowpass',500,.6);filt(E.air.in,'lowpass',120,.6);E.sum.connect(E.tone);E.low=filt(E.hull.in,'lowpass',240,.6);E.sum.connect(E.low);
  E.body=gain(E.sum,0);E.knock=gain(E.tone,0);
  for(const[k,n]of[['idle',420],['mid',690],['high',1000]])for(let i=0;i<2;i++){const sp=c.createChannelSplitter(2),a=gain(E.body,0),b=gain(E.knock,0);sp.connect(a,0);sp.connect(b,1);E.srcs.push({s:src(B[k],sp,1,B[k].duration*(.37*i)),a,b,n,i})}
  E.breath=gain(E.air.in,0);src(B.pink,filt(E.breath,'lowpass',110,.8),.8,2);
  E.turbo=[2350,2980].map((f,i)=>{const a=gain(E.air.in,0),b=filt(a,'bandpass',f,5);src(B.pink,b,1,5+i*3);return{g:a,f:b}});
  // propellers: broad rush and the hiss of cavitation, both pulsing as the blades pass
  const P=g.prop={sp:spot('engine')};P.rush=gain(P.sp.in,0);P.rf=filt(P.rush,'lowpass',420,.6);src(B.pink,P.rf,.9,1);P.hiss=gain(P.sp.in,0);src(B.water,filt(P.hiss,'highpass',500,.5),1.15,3);P.beat=src(B.blade,P.m1=gain(P.rush.gain,0),0);P.beat.connect(P.m2=gain(P.hiss.gain,0));
  // sea
  g.bed=wide('ocean',B.pink,'lowpass',400,.4);g.far=wide('ocean',B.pink,'bandpass',260,.5);g.lap=wide('ocean',B.water,'lowpass',2600,.4);
  // wind over the sea, and in the masts and wires
  g.wind=wide('wind',B.pink,'lowpass',300,.5);g.gust=wide('wind',B.pink,'bandpass',500,.7);g.mast=spot('wind');g.wire=[1,1.52,2.31].map((k,i)=>{const a=gain(g.mast.in,0),b=filt(a,'bandpass',300*k,22);src(B.pink,b,1,4*i+1);return{g:a,f:b,k,d:drift(.35,.15,1)}});
  g.rain=wide('weather',B.rainsea,'lowpass',7000,.4);g.pour=wide('weather',B.pink,'bandpass',800,.4);g.deck=spot('weather');src(B.raindeck,g.deck.in);
  // machinery that never stops: generators, fans, 60-cycle hum
  g.hum=spot('hull');src(B.hum,g.hum.in);g.gen=spot('hull');src(B.mid,filt(g.gen.in,'lowpass',420,.6),1.05,1);
  g.shake=spot('hull');src(B.pink,filt(g.shake.in,'lowpass',75,1.1),.6,9);
  g.shore=spot('other');src(B.water,g.shoref=filt(g.shore.in,'lowpass',1100,.5),.55,1);src(B.pink,filt(gain(g.shore.in,1.1),'lowpass',330),.6,5);
  // the underwater set. Place of nothing in particular: the deep hush, slow movement of the water, waves overhead, rain on the surface
  const W=g.W={};W.hush=wide('ocean',B.pink,'lowpass',95,.6,1,.62);W.move=wide('ocean',B.umove,'lowpass',520,.5,1,.9);W.over=wide('ocean',B.water,'bandpass',420,.5,1,.55);W.rain=wide('weather',B.rainsea,'lowpass',5200,.4,1);
  // machinery that the hull passes to the water: two engines as steady low notes with their noise, generators, and a few plates that ring along
  W.eng=wspot('engine');W.lines=gain(W.eng.in,0);W.es=[1.003,.9965].map((k,i)=>({k,s:src(B.uengine,W.lines,1,B.uengine.duration*.41*i)}));W.grind=gain(W.eng.in,0);src(B.pink,filt(W.grind,'lowpass',130,1),.7,4);
  W.gen=wspot('hull');src(B.hum,filt(W.gen.in,'lowpass',250,.6));W.ring=wspot('hull');W.res=[63,98,146,227].map((f,i)=>{const a=gain(W.ring.in,0);src(B.pink,filt(a,'bandpass',f,15),1,3*i+1);return{a,d:drift(.4+.13*i,.1,1)}});
  // propellers: a deep throb and a broad rush, both swelling a little as each blade passes, and the dull seethe of cavitation only when there is some.
  // At speed 18 blades pass in a second. Deep swelling at that rate, above all in a bright hiss, is heard as an electric buzz and not as water
  W.prop=wspot('engine');W.throb=gain(W.prop.in,0);src(B.pink,filt(W.throb,'lowpass',105,1.1),.8,2);W.rush=gain(W.prop.in,0);src(B.pink,W.rf=filt(W.rush,'bandpass',260,.45),1,7);W.crack=gain(W.prop.in,0);src(B.ucrack,W.cf=filt(W.crack,'lowpass',900,.5));
  W.beat=src(B.blade,W.b1=gain(W.throb.gain,0),0);W.beat.connect(W.b2=gain(W.rush.gain,0));W.beat.connect(W.b3=gain(W.crack.gain,0));
  // a fixed number of places for short sounds
  const voices=n=>Array.from({length:n},()=>{const f=filt(master,'lowpass',8000,.5),p=c.createStereoPanner(),a=(coarse(p.pan),gain(p,0));p.connect(f);return{f,p,g:a,end:-1,to:f}});g.pool=voices(12);g.waves=voices(14);g.falls=voices(20); // the falls of the bow have places of their own: in a rough sea the many small blows would take them all, and a heavy fall stayed silent
 
  // the ship in the water: a system of its own (audio/water)
  g.hull=HULLSOUND({ship,ear,kit:{gain,filt,src,spot,wspot,lv,set,drift,bank:B,wet:sub,shot:(k,cat,h,v,rate,late,cap)=>fire(g.waves,k,cat,h,v,rate,late,cap),fall:(k,cat,h,v,rate,late,cap)=>fire(g.falls,k,cat,h,v,rate,late,cap)}});
  return g};

 // LISTENER. Level falls with distance, air and water dull the sound, and the surface between two media lets little through.
 const R_=new THREE.Vector3(),F_=new THREE.Vector3(),U_=new THREE.Vector3(),W_=new THREE.Vector3(),L=new THREE.Vector3();let under=0;
 // ref: distance up to which it is at full level; roll: how fast it falls; wet: 1 in the water, 0 in the air, between: a hull in both
 const hear=(p,ref,roll,wet)=>{const x=p.x-cam.position.x,y=p.y-cam.position.y,z=p.z-cam.position.z,d=Math.hypot(x,y,z),r=ref*(under?1.6:1),n=1/(d||1);let g=r/(r+roll*Math.max(0,d-r*.5)),lp=under?2.4e6/(d+130):2.4e6/(d+110);
  const through=under?wet:1-wet;g*=.12+.88*through;lp=Math.min(lp,mix(under?380:520,20000,through*through));
  const back=Math.max(0,-(x*F_.x+y*F_.y+z*F_.z)*n)*d/(d+ref);lp*=1-.4*back;g*=1-.12*back;if(under)lp=Math.min(lp,5200);
  return{g,lp:cl(lp,60,16000),pan:cl((x*R_.x+y*R_.y+z*R_.z)/Math.hypot(d,ref*.4)*(under?.45:.85),-1,1),d}};
 const place=(s,p,ref,roll,wet,g,cap=16000)=>{const h=hear(p,ref,roll,wet);lv(s,g*h.g);set(s.f.frequency,Math.min(cap,h.lp));set(s.p.pan,h.pan);return h};
 // the same for a place on the ship while the listener is under water: sound carries far there and comes from everywhere
 const sub_={g:0,lp:0,pan:0,d:0},sub=(x,y,z,ref)=>{const p=hullAt(x,y,z),a=p.x-cam.position.x,b=p.y-cam.position.y,c=p.z-cam.position.z,d=Math.hypot(a,b,c);sub_.g=ref/(ref+.62*Math.max(0,d-ref*.4));sub_.lp=2.2e6/(d+190);sub_.pan=cl((a*R_.x+b*R_.y+c*R_.z)/Math.hypot(d,ref*.7)*.4,-1,1);sub_.d=d;return sub_};
 // one short sound from a pool of voices. h: how it is heard (loudness, brightest note, direction, distance); never the same variation twice in a row
 const fire=(pool,k,cat,h,lv,rate=1,late=0,cap=16000)=>{if(lv<.004)return null;const q=pool.find(q=>q.end<t);if(!q)return null;const a=bank[k],b=a[a.last_=((a.last_||0)+1+(rnd()*(a.length-1)|0))%a.length],at=t+.01+late+Math.min(1.6,h.d/(under?1480:343)),len=b.duration/rate;
  const bus=under?G.wcat:G.cat,lp=under?Math.min(h.lp,1500):h.lp;if(q.cat!==cat||q.bus!==bus){q.f.disconnect();q.f.connect(bus[cat]);q.cat=cat;q.bus=bus}
  for(const[pr,v]of[[q.g.gain,lv],[q.f.frequency,Math.min(cap,lp)],[q.p.pan,h.pan]]){pr.cancelScheduledValues(t);pr.setValueAtTime(v,t)}
  const s=ctx.createBufferSource();s.buffer=b;s.playbackRate.value=rate;s.connect(q.g);s.start(at);s.onended=()=>s.disconnect();q.end=at+len+.05;return q};
 const shot=(k,cat,p,ref,roll,wet,g,rate,late,cap=16000)=>{const h=p?hear(p,ref,roll,wet):{g:1,lp:cap,pan:0,d:0};return fire(G.pool,k,cat,h,g*h.g,rate,late,cap)};

 // state that follows the ship with its own inertia
 let rpm=400,load=0,cavS=0,flash=0,nextM=8,nextC=0,windS=0,shoreW=0,depth_=0,dr0=0,dp0=0;const shoreP=new THREE.Vector3(),st={},own={};
 const slow=(k,v,tc)=>own[k]=own[k]===undefined||snap?v:own[k]+(v-own[k])*(1-Math.exp(-dt/tc));
 const hullAt=(x,y,z)=>hullRoot.localToWorld(W_.set(x,y,z)),vary=[drift(.23,.7,1.15),drift(.31,.6,1.2),drift(.17,.55,1.25),drift(.27,.6,1.2),drift(.9,.75,1.15),drift(1.1,.7,1.2)];

 const step=e=>{const P=e.P,g=G,hs=e.hs,near=cam.position;{const D_=e.depth||0;wetK=slow('wetK',ss(-.12,.3,D_),.09);if(wetK<.004)wetK=0;if(wetK>.996)wetK=1;const u=wetK>.5?1:0;if(u!==under&&last>=0&&!snap&&t>(st.dip||-9)+2){st.dip=t;under=u;shot('wash','ocean',null,1,1,0,.34,u?.55:.85,0,u?700:3000)}under=u;depth_=D_}R_.setFromMatrixColumn(cam.matrixWorld,0);cam.getWorldDirection(F_);U_.copy(near);L.copy(near);hullRoot.worldToLocal(L);
  const air=1-under,high=Math.max(0,near.y),lowDown=1/(1+high/70),sp=Math.abs(P.u)/14.4,sea=1-Math.exp(-hs/2.6),V=vary.map(f=>f());
  const side=L.z>=0?1:-1,hx=cl(L.x,-50,50),dist=Math.hypot(L.x-hx,Math.max(0,Math.abs(L.z)-6.5),L.y<0?0:Math.max(0,L.y-14));

  // ENGINE SPEED AND LOAD, worked out from the shaft speed and thrust in physics.js. Turns per minute of the engine are a mapping:
  // idle 400 (estimate) to 1032 (published naval rating) at the shaft's top speed. Load is shaft torque as a share of the highest.
  const f=cl(P.shaft/3.9),dir=Math.sign(e.order),T=Math.max(0,P.T*dir),pw=T*Math.max(Math.abs(P.u),Math.sqrt(T/20300))/.62;
  rpm=slow('rpm',400+632*f,.35);load=slow('load',dir?cl(pw/2.34e7/Math.max(f,.22),.04,1.1):.04,load<pw/2.34e7?1.2:2);const x=(rpm-400)/632;
  for(const q of g.eng.srcs){const r=rpm/q.n*(1+(q.i?.0045:-.003)+.0022*Math.sin(t*(.31+.24*q.i)));set(q.s.playbackRate,r,.1);const o=Math.log(rpm/q.n)/Math.log(1.55),w=Math.cos(cl(Math.abs(o))*Math.PI/2)||0,top=q.n===1000&&rpm>1000?1:w;// the second engine is a little further off: two equal ones would cancel each other in slow waves
   const own_=q.i?.42:1;set(q.a.gain,top*own_);set(q.b.gain,top*own_)}
  // the faster she turns, the less single firings are heard and the more one broad roar: a strong clean tone at 85 Hz would sound like an electric hum
  set(g.eng.body.gain,(.4+.6*load)*(1-.42*x));set(g.eng.knock.gain,.08+.9*Math.pow(load,1.2)*(1-.55*x),.2);set(g.eng.tone.frequency,260+520*load+420*x,.2);set(g.eng.breath.gain,(.12+.75*load+.8*load*x)*V[4]);
  g.eng.turbo.forEach((q,i)=>{const on=i?ss(.5,.72,load):ss(.05,.5,load);set(q.g.gain,.085*on*(.4+.6*x),.5);set(q.f.frequency,(i?2100:1700)+1500*x+500*load,.6)});
  place(g.eng.air,hullAt(-2,14.5,cl(L.z*.4,-5,5)),90,.5,0,.8*(.62+.38*x));
  place(g.eng.hull,hullAt(cl(L.x,-26,4),-.5,side*5.5),26,.9,.62,.5*(.45+.55*load));

  // PROPELLERS
  const n=P.shaft,push=cl(Math.abs(P.T)/1e6),cav=cavS=slow('cav',(e.cav[0]+e.cav[1])/2,.25),turn=ss(.1,1.2,n),rush=turn*(.12+.5*f+.38*push);
  set(g.prop.beat.playbackRate,n,.1);set(g.prop.rush.gain,rush);set(g.prop.m1.gain,rush*.08);set(g.prop.rf.frequency,220+500*f+700*cav);set(g.prop.hiss.gain,.45*cav);set(g.prop.m2.gain,.05*cav);
  place(g.prop.sp,hullAt(-46,-3.2,cl(L.z,-3,3)),18,1,1,1);

  // SEA. Behind the walls and windows of a closed room the open sea is weaker too, like the water at the hull
  ear.begin(e.windX,e.windZ);const shut=mix(1,ear.room?ear.room.air:1,ear.inside);
  g.bed.forEach((q,i)=>{lv(q,shut*air*(.05+.46*sea)*mix(.45,1,lowDown)*V[1+i],.5);set(q.f.frequency,170+520*sea+160*V[2],.5)});
  g.far.forEach((q,i)=>lv(q,shut*air*(.03+.3*sea)*V[3-i],.6));
  g.lap.forEach((q,i)=>{lv(q,shut*air*lowDown*lowDown*(.045+.2*sea)*V[2+i],.5);set(q.f.frequency,(3200+3200*sea)*(1-.86*ear.inside),.5)});
  const work=slow('work',cl(hs*.12)*(.4+.6*sp),1.5);
  // THE SHIP IN THE WATER: bow, sides, stern and wake
  g.hull.step({t,dt,fast:e.tc||1,snap,under,wetK,P,hs,stations:e.stations,hit:e.hit,impact:e.impact,land:e.land});st.stress=Math.max(st.stress||0,g.hull.stress);
  // crests breaking out on the water around the listener
  if(!under&&high<140&&rnd()<dt*.75*ss(9,30,e.windTrue)){const a=rnd()*6.28,r=18+rnd()*110;W_.set(near.x+Math.cos(a)*r,0,near.z+Math.sin(a)*r);shot('wash','ocean',W_,16,1.1,0,shut*(.2+.45*sea)*(.4+.6*rnd()),.55+.4*rnd(),0,2600*(1-.8*ear.inside))}
  // the same heard from below: the dull rumble of a crest that breaks somewhere overhead, weaker with depth
  if(under&&depth_<30&&rnd()<dt*.6*ss(9,30,e.windTrue)){const a=rnd()*6.28,r=5+rnd()*45;W_.set(near.x+Math.cos(a)*r,0,near.z+Math.sin(a)*r);shot('wash','ocean',W_,16,1,1,(.16+.4*sea)*(.4+.6*rnd())*Math.exp(-depth_/14),.42+.25*rnd(),0,900)}

  // WIND felt at the camera: riding with the ship it is the apparent wind, in the free camera the true wind
  const kn=windS=slow('wind',e.free?e.windTrue:e.windShip,.4),w=Math.pow(cl(kn/48,0,1.25),1.45),up=mix(.8,1.12,ss(0,40,high))*air;
  g.wind.forEach((q,i)=>{lv(q,(.015+.62*w)*up*V[i],.35);set(q.f.frequency,130+11*kn+90*V[2+i],.4)});g.gust.forEach((q,i)=>{lv(q,.5*w*up*V[3-i]*V[1+i],.4);set(q.f.frequency,260+17*kn*V[i],.5)});
  // wires and masts sing at a pitch set by wind speed over thickness (0.2 x speed / diameter)
  const top=hullAt(6,20,0),sing=ss(17,44,e.windShip);g.wire.forEach(q=>{set(q.f.frequency,cl(.2*e.windShip*.5144/.011*q.k*(.9+.1*V[1]),90,2400),.5);set(q.g.gain,sing*q.d()*1.5/q.k,.5)});place(g.mast,top,20,1,0,.5);

  // RAIN AND THUNDER
  // Rain changes its character with its strength: a drizzle is a thin, dull whisper, steady rain a soft hiss, and only a downpour adds the deep rush of water on water.
  // It comes and goes slowly and unevenly, as showers do
  const rain=slow('rain',cl(e.rain),2.5),wet_=Math.pow(rain,.9)*mix(1,V[0]*V[3],.8);g.rain.forEach((q,i)=>{lv(q,wet_*(under?.06:.25*mix(.7,1,lowDown))*V[i],.6);set(q.f.frequency,under?2000:1500+3300*rain*V[2],.6)});
  g.pour.forEach((q,i)=>{lv(q,under?0:.17*ss(.35,1,rain)*wet_*V[1+i],.8);set(q.f.frequency,520+420*rain,.8)});
  place(g.deck,hullAt(cl(L.x,-50,46),7,cl(L.z,-6,6)),13,1.1,0,.29*wet_,1800+3600*rain);
  if(e.flash>flash+.25&&e.flash>.3){const km=e.bolt?5.2+rnd()*2.5:6+rnd()*7,b=e.flashDir;R_.normalize();const pan=cl((Math.sin(b)*R_.x-Math.cos(b)*R_.z)*.6,-.6,.6),lv=(e.bolt?.42:.26)*(.75+.35*rnd())/(1+(km-5)*.13);
   (st.far||(st.far=[])).push({at:t+km*1000/343,lv,pan,km})}flash=e.flash;
  if(st.far&&st.far.length&&t>=st.far[0].at){const h=st.far.shift(),q=shot('thunder','weather',null,1,1,0,h.lv*(under?.25:1),.82+.25*rnd(),0,under?200:2200/(1+h.km*.35));if(q)q.p.pan.setValueAtTime(h.pan,t)}

  // SHIP: only close to it
  const mid=hullAt(cl(L.x,-46,28),4,cl(L.z,-5,5));place(g.hum,mid,7,1.7,.3,.42);place(g.gen,hullAt(-14,9,side*4),9,1.5,.3,.3);place(g.shake,mid.copy(hullAt(cl(L.x,-46,28),0,side*4)),10,1.5,.5,.85*load*(.4+.6*x));
  if(dist<45){if(t>nextM){nextM=t+9+rnd()*26;const k=rnd(),p=hullAt(-34+rnd()*46,3+rnd()*5,cl(L.z,-5,5));k<.4?shot('pump','hull',p,9,1.5,.3,.2,.85+.3*rnd()):k<.7?shot('valve','hull',p,8,1.6,.1,.13,.8+.3*rnd()):shot('clunk','hull',p,9,1.5,.4,.2,.75+.4*rnd())}
   const bend=(Math.abs(P.dr-dr0)*.8+Math.abs(P.dp-dp0)*3)/dt/(e.tc||1);st.stress=Math.max((st.stress||0)*Math.exp(-dt/1.2),cl(bend*4));
   if(t>nextC&&st.stress>.12&&rnd()<dt*st.stress*1.3){nextC=t+1.5+rnd()*5;shot('creak','hull',hullAt(cl(L.x+(rnd()-.5)*24,-48,46),5,cl(L.z,-5,5)),9,1.4,.4,.12+.3*st.stress,.7+.5*rnd(),rnd()*.4)}}dr0=P.dr;dp0=P.dp;

  // SHORE AND REEF: tries one point near the listener each time and remembers the best shallow one
  {const a=rnd()*6.28,r=Math.pow(rnd(),1.4)*260,X=near.x+Math.cos(a)*r,Z=near.z+Math.sin(a)*r,z=bed(X,Z),ds=Math.hypot(shoreP.x-near.x,shoreP.z-near.z);if(z!==null&&z>-2.2&&z<.6&&(r<ds||ds>300)){shoreP.set(X,0,Z)}const has=Math.hypot(shoreP.x-near.x,shoreP.z-near.z)<320&&shoreP.lengthSq()>0?1:0;shoreW=slow('shore',has,1.5);}
  const set_=.45+.55*Math.pow(.5+.5*Math.sin(t*.72+Math.sin(t*.13)*2),2);place(g.shore,W_.copy(shoreP),38,.9,.1,shoreW*(.1+.42*sea)*set_*V[0]);set(g.shoref.frequency,500+1300*set_,.3);
  // UNDER WATER. Sound runs far and from all sides, so distance and direction matter less; low notes of engine and propellers carry best.
  // Close below the surface the sea's own mirror image weakens low notes, so they fill out over the first metres of depth.
  if(wetK>0){const W=g.W,dp=Math.max(0,depth_),full=.5+.5*ss(0,7,dp),pl=(s,p,ref,v,cap=9000)=>{const x=p.x-near.x,y=p.y-near.y,z=p.z-near.z,d=Math.hypot(x,y,z);lv(s,v*ref/(ref+.62*Math.max(0,d-ref*.4)));set(s.f.frequency,Math.min(cap,2.2e6/(d+190)));set(s.p.pan,cl((x*R_.x+y*R_.y+z*R_.z)/Math.hypot(d,ref*.7)*.4,-1,1));return d};
   W.hush.forEach((q,i)=>{lv(q,(.34+.22*sea+.12*ss(5,60,dp))*V[1+i],.4);set(q.f.frequency,120-45*ss(3,50,dp),.5)});
   W.move.forEach((q,i)=>{lv(q,(.10+.16*sea)*(1-.55*ss(4,45,dp))*V[3-i],.5);set(q.f.frequency,620-330*ss(2,40,dp),.5)});
   W.over.forEach((q,i)=>{lv(q,(.02+.3*sea)*Math.exp(-dp/16)*V[2+i],.4);set(q.f.frequency,520-240*ss(1,25,dp),.5)});
   W.rain.forEach((q,i)=>lv(q,.08*wet_*Math.exp(-dp/40)*V[i],.4));
   for(const q of W.es)set(q.s.playbackRate,rpm/700*q.k*(1+.0012*Math.sin(t*.37+q.k*9)),.1);
   set(W.lines.gain,.2+.62*load);set(W.grind.gain,(.14+.75*load)*V[4]);pl(W.eng,hullAt(cl(L.x,-26,4),-2,cl(L.z,-4,4)),42,.78*full);
   pl(W.gen,hullAt(cl(L.x,-30,20),-2,cl(L.z,-4,4)),22,.2);W.res.forEach((q,i)=>set(q.a.gain,q.d()*(.15+.85*load*(.4+.6*x)+.35*work+.8*(st.stress||0))*1.5,.4));pl(W.ring,hullAt(cl(L.x,-46,40),-2,cl(L.z,-4,4)),20,.5*full);
   const th=turn*(.16+.5*push+.4*f),ru=turn*(.05+.3*f+.4*push);set(W.beat.playbackRate,n,.1);set(W.throb.gain,th*1.5);set(W.b1.gain,th*.55);set(W.rush.gain,ru);set(W.b2.gain,ru*.2);set(W.rf.frequency,190+300*f+260*cav);set(W.crack.gain,.7*cav);set(W.b3.gain,.07*cav);set(W.cf.frequency,900+500*cav);
   pl(W.prop,hullAt(-46,-3.2,cl(L.z,-3,3)),30,1.05*(.65+.35*full))}
  else for(const q of g.Wall||(g.Wall=Object.values(g.W).flat().filter(q=>q&&q.to)))lv(q,0);
  // both sets are never at full loudness together; the last of the sound from the air is dull
  {const dry=wetK<1;if(dry)airZ=-1;else if(airZ<0)airZ=t;const on=dry||t<airZ+1;if(on!==airOn){airOn=on;if(on)g.airG.connect(g.low);else g.airG.disconnect(g.low)}}
  set(g.airG.gain,Math.cos(wetK*Math.PI/2),.05);set(g.watG.gain,Math.sin(wetK*Math.PI/2),.05);set(g.wet.frequency,18000*Math.pow(.028,wetK),.05);
  for(const k in CATS){const v=vol[k]*vol[k]*CATS[k][2];set(g.cat[k].gain,v,.1);set(g.wcat[k].gain,v,.1)}{const v=vol.master*vol.master*ALL;set(g.wm.gain,v*.4,.1);set(g.master.gain,v*.62,.1)}
  Object.assign(st,{rpm,load,cav,kn,rain,under,dist,shots:g.pool.filter(q=>q.end>t).length,blows:g.waves.filter(q=>q.end>t).length,falls:g.falls.filter(q=>q.end>t).length,water:g.hull.state})};

 // SWITCHING ON, MUTING, HIDING THE TAB. The players keep their place, so nothing restarts; the picture's state is applied in silence, then faded in.
 let quiet=true,sleep=0;const fade=(v,tc)=>{const p=G.out.gain;p.cancelScheduledValues(t);p.setTargetAtTime(v,t,tc)};
 const live=()=>mode==='on'&&!document.hidden;
 const wake=()=>{if(!ctx){try{ctx=new(window.AudioContext||window.webkitAudioContext)({latencyHint:'balanced'})}catch(_){mode='none';return}clock=()=>ctx.currentTime}clearTimeout(sleep);if(ctx.state!=='running'&&ctx.resume)ctx.resume().catch(()=>{})};
 const hush=()=>{if(!ctx)return;t=clock();if(G)fade(0,.07);quiet=true;clearTimeout(sleep);sleep=setTimeout(()=>{if(!live()&&ctx.suspend)ctx.suspend().catch(()=>{})},700)};
 const toggle=()=>{if(mode==='none')return;if(mode==='on'){mode='off';hush()}else{mode='on';wake()}save()};
 // browsers allow sound only after the player has done something on the page
 const first=e=>{if(mode!=='wait'&&!(mode==='on'&&ctx&&ctx.state==='suspended'&&live()))return;if(e.type==='keydown'&&(e.key==='m'||e.key==='M'))return;mode='on';wake()};
 for(const k of['pointerup','keydown','touchend'])addEventListener(k,first,true);
 addEventListener('keydown',e=>{if((e.key==='m'||e.key==='M')&&!e.repeat&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&!(e.target.matches&&e.target.matches('input:not([type=range]):not([type=checkbox]),select,textarea')))toggle()});
 document.addEventListener('visibilitychange',()=>{if(mode!=='on')return;if(document.hidden)hush();else wake()});
 // levels in the developer menu
 {const d=document.createElement('details'),b=document.createElement('button'),L=[['master','All sound'],...Object.entries(CATS).map(([k,v])=>[k,v[0]]),['ui','Interface']].map(([k,n])=>LEVEL(n,{v:k},()=>vol[k],v=>{vol[k]=v;save()}));
  d.id='mixer';d.innerHTML='<summary>Sound levels</summary>';b.type='button';b.textContent='Default levels';b.onclick=()=>{plain();for(const l of L)l.show();save()};d.append(...L,b);$('dev').insertBefore(d,$('bench'))}

 return{state:st,ship,vol,ALL,get mode(){return mode},get ctx(){return ctx},get graph(){return G},get ready(){return maker.ready},toggle,
  // for tests: use a given audio context and clock
  attach(c,k){ctx=c;clock=k;mode='on';while(!maker.tick(50));},
  // still: the game is paused. The sounds of the world fade out and come back; music and interface are not part of this
  update(e,still){if(!maker.ready){maker.tick(document.hidden?20:2.5);return}if(!ctx||!live()||ctx.state!=='running'&&!(ctx instanceof OfflineAudioContext))return;
   if(still){if(!quiet){t=clock();fade(0,.09);quiet=true}return}
   t=clock();if(!bank){bank=maker.bank;G=build()}if(last>=0&&t-last<.05&&!quiet)return;dt=last<0||quiet?.05:cl(t-last,.01,.2);last=t;snap=quiet;step(e());if(quiet){quiet=false;snap=false;fade(1,.55)}}}};
