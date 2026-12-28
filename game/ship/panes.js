// WATER ON THE BRIDGE WINDOWS: how wet every single pane is, the wipers, and the fog on the inside of the glass. shipmat.js draws the drops from these numbers,
// on both faces of the glass, so the same water is seen from outside and from the bridge. Visual only.
// WHAT WETS A PANE: rain by the way the pane faces against the wind over the deck, spray of the bow that really arrives there (wetship.js), mist. It dries in wind and sun.
// A SPLASH is one piece of bow spray that really meets a pane (bowspray.js follows it): it has its place, size and age. It spreads within about half a second, runs down, tears open
// into drops that thin out, and the blade that passes over it takes it away. Only the glass round it gets wet. Up to SP splashes stand on one pane; a new one replaces the oldest.
// load: water that splashes brought lately, 0..1. Only much of it, or a wave over the bridge, makes a sheet of water on the whole pane (film), and that rises and drains slowly.
// THE WIPERS work by themselves, like with a rain sensor: when enough new water stands on the glass, the sensor waits a moment (lag, .8 to 1.7 s, each pane its own), then a stroke begins.
// Light rain gives single strokes with long pauses, heavy rain and spray make them run without a pause and faster. When no more water comes, the last stroke leaves the glass clear.
// They run in real time at every time compression, like all small things. EST: rates, sizes and times are chosen by eye.
(function(root){
const cl=(v,l=0,h=1)=>Math.max(l,Math.min(h,v)),sub=(a,b)=>a.map((v,i)=>v-b[i]),dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],nrm=a=>{const l=Math.hypot(...a);return a.map(v=>v/l)};
// arm: length, largest swing to each side (rad), half length of the blade. The blade is led by two arms and always stands upright, as on the model
const ARM=.5,SWING=1.13,BLADE=.18,REST=1;
// THE PANES, the same numbers as in tools/ship-model/bridge.js. p: middle, X to the right and Y up as seen from outside, n outwards, w and h: half width and height of the clear glass
const L=[];{const lo=[[10.12,4.41],[16.74,4.41],[18.83,2.41]],hi=[[10.12,4.5],[16.89,4.5],[19.13,2.49]],ring=(y,l)=>l.concat(l.slice().reverse().map(p=>[p[0],-p[1]])).map(p=>[p[0],y,p[1]]),A=ring(12.16,lo),B=ring(13.1,hi),len=(i,j)=>Math.hypot(...sub(A[j],A[i]));
 const row=(l,n,m)=>Array.from({length:n},(_,i)=>{const w=(l-2*m-(n-1)*.1)/n;return[m+i*(w+.1),m+i*(w+.1)+w]}),side=[[1.84,2.9],[3,4.07],[4.17,5.23],[5.33,6.4]],f=len(2,3),fw=(f-.26-.28-1.08)/2,s=len(4,5);
 [side,row(len(1,2),2,.13),[[.13,.13+fw],[.27+fw,1.35+fw],[f-.13-fw,f-.13]],row(len(3,4),2,.13),side.map(q=>[s-q[1],s-q[0]]).reverse()].forEach((win,i)=>{const a=A[i],X=nrm(sub(A[i+1],a)),n=nrm(cross(X,sub(B[i],a))),Y=cross(n,X);
  for(const[u,v]of win)L.push({p:a.map((c,k)=>c+X[k]*(u+v)/2+Y[k]*.48),X,Y,n,w:(v-u)/2-.012,h:.318,wiper:v-u>.9})});
 for(const z of[1,-1])L.push({p:[16.2,10.79,z*5.8],X:[z,0,0],Y:[0,1,0],n:[0,0,z],w:1.5,h:.4,wiper:false})} // the windows in the screens of the bridge wings
const SP=6,N=L.length,H=new Float32Array(N*SP*4),A=new Float32Array(N*4),B=new Float32Array(N*4),C=new Float32Array(N*4);
// a: water that arrives now, 0..1. cover: share of the glass under drops. film: a sheet of water after a hit. fog: inside. phase: 0 at rest, 1 at the other end, 2 back. clock and gone count in seconds of full rain
L.forEach((q,i)=>Object.assign(q,{a:0,cover:0,film:0,load:0,wait:0,dry:0,lag:.8+.9*((i*5)%7)/6,flow:0,fog:0,phase:0,stroke:1,hit:0,clock:97*i%61,gone:1e3,was:0,wake:.085+.03*((i*7)%5)/4}));
// number of the pane a point of the glass belongs to, and its place on it
const find=(x,y,z)=>{for(let i=0;i<N;i++){const q=L[i],d=[x-q.p[0],y-q.p[1],z-q.p[2]],u=dot(d,q.X),v=dot(d,q.Y);if(Math.abs(dot(d,q.n))<(i<15?.08:.6)&&Math.abs(u)<q.w+.02&&Math.abs(v)<q.h+.02)return[u,v,i]}return[0,0,0]};
// ---- arms and blades: one mesh for all wipers, moved only while a wiper runs ----
const boxes=()=>{const P=[],G=new THREE.BufferGeometry(),K=[],F=[[0,1,3,2],[4,6,7,5],[0,4,5,1],[2,3,7,6],[0,2,6,4],[1,5,7,3]],V=[[0,0,-1],[0,0,1],[0,-1,0],[0,1,0],[-1,0,0],[1,0,0]];
 const n=L.filter(q=>q.wiper).length*3*24,pos=new Float32Array(n*3),nor=new Float32Array(n*3),idx=[];for(let b=0;b<n/4;b++)idx.push(b*4,b*4+1,b*4+2,b*4,b*4+2,b*4+3);
 const at=(name,a,s,norm)=>{const t=new THREE.BufferAttribute(a,s,norm);G.setAttribute(name,t);return t},all=(s,v)=>{const a=new Uint8Array(n*s);for(let i=0;i<a.length;i++)a[i]=v[i%s];return a};
 at('position',pos,3).setUsage(THREE.DynamicDrawUsage);at('normal',nor,3).setUsage(THREE.DynamicDrawUsage);at('det',new Float32Array(n*2),2);at('at',new Uint16Array(n*2),2,true);at('thin',new Float32Array(n),1);at('pk',all(4,[128,20,110,0]),4,true);at('vb',all(4,[255,0,0,0]),4,true);G.setIndex(idx);G.boundingSphere=new THREE.Sphere(new THREE.Vector3(15,12.6,0),9);
 // a bar from a to b on the glass (u, v, height above it), w half width, t half thickness
 const bar=(q,o,a,b,w,t)=>{const l=Math.hypot(b[0]-a[0],b[1]-a[1]),d=[(b[0]-a[0])/l,(b[1]-a[1])/l],s=[-d[1],d[0]],c=[];for(let i=0;i<8;i++){const e=i&1?b:a,j=i&2?w:-w,h=(e[2])+(i&4?t:-t),u=e[0]+s[0]*j,v=e[1]+s[1]*j;c.push(q.p.map((p,k)=>p+q.X[k]*u+q.Y[k]*v+q.n[k]*h))}
  F.forEach((f,k)=>{const m=V[k],g=q.X.map((_,j)=>(q.X[j]*d[0]+q.Y[j]*d[1])*m[0]+(q.X[j]*s[0]+q.Y[j]*s[1])*m[1]+q.n[j]*m[2]);f.forEach((c_,j)=>{const e=(o+k*4+j)*3;for(let r=0;r<3;r++){pos[e+r]=c[c_][r];nor[e+r]=g[r]}})})};
 const place=()=>{let o=0;for(const q of L){if(!q.wiper)continue;const a=-SWING*Math.cos(Math.PI*q.phase),x=ARM*Math.sin(a),y=q.h+.02-ARM*Math.cos(a);
   for(const k of[-.022,.022]){bar(q,o,[k,q.h+.03,.045],[x+k,y,.012],.006,.005);o+=24}bar(q,o,[x,y-BLADE,.004],[x,y+BLADE,.004],.009,.011);o+=24}G.attributes.position.needsUpdate=G.attributes.normal.needsUpdate=true};
 place();return{G,place}};
let W=null;const eye=new THREE.Vector3();
let sd=9;const rnd=()=>{sd=(sd*16807)%2147483647;return sd/2147483647};
// a piece of spray at (x, y, z), in the ship's axes, with its speed over the ship, that has moved for dt seconds; size in m, str 0..1
const splash=(x,y,z,ru,rv,rw,size,str,dt)=>{if(y<11.2||y>14.4)return;for(let i=0;i<15;i++){const q=L[i],a=(x-q.p[0])*q.n[0]+(y-q.p[1])*q.n[1]+(z-q.p[2])*q.n[2];if(a>1.5||a<-3)continue;
  const s=ru*q.n[0]+rv*q.n[1]+rw*q.n[2],b=a-s*dt,e=.3*size;let k=0,p=1;// place before: b in front of the glass, now a
  if(s<0&&a<=.05&&b>-.05)k=Math.max(0,a/s);else if(a>0&&a<e&&s<2.5)p=dt*2.2;else continue; // straight against it, or the edge of a sheet that brushes along the side
  if(p<1&&rnd()>p)continue;x-=ru*k;y-=rv*k;z-=rw*k;const u=(x-q.p[0])*q.X[0]+(y-q.p[1])*q.X[1]+(z-q.p[2])*q.X[2]+(rnd()-.5)*size*.7,v=(x-q.p[0])*q.Y[0]+(y-q.p[1])*q.Y[1]+(z-q.p[2])*q.Y[2]+(rnd()-.5)*size*.7;if(Math.abs(u)>q.w+.12||Math.abs(v)>q.h+.12)return;
  const w=cl(.3+.32*size*str+.02*Math.max(0,-s))*(p<1?.6:1);let j=i*SP;for(let m=j;m<i*SP+SP;m++){if(!(H[m*4+3]>0)){j=m;break}if(H[m*4+2]>H[j*4+2])j=m}H[j*4]=u;H[j*4+1]=v;H[j*4+2]=0;H[j*4+3]=w;q.hit+=w;stat.n++;
  if(PANES.heard)PANES.heard(i,u,v,w*(.35+.65*cl(-s/14)));return}},stat={n:0};
root.PANES={L,N,find,splash,stat,room:{value:0},heard:null, // heard(pane, u, v, strength): for the sound of a splash. room: 1 while the camera is inside the bridge
 enter(p,hull){hull.worldToLocal(eye.copy(p));PANES.room.value=eye.x>11.3&&eye.y>10.95&&eye.y<13.02&&Math.abs(eye.z)<4.4-Math.max(0,eye.x-16.75)*.95&&eye.x<18.95?1:0},uniforms:{s_pa:{value:A},s_pb:{value:B},s_pc:{value:C},s_ph:{value:H},s_pt:{value:0}},glsl:`#define PN_ ${N}\n#define PSP ${SP}\n#define PARM ${ARM.toFixed(3)}\n#define PSW ${SWING.toFixed(3)}\n#define PBL ${BLADE.toFixed(3)}\n`,
 wipers(mat){W=boxes();return new THREE.Mesh(W.G,mat)},
 // wdt: real time, 0 in a pause; sdt: simulated time; humid: 0..1 from the weather
 step(wdt,sdt,wet,humid){if(!(wdt>0))return;const w=wet.weather,air=Math.hypot(w.ax,w.az),lean=Math.min(1,air/11),s=Math.min(sdt,20),damp=cl((humid-.8)/.18);let moved=false;PANES.uniforms.s_pt.value+=wdt;
  L.forEach((q,i)=>{// rain driven against the pane; the brow of the roof keeps off what falls straight
   const face=air>.1?Math.max(0,-(w.ax*q.n[0]+w.az*q.n[2])/air):0,rain=w.rain*(.12+.88*lean*face);
   const c=cl((q.p[0]+56)/2,0,55)|0,r=6*56+c,k=wet.fs[r],l=wet.fs[12*56+r],f=Math.abs(q.p[2])<1?(k+l)/2:q.p[2]>0?l:k,hit=Math.max(0,f-q.was)*.22+q.hit*.2;q.was=f;q.hit=0;
   // a splash drains and dries, the last of it slowly thins out (shipmat.js)
   for(let m=i*SP*4;m<i*SP*4+SP*4;m+=4)if(H[m+3]>0){H[m+2]+=wdt;H[m+3]-=wdt*(.022+.03*w.dry)*(H[m+2]>3?1:0);if(H[m+3]<.004)H[m+3]=0}
   q.load=cl(q.load*Math.exp(-wdt/2.6)+hit);{const f_=cl(q.load*1.5-.55)*.8;q.film+=(f_-q.film)*(1-Math.exp(-wdt*(f_>q.film?1.6:.5)))}
   {const a_=Math.max(rain,q.load*.6);q.a+=(a_-q.a)*(1-Math.exp(-wdt*(a_>q.a?1.8:.8)))}
   const goal=Math.max(rain>.004?.45+.55*Math.sqrt(rain):0,.3*w.mist,q.load*.34+q.film*.4);
   if(goal>q.cover)q.cover+=(goal-q.cover)*(1-Math.exp(-s*(.02+q.a*.35)));else q.cover=Math.max(goal,q.cover-s*(.25+w.dry)/110);
   q.flow+=(cl(q.a*1.5-.05)*q.cover-q.flow)*(1-Math.exp(-wdt*.5));
   const mist=damp*(.3+.35*Math.min(1,w.rain*2)+.35*w.mist)*(q.wiper?.62:1);q.fog+=(mist-q.fog)*(1-Math.exp(-s/(mist>q.fog?70:45)));
   q.clock+=wdt*Math.max(q.a,.02*w.mist);if(q.clock>4e3)q.clock-=4e3;
   q.dry+=wdt; // seconds since the blade was here
   if(q.wiper){if(q.phase>0){q.phase+=wdt/q.stroke;moved=true;if(q.phase>=2){q.phase=0;q.gone=q.dry=0}}
    else{q.gone+=wdt*q.a;const need=q.load>.16||q.cover*Math.min(1,q.gone/7)>q.wake&&(q.a>.01||q.gone<900);q.wait=need?Math.min(q.wait+wdt,q.lag+.5):Math.max(0,q.wait-wdt*.35);
     if(need&&q.wait>q.lag){q.phase=1e-4;q.stroke=1.12-.55*cl(q.a*1.3)}}}
   A[i*4]=q.cover;A[i*4+1]=q.flow;A[i*4+2]=q.film;A[i*4+3]=q.fog;B[i*4]=q.phase;B[i*4+1]=q.stroke*Math.max(q.a,.02);B[i*4+2]=q.gone;B[i*4+3]=q.wiper?1+q.dry:0;C[i*4]=q.clock;C[i*4+1]=1/Math.max(q.a,.02);C[i*4+2]=q.w;C[i*4+3]=q.h});
  if(moved&&W)W.place()}};
})(window);
