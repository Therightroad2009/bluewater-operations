// Hull lines of the ship, taken from the first model (rows of points along the hull) and smoothed with a least-squares spline.
// The first model was stored to the nearest half centimetre; the spline removes that roughness and keeps every point within about a centimetre.
'use strict';
const fs=require('fs');
function rows(model){const w={};new Function('window',fs.readFileSync(model,'utf8'))(w);const P={};for(const[n,m,p]of w.MODEL.parts)if(n=='hull'){const b=Buffer.from(p,'base64');P[m]=new Int16Array(b.buffer.slice(b.byteOffset,b.byteOffset+b.length))}
 const uniq=a=>{const S=new Map();for(let i=0;i<a.length;i+=3)if(a[i+2]>=0)S.set(a[i]+','+a[i+1]+','+a[i+2],[a[i]/200,a[i+1]/200,a[i+2]/200]);return[...S.values()]};
 const g=uniq(P.hull_grey),b=uniq(P.hull_black),R={};
 R.wl=g.filter(v=>v[1]<.01);
 const mid=g.filter(v=>v[1]>.3&&(v[1]<4.9||v[0]>33.5&&v[1]<6.2));
 // knuckle and the two rows between it and the waterline: told apart by the height, a third and two thirds of the knuckle's
 const by=(lo,hi)=>mid.filter(v=>v[1]>=lo(v[0])&&v[1]<hi(v[0]));
 const ky=x=>x<11?2.47:x<20?2.47+(x-11)*.055:x<33?2.96+(x-20)*.143:x<38?4.8+(x-33)*.12:x<43?5.4+(x-38)*.086:x<48?5.83+(x-43)*.04:6.03+(x-48)*.02;// rough height of the knuckle
 R.a=by(()=>.5,x=>x<11?1.2:x<30?1.2+(x-11)*.045:2.5);R.b=by(x=>x<11?1.2:x<30?1.2+(x-11)*.045:2.5,x=>ky(x)*.85);R.kn=by(x=>ky(x)*.85,()=>9);
 R.top=(()=>{const L=g.filter(v=>v[1]>4.9&&!(v[0]>33.5&&v[1]<6.2)),M=new Map();for(const v of L){const k=v[0].toFixed(3),o=M.get(k);if(!o||v[2]>o[2]+.02||(Math.abs(v[2]-o[2])<=.02&&v[1]>o[1]))M.set(k,v)}return[...M.values()]})();
 const lev=[0,.93,.83,.67,.398],keel=b.filter(v=>v[2]<.001),kd=x=>{let q=keel[0];for(const v of keel)if(Math.abs(v[0]-x)<Math.abs(q[0]-x))q=v;return-q[1]};
 R.keel=keel;const F=['','r1','r2','r3','r4'];for(let k=1;k<5;k++)R[F[k]]=[];for(const v of b){if(v[1]>-.001||v[2]<.001&&v[0]<42.5)continue;const f=-v[1]/(v[0]>40?3.92:kd(v[0]));let q=1;for(let k=1;k<5;k++)if(Math.abs(lev[k]-f)<Math.abs(lev[q]-f))q=k;if(Math.abs(lev[q]-f)<.045)R[F[q]].push(v)}
 for(const k in R)R[k].sort((a,b)=>a[0]-b[0]);return R}
// cubic spline with free knots, least squares, solved with a banded normal matrix; ends are held
function fit(X,Y,knots,lam=1e-6){const n=knots.length,p=3,U=[knots[0],knots[0],knots[0],...knots,knots[n-1],knots[n-1],knots[n-1]],m=n+2;
 const basis=x=>{x=Math.min(Math.max(x,knots[0]),knots[n-1]);let k=p;while(k<m-1&&x>=U[k+1])k++;const N=[1,0,0,0],L=[],R=[];for(let j=1;j<=p;j++){L[j]=x-U[k+1-j];R[j]=U[k+j]-x;let s=0;for(let r=0;r<j;r++){const t=N[r]/(R[r+1]+L[j-r]);N[r]=s+R[r+1]*t;s=L[j-r]*t}N[j]=s}return[k-p,N]};
 const A=[...Array(m)].map(()=>new Float64Array(m)),B=new Float64Array(m);X.forEach((x,i)=>{const[k,N]=basis(x),w=i==0||i==X.length-1?400:1;for(let a=0;a<4;a++){B[k+a]+=w*N[a]*Y[i];for(let b=0;b<4;b++)A[k+a][k+b]+=w*N[a]*N[b]}});
 for(let i=0;i+2<m;i++){const c=[1,-2,1];for(let a=0;a<3;a++)for(let b=0;b<3;b++)A[i+a][i+b]+=lam*c[a]*c[b]}for(let i=0;i<m;i++)A[i][i]+=1e-10;
 for(let i=0;i<m;i++)for(let j=i+1;j<Math.min(m,i+5);j++){const f=A[j][i]/A[i][i];if(!f)continue;for(let k=i;k<Math.min(m,i+5);k++)A[j][k]-=f*A[i][k];B[j]-=f*B[i]}
 const C=new Float64Array(m);for(let i=m-1;i>=0;i--){let s=B[i];for(let k=i+1;k<Math.min(m,i+5);k++)s-=A[i][k]*C[k];C[i]=s/A[i][i]}
 return x=>{const[k,N]=basis(x);return N[0]*C[k]+N[1]*C[k+1]+N[2]*C[k+2]+N[3]*C[k+3]}}
module.exports={rows,fit};
if(require.main==module){const R=rows(process.argv[2]);for(const k in R)console.log(k,R[k].length,R[k][0].map(x=>x.toFixed(2)).join('/'),R[k][R[k].length-1].map(x=>x.toFixed(2)).join('/'))
 for(const k of['r1','r2','r3','r4','wl','a','b','kn']){const L=R[k],X=L.map(v=>v[0]),K=[];const x0=X[0],x1=X[X.length-1];for(let i=0;i<=26;i++)K.push(x0+(x1-x0)*i/26);const fz=fit(X,L.map(v=>v[2]),K,1e-4),fy=fit(X,L.map(v=>v[1]),K,1e-4);let e=0,at=0,ey=0;L.forEach(v=>{const d=Math.abs(fz(v[0])-v[2]);if(d>e)e=d,at=v[0];ey=Math.max(ey,Math.abs(fy(v[0])-v[1]))});console.log(k,'worst z',e.toFixed(3),'at',at.toFixed(1),'y',ey.toFixed(3))}}
