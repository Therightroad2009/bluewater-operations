// Bow spray. Visual only: reads the ship's motion and the drawn waves, feeds nothing back.
//
// 1 CONTACT. 18 stations along the forward hull, port and starboard. At each one the drawn wave height gives the waterline on the real
//   hull shape (table below, measured from the model). How fast the hull pushes water sideways there follows from ship speed x hull
//   entrance angle plus rise of the water x hull flare. No water at a station: nothing is thrown there. Two different limits for
//   touching and leaving, and a short fade, prevent flicker.
// 2 SPRAY. Sheets of white water leave the hull at the waterline, outward along the hull normal and up. They keep almost none of the
//   ship's speed, so the ship runs past them, as in the reference photographs. They are held back by the air, fall and break into drops and mist.
//   Paths are solved on the graphics card from the starting values.
// 3 OVER THE BOW. Where the thrown water climbs higher than the bulwark, a part of it curls over the edge while the ship drives on beneath it.
//   Every sheet and drop that may meet the ship is followed step by step; the one that touches the deck, the gun or the bridge front ends there
//   and hands its water to deckwater.js.
// 4 Bow wave, water along the sides, foam on the sea and splashes along the hull: hullwater.js, which uses the stations of part 1.
// EST: constants are tuned to look right against photographs of ships of similar size, not taken from measurements.
(function(root){
const cl=(v,l=0,h=1)=>Math.max(l,Math.min(h,v)),mix=(a,b,t)=>a+(b-a)*t;
// half breadth of the hull in units of 5 cm. Rows: x = -54, -52 .. 54 m forward of midships. Columns: y = -4 .. 12 m above the design waterline
const HB=[[0,0,0,0,115,124,132,134,130,127,127,127,127,127,127,127,127],[0,0,0,0,115,124,132,134,130,127,127,127,127,127,127,127,127],[0,0,0,0,117,125,133,135,131,128,128,128,128,128,128,128,128],[0,0,0,0,119,127,134,136,132,129,129,129,129,129,129,129,129],[0,0,0,27,120,128,135,136,133,129,129,129,129,129,129,129,129],[0,0,0,75,121,128,136,137,133,129,129,129,129,129,129,129,129],[0,0,0,96,122,129,136,137,133,130,130,130,130,130,130,130,130],[0,0,0,102,123,130,136,137,134,130,130,130,130,130,130,130,130],[0,0,0,108,124,130,137,137,134,130,130,130,130,130,130,130,130],[0,0,41,112,124,130,137,138,134,130,130,130,130,130,130,130,130],[0,0,69,116,125,131,137,138,134,130,130,130,130,130,130,130,130],[0,0,81,117,125,131,137,138,134,130,127,123,119,119,119,119,119],[0,0,91,118,125,131,137,138,134,130,127,123,119,119,119,119,119],[0,2,98,119,126,131,137,138,134,130,127,123,119,119,119,119,119],[0,28,101,119,126,132,137,138,134,130,127,123,119,119,119,119,119],[0,44,103,120,126,132,137,138,134,130,127,123,119,119,119,119,119],[0,56,105,120,126,132,137,138,134,130,127,123,119,119,119,119,119],[0,66,106,120,126,132,137,138,134,130,127,123,119,119,119,119,119],[0,72,107,120,126,132,137,138,134,130,127,123,119,119,119,119,119],[0,75,108,121,126,132,137,138,134,130,127,123,119,119,119,119,119],[0,78,109,121,126,132,137,138,134,130,127,123,119,119,119,119,119],[0,80,110,121,126,132,137,138,134,130,127,123,119,119,119,119,119],[0,81,110,121,126,132,137,138,134,130,127,123,119,119,119,119,119],[0,81,110,121,126,132,137,138,134,130,127,123,119,119,119,119,119],[0,81,110,121,126,132,137,138,134,130,127,123,119,119,119,119,119],[0,81,110,121,126,132,137,138,134,130,127,123,119,119,119,119,119],[0,81,110,121,126,132,137,138,134,130,127,123,119,119,119,119,119],[0,81,110,121,126,132,137,138,134,130,127,123,119,119,119,119,119],[0,81,110,121,126,132,137,138,134,130,127,123,119,119,119,119,119],[0,81,110,121,126,132,137,138,134,130,127,123,119,119,119,119,119],[0,81,110,121,126,132,137,138,134,130,127,123,119,116,112,108,108],[0,79,108,120,126,131,137,138,134,130,127,123,119,116,112,108,108],[0,77,106,118,124,130,137,138,134,130,127,123,119,116,112,108,108],[0,73,102,115,122,129,136,138,134,131,127,123,120,116,112,109,109],[0,68,97,111,120,127,135,138,134,131,127,123,120,116,112,109,109],[0,63,92,108,117,125,134,138,134,131,127,123,120,116,112,109,109],[0,58,87,103,114,123,132,138,135,131,127,124,120,116,113,113,113],[0,52,80,97,110,119,129,138,135,131,127,124,120,116,116,116,116],[0,46,73,91,104,114,125,136,135,131,128,124,120,117,117,117,117],[0,40,66,84,98,108,120,132,135,131,127,124,120,120,120,120,120],[0,34,59,76,91,101,113,126,134,131,127,123,123,123,123,123,123],[0,29,51,68,83,94,106,119,133,130,126,126,126,126,126,126,126],[0,24,45,61,75,86,98,111,126,128,125,125,125,125,125,125,125],[0,20,39,54,67,77,89,103,118,126,122,122,122,122,122,122,122],[0,17,33,46,58,69,81,94,109,123,119,119,119,119,119,119,119],[0,13,27,39,50,60,71,85,100,116,115,115,115,115,115,115,115],[0,10,21,31,41,51,62,75,90,106,110,110,110,110,110,110,110],[0,7,15,24,33,42,52,65,79,95,103,103,103,103,103,103,103],[0,3,9,16,23,32,42,54,68,83,94,94,94,94,94,94,94],[0,0,4,8,14,22,31,43,56,71,84,84,84,84,84,84,84],[0,0,0,1,6,12,20,31,43,57,72,72,72,72,72,72,72],[0,0,0,0,0,2,9,19,30,43,58,58,58,58,58,58,58],[0,0,0,0,0,0,0,4,15,27,41,41,41,41,41,41,41],[0,0,0,0,0,0,0,0,0,6,21,21,21,21,21,21,21],[0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0]];
const B=(x,y)=>{const a=cl((x+54)/2,0,53.999),b=cl(y+4,0,15.999),i=a|0,j=b|0,u=a-i,v=b-j;return .05*((HB[i][j]*(1-u)+HB[i+1][j]*u)*(1-v)+(HB[i][j+1]*(1-u)+HB[i+1][j+1]*u)*v)};
const KEEL=HB.map(r=>{let j=r.findIndex(v=>v>1);return j<0?9:j-4-.5}),keel=x=>{const a=cl((x+54)/2,0,53.999),i=a|0;return mix(KEEL[i],KEEL[i+1],a-i)};
const X0=16,DX=2,NS=18; // stations 16 .. 50 m
// SPRAY THROWN BY THE BOW is torn into fine drops that the air holds back: it hangs a little and comes down slower than a stone. Kinds from SLOW on carry this mark.
// AIR: drag of sheets, of drops, and the pull downwards (m/s2); FREE: the same for water that falls in heavier lumps (deck, sides)
const SLOW=4,AIR=[.44,.68,7.9],FREE=[.32,.5,9.81],G2=2*AIR[2],airOf=kd=>kd>=SLOW?AIR:FREE;
// contact and strength at every station; pure, so it can be tested alone
function contact(){const S=[];for(const side of[-1,1])for(let i=0;i<NS;i++)S.push({side,i,x:X0+i*DX,yl:0,rate:0,wet:0,on:false,vn:0,e:0,wr:0,j:0,f:0,dry:0,first:true});
 return{S,update(dt,p,u,height){const fx=p.fx,fz=p.fz,k=1-Math.exp(-dt/.07),kw=1-Math.exp(-dt*9),kd=1-Math.exp(-dt*16);
  for(const s of S){const lat=s.side*Math.max(.4,B(s.x,cl(s.yl,-3,7))),wx=p.x+fx*s.x-fz*lat,wz=p.z+fz*s.x+fx*lat;s.wx=wx;s.wz=wz;s.eta=height(wx,wz);s.ux=height.ux||0;s.uz=height.uz||0;const yl=s.eta-(p.h+s.x*p.pitch+lat*p.roll);
   if(s.first){s.first=false;s.yl=yl}s.rate+=(cl((yl-s.yl)/dt,-14,14)-s.rate)*k;s.yl=yl}
  for(const s of S){const j=(s.side>0?NS:0),a=S[j+Math.max(0,s.i-1)],b=S[j+Math.min(NS-1,s.i+1)],slope=(b.yl-a.yl)/(b.x-a.x),depth=s.yl-keel(s.x);
   // touching starts 45 cm above the lowest point of the hull there and ends at 15 cm
   s.on=s.on?depth>.15:depth>.45;s.wet+=((s.on?cl(depth/1.1):0)-s.wet)*(s.on?kw:kd);if(!s.on&&s.wet<.02)s.wet=0;s.dry=s.on?0:s.dry+dt;
   const y=cl(s.yl,-3.2,6.6);s.wr=s.rate-u*slope;const ax=(B(s.x+1,y)-B(s.x-1,y))/2,ay=B(s.x,y+.5)-B(s.x,y-.5);
   s.nx=-ax;s.vn=Math.max(0,-u*ax+s.wr*ay);s.e=s.wet*(s.vn+.5*Math.max(0,s.wr)*cl(s.vn/2));
   // the blow itself: how fast hull and water close in on each other. The water it has set moving goes on leaving for a third of a second
   s.j=Math.max(s.wet*Math.max(0,s.rate-.5),s.j*Math.exp(-dt/.3))}}}}
if(typeof module!=='undefined'){module.exports={contact,B,keel};return}
root.BOWSPRAY=function(o){const{scene,U,R,height}=o,C=contact();
 let q_=71;const rnd=()=>{q_=(q_+0x6D2B79F5)|0;let t=Math.imul(q_^q_>>>15,1|q_);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
 const vn1=(x,s)=>{const h=n=>{const v=Math.sin(n*127.1+s*311.7)*43758.5;return v-Math.floor(v)},i=Math.floor(x),f=x-i,w=f*f*(3-2*f);return h(i)*(1-w)+h(i+1)*w};
 const tri=new THREE.BufferGeometry();tri.setAttribute('position',new THREE.BufferAttribute(new Float32Array([-1,-1,0,3,-1,0,-1,3,0]),3));const eye=new THREE.Camera();
 const VS='varying vec2 q;void main(){q=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}';
 const quad=(uniforms,fs)=>{const m=new THREE.Mesh(tri,new THREE.ShaderMaterial({uniforms,vertexShader:VS,fragmentShader:fs,depthTest:false,depthWrite:false,blending:THREE.NoBlending})),s=new THREE.Scene();m.frustumCulled=false;s.add(m);s.userData.sim=1;return s};
 const run=(rt,s,clear)=>{const a=R.autoClear,p=R.clippingPlanes;R.autoClear=false;R.clippingPlanes=[];R.setRenderTarget(rt);R.render(s,eye);R.setRenderTarget(null);R.autoClear=a;R.clippingPlanes=p};

 // ---- pictures of torn water, 16 kinds. R thickness, GB direction of the surface, A separate drops ----
 const atlas=new THREE.WebGLRenderTarget(2048,2048,{depthBuffer:false,generateMipmaps:true,minFilter:THREE.LinearMipmapLinearFilter,magFilter:THREE.LinearFilter,anisotropy:2});
 run(atlas,quad({},`varying vec2 q;float h1(vec2 p){vec3 a=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}
  float vn(vec2 p){vec2 i=floor(p),f=p-i;f=f*f*f*(f*(f*6.-15.)+10.);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+1.),f.x),f.y);}
  float fb(vec2 p){float s=0.,a=.5;for(int i=0;i<5;i++){s+=a*vn(p);p=mat2(.8,.6,-.6,.8)*p*2.07+7.3;a*=.5;}return s;}
  vec2 sd;
  float D(vec2 p){vec2 w=vec2(fb(p*2.1+sd),fb(p*2.1+sd+19.))-.48;vec2 u=p+w*.6;float r=length(u*vec2(1.08,.9));float body=exp(-r*r*2.8);
   float lump=fb(u*3.1+sd)*.42+fb(u*8.+sd*1.7)*.26+vn(u*31.+sd)*.12,fil=fb(vec2(u.x*17.,u.y*1.7)+sd*2.)*.7+fb(u*19.+sd)*.3;
   return clamp(body*(.68+1.5*(lump-.3)+2.3*(fil-.5)),0.,1.)*(1.-smoothstep(.55,.97,length(p)));}
  void main(){vec2 c=floor(q*4.),p=fract(q*4.)*2.-1.;sd=c*13.7+vec2(3.1,8.4);float d=D(p),e=.02;vec2 g=vec2(D(p+vec2(e,0.))-d,D(p+vec2(0.,e))-d)/e;vec2 n=clamp(p*.42-g*.05,-1.,1.);
   float dr=0.;for(int k=0;k<3;k++){float s=k==0?11.:k==1?21.:39.;vec2 u=p*s+sd*float(k+2),i=floor(u),f=u-i;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 gg=vec2(x,y);float h=h1(i+gg+float(k)*9.);if(h>.55)continue;vec2 o=gg+.5+(vec2(h1(i+gg+3.),h1(i+gg+5.))-.5)*.8,ct=(i+o-sd*float(k+2))/s;float rr=.1+.24*h1(i+gg+7.);dr=max(dr,(1.-smoothstep(rr*.1,rr,length((o-f)*vec2(1.25,.8))))*exp(-dot(ct,ct)*4.6)*(1.-smoothstep(.6,.95,length(ct))));}}
   gl_FragColor=vec4(d,n*.5+.5,dr);}`));

 // ---- spray ----
 const N=40000,F4=()=>new Float32Array(N*4),bufs=[F4(),F4(),F4(),F4()],g=new THREE.InstancedBufferGeometry();
 g.setAttribute('position',new THREE.BufferAttribute(new Float32Array([-1,-1,0,1,-1,0,1,1,0,-1,1,0]),3));g.setIndex([0,1,2,0,2,3]);
 const A=['pa','va','ca','da'].map((k,i)=>{const a=new THREE.InstancedBufferAttribute(bufs[i],4);a.setUsage(THREE.DynamicDrawUsage);g.setAttribute(k,a);return a});g.instanceCount=N;for(let i=0;i<N;i++)bufs[0][i*4+3]=-99;
 const u={now:{value:0},soft:{value:1},wnd:{value:new THREE.Vector2()},map:{value:atlas.texture},day:U.day,key:U.key,keyc:U.keyc,gloom:U.gloom,mist_:U.mist,flash:U.flash,csm:U.csm,csc:U.csc,coff:U.coff,cgeo:U.cgeo,cover:U.cover,smap:U.smap,smat:U.smat,envt:U.envt,ext:U.ext,bed:{value:null},s_xz:{value:new THREE.Vector4()},s_hp:{value:new THREE.Vector3()}};let deck=null;
 const mesh=new THREE.Mesh(g,new THREE.ShaderMaterial({uniforms:u,transparent:true,depthWrite:false,vertexShader:`attribute vec4 pa,va,ca,da;uniform float now,gloom,mist_,cover;uniform vec2 wnd,coff,cgeo;uniform float soft;uniform vec3 key,csc;uniform sampler2D csm,smap,bed;uniform mat4 smat;uniform vec4 s_xz;uniform vec3 s_hp;
  varying vec2 uv_;varying vec2 ax;varying vec4 k_;varying vec4 l_;varying float wy,dy_;
  // pa: start, time. va: speed, life. ca: size, strength (below zero: thrown up at the stem, so it is under the flare from the start), picture, kind (0 sheet, 1 drops, 2 mist). da: sea level at start and end
  void main(){float a=now-pa.w,t=a/va.w;if(t<=0.||t>=1.){gl_Position=vec4(2.,2.,2.,1.);return;}
   float kd=ca.w,sl=step(${SLOW.toFixed(1)},kd);kd-=${SLOW.toFixed(1)}*sl;float k=kd<.5?mix(${FREE[0]},${AIR[0]},sl):kd<1.5?mix(${FREE[1]},${AIR[1]},sl):1.5,gr=kd<1.5?mix(${FREE[2]},${AIR[2]},sl):1.6,E=exp(-k*a),vt=gr/k;vec3 v0=va.xyz,w=vec3(wnd.x,0.,wnd.y);
   vec3 p=pa.xyz;p.xz+=w.xz*a+(v0.xz-w.xz)*(1.-E)/k;p.y+=(v0.y+vt)*(1.-E)/k-vt*a;vec3 v=vec3(w.xz+(v0.xz-w.xz)*E,(v0.y+vt)*E-vt).xzy;
   // height above the deck, gun or bridge front below: what has touched is gone
   vec2 sp_=p.xz-s_xz.xy;sp_=vec2(dot(sp_,s_xz.zw),dot(sp_,vec2(-s_xz.w,s_xz.z)));float dk_=9.,pl_=s_hp.x+sp_.x*s_hp.y+sp_.y*s_hp.z;{vec2 q=(sp_-vec2(16.,-7.))*2.;if(ca.y>0.&&q.x>0.&&q.y>0.&&q.x<76.&&q.y<28.){float b=texelFetch(bed,ivec2(q),0).r;if(b>0.)dk_=p.y-pl_-b;}}if(dk_<-.05){gl_Position=vec4(2.,2.,2.,1.);return;}
   vec4 mv=viewMatrix*vec4(p,1.);vec3 vv=mat3(viewMatrix)*v;float sp=length(vv.xy);vec2 d=sp>.2?vv.xy/sp:vec2(0.,1.);
   // turn only partly towards the flight path, so neighbours do not line up like needles
   float sd=ca.z;d=normalize(mix(vec2(sin(sd*40.),cos(sd*40.)),d,kd<.5?clamp(sp*.16,.3,.93):kd<1.5?.9:.1));
   float s=ca.x*(kd<.5?.55+1.25*sqrt(t):kd<1.5?.8+.5*t:.6+1.6*t),L=s*(1.+(kd<1.5?min(sp*.075,.95):0.));s=max(s,-mv.z*.0022);
   // close to the camera many large layers cover each other: fewer, slightly stronger ones give the same picture for less work
   float cut=smoothstep(.05,.2,L/max(-mv.z,.5))*(kd<.5?.4:kd<1.5?.6:.68),kp=1.-smoothstep(1.-cut-.08,1.-cut+.02,fract(sd*53.7));if(cut<.01)kp=1.;if(kp<=.01||mv.z>-.6){gl_Position=vec4(2.,2.,2.,1.);return;}
   vec2 c=position.xy,o=d*c.y*L+vec2(d.y,-d.x)*c.x*s;mv.xy+=o*.5;mv.z+=s*.2; // lean towards the eye: less cutting into the hull
   float cell=floor(fract(sd*7.31)*16.);vec2 cu=c;if(fract(sd*91.7)>.5)cu.x=-cu.x;uv_=(vec2(mod(cell,4.),floor(cell/4.))+cu*.5+.5)/4.;ax=d;
   k_=vec4(t,kd,kp*(1.+cut*(kd<1.5?.25:.9))*abs(ca.y)*soft*smoothstep(1.,5.,-mv.z)*smoothstep(0.,kd<.5?.04:.18,t),fract(sd*3.7));
   float sea=mix(da.x,da.y,t);float up_=dot(o*.5,vec2(viewMatrix[1][0],viewMatrix[1][1]));wy=p.y+up_-sea;dy_=dk_>8.?9.:dk_+up_;
   // light: cloud shadow and the shadow of the ship, once per clump
   float cs=0.;if(key.y>.02&&cover>.01)cs=textureLod(csm,(p.xz+key.xz/max(key.y,.12)*(cgeo.x+cgeo.y*.3)-coff-csc.xy)*csc.z+.5,0.).r;float lit=(1.-.75*cs)*(1.-gloom)*(1.-mist_);
   vec4 q=smat*vec4(p,1.);q.xyz/=q.w;if(q.x>0.&&q.x<1.&&q.y>0.&&q.y<1.&&q.z<1.)lit*=mix(1.,.22,step(dot(textureLod(smap,q.xy,0.),(255./256.)/vec4(16777216.,65536.,256.,1.)),q.z-.003));
   vec3 toe=normalize(p-cameraPosition);l_=vec4(lit,clamp((p.y-sea)/max(1.,v0.y*v0.y*.045+1.),0.,1.),pow(max(dot(toe,key),0.),5.),length(p-cameraPosition));
   gl_Position=projectionMatrix*mv;}`,
  fragmentShader:`uniform sampler2D map,envt;uniform float day,flash,gloom,ext;uniform vec3 key,keyc;varying vec2 uv_,ax;varying vec4 k_,l_;varying float wy,dy_;
  void main(){vec4 m=texture2D(map,uv_);float t=k_.x,kd=k_.y,a,th;
   // sheet: whole at first, then holes open and only threads and drops remain
   if(kd<.5){float thn=kd*2.4,e=mix(.02,.55,t*t)+.1*k_.w+.4*thn*(1.-.4*t);float s=smoothstep(e-.08,e+.4+.2*t,m.r);a=max(s*(1.-.45*t),m.a*max(smoothstep(.15,.6,t),thn)*.85*(1.-smoothstep(.75,1.,t)));th=m.r*(1.-.5*t);}
   else if(kd<1.5){a=m.a*(1.-smoothstep(.7,1.,t))+smoothstep(.45,.8,m.r)*.35*(1.-t);th=.3;}
   else{a=(smoothstep(0.,.8,m.r)+m.a*.35)*(1.-t)*(1.-t);th=.1;}
   a*=k_.z*smoothstep(-.35,kd<1.5?.45:1.2,wy)*smoothstep(-.12,kd<1.5?.22:.9,dy_);if(a<.008)discard;
   vec2 n2=m.gb*2.-1.;vec3 n=normalize(vec3(ax*n2.y+vec2(ax.y,-ax.x)*n2.x,.75)),kv=normalize((viewMatrix*vec4(key,0.)).xyz),up=normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz);
   float wrap=clamp(dot(n,kv)*.62+.38,0.,1.),sky=.8+.16*dot(n,up)+.14*l_.y,hol=mix(.965,1.,smoothstep(.0,.4,m.r));vec3 kc=mix(keyc,vec3(dot(keyc,vec3(.3,.45,.25))),.45);
   // same whites as the foam on the sea, so both belong together; thin water in front of the sun glows
   vec3 c=vec3(.43,.51,.565)*(.06+.94*day)*sky*hol+kc*l_.x*(.66*wrap*(.82+.18*l_.y)*hol+.42*l_.z*(1.-th))+vec3(.2,.22,.27)*flash;
   float od=l_.w*ext,fg=(1.-exp(-od))*.8;if(fg>.01){vec3 vd=vec3(1.,.0,0.);c=mix(c,textureLod(envt,vec2(.5,.12),3.).rgb,fg*.6);}
   gl_FragColor=vec4(min(c,vec3(1.)),min(a,.94));}`}));
 mesh.name='Spray';mesh.frustumCulled=false;mesh.renderOrder=2;scene.add(mesh);
 let next=0,lo=N,hi=0,full=false,T=0,endT=-1;const emit=(x,y,z,vx,vy,vz,life,size,str,kind,e0,e1,at)=>{const i=next;next=(next+1)%N;if(next===0)full=true;lo=Math.min(lo,i);hi=Math.max(hi,i);const j=i*4;
  const P=bufs[0],V=bufs[1],S=bufs[2],D=bufs[3];P[j]=x;P[j+1]=y;P[j+2]=z;P[j+3]=at;V[j]=vx;V[j+1]=vy;V[j+2]=vz;V[j+3]=life;S[j]=size;S[j+1]=str;S[j+2]=rnd();S[j+3]=kind;D[j]=e0;D[j+1]=e1;endT=Math.max(endT,at+life);if(deck&&kind%SLOW<1.5&&str>0&&e0>-50&&sh.on)follow(i,x,y,z,vx,vy,vz,life,kind,at)};
 // ---- what may meet the ship. A fixed store, nothing is created while running ----
 const WN=4096,wi=new Int32Array(WN),wt=new Float64Array(WN),wc=new Float32Array(WN),wX=new Float32Array(WN),wZ=new Float32Array(WN),wo=new Uint8Array(WN);let wn=0,vlo=N,vhi=-1;const sh={on:false,x:0,z:0,fx:1,fz:0,vx:0,vz:0,h:0,p:0,r:0},g6=new Float64Array(6);
 const path=(kd,vx,vy,vz,a)=>{const c=airOf(kd),k=kd%SLOW<.5?c[0]:c[1],E=Math.exp(-k*a),q=(1-E)/k,vt=c[2]/k,w=u.wnd.value;g6[0]=w.x*a+(vx-w.x)*q;g6[1]=(vy+vt)*q-vt*a;g6[2]=w.y*a+(vz-w.y)*q;g6[3]=w.x+(vx-w.x)*E;g6[4]=(vy+vt)*E-vt;g6[5]=w.y+(vz-w.y)*E};
 const follow=(i,x,y,z,vx,vy,vz,life,kd,at)=>{if(wn>=WN)return;for(let n=1;n<=5;n++){const a=life*n/5,s=a+at-T;path(kd,vx,vy,vz,a);const dx=x+g6[0]-sh.x-sh.vx*s,dz=z+g6[2]-sh.z-sh.vz*s,X=dx*sh.fx+dz*sh.fz,Z=dz*sh.fx-dx*sh.fz;if(X>15.5&&X<54.5&&Math.abs(Z)<B(X,6)+.9||X>10.5&&X<=20&&Math.abs(Z)<6&&wn<3000){wi[wn]=i;wt[wn]=at;wc[wn]=99;wo[wn]=0;wX[wn]=X;wZ[wn]=Z;wn++;return}}};
 const touch=dt=>{const P=bufs[0],V=bufs[1],C_=bufs[2];for(let n=0;n<wn;){const j=wi[n]*4,at=P[j+3],a=T-wt[n],life=V[j+3];let gone=Math.abs(at-wt[n])>1e-3||a>=life;
   if(!gone&&a>0){const kd=C_[j+3];path(kd,V[j],V[j+1],V[j+2],a);const dx=P[j]+g6[0]-sh.x,dz=P[j+2]+g6[2]-sh.z,X=dx*sh.fx+dz*sh.fz,Z=dz*sh.fx-dx*sh.fz,y=P[j+1]+g6[1]-sh.h-X*sh.p-Z*sh.r,b=deck.under(X,Z),c=y-b;
    if(X>9&&X<20.5&&y>11&&root.PANES){const rx=g6[3]-sh.vx,rz=g6[5]-sh.vz;PANES.splash(X,y,Z,rx*sh.fx+rz*sh.fz,g6[4]-sh.vy,rz*sh.fx-rx*sh.fz,C_[j],C_[j+1],dt)} // the windows of the bridge
    // under the brow of the bridge roof the map from above only knows the roof: there the wall counts
    const az=Math.abs(Z),brow=X>10&&X<20.3&&az<5.6&&y>11.2&&y<12.97&&(X>18.98||az>4.45||X>16.8&&az>4.45-(X-16.8)*.917);
    if(brow){wo[n]=1;wc[n]=99}else if(b<-50){wo[n]=y>6.2?1:0;wc[n]=99}else if(c>0){if(y>6.3)wo[n]=1;wc[n]=c}
    else{gone=true;if(wo[n]){const pc=wc[n],f=pc<50?pc/(pc-c):.5,wall=c<-.6,X_=wall?wX[n]:X,Z_=wall?wZ[n]:Z,rx=g6[3]-sh.vx,rz=g6[5]-sh.vz;V[j+3]=Math.max(.02,a-dt*(1-f));vlo=Math.min(vlo,wi[n]);vhi=Math.max(vhi,wi[n]);
      const q=X_*sh.fx,r_=deck.under(X_,Z_);deck.hit(X_,Z_,wall&&r_>-50?Math.max(r_,y):b,kd%SLOW,C_[j],C_[j+1],rx*sh.fx+rz*sh.fz,g6[4]-sh.vy,rz*sh.fx-rx*sh.fz)}}
    wX[n]=X;wZ[n]=Z}
   if(gone){wn--;wi[n]=wi[wn];wt[n]=wt[wn];wc[n]=wc[wn];wX[n]=wX[wn];wZ[n]=wZ[wn];wo[n]=wo[wn]}else n++}};
 const send=()=>{if(hi<lo)return;for(const a of A){if(full){a.updateRange.offset=0;a.updateRange.count=-1}else{a.updateRange.offset=lo*4;a.updateRange.count=(hi-lo+1)*4}a.needsUpdate=true}},
  // lives that ended on the deck: only the second list, only that stretch
  mark=()=>{if(vhi<vlo)return;const a=A[1];if(hi<lo){a.updateRange.offset=vlo*4;a.updateRange.count=(vhi-vlo+1)*4}else if(!full){const l=Math.min(lo,vlo),h=Math.max(hi,vhi);a.updateRange.offset=l*4;a.updateRange.count=(h-l+1)*4}a.needsUpdate=true};
 mesh.onAfterRender=()=>{lo=N;hi=0;full=false;vlo=N;vhi=-1}; // changes are kept until a picture has really been drawn
 const where=(v,w,a)=>{const k=AIR[0],E=Math.exp(-k*a),vt=AIR[2]/k;return[w[0]*a+(v[0]-w[0])*(1-E)/k,(v[1]+vt)*(1-E)/k-vt*a,w[1]*a+(v[2]-w[1])*(1-E)/k,w[0]+(v[0]-w[0])*E,(v[1]+vt)*E-vt,w[1]+(v[2]-w[1])*E]};

 const falls=[],late=[];
 let imp=0;const st={C,fresh:0,out:false,falls,hit:{n:0,v:0,out:false,side:1,lean:0},land:0};let low=0,pk=0,air=0,fly=0,down=0;
 return{get impact(){return imp},state:st,contact:C,B,keel,falls,now:()=>T,deck(d){deck=d;u.bed.value=d.bt},fell(v){down+=v},emit(x,y,z,vx,vy,vz,life,size,str,kind,e0,e1){emit(x,y,z,vx,vy,vz,life,size,str,kind,e0,e1,T)},show(v){mesh.visible=v&&T<endT},
  // dt: a short slice of simulation time. Contact, spray, bow wave and foam all follow this one clock, so a wave is met once, throws the
  // same water at every time compression, and that water lives as long in simulated seconds as at 1x.
  step(dt,e){const{s:p,x,z,fx,fz,kn}=e;if(!(dt>0))return;T+=dt;const us=kn*.5144;u.wnd.value.set(e.windX,e.windZ);const wd=[e.windX,e.windZ];
   {const sw=e.sway||0,k=dt>0?Math.min(1,dt/.1):0,hv=sh.on?(p.h-sh.h)/dt:0;sh.vy=(sh.vy||0)+(hv-(sh.vy||0))*k;sh.x=x;sh.z=z;sh.fx=fx;sh.fz=fz;sh.vx=fx*us-fz*sw;sh.vz=fz*us+fx*sw;sh.h=p.h;sh.p=p.pitch;sh.r=p.roll;sh.on=true;u.s_xz.value.set(x,z,fx,fz);u.s_hp.value.set(p.h,p.pitch,p.roll);if(deck)touch(dt)}
   C.update(dt,{x,z,fx,fz,h:p.h,pitch:p.pitch,roll:p.roll},us,height);
   // fast ships throw more, and in a turn the side that slides into the water throws more than the other
   {const sp=1+.22*cl((us-7.5)/4);for(const c of C.S){const la=c.side*((e.sway||0)+(e.yaw||0)*c.x)*cl(us/9);c.vn=Math.max(0,c.vn+(c.vn>.2?cl(la,-1.2,2.2)*.9*cl((5-c.vn)/3):0));c.e=c.wet*(c.vn+.5*Math.max(0,c.wr)*cl(c.vn/2))*(1+(sp-1)*cl((6-c.vn)/3));
     // f, what throws the spray: the steady push along the hull and the blow, which is hardest at the stem and weaker towards the shoulders
     c.f=c.e+.62*c.wet*c.j*mix(.35,1.3,cl((c.x-X0)/32))}}
   const D=Math.hypot(o.cam.position.x-x,o.cam.position.y,o.cam.position.z-z),lod=D<260?1:D<700?mix(1,.4,(D-260)/440):D<2500?.25:0;let top=0;
   // water that has climbed to the top of the bulwark: thrown up from the edge at its own moment, on the ship as it lies then
   for(let i=late.length-1;i>=0;i--){const q=late[i];if(q.t>T)continue;late[i]=late[late.length-1];late.pop();const X=q.X,sd=q.sd,L=B(X,6.3)+.1,yb=p.h+X*p.pitch+sd*L*p.roll+6.25,fw=us*(.3+.3*rnd()),px=x+fx*X-fz*sd*L,pz=z+fz*X+fx*sd*L,v=[fx*fw+fz*sd*q.in,q.up,fz*fw-fx*sd*q.in],lf=q.up*2/AIR[2]+.75;
    emit(px,yb,pz,...v,lf,q.size,q.str,SLOW+.25+.4*rnd(),yb-7,yb-7,T);const nd=1+(rnd()<.55?1:0);for(let d=0;d<nd;d++){const a=.06+rnd()*.3*lf,w=where(v,wd,a);emit(px+w[0],yb+w[1],pz+w[2],w[3]*1.05+(rnd()-.5)*2,w[4]+(rnd()-.35)*1.2,w[5]*1.05+(rnd()-.5)*2,lf-a+.25,(.5+rnd()*.9)*(.6+.3*q.size),.5+.4*rnd(),SLOW+1,yb-7,yb-7,T+a)}}
   const wA=-(e.windX*fx+e.windZ*fz)+us,wL=e.windZ*fx-e.windX*fz; // wind over the deck: from ahead, and towards starboard
   const ko=Math.exp(-dt/.2);
   for(const c of C.S){ // spray
    // slow, uneven strength along the hull and in time: tongues, gaps, and different sides. A heavy blow closes most of the gaps
    const E=c.f,ov=E-2.1,blow=cl(c.j/5),n_=.35+1.3*Math.pow(vn1(c.x*.16+T*.9,c.side*3+7),1.5)*(.55+.9*vn1(c.x*.55-T*2.6,c.side*5+2)),lobe=mix(n_,.62+.6*n_,blow);c.q=ov>0?ov:0;c.ob=(c.ob||0)*ko;top=Math.max(top,ov);c.H=0;if(ov<=0||c.wet<.05)continue;
    const spawn=Math.min(110,(13+8*cl((us-9)/4))*Math.pow(ov,1.25))*lobe*(c.i===NS-1?1.7:1)*DX*dt*lod;let n=(spawn|0)+(rnd()<spawn%1?1:0);
    // HEIGHT follows the force: the water leaves the hull with a speed that grows with the force, and climbs with the square of that speed. There is no fixed height;
    // very hard blows gain less and less and never pass 19 m above the design waterline (bridge roof 13.7 m, top of the mast about 30 m).
    const thin=1-cl((E-2.8)/3.4);let H=.19*Math.pow(Math.max(0,E-.8),2)*(.62+.45*lobe)*(1+.45*cl((us-9)/4));const room=Math.max(2,19-Math.max(c.yl,-2));H=c.H=room*H/(room+H);
    // how far the thrown water tops the bulwark decides how much of it comes over; wind from ahead or from that side brings more
    const top_=c.yl+H-5.;c.ob+=(1-ko)*(c.x>=32&&c.yl<6.6?cl(top_/2.2)*cl((E-1.8)/2)*cl(.19+.008*Math.max(0,wA)+.02*Math.max(0,-c.side*wL),0,.4):0);const ob=c.ob; // evened out over a fifth of a second, so one short peak decides nothing
    if(root.WETSHIP){const Z=root.WETSHIP,k_=c.side>0?1:0,q_=Math.min(1,ov*.5)*lobe*dt;Z.side(c.x,k_,c.yl,c.yl+H*1.05,q_*5,true);Z.drift(c.x,k_,c.yl+H,q_*.028*DX,wA,wL)} // the plating it is thrown against gets wet, and the wind carries the finest of it aft
    // WATER FOR THE BRIDGE: the top of a high throw is torn off by the wind over the deck and carried aft across the foredeck. It leaves the upper part of the sheet when that has climbed there,
    // flies as every drop here does and arrives 12 to 14 m above the waterline, or meets something before. Only throws that reach 7.5 m, more of them the higher, and the stronger the wind from ahead. EST: the amount.
    if(c.x>=24&&c.yl+H>7.5&&wA>5&&lod>0){let m=130*cl((c.yl+H-7.5)/5)*cl(wA/13)*dt*lod;m=(m|0)+(rnd()<m%1?1:0);while(m-->0){const a=Math.sqrt(2*H/AIR[2])*(.7+.3*rnd()),X=c.x-(us*.75)*a,sd=c.side,Z=sd*(B(c.x,6)+.6+2*rnd()),y1=p.h+c.yl+H*(.72+.28*rnd()),ya=p.h+18.6*p.pitch+11.9+1.7*rnd(),t=Math.max(cl((X-19)/(wA*(.7+.3*rnd())),.35,2.6),Math.sqrt(Math.max(0,ya-y1)/4));if(X<20.5)continue; // long enough to climb to the glass

      const x1=x+fx*(X+us*a)-fz*Z,z1=z+fz*(X+us*a)+fx*Z,zt=(rnd()-.5)*10,s_=us*(t+a),k=AIR[1],q=(1-Math.exp(-k*t))/k,vt=AIR[2]/k,vx=wd[0]+(x+fx*(s_+18.6)-fz*zt-x1-wd[0]*t)/q,vz=wd[1]+(z+fz*(s_+18.6)+fx*zt-z1-wd[1]*t)/q,vy=(ya-y1+vt*t)/q-vt;
      if(vy<12)emit(x1,y1,z1,vx,vy,vz,t*1.25,(.45+.9*rnd())*(.7+.05*E),.5+.4*rnd(),SLOW+1,c.eta,c.eta,T+a)}}
    while(n--){let X=c.x+(rnd()-.5)*DX;const yl=c.yl;if(c.i===NS-1){const X_=c.x-1+4.4*rnd();if(keel(X_)<yl-.1)X=X_} // up to the stem itself
     const hb=B(X,cl(yl,-3.2,7)),size=(.8+rnd()*rnd()*1.9)*(.12+.13*Math.min(E,7.5)+.05*cl(E-7.5,0,6)),L=hb+.15+size*.28,sd=c.side,
      r=1-Math.pow(rnd(),1.6)*.72,up=(Math.sqrt(G2*H)+.3*AIR[0]*H)*r*(.94+rnd()*.14),nl=Math.hypot(c.nx,1);
     let out=(1.4+E*(.42+.4*rnd()))*(.7+.45*(1-r)+.3*rnd()),fw=us*(.1+.16*rnd()+.42*blow*cl((X-36)/14))+E*.25*c.nx/nl; /* a hard blow of the stem pushes the water on ahead of it */const life=up*2/AIR[2]+.25;
     // clear the hull, which widens and moves on while the water is in the air
     for(const a of[.25,.5,.9,1.4]){if(a>life)break;const y=yl+up*a-AIR[2]*.5*a*a,rx=X-(us-fw)*a;if(y<(rx>28?6.7:rx>18?8:9))out=Math.max(out,Math.min(9,(B(rx,cl(y,-3,7))+.35-L)/a+.5))}
     const px=x+fx*X-fz*sd*L,pz=z+fz*X+fx*sd*L,v=[fx*fw-fz*sd*out+(rnd()-.5)*.8,up,fz*fw+fx*sd*out+(rnd()-.5)*.8],y0=c.eta-.1;
     if(ob>0&&rnd()<ob){const rise=Math.min(2.8+2.4*blow,top_*.8)*(.25+.75*rnd()),v2=Math.sqrt(G2*Math.max(.25,rise)),vb=Math.sqrt(v2*v2+G2*Math.max(.2,6.3-yl));late.push({t:T+(vb-v2)/AIR[2],X,sd,in:-.5+2.3*rnd()+.05*Math.max(0,-sd*wL),up:v2,size:size*(.55+.3*rnd()),str:.42+.3*rnd()})}
     const g0=where(v,wd,life),lx=px+g0[0],lz=pz+g0[2],e1=height(lx,lz);let lf=life;for(let i=0;i<3;i++){const w=where(v,wd,lf);lf=Math.max(.25,lf+(y0+w[1]-e1)/Math.max(3,-w[4]))}
     emit(px,y0,pz,...v,lf,size,.62+.3*rnd(),SLOW+.4*thin,c.eta,e1,T);st.fresh++;
     if(rnd()<.55)falls.push([T+lf*.96,lx,lz,1+size*.75,.16+.05*Math.min(E,7)]);
     // breakup: drops from the thin upper part, mist from the strongest throws; both start on the path of their sheet
     const nd=1+(rnd()<.2+.07*E?1:0);for(let d=0;d<nd;d++){const a=(.1+rnd()*.5)*lf,w=where(v,wd,a),sp=1.3+.12*E,gn=1.05+rnd()*.2;emit(px+w[0],y0+w[1],pz+w[2],w[3]*gn+(rnd()-.5)*2*sp,w[4]*1.03+(rnd()-.4)*1.1*sp,w[5]*gn+(rnd()-.5)*2*sp,Math.max(.3,lf-a+.12),(.6+rnd()*1.2)*(.7+.05*E),.6+.4*rnd(),SLOW+1,c.eta,e1,T+a)}
     if(ov>.9&&rnd()<.42*Math.min(1,(ov-.6)/3)){const a=lf*(.15+.45*rnd()),w=where(v,wd,a);emit(px+w[0],y0+w[1],pz+w[2],w[3],w[4]*.75,w[5],1.2+rnd()*1.5,1.8+rnd()*2.8,.2+.16*rnd(),2,c.eta,e1,T+a)}}}
   st.out=C.S.every(c=>c.x<44||c.wet<.05);
   // THE BOW FALLING INTO A WAVE, told to the sound for every blow. v: speed (m/s) at which hull and water close in on each other along the forward 24 m, on both sides
   // together or on one side alone, weighed so that it matches the speed at the stem. A blow is any rise of that speed that stands out from the low before it, however small; it is told when the speed has just passed its
   // peak. If the bow comes down from the air the first touch is told as well, and the harder blow that follows it is not lost.
   // lean: -1 all of it on the port side, 0 the same on both, 1 all on starboard.
   {let l=0,r=0,all=0;for(const c of C.S)if(c.x>=30){const u=Math.max(0,c.rate)/11,q=c.wet*u;all+=u/2;c.side<0?l+=q:r+=q}const v=1.45*Math.max((l+r)/2,.8*Math.max(l,r)),side=r>l?1:-1,tell=(v,out)=>{st.hit={n:st.hit.n+1,v,out,side,lean:(r-l)/(r+l+1e-6)}};
    if(st.out){air+=dt;low=pk=0}else{if(air>.2&&v>.35){tell(Math.max(v,.8*all),true);air=0;fly=.6;low=pk=v}else air=Math.max(0,air-dt*.4);
     fly-=dt;pk=Math.max(pk,v);if(v<low){low=v;pk=v}
     if(pk-low>.36+.18*low&&v<pk*.95){tell(pk,fly>0);low=pk=v}else if(v<pk-.3)low=pk=v}}
   st.land=(st.land+down)*Math.exp(-dt/.22);down=0;const want=cl(top/3.2,0,3.8);imp=want>imp?imp+(want-imp)*Math.min(1,dt*20):imp*Math.exp(-dt*2.2/(e.tc||1));

   // the crest at the bow tumbles: low white water rolling outward with it, not thrown up
   if(lod>0)for(const c of C.S){if(c.x<24||c.wet<.3||c.vn<.9)continue;const br=cl((c.vn-.9)/1.6)*cl((vn1(c.x*.21+T*.7,c.side+4)-.2)*2.2),fa=cl((us-8)/5);let n=br*(7+62*fa)*dt*lod*Math.min(1,us/6);n=(n|0)+(rnd()<n%1?1:0);while(n-->0){const L=B(c.x,cl(c.yl,-3,6))+.5+rnd()*1.2,sd=c.side,wx=x+fx*c.x-fz*sd*L,wz=z+fz*c.x+fx*sd*L,o_=1+rnd()*1.4+us*.07,up=1+rnd()*(.9+.09*us+2.6*fa*rnd()),fw=us*.15;emit(wx,c.eta+.15+.18*c.vn,wz,fx*fw-fz*sd*o_,up,fz*fw+fx*sd*o_,up*.204+.35,(.4+rnd()*.7)*(1+1.1*fa*rnd()),.32+.25*rnd()+.1*fa,.4-.25*fa*rnd(),c.eta,c.eta,T);
     if(fa>0&&rnd()<.55*fa)emit(wx,c.eta+.3+.18*c.vn,wz,fx*fw-fz*sd*o_*1.4,up*1.5,fz*fw+fx*sd*o_*1.4,up*.306+.35,.5+rnd()*.8,.45+.35*rnd(),1,c.eta,c.eta,T);if(rnd()<.12)falls.push([T+up*.2+.3,wx-fz*sd*o_*.5,wz+fx*sd*o_*.5,.8+rnd(),.14])}}
   },
  // once a picture
  draw(dt,e){const{x,z,fx,fz}=e;u.now.value=T;
   // very fast time turns each burst into a short flash: show it a little fainter instead of flickering at full strength
   u.soft.value=e.tc>5?Math.max(.45,Math.pow(5/e.tc,.45)):1;
   if(T>9000&&T>endT){T=0;u.now.value=0;endT=-1;falls.length=0;late.length=0;wn=0;for(let i=0;i<N;i++)bufs[0][i*4+3]=-99;full=true;lo=0;hi=N-1}
   send();mark();mesh.visible=T<endT}}};

})(typeof window!=='undefined'?window:globalThis);
