// Sides above the knuckle, bulwarks, decks, transom and everything fitted to them.
'use strict';
const{V,T,circle,rrect,pt}=require('./kernel.js');
module.exports=(K,H)=>{const{side,edgeY,stTop,grid,S0,S1,at,cl}=H,TH=.12,XT=y=>S0-(y-2.46)*.1824; // XT: where the leaning transom stands at height y

 const deckY=x=>x<-30.64?4.98:x<5.98?7.92:x<16.59?10.66:x<44.09?5.18:x<51.27?5.18+(x-44.09)*.0348:6.25;
 H.deckY=deckY;
 const kn=x=>at('kn',cl(x,S0,S1));
 // half-width of the outer plating at any height, also below the knuckle at the bow
 const zt=(x,y)=>{const k=kn(x);if(y>=k[1]-.001||x<20)return Math.max(0,side(x,y));let s=x,z=0;for(let i=0;i<12;i++){const c=cl(s,S0,S1),a=at('kn',c),b=at('b',c),t=cl((a[1]-y)/Math.max(.05,a[1]-b[1]),0,1.2);s+=x-(a[0]+(b[0]-a[0])*t);z=a[2]+(b[2]-a[2])*t;if(s>S1)return 0}return Math.max(0,z)};H.zt=zt;
 K.both(()=>{
  // ---- plating above the knuckle
  K.part('hull','hull_grey',{big:1});const nl=(x,y)=>x<49?H.nSide(x,y):null;
  // the side ends on the leaning transom, so that nothing stands out behind it
  const aft=r=>r.map(p=>p[1]>2.47?[XT(p[1]),p[1],side(XT(p[1]),p[1])]:p);
  const lines=stTop.map(x=>{const k=kn(x),y1=edgeY(x)-.03,h=y1-k[1],s=Math.min(.05,h*.3),r=[k,[x,k[1]+s,zt(x,k[1]+s)]];for(const f of x>20?[.33,.66,1]:[.5,1])r.push([x,k[1]+s+(h-s)*f,zt(x,k[1]+s+(h-s)*f)]);while(r.length<5)r.splice(3,0,r[2]);return r});
  const same=lines.map((r,j)=>{const x=stTop[j];if(x<=20){const k=kn(x),y1=edgeY(x)-.03;return[k,r[1],[x,k[1]+(y1-k[1])*.36,zt(x,k[1]+(y1-k[1])*.36)],[x,k[1]+(y1-k[1])*.7,zt(x,k[1]+(y1-k[1])*.7)],[x,y1,zt(x,y1)]]}return r});same[0]=aft(same[0]);
  const loN=x=>{const a=kn(x-.3),b=kn(x+.3),k=kn(x),m=at('b',cl(x,S0,S1));return V.nrm(V.cross(V.sub(b,a),V.sub(k,m)))};
  grid(same,{n:(j,i,n)=>{const x=stTop[j],hi=nl(x,same[j][i][1])||n;return i==0?V.nrm(V.add(loN(x),hi)):hi},e:(j,i)=>i==0?.8:0});
  // ---- rounded upper edge and the inner face of the bulwark
  const cap=stTop.map((x,j)=>{if(!j)x=XT(5.04);const y=edgeY(x),z=zt(x,y),t=Math.min(TH,z),r=Math.min(.03,t*.3),o=[];for(let i=0;i<=3;i++){const a=i/3*Math.PI/2;o.push([x,y-r+r*Math.sin(a),z-r+r*Math.cos(a)])}for(let i=0;i<=3;i++){const a=Math.PI/2+i/3*Math.PI/2;o.push([x,y-r+r*Math.sin(a),z-t+r+r*Math.cos(a)])}return o});
  grid(cap,{e:()=>.95,d:p=>[p[0],p[2]]});
  K.part('hull','panel_grey',{big:1});const inner=(x0,x1,lo)=>{const L=[x0,...stTop.filter(x=>x>x0+.02&&x<x1-.02),x1].map(x=>{const y1=edgeY(x)-.03,y0=lo(x),r=[];for(let i=0;i<=2;i++){const y=y1+(y0-y1)*i/2;r.push([x,y,Math.max(0,zt(x,y)-TH)])}return r});grid(L,{n:(j,i)=>{const x=L[j][i][0],n=nl(x,L[j][i][1]);return n?V.mul(n,-1):null}})};
  inner(-53.5,-30.64,()=>4.96);inner(-30.64,5.98,()=>7.9);inner(5.98,16.59,()=>10.64);inner(16.59,26.5,x=>edgeY(x)-1.2);inner(26.5,51.27,x=>deckY(Math.min(x,51.269))-.03);
  // right forward: down to the sloping plate in front of the small top deck, then along that deck to the stem
  inner(51.27,51.66,x=>5.40+(x-51.27)*2.128);inner(51.66,53.45,x=>6.235+(x-51.66)*.02);
 });
 // stem: rounded bar down the bow
 K.part('hull','hull_grey',{big:1});{const P=[];for(let i=0;i<=14;i++){const y=6.3*(1-i/14),r=['wl','a','b','kn'].map(k=>at(k,S1)),L=[...r,[S1,6.33,0]];let q=1;while(q<L.length-1&&L[q][1]<y)q++;const a=L[q-1],b=L[q],t=(y-a[1])/(b[1]-a[1]);P.push([a[0]+(b[0]-a[0])*t-.035,y,0])}K.tube(P,.045,10)}
 // ---- decks: flat plates that reach a little into the sides
 const wide=(x,y)=>Math.max(0,zt(x,y)-TH+.02);
 const deck=(x0,x1,y,o={})=>{const X=[x0,...stTop.filter(x=>x>x0+.05&&x<x1-.05),x1],L=X.map(x=>[x,typeof y=='function'?y(x):y,wide(x,typeof y=='function'?y(x):y)]);K.part('hull','deck_grey',{big:1});K.face(L.concat(L.slice().reverse().map(p=>[p[0],p[1],-p[2]])),[],o.n||[0,1,0])};
 deck(-53.5,-30.6,4.98);deck(-30.64,6.02,7.92);deck(5.98,16.6,10.66);deck(16.55,44.09,5.18);deck(44.09,51.3,x=>5.18+(x-44.09)*.0348,{n:V.nrm([-.0348,1,0])});
 const wall=(x,y0,y1,s,mat='hull_grey')=>{K.part('hull',mat,{big:1});const L=[[x,y0,wide(x,y0)],[x,y1,wide(x,y1)]];K.face([L[0],L[1],[x,y1,-L[1][2]],[x,y0,-L[0][2]]],[],[s,0,0])};
 wall(-30.65,4.98,7.92,-1);wall(5.97,7.92,10.66,-1);wall(16.6,5.18,10.66,1);
 // raised platform right at the bow
 {const X=[51.66,...stTop.filter(x=>x>51.7&&x<53.5)],L=X.map(x=>[x,6.25+(x-51.66)*.02,Math.max(0,zt(x,6.25)-.03)]);K.part('hull','deck_grey',{big:1});K.face(L.concat(L.slice().reverse().map(p=>[p[0],p[1],-p[2]])),[],[0,1,0]);const a=wide(51.27,5.43),b=L[0][2];K.part('hull','panel_grey',{big:1});K.face([[51.27,5.42,a],[51.66,6.25,b],[51.66,6.25,-b],[51.27,5.42,-a]],[],V.nrm([-.905,.425,0]))}
 // ---- transom
 K.part('hull','hull_grey',{big:1});{const u=H.G[0].up,x=stTop[0],tp=[[S0,2.46,0],[-53.27,3.6,0],[-53.55,5.0,0]];const L=[u[0],u[1],u[2],u[3],[XT(3.6),3.6,side(-53.05,3.6)],[XT(5.01),5.01,side(-53.05,5.01)]];
  for(let i=0;i+1<L.length;i++)K.face([[L[i][0],L[i][1],-L[i][2]],[L[i][0],L[i][1],L[i][2]],[L[i+1][0],L[i+1][1],L[i+1][2]],[L[i+1][0],L[i+1][1],-L[i+1][2]]],[],V.nrm([-(L[i+1][1]-L[i][1]),L[i+1][0]-L[i][0],0]));
  K.part('hull','hull_black',{big:1});const g=H.G[0].lo;for(let i=0;i+1<g.length;i++){const a=g[i],b=g[i+1];if(a[2]<1e-4)K.face([a,b,[b[0],b[1],-b[2]]],[],V.nrm([-1,.24,0]));else K.face([[a[0],a[1],-a[2]],a,b,[b[0],b[1],-b[2]]],[],V.nrm([-1,.24,0]))}
  K.part('hull','hull_grey',{big:1});K.tube([[-53.49,5.0,-6.29],[-53.49,5.0,6.29]],.05,10)}
 // ================= fittings
 // frame on the side of the ship: x forward, y up the plating, z outward
 const on=(x,y,f)=>{const n=H.nSide(x,y),X=V.nrm(V.sub([x+.3,y,side(x+.3,y)],[x-.3,y,side(x-.3,y)])),Y=V.cross(n,X);K.at(T.frame([x,y,side(x,y)],X,Y,n),f)};H.on=on;
 const key='hull|hull_grey|big',onS=p=>p[2]>.5?[p[0],p[1]]:null,onP=p=>p[2]<-.5?[p[0],p[1]]:null;
 const hole=(x,y,L)=>{const n=H.nSide(x,y),X=V.nrm(V.sub([x+.3,y,side(x+.3,y)],[x-.3,y,side(x-.3,y)])),Y=V.cross(n,X),M=T.frame([x,y,side(x,y)],X,Y,n),q=L.map(p=>{const w=pt(M,[p[0],p[1],0]);return[w[0],w[1]]});K.cut(key,onS,q);K.cut(key,onP,q)};
 // recess with side walls (z from 0 inward to -d) and a floor of its own material
 const well=(L,d,mat,fl)=>{const n=L.length;for(let i=0;i<n;i++){const a=L[i],b=L[(i+1)%n];K.face([[a[0],a[1],0],[b[0],b[1],0],[b[0],b[1],-d],[a[0],a[1],-d]].reverse().map(p=>p),[],V.nrm([-(b[1]-a[1]),b[0]-a[0],0]))}if(fl!==0){K.part(K.cur.name,mat);K.face(L.map(p=>[p[0],p[1],-d]))}};
 const lip=(w,h,r,t=.05,z=.012)=>{const o=rrect(w+2*t,h+2*t,r+t,4),i=rrect(w,h,r,4);K.plate(o,0,z,.005,{holes:[i]})};
 // air inlets: frame, deep dark box, sloping blades
 for(const[x0,x1,y0,y1,n]of[[-7.28,-5.78,5.6,7.42,13],[-5.38,-3.88,5.6,7.42,13],[-.6,.15,6.5,7.43,7]]){const w=x1-x0,h=(y1-y0)*1.017,x=(x0+x1)/2,y=(y0+y1)/2,L=rrect(w,h,.05,3);hole(x,y,L);K.both(()=>on(x,y,()=>{K.part('intake_grilles','hull_grey');lip(w,h,.05,.06,.015);K.part('intake_grilles','panel_grey');well(L,.3,'louvre_dark');K.part('intake_grilles','panel_grey');const m=w>1?1:0;
   for(let i=0;i<n;i++){const v=-h/2+(i+.55)*h/n,t=h/n;K.solid([[-w/2,v-.25*t,-.012],[w/2,v-.25*t,-.012],[w/2,v+.52*t,-.105],[-w/2,v+.52*t,-.105],[-w/2,v-.25*t,-.024],[w/2,v-.25*t,-.024],[w/2,v+.52*t,-.117],[-w/2,v+.52*t,-.117]],[[0,1,2,3],[7,6,5,4],[1,0,4,5]],.004,1)}
   if(m)K.box(-.02,.02,-h/2,h/2,-.03,-.012,.004);K.part('intake_grilles','steel',{fine:1});for(let i=0;i<(w>1?5:3);i++)for(const s of[-1,1])K.cyl([-w/2+(i+.5)*w/(w>1?5:3),s*(h/2+.03),.01],[-w/2+(i+.5)*w/(w>1?5:3),s*(h/2+.03),.022],.012,6,{e:.003})}))}
 // closed shutters in the side (decoy launchers, handling spaces, torpedo tubes): panels a little below the plating with a dark seal around them
 const shut=(x0,x1,y0,y1,o={})=>{const w=x1-x0,h=(y1-y0)*1.017,x=(x0+x1)/2,y=(y0+y1)/2,L=rrect(w,h,o.r||.06,3);hole(x,y,L);K.both(()=>on(x,y,()=>{K.part('side_doors','hull_grey');lip(w,h,o.r||.06,.035,.006);K.part('side_doors','rubber_black');well(L,.05,'rubber_black');K.part('side_doors','hull_grey');const P=rrect(w-.036,h-.036,o.r||.05,3);K.plate(P,-.05,-.008,.007);
   if(o.ribs)for(let i=1;i<=o.ribs;i++){const u=-w/2+w*i/(o.ribs+1);K.box(u-.018,u+.018,-h/2+.08,h/2-.08,-.01,.012,.006)}
   if(o.hinge){K.part('side_doors','panel_grey',{fine:1});const N=o.hinge;for(let i=0;i<N;i++){const u=-w/2+w*(i+.5)/N;K.box(u-.05,u+.05,h/2-.07,h/2+.05,-.004,.014,.005);K.cyl([u-.06,h/2+.005,.016],[u+.06,h/2+.005,.016],.014,8)}}
   if(o.latch){K.part('side_doors','steel',{fine:1});for(const s of[-1,1])for(const t of[-1,1]){K.cyl([s*(w/2-.14),t*(h/2-.14),-.01],[s*(w/2-.14),t*(h/2-.14),.004],.03,10,{e:.004})}}}))};
 shut(-30.24,-29.64,5.72,7.5,{latch:1});shut(-23.96,-23.36,5.72,7.5,{latch:1});shut(-29.56,-24.04,6.35,7.1,{ribs:5,hinge:6});
 for(const[a,b]of[[-19.78,-18.29],[-18.04,-16.54],[-16.29,-14.79]])shut(a,b,6.95,8.26,{hinge:3,latch:1});shut(-16.29,-14.4,5.05,6.43,{hinge:4,latch:1,ribs:1});
 // mooring openings in the bow bulwark: rolled steel lips, open to the deck behind
 for(const[a,b]of[[30.44,31.89],[32.33,33.78]])for(const y of[5.47,5.89]){const w=b-a,h=.21,x=(a+b)/2,L=rrect(w,h,.1,5);hole(x,y,L);const pk='hull|panel_grey|big',M=(()=>{const n=H.nSide(x,y),X=V.nrm(V.sub([x+.3,y,side(x+.3,y)],[x-.3,y,side(x-.3,y)]));return T.frame([x,y,side(x,y)],X,V.cross(n,X),n)})(),q=L.map(p=>{const w=pt(M,[p[0],p[1],-TH]);return[w[0],w[1]]});K.cut(pk,onS,q);K.cut(pk,onP,q);
  K.both(()=>on(x,y,()=>{K.part('fairlead_slots','steel');const ring=[];for(const p of L)ring.push([p[0]*1.012,p[1]*1.08,0]);K.tube(ring,.032,8,{closed:1});K.tube(ring.map(p=>[p[0],p[1],-TH]),.032,8,{closed:1});well(L.map(p=>[p[0]*.995,p[1]*.99]),TH,'steel',0)}))}
 // drain openings at deck level and overboard outlets: typical fittings, positions not known
 for(const x of[36.6,39.6,42.4,45.2,47.4]){const y=deckY(x)+.09,w=.42,h=.13,L=rrect(w,h,.05,3);const k0=at('kn',x)[1];if(y<k0+.08)continue;hole(x,y,L);const M=T.frame([x,y,side(x,y)],[1,0,0],[0,1,0],[0,0,1]);K.cut('hull|panel_grey|big',onS,L.map(p=>[x+p[0],y+p[1]]));K.cut('hull|panel_grey|big',onP,L.map(p=>[x+p[0],y+p[1]]));K.both(()=>on(x,y,()=>{K.part('fairlead_slots','hull_grey');well(L,TH+.03,'hull_grey',0)}))}
 // anchor pocket in the flare, with the stockless anchor housed in it
 {const x=45.76,s=x,b=at('b',s),k=at('kn',s),y=4.09,t=(y-b[1])/(k[1]-b[1]),P=(dx,dy)=>{const s2=s+dx;const B=at('b',s2),k2=at('kn',s2),A=at('a',s2);const y2=y+dy;const lo=y2<B[1]?[A,B]:[B,k2],u=(y2-lo[0][1])/(lo[1][1]-lo[0][1]);return V.lerp(lo[0],lo[1],u)};
  const o=P(0,0),X=V.nrm(V.sub(P(.4,0),P(-.4,0))),Yp=V.sub(P(0,.4),P(0,-.4)),n=V.nrm(V.cross(X,Yp)),Y=V.cross(n,X),M=T.frame(o,X,Y,n),W=1.95,HH=1.5,L=[[-W/2+.12,-HH/2],[W/2-.18,-HH/2],[W/2,-HH/2+.18],[W/2,HH/2-.12],[W/2-.12,HH/2],[-W/2+.18,HH/2],[-W/2,HH/2-.18],[-W/2,-HH/2+.12]];
  H.hawse={M,mouth:[.05,.43,-.62]};
  const q=L.map(p=>pt(M,[p[0],p[1],0]));K.cut(key,p=>p[2]>0?[V.dot(V.sub(p,o),X),V.dot(V.sub(p,o),Y)]:null,L);K.cut(key,p=>{const r=[p[0],p[1],-p[2]];return p[2]<0?[V.dot(V.sub(r,o),X),V.dot(V.sub(r,o),Y)]:null},L);
  K.both(()=>K.at(M,()=>{K.part('anchors','hull_grey',{big:1});K.plate(L.map(p=>[p[0]*1.045,p[1]*1.06]),-.12,.035,.02,{holes:[L]});K.part('anchors','panel_grey');well(L,.62,'panel_grey',0);K.face(L.map(p=>[p[0],p[1],-.62]),[circle(.2,24,.05,.43).map(p=>[p[0],p[1],-.62])],[0,0,1]);// back wall with the mouth of the hawse pipe
   K.part('anchors','steel');K.tube(circle(.21,28,.05,.43).map(p=>[p[0],p[1],-.6]),.045,8,{closed:1});
   K.part('anchors','weapon_grey');K.at(T.move(.05,0,-.26),()=>{// shank, crown and two flukes
    K.loft([[-.09,-.42,.07],[.09,-.42,.07],[.09,-.42,-.07],[-.09,-.42,-.07]],[[-.065,.42,.05],[.065,.42,.05],[.065,.42,-.05],[-.065,.42,-.05]],.02,2);
    K.box(-.42,.42,-.6,-.36,-.13,.15,.05,3);K.cyl([-.5,-.46,.0],[.5,-.46,0],.075,14);
    for(const s of[-1,1])K.solid([[s*.2,-.52,.15],[s*.46,-.52,.15],[s*.4,.05,.1],[s*.29,.2,.08],[s*.2,-.52,-.06],[s*.46,-.52,-.06],[s*.4,.05,.0],[s*.29,.2,.02]].map(p=>[p[0],p[1],p[2]]),s>0?[[0,1,2,3],[7,6,5,4],[1,0,4,5],[2,1,5,6],[3,2,6,7],[0,3,7,4]]:[[3,2,1,0],[4,5,6,7],[5,4,0,1],[6,5,1,2],[7,6,2,3],[4,7,3,0]],.025,2);
    K.part('anchors','steel');K.tube(circle(.1,16,0,.5).map(p=>[0,p[1],p[0]]),.03,8,{closed:1})})}))}
 // ---- bulwark stays: web, flange and one stiffener along the bulwark
 K.both(()=>{const X=[];for(let x=31.3;x<50.3;x+=1.4465)X.push(x);K.part('bulwark_frames','panel_grey');for(const x of X){const y0=deckY(x),y1=edgeY(x)-.1,z0=wide(x,y0)-.02,z1=wide(x,y1)-.02,n=H.nSide(cl(x,-53,48),y1),b=Math.min(.42,z0*.5),r=(x0,x1,L)=>{const P=L.map(p=>[x0,p[0],p[1]]).concat(L.map(p=>[x1,p[0],p[1]])),m=L.length,F=[L.map((_,i)=>m-1-i),L.map((_,i)=>m+i)];for(let i=0;i<m;i++){const j=(i+1)%m;F.push([i,j,m+j,m+i])}K.solid(P,F,.004,1)};
    r(x-.006,x+.006,[[y0,z0],[y0,z0-b],[y0+.12,z0-b],[y1,z1-.1],[y1,z1]]);r(x-.045,x+.045,[[y0+.1,z0-b],[y0+.1,z0-b-.012],[y1,z1-.112],[y1,z1-.1]])}
   for(const f of[.52]){const P=[];for(let x=X[0]-.6;x<50.6;x+=.7)P.push(x);const rows=P.map(x=>{const y=deckY(x)+(edgeY(x)-deckY(x))*f,z=wide(x,y)-.02;return[[x,y-.03,z],[x,y-.03,z-.07],[x,y-.022,z-.07],[x,y-.022,z]]});for(let i=0;i<3;i++)grid(rows.map(r=>[r[i],r[i+1]]))}
   // same kind of stay inside the bulwark of the boat deck
   for(let x=-29.2;x<4.6;x+=2.1){if(x>-22&&x<-14.2)continue;const y0=7.92,y1=edgeY(x)-.1,z0=wide(x,y0)-.02,z1=wide(x,y1)-.02;K.solid([[x-.006,y0,z0],[x+.006,y0,z0],[x+.006,y0,z0-.3],[x-.006,y0,z0-.3],[x-.006,y1,z1],[x+.006,y1,z1],[x+.006,y1,z1-.08],[x-.006,y1,z1-.08]],[[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7],[4,5,6,7]],.004,1);K.solid([[x-.04,y0,z0-.3],[x+.04,y0,z0-.3],[x+.04,y0,z0-.312],[x-.04,y0,z0-.312],[x-.04,y1,z1-.08],[x+.04,y1,z1-.08],[x+.04,y1,z1-.092],[x-.04,y1,z1-.092]],[[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7],[4,5,6,7]],.004,1)}});
 // ---- stern ramp door in the transom
 {const y0=.42,y1=4.08,yc=(y0+y1)/2,xs=y=>{const L=[[S0+.59,0],[S0,2.46],[-53.27,3.6],[-53.52,4.99]];let i=1;while(i<3&&L[i][1]<y)i++;const a=L[i-1],b=L[i];return a[0]+(b[0]-a[0])*(y-a[1])/(b[1]-a[1])},W=3.4;
  const n=V.nrm([-(y1-y0),xs(y1)-xs(y0),0]),Y=V.nrm([xs(y1)-xs(y0),y1-y0,0]),X=[0,0,1],o=[(xs(y0)+xs(y1))/2,yc,0],hh=(y1-y0)*1.02,Lh=[[-W/2,-hh/2],[W/2,-hh/2],[W/2,hh/2],[-W/2,hh/2]].map(p=>[p[0],yc+p[1]/1.02]);
  K.cut(key,p=>p[0]<-52&&Math.abs(p[2])<7?[p[2],p[1]]:null,Lh);
  K.at(T.frame([o[0]-.03,o[1],0],X,Y,V.cross(X,Y)),()=>{const L=[[-W/2,-hh/2],[W/2,-hh/2],[W/2,hh/2],[-W/2,hh/2]];K.part('stern_ramp','hull_grey');K.plate([[-W/2-.1,-hh/2-.08],[W/2+.1,-hh/2-.08],[W/2+.1,hh/2+.1],[-W/2-.1,hh/2+.1]],-.06,.022,.012,{holes:[L]});K.part('stern_ramp','rubber_black');well(L,.22,'rubber_black');K.part('stern_ramp','hull_grey',{big:1});K.plate([[-W/2+.03,-hh/2+.03],[W/2-.03,-hh/2+.03],[W/2-.03,hh/2-.03],[-W/2+.03,hh/2-.03]],-.2,-.012,.015,{seg:2});
   K.part('stern_ramp','hull_grey');for(const u of[-1.05,-.35,.35,1.05])K.box(u-.04,u+.04,-hh/2+.2,hh/2-.2,-.014,.035,.012);for(const v of[-1.2,0,1.2])K.box(-W/2+.1,W/2-.1,v-.035,v+.035,-.014,.03,.012);
   K.part('stern_ramp','weapon_grey');for(const u of[-1.35,-.45,.45,1.35]){K.box(u-.13,u+.13,-hh/2-.1,-hh/2+.16,.0,.05,.015);K.cyl([u-.17,-hh/2-.02,.06],[u+.17,-hh/2-.02,.06],.045,12)}for(const s of[-1,1]){K.box(s*1.4-.07,s*1.4+.07,hh/2-.34,hh/2-.16,-.01,.07,.02);K.part('stern_ramp','steel');K.tube(circle(.07,14).map(p=>[s*1.4+p[0],hh/2-.25,.1+p[1]]),.016,6,{closed:1});K.part('stern_ramp','weapon_grey')}});
  // stern mooring openings above the ramp corners
  K.both(()=>K.at(T.frame([xs(3.95)-.012,3.95,4.6],X,Y,V.cross(X,Y)),()=>{K.part('fairlead_slots','steel');const L=rrect(.62,.26,.12,5);K.tube(L.map(p=>[p[0],p[1],.01]),.035,8,{closed:1});K.part('fairlead_slots','rubber_black');K.face(L.map(p=>[p[0],p[1],.012]))}))}
 // underwater fittings kept from the first model are added in arms.js
};
