// time per picture and per pass, old against new: node cost.js <game> <scenes> [w]
const {launch,serve,open}=require('../page.js');
const V={clear:['clear',11,'',120],partly:['scattered',10.5,'',60],broken:['broken',15,'',250],overcast:['overcast',12,'',60],tower:['scattered',14,'cb',90],storm:['storm',14,'',60],sunset:['broken',18.05,'',245]};
(async()=>{const[g,list,w=640]=process.argv.slice(2),W=+w,b=await launch(),s=await serve(g),p=await open(b,s.url,{w:W,h:Math.round(W*9/16)});p.setDefaultTimeout(110000);
 for(const n of list.split(",")){await p.evaluate(v=>{__seed(777);E.cloudT=52000;E.cloudX=3000;E.cloudZ=9000;setting(v[0],3,v[1],8,1);E.shape=v[2]||undefined;FREE.update=()=>FREE.goto(x+90,14,z-90,v[3]*Math.PI/180,.17);
   const gl=R.getContext(),px=new Uint8Array(4),fin=()=>gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px);__step(1);E.shape=v[2]||undefined;__step(1);fin();
},V[n]);
  const go=()=>p.evaluate(()=>{__step(4);const gl=R.getContext(),px=new Uint8Array(4);R.setRenderTarget(null);gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px)});const t0=process.hrtime.bigint();const r={all:Number(process.hrtime.bigint()-t0)/4e6};
  const names=['Clouds in view'],ps=[];
  for(const nm of names){const f=k=>p.evaluate(([nm,k])=>{const s=PASSES.find(s=>s.name===nm);if(!s)return 0;const u=s.children[0].material.uniforms,[w,h]=nm==='Clouds in view'?[160,90]:nm[0]==='S'?[128,64]:[128,128];if(u.full){u.full.value.set(w,h);u.cell.value.set(1,0,0)}const t=window['T_'+w+h]||(window['T_'+w+h]=new THREE.WebGLRenderTarget(w,h,{type:THREE.HalfFloatType}));R.setRenderTarget(t);for(let i=0;i<k;i++)R.render(s,cam);const px=new Uint16Array(4);R.readRenderTargetPixels(t,0,0,1,1,px);R.setRenderTarget(null);return 1},[nm,k]);await f(2);const t=process.hrtime.bigint();const y=await f(8);ps.push(y?(Number(process.hrtime.bigint()-t)/8e6).toFixed(0):'-')}
  console.log(n.padEnd(9),r.all.toFixed(0),'ms | view,env,shadow,map,upper:',ps.join(' '))}
 await b.close();s.close()})().catch(e=>{console.log(String(e).slice(0,400));process.exit(1)})
