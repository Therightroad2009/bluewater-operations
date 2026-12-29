// RAIN ON THE CAMERA GLASS, for the external views only. Every drop is an object with a place, a size and a speed: rain adds drops, small ones stay
// and dry up, heavy ones start to run, swallow what they meet and leave small beads and a wet track behind. Each drop is drawn on its own small
// square at full screen resolution, as a lens that shows the scene upside down. Nothing is drawn where there is no drop, so there is no
// full-screen pass. The shapes and speeds are chosen by eye, not a fluid calculation.
window.LENS=function(o){const{R,finish,uniforms}=o,MAX=340,D=[],cl=(v,l=0,h=1)=>Math.max(l,Math.min(h,v)),rnd=Math.random;
 const g=new THREE.InstancedBufferGeometry(),A=new Float32Array(MAX*4),B=new Float32Array(MAX*4),a=new THREE.InstancedBufferAttribute(A,4),b=new THREE.InstancedBufferAttribute(B,4);a.setUsage(THREE.DynamicDrawUsage);b.setUsage(THREE.DynamicDrawUsage);
 g.setAttribute('position',new THREE.BufferAttribute(new Float32Array([-1,-1,0,1,-1,0,1,1,0,-1,1,0]),3));g.setIndex([0,1,2,0,2,3]);g.setAttribute('a',a);g.setAttribute('b',b);g.instanceCount=0;
 const u={...uniforms,small:{value:null},asp:{value:1},ramp:{value:1},ph:{value:900}};
 // a: x, y (picture height = 1, from the lower left), radius, shape number; b: stretch, lean, strength, 1 for a wet track
 const m=new THREE.Mesh(g,new THREE.ShaderMaterial({uniforms:u,transparent:true,depthTest:false,depthWrite:false,vertexShader:`attribute vec4 a,b;uniform float asp;varying vec2 q,c;varying vec4 s;varying float r;
  void main(){vec2 e=position.xy*1.22;vec2 l=e*a.z;if(b.w>.5)l=vec2(position.x*a.z*1.3,(position.y*.5+.5)*b.x);else l.y*=b.x;float k=sin(b.y),n=cos(b.y);l=vec2(l.x*n-l.y*k,l.x*k+l.y*n);q=b.w>.5?position.xy:e;s=vec4(a.w,b.xzw);r=a.z;c=vec2(a.x/asp,a.y);
   gl_Position=vec4((a.x+l.x)/asp*2.-1.,(a.y+l.y)*2.-1.,0.,1.);}`,
  fragmentShader:`uniform sampler2D small;uniform float asp,ramp,ph;varying vec2 q,c;varying vec4 s;varying float r;
  ${finish}
  vec3 see(vec2 u,float w){u=abs(u);u=1.-abs(1.-u);vec2 d=vec2(w/asp,w);return(textureLod(small,u+d,0.).rgb+textureLod(small,u-d,0.).rgb+textureLod(small,u+vec2(d.x,-d.y),0.).rgb+textureLod(small,u+vec2(-d.x,d.y),0.).rgb)*.25;}
  void main(){
   if(s.w>.5){ // wet track: a thin film that bends the picture a little sideways and thins out upwards
    float x=q.x/(.8+.2*sin(q.y*5.+s.x*40.)),e=1.-smoothstep(.55,1.,abs(x)),up=.5-.5*q.y,al=e*smoothstep(0.,.25,.5+.5*q.y)*0.+e*up*.34*s.z*ramp;if(al<.004)discard;
    vec2 v_=gl_FragCoord.xy/vec2(asp*ph,ph)-vec2(x*x*x*.012/asp,0.);gl_FragColor=vec4(finish(see(v_,.0015)*(1.04-.12*abs(x))),al);return;}
   // outline: never a perfect circle. A stretched drop is round and heavy below, narrow above.
   float an=atan(q.y,q.x),t=clamp((s.y-1.)*1.2,0.,1.);vec2 p=q;p.x*=1.+t*.75*smoothstep(-.4,1.,q.y);
   float rd=1.+.07*sin(2.*an+s.x*41.)+.055*sin(3.*an+s.x*97.)+.03*sin(5.*an+s.x*173.),d=length(p)/rd,px=1.6/(r*ph),cov=1.-smoothstep(1.-max(px,.42),1.,d);if(cov<.004)discard;
   // the drop as a strong little lens: a wide view of the scene, upside down, squeezed most at the rim
   float d2=d*d,bend=.10+.26*d2*d2+4.*r;vec2 dir=p/rd;vec3 col=see(c-vec2(dir.x/asp,dir.y)*bend,.006+.02*d2);
   float rim=smoothstep(.62,1.,d);col*=mix(1.03,.74,rim*(.55+.45*smoothstep(.5,-.8,dir.y*-1.)));
   // the bright sky caught as a small window near the top, and light gathered along the lower edge
   vec3 sky=see(vec2(c.x,.93),.03);vec2 w=dir-vec2(-.28,.46);col+=sky*.24*exp(-dot(w,w)*26.)*smoothstep(.0022,.006,r);col+=sky*.10*smoothstep(.55,.85,d)*smoothstep(-.2,-.9,dir.y);
   gl_FragColor=vec4(finish(col),cov*s.z*ramp*mix(.40,.62,smoothstep(.001,.004,r)));}`}));
 m.frustumCulled=false;const sc=new THREE.Scene();sc.add(m);PASSES.push(sc);let due=0,ramp=0,refill=0,was=false,asp=1.78;
 const put=(x,y,r)=>{if(D.length<MAX-40)D.push({x,y,r,s:rnd(),v:0,run:0,age:0,life:4+rnd()*9,rc:.0078*(.75+.6*rnd()),st:1+rnd()*.12,go:0,wob:rnd()*7,bead:.02+rnd()*.03,len:0,k:0})};
 const grow=(p,q)=>{p.r=Math.min(.021,Math.cbrt(p.r**3+q.r**3));p.life+=1.5;q.r=0};
 return{drops:D,get ramp(){return ramp},
  // rain 0..1, side: wind across the view (m/s, + to the right), face: 1 looking into the rain, -1 away; wet: the camera touches or is under the sea
  update(dt,q){asp=q.asp;dt=Math.min(dt,.05);if(q.room){D.length=0;ramp=0;due=0;return} // the camera stands inside the bridge
   if(q.wet){ramp=Math.max(0,ramp-dt/.09);if(ramp<=0||q.under){D.length=0;ramp=0}was=true;due=0;return}
   if(was){was=false;refill=1.3;/* coming up out of the sea: the drops that stay on the glass, soon gone */for(let i=Math.round(46*(q.splash||0));i>0;i--){const n=D.length;put(rnd()*asp,rnd()*1.02,.0016+.0115*Math.pow(rnd(),3.2));if(D.length>n)D[n].life=.5+2.2*rnd()}}refill=Math.max(0,refill-dt);ramp=Math.min(1,ramp+dt/.35);
   const n=q.rain,hit=n<.02?0:(2+46*Math.pow(n,1.3))*cl(.8+.55*q.face,.25,1.4)*(refill>0?5:1);due+=hit*dt;
   while(due>1){due--;const big=Math.pow(rnd(),5.5-2.5*n);put(rnd()*asp,rnd()*1.04,.0015+(.0065+.0065*n)*big)}
   for(let i=0;i<D.length;i++){const p=D[i];p.age+=dt;if(p.age>p.life)p.r-=dt*(n<.02?.0032:.0011);
    if(p.r>p.rc||p.run>0){ // runs in fits and starts
     if((p.go-=dt)<0){p.go=.08+rnd()*.5;p.k=rnd()<.22?.05:.35+rnd()}p.run=1;const want=p.k*Math.min(.5,(p.r/p.rc-.55)*.26);p.v+=(want-p.v)*Math.min(1,dt*6);const dy=p.v*dt;p.wob+=dt*(1+p.v*9);const dx=(q.side*.012+Math.sin(p.wob*2.3+p.s*9)*.16)*dy*2.2+q.side*.0007*dt*(1+20*p.v);
     p.x+=dx;p.y-=dy;p.len=Math.min(.16,p.len+dy*.8-dt*.012);p.lean=(p.lean||0)+((dx/Math.max(dy,1e-5))*.6-(p.lean||0))*Math.min(1,dt*5);p.bead-=dy;p.r-=dy*.0035;
     if(p.bead<0&&p.r>.004){p.bead=.012+rnd()*.05;put(p.x+(rnd()-.5)*p.r*.7,p.y+p.r*1.7,p.r*(.13+.22*rnd()))}
     for(let j=0;j<D.length;j++){const w=D[j];if(w===p||w.r<=0||w.r>p.r)continue;const X=w.x-p.x,Y=w.y-p.y,l=(p.r+w.r)*.86;if(Y<p.r*1.2&&X*X+Y*Y<l*l)grow(p,w)}
     if(p.r<p.rc*.55&&p.v<.01)p.run=0}else p.len=Math.max(0,p.len-dt*.02);
    if(p.y<-.05||p.x<-.05||p.x>asp+.05)p.r=0}
   for(let i=D.length-1;i>=0;i--)if(D[i].r<.0007){D[i]=D[D.length-1];D.pop()}},
  draw(cam,small,h){let k=0;if(!D.length||ramp<=0)return;const add=(x,y,r,s,st,le,al,w)=>{if(k>=MAX)return;const i=k++*4;A[i]=x;A[i+1]=y;A[i+2]=r;A[i+3]=s;B[i]=st;B[i+1]=le;B[i+2]=al;B[i+3]=w};
   for(const p of D)if(p.len>.012)add(p.x,p.y,p.r*.62,p.s,p.len,-(p.lean||0),Math.min(1,p.len*14),1);
   for(const p of D)add(p.x,p.y,p.r,p.s,p.st+Math.min(.55,p.v*3.2),-(p.lean||0),Math.min(1,p.age*14),0);
   a.updateRange.count=b.updateRange.count=k*4;a.needsUpdate=b.needsUpdate=true;g.instanceCount=k;u.small.value=small;u.asp.value=asp;u.ramp.value=ramp;u.ph.value=h;const c=R.autoClear;R.autoClear=false;R.render(sc,cam);R.autoClear=c}}};
