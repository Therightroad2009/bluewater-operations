// Propellers, shafts, supports, rudders and the water effects around them. Visual only: it reads the propulsion and steering state
// from physics.js and never feeds back.
// Sources. GIVEN: twin controllable-pitch propellers (Kongsberg Maritime, for the Colombian frigate); 3.55 m diameter (Damen SIGMA 10514
// data sheet, the closest published sister). REFERENCE IMAGE: broad, strongly swept-back crescent blades in bronze, outward-turning over
// the top; about 75 degrees between visible blades, so five. MODEL: shaft line, rudder position and chord. EST: everything else.
window.PROPULSION=function(o){const{scene,cam,U,hullRoot,common,waterlight,look,wash}=o,D=3.55,R_=D/2,PD=1.3,HUB=.52,cl=(v,l=0,h=1)=>Math.max(l,Math.min(h,v)),ss=(a,b,x)=>{x=cl((x-a)/(b-a));return x*x*(3-2*x)};
 // smooth curve through a table (monotone cubic)
 const curve=(X,Y)=>{const n=X.length,d=[],m=[];for(let i=0;i<n-1;i++)d[i]=(Y[i+1]-Y[i])/(X[i+1]-X[i]);m[0]=d[0];m[n-1]=d[n-2];for(let i=1;i<n-1;i++)m[i]=d[i-1]*d[i]<=0?0:2*d[i-1]*d[i]/(d[i-1]+d[i]);
  return x=>{let i=0;while(i<n-2&&X[i+1]<x)i++;const h=X[i+1]-X[i],t=cl((x-X[i])/h),a=t*t,b=a*t;return Y[i]*(2*b-3*a+1)+m[i]*h*(b-2*a+t)+Y[i+1]*(3*a-2*b)+m[i+1]*h*(b-a)}};
 // grid of points, optionally closed around, as smooth indexed geometry
 const mesh=(rows,closed,extra)=>{const n=rows[0].length,p=[],ix=[],e=[];rows.forEach((r,i)=>r.forEach((q,j)=>{p.push(q[0],q[1],q[2]);if(extra)e.push(...extra(i,j))}));
  for(let i=0;i<rows.length-1;i++)for(let j=0;j<(closed?n:n-1);j++){const a=i*n+j,b=i*n+(j+1)%n;ix.push(a,b,a+n,b,b+n,a+n)}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(p),3));if(extra)g.setAttribute('bl',new THREE.BufferAttribute(new Float32Array(e),3));g.setIndex(ix);g.computeVertexNormals();return g};
 // profile turned around the X axis: [x, radius]
 const lathe=(pr,n=36)=>mesh(pr.map(([x,r])=>Array.from({length:n},(_,j)=>{const a=j/n*6.283185;return[x,Math.cos(a)*r,-Math.sin(a)*r]})),true);
 // symmetric NACA section: s 0..1 leading to trailing edge, half thickness for thickness ratio t, with a blunt trailing edge
 const naca=(s,t)=>5*t*(.2969*Math.sqrt(s)-.126*s-.3516*s*s+.2843*s**3-.1015*s**4)+.004*s;
 const loop=(M,f)=>{const a=[];for(let i=0;i<2*M;i++){const w=i/M,s=.5-.5*Math.cos(Math.PI*w),up=i<=M;a.push(f(s,up?1:-1))}return a};

 // BLADE, standing along +Y, spindle axis through the origin, shaft along +X (forward), turning Y towards Z
 const rr=[.24,.35,.45,.55,.65,.75,.85,.92,.965,.99,1],ch=curve(rr,[.17,.235,.29,.335,.362,.365,.33,.262,.175,.095,.012]),sk=curve(rr,[0,-5,-8,-7.5,-3,5,16,25.5,32.5,36,37]),pi=curve([.24,.5,.7,.9,1],[.86,.98,1,.96,.9]),th=r=>.047*Math.pow(1-r,1.15)+.0035;
 const K=30,M=13,rs=Array.from({length:K},(_,i)=>.24+.76*Math.sin(i/(K-1)*Math.PI/2));
 const blade=mesh(rs.map(q=>{const r=q*R_,c=ch(q)*D,f=Math.atan(PD*pi(q)/(Math.PI*q)),sf=Math.sin(f),cf=Math.cos(f),sw=sk(q)*Math.PI/180,t=th(q)*D/c;
  return loop(M,(s,side)=>{const u=(.5-s)*c,cam_=.028*c*4*s*(1-s)*ss(.24,.5,q),n=cam_+side*Math.min(naca(s,1)*t,.5)*c,x=u*sf+n*cf-Math.sin(sw)*r*.06,a=sw*-1+(u*cf-n*sf)/r;return[x,Math.cos(a)*r,Math.sin(a)*r]})}),true,(i,j)=>[.5-.5*Math.cos(Math.PI*j/M),rs[i],j<=M?1:0]);
 // blade foot: the round plate each blade turns on
 const foot=mesh([[0,.62],[.31,.62],[.33,.6],[.335,.5]].map(([r,y])=>Array.from({length:28},(_,j)=>{const a=j/28*6.283185,X=Math.cos(a)*r,Z=Math.sin(a)*r;return[X,y>.5?Math.sqrt(Math.max(HUB*HUB-Z*Z,0))+(y-.6)*1.2+.012:Math.sqrt(HUB*HUB-Z*Z)-.06,Z]})),true);

 // MATERIALS: physically based. Surroundings are calculated (water colour below the surface, the stored sky above), because a metal
 // needs something to reflect and a captured cube would cost six extra pictures.
 const uni={ntex:U.ntex,...MEDIUM.uni(U),p_day:U.day,p_env:U.envt,p_cav:{value:0}};
 const pbr=(id,par,o_={})=>{const m=new THREE.MeshStandardMaterial(par);m.customProgramCacheKey=()=>'prop-'+id;m.onBeforeCompile=s=>{Object.assign(s.uniforms,uni);
  s.vertexShader=`varying vec3 vw,vo;${o_.blade?'attribute vec3 bl;varying vec3 vb;':''}\n`+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
   vo=position;${o_.blade?'vb=bl;':''}vec4 wq=vec4(transformed,1.);
   #ifdef USE_INSTANCING
   wq=instanceMatrix*wq;vo.x+=float(gl_InstanceID)*3.7;
   #endif
   vw=(modelMatrix*wq).xyz;`);
  s.fragmentShader=`#define W_P vw
varying vec3 vw,vo;${o_.blade?'varying vec3 vb;uniform float p_cav;':''}uniform float p_day;uniform sampler2D ntex,p_env;\n`+waterlight+`
  vec3 around(vec3 d){if(vw.y>.3)return d.y>0.?textureLod(p_env,vec2(atan(d.z,d.x)*.15915494+.5,sqrt(d.y)),0.).rgb:vec3(.02,.09,.13)*p_day;
return w_env(d,max(-vw.y,0.));}
`+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
   float n1=texture2D(ntex,vo.xy*.23+vo.z*.17).r,n2=texture2D(ntex,vo.zy*1.7+vo.x*.6).g;
   ${o_.tint}`).replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
   roughnessFactor=clamp(roughnessFactor+(n1-.5)*.22+(n2-.5)*.14,.2,1.);${o_.blade?'roughnessFactor=mix(roughnessFactor,.95,cv);metalnessFactor_=mix(metalnessFactor_,0.,cv);':''}`.replace(/metalnessFactor_[^;]*;/,'')).replace('#include <metalnessmap_fragment>',`#include <metalnessmap_fragment>
   ${o_.blade?'metalnessFactor*=1.-cv;':''}`).replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
   {vec3 wl=vw.y<0.?w_light(vw):vec3(1.);reflectedLight.directDiffuse*=wl;reflectedLight.directSpecular*=wl;
    vec3 nw=inverseTransformDirection(geometry.normal,viewMatrix),rw=inverseTransformDirection(reflect(-geometry.viewDir,geometry.normal),viewMatrix);
    // rough metal sees a blurred surrounding: bend the reflection towards the surface normal
    rw=normalize(mix(rw,nw,material.roughness*material.roughness));
    reflectedLight.indirectSpecular+=around(rw)*EnvironmentBRDF(geometry.normal,geometry.viewDir,material.specularColor,material.specularF90,material.roughness)*1.25;
    if(vw.y<.3)reflectedLight.indirectDiffuse=material.diffuseColor*w_amb(nw,max(-vw.y,0.))*2.;else reflectedLight.indirectDiffuse+=around(nw)*material.diffuseColor*.25;}`)};return m};
 // nickel-aluminium bronze after time in the sea: brown-gold, dull film in the hollows, cleaner towards the fast-moving tips
 const bronze=(id,b)=>pbr(id,{color:new THREE.Color(.74,.48,.22),metalness:.86,roughness:.4},{blade:b,tint:`
   float film=smoothstep(.35,.72,n1*.7+n2*.3)${b?'*(1.-.55*smoothstep(.5,.95,vb.y))':''};
   diffuseColor.rgb=mix(diffuseColor.rgb*(.86+.28*n2),vec3(.3,.235,.14),film*.5);if(vw.y<0.)diffuseColor.rgb=mix(diffuseColor.rgb,vec3(dot(diffuseColor.rgb,vec3(.4,.45,.15)))*vec3(1.12,1.,.88),.4);
   ${b?`// sheet cavitation: a ragged vapour film on the forward (suction) face behind the leading edge, larger where the water is shallower
   float hi=clamp(1.+(vw.y+4.8)*.11,1.,1.4),ex=p_cav*hi*smoothstep(.55,.95,vb.y);
   float cv=vb.z*smoothstep(0.,.12,ex*(.75+.7*texture2D(ntex,vec2(vb.y*1.3+ut*1.7,vo.x)).r)-vb.x*1.05)*smoothstep(.02,.12,ex);cv*=.55+.45*texture2D(ntex,vec2(vb.x*2.-ut*5.,vb.y*3.)).g;cv=clamp(cv*.8,0.,.7);
   diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.5,.57,.58),cv);`:''}`});
 const blades=bronze('blade',true),hubM=bronze('hub',false),steel=pbr('steel',{color:new THREE.Color(.2,.205,.21),metalness:.55,roughness:.5},{tint:'diffuseColor.rgb*=.8+.4*n1;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.2,.19,.13),smoothstep(.6,.8,n2)*.3);'}),
  paint=pbr('paint',{color:new THREE.Color(.105,.11,.118),metalness:0,roughness:.68},{tint:'float st_=texture2D(ntex,vec2(vo.x*.09,vo.y*1.9+vo.z*1.3)).r,fi=texture2D(ntex,vo.xy*3.1+vo.z*2.7).g;diffuseColor.rgb*=(.72+.36*n1)*(.88+.24*st_)*(.92+.16*fi);diffuseColor.rgb+=.03*smoothstep(.62,.85,st_);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.13,.15,.1),smoothstep(.55,.8,n1*.6+n2*.4)*.35);'});

 // ONE SIDE, built for starboard in ship axes (X forward, Y up, Z starboard); port is its mirror image, so it turns the other way
 const hubAt=new THREE.Vector3(-45.95,-3.2,3.04),exit=new THREE.Vector3(-31.1,-2.27,2.76),ax=exit.clone().sub(hubAt).normalize(),qA=new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(1,0,0),ax),LEN=exit.distanceTo(hubAt),STOCK=-48.18;
 // strut or fin between two sections: a and b are {c: centre, l: chord, t: thickness ratio}, chord along X, thickness along k
 const fin=(secs,k,cap)=>{const rows=secs.map(q=>loop(12,(s,side)=>{const n=side*naca(s,q.t)*q.l;return[q.c[0]+(.3-s)*q.l,q.c[1]+k[1]*n,q.c[2]+k[2]*n]}));
  if(cap){const z=rows[rows.length-1],m=z.reduce((a,p)=>a.map((v,i)=>v+p[i]/z.length),[0,0,0]);rows.push(z.map(p=>p.map((v,i)=>i===1?v-.035:m[i]+(v-m[i])*.93)));rows.push(z.map(()=>[m[0],m[1]-.04,m[2]]))}return mesh(rows,true)};
 const sides=[1,-1].map(sg=>{const S=new THREE.Group();S.scale.z=sg;hullRoot.add(S);const add=(g,m,par=S)=>{const x=new THREE.Mesh(g,m);par.add(x);return x};
  const sh=new THREE.Group();sh.position.copy(hubAt);sh.quaternion.copy(qA);S.add(sh);const rot=new THREE.Group();sh.add(rot);
  // hub with fairing cap; the shaft turns with it
  add(lathe([[.66,.2],[.66,.4],[.63,.45],[.5,.5],[.36,HUB],[-.4,HUB],[-.52,.5],[-.62,.45],[-.78,.36],[-.95,.25],[-1.08,.13],[-1.14,.05],[-1.15,.001]]),hubM,rot);
  add(lathe([[LEN+.6,.19],[.6,.19]],28),steel,rot);
  for(let i=0;i<5;i++){const f=add(foot,hubM,rot);f.rotation.x=i*Math.PI*.4}
  const bl=new THREE.InstancedMesh(blade,blades,5);bl.frustumCulled=false;rot.add(bl);
  // bearing barrel, V supports, stern tube fairing at the hull
  add(lathe([[2.62,.195],[2.6,.25],[2.45,.32],[2.2,.36],[1.0,.37],[.78,.4],[.7,.4],[.695,.2]]),paint,sh);
  add(lathe([[LEN+3.9,.001],[LEN+3.6,.1],[LEN+2.8,.24],[LEN+1.6,.36],[LEN+.5,.4],[LEN-1.2,.37],[LEN-2.4,.31],[LEN-3.2,.235],[LEN-3.4,.195]]),paint,sh);
  const br=hubAt.clone().addScaledVector(ax,1.72);
  for(const[z,y]of[[2.02,-1.0],[4.06,-.78]]){const d=[0,y-br.y,z-br.z],l=Math.hypot(...d),k=[0,d[2]/l,-d[1]/l],at=(t,c,q)=>({c:[br.x+(t*.12),br.y+d[1]*t,br.z+d[2]*t],l:c,t:q});
   add(fin([at(.1,.66,.24),at(.2,.6,.19),at(.32,.56,.17),at(.8,.56,.17),at(.93,.64,.2),at(1.02,.78,.24)],k),paint)}
  // rudder: fixed root fairing on the hull, stock, and the moving blade turning about the stock
  const rz=hubAt.z;add(fin([{c:[STOCK,-.5,rz],l:2.35,t:.21},{c:[STOCK,-.72,rz],l:2.2,t:.2},{c:[STOCK,-.93,rz],l:2.12,t:.2},{c:[STOCK,-.955,rz],l:2.0,t:.18},{c:[STOCK,-.956,rz],l:.02,t:.18}],[0,0,1]),paint);
  const rd=new THREE.Group();rd.position.set(STOCK,0,rz);S.add(rd);const c0=2.5,c1=2.02,yT=-1.0,yB=-4.1,sec=t=>({c:[(c0-(c0+(c1-c0)*t))*-.02,yT+(yB-yT)*t,0],l:c0+(c1-c0)*t,t:.18-.03*t});
  add(fin([{...sec(0),l:.02,t:.18},{...sec(0),l:c0-.06},{...sec(.012)},sec(.25),sec(.5),sec(.75),sec(.985)],[0,0,1],true),paint,rd);
  const st=lathe([[-.86,.17],[-1.08,.17]],24);st.rotateZ(Math.PI/2);add(st,steel,rd);
  return{S,sh,rot,bl,rd,sg}});

 // blade angle for a pitch ratio, at 0.7 of the radius
 const beta=p=>Math.atan(p/(Math.PI*.7)),b0=beta(PD),Mx=new THREE.Matrix4(),My=new THREE.Matrix4();

 // EFFECTS. (1) tip vortices: bubbly threads leaving each blade tip along the path it has just travelled
 const TS=110,tg=new THREE.BufferGeometry(),tp=[],ti=[];for(let b=0;b<5;b++)for(let i=0;i<TS;i++){for(const s of[-1,1])tp.push(i/(TS-1),s,b);if(i<TS-1){const a=(b*TS+i)*2;ti.push(a,a+1,a+2,a+1,a+3,a+2)}}
 tg.setAttribute('position',new THREE.BufferAttribute(new Float32Array(tp),3));tg.setIndex(ti);
 const vu={...MEDIUM.uni(U),ntex:U.ntex,uvis:U.uvis,t:U.t,th:{value:0},adv:{value:3},pw:{value:0},dir:{value:1}},// light on bubbles at world place p, dimmed by the water between them and the eye, plus the light of that water itself: without it they look like dark smoke far off
 LV='varying vec3 L0,L1;void air_(vec3 p){vec3 v=p-w_cam;float s=max(length(v),.01),z=max(-p.y,0.);vec3 e=exp(-w_kd*z-w_c*s);L0=e*(w_l0*1.15+w_p.w*vec3(.06,.08,.08)+w_sun*.35*w_shade(w_entry(p),z))+w_in(v/s,s);L1=e*(w_l0*.8+w_p.w*vec3(.16,.2,.2)+w_sun*.8*w_shade(w_entry(p),z));}\n',LT='varying vec3 L0,L1;vec3 lit(float k){return L0+L1*k;}';
 const vm=new THREE.ShaderMaterial({uniforms:vu,transparent:true,depthWrite:false,side:THREE.DoubleSide,vertexShader:'#define W_VERT\n'+WATERCORE+LV+`uniform float th,adv,dir;varying vec3 q;varying float ds,sn;
  vec3 at(float m,float b){float a=th+b*1.2566371-.646-6.2831853*m,r=${(R_*.985).toFixed(3)}*(1.-.1*smoothstep(0.,.8,m));return vec3(-.18-dir*adv*m,cos(a)*r,sin(a)*r);}
  void main(){float m=position.x*1.7;vec4 a=modelViewMatrix*vec4(at(m,position.z),1.),b=modelViewMatrix*vec4(at(m+.01,position.z),1.);vec3 d=normalize(b.xyz-a.xyz),c=cross(d,normalize(a.xyz));float l=length(c);vec3 s=c/max(l,.02);sn=smoothstep(.1,.45,l); // seen end-on a thread has no width to draw: fade it
   a.xyz+=s*position.y*(.022+.085*m);q=vec3(m,position.y,position.z);ds=length(a.xyz);air_((modelMatrix*vec4(at(m,position.z),1.)).xyz);gl_Position=projectionMatrix*a;}`,
  fragmentShader:`uniform sampler2D ntex;uniform float pw,uvis,t;varying vec3 q;varying float ds,sn;${LT}
  void main(){float n=texture2D(ntex,vec2(q.x*1.9+q.z*.31,q.y*.07+t*.35+q.z*.2)).r,f=texture2D(ntex,vec2(q.x*9.+q.z*.17,q.y*.3+t*.9)).g,e=1.-q.y*q.y;
   float g=texture2D(ntex,vec2(q.x*27.+q.z*.43,q.y*.8-t*.6)).r,w=pow(max(1.-q.x/1.7,0.),1.8);
   // whole near the blade, then breaking into strings of bubbles
   float a=e*mix(smoothstep(.55,.72,g*.6+f*.5),1.,smoothstep(.45,0.,q.x)*.6)*smoothstep(.6-.42*pw,.95-.3*pw,n*.6+f*.4+.15*e)*w*smoothstep(0.,.03,q.x)*pw*sn*exp(-ds/uvis*.8);if(a<.004)discard;gl_FragColor=vec4(lit(.6+f*.6),min(a*.8,.6));}`});
 const vort=sides.map(s=>{const m=new THREE.Mesh(tg,vm);m.frustumCulled=false;m.renderOrder=2;m.visible=false;s.sh.add(m);return m});
 // (2) bubbles and disturbed water, carried by the propeller race and left behind in the sea
 const N=2000,P=new Float32Array(N*3),Q=new Float32Array(N*4),V=new Float32Array(N*3),age=new Float32Array(N).fill(9),life=new Float32Array(N).fill(1),B=new Float32Array(N*3),bg=new THREE.BufferGeometry();let next=0,live=0;
 const pa=new THREE.BufferAttribute(P,3),qa=new THREE.BufferAttribute(Q,4);[pa,qa].forEach(a=>a.setUsage(THREE.DynamicDrawUsage));bg.setAttribute('position',pa);bg.setAttribute('d',qa);
 const bu={...MEDIUM.uni(U),uvis:U.uvis,ntex:U.ntex,px:{value:800}};
 const pts=new THREE.Points(bg,new THREE.ShaderMaterial({uniforms:bu,transparent:true,depthWrite:false,vertexShader:'#define W_VERT\n'+WATERCORE+LV+`attribute vec4 d;uniform float px,uvis;varying vec4 q;varying float s;
  void main(){if(d.y<.003){gl_Position=vec4(2.,2.,2.,1.);return;}vec4 m=modelViewMatrix*vec4(position,1.);float r=length(m.xyz);s=clamp(d.x*px/-m.z,1.,420.);q=vec4(d.yzw,1.);q.x*=exp(-r/uvis*.8)*smoothstep(.4,1.6,r)*(d.w>.5?1.:1.-smoothstep(20.,55.,s));gl_PointSize=s;air_(position);gl_Position=projectionMatrix*m;}`,
  // kind 0: a cluster of separate small bubbles; kind 1: soft, faint milky water
  fragmentShader:`uniform sampler2D ntex;varying vec4 q;varying float s;${LT}
  void main(){vec2 p=gl_PointCoord*2.-1.;float r=dot(p,p);if(r>1.)discard;float c=cos(q.y*6.28),e=sin(q.y*6.28);p=mat2(c,e,-e,c)*p;float a,k=.6;
   if(q.z>.5){float n=texture2D(ntex,p*.09+q.y*3.1).r;a=(1.-r)*(1.-r)*smoothstep(.25,.75,n)*q.x;k=.25;}
   else if(s<7.)a=(1.-r)*q.x*.6;
   else{vec2 g=p*(7.+5.*fract(q.y*7.3)),i=floor(g);a=0.;for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec2 o=i+vec2(x,y);float h=fract(sin(dot(o+q.y*19.,vec2(127.1,311.7)))*43758.5),w=.06+.34*pow(fract(h*7.7),3.);vec2 j=o+.2+.6*vec2(h,fract(h*31.3))-g;float l=length(j)/w;a=max(a,(1.-smoothstep(.75,1.,l))*(.62+.3*smoothstep(.2,.95,l)+.6*(1.-smoothstep(.1,.35,length(j/w+vec2(.3,.35)))))*step(.3,fract(h*13.1)));}a*=(1.-smoothstep(.1,1.,r+.7*(texture2D(ntex,p*.11+q.y*5.).r-.5)))*q.x;k=.9;}
   if(a<.004)discard;gl_FragColor=vec4(lit(k),a);}`}));
 pts.frustumCulled=false;pts.renderOrder=3;pts.visible=false;scene.add(pts);
 const emit=(p,v,l,size,al,kind)=>{const i=next=(next+1)%N;P.set(p,i*3);V.set(v,i*3);age[i]=0;life[i]=l;B[i*3]=size;B[i*3+1]=al;Q[i*4+2]=Math.random();Q[i*4+3]=kind;live=Math.max(live,l)};

 const w=new THREE.Vector3(),f=new THREE.Vector3(),yA=new THREE.Vector3(),zA=new THREE.Vector3(),e0=new THREE.Vector3(),e1=new THREE.Vector3(),st={rps:0,pitch:0,cav:[0,0],load:0,theta:0,ratio:[0,0]};let theta=0,delta=0,acc=[0,0],ac2=[0,0],washT=0;const slices_=[[],[]];
 return{state:st,sides,D,
  // e: dt real seconds, s physics state, delta drawn rudder angle (rad), under, height(x,z), velocity of the ship vx, vz
  update(dt,e){const s=e.s;theta=(theta+s.shaft*6.2831853*dt)%6.2831853;st.rps=s.shaft;st.pitch=s.pitchP;st.theta=theta;
   const near=cam.position.distanceTo(sides[0].S.getWorldPosition(w)),show=e.under||near<900;
   const db=beta(s.pitchP)-b0,T=s.T/2,Va=s.u*.95,n=s.shaft,A=Math.PI*R_*R_,race=Math.sign(T)*(Math.sqrt(Va*Va+2*Math.abs(T)/(1025*A))-Math.abs(Va));st.load=T;
   sides.forEach((q,k)=>{q.S.visible=show;if(!show)return;q.rot.rotation.x=theta;for(let i=0;i<5;i++){Mx.makeRotationX(i*Math.PI*.4);My.makeRotationY(db);q.bl.setMatrixAt(i,Mx.multiply(My))}q.bl.instanceMatrix.needsUpdate=true;
    q.rd.rotation.y=e.delta*q.sg;
    // CAVITATION ESTIMATE, not a pressure calculation. Blade loading against the pressure available at the propeller, compared with a
    // limit line shaped like the Burrill chart (0.28 * sigma^0.65, fitted by eye). Shallow or emerging propellers cavitate sooner.
    q.sh.getWorldPosition(w);const imm=e.height(w.x,w.z)-w.y,V2=Va*Va+(Math.PI*.7*n*D)**2,qd=512.5*V2+1,sig=Math.max(.02,(99000+10055*Math.max(imm-.35*D,0))/qd),tau=Math.abs(T)/(5.7*qd),ratio=tau/(.28*Math.pow(sig,.65));
    const aim=n<.4?0:ss(.85,1.75,ratio)*ss(.4,1.2,n)*(1+.5*ss(1.6,1,imm/R_));st.ratio[k]=ratio;st.cav[k]+=(cl(aim)-st.cav[k])*Math.min(1,dt*2.2)});
   const cav=(st.cav[0]+st.cav[1])/2;uni.p_cav.value=cav;vu.pw.value=cav;vu.th.value=theta;vu.dir.value=T<0?-1:1;vu.adv.value=cl((Math.abs(Va)+Math.abs(race)*.6)/Math.max(n,.5),.8,6);bu.px.value=e.h*.96;
   vort.forEach(m=>m.visible=e.under&&near<220&&cav>.01);
   const on=e.under&&near<260;
   sides.forEach((q,k)=>{if(!on||!(dt>0))return;q.sh.updateWorldMatrix(true,false);const M_=q.sh.matrixWorld;w.setFromMatrixPosition(M_);f.setFromMatrixColumn(M_,0).normalize();yA.setFromMatrixColumn(M_,1).normalize();zA.setFromMatrixColumn(M_,2).normalize();
    const c=st.cav[k],ld=cl(Math.abs(T)/5.5e5),dr=-Math.sign(T||1);acc[k]+=dt*430*c;ac2[k]+=dt*26*Math.sqrt(ld)*ss(.2,1,n);
    // a: position on the disc; the ship's own motion within the frame spreads the points evenly along the path
    const put=(a,r,x,sp,l,size,al,kind)=>{const cy=Math.cos(a)*r,cz=Math.sin(a)*r,j=Math.random()*dt,sw=(kind?.7:1.5)*sp,g=()=>(Math.random()-.5)*.7,tY=-Math.sin(a),tZ=Math.cos(a),v=i=>f.getComponent(i)*race*-(.7+.5*Math.random())+(yA.getComponent(i)*tY+zA.getComponent(i)*tZ)*sw+g();
     emit([w.x+f.x*x+yA.x*cy+zA.x*cz-e.vx*j,w.y+f.y*x+yA.y*cy+zA.y*cz,w.z+f.z*x+yA.z*cy+zA.z*cz-e.vz*j],[v(0),v(1),v(2)],l,size,al,kind)};
    while(acc[k]>1){acc[k]--;const i=Math.random()*5|0,tip=Math.random();put(theta+i*1.2566-.646*tip-Math.random()*.25,R_*(.72+.28*Math.sqrt(tip)),-.2+dr*-.0-Math.random()*.3,cl(n/4),.9+Math.random()*2.2,.07+.42*Math.random()**3,.4+.5*Math.random(),0)}
    while(ac2[k]>1){ac2[k]--;put(Math.random()*6.283,R_*Math.sqrt(Math.random())*.95,dr*(.4+Math.random()*.6),cl(n/4),1.6+Math.random()*2.2,.9+Math.random()*1.1,.05+.07*ld,1)}});
   // WASH: how strongly the race is stirred at each distance from the propellers. Every 0.12 s a slice of water leaves the disc with the thrust of
   // that moment, drifts away with the race and the ship's own way, and calms down. So the wash grows, stops and turns round with the propellers.
   {const on_=e.under&&near<260,u_=s.u;washT+=dt;const drift=x=>-u_-race*(.35+.65/(1+Math.abs(x+45.95)*.13));wash.wq.value.x=(wash.wq.value.x+(u_+race*.75)*dt)%1000;
    for(let k=0;k<2;k++){const L_=slices_[k];for(const q of L_){q.x+=drift(q.x)*dt;q.a+=dt;q.s*=Math.exp(-dt/7)}
     if(washT>=.12){const ld=cl(Math.abs(T)/4.6e5);L_.unshift({x:-45.95,s:Math.pow(ld,.7)*ss(.15,1,n)*(1+1.2*st.cav[k]),a:0});if(L_.length>90)L_.pop()}
     if(on_){const W=wash.ws.value;for(let i=0;i<32;i++)W[k*32+i]=0;let p=null;for(const q of L_){if(p){const lo=Math.min(p.x,q.x)-1.1,hi=Math.max(p.x,q.x)+1.1;for(let i=Math.max(0,Math.ceil((lo+98)/2.2-.5)),j=Math.min(31,Math.floor((hi+98)/2.2-.5));i<=j;i++){const v=(p.s+q.s)*.5*cl((i+.5)/5)*cl((31.5-i)/3);if(v>W[k*32+i])W[k*32+i]=v}}p=q}}}
    if(washT>=.12)washT%=.12;
    let m=0;if(on_)for(const v of wash.ws.value)m=Math.max(m,v);wash.wq.value.w=on_?m:0;if(on_){hullRoot.updateWorldMatrix(true,false);wash.wm.value.copy(hullRoot.matrixWorld).invert();
     // behind a turning ship the wash curves away; behind a turned rudder it leaves at an angle
     wash.wv.value.set(cl(s.r/Math.max(2,Math.abs(u_)),-.02,.02)*.5,-Math.tan(cl(e.delta,-.6,.6)*.5)*ss(0,1.5,race),0)}}
   if(live>0){live-=dt;const dg=Math.exp(-dt*.75);for(let i=0;i<N;i++){const d=i*4;if(age[i]>=life[i]){Q[d+1]=0;continue}age[i]+=dt;const j=i*3,u=age[i]/life[i],kind=Q[d+3];V[j]*=dg;V[j+1]=V[j+1]*dg+(kind?.02:.32)*dt;V[j+2]*=dg;for(let c=0;c<3;c++)P[j+c]+=V[j+c]*dt;
     if(P[j+1]>-.15)age[i]=life[i];Q[d]=B[j]*(1+(kind?2.2:1.4)*u);Q[d+1]=B[j+1]*Math.min(1,age[i]*(kind?4:14))*(1-u)*(1-u)}pa.needsUpdate=qa.needsUpdate=true}
   pts.visible=e.under&&live>0;
   // (3) shimmer of the race, drawn in look.js: a tapering band from each propeller to 14 m behind it
   const amp=on?cl(Math.abs(race)/3.5)*ss(.3,1.5,n)*(1-ss(25,60,near)):0;look.shimmer(amp);if(amp>0)sides.forEach((q,k)=>{q.sh.getWorldPosition(w);f.set(1,0,0).applyQuaternion(q.sh.getWorldQuaternion(new THREE.Quaternion())).normalize();const dr=-Math.sign(T||1);
     e0.copy(w).addScaledVector(f,dr*.8);e1.copy(w).addScaledVector(f,dr*14);const r0=R_/Math.max(1,e0.distanceTo(cam.position)),r1=1.5*R_/Math.max(1,e1.distanceTo(cam.position)),kf=.5/Math.tan(cam.fov*Math.PI/360);
     e0.project(cam);e1.project(cam);look.band(k,e0.z<1&&e1.z<1?[e0.x*.5+.5,e0.y*.5+.5,e1.x*.5+.5,e1.y*.5+.5]:null,r0*kf,r1*kf)});
  }}};
