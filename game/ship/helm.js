// THE HELMSMAN. Works only with way on the ship: engines ordered, or still moving. With an ordered course, or with the rudder amidships, he keeps the
// ship on her course over the ground: rudder against the turning moment of wind and drift, and the bow turned a little into wind and current.
// With the engines stopped and no way on he does nothing: the ship drifts. He has only the rudder, so at low speed in strong wind it may not be enough.
(function(root){
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a)),D=Math.PI/180;
root.HELM={create(){let lock=null,drift=0;const H={auto:false,get lock(){return lock},get drift(){return drift},
 // q: speed (ordered, m/s), rud (ordered by hand, degrees), cmd (ordered course over the ground, rad, or null), s (state of physics.js). Returns the rudder order in degrees.
 step(dt,q){const s=q.s,back=s.u<-.3||q.speed<0&&s.u<.3,way=q.speed!==0||Math.abs(s.u)>1.5;H.auto=false;
  if(!way){lock=null;drift=0;return q.cmd===null?q.rud:0}
  // angle between where she points and where she goes over the ground
  const vg=Math.hypot(s.ve,s.vn),fast=Math.abs(s.u)>1.8&&vg>1.2,now=fast?wrap(Math.atan2(s.ve,s.vn)-s.psi+(back?Math.PI:0)):0;
  if(q.cmd===null){if(q.rud!==0){lock=null;drift=now;return q.rud}
   if(lock===null){if(Math.abs(s.r)<.0012){drift=now;lock=s.psi-s.yw+drift}else{H.auto=true;return s.trim/D}}} // let her finish the turn first, then hold what she has
  if(q.cmd!==null)lock=null; // back to hand steering later: hold what she has then, not an old course
  drift+=(Math.max(-.6,Math.min(.6,now))-drift)*Math.min(1,dt/25);H.auto=true;
  const err=wrap((q.cmd===null?lock:q.cmd)-drift-(s.psi-s.yw))/D,kn=Math.max(3,Math.abs(s.u/.5144)),k=back?-1:1;
  return Math.max(-35,Math.min(35,k*(err*1.6-s.r/D*12*Math.min(2,Math.max(.8,18/kn)))+s.trim/D))}};return H}};
if(typeof module!=='undefined')module.exports=root.HELM;
})(typeof window!=='undefined'?window:globalThis);
