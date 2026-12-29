// FOG AS A VOLUME. Mist, fog sheets and fog banks lie on the sea and the land as real bodies of air: they have a top, holes, billows and frayed edges, they drift
// with the wind, are lit by the Sun through themselves, darken under clouds, and the ship can sail into and out of them.
//
//  how much, how dense, how high, how patchy: env.js (from weather, humidity, wind, hour and sea area).  Where: FOGLIB below, one formula for everybody:
//  this pass, the sunlight on the sea (ocean.js) and the ship (at() here, on the processor), so that they always agree.
//
// DRAWING. After the scene is finished its depth picture is known. At half size, every pixel follows its line of sight through the fog layer in STEPS steps, more of them close
// by. The start is shifted a little differently in every pixel and every frame, and the result is averaged over about eight frames, each found again where it was
// (reprojection). look.js then enlarges it, leaving out neighbours at another distance, so that edges stay clean.
// The same pass draws LIGHT SHAFTS: where cloud shadows cut through ordinary haze. Only the difference from the average is added, so haze itself gets no brighter.
// Nothing to draw (clear air, high Sun): the pass is skipped and costs nothing.
// Approximations: light is scattered once, with a second, weaker and further reaching term for all the rest; the ship throws no shadow into the fog.
(function(root){
// fgA: share of the area with fog, extinction in its middle (1/m), usual height of the top (m), 0 even sheet .. 1 separate banks. fgB: drift x, z, slow change, how much it keeps to the coast
root.FOGLIB=`uniform vec4 fgA,fgB;
 // x: how much fog stands over a place, 0..1; y: uneven height of its top. Needs ntex. k: closeness to a shore, 0..1
 vec2 fogMap(vec2 p,float k){vec2 q=p-fgB.xy;q+=(textureLod(ntex,q/9100.+.27,2.).rg-.5)*1500.;float a=textureLod(ntex,mat2(.79,.61,-.61,.79)*q/14500.+fgB.z,0.).g,b=textureLod(ntex,q/4700.-fgB.z*1.7,0.).r,c=textureLod(ntex,mat2(.5,.866,-.866,.5)*q/1650.,1.).g;
  float n=a*.45+b*.37+c*.18,x=clamp(fgA.x*mix(1.,.45+.8*k,fgB.w),0.,1.);
  float th=mix(.76,.24,x),bank=smoothstep(th-.02,th+.13,n)*smoothstep(0.,.12,x),sheet=smoothstep(0.,.6,x)*(.55+.9*n);return vec2(min(mix(sheet,bank,fgA.w),1.15),.45+1.1*b);}
`;
const FRAG=common=>common+CLOUDS.LIB.replace('uniform vec4 cp,cq;','uniform vec4 cp,cq;')+root.FOGLIB+`uniform sampler2D dep,csm,ctex;uniform vec4 cbox;uniform vec3 csc;uniform vec2 nf,shk;uniform float jt;varying vec3 v;varying vec2 q;
 // height of the ground and closeness to the shore
 vec2 land(vec2 p){if(cbox.z<=0.)return vec2(0.);vec2 u=(p-cbox.xy)*cbox.zw,a=min(u,1.-u);float e=min(a.x,a.y);if(e<=0.)return vec2(0.);vec2 h=textureLod(ctex,u,2.).rg;return vec2(max(h.r,0.),exp(-max(h.g,0.)/2600.))*smoothstep(0.,.06,e);}
 // density 0..1 at height h over the place p; near: distance along the sight line, so that only close billows get fine detail
 float fog(vec2 p,float h,float t,vec2 L,vec2 M){float H=h-L.x*.72,T=fgA.z*M.y*(.35+.75*M.x)*(1.+.7*smoothstep(20.,160.,L.x));if(M.x<.01||H>T*1.5)return 0.;
  vec3 u=vec3(p.x-fgB.x,h*1.7-evo*.22,p.y-fgB.y);float l=max(log2(max(t,1.)*.0045),0.),n=textureLod(n3,u/980.,l+.5).r*.62+textureLod(n3,u.zxy/410.+.3,l+1.).g*.38;
  float d=M.x*(1.25-1.15*smoothstep(.1,1.,H/T))+(n-.55)*mix(1.1,2.2,fgA.w)*(.35+.65*smoothstep(0.,.5,H/T));
  if(t<900.&&d>0.&&d<1.1)d+=(textureLod(d3,u/210.,l+1.).r-.55)*.75*(1.-t/900.);
  return clamp(d,0.,1.)*smoothstep(1.5,1.05,H/T);}
 float hg(float m,float g){return(1.-g*g)/pow(max(1.+g*g-2.*g*m,1e-4),1.5);}
 float shadow_(vec2 p,float h){if(cover<.01||key.y<.02)return 0.;return textureLod(csm,(p+key.xz/max(key.y,.12)*(cgeo.x+cgeo.y*.3-h)-coff-csc.xy)*csc.z+.5,0.).r;}
 void main(){float z=textureLod(dep,q,0.).r*2.-1.,l=2.*nf.x*nf.y/(nf.y+nf.x-z*(nf.y-nf.x)),m=length(v);vec3 d=v/m;float s=z>.99999||l>52000.?60000.:l*m,cy=cameraPosition.y;
  float j=fract(52.9829189*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715)))+jt),mu=dot(d,key),T=1.,gm_=smoothstep(0.,.9,gloom);vec3 o=vec3(0.);
  float az=max(dot(normalize(d.xz+1e-4),normalize(sun.xz+1e-4)),0.);
  // daylight inside the fog: from the sky above; and in twilight from the bright side of the sky
  // colour of the low sky in this direction, averaged over a wide angle: single clouds on the horizon must not draw stripes into the fog
  float aq=atan(d.z,d.x)*.15915494+.5;vec3 hz=vec3(0.);for(int i=0;i<6;i++)hz+=textureLod(envt,vec2(aq+(float(i)-2.5+(j-.5))*.034,.17+.05*float(i&1)),0.).rgb;hz/=6.;vec3 am=mix(mix(mix(zen,hor,.72)*1.04,deck*1.08,gm_)+plum*.45*(1.-gm_),hz,.62)+vec3(.003,.004,.006),sc=keyc*(1.-.94*gm_);
  if(fgA.x>.004){float top=fgA.z*2.4+(cbox.z>0.?190.:0.),tA=0.,tB=min(s,24000.);if(cy>top){if(d.y>-1e-4)tB=-1.;else tA=(cy-top)/-d.y;}if(d.y>1e-4)tB=min(tB,(top-cy)/d.y);
   if(tB>tA){float p0=min(.62*hg(mu,.78)+.38*hg(mu,-.1),mix(5.,2.6,smoothstep(.12,.5,key.y))),p1=min(.6*hg(mu,.42)+.4*hg(mu,-.15),1.8),R=tB-tA,a0=0.;vec3 ks=sc*vec3(1.,.97,.93)*(1.-.30*smoothstep(.12,.5,key.y));
    for(int i=0;i<STEPS;i++){float u=(float(i)+1.)/float(STEPS),a1=R*(u*u*(.35+.65*u)),t=tA+mix(a0,a1,j),ds=a1-a0;a0=a1;float h=cy+d.y*t;vec2 p=cameraPosition.xz+d.xz*t,L=land(p);if(h-L.x*.72>fgA.z*2.82*(1.+.7*smoothstep(20.,160.,L.x)))continue; /* above the highest fog there can be */ vec2 M=fogMap(p+(textureLod(n3,vec3(p.x-fgB.x,h*3.2-evo*.3,p.y-fgB.y)/2600.,max(log2(max(t,1.)*.0012),0.)).ra-.5)*vec2(1100.)-wdir*h*1.6,L.y);float n=fog(p,h,t,L,M);if(n<.004)continue;
     float k=1.-exp(-n*fgA.y*ds);
     // way of the sunlight through the fog: two looks towards the Sun, and what stands above
     float H_=max(fgA.z*M.y-(h-L.x*.72),0.),w1=min(H_/max(key.y,.06),420.);vec2 e1=p+key.xz*w1*.3,e2=p+key.xz*w1*.85;float ts=.8*gm_;
     if(sc.r>.01&&gm_<.95){float n1=fog(e1,h+key.y*w1*.3,t+1e3,L,M),n2=fog(e2,h+key.y*w1*.85,t+1e3,L,fogMap(e2,L.y));ts=(n1*.55+n2*.45)*w1*fgA.y*.75;}
     float V=1.-.92*shadow_(p,h),up=clamp(H_/max(fgA.z*M.y,1.),0.,1.);
     vec3 c=ks*V*(p0*exp(-ts)*.26+p1*exp(-ts*.24)*.27)+am*(mix(1.04,.80,up*min(M.x,1.)));
     o+=T*k*c;T*=1.-k;if(T<.012){T=0.;break;}}}
   // the far end of thick fog is haze of the same brightness
  }
  // SHAFTS of sunlight below broken cloud
  if(shk.x>.003){float hb=cgeo.x+120.,tB=min(s,17000.);if(d.y>1e-4)tB=min(tB,max(hb-cy,0.)/d.y);if(tB>50.){float a0=0.,A=0.,W=0.;for(int i=0;i<SHAFTS;i++){float u=(float(i)+1.)/float(SHAFTS),a1=tB*u*(.4+.6*u),t=mix(a0,a1,j),ds=a1-a0;a0=a1;float h=cy+d.y*t;if(h<0.)break;float w=exp(-h/900.-t*ext*.55)*ds;W+=w;A+=w*(1.-shadow_(cameraPosition.xz+d.xz*t,h));}
    if(W>0.){float ph=.10+.9*min(.55*hg(mu,.62),2.6);float g=(A-W*shk.y)*ext*shk.x*ph;if(g>0.)o+=T*sc*g;else{g=1./(1.-g*.55);o*=g;T*=g;}}}}
  if(!(o.r+o.g+o.b<1e4)||!(T>=0.)){o=vec3(0.);T=1.;}
  gl_FragColor=vec4(o,T);}`;
const JOIN=`uniform sampler2D now_,hs,dep;uniform mat4 pm;uniform vec2 nf;uniform float mixk;varying vec3 v;varying vec2 q;
 float far(vec2 u){float z=textureLod(dep,u,0.).r*2.-1.;return 2.*nf.x*nf.y/(nf.y+nf.x-z*(nf.y-nf.x));}
 void main(){ivec2 i=ivec2(gl_FragCoord.xy),L=textureSize(now_,0)-1;vec4 n=vec4(0.),lo=vec4(1e4),hi=vec4(-1e4);
  // neighbours at another distance are left out: else the clear air in front of the ship spreads into the sky beside her and draws a bright or dark border round every mast, rail and radar
  float l=far(q),W=0.;for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){ivec2 j=clamp(i+ivec2(x,y),ivec2(0),L);if(x!=0||y!=0){float e=far((vec2(j)+.5)/vec2(L+1));if(min(e,l)<1200.&&abs(e-l)>.35*min(e,l))continue;}
   vec4 c=texelFetch(now_,j,0);float w=x==0&&y==0?.4:.075;lo=min(lo,c);hi=max(hi,c);n+=c*w;W+=w;}n/=W;
  vec4 r=pm*vec4(v*min(l,1800.),1.);vec2 u=r.xy/r.w*.5+.5;vec4 o=n;
  float g=W<.99?.003:.02;if(mixk<1.&&r.w>0.&&all(greaterThan(u,vec2(0.)))&&all(lessThan(u,vec2(1.)))){vec4 h=clamp(textureLod(hs,u,0.),lo-g,hi+g);o=mix(h,n,mixk);}
  if(!(o.r+o.g+o.b+o.a<1e4))o=vec4(0.,0.,0.,1.);gl_FragColor=o;}`;
root.FOG=function({R,U,cam,common}){const V4=()=>({value:new THREE.Vector4()}),V2=()=>({value:new THREE.Vector2()});
 Object.assign(U,{fgA:V4(),fgB:V4()});U.fgA.value.set(0,.001,80,1);
 const rt=()=>new THREE.WebGLRenderTarget(2,2,{type:THREE.HalfFloatType,depthBuffer:false,minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter}),now_=rt();let cur=rt(),old=rt();
 const own={dep:{value:null},nf:V2(),shk:V2(),jt:{value:0},ip:{value:cam.projectionMatrixInverse},cw:{value:cam.matrixWorld},pm:{value:new THREE.Matrix4()},hs:{value:null},now_:{value:null},mixk:{value:1}},tri=new THREE.BufferGeometry();
 tri.setAttribute('position',new THREE.BufferAttribute(new Float32Array([-1,-1,0,3,-1,0,-1,3,0]),3));
 const pass=(name,fs,uni)=>{const m=new THREE.Mesh(tri,new THREE.ShaderMaterial({uniforms:uni,depthTest:false,depthWrite:false,vertexShader:'uniform mat4 ip,cw;varying vec3 v;varying vec2 q;void main(){q=position.xy*.5+.5;vec4 e=ip*vec4(position.xy,1.,1.);v=mat3(cw)*(e.xyz/-e.z);gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:fs})),s=new THREE.Scene();m.frustumCulled=false;s.add(m);s.name=name;s.matrixWorldAutoUpdate=false;PASSES.push(s);return s};
 const march=pass('Fog',`#define STEPS 18\n#define SHAFTS 10\n`+FRAG(common),{...U,...own}),join=pass('Fog, averaging',JOIN,own);
 // the same map as in the shader, for one place, from the same noise picture
 const N=U.ntex.value.image,S=N.width,D=N.data,tex=(x,y,c)=>{x=(x-Math.floor(x))*S-.5;y=(y-Math.floor(y))*S-.5;const i=Math.floor(x),j=Math.floor(y),f=x-i,g=y-j,a=(I,J)=>D[(((J+S)%S)*S+(I+S)%S)*4+c]/255;return(a(i,j)*(1-f)+a(i+1,j)*f)*(1-g)+(a(i,j+1)*(1-f)+a(i+1,j+1)*f)*g},ss=(a,b,x)=>{x=Math.max(0,Math.min(1,(x-a)/(b-a)));return x*x*(3-2*x)};
 const map=(x,z,k)=>{const A=U.fgA.value,B=U.fgB.value;if(A.x<.004)return[0,1];let p=x-B.x,q=z-B.y;const u=tex(p/9100+.27,q/9100+.27,0)-.5,w=tex(p/9100+.27,q/9100+.27,1)-.5;p+=u*1500;q+=w*1500;
  const a=tex((.79*p-.61*q)/14500+B.z,(.61*p+.79*q)/14500+B.z,1),b=tex(p/4700-B.z*1.7,q/4700-B.z*1.7,0),c=tex((.5*p-.866*q)/1650,(.866*p+.5*q)/1650,1),n=a*.45+b*.37+c*.18,X=Math.max(0,Math.min(1,A.x*(1+(.45+.8*k-1)*B.w))),th=.76-.52*X;
  return[Math.min(1.15,(ss(0,.6,X)*(.55+.9*n))*(1-A.w)+ss(th-.02,th+.13,n)*ss(0,.12,X)*A.w),.45+1.1*b]};
 const mv=new THREE.Matrix4(),vp=new THREE.Matrix4(),prev=new THREE.Matrix4(),op=new THREE.Vector3(1e9,0,0);let age=0,n=0;const F={on:false,part:2, // part: the picture is so many times larger than the fog, set by the graphics settings
  reset(){age=0},get texture(){return cur.texture},
  // extinction (1/m) at a height over a place, and how much sunlight arrives there; k: closeness to the shore
  at(x,y,z,k=0){const A=U.fgA.value,[m,t]=map(x,z,k),T=A.z*t*(.35+.75*m),e=m*A.y*Math.max(0,1.25-1.15*ss(.1,1,y/T))*.8;return{ext:e,sun:Math.exp(-Math.min(6,e*Math.max(0,T-y)*.55/Math.max(.12,U.key.value.y)))}},
  // e: what env.js says; shaft: strength of the light shafts
  set(f,o,shaft,mean){const A=U.fgA.value,B=U.fgB.value;A.set(f.share<.004?0:f.share,3.9/(f.vis*1000),f.top,f.patch);B.set(o.x,o.z,(o.t*2.2e-6)%1,f.coast);own.shk.value.set(shaft,mean);F.on=A.x>.004||shaft>.003},
  draw(dep,w,h){if(!F.on){age=0;return null}const W=Math.max(2,Math.floor(w/F.part)),H=Math.max(2,Math.floor(h/F.part));if(now_.width!==W||now_.height!==H){now_.setSize(W,H);cur.setSize(W,H);old.setSize(W,H);age=0}
   const c=cam.position;if(Math.abs(c.x-op.x)+Math.abs(c.y-op.y)+Math.abs(c.z-op.z)>400)age=0;
   mv.copy(cam.matrixWorldInverse).setPosition(0,0,0);vp.multiplyMatrices(cam.projectionMatrix,mv);own.pm.value.copy(prev).multiply(mv.makeTranslation(c.x-op.x,c.y-op.y,c.z-op.z));prev.copy(vp);op.copy(c);
   own.dep.value=dep;own.nf.value.set(cam.near,cam.far);own.jt.value=n*.618034%1;n=(n+1)%4096;R.setRenderTarget(now_);R.render(march,cam);
   const t=old;old=cur;cur=t;own.now_.value=now_.texture;own.hs.value=old.texture;own.mixk.value=Math.max(1/++age,.12);R.setRenderTarget(cur);R.render(join,cam);return cur.texture}};
 return F};
})(window);
