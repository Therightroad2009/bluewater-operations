// The one source of environmental conditions: wind, waves, cloud, rain, visibility. Ocean, sky, spray, flag, wake and physics all read this.
// Weather runs on simulation time (so it follows time compression); gusts run on real time.
(function(root){
if(typeof module!=='undefined'&&!root.CLIMATE)root.CLIMATE=require('../content/maps/san-andres/climate.js');
const cl=(v,l=0,h=1)=>Math.max(l,Math.min(h,v)),mix=(a,b,t)=>a+(b-a)*t,ease=t=>{t=cl(t);return t*t*(3-2*t)},turn=(a,b,t)=>((a+(((b-a+540)%360+360)%360-180)*t)%360+360)%360;
// cover = share of the sky covered 0..1, gloom = continuous grey layer, storm, rain 0..1, vis km, wind kn, veer = wind shift from the mean direction, base and thick = cloud heights m, high = cirrus. EST values.
// Wind and veer count only for weather picked by hand; dynamic weather takes the wind from the climate of the month (climate.js).
const K=['cover','gloom','storm','rain','vis','wind','veer','base','thick','high','humid'];
// WHICH CLOUDS each weather is made of (EST, after the usual descriptions of cloud types). cs, cm, cl: small, medium, large cumulus; cb: storm clouds (cumulonimbus);
// sc: how much of the cover is layer cloud, soft: 0 rolls with gaps (stratocumulus) .. 1 an even sheet (stratus); ac: altocumulus; dev: how tall cumulus grow for their width;
// lb, lt: base and thickness of the layer cloud, m; fall: rain curtains to be seen below distant clouds; grp: how much the cumulus keep together in groups and lanes;
// as: how much of the middle cloud is a smooth sheet (altostratus); cv: cirrostratus veil; mb, mt: base and thickness of the middle cloud, hb: height of the cirrus, m.
// Heights within the levels of the World Meteorological Organization for the tropics: low to 2 km, middle 2 to 8 km, high 6 to 18 km (cloudatlas.wmo.int, table 6).
// FOG each weather brings (EST): fogc share of the area, fogv visibility in the middle of it (km), fogt height of its top (m), fogp 0 an even sheet .. 1 separate banks, fogk how much it keeps to the coast
const KF=['fogc','fogv','fogt','fogp','fogk'],NOFOG=[0,6,70,.7,.3],MISTS={mist:[.62,2.6,55,.45,.75],fog:[.95,.28,115,.3,.35],bank:[.60,.17,165,1,.1],lowcloud:[.75,1.7,210,.5,.3],drizzle:[.34,4.5,120,.6,.2],rain:[.45,3,170,.7,0],downpour:[.62,1.7,230,.75,0],storm:[.5,1.9,260,.9,0],shower:[.3,2.6,190,1,0]};
const KC=['cs','cm','cl','cb','sc','soft','ac','dev','lb','lt','fall','grp','as','cv','mb','mt','hb'];K.push(...KC,...KF);
const FORM={clear:[.5,.1,0,0,0,0,.08,.8,1400,300,0,1,.1,.12,5400,300,11000],few:[.55,.28,.04,0,0,0,.16,.9,1500,350,0,1,.15,.2,5200,380,10800],scattered:[.6,.55,.15,0,0,0,.4,1.1,1500,400,0,1,.25,.3,4700,480,10600],broken:[.4,.5,.4,0,.5,.1,.52,1,1250,520,0,.8,.45,.4,4300,620,10400],overcast:[.2,.3,.25,0,.97,.35,.55,.9,900,750,0,.4,.8,0,3700,850,10000],
 shower:[.35,.55,.7,.5,.2,.1,.36,1.7,1500,450,.9,.9,.35,.45,5600,650,11200],drizzle:[0,.2,.1,0,1,.75,0,.8,650,900,.15,.3,.8,0,3600,800,10000],rain:[.2,.2,.25,.1,1,.5,0,1.1,560,1400,.4,.3,.9,0,3600,900,10000],downpour:[.2,.3,.4,.5,1,.35,0,1.5,480,1900,.8,.3,.8,0,3600,900,10000],storm:[.4,.4,.7,.9,.72,.12,0,1.9,650,900,1,.5,.5,.3,5600,700,11500],haze:[.6,.2,0,0,0,0,.12,.7,1300,300,0,1,.5,.5,5000,350,10600],fog:[.1,0,0,0,.35,1,.1,.6,420,300,0,.5,.5,.2,5000,400,10600],mist:[.5,.15,0,0,.1,.6,.3,.7,1100,300,0,1,.4,.3,4800,420,10600],bank:[.45,.2,0,0,.1,.5,.25,.8,1200,300,0,1,.3,.3,4900,400,10600],lowcloud:[0,0,0,0,1,.8,0,.6,300,520,0,.3,.6,.2,4300,500,10400]};
// cloud formations to be chosen by hand instead of those of the weather; what is missing stays as the weather has it
const SHAPES={fair:['Fair-weather cumulus',{cs:.8,cm:.25,cl:0,cb:0,sc:0,dev:.8,ac:0}],medium:['Cumulus',{cs:.4,cm:.9,cl:.25,cb:0,sc:0,dev:1.1}],towering:['Towering cumulus',{cs:.3,cm:.5,cl:.95,cb:0,sc:0,dev:1.9}],cb:['Cumulonimbus',{cs:.35,cm:.5,cl:.6,cb:.95,sc:0,dev:1.7,fall:.9}],
 sc:['Stratocumulus',{cs:.1,cm:.15,cl:0,cb:0,sc:1,soft:0,lb:1100,lt:520}],st:['Stratus',{cs:0,cm:0,cl:0,cb:0,sc:1,soft:1,lb:450,lt:450}],ac:['Altocumulus',{cs:.1,cm:0,cl:0,cb:0,sc:0,ac:.95,as:.05}],ci:['Cirrus',{cs:.1,cm:0,cl:0,cb:0,sc:0,ac:0,high:1,cv:.7}]};
const TYPES={clear:['Clear',.02,0,0,0,55,13,0,900,700,.2,.45],few:['Mostly clear',.2,0,0,0,42,14,0,850,900,.35,.55],scattered:['Partly cloudy',.44,0,0,0,38,15,0,850,950,.45,.6],broken:['Cloudy',.72,.06,0,0,30,15,3,900,700,.5,.68],overcast:['Overcast',.97,.8,.05,0,19,15,8,950,1000,.6,.75],
 shower:['Tropical squall',.74,.42,.32,.55,7,20,18,650,2500,.4,.9],drizzle:['Light rain',.92,.7,.04,.22,12,12,6,800,1200,.6,.9],rain:['Moderate rain',.97,.88,.22,.5,6,18,12,650,1700,.6,.95],downpour:['Heavy rain',1,.96,.55,.82,3.4,24,20,540,2500,.6,1],storm:['Thunderstorm',1,1,1,1,2.8,35,35,480,3300,.6,1],haze:['Haze',.12,.14,0,0,9,8,-6,900,700,.3,.95],mist:['Light coastal mist',.22,.04,0,0,17,5,-10,900,700,.35,.95],fog:['Dense coastal fog',.35,.30,0,0,9,4,-10,600,700,.2,1],bank:['Fog banks (advection)',.24,.03,0,0,24,8,0,900,700,.35,.97],lowcloud:['Low cloud and mist',.98,.78,.04,.04,9,8,5,300,520,.3,1]};for(const k in TYPES)TYPES[k].push(...FORM[k],...(MISTS[k]||NOFOG));
// SKY OPTIONS, share of the sky and eighths (oktas) as in weather reports
const CLOUDS=[[0,'Clear','0/8'],[.13,'Few, light','1/8'],[.22,'Few','2/8'],[.3,'Few to scattered','2-3/8'],[.38,'Scattered, light','3/8'],[.5,'Scattered','4/8'],[.63,'Broken, light','5/8'],[.75,'Broken','6/8'],[.87,'Broken, dense','7/8'],[1,'Overcast','8/8']];
// visibility in rain, km (EST): falls quickly at first, then slowly
const visOf=r=>{const T=[[.1,20],[.22,12],[.5,6],[.82,3.4],[1,2.8]];let i=0;while(i<3&&T[i+1][0]<r)i++;const p=T[i],q=T[i+1];return p[1]+(q[1]-p[1])*cl((r-p[0])/(q[0]-p[0]))};
const cloudName=f=>CLOUDS.reduce((a,b)=>Math.abs(b[0]-f)<Math.abs(a[0]-f)?b:a)[1];
// Settings of the cloud shader that really cover a share f of the sky between 3 and 45 degrees above the horizon, where a player looks: measured, see test-harness/cov3.js
// CU: heaps, for skies of mostly small (0) and of larger cumulus (1); LC: layer cloud
const CU=[[[0,0],[.01,.15],[.04,.5],[.154,1.2],[.31,3],[.41,8],[.53,30],[1,60]],[[0,0],[.02,.08],[.07,.24],[.152,.5],[.345,1.2],[.467,3],[.575,8],[.637,30],[1,60]]],LC=[[0,.25],[.06,.4],[.19,.5],[.43,.6],[.72,.7],[.95,.85],[1,1]];
const look=(T,f)=>{let i=0;while(i<T.length-2&&T[i+1][0]<f)i++;const p=T[i],q=T[i+1];return p[1]+(q[1]-p[1])*cl((f-p[0])/(q[0]-p[0]))};
// the cloud families and their amounts for the conditions o; hand: the cover was chosen by hand, so the kinds of cloud follow it
const layers=(o,hand,shape)=>{const s=shape&&SHAPES[shape]?{...o,...SHAPES[shape][1]}:o,f=cl(o.cover);let sc=s.sc,cb=s.cb;if(hand&&!shape){sc=Math.max(sc*ease(f/.6),ease((f-.68)/.3));cb*=ease(f/.35)}
 const fs=f*sc,fb=Math.min(.9,cb*.72),fc=fs>=.985?.3:cl(1-(1-f)/(1-fs)/(1-Math.min(fb,f*.8))),lg=cl((s.cl+.3*s.cm-.12)/.2),m=mix(look(CU[0],fc),look(CU[1],fc),lg),p=w=>1-Math.pow(1-cl(w,0,.98),m);
 return{s:p(s.cs),m:p(s.cm),l:p(s.cl),cb:f<.01?0:cb*.8,sc:fs>.004?look(LC,fs):0,soft:s.soft,dev:s.dev,grp:s.grp*(1-ease((fc-.5)/.45)),ac:s.ac,as:s.as,cv:s.cv,mb:s.mb,mt:s.mt,hb:s.hb,ci:s.high,base:s.base,lb:s.lb,lt:s.lt,fall:s.fall}};
// SEA AREAS. mist: how readily mist forms on a humid, calm morning; low: height of the low cloud against the usual; layer: extra share of layer cloud; pac: 1 for the cooler, more subdued light.
// Mist follows reports without rain and with less than 8 km of visibility: Buenaventura 24 % of them at 06 h, 9 % at 10 h, 5 % in the afternoon (9,092 reports, mostly 2021-2024); San Andres 0.3 % in the
// morning, else none (143,000 reports, 2012-2024). Both NOAA Integrated Surface Database. Dense fog (under 1 km) is rare in both places, 0.2 % of the reports of Buenaventura.
const AREAS={caribbean:{name:'Caribbean',mist:.30,low:1,layer:0,pac:0},pacific:{name:'Pacific',mist:1,low:.72,layer:.22,pac:1}};
// Not every morning is misty: each day has its own share (some, in E.step).
// share of the morning mist left at each local hour (06-18 h from Buenaventura; the night is an assumption)
const MORN=[.55,.6,.7,.8,.9,1,1,.85,.8,.6,.36,.36,.25,.18,.2,.2,.18,.2,.24,.28,.33,.4,.45,.5];
// DYNAMIC WEATHER. Mean length of a spell in minutes (EST), and which weather may follow which (same both ways).
const SPELL={few:150,scattered:110,broken:110,overcast:140,shower:18,rain:45,storm:35};
const NEAR={few:{scattered:1,broken:.12},scattered:{few:1,broken:1,shower:.35},broken:{scattered:1,few:.12,overcast:1,shower:.8},overcast:{broken:1,rain:1,storm:.2,shower:.35},shower:{broken:.8,scattered:.35,storm:.5,overcast:.35,rain:.2},rain:{overcast:1,storm:.5,shower:.2},storm:{shower:.5,rain:.5,overcast:.2}};
const LINKS=2.4; // no row above adds up to more than this
// share of time each weather should have in this climate; z: disturbed (+) or settled (-) spell of days
const shares=(c,z=0)=>{const[f,s,b,o]=c.cloud,w=Math.exp(.9*z-.4),k=Math.exp(.35*z-.06),ts=c.ts*w,wet=Math.max(0,c.wet-c.ts*.6)*w;return{few:f/k,scattered:s,broken:Math.max(4,b-wet*.5)*k,overcast:Math.max(2,o-wet*.5-ts)*k,shower:wet*.62,rain:wet*.38,storm:ts}};
// SEA STATES: code, name, lowest and highest significant wave height in metres. The only definition in the game.
const SEA=[['Calm (glassy)',0,0],['Calm (rippled)',0,.1],['Smooth (wavelets)',.1,.5],['Slight',.5,1.25],['Moderate',1.25,2.5],['Rough',2.5,4],['Very rough',4,6],['High',6,9],['Very high',9,14],['Phenomenal',14,Infinity]];
const HS=[0,.06,.3,.9,1.9,3.25,5,7.5,11.5,15.2],// PERIOD OF A WIND SEA of height h. A sea at home in its wind has Tp = 5*sqrt(Hs), from Pierson and Moskowitz (1964): short and steep. Below 1 m the period is
 // held longer than that, because the drawn sea cannot show such short waves. Above about 4 m seas are rarely fully grown, so the shorter rule takes over.
 tp=h=>Math.min(3.5*Math.sqrt(h)+3,Math.sqrt(25*h+17*Math.exp(-.9*h))); // HS: height used when a state is chosen by hand
const stateOf=h=>{if(h<.015)return 0;let i=1;while(i<9&&h>=SEA[i][2])i++;return i};
// what a scenario starts with, unless it brings its own
const DEFAULTS={kind:'few',cover:.3,seaState:4,wind:12};
function create(o={}){const rnd=o.random||Math.random,E={kind:'few',auto:true,windAuto:true,seaAuto:true,swellAuto:true,trade:65,seaState:4,from:null,k:1,dur:1,left:4200,ms:Date.UTC(2026,11,23),ou:{x:0,y:0,p:0,q:0,z:0,s:0},boost:1,cloudX:0,cloudZ:0,cloudMX:0,cloudMZ:0,cloudHX:0,cloudHZ:0,midDir:[-1,0],highDir:[1,0],ripX:0,ripZ:0,flash:0,flashDir:0,wet:0};
 const vals=k=>{const t=TYPES[k],r={};K.forEach((n,i)=>r[n]=t[i+1]);return r};let a=vals(E.kind),b=vals(E.kind),cur=vals(E.kind),nxt=30,fl=[],gt=rnd()*1000;
 const W=E.wind={from:65,mean:12,kn:12,now:65},Q=E.sea={windHs:.95,windTp:tp(.95),swellHs:1.05,swellTp:9,swellFrom:70,hs:1.42,from:67,state:4};
 E.cur=cur;const out=E.out={...cur};let shown=null;const gauss=()=>Math.sqrt(-2*Math.log(1-rnd()))*Math.cos(6.2832*rnd());
 E.area='caribbean';E.climate=()=>root.CLIMATE.at(E.ms,E.area);
 const fog=E.fog={share:0,vis:6,top:70,patch:.7,coast:.3},fogWant={...fog};E.fogX=E.fogZ=E.fogT=0;
 const wantWind=c=>{const o=E.ou;return[c.u+c.su*(.866*cl(o.x,-2.3,2.3)+.5*cl(o.p,-2,2)),c.v+c.sv*(.866*cl(o.y,-2.3,2.3)+.5*cl(o.q,-2,2))]},bearing=(x,y)=>(Math.atan2(-x,-y)*180/Math.PI+360)%360;
 // next weather: neighbours only, and accepted so that in the long run every weather gets its share of the month
 E.next=()=>{const p=shares(E.climate(),E.ou.z),i=NEAR[E.kind]?E.kind:'scattered';let r=rnd()*LINKS;for(const[j,a]of Object.entries(NEAR[i])){if((r-=a)<0)return rnd()<(p[j]/SPELL[j])/(p[i]/SPELL[i])?j:E.kind}return E.kind};
 E.spell=k=>60*(SPELL[k]||60)*(.4+1.2*rnd())
 // seconds of simulation time for the change
 E.go=(kind,secs)=>{a={...cur};b=vals(kind);const v=(1+(rnd()-.5)*.24);b.wind*=v;if(b.cover)b.cover=cl(b.cover+(rnd()-.5)*(kind==='few'||kind==='scattered'||kind==='broken'?.18:.04));b.base*=.88+.24*rnd();b.thick*=.8+.4*rnd();b.high=cl(b.high+(rnd()-.5)*.35);{const v=(b.base*7.13+b.thick*3.77)%1,w=(b.base*3.31+b.thick*9.17)%1;b.ac=cl(b.ac*(.45+1.1*v));b.mb*=.86+.28*w;b.mt*=.75+.5*v;b.hb*=.92+.16*w;b.cv=cl(b.cv*(.3+1.4*w))} // every spell has other upper clouds; no new random numbers, so waves and wind stay the same
 
  if(E.auto&&b.rain>0)b.rain=cl(b.rain*(.45+.65*rnd()+.1*E.climate().heavy),.12,1);if(b.rain>0&&kind!=='storm')b.vis=visOf(b.rain);E.kind=kind;E.k=0;E.dur=Math.max(.01,secs);E.left=secs+E.spell(kind)};
 // a scenario may bring any of: kind, cover, seaState, wind (kn), windFrom, hold (true: no dynamic weather). What it leaves out comes from DEFAULTS.
 E.begin=(own={},ms)=>{if(ms)E.ms=ms;const w={...DEFAULTS,...own},c=E.climate(),o=E.ou;if(own.kind&&own.cover===undefined)w.cover=TYPES[own.kind][1];
  E.kind=w.kind;E.auto=!w.hold;E.k=1;E.left=E.spell(w.kind);E.boost=1;E.coverFix=E.shape=undefined;shown=null;b=vals(w.kind);b.cover=w.cover;a={...b};
  const from=w.windFrom??bearing(c.u,c.v),r=from*Math.PI/180,x=-Math.sin(r)*w.wind,y=-Math.cos(r)*w.wind;Object.assign(o,{x:(x-c.u)/c.su/.866,y:(y-c.v)/c.sv/.866,p:0,q:0,z:0,s:0});
  E.windAuto=!w.hold;W.from=W.now=E.trade=from;W.mean=W.kn=w.wind;E.vx=x;E.vy=y;if(w.hold)b.wind=cur.wind=w.wind;a={...b};Object.assign(cur,b);Object.assign(out,b);shown=b.cover;
  E.swellAuto=true;Q.swellFrom=c.dir;const h=HS[w.seaState],sea=Math.min(h*.9,.0214*(w.wind*.5144)**2);Q.windHs=sea;Q.swellHs=Math.sqrt(Math.max(0,h*h-sea*sea));Q.swellTp=c.tm*1.25;Q.windTp=tp(sea);Q.hs=h;Q.state=w.seaState;E.seaState=w.seaState;E.seaAuto=!w.hold;return E};
 E.setWind=(from,kn)=>{E.windAuto=false;W.from=((from%360)+360)%360;W.mean=Math.max(0,kn)};
 E.setSea=n=>{E.seaAuto=n==='auto';if(!E.seaAuto)E.seaState=+n};
 // the benchmark changes the weather and puts it back
 E.save=()=>{const f={};for(const k of['kind','auto','windAuto','seaAuto','swellAuto','trade','seaState','k','dur','left','boost','wet','coverFix','shape','vx','vy'])f[k]=E[k];f.ou={...E.ou};return{f,a:{...a},b:{...b},c:{...cur},w:{...W},q:{...Q}}};
 E.load=s=>{Object.assign(E,s.f);a={...s.a};b={...s.b};Object.assign(cur,s.c);Object.assign(W,s.w);Object.assign(Q,s.q)};
 E.name=k=>TYPES[k||E.kind][0];E.types=TYPES;
 const noise=(t,s)=>Math.sin(t*1.0+s)*.5+Math.sin(t*2.17+s*1.7)*.3+Math.sin(t*4.73+s*2.9)*.2;
 E.step=(dt,sdt)=>{dt=Math.max(0,dt)||0;sdt=Math.max(0,sdt)||0;const wdt=sdt>0?dt:0; // wdt: 0 in a pause; only what is chosen by hand in the sky still changes then.
  // a browser can stamp the first frame before the page clock started
  const chg=E.k<1;
  if(E.k<1){E.k=Math.min(1,E.k+(E.dur<=.01?1:sdt/E.dur));const t=E.k,up=b.rain>a.rain;
   // order of events: cloud and wind lead, rain follows; when clearing, rain stops first
   for(const n of K){const w=n==='rain'||n==='vis'?(up?ease((t-.45)/.55):ease(t/.5)):n==='storm'||n==='wind'?ease(t/.8):n==='gloom'?(up?ease(t/.8):ease((t-.2)/.8)):ease(t);cur[n]=mix(a[n],b[n],w)}}
  else if(E.auto){E.left-=sdt;if(E.left<=0){const k=E.next();if(k===E.kind)E.left=E.spell(k);else E.go(k,60*(k==='shower'||E.kind==='shower'?6+rnd()*6:14+rnd()*22))}}
  // what is really shown: the weather, with the cloud cover replaced where it is chosen by hand. No rain falls from a sky too open for it.
  {const f=E.coverFix??cur.cover;shown=shown===null||E.instant?f:shown+(f-shown)*(1-Math.exp(-dt/1.5));if(Math.abs(shown-f)<.002)shown=f;Object.assign(out,cur);out.cover=shown;if(E.coverFix!==undefined||shown!==cur.cover){const g=ease((shown-.86)/.14)*.82;out.gloom=Math.max(g,Math.min(cur.gloom,ease((shown-.5)/.45)));const w=ease((shown-.3)/.35);out.rain=cur.rain*w;out.storm=cur.storm*w}{const Z=AREAS[E.area],pc=E.pac=E.pac===undefined||E.instant?Z.pac:E.pac+(Z.pac-E.pac)*(1-Math.exp(-dt/4));if(pc>.001){const s=pc*.22*ease((out.cover-.25)/.4);out.sc=Math.max(out.sc,Math.min(1,out.sc+s));out.base*=1-.2*pc;out.lb*=1-.28*pc}}
   E.layers=layers(out,E.coverFix!==undefined,E.shape)}
  // FOG AND MIST. What the weather brings, or the mist that forms by itself in humid air: in calm weather, most in the early morning, burnt off by the Sun, gone in wind. It comes and goes over tens of minutes.
  {const Z=AREAS[E.area],day_=E.ms/864e5-.55,dq=n=>{const v=Math.sin(Math.floor(n)*91.7)*43758.5453;return v-Math.floor(v)},some=mix(dq(day_),dq(day_+1),ease((day_%1-.8)/.2)),h=(((E.ms/3.6e6-5)%24)+24)%24,i=Math.floor(h),m=mix(MORN[i],MORN[(i+1)%24],h-i),w=W.mean,moist=ease((out.humid+.25*E.wet-.52)/.38)*(1-out.rain),nat=.85*Z.mist*ease((some-.50)/.35)*moist*m*(1-ease((w-4)/9)),thin=1-.75*ease((w-15)/16);
   // by hand chosen fog also gives way to wind and thins a little under a high Sun
   const c=out.fogc*(out.rain>.05?1:thin*(.82+.18*m)),n=nat>c;fogWant.share=Math.max(nat,c);fogWant.vis=n?mix(7,2,ease(nat/.6)):out.fogv*(1+.5*(1-thin));fogWant.top=(n?45+35*nat:out.fogt)*(1+.45*ease((w-6)/16));fogWant.patch=n?.6:out.fogp;fogWant.coast=n?.7:out.fogk;
   const q=E.instant||E.fogOn!==E.area+E.kind&&E.dur<1?1:1-Math.exp(-(E.k<1?sdt/Math.max(2,E.dur*.12):sdt/900+wdt/90));if(E.k>=1||E.dur<1)E.fogOn=E.area+E.kind;for(const k in fog)fog[k]+=(fogWant[k]-fog[k])*q;if(fog.share<.004)fog.vis=fogWant.vis}
  // wind. Dynamic weather: the mean of the month plus slow swings (days) and quicker ones (hours), as a vector, so speed and direction change together.
  // Weather picked by hand: the wind that belongs to it, around the usual direction of the month.
  const cm=E.climate(),O=E.ou,sw=(k,h)=>{const e=Math.exp(-sdt/3600/h);O[k]=O[k]*e+Math.sqrt(1-e*e)*gauss()};if(sdt>0){sw('x',60);sw('y',60);sw('p',2.5);sw('q',2.5);sw('z',48);sw('s',50)}
  E.trade=bearing(cm.u,cm.v);
  if(E.windAuto){const q=1-Math.exp(-sdt/60);if(E.auto){const[x,y]=wantWind(cm),e=1-Math.exp(-sdt/900);if(E.vx===undefined||E.jump){const r=W.from*Math.PI/180;E.vx=-Math.sin(r)*W.mean;E.vy=-Math.cos(r)*W.mean;E.jump=false}E.vx+=(x-E.vx)*e;E.vy+=(y-E.vy)*e;W.mean=Math.hypot(E.vx,E.vy);W.from=bearing(E.vx,E.vy)}
   else{E.jump=true;W.mean+=(cur.wind-W.mean)*(chg?1:q);W.from=turn(W.from,E.trade+cur.veer,chg?(E.dur<1?1:1-Math.exp(-sdt/40)):q)}}else E.jump=true;
  gt+=wdt;const g=.09+.13*out.storm+.05*out.rain;W.kn=Math.max(0,W.mean*(1+g*(noise(gt*.21,1)+.6*noise(gt*.9,5))));W.now=((W.from+(5+9*out.storm)*noise(gt*.13,3))%360+360)%360;
  // waves: wind sea grows and decays with a lag, swell arrives from far away
  const u=W.mean*.5144,s2=sdt*E.boost;
  if(E.swellAuto){Q.swellFrom=turn(Q.swellFrom,cm.dir,1-Math.exp(-s2/7200))}
  if(E.seaAuto){const full=Math.min(9.5,.0214*u*u),k=1-Math.exp(-s2/(full>Q.windHs?5400:9000));Q.windHs+=(full-Q.windHs)*k;const mw=.0214*(cm.u*cm.u+cm.v*cm.v+.6*(cm.su**2+cm.sv**2))*.2646,base=Math.sqrt(Math.max(.12,.86*cm.hs**2-mw*mw))*cl(1+.28*O.s,.4,1.7);Q.swellHs+=(base+(E.auto?0:.5*cur.storm)-Q.swellHs)*(1-Math.exp(-s2/14400));Q.swellTp=cm.tm*1.25}
  else{const h=HS[E.seaState],k=1-Math.exp(-wdt/6);Q.windHs+=(h*.9-Q.windHs)*k;Q.swellHs+=(h*.436-Q.swellHs)*k;Q.swellTp=mix(tp(h)*1.25,9,cl(1-h/2)*.5)}
  // TRADE-WIND SEA. windHs is only what the wind at this place raises. Here the rest of the waves is mostly the sea of the same trade wind from farther
  // upwind: just as short and steep, and coming from many directions. Only waves from well off the wind, or left behind when the wind dies, are smooth swell.
  // seaHs, seaTp: all of the wind-driven sea. oldHs: the swell. Together they always make up the same height as before.
  {const d=Math.abs(((Q.swellFrom-W.from+540)%360+360)%360-180),g=E.seaAuto?.8*ease((85-d)/50)*ease((W.mean-3)/6):0,o2=Q.swellHs**2;Q.seaHs=Math.sqrt(Q.windHs**2+g*o2);Q.oldHs=Math.sqrt((1-g)*o2);Q.seaTp=tp(Q.seaHs)}
  Q.windTp=tp(Q.windHs);Q.hs=Math.hypot(Q.windHs,Q.swellHs);Q.state=E.seaAuto?stateOf(Q.hs):E.seaState;
  const D=Math.PI/180,e1=Q.windHs**2,e2=Q.swellHs**2;Q.from=((Math.atan2(e1*Math.sin(W.from*D)+e2*Math.sin(Q.swellFrom*D),e1*Math.cos(W.from*D)+e2*Math.cos(Q.swellFrom*D))/D)+360)%360;
  if(E.boost>1&&E.k>=1&&(!E.seaAuto||Math.abs(Math.min(9.5,.0214*u*u)-Q.windHs)<.15))E.boost=1;
  // accumulated drift of clouds (wind aloft: stronger, veered) and of surface ripples
  const c=(W.from+12)*D,cs=(W.mean*.5144*1.45+1.5)*sdt,r=W.now*D,rs=Math.min(3,.25+W.mean*.05)*wdt;E.cloudT=(E.cloudT||0)+sdt;E.cloudX-=Math.sin(c)*cs;E.cloudZ+=Math.cos(c)*cs;
  // WIND ALOFT (EST). In the middle level the trade wind is weaker and more easterly. At 11 km the wind of the Caribbean turns round with the season: westerlies of the subtropical jet in winter, easterlies in summer
  {const mo=(E.ms/864e5/365.25%1)*6.2832,v=(W.mean*.5144*.55+1.2),mx=-Math.sin(c)*v-2.6,mz=Math.cos(c)*v,hx=5+13*Math.cos(mo-.6),hz=-(1.5+3*Math.sin(mo)),ml=Math.hypot(mx,mz)||1,hl=Math.hypot(hx,hz)||1;
   E.cloudMX+=mx*sdt;E.cloudMZ+=mz*sdt;E.cloudHX+=hx*sdt;E.cloudHZ+=hz*sdt;E.midDir=[mx/ml,mz/ml];E.highDir=[hx/hl,hz/hl]}
  E.ripX-=Math.sin(r)*rs;E.ripZ+=Math.cos(r)*rs;
  {const v=(W.mean*.5144*.8+.4)*sdt,b=W.from*D;E.fogX-=Math.sin(b)*v;E.fogZ+=Math.cos(b)*v;E.fogT+=sdt}
  E.wet+=((out.rain>.05?1:0)-E.wet)*(1-Math.exp(-wdt/(out.rain>.05?8:60)));
  // lightning: a flash or two, far apart
  if(out.storm>.7){nxt-=wdt;if(nxt<=0){nxt=9+rnd()*22;E.flashDir=rnd()*6.283;E.bolt=rnd()<.55?.22:0;fl=[[0,.8+.2*rnd()]];if(rnd()<.6)fl.push([.22+rnd()*.15,.5])}}
  let f=0;fl=fl.filter(p=>p[0]<1.2);for(const p of fl){p[0]+=wdt;if(p[0]>0)f=Math.max(f,p[1]*Math.min(1,p[0]*18)*Math.exp(-p[0]*5))}E.flash=f*cl(out.storm);if(E.bolt>0)E.bolt-=wdt;
  return E};
 return E}
root.CLOUDFORM=FORM;root.ENV={AREAS,create,HS,SEA,CLOUDS,SHAPES,cloudName,layers,DEFAULTS,SPELL,shares,tp,stateOf,TYPES};if(typeof module!=='undefined')module.exports=root.ENV;
})(typeof window!=='undefined'?window:globalThis);
