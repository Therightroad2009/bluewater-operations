// Map data supplied by the user, and coral on the seabed near the camera.
// GEODATA takes GeoJSON polygons: habitat classes (for example an Allen Coral Atlas export) and real coastlines (for example OpenStreetMap).
// Without data, coral follows the hand-placed reef line. That placement is ILLUSTRATIVE, not a survey.
(function(root){
const inside=(r,x,y)=>{let c=false;for(let i=0,j=r.length-1;i<r.length;j=i++)if((r[i][1]>y)!==(r[j][1]>y)&&x<(r[j][0]-r[i][0])*(y-r[i][1])/(r[j][1]-r[i][1])+r[i][0])c=!c;return c};
const KIND=[[/coastline|island|islet|^land$|dry ?land/i,'land'],[/coral|algae|reef|arrecife/i,'coral'],[/grass|pasto/i,'grass'],[/rubble|cascajo/i,'rubble'],[/rock|roca/i,'rock'],[/sand|arena/i,'sand'],[/mat/i,'sand']];
const GEODATA={habitat:[],land:[],box:null,note:'none',
 load(j){const F=j.type==='FeatureCollection'?j.features:[j.type==='Feature'?j:{geometry:j,properties:{}}];let n=0,skip=0;const hab=[],land=[];
  for(const f of F){const g=f.geometry;if(!g)continue;const pr=f.properties||{},text=[pr.class,pr.class_name,pr.Class,pr.habitat,pr.benthic,pr.natural,pr.place,pr.type,pr.name].filter(Boolean).join(' '),k=KIND.find(q=>q[0].test(text));
   let P=g.type==='Polygon'?[g.coordinates]:g.type==='MultiPolygon'?g.coordinates:g.type==='LineString'&&g.coordinates.length>3&&g.coordinates[0].join()===g.coordinates[g.coordinates.length-1].join()?[[g.coordinates]]:[];
   if(!P.length||!k){skip++;continue}for(const rings of P){const b=[1e9,1e9,-1e9,-1e9];rings[0].forEach(([x,y])=>{b[0]=Math.min(b[0],x);b[1]=Math.min(b[1],y);b[2]=Math.max(b[2],x);b[3]=Math.max(b[3],y)});if(!b.every(Number.isFinite)||Math.abs(b[1])>90){skip++;continue}(k[1]==='land'?land:hab).push({k:k[1],b,rings});n++}}
  if(!n)throw new Error('no usable polygons with a known class were found');if(hab.length)this.habitat=hab;if(land.length)this.land=land;
  const m=.01;this.box=this.land.length?this.land.reduce((a,p)=>[Math.min(a[0],p.b[0]-m),Math.min(a[1],p.b[1]-m),Math.max(a[2],p.b[2]+m),Math.max(a[3],p.b[3]+m)],[1e9,1e9,-1e9,-1e9]):null;
  return this.note=`${hab.length} habitat and ${land.length} land polygons`+(skip?`, ${skip} skipped`:'')},
 find(list,la,lo){for(const p of list)if(lo>=p.b[0]&&lo<=p.b[2]&&la>=p.b[1]&&la<=p.b[3]&&inside(p.rings[0],lo,la)&&!p.rings.slice(1).some(r=>inside(r,lo,la)))return p;return null},
 // signed distance to the nearest supplied coast in metres (+ on land); null where no coastline was supplied
 coast(la,lo){const B=this.box;if(!B||lo<B[0]||lo>B[2]||la<B[1]||la>B[3])return null;const kx=111320*Math.cos(la*Math.PI/180),ky=110600;let d=1e18;
  for(const p of this.land)for(const r of p.rings)for(let i=1;i<r.length;i++){const ax=(r[i-1][0]-lo)*kx,ay=(r[i-1][1]-la)*ky,bx=(r[i][0]-r[i-1][0])*kx,by=(r[i][1]-r[i-1][1])*ky,t=Math.max(0,Math.min(1,-(ax*bx+ay*by)/(bx*bx+by*by||1))),x=ax+bx*t,y=ay+by*t;d=Math.min(d,x*x+y*y)}
  return Math.sqrt(d)*(this.find(this.land,la,lo)?1:-1)}};
root.GEODATA=GEODATA;if(typeof module!=='undefined'){module.exports=GEODATA;return}
root.REEF=function(o){const{scene,U,terrain,chunk}=o,R=125,CELL=4.6;
 const hash=(i,j,k)=>{let h=(i*374761393+j*668265263+k*2147483647)|0;h=Math.imul(h^h>>>13,1274126177);return((h^h>>>16)>>>0)/4294967296};
 // simple original shapes, built in code; one unit is about one metre
 const build=f=>{const p=[],q=(a,b,c)=>p.push(...a,...b,...c);f(q);const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(p),3));g.computeVertexNormals();
  // average the normals of matching corners: rounded, not faceted
  const a=g.attributes.normal.array,m=new Map(),key=i=>p.slice(i,i+3).map(v=>Math.round(v*500)).join();for(let i=0;i<p.length;i+=3){const k=key(i),s=m.get(k)||m.set(k,[0,0,0]).get(k);s[0]+=a[i];s[1]+=a[i+1];s[2]+=a[i+2]}for(let i=0;i<p.length;i+=3){const s=m.get(key(i)),l=Math.hypot(...s)||1;a[i]=s[0]/l;a[i+1]=s[1]/l;a[i+2]=s[2]/l}return g};
 const lathe=(q,nu,nv,fn)=>{for(let i=0;i<nu;i++)for(let j=0;j<nv;j++){const a=fn(i/nu,j/nv),b=fn((i+1)/nu,j/nv),c=fn(i/nu,(j+1)/nv),d=fn((i+1)/nu,(j+1)/nv);q(a,c,b);q(b,c,d)}},T=6.28318;
 const tube=(q,a,b,r0,r1,n=5)=>{const d=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],l=Math.hypot(...d),u=Math.abs(d[1])<l*.9?[d[2]/l,0,-d[0]/l]:[1,0,0],m=Math.hypot(...u)||1,x=u.map(v=>v/m),y=[(d[1]*x[2]-d[2]*x[1])/l,(d[2]*x[0]-d[0]*x[2])/l,(d[0]*x[1]-d[1]*x[0])/l];lathe(q,n,1,(s,t)=>{const c=Math.cos(s*T),e=Math.sin(s*T),r=r0+(r1-r0)*t;return[0,1,2].map(i=>a[i]+d[i]*t+(x[i]*c+y[i]*e)*r)})};
 const kinds=[
  {n:260,size:[.5,1.7],col:[.5,.39,.27],g:build(q=>lathe(q,14,7,(u,v)=>{const a=u*T,b=(1-v)*1.62,r=1+.1*Math.sin(a*3+v*5)+.05*Math.sin(a*7-v*9);return[Math.cos(a)*Math.sin(b)*r,Math.cos(b)*.72*r+.02,Math.sin(a)*Math.sin(b)*r]}))},
  {n:260,size:[.6,1.5],col:[.55,.4,.17],g:build(q=>{for(let i=0;i<7;i++){const a=i*2.4,r=.5+.35*hash(i,1,1),h=.55+.5*hash(i,2,1),m=[Math.cos(a)*r*.5,h*.55,Math.sin(a)*r*.5],e=[Math.cos(a+.3)*r,h,Math.sin(a+.3)*r],f=[Math.cos(a-.6)*r*.95,h*.92,Math.sin(a-.6)*r*.95];tube(q,[0,0,0],m,.12,.09);tube(q,m,e,.09,.035);tube(q,m,f,.08,.03)}})},
  {n:170,size:[.6,1.3],col:[.42,.16,.38],fan:1,g:build(q=>lathe(q,7,8,(u,v)=>{const a=(u-.5)*2.5,r=v*(1.05+.12*Math.sin(u*23));return[Math.sin(a)*r,.06+Math.cos(a)*r,.1*Math.sin(u*9)*v]}))},
  {n:120,size:[.5,1.2],col:[.5,.3,.12],g:build(q=>{for(let i=0;i<4;i++){const a=i*1.7,r=.16+.1*hash(i,3,1),h=.6+.6*hash(i,4,1),x=Math.cos(a)*r*1.4,z=Math.sin(a)*r*1.4;tube(q,[x,0,z],[x*1.3,h,z*1.3],.1,.15,8);tube(q,[x*1.3,h,z*1.3],[x*1.2,h*.35,z*1.2],.115,.06,8)}})},
  {n:1700,size:[.3,.62],col:[.2,.4,.13],grass:1,g:build(q=>{for(let i=0;i<16;i++){const a=i*2.4,r=.62*Math.sqrt((i+.5)/16),x=Math.cos(a)*r,z=Math.sin(a)*r,c=Math.cos(a*1.7)*.03,s=Math.sin(a*1.7)*.03,h=.6+.4*hash(i,5,1),l=.18,X=x+Math.cos(a)*l,Z=z+Math.sin(a)*l;q([x-c,0,z-s],[x+c,0,z+s],[(x+X)/2+c*.8,h*.6,(z+Z)/2+s*.8]);q([x-c,0,z-s],[(x+X)/2+c*.8,h*.6,(z+Z)/2+s*.8],[(x+X)/2-c*.8,h*.6,(z+Z)/2-s*.8]);q([(x+X)/2-c*.8,h*.6,(z+Z)/2-s*.8],[(x+X)/2+c*.8,h*.6,(z+Z)/2+s*.8],[X+Math.cos(a)*l*.6,h,Z+Math.sin(a)*l*.6])}})}];
 const uni={...MEDIUM.uni(U),ntex:U.ntex};
 const sets=kinds.map((k,i)=>{const m=new THREE.MeshLambertMaterial({color:new THREE.Color(...k.col),side:THREE.DoubleSide});
  m.customProgramCacheKey=()=>'reef-'+i;
  m.onBeforeCompile=s=>{Object.assign(s.uniforms,uni);const sway=k.grass?'.16':k.fan?'.06':'0.';
   s.vertexShader='varying vec3 vw,vo;varying float vh;uniform float ut;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
    vec3 io=(modelMatrix*instanceMatrix*vec4(0.,0.,0.,1.)).xyz;vo=position;vh=fract(sin(dot(floor(io.xz*7.),vec2(12.9898,78.233)))*43758.5);
    transformed.xz+=vec2(sin(ut*1.1+io.x*.35+io.z*.2),cos(ut*.9+io.z*.4))*${sway}*position.y*position.y;`).replace('#include <worldpos_vertex>','#include <worldpos_vertex>\nvw=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;');
   s.fragmentShader='#define W_P vw\nvarying vec3 vw,vo;varying float vh;uniform sampler2D ntex;\n'+chunk+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
    ${k.fan?'if(length(vo.xy)>.18&&texture2D(ftex,vo.xy*.34+vh).r<.3)discard;':''}
    diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb.${['grb','rbg','bgr','rgb','grb'][i]},vh*.4)*(.7+.6*fract(vh*7.3));
    diffuseColor.rgb*=.62+.75*texture2D(ntex,vo.xy*.9+vo.z*.7+vh).r;diffuseColor.rgb*=.55+.45*smoothstep(0.,.5,vo.y);diffuseColor.rgb*=1.75*w_light(vw);if(w_cam.y>0.)diffuseColor.rgb=mix(vec3(dot(diffuseColor.rgb,vec3(.3,.6,.1)))*vec3(.55,.8,.75),diffuseColor.rgb,exp(vw.y*.35))*exp(vw.y*.12)*.6;`).replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*(.16+.2*w_p.z);')};
  const mesh=new THREE.InstancedMesh(k.g,m,k.n);mesh.count=0;mesh.frustumCulled=false;mesh.visible=false;scene.add(mesh);return mesh});
 const M=new THREE.Matrix4();let lx=1e9,lz=1e9,on=false,ver=null;
 // share of the seabed covered by coral and by seagrass at a point, 0..1
 const cover=(x,z,dep)=>{if(dep<1.2||dep>32)return[0,0];const G=GEODATA,T_=terrain();if(G.habitat.length){const g=Geo.toGeo(x,-z),p=G.find(G.habitat,g.lat,g.lon);return!p?[0,0]:p.k==='coral'?[.75,.03]:p.k==='grass'?[.02,.85]:p.k==='rock'?[.22,.02]:p.k==='rubble'?[.1,.02]:[.01,.03]}
  const n=o.noise(x/170,z/170),m=o.noise(x/55+.3,z/55),I=T_.islands,f=I&&I.floor(x,z);
  // round the measured islands the satellite picture decides: pale floor is sand; dark floor is coral where waves arrive and seagrass where it is calm. An interpretation, not a survey
  if(f){const off=I.shore(x,z);if(off<30||dep<1.6)return[0,0];const dark=Math.max(0,Math.min(1,(.62-f[0])*3)),sh=I.shelter(x,z),open=Math.max(0,Math.min(1,(sh-.3)*3)),reef=Math.min(1,f[1]*1.6);return[Math.min(.8,dark*open*.55+reef*.75)*(.35+m),dep<14?dark*(1-open)*(1-reef)*.9*(.4+m):0]}
  return[Math.min(.8,Math.max(0,n-.58)*1.5*(dep<18?1:.3))*(.35+m),dep<14?Math.max(0,.52-n)*2.2:0]};
 return{cover,get count(){return sets.reduce((t,m)=>t+(m.visible?m.count:0),0)},reset(){lx=1e9},
  update(cam,bed){const act=terrain()&&bed!==null&&bed<-1&&bed>-34&&cam.y<14&&cam.y-bed<45;if(!act){if(on){sets.forEach(m=>m.visible=false);on=false;lx=1e9}return}
   if(Math.hypot(cam.x-lx,cam.z-lz)<9)return;lx=cam.x;lz=cam.z;on=true;const T_=terrain(),n=sets.map(()=>0),i0=Math.round(cam.x/CELL),j0=Math.round(cam.z/CELL),r=Math.ceil(R/CELL);
   // nearest cells first, so a full pool never leaves holes beside the camera
   if(!ver){ver=[];for(let i=-r;i<=r;i++)for(let j=-r;j<=r;j++){const d=i*i+j*j;if(d<=r*r)ver.push([i,j,d])}ver.sort((a,b)=>a[2]-b[2])}
   for(const[a,b]of ver){const i=i0+a,j=j0+b,x=(i+hash(i,j,1)*.9)*CELL,z=(j+hash(i,j,2)*.9)*CELL,y=T_.bed(x,z);if(y===null||y>-1.2)continue;const[c,g]=cover(x,z,-y),q=hash(i,j,3);
    const put=(k,px,pz,py,s0)=>{const s=kinds[k].size[0]+(kinds[k].size[1]-kinds[k].size[0])*s0;if(n[k]>=kinds[k].n||py>-1-s*1.25)return;const e=M.makeRotationY(s0*39).elements;for(let u=0;u<11;u++)e[u]*=s;M.setPosition(px,py-.06*s,pz);sets[k].setMatrixAt(n[k]++,M)};
    if(q<c){const m=1+Math.floor(hash(i,j,4)*3);for(let e=0;e<m;e++){const h=hash(i+e*7,j,5),k=h<.42?0:h<.72?1:h<.88?2:3,px=x+(hash(i,j+e,6)-.5)*3.2,pz=z+(hash(i+e,j,7)-.5)*3.2,py=T_.bed(px,pz);if(py!==null)put(k,px,pz,py,hash(i,j+e*3,8))}}
    else if(q<c+g)for(let e=0;e<7;e++){const px=x+(hash(i,j+e,9)-.5)*4,pz=z+(hash(i+e,j,10)-.5)*4,py=T_.bed(px,pz);if(py!==null)put(4,px,pz,py,hash(i+e,j,11))}}
   sets.forEach((m,k)=>{m.count=n[k];m.visible=n[k]>0;m.instanceMatrix.needsUpdate=true})}}};
})(typeof window!=='undefined'?window:globalThis);
