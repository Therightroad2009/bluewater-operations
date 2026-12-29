// Under water: chooses the state of the water, draws the open water and the drifting particles, and calculates the sunbeams and the
// propeller wash as volumes. The shared formulas are in medium.js.
window.UNDER=function(o){const{scene,cam,U,R,height}=o,cl=(v,l=0,h=1)=>Math.max(l,Math.min(h,v)),ss=(a,b,x)=>{x=cl((x-a)/(b-a));return x*x*(3-2*x)},core=WATERCORE,caus=MEDIUM.map({R,U});
 const dome=new THREE.Mesh(new THREE.SphereGeometry(800,32,24),new THREE.ShaderMaterial({uniforms:U,side:THREE.BackSide,depthWrite:false,fog:false,
  vertexShader:'varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:core+'varying vec3 v;void main(){vec3 d=normalize(v);if(w_wet()<=0.&&d.y>-.004)discard;gl_FragColor=vec4(w_in(d,2000.),1.);}'}));
 dome.renderOrder=-.9;dome.frustumCulled=false;dome.visible=false;scene.add(dome);

 // PARTICLES: mineral dust and fine sediment, no living things. Two groups in boxes that repeat around the camera: many tiny specks, and a
 // few larger flakes close by. Each has its own size, speed and path; all ride the same current and the back and forth of the waves.
 const pu={...U,off:{value:new THREE.Vector3()},px:{value:1},amt:{value:.5},orb:{value:new THREE.Vector3()},cur:{value:new THREE.Vector3()},silt:{value:0},vel:{value:new THREE.Vector3()},asp:{value:1},ntex_:U.ntex};
 const group=(N,B,big)=>{const g=new THREE.BufferGeometry(),p=new Float32Array(N*3),h=new Float32Array(N*4);for(let i=0;i<p.length;i++)p[i]=Math.random();for(let i=0;i<h.length;i++)h[i]=Math.random();g.setAttribute('position',new THREE.BufferAttribute(p,3));g.setAttribute('h',new THREE.BufferAttribute(h,4));const b=B.toFixed(1),hb=(B/2).toFixed(2);
  const m=new THREE.Points(g,new THREE.ShaderMaterial({uniforms:pu,transparent:true,depthWrite:false,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneMinusSrcAlphaFactor,
   vertexShader:'#define W_VERT\n'+core+WATERAIR+`attribute vec4 h;uniform vec3 off,orb,cur,vel;uniform float px,t,amt,silt,asp;varying vec4 c,g_;varying vec2 k;
   void main(){k=h.xy;g_=vec4(1.,0.,0.,1.);float w=.25+h.z*.9;vec3 s=position*${b}+cur*(.75+.5*h.w)+vec3(sin(t*w*.31+h.x*40.)+.5*sin(t*w*.83+h.y*31.),(h.w-.62)*t*.03+.7*sin(t*w*.27+h.z*50.),cos(t*w*.29+h.y*45.)+.5*cos(t*w*.71+h.x*37.))*${big?'.22':'.3'}+orb*(.85+.3*h.x),r=mod(s+off,${b})-${hb};
    {float g=w_air(w_cam.xz+r.xz,max(-w_cam.y-r.y,0.));if(g>.03)r+=g*.35*vec3(sin(t*(2.+3.*h.x)+h.y*50.),sin(t*(2.3+3.*h.z)+h.x*50.),cos(t*(1.8+3.*h.y)+h.z*50.));} // stirred up in the wake and beside the hull
    vec3 p=w_cam+r;float d=length(r),z=max(-p.y,0.);if(h.w>amt+silt*exp(-max(p.y+w_p.y,0.)*.45)||p.y>-.08){gl_Position=vec4(2.,2.,2.,1.);return;}
    float mm=${big==2?'mix(5.,11.,h.y)':big?'mix(1.2,4.2,pow(h.y,4.))':'mix(1.,3.,pow(h.y,4.))'},sz=mm*px*.0046/d,f=min(sz/1.4,1.);sz=clamp(sz,1.2,${big==2?'46.':big?'13.':'5.'}*max(px/800.,.6));
    vec2 q=w_entry(p);float sun=w_caus(q,z,3.)*w_shade(q,z);vec3 v=r/d;
    // lit by the water around it and by sunbeams, much more when looking towards the light
    vec3 l=(w_l0*1.15+w_up)*exp(-w_kd*z)+w_sun*exp(-w_kd*z)*sun*sun*(.25+1.7*w_phase(dot(v,w_dir)));
    float a=f*f*smoothstep(.25,.9,d)*(1.-smoothstep(${(B*.3).toFixed(1)},${hb},d))*${big==2?'.10*(.3+.7*h.x)':big?'.42*(.2+.8*h.x)':'1.3*(.2+.8*h.x*h.x)'};
    c=vec4(l*(.9+.25*h.y)*1.9*a*exp(-w_c*d),a*.6);gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
    // an eye or a camera sees a passing speck as a short stroke, not as a point: length of its path in 1/250 s
    vec4 e_=projectionMatrix*viewMatrix*vec4(p-vel*.0022,1.);vec2 m_=(e_.xy/max(e_.w,.05)-gl_Position.xy/gl_Position.w)*vec2(asp,1.)*.52*px;float L_=min(length(m_),4.5*max(px/800.,.6));if(L_<.4||e_.w<.1)L_=0.;gl_PointSize=sz+L_;g_=vec4(L_>0.?normalize(m_):vec2(1.,0.),L_*.5,sz*.5);c*=sz/(sz+1.1*L_);}`,
   fragmentShader:core+`varying vec4 c,g_;varying vec2 k;void main(){if(w_wet()<=0.)discard;vec2 p=(gl_PointCoord*2.-1.)*vec2(1.,-1.)*(g_.z+g_.w);{float u=dot(p,g_.xy);p-=g_.xy*clamp(u,-g_.z,g_.z);p/=g_.w;}${big?'float a=k.x*6.28,s=sin(a),o=cos(a);p=mat2(o,s,-s,o)*p;p.y*=1.+'+(big==2?'.2':'1.1')+'*k.y;float r=length(p)'+(big==2?';':'*(1.+.22*sin(atan(p.y,p.x)*3.+k.y*30.));'):'float r=length(p);'}gl_FragColor=c*(1.-smoothstep(${big==2?'.0':big?'.05':'.1'},1.,r));}`}));
  m.frustumCulled=false;m.renderOrder=3;m.visible=false;scene.add(m);return{m,B}};
 const dust=[group(36000,12,false),group(7000,11,true),group(260,3.2,2)];

 // SINGLE BUBBLES near the eye. They exist only where w_air says there is air in the water, rise at the speed of their size, wobble, and go when they reach the
 // surface. Larger than life by about two, because true 1 to 3 mm bubbles would be smaller than a pixel beyond a few metres.
 const BUBF=core+`varying vec4 c;varying vec3 e;void main(){if(w_wet()<=0.)discard;vec2 p=gl_PointCoord*2.-1.;p.y*=1.+.35*e.x*e.z;float r=length(p);if(r>1.)discard;
    float rim=smoothstep(.45,.88,r)*(1.-smoothstep(.88,1.,r)),sp=1.-smoothstep(.0,.36,length(p-vec2(-.2+.4*e.y,-.42))),b=mix((1.-r*r)*.8,rim*(.5-.3*p.y)+(1.-r*r)*.32+sp*.9+.12,e.z),al=mix((1.-r*r)*.7,.18+rim*.5+sp*.5,e.z)*c.a;gl_FragColor=vec4(c.rgb*b*c.a*1.5,al);}`;
 const NB=80000,bub=(()=>{const g=new THREE.BufferGeometry(),p=new Float32Array(NB*3),h=new Float32Array(NB*4);for(let i=0;i<p.length;i++)p[i]=Math.random();for(let i=0;i<h.length;i++)h[i]=Math.random();g.setAttribute('position',new THREE.BufferAttribute(p,3));g.setAttribute('h',new THREE.BufferAttribute(h,4));
  const m=new THREE.Points(g,new THREE.ShaderMaterial({uniforms:pu,transparent:true,depthWrite:false,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneMinusSrcAlphaFactor,
   vertexShader:'#define W_VERT\n'+core+WATERAIR+`attribute vec4 h;uniform vec3 orb;uniform float px,t;varying vec4 c;varying vec3 e;
   void main(){gl_Position=vec4(2.,2.,2.,1.);gl_PointSize=1.;c=vec4(0.);e=vec3(0.);float mm=mix(1.7,6.,pow(h.x,6.)),z=6.5*(1.-fract(position.y+t*(.13+.03*mm)/6.5));
    // each bubble stays with its piece of water and climbs through it
    vec2 q=mod(position.xz*46.+vec2(sin(t*2.1+h.y*40.),cos(t*1.8+h.z*40.))*.05*(1.-.5*h.x)-w_cam.xz,46.)-23.;vec3 p=vec3(w_cam.x+q.x,-z+orb.y*.6,w_cam.z+q.y);float d=length(p-w_cam);if(d<.35||d>23.)return;
    float a=w_air(p.xz,z),cl_=textureLod(ntex_,p.xz/5.3+vec2(z*.04,h.y*.03),1.).r;if(h.w>a*smoothstep(.36,.62,cl_)*2.2)return;
    float sz=mm*px*.0011*2./d,f=sqrt(min(sz/1.5,1.));gl_PointSize=clamp(sz,1.5,14.*max(px/800.,.6));vec3 v=(p-w_cam)/d;
    c=vec4((w_l0*1.3+vec3(.52,.55,.54)*w_p.w+w_sun*(.4+w_phase(dot(v,w_dir))))*exp(-w_kd*z)*exp(-w_c*d),f*(1.-smoothstep(14.,23.,d))*smoothstep(.35,.9,d));e=vec3(h.yz,smoothstep(4.,10.,sz));
    gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`.replace('uniform vec3 orb;','uniform vec3 orb;uniform sampler2D ntex_;'),
   // a silvery ball: bright rim, dark middle, a spot of light above; small ones are just specks
   fragmentShader:BUBF}));
  m.frustumCulled=false;m.renderOrder=3;m.visible=false;scene.add(m);return m})();
 // BUBBLES IN THE PROPELLER RACE. They fill the same two tubes as the wash volume below, move with the same water, and are as many as the propellers have stirred in
 // at that place. So the trails begin at the blades, bend with rudder and turn, thin out with age, and end when the shafts stop.
 const wash_=o.wash(),rac=(()=>{const N=120000,g=new THREE.BufferGeometry(),p=new Float32Array(N*3),h=new Float32Array(N*4);for(let i=0;i<p.length;i++)p[i]=Math.random();for(let i=0;i<h.length;i++)h[i]=Math.random();g.setAttribute('position',new THREE.BufferAttribute(p,3));g.setAttribute('h',new THREE.BufferAttribute(h,4));
  const m=new THREE.Points(g,new THREE.ShaderMaterial({uniforms:{...pu,...wash_,wi:{value:new THREE.Matrix4()}},transparent:true,depthWrite:false,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneMinusSrcAlphaFactor,
   vertexShader:'#define W_VERT\n'+core+`attribute vec4 h;uniform sampler2D ntex_;uniform mat4 wi;uniform float ws[64],px,t;uniform vec4 wq;uniform vec3 wv;varying vec4 c;varying vec3 e;
   float str(int k,float x){float u=(x+98.)/2.2-.5;int i=int(floor(u));if(i<0||i>30)return 0.;return mix(ws[k*32+i],ws[k*32+i+1],fract(u));}
   void main(){gl_Position=vec4(2.,2.,2.,1.);gl_PointSize=1.;c=vec4(0.);e=vec3(0.);int k=h.w<.5?0:1;float sg=k==0?1.:-1.,x=-26.57-mod(position.x*71.4286+wq.x,71.4286),s=str(k,x);if(s<.01)return;
    float a=abs(x+45.95),b=max(-48.-x,0.),w=1.5+.085*a,rr=w*.72*sqrt(-log(1.-.97*position.y)),an=position.z*6.2832+sg*(a*.55-t*1.1)*exp(-a*.06);
    vec2 q=vec2(-3.2-.05*a*exp(-a*.035),sg*(3.04+.02*a)+wv.x*a*a+wv.y*b*exp(-b*.05))+rr*vec2(cos(an),sin(an))+.12*vec2(sin(t*3.+h.y*40.),cos(t*2.6+h.z*40.));q.x+=a*.035*h.x;
    float xx=x+wq.x,n=textureLod(ntex_,vec2(xx*.045,q.x*.12+sg*.3),1.).r*.45+textureLod(ntex_,vec2(xx*.19+q.y*.07,q.x*.31-q.y*.23),1.).g*.55;
    if(fract(h.w*2.)>min(s*1.5,1.2)*smoothstep(.36,.62,n)*(.25+.75*smoothstep(0.,3.,a))/(1.+a*.03))return;
    vec3 p=(wi*vec4(x,q.x,q.y,1.)).xyz;float z=-p.y,d=distance(p,w_cam);if(z<.05||d<.35||d>75.)return;
    float mm=mix(2.2,7.,pow(h.x,5.)),sz=mm*px*.0022/d,f=sqrt(min(sz/1.5,1.));gl_PointSize=clamp(sz,1.6,12.*max(px/800.,.6));vec3 v=(p-w_cam)/d;
    c=vec4((w_l0*1.3+vec3(.56,.58,.56)*w_p.w+w_sun*(.45+w_phase(dot(v,w_dir)))*w_shade(w_entry(p),z))*exp(-w_kd*z)*exp(-w_c*d),f*smoothstep(.35,.9,d)*(1.-smoothstep(45.,75.,d)));e=vec3(h.yz,smoothstep(4.,10.,sz));
    gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,fragmentShader:BUBF}));m.frustumCulled=false;m.renderOrder=3;m.visible=false;scene.add(m);return m})();

 // BUBBLES ALONG THE HULL. The bow wave beats air into the water; it is swept aft along both sides in a sheet that starts thin at the surface and grows
 // wider and deeper towards the stern. Amount after the speed of the ship; the patches stay with the water while the ship runs past them.
 const sid=(()=>{const N=70000,g=new THREE.BufferGeometry(),p=new Float32Array(N*3),h=new Float32Array(N*4);for(let i=0;i<p.length;i++)p[i]=Math.random();for(let i=0;i<h.length;i++)h[i]=Math.random();g.setAttribute('position',new THREE.BufferAttribute(p,3));g.setAttribute('h',new THREE.BufferAttribute(h,4));
  const m=new THREE.Points(g,new THREE.ShaderMaterial({uniforms:{...pu,run:{value:new THREE.Vector2()}},transparent:true,depthWrite:false,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneMinusSrcAlphaFactor,
   vertexShader:'#define W_VERT\n'+core+`attribute vec4 h;uniform sampler2D ntex_;uniform vec3 orb;uniform vec2 run;uniform float px,t;varying vec4 c;varying vec3 e;
   void main(){gl_Position=vec4(2.,2.,2.,1.);gl_PointSize=1.;c=vec4(0.);e=vec3(0.);float sg=h.w<.5?-1.:1.,x=52.-mod(position.x*100.+run.x,100.),a=52.-x,xx=x+run.x;
    float z=.05+pow(position.y,1.6)*(.7+.05*a),wd=.25+.022*a,hw=6.6*(1.-smoothstep(12.,54.,abs(x))*.96)*(1.-.035*z*smoothstep(5.,50.,x)),y=hw+.05+wd*position.z*position.z*1.6;
    float n=textureLod(ntex_,vec2(xx/37.,sg*.31+z*.03),1.).r*.5+textureLod(ntex_,vec2(xx/9.3+z*.1,sg*.2-y*.05+z*.13),1.).g*.35+textureLod(ntex_,vec2(xx/2.7+z*.3,y*.21-z*.35),1.).r*.15;
    if(fract(h.w*2.)>run.y*smoothstep(.40,.66,n)*smoothstep(2.,11.,a)*(1.-.5*smoothstep(20.,100.,a))*1.2)return;
    vec2 f=w_hull.zw,s=vec2(-f.y,f.x)*sg;vec3 p=vec3(w_hull.x+f.x*x+s.x*y,-.2-z,w_hull.y+f.y*x+s.y*y);p+=.05*vec3(sin(t*3.+h.y*40.),cos(t*2.3+h.x*40.),cos(t*2.7+h.z*40.));float d=distance(p,w_cam);if(d<.35||d>75.)return;
    float mm=mix(2.,6.5,pow(h.x,5.)),sz=mm*px*.0022/d,q=sqrt(min(sz/1.5,1.));gl_PointSize=clamp(sz,1.6,12.*max(px/800.,.6));vec3 v=(p-w_cam)/d;
    c=vec4((w_l0*1.3+vec3(.56,.58,.56)*w_p.w+w_sun*(.45+w_phase(dot(v,w_dir)))*w_shade(w_entry(p),z))*exp(-w_kd*z)*exp(-w_c*d),q*smoothstep(.35,.9,d)*(1.-smoothstep(45.,75.,d)));e=vec3(h.yz,smoothstep(4.,10.,sz));
    gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,fragmentShader:BUBF}));m.frustumCulled=false;m.renderOrder=3;m.visible=false;scene.add(m);return m})();const run_={x:0,z:0,d:0};

 // SUNBEAMS AND PROPELLER WASH, at half size. A sight line is followed through the water; at each step the caustic map tells how much sunlight
 // arrives there. Only the difference from the average is added, so beams never brighten the picture as a whole, and shadows appear too.
 const vu={...U,dep:{value:null},ip:{value:cam.projectionMatrixInverse},cw:{value:cam.matrixWorld},nf:{value:new THREE.Vector2()},full:{value:new THREE.Vector2()},...o.wash(),beam:{value:1}};
 const rt=new THREE.WebGLRenderTarget(2,2,{type:THREE.HalfFloatType,depthBuffer:false,minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter}),vs=new THREE.Scene(),tri=new THREE.BufferGeometry();tri.setAttribute('position',new THREE.BufferAttribute(new Float32Array([-1,-1,0,3,-1,0,-1,3,0]),3));
 const vm=new THREE.Mesh(tri,new THREE.ShaderMaterial({uniforms:vu,depthTest:false,depthWrite:false,vertexShader:'uniform mat4 ip,cw;varying vec3 v,f;varying vec2 q;void main(){q=position.xy*.5+.5;vec4 e=ip*vec4(position.xy,1.,1.);v=mat3(cw)*(e.xyz/-e.z*1.);gl_Position=vec4(position.xy,0.,1.);}',
  fragmentShader:core+WATERAIR+`uniform sampler2D dep,ntex;uniform vec2 nf,full;uniform mat4 wm;uniform float ws[64],t;uniform vec4 wq;uniform vec3 wv;uniform float beam;varying vec3 v;varying vec2 q;
  // strength of the wash of propeller k at x metres forward of midships
  float str(int k,float x){float u=(x+98.)/2.2-.5;int i=int(floor(u));if(i<0||i>30)return 0.;return mix(ws[k*32+i],ws[k*32+i+1],fract(u));}
  // density of small bubbles and stirred water in the race. p in ship axes
  float race(vec3 p){float o=0.;for(int k=0;k<2;k++){float s=str(k,p.x);if(s<.004)continue;float sg=k==0?1.:-1.,a=abs(p.x+45.95),b=max(-48.-p.x,0.);
    vec2 c=vec2(-3.2-.05*a*exp(-a*.035),sg*(3.04+.02*a)+wv.x*a*a+wv.y*b*exp(-b*.05)),r=p.yz-c;float w=1.5+.085*a,e=length(r)/w;if(e>1.7)continue;
    // twist of the race, then two sizes of eddies carried along with it
    float an=sg*(a*.55-t*1.1)*exp(-a*.06),si=sin(an),co=cos(an);r=mat2(co,si,-si,co)*r;float x=p.x+wq.x;
    float n=textureLod(ntex,vec2(x*.045,r.x*.12+sg*.3),1.).r*.5+textureLod(ntex,vec2(x*.05+.4,r.y*.13+r.x*.03),1.).g*.5,m=textureLod(ntex,vec2(x*.17+r.x*.05,r.y*.36-r.x*.31),1.).r;
    float core_=mix(smoothstep(.25,.8,e),1.,smoothstep(0.,14.,a)*.8),fi=textureLod(ntex,vec2(x*.41-r.y*.13,r.y*.9+r.x*.7),1.).g;n=n*.48+m*.28+fi*.24; // the smallest curls, about half a metre
    o+=s*exp(-e*e*1.7)*smoothstep(.38+.1*e,.78+.06*e,n)*(.35+1.1*n)*(.45+.55*core_)*2.7/(1.+a*.045);}return o;}
  // light that has bounced between many bubbles has lost its colour: aerated water is white, and only the clear water in front of it tints it again
  vec3 white(vec3 c){return mix(c,vec3(1.,1.02,1.)*dot(c,vec3(.25,.45,.3)),.85)*1.3;}
  // CLOUDS OF BUBBLES under the wake, round the hull and under breaking waves. p in the world. Two sizes of slowly rolling billows, torn at the edges
  float cloud(vec3 p,float s){float z=-p.y,a=w_air(p.xz,max(z,0.));if(a<.012)return 0.;vec2 r=p.xz-capd*.6;
   float n=textureLod(ntex,r/31.+vec2(z*.021+t*.002,-z*.013),1.).r*.5+textureLod(ntex,r.yx/9.7+vec2(z*.05,t*.011+z*.043),1.).g*.32+textureLod(ntex,r/3.3+vec2(-z*.11,z*.13-t*.02),1.5).r*.18;
   // lumps and wisps down to half a metre; the thin outer parts are the most broken
   n+=(textureLod(ntex,r/1.7+vec2(z*.19,t*.03-z*.15),1.).g-.5)*.16;if(s<16.)n+=(textureLod(ntex,r/.57+vec2(z*.6,z*.47-t*.05),1.5).r-.5)*.22*(1.-s/16.);a*=1.15;return a*smoothstep(.56-.15*min(a,1.),.84-.12*min(a,1.),n)*(.45+1.1*n);}
  void main(){gl_FragColor=vec4(0.,0.,0.,1.);if(dot(vec3(q*full,1.),w_line)<=0.)return;float z=textureLod(dep,q,0.).r*2.-1.,l=2.*nf.x*nf.y/(nf.y+nf.x-z*(nf.y-nf.x));float m=length(v);vec3 d=v/m;float s=l*m;if(d.y>0.)s=min(s,(w_p.x+.4)/d.y);
   float j=fract(52.9829189*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715))));
   vec3 o=vec3(0.),sk_=vec3(0.);
   if(w_p.w>.002){float S=min(s,46.),mu=dot(d,w_dir),ph=w_phase(mu)+.16;const int N=20;float a0=0.;for(int i=0;i<N;i++){float u=(float(i)+1.)/float(N),a1=S*u*(.35+.65*u),a=mix(a0,a1,j),ds=a1-a0;a0=a1;vec3 p=w_cam+d*a;float dz=max(-p.y,0.);vec2 e=w_entry(p);
     // pencil-thin light spreads as it goes down: take a softer level of the map with depth and distance
     float I=w_caus(e,min(dz+1.6,9.),2.4+min(dz*.045,1.6)+a*.03);I=(I-1.)*exp(-dz/26.)*1.5;I=I>0.?I*(1.+I*.6):I;float sh=w_shade(e,dz);vec3 at_=exp(-w_kd*dz-w_c*a)*w_c*ds;o+=at_*((1.+I)*sh-1.);sk_+=at_*(w_skys(p.xz,dz)-1.);}o=o*w_sun*ph*beam+sk_*w_l0*w_lean(d.y);}
   float T=1.;vec3 Lr=vec3(0.);
   if(wq.w>.004){vec3 O=(wm*vec4(w_cam,1.)).xyz,D=mat3(wm)*d,b0=(vec3(-97.,-10.,-9.5)-O)/D,b1=(vec3(-27.,-.1,9.5)-O)/D,n0=min(b0,b1),n1=max(b0,b1);float ta=max(max(n0.x,max(n0.y,n0.z)),0.),tb=min(min(n1.x,min(n1.y,n1.z)),s);tb=min(tb,ta+60.);
    if(tb>ta){const int M=22;float ds=(tb-ta)/float(M);vec3 L=vec3(0.);for(int i=0;i<M;i++){float a=ta+(float(i)+j)*ds;vec3 p=O+D*a;float n=race(p);if(n<.002)continue;float dz=max(-(w_cam.y+d.y*a),0.),k=1.-exp(-n*ds*.5);
      vec3 li=(w_l0*1.5+vec3(.12,.15,.15)*w_p.w+w_up)*exp(-w_kd*dz)+w_sun*exp(-w_kd*dz)*(.35+.6*w_phase(dot(d,w_dir)));li=white(li);L+=T*k*(li*exp(-w_c*a)+w_in(d,a));T*=1.-k;if(T<.03)break;}Lr=L;}}
   // the clouds of bubbles hang in the upper 7 m: only that part of the sight line is followed, in steps that grow with distance
   {float y0=w_cam.y,ta=0.,tb=min(s,95.);if(d.y<-1e-3){tb=min(tb,(-7.-y0)/d.y);}else if(y0<-7.)ta=d.y>1e-3?(-7.-y0)/d.y:1e4;if(d.y<-1e-3&&y0<-7.)tb=-1.;ta=max(ta,.3);
    if(tb>ta){const int M=16;vec3 L=vec3(0.);float T1=1.,a0=ta;for(int i=0;i<M;i++){float u=(float(i)+1.)/float(M),a1=ta+(tb-ta)*u*(.3+.7*u),ds=a1-a0,a=mix(a0,a1,j);a0=a1;vec3 p=w_cam+d*a;float n=cloud(p,a);if(n<.004)continue;float dz=max(-p.y,0.),k=1.-exp(-n*ds*.2);
      vec3 li=(w_l0*1.25+vec3(.11,.16,.19)*w_p.w+w_up)*exp(-w_kd*dz)*w_skys(p.xz,dz)+w_sun*exp(-w_kd*dz)*(.32+.5*w_phase(dot(d,w_dir)))*w_shade(w_entry(p),dz);li=white(li);L+=T1*k*(li*exp(-w_c*a)+w_in(d,a));T1*=1.-k;if(T1<.04)break;}
     // race and clouds share the same water: mixed, not one in front of the other
     float A=1.-T*T1,w=max(2.-T-T1,1e-4);Lr=(Lr+L)*A/w;T*=T1;}}
   o=o*T+Lr;
   gl_FragColor=vec4(o,T);}`}));vm.frustumCulled=false;vs.add(vm);PASSES.push(vs);

 const pc=new THREE.Vector3(1e9,0,0),vl=new THREE.Vector3(),HT={x:0,z:0,s:48,on:false};const S={wet:0,all:false,any:false,mud:.2,depth:0,rt,caus};let side=null,mud=null,bedS=null,orb=new THREE.Vector3(),cur=new THREE.Vector3();const X=new THREE.Vector3(),Y=new THREE.Vector3(),Z=new THREE.Vector3(),LENS=.5;
 S.LENS=LENS;
 // PASSING THROUGH THE SURFACE, by the speed of the passage. fast() runs from 0 (0.4 m/s and less) to 1 (25 m/s and more; the free camera starts at 20 m/s, 3 m/s in slow mode).
 // Slow: weak and gradual, about two seconds. Fast: strong, over in about half a second.
 // CR: x how much water runs over the glass, y seconds since the passage, z above 0 going down, below 0 coming up, its size how quickly the effect passes; w how torn the waterline is, as part of the picture height. All of it follows from how fast the eye and the water really pass each other.
 const CR=S.cross=new THREE.Vector4(0,9,1,.02);let dep0=null,vd=0,sideOf=0;S.passed=0;
 // CB, the two effects that fade slowly: x the swirl of the picture, y the blur, z how far the folds have slid over the glass. The passage sets a peak (kS, kB); from there each
 // follows a curve that starts and ends flat, over tS and tB seconds, so neither can be seen to stop. A new passage in the meantime carries on from where they are.
 const CB=S.film=new THREE.Vector3();let kS=0,kB=0,tS=3,tB=1;const fade=(t,T)=>{const q=cl(1-t/T);return q*q*(3-2*q)};
 const fast=v=>{const q=cl(Math.log(Math.max(Math.abs(v),.01)/.4)/4.135);return q*q*(3-2*q)};
 const cross=(dt,dep,c)=>{S.passed=0;if(!(dt>0))return;const v=dep0===null?0:(dep-dep0)/dt;dep0=dep;if(Math.abs(v*dt)>5){sideOf=Math.sign(dep);CR.x=0;CB.x=CB.y=0;kS=kB=0;vd=0;return} // a jump to another place is not a passage
  vd+=(v-vd)*(1-Math.exp(-dt/.08));CR.y+=dt;CR.x*=Math.exp(-dt*Math.abs(CR.z)/.42);if(CR.x<.004)CR.x=0;
  const n=dep>.04?1:dep<-.04?-1:sideOf;if(sideOf&&n!==sideOf){const q=fast(Math.max(Math.abs(vd),Math.abs(v)*.8)),k=.16+1.04*q;CR.x=Math.max(CR.x,k);CR.y=0;CR.z=n*(.42/(.9-.64*q));S.passed=-n*k;kS=Math.max(.10+.42*q,CB.x);tS=3.2-.9*q;kB=Math.max(.3+.7*q,CB.y);tB=.6+.4*q}sideOf=n;
  const in_=1-Math.exp(-dt/.07),fs=fade(CR.y,tS);CB.x+=(kS*fs*fs-CB.x)*in_;CB.y+=(kB*fade(CR.y,tB)-CB.y)*in_;if(CR.y>tS+.3)CB.x=CB.y=0;CB.z+=dt*(CR.z>0?-1:1)*(.15+1.5*CB.x);
  const w=.014+.085*fast(vd)+.025*CR.x;CR.w+=(w-CR.w)*(1-Math.exp(-dt/.12))};
 // e: dt, bed height of the seabed below the camera or null, hs and tp of the waves, rain, curX and curZ m/s, w and h picture size
 S.update=e=>{const c=cam.position;let h0=height(c.x,c.z),hm=height;
  // Close to the waterline the DRAWN sea counts, not the wave itself: away from the ship it consists of flat triangles 5 m wide (ocean.js, moved by 1.7 and 2.3 m in
  // index.html), which can lie some centimetres above the wave. Without this a black strip could open between the sea and the waterline.
  if(Math.abs(h0-c.y)<2.5){const H_=U.w_hull.value,rx=c.x-H_.x,rz=c.z-H_.y,X_=rx*H_.z+rz*H_.w,Y_=rz*H_.z-rx*H_.w;if(!(X_>-110.5&&X_<64.5&&Math.abs(Y_)<42.5)){const g=new Map(),V=(i,j)=>{const k=i*9+j;let v=g.get(k);if(v===undefined)g.set(k,v=height(c.x+1.7+5*i,c.z+2.3+5*j));return v};
    hm=(x,z)=>{const a=(x-c.x-1.7)/5,b=(z-c.z-2.3)/5,i=Math.floor(a),j=Math.floor(b),u=a-i,v=b-j,p=V(i+1,j),q=V(i,j+1);if(u+v<1){const o=V(i,j);return o+u*(p-o)+v*(q-o)}const o=V(i+1,j+1);return o+(1-u)*(q-o)+(1-v)*(p-o)};h0=hm(c.x,c.z)}}
  const dep=h0-c.y;S.depth=dep;
  // The water that the ship moves (hullwater.js, wake.js) exists only on the graphics card, so it is not part of dep. Around an eye close to the surface that part fades out:
  // the sea drawn there and the sea counted here are then the same, and no gap can open between them. x, z of the eye and how much
  U.eyes.value.set(c.x,c.z,ss(4.6,3.2,Math.abs(dep)));
  cross(e.dt,dep,c);
  // where the surface cuts the picture: a flat piece of sea half a metre in front of the eye, like the glass of an underwater camera
  const L=U.w_line.value;if(Math.abs(dep)>1.2){L.set(0,0,dep>0?1:-1);S.any=S.all=dep>0}
  else{cam.updateMatrixWorld();const E=cam.matrixWorld,sx=(hm(c.x+.6,c.z)-hm(c.x-.6,c.z))/1.2,sz=(hm(c.x,c.z+.6)-hm(c.x,c.z-.6))/1.2;X.setFromMatrixColumn(E,0);Y.setFromMatrixColumn(E,1);Z.setFromMatrixColumn(E,2).negate();const G=v=>sx*v.x-v.y+sz*v.z,ty=Math.tan(cam.fov*Math.PI/360),tx=ty*cam.aspect,a=LENS*tx*G(X),b=LENS*ty*G(Y),k=dep+LENS*G(Z);
   L.set(2*a/e.w,2*b/e.h,k-a-b);const m=Math.abs(a)+Math.abs(b)+(1.1*CR.w+.02)*e.h*Math.hypot(2*a/e.w,2*b/e.h);/* the torn edge reaches a little past the straight line */S.any=k+m>0;S.all=k-m>0;if(S.all)L.set(0,0,1);else if(!S.any)L.set(0,0,-1)}
  const d=Math.max(0,dep),bed=e.bed===null?1000:Math.max(.3,h0*0-e.bed);bedS=bedS===null||Math.abs(bed-bedS)>60?bed:bedS+(bed-bedS)*(1-Math.exp(-e.dt/.8));
  // CLARITY. Clear ocean offshore. Near the coast, waves that still move the water at the seabed lift sediment: orbital speed from linear theory.
  const tp=Math.max(3,e.tp),k0=4*Math.PI*Math.PI/(9.81*tp*tp);let k=k0;for(let i=0;i<6;i++)k=k0/Math.tanh(Math.max(k*bedS,.02));const ub=Math.min(3,Math.PI*e.hs/(tp*Math.sinh(Math.min(20,Math.max(.05,k*bedS)))));S.ub=ub;
  const want=cl(.05+.2*ss(70,12,bedS)+1.4*ss(.7,2.4,ub)*ss(45,8,bedS)+.4*e.rain*ss(60,10,bedS),0,2);mud=mud===null||e.dt===0||S.jump?want:mud+(want-mud)*(1-Math.exp(-e.dt/2.5));S.jump=false;S.mud=mud;const col=MEDIUM.water(U,mud);
  // LIGHT entering the sea. The low Sun is partly mirrored away and arrives bent towards the vertical.
  const ky=U.key.value.y,kx=U.key.value.x/1.333,kz=U.key.value.z/1.333,kn=U.keyc.value,g=U.gloom.value,day=U.day.value,q=Math.max(0,ky),fres=1-Math.pow(1-q,5)*.9-.02,sunK=Math.pow(1-.96*g,1.5)*(1-.6*U.mist.value)*fres*ss(.02,.3,ky);U.w_dir.value.set(kx,Math.sqrt(Math.max(.05,1-kx*kx-kz*kz)),kz).normalize();
  const sky=(.022+.978*day)*(1-.42*g)*(.74+.26*ss(0,.5,ky)),zr=U.hor.value,zl=Math.max(.001,(zr.x+zr.y+zr.z)/3),tint=.35*(1-ss(.1,.5,ky));
  U.w_l0.value.set(...col.map((v,i)=>v*sky*(1+tint*([zr.x,zr.y,zr.z][i]/zl-1))));U.w_sun.value.set(kn.x*col[0]*2.2,kn.y*col[1]*1.25,kn.z*col[2]*1.05).multiplyScalar(sunK*.95);
  const kd=U.w_kd.value,bo=Math.exp(-.07*bedS)*.34*(sky*.5+.5*sunK*day);U.w_up.value.set(.8*bo*Math.exp(-kd.x*bedS),.78*bo*Math.exp(-kd.y*bedS),.66*bo*Math.exp(-kd.z*bedS));
  // which way the floor falls: light thrown back by the sand 45 m away on four sides, compared
  if(S.any&&e.bedAt){const r=45,f=(x,z)=>{const b=e.bedAt(c.x+x,c.z+z);return b===null?0:Math.exp(-(.07+kd.y)*Math.max(.3,-b))},a=f(r,0),b_=f(-r,0),p=f(0,r),q_=f(0,-r),m=(a+b_+p+q_)/4+.012,k=side===null||S.jump?1:1-Math.exp(-e.dt/.8),W_=U.w_side.value;side=1;W_.x+=(cl((a-b_)/m*.75,-.9,.9)-W_.x)*k;W_.y+=(cl((p-q_)/m*.75,-.9,.9)-W_.y)*k}
  U.w_p.value.set(d,bedS,sunK*Math.min(1,Math.max(kn.x,kn.y,kn.z)),sky*(1-.25*g));
  // average colour and range, for the older effects that need only those
  const l0=U.w_l0.value,up=U.w_up.value;U.udep.value=S.any?Math.max(.001,d):0;U.ucol.value.set(l0.x*Math.exp(-kd.x*d)+up.x,l0.y*Math.exp(-kd.y*d)+up.y,l0.z*Math.exp(-kd.z*d)+up.z);U.uvis.value=1.1/U.w_c.value.y;
  // the caustic map is only drawn when something can show it
  const low=bedS<14&&c.y<45,con=(S.any||low)&&ky>.05?ss(.22,.8,sunK)*(S.any?1:.8):0,W=U.w_dir.value,dd=Math.min(9,d);S.con=con;U.w_box.value.w=con;if(con>=.01){const v=cam.getWorldDirection(X),r=S.any?9:0;let ox=v.x*r,oz=v.z*r,sz=48;
   // the ship in view: the map grows and moves towards it, so the moving light reaches the whole visible side of the hull and still covers the water near the eye
   if(S.any){const H_=U.w_hull.value,vl_=Math.hypot(v.x,v.z)||1;let best=1e9,tx=0,tz=0;for(let i=-50;i<=50;i+=5){const x=H_.x+H_.z*i-c.x,z=H_.y+H_.w*i-c.z,q=Math.hypot(x,z),a=q<8?1:(x*v.x+z*v.z)/(q*vl_);if(a>.45){const k=q*(1.6-.6*a);if(k<best){best=k;tx=x;tz=z}}}
    const D=Math.hypot(tx,tz,d-3);if(best<1e9&&D<95){sz=cl(48+1.45*(D-12),48,128);const q=Math.hypot(tx,tz)||1,k=Math.min(1,.33*sz/q);ox=tx*k;oz=tz*k}}
   const f_=e.dt>0&&HT.on?1-Math.exp(-e.dt*3):1;HT.x+=(ox-HT.x)*f_;HT.z+=(oz-HT.z)*f_;HT.s+=(sz-HT.s)*f_;HT.on=S.any;caus.update(c.x+HT.x+W.x/W.y*dd,c.z+HT.z+W.z/W.y*dd,con,HT.s)}
  dome.visible=S.any;for(const q of dust)q.m.visible=S.any;bub.visible=S.any&&c.y>-26;{const H_=U.w_hull.value,q=(H_.x-run_.x)*H_.z+(H_.y-run_.z)*H_.w;run_.x=H_.x;run_.z=H_.y;if(Math.abs(q)<200)run_.d=((run_.d+q)%1000+1000)%1000;const k=ss(3.5,12.5,e.spd||0);sid.visible=S.any&&k>.01&&Math.hypot(H_.x-c.x,H_.y-c.z)<130;sid.material.uniforms.run.value.set(run_.d,k)}
  rac.visible=S.any&&wash_.wq.value.w>.004;if(rac.visible)rac.material.uniforms.wi.value.copy(wash_.wm.value).invert();
  if(S.any){dome.position.copy(c);const w=U.sdir.value;pu.px.value=e.h*.96;pu.amt.value=cl(.85+.15*mud);pu.asp.value=e.w/e.h;{vl.copy(c).sub(pc);const q=e.dt>0?vl.length()/e.dt:0;pc.copy(c);if(e.dt>0&&q<45)pu.vel.value.lerp(vl.divideScalar(e.dt),.35);else if(q>=45)pu.vel.value.set(0,0,0)}pu.silt.value=.45*ss(.15,1.2,ub);cur.x+=e.curX*e.dt*.6;cur.z+=e.curZ*e.dt*.6;pu.cur.value.set(cur.x%1e4,0,cur.z%1e4);
   const v=height(c.x,c.z,d),f=height(c.x+w.x*12,c.z+w.y*12,d);orb.set(w.x*f*.7,v,w.y*f*.7);pu.orb.value.copy(orb);
   // boxes repeat in the world, not with the camera, so particles stay behind when the camera moves
   const B=dust.map(q=>q.B);dust.forEach((q,i)=>{q.m.onBeforeRender=()=>{const f=v=>((-v%B[i])+B[i])%B[i];pu.off.value.set(f(c.x),f(c.y),f(c.z));q.m.material.uniformsNeedUpdate=true}})}
  S.beam=S.any?1:0;return S};
 // after the scene is drawn: dep is its depth picture
 S.part=2;S.volume=(dep,w,h)=>{const W=Math.max(2,Math.floor(w/S.part)),H=Math.max(2,Math.floor(h/S.part));if(rt.width!==W||rt.height!==H)rt.setSize(W,H);vu.dep.value=dep;vu.nf.value.set(cam.near,cam.far);vu.full.value.set(w,h);vu.beam.value=U.w_p.value.z>.01?.35+.65*U.day.value:0;R.setRenderTarget(rt);R.render(vs,cam);return rt.texture};
 return S};
