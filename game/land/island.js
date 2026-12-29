// THE ISLANDS. Real shapes from map data (see SOURCES in the terrain notes): San Andres, Providencia with Santa Catalina, Bolivar, Alburquerque, Roncador.
// Each island is one tile with: ground height and depth, distance to the shore, floor brightness, reef surf, rocky or sandy shore, ground classes and a
// colour picture. terrain.js keeps drawing the coarse sea floor everywhere else. Buildings, roads and trees are NOT part of this file: only the ground.
window.ISLANDS=function(o){const{R,scene,U,bedt}=o,HF=THREE.HalfFloatType,LF=THREE.LinearFilter;
 // west, north edge (metres east and north of the start point), width, height, file
 const LIST={sa:[-10752,7680,10240,16384],pr:[24320,94976,12288,13312],bo:[14400,-6400,12800,12800],al:[-29200,-36400,12800,12800],ro:[163400,119600,14000,18000],nb:[24320,112576,12800,17600]};
 const T={},wait={};let near=null;
 // ---- unpacking
 const bin=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0)),gz=async s=>new Uint8Array(await new Response(new Blob([bin(s)]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()),nap=(ms=0)=>new Promise(r=>setTimeout(r,ms));
 const pic=async s=>createImageBitmap(new Blob([bin(s)],{type:'image/webp'}),{premultiplyAlpha:'none',colorSpaceConversion:'none'});
 const plane=async(s,W,H,out,off)=>{const b=await gz(s),n=W*H,up=new Int32Array(W);for(let j=0,k=0;j<H;j++){let l=0,ul=0;for(let i=0;i<W;i++,k++){const u=b[k]|b[k+n]<<8,d=u&1?-(u+1)/2:u/2,v=(l+up[i]-ul+d)<<16>>16;ul=up[i];up[i]=l=v;out[k*2+off]=v}if(j%512===511)await nap()}};
 const file=k=>window.ISL&&ISL[k]?Promise.resolve():new Promise((y,n)=>{const e=document.createElement('script');e.src='content/maps/san-andres/isl_'+k+'.js';e.onload=y;e.onerror=()=>n(new Error('map file '+k+' did not load'));document.head.appendChild(e)});
 const high=v=>v>=-4096?v/64:-64+(v+4096)/8;
 // ---- small drawing passes that prepare the pictures of a tile on the graphics card
 const tri=new THREE.BufferGeometry();tri.setAttribute('position',new THREE.BufferAttribute(new Float32Array([-1,-1,0,3,-1,0,-1,3,0]),3));const nocam=new THREE.Camera();
 const pass=(uniforms,fs,x)=>{const m=new THREE.Mesh(tri,new THREE.ShaderMaterial({uniforms,depthTest:false,depthWrite:false,vertexShader:'varying vec2 q;void main(){q=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:'precision highp isampler2D;varying vec2 q;'+fs,...x})),s=new THREE.Scene();m.frustumCulled=false;s.add(m);return s};
 const draw=(rt,s)=>{const old=R.getRenderTarget(),ac=R.autoClear;R.autoClear=false;R.setRenderTarget(rt);R.render(s,nocam);R.setRenderTarget(old);R.autoClear=ac};
 const target=(w,h,x)=>new THREE.WebGLRenderTarget(w,h,{depthBuffer:false,minFilter:LF,magFilter:LF,...x}),MIP={generateMipmaps:true,minFilter:THREE.LinearMipmapLinearFilter,anisotropy:R.capabilities.getMaxAnisotropy()};
 const tex=(img,mip)=>{const t=new THREE.Texture(img);t.flipY=false;t.premultiplyAlpha=false;t.magFilter=LF;t.generateMipmaps=!!mip;t.minFilter=mip?THREE.LinearMipmapLinearFilter:LF;t.anisotropy=mip?R.capabilities.getMaxAnisotropy():1;t.needsUpdate=true;return t};
 // ---- the grid: one square of 32 x 32 cells, drawn once for every piece of the tile that is needed
 const NC_=3200,G=32,grid=()=>{const g=new THREE.InstancedBufferGeometry(),p=[],ix=[];for(let j=0;j<=G;j++)for(let i=0;i<=G;i++)p.push(i,0,j);for(let j=0;j<G;j++)for(let i=0;i<G;i++){const k=j*(G+1)+i;(i+j)%2?ix.push(k,k+G+1,k+1,k+1,k+G+1,k+G+2):ix.push(k,k+G+1,k+G+2,k,k+G+2,k+1)}
  g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(p),3));g.setAttribute('normal',new THREE.BufferAttribute(new Float32Array(p.length).map((_,i)=>i%3===1?1:0),3));g.setIndex(ix);const a=new THREE.InstancedBufferAttribute(new Float32Array(NC_*4),4);a.setUsage(THREE.DynamicDrawUsage);g.setAttribute('cell',a);g.instanceCount=0;return g};
 const RK=6; // a piece of the ground is split in four when it is closer than RK times the size of its parts
 const make=async k=>{await file(k);const q=ISL[k],W=q.W,H=q.H,C=q.C,t={k,X:q.X,Z:-q.Y,W,H,C,w:W*C,h:H*C,coast:q.coast,on:false};
  const D=new Int16Array(W*H*2);await plane(q.h,W,H,D,0);await plane(q.d,W,H,D,1);const[ps,pk,pc]=await Promise.all([pic(q.s),pic(q.k),pic(q.col)]);t.D=D;
  const s16=new Int16Array(bin(q.shore).buffer),c16=new Int16Array(bin(q.crest).buffer);t.shore=s16;t.crest=c16;
  // lowest and highest ground in every piece, for leaving pieces out
  const L0=C<6?G*C:G*C/2,n0=Math.round(L0/C);t.L0=L0;t.lev=[];{const nx=Math.ceil(W/n0),ny=Math.ceil(H/n0),a=new Float32Array(nx*ny*2);for(let j=0;j<ny;j++){for(let i=0;i<nx;i++){let lo=1e9,hi=-1e9;for(let y=j*n0;y<=Math.min(H-1,(j+1)*n0);y+=1)for(let x=i*n0,e=Math.min(W-1,(i+1)*n0),m=(y*W+x)*2;x<=e;x++,m+=2){const v=D[m];if(v<lo)lo=v;if(v>hi)hi=v}a[(j*nx+i)*2]=high(lo);a[(j*nx+i)*2+1]=high(hi)}if(j%16===15)await nap()}t.lev.push({nx,ny,s:L0,a})}
  while(t.lev[t.lev.length-1].s<4000){const p=t.lev[t.lev.length-1],nx=Math.ceil(p.nx/2),ny=Math.ceil(p.ny/2),a=new Float32Array(nx*ny*2);for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){let lo=1e9,hi=-1e9;for(let y=0;y<2;y++)for(let x=0;x<2;x++){const u=i*2+x,v=j*2+y;if(u<p.nx&&v<p.ny){lo=Math.min(lo,p.a[(v*p.nx+u)*2]);hi=Math.max(hi,p.a[(v*p.nx+u)*2+1])}}a[(j*nx+i)*2]=lo;a[(j*nx+i)*2+1]=hi}t.lev.push({nx,ny,s:p.s*2,a})}
  // depth on a 40 m grid, between the mean and the shallowest place of each square: for the shelter from waves
  {const e=40,nx=t.ex=Math.round(t.w/e),ny=t.ey=Math.round(t.h/e),a=t.eh=new Float32Array(nx*ny),f=e/C;for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){let hi=-1e9,land=0,n=0,sm=0;for(let y=Math.floor(j*f);y<Math.min(H,(j+1)*f);y+=1)for(let x=Math.floor(i*f);x<Math.min(W,(i+1)*f);x++){const v=D[(y*W+x)*2];n++;if(v>0)land++;else{sm-=high(v);if(v>hi)hi=v}}a[j*nx+i]=land>n*.5?0:Math.max(.25,.65*sm/Math.max(1,n-land)-.35*high(hi===-1e9?0:hi))}}
  t.ev=new Uint8Array(t.ex*t.ey).fill(255);t.pics=[ps,pk,pc];t.bb=[q.bb[0],-q.bb[1],1/q.bb[2],1/q.bb[3]];delete ISL[k];await build(t);
  // the shelter from waves, for the sea as it is now, before the island is shown: a few milliseconds at a time
  {const hs=seaNow(),w=U.sdir.value,g=shelter(t,hs,w.x,w.y);t.for={hs,d:[w.x,w.y]};for(let t0=performance.now();!g.next().done;)if(performance.now()-t0>3){await nap(8);t0=performance.now()}}
  scene.add(t.mesh);t.on=true;return T[k]=t};
 const seaNow=()=>Math.max(.05,U.sea.value*2);
 // the heights go to the graphics card in strips: a large island has about 100 MB, which would hold up the picture if sent at once
 const heights=async t=>{const g=R.getContext(),x=new THREE.Texture(),q=g.createTexture(),p=R.properties.get(x),bind=()=>{R.state.activeTexture(g.TEXTURE0);R.state.bindTexture(g.TEXTURE_2D,q)};x.version=0;p.__webglTexture=q;bind();
  for(const e of[g.TEXTURE_MIN_FILTER,g.TEXTURE_MAG_FILTER])g.texParameteri(g.TEXTURE_2D,e,g.NEAREST);for(const e of[g.TEXTURE_WRAP_S,g.TEXTURE_WRAP_T])g.texParameteri(g.TEXTURE_2D,e,g.CLAMP_TO_EDGE);g.texStorage2D(g.TEXTURE_2D,1,g.RG16I,t.W,t.H);
  for(let j=0;j<t.H;j+=STRIP){const n=Math.min(STRIP,t.H-j);bind();g.pixelStorei(g.UNPACK_FLIP_Y_WEBGL,false);g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);g.pixelStorei(g.UNPACK_ALIGNMENT,4);g.texSubImage2D(g.TEXTURE_2D,0,0,j,t.W,n,g.RG_INTEGER,g.SHORT,t.D,j*t.W*2);await nap(8)}
  return{x,free(){g.deleteTexture(q);R.properties.remove(x)}}},STRIP=384;
 const build=async t=>{const{x:src,free}=await heights(t);
  t.hd=target(t.W,t.H,{type:HF,format:THREE.RGFormat});draw(t.hd,pass({s:{value:src}},'uniform isampler2D s;void main(){ivec2 v=texelFetch(s,ivec2(gl_FragCoord.xy),0).rg;float h=float(v.r);gl_FragColor=vec4(h>=-4096.?h/64.:-64.+(h+4096.)/8.,float(v.g)/16.,0.,1.);}'));
  await nap(8);const px={value:new THREE.Vector3(1/t.W,1/t.H,t.C)};
  // slope of the ground, and how much of the sky the ground around leaves open
  t.nm=target(t.W,t.H,MIP);draw(t.nm,pass({s:{value:src},px},`uniform isampler2D s;uniform vec3 px;float H(vec2 o){float h=float(texelFetch(s,clamp(ivec2(gl_FragCoord.xy)+ivec2(floor(o+.5)),ivec2(0),textureSize(s,0)-1),0).r);return h>=-4096.?h/64.:-64.+(h+4096.)/8.;}
   void main(){float c=H(vec2(0.));vec2 g=vec2((H(vec2(1.,0.))-H(vec2(-1.,0.)))*2.+H(vec2(1.,1.))-H(vec2(-1.,1.))+H(vec2(1.,-1.))-H(vec2(-1.,-1.)),(H(vec2(0.,1.))-H(vec2(0.,-1.)))*2.+H(vec2(1.,1.))-H(vec2(1.,-1.))+H(vec2(-1.,1.))-H(vec2(-1.,-1.)))/(8.*px.z);
    float a=0.;if(c>1.)for(int i=0;i<8;i++){float w=float(i)*.785398;vec2 d=vec2(cos(w),sin(w));float m=0.;for(int j=0;j<4;j++){float r=float(j*j)*3.+2.;m=max(m,(H(d*r)-c)/(r*px.z));}a+=m/sqrt(1.+m*m);}
    vec3 n=normalize(vec3(-g.x,1.,-g.y));gl_FragColor=vec4(n.xz*.5+.5,clamp(1.-a/8.*1.15,0.,1.),1.);}`));free();await nap(8);
  const S0=tex(t.pics[0]);R.initTexture(S0);await nap(8);t.sm=target(t.W,t.H,MIP);t.et=new THREE.DataTexture(t.ev,t.ex,t.ey,THREE.RedFormat);t.et.unpackAlignment=1;t.et.magFilter=t.et.minFilter=LF;t.et.needsUpdate=true;
  draw(t.sm,pass({s:{value:S0},e:{value:t.et}},'uniform sampler2D s,e;void main(){gl_FragColor=vec4(textureLod(s,q,0.).rgb,textureLod(e,q,0.).r);}'));S0.dispose();
  t.ep=pass({e:{value:t.et}},'uniform sampler2D e;void main(){gl_FragColor=vec4(0.,0.,0.,textureLod(e,q,0.).r);}',{transparent:true,blending:THREE.CustomBlending,blendEquation:THREE.AddEquation,blendSrc:THREE.ZeroFactor,blendDst:THREE.OneFactor,blendSrcAlpha:THREE.OneFactor,blendDstAlpha:THREE.ZeroFactor});
  await nap(8);
  { // the floor seen from above, one value every 20 m, for the coral and seagrass of reef.js: 0 dark (growth), 1 pale (sand)
   const w=t.fx=Math.round(t.w/20),h=t.fy=Math.round(t.h/20),c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d',{willReadFrequently:true});g.imageSmoothingQuality='medium';g.drawImage(t.pics[0],0,0,w,h);const d=g.getImageData(0,0,w,h).data;t.fl=new Uint8Array(w*h*2);for(let i=0;i<w*h;i++){t.fl[i*2]=d[i*4];t.fl[i*2+1]=d[i*4+1]}
   g.drawImage(t.pics[1],0,0,w,h);const f=g.getImageData(0,0,w,h).data;t.fk=new Uint8Array(w*h);for(let i=0;i<w*h;i++)t.fk[i]=Math.max(f[i*4],f[i*4+2])} // forest and mangrove, for trees.js
  await nap(8);t.km=tex(t.pics[1],true);R.initTexture(t.km);await nap(8);t.cm=tex(t.pics[2],true);R.initTexture(t.cm);await nap(8);t.box=new THREE.Vector4(t.X,t.Z,1/t.w,1/t.h);t.geo=grid();t.mesh=new THREE.Mesh(t.geo,material(t));t.mesh.name='island ground';t.mesh.renderOrder=.3; // after trees and houses: ground hidden behind them is then never painted
  t.mesh.matrixAutoUpdate=false;t.mesh.frustumCulled=false};
 // ---- the ground
 const material=t=>{const m=new THREE.MeshLambertMaterial({color:0xffffff}),u={hd:{value:t.hd.texture},nm:{value:t.nm.texture},sm:{value:t.sm.texture},km:{value:t.km},cm:{value:t.cm},tbox:{value:t.box},cbb:{value:new THREE.Vector4(...t.bb)},tpar:{value:new THREE.Vector4(t.C,RK,t.w,t.h)},ntex:U.ntex,bedt:{value:bedt},farsky:U.envt,csm:U.csm,csc:U.csc,coff:U.coff,cgeo:U.cgeo,key:U.key,keyc:U.keyc,cover:U.cover,gloom:U.gloom,mist:U.mist,sea:U.sea,surfp:U.surfp,sdir:U.sdir,rain:U.rain,lum:U.lum,capd:U.capd,...MEDIUM.uni(U)};
  m.customProgramCacheKey=()=>'island';m.onBeforeCompile=s=>{Object.assign(s.uniforms,u);
   s.vertexShader='#define cameraPosition w_cam\nuniform vec3 w_cam;attribute vec4 cell;varying vec3 vw;uniform sampler2D hd;uniform vec4 tbox,tpar;\n'+s.vertexShader.replace('#include <begin_vertex>',`
    float st_=cell.z/${G}.;vec2 g_=position.xz,w_=cell.xy+g_*st_;vec2 uv_=(w_-tbox.xy)*tbox.zw;float d_=distance(cameraPosition,vec3(w_.x,max(textureLod(hd,clamp(uv_,0.,1.),0.).r,0.),w_.y));
    // odd points slide onto their neighbours before the piece is exchanged for a coarser one: no jump and no gap
    float k_=clamp((d_/(cell.z*tpar.y)-1.45)/.5,0.,1.);w_-=mod(g_,2.)*st_*k_;w_=clamp(w_,tbox.xy,tbox.xy+tpar.zw);uv_=(w_-tbox.xy)*tbox.zw;float h_=textureLod(hd,uv_,0.).r;
    vec3 transformed=vec3(w_.x,h_,w_.y);vw=transformed;`).replace('#include <project_vertex>',`#include <project_vertex>
    // THE WATER WINS. Ground below the sea is set back a little in depth, more with distance: over kilometres the depth picture cannot tell ground and
    // water that differ by centimetres, and the two used to flicker. What is land and what is water is decided by the measured shoreline, not by this.
    if(cameraPosition.y>0.){float dd_=gl_Position.w,f_=smoothstep(.9,-.2,h_)*(.0003+.006*smoothstep(200.,3000.,dd_));gl_Position.z=-projectionMatrix[2][2]*dd_+projectionMatrix[3][2]/(1.+f_);}`);
   s.fragmentShader='#define cameraPosition w_cam\n#define W_P vw\n#define FARSKY\n#define ISLAND\nvarying vec3 vw;uniform sampler2D ntex,bedt,farsky,hd,nm,sm,km,cm,csm;uniform vec4 tbox,cbb,tpar;uniform vec3 csc,key,keyc;uniform vec2 coff,cgeo,surfp,sdir,capd;uniform float cover,gloom,mist,sea,rain,lum;vec2 bedS=vec2(0.);vec3 landN=vec3(0.,1.,0.),glow_=vec3(0.);\n'+WATERLIGHT+LAND+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
    {float vd=length(vViewPosition);vec2 uv=(vw.xz-tbox.xy)*tbox.zw;vec2 HD=textureLod(hd,uv,0.).rg;if(cameraPosition.y>0.&&HD.r<-.15&&vw.y>.15)discard; // coarse ground in the distance must not stick out of the water
    ground(diffuseColor.rgb,uv,HD,vd);}`).replace('#include <normal_fragment_maps>','normal=normalize(mat3(viewMatrix)*landN);').replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance+=glow_;')};return m};
 const LAND=`float Lt=-9.;
  vec4 tn(vec2 q,float s){return textureLod(ntex,q/s,max(Lt-log2(s),0.));}
  float nl(vec2 q,float s){float l=max(Lt-log2(s),0.);return clamp(((textureLod(ntex,q/s,l).r+textureLod(ntex,mat2(.8,.6,-.6,.8)*q/(s*2.31)+.37,max(l-1.2,0.)).g)*.5-.5)*1.5+.5,0.,1.);}
  vec2 fo(vec2 q,float s,float l){return textureLod(ftex,q/s,max(Lt-l,0.)).rg;}
  float lace(vec2 q){vec2 w=vec2(tn(q,61.).r,tn(q.yx,47.).g)*5.;return clamp((fo(q+w,13.,3.7).r*.45+fo(mat2(.8,.6,-.6,.8)*q-w,5.3,2.4).g*.35+fo(mat2(.28,.96,-.96,.28)*q+w,2.1,1.07).r*.2-.5)*1.6+.5,0.,1.);}
  ${o.seabed}
  // SWASH: every wave that reaches the shore runs up as a thin sheet, stops, and drains back. How high follows wave height, wave period and the steepness of
  // the shore (Stockdon and others, 2006, simplified); how much of the wave gets here is the shelter map (sm.a). x: level of the sheet now, y: highest level of the last waves, z: time in this wave 0..1, w: full run-up
  vec4 swash(vec2 p,float Hb,float slope){float T=surfp.y,Ru=.62*slope*sqrt(Hb*1.56*T*T),ph=surfp.x+nl(p,210.)*.9,id=floor(ph),fr=ph-id;
   #define AMP(i) (.42+.95*tn(p+(i)*vec2(71.3,37.9),170.).r-.1)
   float a0=AMP(id),a1=AMP(id-1.),a2=AMP(id-2.),lobe=(tn(p,29.).r-.5)*.5+(tn(p.yx,11.).g-.5)*.22;
   float up=fr<.3?1.-(1.-fr/.3)*(1.-fr/.3):1.-(fr-.3)*(fr-.3)/.49*1.08,lv=Ru*(a0+lobe)*up,back=Ru*(a1+lobe)*(1.-(fr+.7)*(fr+.7)*.99);lv=max(lv,back);
   float wet=Ru*max(max((a0+lobe)*(fr<.3?up:1.),(a1+lobe)*(1.-.10*fr)),(a2+lobe)*(.92-.12*fr));return vec4(lv,wet,fr,Ru);}
  float s_top(vec2 p){return smoothstep(.28,.72,nl(p,13.)*.55+nl(p.yx+9.,6.7)*.45);}
  // the 3 m picture enlarged with a smooth sharp curve (Catmull-Rom) instead of straight lines between its points: edges of fields, roofs and roads stay crisp close by
  vec3 pic_(vec2 u){vec2 sz=vec2(textureSize(cm,0)),x=u*sz-.5,f=fract(x),i=floor(x)+.5;vec2 w0=f*(-.5+f*(1.-.5*f)),w1=1.+f*f*(-2.5+1.5*f),w2=f*(.5+f*(2.-1.5*f)),w3=f*f*(-.5+.5*f),w12=w1+w2,o=w2/w12;
   vec2 a=(i-1.)/sz,b=(i+o)/sz,c=(i+2.)/sz;vec3 s=textureLod(cm,vec2(b.x,a.y),0.).rgb*w12.x*w0.y+textureLod(cm,vec2(a.x,b.y),0.).rgb*w0.x*w12.y+textureLod(cm,b,0.).rgb*w12.x*w12.y+textureLod(cm,vec2(c.x,b.y),0.).rgb*w3.x*w12.y+textureLod(cm,vec2(b.x,c.y),0.).rgb*w12.x*w3.y;
   return max(s/(w12.x*w0.y+w0.x*w12.y+w12.x*w12.y+w3.x*w12.y+w12.x*w3.y),0.);}
  void ground(inout vec3 c,vec2 uv,vec2 HD,float vd){float h=HD.r;Lt=log2(512.*vd*.0011/sqrt(clamp(abs(cameraPosition.y-vw.y)/vd,.03,1.)));
   vec4 nt=texture2D(nm,uv);vec3 n=vec3(nt.x*2.-1.,0.,nt.y*2.-1.);n.y=sqrt(max(1.-dot(n.xz,n.xz),.05));landN=n;vec4 S=textureLod(sm,uv,max(Lt-9.-log2(tpar.x),0.));
   if(h<0.&&vw.y<.4){ // SEA FLOOR
    // the sea in front lets nothing through in deep water and in the distance (same law as its own transparency in ocean.js): no detail there
    if((cameraPosition.y>0.&&vw.y<-.4&&max(.55+.45*smoothstep(2.,30.,-vw.y),smoothstep(200.,1500.,vd))>.93)||(cameraPosition.y<=0.&&vd*w_c.z>4.)){c=mix(vec3(.72,.69,.6),vec3(.3,.29,.25),smoothstep(5.,100.,-vw.y))*exp(vw.y*w_kd);return;}
    seabed(c,vd,S.r,S.b*(1.-smoothstep(6.,60.,HD.g)));c*=mix(mix(.40,.30,S.b),.86,smoothstep(0.,16.,HD.g)); /* towards the shore the floor becomes the wet sand of the beach */landN=normalize(n+vec3(-bedS.x,0.,-bedS.y));return;}
   // LAND. The picture gives the colour of every place; what is smaller than its 3 m points is added by kind of ground, only near the camera.
   vec2 p=vw.xz,cu=(p-cbb.xy)*cbb.zw;vec3 b=texture2D(cm,cu).rgb;if(Lt<10.9)b=mix(pic_(cu),b,smoothstep(9.9,10.9,Lt));b*=b;vec3 K=texture2D(km,uv).rgb;float near=1.-smoothstep(700.,4200.,vd),close=1.-smoothstep(40.,320.,vd),d=max(-HD.g,0.);
   float lu=dot(b,vec3(.3,.6,.1)),green=smoothstep(.0,.05,b.g-max(b.r,b.b*1.15)),bright=smoothstep(.30,.46,lu),rock=S.b,steep=smoothstep(.80,.58,n.y),paved=K.g;
   float wood=max(K.r,K.b)*(1.-bright)*(1.-.7*paved),low=(1.-wood)*max(green,smoothstep(.02,.0,b.r-b.g))*(1.-bright)*(1.-paved),bare=(1.-wood)*(1.-low);
   float sandy=(1.-smoothstep(.15,.5,rock))*(1.-smoothstep(12.,42.,d))*max(smoothstep(.2,.36,lu),1.-smoothstep(5.,14.,d))*(1.-K.b);
   // the picture is a little pale from the air in front of it: some contrast back
   b=max(b+(b-vec3(lu))*.30*(1.-bright),0.)*mix(1.12,1.,bright);b.b=min(b.b,mix(b.g*.80,b.b,max(paved,bright)));b=mix(b,max(vec3(min(b.r,b.g*1.02),b.gb),vec3(.036,.060,.026)),wood);
   {float t_=max(paved,smoothstep(.34,.6,lu)*(1.-sandy));b=mix(b,mix(b,vec3(lu),.45)*vec3(1.03,.98,.90)*(.30+.30*smoothstep(.2,1.,lu))/max(lu,.30),t_*smoothstep(.16,.42,lu));}
   // small patterns repeat every few metres: they end before the repetition could be seen as a grid
   float f3=1.-smoothstep(60.,240.,vd),f4=1.-smoothstep(25.,90.,vd),n1=nl(p,97.),n2=nl(p+31.,23.),n3=mix(nl(p.yx,13.),tn(p,7.3).r,f3),n4=mix(.5,tn(p.yx+5.,2.3).g,f4),n5=mix(.5,tn(p,.71).r,f4);vec2 s1=(tn(p,19.).ba+tn(mat2(.8,.6,-.6,.8)*p,31.).ba-1.)*.6,s2=mix(s1,tn(p.yx,6.1).ba-.5,f3),s3=(tn(p,1.7).ba-.5)*f4;vec2 bump=vec2(0.);
   if(near>0.){
    // under the trees of trees.js, and the forest beyond them: dark and light tops, no single trees
    float tp=s_top(p);vec3 tree=b*mix(1.,.45+1.1*tp,near)*(.85+.3*n4);
    vec3 herb=b*(.72+.35*n3+.28*n4)*mix(1.,.6+.8*n5,close);herb=mix(herb,vec3(.33,.27,.16)*(.7+.6*n4),smoothstep(.62,.78,n2*.6+n3*.4)*.45);
    vec3 soil=mix(b,vec3(lu)*mix(vec3(1.20,1.0,.72),vec3(.98,1.04,.60),smoothstep(.35,.65,n1*.5+n2*.5)),.72)*(.74+.34*n4+.22*n3)*mix(1.,.72+.56*n5,close);vec3 hard=b*(.93+.1*n4)*mix(1.,.94+.12*n5,close);
    vec3 v=mix(mix(soil,herb,low/max(low+bare,.001)),tree,wood);v=mix(v,hard,paved);b=mix(b,v,near);bump=(s2*1.4+s3*1.1*close)*wood+(s2*.35+s3*.45*close)*(low+bare)*(1.-paved);}
   // steep ground: weathered rock shows between the plants
   if(steep>0.){float rk=steep*smoothstep(.42,.66,n2*.5+n3*.3+n1*.2)*(1.-paved);b=mix(b,mix(vec3(.30,.25,.20),vec3(.42,.37,.31),n4)*(.6+.7*n3),rk*.75);bump+=(s2+s3*close)*1.6*rk;}
   // THE SHORE
   float shore=1.-smoothstep(18.,46.,d);if(shore>0.&&h<9.){
    vec3 sand=mix(vec3(.80,.73,.58),vec3(.70,.62,.47),n1*.6+n2*.4)*(.90+.12*n3+.09*n4)*mix(1.,.86+.28*n5,close);sand=mix(sand,sand*vec3(.74,.70,.62),smoothstep(.66,.8,nl(p,5.1))*.5*close); // shells and dry weed
    b=mix(b,mix(sand,b*1.05,smoothstep(.25,.6,lu)*.55),sandy);bump=mix(bump,(s1*.22+s2*.16+s3*.14*close),sandy);
    float ledge=smoothstep(.15,.6,rock)*(1.-smoothstep(12.,44.,d+(n2-.5)*26.+(n3-.5)*9.));if(ledge>0.){float pit=n4*.55+n3*.45;vec3 lime=mix(vec3(.23,.21,.18),vec3(.50,.47,.40),smoothstep(.25,.75,pit))*(.75+.5*n5*close+.25*(1.-close));lime=mix(lime,b*.8,.2+.25*smoothstep(.5,.8,n1));lime=mix(lime,vec3(.13,.17,.07)*(.7+.7*n4),smoothstep(.44,.62,n2*.55+n3*.45)*smoothstep(7.,16.,d)*.85);b=mix(b,lime,ledge);bump=mix(bump,s2*1.6+s3*1.8*close,ledge);}
    float hs=max(h,d*mix(.055,.2,rock))+rock*(n4*.55+n3*.45-.3)*min(d,3.)*.35,Hb=min(sea*2.*S.a,3.),sl=mix(.095,.21,rock),far_=smoothstep(900.,2600.,vd);if(Hb>.02&&K.b<.9&&hs<1.35*sl*sqrt(Hb)*surfp.y+.5){vec4 w=swash(p,Hb,sl);
     float wetb=mix(w.y,w.w*.85,far_)+rock*(.25+.3*Hb)*n3,wet=1.-smoothstep(wetb*.85,wetb*1.12+.03,hs+(n4-.5)*.03),film=(1.-smoothstep(w.x-.035,w.x+.004,hs))*(1.-far_),sinceW=w.z;
     b*=mix(vec3(1.),mix(vec3(.55,.49,.445),vec3(.42),rock),wet*.92);
     // the sheet of water: clear, mirrors the sky at a flat angle, carries foam that tears into lace and stays behind when the water sinks into the sand
     vec3 V=normalize(cameraPosition-vw);vec3 rn=normalize(vec3(s2.x*.12,1.,s2.y*.12));vec3 r_=reflect(-V,rn);r_.y=abs(r_.y);float fr_=.02+.98*pow(1.-clamp(dot(rn,V),0.,1.),5.)*.24;vec3 sk=textureLod(farsky,vec2(atan(r_.z,r_.x)*.15915494+.5,sqrt(clamp(r_.y,0.,1.))),1.).rgb;
     float shine=max(film,wet*smoothstep(.75,.2,sinceW)*.6*(1.-rock)*smoothstep(w.y*1.02,w.y*.5,hs));glow_+=sk*fr_*shine*(1.-far_)*mix(1.,.5,rock);b=mix(b,b*vec3(.80,.88,.84),film*.6);
     vec2 dn=n.xz/max(length(n.xz),.02),q=p-dn*(w.x/max(sl,.05))*.8;float nw=lace(q),up=1.-smoothstep(.2,.42,sinceW),e_=(w.x-hs)/max(w.w,.05),br_=mix(.45,1.,smoothstep(.28,.6,nl(p+floor(surfp.x+n1*.9)*71.3,170.)));
     float gap_=mix(1.,smoothstep(.40,.62,tn(p+floor(surfp.x)*17.,43.).g*.6+n3*.4),smoothstep(.2,.6,rock));float front=gap_*film*exp(-e_*e_*22.)*(.35+.65*up),body=film*(.85*exp(-sinceW*3.2)+.16),rest=(1.-film)*exp(-pow((hs-w.y)/(.05*w.w+.012),2.))*.55*smoothstep(.25,.5,sinceW);
     float f=clamp(max(max(front*1.15,body),rest)*smoothstep(.03,.5,Hb)*br_*(1.-far_),0.,1.),foam=smoothstep(1.02-f,1.36-f,nw+.12);
     if(rock>.2){float hit=exp(-sinceW*4.)*smoothstep(.45,.75,tn(p+floor(surfp.x)*31.,37.).r);foam=max(foam,rock*(1.-far_)*smoothstep(1.05-hit,1.4-hit,nw+.1)*(1.-smoothstep(w.w*.6,w.w*1.3+.2,hs)));}
     b=mix(b,mix(vec3(.90,.90,.87),vec3(.62,.60,.57),gloom),min(foam,1.)*.93);bump*=1.-.8*film;landN=normalize(mix(landN,vec3(0.,1.,0.),film*.7));}}
   float cs=0.;if(key.y>.02&&cover>.01)cs=textureLod(csm,(p+key.xz/max(key.y,.12)*(cgeo.x+cgeo.y*.3)-coff-csc.xy)*csc.z+.5,0.).r;
   b*=(1.-.5*cs*(1.-gloom))*mix(1.,nt.z,.85)*(1.-.25*rain);landN=normalize(landN-vec3(bump.x,0.,bump.y)*mix(.35,1.,near));c=b;}
`;
 // ---- shelter: how much of the wave height arrives at each place. The waves are followed downwind over the depth map; where they are higher than about half
 // the depth they break and stay lower; behind land there is calm water that fills in slowly. The water also stands a little higher behind breaking waves (set-up, 12 % of the wave height). Averaged over seven directions. A simple model, not a wave forecast.
 // It is worked out in small portions, a new row of squares each time (yield), and only shown when it is complete.
 const shelter=function*(t,hs,dx,dz){const nx=t.ex,ny=t.ey,D=t.eh,ev=new Uint8Array(nx*ny),sum=new Float32Array(nx*ny);let ws=0;const line=new Float32Array(nx*ny);
  for(const a of[-1.2,-.75,-.38,0,.38,.75,1.2]){const c=Math.cos(a),s=Math.sin(a),ux=dx*c-dz*s,uz=dx*s+dz*c,wt=Math.cos(a)**2;ws+=wt;const hor=Math.abs(ux)>Math.abs(uz),n=hor?nx:ny,m=hor?ny:nx,main=hor?ux:uz,sh=(hor?uz:ux)/Math.abs(main),step=40/Math.abs(main);
   for(let i=0;i<n;i++){const I=main>0?i:n-1-i,P=main>0?I-1:I+1;for(let j=0;j<m;j++){let e=hs;if(i>0){const y=j-sh,j0=Math.floor(y),f=y-j0,g=q=>q<0||q>=m?hs:line[hor?q*nx+P:P*nx+q];e=g(j0)*(1-f)+g(j0+1)*f}const k=hor?j*nx+I:I*nx+j,d=D[k];e=d<=0?0:Math.min(e+(hs-e)*step/9000,.58*(d+.12*hs)+.05);line[k]=e}yield}
   for(let k=0;k<sum.length;k++)sum[k]+=line[k]*wt;yield}
  for(let k=0;k<sum.length;k++)ev[k]=D[k]<=0?0:Math.min(255,Math.round(sum[k]/ws/hs*255));yield;
  // the land squares next to the water take the value of their neighbours, so the shore itself has one
  for(let r=0;r<2;r++){const c=ev.slice();for(let j=1;j<ny-1;j++){for(let i=1;i<nx-1;i++){const k=j*nx+i;if(c[k])continue;let s=0,n=0;for(const q of[1,-1,nx,-nx,nx+1,nx-1,1-nx,-1-nx])if(c[k+q]){s+=c[k+q];n++}if(n)ev[k]=s/n}yield}}
  t.ev.set(ev);t.et.needsUpdate=true;draw(t.sm,t.ep)};
 let job=null;const work=ms=>{const t0=performance.now();while(job&&performance.now()-t0<ms)if(job.next().done)job=null};
 // ---- choosing the pieces to draw
 const fr=new THREE.Frustum(),M=new THREE.Matrix4(),bx=new THREE.Box3();
 const pick=(t,cam)=>{const a=t.geo.attributes.cell.array,p=cam.position,above=p.y>0;let n=0;const top=t.lev.length-1;
  const go=(l,i,j)=>{const L=t.lev[l];if(i>=L.nx||j>=L.ny)return;const k=(j*L.nx+i)*2,lo=L.a[k],hi=L.a[k+1];if(above&&hi<-31)return;const s=L.s,x=t.X+i*s,z=t.Z+j*s;bx.min.set(x,lo,z);bx.max.set(x+s,hi,z+s);if(!fr.intersectsBox(bx))return;
   const dx=Math.max(x-p.x,0,p.x-x-s),dz=Math.max(z-p.z,0,p.z-z-s),dy=Math.max(lo-p.y,0,p.y-Math.max(hi,0));if(l>0&&Math.hypot(dx,dy,dz)<s*RK){go(l-1,i*2,j*2);go(l-1,i*2+1,j*2);go(l-1,i*2,j*2+1);go(l-1,i*2+1,j*2+1);return}
   if(n<NC_){a[n*4]=x;a[n*4+1]=z;a[n*4+2]=s;n++}};
  const L=t.lev[top];for(let j=0;j<L.ny;j++)for(let i=0;i<L.nx;i++)go(top,i,j);t.geo.instanceCount=t.count=n;t.mesh.visible=n>0;const q=t.geo.attributes.cell;q.updateRange.count=n*4;q.needsUpdate=true};
 const dist=(k,x,z)=>{const[a,b,w,h]=LIST[k],dx=Math.max(a-x,0,x-a-w),dz=Math.max(-b-z,0,z+b-h);return Math.hypot(dx,dz)};
 const rects=[0,1,2].map(()=>new THREE.Vector4(1e9,1e9,1e9,1e9)),none=new THREE.Vector4(0,0,0,0),blank=new THREE.DataTexture(new Uint8Array([128,0,0,255]),1,1);blank.needsUpdate=true;U.reeft.value=U.ctex.value=blank;let lastE=-1e9,eh=0,ed=[9,9],et=null,busy=false;
 const S={T,rects,LIST,get near(){return near},get count(){return Object.values(T).reduce((s,t)=>s+(t.on&&t.mesh.visible?t.count:0),0)},
  load(k){return wait[k]||(wait[k]=make(k).then(t=>{lastE=-1e9;return t},e=>{console.error('Island map',e);delete wait[k]}))},
  at(x,z){const t=near;if(!t)return null;const u=(x-t.X)/t.C-.5,v=(z-t.Z)/t.C-.5;if(u<0||v<0||u>=t.W-1||v>=t.H-1)return null;const i=u|0,j=v|0,f=u-i,g=v-j,D=t.D,k=(j*t.W+i)*2,e=k+t.W*2;return(high(D[k])*(1-f)+high(D[k+2])*f)*(1-g)+(high(D[e])*(1-f)+high(D[e+2])*f)*g},
  // metres to the shore, minus on land; and the share of the wave height that arrives
  shore(x,z){const t=near;if(!t)return 1e4;const i=Math.floor((x-t.X)/t.C),j=Math.floor((z-t.Z)/t.C);return i<0||j<0||i>=t.W||j>=t.H?1e4:t.D[(j*t.W+i)*2+1]/16},
  // pale sand 0..1 and reef surf 0..1 of the floor, null outside the measured islands
  floor(x,z){const t=near;if(!t)return null;const i=Math.floor((x-t.X)/20),j=Math.floor((z-t.Z)/20),k=(j*t.fx+i)*2;return i<0||j<0||i>=t.fx||j>=t.fy?null:[t.fl[k]/255,t.fl[k+1]/255]},
  shelter(x,z){const t=near;if(!t)return 1;const i=Math.floor((x-t.X)/40),j=Math.floor((z-t.Z)/40);return i<0||j<0||i>=t.ex||j>=t.ey?1:t.ev[j*t.ex+i]/255},
  update(x,z,cam,now){let b=null,bd=1e9;for(const k in LIST){const d=dist(k,x,z);if(d<62000&&!wait[k]&&!busy){busy=true;S.load(k).finally(()=>busy=false)}if(d<bd&&T[k]){bd=d;b=T[k]}}
   near=b&&bd<30000?b:null;cam.updateMatrixWorld();fr.setFromProjectionMatrix(M.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse));
   let r=0;for(const k in T){const t=T[k],d=dist(k,x,z);if(d<62000){pick(t,cam);if(r<3)rects[r++].set(t.X,t.Z,t.X+t.w,t.Z+t.h)}else t.mesh.visible=false}for(;r<3;r++)rects[r].set(1e9,1e9,1e9,1e9);
   if(near){U.ctex.value=near.hd.texture;U.reeft.value=near.sm.texture;U.cbox.value.copy(near.box);U.cstep.value=near.C;const hs=seaNow(),w=U.sdir.value;if(et!==near){et=near;lastE=-1e9;eh=near.for.hs;ed=near.for.d}
    if(now-lastE>4000&&(Math.abs(hs/eh-1)>.12||w.x*ed[0]+w.y*ed[1]<.985)){lastE=now;eh=hs;ed=[w.x,w.y];near.for={hs,d:ed};job=shelter(near,hs,w.x,w.y)}work(1)}
   else{U.cbox.value.copy(none);U.ctex.value=U.reeft.value=blank}}};
 return S};
