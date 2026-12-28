// THE SHIP'S MESH. Unpacks model.js (made by tools/ship-model) and puts it on the ship.
// All parts share one list of points and one list of triangles, so a whole layer is one drawing command:
//   0 solid things: drawn once for depth and shadow, then once per material;  1 glass, markings, flag, thin antennas;  2 small fittings (bolts, rails, ladders)
// Small fittings cast no shadow, are left out of the mirror image and beyond FAR metres, where they are much thinner than a pixel.
window.SHIPMODEL=function(o){const{surf,hullRoot}=o,FAR=340,fine=[],flags=[];let built=false,stats={};
 const gun=async s=>new Uint8Array(await new Response(new Blob([Uint8Array.from(atob(s),c=>c.charCodeAt(0))]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
 const load=async()=>{const M=window.MODEL,q={};await Promise.all(Object.keys(M.data).map(async k=>{q[k]=await gun(M.data[k]);M.data[k]=null}));
  const n=M.points,P=new Float32Array(n*3),N=new Int16Array(n*4),D=new Float32Array(n*2),A=new Uint16Array(n*2),V=new Uint8Array(n*4),K=new Uint8Array(n*4),I=new Uint32Array(M.triangles*3);
  // numbers are kept as differences to the one before, 7 bits a byte
  const reader=b=>{let i=0;return()=>{let v=0,m=1,c;do{c=b[i++];v+=(c&127)*m;m*=128}while(c>127);return v&1?-(v+1)/2:v/2}};
  {const r=reader(q.p),v=[0,0,0];for(let i=0;i<n*3;i++)P[i]=(v[i%3]+=r())/2000}
  {const r=reader(q.n);let a=0,b=0;for(let i=0;i<n;i++){a+=r();b+=r();let x=a/2047,y=b/2047;const z=1-Math.abs(x)-Math.abs(y);if(z<0){const X=(1-Math.abs(y))*(x<0?-1:1);y=(1-Math.abs(x))*(y<0?-1:1);x=X}const l=32767/Math.hypot(x,y,z);N[i*4]=x*l;N[i*4+1]=y*l;N[i*4+2]=z*l}}
  {const r=reader(q.d);let a=0,b=0;for(let i=0;i<n;i++){D[i*2]=(a+=r())/500;D[i*2+1]=(b+=r())/500}}
  {const r=reader(q.i);let a=0;for(let i=0;i<I.length;i++)I[i]=a+=r()}
  for(let i=0;i<n;i++)N[i*4+3]=q.r[i]; // radius of thin rods and wires in half millimetres, 0 for everything else
  // values that belong to a whole part
  const ra=reader(q.a),B=q.b;let ua=0,va=0,p=0,t=0,bi=0;const runs=[];
  for(const[layer,mt,name,map,np,nt]of M.seg){const k=surf.part(name,mt),dec=mt=='decal';for(let e=p+np;p<e;p++){const j=p*4;K[j]=k[0];K[j+1]=k[1];K[j+2]=k[2];K[j+3]=k[3];
    if(map){A[p*2]=ua+=ra();A[p*2+1]=va+=ra();V[j+3]=255}else{V[j]=B[bi++];V[j+1]=B[bi++];V[j+2]=B[bi++]}
    if(dec){const m=surf.mark(D[p*2],D[p*2+1],N[j+2]);A[p*2]=m[0];A[p*2+1]=m[1]}}
   if(name=='windows'&&mt=='metal_dark')I.fill(0,t*3,(t+nt)*3); // the wipers of the model do not move; panes.js draws them
   const l=runs[runs.length-1],w=name=='whip_antennas'&&layer==1;if(l&&l.layer==layer&&l.mt==mt&&l.w==w)l.n+=nt*3;else runs.push({layer,mt,w,a:t*3,n:nt*3});t+=nt}
  const nb=new THREE.InterleavedBuffer(N,4),attr={position:new THREE.BufferAttribute(P,3),normal:new THREE.InterleavedBufferAttribute(nb,3,0,true),thin:new THREE.InterleavedBufferAttribute(nb,1,3,false),at:new THREE.BufferAttribute(A,2,true),det:new THREE.BufferAttribute(D,2),pk:new THREE.BufferAttribute(K,4,true),vb:new THREE.BufferAttribute(V,4,true)},index=new THREE.BufferAttribute(I,1),ball=new THREE.Sphere(new THREE.Vector3(0,9,0),64);
  const add=(a,n,mat,only)=>{const g=new THREE.BufferGeometry();for(const k in attr)if(!only||k=='position')g.setAttribute(k,attr[k]);g.setIndex(index);g.setDrawRange(a,n);g.boundingSphere=ball;const m=new THREE.Mesh(g,mat);m.matrixAutoUpdate=false;m.raycast=()=>{};hullRoot.add(m);return m};
  // depth first: surfaces hidden behind others are then never painted. Pushed back a hair so both passes always agree. The same mesh casts the shadow
  const first=new THREE.MeshBasicMaterial({colorWrite:false,polygonOffset:true,polygonOffsetFactor:1,polygonOffsetUnits:2,shadowSide:THREE.DoubleSide}),solid=runs.filter(r=>r.layer==0),d=add(0,solid.reduce((s,r)=>s+r.n,0),first,true);d.renderOrder=-2;d.name='depth';d.castShadow=true;d.layers.enable(1);
  for(const r of runs){const mat=surf.mats[r.mt];if(/^flag/.test(r.mt)){// the cloth moves (fx.js): a small mesh of its own
     const at=new THREE.BufferGeometry(),p=new Float32Array(r.n*3),nr=new Float32Array(r.n*3);for(let i=0;i<r.n;i++){const j=I[r.a+i];for(let c=0;c<3;c++){p[i*3+c]=P[j*3+c];nr[i*3+c]=N[j*4+c]/32767}}at.setAttribute('position',new THREE.BufferAttribute(p,3));at.setAttribute('normal',new THREE.BufferAttribute(nr,3));const m=new THREE.Mesh(at,mat);m.name='flag';m.castShadow=m.receiveShadow=true;m.layers.enable(1);hullRoot.add(m);flags.push(m);continue}
   if(r.mt=='window'){// the glass: a small mesh of its own that knows the number of the pane and the place on it (panes.js); +32 on the inner face
     const ids=[...new Set(I.subarray(r.a,r.a+r.n))],to=new Map(ids.map((v,i)=>[v,i])),g=new THREE.BufferGeometry(),pn=new Float32Array(ids.length*3);for(const k in attr){const q=attr[k],s=q.itemSize,T=q.isInterleavedBufferAttribute?N:q.array,st=q.isInterleavedBufferAttribute?4:s,o=q.offset||0,a=new T.constructor(ids.length*s);ids.forEach((v,i)=>{for(let c=0;c<s;c++)a[i*s+c]=T[v*st+o+c]});g.setAttribute(k,new THREE.BufferAttribute(a,s,q.normalized))}
     ids.forEach((v,i)=>{const q=PANES.find(P[v*3],P[v*3+1],P[v*3+2]),n=PANES.L[q[2]].n;pn.set([q[0],q[1],q[2]+(N[v*4]*n[0]+N[v*4+1]*n[1]+N[v*4+2]*n[2]<0?32:0)],i*3)});g.setAttribute('pn',new THREE.BufferAttribute(pn,3));
     g.setIndex(Array.from(I.subarray(r.a,r.a+r.n),v=>to.get(v)));g.boundingSphere=ball;const m=new THREE.Mesh(g,mat);m.name='window';m.matrixAutoUpdate=false;m.raycast=()=>{};m.receiveShadow=true;m.renderOrder=1;m.layers.enable(1);hullRoot.add(m);continue}
   const m=add(r.a,r.n,mat);m.name=r.mt;m.receiveShadow=true;if(r.layer==2)fine.push(m);else m.layers.enable(1)}
  {const m=PANES.wipers(surf.mats.metal_dark);m.name='wipers';m.matrixAutoUpdate=false;m.raycast=()=>{};m.receiveShadow=true;hullRoot.add(m);fine.push(m)}
  if(window.SHIPSOLID)SHIPSOLID.mesh(P,I);stats={points:n,triangles:M.triangles,meshes:hullRoot.children.length};window.MODEL=null;built=true;return flags};
 const loaded=load();loaded.catch(e=>console.error('Ship model failed',e));
 return{loaded,get built(){return built},get stats(){return stats},
  // dist: from the eye to the ship, zoom: 1 at the usual field of view
  update(dist,zoom){const v=dist<FAR*zoom;if(fine.length&&fine[0].visible!==v)for(const m of fine)m.visible=v}}};
