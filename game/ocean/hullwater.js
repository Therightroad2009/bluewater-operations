// THE SHIP MOVES THE WATER. One model for everything the hull does to the sea around it. Visual only: it reads the ship's motion and the
// drawn waves and gives nothing back to the physics.
//
// 1 CONTACT  Stations along the whole waterline, port and starboard. At each one: where the drawn wave meets the real hull shape, and how fast
//            hull and water push against each other there (ship speed x hull angle + rise of the water x flare + wave water running sideways
//            into the plating + the ship's own sway, yaw and heave).
// 2 WATER    A 256 m square of water around the ship, 0.5 m cells, solved on the graphics card as a small wave equation. The push at the hull
//            raises or lowers the water beside it; the hull is a wall. Bow wave, trough along the sides, the hollow behind the transom, waves
//            thrown back from the weather side and calmer water in the lee all come out of that one rule. The result is added to the drawn sea.
// 3 FOAM     The same square, 0.25 m cells. White water is made where the hull pushes hard, where a wave of part 2 is steep enough to break,
//            where the hull side rubs, behind the propellers and where spray falls back. It is carried by the moving water, stretched, torn by
//            eddies, and dissolves unevenly.
// 4 IMPACTS  When the water running into a stretch of plating reaches its peak, that stretch throws one burst: height from the speed of that blow.
//            No blow, no burst; nothing runs on a timer.
// EST: strengths are tuned by eye against photographs. The wave equation has one wave speed for all lengths, real deep water has not.
(function(root){
const cl=(v,l=0,h=1)=>Math.max(l,Math.min(h,v)),mix=(a,b,t)=>a+(b-a)*t;
const AX=[];for(let x=-52;x<16;x+=4)AX.push(x);
// stations aft of the bow system; same record as contact() in bowspray.js
const mid=(B,keel)=>{const S=[];for(const side of[-1,1])for(const x of AX)S.push({side,x,yl:0,rate:0,wet:0,on:false,first:true,wr:0,vn:0,e:0,ux:0,uz:0});
 return{S,update(dt,p,u,flow){const{fx,fz}=p,k=Math.min(1,dt/.07);
  for(const s of S){const lat=s.side*Math.max(.4,B(s.x,cl(s.yl,-3,4))),wx=p.x+fx*s.x-fz*lat,wz=p.z+fz*s.x+fx*lat;s.eta=flow(wx,wz);s.ux=flow.ux;s.uz=flow.uz;s.wx=wx;s.wz=wz;const yl=s.eta-(p.h+s.x*p.pitch+lat*p.roll);
   if(s.first){s.first=false;s.yl=yl}s.rate+=(cl((yl-s.yl)/dt,-14,14)-s.rate)*k;s.yl=yl;s.on=yl>keel(s.x)+.2;s.wet+=((s.on?1:0)-s.wet)*Math.min(1,dt*10);s.wr=s.rate}}}};
// push of one station, m/s, positive when hull and water run into each other
const press=(s,B,u,fx,fz,sway,yaw)=>{const y=cl(s.yl,-3.2,5),ax=(B(s.x+1,y)-B(s.x-1,y))/2,ay=B(s.x,y+.5)-B(s.x,y-.5);s.b=B(s.x,y);
 s.toward=(s.ux*fz-s.uz*fx)*s.side+s.side*(sway+yaw*s.x);s.sn=(-u*ax+s.wr*cl(ay,-.6,1.5)+s.toward)*s.wet;return s.sn};
if(typeof module!=='undefined'){module.exports={mid,press,AX};return}
root.HULLWATER=function(o){const{U,R,flow,bow}=o,{B,keel}=bow,M=mid(B,keel),E=128,NW=512,NF=root.FOAMSIZE||1024,CX=30;
 let q_=29;const r2=()=>{q_=(q_+0x6D2B79F5)|0;let t=Math.imul(q_^q_>>>15,1|q_);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}; // own numbers: the sea and the weather keep theirs
 const rnd=r2,HF=THREE.HalfFloatType,rt=n=>new THREE.WebGLRenderTarget(n,n,{type:HF,depthBuffer:false,minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter});
 let wa=rt(NW),wb=rt(NW),fa=rt(NF),fb=rt(NF);const fv=rt(NF),ws=rt(NW),wh=new THREE.WebGLRenderTarget(NW,NW,{type:THREE.FloatType,format:THREE.RGFormat,depthBuffer:false,minFilter:THREE.NearestFilter,magFilter:THREE.NearestFilter}),SN=56,sd=new Float32Array(64*2*4),st=new THREE.DataTexture(sd,64,2,THREE.RGBAFormat,THREE.FloatType);st.minFilter=st.magFilter=THREE.NearestFilter;st.needsUpdate=true;
 const tri=new THREE.BufferGeometry();tri.setAttribute('position',new THREE.BufferAttribute(new Float32Array([-1,-1,0,3,-1,0,-1,3,0]),3));const eye=new THREE.Camera();
 const u={old:{value:null},wat:{value:null},foam:{value:null},st:{value:st},ntex:U.ntex,sh:{value:new THREE.Vector2()},cen:{value:new THREE.Vector2()},hp:{value:new THREE.Vector4()},dt:{value:.01},c2:{value:4},spd:{value:0},thr:{value:0},time:{value:0},cur:{value:new THREE.Vector2()},fof:{value:new THREE.Vector2()},k:{value:1},hs:{value:0},hol:{value:0},rv:{value:0},bck:{value:0},stm:{value:new THREE.Vector4(48,0,0,0)}};
 const HEAD=`uniform sampler2D old,wat,foam,st,ntex;uniform vec2 sh,cen,cur,fof;uniform vec4 hp;uniform float dt,c2,spd,thr,time,hs,hol,rv,bck;uniform vec4 stm;varying vec2 q;
  // b half breadth at the waterline, y push m/s, z white water made there, w wet
  vec4 S_(float X,float Y){float k=clamp((X+56.)*.5,0.,55.),i=floor(k);int r=Y>0.?1:0;return mix(texelFetch(st,ivec2(int(i),r),0),texelFetch(st,ivec2(int(min(i+1.,55.)),r),0),k-i);}
  float sqr(float x){return x*x;} // pow() of a number below zero is not a number on some graphics cards
  float nz(vec2 p,float s){return textureLod(ntex,p/s,0.).r;}
  // The same noise without anything finer than c metres. What becomes shape or movement must be smooth on the grid that draws it, or it shows as spikes and flicker.
  float ns_(vec2 p,float s,float c){return textureLod(ntex,p/s,log2(512.*c/s)).r;}
  vec2 nv_(vec2 p,float s,float c){return textureLod(ntex,p/s,log2(512.*c/s)).ba-.5;}`;
 const quad=fs=>{const m=new THREE.Mesh(tri,new THREE.ShaderMaterial({uniforms:u,vertexShader:'varying vec2 q;void main(){q=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:HEAD+fs,depthTest:false,depthWrite:false,blending:THREE.NoBlending})),s=new THREE.Scene();m.frustumCulled=false;s.add(m);s.userData.sim=1;PASSES.push(s);return s};
 const run=(t,s)=>{const a=R.autoClear;R.autoClear=false;R.setRenderTarget(t);R.render(s,eye);R.setRenderTarget(null);R.autoClear=a};
 // state: height, its speed, 1 inside the hull
 const wave=quad(`void main(){vec2 p=q+sh,e=vec2(1./${NW}.,0.),m=abs(q*2.-1.);float dx=${(2*E/NW).toFixed(4)};vec4 a=vec4(0.);if(p.x>0.&&p.y>0.&&p.x<1.&&p.y<1.)a=textureLod(old,p,0.);
   vec4 l=textureLod(old,p-e,0.),r=textureLod(old,p+e,0.),d=textureLod(old,p-e.yx,0.),t=textureLod(old,p+e.yx,0.);
   vec2 w=cen+(q*2.-1.)*${E}.,rel=w-hp.xy;float X=dot(rel,hp.zw),Y=dot(rel,vec2(-hp.w,hp.z)),n=abs(Y),ins=0.,src=0.,tb=0.;
   if(X>-90.&&X<62.&&n<20.){vec4 s=S_(X,Y);float g=n-s.x;if(X>-53.6&&s.x>.06){ins=step(g,0.);if(ins<.5)src=(s.y*(1.+.95*smoothstep(8.,13.,spd)*smoothstep(4.,26.,X))*(.3+1.4*smoothstep(.25,.75,ns_(w+time*vec2(2.3,-1.9),17.,1.)))
    -spd*.055*smoothstep(26.,8.,X)*smoothstep(-34.,-8.,X)*s.w)*exp(-g*g/1.3);} // water runs faster past the middle of the ship and stands lower there
    else if(rv>.01&&X>-60.&&n<8.)src+=rv*spd*spd*.014*exp(-sqr((X+55.)/2.2))*smoothstep(8.,5.,n)*(.4+1.2*ns_(w+time*vec2(1.7,-1.1),13.,1.)); // astern the flat transom shoves a heap of water in front of it
    tb=textureLod(foam,q+fof,0.).g;tb*=tb;}
   if(ins>.5){float s=smoothstep(-40.,-52.,X);gl_FragColor=vec4(-hol*s*(1.-.35*n/6.),0.,1.,0.);return;}
   vec2 L=mix(l.rg,a.rg,l.b)+mix(r.rg,a.rg,r.b)+mix(d.rg,a.rg,d.b)+mix(t.rg,a.rg,t.b)-4.*a.rg;
   float v=a.g+dt*(c2*L.x+.3*L.y)/(dx*dx);v*=exp(-dt*(.42+6.*smoothstep(.8,1.,max(m.x,m.y))));
   v+=dt*tb*(ns_(w+vec2(time*2.1,0.),14.6,1.)+ns_(w.yx-vec2(0.,time*1.7),9.2,1.)-1.)*5.;
   float h=a.r+dt*(v+src*1.05);h*=exp(-dt*(.1+3.*smoothstep(.8,1.,max(m.x,m.y))));h=clamp(h,-1.8,2.9);
   gl_FragColor=vec4(h,clamp(v,-9.,9.),0.,0.);}`);
 // picture for the sea: height and slopes. Cells under the hull take the height of the water next to them, so the waterline is not pulled down.
 // Smoothed over about 1.5 m (5 x 5 cells): the stepped edge of the hull in this grid must not show as corners in the water.
 // Done along the rows first, then along the columns: the same sum with 10 reads instead of 25.
 const rows=quad(`float H(vec2 p){vec2 e=vec2(1./${NW}.,0.);vec4 a=textureLod(old,p,0.);if(a.b<.02)return a.r;vec2 s=vec2(a.r*(1.-a.b),1.-a.b)*4.;for(int i=0;i<12;i++){float an=float(i)*.5236*(i<6?2.:1.)+.3,rr=i<6?1.5:3.5;vec4 b=textureLod(old,p+vec2(cos(an),sin(an))*rr*e.x,0.);s+=vec2(b.r,1.)*step(b.b,.02);}return s.y>.01?s.x/s.y:0.;}
  void main(){vec2 e=vec2(1./${NW}.,0.);float a=H(q-2.*e),b=H(q-e),c=H(q),d=H(q+e),f=H(q+2.*e);gl_FragColor=vec4((a+f)*.0625+(b+d)*.25+c*.375,(f-a)*.125+(d-b)*.25,0.,1.);}`);
 // WHITE WATER HAS A BODY: where the foam map is thick the surface is torn up into lumps that travel with the water, a few decimetres high at high speed
 // Two sizes: swellings of several metres lift the surface; the finer ones only tilt it for the light, because the mesh, with a point every metre, would turn them into spikes.
 const slope=quad(`float k_(vec2 p,out vec2 w){vec4 f=textureLod(foam,p+fof,0.);w=cen+(p*2.-1.)*${E}.-f.ba;return smoothstep(.12,.85,f.r)*(.45+.55*min(f.g,1.))*(.16+.075*min(spd,14.));}
  float L_(vec2 p){vec2 w;float k=k_(p,w);return k<.01?0.:k*(ns_(w+time*vec2(.7,.4),13.,1.2)-.5)*.85;}
  float l_(vec2 p){vec2 w;float k=k_(p,w);return k<.01?0.:k*((ns_(w.yx-time*vec2(.6,-.45),5.3,.6)-.5)*.3+(ns_(w+time*vec2(-.5,.7),2.7,.35)-.5)*.12);}
  vec2 R_(ivec2 c,int d){c.y=clamp(c.y+d,0,${NW-1});return texelFetch(wat,c,0).rg;}
  void main(){float e=1./${NW}.;ivec2 c=ivec2(gl_FragCoord.xy);vec2 a=R_(c,-2),b=R_(c,-1),m=R_(c,0),d=R_(c,1),f=R_(c,2),s=(a+f)*.0625+(b+d)*.25+m*.375;float gy=(f.x-a.x)*.125+(d.x-b.x)*.25;
   vec2 d_=vec2(e*.7,0.);float l0=L_(q),lx=L_(q+d_)+l_(q+d_)-L_(q-d_)-l_(q-d_),ly=L_(q+d_.yx)+l_(q+d_.yx)-L_(q-d_.yx)-l_(q-d_.yx);gl_FragColor=vec4(s.x+l0,s.y*${(NW/(2*E)).toFixed(4)}+lx*${(NW/(2*E)/1.4).toFixed(4)},gy*${(NW/(2*E)).toFixed(4)}+ly*${(NW/(2*E)/1.4).toFixed(4)},1.);}`);
 // R white water, G bubbles and turbulence, BA how far the water here has been carried: the foam pattern is stretched and torn along with it
 const fpass=quad(`void main(){vec2 w=cen+(q*2.-1.)*${E}.,rel=w-hp.xy,F=hp.zw,S=vec2(-F.y,F.x);float X=dot(rel,F),Y=dot(rel,S),n=abs(Y),sy=Y<0.?-1.:1.;
   vec4 s=vec4(0.);float g=1e3;bool by=X>-53.6&&X<56.&&n<30.;if(by){s=S_(X,Y);g=n-s.x;}
   float tb0=textureLod(old,q+sh,0.).g;
   // the way the water moves here, m/s
   vec2 n1=nv_(w+time*vec2(.7,.4),47.,1.5),n2=nv_(w.yx-time*vec2(.5,.9),19.,1.5),n3=nv_(w-time*vec2(1.3,-.8),11.,1.2);
   vec2 ed=vec2(-n1.y,n1.x)*2.6+vec2(-n2.y,n2.x)*2.2+vec2(-n3.y,n3.x)*.9;vec2 vel=ed*(.3+4.6*tb0/(1.+.5*tb0));
   if(by&&s.x>.06&&g>-1.){float gg=max(g,0.);vel+=S*sy*(max(s.y,0.)*.75*exp(-gg/3.)+.3*min(spd*.12,1.)*exp(-gg/6.))+F*spd*.2*exp(-gg/1.4);}
   float beh=-53.-X;if(beh>-1.&&n<14.)vel+=(-F*thr*2.6*exp(-n*n/22.)+S*sy*(.35+.5*thr)*exp(-abs(n-5.)/3.))*exp(-max(beh,0.)/38.);
   // the race of backing propellers runs forward along both sides of the hull and spreads
   float fwd=X+50.;if(bck>.01&&fwd>-6.&&fwd<75.&&n<34.){float gg=max(g,0.);vel+=bck*exp(-max(fwd,0.)/38.)*(F*2.6*exp(-gg/6.)+S*sy*.8*exp(-gg/9.));}
   vec2 bk=q+sh-(vel+cur)*dt/${2*E}.;vec4 a=vec4(0.);if(bk.x>0.&&bk.y>0.&&bk.x<1.&&bk.y<1.)a=textureLod(old,bk,0.);
   a.ba+=vel*dt;a.ba*=exp(-dt/.75);
   // it dissolves in pieces: thin places open first, water full of bubbles holds its foam longer
   vec2 pq=w-a.ba;float h1=nz(pq,11.3),h2=nz(pq.yx+31.,4.3),un=clamp((h1*.6+h2*.4-.5)*3.4+.5,0.,1.);
   a.r*=exp(-dt*(.04+.42*un*un+.012*hs)/(1.+2.6*a.g));a.r=max(a.r-dt*.008,0.);a.g*=exp(-dt/((9.+7.*a.g)*(1.+2.5*rv)));
   // wb: how far the sheet of the bow wave reaches from the hull (see WAKE.WB); bl: width of the layer of water the hull drags along, 0 at the bow, 2.1 m at the stern at 15 knots
   float wb=max(5.5*pow(min(spd,16.)/7.7,1.8),.5),aft_=clamp(mix(54.-X,X+53.,rv)/107.,0.,1.),bl=2.1*pow(max(spd,0.)/7.7,1.35)*aft_;
   // aft of midships the sheet opens slowly between the hull's own froth and its outer band
   if(by&&s.x>.06&&g>0.&&X<8.)a.r*=exp(-dt*.2*(1.-rv)*smoothstep(8.,-25.,X)*smoothstep(bl,bl+1.5,g)*(1.-smoothstep(.45*wb,.75*wb,g)));
   // FROM THE STERN ON the ship leaves one wake, not one from each side: the foam of the sides thins out along the after half of the hull, and astern only what the boil has made stays.
   // so: from a crawl to full speed. fl: the last knots of flank speed. LB: length of the closed boil behind the transom, m. trk: the two tracks into which it opens further aft
   float so=smoothstep(2.5,13.,spd),fl=smoothstep(12.4,13.8,spd),bh=max(beh,0.),LB=9.+14.*so+14.*so*so+28.*fl,hw_=6.5+.05*bh*(1.+so)+(nz(w+time*vec2(.8,-.5),8.3)-.5)*2.6,trk=exp(-sqr((n-3.4-.045*min(bh,60.))/(1.6+.02*bh)));
   if(by&&s.x>.06&&g>0.)a.r*=exp(-dt*.42*(1.-rv)*(1.-.45*fl)*smoothstep(4.,-40.,X)*smoothstep(bl*.7,bl+2.,g));
   if(beh>0.&&beh<130.&&n<40.)a.r*=exp(-dt*(1.-rv)*(.5*(1.-.45*fl)*smoothstep(hw_-.5,hw_+2.,n)+(.38-.12*so)*smoothstep(LB*.7,LB*1.8,beh)*(1.-.85*trk)*smoothstep(hw_+2.,hw_-.5,n)));
   // new white water
   float mk=0.,bb=0.;
   if(by&&s.x>.06&&g>-.6){float gg=max(g,0.),pt=nz(w+F*time*spd*.12,9.7)*.6+nz(w.yx+time*.8,3.9)*.4,pa=smoothstep(.38,.7,pt);
    float fast=smoothstep(7.,13.,spd),wd=.45+1.15*min(s.z,1.4)+1.5*fast*smoothstep(46.,24.,X)*min(s.z*2.,1.);mk+=4.2*s.z*exp(-gg*gg/(wd*wd))*(.35+1.1*pa);
    // THE LAYER ALONG THE HULL: froth from a crawl upwards, growing evenly from the bow to the stern, with a ragged edge
    float e_=bl*(.62+.76*nz(w+F*time*spd*.25,7.9)),in_=1.-smoothstep(.55*e_,e_+.35,gg),rub=s.w*(.55*smoothstep(1.3,4.,spd)+min(spd*spd/75.,2.5))*smoothstep(0.,.05,aft_);
    mk+=rub*2.2*in_*smoothstep(.5-.16*aft_,.74-.16*aft_,pt);bb+=rub*.07*in_*(.4+.6*pa)+s.z*.5*exp(-gg*gg/(wd*wd*1.5));
    // THE BOW WAVE BREAKS. As on pictures of the ship at speed: the white water begins as a point where the hull side enters the water, its edge moves outwards
    // evenly and reaches its full distance wb a little forward of midships. Inside that edge the water keeps tumbling, so a dense sheet lies there, not a band.
    // Lumps along the outer edge, fine streaks across the track, here and there a strip of clean water next to the plating
    float bk=smoothstep(4.,12.5,spd)*(1.-rv),lw=38.*pow(wb/14.8,.55),tw=(42.5-X)/lw,lp=nz(w+F*time*spd*.10,12.1)*.6+nz(w.yx+F*time*spd*.10,5.3)*.4,go=wb*1.05*(1.-pow(max(1.-tw,0.),1.3))*(.80+.40*lp);
    if(tw>0.&&bk>.002&&X>-56.){vec2 a_=vec2(dot(w,F),dot(w,S));float sk=nz(vec2(a_.x+a_.y*.35,a_.y*.22),3.3)*.55+pt*.45,on=smoothstep(0.,.07,tw)*mix(1.,.05,smoothstep(8.,-42.,X)),ho=max(go,.25),
      cr=exp(-sqr((gg-ho*.84)/(.13*ho+.28))),sh_=smoothstep(ho*1.02+.12,ho*.84,gg)*smoothstep(-.2,.7,gg-1.5*smoothstep(.52,.7,nz(w+F*time*spd*.3,27.))*smoothstep(.15,.5,tw)),
      bw=bk*on*(5.*cr*smoothstep(.22,.5,sk)+smoothstep(5.5,12.,spd)*(3.4-1.5*min(tw,1.))*sh_*smoothstep(.26,.58,sk));mk+=bw;bb+=bw*.07;}}
   // BEHIND THE TRANSOM the streams of both propellers and the water closing in from below and from the sides meet in ONE boil over the whole width of the stern. It starts at the plating itself,
   // welling up and tumbling, closed white at speed and only lace at a crawl. After its length LB it opens into two tracks, which go on foaming a while
   if(beh>-.8&&beh<110.&&n<16.){float nn=nz(w+time*vec2(1.9,-2.3),6.7)*.55+nz(w.yx-time*1.4,2.9)*.45,nb=nz(w+time*vec2(1.1,-1.6),13.1)*.5+nn*.5,tq=pow(max(thr,.001),.6),bo=tq*exp(-sqr(bh/LB))*smoothstep(hw_+.4,hw_-1.3,n);
    mk+=bo*(3.4+7.6*so+6.*fl)*smoothstep(.46-.38*so,.70-.34*so,nb)+tq*(.7+.8*so+.9*fl)*trk*smoothstep(0.,6.,beh)*exp(-bh/(28.+44.*so+44.*fl))*smoothstep(.42,.68,nn);bb+=bo*(.5+1.9*so+.8*fl);}
   // GOING ASTERN. The blades push the water forward against the after body: it wells up on both sides from the transom to about amidships, white and full of air, ragged at its outer edge,
   // and the ship slides back over it. bck: how hard the propellers back, rv: 1 with sternway
   if(bck>.01&&X>-62.&&X<30.&&n<34.&&(s.x<.06||g>-.6)){float gg=max(g,0.),up_=max(fwd,0.),e1=nz(w-F*time*2.1,8.9)*.55+nz(w.yx-time*vec2(1.3,.9),3.7)*.45,e2=nz(w-F*time*1.2,17.),wd=(1.6+.15*up_)*(.45+1.1*e2),
      in_=1.-smoothstep(.6*wd,wd+.8,gg),st_=fwd<0.?exp(-sqr(fwd/6.))*smoothstep(8.,6.,n):exp(-sqr(up_/(20.+14.*bck))),on=bck*in_*st_;
    mk+=on*7.*smoothstep(.62-.24*bck,.86-.24*bck,e1+.10*st_);bb+=on*1.6*(.5+e1);}
   // the transom itself goes first and shoves a tumbling roll in front of it, which peels off round both corners
   if(rv>.01&&X<0.&&X>-64.&&n<24.){float ru=rv*smoothstep(.8,4.6,spd),o_=X>-53.?max(n-s.x,0.):0.,c_=X>-53.?o_-.35-.2*(X+53.):-54.4-X-.03*n*n,pt=nz(w+time*.9,7.3)*.6+nz(w.yx-time*1.4,2.9)*.4,
      bw=ru*exp(-sqr(c_/(1.2+.04*max(X+53.,0.))))*exp(-max(X+53.,0.)/17.)*smoothstep(7.6,6.2,X>-53.?0.:n)*smoothstep(.34,.62,pt);mk+=bw*13.;bb+=bw*1.5;}
   // AT THE STEM. The bow cuts the water open: a narrow roll of white begins at the stem itself, clings to the plating and peels away from it. stm: place of the stem in the water, strength port and
   // starboard with the pulse of each wave that meets it
   {float d_=stm.x-X,st_=Y<0.?stm.y:stm.z;if(st_>.01&&d_>-1.4&&d_<20.&&n<9.){float gg=max(n-s.x,0.),dd=max(d_,0.),nn=nz(w+F*time*spd*.33,5.3)*.55+nz(w.yx-time*1.5,2.3)*.45,go=.3+dd*(.13+.015*min(spd,14.))*(.65+.7*nz(w+time*.9,6.1)),
      cling=exp(-gg*gg/(.35+.09*dd))*exp(-dd/9.),curl=exp(-sqr((gg-go)/(.38+.06*dd)))*exp(-dd/(6.+.6*spd)),nose=exp(-n*n/1.1-d_*d_/1.6),bw=st_*(9.*cling+13.*curl+12.*nose)*smoothstep(.30,.58,nn+.12*st_);mk+=bw;bb+=bw*.12;}}
   // the first crest of the stern's waves breaks too, from the corners of the transom outwards
   if(rv<.99&&beh>0.&&beh<45.){float o_=n-6.2,c_=beh-3.-max(o_,0.)*1.43,bk=smoothstep(4.,12.5,spd)*(1.-rv),pt=nz(w+F*time*spd*.12,9.7)*.6+nz(w.yx+time*.8,3.9)*.4,bw=bk*(2.4+2.6*fl)*exp(-c_*c_/(6.+.6*wb))*smoothstep(-1.5,1.,o_)*(1.-smoothstep(.5*wb,.78*wb+.2,o_+(pt-.5)*.35*wb))*smoothstep(.6-.42*bk,.82-.4*bk,pt);mk+=bw;bb+=bw*.4;}
   // waves of the ship that are steep enough to break
   vec4 wv=textureLod(wat,q+fof,0.);float sl=length(wv.yz),pt2=nz(w,13.7)*.6+nz(w.yx+time*.6,5.1)*.4;float br=smoothstep(.2,.44,sl+(pt2-.5)*.22)*smoothstep(-.02,.16,wv.x);if(by&&X<48.)br*=1.-smoothstep(.75*wb,1.15*wb,g);mk+=br*2.4;bb+=br*.9;
   if(by&&g<-.4&&s.x>.06){mk=0.;bb=0.;a.r*=exp(-dt*3.);}
   a.r+=(1.-min(a.r,1.))*(1.-exp(-mk*dt));a.g+=(1.-min(a.g,1.))*(1.-exp(-bb*dt));gl_FragColor=vec4(min(a.rg,1.15),clamp(a.ba,-6.,6.));}`);
 // The foam is worked out 25 times a second, the picture is drawn 75 times. This blends from one state to the next, so the foam moves as smoothly as the ship.
 const blend=quad(`uniform float k;void main(){gl_FragColor=mix(textureLod(old,q+sh,0.),textureLod(foam,q,0.),k);}`);
 // foam left by falling spray
 const MS=1600,sg=new THREE.InstancedBufferGeometry(),sb=new Float32Array(MS*4),sa=new THREE.InstancedBufferAttribute(sb,4);sg.setAttribute('position',new THREE.BufferAttribute(new Float32Array([-1,-1,0,1,-1,0,1,1,0,-1,1,0]),3));sg.setIndex([0,1,2,0,2,3]);sa.setUsage(THREE.DynamicDrawUsage);sg.setAttribute('sp',sa);
 const sm=new THREE.Mesh(sg,new THREE.ShaderMaterial({uniforms:{cen:u.cen,ntex:U.ntex},depthTest:false,depthWrite:false,transparent:true,side:THREE.DoubleSide,blending:THREE.CustomBlending,blendEquation:THREE.AddEquation,blendSrc:THREE.OneFactor,blendDst:THREE.OneFactor,
  vertexShader:`attribute vec4 sp;uniform vec2 cen;varying vec2 q,w;varying float s;void main(){q=position.xy;s=sp.w;w=sp.xy+position.xy*sp.z;gl_Position=vec4((w-cen)/${E}.,0.,1.);}`,
  fragmentShader:'uniform sampler2D ntex;varying vec2 q,w;varying float s;void main(){float r=1.-dot(q,q)-(textureLod(ntex,w/3.7,0.).r-.5)*1.5;r=clamp(r,0.,1.)*(1.-smoothstep(.7,1.,dot(q,q)));gl_FragColor=vec4(r*s,r*s*.5,0.,0.);}'}));sm.frustumCulled=false;const ss=new THREE.Scene();ss.add(sm);ss.userData.sim=1;PASSES.push(ss);
 let ns=0;const splat=(x,z,r,s)=>{if(ns<MS){const j=4*ns++;sb[j]=x;sb[j+1]=z;sb[j+2]=r;sb[j+3]=s}};
 // all stations of each side, from the stern to the bow
 const all=[[],[]];for(const s of[...M.S,...bow.contact.S])all[s.side>0?1:0].push(s);
 let wc=null,fc=null,fo=null,wd=null,fg=.04,T=0,fT=0,c_=2,live=false,ji=[new Uint8Array(SN),new Uint8Array(SN)],height=o.height,thr=0,rev=0,bk_=0,ctr=CX,simT=0,surge=0;const falls=bow.falls,bursts=[],stt={bursts:0,last:null,S:M.S,push:0,stm:u.stm.value};
 const clear=()=>{for(const t of[wa,wb,fa,fb,fv,ws]){R.setRenderTarget(t);R.setClearColor(0,0);R.clear()}R.setRenderTarget(null);wc=fc=fo=null};
 U.bfoam.value=fv.texture;U.bwave.value=ws.texture;
 const snap=v=>Math.round(v*2)/2,shift=(a,x,z)=>u.sh.value.set((x-a[0])/(2*E),(z-a[1])/(2*E)),off=(x,z,a)=>u.fof.value.set((x-a[0])/(2*E),(z-a[1])/(2*E)); // the maps move with the ship at different moments; off: from a place in one to the same water in the other
 return{state:stt,splat,E,
  step(dt,e){if(!(dt>0))return;const{x,z,fx,fz}=e,us=e.kn*.5144,p={x,z,fx,fz,h:e.s.h,pitch:e.s.pitch,roll:e.s.roll};
   const D=Math.hypot(o.cam.position.x-x,o.cam.position.y,o.cam.position.z-z);if(D>4500){if(live)clear();live=false;U.bfc.value.w=0;return}live=true;T+=dt;simT+=dt;
   M.update(dt,p,us,flow);
   const lod=D<300?1:D<900?mix(1,.3,(D-300)/600):0;let top=0;
   for(const L of all)for(const s of L){press(s,B,us,fx,fz,e.sway||0,e.yaw||0);const dx=s.x<16?4:2;
    // one blow: the push of the water against the plating grows, peaks, and at the peak the water is thrown
    const I=s.wet>.4?Math.max(0,s.toward)+.45*Math.max(0,s.wr)*cl(.4+s.toward):0;s.I=(s.I||0)+(I-(s.I||0))*Math.min(1,dt/.06);s.gap=(s.gap||0)+dt;s.boom=(s.boom||0)*Math.exp(-dt/.55);
    if(s.I<.3){s.pk=0;s.arm=true}if(s.arm!==false){s.pk=Math.max(s.pk||0,s.I);if(s.pk>.55&&s.I<s.pk*.93){s.arm=false;s.boom=Math.min(1.6,s.boom+1.25*(s.pk-.3));stt.bursts++;stt.last={x:s.x,side:s.side,v:s.pk};stt.push=Math.max(stt.push,s.pk);
      if(lod>0)bursts.push({s,p:s.pk,t:0,d:.16+.09*s.pk,n:(9+26*(s.pk-.5))*dx*.5*lod*(.45+1.1*rnd()),w:.6+.8*rnd()})}}else if(s.I<s.pk*.55){s.arm=true;s.pk=s.I}
    const sn=Math.max(0,s.sn);s.lat=Math.max(0,s.side*((e.sway||0)+(e.yaw||0)*s.x))*s.wet;s.src=cl(.13*sn*sn+.5*cl((s.lat-.35)/1.6)*cl(Math.abs(us)/9,0,1.3)+s.boom+.1*Math.max(0,Math.abs(s.wr)-.45)*s.wet,0,1.6);top=Math.max(top,s.sn)}
   // TURNING SIDE: with the rudder hard over the hull slides sideways and shoves water in front of it along that whole side: low, heavy tumbling water
   if(lod>0&&Math.abs(us)>4)for(const L of all)for(const s of L){const q=(s.lat-.45)*cl(Math.abs(us)/10,0,1.35)*cl((5.5-s.yl)/3);if(q<=0)continue;const dx=s.x<16?4:2,g_=.35+1.3*rnd()*rnd();let n=26*Math.pow(q,1.2)*dx*.25*g_*dt*lod;n=(n|0)+(rnd()<n%1?1:0);
    while(n-->0){const X=s.x+(rnd()-.5)*dx*1.2,hb=B(X,cl(s.yl,-3.2,5)),sz=(.5+rnd()*rnd()*1.3)*(.6+.35*Math.min(q,2)),up=1.1+Math.min(q,2.2)*(.7+1.3*rnd()),out=.6+s.lat*(.7+.6*rnd()),l_=hb+.2+sz*.35+rnd()*.8,fw=us*(.1+.2*rnd()),life=up*.204+.4,vx=fx*fw-fz*s.side*out,vz=fz*fw+fx*s.side*out,px=x+fx*X-fz*s.side*l_,pz=z+fz*X+fx*s.side*l_,y0=s.eta+(s.pile||0)*.7;
     bow.emit(px,y0-.1,pz,vx,up,vz,life,sz,.42+.3*rnd(),.15+.25*rnd(),s.eta,s.eta);if(rnd()<.7)bow.emit(px,y0,pz,vx*1.2,up*1.25,vz*1.2,life*1.2,sz*.8,.5+.35*rnd(),1,s.eta,s.eta);if(rnd()<.6)falls.push([bow.now()+life,px+vx*life,pz+vz*life,.6+sz*.7,.2])}}
   // HIGH SPEED: the water that rubs along the plating tumbles. Low, uneven lumps of froth all along the side, denser towards the stern; never higher than about a metre
   if(lod>0&&us>5.5){const q=cl((us-5.5)/7.5,0,1.15);for(const s of M.S){if(s.wet<.4)continue;const aft=cl((30-s.x)/70,0.15,1),g_=.2+1.6*Math.pow(.5+.5*Math.sin(s.x*.37+simT*1.9+s.side*2)*Math.sin(s.x*.11-simT*.8),1.4);let n=30*q*q*aft*g_*dt*lod;n=(n|0)+(rnd()<n%1?1:0);
    while(n-->0){const X=s.x+(rnd()-.5)*4.4,hb=B(X,cl(s.yl,-3.2,5)),sz=(.45+rnd()*rnd()*1.1)*(.7+.5*q),l_=hb+.15+sz*.3+rnd()*(.4+2.6*aft),up=.7+rnd()*rnd()*2.6*q,out=.3+rnd()*1.3,fw=us*(.12+.3*rnd()),life=up*.204+.42,px=x+fx*X-fz*s.side*l_,pz=z+fz*X+fx*s.side*l_,y0=s.eta+(s.pile||0)*.5-.12;
     bow.emit(px,y0,pz,fx*fw-fz*s.side*out,up,fz*fw+fx*s.side*out,life,sz,.34+.3*rnd(),.2+.3*rnd(),s.eta,s.eta);if(rnd()<.35)bow.emit(px,y0+.1,pz,fx*fw-fz*s.side*out*1.3,up*1.35,fz*fw+fx*s.side*out*1.3,life*1.2,sz*.8,.45+.35*rnd(),1,s.eta,s.eta)}}}
   // THROWN WATER: a low sheet that climbs the plating and drops out of it, then back into the sea as foam
   for(let i=bursts.length-1;i>=0;i--){const b=bursts[i],{s,p:P}=b,part=Math.min(dt,b.d-b.t)/b.d;b.t+=dt;let n=b.n*part;n=(n|0)+(rnd()<n%1?1:0);const dx=s.x<16?4:2,vj=3.6*Math.min(P,3)*b.w;
    while(n-->0){const X=s.x+(rnd()-.5)*dx*1.3,hb=B(X,cl(s.yl,-3.2,5)),sz=(.28+rnd()*rnd()*1.1)*(.42+.27*P),r=Math.sqrt(rnd()),up=Math.min(Math.max(1.1,vj*(.45+.6*r)),Math.sqrt(12*Math.max(.1,10.5-s.yl))),out=.7+(.35+.75*rnd())*P+.5*(1-r),L=hb+.12+sz*.3,fw=us*(.1+.2*rnd())+(rnd()-.5)*P;
     const px=x+fx*X-fz*s.side*L,pz=z+fz*X+fx*s.side*L,y0=s.eta+(s.pile||0)*.6,v=[fx*fw-fz*s.side*out,up,fz*fw+fx*s.side*out],life=up*.204+.3;
     bow.emit(px,y0-.1,pz,v[0],v[1],v[2],life,sz,.4+.35*rnd(),.12+.33*rnd(),s.eta,s.eta);
     const k=1+(rnd()<.6+.25*P?1:0);for(let j=0;j<k;j++)bow.emit(px,y0,pz,v[0]*1.1+(rnd()-.5)*1.6,up*(.95+.4*rnd()),v[2]*1.1+(rnd()-.5)*1.6,life*1.2,(.35+rnd()*.9)*(.55+.2*P),.5+.4*rnd(),1,s.eta,s.eta);
     if(rnd()<.7)falls.push([bow.now()+life*.95,px+v[0]*life*.85,pz+v[2]*life*.85,.5+sz*.7,.14+.1*Math.min(P,3)])}
    if(b.t>=b.d){bursts[i]=bursts[bursts.length-1];bursts.pop()}}
   // STERN: the boil behind the transom throws low lumps of white water over its whole width, stronger with thrust and speed, in surges
   if(e.wake&&lod>0){surge+=dt*(1.3+rnd()*1.6);const Et=thr*(1-bk_),pulse=.6+.55*Math.sin(surge*2.1)*Math.sin(surge*3.7+1);const fs=cl((us-7)/6),fl=cl((us-12.4)/1.4);let n=Et*Et*(24+115*fs+120*fl)*Math.max(.12,pulse)*dt*lod;n=(n|0)+(rnd()<n%1?1:0);
    while(n-->0){const sdx=rnd()<.5?-1:1,b=Math.pow(rnd(),1.7)*(9+13*fs+10*fl),la=sdx*(Math.sqrt(rnd())*6+b*.06),X=-53.9-b,px=x+fx*X-fz*la,pz=z+fz*X+fx*la,y0=o.height(px,pz)-.15,k=Math.exp(-b/13),up=(1+rnd()*rnd()*(3.4+1.6*fs+1.5*fl))*(.5+.6*Et)*(.5+.5*pulse)*k+.5,fw=us*(.05+.15*rnd())-Et*.8,ou=sdx*(.2+rnd()*1.3),sz=(.5+rnd()*rnd()*1.7)*(1+.25*fs),life=up*.204+.45;
     bow.emit(px,y0,pz,fx*fw-fz*ou+(rnd()-.5)*.6,up,fz*fw+fx*ou+(rnd()-.5)*.6,life,sz,.4+.35*rnd(),.15+.2*rnd(),y0,y0);
     if(rnd()<.5)bow.emit(px,y0+.1,pz,fx*fw-fz*ou*1.3,up*1.25,fz*fw+fx*ou*1.3,life*1.1,.5+rnd()*1.1,.45+.3*rnd(),1,y0,y0)}}
   // THE STEM: where it enters the water now, how hard it cuts, and the thin roll of water that climbs the plating there and falls over outwards. It must leave at least
   // as fast as the widening hull comes after it (wide), else it would be inside the plating a moment later. A third of it is pushed ahead by the stem
   // itself and stays there for a moment (nose). It lives with every wave: more when the bow goes down
   {const C=bow.contact.S,at=(k,X)=>{const i=cl((X-16)/2,0,16.99)|0,a=C[k*18+i],b=C[k*18+i+1];return mix(a.yl,b.yl,cl((X-a.x)/2))};let Xs=0;for(let X=53;X>40;X-=.5)if((at(0,Math.min(X,50))+at(1,Math.min(X,50)))/2>keel(X)){Xs=X;break}
    const v=u.stm.value;v.x+=((Xs||v.x)-v.x)*Math.min(1,dt/.12);for(const k of[0,1]){const c=C[k*18+14],d=C[k*18+15],sink=cl(Math.max(c.rate,d.rate)/3.2,-.6,1.3),go=.5+.5*Math.sin(simT*2.3+k*2.1)*Math.sin(simT*1.31+k+.7),want=Xs?cl((us-1.8)/5.5)*(.34+.05*us)*cl(.55+.45*go+.75*sink,.15,1.7):0,q=k?'z':'y';v[q]+=(want-v[q])*Math.min(1,dt/.15);
     if(lod<=0||!Xs||v[q]<.05)continue;const sd=k?1:-1;let n=v[q]*(24+20*us)*dt*lod;n=(n|0)+(r2()<n%1?1:0);
     while(n-->0){const nose=r2()<.32,back=nose?r2()*.7:r2()*r2()*(2.5+.55*us),X=v.x-.15-back,yl=at(k,Math.min(X,50)),hb=B(X,cl(yl,-3.2,5)),fall=Math.exp(-back/6),up=(1.1+(.35+.65*r2())*(.24*us+1.7*Math.max(0,sink)))*(.45+.55*fall)*(.8+.4*v[q]),fw=us*(nose?.5+.35*r2():.12+.25*r2()),wide=Math.max(0,B(X-2.4,cl(yl+.7,-3.2,5))-B(X-.4,cl(yl+.3,-3.2,5)))/2,out=.3+(us-fw)*wide*(.95+.45*r2())+.03*us+.4*Math.max(0,sink),sz=(.42+.8*r2()*r2())*(.65+.045*us),L=hb+.06+sz*.22+back*.10*r2(),life=up*.204+.28,px=x+fx*X-fz*sd*L,pz=z+fz*X+fx*sd*L,y0=c.eta+(d.eta-c.eta)*cl((X-44)/2)+.05,thin=r2()<.38;
      bow.emit(px,y0,pz,fx*fw-fz*sd*out,up*(thin?1.25:1),fz*fw+fx*sd*out,life*(thin?1.2:1),sz*(thin?.8:1),-(thin?.65+.35*r2():.6+.3*r2()),thin?1:.05+.2*r2(),y0,y0);if(r2()<.3)falls.push([bow.now()+life,px+(fx*fw-fz*sd*out)*life,pz+(fz*fw+fx*sd*out)*life,.3+sz*.6,.16])}}}
   // hand the waterline to the graphics card
   for(const k of[0,1]){const L=all[k];let j=0;for(let i=0;i<SN;i++){const X=-56+2*i;while(j<L.length-2&&L[j+1].x<X)j++;const a=L[j],b=L[j+1],t=cl((X-a.x)/(b.x-a.x)),yl=mix(a.yl,b.yl,t),y=cl(yl,-3.2,5);let w=B(Math.max(-52,X),y);if(yl<keel(cl(X,-52,54))+.05)w=0;
     const q=(k*64+i)*4;sd[q]=w;sd[q+1]=mix(a.sn,b.sn,t);sd[q+2]=mix(a.src,b.src,t);sd[q+3]=mix(a.wet,b.wet,t)}
    for(const s of L)s.pile=(s.pile||0)+(cl(s.sn*.5,-.6,1.4)-(s.pile||0))*Math.min(1,dt/.5)}
   st.needsUpdate=true;
   // water left on the plating
   if(root.WETSHIP){const Z=root.WETSHIP,at=(k,i)=>{const L=all[k],X=-56+2*i;let j=ji[k][i];const a=L[j],b=L[j+1];return mix(a.yl,b.yl,cl((X-a.x)/(b.x-a.x)))};
    for(const k of[0,1]){let j=0;for(let i=0;i<SN;i++){while(j<all[k].length-2&&all[k][j+1].x<-56+2*i)j++;ji[k][i]=j}}
    Z.step(dt,at)}
   thr+=((e.wake?e.wake.energy:0)-thr)*Math.min(1,dt*2);bk_=e.wake?e.wake.back:0;rev+=((us<0?1:0)-rev)*Math.min(1,dt/2);ctr+=((us<-.5?-CX:us>.5?CX:ctr)-ctr)*Math.min(1,dt/12); // the map reaches farther to the side where the wake lies
   // crests run off at about 22 degrees when the ship moves; around a stopped ship they spread with a slow wave speed
   const au=Math.abs(us),c=Math.min(5.6,Math.max(.39*au,3.2*Math.exp(-au/2.6)+1.2));c_+=(c-c_)*Math.min(1,dt/2);
   const nx=snap(x-fx*ctr),nz=snap(z-fz*ctr);if(!wc||Math.hypot(nx-wc[0],nz-wc[1])>E){clear();wc=[nx,nz];fc=[nx,nz];fo=fc}
   u.time.value=simT%4096;u.hp.value.set(x,z,fx,fz);u.spd.value=au;u.thr.value=thr*(1-bk_);u.bck.value=thr*bk_;u.rv.value=rev;u.hs.value=e.hs;u.c2.value=c_*c_;u.hol.value=Math.min(.95,.0075*us*us)*(1-rev);u.dt.value=dt;u.cen.value.set(nx,nz);
   off(nx,nz,fc);shift(wc,nx,nz);u.old.value=wa.texture;u.foam.value=fa.texture;run(wb,wave);[wa,wb]=[wb,wa];wc=[nx,nz];
   // foam: 25 steps a simulated second, fewer and longer ones when time runs very fast
   fT+=dt;const gap=e.tc>5?.04*e.tc/5:.04;if(fT>=gap-1e-6){const d=fT;fT=0;u.dt.value=d;u.cur.value.set((e.curX||0)+e.windX*.012,(e.curZ||0)+e.windZ*.012);
    u.wat.value=ws.texture;off(nx,nz,wd||wc);shift(fc,nx,nz);u.old.value=fa.texture;run(fb,fpass);[fa,fb]=[fb,fa];fo=fc;fc=[nx,nz];fg=gap;
    const now=bow.now();for(let i=falls.length-1;i>=0;i--){const f=falls[i];if(f[0]<=now){splat(f[1],f[2],f[3],f[4]);bow.fell(f[3]*f[3]*f[4]);falls[i]=falls[falls.length-1];falls.pop()}}
    if(ns){sa.updateRange.count=ns*4;sa.needsUpdate=true;sg.instanceCount=ns;run(fa,ss);ns=0}}
   // the foam picture may be one step behind the water picture: each has its own centre
   U.bfc.value.set(fc[0],fc[1],1/E,1);U.bwc.value.set(wc[0],wc[1])},
  // once a picture
  draw(){if(!live||!wc)return;shift(fo,fc[0],fc[1]);u.k.value=cl(fT/fg);u.old.value=fb.texture;u.foam.value=fa.texture;run(fv,blend);u.cen.value.set(wc[0],wc[1]);off(wc[0],wc[1],fc);wd=wc;u.old.value=wa.texture;u.foam.value=fv.texture;u.wat.value=null;run(wh,rows);u.wat.value=wh.texture;run(ws,slope)}}};
})(typeof window!=='undefined'?window:globalThis);
