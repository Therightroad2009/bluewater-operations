// ROLLER SUNSCREENS on the 15 windows of the wheelhouse. A dark, clear film rolls out of a housing above the pane and hangs on a bar; each is worked by hand (key F, ui/interact.js).
// The film takes away most of the light and nearly all glare, and one still sees the sea through it. Rolled out, it also stops the sunshine that would fall into the room, through the shadow map.
// The housings and guides belong to the model (tools/bridge-room/room.js); film and bar are drawn here: one mesh each for all windows, moved in the shader.
// EST: how much light the film lets through (24 %), size of housing and bar, how fast a hand pulls it. Fitted to every navigation window, as Alcon found for ships of this kind.
window.BRIDGESHADES=function({look,group,sound}){const N=15,TOP=.283,END=-.338,IN=.128,REACH=2.1,V3=THREE.Vector3,L=PANES.L.slice(0,N),pull=new Float32Array(N),sway=new Float32Array(N),S=look.S,cl=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
 const st=L.map(()=>({want:0,x:0,v:0,s:0,sv:0,on:false})),U_={...S,b_sh:{value:pull},b_sw:{value:sway}};
 // film: 6 x 14 points a window. bar: a flat round-edged rod with a grip in the middle. at: place across and down (0..1), or place around the bar in metres
 const build=bar=>{const P=[],X=[],Y=[],M=[],A=[],I=[];L.forEach((q,i)=>{const w=q.w+.026,add=(a,b,c,nu,nv,nn)=>{P.push(...q.p);X.push(...q.X);Y.push(...q.Y);M.push(a,b,c,i);A.push(nu,nv,nn);return P.length/3-1};
   if(!bar){const b=P.length/3;for(let r=0;r<=14;r++)for(let c=0;c<=6;c++)add((c/3-1)*w,r/14,0,0,0,1);for(let r=0;r<14;r++)for(let c=0;c<6;c++){const k=b+r*7+c;I.push(k,k+7,k+1,k+1,k+7,k+8)}return}
   const rod=(x0,x1,ry,rz,oy,oz)=>{const n=12,b=P.length/3;for(let k=0;k<=n;k++){const t=k/n*2*Math.PI,cy=Math.cos(t),cz=Math.sin(t),e=v=>Math.sign(v)*Math.pow(Math.abs(v),.6);for(const x of[x0,x1])add(x,oy+e(cy)*ry,oz+e(cz)*rz,0,cy,cz)}for(let k=0;k<n;k++){const a=b+k*2;I.push(a,a+2,a+1,a+1,a+2,a+3)}for(const[x,s]of[[x0,-1],[x1,1]]){const c=add(x,oy,oz,s,0,0);for(let k=0;k<=n;k++){const t=k/n*2*Math.PI,e=v=>Math.sign(v)*Math.pow(Math.abs(v),.6);add(x,oy+e(Math.cos(t))*ry,oz+e(Math.sin(t))*rz,s,0,0);if(k)I.push(c,c+k,c+k+1)}}};
   rod(-w+.004,w-.004,.011,.0065,0,0);rod(-.045,.045,.009,.007,-.004,.011)});
  const g=new THREE.BufferGeometry(),f=(n,a,s)=>g.setAttribute(n,new THREE.Float32BufferAttribute(a,s));f('position',P,3);f('px',X,3);f('py',Y,3);f('mm',M,4);f('an',A,3);g.setIndex(I);g.boundingSphere=new THREE.Sphere(new V3(15,12.6,0),7);return g};
 const VS=bar=>`uniform mat4 b_to;uniform float b_sh[${N}],b_sw[${N}];attribute vec3 px,py,an;attribute vec4 mm;varying vec3 vP,vN;varying vec2 vF;varying float vFogDepth;
  void main(){int i=int(mm.w+.5);float d=b_sh[i],l=d*${(TOP-END).toFixed(3)},w=b_sw[i];vec3 n=cross(px,py),nn;float v,h;
   ${bar?`v=${TOP}-l+mm.y;h=mm.z-w*.02;nn=px*an.x+py*an.y-n*an.z;`:`// the film hangs a little loose while it moves and is drawn flat by the bar at rest
   float t=mm.y,b=sin(3.14159*t);v=${TOP}-l*t;h=.004*b*d+w*(b*.016*sin(mm.x*5.+float(i))+-.02*t);nn=normalize(-n+py*(3.14159*cos(3.14159*t)*(.004*d+w*.016*sin(mm.x*5.+float(i)))/max(l,.08))-px*b*w*.08*cos(mm.x*5.+float(i)));`}
   vec4 l_=vec4(position+px*mm.x+py*v-n*(${IN}+h),1.),p=modelMatrix*l_;vP=(b_to*p).xyz;vN=mat3(b_to)*(mat3(modelMatrix)*nn);vF=vec2(mm.x,l*mm.y);vec4 m=modelViewMatrix*l_;vFogDepth=-m.z;gl_Position=projectionMatrix*m;${bar?'':`if(d<.004)gl_Position=vec4(2.,2.,2.,1.);`}}`;
 const film=new THREE.ShaderMaterial({uniforms:U_,vertexShader:VS(false),side:THREE.DoubleSide,transparent:true,depthWrite:false,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneMinusSrcAlphaFactor,fragmentShader:`uniform vec3 b_sun,b_sunc;varying vec3 vP,vN;varying vec2 vF;${look.FOG}${look.ROOM}
  void main(){vec3 v=normalize(b_eye-vP),n=normalize(vN);bool in_=dot(vP-b_eye,vN)<0.;n=in_?n:-n;float nv=max(dot(n,v),.05);
   // embossed in fine diagonal lines, seen only close by
   vec2 q=vF*${(1/.006).toFixed(1)};float px=length(fwidth(q)),e=(1.-smoothstep(.25,.7,px))*(sin((q.x+q.y)*3.14159)*sin((q.x-q.y)*3.14159));
   float a=1.-.24*(1.+.10*e)*pow(nv,.35);vec3 r=reflect(-v,n);float f=.05+.95*pow(1.-nv,5.);
   // towards the room it is dark grey, to the outside silvered. A little of the light that falls on it goes on in all directions, most of it near the Sun
   float s=max(dot(-v,b_sun),0.);vec3 c=in_?room_(vP,r,.12)*(f*.8+.02)+b_day*.018*(1.+.25*e):sky_(r,.1)*(.30+.5*f)+b_day*.03;
   c+=b_sunc*(in_?.030*pow(s,220.)+.008*pow(s,14.):.03*max(dot(n,b_sun),0.));gl_FragColor=vec4(air_(c),clamp(a,0.,1.));}`});film.name='bridge-film';
 const rod=new THREE.ShaderMaterial({uniforms:U_,vertexShader:VS(true),side:THREE.DoubleSide,fragmentShader:`varying vec3 vP,vN;varying vec2 vF;${look.FOG}${look.ROOM}
  void main(){vec3 v=normalize(b_eye-vP),n=normalize(vN);if(dot(n,v)<0.)n=-n;float nv=max(dot(n,v),.03),ro=.34;vec3 col=vec3(.40,.415,.42),r=reflect(-v,n);
   vec3 c=col*.35*(b_day*(.16+.10*n.y)+b_lamp*(.30+.22*n.y)+b_glow*.05)+room_(vP,r,ro*ro)*brdf_(col,ro,nv)*.8;gl_FragColor=vec4(air_(c),1.);}`});rod.name='bridge-bar';
 const mk=(g,m)=>{const q=new THREE.Mesh(g,m);q.matrixAutoUpdate=false;q.raycast=()=>{};group.add(q);return q},A=mk(build(false),film),B=mk(build(true),rod);A.name='sunscreens';B.name='sunscreen-bars';
 A.customDepthMaterial=new THREE.ShaderMaterial({uniforms:U_,vertexShader:VS(false),side:THREE.DoubleSide,shadowSide:THREE.DoubleSide,fragmentShader:'#include <packing>\nvoid main(){gl_FragColor=packDepthToRGBA(gl_FragCoord.z);}'});
 const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];let area=0;const all=L.reduce((s,q)=>s+q.w,0);
 const api={meshes:[A,B],state:st,film:A,get cover(){return area},
  use(i){const q=st[i];q.want=q.want?0:1;q.t=0;sound&&sound(i,q.want)},
  // the way from o along d (ship axes): the window it meets, for the hand and for the Sun
  pane(o,d,m=0){for(let i=0;i<N;i++){const q=L[i],k=dot(d,q.n);if(k<.05)continue;const t=dot([q.p[0]-o[0],q.p[1]-o[1],q.p[2]-o[2]],q.n)/k;if(t<0)continue;const p=[o[0]+d[0]*t-q.p[0],o[1]+d[1]*t-q.p[1],o[2]+d[2]*t-q.p[2]],u=dot(p,q.X),v=dot(p,q.Y);if(Math.abs(u)<q.w+.02+m&&Math.abs(v)<.35+m)return{i,u,v,dist:t,edge:Math.min(q.w+.012-Math.abs(u),.33-Math.abs(v))}}return null},
  // what the hand can reach, for interact.js: the window must be within REACH metres of the eye
  find(o,d){const h=api.pane(o,d,.02);return h&&h.dist<REACH?{id:'shade'+h.i,dist:h.dist,label:st[h.i].want?'Raise sunscreen':'Lower sunscreen',use:()=>api.use(h.i)}:null},
  update(dt,near,inside){area=0;let any=false;for(let i=0;i<N;i++){const q=st[i];
    if(q.x!==q.want||q.v!==0||Math.abs(q.s)+Math.abs(q.sv)>1e-4){const n=Math.max(1,Math.ceil(dt/.008)),h=dt/n;for(let k=0;k<n;k++){q.t+=h;
      // the hand: takes hold, draws evenly, slows down before the end. Upwards the spring of the roll does it, held back by its brake
      const left=q.want-q.x,go=(q.want?1.05:1.25)*Math.sign(left)*Math.min(1,q.t/.22)*Math.min(1,Math.sqrt(Math.abs(left)/.22)+.035),a=(go-q.v)*Math.min(1,h*(q.want?13:16));q.v+=a;q.x+=q.v*h;
      if(q.want?q.x>=1:q.x<=0){q.x=q.want;q.sv+=q.v*1.6;q.v=0}
      q.sv+=(-a*5-q.s*190-q.sv*7)*h+a*.25;q.s+=q.sv*h}if(Math.abs(q.s)<4e-4&&Math.abs(q.sv)<.01&&q.v===0)q.s=q.sv=0}
    pull[i]=q.x;sway[i]=cl(q.s*4,-1,1);area+=q.x*L[i].w/all;if(q.x>.004)any=true}
   A.visible=near&&any;B.visible=near;A.castShadow=A.visible;A.renderOrder=inside?6:.9}};return api};
