// VEGETATION. Its own system, apart from the ground: tree crowns on the places that the map and the satellite picture show as forest or mangrove.
// WHERE there is forest and its colour are measured; the single trees are not (no data has them): each is placed by a fixed number of its square, so it is
// always the same tree. The ground height is read on the graphics card.
// Four sizes: single crowns near the camera (ring 1, chosen anew as the camera moves), then groups of crowns out to 14 km (FAR). The far ones are planted once for each
// island and kept on the graphics card in blocks; blocks out of sight or out of range are left out. Farther away than 14 km a tree is smaller than a pixel.
window.TREES=function(o){const{scene,U,cam,islands}=o,RING=[{s:5.6,r:480,n:16000,in:0}],
  FAR=[{s:12.5,in:430,r:2300,b:500,hi:1,d:1},{s:19,in:2150,r:5200,b:1000,hi:.62,d:0},{s:31,in:4900,r:14000,b:2000,hi:.40,d:0}];
 // Corners that several faces share are stored once: 42 instead of 240 for a near tree, 12 instead of 60 for a far one. The flat side of every leaf mass, which used
 // to need corners of its own, is worked out in the fragment shader. normal: soft light over the crown, mostly the direction from its middle.
 const crown=G_=>{const p=G_.attributes.position,v=new THREE.Vector3(),P=[],N=[],I=[],M=new Map();for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i);const key=v.toArray().map(a=>Math.round(a*1e4)).join();let n=M.get(key);
   if(n===undefined){M.set(key,n=P.length/3);const k=1+.16*Math.sin(v.x*7.1+v.y*3.3)*Math.sin(v.z*6.3-v.y*4.1)+.10*Math.sin(v.x*13+v.z*11);v.multiplyScalar(k);v.y=v.y<0?v.y*.55:v.y*.82;P.push(v.x,v.y,v.z);N.push(v.x*.75,v.y*.75+.35,v.z*.75)}I.push(n)}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(P),3));g.setAttribute('normal',new THREE.BufferAttribute(new Float32Array(N),3));g.setIndex(I);return g};
 const u={hd:{value:null},cm:{value:null},tbox:{value:new THREE.Vector4()},cbb:{value:new THREE.Vector4()},ntex:U.ntex,csm:U.csm,csc:U.csc,coff:U.coff,cgeo:U.cgeo,key:U.key,cover:U.cover,gloom:U.gloom,rain:U.rain,ut:U.t,dens:{value:1},twnd:{value:new THREE.Vector2()},...MEDIUM.uni(U)};
 const h=(a,b,k)=>{const s=Math.sin(a*127.1+b*311.7+k*74.7)*43758.5453;return s-Math.floor(s)};
 // material of one ring: lim 0..3 where it grows in and shrinks away, hi_ height against width (a group of trees is wide, not tall)
 const mat=(in0,r,hi,u)=>{const m=new THREE.MeshLambertMaterial({color:0xffffff}),lim={value:new THREE.Vector4(in0,in0*1.09+25,r*.86,r)},hi_={value:hi};
  m.customProgramCacheKey=()=>'tree';m.onBeforeCompile=s=>{Object.assign(s.uniforms,u,{lim,hi_});
   s.vertexShader='#define cameraPosition w_cam\nuniform vec3 w_cam;attribute vec4 tree;varying vec3 vw,vc,vl,vq,vs;varying vec2 vk;uniform sampler2D hd,cm;uniform vec4 tbox,cbb,lim;uniform float ut,hi_,dens;uniform vec2 twnd;\n'+s.vertexShader.replace('#include <begin_vertex>',`
    vec2 c_=tree.xy;float gy=textureLod(hd,(c_-tbox.xy)*tbox.zw,0.).r,d_=distance(cameraPosition,vec3(c_.x,gy,c_.y)),z_=tree.z*step(fract(tree.w*43.7),dens)*(1.-smoothstep(lim.z,lim.w,d_))*(lim.x>0.?smoothstep(lim.x,lim.y,d_):1.);if(gy<.35)z_=0.;
    float a_=tree.w*6.2832,ca=cos(a_),sa=sin(a_);vec3 q_=position*vec3(1.,(.75+.5*fract(tree.w*7.7))*hi_,1.);q_.xz=mat2(ca,sa,-sa,ca)*q_.xz;vq=vec3(ca*position.x-sa*position.z,position.y,sa*position.x+ca*position.z);vs=vec3(ca*normal.x-sa*normal.z,normal.y,sa*normal.x+ca*normal.z);vl=position*3.+tree.w*50.;vk=vec2(position.y,tree.w);
    vec3 b_=textureLod(cm,(c_-cbb.xy)*cbb.zw,1.).rgb;vc=b_*b_;q_.xz+=twnd*.05*sin(ut*1.3+c_.x*.05+c_.y*.07+tree.w*3.)*max(position.y,0.);
    vec3 transformed=vec3(c_.x,gy+z_*.62*hi_,c_.y)+q_*z_;vw=transformed;`);
   s.fragmentShader='#define cameraPosition w_cam\n#define W_P vw\n#define FARSKY\n#define ISLAND\nvarying vec3 vw,vc,vl,vq,vs;varying vec2 vk;uniform sampler2D ntex,csm,farsky;uniform vec3 csc,key;uniform vec2 coff,cgeo;uniform float cover,gloom,rain;vec3 tN_;\n'+WATERLIGHT+s.fragmentShader.replace('#include <normal_fragment_maps>','normal=tN_;').replace('#include <color_fragment>',`#include <color_fragment>
    {float vd=length(vViewPosition),l=max(log2(512.*vd*.0011/3.4),0.);float a=textureLod(ntex,vl.xy*.43+vl.z*.31,l+.5).r,b=textureLod(ntex,vl.zy*1.37+vl.x*.9,l+2.1).g,b2=textureLod(ntex,vl.xz*3.1+vl.y*2.3,l+3.3).r,e=clamp((a*.34+b*.34+b2*.32-.5)*1.7+.5,0.,1.);
    tN_=normalize(mat3(viewMatrix)*(vs+.35*normalize(cross(dFdx(vq),dFdy(vq))))); // vq: the crown before it is stretched and moved, so its change from pixel to pixel gives the side of this face
    float edge=abs(dot(tN_,normalize(vViewPosition)));if(edge<.62*smoothstep(.72,.34,b*.45+b2*.55))discard; // ragged leaves at the outline
    vec3 c=vc;float g=dot(c,vec3(.3,.6,.1));c+=(c-g)*.3;c.r=min(c.r,c.g*1.0);c.b=min(c.b,c.g*.62);g=dot(c,vec3(.3,.6,.1));c*=min(1.,.115/max(g,.001));c=mix(c,vec3(.62,1.12,.36)*min(g,.115),.55);c=max(c,vec3(.040,.068,.024));c=mix(c,c*vec3(1.22,1.1,.72),smoothstep(.6,1.,vk.y)*.8)*(.78+.5*fract(vk.y*5.3));
    c*=(.95+1.65*smoothstep(.15,.85,e))*mix(.62,1.12,smoothstep(-.45,.65,vk.x));
    float cs=0.;if(key.y>.02&&cover>.01)cs=textureLod(csm,(vw.xz+key.xz/max(key.y,.12)*(cgeo.x+cgeo.y*.3)-coff-csc.xy)*csc.z+.5,0.).r;diffuseColor.rgb=c*(1.-.5*cs*(1.-gloom))*(1.-.2*rain);}`)};
  s_fix(m);return m};
 const G=crown(new THREE.IcosahedronGeometry(1,1)),G0=crown(new THREE.IcosahedronGeometry(1,0));
 const shape=(G_,arr)=>{const g=new THREE.InstancedBufferGeometry();g.setAttribute('position',G_.attributes.position);g.setAttribute('normal',G_.attributes.normal);if(G_.index)g.setIndex(G_.index);const a=new THREE.InstancedBufferAttribute(arr,4);g.setAttribute('tree',a);g.instanceCount=0;return{g,a}};
 const rings=RING.map(q=>{const{g,a}=shape(G,new Float32Array(q.n*4));a.setUsage(THREE.DynamicDrawUsage);const M=new THREE.Mesh(g,mat(q.in,q.r,1,u));M.name='trees near';M.matrixAutoUpdate=false;M.frustumCulled=false;M.visible=false;scene.add(M);return{g,a,M,q}});
 // the far trees of one island
 const woods={};let job=null; // forests are planted a few milliseconds in each picture
 const plant=function*(t){const near_=new Uint8Array(t.fx*t.fy);for(let j=0;j<t.fy;j++){for(let i=0;i<t.fx;i++)if(t.fk[j*t.fx+i]>70)for(let v=Math.max(0,j-1);v<=Math.min(t.fy-1,j+1);v++)for(let e=Math.max(0,i-1);e<=Math.min(t.fx-1,i+1);e++)near_[v*t.fx+e]=1;if(j%16===15)yield}t.wooded=near_;yield; // squares worth a look
  const w=[],uu={...u,hd:{value:t.hd.texture},cm:{value:t.cm},tbox:{value:t.box},cbb:{value:new THREE.Vector4(...t.bb)}};
  for(const q of FAR){const m=mat(q.in,q.r,q.hi,uu),{s,b}=q;for(let bz=0;bz*b<t.h;bz++)for(let bx=0;bx*b<t.w;bx++){const L=[],x0=t.X+bx*b,z0=t.Z+bz*b;
   for(let j=Math.ceil(z0/s);j*s<z0+b;j++){if(j%8===0)yield;for(let i=Math.ceil(x0/s);i*s<x0+b;i++){if(!near_[Math.min(t.fy-1,Math.max(0,Math.floor(((j+.5)*s-t.Z)/20)))*t.fx+Math.min(t.fx-1,Math.max(0,Math.floor(((i+.5)*s-t.X)/20)))])continue;const x=(i+.12+.76*h(i,j,1+s))*s,z=(j+.12+.76*h(i,j,2+s))*s,e=Math.floor((x-t.X)/20),f=Math.floor((z-t.Z)/20);if(e<0||f<0||e>=t.fx||f>=t.fy)continue;const k=t.fk[f*t.fx+e]/255;if(k<.28||h(i,j,3+s)>(k-.25)*2.2)continue;L.push(x,z,s*(.52+.38*h(i,j,4+s))*.84,h(i,j,5+s))}}
   if(!L.length)continue;const{g}=shape(q.d?G:G0,new Float32Array(L));g.instanceCount=L.length/4;g.boundingSphere=new THREE.Sphere(new THREE.Vector3(x0+b/2,60,z0+b/2),b*.71+120);const M=new THREE.Mesh(g,m);M.name='trees far';M.matrixAutoUpdate=false;M.visible=false;scene.add(M);w.push({M,q,x:x0+b/2,z:z0+b/2,h:b*.71,n:g.instanceCount});yield}}
  woods[t.k]=w};
 function s_fix(m){const f=m.onBeforeCompile;m.onBeforeCompile=s=>{f(s);s.uniforms.farsky=U.envt}}
 let tile=null,lx=1e9,lz=1e9,la=9,lp=9;const d=new THREE.Vector3();
 return{get count(){return rings.reduce((s,r)=>s+(r.M.visible?r.g.instanceCount:0),0)+Object.values(woods).flat().reduce((s,b)=>s+(b.M.visible?b.n:0),0)},rings,woods,set dens(v){u.dens.value=v}, // share of the trees that is drawn, set by the graphics settings
  update(){const I=islands(),t=I&&I.near,c=cam.position;u.twnd.value.copy(U.sdir.value);
   if(I){for(const k in I.T){const e=I.T[k];if(!woods[k]&&!job&&e.on&&e.fk)job=plant(e);for(const b of woods[k]||[]){const X=b.x-c.x,Z=b.z-c.z,d=Math.sqrt(X*X+Z*Z),y=Math.max(0,c.y-80),n=Math.max(0,d-b.h),f=d+b.h;b.M.renderOrder=.1+d*1e-6;b.M.visible=c.y>-1&&n*n+y*y<b.q.r*b.q.r&&f*f+c.y*c.y>b.q.in*b.q.in}}
    if(job){const t0=performance.now();while(performance.now()-t0<2)if(job.next().done){job=null;break}}}
   if(!t||!t.fk||c.y<0||c.y>600||I.shore(c.x,c.z)>560){if(tile){rings.forEach(r=>r.M.visible=false);tile=null}return}
   cam.getWorldDirection(d);const yaw=Math.atan2(d.x,d.z),dy=Math.abs(Math.atan2(Math.sin(yaw-la),Math.cos(yaw-la)));if(t===tile&&Math.hypot(c.x-lx,c.z-lz)<12&&dy<.12&&Math.abs(d.y-lp)<.12)return;
   if(t!==tile){u.hd.value=t.hd.texture;u.cm.value=t.cm;u.tbox.value.copy(t.box);u.cbb.value.set(...t.bb)}tile=t;lx=c.x;lz=c.z;la=yaw;lp=d.y;
   const fx=Math.sin(yaw),fz=Math.cos(yaw),half=Math.atan(Math.tan(cam.fov*Math.PI/360)*Math.max(cam.aspect,1))+.22,wide=Math.abs(d.y)>.55?-2:Math.cos(Math.min(half/Math.max(.5,Math.sqrt(1-d.y*d.y)),3));
   for(const r of rings){const{s,n,in:r0}=r.q,R=r.q.r,A=r.a.array;let k=0;const i0=Math.floor((c.x-R)/s),i1=Math.ceil((c.x+R)/s),j0=Math.floor((c.z-R)/s),j1=Math.ceil((c.z+R)/s);
    for(let j=j0;j<=j1&&k<n;j++)for(let i=i0;i<=i1&&k<n;i++){
     // the middle of the square first: far outside the picture or without forest around it, no tree of it can be needed
     const mx=(i+.5)*s-c.x,mz=(j+.5)*s-c.z,m=Math.sqrt(mx*mx+mz*mz);if(m>R+s||m<r0-c.y-20-s||(m>40+s&&(mx*fx+mz*fz)/m<wide-s/m))continue;
     if(t.wooded){const a=Math.floor((mx+c.x-t.X)/20),b=Math.floor((mz+c.z-t.Z)/20);if(a>=0&&b>=0&&a<t.fx&&b<t.fy&&!t.wooded[b*t.fx+a])continue}
     const x=(i+.12+.76*h(i,j,1+s))*s,z=(j+.12+.76*h(i,j,2+s))*s,e=x-c.x,f=z-c.z,q=Math.hypot(e,f);if(q>R||q<r0-c.y-20||(q>40&&(e*fx+f*fz)/q<wide))continue;
     const a=Math.floor((x-t.X)/20),b=Math.floor((z-t.Z)/20);if(a<0||b<0||a>=t.fx||b>=t.fy)continue;const w=t.fk[b*t.fx+a]/255;if(h(i,j,3+s)>(w-.25)*2.2||w<.28)continue;
     A[k*4]=x;A[k*4+1]=z;A[k*4+2]=s*(.52+.38*h(i,j,4+s))*(s>10?.82:1);A[k*4+3]=h(i,j,5+s);k++}
    r.g.instanceCount=k;r.M.visible=k>0;r.a.updateRange.count=k*4;r.a.needsUpdate=true}}}};
