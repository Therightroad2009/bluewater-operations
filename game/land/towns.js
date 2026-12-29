// TOWNS AS PLAIN BLOCKS. Place and outline of every building on San Andres, Providencia and Santa Catalina come from the official 1:1,000 map (town_*.js).
// Roof colours come from the satellite picture. NOT known: heights (estimated from the size of the ground plan, 3 to 11 m) and wall colours (pale plaster).
// No doors, windows or signs: this is only what makes a town readable from the sea. The detailed city is a later step and can replace this file.
window.TOWNS=function(o){const{scene,U,cam,islands}=o,HAS={sa:1,pr:1},B=1024,FARM=15000,done={},all=[];
 const bin=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0)),gz=async s=>new Uint8Array(await new Response(new Blob([bin(s)]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()),nap=()=>new Promise(r=>setTimeout(r,8));
 const file=k=>window.TOWN&&TOWN[k]?Promise.resolve():new Promise((y,n)=>{const e=document.createElement('script');e.src='content/maps/san-andres/town_'+k+'.js';e.onload=y;e.onerror=()=>n(new Error('town file '+k+' did not load'));document.head.appendChild(e)});
 const high=v=>v>=-4096?v/64:-64+(v+4096)/8,ground=(t,x,z)=>{const i=Math.max(0,Math.min(t.W-1,Math.floor((x-t.X)/t.C))),j=Math.max(0,Math.min(t.H-1,Math.floor((z-t.Z)/t.C)));return high(t.D[(j*t.W+i)*2])};
 const material=t=>{const m=new THREE.MeshLambertMaterial({color:0xffffff}),u={cm:{value:t.cm},cbb:{value:new THREE.Vector4(...t.bb)},farsky:U.envt,ntex:U.ntex,csm:U.csm,csc:U.csc,coff:U.coff,cgeo:U.cgeo,key:U.key,cover:U.cover,gloom:U.gloom,rain:U.rain,...MEDIUM.uni(U)};
  m.customProgramCacheKey=()=>'town';m.onBeforeCompile=s=>{Object.assign(s.uniforms,u);
   s.vertexShader='attribute vec3 tw;varying vec3 vw,vt;varying float vn;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvw=(modelMatrix*vec4(position,1.)).xyz;vt=tw;vn=normal.y;');
   s.fragmentShader='#define cameraPosition w_cam\n#define W_P vw\n#define FARSKY\n#define ISLAND\nvarying vec3 vw,vt;varying float vn;uniform sampler2D cm,ntex,csm,farsky;uniform vec4 cbb;uniform vec3 csc,key;uniform vec2 coff,cgeo;uniform float cover,gloom,rain;\n'+WATERLIGHT+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
    {// vt: x metres above the foot of the wall, y a number for this building, z height of the building
    vec3 b=texture2D(cm,(vw.xz-cbb.xy)*cbb.zw).rgb;b*=b;float l=dot(b,vec3(.3,.6,.1)),r=fract(vt.y*7.13),r2=fract(vt.y*31.7);vec3 roof=mix(b,vec3(l)*vec3(1.05,1.,.93),.55)*(.30+.34*smoothstep(.06,.7,l))/max(l,.14)*(.72+.52*r);
    vec3 wall=mix(vec3(.70,.68,.63),vec3(.60,.585,.55),r)*mix(vec3(1.),vec3(1.05,.97,.86),r2*.7);wall=mix(wall,wall*b/max(l,.05),.10);
    float g=texture2D(ntex,vw.xz*.011+vw.y*.03).r;vec3 c=vn>.5?roof*(.9+.2*g):wall*(.92+.16*g)*mix(.60,1.,smoothstep(-.3,2.6,vt.x))*(1.-.16*smoothstep(vt.z-.45,vt.z-.2,vt.x));
    float cs=0.;if(key.y>.02&&cover>.01)cs=textureLod(csm,(vw.xz+key.xz/max(key.y,.12)*(cgeo.x+cgeo.y*.3)-coff-csc.xy)*csc.z+.5,0.).r;diffuseColor.rgb=c*(1.-.5*cs*(1.-gloom))*(1.-.2*rain);}`)};
  return m};
 const build=async(k,t)=>{await file(k);const q=TOWN[k],N=await gz(q.c),Hh=await gz(q.h),b=await gz(q.p),V=q.v,x=new Uint16Array(V),z=new Uint16Array(V);delete TOWN[k];
  for(let i=0,a=0,c=0;i<V;i++){a=(a+(b[i]|b[i+2*V]<<8))&65535;c=(c+(b[i+V]|b[i+3*V]<<8))&65535;x[i]=a;z[i]=c}
  await nap();const mt=material(t),cells=new Map();for(let n=0,i=0;n<q.n;i+=N[n++]){const key=Math.floor(x[i]/q.q/B)+100*Math.floor(z[i]/q.q/B);(cells.get(key)||cells.set(key,[]).get(key)).push([i,n])}
  for(const[key,L]of cells){const ox=q.X+(key%100+.5)*B,oz=q.Z+(Math.floor(key/100)+.5)*B,P=[],R_=[],T=[],I=[];
   for(const[i,n]of L){const m=N[n],pt=[];let lo=1e9,mid=0;for(let j=0;j<m;j++){const X=q.X+x[i+j]/q.q,Z=q.Z+z[i+j]/q.q,g=ground(t,X,Z);lo=Math.min(lo,g);mid+=g/m;pt.push(new THREE.Vector2(X-ox,Z-oz))}
    if(THREE.ShapeUtils.area(pt)>0)pt.reverse(); // so that every wall looks outwards
    if(mid<.2)continue; // on piers and over water: left out
    const y0=Math.max(lo-.6,-.5),y1=mid+Hh[n]/10,h=y1-y0,sd=((n*.61803)%1)*.98+.01;
    for(let j=0;j<m;j++){const a=pt[j],c=pt[(j+1)%m],dx=c.x-a.x,dz=c.y-a.y,l=Math.hypot(dx,dz)||1,nx=-dz/l,nz=dx/l,o=P.length/3;P.push(a.x,y0,a.y,c.x,y0,c.y,c.x,y1,c.y,a.x,y1,a.y);for(let e=0;e<4;e++){R_.push(nx*127,0,nz*127);T.push(e<2?-.6:h-.6,sd,h-.6)}I.push(o,o+1,o+2,o,o+2,o+3)}
    const o=P.length/3;for(const a of pt){P.push(a.x,y1,a.y);R_.push(0,127,0);T.push(h-.6,sd,h-.6)}for(const f of THREE.ShapeUtils.triangulateShape(pt,[])){const[a,b,c]=f,up=(pt[b].x-pt[a].x)*(pt[c].y-pt[a].y)-(pt[b].y-pt[a].y)*(pt[c].x-pt[a].x)<0;I.push(o+a,o+(up?b:c),o+(up?c:b))}}
   if(!I.length)continue;const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(P),3));g.setAttribute('normal',new THREE.BufferAttribute(new Int8Array(R_),3,true));g.setAttribute('tw',new THREE.BufferAttribute(new Float32Array(T),3));g.setIndex(I);g.computeBoundingSphere();
   const M=new THREE.Mesh(g,mt);M.name='town';M.renderOrder=.2;M.position.set(ox,0,oz);M.updateMatrixWorld();M.matrixAutoUpdate=false;scene.add(M);all.push({M,x:ox,z:oz,n:I.length/3});await nap()}};
 return{all,done,get count(){return all.reduce((s,b)=>s+(b.M.visible?b.n:0),0)},
  update(){const I=islands();if(!I)return;for(const k in HAS)if(!done[k]&&I.T[k]&&I.T[k].on)done[k]=build(k,I.T[k]).then(()=>done[k].ok=true,e=>console.error('Town',e));const c=cam.position;for(const b of all)b.M.visible=c.y>-1&&(b.x-c.x)**2+(b.z-c.z)**2<FARM*FARM}}};
