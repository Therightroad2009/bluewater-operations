// how high spray flies above the ship's own waterline, and what is thrown up while the bow is out of the water
const fs=require('fs');let s=fs.readFileSync(__dirname+'/h.js','utf8');
s=s.replace(/fin\(\);const a=\[\];for[\s\S]*?a\.sort\(\(x,y\)=>x-y\);/,`R.render=()=>{};const PM=[];scene.traverse(m=>{if(m.geometry&&m.geometry.attributes.ip)PM.push(m)});let mx=0,air=0,airN=0,over=0,N=0,born=0;const seen=new Map();
 for(let i=0;i<3000;i++){__step(1);const Q=phys.pose(),dry=__bow()<-4.2;let fresh=0;PM.forEach((m,k)=>{const p=m.geometry.attributes.ip.array,d=m.geometry.attributes.idt.array;for(let j=0;j<p.length/3;j++){if(d[j*4+1]<=.02)continue;const X=p[j*3]-Q.x,Z=p[j*3+2]-Q.z,f=X*Math.sin(Q.psi)-Z*Math.cos(Q.psi);if(f<5)continue;const y=p[j*3+1]-Q.h-f*Q.pitch;mx=Math.max(mx,y);N++;if(y>14)over++;if(d[j*4+2]<.03)fresh++}});if(dry){air++;airN+=fresh}}
 console.warn('highest above design waterline',mx.toFixed(1),'share above 14 m',(over/N).toFixed(3),'| frames with stem clear',air,'new particles in them',airN);const a=[0,0];`);
module._compile(s,__dirname+'/h.js');
