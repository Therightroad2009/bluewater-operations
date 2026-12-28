// THE INSIDE OF THE WHEELHOUSE as a model of its own, fine enough to stand in. Outside walls, glass and roof belong to tools/ship-model/bridge.js.
// The forward half (windows, console, displays, instrument box, ceiling, chairs, mats) follows a photograph supplied by Alcon; sizes are estimated from that picture.
// The aft half (tactical table, chart table, racks, door, grab rails) is not in the picture and follows common practice. Axes as for the ship: x forward, y up, z to starboard, metres.
// Besides the mesh it gives: screens (place, size and name of every display, for pages now and controls later), prints (dials, legends, paper), nodes (parts that move) and walls to walk against.
'use strict';
const{V,T,circle,rrect,pt,dirM,mm}=require('../ship-model/kernel.js'),TN=require('./tones.js').id;
module.exports=K=>{const screens=[],prints=[],nodes=[],blocks=[],lamps=[];
 // part: where the triangles go. tone: surface. fine: small thing, light kept at its points; else it gets a place in the light map
 let where='room';const I=(tone,fine)=>{if(TN[tone]===undefined)throw Error('no surface '+tone);K.part(where,'interior',{fine:!!fine||where!=='room'}).tone=TN[tone]};
 const node=(id,axis,f)=>{const o=pt(K.m,[0,0,0]),a=V.nrm(dirM(K.m,axis)),w=where;nodes.push({id,o,a});where='node:'+id;f();where=w};
 const put=(x,y,z,yaw,f)=>K.at(mm(T.move(x,y,z),T.ry(yaw)),f),fr=(o,X,Y,f)=>K.at(T.frame(o,V.nrm(X),V.nrm(Y),V.cross(V.nrm(X),V.nrm(Y))),f);
 // printed picture: w x h metres, k points for one millimetre on the print sheet
 const print=(id,w,h,x,y,z,k=3,round=0)=>{I('print',1);const p=K.cur,a=p.d.length/2,L=round?circle(w/2,40,x,y):[[x-w/2,y-h/2],[x+w/2,y-h/2],[x+w/2,y+h/2],[x-w/2,y+h/2]];K.face(L.map(q=>[q[0],q[1],z]),[],[0,0,1]);prints.push({id,w:Math.round(w*1000*k),h:Math.round(h*1000*k),part:p,at:a,uv:L.map(q=>[(q[0]-x)/w+.5,(q[1]-y)/h+.5])})};
 // display: frame with a lip, the picture 5 mm behind it. group: several quads on one page, u0..u1 of its width
 const screen=(id,w,h,o={})=>{const b=o.b===undefined?.026:o.b,t=o.t||.016;I(o.frame||'black');K.plate(rrect(w+2*b,h+2*b,.012,3,o.x||0,o.y||0),0,t,.004,{seg:2,holes:[rrect(w,h,.003,1,o.x||0,o.y||0)]});
  screens.push({id:o.group||id,w,h,u0:o.u0||0,u1:o.u1===undefined?1:o.u1,o:pt(K.m,[o.x||0,o.y||0,t-.005]),X:V.nrm(dirM(K.m,[1,0,0])),Y:V.nrm(dirM(K.m,[0,1,0]))})};
 const screw=(x,y,z=0)=>{I('steel',1);K.lathe([[.0035,0],[.0032,.0012],[0,.0016]],8,[x,y,z],[0,0,1])};
 const button=(x,y,w,h,t='key',z=0,d=.006)=>{I(t,1);K.plate(rrect(w,h,Math.min(w,h)*.2,2,x,y),z,z+d,.0014)},round=(x,y,r,t='key',z=0,d=.007)=>{I('black',1);K.lathe([[r+.004,0],[r+.004,.003],[r+.001,.004]],16,[x,y,z],[0,0,1]);I(t,1);K.lathe([[r,0],[r,d-.0015],[r-.0015,d],[0,d+.0006]],16,[x,y,z],[0,0,1])};
 const knob=(x,y,r,z=0,a=0)=>{I('black',1);K.lathe([[r*1.25,0],[r*1.25,.003],[r,.004],[r*.94,.018],[r*.86,.02],[0,.0205]],20,[x,y,z],[0,0,1]);I('white',1);K.at(mm(T.move(x,y,z+.0207),T.rz(a)),()=>K.face([[-.0009,r*.2,0],[.0009,r*.2,0],[.0009,r*.85,0],[-.0009,r*.85,0]],[],[0,0,1]))};
 const toggle=(x,y,up=1,z=0)=>{I('chrome',1);K.lathe([[.006,0],[.006,.003],[.0035,.0045],[.0035,.006]],10,[x,y,z],[0,0,1]);K.cyl([x,y,z+.005],[x,y+up*.007,z+.02],.0022,8,{r2:.0032})};

 const fl=11.0,ce=12.99,xb=11.34,ty=.1,inA=[[xb,4.37],[16.74,4.37],[18.82,2.39]],ringZ=(y,L)=>L.concat(L.slice().reverse().map(p=>[p[0],-p[1]])).map(p=>[p[0],y,p[1]]);
 // ================= shell
 // floor covering, under it nothing. Dark studded mats where people stand, held by light strips as in the photograph
 I('floor');K.face(ringZ(fl,inA));I('dark',1);K.face(ringZ(fl-.006,[[xb-.05,4.42],[16.76,4.42],[18.87,2.41]]),[],[0,1,0]);
 const mat=L=>{I('mat');K.at(T.frame([0,fl,0],[0,0,1],[1,0,0],[0,1,0]),()=>K.plate(L.map(p=>[p[1],p[0]]),0,.009,.004,{seg:2}))};
 for(const s of[-1,1])mat([[15.62,s*1.03],[18.0,s*1.03],[18.0,s*2.28],[17.0,s*3.42],[15.62,s*3.42]].slice()[s>0?'slice':'reverse']());mat([[15.62,-.87],[17.1,-.87],[17.1,.87],[15.62,.87]].reverse());
 I('steel');for(const z of[-.95,.95])K.box(15.56,18.05,fl,fl+.011,z-.022,z+.022,.004,2);K.box(15.54,15.585,fl,fl+.011,-3.46,3.46,.004,2);for(const z of[-.95,.95])for(let x=15.8;x<18;x+=.44){I('steel',1);K.lathe([[.006,0],[.005,.0015],[0,.002]],10,[x,fl+.011,z],[0,1,0])}
 // walls: panels with 6 mm joints on a dark ground, skirting, cover strips
 const wallRun=(a,b,y0,y1,n,o={})=>{const X=V.nrm(V.sub(b,a)),L=V.len(V.sub(b,a));fr([a[0],0,a[2]],X,[0,1,0],()=>{I('dark');K.face([[-.03,y0-.1,-.006],[L+.03,y0-.1,-.006],[L+.03,y1+.03,-.006],[-.03,y1+.03,-.006]],[],[0,0,1]);const w=L/n;for(let i=0;i<n;i++){if(o.skip&&o.skip(i))continue;I('wall');K.plate(rrect(w-.006,y1-y0-.006,.004,1,(i+.5)*w,(y0+y1)/2),-.006,.006,.003);for(const sx of[-1,1])for(const sy of[.12,.5,.88])screw((i+.5)*w+sx*(w/2-.035),y0+(y1-y0)*sy,.006)}
   I('frame');K.plate(rrect(L,.1,.004,1,L/2,y0-.05),-.004,.014,.005,{seg:2});I('rubber',1);K.box(0,L,y0-.1,y0-.092,.012,.02,.003)})};
 const q=ringZ(0,inA),runs=[[q[1],q[0],4],[q[2],q[1],2],[q[3],q[2],4],[q[4],q[3],2],[q[5],q[4],4]];// 0 stbd side, seen from inside from bow to stern
 for(const[a,b,n]of runs)wallRun(a,b,fl+.1,12.14,n);
 // back wall, with the opening of the door left free at port of the middle
 const zb0=-4.37,zb1=4.37,panelB=(z0,z1,n)=>wallRun([xb,0,z1],[xb,0,z0],fl+.1,ce,n);panelB(-.46,zb1,4);panelB(zb0,-1.34,3);
 fr([xb,0,-.46],[0,0,-1],[0,1,0],()=>{I('wall');K.plate(rrect(.876,ce-fl-1.963,.004,1,.44,(ce+fl+1.957)/2),-.006,.006,.003);
  // plating behind the door frame, whose corners are round, and dark ground behind the whole wall, so that no joint lets the daylight through
  K.face([[-.01,fl,-.004],[.89,fl,-.004],[.89,fl+1.97,-.004],[-.01,fl+1.97,-.004]],[rrect(.80,1.84,.1,5,.44,fl+1).map(p=>[...p,-.004])],[0,0,1]);I('dark',1);K.face([[-4.9,fl-.02,-.014],[4.1,fl-.02,-.014],[4.1,ce+.03,-.014],[-4.9,ce+.03,-.014]],[],[0,0,1])});
 // door: steel frame, leaf with a round window, six hinges and dogs, a lever, a step
 fr([xb,fl,-.9],[0,0,-1],[0,1,0],()=>{const D=(w,h,r,n=5)=>rrect(w,h,r,n,0,1.0);I('frame');K.plate(D(.88,1.92,.13),-.004,.03,.008,{seg:2,holes:[D(.74,1.78,.09)]});I('rubber');K.plate(D(.75,1.79,.095),0,.012,.003,{holes:[D(.70,1.74,.075)]});
  I('wall');K.plate(D(.73,1.77,.085),.0,.026,.007,{seg:2,holes:[circle(.13,28,0,1.42)]});I('steel');K.lathe([[.128,.0],[.128,.034],[.137,.038],[.158,.034],[.16,.026]],36,[0,1.42,0],[0,0,1]);for(let i=0;i<8;i++){const a=i/8*6.2832;screw(.147*Math.cos(a),1.42+.147*Math.sin(a),.036)}I('black');K.face(circle(.129,28,0,1.42).map(p=>[p[0],p[1],.012]),[],[0,0,1]);
  I('steel',1);for(const y of[.35,1.0,1.65]){K.cyl([-.385,y-.06,.038],[-.385,y+.06,.038],.012,12);K.box(-.385,-.30,y-.035,y+.035,.026,.036,.003,1);for(const s of[-1,1])screw(-.32,y+s*.02,.036)}for(const y of[.45,1.0,1.55]){K.lathe([[.026,.024],[.026,.036],[.016,.044],[.016,.054],[0,.056]],16,[.31,y,0],[0,0,1]);K.box(.30,.40,y-.012,y+.012,.044,.056,.004,1)}
  I('chrome',1);K.lathe([[.034,.026],[.034,.032],[.014,.036],[.014,.07],[0,.071]],18,[.24,.98,0],[0,0,1]);K.tube([[.24,.98,.066],[.20,.98,.07],[.09,.98,.066]],.011,10,{bend:.03});K.ball([.09,.98,.066],.0112,10);
  I('steel');K.box(-.37,.37,.0,.05,.0,.05,.006,2);print('door',.2,.05,0,1.70,.0265,3)});
 // ceiling: metal strips 0.3 m wide laid athwartships with open joints, two narrow strips lengthwise, dark ground above
 const half=x=>x<16.8?4.36:4.36-(x-16.8)*.9;I('dark');K.at(T.frame([0,ce+.013,0],[1,0,0],[0,0,1],[0,-1,0]),()=>{K.face([[xb-.03,-4.46,0],[16.87,-4.46,0],[19.07,-2.48,0],[19.07,2.48,0],[16.87,4.46,0],[xb-.03,4.46,0]],[],[0,0,1]);
  for(let x=xb;x<18.95;x+=.3){const a=x+.004,b=Math.min(x+.296,18.96),e=[[-9,-1.624],[-1.616,-1.544],[-1.536,1.536],[1.544,1.616],[1.624,9]];for(const[u,v]of e){const lo=t=>Math.max(u,-half(t)),hi=t=>Math.min(v,half(t));if(hi(b)-lo(b)<.02)continue;const L=[[a,lo(a)],[b,lo(b)],[b,hi(b)],[a,hi(a)]];I('ceil');K.plate(L,0,.013,.003,{seg:1})}}});
 // recessed lamps, loudspeakers, air outlet
 const down=(x,z,f)=>K.at(T.frame([x,ce,z],[1,0,0],[0,0,1],[0,-1,0]),f);
 const lamp=(x,z,r=.085)=>{lamps.push([x,z,r]);down(x,z,()=>{I('white');K.lathe([[r+.028,0],[r+.027,.006],[r+.012,.011],[r+.002,.009],[r-.004,.002]],36,[0,0,0],[0,0,1]);I('chrome',1);K.lathe([[r-.002,.004],[r-.010,.0005]],32,[0,0,0],[0,0,1]);I('lamp',1);K.lathe([[r-.009,.001],[r*.6,.004],[0,.005]],28,[0,0,0],[0,0,1])})};
 for(const x of[12.45,14.25,16.05])for(const z of[-3.1,-.77,.77,3.1])lamp(x,z);for(const z of[-2.15,2.15])lamp(17.7,z);
 for(const[x,z]of[[15.45,-2.3],[15.45,2.3],[13.35,0],[17.1,-3.0],[17.1,3.0]])down(x,z,()=>{I('white');K.lathe([[.11,0],[.109,.006],[.098,.012],[.09,.010]],32,[0,0,0],[0,0,1]);I('black',1);K.lathe([[.091,.006],[0,.012]],32,[0,0,0],[0,0,1]);I('frame',1);for(const k of[.2,.4,.6,.8,.97])K.tube(circle(.088*k,28).map(p=>[p[0],p[1],.0125-.006*k]),.0016,5,{closed:1});for(let i=0;i<12;i++){const a=i/12*6.2832;K.rod([.018*Math.cos(a),.018*Math.sin(a),.0125],[.088*Math.cos(a),.088*Math.sin(a),.007],.0011,4)}});
 down(16.75,0,()=>{I('frame');for(const w of[.29,.235,.18,.125,.07]){const L=k=>rrect(2*k,2*k,.008,1);K.plate(L(w),0,.02,.003,{holes:[L(w-.012)]});K.plate(L(w-.012),.0,.007,.002,{holes:[L(w-.034)]})}I('dark',1);K.face(rrect(.56,.56,.01,1).map(p=>[p[0],p[1],.0006]),[],[0,0,1])});
 // grab rails below the ceiling, along the ship on both sides of the middle: common on bridges
 K.both(()=>{I('steel');K.tube([[12.6,ce,1.05],[12.6,ce-.11,1.05],[16.0,ce-.11,1.05],[16.0,ce,1.05]],.016,12,{bend:.05});I('steel',1);for(const x of[12.6,13.75,14.9,16.0]){K.lathe([[.036,0],[.036,.005],[.02,.01]],18,[x,ce,1.05],[0,-1,0]);if(x>12.7&&x<15.9)K.cyl([x,ce,1.05],[x,ce-.1,1.05],.011,10)}});
 // ---- window band: lining, rounded frame and rubber round each pane. The same division as outside
 {const lo=[[10.12,4.41],[16.74,4.41],[18.83,2.41]],hi=[[10.12,4.50],[16.89,4.50],[19.13,2.49]],L0=ringZ(12.16,lo),L1=ringZ(13.10,hi),len=(i,j)=>V.len(V.sub(L0[j],L0[i])),row=(l,n,m)=>Array.from({length:n},(_,i)=>{const w=(l-2*m-(n-1)*.1)/n;return[m+i*(w+.1),m+i*(w+.1)+w]}),side=[[1.84,2.9],[3,4.07],[4.17,5.23],[5.33,6.4]],f=len(2,3),fw=(f-.26-.28-1.08)/2,s=len(4,5);
  [side,row(len(1,2),2,.13),[[.13,.13+fw],[.27+fw,1.35+fw],[f-.13-fw,f-.13]],row(len(3,4),2,.13),side.map(p=>[s-p[1],s-p[0]]).reverse()].forEach((win,i)=>{const a=L0[i],b=L0[i+1],c=L1[i+1],d=L1[i],X=V.nrm(V.sub(b,a)),n=V.nrm(V.cross(X,V.sub(d,a))),Y=V.cross(n,X),w=p=>{const e=V.sub(p,a);return[-V.dot(e,X),V.dot(e,Y)]};
   K.at(T.frame(a,V.mul(X,-1),Y,V.mul(n,-1)),()=>{const P=[b,a,d,c].map(w),H=win.map(([u,v])=>[-(u+v)/2,.48,v-u,.66]);I('wall');K.face(P.map(p=>[p[0],p[1],ty]),H.map(h=>rrect(h[2],h[3],.07,6,h[0],h[1]).map(p=>[p[0],p[1],ty])),[0,0,1]);
    for(const h of H){// lining of the opening: from the frame through the wall to the rubber of the pane
     I('frame',1);{const e=rrect(h[2]-.004,h[3]-.004,.068,8,h[0],h[1]);for(let k=0;k<e.length;k++){const p=e[k],q=e[(k+1)%e.length];if(Math.hypot(p[0]-q[0],p[1]-q[1])>1e-5)K.face([[p[0],p[1],0],[p[0],p[1],ty+.009],[q[0],q[1],ty+.009],[q[0],q[1],0]])}}
     I('frame');K.plate(rrect(h[2]+.056,h[3]+.056,.098,8,h[0],h[1]),ty,ty+.013,.005,{seg:2,holes:[rrect(h[2]-.004,h[3]-.004,.068,8,h[0],h[1])]});for(let k=0;k<4;k++)for(const s_ of[-1,1])screw(h[0]+(k-1.5)*h[2]*.27,h[1]+s_*(h[3]/2+.013),ty+.012)}
    // roller sunscreen: housing over the upper edge of each pane, end caps, a slim guide at each side. The film and its bar move: game/ship/bridge/shades.js, the same numbers there
    for(const h of H){const W=h[2]/2+.026,x=h[0],t=h[1];I('frame',1);K.box(x-W,x+W,t+.278,t+.349,ty+.013,ty+.070,.016,4);I('black',1);for(const e of[-1,1]){K.box(x+e*W-(e>0?0:.007),x+e*W+(e>0?.007:0),t+.274,t+.351,ty+.012,ty+.074,.004,2);K.box(x+e*(W-.004)-.0045,x+e*(W-.004)+.0045,t-.352,t+.278,ty+.012,ty+.031,.002,1)}I('rubber',1);K.box(x-W+.01,x+W-.01,t+.2745,t+.2785,ty+.018,ty+.038,.001,1)}
    // strip that covers the joint between the window band and the panels below
    I('frame');K.plate([[P[0][0],-.05],[P[1][0],-.05],[P[1][0],.05],[P[0][0],.05]],ty-.03,ty+.012,.005,{seg:2})})});
  I('wall');for(let i=1;i<5;i++){const m=[0,1].map(k=>{const p=(k?L1:L0)[i];return[p[0]-(Math.abs(p[2])<3?.125:.06),p[1],p[2]-Math.sign(p[2])*(Math.abs(p[2])<3?.05:.125)]});K.rod(m[0],m[1],.03,16,{open:1})}}

 // ================= forward: console
 const CP=[[16.86,fl,-4.24],[18.77,fl,-2.37],[18.77,fl,2.37],[16.86,fl,4.24]],S0=[.13,1.15],S1=[.53,.875],arc=(c,r,a0,a1,n)=>Array.from({length:n+1},(_,i)=>{const a=a0+(a1-a0)*i/n;return[c[0]+r*Math.cos(a),c[1]+r*Math.sin(a)]});
 const PF={dash:[[0,1.155],[.112,1.163],[.122,1.16],S0,S1],work:[S1,[.545,.866],[.56,.862],...arc([.842,.828],.022,1.55,-1.2,6),[.835,.79],[.74,.79]],front:[[.74,.79],[.66,.74],[.62,.12]],dark:[[.62,.12],[.57,.1],[.57,0]]};
 for(const k in PF){I(k);K.sweep(CP,PF[k],false,true)}
 {const all=[[0,0],...PF.dash,...PF.work.slice(1),...PF.front.slice(1),...PF.dark.slice(1)];K.both(()=>{const d=V.nrm(V.sub(CP[2],CP[3])),t=-d[2]<0?1:-1,l=all.map(p=>V.add(CP[3],[-d[2]*p[0]*t,p[1],d[0]*p[0]*t]));I('dash');K.face(l,[],V.mul(d,-1))})}
 const sl=V.nrm([S0[0]-S1[0],S0[1]-S1[1],0]),side_=c=>{let X=[0,0,1],A=[-1,0,0],b=u=>[18.77,fl,u];if(c){X=V.nrm(V.sub(CP[c<0?1:3],CP[c<0?0:2]));A=V.cross(X,[0,1,0]);b=u=>V.lerp(CP[c<0?0:2],CP[c<0?1:3],u)}return{X,A,b}};
 const on=(u,f,c=0)=>{const{X,A,b}=side_(c),Y=V.nrm(V.add(V.mul(A,sl[0]),[0,sl[1],0])),o=(S0[0]+S1[0])/2,h=(S0[1]+S1[1])/2;K.at(T.frame(V.add(V.add(b(u),V.mul(A,o)),[0,h,0]),X,Y,V.cross(X,Y)),f)};
 const face=(u,f,c=0)=>{const{X,A,b}=side_(c);K.at(T.frame(V.add(b(u),V.mul(A,.62)),X,[0,1,0],A),f)};// upright front below the work surface
 // sections: a fine joint in the slope and the front every 0.68 m, doors with vents and quarter-turn locks, kick space stays dark
 for(const u of[-1.715,-1.04,-.375,.375,.545,1.18,1.82]){on(u,()=>{I('dark',1);K.box(-.0012,.0012,-.242,.242,-.001,.0006,.0002)})}
 const doorF=(w,h)=>{I('front');K.plate(rrect(w,h,.008,2,0,.42),.0,.010,.004,{seg:2});for(let i=0;i<7;i++){I('dark',1);K.box(-w*.32,w*.32,.62+i*.014,.626+i*.014,.0098,.0106,.0003);I('front',1);K.box(-w*.32,w*.32,.626+i*.014,.630+i*.014,.010,.0135,.001)}for(const y of[.25,.55]){I('steel',1);K.lathe([[.013,.01],[.013,.0125],[.009,.014],[0,.0143]],16,[w*.42,y,0],[0,0,1]);I('dark',1);K.box(w*.42-.0012,w*.42+.0012,y-.006,y+.006,.014,.0147,.0002)}};
 for(const u of[-1.72,-1.06,1.06,1.72])face(u,()=>doorF(.6,.54));for(const c of[-1,1])for(const u of[.27,.72])face(u,()=>doorF(.62,.54),c);
 // grab rail in front of the work surface, on brackets
 {const off=(d,y)=>{const A=side_(-1).A,B=side_(1).A,out=[];const m1=V.nrm(V.add(A,[-1,0,0])),m2=V.nrm(V.add(B,[-1,0,0])),k=1/V.dot(m1,A);out.push(V.add(CP[0],V.mul(A,d)),V.add(CP[1],V.mul(m1,d*k)),V.add(CP[2],V.mul(m2,d*k)),V.add(CP[3],V.mul(B,d)));return out.map(p=>[p[0],fl+y,p[2]])};const R=off(.915,.80);
  const seg=(a,b)=>{I('steel');K.tube([a,b],.0145,12);for(const t of[.04,.5,.96]){const p=V.lerp(a,b,t),n=V.nrm([18.4-p[0],0,p[2]*.0-Math.sign(p[2])*(Math.abs(p[2])>2.1?.6:0)]);I('steel',1);K.tube([p,V.add(p,V.mul(n,.055)),V.add(V.add(p,V.mul(n,.075)),[0,.02,0])],.008,8,{bend:.02})}};
  seg(R[0],V.lerp(R[0],R[1],.98));seg(V.lerp(R[1],R[2],.01),[R[1][0],R[1][1],-.62]);seg([R[1][0],R[1][1],.62],V.lerp(R[2],R[1],.01));seg(V.lerp(R[2],R[3],.02),R[3])}
 const keyboard=(x,y,z)=>{fr([x,y,z],[0,0,1],[1,0,0],()=>{I('black',1);K.plate(rrect(.36,.125,.008,2),0,.010,.003);const W=[[13,.0225],[13,.0225],[12,.0225],[11,.0225]];for(let r=0;r<4;r++)for(let i=0;i<14;i++){if(r==0&&(i==4||i==9))continue;I('key',1);K.plate(rrect(.0195,.0195,.003,1,-.153+i*.0236,.043-r*.0236),.0095,.0145,.0018)}I('key',1);K.plate(rrect(.14,.0195,.003,1,-.01,-.0514),.0095,.0145,.0018);for(const s of[-1,1])for(let i=0;i<3;i++)button(s*.105+i*s*.0236,-.0514,.0195,.0195,'key',.0095,.005)});
  // tracker ball with three buttons
  fr([x,y,z+.285],[0,0,1],[1,0,0],()=>{I('black',1);K.plate(rrect(.11,.125,.012,3),0,.012,.004,{seg:2});I('steel',1);K.lathe([[.03,.0115],[.029,.0135],[.026,.013]],24,[0,-.012,0],[0,0,1]);I('red',1);K.ball([0,-.012,.008],.0255,20);for(let i=0;i<3;i++)button(-.032+i*.032,.043,.026,.018,'cap',.0115,.004)})};
 on(-1.37,()=>{screen('chart',.56,.37);for(let i=0;i<8;i++)button(-.2+i*.032,-.214,.022,.01,'cap',0,.004);round(.255,-.214,.006,'green')});
 // alarm and lighting panel: lit buttons in rows, each with its legend
 on(-.71,()=>{I('frame');K.plate(rrect(.58,.42,.01,2),0,.006,.003);for(const s of[-1,1])for(const t of[-1,1])screw(s*.278,t*.198,.006);print('legend',.56,.36,0,.01,.0063,2.2);for(let j=0;j<5;j++)for(let i=0;i<9;i++)button(-.224+i*.056,.142-j*.062,.034,.022,j==4&&i>6?'red':j==3&&i<2?'yellow':(i+j)%7==0?'green':'cap',.006,.007);for(let i=0;i<4;i++)knob(-.21+i*.09,-.176,.012,.006,.6-i*.5);for(let i=0;i<4;i++)toggle(.17+i*.03,-.176,i%2?1:-1,.006)});
 on(0,()=>{screen('conning',.58,.38);for(let i=0;i<10;i++)button(-.225+i*.05,-.218,.034,.011,'cap',0,.004)});
 on(.46,()=>{// handset in its cradle with a coiled cord, push buttons below
  I('frame');K.plate(rrect(.12,.40,.01,2),0,.006,.003);for(const s of[-1,1])for(const t of[-1,1])screw(s*.05,t*.188,.006);I('black');K.box(-.032,.032,.065,.145,.006,.026,.01,3);K.box(-.032,.032,-.105,-.025,.006,.026,.01,3);K.tube([[0,.105,.045],[0,.06,.055],[0,-.02,.055],[0,-.065,.045]],t=>.016+.002*Math.cos(t*6.28),14,{bend:.04});K.box(-.027,.027,.075,.135,.022,.052,.012,3);K.box(-.027,.027,-.095,-.035,.022,.052,.012,3);
  const C=[];for(let i=0;i<=150;i++){const t=i/150,a=t*2*Math.PI*17,x=.03*Math.sin(t*3.14),y=-.105-.075*Math.sin(t*3.1416),z=.03-.012*t;C.push([x+.0055*Math.cos(a)-.02+.04*t,y,z+.0055*Math.sin(a)])}I('black',1);K.tube(C,.0014,5);for(let i=0;i<4;i++)round(-.036+i*.024,-.176,.007,i==3?'red':'cap',.006)});
 for(const[u,id]of[[.86,'radarX'],[1.50,'radarS']])on(u,()=>{screen(id,.56,.37);for(let i=0;i<6;i++)knob(-.22+i*.05,-.214,.0085,0,i);for(let i=0;i<5;i++)button(.09+i*.032,-.214,.022,.011,'cap',0,.004)});
 on(2.07,()=>{I('steel',1);K.plate(rrect(.2,.02,.004,1,-.03,.125),.0,.012,.003);I('white',1);K.face(rrect(.19,.24,.004,1,-.03,0).map(p=>[p[0],p[1],.003]),[],[0,0,1]);print('notes',.18,.23,-.03,0,.0034,2.4);I('black');K.box(.09,.145,-.12,.09,0,.035,.012,3);I('frame',1);for(let i=0;i<5;i++)K.box(.10,.135,.02+i*.012,.026+i*.012,.0345,.036,.0008)});
 on(-2.05,()=>{I('frame');K.plate(rrect(.40,.40,.01,2),0,.006,.003);for(let j=0;j<3;j++)for(let i=0;i<5;i++)round(-.14+i*.07,.12-j*.075,.012,(i*3+j)%7==2?'yellow':'cap',.006);for(let i=0;i<3;i++)knob(-.12+i*.12,-.13,.02,.006,1-i)});
 // corner sides: a light unit with a small display to port, panels with switches to starboard
 on(.52,()=>{I('work');K.box(-.36,.36,-.2,.2,-.05,.05,.018,3);K.at(T.move(-.02,.03,.05),()=>screen('depth',.38,.18,{b:.018,t:.012}));for(let i=0;i<10;i++)button(-.2+i*.036,-.15,.026,.018,'key',.05,.005);for(let i=0;i<3;i++)knob(.27,.11-i*.075,.014,.05,i)},-1);
 on(.16,()=>{I('frame');K.plate(rrect(.34,.38,.01,2),0,.006,.003);for(let j=0;j<4;j++)for(let i=0;i<6;i++)toggle(-.125+i*.05,.13-j*.08,(i*j)%3?1:-1,.006)},-1);on(.86,()=>{I('frame');K.plate(rrect(.24,.36,.01,2),0,.006,.003);for(let j=0;j<4;j++)for(let i=0;i<3;i++)round(-.06+i*.06,.12-j*.07,.012,j==3?'red':'cap',.006)},-1);
 on(.36,()=>{screen('engine',.44,.3);for(let i=0;i<8;i++)button(-.15+i*.042,-.196,.028,.012,'cap',0,.004)},1);on(.70,()=>{I('frame');K.plate(rrect(.40,.38,.01,2),0,.006,.003);for(let j=0;j<4;j++)for(let i=0;i<8;i++)j==1?button(-.154+i*.044,.13-j*.08,.03,.02,i%5==0?'yellow':'cap',.006):toggle(-.154+i*.044,.13-j*.08,(i+j)%3?1:-1,.006)},1);
 // on the work surface
 const wy=fl+.8545;for(const z of[-1.47,.76,1.40])keyboard(18.05,wy,z);
 I('paper',1);const pap=(id,x,y,z,w,h,yaw)=>K.at(mm(T.move(x,y,z),T.ry(yaw)),()=>K.at(T.frame([0,0,0],[0,0,1],[1,0,0],[0,1,0]),()=>print(id,w,h,0,0,.0012,2.6)));pap('sheet',18.07,wy,-.72,.21,.297,.08);I('black',1);K.tube([[18.0,wy+.006,-.93],[18.1,wy+.006,-.86]],.0042,8);
 // microphones on bent stalks
 for(const[z,s]of[[-1.72,-1],[-.36,-1],[.36,1]]){I('black',1);K.lathe([[.032,0],[.031,.008],[.012,.014],[.009,.03]],20,[18.70,fl+1.158,z],[0,1,0]);const C=[];for(let i=0;i<=14;i++){const t=i/14;C.push([18.70-.23*t*t,fl+1.17+.25*Math.sin(t*1.9)/Math.sin(1.9)*Math.min(1,1.25-t*.3),z+s*.18*t*t])}K.tube(C,.0042,8);const e=C[14],d=V.nrm(V.sub(C[14],C[13]));K.cyl(e,V.add(e,V.mul(d,.045)),.0095,14);I('red',1);K.tube(circle(.0098,16).map(p=>V.add(V.add(e,V.mul(d,.004)),V.add(V.mul(V.nrm(V.cross(d,[0,1,0])),p[0]),V.mul(V.nrm(V.cross(V.cross(d,[0,1,0]),d)),p[1])))),.0013,5,{closed:1})}

 // ---- helm console: runs aft from the middle of the front console to the helmsman
 I('work');K.box(17.12,17.95,fl+.80,fl+.862,-.57,.57,.02,3);I('front');K.box(17.18,17.95,fl+.1,fl+.80,-.52,.52,.018,3);I('dark');K.box(17.24,17.95,fl,fl+.1,-.47,.47,.004);
 fr([17.18,fl,0],[0,0,1],[0,1,0],()=>{for(const z of[-.26,.26])K.at(T.move(z,0,0),()=>doorF(.47,.56))});// seen from aft
 I('dash');const HP=[[17.30,.862,.31],[17.30,.862,-.31],[17.74,.862,-.31],[17.74,.862,.31],[17.30,.895,.31],[17.30,.895,-.31],[17.74,.985,-.31],[17.74,.985,.31]].map(p=>[p[0],p[1]+fl,p[2]]);K.solid(HP,[[0,1,2,3].reverse(),[4,7,6,5],[0,3,7,4],[1,5,6,2],[0,4,5,1],[3,2,6,7]],.012,3);
 {const Yh=V.nrm([.44,.09,0]);fr([17.52,fl+.94,0],[0,0,1],Yh,()=>{
   print('helm',.56,.40,0,0,.0006,2.2);
   // wheel: turns with the ordered rudder
   K.at(T.move(0,-.11,0),()=>{I('black');K.lathe([[.045,0],[.045,.012],[.03,.03],[.022,.055],[.022,.06]],28,[0,0,0],[0,0,1]);node('wheel',[0,0,1],()=>{I('black');K.at(T.move(0,0,.075),()=>{K.tube(circle(.105,40).map(p=>[p[0],p[1],0]),.0125,14,{closed:1});for(const a of[Math.PI/2,Math.PI*7/6,Math.PI*11/6])K.rod([.02*Math.cos(a),.02*Math.sin(a),0],[.1*Math.cos(a),.1*Math.sin(a),0],.0085,10);I('steel');K.lathe([[.028,-.018],[.028,.006],[.022,.012],[0,.014]],24,[0,0,0],[0,0,1]);I('white');K.box(-.003,.003,.108,.119,-.003,.0135,.001)})})});
   for(let i=0;i<8;i++)button(-.196+i*.056,.165,.036,.02,i==7?'red':i==0?'green':'cap',0,.006);for(let i=0;i<8;i++)i<5&&button(-.196+i*.056,.118,.036,.02,'cap',0,.006);
   for(const s of[-1,1])knob(s*.2,-.02,.02,0,s*.7)});}
 // engine levers, one for each shaft: follow the engine order
 fr([17.50,fl+.862,.44],[0,0,1],[1,0,0],()=>{I('frame');K.plate(rrect(.2,.34,.014,3),0,.022,.006,{seg:3});print('lever',.17,.30,0,0,.0224,3);for(const[s,id]of[[-1,'leverP'],[1,'leverS']]){I('dark',1);K.box(s*.045-.005,s*.045+.005,-.12,.12,.021,.0232,.001);K.at(T.move(s*.045,0,-.02),()=>node(id,[1,0,0],()=>{I('chrome');K.cyl([0,0,.03],[0,0,.135],.006,12);I('black');K.tube([[-s*.004-.026,0,.145],[-s*.004+.026,0,.145]],.0125,14);for(const e of[-1,1])K.ball([-s*.004+e*.026,0,.145],.0126,12)}))}});
 // autopilot unit at the port side of the helm, papers, a mug holder
 fr([17.50,fl+.862,-.44],[0,0,1],[1,0,0],()=>{I('frame');K.plate(rrect(.2,.30,.012,3),0,.035,.007,{seg:3});for(let j=0;j<3;j++)for(let i=0;i<3;i++)button(-.05+i*.05,-.02-j*.04,.036,.026,'cap',.035,.005);K.at(T.move(0,.075,.035),()=>screen('pilot',.15,.075,{b:.01,t:.008}))});

 // ---- instrument box under the ceiling: five read-outs between a small blue display and a clock, seven round dials below
 {const W=.90,A=[17.86,ce+.004],B=[18.06,ce-.33],p3=(p,z)=>[p[0],p[1],z];I('work');K.solid([p3(A,W),p3(A,-W),p3([18.32,ce+.004],-W),p3([18.32,ce+.004],W),p3(B,W*.97),p3(B,-W*.97),p3([18.2,ce-.33],-W*.97),p3([18.2,ce-.33],W*.97)],[[4,5,1,0],[5,4,7,6],[2,6,7,3],[0,3,7,4],[1,5,6,2]].map(f=>f.reverse()),.014,3);
  fr([(A[0]+B[0])/2,(A[1]+B[1])/2,0],[0,0,1],[A[0]-B[0],A[1]-B[1],0],()=>{const f=.0005;
   [-.49,-.245,0,.245,.49].forEach((x,i)=>{K.at(T.move(x,.088,0),()=>screen('digits'+i,.176,.066,{group:'digits',u0:i/5,u1:(i+1)/5,b:.012,t:.012}));print('lab'+i,.17,.014,x,.0385,f,4)});
   K.at(T.move(-.70,.085,0),()=>screen('position',.12,.1,{b:.012,t:.012}));for(const s of[-1,1])for(const t of[-1,0,1])screw(s*.855,t*.14,0);
   const dial=(id,x,y,r,hands)=>K.at(T.move(x,y,0),()=>{I('black');K.plate(rrect(2*r+.034,2*r+.034,.012,3),0,.008,.003,{seg:2});I(id=='dial3'?'steel':'black');K.lathe([[r+.009,.008],[r+.008,.016],[r+.002,.018],[r,.012],[r,.0085]],40,[0,0,0],[0,0,1]);print(id,2*r,2*r,0,0,.0088,3.6,1);
    for(const[n,l,w,t]of hands)node(n,[0,0,1],()=>{I(t,1);K.face([[-w,-l*.22,.0115],[w,-l*.22,.0115],[w*.35,l,.0115],[-w*.35,l,.0115]],[],[0,0,1]);K.lathe([[.0065,.0105],[.006,.0135],[0,.014]],16,[0,0,0],[0,0,1])})});
   for(let i=0;i<7;i++)dial('dial'+i,-.69+i*.23,-.075,.058,[['n'+i,.047,.0022,i==3?'white':'black']]);dial('clock',.70,.085,.054,[['hour',.028,.0024,'black'],['minute',.043,.0017,'black']])})}

 // ---- chairs: high dark backs that narrow to a head rest, on steel columns that slide on deck rails
 const smooth=L=>L.flatMap((p,i)=>i+1<L.length?[p,[(p[0]*3+L[i+1][0])/4,(p[1]*3+L[i+1][1])/4],[(p[0]+3*L[i+1][0])/4,(p[1]+3*L[i+1][1])/4]]:[p]),mirror=b=>b.concat(b.slice().reverse().map(p=>[-p[0],p[1]]));
 const back=smooth([[.215,0],[.262,.08],[.283,.2],[.285,.34],[.262,.47],[.21,.57],[.175,.66],[.162,.76],[.142,.83],[.10,.862]]),pad=smooth([[.165,.04],[.19,.12],[.2,.3],[.185,.44],[.15,.53]]),head=smooth([[.125,.60],[.135,.64],[.13,.75],[.105,.80]]);
 const chair=(x,z,yaw=0)=>{blocks.push([x-.33,x+.36,z-.33,z+.33]);put(x,fl,z,yaw,()=>{
  I('steel');K.both(()=>K.box(-.5,.6,.009,.03,.13,.175,.005,2));I('frame');K.box(-.2,.2,.03,.05,-.22,.22,.008,2);I('steel');K.lathe([[.13,.05],[.125,.06],[.075,.07],[.062,.075],[.062,.36],[.066,.362],[.066,.385],[.045,.39],[.045,.60]],36,[0,0,0],[0,1,0]);
  I('black',1);K.rod([.02,.34,.06],[.02,.33,.19],.006,8);K.ball([.02,.33,.2],.013,12);K.rod([.0,.56,-.2],[-.02,.52,-.33],.006,8);K.ball([-.02,.52,-.34],.014,12);
  I('steel');K.tube([[.05,.22,-.16],[.36,.20,-.16],[.36,.20,.16],[.05,.22,.16]],.013,12,{bend:.07});I('rubber',1);K.tube([[.36,.20,-.1],[.36,.20,.1]],.0165,12);
  I('black');K.box(-.22,.24,.575,.605,-.23,.23,.01,2);I('seat');K.box(-.24,.29,.605,.715,-.265,.265,.05,5);K.both(()=>K.box(-.2,.27,.66,.735,.175,.27,.034,4));I('seam',1);K.tube(rrect(.36,.33,.04,5,.05,0).map(p=>[p[0],.7165,p[1]]),.0026,6,{closed:1});
  // back: shell behind, bolster, cushion and head cushion with piping
  K.at(mm(T.move(-.215,.70,0),T.rz(.12)),()=>K.at(T.frame([0,0,0],[0,0,-1],[0,1,0],[1,0,0]),()=>{I('black');K.plate(mirror(back.map(p=>[p[0]*.985,p[1]])),-.055,-.01,.02,{seg:3,back:1});I('seat');K.plate(mirror(back),-.02,.05,.032,{seg:5});K.plate(mirror(pad),.03,.078,.022,{seg:4});K.plate(mirror(head),.03,.085,.026,{seg:4});I('seam',1);for(const[L,h]of[[pad,.0575],[head,.0605]])K.tube(mirror(L).map(p=>[p[0]*1.012,p[1],h]),.0024,6,{closed:1});K.tube(mirror(back).map(p=>[p[0]*1.001,p[1],-.012]),.003,6,{closed:1});for(const y of[.16,.28,.40])K.tube([[-.17,y,.0785],[0,y,.0795],[.17,y,.0785]],.0018,5)}));
  K.both(()=>{I('steel');K.tube([[-.17,.62,.285],[-.17,.875,.30],[-.1,.885,.30]],.011,10,{bend:.04});I('seat');K.box(-.2,.2,.885,.93,.262,.345,.02,4);I('black',1);K.box(-.19,.19,.875,.888,.27,.337,.004,1)})})};
 chair(16.38,0);chair(16.55,-1.72);chair(16.55,1.72);

 // ================= middle and aft
 put(13.6,fl,0,0,()=>{I('front');K.loft([[-.45,.1,.75],[.45,.1,.75],[.45,.1,-.75],[-.45,.1,-.75]],[[-.6,.84,.95],[.6,.84,.95],[.6,.84,-.95],[-.6,.84,-.95]],.03,3);I('dark');K.box(-.42,.42,0,.1,-.7,.7,.004);I('work');K.box(-.63,.63,.84,.875,-.98,.98,.016,3);
  for(const[s,id]of[[-1,'plotP'],[1,'plotS']])K.at(T.frame([0,.875,s*.46],[0,0,1],[1,0,0],[0,1,0]),()=>{screen(id,.78,.70,{b:.03,t:.014});for(let i=0;i<8;i++)button(-.16+i*.046,-.41,.03,.02,'cap',0,.005)});
  I('steel');K.tube([[-.69,.80,-1.04],[.69,.80,-1.04],[.69,.80,1.04],[-.69,.80,1.04]],.0155,14,{closed:1,bend:0});I('steel',1);for(const s of[-1,1]){for(const z of[-.7,0,.7])K.rod([s*.69,.80,z],[s*.6,.80,z],.009,8);for(const x of[-.35,.35])K.rod([x,.80,s*1.04],[x,.80,s*.93],.009,8)}});blocks.push([12.9,14.3,-1.06,1.06]);
 // chart table: wooden top, drawers with recessed pulls, chart, dividers, ruler, lamp on a bent arm
 {const z0=-4.04,z1=-2.11,zc=(z0+z1)/2;blocks.push([xb,xb+1.03,z0-.4,z1+.02]);I('front');K.box(xb+.02,xb+.97,fl+.1,fl+.9,z0+.04,z1-.04,.012,2);I('dark');K.box(xb+.02,xb+.9,fl,fl+.1,z0+.08,z1-.08,.004);I('wood');K.box(xb+.012,xb+1.02,fl+.9,fl+.936,z0,z1,.009,3);
  fr([xb+.97,fl,zc],[0,0,-1],[0,1,0],()=>{for(let k=0;k<5;k++){const y=.18+k*.155;I('frame');K.plate(rrect(1.78,.143,.006,2,0,y+.0),0,.012,.004,{seg:2});for(const x of[-.5,.5]){I('dark',1);K.plate(rrect(.12,.036,.008,2,x,y),.0118,.0128,.0004);I('steel',1);K.tube([[x-.05,y+.008,.012],[x-.05,y+.008,.03],[x+.05,y+.008,.03],[x+.05,y+.008,.012]],.0042,8,{bend:.012})}print('drawer'+k,.09,.02,0,y,.0123,3)}});
  K.at(T.frame([xb+.52,fl+.936,zc-.02],[0,0,-1],[-1,0,0],[0,1,0]),()=>{print('paperchart',1.15,.78,0,0,.0012,1.55);I('brass',1);K.rod([.32,-.22,.006],[.45,-.12,.012],.003,8);K.rod([.32,-.20,.006],[.45,-.12,.012],.003,8);K.ball([.452,-.119,.013],.008,12);I('white',1);K.at(mm(T.move(-.2,-.28,.0014),T.rz(.12)),()=>{K.plate(rrect(.46,.038,.002,1),0,.003,.0008);K.plate(rrect(.46,.038,.002,1,0,.075),0,.003,.0008);I('brass',1);for(const x of[-.15,.15])K.rod([x-.02,0,.005],[x+.02,.075,.005],.003,6)});I('yellow',1);K.tube([[.1,-.32,.005],[.27,-.30,.005]],.0038,6)});
  I('black');K.lathe([[.06,0],[.058,.014],[.016,.022],[.012,.04]],28,[xb+.10,fl+.936,z1-.14],[0,1,0]);K.tube([[xb+.10,fl+.96,z1-.14],[xb+.10,fl+1.36,z1-.14],[xb+.36,fl+1.46,z1-.42]],.0085,10,{bend:.12});K.lathe([[.016,0],[.022,.02],[.05,.07],[.052,.075],[.046,.075]],28,[xb+.36,fl+1.475,z1-.42],[.25,-1,-.25]);I('lamp',1);K.lathe([[.044,.066],[0,.07]],20,[xb+.36,fl+1.475,z1-.42],[.25,-1,-.25])}
 // equipment racks: four cabinets with a display, a drawer, vents and a closed door each
 for(let k=0;k<4;k++){const z=.9+k*.72;K.at(T.frame([xb+.62,fl,z+.34],[0,0,-1],[0,1,0],[1,0,0]),()=>{I('front');K.box(-.34,.34,.1,1.80,-.6,0,.014,3);I('dark');K.box(-.32,.32,0,.1,-.55,-.04,.004);I('frame');K.plate(rrect(.64,1.66,.01,2,0,.95),0,.008,.003,{seg:2});K.at(T.move(0,1.40,.008),()=>screen(['weather','motion','trend','clockpage'][k],.48,.40,{t:.018}));
   for(let i=0;i<9;i++)button(-.2+i*.05,1.145,.032,.016,i%4==3?'yellow':'cap',.008,.005);I('front');K.plate(rrect(.58,.13,.008,2,0,1.04),.008,.02,.004,{seg:2});I('steel',1);for(const s of[-1,1])K.tube([[s*.24,1.0,.02],[s*.24,1.0,.046],[s*.24,1.08,.046],[s*.24,1.08,.02]],.0055,8,{bend:.014});print('rack'+k,.26,.03,0,1.04,.0204,3);
   I('front');K.plate(rrect(.58,.40,.008,2,0,.755),.008,.018,.004,{seg:2});for(let i=0;i<14;i++){I('dark',1);K.box(-.23,.23,.60+i*.022,.609+i*.022,.0176,.0184,.0003);I('front',1);K.box(-.23,.23,.609+i*.022,.614+i*.022,.018,.0225,.0012)}I('front');K.plate(rrect(.58,.40,.008,2,0,.33),.008,.02,.005,{seg:2});I('steel',1);K.lathe([[.016,.02],[.016,.024],[.011,.027],[0,.0275]],18,[.24,.33,0],[0,0,1]);for(const s of[-1,1])for(const y of[.16,1.76])screw(s*.305,y,.008)})}
 I('steel');K.tube([[xb+.66,fl+1.86,.95],[xb+.66,fl+1.86,3.74]],.014,12);I('steel',1);for(const z of[1.0,2.34,3.7])K.tube([[xb+.66,fl+1.86,z],[xb+.5,fl+1.80,z]],.009,8);blocks.push([xb,xb+.68,.86,3.84]);
 // cable tray and pipes at the back above the racks
 I('frame');K.box(xb+.02,xb+.30,ce-.12,ce-.112,-4.2,-1.5,.002);for(const z of[-3.9,-3.0,-2.1]){I('steel',1);K.rod([xb+.03,ce-.11,z],[xb+.03,ce,z],.005,6);K.rod([xb+.29,ce-.11,z],[xb+.29,ce,z],.005,6)}for(let i=0;i<7;i++){I(i%3==1?'frame':'black',1);K.tube([[xb+.05+i*.034,ce-.10,-4.2],[xb+.052+i*.034,ce-.1005,-2.9],[xb+.05+i*.034,ce-.10,-1.5]],.0085+.003*(i%2),8)}
 blocks.push([12.2,12.46,4.1,4.4]); // the extinguisher on the starboard side stands free
 // on the walls: fire extinguishers in holders, telephones, hand rails, sockets, switch boxes, a small emergency lamp
 K.both(s=>{I('red');K.lathe([[0,0],[.066,0],[.074,.01],[.074,.42],[.06,.46],[.026,.48],[.022,.5]],36,[12.3,fl+.14,4.27],[0,1,0]);I('steel',1);for(const y of[.24,.48])K.tube(circle(.0765,28).map(p=>[12.3+p[0],fl+y,4.27+p[1]]),.004,6,{closed:1});K.lathe([[.02,0],[.02,.05],[.012,.06]],14,[12.3,fl+.64,4.27],[0,1,0]);I('black',1);K.tube([[12.29,fl+.70,4.27],[12.22,fl+.725,4.22]],.008,8);K.tube([[12.29,fl+.68,4.27],[12.23,fl+.68,4.22]],.007,8);K.tube([[12.31,fl+.67,4.26],[12.42,fl+.64,4.24],[12.43,fl+.40,4.22]],.0095,10,{bend:.07});K.lathe([[.012,0],[.02,.08],[.018,.082]],14,[12.43,fl+.40,4.22],[0,-1,0]);
  I('steel');K.tube([[12.75,fl+1.04,4.364],[12.75,fl+1.04,4.285],[16.4,fl+1.04,4.285],[16.4,fl+1.04,4.364]],.016,14,{bend:.05});I('steel',1);for(const x of[12.75,13.97,15.18,16.4]){K.lathe([[.034,0],[.034,.005],[.02,.01]],18,[x,fl+1.04,4.364],[0,0,-1]);if(x>12.8&&x<16.3)K.cyl([x,fl+1.04,4.36],[x,fl+1.04,4.285],.010,10)}
  I('frame');K.box(13.3,13.52,fl+.62,fl+.9,4.31,4.364,.012,3);I('black');K.box(13.36,13.41,fl+.66,fl+.86,4.268,4.31,.014,3);I('frame');for(const x of[14.6,15.6])K.box(x-.045,x+.045,fl+.3,fl+.39,4.335,4.364,.008,2);I('black',1);for(const x of[14.6,15.6])K.lathe([[.024,0],[.022,.003],[.02,-.004],[0,-.004]],20,[x,fl+.345,4.335],[0,0,-1]);
  I('white');K.box(xb+.0,xb+.07,fl+1.66,fl+1.78,s>0?.3:1.45,s>0?.56:1.71,.01,2)});
 // switches beside the door, notice board and a framed general sheet on the back wall at starboard of the door
 fr([xb+.006,fl+1.25,-.24],[0,0,-1],[0,1,0],()=>{I('white');K.plate(rrect(.09,.17,.008,2),0,.012,.004,{seg:2});for(let i=0;i<3;i++)button(0,.045-i*.045,.05,.03,'cap',.012,.004)});
 fr([xb+.006,fl+1.35,.33],[0,0,-1],[0,1,0],()=>{I('steel');K.plate(rrect(.44,.58,.006,1),0,.014,.004,{holes:[rrect(.41,.55,.002,1)]});I('cloth');K.face([[-.206,-.276,.004],[.206,-.276,.004],[.206,.276,.004],[-.206,.276,.004]],[],[0,0,1]);print('board0',.17,.24,-.095,.12,.0055,2.4);print('board1',.17,.24,.095,.10,.0055,2.4);print('board2',.17,.2,-.09,-.14,.0055,2.4);for(const[x,y]of[[-.095,.23],[.095,.21],[-.09,-.05]]){I('red',1);K.ball([x,y,.009],.0045,10)}});

 // what stops a walking person: outline of the room, boxes [x0, x1, z0, z1], and the front of the console
 blocks.push([17.10,18.2,-.60,.60]);
 return{screens,prints,nodes,lamps,walk:{floor:fl,room:[[xb,-4.3],[xb,4.3],[16.2,4.3],[17.86,2.0],[17.86,-2.0],[16.2,-4.3]],blocks}}};
