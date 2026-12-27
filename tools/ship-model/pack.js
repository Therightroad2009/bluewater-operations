// Writes the game's model.js from the folder made by assemble.py and bake.cpp: node pack.js workdir model.js
// All parts share one list of points and one list of triangles, sorted so that every drawing step is one or two unbroken stretches:
// solid things per material, then those that are drawn in a special way, then the small fittings per material.
'use strict';
const fs=require('fs'),zlib=require('zlib');const[,,dir,out]=process.argv,rd=(f,T)=>{const b=fs.readFileSync(dir+'/'+f);return new T(b.buffer.slice(b.byteOffset,b.byteOffset+b.length))},names=fs.readFileSync(dir+'/names.txt','utf8').trim().split('\n'),mats=fs.readFileSync(dir+'/mats.txt','utf8').trim().split('\n');
const P=rd('P.bin',Float32Array),N=rd('N.bin',Float32Array),D=rd('D.bin',Float32Array),UV=rd('uv.bin',Float32Array),C=rd('C.bin',Int32Array),I=rd('I.bin',Int32Array),tn=rd('tn.bin',Int32Array),tm=rd('tm.bin',Int32Array),tk=rd('tk.bin',Int32Array),TH=rd('thin.bin',Float32Array),vb=rd('vb.bin',Uint8Array),nt=tn.length;
const special=t=>/^(window|window_in|decal|marking|flag)/.test(mats[tm[t]])||names[tn[t]]=='whip_antennas'&&tk[t]!=2,layer=t=>special(t)?1:tk[t]==2?2:0;
const key=t=>{const m=mats[tm[t]]=='window_in'?'window':mats[tm[t]];return[layer(t),names[tn[t]]=='whip_antennas'&&layer(t)==1?'~':'',m,tk[t]==0?0:1,names[tn[t]]].join('|')},keys=Array.from({length:nt},(_,t)=>key(t)),order=[...keys.keys()].sort((a,b)=>keys[a]<keys[b]?-1:keys[a]>keys[b]?1:a-b);
// segments: [layer, material, name, on the large map?, points, triangles]
const seg=[],map=new Int32Array(P.length/3),lists={r:[],p:[],n:[],d:[],a:[],b:[],c:[],i:[]};let np=0,last='',S=null,cur=null;const pv=[0,0,0],pn=[0,0],pd=[0,0],pa=[0,0];let pi=0;
const zz=(L,v)=>{v=v<0?-2*v-1:2*v;while(v>127){L.push(v&127|128);v=Math.floor(v/128)}L.push(v)},oct=(x,y,z)=>{const s=Math.abs(x)+Math.abs(y)+Math.abs(z)||1;let u=x/s,v=y/s;if(z<0){const a=(1-Math.abs(v))*(u<0?-1:1),b=(1-Math.abs(u))*(v<0?-1:1);u=a;v=b}return[Math.round(u*2047),Math.round(v*2047)]};
for(const t of order){const k=keys[t];if(k!==last){last=k;const q=k.split('|');S=[+q[0],q[2],q[4],tk[t]==0&&!special(t)||tk[t]==0&&q[2]=='marking'?1:0,0,0];seg.push(S);cur=new Map()}
 for(let e=0;e<3;e++){const j=I[t*3+e];let id=cur.get(j);if(id===undefined){id=np++;cur.set(j,id);S[4]++;
   for(let c=0;c<3;c++){const v=Math.round(P[j*3+c]*2000);zz(lists.p,v-pv[c]);pv[c]=v}const o=oct(N[j*3],N[j*3+1],N[j*3+2]);for(let c=0;c<2;c++){zz(lists.n,o[c]-pn[c]);pn[c]=o[c];const v=Math.round(D[j*2+c]*500);zz(lists.d,v-pd[c]);pd[c]=v}
   if(S[3])for(let c=0;c<2;c++){const v=Math.round(UV[j*2+c]*65535);zz(lists.a,v-pa[c]);pa[c]=v}else{// small things: a few points stand for a whole rail or box, and one of them often touches the wall. Soften, or the whole piece turns dark
    const f=tk[t]==2,x=vb[j*4]/255,ins=S[1]=='interior';lists.b.push(ins?vb[j*4]:Math.round(255*(f?.42+.58*x:Math.pow(x,.7))),vb[j*4+1],Math.round(vb[j*4+2]*(ins?1:f?.3:.65)))}
   if(S[1]=='interior')lists.c.push(C[j]);
   lists.r.push(Math.round(TH[j]*2000))}
  zz(lists.i,id-pi);pi=id}S[5]++}
const old={};new Function('window',fs.readFileSync(process.argv[4],'utf8'))(old);const M={};for(const m of new Set(seg.map(s=>s[1])))M[m]=old.MODEL.mats[m]||{steel:{Kd:[.5,.505,.51]},interior:{Kd:[1,1,1]},window:{Kd:[0,0,0]},decal:{Kd:[1,1,1]}}[m];
const F={};let tot=0;for(const k in lists){const z=zlib.gzipSync(Buffer.from(Uint8Array.from(lists[k])),{level:9});F[k]=z.toString('base64');console.log(k,lists[k].length,z.length);tot+=F[k].length}
fs.writeFileSync(out,'// PES 10714CO, made by tools/ship-model (hull.js ... pack.js). Metres: x forward of midships, y above the waterline, z to starboard.\nwindow.MODEL='+JSON.stringify({mats:M,points:np,triangles:nt,seg,data:F})+';\n');console.log('points',np,'triangles',nt,'segments',seg.length,'text',tot);
