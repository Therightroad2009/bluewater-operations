// Wheelhouse: walls with real window openings, glass, roof with its brow, bridge wings, and the room inside.
// Outside dimensions come from the first model. No plan of the inside has been published: consoles, chairs and chart table follow common practice for a frigate of this size.
'use strict';
const{V,T,circle,rrect,pt}=require('./kernel.js');
// colours inside, chosen by number: the shader reads the table in ship materials
const C={floor:1,wall:2,ceil:3,desk:4,desk2:5,trim:6,seat:7,steel:8,red:9,black:10,screenA:11,screenB:12,screenC:13,lampOff:14,white:15,wood:16};
module.exports=(K,H)=>{const F=H.F,sym=L=>L.concat(L.slice().reverse().map(p=>[p[0],-p[1]])),ring=(y,L)=>sym(L).map(p=>[p[0],y,p[1]]);
 const I=(tone,fine)=>K.part('bridge_inside','interior',{fine:!!fine}).tone=C[tone];
 const ty=.1;// wall thickness
 // ---- lower wall band
 const A=[[10.12,4.49],[16.79,4.49],[18.93,2.44]];K.part('bridge','hull_grey',{big:1});K.loft(ring(10.61,A),ring(12.2,A),.035,2,{noBottom:1,noTop:1});
 // ---- window band: leans outwards. Walls in order round the front, seen from outside from left to right
 const lo=[[10.12,4.41],[16.74,4.41],[18.83,2.41]],hi=[[10.12,4.50],[16.89,4.50],[19.13,2.49]],y0=12.16,y1=13.10;
 const L0=ring(y0,lo),L1=ring(y1,hi);// corners: 0 aft stbd,1 fwd stbd,2 front stbd,3 front port,4 fwd port,5 aft port
 // small ledge where the leaning band meets the wall below
 K.part('bridge','hull_grey',{big:1});{const W=ring(12.2,A);for(let i=0;i<5;i++)K.face([W[i],W[i+1],V.add(L0[i+1],[0,.045,0]),V.add(L0[i],[0,.045,0])])}
 const panes=[[1.84,2.90,3.00,4.07,4.17,5.23,5.33,6.40],null,null];// measured from the aft corner
 const wall=(a,b,c,d,win)=>{// a,b lower corners (left, right from outside), c,d upper right and left
  const X=V.nrm(V.sub(b,a)),n=V.nrm(V.cross(X,V.sub(d,a))),Y=V.cross(n,X),w=p=>{const q=V.sub(p,a);return[V.dot(q,X),V.dot(q,Y)]},P=[a,b,c,d].map(w);K.at(T.frame(a,X,Y,n),()=>{
   const hs=win.map(([u0,u1,v0,v1])=>rrect(u1-u0,v1-v0,.07,4,(u0+u1)/2,(v0+v1)/2));K.part('bridge','hull_grey',{big:1});K.face(P.map(p=>[p[0],p[1],0]),hs.map(h=>h.map(p=>[p[0],p[1],0])));
   I('wall');K.face(P.map(p=>[p[0],p[1],-ty]).reverse(),hs.map(h=>h.map(p=>[p[0],p[1],-ty])),[0,0,-1]);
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
 wall(L0[0],L0[1],L1[1],L1[0],sideW);wall(L0[1],L0[2],L1[2],L1[1],row(len(1,2),2,.13,.13));wall(L0[2],L0[3],L1[3],L1[2],row(len(2,3),4,.13,.13));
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
  const P=[],Q=[];for(const s of S)for(let k=1;k<6;k++)P.push([s[0],s[k][0],s[k][1]]);const n=5,tri=(a,b,c)=>Q.push([a,b,c]);for(let i=0;i<4;i++)for(let k=0;k<5;k++){const a=i*n+k,b=i*n+(k+1)%n,c=(i+1)*n+(k+1)%n,d=(i+1)*n+k;const nn=V.nrm(V.cross(V.sub(P[d],P[a]),V.sub(P[b],P[a])));if(Math.abs(V.dot(V.sub(P[c],P[a]),nn))<.004)Q.push([a,d,c,b]);else{tri(a,d,c);tri(a,c,b)}}Q.push([0,1,2,3,4]);Q.push([4,3,2,1,0].map(k=>4*n+k));
  K.part('bridge_wings','hull_grey',{big:1});K.solid(P,Q,.03,2)});
 {const L=[[14.78,10.46],[17.62,10.44],[16.24,10.95],[14.82,11.12]],key='bridge_wings|hull_grey|big';K.cut(key,p=>p[2]>4?[p[0],p[1]]:null,L);K.cut(key,p=>p[2]<-4?[p[0],p[1]]:null,L);
  const zo=(x,y)=>{const t=(x-14.2)/2.98,hb=10.26+.04*t,zb=6.05-.16*t,ht=11.38-.48*t,zt=5.54+.04*t;return zb+(zt-zb)*(y-hb)/(ht-hb)},zi=(x,y)=>5.49+(y-10.19)*-.182;
  K.both(()=>{K.part('bridge_wings','hull_grey');const o=L.map(p=>[p[0],p[1],zo(p[0],p[1])+.004]),i=L.map(p=>[p[0],p[1],zi(p[0],p[1])-.004]);for(let k=0;k<4;k++){const j=(k+1)%4;K.face([o[k],o[j],i[j],i[k]].reverse())}const c=[15.9,10.78],q=L.map(p=>[c[0]+(p[0]-c[0])*1.03,c[1]+(p[1]-c[1])*1.08]);
   for(let k=0;k<4;k++){const j=(k+1)%4,a=o[k],b=o[j];K.rod(a,b,.022,8)}K.part('windows','rubber_black');const m=L.map(p=>{const a=zo(...p),b=zi(...p);return[p[0],p[1],a-.05]});for(let k=0;k<4;k++)K.rod(m[k],m[(k+1)%4],.018,6);K.part('windows','window');K.face([m[0],m[1],m[2]]);K.face([m[0],m[2],m[3]])})}
 // floor of the wings already is the deck at 10.66. Side doors from the wheelhouse to the wings
 K.stick([10.95,11.6,6.4],[0,0,-1],()=>F.door(.72,1.72),{both:1,on:['bridge']});K.stick([12.2,11.5,5.0],[0,0,-1],()=>F.handrail(.9),{both:1,on:['bridge']});K.stick([15.2,11.5,5.0],[0,0,-1],()=>F.handrail(2.6),{both:1,on:['bridge']});K.stick([13.6,11.35,5.0],[0,0,-1],()=>F.jbox(.3,.4,.13),{both:1,on:['bridge']});K.stick([9,11.5,3.4],[1,0,0],()=>F.vent(.9,.7),{both:1,on:['bridge']});K.stick([9,11.0,2.65],[1,0,0],()=>F.conduit(2,4),{both:1,on:['bridge']});
 // ================= inside
 const fl=11.0,ce=12.99,xb=11.34;// floor, ceiling, back wall
 const inA=[[xb,4.37],[16.74,4.37],[18.82,2.39]];
 I('floor');K.face(ring(fl,inA));I('ceil');K.face(ring(ce,[[xb,4.38],[16.8,4.38],[18.98,2.42]]).reverse());
 // wall lining below the windows and at the back
 I('wall');{const a=ring(fl,inA),b=ring(12.2,inA);for(let i=0;i<5;i++)K.face([a[i+1],a[i],b[i],b[i+1]])}K.face([[xb,fl,-4.4],[xb,fl,4.4],[xb,ce,4.4],[xb,ce,-4.4]],[],[1,0,0]);
 // joints of the lining panels, skirting
 I('trim',1);for(let z=-3.6;z<=3.7;z+=1.2)K.box(xb,xb+.012,fl+.1,ce,z-.012,z+.012,.003);K.box(xb,xb+.02,fl,fl+.1,-4.37,4.37,.005);K.both(()=>{for(let x=12.2;x<16.6;x+=1.2)K.box(x-.012,x+.012,fl+.1,12.18,4.352,4.37,.003);K.box(xb,16.7,fl,fl+.1,4.345,4.37,.005)});
 // ceiling: panel joints, light fittings (off), cable tray, grab rail
 I('trim',1);for(let x=12.4;x<18.8;x+=1.05){const h=x<16.8?4.36:4.36-(x-16.8)*.9;K.box(x-.008,x+.008,ce-.012,ce,-h,h,.003)}
 I('lampOff');for(const x of[12.9,15.0,17.1])for(const z of[-2.4,0,2.4])K.box(x-.55,x+.55,ce-.05,ce-.002,z-.14,z+.14,.015,2);
 I('steel');K.tube([[17.9,ce-.18,-2.6],[17.9,ce-.18,2.6]],.018,8);for(const z of[-2.4,-1.2,0,1.2,2.4])K.rod([17.9,ce-.18,z],[17.9,ce,z],.012,6);K.both(()=>K.tube([[12.4,ce-.18,3.7],[16.2,ce-.18,3.7],[17.4,ce-.18,2.75]],.018,8,{bend:.2}));
 // ---- forward console: follows the front windows, sloping screens, dark tops
 const desk=(w,o={})=>{// local: u along the desk, y up, z towards the operator; stands with its back at z=0
  I('desk');K.solid([[-w/2,0,.0],[w/2,0,0],[w/2,0,.52],[-w/2,0,.52],[-w/2,.72,.78],[w/2,.72,.78],[w/2,.80,.78],[-w/2,.80,.78],[-w/2,.86,.48],[w/2,.86,.48],[-w/2,1.12,.22],[w/2,1.12,.22],[-w/2,1.12,0],[w/2,1.12,0]],[[3,2,5,4],[4,5,6,7],[7,6,9,8],[8,9,11,10],[10,11,13,12],[12,13,1,0],[0,3,4,7,8,10,12],[1,13,11,9,6,5,2]],.02,2);
  I('desk2');K.box(-w/2+.03,w/2-.03,.06,.66,.555,.575,.008);I('trim',1);for(let u=-w/2+.35;u<w/2-.1;u+=.45)K.box(u-.006,u+.006,.08,.62,.57,.60,.003);
  const sl=Math.atan2(.26,.26);const n=o.screens||1,sw=Math.min(.56,(w-.12)/n-.06);for(let i=0;i<n;i++){const u=(i-(n-1)/2)*(w-.08)/n;K.at(T.move(u,.99,.35),()=>K.at(T.rx(-sl),()=>{I('black');K.box(-sw/2-.025,sw/2+.025,-.155,.17,-.01,.022,.01,2);I(['screenA','screenB','screenC'][(i+(o.s||0))%3]);K.face(rrect(sw,.27,.008,1,0,.008).map(p=>[p[0],p[1],.0235]))}))}
  // keyboard, trackball and rows of switches on the flat part
  for(let i=0;i<n;i++){const u=(i-(n-1)/2)*(w-.08)/n;K.at(T.move(u,.838,.63),()=>K.at(T.rx(-Math.PI/2+.197),()=>{I('black',1);K.box(-.2,.12,-.07,.06,0,.014,.005);I('trim',1);for(let k=0;k<3;k++)K.box(-.185,.105,-.058+k*.038,-.03+k*.038,.012,.019,.003);I('steel',1);K.ball([.19,-.01,.012],.024,10);I('trim',1);for(let k=0;k<6;k++)K.cyl([-.2+k*.05,.1,0],[-.2+k*.05,.1,.018],.011,8)}))}
 };H.desk=desk;
 const put=(x,y,z,yaw,f)=>K.at(mm2(T.move(x,y,z),T.ry(yaw)),f),mm2=(a,b)=>require('./kernel.js').mm(a,b);
 // z of a desk points aft (towards the operator): turn local z to -x
 for(const[z,w,s]of[[-1.62,1.45,0],[0,1.7,1],[1.62,1.45,2]])put(18.55,fl,z,-Math.PI/2,()=>desk(w,{screens:w>1.6?3:2,s}));
 K.both(q=>put(17.02,fl,2.98,-Math.PI/2-.82,()=>desk(1.2,{screens:2,s:1})));
 // helm in the middle: small wheel and two levers
 put(17.62,fl,0,-Math.PI/2,()=>{});I('black');K.at(T.move(17.74,fl+.93,-.02),()=>K.at(T.rz(.9),()=>{K.tube(circle(.13,20).map(p=>[p[0],0,p[1]]),.013,8,{closed:1});for(const a of[0,2.1,4.2])K.rod([0,0,0],[.13*Math.cos(a),0,.13*Math.sin(a)],.009,6);K.cyl([0,-.1,0],[0,.015,0],.026,12)}));K.both(()=>{I('steel');K.box(17.72,17.86,fl+.8,fl+.86,.5,.62,.01,2);I('black');K.rod([17.79,fl+.86,.56],[17.74,fl+1.0,.56],.009,6);K.ball([17.74,fl+1.01,.56],.026,10)});
 // overhead panel with repeaters above the front windows
 I('desk');K.box(18.55,18.86,ce-.24,ce-.01,-1.9,1.9,.02,2);for(let i=0;i<6;i++){const z=-1.5+i*.6;K.at(T.frame([18.548,ce-.125,z],[0,0,1],[0,1,0],[-1,0,0]),()=>{I('black');K.cyl([0,0,0],[0,0,.02],.085,20,{e:.004});I('screenC');K.face(circle(.07,20).map(p=>[p[0],p[1],.0215]))})}
 // ---- chairs
 const chair=(x,z,yaw=0)=>K.at(mm2(T.move(x,fl,z),T.ry(yaw)),()=>{I('steel');K.cyl([0,0,0],[0,.03,0],.24,20);K.cyl([0,.02,0],[0,.62,0],.05,14);K.tube(circle(.17,16).map(p=>[p[0],.3,p[1]]),.012,6,{closed:1});I('seat');K.box(-.25,.25,.6,.72,-.26,.26,.05,3);K.at(T.move(-.22,.72,0),()=>K.at(T.rz(.16),()=>{K.box(-.055,.055,.0,.68,-.24,.24,.05,3);K.box(-.05,.05,.7,.9,-.15,.15,.045,3)}));for(const s of[-1,1]){I('steel');K.rod([-.12,.66,s*.28],[-.12,.92,s*.28],.012,6);I('seat');K.box(-.16,.2,.91,.95,s*.29-.035,s*.29+.035,.015,2)}});
 chair(16.55,-1.62);chair(16.5,1.62);chair(16.62,0);chair(15.75,3.55);
 // ---- middle: tactical table with two flat displays; at the back chart table and equipment racks
 put(14.35,fl,0,0,()=>{I('desk');K.loft([[-.45,.0,.75],[.45,0,.75],[.45,0,-.75],[-.45,0,-.75]],[[-.6,.86,.95],[.6,.86,.95],[.6,.86,-.95],[-.6,.86,-.95]],.03,2);I('black');K.box(-.56,.56,.86,.895,-.91,.91,.01,2);for(const s of[-1,1]){I(s>0?'screenA':'screenB');K.face([[-.42,.897,s*.45+.36],[.42,.897,s*.45+.36],[.42,.897,s*.45-.36],[-.42,.897,s*.45-.36]])}I('steel');K.tube([[-.66,.8,-1],[.66,.8,-1],[.66,.8,1],[-.66,.8,1]],.014,8,{closed:1})});
 I('desk2');K.box(xb+.02,xb+.98,fl,fl+.9,-4.0,-2.15,.02,2);I('wood');K.box(xb+.02,xb+1.02,fl+.9,fl+.935,-4.04,-2.11,.008,2);I('white');K.box(xb+.16,xb+.86,fl+.936,fl+.939,-3.65,-2.6,.001);I('trim',1);for(let k=0;k<5;k++)K.box(xb+.98,xb+.99,fl+.1+k*.15,fl+.235+k*.15,-3.95,-2.2,.004);I('black');K.tube([[xb+.05,fl+.94,-2.3],[xb+.05,fl+1.4,-2.3],[xb+.35,fl+1.45,-2.5]],.01,6,{bend:.1});
 for(let k=0;k<4;k++){const z=.9+k*.72;I('desk2');K.box(xb+.02,xb+.62,fl,fl+1.75,z,z+.68,.015,2);I('black');K.box(xb+.6,xb+.632,fl+1.12,fl+1.6,z+.07,z+.61,.006);I(['screenB','screenC','screenA','screenC'][k]);K.face([[xb+.6335,fl+1.16,z+.1],[xb+.6335,fl+1.56,z+.1],[xb+.6335,fl+1.56,z+.58],[xb+.6335,fl+1.16,z+.58]],[],[1,0,0]);I('trim',1);for(let j=0;j<6;j++)K.box(xb+.612,xb+.63,fl+.14+j*.15,fl+.25+j*.15,z+.07,z+.61,.003)}
 // door in the back wall, fire extinguishers, telephones, handrail
 I('trim');K.at(T.frame([xb,fl+.95,-.9],[0,0,-1],[0,1,0],[1,0,0]),()=>{K.plate(rrect(.86,1.86,.05,3),0,.03,.008,{holes:[rrect(.76,1.76,.04,3)]});I('desk2');K.plate(rrect(.74,1.74,.04,3),0,.022,.006);I('steel',1);K.cyl([.28,-.02,.02],[.28,-.02,.07],.015,8);K.rod([.28,-.02,.07],[.17,-.02,.07],.011,6)});
 K.both(s=>{I('red');K.cyl([12.3,fl+.12,4.25],[12.3,fl+.6,4.25],.075,16,{e:.03});I('black',1);K.cyl([12.3,fl+.6,4.25],[12.3,fl+.7,4.25],.02,8);K.tube([[12.3,fl+.68,4.25],[12.38,fl+.66,4.22],[12.4,fl+.4,4.2]],.012,6,{bend:.05});I('steel');K.tube([[12.7,fl+1.04,4.3],[12.7,fl+1.04,4.24],[16.4,fl+1.04,4.24],[16.4,fl+1.04,4.3]],.016,8,{bend:.05});I('black',1);K.box(13.2,13.3,fl+.72,fl+.95,4.28,4.36,.015,2)});
};
