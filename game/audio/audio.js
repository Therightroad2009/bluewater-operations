// The sound of the ship and the sea. Reads the simulation twenty times a second and never writes to it.
// The sounds of the interface are apart from all this: audio/ui/interface.js. Only their level and the mute key are shared. The levels are set in ui/settings.js.
// Everything runs on a fixed set of players and filters made once; settings glide, nothing is rebuilt. See sounds.js for the sounds themselves.
window.AUDIO=function(o){const{cam,hullRoot,bed}=o,ship=SHIPSOUND(o.vessel),ear=WATEREAR({cam,hullRoot,ship}),$=i=>document.getElementById(i),cl=(v,l=0,h=1)=>Math.max(l,Math.min(h,v)),ss=(a,b,v)=>{v=cl((v-a)/(b-a));return v*v*(3-2*v)},mix=(a,b,t)=>a+(b-a)*t,rnd=Math.random;
 // name, start value of the slider, and how loud 100 % is. The last numbers are the levels Alcon chose by ear on 2026-12-28 (85, 85, 50, all sound 75 %), made the new 100 %
 const CATS={engine:['Engine',1,.7225],ocean:['Sea and hull water',1,.7225],wind:['Wind',1,.25],weather:['Rain and thunder',1,1],hull:['Ship machinery',1,1],other:['Reef and shore',1,1]},ALL=.5625,vol={},plain=()=>{for(const k in CATS)vol[k]=CATS[k][1];vol.master=vol.ui=1};plain();
 let wetK=0,airOn=true,airZ=-1;let ctx=null,clock=null,mode='wait',bank=null,G=null,snap=false,last=-1,t=0,dt=.05;const maker=SOUNDS.maker();
 const save=()=>{try{localStorage.setItem('cw-sound',JSON.stringify({n:3,vol,off:mode==='off'}))}catch(_){}};
 // n: changes when 100 % means another loudness (last in 0.11.1); levels saved before that start again at the defaults
 try{const s=JSON.parse(localStorage.getItem('cw-sound')||'null');if(s){if(s.n===3)for(const k in vol)if(s.vol&&s.vol[k]>=0)vol[k]=Math.min(1,s.vol[k]);if(s.off)mode='off'}}catch(_){}

 // a setting glides to its new value; a change too small to hear is skipped
 const set=(p,v,tc=.12)=>{if(!isFinite(v))return;const w=p.w_;if(w!==undefined&&!snap&&Math.abs(v-w)<=Math.abs(w)*.004+1e-5)return;p.w_=v;if(snap){p.cancelScheduledValues(t);p.setValueAtTime(v,t)}else p.setTargetAtTime(v,t,tc)};
 // a group that has been silent for a while is unplugged, so that it costs nothing; its loudness is at zero, so this cannot click
 const lv=(q,v,tc)=>{v*=q.w===1?wetK:1-wetK;set(q.g.gain,v,tc);if(Math.abs(v)<4e-4){if(q.z<0)q.z=t;else if(q.on&&t>q.z+2){q.p.disconnect();q.on=false}}else{q.z=-1;if(!q.on){q.p.connect(q.to);q.on=true}}};
 // slow natural variation, never repeating
 const drift=(speed,lo,hi)=>{const p=[rnd()*99,rnd()*99,rnd()*99],q=speed*(.85+.3*rnd());return()=>lo+(hi-lo)*(.5+.5*(Math.sin(t*q+p[0])*.5+Math.sin(t*q*1.73+p[1])*.3+Math.sin(t*q*3.11+p[2])*.2))};

 // positions and filters need a new value every 3 thousandths of a second, not for every sample: far less work for the sound thread
 const coarse=p=>{try{p.automationRate='k-rate'}catch(_){}};
 const build=()=>{const c=ctx,out=c.createGain(),gain=(to,v=1)=>{const g=c.createGain();g.gain.value=v;g.connect(to);return g},filt=(to,type,f,q=.7)=>{const b=c.createBiquadFilter();b.type=type;b.frequency.value=f;b.Q.value=q;coarse(b.frequency);b.connect(to);return b};
  const src=(b,to,rate=1,at=0)=>{const s=c.createBufferSource();s.buffer=b;s.loop=true;s.playbackRate.value=rate;s.connect(to);s.start(t,at%b.duration);return s};
  out.gain.value=0;wire(out);
  // final stage: gentle levelling, then a rounded ceiling so that nothing can clip
  const sh=c.createWaveShaper(),cv=new Float32Array(2049);for(let i=0;i<2049;i++){const x=(i/1024-1)*1.5,a=Math.abs(x);cv[i]=Math.sign(x)*(a<.6?a:.6+.34*Math.tanh((a-.6)/.34))}sh.curve=cv;sh.connect(out);
  const pre=gain(sh,1/1.5),cmp=c.createDynamicsCompressor();squeeze(cmp);cmp.knee.value=10;cmp.attack.value=.07;cmp.release.value=.8;cmp.connect(pre);
  const low=filt(cmp,'highpass',42),airG=gain(low,1),wet=filt(airG,'lowpass',18000,.5),master=gain(wet,1),shellF=filt(master,'lowpass',20000,.5),shell=gain(shellF,1),cat={},wcat={},icat={};
  // THE CLOSED BRIDGE. All that is outside passes through one wall of steel and thick glass (shell): weaker, and only the deep part of it. What is inside goes around it (icat)
  for(const k in CATS){const v=vol[k]*vol[k]*CATS[k][2];cat[k]=gain(shell,v);icat[k]=gain(master,v)}const wall=shell;
  // UNDER WATER there is a second, separate set of sounds with its own loudness control and a long, dark echo of the open sea
  const watG=gain(low,0),wm=gain(watG,1),wsum=gain(wm,1),echo=c.createConvolver(),ir=c.createBuffer(2,Math.round(c.sampleRate*1.9),c.sampleRate);for(let k=0;k<2;k++){const x=ir.getChannelData(k);let a=0,b=0;for(let i=0;i<x.length;i++){const s=i/c.sampleRate,q=.13*Math.exp(-s*1.1)+.012;a+=((rnd()*2-1)-a)*q;b+=(a-b)*q;x[i]=b*Math.exp(-s*3.3)*Math.min(1,s/.03)}}echo.buffer=ir;const ew=gain(wm,.85);echo.connect(ew);wsum.connect(echo);for(const k in CATS)wcat[k]=gain(wsum,vol[k]*vol[k]*CATS[k][2]);
  // a place in the world: loudness, muffling and left-right position
  const spot=(k)=>{const p=c.createStereoPanner();coarse(p.pan);const f=filt(p,'lowpass',8000,.5),g=gain(f,0);p.connect(cat[k]);return{g,f,p,in:g,to:cat[k],on:true,z:-1}};
  // THE HISS: the bright part of all water that sounds without a pause. The single blows, bursts and falls of water do not pass here
  const thin=c.createBiquadFilter();thin.type='highshelf';thin.frequency.value=900;thin.connect(cat.ocean);
  // a pair of players left and right for sound that has no single place
  const wide=(k,b,type,f,q,w,rate=1)=>[-.8,.8].map((x,i)=>{const p=c.createStereoPanner(),to=w===3?thin:(w===1?wcat:w===2?icat:cat)[k];coarse(p.pan);p.pan.value=x;p.connect(to);const g=gain(p,0),fl=filt(g,type,f,q);src(b,fl,rate*(1+i*.013),b.duration*(.13+i*.49));return{g,f:fl,p,to,on:true,z:-1,w}});
  const inner=k=>{const q=spot(k);q.p.disconnect();q.to=icat[k];q.p.connect(q.to);return q};
  const wspot=k=>{const q=spot(k);q.p.disconnect();q.to=wcat[k];q.p.connect(q.to);q.w=1;return q};
  const B=bank,g={out,cmp,cat,wcat,icat,shell:wall,shellF,master,low,wet,airG,watG,wm,pre,thin};airOn=true;airZ=-1;
  // two engines, each fading between three speed ranges; a splitter separates body and rattle
  const E=g.eng={tone:null,srcs:[]};E.air=spot('engine');E.hull=spot('engine');E.sum=c.createGain();E.tone=filt(E.air.in,'lowpass',500,.6);E.sum.connect(E.tone);E.low=filt(E.hull.in,'lowpass',240,.6);E.sum.connect(E.low);
  E.body=gain(E.sum,0);E.knock=gain(E.tone,0);
  for(const[k,n]of[['idle',420],['mid',690],['high',1000]])for(let i=0;i<2;i++){const sp=c.createChannelSplitter(2),a=gain(E.body,0),b=gain(E.knock,0);sp.connect(a,0);sp.connect(b,1);E.srcs.push({s:src(B[k],sp,1,B[k].duration*(.37*i)),a,b,n,i})}
  E.breath=gain(E.air.in,0);src(B.pink,filt(filt(E.breath,'lowpass',420,.5),'highpass',120,.6),.9,2);
  E.turbo=[2350,2980].map((f,i)=>{const a=gain(E.air.in,0),b=filt(a,'bandpass',f,1.6);src(B.pink,b,1,5+i*3);return{g:a,f:b}});
  // felt inside through steel and rubber mounts: only the lowest notes
  E.room=inner('engine');E.sum.connect(filt(E.room.in,'lowpass',120,.6));
  // propellers: broad rush and the hiss of cavitation, both pulsing as the blades pass
  const P=g.prop={sp:spot('engine')};P.rush=gain(P.sp.in,0);P.rf=filt(P.rush,'lowpass',420,.6);src(B.pink,P.rf,.9,1);P.hiss=gain(P.sp.in,0);src(B.water,filt(P.hiss,'highpass',500,.5),1.15,3);P.beat=src(B.blade,P.m1=gain(P.rush.gain,0),0);P.beat.connect(P.m2=gain(P.hiss.gain,0));
  // sea
  g.bed=wide('ocean',B.pink,'lowpass',400,.4,3);g.far=wide('ocean',B.pink,'bandpass',260,.5,3);g.lap=wide('ocean',B.water,'lowpass',2600,.4,3);
  // wind over the sea, and in the masts and wires
  g.wind=wide('wind',B.pink,'lowpass',300,.5);g.gust=wide('wind',B.pink,'bandpass',500,.7);g.mast=spot('wind');g.wire=[1,1.52,2.31].map((k,i)=>{const a=gain(g.mast.in,0),b=filt(a,'bandpass',300*k,11);src(B.pink,b,1,4*i+1);return{g:a,f:b,k,d:drift(.35,.15,1)}});
  // rain on the sea and on the deck, each in several strengths that fade into one another
  g.rain=[['drizzle',7500],['rainsea',7000],['downpour',5200]].map(([n,f])=>wide('weather',B[n],'lowpass',f,.4));g.deck=['deckfew','deckmany'].map(n=>{const q=spot('weather');src(B[n],q.in);return q});g.runoff=spot('weather');src(B.run,g.runoff.in,1.35,3);
  // inside the bridge: air conditioning, rain on roof and glass, wind as a hum, its whistle at an edge in a storm
  const I=g.I={};I.vent=wide('hull',B.vent,'lowpass',2600,.5,2);I.taps=wide('weather',B.taps,'lowpass',900,.5,2);I.patter=wide('weather',B.patter,'lowpass',700,.5,2);I.wind=wide('wind',B.pink,'bandpass',190,.9,2);I.edge=wide('wind',B.pink,'bandpass',720,7,2);I.all=Object.values(I).flat();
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
  const voices=n=>Array.from({length:n},()=>{const f=filt(master,'lowpass',8000,.5),p=c.createStereoPanner(),a=(coarse(p.pan),gain(p,0));p.connect(f);return{f,p,g:a,end:-1,to:f}});g.pool=voices(12);g.waves=voices(14);g.sky=voices(4);g.falls=voices(20);
  // thrown water comes back a little from the hull, the waves and the superstructure: a few early returns left and right and a short bright tail
  {const n=Math.round(c.sampleRate*.75),b=c.createBuffer(2,n,c.sampleRate);for(let k=0;k<2;k++){const x=b.getChannelData(k);let a=0;for(let i=0;i<n;i++){const s=i/c.sampleRate;a+=((rnd()*2-1)-a)*(.18+.5*Math.exp(-s*6));x[i]=s<.018?0:a*Math.exp(-s*7.5)*Math.min(1,(s-.018)/.03)*.5}for(let j=0;j<7;j++)x[Math.round(c.sampleRate*(.019+.021*j+.009*rnd()+k*.004))]+=(rnd()<.5?-1:1)*2.2*Math.exp(-j*.38)}const v=c.createConvolver();v.buffer=b;v.connect(gain(cat.ocean,.5));g.echo=v;
   // the water along the hull has the same echo
   g.along=gain(thin,1);thin.connect(gain(v,.55))}
  // the falls of the bow have places of their own: in a rough sea the many small blows would take them all, and a heavy fall stayed silent
 
  // the ship in the water: a system of its own (audio/water)
  g.hull=HULLSOUND({ship,ear,kit:{gain,src,spot:k=>{const q=spot(k);q.p.disconnect();q.to=g.along;q.p.connect(q.to);return q},wspot,lv,set,drift,bank:B,wet:sub,shot:(k,cat,h,v,rate,late,cap)=>fire(g.waves,k,cat,h,v,rate,late,cap),fall:(k,cat,h,v,rate,late,cap)=>fire(g.falls,k,cat,h,v,rate,late,cap)}});
  return g};

 // LISTENER. Level falls with distance, air and water dull the sound, and the surface between two media lets little through.
 const R_=new THREE.Vector3(),F_=new THREE.Vector3(),U_=new THREE.Vector3(),W_=new THREE.Vector3(),L=new THREE.Vector3();let under=0;
 // ref: distance up to which it is at full level; roll: how fast it falls; wet: 1 in the water, 0 in the air, between: a hull in both
 const hear=(p,ref,roll,wet)=>{const x=p.x-cam.position.x,y=p.y-cam.position.y,z=p.z-cam.position.z,d=Math.hypot(x,y,z),r=ref*(under?1.6:1),n=1/(d||1);let g=r/(r+roll*Math.max(0,d-r*.5)),lp=under?2.4e6/(d+130):2.4e6/(d+110);
  const through=under?wet:1-wet;g*=.12+.88*through;lp=Math.min(lp,mix(under?380:520,20000,through*through));
  const back=Math.max(0,-(x*F_.x+y*F_.y+z*F_.z)*n)*d/(d+ref);lp*=1-.4*back;g*=1-.12*back;if(under)lp=Math.min(lp,5200);
  return{room:0,g,lp:cl(lp,60,16000),pan:cl((x*R_.x+y*R_.y+z*R_.z)/Math.hypot(d,ref*.4)*(under?.45:.85),-1,1),d}};
 // a turn of the camera or a step to another view is a glide of about a third of a second, never a jump
 const place=(s,p,ref,roll,wet,g,cap=16000)=>{const h=hear(p,ref,roll,wet);lv(s,g*h.g,.16);set(s.f.frequency,Math.min(cap,h.lp),.16);set(s.p.pan,h.pan,.16);return h};
 // the same for a place on the ship while the listener is under water: sound carries far there and comes from everywhere
 const sub_={g:0,lp:0,pan:0,d:0},sub=(x,y,z,ref)=>{const p=hullAt(x,y,z),a=p.x-cam.position.x,b=p.y-cam.position.y,c=p.z-cam.position.z,d=Math.hypot(a,b,c);sub_.g=ref/(ref+.62*Math.max(0,d-ref*.4));sub_.lp=2.2e6/(d+190);sub_.pan=cl((a*R_.x+b*R_.y+c*R_.z)/Math.hypot(d,ref*.7)*.4,-1,1);sub_.d=d;return sub_};
 // one short sound from a pool of voices. h: how it is heard (loudness, brightest note, direction, distance); never the same variation twice in a row
 const fire=(pool,k,cat,h,lv,rate=1,late=0,cap=16000)=>{if(lv<.004)return null;const q=pool.find(q=>q.end<t);if(!q)return null;const a=bank[k],b=a[a.last_=((a.last_||0)+1+(rnd()*(a.length-1)|0))%a.length],at=t+.01+late+Math.min(1.6,h.d/(under?1480:343)),len=b.duration/rate;
  const bus=under?G.wcat:h.room?G.icat:G.cat,lp=under?Math.min(h.lp,1500):h.lp;if(q.cat!==cat||q.bus!==bus){q.f.disconnect();q.f.connect(bus[cat]);if(cat==='ocean'&&bus===G.cat)q.f.connect(G.echo);q.cat=cat;q.bus=bus}
  for(const[pr,v]of[[q.g.gain,lv],[q.f.frequency,Math.min(cap,lp)],[q.p.pan,h.pan]]){pr.cancelScheduledValues(t);pr.setValueAtTime(v,t)}
  // long falls of water strike as brightly as ever, but what follows grows duller, so that it does not end as a hiss
  if(pool===G.falls&&!under)q.f.frequency.setTargetAtTime(Math.min(cap,lp)*.2,at+.3,.45);
  const s=ctx.createBufferSource();s.buffer=b;s.playbackRate.value=rate;s.connect(q.g);s.start(at);s.onended=()=>s.disconnect();q.end=at+len+.05;return q};
 const shot=(k,cat,p,ref,roll,wet,g,rate,late,cap=16000)=>{const h=p?hear(p,ref,roll,wet):{g:1,lp:cap,pan:0,d:0};return fire(G.pool,k,cat,h,g*h.g,rate,late,cap)};

 // state that follows the ship with its own inertia
 let rpm=400,load=0,cavS=0,flash=0,nextM=8,nextC=0,windS=0,shoreW=0,depth_=0,dr0=0,dp0=0;const shoreP=new THREE.Vector3(),st={},own={};
 const slow=(k,v,tc)=>own[k]=own[k]===undefined||snap?v:own[k]+(v-own[k])*(1-Math.exp(-dt/tc));
 const hullAt=(x,y,z)=>hullRoot.localToWorld(W_.set(x,y,z)),vary=[drift(.23,.7,1.15),drift(.31,.6,1.2),drift(.17,.55,1.25),drift(.27,.6,1.2),drift(.9,.75,1.15),drift(1.1,.7,1.2)];

 const step=e=>{const P=e.P,g=G,hs=e.hs,near=cam.position;ear.begin(e.windX,e.windZ);const inside=ear.inside;{const D_=e.depth||0;wetK=slow('wetK',ss(-.12,.3,D_),.09);if(wetK<.004)wetK=0;if(wetK>.996)wetK=1;const u=wetK>.5?1:0;if(u!==under&&last>=0&&!snap&&t>(st.dip||-9)+2){st.dip=t;under=u;shot('wash','ocean',null,1,1,0,.34,u?.55:.85,0,u?700:3000)}under=u;depth_=D_}R_.setFromMatrixColumn(cam.matrixWorld,0);cam.getWorldDirection(F_);U_.copy(near);L.copy(near);hullRoot.worldToLocal(L);
  const air=1-under,high=Math.max(0,near.y),lowDown=1/(1+high/70),sp=Math.abs(P.u)/14.4,sea=1-Math.exp(-hs/2.6),V=vary.map(f=>f());
  const side=Math.tanh(L.z/3.5),hx=cl(L.x,-50,50),dist=Math.hypot(L.x-hx,Math.max(0,Math.abs(L.z)-6.5),L.y<0?0:Math.max(0,L.y-14));

  // ENGINE SPEED AND LOAD, worked out from the shaft speed and thrust in physics.js. Turns per minute of the engine are a mapping:
  // idle 400 (estimate) to 1032 (published naval rating) at the shaft's top speed. Load is shaft torque as a share of the highest.
  const f=cl(P.shaft/3.9),dir=Math.sign(e.order),T=Math.max(0,P.T*dir),pw=T*Math.max(Math.abs(P.u),Math.sqrt(T/20300))/.62;
  // The heavy ship and her shafts need half a minute to follow an order; engines are heard to answer at once. So the sound goes most of the way to the ordered speed
  // within four to five seconds (Alcon's wish), gently at first like an engine that gathers speed, and the rest with the shafts. fo, lo: engine speed and load of a steady run at the ordered speed, measured with physics.js
  const o_=e.order/28,fo=o_<0?-1.39*o_:.97*o_,lo=o_<0?.1:.95*Math.pow(o_,1.87),pull=fo-f;
  rpm=slow('rpm',slow('rpm_',400+632*cl(mix(f,fo,.75)),.95),.95);load=slow('load',slow('load_',dir?cl(mix(pw/2.34e7/Math.max(f,.22),lo,.6)+.7*pull,.04,1.1):.04,.85),.85);const x=(rpm-400)/632;
  for(const q of g.eng.srcs){const r=rpm/q.n*(1+(q.i?.0045:-.003)+.0022*Math.sin(t*(.31+.24*q.i)));set(q.s.playbackRate,r,.1);const o=Math.log(rpm/q.n)/Math.log(1.55),w=Math.cos(cl(Math.abs(o))*Math.PI/2)||0,top=q.n===1000&&rpm>1000?1:w;// the second engine is a little further off: two equal ones would cancel each other in slow waves
   const own_=q.i?.3:1;set(q.a.gain,top*own_);set(q.b.gain,top*own_)}
  // more load: louder, a little brighter, more gas. All of it moves slowly; nothing here trembles
  set(g.eng.body.gain,.46+.5*load,.3);set(g.eng.knock.gain,.07+.36*Math.pow(load,1.2),.3);set(g.eng.tone.frequency,420+650*load+420*x,.3);set(g.eng.breath.gain,(.04+.20*load+.14*load*x)*V[4],.5);
  g.eng.turbo.forEach((q,i)=>{const on=i?ss(.5,.72,load):ss(.05,.5,load);set(q.g.gain,.030*on*(.4+.6*x),.6);set(q.f.frequency,(i?1900:1500)+900*x+300*load,.6)});
  place(g.eng.air,hullAt(-2,14.5,cl(L.z*.4,-5,5)),90,.5,0,.35*(.55+.45*x)*(1-.85*inside)); // good silencers point the exhaust away from the bridge
  place(g.eng.hull,hullAt(cl(L.x,-26,4),-.5,side*5.5),26,.9,.62,.24*(.45+.55*load)*(1-.85*inside));

  lv(g.eng.room,inside*(.06+.13*load));

  // PROPELLERS
  const n=P.shaft,push=cl(Math.abs(P.T)/1e6),cav=cavS=slow('cav',(e.cav[0]+e.cav[1])/2,.25),turn=ss(.1,1.2,n),rush=turn*(.06+.24*f+.2*push);
  set(g.prop.beat.playbackRate,n,.1);set(g.prop.rush.gain,rush);set(g.prop.m1.gain,rush*.05);set(g.prop.rf.frequency,220+420*f+420*cav);set(g.prop.hiss.gain,.3*cav);set(g.prop.m2.gain,.02*cav);
  place(g.prop.sp,hullAt(-46,-3.2,cl(L.z,-3,3)),18,1,1,1-.6*inside);

  // THE WALL between the bridge and everything outside
  {const w_=ear.room||{air:1,dull:20000};set(g.shell.gain,mix(1,w_.air,inside),.15);set(g.shellF.frequency,Math.exp(mix(Math.log(20000),Math.log(w_.dull),inside)),.15)}
  // the open sea, the rain and the wind come from all around, but a little more from where the wind blows: turn the camera and they turn with it
  const wv=Math.hypot(e.windX,e.windZ)||1,lean=-.28*Math.min(1,wv/9)*(R_.x*e.windX+R_.z*e.windZ)/wv*mix(1,.4,inside),at=i=>1+(i?lean:-lean);
  // the sea comes in waves: each side swells and falls off nearly to nothing, never at the same time as the other
  const roll=i=>.18+.82*Math.pow(.5+.5*Math.sin(t*(.83+.11*i)+i*2.1+1.6*Math.sin(t*(.21+.05*i)+i)),2.2);
  g.bed.forEach((q,i)=>{lv(q,at(i)*air*(.014+.09*sea)*mix(.45,1,lowDown)*V[1+i]*roll(i),.5);set(q.f.frequency,190+470*sea+130*V[2],.5)});
  g.far.forEach((q,i)=>lv(q,at(i)*air*(.009+.07*sea)*V[3-i]*roll(i),.6));
  g.lap.forEach((q,i)=>{lv(q,at(i)*air*lowDown*lowDown*(.014+.07*sea)*V[2+i]*roll(i),.5);set(q.f.frequency,3000+2600*sea,.5)});
  const work=slow('work',cl(hs*.12)*(.4+.6*sp),1.5);
  // THE SHIP IN THE WATER: bow, sides, stern and wake
  g.hull.step({t,dt,fast:e.tc||1,snap,under,wetK,P,hs,stations:e.stations,hit:e.hit,impact:e.impact,land:e.land});st.stress=Math.max(st.stress||0,g.hull.stress);
  // crests breaking out on the water around the listener
  if(!under&&high<140&&rnd()<dt*.75*ss(9,30,e.windTrue)){const a=rnd()*6.28,r=18+rnd()*110;W_.set(near.x+Math.cos(a)*r,0,near.z+Math.sin(a)*r);shot('wash','ocean',W_,16,1.1,0,(.2+.4*sea)*(.4+.6*rnd()),.5+.35*rnd(),0,2200)}
  // the same heard from below: the dull rumble of a crest that breaks somewhere overhead, weaker with depth
  if(under&&depth_<30&&rnd()<dt*.6*ss(9,30,e.windTrue)){const a=rnd()*6.28,r=5+rnd()*45;W_.set(near.x+Math.cos(a)*r,0,near.z+Math.sin(a)*r);shot('wash','ocean',W_,16,1,1,(.16+.4*sea)*(.4+.6*rnd())*Math.exp(-depth_/14),.42+.25*rnd(),0,900)}

  // WIND felt at the camera: riding with the ship it is the apparent wind, in the free camera the true wind
  const kn=windS=slow('wind',e.free?e.windTrue:e.windShip,.4),w=Math.pow(cl(kn/48,0,1.25),1.45),up=mix(.8,1.12,ss(0,40,high))*air;
  g.wind.forEach((q,i)=>{lv(q,at(i)*(.015+.62*w)*up*V[i],.35);set(q.f.frequency,130+11*kn+90*V[2+i],.4)});g.gust.forEach((q,i)=>{lv(q,at(i)*.46*w*up*V[3-i]*V[1+i],.5);set(q.f.frequency,260+17*kn*V[i],.5)});
  // wires and masts sing at a pitch set by wind speed over thickness (0.2 x speed / diameter)
  const top=hullAt(6,20,0),sing=ss(17,44,e.windShip);g.wire.forEach(q=>{set(q.f.frequency,cl(.2*e.windShip*.5144/.011*q.k*(.9+.1*V[1]),90,2400),.5);set(q.g.gain,sing*q.d()*1.1/q.k,.5)});place(g.mast,top,20,1,0,.5);

  // RAIN AND THUNDER
  // Rain changes its character with its strength: a drizzle is a thin whisper, steady rain a soft hiss with drops in it, a shower a deep broad rush. On the deck single drops
  // grow into drumming, and the water then runs off for a while after the rain. It comes and goes slowly and unevenly, as showers do, and gusts throw it about
  const rain=slow('rain',cl(e.rain),2.5),gust=mix(1,V[0]*V[3],.8)*(1+.25*w*(V[1]-1)),r1=ss(0,.12,rain)*(1-.55*ss(.3,.8,rain)),r2=ss(.1,.5,rain)*(1-.25*ss(.7,1,rain)),r3=ss(.4,1,rain),sky=under?0:mix(.72,1,lowDown);
  [.085*r1,.21*r2,.30*r3].forEach((v,k)=>g.rain[k].forEach((q,i)=>{lv(q,at(i)*sky*v*gust*V[(k+i)%4],.7);if(k)set(q.f.frequency,(k>1?3600:4800)+2400*rain*V[2],.7)}));
  {const p=()=>hullAt(cl(L.x,-50,46),7,cl(L.z,-6,6)),wet_=slow('soaked',rain,rain>(own.soaked||0)?6:28);place(g.deck[0],p(),13,1.1,0,.34*ss(0,.2,rain)*(1-.7*ss(.35,.8,rain))*gust,2600+3000*rain);place(g.deck[1],p(),13,1.1,0,.30*ss(.2,.9,rain)*gust,1900+2600*rain);
   place(g.runoff,hullAt(cl(L.x,-50,46),5,side*6),9,1.3,0,.16*ss(.25,.9,wet_),2400)}
  // Thunder: how far the flash was decides when it is heard, how sharp and how long. A bolt that is seen has its own distance (sky.js); a flash inside a cloud can be anywhere
  if(e.flash>flash+.25&&e.flash>.3){const km=e.bolt?(e.boltR||6000)/1000:2.6+11*Math.pow(rnd(),1.25),b=e.flashDir,k=km<4?'tclap':km<9?'troll':'tfar',v=(k==='tclap'?.95:k==='troll'?.62:.42)*(e.bolt?1:.8)*(.8+.35*rnd())*Math.pow(k==='tclap'?2.2/Math.max(2,km):k==='troll'?5/km:10/km,.6),q=st.far||(st.far=[]);
   q.push({at:t+km*1000/343,k,v,b,km});if(rnd()<.4)q.push({at:t+km*1000/343+3+5*rnd(),k:km<9?'troll':'tfar',v:v*.4,b:b+rnd()-.5,km:km+2});q.sort((a,b)=>a.at-b.at)}flash=e.flash;
  if(st.far&&st.far.length&&t>=st.far[0].at){const h=st.far.shift();fire(g.sky,h.k,'weather',{room:0,g:1,d:0,lp:under?200:9000,pan:cl((Math.sin(h.b)*R_.x-Math.cos(h.b)*R_.z)*.5,-.5,.5)},h.v*(under?.3:1),.88+.22*rnd())}

  // INSIDE THE BRIDGE. About as loud as a quiet office: the air conditioning is always there, a storm is a hum in the glass and a tapping on the roof
  {const I=g.I;I.vent.forEach((q,i)=>lv(q,.20*inside*(i?1:.92),.3));
   I.taps.forEach((q,i)=>lv(q,inside*at(i)*.72*ss(0,.25,rain)*(1-.6*ss(.4,.9,rain))*gust,.6));I.patter.forEach((q,i)=>{lv(q,inside*at(i)*.30*ss(.15,1,rain)*gust,.8);set(q.f.frequency,420+260*rain,.8)});
   const wi=Math.pow(cl(e.windShip/50,0,1.2),1.5);I.wind.forEach((q,i)=>{lv(q,inside*at(i)*.85*wi*V[i],.6);set(q.f.frequency,130+2.2*e.windShip*V[2+i],.8)});I.edge.forEach((q,i)=>{lv(q,inside*at(i)*.14*ss(24,52,e.windShip)*V[3-i]*V[1+i],.7);set(q.f.frequency,430+7.5*e.windShip*V[1+i],.9)})}

  // SHIP: only close to it
  const mid=hullAt(cl(L.x,-46,28),4,cl(L.z,-5,5));place(g.hum,mid,7,1.7,.3,.42);place(g.gen,hullAt(-14,9,side*4),9,1.5,.3,.3);place(g.shake,mid.copy(hullAt(cl(L.x,-46,28),0,side*4)),10,1.5,.5,.85*load*(.4+.6*x)*(1-.5*inside));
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
   W.rain.forEach((q,i)=>lv(q,.08*Math.pow(rain,.9)*gust*Math.exp(-dp/40)*V[i],.4));
   for(const q of W.es)set(q.s.playbackRate,rpm/700*q.k*(1+.0012*Math.sin(t*.37+q.k*9)),.1);
   set(W.lines.gain,.15+.44*load);set(W.grind.gain,(.14+.75*load)*V[4]);pl(W.eng,hullAt(cl(L.x,-26,4),-2,cl(L.z,-4,4)),42,.78*full);
   pl(W.gen,hullAt(cl(L.x,-30,20),-2,cl(L.z,-4,4)),22,.2);W.res.forEach(q=>set(q.a.gain,q.d()*(.15+.85*load*(.4+.6*x)+.35*work+.8*(st.stress||0))*1.5,.4));pl(W.ring,hullAt(cl(L.x,-46,40),-2,cl(L.z,-4,4)),20,.5*full);
   const th=turn*(.16+.5*push+.4*f),ru=turn*(.05+.3*f+.4*push);set(W.beat.playbackRate,n,.1);set(W.throb.gain,th*1.5);set(W.b1.gain,th*.55);set(W.rush.gain,ru);set(W.b2.gain,ru*.2);set(W.rf.frequency,190+300*f+260*cav);set(W.crack.gain,.7*cav);set(W.b3.gain,.07*cav);set(W.cf.frequency,900+500*cav);
   pl(W.prop,hullAt(-46,-3.2,cl(L.z,-3,3)),30,1.05*(.65+.35*full))}
  else for(const q of g.Wall||(g.Wall=Object.values(g.W).flat().filter(q=>q&&q.to)))lv(q,0);
  // both sets are never at full loudness together; the last of the sound from the air is dull
  {const dry=wetK<1;if(dry)airZ=-1;else if(airZ<0)airZ=t;const on=dry||t<airZ+1;if(on!==airOn){airOn=on;if(on)g.airG.connect(g.low);else g.airG.disconnect(g.low)}}
  set(g.airG.gain,Math.cos(wetK*Math.PI/2),.05);set(g.watG.gain,Math.sin(wetK*Math.PI/2),.05);set(g.wet.frequency,18000*Math.pow(.028,wetK),.05);
  for(const k in CATS){const v=vol[k]*vol[k]*CATS[k][2];set(g.cat[k].gain,v,.1);set(g.icat[k].gain,v,.1);set(g.wcat[k].gain,v,.1)}{const v=vol.master*vol.master*ALL;set(g.wm.gain,v*.4,.1);set(g.master.gain,v*.62,.1)}
  // Alcon's levels by place, 0.27.0: outside half as loud again but its hiss a quarter weaker than before, the closed bridge a quarter quieter, under water as it was
  {const out_=mix(1.5,1,wetK);set(g.pre.gain,mix(out_,.75,inside*(1-wetK))/1.5,.15);set(g.thin.gain,20*Math.log10(.75/1.5)*(1-inside)*(1-wetK),.15)}
  Object.assign(st,{rpm,load,cav,kn,rain,under,dist,shots:g.pool.filter(q=>q.end>t).length,blows:g.waves.filter(q=>q.end>t).length,falls:g.falls.filter(q=>q.end>t).length,water:g.hull.state,inside})};

 // SWITCHING ON, MUTING, HIDING THE TAB. The players keep their place, so nothing restarts; the picture's state is applied in silence, then faded in.
 let quiet=true,sleep=0,away=false;const way={device:'',layout:'stereo',night:false,focus:false,nodes:[]};const fade=(v,tc)=>{const p=G.out.gain;p.cancelScheduledValues(t);p.setTargetAtTime(v,t,tc)};
 const live=()=>mode==='on'&&!document.hidden&&!(way.focus&&away);
 const wake=()=>{if(!ctx){try{ctx=new(window.AudioContext||window.webkitAudioContext)({latencyHint:'balanced'})}catch(_){mode='none';return}clock=()=>ctx.currentTime;lead()}clearTimeout(sleep);if(ctx.state!=='running'&&ctx.resume)ctx.resume().catch(()=>{})};
 const hush=()=>{if(!ctx)return;t=clock();if(G)fade(0,.07);quiet=true;clearTimeout(sleep);sleep=setTimeout(()=>{if(!live()&&ctx.suspend)ctx.suspend().catch(()=>{})},700)};
 const toggle=()=>{if(mode==='none')return;if(mode==='on'){mode='off';hush()}else{mode='on';wake()}save()};
 // browsers allow sound only after the player has done something on the page
 const first=e=>{if(mode!=='wait'&&!(mode==='on'&&ctx&&ctx.state==='suspended'&&live()))return;if(e.type==='keydown'&&KEYS.is(e,'mute'))return;mode='on';wake()};
 for(const k of['pointerup','keydown','touchend'])addEventListener(k,first,true);
 addEventListener('keydown',e=>{if(KEYS.is(e,'mute')&&!e.repeat&&!(e.target.matches&&e.target.matches('input:not([type=range]):not([type=checkbox]),select,textarea')))toggle()});
 const turn=()=>{if(mode!=='on')return;if(live())wake();else hush()};document.addEventListener('visibilitychange',turn);for(const k of['blur','focus'])addEventListener(k,e=>{if(!e.isTrusted)return;away=k==='blur';if(way.focus)turn()});

 // THE WAY OUT, chosen in the settings. device: '' is the one the computer uses. layout: stereo, mono, 5.1, 7.1. night: loud things come closer to quiet ones. focus: silent while another window is in front.
 // The mix is made for two ears. For more loudspeakers it is spread: the middle gets what left and right share, the low one only the deep notes, and those behind a softer, later copy.
 // It is not a recording made for surround, and says so in the settings.
 const spread=(from,n)=>{const c=ctx,d=c.destination;d.channelCount=n;d.channelCountMode='explicit';d.channelInterpretation='discrete';const s=c.createChannelSplitter(2),m=c.createChannelMerger(n),G_=v=>{const g=c.createGain();g.gain.value=v;return g},F_=(t,f)=>{const b=c.createBiquadFilter();b.type=t;b.frequency.value=f;b.Q.value=.5;return b},all=[s,m];from.connect(s);
  [0,1].forEach(i=>{const g=G_(1);s.connect(g,i);g.connect(m,0,i);const mid=G_(.35);s.connect(mid,i);mid.connect(m,0,2);const f=F_('lowpass',90),q=G_(.4);s.connect(f,i);f.connect(q);q.connect(m,0,3);all.push(g,mid,f,q);
   for(let k=4+i,j=0;k<n;k+=2,j++){const l=c.createDelay(.1),h=F_('highpass',140),t=F_('lowpass',7500),v=G_(n>6?.42:.55);l.delayTime.value=.013+.011*j+.003*i;s.connect(l,i);l.connect(h);h.connect(t);t.connect(v);v.connect(m,0,k);all.push(l,h,t,v)}});m.connect(d);return all};
 const wire=from=>{for(const n of way.nodes)n.disconnect();way.nodes=[];from.disconnect();const d=ctx.destination,most=d.maxChannelCount||2,n=way.layout==='7.1'?8:way.layout==='5.1'?6:2;
  if(n>2&&most>=n){way.nodes=spread(from,n);return}try{if(!(ctx instanceof OfflineAudioContext)){d.channelCount=Math.min(2,most);d.channelInterpretation='speakers'}}catch(_){}
  if(way.layout==='mono'){const g=ctx.createGain();g.channelCount=1;g.channelCountMode='explicit';from.connect(g);g.connect(d);way.nodes=[g]}else from.connect(d)};
 const squeeze=p=>{p.threshold.value=way.night?-30:-13;p.ratio.value=way.night?5:2};
 const lead=()=>{if(ctx&&ctx.setSinkId&&ctx.sinkId!==way.device)return ctx.setSinkId(way.device).then(()=>G&&wire(G.out)).catch(()=>{})};
 const route=o=>{Object.assign(way,o);if(!ctx)return;lead();if(G){wire(G.out);squeeze(G.cmp)}};

 // names of all levels for the settings; level(k, v) sets one
 return{state:st,ship,vol,ALL,NAMES:{master:'All sound',...Object.fromEntries(Object.entries(CATS).map(([k,v])=>[k,v[0]])),ui:'Interface'},level(k,v){vol[k]=v;save()},plain(){plain();save()},route,get most(){return ctx?ctx.destination.maxChannelCount:0},get mode(){return mode},get live(){return live()},get ctx(){return ctx},get graph(){return G},get ready(){return maker.ready},toggle,
  // for tests: use a given audio context and clock
  attach(c,k){ctx=c;clock=k;mode='on';while(!maker.tick(50,true));},
  // still: the game is paused. The sounds of the world fade out and come back; music and interface are not part of this
  update(e,still){if(!maker.ready){maker.tick(document.hidden?20:2.5);return}if(!ctx||!live()||ctx.state!=='running'&&!(ctx instanceof OfflineAudioContext))return;
   if(still){if(!quiet){t=clock();fade(0,.09);quiet=true}return}
   t=clock();if(!bank){bank=maker.bank;G=build()}if(last>=0&&t-last<.05&&!quiet)return;dt=last<0||quiet?.05:cl(t-last,.01,.2);last=t;snap=quiet;step(e());if(quiet){quiet=false;snap=false;fade(1,.55)}}}};
