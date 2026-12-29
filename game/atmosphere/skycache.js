// Clouds are the dearest thing in the sky to calculate, so they are never calculated twice. Here they are drawn into pictures that everything else looks up:
//  the view of the sky (two thirds of the screen size, a quarter of its points new each frame, the rest found again from the frame before),
//  the whole sky by direction (for reflections and haze), the cloud shadows on the sea and the land, and the weather map all of them read.
//  The last three are refreshed a strip at a time, so no single frame pays for all of it. The shader code of the clouds is in clouds.js.
window.SKYCACHE=function(o){const{R,U,scene,cam,common}=o,C=CLOUDS,gl=R.getContext(),EW=512,EH=256,SH=512,SPAN=64000,STRIPS=8,ROWS=8,MW=1024,MROWS=16,M2=768,M2ROWS=24;let SCALE=2/3; // size of the clouds in the picture, set by the graphics settings
 const rt=(w,h,type)=>new THREE.WebGLRenderTarget(w,h,{type,depthBuffer:false,minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter}),HF=THREE.HalfFloatType,B8=THREE.UnsignedByteType;
 let view=rt(2,2,HF),hist=rt(2,2,HF);const part=new THREE.WebGLMultipleRenderTargets(2,2,2,{type:HF,depthBuffer:false,minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter}),env=rt(EW,EH,HF);env.texture.generateMipmaps=true;env.texture.minFilter=THREE.LinearMipmapLinearFilter; /* smaller copies: soft reflections in calm water (ocean.js) */env.texture.wrapS=THREE.RepeatWrapping;let front=rt(SH,SH,B8),back=rt(SH,SH,B8),mapA=rt(MW,MW,HF),mapB=rt(MW,MW,HF),mid=rt(M2,M2,HF),midB=rt(M2,M2,HF);
 const V2=(x=0,y=0)=>new THREE.Vector2(x,y),V4=()=>({value:new THREE.Vector4()}),tri=new THREE.BufferGeometry();
 tri.setAttribute('position',new THREE.BufferAttribute(new Float32Array([-1,-1,0,3,-1,0,-1,3,0]),3));
 const cen={value:V2()},ip={value:cam.projectionMatrixInverse},cw={value:cam.matrixWorld},vpx={value:.001},full={value:V2(2,2)},cell={value:new THREE.Vector3(1,0,0)},jt={value:0},hs={value:null},pt={value:null},pd={value:null},driftm={value:V2()},pm={value:new THREE.Matrix4()},drift={value:V2()},z_={value:0},cmid={value:V2()};
 Object.assign(U,{cmap:{value:mapA.texture},n3:{value:null},d3:{value:null},cmc:V4(),cb_:V4(),cm2:{value:mid.texture},cmd_:V4(),mq:V4(),hq:V4(),cp:V4(),cq:V4(),evo:{value:0},shaft:{value:0},topmax:{value:3000},gap_:{value:V2(3000,3000)},cofm:{value:V2()},cofh:{value:V2()},mdir:{value:V2(-1,0)},hdir:{value:V2(1,0)},undl:{value:1}});for(const k of['slA','slB','slC','ldir'])U[k]={value:new THREE.Vector3()};
 const pass=(name,uniforms,vs,fs)=>{const m=new THREE.Mesh(tri,new THREE.ShaderMaterial({uniforms:{...U,...uniforms},depthTest:false,depthWrite:false,vertexShader:vs,fragmentShader:fs})),s=new THREE.Scene();m.frustumCulled=false;s.add(m);s.name=name;s.matrixWorldAutoUpdate=false;PASSES.push(s);return s};
 const VS='varying vec2 q;void main(){q=position.xy;gl_Position=vec4(position.xy,0.,1.);}';
 // THE 3D NOISES, made once, slice by slice, on the graphics card
 const volume=(n,fs)=>{const t=new THREE.WebGL3DRenderTarget(n,n,n);t.depthBuffer=false;const x=t.texture;x.type=B8;x.format=THREE.RGBAFormat;x.wrapS=x.wrapT=x.wrapR=THREE.RepeatWrapping;x.magFilter=THREE.LinearFilter;x.minFilter=THREE.LinearFilter;x.generateMipmaps=false;
  const s=pass('Cloud noise',{z_},VS,fs);for(let i=0;i<n;i++){z_.value=(i+.5)/n;R.setRenderTarget(t,i);R.render(s,cam)}
  R.setRenderTarget(null);const h=R.properties.get(x).__webglTexture;R.state.activeTexture(gl.TEXTURE0);R.state.bindTexture(gl.TEXTURE_3D,h);gl.generateMipmap(gl.TEXTURE_3D);gl.texParameteri(gl.TEXTURE_3D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);R.state.unbindTexture();s.children[0].material.dispose();return x};
 const RAY=`uniform mat4 ip,cw;uniform vec2 full;uniform vec3 cell;uniform float jt;vec3 ray(vec2 px){vec4 e=ip*vec4(px/full*2.-1.,1.,1.);return normalize(mat3(cw)*(e.xyz/e.w));}`;
 const N=c=>c+common+C.LIB+C.MARCH;
 // cell: pixels of the finished picture per pixel drawn here, and which one of them it is this time
 const sv=pass('Clouds in view',{ip,cw,full,cell,jt,vpx},VS,N('#define AIR\n#define SHEETS\n#define FINE true\n#define EYEMAX 1e6\n#define STEPS 132\n#define LN 5\n#define LSTEP 45.\n#define RN 12\n#define SK 1.\nuniform float vpx;\n#define PXA vpx\nlayout(location=1) out highp vec4 dist_;\n')+RAY+`void main(){vec2 px=floor(gl_FragCoord.xy)*cell.x+cell.yz+.5;vec3 d=ray(px);
   gl_FragColor=clouds(d,fract(52.9829189*fract(dot(floor(px),vec2(.06711056,.00583715)))+jt),airSky(d));dist_=vec4(far_,0.,0.,1.);}`);
 // puts the new points into place and finds the others again in the last picture, moved with the camera and with the clouds
 const sr=pass('Clouds, joining',{ip,cw,full,cell,pt,pd,hs,pm,drift,driftm},VS,common+RAY+`uniform sampler2D pt,pd,hs;uniform mat4 pm;uniform vec2 drift,driftm,gap_;uniform vec4 cb_,mq;void main(){vec2 f=floor(gl_FragCoord.xy),c=floor(f/2.),r=f-c*2.;ivec2 L=textureSize(pt,0)-1,i=ivec2(c);
   vec4 n=texelFetch(pt,min(i,L),0),lo=n,hi=n;ivec2 J=min(i,L);for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){if(x==0&&y==0)continue;vec4 v=texelFetch(pt,clamp(i+ivec2(x,y),ivec2(0),L),0);if(v.a<lo.a)J=clamp(i+ivec2(x,y),ivec2(0),L);lo=min(lo,v);hi=max(hi,v);}
   vec4 up=textureLod(pt,(gl_FragCoord.xy-cell.yz-.5+1.)/2./vec2(L+1),0.);bool fresh=distance(r,cell.yz)<.5;
   vec3 d=ray(gl_FragCoord.xy);float cy=cameraPosition.y,h=cb_.x+350.,t=abs(d.y)<.004?60000.:clamp((h-cy)/d.y,0.,60000.);if((h-cy)*d.y<0.)t=60000.;
   // where the cloud in this direction really is: middle clouds four kilometres up move past the camera differently from the low ones below them, and with another wind
   float s_=texelFetch(pd,J,0).r;if(s_>0.)t=s_;t=max(t,400.);
   vec3 P=d*t;P.xz-=mq.x>.004&&cy+d.y*t+t*t*7.85e-8>gap_.y?driftm:drift;vec4 q=pm*vec4(P,1.);vec2 u=q.xy/q.w*.5+.5;vec4 o=fresh?n:up;
   if(q.w>0.&&all(greaterThan(u,vec2(0.)))&&all(lessThan(u,vec2(1.)))){vec4 k=(hi-lo)*.35+.012,e=clamp(textureLod(hs,u,0.),lo-k,hi+k);o=fresh?mix(e,n,.3):e;}
   gl_FragColor=o;}`);
 // what the sea mirrors is the sky as seen from the sea, also when the camera flies among the clouds (EYEMAX).
 // From high up every patch of sea mirrors another part of the sky, which one picture cannot hold: single clouds would become streaks, so there only their mean is left.
 const se=pass('Sky for reflections',{},VS,N(`#define AIR\n#define SHEETS\n#define FINE false\n#define EYEMAX 60.\n#define STEPS 48\n#define LN 3\n#define LSTEP 90.\n#define RN 6\n#define SK 1.9\n#define PXA ${(6.2832/EW).toFixed(6)}\n`)+'varying vec2 q;void main(){vec2 u=q*.5+.5;float a=(u.x-.5)*6.2831853,y=u.y*u.y,r=sqrt(max(1.-y*y,0.));vec3 d=vec3(cos(a)*r,y,sin(a)*r),k=airSky(d);vec4 c=clouds(d,.5,k);float f=smoothstep(250.,1100.,cameraPosition.y);c=mix(c,vec4(hor*.45*cover,1.-.5*cover),f);gl_FragColor=vec4(k*c.a+c.rgb+flashOn(d,c.a*skyT),c.a);}');
 // shadow: how much light is lost on the way from the Sun to the sea, looked up at a fixed height in the cloud layer (see cen in begin)
 const ss=pass('Cloud shadows',{cen},VS,common+C.LIB+`uniform vec2 cen;varying vec2 q;void main(){float ky=max(key.y,.12),h0=cgeo.x+cgeo.y*.3;vec2 g=cen+q*${(SPAN/2).toFixed(1)}-key.xz/ky*h0;float lo=min(cb_.x,cb_.y-90.),st=(min(topmax,8000.)-lo)/12.,s=0.;
   for(int i=0;i<12;i++){float h=lo+st*(float(i)+.5);vec2 p=g+key.xz/ky*h;vec4 m=cmp(p,h);vec4 r=rough_(m,p,h);if(!mid_(r)&&most(r)>-.42)s+=dens(r,p,h,5.4,false)*SIG(r,h)*st/ky*.55;if(s>6.)break;}
   if(mq.x>.004&&s<6.)for(int i=0;i<4;i++){float h=mq.y+(float(i)-.7)*mq.z*.36;vec2 p=g+key.xz/ky*h;vec4 r=rough_(vec4(-1.,1.,-1.,0.),p,h);if(r.w>-.42)s+=dens(r,p,h,5.4,false)*SIG(r,h)*mq.z*.36/ky*.55;}gl_FragColor=vec4(1.-exp(-s*.55));}`);
 const sm=pass('Weather map',{cmid},VS,C.MAP),cmn={value:new THREE.Vector4()},s2=pass('Weather map, upper levels',{cmd_:cmn},VS,C.MAP2);
 // seen from above, the clouds lie in front of the sea and the land: they are laid over the finished scene
 const top=new THREE.Mesh(tri,new THREE.ShaderMaterial({uniforms:U,transparent:true,depthTest:false,depthWrite:false,blending:THREE.CustomBlending,blendEquation:THREE.AddEquation,blendSrc:THREE.OneFactor,blendDst:THREE.SrcAlphaFactor,blendSrcAlpha:THREE.ZeroFactor,blendDstAlpha:THREE.OneFactor,vertexShader:'void main(){gl_Position=vec4(position.xy,0.,1.);}',
  fragmentShader:'uniform sampler2D skyt;uniform vec2 res;void main(){vec4 c=textureLod(skyt,gl_FragCoord.xy/res,0.);if(c.a>.998)discard;gl_FragColor=c;}'}));top.frustumCulled=false;top.renderOrder=9;top.visible=false;top.name='Clouds from above';scene.add(top);
 const draw=(t,s,x,y,w,h)=>{t.viewport.set(0,0,t.width,t.height);t.scissor.set(x,y,w,h);t.scissorTest=true;R.setRenderTarget(t);R.render(s,cam)};
 let moved=0,oldT=0,mt=0,k=0,j=0,mj=0,filled=false,age=0,seq=0,shade=0;U.envt.value=env.texture;U.skyt.value=view.texture;
 const begin=()=>{const c=U.cgeo.value,s=U.key.value,f=(c.x+c.y*.3)/Math.max(s.y,.12),g=SPAN/SH,o=U.coff.value;cen.value.set(Math.round((cam.position.x+s.x*f-o.x)/g)*g,Math.round((cam.position.z+s.z*f-o.y)/g)*g)};
 const swap=()=>{const t=front;front=back;back=t;U.csm.value=front.texture;U.csc.value.set(cen.value.x,cen.value.y,1/SPAN)};
 const mbegin=()=>{const g=C.MAPSPAN/MW,o=U.coff.value;cmid.value.set(Math.round((cam.position.x-o.x)/g)*g,Math.round((cam.position.z-o.y)/g)*g)},mswap=()=>{const t=mapA;mapA=mapB;mapB=t;U.cmap.value=mapA.texture;U.cmc.value.set(cmid.value.x,cmid.value.y,1/C.MAPSPAN,0)};
 let m2j=0;const m2begin=()=>{const g=C.SPAN2/M2,r=(v,o)=>Math.round((v-o)/g)*g,a=U.cofm.value,b=U.coff.value,c=cam.position;cmn.value.set(r(c.x,a.x),r(c.z,a.y),r(c.x,b.x),r(c.z,b.y))},m2swap=()=>{const t=mid;mid=midB;midB=t;U.cm2.value=mid.texture;U.cmd_.value.copy(cmn.value);m2j=0};
 const remap2=()=>{m2begin();draw(midB,s2,0,0,M2,M2);m2swap()},remap=()=>{mbegin();draw(mapB,sm,0,0,MW,MW);mswap();mj=0};
 // SHADE ON THE SHIP, one number from the shadow picture. Copying it out of the graphics card, even much later, made the browser wait up to 23 ms now and then.
 // So the card answers ten yes-or-no questions instead, one for each binary digit: is a dot drawn or not? Such answers arrive by themselves and nothing ever waits.
 const BITS=10,spot=V2(),bit={value:0},dot_=new THREE.WebGLRenderTarget(1,1,{depthBuffer:false}),qs=Array.from({length:BITS},()=>gl.createQuery());let asked=false;
 const sq=pass('Shade on the ship',{spot:{value:spot},bit,shp:{value:null}},VS,`precision highp int;uniform sampler2D shp;uniform vec2 spot;uniform int bit;void main(){ivec2 c=ivec2(spot);float s=0.;for(int i=0;i<9;i++)s+=texelFetch(shp,c+ivec2(i%3,i/3),0).r;
   if(((int(s/9.*1023.+.5)>>bit)&1)==0)discard;gl_FragColor=vec4(1.);}`),su_=sq.children[0].material.uniforms;
 const ask=p=>{if(asked||!p)return;const c=U.cgeo.value,s=U.key.value,f=(c.x+c.y*.3)/Math.max(s.y,.12),d=U.coff.value,m=U.csc.value,u=v=>Math.max(0,Math.min(SH-3,Math.floor(v*SH)-1));
  spot.set(u((p.x+s.x*f-d.x-m.x)*m.z+.5),u((p.z+s.z*f-d.y-m.y)*m.z+.5));su_.shp.value=front.texture;R.setRenderTarget(dot_);for(let i=0;i<BITS;i++){bit.value=i;gl.beginQuery(gl.ANY_SAMPLES_PASSED,qs[i]);R.render(sq,cam);gl.endQuery(gl.ANY_SAMPLES_PASSED)}asked=true};
 const answer=()=>{if(!asked)return;for(const q of qs)if(!gl.getQueryParameter(q,gl.QUERY_RESULT_AVAILABLE))return;let v=0;qs.forEach((q,i)=>{if(gl.getQueryParameter(q,gl.QUERY_RESULT))v|=1<<i});asked=false;shade=v/1023};
 // a sudden change (weather picked by hand at once, a new place, a new time of day) cannot be blended in from the last picture
 const was=new Float32Array(20).fill(1e9),now=new Float32Array(20),oldP=new THREE.Vector3(),oldC=V2(),oldM=V2(),vp=new THREE.Matrix4(),old=new THREE.Matrix4(),mv=new THREE.Matrix4(),ORD=[[0,0],[1,1],[1,0],[0,1]];
 const jumped=()=>{const p=U.cp.value,q=U.cq.value,b=U.cb_.value;now.set([p.x,p.y,p.z,p.w,Math.max(q.x,.26),q.y,q.z,U.hq.value.x,U.mq.value.x,b.x/1500,b.y/1500,b.z/2000,U.key.value.y*2.5,U.gloom.value,U.shaft.value,U.mist.value,U.mq.value.y/6000,U.mq.value.z/2000,U.mq.value.w,U.hq.value.z]);let d=0;for(let i=0;i<20;i++)d=Math.max(d,Math.abs(now[i]-was[i]));was.set(now);moved=d;return d>.12};
 return{env,get view(){return view},get shade(){return shade},get map(){return mapA},set size(v){SCALE=v},get shadows(){return front},ship:null,
  // w, h: size of the canvas in pixels
  update(w,h,under){cam.updateMatrixWorld();if(!U.n3.value){U.n3.value=volume(128,C.SHAPE);U.d3.value=volume(32,C.DETAIL)}
   const c=cam.position,cut=!filled||jumped()||Math.abs(c.x-oldP.x)+Math.abs(c.y-oldP.y)+Math.abs(c.z-oldP.z)>900,n=EW/STRIPS,low=U.cover.value>.005,midc=U.mq.value.x>.004,any=low||midc,sky=any||U.hq.value.x>.01||U.hq.value.z>.01,up2=midc||U.cp.value.w>.004;answer();
   if(cut&&up2)remap2();else if(up2&&(mt&3)===0){if(m2j===0)m2begin();const r=M2/M2ROWS;draw(midB,s2,0,m2j*r,M2,r);if(++m2j===M2ROWS)m2swap()}
   if(cut&&any)remap();else if(any&&(++mt&1||moved>2e-4||U.evo.value-oldT>.05)){if(mj===0)mbegin();const r=MW/MROWS;draw(mapB,sm,0,mj*r,MW,r);if(++mj===MROWS)mswap(),mj=0} // clouds grow slowly: every second picture is enough, unless time runs fast or the weather is changing
   oldT=U.evo.value;
   if(cut||U.flash.value>.01&&(age&3)===0)draw(env,se,0,0,EW,EH);else{draw(env,se,k*n,0,n,EH);k=(k+1)%STRIPS}
   const lit=any&&U.key.value.y>.02;if(!any)shade=0;if(cut){begin();draw(back,ss,0,0,SH,SH);swap();j=0;ask(o.at&&o.at())}else if(lit){if(j===0)begin();const r=SH/ROWS;draw(back,ss,0,j*r,SH,r);if(++j===ROWS){j=0;swap();ask(o.at&&o.at())}}
   U.over.value=sky&&c.y>Math.min(U.cb_.value.x,U.cb_.value.y-90)-90&&!under?1:0;top.visible=!!U.over.value;
   if(!under){const W=Math.max(2,Math.ceil(w*SCALE)),H=Math.max(2,Math.ceil(h*SCALE));let fresh=cut||age===0;if(view.width!==W||view.height!==H){view.setSize(W,H);hist.setSize(W,H);part.setSize(Math.ceil(W/2),Math.ceil(H/2),2);fresh=true}
    full.value.set(W,H);vpx.value=2*Math.tan(cam.fov*Math.PI/360)/H;
    // screen of the last picture, worked out relative to the camera, so large distances lose nothing
    mv.copy(cam.matrixWorldInverse).setPosition(0,0,0);vp.multiplyMatrices(cam.projectionMatrix,mv);pm.value.copy(old).multiply(mv.makeTranslation(c.x-oldP.x,c.y-oldP.y,c.z-oldP.z));old.copy(vp);drift.value.set(U.coff.value.x-oldC.x,U.coff.value.y-oldC.y);driftm.value.set(U.cofm.value.x-oldM.x,U.cofm.value.y-oldM.y);
    if(!sky){R.setRenderTarget(view);R.setClearColor(0,1);R.clear();R.setClearColor(0,0);age=-1}
    else if(fresh){cell.value.set(1,0,0);jt.value=0;R.setRenderTarget(view);R.render(sv,cam)}
    else{const a=ORD[seq&3];cell.value.set(2,a[0],a[1]);jt.value=(seq>>2)*.618034%1;seq=(seq+1)%4096;R.setRenderTarget(part);R.render(sv,cam);pt.value=part.texture[0];pd.value=part.texture[1];const t=hist;hist=view;view=t;hs.value=hist.texture;R.setRenderTarget(view);R.render(sr,cam)}
    U.skyt.value=view.texture;age++}else age=0;
   oldP.copy(c);oldC.copy(U.coff.value);oldM.copy(U.cofm.value);filled=true;R.setRenderTarget(null)}}};
