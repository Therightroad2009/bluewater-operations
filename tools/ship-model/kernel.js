// Small modelling kit for the ship. Coordinates: x metres forward of midships, y above the waterline, z to starboard.
// Every point carries: position, direction, place in metres along the surface (for paint and seams), and a mark for outer edges.
'use strict';
const V={add:(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]],sub:(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],mul:(a,s)=>[a[0]*s,a[1]*s,a[2]*s],dot:(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],
 cross:(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],len:a=>Math.hypot(a[0],a[1],a[2]),nrm:a=>{const l=Math.hypot(a[0],a[1],a[2])||1;return[a[0]/l,a[1]/l,a[2]/l]},lerp:(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t]};
const THREE=require(process.env.THREE_JS||'three'); // only its polygon cutter is used
const mm=(a,b)=>{const o=new Array(12);for(let r=0;r<3;r++)for(let c=0;c<4;c++)o[r*4+c]=a[r*4]*b[c]+a[r*4+1]*b[4+c]+a[r*4+2]*b[8+c]+(c==3?a[r*4+3]:0);return o};
const ID=[1,0,0,0, 0,1,0,0, 0,0,1,0];
const T={move:(x,y,z)=>[1,0,0,x, 0,1,0,y, 0,0,1,z],scale:(x,y=x,z=x)=>[x,0,0,0, 0,y,0,0, 0,0,z,0],
 rx:a=>{const c=Math.cos(a),s=Math.sin(a);return[1,0,0,0, 0,c,-s,0, 0,s,c,0]},ry:a=>{const c=Math.cos(a),s=Math.sin(a);return[c,0,s,0, 0,1,0,0, -s,0,c,0]},rz:a=>{const c=Math.cos(a),s=Math.sin(a);return[c,-s,0,0, s,c,0,0, 0,0,1,0]},
 frame:(o,x,y,z)=>[x[0],y[0],z[0],o[0], x[1],y[1],z[1],o[1], x[2],y[2],z[2],o[2]]};
const pt=(m,p)=>[m[0]*p[0]+m[1]*p[1]+m[2]*p[2]+m[3],m[4]*p[0]+m[5]*p[1]+m[6]*p[2]+m[7],m[8]*p[0]+m[9]*p[1]+m[10]*p[2]+m[11]];
const dirM=(m,d)=>[m[0]*d[0]+m[1]*d[1]+m[2]*d[2],m[4]*d[0]+m[5]*d[1]+m[6]*d[2],m[8]*d[0]+m[9]*d[1]+m[10]*d[2]];
const det3=m=>m[0]*(m[5]*m[10]-m[6]*m[9])-m[1]*(m[4]*m[10]-m[6]*m[8])+m[2]*(m[4]*m[9]-m[5]*m[8]);

