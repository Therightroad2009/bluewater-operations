// SUNLIGHT ON THE SEA, blended over time. The Sun's glitter changes faster than any screen can show, so drawn directly it is a flicker of single points.
// The sea shader (ocean.js) therefore writes the glitter into a picture of its own. Here every point of it is found again in the frame before, and the new light is
// mixed into the old: temporal anti-aliasing (TAA), but for the sunlight on the water only. Ship, waves, foam and sky are not touched and stay fully sharp.
(function(root){
const TAU=.055;                 // seconds over which the light is averaged; real time, so it is the same at every frame rate and time multiplier
const TNEAR=.018;              // the same for water within a few dozen metres
root.GLINT=function(R,U,buf_,quad){
 const gl=R.getContext(),P=R.properties,HF={type:THREE.HalfFloatType,format:THREE.RGFormat,depthBuffer:false,minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter};
 // full: this frame (r light, g share of the pixel that is sea). a, b: the average, old and new
 const full=new THREE.WebGLRenderTarget(2,2,HF);let a=new THREE.WebGLRenderTarget(2,2,HF),b=new THREE.WebGLRenderTarget(2,2,HF),rb=null,key='',drawn=false,ok=true,n=0,last=0;
 const M=new THREE.Matrix4(),vp=new THREE.Matrix4(),old=new THREE.Matrix4(),op=new THREE.Vector3(),mv=new THREE.Matrix4(),Z=new Float32Array(4),C=[gl.COLOR_ATTACHMENT0,gl.COLOR_ATTACHMENT1],N1=[gl.NONE,gl.COLOR_ATTACHMENT1],C0=[gl.COLOR_ATTACHMENT0];
 const u={now:{value:full.texture},hist:{value:null},dep:{value:null},uvs:{value:new THREE.Vector2(1,1)},tx:{value:new THREE.Vector2()},htx:{value:new THREE.Vector2()},M:{value:M},k:{value:1},kn:{value:1},nf:{value:new THREE.Vector2(1,1e4)}};
 const pass=quad(u,`uniform sampler2D now,hist,dep;uniform vec2 uvs,tx,htx;uniform mat4 M;uniform float k,kn;uniform vec2 nf;varying vec2 v;
 vec2 S(vec2 o){vec2 c=textureLod(now,clamp(v*uvs+o*tx,tx*.5,uvs-tx*.5),0.).rg;uvec2 b=floatBitsToUint(c)&0x7f800000u;return any(equal(b,uvec2(0x7f800000u)))?vec2(0.):clamp(c,0.,12.);}
 void main(){
  // Close to the camera a wave facet covers many pixels: there is nothing to calm down, so the light keeps its sharp edges. c_: 1 close by, 0 from 70 m on
  float z=textureLod(dep,min(v*uvs,uvs-tx),0.).r,c_=1.-smoothstep(12.,70.,nf.x*nf.y/(nf.y-z*(nf.y-nf.x)));
  // this frame, softened over 3 x 3 pixels. A single very bright point counts less than an area of light.
  vec3 s=vec3(0.);for(int i=0;i<9;i++){vec2 o=vec2(float(i-i/3*3)-1.,float(i/3)-1.);vec2 c=S(o*mix(.8,.3,c_));float w=(i==4?4.:o.x*o.y==0.?2.:1.)/(1.+.12*c.r);s+=vec3(c,1.)*w;}
  vec2 c=s.xy/s.z;
  // the same place on the water in the frame before
  vec4 q=M*vec4(v*2.-1.,z*2.-1.,1.);vec2 h=q.xy/q.w*.5+.5;
  float m=mix(k,kn,c_);if(q.w<=0.||any(lessThan(h,vec2(0.)))||any(greaterThan(h,vec2(1.))))m=1.;
  vec2 o=textureLod(hist,clamp(h,htx*.5,1.-htx*.5),0.).rg;
  gl_FragColor=vec4(mix(o,c,m),0.,1.);}`);
 const S={on:{value:1},tex:{value:a.texture},full:{value:full.texture},tint:{value:new THREE.Vector3()},
  // around the drawing of the sea: a second colour buffer is opened for it alone
  attach(sea){
   sea.onBeforeRender=()=>{const buf=buf_();if(!ok||R.getRenderTarget()!==buf)return;const fb=P.get(buf).__webglMultisampledFramebuffer;if(!fb){S.on.value=0;return}
    const k=buf.texture.uuid+'|'+buf.width+'x'+buf.height;R.state.bindFramebuffer(gl.FRAMEBUFFER,fb);
    if(k!==key){key=k;n=0;if(rb)gl.deleteRenderbuffer(rb);rb=gl.createRenderbuffer();gl.bindRenderbuffer(gl.RENDERBUFFER,rb);gl.renderbufferStorageMultisample(gl.RENDERBUFFER,Math.min(R.capabilities.maxSamples,buf.samples),gl.RG16F,buf.width,buf.height);gl.bindRenderbuffer(gl.RENDERBUFFER,null);
     gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT1,gl.RENDERBUFFER,rb);
     if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE){gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT1,gl.RENDERBUFFER,null);ok=false;S.on.value=0;return}} // a card that cannot do it gets the light drawn directly, as before
    S.on.value=1;gl.drawBuffers(N1);gl.clearBufferfv(gl.COLOR,1,Z);gl.drawBuffers(C);drawn=true};
   sea.onAfterRender=()=>{if(drawn&&ok)gl.drawBuffers(C0)}},
  resolve(cam,w,h,uvs,dep,tint){const buf=buf_();S.tint.value.copy(tint);if(!drawn){n=0;S.tint.value.set(0,0,0);return}drawn=false;
   if(full.width!==buf.width||full.height!==buf.height)full.setSize(buf.width,buf.height);
   const W=w,H=h;if(a.width!==W||a.height!==H){a.setSize(W,H);b.setSize(W,H);n=0}
   R.setRenderTarget(full);const st=R.state;st.bindFramebuffer(gl.READ_FRAMEBUFFER,P.get(buf).__webglMultisampledFramebuffer);st.bindFramebuffer(gl.DRAW_FRAMEBUFFER,P.get(full).__webglFramebuffer);
   gl.readBuffer(gl.COLOR_ATTACHMENT1);gl.blitFramebuffer(0,0,buf.width,buf.height,0,0,buf.width,buf.height,gl.COLOR_BUFFER_BIT,gl.NEAREST);gl.readBuffer(gl.COLOR_ATTACHMENT0);
   st.bindFramebuffer(gl.READ_FRAMEBUFFER,null);st.bindFramebuffer(gl.DRAW_FRAMEBUFFER,null);
   // from the screen of this frame to the screen of the last one. Worked out relative to the camera, so large distances lose nothing.
   mv.copy(cam.matrixWorldInverse).setPosition(0,0,0);vp.multiplyMatrices(cam.projectionMatrix,mv);const p=cam.position;
   M.copy(vp).invert();if(n)M.premultiply(mv.makeTranslation(p.x-op.x,p.y-op.y,p.z-op.z)).premultiply(old);old.copy(vp);
   const jump=p.distanceTo(op)>60;op.copy(p);if(jump)n=0;
   const t=performance.now(),d=Math.min(.1,Math.max(.001,(t-last)/1e3));last=t;u.k.value=n?Math.max(1/(n+1),1-Math.exp(-d/TAU)):1;u.kn.value=n?Math.max(u.k.value,1-Math.exp(-d/TNEAR)):1;u.nf.value.set(cam.near,cam.far);n++;
   u.hist.value=a.texture;u.dep.value=dep;u.uvs.value.copy(uvs);u.tx.value.set(1/full.width,1/full.height);u.htx.value.set(1/W,1/H);R.setRenderTarget(b);pass();
   const x=a;a=b;b=x;S.tex.value=a.texture}};
 return S};
})(window);
