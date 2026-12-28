// Terrain and seabed from the GEBCO grid (true vertical scale). Patch follows the ship.
const SEABED=`void seabed(inout vec3 c_,float vd,float pale,float rk_){
   mat2 rm=mat2(.8,.6,-.6,.8);float Lt=log2(512.*vd*.0011/sqrt(clamp(abs(w_cam.y-vw.y)/vd,.02,1.))),a=(textureLod(ntex,vw.xz/900.,max(Lt-log2(900.),0.)).r+textureLod(ntex,rm*vw.xz/2130.,max(Lt-log2(2130.),0.)).g)*.5,b=(textureLod(ntex,vw.xz/137.,max(Lt-log2(137.),0.)).g+textureLod(ntex,rm*vw.xz/311.,max(Lt-log2(311.),0.)).r)*.5,d=(textureLod(ntex,vw.xz/19.,max(Lt-log2(19.),0.)).r+textureLod(ntex,rm*vw.xz/47.,max(Lt-log2(47.),0.)).g)*.5,near=1.-smoothstep(300.,1800.,vd);
  // SEABED. Procedural: pale carbonate sand, compacted sand, finer grey sediment and bare limestone. Where each lies follows slope,
   // depth and noise, not a survey. No living things.
   float dp=-vw.y;vec2 p=vw.xz,gx=dFdx(p),gy=dFdy(p);vec3 gn=normalize(cross(dFdx(vw),dFdy(vw)));float steep=1.-abs(gn.y);
   vec2 wp_=p+(textureLod(ntex,p/63.,max(Lt-6.,0.)+3.5).rg-.5)*7.;
   #define BD(m,k) textureGrad(bedt,(m)*wp_/k,(m)*gx/k,(m)*gy/k)
   // ripple crests stand across the trade-wind swell (from about 70 degrees)
   mat2 r1=mat2(.342,.94,-.94,.342),r2=mat2(.5,.866,-.866,.5);vec4 A=BD(r1,8.),B=BD(r2,23.),C=BD(rm,1.7);
   float rock=max(rk_*smoothstep(.3,.6,d+.2),smoothstep(.60,.70,b*.5+d*.28+.22*(1.-a)+steep*1.6)),silt=smoothstep(.45,.75,a*.6+b*.45)*(1.-rock),deep_=smoothstep(22.,60.,dp);
   float cl_=(1.-smoothstep(w_cam.y>0.?25.:120.,w_cam.y>0.?150.:420.,vd))*mix(.18,1.,smoothstep(1.,6.,-vw.y)),ra=cl_*smoothstep(.30,.52,b*.6+a*.4)*(1.-deep_)*(1.-rock)*(1.-.6*silt),rb=cl_*smoothstep(.42,.62,1.-a)*(1.-rock)*(1.-smoothstep(45.,90.,dp));
   vec3 sand=mix(vec3(.80,.765,.675),vec3(.665,.62,.525),smoothstep(.38,.68,d*.55+b*.45));
   sand=mix(sand,vec3(.60,.585,.525),silt*.65);sand=mix(sand,vec3(.50,.50,.465),deep_*.7);
   // coarser, darker grains gather in the troughs
   sand*=1.-.20*ra*(1.-A.a)-.14*rb*(1.-B.a);sand*=.80+.42*mix(.5,C.b,near)+.16*(A.b-.5);
   vec2 s1=(A.rg*2.-1.)*r1,s2=(B.rg*2.-1.)*r2,s3=(C.rg*2.-1.)*rm;
   bedS=(s1*.36*ra+s2*.5*rb)*(1.-.6*deep_);
   if(rock>.004){float k1=textureLod(ntex,rm*p/6.1,max(Lt-2.6,0.)).r,k2=textureLod(ntex,p/1.9+.3,max(Lt-.9,0.)).g;vec2 n1=textureLod(ntex,rm*p/9.7,max(Lt-3.3,0.)).ba-.5,n2=textureLod(ntex,p/2.6,max(Lt-1.4,0.)).ba-.5;
    vec3 rk=mix(vec3(.40,.375,.32),vec3(.60,.565,.48),smoothstep(.35,.7,k1*.6+k2*.4))*(.72+.5*k2);rk=mix(rk,sand,smoothstep(.62,.8,k1)*(1.-smoothstep(.1,.35,steep))); // sand caught in hollows
    float e_=smoothstep(0.,.35,rock);sand=mix(sand*(1.-.12*rock),rk,e_);bedS=mix(bedS,-(n1*1.9*rm+n2*1.2),e_);}
   // low mounds and hollows of 10 to 60 m
   bedS+=((textureLod(ntex,p/210.,max(Lt-7.7,0.)).ba-.5)+(textureLod(ntex,rm*p/77.,max(Lt-6.3,0.)).ba-.5)*rm)*.55*(1.-steep);
   // how pale the floor is comes from the satellite picture where there is one: dark places are limestone, rubble and old reef rock here, no living things
   sand=mix(sand,sand*vec3(.36,.40,.37)*(.75+.5*d),smoothstep(.62,.12,pale));c_=sand*w_light(vw)*mix(1.45,1.7,smoothstep(3.,14.,dp));}
`;
window.Terrain=function(scene,grid,U,bedt,R){const ntex=U.ntex;const G=Geo,h=grid.header,c=h.cellsize,N=481,M=161,S=G.toLocal(G.AREA.start.lat,G.AREA.start.lon);
 const verified=(a,o)=>(a>12.47&&a<12.61&&o>-81.75&&o<-81.68)||(a>13.30&&a<13.41&&o>-81.42&&o<-81.34);
 const isl=ISLANDS({R,scene,U,bedt,seabed:SEABED});const geo=new THREE.BufferGeometry(),pos=new Float32Array(N*N*3),col=new Float32Array(N*N*3),ix=[];
 for(let j=0;j<N-1;j++)for(let i=0;i<N-1;i++){const k=j*N+i;ix.push(k,k+1,k+N,k+1,k+N+1,k+N)}
 geo.setAttribute('position',new THREE.BufferAttribute(pos,3));geo.setAttribute('color',new THREE.BufferAttribute(col,3));geo.setIndex(ix);
 const mat=new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide});
 // procedural ground detail: illustrative only, not surveyed land cover
 mat.onBeforeCompile=sh=>{Object.assign(sh.uniforms,{ntex,bedt:{value:bedt},farsky:U.envt,irect:{value:isl.rects}},MEDIUM.uni(U));sh.vertexShader='varying vec3 vw;\n'+sh.vertexShader.replace('#include <worldpos_vertex>','#include <worldpos_vertex>\nvw=(modelMatrix*vec4(transformed,1.)).xyz;');
  sh.fragmentShader='#define cameraPosition w_cam\n#define W_P vw\n#define FARSKY\nvarying vec3 vw;uniform sampler2D ntex,bedt,farsky;uniform vec4 irect[3];vec2 bedS=vec2(0.);\n'+WATERLIGHT+SEABED+sh.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
  for(int i=0;i<3;i++){vec4 r_=irect[i];if(vw.x>r_.x&&vw.z>r_.y&&vw.x<r_.z&&vw.z<r_.w)discard;} // island.js draws here
  // seabed that the opaque sea covers anyway: plain colour, no detail
  float vd=length(vViewPosition);if((w_cam.y>0.&&(vw.y<-36.||(vw.y<-4.&&vd>1600.)))||(w_cam.y<=0.&&vw.y<0.&&vd*w_c.z>4.))diffuseColor.rgb=mix(vec3(.72,.69,.6),vec3(.3,.29,.25),smoothstep(5.,100.,-vw.y))*exp(vw.y*w_kd);
  else{float Lt=log2(512.*vd*.0011/sqrt(clamp(abs(w_cam.y-vw.y)/vd,.02,1.)));
  mat2 rm=mat2(.8,.6,-.6,.8);float a=(textureLod(ntex,vw.xz/900.,max(Lt-log2(900.),0.)).r+textureLod(ntex,rm*vw.xz/2130.,max(Lt-log2(2130.),0.)).g)*.5,b=(textureLod(ntex,vw.xz/137.,max(Lt-log2(137.),0.)).g+textureLod(ntex,rm*vw.xz/311.,max(Lt-log2(311.),0.)).r)*.5,d=(textureLod(ntex,vw.xz/19.,max(Lt-log2(19.),0.)).r+textureLod(ntex,rm*vw.xz/47.,max(Lt-log2(47.),0.)).g)*.5,near=1.-smoothstep(300.,1800.,vd);
  if(vw.y>0.){// warped, unrelated scales: no repeating squares from above
   vec2 wv=vw.xz+(textureLod(ntex,vw.xz/5300.,max(Lt-log2(5300.),0.)).rg-.5)*1500.;float A_=(textureLod(ntex,mat2(.36,.93,-.93,.36)*wv/3700.,max(Lt-log2(3700.),0.)).r+textureLod(ntex,mat2(-.58,.81,-.81,-.58)*wv/1310.,max(Lt-log2(1310.),0.)).g)*.5,f_=textureLod(ntex,rm*vw.xz/5.3,max(Lt-log2(5.3),0.)).g,nr=1.-smoothstep(30.,260.,vd);
   vec3 veg=mix(vec3(.055,.145,.05),vec3(.2,.29,.1),smoothstep(.34,.66,A_));veg*=.62+.76*mix(b,d*b*2.,near);veg*=mix(1.,.55+.9*f_,nr*.8);
   veg=mix(veg,vec3(.38,.31,.2)*(.8+.4*d),smoothstep(.6,.74,b)*smoothstep(.5,.62,A_)*.7);
   diffuseColor.rgb=mix(vec3(.74,.67,.49)*(.85+.3*d),veg,smoothstep(.3,2.,vw.y+(b-.5)*2.));}
  else seabed(diffuseColor.rgb,vd,1.,0.);}`).replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
   if(vw.y<0.)normal=normalize(normal-mat3(viewMatrix)*vec3(bedS.x,0.,bedS.y));`)};
  const group=new THREE.Group();scene.add(group);const chunks=[];
 for(let cj_=0;cj_<8;cj_++)for(let ci_=0;ci_<8;ci_++){const g=new THREE.BufferGeometry(),id=[];for(const k of['position','color'])g.setAttribute(k,geo.attributes[k]);
  for(let j=cj_*60;j<cj_*60+60;j++)for(let i=ci_*60;i<ci_*60+60;i++){const k=j*N+i;id.push(k,k+1,k+N,k+1,k+N+1,k+N)}g.setIndex(id);const M=new THREE.Mesh(g,mat);M.renderOrder=.35;M.matrixAutoUpdate=false;group.add(M);chunks.push({g,i:ci_*60,j:cj_*60})}
 const root_=window.GEODATA||{};const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*Math.max(0,Math.min(1,t)));let ci=null,cj=null;
 const cr=(a,b,c_,d,t)=>b+.5*t*(c_-a+t*(2*a-5*b+4*c_-d+t*(3*(b-c_)+d-a)));
 const update=(x,z)=>{const g=G.toGeo(x,-z),i0=Math.round((g.lon-h.xllcorner)/c-.5),j0=Math.round((g.lat-h.yllcorner)/c-.5);
  if(ci!==null&&Math.abs(i0-ci)<30&&Math.abs(j0-cj)<30)return;ci=i0;cj=j0;
  const lat=j=>h.yllcorner+(Math.max(0,Math.min(h.nrows-1,cj+j-80))+.5)*c,lon=i=>h.xllcorner+(Math.max(0,Math.min(h.ncols-1,ci+i-80))+.5)*c;
  // data nodes are kept exactly; points between them are smoothed (Catmull-Rom), not new measurements
  const E=[],P=[];for(let j=-1;j<=M;j++){E[j+1]=[];for(let i=-1;i<=M;i++){let y=grid.nearest(lat(j),lon(i));if(y>0&&!verified(lat(j),lon(i)))y=-10; /* land that is not there: the old grid shows it in the wrong place */E[j+1][i+1]=y}}
  for(let j=0;j<M;j++)for(let i=0;i<M;i++){const p=G.toLocal(lat(j),lon(i));P[j*M+i]=[p.e-S.e,-(p.n-S.n)]}
  for(let J=0;J<N;J++)for(let I=0;I<N;I++){const i=Math.min(M-2,I/3|0),j=Math.min(M-2,J/3|0),u=I/3-i,v=J/3-j,row=r=>cr(E[r][i],E[r][i+1],E[r][i+2],E[r][i+3],u),
    k=(J*N+I)*3,a=P[j*M+i],b=P[j*M+i+1],d=P[(j+1)*M+i];let y=cr(row(j),row(j+1),row(j+2),row(j+3),v);
   pos[k]=a[0]+(b[0]-a[0])*u+(d[0]-a[0])*v;pos[k+1]=y;pos[k+2]=a[1]+(b[1]-a[1])*u+(d[1]-a[1])*v;
   const gd=root_.box?root_.coast(G.toGeo(pos[k],-pos[k+2]).lat,G.toGeo(pos[k],-pos[k+2]).lon):null;if(gd!==null)y=pos[k+1]=gd>0?Math.max(y,1.2+Math.min(gd*.02,12)):Math.min(y,-.5-Math.min(-gd*.012,9)); // supplied coastline wins over the grid
   col.set(y>0?(y<2?[.62,.58,.43]:mix([.16,.33,.14],[.3,.3,.2],y/300)):mix(mix([.6,.58,.42],[.22,.36,.34],-y/40),[.05,.08,.11],(-y-40)/400),k)}
  geo.attributes.position.needsUpdate=geo.attributes.color.needsUpdate=true;geo.computeVertexNormals();
  for(const q of chunks){q.g.setAttribute('normal',geo.attributes.normal);const at=(i,j)=>new THREE.Vector3().fromArray(pos,((q.j+j)*N+q.i+i)*3),c_=at(30,30);
   q.g.boundingSphere=new THREE.Sphere(c_,Math.max(c_.distanceTo(at(0,0)),c_.distanceTo(at(60,60)),c_.distanceTo(at(0,60)),c_.distanceTo(at(60,0)))+4000)}};
 // exact height of the drawn triangles at a point (local metres); null outside the patch
 const at=(x,z)=>{const y_=isl.at(x,z);if(y_!==null)return y_;if(ci===null)return null;const p=(i,j)=>(j*N+i)*3,o=0,e=p(N-1,0),s=p(0,N-1),ux=(pos[e]-pos[o])/(N-1),uz=(pos[e+2]-pos[o+2])/(N-1),vx=(pos[s]-pos[o])/(N-1),vz=(pos[s+2]-pos[o+2])/(N-1),D=ux*vz-uz*vx,dx=x-pos[o],dz=z-pos[o+2];
  let I=(dx*vz-dz*vx)/D,J=(ux*dz-uz*dx)/D,u,v,i,j;for(let n=0;n<3;n++){i=Math.max(0,Math.min(N-2,Math.floor(I)));j=Math.max(0,Math.min(N-2,Math.floor(J)));const a=p(i,j),b=p(i+1,j),c=p(i,j+1),bx=pos[b]-pos[a],bz=pos[b+2]-pos[a+2],cx=pos[c]-pos[a],cz=pos[c+2]-pos[a+2],q=bx*cz-bz*cx,ex=x-pos[a],ez=z-pos[a+2];u=(ex*cz-ez*cx)/q;v=(bx*ez-bz*ex)/q;if(u>=-1e-6&&u<=1.000001&&v>=-1e-6&&v<=1.000001)break;I=i+u;J=j+v}
  if(I<-1||J<-1||I>N||J>N)return null;const h=(a,b)=>pos[p(a,b)+1];return u+v<=1?h(i,j)+(h(i+1,j)-h(i,j))*u+(h(i,j+1)-h(i,j))*v:h(i+1,j+1)+(h(i,j+1)-h(i+1,j+1))*(1-u)+(h(i+1,j)-h(i+1,j+1))*(1-v)};
 // close to the ground, a fine patch adds small bumps the 460 m grid cannot hold. The bumps are procedural, not measured.
 const DN=121,DS=2,dg=new THREE.BufferGeometry(),dp=new Float32Array(DN*DN*3),dn=new Float32Array(DN*DN*3),dc=new Float32Array(DN*DN*3).fill(1),di=[];for(let j=0;j<DN-1;j++)for(let i=0;i<DN-1;i++){const k=j*DN+i;di.push(k,k+DN,k+1,k+1,k+DN,k+DN+1)}
 dg.setAttribute('position',new THREE.BufferAttribute(dp,3));dg.setAttribute('normal',new THREE.BufferAttribute(dn,3));dg.setAttribute('color',new THREE.BufferAttribute(dc,3));dg.setIndex(di);
 const patch=new THREE.Mesh(dg,mat);patch.frustumCulled=false;patch.renderOrder=.35;patch.visible=false;scene.add(patch);let px=1e9,pz=1e9,pc=null;
 const im=()=>ntex.value.image.data,noise=(u,v)=>{const S=512,x=(u-Math.floor(u))*S,y=(v-Math.floor(v))*S,i=x|0,j=y|0,f=x-i,g=y-j,a=(m,n)=>im()[((n%S)*S+m%S)*4];return((a(i,j)*(1-f)+a(i+1,j)*f)*(1-g)+(a(i,j+1)*(1-f)+a(i+1,j+1)*f)*g)/255};
 const relief=(x,z,y)=>{const s=Math.min(1,Math.abs(y)/2.5),a=y<0?1:.45;return .05+s*a*(1.1*Math.max(0,noise(x/420,z/420)-.38)+.55*Math.max(0,noise(x/97+.4,z/97)-.42)+.12*noise(x/21,z/21))};
 const half=(DN-1)*DS/2,edge=(x,z)=>Math.max(0,Math.min(1,(half-Math.max(Math.abs(x-px),Math.abs(z-pz)))/24));
 update.at=at;update.noise=noise;update.bed=(x,z)=>{const y=at(x,z);if(y===null||!patch.visible)return y;const e=edge(x,z);return e>0?y+relief(x,z,y)*e:y};
 update.detail=(x,z,h)=>{const y=at(x,z),on=y!==null&&h-y<90&&isl.at(x,z)===null;patch.visible=on;if(!on){px=1e9;return}const cx=Math.round(x/12)*12,cz=Math.round(z/12)*12,key=ci+','+cj+','+(root_.note||'');if(cx===px&&cz===pz&&pc===key)return;px=cx;pz=cz;pc=key;
  for(let j=0;j<DN;j++)for(let i=0;i<DN;i++){const X=cx-half+i*DS,Z=cz-half+j*DS,g=at(X,Z)??-9999,k=(j*DN+i)*3;dp[k]=X;dp[k+1]=g+relief(X,Z,g)*edge(X,Z)+.02;dp[k+2]=Z}
  for(let j=0;j<DN;j++)for(let i=0;i<DN;i++){const H=(a,b)=>dp[(Math.max(0,Math.min(DN-1,b))*DN+Math.max(0,Math.min(DN-1,a)))*3+1],k=(j*DN+i)*3,a=(H(i-1,j)-H(i+1,j))/(2*DS),b=(H(i,j-1)-H(i,j+1))/(2*DS),l=Math.hypot(a,1,b);dn[k]=a/l;dn[k+1]=1/l;dn[k+2]=b/l}
  for(const n of['position','normal'])dg.attributes[n].needsUpdate=true};
 update.reload=()=>{ci=null;px=1e9};
 update.islands=isl;update.load=k=>isl.load(k);update.group=group;update.patch=patch;return update};