class Kit{
 constructor(){this.parts=new Map();this.st=[ID];this.cur=null;this.flip=false}
 // name: which piece of the ship; mat: material; o.big: large plating that gets its own place in the baked map; o.fine: small things that are left out far away
 part(name,mat,o={}){const k=name+'|'+mat+(o.big?'|big':'')+(o.fine?'|fine':'')+(o.tag||'');let p=this.parts.get(k);if(!p){p={name,mat,big:!!o.big,fine:!!o.fine,p:[],n:[],d:[],e:[],i:[],c:[],r:[]};this.parts.set(k,p)}this.cur=p;this.tone=o.tone||null;this.thin=0;return this}
 get m(){return this.st[this.st.length-1]}
 at(M,f){const old=this.flip;this.st.push(mm(this.m,M));this.flip=det3(this.m)<0;f(this);this.st.pop();this.flip=old;return this}
 both(f){f(1);this.at(T.scale(1,1,-1),()=>f(-1))} // starboard as drawn, port as its mirror image
 vert(p,n,d,e=0){const P=this.cur,q=pt(this.m,p),k=V.nrm(dirM(this.m,n));P.p.push(...q);P.n.push(...k);P.d.push(d[0],d[1]);P.e.push(e);P.c.push(this.tone||0);P.r.push(this.thin||0);return P.e.length-1}
 tri(a,b,c){this.flip?this.cur.i.push(a,c,b):this.cur.i.push(a,b,c)}
 quad(a,b,c,d){this.tri(a,b,c);this.tri(a,c,d)}
 // place in metres on the plane of a face, the same rule for every flat face so that paint runs on across parts. World coordinates.
 flat(q,n){const[x,y,z]=q,[nx,ny,nz]=n;if(Math.abs(ny)>.92)return[x,z];const h=Math.hypot(nx,nz)||1,tx=nz/h,tz=-nx/h;return[x*tx+z*tz,(x*-ny*nx+y*h*h-z*ny*nz)/h]}
 face(loop,holes=[],nIn){let n=nIn;if(!n){n=[0,0,0];for(let i=0;i<loop.length;i++)n=V.add(n,V.cross(loop[i],loop[(i+1)%loop.length]));n=V.nrm(n)}
  const all=loop.concat(...holes),wn=V.nrm(dirM(this.m,n)),id=all.map(p=>this.vert(p,n,this.flat(pt(this.m,p),wn)));
  const ax=V.nrm(Math.abs(n[1])>.9?V.cross(n,[0,0,1]):V.cross([0,1,0],n)),ay=V.cross(n,ax),to=p=>new THREE.Vector2(V.dot(p,ax),V.dot(p,ay));
  if(loop.length==3&&!holes.length){this.tri(...id);return}if(loop.length==4&&!holes.length){const c=[0,1,2,3].map(i=>V.dot(V.cross(V.sub(loop[(i+1)%4],loop[i]),V.sub(loop[(i+2)%4],loop[(i+1)%4])),n));if(Math.min(...c)>-1e-9){V.len(V.sub(loop[0],loop[2]))<=V.len(V.sub(loop[1],loop[3]))?this.quad(...id):(this.tri(id[1],id[2],id[3]),this.tri(id[1],id[3],id[0]));return}}
  for(const t of THREE.ShapeUtils.triangulateShape(loop.map(to),holes.map(h=>h.map(to)))){const[a,b,c]=t,k=V.dot(V.cross(V.sub(all[b],all[a]),V.sub(all[c],all[a])),n);k>0?this.tri(id[a],id[b],id[c]):this.tri(id[a],id[c],id[b])}}
 // four corners that do not lie in one plane: a gently twisted plate. Every corner gets its own direction, so no slanting crease shows where the two triangles meet
 bent(L,n){const wn=V.nrm(dirM(this.m,n)),id=L.map((p,i)=>this.vert(p,V.nrm(V.cross(V.sub(L[(i+1)%4],p),V.sub(L[(i+3)%4],p))),this.flat(pt(this.m,p),wn)));this.quad(...id)}
 // closed body from corner points and faces (counter-clockwise from outside) with rounded outer edges of radius r. Edges with only one face stay as they are.
 solid(P,F,r=.02,seg=2,o={}){const N=F.map(f=>{let n=[0,0,0];for(let i=0;i<f.length;i++)n=V.add(n,V.cross(P[f[i]],P[f[(i+1)%f.length]]));return V.nrm(n)}),E=new Map();
  F.forEach((f,i)=>f.forEach((a,k)=>E.set(a+','+f[(k+1)%f.length],i)));
  const inset=(i,a,b)=>{const g=E.get(b+','+a);if(g===undefined||o.sharp&&o.sharp(a,b))return 0;const c=V.dot(N[i],N[g]);if(c>.96)return 0;const e=V.nrm(V.sub(P[b],P[a]));if(V.dot(V.cross(N[i],N[g]),e)<=0)return 0;return r*Math.min(1.6,Math.tan(Math.acos(Math.max(-1,c))/2))};
  const C=F.map((f,i)=>{const n=N[i],m=f.length;return f.map((v,k)=>{const a=f[(k+m-1)%m],b=f[(k+1)%m],p=P[v],e1=V.nrm(V.sub(p,P[a])),e2=V.nrm(V.sub(P[b],p)),d1=inset(i,a,v),d2=inset(i,v,b),l1=V.cross(n,e1),l2=V.cross(n,e2),s=V.dot(V.cross(e1,e2),n);
   if(Math.abs(s)<.05)return V.add(p,V.mul(V.nrm(V.add(l1,l2)),Math.max(d1,d2)));// lines p+l1*d1 along e1, p+l2*d2 along e2
   const w=V.sub(V.mul(l2,d2),V.mul(l1,d1)),t=V.dot(V.cross(w,e2),n)/s;return V.add(p,V.add(V.mul(l1,d1),V.mul(e1,t)))})});
  const skip=o.skip||[];F.forEach((f,i)=>{if(skip.includes(i))return;if(f.bent)this.bent(C[i],N[i]);else this.face(C[i],(o.holes&&o.holes[i])||[],N[i])});
  const ring=new Map(),wm=this.m;
  F.forEach((f,i)=>f.forEach((a,k)=>{const b=f[(k+1)%f.length],g=E.get(b+','+a);if(g===undefined||g<i)return;const G=F[g],kb=G.indexOf(b),ka=G.indexOf(a),pa=C[i][k],pb=C[i][(k+1)%f.length],qa=C[g][ka],qb=C[g][kb];if(V.len(V.sub(pa,qa))+V.len(V.sub(pb,qb))<1e-6)return;if(inset(i,a,b)==0&&V.dot(N[i],N[g])<.96&&0)return;
   const L=V.len(V.sub(pb,pa)),row=[];for(let s=0;s<=seg;s++){const t=s/seg,n=V.nrm(V.lerp(N[i],N[g],t)),pos=(p,q)=>{const c1=V.sub(p,V.mul(N[i],r)),c2=V.sub(q,V.mul(N[g],r));return V.add(V.lerp(c1,c2,t),V.mul(n,r))};const A=pos(pa,qa),B=pos(pb,qb),da=this.flat(pt(wm,A),V.nrm(dirM(wm,n))),db=this.flat(pt(wm,B),V.nrm(dirM(wm,n)));row.push([this.vert(A,n,da,s==0||s==seg?.86:1),this.vert(B,n,db,s==0||s==seg?.86:1),A,B,n])}
   for(let s=0;s<seg;s++)this.quad(row[s][0],row[s+1][0],row[s+1][1],row[s][1]);
   const put=(v,l)=>{(ring.get(v)||ring.set(v,[]).get(v)).push(l)};put(a,row.map(q=>[q[2],q[4]]).reverse());put(b,row.map(q=>[q[3],q[4]]))}));
  // corner caps: join the ends of the rounded edges round each corner
  for(const[v,L]of ring){if(L.length<3)continue;const pts=[],used=new Set([0]);let cur=L[0];pts.push(...cur);for(let g=1;g<L.length;g++){const e=cur[cur.length-1][0];let j=-1,best=1e-4;L.forEach((l,x)=>{if(used.has(x))return;const d=V.len(V.sub(l[0][0],e));if(d<best)best=d,j=x});if(j<0)break;used.add(j);cur=L[j];pts.push(...cur.slice(1))}
   if(pts.length<4)continue;const c=pts.reduce((s,q)=>V.add(s,q[0]),[0,0,0]).map(x=>x/pts.length),n=V.nrm(pts.reduce((s,q)=>V.add(s,q[1]),[0,0,0])),c2=V.add(c,V.mul(n,r*.12)),nw=V.nrm(dirM(wm,n)),ci=this.vert(c2,n,this.flat(pt(wm,c2),nw),1),ids=pts.map(q=>this.vert(q[0],q[1],this.flat(pt(wm,q[0]),nw),1));
   for(let i=0;i<pts.length-1;i++){const k=V.dot(V.cross(V.sub(pts[i][0],c2),V.sub(pts[i+1][0],c2)),n);if(Math.abs(k)<1e-12)continue;k>0?this.tri(ci,ids[i],ids[i+1]):this.tri(ci,ids[i+1],ids[i])}}
  return this}
 // body enclosed by planes [point, direction outwards]: every side is flat by itself, however the planes lean
 convex(Q,r=.02,seg=2,o={}){const N=Q.map(q=>V.nrm(q[1])),D=Q.map((q,i)=>V.dot(q[0],N[i])),P=[],F=Q.map(()=>[]);for(let a=0;a<Q.length;a++)for(let b=a+1;b<Q.length;b++)for(let c=b+1;c<Q.length;c++){const x=V.cross(N[b],N[c]),d=V.dot(N[a],x);if(Math.abs(d)<1e-6)continue;const p=V.mul(V.add(V.add(V.mul(x,D[a]),V.mul(V.cross(N[c],N[a]),D[b])),V.mul(V.cross(N[a],N[b]),D[c])),1/d);if(N.some((n,i)=>V.dot(n,p)>D[i]+1e-6))continue;let k=P.findIndex(q=>V.len(V.sub(q,p))<1e-5);if(k<0)k=P.push(p)-1;N.forEach((n,i)=>{if(Math.abs(V.dot(n,p)-D[i])<1e-6&&!F[i].includes(k))F[i].push(k)})}
  F.forEach((f,i)=>{if(f.length<3)return;const c=V.mul(f.reduce((s,k)=>V.add(s,P[k]),[0,0,0]),1/f.length),x=V.nrm(V.sub(P[f[0]],c)),y=V.cross(N[i],x),g=k=>Math.atan2(V.dot(V.sub(P[k],c),y),V.dot(V.sub(P[k],c),x));f.sort((a,b)=>g(a)-g(b))});return this.solid(P,F.filter(f=>f.length>2),r,seg,o)}
 // body between two outlines with the same number of points, bottom and top, counter-clockwise seen from above
 loft(A,B,r=.02,seg=2,o={}){const n=A.length,P=A.concat(B),F=[];for(let i=0;i<n;i++){const j=(i+1)%n,q=[i,j,n+j,n+i],nn=V.nrm(V.cross(V.sub(P[j],P[i]),V.sub(P[n+i],P[i]))),off=Math.abs(V.dot(V.sub(P[n+j],P[i]),nn));if(off<.004||V.len(V.sub(P[j],P[i]))<1e-6)F.push(q);else{q.bent=true;F.push(q)}}
  if(!o.noTop)F.push(A.map((_,i)=>n+i));if(!o.noBottom)F.push(A.map((_,i)=>n-1-i));return this.solid(P,F,r,seg,o)}
 box(x0,x1,y0,y1,z0,z1,r=.01,seg=1,o={}){return this.loft([[x0,y0,z1],[x1,y0,z1],[x1,y0,z0],[x0,y0,z0]],[[x0,y1,z1],[x1,y1,z1],[x1,y1,z0],[x0,y1,z0]],Math.min(r,.45*Math.min(x1-x0,y1-y0,z1-z0)),seg,o)}
 cbox(c,s,r=.01,seg=1,o){return this.box(c[0]-s[0]/2,c[0]+s[0]/2,c[1]-s[1]/2,c[1]+s[1]/2,c[2]-s[2]/2,c[2]+s[2]/2,r,seg,o)}
 // turned body: profile of [radius, height] along the axis from p in direction d. Corners sharper than 32 degrees stay corners.
 lathe(prof,seg=24,p=[0,0,0],d=[0,1,0],o={}){d=V.nrm(d);const x=V.nrm(Math.abs(d[1])>.9?V.cross(d,[0,0,1]):V.cross([0,1,0],d)),y=V.cross(d,x),n=prof.length,S=[],a0=o.a0||0,a1=o.a1||Math.PI*2;for(let i=0;i<n-1;i++){const r=prof[i+1][0]-prof[i][0],h=prof[i+1][1]-prof[i][1],l=Math.hypot(r,h)||1;S.push([h/l,-r/l])}
  let along=0;for(let i=0;i<n-1;i++){if(prof[i][2]=='gap')continue;const L=Math.hypot(prof[i+1][0]-prof[i][0],prof[i+1][1]-prof[i][1]);if(L<1e-6)continue;const mix=(j,own)=>{if(j<0||j>=n-1)return S[own];const c=S[own][0]*S[j][0]+S[own][1]*S[j][1];if(c<.848)return S[own];const v=[S[own][0]+S[j][0],S[own][1]+S[j][1]],l=Math.hypot(...v)||1;return[v[0]/l,v[1]/l]},na=mix(i-1,i),nb=mix(i+1,i),R=Math.max(prof[i][0],prof[i+1][0]),row=[];
   for(let k=0;k<=seg;k++){const a=a0+(a1-a0)*k/seg,c=Math.cos(a),s=Math.sin(a),u=V.add(V.mul(x,c),V.mul(y,s)),at=(q)=>V.add(p,V.add(V.mul(u,q[0]),V.mul(d,q[1]))),nn=q=>V.add(V.mul(u,q[0]),V.mul(d,q[1])),cap=Math.abs(S[i][0])<.3,da=cap?[c*prof[i][0],s*prof[i][0]]:[a*R,along],db=cap?[c*prof[i+1][0],s*prof[i+1][0]]:[a*R,along+L];row.push([this.vert(at(prof[i]),nn(na),da,prof[i][2]||0),this.vert(at(prof[i+1]),nn(nb),db,prof[i+1][2]||0)])}
   for(let k=0;k<seg;k++){if(prof[i][0]>1e-6)this.tri(row[k][0],row[k+1][0],row[k+1][1]);if(prof[i+1][0]>1e-6)this.tri(row[k][0],row[k+1][1],row[k][1])}along+=L}return this}
 // cylinder from a to b with softly rounded rims
 cyl(a,b,r,seg=16,o={}){const d=V.sub(b,a),L=V.len(d),r2=o.r2===undefined?r:o.r2,e=Math.min(o.e===undefined?.006:o.e,L*.3,r*.3,r2>0?r2*.3:9),p=[];if(!o.open0)p.push([0,0]);if(e>0&&!o.open0)p.push([r-e,0],[r,e]);else p.push([r,0]);if(e>0&&!o.open1)p.push([r2,L-e],[Math.max(0,r2-e),L]);else p.push([r2,L]);if(!o.open1)p.push([0,L]);return this.lathe(p,seg,a,d)}
 // pipe along points; corners are rounded with radius o.bend
 tube(P,r,seg=8,o={}){if(o.bend){const Q=[P[0]];for(let i=1;i<P.length-1;i++){const a=V.sub(P[i-1],P[i]),b=V.sub(P[i+1],P[i]),la=V.len(a),lb=V.len(b),t=Math.min(o.bend,la*.45,lb*.45),p=V.add(P[i],V.mul(a,t/la)),q=V.add(P[i],V.mul(b,t/lb)),k=o.steps||3;for(let s=0;s<=k;s++){const u=s/k;Q.push(V.lerp(V.lerp(p,P[i],u),V.lerp(P[i],q,u),u))}}Q.push(P[P.length-1]);P=Q}
  const n=P.length,cl=o.closed,D=P.map((p,i)=>V.nrm(V.sub(P[cl?(i+1)%n:Math.min(n-1,i+1)],P[cl?(i+n-1)%n:Math.max(0,i-1)])));let x=V.nrm(Math.abs(D[0][1])>.9?V.cross(D[0],[0,0,1]):V.cross([0,1,0],D[0]));const rows=[];let s=0;const R=typeof r=='function'?r:()=>r;
  for(let i=0;i<=(cl?n:n-1);i++){const j=i%n,d=D[j];x=V.nrm(V.sub(x,V.mul(d,V.dot(x,d))));const y=V.cross(d,x);if(i)s+=V.len(V.sub(P[j],P[(i-1)%n]));const row=[],q=R(i/(n-1));this.thin=q<.06?q:0;for(let k=0;k<=seg;k++){const a=k/seg*Math.PI*2,u=V.add(V.mul(x,Math.cos(a)),V.mul(y,Math.sin(a)));row.push(this.vert(V.add(P[j],V.mul(u,q)),u,[a*q,s]))}rows.push(row)}this.thin=0;
  for(let i=0;i+1<rows.length;i++)for(let k=0;k<seg;k++)this.quad(rows[i][k],rows[i][k+1],rows[i+1][k+1],rows[i+1][k]);
  if(!cl&&!o.open)for(const[e,sg]of[[0,-1],[n-1,1]]){const d=V.mul(D[e],sg),c=this.vert(P[e],d,[0,0]),ids=[];const y0=rows[e?rows.length-1:0];for(let k=0;k<=seg;k++){const P_=this.cur,j=y0[k]*3,inv=[P_.p[j],P_.p[j+1],P_.p[j+2]];const w=V.nrm(dirM(this.m,d));P_.p.push(...inv);P_.n.push(...w);P_.d.push(0,0);P_.e.push(0);P_.c.push(this.tone||0);P_.r.push(0);ids.push(P_.e.length-1)}for(let k=0;k<seg;k++)sg<0?this.tri(c,ids[k+1],ids[k]):this.tri(c,ids[k],ids[k+1])}return this}
 rod(a,b,r,seg=6,o){return this.tube([a,b],r,seg,o)}
 // outline in the local x-y plane pushed out along z from z0 to z1, outer edges rounded
 plate(L,z0,z1,r=.008,o={}){let a=0;for(let i=0;i<L.length;i++){const p=L[i],q=L[(i+1)%L.length];a+=p[0]*q[1]-q[0]*p[1]}if(a<0)L=L.slice().reverse();const n=L.length,P=L.map(p=>[p[0],p[1],z0]).concat(L.map(p=>[p[0],p[1],z1])),F=[];for(let i=0;i<n;i++){const j=(i+1)%n;F.push([i,j,n+j,n+i])}F.push(L.map((_,i)=>n+i));if(o.back)F.push(L.map((_,i)=>n-1-i));
  if(o.holes){const H=o.holes;for(const h of H){for(let i=0;i<h.length;i++){const p=h[i],q=h[(i+1)%h.length];let s=0;for(let k=0;k<h.length;k++)s+=h[k][0]*h[(k+1)%h.length][1]-h[(k+1)%h.length][0]*h[k][1];const u=s>0?[p,q]:[q,p];this.face([[u[1][0],u[1][1],z0],[u[0][0],u[0][1],z0],[u[0][0],u[0][1],z1],[u[1][0],u[1][1],z1]])}}o={...o,holes:{[n]:H.map(h=>h.map(p=>[p[0],p[1],z1])),...(o.back?{[n+1]:H.map(h=>h.map(p=>[p[0],p[1],z0]))}:{})}}}
  return this.solid(P,F,Math.min(r,Math.abs(z1-z0)*.45),o.seg||1,o)}
 // cuts a convex opening out of finished plating. to(p): place of a point on the drawing plane, or null when the point is on another side of the ship
 cut(key,to,poly){const P=this.parts.get(key);let ar=0;poly.forEach((p,i)=>{const q=poly[(i+1)%poly.length];ar+=p[0]*q[1]-q[0]*p[1]});if(ar<0)poly=poly.slice().reverse();const n=poly.length,E=poly.map((p,i)=>{const q=poly[(i+1)%n],dx=q[0]-p[0],dy=q[1]-p[1],l=Math.hypot(dx,dy);return[-dy/l,dx/l,(p[0]*dy-p[1]*dx)/l]}),ins=(e,q)=>e[0]*q[0]+e[1]*q[1]+e[2];
  const bx=[0,1].map(k=>[Math.min(...poly.map(p=>p[k])),Math.max(...poly.map(p=>p[k]))]),I=P.i,out=[],q2=new Map(),at=v=>{let q=q2.get(v);if(q===undefined){q=to([P.p[v*3],P.p[v*3+1],P.p[v*3+2]]);q2.set(v,q)}return q},mid=new Map(),fresh=[];
  const split=(a,b,e)=>{const k=a<b?a+'_'+b+'_'+e:b+'_'+a+'_'+e;if(mid.has(k))return mid.get(k);if(a>b)[a,b]=[b,a];const da=ins(E[e],at(a)),db=ins(E[e],at(b)),t=da/(da-db),mix=(A,c)=>{for(let i=0;i<c;i++)A.push(A[a*c+i]+(A[b*c+i]-A[a*c+i])*t)};mix(P.p,3);mix(P.n,3);mix(P.d,2);mix(P.e,1);P.c.push(P.c[a]);P.r.push(P.r[a]);const v=P.e.length-1;mid.set(k,v);fresh.push(v);return v};
  let removed=0;for(let i=0;i<I.length;i+=3){const t=[I[i],I[i+1],I[i+2]],q=t.map(at);if(q.some(x=>!x)||q.every(x=>x[0]<bx[0][0])||q.every(x=>x[0]>bx[0][1])||q.every(x=>x[1]<bx[1][0])||q.every(x=>x[1]>bx[1][1])){out.push(...t);continue}
   let pc=t.slice(),left=[];for(let e=0;e<n&&pc.length>2;e++){const a=[],b=[];for(let k=0;k<pc.length;k++){const u=pc[k],w=pc[(k+1)%pc.length],du=ins(E[e],at(u)),dw=ins(E[e],at(w));if(du>=-1e-9)a.push(u);if(du<=1e-9)b.push(u);if(du>1e-9&&dw<-1e-9||du<-1e-9&&dw>1e-9){const s=split(u,w,e);a.push(s);b.push(s)}}if(b.length>2)left.push(b);pc=a}
   const area=c=>{let s=0;for(let k=1;k+1<c.length;k++){const A=at(c[0]),B=at(c[k]),C=at(c[k+1]);s+=Math.abs((B[0]-A[0])*(C[1]-A[1])-(C[0]-A[0])*(B[1]-A[1]))}return s};
   if(pc.length<3||area(pc)<1e-7){out.push(...t);continue}removed++;for(const c of left)for(let k=1;k+1<c.length;k++)if(area([c[0],c[k],c[k+1]])>1e-9)out.push(c[0],c[k],c[k+1])}
  // neighbours that were not touched get the new points on their edges too, so no hairline gaps stay
  const F=fresh.map(v=>[v,P.p[v*3],P.p[v*3+1],P.p[v*3+2]]);let again=out;for(let pass=0;pass<40;pass++){const nx=[];let ch=0;for(let i=0;i<again.length;i+=3){let hit=0;const t=[again[i],again[i+1],again[i+2]];for(let e=0;e<3&&!hit;e++){const a=t[e],b=t[(e+1)%3],A=[P.p[a*3],P.p[a*3+1],P.p[a*3+2]],B=[P.p[b*3],P.p[b*3+1],P.p[b*3+2]],D=V.sub(B,A),L=V.dot(D,D);if(L<1e-8)continue;let best=null;for(const f of F){if(f[0]==a||f[0]==b)continue;const w=[f[1]-A[0],f[2]-A[1],f[3]-A[2]],s=V.dot(w,D)/L;if(s<.0005||s>.9995)continue;const r=V.sub(w,V.mul(D,s));if(V.dot(r,r)<1e-9){best=f[0];break}}if(best!==null){nx.push(a,best,t[(e+2)%3],best,b,t[(e+2)%3]);hit=1;ch=1}}if(!hit)nx.push(...t)}again=nx;if(!ch)break}
  P.i=again;if(!removed)console.log('opening missed the plating:',key,poly[0]);return this}
 // body of several outlines above each other, all with the same number of points
 tower(R,r=.02,seg=2,o={}){const n=R[0].length,P=[].concat(...R),F=[];for(let k=0;k+1<R.length;k++)for(let i=0;i<n;i++){const j=(i+1)%n,a=k*n+i,b=k*n+j,c=(k+1)*n+j,d=(k+1)*n+i,q=[a,b,c,d].filter((v,x,A)=>!A.slice(0,x).some(w=>V.len(V.sub(P[w],P[v]))<1e-6));if(q.length<3)continue;if(q.length<4){F.push(q);continue}const nn=V.nrm(V.cross(V.sub(P[b],P[a]),V.sub(P[d],P[a])));if(Math.abs(V.dot(V.sub(P[c],P[a]),nn))<.004)F.push(q);else{q.bent=true;F.push(q)}}
  if(!o.noTop)F.push(R[0].map((_,i)=>(R.length-1)*n+i));if(!o.noBottom)F.push(R[0].map((_,i)=>n-1-i));return this.solid(P,F,r,seg,o)}
 // strip of a given cross-section [out, up] along a flat path; corners are mitred. Out is to the right of the walking direction.
 sweep(L,prof,closed=false,open=false){const n=L.length,D=L.map((p,i)=>{const a=closed||i>0?V.nrm(V.sub(p,L[(i+n-1)%n])):null,b=closed||i<n-1?V.nrm(V.sub(L[(i+1)%n],p)):null;const u=q=>V.nrm(V.cross(q,[0,1,0]));if(!a)return[u(b),1];if(!b)return[u(a),1];const m=V.nrm(V.add(u(a),u(b)));return[m,1/Math.max(.35,V.dot(m,u(b)))]});
  const Q=L.map((p,i)=>prof.map(q=>V.add(p,V.add(V.mul(D[i][0],q[0]*D[i][1]),[0,q[1],0]))));for(let i=0;i<(closed?n:n-1);i++){const A=Q[i],B=Q[(i+1)%n];for(let k=0;k+1<prof.length;k++){const f=[A[k],A[k+1],B[k+1],B[k]];if(V.len(V.sub(A[k],A[k+1]))<1e-6)continue;this.face(f)}}if(!closed&&!open){this.face(Q[0].slice().reverse());this.face(Q[n-1])}return this}
 // nearest plating of the large parts hit from o in direction d; gives a frame standing on it (x to the right seen from outside, y up, z outward)
 hit(o,d,names){let best=1e9,R=null;d=V.nrm(d);for(const P of this.parts.values()){if(!P.big||names&&!names.includes(P.name))continue;const p=P.p,I=P.i;for(let i=0;i<I.length;i+=3){const a=I[i]*3,b=I[i+1]*3,c=I[i+2]*3,A=[p[a],p[a+1],p[a+2]],e1=[p[b]-A[0],p[b+1]-A[1],p[b+2]-A[2]],e2=[p[c]-A[0],p[c+1]-A[1],p[c+2]-A[2]],h=V.cross(d,e2),D=V.dot(e1,h);if(Math.abs(D)<1e-10)continue;const s=V.sub(o,A),u=V.dot(s,h)/D;if(u<-1e-6||u>1+1e-6)continue;const q=V.cross(s,e1),v=V.dot(d,q)/D;if(v<-1e-6||u+v>1+1e-6)continue;const t=V.dot(e2,q)/D;if(t>1e-4&&t<best){best=t;let n=V.nrm(V.cross(e1,e2));if(V.dot(n,d)>0)n=V.mul(n,-1);R={p:V.add(o,V.mul(d,t)),n}}}}return R}
 stick(o,d,f,o2={}){const h=this.hit(o,d,o2.on);if(!h){console.log('nothing to stand on at',o.map(x=>+x.toFixed(2)).join(),d.join());return this}const up=Math.abs(h.n[1])>.92?(o2.fwd||[1,0,0]):[0,1,0],Y=V.nrm(V.sub(up,V.mul(h.n,V.dot(up,h.n)))),X=V.cross(Y,h.n);const old=this.st,fl=this.flip;/* the hit is in ship coordinates */this.st=[T.frame(h.p,X,Y,h.n)];this.flip=false;f(this,h);this.st=old;this.flip=fl;
  if(o2.both){const g=this.hit([o[0],o[1],-o[2]],[d[0],d[1],-d[2]],o2.on);if(g){this.st=[mm(T.scale(1,1,-1),T.frame(h.p,X,Y,h.n))];this.flip=true;f(this,h);this.st=old;this.flip=fl}}return this}
 slab(w,h,d,r=.006,x=0,y=0,z=0){return this.box(x-w/2,x+w/2,y-h/2,y+h/2,z,z+d,r)}
 ball(c,r,seg=16,o={}){const n=Math.max(4,seg>>1),p=[],a0=o.from===undefined?-90:o.from;for(let i=0;i<=n;i++){const a=(a0+(90-a0)*i/n)*Math.PI/180;p.push([r*Math.cos(a)*(o.sx||1),r*Math.sin(a)])}return this.lathe(p,seg,c,o.d||[0,1,0])}
}
const circle=(r,n,x=0,y=0,a0=0)=>[...Array(n)].map((_,i)=>[x+r*Math.cos(a0+i/n*2*Math.PI),y+r*Math.sin(a0+i/n*2*Math.PI)]);
const rrect=(w,h,r,n=4,x=0,y=0)=>{const o=[];for(const[cx,cy,a]of[[w/2-r,h/2-r,0],[-w/2+r,h/2-r,90],[-w/2+r,-h/2+r,180],[w/2-r,-h/2+r,270]])for(let i=0;i<=n;i++){const t=(a+90*i/n)*Math.PI/180;o.push([x+cx+r*Math.cos(t),y+cy+r*Math.sin(t)])}return o};
module.exports={V,T,Kit,circle,rrect,pt,dirM,mm};
