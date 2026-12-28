// Sea, sky and cloud rendering. Clouds and their sea shadows use the same density function.
window.Ocean=function(U,scene,R){const ANI=R?R.capabilities.getMaxAnisotropy():4; // sharpest slanted-view filter this graphics card has
 // tileable fbm: R,G = cloud noise, B,A = slope of R (ripple normals)
 const S=512,lat=(p,s)=>{const g=Float32Array.from({length:p*p},()=>Math.random());return(x,y)=>{const X=x/S*p,Y=y/S*p,i=X|0,j=Y|0,f=X-i,h=Y-j,u=f*f*(3-2*f),v=h*h*(3-2*h),a=(I,J)=>g[(J%p)*p+(I%p)];return(a(i,j)*(1-u)+a(i+1,j)*u)*(1-v)+(a(i,j+1)*(1-u)+a(i+1,j+1)*u)*v}};
 const field=()=>{const o=[4,8,16,32,64,128].map(p=>lat(p)),d=new Float32Array(S*S);for(let y=0;y<S;y++)for(let x=0;x<S;x++)d[y*S+x]=o.reduce((s,f,i)=>s+f(x,y)*[.48,.25,.13,.08,.04,.02][i],0);
  const lo=d.reduce((a,b)=>Math.min(a,b),9),hi=d.reduce((a,b)=>Math.max(a,b),0);return d.map(v=>(v-lo)/(hi-lo))};
 const A=field(),B=field(),px=new Uint8Array(S*S*4),c8=v=>Math.max(0,Math.min(255,v));
 for(let y=0;y<S;y++)for(let x=0;x<S;x++){const i=y*S+x;px.set([A[i]*255,B[i]*255,c8(128+(A[y*S+(x+1)%S]-A[i])*2600),c8(128+(A[((y+1)%S)*S+x]-A[i])*2600)],i*4)}
 const tx=new THREE.DataTexture(px,S,S,THREE.RGBAFormat);tx.wrapS=tx.wrapT=THREE.RepeatWrapping;tx.magFilter=THREE.LinearFilter;tx.minFilter=THREE.LinearMipmapLinearFilter;tx.generateMipmaps=true;tx.anisotropy=ANI;tx.needsUpdate=true;U.ntex={value:tx};

 // foam net: walls between bubbles of open water, equalised so a threshold equals the covered fraction
 const cells=(n,wp)=>{const r=Float32Array.from({length:n*n*2},()=>Math.random()),d=new Float32Array(S*S);
  for(let y=0;y<S;y++)for(let x=0;x<S;x++){const i=y*S+x,X=x/S*n+(A[i]-.5)*wp,Y=y/S*n+(B[i]-.5)*wp,cx=Math.floor(X),cy=Math.floor(Y);let a=9,b=9;
   for(let v=-1;v<2;v++)for(let u=-1;u<2;u++){const k=(((cy+v)%n+n)%n*n+((cx+u)%n+n)%n)*2,q=Math.hypot(cx+u+r[k]-X,cy+v+r[k+1]-Y);if(q<a){b=a;a=q}else if(q<b)b=q}d[i]=a-b}return d};
 const rank=d=>{const o=new Uint32Array(S*S).map((_,i)=>i).sort((a,b)=>d[a]-d[b]),r=new Float32Array(S*S);o.forEach((k,i)=>r[k]=i/(S*S));return r};
 const c1=cells(13,5),c2=cells(33,7),c3=cells(61,9),F1=rank(c1.map((v,i)=>v+c2[i]*.55+(A[i]-.5)*.9)),F2=rank(c2.map((v,i)=>v+c3[i]*.7+(B[i]-.5)*.7)),fp=new Uint8Array(S*S*4);
 for(let i=0;i<S*S;i++)fp.set([F1[i]*255,F2[i]*255,0,255],i*4);
 const ft=new THREE.DataTexture(fp,S,S,THREE.RGBAFormat);ft.wrapS=ft.wrapT=THREE.RepeatWrapping;ft.magFilter=THREE.LinearFilter;ft.minFilter=THREE.LinearMipmapLinearFilter;ft.generateMipmaps=true;ft.anisotropy=ANI;ft.needsUpdate=true;U.ftex={value:ft};

 // SMALL WAVES: a tile of 90 real wave trains, 4 to 64 to the tile, most of them running within 60 degrees of its x axis, with shorter ones
 // spread wider. B,A: slope along and across. Laid out along the wind in the sea shader, instead of a shapeless noise.
 {const f=new Float32Array(S*S*3),TW=6.283185307;for(let i=0;i<90;i++){const k=4*Math.pow(16,(i+Math.random())/90),g=Math.sqrt(-2*Math.log(1-Math.random()))*Math.cos(TW*Math.random()),a=g*(.6+.45*Math.min(1,k/40)),m=Math.round(k*Math.cos(a)),n=Math.round(k*Math.sin(a)),kk=Math.hypot(m,n);if(kk<3)continue;const ph=Math.random()*TW,A=Math.pow(kk,-1.45);
   const cx=[],sx=[],cy=[],sy=[];for(let q=0;q<S;q++){cx[q]=Math.cos(TW*m*q/S+ph);sx[q]=Math.sin(TW*m*q/S+ph);cy[q]=Math.cos(TW*n*q/S);sy[q]=Math.sin(TW*n*q/S)}
   for(let y=0,j=0;y<S;y++)for(let x=0;x<S;x++,j+=3){const c=cx[x]*cy[y]-sx[x]*sy[y],si=sx[x]*cy[y]+cx[x]*sy[y];f[j]+=A*m*c;f[j+1]+=A*n*c;f[j+2]+=A*si}}
  let v=0,h=0;for(let j=0;j<f.length;j+=3){v+=f[j]*f[j]+f[j+1]*f[j+1];h+=f[j+2]*f[j+2]}v=Math.sqrt(v/(S*S*2));h=Math.sqrt(h/(S*S));const d=fp;
  // crests a little sharper than troughs: slopes grow where the water is high
  for(let i=0,j=0;i<S*S;i++,j+=3){const z=f[j+2]/h,e=1+.28*z;d[i*4+2]=c8(128+f[j]/v*34*e);d[i*4+3]=c8(128+f[j+1]/v*34*e)}
  // kept in the two spare channels of the foam net: graphics cards allow only 16 pictures in one shader, and the sea uses all of them
  ft.needsUpdate=true}
 // cha: direction of the two sets of small waves (cos, sin each), chw: their strength; they are turned to a new wind only while faded out
 U.cha={value:new THREE.Vector4(1,0,1,0)};U.chw={value:new THREE.Vector2(1,1)};
 // whitecap maps (foam.js), direction the wind sea runs to, lean of the wind waves, and the coast (terrain.js)
 U.cnear={value:null};U.cfar={value:null};U.capc={value:new THREE.Vector4()};U.cape={value:new THREE.Vector2(1,1)};U.capd={value:new THREE.Vector2()};U.capk={value:4};U.capj={value:.1};U.capsd={value:new THREE.Vector2(1,1)};U.wto={value:new THREE.Vector2(-1,0)};U.wsh={value:new THREE.Vector4(0,.85)};
 U.cstep={value:4};U.ctex={value:null};U.cbox={value:new THREE.Vector4(0,0,0,0)};U.surfp={value:new THREE.Vector2(0,8)};

 // PLACES CLOSE TO THE CAMERA. Far from the start of the map a graphics card knows a position only to the nearest centimetre, too coarse for fine ripples and bubbles.
 // So close detail is counted from the camera: crel is where the sea mesh and the ship are, seen from it; ro, rs and foa are where the camera is in each repeating pattern, worked out here with full precision.
 U.crel={value:new THREE.Vector4()};U.ro={value:[0,1,2].map(()=>new THREE.Vector2())};U.foa={value:new THREE.Vector2()};U.c64={value:new THREE.Vector2()};
 const TILE=[1.93,.81,.34],fr_=v=>v-Math.floor(v),near=(cam,X,Z)=>{const c=cam.position,h=U.hullp.value,o=sea.position,a=U.cha.value,r=U.rip.value,d=U.capd.value;U.crel.value.set(o.x-c.x,o.z-c.z,h.x-c.x,h.y-c.z);
  TILE.forEach((s,i)=>{const ax=i&1?a.z:a.x,ay=i&1?a.w:a.y,k=[.38,.3,.24][i],x=c.x-r.x*k,z=c.z-r.y*k;U.ro.value[i].set(fr_((x*ax+z*ay)/s),fr_((z*ax-x*ay)/s))});
  U.c64.value.set(64*fr_(c.x/64),64*fr_(c.z/64));U.foa.value.set(64*fr_((c.x-d.x)/64),64*fr_((c.z-d.y)/64))};
 const V3=()=>({value:new THREE.Vector3()});
 Object.assign(U,{key:V3(),keyc:V3(),sunc:V3(),zen:V3(),hor:V3(),glow:V3(),arch:V3(),belt:V3(),ember:V3(),plum:V3(),und:V3(),amb_:V3(),belth:{value:.1},after:V3(),mnor:V3(),deck:V3(),lum:{value:1},moont:{value:MOONTEX()},moon:V3(),tosun:V3(),gpole:V3(),gcen:V3(),moonl:{value:0},night:{value:0},high:{value:.3},rain:{value:0},flash:{value:0},flashd:{value:new THREE.Vector2(1,0)},coff:{value:new THREE.Vector2()},rip:{value:new THREE.Vector2()},wdir:{value:new THREE.Vector2(0,1)},cgeo:{value:new THREE.Vector2(850,1300)},over:{value:0},wkn:{value:12},ext:{value:1/18000},udep:{value:0},ucol:V3(),uvis:{value:21}});
 // key: light source (Sun, or Moon at night) and keyc its colour; zen, hor, glow: sky colours for the current Sun height
 const COMMON=`uniform float t,lum,day,cover,gloom,storm,mist,air,moonl,night,high,rain,flash,ext,udep,uvis;uniform vec3 ucol,sun,key,keyc,sunc,zen,hor,glow,arch,belt,ember,plum,after,moon,deck;uniform float belth;uniform vec2 coff,rip,wdir,cgeo,flashd;uniform sampler2D ntex;
 // Every texture read inside a branch or loop names its detail level (Lw = log2 of 512 x metres per pixel). Without that, Windows
 // graphics drivers cannot skip the branch and do all the work for every pixel.
 float Lw=-9.;float skyT=1.;
 vec4 tl(vec2 q,float s){return textureLod(ntex,q/s,max(Lw-log2(s),0.));}
 // two rotated scales hide the texture repeat
 float nz(vec2 q,float s){float l=max(Lw-log2(s),0.);return clamp(((textureLod(ntex,q/s,l).r+textureLod(ntex,mat2(.8,.6,-.6,.8)*q/(s*2.31)+.37,max(l-1.2,0.)).g)*.5-.5)*1.5+.5,0.,1.);}
${WATERCORE}
 vec3 clearSky(vec3 d){float y=max(d.y,0.),mu=max(dot(d,sun),0.);vec3 c=mix(hor,zen,pow(y,.45));
  float az=max(dot(normalize(d.xz+1e-4),normalize(sun.xz+1e-4)),0.);
  // twilight: warm band low on the Sun's side, pale arch above it, and opposite the pink belt over the Earth's own shadow
  // from the horizon up: red, orange, pale gold to pink, then the purple light, which spreads wide over the side of the Sun. No band has an edge or the same height everywhere.
  {float a2=az*az,w_=y*(1.+.16*sin(d.x*2.3+d.z*1.7)),pu=(w_-.27)/(w_<.27?.20:.30);c+=ember*exp(-w_*w_*420.-w_*9.)*(.08+.32*a2+.60*a2*a2*a2)+glow*exp(-w_*8.)*(.1+.36*a2+.54*a2*a2*a2)+arch*exp(-w_*3.1)*(.22+.78*a2)+plum*exp(-pu*pu)*(.20+.80*az*sqrt(az));}
  float anti=max(-dot(normalize(d.xz+1e-4),normalize(sun.xz+1e-4)),0.),bz=(y-belth)/(.045+.45*belth);
  c*=1.-min(1.,belt.r*4.)*.5*anti*smoothstep(.2,-1.2,bz);c+=belt*exp(-bz*bz)*(.12+.88*anti);
  // air glow round the Sun: wider and stronger in haze and when the Sun is low
  float lowS=1.-smoothstep(0.,.35,sun.y);
  // Two Henyey-Greenstein lobes: fine salt haze (wide) and larger droplets (narrow, the bright aureole). More of both in poor visibility.
  float h1=.0336/pow(1.5776-1.52*mu,1.5),h2=.01075/pow(1.8649-1.86*mu,1.5),hz_=clamp(ext*9000.,.2,1.);
  c+=sunc*(h1*(.055+.115*lowS+.05*hz_)+h2*(.011+.024*lowS+.012*hz_))*(1.-.45*mist);
  // the lowest air is full of fine salt and moisture: a pale veil that thickens towards the horizon in uneven, very faint layers, brighter and warmer on the Sun's side
  float vl_=exp(-y*13.)*(.80+.20*sin(y*96.+az*2.3+1.7*sin(d.x*3.1+d.z*2.2))*exp(-y*30.));vec3 vc_=mix(hor,vec3(dot(hor,vec3(.3,.45,.25))),.35)*(1.02+.10*az*az)+sunc*(.018+.05*pow(mu,6.));
  c=mix(c,vc_,vl_*(.20+.16*hz_)*day);return c;}
 #ifdef BODIES
 uniform vec3 tosun,gpole,gcen,mnor;uniform sampler2D moont;
 vec3 bodies(vec3 d,vec3 c){
  // Milky Way: faint band along the galactic equator, brighter towards its centre
  float b=dot(d,gpole),band=exp(-b*b/.022)*(.35+.65*smoothstep(-.2,1.,dot(d,gcen)));vec3 r=cross(gpole,gcen);vec2 gq=vec2(atan(dot(d,r),dot(d,gcen))*.55,b*1.4);
  if(night>.02)c+=vec3(.1,.104,.125)*band*(.35+1.1*textureLod(ntex,gq,0.).r*textureLod(ntex,gq*2.7+.3,0.).g)*night*(1.-.8*moonl)*smoothstep(.02,.35,d.y)*(1.-mist);
  // SUN. Three separate things: the disc and the glow of the air close to it are here, the camera lens is in look.js.
  if(sun.y>-.02&&dot(d,sun)>.8){const float RS=.0098;vec3 es=d-sun,sx=normalize(cross(vec3(0.,1.,0.),sun)),sy=cross(sun,sx);float lw=1.-smoothstep(0.,.3,sun.y),a=length(es);
   // low down the air flattens it, and the edge is darker than the middle
   vec2 sq=vec2(dot(es,sx),dot(es,sy)/mix(1.,.84,1.-smoothstep(-.01,.1,sun.y)))/RS;float r2=dot(sq,sq),mxs=max(sunc.r,.001);vec3 tn=sunc/mxs;
   vec3 dc=mix(vec3(1.),tn*vec3(1.,.93+.07*sq.y,.8+.2*sq.y),lw)*(1.-.35*lw*(1.-sqrt(max(1.-r2,0.))));
   c+=dc*min(mxs*6.,1.)*mix(70.,1.5,sqrt(lw))*(1.-smoothstep(mix(.9,.55,lw),mix(1.06,1.45,lw),sqrt(r2)))*(1.-.75*mist);
   c+=sunc*(.35/(1.+pow(a/.017,2.)))*(1.-.4*mist);}
  // MOON: photograph of the near side (moon.js), turned to its true position angle and lit by the real direction to the Sun,
  // so phase and tilt follow from geometry. Drawn 3.2 times its true width: at true size it would be only 8 pixels wide.
  const float R0=.0145;float cm=dot(d,moon),w=length(d-moon)/R0;
  if(cm>.9&&moon.y>-.03){float ou=max(w-1.,0.);vec3 warm=mix(vec3(1.,.7,.42),vec3(1.,.975,.93),smoothstep(0.,.35,moon.y));
   c+=mix(warm,vec3(.7,.8,1.),.45)*moonl*(.26*exp(-ou*1.3)+.085*exp(-ou*.3)*(1.+1.5*mist))*(1.-day)*smoothstep(.96,1.04,w)*smoothstep(-.02,.03,moon.y);
   if(w<1.05){vec3 e=(d-moon*cm)/sin(R0),Nn=normalize(mnor-moon*dot(mnor,moon)),X=cross(moon,Nn);float q=dot(e,e);vec2 uv=vec2(dot(e,X),dot(e,Nn));
    vec4 tx=textureLod(moont,uv*.4925+.5,clamp(log2(2.*pxm*384./(2.*R0))-.9,0.,6.));vec3 n=normalize(e-moon*sqrt(max(1.-q,.0004)));vec2 sl=(tx.gb-.5)*1.1;
    float ls=dot(normalize(n-X*sl.x-Nn*sl.y),tosun),l=pow(clamp(ls*1.15+.02,0.,1.),.55)*smoothstep(-.06,.1,dot(n,tosun));
    float al=.36+.86*pow(tx.r,1.15);
    c+=warm*al*(l*1.16+.02*night)*mix(1.,.42,day)*(1.-smoothstep(.93,1.03,sqrt(q)))*(1.-mist)*smoothstep(-.02,.0,d.y);}}
  return c;}
 #endif
 #ifdef AIR
 // the sky behind all clouds: clear air, or the even grey far above a closed cloud layer, with haze and mist low down. skyT: how much of Sun, Moon and stars gets through
 vec3 airSky(vec3 d){float y=max(d.y,0.);vec3 c=clearSky(d),c0=c;skyT=1.;float ga=smoothstep(0.,.9,gloom);vec3 hc=mix(hor,deck*1.04,ga);
  if(gloom>.01){ // sometimes open and pale just above the horizon
   float gap=smoothstep(.42,.72,textureLod(ntex,normalize(d.xz+1e-4)*.24+.31+coff*2e-6,3.).r)*exp(-y*y*55.)*(1.-.5*rain);vec3 g=deck*mix(1.04,.9,y)+(deck*.30+glow*.55+after*.5+ember*.4)*gap;
   c=mix(c,g,ga*.95);skyT*=1.-ga*.97;c0=mix(c0,hc,ga);}
  float hv=clamp(ext*9000.,0.,1.),hb=exp(-y*mix(24.,11.,hv))*mix(.42,.8,hv);c=mix(c,mix(c0,hc*1.03,day*day*.6),hb);skyT*=1.-hb;
  float ma=mist*(1.-smoothstep(0.,.45,y))*.92;skyT*=1.-ma;return mix(c,mix(hc,c0,.3*(1.-ga))*(1.-.04*storm),ma);}
 // lightning lights the clouds from inside, most where it strikes
 vec3 flashOn(vec3 d,float T){return vec3(.5,.56,.74)*flash*(1.-T)*(.22+1.1*pow(max(dot(normalize(d.xz+1e-4),flashd),0.),7.)*(1.-.5*max(d.y,0.)));}
 #endif
 // the finished sky, stored once and looked up by direction (see skycache.js)
 uniform sampler2D envt;vec3 envSky(vec3 d){return textureLod(envt,vec2(atan(d.z,d.x)*.15915494+.5,sqrt(clamp(d.y,0.,1.))),0.).rgb;}`;

 const S0=Geo.toLocal(Geo.AREA.start.lat,Geo.AREA.start.lon),poly=a=>({value:a.map(([la,lo])=>{const q=Geo.toLocal(la,lo);return new THREE.Vector2(q.e-S0.e,S0.n-q.n)})});
 // hand-placed approximations, NOT traced from imagery or charts

 U.reefA=poly([[12.50,-81.690],[12.522,-81.673],[12.552,-81.667],[12.585,-81.669],[12.608,-81.683],[12.614,-81.702],[12.585,-81.700],[12.550,-81.701],[12.515,-81.705]]);
 U.reefB=poly([[13.295,-81.378],[13.312,-81.338],[13.348,-81.325],[13.390,-81.323],[13.422,-81.343],[13.432,-81.372],[13.390,-81.368],[13.350,-81.362],[13.318,-81.372]]);
 // Dome: the clouds come from the half-size picture made by skycache.js; Sun, Moon and Milky Way are drawn here at full sharpness.
 U.skyt={value:null};U.pxm=U.pxa;U.envt={value:null};U.csm={value:null};U.csc={value:new THREE.Vector3(0,0,1)};U.rbox={value:new THREE.Vector4(0,0,1,1)};
 U.eyes={value:new THREE.Vector3()};U.bfoam={value:null};U.bfc={value:new THREE.Vector4()};U.bwave={value:null};U.bwc={value:new THREE.Vector2()}; // foam and moved water around the ship, filled by hullwater.js
 U.reeft={value:null};
 // distances to both reef outlines, drawn once into a picture at start-up (San Andres left, Providencia right)

 const skyMat=new THREE.ShaderMaterial({uniforms:U,side:THREE.BackSide,depthWrite:false,
  vertexShader:'varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_Position.z=gl_Position.w*.999999;}',
  fragmentShader:`#define BODIES
#define AIR
uniform float pxm,over;
${COMMON}uniform sampler2D skyt;uniform vec2 res;varying vec3 v;void main(){vec3 d=normalize(v);
 if(d.y<-.05){gl_FragColor=vec4(mix(hor,vec3(.02,.09,.15)*(.05+.95*day),smoothstep(-.05,-.2,d.y)),1.);return;} // below the horizon: hidden by the sea itself
 vec2 u=gl_FragCoord.xy/res,o=.6/vec2(textureSize(skyt,0));vec4 s=over>.5?vec4(0.,0.,0.,1.):(textureLod(skyt,u+vec2(o.x,o.y*.4),0.)+textureLod(skyt,u-vec2(o.x,o.y*.4),0.)+textureLod(skyt,u+vec2(o.x*.4,-o.y),0.)+textureLod(skyt,u+vec2(-o.x*.4,o.y),0.))*.25;
 vec3 c=airSky(d);if(d.y>-.03&&s.a*skyT>.004)c+=bodies(d,vec3(0.))*skyT;gl_FragColor=vec4(c*s.a+s.rgb+flashOn(d,s.a*skyT),1.);}`});
 const sky=new THREE.Mesh(new THREE.SphereGeometry(9000,48,24),skyMat);scene.add(sky);

 // SHARED WAVE FIELD: drawn sea and ship physics use these same 24 waves. 17 belong to the wind sea, 7 to the swell.
 // Each wave keeps its own direction and length for life. After a few minutes it fades out and a new one is drawn from the
 // current wind and swell, so the sea keeps changing, never loops, and turns with the wind without spinning.
 const NW=17,NC=24,rnd=Math.random,gauss=()=>Math.sqrt(-2*Math.log(1-rnd()))*Math.cos(6.2832*rnd()),D2=Math.PI/180;
 const HS=ENV.HS,tpOf=ENV.tp,amp=new Float32Array(NC);U.amp={value:amp};U.wv={value:Array.from({length:NC},()=>new THREE.Vector4(0,0,0,0))};U.wind={value:12};U.sdir={value:new THREE.Vector2(-1,0)};U.shipDepth=1000;
 const C=Array.from({length:NC},()=>({k:1,kx:0,kz:0,omega:1,phase:0,age:0,life:1,bearing:0,length:10})),now_={wh:0,sh:0,kn:0,wf:65,sf:70,wt:5,st:9};
 const born=(c,i)=>{const wind=i<NW,tp=wind?now_.wt:now_.st,wp=6.2832/tp;let w,b;
  if(wind){const lo=Math.log(.78),hi=Math.log(Math.min(3,Math.max(1.05,2.65/wp))),x=Math.exp(lo+(hi-lo)*(i+rnd())/NW);w=wp*x;b=now_.wf+180+(i%2?1:-1)*(.2+.9*Math.abs(gauss()))*Math.min(46,21+11*x)}
  else{w=wp*(.86+.3*(i-NW+rnd())/(NC-NW));b=now_.sf+180+gauss()*9}
  w=Math.max(.36,Math.min(2.7,w));const k=w*w/9.81,a=b*D2;Object.assign(c,{k,kx:Math.sin(a)*k,kz:-Math.cos(a)*k,omega:w,phase:rnd()*6.2832,age:0,life:110+rnd()*170,bearing:((b%360)+360)%360,length:6.2832/k})};
 const ang=(a,b)=>Math.abs(((a-b+540)%360+360)%360-180);let first=true,hsNow=0;
 // dt and U.simt are simulation time, so the waves keep pace with the ship at every time compression.
 // q: grid directions in degrees, wind speed kn, wind sea and swell heights (m) and periods (s)
 // WIND WAVES LEAN FORWARD: the front face is shorter and steeper than the back, more so in strong wind. lean 0 gives the even swell shape.
 // mean and variance of the shape are measured once for each lean, so that wave heights stay exactly as ordered.
 // SHARP: how much of the narrower crest (u*u) is mixed into the shape of a wind wave. Crests become short and defined, troughs long and flat.
 const SHARP=.55,shape=a=>{let m=0,v=0;for(let i=0;i<256;i++){const t=(i+.5)/256*6.283185307,u=.5+.5*Math.sin(t-a*(1+Math.sin(t))),y=2*u*(Math.sqrt(u)*(1-SHARP)+u*SHARP);m+=y;v+=y*y}m/=256;return[a,m,v/256-m*m]},SH=Array.from({length:40},(_,i)=>shape(i*.012));let sh_=SH[10];
 const STOKES=1.15;let kst=0,sst=0;const ch=[{a:null,w:1},{a:null,w:1}];
 const update=(dt,q)=>{const n=now_,k=first?1:1-Math.exp(-dt/8),t=U.simt.value,to=(a,b)=>a+(((b-a+540)%360+360)%360-180)*k;n.wh+=(q.windHs-n.wh)*k;n.sh+=(q.swellHs-n.sh)*k;n.wt+=(q.windTp-n.wt)*k;n.st+=(q.swellTp-n.st)*k;n.wf=to(n.wf,q.windFrom);n.sf=to(n.sf,q.swellFrom);
  if(first)C.forEach((c,i)=>{born(c,i);c.age=30+rnd()*(c.life-60)});first=false;
  let e1=0,e2=0;const wp=6.2832/n.wt,sp=6.2832/n.st;
  C.forEach((c,i)=>{const wind=i<NW,off=ang(c.bearing,(wind?n.wf:n.sf)+180);c.age+=dt*(off>75?4:1);if(c.age>=c.life)born(c,i);
   const x=c.omega/(wind?wp:sp),s=wind?x**-4*Math.exp(-1.25*x**-4):Math.exp(-(((x-1)/.13)**2)),u=Math.min(1,c.age/28,(c.life-c.age)/28),env=Math.max(0,u*u*(3-2*u)),g=(s*Math.max(.03,Math.cos(Math.min(off,88)*D2)))*env*env+1e-9;amp[i]=g;wind?e1+=g:e2+=g});
  // the crest-weighted wave shape below carries .53 * 1.15 of a squared amplitude as variance
  {const f=Math.min(1,Math.max(0,(q.kn-5)/22));sh_=SH[Math.round((.2+.24*f)/.012)];
   // SECOND-ORDER WAVES (Stokes): where waves meet and pile up, the crest grows higher and sharper and the trough shallower, by k/2*(h*h - its mean).
   // It couples all the waves, so a crossing is more than the sum of its parts. z: k of the steepest part of the sea, w: mean of h*h.
   const kp=39.48/9.81/(n.wt*n.wt),s2=(n.wh*n.wh+n.sh*n.sh)/16;kst=Math.min((STOKES-.85*Math.min(1,Math.max(0,n.wh-3)/5))*kp*(n.wh*n.wh/16)/Math.max(s2,1e-6),.16/Math.sqrt(s2+1e-6));sst=s2;U.wsh.value.set(sh_[0],sh_[1],kst,sst)}
  const v1=(n.wh/4)**2/(sh_[2]*1.15)/e1,v2=(n.sh/4)**2/(.53*1.15)/e2;C.forEach((c,i)=>{amp[i]=Math.min(Math.sqrt(amp[i]*(i<NW?v1:v2)),c.length*.042);U.wv.value[i].set(c.kx,c.kz,i*1.7,(c.phase-c.omega*t)%6.283185307)});
  {// spread of height and of downwind slope, for the whitecaps
   const wx=Math.sin((n.wf+180)*D2),wz=-Math.cos((n.wf+180)*D2);U.wto.value.set(wx,wz);let sh=0,ss=0,sj=0;C.forEach((c,i)=>{const a2=amp[i]*amp[i]*1.15;sj+=a2*.53*c.k*c.k;sh+=a2*(i<NW?sh_[2]:.53);ss+=a2*.5625*(c.kx*wx+c.kz*wz)**2});U.capj.value=Math.sqrt(sj);U.capsd.value.set(Math.max(.02,Math.sqrt(sh)),Math.max(.004,Math.sqrt(ss)));
   // small waves turn with the wind, one set at a time
   ch.forEach((c,i)=>{const want=Math.atan2(wz,wx)+(i?-.5:.3);if(c.a===null){c.a=want;c.w=1}const off=Math.abs(Math.atan2(Math.sin(c.a-want),Math.cos(c.a-want))),o=ch[1-i];c.out=c.out?c.w>0:off>.2&&o.w>=1&&!o.out;if(c.out){c.w=Math.max(0,c.w-dt/6);if(c.w<=0){c.a=want;c.out=false}}else c.w=Math.min(1,c.w+dt/6);U.cha.value.setComponent(i*2,Math.cos(c.a));U.cha.value.setComponent(i*2+1,Math.sin(c.a));U.chw.value.setComponent(i,c.w)});
   const T=Math.max(4.5,Math.min(11,n.sh>.3?n.st:n.wt));U.surfp.value.y+=(T-U.surfp.value.y)*(1-Math.exp(-dt/60));U.surfp.value.x=(U.surfp.value.x+dt/U.surfp.value.y)%4096}
  hv++;hsNow=Math.hypot(n.wh,n.sh);U.sea.value=hsNow/2;n.kn+=(q.kn-n.kn)*k;U.wind.value=n.kn;U.sdir.value.set(-Math.sin(n.sf*D2),Math.cos(n.sf*D2))};
 // written with half the angle y = ph/2 + pi/4: then .5+.5*sin(ph) = sin(y)^2, its root is |sin(y)| and cos(ph) = 2 sin(y) cos(y). The same numbers with a third less work
 const wave=(f,m='')=>Array.from({length:NC},(_,i)=>f(i)?(i<NW?`w=wv[${i}];ph=dot(p,w.xy)+w.w;e=1.-wsh.x*cos(ph);ph-=wsh.x*(1.+sin(ph));`:`w=wv[${i}];ph=dot(p,w.xy)+w.w;e=1.;`)+`u=max(.5+.5*sin(ph),0.);s=sqrt(u);a=amp[${i}]${m}*(1.+.55*sin((p.y*w.x-p.x*w.y)*.23+w.z));${i<NW?`h+=a*(2.*u*(s*${(1-SHARP).toFixed(3)}+u*${SHARP.toFixed(3)})-wsh.y);g+=a*(s*${(1.5*(1-SHARP)).toFixed(4)}+u*${(2*SHARP).toFixed(4)})*cos(ph)`:'h+=a*(2.*u*s-.85);g+=a*1.5*s*cos(ph)'}*e*w.xy;`:'').join('');
 const H=`uniform vec4 wsh;uniform float amp[24];uniform vec4 wv[24];float shoal(float d){float q=(d-8.)/5.;return mix(.12,1.,smoothstep(.5,10.,d))*(1.+.35*exp(-q*q));}
 float limit(float h,float d){return clamp(h*shoal(d),-.4*d-.1,.4*d+.1);}
 vec3 Hg(vec2 p,float fine){p+=vec2(sin(p.y*.0131)+sin(p.y*.037)*.4,sin(p.x*.0172)+sin(p.x*.043)*.4)*14.;float h=0.,ph,u,a,s,e;vec2 g=vec2(0.);vec4 w;${wave(i=>i<9||i>=NW)} if(fine>0.){${wave(i=>i>=9&&i<NW,'*fine')}}g*=1.+2.*wsh.z*h;h+=wsh.z*(h*h-wsh.w);return vec3(h,g);}
 float H(vec2 p){return Hg(p,1.).x;}`;
 // depth (m) applies the Smith effect: wave pressure fades below the surface, short waves fastest.
 // Same formula as the shader. Per-frame terms are prepared once; waves too small to matter are left out.
 const F=n=>new Float64Array(n),hx=F(NC),hz=F(NC),hw=F(NC),hm=F(NC),ha=F(NC),hk=F(NC),he=F(NC),hl=F(NC),hc=F(NC);let hs2=1,hn=0,ht=NaN,hd=-1,hv=0,hq=-1;
 const prep=(t,depth)=>{hn=0;let big=0;for(let i=0;i<NC;i++)big=Math.max(big,amp[i]);for(let i=0;i<NC;i++){if(amp[i]<big*.004)continue;const c=C[i];hx[hn]=c.kx;hz[hn]=c.kz;hw[hn]=(c.phase-c.omega*t)%6.283185307179586;hm[hn]=i*1.7;ha[hn]=amp[i];hl[hn]=i<NW?sh_[0]:0;hc[hn]=i<NW?sh_[1]:.85;hk[hn++]=c.k}ht=t;hq=hv;hd=-1};
 const height=(px,pz,depth=0)=>{const t=U.simt.value;if(t!==ht||hq!==hv)prep(t);if(depth!==hd){hd=depth;hs2=Math.exp(-2*depth*39.48/9.81/(now_.wt*now_.wt));for(let i=0;i<hn;i++)he[i]=ha[i]*Math.exp(-hk[i]*depth)}
  const x=px+(Math.sin(pz*.0131)+Math.sin(pz*.037)*.4)*14,z=pz+(Math.sin(px*.0172)+Math.sin(px*.043)*.4)*14;
  let h=0;for(let i=0;i<hn;i++){let q=x*hx[i]+z*hz[i]+hw[i];if(hl[i]>0)q-=hl[i]*(1+Math.sin(q));const u=.5+.5*Math.sin(q);h+=he[i]*(1+.55*Math.sin((z*hx[i]-x*hz[i])*.23+hm[i]))*((hl[i]>0?2*u*(Math.sqrt(u)*(1-SHARP)+u*SHARP):2*u*Math.sqrt(u))-hc[i])}
  h+=kst*(h*h-sst*hs2);const d=U.shipDepth,q=(d-8)/5,u=Math.max(0,Math.min(1,(d-.5)/9.5)),sh=(.12+.88*u*u*(3-2*u))*(1+.35*Math.exp(-q*q));return Math.max(-.4*d-.1,Math.min(.4*d+.1,h*sh))};
 // water level, and the sideways speed of the water at the surface (m/s) in flow.ux, flow.uz
 const flow=(px,pz)=>{const t=U.simt.value;if(t!==ht||hq!==hv)prep(t);const x=px+(Math.sin(pz*.0131)+Math.sin(pz*.037)*.4)*14,z=pz+(Math.sin(px*.0172)+Math.sin(px*.043)*.4)*14;let h=0,ux=0,uz=0;
  for(let i=0;i<hn;i++){let q=x*hx[i]+z*hz[i]+hw[i];if(hl[i]>0)q-=hl[i]*(1+Math.sin(q));const u=.5+.5*Math.sin(q),e=ha[i]*(1+.55*Math.sin((z*hx[i]-x*hz[i])*.23+hm[i]))*((hl[i]>0?2*u*(Math.sqrt(u)*(1-SHARP)+u*SHARP):2*u*Math.sqrt(u))-hc[i]),c=e*Math.sqrt(9.81/hk[i]);h+=e;ux+=c*hx[i];uz+=c*hz[i]}
  h+=kst*(h*h-sst);const d=U.shipDepth,q=(d-8)/5,u=Math.max(0,Math.min(1,(d-.5)/9.5)),sh=(.12+.88*u*u*(3-2*u))*(1+.35*Math.exp(-q*q));flow.ux=ux*sh;flow.uz=uz*sh;return Math.max(-.4*d-.1,Math.min(.4*d+.1,h*sh))};
 const sample=(x,z)=>({elevation:height(x,z),slopeX:(height(x+1,z)-height(x-1,z))/2,slopeZ:(height(x,z+1)-height(x,z-1))/2,significantHeight:hsNow,peakPeriod:tpOf(hsNow),
  components:C.map((c,i)=>({amplitude:amp[i],wavelength:c.length,period:2*Math.PI/c.omega,bearing:c.bearing,phase:c.phase}))});

 const geo=new THREE.PlaneGeometry(2,2,360,360);geo.rotateX(-Math.PI/2);const P=geo.attributes.position;
 for(let i=0;i<P.count;i++){const x=P.getX(i),z=P.getZ(i),m=900+58000*Math.pow(Math.max(Math.abs(x),Math.abs(z)),4);P.setXYZ(i,x*m,0,z*m)}
 // size of the big grid's cells there, m
 const CELL=(x,z)=>{const S=Math.max(Math.abs(x),Math.abs(z));let s=Math.min(S/900,Math.pow(S/58000,.2));for(let i=0;i<6;i++)s-=(s*(900+58000*s**4)-S)/(900+290000*s**4);return(900+290000*s**4)/180};
 // Finer water around the ship, laid out along the hull: the big grid has points only every 5 m, too few to show water moving at the plating.
 // It replaces the big grid there (the big one is cut out in the shader). X: metres forward, Z: metres to starboard. bw 1: surface, 2: skirt that closes the seam.
 const PATCH={x0:-110.5,x1:64.5,y:42.5};
 {const old=geo.attributes.position.array,ix=Array.from(geo.index.array),v=[],bw=[],b0=old.length/3,hb=x=>x<-53.6?6.2:6.3*(1-Math.exp(-Math.pow(Math.max(0,52-x)/15,1.25))),
   out=[0,.5,1.05,1.7,2.4,3.2,4.1,5.2,6.4,7.8,9.4,11.2,13.2,15.4,17.8,20.3,22.9,25.5,28,30.4,32.6,34.5],X=[];for(let x=PATCH.x0;x<PATCH.x1;x+=x>-60?1:1.4)X.push(x);X.push(PATCH.x1);
  const Y=x=>{const h=hb(x),r=[0,h*.45,h*.8];for(const w of out)r.push(Math.min(h-.15+w,PATCH.y-(34.5-w)*.05));r[r.length-1]=PATCH.y;return[...r.slice(1).reverse().map(q=>-q),...r]};
  const rows=[X[0]-.01,...X,X[X.length-1]+.01],NL=Y(0).length+2;rows.forEach((x,i)=>{const y=Y(x),end=i===0||i===rows.length-1;[-PATCH.y-.01,...y,PATCH.y+.01].forEach((q,j)=>{v.push(x,0,q);const rim=i===1||i===rows.length-2||j===1||j===NL-2;bw.push(end||j===0||j===NL-1?2:rim?3:1)})});
  const sk=[];for(let i=0;i<rows.length-1;i++)for(let j=0;j<NL-1;j++){const a=b0+i*NL+j,b=a+NL;(i===0||j===0||i===rows.length-2||j===NL-2?sk:ix).push(a,a+1,b,a+1,b+1,b)}
  const all=new Float32Array(old.length+v.length),w=new Float32Array(all.length/3);all.set(old);all.set(v,old.length);w.set(bw,b0);for(let i=0;i<b0;i++)w[i]=-CELL(old[i*3],old[i*3+2]);
  for(const k of Object.keys(geo.attributes))geo.deleteAttribute(k);geo.setAttribute('position',new THREE.BufferAttribute(all,3));geo.setAttribute('bw',new THREE.BufferAttribute(w,1));const n0=(360*360)*6;
  // Beyond 1800 m no wave lifts the grid any more: it is a flat plane there, and its cells are far thinner than a pixel. Six by six of them become one. The picture stays
  // the same, but no pixel is worked out several times over for triangles too thin to see. Where the big cells meet the fine ones, they take over all the fine points.
  const big=[],Q=6,far=[],isf=(I,J)=>Math.max(Math.min(Math.abs(I*Q-180),Math.abs((I+1)*Q-180)),Math.min(Math.abs(J*Q-180),Math.abs((J+1)*Q-180)))>=90,B=360/Q,at=(i,j)=>j*361+i;
  for(let J=0;J<B;J++)for(let I=0;I<B;I++){if(!isf(I,J)){for(let j=J*Q;j<(J+1)*Q;j++)for(let k=(j*360+I*Q)*6;k<(j*360+(I+1)*Q)*6;k++)big.push(ix[k]);continue}
   const ring=[],side=(on,i,j,di,dj)=>{for(let k=0;k<Q;k+=on?1:Q)ring.push(at(i+di*k,j+dj*k))},f=(a,b)=>a>=0&&b>=0&&a<B&&b<B&&!isf(a,b),x=I*Q,y=J*Q;
   side(f(I-1,J),x,y,0,1);side(f(I,J+1),x,y+Q,1,0);side(f(I+1,J),x+Q,y+Q,0,-1);side(f(I,J-1),x+Q,y,-1,0);
   if(ring.length===4)far.push(ring[0],ring[1],ring[3],ring[1],ring[2],ring[3]);else{const m=at(x+3,y+3);ring.forEach((v,k)=>far.push(m,v,ring[(k+1)%ring.length]))}}
  geo.setIndex(ix.slice(n0).concat(big,far))} // the patch first: the big grid below it is then skipped by the depth test
 // THE SEA IS DRAWN IN THREE STEPS, so that every pixel is worked out exactly once. Its triangles are small, and a graphics card works in blocks of 2 x 2 pixels for each
 // triangle: drawn directly, the long calculation below ran about 1.7 times for every pixel. Now 1. the mesh writes only where the water is (place), 2. one flat pass works out
 // the light of each pixel (light), 3. the mesh is drawn once more into the picture with these finished colours (sea), with smoothed edges as before.
 const seaVert=`attribute float bw;uniform vec3 eyes;uniform vec4 hullp,bfc,crel;varying vec2 vr_;uniform vec2 bwc;uniform sampler2D bwave;varying float big;varying vec2 dk_;uniform vec3 hullt;uniform float t,sea;uniform sampler2D dtex;uniform vec4 gref;uniform vec2 gpos;varying vec3 wp;${H}
  uniform sampler2D ctex,reeft;uniform vec4 cbox,wcen;uniform vec2 wext;uniform sampler2D wkel;
  // depth of the water and the share of the waves that reaches a place (island.js; outside an island: the coarse depth grid, open to the sea).
  // Shelter only lowers the waves in water too shallow for the ship, so the ship and the water round it always follow the same waves.
  float edge_(vec2 u){vec2 a=min(u,1.-u);return cbox.z>0.?min(a.x,a.y):-1.;}
  vec2 deepAt(vec2 p){vec2 u=(p-cbox.xy)*cbox.zw;float e=edge_(u);if(e>0.){float d=max(-textureLod(ctex,u,0.).r,0.);return vec2(d,mix(mix(1.,textureLod(reeft,u,3.).a,smoothstep(0.,.07,e)),1.,smoothstep(6.,14.,d)));}float k=textureLod(dtex,gref.xy+(p-gpos)*gref.zw,0.).r;return vec2(k*k*1000.,1.);}
  float sink_(vec3 v){float d=length(v);return min(min(d*.0008,.7),3.*abs(v.y)/d);}
  float lift(vec2 p){float f=1.-smoothstep(600.,1800.,distance(p,modelMatrix[3].xz)),y=0.,ey_=1.-eyes.z*(1.-smoothstep(4.,15.,distance(p,eyes.xy)));/* see eyes in under.js */if(f>0.){vec2 k=deepAt(p);float s_=0.;vec2 kn=(p-wcen.xy)*wext.x;float m=max(abs(kn.x),abs(kn.y));if(m<.97)s_=textureLod(wkel,kn*.5+.5,0.).w*(1.-smoothstep(.86,.97,m))*ey_;y=limit(H(p)*k.y+s_,k.x)*f;} // s_: the waves of the ship (wake.js)
  
   if(bfc.w>.5){vec2 k=(p-bwc)*bfc.z;if(max(abs(k.x),abs(k.y))<1.)y+=textureLod(bwave,k*.5+.5,0.).r*f*ey_;}return y;}
  // height of the big grid's flat triangles at a place: the rim of the fine water takes it, so the two surfaces meet without a step
  vec2 gp(vec2 i){vec2 a=i/180.-1.;float s=max(abs(a.x),abs(a.y));s*=s;return modelMatrix[3].xz+a*(900.+58000.*s*s);}
  float flat_(vec2 p){vec2 l=p-modelMatrix[3].xz;float S=max(abs(l.x),abs(l.y)),s=min(S/900.,pow(max(S,1e-3)/58000.,.2));for(int i=0;i<5;i++){float c=s*s*s*s;s-=(s*(900.+58000.*c)-S)/(900.+290000.*c);}
   float c=s*s*s*s;vec2 g=(l/(900.+58000.*c)+1.)*180.,i=floor(g),r=g-i;float b=lift(gp(i+vec2(0.,1.))),d=lift(gp(i+vec2(1.,0.)));
   if(r.x+r.y<1.){float a=lift(gp(i));return a+r.x*(d-a)+r.y*(b-a);}float e=lift(gp(i+1.));return e+(1.-r.x)*(b-e)+(1.-r.y)*(d-e);}
  void main(){vec4 q=modelMatrix*vec4(position,1.);vr_=bw>.5?crel.zw+vec2(hullp.z*position.x-hullp.w*position.z,hullp.w*position.x+hullp.z*position.z):position.xz+crel.xy;if(bw>.5)q=vec4(hullp.x+hullp.z*position.x-hullp.w*position.z,0.,hullp.y+hullp.w*position.x+hullp.z*position.z,1.);q.y=bw>1.5?flat_(q.xz):lift(q.xz);
   // THE FOREDECK KEEPS THE SEA OUT. Between deck and bulwark the sea is not drawn until it stands higher than the bulwark; then it pours in over the
   // edge and slopes down to the deck. What stays behind is the water of deckwater.js. dk_: x how far inside the bulwark, y sea level in the ship's own height
   dk_=vec2(-9.,0.);if(bw>.5&&position.x>25.&&position.x<56.){float X=position.x,b_=6.27*(1.-pow(clamp((X-28.)/25.6,0.,1.),2.45)),pl=hullt.x+X*hullt.y+position.z*hullt.z;dk_=vec2(min(b_-abs(position.z),(X-28.5)*.7),q.y-pl);dk_.x-=.7*clamp(6.1-dk_.y,0.,1.2)*clamp((X-37.)/8.,0.,1.); /* the plating leans outward here */
    q.y=mix(q.y,mix(min(q.y,pl+4.95),q.y,smoothstep(6.2,7.,dk_.y)),smoothstep(0.,1.1,dk_.x));}
   big=step(bw,.5);wp=q.xyz;if(bw>1.5&&bw<2.5)q.y+=cameraPosition.y<q.y?.5:-.5; /* the rim that closes the seam: always on the side one cannot see */
   if(bw<.5){vec2 r=q.xz-hullp.xy;vec2 i_=vec2(87.5-abs(dot(r,hullp.zw)+23.),42.5-abs(dot(r,vec2(-hullp.w,hullp.z))));float m_=min(i_.x,i_.y);q.y-=2.5*smoothstep(-1.6*bw,-1.6*bw+8.,m_);q.y-=(cameraPosition.y<q.y?-1.:1.)*sink_(cameraPosition-q.xyz)*smoothstep(-90.,-35.,m_);} /* and lies a hair behind it where the two overlap, so shallow water is never drawn twice */ /* the coarse grid sinks out of the way under the fine water */
   gl_Position=projectionMatrix*viewMatrix*q;}`;
 // which parts of the mesh are not to be drawn: the wrong face, the foredeck, and the coarse grid under the fine one
 const CUT=`uniform float pxa,udep;uniform vec3 w_line;uniform vec4 hullp;varying vec3 wp;varying vec2 vr_,dk_;varying float big;
  bool cut_(){if(w_line.x!=0.||w_line.y!=0.){float w_=dot(vec3(gl_FragCoord.xy,1.),w_line);if((w_>0.)==gl_FrontFacing)return true;} // the waterline crosses the picture: each side shows only its own face
   if(dk_.x>.12&&dk_.y<6.2&&dk_.y>4.9)return true;if(big>.5){vec2 r_=wp.xz-hullp.xy;float X_=dot(r_,hullp.zw),Y_=dot(r_,vec2(-hullp.w,hullp.z));vec3 c_=cameraPosition-wp;float cd_=length(c_),el_=max(abs(c_.y)/cd_,.01),e_=min((1.5*pxa*cd_+min(min(cd_*.0008,.7),3.*el_))/el_,5.); /* the two seas overlap by about a pixel: cut exactly at the edge, single pixels belonged to neither and drew a dotted rectangle */
    if(X_>-110.5+e_&&X_<64.5-e_&&abs(Y_)<42.5-e_)return true;}return false;}`;
 // STEP 1. x,z: place seen from the camera, y: height, w: a whole number: 1 water is here, +2 its upper side, +4 x the samples in the shadow of the ship (0 to 9), +64 x water pouring over the bulwark (0 to 1023)
 const placeMat=new THREE.ShaderMaterial({uniforms:U,vertexShader:seaVert,fragmentShader:CUT+`uniform sampler2D smap;uniform mat4 smat;uniform vec3 sfit;
  void main(){if(cut_())discard;float r_=0.,n=0.;if(dk_.x>0.&&dk_.y>6.)r_=smoothstep(7.3,6.5,dk_.y)*smoothstep(6.,6.2,dk_.y)*smoothstep(-.1,.7,dk_.x);
   vec4 s4=smat*vec4(wp,1.);s4.xyz/=s4.w;if(s4.x>0.&&s4.x<1.&&s4.y>0.&&s4.y<1.&&s4.z<1.)for(int i=0;i<15;i++){float a=float(i)*2.39996;
    float q=dot(textureLod(smap,s4.xy+vec2(cos(a),sin(a))*sqrt((float(i)+.5)/15.)*.2*sfit.xy,0.),(255./256.)/vec4(16777216.,65536.,256.,1.));n+=step(q,s4.z-.002);}
   gl_FragColor=vec4(vr_.x,wp.y,vr_.y,1.+(gl_FrontFacing?2.:0.)+4.*n+64.*floor(r_*1023.+.5));}`});
 // STEP 2.
 const lightMat=new THREE.ShaderMaterial({uniforms:U,depthFunc:THREE.GreaterDepth,depthWrite:false,vertexShader:'void main(){gl_Position=vec4(position.xy,1.,1.);}', // as far away as possible and drawn only in front of something nearer, so the card skips every pixel without water
 
  fragmentShader:'layout(location=1) out highp vec4 glint_;\n#define DROP {gl_FragColor=vec4(0.,0.,0.,-1.);glint_=vec4(0.);return;}\n'+COMMON+`${FOGLIB}uniform vec3 amb_;uniform float sea,pxa,gsplit;uniform vec3 csc;uniform highp sampler2D splace;uniform vec2 ro[3],foa;uniform vec4 wkb[5];uniform vec4 hullp,gref,wcen,rbox,bfc;uniform vec2 bwc;uniform sampler2D csm,bfoam,bwave;uniform vec2 wext;uniform sampler2D rmap,dtex,ftex,wnear,wfar,wkel;uniform vec2 res,gpos;${H}
  vec3 wp;vec2 vr_;bool up_,whole_;float pour_,shade_;
  uniform float wind;uniform float capk;uniform vec2 capd,capsd,sdir,wto,chw,cape,surfp;uniform vec4 cha,capc;uniform sampler2D cnear,cfar;uniform float cstep;uniform sampler2D ctex,reeft;uniform vec4 cbox;
  // depth of the water and the share of the waves that reaches a place (island.js; outside an island: the coarse depth grid, open to the sea).
  // Shelter only lowers the waves in water too shallow for the ship, so the ship and the water round it always follow the same waves.
  float edge_(vec2 u){vec2 a=min(u,1.-u);return cbox.z>0.?min(a.x,a.y):-1.;}
  vec2 deepAt(vec2 p){vec2 u=(p-cbox.xy)*cbox.zw;float e=edge_(u);if(e>0.){float d=max(-textureLod(ctex,u,0.).r,0.);return vec2(d,mix(mix(1.,textureLod(reeft,u,3.).a,smoothstep(0.,.07,e)),1.,smoothstep(6.,14.,d)));}float k=textureLod(dtex,gref.xy+(p-gpos)*gref.zw,0.).r;return vec2(k*k*1000.,1.);}
  // 0..1, higher on the strands of the foam net
  // The foam picture without its repeat: which part of it is used changes from place to place, blended between two random offsets.
  vec2 ft(vec2 q,float s,float l){float k=tl(q,s*19.).r*9.,i=floor(k),f=smoothstep(.25,.75,k-i);l=max(Lw-l,0.);q/=s;if(f<.01||f>.99)return textureLod(ftex,q+sin(vec2(3.7,7.3)*(f<.5?i:i+1.)),l).rg;return mix(textureLod(ftex,q+sin(vec2(3.7,7.3)*i),l).rg,textureLod(ftex,q+sin(vec2(3.7,7.3)*(i+1.)),l).rg,f);}
  float web(vec2 q){vec2 w=vec2(tl(q,61.).r,tl(q.yx,97.).g)*7.;return clamp((ft(q+w,33.,5.04).r*.46+ft(mat2(.8,.6,-.6,.8)*(q-w)+t*.06,13.1,3.71).g*.34+(Lw>8.5?.1:ft(mat2(.28,.96,-.96,.28)*q-t*.05,4.7,2.23).g*.2)-.5)*1.55+.5,0.,1.);}
  // rings from rain drops: each cell holds one drop at a time
  vec2 drops_(vec2 q,float sz,float sp){q/=sz;vec2 c=floor(q),o=vec2(0.);float h=fract(sin(dot(c,vec2(127.1,311.7)))*43758.5),a=fract(t*sp+h);vec2 d=fract(q)-.5-(vec2(fract(h*17.3+floor(t*sp+h)*.37),fract(h*31.7+floor(t*sp+h)*.61))-.5)*.5;float r=length(d)+1e-3,w=(r-a*.42)*30.;return d/r*sin(w)*exp(-w*w*.12)*(1.-a);}
  
  // small waves: a runs along the wind. (Read without naming the change per pixel: naming it costs far more time.)
  vec2 cw(vec2 q,float s,vec2 a){vec2 r=vec2(dot(q,a),dot(q,vec2(-a.y,a.x))),v=texture2D(ftex,r/s).ba-.5;return v.x*a+v.y*vec2(-a.y,a.x);}
  // the same waves in small tiles, counted from the camera (see near() above); x, y: how the place changes from pixel to pixel
  vec2 cf(vec2 q,float s,vec2 a,vec2 o,vec2 x,vec2 y){mat2 m=mat2(a.x,-a.y,a.y,a.x);vec2 v=textureGrad(ftex,m*q/s+o,m*x/s,m*y/s).ba-.5;return v.x*a+v.y*vec2(-a.y,a.x);}
  // BUBBLES. Cells of a random size and place, calculated for every pixel, so their walls stay sharp at any distance. n: cells in 64 m, after which the pattern repeats.
  // x: distance to the nearest centre, y: how much farther the second one is (0 on the wall between two bubbles), z: a number for this bubble
  bool in_(vec2 p,vec4 b){return p.x>b.x&&p.y>b.y&&p.x<b.z&&p.y<b.w;}
  uvec2 pcg(ivec2 v){uvec2 u=uvec2(v)*1664525u+1013904223u;u.x+=u.y*1664525u;u.y+=u.x*1664525u;u^=u>>16u;u.x+=u.y*1664525u;u.y+=u.x*1664525u;return u^(u>>16u);}
  vec3 bubb(vec2 q,int n){q*=float(n)/64.;vec2 i=floor(q),f=q-i;ivec2 I=ivec2(i);float a=9.,b=9.,id=0.;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){ivec2 g=ivec2(x,y),c=I+g;c-=n*ivec2(floor(vec2(c)/float(n)));uvec2 h=pcg(c);vec2 o=vec2(g)+vec2(h&65535u)/65535.-f;float w=float(h.x>>16u)/65535.,e=length(o)-w*.22;if(e<a){b=a;a=e;id=w;}else if(e<b)b=e;}return vec3(max(a,0.),b-a,id);}
  vec2 sr(vec2 q,float s,vec2 a){mat2 m=mat2(a.x,a.y,-a.y,a.x);return(texture2D(ntex,m*q/s).ba-.5)*m;}
  // The change of the place from one pixel to the next, the mean of both sides. Across the edge of a wave the step is far too large: there only the side where the same water goes on counts.
  vec3 step_(vec4 c,ivec2 q,ivec2 d){vec4 a=texelFetch(splace,q+d,0),b=texelFetch(splace,q-d,0);vec3 u=a.xyz-c.xyz,v=c.xyz-b.xyz;float U_=dot(u,u),V_=dot(v,v);return a.w<.5&&b.w<.5?vec3(0.):b.w<.5?u:a.w<.5?v:max(U_,V_)<9.*min(U_,V_)?(u+v)*.5:U_<V_?u:v;}
  void surface(){ivec2 q0=ivec2(gl_FragCoord.xy);vec4 P0=texelFetch(splace,q0,0);if(P0.w<.5)DROP
   {int k=int(P0.w);up_=(k&2)!=0;shade_=float(k>>2&15);pour_=float(k>>6)/1023.;}
   vr_=P0.xz;wp=vec3(P0.x+cameraPosition.x,P0.y,P0.z+cameraPosition.z);vec3 X0=step_(P0,q0,ivec2(1,0)),Y0=step_(P0,q0,ivec2(0,1));
   vec2 p=wp.xz,gx0=X0.xz,gy0=Y0.xz;float dist=distance(wp,cameraPosition);
   {vec3 e_=dFdx(P0.xyz)-X0,f_=dFdy(P0.xyz)-Y0;whole_=dot(e_,e_)<=.25*dot(X0,X0)+1e-8&&dot(f_,f_)<=.25*dot(Y0,Y0)+1e-8;} // false: the edge of a wave runs through this block of four pixels, and differences between them say nothing
   if(dist>175.&&w_line.x==0.&&w_line.y==0.&&w_line.z>0.){vec3 d_=(wp-cameraPosition)/dist;gl_FragColor=vec4(w_glow(d_,dist)+w_in(d_,dist),1.);return;} // under water nothing of the surface itself can be seen this far away
  Lw=log2(512.*pxa*dist/sqrt(clamp(abs(cameraPosition.y-wp.y)/dist,.01,1.)));
  vec2 cu_=(p-cbox.xy)*cbox.zw,de_=deepAt(p);float d0=de_.x,h0,ie_=edge_(cu_),isl=step(0.,ie_),foot=exp2(Lw)/512.,sd_=1e4;vec4 S_=vec4(.5,0.,0.,1.);
  if(isl>0.){sd_=textureLod(ctex,cu_,0.).g;if(sd_<-.75*foot-.6)DROP if(d0<60.)S_=textureLod(reeft,cu_,max(Lw-9.-log2(cstep),0.));} // no sea on land: the measured shoreline decides, not the depth picture
  // little haze close by, salt haze low over the sea far out; rain comes in curtains
  float od=dist*ext*mix(1.,1.2,air),fg;if(rain>.02)od*=1.+rain*1.1*(nz(p-rip*6.,1300.)-.45);od=od*od/(od+.25)+1.42*(1.-exp(-pow(dist/8600.,1.5)))/(1.+max(cameraPosition.y-60.,0.)/500.);fg=min(1.,1.015*(1.-exp(-od)));
  if(fg>=1.&&w_line.x==0.&&w_line.y==0.&&w_line.z<=0.){vec3 v_=normalize(cameraPosition-wp);gl_FragColor=vec4(envSky(normalize(vec3(-v_.x,.012,-v_.z))),1.);return;} // fully hidden by haze or rain: nothing else to work out
  vec3 wv=dist<5000.?Hg(p,1.-smoothstep(500.,1100.,dist)):vec3(0.);wv*=de_.y;h0=limit(wv.x,d0);vec3 N=vec3(-wv.y*shoal(d0),1.,-wv.z*shoal(d0));
  float gust=.55+.9*tl(p-rip*2.5,1900.).g,rough=min(.1+.062*wind+.1*min(sea,3.),1.9)*gust*(1.-.3*rain);vec2 rp=vec2(-rip.y,rip.x);
  float hd=distance(p,hullp.xy),wand=smoothstep(60.,900.,hd);
  // THE WAKE. wkb: boxes round the stretches of the track (wake.js); outside them its maps are empty and are not read
  vec4 wk=vec4(0.);vec4 kv=vec4(0.);if(in_(p,wkb[0])||in_(p,wkb[1])||in_(p,wkb[2])||in_(p,wkb[3])){vec2 wq=p+(textureLod(ntex,p/83.,max(Lw-8.4,0.)).rg-.5)*(4.+13.*wand)+(textureLod(ntex,p/610.,max(Lw-11.25,0.)).gr-.5)*34.*wand,un=(wq-wcen.xy)*wext.x,uf=(wq-wcen.zw)*wext.y;
   float inN=1.-smoothstep(.86,.97,max(abs(un.x),abs(un.y))),inF=1.-smoothstep(.9,.99,max(abs(uf.x),abs(uf.y)));
   if(inF>0.&&inN<1.)wk=textureGrad(wfar,uf*.5+.5,gx0*wext.y*.5,gy0*wext.y*.5)*inF;if(inN>0.)wk=mix(wk,textureGrad(wnear,un*.5+.5,gx0*wext.x*.5,gy0*wext.x*.5),inN);}
  if(in_(p,wkb[4])){vec2 kn=(p-wcen.xy)*wext.x;float kf=1.-smoothstep(.86,.97,max(abs(kn.x),abs(kn.y)));if(kf>0.)kv=textureLod(wkel,kn*.5+.5,0.)*kf;}
  vec2 ca=cha.xy,cb=cha.zw;
  // The two largest ripple pictures are kept low: they look like waves of 5 to 15 m, but know nothing of the real ones and used to hide them. What they lack in steepness goes into the roughness below.
  // the two small pictures are bent a little from place to place, so that their repeats never line up into a grid in the glitter
  vec2 g=vec2(0.),suv=gl_FragCoord.xy/res;if(dist<5000.||suv.x>rbox.x-.1&&suv.x<rbox.z+.1&&1.-suv.y>rbox.y-.1&&1.-suv.y<rbox.w+.1){vec2 pb_=p+(textureLod(ntex,p/57.,max(Lw-7.8,0.)).rg-.5)*6.5+(textureLod(ntex,p.yx/21.3,max(Lw-6.4,0.)).gr-.5)*2.4;
  g=((cw(p-rip,61.,ca)*chw.x+cw(p-rip*.85,37.,cb)*chw.y)*.42+cw(pb_-rip*.55+17.,13.7,ca)*chw.x*.7+cw(pb_-rip*.45,5.3,cb)*chw.y*.55*(.45+1.1*tl(p-rip*.5,41.).g))*(.55+.9*tl(p-rip*1.7,310.).r)+sr(p+rp*.5-rip*.6,43.,vec2(-.826,-.564))*.4;} // beyond 5 km only the mirror image of the ship needs them
  float near_r=rain>.01?1.-smoothstep(60.,240.,dist):0.;
  g*=mix(.55,1.,de_.y);N.xz-=g*rough*(1.-.55*wk.z)+kv.xy*2.2;h0+=kv.w*.55;
  // FINE RIPPLES, 2 to 40 cm long, in three sizes, each drawn only while it is larger than a pixel. fr_: how much of the fine steepness is now visible, so it is not counted a second time as roughness.
  vec3 N0=N;float fr_=0.,mp=Lw-9.;vec2 dqx=gx0,dqy=gy0;if(dist<140.&&up_){float mu_=.45+1.1*tl(p-rip*.8,23.).g,a0=1.-smoothstep(-6.2,-3.4,mp),a1=1.-smoothstep(-7.2,-4.6,mp),a2=1.-smoothstep(-8.3,-5.9,mp);
   vec2 q_=vr_+(tl(p-rip*.4,3.7).ba-.5)*.16,s_=cf(q_,1.93,ca,ro[0],dqx,dqy)*chw.x*.60*a0*mu_;if(a1>0.)s_+=cf(q_,.81,cb,ro[1],dqx,dqy)*chw.y*.56*a1*(1.55-mu_*.6);if(a2>0.)s_+=cf(q_,.34,ca,ro[2],dqx,dqy)*chw.x*.54*a2*mu_;
   N.xz-=s_*rough*mix(.55,1.,de_.y)*(1.-.5*wk.z);fr_=a0*.42+a1*.32+a2*.26;}
  if(near_r>0.)N.xz+=(drops_(p,1.1,1.6)+drops_(p.yx+3.7,.63,2.1)+drops_(p+9.1,2.3,1.1))*near_r*min(1.,rain*1.5)*.32;
  if(wk.w>.004)N.xz-=(tl(p+t*vec2(.365,-.657),7.3).ba-.5+(tl(p.yx-t*vec2(.377,.203),2.9).ba-.5)*.7)*min(wk.w,.75)*1.3;
  float swell=clamp(h0/max(sea,.3),-1.,1.),foam=0.,aer=wk.y;if(wk.x+wk.w>.004){
   // eddies: the foam picture is wound up by two sizes of swirl, so it breaks into curls and cells instead of fading as one ribbon
   // (the swirls themselves hold nothing finer than about 5 and 2 m, or the picture would fold over itself and show as single flickering dots)
   vec2 q1=p,e1=textureLod(ntex,(p+vec2(t*.21,-t*.13))/67.,max(Lw-6.07,5.2)).ba-.5;q1+=vec2(-e1.y,e1.x)*62.;e1=textureLod(ntex,(q1-vec2(t*.17,t*.23))/23.,max(Lw-4.52,5.2)).ba-.5;q1+=vec2(-e1.y,e1.x)*21.;
   float n1=nz(q1,27.),n2=nz(q1.yx+3.,9.7),cel=(1.-abs(2.*n1-1.))*.45+n2*.35+nz(p+7.,83.)*.2;
   // dense core of the propeller wash; round it the wide, airy foam of the hull water
   float core_=min(wk.w*1.6,1.)*smoothstep(.62-.5*wk.w,.86-.36*wk.w,cel),out_=wk.x*smoothstep(.5,.78,cel)*.62;
   foam=max(max(core_,out_)*(1.-.12*swell*min(sea,1.)),foam);}
  if(pour_>0.){float r_=pour_;foam=max(foam,r_*smoothstep(.75-.6*r_,1.05-.6*r_,web(p*1.7)+.12));} // tumbling where it pours over the bulwark
  // WATER MOVED BY THE SHIP: slopes, white water, bubbles, and how far the water has been carried (qf), from hullwater.js
  vec2 qf=vec2(0.);if(bfc.w>.5){vec2 fq=(p-bfc.xy)*bfc.z;float fe=1.-smoothstep(.82,.98,max(abs(fq.x),abs(fq.y)));if(fe>0.){vec2 hs_=textureLod(bwave,(p-bwc)*bfc.z*.5+.5,0.).gb;N.xz-=hs_*fe;vec4 fm=textureLod(bfoam,fq*.5+.5,0.);qf=fm.ba*fe;
   foam=mix(foam,max(fm.r,foam*smoothstep(-66.,-108.,dot(p-hullp.xy,hullp.zw))),fe);aer=mix(aer,min(fm.g,1.),fe);}}
  // SLOPES TOO SMALL TO SEE. Waves finer than a pixel are averaged away by distance. Their steepness must not vanish with them: it becomes roughness
  // (lost, a variance of slope). This is what spreads the Sun into a broad path and keeps the far sea from turning into a mirror.
  float far1=smoothstep(500.,5000.,dist),kp=(1.-far1)*(1.-far1);vec4 ls=smoothstep(vec4(-.1,-.7,-2.1,-3.5),vec4(3.6,2.9,1.5,.15),vec4(mp));
  float vr=.0354*rough*rough,lost=vr*max(1.46-dot(1.-ls,vec4(.176,.176,.49,.30))*kp-.27*fr_,.004)+1.35*capsd.y*capsd.y*(1.-(1.-.35*smoothstep(500.,1100.,dist))*kp);
  N=normalize(mix(N,vec3(0.,1.,0.),far1));
  if(w_wet()>0.){ // THE SURFACE FROM BELOW. Inside about 48 degrees from the vertical the sky shows through, squeezed into a bright round window;
   // beyond it the surface is a mirror, which shows the open water below or, in shallow water, the sand.
   float sl_=sqrt(max(lost,0.));{float nr_=1.-smoothstep(12.,75.,dist);if(nr_>0.){N.xz-=(cw(p-rip*.35,1.9,ca)*.5+cw(p-rip*.3+5.,.83,cb)*.42)*rough*nr_*1.1;if(dist<34.)N.xz-=(cw(p-rip*.24+3.,.41,ca)+cw(p.yx-rip.yx*.2,.19,cb).yx)*.3*rough*(1.-smoothstep(10.,34.,dist));}} // the finest ripples, only seen from close by
   vec3 I=normalize(wp-cameraPosition),M_=normalize(vec3(N.x*.9,N.y,N.z*.9));float im=dot(I,M_);if(im<.02)M_=normalize(M_+I*(.02-im)*1.02);
   vec3 r_=reflect(I,M_),T_=refract(I,-M_,1.333),c;r_.y=min(r_.y,-.02);float rs=d0/-r_.y;c=w_ray(r_,0.,rs)*clamp(1.-1.15*dot(M_.xz,I.xz)/max(length(I.xz),.05),.6,1.6); // ripples leaning one way mirror the bright upper water, those leaning the other way the dark depth
   
   if(d0<40.){vec2 q=wp.xz+r_.xz*rs;c+=vec3(.8,.76,.65)*(.8+.4*nz(q,37.))*(w_l0*1.15+w_sun*.75+w_up)*1.25*exp(-w_kd*d0-w_c*min(rs,300.));}
   // Each pixel holds many ripples too small to draw. Some of them still let the sky through where the average slope already mirrors, so the edge between
   // sky and mirror is soft, and softer the rougher and farther the water is. A hard edge here is what looks painted.
   float ci_=dot(I,M_),sg0=clamp(.035+.55*sl_+.0011*dist,.035,.2),tr_=smoothstep(.661-sg0,.661+2.4*sg0,ci_);tr_*=.55+.45*tr_;if(dot(T_,T_)<.5)T_=normalize(I-M_*ci_+M_*.05);
   if(tr_>.002){float fr=1.-.98*tr_,mu=max(dot(T_,key),0.);
    // the sky is taken a little brighter than from above: an eye or a camera down here is set for the darker water
    vec3 s_=min(envSky(normalize(vec3(T_.x,max(T_.y,.02),T_.z)))*vec3(.92,1.02,1.)*1.55+.08*w_p.w+keyc*(1.3*pow(mu,48.)+.22*pow(mu,6.))*w_p.z,vec3(1.3,1.36,1.36))+min(keyc,1.2)*9.*pow(mu,420.)*w_p.z;c=mix(s_,c,fr);}
   // FOAM FROM BELOW: the same whitecaps, wake and hull foam as on top. It holds back the sky, so it is a soft grey veil inside the bright window, and it
   // glows with the light coming through it, so it is the brightest thing where the surface is a dark mirror. Under it hangs milky water full of bubbles.
   float di_=distance(wp,cameraPosition);if(di_<260.){vec2 pf=p-capd-wv.yz*capk,ps=pf+(vec2(tl(pf,9.7).r,tl(pf.yx,11.9).g)-.5)*3.2,un_=(ps-capc.xy)*cape.x;vec3 cap=max(abs(un_.x),abs(un_.y))<.97?textureLod(cnear,un_*.5+.5,clamp(Lw-9.+1.6+log2(cape.x*330.),0.,6.)).rgb:vec3(0.);
    float f=clamp(max(foam,max(cap.g*1.05,cap.r*(.38+.34*cap.r))),0.,1.),net=f>.04?web(pf-qf):0.,gr_=0.;if(f>.04||aer>.03){vec2 fq_=pf-qf;gr_=di_<70.?textureLod(ftex,fq_/3.1+.3,max(Lw-1.63,0.)).g*.5+textureLod(ftex,mat2(.8,.6,-.6,.8)*fq_/1.07,max(Lw-.1,0.)).r*.5:.5;gr_=mix(gr_,.5,smoothstep(25.,70.,di_));net=clamp(net+(gr_-.5)*.42,0.,1.);}float th_=smoothstep(.99-f,1.4-f,net),fi_=smoothstep(.8-f,1.24-f,net)*smoothstep(.04,.13,f),mi_=clamp(aer*.55+wk.y*.3+cap.g*.5+cap.r*.2,0.,.8);if(mi_>.02)mi_*=.55+.6*nz(p+t*.2,7.);
    vec3 lt_=w_l0*.55+vec3(.38,.50,.56)*w_p.w+keyc*vec3(.13,.16,.18)*w_p.z;c=mix(c,lt_*vec3(.76,.95,1.)*(.8+.4*gr_),min(mi_,.8)*(.45+.5*gr_));c=mix(c,lt_*vec3(1.02,1.02,1.)*(.5+.42*net+.5*gr_*gr_),clamp(th_*.9+fi_*.4,0.,.92)*(1.-smoothstep(160.,260.,di_)));}
   vec3 dv_=(wp-cameraPosition)/di_;gl_FragColor=vec4(c*exp(-w_c*di_)+w_glow(dv_,di_)+w_in(dv_,di_),1.);return;}
  vec3 V=normalize(cameraPosition-wp);
  vec3 D=reflect(-V,N);float sg_=sqrt(lost),nv_=clamp(dot(N,V),0.,1.);D.y=abs(D.y)+.015+.9*sg_*(1.-nv_);D=normalize(D);
  // mean Fresnel reflection of a rough sea (Bruneton, Neyret, Holzschuch 2010)
  float F=.02+.98*pow(1.-nv_,5.*exp(-2.69*sg_))/(1.+22.7*sg_*sqrt(sg_));F*=.86;
  float nt_=1.-smoothstep(-.05,.02,sun.y),cs=0.;if(key.y>.02&&cover>.01){vec2 cq_=(p+key.xz/max(key.y,.12)*(cgeo.x+cgeo.y*.3)-coff-csc.xy)*csc.z+.5;cs=textureLod(csm,cq_,0.).r;
   // the Moon: soft, wide cloud shadows, so its light lies on the sea as one path instead of separate bright pools
   if(nt_>0.){float r_=900.*csc.z,a_=0.;for(int i=0;i<4;i++){float g_=float(i)*1.5708+.4;a_+=textureLod(csm,cq_+vec2(cos(g_),sin(g_))*r_*(i-i/2*2==0?1.:2.4),0.).r;}cs=mix(cs,.55*(a_+cs)/5.+.12*cs,nt_);}}
  float lit=(1.-.75*cs)*(1.-gloom)*(1.-mist);
  // sunlight that has to come through fog first
  float fsh=1.;if(fgA.x>.004&&key.y>.02){float kf_=isl>0.?exp(-max(sd_,0.)/2600.):0.;vec2 fm_=fogMap(p+key.xz/max(key.y,.12)*fgA.z*.35,kf_);float T_=fgA.z*fm_.y*(.35+.75*fm_.x);fsh=exp(-min(fm_.x*fgA.y*T_*.5/max(key.y,.12),6.));lit*=.25+.75*fsh;}
  // ship reflection: three samples along the vertical, wider when the water is rougher; mirror images smear that way
  vec2 rb=vec2(suv.x,1.-suv.y)+mix(N0.xz,N.xz,.35)*vec2(.03,.055);float rs=.004+.011*rough;vec4 rf=vec4(0.);if(rb.x>rbox.x&&rb.y>rbox.y&&rb.x<rbox.z&&rb.y<rbox.w)rf=(textureLod(rmap,clamp(rb,0.,1.),0.)+textureLod(rmap,clamp(rb+vec2(0.,rs),0.,1.),0.)+textureLod(rmap,clamp(rb-vec2(0.,rs),0.,1.),0.))/3.;
  float dep=d0;
  vec3 water=vec3(.004,.07,.14);
  water*=.82+.36*tl(p,5300.).g;
  water=mix(vec3(.012,.16,.27),water,smoothstep(40.,300.,dep));
  water=mix(vec3(.02,.36,.38),water,smoothstep(8.,45.,dep));
  water=mix(vec3(.2,.55,.45),water,smoothstep(0.,10.,dep));
  vec3 deep=water*(.1+.9*lum)*(.62+.38*lit)*amb_*amb_; // in twilight the daylight that enters the water is violet
  float lv=1.;if(gloom>.05)lv=mix(1.,.6+.8*nz(p-coff,6100.),gloom);deep*=lv; // light through an uneven grey sky
  // THE BODY OF THE WAVES. Down in a trough the neighbouring waves hide part of the sky and mirror themselves in the slopes, so it is darker; a crest is thin and lets
  // light through, most on the side that faces the viewer. dh_: height in units of half the significant wave height. Both follow the real waves only.
  float dh_=clamp(h0/max(sea,.05),-1.5,1.6)*smoothstep(.1,.8,sea)*(1.-smoothstep(1500.,4500.,dist));
  deep*=1.+.2*dh_;
  float face=pow(max(dot(N.xz+kv.xy*1.3,V.xz),0.)*3.,1.5)*(.35*tl(p+t*.71,71.).r+.5*smoothstep(.1,1.4,dh_));
  deep+=vec3(0.,.09,.1)*clamp(face,0.,1.)*day*lit;
  if(rain>.01)deep=mix(deep,vec3(.17,.225,.245)*day*(1.-.35*storm),rain*.32*(.7+.6*nz(p-rip*3.,53.)));deep+=vec3(.06,.08,.12)*flash;
  float surf=0.;
  // SHALLOW WATER ROUND THE ISLANDS. The floor is as pale or dark as the satellite picture shows it; water takes red first, then green, then blue (same numbers as
  // the estimate of the depth, for display values). So sand flats, grass beds and drop-offs are where they really are, and there is no band of one colour along the shore.
  if(isl>0.&&d0<60.){vec3 at_=exp(-d0*vec3(.33,.082,.050)),fl_=mix(vec3(.075,.115,.075),vec3(.70,.68,.55),S_.r)*(.84+.32*nz(p,430.));if(dist<900.)fl_*=1.+(nz(p,31.)*.6+nz(p,7.)*.4-.5)*.34*(1.-smoothstep(250.,900.,dist));
   vec3 col_=(vec3(.010,.150,.235)*(1.-exp(-d0*vec3(.33,.11,.085)))+fl_*at_)*(.1+.9*lum)*(.65+.35*lit);deep=mix(col_,deep,smoothstep(34.,60.,d0));}
  // WAVES THAT BREAK. On the reef line seen in the picture, wherever the waves are too high for the depth, and at last on the shore. The lines of broken water
  // come from wind sea and swell (sdir), one for each wave period, each leaving foam that fades until the next one. Calm sea: hardly any.
  if(isl>0.&&d0<30.&&sea>.03){float Hs_=sea*2.*S_.a,far2=smoothstep(3.,14.,foot),n1=nz(p,210.);
   float rf_=S_.g*smoothstep(.12,.9,sea);if(rf_>.01){float w_=dot(p,-sdir)/34.+surfp.x+nz(p,260.)*2.6+n1*.8,i_=floor(w_),f_=w_-i_,on_=smoothstep(.22,.55,nz(p+i_*57.,140.));surf=rf_*mix(on_*max(1.25*exp(-f_*4.5),.75*exp(-f_*1.5))*(.6+.6*nz(p,19.)),.62*(.5+.7*nz(p,140.)),far2);aer=max(aer,rf_*.5);}
   float ov_=smoothstep(.72,1.02,2.*sea*S_.a/(.52*d0+.06))*smoothstep(.15,.6,Hs_)*(1.-smoothstep(4.,8.,d0));if(ov_>.01&&sd_>25.){float w_=dot(p,-sdir)/27.+surfp.x+n1*2.4,i_=floor(w_),f_=w_-i_;
    surf=max(surf,ov_*mix(smoothstep(.52,.78,nz(p+i_*61.,120.))*max(exp(-f_*6.),.42*exp(-f_*2.4))*(.5+.6*nz(p,17.)),.16*nz(p,300.),far2));}
   float wz=min(14.+22.*Hs_,120.)*mix(1.,.45,S_.b);
   if(sd_<wz*1.3&&S_.a>.01){vec2 cs_=vec2(3.,0.)*cbox.z*cstep,cz_=vec2(0.,3.)*cbox.w*cstep;vec2 gs_=vec2(textureLod(ctex,cu_+cs_,0.).g-textureLod(ctex,cu_-cs_,0.).g,textureLod(ctex,cu_+cz_,0.).g-textureLod(ctex,cu_-cz_,0.).g);gs_/=max(length(gs_),.1);
    float x_=max(sd_,0.),x2=max(x_+((n1-.5)*min(x_,60.)*.9+(tl(p,37.).r-.5)*5.)*smoothstep(0.,14.,x_),0.),ph=surfp.x+.43*sqrt(x2)*8./surfp.y+n1*.9,id=floor(ph),fr=ph-id,ag=fr*surfp.y;
    float br=smoothstep(.28,.6,nz(p+id*71.3,170.))*mix(1.,smoothstep(.42,.60,nz(p+id*23.7,41.)*.6+nz(p-id*9.1,13.)*.4),S_.b),on=(1.-smoothstep(wz*.5,wz*1.15,x_))*br,pat=on*max(1.3*exp(-ag*ag*.55),.8*exp(-ag/2.6));
    pat=mix(pat,.42*(1.-smoothstep(wz*.35,wz,x_))*(.55+.7*nz(p,90.)),far2);pat*=mix(smoothstep(-.5,5.,sd_+(nz(p,3.1)*.6+nz(p,9.)*.4-.5)*7.),1.,far2);surf=max(surf,pat*smoothstep(.05,.6,Hs_)); /* thins out before the last metres: there the sheet of water on the beach (island.js) carries the foam on */N=normalize(N-vec3(gs_.x,0.,gs_.y)*.4*on*smoothstep(.82,1.,fr)*(1.-smoothstep(2.,8.,foot)));aer=max(aer,on*.5*exp(-ag/4.));}}
  // shallow banks away from the mapped islands: waves too high for the depth break there
  else if(isl<.5&&d0<30.&&sea>.12&&d0<sea*9.){vec2 e_=vec2(140.,0.)*gref.zw;float kx=textureLod(dtex,gref.xy+(p-gpos)*gref.zw+e_,0.).r,kz=textureLod(dtex,gref.xy+(p-gpos)*gref.zw+vec2(0.,140.*gref.w),0.).r;vec2 gd_=vec2(kx*kx*1000.-d0,kz*kz*1000.-d0)/140.;
    // the swell steepens where the bottom comes up towards it: thin, broken lines along the outer edge of the shoal
    float ex=smoothstep(-.002,.012,-dot(gd_,sdir)),ed_=smoothstep(sea*9.,sea*4.5,d0)*ex,wv_=dot(p,-sdir)/46.+surfp.x+nz(p,310.)*3.2+nz(p.yx,90.)*.8,fr2=fract(wv_);
    surf=max(surf,ed_*smoothstep(.5,.72,nz(p+floor(wv_)*61.,140.))*max(.8*exp(-fr2*9.),.36*exp(-fr2*2.4))*(.55+.6*nz(p,17.)));aer=max(aer,ed_*.25);
    float sh_=(1.-smoothstep(sea*1.1,sea*2.2,d0)),ph=dot(p,-sdir)/38.+surfp.x+nz(p,190.)*2.,fr=fract(ph);surf=max(surf,sh_*smoothstep(.45,.7,nz(p+floor(ph)*53.,120.))*max(exp(-fr*7.),.6*exp(-fr*2.6)));}
  float mot=aer>.004?.5+.75*nz(p+t*.2,19.):0.;vec3 bub=max(deep*1.1,vec3(.085,.335,.36)*(.1+.9*lum)*(.6+.4*lit));
  deep=mix(deep,bub,clamp(aer*mot*.85,0.,.75));if(wk.z>.004)deep+=vec3(.035,.062,.066)*wk.z*(.6+.6*nz(p,130.))*day*(.4+.6*lit);
  // Calm water (below about 11 kn): the reflected sky is averaged over the directions that the finest ripples and the bend of the surface inside one pixel spread it to.
  // A single direction per pixel turned bright cloud edges into hard-edged patches and glittering noise.
  vec3 sk_;{vec3 a_=dFdx(D),b_=dFdy(D);float e_=(1.-smoothstep(5.,11.,wind))*sqrt(.024+2.*lost+.25*(dot(a_,a_)+dot(b_,b_)));
   sk_=textureLod(envt,vec2(atan(D.z,D.x)*.15915494+.5,sqrt(clamp(D.y,0.,1.))),e_>.004?clamp(log2(e_*140.),0.,5.):0.).rgb;}vec3 c=mix(deep,sk_*(1.+.16*min(dh_,0.)),F*(1.-.35*step(dep,4.)));
  c=mix(c,rf.rgb/max(rf.a,.02)*.88,rf.a*clamp(.07+F*1.3,0.,.72));
  // RELIEF. A slope turned towards the viewer shows the dark water, one turned away mirrors the bright sky. These colours are display values, in which a mix of
  // dark water and a little bright sky comes out too even, so the big waves were hardly visible. rl_ gives them the contrast this mix has in real light.
  {float n0_=clamp(V.y,.03,1.),n1_=clamp(dot(normalize(vec3(mix(-wv.yz*shoal(d0),N.xz/max(N.y,.2),.42*min(1.,.9/rough)),1.).xzy),V),.015,1.),sr_=clamp(sg_,.1,.15),ex_=5.*exp(-2.69*sr_),q_=1./(1.+22.7*sr_*sqrt(sr_)),f0_=.02+.98*pow(1.-n0_,ex_)*q_,f1_=.02+.98*pow(1.-n1_,ex_)*q_;
   float rl_=mix(1.,clamp(pow((.03+f1_)/(.03+f0_),.56)*1.05,.6,1.8),(1.-far1)*(1.-.7*nt_));const vec3 W_=vec3(.25,.5,.25);
   c=rl_>1.?c+(rl_-1.)*mix(c,sk_*dot(c,W_)/max(dot(sk_,W_),.02),.6):c*rl_;} // what is added has the colour of the mirrored sky
  float shp=0.;if(lit>.01&&shade_>0.){shp=shade_; // no clear shadow from a light that is nearly on the horizon, or weaker than the sky
   shp*=smoothstep(.02,.13,key.y)/15.;c*=1.-.45*shp*lit*min(1.,1.7*keyc.r/(.05+hor.g));}
  // THE SUN (or Moon) IN THE SEA. Every visible wave turns its own facet; the waves too small to see spread the light by their share of slope.
  // Sunlight is taken about 10 times brighter than the sky, close to the real ratio, so the path is bright because the Sun is, not because it is painted.
  // The steepness of the sea is shared out over two sizes, so that together they always come to the measured roughness of the sea for this wind:
  // 1. waves and ripples the picture can show: they turn N and break the path up. 2. everything finer (lost, mc_): it spreads the light of every wave, so the path is a soft sheen
  // and not a crowd of points. The bend of the surface inside one pixel (nd_) counts as roughness too, else a curved ripple flashes from one frame to the next.
  // Gusts and calmer patches change 2 from place to place: there the path is wider and dimmer, or narrower and brighter.
  float fs_=smoothstep(40.,900.,dist),gp_=tl(p-rip*1.6,290.).g*.6+tl(p.yx-rip.yx*2.1,1100.).r*.4,mc_=(.003+.0009*wind)*(.45+1.1*gp_)*(1.-.82*fr_)+.02*rain;
  {vec3 a_=dFdx(N),b_=dFdy(N);mc_+=min(.5*(dot(a_,a_)+dot(b_,b_)),.06);}
  // Even without wind real water is never a perfect mirror: a remainder of fine ripples breaks the image of the Sun up, so it is no solid white patch with a hard edge.
  float lw_=1.-smoothstep(3.,11.,wind);vec3 Ng=N;if(lw_>0.){vec2 q_=p-rip*.7,g_=(tl(q_,3.1).rg-.5)+.8*(tl(q_.yx+rip*.4,1.3).gr-.5);Ng=normalize(N+vec3(g_.x,0.,g_.y)*lw_*.075);mc_+=lw_*.009;}
  vec3 Hv=normalize(V+key);float nh=clamp(dot(Ng,Hv),.001,1.),nl=max(dot(Ng,key),0.),lo_=(1.-smoothstep(.02,.45,sun.y))*smoothstep(-.06,-.01,sun.y),m2=(mc_+lost)*(1.+2.*lo_)+.006*lo_,t2=(1.-nh*nh)/(nh*nh);
  float dg=exp(-t2/m2)/(3.1416*m2*nh*nh*nh*nh)*.88+.12*m2*2.5/(3.1416*pow(nh*nh*(2.5*m2-1.)+1.,2.)),vi=.5/(nl*sqrt(m2+(1.-m2)*nv_*nv_)+nv_*sqrt(m2+(1.-m2)*nl*nl)+.004);
  float beam=(1.-.94*cs)*pow(1.-gloom,1.6)*(1.-.65*mist)*(1.-shp)*fsh;
  // under a grey sky: thin places in the cloud let weak, passing glints through
  if(gloom>.05)beam+=gloom*(.02+.09*smoothstep(.52,.8,nz(p-coff,5200.))*(1.-.6*storm))*(1.-.5*rain);
  float gs_=dg*vi*nl*(.02+.98*pow(1.-clamp(dot(V,Hv),0.,1.),5.))*beam*(3.+6.5*day)*(1.-mix(.64,.12,nt_)*fs_);
  // The eye and the camera adapt to the glitter. n_ is how bright the middle of the path would be on average for this Sun height and this roughness;
  // the lower the Sun, the brighter, up to fifty times. The whole path is set down by it, so its light and dark facets keep their contrast instead of all turning white.
  float mt_=.004+.001*wind+.0354*rough*rough*.6+1.35*capsd.y*capsd.y,s_=max(key.y,.03),n_=(.02+.98*pow(1.-s_,5.))*.0796/(mt_*sqrt(mt_+s_*s_))*(3.+6.5*day);gs_*=mix(1.5*(1.+5.5*lo_)/(1.+1.5*n_),1.,nt_);
  float ga_=gs_*mix(mix(1.6,3.4,lo_)*(1.-.6*smoothstep(.2,.9,gloom))*mix(1.,.45+1.1*gp_,fs_),1.,nt_);{float w_=smoothstep(14.,30.,wind),u_=smoothstep(.6,.85,key.y),v_=smoothstep(.15,.35,key.y)*(1.-smoothstep(.5,.72,key.y));ga_*=1.+(.75*u_-.28*v_)*(1.-nt_); /* a high Sun shows little of itself in the sea, one at half height a lot: brought closer together, so neither is dull nor a white sheet */
  ga_*=mix((1.+.45*w_)*ga_/(ga_+.28+.4*w_+.25*u_+.12*v_),1.,nt_);}ga_/=1.+(.36+.55*lw_)*ga_;ga_*=1.-.26*fr_*(1.-nt_);ga_*=1.-.45*fs_*clamp(dot(c,vec3(.3,.5,.2)),0.,1.); // bright shallow water keeps its colour
  ga_*=mix(1.,1.05/(1.+dot(keyc,vec3(.33))*ga_*2.4),nt_); // moonlight levels off early: a silver shimmer, never a white sheet
  // gsplit: the light goes into its own picture and is averaged over time (glint.js, which also gives it its colour). Else it is added here.
  if(gsplit<.5)c+=mix(keyc,vec3(dot(keyc,vec3(.3,.6,.1)))*vec3(1.12,.98,.8),.4*lo_)*ga_;
  // drops striking the water: tiny pale specks, a new place each time; now and then one catches the light
  if(near_r>0.&&mp<-1.6){vec2 r1=mat2(.866,.5,-.5,.866)*p*2.9,i1=floor(r1);float h1=fract(sin(dot(i1,vec2(127.1,311.7)))*43758.5),T1=t*(1.6+h1)+h1*17.,n1=floor(T1),h2=fract(sin(dot(i1+n1*.37,vec2(269.5,183.3)))*43758.5);
   vec2 o1=r1-i1-.5-(vec2(h2,fract(h2*91.7))-.5)*.7;float sp=(1.-smoothstep(.06,.2+.1*fract(h2*37.),length(o1)))*step(T1-n1,.16)*step(fract(h2*53.),.1+.9*rain)*near_r*smoothstep(-1.6,-3.,mp);c+=sp*(mix(hor,deck,gloom)*.32+keyc*step(.93,fract(h2*17.))*(1.-.85*gloom));}
  // WHITECAPS from the maps in foam.js: r foam left on the water, g crests breaking right now
  // They lie on the moving water: pf is where this piece of water would rest, so foam drifts with the wind and surges to and fro with every wave.
  vec2 pf=p-capd-wv.yz*capk;vec3 cap=vec3(0.);if(dist<9000.){vec2 ps=pf+(vec2(tl(pf,9.7).r,tl(pf.yx,11.9).g)-.5)*3.2,un_=(ps-capc.xy)*cape.x,uf_=(ps-capc.zw)*cape.y;float a_=1.-smoothstep(.8,.97,max(abs(un_.x),abs(un_.y))),b_=1.-smoothstep(.75,.98,max(abs(uf_.x),abs(uf_.y)));
   float lc_=mp+9.;vec2 wn_=un_*.5+.5,wf_=uf_*.5+.5; // first a coarse look (the mean of at least 16 x 16 points): where it is empty the sharp picture is not read
   if(a_<1.&&b_>0.&&any(greaterThan(textureLod(cfar,wf_,max(lc_+log2(cape.y),4.)).rgb,vec3(.0015))))cap=textureGrad(cfar,wf_,gx0*cape.y*.5,gy0*cape.y*.5).rgb*b_;if(a_<1.&&cap.r>.01)cap.rg*=smoothstep(.2,.62,nz(pf,37.)*.55+nz(pf.yx+9.,14.3)*.45+cap.r*.12)*1.25;if(a_>0.)cap=mix(cap,any(greaterThan(textureLod(cnear,wn_,max(lc_+log2(cape.x),4.)).rgb,vec3(.0015)))?textureGrad(cnear,wn_,gx0*cape.x*.5,gy0*cape.x*.5).rgb:vec3(0.),a_);}
  float white=clamp(max(cap.g*(cap.g>.02?.62+.62*nz(pf,5.7):1.),cap.r*(.38+.34*cap.r)),0.,1.);if(cap.b>.08)white=max(white,(cap.b-.08)*(1.1-.68*smoothstep(450.,1300.,dist))*(.36+.38*nz(pf,43.))*(1.-.75*smoothstep(150.,1000.,cameraPosition.y)*(1.-smoothstep(14.,20.,wind)))); // breaking now: thick. Left behind: thin lace. b, wind streaks: from high up they fade in moderate wind (full strength near the sea and from 20 knots)
  float f=clamp(max(max(foam,white),surf),0.,1.),far_=smoothstep(600.,1800.,dist),net=f>.05&&far_<1.?web(pf-qf):0.,dg_=0.,ce_=0.;
  // CRISP FOAM. Three sizes of bubble walls, 60, 20 and 6 cm, break up the soft net as soon as they are larger than a pixel, and the border between foam and water gets as sharp as they are.
  if(f>.05&&mp<-1.4){vec2 pn=vr_+foa-wv.yz*capk-qf;pn+=(tl(pf-qf,2.9).rg-.5)*.5+(tl((pf-qf).yx,.93).rg-.5)*.12;float b0=1.-smoothstep(-3.6,-1.4,mp),b1=1.-smoothstep(-5.2,-3.1,mp),b2=1.-smoothstep(-7.,-4.9,mp);
   vec3 c0_=bubb(pn,107),c1_=b1>0.?bubb(pn+7.3,331):vec3(0.),c2_=b2>0.?bubb(pn+3.1,1067):vec3(0.);
   float w0=1.-smoothstep(.02,.5,c0_.y),w1=1.-smoothstep(.02,.5,c1_.y),w2=1.-smoothstep(.03,.5,c2_.y);
   net+=((w0-.42)*.30*b0+(w1-.42)*.26*b1+(w2-.42)*.16*b2)*(1.-.5*smoothstep(.7,1.1,f));dg_=.45*b0+.35*b1+.2*b2;ce_=(w1-.42)*b1*.5+(w2-.42)*b2*.6;}
  float ew_=.205*(1.-.68*dg_),thick=smoothstep(1.195-f-ew_,1.195-f+ew_,net),film=smoothstep(1.02-f-ew_*1.07,1.02-f+ew_*1.07,net)*smoothstep(.05,.13,f);
  thick=mix(thick*(.62+.38*max(max(cap.g,foam),surf)),f*(.35+.45*f),far_);film=mix(film,f,far_);
  // the foam has a body: lumps catch the light on one side. Slope of the pattern from its change between neighbouring pixels.
  vec3 fN=N;float body_=0.;{float dt_=gx0.x*gy0.y-gx0.y*gy0.x;vec2 dn_=vec2(dFdx(net),dFdy(net));if(whole_&&net>0.&&abs(dt_)>1e-9){vec2 gd=vec2(dn_.x*gy0.y-dn_.y*gx0.y,dn_.y*gx0.x-dn_.x*gy0.x)/dt_*.2;gd/=1.+length(gd)*1.2;body_=(1.-smoothstep(-7.4,-5.6,mp))*mix(.2,1.,smoothstep(.1,.5,key.y))*/* a low Sun would turn every lump into a rock with a black side; foam lets light through */smoothstep(.05,.3,V.y)*(1.-smoothstep(.012,.045,length(dn_)));/* only where a bubble is many pixels wide: the change is known per 2 x 2 pixels, and farther away that showed as flickering blocks */fN=normalize(N-vec3(gd.x,0.,gd.y)*body_*min(1.,f*1.4));}}
  float ndl=clamp(dot(fN,key),0.,1.);
  vec3 fc=(vec3(.4,.49,.55)*(.06+.94*lum)*(.35+.65*lv)*(.72+.28*fN.y)+keyc*.62*ndl*lit)*(.7+.36*clamp(net,0.,1.1)+.2*ce_)*(1.-.55*clamp(dot(N.xz,wto),-.45,.45));
  c=mix(c,mix(bub*1.25,fc,.45),film*.55);c=mix(c,fc,min(thick*1.05,1.));
  ga_*=(1.-film*.55)*(1.-min(thick*1.05,1.))*(1.-fg);
  vec3 hz=fg>.004?envSky(normalize(vec3(-V.x,.012,-V.z))):c;
  gl_FragColor=vec4(min(mix(c,hz,fg),vec3(12.)),max(max(mix(.55,1.,smoothstep(2.,30.,dep)),smoothstep(200.,1500.,dist)),min(1.,thick*1.1+film*.45)));
  // the last centimetres of water thin out over the wet sand, and far away the shoreline is smoothed over the width of a pixel
  if(isl>0.&&sd_<60.+foot){float sh_=smoothstep(-.55*foot,.55*foot+.15,sd_)*mix(.62+.38*smoothstep(0.,.25,d0),1.,smoothstep(120.,600.,dist));gl_FragColor.a*=sh_;}
  glint_.r=min(ga_,12.)*gl_FragColor.a;}
  // On the horizon the edge smoothing asks for points just beyond the last triangle, where the position can become endless. Such a pixel gets the haze colour.
  void main(){glint_=vec4(0.,1.,0.,1.);surface();if(!(glint_.r>=0.))glint_.r=0.;uvec4 b=floatBitsToUint(gl_FragColor)&0x7f800000u;if(any(equal(b,uvec4(0x7f800000u))))gl_FragColor=vec4(mix(hor,deck,smoothstep(0.,.9,gloom)),1.);}`});
 // STEP 3. Where the edge of the water runs through a pixel, its middle can lie on something else. Then the colour comes from the neighbour that is nearest to this piece of water.
 const sea=new THREE.Mesh(geo,new THREE.ShaderMaterial({uniforms:U,vertexShader:seaVert,fragmentShader:'layout(location=1) out highp vec4 glint_;\n'+CUT+`uniform highp sampler2D splace,slight,sglint;uniform sampler2D envt;
  float off_(ivec2 q){vec4 g=texelFetch(splace,q,0);return g.w<.5?1e9:distance(g.xyz,vec3(vr_.x,wp.y,vr_.y));}
  void main(){if(cut_())discard;ivec2 q=ivec2(gl_FragCoord.xy),b=q;float d=length(vec3(vr_.x,wp.y-cameraPosition.y,vr_.y)),m=off_(q);
   if(!(m<.02*d+.05)){for(int i=0;i<9;i++){ivec2 o=q+ivec2(i%3-1,i/3-1);float e=off_(o);if(e<m){m=e;b=o;}}}
   vec4 c=texelFetch(slight,b,0);if(c.a<0.)discard;float g=texelFetch(sglint,b,0).r;
   if(b!=q&&udep<=0.){ // (not under water: there is no haze) at the horizon this piece of water can be much farther away than the neighbour, so it is given the haze of its own distance
    float n=length(texelFetch(splace,b,0).xz),e=exp(-pow(n/8600.,1.5)),k=d<1e7?clamp(1.-exp(-pow(d/8600.,1.5))/max(e,1e-4),0.,1.):1.;if(n>800.&&k>.01){vec2 h=vr_/max(length(vr_),1e-3);if(!(d<1e7))h=normalize(texelFetch(splace,b,0).xz);c.rgb=mix(c.rgb,textureLod(envt,vec2(atan(h.y,h.x)*.15915494+.5,.11),0.).rgb,k);g*=1.-k;}}
   gl_FragColor=c;glint_=vec4(g,1.,0.,1.);}`}));
 // the two hidden steps, called by look.js just before the picture is drawn; w, h: size of the picture
 U.splace={value:null};U.slight={value:null};U.sglint={value:null};
 const work=R?(()=>{const NE={minFilter:THREE.NearestFilter,magFilter:THREE.NearestFilter},dt=new THREE.DepthTexture(2,2,THREE.UnsignedIntType),pt=new THREE.WebGLRenderTarget(2,2,{...NE,type:THREE.FloatType,depthTexture:dt,stencilBuffer:false}),lt=new THREE.WebGLMultipleRenderTargets(2,2,2,{...NE,type:THREE.HalfFloatType,depthTexture:dt,stencilBuffer:false});
  const A=new THREE.Scene(),B=new THREE.Scene(),m=new THREE.Mesh(geo,placeMat),q=new THREE.Mesh(new THREE.PlaneGeometry(2,2),lightMat),cc=new THREE.Color();A.name=B.name='Sea';A.matrixWorldAutoUpdate=B.matrixWorldAutoUpdate=false;m.frustumCulled=q.frustumCulled=false;m.matrixAutoUpdate=false;A.add(m);B.add(q);
  placeMat.blending=lightMat.blending=THREE.NoBlending;U.splace.value=pt.texture;U.slight.value=lt.texture[0];U.sglint.value=lt.texture[1];
  return(cam,w,h)=>{if(!sea.visible)return;if(pt.width!==w||pt.height!==h){pt.setSize(w,h);lt.setSize(w,h)}
   const side=sea.material.side;if(placeMat.side!==side)placeMat.side=side;m.matrixWorld.copy(sea.matrixWorld);const a=R.getClearAlpha();R.getClearColor(cc);R.setClearColor(0,0);
   const ac=R.autoClear;R.autoClear=false;R.setRenderTarget(pt);R.clear();R.render(A,cam);R.setRenderTarget(lt);R.render(B,cam);R.autoClear=ac;R.setClearColor(cc,a);R.setRenderTarget(null)}})():()=>{};
 return{sky,H,sea,work,near,height,flow,update,sample,COMMON,waves:C};
};
