// WHAT IS UNDER THE MOUSE in the picture of the sea: the ship or an island. Asked only when the mouse has come to rest, never in every picture.
window.SEEN=function(o){const{cam,hullRoot,at,bed,visible}=o,from=new THREE.Vector3(),dir=new THREE.Vector3(),a=new THREE.Vector3(),b=new THREE.Vector3(),M=new THREE.Matrix4();let ribs=null,isles=null;
 // the ship as 36 slices, each as high and wide as the model really is there
 const slices=()=>{const m=hullRoot.children.find(q=>q.name==='depth');if(!m)return null;const p=m.geometry.attributes.position,x0=-56,w=112/36,L=Array.from({length:36},(_,i)=>[x0+i*w,99,99,x0+(i+1)*w,-99,-99]);
  for(let i=0;i<p.count;i+=3){const s=L[Math.floor((p.getX(i)-x0)/w)];if(!s)continue;const y=p.getY(i),z=p.getZ(i);if(y<s[1])s[1]=y;if(y>s[4])s[4]=y;if(z<s[2])s[2]=z;if(z>s[5])s[5]=z}return L.filter(s=>s[4]>-90)};
 const hits=(s,q,d)=>{let t0=0,t1=1e9;for(let i=0;i<3;i++){const u=1/d[i],m=(s[i]-q[i])*u,n=(s[i+3]-q[i])*u;t0=Math.max(t0,Math.min(m,n));t1=Math.min(t1,Math.max(m,n))}return t0<=t1?t0:-1};
 const inside=(p,x,n)=>{let q=false;for(let i=0,j=p.length-2;i<p.length;j=i,i+=2)if((p[i+1]>n)!==(p[j+1]>n)&&x<(p[j]-p[i])*(n-p[i+1])/(p[j+1]-p[i+1])+p[i])q=!q;return q};
 return(nx,ny)=>{cam.updateMatrixWorld();from.setFromMatrixPosition(cam.matrixWorld);dir.set(nx,ny,.5).unproject(cam).sub(from).normalize();if(from.y<0)return null;
  ribs=ribs||slices();if(ribs){M.copy(hullRoot.matrixWorld).invert();a.copy(from).applyMatrix4(M);b.copy(from).add(dir).applyMatrix4(M).sub(a);const q=[a.x,a.y,a.z],d=[b.x,b.y,b.z].map(v=>Math.abs(v)<1e-9?1e-9:v);if(ribs.some(s=>hits(s,q,d)>=0))return{kind:'ship'}}
  // islands: along the line of sight, the first point below the ground
  isles=isles||Object.entries(window.COASTS||{}).map(([key,L])=>{const r=[1e9,1e9,-1e9,-1e9];for(const p of L)for(let i=0;i<p.length;i+=2){r[0]=Math.min(r[0],p[i]);r[1]=Math.min(r[1],p[i+1]);r[2]=Math.max(r[2],p[i]);r[3]=Math.max(r[3],p[i+1])}return{key,L,r}});
  let best=null;const far=visible()*1000;for(const k of isles){const q=[from.x,-from.z],d=[dir.x,-dir.z];let t0=0,t1=far;for(let i=0;i<2;i++){const u=1/(d[i]||1e-9),m=(k.r[i]-q[i])*u,n=(k.r[i+2]-q[i])*u;t0=Math.max(t0,Math.min(m,n));t1=Math.min(t1,Math.max(m,n))}if(t0>=t1)continue;
   for(let i=0;i<=240;i++){const t=t0+(t1-t0)*i/240,x=from.x+dir.x*t,y=from.y+dir.y*t,z=from.z+dir.z*t;if(y>200)continue;const g=bed(x,z);if((g!==null&&g>.2?y<=g+4:y<=1)&&k.L.some(p=>inside(p,x,-z))){if(!best||t<best.t)best={t,key:k.key,x,z};break}if(y<-1)break}}
  if(!best)return null;const s=at(),q=o.inverse(s,best);return{kind:'land',key:best.key,...q}}};
