// WHITECAPS WITH A MEMORY. Two maps fixed to the water hold the foam of breaking crests: a fine one round the viewer and a wide one.
// Each step looks at the real waves (the same 24 as the drawn sea and the ship): where a crest is high and its front face steep enough it breaks,
// the foam stays behind on the water, drifts with it and dissolves in pieces over a few seconds. How much of the sea is white follows the wind.
// Nothing here comes from a repeating picture: which part of a crest breaks is decided by calculated noise that travels with the waves and never
// repeats, on three sizes: gust fields (hundreds of metres), wave groups, and single breakers of 5 to 25 m. Visual only.
//
// Sources: covered fraction 3.84e-6 * U^3.41, U in m/s (Monahan and O'Muircheartaigh 1980); mean decay time of whitecap foam 4.2 s, area weighted
// (Callaghan et al. 2012). The game deliberately shows more than that mean, most of all in moderate wind
// (about 1.5 % at 12 knots instead of 0.2 %, most of it thin lace), because the player asked for frequent whitecaps: see WHITE below.
(function(root){
// share of the sea that is white at a wind speed in knots
const WHITE=kn=>{const u=kn*.5144,q=Math.max(0,Math.min(1,(u-3.2)/3.3));return u<3.2?0:Math.min(.24,3.84e-6*Math.pow(u,3.41)*1.3*q+.014*q*q*(3-2*q)+.0052*Math.max(0,u-6))};
// foam life in seconds: longer in heavy seas, where plumes go deeper
const LIFE=kn=>3.4+.09*Math.max(0,kn-8);
// threshold of the breaking measure (in its own standard deviations) that leaves this share white; measured with test-harness/caps.js
const CAL=[[-4,4.9],[-3,4.1],[-2.2,3.42],[-1.75,3],[-1.36,2.6],[-1.01,2.2],[-.86,2],[-.735,1.8],[-.66,1.6],[-.5,1.4],[-.33,1]];
const need=w=>{const x=Math.log10(Math.max(w,1e-4));let i=0;while(i<CAL.length-2&&CAL[i+1][0]<x)i++;const a=CAL[i],b=CAL[i+1];return a[1]+(b[1]-a[1])*Math.max(0,Math.min(1,(x-a[0])/(b[0]-a[0])))};
root.CAPS=function(o){const{R,U,H}=o,HJ=H.replace('float h=0.,ph','jc=0.;float h=0.,ph').split('*e*w.xy;').join('*e*w.xy;jc+=a*(2.*u*s-.85)*length(w.xy);'),SIZE=1024,NEAR=330,FAR=3400,HF=THREE.HalfFloatType;
 const rt=()=>new THREE.WebGLRenderTarget(SIZE,SIZE,{type:HF,format:THREE.RGBAFormat,depthBuffer:false,generateMipmaps:true,magFilter:THREE.LinearFilter,minFilter:THREE.LinearMipmapLinearFilter,anisotropy:4});
 const cam=new THREE.Camera(),u={prev:{value:null},cen:{value:new THREE.Vector2()},old:{value:new THREE.Vector2()},ext:{value:1},keep:{value:new THREE.Vector2()},zt:{value:9},sd:{value:new THREE.Vector2(1,1)},fresh:{value:1},amp:U.amp,wv:U.wv,wsh:U.wsh,wto:U.wto,simt:U.simt,drift:U.capd,cp:{value:8},wide:{value:0},str:{value:0},size:{value:1},oext:{value:1},px:{value:1},wdir:{value:new THREE.Vector2(-1,0)},sj:{value:1},strk:{value:0},mixb:{value:0},farm:{value:null},farc:{value:new THREE.Vector4()}};
 const mesh=new THREE.Mesh(new THREE.PlaneGeometry(2,2),new THREE.ShaderMaterial({uniforms:u,depthTest:false,depthWrite:false,vertexShader:'varying vec2 q;void main(){q=position.xy;gl_Position=vec4(position.xy,0.,1.);}',
  fragmentShader:`uniform vec2 wdir;uniform float sj,strk,mixb;uniform sampler2D prev;uniform vec2 cen,old,keep,sd,wto,drift;uniform sampler2D farm;uniform vec4 farc;uniform float oext,px,ext,zt,fresh,simt,cp,wide,str,size;varying vec2 q;float jc;${HJ}
  float hs(vec2 p){vec3 a=fract(vec3(p.xyx)*.1031);a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}
  float vn(vec2 p){vec2 i=floor(p),f=p-i;f=f*f*(3.-2.*f);return mix(mix(hs(i),hs(i+vec2(1.,0.)),f.x),mix(hs(i+vec2(0.,1.)),hs(i+1.),f.x),f.y);}
  void main(){vec2 m=cen+q*ext,p=m+drift,o=(m-old)/oext*.5+.5;
   // the map lies in the drifting water. a: along the wind, c: across it
   vec2 wc=vec2(-wto.y,wto.x),wd=vec2(-wdir.y,wdir.x);float a_=dot(m,wdir),c_=dot(m,wd)+(vn(m/37.)-.5)*11.;float b0=0.;
   vec2 a=vec2(0.);bool in_=fresh<.5&&o.x>0.&&o.x<1.&&o.y>0.&&o.y<1.;
   // water that enters the fine map brings its foam along from the wide one
   if(!in_&&wide<.5&&farc.w>.5){vec2 fo=(m-farc.xy)*farc.z*.5+.5;if(fo.x>0.&&fo.x<1.&&fo.y>0.&&fo.y<1.)a=textureLod(farm,fo,0.).rg;}
   if(in_){vec4 t_=textureLod(prev,o,0.);a=t_.rg;b0=t_.b;}if(a.r>0.){
    // foam thins out unevenly, so patches break up into pieces; strong wind draws the remains out a little
    vec2 e=vec2(a_/(2.3+str*2.5),c_);float n=vn(e/2.9+simt*.06)*.6+vn(vec2(e.x*1.3,e.y)/(1.3+wide*3.)-simt*.09)*.4,lg=vn(m/71.+5.);a*=vec2(pow(keep.x,(.3+2.6*n*n)*(1.55-1.1*lg)),keep.y);}
   vec3 w=Hg(p,1.);float hN=w.x*sd.x,s=.3*hN-.42*dot(w.yz,wto)*sd.y+.68*jc*sj; // jc: how far the surface water is squeezed together at this crest (the Jacobian of the waves); folding water breaks
   s-=6.*smoothstep(.75,.15,hN); // only the upper part of a wave can break, never the trough
   if(s>zt-3.2){vec2 r=vec2(dot(p,wto)-cp*simt,dot(p,wc)); // rides with the crests
    // the crest itself decides where; the noise only opens and closes it. Its cells are long along the crest and short across it, and bent, so a breaker is a ragged arc
    r.x+=(vn(r/vec2(60.,23.)*size+3.)-.5)*16.+(vn(r.yx/7.+9.)-.5)*2.6;
    float g1=vn((p-wto*simt*4.)/640.+7.)*.6+vn((p-wto*simt*5.)/210.)*.4,g2=vn(r/vec2(19.,43.)*size+simt*.05),g3=vn(vec2(a_/17.,c_/6.)*size+simt*.1),c4=max(1.9,px*1.6),g4=wide>.5?.5:vn(vec2(a_/(c4*2.3),c_/c4)+simt*.12)*.6+vn(m.yx/(c4*.53)-simt*.15)*.4; // the small pieces lie on the water: riding with the crest they would scratch parallel lines into the foam
    s+=(g1-.5)*1.8+(g2-.5)*1.3+(g3-.5)*1.2+(g4-.5)*1.1;}else s=-9.;
   float b=smoothstep(zt,zt+.7+.5*wide,s);
   // WIND STREAKS (Langmuir circulation): the wind sets up long rolls in the upper water; thin foam and bubbles gather in the lines between them.
   // Uneven in spacing and length, bent, merging, broken by gaps. They fade over into each other when the wind turns.
   float sk=0.;if(strk>0.){float c2=c_+(vn(vec2(a_/420.,c_/190.))-.5)*46.+(vn(vec2(a_/95.,c_/31.))-.5)*9.,r1=1.-abs(2.*vn(vec2(a_/900.,c2/34.))-1.),r2=1.-abs(2.*vn(vec2(a_/430.+9.,c2/15.))-1.);
    float gp_=smoothstep(.4,.75,vn(vec2(a_/130.,c2/47.)+3.)*.6+vn(m/310.)*.4);sk=(smoothstep(.7-.005*px,1.,r1)*.8+smoothstep(.75-.016*px,1.,r2)*.6)*gp_*strk;}
   gl_FragColor=vec4(max(a.r,b),max(a.g,b*(.75+.25*b)),mix(sk,b0,in_?mixb:0.),1.);}`}));
 mesh.frustumCulled=false;const sc=new THREE.Scene();sc.add(mesh);sc.userData.sim=true;
 const map=(e)=>({e,a:rt(),b:rt(),x:0,z:0,t:0,first:true}),near=map(NEAR),far=map(FAR);U.capc.value.set(0,0,0,0);U.cape.value.set(1/NEAR,1/FAR);let n=0,dx=0,dz=0; // drift of the surface water, about 2 % of the wind
 const step=(m,x,z,kn,c)=>{const px=2*m.e/SIZE,X=Math.round(x/px)*px,Z=Math.round(z/px)*px,L=LIFE(kn);u.mixb.value=Math.exp(-m.t/5);const oe=m.o||m.e;m.o=m.e;u.oext.value=oe;u.px.value=px;u.farm.value=far.a.texture;u.farc.value.set(far.x,far.z,1/far.e,m===near&&!far.first?1:0);if(Math.abs(X-m.x)>2*m.e||Math.abs(Z-m.z)>2*m.e||m.t>60)m.first=true;
  u.prev.value=m.a.texture;u.cen.value.set(X,Z);u.old.value.set(m.x,m.z);u.ext.value=m.e;u.keep.value.set(Math.exp(-m.t/L),Math.exp(-m.t/1.1));u.wide.value=m===far?1:0;u.fresh.value=m.first?1:0;
  R.setRenderTarget(m.b);R.render(sc,cam);R.setRenderTarget(null);[m.a,m.b]=[m.b,m.a];m.x=X;m.z=Z;m.t=0;m.first=false};
 const api={near,far,WHITE,every:1,high:0,shift:0,uniforms:u,
  // dt: simulated seconds since the last call
  update(dt,x,z,kn,tp){near.t+=dt;far.t+=dt;{const w=U.wto.value,k=kn*.5144*.022*dt;dx+=w.x*k;dz+=w.y*k;U.capd.value.set(dx,dz);const T=tp||5;u.cp.value=9.81*T/6.2832*.9;U.capk.value=Math.min(9,9.81*T*T/39.48/2.2);u.size.value=Math.max(.5,Math.min(1.2,5.2/T));u.str.value=Math.max(0,Math.min(1,(kn-20)/20))}
   // seen from higher up the fine map covers more sea, so what fills the picture is never read from the coarse map
   {const h=api.high,e=near.want||NEAR,w=h>(e>NEAR*3?300:370)?NEAR*4:h>(e>NEAR?120:160)?NEAR*2:NEAR;near.want=w}
   if(n++%api.every)return;const k=n/api.every|0,w=WHITE(kn);u.zt.value=(w>0?need(w):9)+api.shift;const s=U.capsd.value;u.sd.value.set(1/s.x,1/s.y);u.sj.value=1/Math.max(.004,U.capj.value);
   // the streaks and the drawn-out foam keep one direction until the wind has really turned; then the new pattern fades in
   {const a=U.wto.value,b=u.wdir.value;if(a.x*b.x+a.y*b.y<.9976)b.copy(a);const k=Math.max(0,Math.min(1,(kn-8)/14));u.strk.value=k*(1.3-.3*k)}
   // the two maps take turns
   if(k%6===1||far.first){step(far,x-dx,z-dz,kn);U.cfar.value=far.a.texture}if(k%3===0||near.first){near.e=near.want||NEAR;U.cape.value.x=1/near.e;step(near,x-dx,z-dz,kn);U.cnear.value=near.a.texture}
   U.capc.value.set(near.x,near.z,far.x,far.z)}};
 return api};
root.CAPS.WHITE=WHITE;
})(window);
