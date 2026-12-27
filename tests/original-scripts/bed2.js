// bakes the height map of the forward deck used by deckwater.js: node bed2.js  -> /tmp/bed.txt (string) and a table to look at
global.window=global;require('../g/model.js');const {B}=require('../g/bowspray.js');const fs=require('fs');
const X0=16,Z0=-7,NX=76,NZ=28,D=.5,K=5,d=D/K,nx=NX*K,nz=NZ*K;const mk=()=>new Float32Array(nx*nz).fill(-9),top=mk(),bw=mk();
for(const[n,m,p]of MODEL.parts){if(/bollards|bulwark_frames|fairlead|anchors|jackstaff|antenn|radar|mast|railing|flag|stays/.test(n))continue;const b=Buffer.from(p,'base64'),v=new Int16Array(b.buffer.slice(b.byteOffset,b.byteOffset+b.length));const isB=/breakwater/.test(n);
 for(let i=0;i<v.length;i+=9){const q=Array.from(v.slice(i,i+9),a=>a/200);
  // sample every triangle densely, so upright plates are found as well
  const e=Math.max(Math.hypot(q[3]-q[0],q[5]-q[2],q[4]-q[1]),Math.hypot(q[6]-q[0],q[8]-q[2],q[7]-q[1]),Math.hypot(q[6]-q[3],q[8]-q[5],q[7]-q[4]));if(Math.max(q[0],q[3],q[6])<X0||Math.min(q[0],q[3],q[6])>X0+NX*D)continue;const s=Math.min(900,Math.ceil(e/.05)+1);
  for(let a=0;a<=s;a++)for(let c=0;c<=s-a;c++){const u=a/s,w=c/s,X=q[0]+(q[3]-q[0])*u+(q[6]-q[0])*w,Y=q[1]+(q[4]-q[1])*u+(q[7]-q[1])*w,Z=q[2]+(q[5]-q[2])*u+(q[8]-q[2])*w;const I=Math.floor((X-X0)/d),J=Math.floor((Z-Z0)/d);if(I<0||J<0||I>=nx||J>=nz)continue;const k=J*nx+I;if(Y>top[k])top[k]=Y;if(isB&&Y>bw[k])bw[k]=Y}}}
const out=[];for(let j=0;j<NZ;j++)for(let i=0;i<NX;i++){const X=X0+(i+.5)*D,Z=Math.abs(Z0+(j+.5)*D),hb=B(X,5.6);let y=-9;
 if(Z<hb-.02){const a=[],w=[];for(let c=0;c<K;c++)for(let e=0;e<K;e++){const k=(j*K+c)*nx+i*K+e,zz=Math.abs(Z0+(j*K+c+.5)*d);if(zz<hb-.22&&top[k]>-8)a.push(top[k]);if(bw[k]>5.6)w.push(bw[k])}
  a.sort((p,q)=>p-q);y=a.length?a[a.length*.5|0]:5.2;if(w.length>=2&&X>37)y=Math.max(y,Math.max(...w))}
 out.push(y)}
// the foot of the bulwark: cells half filled by its plating get the height of the deck beside them
for(let r=0;r<2;r++){const o=out.slice();for(let j=0;j<NZ;j++)for(let i=26;i<72;i++){const y=o[j*NX+i];if(y<5.3||y>6.35)continue;const jj=j<NZ/2?j-1:j+1,e2=j<NZ/2?j-2:j+2;if(o[jj*NX+i]>-8&&o[e2*NX+i]>-8)continue;const k=(j<NZ/2?j+1:j-1)*NX+i,k2=(j<NZ/2?j+2:j-2)*NX+i;out[j*NX+i]=Math.min(y,Math.max(5.18,Math.min(o[k]>-8?o[k]:9,o[k2]>-8?o[k2]:9)))}}
// both halves alike where the model is alike
let s='';for(let j=0;j<NZ;j++){let r=(Z0+(j+.5)*D).toFixed(2).padStart(6)+' ';for(let i=0;i<NX;i++){const y=out[j*NX+i];r+=y<-8?'   .':(y*10).toFixed(0).padStart(4)}console.log(r)}
// two characters of base 64 per cell: 0 = outside, else height 4.5 m + n * 5 mm
const A='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';for(const y of out){const n=y<-8?0:Math.max(1,Math.min(4095,Math.round((y-4.5)/.005)));s+=A[n>>6]+A[n&63]}fs.writeFileSync('/tmp/bed.txt',s);console.log(s.length);
