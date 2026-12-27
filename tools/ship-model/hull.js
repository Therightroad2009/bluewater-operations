// Hull: underwater body, sides, bulwarks, decks, transom. Shape from lines.js; nothing about length, beam or draught is changed.
'use strict';
const{V,T,circle,rrect}=require('./kernel.js'),{rows,fit}=require('./lines.js');
const cl=(v,l,h)=>Math.max(l,Math.min(h,v)),ss=(a,b,x)=>{x=cl((x-a)/(b-a),0,1);return x*x*(3-2*x)};
module.exports=(K,model)=>{
 const R=rows(model),s0=R.kn.map(v=>v[0]),S0=s0[0],S1=s0[s0.length-1],kn=[];for(let i=0;i<=22;i++)kn.push(S0+(48-S0)*i/22);for(const x of[49.5,50.8,51.8,52.6,53.15,S1])kn.push(x);
 const row={};for(const k of['r1','r2','r3','r4','wl','a','b','kn'])row[k]=[0,1,2].map(c=>fit(s0,R[k].map(v=>v[c]),kn,1e-4));
 const at=(k,s)=>{const p=row[k].map(f=>f(s));if(p[2]<.002)p[2]=0;return p};
 const keelY=x=>{const L=R.keel;let i=1;while(i<L.length-1&&L[i][0]<x)i++;const a=L[i-1],b=L[i],t=cl((x-a[0])/(b[0]-a[0]),0,1);return a[1]+(b[1]-a[1])*t};
 // slope of the side above the knuckle: how far it leans in per metre of height
 const topPts=R.top,lean=(()=>{const X=[],Y=[];for(const v of topPts){const s=v[0];if(s<S0+.6)continue;const k=at('kn',Math.min(S1,s));const h=v[1]-k[1];if(h<.12)continue;X.push(s);Y.push((k[2]-v[2])/h)}return{X,Y}})();
 // outer side above the knuckle at (x,y)
 const topZ=(()=>{const L=topPts.filter(v=>v[0]>-53).map(v=>{const k=at('kn',cl(v[0],S0,S1));return[v[0],(k[2]-v[2])/Math.max(.05,v[1]-k[1])]}).filter(v=>v[0]<48);const f=fit(L.map(v=>v[0]),L.map(v=>v[1]),[-53,-45,-34,-20,-5,8,18,24,30,34,38,42,45,47.9],1e-3);return x=>f(cl(x,-53,47.9))})();
 const side=(x,y)=>{const k=at('kn',cl(x,S0,S1));return k[2]-topZ(x)*(y-k[1])};
 // upper edge of the side, with eased corners
 const fil=(P,r)=>{const o=[P[0]];for(let i=1;i<P.length-1;i++){const a=V.sub(P[i-1],P[i]),b=V.sub(P[i+1],P[i]),la=V.len(a),lb=V.len(b),t=Math.min(r[i]||0,la*.45,lb*.45);if(!t){o.push(P[i]);continue}const p=V.add(P[i],V.mul(a,t/la)),q=V.add(P[i],V.mul(b,t/lb));for(let s=0;s<=5;s++){const u=s/5;o.push(V.lerp(V.lerp(p,P[i],u),V.lerp(P[i],q,u),u))}}o.push(P[P.length-1]);return o};
 const edge=fil([[-53.55,5.04,0],[-33.3,5.04,0],[-32.78,6.73,0],[-32.13,8.92,0],[4.98,8.94,0],[5.73,11.76,0],[15.79,11.31,0],[17.18,10.9,0],[18.88,10.41,0],[22.47,8.96,0],[28.55,6.33,0],[30.14,6.285,0],[34,6.29,0],[47,6.32,0],[53.55,6.33,0]],[0,1.5,.5,.3,.3,.22,.5,.6,.6,.5,.5,.5,0,0,0]);
 const edgeY=x=>{let i=1;while(i<edge.length-1&&edge[i][0]<x)i++;const a=edge[i-1],b=edge[i];return a[1]+(b[1]-a[1])*cl((x-a[0])/((b[0]-a[0])||1),0,1)};
 // stations along the ship: close together where the shape turns
 const X=new Set();for(let x=S0;x<S1;){X.add(+x.toFixed(3));x+=x<-50?.5:x<-34?1:x<8?1.6:x<30?1:x<44?.7:x<50?.45:x<52.4?.25:.13}X.add(S1);
 const st=[...X].sort((a,b)=>a-b),stTop=[...new Set([...st.filter(x=>x>S0),...edge.map(p=>+p[0].toFixed(3))])].sort((a,b)=>a-b);
 const grid=(M,o={})=>{// rows of points -> smooth surface; M[j][i]
  const nj=M.length,ni=M[0].length,N=M.map((r,j)=>r.map((p,i)=>{const a=M[Math.max(0,j-1)][i],b=M[Math.min(nj-1,j+1)][i],c=r[Math.max(0,i-1)],d=r[Math.min(ni-1,i+1)];let n=V.cross(V.sub(b,a),V.sub(d,c));if(V.len(n)<1e-9){const j2=Math.max(0,Math.min(nj-1,j-1));n=V.cross(V.sub(M[Math.min(nj-1,j2+1)][i],M[j2][i]),V.sub(M[j2][Math.min(ni-1,i+1)],M[j2][Math.max(0,i-1)]))}return V.nrm(n)}));
  if(o.n)M.forEach((r,j)=>r.forEach((p,i)=>{const q=o.n(j,i,N[j][i]);if(q)N[j][i]=q}));
  const id=M.map((r,j)=>r.map((p,i)=>K.vert(p,N[j][i],o.d?o.d(p,N[j][i]):Math.abs(N[j][i][1])>.92?[p[0],p[2]]:[p[0],p[1]*1.06],o.e?o.e(j,i):0)));
  for(let j=0;j<nj-1;j++)for(let i=0;i<ni-1;i++){const a=M[j][i],b=M[j+1][i],c=M[j+1][i+1],d=M[j][i+1];const t1=V.len(V.cross(V.sub(b,a),V.sub(c,a)))>1e-7,t2=V.len(V.cross(V.sub(c,a),V.sub(d,a)))>1e-7;if(t1)K.tri(id[j][i],id[j+1][i],id[j+1][i+1]);if(t2)K.tri(id[j][i],id[j+1][i+1],id[j][i+1])}return N};
 const cr=(a,b,c,d,t)=>{const o=[];for(let k=0;k<3;k++){const p0=a[k],p1=b[k],p2=c[k],p3=d[k];o.push(.5*(2*p1+(p2-p0)*t+(2*p0-5*p1+4*p2-p3)*t*t+(3*p1-p0-3*p2+p3)*t*t*t))}return o};
 // one girth from keel to knuckle
 const girth=s=>{const r1=at('r1',s),r2=at('r2',s),r3=at('r3',s),r4=at('r4',s),w=at('wl',s),k=at('kn',s);let ky=s<40?keelY(r1[0]):-3.92;const kx=r1[0]-(r2[0]-r1[0])*2*(r1[1]-ky)/Math.max(.05,r2[1]-r1[1]),kl=[s<30?r1[0]-(r2[0]-r1[0])*.9:kx,ky,0];const flat=s<14?1:1-ss(14,26,s);
  // the point beyond the keel: mirror image where the bottom is flat, straight on where it is a sharp edge
  const m=flat>0?[r1[0],r1[1],-r1[2]]:V.sub(V.mul(kl,2),r1),A=[m,kl,r1,r2,r3,r4,w,at('a',s)],lo=[];const sub=[2,1,2,2,2,3];for(let q=1;q<7-0;q++){if(q==6)break;for(let u=0;u<sub[q-1];u++){const p=cr(A[q-1],A[q],A[q+1],A[q+2],u/sub[q-1]);p[2]=Math.max(0,p[2]);lo.push(p)}}lo.push(w);
  return{lo,up:[w,at('a',s),at('b',s),k]}};
 const G=st.map(girth);
 K.both(()=>{
  K.part('hull','hull_black',{big:1});const nlo=G[0].lo.length;
  // both parts share the directions at the waterline, so the light runs on
  const all=G.map(g=>g.lo.concat(g.up.slice(1)));const nm=(()=>{const nj=all.length;return(j,i)=>{const a=all[Math.max(0,j-1)][i],b=all[Math.min(nj-1,j+1)][i],r=all[j],c=r[Math.max(0,i-1)],d=r[Math.min(r.length-1,i+1)];let n=V.cross(V.sub(b,a),V.sub(d,c));if(V.len(n)<1e-9)return null;return V.nrm(n)}})();
  grid(G.map(g=>g.lo),{n:(j,i,n)=>nm(j,i)||n});
  K.part('hull','hull_grey',{big:1});
  // last centimetres below the knuckle turn softly into the side above
  const up=st.map((s,j)=>{const u=G[j].up,k=u[3],d=V.nrm(V.sub(u[2],k)),L=Math.min(.05,V.len(V.sub(u[2],k))*.3),yt=Math.min(edgeY(k[0]),k[1]+.05),tz=topZ(k[0]);return{r:[u[0],u[1],u[2],V.add(k,V.mul(d,L)),k],k,L}});
  // k3 bisects lower and upper face directions
  const nUp=(x,y)=>{const e=.25,a=side(x-e,y),b=side(x+e,y);return V.nrm(V.cross([2*e,0,b-a],[0,1,-topZ(x)]))};
  grid(up.map(u=>u.r),{n:(j,i,n)=>{const below=nm(j,nlo-1+Math.min(i,3)-(i==3?.0:0));if(i<3)return nm(j,nlo-1+i)||n;const g=G[j].up,a=G[Math.max(0,j-1)].up,b=G[Math.min(G.length-1,j+1)].up,lo=V.nrm(V.cross(V.sub(b[3],a[3]),V.sub(g[3],g[2])));if(i==3)return lo;const hi=st[j]<48?nUp(cl(g[3][0],-53,48),g[3][1]):lo;return V.nrm(V.add(lo,hi))},e:(j,i)=>i==4?.8:0});
 });
 return{at,side,topZ,edge,edgeY,st,stTop,grid,S0,S1,girth,cl,ss,G,
    nSide:(x,y)=>{const e=.3,a=side(x-e,y),b=side(x+e,y);return V.nrm(V.cross([2*e,0,b-a],[0,1,-topZ(x)]))}};
};
