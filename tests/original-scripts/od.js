// how many layers of spray are painted: sum of all billboard areas inside the picture / picture area
const fs=require('fs');let s=fs.readFileSync(__dirname+'/h.js','utf8');
s=s.replace("R.render=rr;__step(3);fin();","R.render=()=>{};").replace(/const a=\[\];for[\s\S]*?a\.sort\(\(x,y\)=>x-y\);/,`let m;scene.traverse(q=>{if(q.geometry&&q.geometry.attributes.pa)m=q});const P=m.geometry.attributes.pa.array,V=m.geometry.attributes.va.array,C=m.geometry.attributes.ca.array,D=m.geometry.attributes.da.array,U=m.material.uniforms,res=[];
 for(let i=0;i<150;i++){__step(1);cam.updateMatrixWorld();const VM=cam.matrixWorldInverse.copy(cam.matrixWorld).invert().elements,PM=cam.projectionMatrix.elements,now=U.now.value,W=1920,H=949;let sum=[0,0,0],n=0;
  for(let j=0;j<P.length/4;j++){const a=now-P[j*4+3],L=V[j*4+3],t=a/L;if(t<=0||t>=1)continue;const k=C[j*4+3],kk=k<.5?.32:k<1.5?.5:1.5,g=k<1.5?9.81:1.6,e=Math.exp(-kk*a),vt=g/kk,h=(1-e)/kk,wx=U.wnd.value.x,wz=U.wnd.value.y;
   const x=P[j*4]+U.off.value.x-D[j*4+2]+wx*a+(V[j*4]-wx)*h,y=P[j*4+1]+(V[j*4+1]+vt)*h-vt*a,z=P[j*4+2]+U.off.value.y-D[j*4+3]+wz*a+(V[j*4+2]-wz)*h;
   const X=VM[0]*x+VM[4]*y+VM[8]*z+VM[12],Y=VM[1]*x+VM[5]*y+VM[9]*z+VM[13],Z=-(VM[2]*x+VM[6]*y+VM[10]*z+VM[14]);if(Z<.5)continue;n++;
   const sv=Math.hypot(V[j*4]*e,(V[j*4+1]+vt)*e-vt,V[j*4+2]*e),s=C[j*4]*(k<.5?.55+1.25*Math.sqrt(t):k<1.5?.8+.5*t:.6+1.6*t),q=s*(1+(k<1.5?Math.min(sv*.075,.95):0)),fr_=v=>v-Math.floor(v),sm=(a,b,v)=>{v=Math.max(0,Math.min(1,(v-a)/(b-a)));return v*v*(3-2*v)},cut=sm(.05,.2,q/Z)*(k<.5?.4:k<1.5?.6:.68);if(cut>=.01&&fr_(C[j*4+2]*53.7)>1-cut+.02)continue;const px=PM[0]/Z*W/2,py=PM[5]/Z*H/2,cx=X*px+W/2,cy=H/2-Y*py,rx=s*px/2,ry=q*py/2;
   const w=Math.min(W,cx+rx)-Math.max(0,cx-rx),hh=Math.min(H,cy+ry)-Math.max(0,cy-ry);if(w>0&&hh>0)sum[k<.5?0:k<1.5?1:2]+=w*hh}res.push([(sum[0]+sum[1]+sum[2])/W/H,n,...sum.map(v=>+(v/W/H).toFixed(2))])}
 res.sort((a,b)=>b[0]-a[0]);console.warn('layers over the whole picture: worst',JSON.stringify(res[0]),'median',JSON.stringify(res[75]));const a=[0,0];`);
module._compile(s,__dirname+'/h.js');
