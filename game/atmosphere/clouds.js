// CLOUDS AS REAL VOLUMES. Shader code shared by the view of the sky, the reflections and the cloud shadows (skycache.js draws them).
//
// 1. WEATHER MAP (cmap, 128 x 128 km around the camera, 125 m to the pixel): where clouds stand. Every cumulus is a cell of its own with a random place, width
//    and height, that grows and dies in its own time; nothing in it repeats. R: cumulus, 1 in the middle, 0 at the outline, negative outside. G: its height in km.
//    B: storm cell, same way. A: thickness of the layer cloud (stratocumulus, stratus), 0..1.
// 2. SHAPE: two small 3D noises (n3, d3), made once on the graphics card, turn these smooth heaps into billows and frayed edges.
// 3. LIGHT: from each point inside a cloud a few steps are taken towards the Sun, so thick clouds shade themselves and each other.
// Middle and high clouds (altocumulus, cirrus) are thin sheets and are drawn as such.
window.CLOUDS=(()=>{
const MAPSPAN=128000,CBTOP=12600;
// rounded lumps that tile, for the 3D noises
const NOISE=`uvec3 pc(uvec3 v){v=v*1664525u+1013904223u;v.x+=v.y*v.z;v.y+=v.z*v.x;v.z+=v.x*v.y;v^=v>>16u;v.x+=v.y*v.z;v.y+=v.z*v.x;v.z+=v.x*v.y;return v;}
 vec3 h3(ivec3 i,int n,uint s){i=((i%n)+n)%n;return vec3(pc(uvec3(i)+s)&0xffffffu)/16777215.;}
 float wor(vec3 p,int n){p*=float(n);ivec3 i=ivec3(floor(p));vec3 f=fract(p);float m=9.;for(int z=-1;z<2;z++)for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){ivec3 o=ivec3(x,y,z);vec3 r=vec3(o)+h3(i+o,n,uint(n)*7u)-f;m=min(m,dot(r,r));}return 1.-min(sqrt(m),1.);}
 float gr(ivec3 i,vec3 f,int n,uint s){return dot(h3(i,n,s)*2.-1.,f);}
 float per(vec3 p,int n){p*=float(n);ivec3 i=ivec3(floor(p));vec3 f=fract(p),u=f*f*f*(f*(f*6.-15.)+10.);uint s=uint(n)*13u+5u;ivec2 e=ivec2(0,1);
  return mix(mix(mix(gr(i,f,n,s),gr(i+e.yxx,f-vec3(1,0,0),n,s),u.x),mix(gr(i+e.xyx,f-vec3(0,1,0),n,s),gr(i+e.yyx,f-vec3(1,1,0),n,s),u.x),u.y),mix(mix(gr(i+e.xxy,f-vec3(0,0,1),n,s),gr(i+e.yxy,f-vec3(1,0,1),n,s),u.x),mix(gr(i+e.xyy,f-vec3(0,1,1),n,s),gr(i+e.yyy,f-vec3(1,1,1),n,s),u.x),u.y),u.z);}`;
const SHAPE=NOISE+`uniform float z_;varying vec2 q;void main(){vec3 p=vec3(q*.5+.5,z_);float a=wor(p,4),b=wor(p,8),c=wor(p,16),d=wor(p,32);
  float f=per(p,4)*.55+per(p,8)*.28+per(p,16)*.14+per(p,32)*.07;f=clamp(f*.95+.5,0.,1.);float w0=a*.625+b*.25+c*.125;
  gl_FragColor=vec4(clamp((f-(w0-1.)*.45-.18)/(1.-(w0-1.)*.1),0.,1.)*.5+w0*.5,w0,b*.625+c*.25+d*.125,f);}`;
const DETAIL=NOISE+`uniform float z_;varying vec2 q;void main(){vec3 p=vec3(q*.5+.5,z_);float a=wor(p,3),b=wor(p,6),c=wor(p,12);gl_FragColor=vec4(a*.55+b*.3+c*.15,a,b,c);}`;
// cloud families: cp = how many small, medium, large cumulus and storm cells there are; cq = layer cloud amount, softness (1 stratus, 0 stratocumulus), growth of the heaps, how scattered they are
const MAP=`uniform vec4 cp,cq;uniform vec2 cmid;uniform float evo;uniform vec2 wdir;uniform sampler2D ntex;varying vec2 q;
 uvec3 pc(uvec3 v){v=v*1664525u+1013904223u;v.x+=v.y*v.z;v.y+=v.z*v.x;v.z+=v.x*v.y;v^=v>>16u;v.x+=v.y*v.z;v.y+=v.z*v.x;v.z+=v.x*v.y;return v;}
 vec3 hh(ivec2 i,int k){return vec3(pc(uvec3(uint(i.x+40000),uint(i.y+40000),uint(k)))&0xffffffu)/16777215.;}
 vec4 nt(vec2 p,float s,float l){return textureLod(ntex,p/s,l);}
 float Sw=5e-5,St=0.;
 // one size of cumulus: s = distance between cells, a = share of cells in use, life in seconds
 void heap(vec2 p,float s,float a,float life,float grow,int k){if(a<.004)return;ivec2 c=ivec2(floor(p/s));for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){ivec2 i=c+ivec2(x,y);float ph=evo/life+hh(i,k).x;int n=int(floor(ph));vec3 h=hh(i,k+17*n+101),g=hh(i,k+17*n+977);
   float up=smoothstep(0.,.3,fract(ph))*(1.-smoothstep(.62,1.,fract(ph)));up*=smoothstep(0.,.22,a-h.x);if(up<=.02)continue; // fewer cells in use: they shrink away, they are never cut off
   float r=s*(.27+.28*g.x*g.x+.07*h.y)*(.15+.85*sqrt(up));vec2 m=(vec2(i)+.5+(vec2(h.y,h.z)-.5)*.86)*s,e=p-m;float al=dot(e,wdir),ac=dot(e,vec2(-wdir.y,wdir.x)),st_=.75+.6*g.y;e=vec2(al/st_,ac*st_);float dr=length(e),f=dr<r?1.-dr*dr/(r*r):(r-dr)/max(r*.5,340.);
   f=max(f-1.6*smoothstep(420.,240.,r),-1.3);if(f>0.)f*=.45+.55*up; // narrower than the map can show: not yet there
   float w=exp(f*8.),t=r*grow*(.70+1.0*g.z*up);Sw+=w;St+=w*t;}}
 void main(){vec2 p=cmid+q*${(MAPSPAN/2).toFixed(1)};
  // outlines wander: the same cell never looks round
  const mat2 M1=mat2(.788,.616,-.616,.788);vec2 w1=(nt(M1*p,13000.,1.).rg-.5),w2=(nt(M1*M1*p+900.,5200.,1.).rg-.5);vec2 pw=p+w1*1500.+w2*560.;
  // groups, lanes and open water between them, tens of kilometres wide
  float g1=nt(p,47000.,0.).g,g2=nt(mat2(.8,.6,-.6,.8)*p,17500.,0.).r,grp=mix(1.,smoothstep(.30,.68,g1*.55+g2*.5)*1.75,cq.w);
  heap(pw,900.,cp.x*grp,1500.,.72*cq.z,1);heap(pw+1700.,2200.,cp.y*grp,2700.,.80*cq.z,2);heap(pw+w1*900.+5100.,5600.,cp.z*mix(1.,grp,.6),5400.,.62*cq.z,3);
  float cb=-1.;if(cp.w>.004){vec2 b=pw+w1*1700.;const float s=21000.;ivec2 c=ivec2(floor(b/s));for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){ivec2 i=c+ivec2(x,y);float ph=evo/9000.+hh(i,71).x;int n=int(floor(ph));vec3 h=hh(i,71+17*n+101),g=hh(i,71+17*n+977);float up=smoothstep(0.,.25,fract(ph))*(1.-smoothstep(.7,1.,fract(ph)));up*=smoothstep(0.,.2,cp.w-h.x);if(up<.02)continue;
    float r=s*(.24+.20*g.x)*(.4+.6*up);vec2 e=b-(vec2(i)+.5+(h.yz-.5)*.75)*s;cb=max(cb,(1.-length(e)/r)*(.6+.4*up));}}
  // layer cloud: rolls and patches with gaps; thickness changes from place to place
  float l1=nt(M1*p+w1*900.,9800.,0.).r,l2=nt(mat2(.6,.8,-.8,.6)*(p+w1*700.),3900.,0.).g,l3=nt(p,31000.,0.).g,rl=mix(l1*.42+l2*.33+l3*.25,l3*.6+l1*.4,cq.y*.7);
  float A=cq.x<.004?0.:clamp((rl-.5)*mix(3.4,1.5,cq.y)+cq.x*2.3-1.05,0.,1.);
  float ed=1.-smoothstep(.9,1.,length(q));gl_FragColor=vec4(mix(-1.,clamp(log(Sw)/8.,-1.,1.2),ed),clamp(St/Sw,150.,6500.)*.001,mix(-1.,cb,ed),A);}`;
// density of cloud (per metre) at a point. p: place in the drifting air, h: height above the sea
const LIB=`precision highp sampler3D;uniform sampler3D n3,d3;uniform sampler2D cmap;uniform vec4 cmc,cb_,cl_;uniform vec4 cp,cq;uniform float evo,shaft,alto,topmax,over;
 // cb_: base of the cumulus, base and thickness of the layer cloud, thickening of the air under a grey sky;  cmc: middle of the map, 1/width
 const float KR=7.85e-8; // half of the Earth's curvature: far clouds sink towards the horizon
 float hgt(float cy,float dy,float t){return cy+t*dy+t*t*KR;}
 vec4 cmp(vec2 p,float h){return textureLod(cmap,(p-wdir*max(h-cb_.x,0.)*.16-cmc.xy)*cmc.z+.5,0.);}
 float cthr(float x){return x<0.?9.:x*(.22+.70*x);}
 float bthr(float x){float a=smoothstep(.56,.84,x);return x<0.||x>1.04?9.:mix(.40+.07*smoothstep(.0,.35,x),.03+.95*pow(clamp((x-.88)/.14,0.,1.),2.),a*a);}
 // how far inside the smooth heaps a point is; above -.3 there may be cloud. x cumulus, y storm, z layer
 float big_=1.; // 0 small, 1 large cumulus: a small one is loose and ragged, a large one firm
 vec3 rough_(vec4 m,float h){big_=smoothstep(.25,1.7,m.g);float a=m.r-cthr((h-cb_.x)/(m.g*1000.)),b=m.b<-.5?-9.:m.b-bthr((h-cb_.x)/${(CBTOP).toFixed(1)});float bs=cb_.y-130.*(m.a-.5)*(1.-cq.y),z=m.a<.02?-9.:min(h-bs,bs+cb_.z*(.25+.75*m.a)*min(1.,m.a*3.)-h)/190.;return vec3(a,b*1.6,min(z,1.2));}
 float dens(vec3 r,vec2 p,float h,float lod,bool fine){float x=(h-cb_.x);
  vec3 u=vec3(p.x,h*1.15-evo*.35,p.y);float d=0.;
  if(r.x>-.42||r.z>-.5){vec4 n=textureLod(n3,u/2700.,max(lod-4.4,0.));float s=n.r*.42+n.g*.28+n.b*.30;
   if(r.x>-.42){float w=textureLod(n3,u/8600.+.2,max(lod-6.,0.)).a;d=(r.x*1.0+(s-.56)*mix(1.7,1.35,big_)+(w-.5)*1.5+.10*(1.-big_))*smoothstep(-60.,120.,x+(n.a-.5)*230.)*mix(1.45,2.9,big_);}
   if(r.z>-.5){float so=cq.y;d=max(d,(r.z*mix(.9,1.2,so)+(s-.56)*mix(2.1,.9,so))*mix(1.5,.75,so));}}
  if(r.y>-.4){ // storm cell: big bulging towers made of smaller heads; near the top they freeze, spread out and turn fibrous
   vec4 n=textureLod(n3,u/11500.+.37,max(lod-6.5,0.)),k=textureLod(n3,u/4300.+.11,max(lod-5.,0.));float an=smoothstep(7600.,10600.,h),s=mix(n.r*.38+n.a*.30+k.r*.32,textureLod(n3,vec3(dot(p,wdir)/21000.,h/5200.,dot(p,vec2(-wdir.y,wdir.x))/6900.),max(lod-6.,0.)).r*.6+n.a*.4,an);d=max(d,(r.y+(s-.53)*mix(1.35,.75,an))*mix(4.2,1.5,an)*smoothstep(-30.,150.,x+(k.a-.5)*300.));}
  if(d<=0.)return 0.;
  // cauliflower heads on top and at the sides, torn shreds at the base; the finest ones only where they can be seen
  if(fine){vec3 v=vec3(p.x,h-evo*.5,p.y)+(textureLod(n3,u/1250.,0.).rga-.5)*150.;float e=dot(textureLod(d3,v/640.,max(lod-4.3,0.)),vec4(0.,.42,.34,.24));if(lod<4.4)e+=(dot(textureLod(d3,v.zxy/171.,max(lod-2.4,0.)),vec4(0.,.45,.33,.22))-.51)*.42*(1.-smoothstep(3.,4.4,lod));e=clamp((e-.36)*3.1,0.,1.);
   e=mix(1.-e,e,smoothstep(0.,240.,x)*(1.-.55*smoothstep(.45,.0,max(r.x,r.y))));d-=e*(1.-min(d*.55,1.))*1.05*(1.-.6*cq.y*step(r.x,-.3)*step(r.y,-.3));}
  return clamp(d,0.,1.);}
 float SIG(vec3 r,float h){return r.y>-.3&&r.y>r.x?mix(.045,.012,smoothstep(8800.,10800.,h)):r.x>-.3?.042:.026;}`;
const MARCH=`uniform vec2 coff_;uniform vec3 und,amb_;
 float hzo(float cy,float h,float t){float a=(h-cy)/1300.;return ext*mix(.5,.26,min(rain*1.6,1.))*t*exp(-cy/1300.)*(abs(a)<.02?1.-a*.5:(1.-exp(-a))/a);}
 // light along the way to the Sun or Moon
 float tosun_(vec2 p,float h,float lod){float s=0.,t=0.,ds=LSTEP;for(int i=0;i<LN;i++){t+=ds;vec3 q=vec3(p.x,h,p.y)+key*t;vec4 m=cmp(q.xz,q.y);vec3 r=rough_(m,q.y);if(max(r.x,max(r.y,r.z))>-.4)s+=dens(r,q.xz,q.y,lod+float(i)*.6,i<1&&LN>4)*SIG(r,q.y)*ds*(r.y>r.x?.8:1.9);ds*=1.85;if(s>14.)break;}return s;}
 float hg(float m,float g){return(1.-g*g)/pow(1.+g*g-2.*g*m,1.5);}
 // clouds along d. rgb: their light, already behind the haze; a: how much of what lies behind shows through
 vec4 clouds(vec3 d,float jit,vec3 air_){float cy=clamp(cameraPosition.y,1.,EYEMAX),dy=d.y;vec4 none=vec4(0.,0.,0.,1.);if(cover<.005&&alto<.01&&high<.01)return none;
  float lo=min(cb_.x,cb_.y-90.)-30.,hi=topmax,T=1.,tA,tB;vec3 acc=vec3(0.),rn_=vec3(0.);
  if(cy<lo){if(dy<-.012)return none;float q=sqrt(max(dy*dy+4.*KR*(lo-cy),0.)),q2=sqrt(max(dy*dy+4.*KR*(hi-cy),0.));tA=2.*(lo-cy)/max(dy+q,1e-5);tB=2.*(hi-cy)/max(dy+q2,1e-5);}
  else{float dl=dy*dy-4.*KR*(cy-lo),dh=dy*dy+4.*KR*(hi-cy);
   if(cy<=hi){tA=0.;tB=dy<0.&&dl>0.?2.*(cy-lo)/(-dy+sqrt(dl)):2.*(hi-cy)/max(dy+sqrt(dh),1e-5);}
   else{if(dy>=0.||dh<=0.)return none;tA=2.*(cy-hi)/(-dy+sqrt(dh));tB=dl>0.?2.*(cy-lo)/(-dy+sqrt(dl)):(-dy+sqrt(dh))/(2.*KR);}}
  tB=min(tB,62000.);float ga=smoothstep(0.,.9,gloom),mu=dot(d,key),af=max(dot(normalize(d.xz+1e-4),normalize(sun.xz+1e-4)),0.),wt=0.,ws=0.;
  vec3 up_=mix(mix(zen,hor,.45)*.98,deck*1.2,ga)+vec3(.004,.005,.008),dn_=mix(mix(hor*.60,vec3(dot(hor,vec3(.33))),.42)*.86+zen*.08,deck*.86,ga)+vec3(.003,.004,.006),sc=keyc*(1.-.9*ga);
  // low Sun: golden to orange light, violet daylight in the shaded parts
  {float lo_=(1.-smoothstep(.02,.24,sun.y))*smoothstep(-.03,.0,sun.y);sc*=mix(vec3(1.),vec3(1.10,.84,.66),lo_);vec3 vi=plum*.55+arch*.20;up_=up_*amb_+vi*(1.-ga);if(ga>0.){up_=mix(up_,vec3(dot(up_,vec3(.33))),.45*ga);dn_=mix(dn_,vec3(dot(dn_,vec3(.33))),.45*ga);}dn_=dn_*amb_*amb_+vi*.55*(1.-ga);}
  bool tw_=und.r>.02&&ga<.95;
  up_+=keyc*.10*smoothstep(0.,.5,key.y);
  // forward glow of thin cloud near the Sun, kept modest
  float p0=min(.5*hg(mu,.72)+.5*hg(mu,-.12),2.6),p1=min(.5*hg(mu,.42)+.5*hg(mu,-.06),1.7);
  // RAIN hanging below the clouds: grey, soft curtains that lean with the wind
  float tE=min(tA,34000.);if(shaft>.01&&cy<lo&&dy>-.006&&tE>2500.){float st=(tE-1800.)/float(RN),t=1800.+st*jit,o=0.,tw=0.;for(int i=0;i<RN;i++){float h=hgt(cy,dy,t);vec2 p=cameraPosition.xz+d.xz*t-coff+wdir*(cb_.x-h)*.75;vec4 m=textureLod(cmap,(p-cmc.xy)*cmc.z+.5,0.);
    float k=smoothstep(.34,.66,m.b)+smoothstep(.45,.95,m.r)*smoothstep(2.2,3.6,m.g)*.55;if(k>.01){k*=.55+.9*textureLod(ntex,p/2300.,1.).r;float a=1.-exp(-k*shaft*st*2.6e-4);o+=(1.-o)*a;tw+=a*t;ws+=a;}t+=st;}
   if(o>.003){float t_=tw/ws,f=exp(-hzo(cy,hgt(cy,dy,t_),t_)*.8);rn_=mix(air_,mix(mix(hor,zen,.35)*.56,deck*.80,ga),f)*o;T=1.-o;}}
  ws=0.;
  if(tB>tA&&(cover>.005)){float t=tA,big=0.,tg=0.,lng=0.;int near_=0;bool in_=false;t+=(90.+.012*t)*jit;
  for(int i=0;i<STEPS;i++){if(t>tB||T<.012)break;float h=hgt(cy,dy,t);vec2 p=cameraPosition.xz+d.xz*t-coff;vec4 m=cmp(p,h);vec3 r=rough_(m,h);float ins=max(r.x+.02,max(r.y,r.z));
   if(ins<-.42){if(t<tg){t+=(70.+.010*t)*SK;continue;}in_=false;big=(h>cb_.x+4600.?520.:170.)+.017*t;if(ins<-1.)big*=1.35;t+=big*SK;continue;}
   if(!in_){in_=true;if(big>0.){tg=t;t-=big*SK*.55;}big=0.;continue;}
   float lod=log2(max(t*PXA,1.)),st=(r.y>r.x?70.:34.)*(.55+2.4*(1.-T))*SK+.0036*t*SK*(.6+.9*(1.-T)),dn=dens(r,p,h,lod,FINE);
   if(dn>.004&&lng>st*1.3&&near_<1){t-=lng*.7;lng=0.;near_=4;continue;} // walked into a cloud with a long step: a little back, then finely
   near_--;if(dn>.004){lng=0.;float sg=SIG(r,h),a=1.-exp(-dn*sg*st),ts=tosun_(p,h,lod+1.),mg=m.g;
    // Light spreads sideways inside a cloud. Its shade follows the mean height of the heaps within half a kilometre, not that of this one heap alone:
    // a low heap grown together with a tall one used to look like a pale, see-through ball in front of it
    if(r.x>=max(r.y,r.z)&&T>.05){vec2 c_=(p-cmc.xy)*cmc.z+.5,o_=vec2(520.,190.)*cmc.z;mg=(textureLod(cmap,c_+o_,0.).g+textureLod(cmap,c_-o_,0.).g+textureLod(cmap,c_+vec2(-o_.y,o_.x),0.).g+textureLod(cmap,c_-vec2(-o_.y,o_.x),0.).g+m.g)*.2;}
    float hf=r.y>max(r.x,r.z)?clamp((h-cb_.x)/7000.,0.,1.):r.z>r.x?clamp((h-cb_.y)/cb_.z,0.,1.):clamp((h-cb_.x)/(mg*1000.),0.,1.);
    // light that has been scattered many times reaches deep into the cloud: three terms, each weaker and further reaching
    float L=(exp(-ts)*p0*.60+exp(-ts*.30)*p1*.32+exp(-ts*.075)*.17)*(1.-.45*exp(-dn*9.)*(1.-smoothstep(.2,.9,mu)));
    // daylight from the sky above and from the sea below, held back by the cloud over this point
    float ov=r.z>=max(r.x,r.y)?m.a*(1.-hf)*cb_.z*.0021:r.y>r.x?(1.-hf)*2.2:(1.-hf)*mg*.75*smoothstep(-.3,.5,m.r);
    vec3 am=mix(dn_,up_,smoothstep(.0,.95,hf*.75+.25*(1.-dn)))*mix(1.,.50+.62*exp(-ov*1.05),.85)*(.80+.20*exp(-ts*.5));
    // under a closed grey sky the light comes through unevenly: thick rolls are dark, thin places between them pale, torn shreds hang below
    if(ga>.02){vec4 e=textureLod(n3,vec3(p.x*.8+p.y*.25,h*1.5-evo*.3,p.y)/7300.,max(lod-5.8,0.)),e2=textureLod(n3,vec3(p.y,h*1.4,p.x)/2300.+.4,max(lod-4.2,0.));float u=smoothstep(.34,.70,e.a*.5+e.r*.25+e2.r*.25);am*=mix(1.,mix(.60,1.34,u),ga*mix(.55,1.,clamp(storm+rain,0.,1.))*(1.-.45*cq.y));}
    vec3 c=am+sc*L+glow*(.20*(1.-hf))*(.5+.5*af)+after*(1.-.6*ga)*(.03+.35*af*af*af)*(1.-.5*hf)*(exp(-ts*.5)*.8+.2);
    // THE SUN AT OR BELOW THE HORIZON lights the clouds from the side and from below: lower sides and edges towards it glow, what stands behind other cloud stays violet
    if(tw_){vec2 s_=normalize(sun.xz+1e-4);vec2 e1=p+s_*230.;float h1=h-80.;vec3 r1=rough_(cmp(e1,h1),h1);float q1=max(r1.x,max(r1.y,r1.z))>-.4?dens(r1,e1,h1,lod+2.,false):0.;vec2 e2=p+s_*900.;float h2=h-150.;vec3 r2_=rough_(cmp(e2,h2),h2);float q2=max(r2_.x,max(r2_.y,r2_.z))>-.4?dens(r2_,e2,h2,lod+3.,false):0.;
     float n_=textureLod(n3,vec3(p.x,h*1.6,p.y)/2300.,max(lod-4.,0.)).a;
     c+=und*(1.-ga)*(.30+1.05*smoothstep(.30,.72,n_))*exp(-q1*1.1-q2*1.6)*(.34+.66*af*af)*(1.05-.70*hf)*(1.-.35*exp(-dn*6.));}
    float w=T*a;acc+=w*c;wt+=w*t;ws+=w;T*=1.-a;}
   // clear air between the billows: longer steps, the further out the longer
   else if(near_<1){st=(48.+max(-ins,0.)*420.)*SK+.007*t*SK;lng=st;}
   t+=st;}}
  if(T<.012)T=0.;
  if(ws>0.){float tm=wt/ws,f=exp(-hzo(cy,hgt(cy,dy,tm),tm))*(1.-smoothstep(46000.,61000.,tm));acc=mix(air_*ws,acc,f);}acc+=rn_;
  #ifdef SHEETS
  if(T>.02&&dy>.012&&cy<3800.){
   // ALTOCUMULUS: rafts of small rounded patches about 4 km up, lit from the side of the Sun
   if(alto>.01){float t=2.*(4300.-cy)/(dy+sqrt(dy*dy+4.*KR*(4300.-cy)));vec2 p=cameraPosition.xz+d.xz*t-coff*1.25,w=(textureLod(ntex,p/15000.,2.).rg-.5)*1900.;float l=log2(max(t*PXA,1.)),fl=textureLod(ntex,(p+w)/43000.+.31,0.).g*.6+textureLod(ntex,(p+w)/12500.,0.).r*.4,ms=smoothstep(.74-.42*alto,.98-.42*alto,fl);
    if(ms>.004){vec2 e=vec2(dot(p+w,wdir),dot(p+w,vec2(-wdir.y,wdir.x)))/vec2(3300.,2500.);float z=evo*2e-5;vec4 n=textureLod(n3,vec3(e,z),max(l-4.6,0.)),n2=textureLod(n3,vec3(e*2.7+.3,z*2.),max(l-3.2,0.)),q=textureLod(n3,vec3(e+vec2(dot(key.xz,wdir),dot(key.xz,vec2(-wdir.y,wdir.x)))*.05,z),max(l-4.6,0.));
     float b=n.g*.62+n2.b*.38,a=smoothstep(.50-.16*ms,.80-.12*ms,b)*ms,rl=clamp((n.g-q.g)*5.,-.6,.8);vec3 c=mix(dn_,up_,.72-.25*a)+sc*(.42+.30*rl+.30*(1.-a)*(p1-.6))*(1.-.35*a)+glow*.3*af+(after*.6+und*.55)*(.15+1.*af*af);
     float o=hzo(cy,4300.,t),f=exp(-o)*(1.-smoothstep(38000.,70000.,t));a*=.86*f;acc+=T*a*c;T*=1.-a;}}
   // CIRRUS: fine fibres drawn out by the wind far above, bent into hooks and thinning at the ends
   if(high>.01){float t=2.*(9600.-cy)/(dy+sqrt(dy*dy+4.*KR*(9600.-cy)));vec2 p=cameraPosition.xz+d.xz*t-coff*1.9,wv=vec2(wdir.x*.8-wdir.y*.6,wdir.y*.8+wdir.x*.6),r=vec2(dot(p,wv),dot(p,vec2(-wv.y,wv.x)));float l=log2(max(t*PXA,1.));
    vec2 b=textureLod(ntex,r/71000.,0.).rg-.5,b2=textureLod(ntex,r/23000.+.4,1.).rg-.5;r+=vec2(0.,b.x*15000.+b2.x*2600.);r.x+=b.y*7000.;
    float pa=textureLod(ntex,r/vec2(83000.,37000.)+.17,0.).g*.6+textureLod(ntex,r/vec2(31000.,15000.),1.).r*.4,fi=textureLod(ntex,r/vec2(29000.,2300.),max(l-3.2,0.)).r*.5+textureLod(ntex,r/vec2(12500.,830.)+.6,max(l-1.8,0.)).g*.33+textureLod(ntex,r/vec2(5200.,390.)+.1,max(l-.7,0.)).r*.17;
    float k=smoothstep(.72-.44*high,1.04-.34*high,pa),a=k*smoothstep(.36,.86,fi*.8+k*.25);a=a*.62+k*k*.10;
    float f=exp(-hzo(cy,9600.,t))*(1.-smoothstep(60000.,130000.,t));a*=f;vec3 c=mix(up_,vec3(dot(up_,vec3(.33))),.3)*.9+keyc*(1.-.9*ga)*(.42+.16*p1)+glow*.35+(after*.6+und*.6)*(.35+1.1*af*af);acc+=T*a*c;T*=1.-a;}}
  #endif
  return vec4(max(acc,0.),clamp(T,0.,1.));}`;
return{MAPSPAN,CBTOP,SHAPE,DETAIL,MAP,LIB,MARCH}})();
