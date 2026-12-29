// THE WATER ITSELF. One description of light under water, shared by the sea surface seen from below, the open water, the seabed, the hull,
// the propellers and the particles, so that everything fades into the same colour.
// SOURCE of the absorption numbers: diffuse attenuation Kd of Jerlov's water types IB (clear ocean), II and III, as tabulated in DTIC memo
// AD1012965 (table 2), read at about 620, 540 and 465 nm for red, green and blue. The game works in display brightness, not in light
// energy, so every number is divided by 2.2. Red is weakened a third less than that, as a camera set for blue water does. APPROXIMATIONS: three colours instead of a spectrum, light scattered once, straight sight lines.
(function(root){
root.WATERCORE=`uniform vec3 w_kd,w_c,w_l0,w_sun,w_dir,w_cam,w_up,w_line;uniform vec4 w_hull,w_box,w_p;uniform vec2 w_side;uniform sampler2D w_map;
 #ifndef W_VERT
 // above 0: this pixel looks through water. A straight waterline crosses the picture while the camera passes the surface.
 float w_wet(){return dot(vec3(gl_FragCoord.xy,1.),w_line);}
 #endif
 float w_phase(float mu){mu=max(mu,0.);float a=mu*mu*mu,b=a*a;b*=b;return .1+.35*a+.55*b*b*mu;}
 // light scattered towards the eye along a sight line that starts z metres deep, runs in direction d and is s long. Closed form: daylight
 // fades with exp(-w_kd * depth) and the sight line with exp(-w_c * length). So it is brighter upwards and darker downwards by itself.
 // Daylight under water comes from above and is mostly scattered onwards, so the water looks brightest upwards and darkest downwards (w_lean).
 float w_lean(float y){return .46+.54*smoothstep(-1.,.12,y)+.3*max(y,0.);}
 vec3 w_ray(vec3 d,float z,float s){if(d.y>0.)s=min(s,z/max(d.y,1e-4));vec3 k=w_c-w_kd*d.y,src=(w_l0*w_lean(d.y)+w_sun*w_phase(dot(d,w_dir)))*exp(-w_kd*z);
  return src*w_c*(1.-exp(-k*s))/k+w_up*max(1.+dot(d.xz,w_side),.08)*exp(-w_kd*max(w_p.y-z,0.))*(1.-.55*d.y)*(1.-exp(-w_c*s));} // w_side: towards the shallows the sand lights the water turquoise, towards the drop-off it turns deep blue
 // What scattering takes out of the sharp picture of the bright surface is not lost: most of it still travels on towards the eye, only blurred. This is
 // the wide glow of the round window overhead and of the Sun, seen through s metres of water. It is why a hull stands out dark against it from far below.
 vec3 w_glow(vec3 d,float s){float mu=max(dot(d,w_dir),0.),a=mu*mu*mu*mu;a*=a;float b=a*a*a*a;
  vec3 g=w_p.w*vec3(.62,.86,.95)*smoothstep(.42,.86,d.y)*vec3(1.,1.06,.92)+(w_sun*vec3(1.,1.15,.9)+.12*w_p.z)*(1.1*b+.38*a)*smoothstep(.0,.3,d.y);return g*max(exp(-w_kd*1.12*s)-exp(-w_c*s),0.);}
 vec3 w_in(vec3 d,float s){return w_ray(d,w_p.x,s);}
 vec3 w_fog(vec3 c,vec3 p){vec3 v=p-w_cam;float s=max(length(v),1e-3);return c*exp(-w_c*s)+w_in(v/s,s);}
 // light falling on a surface that faces n, without the direct sunbeam
 vec3 w_amb(vec3 n,float z){float u=.5+.5*n.y;return exp(-w_kd*z)*(w_l0*mix(.30,.95,u)+w_p.w*vec3(.40,.56,.64)*u*u*1.15)+w_up*exp(-w_kd*max(w_p.y-z,0.))*(1.-n.y)*1.1;}
 // what a surface z metres deep sees in direction d: water, and straight up the bright round window of the sky
 vec3 w_env(vec3 d,float z){vec3 c=w_ray(d,z,400.);float t=smoothstep(.58,.74,d.y);return c+w_p.w*vec3(.62,.86,.95)*t*exp(-(w_c+w_kd)*.5*z/max(d.y,.3))*.6;}
 // CAUSTICS: brightness of the sunlight, 1 on average, that entered the sea at q and has come d metres down. See MEDIUM.map.
 float w_caus(vec2 q,float d,float l){vec2 u=(q-w_box.xy)*w_box.z;float e=max(abs(u.x),abs(u.y));if(e>.5||w_box.w<.01)return 1.;vec3 m=textureLod(w_map,u+.5,max(l+log2(w_box.z*48.),0.)).rgb;
  float v=mix(mix(m.r,m.g,clamp((d-1.5)/3.,0.,1.)),m.b,clamp((d-4.5)/7.5,0.,1.));return 1.+(v-1.)*min(d/1.5,1.)*exp(-d/17.)*w_box.w*(1.-smoothstep(.38,.49,e));}
 vec2 w_entry(vec3 p){return p.xz+w_dir.xz/w_dir.y*max(-p.y,0.);}
 // 1 in the sun, 0 in the shadow of the ship: is the place where the light came in covered by the hull?
 float w_shade(vec2 q,float d){vec2 r=q-w_hull.xy;float a=dot(r,w_hull.zw),b=abs(dot(r,vec2(-w_hull.w,w_hull.z))),w=6.6*(1.-smoothstep(12.,54.,a)*.96),f=.35+d*.05;return 1.-(1.-smoothstep(w-f,w+f,b))*(1.-smoothstep(53.-f,53.+f,abs(a)));}
 // the same for the daylight from the whole sky, which comes in from all sides within about 48 degrees: a wide, soft shade that fills in with depth
 float w_skys(vec2 q,float d){vec2 r=q-w_hull.xy;float a=dot(r,w_hull.zw),b=abs(dot(r,vec2(-w_hull.w,w_hull.z))),w=6.6*(1.-smoothstep(12.,54.,a)*.96),f=.6+d*.5;return 1.-(1.-smoothstep(w-f,w+f,b))*(1.-smoothstep(53.-f,53.+f,abs(a)))*w/(w+d*.42+.1);}
 vec3 w_light(vec3 p){float d=max(-p.y,0.);if(d<=0.)return vec3(1.);float k=.5*w_p.z,c=1.;if(d<60.){vec2 q=w_entry(p);c=w_shade(q,d);if(d<40.)c*=w_caus(q,d,max(log2(distance(p,w_cam)*.09)+.6+d*.05,.6+d*.05));}return exp(-w_kd*d)*((1.-k)*(d<60.?w_skys(p.xz,d):1.)+k*c);}
`;
// AIR IN THE WATER. How much of it hangs at a place: read from the very maps that draw the foam on top (hullwater.js round the ship, wake.js behind it,
// foam.js for whitecaps), so bubbles are under the foam one sees from above and nowhere else. The stronger the stirring, the deeper they reach.
// q: x,z of the place; z: metres below the surface. Returns the amount, about 0 to 1.2. w_air2 adds the uneven clouds.
root.WATERAIR=`uniform sampler2D wnear,bfoam,cnear;uniform vec4 wcen,bfc,capc;uniform vec2 wext,capd,cape;
 float w_air(vec2 q,float z){float o=0.;vec2 a=(q-wcen.xy)*wext.x,b=(q-bfc.xy)*bfc.z,c=(q-capd-capc.xy)*cape.x;
  if(max(abs(a.x),abs(a.y))<.97){vec4 w=textureLod(wnear,a*.5+.5,.6);float g=w.w+.25*w.y,h=.8+4.6*g;o=(w.w*.85+w.y*.22)*exp(-z*z/(h*h));}
  if(bfc.w>.5&&max(abs(b.x),abs(b.y))<.97){vec2 f=min(textureLod(bfoam,b*.5+.5,1.).rg,1.2);float g=f.g*.6+f.r*.3,h=.5+2.5*g;o=max(o,g*exp(-z*z/(h*h)));}
  if(max(abs(c.x),abs(c.y))<.97){vec2 f=textureLod(cnear,c*.5+.5,1.5).rg;float g=f.g*.8+f.r*.35;o+=g*exp(-z/(.35+1.3*f.g));}
  return min(o,1.3);}
`;
root.WATERLIGHT=root.WATERCORE+'uniform sampler2D ftex;uniform float ut;\n';
const V=(x,y,z)=>({value:new THREE.Vector3(x,y,z)}),NAMES=['w_kd','w_c','w_l0','w_sun','w_dir','w_cam','w_up','w_line','w_hull','w_box','w_p','w_side','w_map'];
const T3=[[[.085,.028,.0180],[.098,.0375,.0295],[.12,.0545,.0575]],[.10,.44,.62],[.13,.48,.57],[.22,.42,.35]]; // absorption by type; colour of the scattered light by type
root.MEDIUM={
 init(U){Object.assign(U,{w_kd:V(.088,.031,.0155),w_c:V(.16,.056,.043),w_l0:V(),w_sun:V(),w_dir:V(0,1,0),w_cam:U.cpos,w_up:V(),w_line:V(0,0,-1),w_hull:U.hullp,w_box:{value:new THREE.Vector4(0,0,1/48,0)},w_side:{value:new THREE.Vector2()},w_p:{value:new THREE.Vector4(0,1000,0,1)},w_map:{value:null}})},
 uni(U){const o={ut:U.t,ftex:U.ftex};for(const n of NAMES)o[n]=U[n];return o},
 // three clear states between 0 (clear ocean) and 2 (stirred-up coast)
 water(U,m){const i=Math.min(1,Math.floor(m)),f=m-i,L=(a,b)=>a.map((v,j)=>v+(b[j]-v)*f),k=L(T3[0][i],T3[0][i+1]),c=L(T3[1+i],T3[2+i]),b=.0078*Math.pow(21.7,m/2);U.w_kd.value.set(...k);{const e=1-m/2;U.w_c.value.set(k[0]+b*(1-.4*e),k[1]+b,k[2]+b*(1.03+.6*e))} // clear water itself scatters blue most; stirred-up sand scatters all colours alike
  return c},
 // CAUSTICS, calculated: a grid of sunbeams enters the sea, each is bent by the slope of the small waves drawn in ocean.js, and lands on
 // three levels (1.5, 4.5 and 12 m down). Where beams crowd together it is bright. Only waves up to about 14 m long take part.
 map({R,U}){const S=48,N=300,g=new THREE.InstancedBufferGeometry(),p=new Float32Array(N*N*3),ix=new Uint32Array((N-1)*(N-1)*6);let n=0;for(let j=0;j<N;j++)for(let i=0;i<N;i++){p[(j*N+i)*3]=i/(N-1)-.5;p[(j*N+i)*3+1]=j/(N-1)-.5}
  for(let j=0;j<N-1;j++)for(let i=0;i<N-1;i++){const k=j*N+i;ix.set([k,k+1,k+N,k+1,k+N+1,k+N],n);n+=6}g.setAttribute('position',new THREE.BufferAttribute(p,3));g.setIndex(new THREE.BufferAttribute(ix,1));g.instanceCount=3;
  const rt=new THREE.WebGLRenderTarget(1024,1024,{type:THREE.HalfFloatType,depthBuffer:false,generateMipmaps:true,minFilter:THREE.LinearMipmapLinearFilter,magFilter:THREE.LinearFilter}),u={ftex:U.ftex,key:U.key,cha:U.cha,chw:U.chw,rip:U.rip,wind:U.wind,sea:U.sea,cen:{value:new THREE.Vector2()},S:{value:S}};
  const m=new THREE.Mesh(g,new THREE.ShaderMaterial({uniforms:u,depthTest:false,depthWrite:false,transparent:true,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneFactor,blendEquation:THREE.AddEquation,side:THREE.DoubleSide,
   vertexShader:`uniform sampler2D ftex;uniform vec3 key;uniform vec4 cha;uniform vec2 chw,rip,cen;uniform float wind,sea,S;varying vec2 e;flat varying vec3 ch;
    vec2 cw(vec2 q,float s,vec2 a){vec2 r=vec2(dot(q,a),dot(q,vec2(-a.y,a.x))),v=textureLod(ftex,r/s,max(log2(S*${(1.2/N*512).toFixed(4)}/s)-.6,0.)).ba-.5;return v.x*a+v.y*vec2(-a.y,a.x);}
    void main(){float D=gl_InstanceID==0?1.5:gl_InstanceID==1?4.5:12.;ch=gl_InstanceID==0?vec3(1.,0.,0.):gl_InstanceID==1?vec3(0.,1.,0.):vec3(0.,0.,1.);e=position.xy*S*1.2;vec2 p=cen+e,ca=cha.xy,cb=cha.zw;
     vec2 g=((cw(p-rip,61.,ca)*chw.x+cw(p-rip*.85,37.,cb)*chw.y)*.62+cw(p-rip*.55+17.,13.7,ca)*chw.x*.62+cw(p-rip*.45,5.3,cb)*chw.y*.55+cw(p-rip*.35,1.9,ca)*.3)*min(.22+.052*wind+.1*min(sea,3.),1.5)*.95;
     vec3 k=normalize(vec3(key.x,max(key.y,.2),key.z)),a=refract(-k,normalize(vec3(-g.x,1.,-g.y)),.75),b=refract(-k,vec3(0.,1.,0.),.75);
     vec2 q=e+(a.xz/-a.y-b.xz/-b.y)*D;gl_Position=vec4(q/S*2.,0.,1.);}`,
   fragmentShader:`uniform float S;varying vec2 e;flat varying vec3 ch;void main(){vec2 a=dFdx(e),b=dFdy(e);gl_FragColor=vec4(ch*min(abs(a.x*b.y-a.y*b.x)*1048576./(S*S),4.2),1.);}`}));
  m.frustumCulled=false;const sc=new THREE.Scene();sc.add(m);PASSES.push(sc);const cam=new THREE.Camera();U.w_map.value=rt.texture;let k=0;
  // x, z: middle of the area; every: draw only each n-th time
  return{rt,update(x,z,on,size=S){const b=U.w_box.value;b.w=on;if(on<.01){k=0;return}if(k++%2)return;const c=u.cen.value.set(x,z);u.S.value=size;b.set(c.x,c.y,1/size,on);const old=R.getRenderTarget(),cc=R.getClearColor(new THREE.Color()).clone(),ca=R.getClearAlpha();R.setRenderTarget(rt);R.setClearColor(0,1);R.clear();const ac=R.autoClear;R.autoClear=false;R.render(sc,cam);R.autoClear=ac;R.setClearColor(cc,ca);R.setRenderTarget(old)}}},
 // SAND, calculated once: a repeating 8 m square. RG slope, B grain and shell fragments, A height of the ripples
 sand(R){const tri=new THREE.BufferGeometry();tri.setAttribute('position',new THREE.BufferAttribute(new Float32Array([-1,-1,0,3,-1,0,-1,3,0]),3));
  const t=new THREE.WebGLRenderTarget(1024,1024,{depthBuffer:false,generateMipmaps:true,minFilter:THREE.LinearMipmapLinearFilter,magFilter:THREE.LinearFilter});t.texture.wrapS=t.texture.wrapT=THREE.RepeatWrapping;t.texture.anisotropy=Math.min(8,R.capabilities.getMaxAnisotropy());
  const m=new THREE.Mesh(tri,new THREE.ShaderMaterial({depthTest:false,depthWrite:false,vertexShader:'varying vec2 q;void main(){q=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:`varying vec2 q;
   float h1(vec2 p,float n){p=mod(p,n);vec3 a=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973)+n*.0137);a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}
   float vn(vec2 u,float n){vec2 p=u*n,i=floor(p),f=p-i;f=f*f*f*(f*(f*6.-15.)+10.);return mix(mix(h1(i,n),h1(i+vec2(1,0),n),f.x),mix(h1(i+vec2(0,1),n),h1(i+1.,n),f.x),f.y);}
   float fb(vec2 u,float n){return vn(u,n)*.55+vn(u+.13,n*2.)*.3+vn(u+.37,n*4.)*.15;}
   // ripples: long crests that bend, split and end; a broad trough, a rounded steeper crest
   float rp(vec2 u,float n,float w,float s){float a=(u.y*n+(fb(u+s,3.)-.5)*w+(fb(u.yx+s,9.)-.5)*w*.28)*6.2831853,c=.5+.5*sin(a+.45*sin(a));return pow(c,1.25);}
   float hgt(vec2 u){float m=smoothstep(.36,.62,fb(u+.61,4.)),a=rp(u,24.,1.15,.0),b=rp(u,31.,1.6,.29);return mix(a,b,m)*(.62+.5*vn(u+.8,6.))+.10*fb(u,22.)+.035*vn(u,190.);}
   void main(){float e=1./1024.,a=hgt(q),x=hgt(q+vec2(e,0.)),y=hgt(q+vec2(0.,e));vec2 g=vec2(x-a,y-a)*4.;float s=h1(floor(q*512.),512.),r=h1(floor(q*256.)+7.,256.);
    gl_FragColor=vec4(clamp(g,-1.,1.)*.5+.5,clamp(.32+.36*vn(q,300.)+.2*vn(q,120.)+.14*(s-.5)+(r>.985?.3:0.)-(r<.012?.3:0.),0.,1.),clamp(a,0.,1.));}`})),s=new THREE.Scene();m.frustumCulled=false;s.add(m);const old=R.getRenderTarget();R.setRenderTarget(t);R.render(s,new THREE.Camera());R.setRenderTarget(old);m.material.dispose();return t.texture}};
})(window);
