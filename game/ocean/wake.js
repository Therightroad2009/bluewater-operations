// Ship wake. The path actually sailed is stored as points in the water, drawn from above into small maps,
// and the sea shader reads those maps. So the wake is part of the water, bends with the track and has no segments. Visual only.
window.WAKE=function(o){const{R,U}=o,MAX=640,STEP=6,FINE=240,NEAR=700,FAR=9600,SIZE=1024,KM=170,cl=(v,l=0,h=1)=>Math.max(l,Math.min(h,v));
 const rt=(type,mip,SIZE)=>new THREE.WebGLRenderTarget(SIZE,SIZE,{type,depthBuffer:false,generateMipmaps:mip,magFilter:THREE.LinearFilter,minFilter:mip?THREE.LinearMipmapLinearFilter:THREE.LinearFilter,anisotropy:mip?8:1});
 const near=rt(THREE.UnsignedByteType,true,SIZE),far=rt(THREE.UnsignedByteType,true,2*SIZE),kel=rt(THREE.HalfFloatType,false,SIZE);
 U.wnear={value:near.texture};U.wfar={value:far.texture};U.wkel={value:kel.texture};U.wkb={value:Array.from({length:5},()=>new THREE.Vector4(1e9,1e9,-1e9,-1e9))}; // boxes (west, north, east, south edge) round four stretches of the wake and round the ship's waves
 U.wcen={value:new THREE.Vector4(0,0,0,0)};U.wext={value:new THREE.Vector2(1/NEAR,1/FAR)};
 const cam=new THREE.Camera(),u={cen:{value:new THREE.Vector2()},ext:{value:1/NEAR},hs:{value:0},len:{value:0},spd:{value:0},en:{value:0}};
 // strip of rows, M vertices across
 const strip=(rows,M,fields)=>{const g=new THREE.BufferGeometry(),ix=[],a={};for(let i=0;i<rows-1;i++)for(let j=0;j<M-1;j++){const q=i*M+j;ix.push(q,q+M,q+1,q+1,q+M,q+M+1)}
  for(const[k,n]of fields){a[k]=new THREE.BufferAttribute(new Float32Array(rows*M*n),n);if(a[k].setUsage)a[k].setUsage(THREE.DynamicDrawUsage);g.setAttribute(k,a[k])}g.setIndex(ix);return{g,a,per:(M-1)*6}};
 const W=strip(MAX+3,3,[['position',3],['info',4]]),K=strip(KM+4,5,[['position',3],['info',4]]);
 const mat=(eq,vs,fs)=>new THREE.ShaderMaterial({uniforms:u,vertexShader:vs,fragmentShader:fs,transparent:true,depthTest:false,depthWrite:false,side:THREE.DoubleSide,blending:THREE.CustomBlending,blendEquation:eq,blendSrc:THREE.OneFactor,blendDst:THREE.OneFactor});
 const VS='attribute vec4 info;uniform vec2 cen;uniform float ext;varying vec4 q;void main(){q=info;gl_Position=vec4((position.xz-cen)*ext,0.,1.);}';
 // info: metres across, metres behind the stern, age s, propeller energy.
 // out: x wide, thin foam of the hull water; y bubbles below the surface; z smoothed water; w dense core washed up by the propellers. Each fades at its own pace.
 const wm=new THREE.Mesh(W.g,mat(THREE.MaxEquation,VS,`uniform float hs,len,spd;varying vec4 q;float sqr(float x){return x*x;}
  void main(){float n=abs(q.x),s=max(q.y,0.),age=q.z,e=abs(q.w),ax=step(q.w,0.),hw=mix(5.6+1.2*pow(s,.42)*(.6+.4*e),9.5+.03*min(s,400.),ax),r=n/hw,rough=1./(1.+.11*hs);
   float fs_=smoothstep(7.,15.,spd),so=smoothstep(2.5,13.,spd),fl=smoothstep(12.4,13.8,spd),core=exp(-r*r*r*r),edge=exp(-sqr((r-.88)/.24));
   float tw=(30.+72.*e+68.*fs_)*rough,fresh=exp(-age/tw);
   // BANDS. The first crest at the bow and the first at the stern break; their foam stays where it fell and so trails behind as two bands on each side, parallel to the track.
   // wb: how far the bow's band reaches from the ship's side (hullwater.js)
   float wb=WB_,bk=smoothstep(4.,12.5,spd),x0=6.5+wb*.72+.03*min(s,600.),b0=(n-x0)/(wb*.34+.02*min(s,600.)),x1=6.+wb*.38*smoothstep(0.,26.,s)+.025*min(s,600.),b1=(n-x1)/(1.2+wb*.3+.02*min(s,600.));
   float tb=mix(16.,68.,fs_)*sqrt(rough),bow_=bk*exp(-b0*b0*b0*b0)*(.66*exp(-pow((age+100./max(spd,3.))/tb,1.5))+.16*exp(-age/(tb*4.))),stern_=bk*exp(-b1*b1*b1*b1)*smoothstep(0.,14.,s)*(.86*exp(-pow(age/(tb*1.25),1.5))+.2*exp(-age/(tb*4.5)));
   float white=e*fresh*(core*(.42+.2*fs_)+edge*(.5+.12*fs_))+e*exp(-age/(tw*3.6))*(edge*.26+core*(.16+.12*fs_));white=max(white*.6,max(bow_,stern_)*(.26+.14*fl));
   // in a calm sea the pale water of a fast ship can be followed almost to the horizon, a rough sea stirs it away
   float bub=pow(max(e,0.),1.1)*(.72*exp(-pow(r/1.05,4.))+.28*exp(-r*r*.42))*(.72*exp(-age/((220.+180.*e)*rough*rough))+.28*exp(-age/(1800.*rough*rough*rough)));
   float slick=min(1.,.3+e)*(1.-smoothstep(1.,1.75,r))*(.6*exp(-age/(640.*rough))+.4*exp(-age/(1800.*rough*rough)));
   // THE WASH. Behind the transom one closed boil as wide as the stern (LB m long, hullwater.js draws its detail close to the ship); then its middle clears and two tracks remain, which drift apart slowly,
   // break into pieces and sink into the pale trail. Slow ships leave thinner foam, but it is stirred less and can be followed as far; the last knots of flank speed make the boil much longer and whiter
   float LB=LB_,rs_=sqrt(rough),in2=n/(6.3+.05*min(s,60.)+.014*s),n0=3.4+.045*min(s,60.)+.011*s,wt=1.7+.022*min(s,60.)+.011*s,trk=exp(-sqr((n-n0)/wt)),tw_=(34.+16.*so+20.*fl)*rs_;
   float churn=pow(max(e,0.),.6)*(.40+.32*so+.16*fl)*max(exp(-sqr(s/(LB*(1.7+.9*fl))))*exp(-in2*in2*in2*in2),max(trk*(.74*exp(-pow(age/tw_,1.5))+.26*exp(-age/(tw_*3.4))),(.62+.12*fl)*exp(-in2*in2*in2*in2)*exp(-pow(age/(tw_*(.62+.1*fl)),1.5))));
   churn=max(churn,max(bow_*.72,stern_)*(.16+.16*fl));
   // GOING ASTERN the propellers throw their water forward along both sides of the hull, so what is left behind, off the bow, is one broad pale lane: two bands of torn foam as far apart as the
   // ship is wide, which close over the dark strip where the hull has been. No boil and no two tracks
   if(ax>.5){float c_=smoothstep(105.,260.,s),bd=exp(-sqr((n-mix(8.2,5.,c_))/(2.6+2.4*c_))),bo=exp(-pow(n/(11.+.02*s),4.));
    churn=pow(e,.6)*(.78*bd*exp(-pow(age/(60.*rs_),1.4))+.42*bo*(.35+.65*c_)*exp(-age/(75.*rs_)));white=e*(.4*bd+.22*bo)*exp(-age/(90.*rs_));}
   float end=smoothstep(0.,mix(40.,.35*len,smoothstep(1500.,5000.,len)),len-s);
   gl_FragColor=clamp(vec4(white,bub,slick,churn)*end,0.,1.);}`.replace('WB_',WAKE.WB).replace('LB_',WAKE.LB)));
 // THE SHIP'S WAVES (Kelvin's pattern, after Principles of Naval Architecture and D. C. Simon, "Wake Patterns"). The pattern stands still beside the ship. At every place exactly two waves meet:
 // a transverse one, its crest across the track, and a divergent one, its crest slanting aft. They join on a line 19.5 degrees off the track, the same for every ship and speed.
 // t: slope of the wave's direction there, the two solutions of across/behind = t/(1+2*t*t). Between two transverse crests lie 0.9 * 2 pi U*U/g metres, in feet about knots squared / 2.
 // Bow and stern each send out a set; the stern's starts at the two corners of the transom. Heights are EST, by eye: 1.2 m at 27 knots, half of that at 15.
 // info: metres across, metres behind the bow, track direction.  out: slope x, slope z, unused, height. No foam here
 const km=new THREE.Mesh(K.g,mat(THREE.AddEquation,VS,`uniform float spd,hs,en;varying vec4 q;
  vec4 one(float n,float s,float K,float t,float A,float ph,vec2 T,vec2 S){float k=K*sqrt(1.+t*t),f=k*(s-n*t)+ph,c=cos(f),d=sin(f);return vec4((T+S*t)*k*A*(d+.4*sin(2.*f)),0.,A*(c+.2*cos(2.*f)));}
  // cr: how far behind the source the first crest stands; tr, dv: strength of the transverse and of the divergent waves
  vec4 set_(float n,float s,float K,float cr,float tr,float dv,vec2 T,vec2 S){if(s<1.)return vec4(0.);
   float L=6.2832/K,b=n/s,D=1.-8.*b*b,h=sqrt(max(D,0.)),t0=2.*b/(1.+h),t1=(1.+h)/max(4.*b,.002);if(D<0.)t0=t1=.7071;
   // outside the line of 19.5 degrees nothing but the shoulder of the outermost crest
   float o_=max(b-.35355,0.)*s/(1.5+.16*pow(L,.667)*pow(s,.333)),out_=exp(-o_*o_),f=1./sqrt(sqrt(max(D,0.)+.16)),l1=L/(1.+t1*t1);
   float a0=tr*f*pow(70./(70.+s),.5),a1=min(dv*f*pow(60./(60.+s),.42),.075*l1)*smoothstep(6.,15.,l1);
   return(D>0.?one(n,s,K,t0,a0,-K*cr,T,S)+one(n,s,K,t1,a1,-K*cr,T,S):one(n,s,K,t0,a0+a1,-K*cr,T,S))*out_;}
  void main(){float s=max(q.y,0.),n=abs(q.x),U2=max(spd*spd,4.),K=9.81/U2/.9;vec2 T=normalize(q.zw),S=vec2(-T.y,T.x)*(q.x<0.?-1.:1.);
   float sp=pow(min(spd/13.9,1.1),1.35)*smoothstep(1.5,4.,spd),far_=1.-smoothstep(420.,820.,s),st=smoothstep(16.,44.,s);
   vec4 a=set_(n,s,K,12.,.62*st,0.,T,S)+set_(n,s,K,12.,0.,.86,T,S)*mix(smoothstep(9.,22.,n),1.,smoothstep(106.,135.,s))+set_(max(n-6.2,0.),s-107.,K,14.,.3*smoothstep(107.,122.,s),.58,T,S); // beside the hull hullwater.js makes the bow's own divergent wave
   a*=sp*far_/(1.+.05*max(hs,0.));
   // the propeller wash heaps the water up just behind the stern
   {float v=s-107.-7.-.75*spd,w=4.+.45*spd,g=en*(.1+.038*spd)*exp(-v*v/(w*w)-n*n/30.);a.w+=g;a.xy+=T*2.*v/(w*w)*g-S*2.*n/30.*g;}
   if(any(equal(floatBitsToUint(a)&0x7f800000u,uvec4(0x7f800000u))))a=vec4(0.);gl_FragColor=vec4(a.xy,0.,a.w);}`));
 wm.frustumCulled=km.frustumCulled=false;const sw=new THREE.Scene(),sk=new THREE.Scene();sw.add(wm);sk.add(km);
 const boxes=(P,from,to,b)=>{let x0=1e9,z0=1e9,x1=-1e9,z1=-1e9;for(let i=from*3;i<to*3;i+=3){const X=P[i],Z=P[i+2];if(X<x0)x0=X;if(X>x1)x1=X;if(Z<z0)z0=Z;if(Z>z1)z1=Z}b.set(x0-60,z0-60,x1+60,z1+60)}; // 60 m to spare: bent edges, and the wide map is a few pictures old
 let turn=0,id=0,pts=[],D=0,px=null,pz=0,since=0,energy=0,back=0;
 const draw=(sc,target,cx,cz,ext)=>{u.cen.value.set(cx,cz);u.ext.value=1/ext;R.setRenderTarget(target);R.clear();R.render(sc,cam)};
 return{get points(){return pts},get energy(){return energy},get back(){return back}, // back: 1 while the blades push astern
  // position on the past track, s metres behind the stern
  at(s){for(const p of pts)if(D-p.D>=s)return p;return null},
  update(sdt,e){const dt=sdt,{x,z,fx,fz}=e,sx=x-fx*51,sz=z-fz*51;energy+=(Math.pow(cl(Math.abs(e.thrust)),.36)*cl(.25+Math.abs(e.u)/4)-energy)*Math.min(1,dt*2);back+=((e.pitch<-.05?1:0)-back)*Math.min(1,dt);const rev=e.u<0;
   // old wake drifts with the current and, slightly, with the wind
   const ox=(e.curX+e.windX*.012)*sdt,oz=(e.curZ+e.windZ*.012)*sdt;for(const p of pts){p.x+=ox;p.z+=oz;p.age+=sdt}
   if(px!==null){const mx=sx-px,mz=sz-pz,m=Math.hypot(mx,mz);
    if(m>400){pts=[];since=0}
    else if(m>0){const ux=e.ve,uz=e.vs,ul=Math.hypot(ux,uz),sg=e.u<0?-1:1,dx=ul>1?ux/ul*sg:fx,dz=ul>1?uz/ul*sg:fz;let left=m,pos=0;
     while(since+left>=STEP){const a=STEP-since;pos+=a;left-=a;since=0;D+=a;const k=pos/m;pts.unshift({x:px+mx*k,z:pz+mz*k,dx,dz,D,age:sdt*(1-k),e:rev?-energy:energy,i:id=(id+1)%4});if(pts.length>FINE&&pts[FINE].i)pts.splice(FINE,1)}
     since+=left;D+=left}}
   px=sx;pz=sz;if(pts.length>MAX)pts.length=MAX;while(pts.length&&pts[pts.length-1].age>3000)pts.pop();
   const last=pts[pts.length-1],len=last?D-last.D:0;u.len.value=len;u.en.value=rev?0:energy;u.hs.value=e.hs;u.spd.value+=(Math.abs(e.u)-u.spd.value)*Math.min(1,dt);
   // foam strip: transom, then the stored track
   const wb=5.5*Math.pow(Math.min(u.spd.value,16)/7.7,1.8);let P=W.a.position.array,I=W.a.info.array,n=0;const row=(X,Z,dx,dz,s,age,en)=>{const h=(5.6+1.2*Math.pow(Math.max(s,0),.42))*1.8+3+wb*1.35;
    for(let j=-1;j<2;j++){const i=n++;P[i*3]=X-dz*h*j;P[i*3+2]=Z+dx*h*j;I[i*4]=h*j;I[i*4+1]=s;I[i*4+2]=age;I[i*4+3]=en}};
   {const e_=rev?-energy:energy;if(!rev)row(sx+fx*5,sz+fz*5,fx,fz,0,0,e_);row(sx,sz,fx,fz,0,0,e_)}for(const p of pts)row(p.x,p.z,p.dx,p.dz,D-p.D,p.age,p.e);
   W.g.setDrawRange(0,Math.max(0,n/3-1)*W.per);{const q=n/3;for(let i=0;i<4;i++)boxes(P,Math.floor(i*q/4)*3,Math.min(q,Math.floor((i+1)*q/4)+1)*3,U.wkb.value[i])}W.a.position.needsUpdate=W.a.info.needsUpdate=true;
   // Kelvin strip: along the hull, then the first part of the track; inner side limited in turns. Astern the stern goes first and sends out the first set
   P=K.a.position.array;I=K.a.info.array;n=0;const kr=(X,Z,dx,dz,s,bend)=>{const h=.354*s*1.25+26,l=bend<0?Math.min(h,.8/-bend):h,r=bend>0?Math.min(h,.8/bend):h;
    for(let j=0;j<5;j++){const q=j<2?-l*(2-j)/2:r*(j-2)/2,i=n++;P[i*3]=X-dz*q;P[i*3+2]=Z+dx*q;I[i*4]=q;I[i*4+1]=s;I[i*4+2]=dx;I[i*4+3]=dz}};
   const g=rev?-1:1;for(const f of[56,20,-15,-51])kr(x+fx*f*g,z+fz*f*g,fx*g,fz*g,56-f,0);
   let k0=0;if(rev)while(k0<pts.length&&D-pts[k0].D<104)k0++;for(let i=k0;i<pts.length&&i<KM;i++){const p=pts[i],a=pts[Math.max(0,i-5)],b=pts[Math.min(pts.length-1,i+5)],d=a.D-b.D;kr(p.x,p.z,p.dx*g,p.dz*g,(rev?5:107)+D-p.D,d>0?(b.dx*a.dz-b.dz*a.dx)/d:0)}
   K.g.setDrawRange(0,(n/5-1)*K.per);boxes(P,0,n,U.wkb.value[4]);K.a.position.needsUpdate=K.a.info.needsUpdate=true;
   // maps stay fixed to the water: centres move in whole pixels
   const snap=(v,e)=>Math.round(v/(2*e/SIZE))*2*e/SIZE,nx=snap(x,NEAR),nz=snap(z,NEAR),wx=snap(x,FAR/2),wz=snap(z,FAR/2);const wide=turn++%4===0;U.wcen.value.set(nx,nz,wide?wx:U.wcen.value.z,wide?wz:U.wcen.value.w); // the wide map changes slowly
   R.setClearColor(0,0);draw(sw,near,nx,nz,NEAR);if(wide)draw(sw,far,wx,wz,FAR);draw(sk,kel,nx,nz,NEAR);R.setRenderTarget(null)}}};
// how far the foam of the breaking bow wave reaches from the ship's side, m: 5.5 at 15 knots, 16 at 27 (photographs in the article, scaled to this ship's size)
// length of the closed boil behind the transom, m; so and fl: see there
WAKE.LB='(9.+14.*so+14.*so*so+28.*fl)';
WAKE.WB='max(5.5*pow(min(spd,16.)/7.7,1.8),.5)';
