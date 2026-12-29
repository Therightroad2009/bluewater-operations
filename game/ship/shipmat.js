// Surfaces of the ship: painted steel, non-slip deck, bare and galvanised metal, window glass, the room behind it, rubber, radome skins, markings.
// The shape comes from model.js (tools/ship-model). Large plating has a place in the 4096 x 4096 surface map (shipmap.js), calculated from the shape:
// R open sky seen by the surface, G closeness to an outer edge (1 on the edge, 0 at 30 cm), B things within half a metre, A runs of water below
// louvres, doors and fittings. Everything smaller carries the first three at its points. Fine grain comes from two repeating 1024 x 1024 textures made here.
// Wetness: wetship.js says how wet a place is, this file how it looks.
// GIVEN: steel hull (COTECMAR). Everything about plating layout, wear and exact paint is typical practice, not data of this ship.
// SHADOW EDGE, in place of the one of three.js (steps of 7 cm, visible as a staircase). A shadow is sharp close to what casts it and gets softer with distance, because the Sun
// is a disc of about half a degree. First 12 points ask whether anything lies between here and the Sun and how far away; only near an edge 20 points then average it.
{const K=THREE.ShaderChunk,k='shadowmap_pars_fragment',i=K[k].indexOf('float getShadow('),j=K[k].indexOf('#if NUM_POINT_LIGHT_SHADOWS',i),e=j<0?K[k].lastIndexOf('#endif'):j;
K[k]=K[k].slice(0,i)+`uniform vec3 s_sm;
 float s_at(sampler2D m,ivec2 i,ivec2 n){return unpackRGBAToDepth(texelFetch(m,clamp(i,ivec2(0),n-1),0));}
 float getShadow(sampler2D shadowMap,vec2 shadowMapSize,float shadowBias,float shadowRadius,vec4 shadowCoord){
  vec3 c=shadowCoord.xyz/shadowCoord.w;vec2 px=dFdx(c.xy),py=dFdy(c.xy);float zx=dFdx(c.z),zy=dFdy(c.z),D=px.x*py.y-px.y*py.x;c.z+=shadowBias;
  if(any(lessThan(c.xy,vec2(0.)))||any(greaterThan(c.xy,vec2(1.)))||c.z>1.)return 1.;
  vec3 f=s_sm.x>0.?s_sm:vec3(.02,.01,440.);vec2 g=abs(D)>1e-14?vec2(py.y*zx-px.y*zy,px.x*zy-py.x*zx)/D:vec2(0.);g=clamp(g*f.xy*f.z,-4.,4.)/f.z; // slope of the lit surface itself, per metre
  ivec2 n=ivec2(shadowMapSize);float b=0.,h=0.;
  for(int i=0;i<12;i++){float a=float(i)*2.39996,r=sqrt((float(i)+.5)/12.)*.13;vec2 o=vec2(cos(a),sin(a))*r;float d=s_at(shadowMap,ivec2((c.xy+o*f.xy)*shadowMapSize),n),z=c.z+dot(g,o)-r*.25/f.z;if(d<z){b+=z-d;h++;}}
  if(h<.5)return 1.;if(h>11.5)return 0.;float w=clamp(b/h*f.z*.0047,.034,.13),s=0.;
  for(int i=0;i<20;i++){float a=float(i)*2.39996+1.,r=sqrt((float(i)+.5)/20.)*w;vec2 o=vec2(cos(a),sin(a))*r,p=(c.xy+o*f.xy)*shadowMapSize-.5,t=fract(p);ivec2 q=ivec2(floor(p));float z=c.z+dot(g,o)-r*.25/f.z;
   vec4 v=step(vec4(z),vec4(s_at(shadowMap,q,n),s_at(shadowMap,q+ivec2(1,0),n),s_at(shadowMap,q+ivec2(0,1),n),s_at(shadowMap,q+ivec2(1),n)));s+=mix(mix(v.x,v.y,t.x),mix(v.z,v.w,t.x),t.y);}
  return s/20.;}
 `+K[k].slice(e)}
