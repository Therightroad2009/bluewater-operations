// WATER RUNNING DOWN THE SIDES. A small flow calculation on the plating, port and starboard, from 2 m below to 10.5 m above the design waterline, 11 x 13 cm a cell, on the graphics card.
// Every cell knows: r how much water runs there, g how damp the paint is, b how much of the water is white. shipmat.js draws the hull from it. Visual only.
// WHERE WATER COMES FROM: the sea that stands against that place (row 0 and 1 of wetship.js), each splash of the bow (WETSHIP.side), the mooring openings, the anchor pockets, rain.
// WHAT IT DOES: it runs down, thick water faster than a thin film, faster in some lanes than in others and never quite straight; so an even sheet breaks up into tongues and threads of its own,
// different after every wave. Under way it is dragged a little aft. It thins out, leaves damp paint behind, and that dries in patches by wind, sun and rain.
// EST: speeds, thinning and drying are chosen by eye. It is no calculation of real film thickness.
window.HULLFILM=function({R}){const W=1024,H=96,NY=WETSHIP.NY,N=56,half={type:THREE.HalfFloatType,format:THREE.RGBAFormat,depthBuffer:false,stencilBuffer:false,generateMipmaps:false,minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter};
 const rt=[0,1].map(()=>new THREE.WebGLRenderTarget(W,H*2,half)),hits=new Float32Array(N*NY*2*4),ht=new THREE.DataTexture(hits,N,NY*2,THREE.RGBAFormat,THREE.FloatType);ht.minFilter=ht.magFilter=THREE.NearestFilter;ht.needsUpdate=true;
 const u={old:{value:null},ws:WETSHIP.uniform,hit:{value:ht},dt:{value:0},t:{value:0},us:{value:0},dry:{value:1},rain:{value:0},an:WETSHIP.anchor,start:{value:1}},O=WETSHIP.OUT;
 const tri=new THREE.BufferGeometry();tri.setAttribute('position',new THREE.BufferAttribute(new Float32Array([-1,-1,0,3,-1,0,-1,3,0]),3));
 const mesh=new THREE.Mesh(tri,new THREE.ShaderMaterial({uniforms:u,depthTest:false,depthWrite:false,blending:THREE.NoBlending,vertexShader:'void main(){gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:`uniform sampler2D old,ws,hit;uniform float dt,t,us,dry,rain,start;uniform vec4 an;
  float h1(vec2 p){vec3 q=fract(p.xyx*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}float vn(vec2 p){vec2 i=floor(p),f=p-i;f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1.,0.)),f.x),mix(h1(i+vec2(0.,1.)),h1(i+1.),f.x),f.y);}
  vec4 ws_(float x,int r){float k=clamp((x+56.)*.5,0.,55.),i=floor(k);return mix(texelFetch(ws,ivec2(int(i),r),0),texelFetch(ws,ivec2(int(min(i+1.,55.)),r),0),smoothstep(0.,1.,k-i));}
  float hit_(float x,float y,int o){vec2 q=vec2(clamp((x+56.)*.5,0.,55.),clamp((y+1.)*.5-.5,0.,11.)),i=floor(q),f=q-i;f=f*f*(3.-2.*f);ivec2 a=ivec2(i),b=min(a+1,ivec2(55,11));return mix(mix(texelFetch(hit,ivec2(a.x,a.y+o),0).r,texelFetch(hit,ivec2(b.x,a.y+o),0).r,f.x),mix(texelFetch(hit,ivec2(a.x,b.y+o),0).r,texelFetch(hit,ivec2(b.x,b.y+o),0).r,f.x),f.y);}
  void main(){vec2 c=gl_FragCoord.xy;int k=c.y>${H}.?1:0;float sd=float(k)*61.,x=c.x*${(112/W).toFixed(6)}-56.,y=(c.y-float(k)*${H}.)*${(12.5/H).toFixed(6)}-2.;
   // the plating itself: smoother and rougher lanes, wide and narrow ones, winding a little
   float w1=vn(vec2(x*.55+sd,y*.21)),lx=x+(w1-.5)*1.5,la=vn(vec2(lx*1.25+sd,y*.16))*.5+vn(vec2(lx*3.4+sd,y*.3+7.))*.5,side=vn(vec2(x*1.9+sd,y*.8+3.))-.5;
   vec4 a=texture2D(old,vec2(c.x,c.y)/vec2(${W}.,${H*2}.));float v=(.10+2.7*a.r/(a.r+.55))*(.30+1.45*la*la*1.6);
   vec2 q=vec2(x+(us*.022*(.4+a.r)+side*v*.55)*dt,min(y+v*dt,10.3));q=vec2((q.x+56.)*${(1/112).toFixed(8)},clamp((q.y+2.)*${(H/12.5).toFixed(5)},.5,${H-.5})/${H*2}.+float(k)*.5);
   vec4 s=texture2D(old,q);if(start>.5)s=a=vec4(0.);float h=s.r,g=a.g,f=s.b;
   h-=dt*(.055*h+.50*h*h*(.55+.9*la));h=max(h-dt*.012,0.);f*=exp(-dt/1.5);
   // the sea against the side, with the small chop on it
   vec4 L=ws_(x,k);float yl=L.x+(vn(vec2(x*.9+sd,t*.8))-.85)*.30+(vn(vec2(x*3.1+sd,t*1.9))-.85)*.14;if(y<yl){h=1.;g=1.;f=max(f*step(.02,dt),clamp(L.z,0.,1.)*smoothstep(yl-.7,yl-.05,y)*smoothstep(.42,.7,vn(vec2(x*.33+sd,t*.35))*.6+vn(vec2(x*1.3+sd,t*.9))*.4));}
   // a splash: torn into patches, each one different
   float m=hit_(x,y,k*12);if(m>.02){float e=floor(t*1.6),n0=vn(vec2(x*.62+e*7.3+sd,y*.5+e*3.1)),n1=vn(vec2(x*2.3-e*5.1+sd,y*1.7+e)),n2=vn(vec2(x*7.+e*11.,y*4.6)),p=n0*.5+n1*.32+n2*.18,b=clamp(m,0.,1.),co=smoothstep(.98-.72*b,1.16-.72*b,p+.12);float z=1.-exp(-dt*4.5);h+=max(0.,co*(.28+.42*b)-h)*z;f+=max(0.,co*b*.42-f)*z;g=min(1.,g+m*dt*.35);}
   // out of the mooring openings and over the lower lip of the anchor pocket
   ${O.map((o,i)=>`{float D=k==1?texelFetch(ws,ivec2(${N+i},2),0).w:texelFetch(ws,ivec2(${N+i},2),0).z,e=smoothstep(${(o[1]/2).toFixed(3)},${(o[1]/2-.16).toFixed(3)},abs(x-${o[0].toFixed(3)}))*smoothstep(5.10,5.22,y)*smoothstep(5.44,5.34,y);if(D*e>.004){float r=vn(vec2(x*5.+sd,t*2.3))*.6+vn(vec2(x*13.,t*4.1))*.4,z=e*smoothstep(.75-.75*D,1.05-.6*D,r);h=max(h,z*(.4+.8*D));f=max(f,z*D);}}`).join('\n   ')}
   {float D=k==1?an.y:an.x,e=smoothstep(.95,.78,abs(x-43.98))*smoothstep(3.10,3.22,y)*smoothstep(3.46,3.36,y);if(D*e>.004){float r=vn(vec2(x*5.+sd,t*2.3))*.6+vn(vec2(x*12.,t*3.7))*.4,z=e*smoothstep(.8-.75*D,1.1-.6*D,r);h=max(h,z*(.35+.7*D));f=max(f,z*D*.8);}
    vec2 d=abs(vec2(x-44.14-.2*(y-4.09),y-4.09))-vec2(.93,.62);if(max(d.x,d.y)<0.)h=f=0.;} // nothing runs across the hole
   h=max(h,rain*.16*(.3+la)*step(.55,vn(vec2(lx*2.6+sd,y*.4+t*.7))));
   g=max(g-dt*dry*(.45+1.1*vn(vec2(x*.8+sd,y*.55))*(.6+.8*vn(vec2(x*3.7,y*2.9+sd)))),g+(max(g,min(1.,h*2.2))-g)*(1.-exp(-dt*2.5)));
   gl_FragColor=vec4(clamp(h,0.,1.5),clamp(g,0.,1.),clamp(min(f,h*2.5),0.,1.),1.);}`}));mesh.frustumCulled=false;const scene=new THREE.Scene(),eye=new THREE.Camera();scene.add(mesh);scene.name='Water on the sides';scene.userData.sim=1;
 let k=0,late=0;const rate=new Float32Array(N*NY*2);
 return{get texture(){return rt[k].texture},
  // sdt: simulated time of this picture; far: too far away to be seen. us: speed m/s
  draw(sdt,far,us){if(!(sdt>0))return;const w=WETSHIP.weather,H_=WETSHIP.hits,e=Math.exp(-sdt/.2);for(let i=0;i<rate.length;i++){rate[i]=rate[i]*e+(1-e)*Math.min(1.2,H_[i]/sdt*.3);H_[i]=0}
   if(far){late=Math.min(30,late+sdt);return}for(let i=0;i<rate.length;i++)hits[i*4]=rate[i];ht.needsUpdate=true;
   const all=Math.min(sdt+late,4),n=Math.min(4,Math.max(1,Math.ceil(all/.07)));late=0;u.us.value=us;u.dry.value=w.dry/70;u.rain.value=w.rain;u.dt.value=all/n;
   const ac=R.autoClear,cp=R.clippingPlanes,t0=R.getRenderTarget();R.autoClear=false;R.clippingPlanes=[];for(let i=0;i<n;i++){u.t.value=(u.t.value+u.dt.value)%3600;u.old.value=rt[k].texture;k=1-k;R.setRenderTarget(rt[k]);R.render(scene,eye);u.start.value=0}
   R.setRenderTarget(t0);R.autoClear=ac;R.clippingPlanes=cp;WETSHIP.film.value=rt[k].texture}}};
