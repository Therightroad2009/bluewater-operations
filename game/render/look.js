// Last step of every frame: the scene is drawn into a buffer then this pass enlarges and
// sharpens it, adds the glow of very bright light, applies the "Caribbean Naval Cinematic" colours and the slightly darker edges.
// The scene buffer holds light far above white (half floats), so the Sun and its glitter keep their true ratio until the very end.
(function(root){
// from scene light to the colours on the screen; shared with the drops on the glass (lens.js)
const FINISH=`float luma(vec3 c){return dot(c,vec3(.2126,.7152,.0722));}
vec3 grade(vec3 c){
 float l=luma(c),mx=max(c.r,max(c.g,c.b)),mn=min(c.r,min(c.g,c.b)),chr=mx-mn,d=max(chr,1e-4);
 float h=mx==c.r?mod((c.g-c.b)/d,6.):mx==c.g?(c.b-c.r)/d+2.:(c.r-c.g)/d+4.;h*=60.;
 float colour=smoothstep(.045,.2,chr);                                   // neutral paint and foam stay neutral
 float aqua=exp(-pow((h-185.)/24.,2.))*colour,blue=exp(-pow((h-214.)/20.,2.))*colour,green=exp(-pow((h-95.)/38.,2.))*colour;
 float lit=day*(1.-.7*storm)*(1.-.6*dusk);
 // shallow water: cleaner turquoise, a little lighter; deep water: richer and a little deeper blue
 c+=vec3(-.028,.022,.004)*aqua*lit;
 c+=vec3(-.008,.006,.018)*blue*lit;
 c*=1.-.045*blue*smoothstep(.45,.15,l)*lit;
 // vegetation: take the yellow out, keep it natural
 c.r-=.022*green*smoothstep(60.,95.,h+20.)*lit;
 l=luma(c);
 c=l+(c-l)*(1.+(.10*aqua+.09*blue+.03*(1.-green))*colour*lit-.10*green-.18*storm);
 // gentle contrast around mid grey, slightly cool shadows, warm but not yellow sunlight
 vec3 s=c*c*(3.-2.*c);c=mix(c,s,.13);
 l=luma(c);
 c+=vec3(-.004,0.,.006)*(1.-smoothstep(.05,.4,l))*day;
 c*=mix(vec3(1.),vec3(1.012,1.002,.994),smoothstep(.45,.9,l)*day*(1.-storm));
 return max(c,0.);}
// filmic shoulder: bright foam, glitter and sky roll off slowly towards white, each colour for itself, so very bright light also loses colour
vec3 shoulder(vec3 c){vec3 o=max(c-.74,0.);return min(c,vec3(.74))+.26*(o/(o+.26)*.35+.65*(1.-exp(-o/.3)));}
// colours are defined up to white; light above white keeps its own strength
vec3 finish(vec3 c){float m=max(1.,max(c.r,max(c.g,c.b)));return clamp(shoulder(mix(c,grade(c/m)*m,amt)),0.,1.);}
`;
// true for a pixel that is not a number or endless. Tested on the bits, because Windows compilers remove isnan().
const BAD='float bad(vec3 c){uvec3 b=floatBitsToUint(c)&0x7f800000u;return any(equal(b,uvec3(0x7f800000u)))||any(greaterThan(abs(c),vec3(500.)))?1.:0.;}\n';
const FRAG=`${BAD}uniform sampler2D map;uniform float amt,day,dusk,storm,sharp,glow;uniform sampler2D bloom,small;uniform vec2 btx;uniform vec2 uvs,tx,css;uniform float shim,time;uniform vec4 bA,bB;uniform vec4 bR;uniform sampler2D ntex,vol,dep;uniform vec4 volk;uniform vec3 wln,hzn,gtint;uniform sampler2D gavg,gnow;varying vec2 v;
// sunlight on the water, averaged over time in glint.js (gavg), only where this pixel is sea (gnow.g)
uniform sampler2D skyt,fogt;uniform float over,fogk;
float ld(vec2 u){float z=textureLod(dep,u,0.).r*2.-1.;return 2.*volk.y*volk.z/(volk.z+volk.y-z*(volk.z-volk.y));}
// fog and light shafts from fog.js, enlarged from half size; neighbours at another distance count little. Seen from above, it lies below the clouds
vec4 fogAt(vec2 u,vec2 p){vec2 sz=vec2(textureSize(fogt,0)),x=p*sz-.5,i=floor(x),f=x-i;float d=ld(u),W=0.;vec4 s=vec4(0.);for(int k=0;k<4;k++){vec2 o=vec2(float(k&1),float(k>>1)),c=clamp((i+o+.5)/sz,.5/sz,1.-.5/sz);float w=(o.x>.5?f.x:1.-f.x)*(o.y>.5?f.y:1.-f.y)+.02;float e=ld(c*uvs);w/=.02+abs(e-d)/min(e,d);s+=textureLod(fogt,c,0.)*w;W+=w;}s/=W;
 if(over>.5){float a=textureLod(skyt,p,0.).a;s=vec4(s.rgb*a,mix(1.,s.a,a));}return s;}
uniform vec4 wet;uniform vec3 veil;uniform float lean,hy;uniform vec2 rip;
vec3 sunsea(vec2 u,vec2 p){vec2 n=textureLod(gnow,u,0.).rg;if(!(n.g>.004))return vec3(0.);vec2 h=textureLod(gavg,p,0.).rg;return gtint*clamp(h.r/max(h.g,.08),0.,12.)*min(n.g,1.)*(over>.5?textureLod(skyt,p,0.).a:1.);}
// propeller race seen through water: 1 inside a tapering band from b.xy to b.zw, 0 outside
float band(vec4 b,vec2 r){if(r.x<=0.)return 0.;vec2 k=vec2(css.x/css.y,1.),p=(v-b.xy)*k,d=(b.zw-b.xy)*k;float t=clamp(dot(p,d)/max(dot(d,d),1e-5),0.,1.),w=mix(r.x,r.y,t);return(1.-smoothstep(.45*w,w,length(p-d*t)))*(1.-.8*t);}
${FINISH}vec3 glare(vec2 q){return(textureLod(bloom,q+btx*vec2(.5,.5),0.).rgb+textureLod(bloom,q+btx*vec2(-.5,.5),0.).rgb+textureLod(bloom,q+btx*vec2(.5,-.5),0.).rgb+textureLod(bloom,q-btx*vec2(.5,.5),0.).rgb)*.25*glow;}
// beams and wash from under.js, enlarged from half size. Neighbours at a very different distance are left out, so edges of the hull stay clean.
vec4 volume(vec2 u){float d=min(ld(u),200.),w=0.;vec4 s=vec4(0.);for(int i=0;i<9;i++){vec2 o=vec2(float(i-i/3*3)-1.,float(i/3)-1.),q=clamp(u+o*tx*2.6,tx,1.-tx);float k=(i==4?1.:.8)/(.04+abs(min(ld(q),200.)-d)/d);s+=textureLod(vol,q,0.)*k;w+=k;}return s/w;}
// SOFT EDGES OF THE PICTURE, in all cameras: like a real lens, a little out of focus towards the corners. 0 in the middle, begins at about 70 % of the way to an edge, full in the corners.
// In the corners it takes up 0.5 % of the height of the picture (5 points at 1080). The interface lies above this picture and stays sharp.
vec3 rimsoft(vec2 u,vec2 lim,vec3 c){vec2 p=v*2.-1.;p*=p;float k=smoothstep(.70,1.14,sqrt(sqrt(dot(p,p))));if(k<.02)return c;vec3 s=min(c,vec3(20.));float w=1.;
 for(int i=0;i<12;i++){float a=float(i)*2.39996;vec3 g=textureLod(map,clamp(u+sqrt((float(i)+.7)/12.)*k*.0052*vec2(cos(a)*css.y/css.x,sin(a))*uvs,tx*.5,lim),0.).rgb;if(bad(g)<.5){s+=min(g,vec3(20.));w+=1.;}}return bad(c)>.5?c:s/w;}
// THE FAR AIR. Close to the horizon, and only for things more than about 2 km away, the picture is a little out of focus, up and down more than sideways,
// so the sea and the sky meet softly. The ship and everything near stays sharp, and so does LAND at any distance: its trees and houses keep every pixel.
// land_: the height above the sea of what a pixel shows, from its depth and its angle to the horizon (volk.x..: hzn, camy).
uniform vec4 shr,crs;uniform vec3 crb;uniform vec2 shz;
// the edge of the water on the glass, smooth like every free edge of water: a is the place along it
float edg(float a){return sin(a*4.3+time*1.1)*.5+sin(a*7.9-time*1.7+1.7)*.34+sin(a*15.1+time*2.3+1.9*sin(a*2.7))*.17+sin(a*31.-time*3.1+2.*sin(a*6.1))*.05;}
// the film that clings above that edge: 0 at its rim, larger inside; a.y height above the edge, B its greatest height
float tong(vec2 a,float B){float q=a.y/B;return .30+.34*sin(a.x*3.1-time*.8+1.1)+.24*sin(a.x*8.3+time*1.2+1.5*sin(a.x*2.3))+.12*sin(a.x*19.-time*1.6)-q+.10*sin(a.x*13.+q*4.+2.*sin(a.x*5.-q*2.6+time))*(1.-q*.5);}

// THE SUN IN THE EYES, while standing on the bridge (ship/bridge/glare.js): a soft, wide veil of light around the direction of the Sun, sd in camera axes, sd.w its strength.
// It has no edge and no shape of its own; the frames of the windows stand dark against it.
uniform vec4 sd;uniform vec3 sdc;uniform float sq_;vec3 dazzle(){float a=2.-2.*dot(normalize(vec3((v*2.-1.)*wet.yz,-1.)),sd.xyz),k=.46*exp(-a*22.)+.34/(1.+a*10.)+.20*exp(-a*1.5);return max(sdc*sd.w*k+(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5)-.5)*.004,0.);}
uniform float camy;bool land_(vec2 u,float d){float e=dot(hzn,vec3(u/uvs*2.-1.,1.));return d<52000.&&camy+e*d>1.2+d*.00006;}
vec3 farsoft(vec2 u,vec2 lim,vec3 c){float e=dot(hzn,vec3(v*2.-1.,1.)),k=exp(-e*e/.0006);if(k<.04)return c;float d=ld(u);if(d<1800.||land_(u,d))return c;
 vec4 s=vec4(c,1.);float st=max(tx.y,1./950.)*1.5;for(int i=0;i<8;i++){float a=float(i<4?i-4:i-3);vec2 q=clamp(u+vec2(a*(i-i/2*2==0?.5:-.5)*st*uvs.x/css.x*css.y,a*st),tx*.5,lim);float dq_=ld(q);if(dq_<1500.||land_(q,dq_))continue;vec3 g=textureLod(map,q,0.).rgb;if(bad(g)<.5&&min(g.r,min(g.g,g.b))>=0.)s+=vec4(g,1.)*exp(-a*a*.11);}
 return mix(c,s.rgb/s.w,min(k*1.3,1.)*smoothstep(1800.,6000.,d));}
// MOIST AIR. In moderate and heavy rain the drops between the camera and a thing take away contrast and a little sharpness, more with distance and in swathes that drift
// with the wind. The ship and the sea close by stay clear. wet: strength, aspect, tan of half the view, direction of the view; veil: colour of the air
vec3 moist(vec2 u,vec2 lim,vec3 c){float d=ld(u);vec2 a=(v*2.-1.)*wet.yz;float az=wet.w+atan(a.x),sky=step(50000.,d);d=min(d,2600.);
 // swathes lean with the wind (lean), are strongest low down and fade upwards
 float y=(v.y-hy)*2.*wet.z,x=az+y*lean;float n=textureLod(ntex,vec2(x*1.1,.13+y*.34)+rip*.0011,2.6).r*.55+textureLod(ntex,vec2(x*2.7,.57+y*.75)+rip*.0023,2.2).g*.45,g=mix(.5,smoothstep(.26,.74,n),sky>.5?.55*exp(-max(y,0.)*3.):1.);
 float k=wet.x*(1.-exp(-max(d-35.,0.)*(.00045+.0011*g)))*(1.-.45*sky);vec3 s=vec3(0.);vec2 o=vec2(tx.x,tx.y)*(1.+2.2*k*uvs.y/tx.y/950.);
 if(k>.02){float l=ld(u),n=0.;for(int i=0;i<4;i++){vec2 q=clamp(u+vec2(i==0||i==2?o.x:-o.x,i==0||i==3?o.y:-o.y),tx*.5,lim);float e=ld(q);if(min(e,l)<1200.&&abs(e-l)>.35*min(e,l))continue;s+=textureLod(map,q,0.).rgb;n+=1.;} // the ship does not smear into the sky beside her
  if(n>0.){s/=n;if(bad(s)<.5)c=mix(c,min(s,c+.25),clamp(k*1.6,0.,.75));}}
 return mix(c,veil*(.94+.12*g),k*.62);}
// SOFT EDGES ON THE SHIP. Four samples a pixel leave small steps on hard edges and fittings. Only on the ship, and only where a pixel stands out from its neighbours,
// it takes over up to half of the neighbour across the edge. Flat plating, text and everything that is not the ship stay as they are.
vec3 soften(vec2 u,vec2 lim,vec3 c){vec2 a=vec2(tx.x,0.),b=vec2(0.,tx.y),uw=min(u+a,lim),ue=max(u-a,tx*.5),un=min(u+b,lim),us=max(u-b,tx*.5);
 float d=min(ld(u),min(min(ld(uw),ld(ue)),min(ld(un),ld(us))));if(d<shz.x||d>shz.y||camy+dot(hzn,vec3(u/uvs*2.-1.,1.))*d<1.5)return c;
 vec3 W=textureLod(map,uw,0.).rgb,E=textureLod(map,ue,0.).rgb,N=textureLod(map,un,0.).rgb,S=textureLod(map,us,0.).rgb,k=vec3(.3,.55,.15);
 vec4 l=min(vec4(dot(W,k),dot(E,k),dot(N,k),dot(S,k)),1.);float m=min(dot(c,k),1.),hi=max(m,max(max(l.x,l.y),max(l.z,l.w))),lo=min(m,min(min(l.x,l.y),min(l.z,l.w))),q=hi-lo;if(!(q>max(.035,hi*.09)))return c;
 float t=clamp(abs(dot(l,vec4(.25))-m)/q,0.,1.);t=smoothstep(0.,1.,t);t*=t*.62;
 bool h=abs(l.z+l.w-2.*m)>abs(l.x+l.y-2.*m);vec3 o=h?(abs(l.z-m)>abs(l.w-m)?N:S):(abs(l.x-m)>abs(l.y-m)?W:E);
 vec3 r=mix(c,o,t);r=mix(r,(W+E+N+S+c)*.2,.22*smoothstep(.1,.4,q));return bad(r)>.5?c:r;}
// MOTION BLUR of a turning head (ui/walkcam.js): mbw is the turn during the time the eye needs, in camera axes, mbt the half size of the view. Longer in the picture where the turn moves it more
uniform vec3 mbw;uniform vec2 mbt;
vec3 streak(vec2 u,vec2 lim,vec3 c){vec3 r=vec3((v*2.-1.)*mbt,-1.),q=r+cross(mbw,r);vec2 d=(q.xy/-q.z-r.xy)/mbt*.5;float l=length(d*vec2(1.,css.y/css.x));if(l<.0007)return c;d*=min(1.,.045/l)*uvs;
 float j=fract(52.9829*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))));vec3 s=vec3(0.);float w=0.;for(int i=0;i<10;i++){vec3 g=textureLod(map,clamp(u+d*((float(i)+j)/10.-.5),tx*.5,lim),0.).rgb;if(bad(g)<.5){g=min(g,vec3(20.));s+=g;w+=1.;}}return w>0.?mix(c,s/w,smoothstep(.0007,.0035,l)):c;}
void main(){vec2 u=v,lim=uvs-tx*.5;float wt=1.;
 // the waterline on the glass: a thin film of water climbs it and bends the picture
 vec2 wn=vec2(0.,-1.),pH=v*css/css.y;float bz=0.,wb=1.; // wb: half the height of the soft band along that line
 if(volk.w>.5){wn=normalize(wln.xy+1e-9);wt=dot(vec3(v*uvs/tx,1.),wln)/max(length(wln.xy),1e-7)*css.y*tx.y;
  // the edge of the water on the glass: never a ruled line. It swells and tears, more the faster it passes; the picture on both sides is drawn along with it
  float a=dot(pH,vec2(-wn.y,wn.x)),w_=crs.w*css.y,h0_,am=.72+.38*sin(a*1.7+time*.5+.6),k;
  {vec2 b_=vec2(css.x/css.y,1.),q1=mix(pH,b_-pH,step(0.,wn))/max(abs(wn),1e-4),q2=mix(b_-pH,pH,step(0.,wn))/max(abs(wn),1e-4);float r_=wt/css.y,m_=1.7*crs.w;
   am*=smoothstep(0.,m_,r_+min(q1.x,q1.y))*smoothstep(0.,m_,min(q2.x,q2.y)-r_);} // at the border of the picture there is nothing behind the edge to show, so it calms down there
  wt+=clamp(edg(a)*am,-1.1,1.1)*w_;h0_=wt/css.y; /* measured from the moved edge, so exactly there each side meets its own side */
  // away from the edge the bend changes sideways too, so the lines in the picture do not all copy the edge
  k=exp(-h0_*h0_/pow(.02+1.7*crs.w,2.));u+=wn*clamp(edg(a+h0_*1.6)*am,-1.1,1.1)*w_*k/css;// right at the glass the picture shows slivers of sea seen edge-on, blown up into teeth: both sides look a little past them
   float P_=(wt>0.?.03:.012)*css.y;k=exp(-wt*wt/(P_*P_*1.3));u+=wn*sign(wt)*k*P_/css;}
 if(volk.w>.5){float a=dot(pH,vec2(-wn.y,wn.x));wb=css.y*.0125*(1.+.30*sin(a*3.7+time*.7)+.18*sin(a*9.1-time*1.1));}
 bool uw=volk.x>.5&&(volk.w<.5||wt>0.);
 if(crb.x>.0005){ // THE SWIRL: smooth folds of a film of water that slides over the glass, bends the picture a little and slowly thins out (under.js, CB)
  vec2 q=pH+vec2(0.,crb.z*.5),b_=vec2(sin(q.x*5.2+1.6*sin(q.y*2.6+pH.x*2.)+1.3),sin(q.y*3.9+1.4*sin(q.x*4.1)+.4));
  u+=(b_*vec2(.62,.5)+vec2(sin(q.x*12.+1.7*b_.y+q.y*3.),sin(q.y*8.+2.1*b_.x+q.x*6.))*vec2(.16,.13))*crb.x*vec2(css.y/css.x,1.)*.024;}
 if(crs.x>0.){
  // a few bubbles carried down with the eye, rising out of the picture
  if(uw&&crs.z>0.&&crs.y<2.4){for(int i=0;i<2;i++){float z=i==0?5.5:11.,t_=crs.y*(1.5-.5*crs.y*.5);vec2 q=pH*z+vec2(sin(pH.y*9.+time*3.)*.05,-t_*z*(i==0?.62:.45)),c_=floor(q),h_=fract(sin(vec2(dot(c_,vec2(127.1,311.7)),dot(c_,vec2(269.5,183.3)))+float(i)*7.)*43758.5),g_;float r_=.045+.2*h_.x*h_.x*h_.y;
   q-=c_+.5+(h_-.5)*.44;g_=q/r_;float d_=dot(g_,g_);if(fract(h_.x*7.3+h_.y*3.1)<min(1.,crs.x*1.6)*(i==0?.12:.18)*smoothstep(1.5,.7,crs.y*max(crs.z,.63))&&d_<1.){u-=g_*d_*.05*vec2(css.y/css.x,1.);bz=max(bz,.35+.65*d_*d_)*1.;bz*=g_.y>.25&&g_.x<.2&&d_<.62&&d_>.2?-1.:1.;}}}}
 if(shim>.01){float m=max(band(bA,bR.xy),band(bB,bR.zw))*shim;if(m>.003){vec2 q=v*vec2(css.x/css.y,1.);u+=(textureLod(ntex,q*.55+vec2(time*.05,-time*.21),2.).ba+textureLod(ntex,q*1.3-vec2(time*.17,time*.09),1.).ba-1.)*m*.02;}}u=(1.-abs(1.-abs(u)))*uvs;vec3 src=texture2D(map,clamp(u,tx*.5,lim)).rgb;
 if(crb.y>.004){vec3 s_=min(src,vec3(2.));float a_=6.2832*fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5);for(int i=0;i<14;i++){float g_=float(i)*2.39996+a_*.15;s_+=min(textureLod(map,clamp(u+sqrt((float(i)+.5)/14.)*crb.y*.0065*vec2(cos(g_)*css.y/css.x,sin(g_))*uvs,tx*.5,lim),0.).rgb,vec3(2.));}src=mix(src,s_/15.,min(1.,crb.y*8.));} // the eye out of focus for a moment while the water runs off (under.js, CB)
 // THE SOFT BAND between air and water (Alcon's wish): lens and water touch there, so nothing is in focus. Both sides are mixed from the same places across the line, and so there is no line between them
 float kb=0.;vec3 sb=vec3(0.);if(volk.w>.5&&abs(wt)<wb*2.){float k=1.-smoothstep(wb*.5,wb*2.,abs(wt)),j=fract(52.9829*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))))-.5,W_=0.;vec3 s_=vec3(0.);vec2 m_=mix(v*uvs,u,.35*smoothstep(0.,wb,abs(wt)));
  for(int i=0;i<16;i++){float t_=(float(i)+.5+j*.8)/8.-1.,g_=exp(-t_*t_*1.6);vec3 q=textureLod(map,clamp(m_+(wn*t_*1.9+vec2(-wn.y,wn.x)*sin(float(i)*2.4)*.35)*wb/css*uvs,tx*.5,lim),0.).rgb;if(bad(q)<.5){s_+=min(q,vec3(4.))*g_;W_+=g_;}}if(W_>0.){kb=k;sb=s_/W_;}}
 if(kb<1.)src=rimsoft(u,lim,src);src=mix(src,sb,kb);bool turn_=mbt.x>0.;if(turn_)src=streak(u,lim,src);
 if(bad(src)>.5)src=textureLod(small,u/uvs,0.).rgb; // a broken pixel takes the colour of its surroundings

 if(sharp>0.&&crb.y<=.004){vec3 a=texture2D(map,min(u+vec2(tx.x,0.),lim)).rgb,b=texture2D(map,max(u-vec2(tx.x,0.),tx*.5)).rgb,e=texture2D(map,min(u+vec2(0.,tx.y),lim)).rgb,f=texture2D(map,max(u-vec2(0.,tx.y),tx*.5)).rgb;
  vec3 lo=min(src,min(min(a,b),min(e,f))),hi=max(src,max(max(a,b),max(e,f)));src=clamp(src+(src*4.-a-b-e-f)*sharp,lo,hi);}

 if(!turn_&&volk.x<.5&&shz.y>0.&&all(greaterThan(v,shr.xy))&&all(lessThan(v,shr.zw)))src=soften(min(u,lim),lim,src);
 vec3 sg_=sunsea(min(u,lim),u/uvs);if(volk.x>.5)src+=sg_;
 if(volk.x>.5){vec4 q=volume(min(u,lim));if(volk.w>.5)q=mix(vec4(0.,0.,0.,1.),q,smoothstep(-wb,wb,wt));src=max(src*q.a+q.rgb,0.);}

 if(volk.x<.5){src=farsoft(min(u,lim),lim,src)+sg_;if(wet.x>.01)src=moist(min(u,lim),lim,src);}
 if(fogk>.5&&(volk.x<.5||volk.w>.5)){vec4 q=fogAt(min(u,lim),u/uvs);if(volk.w>.5)q=mix(q,vec4(0.,0.,0.,1.),smoothstep(-wb,wb,wt));src=max(src*q.a+q.rgb,0.);} // never on the part of the picture that is under water
 vec3 c;if(volk.x>.5){ // UNDER WATER. The turquoise and blue boost of grade() is meant for the sea from above; here it would paint the water neon, so most of it is left out.
  // Light much brighter than the rest pales towards white, as on film and in the eye, instead of turning into a pure cyan.
  vec3 s=src+glare(u/uvs);float l=dot(s,vec3(.12,.56,.32));s=mix(s,vec3(.93,1.,1.02)*max(l,.86*max(s.g,s.b)),.88*smoothstep(.55,1.4,l));s=max(mix(vec3(dot(s,vec3(.2,.5,.3))),s,1.04),0.);
  float m=max(1.,max(s.r,max(s.g,s.b))),wk=volk.w>.5?1.-smoothstep(-wb*1.5,wb*1.5,wt):0.;c=clamp(shoulder(mix(s,grade(s/m)*m,amt*(.25+.75*wk))),0.,1.);
 }else{vec3 s=src+glare(u/uvs);s*=1.-sq_;if(sd.w>.0005)s+=dazzle();c=finish(s);}
 if(volk.w>.5){float a=wt/wb;c*=1.-.14*exp(-a*a*1.4);c+=vec3(.05,.065,.065)*day*exp(-(a-.7)*(a-.7)*3.);} // a little shade in the band and a little light below it, both as soft as the band itself
 if(volk.x>.5)c+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5)-.5)/170.; // breaks up bands in smooth water
 if(bz!=0.)c=bz<0.?c+(.18+.3*c)*day:c*mix(1.08,.62,bz*bz);
 // THE BODY OF THE WATER above that edge: tongues of water that cling to the glass. Each bends what is behind it and shows the light water from below
 if(volk.w>.5&&wt<0.){float B=.02+1.05*crs.w,h=-wt/css.y;if(h<B*1.5){vec2 a=vec2(dot(pH,vec2(-wn.y,wn.x)),h);float f=tong(a,B);if(f>0.){float e=.004,m=smoothstep(0.,.07,f);vec2 g=clamp(vec2(tong(a+vec2(e,0.),B)-f,tong(a+vec2(0.,e),B)-f)/e*.045,-1.,1.);
   vec2 o=(vec2(-wn.y,wn.x)*g.x-wn*g.y)*vec2(css.y/css.x,1.);vec3 A=finish(textureLod(map,min(abs(u-o*.07*uvs),lim),0.).rgb),W=finish(textureLod(small,1.-abs(1.-abs(v+wn*(h+.05+.06*crs.w)/vec2(css.x/css.y,1.)-o*.05)),0.).rgb);
   float rim=1.-smoothstep(.03,.30,f),up=clamp(-dot(normalize(vec2(-wn.y,wn.x)*g.x-wn*g.y+1e-5),vec2(-.35,.94)),-1.,1.);vec3 w=mix(A,W,.5*smoothstep(1.1,.05,h/B)*(1.-.4*rim))*(1.-.34*rim*max(up,0.));w+=(.05+.5*finish(textureLod(small,vec2(v.x,.9),0.).rgb))*rim*pow(max(-up,0.),3.)*.8;c=mix(c,w,m*.92*smoothstep(.2*wb,1.8*wb,-wt));}}}
 if(crs.x>0.)c*=1.+(crs.z>0.?-.20:.13)*min(crs.x,1.)*(uw||crs.z<0.?1.:0.); // the eye needs a moment to get used to the other light
 vec2 p=vec2(v.x,1.-v.y)*css;
 vec2 m=smoothstep(vec2(-130.),vec2(150.),min(p,css-p));c*=1.-.267*(1.-m.x*m.y);
 gl_FragColor=vec4(c,1.);}`;
if(typeof module!=='undefined'){module.exports={FRAG};return}
// The look is always on. 1 was the old default; the slider went to 1.4. A little below 1 keeps room before colours clip.
const STRENGTH=.92;
root.LOOK=function(R,U){const size=new THREE.Vector2();
 const u={map:{value:null},amt:{value:STRENGTH},day:U.day,dusk:U.dusk,storm:U.storm,sharp:{value:0},uvs:{value:new THREE.Vector2(1,1)},tx:{value:new THREE.Vector2()},css:{value:new THREE.Vector2()},bloom:{value:null},small:{value:null},btx:{value:new THREE.Vector2()},glow:{value:0},shim:{value:0},time:U.t,ntex:U.ntex,bA:{value:new THREE.Vector4()},bB:{value:new THREE.Vector4()},bR:{value:new THREE.Vector4()},vol:{value:null},dep:{value:null},volk:{value:new THREE.Vector4(0,1,2,0)},wln:U.w_line,gtint:{value:null},gavg:{value:null},gnow:{value:null},skyt:U.skyt,fogt:{value:null},fogk:{value:0},shr:{value:new THREE.Vector4()},shz:{value:new THREE.Vector2()},crs:{value:new THREE.Vector4()},crb:{value:new THREE.Vector3()},over:U.over,rip:U.rip,wet:{value:new THREE.Vector4()},lean:{value:0},hy:{value:.5},veil:{value:new THREE.Vector3()},hzn:{value:new THREE.Vector3(0,0,9)},camy:{value:0},mbw:{value:new THREE.Vector3()},mbt:{value:new THREE.Vector2()},sd:{value:new THREE.Vector4()},sq_:{value:0},sdc:{value:new THREE.Vector3()}};
 // one smoothed buffer only: the canvas itself no longer smooths edges a second time
 let buf=null,smp=0;const make=n=>{buf&&buf.dispose();smp=n;
  // Depth only, 24 bit, WITHOUT stencil. On Windows the browser joins a smoothed picture that has a stencil part through the processor: 8 ms a picture on an RX 6600.
  buf=new THREE.WebGLRenderTarget(2,2,{type:THREE.HalfFloatType,samples:n,stencilBuffer:false,depthTexture:new THREE.DepthTexture(2,2,THREE.UnsignedIntType)});u.dep.value=buf.depthTexture;buf.scissorTest=true;u.map.value=buf.texture};make(4);
 const scene=new THREE.Scene(),cam=new THREE.OrthographicCamera(-1,1,1,-1,0,1);
 const quad=new THREE.Mesh(new THREE.PlaneGeometry(2,2),new THREE.ShaderMaterial({uniforms:u,depthTest:false,depthWrite:false,vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:FRAG}));
 quad.frustumCulled=false;scene.add(quad);scene.name='Final picture';
 // GLOW. The picture is taken down to 1/4, then only the light above white goes on to 1/8 ... 1/128 and comes back up, each size a wider glow.
 // About a tenth of the pixels of one full-screen pass. The strength follows from how bright the light really is, not from a slider.
 const N=6,HF={type:THREE.HalfFloatType,depthBuffer:false,minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter},dn=[],up=[];for(let i=0;i<N;i++){dn.push(new THREE.WebGLRenderTarget(2,2,HF));up.push(i&&i<N-1?new THREE.WebGLRenderTarget(2,2,HF):null)}
 const VS='varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',g2=new THREE.PlaneGeometry(2,2),mk=(un,fs)=>{const m=new THREE.Mesh(g2,new THREE.ShaderMaterial({uniforms:un,depthTest:false,depthWrite:false,vertexShader:VS,fragmentShader:fs})),q=new THREE.Scene();m.frustumCulled=false;q.add(m);PASSES.push(q);return q};
 const glint=GLINT(R,U,()=>buf,(un,fs)=>{const s=mk(un,fs);s.name='Sunlight smoothing';return()=>R.render(s,cam)});u.gtint=glint.tint;u.gavg=glint.tex;u.gnow=glint.full;
 const bu={fogt:u.fogt,fogk:u.fogk,over:u.over,skyt:u.skyt,gavg:glint.tex,gtint:glint.tint,map:{value:null},low:{value:null},tx:{value:new THREE.Vector2()},ltx:{value:new THREE.Vector2()},uvs:u.uvs,mode:{value:0},w:{value:.5}};
 const down=mk(bu,BAD+`uniform sampler2D map,gavg,skyt,fogt;uniform float over,fogk;uniform vec3 gtint;uniform vec2 tx,uvs;uniform float mode;varying vec2 v;vec3 T(vec2 o){vec2 q=v+o*tx;vec3 c=textureLod(map,mode<.5?min(q,1.)*uvs:q,0.).rgb;return bad(c)>.5?c:min(c,vec3(200.));}
  void main(){vec3 c;if(mode<.5){ // broken pixels are left out, and one very bright pixel alone counts less, so nothing small can flash into a wide glow
   vec4 s=vec4(0.);for(int i=0;i<4;i++){vec3 k=T(vec2(i<2?-1.:1.,i==0||i==2?-1.:1.));if(bad(k)<.5){float w=1./(1.+.25*max(k.r,max(k.g,k.b)));s+=vec4(k,1.)*w;}}c=s.w>0.?s.rgb/s.w:vec3(0.);c+=gtint*clamp(textureLod(gavg,v,0.).r,0.,12.)*(over>.5?textureLod(skyt,v,0.).a:1.)*1.7;if(fogk>.5){vec4 q=textureLod(fogt,v,0.);c=c*q.a+q.rgb;}} // the sunlight on the water glows a little more than its smoothed brightness says: the points it is made of were brighter

  
   else{vec3 e=T(vec2(-1.,-1.))+T(vec2(1.,-1.))+T(vec2(-1.,1.))+T(vec2(1.,1.)),a=T(vec2(-2.,-2.))+T(vec2(2.,-2.))+T(vec2(-2.,2.))+T(vec2(2.,2.)),b=T(vec2(0.,-2.))+T(vec2(0.,2.))+T(vec2(-2.,0.))+T(vec2(2.,0.));c=e*.125+a*.03125+b*.0625+T(vec2(0.))*.125;
    if(mode<1.5){float l=max(c.r,max(c.g,c.b)),k=clamp(l-.85,0.,.4);k=k*k/1.6;c*=max(l-1.05,k)/max(l,1e-3);}} // threshold at white, with a soft knee
   gl_FragColor=vec4(c,1.);}`);
 const rise=mk(bu,`uniform sampler2D map,low;uniform vec2 ltx;uniform float w;varying vec2 v;vec3 T(vec2 o){return textureLod(low,v+o*ltx,0.).rgb;}
  void main(){vec3 s=T(vec2(0.))*4.+(T(vec2(1.,0.))+T(vec2(-1.,0.))+T(vec2(0.,1.))+T(vec2(0.,-1.)))*2.+T(vec2(1.,1.))+T(vec2(-1.,1.))+T(vec2(1.,-1.))+T(vec2(-1.,-1.));gl_FragColor=vec4(mix(textureLod(map,v,0.).rgb,s/16.,w),1.);}`);
 down.name=rise.name='Glow';const bloomPass=()=>{const mist=U.mist.value;let src=buf.texture;bu.tx.value.set(1/L.w,1/L.h);for(let i=0;i<N;i++){const t=dn[i];bu.map.value=src;bu.mode.value=Math.min(i,2);R.setRenderTarget(t);R.render(down,cam);src=t.texture;bu.tx.value.set(1/t.width,1/t.height)}
  // haze scatters light further from its source: more weight on the wide sizes
  bu.w.value=.62+.12*mist;let lo=dn[N-1];for(let i=N-2;i>0;i--){bu.map.value=dn[i].texture;bu.low.value=lo.texture;bu.ltx.value.set(1/lo.width,1/lo.height);R.setRenderTarget(up[i]);R.render(rise,cam);lo=up[i]}
  u.bloom.value=lo.texture;u.small.value=dn[0].texture;u.btx.value.set(1/lo.width,1/lo.height);u.glow.value=L.glow?.55+.35*mist:0};
 const lens=LENS({R,uniforms:{amt:u.amt,day:u.day,dusk:u.dusk,storm:u.storm},finish:'uniform float amt,day,dusk,storm;\n'+FINISH});
 const gt=new THREE.Vector3(),L={lens,glint,glow:true,smear:true,drops:true,scale:1,w:2,h:2,shimmer(a){u.shim.value=a},band(k,b,r0,r1){const R4=u.bR.value;if(!b)r0=r1=0;else u[k?'bB':'bA'].value.set(...b);if(k){R4.z=r0;R4.w=r1}else{R4.x=r0;R4.y=r1}},samples(n){if(n!==smp)make(n)},
  // the Sun in the eyes: direction in camera axes, colour, strength
  squint(k){u.sq_.value=k},
  dazzle(d,c,k){u.sd.value.set(d.x,d.y,d.z,k);u.sdc.value.copy(c)},
  // turn of the head during the blur time (x, y, z about the axes of the camera), or null
  blur(w,c){if(!w||!L.smear){u.mbt.value.set(0,0);return}u.mbw.value.set(w.x,w.y,w.z);const p=c.projectionMatrix.elements;u.mbt.value.set(1/p[0],1/p[5])},
  // size of the picture this frame; the buffer keeps its full size, so a change costs nothing
  size(){R.getDrawingBufferSize(size);if(buf.width!==size.x||buf.height!==size.y)buf.setSize(size.x,size.y);L.w=Math.max(2,Math.round(size.x*L.scale));L.h=Math.max(2,Math.round(size.y*L.scale));
   buf.viewport.set(0,0,L.w,L.h);buf.scissor.set(0,0,L.w,L.h);buf.scissorTest=true;u.uvs.value.set(L.w/size.x,L.h/size.y);u.tx.value.set(1/size.x,1/size.y);dn.forEach((t,i)=>{const d=4<<i,a=Math.max(2,Math.ceil(L.w/d)),b=Math.max(2,Math.ceil(L.h/d));if(t.width!==a||t.height!==b){t.setSize(a,b);up[i]&&up[i].setSize(a,b)}});u.sharp.value=L.scale<.97?.16:0;R.getSize(u.css.value)},
  // water: from under.js. any: some of the picture is under water, all: all of it
  render(sc,c,after,water){L.sea&&L.sea(c,L.w,L.h);R.setRenderTarget(buf);R.render(sc,c);after();{const s=U.sun.value.y,q=(a,b,x)=>{x=Math.max(0,Math.min(1,(x-a)/(b-a)));return x*x*(3-2*x)},k=.4*(1-q(.02,.45,s))*q(-.06,-.01,s),l=U.keyc.value,g=l.x*.3+l.y*.6+l.z*.1;{const n=.45*q(.25,.6,s);gt.set(l.x+(g*1.12-l.x)*k,l.y+(g*.98-l.y)*k,l.z+(g*.8-l.z)*k);gt.x+=(g*.97-gt.x)*n;gt.y+=(g*1.01-gt.y)*n;gt.z+=(g*1.04-gt.z)*n} /* a low Sun a little warmer, a high Sun nearly white */glint.resolve(c,L.w,L.h,u.uvs.value,buf.depthTexture,gt)}const on=water&&water.any;if(water&&water.cross){u.crs.value.copy(water.cross);u.crb.value.copy(water.film)}u.volk.value.set(on?1:0,c.near,c.far,on&&!water.all?1:0);u.vol.value=on?water.volume(buf.depthTexture,L.w,L.h):null;{const t=L.fog&&!(water&&water.all)?L.fog.draw(buf.depthTexture,L.w,L.h):null;u.fogt.value=t;u.fogk.value=t?1:0}{const m=c.matrixWorld.elements,p=c.projectionMatrix.elements;u.camy.value=c.position.y;shipBox(c);{const w=Math.max(0,Math.min(1,(U.rain.value-.12)/.88)),h=U.hor.value,k=U.deck.value,g=Math.min(1,U.gloom.value/.9);u.wet.value.set(w*(2-w)*.95,1/p[0],1/p[5],Math.atan2(-m[8],m[10]));{const f=-m[9]/Math.hypot(m[8],m[10],1e-6),W_=U.wdir.value;u.hy.value=.5-f*p[5]*.5;u.lean.value=-Math.max(-.9,Math.min(.9,(W_.x*m[0]+W_.y*m[2])*(U.wkn?U.wkn.value:15)*.022))}u.veil.value.set(h.x*(1-g)+k.x*1.03*g,h.y*(1-g)+k.y*1.03*g,h.z*(1-g)+k.z*1.03*g)}u.hzn.value.set(m[1]/p[0],m[5]/p[5],-m[9])}bloomPass();R.setRenderTarget(null);R.render(scene,cam);if(!on&&L.drops)lens.draw(cam,dn[0].texture,size.y)}};
 // where the ship is in the picture (corners of a box round it) and how far away its nearest and farthest points are
 const bp=new THREE.Vector3();function shipBox(c){const h=U.hullp.value,r=u.shr.value.set(9,9,-9,-9);let a=1e9,b=-1e9;for(let i=0;i<8;i++){const X=i&1?57:-57,Z=i&2?9:-9;bp.set(h.x+h.z*X-h.w*Z,i&4?34:-2,h.y+h.w*X+h.z*Z).applyMatrix4(c.matrixWorldInverse);const d=-bp.z;a=Math.min(a,d);b=Math.max(b,d);if(d>c.near){bp.applyMatrix4(c.projectionMatrix);const x=bp.x*.5+.5,y=bp.y*.5+.5;r.x=Math.min(r.x,x);r.y=Math.min(r.y,y);r.z=Math.max(r.z,x);r.w=Math.max(r.w,y)}}if(a<=c.near)r.set(-1,-1,2,2);u.shz.value.set(a,b<900?b:0)}
 return L};
})(typeof window!=='undefined'?window:globalThis);
