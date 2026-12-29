// Wheelhouse from outside: walls with real window openings, glass, roof with its brow, bridge wings. Dimensions come from the first model.
// The room inside is a model of its own: tools/bridge-room.
'use strict';
const{V,T,rrect}=require('./kernel.js');
module.exports=(K,H)=>{const F=H.F,sym=L=>L.concat(L.slice().reverse().map(p=>[p[0],-p[1]])),ring=(y,L)=>sym(L).map(p=>[p[0],y,p[1]]);
 const ty=.1;// wall thickness
 // ---- lower wall band
 const A=[[10.12,4.49],[16.79,4.49],[18.93,2.44]];K.part('bridge','hull_grey',{big:1});K.loft(ring(10.61,A),ring(12.2,A),.035,2,{noBottom:1,noTop:1});
 // ---- window band: leans outwards. Walls in order round the front, seen from outside from left to right
 const lo=[[10.12,4.41],[16.74,4.41],[18.83,2.41]],hi=[[10.12,4.50],[16.89,4.50],[19.13,2.49]],y0=12.16,y1=13.10;
 const L0=ring(y0,lo),L1=ring(y1,hi);// corners: 0 aft stbd,1 fwd stbd,2 front stbd,3 front port,4 fwd port,5 aft port
 // small ledge where the leaning band meets the wall below
 K.part('bridge','hull_grey',{big:1});{const W=ring(12.2,A);for(let i=0;i<5;i++)K.face([W[i],W[i+1],V.add(L0[i+1],[0,.045,0]),V.add(L0[i],[0,.045,0])])}
 const wall=(a,b,c,d,win)=>{// a,b lower corners (left, right from outside), c,d upper right and left
  const X=V.nrm(V.sub(b,a)),n=V.nrm(V.cross(X,V.sub(d,a))),Y=V.cross(n,X),w=p=>{const q=V.sub(p,a);return[V.dot(q,X),V.dot(q,Y)]},P=[a,b,c,d].map(w);K.at(T.frame(a,X,Y,n),()=>{
   const hs=win.map(([u0,u1,v0,v1])=>rrect(u1-u0,v1-v0,.07,4,(u0+u1)/2,(v0+v1)/2));K.part('bridge','hull_grey',{big:1});K.face(P.map(p=>[p[0],p[1],0]),hs.map(h=>h.map(p=>[p[0],p[1],0])));
   win.forEach(([u0,u1,v0,v1],k)=>{const uc=(u0+u1)/2,vc=(v0+v1)/2,W=u1-u0,Hh=v1-v0,R=(g,r)=>rrect(W-2*g,Hh-2*g,Math.max(.02,r-g),4,uc,vc);
    // reveal, outer frame of bolted flat bar, rubber seal, pane
    K.part('bridge','hull_grey');const h=hs[k];for(let i=0;i<h.length;i++){const p=h[i],q=h[(i+1)%h.length];K.face([[p[0],p[1],0],[q[0],q[1],0],[q[0],q[1],-ty],[p[0],p[1],-ty]].reverse())}
    K.plate(R(-.035,.07),0,.012,.004,{holes:[R(.0,.07)]});K.part('windows','rubber_black');K.plate(R(.0,.07),-.034,-.012,.005,{holes:[R(.024,.07)]});K.plate(R(.0,.07).map(p=>[p[0],p[1]]),-.062,-.05,.004,{holes:[R(.024,.07)]});
    K.part('windows','window');K.face(R(.012,.07).map(p=>[p[0],p[1],-.028]));
    // what a person outside sees through the opposite pane: only visible from inside the room
    K.part('windows','window_in');K.face(R(.012,.07).map(p=>[p[0],p[1],-.045]).reverse(),[],[0,0,-1]);
    // wiper: motor housing above, arm and blade resting on the glass
    if(W>.9){K.part('windows','weapon_grey',{fine:1});K.box(uc-.07,uc+.07,v1+.0,v1+.075,.0,.075,.014,2);K.part('windows','metal_dark',{fine:1});K.rod([uc,v1+.01,.05],[uc-.2,vc+.02,-.004],.008,6);K.rod([uc-.2-.03,vc+.24,-.012],[uc-.2+.03,vc-.2,-.012],.007,6)}})})};
 const row=(L,n,m0,m1)=>{const o=[],g=.1,w=(L-m0-m1-(n-1)*g)/n;for(let i=0;i<n;i++)o.push([m0+i*(w+g),m0+i*(w+g)+w,.15,.81]);return o};
 const len=(i,j)=>V.len(V.sub(L0[j],L0[i]));
 // starboard side: from outside the bow is on the right
 const sideW=[[1.84,2.90],[3.0,4.07],[4.17,5.23],[5.33,6.40]].map(q=>[q[0],q[1],.15,.81]);
 wall(L0[0],L0[1],L1[1],L1[0],sideW);wall(L0[1],L0[2],L1[2],L1[1],row(len(1,2),2,.13,.13));{const L=len(2,3),g=.14,m=.13,c=1.08,w=(L-2*m-2*g-c)/2;wall(L0[2],L0[3],L1[3],L1[2],[[m,m+w],[m+w+g,m+w+g+c],[L-m-w,L-m]].map(q=>[...q,.15,.81]))}// two wide panes and a narrow one in the middle, as in the photograph
 wall(L0[3],L0[4],L1[4],L1[3],row(len(3,4),2,.13,.13));const Ls=len(4,5);wall(L0[4],L0[5],L1[5],L1[4],sideW.map(q=>[Ls-q[1],Ls-q[0],q[2],q[3]]).reverse());
 K.part('bridge','hull_grey');for(let i=1;i<5;i++)K.rod(L0[i],L1[i],.03,10,{open:1});
 // back wall
 K.part('bridge','hull_grey',{big:1});K.face([[10.12,10.61,-4.49],[10.12,10.61,4.49],[10.12,13.1,4.49],[10.12,13.1,-4.49]].map(p=>p),[],[-1,0,0]);
 // ---- roof: brow with a drip edge, sloping parapet, deck
 const Bq=[[9.52,5.36],[16.74,5.36],[19.93,2.54]],Bw=[[9.56,5.4],[16.79,5.4],[20.02,2.57]],Bt=[[9.81,5.08],[16.44,5.08],[19.28,2.19]];
 K.part('bridge','hull_grey',{big:1});{const inn=ring(12.97,[[10.0,4.46],[16.84,4.46],[19.06,2.44]]),o=ring(12.97,Bq);for(let i=0;i<6;i++){const j=(i+1)%6;K.face([o[j],o[i],inn[i],inn[j]],[],[0,-1,0])}}
 K.tower([ring(12.97,Bq),ring(13.07,Bw),ring(13.71,Bt)],.025,2,{noBottom:1,noTop:1});K.part('bridge','deck_grey',{big:1});K.face(ring(13.72,Bt));K.part('bridge','hull_grey');K.sweep(ring(13.72,Bt).slice(0,5).concat([ring(13.72,Bt)[5]]).reverse(),[[-.02,-.02],[-.02,.05],[-.0,.065],[.02,.05],[.03,-.02]].reverse().map(p=>p));
 {const e=ring(12.955,[[9.6,5.3],[16.7,5.3],[19.85,2.5]]);K.sweep(e.slice().reverse(),[[0,.02],[0,-.03],[.012,-.03],[.012,.02]].reverse())}// drip edge
 F.rail([[9.95,13.72,4.95],[16.35,13.72,4.95],[19.12,13.72,2.12],[19.12,13.72,-2.12],[16.35,13.72,-4.95],[9.95,13.72,-4.95]],{h:.95,step:1.4});
 // ---- bridge wings: open walk outside the wheelhouse behind a high screen with a window
 K.both(()=>{const S=[[8.12,[10.09,5.59],[10.18,5.59],[11.65,5.32],[11.65,5.21],[10.09,5.50]],[8.52,[10.09,6.01],[10.18,6.01],[11.63,5.46],[11.63,5.21],[10.09,5.50]],[14.2,[10.17,6.04],[10.26,6.05],[11.38,5.54],[11.38,5.26],[10.17,5.49]],[17.18,[10.21,5.89],[10.30,5.89],[10.90,5.58],[10.90,5.37],[10.21,5.49]],[19.18,[10.24,5.59],[10.325,5.6],[10.36,5.59],[10.36,5.49],[10.24,5.50]]];
  // the screen is a body of five outlines from aft to forward
  const P=[],Q=[];for(const s of S)for(let k=1;k<6;k++)P.push([s[0],s[k][0],s[k][1]]);const n=5;for(let i=0;i<4;i++)for(let k=0;k<5;k++){const a=i*n+k,b=i*n+(k+1)%n,c=(i+1)*n+(k+1)%n,d=(i+1)*n+k;const nn=V.nrm(V.cross(V.sub(P[d],P[a]),V.sub(P[b],P[a])));if(Math.abs(V.dot(V.sub(P[c],P[a]),nn))<.004)Q.push([a,d,c,b]);else Q.push(Object.assign([a,d,c,b],{bent:true}))}Q.push([0,1,2,3,4]);Q.push([4,3,2,1,0].map(k=>4*n+k));
  K.part('bridge_wings','hull_grey',{big:1});K.solid(P,Q,.03,2)});
 {const L=[[14.78,10.46],[17.62,10.44],[16.24,10.95],[14.82,11.12]],key='bridge_wings|hull_grey|big';K.cut(key,p=>p[2]>4?[p[0],p[1]]:null,L);K.cut(key,p=>p[2]<-4?[p[0],p[1]]:null,L);
  const zo=(x,y)=>{const t=(x-14.2)/2.98,hb=10.26+.04*t,zb=6.05-.16*t,ht=11.38-.48*t,zt=5.54+.04*t;return zb+(zt-zb)*(y-hb)/(ht-hb)},zi=(x,y)=>5.49+(y-10.19)*-.182;
  K.both(()=>{K.part('bridge_wings','hull_grey');const o=L.map(p=>[p[0],p[1],zo(p[0],p[1])+.004]),i=L.map(p=>[p[0],p[1],zi(p[0],p[1])-.004]);for(let k=0;k<4;k++){const j=(k+1)%4;K.face([o[k],o[j],i[j],i[k]].reverse())}const c=[15.9,10.78],q=L.map(p=>[c[0]+(p[0]-c[0])*1.03,c[1]+(p[1]-c[1])*1.08]);
   for(let k=0;k<4;k++){const j=(k+1)%4,a=o[k],b=o[j];K.rod(a,b,.022,8)}K.part('windows','rubber_black');const m=L.map(p=>[p[0],p[1],zo(...p)-.05]);/* the pane is one flat sheet: its fourth corner moves into the plane of the others */{const n=V.cross(V.sub(m[1],m[0]),V.sub(m[3],m[0]));m[2][2]=m[0][2]-(n[0]*(m[2][0]-m[0][0])+n[1]*(m[2][1]-m[0][1]))/n[2]}for(let k=0;k<4;k++)K.rod(m[k],m[(k+1)%4],.018,6);K.part('windows','window');K.face(m)})}
 // floor of the wings already is the deck at 10.66. Side doors from the wheelhouse to the wings
 K.stick([10.95,11.6,6.4],[0,0,-1],()=>F.door(.72,1.72),{both:1,on:['bridge']});K.stick([12.2,11.5,5.0],[0,0,-1],()=>F.handrail(.9),{both:1,on:['bridge']});K.stick([15.2,11.5,5.0],[0,0,-1],()=>F.handrail(2.6),{both:1,on:['bridge']});K.stick([13.6,11.35,5.0],[0,0,-1],()=>F.jbox(.3,.4,.13),{both:1,on:['bridge']});K.stick([9,11.5,3.4],[1,0,0],()=>F.vent(.9,.7),{both:1,on:['bridge']});K.stick([9,11.0,2.65],[1,0,0],()=>F.conduit(2,4),{both:1,on:['bridge']});
};
