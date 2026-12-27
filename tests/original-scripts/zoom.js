const fs=require('fs');let s=fs.readFileSync(__dirname+'/h.js','utf8');
s=s.replace(/fin\(\);const a=\[\];for[\s\S]*?a\.sort\(\(x,y\)=>x-y\);/,`const ZR=R.render;R.render=()=>{};const o=[];const t0=__real();CAM.shape(hullRoot);o.push('shape ms '+(__real()-t0).toFixed(0));{const b=new THREE.Box3().setFromObject(ship);o.push('extent '+JSON.stringify(b.getSize(new THREE.Vector3())))}
 const cv=R.domElement,W=innerWidth,H=innerHeight,wheel=(dy,x,y)=>cv.dispatchEvent(new WheelEvent('wheel',{deltaY:dy,clientX:x,clientY:y}));
 const aim=L=>{ship.updateMatrixWorld(true);cam.updateMatrixWorld();const v=hullRoot.localToWorld(new THREE.Vector3(...L)).project(cam);return[(v.x+1)/2*W,(1-v.y)/2*H]};
 CAM.orbit((__A.az-.6)/-.005,(__A.el-.22)/.004);__step(150);let n=0;for(;n<60;n++){const[x,y]=aim(__A.at);const b=CAM.range;wheel(-100,x,y);__step(12);if(__A.stop&&CAM.range<__A.stop)break;if(!__A.stop&&b-CAM.range<.02&&n>10)break}__step(100);
 const L=hullRoot.worldToLocal(cam.position.clone());o.push('notches '+n+' range '+CAM.range.toFixed(2)+' camera to target '+L.distanceTo(new THREE.Vector3(...__A.at)).toFixed(2)+' near '+cam.near.toFixed(2));
 if(__A.spin){let mx=0,p=null,jump=0;const c=new THREE.Vector3();for(let i=0;i<400;i++){CAM.orbit(8,Math.sin(i/20)*6);__step(1);c.copy(cam.position);hullRoot.worldToLocal(c);if(p)jump=Math.max(jump,c.distanceTo(p));p=c.clone();mx=Math.max(mx,CAM.range)}o.push('orbit: farthest '+mx.toFixed(1)+' largest step/frame '+jump.toFixed(2))}
 if(__A.back){for(let i=0;i<40;i++){wheel(100,W/2,H/2);__step(5)}__step(100);o.push('zoomed out range '+CAM.range.toFixed(0)+' target-ship '+Math.hypot(CAM.target.x-x,CAM.target.z-z).toFixed(2))}
 console.warn(o.join(' | '));R.render=rr;__step(24);const a=[0,0];`);module._compile(s,__dirname+'/h.js');
