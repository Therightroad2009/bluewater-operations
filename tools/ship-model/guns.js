// The two large guns, worked out after the photographs Alcon sent: Leonardo 76/62 with the faceted low-reflection shield, and Bofors 40 Mk4.
// All parts use one material, 'gun'; the word after ~ in the name chooses its surface (shipmat.js): none = shield paint, black = gun enamel, steel = turned and polished steel,
// base = dark, worn foot plates, drum = the turning drum in the slot. Sizes follow the first model; small details are drawn from the photographs, not from drawings of the makers.
'use strict';
const{V,T,circle,rrect,mm}=require('./kernel.js');
module.exports=(K,H)=>{const F=H.F,X=[1,0,0],Y=[0,1,0],Z=[0,0,1],at=(...a)=>{const f=a.pop();return K.at(a.reduce(mm),f)};
 const kit=name=>{const P=(look,o)=>K.part(name+(look?'~'+look:''),'gun',o||{}),fine=look=>P(look,{fine:true});
  // hexagon bolt with washer, standing on the plane z = 0 of the present frame
  const bolt=(x,y,s=.014,look='')=>{fine(look);K.lathe([[s*1.35,0],[s*1.35,s*.28],[s*.95,s*.3]],8,[x,y,0],Z);K.lathe([[s,s*.28],[s,s*1.02],[s*.8,s*1.2],[0,s*1.2]],6,[x,y,0],Z)};
  // bolts round an axis: c centre, d axis, r radius of the ring
  const ring=(c,d,r,n,s,look,a0=0)=>{const u=V.nrm(Math.abs(d[1])>.9?V.cross(d,Z):V.cross(Y,d)),v=V.cross(d,u);for(let i=0;i<n;i++){const a=a0+i/n*6.28318;at(T.frame(V.add(c,V.add(V.mul(u,r*Math.cos(a)),V.mul(v,r*Math.sin(a)))),u,v,d),()=>bolt(0,0,s,look))}};
  const cable=(L,r=.008,b=.08)=>{K.part(name,'rubber_black',{fine:true});K.tube(L,r,7,{bend:b,steps:4})};
  // thin dark joint between two plates, on a face with direction n
  const joint=(a,b,n,w=.007)=>{K.part(name,'rubber_black',{fine:true});const d=V.nrm(V.sub(b,a)),s=V.mul(V.nrm(V.cross(n,d)),w/2),u=V.mul(n,.0015),e=p=>V.add(p,u);K.face([V.sub(e(a),s),V.sub(e(b),s),V.add(e(b),s),V.add(e(a),s)],[],n)};
  return{P,fine,bolt,ring,cable,joint}};
 // direction of a plate that contains two lines a and b, pointing away from the middle of the mount
 const facing=(a,b,mid,p)=>{const n=V.nrm(V.cross(a,b));return V.dot(n,V.sub(p,mid))<0?V.mul(n,-1):n};
 // where a line hits a plane
 const meet=(o,d,p,n)=>V.add(o,V.mul(d,V.dot(V.sub(p,o),n)/V.dot(d,n)));

 // =================================================================== 76 mm
 {const G='gun_76mm',{P,fine,bolt,ring,cable,joint}=kit(G),SL=.37,mid=[36.6,7.2,0],EL=Math.atan2(.18,2.86),TR=[37.0,7.32,0];
  // ---- foot: ring of dark bolted plates, turning ring above it
  const n=12,R0=1.6,R1=1.5,y0=5.725,y1=5.965,co=(r,i,y)=>{const a=(i+.5)/n*6.28318;return[36.67+r*Math.cos(a),y,-r*Math.sin(a)]};
  for(let i=0;i<n;i++){const A=co(R0,i,y0),B=co(R0,i+1,y0),C=co(R1,i+1,y1),D=co(R1,i,y1),x=V.nrm(V.sub(B,A)),nn=facing(x,V.sub(D,A),mid,A),y=V.cross(nn,x),w=V.len(V.sub(B,A)),h=V.dot(V.sub(D,A),y),e=V.dot(V.sub(D,A),x);P('base');
   at(T.frame(A,x,y,nn),()=>{K.plate([[.004,0],[w-.004,0],[w-e-.004,h],[e+.004,h]],-.02,0,.005);P('base');/* cover strip over the joint */K.plate([[w-.055,.012],[w+.055,.012],[w-e+.05,h-.008],[w-e-.05,h-.008]],-.004,.014,.004);for(const s of[-.03,.03])for(const v of[.2,.5,.8])bolt(w-e*v+s,h*v,.0105,'base');for(const u of[.32,.68])bolt(e+(w-2*e)*u,h*.86,.0105,'base');for(const u of[.3,.7])bolt(w*u,h*.14,.0105,'base')})}
  P('base');K.lathe([[R1+.01,y1-.02],[R1+.02,y1],[R1-.03,y1+.012],[R1-.06,y1+.012]],64,[36.67,0,0],Y);P('steel');K.lathe([[1.42,y1],[1.42,6.0],[1.44,6.004],[1.44,6.03],[1.41,6.036],[1.2,6.036]],72,[36.67,0,0],Y);ring([36.67,y1+.012,0],Y,1.465,40,.011,'steel');K.part(G,'rubber_black');K.lathe([[1.405,6.03],[1.385,6.075]],64,[36.67,0,0],Y);
  // ---- shield: two halves with a slot between them. Every plate is one flat plane
  const yb=6.06,p0=[38.72,yb,SL],fs=[-.205,0,1],fu=[-.46,1,0],fn=facing(fs,fu,mid,p0),sn=V.nrm([0,.19,1]),so=[36.6,yb,1.44],A=meet([38.6,yb,.98],X,p0,fn),B=[37.72,yb,1.44],top=(()=>{const y=8.44,z=1.44-.19*(y-yb);const p=meet([0,y,z-.05],X,p0,fn);return p})(),cn=facing(V.sub(B,A),V.sub(top,A),mid,A);
  const rn=V.nrm([-1,.14,0]),ro=[34.8,yb,0],bA=[34.8,yb,1.12],bB=[35.14,yb,1.44],bn=facing(V.sub(bB,bA),[.15,1,-.13],mid,bA),tn=V.nrm([.075,1,.02]),to=[36.0,8.57,0];
  K.both(()=>{P('',{big:true});K.convex([[p0,fn],[so,sn],[A,cn],[ro,rn],[bA,bn],[to,tn],[[0,yb,0],[0,-1,0]],[[0,0,SL],[0,0,-1]]],.014,3);
   // joints between the plates, as in the photograph
   const on=(y,z)=>meet([0,y,z],X,p0,fn),yj=7.36,fc=(()=>{const d=V.nrm(V.cross(fn,cn));const p=meet(A,d,[0,yj,0],Y);return p})();joint(on(yj,SL+.012),fc,fn,.009);
   const cs=(()=>{const d=V.nrm(V.cross(cn,sn));return y=>meet(B,d,[0,y,0],Y)})();joint(fc,cs(yj-.05),cn);{const u=V.lerp(A,B,.42),d=V.nrm(V.sub(top,u));joint(V.add(u,V.mul(d,.02)),V.add(u,V.mul(d,1.31)),cn)}
   {const q=(x,y)=>[x,y,1.44-.19*(y-yb)];joint(q(35.33,yb+.02),q(35.62,8.45),sn);joint(q(35.36,yj-.1),[cs(yj-.05)[0]-.02,yj-.05,q(0,yj-.05)[2]],sn)}
   // foot catches at the lower edge
   fine('steel');for(const x of[35.3,36.4,37.5])K.tube([[x-.05,yb+.012,1.42],[x-.05,yb-.03,1.45],[x+.05,yb-.03,1.45],[x+.05,yb+.012,1.42]],.009,7,{bend:.03})});
  // eyes for lifting the shield
  for(const[x,z]of[[35.55,.72],[36.95,.72]])K.stick([x,10,z],[0,-1,0],()=>{fine('');K.box(-.045,.045,-.045,.045,0,.01,.004);fine('steel');K.tube(circle(.03,14).map(p=>[p[0],0,.036+p[1]]),.008,8,{closed:1})},{both:1,on:[G]});
  // ---- between the halves: roof and rear plate, sunk a little, and the plate that slopes down to the drum
  P('',{big:true});K.convex([[ro.map((v,i)=>i?v:v+.03),rn],[to.map((v,i)=>i==1?v-.022:v),tn],[[37.13,8.44,0],[.93,.36,0]],[[0,yb,0],[0,-1,0]],[[0,0,SL+.02],Z],[[0,0,-SL-.02],[0,0,-1]],[[36.92,0,0],X]],.006,2);
  P('base');K.box(36.7,38.5,6.045,6.075,-SL,SL,.006);for(const s of[-1,1])at(T.frame([37.9,6.075,0],[1,0,0],[0,0,-1],Y),()=>{for(let i=0;i<5;i++)bolt(-.45+i*.24,s*.32,.011,'base')});
  // ---- the drum with the gun in it. It turns with the barrel; bolted black ring on both walls of the slot
  const RD=.855,W=SL-.014;P('drum');K.lathe([[.2,-W],[RD-.03,-W],[RD,-W+.012],[RD,W-.012],[RD-.03,W],[.2,W]],96,TR,Z);
  K.both(()=>{P('black');K.lathe([[RD+.012,SL-.004],[RD+.012,SL-.05],[RD+.03,SL-.058],[RD+.052,SL-.058],[RD+.06,SL-.03],[RD+.125,SL-.03],[RD+.135,SL-.022],[RD+.135,SL]].map(p=>[p[0],p[1]]).reverse().reverse(),96,TR,Z);
   for(let i=0;i<44;i++){const a=i/44*6.28318;at(T.frame([TR[0]+(RD+.092)*Math.cos(a),TR[1]+(RD+.092)*Math.sin(a),SL-.03],[-1,0,0],Y,[0,0,-1]),()=>bolt(0,0,.0125,'black'))}});
  // ---- everything that rises with the barrel. Local x along the bore, 0 at the trunnions
  at(T.move(...TR),T.rz(EL),()=>{const L=(look,p,s=48)=>{P(look);K.lathe(p,s,[0,0,0],X)};
   // plate on the drum that carries the cradle
   P('');at(T.frame([RD-.05,0,0],[0,0,-1],Y,X),()=>{K.plate(rrect(.56,.62,.06,5),0,.085,.012,{seg:2});for(const s of[-1,1])for(const v of[-.25,0,.25])at(T.move(0,0,.085),()=>bolt(s*.235,v,.015,'steel'))});
   // recoil cylinder with its flanges
   L('',[[.24,.88],[.24,.905],[.215,.93],[.205,.96],[.205,1.60],[.212,1.605],[.212,1.66],[.205,1.665],[.205,1.74]],56);
   P('steel');at(T.frame([1.74,0,0],[0,0,-1],Y,X),()=>{K.plate(circle(.262,16,0,0,Math.PI/16),0,.03,.005);K.plate(circle(.235,40),.03,.05,.006,{seg:2});for(let i=0;i<16;i++){const a=(i+.5)/16*6.28318;at(T.move(0,0,.03),()=>bolt(.248*Math.cos(a),.248*Math.sin(a),.0085,'steel'))}});
   // lifting eye on the flange
   P('steel');at(T.frame([1.735,.25,0],[0,0,1],Y,[-1,0,0]),()=>K.plate([[-.045,0],[.045,0],[.035,.07],...circle(.05,12,0,.12,-.6).slice(0,8),[-.035,.07]],-.045,-.005,.004,{back:1,holes:[circle(.024,14,0,.122)]}));
   // polished sleeve of the barrel
   L('steel',[[.17,1.78],[.17,1.82],[.142,1.835],[.138,1.85],[.138,2.10],[.15,2.106],[.15,2.15],[.14,2.155]],56);
   // round fume extractor with its clamping rings
   L('black',[[.15,2.13],[.165,2.135],[.175,2.16],[.175,2.19],[.19,2.2],...[...Array(15)].map((_,i)=>{const a=(-62+124*i/14)*Math.PI/180;return[.235*Math.cos(a)+.018,2.37+.2*Math.sin(a)]}),[.165,2.56],[.165,2.60],[.15,2.612],[.13,2.616]],64);ring([2.2,0,0],[-1,0,0],.182,14,.008,'steel');ring([2.553,0,0],X,.15,12,.007,'black');
   // barrel: long, slightly tapered, steps and rings, stepped muzzle with rifled bore
   L('black',[[.128,2.6],[.126,3.05],[.1262,3.06],[.1225,3.075],[.115,3.9],[.108,4.6],[.1075,4.605],[.104,4.615],[.099,5.12],[.106,5.128],[.108,5.135],[.108,5.17],[.104,5.178],[.104,5.2],[.108,5.208],[.108,5.243],[.102,5.25],[.1,5.255],[.1,5.40],[.096,5.412],[.075,5.418],[.052,5.42],[.044,5.412]],56);
   fine('black');for(const x of[3.4,4.25])K.lathe([[.1235,x-.012],[.1265,x-.008],[.1265,x+.008],[.1235,x+.012]].map(p=>[p[0]-(x-3.05)*.0083,p[1]]),48,[0,0,0],X);
   P('steel');{const N=48,q=(i,x,tw)=>{const r=i%4<2?.0405:.038,a=(i/N+tw)*6.28318;return[x,r*Math.cos(a),r*Math.sin(a)]};const rows=[];for(let k=0;k<=6;k++){const x=5.414-k*.12,r=[];for(let i=N;i>=0;i--)r.push(q(i,x,k*.028));rows.push(r)}H.grid(rows)}K.part(G,'rubber_black');K.face(circle(.042,16).map(p=>[4.7,p[0],p[1]]),[],X);
   // ejection chute: runs forward below the recoil cylinder and curves down
   {P('');const C=[[.86,-.27],[1.2,-.275],[1.5,-.285],[1.66,-.30],[1.80,-.345],[1.91,-.43],[1.985,-.55],[2.03,-.69],[2.05,-.84]],h=[.1,.1,.1,.1,.1,.095,.09,.085,.08],t=C.map((p,i)=>V.nrm([...V.sub([...C[Math.min(8,i+1)],0],[...C[Math.max(0,i-1)],0])])),wd=[.12,.12,.12,.12,.12,.125,.13,.135,.14],J=(i,u,v)=>[C[i][0]-t[i][1]*v,C[i][1]+t[i][0]*v,u];
    for(let i=0;i<8;i++){const j=i+1,w=wd[i],q=wd[j],g=.007;const box=(u0,u1,U0,U1,v0,v1,V0,V1)=>K.solid([J(i,u0,v0),J(j,U0,V0),J(j,U1,V0),J(i,u1,v0),J(i,u0,v1),J(j,U0,V1),J(j,U1,V1),J(i,u1,v1)],[[0,1,2,3],[7,6,5,4],[4,5,1,0],[3,2,6,7]],.001,1);box(-w,w,-q,q,0,g*1.6,0,g*1.6);box(-w,-w+g*1.6,-q,-q+g*1.6,-h[i],0,-h[j],0);box(w-g*1.6,w,q-g*1.6,q,-h[i],0,-h[j],0)}
    fine('steel');K.tube([[2.05,-.84,-.14],[2.05,-.84,.14]],.011,8);P('');K.box(1.3,1.42,-.275,-.2,-.05,.05,.01);K.box(.9,1.0,-.3,-.18,-.09,.09,.012)}
   // return spring cylinder beside the breech, on its bracket with a hole, and a small motor below
   P('');at(T.frame([.98,.2,-.12],X,Y,Z),()=>K.plate([[-.12,-.1],[.09,-.1],[.09,.0],[.03,.1],[-.12,.1]],-.011,.011,.004,{back:1,holes:[circle(.032,14,-.03,.02)]}));P('black');K.cyl([.86,.255,-.2],[1.22,.255,-.2],.042,24,{e:.01});P('steel');K.cyl([1.22,.255,-.2],[1.27,.255,-.2],.026,18);fine('steel');K.lathe([[.043,.93],[.05,.935],[.05,.955],[.043,.96]],24,[0,.255,-.2],X);K.lathe([[.043,1.13],[.05,1.135],[.05,1.155],[.043,1.16]],24,[0,.255,-.2],X);
   P('drum');K.lathe([[0,.88],[.1,.88],[.105,.9],[.105,.93],[.085,.945],[.085,.975],[.03,.985],[.03,1.0],[0,1.0]],32,[0,-.38,.1],X);ring([.93,-.38,.1],X,.094,10,.006,'steel');
   // cables to the sensors on the barrel
   cable([[1.68,-.2,.12],[1.80,-.30,.16],[1.95,-.36,.17],[2.1,-.27,.13],[2.18,-.175,.05]],.0075,.09);cable([[1.72,-.21,-.1],[1.95,-.33,-.14],[2.25,-.36,-.13],[2.45,-.28,-.09],[2.53,-.16,-.03]],.0075,.12);fine('steel');for(const s of[-1,1])K.cyl([1.66,-.2,s*.11],[1.72,-.205,s*.11],.016,10)});
  // ---- rear: door for the ammunition hoist, steps, grab handles, small guidance radar of the Strales set on the roof
  K.stick([30,7.0,0],[1,0,0],()=>{K.part(G,'rubber_black');K.face(rrect(.6,1.3,.07,4).map(p=>[p[0],p[1],.003]));P('');K.plate(rrect(.575,1.275,.06,4),.002,.024,.007,{seg:2});fine('steel');for(const v of[-.42,.42]){K.cyl([.3,v-.06,.02],[.3,v+.06,.02],.014,12);K.box(.24,.3,v-.03,v+.03,.012,.03,.004)}K.tube([[-.22,-.07,.02],[-.22,-.07,.065],[-.22,.09,.065],[-.22,.09,.02]],.0095,8,{bend:.03})},{on:[G]});
  K.stick([30,6.4,.72],[1,0,0],()=>{fine('');for(const v of[0,.32,.64])K.tube([[-.13,v,0],[-.13,v,.09],[.13,v,.09],[.13,v,0]],.011,8,{bend:.03})},{both:1,on:[G]});K.stick([36.35,7.0,5],[0,0,-1],()=>{P('');K.plate(rrect(.62,.52,.05,4),-.002,.011,.004);for(const a of[-1,1])for(const b of[-1,0,1])at(T.move(0,0,.011),()=>bolt(a*.275,b*.215,.0085,''));fine('steel');K.tube([[-.06,0,.01],[-.06,0,.045],[.06,0,.045],[.06,0,.01]],.007,7,{bend:.02})},{both:1,on:[G]});
  K.stick([36.2,10,.72],[0,-1,0],()=>{P('');K.lathe([[.25,0],[.25,.035],[.225,.05],[.21,.1]],48,[0,0,0],Z);K.part(G,'radome_white');K.lathe([[.212,.085],[.215,.12],[.2,.165],[.15,.2],[.075,.218],[0,.222]],48,[0,0,0],Z);for(let i=0;i<14;i++){const a=i/14*6.28318;at(T.move(0,0,.035),()=>bolt(.238*Math.cos(a),.238*Math.sin(a),.007,'steel'))}},{on:[G]})}

 // =================================================================== 40 mm, on the hangar roof, trained aft. Drawn pointing forward (+x) and turned round as a whole
 at(T.move(-28.05,10.92,0),T.ry(Math.PI),()=>{const G='gun_40mm',{P,fine,bolt,ring,cable,joint}=kit(G),SL=.2,ym=1.12,mid=[0,1.1,0],TR=[.35,1.2,0],EL=.06;
  // ---- foot: ring with ribs and bolts, smooth collar, turning ring
  P('');K.lathe([[1.0,.0],[1.0,.03],[.93,.035],[.92,.165],[1.0,.17],[1.0,.205],[.97,.215],[.93,.215],[.925,.24],[.9,.30],[.9,.31]],80,[0,0,0],Y);ring([0,.205,0],Y,.965,36,.0115,'base');ring([0,.03,0],Y,.965,24,.012,'base',.1);
  for(let i=0;i<28;i++){const a=(i+.5)/28*6.28318;at(T.ry(a),()=>{P('');K.solid([[.915,.03,-.007],[.985,.03,-.007],[.985,.172,-.007],[.915,.172,-.007],[.915,.03,.007],[.985,.03,.007],[.985,.172,.007],[.915,.172,.007]],[[3,2,1,0],[4,5,6,7],[1,2,6,5]],.002,1)})}
  P('base');K.lathe([[.9,.295],[.955,.3],[.955,.335],[.9,.34],[0,.34]],80,[0,0,0],Y);ring([.0,.335,0],Y,.93,32,.009,'steel');K.part(G,'rubber_black');K.lathe([[.89,.335],[.87,.38]],64,[0,0,0],Y);
  // smooth cover over the training motor, as in the side photograph
  P('');at(T.ry(-.9),()=>K.convex([[[1.0,.25,0],[1,.12,0]],[[.8,.29,0],Y],[[0,.215,0],[0,-1,0]],[[.95,.2,.2],[.35,.1,1]],[[.95,.2,-.2],[.35,.1,-1]],[[.8,0,0],[-1,0,0]]],.02,3));
  // ---- shield: upper and lower plates meet at a level line; the front runs out to a flat nose. Plates are planes; both halves mirror each other
  const yb=.37,yt=2.13,xf=1.6,W=.90;
  // a plate through the level line from a to b (at height ym), leaning so that it stands d metres further in at height h
  const lean=(a,b,h,d)=>{const t=V.nrm(V.sub(b,a));let o=V.nrm(V.cross(t,Y));if(V.dot(o,V.sub(a,mid))<0)o=V.mul(o,-1);const u=[-o[0]*d,h-ym,-o[2]*d];return[a,facing(t,u,mid,a)]};
  const p=(x,z)=>[x,ym,z],A=p(xf,SL),B=p(1.36,.62),C=p(.62,W),D=p(-1.02,W),E=p(-1.36,.66),Fz=p(-1.40,SL);
  const seg=[[A,B,.90,.42],[B,C,.62,.24],[C,D,.31,.09],[D,E,.18,.08],[E,Fz,.08,.07]];
  K.both(()=>{P('',{big:true});const Q=[];for(const[a,b,up,lo]of seg){Q.push(lean(a,b,yt,up));Q.push(lean(a,b,yb,lo))}Q.push([[0,yt,0],V.nrm([.03,1,.03])],[[0,yb,0],[0,-1,0]],[[0,0,SL],[0,0,-1]]);K.convex(Q,.011,3);
   // dark joint along the level line
   for(const[a,b,up,lo]of seg){const n=V.nrm(V.add(V.nrm(lean(a,b,yt,up)[1]),V.nrm(lean(a,b,yb,lo)[1]))),q=V.mul(n,.0005);joint(V.add(a,q),V.add(b,q),n,.008)}
   // foot clips
   fine('base');for(const x of[-.7,0,.5])K.box(x-.08,x+.08,yb-.04,yb+.004,.62,.66,.005)});
  K.stick([-27.82,11.70,5],[0,0,-1],()=>{P('');K.plate(rrect(.62,.44,.05,4),-.002,.010,.004);for(const a of[-1,0,1])for(const b of[-1,1])at(T.move(0,0,.01),()=>bolt(a*.275,b*.185,.0075,''));fine('steel');K.tube([[-.06,0,.008],[-.06,0,.042],[.06,0,.042],[.06,0,.008]],.007,7,{bend:.02})},{both:1,on:[G]});
  K.stick([-28.0,15,.42],[0,-1,0],()=>{fine('');K.box(-.04,.04,-.04,.04,0,.009,.004);fine('steel');K.tube(circle(.027,14).map(q=>[q[0],0,.032+q[1]]),.0075,8,{closed:1})},{both:1,on:[G]});
  // rear and roof between the halves
  P('',{big:true});K.convex([[[0,yt-.016,0],[.03,1,0]],lean(p(-1.375,-.1),p(-1.375,.1),yt,.08),lean(p(-1.375,-.1),p(-1.375,.1),yb,.07),[[0,yb,0],[0,-1,0]],[[0,0,SL+.02],Z],[[0,0,-SL-.02],[0,0,-1]],[[-.35,0,0],X]],.006,2);
  // ---- drum in the slot, black, with a bolted ring on both walls. The slot below the gun is closed by a dark apron
  const RD=.80,WD=SL-.010;P('black');K.lathe([[.1,-WD],[RD-.02,-WD],[RD,-WD+.01],[RD,WD-.01],[RD-.02,WD],[.1,WD]],96,TR,Z);for(const u of[-.09,.09])K.lathe([[RD,u-.012],[RD+.008,u-.009],[RD+.008,u+.009],[RD,u+.012]],96,TR,Z);
  K.both(()=>{P('black');K.lathe([[RD+.01,SL-.003],[RD+.01,SL-.03],[RD+.022,SL-.036],[RD+.065,SL-.036],[RD+.075,SL-.028],[RD+.075,SL]],96,TR,Z);for(let i=0;i<40;i++){const a=i/40*6.28318;at(T.frame([TR[0]+(RD+.045)*Math.cos(a),TR[1]+(RD+.045)*Math.sin(a),SL-.036],[-1,0,0],Y,[0,0,-1]),()=>bolt(0,0,.0095,'steel'))}});
  P('base');K.solid([[.9,yb,-SL],[1.2,yb,-SL],[1.42,.92,-SL],[1.0,.92,-SL],[.9,yb,SL],[1.2,yb,SL],[1.42,.92,SL],[1.0,.92,SL]],[[3,2,1,0],[4,5,6,7],[1,2,6,5],[2,3,7,6],[0,1,5,4]],.004,1);
  // ---- what rises with the barrel; x along the bore, 0 at the trunnions
  at(T.move(...TR),T.rz(EL),()=>{const L=(look,q,s=40)=>{P(look);K.lathe(q,s,[0,0,0],X)};
   P('black');at(T.frame([RD-.03,0,0],[0,0,-1],Y,X),()=>{K.plate(rrect(.36,.5,.04,4),0,.07,.01,{seg:2});for(const s of[-1,1])for(const v of[-.2,-.07,.07,.2])at(T.move(0,0,.07),()=>bolt(s*.15,v,.011,'steel'))});
   // cradle neck, clamp, bellows
   L('',[[.15,.80],[.15,.96],[.142,.97],[.142,1.04],[.15,1.045],[.15,1.075],[.142,1.08]]);ring([1.06,0,0],X,.146,10,.007,'steel');
   {const q=[[.125,1.075],[.135,1.08]];const n=13;for(let i=0;i<n;i++){const x=1.09+i*.032,k=1-i*.012;q.push([.112*k,x],[.146*k,x+.016])}q.push([.105,1.09+n*.032],[.1,1.52],[.075,1.525]);K.part(G,'rubber_black');K.lathe(q,44,[0,0,0],X)}
   // barrel with long flutes behind the muzzle, clamp ring, flash hider
   L('black',[[.074,1.5],[.074,1.62],[.066,1.63],[.062,2.5],[.057,3.12],[.066,3.128],[.068,3.135],[.068,3.20],[.062,3.21],[.062,3.235],[.069,3.243],[.069,3.31],[.062,3.32],[.064,3.335],[.128,3.62],[.134,3.632],[.134,3.735],[.129,3.745],[.118,3.745],[.112,3.735],[.058,3.40],[.030,3.38]],52);
   fine('steel');for(const a of[.6,2.2,3.7,5.3])K.cyl([3.275,.066*Math.cos(a),.066*Math.sin(a)],[3.275,.075*Math.cos(a),.075*Math.sin(a)],.009,10);fine('black');for(const x of[1.9,2.3,2.72])K.lathe([[.064,x-.01],[.0685,x-.006],[.0685,x+.006],[.064,x+.01]].map(q=>[q[0]-(x-1.9)*.004,q[1]]),40,[0,0,0],X);
   K.part(G,'rubber_black');K.lathe([[.031,3.385],[.0215,3.36],[0,3.36]],24,[0,0,0],X);
   // box with a hood above: muzzle speed radar
   P('black');K.box(1.0,1.15,.20,.50,-.125,.125,.018,3);K.box(.86,1.02,.14,.2,-.09,.09,.01);for(const s of[-1,1])K.box(.9,1.12,.13,.24,s*.1-.008,s*.1+.008,.004);K.part(G,'rubber_black');at(T.frame([1.151,.35,0],[0,0,-1],Y,X),()=>K.face(rrect(.2,.24,.02,3).map(q=>[q[0],q[1],.001])));for(const a of[-1,1])for(const b of[-1,1])at(T.frame([1.15,.35,0],[0,0,-1],Y,X),()=>bolt(a*.11,b*.135,.005,'steel'));
   cable([[1.0,.44,.06],[.94,.46,.07],[.86,.36,.1],[.80,.2,.12]],.010,.05);cable([[1.0,.40,-.06],[.93,.41,-.08],[.84,.30,-.11],[.80,.14,-.12]],.007,.05);
   // side bracket and the camera with its lamp below the barrel
   P('');K.solid([[.8,-.02,-.13],[1.12,-.08,-.12],[1.12,-.11,-.12],[.8,-.13,-.13],[.8,-.02,.13],[1.12,-.08,.12],[1.12,-.11,.12],[.8,-.13,.13]],[[0,1,2,3],[7,6,5,4],[0,4,5,1],[3,2,6,7],[1,5,6,2]],.006,1);
   K.box(.84,1.38,-.345,-.165,-.15,.03,.016,3);K.solid([[1.36,-.165,-.16],[1.47,-.165,-.16],[1.42,-.205,-.16],[1.36,-.3,-.16],[1.36,-.165,.04],[1.47,-.165,.04],[1.42,-.205,.04],[1.36,-.3,.04]].map(q=>q),[[3,2,1,0],[4,5,6,7],[0,1,5,4],[1,2,6,5]],.003,1);
   P('black');K.box(.88,1.30,-.33,-.18,.05,.17,.012,2);at(T.frame([1.385,-.255,-.06],[0,0,-1],Y,X),()=>{P('black');K.lathe([[.066,-.02],[.066,.02],[.058,.024],[.05,.01]],28,[0,0,0],Z);K.part(G,'glass_dark');K.lathe([[.052,.008],[.03,.014],[0,.016]],24,[0,0,0],Z)});at(T.frame([1.302,-.25,.11],[0,0,-1],Y,X),()=>{K.part(G,'glass_dark');K.lathe([[.04,.001],[.02,.006],[0,.007]],20,[0,0,0],Z)});
   for(const s of[[-.151,-1],[.171,1]])at(T.frame([1.08,-.255,s[0]],[s[1],0,0],Y,[0,0,s[1]]),()=>{P('');K.plate(rrect(.15,.15,.02,3),0,.012,.004);for(const a of[-1,1])for(const b of[-1,1])at(T.move(0,0,.012),()=>bolt(a*.045,b*.045,.012,'steel'));bolt(0,0,.018,'steel')});
   cable([[.86,-.25,-.1],[.82,-.24,-.16],[.80,-.08,-.17],[.80,.08,-.15]],.0085,.05);cable([[.9,-.2,.16],[.84,-.12,.19],[.80,.04,.17]],.0085,.05)});
  // rear: door with hinges, handle and a small junction box
  K.stick([-20,12.05,0],[-1,0,0],()=>{K.part(G,'rubber_black');K.face(rrect(.56,.98,.05,4).map(q=>[q[0],q[1],.003]));P('');K.plate(rrect(.54,.96,.045,4),.002,.02,.006,{seg:2});fine('steel');for(const v of[-.3,.3]){K.cyl([.28,v-.05,.016],[.28,v+.05,.016],.012,12);K.box(.225,.28,v-.025,v+.025,.01,.026,.004)}K.tube([[-.2,-.06,.016],[-.2,-.06,.058],[-.2,.08,.058],[-.2,.08,.016]],.0085,8,{bend:.03})},{on:[G]})})
};
