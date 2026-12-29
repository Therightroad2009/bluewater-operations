// Light, stars, rain and lightning. Reads the astronomy (ASTRO) and the shared conditions (ENV); writes the uniforms every shader uses.
window.SKYFX=function(o){const{scene,cam,U}=o,D=Math.PI/180,cl=(v,l=0,h=1)=>Math.max(l,Math.min(h,v)),ss=(a,b,x)=>{x=cl((x-a)/(b-a));return x*x*(3-2*x)};
 // sky colours against Sun altitude (degrees): overhead, horizon, glow on the Sun's side. Chosen by eye, blended continuously.
 // Columns: altitude; overhead; horizon; warm band; pale arch above it; pink belt opposite the Sun.
 // -18 to -12 astronomical, -12 to -6 nautical, -6 to 0 civil twilight.
 // After Sunset the overhead sky turns from blue to indigo, the horizon away from the Sun to mauve.
 const KEYS=[[-18,.012,.022,.05,.031,.046,.076,0,0,0,0,0,0,0,0,0],[-15,.0125,.0225,.057,.034,.047,.083,.010,.004,.002,.003,.003,.006,0,0,0],[-12,.014,.0255,.072,.040,.052,.098,.07,.024,.010,.014,.011,.020,0,0,0],[-9,.019,.036,.118,.056,.070,.158,.22,.080,.024,.045,.030,.042,0,0,0],[-6,.036,.070,.208,.112,.128,.262,.50,.205,.050,.115,.070,.075,.034,.008,.030],[-4,.058,.106,.282,.185,.188,.335,.68,.300,.062,.180,.108,.085,.100,.028,.066],[-2,.084,.152,.366,.290,.280,.425,.78,.365,.070,.235,.140,.080,.128,.040,.070],[0,.110,.200,.446,.405,.392,.515,.76,.375,.078,.225,.142,.066,.088,.030,.044],[2,.128,.248,.522,.520,.525,.610,.56,.290,.070,.170,.115,.050,.036,.012,.016],[5,.132,.285,.594,.665,.645,.675,.38,.205,.048,.095,.068,.024,0,0,0],[10,.122,.308,.633,.68,.755,.835,.13,.075,.017,.028,.022,.005,0,0,0],[20,.1,.3,.66,.66,.79,.9,.02,.012,0,0,0,0,0,0,0],[60,.082,.265,.63,.62,.775,.9,0,0,0,0,0,0,0,0,0]];
 // THE RED AND THE PURPLE. Light that has crossed the lowest air for hundreds of kilometres is red: a narrow band on the horizon (ember). Higher up, thin air still in this red light mixes with
 // the blue of the sky: the purple light, strongest about 4 degrees after sunset and some 15 to 35 degrees above the Sun's place (plum). under: colour of the light that then reaches the clouds
 // from the horizon, on their lower sides; amb: tint of the daylight inside clouds. Columns: altitude; ember; plum; under; amb.
 const DUSK=[[-13,0,0,0,0,0,0,0,0,0,1,1,1],[-9,.10,.018,.012,.030,.012,.070,.012,.003,.006,.98,.93,1.08],[-6,.30,.060,.034,.105,.034,.165,.13,.045,.070,1.02,.88,1.12],[-4,.46,.105,.050,.205,.062,.250,.40,.155,.155,1.08,.86,1.12],[-2,.54,.150,.058,.225,.076,.240,.74,.310,.165,1.12,.87,1.08],[0,.46,.150,.050,.170,.064,.180,.74,.320,.150,1.12,.90,1.04],[2,.28,.100,.036,.100,.042,.105,.46,.225,.085,1.08,.94,1.02],[5,.13,.050,.016,.050,.022,.052,.27,.135,.046,1.05,.96,1.],[9,.03,.012,.004,.010,.005,.010,.10,.054,.018,1.02,.98,1.],[14,0,0,0,0,0,0,0,0,0,1,1,1]];
 const row=(T,a)=>{let i=0;while(i<T.length-2&&T[i+1][0]<a)i++;const p=T[i],q=T[i+1],t=cl((a-p[0])/(q[0]-p[0]));return p.map((v,j)=>v+(q[j]-v)*t).slice(1)},pal=a=>row(KEYS,a);
 const tau=[.03,.078,.175],mass=a=>Math.min(15,1/(Math.sin(Math.max(a,0)*D)+.50572*(Math.max(a,0)+6.07995)**-1.6364)),tint=a=>tau.map(t=>Math.exp(-t*(mass(a)-1)));
 // stars: the bright ones are real (J2000 catalogue positions); fainter than about magnitude 3.4 they are a generated scatter
 let sd=20261224;const rnd=()=>(sd=sd*16807%2147483647)/2147483647,P=4,st=[];for(let i=0;i<P;i++)st.push([0,0,1,9,.8]);
 const S=ASTRO.STARS;for(let i=0;i<S.length;i+=4){const[r,d]=ASTRO.precess(S[i]*15,S[i+1],2027);st.push([...ASTRO.vec(r,d),S[i+2],S[i+3]])}
 const gp=ASTRO.vec(192.859,27.128),gc=ASTRO.vec(266.405,-28.936),epole=ASTRO.vec(270,66.56);while(st.length<1500){const z=rnd()*2-1,a=rnd()*6.2832,r=Math.sqrt(1-z*z),v=[r*Math.cos(a),r*Math.sin(a),z],b=v[0]*gp[0]+v[1]*gp[1]+v[2]*gp[2];if(rnd()>.45+.55*Math.exp(-b*b*9))continue;st.push([...v,3.4+2.1*Math.sqrt(rnd()),rnd()*1.3-.1])}
 const n=st.length,pos=new Float32Array(n*3),inf=new Float32Array(n*2);st.forEach((q,i)=>{pos.set(q.slice(0,3),i*3);inf.set([q[3],q[4]],i*2)});
 const sg=new THREE.BufferGeometry(),pa=new THREE.BufferAttribute(pos,3),ia=new THREE.BufferAttribute(inf,2);sg.setAttribute('position',pa);sg.setAttribute('inf',ia);
 const su={...U,re:{value:new THREE.Vector3()},rn:{value:new THREE.Vector3()},ru:{value:new THREE.Vector3()},lim:{value:-5},px:{value:1}};
 const stars=new THREE.Points(sg,new THREE.ShaderMaterial({uniforms:su,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,
  vertexShader:`uniform float t,gloom,mist,over;uniform vec3 moon;uniform sampler2D skyt;uniform vec3 re,rn,ru;uniform float lim,px;attribute vec2 inf;varying vec4 q;
  void main(){vec3 d=vec3(dot(re,position),dot(ru,position),-dot(rn,position));float low=max(d.y,.01),m=inf.x+.18/(low+.04),a=smoothstep(lim+.1,lim-1.5,m)*smoothstep(-.005,.03,d.y);
   float c=0.;vec4 sp=projectionMatrix*viewMatrix*vec4(cameraPosition+d*8000.,1.);if(a>0.&&over<.5&&sp.w>0.)c=1.-textureLod(skyt,clamp(sp.xy/sp.w*.5+.5,0.,1.),0.).a; // clouds hide them, as drawn
   a*=smoothstep(.0145,.0165,length(d-moon));
   a*=(1.-min(1.,c*1.3))*(1.-gloom)*(1.-mist)*(1.-mist);
   float tw=1.+.22*sin(t*(5.+fract(inf.y*37.7)*6.)+position.x*900.)*(1.-smoothstep(.1,.7,d.y))*step(1.,inf.y+9.);
   float b=clamp((3.2-inf.x)/4.6,0.,1.);gl_PointSize=(2.9+4.6*b*b+1.8*b)*px;float bv=inf.y;
   q=vec4(mix(vec3(.72,.82,1.),bv<.5?vec3(1.,.98,.96):vec3(1.,.74,.5),bv<.5?smoothstep(-.3,.45,bv):smoothstep(.5,1.7,bv)),a*tw*clamp(1.7-inf.x*.21,.5,1.));
   gl_Position=projectionMatrix*viewMatrix*vec4(cameraPosition+d*8000.,1.);gl_Position.z=gl_Position.w*.99999;if(a<.004)gl_Position=vec4(2.,2.,2.,1.);}`,
  fragmentShader:'varying vec4 q;void main(){float r=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(q.rgb,q.a*exp(-r*r*3.2)*(1.-smoothstep(.8,1.,r)));}'}));
 stars.frustumCulled=false;stars.renderOrder=-.95;scene.add(stars);
 // RAIN. Fine streaks in three nested boxes that travel with the camera, moved on the graphics card. A drop gets a new random column each time it
 // comes round, so no pattern repeats. Streak = the drop's own way past the camera while the shutter is open; small drops fall slower and are carried further by the wind,
 // so no two streaks are quite parallel. Drop sizes follow the usual falling-off with diameter. The rain comes in swathes that drift with the wind (gust_).
 const RN=21000,box=[26,20,26],F2=2.7,F3=7.5,rg=new THREE.InstancedBufferGeometry(),seed=new Float32Array(RN*4);for(let i=0;i<seed.length;i++)seed[i]=Math.random();
 rg.setAttribute('position',new THREE.BufferAttribute(new Float32Array([-1,0,0,1,0,0,1,1,0,-1,1,0]),3));rg.setAttribute('seed',new THREE.InstancedBufferAttribute(seed,4));rg.setIndex([0,1,2,0,2,3]);rg.instanceCount=0;
 const ru={room:PANES.room,w_line:U.w_line,rain:U.rain,day:U.day,hor:U.hor,deck:U.deck,gloom:U.gloom,keyc:U.keyc,key:U.key,flash:U.flash,pxa:U.pxa,ntex:U.ntex,rip:U.rip,envt:U.envt,off:{value:new THREE.Vector3()},off2:{value:new THREE.Vector3()},off3:{value:new THREE.Vector3()},cyc:{value:new THREE.Vector3()},vel:{value:new THREE.Vector3(0,-9,0)},wnd:{value:new THREE.Vector3()}},fall=[0,0,0],eye=new THREE.Vector3(1e9,0,0),ev=new THREE.Vector3();
 const HASH='float hs(vec2 p){vec3 a=fract(vec3(p.xyx)*.1031);a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}';
 const rainM=new THREE.Mesh(rg,new THREE.ShaderMaterial({uniforms:ru,transparent:true,depthWrite:false,side:THREE.DoubleSide,
  vertexShader:`attribute vec4 seed;uniform vec3 off,off2,off3,vel,key,cyc,wnd;uniform vec2 rip;uniform float pxa,rain,room;uniform sampler2D ntex;varying float a,v,mu,sd_;varying vec3 vd;${HASH}
  void main(){int L=seed.w<.42?0:seed.w<.74?1:2;float K=L==0?1.:L==1?${F2}:${F3.toFixed(1)};vec3 B=vec3(${box.map(b=>b.toFixed(1)).join()})*K,o=L==0?off:L==1?off2:off3;float y=seed.y*B.y+o.y,n=floor(y/B.y)+(L==0?cyc.x:L==1?cyc.y:cyc.z);
   vec3 r=mod(vec3((seed.x+hs(vec2(n,seed.z*917.)))*B.x+o.x,y,(seed.z+hs(vec2(seed.x*733.,n)))*B.z+o.z),B)-.5*B;float d=length(r),u=fract(seed.w*57.3),u2=fract(seed.w*173.9);
   float D=.35+(.9+2.9*rain)*pow(u,mix(3.2,2.,rain)),q=.40+.60*(1.-exp(-.9*D)); // diameter in mm; share of the full falling speed
   vec3 g_=vec3(sin(seed.x*40.+rip.x*.3),0.,cos(seed.z*37.+rip.y*.3))*(.25+.05*length(wnd.xz)); // small eddies
   vec3 w=vel*vec3(1.,q,1.)+wnd*(1.-q)*.55+g_,ax=normalize(w),sd=normalize(cross(ax,r));float real=D*.00085,wd=max(real*1.9,d*pxa*(L==2?1.25:1.05)); // a little wider than the drop and fading out sideways: out of focus, never a hard line
   float len=length(w)*mix(.013,.027,u2)*(L==2?1.6:1.);r+=ax*position.y*len;vec3 p=cameraPosition+r+sd*position.x*wd;v=position.y;vd=normalize(r);mu=max(dot(vd,key),0.);sd_=position.x;float R_=B.x*.5;
   float gu=textureLod(ntex,(p.xz-rip*7.)/210.,2.).r*.6+textureLod(ntex,(p.xz-rip*9.)/57.,2.).g*.4;gu=mix(1.,smoothstep(.22,.74,gu)*1.75,.35+.5*rain);
   float in_=L==0?smoothstep(1.6,4.,d):L==1?smoothstep(9.,16.,d):smoothstep(25.,42.,d);in_*=mix(1.,smoothstep(7.,10.,d),room); // no rain inside the bridge
   a=in_*(1.-smoothstep(R_*.62,R_*.99,d))*clamp(real/wd*9.,.42,.9)*(.45+.55*u)*gu*(L==2?1.2:1.)*(.65+1.2*rain);gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);if(a<.008)gl_Position=vec4(2.,2.,2.,1.);}`,
  // water is clear: a drop shows the bright sky from above and behind it, upside down, so it is pale against the sea and hardly seen against the sky
  fragmentShader:'uniform vec3 w_line;uniform vec3 hor,keyc,deck;uniform float gloom,flash;uniform sampler2D envt;varying float a,v,mu,sd_;varying vec3 vd;void main(){if(dot(vec3(gl_FragCoord.xy,1.),w_line)>0.)discard;float m=mu*mu;m*=m;vec3 s=textureLod(envt,vec2(atan(vd.z,vd.x)*.15915494+.5,.62),0.).rgb*.55+mix(hor,deck*1.1,gloom)*.5;gl_FragColor=vec4(s*(.96+.10*v)+keyc*(.03+.6*m*m)*(1.-.8*gloom)+flash*.3,a*pow(max(0.,sin(v*3.14159)),1.6)*(exp(-sd_*sd_*3.4)-.033));}'}));
 rainM.frustumCulled=false;rainM.renderOrder=4;scene.add(rainM);
 // SPLASHES on the drawn waves near the point the camera looks at: a tiny crown for about a fifth of a second, then the next drop somewhere else.
 // One in sixteen catches the light for a single moment. Further out the sea shader takes over (ocean.js).
 const SN=5200,sgm=new THREE.BufferGeometry(),ss4=new Float32Array(SN*3);for(let i=0;i<ss4.length;i++)ss4[i]=Math.random();sgm.setAttribute('position',new THREE.BufferAttribute(ss4,3));
 const spu={...ru,t:U.t,cen:{value:new THREE.Vector3()},wsh:U.wsh,amp:U.amp,wv:U.wv,px:{value:900}};
 const splash=new THREE.Points(sgm,new THREE.ShaderMaterial({uniforms:spu,transparent:true,depthWrite:false,vertexShader:`uniform float t,pxa,px,gloom,rain;uniform vec3 cen,hor,deck,keyc;varying vec4 c;varying vec2 k;${o.H}${HASH}
  void main(){float T=t*(1.7+position.z)+position.z*61.,n=floor(T),a=(T-n)*4.6;vec2 s=vec2(hs(vec2(n,position.x*911.)),hs(vec2(position.y*877.,n+3.))),p=cen.xy+(fract(s-cen.xy/(2.*cen.z))-.5)*2.*cen.z;
   gl_Position=vec4(2.,2.,2.,1.);gl_PointSize=1.;c=vec4(0.);k=vec2(0.);if(a>1.)return;float big=hs(s*771.),z=(.035+.075*big*big)*(.35+.65*sqrt(a));vec3 w=vec3(p.x,limit(H(p),900.)+z*.45,p.y);float d=distance(w,cameraPosition),q=2.*z/(d*pxa);
   float m=max(q,1.5),fade=(1.-smoothstep(.7,1.,distance(p,cen.xy)/cen.z))*smoothstep(1.5,3.,d);gl_PointSize=m;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);k=vec2(a,m);
   float gl=step(.94,hs(s*313.))*step(a,.3);c=vec4(mix(hor,deck*1.15,gloom)*.95+keyc*.25*(1.-gloom)+gl*(vec3(.35)*mix(hor,deck,gloom)+keyc*2.2*(1.-.85*gloom)),clamp(q/m*1.25,0.,1.)*(1.-a*a)*fade*(.34+.26*gl));}`,
  fragmentShader:`uniform vec3 w_line;varying vec4 c;varying vec2 k;void main(){if(dot(vec3(gl_FragCoord.xy,1.),w_line)>0.)discard;/* no rain in the part of the picture that is under water */vec2 p=gl_PointCoord*2.-1.;float b=exp(-dot(p,p)*2.6);if(k.y>5.){ // close enough to see the crown
    float y=-p.y,r=length(vec2(p.x,(y+.62)*2.6)),ring=exp(-pow((r-.35-.55*k.x)*7.,2.)),col=exp(-p.x*p.x*70.)*smoothstep(-.7,-.5,y)*(1.-smoothstep(.2-.6*k.x,.55-.6*k.x,y)),jet=exp(-pow((abs(p.x)-.3-.4*k.x-.18*(y+.6))*11.,2.))*smoothstep(-.65,-.5,y)*(1.-smoothstep(-.25,.1,y));b=clamp(ring*.75+col*.8+jet*.7,0.,1.);}gl_FragColor=vec4(c.rgb,c.a*b);}`}));
 splash.frustumCulled=false;splash.renderOrder=1;splash.visible=false;scene.add(splash);
 // lightning channel, drawn for a fraction of a second about 6 km away
 const BN=26,bg=new THREE.BufferGeometry(),bp=new Float32Array(BN*6),bix=[];for(let i=0;i<BN-1;i++)bix.push(i*2,i*2+1,i*2+2,i*2+1,i*2+3,i*2+2);const ba=new THREE.BufferAttribute(bp,3);bg.setAttribute('position',ba);bg.setIndex(bix);
 const bolt=new THREE.Mesh(bg,new THREE.ShaderMaterial({uniforms:{flash:U.flash},transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,vertexShader:'void main(){gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}',fragmentShader:'uniform float flash;void main(){gl_FragColor=vec4(.8,.86,1.,min(1.,flash*1.3));}'}));
 bolt.frustumCulled=false;bolt.visible=false;scene.add(bolt);let had=false;
 let A=null,pt=0,shade=0,aloft=-1e15;const set=(u,a,k=1)=>U[u].value.set(a[0]*k,a[1]*k,a[2]*k),xyz=v=>[v[0],v[2],-v[1]],lp={x:0,z:0,y:0};
 return{get astro(){return A},get shade(){return shade},
  update(dt,sdt,ms,lat,lon,E,q){A=ASTRO.at(ms,lat,lon);const c=E.out,L_=E.layers,W=E.wind,sa=Math.asin(cl(A.sun[2],-1))/D,ma=Math.asin(cl(A.moon[2],-1))/D,s=xyz(A.sun),m=xyz(A.moon);
   U.sun.value.set(...s).normalize();set('moon',m);set('tosun',xyz(A.toSun));set('gpole',xyz(ASTRO.local(gp,A.th,lat)));set('gcen',xyz(ASTRO.local(gc,A.th,lat)));
   const dark=1-ss(-8,-2.5,sa),ml=Math.pow(A.lit,2.6)*ss(-.5,22,ma)*dark,day=ss(-.15,.3,s[1]),p=pal(sa),tw=row(DUSK,sa),si=ss(-1.1,3.5,sa),sc=tint(sa);
   // no two evenings are alike: how rich the colours are follows the salt and moisture in the air and changes a little from day to day; the Pacific is cooler and more subdued
   {const dn=Math.floor(ms/864e5+.3),rn=Math.sin(dn*127.1)*43758.5453,pac=E.pac||0,v=(.88+.24*(rn-Math.floor(rn)))*(1-.30*pac)*(1+.12*ss(.5,.9,c.humid)*(1-pac)),w=1-ss(8,14,Math.abs(sa+1));for(let i=6;i<12;i++)p[i]*=1+(v-1)*w;for(let i=0;i<9;i++)tw[i]*=v*(i>2&&i<6?.88:1);
    if(pac>.001){const g=(p[3]+p[4]+p[5])/3,k=pac*.16*day;p[3]+=(g*.95-p[3])*k;p[4]+=(g-p[4])*k;p[5]+=(g*1.05-p[5])*k;const z=(p[0]+p[1]+p[2])/3;p[0]+=(z*.9-p[0])*k;p[1]+=(z-p[1])*k*.6;p[2]+=(z*1.35-p[2])*k}}
   set('ember',tw.slice(0,3));set('plum',tw.slice(3,6));set('und',tw.slice(6,9));set('amb_',tw.slice(9,12));
   U.moonl.value=ml;U.night.value=1-ss(-15,-7,sa);U.day.value=Math.min(1,.05+day+.12*ml);// brightness of ambient light: in twilight the whole sky still lights the sea and the ship, and the eye adapts to it
   U.lum.value=Math.max(U.day.value,Math.min(1,.48*(p[0]+p[1]+p[2]+p[3]+p[4]+p[5])/2)*(1-.35*c.gloom));U.dusk.value=Math.max(0,1-Math.abs(s[1]-.05)/.35);
   U.zen.value.set(p[0]+.015*ml,p[1]+.027*ml,p[2]+.056*ml);U.hor.value.set(p[3]+.04*ml,p[4]+.057*ml,p[5]+.085*ml);set('glow',p.slice(6,9));set('arch',p.slice(9,12));set('belt',p.slice(12,15));U.belth.value=.035+.03*Math.max(0,-sa);
   // clouds stay in sunlight for some minutes after the Sun has set at sea level
   const af=ss(-5.2,-.8,sa)*(1-ss(-.8,2,sa));set('after',[.47*af,.22*af,.195*af]);set('mnor',xyz(ASTRO.local(epole,A.th,lat)));
   U.sunc.value.set(sc[0]*si,.965*sc[1]*si,.88*sc[2]*si);
   if(si>0){set('key',s);U.keyc.value.copy(U.sunc.value)}else{const mt=tint(Math.max(ma,1));set('key',m);U.keyc.value.set(.4*mt[0]*ml,.46*mt[1]*ml,.55*mt[2]*ml)}
   {const L=E.layers,no=o.perf&&o.perf().off.cloud;U.cover.value=no?0:c.cover;U.mq.value.set(no?0:L.ac,L.mb,L.mt,L.as);U.hq.value.set(no?0:L.ci,L.hb,no?0:L.cv,L.hb+1900);
    U.cp.value.set(L.s,L.m,L.l,L.cb);U.cq.value.set(L.sc,L.soft,L.dev,L.grp);U.cb_.value.set(L.base,L.lb,L.lt,0);U.shaft.value=L.fall*Math.min(1,c.cover*3);U.evo.value=(E.cloudT||0);
    U.topmax.value=Math.max(L.sc>.01?L.lb+L.lt+160:0,L.cb>.01?L.base+CLOUDS.CBTOP+500:L.base+Math.min(6500,L.dev*(L.l>.01?5400:L.m>.01?3700:1300))+150);
    // height by height: top of the low clouds, underside and top of the middle ones
    U.gap_.value.set(L.cb>.01?1e5:U.topmax.value,L.mb-560-L.mt*.32);if(L.ac>.004)U.topmax.value=Math.max(U.topmax.value,L.mb+560+L.mt*1.4);
    U.cofm.value.set(E.cloudMX,E.cloudMZ);U.cofh.value.set(E.cloudHX,E.cloudHZ);
    // The banks up there lie along the wind they were born in. They keep that direction while they are to be seen, otherwise a whole sky would swing round with every shift of the wind
    const far=Math.abs(E.ms-aloft)>4*864e5;if(far||U.mq.value.x<.004)U.mdir.value.set(...E.midDir);if(far||U.hq.value.x<.01&&U.hq.value.z<.01&&U.cp.value.w<.004)U.hdir.value.set(...E.highDir);if(far)aloft=E.ms;
    // SUNLIGHT AT 1.5, 5 AND 11 KM. From up there the horizon lies lower: the Sun sets about 1.2, 2.3 and 3.4 degrees later than at sea level (and the air bends its light by nearly another degree), and what it sends has crossed less of the thick air
    if(sa>-4.6){[[U.slA,1500],[U.slB,5000],[U.slC,11000]].forEach(([u,h])=>{const a=sa+Math.acos(6371e3/(6371e3+h))/D+.8*(1-ss(-1,4,sa)),k=Math.exp(-h/11000),m=mass(Math.max(0,a*.92))-1,l=1-ss(1.5,15,a),b=ss(-.25,1.6,a)*(1-.25*(1-ss(-1,2.5,sa)));u.value.set(Math.exp(-tau[0]*m*k)*(1+.10*l)*b,.965*Math.exp(-tau[1]*m*(.45+.55*k))*(1-.16*l)*b,.88*Math.exp(-tau[2]*m*(.45+.55*k))*(1-.34*l)*b)});U.ldir.value.copy(U.sun.value)}
    else{const k=ss(-4.6,-7,sa);for(const n of['slA','slB','slC'])U[n].value.copy(U.keyc.value).multiplyScalar(k);U.ldir.value.copy(U.key.value)}
    U.undl.value=.16+.84*ss(-2.9,.4,sa);
    const d=.03+.97*Math.pow(U.day.value,.42),h=U.hor.value,hl=Math.max(.02,(h.x+h.y+h.z)/3),w=.2+.5*(1-ss(.12,.45,s[1])),f=(a,b,q)=>(a+(b-a)*c.storm)*(1-.14*c.rain)*d*(1+w*(q/hl-1));U.deck.value.set(f(.62,.505,h.x),f(.66,.535,h.y),f(.69,.57,h.z))}U.gloom.value=c.gloom;U.storm.value=c.storm;U.rain.value=c.rain;U.flash.value=E.flash;U.flashd.value.set(Math.sin(E.flashDir),-Math.cos(E.flashDir));
   U.mist.value=cl(1-Math.log(c.vis/.8)/Math.log(25/.8));U.ext.value=3.9/(c.vis*1000)/(1.18-.4*c.humid);
   U.coff.value.set(E.cloudX,E.cloudZ);U.rip.value.set(E.ripX,E.ripZ);const w=W.from*D;U.wkn.value=W.kn;U.wdir.value.set(-Math.sin(w),Math.cos(w));U.cgeo.value.set(Math.min(L_.base,L_.sc>.5?L_.lb:9e9),1000);
   // cloud in front of the Sun or Moon dims the direct light on the ship
   lp.y=U.key.value.y>.03?o.shade():0;shade+=(lp.y-shade)*Math.min(1,dt*1.6);
   // stars
   const T=A.th,ct=Math.cos(T*D),sn=Math.sin(T*D),cp=Math.cos(lat*D),sp=Math.sin(lat*D);su.re.value.set(-sn,ct,0);su.rn.value.set(-sp*ct,-sp*sn,cp);su.ru.value.set(cp*ct,cp*sn,sp);
   su.lim.value=5.7-Math.max(0,sa+16.5)*.5-1.5*ml;su.px.value=Math.max(.8,q.h/900);stars.visible=su.lim.value>-4.5&&!q.under&&c.gloom<.98;
   if(Math.abs(ms-pt)>60000){pt=ms;ASTRO.planets(ASTRO.jd(ms)).forEach((k,i)=>{pos.set(k.v,i*3);inf[i*2]=k.mag;inf[i*2+1]=[.8,1.5,.85,1.05][i]});pa.needsUpdate=ia.needsUpdate=true}
   // rain
   const wet=c.rain>.01&&!q.under;rainM.visible=wet;const e=cam.position;if(wet){const v=W.kn*.5144*.85,r=W.now*D,vx=-Math.sin(r)*v,vz=Math.cos(r)*v,vy=-(7.2+1.8*c.rain);{const f=sdt>0?dt:0;fall[0]+=vx*f;fall[1]+=vy*f;fall[2]+=vz*f} // drops hang still in a pause
    
    const f=(a,b)=>((a%b)+b)%b,F=(u,k,y)=>{const Y=fall[1]-e.y,B=box[1]*k;u.set(f(fall[0]-e.x,box[0]*k),f(Y,B),f(fall[2]-e.z,box[2]*k));return Math.floor(Y/B)%1024};ru.cyc.value.set(F(ru.off.value,1),F(ru.off2.value,F2),F(ru.off3.value,F3));ru.wnd.value.set(vx,0,vz);
    // the camera's own movement tilts the streaks; jumps of the camera do not count
    if(dt>0){ev.set((e.x-eye.x)/dt,(e.y-eye.y)/dt,(e.z-eye.z)/dt);if(ev.length()>45)ev.set(q.vx,0,q.vz)}ru.vel.value.lerp(ev.set(vx-ev.x,vy-ev.y,vz-ev.z),.25);rg.instanceCount=Math.round(RN*Math.min(1,.05+.95*Math.pow(c.rain,1.15)))}
   eye.copy(e);{const d=cam.getWorldDirection(ev),down=Math.max(.12,-d.y),s=Math.min(46,Math.max(0,e.y)/down*.85),l=Math.hypot(d.x,d.z)||1;splash.visible=wet&&e.y<75;if(splash.visible){spu.cen.value.set(e.x+d.x/l*s,e.z+d.z/l*s,Math.min(58,16+e.y*1.1+s*.45));sgm.setDrawRange(0,Math.round(SN*Math.min(1,.06+c.rain*.94)))}}
   const on=E.bolt>0&&E.flash>.05;if(on&&!had){const a=E.flashDir,R=E.boltR=2400+Math.random()*5300,near_=R/6400,X=q.x+Math.sin(a)*R,Z=q.z-Math.cos(a)*R,ux=Math.cos(a),uz=Math.sin(a);let j=0;for(let i=0;i<BN;i++){const y=(c.base+250)*(1-i/(BN-1));j+=(Math.random()-.5)*70;const wd=(i<3?3:9)*near_*(1-.45*i/BN);bp.set([X+ux*(j-wd),y,Z+uz*(j-wd),X+ux*(j+wd),y,Z+uz*(j+wd)],i*6)}ba.needsUpdate=true}had=on;bolt.visible=on&&!q.under;
   return A},
  // colour of distant haze for the island and ship, matching the sea's horizon
  fog(col){const h=U.hor.value,k=U.deck.value,g=ss(0,.9,U.gloom.value);col.setRGB(h.x*1.02*(1-g)+k.x*g,h.y*1.02*(1-g)+k.y*g,h.z*1.02*(1-g)+k.z*g)}}};
