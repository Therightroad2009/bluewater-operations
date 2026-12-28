// First step for the bridge interior: builds the room (room.js) and takes the plating around it from the ship (ship.json of tools/ship-model/build.js), which keeps the daylight out.
// node build.js ship.json workdir
'use strict';
const fs=require('fs'),{Kit}=require('../ship-model/kernel.js'),TONES=require('./tones.js').LIST,[,,ship,dir]=process.argv,K=new Kit(),M=require('./room.js')(K);
const F=(f,T,a)=>fs.writeFileSync(dir+'/'+f,Buffer.from(T.from(a).buffer)),P=[],N=[],D=[],C=[],I=[],kind=[],group=[],names=['room'];let b=0;
// prints: places on one sheet, 4096 wide, the tallest first
{const W=4096,L=M.prints.slice().sort((a,b)=>b.h-a.h);// each print goes to the lowest free place, looked for along the tops of those already there
 const top=new Int32Array(W).fill(2);for(const q of L){let bx=0,by=1e9;for(let x=2;x+q.w+4<=W;x+=2){let m=0;for(let k=x;k<x+q.w+4;k+=2)m=Math.max(m,top[k]);if(m<by){by=m;bx=x}}q.x=bx;q.y=by;top.fill(by+q.h+4,bx,bx+q.w+4)}const H=Math.ceil((Math.max(...top)+2)/128)*128;M.sheet=[W,H];
 for(const q of M.prints)q.uv.forEach(([u,v],i)=>{const k=(q.at+i)*2;q.part.d[k]=(q.x+u*q.w)/W*32;q.part.d[k+1]=(q.y+(1-v)*q.h)/H*32})}
// kinds: 0 coarse, with a place in the light map; 1 small; 2 moving part; 3 plating of the ship
for(const p of K.parts.values()){if(!p.i.length)continue;let g=0;if(p.name!=='room'){g=names.indexOf(p.name);if(g<0)g=names.push(p.name)-1}const n=p.e.length;for(let i=0;i<p.p.length;i++){if(!isFinite(p.p[i]+p.n[i]))throw Error('bad number in '+p.name);P.push(p.p[i]);N.push(p.n[i])}for(const v of p.d)D.push(v);for(const v of p.c)C.push(v||0);
 for(let i=0;i<p.i.length;i+=3){const t=[p.i[i],p.i[i+1],p.i[i+2]],q=t.map(k=>p.p.slice(k*3,k*3+3)),e=[0,1,2].map(c=>q[1][c]-q[0][c]),f=[0,1,2].map(c=>q[2][c]-q[0][c]);if(Math.hypot(e[1]*f[2]-e[2]*f[1],e[2]*f[0]-e[0]*f[2],e[0]*f[1]-e[1]*f[0])<2e-10)continue;I.push(t[0]+b,t[1]+b,t[2]+b);kind.push(g?2:p.fine?1:0);group.push(g)}b+=n}
const own=[kind.length,b];
for(const p of JSON.parse(fs.readFileSync(ship))){if(/^(interior|window|window_in|decal|flag)/.test(p.mat)||p.fine)continue;for(let i=0;i<p.i.length;i+=3){const q=[0,1,2].map(k=>p.p.slice(p.i[i+k]*3,p.i[i+k]*3+3)),lo=[0,1,2].map(c=>Math.min(q[0][c],q[1][c],q[2][c])),hi=[0,1,2].map(c=>Math.max(q[0][c],q[1][c],q[2][c]));if(hi[0]<4||lo[0]>34||hi[1]<9.5||lo[1]>16)continue;
  for(let k=0;k<3;k++){P.push(...q[k]);N.push(0,1,0);D.push(0,0);C.push(0);I.push(b++)}kind.push(3);group.push(0)}}
F('P.bin',Float32Array,P);F('N.bin',Float32Array,N);F('D.bin',Float32Array,D);F('C.bin',Int32Array,C);F('I.bin',Int32Array,I);F('kind.bin',Int32Array,kind);F('group.bin',Int32Array,group);
// what gives light: windows, lamps and displays, as flat pieces [place, half axes X and Y, channel 0, 1, 2]
const E=[];for(const[x,z,r]of M.lamps)E.push(x,12.984,z,r*.8,0,0,0,0,r*.8,1);for(const s of M.screens){const h=[s.X.map(v=>v*s.w/2),s.Y.map(v=>v*s.h/2)],n=[s.X[1]*s.Y[2]-s.X[2]*s.Y[1],s.X[2]*s.Y[0]-s.X[0]*s.Y[2],s.X[0]*s.Y[1]-s.X[1]*s.Y[0]];E.push(...s.o.map((v,i)=>v+n[i]*.012),...h[0],...h[1],2)}
// the windows, where daylight comes in: middle, half axes; the same panes as in the game
{const w={};new Function('window','THREE',fs.readFileSync(__dirname+'/../../game/ship/panes.js','utf8'))(w,{Vector3:class{}});for(const q of w.PANES.L)if(q.p[1]>12)E.push(...q.p,...q.X.map(v=>v*(q.w+.012)),...q.Y.map(v=>v*(q.h+.012)),0)}
F('light.bin',Float32Array,E);F('tone.bin',Float32Array,TONES.flatMap(t=>t[1]));
const r=v=>+v.toFixed(4);fs.writeFileSync(dir+'/meta.json',JSON.stringify({own,names,sheet:M.sheet,prints:M.prints.map(q=>[q.id,q.x,q.y,q.w,q.h]),screens:M.screens.map(s=>({...s,o:s.o.map(r),X:s.X.map(r),Y:s.Y.map(r)})),nodes:M.nodes.map(n=>({id:n.id,o:n.o.map(r),a:n.a.map(r)})),walk:M.walk,lamps:M.lamps,tones:TONES.map(t=>t.slice(1))}));
console.log('room: triangles',own[0],'points',own[1],'coarse',kind.filter(k=>k==0).length,'small',kind.filter(k=>k==1).length,'moving',kind.filter(k=>k==2).length,'around',kind.filter(k=>k==3).length,'sheet',M.sheet.join('x'));
