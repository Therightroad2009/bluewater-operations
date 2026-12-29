// CLOUDS AS REAL VOLUMES. Shader code shared by the view of the sky, the reflections and the cloud shadows (skycache.js draws them).
//
// 1. WEATHER MAP (cmap, 128 x 128 km around the camera, 125 m to the pixel): where clouds stand. Every cumulus is a cell of its own with a random place, width
//    and height, that grows and dies in its own time; nothing in it repeats. R: cumulus, 1 in the middle, 0 at the outline, negative outside. G: its height in km.
//    B: storm cell, same way. A: thickness of the layer cloud (stratocumulus, stratus), 0..1.
// 2. SHAPE: two small 3D noises (n3, d3), made once on the graphics card, turn these smooth heaps into billows and frayed edges.
// 3. LIGHT: from each point inside a cloud a few steps are taken towards the Sun, so thick clouds shade themselves and each other.
// FAMILIES AND THEIR HEIGHTS. Low: cumulus, stratocumulus, stratus. Middle: altocumulus and altostratus, a volume of its own with its own map (cm2), base, thickness, cells, density and wind.
// High: cirrus with fall streaks and a cirrostratus veil, ice so thin that a few slanting samples are enough. Through all of them: cumulus towers and storm cells with their anvil.
// 4. LIGHT BY HEIGHT: the Sun sets later for a high cloud than for a low one (slA, slB, slC in sky.js), so in the evening low clouds are already violet while high ones still burn.
// cm2, 256 x 256 km, 333 m to the pixel. R: middle cloud, above 0 inside; G: how much higher or lower than usual it lies; B: anvils of the storm cells, 1 middle .. 0 edge; A: 0 cells (altocumulus) .. 1 a smooth sheet (altostratus).
window.CLOUDS=(()=>{
const MAPSPAN=128000,CBTOP=12600,SPAN2=256000;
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
 // a tall cloud is a crowd of towers, each with its own height, that rise and sink
 float tur(vec2 p,float s,int k){ivec2 c=ivec2(floor(p/s));float v=0.;for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){ivec2 i=c+ivec2(x,y);vec3 h=hh(i,k);vec2 e=p-(vec2(i)+.5+(h.xy-.5)*.8)*s;float r=s*(.50+.38*h.z),a=1.-dot(e,e)/(r*r);if(a>0.)v=max(v,sqrt(a)*(.42+.58*fract(h.z*7.31))*(.84+.16*sin(evo*.0017+h.x*6.28)));}return v;}
 void main(){vec2 p=cmid+q*${(MAPSPAN/2).toFixed(1)};
  // outlines wander: the same cell never looks round
  const mat2 M1=mat2(.788,.616,-.616,.788);vec2 w1=(nt(M1*p,13000.,1.).rg-.5),w2=(nt(M1*M1*p+900.,5200.,1.).rg-.5);vec2 w3=(nt(p+2300.,1900.,0.).rg-.5);vec2 pw=p+w1*1500.+w2*760.+w3*330.;
  // groups, lanes and open water between them, tens of kilometres wide
  float g1=nt(p,47000.,0.).g,g2=nt(mat2(.8,.6,-.6,.8)*p,17500.,0.).r,grp=mix(1.,smoothstep(.30,.68,g1*.55+g2*.5)*1.75,cq.w);
  heap(pw,900.,cp.x*grp,1500.,.72*cq.z,1);heap(pw+1700.,2200.,cp.y*grp,2700.,.80*cq.z,2);heap(pw+w1*900.+5100.,5600.,cp.z*mix(1.,grp,.6),5400.,.62*cq.z,3);
  float cb=-1.;if(cp.w>.004){vec2 b=pw+w1*1700.;const float s=21000.;ivec2 c=ivec2(floor(b/s));for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){ivec2 i=c+ivec2(x,y);float ph=evo/9000.+hh(i,71).x;int n=int(floor(ph));vec3 h=hh(i,71+17*n+101),g=hh(i,71+17*n+977);float up=smoothstep(0.,.25,fract(ph))*(1.-smoothstep(.7,1.,fract(ph)));up*=smoothstep(0.,.2,cp.w-h.x);if(up<.02)continue;
    float r=s*(.24+.20*g.x)*(.4+.6*up);vec2 e=b-(vec2(i)+.5+(h.yz-.5)*.75)*s;cb=max(cb,(1.-length(e)/r)*(.6+.4*up));}}
  // layer cloud: rolls and patches with gaps; thickness changes from place to place
  float l1=nt(M1*p+w1*900.,9800.,0.).r,l2=nt(mat2(.6,.8,-.8,.6)*(p+w1*700.),3900.,0.).g,l3=nt(p,31000.,0.).g,rl=mix(l1*.42+l2*.33+l3*.25,l3*.6+l1*.4,cq.y*.7);
  float A=cq.x<.004?0.:clamp((rl-.5)*mix(3.4,1.5,cq.y)+cq.x*2.3-1.05,0.,1.);
  float ed=1.-smoothstep(.9,1.,length(q));float R_=clamp(log(Sw)/8.,-1.,1.2),H_=St/Sw,tl_=smoothstep(900.,2600.,H_);
  if(R_>-.6&&tl_>.01||cb>-.6){float tu=max(tur(p+w1*600.,2300.,7),.86*tur(p+w2*400.,1150.,8));H_*=mix(1.,.52+.86*tu,tl_);R_+=(tu-.42)*.30*tl_;cb+=(tu-.45)*.22*step(-.9,cb);}
  gl_FragColor=vec4(mix(-1.,R_,ed),clamp(H_,150.,6500.)*.001,mix(-1.,cb,ed),A);}`;
// middle clouds and anvils. mq: amount, base, thickness, share of smooth sheet; cmd_: middle of the map in the air of the middle level and in that of the low level
const MAP2=MAP.slice(0,MAP.indexOf(' float Sw=')).replace('uniform vec2 cmid;','uniform vec4 cmd_,mq;uniform vec2 mdir,hdir;')+` void main(){vec2 p=cmd_.xy+q*${(SPAN2/2).toFixed(1)},b=cmd_.zw+q*${(SPAN2/2).toFixed(1)};const mat2 M1=mat2(.788,.616,-.616,.788);
  // banks and fields drawn out along the wind up there, with wide open sky between them
  vec2 r=vec2(dot(p,mdir),dot(p,vec2(-mdir.y,mdir.x))),w=(nt(p,41000.,1.).rg-.5)*9000.;r+=w;r.x*=.62;
  float f=nt(r,97000.,0.).g*.40+nt(M1*r,37000.,0.).r*.34+nt(M1*M1*r+500.,13500.,0.).g*.26,A=clamp((f-.5)*7.+mq.x*2.3-1.25,-1.,1.);
  float g=clamp((nt(M1*r+7000.,83000.,1.).r-.5)*3.4,-1.,1.),k=clamp(mq.w*1.7-.35+(nt(r+31000.,121000.,1.).g-.5)*2.6,0.,1.);
  float an=-1.;if(cp.w>.004){vec2 w1=(nt(M1*b,13000.,1.).rg-.5),w2=(nt(M1*M1*b+900.,5200.,1.).rg-.5);vec2 bb=b+w1*3200.+w2*560.;const float s=21000.;ivec2 c=ivec2(floor(bb/s));for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){ivec2 i=c+ivec2(x,y);float ph=evo/9000.+hh(i,71).x;int n=int(floor(ph));vec3 h=hh(i,71+17*n+101),g_=hh(i,71+17*n+977);
    float up=smoothstep(.10,.45,fract(ph))*(1.-smoothstep(.8,1.,fract(ph)));up*=smoothstep(0.,.2,cp.w-h.x);if(up<.05)continue;float R_=s*(.24+.20*g_.x)*(.3+.7*up);vec2 e=bb-(vec2(i)+.5+(h.yz-.5)*.75)*s-hdir*R_*.70;e=vec2(dot(e,hdir)/1.7,dot(e,vec2(-hdir.y,hdir.x))/1.25);an=max(an,(1.-length(e)/R_)*up);}}
  float ed=1.-smoothstep(.86,1.,length(q)),e2=1.-smoothstep(54000.,64000.,length(q)*${(SPAN2/2).toFixed(1)});gl_FragColor=vec4(mix(-1.,A,ed),g,mix(-1.,an,e2),k);}`;
// density of cloud (per metre) at a point. p: place in the drifting air, h: height above the sea
const LIB=`precision highp sampler3D;uniform sampler3D n3,d3;uniform sampler2D cmap,cm2;uniform vec4 cmc,cb_,cmd_,mq,hq;uniform vec4 cp,cq;uniform vec2 cofm,cofh,mdir,hdir,gap_;uniform float evo,shaft,topmax,over;
 // cb_: base of the cumulus, base and thickness of the layer cloud, thickening of the air under a grey sky;  cmc: middle of the map, 1/width;  gap_: top of the low clouds, underside of the middle ones
 const float KR=7.85e-8; // half of the Earth's curvature: far clouds sink towards the horizon
 float hgt(float cy,float dy,float t){return cy+t*dy+t*t*KR;}
 vec4 cmp(vec2 p,float h){if(cp.w>.004){float a=clamp(h-cb_.x,0.,3000.)*.17;p+=a*vec2(sin(h*.0019+p.y*.0011)+.5*sin(h*.0047+p.x*.0017),cos(h*.0016+p.x*.0010)+.5*cos(h*.0041-p.y*.0019));} // towers lean, bulge and wander on the way up
  return textureLod(cmap,(p-wdir*max(h-cb_.x,0.)*.16-cmc.xy)*cmc.z+.5,0.);}
 // above the low clouds, with no towers about, there is nothing to look up in their map
 vec4 lowm(vec2 p,float h){return h>gap_.x&&cp.w<.004?vec4(-1.,1.,-1.,0.):cmp(p,h);}
 // how far from its middle a heap still reaches at height x (0 base, 1 top): small ones are domes, tall ones stand upright and close with a rounded head. No step anywhere: a step here is a cut edge in the sky
 float cthr(float x,float k){return x<0.?-x*7.:mix(x*(.22+.70*x),x*(.10+.22*x+.62*x*x*x),k);}
 float bthr(float x){return x<0.?-x*40.:.30+.30*x+pow(max(x-.80,0.)/.22,2.)*.8;}
 // how far inside the smooth heaps a point is; above -.42 there may be cloud. x cumulus, y storm, z layer, w middle cloud
 bool lq_=false; // on the way to the Sun the broad waves of the shape are left out, the shade hardly changes
 float big_=1.,base_=0.,top_=1.,low_=.5;vec4 mm_=vec4(0.);
 vec4 rough_(vec4 m,vec2 p,float h){vec4 r=vec4(-9.);
  if(h<gap_.x){big_=smoothstep(.25,1.7,m.g);base_=cb_.x+260.*(1.-smoothstep(.25,1.4,m.g));top_=m.g*1000.;r.x=m.r-cthr((h-base_)/top_,smoothstep(1.3,3.2,m.g));
   if(m.a>.004){float bs=cb_.y-130.*(m.a-.5)*(1.-cq.y);r.z=min(min(h-bs,bs+cb_.z*(.25+.75*m.a)*min(1.,m.a*3.)-h)/190.,1.2)-(1.-smoothstep(0.,.20,m.a))*.9;}}
  if(cp.w>.004){float x=(h-cb_.x)/${(CBTOP).toFixed(1)};if(m.b>-.55)r.y=(m.b-bthr(x))*1.6;
   if(x>.68){float a=textureLod(cm2,(p-cmd_.zw)/${SPAN2.toFixed(1)}+.5,0.).b;if(a>-.1){float s=sqrt(max(a,0.));r.y=max(r.y,min(min(x-mix(.97,.78,s),1.01-.05*(1.-s)-x)*10.,a*3.));}}}
  if(mq.x>.004&&h>gap_.y&&h<gap_.y+mq.z*3.+1100.){vec2 q=p+coff-cofm;mm_=textureLod(cm2,(q-cmd_.xy)/${SPAN2.toFixed(1)}+.5,0.);
   float z=(h-mq.y-mm_.g*550.)/(mq.z*(.35+.65*clamp(mm_.r*1.5,0.,1.)));r.w=min(mm_.r*1.6,.85)-(z<.35?(.35-z)*2.2:(z-.35)*1.35);}
  return r;}
 float most(vec4 r){return max(max(r.x,r.y),max(r.z,r.w));}
 // the billows push the edge of the smooth heaps in and out. Towards the end of the search (-.42) their force ends too, so that nothing is ever cut off there
 float hold(float r){return smoothstep(-.10,-.42,r)*1.4;}
 float dens(vec4 r,vec2 p,float h,float lod,bool fine){float x=h-base_,hf=clamp(x/top_,0.,1.),body=1.,soft=0.;
  vec3 u=vec3(p.x,h*1.15-evo*.35,p.y);float d=0.;
  if(r.x>-.42||r.z>-.42){vec4 n=textureLod(n3,u/2700.,max(lod-4.4,0.));float s=n.r*.42+n.g*.28+n.b*.30;low_=n.a;s=mix(s,s*.45+(n.a+.06)*.55,.75*(1.-big_)*step(-.42,r.x)); // small ones are torn, not round
   
   if(r.x>-.42){float w=lq_?.5:textureLod(n3,u/8600.+.2,max(lod-6.,0.)).a;d=(r.x+(s-.56)*mix(s>.56?.55:1.,1.,smoothstep(-.34,.06,r.x))*mix(mix(3.9,2.7,big_),mix(4.5,3.1,big_),smoothstep(0.,.35,hf))+(w-.5)*1.4+.06*(1.-big_)-hold(r.x))*smoothstep(-25.,mix(45.,80.,big_),x+(n.a-.5)*mix(70.,130.,big_))*mix(1.9,3.0,big_);
    body=mix(.55,1.12,smoothstep(0.,.55,hf))*(.72+.56*n.a);} // drops grow on the way up: the base is thin and soft, the head thick and firm
   if(r.z>-.42){float so=cq.y,w=lq_?.5:textureLod(n3,u/vec3(9800.,5200.,9800.)+.6,max(lod-6.,0.)).a,z=(r.z*mix(.9,1.2,so)+(s-.56)*mix(2.1,.9,so)+(w-.5)*mix(1.3,.5,so)-hold(r.z))*mix(1.5,.75,so);if(z>d){d=z;body=.75+.5*n.a;}}}
  if(r.y>-.42){ // storm cell: big bulging towers made of smaller heads; near the top they freeze, spread out and turn fibrous
   vec4 n=textureLod(n3,u/11500.+.37,max(lod-6.5,0.)),k=textureLod(n3,u/4300.+.11,max(lod-5.,0.));float an=smoothstep(8200.,10800.,h),s=mix(n.r*.30+n.a*.20+k.r*.34+k.g*.16,textureLod(n3,vec3(dot(p,hdir)/21000.,h/5200.,dot(p,vec2(-hdir.y,hdir.x))/6900.),max(lod-6.,0.)).r*.6+n.a*.4,an);
   float z=(r.y+(s-.53)*mix(2.7,1.25,an)-hold(r.y))*mix(4.2,1.0,an)*smoothstep(-30.,150.,h-cb_.x+(k.a-.5)*300.);if(z>d){d=z;soft=an;body=mix(.7+.6*k.a,.55+.8*n.a,an);}}
  if(r.w>-.42){ // middle cloud: rafts and rolls of small flat lumps with blue between them, or a smooth sheet; which of the two changes from place to place
   vec2 q=p+coff-cofm;float al=dot(q,mdir),ac=dot(q,vec2(-mdir.y,mdir.x)),k=mm_.a;vec4 n=textureLod(n3,vec3(al/2300.,h/2100.-evo*5e-5,ac/3700.),max(lod-4.3,0.)),b=lq_?vec4(.5):textureLod(n3,vec3(al/9100.,h/7000.,ac/12700.)+.4,max(lod-6.2,0.));
   float z=(r.w*1.1+mix((n.g*.55+n.b*.45-.57)*2.3+(b.r-.5)*1.1,(b.a-.5)*1.7+(n.a-.5)*.45,k)-hold(r.w))*mix(1.7,.85,k);if(z>d){d=z;soft=mix(.45,1.,k);body=.7+.6*b.a;}}
  if(d<=0.)return 0.;
  // cauliflower heads on top and at the sides, torn shreds at the base; the finest ones only where they can be seen, and none deep inside (above 1.93 even the strongest bite leaves full density)
  if(fine&&soft<.95&&d<1.93){vec3 v=vec3(p.x,h-evo*.5,p.y)+(textureLod(n3,u/1250.,0.).rga-.5)*150.;float e=dot(textureLod(d3,v/640.,max(lod-4.3,0.)),vec4(0.,.42,.34,.24));if(lod<4.4)e+=(dot(textureLod(d3,v.zxy/171.,max(lod-2.4,0.)),vec4(0.,.45,.33,.22))-.51)*.42*(1.-smoothstep(3.,4.4,lod));e=clamp((e-.36)*3.1,0.,1.);
   e=mix(1.-e,e,smoothstep(0.,240.,x)*(1.-.55*smoothstep(.45,.0,max(r.x,r.y))));d-=e*(1.-min(d*.34,1.))*mix(2.7,1.9,big_)*(1.-.6*cq.y*step(r.x,-.3)*step(r.y,-.3))*(1.-soft)*(r.z>r.x?.6:1.);}
  return clamp(d,0.,1.)*body;}
 bool mid_(vec4 r){return r.w>-.42&&r.w>=max(r.x,max(r.y,r.z));}
 float SIG(vec4 r,float h){return mid_(r)?mix(.021,.0075,mm_.a):r.y>-.3&&r.y>r.x?mix(.045,.010,smoothstep(8800.,10800.,h)):r.x>-.3?.042:.026;}`;
const MARCH=`uniform vec3 und,amb_,slA,slB,slC,ldir;uniform float undl;float far_=0.;
 // sunlight that still reaches this height
 vec3 sunl(float h){return h<5000.?mix(slA,slB,clamp((h-1500.)/3500.,0.,1.)):mix(slB,slC,clamp((h-5000.)/6000.,0.,1.));}
 float hzo(float cy,float h,float t){float a=(h-cy)/1300.;return ext*mix(.5,.26,min(rain*1.6,1.))*t*exp(-cy/1300.)*(abs(a)<.02?1.-a*.5:(1.-exp(-a))/a);}
 // light along the way to the Sun or Moon
 float tosun_(vec2 p,float h,float lod){float s=0.,t=0.,ds=LSTEP;for(int i=0;i<LN;i++){t+=ds;vec3 q=vec3(p.x,h,p.y)+ldir*t;if(q.y>topmax)break;vec4 m=lowm(q.xz,q.y);vec4 r=rough_(m,q.xz,q.y);if(most(r)>-.42)s+=dens(r,q.xz,q.y,lod+float(i)*.6,i<1&&LN>4)*SIG(r,q.y)*ds*(mid_(r)?1.3:r.y>r.x?.8:1.9);ds*=1.85;lq_=true;if(s>14.)break;}lq_=false;return s;}
 float hg(float m,float g){return(1.-g*g)/pow(1.+g*g-2.*g*m,1.5);}
 // clouds along d. rgb: their light, already behind the haze; a: how much of what lies behind shows through
 vec4 clouds(vec3 d,float jit,vec3 air_){float cy=clamp(cameraPosition.y,1.,EYEMAX),dy=d.y;vec4 none=vec4(0.,0.,0.,1.);far_=0.;if(cover<.005&&mq.x<.004&&hq.x<.01&&hq.z<.01)return none;
  float lo=min(cb_.x,cb_.y-90.)-30.,hi=topmax,T=1.,tA,tB;vec3 acc=vec3(0.),rn_=vec3(0.);
  if(cy<lo){if(dy<-.012)return none;float q=sqrt(max(dy*dy+4.*KR*(lo-cy),0.)),q2=sqrt(max(dy*dy+4.*KR*(hi-cy),0.));tA=2.*(lo-cy)/max(dy+q,1e-5);tB=2.*(hi-cy)/max(dy+q2,1e-5);}
  else{float dl=dy*dy-4.*KR*(cy-lo),dh=dy*dy+4.*KR*(hi-cy);
   if(cy<=hi){tA=0.;tB=dy<0.&&dl>0.?2.*(cy-lo)/(-dy+sqrt(dl)):2.*(hi-cy)/max(dy+sqrt(dh),1e-5);}
   else{if(dy>=0.||dh<=0.)return none;tA=2.*(cy-hi)/(-dy+sqrt(dh));tB=dl>0.?2.*(cy-lo)/(-dy+sqrt(dl)):(-dy+sqrt(dh))/(2.*KR);}}
  tB=min(tB,mq.x>.004?108000.:63000.);float ga=smoothstep(0.,.9,gloom),mu=dot(d,ldir),af=max(dot(normalize(d.xz+1e-4),normalize(sun.xz+1e-4)),0.),wt=0.,ws=0.;
  vec3 up_=mix(mix(zen,hor,.45)*.98,deck*1.2,ga)+vec3(.004,.005,.008),dn_=mix(mix(hor*.60,vec3(dot(hor,vec3(.33))),.42)*.86+zen*.08,deck*.86,ga)+vec3(.003,.004,.006);
  // low Sun: golden to orange light, violet daylight in the shaded parts
  {vec3 vi=plum*.55+arch*.20;up_=mix(up_,vec3(dot(up_,vec3(.33))),.30);up_=up_*amb_+vi*(1.-ga);if(ga>0.){up_=mix(up_,vec3(dot(up_,vec3(.33))),.45*ga);dn_=mix(dn_,vec3(dot(dn_,vec3(.33))),.45*ga);}dn_=dn_*amb_*amb_+vi*.55*(1.-ga);}
  bool tw_=und.r>.02&&ga<.95;float lowS=smoothstep(.09,-.01,ldir.y);
  up_+=keyc*.10*smoothstep(0.,.5,key.y);
  // forward glow of thin cloud near the Sun, kept modest
  float p0=min(.5*hg(mu,.72)+.5*hg(mu,-.12),2.6),p1=min(.5*hg(mu,.42)+.5*hg(mu,-.06),1.7);
  // RAIN hanging below the clouds: grey, soft curtains that lean with the wind
  float tE=min(tA,34000.);if(shaft>.01&&cy<lo&&dy>-.006&&tE>2500.){float st=(tE-1800.)/float(RN),t=1800.+st*jit,o=0.,tw=0.;for(int i=0;i<RN;i++){float h=hgt(cy,dy,t);vec2 p=cameraPosition.xz+d.xz*t-coff+wdir*(cb_.x-h)*.75;vec4 m=textureLod(cmap,(p-cmc.xy)*cmc.z+.5,0.);
    float k=smoothstep(.34,.66,m.b)+smoothstep(.45,.95,m.r)*smoothstep(2.2,3.6,m.g)*.55;if(k>.01){k*=.55+.9*textureLod(ntex,p/2300.,1.).r;float a=1.-exp(-k*shaft*st*2.6e-4);o+=(1.-o)*a;tw+=a*t;ws+=a;}t+=st;}
   if(o>.003){float t_=tw/ws,f=exp(-hzo(cy,hgt(cy,dy,t_),t_)*.8);rn_=mix(air_,mix(mix(hor,zen,.35)*.56,deck*.80,ga),f)*o;T=1.-o;}}
  ws=0.;
  float wm=0.;if(tB>tA&&(cover>.005||mq.x>.004)){float t=tA,big=0.,tg=0.,lng=0.,ts=0.;bool hav_=false,lm_=false;int near_=0;bool in_=false,gp=cp.w<.004&&gap_.x<gap_.y;t+=(90.+.012*t)*jit;
  for(int i=0;i<STEPS;i++){if(t>tB||T<.03)break;float h=hgt(cy,dy,t);
   if(gp&&h<gap_.y&&(h>gap_.x||t>63000.&&dy>-.002)){float v=dy+2.*KR*t;in_=false;big=0.;t+=max(v>0.?(gap_.y-h)/max(v,1e-4):(h-gap_.x)/max(-v,1e-4),40.)+(40.+.004*t)*jit;continue;} // the empty air between two levels, crossed in one step
   vec2 p=cameraPosition.xz+d.xz*t-coff;vec4 m=lowm(p,h);vec4 r=rough_(m,p,h);float ins=most(r);bool M=mid_(r);
   if(ins<-.42){if(t<tg){t+=(70.+.010*t)*SK;continue;}in_=false;big=(h>cb_.x+4600.&&h>gap_.y+2500.?520.:h>gap_.y&&gap_.y>0.?110.:170.)+(h>gap_.y&&gap_.y>0.?.010:.017)*t;if(ins<-1.)big*=1.35;t+=big*SK;continue;}
   if(!in_){in_=true;hav_=false;if(big>0.){tg=t;t-=big*SK*.55;}big=0.;continue;}
   float lod=log2(max(t*PXA,1.)),st=(M?48.:r.y>r.x?70.:34.)*(.55+2.4*(1.-T))*SK+.0036*t*SK*(.6+.9*(1.-T)),dn=dens(r,p,h,lod,FINE);
   if(dn>.004&&lng>st*1.3&&near_<1){t-=lng*.7;lng=0.;near_=4;continue;} // walked into a cloud with a long step: a little back, then finely
   near_--;if(dn>.004){lng=0.;float hb_=base_,bg_=big_,sg=SIG(r,h),a=1.-exp(-dn*sg*st),mg=m.g;
    // deep inside, where little of the light still gets out, the shade of the sample before serves once more
    if(T>.35&&t<25000.||!hav_||M!=lm_){ts=tosun_(p,h,lod+1.);hav_=true;}else hav_=false;lm_=M;
    // Light spreads sideways inside a cloud. Its shade follows the mean height of the heaps within half a kilometre, not that of this one heap alone:
    // a low heap grown together with a tall one used to look like a pale, see-through ball in front of it
    if(!M&&r.x>=max(r.y,r.z)&&T>.3&&t<34000.){vec2 c_=(p-cmc.xy)*cmc.z+.5,o_=vec2(520.,190.)*cmc.z;mg=(textureLod(cmap,c_+o_,0.).g+textureLod(cmap,c_-o_,0.).g+textureLod(cmap,c_+vec2(-o_.y,o_.x),0.).g+textureLod(cmap,c_-vec2(-o_.y,o_.x),0.).g+m.g)*.2;}
    float hf=M?clamp((h-mq.y-mm_.g*550.)/(mq.z*.8),0.,1.):r.y>max(r.x,r.z)?clamp((h-cb_.x)/7000.,0.,1.):r.z>r.x?clamp((h-cb_.y)/cb_.z,0.,1.):clamp((h-hb_)/(mg*1000.),0.,1.);
    // light that has been scattered many times reaches deep into the cloud: three terms, each weaker and further reaching
    float tx=!M&&r.x>max(r.y,r.z)?mix(.50,1.,max(bg_,smoothstep(.42,.16,ldir.y))):1.,L=(exp(-ts)*p0*.60+exp(-ts*.30*tx)*p1*.32+exp(-ts*.075*tx)*.17)*(1.-.45*exp(-dn*9.)*(1.-smoothstep(.2,.9,mu)));
    // daylight from the sky above and from the sea below, held back by the cloud over this point
    float ov=M?(1.-hf)*mix(.9,.35,mm_.a):r.z>=max(r.x,r.y)?m.a*(1.-hf)*cb_.z*.0021:r.y>r.x?(1.-hf)*2.2:(1.-hf)*mg*.75*smoothstep(-.3,.5,m.r);
    vec3 am=mix(dn_,up_,smoothstep(.0,.95,hf*.75+.25*(1.-dn)))*mix(1.,.50+.62*exp(-ov*1.05),.85)*(.80+.20*exp(-ts*.5))*(M||r.y>r.x?1.:mix(.74+.52*low_,1.,smoothstep(.05,.6,hf))); // undersides are never one even grey
    // under a closed grey sky the light comes through unevenly: thick rolls are dark, thin places between them pale, torn shreds hang below
    if(ga>.02&&T>.06){vec4 e=textureLod(n3,vec3(p.x*.8+p.y*.25,h*1.5-evo*.3,p.y)/7300.,max(lod-5.8,0.)),e2=textureLod(n3,vec3(p.y,h*1.4,p.x)/2300.+.4,max(lod-4.2,0.));float u=smoothstep(.34,.70,e.a*.5+e.r*.25+e2.r*.25);am*=mix(1.,mix(.60,1.34,u),ga*mix(.55,1.,clamp(storm+rain,0.,1.))*(1.-.45*cq.y));}
    vec3 sc=sunl(h)*(1.-.9*ga);float ul=mix(undl,1.,smoothstep(1700.,4300.,h));vec3 c=am+sc*L+glow*(.20*(1.-hf))*(.5+.5*af)*ul+after*ul*(1.-.6*ga)*(.03+.35*af*af*af)*(1.-.5*hf)*(exp(-ts*.5)*.8+.2);
    // THE SUN AT OR BELOW THE HORIZON lights the clouds from the side and from below: lower sides and edges towards it glow, what stands behind other cloud stays violet
    if(tw_&&!M&&und.r*ul*T>.012){vec2 s_=normalize(sun.xz+1e-4);float qs_=0.;for(int k=0;k<2;k++){vec2 e1=p+s_*(k==0?230.:900.);float h1=h-(k==0?80.:150.);vec4 r1=rough_(cmp(e1,h1),e1,h1);if(most(r1)>-.42)qs_+=dens(r1,e1,h1,lod+2.+float(k),false)*(k==0?1.1:1.6);}
     float n_=textureLod(n3,vec3(p.x,h*1.6,p.y)/2300.,max(lod-4.,0.)).a;
     c+=und*ul*(1.-ga)*(.30+1.05*smoothstep(.30,.72,n_))*exp(-qs_)*(.34+.66*af*af)*(1.05-.70*hf)*(1.-.35*exp(-dn*6.));}
    if(lowS>0.&&h>3000.)c+=sc*3.2*lowS*smoothstep(3000.,4600.,h)*(1.05-.75*hf)*(.30+.55*af*af)*(.45+.55*(1.-dn))*exp(-ts*.035); // the Sun, already set down here, shines on the undersides up there
    float w=T*a;acc+=w*c;wt+=w*t;ws+=w;if(M||r.y>r.x)wm+=w;T*=1.-a;}
   // clear air between the billows: longer steps, the further out the longer
   else if(near_<1){st=(48.+max(-ins,0.)*420.)*SK+.007*t*SK;lng=st;}
   t+=st;}}
  if(T<.03){float k=1./(1.-T);acc*=k;ws*=k;wt*=k;wm*=k;T=0.;} // the last three parts in a hundred look like the rest
  if(ws>0.){float tm=wt/ws,e_=mix(62000.,107000.,wm/ws),f=exp(-hzo(cy,hgt(cy,dy,tm),tm))*(1.-smoothstep(e_*.72,e_,tm));acc=mix(air_*ws,acc,f);}acc+=rn_;
  #ifdef SHEETS
  if(T>.02&&dy>.012){float ph=.42+.16*p1;vec3 ice=mix(up_,vec3(dot(up_,vec3(.33))),.3)*.9+sunl(11000.)*(1.-.9*ga)*ph*(1.+.9*smoothstep(.09,-.01,ldir.y))+glow*.35*undl+(after*.6+und*.3)*(.35+1.1*af*af);
   // CIRRUS: ice falling out of small heads far above. The wind there is faster than below, so each trail is drawn out into a long bent thread: three slanting samples, each lower and further behind
   if(hq.x>.01&&cy<hq.y-900.){float A=0.,tm=0.;for(int i=0;i<3;i++){float hh_=hq.y-float(i)*330.,t=2.*(hh_-cy)/(dy+sqrt(dy*dy+4.*KR*(hh_-cy)));vec2 p=cameraPosition.xz+d.xz*t-cofh,r=vec2(dot(p,hdir),dot(p,vec2(-hdir.y,hdir.x)));float l=log2(max(t*PXA,1.));r.x+=float(i)*float(i+1)*420.;
     vec2 b=textureLod(ntex,r/91000.,1.).rg-.5,b2=textureLod(ntex,r/vec2(37000.,29000.)+.4,2.).rg-.5;r+=vec2(b.y*6000.,b.x*12000.+b2.x*2600.);
     float pa=textureLod(ntex,r/vec2(103000.,47000.)+.17,0.).g*.55+textureLod(ntex,r/vec2(39000.,12500.),1.).r*.45,fi=textureLod(ntex,r/vec2(27000.,2100.),max(l-3.2,0.)).r*.46+textureLod(ntex,r/vec2(11000.,760.)+.6,max(l-1.8,0.)).g*.33+textureLod(ntex,r/vec2(4700.,290.)+.1,max(l-.7,0.)).r*.21;
     float k=smoothstep(.70-.42*hq.x,1.02-.36*hq.x,pa),a=k*smoothstep(.40,.86,fi*.82+k*.24);a=(a*.60+k*k*.07)*(i==0?.62:i==1?.42:.26)*(1.-smoothstep(62000.,128000.,t))*exp(-hzo(cy,9600.,t));A+=(1.-A)*a;tm+=t/3.;}
    acc+=T*A*ice;wt+=T*A*tm;ws+=T*A;T*=1.-A;}
   // CIRROSTRATUS: a thin milky veil above everything, hardly to be seen by day, but it takes the last light of the evening
   if(hq.z>.01&&cy<hq.w-900.){float t=2.*(hq.w-cy)/(dy+sqrt(dy*dy+4.*KR*(hq.w-cy)));vec2 p=cameraPosition.xz+d.xz*t-cofh*1.12,r=vec2(dot(p,hdir),dot(p,vec2(-hdir.y,hdir.x)));vec2 b=textureLod(ntex,r/83000.+.7,1.).rg-.5;r+=b*17000.;
    float n=textureLod(ntex,r/vec2(151000.,88000.)+.3,1.).g*.6+textureLod(ntex,r/vec2(61000.,21000.),2.).r*.28+textureLod(ntex,r/vec2(23000.,3900.),2.).g*.12,a=.26*hq.z*smoothstep(.62-.42*hq.z,.86-.20*hq.z,n)*(1.-smoothstep(70000.,150000.,t))*exp(-hzo(cy,9600.,t));acc+=T*a*ice;T*=1.-a;}
  }
  #endif
  far_=ws>.002?wt/ws:0.;return vec4(max(acc,0.),clamp(T,0.,1.));}`;
return{MAPSPAN,SPAN2,CBTOP,SHAPE,DETAIL,MAP,MAP2,LIB,MARCH}})();
