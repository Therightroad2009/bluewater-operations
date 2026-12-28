// Visual extras: sky reflections for the ship, flag. No physics.
window.FX=function(o){const{R,scene,cam,ship,hullRoot,U,height}=o,cl=v=>Math.max(0,Math.min(1,v));
 // sky reflected in the ship
 const rt=new THREE.WebGLCubeRenderTarget(128,{type:THREE.HalfFloatType,generateMipmaps:true,minFilter:THREE.LinearMipmapLinearFilter}),cube=new THREE.CubeCamera(1,20000,rt);
 const dome=new THREE.Mesh(new THREE.SphereGeometry(9000,32,16),new THREE.ShaderMaterial({uniforms:U,side:THREE.BackSide,depthWrite:false,vertexShader:'varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:'uniform sampler2D envt;uniform float day;varying vec3 v;void main(){vec3 d=normalize(v);vec3 c=textureLod(envt,vec2(atan(d.z,d.x)*.15915494+.5,sqrt(max(d.y,0.))),0.).rgb;gl_FragColor=vec4(mix(c,vec3(.02,.09,.15)*(.05+.95*day),smoothstep(-.02,-.2,d.y)),1.);}'}));
 dome.layers.set(2);dome.frustumCulled=false;scene.add(dome);cube.children.forEach(c=>c.layers.set(2));
 o.surf.env(rt.texture);
 const pivot=new THREE.Group();
 o.pes.loaded.then(flags=>{if(!flags.length)return;const b=new THREE.Box3();flags.forEach(m=>{m.geometry.computeBoundingBox();b.union(m.geometry.boundingBox)});const hx=b.max.x,hz=(b.min.z+b.max.z)/2,w=b.max.x-b.min.x||1,amp={value:.3};
  pivot.position.set(hx,0,hz);hullRoot.add(pivot);pivot.userData.amp=amp;
  const fr={value:.6},top=b.max.y,fh=b.max.y-b.min.y||1;pivot.userData.lift=fr;
  // cloth: waves run from the staff to the free edge and grow on the way; in light wind the flag sags. Light follows the folds.
  const cloth=`float fs=clamp(-position.x/${w.toFixed(3)},0.,1.),fd=(${top.toFixed(3)}-position.y)/${fh.toFixed(3)},p1=fs*8.2+fd*1.1-ph,p2=fs*15.1-fd*2.3-ph*1.63;float gz=fa*fs,wz=(sin(p1)*.72+sin(p2)*.26)*gz;`;
  flags.forEach(m=>{m.geometry.translate(-hx,0,-hz);m.material.side=THREE.DoubleSide;m.material.onBeforeCompile=s=>{Object.assign(s.uniforms,{ph:pivot.userData.ph={value:0},fa:amp,fl:fr});pivot.userData.phs=[...(pivot.userData.phs||[]),s.uniforms.ph];s.vertexShader='uniform float ph,fa,fl;\n'+s.vertexShader.replace('#include <beginnormal_vertex>',`${cloth}
   float dzx=-((cos(p1)*.72*8.2+cos(p2)*.26*15.1)*gz+(sin(p1)*.72+sin(p2)*.26)*fa)/${w.toFixed(3)},dzy=-(cos(p1)*.72*1.1-cos(p2)*.26*2.3)*gz/${fh.toFixed(3)};vec3 objectNormal=normalize(vec3(-dzx,-dzy,1.))*(normal.z<0.?-1.:1.);`).replace('#include <begin_vertex>',`#include <begin_vertex>
   transformed.z+=wz;float sag=(1.-fl)*fs;transformed.x*=1.-.62*(1.-fl);transformed.y-=sag*fs*${(w*.85).toFixed(3)};transformed.x+=abs(wz)*.12*fs;`)};pivot.add(m)})});
 let env=9;
 // dt: real time, for the reflection of the sky; wdt: 0 in a pause, for the flag
 function post(dt,wdt,under,air){if(air&&pivot.userData.amp){const d=pivot.userData,k=Math.min(1,wdt*2.5),lift=cl((air.kn-3)/15);pivot.rotation.y+=Math.atan2(Math.sin(air.a-pivot.rotation.y),Math.cos(air.a-pivot.rotation.y))*k;d.lift.value+=(lift*lift*(3-2*lift)-d.lift.value)*k;d.amp.value+=(Math.min(.42,.07+air.kn*.011)-d.amp.value)*k;(d.phs||[]).forEach(p=>p.value+=wdt*(2.2+air.kn*.42))}
  if((env+=dt)>2){env=0;cube.position.copy(ship.position);cube.position.y+=15;dome.position.copy(cube.position);dome.updateMatrixWorld();cube.update(R,scene)}
}
 return{post}};
