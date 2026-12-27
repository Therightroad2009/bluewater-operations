// cloud views: v(hour, weather, extra, yaw offset from sun, pitch, height)
const T=(h,d='2026-12-23')=>`$('date').value='${d}';$('time').value=${h};$('date').dispatchEvent(new Event('change'));$('time').dispatchEvent(new Event('input'));`;
const V=(h,wx,yaw,pitch,H=14,x='',fov=0)=>new Function(T(h)+`window.__pre=60;E.auto=false;E.go('${wx}',0);phys.s.u=6;order=3;${x};FREE.toggle();const Y=()=>Math.atan2(U.sun.value.x,-U.sun.value.z);FREE.update=()=>{${fov?`cam.fov=${fov};cam.updateProjectionMatrix();`:''}FREE.goto(x+110,${H},z+170,Y()+(${yaw}),${pitch})}`);
module.exports={
 K1:V(10,'clear',2.4,.2),K2:V(10,'scattered',2.4,.2),K3:V(14.5,'broken',1.9,.2),K4:V(11,'overcast',2.2,.18),K5:V(6.35,'scattered',.35,.16),K6:V(17.35,'broken',-.35,.16),
 K7:V(11,'drizzle',2.2,.16),K8:V(11,'downpour',2.2,.12),K9:V(14,'storm',1.2,.16),K10:V(9,'scattered',1.5,.05),
 K11:V(10,'few',2.4,.2),K12:V(13,'shower',1.4,.16),K13:V(11,'rain',2.2,.14),K14:V(16.5,'scattered',.4,.22),K15:V(10,'scattered',2.2,-.12,2600),K16:V(16.8,'broken',.3,-.08,3200),K17:V(10.5,'scattered',2.2,-.5,1500),K18:V(21,'scattered',2.4,.25)};
