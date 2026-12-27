// top-down height map of the PES model: highest surface, and lowest upward-facing deck surface, on a grid. node hmap.js
global.window=global;require('../g/model.js');
const x0=8,x1=56,z1=8,D=.5,NX=(x1-x0)/D|0,NZ=2*z1/D|0,top=new Float32Array(NX*NZ).fill(-9),deck=new Float32Array(NX*NZ).fill(-9),who=Array(NX*NZ).fill('');
const P={};for(const[n,m,p]of MODEL.parts){const b=Buffer.from(p,'base64'),v=new Int16Array(b.buffer.slice(b.byteOffset,b.byteOffset+b.length));P[n+'|'+m]=v;let mnx=1e9,mxx=-1e9,mny=1e9,mxy=-1e9,mz=0;for(let i=0;i<v.length;i+=3){mnx=Math.min(mnx,v[i]);mxx=Math.max(mxx,v[i]);mny=Math.min(mny,v[i+1]);mxy=Math.max(mxy,v[i+1]);mz=Math.max(mz,Math.abs(v[i+2]))}
 if(mxx/200>14)console.log((n+'|'+m).padEnd(34),'x',(mnx/200).toFixed(1),(mxx/200).toFixed(1),'y',(mny/200).toFixed(2),(mxy/200).toFixed(2),'|z|',(mz/200).toFixed(1),'tri',v.length/9);
 for(let i=0;i<v.length;i+=9){const q=Array.from(v.slice(i,i+9),a=>a/200),a=[q[0],q[2]],b_=[q[3],q[5]],c=[q[6],q[8]],den=(b_[1]-c[1])*(a[0]-c[0])+(c[0]-b_[0])*(a[1]-c[1]);if(Math.abs(den)<1e-6)continue;
  const lx=Math.min(a[0],b_[0],c[0]),hx=Math.max(a[0],b_[0],c[0]),lz=Math.min(a[1],b_[1],c[1]),hz=Math.max(a[1],b_[1],c[1]);
  for(let I=Math.max(0,Math.ceil((lx-x0)/D-.5));I<NX&&x0+(I+.5)*D<=hx;I++)for(let J=Math.max(0,Math.ceil((lz+z1)/D-.5));J<NZ&&-z1+(J+.5)*D<=hz;J++){const X=x0+(I+.5)*D,Z=-z1+(J+.5)*D,u=((b_[1]-c[1])*(X-c[0])+(c[0]-b_[0])*(Z-c[1]))/den,w=((c[1]-a[1])*(X-c[0])+(a[0]-c[0])*(Z-c[1]))/den;if(u<0||w<0||u+w>1)continue;const y=u*q[1]+w*q[4]+(1-u-w)*q[7],k=J*NX+I;if(y>top[k])top[k]=y;if(m=='deck_grey'&&y>deck[k]){deck[k]=y;who[k]=n}}}}
const show=(A)=>{for(let J=0;J<NZ;J++){let s=(-z1+(J+.5)*D).toFixed(2).padStart(6)+' ';for(let I=0;I<NX;I++){const y=A[J*NX+I];s+=y<-8?'   .':(y*10).toFixed(0).padStart(4)}console.log(s)}};
console.log('columns x from',x0,'step',D);console.log('TOP dm');show(top);console.log('DECK dm');show(deck);
