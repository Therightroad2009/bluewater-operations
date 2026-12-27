'use strict';
const fs=require('fs'),{Kit}=require('./kernel.js');const[,,model,out]=process.argv;
const K=new Kit(),H=require('./hull.js')(K,model);for(const f of['deck','upper','bridge','arms','fit'])if(fs.existsSync(__dirname+'/'+f+'.js'))require('./'+f+'.js')(K,H,model);
// floor, walls and ceiling of the wheelhouse carry their daylight at their points: cut them into pieces of at most half a metre
for(const p of K.parts.values())if(p.mat=='interior'&&!p.fine){const T=[];for(let i=0;i<p.i.length;i+=3)T.push([p.i[i],p.i[i+1],p.i[i+2]]);const mid=new Map(),at=(a,b)=>{const k=a<b?a+'_'+b:b+'_'+a;if(mid.has(k))return mid.get(k);for(const[A,n]of[[p.p,3],[p.n,3],[p.d,2],[p.e,1]])for(let c=0;c<n;c++)A.push((A[a*n+c]+A[b*n+c])/2);p.c.push(p.c[a]);p.r.push(0);mid.set(k,p.e.length-1);return p.e.length-1},L=(a,b)=>Math.hypot(p.p[a*3]-p.p[b*3],p.p[a*3+1]-p.p[b*3+1],p.p[a*3+2]-p.p[b*3+2]),out=[];
 while(T.length){const t=T.pop(),l=[L(t[0],t[1]),L(t[1],t[2]),L(t[2],t[0])],m=l.indexOf(Math.max(...l));if(l[m]<.5||p.c[t[0]]>3){out.push(...t);continue}const a=t[m],b=t[(m+1)%3],c=t[(m+2)%3],q=at(a,b);T.push([a,q,c],[q,b,c])}p.i=out}
let nt=0,nv=0;const L=[];for(const p of K.parts.values()){if(!p.i.length)continue;nt+=p.i.length/3;nv+=p.e.length;L.push(p)}
if(process.env.STAT)for(const p of L)console.log(p.name.padEnd(22),p.mat.padEnd(13),p.big?'big':'   ',p.fine?'fine':'    ',String(p.i.length/3).padStart(7),String(p.e.length).padStart(7));
for(const p of L)for(const x of p.p)if(!(Math.abs(x)<200))throw Error('bad number in '+p.name+' '+p.mat);
fs.writeFileSync(out,JSON.stringify(L.map(p=>({...p,p:p.p.map(v=>+v.toFixed(4)),n:p.n.map(v=>+v.toFixed(3)),d:p.d.map(v=>+v.toFixed(3))}))));console.log('triangles',nt,'points',nv);
