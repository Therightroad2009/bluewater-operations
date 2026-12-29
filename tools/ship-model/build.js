'use strict';
const fs=require('fs'),{Kit}=require('./kernel.js');const[,,model,out]=process.argv;
const K=new Kit(),H=require('./hull.js')(K,model);for(const f of['deck','upper','bridge','arms','guns','fit'])if(fs.existsSync(__dirname+'/'+f+'.js'))require('./'+f+'.js')(K,H,model);
let nt=0,nv=0;const L=[];for(const p of K.parts.values()){if(!p.i.length)continue;nt+=p.i.length/3;nv+=p.e.length;L.push(p)}
if(process.env.STAT)for(const p of L)console.log(p.name.padEnd(22),p.mat.padEnd(13),p.big?'big':'   ',p.fine?'fine':'    ',String(p.i.length/3).padStart(7),String(p.e.length).padStart(7));
for(const p of L)for(const x of p.p)if(!(Math.abs(x)<200))throw Error('bad number in '+p.name+' '+p.mat);
fs.writeFileSync(out,JSON.stringify(L.map(p=>({...p,p:p.p.map(v=>+v.toFixed(4)),n:p.n.map(v=>+v.toFixed(3)),d:p.d.map(v=>+v.toFixed(3))}))));console.log('triangles',nt,'points',nv);
