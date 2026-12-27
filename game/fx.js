// Visual extras: sky reflections for the ship, flag. No physics.
window.FX=function(o){const{R,scene,cam,ship,hullRoot,U,height}=o,cl=v=>Math.max(0,Math.min(1,v));
 // sky reflected in the ship
 const rt=new THREE.WebGLCubeRenderTarget(128,{type:THREE.HalfFloatType,generateMipmaps:true,minFilter:THREE.LinearMipmapLinearFilter}),cube=new THREE.CubeCamera(1,20000,rt);
 const dome=new THREE.Mesh(new THREE.SphereGeometry(9000,32,16),new THREE.ShaderMaterial({uniforms:U,side:THREE.BackSide,depthWrite:false,vertexShader:'varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:'uniform sampler2D envt;uniform float day;varying vec3 v;void main(){vec3 d=normalize(v);vec3 c=textureLod(envt,vec2(atan(d.z,d.x)*.15915494+.5,sqrt(max(d.y,0.))),0.).rgb;gl_FragColor=vec4(mix(c,vec3(.02,.09,.15)*(.05+.95*day),smoothstep(-.02,-.2,d.y)),1.);}'}));
 dome.layers.set(2);dome.frustumCulled=false;scene.add(dome);cube.children.forEach(c=>c.layers.set(2));
 o.surf.env(rt.texture);
 const all=Array.isArray(hullRoot.children)?hullRoot.children.slice():[];
 all.forEach(m=>m.geometry.computeBoundingBox());
 const radar=[];hullRoot.children.filter(m=>m.name=='sea_giraffe_4a').forEach(m=>radar.push(m));
 if(radar.length){const lo=[1e9,1e9],hi=[-1e9,-1e9];radar.forEach(m=>{m.geometry.computeBoundingBox();const b=m.geometry.boundingBox;lo[0]=Math.min(lo[0],b.min.x);lo[1]=Math.min(lo[1],b.min.z);hi[0]=Math.max(hi[0],b.max.x);hi[1]=Math.max(hi[1],b.max.z)});
  const cx=(lo[0]+hi[0])/2,cz=(lo[1]+hi[1])/2;radar.forEach(m=>{m.geometry.translate(-cx,0,-cz);m.position.set(cx,0,cz)})}
 const flags=all.filter(m=>m.name=='flag'),pivot=new THREE.Group();
 if(flags.length){const b=new THREE.Box3();flags.forEach(m=>b.union(m.geometry.boundingBox));const hx=b.max.x,hz=(b.min.z+b.max.z)/2,w=b.max.x-b.min.x||1,amp={value:.3};
  pivot.position.set(hx,0,hz);hullRoot.add(pivot);pivot.userData.amp=amp;
  const fr={value:.6},top=b.max.y,fh=b.max.y-b.min.y||1;pivot.userData.lift=fr;
  // cloth: waves run from the staff to the free edge and grow on the way; in light wind the flag sags. Light follows the folds.
  const cloth=`float fs=clamp(-position.x/${w.toFixed(3)},0.,1.),fd=(${top.toFixed(3)}-position.y)/${fh.toFixed(3)},p1=fs*8.2+fd*1.1-ph,p2=fs*15.1-fd*2.3-ph*1.63;float gz=fa*fs,wz=(sin(p1)*.72+sin(p2)*.26)*gz;`;
  flags.forEach(m=>{m.geometry.translate(-hx,0,-hz);m.material.side=THREE.DoubleSide;m.material.onBeforeCompile=s=>{Object.assign(s.uniforms,{ph:pivot.userData.ph={value:0},fa:amp,fl:fr});pivot.userData.phs=[...(pivot.userData.phs||[]),s.uniforms.ph];s.vertexShader='uniform float ph,fa,fl;\n'+s.vertexShader.replace('#include <beginnormal_vertex>',`${cloth}
   float dzx=-((cos(p1)*.72*8.2+cos(p2)*.26*15.1)*gz+(sin(p1)*.72+sin(p2)*.26)*fa)/${w.toFixed(3)},dzy=-(cos(p1)*.72*1.1-cos(p2)*.26*2.3)*gz/${fh.toFixed(3)};vec3 objectNormal=normalize(vec3(-dzx,-dzy,1.))*(normal.z<0.?-1.:1.);`).replace('#include <begin_vertex>',`#include <begin_vertex>
   transformed.z+=wz;float sag=(1.-fl)*fs;transformed.x*=1.-.62*(1.-fl);transformed.y-=sag*fs*${(w*.85).toFixed(3)};transformed.x+=abs(wz)*.12*fs;`)};pivot.add(m)})}
 const groups=new Map(),first=new THREE.MeshBasicMaterial({colorWrite:false,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:1,polygonOffsetUnits:2});all.filter(m=>m.name!='flag'&&m.name!='sea_giraffe_4a').forEach(m=>{const k=m.name=='whip_antennas'?'whips':m.material;(groups.get(k)||groups.set(k,[]).get(k)).push(m)});
 groups.forEach((list,k)=>{const mat=list[0].material;const join=(k,T)=>{const a=new T(list.reduce((n,m)=>n+m.geometry.attributes[k].array.length,0));let i=0;list.forEach(m=>{a.set(m.geometry.attributes[k].array,i);i+=m.geometry.attributes[k].array.length});return a},g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.BufferAttribute(join('position',Float32Array),3));// the hull has finer directions than the rest: widen everything to 16 bits
  const nl=join('normal',Float32Array);let ni=0;const n16=new Int16Array(nl.length);list.forEach(m=>{const a=m.geometry.attributes.normal.array,k=a instanceof Int16Array?1:258;for(let q=0;q<a.length;q++)n16[ni++]=Math.max(-32767,a[q]*k)});
  g.setAttribute('normal',new THREE.BufferAttribute(n16,3,true));g.setAttribute('at',new THREE.BufferAttribute(join('at',Uint16Array),2,true));g.setAttribute('det',new THREE.BufferAttribute(join('det',Float32Array),2));g.setAttribute('pk',new THREE.BufferAttribute(join('pk',Uint8Array),4,true));
  const m=new THREE.Mesh(g,mat);m.receiveShadow=true;m.castShadow=k!='whips'&&mat.transparent!==true;/* rods thinner than a shadow pixel only leave broken dots */m.layers.enable(1);m.matrixAutoUpdate=false;hullRoot.add(m);list.forEach(x=>hullRoot.remove(x));
  // depth first: surfaces hidden behind others are then never painted. Pushed back a hair so both passes always agree.
  if(mat.isMeshStandardMaterial&&mat.transparent!==true){const d=new THREE.Mesh(g,first);d.renderOrder=-2;d.layers.enable(1);d.raycast=()=>{};d.name='depth';d.matrixAutoUpdate=false;hullRoot.add(d)}});
 let env=9;
 function post(dt,under,air){if(air&&pivot.userData.amp){const d=pivot.userData,k=Math.min(1,dt*2.5),lift=cl((air.kn-3)/15);pivot.rotation.y+=Math.atan2(Math.sin(air.a-pivot.rotation.y),Math.cos(air.a-pivot.rotation.y))*k;d.lift.value+=(lift*lift*(3-2*lift)-d.lift.value)*k;d.amp.value+=(Math.min(.42,.07+air.kn*.011)-d.amp.value)*k;(d.phs||[]).forEach(p=>p.value+=dt*(2.2+air.kn*.42))}
  if((env+=dt)>2){env=0;cube.position.copy(ship.position);cube.position.y+=15;dome.position.copy(cube.position);dome.updateMatrixWorld();cube.update(R,scene)}
}
 return{post}};
