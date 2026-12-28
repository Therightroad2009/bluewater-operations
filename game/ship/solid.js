// THE SHIP AS A SOLID BODY FOR THE FREE CAMERA: a ball of R metres that slides along the real plating and never passes through it.
// The camera is moved in the ship's own axes, in steps shorter than the ball, so neither a fast camera nor a ship that runs over it at 30x can end up inside.
// Triangles of the ship's mesh lie in boxes of one metre; only the few beside the ball are looked at. Nothing here touches the physics of the ship.
window.SHIPSOLID=(()=>{const R=.45,STEP=.25,LO=[-60,-8,-10],NX=122,NY=48,NZ=20,n=[NX,NY,NZ],p=[0,0,0],c=[0,0,0],best=[0,0,0];let P=null,I=null,start=null,list=null,wait=null;
 const make=()=>{const N=NX*NY*NZ,T=I.length/3,count=new Uint32Array(N+1),lo=[0,0,0],hi=[0,0,0];
  // boxes a triangle really passes: those its plane cuts within its limits
  const each=f=>{for(let t=0;t<T;t++){const a=I[t*3]*3,b=I[t*3+1]*3,d=I[t*3+2]*3;let on=true;if(a===b||b===d)continue;for(let k=0;k<3;k++){lo[k]=Math.max(0,Math.floor(Math.min(P[a+k],P[b+k],P[d+k])-LO[k]));hi[k]=Math.min(n[k]-1,Math.floor(Math.max(P[a+k],P[b+k],P[d+k])-LO[k]));if(hi[k]<lo[k])on=false}if(!on)continue;
    const ux=P[b]-P[a],uy=P[b+1]-P[a+1],uz=P[b+2]-P[a+2],vx=P[d]-P[a],vy=P[d+1]-P[a+1],vz=P[d+2]-P[a+2],nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx,w=(Math.abs(nx)+Math.abs(ny)+Math.abs(nz))*.5001,one=hi[0]===lo[0]&&hi[1]===lo[1]&&hi[2]===lo[2];
    for(let x=lo[0];x<=hi[0];x++)for(let y=lo[1];y<=hi[1];y++)for(let z=lo[2];z<=hi[2];z++)if(one||Math.abs((LO[0]+x+.5-P[a])*nx+(LO[1]+y+.5-P[a+1])*ny+(LO[2]+z+.5-P[a+2])*nz)<=w)f((x*NY+y)*NZ+z,t)}};
  each(k=>{count[k+1]++});for(let i=0;i<N;i++)count[i+1]+=count[i];list=new Uint32Array(count[N]);const at=count.slice();each((k,t)=>{list[at[k]++]=t});start=count};
 // nearest point of triangle t to p, into c; returns the square of the distance
 const near=t=>{const a=I[t*3]*3,b=I[t*3+1]*3,d=I[t*3+2]*3,ax=P[a],ay=P[a+1],az=P[a+2],ux=P[b]-ax,uy=P[b+1]-ay,uz=P[b+2]-az,vx=P[d]-ax,vy=P[d+1]-ay,vz=P[d+2]-az,wx=p[0]-ax,wy=p[1]-ay,wz=p[2]-az,
   d1=ux*wx+uy*wy+uz*wz,d2=vx*wx+vy*wy+vz*wz,uu=ux*ux+uy*uy+uz*uz,uv=ux*vx+uy*vy+uz*vz,vv=vx*vx+vy*vy+vz*vz,d3=d1-uu,d4=d2-uv,d5=d1-uv,d6=d2-vv,vc=d1*d4-d3*d2,vb=d5*d2-d1*d6,va=d3*d6-d5*d4;let s,q;
  if(d1<=0&&d2<=0)s=q=0;else if(d3>=0&&d4<=d3){s=1;q=0}else if(vc<=0&&d1>=0&&d3<=0){s=d1/(d1-d3);q=0}else if(d6>=0&&d5<=d6){s=0;q=1}else if(vb<=0&&d2>=0&&d6<=0){s=0;q=d2/(d2-d6)}else if(va<=0&&d4-d3>=0&&d5-d6>=0){q=(d4-d3)/(d4-d3+d5-d6);s=1-q}else{const m=1/(va+vb+vc);s=vb*m;q=vc*m}
  c[0]=ax+ux*s+vx*q;c[1]=ay+uy*s+vy*q;c[2]=az+uz*s+vz*q;return(p[0]-c[0])**2+(p[1]-c[1])**2+(p[2]-c[2])**2};
 const gap=()=>{let m=R*R,hit=false;const a=[],b=[];for(let k=0;k<3;k++){a[k]=Math.max(0,Math.floor(p[k]-R-LO[k]));b[k]=Math.min(n[k]-1,Math.floor(p[k]+R-LO[k]))}
  for(let x=a[0];x<=b[0];x++)for(let y=a[1];y<=b[1];y++)for(let z=a[2];z<=b[2];z++){const k=(x*NY+y)*NZ+z;for(let i=start[k];i<start[k+1];i++){const d=near(list[i]);if(d<m){m=d;hit=true;best[0]=c[0];best[1]=c[1];best[2]=c[2]}}}return hit?Math.sqrt(m):-1};
 const S={R,get ready(){return!!start},
  // points and triangles of the ship, in her own axes; sorted into boxes as soon as the page has a moment
  mesh(a,b){P=a;I=b;wait=()=>{if(!start)make()};(window.requestIdleCallback||setTimeout)(wait,{timeout:4000})},
  // from a to b (both [x, y, z] in the ship's axes); b becomes the place that can be reached. Returns true if the ship was in the way
  move(a,b){if(!P)return false;if(!start)wait();
   // only the part of the way beside the ship counts
   let t0=0,t1=1;for(let k=0;k<3;k++){const l=LO[k]-R,h=LO[k]+n[k]+R,d=b[k]-a[k];if(Math.abs(d)<1e-9){if(a[k]<l||a[k]>h)return false}else{const u=(l-a[k])/d,v=(h-a[k])/d;t0=Math.max(t0,Math.min(u,v));t1=Math.min(t1,Math.max(u,v))}}if(t0>=t1)return false;
   const d=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],l=Math.hypot(...d)*(t1-t0),m=Math.max(1,Math.min(900,Math.ceil(l/STEP))),old=[0,0,0];let met=false;for(let k=0;k<3;k++)p[k]=a[k]+d[k]*t0;
   for(let i=0;i<m;i++){for(let k=0;k<3;k++){old[k]=p[k];p[k]+=d[k]*(t1-t0)/m}let g=-1;for(let j=0;j<8;j++){g=gap();if(g<0)break;met=true;const e=(R+.001-g)/Math.max(g,1e-5);for(let k=0;k<3;k++)p[k]+=(p[k]-best[k])*e}
    if(g>=0&&g<R*.6)for(let k=0;k<3;k++)p[k]=old[k]} // wedged between two parts: stay
   if(met)for(let k=0;k<3;k++)b[k]=p[k];return met}};
 return S})();
