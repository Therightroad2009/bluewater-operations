// THE SUN IN THE EYES on the bridge. Looking towards the Sun, light scatters in the eye and on the window and lies as a warm, soft veil over the picture (dazzle() in render/look.js).
// It is there only while the Sun really shines on the eye: not behind a window frame, the roof, a sunscreen, a cloud or the horizon. Strongest at a low Sun.
// It hinders: the veil covers the sea near the Sun and the instruments below the window, and the eye closes itself down, so the rest of the room falls dark (sd.w above 0 in look.js).
// THE GLITTER OF THE SEA blinds too: with a low Sun behind the roof edge the bright path on the water still shines into the eye, about half as strong. The stronger of the two leads (toSea).
// A lowered sunscreen takes 86 % of it away at once; the eye then opens again within a second or two. EST: strengths and times, by eye.
window.BRIDGEGLARE=function({U,cam,look,bridge,sky}){const V3=THREE.Vector3,o=[0,0,0],f=[0,0,0],d=[0,0,0],v=new V3(),ss=(a,b,x)=>{x=Math.max(0,Math.min(1,(x-a)/(b-a)));return x*x*(3-2*x)};let k=0,e=0,toSea=0;
 // share of the Sun that reaches the eye, 0 to 1. Its edge is softer than the disc, as light passes round frames
 const seen=sea=>{bridge.eye(cam,o,f);if(sea)v.set(U.sun.value.x,-Math.max(.035,U.sun.value.y*.8),U.sun.value.z).normalize().transformDirection(bridge.look.S.b_to.value).toArray(d);else bridge.look.S.b_sun.value.toArray(d);const h=bridge.shades.pane(o,d,.03);if(!h)return 0;let s=ss(-.02,.035,h.edge);
  if(d[1]>.01){const t=(12.97-o[1])/d[1],x=o[0]+d[0]*t,z=o[2]+d[2]*t;s*=1-ss(-.05,.05,Math.min(19.93-x,5.36-Math.abs(z)))} // the edge of the roof stands out over the windows
  const q=bridge.shades.state[h.i].x,low=.283-.621*q;return s*(1-.86*(q>.004?ss(low-.012,low+.012,h.v):0))};
 return(dt,on)=>{const y=U.sun.value.y;let w=0;if(on&&bridge.built&&y>-.012){const s=ss(-.012,.02,y)*(1-.62*ss(.05,.6,y))*(1-.97*sky().shade)*(1-ss(.15,.7,U.gloom.value))*(1-.7*U.mist.value);if(s>0){const a=seen(0)*s,b=seen(1)*s*.52*(1-ss(.35,.8,y));w=Math.max(a,b);toSea+=((b>a?1:0)-toSea)*(1-Math.exp(-dt/.12))}}
  k+=(w-k)*(1-Math.exp(-dt/(w>k?.10:.16)));if(!on)k=e=0;look.dazzle(v.copy(U.sun.value).setY(U.sun.value.y+(-Math.max(.035,U.sun.value.y*.8)-U.sun.value.y)*toSea).normalize().transformDirection(cam.matrixWorldInverse),U.keyc.value,k<.002?0:k*1.15);
  // how far the eye has closed: at once a little, fully after a moment, and only when the Sun is in the field of view; look.js gets it as the darkening of all that is not the Sun
  const f=ss(.25,.85,-v.z)*k;e+=(f-e)*(1-Math.exp(-dt/(f>e?.35:.9)));look.squint(e<.003?0:e*.42)}};
