// HOW THE INSIDE OF THE BRIDGE LOOKS: one shader for all parts (colours and patterns by number, table in tools/bridge-room/tones.js) and one for the displays.
// LIGHT comes calculated with the shape (tools/bridge-room/bake.cpp), apart for daylight, ceiling lamps and displays, and is mixed here by the hour. Added while drawing:
// the Sun through the windows with the shadows of the window frames, and what smooth surfaces mirror. The mirrored room is not drawn again: the reflected ray is followed to
// the walls, windows, lamps, floor and ceiling of a simple room of the same size. EST: brightness of lamps and displays, colours, how the eye gets used to the dark.
window.BRIDGELOOK=function({U,surf,data}){const V3=THREE.Vector3,at=v=>({value:v}),TASK=[11.70,12.462,-2.53]; // TASK: the mouth of the hooded lamp over the chart table (tools/bridge-room/room.js), which shines down on the chart only
 // ---- repeating surfaces, 1024 points each. RG slope, B roughness, A shade. Size of one repeat in metres: leather .24, studs .1, brushed .3, wood .6, floor .5, grain .12
 const T={
  leather:surf.tile(`float cell(vec2 u,float n){vec2 p=u*n,i=floor(p),f=p-i;float a=9.,b=9.;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 g=vec2(x,y),c=i+g;vec2 d=g+vec2(h1(c,n),h1(c+17.3,n))*.8+.1-f;float l=dot(d,d);if(l<a){b=a;a=l;}else b=min(b,l);}return smoothstep(.02,.42,sqrt(b)-sqrt(a));}
   float hgt(vec2 u){vec2 w=u+vec2(vn(u,31.),vn(u.yx,31.))*.006;return cell(w,128.)*1.15+vn(u,9.)*1.5+vn(u,300.)*.1;}float rgh(vec2 u,float a){return clamp(.72-.3*a*.6+vn(u,7.)*.35-.1,0.,1.);}float tnt(vec2 u,float a){return clamp(.25+cell(u,128.)*.4+vn(u,6.)*.3,0.,1.);}`,1.5),
  studs:surf.tile(`float st(vec2 u){vec2 p=u*4.;p.x+=mod(floor(p.y),2.)*.5;p=fract(p)-.5;return 1.-smoothstep(.27,.33,length(p));}
   float hgt(vec2 u){return st(u)*2.4+vn(u,170.)*.24+vn(u,20.)*.2;}float rgh(vec2 u,float a){return clamp(.75-st(u)*.35+vn(u,60.)*.2,0.,1.);}float tnt(vec2 u,float a){return clamp(.3+st(u)*.35+vn(u,11.)*.25+vn(u,300.)*.1,0.,1.);}`,1.6),
  brushed:surf.tile(`float hgt(vec2 u){return an(u,vec2(3.,512.))*.12+an(u,vec2(9.,300.))*.1+vn(u,4.)*.16;}float rgh(vec2 u,float a){return clamp(.25+an(u,vec2(4.,500.))*.35+vn(u,6.)*.3+an(u,vec2(2.,140.))*.12,0.,1.);}float tnt(vec2 u,float a){return clamp(.2+an(u,vec2(3.,480.))*.4+vn(u,5.)*.35,0.,1.);}`,1.1),
  wood:surf.tile(`float gr_(vec2 u){float w=vn(u*vec2(1.,1.),4.)*1.6+an(u,vec2(3.,11.))*2.2;return .5+.5*sin((u.y*34.+w)*6.2831853);}
   float hgt(vec2 u){return an(u,vec2(14.,420.))*.24+gr_(u)*.05;}float rgh(vec2 u,float a){return clamp(.3+an(u,vec2(9.,300.))*.3+vn(u,8.)*.15,0.,1.);}float tnt(vec2 u,float a){float g=gr_(u);return clamp(.24+g*g*.2+an(u,vec2(10.,380.))*.38+vn(u,5.)*.12,0.,1.);}`,1.2),
  floor:surf.tile(`float hgt(vec2 u){return vn(u,240.)*.2+vn(u,90.)*.12+vn(u,9.)*.3;}float rgh(vec2 u,float a){return clamp(.35+vn(u,7.)*.35+vn(u,33.)*.2,0.,1.);}
   float tnt(vec2 u,float a){return clamp(.38+gr(u,150.,.35)*.3+gr(u+.37,220.,.3)*.22-gr(u+.61,170.,.35)*.34+vn(u,6.)*.12,0.,1.);}`,1.),
  grain:surf.tile(`float hgt(vec2 u){return vn(u,140.)*.34+vn(u,260.)*.22+vn(u,7.)*.25;}float rgh(vec2 u,float a){return clamp(.45+vn(u,5.)*.3+vn(u,190.)*.25,0.,1.);}float tnt(vec2 u,float a){return clamp(.35+vn(u,5.)*.05+vn(u,180.)*.25,0.,1.);}`,1.3)};
 const one=new THREE.DataTexture(new Uint8Array([0,0,0,255]),1,1);one.needsUpdate=true;
 const S={b_to:at(new THREE.Matrix4()),b_sm:at(new THREE.Matrix4()),smap:U.smap,s_env:surf.environment,b_eye:at(new V3()),b_sun:at(new V3()),b_sunc:at(new V3()),b_day:at(new V3(.3,.35,.4)),b_lamp:at(new V3()),b_glow:at(new V3()),b_spot:at(new V3()),b_task:at(new V3()),b_l:at(one),b_print:at(one),b_rot:at(new THREE.Matrix3()),
  b_lp:at(data.lamps.map(q=>new V3(...q))),t_lea:at(T.leather),t_stu:at(T.studs),t_bru:at(T.brushed),t_woo:at(T.wood),t_flo:at(T.floor),t_gra:at(T.grain),fogColor:at(new THREE.Color()),fogNear:at(1),fogFar:at(1)};
 const tones=data.tones,NT=tones.length,TA=at(tones.map(t=>new THREE.Vector4(...t[0],t[1]))),TB=at(tones.map(t=>new V3(t[2],t[3],t[4])));
 const vs=`uniform mat4 b_to;uniform vec4 b_ta[${NT}];uniform vec3 b_tb[${NT}];attribute vec2 det;attribute vec3 lit;attribute vec2 lu;attribute float tone;varying vec3 vP,vN,vL;varying vec4 vD;flat varying vec4 vC;flat varying vec4 vM;varying float vFogDepth;
  void main(){vec4 w=modelMatrix*vec4(position,1.);vP=(b_to*w).xyz;vN=mat3(b_to)*(mat3(modelMatrix)*normal);vL=lit;vD=vec4(det,lu);int t=int(tone+.5);vC=b_ta[t];vM=vec4(b_tb[t],tone);vec4 m=modelViewMatrix*vec4(position,1.);vFogDepth=-m.z;gl_Position=projectionMatrix*m;}`;
 // what the room mirrors, seen from p in direction r; k: roughness
 const ROOM=`uniform samplerCube s_env;uniform mat3 b_rot;uniform vec3 b_day,b_lamp,b_glow,b_spot,b_eye;uniform vec3 b_lp[${data.lamps.length}];
  const float RH=12.99,RF=11.;
  vec3 sky_(vec3 r,float k){return textureLod(s_env,b_rot*r,k*5.5).rgb*.5;}
  vec3 room_(vec3 p,vec3 r,float k){vec3 av=b_day*.34+b_lamp*.35+b_glow*.05;float t=r.y>0.?(RH-p.y)/max(r.y,1e-4):(RF-p.y)/min(r.y,-1e-4),e;int s=r.y>0.?0:1;vec2 a=r.xz,o=p.xz;
   e=(18.86-o.x)/max(a.x,1e-4);if(a.x>0.&&e<t){t=e;s=2;}e=(11.34-o.x)/min(a.x,-1e-4);if(a.x<0.&&e<t){t=e;s=3;}
   e=(4.4-abs(o.y)*sign(o.y)*sign(a.y))/max(abs(a.y),1e-4);if(e<t){t=e;s=2;}
   vec2 n=vec2(.6895,.7243*sign(a.y));float d=dot(a,n);e=(14.707-dot(o,n))/max(d,1e-4);if(d>0.&&e<t){t=e;s=2;}
   vec3 q=p+r*max(t,0.);float b=.02+k*max(t,0.)*.9;
   if(s==0){vec3 c=av*.62;float m=0.;for(int i=0;i<${data.lamps.length};i++){float l=length(q.xz-b_lp[i].xy);m+=(1.-smoothstep(b_lp[i].z-b,b_lp[i].z+b,l))*min(1.,b_lp[i].z*b_lp[i].z*2./(b*b+1e-4));}return c+b_spot*m;}
   if(s==1)return av*.10;
   if(s==3)return av*.42;
   // glass between 12.18 and 12.99 m, below it lining or console
   float w=smoothstep(12.2-b,12.2+b,q.y)*(1.-smoothstep(12.95-b,12.95+b,q.y))*smoothstep(11.5-b,12.5+b,q.x);return mix(av*(q.x>17.?.10:.4),sky_(r,k),w*.86);}
  vec3 brdf_(vec3 f0,float k,float nv){vec4 r=k*vec4(-1.,-.0275,-.572,.022)+vec4(1.,.0425,1.04,-.04);float a=min(r.x*r.x,exp2(-9.28*nv))*r.x+r.y;vec2 ab=vec2(-1.04,1.04)*a+r.zw;return f0*ab.x+ab.y;}`;
 const FOG=`uniform vec3 fogColor;uniform float fogNear,fogFar;varying float vFogDepth;vec3 air_(vec3 c){float d=vFogDepth/fogNear;d=d*d/(d+.25);return mix(c,fogColor,1.-exp(-d));}`; // the same law as for the rest of the ship
 const fs=`#include <packing>
  uniform sampler2D b_l,b_print,smap,t_lea,t_stu,t_bru,t_woo,t_flo,t_gra;uniform mat4 b_sm;uniform vec3 b_sun,b_sunc,b_task;varying vec3 vP,vN,vL;varying vec4 vD;flat varying vec4 vC;flat varying vec4 vM;${FOG}
  ${ROOM}
  // the Sun's shadow, soft over a few centimetres
  float sun_(vec3 p,float j){vec4 c=b_sm*vec4(p,1.);vec3 q=c.xyz/c.w;if(any(lessThan(q.xy,vec2(0.)))||any(greaterThan(q.xy,vec2(1.)))||q.z>1.)return 1.;vec2 n=vec2(textureSize(smap,0));float s=0.;q.z-=.00012;
   for(int i=0;i<12;i++){float a=float(i)*2.39996+j,r=sqrt((float(i)+.5)/12.)*2.6;s+=step(q.z,unpackRGBAToDepth(textureLod(smap,q.xy+vec2(cos(a),sin(a))*r/n,0.)));}return s/12.;}
  void main(){vec3 g=normalize(vN);if(!gl_FrontFacing)g=-g;vec3 v=normalize(b_eye-vP),n=g,col=vC.rgb;float ro=vC.a,me=vM.x,st=vM.z;int pt=int(vM.y+.5);float id=vM.w;
   vec2 d=vD.xy,dx=dFdx(d),dy=dFdy(d);vec4 x=vec4(.5,.5,.5,.5);float bs=1.;
   if(pt==7){vec4 q=textureGrad(b_print,d/32.,dx/32.,dy/32.);col=pow(q.rgb,vec3(2.2))*.82;}
   else{float s=pt==1?.24:pt==2?.1:pt==3?.3:pt==4?.6:pt==5?.5:.12;d/=s;dx/=s;dy/=s;
    if(pt==1)x=textureGrad(t_lea,d,dx,dy);else if(pt==2)x=textureGrad(t_stu,d,dx,dy);else if(pt==3)x=textureGrad(t_bru,d,dx,dy);else if(pt==4)x=textureGrad(t_woo,d,dx,dy);else if(pt==5)x=textureGrad(t_flo,d,dx,dy);else{x=textureGrad(t_gra,d,dx,dy);if(pt==0)bs=.45;}
    if(pt==4)col*=mix(.6,1.45,x.a);else col*=1.+(x.a-.45)*(pt==5?1.1:pt==0?.10:pt==3?.16:pt==6?.3:.5)*st;
    ro=clamp(ro+(x.b-.5)*(pt==0||pt==6?.22:.34)*(pt==0?1.:st),.05,1.);
    // slope of the pattern, turned into the direction of the surface by how the place on it runs across the picture
    vec3 px=dFdx(vP),py=dFdy(vP);float D=dx.x*dy.y-dx.y*dy.x;if(abs(D)>1e-12){vec3 tx=normalize((px*dy.y-py*dx.y)*sign(D)+1e-9),ty=normalize((py*dx.x-px*dy.x)*sign(D)+1e-9);vec2 h=(x.rg-.5)*2.*st*bs;n=normalize(g+tx*h.x*.8+ty*h.y*.8);}}
   vec3 L=gl_FrontFacing?vL:vL;if(vD.z>0.){vec3 q=texture2D(b_l,vD.zw).rgb;L=q;}L=clamp(L,0.,1.);L*=L; // the edge of a thin part can ask for values beyond its corners; calculated light, kept as its square root
   float nv=max(dot(n,v),.02);
   // daylight arrives from the windows ahead and at the sides, lamplight from above: fine slopes show by that
   vec3 wd=normalize(vec3(1.2/max(19.4-vP.x,.6),.12,1./max(5.-vP.z,.6)-1./max(5.+vP.z,.6))+vec3(.02,0.,0.));float dd=1.+clamp(dot(n-g,wd)*1.5,-.6,.8),dl=1.+clamp((n.y-g.y)*1.2+dot(n-g,v)*.4,-.6,.7);
   L.r=pow(L.r,.72)+.026;L.g+=.03;vec3 E=b_day*L.r*dd+b_lamp*L.g*dl+b_glow*L.b;
   if(b_task.r>.0004){vec3 t=vec3(${TASK.map(v=>v.toFixed(3)).join()})-vP;float l=dot(t,t);if(l<4.&&t.y>.02){t/=sqrt(l);E+=b_task*(smoothstep(.70,.93,dot(t,normalize(vec3(-.25,1.,.25))))*max(dot(n,t),0.)/(l+.03));}}
   vec3 dif=col*(1.-me)*E,f0=mix(vec3(.04),col,me);
   float oc=clamp(L.r*3.2+.12,0.,1.);vec3 r=reflect(-v,n);r=normalize(mix(r,n,ro*ro*.5));vec3 spec=room_(vP,r,ro*ro)*brdf_(f0,ro,nv)*oc;
   if(b_sunc.g>.004){float nl=dot(n,b_sun);if(nl>0.&&dot(g,b_sun)>0.&&L.r>.0004){float s=sun_(vP+g*.012,fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584))))*6.28);if(s>0.){vec3 h=normalize(b_sun+v);float a=max(ro*ro,.03),nh=max(dot(n,h),0.),q=nh*nh*(a*a-1.)+1.,D=a*a/(q*q),vh=max(dot(v,h),0.);dif+=col*(1.-me)*b_sunc*nl*s;spec+=min(b_sunc*nl*s*D/(4.*max(.25,vh*vh*(a+.5)*4.))*(f0+(1.-f0)*pow(1.-vh,5.)),vec3(6.));}}}
   vec3 o=dif+spec;if(id>22.5&&id<23.5)o+=b_spot;
   gl_FragColor=vec4(air_(o),1.);}`;
 // a display: the picture shines by itself, the glass in front of it mirrors a little, with a matt finish
 const dv=`uniform mat4 b_to;varying vec2 q;varying vec3 vP,vN;varying float vFogDepth;void main(){q=uv;vec4 w=modelMatrix*vec4(position,1.);vP=(b_to*w).xyz;vN=mat3(b_to)*(mat3(modelMatrix)*normal);vec4 m=modelViewMatrix*vec4(position,1.);vFogDepth=-m.z;gl_Position=projectionMatrix*m;}`;
 const df=`uniform sampler2D page;uniform float lum;varying vec2 q;varying vec3 vP,vN;${FOG}${ROOM}void main(){vec3 n=normalize(vN),v=normalize(b_eye-vP),c=pow(texture2D(page,q).rgb,vec3(2.2));float nv=max(dot(n,v),.02);
   vec3 o=(c+vec3(.0025,.003,.0035))*lum*(.45+.55*smoothstep(0.,.6,nv))+b_day*.006+room_(vP,reflect(-v,n),.02)*(.022+.7*pow(1.-nv,5.));gl_FragColor=vec4(air_(o),1.);}`;
 const solid=new THREE.ShaderMaterial({uniforms:{...S,b_ta:TA,b_tb:TB},vertexShader:vs,fragmentShader:fs,side:THREE.DoubleSide});solid.name='bridge-inside';
 const LUM=at(.8),HALO=at(.5);return{S,solid,LUM,HALO,TASK,FOG,ROOM,display:tex=>{const m=new THREE.ShaderMaterial({uniforms:{...S,page:at(tex),lum:LUM},vertexShader:dv,fragmentShader:df});m.name='bridge-display';return m}}};
