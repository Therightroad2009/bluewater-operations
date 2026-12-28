// THE SUN IN THE EYES on the bridge. Looking towards the Sun, light scatters in the eye and on the window and lies as a warm, soft veil over the picture (dazzle() in render/look.js).
// It is there only while the Sun really shines on the eye: not behind a window frame, the roof, a sunscreen, a cloud or the horizon. Strongest at a low Sun. EST: strength, by eye.
window.BRIDGEGLARE=function({U,cam,look,bridge,sky}){const V3=THREE.Vector3,o=[0,0,0],f=[0,0,0],d=[0,0,0],v=new V3(),ss=(a,b,x)=>{x=Math.max(0,Math.min(1,(x-a)/(b-a)));return x*x*(3-2*x)};let k=0;
 // share of the Sun that reaches the eye, 0 to 1. Its edge is softer than the disc, as light passes round frames
 const seen=()=>{bridge.eye(cam,o,f);bridge.look.S.b_sun.value.toArray(d);const h=bridge.shades.pane(o,d,.03);if(!h)return 0;let s=ss(-.02,.035,h.edge);
  if(d[1]>.01){const t=(12.97-o[1])/d[1],x=o[0]+d[0]*t,z=o[2]+d[2]*t;s*=1-ss(-.05,.05,Math.min(19.93-x,5.36-Math.abs(z)))} // the edge of the roof stands out over the windows
  const q=bridge.shades.state[h.i].x,low=.283-.621*q;return s*(1-.86*(q>.004?ss(low-.012,low+.012,h.v):0))};
 return(dt,on)=>{const y=U.sun.value.y;let w=0;if(on&&bridge.built&&y>-.012)w=seen()*ss(-.012,.02,y)*(1-.62*ss(.05,.6,y))*(1-.97*sky().shade)*(1-ss(.15,.7,U.gloom.value))*(1-.7*U.mist.value);
  k+=(w-k)*(1-Math.exp(-dt/(w>k?.10:.16)));if(!on)k=0;look.dazzle(v.copy(U.sun.value).transformDirection(cam.matrixWorldInverse),U.keyc.value,k<.002?0:k*.52)}};
