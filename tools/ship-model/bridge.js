// Wheelhouse: walls with real window openings, glass, roof with its brow, bridge wings, and the room inside.
// Outside dimensions come from the first model. The forward half of the room (windows, console, displays, instrument box, ceiling, chairs) follows a photograph supplied by Alcon;
// its sizes are estimated from that picture. The aft half (plotting table, chart table, racks, door) is not in the picture and follows common practice.
'use strict';
const{V,T,circle,rrect,pt}=require('./kernel.js');
// colours inside, chosen by number: the shader reads the table in ship materials
const C={floor:1,wall:2,ceil:3,desk:4,desk2:5,trim:6,seat:7,steel:8,red:9,black:10,screenA:11,screenB:12,screenC:13,lampOff:14,white:15,wood:16,dash:17,work:18,redLit:19,blueLit:20,paper:21};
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
 // ceiling: glossy metal strips laid athwartships, two lengthwise joints, round lamps (off) and loudspeakers, air outlet in the middle
 const mm2=(a,b)=>require('./kernel.js').mm(a,b),put=(x,y,z,yaw,f)=>K.at(mm2(T.move(x,y,z),T.ry(yaw)),f),cy=ce-.003,strip=(x0,x1,z0,z1)=>K.face([[x0,cy,z0],[x1,cy,z0],[x1,cy,z1],[x0,cy,z1]],[],[0,-1,0]),half=x=>x<16.8?4.36:4.36-(x-16.8)*.9;
 I('trim',1);for(let x=11.64;x<18.9;x+=.3)strip(x-.006,x+.006,-half(x),half(x));for(const z of[-1.62,-1.54,1.54,1.62])strip(xb,18.85,z-.007,z+.007);
 const disc=(x,z,r,t,rim)=>{I('steel',1);K.lathe([[r+.03,0],[r+.03,.008],[r+.008,.02],[r,.012]],20,[x,ce,z],[0,-1,0]);I(t,1);K.face(circle(r,20).map(p=>[x+p[0],ce-.011,z+p[1]]),[],[0,-1,0]);if(rim){I('trim',1);for(const k of[.35,.6,.85])K.tube(circle(r*k,16).map(p=>[x+p[0],ce-.013,z+p[1]]),.004,4,{closed:1})}};
 for(const x of[12.75,14.55,16.35])for(const z of[-3.1,-.75,.75,3.1])disc(x,z,.1,'lampOff');for(const z of[-2.15,0,2.15])disc(z?17.7:17.3,z,.1,'lampOff');for(const[x,z]of[[15.45,-2.3],[15.45,2.3],[13.6,0],[17.0,-3.0],[17.0,3.0]])disc(x,z,.085,'black',1);
 I('black',1);K.at(T.frame([16.75,ce,0],[1,0,0],[0,0,1],[0,-1,0]),()=>{for(const q of[.29,.23,.17,.11])K.plate(rrect(2*q,2*q,.01,1),0,.022,.004,{holes:[rrect(2*q-.05,2*q-.05,.008,1)]});K.face(rrect(.12,.12,.01,1).map(p=>[p[0],p[1],.012]))});
 // ---- console: one unbroken body along the front and corner windows. Dark sloping panel, light work surface, dark front
 const CP=[[16.86,fl,-4.24],[18.77,fl,-2.37],[18.77,fl,2.37],[16.86,fl,4.24]],S0=[.13,1.15],S1=[.53,.875],PF={dash:[[0,1.155],[.115,1.16],S0,S1],work:[S1,[.56,.862],[.84,.85],[.862,.838],[.862,.80],[.84,.79],[.74,.79]],desk2:[[.74,.79],[.66,.74],[.62,.1],[.57,.1],[.57,0]]};
 for(const k in PF){I(k);K.sweep(CP,PF[k],false,true)}
 {const all=[[0,0],...PF.dash,...PF.work.slice(1),...PF.desk2.slice(1)];K.both(()=>{const d=V.nrm(V.sub(CP[2],CP[3])),o=[-d[2],0,d[0]],t=o[0]<0?1:-1,l=all.map(q=>V.add(CP[3],[o[0]*q[0]*t,q[1],o[2]*q[0]*t]));I('dash');K.face(l,[],V.mul(d,-1))})}
 I('trim',1);for(let z=-2.0;z<=2.0;z+=.5)K.box(18.13,18.152,fl+.12,fl+.72,z-.005,z+.005,.002);
 // things set into the sloping panel. u: metres to starboard along the front, or along a corner side; x right, y up the slope, z out of it
 const sl=V.nrm([S0[0]-S1[0],S0[1]-S1[1],0]),on=(u,f,c=0)=>{const o=(S0[0]+S1[0])/2,h=(S0[1]+S1[1])/2;let X=[0,0,1],A=[-1,0,0],b=[18.77,fl,u];if(c){X=V.nrm(V.sub(CP[c<0?1:3],CP[c<0?0:2]));A=V.cross(X,[0,1,0]);b=V.lerp(CP[c<0?0:2],CP[c<0?1:3],u)}const Y=V.nrm(V.add(V.mul(A,sl[0]),[0,sl[1],0])),Z=V.cross(X,Y);K.at(T.frame(V.add(V.add(b,V.mul(A,o)),[0,h,0]),X,Y,Z),f)};
 const F2=(t,w,h,x=0,y=0,z=.016,fine=1)=>{I(t,fine);K.face(rrect(w,h,.006,1,x,y).map(p=>[p[0],p[1],z]))},O=(t,r,x,y,z,fine=1,n=24)=>{I(t,fine);K.face(circle(r,n,x,y).map(p=>[p[0],p[1],z]))},line=(t,a,b,w,z)=>{const d=V.nrm([b[0]-a[0],b[1]-a[1],0]),q=[-d[1]*w/2,d[0]*w/2];I(t,1);K.face([[a[0]+q[0],a[1]+q[1],z],[b[0]+q[0],b[1]+q[1],z],[b[0]-q[0],b[1]-q[1],z],[a[0]-q[0],a[1]-q[1],z]],[],[0,0,1])};
 const screen=(w=.56,h=.37)=>{I('black');K.plate(rrect(w+.05,h+.05,.012,2),0,.014,.004)},keys=(x0,y,n,t='trim',q=.02,g=.03)=>{for(let i=0;i<n;i++)F2(t,q,q,x0+i*g,y,.004)};
 on(-1.37,()=>{screen();F2('screenA',.56,.37,0,0,.016,0)});// camera and chart picture
 on(-.74,()=>{I('trim');K.plate(rrect(.58,.42,.01,1),0,.008,.003);for(let j=0;j<6;j++)for(let i=0;i<9;i++)if((i*7+j*5)%4)F2((i*3+j)%11==0?'redLit':(i+j)%5==0?'work':'steel',.026,.016,-.22+i*.055,.13-j*.05,.0095);F2('steel',.5,.008,0,-.17,.0095)});// alarm and lighting panel
 on(0,()=>{screen(.58,.38);F2('paper',.58,.38,0,0,.016,0);for(const x of[-.14,.14]){I('trim',1);K.tube(circle(.085,24,x,.05).map(p=>[p[0],p[1],.0175]),.0022,4,{closed:1});line('trim',[x,.05],[x+(x<0?.05:-.03),.11],.004,.0185)}I('blueLit',1);F2('blueLit',.5,.02,0,-.09,.0175);for(let i=0;i<5;i++)F2('steel',.075,.035,-.2+i*.1,-.14,.0175)});// steering and engine display
 for(const u of[.86,1.50])on(u,()=>{screen();F2('paper',.56,.37,0,0,.016,0);O('blueLit',.158,-.05,0,.0172,0,32);line('paper',[-.05,0],[-.05+.05,.15],.003,.0185);I('steel',1);K.tube(circle(.08,24,-.05,0).map(p=>[p[0],p[1],.018]),.0012,3,{closed:1});for(let i=0;i<6;i++)F2('steel',.075,.026,.21,.13-i*.05,.0172)});// the two radars
 on(.44,()=>{I('black');K.box(-.028,.028,-.13,.13,0,.035,.012,2);K.box(-.034,.034,.08,.14,0,.05,.012,2);K.box(-.034,.034,-.14,-.08,0,.05,.012,2)});// handset
 on(2.0,()=>{F2('paper',.18,.2,-.06,.02,.004);I('black',1);K.box(.09,.15,-.12,.1,0,.03,.01,2)});
 // corner sides: a light unit with a small screen to port, panels with switches to starboard
 on(.5,()=>{I('work');K.box(-.36,.36,-.2,.2,-.05,.05,.015,2);I('black');K.plate(rrect(.42,.22,.01,1,-.02,.03),.05,.058,.003);F2('screenB',.38,.18,-.02,.03,.0595,0);keys(-.2,-.14,10)},-1);on(.18,()=>{for(let j=0;j<3;j++)keys(-.12,.1-j*.08,6,'steel',.022,.045)},-1);
 on(.36,()=>{screen(.44,.3);F2('screenC',.44,.3,0,0,.016,0)},1);on(.68,()=>{for(let j=0;j<4;j++)keys(-.16,.13-j*.085,8,j==1?'work':'steel',.022,.042)},1);
 // on the work surface: keyboards and tracker balls in front of the displays, papers
 for(const z of[-1.37,.86,1.50]){I('black',1);K.box(17.98,18.11,fl+.853,fl+.868,z-.2,z+.12,.004);I('steel',1);K.ball([18.04,fl+.86,z+.2],.022,10)}I('paper',1);K.face([[17.96,fl+.8545,-.9],[18.17,fl+.862,-.88],[18.17,fl+.862,-.58],[17.96,fl+.8545,-.6]],[],[0,1,0]);
 // microphones on bent stalks
 for(const[z,q]of[[-1.72,-1],[-.55,-1],[.55,1]]){I('black',1);K.cyl([18.7,fl+1.155,z],[18.7,fl+1.18,z],.025,12);K.tube([[18.7,fl+1.17,z],[18.66,fl+1.3,z+q*.03],[18.55,fl+1.38,z+q*.13],[18.48,fl+1.38,z+q*.2]],.005,6,{bend:.08});K.cyl([18.48,fl+1.38,z+q*.2],[18.44,fl+1.37,z+q*.235],.013,10)}
 // ---- helm console: runs aft from the middle of the front console to the helmsman
 I('work');K.box(17.12,17.95,fl+.80,fl+.86,-.56,.56,.015,2);I('desk');K.box(17.18,17.95,fl+.0,fl+.80,-.52,.52,.015,2);I('trim',1);for(const z of[-.26,.26])K.box(17.172,17.19,fl+.1,fl+.7,z-.004,z+.004,.002);
 I('dash');K.solid([[17.3,.86,.30],[17.3,.86,-.30],[17.72,.86,-.30],[17.72,.86,.30],[17.3,.885,.30],[17.3,.885,-.30],[17.72,.97,-.30],[17.72,.97,.30]].map(p=>[p[0],p[1]+fl,p[2]]),[[0,1,2,3].reverse(),[4,7,6,5],[0,3,7,4],[1,5,6,2],[0,4,5,1],[3,2,6,7]],.008,1);
 I('black');K.at(T.move(17.36,fl+.93,0),()=>K.at(T.rz(.75),()=>{K.tube(circle(.095,20).map(p=>[p[0],0,p[1]]),.011,8,{closed:1});for(const a of[0,2.1,4.2])K.rod([0,0,0],[.095*Math.cos(a),0,.095*Math.sin(a)],.007,6);K.cyl([0,-.06,0],[0,.012,0],.022,12)}));
 K.at(T.frame([17.51,fl+.93,0],[0,0,1],V.nrm([.42,.085,0]),V.nrm([-.085,.42,0])),()=>{for(let j=0;j<4;j++)for(let i=0;i<8;i++)if((i+j)%5)F2(j==2&&i>5?'redLit':i%3==1?'work':'steel',.024,.018,-.24+i*.068,-.03+j*.055,.004)});
 for(const z of[.38,.47]){I('black');K.box(17.42,17.62,fl+.86,fl+.878,z-.03,z+.03,.006,1);I('steel');K.rod([17.52,fl+.87,z],[17.5,fl+.97,z],.007,6);I('black');K.ball([17.5,fl+.98,z],.02,10)}I('black',1);K.box(17.3,17.5,fl+.86,fl+.90,-.5,-.4,.014,2);I('paper',1);K.face([[17.2,fl+.8615,.08],[17.27,fl+.8615,.08],[17.27,fl+.8615,.28],[17.2,fl+.8615,.28]],[],[0,1,0]);
 // ---- instrument box under the ceiling: five red figures between a small blue screen and a clock, seven round dials below
 {const W=.88,A=[17.86,ce],B=[18.06,ce-.33],q=(p,z)=>[p[0],p[1],z];I('work');K.solid([q(A,W),q(A,-W),q([18.3,ce],-W),q([18.3,ce],W),q(B,W*.97),q(B,-W*.97),q([18.2,ce-.33],-W*.97),q([18.2,ce-.33],W*.97)],[[4,5,1,0],[7,6,5,4].slice().reverse(),[2,6,7,3],[0,3,7,4],[1,5,6,2]],.012,2);
  const Y=V.nrm([A[0]-B[0],A[1]-B[1],0]),X=[0,0,1],Z=V.cross(X,Y);K.at(T.frame([(A[0]+B[0])/2,(A[1]+B[1])/2,0],X,Y,Z),()=>{
   // figures made of seven strokes
   const seg7=[[0,1,2,4,5,6],[2,5],[0,2,3,4,6],[0,2,3,5,6],[1,2,3,5],[0,1,3,5,6],[0,1,3,4,5,6],[0,2,5],[0,1,2,3,4,5,6],[0,1,2,3,5,6]],w=.022,h=.021,dig=(n,x,y)=>{const P=[[[0,2*h],[w,2*h]],[[0,h],[0,2*h]],[[w,h],[w,2*h]],[[0,h],[w,h]],[[0,0],[0,h]],[[w,0],[w,h]],[[0,0],[w,0]]];for(const s of seg7[n]){const[a,b]=P[s];line('redLit',[x+a[0],y+a[1]],[x+b[0],y+b[1]],.005,.0125)}};
   [[-.49,'0084'],[-.245,'0121'],[0,'0354'],[.245,'0112'],[.49,'0065']].forEach(([x,t])=>{I('black');K.plate(rrect(.2,.088,.006,1,x,.088),0,.011,.003);[...t].forEach((c,i)=>dig(+c,x-.075+i*.043,.067))});
   I('black');K.plate(rrect(.135,.125,.006,1,-.70,.085),0,.011,.003);F2('blueLit',.11,.1,-.70,.085,.0125,0);
   const dial=(x,y,r,t,a)=>{I(t=='paper'?'black':'steel');K.plate(rrect(2*r+.03,2*r+.03,.008,1,x,y),0,.011,.003);O(t,r,x,y,.0125,0,24);const m=t=='paper'?'trim':'steel';for(let i=0;i<12;i++){const b=i/12*6.2832;line(m,[x+Math.cos(b)*r*.78,y+Math.sin(b)*r*.78],[x+Math.cos(b)*r*.93,y+Math.sin(b)*r*.93],.0035,.0135)}line(m,[x-Math.cos(a)*r*.2,y-Math.sin(a)*r*.2],[x+Math.cos(a)*r*.72,y+Math.sin(a)*r*.72],.005,.0145)};
   dial(.70,.085,.052,'paper',1.1);line('trim',[.70,.085],[.70+.03,.085-.012],.006,.0145);[2.2,1.4,.9,1.57,2.5,.4,1.9].forEach((a,i)=>dial(-.69+i*.23,-.075,.056,i==3?'black':'paper',a))})}
 // ---- chairs: high dark backs that narrow to a head rest, on steel columns that slide on deck rails
 const back=[[.235,0],[.27,.12],[.285,.32],[.27,.46],[.205,.58],[.17,.68],[.155,.80],[.11,.86]],chair=(x,z,yaw=0)=>K.at(mm2(T.move(x,fl,z),T.ry(yaw)),()=>{I('steel');K.cyl([0,.02,0],[0,.05,0],.2,20);K.cyl([0,.04,0],[0,.60,0],.052,14);K.rod([.0,.46,-.02],[-.04,.42,-.26],.009,6);K.both(()=>K.box(-.45,.55,0,.025,.14,.19,.006,1));K.tube([[.03,.24,-.17],[.36,.24,-.17],[.36,.24,.17],[.03,.24,.17]],.013,8,{bend:.08});I('seat');K.box(-.25,.27,.58,.71,-.27,.27,.055,3);
  K.at(T.move(-.2,.70,0),()=>K.at(T.rz(.13),()=>{K.at(T.frame([-.05,0,0],[0,0,1],[0,1,0],[-1,0,0]),()=>K.plate(back.concat(back.slice().reverse().map(p=>[-p[0],p[1]])),0,.1,.035,{seg:3,back:1}));K.both(()=>K.box(-.08,.05,.08,.46,.2,.28,.03,2))}));K.both(()=>{I('steel');K.rod([-.14,.66,.3],[-.14,.9,.3],.012,6);I('seat');K.box(-.18,.2,.89,.93,.265,.34,.015,2)})});
 chair(16.38,0);chair(16.55,-1.72);chair(16.55,1.72);
 // light strips between the dark mats
 I('steel');for(const z of[-.95,.95])K.box(15.55,18.1,fl,fl+.012,z-.03,z+.03,.004);for(const s of[-1,1])K.box(15.5,15.56,fl,fl+.012,s*2.6-1.65,s*2.6+1.65,.004);I('red');K.ball([16.98,fl+1.42,4.18],.05,12);
 // ---- middle: tactical table with two flat displays; at the back chart table and equipment racks
 put(13.6,fl,0,0,()=>{I('desk');K.loft([[-.45,.0,.75],[.45,0,.75],[.45,0,-.75],[-.45,0,-.75]],[[-.6,.86,.95],[.6,.86,.95],[.6,.86,-.95],[-.6,.86,-.95]],.03,2);I('black');K.box(-.56,.56,.86,.895,-.91,.91,.01,2);for(const s of[-1,1]){I(s>0?'screenA':'screenB');K.face([[-.42,.897,s*.45+.36],[.42,.897,s*.45+.36],[.42,.897,s*.45-.36],[-.42,.897,s*.45-.36]])}I('steel');K.tube([[-.66,.8,-1],[.66,.8,-1],[.66,.8,1],[-.66,.8,1]],.014,8,{closed:1})});
 I('desk2');K.box(xb+.02,xb+.98,fl,fl+.9,-4.0,-2.15,.02,2);I('wood');K.box(xb+.02,xb+1.02,fl+.9,fl+.935,-4.04,-2.11,.008,2);I('white');K.box(xb+.16,xb+.86,fl+.936,fl+.939,-3.65,-2.6,.001);I('trim',1);for(let k=0;k<5;k++)K.box(xb+.98,xb+.99,fl+.1+k*.15,fl+.235+k*.15,-3.95,-2.2,.004);I('black');K.tube([[xb+.05,fl+.94,-2.3],[xb+.05,fl+1.4,-2.3],[xb+.35,fl+1.45,-2.5]],.01,6,{bend:.1});
 for(let k=0;k<4;k++){const z=.9+k*.72;I('desk2');K.box(xb+.02,xb+.62,fl,fl+1.75,z,z+.68,.015,2);I('black');K.box(xb+.6,xb+.632,fl+1.12,fl+1.6,z+.07,z+.61,.006);I(['screenB','screenC','screenA','screenC'][k]);K.face([[xb+.6335,fl+1.16,z+.1],[xb+.6335,fl+1.56,z+.1],[xb+.6335,fl+1.56,z+.58],[xb+.6335,fl+1.16,z+.58]],[],[1,0,0]);I('trim',1);for(let j=0;j<6;j++)K.box(xb+.612,xb+.63,fl+.14+j*.15,fl+.25+j*.15,z+.07,z+.61,.003)}
 // door in the back wall, fire extinguishers, telephones, handrail
 I('trim');K.at(T.frame([xb,fl+.95,-.9],[0,0,-1],[0,1,0],[1,0,0]),()=>{K.plate(rrect(.86,1.86,.05,3),0,.03,.008,{holes:[rrect(.76,1.76,.04,3)]});I('desk2');K.plate(rrect(.74,1.74,.04,3),0,.022,.006);I('steel',1);K.cyl([.28,-.02,.02],[.28,-.02,.07],.015,8);K.rod([.28,-.02,.07],[.17,-.02,.07],.011,6)});
 K.both(s=>{I('red');K.cyl([12.3,fl+.12,4.25],[12.3,fl+.6,4.25],.075,16,{e:.03});I('black',1);K.cyl([12.3,fl+.6,4.25],[12.3,fl+.7,4.25],.02,8);K.tube([[12.3,fl+.68,4.25],[12.38,fl+.66,4.22],[12.4,fl+.4,4.2]],.012,6,{bend:.05});I('steel');K.tube([[12.7,fl+1.04,4.3],[12.7,fl+1.04,4.24],[16.4,fl+1.04,4.24],[16.4,fl+1.04,4.3]],.016,8,{bend:.05});I('black',1);K.box(13.2,13.3,fl+.72,fl+.95,4.28,4.36,.015,2)});
};
