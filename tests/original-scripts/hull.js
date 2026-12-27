// real half breadth of the bow from the mesh: rows x, columns y
global.window=global;require('../g/model.js');const T=[];for(const[n,m,p]of MODEL.parts){if(n!='hull')continue;const b=Buffer.from(p,'base64'),v=new Int16Array(b.buffer.slice(b.byteOffset,b.byteOffset+b.length));for(let i=0;i<v.length;i+=9)T.push(Array.from(v.slice(i,i+9),q=>q/200))}
const hit=(x,y)=>{let best=0;for(const t of T){const[ax,ay,az,bx,by,bz,cx,cy,cz]=t,D=(bx-ax)*(cy-ay)-(cx-ax)*(by-ay);if(Math.abs(D)<1e-9)continue;const u=((x-ax)*(cy-ay)-(cx-ax)*(y-ay))/D,v=((bx-ax)*(y-ay)-(x-ax)*(by-ay))/D;if(u<-1e-6||v<-1e-6||u+v>1+1e-6)continue;best=Math.max(best,az+u*(bz-az)+v*(cz-az))}return best};
const X=[];for(let x=-10;x<=54;x+=2)X.push(x);const Y=[];for(let y=-4;y<=12;y++)Y.push(y);
console.log('y      '+Y.map(y=>String(y).padStart(5)).join(''));const tab=[];for(const x of X){const r=Y.map(y=>hit(x+.013,y+.013));tab.push(r.map(v=>Math.round(v*20)));console.log(String(x).padStart(4)+'  '+r.map(v=>v.toFixed(1).padStart(5)).join(''))}
require('fs').writeFileSync('/tmp/hull.json',JSON.stringify(tab));
