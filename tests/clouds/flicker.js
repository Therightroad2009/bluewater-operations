// restlessness of the sky from picture to picture, camera still and turning: node flick.js <game> <out> <kind:hour:shape:bearing> ...
const {launch,serve,open}=require('../page.js');
(async()=>{const[g,out,...vs]=process.argv.slice(2),W=512,H=288,b=await launch(),s=await serve(g),p=await open(b,s.url,{w:W,h:H});p.setDefaultTimeout(110000);
 for(const n of vs){const q=n.split(':');const r=await p.evaluate(([v,W,H])=>{__seed(777);E.cloudT=52000;E.cloudX=3000;E.cloudZ=9000;let az=+v[3]*Math.PI/180;const scale=+v[4]||1;setting(v[0],3,+v[1],8,1);E.shape=v[2]||undefined;let pan=0;FREE.update=()=>{az+=pan;FREE.goto(x+90,14,z-90,az,.4)};cam.fov=60;cam.updateProjectionMatrix();
    const gl=R.getContext(),grab=()=>{const a=new Uint8Array(W*(H>>1)*4);R.setRenderTarget(null);gl.readPixels(0,H>>1,W,H>>1,gl.RGBA,gl.UNSIGNED_BYTE,a);return a};
    __step(1);E.shape=v[2]||undefined;__step(12);const second=(N)=>{const f=[];for(let i=0;i<N;i++){__step(1);f.push(grab())}let sum=0,c=0,mx=0,big=0;for(let k=1;k<N-1;k++)for(let i=0;i<f[0].length;i+=4){const d=Math.abs(2*f[k][i+1]-f[k-1][i+1]-f[k+1][i+1])/2;sum+=d;c++;if(d>12)big++}return[(sum/c).toFixed(3),(big/c*100).toFixed(3)+'%']};
    const still=second(6);pan=.007;__step(6);const a=grab();pan=0;__step(10);const y=grab();let d=0,bg=0,c=0;for(let i=0;i<a.length;i+=4){const e=Math.abs(a[i+1]-y[i+1]);d+=e;c++;if(e>20)bg++}return{still,turning:[(d/c).toFixed(2),(bg/c*100).toFixed(2)+"%"]}},[q,W,H]);
  console.log(n,JSON.stringify(r))}
 await b.close();s.close()})().catch(e=>{console.log(String(e).slice(0,400));process.exit(1)})