window.SHIPMAT=function(o){const{R,U}=o;
 const one=(a)=>{const t=new THREE.DataTexture(new Uint8Array(a),1,1);t.needsUpdate=true;return t};
 const S={s_ws:WETSHIP.uniform,s_dk:WETSHIP.deck,s_dt:WETSHIP.clock,s_rn:WETSHIP.rain,s_rf:WETSHIP.rainF,s_rw:WETSHIP.rainW,s_hf:WETSHIP.film,s_an:WETSHIP.anchor,...MEDIUM.uni(U),s_ud:U.udep,s_sm:U.sfit,s_px:U.pxa,s_map:{value:one([255,0,0,0])},s_paint:{value:null},s_grit:{value:null},s_env:{value:null},s_envt:U.envt,ntex:U.ntex,s_dec:{value:null},uday:U.day,s_key:U.key,s_keyc:U.keyc,s_g:U.gloom,s_wl:{value:new THREE.Vector3()},s_wp:{value:new THREE.Vector2()},s_c64:U.c64};

 // ---- repeating fine textures: RG slope, B roughness, A tint ----
 const tri=new THREE.BufferGeometry();tri.setAttribute('position',new THREE.BufferAttribute(new Float32Array([-1,-1,0,3,-1,0,-1,3,0]),3));
 const eye=new THREE.Camera(),pass=(rt,uniforms,fs)=>{const m=new THREE.Mesh(tri,new THREE.ShaderMaterial({uniforms,depthTest:false,depthWrite:false,vertexShader:'varying vec2 q;void main(){q=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:fs})),s=new THREE.Scene();m.frustumCulled=false;s.add(m);const old=R.getRenderTarget(),au=R.autoClear;R.autoClear=false;R.setRenderTarget(rt);R.render(s,eye);R.setRenderTarget(old);R.autoClear=au;m.material.dispose()};
 const target=(n,rep,an)=>{const t=new THREE.WebGLRenderTarget(n,n,{depthBuffer:false,generateMipmaps:true,minFilter:THREE.LinearMipmapLinearFilter,magFilter:THREE.LinearFilter});t.texture.anisotropy=Math.min(an,R.capabilities.getMaxAnisotropy());if(rep)t.texture.wrapS=t.texture.wrapT=THREE.RepeatWrapping;return t};
 const noise=`varying vec2 q;
  float h1(vec2 p,float n){p=mod(p,n);vec3 a=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973)+n*.0137);a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}
  float vn(vec2 u,float n){vec2 p=u*n,i=floor(p),f=p-i;f=f*f*f*(f*(f*6.-15.)+10.);return mix(mix(h1(i,n),h1(i+vec2(1,0),n),f.x),mix(h1(i+vec2(0,1),n),h1(i+1.,n),f.x),f.y);}
  float an(vec2 u,vec2 n){vec2 p=u*n,i=floor(p),f=p-i;f=f*f*(3.-2.*f);
   #define H(a) h1(mod(i+a,n),4096.)
   return mix(mix(H(vec2(0)),H(vec2(1,0)),f.x),mix(H(vec2(0,1)),H(vec2(1)),f.x),f.y);}
  // rounded grains of uneven size
  float gr(vec2 u,float n,float k){vec2 p=u*n,i=floor(p),f=p-i;float m=0.;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 g=vec2(x,y),c=i+g;float a=h1(c,n),b=h1(c+17.3,n),r=h1(c+41.7,n);if(r>k)continue;vec2 d=g+vec2(a,b)*.8+.1-f;m=max(m,(1.-smoothstep(.0,.55,length(d)))*(.45+.55*r/k));}return m;}`;
 const slope=(k)=>`void main(){float e=1./1024.;float a=hgt(q),x=hgt(q+vec2(e,0.)),y=hgt(q+vec2(0.,e));vec2 g=clamp(vec2(a-x,a-y)*${k},-1.,1.);gl_FragColor=vec4(g*.5+.5,rgh(q,a),tnt(q,a));}`;
 const paint=target(1024,true,8),grit=target(1024,true,8);
 const tile=(fs,k)=>{const t=target(1024,true,16);pass(t,{},noise+fs+slope(k.toFixed(3)));return t.texture}; // one more repeating surface, for the inside of the bridge
 // sprayed and rolled paint: soft ripple of 3 to 6 mm, long roller laps, a few dust nibs, hairline marks that only change the shine
 pass(paint,{},noise+`float hgt(vec2 u){return vn(u,150.)*.5+vn(u,290.)*.28+vn(u,22.)*1.1+gr(u,60.,.05)*.9;}
  float rgh(vec2 u,float a){float s=smoothstep(.8,.96,an(u,vec2(5.,480.)))*.22+smoothstep(.86,.98,an(u.yx,vec2(7.,430.)))*.16;return clamp(.32+vn(u,9.)*.2+vn(u,37.)*.14+vn(u,310.)*.12+s,0.,1.);}
  float tnt(vec2 u,float a){return clamp(vn(u,5.)*.34+vn(u,13.)*.26+vn(u,47.)*.2+vn(u,420.)*.2,0.,1.);}`+slope('2.6'));
 // non-slip coating: hard grains of 1.5 to 4 mm set in thick paint
 pass(grit,{},noise+`float hgt(vec2 u){return gr(u,170.,.62)*1.1+gr(u,290.,.5)*.5+vn(u,60.)*.35;}
  float rgh(vec2 u,float a){return clamp(.75-.45*a+vn(u,24.)*.25,0.,1.);}
  float tnt(vec2 u,float a){return clamp(.25+a*.42+vn(u,11.)*.1+vn(u,350.)*.12,0.,1.);}`+slope('.95'));
 S.s_paint.value=paint.texture;S.s_grit.value=grit.texture;

 // ---- surface map: four grey pictures joined on the graphics card ----
 const bin=b=>Uint8Array.from(atob(b),c=>c.charCodeAt(0));let mapped=false;
 // up to four grey pictures (webp) become the channels of one texture
 const join=async(L,n,an)=>{const u={};for(let i=0;i<4;i++){const bm=await createImageBitmap(new Blob([bin(L[i]||L[0])],{type:'image/webp'}),{premultiplyAlpha:'none',colorSpaceConversion:'none'}),t=new THREE.Texture(bm);t.format=THREE.RedFormat;t.generateMipmaps=false;t.minFilter=THREE.LinearFilter;t.flipY=false;t.unpackAlignment=1;t.needsUpdate=true;u['rgba'[i]]={value:t}}
  const m=target(n,false,an);pass(m,u,'varying vec2 q;uniform sampler2D r,g,b,a;void main(){gl_FragColor=vec4(texture2D(r,q).r,texture2D(g,q).r,texture2D(b,q).r,texture2D(a,q).r);}');for(const k in u){u[k].value.dispose();u[k].value.image.close&&u[k].value.image.close()}return m.texture};
 const load=async()=>{S.s_map.value=await join([...'rgba'].map(k=>SHIPMAP[k]),4096,4);for(const k of'rgba')delete SHIPMAP[k];mapped=true};
 const loaded=load().catch(e=>console.error('Ship surface map failed',e));

 // ---- water on the bridge windows. q: place on the pane in metres from its middle, id: number of the pane (panes.js) ----
 // No edge is sharper than a pixel, and a drop smaller than a pixel only counts by its size, so nothing sparkles from afar (paneX: 0 close by, 1 far off).
 // Three sizes of standing drops, drops that run down and clear a path, sheets of water, fog inside. age_: how long ago the wiper passed here, in seconds of full rain;
 // only water that came later is there. From far away the drops melt into a thin veil in which the wiped arcs stay visible.
 const PANEWATER='\n'+PANES.glsl+`centroid varying vec3 vPn;uniform vec4 s_pa[PN_],s_pb[PN_],s_pc[PN_],s_ph[PN_*PSP];uniform float s_pt;float paneV=0.,paneD=0.,paneIn=0.,paneR=0.,paneX=0.,paneM=0.;vec3 paneC=vec3(0.),paneF=vec3(0.),paneG=vec3(0.);
 void paneWet_(vec2 q,int id,float tone){vec4 A=s_pa[id],B=s_pb[id],C=s_pc[id];paneIn=step(31.5,vPn.z);float px=length(fwidth(q))*.7071,age_=1e4,sec=1e4;paneX=smoothstep(.0007,.0032,px);
  if(B.w>.5&&abs(q.x)<PARM*sin(PSW)){float y=C.w+.02-sqrt(PARM*PARM-q.x*q.x),w=acos(clamp(-asin(q.x/PARM)/PSW,-1.,1.))*.31830989,p=B.x;if(abs(q.y-y)<PBL+.004*sin(q.x*90.)){float t_=p<w?p+w:p<2.-w?p-w:p-2.+w;age_=t_*B.y+(p<w?B.z:0.);sec=t_*B.y*C.y+(p<w?B.w-1.:0.);}}
  float fresh=min(1.,age_/9.),clr=1.;vec2 sl=vec2(0.);float D=0.;
  // running drops: columns 34 mm wide, each with its own pace. They stick and slip, and leave a wet path with a few small beads
  float vr=1.-smoothstep(.0015,.005,px);
  if(A.y>.01&&vr>0.){float g=q.x*29.,ix=floor(g);for(int k=-1;k<=1;k++){float c=ix+float(k),h=wh_(vec2(c,float(id)+3.)),v=.05+.16*h*h+.1*A.y,len=2.*C.w+.34,t=s_pt*v/len+h*7.,n=floor(t);t-=n;if(wh_(vec2(c*1.7+n,float(id)))>A.y*.95)continue;
    float yh=C.w+.02-len*(t+.035*sin(t*31.+h*20.)*(1.-t)),dy=q.y-yh,o_=wh_(vec2(c*2.3,n+4.)),wob=(.35*sin(q.y*(11.+9.*o_)+h*30.)+.16*sin(q.y*43.+n*2.))/29.,cx=(c+.5+(wh_(vec2(c,n))-.5)*.5)/29.+wob,dx=q.x-cx,r=.0013+.0042*o_*o_+.0008*h;
    vec2 e=vec2(dx/(r*(1.+.18*sin(dy*700.+h*40.))),dy/(r*(dy>0.?1.5+1.6*h:1.15)));float l=length(e);float w_=px/r;if(l<1.+.5*w_){sl=e*.95*min(1.,1./max(l,.01));paneR=min(l,1.);D=max(D,vr*(1.-smoothstep(1.-max(.14,w_),1.+.5*w_,l))/(1.+.6*w_*w_));}
    float tr=smoothstep(.26,.0,dy)*step(0.,dy)*step(dy/v,sec),tw=r*(.55+.3*sin(q.y*120.+h*9.))*smoothstep(-.35,.25,sin(q.y*(60.+50.*o_)+h*21.)+.5*sin(q.y*173.+n));if(tr>0.&&abs(dx)<r*2.4){clr=min(clr,1.-tr*(1.-smoothstep(r*1.2,r*2.4,abs(dx))));if(abs(dx)<tw){sl+=vec2(dx/tw*.45,0.)*tr*vr;D=max(D,vr*tr*.35*(1.-abs(dx)/tw));}}}}
  // splashes of the bow spray, each with its place, age and strength: a burst with torn edges and drops round it, a thick sheet that runs down in fingers, holes that open, drops that stay
  float loc=0.,shD=0.,wht=0.;vec2 shS=vec2(0.);
  for(int k=0;k<PSP;k++){vec4 P=s_ph[id*PSP+k];if(P.w<=0.||P.z>=sec)continue;vec2 d=q-P.xy;float sd_=float(id)*7.3+float(k)*3.1+P.x*31.,in_=1.-exp(-P.z*P.z*9.),out_=smoothstep(.0,.26,P.w),e=1.-exp(-P.z*3.6),R=(.09+.24*max(P.w,.3))*(.22+.78*e);if(abs(d.x)>R*2.1||d.y>R*2.1||d.y<-R*2.1-.7)continue;
    float cl_=wn_(vec2(q.x*31.+sd_,sd_));if(d.y<0.)d.y/=1.+cl_*cl_*min(P.z,3.)*1.5;float f1=wn_(q*vec2(21.,13.)+sd_+vec2(0.,P.z*1.1)),f2=wn_(q*vec2(63.,37.)+f1*2.+vec2(sd_,P.z*2.3)),an=atan(d.y,d.x),ray_=wn_(vec2(an*4.2+sd_,sd_*2.))*.5+wn_(vec2(an*11.,sd_))*.3,rr=length(d)/R*(1.35-.6*ray_)+(f1-.5)*.55+(f2-.5)*.3;
    float wt=P.w*exp(-P.z/1.9),body=1.-smoothstep(.72,1.,rr),sh=in_*body*smoothstep(.86-wt*1.5,1.16-wt*1.3,f1*.55+f2*.45);loc=max(loc,(1.-smoothstep(.75,1.9,rr))*min(1.,.35+P.w*1.3)*out_*in_);
    if(sh>shD){shD=sh;shS=vec2(f1-.5+.5*(cl_-.5),f2-.5)*1.7+normalize(d+1e-5)*smoothstep(.6,.95,rr)*.7;}wht=max(wht,in_*body*exp(-P.z*2.4)*(.35+.65*f2)*min(1.,.4+P.w));}
  // standing drops: of every size, thinly and thickly spread, many run together into odd shapes; larger ones sag
  float cv_=max(A.x,loc);if(D<.5&&cv_>.004){float cr_=wn_(q*9.+float(id)*2.9),dn=.45+1.1*cr_*cr_*(1.+.4*A.y);
   for(int k=0;k<4;k++){float g_=k==0?38.:k==1?79.:k==2?151.:300.,vis=1.-smoothstep(.16,.52,px*g_);if(vis<=0.)continue;float sk=float(k);vec2 g=mat2(.93,.37,-.37,.93)*q*g_;g=k==1||k==3?q.yx*g_:g;g+=sk*vec2(5.3,9.1)+float(id)*3.7;vec2 i=floor(g);float h=wh_(i+.5),per=7.+11.*h,t=C.x/per+wh_(i+17.3)*9.,n=floor(t),a=(t-n)*per,s=wh_(i*1.31+n*2.17+sk);
    if(s>max(A.x,loc*1.15)*dn*(k==0?.42:k==1?.7:k==2?.85:.95)||a>age_)continue;float u=wh_(i+n*3.1+7.7),u2=wh_(i*1.7-n+3.3),r=(.09+.34*u*u)*(.55+.45*min(1.,a*2.5));vec2 of=(vec2(wh_(i+n+5.),wh_(i-n+9.))-.5)*(1.-2.*r)*.8,o=fract(g)-.5-of;
    // back to upright axes, so that sagging points down whatever way the grid lies
    o=k==1||k==3?o.yx:vec2(.93*o.x-.37*o.y,.37*o.x+.93*o.y);float big=r*(k==0?1.:k==1?.6:.2);
    o.x*=1.+smoothstep(0.,r,o.y)*big*1.6;o.y*=mix(1.12,.72,clamp(big*2.6,0.,1.)*step(0.,o.y)+.35*u2);
    float an=u2*6.2832;vec2 e2=vec2(cos(an),sin(an))*r*(.75+.35*u);float l=length(o)/r,l2=length(o-e2)/(r*(.35+.4*u2));if(u2>.42)l=-log2(exp2(-7.*l)+exp2(-7.*l2))/7.;l+=(wn_(o/r*1.7+i)-.5)*.42;l=max(l,0.);float w_=px*g_/r;
    if(l<1.+.5*w_){float cv=vis*(1.-smoothstep(1.-max(.16,w_),1.+.5*w_,l))/(1.+.7*w_*w_)*mix(clr,1.,k==0?.35:0.);if(cv>D){D=cv;l=min(l,1.);sl=o/r*(.45+.5*l)*(1.-.45*min(w_,1.));paneR=l;}}}}
  if(shD>0.){sl=mix(sl,shS,shD*.85);D=max(D,shD*.42);}
  // a sheet of water after a hit: it slides down in waves and is torn open again within seconds. Close behind the blade a thin film shows for a moment
  float fm=A.z*smoothstep(0.,.25,sec);if(fm>.01){float f1=wn_(vec2(q.x*15.+.8*sin(q.y*6.),q.y*2.2+s_pt*2.6)),f2=wn_(vec2(q.x*37.+f1*2.,q.y*4.+s_pt*3.7)),sh=smoothstep(.95-fm*1.1,1.6-fm*1.1,f1*.6+f2*.4);sl=mix(sl,vec2(f1-.5,f2-.5)*1.3,sh);D=max(D,sh*.34);}
  if(sec<.35&&A.x>.05){float s_=(1.-sec/.35)*vr;sl+=vec2(0.,(wn_(vec2(q.y*260.,q.x*9.))-.5)*.35)*s_;D=max(D,.10*s_);}
  slopeN.xy+=sl*.8;paneD=D;
  float far=smoothstep(.0006,.004,px);paneV=max(A.x*fresh,loc*.8)*(.04+.24*far)*(.8+.4*tone);
  // fog inside: thick at the edges and corners, thinner where the warm air of the window heating rises, never an even layer
  vec2 ed=vec2(C.z,C.w)-abs(q);float fe=1.-smoothstep(0.,.30,min(ed.x,ed.y*1.3)),fb=A.w*(.28+.95*fe+.5*smoothstep(-.3,.33,q.y))*(.75+.5*wn_(q*7.+float(id)*4.1));paneV=max(paneV,min(.82,fb));paneV=max(paneV,wht*.72);paneD*=1.-.6*paneIn*min(1.,fb);
  // TRACES OF USE on dry glass, seen mostly against the light: dust and salt, thicker towards the frame and outside the arc of the wiper; spots of dried drops with a rim;
  // runs that dried on their way down; fine scratches of the blade, which follow its arc; the line of dirt where the blade ends
  {float i_=float(id)*3.31,n1=wn_(q*vec2(5.,7.)+i_),n2=wn_(q*23.+i_*2.),n3=wn_(q*vec2(131.,117.)+i_),in_=0.,sc=0.,ln=0.;
   if(B.w>.5&&abs(q.x)<PARM*sin(PSW)+.03){float x_=clamp(q.x,-PARM*.995*sin(PSW),PARM*.995*sin(PSW)),o=q.y-(C.w+.02-sqrt(PARM*PARM-x_*x_)),e_=smoothstep(.028,-.004,abs(q.x)-PARM*sin(PSW));in_=smoothstep(PBL+.004,PBL-.006,abs(o))*e_;
    ln=exp(-sqr((abs(o)-PBL)/(.0035+px)))*e_*(.35+.65*n2)*.0035/(.0035+px*.6);
    // each scratch is a line at its own place along the blade, seen for a part of the arc only
    float a_=q.x*5.,s1=wn_(vec2(o*640.,i_)),s2=wn_(vec2(o*210.+7.,i_));sc=in_*(1.-smoothstep(.0006,.0021,px))*(smoothstep(.80,.93,s1)*smoothstep(.45,.7,wn_(vec2(a_+s2*9.,floor(o*640.)*1.7+i_)))+.5*smoothstep(.72,.95,s2)*smoothstep(.3,.8,wn_(vec2(a_*.7,floor(o*210.)))));}
   float dust=(.16+.5*fe+.25*smoothstep(.05,-.32,q.y))*(.45+.9*n1*n1+.35*n2)*(.8+.4*n3)*(1.-.62*in_),sp=0.;
   for(int k=0;k<2;k++){float g_=k==0?47.:103.,w_=px*g_;if(w_>.6)continue;vec2 g=k==0?q*g_:mat2(.8,.6,-.6,.8)*q*g_;g+=i_+float(k)*4.3;vec2 i=floor(g);float h=wh_(i+2.7);if(h>(.10+.42*n1*n1)*(k==0?1.:1.3))continue;float u=wh_(i*1.3+5.1),r=.10+.27*u*u;vec2 o=fract(g)-.5-(vec2(wh_(i+8.),wh_(i+3.))-.5)*(1.-2.*r)*.9;
    float l=length(o)/r+(wn_(o/r*2.2+i)-.5)*.5,b_=.13+w_/r;sp=max(sp,(1.-smoothstep(.45,.6,w_))*(.55+.45*u)*(exp(-sqr((l-.82)/b_))*.13/b_*1.7+.28*(1.-smoothstep(.85-w_/r*.5,1.+w_/r*.5,l))));}
   float cx=q.x*34.+1.3*wn_(vec2(q.y*5.,i_)),ci=floor(cx),hr=wh_(vec2(ci,i_)),run=0.;if(hr>.66){float dx=abs(fract(cx)-.5-.3*(wh_(vec2(ci,i_+3.))-.5))/34.,top=.28-.5*wh_(vec2(ci+.5,i_)),w=.0011+.0022*hr*wn_(vec2(q.y*40.,ci)),e_=max(px,.0009);
     run=smoothstep(top+.02,top-.03,q.y)*(1.-smoothstep(w-e_*.5,w+e_,dx))*(w/(w+px))*(.35+.65*wn_(vec2(q.y*21.,ci*3.)))*(1.-.75*in_);}
   paneM=(dust*.55+sp*.62*(1.-.45*in_)+run*.55+sc*.55+ln*.45)*(1.-.75*min(1.,cv_*1.2))*(1.-paneD)*mix(.3,1.,paneIn);}
 }
 `;
 // ---- materials ----
 // rough, metal, brightness for each part that differs from its paint. Metal is only set where the real thing is bare or thinly coated metal.
 const PART={'gun_30mm|metal_dark':[.42,.75,1.25],'ground_tackle|metal_dark':[.62,.55,1.35],'rhibs|metal_dark':[.42,.1,1],'whip_antennas|metal_dark':[.5,0,1.2],
  'ground_tackle|weapon_grey':[.44,0,.9],'ground_tackle|steel':[.6,.55,.62],'anchors|steel':[.6,.4,.6],'bollards|weapon_grey':[.46,0,.84],'anchors|weapon_grey':[.58,.1,.62],'anchors|metal_dark':[.7,0,.9],'anchors|panel_grey':[.5,0,.96],'fairlead_slots|metal_dark':[.6,.3,1],'funnels|louvre_dark':[.66,.45,.8],'funnels|metal_dark':[.6,.45,1],
  'ssm_launchers|weapon_grey':[.5,0,.93],'ssm_launchers|metal_dark':[.55,.1,1.1],'boat_davits|weapon_grey':[.45,0,.95],'rhibs|weapon_grey':[.36,0,.95],'rhibs|panel_grey':[.3,0,.9],'pole_mast|weapon_grey':[.45,0,.92],'liferafts|radome_white':[.32,0,.97],'searchlights|weapon_grey':[.36,0,.95],'hangar_door|panel_grey':[.42,0,.97],
  'panels|steel':[.5,0,1.12],'doors|steel':[.48,.1,1.1],'vents|steel':[.5,0,1.1],'side_doors|steel':[.5,0,1.1],'conduits|steel':[.5,.1,1.1],'coamings|steel':[.5,0,1.1],
  'rhibs|rubber_black':[.62,0,1.25],'windows|rubber_black':[.6,0,1],'railings|panel_grey':[.42,.1,1],'flight_deck_nets|panel_grey':[.45,.2,.9],'flight_deck_nets|steel':[.5,.6,.8],'lashing_points|steel':[.55,.6,.7]};
 // the two large guns (tools/ship-model/guns.js): the fourth number chooses the surface. 0 shield paint, 1 gun enamel, 2 polished steel, 3 worn foot plates, 4 the drum in the slot
 for(const g of['gun_76mm','gun_40mm'])Object.assign(PART,{[g+'|gun']:[.46,0,1,0],[g+'~black|gun']:[.40,.12,1,1],[g+'~steel|gun']:[.27,.92,1,2],[g+'~base|gun']:[.62,.1,1,3],[g+'~drum|gun']:[.45,.42,1,4]});
 const BASE={hull_grey:[.47,0],panel_grey:[.44,0],weapon_grey:[.42,0],hull_black:[.55,0],deck_grey:[.86,0],louvre_dark:[.62,.2],metal_dark:[.5,.15],glass_dark:[.05,0],radome_white:[.34,0],marking:[.72,0],rubber_black:[.8,0],bronze:[.4,.86],steel:[.4,.82],window:[.04,0]};
 // the model's greys are a little too white in full sun for naval paint
 const TONE={hull_grey:.87,panel_grey:.95,weapon_grey:.84,radome_white:.95};
 const ROPE=/^(bollards|ground_tackle|fairlead_slots|anchors)$/,mats={};
 const common='#define W_P hw\n#define WL_ .10\n#define BT_ -.28\n'+WATERCORE+`varying float vAv;centroid varying vec3 hp,hn,hw,hr;uniform vec2 s_c64;centroid varying vec2 vDet,vAt;centroid varying vec4 vPk,vVb;uniform vec4 s_rn,s_rf,s_rw;uniform float s_ud,ut,uday,s_g;uniform sampler2D ftex,ntex,s_map,s_paint,s_grit,s_envt;uniform samplerCube s_env;uniform vec3 s_key,s_keyc,s_wl;uniform vec2 s_wp;
  uniform sampler2D s_ws,s_hf;vec4 ws_(float x,int r){float k=clamp((x+56.)*.5,0.,55.),i=floor(k);return mix(texelFetch(s_ws,ivec2(int(i),r),0),texelFetch(s_ws,ivec2(int(min(i+1.,55.)),r),0),k-i);} // wetship.js
  float sqr(float x){return x*x;}float wh_(vec2 p){vec3 q=fract(p.xyx*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}float wn_(vec2 p){vec2 i=floor(p),f=p-i;f=f*f*(3.-2.*f);return mix(mix(wh_(i),wh_(i+vec2(1.,0.)),f.x),mix(wh_(i+vec2(0.,1.)),wh_(i+1.),f.x),f.y);} // smooth noise without repeats, for running water
  uniform sampler2D s_dk;uniform float s_dt;float dk_(vec2 p){float b=wn_(p*.9),l1=1.-abs(2.*wn_(p*2.1+b*1.3)-1.),l2=1.-abs(2.*wn_(p*5.3+l1*.8+9.)-1.);return b*.42+l1*l1*.36+l2*l2*.22;} // pattern of thin running water, 0..1
  // LIGHT PATTERNS ON THE HULL UNDER WATER, calculated for every pixel from its place in the water, so their lines stay sharp from any distance and are never stretched,
  // whichever way the plating faces. Two layers of cells drift in opposite directions; the light gathers on the walls between cells. Approximation: real patterns follow every single ripple.
  // Returns the brightness of the lines for red, green and blue: water bends the colours a little differently, so the edges split.
  uvec3 p3d_(ivec3 v){uvec3 u=uvec3(v)*1664525u+1013904223u;u.x+=u.y*u.z;u.y+=u.z*u.x;u.z+=u.x*u.y;u^=u>>16u;u.x+=u.y*u.z;u.y+=u.z*u.x;u.z+=u.x*u.y;return u;}
  vec3 cweb_(vec3 q,int n,float w,vec3 sp){q*=float(n)/64.;w*=float(n)/64.;sp*=float(n)/64.;vec3 i=floor(q),f=q-i,r1=vec3(9.),r2=vec3(9.);ivec3 I=ivec3(i);float a=9.,b=9.;
   for(int z=-1;z<=1;z++)for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){ivec3 g=ivec3(x,y,z),c=I+g;c-=n*ivec3(floor(vec3(c)/float(n)));vec3 o=vec3(g)+vec3(p3d_(c)&65535u)/65535.-f;float e=dot(o,o);if(e<a){b=a;r2=r1;a=e;r1=o;}else if(e<b){b=e;r2=o;}}
   a=sqrt(a);b=sqrt(b);float d=b-a,k=dot(sp,r1/a-r2/b);vec3 v=abs(vec3(d-k,d,d+k))/w;
   // every line has its own strength, and light also gathers softly round it: a net of equal lines would look drawn
   float o_=(.5+.25*sin(q.x*1.7+q.y*2.3+1.)+.25*sin(q.z*2.1-q.x*1.3+q.y));return (1./(1.+v*v*(1.+.6*v)))*(.35+.95*o_)+.20*(.4+o_)/(1.+v*v*.022);}
  vec3 hcaus_(vec3 p,float z,float px){float t_=ut*.21,w=.035+.018*z,e=max(w,px*1.1),k=w/e;vec3 q=vec3(p.x+s_c64.x,-z,p.z+s_c64.y);
   q+=.24*sin(q.yzx*vec3(2.,2.,3.)*.98174770+vec3(ut*.9,ut*.7,-ut*.8));q+=.11*sin(q.zxy*vec3(5.,6.,4.)*.98174770-vec3(ut*1.3,-ut*1.1,ut*1.5))+.055*sin(q.yzx*vec3(11.,9.,12.)*.98174770+vec3(-ut*1.9,ut*1.6,ut*2.1));
   vec3 sp=vec3(.009,.006,-.007),dr=vec3(.8,.25,.6),a=cweb_(q+dr*t_,72,e,sp),b=cweb_(q.zxy*vec3(1.,1.,-1.)-dr.zxy*t_*1.35+vec3(11.,5.,23.),115,e*.8,sp.zxy);
   return (a*.95+b*.55+a*b*2.2)*k;}
  uniform vec4 s_an;vec4 Mp;vec2 detK;float wetl,filmK=0.,hfk=0.;vec3 slopeN;
  // THREADS OF WATER that run down an upright face: p.x along it, p.y up, a how much water. Each thread has its own lane, speed and length, a thick head and a tail that thins out. No repeats
  float riv_(vec2 p,float a){float s=0.;for(int i=0;i<2;i++){float k=i==0?6.:13.,X=p.x*k+(wn_(vec2(p.x*1.7,p.y*1.1+float(i)*5.))-.5)*2.2+float(i)*37.,c=floor(X),h=wh_(vec2(c,float(i)*7.+3.)),g=wh_(vec2(c,float(i)*7.+11.)),Y=p.y*(.55+.7*g)+s_dt*(.35+.9*h)+h*17.,n=floor(Y),y=Y-n,o=step(wh_(vec2(c+n*13.7,n+float(i))),a*.75);
   float w=(.10+.16*g)*mix(1.,.35,y),x=abs(X-c-.3-.4*wh_(vec2(c,n)));s=max(s,o*smoothstep(0.,.05,y)*smoothstep(1.,.3,y)*smoothstep(w*1.8,w*.5,x)*(i==0?1.:.7));}return s;}
  // how wet the ship is here, from wetship.js: x water that stands or runs, y dampness. Sides are kept by length and height, decks as seen from above; the cells are 2 m wide and blend softly
  vec2 wc_(float x,float r,float lo,float hi){r=clamp(r,lo,hi-.001);float a=floor(r);return mix(ws_(x,int(a)),ws_(x,int(min(a+1.,hi))),r-a).xy;}
  vec2 wetAt(vec3 p,vec3 n,float ao){float up=smoothstep(.45,.8,n.y),z=smoothstep(-.6,.6,p.z);vec2 a=vec2(0.);// the sides of the hull have their own, finer calculation (hullfilm.js)

   if(up<1.){float r=(p.y+1.)*.5-.5;a=mix(wc_(p.x,3.+r,3.,14.),wc_(p.x,15.+r,15.,26.),z)*(1.-.5*smoothstep(-.2,-.7,n.y))*(1.-hfk);}
   if(up>0.)a=mix(a,wc_(p.x,27.+(p.z+7.)/1.75-.5,27.,34.)*smoothstep(.2,.55,ao)*vec2(smoothstep(7.6,6.2,p.y),smoothstep(13.,6.2,p.y)*.8+.2*step(p.y,6.2)),up);
   // rain: decks by the open sky above them, upright plating by the side it turns to the wind, nothing below overhangs
   vec4 f=max(vec4(n.x,-n.x,n.z,-n.z),0.);f*=f;vec2 r=mix(vec2(dot(f,s_rf),dot(f,s_rw))*smoothstep(-.25,.1,n.y)*smoothstep(.25,.65,ao),s_rn.xy*smoothstep(.3,.7,ao),up);
   return clamp(max(a,r),0.,1.);}
  // weld seam: x distance along the plate, w half width; returns height slope and how much of the pixel it covers
  vec2 seam(float x,float per,float w){float d=(fract(x/per-.5)-.5)*per,f=fwidth(x)+1e-5,c=clamp(1.-(abs(d)-w)/f,0.,1.)*min(1.,2.*w/f);return vec2(-d/w*exp(-d*d/(w*w)*1.6)*min(1.,w/f),c);}
  float lineN(vec2 p){return texture2D(ntex,p).r;}
`;
 const make=(n,Kd)=>{const lid=n=='gun'||n=='weapon_grey'||n=='panel_grey',hull=n=='hull_grey',gun=n=='gun',black=n=='hull_black',paintd=/hull|panel|weapon/.test(n),deck=n=='deck_grey',mark=n=='marking',glass=n=='glass_dark',pane=n=='window',steel=n=='steel',dome=n=='radome_white',rub=n=='rubber_black',decal=n=='decal',metal=/metal|bronze|louvre|steel/.test(n);
  const m=new THREE.MeshStandardMaterial({color:new THREE.Color(...Kd),roughness:1,metalness:1,side:THREE.FrontSide});if(pane)Object.assign(m,{transparent:true,depthWrite:false,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneMinusSrcAlphaFactor,blendSrcAlpha:THREE.ZeroFactor,blendDstAlpha:THREE.OneFactor});if(decal){m.transparent=true;m.depthWrite=false;m.polygonOffset=true;m.polygonOffsetFactor=-2;m.polygonOffsetUnits=-4}
  const key='ship-'+[hull,black,paintd,deck,mark,glass,pane,steel,dome,rub,decal,metal,n=='weapon_grey'||n=='panel_grey',gun].map(Number).join('');m.customProgramCacheKey=()=>key; // materials with the same code share one program
  // centroid: a triangle smaller than a pixel is often touched beside the pixel's middle; without it the values run far past those of its corners and the pixel flashes white
  m.onBeforeCompile=s=>{Object.assign(s.uniforms,S,pane?PANES.uniforms:{});
   s.vertexShader=(pane?'attribute vec3 pn;centroid varying vec3 vPn;\n':'')+'attribute float thin;uniform float s_px;attribute vec2 det;attribute vec4 pk,vb;centroid varying vec4 vVb;centroid varying vec3 hp,hn,hw,hr;uniform vec3 w_cam;centroid varying vec2 vDet,vAt;centroid varying vec4 vPk;attribute vec2 at;varying float vAv;uniform samplerCube s_env;\n'+s.vertexShader.replace('#include <normal_pars_vertex>','centroid varying vec3 vNormal;').replace('#include <begin_vertex>','#include <begin_vertex>\n/* rails and wires thinner than about a third of a pixel break into dots: they are drawn that wide, never more than ten times their size */if(thin>.5){float r_=thin*.0005;transformed+=normalize(normal)*clamp(.19*s_px*distance((modelMatrix*vec4(position,1.)).xyz,w_cam)-r_,0.,r_*9.);}\nhp=position;hn=normal;hw=(modelMatrix*vec4(position,1.)).xyz;hr=hw-w_cam;vDet=det;vAt=at;vPk=pk;vVb=vb;'+(pane?'vPn=pn;':'')+'vAv=dot(textureLod(s_env,vec3(0.,1.,0.),6.).rgb,vec3(.33));');
   s.fragmentShader=common+(decal?'uniform sampler2D s_dec;\n':'')+s.fragmentShader.replace('#include <normal_pars_fragment>','centroid varying vec3 vNormal;').replace('#include <color_fragment>',`
    Mp=${decal?'vec4(1.,0.,0.,0.)':'mix(vec4(vVb.xyz,0.),texture2D(s_map,vAt),step(.5,vVb.w))'};Mp=clamp(Mp,0.,1.);float ao=Mp.r,edge=Mp.g,close=Mp.b,run=Mp.a;vec2 d=vDet;${hull?'if(vVb.w>.5){/* plates lie level and straight up on every face, also on the sloped ones */vec3 n_=abs(hn);d=n_.y>.85*length(hn)?hp.xz:vec2(n_.z>.6*n_.x?hp.x:hp.z,hp.y);}':''}detK=d;
    vec4 P=texture2D(s_paint,d*1.25),P2=texture2D(s_paint,d.yx*.137+.31);float big=texture2D(ntex,d*.021+hp.z*.013).r;
    // height above the real sea surface beside the ship (a plane laid through the waves there), not above average sea level
    float hy=hw.y-s_wl.x-dot(hw.xz-s_wp,s_wl.yz);bool sunk=s_ud>0.&&w_wet()>0.; /* what is seen from below through the water lies in the water, also where the bow wave stands higher than the plane; what is seen above the waterline of the picture does not, also in the trough behind the stern */
    float wave=.22*sin(hp.x*.35+ut*1.1)+.1*sin(hp.x*.9-ut*1.7),wl=hy-wave+(P2.a-.5)*.35;wetl=1.-smoothstep(${hull||black||decal?'-.05,.16,hy-wave*.25':'.05,.55,wl'});
    slopeN=vec3((P.rg*2.-1.)*.075,1.);float rough=vPk.x,met=vPk.y;vec3 c=diffuseColor.rgb*vPk.z*2.;
    rough+=(P.b-.5)*.16+(P2.b-.5)*.2;
${hull||black||decal?`    // water on the side, from hullfilm.js: x runs, y damp, z white. Only for faces that look outward
    vec4 HF=vec4(0.);vec2 hu_=vec2((hp.x+56.)/112.,clamp((hp.y+2.)*7.68,.5,95.5)/192.+(hp.z>0.?.5:0.));if(!sunk&&hp.y<10.4){hfk=smoothstep(.35,.62,abs(hn.z)/max(length(hn.xz),1e-3))*smoothstep(10.4,9.4,hp.y);if(hfk>0.)HF=textureLod(s_hf,hu_,0.);}
`:''}${paintd||decal?`    // paint: broad and small differences in tint, slightly dished plates between the frames, welds under the paint
    c*=1.+(P.a-.5)*.08+(P2.a-.5)*.045+(big-.5)*.06;
${hull||black?`    vec2 w1=seam(d.y+.35,2.35,.014),w2=seam(d.x+floor((d.y+.35)/2.35)*2.9,7.5,.014);${hull?'float pl_=step(.5,vVb.w);w1*=pl_;w2*=pl_;':''}slopeN.xy+=vec2(w2.x,w1.x)*.32;
    float sm=max(w1.y,w2.y);c*=1.-.05*sm;rough+=sm*.05;
    {vec2 pl=floor(vec2(d.x/1.25,(d.y+.35)/2.35));float r=fract(sin(dot(pl,vec2(12.9,78.2)))*437.5);slopeN.xy+=vec2(sin(d.x*5.0265)*(.35+.65*r),sin((d.y+.35)*2.6737+1.57)*.7)*${black?'.007':'.0135'}*(1.-smoothstep(.3,.8,fwidth(d.x)));
     // every plate took the paint a little differently, and the paint over a weld is a touch darker: this is what shows the plates from far away
     float row=floor((d.y+.35)/2.35),px_=(d.x+row*2.9)/7.5;float rt=fract(sin(dot(vec2(floor(px_),row),vec2(41.7,9.13)))*917.3);c*=1.+(rt-.5)*.055;
     vec2 dw=vec2(abs(fract(px_-.5)-.5)*7.5,abs(fract((d.y+.35)/2.35-.5)-.5)*2.35);float fw=max(fwidth(d.x),fwidth(d.y));vec2 bd=exp(-dw*dw/(.0036+fw*fw*.3))*min(1.,.075/(.06+fw*.55));c*=1.-.055*max(bd.x,bd.y)${hull?'*pl_':''};
     // fine grain of the coat: orange peel and dust, 1 to 8 mm, seen from close by. Under water the coat is rougher
     vec4 g1=texture2D(s_paint,d*3.7+.13),g2=texture2D(s_paint,d.yx*.62+.4);float uw=1.-smoothstep(-.75,-.45,hp.y);slopeN.xy+=(g1.rg*2.-1.)*mix(.05,.16,uw)+(g2.rg*2.-1.)*mix(.03,.10,uw);c*=1.+(g1.a-.5)*mix(.03,.10,uw)+(g2.a-.5)*mix(.02,.10,uw);slopeN.xy+=vec2(w2.x,w1.x)*.45*uw;}`:''}
    // runs of rain and salt below louvres, doors and fittings: thin, broken, pale at the edges
${hull||black?`    // BELOW THE WATERLINE: a thin black boot topping from WL_ down to BT_, then red anti-fouling paint. The boot topping ends 10 cm above the waterline at which the ship really floats
    // (measured: mean sea level at the hull 0.00 to 0.07 m in all seas and speeds). Signs of use: laps of the roller, long streaks where the water runs past, older and darker coats showing through,
    // chalky places, a film of slime under the waterline, scratches down to the primer, prints of the docking blocks. No growth and no rust. EST: shades and widths.
    float bt=${hull?'(1.-smoothstep(-.5,.5,(hp.y-WL_)/(fwidth(hp.y)+1e-4)))*step(abs(hn.y),.9)':'1.'};
    if(bt>0.){vec4 F=texture2D(s_paint,vec2(d.x*.035,d.y*.31)+.17),F2=texture2D(s_paint,vec2(d.x*.21,d.y*1.1)+.6),F3=texture2D(s_paint,d*.47+.23);float l1=lineN(vec2(d.x*1.1,d.y*.06)),l2=lineN(vec2(d.x*.043,d.y*.9)+.3),
      rd=1.-smoothstep(-.5,.5,(hp.y-BT_-(lineN(vec2(d.x*.9,.37))-.5)*.016)/(fwidth(hp.y)+1e-4)),fw_=max(fwidth(d.x),fwidth(d.y));
     // boot topping: rubbed grey by the waves and by boats, with small chips
     vec3 k_=vec3(.052,.055,.060)*(.80+.40*F2.a+.5*(P2.a-.5));k_=mix(k_,vec3(.150,.155,.155),.55*smoothstep(.50,.74,F2.a*.45+l1*.35+big*.2));k_=mix(k_,vec3(.30,.31,.31),.6*smoothstep(.80,.88,P.a*.6+F3.a*.4)*smoothstep(.5,.65,big));
     // anti-fouling: laid with a roller in lanes of 0.9 m, every lane a little different and darker where two overlap
     vec2 lp=vec2(d.x/5.2,d.y/.92);lp.x+=.37*floor(lp.y);float la=fract(sin(dot(floor(lp),vec2(12.7,39.1)))*731.),lb=abs(fract(lp.y)-.5)*.92;vec3 r_=vec3(.225,.046,.034)*(.80+.10*la+.34*F.a+.20*(F2.a-.5)+.16*(P2.a-.5)+.10*(P.a-.5));r_*=1.-.08*smoothstep(.40,.455,lb+.03*(F3.a-.5))*(1.-smoothstep(.1,.5,fw_));
     float wo=smoothstep(.50,.72,F.a*.40+big*.35+l2*.25);r_=mix(r_,vec3(.112,.030,.026)*(.85+.3*F3.a),wo*.55);r_=mix(r_,vec3(.30,.105,.082),.38*smoothstep(.56,.80,F2.a*.55+F3.a*.45)*(1.-wo));
     float sl=smoothstep(-2.3,-.35,hp.y)*smoothstep(.36,.70,l1*.55+P2.a*.30+big*.15);r_=mix(r_,vec3(.060,.052,.028)*(.8+.4*F3.a),sl*.60);
     float sc_=smoothstep(.66,.76,texture2D(s_paint,vec2(d.x*.26+d.y*.55,d.y*.07-d.x*.02)).a)*smoothstep(.52,.66,big)*smoothstep(.50,.62,F3.a);r_=mix(r_,vec3(.26,.235,.215),sc_*.45);
     if(hn.y<-.86){vec2 b_=vec2(abs(fract(hp.x/1.5)-.5)*1.5-.20,min(abs(hp.z),abs(abs(hp.z)-3.1))-.42);float e_=max(b_.x,b_.y)+.05*(F3.a-.5);r_=mix(r_,vec3(.135,.036,.030),.55*(1.-smoothstep(-.02-fw_,.02+fw_,e_)));}
     r_=mix(r_,r_*1.3+vec3(.03,.026,.024),smoothstep(.93,.99,edge)*.45);
     if(sunk)r_*=vec3(5.6,2.3,2.); // water takes the red out of the light within a few metres and the paint would look black; eyes used to blue light still see it as a dull red close by
     c=mix(c,mix(k_,r_,rd),bt);rough=mix(rough,mix(.50-.10*wo,.66-.10*wo-.12*sl,rd)+(F2.b-.5)*.12+(P.b-.5)*.10,bt);}
`:''}    vec2 th=texture2D(ntex,vec2(d.x*1.3,d.y*.045)).rg;float rn=run*smoothstep(.42,.68,th.x*.75+big*.25);
    c*=1.-rn*vec3(.1,.115,.14);rough+=rn*.14;
    float salt=smoothstep(.55,.78,th.y)*smoothstep(5.5,.8,hp.y)*(.35+.65*P2.a);
${hull?`    // hull side: dried spray low down, scuffs where tugs and fenders lie, a little soot by the uptakes
    float low=smoothstep(3.6,.4,wl),Dm_=sunk?1.:max(wetAt(hp,normalize(hn),ao).y,HF.g*hfk);// dried salt: a pale bloom where spray lands and dries, thicker towards the waterline and the bow, washed into thin vertical runs
    {float bw_=smoothstep(8.,46.,hp.x),hi_=smoothstep(mix(3.4,6.6,bw_),.7,hp.y),cl_=smoothstep(.38,.75,P2.a*.45+big*.35+lineN(vec2(d.x*.43,d.y*.021))*.35),st_=smoothstep(.45,.72,lineN(vec2(d.x*2.3,d.y*.03)+.2));
     float sa_=clamp(salt*.20+hi_*(.05+.17*cl_)*(.55+.6*st_)+low*.07*P2.a,0.,.34)*(1.-wetl)*(1.-Dm_)*(1.-bt);c=mix(c,vec3(.77,.775,.765),sa_);rough+=sa_*.55;}
    // a few thin rust streaks from the deck edge and below fittings: narrow at the top, fading out within one to three metres
    {float sd_=smoothstep(.55,.8,abs(hn.z)),ru=0.;for(int k=0;k<2;k++){float per=k==0?3.7:2.3,id=floor(hp.x/per+float(k)*.37),h=fract(sin(id*12.9898+(hp.z>0.?7.1:3.3)+float(k)*31.)*43758.5),h2=fract(h*91.7),h3=fract(h*37.3);if(h>(k==0?.42:.24))continue;
      float top=k==0?5.35:mix(1.9,4.6,h2),len=mix(.8,3.2,h3)*(k==0?1.:.55),y=top-hp.y,dx=hp.x-(id-float(k)*.37+.2+.6*h2)*per+(lineN(vec2(hp.y*.11,h*7.))-.5)*.22;if(y<0.||y>len)continue;
      float w=mix(.018,.055,h2)*(1.+1.2*y/len),f=fwidth(hp.x);ru=max(ru,exp(-dx*dx/(w*w+f*f*.35))*min(1.,w/(f*.5+w*.5))*smoothstep(0.,.05,y)*pow(1.-y/len,1.3)*(.55+.45*h3));}
     ru=max(ru,rn*.55*smoothstep(.5,.8,big*.6+P2.a*.4))*sd_*(1.-wetl)*(1.-bt)*(.6+.6*lineN(vec2(d.x*3.1,d.y*.4)));c=mix(c,c*vec3(.80,.60,.44)+vec3(.035,.012,0.),clamp(ru,0.,1.)*.62);rough+=ru*.2;}
    float side=smoothstep(.75,.95,abs(hn.z)),fen=side*smoothstep(1.1,1.6,hp.y)*smoothstep(3.9,3.1,hp.y)*smoothstep(33.,24.,abs(hp.x+4.));
    float sc=smoothstep(.56,.74,texture2D(s_paint,vec2(d.x*.021,d.y*.62)).a)*smoothstep(.45,.65,1.-big)*fen;c*=1.-.07*sc;rough+=sc*.14;
    float so=smoothstep(11.6,13.7,hp.y)*smoothstep(3.6,2.2,abs(hp.x+2.6))*smoothstep(1.6,2.4,abs(hp.z))*smoothstep(6.4,5.2,abs(hp.z));c*=1.-so*(.12+.3*P2.a*big);rough+=so*.12;`:''}
${n=='weapon_grey'||n=='panel_grey'?`    // hands and ropes: polished edges on mooring gear
    float hand=vPk.w*smoothstep(.935,.99,edge+(P.a-.5)*.06)*smoothstep(.35,.75,P2.a);c=mix(c,vec3(.42,.43,.43),hand*.6);rough-=hand*.1;met+=hand*.35;c*=1.-vPk.w*.1*smoothstep(.45,.7,lineN(d*vec2(.3,1.9)));`:''}
    // edges: paint lies thinner, dirt gathers in corners
    float ed=smoothstep(.9,.985,edge+(P2.a-.5)*.05);c*=1.+.055*ed;c*=1.-close*vec3(.16,.17,.19);rough+=close*.06;${black?'c=mix(c,c*vec3(.92,1.03,.96)+vec3(.004,.012,.008),smoothstep(-.9,.1,hp.y)*(.35+.5*P2.a));':''}
`:deck?`    // deck: non-slip coating laid in strips, stopping short of fittings and edges where the plain deck paint shows
    vec4 G=texture2D(s_grit,d*1.05),G2=texture2D(s_grit,d.yx*.21+.2),G3=texture2D(s_grit,d.yx*.55+.6);float pad=step(hp.x,-31.6)*step(hp.y,5.2),bare=max(smoothstep(.3,.42,close+(P2.a-.5)*.06)*(1.-pad),smoothstep(.62,.7,edge));
    vec2 q=vec2(d.x/2.4,d.y/1.2);float strip=fract(sin(dot(floor(q),vec2(41.3,17.7)))*913.7),gap=max(seam(d.x+floor(q.y)*.9,4.8,.006).y,seam(d.y,1.2,.006).y)*(1.-bare);
    slopeN.xy+=((G.rg*2.-1.)*.8+(G3.rg*2.-1.)*.2)*(1.-bare);vec3 cn=c*(.42+1.05*G.a+.1*(G3.a-.4)+(strip-.5)*.07+(G2.a-.5)*.08+(big-.5)*.14);cn*=1.-.1*gap;
    // feet: middle of the free deck is smoother and a little paler, in broken patches
    float feet=smoothstep(.5,.72,lineN(d*vec2(.033,.05)+.4)*.65+P2.a*.35)*smoothstep(.75,1.,ao);cn=mix(cn,cn*1.14+.012,feet*.6);
    c=mix(cn,c*(1.+(P.a-.5)*.06+(P2.a-.5)*.08)*1.02,bare);rough=mix(rough+(G.b-.5)*.2-feet*.07,.68+(P.b-.5)*.2,bare);
    vec2 w1=seam(d.y+.6,2.4,.016),w2=seam(d.x+1.1+floor((d.y+.6)/2.4)*2.7,7.2,.016);slopeN.xy+=vec2(w2.x,w1.x)*.25;c*=1.-close*vec3(.2,.2,.21);
`:mark?`    vec4 G=texture2D(s_grit,d*1.6);slopeN.xy+=(G.rg*2.-1.)*.4;float worn=smoothstep(.56,.8,lineN(d*.11+.2)*.55+P2.a*.45);c*=.82+.2*G.a+(P2.a-.5)*.1;c=mix(c,vec3(.45,.46,.46),worn*.28*smoothstep(.2,.75,1.-G.a+.2));
`:gun?`    // THE TWO LARGE GUNS. Five surfaces in one material, so both guns are drawn in one step. Approximation after photographs: amount and place of the wear are chosen by eye
    int L_=int(vPk.w*5.+.5);float px_=length(fwidth(d)),fi_=1.-smoothstep(.002,.012,px_);vec4 P3=texture2D(s_paint,d*.43+.7);
    if(L_==0){// low-reflection paint of the shield: sprayed, almost even; faint runs below joints and screws, dust that settles low, small chips along the edges
     c=vec3(.635,.648,.65)*(1.+(P2.a-.5)*.05+(big-.5)*.07+(P3.a-.5)*.03);vec4 g=texture2D(s_paint,d*3.9+.2);slopeN.xy=slopeN.xy*.8+(g.rg*2.-1.)*.05*fi_;
     float st=lineN(vec2(d.x*2.6,d.y*.035)),s2=lineN(vec2(d.x*7.1,d.y*.06)+.4),v_=smoothstep(.55,.2,abs(hn.y));float ru_=smoothstep(.60,.80,st*.72+big*.28)*smoothstep(.35,.7,s2)*v_;c*=1.-ru_*vec3(.075,.09,.115);rough+=ru_*.10;
     float rn=run*smoothstep(.42,.68,st*.7+s2*.3);c*=1.-rn*vec3(.10,.12,.15);float sc_=smoothstep(.80,.90,texture2D(s_paint,vec2(d.x*.05+d.y*.013,d.y*.9)).a)*smoothstep(.5,.65,P3.a);c*=1.+sc_*.05;rough-=sc_*.06;
     float ch=smoothstep(.955,.985,edge+(P.a-.5)*.03)*smoothstep(.63,.70,P3.a*.6+P.a*.4)*fi_;c=mix(c,vec3(.16,.165,.165),ch*.75);c*=1.+.05*smoothstep(.9,.985,edge)*(1.-ch);c*=1.-close*vec3(.15,.16,.175);
    }else if(L_==1){// black gun enamel: wiped with oil along the barrel, rubbed grey on rims, a breath of dry salt
     float w_=lineN(vec2(d.x*5.3,d.y*.21)),w2=lineN(vec2(d.x*.9,d.y*1.7)+.3);c=vec3(.026,.027,.029)*(.86+.28*P2.a+.22*(w_-.5));rough+=(w_-.5)*.16+(w2-.5)*.07;
     float sa=smoothstep(.56,.80,P2.a*.5+P3.a*.3+w2*.2);c=mix(c,vec3(.115,.118,.118),sa*.16);rough+=sa*.16;vec4 g=texture2D(s_paint,d*4.3);slopeN.xy=slopeN.xy*.6+(g.rg*2.-1.)*.07*fi_;
     float e_=smoothstep(.93,.99,edge+(P.a-.5)*.08);c=mix(c,vec3(.24,.24,.235),e_*.55);met+=e_*.5;c*=1.-close*.2;
    }else if(L_==2){// turned and polished steel: fine rings round the axis, thin film of oil with a straw tint
     float r1=lineN(vec2(d.x*.05,d.y*3.1)),r2=lineN(vec2(d.x*.09+.5,d.y*11.));slopeN.xy=slopeN.xy*.25+vec2(0.,(r1-.5)*.10+(r2-.5)*.13*fi_);c=vec3(.56,.555,.54)*(.92+.16*r1);
     float oil=smoothstep(.45,.75,P2.a*.6+P3.a*.4);c*=mix(vec3(1.),vec3(.86,.79,.68),oil*.55);rough+=(r2-.5)*.10+oil*.07;c*=1.-close*.35;
    }else if(L_==3){// foot plates: dark paint, walked on and struck by the sea, rubbed pale in places, a little rust at bolts and lower edges
     c=vec3(.082,.086,.089)*(.8+.42*P2.a+.2*(P.a-.5));float wo=smoothstep(.56,.72,P3.a*.5+big*.3+P.a*.2);c=mix(c,vec3(.20,.21,.208),wo*.55);rough+=wo*.08;
     float rs=smoothstep(.60,.76,P2.a*.38+lineN(vec2(d.x*3.7,d.y*.5))*.42+.16*close+.12*smoothstep(.85,.98,edge));c=mix(c,vec3(.155,.062,.026)*(.7+.7*P.a),rs*.62);rough+=rs*.2;met*=1.-rs;slopeN.xy+=(texture2D(s_paint,d*2.9).rg*2.-1.)*.12*(wo+rs)*fi_;c*=1.-close*.2;
    }else{// drum: phosphated steel, brown-grey, with fine marks round it from rising and falling, grease towards the seals
     float s1=lineN(vec2(d.x*.045,d.y*4.3)),s2=lineN(vec2(d.x*.12,d.y*15.)+.2);c=vec3(.235,.215,.195)*(.84+.30*s1+.10*(P2.a-.5));slopeN.xy=slopeN.xy*.5+vec2(0.,(s2-.5)*.12*fi_);rough+=(s1-.5)*.14;
     float hz=smoothstep(.72,.86,s2)*smoothstep(.45,.7,P3.a)*fi_;c=mix(c,vec3(.42,.40,.375),hz*.45);float gr_=close*.8+.35*smoothstep(.6,.8,P2.a);c*=1.-.38*clamp(gr_,0.,1.);rough-=.08*clamp(gr_,0.,1.);}
`:pane?`    // window glass, tinted, two smooth faces (n = 1.52). The water on it follows panes.js: cover, running drops, sheets of water, fog inside, and what the wiper has just cleared
    detK=vPn.xy;slopeN=vec3((P2.rg*2.-1.)*.0015,1.);rough=.03;c=vec3(.75);if(!sunk)paneWet_(vPn.xy,int(mod(vPn.z+.5,32.)),P2.a);rough=mix(.03,.14,paneD*.3);
`:glass?`    // window: dark interior behind tinted glass, rubber seal around it
    slopeN=vec3((P2.rg*2.-1.)*.0025,1.);float seal=vPk.w*smoothstep(.8,.84,edge);rough=mix(.045+.05*close,.75,seal);c=mix(vec3(.05,.08,.088)*(1.2-.9*close),vec3(.05),seal);glassK=1.-seal;
`:dome?'    c*=1.+(P2.a-.5)*.035+(P.a-.5)*.02;slopeN.xy*=.5;float rn=run*smoothstep(.45,.7,lineN(vec2(d.x*1.7,d.y*.045)));c*=1.-rn*vec3(.05,.06,.08);c*=1.-close*.12;\n'
 :rub?'    c*=1.+(P2.a-.5)*.3+(P.a-.5)*.14;c=mix(c,vec3(.2,.2,.195),smoothstep(.55,.85,P2.a*.6+big*.4)*.1);slopeN.xy*=1.4;c*=1.-close*.2;\n'
 :`    c*=1.+(P2.a-.5)*.16+(P.a-.5)*.1;c*=1.-close*.22;rough+=(P2.b-.5)*.15;{float ed=smoothstep(.88,.98,edge+(P.a-.5)*.1);c=mix(c,c*1.5+.03,ed*met*.6);}
`}${decal?'    c=mix(vec3(.07,.075,.08),vec3(.60,.60,.575),step(hp.y,WL_))*(.9+.2*P2.a);float A=texture2D(s_dec,vAt).r;A*=.9-.35*smoothstep(.5,.85,P2.a*.5+lineN(d*.7)*.5);diffuseColor.a=A;\n':''}
${hull||black||decal?`    // WATER RUNNING DOWN THE SIDE. The calculation has cells of 11 x 13 cm; threads, ripples and torn foam finer than that are added here and ride down with the water
    float wFoam=0.,hf_=0.;if(hfk>0.&&HF.r+HF.b>.01){float px_=length(fwidth(hp.xy)),x_=hp.x+(wn_(vec2(hp.x*.8,hp.y*.7))-.5)*.5+(wn_(vec2(hp.x*4.,hp.y*2.6))-.5)*.10,
      n1=wn_(vec2(x_*6.5,(hp.y+s_dt*1.05)*1.25)),n2=wn_(vec2(x_*17.,(hp.y+s_dt*1.5)*3.1)),fi=mix(.5,n1*.62+n2*.38,smoothstep(.25,.05,px_)),h_=HF.r*hfk;
      hf_=smoothstep(.10,.62,h_*(.35+1.3*fi));
      if(px_<.12){vec2 e=vec2(1./1024.,1./192.);vec2 sl_=vec2(textureLod(s_hf,hu_+vec2(e.x,0.),0.).r-HF.r,textureLod(s_hf,hu_+vec2(0.,e.y),0.).r-HF.r);slopeN.xy-=clamp(sl_*vec2(.55,.3)+vec2(0.,(n2-.5)*.10)*h_,-.22,.22)*hf_*smoothstep(.12,.04,px_);}
      float f_=HF.b*hfk;wFoam=smoothstep(.34,.92,f_*(.45+1.1*fi)+f_*.15)*.56;}
`:''}${pane?'':`    // WET SURFACES. Dampness darkens and closes the coat; water that still stands or runs lies on it as a thin, uneven film: pools on decks, threads on upright plating
    float Wd=sunk?0.:1.,Wf=0.;if(!sunk){vec2 wd=wetAt(hp,normalize(hn),ao);float up_=smoothstep(.45,.8,hn.y),fw_=length(fwidth(hp));Wd=wd.y;
     if(Wd>.004){float hx=abs(hn.z)>abs(hn.x)?hp.x:hp.z,ru_=wn_(vec2(hx*.9+wn_(vec2(hx*.6,hp.y*.5))*1.2,hp.y*.28))*.55+wn_(vec2(hx*3.1,hp.y*.8+3.))*.37+(P2.a-.5)*.12,po_=lineN(d*.09+.7)*.55+P2.a*.35+(1.-ao)*.25;
      // upright faces: single threads that run down; decks: pools
      float th_=wd.x>.02&&up_<.98?riv_(vec2(hx,hp.y),smoothstep(.0,.55,wd.x))*(1.-smoothstep(.02,.09,fw_)):0.;
      Wf=${lid?'max(th_*(1.-.6*up_),wd.x*wd.x*.35)':'mix(max(th_,wd.x*wd.x*.35),smoothstep(.74-.66*wd.x,.92-.60*wd.x,po_),up_)'}*step(.004,wd.x);
      // it dries in patches: thin places first, corners and seams last. Soft and faint, so that wet paint never looks like a painted pattern
      Wd=smoothstep(0.,mix(.9,.62,${lid?'0.':'up_'}),Wd*1.3-mix(.14,.42,${lid?'0.':'up_'})*(1.-Wd)*mix(ru_,1.-po_,up_)*1.4+close*.15*Wd);
      // rings where drops fall into standing water
      if(s_rn.z>.03&&up_>.5&&fw_<.02&&Wf>.05){vec2 g=hp.xz*6.5,i=floor(g);float h=wh_(i),tt=ut*1.7+h*9.,k_=floor(tt);tt-=k_;vec2 o=fract(g)-.5-(vec2(wh_(i+k_),wh_(i-k_))-.5)*.5;float l=length(o),r_=tt*.45,on_=step(wh_(i+k_*3.1),s_rn.z*.9)*(1.-tt)*exp(-sqr((l-r_)*16.));slopeN.xy+=o/max(l,.03)*sin((l-r_)*60.)*on_*.35*(1.-fw_/.02)*Wf;}
     }}
${lid?`    Wf*=1.-.85*smoothstep(.45,.8,hn.y); // hatches, lids and gun housings stand proud of the deck: water runs off them and leaves them damp, it does not lie there as a pool
`:''}    ${hull||black||decal?'Wd=max(Wd,HF.g*hfk);Wf=max(Wf*(1.-hfk*.6),hf_*.85);':''}Wd=max(Wd,sunk?0.:wetl);Wf=max(Wf,sunk?0.:wetl*.7);
    // inside the anchor pocket: water and foam that a wave has left there (anchors.js)
    float aF_=0.;if(!sunk&&abs(hp.x-44.14)<1.15&&abs(hp.y-4.09)<.7&&abs(hp.z)<2.79-.309*(hp.x-44.13)+.702*(hp.y-4.12)-.07){float q=hp.z>0.?s_an.y:s_an.x,f=hp.z>0.?s_an.w:s_an.z;if(f>.01){vec2 a=vec2(hp.x+hp.z*.7,hp.y+s_dt*1.3);float n=wn_(a*vec2(5.,3.4))*.6+wn_(a*vec2(15.,8.))*.4;Wd=max(Wd,smoothstep(0.,.25,f));Wf=max(Wf,q*smoothstep(.2,.6,n+.3*q));aF_=smoothstep(1.02-.85*f,1.3-.7*f,n+.22)*.9;}}
${deck||mark?`    c*=1.-(sunk?.3:.34*Wd+.10*Wf);rough=mix(rough,min(rough,.42),Wd*.85);rough=mix(rough,.085,Wf*.92);filmK=Wf*smoothstep(.45,.8,hn.y);slopeN.xy*=1.-.88*Wf;met*=1.-Wf;
`:glass?`    rough=mix(rough,.16,Wd*.5);
`:`    c*=1.-(sunk?.15:${hull||black||decal?'.065*Wd+.03*Wf':'.10*Wd+.05*Wf'});${hull||black||decal?'rough=mix(rough,min(rough,.34),Wd*.6);rough=mix(rough,.13,Wf*.68);':'rough=mix(rough,min(rough,.26),Wd*.75);rough=mix(rough,.08,Wf*.8);'}slopeN.xy*=1.-.45*Wf;
`}`}
${hull||black||decal?`    c*=1.-.2*wetl*(sunk?0.:1.);if(!sunk)rough=mix(rough,.1,wetl*.55);wFoam=max(wFoam,aF_);c=mix(c,vec3(.86,.9,.91),wFoam*.94);rough=mix(rough,.55,wFoam);
`:!glass&&!pane?`    c=mix(c,vec3(.86,.9,.91),aF_*.94);rough=mix(rough,.55,aF_);
    // water on the foredeck, from the depth and flow calculated in deckwater.js. The map cells are half a metre; torn edges and ripples are added here
    if(hp.x>16.&&hp.x<54.&&hp.y>4.6&&hp.y<11.&&abs(hp.z)<7.&&!sunk){vec2 g_=vec2(clamp((hp.x-16.)/38.,.0066,.9934),clamp((hp.z+7.)/14.,.018,.982)*.5);vec4 D=textureLod(s_dk,g_,0.),E_=textureLod(s_dk,g_+vec2(0.,.5),0.);
     if(E_.x>.004||D.x>.0002){float up_=smoothstep(.45,.8,abs(hn.y)),
       // walls are wet only as high as the water at their foot, and a little higher where it has just struck
       lvl=mix(smoothstep(E_.y+.12+.55*E_.z,E_.y-.02,hp.y+(wn_(hp.xz*3.+hp.y*2.)-.5)*.25),smoothstep(E_.y+.3,E_.y+.12,hp.y),up_);
      vec2 w_=hp.xz+hp.y*vec2(.37,.61),fl=clamp(D.zw,-2.6,2.6);
      // the pattern rides on the flow: two copies, each starts again while the other one is in full view
      float ph=s_dt*.9,p1=fract(ph),p2=fract(ph+.5),m1=1.-abs(2.*p1-1.);vec2 o1=fl*(p1-.5)*1.11,o2=fl*(p2-.5)*1.11+7.7;
      vec2 a1=w_-o1,a2=w_-o2;float n1=mix(dk_(a2),dk_(a1),m1),sp_=length(fl);
      float mm=D.x*1000.*lvl,film=smoothstep(.35,1.15,mm*(.3+1.7*n1))*smoothstep(.15,.6,mm);
      // damp paint left behind, dries in patches
      float dm=(1.-.8*Wd)*smoothstep(.0,.55,E_.x*lvl*1.5-.75*wn_(hp.xz*1.7+3.)*(1.-E_.x*.6));
${lid?`      dm=max(mix(dm,(1.-.8*Wd)*smoothstep(0.,.9,E_.x)*.7*lvl,up_),film*up_*.55);film*=1.-.97*smoothstep(.10,.34,abs(hn.y));
`:''}      c*=1.-${deck?'.26':'.12'}*max(dm,film)-.1*film;rough=mix(rough,${deck?'.5':'.24'},dm*.7);
      if(film>.003){// ripples: steeper where it runs fast, almost flat where it stands
       float dn_=max(length(fwidth(w_)),1e-4),fa_=clamp(.05/dn_,0.,1.),e=.07+dn_;vec2 rp=mix(vec2(dk_(a2+vec2(e,0.)),dk_(a2+vec2(0.,e))),vec2(dk_(a1+vec2(e,0.)),dk_(a1+vec2(0.,e))),m1)-n1;
       vec2 sl_=clamp(-rp/e*(.03+.06*min(sp_,1.6)+.1*E_.z)*(.35+.65*fa_),-.45,.45);slopeN.xy=mix(slopeN.xy,sl_,film*.94*up_);
       rough=mix(rough,.075+.09*(1.-fa_)*min(sp_,1.),film*.95);met*=1.-film;
       // deeper water takes the colour of the sea; the deck and its markings stay visible below it
       c=mix(c,vec3(.07,.165,.185),film*(1.-exp(-D.x*20.))*.66);
       // white only where water has just struck or tumbles, torn into threads that thin out
       float fw_=clamp(D.y*(.6+.2*sp_)+E_.z*.35,0.,1.),q1=mix(wn_(a2*1.35+4.),wn_(a1*1.35+4.),m1)*.5+mix(wn_(a2*3.4),wn_(a1*3.4),m1)*.3,q2=mix(wn_(a2*vec2(11.,13.)),wn_(a1*vec2(11.,13.)),m1),q3=mix(wn_(a2*31.),wn_(a1*31.),m1),bb=q1+q2*.17*fa_+n1*.16;
       // patches of fine bubbles: dense in the middle, full of holes towards their edges
       float cl_=clamp(.012/dn_,0.,1.),q4=cl_>.02?wn_((m1>.5?a1:a2)*83.):.5,pa_=smoothstep(.95-.62*fw_,1.1-.52*fw_,bb+.1+(q3-.5)*.16*fa_),fo=pa_*(.3+.7*smoothstep(.3,.62,mix(.55,q3*.55+q4*.45,max(fa_*.7,cl_))+pa_*.3))*min(1.,fw_*2.4)*film*smoothstep(.3,2.5,mm);c=mix(c,vec3(.68,.735,.755),fo*.7);rough=mix(rough,.5,fo*.9);slopeN.xy*=1.-.6*fo;}}}
`:''}    diffuseColor.rgb=c;float roughK=clamp(rough,.04,1.),metK=clamp(met,0.,1.);`).replace('#include <roughnessmap_fragment>','float roughnessFactor=roughK;').replace('#include <metalnessmap_fragment>','float metalnessFactor=metK;')
   .replace('#include <normal_fragment_maps>',`{vec3 q0=dFdx(-vViewPosition),q1=dFdy(-vViewPosition);vec2 s0=dFdx(detK),s1=dFdy(detK);vec3 a=cross(q1,normal),b=cross(normal,q0),T=a*s0.x+b*s1.x,B=a*s0.y+b*s1.y;float dt=max(dot(T,T),dot(B,B));
     if(dt>0.){float k=inversesqrt(dt)*(gl_FrontFacing?1.:-1.);normal=normalize(T*(slopeN.x*k)+B*(slopeN.y*k)+normal);}}`)
   .replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
    {vec3 nw=inverseTransformDirection(geometry.normal,viewMatrix),rw=inverseTransformDirection(reflect(-geometry.viewDir,geometry.normal),viewMatrix);float r=material.roughness,nv=saturate(dot(geometry.normal,geometry.viewDir));
     vec3 rad=textureLod(s_env,mix(rw,nw,r*r*.6),sqrt(r)*6.2-.6).rgb;
${glass||pane?'     if(r<.2)rad=textureLod(s_envt,vec2(atan(rw.z,rw.x)*.15915494+.5,sqrt(abs(rw.y))),0.).rgb*mix(vec3(.3,.42,.5),vec3(1.),smoothstep(-.03,.02,rw.y)); // below the horizon: the sea, which mirrors part of the sky\n':''}     float zz=max(-hy,0.);vec3 ck_=vec3(1.);if(sunk){rad=w_env(normalize(mix(rw,nw,r*r)),zz);
      // sunbeams that reach the plating: weaker and bluer with depth, gathered into moving lines by the waves
      vec3 sp_=vec3(hw.x,-zz,hw.z);float up_h=1.-.35*smoothstep(-.3,.8,hy);// strongest on plating that faces up, gone on the flat of the bottom; fading with depth. The slow swell-size light and dark comes from the calculated map (medium.js)
      float fa_=smoothstep(-1.02,.05,nw.y)*(.62+.38*smoothstep(0.,.9,nw.y))*exp(-zz*.17)*smoothstep(0.,.5,zz+.25),lo_=w_caus(w_entry(sp_),max(zz,1.4),3.2);
      if(w_p.z>.01&&fa_>.004)ck_=max(vec3(.74+.26*lo_)*(1.-.36*fa_)+hcaus_(hr,zz,length(fwidth(hr)))*fa_*(1.05+.75*lo_),0.);vec3 wl=vec3(.88,.97,1.02)*up_h*exp(-w_kd*zz)*mix(vec3(1.),max(ck_,.1),w_p.z)*1.25*min(w_p.z/max(max(s_keyc.r,max(s_keyc.g,s_keyc.b)),.01),1.);reflectedLight.directDiffuse*=wl;reflectedLight.directSpecular*=wl*.3;}
     // a film of water mirrors the sky sharply; on decks a little more than calculated, so that it is seen from the usual distance
     float so=clamp(pow(nv+ao,exp2(-16.*r-1.))-1.+ao,0.,1.);
     vec3 fr=EnvironmentBRDF(geometry.normal,geometry.viewDir,material.specularColor,material.specularF90,r);
     // seen from low down the film never becomes a full mirror: drops, grit and ripples keep breaking it up
     fr=mix(fr,fr*5./(1.+22.*fr),filmK);reflectedLight.indirectSpecular+=rad*fr*so${glass?'*1.25':pane?'*1.8':''};${pane?`reflectedLight.directSpecular*=1.8;
     {// a drop is a small lens: it shows what lies behind the glass upside down. From the bridge that is sky and sea, from outside the dark room with a little sky in it
      vec3 n0=inverseTransformDirection(normalize(vNormal),viewMatrix),rd=-inverseTransformDirection(geometry.viewDir,viewMatrix);bool in_=paneIn>.5;
      vec3 rr=normalize(rd-(nw-n0)*1.5+vec3(0.,.05,0.)),sk_=textureLod(s_envt,vec2(atan(rr.z,rr.x)*.15915494+.5,sqrt(abs(rr.y))),1.).rgb*mix(vec3(.3,.42,.5),vec3(1.),smoothstep(-.06,.05,rr.y)),av_=textureLod(s_env,vec3(0.,.35,0.)+(in_?rd:n0)*.6,5.).rgb;
      // dark rim, where the light leaves sideways, and a bright spot of sky low in the drop
      float rim_=1.-.62*smoothstep(.55,1.,paneR),sp_=pow(saturate(dot(normalize(nw-n0+vec3(0.,1e-4,0.)),vec3(0.,-1.,0.))),3.)*smoothstep(.25,.6,paneR)*smoothstep(1.,.8,paneR);paneC=in_?sk_*rim_*1.1+av_*sp_*1.3:sk_*.30*rim_+av_*(.14+.6*sp_);if(in_)paneC=mix(paneC,av_*.86,.6*paneX);
      // dust and salt scatter light forwards: hardly seen under an even sky, bright near the Sun
      {float f_=max(dot(rd,s_key),0.);f_*=f_;paneG=av_*(in_?.62:.35)+s_keyc*(1.-s_g)*smoothstep(-.01,.05,s_key.y)*(in_?.10+.55*pow(f_,3.)+1.3*pow(f_,24.):.12);paneM*=.26+.34*pow(f_,3.);}paneF=av_*(in_?.8:.3);if(in_){reflectedLight.indirectSpecular*=.12;reflectedLight.directSpecular*=.1;}}`:''}
${glass||pane?'':`     // The low Sun mirrored at a flat angle in a whole painted plate: far brighter than white, so the plate became an evenly white area with a hard outline and a square glow.
     // The brightness above that of a sunlit wall is compressed, so the sheen keeps its shades from one part of the plate to the other. Wet places may shine more.
     {float x_=max(reflectedLight.directSpecular.r,max(reflectedLight.directSpecular.g,reflectedLight.directSpecular.b)),c_=mix(.3,.9,filmK);reflectedLight.directSpecular*=pow(1.+x_/c_,-.75);}
`}     reflectedLight.directSpecular*=1.-.95*smoothstep(.3,.75,s_g); // behind closed cloud there is no disc of the sun to mirror, however wet the plate is
     // light from the part of the sky the surface faces, held back in corners
     vec3 sk=textureLod(s_env,nw,5.).rgb;float dn=dot(sk,vec3(.33))/max(vAv,.02);
     reflectedLight.indirectDiffuse*=mix(1.,clamp(dn,.55,1.5),.4)*mix(vec3(ao),vec3(1.),.12*(1.-ao)+.1*diffuseColor.rgb);reflectedLight.directDiffuse*=1.-.35*close;reflectedLight.directSpecular*=1.-.6*close;
     if(sunk){ // Light scattered by the water, from all sides: strong from above, weak from below, so the plating darkens towards the keel and its shape shows.
      // Under the flat of the bottom the ship itself shades the water. The waves overhead make the light from the bright surface flicker over the plating, also on the side away from the Sun.
      float un_=clamp(-nw.y,0.,1.),bl_=1.12-.6*smoothstep(.2,4.5,zz)*(1.-.55*un_)-.62*un_*smoothstep(.35,.95,un_);
      vec3 am_=w_amb(nw,zz)*bl_;{vec3 ng_=inverseTransformDirection(normalize(vNormal)*(gl_FrontFacing?1.:-1.),viewMatrix);am_*=1.+clamp(dot(nw-ng_,normalize(w_dir+vec3(0.,.7,0.)))*3.4,-.55,.75);} /* seams, welds and grain show in the scattered light too */am_+=(vec3(.20,.36,.38)*w_p.w+w_sun*.55)*(ck_-1.)*1.7*w_p.z*(1.-un_)*exp(-w_kd*zz);
      reflectedLight.indirectDiffuse=diffuseColor.rgb*max(am_,0.)*vec3(2.5,2.75,2.95)*(1.-.45*smoothstep(-.3,.8,hy))*mix(1.,ao,.6);}
${hull||black||decal?`     {vec2 q=vec2(hp.x,hy*1.6);float ca=lineN(q/31.+vec2(ut*.011,ut*.017))*.5+lineN(q.yx/23.-vec2(ut*.013,ut*.009))*.5,lo=(sunk?0.:1.)*smoothstep(8.5,0.,hy)*(1.-abs(nw.y));
      reflectedLight.indirectDiffuse+=diffuseColor.rgb*(vec3(.05,.12,.14)*uday*.7+s_keyc*vec3(.5,.66,.66)*smoothstep(.3,.75,ca)*.09*(1.-s_g)*max(s_key.y,0.))*lo;}
`:''}    }`);
   if(glass)s.fragmentShader=s.fragmentShader.replace('vec3 slopeN;','vec3 slopeN;float glassK;');
   // glass lets the room behind it through: only what it mirrors and what stands on it is added. Haze must count by the same share
   if(pane)s.fragmentShader=s.fragmentShader.replace('vec3 slopeN;','vec3 slopeN;'+PANEWATER).replace('#include <output_fragment>',`float fr_=.04+.96*pow(1.-saturate(abs(dot(normal,normalize(vViewPosition)))),5.);fr_=min(1.,fr_*(paneIn>.5?.25:1.8));
    float tint_=paneIn>.5?.03:.96,al_=clamp(fr_+(1.-fr_)*tint_,0.,1.);vec3 on_=reflectedLight.directSpecular+reflectedLight.indirectSpecular+vec3(.004,.010,.012)*uday*(1.-fr_)*(paneIn>.5?.15:1.); // clear glass from inside, as ships' rules ask; from outside it looks dark, 96 % of the light from the room stays behind it (0.25.0, Alcon's wish: half as much again as 64 %)
    al_=mix(al_,1.,paneM);on_=mix(on_,paneG,paneM);al_=mix(al_,1.,paneV);on_=mix(on_,paneF,paneV);al_=mix(al_,1.,paneD*.93);on_=mix(on_,paneC*(paneIn>.5?1.-tint_*.6:1.)+(reflectedLight.directSpecular+reflectedLight.indirectSpecular)*(paneIn>.5?.3:1.),paneD*.93);gl_FragColor=vec4(on_,al_);`).replace('#include <fog_fragment>','gl_FragColor.rgb/=al_;\n#include <fog_fragment>\ngl_FragColor.rgb*=al_;')};
  return m};
 for(const[k,v]of Object.entries(MODEL.mats))mats[k]=/flag/.test(k)?new THREE.MeshPhongMaterial({color:new THREE.Color(...v.Kd),specular:new THREE.Color(.03,.03,.03),shininess:10,side:THREE.DoubleSide}):make(k,v.Kd.map(c=>c*(TONE[k]||1)));

 // draught marks: metres and even decimetres, 10 cm tall, foot of each figure at its draught. The keel line of the model is 3.92 m below the
 // waterline. Every ship carries such marks; where exactly they sit on this one is not known, so bow, middle and stern are typical places.
 function marks(){const cv=document.createElement('canvas');cv.width=256;cv.height=2048;const g=cv.getContext('2d'),lo=2.55,hi=6.05,px=2048/(hi-lo);g.fillStyle='#000';g.fillRect(0,0,256,2048);g.fillStyle='#fff';g.textAlign='center';g.textBaseline='alphabetic';
  for(let k=13;k<=29;k++){const v=k*.2,m=k%5==0,y=2048-(v-lo)*px,t=m?(k/5)+'M':String((k%5)*2);g.font=`bold ${Math.round(.1*px/.716)}px Arial,Helvetica,sans-serif`;g.fillText(t,m?140:128,y)}
  const tx=new THREE.CanvasTexture(cv);tx.anisotropy=8;tx.generateMipmaps=true;tx.minFilter=THREE.LinearMipmapLinearFilter;S.s_dec.value=tx;}
 marks();const mark=(x,y,nz)=>{const x0=x>20?42.5:x>-20?3:-48.5,sd=nz<0?-1:1;return[Math.max(0,Math.min(65535,((x-x0)*sd/.4+.5)*65535)),Math.max(0,Math.min(65535,(y+3.92-2.55)/3.5*65535))]};
 // shine, metal, brightness and wear of a part, as bytes
 const part=(name,mt)=>{const q=PART[name+'|'+mt]||[...(BASE[mt]||[.6,0]),1];return[q[0]*255,q[1]*255,Math.min(255,q[2]*127.5),ROPE.test(name)?255:(q[3]||0)*51]};
 // sea level and slope beside the ship, from the drawn waves
 const level=(height,x,z,fx,fz)=>{const a=height(x+fx*38,z+fz*38),b=height(x-fx*38,z-fz*38),c=height(x,z),l=height(x+fz*9,z-fx*9),r=height(x-fz*9,z+fx*9),f=(a-b)/76,s=(r-l)/18;S.s_wl.value.set((a+b+c)/3,fx*f-fz*s,fz*f+fx*s);S.s_wp.value.set(x,z)};
 return{level,mats,part,mark,make,loaded,tile,join,environment:S.s_env,env:t=>S.s_env.value=t,get ready(){return mapped}}};
